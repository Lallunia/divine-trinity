// Builds library/research-en.js (the "Deeper study" layer of the Cosmic Library)
// from the team's research file, e.g. Divine_Trinity_Knowledge_v1.21.json.
// Run: node tools/build-library-research.js /path/to/Divine_Trinity_Knowledge_vX.json
//
// The research file itself stays private (it holds internal decisions and review
// records). Only visitor-facing material is copied out:
//   - entries about Personal Trinity matching (still under validation) are left out,
//   - research fixtures and claims that record product decisions are left out,
//   - only sources marked public_reference are listed; internal ones are dropped.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const inFile = process.argv[2];
if (!inFile) { console.error("Usage: node tools/build-library-research.js <knowledge.json>"); process.exit(1); }
const K = JSON.parse(fs.readFileSync(inFile, "utf8"));

/* ---- which research entries belong to which existing library page ---- */
const SIGNS = ["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];
const DIRECT = [
  [/^tarot\.rws\.(ma|wa|cu|sw|pe)(\d\d)$/, m => m[1].toUpperCase() + m[2]],
  [/^divination\.lenormand\.card-(\d\d)$/, m => "l-" + (+m[1])],
  [/^western-tropical\.sign\.([a-z]+)$/, m => SIGNS.includes(m[1]) ? m[1] : null],
  [/^western-tropical\.planet\.([a-z]+)$/, m => m[1]],
  [/^western-tropical\.house\.(\d\d)$/, m => "h" + (+m[1])],
  [/^western-tropical\.element\.([a-z]+)$/, m => m[1]],
  [/^western-tropical\.modality\.([a-z]+)$/, m => m[1]],
  [/^western-tropical\.aspect\.([a-z]+)$/, m => ({conjunction:"conj"})[m[1]] || m[1]],
  [/^western-tropical\.node\.north$/, () => "nnode"]
];
// method name -> the library's method page ("Related studies" list there)
const METHOD = [
  [/^western_(synastry|midpoint_composite|davison_relationship|tropical_synastry)|empirical_study_of_sun_sign|labelled_comparison/, "w-synastry"],
  [/^western_degree_transits/, "w-transits"],
  [/^western_(secondary|true_solar_arc)/, "w-progressions"],
  [/astrocartography|western_geocentric_relocation/, "w-astrocarto"],
  [/^western|^annual_.*profections|lilly|robson|horary|electional|fixed_stars|chiron|asteroid|valens|classical_bounds|ptolemaic|aspect_geometry|^tropical_|lunar_apogee|orbital_plane|eclipse|geocentric_ecliptic/, "w-natal"],
  [/^jyotisha_vimshottari/, "v-dashas"],
  [/^jyotisha_varga/, "v-vargas"],
  [/^jyotisha_sidereal/, "v-ayanamsa"],
  [/panchanga|muhurta|tarabala/, "v-panchanga"],
  [/^jyotisha|^indian/, "v-kundali"],
  [/^chinese_bazi|korean_saju_hour/, "c-bazi"],
  [/zi_wei|tu_vi/, "c-ziwei"],
  [/qi_men/, "c-qimen"],
  [/zhouyi|yijing|liu_yao|mei_hua/, "c-iching"],
  [/chinese_zodiac/, "c-shengxiao"],
  [/^thai_thaksa|^thai_maha_thaksa|burmese_weekday_stations_and_thai/, "t-taksa"],
  [/^thai_seven_numbers/, "t-lek7"],
  [/^thai_twelve_number/, "t-graph"],
  [/^thai_natal|^thai_ten_ascendants|^thai_suriyayat/, "t-chart"],
  [/celtic|three_card_spread/, "tr-spreads"],
  [/oracle/, "tr-oracle"],
  [/lenormand|mcloughlin|haratsidis/, "tr-lenormand"],
  [/rune|futhark|blum/, "tr-runes"],
  [/^tarot_rws|tarot_edition|golden_dawn|comparative_card/, "tr-intro"],
  [/destiny22/, "nm-matrix"],
  [/cheiro_chaldean|cheiro.s component/i, "nm-chald"],
  [/personal_cycles|personal-year/i, "nm-year"],
  [/numerology|decoz|balliett|simpson|digit-sum|life path/i, "nm-pyth"],
  [/lo_shu|lo-shu|properpandit/i, "fs-luoshu"],
  [/landform|four_form/, "fs-form"],
  [/eight_mansions/, "fs-mansions"],
  [/flying_stars|san_yuan/, "fs-flying"],
  [/feng_shui_(compass|twenty_four|bearing|san_he)/, "fs-luopan"],
  [/korean_saju/, "wd-saju"],
  [/kyusei/, "wd-ninestar"],
  [/tibetan/, "wd-tibetan"],
  [/maya_day_count/, "wd-tzolkin"]
];
function shelfOf(id) {
  const p = id.split(".");
  if (p[0] === "divination") return p[1] === "yijing" ? "chinese" : p[1] === "thai" ? "thai" : "tarot";
  return ({"western-tropical":"western", western:"western", academy:"western", vedic:"vedic", chinese:"chinese", thai:"thai",
    tarot:"tarot", numerology:"numerology", "feng-shui":"fengshui", global:"world", calendar:"world"})[p[0]] || "world";
}

/* ---- what is not for visitors ---- */
const internal = new Set(Object.keys(K.sources).filter(k => K.sources[k].visibility !== "public_reference"));
const skipEntry = (id, e) => /personal-trinity/.test(id) || /^personal_trinity/.test(e.method || "") || e.status === "research_fixture";
const skipClaim = c => !c || typeof c.text !== "string" || /^product/i.test(c.kind || "") || /\b(Divine Trinity|Personal Trinity|Trinorya|founder)\b/i.test(c.text);

/* ---- build ---- */
const srcIdx = {}, SRC = [];
function src(id) {
  if (internal.has(id) || !K.sources[id]) return null;
  if (srcIdx[id] == null) { const s = K.sources[id]; srcIdx[id] = SRC.length;
    SRC.push([s.author || "", s.title || "", [s.edition, s.locator].filter(Boolean).join(" · "), /^https?:\/\//.test(s.url || "") ? s.url : ""]); }
  return srcIdx[id];
}
const OUT = {}; let skipped = 0, claimsOut = 0;
for (const [id, e] of Object.entries(K.entries)) {
  if (skipEntry(id, e)) { skipped++; continue; }
  const cl = [];
  for (const [k, c] of Object.entries(e.claims || {})) {
    if (skipClaim(c)) continue;
    const s = (c.sources || []).map(src).filter(x => x != null);
    cl.push([k, c.text.trim(), s]); claimsOut++;
  }
  if (!cl.length) { skipped++; continue; }
  let link = null;
  for (const [re, f] of DIRECT) { const m = id.match(re); if (m) { link = f(m); break; } }
  // Only texts written for reading on a library page go in. Worked lessons (Academy study
  // paths) and paired visitor answers (Trinorya) are left for those features.
  if (!link) { skipped++; continue; }
  let rel = null;
  if (!link) for (const [re, to] of METHOD) if (re.test(e.method || "")) { rel = to; break; }
  OUT[id] = {t: e.title || id, s: shelfOf(id), d: link || undefined, r: rel || undefined, k: e.kind || undefined, w: /^worked|example|reading|case|exercise|lesson/.test(e.kind || "") || e.status === "editorial_worked_example" ? 1 : undefined, c: cl};
}
const out = `/* Divine Trinity · Cosmic Library · Deeper study (English).
   GENERATED by tools/build-library-research.js from research edition ${K.knowledge_version} (${K.edition_date}). Do not edit by hand. */
window.DTLibResearch = ${JSON.stringify({v: K.knowledge_version, date: K.edition_date, e: OUT, src: SRC})};
`;
fs.writeFileSync(path.join(root, "library/research-en.js"), out);
const direct = Object.values(OUT).filter(x => x.d).length;
console.log(`research ${K.knowledge_version}: ${Object.keys(OUT).length} entries (${direct} on existing pages), ${claimsOut} sections, ${SRC.length} public sources; ${skipped} left out; ${(out.length/1024).toFixed(0)} KB`);
