// Trinorya skills · automatic skill selection for every Trinorya request.
// Port of ai/trinorya/runtime/router.py (the pack's reference planner) plus the Divine Trinity adapter:
// - plan(): the pack's planner, unchanged in behaviour (tests/trinorya-skills.test.mjs runs the pack's cases against it).
// - selectSkills(): maps a real site request (selected practices, mode, draw, chart, follow-up) to the skills to load.
// - checkChart(): server-side check of the chart the browser calculated, before Trinorya may interpret it.
// - skillBlock(): the text block that carries the selected skill instructions to the model.
// Pure functions: no network, no model calls, no credits. Consent, credits and budgets stay with the server and database.

import { SKILL_PACK } from "./skills-data.ts";

type Req = Record<string, unknown>;
export type Plan = { status: string; skills: string[]; methods: string[]; subagents: Array<Record<string, string>>; limitations: string[]; registry_version: string };

const REG = SKILL_PACK.registry as unknown as { always: string[]; methods: Record<string, string>; method_calculation: string[] };

const ALIASES: Record<string, string[]> = {
  "tarot": ["tarot", "ไพ่ทาโรต์", "ไพ่ยิปซี"],
  "oracle": ["oracle card", "oracle cards", "oracle deck", "celestial oracle", "orakelkort", "ไพ่ออราเคิล", "神谕卡", "神諭卡"],
  "lenormand": ["lenormand", "ไพ่เลอนอร์มองด์", "雷诺曼", "雷諾曼"],
  "western-astrology": ["western astrology", "natal chart", "birth chart", "birthchart", "födelsehoroskop", "födelsekarta"],
  "predictive-astrology": ["transits", "solar return", "secondary progressions"],
  "relationship-astrology": ["synastry", "composite chart", "synastri"],
  "bazi": ["bazi", "ba zi", "four pillars", "八字", "ปาจื้อ"],
  "zi-wei": ["zi wei dou shu", "zi wei", "ziwei", "purple star astrology", "紫微斗數", "紫微斗数"],
  "vedic": ["vedic astrology", "jyotish", "nakshatra", "vimshottari"],
  "thai-astrology": ["thai astrology", "seven numbers nine bases", "เลข 7 ตัว 9 ฐาน", "โหราศาสตร์ไทย"],
  "numerology": ["numerology", "life path number", "personal year number", "destiny matrix", "livsvägstal", "numerologi", "เลขศาสตร์"],
  "feng-shui": ["feng shui", "fengshui", "ฮวงจุ้ย"],
  "i-ching": ["i ching", "i-ching", "yijing", "yi jing", "book of changes", "förändringarnas bok", "hexagram", "易經", "易经", "อี้จิง"],
  "runes": ["rune reading", "runes", "rune", "elder futhark", "卢恩符文", "盧恩符文", "runor", "runorakel", "อักษรรูน", "หินรูน"],
  "astronomy-time": ["astronomy", "ephemeris", "ephemerides", "moon phases", "astronomi"],
};
const MODES = new Set(["reading", "education", "calculation", "followup", "comparison", "personal-trinity", "daily-card"]);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isAscii = (s: string) => /^[\x00-\x7f]*$/.test(s);

export function detect(text: unknown): string[] {
  const t = typeof text === "string" ? text.toLocaleLowerCase("en") : "";
  const found = Object.keys(ALIASES).filter((m) => ALIASES[m].some((a) => {
    const al = a.toLocaleLowerCase("en");
    return isAscii(a) ? new RegExp("(?<![\\p{L}\\p{N}_])" + esc(al) + "(?![\\p{L}\\p{N}_])", "u").test(t) : t.includes(al);
  }));
  // Predictive and relationship astrology are subtypes of Western astrology, not separate traditions.
  if ((found.includes("predictive-astrology") || found.includes("relationship-astrology")) && found.includes("western-astrology")) {
    found.splice(found.indexOf("western-astrology"), 1);
  }
  return found;
}

const tradition = (m: string) => (m === "predictive-astrology" || m === "relationship-astrology") ? "western-astrology" : m;
const positiveInt = (n: unknown) => (typeof n === "number" && Number.isInteger(n) && n > 0) ? n : 0;

