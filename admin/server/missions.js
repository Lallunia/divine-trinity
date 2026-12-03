'use strict';
/* Uppdrag och deras händelser.
   All status (vem som lyser, vad som väntar, vilket svar som finns) räknas fram
   ur händelseloggen på servern. Både demosimulatorn och en framtida verklig
   Freebuff skickar händelser genom samma emit(). */
const crypto = require('crypto');
const { EventEmitter } = require('events');
const { CHIEF, SPECIALISTS, AGENT_IDS } = require('./team');

const EVENT_TYPES = new Set([
  'mission.created',
  'agent.started',     // agenten börjar arbeta -> ljusringen tänds
  'agent.delegated',   // bara Freebuff: ger ett deluppdrag till en specialist
  'agent.waiting',     // Freebuff väntar på specialister
  'agent.source',      // en källa som agenten använde
  'agent.progress',    // fritext om vad som händer
  'agent.completed',   // klart -> ljuset slocknar
  'agent.failed',      // fel -> ljuset slocknar
  'agent.cancelled',   // avbrutet -> ljuset slocknar
  'mission.answer',    // Freebuffs samlade svar (en version)
  'mission.approved',
  'mission.change_requested',
  'mission.cancelled',
  'mission.failed',
  'mission.rejected',  // ägaren avvisade svaret
]);

const TERMINAL = new Set(['awaiting_review', 'approved', 'cancelled', 'failed', 'rejected']);

class Missions extends EventEmitter {
  constructor(store) {
    super();
    this.setMaxListeners(200);
    this.store = store;
  }

  get(id) {
    return this.store.data.missions.find((m) => m.id === id) || null;
  }

  /* ---------- behörighet (kontrolleras på servern för allt) ---------- */
  canView(user, mission) {
    if (!user || !mission || user.revokedAt) return false;
    if (user.role === 'owner') return true;
    return this.store.data.shares.some((s) => s.missionId === mission.id && s.userId === user.id);
  }

  canComment(user, mission) {
    return this.canView(user, mission); // anhöriga: läsa + kommentera delade uppdrag
  }

  canManage(user) {
    return !!user && !user.revokedAt && user.role === 'owner';
  }

  listFor(user) {
    return this.store.data.missions
      .filter((m) => this.canView(user, m))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((m) => {
        const st = this.state(m.id);
        return { id: m.id, title: m.title, createdAt: m.createdAt, mode: m.mode, status: st.status, isSample: !!m.isSample };
      });
  }

  create(user, { prompt, title, sourceIds, mode, isSample }) {
    const m = {
      id: crypto.randomUUID(),
      title: (String(title || '').trim() || deriveTitle(prompt)).slice(0, 120),
      prompt: String(prompt).trim().slice(0, 4000),
      sourceIds: Array.isArray(sourceIds) ? sourceIds.slice(0, 10).map(String) : [],
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      mode,
      isSample: !!isSample,
      costSek: 0,
    };
    this.store.tx((d) => d.missions.push(m));
    this.emitEvent(m.id, { type: 'mission.created', agent: CHIEF.id, data: { title: m.title, mode } });
    return m;
  }

  events(missionId) {
    return this.store.data.events.filter((e) => e.missionId === missionId);
  }

  /* Den enda vägen in för händelser: simulator, verklig Freebuff och användaråtgärder. */
  emitEvent(missionId, { type, agent, data }) {
    if (!EVENT_TYPES.has(type)) throw new Error('Okänd händelsetyp: ' + type);
    if (agent && !AGENT_IDS.includes(agent)) throw new Error('Okänd agent: ' + agent);
    if (type === 'agent.delegated' && agent !== CHIEF.id) throw new Error('Bara Freebuff delegerar.');
    if (type === 'agent.delegated' && (!data || !SPECIALISTS.some((s) => s.id === data.to))) throw new Error('Delegering måste gå till en av de sex specialisterna.');
    if (type === 'agent.waiting' && agent !== CHIEF.id) throw new Error('Bara Freebuff väntar på specialister.');
    if (type === 'mission.answer' && agent !== CHIEF.id) throw new Error('Bara Freebuff lämnar slutsvaret.');
    if (!this.get(missionId)) throw new Error('Uppdraget finns inte.');
    if (this.guard) this.guard({ missionId, type, agent, data: data || {} });
    const ev = this.store.tx((d) => {
      const e = { seq: this.store.nextSeq(), missionId, ts: new Date().toISOString(), type, agent: agent || null, data: data || {} };
      d.events.push(e);
      return e;
    });
    this.emit('event', ev);
    return ev;
  }

