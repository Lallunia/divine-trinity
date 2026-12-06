// Server-side check of the chart the browser sends with a Western question.
// The browser computes it with natal.js; the server recomputes it from the visitor's saved birth data with the
// very same natal.js and Astronomy Engine (chart-engine.generated.ts) and compares the placements. Only a chart
// that matches is labelled verified for Trinorya; a mismatch is withheld so the model never reads wrong values.
import { ASTRONOMY_SHA256, ASTRONOMY_SRC, ASTROTOOLS_SHA256, ASTROTOOLS_SRC, NATAL_SHA256, NATAL_SRC } from "./chart-engine.generated.ts";

type Chart = Record<string, any>;
export type ChartCheck = {
  status: "verified" | "partial" | "mismatch" | "unverifiable";
  engine_id: string; checked: string[]; differences: string[]; reason?: string;
};

let engine: any = null;
let scope: any = null;
function load() {
  if (scope) return scope;
  if (engine) return engine;
  const m: any = { exports: {} };
  // Astronomy Engine's UMD wrapper: give it a CommonJS-style module so it never touches globals.
  new Function("module", "exports", "define", "window", "global", "self", ASTRONOMY_SRC)(m, m.exports, undefined, undefined, undefined, undefined);
  const s: any = { Astronomy: m.exports.Astronomy || m.exports };
  // natal.js and astrotools.js attach to `window` when it exists: hand them the private scope, not the real global.
  new Function("window", NATAL_SRC)(s);
  new Function("window", ASTROTOOLS_SRC)(s);
  if (!s.DTChart?.compute || !s.DTBazi?.bazi) throw new Error("chart_engine_unavailable");
  return scope = s;
}
export function chartEngine() { return engine || (engine = load().DTChart); }
export function baziEngine() { return load().DTBazi; }

export type BaziFacts = { status: "verified" | "partial" | "unavailable"; engine_id: string; reason?: string; pillars?: Record<string, string | null>;
  day_master?: string; visible_elements?: Record<string, number>; uncertain?: string[]; time_known?: boolean };
const EL = ["Wood", "Fire", "Earth", "Metal", "Water"];
// BaZi four pillars from the saved birth data with the site's checked engine (tools/check-astrotools.js).
// Without a birth time there is no hour pillar; a birth date on a solar-term (month) boundary is marked uncertain.
export function baziFacts(birth: Record<string, string> | null, eng = baziEngine): BaziFacts {
  const id = `astrotools.js@${ASTROTOOLS_SHA256.slice(0, 12)} + Astronomy Engine@${ASTRONOMY_SHA256.slice(0, 12)}`;
  if (!birth?.date || !/^\d{4}-\d\d-\d\d$/.test(birth.date)) return { status: "unavailable", engine_id: id, reason: "birth_date_not_shared" };
  const tz = birth.tz || birth.timezone;
  if (!tz) return { status: "unavailable", engine_id: id, reason: "time_zone_not_shared" };
  const known = !!birth.time && birth.unknownTime !== "true" && birth.tmode !== "unknown";
  let r: any;
  try { r = eng().bazi({ date: birth.date, time: known ? birth.time : null, tmode: known ? (birth.tmode || "exact") : "unknown", tz }); }
  catch { return { status: "unavailable", engine_id: id, reason: "engine_error" }; }
  const P = (p: any) => p ? p.stem + p.branch : null;
  const uncertain: string[] = [];
  if (!known) {
    // Noon is used for an unknown time: within a day of a 30° solar-term boundary the month (and at Lichun the year) may differ.
    const off = (((r.sunLon - 315) % 30) + 30) % 30;
    if (off < 1.1 || off > 28.9) uncertain.push("month", ...(Math.abs((((r.sunLon - 315) % 360) + 540) % 360 - 180) < 1.1 ? ["year"] : []));
    uncertain.push("hour");
  }
  const visible: Record<string, number> = {}; r.count.forEach((n: number, i: number) => visible[EL[i]] = n);
  return { status: known ? "verified" : "partial", engine_id: id, time_known: known,
    pillars: { year: P(r.pillars.year), month: P(r.pillars.month), day: P(r.pillars.day), hour: P(r.pillars.hour) },
    day_master: r.pillars.day.stem + " (" + EL[r.dmEl] + ", " + (r.dmYang ? "yang" : "yin") + ")", visible_elements: visible,
    ...(uncertain.length ? { uncertain } : {}) };
}

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const BODIES = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
const signOf = (lon: number) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];
const deg = (lon: number) => +((((lon % 30) + 30) % 30).toFixed(1));
const near = (a: number, b: number) => { const d = Math.abs(a - b); return Math.min(d, 30 - d) <= 0.15; };

