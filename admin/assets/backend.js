/* Divine Trinity · adminportal: koppling till Supabase.
   Sidorna anropar DTBackend.api('/api/...') med samma vägar som tidigare.
   Här översätts de till Supabase-frågor. Allt läses och skrivs med den inloggades
   behörighet: databasens Row Level Security och funktioner avgör vad som är tillåtet,
   så en ändrad webbläsare kan inte se eller göra mer än kontot får. */
(function () {
  'use strict';
  const L = window.DTLogic;
  const cfg = window.DT_SUPABASE || {};
  const sb = window.supabase.createClient(cfg.url, cfg.key, {
    // Samma inloggning som sajten (samma lagringsnyckel), så kontot är detsamma.
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'dt.auth' },
  });

  class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }
  function toErr(e) {
    const msg = (e && e.message) || 'Något gick fel.';
    if (e && (e.code === 'PGRST301' || /JWT|not authenticated/i.test(msg))) return new HttpError(401, 'Du behöver logga in.');
    if (e && e.code === '42501') return new HttpError(403, msg.startsWith('permission denied') ? 'Du har inte behörighet till det.' : msg);
    return new HttpError(400, msg);
  }
  async function q(p) {
    const { data, error } = await p;
    if (error) throw toErr(error);
    return data;
  }
  const rpc = (fn, args) => q(sb.rpc(fn, args || {}));
  const nowIso = () => new Date().toISOString();
  const monthKey = (iso) => String(iso).slice(0, 7);

  /* ---------- vem är inloggad ---------- */
  let meCache = null;
  async function me(force) {
    if (meCache && !force) return meCache;
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new HttpError(401, 'Du behöver logga in.');
    let rows = await q(sb.from('adm_members').select('*').eq('user_id', session.user.id));
    if (!rows.length) {
      await rpc('adm_claim_owner'); // blir ägare bara om e-posten är ägarens och bekräftad
      rows = await q(sb.from('adm_members').select('*').eq('user_id', session.user.id));
    }
    const m = rows[0];
    if (!m) throw new HttpError(403, 'Kontot ' + session.user.email + ' har ingen åtkomst till adminportalen.');
    if (m.revoked_at) throw new HttpError(403, 'Din åtkomst till adminportalen har återkallats.');
    meCache = { id: m.user_id, name: m.name, email: m.email || session.user.email, role: m.role };
    return meCache;
  }
  const isOwner = (u) => u && u.role === 'owner';

  /* ---------- ögonblicksbild av allt kontot får se ---------- */
  let snap = null;
  let snapAt = 0;
  let snapPromise = null;
  function invalidate() { snap = null; snapAt = 0; }
  async function load(force) {
    if (!force && snap && Date.now() - snapAt < 700) return snap;
    if (snapPromise) return snapPromise;
    snapPromise = (async () => {
      const user = await me();
      const owner = isOwner(user);
      const sel = (t, cols, order, opts) => {
        let x = sb.from(t).select(cols || '*');
        if (order) x = x.order(order[0], { ascending: order[1] !== false });
        if (opts && opts.limit) x = x.limit(opts.limit);
        return q(x);
      };
      const none = Promise.resolve([]);
      const [missions, events, comments, approvals, shares, members, invites, inbox, settings, content, knowledge, marketing, audit, docs] = await Promise.all([
        sel('adm_missions', '*', ['created_at', false]),
        sel('adm_events', 'id,mission_id,type,agent,data,visible_at', ['id'], { limit: 10000 }),
        sel('adm_comments', '*', ['created_at']),
        sel('adm_approvals', '*', ['approved_at']),
        owner ? sel('adm_shares') : none,
        owner ? sel('adm_members', '*', ['created_at']) : none,
        owner ? sel('adm_invites', 'id,label,expires_at,created_at,used_at,revoked_at', ['created_at', false]) : none,
        owner ? sel('adm_inbox', '*', ['created_at', false]) : none,
        owner ? sel('adm_settings') : none,
        owner ? sel('adm_content', '*', ['updated_at']) : none,
        owner ? sel('adm_knowledge', '*', ['created_at']) : none,
        owner ? sel('adm_marketing', '*', ['created_at', false]) : none,
        owner ? sel('adm_audit', '*', ['id', false], { limit: 300 }) : none,
        owner ? sel('adm_plan_docs', 'id,path,dir,size,mentions_who_i_am,modified_at,uploaded_at', ['path']) : none,
      ]);
      const ev = events
        .map((e) => ({ seq: e.id, missionId: e.mission_id, ts: e.visible_at, type: e.type, agent: e.agent, data: e.data || {} }))
        .sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : a.seq - b.seq));
      const byMission = {};
      for (const e of ev) (byMission[e.missionId] = byMission[e.missionId] || []).push(e);
      const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));
      snap = { user, owner, missions, events: ev, byMission, comments, approvals, shares, members, invites, inbox, settings: settingsMap, content, knowledge, marketing, audit, docs, states: {} };
      snapAt = Date.now();
      return snap;
    })();
    try { return await snapPromise; } finally { snapPromise = null; }
  }
  function stateOf(s, missionId) {
    if (!s.states[missionId]) s.states[missionId] = L.state(s.byMission[missionId] || []);
    return s.states[missionId];
  }
  const costOf = (s, missionId) => (s.byMission[missionId] || []).reduce((sum, e) => sum + (Number(e.data.costSek) || 0), 0);
  const missionMeta = (m) => ({ id: m.id, title: m.title, prompt: m.prompt, createdAt: m.created_at, mode: m.mode, isSample: !!m.is_sample, costSek: 0, planSources: m.source_names || [] });

  function missionView(s, m) {
    const st = stateOf(s, m.id);
    const memberName = (id) => (s.members.find((x) => x.user_id === id) || {}).name || '?';
    return {
      mission: { ...missionMeta(m), costSek: costOf(s, m.id) },
      state: { status: st.status, round: st.round, agents: st.agents, versions: st.versions, approvedVersion: st.approvedVersion, lastChange: st.lastChange },
      timeline: (s.byMission[m.id] || []).map((e) => ({ seq: e.seq, ts: e.ts, type: e.type, agent: e.agent, data: e.data })),
      comments: s.comments.filter((c) => c.mission_id === m.id).map((c) => ({ id: c.id, body: c.body, createdAt: c.created_at, author: c.author_name || 'Okänd', role: c.author_role })),
      approvals: s.approvals.filter((a) => a.mission_id === m.id).map((a) => ({ id: a.id, version: a.version, content: a.content, approvedAt: a.approved_at })),
      shares: s.owner ? s.shares.filter((x) => x.mission_id === m.id).map((x) => ({ userId: x.user_id, name: memberName(x.user_id), permission: 'read_comment', createdAt: x.created_at })) : undefined,
      permissions: { manage: s.owner, comment: true },
    };
  }
  async function viewOf(id) {
    const s = await load(true);
    const m = s.missions.find((x) => x.id === id);
    if (!m) throw new HttpError(404, 'Uppdraget finns inte eller så har du inte åtkomst till det.');
    return missionView(s, m);
  }

  /* ---------- planunderlag ---------- */
  async function docsWithContent(ids) {
    if (!ids || !ids.length) return [];
    return q(sb.from('adm_plan_docs').select('id,path,content').in('id', ids));
  }
  const TEXT_EXT = /\.(md|markdown|txt|html|json|csv)$/i;
  async function uploadPlanFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => TEXT_EXT.test(f.name) && !f.name.startsWith('.'));
    let ok = 0;
    const skipped = [];
    for (const f of files) {
      if (f.size > 2 * 1024 * 1024) { skipped.push(f.name + ' (för stor)'); continue; }
      const path = (f.webkitRelativePath || f.name).replace(/^\/+/, '');
      const content = await f.text();
      await q(sb.from('adm_plan_docs').upsert({ path, dir: path.includes('/') ? path.split('/')[0] : null, content, size: f.size, modified_at: new Date(f.lastModified || Date.now()).toISOString() }, { onConflict: 'path' }));
      ok += 1;
    }
    invalidate();
    return { uploaded: ok, skipped, ignored: (fileList ? fileList.length : 0) - files.length };
  }
  async function deletePlanFile(id) { await q(sb.from('adm_plan_docs').delete().eq('id', id)); invalidate(); }

  /* ---------- roller, budget och översikter (bara ägaren) ---------- */
  function roles(s) {
    const over = s.settings.roles || {};
    return L.AGENT_IDS.map((id) => {
      const def = L.DEFAULT_ROLES[id];
      const o = over[id] || {};
      return {
        id, name: L.NAME[id], chief: id === 'freebuff',
        scopes: (o.scopes || def.scopes).filter((x) => L.SCOPES[x]),
        tools: def.tools, never: def.never,
        costLimitSek: o.costLimitSek != null ? o.costLimitSek : def.costLimitSek,
        spentSek: agentMonthSpend(s, id),
        tasks: agentTasks(s, id).slice(0, 8),
      };
    });
  }
  function agentTasks(s, id) {
    const out = [];
    for (const m of s.missions) {
      const a = stateOf(s, m.id).agents[id];
      if (a && a.participated) out.push({ missionId: m.id, title: m.title, subtask: a.subtask, status: a.status, at: a.startedAt || m.created_at });
    }
    return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }
  const monthSpend = (s, month = monthKey(nowIso())) => s.events.filter((e) => monthKey(e.ts) === month).reduce((t, e) => t + (Number(e.data.costSek) || 0), 0);
  const agentMonthSpend = (s, agent, month = monthKey(nowIso())) => s.events.filter((e) => e.agent === agent && monthKey(e.ts) === month).reduce((t, e) => t + (Number(e.data.costSek) || 0), 0);
  function budget(s) {
    const b = Object.assign({ monthlySek: 150, hardStop: true, warnAt: 0.8, paused: false }, s.settings.budget || {});
    const spent = monthSpend(s);
    return { ...b, spentSek: spent, month: monthKey(nowIso()), warning: spent >= b.monthlySek * b.warnAt, stopped: b.hardStop && spent >= b.monthlySek, illustrative: true };
  }
  const mode = (s) => s.settings.mode || 'demo';
  function healthSummary(s) {
    const b = budget(s);
    return { server: 'ok', mode: mode(s), paused: b.paused, budget: b.stopped ? 'stopp' : b.warning ? 'varning' : 'ok', incidents: s.events.filter((e) => e.type === 'mission.failed').length };
  }

  const STATUS_SV = { done: 'klar', working: 'arbetar', waiting: 'väntar', error: 'fel', idle: 'ledig' };
  function inboxItem(s, r) {
    const base = {
      id: r.id, kind: r.kind, refId: r.ref_id, title: r.title, version: r.version, preview: r.preview || '',
      workDone: r.work_done || [], checks: r.checks || [], needed: r.needed, risk: r.risk, example: r.example,
      status: r.status, decision: r.decision, note: r.note, createdAt: r.created_at, decidedAt: r.decided_at,
    };
    if (r.kind !== 'mission') return base;
    const st = stateOf(s, r.ref_id);
    const v = st.versions.find((x) => x.version === r.version) || st.versions[st.versions.length - 1];
    const participants = Object.entries(st.agents).filter(([, a]) => a.participated);
    const found = participants.flatMap(([, a]) => a.sources).filter((x) => x && x.found !== false);
    const cost = costOf(s, r.ref_id);
    return {
      ...base,
      preview: v ? v.content.slice(0, 600) : '',
      workDone: participants.map(([id, a]) => `${L.NAME[id]}: ${a.subtask || 'deltog'} (${STATUS_SV[a.status] || a.status})`),
      checks: [
        { label: found.length ? `Källor bifogade (${found.length})` : 'Källa behöver bifogas', ok: found.length > 0 },
        { label: 'Alla källor inom rollernas behörigheter (kontrolleras av databasen)', ok: true },
        { label: `Kostnad ${cost} kr, inom budget`, ok: !budget(s).stopped },
        { label: v && v.prewritten ? 'Förskrivet demosvar (ingen AI har körts)' : 'Svar från riktig AI', ok: null },
      ],
    };
  }

  const CONTENT_STEPS = ['vantar_import', 'importerad', 'granskning', 'godkand', 'publicerad'];
  const CONTENT_LABEL = { vantar_import: 'Väntar på import', importerad: 'Importerad', granskning: 'Granskas', godkand: 'Godkänd', publicerad: 'Publicerad', avvisad: 'Avvisad' };
  const contentView = (c) => ({ id: c.id, kind: c.kind, title: c.title, tier: c.tier, cards: c.cards, selection: c.selection, status: c.status, statusLabel: CONTENT_LABEL[c.status] || c.status, note: c.note, fromSite: c.from_site, updatedAt: c.updated_at });
  const knowledgeView = (k) => ({ id: k.id, title: k.title, area: k.area, risk: k.risk, text: k.text, preparedBy: k.prepared_by, reviewedBy: k.reviewed_by, status: k.status, example: k.example, versions: k.versions || [], note: k.note, createdAt: k.created_at });

  /* Kortleken som finns på sajten läggs in första gången innehållet visas. */
  async function seedSiteDeck(s) {
    if (s.content.some((c) => c.from_site)) return false;
    let deck;
    try {
      const r = await fetch(new URL('../deck/web-deck.json', location.href), { cache: 'no-store' });
      if (!r.ok) return false;
      deck = await r.json();
    } catch (e) { return false; }
    const selection = {};
    for (const c of deck.cards || []) { const k = c.selection_status || 'okänd'; selection[k] = (selection[k] || 0) + 1; }
    await q(sb.from('adm_content').upsert({
      title: deck.collection || 'Celestial Genesis', tier: deck.collectionTier || null,
      cards: (deck.cards || []).length + (deck.back ? 1 : 0), selection, status: 'publicerad',
      note: 'Finns i förhandsvisningen på sajten.', from_site: true, updated_at: nowIso(),
    }, { onConflict: 'title' }));
    return true;
  }

  function inviteState(i) {
    if (i.used_at) return 'använd';
    if (i.revoked_at) return 'återkallad';
    if (Date.parse(i.expires_at) <= Date.now()) return 'utgången';
    return 'aktiv';
  }

  /* ---------- vägarna ---------- */
  async function api(path, opts) {
    opts = opts || {};
    const method = (opts.method || 'GET').toUpperCase();
    const body = opts.body || {};
    const url = new URL(path, 'http://x');
    const p = url.pathname;
    let m;

    if (p === '/api/config') {
      const s = await load();
      return {
        mode: mode(s), demo: mode(s) === 'demo',
        modeLabel: mode(s) === 'demo' ? 'Demoläge – simulerade agenter' : 'Freebuff-appen – ditt riktiga AI-team',
        team: { chief: L.CHIEF, specialists: L.SPECIALISTS },
        samplePrompt: L.SAMPLE_PROMPT,
        budgetPaused: !!(s.settings.budget && s.settings.budget.paused),
      };
    }
    if (p === '/api/me') return { user: await me() };
    if (p === '/api/logout') { await sb.auth.signOut(); meCache = null; invalidate(); return { ok: true }; }

    const user = await me();
    const owner = isOwner(user);
    const needOwner = (msg) => { if (!owner) throw new HttpError(403, msg || 'Bara ägaren kan göra det.'); };

    if (p === '/api/missions' && method === 'GET') {
      const s = await load();
      return { missions: s.missions.map((x) => ({ id: x.id, title: x.title, createdAt: x.created_at, mode: x.mode, status: stateOf(s, x.id).status, isSample: !!x.is_sample })) };
    }
    if (p === '/api/missions' && method === 'POST') {
      needOwner('Bara ägaren kan ge Freebuff uppdrag.');
      const prompt = String(body.prompt || '').trim();
      if (prompt.length < 5) throw new HttpError(400, 'Skriv vad Freebuff ska göra.');
      const ids = Array.isArray(body.sourceIds) ? body.sourceIds.filter(Boolean).slice(0, 10) : [];
      const docs = await docsWithContent(ids);
      const mission = { prompt, title: L.deriveTitle(prompt), isSample: L.isSamplePrompt(prompt) };
      const steps = L.buildScript(mission, L.state([]), docs, 1);
      const id = await rpc('adm_create_mission', { p_prompt: prompt, p_title: mission.title, p_source_ids: docs.map((d) => d.id), p_is_sample: mission.isSample, p_steps: steps });
      return viewOf(id);
    }
    if ((m = /^\/api\/missions\/([0-9a-f-]{36})(\/.*)?$/.exec(p))) {
      const id = m[1];
      const sub = m[2] || '';
      if (sub === '' && method === 'GET') return viewOf(id);
      if (sub === '/comments' && method === 'POST') {
        if (!String(body.body || '').trim()) throw new HttpError(400, 'Kommentaren är tom.');
        await q(sb.from('adm_comments').insert({ mission_id: id, body: String(body.body).slice(0, 2000) }));
        return viewOf(id);
      }
      needOwner();
      if (sub === '/approve') { await rpc('adm_approve', { p_mission: id, p_version: Number(body.version) }); return viewOf(id); }
      if (sub === '/reject') { await rpc('adm_reject', { p_mission: id, p_version: Number(body.version), p_note: body.note || '' }); return viewOf(id); }
      if (sub === '/cancel') { await rpc('adm_cancel', { p_mission: id }); return viewOf(id); }
      if (sub === '/request-change') { await requestChange(id, body.version, body.note); return viewOf(id); }
      if (sub === '/message') { await sendMessage(id, body.text); return viewOf(id); }
      if (sub === '/close') { await rpc('adm_close_mission', { p_mission: id }); return viewOf(id); }
      if (sub === '/shares' && method === 'POST') {
        await q(sb.from('adm_shares').insert({ mission_id: id, user_id: String(body.userId || '') }));
        return viewOf(id);
      }
      let sm;
      if ((sm = /^\/shares\/([0-9a-f-]{36})$/.exec(sub)) && method === 'DELETE') {
        await q(sb.from('adm_shares').delete().eq('mission_id', id).eq('user_id', sm[1]));
        return viewOf(id);
      }
      throw new HttpError(404, 'Hittades inte.');
    }
    if (p === '/api/sources') {
      needOwner('Bara ägaren ser planunderlaget.');
      const s = await load();
      return { sources: s.docs.map((d) => ({ id: d.id, name: d.path, dir: d.dir, size: d.size, modifiedAt: d.modified_at, mentionsWhoIAm: d.mentions_who_i_am })), folder: 'Planunderlag' };
    }
    if (p === '/api/members' && method === 'GET') {
      needOwner('Bara ägaren hanterar åtkomst.');
      const s = await load(true);
      return {
        members: s.members.map((x) => ({ id: x.user_id, name: x.name, email: x.email || '', role: x.role, revokedAt: x.revoked_at })),
        invites: s.invites.map((i) => ({ id: i.id, label: i.label, createdAt: i.created_at, expiresAt: i.expires_at, state: inviteState(i) })),
      };
    }
    if ((m = /^\/api\/members\/([0-9a-f-]{36})$/.exec(p)) && method === 'DELETE') {
      needOwner('Bara ägaren hanterar åtkomst.');
      await rpc('adm_revoke_member', { p_user: m[1] });
      invalidate();
      return { ok: true };
    }
    if (p === '/api/invites' && method === 'POST') {
      needOwner('Bara ägaren kan bjuda in.');
      const r = await rpc('adm_create_invite', { p_label: body.label || '', p_hours: Number(body.hours) || 72 });
      // Koden ligger efter # så att den aldrig skickas till någon server eller hamnar i loggar.
      const link = new URL('inbjudan.html', location.href).href.split('#')[0].split('?')[0] + '#' + r.token;
      return { invite: { id: r.id, label: r.label, expiresAt: r.expiresAt }, link };
    }
    if ((m = /^\/api\/invites\/([0-9a-f-]{36})$/.exec(p)) && method === 'DELETE') {
      needOwner('Bara ägaren kan återkalla inbjudningar.');
      await q(sb.from('adm_invites').update({ revoked_at: nowIso() }).eq('id', m[1]).is('used_at', null).is('revoked_at', null));
      return { ok: true };
    }
    if (p.startsWith('/api/control/')) {
      needOwner('Bara ägaren har tillgång till kontrollcentret.');
      return control(p.slice('/api/control'.length), method, body, url);
    }
    throw new HttpError(404, 'Hittades inte.');
  }

  async function requestChange(id, version, note) {
    if (!String(note || '').trim()) throw new HttpError(400, 'Beskriv vilken ändring du vill ha.');
    const s = await load(true);
    const mm = s.missions.find((x) => x.id === id);
    if (!mm) throw new HttpError(404, 'Uppdraget finns inte.');
    const st = stateOf(s, id);
    const next = { ...st, lastChange: { version: Number(version), note: String(note).trim() } };
    const docs = await docsWithContent(mm.source_ids || []);
    const steps = L.buildScript({ prompt: mm.prompt, title: mm.title, isSample: mm.is_sample }, next, docs, st.round + 1);
    await rpc('adm_request_change', { p_mission: id, p_version: Number(version), p_note: String(note), p_steps: steps });
  }

  // Nästa steg i projektet. I demoläget byggs ett förskrivet manus, i Freebuff-läget hämtar appen meddelandet.
  async function sendMessage(id, text) {
    if (!String(text || '').trim()) throw new HttpError(400, 'Skriv vad Freebuff ska göra härnäst.');
    const s = await load(true);
    const mm = s.missions.find((x) => x.id === id);
    if (!mm) throw new HttpError(404, 'Projektet finns inte.');
    const st = stateOf(s, id);
    const next = { ...st, lastChange: { kind: 'message', version: st.versions.length, note: String(text).trim() } };
    const docs = mm.mode === 'demo' ? await docsWithContent(mm.source_ids || []) : [];
    const steps = mm.mode === 'demo' ? L.buildScript({ prompt: mm.prompt, title: mm.title, isSample: mm.is_sample }, next, docs, st.round + 1) : [];
    await rpc('adm_send_message', { p_mission: id, p_text: String(text), p_steps: steps });
  }

  async function control(p, method, body, url) {
    let m;
    if (p === '/overview') {
      const s = await load();
      const days = url.searchParams.get('days') === '7' ? 7 : 1;
      const since = Date.now() - days * 864e5;
      const inRange = (iso) => Date.parse(iso) >= since;
      const working = Object.fromEntries(L.AGENT_IDS.map((id) => [id, 0]));
      for (const x of s.missions) {
        const st = stateOf(s, x.id);
        if (st.terminal) continue;
        for (const [id, a] of Object.entries(st.agents)) if (a.status === 'working') working[id] += 1;
      }
      return {
        days,
        digest: {
          missions: s.missions.filter((x) => inRange(x.created_at)).length,
          approved: s.events.filter((e) => e.type === 'mission.approved' && inRange(e.ts)).length,
          open: s.inbox.filter((i) => i.status === 'open').length,
          deferred: s.inbox.filter((i) => i.status === 'deferred').length,
          costSek: s.events.filter((e) => inRange(e.ts)).reduce((t, e) => t + (Number(e.data.costSek) || 0), 0),
        },
        budget: budget(s), working, health: healthSummary(s),
        business: { example: true, kpis: [
          { label: 'Aktiva medlemmar', value: '—', note: 'Ej kopplat' },
          { label: 'Intäkter denna månad', value: '—', note: 'Ej kopplat' },
          { label: 'Daily Card hämtade', value: '—', note: 'Ej kopplat' },
          { label: 'Öppna supportärenden', value: '—', note: 'Ej kopplat' },
        ] },
      };
    }
    if (p === '/inbox' && method === 'GET') {
      const s = await load();
      return { items: s.inbox.map((r) => inboxItem(s, r)) };
    }
    if ((m = /^\/inbox\/([0-9a-f-]{36})$/.exec(p)) && method === 'POST') return decide(m[1], body.decision, body.note);
    if (p === '/roles' && method === 'GET') {
      const s = await load();
      return { roles: roles(s), policy: { scopes: L.SCOPES, forbidden: L.FORBIDDEN, needsFounder: L.NEEDS_FOUNDER } };
    }
    if ((m = /^\/roles\/([a-z]+)$/.exec(p)) && method === 'PUT') {
      const id = m[1];
      if (!L.AGENT_IDS.includes(id)) throw new HttpError(404, 'Okänd roll.');
      const s = await load(true);
      const all = { ...(s.settings.roles || {}) };
      const cur = { ...(all[id] || {}) };
      if (Array.isArray(body.scopes)) cur.scopes = body.scopes.filter((x) => L.SCOPES[x]);
      if (body.costLimitSek != null) cur.costLimitSek = Math.max(0, Math.min(10000, Number(body.costLimitSek) || 0));
      all[id] = cur;
      await q(sb.from('adm_settings').upsert({ key: 'roles', value: all, updated_at: nowIso() }));
      invalidate();
      return { role: roles(await load(true)).find((r) => r.id === id) };
    }
    if (p === '/finance') {
      const s = await load();
      const rs = roles(s);
      return {
        budget: budget(s),
        byAgent: L.AGENT_IDS.map((id) => ({ id, name: L.NAME[id], spentSek: agentMonthSpend(s, id), limitSek: rs.find((r) => r.id === id).costLimitSek })),
        byMission: s.missions.slice(0, 30).map((x) => ({ id: x.id, title: x.title, mode: x.mode, costSek: costOf(s, x.id), createdAt: x.created_at })),
        example: { note: 'Exempeldata. Intäkter, krediter och medlemskap kopplas in när betalningar och konton finns.', rows: [
          { label: 'Intäkter', value: '0 kr' }, { label: 'Kostnader för AI (kunder)', value: '0 kr' }, { label: 'Skattereserv', value: '0 kr' },
          { label: 'Utdelade krediter', value: '0' }, { label: 'Återbetalningar', value: '0' },
        ] },
      };
    }
    if (p === '/budget' && method === 'PUT') {
      const s = await load(true);
      const next = Object.assign({ monthlySek: 150, hardStop: true, warnAt: 0.8, paused: false }, s.settings.budget || {});
      if (body.monthlySek != null) next.monthlySek = Math.max(0, Math.min(100000, Number(body.monthlySek) || 0));
      if (body.hardStop != null) next.hardStop = !!body.hardStop;
      if (body.paused != null) next.paused = !!body.paused;
      await q(sb.from('adm_settings').upsert({ key: 'budget', value: next, updated_at: nowIso() }));
      invalidate();
      return { budget: budget(await load(true)) };
    }
    if (p === '/content' && method === 'GET') {
      let s = await load();
      if (await seedSiteDeck(s)) s = await load(true);
      return { content: s.content.map(contentView) };
    }
    if ((m = /^\/content\/([0-9a-f-]{36})$/.exec(p)) && method === 'PUT') {
      const status = body.status;
      if (!CONTENT_STEPS.includes(status) && status !== 'avvisad') throw new HttpError(400, 'Okänd status.');
      const rows = await q(sb.from('adm_content').update({ status, updated_at: nowIso() }).eq('id', m[1]).select());
      const c = rows[0];
      if (!c) throw new HttpError(404, 'Finns inte.');
      if (status === 'granskning') await addInboxItem({
        kind: 'content', ref_id: c.id, title: 'Innehåll: ' + c.title,
        preview: `${c.title}${c.cards ? `, ${c.cards} bilder` : ''}. Godkänn för publicering.`,
        work_done: ['Importerad och redo för granskning'], checks: [{ label: 'Portalen publicerar inget själv', ok: null }],
        needed: 'Godkänn, begär ändring, avvisa eller skjut upp.', risk: 'medel',
      });
      invalidate();
      return { content: (await load(true)).content.map(contentView) };
    }
    if (p === '/knowledge' && method === 'GET') return { knowledge: (await load()).knowledge.map(knowledgeView) };
    if ((m = /^\/knowledge\/([0-9a-f-]{36})\/rollback$/.exec(p)) && method === 'POST') {
      const s = await load(true);
      const k = s.knowledge.find((x) => x.id === m[1]);
      const vs = (k && k.versions) || [];
      if (vs.length < 2) throw new HttpError(409, 'Det finns ingen tidigare version.');
      const prev = vs[vs.length - 2];
      await q(sb.from('adm_knowledge').update({ versions: [...vs, { v: vs.length + 1, text: prev.text, at: nowIso(), rollbackOf: prev.v }], text: prev.text }).eq('id', k.id));
      invalidate();
      return { knowledge: (await load(true)).knowledge.map(knowledgeView) };
    }
    if (p === '/marketing') {
      const s = await load();
      return { items: s.marketing.map((x) => ({ id: x.id, title: x.title, channel: x.channel, status: x.status, example: x.example, missionId: x.mission_id, createdAt: x.created_at })) };
    }
    if (p === '/health') {
      const s = await load(true);
      const last = s.events[s.events.length - 1];
      const { data: { session } } = await sb.auth.getSession();
      return {
        ...healthSummary(s),
        database: 'Supabase (Stockholm)',
        events: s.events.length,
        lastEventAt: last ? last.ts : null,
        planFiles: s.docs.length,
        sessionExpiresAt: session && session.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
        incidentsList: s.events.filter((e) => e.type === 'mission.failed').map((e) => ({ ts: e.ts, msg: 'Uppdrag misslyckades: ' + (e.data.error || '') })).slice(-20).reverse(),
        security: {
          openSignup: false,
          owner: s.members.some((x) => x.role === 'owner'),
          relatives: s.members.filter((x) => x.role === 'relative' && !x.revoked_at).length,
          activeInvites: s.invites.filter((i) => inviteState(i) === 'aktiv').length,
          runtimeEndpoint: mode(s) === 'external' ? 'på' : 'av',
        },
        runtime: s.settings.runtime ? { createdAt: s.settings.runtime.createdAt, lastSeen: s.settings.runtime.lastSeen } : null,
      };
    }
    if (p === '/mode' && method === 'PUT') {
      await rpc('adm_set_mode', { p_mode: body.mode === 'external' ? 'external' : 'demo' });
      invalidate();
      return { ok: true };
    }
    if (p === '/runtime-token' && method === 'POST') {
      const token = await rpc('adm_create_runtime_token');
      invalidate();
      return { token };
    }
    if (p === '/runtime-token' && method === 'DELETE') {
      await rpc('adm_revoke_runtime_token');
      invalidate();
      return { ok: true };
    }
    if (p === '/credits' && method === 'GET') return rpc('adm_credit_overview');
    if (p === '/credits' && method === 'PUT') { await rpc('adm_credit_set', { p: body || {} }); return rpc('adm_credit_overview'); }
    if (p === '/credits/grant' && method === 'POST') return rpc('adm_credit_grant', { p_email: String(body.email || ''), p_amount: Number(body.amount), p_note: String(body.note || '') });
    if (p === '/trinorya' && method === 'GET') return rpc('adm_trinorya_stats');
    if (p === '/trinorya' && method === 'PUT') { await rpc('adm_trinorya_set', { p: body || {} }); return rpc('adm_trinorya_stats'); }
    if (p === '/audit') {
      const s = await load(true);
      return { entries: s.audit.map((a) => ({ id: a.id, ts: a.at, actorName: a.actor_name || 'System', action: a.action, target: a.target, details: a.details })) };
    }
    if (p === '/register') {
      const s = await load();
      return { missions: s.missions.map((x) => {
        const st = stateOf(s, x.id);
        return {
          id: x.id, title: x.title, createdAt: x.created_at, status: st.status, mode: x.mode, costSek: costOf(s, x.id),
          versions: st.versions.length, approvedVersion: st.approvedVersion,
          tasks: Object.entries(st.agents).filter(([, a]) => a.participated).map(([id, a]) => ({ agent: id, subtask: a.subtask, status: a.status, sources: a.sources.length })),
        };
      }) };
    }
    throw new HttpError(404, 'Hittades inte.');
  }

  async function addInboxItem(item) {
    const open = await q(sb.from('adm_inbox').select('id').eq('kind', item.kind).eq('ref_id', item.ref_id).in('status', ['open', 'deferred']));
    if (open.length) return;
    await q(sb.from('adm_inbox').insert(item));
  }

  async function decide(id, decision, note) {
    if (!['approve', 'revise', 'reject', 'defer'].includes(decision)) throw new HttpError(400, 'Okänt beslut.');
    const s = await load(true);
    const it = s.inbox.find((i) => i.id === id);
    if (!it) throw new HttpError(404, 'Ärendet finns inte.');
    if (it.status === 'decided') throw new HttpError(409, 'Ärendet är redan beslutat.');
    if (decision === 'revise' && !String(note || '').trim()) throw new HttpError(400, 'Beskriv vilken ändring du vill ha.');
    if (decision === 'defer') {
      await q(sb.from('adm_inbox').update({ status: 'deferred' }).eq('id', id));
    } else if (it.kind === 'mission') {
      if (decision === 'approve') await rpc('adm_approve', { p_mission: it.ref_id, p_version: it.version });
      if (decision === 'revise') await requestChange(it.ref_id, it.version, note);
      if (decision === 'reject') await rpc('adm_reject', { p_mission: it.ref_id, p_version: it.version, p_note: note || '' });
    } else {
      const map = { approve: 'godkand', revise: 'andring', reject: 'avvisad' };
      await q(sb.from('adm_inbox').update({ status: 'decided', decision: map[decision], decided_at: nowIso(), note: note || null }).eq('id', id));
      if (it.kind === 'content') await q(sb.from('adm_content').update({ status: { approve: 'godkand', reject: 'avvisad', revise: 'importerad' }[decision], updated_at: nowIso() }).eq('id', it.ref_id));
      if (it.kind === 'knowledge') {
        const patch = { status: { approve: 'godkand', reject: 'avvisad', revise: 'andring' }[decision] };
        if (note) patch.note = note;
        await q(sb.from('adm_knowledge').update(patch).eq('id', it.ref_id));
      }
    }
    invalidate();
    const s2 = await load(true);
    const after = s2.inbox.find((i) => i.id === id);
    return { item: after ? inboxItem(s2, after) : null };
  }

  /* ---------- förändringar: databasen frågas med jämna mellanrum ----------
     Agenternas steg blir synliga i tur och ordning (visible_at), så en liten
     signatur räcker för att veta när sidan ska hämta om. Återkallad åtkomst
     upptäcks vid nästa fråga. */
  async function signature() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return { revoked: true, reason: 'Du är utloggad.' };
    const [mine, lastEv, comments, inbox] = await Promise.all([
      q(sb.from('adm_members').select('role,revoked_at').eq('user_id', session.user.id)),
      q(sb.from('adm_events').select('id').order('id', { ascending: false }).limit(1)),
      sb.from('adm_comments').select('id', { count: 'exact', head: true }),
      meCache && meCache.role === 'owner' ? q(sb.from('adm_inbox').select('id,status')) : Promise.resolve([]),
    ]);
    const meRow = mine[0];
    if (!meRow || meRow.revoked_at) return { revoked: true, reason: 'Din åtkomst till adminportalen har återkallats.' };
    // En anhörig ser bara delade uppdrag: ändrade delningar syns som ändrat antal synliga händelser.
    const { count: evCount } = await sb.from('adm_events').select('id', { count: 'exact', head: true });
    return { sig: [lastEv[0] ? lastEv[0].id : 0, evCount, comments.count, inbox.map((i) => i.id + i.status).join(',')].join('|') };
  }

  window.DTBackend = { api, sb, load, invalidate, uploadPlanFiles, deletePlanFile, signature, me, HttpError };
})();
