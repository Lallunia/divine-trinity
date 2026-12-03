'use strict';
/* Servertester: inloggning, behörighet, inbjudan, återkallning, demoflödet och omstart.
   Kör:  npm test   (inga beroenden, ingen AI, inget nätverk utöver localhost) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createPortal } = require('../server/index');
const { SAMPLE_PROMPT } = require('../server/providers/demo');

const PW = 'ett-langt-losenord-1';

function tmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

async function start(opts) {
  const portal = createPortal({ demoSpeed: 0.01, log: () => {}, ...opts });
  await new Promise((r) => portal.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${portal.server.address().port}`;
  return { portal, base, stop: () => new Promise((r) => { portal.closeStreams(); portal.demo.timers.forEach(clearTimeout); portal.server.close(r); portal.server.closeAllConnections && portal.server.closeAllConnections(); }) };
}

function client(base) {
  let cookie = '';
  async function req(method, p, body, headers = {}) {
    const res = await fetch(base + p, {
      method, redirect: 'manual',
      headers: { ...(cookie ? { cookie } : {}), ...(method !== 'GET' ? { 'content-type': 'application/json', 'x-dt-admin': '1' } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const sc = res.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* html */ }
    return { status: res.status, json, text, headers: res.headers };
  }
  return { req, get cookie() { return cookie; }, set cookie(v) { cookie = v; } };
}

async function waitFor(fn, ms = 5000) {
  const t = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t > ms) throw new Error('timeout');
    await new Promise((r) => setTimeout(r, 25));
  }
}

test('hela kedjan: ägare, provuppdrag, ljus i rätt ordning, godkännande, omstart, delning och återkallning', async () => {
  const dataDir = tmp('dt-admin-');
  const planDir = tmp('dt-plan-');
  let s = await start({ dataDir, planDirs: [planDir] });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });

  // Ingen öppen registrering
  const anon = client(s.base);
  assert.equal((await anon.req('POST', '/api/register', { email: 'x@y.se', password: PW })).status, 401);
  assert.equal((await anon.req('GET', '/api/missions')).status, 401);
  assert.equal((await anon.req('GET', '/')).status, 302);

  // CSRF-skydd: utan portalens huvud nekas ändringar
  const raw = await fetch(s.base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'bow@example.test', password: PW }) });
  assert.equal(raw.status, 403);

  const owner = client(s.base);
  assert.equal((await owner.req('POST', '/api/login', { email: 'bow@example.test', password: 'fel-losenord-123' })).status, 401);
  assert.equal((await owner.req('POST', '/api/login', { email: 'bow@example.test', password: PW })).status, 200);

  const created = await owner.req('POST', '/api/missions', { prompt: SAMPLE_PROMPT });
  assert.equal(created.status, 201);
  const id = created.json.mission.id;
  assert.equal(created.json.mission.isSample, true);
  assert.equal(created.json.mission.costSek, 0);

  const done = await waitFor(async () => {
    const r = await owner.req('GET', '/api/missions/' + id);
    return r.json.state.status === 'awaiting_review' && r.json;
  });

  // Ljusets ordning: Freebuff -> Research -> Customer Support -> Freebuff igen
  const starts = done.timeline.filter((e) => e.type === 'agent.started').map((e) => e.agent);
  assert.deepEqual(starts, ['freebuff', 'research', 'support', 'freebuff']);
  const waits = done.timeline.filter((e) => e.type === 'agent.waiting').map((e) => e.data.on.join());
  assert.deepEqual(waits, ['research', 'support']);
  // Research och Support arbetar aldrig samtidigt i provuppdraget, och Freebuff väntar under tiden
  for (const id2 of ['marketing', 'localization', 'technology', 'operations']) assert.equal(done.state.agents[id2].status, 'idle', id2 + ' ska stå som Ledig');
  assert.equal(done.state.agents.research.sources[0].label, 'Källa behöver bifogas');
  assert.equal(done.state.versions.length, 1);
  assert.match(done.state.versions[0].content, /Förskrivet demosvar/);

  // Godkänn version 1
  assert.equal((await owner.req('POST', `/api/missions/${id}/approve`, { version: 1 })).status, 200);
  await s.stop();

  // Omstart: uppdrag, resultat och godkännande finns kvar
  s = await start({ dataDir, planDirs: [planDir] });
  const owner2 = client(s.base);
  owner2.cookie = owner.cookie; // samma session efter omstart
  const after = await owner2.req('GET', '/api/missions/' + id);
  assert.equal(after.status, 200);
  assert.equal(after.json.state.status, 'approved');
  assert.equal(after.json.approvals[0].version, 1);
  assert.equal(after.json.state.agents.research.status, 'done');

  // Bjud in en anhörig via engångslänk
  const inv = await owner2.req('POST', '/api/invites', { label: 'Mamma', hours: 24 });
  assert.equal(inv.status, 201);
  const tokenValue = inv.json.link.split('#')[1];
  const rel = client(s.base);
  assert.equal((await rel.req('POST', '/api/invite/check', { token: tokenValue })).status, 200);
  assert.equal((await rel.req('POST', '/api/invite/accept', { token: tokenValue, name: 'Mamma', email: 'mamma@example.test', password: PW })).status, 200);
  // Engångslänk: andra gången fungerar den inte
  assert.equal((await client(s.base).req('POST', '/api/invite/accept', { token: tokenValue, name: 'X', email: 'x@example.test', password: PW })).status, 410);

  // Anhörig ser inget som inte delats. Kopierad direktlänk ger ingen åtkomst.
  assert.deepEqual((await rel.req('GET', '/api/missions')).json.missions, []);
  const denied = await rel.req('GET', '/api/missions/' + id);
  assert.equal(denied.status, 404);
  assert.equal((await rel.req('POST', `/api/missions/${id}/comments`, { body: 'hej' })).status, 404);
  // Okänd utan inloggning: skickas till inloggningen
  const anonLink = await client(s.base).req('GET', '/uppdrag/' + id);
  assert.equal(anonLink.status, 302);
  assert.match(anonLink.headers.get('location'), /^\/login/);
  // Anhörig får inte skapa uppdrag, se källor eller hantera åtkomst
  assert.equal((await rel.req('POST', '/api/missions', { prompt: 'Gör något åt mig' })).status, 403);
  assert.equal((await rel.req('GET', '/api/sources')).status, 403);
  assert.equal((await rel.req('GET', '/api/members')).status, 403);

  // Dela -> anhörig kan läsa och kommentera, men inte godkänna
  const relId = (await rel.req('GET', '/api/me')).json.user.id;
  assert.equal((await owner2.req('POST', `/api/missions/${id}/shares`, { userId: relId })).status, 200);
  const shared = await rel.req('GET', '/api/missions/' + id);
  assert.equal(shared.status, 200);
  assert.equal(shared.json.permissions.manage, false);
  assert.equal(shared.json.shares, undefined);
  assert.equal((await rel.req('POST', `/api/missions/${id}/comments`, { body: 'Fint svar!' })).status, 201);
  assert.equal((await rel.req('POST', `/api/missions/${id}/request-change`, { version: 1, note: 'x' })).status, 403);

  // Återkalla åtkomst: gäller från nästa begäran i samma öppna session
  assert.equal((await owner2.req('DELETE', '/api/members/' + relId)).status, 200);
  assert.equal((await rel.req('GET', '/api/missions/' + id)).status, 401);
  assert.equal((await rel.req('POST', '/api/login', { email: 'mamma@example.test', password: PW })).status, 401);

  await s.stop();
});