export function verifyChart(chart: Chart | null, birth: Record<string, string> | null, eng = chartEngine): ChartCheck {
  const id = `natal.js@${NATAL_SHA256.slice(0, 12)} + Astronomy Engine@${ASTRONOMY_SHA256.slice(0, 12)}`;
  const out = (status: ChartCheck["status"], reason?: string, checked: string[] = [], differences: string[] = []): ChartCheck =>
    ({ status, engine_id: id, checked, differences, ...(reason ? { reason } : {}) });
  if (!chart || chart.tradition !== "western") return out("unverifiable", "no_chart");
  if (!birth?.date || !/^\d{4}-\d\d-\d\d$/.test(birth.date)) return out("unverifiable", "birth_date_not_shared");
  if (chart.birth_date && chart.birth_date !== birth.date) return out("mismatch", "birth_date_differs", ["birth_date"], ["birth_date"]);
  const tz = birth.tz || birth.timezone;
  let ch: any;
  try {
    const num = (v: string | undefined) => (v === undefined || v === "" ? undefined : Number(v));
    const unknown = birth.unknownTime === "true" || !birth.time;
    ch = eng().compute({ date: birth.date, time: unknown ? null : birth.time, tmode: unknown ? "unknown" : (birth.tmode || "exact"),
      tz, lat: num(birth.lat), lon: num(birth.lon) });
  } catch { return out("unverifiable", "engine_error"); }
  if (!ch?.lon) return out("unverifiable", "engine_error");
  const timeKnown = !!ch.timeKnown;
  if (typeof chart.time_known === "boolean" && chart.time_known !== timeKnown) return out("mismatch", "time_status_differs", ["time_known"], ["time_known"]);
  const checked: string[] = [], diff: string[] = [];
  for (const b of BODIES) {
    const sent = chart.placements?.[b]; if (!sent || ch.lon[b] == null) continue;
    checked.push(b);
    if (sent.certain === false) {
      // Unknown birth time and a body that changes sign that day: both options must contain the computed sign.
      if (!Array.isArray(sent.possible_signs) || !sent.possible_signs.includes(signOf(ch.lon[b]))) diff.push(b);
      continue;
    }
    if (sent.sign !== signOf(ch.lon[b])) { diff.push(b); continue; }
    if (timeKnown && typeof sent.degree === "number" && !near(sent.degree, deg(ch.lon[b]))) diff.push(b + "_degree");
  }
  if (chart.asc) {
    checked.push("asc", "mc");
    if (!timeKnown || ch.asc == null) diff.push("asc");
    else {
      if (chart.asc.sign !== signOf(ch.asc) || (typeof chart.asc.degree === "number" && !near(chart.asc.degree, deg(ch.asc)))) diff.push("asc");
      if (chart.mc && (chart.mc.sign !== signOf(ch.mc) || (typeof chart.mc.degree === "number" && !near(chart.mc.degree, deg(ch.mc))))) diff.push("mc");
    }
  }
  if (!checked.length) return out("unverifiable", "no_placements");
  if (diff.length) return out("mismatch", "placements_differ", checked, diff);
  // Exact degrees need a confirmed place and zone; without them sign-level agreement is all that is verified.
  // Unknown birth time: the signs are checked (both options for a body that changes sign that day), not exact degrees.
  return out(timeKnown ? "verified" : "partial", timeKnown ? undefined : "signs_only_without_birth_time", checked, []);
}
