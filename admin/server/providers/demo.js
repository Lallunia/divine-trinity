'use strict';
/* Demoläge – simulerade agenter.
   Ingen AI anropas och kostnaden är 0 kr. Alla texter här är förskrivna mallar.
   Simulatorn skickar händelser genom samma Missions.emitEvent() som en verklig
   Freebuff-körning använder, så adminvyn fungerar likadant i båda lägena.
   Varje steg märks med { round, step } så att en omstartad server kan fortsätta
   ett påbörjat uppdrag där det slutade. */
const { CHIEF, SPECIALISTS } = require('../team');

const NAME = Object.fromEntries([CHIEF, ...SPECIALISTS].map((a) => [a.id, a.name]));
const PREWRITTEN = 'Förskrivet demosvar – ingen AI har körts. Kostnad: 0 kr.';

const SAMPLE_PROMPT = 'Ta fram ett svenskt supportsvar om vad som händer med gästens ‘Who I am’-kort vid registrering. Utgå från vår plan.';

const ROUTES = [
  ['research', /(källa|källor|research|undersök|plan|underlag|fakta|kunskap|granska)/i],
  ['marketing', /(marknad|kampanj|budskap|kreativ|instagram|tiktok|annons|slogan|nyhetsbrev|bildtext|lansering)/i],
  ['support', /(support|kund|kundfråga|svar till|mejlsvar|faq|gäst)/i],
  ['technology', /(teknik|bugg|test|kod|krav|sajt|webbplats|prestanda|säkerhet|kvalitet)/i],
  ['operations', /(kostnad|drift|budget|leverantör|beroende|pris|avgift|ekonomi|tidplan)/i],
  ['localization', /(översätt|engelska|thai|kinesiska|lokalis|språk)/i],
];