test('planunderlag ger riktig källhänvisning och ändringsbegäran skapar version 2', async () => {
  const dataDir = tmp('dt-admin-');
  const planDir = tmp('dt-plan-');
  fs.writeFileSync(path.join(planDir, 'plan.md'), '# Plan\n\nIntro.\n\nGästens Who I am-kort sparas i kontot när gästen registrerar sig.\n');
  const s = await start({ dataDir, planDirs: [planDir] });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW });
  const src = (await o.req('GET', '/api/sources')).json.sources;
  assert.equal(src.length, 1);
  assert.equal(src[0].mentionsWhoIAm, true);
  const id = (await o.req('POST', '/api/missions', { prompt: SAMPLE_PROMPT, sourceIds: [src[0].id] })).json.mission.id;
  const st = await waitFor(async () => { const r = await o.req('GET', '/api/missions/' + id); return r.json.state.status === 'awaiting_review' && r.json; });
  const cite = st.state.agents.research.sources[0];
  assert.equal(cite.found, true);
  assert.equal(cite.lines, '5');
  assert.match(cite.path, /plan\.md$/);
  assert.match(st.state.versions[0].content, /Who I am-kort sparas i kontot/);

  assert.equal((await o.req('POST', `/api/missions/${id}/request-change`, { version: 1, note: 'Kortare, tack.' })).status, 200);
  const v2 = await waitFor(async () => { const r = await o.req('GET', '/api/missions/' + id); return r.json.state.versions.length === 2 && r.json.state.status === 'awaiting_review' && r.json; });
  assert.match(v2.state.versions[1].content, /Kortare, tack\./);
  assert.equal(v2.state.agents.marketing.status, 'idle');
  // godkänn bara senaste versionen
  assert.equal((await o.req('POST', `/api/missions/${id}/approve`, { version: 1 })).status, 409);
  assert.equal((await o.req('POST', `/api/missions/${id}/approve`, { version: 2 })).status, 200);
  await s.stop();
});