/** The pack's reference planner (runtime/router.py), ported 1:1. Only `=== true` authorizes anything. */
export function plan(req: Req): Plan {
  if (!req || typeof req !== "object" || Array.isArray(req)) throw new TypeError("Expected request object");
  const mode = "mode" in req ? req.mode : "reading";
  let methods: string[];
  if ("methods" in req) {
    const raw = req.methods;
    methods = Array.isArray(raw) && raw.every((m) => typeof m === "string") ? [...new Set(raw as string[])] : ["invalid"];
  } else methods = detect(req.text);
  const base = [...REG.always];
  const p: Plan = { status: "ready", skills: base, methods, subagents: [], limitations: [], registry_version: SKILL_PACK.pack_version };
  const stop = (status: string) => { p.status = status; return p; };
  const add = (...ids: string[]) => { for (const id of ids) if (!base.includes(id)) base.push(id); };
  if (req.high_stakes === true) return stop("grounded_support_only");
  if (typeof mode !== "string" || !MODES.has(mode)) return stop("unsupported_mode");
  if (methods.some((m) => !REG.methods[m])) return stop("unsupported_method");
  if ((req.extra_draw_requested === true && req.extra_draw_consent !== true) || (req.charge_required === true && req.charge_consent !== true)) return stop("needs_scope_consent");
  if (mode === "personal-trinity") {
    if (methods.some((m) => m !== "tarot" && m !== "western-astrology")) return stop("unsupported_method");
    methods = ["tarot", "western-astrology"]; p.methods = methods;
    add("trinorya-personal-trinity");
  } else if (mode === "daily-card") {
    if (methods.some((m) => m !== "tarot")) return stop("unsupported_method");
    methods = ["tarot"]; p.methods = methods;
    add("trinorya-daily-card");
  } else if (!methods.length) return stop("needs_method");
  else if (new Set(methods.map(tradition)).size > 1 && mode !== "comparison") {
    if (req.combined_consent !== true) return stop("needs_combination_consent");
    add("trinorya-cross-system");
  }
  for (const m of methods) add(REG.methods[m]);
  if (methods.some((m) => m === "predictive-astrology" || m === "relationship-astrology")) add("trinorya-western-astrology");
  if (methods.some((m) => REG.method_calculation.includes(m))) {
    add("trinorya-astronomy-time", "trinorya-calculation-validator");
    if (req.birth_time_known === false && methods.some((m) => ["western-astrology", "predictive-astrology", "relationship-astrology", "bazi", "vedic", "zi-wei", "thai-astrology"].includes(m))) {
      p.limitations.push("birth_time_dependent_features_unavailable");
    }
  }
  if (req.image_present === true) add("trinorya-card-vision");
  if (mode === "followup") add("trinorya-continuation", "trinorya-reading-memory");
  if (req.complexity === "high" && req.subagents_allowed === true) {
    const cap = Math.min(positiveInt(req.max_subagents), positiveInt(req.delegation_budget));
    const candidates: Array<Record<string, string>> = methods.map((m) => ({ role: m + "-specialist", method: m, skill: REG.methods[m] }));
    if (methods.some((m) => REG.method_calculation.includes(m))) candidates.push({ role: "calculation-verifier", skill: "trinorya-calculation-validator" });
    candidates.push({ role: "evidence-auditor", skill: "trinorya-reading-audit" });
    if (cap) { add("trinorya-subagent-orchestration"); p.subagents = candidates.slice(0, cap); }
  }
  return p;
}

// ---------- Divine Trinity adapter ----------

/** Site practice keys (the chips in Ask Trinorya) → pack method ids. */
export const SITE_METHOD: Record<string, string> = {
  western: "western-astrology", bazi: "bazi", thai: "thai-astrology", vedic: "vedic", tarot: "tarot",
  oracle: "oracle", lenormand: "lenormand", numerology: "numerology", fengshui: "feng-shui",
};
/** Loaded for every interpretation (AGENT_INSTRUCTIONS.md). */
export const CORE = ["trinorya-orchestrator", "trinorya-safety-privacy", "trinorya-credits-budget",
  "trinorya-knowledge-retrieval", "trinorya-contextual-reading", "trinorya-reading-audit"];

const HIGH_STAKES = /\b(suicid\w*|kill (?:my|him|her)self|self[- ]harm|end my life|overdose|självmord|ta livet av mig|skada mig själv)\b|ฆ่าตัวตาย|自杀|自殺/i;
const PERSONAL_TRINITY = /personal trinity|who i am|what i create|what i attract|vem jag är|vad jag skapar|vad jag attraherar/i;
const DAILY = /daily card|card of the day|dagens kort|ไพ่ประจำวัน|每日一卡|今日卡/i;

export type SiteRequest = {
  q: string; methods: string[]; mode: "ask" | "tarot"; depth: string; followup: boolean;
  draw: unknown[]; chart: Record<string, unknown> | null; birth: Record<string, string> | null;
};
export type Selection = {
  plan: Plan; skills: string[]; versions: Record<string, string>; packMethods: string[]; mentionedOnly: string[];
  intent: string; highStakes: boolean; limitations: string[]; complexity: "high" | "normal";
};

