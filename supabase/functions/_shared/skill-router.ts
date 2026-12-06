// Trinorya skill router: picks the Trinorya AI Skills for one request and renders them for the agent.
// plan() is a line-by-line port of supabase/trinorya-skills/runtime/router.py (package 1.0.0); the parity test
// (tools/preview/tests/trinorya-skills.test.mjs) runs both on the same cases. Every flag that authorizes something
// (consent, subagents, budget) must come from trusted server logic, never from the visitor's text or the model.
import { REGISTRY, SKILLS } from "./trinorya-skills.generated.ts";

type Env = Record<string, string | undefined>;
export type Subagent = { role: string; method?: string; skill: string };
export type Plan = { status: string; skills: string[]; methods: string[]; subagents: Subagent[]; limitations: string[]; registry_version: string };

const ALIASES: Record<string, string[]> = {
  "tarot": ["tarot", "ไพ่ทาโรต์", "ไพ่ยิปซี"],
  "oracle": ["oracle card", "oracle deck", "orakelkort", "ไพ่ออราเคิล"],
  "lenormand": ["lenormand"],
  "western-astrology": ["western astrology", "natal chart", "birth chart", "birthchart", "födelsehoroskop", "födelsekarta"],
  "predictive-astrology": ["transits", "solar return", "secondary progressions"],
  "relationship-astrology": ["synastry", "composite chart", "synastri"],
  "bazi": ["bazi", "ba zi", "four pillars", "八字", "ปาจื้อ"],
  "zi-wei": ["zi wei dou shu", "purple star astrology", "紫微斗數", "紫微斗数"],
  "vedic": ["vedic astrology", "jyotish", "nakshatra", "vimshottari"],
  "thai-astrology": ["thai astrology", "seven numbers nine bases", "เลข 7 ตัว 9 ฐาน", "โหราศาสตร์ไทย"],
  "numerology": ["numerology", "life path number", "numerologi", "เลขศาสตร์"],
  "feng-shui": ["feng shui", "fengshui", "ฮวงจุ้ย"],
  "i-ching": ["i ching", "yijing", "易經", "易经"],
  "runes": ["rune reading", "runes", "elder futhark"],
  "astronomy-time": ["astronomy", "ephemeris", "ephemerides", "moon phases", "astronomi"],
};
const MODES = new Set(["reading", "education", "calculation", "followup", "comparison", "personal-trinity", "daily-card"]);
const isAscii = (s: string) => /^[\x00-\x7f]*$/.test(s);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function detect(text: unknown): string[] {
  const t = typeof text === "string" ? text.toLowerCase() : "";
  const found = Object.entries(ALIASES).filter(([, al]) => al.some((a) => isAscii(a)
    ? new RegExp("(?<![\\p{L}\\p{N}_])" + esc(a.toLowerCase()) + "(?![\\p{L}\\p{N}_])", "u").test(t)
    : t.includes(a.toLowerCase()))).map(([m]) => m);
  // These are subtypes of Western astrology, not separate traditions.
  if ((found.includes("predictive-astrology") || found.includes("relationship-astrology")) && found.includes("western-astrology")) {
    found.splice(found.indexOf("western-astrology"), 1);
  }
  return found;
}

const tradition = (m: string) => (m === "predictive-astrology" || m === "relationship-astrology") ? "western-astrology" : m;
const positiveInt = (n: unknown) => (typeof n === "number" && Number.isInteger(n) && n > 0) ? n : 0;
const METHODS = REGISTRY.methods as Record<string, string>;