test('två specialister kan arbeta samtidigt och avbrott släcker ljuset', async () => {
  const s = await start({ dataDir: tmp('dt-admin-'), planDirs: [], demoSpeed: 0.2 });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW });
  const id = (await o.req('POST', '/api/missions', { prompt: 'Ta fram en kampanj och bedöm kostnad och drift för den.' })).json.mission.id;
  const both = await waitFor(async () => {
    const r = await o.req('GET', '/api/missions/' + id);
    const a = r.json.state.agents;
    return a.marketing.status === 'working' && a.operations.status === 'working' && r.json;
  });
  assert.equal(both.state.agents.freebuff.status, 'waiting');
  assert.equal((await o.req('POST', `/api/missions/${id}/cancel`, {})).status, 200);
  const after = (await o.req('GET', '/api/missions/' + id)).json;
  assert.equal(after.state.status, 'cancelled');
  assert.ok(Object.values(after.state.agents).every((a) => a.status !== 'working' && a.status !== 'waiting'));
  await s.stop();
});

test('demouppdrag som avbröts av en omstart fortsätter där det slutade', async () => {
  const dataDir = tmp('dt-admin-');
  let s = await start({ dataDir, planDirs: [], demoSpeed: 0.3 });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW });
  const id = (await o.req('POST', '/api/missions', { prompt: SAMPLE_PROMPT })).json.mission.id;
  await waitFor(async () => (await o.req('GET', '/api/missions/' + id)).json.state.agents.research.status === 'working');
  await s.stop();
  s = await start({ dataDir, planDirs: [], demoSpeed: 0.01 });
  const o2 = client(s.base);
  o2.cookie = o.cookie;
  const fin = await waitFor(async () => { const r = await o2.req('GET', '/api/missions/' + id); return r.json.state.status === 'awaiting_review' && r.json; });
  assert.deepEqual(fin.timeline.filter((e) => e.type === 'agent.started').map((e) => e.agent), ['freebuff', 'research', 'support', 'freebuff']);
  assert.equal(fin.state.versions.length, 1);
  await s.stop();
});

test('Freebuffs anslutningspunkt: avstängd i demoläget, kräver nyckel och tillåter bara Freebuff att delegera', async () => {
  const demo = await start({ dataDir: tmp('dt-admin-'), planDirs: [] });
  assert.equal((await fetch(demo.base + '/api/runtime/missions', { headers: { authorization: 'Bearer x' } })).status, 401);
  await demo.stop();

  const KEY = 'test-nyckel-som-ar-lang-nog-1234567890';
  const s = await start({ dataDir: tmp('dt-admin-'), planDirs: [], mode: 'external', runtimeToken: KEY });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW });
  const id = (await o.req('POST', '/api/missions', { prompt: 'Skriv ett kort nyhetsbrev.' })).json.mission.id;
  const rt = (p, body, key = KEY) => fetch(s.base + p, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', 'x-dt-admin': '1' }, body: body && JSON.stringify(body) });
  assert.equal((await rt('/api/runtime/missions', null, 'fel')).status, 401);
  const q = await (await rt('/api/runtime/missions')).json();
  assert.equal(q.missions[0].id, id);
  assert.equal((await rt(`/api/runtime/missions/${id}/events`, { type: 'agent.delegated', agent: 'marketing', data: { to: 'support' } })).status, 400);
  assert.equal((await rt(`/api/runtime/missions/${id}/events`, { type: 'mission.approved', agent: null, data: {} })).status, 400);
  assert.equal((await rt(`/api/runtime/missions/${id}/events`, { type: 'agent.started', agent: 'freebuff', data: { subtask: 'Planera' } })).status, 201);
  assert.equal((await rt(`/api/runtime/missions/${id}/events`, { type: 'agent.delegated', agent: 'freebuff', data: { to: 'marketing', subtask: 'Skriv' } })).status, 201);
  const st = (await o.req('GET', '/api/missions/' + id)).json.state;
  assert.equal(st.agents.freebuff.status, 'working');
  assert.equal(st.agents.marketing.subtask, 'Skriv');
  await s.stop();
});

test('ägarkonto som skapas medan servern redan kör kan logga in direkt', async () => {
  const dataDir = tmp('dt-admin-');
  const s = await start({ dataDir, planDirs: [] });
  // som npm run create-owner: en separat process skriver filen
  const { Store } = require('../server/db');
  const { Auth } = require('../server/auth');
  new Auth(new Store(dataDir)).createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  assert.equal((await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW })).status, 200);
  const id = (await o.req('POST', '/api/missions', { prompt: 'Skriv ett nyhetsbrev.' })).json.mission.id;
  assert.ok(id);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, 'portal.json'), 'utf8')).users.length, 1);
  await s.stop();
});

