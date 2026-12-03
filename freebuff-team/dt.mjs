#!/usr/bin/env node
// Divine Trinity · Freebuffs koppling till adminportalen.
// Freebuff kör de här kommandona för att hämta uppdrag och rapportera varje steg.
// Nyckeln läses från filen .dt-freebuff-nyckel bredvid det här skriptet (eller DT_FREEBUFF_NYCKEL).
// Inget annat än portalens tre Freebuff-funktioner anropas.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUPABASE_URL = process.env.DT_SUPABASE_URL || 'https://pozlnugqmxtuybhanqtz.supabase.co'; // annan adress bara för lokala tester
const PUBLISHABLE_KEY = 'sb_publishable_AGl2CbDbbNU_VDYVkZL0AQ_lRNTZFP8'; // publik nyckel, samma som webbplatsen
const HERE = dirname(fileURLToPath(import.meta.url));
const AGENTS = ['freebuff', 'marketing', 'research', 'localization', 'support', 'technology', 'operations'];

function token() {
  if (process.env.DT_FREEBUFF_NYCKEL) return process.env.DT_FREEBUFF_NYCKEL.trim();
  const f = join(HERE, '.dt-freebuff-nyckel');
  if (!existsSync(f)) fail('Nyckel saknas. Skapa en under Drift & säkerhet i portalen och spara den i ' + f);
  return readFileSync(f, 'utf8').trim();
}
function fail(msg) { console.error('FEL: ' + msg); process.exit(1); }

async function rpc(fn, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: token(), ...args }),
  });
  const text = await r.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  if (!r.ok) fail((body && body.message) || text || `HTTP ${r.status}`);
  return body;
}

function readData(arg) {
  if (!arg) return {};
  const raw = arg.startsWith('@') ? readFileSync(arg.slice(1), 'utf8') : arg;
  try { return JSON.parse(raw); } catch { fail('Data måste vara JSON, eller @fil.json.'); }
}
const uuid = (x, what) => (/^[0-9a-f-]{36}$/i.test(x || '') ? x : fail(`Ange ${what} (id från "uppdrag").`));
const agent = (x) => (AGENTS.includes(x) ? x : fail('Agent måste vara en av: ' + AGENTS.join(', ')));

const [cmd, ...a] = process.argv.slice(2);
switch (cmd) {
  case 'uppdrag': {
    console.log(JSON.stringify(await rpc('adm_runtime_missions', {}), null, 2));
    break;
  }
  case 'vänta':
  case 'vanta': { // vänta [minuter]: väntar tills ett nytt uppdrag finns (kollar var 5:e sekund)
    const minutes = Math.min(Math.max(Number(a[0]) || 8, 1), 30);
    const until = Date.now() + minutes * 60000;
    console.log(`Väntar på nya uppdrag i upp till ${minutes} minuter…`);
    for (;;) {
      const r = await rpc('adm_runtime_missions', {});
      const fresh = r.missions.filter((m) => !m.alreadyStarted);
      if (fresh.length) { console.log('NYTT UPPDRAG:'); console.log(JSON.stringify({ ...r, missions: fresh }, null, 2)); break; }
      if (Date.now() > until) { console.log('Inga nya uppdrag än. Kör "node dt.mjs vänta" igen för att fortsätta vänta.'); break; }
      await new Promise((res) => setTimeout(res, 5000));
    }
    break;
  }
  case 'fil': { // fil <uppdrag> <agent> <fil-id>: planunderlag med radnummer
    const d = await rpc('adm_runtime_doc', { p_mission: uuid(a[0], 'uppdrag'), p_agent: agent(a[1]), p_doc: uuid(a[2], 'fil-id') });
    console.log(`# ${d.path} (område: ${d.scope})`);
    d.content.split('\n').forEach((line, i) => console.log(String(i + 1).padStart(5) + '  ' + line));
    break;
  }
  case 'steg': { // steg <uppdrag> <typ> <agent> [json | @fil.json]
    const id = await rpc('adm_runtime_event', { p_mission: uuid(a[0], 'uppdrag'), p_type: a[1], p_agent: agent(a[2]), p_data: readData(a[3]) });
    console.log('OK, steg ' + id);
    break;
  }
  case 'svar': { // svar <uppdrag> <svar.md>: Freebuffs slutsvar, väntar sedan på ägarens godkännande
    if (!a[1] || !existsSync(a[1])) fail('Ange filen med svaret, t.ex. svar.md');
    const content = readFileSync(a[1], 'utf8').trim();
    if (!content) fail('Svaret är tomt.');
    const id = await rpc('adm_runtime_event', { p_mission: uuid(a[0], 'uppdrag'), p_type: 'mission.answer', p_agent: 'freebuff', p_data: { content } });
    console.log('OK, svaret är lämnat för granskning (steg ' + id + ')');
    break;
  }
  case 'fel': { // fel <uppdrag> "<vad som gick fel>"
    const id = await rpc('adm_runtime_event', { p_mission: uuid(a[0], 'uppdrag'), p_type: 'mission.failed', p_agent: 'freebuff', p_data: { error: a.slice(1).join(' ') || 'Okänt fel' } });
    console.log('OK, uppdraget markerat som fel (steg ' + id + ')');
    break;
  }
  default:
    console.log(`Användning:
  node dt.mjs uppdrag                                   visa uppdrag som väntar
  node dt.mjs vänta [minuter]                           vänta tills ett nytt uppdrag kommer
  node dt.mjs fil <uppdrag> <agent> <fil-id>            läs planunderlag (med radnummer)
  node dt.mjs steg <uppdrag> <typ> <agent> '<json>'     rapportera ett steg (eller @fil.json)
  node dt.mjs svar <uppdrag> svar.md                    lämna Freebuffs slutsvar
  node dt.mjs fel <uppdrag> "<orsak>"                   markera uppdraget som misslyckat`);
}
