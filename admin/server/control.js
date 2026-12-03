'use strict';
/* Founder Control Center: Director's Inbox, rollbehörigheter, budget och paus,
   innehåll och konstverk, kunskap, marknadsföringskö, drift och granskningslogg.
   Allt här är bara för ägaren. Exempeldata är märkt { example: true } och visas
   som ”Exempeldata” i gränssnittet. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { SCOPES, FORBIDDEN, NEEDS_FOUNDER, DEFAULT_ROLES } = require('./policy');
const { CHIEF, SPECIALISTS, AGENT_IDS } = require('./team');

const NAME = Object.fromEntries([CHIEF, ...SPECIALISTS].map((a) => [a.id, a.name]));
const CONTENT_STEPS = ['vantar_import', 'importerad', 'granskning', 'godkand', 'publicerad'];
const CONTENT_LABEL = { vantar_import: 'Väntar på import', importerad: 'Importerad', granskning: 'Granskas', godkand: 'Godkänd', publicerad: 'Publicerad', avvisad: 'Avvisad' };
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

function monthKey(iso) { return String(iso).slice(0, 7); }

class Control {
  constructor({ store, missions, sources, auth, cfg }) {
    this.store = store;
    this.missions = missions;
    this.sources = sources;
    this.auth = auth;
    this.cfg = cfg;
    this.startedAt = now();
    this.errors = [];
    this.siteDir = findSiteDir(cfg.siteDir);
    this.seed();
    missions.guard = (ev) => this.guard(ev);
    missions.on('event', (ev) => this.onMissionEvent(ev));
  }

  get d() { return this.store.data; }

  /* ---------- granskningslogg ---------- */
  audit(actor, action, target, details) {
    this.store.tx((d) => {
      d.audit.push({ id: uid(), ts: now(), actor: actor ? actor.id : null, actorName: actor ? actor.name : 'System', action, target: target || null, details: details || null });
      if (d.audit.length > 5000) d.audit.splice(0, d.audit.length - 5000);
    });
  }

  noteError(msg) {
    this.errors.push({ ts: now(), msg: String(msg).slice(0, 300) });
    if (this.errors.length > 50) this.errors.shift();
  }

  /* ---------- roller och behörigheter ---------- */
  roles() {
    const over = (this.d.settings.roles) || {};
    return AGENT_IDS.map((id) => {
      const def = DEFAULT_ROLES[id];
      const o = over[id] || {};
      const scopes = (o.scopes || def.scopes).filter((s) => SCOPES[s]);
      return {
        id, name: NAME[id], chief: id === CHIEF.id,
        scopes, tools: def.tools, never: def.never,
        costLimitSek: o.costLimitSek != null ? o.costLimitSek : def.costLimitSek,
        spentSek: this.agentMonthSpend(id),
        tasks: this.agentTasks(id).slice(0, 8),
      };
    });
  }

  role(id) { return this.roles().find((r) => r.id === id); }

  setRole(user, id, body) {
    if (!AGENT_IDS.includes(id)) return { error: 'Okänd roll.', status: 404 };
    const scopes = Array.isArray(body.scopes) ? body.scopes.filter((s) => SCOPES[s]) : undefined;
    const limit = body.costLimitSek != null ? Math.max(0, Math.min(10000, Number(body.costLimitSek) || 0)) : undefined;
    this.store.tx((d) => {
      d.settings.roles = d.settings.roles || {};
      const cur = d.settings.roles[id] || {};
      if (scopes) cur.scopes = scopes;
      if (limit != null) cur.costLimitSek = limit;
      d.settings.roles[id] = cur;
    });
    this.audit(user, 'roll.ändrad', NAME[id], { scopes, costLimitSek: limit });
    return { role: this.role(id) };
  }

  agentTasks(id) {
    const out = [];
    for (const m of this.d.missions) {
      const a = this.missions.state(m.id).agents[id];
      if (a && a.participated) out.push({ missionId: m.id, title: m.title, subtask: a.subtask, status: a.status, at: a.startedAt || m.createdAt });
    }
    return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }

  /* Körs för varje händelse innan den sparas (demo och riktig Freebuff). */
  guard({ type, agent, data }) {
    if (type === 'agent.source' && agent) {
      const scope = data.source && data.source.scope;
      const r = this.role(agent);
      if (!scope || !r.scopes.includes(scope)) {
        throw new Error(`${NAME[agent]} har inte behörighet till ${SCOPES[scope] || 'den källan'}.`);
      }
    }
    if (type === 'agent.started' && agent && this.cfg.mode === 'external') {
      const b = this.budget();
      if (b.paused) throw new Error('Ny kostsam AI-körning är pausad.');
      if (b.hardStop && b.spentSek >= b.monthlySek) throw new Error('Månadsbudgeten är slut (hårt stopp).');
      const r = this.role(agent);
      if (b.hardStop && r.spentSek >= r.costLimitSek) throw new Error(`${NAME[agent]} har nått sitt kostnadstak.`);
    }
  }

  /* ---------- budget och paus ---------- */
  budget() {
    const b = Object.assign({ monthlySek: 150, hardStop: true, warnAt: 0.8, paused: false }, this.d.settings.budget || {});
    const spent = this.monthSpend();
    return { ...b, spentSek: spent, month: monthKey(now()), warning: spent >= b.monthlySek * b.warnAt, stopped: b.hardStop && spent >= b.monthlySek, illustrative: true };
  }

  setBudget(user, body) {
    const cur = this.d.settings.budget || {};
    const next = { ...cur };
    if (body.monthlySek != null) next.monthlySek = Math.max(0, Math.min(100000, Number(body.monthlySek) || 0));
    if (body.hardStop != null) next.hardStop = !!body.hardStop;
    if (body.paused != null) next.paused = !!body.paused;
    this.store.tx((d) => { d.settings.budget = next; });
    this.audit(user, body.paused != null ? (body.paused ? 'ai.pausad' : 'ai.återupptagen') : 'budget.ändrad', 'Budget', next);
    return this.budget();
  }

  canStartMission() {
    if (this.cfg.mode !== 'external') return null; // demoläget kostar 0 kr
    const b = this.budget();
    if (b.paused) return 'Ny kostsam AI-körning är pausad. Slå på den igen under Ekonomi.';
    if (b.stopped) return 'Månadsbudgeten är slut. Höj budgeten under Ekonomi eller vänta till nästa månad.';
    return null;
  }

  monthSpend(month = monthKey(now())) {
    return this.d.events.filter((e) => monthKey(e.ts) === month).reduce((s, e) => s + (Number(e.data && e.data.costSek) || 0), 0);
  }

  agentMonthSpend(agent, month = monthKey(now())) {
    return this.d.events.filter((e) => e.agent === agent && monthKey(e.ts) === month).reduce((s, e) => s + (Number(e.data && e.data.costSek) || 0), 0);
  }

  /* ---------- Director's Inbox ---------- */
  onMissionEvent(ev) {
    try {
      if (ev.type === 'mission.answer' || (ev.type === 'agent.completed' && ev.agent === CHIEF.id && this.d.inbox.some((i) => i.refId === ev.missionId && i.status === 'open'))) this.upsertMissionItem(ev.missionId);
      if (['mission.approved', 'mission.change_requested', 'mission.rejected', 'mission.cancelled'].includes(ev.type)) {
        const decision = { 'mission.approved': 'godkand', 'mission.change_requested': 'andring', 'mission.rejected': 'avvisad', 'mission.cancelled': 'avbruten' }[ev.type];
        this.store.tx((d) => {
          for (const it of d.inbox) if (it.kind === 'mission' && it.refId === ev.missionId && (it.status === 'open' || it.status === 'deferred')) { it.status = 'decided'; it.decision = decision; it.decidedAt = ev.ts; }
        });
        if (ev.type === 'mission.approved') this.toMarketingQueue(ev.missionId);
      }
    } catch (e) { this.noteError(e.message); }
  }

  upsertMissionItem(missionId) {
    const m = this.missions.get(missionId);
    const st = this.missions.state(missionId);
    const latest = st.versions[st.versions.length - 1];
    const participants = Object.entries(st.agents).filter(([, a]) => a.participated);
    const sources = participants.flatMap(([, a]) => a.sources);
    const found = sources.filter((s) => s.found !== false);
    const cost = this.missions.cost(missionId);
    const checks = [
      { label: found.length ? `Källor bifogade (${found.length})` : 'Källa behöver bifogas', ok: found.length > 0 },
      { label: 'Alla källor inom rollernas behörigheter', ok: true },
      { label: `Kostnad ${cost} kr, inom budget`, ok: !this.budget().stopped },
      { label: latest.prewritten ? 'Förskrivet demosvar (ingen AI har körts)' : 'Svar från riktig AI', ok: null },
    ];
    const prev = this.d.inbox.find((i) => i.kind === 'mission' && i.refId === missionId);
    const item = {
      kind: 'mission', refId: missionId, title: m.title, version: latest.version,
      preview: latest.content.slice(0, 600),
      workDone: participants.map(([id, a]) => `${NAME[id]}: ${a.subtask || 'deltog'} (${({ done: 'klar', working: 'arbetar', waiting: 'väntar', error: 'fel', idle: 'ledig' })[a.status] || a.status})`),
      checks,
      needed: `Godkänn version ${latest.version} för att spara den, begär ändring, avvisa eller skjut upp.`,
      risk: 'låg',
      status: prev && prev.status === 'deferred' && prev.version === latest.version ? 'deferred' : 'open',
      decision: null, decidedAt: null, createdAt: prev && prev.version === latest.version ? prev.createdAt : now(),
    };
    this.store.tx((d) => {
      const ex = d.inbox.find((i) => i.kind === 'mission' && i.refId === missionId);
      if (ex) Object.assign(ex, item, { id: ex.id });
      else d.inbox.push({ id: uid(), ...item });
    });
  }

  inbox() {
    return this.d.inbox.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  decide(user, id, decision, note) {
    const it = this.d.inbox.find((i) => i.id === id);
    if (!it) return { error: 'Ärendet finns inte.', status: 404 };
    if (!['approve', 'revise', 'reject', 'defer'].includes(decision)) return { error: 'Okänt beslut.', status: 400 };
    if (it.status === 'decided') return { error: 'Ärendet är redan beslutat.', status: 409 };
    if (decision === 'revise' && !String(note || '').trim()) return { error: 'Beskriv vilken ändring du vill ha.', status: 400 };
    let r = { ok: true };
    if (decision === 'defer') {
      this.store.tx(() => { it.status = 'deferred'; it.deferredAt = now(); });
    } else if (it.kind === 'mission') {
      if (decision === 'approve') r = this.missions.approve(it.refId, user, it.version);
      if (decision === 'revise') r = this.missions.requestChange(it.refId, it.version, note);
      if (decision === 'reject') r = this.missions.reject(it.refId, it.version, note);
    } else {
      const map = { approve: 'godkand', revise: 'andring', reject: 'avvisad' };
      this.store.tx(() => { it.status = 'decided'; it.decision = map[decision]; it.decidedAt = now(); it.note = note || null; });
      if (it.kind === 'content') this.applyContentDecision(user, it.refId, decision);
      if (it.kind === 'knowledge') this.applyKnowledgeDecision(user, it.refId, decision, note);
    }
    if (r.error) return r;
    this.audit(user, 'inbox.' + decision, it.title, note ? { note } : null);
    return { item: this.d.inbox.find((i) => i.id === id) };
  }

  addInboxItem(item) {
    this.store.tx((d) => {
      if (d.inbox.some((i) => i.kind === item.kind && i.refId === item.refId && (i.status === 'open' || i.status === 'deferred'))) return;
      d.inbox.push({ id: uid(), status: 'open', decision: null, decidedAt: null, createdAt: now(), ...item });
    });
  }

  /* ---------- innehåll och konstverk ---------- */
  seed() {
    if (this.d.settings.seeded) return;
    const deck = readDeck(this.siteDir);
    const content = [];
    if (deck) {
      content.push({
        id: uid(), kind: 'deck', title: deck.collection, tier: deck.collectionTier || null, cards: deck.cards.length + (deck.back ? 1 : 0),
        selection: countBy(deck.cards, (c) => c.selection_status || 'okänd'),
        status: 'publicerad', note: 'Finns i förhandsvisningen på sajten.', fromSite: true, updatedAt: now(),
      });
    }
    for (const t of ['Astral Whisper', 'Common']) {
      content.push({ id: uid(), kind: 'deck', title: t, tier: null, cards: null, selection: null, status: 'vantar_import', note: 'Kommer senare enligt planen (01_Senaste_krav_for_Claude.md, rad 17).', fromSite: false, updatedAt: now() });
    }
    const knowledge = [
      { title: 'Förtydliga svensk text för The Fool', area: 'Tarot', risk: 'låg', text: 'Kortare och varmare formulering av kortets grundbetydelse.' },
      { title: 'Ny läggning: Tre tidslinjer', area: 'Metod', risk: 'hög', text: 'Ny metod. Kräver ditt godkännande enligt INT-22 innan den används.' },
      { title: 'Enhetlig thailändsk term för ”Major Arcana”', area: 'Lokalisering', risk: 'medel', text: 'Terminologiförslag från Localization, granskat av Technology & Quality.' },
    ].map((k) => ({
      id: uid(), ...k, preparedBy: 'research', reviewedBy: ['localization', 'technology'], status: 'granskning', example: true,
      versions: [{ v: 1, text: k.text, at: now() }], createdAt: now(),
    }));
    const marketing = [
      { title: 'Instagram: Celestial Genesis – The Fool', channel: 'Instagram (organiskt)', status: 'utkast', example: true },
      { title: 'Nyhetsbrev: Daily Card', channel: 'Nyhetsbrev', status: 'granskning', example: true },
    ].map((m) => ({ id: uid(), ...m, createdAt: now() }));
    this.store.tx((d) => {
      d.content = content;
      d.knowledge = knowledge;
      d.marketing = marketing;
      d.settings.seeded = true;
    });
    for (const k of knowledge) {
      this.addInboxItem({ kind: 'knowledge', refId: k.id, title: 'Kunskap: ' + k.title, preview: k.text, workDone: ['Research & Knowledge förberedde', 'Localization och Technology & Quality granskade'], checks: [{ label: 'Exempeldata', ok: null }, { label: `Risknivå: ${k.risk}`, ok: k.risk !== 'hög' }], needed: k.risk === 'hög' ? 'Ny metod: kräver ditt beslut.' : 'Godkänn för att publicera i kunskapsbasen.', risk: k.risk, example: true });
    }
  }

  content() {
    return this.d.content.map((c) => ({ ...c, statusLabel: CONTENT_LABEL[c.status] || c.status }));
  }

  setContentStatus(user, id, status) {
    const c = this.d.content.find((x) => x.id === id);
    if (!c) return { error: 'Finns inte.', status: 404 };
    if (!CONTENT_STEPS.includes(status) && status !== 'avvisad') return { error: 'Okänd status.', status: 400 };
    this.store.tx(() => { c.status = status; c.updatedAt = now(); });
    if (status === 'granskning') {
      this.addInboxItem({ kind: 'content', refId: c.id, title: 'Innehåll: ' + c.title, preview: `${c.title}${c.cards ? `, ${c.cards} bilder` : ''}. Godkänn för publicering.`, workDone: ['Importerad och redo för granskning'], checks: [{ label: 'Portalen publicerar inget själv', ok: null }], needed: 'Godkänn, begär ändring, avvisa eller skjut upp.', risk: 'medel' });
    }
    this.audit(user, 'innehåll.status', c.title, { status: CONTENT_LABEL[status] });
    return { content: this.content() };
  }

  applyContentDecision(user, id, decision) {
    const c = this.d.content.find((x) => x.id === id);
    if (!c) return;
    const status = { approve: 'godkand', reject: 'avvisad', revise: 'importerad' }[decision];
    this.store.tx(() => { c.status = status; c.updatedAt = now(); });
  }

  /* ---------- kunskap ---------- */
  knowledge() { return this.d.knowledge; }

  applyKnowledgeDecision(user, id, decision, note) {
    const k = this.d.knowledge.find((x) => x.id === id);
    if (!k) return;
    this.store.tx(() => {
      k.status = { approve: 'godkand', reject: 'avvisad', revise: 'andring' }[decision];
      if (note) k.note = note;
    });
  }

  rollbackKnowledge(user, id) {
    const k = this.d.knowledge.find((x) => x.id === id);
    if (!k || k.versions.length < 2) return { error: 'Det finns ingen tidigare version.', status: 409 };
    const prev = k.versions[k.versions.length - 2];
    this.store.tx(() => { k.versions.push({ v: k.versions.length + 1, text: prev.text, at: now(), rollbackOf: prev.v }); });
    this.audit(user, 'kunskap.återställd', k.title, { till: prev.v });
    return { knowledge: this.knowledge() };
  }

  /* ---------- marknadsföringskö ---------- */
  toMarketingQueue(missionId) {
    const st = this.missions.state(missionId);
    if (!st.agents.marketing.participated) return;
    const m = this.missions.get(missionId);
    this.store.tx((d) => {
      if (d.marketing.some((x) => x.missionId === missionId)) return;
      d.marketing.unshift({ id: uid(), title: m.title, channel: 'Ej vald', status: 'godkänt utkast', missionId, example: false, createdAt: now() });
    });
  }

  /* ---------- översikt, ekonomi, drift ---------- */
  overview(days) {
    const since = Date.now() - days * 864e5;
    const inRange = (iso) => Date.parse(iso) >= since;
    const missions = this.d.missions.filter((m) => inRange(m.createdAt));
    const approved = this.d.events.filter((e) => e.type === 'mission.approved' && inRange(e.ts)).length;
    const open = this.d.inbox.filter((i) => i.status === 'open').length;
    const deferred = this.d.inbox.filter((i) => i.status === 'deferred').length;
    const team = Object.fromEntries(AGENT_IDS.map((id) => [id, 0]));
    for (const m of this.d.missions) {
      const st = this.missions.state(m.id);
      if (st.terminal) continue;
      for (const [id, a] of Object.entries(st.agents)) if (a.status === 'working') team[id] += 1;
    }
    return {
      days,
      digest: { missions: missions.length, approved, open, deferred, costSek: this.d.events.filter((e) => inRange(e.ts)).reduce((s, e) => s + (Number(e.data && e.data.costSek) || 0), 0) },
      budget: this.budget(),
      working: team,
      health: this.healthSummary(),
      business: {
        example: true,
        kpis: [
          { label: 'Aktiva medlemmar', value: '—', note: 'Ej kopplat' },
          { label: 'Intäkter denna månad', value: '—', note: 'Ej kopplat' },
          { label: 'Daily Card hämtade', value: '—', note: 'Ej kopplat' },
          { label: 'Öppna supportärenden', value: '—', note: 'Ej kopplat' },
        ],
      },
    };
  }

  finance() {
    const byAgent = AGENT_IDS.map((id) => ({ id, name: NAME[id], spentSek: this.agentMonthSpend(id), limitSek: this.role(id).costLimitSek }));
    const byMission = this.d.missions.map((m) => ({ id: m.id, title: m.title, mode: m.mode, costSek: this.missions.cost(m.id), createdAt: m.createdAt })).reverse().slice(0, 30);
    return {
      budget: this.budget(),
      byAgent, byMission,
      example: {
        note: 'Exempeldata. Intäkter, krediter och medlemskap kopplas in när betalningar och konton finns.',
        rows: [
          { label: 'Intäkter', value: '0 kr' },
          { label: 'Kostnader för AI (kunder)', value: '0 kr' },
          { label: 'Skattereserv', value: '0 kr' },
          { label: 'Utdelade krediter', value: '0' },
          { label: 'Återbetalningar', value: '0' },
        ],
      },
    };
  }

  healthSummary() {
    const b = this.budget();
    const failed = this.d.events.filter((e) => e.type === 'mission.failed').length;
    return {
      server: 'ok',
      mode: this.cfg.mode,
      paused: b.paused,
      budget: b.stopped ? 'stopp' : b.warning ? 'varning' : 'ok',
      incidents: failed + this.errors.length,
    };
  }

  health() {
    let size = 0;
    try { size = fs.statSync(this.store.file).size; } catch (e) { /* */ }
    const last = this.d.events[this.d.events.length - 1];
    return {
      ...this.healthSummary(),
      startedAt: this.startedAt,
      uptimeSec: Math.round(process.uptime()),
      node: process.version,
      host: os.hostname(),
      dataFileKb: Math.round(size / 1024),
      events: this.d.events.length,
      lastEventAt: last ? last.ts : null,
      sessions: this.d.sessions.filter((s) => Date.parse(s.expiresAt) > Date.now()).length,
      planFiles: this.sources.list().length,
      planDirs: this.sources.dirs.map((d) => ({ dir: d, exists: fs.existsSync(d) })),
      siteDir: this.siteDir,
      incidentsList: [
        ...this.d.events.filter((e) => e.type === 'mission.failed').map((e) => ({ ts: e.ts, msg: 'Uppdrag misslyckades: ' + (e.data.error || '') })),
        ...this.errors.map((e) => ({ ts: e.ts, msg: e.msg })),
      ].slice(-20).reverse(),
      security: {
        openSignup: false,
        owner: !!this.auth.owner(),
        relatives: this.d.users.filter((u) => u.role === 'relative' && !u.revokedAt).length,
        activeInvites: this.d.invites.filter((i) => !i.usedAt && !i.revokedAt && Date.parse(i.expiresAt) > Date.now()).length,
        runtimeEndpoint: this.cfg.mode === 'external' ? 'på (med nyckel)' : 'av',
      },
    };
  }

  auditLog(limit = 300) {
    return this.d.audit.slice(-limit).reverse();
  }

  /* Vad en agent får se, för den riktiga Freebuff-processen. Kontrolleras per område. */
  contextFor(agent, scope) {
    const r = this.role(agent);
    if (!r) return { error: 'Okänd agent.', status: 404 };
    if (!r.scopes.includes(scope)) return { error: `${NAME[agent]} har inte behörighet till ${SCOPES[scope] || scope}.`, status: 403 };
    switch (scope) {
      case 'planunderlag': return { items: this.sources.publicList().map(({ id, name, dir, modifiedAt }) => ({ id, name, dir, modifiedAt })) };
      case 'kunskap': return { items: this.d.knowledge.filter((k) => k.status === 'godkand').map((k) => ({ id: k.id, title: k.title, area: k.area, text: k.versions[k.versions.length - 1].text })) };
      case 'innehall': return { items: this.content().map(({ id, title, cards, statusLabel }) => ({ id, title, cards, status: statusLabel })) };
      case 'marknad': return { items: this.d.marketing.map(({ id, title, channel, status }) => ({ id, title, channel, status })) };
      case 'ekonomi': { const b = this.budget(); return { budget: { monthlySek: b.monthlySek, spentSek: b.spentSek, paused: b.paused } }; }
      default: return { items: [], note: 'Inte kopplat ännu.' };
    }
  }

  policy() {
    return { scopes: SCOPES, forbidden: FORBIDDEN, needsFounder: NEEDS_FOUNDER };
  }
}

function countBy(arr, fn) {
  const o = {};
  for (const x of arr) { const k = fn(x); o[k] = (o[k] || 0) + 1; }
  return o;
}

function findSiteDir(explicit) {
  const root = path.resolve(__dirname, '..', '..');
  const cands = [explicit, root, path.join(root, 'Dev', 'site'), path.join(root, 'site')].filter(Boolean);
  return cands.find((d) => fs.existsSync(path.join(d, 'deck', 'web-deck.json'))) || null;
}

function readDeck(dir) {
  if (!dir) return null;
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'deck', 'web-deck.json'), 'utf8')); } catch (e) { return null; }
}

module.exports = { Control, CONTENT_STEPS, CONTENT_LABEL };
