/* Divine Trinity · adminportal: ren logik utan nätverk.
   Teamet, rollernas standardbehörigheter, hur uppdragets läge räknas fram ur
   händelserna och demolägets förskrivna steg. Körs i webbläsaren och i testerna.
   Säkerheten ligger inte här utan i databasen (supabase/migrations/20261203_admin_portal.sql),
   som kontrollerar varje händelse och varje åtgärd igen. */
(function (root) {
  'use strict';

  /* ---------- teamet: exakt två nivåer, Freebuff är den enda som delegerar ---------- */
  const CHIEF = { id: 'freebuff', name: 'Freebuff', role: 'Chief of Staff', summary: 'Tar emot uppdrag, delegerar till specialisterna och sammanställer svaret till dig.' };
  const SPECIALISTS = [
    { id: 'marketing', name: 'Marketing & Creative', summary: 'Tar fram budskap och kreativt material.' },
    { id: 'research', name: 'Research & Knowledge', summary: 'Granskar källor och föreslår kunskapsuppdateringar.' },
    { id: 'localization', name: 'Localization', summary: 'Översätter och anpassar godkänt material.' },
    { id: 'support', name: 'Customer Support', summary: 'Formulerar tydliga svar på kundfrågor.' },
    { id: 'technology', name: 'Technology & Quality', summary: 'Granskar krav, teknik och testresultat.' },
    { id: 'operations', name: 'Business Operations', summary: 'Bedömer drift, kostnader och beroenden.' },
  ];
  const AGENT_IDS = [CHIEF.id, ...SPECIALISTS.map((s) => s.id)];
  const NAME = Object.fromEntries([CHIEF, ...SPECIALISTS].map((a) => [a.id, a.name]));

  /* ---------- behörigheter (planens rolltabell; databasen har samma standardvärden) ---------- */
  const SCOPES = {
    planunderlag: 'Planer och beslut',
    kunskap: 'Godkänd kunskap och metodpaket',
    innehall: 'Kortlekar, konstverk och versioner',
    oversattningar: 'Översättningar och terminologi',
    marknad: 'Marknadsföringskö och material',
    support: 'Supportärenden (avidentifierade)',
    ekonomi: 'Kostnader, budget och krediter (sammanställt)',
    teknik: 'Kod, tester och drift',
    statistik: 'Avidentifierad användarstatistik',
  };
  const FORBIDDEN = ['Privata läsningar och chattar', 'Födelsedata', 'Betalningsuppgifter', 'Lösenord, API-nycklar och åtkomst'];
  const NEEDS_FOUNDER = ['Publicera något', 'Spendera pengar eller köpa tjänster', 'Ändra priser, krediter eller odds', 'Driftsätta eller ändra åtkomst', 'Nya tolkningar, metoder eller traditioner'];
  const DEFAULT_ROLES = {
    freebuff: { scopes: ['planunderlag', 'kunskap', 'innehall', 'oversattningar', 'marknad', 'ekonomi', 'teknik', 'statistik'], tools: ['Delegera till specialisterna', 'Förbereda ärenden i Director\'s Inbox', 'Kontrollera underlag och resultat', 'Klassa risk (INT-22)'], never: ['Höja budgeten', 'Godkänna sina egna större ändringar'], costLimitSek: 60 },
    marketing: { scopes: ['planunderlag', 'innehall', 'marknad', 'oversattningar'], tools: ['Skriva budskap och utkast', 'Lägga utkast i marknadsföringskön', 'Föreslå kollektionsmaterial'], never: ['Se privata kunduppgifter', 'Starta betalda annonser'], costLimitSek: 20 },
    research: { scopes: ['planunderlag', 'kunskap', 'innehall'], tools: ['Granska källor och rättigheter', 'Föreslå kunskapsuppdateringar', 'Förbereda metodpaket'], never: ['Publicera overifierade metoder'], costLimitSek: 20 },
    localization: { scopes: ['oversattningar', 'kunskap', 'innehall', 'marknad'], tools: ['Översätta godkänt material (EN, TH, ZH)', 'Hålla terminologin enhetlig', 'Granska kunskapsändringar'], never: ['Påstå att en text har granskats av en modersmålstalare när den inte har det'], costLimitSek: 15 },
    support: { scopes: ['support', 'kunskap', 'planunderlag'], tools: ['Formulera svar på kundfrågor', 'Föreslå supportflöden', 'Eskalera till dig'], never: ['Besluta om återbetalningar', 'Hantera integritetsärenden utan att eskalera'], costLimitSek: 15 },
    technology: { scopes: ['teknik', 'planunderlag', 'statistik'], tools: ['Granska krav och kod', 'Köra och läsa tester', 'Följa kostnad per anrop'], never: ['Driftsätta', 'Ändra nycklar eller åtkomst utan godkännande'], costLimitSek: 15 },
    operations: { scopes: ['ekonomi', 'planunderlag', 'statistik'], tools: ['Bedöma kostnader och beroenden', 'Räkna på krediter och budget', 'Ta fram offerter att jämföra'], never: ['Köpa något', 'Besluta i skatte- eller juridikfrågor', 'Ändra priser'], costLimitSek: 15 },
  };

  /* ---------- uppdragets läge, härlett ur de händelser databasen visar ---------- */
  const TERMINAL = new Set(['awaiting_review', 'approved', 'cancelled', 'failed', 'rejected', 'closed']);

  function state(events) {
    const agents = {};
    for (const id of AGENT_IDS) {
      agents[id] = { status: 'idle', subtask: null, sources: [], result: null, notes: [], waitingFor: [], startedAt: null, endedAt: null, participated: false, cancelled: false };
    }
    const versions = [];
    let status = 'running';
    let approvedVersion = null;
    let lastChange = null;
    let round = 1;
    for (const e of events) {
      const a = e.agent && agents[e.agent];
      const d = e.data || {};
      switch (e.type) {
        case 'agent.started':
          a.status = 'working'; a.participated = true; a.cancelled = false; a.waitingFor = []; a.startedAt = e.ts; a.endedAt = null;
          if (d.subtask) a.subtask = d.subtask;
          if (d.note) a.notes.push(d.note);
          break;
        case 'agent.delegated': {
          const t = agents[d.to];
          if (t) { t.subtask = d.subtask || t.subtask; t.participated = true; }
          break;
        }
        case 'agent.waiting': a.status = 'waiting'; a.waitingFor = d.on || []; break;
        case 'agent.source': a.sources.push(d.source); break;
        case 'agent.progress': a.notes.push(d.note); break;
        case 'agent.completed': a.status = 'done'; a.waitingFor = []; a.endedAt = e.ts; if (d.result) a.result = d.result; break;
        case 'agent.failed': a.status = 'error'; a.endedAt = e.ts; a.result = d.error || a.result; break;
        case 'agent.cancelled': a.status = 'idle'; a.cancelled = true; a.waitingFor = []; a.endedAt = e.ts; break;
        case 'mission.answer':
          versions.push({ version: d.version, content: d.content, prewritten: !!d.prewritten, createdAt: e.ts, basedOnChange: d.basedOnChange || null });
          status = 'awaiting_review';
          break;
        case 'mission.approved': status = 'approved'; approvedVersion = d.version; break;
        case 'mission.change_requested':
        case 'mission.message':
          // Ny runda i projektet: ändringsbegäran eller nästa meddelande från ägaren.
          status = 'running'; round += 1;
          lastChange = e.type === 'mission.message' ? { kind: 'message', version: d.afterVersion, note: d.text, at: e.ts } : { kind: 'change', version: d.version, note: d.note, at: e.ts };
          for (const x of Object.values(agents)) { if (x.status !== 'idle') x.status = 'idle'; x.waitingFor = []; }
          break;
        case 'mission.closed': status = 'closed'; break;
        case 'mission.cancelled':
          status = 'cancelled';
          for (const x of Object.values(agents)) if (x.status === 'working' || x.status === 'waiting') { x.status = 'idle'; x.cancelled = true; x.waitingFor = []; x.endedAt = e.ts; }
          break;
        case 'mission.failed': status = 'failed'; break;
        case 'mission.rejected': status = 'rejected'; break;
        default: break;
      }
    }
    return { status, agents, versions, approvedVersion, lastChange, round, terminal: TERMINAL.has(status) };
  }

  /* ---------- källor: riktiga citat med fil och radnummer ---------- */
  function cite(doc, patterns, maxHits) {
    const lines = String(doc.content || '').split(/\r?\n/);
    const hits = [];
    for (let i = 0; i < lines.length && hits.length < (maxHits || 3); i++) {
      if (patterns.some((p) => p.test(lines[i]))) {
        const from = i;
        let to = i;
        while (to + 1 < lines.length && lines[to + 1].trim() && to - from < 3) to++;
        const excerpt = lines.slice(from, to + 1).join(' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/^([-*•]|\d+\.)\s+/, '').slice(0, 600);
        hits.push({ label: doc.path, path: doc.path, lines: from === to ? `${from + 1}` : `${from + 1}–${to + 1}`, excerpt, found: true, scope: 'planunderlag' });
        i = to;
      }
    }
    return hits;
  }

  /* ---------- demoläget: förskrivna steg, 0 kr ---------- */
  const PREWRITTEN = 'Förskrivet demosvar – ingen AI har körts. Kostnad: 0 kr.';
  // Freebuff avslutar varje svar med förslag; portalen visar raderna under rubriken som knappar.
  const NEXT_HEADING = 'Förslag på nästa steg:';
  function nextSteps(content) {
    const lines = String(content || '').split(/\r?\n/);
    const i = lines.findIndex((l) => /^\s*(#+\s*)?\**\s*förslag på nästa steg/i.test(l));
    if (i < 0) return [];
    const out = [];
    for (const l of lines.slice(i + 1)) {
      const m = /^\s*(?:[-*•]|\d+[.)])\s+(.+?)\s*$/.exec(l);
      if (m) out.push(m[1].replace(/\*\*/g, '').slice(0, 300));
      else if (l.trim() && out.length) break;
    }
    return out.slice(0, 5);
  }
  const SAMPLE_PROMPT = 'Ta fram ett svenskt supportsvar om vad som händer med gästens ‘Who I am’-kort vid registrering. Utgå från vår plan.';
  const ROUTES = [
    ['research', /(källa|källor|research|undersök|plan|underlag|fakta|kunskap|granska)/i],
    ['marketing', /(marknad|kampanj|budskap|kreativ|instagram|tiktok|annons|slogan|nyhetsbrev|bildtext|lansering)/i],
    ['support', /(support|kund|kundfråga|svar till|mejlsvar|faq|gäst)/i],
    ['technology', /(teknik|bugg|test|kod|krav|sajt|webbplats|prestanda|säkerhet|kvalitet)/i],
    ['operations', /(kostnad|drift|budget|leverantör|beroende|pris|avgift|ekonomi|tidplan)/i],
    ['localization', /(översätt|engelska|thai|kinesiska|lokalis|språk)/i],
  ];
  const normalize = (s) => String(s || '').replace(/[‘’'"“”]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const isSamplePrompt = (p) => normalize(p) === normalize(SAMPLE_PROMPT);

  function plan(mission) {
    if (mission.isSample) return [['research'], ['support']];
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

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keywords = (prompt) => Array.from(new Set(String(prompt).toLowerCase().match(/[a-zåäöé‘’'-]{6,}/g) || [])).slice(0, 6);

  /* docs: valda planfiler med innehåll [{ path, content }] */
  function researchFindings(mission, docs) {
    const patterns = mission.isSample ? [/who i am/i] : keywords(mission.prompt).map((k) => new RegExp(escapeRe(k), 'i'));
    const cites = [];
    for (const d of docs) cites.push(...cite(d, patterns.length ? patterns : [/./], 3));
    if (mission.isSample && cites.length) {
      for (const d of docs) {
        for (const c of cite(d, [/registrer|konto|sign ?up|create (an )?account|skapa konto/i], 2)) {
          if (!cites.some((x) => x.path === c.path && x.lines === c.lines)) cites.push(c);
        }
      }
    }
    return { chosen: docs, cites: cites.slice(0, 5) };
  }

  const quote = (cites) => cites.map((c) => `«${c.excerpt}» (${c.path}, rad ${c.lines})`).join('\n');

  function supportDraft(mission, cites) {
    if (mission.isSample) {
      if (cites.length) {
        return ['Hej och tack för din fråga!', '', 'Så här fungerar det när du skapar ett konto, enligt vår plan:', cites.map((c) => '• ' + c.excerpt).join('\n'), '', 'Hör gärna av dig om något är oklart.', '', 'Varma hälsningar,', 'Divine Trinity'].join('\n');
      }
      return ['Hej och tack för din fråga!', '', 'När du skapar ett konto [beskriv här vad som händer med ditt ‘Who I am’-kort, enligt planen].', '', 'Hör gärna av dig om något är oklart.', '', 'Varma hälsningar,', 'Divine Trinity', '', '(Källa behöver bifogas: utkastet kan inte bekräftas förrän planfilen är uppladdad under Planunderlag.)'].join('\n');
    }
    return 'Utkast till kundsvar (mall): ”Hej och tack för att du hör av dig! … Varma hälsningar, Divine Trinity.” Fyll i fakta från underlaget innan det skickas.';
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
      case 'support': return supportDraft(mission, cites);
      case 'marketing': return 'Förslag på budskap (mall): ”Upptäck vem du är bland stjärnorna – Divine Trinity.” Tre vinklar: personlig insikt, vacker tarot, modern astrologi. Bildidé: holografiskt kort mot natthimmel.';
      case 'technology': return 'Granskningslista (mall): 1) kraven är entydiga, 2) mobil och dator testade, 3) inloggning och behörighet testade, 4) inga hemligheter i webbläsaren.';
      case 'operations': return 'Bedömning (mall): inga nya tjänster eller avgifter behövs för uppdraget. Beroenden: befintlig sajt och Supabase-projektet. Demokörningen kostar 0 kr.';
      case 'localization': return 'Plan (mall): när svenska versionen är godkänd anpassas den till engelska, thailändska och kinesiska (förenklad och traditionell), samma språk som sajten har.';
      default: return 'Klar.';
    }
  }

  function finalAnswer(mission, ctx, results, version, change) {
    const parts = [];
    if (change && change.kind === 'message') parts.push(`Version ${version}, nästa steg i projektet: ”${change.note || ''}”.`, '');
    else if (change) parts.push(`Version ${version}, efter din ändringsbegäran: ”${change.note || '(ingen kommentar)'}”.`, '');
    if (mission.isSample) {
      parts.push('Här är supportsvaret på svenska:', '', results.support, '');
    } else {
      parts.push(`Sammanställning av uppdraget ”${mission.title}”:`, '');
      for (const [id, text] of Object.entries(results)) parts.push(`${NAME[id]}: ${text}`, '');
    }
    parts.push('Underlag:', ctx.research.cites.length ? quote(ctx.research.cites) : 'Källa behöver bifogas.', '');
    parts.push(NEXT_HEADING, '- Gör en kortare version', '- Översätt till engelska och thailändska', '- Ta fram ett inlägg till Instagram', '');
    parts.push(PREWRITTEN);
    return parts.join('\n');
  }

  /* Hela stegsekvensen för en runda. wait = millisekunder efter föregående steg.
     Databasen lägger in stegen med stigande visible_at, så ljusringarna tänds i tur och ordning. */
  function buildScript(mission, st, docs, round) {
    const steps = [];
    const add = (wait, type, agent, data) => steps.push({ wait, type, agent, data: { ...(data || {}), round, step: steps.length, simulated: true } });
    const ctx = { research: researchFindings(mission, docs) };
    if (round === 1) {
      const phases = plan(mission);
      const all = phases.flat();
      add(400, 'agent.started', 'freebuff', { subtask: 'Ta emot uppdraget, välja specialister och fördela deluppdrag.', note: 'Tar emot uppdraget.' });
      add(2600, 'agent.progress', 'freebuff', { note: 'Delegerar till: ' + all.map((id) => NAME[id]).join(', ') + '.' });
      const results = {};
      for (const phase of phases) {
        for (const id of phase) add(900, 'agent.delegated', 'freebuff', { to: id, subtask: SUBTASKS[id](mission) });
        add(300, 'agent.waiting', 'freebuff', { on: phase });
        phase.forEach((id, i) => add(i ? 500 : 600, 'agent.started', id, { subtask: SUBTASKS[id](mission) }));
        if (phase.includes('research')) {
          if (ctx.research.cites.length) ctx.research.cites.forEach((c) => add(1100, 'agent.source', 'research', { source: c }));
          else add(1400, 'agent.source', 'research', { source: { label: 'Källa behöver bifogas', found: false, scope: 'planunderlag', path: null, lines: null, excerpt: ctx.research.chosen.length ? 'Valt underlag nämner inte ämnet.' : 'Inget planunderlag valt eller uppladdat.' } });
        }
        phase.forEach((id, i) => {
          results[id] = specialistResult(id, mission, ctx);
          add(i ? 1300 : 3600, 'agent.completed', id, { result: results[id] });
        });
      }
      add(700, 'agent.started', 'freebuff', { subtask: 'Sammanställa specialisternas resultat till ett svar.', note: 'Sammanställer svaret.' });
      add(3200, 'mission.answer', 'freebuff', { version: 1, content: finalAnswer(mission, ctx, results, 1), prewritten: true });
      add(200, 'agent.completed', 'freebuff', { result: 'Slutsvar version 1 lämnat för granskning.' });
    } else {
      const change = st.lastChange || { note: '' };
      const version = st.versions.length + 1;
      const prev = Object.entries(st.agents).filter(([id, a]) => id !== 'freebuff' && a.participated).map(([id]) => id);
      const writer = prev.includes('support') ? 'support' : prev[prev.length - 1] || 'research';
      const isMsg = change.kind === 'message';
      const subtask = isMsg ? `Nästa steg i projektet: ”${change.note || ''}”.` : `Revidera resultatet enligt ändringsbegäran: ”${change.note || '(ingen kommentar)'}”.`;
      add(400, 'agent.started', 'freebuff', isMsg ? { subtask: 'Ta emot nästa steg och delegera det.', note: 'Tar emot ditt meddelande.' } : { subtask: 'Ta emot ändringsbegäran och delegera revideringen.', note: 'Tar emot ändringsbegäran.' });
      add(1800, 'agent.delegated', 'freebuff', { to: writer, subtask });
      add(300, 'agent.waiting', 'freebuff', { on: [writer] });
      add(600, 'agent.started', writer, { subtask });
      const base = specialistResult(writer, mission, ctx);
      const revised = `${base}\n\n[${isMsg ? 'Fortsatt' : 'Reviderad'} i version ${version} enligt: ”${change.note || '(ingen kommentar)'}”. Förskriven demo.]`;
      add(3400, 'agent.completed', writer, { result: revised });
      const results = {};
      for (const id of prev) results[id] = id === writer ? revised : (st.agents[id].result || specialistResult(id, mission, ctx));
      add(700, 'agent.started', 'freebuff', { subtask: 'Sammanställa den reviderade versionen.', note: 'Sammanställer svaret.' });
      add(2600, 'mission.answer', 'freebuff', { version, content: finalAnswer(mission, ctx, results, version, change), prewritten: true, basedOnChange: change.note || '' });
      add(200, 'agent.completed', 'freebuff', { result: `Slutsvar version ${version} lämnat för granskning.` });
    }
    return steps;
  }

  function deriveTitle(prompt) {
    const s = String(prompt || '').replace(/\s+/g, ' ').trim();
    return s.length > 70 ? s.slice(0, 67).replace(/\s+\S*$/, '') + '…' : s || 'Nytt uppdrag';
  }

  const api = { CHIEF, SPECIALISTS, AGENT_IDS, NAME, SCOPES, FORBIDDEN, NEEDS_FOUNDER, DEFAULT_ROLES, TERMINAL, state, cite, SAMPLE_PROMPT, isSamplePrompt, plan, buildScript, researchFindings, deriveTitle, PREWRITTEN, NEXT_HEADING, nextSteps };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DTLogic = api;
})(typeof self !== 'undefined' ? self : this);