test('kontrollcenter: inbox-beslut, rollbehörighet på servern, paus och bara för ägaren', async () => {
  const dataDir = tmp('dt-admin-');
  const planDir = tmp('dt-plan-');
  fs.writeFileSync(path.join(planDir, 'plan.md'), '- guest Who I Am retained on registration\n');
  const s = await start({ dataDir, planDirs: [planDir] });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW });
  const src = (await o.req('GET', '/api/sources')).json.sources[0];
  const id = (await o.req('POST', '/api/missions', { prompt: SAMPLE_PROMPT, sourceIds: [src.id] })).json.mission.id;
  await waitFor(async () => (await o.req('GET', '/api/missions/' + id)).json.state.agents.freebuff.status === 'done');
  const items = (await o.req('GET', '/api/control/inbox')).json.items;
  const mi = items.find((i) => i.kind === 'mission');
  assert.ok(mi.checks[0].ok);
  assert.ok(!mi.workDone.some((w) => /working/.test(w)));
  assert.equal(items.filter((i) => i.kind === 'knowledge').length, 3);
  // revise kräver kommentar, defer behåller ärendet, reject avslutar uppdraget
  assert.equal((await o.req('POST', '/api/control/inbox/' + mi.id, { decision: 'revise' })).status, 400);
  assert.equal((await o.req('POST', '/api/control/inbox/' + mi.id, { decision: 'defer' })).json.item.status, 'deferred');
  assert.equal((await o.req('POST', '/api/control/inbox/' + mi.id, { decision: 'reject', note: 'Nej' })).status, 200);
  assert.equal((await o.req('GET', '/api/missions/' + id)).json.state.status, 'rejected');
  // Utan behörighet till planunderlag nekas Research att använda källan
  assert.equal((await o.req('PUT', '/api/control/roles/research', { scopes: ['kunskap'] })).status, 200);
  assert.throws(() => s.portal.missions.emitEvent(id, { type: 'agent.source', agent: 'research', data: { source: { scope: 'planunderlag', path: 'x', lines: '1' } } }), /behörighet/);
  // Paus och budget sparas och loggas
  assert.equal((await o.req('PUT', '/api/control/budget', { paused: true })).json.budget.paused, true);
  const audit = (await o.req('GET', '/api/control/audit')).json.entries.map((e) => e.action);
  assert.ok(audit.includes('ai.pausad') && audit.includes('roll.ändrad') && audit.includes('inbox.reject'));
  // Anhörig når inte kontrollcentret
  const inv = await o.req('POST', '/api/invites', { label: 'Mamma', hours: 24 });
  const rel = client(s.base);
  await rel.req('POST', '/api/invite/accept', { token: inv.json.link.split('#')[1], name: 'Mamma', email: 'm@example.test', password: PW });
  for (const p of ['/api/control/inbox', '/api/control/overview', '/api/control/roles', '/api/control/audit', '/api/control/health']) assert.equal((await rel.req('GET', p)).status, 403, p);
  await s.stop();
});

test('pausad AI stoppar nya uppdrag och agentstarter i externt läge', async () => {
  const KEY = 'test-nyckel-som-ar-lang-nog-1234567890';
  const s = await start({ dataDir: tmp('dt-admin-'), planDirs: [], mode: 'external', runtimeToken: KEY });
  s.portal.auth.createOwner({ email: 'bow@example.test', name: 'Bow', password: PW });
  const o = client(s.base);
  await o.req('POST', '/api/login', { email: 'bow@example.test', password: PW });
  const id = (await o.req('POST', '/api/missions', { prompt: 'Skriv ett kort nyhetsbrev.' })).json.mission.id;
  await o.req('PUT', '/api/control/budget', { paused: true });
  assert.equal((await o.req('POST', '/api/missions', { prompt: 'Ett till uppdrag.' })).status, 409);
  const r = await fetch(s.base + `/api/runtime/missions/${id}/events`, { method: 'POST', headers: { authorization: 'Bearer ' + KEY, 'content-type': 'application/json', 'x-dt-admin': '1' }, body: JSON.stringify({ type: 'agent.started', agent: 'marketing', data: {} }) });
  assert.equal(r.status, 400);
  const ctx = await fetch(s.base + '/api/runtime/agents/marketing/context/ekonomi', { headers: { authorization: 'Bearer ' + KEY } });
  assert.equal(ctx.status, 403);
  await s.stop();
});
