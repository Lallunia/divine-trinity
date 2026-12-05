// Recalculate documented examples with the site's own ephemeris and normal assignment entry point.
// node tools/preview/tests/personal-trinity-reachability.cjs
// node tools/preview/tests/personal-trinity-reachability.cjs --survey 32768 --write-report
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const reportPath = path.join(__dirname, '../PERSONAL_TRINITY_MATCH_TEST.md');
const roles = ['Who I am', 'What I create', 'What I attract'];
const titles = new Map(require(path.join(root, 'deck/web-deck.json')).cards.map(card => [card.id, card.title]));
const ids = [...titles.keys()].sort();
assert.equal(ids.length, 78);
global.Astronomy = require(path.join(root, 'vendor/astronomy.browser.min.js'));
require(path.join(root, 'natal.js'));
require(path.join(root, 'personal-trinity.js'));
require(path.join(root, 'horoscope.js'));
require(path.join(root, 'identity.js'));

const sites = ['Bangkok/TH', 'Stockholm/SE', 'Tokyo/JP', 'Sydney/AU', 'São Paulo/BR', 'Nairobi/KE',
  'London/GB', 'Kolkata/IN', 'Cape Town/ZA', 'Santiago/CL', 'New York City/US', 'Reykjavík/IS'];
const lines = fs.readFileSync(path.join(root, 'data/cities.tsv'), 'utf8').trimEnd().split('\n');
const zones = lines.shift().split('\t');
const locations = new Map();
for (const line of lines) {
  const [city, , country, latitude, longitude, zone] = line.split('\t');
  const key = city + '/' + country;
  if (sites.includes(key) && !locations.has(key)) {
    locations.set(key, {city, country_code:country, place:city + ', ' + country,
      place_status:'selected', lat:Number(latitude), lon:Number(longitude), tz:zones[Number(zone)]});
  }
}
assert.equal(locations.size, sites.length);