  /* ---------- härled läget ur händelserna ---------- */
  state(missionId) {
    const agents = {};
    for (const id of AGENT_IDS) {
      agents[id] = { status: 'idle', subtask: null, sources: [], result: null, notes: [], waitingFor: [], startedAt: null, endedAt: null, participated: false, cancelled: false };
    }
    const versions = [];
    const timeline = [];
    let status = 'running';
    let approvedVersion = null;
    let lastChange = null;
    let round = 1;

    for (const e of this.events(missionId)) {
      const a = e.agent && agents[e.agent];
      timeline.push(e);
      switch (e.type) {
        case 'mission.created':
          status = 'running';
          break;
        case 'agent.started':
          a.status = 'working';
          a.participated = true;
          a.cancelled = false;
          a.waitingFor = [];
          a.startedAt = e.ts;
          a.endedAt = null;
          if (e.data.subtask) a.subtask = e.data.subtask;
          if (e.data.note) a.notes.push(e.data.note);
          break;
        case 'agent.delegated': {
          const t = agents[e.data.to];
          t.subtask = e.data.subtask || t.subtask;
          t.participated = true;
          break;
        }
        case 'agent.waiting':
          a.status = 'waiting';
          a.waitingFor = e.data.on || [];
          break;
        case 'agent.source':
          a.sources.push(e.data.source);
          break;
        case 'agent.progress':
          a.notes.push(e.data.note);
          break;
        case 'agent.completed':
          a.status = 'done';
          a.waitingFor = [];
          a.endedAt = e.ts;
          if (e.data.result) a.result = e.data.result;
          break;
        case 'agent.failed':
          a.status = 'error';
          a.endedAt = e.ts;
          a.result = e.data.error || a.result;
          break;
        case 'agent.cancelled':
          a.status = 'idle';
          a.cancelled = true;
          a.waitingFor = [];
          a.endedAt = e.ts;
          break;
        case 'mission.answer':
          versions.push({ version: e.data.version, content: e.data.content, prewritten: !!e.data.prewritten, createdAt: e.ts, basedOnChange: e.data.basedOnChange || null });
          status = 'awaiting_review';
          break;
        case 'mission.approved':
          status = 'approved';
          approvedVersion = e.data.version;
          break;
        case 'mission.change_requested':
          status = 'running';
          lastChange = { version: e.data.version, note: e.data.note, at: e.ts };
          round += 1;
          break;
        case 'mission.cancelled':
          status = 'cancelled';
          break;
        case 'mission.failed':
          status = 'failed';
          break;
        case 'mission.rejected':
          status = 'rejected';
          break;
        default:
          break;
      }
    }
    return { status, agents, versions, approvedVersion, lastChange, round, timeline, terminal: TERMINAL.has(status) };
  }

  /* ---------- delning, kommentarer, godkännanden ---------- */
  sharesFor(missionId) {
    return this.store.data.shares.filter((s) => s.missionId === missionId);
  }

  share(missionId, userId, ownerId) {
    const u = this.store.data.users.find((x) => x.id === userId);
    if (!u || u.revokedAt || u.role === 'owner') return false;
    if (this.sharesFor(missionId).some((s) => s.userId === userId)) return true;
    this.store.tx((d) => d.shares.push({ missionId, userId, permission: 'read_comment', sharedBy: ownerId, createdAt: new Date().toISOString() }));
    return true;
  }