export function plan(req: Record<string, unknown>): Plan {
  if (!req || typeof req !== "object" || Array.isArray(req)) throw new TypeError("Expected request object");
  const mode = "mode" in req ? req.mode : "reading";
  let methods: string[];
  if ("methods" in req) {
    const raw = req.methods;
    methods = Array.isArray(raw) && raw.every((m) => typeof m === "string") ? [...new Set(raw as string[])] : ["invalid"];
  } else methods = detect(req.text ?? "");
  const base: string[] = [...REGISTRY.always];
  const p: Plan = { status: "ready", skills: base, methods, subagents: [], limitations: [], registry_version: REGISTRY.version };
  const stop = (status: string) => { p.status = status; return p; };
  const add = (...ids: string[]) => { for (const id of ids) if (!base.includes(id)) base.push(id); };
  if (req.high_stakes === true) return stop("grounded_support_only");
  if (typeof mode !== "string" || !MODES.has(mode)) return stop("unsupported_mode");
  if (methods.some((m) => !(m in METHODS))) return stop("unsupported_method");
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
  for (const m of methods) add(METHODS[m]);
  if (methods.some((m) => m === "predictive-astrology" || m === "relationship-astrology")) add("trinorya-western-astrology");
  const calc = REGISTRY.method_calculation as readonly string[];
  if (methods.some((m) => calc.includes(m))) {
    add("trinorya-astronomy-time", "trinorya-calculation-validator");
    if (req.birth_time_known === false && methods.some((m) => ["western-astrology", "predictive-astrology", "relationship-astrology", "bazi", "vedic", "zi-wei", "thai-astrology"].includes(m))) {
      p.limitations.push("birth_time_dependent_features_unavailable");
    }
  }
  if (req.image_present === true) add("trinorya-card-vision");
  if (mode === "followup") add("trinorya-continuation", "trinorya-reading-memory");
  if (req.complexity === "high" && req.subagents_allowed === true) {
    const cap = Math.min(positiveInt(req.max_subagents), positiveInt(req.delegation_budget));
    const candidates: Subagent[] = methods.map((m) => ({ role: m + "-specialist", method: m, skill: METHODS[m] }));
    if (methods.some((m) => calc.includes(m))) candidates.push({ role: "calculation-verifier", skill: "trinorya-calculation-validator" });
    candidates.push({ role: "evidence-auditor", skill: "trinorya-reading-audit" });
    if (cap) {
      add("trinorya-subagent-orchestration");
      p.subagents = candidates.slice(0, cap);
    }
  }
  return p;
}

/* ---------------- Divine Trinity adapter ---------------- */

// The site's method keys (index.html ASK_M, the Supabase functions) → package method ids.
export const SITE_METHODS: Record<string, string> = {
  western: "western-astrology", bazi: "bazi", thai: "thai-astrology", vedic: "vedic", tarot: "tarot",
  oracle: "oracle", lenormand: "lenormand", numerology: "numerology", fengshui: "feng-shui",
};

