/* Divine Trinity · Astro tools page (#tools): chart comparison (synastry), astro map (astrocartography),
   Chinese BaZi and zodiac match. Calculations in astrotools.js, words in tools-text.js.
   Birth details of other people stay in this browser (localStorage "dt.tools.people"). Needs window.DTApp. */
(function(){
"use strict";
const A = window.DTApp; if(!A) return;
const {el, S, showView, toast} = A;
const VS = "︎";
const TX = () => { const W = window.DTToolsText; return W[S.lang] || W.en; };
const X = k => { const v = TX()[k]; return v == null ? window.DTToolsText.en[k] : v; };
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : "");
const isTh = () => S.lang === "th";
const NAMES = () => { try{ return DTRead.names(S.lang === "zht" ? "zht" : S.lang); }catch(e){ return window.DTToolsText.en.kw; } };
const pName = k => NAMES()[k] || k;
const signName = i => (A.t("signs") || [])[i] || "";
const G = {sun:"☉", moon:"☽", mercury:"☿", venus:"♀", mars:"♂", jupiter:"♃", saturn:"♄", uranus:"♅", neptune:"♆", pluto:"♇", node:"☊", asc:"AC", mc:"MC"};
const COL = {sun:"#E6CF9A", moon:"#EEF2F7", mercury:"#9FD6D2", venus:"#E3C0DF", mars:"#E3A3A8", jupiter:"#D8C6A7", saturn:"#B7A7DA", uranus:"#A1C7DE", neptune:"#9DB0E6", pluto:"#C9A3C7", node:"#C8D1DC", asc:"#DCD5FF", mc:"#DCD5FF"};
const SIGN_G = ["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
const ELC = ["#9DBFAC","#E3A3A8","#D8C6A7","#C8D1DC","#A1C7DE"];
const NS = "http://www.w3.org/2000/svg";
const svg = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for(const k in at) e.setAttribute(k, at[k]); if(parent) parent.appendChild(e); return e; };
const fmtDeg = x => { const s = Math.floor(x / 30), d = x - s * 30; return Math.floor(d) + "°" + String(Math.floor((d % 1) * 60)).padStart(2, "0") + "′ " + SIGN_G[s] + VS; };

/* ---------------- state ---------------- */
const ls = {get(k, d){ try{ const v = localStorage.getItem("dt." + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem("dt." + k, JSON.stringify(v)); }catch(e){} }};
const ST = Object.assign({tab:0, a:"me", b:null, map:"me", bz:"me", z:"me", zOther:null, filter:"all", sex:null, solar:false, tech:false, zoom:1, spot:null, zw:"me", sj:"me", tb:"me", my:"me"}, ls.get("tools.ui", {}));
ST.zoom = 1; ST.spot = null;
const saveST = () => ls.set("tools.ui", {tab:ST.tab, a:ST.a, b:ST.b, map:ST.map, bz:ST.bz, z:ST.z, zOther:ST.zOther, filter:ST.filter, sex:ST.sex, solar:ST.solar, tech:ST.tech,
  zw:ST.zw, zwHour:ST.zwHour, sj:ST.sj, tb:ST.tb, my:ST.my, orSpread:ST.orSpread});
let PEOPLE = ls.get("tools.people", []);
const savePeople = () => ls.set("tools.people", PEOPLE);
let FORM = null; // {slot, id|null}

function myBirth(){
  const D = window.DTAccount, ub = D && D.user && D.profile && D.profile.birth;
  const b = ub && ub.date ? ub : (A.H && A.H.guest && A.H.guest.date ? A.H.guest : null);
  return b ? Object.assign({}, b, {id:"me", name:X("me"), say:b.nick || X("you")}) : null;
}
const person = id => id === "me" ? myBirth() : PEOPLE.find(p => p.id === id) || null;
const allPeople = () => { const me = myBirth(); return (me ? [me] : []).concat(PEOPLE); };
const hasTime = p => p && p.tmode !== "unknown" && !!p.time;
const hasPlace = p => p && isFinite(parseFloat(p.lat)) && isFinite(parseFloat(p.lon)) && p.lat !== null;
const cache = {};
function chartOf(person){
  if(!person || !window.DTChart) return null;
  const tz = person.tz || person.timezone || null;
  const key = JSON.stringify([person.date, person.tmode, person.time, person.lat, person.lon, tz, person.tzGuess, person.place_status]);
  if(!cache[key]){
    try{ cache[key] = DTChart.compute({...person, tz}); }catch{ return null; }
  }
  return cache[key];
}
function fourPillars(person){
  const chart = chartOf(person);
  if(!chart) return null;
  const birth = {...person, tz:chart.tz, tmode:chart.timeKnown ? person.tmode : "unknown"};
  return DTBazi.bazi(birth, {solar:ST.solar && chart.hasPlace, sex:ST.sex});
}
const guessTz = () => { try{ return Intl.DateTimeFormat().resolvedOptions().timeZone; }catch(e){ return null; } };

/* ---------------- entry points ---------------- */
const TABS = {compare:0, map:1, bazi:2, zodiac:3, ziwei:4, qimen:5, saju:6, tibetan:7, maya:8, oracle:9};
const MORE = () => window.DTToolsMore || null;
function open(which){ if(which in TABS) ST.tab = TABS[which]; saveST(); showView("tools"); }

const GROUPS = [{n:0, ix:[0, 1]}, {n:1, ix:[2, 3, 4, 5, 6]}, {n:2, ix:[7, 8]}, {n:3, ix:[9]}];
const GNAMES = {en:["Western", "Chinese & Korean", "World traditions", "Cards", "Tool groups"],
  th:["ตะวันตก", "จีนและเกาหลี", "ศาสตร์ทั่วโลก", "ไพ่", "กลุ่มเครื่องมือ"],
  zh:["西方", "中国与韩国", "世界传统", "卡牌", "工具分组"],
  zht:["西方", "中國與韓國", "世界傳統", "卡牌", "工具分組"]};
const gName = n => (GNAMES[S.lang] || GNAMES.en)[n < 0 ? 4 : n];
function render(){
  const root = document.getElementById("atl"); if(!root || !window.DTToolsText) return;
  root.textContent = ""; root.classList.toggle("th", isTh());
  const head = el("header", "atl-head");
  head.append(el("div", "h-eyebrow" + (isTh() ? " th" : ""), X("eyebrow")), el("h1", null, X("title")), el("p", "atl-intro", X("intro")));
  root.appendChild(head);
  if(ST.tab > 3 && !MORE()) ST.tab = 0;
  const all = X("tabs").concat(MORE() ? MORE().tabs() : []);
  const groups = GROUPS.map(g => ({n:g.n, ix:g.ix.filter(i => i < all.length)})).filter(g => g.ix.length);
  const cur = groups.find(g => g.ix.includes(ST.tab)) || groups[0];
  if(groups.length > 1){
    const gr = el("div", "seg atl-groups"); gr.setAttribute("role", "group"); gr.setAttribute("aria-label", gName(-1));
    groups.forEach(g => { const b = el("button", null, gName(g.n)); b.type = "button"; b.setAttribute("aria-pressed", g === cur ? "true" : "false");
      b.onclick = () => { if(g === cur) return; ST.tab = g.ix[0]; ST.spot = null; ST.zoom = 1; saveST(); render(); }; gr.appendChild(b); });
    root.appendChild(gr);
  }
  const tabs = el("div", "ex-tabs atl-tabs"); tabs.setAttribute("role", "tablist");
  all.forEach((l, i) => { if(!cur.ix.includes(i)) return; const b = el("button", null, l); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", ST.tab === i ? "true" : "false");
    b.onclick = () => { ST.tab = i; ST.spot = null; ST.zoom = 1; saveST(); render(); }; tabs.appendChild(b); });
  root.appendChild(tabs);
  const body = el("div", "atl-body"); root.appendChild(body);
  try{ if(ST.tab > 3) MORE().render(ST.tab - 4, body); else [renderCompare, renderMap, renderBazi, renderZodiac][ST.tab](body); }catch(e){ console.error(e); body.appendChild(el("p", "prc-p", "…")); }
  const dep = el("div", "prc-depth"); dep.appendChild(el("span", null, A.t("prDepth")));
  const sg = el("div", "seg"); [[false, "dSimple"], [true, "dTech"]].forEach(([k, l]) => { const b = el("button", null, A.t(l)); b.type = "button"; b.setAttribute("aria-pressed", ST.tech === k ? "true" : "false"); b.onclick = () => { ST.tech = k; saveST(); render(); }; sg.appendChild(b); });
  dep.appendChild(sg); root.appendChild(dep);
}

/* ---------------- person picker + form ---------------- */
function picker(slot, label, needs){
  const box = el("div", "atl-pick"); box.appendChild(el("div", "atl-lab", label));
  const row = el("div", "atl-people");
  const list = allPeople();
  list.forEach(p => { const b = el("button", "atl-person"); b.type = "button"; b.setAttribute("aria-pressed", ST[slot] === p.id ? "true" : "false");
    const ok = !needs || (hasTime(p) && hasPlace(p));
    b.classList.toggle("dim", !ok);
    b.append(el("b", null, p.name || "—"), el("small", null, [p.date, hasTime(p) ? p.time : "", (p.place || "").split(",")[0]].filter(Boolean).join(" · ")));
    b.onclick = () => { ST[slot] = p.id; ST.spot = null; saveST(); render(); };
    row.appendChild(b); });
  const add = el("button", "atl-person add"); add.type = "button"; add.append(el("b", null, "+ " + X("add"))); add.onclick = () => { FORM = {slot, id:null}; render(); };
  row.appendChild(add); box.appendChild(row);
  if(!myBirth() && slot !== "b") box.appendChild(el("p", "note", X("noMe")));
  const cur = person(ST[slot]);
  if(cur && cur.id !== "me"){ const ed = el("div", "atl-edit");
    const e1 = el("button", "linkbtn", X("edit")); e1.type = "button"; e1.onclick = () => { FORM = {slot, id:cur.id}; render(); };
    const e2 = el("button", "linkbtn", X("del")); e2.type = "button"; e2.onclick = () => { PEOPLE = PEOPLE.filter(p => p.id !== cur.id); savePeople(); ["a","b","map","bz","z","zOther","zw","sj","tb","my"].forEach(k => { if(ST[k] === cur.id) ST[k] = null; }); saveST(); render(); };
    ed.append(e1, e2); box.appendChild(ed); }
  if(FORM && FORM.slot === slot) box.appendChild(form());
  return box;
}
function form(){
  const p = FORM.id ? PEOPLE.find(x => x.id === FORM.id) || {} : {};
  const f = el("form", "atl-form"); let geo = DTChart.savedPlace(p);
  const fld = (lab, inp) => { const l = el("label", "gf-f"); l.append(el("span", null, lab), inp); return l; };
  const nm = el("input"); nm.type = "text"; nm.value = p.name || ""; nm.autocomplete = "off";
  const dt = el("input"); dt.type = "date"; dt.value = p.date || ""; dt.min = "1900-01-01"; dt.max = "2100-12-31";
  const tm = el("input"); tm.type = "time"; tm.value = p.time || "";
  const unk = el("label", "atl-chk"); const cb = el("input"); cb.type = "checkbox"; cb.checked = p.tmode === "unknown"; unk.append(cb, el("span", null, X("unknown")));
  tm.disabled = cb.checked; cb.onchange = () => { tm.disabled = cb.checked; };
  const pl = el("input"); pl.type = "text"; pl.value = DTChart.birthPlaceText(p); pl.placeholder = X("placePh"); pl.autocomplete = "off";
  const tf = el("div", "gf-f"); tf.append(el("span", null, X("time")), tm, unk);
  f.append(fld(X("name"), nm), fld(X("date"), dt), tf, fld(X("place"), pl));
  const pick = DTChart.attachPlaces(pl, {lang:() => S.lang, allowText:true, onPick:g => { geo = g; }}); pick.setNote(geo, true);
  const act = el("div", "gf-act"); const sv = el("button", "btn", X("save")); sv.type = "submit"; const cn = el("button", "btn ghost", X("cancel")); cn.type = "button";
  cn.onclick = () => { FORM = null; render(); }; act.append(sv, cn); f.appendChild(act);
  f.appendChild(el("p", "note", X("stored")));
  f.onsubmit = async e => { e.preventDefault();
    if(!dt.value){ toast(X("needDate")); dt.focus(); return; }
    if(!await pick.settle() || !FORM) return;
    const rec = {id:FORM.id || ("p" + Date.now().toString(36)), name:nm.value.trim() || X("person") + " " + (PEOPLE.length + 1), date:dt.value,
      tmode:cb.checked || !tm.value ? "unknown" : "exact", time:cb.checked ? null : tm.value || null,
      ...DTChart.birthPlaceFields(pl.value, geo, p)};
    const i = PEOPLE.findIndex(x => x.id === rec.id); if(i >= 0) PEOPLE[i] = rec; else PEOPLE.push(rec);
    savePeople(); ST[FORM.slot] = rec.id; FORM = null; saveST(); render(); };
  queueMicrotask(() => { if(f.isConnected && !f.contains(document.activeElement)) nm.focus(); });
  return f;
}
const card = (cls) => el("div", "prc-card atl-card " + (cls || ""));

/* =========================== 1 · COMPARE =========================== */
function renderCompare(body){
  if(!ST.a && myBirth()) ST.a = "me";
  const pk = el("div", "atl-pair"); pk.append(picker("a", X("personA")), picker("b", X("personB"))); body.appendChild(pk);
  const pa = person(ST.a), pb = person(ST.b); if(!pa || !pb) return;
  const ca = chartOf(pa), cb = chartOf(pb); if(!ca || !cb) return;
  const r = DTSyn.synastry(ca, cb); const T = TX();
  const nA = pa.say || pa.name, nB = pb.say || pb.name;
  const grid = el("div", "prc-grid");
  // scores
  const sc = card("atl-scores");
  const ring = el("div", "atl-ring"); ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" class="trk"/><circle cx="60" cy="60" r="50" class="val" style="--p:${r.overall}"/></svg>`;
  ring.append(el("b", null, String(r.overall)), el("small", null, X("overall")));
  sc.appendChild(ring);
  const bars = el("div", "atl-bars");
  Object.keys(T.themes).forEach(k => { const s = r.scores[k]; const row = el("div", "atl-bar");
    const lab = el("div", "atl-bar-l"); lab.append(el("b", null, T.themes[k]), el("span", null, s.harmony + "%"));
    const tr = el("i"); tr.style.setProperty("--w", s.harmony + "%"); tr.style.setProperty("--g", Math.min(1, s.intensity / 80).toFixed(2));
    const band = s.harmony >= 68 ? 0 : s.harmony >= 45 ? 1 : 2;
    row.append(lab, tr, el("p", null, T.themeText[k][band] + (ST.tech ? ` (${X("intensity")} ${s.intensity}, n=${s.n})` : "")));
    bars.appendChild(row); });
  sc.appendChild(bars); grid.appendChild(sc);
  // wheel
  const wc = card(); wc.appendChild(el("h3", null, X("wheel")));
  const wsvg = svg("svg", {viewBox:"0 0 600 600", class:"atl-wheel", role:"img", "aria-label":X("wheel")}); wc.appendChild(wsvg);
  const cap = el("p", "note", fill(X("wheelNote"), {a:nA, b:nB})); wc.appendChild(cap);
  grid.appendChild(wc); body.appendChild(grid);
  const hl = drawBiwheel(wsvg, ca, cb, r.aspects);
  // aspects
  const ac = card("atl-asp"); ac.appendChild(el("h3", null, ST.tech ? X("allAspects") : X("aspects")));
  const ul = el("ul", "atl-asl");
  (ST.tech ? r.aspects : r.aspects.slice(0, 8)).forEach((x, i) => { const li = el("li"); li.tabIndex = 0;
    li.style.setProperty("--c", x.tone > .4 ? "#A1C7DE" : x.tone < -.2 ? "#E3A3A8" : "#E6CF9A");
    const g = el("span", "atl-g"); g.append(glyph(x.a), el("i", null, aspGlyph(x.ang)), glyph(x.b));
    const tx = el("div"); tx.appendChild(el("b", null, cap1(fill(T.head, {a:poss(nA), b:poss(nB), pa:pName(x.a), pb:pName(x.b), asp:T.asp[x.name]})) + (ST.tech ? ` · ${X("orb")} ${x.orb.toFixed(1)}°` : "")));
    tx.appendChild(el("p", null, aspText(x, nA, nB)));
    li.append(g, tx); li.onmouseenter = li.onfocus = () => hl(x); li.onmouseleave = li.onblur = () => hl(null);
    ul.appendChild(li); });
  ac.appendChild(ul); body.appendChild(ac);
  // composite + elements + zodiac
  const g2 = el("div", "prc-grid");
  const cc = card(); cc.appendChild(el("h3", null, X("composite"))); cc.appendChild(el("p", "note", X("compositeNote")));
  const dl = el("dl", "uni-dl atl-dl");
  ["sun","moon","mercury","venus","mars"].concat(r.composite.asc != null ? ["asc"] : []).forEach(k => { const v = r.composite[k]; if(v == null) return;
    dl.append(el("dt", null, (G[k] || "") + VS + " " + pName(k)), el("dd", null, signName(Math.floor(v / 30)) + (ST.tech ? " · " + fmtDeg(v) : ""))); });
  cc.appendChild(dl);
  const cs = Math.floor(r.composite.sun / 30), cm = Math.floor(r.composite.moon / 30);
  cc.appendChild(el("p", "prc-p", fill(X("compLine"), {p:pName("sun"), s:signName(cs)}) + " · " + fill(X("compLine"), {p:pName("moon"), s:signName(cm)})));
  g2.appendChild(cc);
  const ec = card(); ec.appendChild(el("h3", null, X("elements")));
  const EK = ["fire","earth","air","water"], EC = {fire:"#E3A3A8", earth:"#D8C6A7", air:"#C8D1DC", water:"#A1C7DE"};
  const mx = Math.max(...EK.map(k => Math.max(r.elements[0][k], r.elements[1][k])), 1);
  EK.forEach(k => { const row = el("div", "atl-eb"); row.append(el("span", null, X("el4")[k]));
    const two = el("div"); [0, 1].forEach(j => { const i = el("i"); i.style.cssText = `--w:${r.elements[j][k] / mx * 100}%;--e:${EC[k]}`; i.title = (j ? nB : nA) + " " + r.elements[j][k]; two.appendChild(i); });
    row.appendChild(two); ec.appendChild(row); });
  const lg = el("p", "note"); lg.textContent = `▬ ${nA}   ▭ ${nB}`; ec.appendChild(lg);
  // Chinese zodiac bridge
  try{ const za = DTBazi.animalOf(pa.date), zb = DTBazi.animalOf(pb.date), rel = DTBazi.branchRelation(za.b, zb.b);
    ec.appendChild(el("h3", null, X("zodiacBridge")));
    ec.appendChild(el("p", "prc-p", `${nA}: ${X("animals")[za.b]} · ${nB}: ${X("animals")[zb.b]} · ${X("zRelName")[rel.k]}`));
    ec.appendChild(el("p", "prc-p", X("zRelText")[rel.k])); }catch(e){}
  g2.appendChild(ec); body.appendChild(g2);
  [[pa, ca], [pb, cb]].forEach(([p, c]) => { if(!c.timeKnown) body.appendChild(el("p", "note", fill(X("noTimeSyn"), {n:p.name}))); });
  body.appendChild(el("p", "note", X("synNote")));
}
function glyph(k){ const s = el("span", "atl-pg", (G[k] || k) + (k === "asc" || k === "mc" ? "" : VS)); s.style.color = COL[k]; return s; }
const aspGlyph = a => ({0:"☌", 60:"⚹", 90:"□", 120:"△", 180:"☍"}[a] || "") + VS;
function aspText(x, nA, nB){
  const T = TX(); const spec = T.special[x.a + "-" + x.b] || T.special[x.b + "-" + x.a];
  const pair = cap1(fill(T.pair, {a:poss(nA), b:poss(nB), ka:T.kw[x.a], kb:T.kw[x.b], ph:T.aspPhrase[x.name]}));
  return spec ? spec[x.tone >= 0 ? 0 : 1] + " " + pair : pair;
}
const poss = n => S.lang !== "en" ? n : n === X("you") ? "your" : n + (/s$/i.test(n) ? "'" : "'s");
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
function drawBiwheel(s, ca, cb, aspects){
  const cx = 300, cy = 300, R0 = 292, R1 = 256, RB = 226, RA = 178, RI = 146;
  const rot = ca.asc != null ? ca.asc : 0;
  const P = (lon, r) => { const a = (180 - (lon - rot)) * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const defs = svg("defs", {}, s); const gr = svg("radialGradient", {id:"atlbg"}, defs);
  svg("stop", {offset:"0", "stop-color":"#1a1630"}, gr); svg("stop", {offset:"1", "stop-color":"#0b0b14"}, gr);
  const gl = svg("filter", {id:"atlglow", x:"-50%", y:"-50%", width:"200%", height:"200%"}, defs); svg("feGaussianBlur", {stdDeviation:"2.2", result:"b"}, gl);
  const mg = svg("feMerge", {}, gl); svg("feMergeNode", {in:"b"}, mg); svg("feMergeNode", {in:"SourceGraphic"}, mg);
  svg("circle", {cx, cy, r:R0, fill:"url(#atlbg)", stroke:"rgba(200,209,220,.35)"}, s);
  [R1, RB + 22, RA + 24, RI].forEach((r, i) => svg("circle", {cx, cy, r, fill:"none", stroke:i === 3 ? "rgba(220,213,255,.35)" : "rgba(200,209,220,.18)", "stroke-dasharray":i === 1 ? "2 4" : ""}, s));
  for(let i = 0; i < 12; i++){ const [x1, y1] = P(i * 30, R1), [x2, y2] = P(i * 30, R0); svg("line", {x1, y1, x2, y2, stroke:"rgba(200,209,220,.25)"}, s);
    const [gx, gy] = P(i * 30 + 15, (R0 + R1) / 2); const t = svg("text", {x:gx, y:gy, class:"atl-sg", "text-anchor":"middle", "dominant-baseline":"central"}, s); t.textContent = SIGN_G[i] + VS; }
  for(let d = 0; d < 360; d += 5){ const [x1, y1] = P(d, R1), [x2, y2] = P(d, R1 - (d % 30 === 0 ? 0 : d % 10 === 0 ? 7 : 4)); svg("line", {x1, y1, x2, y2, stroke:"rgba(200,209,220,.3)"}, s); }
  if(ca.asc != null){ const [x1, y1] = P(ca.asc, RI), [x2, y2] = P(ca.asc, R0 + 4); svg("line", {x1, y1, x2, y2, stroke:"#DCD5FF", "stroke-width":1.4}, s);
    const [x3, y3] = P(ca.asc + 180, RI), [x4, y4] = P(ca.asc + 180, R1); svg("line", {x1:x3, y1:y3, x2:x4, y2:y4, stroke:"rgba(220,213,255,.5)"}, s); }
  const lines = svg("g", {class:"atl-lines"}, s);
  const keysOf = ch => ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto","node"].concat(ch.asc != null ? ["asc","mc"] : []);
  const posOf = ch => { const o = {}; keysOf(ch).forEach(k => o[k] = k === "asc" ? ch.asc : k === "mc" ? ch.mc : ch.lon[k]); return o; };
  const PA = posOf(ca), PB = posOf(cb);
  const spread = pos => { const arr = Object.keys(pos).map(k => ({k, lon:pos[k], d:pos[k]})).sort((a, b) => a.lon - b.lon);
    for(let it = 0; it < 30; it++){ let moved = false; for(let i = 0; i < arr.length; i++){ const a = arr[i], b = arr[(i + 1) % arr.length]; let gap = ((b.d - a.d) + 360) % 360; if(arr.length > 1 && gap < 8.5){ const push = (8.5 - gap) / 2; a.d -= push; b.d += push; moved = true; } } if(!moved) break; }
    const o = {}; arr.forEach(x => o[x.k] = x.d); return o; };
  const DA = spread(PA), DB = spread(PB);
  const els = [];
  aspects.slice(0, 14).forEach(x => { if(PA[x.a] == null || PB[x.b] == null) return;
    const [x1, y1] = P(PA[x.a], RI - 2), [x2, y2] = P(PB[x.b], RI - 2);
    const c = x.tone > .4 ? "#A1C7DE" : x.tone < -.2 ? "#E3A3A8" : "#E6CF9A";
    const ln = svg("line", {x1, y1, x2, y2, stroke:c, "stroke-width":(1.6 - x.orb / x.max).toFixed(2), opacity:(.35 + .5 * (1 - x.orb / x.max)).toFixed(2), class:"atl-al"}, lines); els.push([x, ln]); });
  const drawSet = (pos, disp, r, t0, t1, cls) => Object.keys(pos).forEach(k => {
    const [tx, ty] = P(pos[k], t0), [tx2, ty2] = P(pos[k], t1);
    svg("line", {x1:tx, y1:ty, x2:tx2, y2:ty2, stroke:COL[k], opacity:.7, "stroke-width":1.4}, s);
    const [gx, gy] = P(disp[k], r); const g = svg("g", {class:"atl-pl " + cls, tabindex:"0"}, s);
    svg("circle", {cx:gx, cy:gy, r:13, fill:cls === "b" ? "rgba(227,192,223,.10)" : "rgba(161,199,222,.10)", stroke:cls === "b" ? "rgba(227,192,223,.55)" : "rgba(161,199,222,.55)"}, g);
    const t = svg("text", {x:gx, y:gy + .5, "text-anchor":"middle", "dominant-baseline":"central", fill:COL[k], class:k === "asc" || k === "mc" ? "atl-ang" : "atl-gl", filter:"url(#atlglow)"}, g);
    t.textContent = G[k] + (k === "asc" || k === "mc" ? "" : VS);
    const ti = svg("title", {}, g); ti.textContent = pName(k) + " · " + fmtDeg(pos[k]); });
  drawSet(PB, DB, RB, R1, R1 - 10, "b"); drawSet(PA, DA, RA, RI, RI + 10, "a");
  return x => els.forEach(([y, ln]) => { ln.classList.toggle("on", !!x && y === x); ln.classList.toggle("off", !!x && y !== x); });
}

/* =========================== 2 · ASTRO MAP =========================== */
const PRESET = {
  love:{venus:["asc","dsc","mc","ic"], moon:["dsc","asc"], jupiter:["dsc"]},
  career:{sun:["mc"], jupiter:["mc","asc"], saturn:["mc"], mars:["mc"], venus:["mc"]},
  home:{moon:["ic","asc"], venus:["ic"], jupiter:["ic"]},
  growth:{jupiter:["asc","dsc","mc","ic"], uranus:["asc","mc"], sun:["asc"], mercury:["asc","mc"]},
  tests:{saturn:["asc","dsc","mc","ic"], mars:["asc","dsc","ic"], pluto:["asc","dsc","mc","ic"], neptune:["asc","dsc"]}};
let worldP = null;
function loadWorld(){ if(window.DTWorld) return Promise.resolve(); if(!worldP) worldP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "data/world-map.js?v=1"; s.onload = res; s.onerror = () => { worldP = null; rej(); }; document.head.appendChild(s); }); return worldP; }
function renderMap(body){
  if(!ST.map && myBirth()) ST.map = "me";
  body.appendChild(picker("map", X("person"), true));
  const p = person(ST.map); if(!p) return;
  const ch = chartOf(p);
  if(!ch?.timeKnown || !ch.hasPlace){ body.appendChild(el("p", "prc-p atl-warn", X("mapNeedTime"))); return; }
  const res = DTAcg.lines(ch.utc, 1);
  body.appendChild(el("p", "prc-p", X("mapIntro")));
  // filters
  const fl = el("div", "ex-topics atl-filters");
  [["all", X("fAll")]].concat(Object.keys(PRESET).map(k => [k, X("presets")[k]])).concat(DTAcg.BODIES.map(b => [b, (G[b] || "") + VS + " " + pName(b)])).forEach(([k, l]) => {
    const b = el("button", null, l); b.type = "button"; b.setAttribute("aria-pressed", ST.filter === k ? "true" : "false"); if(COL[k]) b.style.setProperty("--pc", COL[k]);
    b.onclick = () => { ST.filter = k; saveST(); render(); }; fl.appendChild(b); });
  body.appendChild(fl);
  const mc = card("atl-mapcard"); const wrap = el("div", "atl-map"); mc.appendChild(wrap);
  const zm = el("div", "seg atl-zoom"); zm.appendChild(el("span", "atl-zl", X("zoom")));
  [1, 2, 4].forEach(z => { const b = el("button", null, z + "×"); b.type = "button"; b.setAttribute("aria-pressed", ST.zoom === z ? "true" : "false"); b.onclick = () => { ST.zoom = z; drawMap(); zm.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); }; zm.appendChild(b); });
  mc.appendChild(zm);
  const legend = el("div", "atl-legend"); [["mc","—"],["ic","- -"],["asc","╱"],["dsc","╲"]].forEach(([k, s]) => legend.appendChild(el("span", null, s + " " + X("angles")[k]))); mc.appendChild(legend);
  body.appendChild(mc);
  const side = el("div", "prc-grid");
  const nc = card("atl-near"); const pc = card("atl-best"); side.append(nc, pc); body.appendChild(side);
  // place search
  const ql = el("label", "gf-f atl-q"); ql.appendChild(el("span", null, X("checkPlace"))); const qi = el("input"); qi.type = "text"; qi.placeholder = X("placePh"); ql.appendChild(qi);
  nc.appendChild(ql);
  const nearBox = el("div", "atl-nearlist"); nc.appendChild(nearBox);
  if(window.DTChart) DTChart.attachPlaces(qi, {lang:() => S.lang, onPick:g => { if(g){ ST.spot = {lat:g.lat, lon:g.lon, name:g.place.split(",")[0]}; if(ST.zoom === 1) ST.zoom = 2; drawMap(); showNear(); } }});
  const visible = b => ST.filter === "all" || ST.filter === b || (PRESET[ST.filter] && PRESET[ST.filter][b]);
  const angleOn = (b, k) => !PRESET[ST.filter] || PRESET[ST.filter][b].includes(k);
  function drawMap(){
    wrap.textContent = "";
    if(!window.DTWorld){ wrap.appendChild(el("p", "note", X("loading"))); loadWorld().then(drawMap).catch(() => {}); return; }
    const z = ST.zoom, w = 360 / z, h = 180 / z; const c = ST.spot || {lat:+p.lat, lon:+p.lon};
    const x0 = Math.max(0, Math.min(360 - w, c.lon + 180 - w / 2)), y0 = Math.max(0, Math.min(180 - h, 90 - c.lat - h / 2));
    const s = svg("svg", {viewBox:`${x0} ${y0} ${w} ${h}`, class:"atl-world", role:"img", "aria-label":X("tabs")[1]}); wrap.appendChild(s);
    svg("rect", {x:0, y:0, width:360, height:180, class:"atl-sea"}, s);
    const gr = svg("g", {class:"atl-grat"}, s);
    for(let lo = 0; lo <= 360; lo += 30) svg("line", {x1:lo, y1:0, x2:lo, y2:180}, gr);
    for(let la = 0; la <= 180; la += 30) svg("line", {x1:0, y1:la, x2:360, y2:la}, gr);
    svg("line", {x1:0, y1:90, x2:360, y2:90, class:"eq"}, gr);
    svg("path", {d:DTWorld.land, class:"atl-land"}, s); svg("path", {d:DTWorld.borders, class:"atl-bord"}, s);
    const lg = svg("g", {class:"atl-plines"}, s);
    DTAcg.BODIES.forEach(b => { if(!visible(b)) return; const L = res.lines[b], col = COL[b];
      const mk = (d, k) => { if(!angleOn(b, k)) return; svg("path", {d, stroke:col, class:"atl-pl-" + k}, lg); };
      mk(`M${L.mc + 180} 0V180`, "mc"); mk(`M${L.ic + 180} 0V180`, "ic");
      [["asc", L.asc], ["dsc", L.dsc]].forEach(([k, pts]) => { let d = "", prev = null; pts.forEach(q => { if(!q){ prev = null; return; } const x = q[0] + 180, y = 90 - q[1];
          d += (prev && Math.abs(prev[0] - q[0]) < 90 ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2); prev = q; }); mk(d, k); });
      if(angleOn(b, "mc")){ const t = svg("text", {x:L.mc + 180, y:y0 + 6 / z + 2 / z, class:"atl-lbl", fill:col, "font-size":(6 / z).toFixed(2), "text-anchor":"middle"}, lg); t.textContent = G[b] + VS; }
    });
    const bp = svg("g", {class:"atl-birth"}, s); svg("circle", {cx:+p.lon + 180, cy:90 - p.lat, r:2.2 / z, class:"pulse"}, bp); svg("circle", {cx:+p.lon + 180, cy:90 - p.lat, r:1.2 / z}, bp);
    const bt = svg("title", {}, bp); bt.textContent = X("birthMark") + " · " + (p.place || "");
    if(ST.spot){ const sp = svg("g", {class:"atl-spot"}, s); svg("circle", {cx:ST.spot.lon + 180, cy:90 - ST.spot.lat, r:2.4 / z}, sp); svg("circle", {cx:ST.spot.lon + 180, cy:90 - ST.spot.lat, r:.8 / z, class:"dot"}, sp); }
    s.addEventListener("click", e => { const pt = s.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const m = s.getScreenCTM(); if(!m) return; const q = pt.matrixTransform(m.inverse());
      ST.spot = {lat:90 - q.y, lon:q.x - 180, name:null}; drawMap(); showNear(); });
  }
  function showNear(){
    nearBox.textContent = "";
    if(!ST.spot){ nearBox.appendChild(el("p", "note", X("tapMap"))); return; }
    const label = ST.spot.name || `${Math.abs(ST.spot.lat).toFixed(1)}°${ST.spot.lat >= 0 ? "N" : "S"} ${Math.abs(ST.spot.lon).toFixed(1)}°${ST.spot.lon >= 0 ? "E" : "W"}`;
    nearBox.appendChild(el("h3", null, fill(X("near"), {p:label})));
    const hits = DTAcg.near(res, ST.spot.lat, ST.spot.lon, 800).filter(x => visible(x.body) && angleOn(x.body, x.angle));
    if(!hits.length){ nearBox.appendChild(el("p", "prc-p", fill(X("nearNone"), {k:800, p:label}))); return; }
    const ul = el("ul", "atl-asl"); hits.slice(0, 6).forEach(x => { const li = el("li"); li.style.setProperty("--c", COL[x.body]);
      const g = el("span", "atl-g"); g.append(glyph(x.body), el("i", null, x.angle.toUpperCase().replace("ASC", "AC").replace("DSC", "DC")));
      const tx = el("div"); tx.append(el("b", null, `${pName(x.body)} · ${X("angles")[x.angle]} · ${fill(X("km"), {k:Math.round(x.km)})}`),
        el("p", null, fill(X("lineText"), {p:pName(x.body), ang:X("angles")[x.angle].split(" · ")[0], th:X("pTheme")[x.body], ar:X("angleArea")[x.angle]})));
      li.append(g, tx); ul.appendChild(li); });
    nearBox.appendChild(ul);
  }
  function showBest(){
    pc.textContent = ""; const th = PRESET[ST.filter] ? ST.filter : "love";
    pc.appendChild(el("h3", null, fill(X("best"), {t:X("presets")[th]})));
    const box = el("div", "atl-cities"); pc.appendChild(box); pc.appendChild(el("p", "note", X("bestNote")));
    box.appendChild(el("p", "note", X("loading")));
    DTChart.loadPlaces().then(PL => {
      const W = {sun:1, moon:1, venus:1.2, jupiter:1.2, mercury:.8, mars:.8, saturn:.9, uranus:.8, pluto:.8, neptune:.7};
      const big = PL.filter(c => c.pop >= 300000); const scored = [];
      big.forEach(c => { let sc = 0; const hits = DTAcg.near(res, c.lat, c.lon, 600).filter(x => PRESET[th][x.body] && PRESET[th][x.body].includes(x.angle));
        hits.forEach(x => sc += (W[x.body] || 1) * (1 - x.km / 650)); if(sc > 0) scored.push({c, sc, hit:hits[0]}); });
      scored.sort((a, b) => b.sc - a.sc || b.c.pop - a.c.pop);
      const pick = []; for(const s of scored){ if(pick.every(q => DTAcg.km(q.c.lat, q.c.lon, s.c.lat, s.c.lon) > 450)) pick.push(s); if(pick.length >= 8) break; }
      box.textContent = "";
      pick.forEach(s => { const b = el("button", "atl-city"); b.type = "button"; b.style.setProperty("--c", COL[s.hit.body]);
        b.append(el("b", null, DTChart.placeLabel(s.c, S.lang)), el("small", null, `${G[s.hit.body]}${VS} ${pName(s.hit.body)} ${X("angles")[s.hit.angle].split(" · ")[0]} · ${fill(X("km"), {k:Math.round(s.hit.km)})}`));
        b.onclick = () => { ST.spot = {lat:s.c.lat, lon:s.c.lon, name:s.c.name}; ST.zoom = Math.max(ST.zoom, 2); drawMap(); showNear(); zm.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.textContent === ST.zoom + "×" ? "true" : "false")); wrap.scrollIntoView({block:"nearest", behavior:"smooth"}); };
        box.appendChild(b); });
      if(!pick.length) box.appendChild(el("p", "prc-p", "—"));
    }).catch(() => { box.textContent = ""; });
  }
  drawMap(); showNear(); showBest();
  if(ST.tech){ const tc = card(); tc.appendChild(el("h3", null, "RA / Dec · MC")); const dl = el("dl", "uni-dl atl-dl");
    DTAcg.BODIES.forEach(b => { const L = res.lines[b]; dl.append(el("dt", null, G[b] + VS + " " + pName(b)), el("dd", null, `α ${(L.ra / 15).toFixed(2)}h · δ ${L.dec.toFixed(2)}° · MC ${Math.abs(L.mc).toFixed(2)}°${L.mc >= 0 ? "E" : "W"}`)); });
    tc.appendChild(dl); body.appendChild(tc); }
  body.appendChild(el("p", "note", X("mapNote")));
}

