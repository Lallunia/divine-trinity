/* Checks for astromore.js (lunar calendar, Zi Wei, Qi Men, Tibetan, Maya) against published dates, rules and
   worked examples. Developer tool: node tools/check-astromore.js
   Reference rules were compared by hand with the source of iztro (Zi Wei, MIT) and qimen-dunjia (Qi Men, MIT). */
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../vendor/astronomy.browser.min.js"), "utf8");
const m = {exports:{}}; new Function("module", "exports", src)(m, m.exports); global.Astronomy = m.exports.Astronomy || m.exports;
require("../natal.js"); require("../astrotools.js"); require("../astromore.js");
const {DTLunar:L, DTZiwei:Z, DTQimen:Q, DTTibet:T, DTMaya:M, DTBazi:B} = global;
let fail = 0; const ok = (c, msg) => { console.log((c ? "ok   " : "FAIL ") + msg); if(!c) fail++; };
const BR = B.BRANCHES, ST = B.STEMS;

// --- lunar calendar: Chinese New Year dates and leap months (Hong Kong Observatory / Purple Mountain tables)
const CNY = {1900:"1900-01-31", 1949:"1949-01-29", 1966:"1966-01-21", 1985:"1985-02-20", 1990:"1990-01-27", 2000:"2000-02-05", 2006:"2006-01-29",
  2012:"2012-01-23", 2017:"2017-01-28", 2020:"2020-01-25", 2023:"2023-01-22", 2024:"2024-02-10", 2025:"2025-01-29", 2026:"2026-02-17", 2027:"2027-02-06", 2030:"2030-02-03", 2033:"2033-01-31", 2050:"2050-01-23"};
let bad = Object.keys(CNY).filter(y => L.newYear(+y) !== CNY[y]); ok(!bad.length, "Chinese New Year 1900–2050 (" + Object.keys(CNY).length + " years)" + (bad.length ? " wrong: " + bad.map(y => y + "→" + L.newYear(+y)).join(", ") : ""));
const LEAP = {2001:4, 2004:2, 2006:7, 2009:5, 2012:4, 2014:9, 2017:6, 2020:4, 2023:2, 2025:6, 2028:5, 1984:10, 1987:6, 1990:5, 1993:3, 1995:8, 1998:5};
const leapOf = Y => { const lp = [Y, Y + 1].flatMap(y => L.yearStruct(y).filter(x => x.leap).map(x => ({y, m:x.month, d:x.start}))).filter(x => new Date(x.d * 864e5).getUTCFullYear() === Y); return lp.length ? lp[0].m : 0; };
bad = Object.keys(LEAP).filter(y => leapOf(+y) !== LEAP[y]); ok(!bad.length, "leap months (" + Object.keys(LEAP).length + " years)" + (bad.length ? " wrong: " + bad.join(",") : ""));
const l33 = L.toLunar("2033-12-23"); ok(l33.month === 11 && l33.leap, "2033 problem: 2033-12-23 is in leap 11th month");
const l86 = L.toLunar("1986-05-29"); ok(l86.month === 4 && l86.day === 21 && !l86.leap, "1986-05-29 → 4th month day 21");
const l00 = L.toLunar("2000-08-16"); ok(l00.month === 7 && l00.day === 17 && ST[l00.stem] + BR[l00.branch] === "庚辰", "2000-08-16 → 庚辰 year, 7th month day 17");

// --- Zi Wei: worked examples of the 紫微 placement rule (六五四三二，酉午亥辰丑)
const zwAt = (day, bureau) => { const q = Math.ceil(day / bureau), r = q * bureau - day; return ((2 + q - 1 + (r % 2 ? -r : r)) % 12 + 12) % 12; };
ok(zwAt(27, 3) === 10 && zwAt(13, 6) === 11 && zwAt(6, 5) === 7 && zwAt(1, 2) === 1, "紫微: day 27 wood-3 → 戌, day 13 fire-6 → 亥, day 6 earth-5 → 未, day 1 water-2 → 丑");
const z = Z.ziwei({date:"2000-08-16", time:"04:00", tmode:"exact"}, {sex:"f"});
ok(z.ming === 6 && z.shen === 10 && z.bureau === 3, "2000-08-16 寅 hour: 命宫 午, 身宫 戌, 木三局 (" + z.nayinZh + ")");
ok(z.soul === "pojun" && z.bodyStar === "wenchang", "命主 破军, 身主 文昌");
ok(z.pos.ziwei === 6 && z.pos.tianfu === 10 && z.pos.qisha === 4 && z.pos.lianzhen === 10, "紫微 午, 天府 戌, 七杀 辰, 廉贞 戌");
ok(z.hua.taiyang === 0 && z.hua.wuqu === 1 && z.hua.taiyin === 2 && z.hua.tiantong === 3, "庚 year: 太阳化禄 武曲化权 太阴化科 天同化忌");
ok(z.minor.lucun === 8 && z.minor.qingyang === 9 && z.minor.tuoluo === 7 && z.minor.tianma === 2, "庚辰: 禄存 申, 擎羊 酉, 陀罗 未, 天马 寅");
ok(z.decades && z.decades[0].from === 3 && z.decades[1].b === 5, "yang-year woman: decades backward from 3");
let tot = 0; z.palaces.forEach(p => tot += p.main.length); ok(tot === 14, "all 14 main stars placed");
// late Zi hour (23:30) counts as the next day's Zi hour
const zl = Z.ziwei({date:"2000-08-16", time:"23:30", tmode:"exact"}), zn = Z.ziwei({date:"2000-08-17", time:"00:30", tmode:"exact"});
ok(zl.ming === zn.ming && zl.pos.ziwei === zn.pos.ziwei, "late Zi hour = next day's Zi hour");