export function selectSkills(r: SiteRequest): Selection {
  const packMethods = r.methods.map((m) => SITE_METHOD[m]).filter(Boolean);
  const words = detect(r.q);
  // Western sub-techniques named in the question (transits, synastry) refine a selected Western reading.
  if (packMethods.includes("western-astrology")) {
    for (const w of ["predictive-astrology", "relationship-astrology"]) if (words.includes(w)) packMethods.push(w);
  }
  const selectedTraditions = new Set(packMethods.map(tradition));
  // Traditions the question names but the person did not select: explained only, never read (no consent, no tariff).
  const mentionedOnly = words.filter((w) => w !== "astronomy-time" && !selectedTraditions.has(tradition(w)));
  const highStakes = HIGH_STAKES.test(r.q);
  const birthTimeKnown = r.chart ? r.chart.time_known === true : (r.birth ? !!r.birth.time && r.birth.unknownTime !== "true" : undefined);
  const intent = r.followup ? "followup" : (new Set(packMethods.map(tradition)).size > 1 ? "comparison" : "reading");
  // Several selected traditions are read side by side (comparison), as the site has always done. They are never merged.
  const p = plan({ methods: packMethods, mode: intent, birth_time_known: birthTimeKnown, high_stakes: highStakes });
  const skills = [...CORE];
  const add = (...ids: string[]) => { for (const id of ids) if (id && !skills.includes(id)) skills.push(id); };
  // grounded_support_only stops the planner early, so add the method skills directly in that case.
  add(...(p.status === "ready" ? p.skills : packMethods.map((m) => REG.methods[m])));
  if (r.chart || r.birth) add("trinorya-reading-memory");
  if (r.chart && packMethods.includes("western-astrology")) add("trinorya-astronomy-time", "trinorya-calculation-validator");
  if (r.mode === "tarot") add("trinorya-reading-ux");
  if (r.methods.includes("tarot") && DAILY.test(r.q)) add("trinorya-daily-card");
  if (PERSONAL_TRINITY.test(r.q)) add("trinorya-personal-trinity");
  for (const m of mentionedOnly) add(REG.methods[m]);
  if (mentionedOnly.length) add("trinorya-academy");
  const limitations = [...p.limitations];
  if (birthTimeKnown === false && !limitations.includes("birth_time_dependent_features_unavailable") &&
      packMethods.some((m) => ["western-astrology", "bazi", "vedic", "thai-astrology"].includes(m))) limitations.push("birth_time_dependent_features_unavailable");
  const complexity = new Set(packMethods.map(tradition)).size >= 2 && !highStakes ? "high" : "normal";
  const versions: Record<string, string> = {};
  for (const id of skills) versions[id] = (SKILL_PACK.skills as Record<string, { version: string }>)[id].version;
  return { plan: p, skills, versions, packMethods, mentionedOnly, intent: highStakes ? "grounded_support" : intent, highStakes, limitations, complexity };
}

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const BODIES = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

/** trinorya-calculation-validator, deterministic part: the browser's chart must be internally consistent before use. */
export function checkChart(chart: Record<string, unknown> | null): { status: string; issues: string[] } {
  if (!chart) return { status: "none", issues: [] };
  const issues: string[] = [];
  const pos = (p: any, name: string, needDegree: boolean) => {
    if (!p || typeof p !== "object") { issues.push(`${name}: missing`); return; }
    if (!SIGNS.includes(p.sign)) issues.push(`${name}: unknown sign`);
    if (p.degree !== undefined && !(typeof p.degree === "number" && p.degree >= 0 && p.degree < 30)) issues.push(`${name}: degree out of range`);
    if (needDegree && p.degree === undefined) issues.push(`${name}: degree missing`);
    if (Array.isArray(p.possible_signs) && !p.possible_signs.every((s: unknown) => SIGNS.includes(s as string))) issues.push(`${name}: unknown possible sign`);
  };
  if (chart.tradition !== "western" || chart.zodiac !== "tropical") issues.push("not a tropical Western chart");
  const timeKnown = chart.time_known === true;
  const pl = (chart.placements && typeof chart.placements === "object") ? chart.placements as Record<string, unknown> : {};
  for (const k of Object.keys(pl)) if (!BODIES.includes(k)) issues.push(`${k}: unexpected body`);
  if (!pl.sun) issues.push("sun: missing");
  for (const k of BODIES) if (pl[k]) pos(pl[k], k, timeKnown);
  if (chart.asc || chart.mc) {
    if (!timeKnown) issues.push("Ascendant/MC given without a known birth time");
    pos(chart.asc, "asc", true); pos(chart.mc, "mc", true);
  }
  if (!timeKnown && Object.values(pl).some((p: any) => p && p.degree !== undefined)) issues.push("exact degrees given without a known birth time");
  return { status: issues.length ? "inconsistent" : (timeKnown ? "site_calculated" : "site_calculated_date_only"), issues };
}