/* =========================== 3 · BAZI =========================== */
function baziCard(target, p, opts){
  opts = opts || {};
  const B = DTBazi, T = TX(), E5 = T.elements5;
  const r = fourPillars(p); if(!r) return;
  const grid = el("div", "prc-grid");
  const c = card(); c.appendChild(el("h3", null, X("pillars")));
  const tb = el("div", "bz");
  ["hour","day","month","year"].forEach((k, i) => { const pp = r.pillars[k]; const col = el("div", "bz-col" + (k === "day" ? " dm" : "")); col.appendChild(el("small", null, T.cols[i]));
    if(!pp){ const e1 = el("div", "bz-cell empty"); e1.append(el("b", null, "?")); col.append(e1, el("div", "bz-cell empty")); tb.appendChild(col); return; }
    const se = B.STEM_EL[pp.s], be = B.BR_EL[pp.b];
    const st = el("div", "bz-cell"); st.style.setProperty("--e", ELC[se]); st.append(el("b", null, toZ(pp.stem)), el("span", null, B.STEM_PY[pp.s]), el("small", null, (pp.s % 2 ? X("yin") : X("yang")) + " " + E5[se]));
    const br = el("div", "bz-cell"); br.style.setProperty("--e", ELC[be]); br.append(el("b", null, toZ(pp.branch)), el("span", null, B.BR_PY[pp.b]), el("small", null, X("animals")[pp.b] + " · " + E5[be]));
    col.append(st, br);
    const g = r.gods[k]; if(g){ col.appendChild(el("small", "bz-tg", k === "day" ? X("dm") : godLabel(g.stem)));
      if(ST.tech) col.appendChild(el("small", "bz-hid", g.hidden.map(h => toZ(B.STEMS[h.s]) + " " + godLabel(h.god, true)).join(" · "))); }
    tb.appendChild(col); });
  c.appendChild(tb);
  if(!r.timeKnown) c.appendChild(el("p", "note", X("noHour")));
  c.appendChild(el("p", "prc-p atl-dm", X("dm") + ": " + toZ(B.STEMS[r.dm]) + " " + B.STEM_PY[r.dm] + " · " + (r.dmYang ? X("yang") : X("yin")) + " " + E5[r.dmEl]));
  c.appendChild(el("p", "prc-p", T.dmText[r.dm]));
  if(!opts.compact){ const sl = el("label", "ask-ctx atl-solar"); sl.innerHTML = `<span class="switch"><input type="checkbox" ${ST.solar ? "checked" : ""} ${hasPlace(p) && r.timeKnown ? "" : "disabled"}><span></span></span>`;
    sl.appendChild(el("span", null, X("solar"))); sl.querySelector("input").onchange = e => { ST.solar = e.target.checked; saveST(); render(); }; c.appendChild(sl);
    if(r.solarShift != null) c.appendChild(el("p", "note", fill(X("solarNote"), {m:(r.solarShift > 0 ? "+" : "") + r.solarShift}))); }
  grid.appendChild(c);
  const s2 = card(); s2.appendChild(el("h3", null, X("balance")));
  const vals = ST.tech ? r.deep : r.count, mx = Math.max(...vals, 1);
  [0,1,2,3,4].forEach(i => { const row = el("div", "bar atl-ebar"); row.append(el("span", null, E5[i]), el("i")); row.querySelector("i").style.cssText = `--w:${vals[i] / mx * 100}%;--e:${ELC[i]}`;
    row.appendChild(el("b", null, ST.tech ? r.count[i] + " / " + r.deep[i].toFixed(1) : String(r.count[i]))); s2.appendChild(row); });
  s2.appendChild(el("p", "note", (ST.tech ? X("visible") + " / " + X("deep") : X("visible"))));
  // this year
  const now = new Date(), Y = now.getFullYear(), yp = B.yearPillar(Y), yg = B.tenGod(r.dm, yp.s);
  s2.appendChild(el("h3", null, X("year") + " · " + Y + " " + toZ(yp.stem + yp.branch)));
  s2.appendChild(el("p", "prc-p", fill(X("yearLine"), {y:Y, p:toZ(yp.stem + yp.branch) + " (" + E5[B.STEM_EL[yp.s]] + " " + X("animals")[yp.b].split(" (")[0] + ")", g:godLabel(yg), gt:T.godText[B.TEN[yg]]})));
  // luck pillars
  s2.appendChild(el("h3", null, X("luck")));
  if(!r.luck){ const sx = el("div", "atl-sex"); sx.appendChild(el("p", "note", X("sex"))); const sg = el("div", "seg");
    [["m", X("male")], ["f", X("female")]].forEach(([k, l]) => { const b = el("button", null, l); b.type = "button"; b.setAttribute("aria-pressed", ST.sex === k ? "true" : "false"); b.onclick = () => { ST.sex = k; saveST(); render(); }; sg.appendChild(b); });
    sx.appendChild(sg); s2.appendChild(sx); }
  else {
    const age = (now - r.utc) / (365.2425 * 864e5);
    const lp = el("div", "bz-luck"); r.luck.list.forEach(x => { const on = age >= x.age && age < x.age + 10; const d = el("div", on ? "on" : ""); d.append(el("b", null, toZ(x.stem + x.branch)), el("small", null, fill(X("age"), {a:Math.floor(x.age)}) + (on ? " · " + X("now") : "")));
      if(ST.tech) d.appendChild(el("small", "bz-tg", godLabel(x.god))); d.title = godLabel(x.god) + ": " + T.godText[B.TEN[x.god]]; lp.appendChild(d); });
    s2.appendChild(lp); s2.appendChild(el("p", "note", fill(X("luckFrom"), {a:r.luck.startAge.toFixed(1)})));
    const sg = el("div", "seg atl-sexsm"); [["m", X("male")], ["f", X("female")]].forEach(([k, l]) => { const b = el("button", null, l); b.type = "button"; b.setAttribute("aria-pressed", ST.sex === k ? "true" : "false"); b.onclick = () => { ST.sex = k; saveST(); render(); }; sg.appendChild(b); }); s2.appendChild(sg);
  }
  grid.appendChild(s2); target.appendChild(grid);
  if(ST.tech){ const tg = card(); tg.appendChild(el("h3", null, X("tenGods")));
    const ul = el("ul", "atl-gods"); B.TEN.forEach((k, i) => { const li = el("li"); li.append(el("b", null, godLabel(i)), el("span", null, T.godText[k])); ul.appendChild(li); }); tg.appendChild(ul); target.appendChild(tg); }
  target.appendChild(el("p", "note", X("baziNote")));
  return r;
}
const toZ = s => S.lang === "zht" ? [...s].map(c => window.DTToolsText.zhtChars[c] || c).join("") : s;
function godLabel(i, short){ const k = DTBazi.TEN[i]; const n = X("godName")[k]; const zh = toZ(DTBazi.TEN_ZH[i]);
  if(S.lang === "zh" || S.lang === "zht") return n; if(short) return zh; return S.lang === "th" ? n : zh + " " + n; }