// --- Qi Men: the term, yuan and ju for known moments (Chai Bu: yuan from the day's 符頭)
const q1 = Q.qimen({date:"2024-01-15", time:"10:00", tz:"Asia/Shanghai"});
ok(q1.termZh === "小寒" && q1.yang && ST[q1.dayIdx % 10] + BR[q1.dayIdx % 12] === "戊寅" && q1.yuan === 2 && q1.ju === 5, "2024-01-15 10:00: 小寒, 戊寅 day (符頭 甲戌 → 下元), 阳遁五局");
const q2 = Q.qimen({date:"2024-06-21", time:"12:00", tz:"Asia/Shanghai"});
ok(q2.termZh === "夏至" && !q2.yang, "2024-06-21 noon: 夏至, yin dun");
// earth plate: 阳遁一局 puts 戊 in 1 … 乙 in 9; structural checks on every hour of a day
let structOk = true;
for(let h = 0; h < 24; h += 2){ const q = Q.qimen({date:"2025-03-10", time:String(h).padStart(2, "0") + ":10", tz:"Asia/Shanghai"});
  const doors = Object.values(q.doors), stars = Object.values(q.stars).flat(), gods = Object.values(q.gods);
  if(new Set(doors).size !== 8 || new Set(stars).size !== 9 || new Set(gods).size !== 8) structOk = false;
  if(q.stars[q.pZhifu][0] !== q.zhifu) structOk = false;
  if(q.doors[q.pZhishi] !== q.zhishi) structOk = false;
  if(q.gods[q.pZhifu] !== "zhifu") structOk = false; }
ok(structOk, "every hour: 8 doors, 9 stars, 8 deities, 值符 star and deity together, 值使 door where it walked");
const qy = Q.qimen({date:"2024-12-22", time:"00:30", tz:"Asia/Shanghai"}); // 冬至 2024-12-21 17:20
ok(qy.termZh === "冬至" && qy.yang && qy.kong.length === 2, "after 冬至 2024: yang dun, " + qy.ju + " 局, 空亡 " + qy.kong.map(i => BR[i]).join(""));

// --- Tibetan: year element and animal, mewa and parkha (Erlewine's tables)
const t26 = T.tbYear(2026); ok(t26.el === 1 && t26.animal === 6 && t26.mewa === 1 && T.PARKHA[t26.parkha] === "zin", "2026 Fire Horse, mewa 1 white, parkha Zin");
const t41 = T.tbYear(1941); ok(t41.el === 3 && t41.animal === 5 && t41.mewa === 5, "1941 Iron Snake, mewa 5 yellow");
const tm = T.tibetan("1990-07-01"); ok(tm.animal === 6 && tm.el === 3 && tm.sok === 1 && tm.la === 0 && tm.lungta === 3, "1990 Iron Horse: life force fire, soul wood, luck iron");
ok(T.tbRel(4, 0) === "mother" && T.tbRel(3, 0) === "enemy" && T.tbRel(1, 0) === "son" && T.tbRel(2, 0) === "friend", "element relations: water mother of wood, iron enemy of wood");

// --- Maya: 2012-12-21 = 13.0.0.0.0 4 Ajaw 3 K'ank'in, G9
const my = M.maya("2012-12-21");
ok(my.longCount.join(".") === "13.0.0.0.0" && my.tone === 4 && my.sign === 19 && my.haabMonth === 13 && my.haabDay === 3 && my.night === 9 && my.kin === 160, "2012-12-21: 13.0.0.0.0, 4 Ajaw (kin 160), 3 K'ank'in, G9");
ok(M.nextSameKin("2000-01-01", "2026-12-04") >= "2026-12-04" && (L.civilDay(M.nextSameKin("2000-01-01", "2026-12-04")) - L.civilDay("2000-01-01")) % 260 === 0, "next Maya birthday is a multiple of 260 days");

console.log(fail ? fail + " failed" : "all ok"); process.exitCode = fail ? 1 : 0;