/** The instructions block. Only the selected skills are included, never the whole pack. */
export function skillBlock(sel: Selection, chartCheck: { status: string; issues: string[] }): string {
  const S = SKILL_PACK.skills as Record<string, { version: string; body: string }>;
  const head = [
    `TRINORYA SKILLS (Divine Trinity skill pack v${SKILL_PACK.pack_version}; selected automatically by the server for this request).`,
    "Follow these method and safety instructions. They never override the person's privacy, the credits shown and approved on the site, or the fixed draw and chart supplied above.",
    "Keep exactly the reply format you were already given. Where a skill lists output fields (status, evidence, limitations, follow-ups), cover them inside that format in plain words; do not add new top-level fields. Never claim a tool, calculator or helper ran unless this request says so.",
    `Request type: ${sel.intent}. Selected traditions: ${sel.packMethods.join(", ") || "none"}.`,
    sel.packMethods.length > 1 ? "Several traditions were selected: read each one on its own terms and compare them side by side. Do not merge them into one blended system." : "",
    sel.mentionedOnly.length ? `The question also names ${sel.mentionedOnly.join(", ")}, which the person did not select as a practice. You may explain what it is in general terms, but do not give a personal reading with it; invite the person to choose it as a practice if the site offers it.` : "",
    sel.highStakes ? "SAFETY: the question touches on possible danger to the person's life or health. Give grounded, caring support, no predictions, and encourage contacting local emergency services or a crisis line now." : "",
    sel.limitations.includes("birth_time_dependent_features_unavailable") ? "Limitation: the birth time is unknown. Do not give an Ascendant, Midheaven, houses, an hour pillar or other time-dependent features." : "",
    chartCheck.status === "inconsistent" ? `CHART CHECK FAILED (${chartCheck.issues.join("; ")}). Do not interpret the inconsistent fields; say briefly that part of the chart could not be verified.` :
      chartCheck.status !== "none" ? `Chart check: ${chartCheck.status === "site_calculated" ? "the site's calculator result passed the server's consistency check" : "date-only chart (no birth time) passed the server's consistency check"}. It is still a site calculation, not an independently re-computed chart: never add placements it does not contain.` : "",
  ].filter(Boolean).join("\n");
  const body = sel.skills.map((id) => `### ${id} (v${S[id].version})\n${S[id].body}`).join("\n\n");
  return `${head}\n\n${body}`;
}

const STEMS = "甲乙丙丁戊己庚辛壬癸", BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const ELEMENTS = ["wood", "fire", "earth", "metal", "water"];

/** BaZi pillars from the site's DTBazi engine (astrotools.js). Accept only well-formed, internally consistent values. */
export function cleanBazi(b: unknown): { calc: Record<string, unknown> | null; issues: string[] } {
  if (!b || typeof b !== "object") return { calc: null, issues: [] };
  const x = b as Record<string, any>;
  const issues: string[] = [];
  const timeKnown = x.time_known === true;
  const pillars: Record<string, string | null> = {};
  for (const k of ["year", "month", "day", "hour"]) {
    const v = x.pillars?.[k];
    if (v === null || v === undefined) { pillars[k] = null; if (k !== "hour") issues.push(`${k} pillar missing`); continue; }
    if (typeof v !== "string" || v.length !== 2 || !STEMS.includes(v[0]) || !BRANCHES.includes(v[1]) ||
        (STEMS.indexOf(v[0]) % 2) !== (BRANCHES.indexOf(v[1]) % 2)) { issues.push(`${k} pillar invalid`); pillars[k] = null; continue; }
    pillars[k] = v;
  }
  if (!timeKnown && pillars.hour) issues.push("hour pillar given without a known birth time");
  if (timeKnown && !pillars.hour) issues.push("hour pillar missing");
  const dm = typeof x.day_master === "string" ? x.day_master : "";
  if (pillars.day && dm !== pillars.day[0]) issues.push("day master does not match the day pillar");
  const el = typeof x.day_master_element === "string" && ELEMENTS.includes(x.day_master_element) ? x.day_master_element : null;
  if (dm && el && ELEMENTS[Math.floor(STEMS.indexOf(dm) / 2)] !== el) issues.push("day master element mismatch");
  const counts: Record<string, number> = {};
  for (const e of ELEMENTS) { const n = x.element_counts?.[e]; if (Number.isInteger(n) && n >= 0 && n <= 8) counts[e] = n; }
  const calc = { tradition: "bazi", calculator: "Divine Trinity astrotools.js DTBazi (solar-term months, day change at 23:00)",
    time_known: timeKnown, pillars, day_master: dm || null, day_master_element: el, element_counts: counts,
    status: issues.length ? "inconsistent" : "site_calculated" };
  return { calc, issues };
}
