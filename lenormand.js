/* Divine Trinity · Lenormand ("Celestial Lenormand", 36 cards) for the line-art engine in linecards.js.
   Original artwork drawn in code: no real or scanned cards. Words: cards-text.js (DTCardsText.<lang>.lenormand). */
(function(){
  "use strict";
  const DTLine = window.DTLine; if(!DTLine) return;
  const {star, dot, ring} = DTLine;
  // traditional playing-card inserts, in card order 1–36
  const PLAY = ["9♥","6♦","10♠","K♥","7♥","K♣","Q♣","9♦","Q♠","J♦","J♣","7♦","J♠","9♣","10♣","6♥","Q♥","10♥","6♠","8♠","8♣","Q♦","7♣","J♥","A♣","10♦","7♠","A♥","A♠","K♠","A♦","8♥","8♦","K♦","9♠","6♣"];
  /* Bow (2026-12-05): same style as the common cards. FREE = every card open for everyone, not in any daily draw. */
  const FREE = true;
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
  const words = (L) => { const t = DTLine.text(L); return t.lenormand || DTLine.text("en").lenormand; };
  DTLine.register({
    id:"lenormand", type:"lenormand", free:FREE,
    name:L => DTLine.ui(L, "lnDeck"), ed:L => DTLine.ui(L, "lnDeckEd"),
    cards:PLAY.map((p, i) => ({id:"L" + String(i + 1).padStart(2, "0"), n:i + 1, play:p})),
    showcase:["L01","L24","L16"],
    face(id, L){ const c = this.byId[id], nm = words(L)[c.n - 1][0];
      return DTLine.face({num:c.n, corner:{top:c.play.slice(0, -1), bottom:c.play.slice(-1), color:/[♥♦]/.test(c.play) ? "#F2B3E4" : "#BFD0FF"}, icon:ICON[c.n - 1], name:nm, caps:L === "en", label:"CELESTIAL LENORMAND"}); },
    back(){ return DTLine.back(`<g fill="none" stroke="url(#g)"><circle cx="100" cy="150" r="70" stroke-opacity=".4"/><circle cx="100" cy="150" r="44" stroke-opacity=".3" stroke-dasharray="1.5 4"/>
        <ellipse cx="100" cy="150" rx="88" ry="26" stroke-opacity=".25" transform="rotate(-24 100 150)"/><ellipse cx="100" cy="150" rx="88" ry="26" stroke-opacity=".25" transform="rotate(24 100 150)"/></g>${ring(36, 52, 60, 9)}
      <g fill="none" stroke="url(#g)" stroke-width="1.8" stroke-linejoin="round">${star(100,150,22,6,4)}${star(100,150,12,4,4,Math.PI/4)}</g><circle cx="100" cy="150" r="3" fill="#fff"/>
      <g fill="url(#g)">${star(100,40,6,2,4)}${star(100,260,6,2,4)}</g>`); },
    info(id, L){ const c = this.byId[id], [name, kw, mean] = words(L)[c.n - 1];
      return {name, kw, mean, rows:[[DTLine.ui(L, "no"), String(c.n)], [DTLine.ui(L, "play"), c.play], [DTLine.ui(L, "kw"), kw]]}; },
    howKey:"lnHow", readingsNote:"freeNote",
    draw:{count:3, title:"lnDrawT", lead:"lnDrawLead", labels:["lnP1","lnP2","lnP3"], tip:"lnHowT"}
  });
})();