function fraction(index, base) {
  let total = 0, scale = 1;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    scale /= base;
    total += (i % base) * scale;
  }
  return total;
}
const dayMs = 86400000;
const startMs = Date.UTC(1901, 0, 1);
const dayCount = (Date.UTC(2026, 0, 1) - startMs) / dayMs;
function birthFor(index) {
  assert(Number.isSafeInteger(index) && index >= 1);
  const day = Math.floor(fraction(index, 2) * dayCount);
  const minutes = Math.floor(fraction(index, 3) * 1440);
  const pad = x => String(x).padStart(2, '0');
  return {...locations.get(sites[Math.floor(fraction(index, 5) * sites.length)]),
    date:new Date(startMs + day * dayMs).toISOString().slice(0, 10),
    time:pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60), tmode:'exact'};
}
function run(birth, options={}) {
  const chart = DTChart.compute(birth);
  const trio = DTRead.trio(chart, {birth, ...options});
  return {chart, trio};
}
const selections = trio => trio.map(card => card.id);
function checkRanking(chart, birth) {
  const ranks = DTPersonalTrinity.rank(chart, {birth});
  assert.equal(ranks.length, 3);
  for (const list of ranks) {
    assert.deepEqual(list.map(row => row.id).sort(), ids, 'Every role considers all 78 canonical identities exactly once');
    assert(list.every(row => Number.isFinite(row.score) && Number.isFinite(row.natalScore)));
    for (const row of list) {
      for (const fact of row.evidence) {
        const coordinate = fact.key === 'dsc' ? chart.asc + 180 : chart.lon[fact.key] ?? chart[fact.key];
        assert(Number.isFinite(coordinate), 'Source factor exists in the calculated chart');
        const lon = ((coordinate % 360) + 360) % 360;
        assert.equal(fact.sign, Math.floor(lon / 30), 'Evidence sign matches its measured longitude');
        if (row.precision === 'exact') {
          assert(Math.abs(fact.degree - lon % 30) < .011, 'Displayed degrees agree with the chart');
          if (chart.hasPlace) assert.equal(fact.house, (fact.sign - DTChart.signOf(chart.asc) + 12) % 12 + 1, 'Evidence follows Whole Sign');
        } else {
          assert.equal(fact.degree, null);
          assert.equal(fact.house, null);
          assert(!['asc', 'dsc', 'mc', 'ic', 'node'].includes(fact.key), 'Unreliable timed factor was used');
        }
      }
    }
  }
}
function checkWinners(trio) {
  assert.equal(trio.length, roles.length);
  const repeated = trio.filter((a, i) => trio.some((b, j) => i !== j && a.id === b.id));
  if (repeated.length) {
    assert.equal(repeated.length, 2, 'A triple default would require separate evidence and review');
    const primaries = repeated.map(row => row.evidence.filter(f => f.main).map(f => f.key));
    for (const [i, row] of repeated.entries()) {
      assert.equal(row.precision, 'exact');
      assert(row.evidence.length >= 2 && primaries[i].some(k => !primaries[1 - i].includes(k)),
        'Repeating an assignment requires separate supporting factors for each role');
    }
  }
  for (const [role, winner] of trio.entries()) {
    assert.equal(winner.role, role);
    assert(titles.has(winner.id), 'A deck front must win');
    assert(winner.evidence?.length > 0, 'An assigned card requires individual chart evidence');
  }
}
function invariants() {
  const birth = birthFor(77);
  const {chart, trio} = run(birth);
  checkRanking(chart, birth);
  checkWinners(trio);
  const first = selections(trio);
  const snapshots = trio.map(item => DTIdentity.snapshot(item, 'en', DTRead.trioWhy(item, 'en', titles.get(item.id))));
  assert(DTIdentity.validTrio(snapshots));
  for (const [i, saved] of snapshots.entries()) {
    assert.equal(saved.method, DTPersonalTrinity.method);
    assert.deepEqual(saved.basis.evidence, trio[i].evidence);
    assert.equal(DTIdentity.originalReason(saved, 'en', () => 'replacement'), saved.reason);
  }
  const guestAnchor = first[0] === 'MA06' ? 'MA14' : 'MA06';
  // This fixture represents a guest who already has a card. It is never counted towards reachability.
  assert.equal(DTRead.trio(chart, {birth, anchorId:guestAnchor})[0].id, guestAnchor);
  const boundary = {date:'2024-04-06', tmode:'unknown', place_status:'text', tz:null};
  const uncertain = DTPersonalTrinity.rank(DTChart.compute(boundary), {birth:boundary});
  assert(!uncertain.flat().some(row => row.evidence.some(fact => fact.key === 'moon')),
    'An unknown-zone civil day that spans three Moon signs cannot supply a definite one');
  // Independent half-hour samples, including the two ends of the worldwide civil-date range.
  // This checks the production envelope on an ingress, not a proof over all historical dates.
  const allowedSectors = DTChart.dateSectorOptions(boundary.date, null, 36);
  const from = Date.UTC(2024, 3, 5, 10), to = Date.UTC(2024, 3, 7, 12);
  for (let instant = from; instant <= to; instant += 30 * 60000) {
    const {lon} = DTChart.positions(new Date(instant));
    for (const body of DTChart.BODIES) {
      assert(allowedSectors[body].includes(Math.floor(lon[body] / 10)), 'Missed a possible sector for ' + body);
    }
  }
  assert.deepEqual(DTRead.trio(null, {birth:{}}), [], 'No chart cannot generate an individual match');
  assert.deepEqual(selections(run(birth).trio), first, 'Recalculating the same input is deterministic');
  for (const goal of ['creativity', 'learning', 'connection', 'stability']) {
    assert.equal(DTRead.trio(chart, {birth, goal})[0].id, first[0], 'A voluntary goal cannot choose Who I am');
  }
  assert.deepEqual(selections(DTRead.trio(chart, {birth, goal:'MA14', owned:['MA14'], desired:'MA14'})), first,
    'An arbitrary card choice or collection cannot override assignment');
  for (const change of [{tmode:'unknown', time:null}, {tmode:'approx'},
    {tmode:'unknown', time:null, place:null, place_status:'text', city:null, lat:null, lon:null, tz:null}]) {
    const limitedBirth = {...birth, ...change};
    const limited = run(limitedBirth);
    checkRanking(limited.chart, limitedBirth);
    checkWinners(limited.trio);
  }
  const differentHouses = {...chart, cusps:[...chart.cusps].reverse(), houseSystem:'Display preference',
    house:() => { throw Error('Matching read the display house system'); }};
  assert.deepEqual(selections(DTRead.trio(differentHouses, {birth})), first, 'Display houses do not decide the original match');
}