function renderBazi(body){
  if(!ST.bz && myBirth()) ST.bz = "me";
  body.appendChild(picker("bz", X("person")));
  const p = person(ST.bz); if(!p) return;
  baziCard(body, p);
}

/* =========================== 4 · ZODIAC MATCH =========================== */
function renderZodiac(body){
  if(!ST.z && myBirth()) ST.z = "me";
  body.appendChild(el("p", "prc-p", X("zIntro")));
  body.appendChild(picker("z", X("person")));
  const p = person(ST.z); if(!p) return;
  const B = DTBazi, T = TX(), za = B.animalOf(p.date);
  const grid = el("div", "prc-grid");
  const c = card("atl-zcard");
  const big = el("div", "atl-animal"); big.style.setProperty("--e", ELC[za.el]);
  big.append(el("b", null, toZ(B.BRANCHES[za.b])), el("span", null, X("animals")[za.b]));
  c.appendChild(big);
  c.appendChild(el("p", "prc-p", fill(X("zYour"), {n:p.say || p.name, e:(za.yang ? X("yang") : X("yin")) + " " + T.elements5[za.el], a:X("animals")[za.b], y:za.year + "–" + (za.year + 1)})));
  const Y = new Date().getFullYear(), yp = B.yearPillar(Y), tr = B.branchRelation(za.b, yp.b);
  c.appendChild(el("h3", null, fill(X("taiSui"), {y:Y + " " + toZ(yp.stem + yp.branch)})));
  c.appendChild(el("p", "prc-p", T.taiSuiText[tr.k]));
  grid.appendChild(c);
  const m = card(); m.appendChild(el("h3", null, X("zPick")));
  const wheel = el("div", "atl-zwheel");
  for(let i = 0; i < 12; i++){ const rel = B.branchRelation(za.b, i); const b = el("button", "atl-zb rel-" + rel.k); b.type = "button"; b.setAttribute("aria-pressed", ST.zOther === i ? "true" : "false");
    b.style.setProperty("--a", (i * 30 - 90) + "deg");
    b.append(el("b", null, toZ(B.BRANCHES[i])), el("small", null, X("animals")[i].split(" ")[0]));
    b.onclick = () => { ST.zOther = i; saveST(); render(); }; wheel.appendChild(b); }
  const mid = el("div", "atl-zmid"); mid.append(el("b", null, toZ(B.BRANCHES[za.b])), el("small", null, X("animals")[za.b].split(" ")[0])); wheel.appendChild(mid);
  m.appendChild(wheel);
  // people as quick picks
  const others = allPeople().filter(q => q.id !== p.id);
  if(others.length){ const row = el("div", "ex-topics"); others.forEach(q => { const qa = B.animalOf(q.date); const b = el("button", null, q.name + " · " + X("animals")[qa.b].split(" ")[0]); b.type = "button";
    b.setAttribute("aria-pressed", ST.zOther === qa.b ? "true" : "false"); b.onclick = () => { ST.zOther = qa.b; saveST(); render(); }; row.appendChild(b); }); m.appendChild(row); }
  if(ST.zOther != null){ const rel = B.branchRelation(za.b, ST.zOther);
    const res = el("div", "atl-zres rel-" + rel.k); res.append(el("b", null, `${X("animals")[za.b].split(" ")[0]} × ${X("animals")[ST.zOther].split(" ")[0]} · ${X("zRelName")[rel.k]}`));
    const meter = el("i"); meter.style.setProperty("--w", rel.score + "%"); res.append(meter, el("p", null, X("zRelText")[rel.k])); m.appendChild(res); }
  grid.appendChild(m); body.appendChild(grid);
}

