/* Cross-check natal.js against the Swiss Ephemeris (Moshier mode, no data files).
   Developer tool only, not served to visitors:  npm i --no-save sweph && node tools/check-natal.js */
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../vendor/astronomy.browser.min.js"), "utf8");
const m = {exports:{}}; new Function("module", "exports", src)(m, m.exports); global.Astronomy = m.exports.Astronomy || m.exports;
require("../natal.js"); const C = global.DTChart;
const sw = require("sweph"); const {constants:K} = sw;
const IDS = {sun:K.SE_SUN, moon:K.SE_MOON, mercury:K.SE_MERCURY, venus:K.SE_VENUS, mars:K.SE_MARS, jupiter:K.SE_JUPITER, saturn:K.SE_SATURN, uranus:K.SE_URANUS, neptune:K.SE_NEPTUNE, pluto:K.SE_PLUTO, node:K.SE_MEAN_NODE};
const CASES = [
  {n:"Stockholm 1990", date:"1990-07-21", time:"08:15", lat:59.329, lon:18.069, tz:"Europe/Stockholm"},
  {n:"Bangkok 1985", date:"1985-02-03", time:"23:40", lat:13.754, lon:100.501, tz:"Asia/Bangkok"},
  {n:"New York 1969", date:"1969-11-30", time:"04:05", lat:40.713, lon:-74.006, tz:"America/New_York"},
  {n:"Sydney 2001", date:"2001-10-12", time:"15:30", lat:-33.868, lon:151.207, tz:"Australia/Sydney"},
  {n:"London 1948", date:"1948-11-14", time:"21:14", lat:51.507, lon:-0.128, tz:"Europe/London"},
  {n:"Tromsø 1995", date:"1995-01-10", time:"10:00", lat:69.649, lon:18.955, tz:"Europe/Oslo"},
  {n:"Beijing 1976", date:"1976-09-09", time:"00:10", lat:39.904, lon:116.407, tz:"Asia/Shanghai"},
  {n:"Göteborg 2010 DST edge", date:"2010-03-28", time:"03:30", lat:57.707, lon:11.967, tz:"Europe/Stockholm"}];
let worst = {p:0, h:0};
for(const c of CASES){
  const ch = C.compute(Object.assign({tmode:"exact"}, c)); const u = ch.utc;
  const jd = sw.utc_to_jd(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds(), K.SE_GREG_CAL).data[1];
  const diffs = Object.entries(IDS).map(([k, id]) => { const r = sw.calc_ut(jd, id, K.SEFLG_MOSEPH | K.SEFLG_SPEED).data[0]; const d = Math.abs(((ch.lon[k] - r + 540) % 360) - 180) * 3600; worst.p = Math.max(worst.p, d); return k + " " + d.toFixed(0) + '"'; });
  const sys = ch.houseSystem === "Placidus" ? "P" : "O";
  const hs = sw.houses_ex2(jd, 0, c.lat, c.lon, sys); const cusps = hs.data.houses;
  const hd = ch.cusps.map((x, i) => Math.abs(((x - cusps[i] + 540) % 360) - 180) * 3600); worst.h = Math.max(worst.h, ...hd);
  const ad = Math.abs(((ch.asc - hs.data.points[0] + 540) % 360) - 180) * 3600, md = Math.abs(((ch.mc - hs.data.points[1] + 540) % 360) - 180) * 3600;
  console.log(`${c.n.padEnd(24)} UTC ${u.toISOString().slice(0,16)}  ${ch.houseSystem}  ASC ${ad.toFixed(0)}"  MC ${md.toFixed(0)}"  worst cusp ${Math.max(...hd).toFixed(0)}"\n   ${diffs.join("  ")}`);
}
console.log(`\nLargest planet difference ${worst.p.toFixed(0)}", largest house cusp difference ${worst.h.toFixed(0)}" (60" = 1 arc minute).`);
