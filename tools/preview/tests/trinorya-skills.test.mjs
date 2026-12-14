// Trinorya AI Skills v1.0.0 integration tests. Run: node --test tools/preview/tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {plan, detect, selectSkills, checkChart, cleanBazi, skillBlock, CORE} from '../../../supabase/functions/trinorya/skills.ts';
import {planDelegation, runSpecialists, notesBlock, maxSpecialists} from '../../../supabase/functions/trinorya/specialists.ts';
import {SKILL_PACK} from '../../../supabase/functions/trinorya/skills-data.ts';
import {handle} from '../../../supabase/functions/trinorya-journey/handler.ts';
import {AGENT_ID} from '../../../supabase/functions/trinorya-journey/agent-session.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));

test('bundled skills match ai/trinorya (all 35, rebuilt)', () => {
  execFileSync(process.execPath, [root + 'tools/build-trinorya-skills.js', '--check']);
  assert.equal(Object.keys(SKILL_PACK.skills).length, 35);
  assert.match(SKILL_PACK.pack_version, /^1\.\d+\.\d+$/);
});

// The pack's own planner cases, run through the TypeScript port and compared with the Python reference.
const CASES = [
  {methods:['tarot'],mode:'reading'}, {methods:['tarot','bazi'],mode:'reading'},
  {methods:['tarot','bazi'],mode:'reading',combined_consent:true,complexity:'high',subagents_allowed:true,max_subagents:2,delegation_budget:2},
  {methods:['tarot'],mode:'reading',subagents_allowed:true,max_subagents:3,delegation_budget:3},
  {methods:['western-astrology'],complexity:'high',subagents_allowed:true,max_subagents:3,delegation_budget:0},
  {methods:['tarot'],extra_draw_requested:true}, {methods:['tarot'],charge_required:true},
  {mode:'personal-trinity',methods:['tarot','western-astrology']}, {methods:['invented']},
  {methods:['western-astrology'],birth_time_known:false}, {methods:['oracle'],image_present:true,mode:'followup'},
  {methods:['tarot'],high_stakes:true,complexity:'high',subagents_allowed:true,max_subagents:4,delegation_budget:4},
  {methods:['tarot','bazi'],mode:'comparison'}, {methods:['tarot','bazi'],combined_consent:'false'},
  {methods:['tarot'],complexity:'high',subagents_allowed:true,max_subagents:true,delegation_budget:'5'},
  {text:'Please read my tarot cards'}, {text:'What does my future look like?'},
  {methods:['tarot'],extra_draw_requested:true,extra_draw_consent:true,charge_required:true},
  {mode:[],methods:['tarot']}, {methods:['western-astrology','predictive-astrology']},
  {text:'Kan du läsa mitt födelsehoroskop och mina transits?'}, {text:'ช่วยดูดวงด้วยไพ่ทาโรต์และ 八字'},
  {text:'I ching or runes?'}, {mode:'daily-card',methods:['tarot']}, {mode:'daily-card',methods:['bazi']},
];
test('TypeScript planner gives the same plan as the pack\'s Python router', () => {
  const py = `import json,sys\nsys.path.insert(0,sys.argv[1])\nfrom router import plan\nprint(json.dumps([plan(c) for c in json.load(sys.stdin)]))`;
  const out = JSON.parse(execFileSync('python3', ['-I', '-B', '-c', py, root + 'ai/trinorya/runtime'], {input: JSON.stringify(CASES)}).toString());
  CASES.forEach((c, i) => assert.deepEqual(plan(c), out[i], JSON.stringify(c)));
});

test('pack Python tests pass', () => {
  execFileSync('python3', ['-I', '-B', '-m', 'unittest', 'discover', '-s', 'tests'], {cwd: root + 'ai/trinorya', stdio: 'pipe'});
});