function survey(count) {
  const results = new Map(ids.map(id => [id, roles.map(() => ({wins:0, first:null}))]));
  let usable = 0, repeats = 0;
  const gemini = new Map(), changedWithFiveMinutes = [0, 0, 0], changedWithGoal = [0, 0, 0];
  let sensitivityCases = 0, dateOnlyCases = 0;
  const dateOnlyWins = roles.map(() => new Set());
  for (let i = 1; i <= count; i++) {
    const birth = birthFor(i);
    const {chart, trio} = run(birth);
    if (i <= 512) {
      const limited = run({date:birth.date, tmode:'unknown', place:null, time:null, tz:null});
      checkWinners(limited.trio);
      for (const card of limited.trio) {
        assert(card.evidence.every(fact => fact.degree === null && fact.house === null));
        dateOnlyWins[card.role].add(card.id);
      }
      dateOnlyCases++;
    }
    if (!chart.timeKnown) continue; // An ambiguous or skipped local clock time is not an exact-time witness.
    checkWinners(trio);
    if (i <= 24) checkRanking(chart, birth);
    if (DTChart.signOf(chart.lon.sun) === 2 && !gemini.has(trio[0].id)) gemini.set(trio[0].id, i);
    if (i <= 256) {
      const wall = new Date(birth.date + 'T' + birth.time + ':00Z');
      wall.setUTCMinutes(wall.getUTCMinutes() + 5);
      const later = run({...birth, date:wall.toISOString().slice(0, 10), time:wall.toISOString().slice(11, 16)});
      if (later.chart.timeKnown) {
        const goal = ['creativity', 'learning', 'connection', 'stability'][(i - 1) % 4];
        const focused = DTRead.trio(chart, {birth, goal});
        for (let role = 0; role < roles.length; role++) {
          if (later.trio[role].id !== trio[role].id) changedWithFiveMinutes[role]++;
          if (focused[role].id !== trio[role].id) changedWithGoal[role]++;
        }
        assert.equal(focused[0].id, trio[0].id, 'Who I am changed with a visitor goal');
        sensitivityCases++;
      }
    }
    usable++;
    if (new Set(selections(trio)).size !== 3) repeats++;
    for (const card of trio) {
      const row = results.get(card.id)[card.role];
      row.wins++;
      if (row.first === null) row.first = i;
    }
  }
  return {results, count, usable, repeats, gemini, sensitivityCases, changedWithFiveMinutes, changedWithGoal, dateOnlyWins, dateOnlyCases};
}
function summary({results, count, usable, repeats}) {
  const rows = [...results.values()];
  const byRole = roles.map((_, i) => rows.filter(row => row[i].first !== null).length);
  const distinct = rows.filter(row => row.some(slot => slot.first !== null)).length;
  return {count, usable, repeats, distinct, byRole,
    unresolved:roles.map((_, i) => ids.filter(id => results.get(id)[i].first === null))};
}
function report(surveyResult) {
  const {results, count, usable, repeats, gemini, sensitivityCases, changedWithFiveMinutes, changedWithGoal, dateOnlyCases, dateOnlyWins} = surveyResult;
  const {byRole, distinct} = summary(surveyResult);
  const fullyCovered = byRole.every(value => value === 78);
  const text = [
    '# Personal Trinity · preview matching evidence',
    '',
    'The preview assigned **' + distinct + ' of 78** different Celestial Genesis cards across the three roles in this survey. ' +
      (fullyCovered ? 'Every card won each role at least once.' : 'Cells marked “Unobserved” have no winning example in this survey.'),
    '',
    '| Who I am | What I create | What I attract |',
    '|---|---|---|',
    '| ' + byRole.map(n => n + '/78').join(' | ') + ' |',
    '',
    '## What was tested',
    '',
    '- ' + count.toLocaleString('en-US') + ' fictional birth records use real local dates, clock times, city coordinates and time zones. ' +
      usable.toLocaleString('en-US') + ' resolve to unique instants. The survey skipped ' + (count - usable) + ' ambiguous or nonexistent civil times. ' +
      'It spans 1901–2025 across 12 catalogue cities. The reproducible sequence uses radical inverses of the record number in bases 2, 3 and 5 for the date, minute and city respectively.',
    '- Each result goes through DTChart.compute and DTRead.trio, the same computation and automatic assignment used for a new visitor. ' +
      'Birth data alone determines these fixtures. No selected card, goal, prior assignment or purchased artwork was supplied. ' +
      repeats.toLocaleString('en-US') + ' complete trios included a repeated card.',
    '- The ranking considered each of the 78 unique catalogue IDs once in each role on the tested full, approximate and date-only charts. ' +
      'Every timed evidence sample matched the calculated sign, degree and Whole Sign house. Limited-time samples excluded timed angles, houses and degrees. A preserved guest card retained its role when used as the signup anchor.',
    '- The founder approved the chart-first method, tropical zodiac, Whole Sign initial houses, all-card eligibility, uncertainty handling, distinct-card preference and guest continuity. ' +
      'The comparative scores, tie behavior, and decisions between similar candidates are preview settings. A winning example establishes software reachability. Visitor resonance and suitability still require a human pilot.',
    '',
    'An additional ' + dateOnlyCases + ' records supplied a birth date alone. Those records yielded ' +
      dateOnlyWins.map(set => set.size).join(' / ') + ' different winners across the same three roles. They supplied no fictitious birth hour, houses or angles. Only placements supported across the possible civil date could contribute.',
    '',
    '## What changes a result?',
    '',
    'Across ' + sensitivityCases + ' timing checks, advancing the recorded birth time by five minutes changed ' +
      changedWithFiveMinutes.join(' / ') + ' results in identity, creation and attraction respectively. On the same charts, adding one of four optional goals changed ' +
      changedWithGoal.join(' / ') + ' results in those roles. Whether a visitor identifies with the result requires a separate study.',
    '',
    'A Gemini Sun appeared in charts receiving ' + gemini.size + ' different Who I am cards. Examples include ' +
      [...gemini.entries()].slice(0, 3).map(([id, n]) => titles.get(id) + ' (#' + n + ')').join(', ') + '.',
    '',
    '## Source checks',
    '',
    'The historical references in the project handoff were checked against every implemented primary attribution and all 78 distinct printed source rows. Each card also has a worked candidate example in the knowledge collection. The 12 degree-based court spans follow the named-sign intervals, including crossings at 0° Aries. The four Pages use their elemental attributions. The World retains Saturn and its supplementary Earth attribution. The historical table joins Spirit with Fire for Judgment. The preview scores the Fire route.',
    '',
    'The project handoff records the decisions and reference rows in `Knowledge_Library/Methods/Personal_Trinity.md` and `Knowledge_Library/Knowledge.json` (methods.personal_trinity, tarot_correspondences.by_card_id, research_coverage.personal_trinity_candidate_examples). The numerical proposal is in `Knowledge_Library/Research_Drafts/Personal_Trinity_Foundation_Specification_v0.1.md`.',
    '',
    'To repeat the historical audit, run `node tools/preview/tests/personal-trinity-reachability.cjs --sources ../Divine_Trinity_Claude_Web_Build/Knowledge_Library/Knowledge.json` from the preview checkout.',
    '',
    '## Reproduce an example',
    '',
    'Run `node tools/preview/tests/personal-trinity-reachability.cjs --example 1` from the preview checkout, substituting a record number from the table. ' +
      'The output includes the local birth record, its UTC instant and the reasons returned by the preview. Run the same script with no arguments to replay every recorded winning example. ' +
      'Rebuild this survey with `node tools/preview/tests/personal-trinity-reachability.cjs --survey ' + count + ' --write-report`.',
    '',
    'Each cell gives the first winning record, local date and time, and city. The number in parentheses is the total number of wins in this role in this synthetic sample. ' +
      'These counts do not estimate how frequently real visitors will receive a card.',
    '',
    '| ID | Celestial Genesis card | Who I am | What I create | What I attract |',
    '|---|---|---|---|---|'
  ];
  for (const [id, title] of titles) {
    const cells = results.get(id).map(({wins, first}) => {
      if (first === null) return 'Unobserved (0)';
      const b = birthFor(first);
      return '#' + first + ' · ' + b.date + ' ' + b.time + ' · ' + b.city + ' (' + wins + ')';
    });
    text.push('| ' + [id, title, ...cells].join(' | ') + ' |');
  }
  return text.join('\n') + '\n';
}
function replay() {
  const rows = fs.readFileSync(reportPath, 'utf8').split('\n').filter(line => /^\| (MA|WA|PE|SW|CU)\d\d \|/.test(line));
  assert.equal(rows.length, 78);
  const checked = new Set(), cache = new Map();
  let witnesses = 0;
  for (const line of rows) {
    const [id, title, ...cells] = line.slice(2, -2).split(' | ');
    assert(!checked.has(id) && titles.get(id) === title);
    checked.add(id);
    assert.equal(cells.length, 3);
    for (const [role, cell] of cells.entries()) {
      if (cell === 'Unobserved (0)') continue;
      const number = Number(/^#(\d+) ·/.exec(cell)?.[1]);
      assert(Number.isInteger(number), 'Missing witness number for ' + id);
      if (!cache.has(number)) cache.set(number, run(birthFor(number)).trio);
      const trio = cache.get(number);
      checkWinners(trio);
      assert.equal(trio[role].id, id, 'Wrong winner for ' + id + ', ' + roles[role] + ', record #' + number);
      for (const lang of ['en', 'th', 'zh', 'zht']) {
        const reason = DTRead.trioWhy(trio[role], lang, title);
        assert(reason.includes(title) && !/undefined|\bNaN\b/.test(reason), 'Incomplete reason for ' + id + ' in ' + lang);
      }
      witnesses++;
    }
  }
  assert(witnesses > 0);
  console.log(witnesses + '/234 recorded role-card wins reproduced from birth inputs.');
}
function sourceCheck(knowledgeFile) {
  const knowledge = JSON.parse(fs.readFileSync(knowledgeFile, 'utf8'));
  const method = knowledge.methods.personal_trinity;
  assert.equal(method.rules_status, 'founder_approved');
  assert.equal(method.chart_reference.initial_house_system, 'whole_sign');
  assert.equal(method.assignment_rules.consider_all_catalogue_cards, true);
  assert.equal(method.assignment_rules.allow_manual_selection, false);
  assert.equal(method.assignment_rules.allow_automatic_reassignment, false);
  const reference = knowledge.tarot_correspondences.by_card_id;
  assert.deepEqual(Object.keys(reference).sort(), ids);
  const examples = knowledge.research_coverage.personal_trinity_candidate_examples.by_card_id;
  const code = fs.readFileSync(path.join(root, 'personal-trinity.js'), 'utf8');
  // The matcher embeds plain JSON with the original published ID and printed row in every entry.
  const table = JSON.parse(/const catalogue = (\[[\s\S]*?\n  \]);/.exec(code)[1]);
  assert.deepEqual(table.map(r => r[0]).sort(), ids);
  const signs = 'aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces'.split(' ');
  const endpoint = p => signs.indexOf(p.sign) * 30 + p.degree;
  const printed = new Set();
  for (const [id, family, definition, row] of table) {
    const original = reference[id], study = examples[id];
    const cases = knowledge.entries[study.entry_id].attributes[study.attribute];
    assert.equal(cases.filter(entry => entry.card_id === id).length, 1, 'Expected one worked case for ' + id);
    assert.equal(row, original.source_row, id);
    assert(!printed.has(row));
    printed.add(row);
    let expected;
    switch (original.kind) {
      case 'major_attribution': {
        const {id:target, kind} = original.attributed_to;
        expected = signs.includes(target) ? ['sign', [signs.indexOf(target)]] : [kind, [target]];
        break;
      }
      case 'numbered_card_decan':
        expected = ['decan', [signs.indexOf(original.sign), original.decan, original.planet]]; break;
      case 'court_element_and_span':
        expected = ['court', [original.suit_element, original.rank_element, endpoint(original.span.from), endpoint(original.span.to)]]; break;
      case 'ace_element': expected = ['ace', [original.element]]; break;
      case 'court_element_and_region':
        assert.equal(original.rank_element, 'earth');
        expected = ['page', [original.suit_element]]; break;
      default: throw Error('Unexpected historical attribution ' + original.kind);
    }
    assert.deepEqual([family, definition], expected, 'Historical primary attribution for ' + id);
  }
  console.log('78 historical primary attributions, 78 printed rows and 78 indexed worked candidate examples matched.');
}
if (require.main === module) {
  const [mode, input, flag] = process.argv.slice(2);
  if (mode === '--sources') {
    sourceCheck(input);
  } else if (mode === '--example') {
    const birth = birthFor(Number(input)), {chart, trio} = run(birth);
    console.log(JSON.stringify({birth, utc:chart.utc, cards:trio.map(item => ({id:item.id, title:titles.get(item.id), role:roles[item.role],
      reason:DTRead.trioWhy(item, 'en', titles.get(item.id))}))}, null, 2));
  } else if (mode === '--survey') {
    const count = Number(input);
    assert(Number.isSafeInteger(count) && count > 0 && count <= 1000000);
    invariants();
    const result = survey(count);
    if (flag === '--write-report') fs.writeFileSync(reportPath, report(result));
    console.log(JSON.stringify(summary(result), null, 2));
  } else {
    assert.equal(mode, undefined);
    invariants();
    replay();
  }
}
module.exports = {run, birthFor, survey, summary, report, checkRanking, checkWinners, titles};
