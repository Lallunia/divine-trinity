/* Divine Trinity · Celestial Oracle (36 original cards) for the line-art engine in linecards.js.
   An original common deck: names, messages and artwork are our own. Words: cards-text.js (DTCardsText.<lang>.oracle). */
(function(){
  "use strict";
  const DTLine = window.DTLine; if(!DTLine) return;
  const {star, dot, ring} = DTLine;
  const ray = (cx, cy, r1, r2, n, off) => Array.from({length:n}, (_, i) => { const a = (off || 0) + i * 2 * Math.PI / n; return `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`; }).join("");
  const spiral = (cx, cy, turns, r) => { let d = ""; for(let i = 0; i <= turns * 40; i++){ const a = i / 40 * 2 * Math.PI, q = r * i / (turns * 40); d += (i ? "L" : "M") + (cx + Math.cos(a) * q).toFixed(1) + " " + (cy + Math.sin(a) * q).toFixed(1); } return `<path d="${d}"/>`; };
  /* one symbol per card on a 100×100 grid */
  const ICON = [
    /* 1 New Moon */ `<circle cx="50" cy="50" r="24" stroke-dasharray="3 4"/><circle cx="50" cy="50" r="17" class="t"/>${star(78,24,4,1.5,4)}`,
    /* 2 Full Moon */ `<circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="32" class="t"/><circle cx="42" cy="44" r="4" class="t"/><circle cx="57" cy="57" r="6" class="t"/><circle cx="58" cy="40" r="2.5" class="t"/>`,
    /* 3 Crescent */ `<path d="M60 24a28 28 0 1 0 0 52 22 22 0 1 1 0-52z"/><path d="M70 74q8-6 10-16" class="t"/>${dot(76,34,1.6)}`,
    /* 4 Sunrise */ `<path d="M28 66a22 22 0 0 1 44 0"/><path d="${ray(50, 66, 28, 36, 7, Math.PI)}" class="t"/><path d="M14 66h72M24 76h52M34 84h32"/>`,
    /* 5 Sunset */ `<path d="M30 60a20 20 0 0 1 40 0"/><path d="M14 60h72"/><path d="M22 70h56M30 78h40M40 86h20" class="t"/><path d="M50 22v14M44 30l6 6 6-6"/>`,
    /* 6 North Star */ `${star(50,48,30,6,4)}${star(50,48,14,4,4,Math.PI/4)}<path d="M50 8v6M50 84v8" class="t"/>${dot(50,48,2.4)}`,
    /* 7 Comet */ `<circle cx="66" cy="34" r="9"/><path d="M59 41L18 82M62 44L30 86M56 38L14 70" class="t"/><path d="M60 42L22 80"/>`,
    /* 8 Meteor Shower */ `<path d="M30 14L14 30M54 18L34 38M78 22L56 44M62 46L44 64M38 52L22 68" class="t"/>${dot(30,14,2.4)}${dot(54,18,2.4)}${dot(78,22,2.4)}${dot(62,46,2.2)}${dot(38,52,2.2)}${star(70,74,7,2.4,4)}`,
    /* 9 Aurora */ `<path d="M12 70q10-40 22-20t20-24 22 10 14-14"/><path d="M12 80q10-34 22-16t20-20 22 8 14-12" class="t"/><path d="M14 88h72" class="t"/>`,
    /* 10 Eclipse */ `<circle cx="50" cy="50" r="22"/><circle cx="58" cy="46" r="19" class="t"/><path d="${ray(50, 50, 28, 34, 16)}" class="t"/>`,
    /* 11 Nebula */ `${spiral(50, 50, 2.2, 30)}${dot(30,28,1.6)}${dot(74,70,1.6)}${dot(72,26,1.2)}`,
    /* 12 Galaxy */ `<path d="M50 50c0-10 14-10 14 0 0 16-28 16-28 0 0-22 40-22 40 0 0 28-52 28-52 0"/><ellipse cx="50" cy="50" rx="40" ry="14" class="t" transform="rotate(-20 50 50)"/>${dot(50,50,3)}`,
    /* 13 Orbit */ `<circle cx="50" cy="50" r="8"/><ellipse cx="50" cy="50" rx="36" ry="16"/><ellipse cx="50" cy="50" rx="26" ry="30" class="t"/><circle cx="84" cy="46" r="4" class="s"/>`,
    /* 14 Gravity */ `<circle cx="50" cy="70" r="16"/><path d="M50 12v34M42 38l8 8 8-8"/><path d="M26 86h48" class="t"/><ellipse cx="50" cy="70" rx="26" ry="6" class="t"/>`,
    /* 15 Supernova */ `${star(50,50,34,10,8)}${star(50,50,18,8,8,Math.PI/8)}<circle cx="50" cy="50" r="5"/>`,
    /* 16 Stardust */ `${star(50,44,9,3,4)}${star(30,30,5,1.8,4)}${star(72,30,5,1.8,4)}${star(30,64,5,1.8,4)}${star(70,66,6,2,4)}${dot(50,74,1.6)}${dot(20,46,1.4)}${dot(82,48,1.4)}${dot(42,20,1.2)}${dot(60,84,1.2)}`,
    /* 17 Constellation */ `<path d="M18 66L34 40 52 50 66 24 84 36M52 50L60 78 34 40"/>${[[18,66],[34,40],[52,50],[66,24],[84,36],[60,78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" class="s"/>`).join("")}`,
    /* 18 Milky Way */ `<path d="M10 70Q50 30 90 30M14 82Q54 42 90 44" />${[[24,68,1.4],[34,60,2],[46,54,1.4],[56,46,2.2],[68,42,1.4],[78,38,1.8],[30,72,1],[52,52,1],[74,44,1]].map(([x, y, r]) => dot(x, y, r)).join("")}`,
    /* 19 Ringed Planet */ `<circle cx="50" cy="50" r="18"/><ellipse cx="50" cy="50" rx="38" ry="11" transform="rotate(-18 50 50)"/><path d="M36 42q14-6 28 0" class="t"/>`,
    /* 20 Black Hole */ `<circle cx="50" cy="50" r="10" class="s"/><circle cx="50" cy="50" r="18"/><circle cx="50" cy="50" r="26" class="t"/><path d="M14 50q36-12 72 0M14 50q36 12 72 0" class="t"/>`,
    /* 21 Rainbow */ `<path d="M14 74a36 36 0 0 1 72 0M22 74a28 28 0 0 1 56 0"/><path d="M30 74a20 20 0 0 1 40 0" class="t"/><path d="M10 80q6-6 14 0M76 80q6-6 14 0" class="t"/>`,
    /* 22 Tide */ `<path d="M10 46q10-10 20 0t20 0 20 0 20 0M10 62q10-10 20 0t20 0 20 0 20 0"/><path d="M10 78q10-10 20 0t20 0 20 0 20 0" class="t"/><path d="M66 16a10 10 0 1 0 6 18 8 8 0 1 1-6-18z"/>`,
    /* 23 Lotus */ `<path d="M50 72Q40 50 50 26q10 24 0 46M50 72Q28 64 22 42q20 6 28 30M50 72q22-8 28-30-20 6-28 30"/><path d="M18 76q32 10 64 0" class="t"/>`,
    /* 24 Seed */ `<path d="M50 84V56"/><path d="M50 62q-16 0-18-16 16 0 18 16zM50 56q14-2 16-16-14 0-16 16z"/><path d="M30 86h40" class="t"/><ellipse cx="50" cy="86" rx="8" ry="4"/>`,
    /* 25 Flame */ `<path d="M50 84c-16 0-22-12-18-24 3-10 10-12 10-24 10 8 8 16 8 16s4-8 2-18c14 12 20 26 16 38-3 8-10 12-18 12z"/><path d="M50 84c-6 0-9-5-7-10s6-6 6-12c6 6 9 10 7 16-1 4-3 6-6 6z" class="t"/>`,
    /* 26 Feather */ `<path d="M28 86L72 16"/><path d="M72 16c-24 6-38 26-38 54M72 16c6 22-6 46-30 58" /><path d="M58 30l-12 2M54 42l-14 2M48 54l-12 2" class="t"/>`,
    /* 27 Crystal */ `<path d="M50 12L68 32 62 82H38L32 32z"/><path d="M32 32h36M50 12L44 32 50 82 56 32z" class="t"/>`,
    /* 28 Mirror */ `<ellipse cx="50" cy="40" rx="20" ry="26"/><ellipse cx="50" cy="40" rx="14" ry="20" class="t"/><path d="M50 66v20M40 86h20"/><path d="M42 30l8-6M42 40l14-12" class="t"/>`,
    /* 29 Doorway */ `<path d="M30 86V36a20 20 0 0 1 40 0v50"/><path d="M38 86V40a12 12 0 0 1 24 0v46" class="t"/><path d="M20 86h60"/>${star(50,46,6,2,4)}`,
    /* 30 Bridge */ `<path d="M10 56h80M10 56q40-34 80 0"/><path d="M26 56V44M38 56V36M50 56V34M62 56V36M74 56V44" class="t"/><path d="M10 74q10-6 20 0t20 0 20 0 20 0" class="t"/>`,
    /* 31 Lantern */ `<path d="M40 30h20l6 10v32l-6 8H40l-6-8V40z"/><path d="M44 30v-6h12v6M50 24v-8M44 80v6h12v-6"/><path d="M50 46q-6 8 0 16 6-8 0-16z" class="s"/>`,
    /* 32 Hourglass */ `<path d="M30 14h40M30 86h40M34 14q0 26 16 36-16 10-16 36M66 14q0 26-16 36 16 10 16 36"/><path d="M40 78q10-8 20 0zM44 30h12" class="t"/>${dot(50,58,1.4)}${dot(50,66,1.4)}`,
    /* 33 Labyrinth */ `<path d="M50 50h6v-10H40v20h26V30H30v40h46V20H22"/><circle cx="50" cy="50" r="2.4" class="s"/>`,
    /* 34 Butterfly */ `<path d="M50 34v42"/><path d="M50 44C38 20 14 22 18 40c3 12 18 12 32 6M50 44c12-24 36-22 32-4-3 12-18 12-32 6M50 54c-10 2-26 8-22 20 4 8 18 2 22-12M50 54c10 2 26 8 22 20-4 8-18 2-22-12"/><path d="M50 34l-6-10M50 34l6-10" class="t"/>`,
    /* 35 Spiral */ `${spiral(50, 52, 3, 34)}${star(84,20,5,1.8,4)}`,
    /* 36 Prism */ `<path d="M50 18L80 72H20z"/><path d="M8 52l30-4" class="t"/><path d="M64 46l26-10M66 52l26 0M64 58l26 10"/><circle cx="50" cy="52" r="3" class="s"/>`
  ];
  const words = L => { const t = DTLine.text(L); return t.oracle || DTLine.text("en").oracle; };
  DTLine.register({
    id:"oracle", type:"oracle", free:true,
    name:L => DTLine.ui(L, "orDeck"), ed:L => DTLine.ui(L, "orDeckEd"),
    cards:ICON.map((_, i) => ({id:"O" + String(i + 1).padStart(2, "0"), n:i + 1})),
    showcase:["O06","O36","O02"],
    face(id, L){ const c = this.byId[id]; return DTLine.face({num:c.n, icon:ICON[c.n - 1], name:words(L)[c.n - 1][0], caps:L === "en", label:"CELESTIAL ORACLE"}); },
    back(){ return DTLine.back(`<g fill="none" stroke="url(#g)"><circle cx="100" cy="150" r="70" stroke-opacity=".4"/><circle cx="100" cy="150" r="56" stroke-opacity=".25" stroke-dasharray="1.5 4"/>
        <path d="M100 96L148 180H52z" stroke-opacity=".7" stroke-width="1.6"/><path d="M100 204L52 120h96z" stroke-opacity=".35"/></g>${ring(24, 64, 70, 6)}
      <g fill="none" stroke="url(#g)" stroke-width="1.8"><path d="M112 128a24 24 0 1 0 0 44 18 18 0 1 1 0-44z"/></g><circle cx="100" cy="150" r="3" fill="#fff"/>
      <g fill="url(#g)">${star(100,40,6,2,4)}${star(100,260,6,2,4)}</g>`); },
    info(id, L){ const c = this.byId[id], [name, kw, mean] = words(L)[c.n - 1];
      return {name, kw, mean, rows:[[DTLine.ui(L, "no"), String(c.n)], [DTLine.ui(L, "kw"), kw]]}; },
    howKey:"orHow", readingsNote:"freeNote",
    draw:{count:1, counts:[1, 3], title:"orDrawT", lead:"orDrawLead", lead3:"orDrawLead3", labels:["orP1"], labels3:["orQ1","orQ2","orQ3"]}
  });
})();
