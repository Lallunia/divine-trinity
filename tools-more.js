/* Divine Trinity · more astro tools on the #tools page: Zi Wei Dou Shu, Qi Men Dun Jia, Korean Saju,
   Tibetan astrology, Maya Tzolk'in and an oracle card reading. Calculations in astromore.js (+ DTBazi for Saju),
   words in tools-more-text.js. Uses the person picker and state of tools.js (window.DTTools.kit). */
(function(){
"use strict";
const A = window.DTApp, T0 = window.DTTools; if(!A || !T0) return;
const {el, S} = A;
const K = T0.kit, ST = T0.state;
const MT = () => { const W = window.DTToolsMoreText || {}; return W[S.lang] || W.en || {}; };
const Y = k => { const v = MT()[k]; return v == null ? (window.DTToolsMoreText.en || {})[k] : v; };
const fill = K.fill, card = K.card;
const isZh = () => S.lang === "zh" || S.lang === "zht";
const NS = "http://www.w3.org/2000/svg";
const svg = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for(const k in at) e.setAttribute(k, at[k]); if(parent) parent.appendChild(e); return e; };
const btn = (label, cls, on) => { const b = el("button", cls || null, label); b.type = "button"; if(on) b.onclick = on; return b; };
const seg = (items, cur, set) => { const sg = el("div", "seg"); items.forEach(([k, l]) => { const b = btn(l, null, () => set(k)); b.setAttribute("aria-pressed", cur === k ? "true" : "false"); sg.appendChild(b); }); return sg; };
const rerender = () => { K.saveST(); T0.render(); };
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const Z = s => K.toZ(s); // Traditional characters for zht
const BR = "子丑寅卯辰巳午未申酉戌亥", STEMS = "甲乙丙丁戊己庚辛壬癸";
const ELC = K.ELC; // wood fire earth metal water
const libLink = (id, label) => { const b = btn((label || Y("readMore")) + " ↗", "linkbtn"); b.onclick = () => { if(window.DTLibrary) DTLibrary.open("lib:" + id); }; return b; };
const sexRow = (target) => { const sx = el("div", "atl-sex"); sx.appendChild(el("p", "note", K.X("sex")));
  sx.appendChild(seg([["m", K.X("male")], ["f", K.X("female")]], ST.sex, k => { ST.sex = k; rerender(); })); target.appendChild(sx); };
const intro = (body, k) => body.appendChild(el("p", "prc-p atl-lead", Y(k)));
const disclaimer = (body, k) => body.appendChild(el("p", "note", Y(k)));

/* =============================== ZI WEI DOU SHU =============================== */
/* palace grid: 巳 午 未 申 on top, 寅 丑 子 亥 at the bottom (traditional layout) */
const ZW_CELL = {5:[1,1], 6:[1,2], 7:[1,3], 8:[1,4], 9:[2,4], 10:[3,4], 11:[4,4], 0:[4,3], 1:[4,2], 2:[4,1], 3:[3,1], 4:[2,1]};
function renderZiwei(body){
  if(!ST.zw && K.myBirth()) ST.zw = "me";
  intro(body, "zwIntro");
  body.appendChild(K.picker("zw", K.X("person")));
  const p = K.person(ST.zw); if(!p) return;
  const timeOk = K.hasTime(p);
  if(!timeOk){ const w = el("div", "prc-p atl-warn"); w.appendChild(el("p", null, Y("zwNeedTime")));
    const hs = el("div", "ex-topics"); Y("hours").forEach((h, i) => { const b = btn(h, null, () => { ST.zwHour = i; rerender(); }); b.setAttribute("aria-pressed", ST.zwHour === i ? "true" : "false"); hs.appendChild(b); });
    w.appendChild(hs); body.appendChild(w); if(ST.zwHour == null) return; }
  const r = DTZiwei.ziwei(p, {sex:ST.sex, hour:timeOk ? null : ST.zwHour});
  const stars = Y("zwStars"), pal = Y("zwPalaces"), hua = Y("zwHua");
  const sel = ST.zwSel != null && r.byBranch[ST.zwSel] ? ST.zwSel : r.ming;
  const age = (Date.now() - new Date(p.date).getTime()) / (365.2425 * 864e5) + 1; // Chinese reckoning counts the birth year as 1
  const cur = r.decades ? r.decades.find(d => age >= d.from && age <= d.to) : null;
  const wrap = card("zw-card"); wrap.appendChild(el("h3", null, Y("zwChart")));
  const grid = el("div", "zw-grid" + (isZh() ? " zh" : "")); wrap.appendChild(grid);
  const tri = b => [b, (b + 4) % 12, (b + 8) % 12, (b + 6) % 12];
  const starName = k => (stars[k] || [k])[0];
  r.palaces.forEach(pp => {
    const [row, col] = ZW_CELL[pp.b]; const c = el("button", "zw-cell"); c.type = "button"; c.style.gridArea = `${row} / ${col}`;
    if(pp.b === r.ming) c.classList.add("ming"); if(pp.body) c.classList.add("shen");
    if(tri(sel).includes(pp.b)) c.classList.add(pp.b === sel ? "sel" : "tri");
    if(cur && cur.b === pp.b) c.classList.add("now");
    const top = el("div", "zw-top"); top.append(el("b", null, Z(STEMS[pp.stem] + BR[pp.b])), el("span", null, (pal[pp.name] || [pp.name])[0]));
    c.appendChild(top);
    const ms = el("div", "zw-main");
    if(!pp.main.length) ms.appendChild(el("i", "zw-empty", Y("zwEmptyShort")));
    pp.main.forEach(s => { const x = el("span", "zw-star"); x.appendChild(document.createTextNode(starName(s)));
      if(r.hua[s] != null){ const h = el("em", "hua h" + r.hua[s], hua[DTZiwei.HUA[r.hua[s]]][0]); x.appendChild(h); } ms.appendChild(x); });
    c.appendChild(ms);
    const mn = el("div", "zw-minor"); pp.minor.forEach(s => { const x = el("span", ["qingyang","tuoluo","huoxing","lingxing","dikong","dijie"].includes(s) ? "harsh" : "", starName(s));
      if(r.hua[s] != null) x.appendChild(el("em", "hua h" + r.hua[s], hua[DTZiwei.HUA[r.hua[s]]][0])); mn.appendChild(x); });
    c.appendChild(mn);
    const foot = el("div", "zw-foot"); if(r.decades){ const d = r.decades.find(x => x.b === pp.b); foot.appendChild(el("small", null, d.from + "–" + d.to)); }
    if(pp.body) foot.appendChild(el("small", "zw-shen", Y("zwBodyMark"))); c.appendChild(foot);
    c.onclick = () => { ST.zwSel = pp.b; T0.render(); };
    grid.appendChild(c); });
  const mid = el("div", "zw-mid"); mid.style.gridArea = "2 / 2 / 4 / 4";
  const L = r.lunar;
  mid.append(el("div", "h-eyebrow", Y("zwTitle")), el("b", "zw-name", p.name || ""));
  const dl = el("dl", "uni-dl zw-dl");
  const row = (k, v) => dl.append(el("dt", null, k), el("dd", null, v));
  row(Y("lunarDate"), fill(Y("lunarFmt"), {y:Z(STEMS[L.stem] + BR[L.branch]), m:(L.leap ? Y("leap") : "") + L.month, d:L.day}));
  row(Y("zwHour"), Y("hours")[r.hour == null ? 6 : r.hour]);
  row(Y("zwBureau"), Y("bureaus")[r.bureau] + (isZh() ? "" : " · " + Z(r.nayinZh)));
  row(Y("zwSoul"), starName(r.soul)); row(Y("zwBodyStar"), starName(r.bodyStar));
  mid.appendChild(dl); grid.appendChild(mid);
  // trine lines on top of the grid
  wrap.appendChild(el("p", "note", Y("zwGridNote")));
  if(L.leap) wrap.appendChild(el("p", "note", Y("zwLeapNote")));
  const side = card("zw-read");
  const sp = r.byBranch[sel];
  side.appendChild(el("h3", null, (pal[sp.name] || [sp.name])[0] + " · " + Z(STEMS[sp.stem] + BR[sp.b])));
  side.appendChild(el("p", "prc-p", (pal[sp.name] || ["", ""])[1]));
  const list = sp.main.length ? sp.main : r.byBranch[(sp.b + 6) % 12].main;
  if(!sp.main.length) side.appendChild(el("p", "note", Y("zwEmpty")));
  const ul = el("ul", "atl-asl");
  list.concat(sp.minor).forEach(s => { const st = stars[s]; if(!st) return; const li = el("li");
    const g = el("span", "atl-g zw-g"); g.textContent = Z(DTZiwei.MAIN_ZH[s] || DTZiwei.MINOR_ZH[s] || "").slice(0, 2); li.appendChild(g);
    const tx = el("div"); tx.appendChild(el("b", null, st[0] + (r.hua[s] != null ? " · " + hua[DTZiwei.HUA[r.hua[s]]][1] : "")));
    tx.appendChild(el("p", null, st[1] + (r.hua[s] != null ? " " + hua[DTZiwei.HUA[r.hua[s]]][2] : ""))); li.appendChild(tx); ul.appendChild(li); });
  side.appendChild(ul);
  if(sp.b === r.ming || sp.body) side.appendChild(el("p", "note", sp.b === r.ming ? Y("zwMingNote") : Y("zwShenNote")));
  const g2 = el("div", "prc-grid zw-wrap"); g2.append(wrap, side); body.appendChild(g2);
  // summary + decades
  const sum = card(); sum.appendChild(el("h3", null, Y("zwSummary")));
  const mp = r.byBranch[r.ming], mStars = mp.main.length ? mp.main : r.byBranch[(r.ming + 6) % 12].main;
  sum.appendChild(el("p", "prc-p", fill(Y("zwMingLine"), {s:mStars.map(starName).join(" + ")}) + " " + mStars.map(s => stars[s][1]).join(" ")));
  const huaLine = DTZiwei.HUA.map((h, i) => { const s = Object.keys(r.hua).find(k => r.hua[k] === i); const where = Object.values(r.byBranch).find(pp => pp.main.includes(s) || pp.minor.includes(s));
    return fill(Y("zwHuaLine"), {h:hua[h][1], s:starName(s), p:where ? (pal[where.name] || [""])[0] : "—"}); });
  const hl = el("ul", "zw-hual"); huaLine.forEach((t, i) => { const li = el("li", "h" + i); li.textContent = t; hl.appendChild(li); }); sum.appendChild(hl);
  if(!r.decades){ sexRow(sum); }
  else { sum.appendChild(el("h3", null, Y("zwDecades")));
    const lp = el("div", "bz-luck zw-dec"); r.decades.forEach(d => { const on = cur === d; const x = el("div", on ? "on" : ""); const pp = r.byBranch[d.b];
      x.append(el("b", null, d.from + "–" + d.to), el("small", null, (pal[pp.name] || [""])[0] + (on ? " · " + K.X("now") : ""))); x.onclick = () => { ST.zwSel = d.b; T0.render(); }; lp.appendChild(x); });
    sum.appendChild(lp); sum.appendChild(el("p", "note", Y("zwDecNote")));
    const sg = el("div", "atl-sexsm"); sg.appendChild(seg([["m", K.X("male")], ["f", K.X("female")]], ST.sex, k => { ST.sex = k; rerender(); })); sum.appendChild(sg); }
  body.appendChild(sum);
  const lk = el("div", "atl-links"); lk.appendChild(libLink("c-ziwei")); body.appendChild(lk);
  disclaimer(body, "zwDisc");
}

/* =============================== QI MEN DUN JIA =============================== */
const QM_POS = {4:[1,1], 9:[1,2], 2:[1,3], 3:[2,1], 5:[2,2], 7:[2,3], 8:[3,1], 1:[3,2], 6:[3,3]};
const ARROW = {1:"↓", 9:"↑", 3:"←", 7:"→", 4:"↖", 2:"↗", 8:"↙", 6:"↘"}; // south at the top
const DOOR_Q = {kai:2, xiu:2, sheng:2, jing:1, du:0, shang:-1, jingx:-1, si:-2};
const STAR_Q = {fu:2, qin:2, xin:2, ren:2, chong:1, peng:-2, rui:-2, zhu:-1, ying:-1};
const GOD_Q = {zhifu:2, taiyin:2, liuhe:2, jiudi:1, jiutian:1, tengshe:-1, gouchen:-1, zhuque:-1, baihu:-2, xuanwu:-2};
function renderQimen(body){
  intro(body, "qmIntro");
  const tz = K.guessTz();
  const now = new Date(); const nowT = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  const date = ST.qmDate || today(), time = ST.qmTime || nowT;
  const ctl = el("div", "atl-form qm-ctl");
  const dt = el("input"); dt.type = "date"; dt.value = date; const tm = el("input"); tm.type = "time"; tm.value = time;
  const f1 = el("label", "gf-f"); f1.append(el("span", null, Y("qmDate")), dt); const f2 = el("label", "gf-f"); f2.append(el("span", null, Y("qmTime")), tm);
  const act = el("div", "gf-act"); act.append(btn(Y("qmNow"), "btn ghost", () => { ST.qmDate = null; ST.qmTime = null; T0.render(); }));
  dt.onchange = tm.onchange = () => { if(dt.value && tm.value){ ST.qmDate = dt.value; ST.qmTime = tm.value; T0.render(); } };
  ctl.append(f1, f2, act); body.appendChild(ctl);
  const q = DTQimen.qimen({date, time, tz});
  const N = Y("qm");
  const grid0 = el("div", "prc-grid");
  const c = card("qm-card");
  c.appendChild(el("h3", null, fill(Y("qmHead"), {t:N.terms[q.term], d:q.yang ? N.yang : N.yin, j:q.ju, y:N.yuan[q.yuan]})));
  const g = el("div", "qm-grid");
  const scoreOf = p => p === 5 ? -99 : (DOOR_Q[q.doors[p]] || 0) * 1.4 + (STAR_Q[q.stars[p][0]] || 0) + (GOD_Q[q.gods[p]] || 0);
  const best = [1,2,3,4,6,7,8,9].sort((a, b) => scoreOf(b) - scoreOf(a));
  const sel = ST.qmSel && ST.qmSel !== 5 ? ST.qmSel : best[0];
  [4,9,2,3,5,7,8,1,6].forEach(p => {
    const [r, col] = QM_POS[p]; const cell = el(p === 5 ? "div" : "button", "qm-cell" + (p === 5 ? " mid" : "")); if(p !== 5) cell.type = "button";
    cell.style.gridArea = `${r} / ${col}`;
    const dir = el("small", "qm-dir", N.dirs[p] + " · " + p); cell.appendChild(dir);
    if(p === 5){ cell.append(el("b", "qm-stem", Z(STEMS[q.earth[5]])), el("small", null, Y("qmCentre"))); g.appendChild(cell); return; }
    const sc = scoreOf(p); cell.classList.add(sc >= 3 ? "good" : sc <= -2 ? "bad" : "mid2"); if(p === sel) cell.classList.add("sel");
    cell.appendChild(el("span", "qm-god" + (GOD_Q[q.gods[p]] > 0 ? " g" : GOD_Q[q.gods[p]] < 0 ? " b" : ""), N.gods[q.gods[p]][0]));
    const stx = el("span", "qm-starn"); stx.textContent = q.stars[p].map(s => N.stars[s][0]).join(" + "); cell.appendChild(stx);
    cell.appendChild(el("b", "qm-door d" + Math.sign(DOOR_Q[q.doors[p]] || 0), N.doors[q.doors[p]][0]));
    const stems = el("span", "qm-stems"); stems.append(el("i", "hv", q.heaven[p].map(s => Z(STEMS[s])).join("")), el("i", "ea", Z(STEMS[q.earth[p]]))); cell.appendChild(stems);
    const tags = el("span", "qm-tags"); const pb = {1:[0], 8:[1,2], 3:[3], 4:[4,5], 9:[6], 2:[7,8], 7:[9], 6:[10,11]}[p];
    if(pb.some(b => q.kong.includes(b))) tags.appendChild(el("em", "kong", N.kong)); if(pb.includes(q.ma)) tags.appendChild(el("em", "ma", N.ma)); cell.appendChild(tags);
    cell.onclick = () => { ST.qmSel = p; T0.render(); };
    g.appendChild(cell); });
  c.appendChild(g);
  c.appendChild(el("p", "note", Y("qmGridNote")));
  grid0.appendChild(c);
  const rd = card("qm-read");
  rd.appendChild(el("h3", null, Y("qmUse")));
  const uses = el("ul", "atl-asl qm-uses");
  ["kai","sheng","xiu"].forEach(d => { const p = +Object.keys(q.doors).find(k => q.doors[k] === d); const sc = scoreOf(p); const li = el("li"); li.style.setProperty("--c", sc >= 2 ? "#A1C7DE" : sc <= -1 ? "#E3A3A8" : "#E6CF9A");
    const gg = el("span", "atl-g qm-g"); gg.textContent = ARROW[p]; gg.title = N.dirs[p]; li.appendChild(gg);
    const tx = el("div"); tx.appendChild(el("b", null, fill(N.useHead, {door:N.doors[d][0], dir:N.dirs[p]}))); tx.appendChild(el("p", null, N.doorUse[d] + " " + (sc >= 2 ? N.useGood : sc <= -1 ? N.useBad : N.useMid)));
    li.appendChild(tx); li.onclick = () => { ST.qmSel = p; T0.render(); }; uses.appendChild(li); });
  rd.appendChild(uses);
  // selected palace
  rd.appendChild(el("h3", null, fill(Y("qmPalace"), {d:N.dirs[sel], n:sel})));
  const pl = el("ul", "atl-asl");
  [[N.doors[q.doors[sel]], "door", DOOR_Q[q.doors[sel]]], ...q.stars[sel].map(s => [N.stars[s], "star", STAR_Q[s]]), [N.gods[q.gods[sel]], "god", GOD_Q[q.gods[sel]]]].forEach(([t, k, v]) => {
    const li = el("li"); li.style.setProperty("--c", v > 0 ? "#A1C7DE" : v < 0 ? "#E3A3A8" : "#E6CF9A");
    const gg = el("span", "atl-g qm-g"); gg.textContent = N.kind[k]; li.appendChild(gg);
    const tx = el("div"); tx.append(el("b", null, t[0]), el("p", null, t[1])); li.appendChild(tx); pl.appendChild(li); });
  rd.appendChild(pl);
  const stP = el("p", "prc-p"); stP.textContent = fill(Y("qmStems"), {h:q.heaven[sel].map(s => Z(STEMS[s])).join(" "), e:Z(STEMS[q.earth[sel]])}); rd.appendChild(stP);
  grid0.appendChild(rd); body.appendChild(grid0);
  const info = card(); info.appendChild(el("h3", null, Y("qmKeys")));
  const dl = el("dl", "uni-dl atl-dl"); const row = (k, v) => dl.append(el("dt", null, k), el("dd", null, v));
  const B = DTBazi; const di = q.dayIdx, hi = q.hourIdx;
  row(Y("qmPillars"), Z(STEMS[di % 10] + BR[di % 12]) + " " + Y("qmDay") + " · " + Z(STEMS[hi % 10] + BR[hi % 12]) + " " + Y("qmHourW"));
  row(Y("qmZhifu"), N.stars[q.zhifu][0] + " → " + N.dirs[q.pZhifu]);
  row(Y("qmZhishi"), N.doors[q.zhishi][0] + " → " + N.dirs[q.pZhishi]);
  row(Y("qmXun"), Z("甲" + BR[(12 - q.xun * 2) % 12]) + " · " + Z(STEMS[q.fuYi]));
  row(N.kong, q.kong.map(b => Z(BR[b])).join("")); row(N.ma, Z(BR[q.ma]));
  info.appendChild(dl); info.appendChild(el("p", "note", fill(Y("qmTz"), {tz:tz || "—"}))); body.appendChild(info);
  const lk = el("div", "atl-links"); lk.appendChild(libLink("c-qimen")); body.appendChild(lk);
  disclaimer(body, "qmDisc");
}

/* ================================= KOREAN SAJU ================================= */
const KO_ST = "갑을병정무기경신임계", KO_BR = "자축인묘진사오미신유술해", KO_EL = ["목","화","토","금","수"];
const KO_GOD = ["비견","겁재","식신","상관","편재","정재","편관","정관","편인","정인"];
const KO_STAGE = ["장생","목욕","관대","건록","제왕","쇠","병","사","묘","절","태","양"];
const STAGE_START = [11,6,2,9,2,9,5,0,8,3];
const stageOf = (s, b) => s % 2 === 0 ? (b - STAGE_START[s] + 12) % 12 : (STAGE_START[s] - b + 12) % 12;
function renderSaju(body){
  if(!ST.sj && K.myBirth()) ST.sj = "me";
  intro(body, "sjIntro");
  body.appendChild(K.picker("sj", K.X("person")));
  const p = K.person(ST.sj); if(!p) return;
  const B = DTBazi, TT = K.TX(), E5 = TT.elements5, N = Y("sj");
  const r = B.bazi(Object.assign({}, p, {tz:p.tz || K.guessTz()}), {solar:ST.solar && K.hasPlace(p), sex:ST.sex});
  const grid = el("div", "prc-grid");
  const c = card(); c.appendChild(el("h3", null, Y("sjChart")));
  const tb = el("div", "bz sj");
  ["hour","day","month","year"].forEach((k, i) => { const pp = r.pillars[k]; const col = el("div", "bz-col" + (k === "day" ? " dm" : "")); col.appendChild(el("small", null, N.cols[i]));
    if(!pp){ const e1 = el("div", "bz-cell empty"); e1.append(el("b", null, "?")); col.append(e1, el("div", "bz-cell empty")); tb.appendChild(col); return; }
    const se = B.STEM_EL[pp.s], be = B.BR_EL[pp.b];
    const st = el("div", "bz-cell"); st.style.setProperty("--e", ELC[se]); st.append(el("b", null, KO_ST[pp.s]), el("span", null, Z(pp.stem)), el("small", null, KO_EL[se] + " · " + E5[se]));
    const br = el("div", "bz-cell"); br.style.setProperty("--e", ELC[be]); br.append(el("b", null, KO_BR[pp.b]), el("span", null, Z(pp.branch)), el("small", null, N.animals[pp.b]));
    col.append(st, br);
    const god = k === "day" ? N.dayMaster : KO_GOD[B.tenGod(r.dm, pp.s)];
    col.appendChild(el("small", "bz-tg", god));
    col.appendChild(el("small", "bz-hid sj-stage", KO_STAGE[stageOf(r.dm, pp.b)]));
    tb.appendChild(col); });
  c.appendChild(tb);
  if(!r.timeKnown) c.appendChild(el("p", "note", K.X("noHour")));
  c.appendChild(el("p", "prc-p atl-dm", N.dayMaster + ": " + KO_ST[r.dm] + " " + Z(B.STEMS[r.dm]) + " · " + KO_EL[r.dmEl] + " (" + E5[r.dmEl] + ")"));
  c.appendChild(el("p", "prc-p", TT.dmText[r.dm]));
  const sl = el("label", "ask-ctx atl-solar"); sl.innerHTML = `<span class="switch"><input type="checkbox" ${ST.solar ? "checked" : ""} ${K.hasPlace(p) && r.timeKnown ? "" : "disabled"}><span></span></span>`;
  sl.appendChild(el("span", null, Y("sjSolar"))); sl.querySelector("input").onchange = e => { ST.solar = e.target.checked; rerender(); }; c.appendChild(sl);
  if(r.solarShift != null) c.appendChild(el("p", "note", fill(K.X("solarNote"), {m:(r.solarShift > 0 ? "+" : "") + r.solarShift})));
  grid.appendChild(c);
  // 오행 + 12운성 meaning
  const s2 = card(); s2.appendChild(el("h3", null, Y("sjBalance")));
  const mx = Math.max(...r.count, 1);
  [0,1,2,3,4].forEach(i => { const row = el("div", "bar atl-ebar"); row.append(el("span", null, KO_EL[i] + " " + E5[i]), el("i"), el("b", null, String(r.count[i]))); row.querySelector("i").style.cssText = `--w:${r.count[i] / mx * 100}%;--e:${ELC[i]}`; s2.appendChild(row); });
  const lo = r.count.indexOf(Math.min(...r.count)), hi = r.count.indexOf(Math.max(...r.count));
  s2.appendChild(el("p", "prc-p", fill(Y("sjBalLine"), {hi:KO_EL[hi] + " (" + E5[hi] + ")", lo:KO_EL[lo] + " (" + E5[lo] + ")"}) + " " + N.elTip[lo]));
  const dayStage = stageOf(r.dm, r.pillars.day.b);
  s2.appendChild(el("h3", null, Y("sjStage")));
  s2.appendChild(el("p", "prc-p", fill(Y("sjStageLine"), {s:KO_STAGE[dayStage] + " · " + N.stages[dayStage][0]}) + " " + N.stages[dayStage][1]));
  // 세운
  const Yr = new Date().getFullYear();
  s2.appendChild(el("h3", null, Y("sjYear")));
  [Yr, Yr + 1].forEach(y => { const yp = B.yearPillar(y), gi = B.tenGod(r.dm, yp.s);
    s2.appendChild(el("p", "prc-p", fill(Y("sjYearLine"), {y, p:KO_ST[yp.s] + KO_BR[yp.b] + " " + Z(yp.stem + yp.branch), g:KO_GOD[gi], gt:N.godText[gi]}))); });
  grid.appendChild(s2); body.appendChild(grid);
  // 대운
  const lc = card(); lc.appendChild(el("h3", null, Y("sjLuck")));
  if(!r.luck) sexRow(lc);
  else { const age = (Date.now() - r.utc) / (365.2425 * 864e5);
    const lp = el("div", "bz-luck"); r.luck.list.forEach(x => { const on = age >= x.age && age < x.age + 10; const d = el("div", on ? "on" : "");
      d.append(el("b", null, KO_ST[x.s] + KO_BR[x.b]), el("small", null, Z(x.stem + x.branch) + " · " + fill(K.X("age"), {a:Math.floor(x.age)})), el("small", "bz-tg", KO_GOD[x.god] + (on ? " · " + K.X("now") : "")));
      d.title = N.godText[x.god]; lp.appendChild(d); });
    lc.appendChild(lp); lc.appendChild(el("p", "note", fill(K.X("luckFrom"), {a:r.luck.startAge.toFixed(1)})));
    const cur = r.luck.list.find(x => age >= x.age && age < x.age + 10);
    if(cur) lc.appendChild(el("p", "prc-p", fill(Y("sjLuckNow"), {p:KO_ST[cur.s] + KO_BR[cur.b], g:KO_GOD[cur.god], gt:N.godText[cur.god]})));
    const sg = el("div", "atl-sexsm"); sg.appendChild(seg([["m", K.X("male")], ["f", K.X("female")]], ST.sex, k => { ST.sex = k; rerender(); })); lc.appendChild(sg); }
  body.appendChild(lc);
  if(ST.tech){ const tg = card(); tg.appendChild(el("h3", null, Y("sjGods"))); const ul = el("ul", "atl-gods");
    KO_GOD.forEach((g, i) => { const li = el("li"); li.append(el("b", null, g + " " + Z(B.TEN_ZH[i])), el("span", null, N.godText[i])); ul.appendChild(li); }); tg.appendChild(ul);
    tg.appendChild(el("h3", null, Y("sjStages"))); const u2 = el("ul", "atl-gods"); KO_STAGE.forEach((g, i) => { const li = el("li"); li.append(el("b", null, g + " · " + N.stages[i][0]), el("span", null, N.stages[i][1])); u2.appendChild(li); }); tg.appendChild(u2);
    body.appendChild(tg); }
  const lk = el("div", "atl-links"); lk.appendChild(libLink("wd-saju")); body.appendChild(lk);
  disclaimer(body, "sjDisc");
}

/* ================================ TIBETAN ASTROLOGY ================================ */
const TRI = {li:"☲", khon:"☷", dha:"☱", khen:"☰", kham:"☵", gin:"☶", zin:"☳", zon:"☴"};
const MEWA_COL = [null,"#EEF2F7","#3B3F52","#5E7BD6","#7FC79A","#E6CF9A","#EEF2F7","#E3707A","#EEF2F7","#9C3B4E"];
const MAGIC = [4,9,2,3,5,7,8,1,6];
function renderTibetan(body){
  if(!ST.tb && K.myBirth()) ST.tb = "me";
  intro(body, "tbIntro");
  body.appendChild(K.picker("tb", K.X("person")));
  const p = K.person(ST.tb); if(!p) return;
  const N = Y("tb"), t = DTTibet.tibetan(p.date);
  const yNow = ST.tbYear || new Date().getFullYear(), ty = DTTibet.tbYear(yNow);
  const grid = el("div", "prc-grid");
  const c = card("tb-card");
  const em = el("div", "atl-animal tb-emb"); em.style.setProperty("--e", ELC[t.el]);
  em.append(el("b", null, N.animalG[t.animal]), el("span", null, fill(Y("tbEmb"), {e:N.el[t.el], a:N.animals[t.animal]})));
  c.appendChild(em);
  c.appendChild(el("p", "prc-p", fill(Y("tbYour"), {n:p.say || p.name, e:N.el[t.el], a:N.animals[t.animal], g:t.male ? N.male : N.female, y:t.year})));
  c.appendChild(el("p", "prc-p", N.animalText[t.animal]));
  if(t.nearNewYear) c.appendChild(el("p", "note", fill(Y("tbLosar"), {d:t.newYear})));
  // parkha + mewa
  const pm = el("div", "tb-pm");
  const pk = el("div", "tb-parkha"); pk.append(el("b", null, TRI[DTTibet.PARKHA[t.parkha]]), el("span", null, N.parkha[DTTibet.PARKHA[t.parkha]][0]), el("small", null, N.parkha[DTTibet.PARKHA[t.parkha]][1]));
  const mw = el("div", "tb-mewa"); const sq = el("div", "tb-sq"); MAGIC.forEach(n => { const s = el("i", n === t.mewa ? "on" : "", String(n)); if(n === t.mewa) s.style.setProperty("--m", MEWA_COL[n]); sq.appendChild(s); });
  mw.append(sq, el("span", null, fill(Y("tbMewa"), {n:t.mewa, c:N.mewa[t.mewa][0]})), el("small", null, N.mewa[t.mewa][1]));
  pm.append(pk, mw); c.appendChild(pm);
  grid.appendChild(c);
  // the four forces this year
  const f = card("tb-forces");
  const yl = el("div", "tb-yearrow"); yl.appendChild(btn("‹", "linkbtn", () => { ST.tbYear = yNow - 1; T0.render(); }));
  yl.appendChild(el("h3", null, fill(Y("tbYearHead"), {y:yNow, e:N.el[ty.el], a:N.animals[ty.animal]}))); yl.appendChild(btn("›", "linkbtn", () => { ST.tbYear = yNow + 1; T0.render(); }));
  f.appendChild(yl);
  const ul = el("ul", "atl-asl tb-fl");
  [["sok", t.sok], ["la", t.la], ["wang", t.wang], ["lungta", t.lungta]].forEach(([k, e]) => { const rel = DTTibet.tbRel(ty.el, e);
    const li = el("li"); li.style.setProperty("--c", {mother:"#A1C7DE", son:"#9DBFAC", same:"#E6CF9A", friend:"#E6CF9A", enemy:"#E3A3A8"}[rel]);
    const g = el("span", "atl-g tb-el"); g.style.setProperty("--e", ELC[e]); g.textContent = N.elG[e]; li.appendChild(g);
    const tx = el("div"); tx.append(el("b", null, N.forces[k][0] + " · " + N.el[e] + " · " + N.rel[rel][0]), el("p", null, N.forces[k][1] + " " + fill(N.rel[rel][1], {y:N.el[ty.el]})));
    li.appendChild(tx); ul.appendChild(li); });
  f.appendChild(ul);
  // obstacle and friendly animals
  const notes = [];
  if(ty.animal === t.animal) notes.push(Y("tbLokhak"));
  if((ty.animal + 6) % 12 === t.animal) notes.push(Y("tbDunzur"));
  if(ty.mewa === t.mewa) notes.push(Y("tbMewaSame"));
  if(!notes.length) notes.push(Y("tbClear"));
  notes.forEach(n => f.appendChild(el("p", "prc-p", n)));
  const fr = [(t.animal + 4) % 12, (t.animal + 8) % 12].map(i => N.animals[i]).join(", "), op = N.animals[(t.animal + 6) % 12];
  f.appendChild(el("p", "note", fill(Y("tbFriends"), {f:fr, o:op})));
  grid.appendChild(f); body.appendChild(grid);
  const lk = el("div", "atl-links"); lk.appendChild(libLink("wd-tibetan")); body.appendChild(lk);
  disclaimer(body, "tbDisc");
}

/* ================================== MAYA TZOLK'IN ================================== */
const MAYA_G = ["≋","〰","☾","⌗","∿","☠","✋","✶","◍","⚘","☺","⋰","♆","◐","⋏","◬","◒","◆","☂","☀"];
const MAYA_LIB = ["imix","ik","akbal","kan","chikchan","kimi","manik","lamat","muluk","ok","chuwen","eb","ben","ix","men","kib","kaban","etznab","kawak","ajaw"];
function mayaNum(n, size){ // bar-and-dot numeral
  const s = svg("svg", {viewBox:"0 0 60 60", class:"my-num", width:size || 60, height:size || 60, "aria-hidden":"true"});
  const bars = Math.floor(n / 5), dots = n % 5; let y = 30 + (bars * 11 + (dots ? 10 : 0) - 5) / 2 + 3;
  for(let i = 0; i < bars; i++){ svg("rect", {x:8, y:y - 6, width:44, height:6, rx:3}, s); y -= 11; }
  for(let i = 0; i < dots; i++){ svg("circle", {cx:30 + (i - (dots - 1) / 2) * 11, cy:y - 3, r:3.6}, s); }
  return s;
}
function renderMaya(body){
  if(!ST.my && K.myBirth()) ST.my = "me";
  intro(body, "myIntro");
  body.appendChild(K.picker("my", K.X("person")));
  const p = K.person(ST.my); if(!p) return;
  const N = Y("my"), m = DTMaya.maya(p.date), td = DTMaya.maya(today());
  const grid = el("div", "prc-grid");
  const c = card("my-card");
  const glyph = el("div", "my-glyph"); glyph.appendChild(mayaNum(m.tone, 74)); glyph.appendChild(el("b", null, MAYA_G[m.sign] + "︎"));
  const nm = el("div", "my-name"); nm.append(el("small", null, "Kin " + m.kin + " / 260"), el("strong", null, m.tone + " " + N.signs[m.sign][0]), el("span", null, N.signs[m.sign][1]));
  const top = el("div", "my-top"); top.append(glyph, nm); c.appendChild(top);
  c.appendChild(el("p", "prc-p", fill(Y("myYour"), {n:p.say || p.name, t:m.tone, s:N.signs[m.sign][0], k:m.kin})));
  c.appendChild(el("p", "prc-p", N.signs[m.sign][2]));
  c.appendChild(el("p", "prc-p", fill(Y("myTone"), {t:m.tone, w:N.tones[m.tone - 1][0]}) + " " + N.tones[m.tone - 1][1]));
  const dl = el("dl", "uni-dl atl-dl"); const row = (k, v) => dl.append(el("dt", null, k), el("dd", null, v));
  row(Y("myHaab"), m.haabDay + " " + N.haab[m.haabMonth]); row(Y("myLong"), m.longCount.join("."));
  row(Y("myNight"), "G" + m.night + " · " + N.nights[m.night - 1]);
  const nx = DTMaya.nextSameKin(p.date, today()); row(Y("myNext"), nx === today() ? Y("myToday2") : nx);
  c.appendChild(dl);
  grid.appendChild(c);
  // the 260-day count
  const h = card("my-hm"); h.appendChild(el("h3", null, Y("myGrid")));
  const g = el("div", "my-grid");
  for(let row2 = 0; row2 < 20; row2++) for(let col = 0; col < 13; col++){ const kin = col * 20 + row2 + 1; const tone = (kin - 1) % 13 + 1; const i = el("i");
    if(kin === m.kin) i.className = "me"; else if(kin === td.kin) i.className = "td";
    if(row2 === 0 || row2 === 19) i.classList.add("edge");
    i.title = "Kin " + kin + " · " + tone + " " + N.signs[row2][0]; g.appendChild(i); }
  h.appendChild(g);
  const lg = el("p", "note"); lg.textContent = fill(Y("myGridNote"), {k:m.kin, t:td.kin}); h.appendChild(lg);
  h.appendChild(el("h3", null, Y("myToday")));
  h.appendChild(el("p", "prc-p", td.tone + " " + N.signs[td.sign][0] + " (" + N.signs[td.sign][1] + ") · Kin " + td.kin + ". " + N.signs[td.sign][2]));
  const dist = ((td.kin - m.kin) % 260 + 260) % 260;
  h.appendChild(el("p", "note", fill(Y("myCycle"), {d:dist + 1})));
  grid.appendChild(h); body.appendChild(grid);
  const lk = el("div", "atl-links"); lk.appendChild(libLink("my-" + MAYA_LIB[m.sign], N.signs[m.sign][0])); lk.appendChild(libLink("wd-tzolkin")); body.appendChild(lk);
  disclaimer(body, "myDisc");
}

/* ================================== ORACLE CARDS ================================== */
let DRAW = null; // [{i, flipped}] for this visit only; nothing is stored
function oracleFace(i, N){
  const o = N.cards[i]; const f = el("div", "or-face");
  f.style.setProperty("--h", String((i * 37) % 360));
  const s = svg("svg", {viewBox:"0 0 100 100", class:"or-sigil", "aria-hidden":"true"});
  svg("circle", {cx:50, cy:50, r:40, class:"o1"}, s); svg("circle", {cx:50, cy:50, r:30, class:"o2"}, s);
  for(let k = 0; k < (i % 5) + 3; k++){ const a = k / ((i % 5) + 3) * Math.PI * 2; svg("circle", {cx:50 + 40 * Math.cos(a), cy:50 + 40 * Math.sin(a), r:2.2, class:"o3"}, s); }
  const t = svg("text", {x:50, y:52, "text-anchor":"middle", "dominant-baseline":"central", class:"o4"}, s); t.textContent = o[0] + "︎";
  f.append(el("small", null, String(i + 1).padStart(2, "0")), s, el("b", null, o[1]));
  return f;
}
function renderOracle(body){
  intro(body, "orIntro");
  const N = Y("or");
  const ctl = el("div", "or-ctl");
  ctl.appendChild(seg([[1, Y("orOne")], [3, Y("orThree")]], ST.orSpread || 1, k => { ST.orSpread = k; DRAW = null; rerender(); }));
  const qi = el("input"); qi.type = "text"; qi.placeholder = Y("orAsk"); qi.className = "or-q"; qi.value = ST.orQ || ""; qi.oninput = () => { ST.orQ = qi.value; };
  ctl.appendChild(qi);
  const go = btn(DRAW ? Y("orAgain") : Y("orDraw"), "pill", () => {
    const n = ST.orSpread || 1, pool = [...Array(N.cards.length).keys()], pick = [];
    const rnd = k => { const a = new Uint32Array(1); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : (a[0] = Math.random() * 4294967296); return a[0] % k; };
    for(let i = 0; i < n; i++) pick.push(pool.splice(rnd(pool.length), 1)[0]);
    DRAW = pick.map(i => ({i, flipped:false})); T0.render();
    setTimeout(() => document.querySelectorAll(".or-card").forEach((c, j) => setTimeout(() => { c.classList.add("flip"); DRAW[j] && (DRAW[j].flipped = true); }, 450 + j * 520)), 60); });
  ctl.appendChild(go); body.appendChild(ctl);
  const table = el("div", "or-table n" + (ST.orSpread || 1)); body.appendChild(table);
  const n = ST.orSpread || 1;
  for(let j = 0; j < n; j++){ const d = DRAW && DRAW[j];
    const slot = el("div", "or-slot"); slot.appendChild(el("small", "or-pos", n === 3 ? N.pos3[j] : N.pos1));
    const cd = el("div", "or-card" + (d && d.flipped ? " flip" : "") + (d ? "" : " idle")); const inner = el("div", "or-inner");
    const back = el("div", "or-back"); back.innerHTML = `<svg viewBox="0 0 100 150" aria-hidden="true"><rect x="6" y="6" width="88" height="138" rx="8"/><circle cx="50" cy="75" r="26"/><circle cx="50" cy="75" r="16"/><path d="M50 40v70M15 75h70"/></svg>`;
    inner.appendChild(back); if(d) inner.appendChild(oracleFace(d.i, N)); cd.appendChild(inner); slot.appendChild(cd);
    if(d){ const msg = el("div", "or-msg"); msg.append(el("b", null, N.cards[d.i][1]), el("p", null, N.cards[d.i][2])); slot.appendChild(msg); }
    table.appendChild(slot); }
  if(DRAW && n === 3) body.appendChild(el("p", "prc-p or-sum", fill(Y("orSum"), {a:N.cards[DRAW[0].i][1], b:N.cards[DRAW[1].i][1], c:N.cards[DRAW[2].i][1]})));
  if(!DRAW) body.appendChild(el("p", "note", Y("orHint")));
  const lk = el("div", "atl-links"); lk.appendChild(libLink("tr-oracle")); body.appendChild(lk);
  disclaimer(body, "orDisc");
}

window.DTToolsMore = {
  tabs: () => Y("tabs") || [],
  render(i, body){ body.classList.add("atl-more"); [renderZiwei, renderQimen, renderSaju, renderTibetan, renderMaya, renderOracle][i](body); }
};
if(A.view === "tools") T0.render();
})();
