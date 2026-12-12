/* Divine Trinity · line-art card decks (the original "common" style).
   One engine draws every card in code (no image files, no real card art) and shows the decks in My Deck Collection.
   Decks register themselves: lenormand.js, common-tarot.js, oracle.js. Words: cards-text.js (+ generated cards-text-zht.js).
   A deck is either FREE (common: every card is open for everyone, never part of the daily card or other draws)
   or COLLECT (one card a day, saved on the device in localStorage "dt.<deck id>"). */
(function(){
  "use strict";
  const star = (cx, cy, R, r, n, rot) => { let d = ""; for(let i = 0; i < n * 2; i++){ const a = Math.PI * i / n - Math.PI / 2 + (rot || 0), q = i % 2 ? r : R; d += (i ? "L" : "M") + (cx + Math.cos(a) * q).toFixed(1) + " " + (cy + Math.sin(a) * q).toFixed(1); } return `<path d="${d}Z"/>`; };
  const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 1.8}" class="f"/>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  const DEFS = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8EDFE8"/><stop offset=".5" stop-color="#A8B8FF"/><stop offset="1" stop-color="#E8B4EE"/></linearGradient>
    <radialGradient id="h" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#2A2F5C"/><stop offset=".6" stop-color="#121427"/><stop offset="1" stop-color="#07080F"/></radialGradient>
    <radialGradient id="o"><stop offset="0" stop-color="#A8B8FF" stop-opacity=".28"/><stop offset="1" stop-color="#A8B8FF" stop-opacity="0"/></radialGradient>`;
  const SKY = [[24,70,.9],[178,30,1.1],[170,120,.8],[30,150,1],[186,206,.9],[16,230,.8],[60,22,.7],[140,250,.7],[100,60,.6],[44,210,.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".6"/>`).join("");
  const FRAME = `<rect width="200" height="300" rx="14" fill="url(#h)"/>${SKY}
      <rect x="5" y="5" width="190" height="290" rx="11" fill="none" stroke="url(#g)" stroke-width="2"/>
      <rect x="12" y="12" width="176" height="276" rx="7" fill="none" stroke="url(#g)" stroke-opacity=".35"/>`;
  const uri = s => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  const STYLE = `<style>.t{stroke-opacity:.55;stroke-width:1.6}.f{fill:#E9ECF3;stroke:none}.s{fill:url(#g);stroke:none}</style>`;
  /* One card face, 200×300: number top left, optional corner box, the symbol in a glowing orbit, the name, the deck line. */
  function face(o){
    const fs = o.name.length > 16 ? 12 : o.name.length > 12 ? 14 : 17;
    const cr = o.corner ? `<g transform="translate(150 22)"><rect width="32" height="40" rx="4" fill="rgba(255,255,255,.06)" stroke="${o.corner.color}" stroke-opacity=".7"/>
        <text x="16" y="18" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="${o.corner.color}">${esc(o.corner.top)}</text>
        <text x="16" y="33" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="${o.corner.color}">${esc(o.corner.bottom)}</text></g>` : "";
    return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs>${DEFS}</defs>${FRAME}
      <circle cx="100" cy="140" r="78" fill="url(#o)"/>
      <circle cx="100" cy="140" r="66" fill="none" stroke="url(#g)" stroke-opacity=".35" stroke-dasharray="1.5 5"/>
      <ellipse cx="100" cy="140" rx="86" ry="24" fill="none" stroke="url(#g)" stroke-opacity=".22" transform="rotate(-20 100 140)"/>
      <text x="26" y="40" font-family="Cormorant Garamond,Georgia,serif" font-size="${String(o.num).length > 4 ? 15 : 22}" fill="#E9ECF3">${esc(o.num)}</text>${cr}
      <g transform="translate(40 80) scale(1.2)" fill="none" stroke="url(#g)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${STYLE}${o.icon}</g>
      <path d="M40 238h120" stroke="url(#g)" stroke-opacity=".4"/>
      <text x="100" y="264" text-anchor="middle" font-family="Cormorant Garamond,Georgia,'Noto Sans Thai','Noto Serif SC',serif" font-size="${fs}" letter-spacing="${o.caps ? 2 : 0}" fill="#E9ECF3">${esc(o.caps ? o.name.toUpperCase() : o.name)}</text>
      <text x="100" y="282" text-anchor="middle" font-family="Georgia,serif" font-size="7.5" letter-spacing="3" fill="#A8B8FF" fill-opacity=".8">${esc(o.label)}</text></svg>`);
  }
  /* A card back: the shared frame plus the deck's own centre drawing (in a 200×300 grid). */
  const back = inner => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs>${DEFS}</defs>${FRAME}
      <rect x="20" y="20" width="160" height="260" rx="4" fill="none" stroke="url(#g)" stroke-opacity=".18" stroke-dasharray="2 4"/>
      <circle cx="100" cy="150" r="84" fill="url(#o)"/>${inner}</svg>`);
  const ring = (n, r1, r2, big) => { let s = ""; for(let i = 0; i < n; i++){ const r = i % 2 ? r1 : r2, a = i * 2 * Math.PI / n; s += `<circle cx="${(100 + Math.cos(a) * r).toFixed(1)}" cy="${(150 + Math.sin(a) * r).toFixed(1)}" r="${i % big === 0 ? 2.4 : 1.3}" fill="#E9ECF3" opacity="${i % big === 0 ? .95 : .6}"/>`; } return s; };

  /* ---- words ---- */
  const TX = () => window.DTCardsText || {en:{ui:{}}};
  const txt = L => TX()[L] || TX()[L === "zht" ? "zh" : "en"] || TX().en;
  const ui = (L, k) => (txt(L).ui || {})[k] ?? (TX().en.ui || {})[k] ?? k;
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, x) => o[x] ?? "");

  /* ---- decks ---- */
  const DECKS = {}; const ORDER = [];
  function register(d){ DECKS[d.id] = d; ORDER.push(d.id); d.byId = Object.fromEntries(d.cards.map(c => [c.id, c])); d.cache = {}; return d; }
  const faceOf = (d, id, L) => { const k = id + "|" + L; return d.cache[k] || (d.cache[k] = d.face(id, L)); };
  const backOf = d => d.cache.back || (d.cache.back = d.back());
  const isFree = d => (typeof d.free === "function" ? d.free() : d.free);

  /* collection for COLLECT decks (device-local, like the daily tarot sample) */
  const load = d => { try{ const v = JSON.parse(localStorage.getItem("dt." + d.id)); if(v && Array.isArray(v.collected)) return Object.assign({claims:{}}, v); }catch(e){} return {collected:[], claims:{}}; };
  const save = (d, st) => { try{ localStorage.setItem("dt." + d.id, JSON.stringify(st)); }catch(e){} };
  function hash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pickFor(d, day, st){
    if(st.claims[day]) return st.claims[day].id;
    let x = hash(d.id + "|" + day) || 1; const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
    const pool = d.cards.map(c => ({id:c.id, w:st.collected.includes(c.id) ? 1 : 3}));
    let r = rnd() * pool.reduce((a, b) => a + b.w, 0);
    for(const p of pool){ r -= p.w; if(r <= 0) return p.id; } return pool[pool.length - 1].id;
  }
  /* FREE decks: everyone has every card. COLLECT decks: what this device collected (visitors: nothing). */
  function owned(d, ctx){ if(isFree(d)) return d.cards.map(c => c.id); return ctx.isVisitor() ? [] : load(d).collected.filter(id => d.byId[id]); }
  function rand(n){ const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; }

  /* ---- My Deck Collection ---- */
  const V = {deck:null, filter:"all", group:"all", sel:null, draw:null};
  function reset(){ V.deck = null; V.sel = null; V.filter = "all"; V.group = "all"; V.draw = null; }
  const img = (el, src, alt) => { const f = el("div", "deck-thumb-face ln-face"); const i = el("img"); i.alt = alt || ""; i.loading = "lazy"; i.decoding = "async"; i.src = src; f.appendChild(i); return f; };
  /* A deck tile (step 2): the first three cards you have, or only the back. */
  function tile(d, ctx, onOpen){
    const L = ctx.lang(), u = k => ui(L, k), el = ctx.el;
    const own = owned(d, ctx), total = d.cards.length, pct = Math.round(own.length / total * 100);
    const b = el("button", "dk-tile ln-tile" + (d.tier ? " tier-" + d.tier.toLowerCase() : "")); b.type = "button"; b.dataset.deck = d.id;
    b.onclick = () => { reset(); V.deck = d.id; onOpen && onOpen(); ctx.rerender(); ctx.scrollTop(); };
    const fan = el("div", "dk-fan"); const ids = (d.showcase && isFree(d) ? d.showcase : own).slice(0, 3);
    (ids.length ? ids : ["BACK"]).forEach(id => { const s = el("div", "dk-fan-card"); s.appendChild(img(el, id === "BACK" ? backOf(d) : faceOf(d, id, L))); fan.appendChild(s); });
    if(fan.children.length === 1) fan.classList.add("one");
    b.append(el("div", "dk-ring"), fan);
    if(d.tier) b.appendChild(el("span", "dk-tier tier-" + d.tier.toLowerCase(), ctx.tierName(d.tier)));
    b.append(el("h3", null, d.name(L)), el("div", "dk-ed", d.ed(L)));
    if(isFree(d)) b.appendChild(el("div", "dk-meta", u("freeAll")));
    else { const bar = el("div", "dk-bar"); const s = el("span"); s.style.width = pct + "%"; bar.appendChild(s); b.append(bar, el("div", "dk-meta", fill(u("count"), {n:own.length, t:total}))); }
    b.appendChild(el("span", "dk-open", u("openDeck") + " →"));
    return b;
  }
  /* Step 2 for a type that lives here (Oracle, Lenormand): its decks plus a "more coming" tile. */
  function renderType(box, ctx, type){
    const L = ctx.lang(), u = k => ui(L, k), el = ctx.el;
    if(V.deck && DECKS[V.deck] && DECKS[V.deck].type === type) return renderDeck(box, ctx, DECKS[V.deck], ui(L, "type_" + type), () => { reset(); });
    box.append(crumbBtn(ctx, u("types"), () => ctx.toTypes()), el("h2", "dk-h", u("type_" + type)), el("p", "dk-lead", u("decksLead")));
    const g = el("div", "dk-shelf");
    ORDER.map(k => DECKS[k]).filter(d => d.type === type).forEach(d => g.appendChild(tile(d, ctx)));
    const t2 = el("div", "dk-tile soon"); const gh = el("div", "dk-fan"); gh.appendChild(el("div", "dk-ghost", "✧"));
    t2.append(el("div", "dk-ring"), gh, el("h3", null, u("more_" + type)), el("div", "dk-ed", u("moreEd")), el("span", "tag soft", u("soon")));
    g.appendChild(t2); box.appendChild(g);
  }
  function crumbBtn(ctx, label, fn){ const b = ctx.el("button", "dk-crumb", "← " + label); b.type = "button"; b.onclick = () => { fn(); ctx.rerender(); ctx.scrollTop(); }; return b; }
  /* Step 3: the deck itself. */
  function renderDeck(box, ctx, d, backLabel, onBack){
    const L = ctx.lang(), u = k => ui(L, k), el = ctx.el, free = isFree(d);
    const own = new Set(owned(d, ctx)), nOwn = own.size, total = d.cards.length, pct = Math.round(nOwn / total * 100);
    const redraw = () => ctx.rerender();
    box.appendChild(crumbBtn(ctx, backLabel, onBack));
    const top = el("div", "dk-top"); const tt = el("div");
    if(d.tier) tt.appendChild(el("span", "dk-tier tier-" + d.tier.toLowerCase(), ctx.tierName(d.tier)));
    tt.append(el("h2", "dk-h", d.name(L)), el("p", "dk-lead", d.ed(L)));
    top.appendChild(tt);
    if(!free){ const st = el("div", "dk-stats"); [[nOwn, "have"], [total - nOwn, "miss"], [pct + "%", "done"]].forEach(([n, l]) => { const s = el("div", "dk-stat"); s.append(el("b", null, String(n)), el("small", null, u(l))); st.appendChild(s); }); top.appendChild(st); }
    box.appendChild(top);
    if(free){ box.appendChild(el("p", "ln-free", u(d.readingsNote || "freeNote"))); if(d.draw) box.appendChild(drawLink(ctx, d)); }
    else box.appendChild(daily(ctx, d, L, u, el, redraw));
    const fbar = el("div", "deck-bar");
    if(!free){ const f1 = el("div", "seg"); [["all","all"],["own","own"],["miss","missing"]].forEach(([v, l]) => { const b = el("button", null, u(l)); b.type = "button"; b.setAttribute("aria-pressed", V.filter === v ? "true" : "false"); b.onclick = () => { V.filter = v; redraw(); }; f1.appendChild(b); }); fbar.appendChild(f1); }
    if(d.groups){ const f2 = el("div", "seg dk-suits"); [["all", u("allGroups")], ...d.groups.map(([k, lab]) => [k, lab(L)])].forEach(([v, l]) => { const b = el("button", null, l); b.type = "button"; b.setAttribute("aria-pressed", V.group === v ? "true" : "false"); b.onclick = () => { V.group = v; redraw(); }; f2.appendChild(b); }); fbar.appendChild(f2); }
    if(fbar.children.length) box.appendChild(fbar);
    if(!free) box.appendChild(el("p", "dk-legend", u("legend")));
    const lay = el("div", "deck-lay"); const col = el("div", "dk-cards ln-cards");
    const groups = d.groups ? d.groups.filter(([k]) => V.group === "all" || V.group === k) : [[null, () => d.name(L)]];
    let any = false;
    groups.forEach(([gk, glab]) => {
      const all = d.cards.filter(c => !gk || c.group === gk);
      const list = all.filter(c => free || V.filter === "all" || (V.filter === "own") === own.has(c.id));
      if(!list.length) return; any = true;
      const hd = el("div", "dk-group"); hd.append(el("span", null, glab(L)), el("span", null, all.filter(c => own.has(c.id)).length + " / " + all.length)); col.appendChild(hd);
      const g = el("div", "uni-deck");
      list.forEach(c => {
        const has = own.has(c.id), name = d.info(c.id, L).name;
        const slot = el("button", "deck-thumb" + (has ? " own" : " miss") + (V.sel === c.id ? " sel" : "")); slot.type = "button"; slot.setAttribute("aria-label", has ? name : u("hidden"));
        slot.appendChild(img(el, has ? faceOf(d, c.id, L) : backOf(d)));
        slot.onclick = () => { V.sel = c.id; redraw(); requestAnimationFrame(() => { const x = document.querySelector(".deck-detail"); x && matchMedia("(max-width:899px)").matches && x.scrollIntoView({block:"start", behavior:"smooth"}); }); };
        const cell = el("div", "dk-cell"); cell.append(slot, el("div", "dk-name", has ? name : "? ? ?")); g.appendChild(cell);
      });
      col.appendChild(g);
    });
    if(!any) col.appendChild(el("p", null, u("none")));
    lay.appendChild(col);
    const sel = d.byId[V.sel];
    if(sel){
      const has = own.has(sel.id), x = el("div", "deck-detail"), info = d.info(sel.id, L);
      const big = el("div", "deck-big"); big.appendChild(img(el, has ? faceOf(d, sel.id, L) : backOf(d), has ? info.name : u("hidden"))); x.appendChild(big);
      if(has){ x.append(el("h3", null, info.name), ctx.dl(info.rows)); if(info.mean){ x.append(el("b", "ln-mh", u("mean")), el("p", "ln-mean", info.mean)); } if(info.extra) x.append(el("b", "ln-mh", info.extra[0]), el("p", "note", info.extra[1])); }
      else x.append(el("h3", null, "? ? ?"), el("p", "note", u("locked")));
      lay.appendChild(x);
    } else { const x = el("div", "deck-detail empty"); x.appendChild(el("p", null, u("pick"))); if(d.howKey){ x.append(el("b", "ln-mh", u(d.howKey)), el("p", "note", u(d.howKey + "T"))); } lay.appendChild(x); }
    box.appendChild(lay);
  }
  /* Step 6 (Bow 2026-12-12): draws happen in Explore › Draw cards. Here a button opens that same draw with this deck. */
  function drawLink(ctx, d){
    const u = k => ui(ctx.lang(), k), box = ctx.el("div", "ln-golink");
    const b = ctx.el("button", "pill", u("drawGo")); b.type = "button";
    b.onclick = () => { if(window.DTNav) window.DTNav.openDivination(d.id); };
    box.append(b, ctx.el("p", "note", u("drawGoNote"))); return box;
  }
  /* A free reading with a FREE deck, in the same four steps as tarot: Ask → Choose → Reveal → Read.
     Used in My Deck Collection and on the Astro tools page (Oracle). State lives in V.draw for this visit only. */
  function drawFlow(ctx, d){
    const L = ctx.lang(), u = k => ui(L, k), el = ctx.el, redraw = () => ctx.rerender();
    const fast = () => ctx.reduced ? ctx.reduced() : matchMedia("(prefers-reduced-motion: reduce)").matches;
    const counts = d.draw.counts || [d.draw.count];
    let D = V.draw && V.draw.deck === d.id ? V.draw : null;
    if(!D){ D = V.draw = {deck:d.id, n:counts[0], stage:1, q:"", order:[], picked:[], up:[]}; }
    const n = D.n, labels = n === 3 && d.draw.labels3 ? d.draw.labels3 : d.draw.labels;
    const w = el("div", "ln-draw ln-flow ln-st" + D.stage);
    const head = el("div", "ln-dinfo"); head.append(el("div", "h-eyebrow", u(d.draw.title)));
    if(window.DTDrawSteps) head.appendChild(window.DTDrawSteps(D.stage, [u("stAsk"), u("stChoose"), u("stReveal"), u("stRead")]));
    w.appendChild(head);
    if(D.stage === 1){
      head.appendChild(el("p", null, u(n === 3 && d.draw.lead3 ? d.draw.lead3 : d.draw.lead)));
      const row = el("div", "ln-ask");
      if(counts.length > 1){ const sg = el("div", "seg"); counts.forEach(k => { const b = el("button", null, k === 1 ? u("oneCard") : fill(u("nCards"), {n:k})); b.type = "button"; b.setAttribute("aria-pressed", k === n ? "true" : "false"); b.onclick = () => { D.n = k; redraw(); }; sg.appendChild(b); }); row.appendChild(sg); }
      const qi = el("input", "ln-q"); qi.type = "text"; qi.placeholder = u("qPh"); qi.value = D.q; qi.setAttribute("aria-label", u("qPh")); qi.oninput = () => { D.q = qi.value; };
      const go = el("button", "pill", u("start")); go.type = "button";
      go.onclick = () => { const pool = d.cards.map(c => c.id), order = []; while(pool.length) order.push(pool.splice(rand(pool.length), 1)[0]); Object.assign(D, {q:qi.value.trim(), order, picked:[], up:[], stage:2}); redraw(); };
      qi.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); go.click(); } };
      row.append(qi, go); w.appendChild(row);
      return w;
    }
    if(D.q) w.appendChild(el("p", "ln-qshow", "“" + D.q + "”"));
    /* the places for the cards */
    const table = el("div", "ln-table n" + n);
    for(let i = 0; i < n; i++){
      const id = D.picked[i], slot = el("div", "ln-slot");
      if(id){
        const isUp = D.up.includes(i), info = d.info(id, L);
        const c = el("button", "ln-card" + (isUp ? " up" : "")); c.type = "button";
        c.innerHTML = `<span class="ln-spin"><span class="ln-side ln-front"><img alt="" draggable="false"></span><span class="ln-side ln-back"><img alt="" draggable="false"></span></span><i class="tr-flash" aria-hidden="true"></i>`;
        c.querySelector(".ln-front img").src = faceOf(d, id, L); c.querySelector(".ln-back img").src = backOf(d);
        c.setAttribute("aria-label", (labels ? u(labels[i]) + ": " : "") + (isUp ? info.name : u("faceDown")));
        if(D.stage === 3 && !isUp) c.onclick = () => turn(c, i);
        slot.appendChild(c);
      } else slot.appendChild(el("div", "ln-empty", String(i + 1)));
      if(labels) slot.appendChild(el("small", "ln-lab", u(labels[i])));
      if(D.stage === 4 && id){ const info = d.info(id, L); slot.append(el("b", "ln-name", info.name)); if(info.mean) slot.appendChild(el("p", "ln-mean", info.mean)); }
      table.appendChild(slot);
    }
    w.appendChild(table);
    function turn(c, i){
      if(D.up.includes(i)) return; D.up.push(i); c.classList.add("up"); c.onclick = null;
      if(!fast()){ c.classList.add("flash"); setTimeout(() => c.classList.remove("flash"), 900); }
      if(D.up.length === n){ D.stage = 4; setTimeout(redraw, fast() ? 30 : 1000); }
    }
    if(D.stage === 2){
      const left = n - D.picked.length;
      const bar = el("div", "tr-bar tr-pick"); const dots = el("span", "tr-dots"); dots.setAttribute("aria-hidden", "true");
      for(let i = 0; i < n; i++) dots.appendChild(el("i", i < D.picked.length ? "f" : ""));
      const lv = el("span", null, fill(u("left"), {n:left})); lv.setAttribute("aria-live", "polite");
      bar.append(el("b", null, n === 1 ? u("chooseOne") : fill(u("chooseN"), {n})), dots, lv);
      const auto = el("button", "chip", u("drawRest")); auto.type = "button";
      auto.onclick = () => { const free = D.order.filter(id => !D.picked.includes(id)); while(D.picked.length < n) D.picked.push(free.splice(rand(free.length), 1)[0]); D.stage = 3; redraw(); };
      bar.appendChild(auto); w.appendChild(bar);
      /* the whole deck at once, face down, in fanned rows */
      const per = 12, fan = el("div", "fan ln-fan"); let row;
      D.order.forEach((id, k) => {
        const c = k % per; if(!c){ row = el("div", "fan-row"); fan.appendChild(row); }
        const b = el("button", "fan-card" + (D.picked.includes(id) ? " gone" : "")); b.type = "button";
        const kk = (c - (per - 1) / 2) / ((per - 1) / 2);
        b.style.setProperty("--k", kk.toFixed(3)); b.style.setProperty("--c", c); b.style.setProperty("--n", per);
        b.setAttribute("aria-label", fill(u("faceDownN"), {n:k + 1}));
        const im = el("img"); im.src = backOf(d); im.alt = ""; im.draggable = false; b.appendChild(im);
        b.onpointerdown = () => { fan.querySelectorAll(".lift").forEach(x => x.classList.remove("lift")); b.classList.add("lift"); };
        b.onclick = () => { if(D.picked.length >= n || D.picked.includes(id)) return; D.picked.push(id); if(D.picked.length === n) D.stage = 3; redraw(); };
        row.appendChild(b);
      });
      w.appendChild(fan);
    } else if(D.stage === 3){
      const bar = el("div", "tr-bar tr-wait"); const h = el("div", "tr-hint"); h.append(el("b", null, u("waiting")), el("span", null, u("breath")));
      const all = el("button", "btn ghost", u("turnAll")); all.type = "button";
      all.onclick = () => { all.disabled = true; w.querySelectorAll(".ln-card:not(.up)").forEach((c, j) => { const i = [...table.querySelectorAll(".ln-card")].indexOf(c); setTimeout(() => turn(c, i), fast() ? 0 : j * 320); }); };
      bar.append(h, all); w.appendChild(bar);
    } else if(D.stage === 4){
      if(d.draw.tip) w.appendChild(el("p", "note", u(d.draw.tip)));
      const again = el("button", "chip", "↺ " + u("newDraw")); again.type = "button"; again.onclick = () => { Object.assign(D, {stage:1, picked:[], up:[], order:[]}); redraw(); };
      const act = el("div", "tr-actions"); act.appendChild(again); w.appendChild(act);
    }
    if(D.stage === 2 || D.stage === 3){ const rs = el("button", "linkbtn", "↺ " + u("newDraw")); rs.type = "button"; rs.onclick = () => { Object.assign(D, {stage:1, picked:[], up:[], order:[]}); redraw(); }; w.appendChild(rs); }
    return w;
  }
  /* Today's card for a COLLECT deck: back first, fast turns showing only a glow, a flash, then the face. */
  function daily(ctx, d, L, u, el, redraw){
    const w = el("div", "ln-daily"); const day = ctx.today(); const vis = ctx.isVisitor();
    const st = load(d); const claim = vis ? null : st.claims[day]; const id = claim ? claim.id : pickFor(d, day, st);
    const card = el("div", "ln-dcard" + (claim ? "" : " hidden"));
    const btn = el("button", "ln-dbtn"); btn.type = "button";
    btn.innerHTML = `<div class="ln-spin"><div class="ln-side ln-front"><img alt="" draggable="false"></div><div class="ln-side ln-back"><img alt="" draggable="false"></div></div><i class="ln-flash" aria-hidden="true"></i>`;
    btn.querySelector(".ln-back img").src = backOf(d); if(claim) btn.querySelector(".ln-front img").src = faceOf(d, id, L);
    card.appendChild(btn);
    const info = el("div", "ln-dinfo"); info.appendChild(el("div", "h-eyebrow", u("draw_" + d.type)));
    if(vis){ btn.disabled = true; btn.setAttribute("aria-label", u("visitor")); info.append(el("p", null, u("visitor"))); }
    else if(!claim){ btn.setAttribute("aria-label", u("tap")); info.append(el("p", null, u("tap"))); btn.onclick = () => reveal(d, day, id, card, btn, ctx, redraw); }
    else { const x = d.info(id, L); btn.setAttribute("aria-label", x.name); btn.onclick = () => { V.sel = id; redraw(); };
      info.append(el("h3", "ln-dname", x.name), el("div", "dc-status " + (claim.dup ? "dup" : "new"), claim.dup ? u("isDup") : u("isNew")));
      if(x.kw) info.appendChild(el("p", "ln-kw", x.kw)); if(x.mean) info.appendChild(el("p", "ln-mean", x.mean)); info.appendChild(el("p", "note", u("tomorrow") + " " + u("local"))); }
    w.append(card, info); return w;
  }
  function reveal(d, day, id, card, btn, ctx, redraw){
    const st = load(d); if(st.claims[day]) return;
    const dup = st.collected.includes(id); st.claims[day] = {id, dup, at:Date.now()}; if(!dup) st.collected.push(id); save(d, st);
    btn.disabled = true; btn.querySelector(".ln-front img").src = faceOf(d, id, ctx.lang());
    if(ctx.reduced()){ card.classList.remove("hidden"); setTimeout(redraw, 50); return; }
    card.classList.add("spinning");
    setTimeout(() => card.classList.add("flash"), 1800);
    setTimeout(() => { card.classList.remove("spinning", "hidden"); card.classList.add("revealing"); }, 2000);
    setTimeout(() => { V.sel = id; redraw(); }, 2900);
  }

  window.DTLine = {star, dot, esc, face, back, ring, register, decks:DECKS, faceOf:(id, deckId, L) => faceOf(DECKS[deckId], id, L), backOf:deckId => backOf(DECKS[deckId]),
    owned:(deckId, ctx) => owned(DECKS[deckId], ctx), tile, renderType, renderDeck, reset, state:V, text:txt, ui, fill,
    drawFlow:(ctx, deckId) => drawFlow(ctx, DECKS[deckId]), drawLink:(ctx, deckId) => drawLink(ctx, DECKS[deckId])};
})();