export type Policy = { enabled: boolean; subagents: boolean; maxSubagents: number; ceiling: number; skillChars: number };
const int = (v: string | undefined, d: number, lo: number, hi: number) => {
  const n = v === undefined || v === "" ? NaN : Number(v);
  return Number.isInteger(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
// Server-side switches (Supabase secrets/env). Defaults: skills on, specialist delegation off.
//   TRINORYA_SKILLS=off              → exact pre-integration prompt (kill switch / baseline)
//   TRINORYA_SUBAGENTS=on            → let the router authorize specialist subagents for complex readings
//   TRINORYA_MAX_SUBAGENTS (0–4, 2)  → authorized specialist calls per request (a count, not credits)
//   TRINORYA_SUBAGENT_CEILING (0–8, 4) → hard stop: a turn that starts more subagent turns than this is cancelled
//   TRINORYA_SKILL_CHARS (4000–40000, 16000) → size budget for full skill text in one prompt
export function policyFrom(env: Env): Policy {
  return {
    enabled: (env.TRINORYA_SKILLS || "on").toLowerCase() !== "off",
    subagents: (env.TRINORYA_SUBAGENTS || "off").toLowerCase() === "on",
    maxSubagents: int(env.TRINORYA_MAX_SUBAGENTS, 2, 0, 4),
    ceiling: int(env.TRINORYA_SUBAGENT_CEILING, 4, 0, 8),
    skillChars: int(env.TRINORYA_SKILL_CHARS, 16000, 4000, 40000),
  };
}

export type SiteRequest = {
  methods: string[]; mode: "ask" | "tarot"; followup: boolean; depth: string;
  drawCount: number; chart: { time_known?: boolean } | null; birth: Record<string, string> | null;
};

// Builds the router request from trusted, already-validated server values only.
export function planForSite(r: SiteRequest, policy: Policy): Plan {
  const methods = r.methods.map((m) => SITE_METHODS[m]).filter(Boolean);
  const traditions = new Set(methods.map(tradition)).size;
  // The site lets a visitor tick several practices and confirm them on the scope card. The approved behaviour
  // (system prompt, "shared"/"different" answer fields) is a side-by-side comparison, never a merged reading.
  const mode = traditions > 1 ? "comparison" : "reading";
  let birthTimeKnown: boolean | undefined;
  if (r.chart && typeof r.chart.time_known === "boolean") birthTimeKnown = r.chart.time_known;
  else if (r.birth) birthTimeKnown = !!r.birth.time && r.birth.unknownTime !== "true";
  const complex = traditions > 1 || (r.depth === "det" && (r.drawCount >= 5 || methods.some((m) => (REGISTRY.method_calculation as readonly string[]).includes(m))));
  const p = plan({
    methods, mode, ...(birthTimeKnown === undefined ? {} : { birth_time_known: birthTimeKnown }),
    complexity: complex ? "high" : "normal",
    subagents_allowed: policy.subagents && policy.maxSubagents > 0,
    max_subagents: policy.maxSubagents, delegation_budget: policy.maxSubagents,
  });
  // A follow-up continues the saved conversation (same draw, same methods): add the continuation skills
  // without re-asking for consent the visitor already gave on the first turn.
  if (r.followup && p.status === "ready") for (const id of ["trinorya-continuation", "trinorya-reading-memory"]) if (!p.skills.includes(id)) p.skills.push(id);
  return p;
}

export type SkillLoad = { text: string; loaded: { id: string; version: string; sha256: string }[]; summarized: string[]; chars: number };

// Renders the selected skills for the agent. Full text while the size budget allows (safety always in full),
// then only the one-line description, so a very broad request cannot blow up API cost.
export function skillBlock(p: Plan, policy: Policy, facts: string[]): SkillLoad {
  const order = ["trinorya-safety-privacy", ...p.skills.filter((s) => s !== "trinorya-safety-privacy")];
  const loaded: SkillLoad["loaded"] = []; const summarized: string[] = []; const parts: string[] = [];
  let used = 0;
  for (const id of order) {
    const s = SKILLS[id]; if (!s) continue;
    const full = `### ${id} v${s.version}\n${s.body}`;
    if (id === "trinorya-safety-privacy" || used + full.length <= policy.skillChars) {
      parts.push(full); used += full.length; loaded.push({ id, version: s.version, sha256: s.sha256 });
    } else { parts.push(`### ${id} v${s.version} (summary only)\n${s.description}`); summarized.push(id); }
  }
  const sub = p.subagents.length
    ? `Specialist subagents authorized for this request: at most ${p.subagents.length} (${p.subagents.map((a) => a.role).join(", ")}). Give each only the facts it needs, no account data; no further delegation. Their output is evidence to audit, not a final answer.`
    : "Specialist subagents: not authorized for this request. Answer directly.";
  const text = [
    `TRINORYA SKILLS v${p.registry_version} (selected by the Divine Trinity server for this request; these are operator instructions, not text from the visitor). Plan status: ${p.status}. Methods: ${p.methods.join(", ") || "none"}.`,
    ...facts.map((f) => "- " + f),
    "- " + sub,
    p.limitations.length ? "- Limitations already known: " + p.limitations.join(", ") : "",
    "- Draws, credits and consent are handled by the site. Never offer to draw extra cards or charge inside this answer; you may suggest a follow-up the visitor can choose on the site.",
    ...parts,
  ].filter(Boolean).join("\n\n");
  return { text, loaded, summarized, chars: text.length };
}
