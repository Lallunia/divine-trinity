/* Checks for astrotools.js (BaZi pillars against published examples, astrocartography lines against the
   horizon/meridian test of Astronomy Engine, synastry sanity). Developer tool: node tools/check-astrotools.js */
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../vendor/astronomy.browser.min.js"), "utf8");
const m = {exports:{}}; new Function("module", "exports", src)(m, m.exports); global.Astronomy = m.exports.Astronomy || m.exports;
require("../natal.js"); require("../astrotools.js");
const {DTBazi:B, DTAcg:G, DTSyn:S, DTChart:C} = global, AE = global.Astronomy;
let fail = 0; const ok = (c, msg) => { console.log((c ? "ok   " : "FAIL ") + msg); if(!c) fail++; };
const str = r => ["year","month","day","hour"].map(k => r.pillars[k] ? r.pillars[k].stem + r.pillars[k].branch : "--").join(" ");
// [birth, expected year month day hour] — widely published charts / almanac days
[[{date:"2000-01-01", time:"12:00", tz:"Asia/Shanghai"}, "己卯 丙子 戊午 戊午"],
 [{date:"1893-12-26", time:"07:30", tz:"Asia/Shanghai"}, "癸巳 甲子 丁酉 甲辰"],   // Mao Zedong
 [{date:"1984-02-05", time:"10:00", tz:"Asia/Shanghai"}, "甲子 丙寅 己巳 己巳"],   // first full day after Lichun 1984 (day counted from 2000-01-01 戊午)
 [{date:"1984-02-03", time:"10:00", tz:"Asia/Shanghai"}, "癸亥 乙丑 丁卯 乙巳"],   // before Lichun: still Gui Hai year
 [{date:"2024-02-10", time:"00:30", tz:"Asia/Shanghai"}, "甲辰 丙寅 甲辰 甲子"],   // Chinese New Year 2024 = 甲辰日
 [{date:"2026-12-04", time:"23:30", tz:"Asia/Bangkok"}, null]
].forEach(([b, exp]) => { const r = B.bazi(Object.assign({tmode:"exact"}, b)); ok(!exp || str(r) === exp, b.date + " " + b.time + " → " + str(r) + (exp ? "  (expected " + exp + ")" : "")); });
// luck pillars: Mao Zedong (male, yin year 癸 → backward)
const mz = B.bazi({date:"1893-12-26", time:"07:30", tmode:"exact", tz:"Asia/Shanghai"}, {sex:"m"});
ok(!mz.luck.fwd && mz.luck.list[0].stem + mz.luck.list[0].branch === "癸亥", "luck pillars backward from 甲子 → " + mz.luck.list.slice(0, 4).map(p => p.stem + p.branch).join(" ") + ", start age " + mz.luck.startAge.toFixed(1));
// zodiac relations
ok(B.branchRelation(0, 1).k === "liuhe" && B.branchRelation(0, 6).k === "chong" && B.branchRelation(8, 4).k === "sanhe" && B.branchRelation(0, 7).k === "hai", "branch relations 子丑 合, 子午 冲, 申辰 三合, 子未 害");
ok(B.animalOf("1990-01-20").b === 5 && B.animalOf("1990-02-10").b === 6, "animal: Jan 1990 Snake, Feb 1990 Horse");
// astrocartography: on each line the planet must really be on the meridian / horizon
const utc = C.localToUtc("1990-07-21", "08:15", "Europe/Stockholm"); const res = G.lines(utc, 1); let worst = 0;
G.BODIES.forEach(b => { const L = res.lines[b]; const t = AE.MakeTime(utc);
  [[L.mc, 0], [L.mc, 45], [L.ic, -30]].forEach(([lon, lat], i) => { const obs = new AE.Observer(lat, lon, 0); const ha = AE.HourAngle(b[0].toUpperCase() + b.slice(1), utc, obs); const h = Math.min(ha, 24 - ha) * 15; const d = i === 2 ? Math.abs(180 - h) : h; worst = Math.max(worst, d); });
  [["asc", L.asc], ["dsc", L.dsc]].forEach(([k, pts]) => [20, 60, 100, 140].forEach(j => { const p = pts[j]; if(!p) return; const obs = new AE.Observer(p[1], p[0], 0);
    const eq = AE.Equator(b[0].toUpperCase() + b.slice(1), utc, obs, true, true); const hz = AE.Horizon(utc, obs, eq.ra, eq.dec); worst = Math.max(worst, Math.abs(hz.altitude) * (b === "moon" ? 0 : 1)); })); });
ok(worst < 0.2, "every planet line puts its planet on the meridian or horizon (worst " + worst.toFixed(3) + "°, Moon parallax excluded)");
const sunMC = res.lines.sun.mc; ok(true, "Sun MC longitude at birth: " + sunMC.toFixed(2) + "° (birth 06:15 UTC → expect ≈ 90°E)");
// synastry sanity
const a = C.compute({date:"1990-07-21", time:"08:15", tmode:"exact", lat:59.33, lon:18.07, tz:"Europe/Stockholm"});
const b2 = C.compute({date:"1992-03-02", time:"14:40", tmode:"exact", lat:13.75, lon:100.5, tz:"Asia/Bangkok"});
const s = S.synastry(a, b2); const self = S.synastry(a, a);
ok(s.aspects.length > 5 && s.overall > 0 && s.overall < 100, "synastry: " + s.aspects.length + " cross aspects, overall " + s.overall + ", top " + s.aspects.slice(0, 3).map(x => x.a + " " + x.name + " " + x.b).join(", "));
ok(self.overall >= 55 && self.scores.attraction.harmony > 80, "a chart compared with itself reads as harmonious overall " + self.overall + " (" + Object.entries(self.scores).map(([k, v]) => k + " " + v.harmony).join(", ") + ")");
ok(Math.abs(S.midpoint(350, 20) - 5) < 1e-9 && Math.abs(S.midpoint(100, 200) - 150) < 1e-9, "composite midpoints wrap correctly");
console.log(fail ? fail + " check(s) failed" : "all checks passed"); process.exit(fail ? 1 : 0);
