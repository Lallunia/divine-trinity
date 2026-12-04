/* Divine Trinity · Lenormand deck ("Celestial Lenormand", 36 cards).
   All artwork here is original and drawn in code (line art in the site's prism colours): no real or scanned cards.
   Collecting: one free Lenormand card a day (same idea as the daily tarot card); visitors only browse.
   Saved in localStorage "dt.lenormand" = {collected:[ids], claims:{day:{id, dup, at}}}.
   Words: lenormand-text.js (en, th, zh) and lenormand-text-zht.js (generated). Opened from My Deck Collection (index.html, pDeck). */
(function(){
  "use strict";
  // traditional playing-card inserts, in card order 1–36
  const PLAY = ["9♥","6♦","10♠","K♥","7♥","K♣","Q♣","9♦","Q♠","J♦","J♣","7♦","J♠","9♣","10♣","6♥","Q♥","10♥","6♠","8♠","8♣","Q♦","7♣","J♥","A♣","10♦","7♠","A♥","A♠","K♠","A♦","8♥","8♦","K♦","9♠","6♣"];
  const CARDS = PLAY.map((p, i) => ({id:"L" + String(i + 1).padStart(2, "0"), n:i + 1, play:p}));
  const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));

  const star = (cx, cy, R, r, n) => { let d = ""; for(let i = 0; i < n * 2; i++){ const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r : R; d += (i ? "L" : "M") + (cx + Math.cos(a) * q).toFixed(1) + " " + (cy + Math.sin(a) * q).toFixed(1); } return `<path d="${d}Z"/>`; };
  const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 1.8}" class="f"/>`;
  /* One symbol per card, drawn on a 100×100 grid with strokes only. */
  const ICON = [
    /* 1 Rider */ `<path d="M30 84V52a20 20 0 0 1 40 0v32M38 84V52a12 12 0 0 1 24 0v32M30 84h8M62 84h8"/>${dot(34,62,1.4)}${dot(34,72,1.4)}${dot(66,62,1.4)}${dot(66,72,1.4)}<path d="M8 44h14M4 54h16M10 64h12" class="t"/>`,
    /* 2 Clover */ `<circle cx="50" cy="32" r="11"/><circle cx="37" cy="51" r="11"/><circle cx="63" cy="51" r="11"/><path d="M50 50q3 18 12 36"/>${star(76,24,5,1.8,4)}`,
    /* 3 Ship */ `<path d="M16 64h68l-10 16H26z"/><path d="M50 64V16M50 22l24 36H50M50 30L32 58h18M50 16l9 3-9 3"/><path d="M10 88q6-4 12 0t12 0 12 0 12 0 12 0 12 0 12 0" class="t"/>`,
    /* 4 House */ `<path d="M22 48l28-24 28 24"/><path d="M30 42v40h40V42"/><path d="M44 82V66h12v16"/><rect x="34" y="50" width="9" height="9"/><rect x="57" y="50" width="9" height="9"/><path d="M62 34V24h6v15"/>`,
    /* 5 Tree */ `<path d="M30 58a12 12 0 0 1 4-22 16 16 0 0 1 32 0 12 12 0 0 1 4 22z"/><path d="M50 86V58M50 70l-9-8M50 66l9-8M40 86h20"/>`,
    /* 6 Clouds */ `<path d="M20 62a10 10 0 0 1 4-19 14 14 0 0 1 26-5 11 11 0 0 1 17 10 8 8 0 0 1 0 14z"/><path d="M46 82a7 7 0 0 1 3-13 10 10 0 0 1 19-2 8 8 0 0 1 10 15z" class="t"/><path d="M34 70l-4 8M42 70l-4 8"/>`,
    /* 7 Snake */ `<path d="M26 86c44 0 46-22 24-24S28 42 48 38s22-10 12-20"/><circle cx="58" cy="15" r="4.5"/><path d="M62 12l4-4M62 12l5 0"/>`,
    /* 8 Coffin */ `<path d="M42 12h16l10 20-8 56H40l-8-56z"/><path d="M50 32v26M42 41h16"/>`,
    /* 9 Bouquet */ `<path d="M50 84L38 52M50 84V44M50 84l12-32"/><circle cx="37" cy="45" r="8"/><circle cx="50" cy="35" r="8"/><circle cx="63" cy="45" r="8"/>${dot(37,45)}${dot(50,35)}${dot(63,45)}<path d="M50 70q-12-8-12 3 6 2 12-3zM50 70q12-8 12 3-6 2-12-3z"/>`,
    /* 10 Scythe */ `<path d="M30 90L64 18"/><path d="M64 18Q40 8 18 28q22-8 42-1"/><path d="M40 68l12 5"/>`,
    /* 11 Whip */ `<path d="M24 86l18-28"/><path d="M42 58c16-18 38-12 28 2-8 10-20 0-8-14 8-10 20-14 22-24"/><path d="M22 84l6 4"/>`,
    /* 12 Birds */ `<path d="M18 42q10-12 18 0 8-12 18 0"/><path d="M46 64q10-12 18 0 8-12 18 0"/><path d="M14 82q20-6 40 0t36-2" class="t"/>`,
    /* 13 Child */ `<circle cx="50" cy="32" r="9"/><path d="M50 42L36 76h28z"/><path d="M43 54l-11 6M57 54l11 6M44 76v8M56 76v8"/>${star(50,12,4.5,1.6,4)}`,
    /* 14 Fox */ `<path d="M26 30l12 24 12 24 12-24 12-24-16 12H42z"/><path d="M33 38l7 9M67 38l-7 9"/>${dot(42,54)}${dot(58,54)}${dot(50,72,2.2)}`,
    /* 15 Bear */ `<circle cx="31" cy="34" r="8"/><circle cx="69" cy="34" r="8"/><circle cx="50" cy="56" r="22"/><ellipse cx="50" cy="64" rx="9" ry="7"/>${dot(50,61,2.4)}${dot(42,51,2)}${dot(58,51,2)}`,
    /* 16 Stars */ `${star(50,46,26,9,8)}${star(20,22,6,2,4)}${star(80,76,6,2,4)}${star(78,20,4,1.5,4)}${star(22,78,4,1.5,4)}`,
    /* 17 Stork */ `<ellipse cx="44" cy="52" rx="16" ry="9" transform="rotate(-18 44 52)"/><path d="M57 45q8-14 3-25"/><circle cx="60" cy="17" r="4"/><path d="M64 17l16 6M43 60l-2 26M49 60l3 26M29 58l-9 5"/>`,
    /* 18 Dog */ `<path d="M34 30q16-8 28 4l14 12q4 8-4 10H62q-2 14-14 18-14 0-16-14z"/><path d="M38 32q-12 8-8 26 6-6 10-18"/>${dot(54,40,2)}${dot(76,50,2.4)}<path d="M36 68q10 10 22 2"/>`,
    /* 19 Tower */ `<path d="M38 86V30h24v56"/><path d="M36 30V20h6v5h5v-5h6v5h5v-5h6v10"/><path d="M46 52v-8a4 4 0 0 1 8 0v8zM45 86V74a5 5 0 0 1 10 0v12M26 86h48"/>`,
    /* 20 Garden */ `<circle cx="28" cy="58" r="9"/><circle cx="72" cy="58" r="9"/><circle cx="50" cy="44" r="13"/><path d="M28 67v19M72 67v19M50 57v29M14 86h72"/>${dot(39,80,1.6)}${dot(61,80,1.6)}${dot(18,76,1.4)}${dot(82,76,1.4)}`,
    /* 21 Mountain */ `<path d="M10 82l30-52 16 26 10-14 24 40z"/><path d="M32 44l8 5 6-6M62 48l4 4 5-4"/>`,
    /* 22 Crossroads */ `<path d="M50 90V58L26 20M50 58l24-38"/><path d="M42 90l-2-6M58 90l2-6" class="t"/>${star(26,16,5,1.8,4)}${star(74,16,5,1.8,4)}<path d="M50 58l-6-4M50 58l6-4" class="t"/>`,
    /* 23 Mice */ `<ellipse cx="48" cy="62" rx="22" ry="12"/><circle cx="60" cy="48" r="7"/>${dot(66,58,1.6)}${dot(71,62,1.6)}<path d="M26 62q-14-4-10-18 4-8 12-4M40 74l-2 6M56 74l2 6"/>`,
    /* 24 Heart */ `<path d="M50 80C20 60 18 34 36 30c8-2 14 4 14 10 0-6 6-12 14-10 18 4 16 30-14 50z"/><path d="M50 70C34 58 30 44 38 40" class="t"/>`,
    /* 25 Ring */ `<circle cx="50" cy="62" r="20"/><circle cx="50" cy="62" r="14" class="t"/><path d="M42 40l4-7h8l4 7-8 8z"/><path d="M42 40h16" class="t"/>`,
    /* 26 Book */ `<path d="M50 32q-14-8-30-4v48q16-4 30 4 14-8 30-4V28q-16-4-30 4v48"/><path d="M27 42h15M27 50h15M27 58h12M58 42h15M58 50h15M58 58h12" class="t"/>`,
    /* 27 Letter */ `<rect x="18" y="32" width="64" height="42" rx="2"/><path d="M18 32l32 25 32-25"/><circle cx="50" cy="57" r="5"/>`,
    /* 28 Man */ `<circle cx="50" cy="34" r="11"/><path d="M24 84q2-30 26-32 24 2 26 32"/><path d="M45 53l5 9 5-9"/>${star(80,18,5,1.8,4)}`,
    /* 29 Woman */ `<circle cx="50" cy="34" r="11"/><path d="M39 30q-4 22-10 28M61 30q4 22 10 28"/><path d="M28 84q2-26 22-30 20 4 22 30"/><path d="M78 12a8 8 0 1 0 6 12 6 6 0 1 1-6-12z"/>`,
    /* 30 Lily */ `<path d="M50 88V50"/><path d="M50 50Q38 30 50 14q12 16 0 36M50 50Q30 44 22 30q18 0 28 20M50 50q20-6 28-20-18 0-28 20"/><path d="M50 74q-12-6-16-16M50 78q12-6 16-16"/>`,
    /* 31 Sun */ `<circle cx="50" cy="50" r="14"/>${Array.from({length:12}, (_, i) => { const a = i * Math.PI / 6, r1 = 20, r2 = i % 2 ? 27 : 32; return `<path d="M${(50 + Math.cos(a) * r1).toFixed(1)} ${(50 + Math.sin(a) * r1).toFixed(1)}L${(50 + Math.cos(a) * r2).toFixed(1)} ${(50 + Math.sin(a) * r2).toFixed(1)}"/>`; }).join("")}`,
    /* 32 Moon */ `<path d="M58 18a32 32 0 1 0 0 64 26 26 0 1 1 0-64z"/>${star(74,34,5,1.8,4)}${star(80,58,3.5,1.3,4)}`,
    /* 33 Key */ `<circle cx="50" cy="26" r="12"/><circle cx="50" cy="26" r="5" class="t"/><path d="M50 38v48M50 72h10v5M50 81h12v5"/>`,
    /* 34 Fish */ `<path d="M16 50q24-24 50 0-26 24-50 0z"/><path d="M66 50l16-14v28z"/>${dot(29,47,2)}<path d="M40 42q4 8 0 16M48 40q4 10 0 20" class="t"/>`,
    /* 35 Anchor */ `<circle cx="50" cy="18" r="6"/><path d="M50 24v58M38 34h24M22 60q4 22 28 22t28-22M17 65l5-7 7 4M83 65l-5-7-7 4"/>`,
    /* 36 Cross */ `<path d="M44 14h12v20h16v12H56v40H44V46H28V34h16z"/>`
  ];

  const isRed = p => /[♥♦]/.test(p);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  const DEFS = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8EDFE8"/><stop offset=".5" stop-color="#A8B8FF"/><stop offset="1" stop-color="#E8B4EE"/></linearGradient>
    <radialGradient id="h" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#2A2F5C"/><stop offset=".6" stop-color="#121427"/><stop offset="1" stop-color="#07080F"/></radialGradient>
    <radialGradient id="o"><stop offset="0" stop-color="#A8B8FF" stop-opacity=".28"/><stop offset="1" stop-color="#A8B8FF" stop-opacity="0"/></radialGradient>`;
  const SKY = [[24,70,.9],[178,30,1.1],[170,120,.8],[30,150,1],[186,206,.9],[16,230,.8],[60,22,.7],[140,250,.7],[100,60,.6],[44,210,.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".6"/>`).join("");
  const svgUri = s => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  const cache = {};
  /* Card face: number, playing-card insert, the symbol in a glowing orbit, the name. 200×300. */
  function face(id, lang){
    const c = byId[id]; const k = id + "|" + lang; if(cache[k]) return cache[k];
    const name = (txt(lang).cards[c.n - 1] || [])[0] || "";
    const pc = isRed(c.play) ? "#F2B3E4" : "#BFD0FF";
    const fs = name.length > 12 ? 14 : 17;
    const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs>${DEFS}</defs>
      <rect width="200" height="300" rx="14" fill="url(#h)"/>${SKY}
      <rect x="5" y="5" width="190" height="290" rx="11" fill="none" stroke="url(#g)" stroke-width="2"/>
      <rect x="12" y="12" width="176" height="276" rx="7" fill="none" stroke="url(#g)" stroke-opacity=".35"/>
      <circle cx="100" cy="140" r="78" fill="url(#o)"/>
      <circle cx="100" cy="140" r="66" fill="none" stroke="url(#g)" stroke-opacity=".35" stroke-dasharray="1.5 5"/>
      <ellipse cx="100" cy="140" rx="86" ry="24" fill="none" stroke="url(#g)" stroke-opacity=".22" transform="rotate(-20 100 140)"/>
      <text x="26" y="40" font-family="Cormorant Garamond,Georgia,serif" font-size="22" fill="#E9ECF3">${c.n}</text>
      <g transform="translate(150 22)"><rect width="32" height="40" rx="4" fill="rgba(255,255,255,.06)" stroke="${pc}" stroke-opacity=".7"/>
        <text x="16" y="18" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="${pc}">${esc(c.play.slice(0, -1))}</text>
        <text x="16" y="33" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="${pc}">${c.play.slice(-1)}</text></g>
      <g transform="translate(40 80) scale(1.2)" fill="none" stroke="url(#g)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <style>.t{stroke-opacity:.55;stroke-width:1.6}.f{fill:#E9ECF3;stroke:none}</style>${ICON[c.n - 1]}</g>
      <path d="M40 238h120" stroke="url(#g)" stroke-opacity=".4"/>
      <text x="100" y="264" text-anchor="middle" font-family="Cormorant Garamond,Georgia,'Noto Sans Thai','Noto Serif SC',serif" font-size="${fs}" letter-spacing="${lang === "en" ? 2 : 0}" fill="#E9ECF3">${esc(lang === "en" ? name.toUpperCase() : name)}</text>
      <text x="100" y="282" text-anchor="middle" font-family="Georgia,serif" font-size="7.5" letter-spacing="3" fill="#A8B8FF" fill-opacity=".8">CELESTIAL LENORMAND</text></svg>`;
    return cache[k] = svgUri(s);
  }
  /* Card back: 36 points of light (one per card) in a circle of orbits. */
  function back(){
    if(cache.back) return cache.back;
    let dots = ""; for(let i = 0; i < 36; i++){ const r = i % 2 ? 52 : 60, a = i * Math.PI / 18; dots += `<circle cx="${(100 + Math.cos(a) * r).toFixed(1)}" cy="${(150 + Math.sin(a) * r).toFixed(1)}" r="${i % 9 === 0 ? 2.4 : 1.3}" fill="#E9ECF3" opacity="${i % 9 === 0 ? .95 : .6}"/>`; }
    const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs>${DEFS}</defs>
      <rect width="200" height="300" rx="14" fill="url(#h)"/>${SKY}
      <rect x="5" y="5" width="190" height="290" rx="11" fill="none" stroke="url(#g)" stroke-width="2"/>
      <rect x="12" y="12" width="176" height="276" rx="7" fill="none" stroke="url(#g)" stroke-opacity=".35"/>
      <rect x="20" y="20" width="160" height="260" rx="4" fill="none" stroke="url(#g)" stroke-opacity=".18" stroke-dasharray="2 4"/>
      <circle cx="100" cy="150" r="84" fill="url(#o)"/>
      <g fill="none" stroke="url(#g)"><circle cx="100" cy="150" r="70" stroke-opacity=".4"/><circle cx="100" cy="150" r="44" stroke-opacity=".3" stroke-dasharray="1.5 4"/>
        <ellipse cx="100" cy="150" rx="88" ry="26" stroke-opacity=".25" transform="rotate(-24 100 150)"/><ellipse cx="100" cy="150" rx="88" ry="26" stroke-opacity=".25" transform="rotate(24 100 150)"/></g>${dots}
      <g fill="none" stroke="url(#g)" stroke-width="1.8" stroke-linejoin="round">${star(100,150,22,6,4)}${star(100,150,12,4,4).replace("<path", '<path transform="rotate(45 100 150)"')}</g>
      <circle cx="100" cy="150" r="3" fill="#fff"/>
      <g fill="url(#g)">${star(100,40,6,2,4)}${star(100,260,6,2,4)}</g></svg>`;
    return cache.back = svgUri(s);
  }

  /* ---- words ---- */
  const TX = () => window.DTLenormandText || {};
  function txt(lang){ const all = TX(); return all[lang] || all[lang === "zht" ? "zh" : "en"] || all.en; }
  const ui = (lang, k) => (txt(lang).ui || {})[k] ?? TX().en.ui[k];
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, x) => o[x] ?? "");

  /* ---- collection (device-local, like the daily tarot card) ---- */
  const KEY = "dt.lenormand";
  function load(){ try{ const v = JSON.parse(localStorage.getItem(KEY)); if(v && Array.isArray(v.collected)) return Object.assign({claims:{}}, v); }catch(e){} return {collected:[], claims:{}}; }
  function save(st){ try{ localStorage.setItem(KEY, JSON.stringify(st)); }catch(e){} }
  function hash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* same card all day; cards you don't have weigh 3, cards you have weigh 1 */
  function pickFor(day, st){
    if(st.claims[day]) return st.claims[day].id;
    let x = hash("lenormand|" + day) || 1; const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
    const pool = CARDS.map(c => ({id:c.id, w:st.collected.includes(c.id) ? 1 : 3}));
    let r = rnd() * pool.reduce((a, b) => a + b.w, 0);
    for(const p of pool){ r -= p.w; if(r <= 0) return p.id; } return pool[pool.length - 1].id;
  }
  function owned(ctx){ return ctx.isVisitor() ? [] : load().collected.filter(id => byId[id]); }

  /* ---- My Deck Collection: Lenormand decks (step 2) and the deck itself (step 3) ---- */
  const V = {deck:null, filter:"all", sel:null};
  function render(box, ctx){
    const L = ctx.lang(), u = k => ui(L, k), el = ctx.el;
    const own = new Set(owned(ctx)), nOwn = own.size, total = CARDS.length, pct = Math.round(nOwn / total * 100);
    const redraw = (top) => { ctx.rerender(); if(top) ctx.scrollTop(); };
    const crumb = (label, fn) => { const b = el("button", "dk-crumb", "← " + label); b.type = "button"; b.onclick = () => { fn(); redraw(true); }; return b; };
    const img = (src, alt) => { const f = el("div", "deck-thumb-face ln-face"); const i = el("img"); i.alt = alt || ""; i.loading = "lazy"; i.decoding = "async"; i.src = src; f.appendChild(i); return f; };
    const bar = () => { const b = el("div", "dk-bar"); const s = el("span"); s.style.width = pct + "%"; b.appendChild(s); return b; };
    if(!V.deck){
      box.append(crumb(u("types"), () => ctx.toTypes()), el("h2", "dk-h", u("title")), el("p", "dk-lead", u("decksLead")));
      const g = el("div", "dk-shelf");
      const t1 = el("button", "dk-tile ln-tile"); t1.type = "button"; t1.onclick = () => { V.deck = "cl"; V.sel = null; redraw(true); };
      const fan = el("div", "dk-fan"); const ids = [...own].slice(0, 3);
      (ids.length ? ids : ["BACK"]).forEach(id => { const s = el("div", "dk-fan-card"); s.appendChild(img(id === "BACK" ? back() : face(id, L))); fan.appendChild(s); });
      if(fan.children.length === 1) fan.classList.add("one");
      t1.append(el("div", "dk-ring"), fan, el("h3", null, u("deck")), el("div", "dk-ed", u("deckEd")), bar(), el("div", "dk-meta", fill(u("count"), {n:nOwn, t:total})), el("span", "dk-open", u("openDeck") + " →"));
      const t2 = el("div", "dk-tile soon"); const gh = el("div", "dk-fan"); gh.appendChild(el("div", "dk-ghost", "✧"));
      t2.append(el("div", "dk-ring"), gh, el("h3", null, u("more")), el("div", "dk-ed", u("moreEd")), el("span", "tag soft", u("soon")));
      g.append(t1, t2); box.appendChild(g); return;
    }
    box.appendChild(crumb(u("title"), () => { V.deck = null; V.sel = null; }));
    const top = el("div", "dk-top"); const tt = el("div"); tt.append(el("h2", "dk-h", u("deck")), el("p", "dk-lead", u("deckEd")));
    const st = el("div", "dk-stats"); [[nOwn, "have"], [total - nOwn, "miss"], [pct + "%", "done"]].forEach(([n, l]) => { const s = el("div", "dk-stat"); s.append(el("b", null, String(n)), el("small", null, u(l))); st.appendChild(s); });
    top.append(tt, st); box.appendChild(top);
    box.appendChild(daily(ctx, L, u, el, redraw));
    const fbar = el("div", "deck-bar"); const f1 = el("div", "seg");
    [["all","all"],["own","own"],["miss","missing"]].forEach(([v, l]) => { const b = el("button", null, u(l)); b.type = "button"; b.setAttribute("aria-pressed", V.filter === v ? "true" : "false"); b.onclick = () => { V.filter = v; redraw(); }; f1.appendChild(b); });
    fbar.appendChild(f1); box.append(fbar, el("p", "dk-legend", u("legend")));
    const lay = el("div", "deck-lay"); const col = el("div", "dk-cards ln-cards");
    const list = CARDS.filter(c => V.filter === "all" || (V.filter === "own") === own.has(c.id));
    const hd = el("div", "dk-group"); hd.append(el("span", null, u("deck")), el("span", null, nOwn + " / " + total)); col.appendChild(hd);
    const g = el("div", "uni-deck");
    list.forEach(c => {
      const has = own.has(c.id), name = txt(L).cards[c.n - 1][0];
      const slot = el("button", "deck-thumb" + (has ? " own" : " miss") + (V.sel === c.id ? " sel" : "")); slot.type = "button"; slot.setAttribute("aria-label", has ? c.n + " · " + name : u("hidden"));
      slot.appendChild(img(has ? face(c.id, L) : back()));
      slot.onclick = () => { V.sel = c.id; redraw(); requestAnimationFrame(() => { const d = document.querySelector(".deck-detail"); d && matchMedia("(max-width:899px)").matches && d.scrollIntoView({block:"start", behavior:"smooth"}); }); };
      const cell = el("div", "dk-cell"); cell.append(slot, el("div", "dk-name", has ? name : "? ? ?")); g.appendChild(cell);
    });
    col.appendChild(g); if(!list.length) col.appendChild(el("p", null, u("none")));
    lay.appendChild(col);
    const sel = byId[V.sel];
    if(sel){
      const has = own.has(sel.id), d = el("div", "deck-detail");
      const big = el("div", "deck-big"); big.appendChild(img(has ? face(sel.id, L) : back(), has ? txt(L).cards[sel.n - 1][0] : u("hidden"))); d.appendChild(big);
      if(has){ const [name, kw, mean] = txt(L).cards[sel.n - 1];
        d.append(el("h3", null, name), ctx.dl([[u("no"), String(sel.n)], [u("play"), sel.play], [u("kw"), kw]]), el("b", "ln-mh", u("mean")), el("p", "ln-mean", mean)); }
      else d.append(el("h3", null, "? ? ?"), ctx.dl([[u("no"), String(sel.n)]]), el("p", "note", u("locked")));
      lay.appendChild(d);
    } else { const d = el("div", "deck-detail empty"); d.append(el("p", null, u("pick")), el("b", "ln-mh", u("how")), el("p", "note", u("howT"))); lay.appendChild(d); }
    box.appendChild(lay);
  }
  /* Today's Lenormand card: back first, a few fast turns showing only a glow, a flash, then the face. */
  function daily(ctx, L, u, el, redraw){
    const w = el("div", "ln-daily"); const day = ctx.today(); const vis = ctx.isVisitor();
    const st = load(); const claim = vis ? null : st.claims[day]; const id = claim ? claim.id : pickFor(day, st);
    const card = el("div", "ln-dcard" + (claim ? "" : " hidden"));
    const btn = el("button", "ln-dbtn"); btn.type = "button";
    btn.innerHTML = `<div class="ln-spin"><div class="ln-side ln-front"><img alt="" draggable="false"></div><div class="ln-side ln-back"><img alt="" draggable="false"></div></div><i class="ln-flash" aria-hidden="true"></i>`;
    btn.querySelector(".ln-back img").src = back(); if(claim) btn.querySelector(".ln-front img").src = face(id, L);
    card.appendChild(btn);
    const info = el("div", "ln-dinfo"); info.appendChild(el("div", "h-eyebrow", u("draw")));
    if(vis){ btn.disabled = true; btn.setAttribute("aria-label", u("visitor")); info.append(el("p", null, u("visitor"))); }
    else if(!claim){ btn.setAttribute("aria-label", u("tap")); info.append(el("p", null, u("tap"))); btn.onclick = () => reveal(day, id, card, btn, ctx, redraw); }
    else { const [name, kw, mean] = txt(L).cards[byId[id].n - 1]; btn.setAttribute("aria-label", name); btn.onclick = () => { V.sel = id; redraw(); };
      info.append(el("h3", "ln-dname", byId[id].n + " · " + name), el("div", "dc-status " + (claim.dup ? "dup" : "new"), claim.dup ? u("isDup") : u("isNew")), el("p", "ln-kw", kw), el("p", "ln-mean", mean), el("p", "note", u("tomorrow") + " " + u("local"))); }
    w.append(card, info); return w;
  }
  function reveal(day, id, card, btn, ctx, redraw){
    const st = load(); if(st.claims[day]) return;
    const dup = st.collected.includes(id); st.claims[day] = {id, dup, at:Date.now()}; if(!dup) st.collected.push(id); save(st);
    btn.disabled = true; btn.querySelector(".ln-front img").src = face(id, ctx.lang());
    if(ctx.reduced()){ card.classList.remove("hidden"); setTimeout(redraw, 50); return; }
    card.classList.add("spinning");
    setTimeout(() => card.classList.add("flash"), 1800);
    setTimeout(() => { card.classList.remove("spinning", "hidden"); card.classList.add("revealing"); }, 2000);
    setTimeout(() => { V.sel = id; redraw(); }, 2900);
  }
  function reset(){ V.deck = null; V.sel = null; V.filter = "all"; }

  window.DTLenormand = {cards:CARDS, byId, face, back, render, reset, owned, text:txt, ui};
})();
