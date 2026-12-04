/* Divine Trinity · calculation engines for the astro tools (runs in the browser, nothing is sent anywhere)
   - DTSyn:  synastry (two birth charts compared: cross aspects, theme scores, composite midpoints)
   - DTAcg:  astrocartography (where each planet was rising, setting, culminating or at the lowest point at birth)
   - DTBazi: Chinese Four Pillars (BaZi) with solar-term months, hidden stems, Ten Gods, luck pillars, and
             Chinese zodiac relations (six harmonies, three harmonies, clashes, harms)
   Uses natal.js (DTChart) and Astronomy Engine. Checked in tools/check-astrotools.js. */
(function(root){
"use strict";
const A = () => root.Astronomy;
const norm = x => ((x % 360) + 360) % 360;
const sep = (a, b) => { const d = Math.abs(norm(a - b)); return d > 180 ? 360 - d : d; };
const D2R = Math.PI / 180, R2D = 180 / Math.PI;

/* =============================== SYNASTRY =============================== */
const SYN_BODIES = ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto","node","asc","mc"];
const SYN_ASP = [[0,"conjunction"],[60,"sextile"],[90,"square"],[120,"trine"],[180,"opposition"]];
const PERSONAL = {sun:1, moon:1, mercury:1, venus:1, mars:1, asc:1};
const W = {sun:5, moon:5, venus:4.5, mars:4, asc:4, mercury:3, jupiter:2.5, saturn:3, mc:2, node:2, uranus:1.5, neptune:1.5, pluto:1.5};
function synOrb(p, q, ang){
  const lum = (p === "sun" || p === "moon" || q === "sun" || q === "moon") ? 1 : 0;
  const per = PERSONAL[p] && PERSONAL[q];
  let o = ang === 60 ? 4 : 6; if(lum) o += 1.5; else if(per) o += .5;
  if(!PERSONAL[p] && !PERSONAL[q]) o -= 2; // outer planet to outer planet: generational, keep tight
  return o;
}
/* themes: which planet pairs speak to which part of a relationship */
const THEMES = {
  attraction:[["venus","mars"],["mars","venus"],["sun","venus"],["venus","sun"],["venus","asc"],["asc","venus"],["mars","asc"],["asc","mars"],["venus","pluto"],["pluto","venus"],["mars","pluto"],["pluto","mars"],["venus","venus"]],
  emotion:[["moon","moon"],["sun","moon"],["moon","sun"],["moon","venus"],["venus","moon"],["moon","asc"],["asc","moon"],["moon","neptune"],["neptune","moon"],["moon","jupiter"],["jupiter","moon"]],
  communication:[["mercury","mercury"],["mercury","sun"],["sun","mercury"],["mercury","moon"],["moon","mercury"],["mercury","asc"],["asc","mercury"],["mercury","jupiter"],["jupiter","mercury"],["mercury","uranus"],["uranus","mercury"]],
  commitment:[["saturn","sun"],["sun","saturn"],["saturn","moon"],["moon","saturn"],["saturn","venus"],["venus","saturn"],["sun","sun"],["node","sun"],["sun","node"],["node","moon"],["moon","node"],["node","venus"],["venus","node"],["saturn","asc"],["asc","saturn"]],
  growth:[["jupiter","sun"],["sun","jupiter"],["jupiter","venus"],["venus","jupiter"],["jupiter","asc"],["asc","jupiter"],["uranus","sun"],["sun","uranus"],["uranus","venus"],["venus","uranus"],["pluto","sun"],["sun","pluto"],["neptune","sun"],["sun","neptune"],["neptune","venus"],["venus","neptune"],["mc","sun"],["sun","mc"]]
};
const BENEFIC = {venus:1, jupiter:1};
const HARSH = {saturn:1, mars:1, pluto:1, uranus:1};
/* tone of one cross aspect: + flowing, − friction. Conjunctions take the colour of the planets involved. */
function tone(p, q, ang){
  if(ang === 120 || ang === 60) return 1;
  if(ang === 90 || ang === 180) return -1;
  if(BENEFIC[p] || BENEFIC[q]) return HARSH[p] || HARSH[q] ? .3 : 1;
  if(HARSH[p] && HARSH[q]) return -.6;
  if(p === "neptune" || q === "neptune") return .2;
  return HARSH[p] || HARSH[q] ? -.1 : .7;
}
function bodiesOf(ch){ const o = {}; SYN_BODIES.forEach(k => { if(k === "asc" || k === "mc"){ if(ch[k] != null) o[k] = ch[k]; } else if(ch.lon[k] != null) o[k] = ch.lon[k]; }); return o; }
function synastry(a, b){
  const A1 = bodiesOf(a), B1 = bodiesOf(b), list = [];
  Object.keys(A1).forEach(p => Object.keys(B1).forEach(q => {
    if((p === "mc" || p === "node") && (q === "mc" || q === "node")) return;
    const d = sep(A1[p], B1[q]);
    for(const [ang, name] of SYN_ASP){ const orb = Math.abs(d - ang), max = synOrb(p, q, ang);
      if(orb <= max){ const t = tone(p, q, ang), strength = (W[p] + W[q]) * (1 - orb / (max + 1));
        list.push({a:p, b:q, ang, name, orb, max, tone:t, strength}); break; } }
  }));
  list.sort((x, y) => y.strength - x.strength);
  const scores = {};
  Object.keys(THEMES).forEach(th => { let pos = 0, neg = 0, n = 0;
    list.forEach(x => { if(THEMES[th].some(([p, q]) => p === x.a && q === x.b)){ n++; const s = x.strength * x.tone; if(s >= 0) pos += s; else neg -= s; } });
    // 50 = neutral; flowing contacts lift it, friction lowers it, many contacts make it more pronounced either way
    const harmony = Math.max(5, Math.min(97, Math.round(50 + pos * 2.2 - neg * 1.6)));
    const intensity = Math.max(0, Math.min(100, Math.round((pos + neg) * 2.4)));
    scores[th] = {harmony, intensity, n}; });
  const all = Object.values(scores);
  const overall = Math.round(all.reduce((s, x) => s + x.harmony * (0.6 + Math.min(1, x.intensity / 60)), 0) / all.reduce((s, x) => s + 0.6 + Math.min(1, x.intensity / 60), 0));
  return {aspects:list, scores, overall, composite:composite(A1, B1), elements:[elemBalance(a), elemBalance(b)]};
}
function midpoint(x, y){ const d = norm(y - x); return d > 180 ? norm(x + (d - 360) / 2) : norm(x + d / 2); }
function composite(A1, B1){ const o = {}; Object.keys(A1).forEach(k => { if(B1[k] != null) o[k] = midpoint(A1[k], B1[k]); }); return o; }
function elemBalance(ch){ const e = {fire:0, earth:0, air:0, water:0}, EL = ["fire","earth","air","water"];
  ["sun","moon","mercury","venus","mars","jupiter","saturn"].forEach(k => { e[EL[Math.floor(norm(ch.lon[k]) / 30) % 4]] += (k === "sun" || k === "moon") ? 2 : 1; });
  if(ch.asc != null) e[EL[Math.floor(ch.asc / 30) % 4]] += 2; return e; }

/* =========================== ASTROCARTOGRAPHY =========================== */
/* Apparent equatorial coordinates of date (geocentric), Greenwich apparent sidereal time.
   MC line: the planet culminates (local sidereal time = its right ascension) → a meridian of longitude.
   ASC/DSC lines: the planet is on the horizon: cos H = −tan φ · tan δ, solved for each latitude. */
const ACG_BODIES = ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto"];
const AEN = {sun:"Sun", moon:"Moon", mercury:"Mercury", venus:"Venus", mars:"Mars", jupiter:"Jupiter", saturn:"Saturn", uranus:"Uranus", neptune:"Neptune", pluto:"Pluto"};
function equatorial(body, date){
  const a = A(), t = a.MakeTime(date);
  const v = a.GeoVector(AEN[body], t, true);
  const r = a.RotateVector(a.Rotation_EQJ_EQD(t), v);
  const eq = a.EquatorFromVector(r);
  return {ra:eq.ra * 15, dec:eq.dec};
}
const lon180 = x => { x = norm(x); return x > 180 ? x - 360 : x; };
function acgLines(utc, step){
  const a = A(); step = step || 1;
  const gst = a.SiderealTime(utc) * 15;
  const out = {};
  ACG_BODIES.forEach(b => {
    const {ra, dec} = equatorial(b, utc);
    const mc = lon180(ra - gst), ic = lon180(mc + 180);
    const asc = [], dsc = [];
    const td = Math.tan(dec * D2R);
    for(let lat = -80; lat <= 80; lat += step){
      const x = -Math.tan(lat * D2R) * td; if(Math.abs(x) > 1){ asc.push(null); dsc.push(null); continue; }
      const H = Math.acos(x) * R2D; // hour angle at setting (west); rising = −H
      asc.push([lon180(ra + H - gst - 2 * H), lat]); // rising: LST = RA − H → lon = RA − H − GST
      dsc.push([lon180(ra + H - gst), lat]);
    }
    out[b] = {ra, dec, mc, ic, asc, dsc};
  });
  return {gst, lines:out};
}
/* great-circle distance in km */
function km(lat1, lon1, lat2, lon2){ const p1 = lat1 * D2R, p2 = lat2 * D2R, dp = p2 - p1, dl = (lon2 - lon1) * D2R;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
/* lines passing within maxKm of a place: [{body, angle:"mc"|"ic"|"asc"|"dsc", km}] */
function acgNear(res, lat, lon, maxKm){
  const hits = [];
  Object.keys(res.lines).forEach(b => { const L = res.lines[b];
    [["mc", L.mc], ["ic", L.ic]].forEach(([k, l]) => { const d = km(lat, lon, lat, l); if(d <= maxKm) hits.push({body:b, angle:k, km:d}); });
    [["asc", L.asc], ["dsc", L.dsc]].forEach(([k, pts]) => { let best = Infinity;
      for(let i = 0; i < pts.length - 1; i++){ const p = pts[i], q = pts[i + 1]; if(!p || !q) continue; if(Math.abs(p[0] - q[0]) > 90) continue;
        for(let s = 0; s <= 4; s++){ const f = s / 4; const d = km(lat, lon, p[1] + (q[1] - p[1]) * f, p[0] + (q[0] - p[0]) * f); if(d < best) best = d; } }
      if(best <= maxKm) hits.push({body:b, angle:k, km:best}); }); });
  return hits.sort((x, y) => x.km - y.km);
}

/* ================================ BAZI ================================= */
const STEMS = "甲乙丙丁戊己庚辛壬癸", BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const STEM_PY = ["Jia","Yi","Bing","Ding","Wu","Ji","Geng","Xin","Ren","Gui"];
const BR_PY = ["Zi","Chou","Yin","Mao","Chen","Si","Wu","Wei","Shen","You","Xu","Hai"];
const ELEMENTS = ["wood","fire","earth","metal","water"];
const STEM_EL = [0,0,1,1,2,2,3,3,4,4];
const BR_EL = [4,2,0,0,2,1,1,2,3,3,2,4];
const ANIMALS = ["rat","ox","tiger","rabbit","dragon","snake","horse","goat","monkey","rooster","dog","pig"];
const HIDDEN = [[9],[5,9,7],[0,2,4],[1],[4,1,9],[2,6,4],[3,5],[5,3,1],[6,8,4],[7],[4,7,3],[8,0]];
const TEN = ["bijian","jiecai","shishen","shangguan","piancai","zhengcai","qisha","zhengguan","pianyin","zhengyin"];
const TEN_ZH = ["比肩","劫财","食神","伤官","偏财","正财","七杀","正官","偏印","正印"];
/* relation of stem s to the Day Master dm */
function tenGod(dm, s){
  const e0 = STEM_EL[dm], e1 = STEM_EL[s], same = (dm % 2) === (s % 2);
  const rel = (e1 - e0 + 5) % 5; // 0 same, 1 I produce, 2 I control, 3 controls me, 4 produces me
  return [[0,1],[2,3],[4,5],[6,7],[8,9]][rel === 0 ? 0 : rel === 1 ? 1 : rel === 2 ? 2 : rel === 3 ? 3 : 4][same ? 0 : 1];
}
const jdn = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
const pillar = (s, b) => ({s, b, stem:STEMS[s], branch:BRANCHES[b], idx:sexIdx(s, b)});
function sexIdx(s, b){ for(let i = 0; i < 60; i++) if(i % 10 === s && i % 12 === b) return i; return -1; }
const fromIdx = i => pillar(((i % 60) + 60) % 60 % 10, ((i % 60) + 60) % 60 % 12);
function sunLon(date){ return norm(A().SunPosition(date).elon); }
/* jie (sectional) solar terms start each Chinese month: Sun at 315° (Lichun), 345°, 15°, … */
function jieAround(date){
  const a = A(), lon = sunLon(date);
  const k = Math.floor(norm(lon - 315) / 30); // months since Lichun (0 = Yin month)
  const prevLon = norm(315 + 30 * k), nextLon = norm(prevLon + 30);
  const prev = a.SearchSunLongitude(prevLon, new Date(date.getTime() - 40 * 864e5), 45);
  const next = a.SearchSunLongitude(nextLon, date, 45);
  return {k, prev:prev && prev.date, next:next && next.date};
}
/* birth: {date, time, tmode, lat, lon, tz}; opts: {solar:true → true solar time, sex:"m"|"f"} */
function bazi(birth, opts){
  opts = opts || {};
  const C = root.DTChart; const timeKnown = birth.tmode !== "unknown" && !!birth.time;
  const utc = C.localToUtc(birth.date, timeKnown ? birth.time : "12:00", birth.tz || null);
  const lon = sunLon(utc);
  // the local clock reading used for the day and hour pillars
  let [y, m, d] = birth.date.split("-").map(Number); let [hh, mi] = (timeKnown ? birth.time : "12:00").split(":").map(Number);
  let solarShift = null;
  if(opts.solar && timeKnown && isFinite(birth.lon) && birth.lon !== null){
    const ha = A().HourAngle("Sun", utc, new (A().Observer)(+birth.lat || 0, +birth.lon, 0)); // hours, 0 at local noon
    const solarMin = ((ha + 12) % 24) * 60, clockMin = hh * 60 + mi;
    let diff = solarMin - clockMin; if(diff > 720) diff -= 1440; if(diff < -720) diff += 1440;
    solarShift = Math.round(diff);
    const t = new Date(Date.UTC(y, m - 1, d, hh, mi) + diff * 60000);
    y = t.getUTCFullYear(); m = t.getUTCMonth() + 1; d = t.getUTCDate(); hh = t.getUTCHours(); mi = t.getUTCMinutes();
  }
  // year: changes at Lichun (Sun 315°)
  let Y = +birth.date.slice(0, 4); const gm = +birth.date.slice(5, 7);
  if(gm <= 2 && lon >= 270 && lon < 315) Y -= 1; else if(gm >= 11 && lon >= 315) {} // Lichun is always in early February
  const year = pillar(((Y - 4) % 10 + 10) % 10, ((Y - 4) % 12 + 12) % 12);
  // month: one per 30° of solar longitude from Lichun
  const mk = Math.floor(norm(lon - 315) / 30);
  const month = pillar(((year.s % 5) * 2 + 2 + mk) % 10, (2 + mk) % 12);
  // day: day changes at 23:00 (start of the Zi hour)
  let J = jdn(y, m, d); if(timeKnown && hh >= 23) J += 1;
  const day = fromIdx(J - 11);
  let hour = null;
  if(timeKnown){ const hb = Math.floor((hh + 1) / 2) % 12; hour = pillar(((day.s % 5) * 2 + hb) % 10, hb); }
  const pillars = {hour, day, month, year};
  const dm = day.s;
  // element count: visible stems and branch main elements (1 each), hidden stems weighted
  const count = [0,0,0,0,0], deep = [0,0,0,0,0];
  Object.values(pillars).forEach(p => { if(!p) return; count[STEM_EL[p.s]]++; count[BR_EL[p.b]]++;
    deep[STEM_EL[p.s]] += 1; HIDDEN[p.b].forEach((h, i) => deep[STEM_EL[h]] += [1, .5, .3][i]); });
  const gods = {}; Object.keys(pillars).forEach(k => { const p = pillars[k]; if(!p) return;
    gods[k] = {stem:k === "day" ? null : tenGod(dm, p.s), hidden:HIDDEN[p.b].map(h => ({s:h, god:tenGod(dm, h)}))}; });
  // luck pillars: forward for yang-year men and yin-year women; start age = days to the jie term ÷ 3
  let luck = null;
  if(opts.sex === "m" || opts.sex === "f"){
    const fwd = (year.s % 2 === 0) === (opts.sex === "m");
    const j = jieAround(utc); const days = fwd ? (j.next - utc) / 864e5 : (utc - j.prev) / 864e5;
    const start = days / 3; // years
    luck = {fwd, startAge:start, list:[]};
    for(let i = 1; i <= 8; i++){ const p = fromIdx(month.idx + (fwd ? i : -i)); luck.list.push(Object.assign(p, {age:start + (i - 1) * 10, god:tenGod(dm, p.s)})); }
  }
  return {pillars, dm, dmEl:STEM_EL[dm], dmYang:dm % 2 === 0, count, deep, gods, luck, timeKnown, solarShift, sunLon:lon, animal:year.b, utc};
}
/* pillar of a Gregorian year (for the current-year reading); Lichun boundary ignored on purpose */
const yearPillar = Y => pillar(((Y - 4) % 10 + 10) % 10, ((Y - 4) % 12 + 12) % 12);
/* animal of a birth date with the Lichun boundary */
function animalOf(dateStr){ const C = root.DTChart; const utc = C.localToUtc(dateStr, "12:00", "Asia/Shanghai");
  const lon = sunLon(utc); let Y = +dateStr.slice(0, 4); const gm = +dateStr.slice(5, 7); if(gm <= 2 && lon >= 270 && lon < 315) Y -= 1;
  const p = yearPillar(Y); return {year:Y, b:p.b, s:p.s, el:STEM_EL[p.s], yang:p.s % 2 === 0}; }
/* relation between two earthly branches */
const LIUHE = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
const SANHE = [[8,0,4],[11,3,7],[2,6,10],[5,9,1]];
const HAI = [[0,7],[1,6],[2,5],[3,4],[8,11],[9,10]];
const XING = [[2,5],[5,8],[2,8],[1,10],[10,7],[1,7],[0,3]];
const has = (L, a, b) => L.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
function branchRelation(a, b){
  if(a === b) return {k:"same", score:65};
  if(has(LIUHE, a, b)) return {k:"liuhe", score:92};
  if(SANHE.some(g => g.includes(a) && g.includes(b))) return {k:"sanhe", score:86};
  if((a + 6) % 12 === b) return {k:"chong", score:32};
  if(has(HAI, a, b)) return {k:"hai", score:42};
  if(has(XING, a, b)) return {k:"xing", score:46};
  return {k:"neutral", score:62};
}
/* five-element relation between two elements (a → b) */
function elemRelation(a, b){ const r = (b - a + 5) % 5; return ["same","produces","controls","controlled","produced"][r]; }

root.DTSyn = {synastry, THEMES, SYN_BODIES, midpoint};
root.DTAcg = {lines:acgLines, near:acgNear, km, BODIES:ACG_BODIES, equatorial};
root.DTBazi = {bazi, yearPillar, animalOf, branchRelation, elemRelation, tenGod, STEMS, BRANCHES, STEM_PY, BR_PY, ELEMENTS, STEM_EL, BR_EL, ANIMALS, HIDDEN, TEN, TEN_ZH, jdn, fromIdx, jieAround};
})(typeof window !== "undefined" ? window : globalThis);