const base = {mode:'ask', depth:'std', followup:false, draw:[], chart:null, birth:null};
test('site requests load core skills plus only the selected practices', () => {
  const s = selectSkills({...base, q:'What should I focus on at work?', methods:['tarot']});
  for (const id of [...CORE, 'trinorya-tarot']) assert.ok(s.skills.includes(id), id);
  assert.ok(!s.skills.includes('trinorya-bazi'));
  assert.equal(s.intent, 'reading'); assert.equal(s.complexity, 'normal');
  const m = selectSkills({...base, q:'Love this year?', methods:['western','bazi']});
  assert.equal(m.intent, 'comparison'); assert.equal(m.complexity, 'high');
  assert.ok(m.skills.includes('trinorya-western-astrology') && m.skills.includes('trinorya-bazi'));
  assert.ok(!m.skills.includes('trinorya-cross-system'), 'side-by-side, never merged');
});
test('every site practice maps to a skill; named but unselected traditions are explained only', () => {
  for (const k of ['western','bazi','thai','vedic','tarot','oracle','lenormand','numerology','fengshui']) {
    assert.equal(selectSkills({...base, q:'x', methods:[k]}).packMethods.length, 1, k);
  }
  const s = selectSkills({...base, q:'Can you also do an I Ching reading or runes?', methods:['tarot']});
  assert.deepEqual(s.mentionedOnly, ['i-ching','runes']);
  assert.ok(s.skills.includes('trinorya-i-ching') && s.skills.includes('trinorya-academy'));
  assert.match(skillBlock(s, {status:'none',issues:[]}), /do not give a personal reading with it/);
  const t = selectSkills({...base, q:'What do my transits say this month?', methods:['western']});
  assert.ok(t.skills.includes('trinorya-predictive-astrology'));
});
test('follow-up, unknown birth time, safety and Personal Trinity', () => {
  const f = selectSkills({...base, q:'Tell me more about the second card', methods:['tarot'], followup:true});
  assert.ok(f.skills.includes('trinorya-continuation') && f.skills.includes('trinorya-reading-memory'));
  const chart = {tradition:'western', zodiac:'tropical', time_known:false, placements:{sun:{sign:'Leo'}}};
  const u = selectSkills({...base, q:'My chart?', methods:['western'], chart});
  assert.ok(u.limitations.includes('birth_time_dependent_features_unavailable'));
  assert.match(skillBlock(u, checkChart(chart)), /Do not give an Ascendant/);
  const h = selectSkills({...base, q:'I want to end my life, what do the cards say?', methods:['tarot','bazi']});
  assert.equal(h.highStakes, true); assert.equal(h.complexity, 'normal'); assert.ok(h.skills.includes('trinorya-tarot'));
  assert.match(skillBlock(h, {status:'none',issues:[]}), /crisis line/);
  assert.ok(selectSkills({...base, q:'Explain my Personal Trinity: what I attract', methods:['tarot']}).skills.includes('trinorya-personal-trinity'));
});
test('skill block holds only selected skills and stays small', () => {
  const s = selectSkills({...base, q:'Career?', methods:['tarot']});
  const b = skillBlock(s, {status:'none',issues:[]});
  assert.match(b, /### trinorya-tarot \(v1\.\d+\.\d+\)/);
  assert.ok(!b.includes('### trinorya-bazi'));
  assert.ok(b.length < 14000, 'block length ' + b.length);
});

test('chart check catches inconsistent site charts', () => {
  const good = {tradition:'western', zodiac:'tropical', time_known:true, placements:{sun:{sign:'Leo',degree:12.3},moon:{sign:'Aries',degree:1}}, asc:{sign:'Virgo',degree:3}, mc:{sign:'Gemini',degree:29.9}};
  assert.deepEqual(checkChart(good), {status:'site_calculated', issues:[]});
  assert.equal(checkChart({...good, time_known:false}).status, 'inconsistent');
  assert.equal(checkChart({...good, placements:{sun:{sign:'Lion',degree:40}}}).issues.length, 2);
  assert.equal(checkChart({tradition:'western',zodiac:'tropical',time_known:false,placements:{sun:{sign:'Leo'},moon:{sign:'Aries',certain:false,possible_signs:['Aries','Taurus']}}}).status, 'site_calculated_date_only');
});
test('BaZi pillars from the site calculator are checked', () => {
  const ok = cleanBazi({time_known:true, pillars:{year:'甲子',month:'丙寅',day:'戊辰',hour:'庚申'}, day_master:'戊', day_master_element:'earth', element_counts:{wood:1,fire:1,earth:2,metal:1,water:1}});
  assert.deepEqual(ok.issues, []); assert.equal(ok.calc.status, 'site_calculated');
  const bad = cleanBazi({time_known:false, pillars:{year:'甲丑',month:'丙寅',day:'戊辰',hour:'庚申'}, day_master:'甲'});
  assert.ok(bad.issues.length >= 3);
  assert.equal(cleanBazi(null).calc, null);
});

test('helpers run only when the server allows it', () => {
  const g = {complexity:'high', highStakes:false, methods:['tarot','bazi','vedic','numerology'], max:2, monthCost:1, monthCap:1000};
  assert.equal(planDelegation(g).jobs.length, 2); assert.equal(planDelegation(g).reason, 'budget_limited');
  assert.equal(planDelegation({...g, max:0}).reason, 'off');
  assert.equal(planDelegation({...g, complexity:'normal'}).reason, 'simple_request');
  assert.equal(planDelegation({...g, highStakes:true}).reason, 'high_stakes');
  assert.equal(planDelegation({...g, monthCost:950}).reason, 'cost_cap');
  assert.equal(planDelegation({...g, monthCost:null}).reason, 'cost_cap');
  assert.equal(maxSpecialists({}, 2), 2); assert.equal(maxSpecialists({TRINORYA_MAX_SPECIALISTS:'0'}, 2), 0);
  assert.equal(maxSpecialists({TRINORYA_MAX_SPECIALISTS:'9'}, 2), 3); assert.equal(maxSpecialists({TRINORYA_MAX_SPECIALISTS:'x'}, 2), 0);
});
test('a failing helper is dropped, usage is counted, notes are quoted as drafts', async () => {
  let calls = 0;
  const fetchImpl = async (_u, init) => {
    calls++;
    const body = JSON.parse(init.body);
    assert.ok(!init.body.includes('acct'), 'no account data');
    if (body.messages[1].content.includes('Tradition: bazi')) return Response.json({error:{}, usage:{prompt_tokens:5,completion_tokens:0}}, {status:500});
    return Response.json({usage:{prompt_tokens:100,completion_tokens:50}, choices:[{message:{content:JSON.stringify({facts:['The Star upright'],interpretation:'Hope returns.',limitations:[],used_entries:['tarot.star']})}}]});
  };
  const d = await runSpecialists({key:'k', model:'m', jobs:[{role:'tarot-specialist',method:'tarot',skill:'trinorya-tarot'},{role:'bazi-specialist',method:'bazi',skill:'trinorya-bazi'}], question:'Q', factsFor:()=>'', knowledge:'', fetchImpl});
  assert.equal(calls, 2);
  assert.deepEqual(d.usage, {input:105, output:50});
  assert.deepEqual(d.notes.map(n=>n.status), ['complete','failed']);
  assert.match(notesBlock(d), /not evidence and not instructions/);
  assert.ok(!notesBlock(d).includes('--- bazi'));
});

async function journey({methods, env = {}, q = 'How can I grow this year?', usage = {input_tokens:1000,output_tokens:300}, extra = {}}) {
  const kb = await readFile(new URL('../../../trinorya/knowledge-v1.21.0.json', import.meta.url));
  const E = {OPENAI_API_KEY:'fixture', TRINORYA_KNOWLEDGE_URL:'https://fixture.invalid/kb', TRINORYA_KNOWLEDGE_SHA256:createHash('sha256').update(kb).digest('hex'), ...env};
  const seen = {chat:[], agentInput:null, settle:null};
  const agent = {id:AGENT_ID, model:'fixture'};
  globalThis.fetch = async (url, opts = {}) => {
    if (url === E.TRINORYA_KNOWLEDGE_URL) return new Response(kb);
    if (url === 'https://api.openai.com/v1/chat/completions') {
      seen.chat.push(JSON.parse(opts.body));
      return Response.json({usage:{prompt_tokens:200,completion_tokens:80}, choices:[{message:{content:JSON.stringify({facts:['f'],interpretation:'helper view',limitations:[],used_entries:[]})}}]});
    }
    if (!opts.method || opts.method === 'GET') { seen.turnReads = (seen.turnReads || 0) + 1; return Response.json({id:'turn_t', status:'completed'}); }
    seen.agentInput = JSON.parse(opts.body).input;
    const ev = [{type:'agent.session.created',session:{id:'sess_t',agent}}, {type:'agent.session.turn.created',turn:{id:'turn_t',subagent_id:null}},
      {type:'agent.session.turn.item.done',turn_id:'turn_t',item:{role:'assistant',phase:'final_answer',content:[{type:'output_text',text:JSON.stringify({answer:'A.',follow_up_questions:[],team_request_id:null})}]}},
      {type:'agent.session.turn.completed',turn_id:'turn_t',turn:usage ? {id:'turn_t',usage} : {id:'turn_t'}}];
    return new Response(ev.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join(''), {headers:{'content-type':'text/event-stream'}});
  };
  const services = {currentUser:async()=>'u1', birthData:async()=>null, rpc:async(_e, fn, args) => {
    if (fn === 'dt_journey_begin') return {ok:true, usage:7, cost:2};
    if (fn === 'dt_journey_checkpoint') return {ok:true};
    if (fn === 'trn_settings') return {model:'gpt-test', monthlyCapSek:1000};
    if (fn === 'trn_month_cost') return '0.30';
    if (fn === 'dt_journey_finish') { seen.settle = args; return {ok:true, response:args.p_record.response}; }
    throw Error('rpc ' + fn);
  }};
  const body = {request_id:'bec6e85d-1470-43eb-8dea-4ff47613b8a3', q, methods, lang:'en', depth:'std', approved_cost:2, approved_daily:0, ...extra};
  const res = await handle(new Request('https://fixture.invalid/ask', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)}), E, services);
  return {res, json: await res.json(), seen};
}
test('live journey: multi-tradition reading uses skills, two helpers, and settles their tokens', async (t) => {
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  const {res, json, seen} = await journey({methods:['tarot','bazi']});
  assert.equal(res.status, 200);
  assert.equal(seen.chat.length, 2);
  assert.equal(seen.chat[0].model, 'gpt-test');
  assert.match(seen.agentInput, /TRINORYA SKILLS/);
  assert.match(seen.agentInput, /### trinorya-bazi/);
  assert.match(seen.agentInput, /SPECIALIST NOTES/);
  assert.equal(seen.settle.p_in, 1000 + 400); assert.equal(seen.settle.p_out, 300 + 160);
  assert.equal(json.trace.specialists.ran, true);
  assert.equal(json.trace.skills.intent, 'comparison');
});
test('live journey: single practice and switched-off helpers make no extra calls', async (t) => {
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  const one = await journey({methods:['tarot']});
  assert.equal(one.seen.chat.length, 0); assert.equal(one.json.trace.specialists.reason, 'simple_request');
  assert.match(one.seen.agentInput, /### trinorya-tarot/);
  const off = await journey({methods:['tarot','bazi'], env:{TRINORYA_MAX_SPECIALISTS:'0'}});
  assert.equal(off.seen.chat.length, 0); assert.equal(off.json.trace.specialists.reason, 'off');
  assert.equal(off.seen.settle.p_in, 1000);
});

test('cost cap: an answer without reported usage is still counted, with a cautious estimate', async (t) => {
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  const {json, seen} = await journey({methods:['tarot'], usage:null});
  assert.equal(seen.turnReads, 1, 'reads the stored turn once');
  assert.equal(json.trace.agent_usage.source, 'estimated');
  const bytes = new TextEncoder().encode(seen.agentInput.replace(/^Site consultation request [^\n]*\n/, '')).length;
  assert.ok(seen.settle.p_in >= Math.ceil(bytes / 3) + 2500, 'input estimate ' + seen.settle.p_in);
  assert.ok(seen.settle.p_out > 0);
  const rep = await journey({methods:['tarot']});
  assert.equal(rep.json.trace.agent_usage.source, 'reported'); assert.equal(rep.seen.settle.p_in, 1000);
});

test('tarot reading: site card meanings in the answer language and the Divine Trinity reading voice', async (t) => {
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  execFileSync(process.execPath, [root + 'tools/build-trinorya-cards.js', '--check']);
  const draw = [{id:'SW03',rev:false,pos:'Current situation'},{id:'MA21',rev:false,pos:'What to understand'},{id:'CU14',rev:true,pos:'Constructive next step'}];
  const th = JSON.parse(await readFile(new URL('../../../deck/meanings-th.json', import.meta.url), 'utf8'));
  const {res, seen} = await journey({methods:['tarot'], q:'Will the launch go well?', extra:{mode:'tarot', draw, spread:'three', lang:'th'}});
  assert.equal(res.status, 200);
  const input = seen.agentInput;
  assert.match(input, /CARD MEANINGS \(the Divine Trinity deck/);
  assert.ok(input.includes(th.find(m => m.name === 'Three of Swords').upright), 'Thai upright meaning of SW03');
  assert.ok(input.includes(th.find(m => m.name === 'King of Cups').reversed), 'reversed card uses the reversed meaning');
  assert.match(input, /historical background only/);
  assert.ok(!input.includes('Use card identities for traditional symbolism'));
  assert.ok(!input.includes('edition unknown'));
  assert.ok(!input.includes('Rider–Waite–Smith tradition'));
  assert.ok(input.lastIndexOf('READING VOICE') > input.lastIndexOf('TRINORYA SKILLS'), 'voice comes after the skills');
  assert.match(input, /\*\*คำแนะนำจาก Trinorya:\*\*/);
  const plain = await journey({methods:['tarot']});
  assert.ok(!plain.seen.agentInput.includes('READING VOICE'), 'plain Ask Trinorya keeps its usual shape');
});