/* practice page "Chinese · My chart": real pillars when birth details exist */
function practiceBazi(body){
  const p = myBirth();
  if(!p){ const row = el("div", "prc-ctl atl-links"); row.appendChild(el("p", "note", X("baziSample"))); const b = el("button", "pill", X("openTools") + " ↗"); b.type = "button"; b.onclick = () => open("bazi"); row.appendChild(b); body.appendChild(row); return false; }
  baziCard(body, p, {compact:true});
  const b = el("button", "pill", X("openTools") + " ↗"); b.type = "button"; b.onclick = () => { ST.bz = "me"; open("bazi"); }; body.appendChild(b);
  return true;
}

window.DTTools = {render, open, restoreRoute:restoreToolsRoute, practiceBazi, get state(){ return ST; },
  /* shared with tools-more.js (Zi Wei, Qi Men, Saju, Tibetan, Maya, oracle cards) */
  kit:{picker, person, myBirth, fourPillars, hasTime, hasPlace, saveST, card, fill, toZ, guessTz, godLabel, X, TX, ELC, svg, isTh}};
document.addEventListener("dt-profile", () => { if(A.view === "tools") render(); });
function restoreToolsRoute(){
  const [view, tab] = location.hash.split("/");
  if(view !== "#tools") return;
  const name = Object.hasOwn(TABS, tab) ? tab : "compare";
  if(A.view !== "tools" || ST.tab !== TABS[name]) open(name);
}
restoreToolsRoute();
})();