  unshare(missionId, userId) {
    this.store.tx((d) => { d.shares = d.shares.filter((s) => !(s.missionId === missionId && s.userId === userId)); });
  }

  comments(missionId) {
    const users = this.store.data.users;
    return this.store.data.comments.filter((c) => c.missionId === missionId).map((c) => {
      const u = users.find((x) => x.id === c.userId);
      return { id: c.id, body: c.body, createdAt: c.createdAt, author: u ? u.name : 'Okänd', role: u ? u.role : null };
    });
  }

  addComment(missionId, user, body) {
    const c = { id: crypto.randomUUID(), missionId, userId: user.id, body: String(body).trim().slice(0, 2000), createdAt: new Date().toISOString() };
    this.store.tx((d) => d.comments.push(c));
    this.emit('comment', c);
    return c;
  }

  approve(missionId, user, version) {
    const st = this.state(missionId);
    const latest = st.versions[st.versions.length - 1];
    if (!latest || st.status !== 'awaiting_review') return { error: 'Det finns inget svar som väntar på granskning.', status: 409 };
    if (Number(version) !== latest.version) return { error: 'Den versionen är inte den senaste.', status: 409 };
    const approval = { id: crypto.randomUUID(), missionId, version: latest.version, content: latest.content, approvedBy: user.id, approvedAt: new Date().toISOString() };
    this.store.tx((d) => d.approvals.push(approval));
    this.emitEvent(missionId, { type: 'mission.approved', agent: null, data: { version: latest.version, approvalId: approval.id } });
    return { approval };
  }

  approvals(missionId) {
    return this.store.data.approvals.filter((a) => a.missionId === missionId);
  }

  requestChange(missionId, version, note) {
    const st = this.state(missionId);
    const latest = st.versions[st.versions.length - 1];
    if (!latest || st.status !== 'awaiting_review') return { error: 'Ändring kan bara begäras på ett svar som väntar på granskning.', status: 409 };
    if (Number(version) !== latest.version) return { error: 'Den versionen är inte den senaste.', status: 409 };
    const ev = this.emitEvent(missionId, { type: 'mission.change_requested', agent: null, data: { version: latest.version, note: String(note || '').trim().slice(0, 2000) } });
    return { event: ev };
  }

  reject(missionId, version, note) {
    const st = this.state(missionId);
    const latest = st.versions[st.versions.length - 1];
    if (!latest || st.status !== 'awaiting_review') return { error: 'Bara ett svar som väntar på granskning kan avvisas.', status: 409 };
    if (Number(version) !== latest.version) return { error: 'Den versionen är inte den senaste.', status: 409 };
    this.emitEvent(missionId, { type: 'mission.rejected', agent: null, data: { version: latest.version, note: String(note || '').trim().slice(0, 2000) } });
    return { ok: true };
  }

  /* Kostnad i kronor för ett uppdrag: summan av costSek som rapporterats i händelserna. */
  cost(missionId) {
    return this.events(missionId).reduce((sum, e) => sum + (Number(e.data && e.data.costSek) || 0), 0);
  }

  cancel(missionId) {
    const st = this.state(missionId);
    if (st.terminal) return { error: 'Uppdraget är inte igång.', status: 409 };
    for (const [id, a] of Object.entries(st.agents)) {
      if (a.status === 'working' || a.status === 'waiting') this.emitEvent(missionId, { type: 'agent.cancelled', agent: id, data: {} });
    }
    this.emitEvent(missionId, { type: 'mission.cancelled', agent: null, data: {} });
    return { ok: true };
  }
}

function deriveTitle(prompt) {
  const s = String(prompt || '').replace(/\s+/g, ' ').trim();
  return s.length > 70 ? s.slice(0, 67).replace(/\s+\S*$/, '') + '…' : s || 'Nytt uppdrag';
}

module.exports = { Missions, EVENT_TYPES };
