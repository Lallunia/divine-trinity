'use strict';
/* Divine Trinity · privat adminportal.
   En liten Node-server utan beroenden: inloggning, uppdrag, händelseström (SSE)
   och statiska filer. Lyssnar bara på 127.0.0.1 som standard. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const { Store } = require('./db');
const { Auth, publicUser, publicInvite } = require('./auth');
const { Missions, EVENT_TYPES } = require('./missions');
const { Sources } = require('./sources');
const { CHIEF, SPECIALISTS, AGENT_IDS } = require('./team');
const { DemoProvider, SAMPLE_PROMPT, isSamplePrompt } = require('./providers/demo');
const { ExternalProvider } = require('./providers/external');
const { Control } = require('./control');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const COOKIE = 'dt_admin';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

function createPortal(opts = {}) {
  const cfg = {
    dataDir: opts.dataDir || process.env.ADMIN_DATA_DIR || path.join(ROOT, 'data'),
    planDirs: opts.planDirs || [
      path.join(ROOT, 'planunderlag'),
      // På Bows Mac ligger planmapparna bredvid admin/ i webbplatsmappen.
      ...['Planning', 'Decisions'].map((d) => path.join(ROOT, '..', d)).filter((d) => fs.existsSync(d)),
      ...(process.env.PLAN_DIRS || '').split(':').filter(Boolean),
    ],
    siteDir: opts.siteDir || process.env.SITE_DIR || null,
    mode: opts.mode || process.env.AGENT_MODE || 'demo',
    demoSpeed: opts.demoSpeed != null ? opts.demoSpeed : Number(process.env.DEMO_SPEED || 1),
    runtimeToken: opts.runtimeToken != null ? opts.runtimeToken : process.env.FREEBUFF_RUNTIME_TOKEN || '',
    secureCookie: opts.secureCookie != null ? opts.secureCookie : process.env.ADMIN_COOKIE_SECURE === '1',
    log: opts.log || ((m) => console.log('[admin] ' + m)),
  };
  if (!['demo', 'external'].includes(cfg.mode)) throw new Error('AGENT_MODE måste vara "demo" eller "external".');

  const store = new Store(cfg.dataDir);
  const auth = new Auth(store);
  const missions = new Missions(store);
  const sources = new Sources(cfg.planDirs);
  const demo = new DemoProvider({ missions, sources, speed: cfg.demoSpeed, log: cfg.log });
  const external = new ExternalProvider({ missions, token: cfg.runtimeToken });
  const provider = cfg.mode === 'external' ? external : demo;
  const control = new Control({ store, missions, sources, auth, cfg });
  if (cfg.mode === 'external' && !external.enabled) throw new Error('AGENT_MODE=external kräver FREEBUFF_RUNTIME_TOKEN.');

  /* ---------- hjälpfunktioner ---------- */
  function send(res, status, body, headers = {}) {
    const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
    res.writeHead(status, {
      ...SECURITY_HEADERS,
      'Cache-Control': 'no-store',
      ...(isJson ? { 'Content-Type': 'application/json; charset=utf-8' } : {}),
      ...headers,
    });
    res.end(isJson ? JSON.stringify(body) : body);
  }
  const fail = (res, status, error) => send(res, status, { error });

  function cookies(req) {
    const out = {};
    for (const part of (req.headers.cookie || '').split(';')) {
      const i = part.indexOf('=');
      if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return out;
  }

  function sessionCookie(tokenValue, maxAge) {
    return `${COOKIE}=${tokenValue}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${cfg.secureCookie ? '; Secure' : ''}`;
  }

  function readJson(req) {
    return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on('data', (c) => {
        size += c.length;
        if (size > 64 * 1024) { reject(Object.assign(new Error('För stor begäran.'), { status: 413 })); req.destroy(); return; }
        chunks.push(c);
      });
      req.on('end', () => {
        if (!chunks.length) return resolve({});
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { reject(Object.assign(new Error('Ogiltig JSON.'), { status: 400 })); }
      });
      req.on('error', reject);
    });
  }

  function clientIp(req) {
    return req.socket.remoteAddress || 'okänd';
  }

  function serveFile(res, file, extraHeaders = {}) {
    const p = path.resolve(PUBLIC, file);
    if (!p.startsWith(PUBLIC + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) return fail(res, 404, 'Hittades inte.');
    send(res, 200, fs.readFileSync(p), { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...extraHeaders });
  }

  function missionView(user, m) {
    const st = missions.state(m.id);
    const chosen = sources.byIds(m.sourceIds || []).map((s) => s.name);
    const users = store.data.users;
    const owner = missions.canManage(user);
    return {
      mission: { id: m.id, title: m.title, prompt: m.prompt, createdAt: m.createdAt, mode: m.mode, isSample: !!m.isSample, costSek: m.costSek || 0, planSources: chosen },
      state: { status: st.status, round: st.round, agents: st.agents, versions: st.versions, approvedVersion: st.approvedVersion, lastChange: st.lastChange },
      timeline: st.timeline.map((e) => ({ seq: e.seq, ts: e.ts, type: e.type, agent: e.agent, data: e.data })),
      comments: missions.comments(m.id),
      approvals: missions.approvals(m.id).map((a) => ({ id: a.id, version: a.version, content: a.content, approvedAt: a.approvedAt })),
      shares: owner ? missions.sharesFor(m.id).map((s) => {
        const u = users.find((x) => x.id === s.userId);
        return { userId: s.userId, name: u ? u.name : '?', permission: s.permission, createdAt: s.createdAt };
      }) : undefined,
      permissions: { manage: owner, comment: missions.canComment(user, m) },
    };
  }

  /* SSE-klienter: { res, token } – behörigheten kontrolleras igen vid varje händelse. */
  const streams = new Set();

  function pushToStreams(missionId, payload) {
    for (const s of streams) {
      const user = auth.userForToken(s.token);
      if (!user) { endStream(s, 'Sessionen gäller inte längre.'); continue; }
      const m = missions.get(missionId);
      if (!m || !missions.canView(user, m)) continue;
      s.res.write(`event: mission\ndata: ${JSON.stringify(payload)}\n\n`);
    }
  }

  function endStream(s, reason) {
    try { s.res.write(`event: revoked\ndata: ${JSON.stringify({ reason })}\n\n`); s.res.end(); } catch (e) { /* stängd */ }
    streams.delete(s);
  }

  missions.on('event', (ev) => pushToStreams(ev.missionId, { missionId: ev.missionId, seq: ev.seq, type: ev.type, agent: ev.agent }));
  missions.on('comment', (c) => pushToStreams(c.missionId, { missionId: c.missionId, type: 'comment' }));

  const heartbeat = setInterval(() => {
    for (const s of streams) {
      if (!auth.userForToken(s.token)) endStream(s, 'Sessionen gäller inte längre.');
      else s.res.write(': ping\n\n');
    }
  }, 15000);
  heartbeat.unref();

  /* Efter en ändring av delningar/åtkomst: säg till öppna flikar att hämta om. */
  function nudgeAll() {
    for (const s of streams) {
      if (!auth.userForToken(s.token)) endStream(s, 'Åtkomsten har återkallats.');
      else s.res.write(`event: access\ndata: {}\n\n`);
    }
  }

  /* ---------- API ---------- */
  async function api(req, res, url, user, tokenValue) {
    const method = req.method;
    const p = url.pathname;
    let m;

    // Skydd mot förfalskade begäranden från andra sajter.
    if (method !== 'GET' && method !== 'HEAD') {
      if (req.headers['x-dt-admin'] !== '1') return fail(res, 403, 'Begäran saknar portalens huvud.');
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) return fail(res, 403, 'Fel ursprung.');
    }

    if (p === '/api/config' && method === 'GET') {
      return send(res, 200, {
        mode: cfg.mode,
        modeLabel: provider.label,
        demo: cfg.mode === 'demo',
        costLabel: cfg.mode === 'demo' ? 'Kostnad i demoläget: 0 kr' : 'Kostnaden beror på vald AI-leverantör',
        team: { chief: CHIEF, specialists: SPECIALISTS },
        samplePrompt: SAMPLE_PROMPT,
        budgetPaused: !!(store.data.settings.budget && store.data.settings.budget.paused),
        ownerExists: !!auth.owner(),
      });
    }

    if (p === '/api/login' && method === 'POST') {
      const b = await readJson(req);
      const r = auth.login(b.email, b.password, clientIp(req));
      if (r.error) { control.audit(null, 'inloggning.misslyckad', String(b.email || '').slice(0, 120)); return fail(res, r.status, r.error); }
      control.audit(r.user, 'inloggning', r.user.email);
      return send(res, 200, { user: publicUser(r.user) }, { 'Set-Cookie': sessionCookie(r.token, 14 * 86400) });
    }

    if (p === '/api/invite/check' && method === 'POST') {
      const b = await readJson(req);
      const inv = auth.findUsableInvite(b.token);
      if (!inv) return fail(res, 410, 'Inbjudan är ogiltig, redan använd, återkallad eller har gått ut.');
      return send(res, 200, { label: inv.label, expiresAt: inv.expiresAt });
    }

    if (p === '/api/invite/accept' && method === 'POST') {
      const b = await readJson(req);
      const r = auth.acceptInvite(b.token, b);
      if (r.error) return fail(res, r.status, r.error);
      cfg.log(`inbjudan använd: ${r.user.email}`);
      control.audit(r.user, 'inbjudan.använd', r.user.name);
      return send(res, 200, { user: publicUser(r.user) }, { 'Set-Cookie': sessionCookie(r.token, 14 * 86400) });
    }

    /* Freebuff-processens API (bara i external-läge, med servernyckel). */
    if (p.startsWith('/api/runtime/')) return runtime(req, res, p, method);

    // Allt nedanför kräver inloggning.
    if (!user) return fail(res, 401, 'Du behöver logga in.');

    if (p === '/api/logout' && method === 'POST') {
      auth.logout(tokenValue);
      control.audit(user, 'utloggning', null);
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
    }

    if (p === '/api/me' && method === 'GET') return send(res, 200, { user: publicUser(user) });

    if (p === '/api/missions' && method === 'GET') return send(res, 200, { missions: missions.listFor(user) });

    if (p === '/api/missions' && method === 'POST') {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren kan ge Freebuff uppdrag.');
      const b = await readJson(req);
      const prompt = String(b.prompt || '').trim();
      if (prompt.length < 5) return fail(res, 400, 'Skriv vad Freebuff ska göra.');
      const blocked = control.canStartMission();
      if (blocked) return fail(res, 409, blocked);
      const known = new Set(sources.list().map((s) => s.id));
      const sourceIds = (Array.isArray(b.sourceIds) ? b.sourceIds : []).filter((id) => known.has(id));
      const mission = missions.create(user, { prompt, title: b.title, sourceIds, mode: cfg.mode, isSample: isSamplePrompt(prompt) });
      provider.start(mission);
      control.audit(user, 'uppdrag.skapat', mission.title);
      return send(res, 201, missionView(user, mission));
    }

    if ((m = /^\/api\/missions\/([0-9a-f-]{36})(\/.*)?$/.exec(p))) {
      const mission = missions.get(m[1]);
      const sub = m[2] || '';
      // Samma svar oavsett om uppdraget saknas eller inte är delat: en kopierad länk avslöjar inget.
      if (!mission || !missions.canView(user, mission)) return fail(res, 404, 'Uppdraget finns inte eller så har du inte åtkomst till det.');

      if (sub === '' && method === 'GET') return send(res, 200, missionView(user, mission));

      if (sub === '/comments' && method === 'POST') {
        if (!missions.canComment(user, mission)) return fail(res, 403, 'Du får inte kommentera det här uppdraget.');
        const b = await readJson(req);
        if (!String(b.body || '').trim()) return fail(res, 400, 'Kommentaren är tom.');
        missions.addComment(mission.id, user, b.body);
        return send(res, 201, missionView(user, mission));
      }

      // Resten är ägaråtgärder.
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren kan göra det.');

      if (sub === '/approve' && method === 'POST') {
        const b = await readJson(req);
        const r = missions.approve(mission.id, user, b.version);
        if (r.error) return fail(res, r.status, r.error);
        control.audit(user, 'uppdrag.godkänt', mission.title, { version: b.version });
        return send(res, 200, missionView(user, mission));
      }
      if (sub === '/request-change' && method === 'POST') {
        const b = await readJson(req);
        if (!String(b.note || '').trim()) return fail(res, 400, 'Beskriv vilken ändring du vill ha.');
        const r = missions.requestChange(mission.id, b.version, b.note);
        if (r.error) return fail(res, r.status, r.error);
        control.audit(user, 'uppdrag.ändring', mission.title, { note: b.note });
        return send(res, 200, missionView(user, mission));
      }
      if (sub === '/reject' && method === 'POST') {
        const b = await readJson(req);
        const r = missions.reject(mission.id, b.version, b.note);
        if (r.error) return fail(res, r.status, r.error);
        control.audit(user, 'uppdrag.avvisat', mission.title, { version: b.version });
        return send(res, 200, missionView(user, mission));
      }
      if (sub === '/cancel' && method === 'POST') {
        const r = missions.cancel(mission.id);
        if (r.error) return fail(res, r.status, r.error);
        control.audit(user, 'uppdrag.avbrutet', mission.title);
        return send(res, 200, missionView(user, mission));
      }
      if (sub === '/shares' && method === 'POST') {
        const b = await readJson(req);
        if (!missions.share(mission.id, String(b.userId || ''), user.id)) return fail(res, 400, 'Kan inte dela med den personen.');
        control.audit(user, 'uppdrag.delat', mission.title, { med: b.userId });
        nudgeAll();
        return send(res, 200, missionView(user, mission));
      }
      let sm;
      if ((sm = /^\/shares\/([0-9a-f-]{36})$/.exec(sub)) && method === 'DELETE') {
        missions.unshare(mission.id, sm[1]);
        control.audit(user, 'uppdrag.slutade.delas', mission.title, { med: sm[1] });
        nudgeAll();
        return send(res, 200, missionView(user, mission));
      }
      return fail(res, 404, 'Hittades inte.');
    }

    if (p === '/api/sources' && method === 'GET') {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren ser planunderlaget.');
      return send(res, 200, { sources: sources.publicList(), folder: 'admin/planunderlag/' });
    }

    if (p === '/api/members' && method === 'GET') {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren hanterar åtkomst.');
      return send(res, 200, {
        members: store.data.users.map(publicUser),
        invites: store.data.invites.map(publicInvite).reverse(),
      });
    }

    if ((m = /^\/api\/members\/([0-9a-f-]{36})$/.exec(p)) && method === 'DELETE') {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren hanterar åtkomst.');
      if (!auth.revokeUser(m[1])) return fail(res, 400, 'Kunde inte återkalla åtkomsten.');
      cfg.log('åtkomst återkallad för ' + m[1]);
      control.audit(user, 'åtkomst.återkallad', (store.data.users.find((u) => u.id === m[1]) || {}).name);
      nudgeAll();
      return send(res, 200, { ok: true });
    }

    if (p === '/api/invites' && method === 'POST') {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren kan bjuda in.');
      const b = await readJson(req);
      const r = auth.createInvite(user, { label: b.label, hours: b.hours });
      control.audit(user, 'inbjudan.skapad', r.invite.label, { gällerTill: r.invite.expiresAt });
      const base = `${cfg.secureCookie ? 'https' : 'http'}://${req.headers.host}`;
      // Token ligger efter # så att den inte skickas till servern i adressen eller hamnar i loggar.
      return send(res, 201, { invite: r.invite, link: `${base}/inbjudan#${r.token}` });
    }

    if ((m = /^\/api\/invites\/([0-9a-f-]{36})$/.exec(p)) && method === 'DELETE') {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren kan återkalla inbjudningar.');
      if (!auth.revokeInvite(m[1])) return fail(res, 400, 'Inbjudan kunde inte återkallas.');
      control.audit(user, 'inbjudan.återkallad', m[1]);
      return send(res, 200, { ok: true });
    }

    if (p.startsWith('/api/control/')) {
      if (!missions.canManage(user)) return fail(res, 403, 'Bara ägaren har tillgång till kontrollcentret.');
      return controlApi(req, res, p.slice('/api/control'.length), method, user, url);
    }

    if (p === '/api/stream' && method === 'GET') {
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      const s = { res, token: tokenValue };
      streams.add(s);
      req.on('close', () => streams.delete(s));
      return undefined;
    }

    return fail(res, 404, 'Hittades inte.');
  }

  async function controlApi(req, res, p, method, user, url) {
    let m;
    const done = (body) => { nudgeAll(); return send(res, 200, body); };
    if (p === '/overview' && method === 'GET') return send(res, 200, control.overview(url.searchParams.get('days') === '7' ? 7 : 1));
    if (p === '/inbox' && method === 'GET') return send(res, 200, { items: control.inbox() });
    if ((m = /^\/inbox\/([0-9a-f-]{36})$/.exec(p)) && method === 'POST') {
      const b = await readJson(req);
      const r = control.decide(user, m[1], b.decision, b.note);
      if (r.error) return fail(res, r.status, r.error);
      return done(r);
    }
    if (p === '/roles' && method === 'GET') return send(res, 200, { roles: control.roles(), policy: control.policy() });
    if ((m = /^\/roles\/([a-z]+)$/.exec(p)) && method === 'PUT') {
      const r = control.setRole(user, m[1], await readJson(req));
      if (r.error) return fail(res, r.status, r.error);
      return done(r);
    }
    if (p === '/finance' && method === 'GET') return send(res, 200, control.finance());
    if (p === '/budget' && method === 'PUT') return done({ budget: control.setBudget(user, await readJson(req)) });
    if (p === '/content' && method === 'GET') return send(res, 200, { content: control.content() });
    if ((m = /^\/content\/([0-9a-f-]{36})$/.exec(p)) && method === 'PUT') {
      const r = control.setContentStatus(user, m[1], (await readJson(req)).status);
      if (r.error) return fail(res, r.status, r.error);
      return done(r);
    }
    if (p === '/knowledge' && method === 'GET') return send(res, 200, { knowledge: control.knowledge() });
    if ((m = /^\/knowledge\/([0-9a-f-]{36})\/rollback$/.exec(p)) && method === 'POST') {
      const r = control.rollbackKnowledge(user, m[1]);
      if (r.error) return fail(res, r.status, r.error);
      return done(r);
    }
    if (p === '/marketing' && method === 'GET') return send(res, 200, { items: store.data.marketing });
    if (p === '/health' && method === 'GET') return send(res, 200, control.health());
    if (p === '/audit' && method === 'GET') return send(res, 200, { entries: control.auditLog() });
    if (p === '/register' && method === 'GET') {
      return send(res, 200, {
        missions: store.data.missions.slice().reverse().map((mm) => {
          const st = missions.state(mm.id);
          return {
            id: mm.id, title: mm.title, createdAt: mm.createdAt, status: st.status, mode: mm.mode, costSek: missions.cost(mm.id),
            versions: st.versions.length, approvedVersion: st.approvedVersion,
            tasks: Object.entries(st.agents).filter(([, a]) => a.participated).map(([id, a]) => ({ agent: id, subtask: a.subtask, status: a.status, sources: a.sources.length })),
          };
        }),
      });
    }
    return fail(res, 404, 'Hittades inte.');
  }

  async function runtime(req, res, p, method) {
    if (cfg.mode !== 'external' || !external.authorize(req.headers.authorization)) return fail(res, 401, 'Freebuffs anslutningspunkt är inte aktiverad eller nyckeln är fel.');
    if (p === '/api/runtime/missions' && method === 'GET') return send(res, 200, { missions: external.queue(), team: { chief: CHIEF, specialists: SPECIALISTS }, roles: control.roles().map(({ id, scopes, tools, never, costLimitSek }) => ({ id, scopes, tools, never, costLimitSek })), policy: control.policy() });
    let m;
    if ((m = /^\/api\/runtime\/agents\/([a-z]+)\/context\/([a-z]+)$/.exec(p)) && method === 'GET') {
      const r = control.contextFor(m[1], m[2]);
      if (r.error) return fail(res, r.status, r.error);
      return send(res, 200, r);
    }
    if ((m = /^\/api\/runtime\/missions\/([0-9a-f-]{36})\/events$/.exec(p)) && method === 'POST') {
      const mission = missions.get(m[1]);
      if (!mission || mission.mode !== 'external') return fail(res, 404, 'Uppdraget finns inte.');
      const b = await readJson(req);
      const allowed = new Set([...EVENT_TYPES].filter((t) => !['mission.created', 'mission.approved', 'mission.change_requested', 'mission.cancelled'].includes(t)));
      if (!allowed.has(b.type)) return fail(res, 400, 'Händelsetypen är inte tillåten från Freebuff.');
      if (b.agent && !AGENT_IDS.includes(b.agent)) return fail(res, 400, 'Okänd agent.');
      if (missions.state(mission.id).terminal) return fail(res, 409, 'Uppdraget är inte igång.');
      try {
        const ev = missions.emitEvent(mission.id, { type: b.type, agent: b.agent || null, data: b.data || {} });
        return send(res, 201, { seq: ev.seq });
      } catch (e) {
        control.noteError('Freebuff: ' + e.message);
        return fail(res, 400, e.message);
      }
    }
    return fail(res, 404, 'Hittades inte.');
  }

  /* ---------- sidor ---------- */
  async function handler(req, res) {
    const url = new URL(req.url, 'http://localhost');
    store.refresh();
    const tokenValue = cookies(req)[COOKIE];
    const user = auth.userForToken(tokenValue);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, res, url, user, tokenValue);
      if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Metoden stöds inte.');
      const p = url.pathname;
      if (p === '/login') return user ? send(res, 302, '', { Location: '/' }) : serveFile(res, 'login.html');
      if (p === '/inbjudan') return serveFile(res, 'invite.html');
      if (p === '/' || /^\/uppdrag\/[0-9a-f-]{36}$/.test(p)) {
        if (!user) return send(res, 302, '', { Location: '/login' + (p === '/' ? '' : '?next=' + encodeURIComponent(p)) });
        return serveFile(res, 'app.html');
      }
      if (p.startsWith('/assets/')) return serveFile(res, p.slice(1));
      if (p === '/favicon.ico' || p === '/favicon.svg') return serveFile(res, 'assets/favicon.svg', { 'Content-Type': MIME['.svg'] });
      return fail(res, 404, 'Hittades inte.');
    } catch (e) {
      if (e.status) return fail(res, e.status, e.message);
      cfg.log('fel: ' + (e.stack || e.message));
      return fail(res, 500, 'Något gick fel på servern.');
    }
  }

  const server = http.createServer(handler);
  server.on('close', () => clearInterval(heartbeat));
  provider.resumeAll();

  return { server, store, auth, missions, sources, demo, external, control, cfg, closeStreams: () => { for (const s of streams) { try { s.res.end(); } catch (e) { /* */ } } streams.clear(); } };
}

module.exports = { createPortal };

if (require.main === module) {
  const host = process.env.ADMIN_HOST || '127.0.0.1';
  const port = Number(process.env.ADMIN_PORT || 8790);
  const portal = createPortal();
  portal.server.listen(port, host, () => {
    const mode = portal.cfg.mode === 'demo' ? 'Demoläge – simulerade agenter (0 kr)' : 'Extern Freebuff-process';
    console.log(`\n  Divine Trinity · Adminportal\n  http://${host}:${port}/\n  Läge: ${mode}`);
    if (!portal.auth.owner()) console.log('\n  Inget ägarkonto ännu. Skapa det med:  npm run create-owner\n');
    else console.log('');
  });
}
