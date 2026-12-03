/* Divine Trinity · Adminportal (klient).
   Data och behörighet kommer från Supabase (se backend.js). Agenternas status räknas
   fram ur uppdragets händelser, som databasen släpper fram i tur och ordning. */
(function () {
  'use strict';

  const STATUS = { idle: 'Ledig', working: 'Arbetar', waiting: 'Väntar', done: 'Klar', error: 'Fel' };
  const MSTATUS = { running: 'Pågår', awaiting_review: 'Väntar på din granskning', approved: 'Godkänt', cancelled: 'Avbrutet', failed: 'Fel', rejected: 'Avvisat', closed: 'Avslutat' };

  const S = { cfg: null, me: null, missions: [], selected: null, detail: null, agent: 'freebuff', sources: [], denied: false };
  const $ = (id) => document.getElementById(id);

  /* ---------- små hjälpare ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  function sym(id) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = window.DT_SYMBOLS[id] || ''; // statiska, egna ikoner
    return h('span', { class: 'sym' }, s);
  }
  async function api(path, opts = {}) {
    try {
      return await window.DTBackend.api(path, opts);
    } catch (e) {
      if (e.status === 401) toLogin();
      throw e;
    }
  }
  function toLogin(reason) {
    const next = location.search + location.hash;
    location.href = 'login.html' + (reason ? '?nekad=' + encodeURIComponent(reason) : next ? '?next=' + encodeURIComponent(next) : '');
  }
  const missionParam = () => {
    const id = new URLSearchParams(location.search).get('uppdrag');
    return id && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  };
  const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '');
  const dateTime = (iso) => (iso ? new Date(iso).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' }) : '');
  const agentName = (id) => {
    if (!S.cfg) return id;
    if (id === 'freebuff') return 'Freebuff';
    const s = S.cfg.team.specialists.find((x) => x.id === id);
    return s ? s.name : id;
  };
  const isOwner = () => S.me && S.me.role === 'owner';

  /* ---------- start ---------- */
  async function init() {
    let cfg, me;
    try {
      me = await api('/api/me');
      cfg = await api('/api/config');
    } catch (e) {
      if (e.status === 403) { toLogin(e.message); return; }
      throw e;
    }
    S.me = me.user;
    showConfig(cfg);
    $('me').textContent = S.me.name;
    $('role').textContent = isOwner() ? 'Ägare' : 'Anhörig';
    $('accessBtn').hidden = !isOwner();
    $('composeCard').hidden = !isOwner();
    if (isOwner()) await loadSources();

    const wanted = missionParam();
    await loadMissions();
    const first = wanted || (S.missions[0] && S.missions[0].id);
    if (first) {
      if (!wanted) history.replaceState(null, '', '?uppdrag=' + first + location.hash);
      await select(first, { push: false });
    }
    else render();
    stream();
    wire();
    window.DT = { api, h, sym, agentName, isOwner, S, select, refreshConfig };
    if (window.DTControl) window.DTControl.init();
  }

  function showConfig(cfg) {
    S.cfg = cfg;
    $('modeText').textContent = cfg.demo ? 'Demoläge – simulerade agenter · 0 kr' : cfg.modeLabel;
    $('mode').classList.toggle('live', !cfg.demo);
  }
  async function refreshConfig() {
    window.DTBackend.invalidate();
    showConfig(await api('/api/config'));
  }

  async function loadSources() {
    const r = await api('/api/sources');
    S.sources = r.sources;
    const sel = $('source');
    sel.replaceChildren(h('option', { value: '' }, 'Inget underlag'), ...r.sources.map((s) => h('option', { value: s.id }, s.name)));
    $('sourceHint').textContent = r.sources.length
      ? `${r.sources.length} fil(er) i planunderlaget.`
      : 'Inget planunderlag uppladdat ännu. Ladda upp planmappen nedan så kan Research & Knowledge citera fil och rad.';
    $('planUpload').open = !r.sources.length;
  }

  async function loadMissions() {
    const r = await api('/api/missions');
    S.missions = r.missions;
    renderHistory();
  }

  async function select(id, { push = true } = {}) {
    S.selected = id;
    if (push) history.pushState(null, '', '?uppdrag=' + id);
    await loadDetail();
  }

  async function loadDetail() {
    if (!S.selected) { S.detail = null; render(); return; }
    try {
      S.detail = await api('/api/missions/' + S.selected);
      S.denied = false;
    } catch (e) {
      S.detail = null;
      S.denied = e.status === 404 || e.status === 403 ? e.message : false;
      if (!S.denied) throw e;
    }
    render();
  }

  /* ---------- förändringar: frågar databasen med jämna mellanrum ----------
     Snabbare medan ett uppdrag pågår, långsammare annars och när fliken är dold. */
  let lastSig = null;
  async function poll() {
    let wait = 4000;
    try {
      if (!document.hidden) {
        const r = await window.DTBackend.signature();
        if (r.revoked) { toLogin(r.reason); return; }
        if (lastSig !== null && r.sig !== lastSig) {
          window.DTBackend.invalidate();
          await loadMissions();
          await loadDetail();
          if (window.DTControl) window.DTControl.refresh();
        }
        lastSig = r.sig;
        const running = S.missions.some((m) => m.status === 'running');
        wait = running ? 1200 : 4000;
      }
    } catch (e) {
      if (e.status === 401) { toLogin(); return; }
      wait = 8000;
    }
    setTimeout(poll, wait);
  }
  // Utgångsläget hämtas direkt, så att en flik som legat i bakgrunden ändå märker ändringar när den visas igen.
  async function stream() {
    try { const r = await window.DTBackend.signature(); if (!r.revoked) lastSig = r.sig; } catch (e) { /* poll försöker igen */ }
    setTimeout(poll, 1200);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastPollKick(); });
  let kickAt = 0;
  function lastPollKick() { if (Date.now() - kickAt > 1000) { kickAt = Date.now(); quickCheck(); } }
  async function quickCheck() {
    try {
      const r = await window.DTBackend.signature();
      if (r.revoked) { toLogin(r.reason); return; }
      if (lastSig !== null && r.sig !== lastSig) {
        lastSig = r.sig;
        window.DTBackend.invalidate();
        await loadMissions();
        await loadDetail();
        if (window.DTControl) window.DTControl.refresh();
      }
    } catch (e) { /* nästa vanliga kontroll tar det */ }
  }

  /* ---------- rendering ---------- */
  function render() {
    renderHistory();
    renderBoard();
    renderDetail();
    renderAnswer();
    renderActivity();
  }

  function agentState(id) {
    const a = S.detail && S.detail.state.agents[id];
    return a || { status: 'idle', subtask: null, sources: [], result: null, notes: [], waitingFor: [], participated: false };
  }

  function nodeButton(id, opts) {
    const a = agentState(id);
    const isChief = id === 'freebuff';
    const spec = !isChief && S.cfg.team.specialists.find((s) => s.id === id);
    const statusText = STATUS[a.status] || 'Ledig';
    const waitText = a.status === 'waiting' && a.waitingFor.length ? 'Väntar på ' + a.waitingFor.map(agentName).join(' och ') : '';
    const label = (isChief ? 'Freebuff – Chief of Staff' : spec.name) + '. Status: ' + statusText + (waitText ? '. ' + waitText : '') + '. Visa detaljer.';
    return h('button', {
      class: 'node' + (isChief ? ' chief' : ''), type: 'button', 'data-agent': id, 'data-status': a.status,
      'aria-pressed': String(S.agent === id), 'aria-label': label,
      onclick: () => { S.agent = id; renderBoard(); renderDetail(); if (matchMedia('(max-width:980px)').matches) $('detailCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    },
    sym(id),
    isChief
      ? h('span', { class: 'n-name' }, 'Freebuff – Chief of Staff')
      : h('span', { class: 'n-name' }, spec.name),
    !isChief && opts.summary ? h('span', { class: 'n-sum' }, spec.summary) : null,
    h('span', { class: 'n-status' }, h('i'), statusText),
    waitText ? h('span', { class: 'n-wait' }, waitText) : null);
  }

  function renderBoard() {
    const org = $('org');
    const st = S.detail && S.detail.state;
    const anyLive = st && Object.entries(st.agents).some(([id, a]) => id !== 'freebuff' && a.status === 'working');
    const team = h('ul', { class: 'team', role: 'list' },
      S.cfg.team.specialists.map((s) => {
        const a = agentState(s.id);
        return h('li', { class: a.status === 'working' ? 'live' : a.status === 'done' ? 'done-link' : '' }, nodeButton(s.id, { summary: true }));
      }));
    org.replaceChildren(
      h('div', { class: 'chief-wrap' }, nodeButton('freebuff', {}), h('div', { class: 'trunk' + (anyLive ? ' live' : '') })),
      team);

    const sel = $('missionSelect');
    sel.replaceChildren(h('option', { value: '' }, S.missions.length ? 'Välj uppdrag…' : 'Inga uppdrag ännu'),
      ...S.missions.map((m) => h('option', { value: m.id, selected: m.id === S.selected }, m.title)));
    const pill = $('missionStatus');
    const denied = $('denied');
    if (S.denied) {
      denied.hidden = false;
      denied.textContent = 'Ingen åtkomst. ' + S.denied + ' Be ägaren dela uppdraget med dig om du behöver det.';
      pill.hidden = true;
      $('missionLine').textContent = '';
    } else {
      denied.hidden = true;
      if (st) {
        pill.hidden = false;
        pill.className = 'pill st-' + st.status;
        // I Freebuff-läget: ingen agent har börjat än, alltså väntar uppdraget på att Freebuff-appen hämtar det.
        const queued = S.detail.mission.mode === 'external' && st.status === 'running' && Object.values(st.agents || {}).every((a) => a.status === 'idle');
        pill.replaceChildren(h('i'), queued ? 'Väntar på att Freebuff hämtar uppdraget' : (MSTATUS[st.status] || st.status));
        $('missionLine').replaceChildren(h('b', null, 'Uppdrag: '), S.detail.mission.prompt);
      } else {
        pill.hidden = true;
        $('missionLine').textContent = isOwner() ? 'Ge Freebuff ett uppdrag för att se teamet arbeta.' : 'Inga uppdrag har delats med dig ännu.';
      }
    }
    // skärmläsare: berätta vem som arbetar just nu
    const working = st ? Object.entries(st.agents).filter(([, a]) => a.status === 'working').map(([id]) => agentName(id)) : [];
    $('live').textContent = working.length ? 'Arbetar nu: ' + working.join(', ') : '';
  }

  function renderHistory() {
    const ul = $('history');
    if (!S.missions.length) { ul.replaceChildren(h('li', { class: 'faint' }, isOwner() ? 'Inga uppdrag ännu.' : 'Inget har delats med dig ännu.')); return; }
    ul.replaceChildren(...S.missions.map((m) => h('li', null, h('button', {
      type: 'button', 'aria-current': String(m.id === S.selected), onclick: () => select(m.id),
    }, h('span', { class: 't' }, m.title),
    h('span', { class: 'm' }, h('span', { class: 'pill st-' + m.status }, h('i'), MSTATUS[m.status] || m.status), h('span', null, dateTime(m.createdAt)), m.mode === 'demo' ? h('span', null, 'Demo · 0 kr') : null)))));
  }

  function renderDetail() {
    const card = $('detailCard');
    const id = S.agent;
    const a = agentState(id);
    const isChief = id === 'freebuff';
    const spec = !isChief && S.cfg.team.specialists.find((s) => s.id === id);
    const head = h('div', { class: 'detail-head' }, sym(id), h('div', null,
      h('p', { class: 'eyebrow' }, isChief ? 'Chief of Staff' : 'Specialist'),
      h('h2', null, isChief ? 'Freebuff' : spec.name)));
    if (!S.detail) {
      card.replaceChildren(head, h('p', { class: 'muted' }, isChief ? 'Tar emot dina uppdrag, delegerar till specialisterna och sammanställer svaret.' : spec.summary));
      return;
    }
    const notIn = !isChief && !a.participated;
    const sources = a.sources.length
      ? h('ul', { class: 'sources' }, a.sources.map((s) => s.found === false
        ? h('li', { class: 'missing' }, h('b', null, 'Källa behöver bifogas'), h('q', null, s.excerpt || ''))
        : h('li', null, h('code', null, `${s.path}, rad ${s.lines}`), h('q', null, s.excerpt))))
      : h('span', { class: 'faint' }, isChief ? 'Freebuff använder specialisternas resultat.' : 'Inga källor.');
    const waiting = a.status === 'waiting' && a.waitingFor.length ? 'Väntar på ' + a.waitingFor.map(agentName).join(' och ') : null;
    card.replaceChildren(...[head,
      notIn ? h('p', { class: 'muted' }, 'Deltog inte i det här uppdraget och står som Ledig.') : null,
      h('dl', { class: 'kv' },
        h('dt', null, 'Status'), h('dd', null, h('span', { class: 'pill', 'data-s': a.status }, STATUS[a.status]), waiting ? ' ' + waiting : ''),
        h('dt', null, 'Deluppdrag'), h('dd', null, a.subtask || '–'),
        h('dt', null, 'Använda källor'), h('dd', null, sources),
        h('dt', null, 'Resultat'), h('dd', null, a.result ? h('pre', { class: 'out' }, a.result) : '–'),
        a.startedAt ? h('dt', null, 'Tid') : null,
        a.startedAt ? h('dd', null, 'Start ' + time(a.startedAt) + (a.endedAt ? ' · slut ' + time(a.endedAt) : '')) : null)].filter(Boolean));
  }

  function renderAnswer() {
    const body = $('answerBody');
    const tags = $('answerTags');
    const actions = $('answerActions');
    $('answerErr').textContent = '';
    tags.replaceChildren();
    $('approvedList').replaceChildren();
    if (!S.detail) { body.replaceChildren(h('p', { class: 'muted' }, 'När Freebuff har sammanställt specialisternas arbete visas svaret här.')); actions.hidden = true; $('changeForm').hidden = true; $('nextForm').hidden = true; $('conversation').hidden = true; return; }
    const st = S.detail.state;
    const latest = st.versions[st.versions.length - 1];
    const owner = S.detail.permissions.manage;
    if (latest) {
      tags.append(h('span', { class: 'tag' }, 'Version ' + latest.version));
      if (latest.prewritten) tags.append(' ', h('span', { class: 'tag' }, 'Förskrivet demosvar · 0 kr'));
      if (st.approvedVersion === latest.version) tags.append(' ', h('span', { class: 'tag ok' }, 'Godkänd'));
      body.replaceChildren(h('pre', { class: 'out' }, latest.content));
    } else {
      body.replaceChildren(h('p', { class: 'muted' }, st.status === 'running' ? 'Freebuff och specialisterna arbetar. Svaret visas här när det är klart.' : 'Inget svar lämnades.'));
    }
    if (st.status === 'running' && st.versions.length) body.prepend(h('p', { class: 'faint' }, st.lastChange && st.lastChange.kind === 'message' ? `Teamet arbetar med nästa steg: ”${st.lastChange.note}”. Senaste svaret visas under tiden.` : 'En ny version tas fram efter din ändringsbegäran. Senaste version visas under tiden.'));
    renderConversation(latest);
    // Projektet fortsätter: efter ett svar eller ett godkännande skriver ägaren nästa steg.
    const canContinue = owner && ['awaiting_review', 'approved', 'rejected'].includes(st.status);
    $('nextForm').hidden = !canContinue;
    $('nextBtn').textContent = st.status === 'awaiting_review' ? 'Godkänn och fortsätt' : 'Skicka till Freebuff';
    const chips = canContinue && latest ? window.DTLogic.nextSteps(latest.content) : [];
    $('nextChips').replaceChildren(...chips.map((c) => h('button', { type: 'button', class: 'chip-btn', onclick: () => { $('nextText').value = c; $('nextText').focus(); } }, c)));
    actions.hidden = !owner;
    $('approveBtn').hidden = $('changeBtn').hidden = !(owner && st.status === 'awaiting_review');
    $('cancelBtn').hidden = !(owner && st.status === 'running');
    if (!(owner && st.status === 'awaiting_review')) $('changeForm').hidden = true;

    const approvals = S.detail.approvals;
    if (approvals.length) {
      $('approvedList').append(h('p', { class: 'sub' }, 'Godkända versioner'),
        ...approvals.slice().reverse().map((ap) => h('details', { class: 'ver' },
          h('summary', null, `Version ${ap.version} · godkänd ${dateTime(ap.approvedAt)}`),
          h('pre', { class: 'out' }, ap.content))));
    }
  }

  /* Tidigare rundor i projektet: Bows meddelanden och Freebuffs äldre svar, i ordning. Det senaste svaret visas under. */
  function renderConversation(latest) {
    const box = $('conversation');
    const items = [];
    for (const e of S.detail.timeline) {
      const d = e.data || {};
      if (e.type === 'mission.answer' && (!latest || d.version !== latest.version)) {
        items.push(h('details', { class: 'ver' }, h('summary', null, `Freebuff · version ${d.version} · ${dateTime(e.ts)}`), h('pre', { class: 'out' }, d.content)));
      } else if (e.type === 'mission.message' || e.type === 'mission.change_requested') {
        items.push(h('p', { class: 'msg-bow' }, h('b', null, e.type === 'mission.message' ? 'Du: ' : 'Du bad om ändring: '), d.text || d.note || ''));
      } else if (e.type === 'mission.approved') {
        items.push(h('p', { class: 'faint' }, `Version ${d.version} godkänd ${dateTime(e.ts)}.`));
      }
    }
    // Visa bara samtalet när projektet har mer än ett svar eller ett meddelande.
    box.hidden = items.length === 0 || (S.detail.state.versions.length < 2 && !S.detail.timeline.some((e) => e.type === 'mission.message'));
    box.replaceChildren(h('p', { class: 'sub' }, 'Projektets samtal'), ...items);
  }

  function describe(e) {
    const n = agentName(e.agent);
    const d = e.data || {};
    switch (e.type) {
      case 'mission.created': return 'Uppdraget skapades och skickades till Freebuff.';
      case 'agent.started': return `${n} började arbeta${d.subtask ? ': ' + d.subtask : '.'}`;
      case 'agent.delegated': return `Freebuff delegerade till ${agentName(d.to)}: ${d.subtask}`;
      case 'agent.waiting': return `Freebuff väntar på ${(d.on || []).map(agentName).join(' och ')}.`;
      case 'agent.source': return d.source && d.source.found === false ? `${n}: Källa behöver bifogas.` : `${n} använde ${d.source.path}, rad ${d.source.lines}.`;
      case 'agent.progress': return `${n}: ${d.note}`;
      case 'agent.completed': return `${n} är klar.`;
      case 'agent.failed': return `${n}: fel – ${d.error || 'okänt fel'}`;
      case 'agent.cancelled': return `${n} avbröts.`;
      case 'mission.answer': return `Freebuff lämnade svar version ${d.version}.`;
      case 'mission.approved': return `Version ${d.version} godkändes och sparades.`;
      case 'mission.change_requested': return `Ändring begärd: ”${d.note}”`;
      case 'mission.cancelled': return 'Uppdraget avbröts.';
      case 'mission.rejected': return `Version ${d.version} avvisades.`;
      case 'mission.message': return `Du skrev nästa steg: ”${d.text}”`;
      case 'mission.closed': return 'Projektet avslutades.';
      case 'mission.failed': return `Uppdraget misslyckades: ${d.error || ''}`;
      default: return e.type;
    }
  }

  function renderActivity() {
    const log = $('log');
    const comments = $('comments');
    const shareBox = $('shareBox');
    if (!S.detail) { log.replaceChildren(); comments.replaceChildren(); $('commentForm').hidden = true; shareBox.hidden = true; return; }
    log.replaceChildren(...S.detail.timeline.slice().reverse().map((e) => h('li', null,
      h('time', { datetime: e.ts }, time(e.ts)),
      h('span', null, describe(e), e.data && e.data.simulated ? h('span', { class: 'sim' }, 'simulerad') : null))));
    comments.replaceChildren(...(S.detail.comments.length ? S.detail.comments.map((c) => h('li', null,
      h('span', { class: 'a' }, `${c.author} · ${dateTime(c.createdAt)}`), h('p', null, c.body))) : [h('li', { class: 'faint' }, 'Inga kommentarer ännu.')]));
    $('commentForm').hidden = !S.detail.permissions.comment;

    if (S.detail.permissions.manage) {
      shareBox.hidden = false;
      renderShares();
    } else shareBox.hidden = true;
  }

  let membersCache = null;
  async function renderShares() {
    const ul = $('shareList');
    try {
      membersCache = membersCache || (await api('/api/members'));
    } catch (e) { return; }
    const relatives = membersCache.members.filter((m) => m.role === 'relative' && !m.revokedAt);
    if (!relatives.length) { ul.replaceChildren(h('li', { class: 'faint' }, 'Inga anhöriga ännu. Bjud in via Åtkomst.')); return; }
    const shared = new Set((S.detail.shares || []).map((s) => s.userId));
    ul.replaceChildren(...relatives.map((m) => {
      const on = shared.has(m.id);
      return h('li', null, h('span', null, m.name), h('button', {
        class: 'btn small' + (on ? ' warn' : ''), type: 'button',
        onclick: async () => {
          try {
            S.detail = on ? await api(`/api/missions/${S.selected}/shares/${m.id}`, { method: 'DELETE' }) : await api(`/api/missions/${S.selected}/shares`, { method: 'POST', body: { userId: m.id } });
            renderActivity();
          } catch (e) { $('answerErr').textContent = e.message; }
        },
      }, on ? 'Sluta dela' : 'Dela'));
    }));
  }

  /* ---------- åtkomst (ägare) ---------- */
  async function openAccess() {
    $('accessErr').textContent = '';
    $('inviteResult').hidden = true;
    await renderAccess();
    $('accessDlg').showModal();
  }
  async function renderAccess() {
    membersCache = await api('/api/members');
    const { members, invites } = membersCache;
    $('members').replaceChildren(...members.map((m) => h('li', null,
      h('span', { class: 'nm' }, h('span', null, m.name + (m.role === 'owner' ? ' (ägare)' : '')), h('small', null, m.email + (m.revokedAt ? ' · åtkomst återkallad ' + dateTime(m.revokedAt) : ''))),
      m.role === 'relative' && !m.revokedAt ? h('button', {
        class: 'btn warn small', type: 'button',
        onclick: async () => {
          if (!confirm(`Återkalla åtkomsten för ${m.name}? Hen loggas ut direkt och ser inga uppdrag längre.`)) return;
          try { await api('/api/members/' + m.id, { method: 'DELETE' }); await renderAccess(); await loadDetail(); } catch (e) { $('accessErr').textContent = e.message; }
        },
      }, 'Återkalla åtkomst') : null)));
    $('invites').replaceChildren(...(invites.length ? invites.map((i) => h('li', null,
      h('span', { class: 'nm' }, h('span', null, i.label), h('small', null, `${i.state} · skapad ${dateTime(i.createdAt)} · gäller till ${dateTime(i.expiresAt)}`)),
      i.state === 'aktiv' ? h('button', {
        class: 'btn small', type: 'button',
        onclick: async () => { try { await api('/api/invites/' + i.id, { method: 'DELETE' }); await renderAccess(); } catch (e) { $('accessErr').textContent = e.message; } },
      }, 'Återkalla') : null)) : [h('li', { class: 'faint' }, 'Inga inbjudningar ännu.')]));
  }

  /* ---------- knappar och formulär ---------- */
  function wire() {
    $('missionSelect').addEventListener('change', (e) => { if (e.target.value) select(e.target.value); });
    window.addEventListener('popstate', () => {
      const id = missionParam();
      if (id) select(id, { push: false });
    });
    $('logoutBtn').addEventListener('click', async () => { await api('/api/logout', { method: 'POST', body: {} }).catch(() => {}); location.href = 'login.html'; });
    $('accessBtn').addEventListener('click', () => openAccess().catch((e) => alert(e.message)));
    $('accessClose').addEventListener('click', () => $('accessDlg').close());

    const upload = async (input) => {
      if (!input.files || !input.files.length) return;
      $('planMsg').textContent = 'Laddar upp…';
      try {
        const r = await window.DTBackend.uploadPlanFiles(input.files);
        $('planMsg').textContent = `${r.uploaded} fil(er) uppladdade.` + (r.ignored ? ` ${r.ignored} hoppades över (inte textfiler).` : '') + (r.skipped.length ? ' För stora: ' + r.skipped.join(', ') + '.' : '');
        await loadSources();
      } catch (e) { $('planMsg').textContent = e.message; }
      input.value = '';
    };
    $('planDirBtn').addEventListener('click', () => $('planDir').click());
    $('planFilesBtn').addEventListener('click', () => $('planFiles').click());
    $('planDir').addEventListener('change', (e) => upload(e.target));
    $('planFiles').addEventListener('change', (e) => upload(e.target));

    $('sampleBtn').addEventListener('click', () => {
      $('prompt').value = S.cfg.samplePrompt;
      const plan = S.sources.find((s) => s.mentionsWhoIAm);
      $('source').value = plan ? plan.id : '';
      $('sourceHint').textContent = plan ? `Valde ${plan.name}, som nämner ‘Who I am’.` : 'Ingen planfil som nämner ‘Who I am’ hittades. Research & Knowledge kommer att visa ”Källa behöver bifogas”.';
      $('prompt').focus();
    });

    $('composeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('composeErr').textContent = '';
      $('sendBtn').disabled = true;
      try {
        const src = $('source').value;
        const r = await api('/api/missions', { method: 'POST', body: { prompt: $('prompt').value, sourceIds: src ? [src] : [] } });
        $('prompt').value = '';
        S.agent = 'freebuff';
        await loadMissions();
        await select(r.mission.id);
        if (matchMedia('(max-width:980px)').matches) document.querySelector('.o-board').scrollIntoView({ behavior: 'smooth' });
      } catch (err) { $('composeErr').textContent = err.message; }
      finally { $('sendBtn').disabled = false; }
    });

    $('approveBtn').addEventListener('click', async () => {
      const v = S.detail.state.versions[S.detail.state.versions.length - 1];
      try { S.detail = await api(`/api/missions/${S.selected}/approve`, { method: 'POST', body: { version: v.version } }); render(); await loadMissions(); } catch (e) { $('answerErr').textContent = e.message; }
    });
    $('changeBtn').addEventListener('click', () => { $('changeForm').hidden = false; $('changeNote').focus(); });
    $('changeCancel').addEventListener('click', () => { $('changeForm').hidden = true; });
    $('changeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = S.detail.state.versions[S.detail.state.versions.length - 1];
      try {
        S.detail = await api(`/api/missions/${S.selected}/request-change`, { method: 'POST', body: { version: v.version, note: $('changeNote').value } });
        $('changeNote').value = '';
        $('changeForm').hidden = true;
        render();
      } catch (err) { $('answerErr').textContent = err.message; }
    });
    $('nextForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = $('nextText').value.trim() || 'Fortsätt med nästa steg.';
      const st = S.detail.state;
      $('nextBtn').disabled = true;
      try {
        if (st.status === 'awaiting_review') {
          const v = st.versions[st.versions.length - 1];
          await api(`/api/missions/${S.selected}/approve`, { method: 'POST', body: { version: v.version } });
        }
        S.detail = await api(`/api/missions/${S.selected}/message`, { method: 'POST', body: { text } });
        $('nextText').value = '';
        render();
        await loadMissions();
      } catch (err) { $('answerErr').textContent = err.message; }
      finally { $('nextBtn').disabled = false; }
    });
    $('closeBtn').addEventListener('click', async () => {
      if (!confirm('Avsluta projektet? Det sparas, men Freebuff tar inte emot fler meddelanden i det.')) return;
      try { S.detail = await api(`/api/missions/${S.selected}/close`, { method: 'POST', body: {} }); render(); await loadMissions(); } catch (e) { $('answerErr').textContent = e.message; }
    });
    $('cancelBtn').addEventListener('click', async () => {
      if (!confirm('Avbryta uppdraget? Ljuset slocknar för alla som arbetar.')) return;
      try { S.detail = await api(`/api/missions/${S.selected}/cancel`, { method: 'POST', body: {} }); render(); } catch (e) { $('answerErr').textContent = e.message; }
    });

    $('commentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = $('commentText').value.trim();
      if (!t) return;
      try { S.detail = await api(`/api/missions/${S.selected}/comments`, { method: 'POST', body: { body: t } }); $('commentText').value = ''; renderActivity(); } catch (err) { $('answerErr').textContent = err.message; }
    });

    $('inviteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('accessErr').textContent = '';
      try {
        const r = await api('/api/invites', { method: 'POST', body: { label: $('inviteLabel').value, hours: Number($('inviteHours').value) } });
        $('inviteLink').value = r.link;
        $('inviteResult').hidden = false;
        $('inviteLabel').value = '';
        await renderAccess();
      } catch (err) { $('accessErr').textContent = err.message; }
    });
    $('copyInvite').addEventListener('click', async () => {
      $('inviteLink').select();
      try { await navigator.clipboard.writeText($('inviteLink').value); $('copyInvite').textContent = 'Kopierad'; } catch (e) { document.execCommand('copy'); }
      setTimeout(() => { $('copyInvite').textContent = 'Kopiera'; }, 1800);
    });
  }

  init().catch((e) => { if (e.status !== 401) console.error(e); });
})();