function normalize(s) {
  return String(s || '').replace(/[‘’'"“”]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function isSamplePrompt(p) {
  return normalize(p) === normalize(SAMPLE_PROMPT);
}

/* Vilka specialister Freebuff väljer, i faser.
   Research går först (underlag), Localization sist (översätter godkänt material),
   övriga arbetar samtidigt i mitten. */
function plan(mission) {
  if (mission.isSample || isSamplePrompt(mission.prompt)) return [['research'], ['support']];
  const hit = ROUTES.filter(([, re]) => re.test(mission.prompt)).map(([id]) => id);
  if (!hit.length) hit.push('research', 'marketing');
  const phases = [];
  if (hit.includes('research')) phases.push(['research']);
  const middle = hit.filter((id) => id !== 'research' && id !== 'localization');
  if (middle.length) phases.push(middle);
  if (hit.includes('localization')) phases.push(['localization']);
  return phases;
}

const SUBTASKS = {
  research: (m) => (m.isSample ? 'Granska planunderlaget: vad händer med gästens ‘Who I am’-kort vid registrering?' : 'Granska valt underlag och sammanfatta det som är relevant för uppdraget.'),
  support: (m) => (m.isSample ? 'Formulera ett tydligt svenskt supportsvar utifrån Research & Knowledge resultat.' : 'Formulera ett tydligt svar till kunden utifrån underlaget.'),
  marketing: () => 'Ta fram budskap och kreativa förslag för uppdraget.',
  technology: () => 'Granska krav, teknik och vad som behöver testas.',
  operations: () => 'Bedöm drift, kostnader och beroenden.',
  localization: () => 'Översätt och anpassa materialet när det är godkänt.',
};

function researchFindings(mission, sources) {
  const chosen = sources.byIds(mission.sourceIds || []);
  const patterns = mission.isSample
    ? [/who i am/i]
    : keywords(mission.prompt).map((k) => new RegExp(escapeRe(k), 'i'));
  const cites = [];
  for (const s of chosen) cites.push(...sources.cite(s, patterns.length ? patterns : [/./], 3));
  if (mission.isSample && cites.length) {
    // komplettera med rader om registrering/konto i samma filer
    for (const s of chosen) {
      for (const c of sources.cite(s, [/registrer|konto|sign ?up|create (an )?account|skapa konto/i], 2)) {
        if (!cites.some((x) => x.path === c.path && x.lines === c.lines)) cites.push(c);
      }
    }
  }
  return { chosen, cites: cites.slice(0, 5) };
}

function keywords(prompt) {
  return Array.from(new Set(String(prompt).toLowerCase().match(/[a-zåäöé‘’'-]{6,}/g) || [])).slice(0, 6);
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function quote(cites) {
  return cites.map((c) => `«${c.excerpt}» (${c.path}, rad ${c.lines})`).join('\n');
}

function specialistResult(id, mission, ctx) {
  const { cites } = ctx.research;
  switch (id) {
    case 'research':
      if (!cites.length) {
        return ctx.research.chosen.length
          ? 'Det valda planunderlaget nämner inte det som uppdraget gäller. Källa behöver bifogas.'
          : 'Inget planunderlag valdes eller hittades. Källa behöver bifogas innan svaret kan bekräftas.';
      }
      return `Hittade ${cites.length} relevanta avsnitt i planunderlaget:\n${quote(cites)}`;
    case 'support':
      return supportDraft(mission, cites);
    case 'marketing':
      return 'Förslag på budskap (mall): ”Upptäck vem du är bland stjärnorna – Divine Trinity.” Tre vinklar: personlig insikt, vacker tarot, modern astrologi. Bildidé: holografiskt kort mot natthimmel.';
    case 'technology':
      return 'Granskningslista (mall): 1) kraven är entydiga, 2) mobil och dator testade, 3) inloggning och behörighet testade, 4) inga hemligheter i webbläsaren.';
    case 'operations':
      return 'Bedömning (mall): inga nya tjänster eller avgifter behövs för uppdraget. Beroenden: befintlig sajt och Supabase-projektet. Demokörningen kostar 0 kr.';
    case 'localization':
      return 'Plan (mall): när svenska versionen är godkänd anpassas den till engelska, thailändska och kinesiska (förenklad och traditionell), samma språk som sajten har.';
    default:
      return 'Klar.';
  }
}

function supportDraft(mission, cites) {
  if (mission.isSample) {
    if (cites.length) {
      return [
        'Hej och tack för din fråga!',
        '',
        'Så här fungerar det när du skapar ett konto, enligt vår plan:',
        cites.map((c) => '• ' + c.excerpt).join('\n'),
        '',
        'Hör gärna av dig om något är oklart.',
        '',
        'Varma hälsningar,',
        'Divine Trinity',
      ].join('\n');
    }
    return [
      'Hej och tack för din fråga!',
      '',
      'När du skapar ett konto [beskriv här vad som händer med ditt ‘Who I am’-kort, enligt planen].',
      '',
      'Hör gärna av dig om något är oklart.',
      '',
      'Varma hälsningar,',
      'Divine Trinity',
      '',
      '(Källa behöver bifogas: utkastet kan inte bekräftas förrän planfilen finns i admin/planunderlag/.)',
    ].join('\n');
  }
  return 'Utkast till kundsvar (mall): ”Hej och tack för att du hör av dig! … Varma hälsningar, Divine Trinity.” Fyll i fakta från underlaget innan det skickas.';
}

function finalAnswer(mission, ctx, results, version, change) {
  const parts = [];
  if (change) parts.push(`Version ${version}, efter din ändringsbegäran: ”${change.note || '(ingen kommentar)'}”.`, '');
  if (mission.isSample) {
    parts.push('Här är supportsvaret på svenska:', '', results.support, '');
    parts.push('Underlag:');
    parts.push(ctx.research.cites.length ? quote(ctx.research.cites) : 'Källa behöver bifogas.');
  } else {
    parts.push(`Sammanställning av uppdraget ”${mission.title}”:`, '');
    for (const [id, text] of Object.entries(results)) parts.push(`${NAME[id]}: ${text}`, '');
    parts.push('Underlag:');
    parts.push(ctx.research.cites.length ? quote(ctx.research.cites) : 'Källa behöver bifogas.');
  }
  parts.push('', PREWRITTEN);
  return parts.join('\n');
}

/* Bygg hela stegsekvensen för en runda. Deterministisk, så den kan återupptas. */
function buildScript(mission, st, sources, round) {
  const T = (ms) => ms;
  const steps = [];
  const add = (wait, type, agent, data = {}) => steps.push({ wait, type, agent, data });
  const ctx = { research: researchFindings(mission, sources) };

  if (round === 1) {
    const phases = plan(mission);
    const all = phases.flat();
    add(T(400), 'agent.started', 'freebuff', { subtask: 'Ta emot uppdraget, välja specialister och fördela deluppdrag.', note: 'Tar emot uppdraget.' });
    add(T(2600), 'agent.progress', 'freebuff', { note: 'Delegerar till: ' + all.map((id) => NAME[id]).join(', ') + '.' });
    const results = {};
    for (const phase of phases) {
      for (const id of phase) add(T(900), 'agent.delegated', 'freebuff', { to: id, subtask: SUBTASKS[id](mission) });
      add(T(300), 'agent.waiting', 'freebuff', { on: phase });
      phase.forEach((id, i) => add(T(i ? 500 : 600), 'agent.started', id, { subtask: SUBTASKS[id](mission) }));
      if (phase.includes('research')) {
        if (ctx.research.cites.length) ctx.research.cites.forEach((c) => add(T(1100), 'agent.source', 'research', { source: c }));
        else add(T(1400), 'agent.source', 'research', { source: { label: 'Källa behöver bifogas', found: false, scope: 'planunderlag', path: null, lines: null, excerpt: ctx.research.chosen.length ? 'Valt underlag nämner inte ämnet.' : 'Inget planunderlag valt eller hittat i admin/planunderlag/.' } });
      }
      phase.forEach((id, i) => {
        results[id] = specialistResult(id, mission, ctx);
        add(T(i ? 1300 : 3600), 'agent.completed', id, { result: results[id] });
      });
    }
    add(T(700), 'agent.started', 'freebuff', { subtask: 'Sammanställa specialisternas resultat till ett svar.', note: 'Sammanställer svaret.' });
    add(T(3200), 'mission.answer', 'freebuff', { version: 1, content: finalAnswer(mission, ctx, results, 1), prewritten: true });
    add(T(200), 'agent.completed', 'freebuff', { result: 'Slutsvar version 1 lämnat för granskning.' });
  } else {
    const change = st.lastChange || { note: '' };
    const version = st.versions.length + 1;
    const prev = Object.entries(st.agents).filter(([id, a]) => id !== 'freebuff' && a.participated).map(([id]) => id);
    const writer = prev.includes('support') ? 'support' : prev[prev.length - 1] || 'research';
    const subtask = `Revidera resultatet enligt ändringsbegäran: ”${change.note || '(ingen kommentar)'}”.`;
    add(T(400), 'agent.started', 'freebuff', { subtask: 'Ta emot ändringsbegäran och delegera revideringen.', note: 'Tar emot ändringsbegäran.' });
    add(T(1800), 'agent.delegated', 'freebuff', { to: writer, subtask });
    add(T(300), 'agent.waiting', 'freebuff', { on: [writer] });
    add(T(600), 'agent.started', writer, { subtask });
    const base = specialistResult(writer, mission, ctx);
    const revised = `${base}\n\n[Reviderad i version ${version} enligt: ”${change.note || '(ingen kommentar)'}”. Förskriven demorevidering.]`;
    add(T(3400), 'agent.completed', writer, { result: revised });
    const results = {};
    for (const id of prev) results[id] = id === writer ? revised : (st.agents[id].result || specialistResult(id, mission, ctx));
    add(T(700), 'agent.started', 'freebuff', { subtask: 'Sammanställa den reviderade versionen.', note: 'Sammanställer svaret.' });
    add(T(2600), 'mission.answer', 'freebuff', { version, content: finalAnswer(mission, ctx, results, version, change), prewritten: true, basedOnChange: change.note || '' });
    add(T(200), 'agent.completed', 'freebuff', { result: `Slutsvar version ${version} lämnat för granskning.` });
  }
  return steps;
}

class DemoProvider {
  constructor({ missions, sources, speed = 1, log = () => {} }) {
    this.missions = missions;
    this.sources = sources;
    this.speed = speed;
    this.log = log;
    this.timers = new Map();
    this.scripts = new Map();
    missions.on('event', (ev) => {
      const m = missions.get(ev.missionId);
      if (!m || m.mode !== 'demo') return;
      if (ev.type === 'mission.change_requested') this.run(m.id);
      if (ev.type === 'mission.cancelled') this.stop(m.id);
    });
  }

  get label() { return 'Demoläge – simulerade agenter'; }

  start(mission) { this.run(mission.id); }

  stop(id) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.scripts.delete(id);
  }

  /* Fortsätt alla demouppdrag som var igång när servern stängdes. */
  resumeAll() {
    for (const m of this.missions.store.data.missions) {
      if (m.mode !== 'demo') continue;
      if (!this.missions.state(m.id).terminal) this.run(m.id);
    }
  }

  run(id) {
    this.stop(id);
    const m = this.missions.get(id);
    const st = this.missions.state(id);
    if (st.terminal) return;
    const round = st.round;
    const key = id + ':' + round;
    // Skriptet byggs en gång per runda och återanvänds, så stegen inte ändras under körning.
    const script = buildScript(m, st, this.sources, round);
    this.scripts.set(id, { key, script });
    const done = this.missions.events(id).filter((e) => e.data && e.data.round === round && Number.isInteger(e.data.step)).length;
    this.schedule(id, round, done);
  }

  schedule(id, round, index) {
    const entry = this.scripts.get(id);
    if (!entry) return;
    const step = entry.script[index];
    if (!step) { this.stop(id); return; }
    const t = setTimeout(() => {
      try {
        const st = this.missions.state(id);
        if (st.status === 'cancelled' || st.status === 'failed' || st.round !== round) return;
        this.missions.emitEvent(id, { type: step.type, agent: step.agent, data: { ...step.data, round, step: index, simulated: true } });
        this.schedule(id, round, index + 1);
      } catch (e) {
        this.log('demo: ' + e.message);
        try { this.missions.emitEvent(id, { type: 'mission.failed', agent: null, data: { error: e.message } }); } catch (_) { /* ignore */ }
      }
    }, Math.max(5, Math.round(step.wait * this.speed)));
    this.timers.set(id, t);
  }
}

module.exports = { DemoProvider, SAMPLE_PROMPT, isSamplePrompt, plan };
