/* Divine Trinity · more calculation engines for the astro tools (runs in the browser, nothing is sent anywhere)
   - DTLunar: Chinese lunisolar calendar (new moons and major solar terms in Beijing time, leap months by the
              "month without a major term" rule)
   - DTZiwei: Zi Wei Dou Shu (紫微斗數) chart: 12 palaces, 14 main stars, the common minor stars,
              the Four Transformations (四化) and the ten-year periods (大限)
   - DTQimen: Qi Men Dun Jia (奇門遁甲), hour chart on the rotating plate (時家轉盤), Chai Bu (拆補) method
   - DTTibet: Tibetan elemental astrology: year element and animal, parkha, mewa, life-force / soul /
              power / luck elements and how a given year meets them
   - DTMaya:  Maya calendar round: Tzolk'in, Haab', Long Count and Lord of the Night (GMT correlation 584283)
   Uses Astronomy Engine and astrotools.js (DTBazi). Checked in tools/check-astromore.js. */
(function(root){
"use strict";
const AE = () => root.Astronomy;
const B = () => root.DTBazi;
const DAY = 864e5, CN = 8 * 3600e3;
const norm = x => ((x % 360) + 360) % 360;
const mod = (a, n) => ((a % n) + n) % n;

/* ============================ LUNAR CALENDAR ============================ */
const cnDay = t => Math.floor((t.getTime() + CN) / DAY);             // day number of the Beijing calendar date
const civilDay = s => { const [y, m, d] = s.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / DAY); };
const dayToStr = n => new Date(n * DAY).toISOString().slice(0, 10);
const structCache = {};
/* months from the 11th month of year Y−1 up to (not including) the 11th month of year Y */
function yearStruct(Y){
  if(structCache[Y]) return structCache[Y];
  const a = AE();
  const s1 = a.SearchSunLongitude(270, new Date(Date.UTC(Y - 1, 11, 10)), 30).date;
  const s2 = a.SearchSunLongitude(270, new Date(Date.UTC(Y, 11, 10)), 30).date;
  // new moons from well before s1 to after s2
  const nms = []; let t = new Date(s1.getTime() - 40 * DAY);
  while(nms.length < 20){ const r = a.SearchMoonPhase(0, t, 40); nms.push(r.date); t = new Date(r.date.getTime() + DAY); if(r.date > s2 && nms.length > 2 && cnDay(r.date) > cnDay(s2) + 30) break; }
  const days = nms.map(cnDay);
  const lastOnOrBefore = d => { let k = -1; days.forEach((x, i) => { if(x <= d) k = i; }); return k; };
  const ia = lastOnOrBefore(cnDay(s1)), ib = lastOnOrBefore(cnDay(s2));
  // major terms (中氣: Sun at multiples of 30°) between the two solstices
  const zq = []; let u = new Date(s1.getTime() - DAY);
  for(let k = 0; k < 14; k++){ const lon = norm(270 + 30 * k); const r = a.SearchSunLongitude(lon, u, 40); if(!r) break; zq.push(cnDay(r.date)); u = new Date(r.date.getTime() + DAY); }
  const months = []; const leapYear = ib - ia === 13; let leapDone = false, label = 11;
  for(let i = ia; i < ib; i++){
    const st = days[i], en = days[i + 1];
    let leap = false;
    if(leapYear && !leapDone && i > ia && !zq.some(z => z >= st && z < en)){ leap = true; leapDone = true; }
    if(!leap && i > ia) label = label % 12 + 1;
    months.push({start:st, len:en - st, month:label, leap});
  }
  months.push({start:days[ib], len:days[ib + 1] - days[ib], month:11, leap:false, next:true});
  return (structCache[Y] = months);
}
/* Gregorian date string (local civil date) → lunar date */
function toLunar(dateStr){
  const n = civilDay(dateStr); let Y = +dateStr.slice(0, 4);
  let ms = yearStruct(Y); if(n >= ms[ms.length - 1].start){ Y += 1; ms = yearStruct(Y); }
  let i = ms.length - 2; while(i > 0 && ms[i].start > n) i--;
  const m = ms[i]; const firstMonth = ms.findIndex(x => x.month === 1 && !x.leap);
  const lyear = i < firstMonth ? Y - 1 : Y;
  return {year:lyear, month:m.month, leap:m.leap, day:n - m.start + 1, monthLen:m.len, stem:mod(lyear - 4, 10), branch:mod(lyear - 4, 12)};
}
/* Gregorian date of the lunar new year (正月初一) of lunar year Y */
function newYear(Y){ const ms = yearStruct(Y); return dayToStr(ms.find(x => x.month === 1 && !x.leap).start); }

/* ============================== ZI WEI DOU SHU ============================== */
/* branches 0 子 … 11 亥; palaces counted from 寅 (2) for month 1 */
const ZW_MAIN = ["ziwei","tianji","taiyang","wuqu","tiantong","lianzhen","tianfu","taiyin","tanlang","jumen","tianxiang","tianliang","qisha","pojun"];
const ZW_MAIN_ZH = {ziwei:"紫微", tianji:"天机", taiyang:"太阳", wuqu:"武曲", tiantong:"天同", lianzhen:"廉贞", tianfu:"天府", taiyin:"太阴", tanlang:"贪狼", jumen:"巨门", tianxiang:"天相", tianliang:"天梁", qisha:"七杀", pojun:"破军"};
const ZW_MINOR = ["zuofu","youbi","wenchang","wenqu","tiankui","tianyue","lucun","tianma","qingyang","tuoluo","huoxing","lingxing","dikong","dijie","hongluan","tianxi"];
const ZW_MINOR_ZH = {zuofu:"左辅", youbi:"右弼", wenchang:"文昌", wenqu:"文曲", tiankui:"天魁", tianyue:"天钺", lucun:"禄存", tianma:"天马", qingyang:"擎羊", tuoluo:"陀罗", huoxing:"火星", lingxing:"铃星", dikong:"地空", dijie:"地劫", hongluan:"红鸾", tianxi:"天喜"};
const ZW_PALACES = ["ming","siblings","spouse","children","wealth","health","travel","friends","career","property","spirit","parents"];
const ZW_PALACES_ZH = ["命宫","兄弟","夫妻","子女","财帛","疾厄","迁移","交友","官禄","田宅","福德","父母"];
/* 四化 by year stem: 禄 权 科 忌 */
const SIHUA = [
  ["lianzhen","pojun","wuqu","taiyang"], ["tianji","tianliang","ziwei","taiyin"], ["tiantong","tianji","wenchang","lianzhen"],
  ["taiyin","tiantong","tianji","jumen"], ["tanlang","taiyin","youbi","tianji"], ["wuqu","tanlang","tianliang","wenqu"],
  ["taiyang","wuqu","taiyin","tiantong"], ["jumen","taiyang","wenqu","wenchang"], ["tianliang","ziwei","zuofu","wuqu"], ["pojun","jumen","taiyin","tanlang"]];
const HUA = ["lu","quan","ke","ji"], HUA_ZH = ["禄","权","科","忌"];
/* 納音 element of each pair of the sixty: 0 wood 1 fire 2 earth 3 metal 4 water */
const NAYIN = [3,1,0,2,3,1,4,2,3,0,4,2,1,0,4,3,1,0,2,3,1,4,2,3,0,4,2,1,0,4];
const NAYIN_ZH = ["海中金","炉中火","大林木","路旁土","剑锋金","山头火","涧下水","城头土","白蜡金","杨柳木","泉中水","屋上土","霹雳火","松柏木","长流水","沙中金","山下火","平地木","壁上土","金箔金","覆灯火","天河水","大驿土","钗钏金","桑柘木","大溪水","沙中土","天上火","石榴木","大海水"];
const BUREAU = {4:2, 0:3, 3:4, 2:5, 1:6}; // water 2, wood 3, metal 4, earth 5, fire 6
const sixty = (s, b) => { for(let i = 0; i < 60; i++) if(i % 10 === s && i % 12 === b) return i; return -1; };
const KUIYUE = [[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[1,7],[6,2],[3,5],[3,5]]; // 甲戊庚牛羊, 乙己鼠猴乡, 丙丁猪鸡位, 六辛逢马虎, 壬癸兔蛇藏
const LUCUN = [2,3,5,6,5,6,8,9,11,0];
/* birth: {date, time, tz?}; opts: {sex:"m"|"f", hour?: 0–11 when the time is unknown}
   The late Zi hour (23:00–24:00) counts as the Zi hour of the next day. A leap month counts as the month
   before it up to day 15 and as the next month from day 16. */
function ziwei(birth, opts){
  opts = opts || {};
  let date = birth.date, hIdx;
  if(birth.time && birth.tmode !== "unknown"){ const [hh] = birth.time.split(":").map(Number); hIdx = Math.floor((hh + 1) / 2) % 12;
    if(hh >= 23) date = dayToStr(civilDay(date) + 1); }
  else if(opts.hour != null) hIdx = opts.hour; else hIdx = null;
  const L = toLunar(date);
  let m = L.month; if(L.leap && L.day > 15) m = m % 12 + 1;
  const ys = L.stem, yb = L.branch;
  const h = hIdx == null ? 6 : hIdx; // without an hour the chart is only indicative (午 used)
  const ming = mod(2 + (m - 1) - h, 12), shen = mod(2 + (m - 1) + h, 12);
  const yinStem = mod((ys % 5) * 2 + 2, 10);
  const stemAt = b => mod(yinStem + mod(b - 2, 12), 10);
  const mingIdx = sixty(stemAt(ming), ming); const nyEl = NAYIN[Math.floor(mingIdx / 2)]; const bureau = BUREAU[nyEl];
  // 紫微
  const d = L.day, q = Math.ceil(d / bureau), r = q * bureau - d;
  const zw = mod(2 + q - 1 + (r % 2 ? -r : r), 12);
  const tf = mod(4 - zw, 12);
  const pos = {ziwei:zw, tianji:mod(zw - 1, 12), taiyang:mod(zw - 3, 12), wuqu:mod(zw - 4, 12), tiantong:mod(zw - 5, 12), lianzhen:mod(zw - 8, 12),
    tianfu:tf, taiyin:mod(tf + 1, 12), tanlang:mod(tf + 2, 12), jumen:mod(tf + 3, 12), tianxiang:mod(tf + 4, 12), tianliang:mod(tf + 5, 12), qisha:mod(tf + 6, 12), pojun:mod(tf + 10, 12)};
  const lc = LUCUN[ys]; const grp = [[2,6,10],[8,0,4],[5,9,1],[11,3,7]].findIndex(g => g.includes(yb));
  const HUO = [1,2,3,9], LING = [3,10,10,10], MA = [8,2,11,5];
  const minor = {zuofu:mod(4 + m - 1, 12), youbi:mod(10 - (m - 1), 12), wenchang:mod(10 - h, 12), wenqu:mod(4 + h, 12),
    tiankui:KUIYUE[ys][0], tianyue:KUIYUE[ys][1], lucun:lc, qingyang:mod(lc + 1, 12), tuoluo:mod(lc - 1, 12), tianma:MA[grp],
    huoxing:mod(HUO[grp] + h, 12), lingxing:mod(LING[grp] + h, 12), dikong:mod(11 - h, 12), dijie:mod(11 + h, 12),
    hongluan:mod(3 - yb, 12), tianxi:mod(9 - yb, 12)};
  const hua = {}; SIHUA[ys].forEach((s, i) => hua[s] = i);
  // palaces: 命宫 at ming, then counter-clockwise (decreasing branch)
  const palaces = [];
  for(let i = 0; i < 12; i++){ const b = mod(ming - i, 12);
    palaces.push({b, stem:stemAt(b), name:ZW_PALACES[i], zh:ZW_PALACES_ZH[i], body:b === shen,
      main:ZW_MAIN.filter(s => pos[s] === b), minor:ZW_MINOR.filter(s => minor[s] === b)}); }
  // 大限: yang man / yin woman forward
  let decades = null;
  if(opts.sex === "m" || opts.sex === "f"){
    const fwd = (ys % 2 === 0) === (opts.sex === "m");
    decades = []; for(let i = 0; i < 12; i++){ const b = mod(ming + (fwd ? i : -i), 12); decades.push({b, from:bureau + 10 * i, to:bureau + 10 * i + 9}); }
  }
  const byBranch = {}; palaces.forEach(p => byBranch[p.b] = p);
  // 命主 by the life palace branch, 身主 by the year branch
  const soul = ["tanlang","jumen","lucun","wenqu","lianzhen","wuqu","pojun","wuqu","lianzhen","wenqu","lucun","jumen"][ming];
  const bodyStar = ["huoxing","tianxiang","tianliang","tiantong","wenchang","tianji","huoxing","tianxiang","tianliang","tiantong","wenchang","tianji"][yb];
  return {soul, bodyStar, lunar:L, month:m, hour:hIdx, ming, shen, bureau, nayin:nyEl, nayinZh:NAYIN_ZH[Math.floor(mingIdx / 2)], pos, minor, hua, palaces, byBranch, decades, yearStem:ys, yearBranch:yb, stemAt};
}

/* ============================== QI MEN DUN JIA ============================== */
/* palaces are Luo Shu numbers 1–9; RING is the clockwise ring of the eight outer palaces */
const RING = [1, 8, 3, 4, 9, 2, 7, 6];
const QM_STARS = {1:"peng", 2:"rui", 3:"chong", 4:"fu", 5:"qin", 6:"xin", 7:"zhu", 8:"ren", 9:"ying"};
const QM_STARS_ZH = {peng:"天蓬", rui:"天芮", chong:"天冲", fu:"天辅", qin:"天禽", xin:"天心", zhu:"天柱", ren:"天任", ying:"天英"};
const QM_DOORS = {1:"xiu", 8:"sheng", 3:"shang", 4:"du", 9:"jing", 2:"si", 7:"jingx", 6:"kai"};
const QM_DOORS_ZH = {xiu:"休门", sheng:"生门", shang:"伤门", du:"杜门", jing:"景门", si:"死门", jingx:"惊门", kai:"开门"};
const QM_GODS_YANG = ["zhifu","tengshe","taiyin","liuhe","gouchen","zhuque","jiudi","jiutian"];
const QM_GODS_YIN = ["zhifu","tengshe","taiyin","liuhe","baihu","xuanwu","jiudi","jiutian"];
const QM_GODS_ZH = {zhifu:"值符", tengshe:"螣蛇", taiyin:"太阴", liuhe:"六合", gouchen:"勾陈", zhuque:"朱雀", baihu:"白虎", xuanwu:"玄武", jiudi:"九地", jiutian:"九天"};
const QIYI = [4,5,6,7,8,9,3,2,1]; // 戊 己 庚 辛 壬 癸 丁 丙 乙 (stem indices)
const TERMS_ZH = ["冬至","小寒","大寒","立春","雨水","惊蛰","春分","清明","谷雨","立夏","小满","芒种","夏至","小暑","大暑","立秋","处暑","白露","秋分","寒露","霜降","立冬","小雪","大雪"];
const JU = [[1,7,4],[2,8,5],[3,9,6],[8,5,2],[9,6,3],[1,7,4],[3,9,6],[4,1,7],[5,2,8],[4,1,7],[5,2,8],[6,3,9],
            [9,3,6],[8,2,5],[7,1,4],[2,5,8],[1,4,7],[9,3,6],[7,1,4],[6,9,3],[5,8,2],[6,9,3],[5,8,2],[4,7,1]];
const step9 = (p, n) => mod(p - 1 + n, 9) + 1;
/* moment: {date:"YYYY-MM-DD", time:"HH:MM", tz} (local clock) */
function qimen(moment){
  const Bz = B(), C = root.DTChart;
  const utc = C.localToUtc(moment.date, moment.time, moment.tz || null);
  const lon = norm(AE().SunPosition(utc).elon);
  const term = Math.floor(norm(lon - 270) / 15);
  const yang = term < 12;
  let [y, mo, d] = moment.date.split("-").map(Number); const [hh] = moment.time.split(":").map(Number);
  let J = Bz.jdn(y, mo, d); if(hh >= 23) J += 1;
  const dayIdx = mod(J - 11, 60);
  const hb = Math.floor((hh + 1) / 2) % 12, dayStem = dayIdx % 10, hs = mod((dayStem % 5) * 2 + hb, 10);
  const hourIdx = sixty(hs, hb);
  const futou = dayIdx - dayIdx % 5, fb = futou % 12;
  const yuan = [0,6,3,9].includes(fb) ? 0 : [2,8,5,11].includes(fb) ? 1 : 2;
  const ju = JU[term][yuan];
  // earth plate
  const earth = {}; QIYI.forEach((s, i) => { earth[yang ? step9(ju, i) : step9(ju, -i)] = s; });
  const palaceOf = s => +Object.keys(earth).find(p => earth[p] === s);
  // hour 旬首 and its hidden 儀
  const xun = Math.floor(hourIdx / 10), fuYi = [4,5,6,7,8,9][xun];
  const pFs = palaceOf(fuYi);
  const zhifu = QM_STARS[pFs], zhishi = QM_DOORS[pFs === 5 ? 2 : pFs];
  const hsEff = hs === 0 ? fuYi : hs;
  let pHs = palaceOf(hsEff); const pHsRing = pHs === 5 ? 2 : pHs;
  // heaven plate: stars rotate along the ring, each carrying its home palace's earth stem
  const ri = p => RING.indexOf(p);
  const off = ri(pHsRing) - ri(pFs === 5 ? 2 : pFs);
  const stars = {}, heaven = {};
  RING.forEach(p => { const from = RING[mod(ri(p) - off, 8)]; stars[p] = [QM_STARS[from]]; heaven[p] = [earth[from]];
    if(from === 2){ stars[p].push("qin"); heaven[p].push(earth[5]); } });
  // doors: 值使 walks one palace per hour from the 旬首 hour, forward in yang, backward in yin
  const steps = hourIdx % 10;
  let pDoor = yang ? step9(pFs, steps) : step9(pFs, -steps); if(pDoor === 5) pDoor = 2;
  const doff = ri(pDoor) - ri(pFs === 5 ? 2 : pFs);
  const doors = {}; RING.forEach(p => { doors[p] = QM_DOORS[RING[mod(ri(p) - doff, 8)]]; });
  // eight deities from the 值符 palace, clockwise in yang, counter-clockwise in yin
  const gl = yang ? QM_GODS_YANG : QM_GODS_YIN, gods = {};
  gl.forEach((g, i) => { gods[RING[mod(ri(pHsRing) + (yang ? i : -i), 8)]] = g; });
  // 空亡 of the hour's 旬 and 驛馬 of the hour branch
  const kong = [mod(10 - xun * 2 + 0, 12), mod(11 - xun * 2, 12)].map(x => mod(x, 12));
  const ma = [8,2,11,5][[[2,6,10],[8,0,4],[5,9,1],[11,3,7]].findIndex(g => g.includes(hb))];
  return {utc, term, termZh:TERMS_ZH[term], yang, yuan, ju, dayIdx, hourIdx, hs, hb, xun, fuYi, zhifu, zhishi, pZhifu:pHsRing, pZhishi:pDoor,
    earth, heaven, stars, doors, gods, kong, ma};
}

/* ============================ TIBETAN ASTROLOGY ============================ */
/* elements 0 wood 1 fire 2 earth 3 iron 4 water; animals 0 mouse … 11 pig */
const TB_SOK = [4,2,0,0,2,1,1,2,3,3,2,4], TB_LA = [3,1,4,4,1,0,0,1,2,2,1,3], TB_LUNG = [0,4,3,1,0,4,3,1,0,4,3,1];
const PARKHA = ["li","khon","dha","khen","kham","gin","zin","zon"];
const MEWA_EL = [null,3,4,4,0,2,3,1,3,1];
/* relation of the year element y to a personal element p: mother (y gives birth to p), son (p gives birth to y),
   friend (p controls y), enemy (y controls p), same */
function tbRel(y, p){ const r = mod(y - p, 5); return ["same","son","friend","enemy","mother"][r]; }
function tibetan(dateStr){
  const L = toLunar(dateStr); const Y = L.year; // Losar is usually the Chinese New Year or one lunar month later
  const el = Math.floor(mod(Y - 4, 10) / 2), an = mod(Y - 4, 12);
  const ny = newYear(Y); const near = Math.abs(civilDay(dateStr) - civilDay(ny)) < 32 || (L.month === 1 && !L.leap);
  return {year:Y, el, animal:an, male:mod(Y - 4, 2) === 0, parkha:mod(Y - 1900, 8), mewa:mod(1900 - Y, 9) + 1,
    sok:TB_SOK[an], la:TB_LA[an], wang:el, lungta:TB_LUNG[an], newYear:ny, nearNewYear:near};
}
function tbYear(Y){ const el = Math.floor(mod(Y - 4, 10) / 2), an = mod(Y - 4, 12); return {year:Y, el, animal:an, mewa:mod(1900 - Y, 9) + 1, parkha:mod(Y - 1900, 8)}; }

/* =============================== MAYA CALENDAR =============================== */
const CORR = 584283;
function maya(dateStr){
  const k = civilDay(dateStr) + 2440588 - CORR;
  const tone = mod(k + 3, 13) + 1, sign = mod(k + 19, 20);
  // kin number 1–260 in the 13 × 20 count that starts with 1 Imix
  let kn = 0; for(let i = 0; i < 260; i++){ if(i % 13 + 1 === tone && i % 20 === sign){ kn = i + 1; break; } }
  const hd = mod(k + 348, 365);
  const lc = [Math.floor(k / 144000), Math.floor(mod(k, 144000) / 7200), Math.floor(mod(k, 7200) / 360), Math.floor(mod(k, 360) / 20), mod(k, 20)];
  return {k, tone, sign, kin:kn, haabMonth:Math.floor(hd / 20), haabDay:hd % 20, longCount:lc, night:mod(k - 1, 9) + 1};
}
/* next date (on or after fromStr) with the same Tzolk'in day: a "Maya birthday" */
function nextSameKin(dateStr, fromStr){ const a = civilDay(dateStr), b = civilDay(fromStr); const n = a + Math.ceil((b - a) / 260) * 260; return dayToStr(n); }

root.DTLunar = {toLunar, newYear, yearStruct, civilDay, dayToStr};
root.DTZiwei = {ziwei, MAIN:ZW_MAIN, MAIN_ZH:ZW_MAIN_ZH, MINOR:ZW_MINOR, MINOR_ZH:ZW_MINOR_ZH, PALACES:ZW_PALACES, PALACES_ZH:ZW_PALACES_ZH, HUA, HUA_ZH, SIHUA, NAYIN_ZH};
root.DTQimen = {qimen, RING, STARS:QM_STARS, STARS_ZH:QM_STARS_ZH, DOORS:QM_DOORS, DOORS_ZH:QM_DOORS_ZH, GODS_ZH:QM_GODS_ZH, TERMS_ZH};
root.DTTibet = {tibetan, tbYear, tbRel, PARKHA, MEWA_EL};
root.DTMaya = {maya, nextSameKin};
})(typeof window !== "undefined" ? window : globalThis);
