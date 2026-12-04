/* Founder Control Center (klient): sidorna utöver AI-teamet.
   Bara ägaren ser dem. All data kommer från Supabase och behörigheten kontrolleras i databasen. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let DT;
  let view = 'team';
  const kr = (n) => `${Math.round(Number(n) || 0).toLocaleString('sv-SE')} kr`;
  const dt = (iso) => (iso ? new Date(iso).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' }) : '–');
  const STATUS = { idle: 'Ledig', working: 'Arbetar', waiting: 'Väntar', done: 'Klar', error: 'Fel' };
  const MST = { running: 'Pågår', awaiting_review: 'Väntar på granskning', approved: 'Godkänt', cancelled: 'Avbrutet', failed: 'Fel', rejected: 'Avvisat', closed: 'Avslutat' };
  const VIEWS = ['team', 'inbox', 'oversikt', 'register', 'roller', 'ekonomi', 'innehall', 'kunskap', 'marknad', 'kunder', 'trinorya', 'drift', 'logg'];

  function init() {
    DT = window.DT;
    if (!DT.isOwner()) return; // anhöriga ser bara delade uppdrag
    $('ccNav').hidden = false;
    const origSelect = DT.select;
    DT.select = (...a) => { show('team'); return origSelect(...a); };
    window.addEventListener('hashchange', route);
    route();
    badge();
  }

  function route() {
    const v = location.hash.slice(1);
    show(VIEWS.includes(v) ? v : 'team');
  }

  function show(v) {
    view = v;
    for (const a of document.querySelectorAll('#ccNav a')) a.setAttribute('aria-current', String(a.dataset.view === v));
    $('main').hidden = v !== 'team';
    $('cc').hidden = v === 'team';
    if (v !== 'team') render();
  }

  let refreshTimer;
  function refresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => { badge(); if (view !== 'team') render(); }, 150);
  }

  async function badge() {
    try {
      const r = await DT.api('/api/control/inbox');
      const n = r.items.filter((i) => i.status === 'open').length;
      $('inboxBadge').hidden = !n;
      $('inboxBadge').textContent = n;
    } catch (e) { /* */ }
  }

  async function render() {
    const cc = $('cc');
    try {
      const fn = { inbox, oversikt, register, roller, ekonomi, innehall, kunskap, marknad, kunder, trinorya, drift, logg }[view];
      const node = await fn();
      if (view !== currentFor(node)) return;
      cc.replaceChildren(node);
    } catch (e) {
      cc.replaceChildren(page('Något gick fel', null, DT.h('p', { class: 'err' }, e.message)));
    }
  }
  function currentFor(node) { return node.dataset.view; }

  /* ---------- byggstenar ---------- */
  function page(title, lead, ...kids) {
    const h = DT.h;
    const el = h('div', { class: 'cc-page', 'data-view': view },
      h('div', { class: 'cc-head' }, h('p', { class: 'eyebrow' }, 'Founder Control Center'), h('h1', null, title), lead ? h('p', { class: 'muted' }, lead) : null),
      ...kids);
    return el;
  }
  const card = (title, ...kids) => DT.h('section', { class: 'card' }, title ? DT.h('h2', null, title) : null, ...kids);
  const example = (txt) => DT.h('p', { class: 'example' }, DT.h('b', null, 'Exempeldata. '), txt || 'Ingen riktig koppling ännu.');
  const tag = (txt, cls) => DT.h('span', { class: 'tag ' + (cls || '') }, txt);
  function table(head, rows) {
    const h = DT.h;
    return h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, head.map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, rows.length ? rows.map((r) => h('tr', null, r.map((c, i) => h('td', { 'data-label': head[i] }, c)))) : h('tr', null, h('td', { colspan: head.length, class: 'faint' }, 'Inget ännu.')))));
  }
  function kpi(label, value, note, cls) {
    const h = DT.h;
    return h('div', { class: 'kpi ' + (cls || '') }, h('span', { class: 'k-l' }, label), h('b', null, value), note ? h('span', { class: 'k-n' }, note) : null);
  }
  async function act(fn, errEl) {
    try { await fn(); await render(); badge(); } catch (e) { if (errEl) errEl.textContent = e.message; else alert(e.message); }
  }

  /* ---------- Director's Inbox ---------- */
  let inboxFilter = 'open';
  async function inbox() {
    const h = DT.h;
    const { items } = await DT.api('/api/control/inbox');
    const counts = { open: 0, deferred: 0, decided: 0 };
    items.forEach((i) => { counts[i.status] = (counts[i.status] || 0) + 1; });
    const tabs = h('div', { class: 'seg', role: 'tablist' }, [['open', 'Att besluta'], ['deferred', 'Uppskjutna'], ['decided', 'Beslutade']].map(([k, l]) =>
      h('button', { type: 'button', class: 'btn small', role: 'tab', 'aria-selected': String(inboxFilter === k), onclick: () => { inboxFilter = k; render(); } }, `${l} (${counts[k] || 0})`)));
    const list = items.filter((i) => i.status === inboxFilter);
    const DEC = { godkand: 'Godkänd', andring: 'Ändring begärd', avvisad: 'Avvisad', avbruten: 'Avbruten' };
    return page('Director\'s Inbox', 'Varje ärende visar förhandsvisning, utfört arbete, kontroller och vilket beslut som behövs.', tabs,
      ...(list.length ? list.map((it) => {
        const err = h('p', { class: 'err', role: 'alert' });
        const note = h('textarea', { rows: '2', placeholder: 'Kommentar (krävs för Begär ändring)' });
        const decide = (decision) => act(() => DT.api('/api/control/inbox/' + it.id, { method: 'POST', body: { decision, note: note.value } }), err);
        return h('article', { class: 'card inbox-item' },
          h('div', { class: 'ii-head' }, h('h2', null, it.title),
            tag({ mission: 'Uppdrag', content: 'Innehåll', knowledge: 'Kunskap' }[it.kind] || it.kind),
            it.risk ? tag('Risk: ' + it.risk, it.risk === 'hög' ? 'bad' : '') : null,
            it.example ? tag('Exempeldata') : null,
            it.status === 'decided' ? tag(DEC[it.decision] || it.decision, 'ok') : null),
          h('p', { class: 'sub' }, 'Förhandsvisning'), h('pre', { class: 'out clip' }, it.preview),
          h('div', { class: 'ii-grid' },
            h('div', null, h('p', { class: 'sub' }, 'Utfört arbete'), h('ul', { class: 'plain' }, (it.workDone || []).map((w) => h('li', null, w)))),
            h('div', null, h('p', { class: 'sub' }, 'Kontroller'), h('ul', { class: 'checks' }, (it.checks || []).map((c) => h('li', { class: c.ok === true ? 'ok' : c.ok === false ? 'bad' : 'info' }, c.label))))),
          h('p', { class: 'sub' }, 'Beslut som behövs'), h('p', null, it.needed),
          it.status !== 'decided' ? h('div', null, note,
            h('div', { class: 'actions' },
              h('button', { class: 'btn good', type: 'button', onclick: () => decide('approve') }, 'Godkänn'),
              h('button', { class: 'btn', type: 'button', onclick: () => decide('revise') }, 'Begär ändring'),
              h('button', { class: 'btn warn', type: 'button', onclick: () => decide('reject') }, 'Avvisa'),
              it.status === 'open' ? h('button', { class: 'btn', type: 'button', onclick: () => decide('defer') }, 'Skjut upp') : null,
              it.kind === 'mission' ? h('button', { class: 'btn link', type: 'button', onclick: () => DT.select(it.refId) }, 'Öppna i AI-teamet') : null),
            err) : h('p', { class: 'faint' }, 'Beslutat ' + dt(it.decidedAt) + (it.note ? ': ' + it.note : '')));
      }) : [card(null, h('p', { class: 'muted' }, inboxFilter === 'open' ? 'Inget att besluta just nu. Ge Freebuff ett uppdrag så hamnar svaret här.' : 'Inget här.'))]));
  }

  /* ---------- Översikt ---------- */
  let days = 1;
  async function oversikt() {
    const h = DT.h;
    const o = await DT.api('/api/control/overview?days=' + days);
    const b = o.budget;
    const pct = b.monthlySek ? Math.min(100, Math.round((b.spentSek / b.monthlySek) * 100)) : 0;
    const working = Object.entries(o.working).filter(([, n]) => n).map(([id]) => DT.agentName(id));
    return page('Översikt', null,
      h('div', { class: 'seg' }, [[1, 'Idag'], [7, 'Senaste 7 dagarna']].map(([d, l]) => h('button', { type: 'button', class: 'btn small', 'aria-selected': String(days === d), onclick: () => { days = d; render(); } }, l))),
      h('div', { class: 'kpis' },
        kpi('Nya uppdrag', String(o.digest.missions)),
        kpi('Godkända svar', String(o.digest.approved)),
        kpi('Att besluta i inbox', String(o.digest.open), o.digest.deferred ? `${o.digest.deferred} uppskjutna` : null, o.digest.open ? 'hi' : ''),
        kpi('AI-kostnad', kr(o.digest.costSek), DT.S.cfg.demo ? 'Demoläge: 0 kr' : null)),
      h('div', { class: 'cc-grid' },
        card('Budget denna månad',
          (() => { const i = h('i'); i.style.width = pct + '%'; return h('div', { class: 'bar' + (b.stopped ? ' stop' : b.warning ? ' warn' : ''), role: 'img', 'aria-label': `${pct} procent av budgeten använd` }, i); })(),
          h('p', null, `${kr(b.spentSek)} av ${kr(b.monthlySek)} (${pct} %)`, b.hardStop ? ' · hårt stopp på' : ' · inget hårt stopp'),
          b.paused ? h('p', { class: 'notice' }, 'Ny kostsam AI-körning är pausad.') : null,
          h('a', { href: '#ekonomi', class: 'btn small' }, 'Ändra budget eller pausa')),
        card('Teamet just nu',
          h('p', null, working.length ? 'Arbetar: ' + working.join(', ') : 'Ingen arbetar just nu.'),
          h('a', { href: '#team', class: 'btn small' }, 'Öppna organisationsschemat')),
        card('Drift och säkerhet',
          h('ul', { class: 'checks' },
            h('li', { class: 'ok' }, 'Databasen svarar'),
            h('li', { class: o.health.paused ? 'info' : 'ok' }, o.health.paused ? 'AI-körning pausad' : 'AI-körning tillåten'),
            h('li', { class: o.health.budget === 'ok' ? 'ok' : 'bad' }, 'Budget: ' + o.health.budget),
            h('li', { class: o.health.incidents ? 'bad' : 'ok' }, `Incidenter: ${o.health.incidents}`)),
          h('a', { href: '#drift', class: 'btn small' }, 'Visa detaljer'))),
      card('Verksamheten', example('Medlemmar, intäkter, Daily Card och support kopplas in när konton och betalningar finns.'),
        h('div', { class: 'kpis' }, o.business.kpis.map((k) => kpi(k.label, k.value, k.note)))));
  }

  /* ---------- Uppdrag & leveranser ---------- */
  async function register() {
    const h = DT.h;
    const { missions } = await DT.api('/api/control/register');
    return page('Uppdrag & leveranser', 'Alla uppdrag, deluppdrag per medarbetare och leveransernas versioner.',
      card(null, table(['Uppdrag', 'Status', 'Deluppdrag', 'Leverans', 'Kostnad', 'Skapat'], missions.map((m) => [
        h('button', { class: 'btn link', type: 'button', onclick: () => DT.select(m.id) }, m.title),
        MST[m.status] || m.status,
        h('ul', { class: 'plain' }, m.tasks.map((t) => h('li', null, `${DT.agentName(t.agent)}: ${STATUS[t.status] || t.status}${t.sources ? ` · ${t.sources} källa(or)` : ''}`))),
        m.versions ? `${m.versions} version(er)${m.approvedVersion ? `, v${m.approvedVersion} godkänd` : ''}` : '–',
        kr(m.costSek) + (m.mode === 'demo' ? ' (demo)' : ''),
        dt(m.createdAt),
      ]))));
  }

  /* ---------- Behörigheter ---------- */
  async function roller() {
    const h = DT.h;
    const { roles, policy } = await DT.api('/api/control/roles');
    return page('Behörigheter per roll', 'Vad varje medarbetare får se och använda. Databasen kontrollerar detta för varje källa en agent använder, även från en riktig Freebuff.',
      h('div', { class: 'cc-grid' },
        card('Aldrig tillgängligt för någon agent', h('ul', { class: 'checks' }, policy.forbidden.map((f) => h('li', { class: 'bad' }, f)))),
        card('Kräver alltid ditt godkännande', h('ul', { class: 'checks' }, policy.needsFounder.map((f) => h('li', { class: 'info' }, f))))),
      h('div', { class: 'roles' }, roles.map((r) => {
        const err = h('p', { class: 'err', role: 'alert' });
        const limit = h('input', { type: 'number', min: '0', step: '5', value: String(r.costLimitSek), 'aria-label': 'Kostnadstak i kronor per månad' });
        const save = (scopes) => act(() => DT.api('/api/control/roles/' + r.id, { method: 'PUT', body: { scopes, costLimitSek: Number(limit.value) } }), err);
        const boxes = Object.entries(policy.scopes).map(([k, label]) => {
          const cb = h('input', { type: 'checkbox', checked: r.scopes.includes(k) });
          cb.addEventListener('change', () => {
            const next = Object.keys(policy.scopes).filter((s) => (s === k ? cb.checked : r.scopes.includes(s)));
            save(next);
          });
          return h('label', { class: 'chk' }, cb, label);
        });
        return h('article', { class: 'card role' },
          h('div', { class: 'detail-head' }, DT.sym(r.id), h('div', null, h('p', { class: 'eyebrow' }, r.chief ? 'Chief of Staff' : 'Specialist'), h('h2', null, r.name))),
          h('p', { class: 'sub' }, 'Får se'), h('div', { class: 'chks' }, boxes),
          h('p', { class: 'sub' }, 'Får använda'), h('ul', { class: 'plain' }, r.tools.map((t) => h('li', null, t))),
          h('p', { class: 'sub' }, 'Får aldrig'), h('ul', { class: 'checks' }, r.never.map((t) => h('li', { class: 'bad' }, t))),
          h('p', { class: 'sub' }, 'Kostnadstak per månad'),
          h('div', { class: 'row' }, limit, h('span', null, 'kr'), h('button', { class: 'btn small', type: 'button', onclick: () => save(r.scopes) }, 'Spara'), h('span', { class: 'faint' }, `Använt: ${kr(r.spentSek)}`)),
          h('p', { class: 'sub' }, 'Minne: senaste deluppdrag'),
          r.tasks.length ? h('ul', { class: 'plain' }, r.tasks.map((t) => h('li', null, h('button', { class: 'btn link', type: 'button', onclick: () => DT.select(t.missionId) }, t.title), ` · ${STATUS[t.status] || t.status}`))) : h('p', { class: 'faint' }, 'Inga deluppdrag ännu.'),
          err);
      })));
  }

  /* ---------- Ekonomi ---------- */
  async function ekonomi() {
    const h = DT.h;
    const f = await DT.api('/api/control/finance');
    const b = f.budget;
    const err = h('p', { class: 'err', role: 'alert' });
    const monthly = h('input', { type: 'number', min: '0', step: '10', value: String(b.monthlySek), 'aria-label': 'Månadsbudget i kronor' });
    const hard = h('input', { type: 'checkbox', checked: b.hardStop });
    const putBudget = (body) => act(() => DT.api('/api/control/budget', { method: 'PUT', body }), err);
    return page('Ekonomi', 'Budget, kostnad per medarbetare och uppdrag, och en knapp för att pausa ny kostsam AI-körning.',
      h('div', { class: 'cc-grid' },
        card('Pausa ny kostsam AI-körning',
          h('p', null, b.paused ? 'Pausad. Nya uppdrag till en riktig Freebuff stoppas. Sparade läsningar, kalkylatorer, förberett innehåll och Daily Card fortsätter fungera.' : 'Tillåten.'),
          h('button', { class: 'btn ' + (b.paused ? 'good' : 'warn'), type: 'button', onclick: () => putBudget({ paused: !b.paused }) }, b.paused ? 'Återuppta AI-körning' : 'Pausa AI-körning'),
          DT.S.cfg.demo ? h('p', { class: 'hint' }, 'Demoläget kostar 0 kr och påverkas inte av pausen.') : null),
        card('Månadsbudget för interna AI-agenter',
          h('div', { class: 'row' }, monthly, h('span', null, 'kr')),
          h('label', { class: 'chk' }, hard, 'Hårt stopp när budgeten är slut'),
          h('div', { class: 'row' }, h('button', { class: 'btn primary small', type: 'button', onclick: () => putBudget({ monthlySek: Number(monthly.value), hardStop: hard.checked }) }, 'Spara budget')),
          h('p', { class: 'hint' }, `Använt ${b.month}: ${kr(b.spentSek)}. Beloppen är illustrativa tills en leverantör är vald.`), err)),
      card('Kostnad per medarbetare denna månad', table(['Medarbetare', 'Använt', 'Kostnadstak'], f.byAgent.map((a) => [a.name, kr(a.spentSek), kr(a.limitSek)]))),
      card('Kostnad per uppdrag', table(['Uppdrag', 'Läge', 'Kostnad', 'Skapat'], f.byMission.map((m) => [m.title, m.mode === 'demo' ? 'Demo' : 'Riktig AI', kr(m.costSek), dt(m.createdAt)]))),
      card('Intäkter, krediter och skattereserv', example(f.example.note), table(['Post', 'Värde'], f.example.rows.map((r) => [r.label, r.value]))));
  }

  /* ---------- Innehåll & konstverk ---------- */
  const STEPS = [['vantar_import', 'Väntar på import'], ['importerad', 'Importerad'], ['granskning', 'Granskas'], ['godkand', 'Godkänd'], ['publicerad', 'Publicerad']];
  async function innehall() {
    const h = DT.h;
    const { content } = await DT.api('/api/control/content');
    return page('Innehåll & konstverk', 'Kortlekar och konstverk: import, granskning och publiceringsstatus. Portalen publicerar inget själv. Statusen hjälper dig att hålla ordning, och att skicka något till granskning skapar ett ärende i Director\'s Inbox.',
      ...content.map((c) => {
        const sel = h('select', { 'aria-label': 'Status för ' + c.title }, STEPS.map(([k, l]) => h('option', { value: k, selected: c.status === k }, l)), h('option', { value: 'avvisad', selected: c.status === 'avvisad' }, 'Avvisad'));
        const err = h('p', { class: 'err', role: 'alert' });
        sel.addEventListener('change', () => act(() => DT.api('/api/control/content/' + c.id, { method: 'PUT', body: { status: sel.value } }), err));
        const idx = STEPS.findIndex(([k]) => k === c.status);
        return card(c.title,
          h('ol', { class: 'steps' }, STEPS.map(([k, l], i) => h('li', { class: i < idx ? 'past' : i === idx ? 'now' : '' }, l))),
          h('p', null, c.cards ? `${c.cards} bilder (inklusive kortbaksida)` : 'Inga bilder importerade ännu.', c.tier ? ` · Nivå: ${c.tier}` : ''),
          c.selection ? h('p', { class: 'faint' }, 'Urval: ' + Object.entries(c.selection).map(([k, n]) => `${k}: ${n}`).join(', ')) : null,
          c.note ? h('p', { class: 'faint' }, c.note) : null,
          h('div', { class: 'row' }, h('label', { class: 'faint' }, 'Status '), sel), err);
      }));
  }

  /* ---------- Kunskap & lokalisering ---------- */
  async function kunskap() {
    const h = DT.h;
    const { knowledge } = await DT.api('/api/control/knowledge');
    const KST = { granskning: 'Granskas', godkand: 'Godkänd', avvisad: 'Avvisad', andring: 'Ändring begärd' };
    return page('Kunskap & lokalisering', 'Research & Knowledge förbereder, Localization och Technology & Quality granskar och Freebuff klassar risken (INT-22). Nya metoder och tolkningar kräver ditt beslut. Beslut fattas i Director\'s Inbox.',
      card('Kunskapsändringar', example('Ändringarna nedan är exempel tills riktiga förslag kommer från teamet.'),
        table(['Ändring', 'Område', 'Risk', 'Status', 'Versioner', ''], knowledge.map((k) => [
          k.title, k.area, k.risk, KST[k.status] || k.status,
          h('details', null, h('summary', null, `${k.versions.length} st`), h('ul', { class: 'plain' }, k.versions.map((v) => h('li', null, `v${v.v}${v.rollbackOf ? ` (återställd från v${v.rollbackOf})` : ''}: ${v.text}`)))),
          k.versions.length > 1 ? h('button', { class: 'btn small', type: 'button', onclick: () => act(() => DT.api(`/api/control/knowledge/${k.id}/rollback`, { method: 'POST', body: {} })) }, 'Återställ föregående') : '',
        ]))),
      card('Språk på sajten', example('Status per språk kopplas in senare.'),
        table(['Språk', 'Terminologi', 'Granskning'], [['Engelska', '—', '—'], ['Thailändska', '—', '—'], ['Kinesiska (förenklad)', '—', '—'], ['Kinesiska (traditionell)', '—', '—']])));
  }

  /* ---------- Marknad ---------- */
  async function marknad() {
    const h = DT.h;
    const { items } = await DT.api('/api/control/marketing');
    return page('Marknadsföringskö', 'Utkast från Marketing & Creative. Inga betalda annonser och inget publiceras utan ditt godkännande. Godkända uppdrag där Marketing deltog hamnar här automatiskt.',
      card(null, table(['Utkast', 'Kanal', 'Status', ''], items.map((m) => [m.title, m.channel, m.status, m.example ? tag('Exempeldata') : (m.missionId ? h('button', { class: 'btn link', type: 'button', onclick: () => DT.select(m.missionId) }, 'Öppna') : '')]))));
  }

  /* ---------- Kunder & support ----------
     Beta-krediter (utan betalning): saldo, ge krediter, startkrediter och priser. Bara ägaren. */
  async function kunder() {
    const h = DT.h;
    let x = null;
    let loadErr = '';
    try { x = await DT.api('/api/control/credits'); } catch (e) { loadErr = e.message; }
    const notReady = !x;
    const s = (x && x.settings) || {};
    const prices = s.prices || {};
    const n = (v) => (Number(v) || 0).toLocaleString('sv-SE');
    const inp = (name, val, attrs) => h('input', Object.assign({ name, value: val == null ? '' : String(val), class: 'inp' }, attrs || {}));

    const gMsg = h('p', { class: 'muted', role: 'status' });
    const grant = h('form', { class: 'trn-form', onsubmit: async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const amount = Number(f.get('amount'));
      const email = String(f.get('email')).trim();
      if (!email || !amount) { gMsg.className = 'err'; gMsg.textContent = 'Fyll i e-post och antal.'; return; }
      if (!confirm((amount > 0 ? 'Ge ' + amount + ' krediter till ' : 'Dra ' + (-amount) + ' krediter från ') + email + '?')) return;
      try {
        const r = await DT.api('/api/control/credits/grant', { method: 'POST', body: { email, amount, note: String(f.get('note') || '') } });
        e.target.reset(); render();
        setTimeout(() => { const m = document.getElementById('crGrantMsg'); if (m) { m.className = 'muted'; m.textContent = 'Klart. Nytt saldo för ' + email + ': ' + n(r.balance) + ' krediter.'; } }, 300);
      } catch (err) { gMsg.className = 'err'; gMsg.textContent = err.message; }
    } },
      h('label', null, 'Kundens e-post', inp('email', '', { type: 'email', autocomplete: 'off', required: '' })),
      h('label', null, 'Antal krediter (minus för att dra av)', inp('amount', 50, { type: 'number', min: '-10000', max: '10000', step: '1', required: '' })),
      h('label', null, 'Meddelande till kunden (valfritt)', inp('note', '', { type: 'text', maxlength: '120', placeholder: 'Tack för att du testar!' })),
      gMsg,
      h('button', { type: 'submit', class: 'btn small' }, 'Ge krediter'));
    gMsg.id = 'crGrantMsg';

    const sMsg = h('p', { class: 'err', hidden: '' });
    const settings = h('form', { class: 'trn-form', onsubmit: async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await DT.api('/api/control/credits', { method: 'PUT', body: {
          startCredits: Number(f.get('startCredits')), dailyCard: Number(f.get('dailyCard')),
          prices: { deck_artwork: Number(f.get('deck_artwork')), tarot_session: Number(f.get('tarot_session')) } } });
        render();
      } catch (err) { sMsg.textContent = err.message; sMsg.hidden = false; }
    } },
      h('label', null, 'Startkrediter för nya konton', inp('startCredits', s.startCredits, { type: 'number', min: '0', max: '1000', step: '1' })),
      h('label', null, 'Krediter för dagens kort', inp('dailyCard', s.dailyCard, { type: 'number', min: '0', max: '200', step: '1' })),
      h('label', null, 'Pris: låsa upp en kortbild', inp('deck_artwork', prices.deck_artwork, { type: 'number', min: '0', max: '1000', step: '1' })),
      h('label', null, 'Pris: extra tarotläsning', inp('tarot_session', prices.tarot_session, { type: 'number', min: '0', max: '1000', step: '1' })),
      h('p', { class: 'muted' }, 'Trinorya kostar 1–3 krediter per metod (samma som i dag). Kunden använder dagens gratiskrediter först, sedan beta-krediterna.'),
      sMsg,
      h('button', { type: 'submit', class: 'btn small' }, 'Spara'));

    const KIND = { grant: 'Gåva', spend: 'Köp', trinorya: 'Trinorya', refund: 'Återbetalt' };
    const ITEM = { deck_artwork: 'Kortbild', tarot_session: 'Extra tarot', trinorya: 'Trinorya', admin: 'Från dig' };
    const recent = (x && x.recent) || [];
    const m = (x && x.month) || {};

    return page('Kunder & support', 'Beta-krediter utan betalning, och senare medlemmar och supportärenden.',
      notReady ? card('Beta-krediter är inte påslagna ännu',
        h('p', null, 'Databasdelen saknas. Klistra in filen beta-krediter.sql i Supabase SQL Editor och tryck Run, så fungerar den här sidan.'),
        h('p', { class: 'muted' }, loadErr)) : null,
      notReady ? null : h('div', { class: 'cc-grid' },
        card('Beta-krediter',
          h('div', { class: 'kpis' },
            kpi('Konton med krediter', n(x.wallets)), kpi('Krediter hos kunderna', n(x.totalBalance)),
            kpi('Använda i månaden', n(m.spent)), kpi('Givna av dig i månaden', n(m.granted))),
          h('p', { class: 'muted' }, 'Krediterna är gratis under betan. Köp av krediter visas som "Kommer snart" på sajten tills du godkänner en betaltjänst.')),
        card('Ge krediter till en testare', grant)),
      notReady ? null : h('div', { class: 'cc-grid' },
        card('Regler och priser', settings),
        card('Senaste händelser',
          recent.length ? table(['När', 'Kund', 'Vad', 'Krediter'], recent.map((r) => [dt(r.at), r.email || '–', (KIND[r.kind] || r.kind) + (r.item ? ' · ' + (ITEM[r.item] || r.item) : ''), (r.delta > 0 ? '+' : '') + r.delta]))
            : h('p', { class: 'muted' }, 'Inga köp eller gåvor ännu.'))),
      card('Integritet',
        h('ul', { class: 'checks' },
          h('li', { class: 'ok' }, 'Bara du ser e-post och saldon här, inte AI-teamet'),
          h('li', { class: 'ok' }, 'Kunden ser bara sitt eget saldo och sin egen historik'),
          h('li', { class: 'bad' }, 'Ingen agent ser privata läsningar eller födelsedata'),
          h('li', { class: 'info' }, 'Återbetalningar och integritetsärenden eskaleras alltid till dig'))));
  }

  /* ---------- Trinorya (kundernas assistent) ----------
     Separat från teamet (DT-041). Här syns bara avidentifierad statistik: aldrig frågor, svar eller födelsedata. */
  async function trinorya() {
    const h = DT.h;
    const x = await DT.api('/api/control/trinorya');
    const s = x.settings || {};
    const cap = Number(s.monthlyCapSek) || 0;
    const used = Number(x.monthCostSek) || 0;
    const pct = cap ? Math.min(100, Math.round(used / cap * 100)) : 100;
    const save = async (patch, msgEl) => {
      try { await DT.api('/api/control/trinorya', { method: 'PUT', body: patch }); render(); }
      catch (e) { if (msgEl) { msgEl.textContent = e.message; msgEl.hidden = false; } else alert(e.message); }
    };
    const on = !!s.enabled;
    const capHit = cap > 0 && used >= cap;
    const status = on ? (capHit ? ['Månadstaket nått', 'warn'] : ['Svarar kunder', 'ok']) : ['Pausad', 'warn'];
    const sek = (n) => (Number(n) || 0).toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kr';

    const err = h('p', { class: 'err', hidden: '' });
    const inp = (name, val, attrs) => h('input', Object.assign({ name, value: val == null ? '' : String(val), class: 'inp' }, attrs || {}));
    const form = h('form', { class: 'trn-form', onsubmit: (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      save({
        monthlyCapSek: Number(f.get('monthlyCapSek')), dailyCredits: Number(f.get('dailyCredits')),
        model: String(f.get('model')).trim(), maxOutputTokens: Number(f.get('maxOutputTokens')),
        priceInUsd: Number(f.get('priceInUsd')), priceOutUsd: Number(f.get('priceOutUsd')), usdSek: Number(f.get('usdSek')),
      }, err);
    } },
      h('label', null, 'Månadstak (kr)', inp('monthlyCapSek', s.monthlyCapSek, { type: 'number', min: '0', max: '5000', step: '1' })),
      h('label', null, 'Gratiskrediter per kund och dag', inp('dailyCredits', s.dailyCredits, { type: 'number', min: '0', max: '200', step: '1' })),
      h('details', null, h('summary', null, 'Avancerat (modell och priser)'),
        h('label', null, 'OpenAI-modell', inp('model', s.model, { type: 'text', maxlength: '60', autocomplete: 'off' })),
        h('label', null, 'Max svarslängd (tokens)', inp('maxOutputTokens', s.maxOutputTokens, { type: 'number', min: '200', max: '4000', step: '50' })),
        h('label', null, 'Pris in, USD per miljon tokens', inp('priceInUsd', s.priceInUsd, { type: 'number', min: '0', step: '0.01' })),
        h('label', null, 'Pris ut, USD per miljon tokens', inp('priceOutUsd', s.priceOutUsd, { type: 'number', min: '0', step: '0.01' })),
        h('label', null, 'Växelkurs (kr per USD)', inp('usdSek', s.usdSek, { type: 'number', min: '0.01', step: '0.01' })),
        h('p', { class: 'muted' }, 'Kolla modellnamn och pris på platform.openai.com. Kostnaden här är en uppskattning; OpenAI:s faktura gäller.')),
      err,
      h('button', { type: 'submit', class: 'btn small' }, 'Spara'));

    const days = x.days || [];
    const max = Math.max(1, ...days.map((d) => d.questions));
    const methods = Object.entries(x.methods || {}).sort((a, b) => b[1] - a[1]);
    const MN = { western: 'Västerländsk', bazi: 'BaZi', thai: 'Thailändsk (7/9)', vedic: 'Vedisk', tarot: 'Tarot', numerology: 'Numerologi', fengshui: 'Feng Shui' };

    const pg = page('Trinorya', 'Kundernas assistent på sajten. Teamet ser aldrig kundernas samtal, bara avidentifierad statistik.',
      h('div', { class: 'cc-grid' },
        card('Läge',
          h('p', null, tag(status[0], status[1]), ' ', on ? 'Inloggade kunder får riktiga svar från OpenAI.' : 'Kunderna ser provsvar. Inga anrop till OpenAI görs.'),
          h('div', { class: 'row-actions' },
            on ? h('button', { type: 'button', class: 'btn small warn', id: 'trnToggle', onclick: () => save({ enabled: false }) }, 'Pausa Trinorya')
               : h('button', { type: 'button', class: 'btn small', id: 'trnToggle', onclick: () => { if (confirm('Slå på Trinorya? Inloggade kunder får då riktiga AI-svar och det kostar pengar, upp till månadstaket.')) save({ enabled: true }); } }, 'Slå på Trinorya')),
          h('p', { class: 'muted' }, 'OpenAI-nyckeln ligger bara som hemlighet i Supabase och syns aldrig här eller på sajten.')),
        card('Kostnad denna månad',
          h('div', { class: 'kpis' }, kpi('Använt', sek(used)), kpi('Månadstak', kr(cap)), kpi('I dag', sek(x.today && x.today.costSek))),
          h('div', { class: 'meter', role: 'img', 'aria-label': `${pct} procent av månadstaket` }, h('span', { 'data-w': String(pct) })),
          h('p', { class: 'muted' }, capHit ? 'Taket är nått. Trinorya visar provsvar tills nästa månad eller tills du höjer taket.' : 'När taket nås pausas riktiga svar automatiskt.'))),
      h('div', { class: 'cc-grid' },
        card('Användning',
          h('div', { class: 'kpis' },
            kpi('Frågor i dag', String((x.today && x.today.questions) || 0)),
            kpi('Frågor i månaden', String((x.month && x.month.questions) || 0)),
            kpi('Kunder i dag', String(x.activeUsersToday || 0)),
            kpi('Fel i månaden', String((x.month && x.month.errors) || 0), null, (x.month && x.month.errors) ? 'warn' : '')),
          days.length ? h('div', { class: 'bars', 'aria-label': 'Frågor per dag, senaste 14 dagarna' },
            days.map((d) => h('div', { class: 'bar', title: `${d.day}: ${d.questions} frågor, ${sek(d.costSek)}` }, h('span', { 'data-h': String(Math.round(d.questions / max * 100)) }), h('small', null, d.day.slice(8))))) :
            h('p', { class: 'muted' }, 'Inga frågor ännu.')),
        card('Metoder denna månad',
          methods.length ? table(['Metod', 'Frågor'], methods.map(([m, n]) => [MN[m] || m, String(n)])) : h('p', { class: 'muted' }, 'Inga frågor ännu.'))),
      card('Inställningar', form),
      card('Integritet',
        h('ul', { class: 'checks' },
          h('li', { class: 'ok' }, 'Frågor, svar och födelsedata sparas aldrig av Divine Trinity'),
          h('li', { class: 'ok' }, 'Statistiken här är avidentifierad: dag, metoder, längd och kostnad'),
          h('li', { class: 'ok' }, 'AI-teamet (Freebuff) ser inte Trinoryas samtal'),
          h('li', { class: 'info' }, 'Frågan och, om kunden väljer det, födelsedata skickas till OpenAI för att skapa svaret. Nämn det i integritetspolicyn före lansering'))));
    // Sidans säkerhetspolicy tillåter inte style-attribut, så mätare och staplar sätts via CSSOM.
    for (const el of pg.querySelectorAll('[data-w]')) el.style.width = el.dataset.w + '%';
    for (const el of pg.querySelectorAll('[data-h]')) el.style.height = el.dataset.h + '%';
    return pg;
  }

  /* ---------- Drift & säkerhet ---------- */
  async function drift() {
    const h = DT.h;
    const x = await DT.api('/api/control/health');
    return page('Drift & säkerhet', null,
      h('div', { class: 'cc-grid' },
        card('Systemhälsa', table(['', ''], [
          ['Databas', x.database + ', svarar'],
          ['Läge', x.mode === 'demo' ? 'Demoläge – simulerade agenter' : 'Freebuff-appen på din Mac'],
          ['AI-körning', x.paused ? 'Pausad' : 'Tillåten'],
          ['Budget', x.budget],
          ['Händelser', String(x.events)],
          ['Senaste händelse', dt(x.lastEventAt)],
          ['Planunderlag', `${x.planFiles} uppladdade filer`],
          ['Din inloggning gäller till', dt(x.sessionExpiresAt) + ' (förnyas automatiskt)'],
        ])),
        card('Säkerhet och åtkomst', table(['', ''], [
          ['Åtkomst till portalen', 'Bara ägaren och inbjudna anhöriga (kontrolleras i databasen)'],
          ['Ägarkonto', x.security.owner ? 'Finns' : 'Saknas'],
          ['Anhöriga med åtkomst', String(x.security.relatives)],
          ['Aktiva inbjudningar', String(x.security.activeInvites)],
          ['Freebuffs anslutningspunkt', x.security.runtimeEndpoint],
        ]))),
      freebuffCard(x),
      card('Incidenter', x.incidentsList.length ? table(['Tid', 'Händelse'], x.incidentsList.map((i) => [dt(i.ts), i.msg])) : h('p', { class: 'muted' }, 'Inga incidenter.')));
  }

  /* Freebuff-appen som riktigt AI-team: läge och hemlig nyckel. Nyckeln visas bara en gång. */
  let newToken = null;
  function freebuffCard(x) {
    const h = DT.h;
    const act = async (fn) => { try { await fn(); } catch (e) { alert(e.message); } render(); DT.refreshConfig && DT.refreshConfig(); };
    const setMode = (m) => act(() => DT.api('/api/control/mode', { method: 'PUT', body: { mode: m } }));
    const ext = x.mode === 'external';
    const rt = x.runtime;
    const online = rt && rt.lastSeen && Date.now() - new Date(rt.lastSeen).getTime() < 10 * 60 * 1000;
    return card('Freebuff-appen (ditt AI-team)',
      h('p', null, 'I läget Freebuff-appen väntar nya uppdrag på att Freebuff på din Mac hämtar dem. Freebuff delar ut arbetet till specialisterna och lämnar svaret här för ditt godkännande.'),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Läge' },
        h('button', { type: 'button', class: 'btn small', 'aria-selected': String(!ext), onclick: () => setMode('demo') }, 'Demoläge (0 kr)'),
        h('button', { type: 'button', class: 'btn small', 'aria-selected': String(ext), onclick: () => setMode('external') }, 'Freebuff-appen')),
      table(['', ''], [
        ['Freebuff-nyckel', rt ? 'Skapad ' + dt(rt.createdAt) : 'Ingen nyckel ännu'],
        ['Senast hörd från Freebuff', rt && rt.lastSeen ? dt(rt.lastSeen) + (online ? ' (ansluten)' : '') : 'Aldrig'],
      ]),
      newToken ? h('div', { class: 'token-box' },
        h('p', null, h('b', null, 'Din nya Freebuff-nyckel. '), 'Kopiera den nu, den visas bara en gång. Lägg den i filen .dt-freebuff-nyckel i Freebuffs projektmapp. Dela den inte i chatt eller e-post.'),
        h('input', { type: 'text', readonly: '', value: newToken, 'aria-label': 'Freebuff-nyckel', onfocus: (e) => e.target.select() }),
        h('button', { type: 'button', class: 'btn small', onclick: async (e) => { try { await navigator.clipboard.writeText(newToken); e.target.textContent = 'Kopierad'; } catch (err) { /* markera och kopiera själv */ } } }, 'Kopiera'),
        h('button', { type: 'button', class: 'btn small link', onclick: () => { newToken = null; render(); } }, 'Klar, dölj')) : null,
      h('div', { class: 'row-actions' },
        h('button', { type: 'button', class: 'btn small', onclick: () => act(async () => { newToken = (await DT.api('/api/control/runtime-token', { method: 'POST' })).token; }) }, rt ? 'Skapa ny nyckel (ersätter den gamla)' : 'Skapa Freebuff-nyckel'),
        rt ? h('button', { type: 'button', class: 'btn small warn', onclick: () => { if (confirm('Stänga av Freebuffs nyckel? Freebuff kan då inte hämta uppdrag förrän du skapar en ny.')) act(() => DT.api('/api/control/runtime-token', { method: 'DELETE' })); } }, 'Stäng av nyckeln') : null));
  }

  /* ---------- Logg ---------- */
  async function logg() {
    const { entries } = await DT.api('/api/control/audit');
    return page('Granskningslogg', 'Inloggningar, beslut, delningar, behörigheter och budgetändringar.',
      card(null, table(['Tid', 'Vem', 'Åtgärd', 'Gäller'], entries.map((e) => [dt(e.ts), e.actorName, e.action, e.target || '']))));
  }

  window.DTControl = { init, refresh };
})();
