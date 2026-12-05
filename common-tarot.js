/* Divine Trinity · Celestial Origin, the original COMMON tarot deck (78 cards) for the line-art engine in linecards.js.
   Bow (2026-12-05): readings use these cards until the person has collected a full deck; common cards are never part of
   the daily card or other draws, and every card is open for everyone. Same card ids as the main deck (MA00…PE14),
   so the existing meanings (deck/meanings*.json) apply. Artwork is original and drawn in code. */
(function(){
  "use strict";
  const DTLine = window.DTLine; if(!DTLine) return;
  const {star, dot, ring} = DTLine;
  const ray = (cx, cy, r1, r2, n, off) => Array.from({length:n}, (_, i) => { const a = (off || 0) + i * 2 * Math.PI / n; return `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`; }).join("");
  /* the four suit symbols, drawn around (0,0) within about ±13 */
  const SUIT = {
    CU:`<path d="M-9-11h18q0 13-9 15-9-2-9-15zM0 4v7M-6 11h12"/>`,
    WA:`<path d="M0-13v26M0-6l6-4M0 0l-6-4M0 6l6-4"/><circle cx="0" cy="-13" r="1.8" class="s"/>`,
    SW:`<path d="M0-15l2.4 4v15h-4.8v-15zM-7 4h14M0 4v8"/><circle cx="0" cy="13.5" r="1.6" class="s"/>`,
    PE:`<circle r="11"/>${star(0, 0, 8.5, 3.4, 5)}`
  };
  const put = (s, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
  const PIPS = {
    2:[[50,28],[50,72]], 3:[[34,24],[50,50],[66,76]], 4:[[34,30],[66,30],[34,70],[66,70]], 5:[[34,26],[66,26],[50,50],[34,74],[66,74]],
    6:[[34,22],[66,22],[34,50],[66,50],[34,78],[66,78]], 7:[[34,20],[66,20],[50,35],[34,50],[66,50],[34,80],[66,80]],
    8:[[34,18],[66,18],[50,32],[34,46],[66,46],[50,64],[34,82],[66,82]], 9:[[30,20],[50,20],[70,20],[30,50],[50,50],[70,50],[30,80],[50,80],[70,80]],
    10:[[32,16],[68,16],[50,28],[32,40],[68,40],[32,62],[68,62],[50,74],[32,86],[68,86]]
  };
  const SCALE = {2:1.35, 3:1.2, 4:1.25, 5:1.1, 6:1, 7:.85, 8:.8, 9:.85, 10:.7};
  const COURT = {
    11:`${star(50,22,9,3,4)}`,                                                                                                   // Page: a guiding star
    12:`<path d="M38 38V28q0-12 12-14l10 6-4 4-6-2q-2 6 6 16z"/>${dot(50,22,1.4)}`,                                               // Knight: a horse head
    13:`<path d="M36 36l2-14 6 8 6-12 6 12 6-8 2 14z"/>${dot(38,21,1.6)}${dot(50,15,1.8)}${dot(62,21,1.6)}`,                   // Queen: a rounded crown
    14:`<path d="M34 36V22l8 8 8-14 8 14 8-8v14z"/><path d="M50 16v-8M46 11h8"/>`                                                // King: a crown with a cross
  };
  /* the 22 Major Arcana, our own symbols */
  const MAJOR = [
    /* 0 Fool */ `<path d="M12 84h40l8-10M60 74l10 0" class="t"/><path d="M30 76L58 30"/><path d="M58 30q10-6 14 2-2 10-12 8z"/><circle cx="76" cy="22" r="8"/><path d="${ray(76, 22, 11, 15, 8)}" class="t"/>`,
    /* I Magician */ `<path d="M50 30c-8-10-22-10-22 0s14 10 22 0 22-10 22 0-14 10-22 0"/><path d="M50 42v34"/>${star(50,40,4,1.6,4)}<path d="M24 82h52" class="t"/>${dot(32,78,2)}${dot(68,78,2)}`,
    /* II High Priestess */ `<path d="M24 86V24M36 86V24M64 86V24M76 86V24M20 24h20M60 24h20M20 86h20M60 86h20"/><path d="M54 40a14 14 0 1 0 0 22 10 10 0 1 1 0-22z"/>`,
    /* III Empress */ `<circle cx="50" cy="44" r="14"/><path d="M50 58v26M40 72h20"/>${[0,1,2,3,4].map(i => { const a = Math.PI * (1.15 + i * .175); return star(50 + Math.cos(a) * 30, 44 + Math.sin(a) * 30, 3.6, 1.3, 4); }).join("")}`,
    /* IV Emperor */ `<path d="M30 86V44h40v42M26 86h48"/><path d="M30 44q-12-4-8-16 6 2 8 8M70 44q12-4 8-16-6 2-8 8"/><path d="M38 38l4-12 8 8 8-8 4 12z"/>`,
    /* V Hierophant */ `<path d="M50 12v76M40 26h20M36 38h28M32 50h36"/><path d="M28 80l14-10M72 80L58 70" class="t"/><circle cx="26" cy="82" r="3"/><circle cx="74" cy="82" r="3"/>`,
    /* VI Lovers */ `<path d="M40 76C18 60 18 38 32 36c6-1 8 4 8 8 0-4 2-9 8-8 14 2 14 24-8 40z"/><path d="M60 76C38 60 38 38 52 36c6-1 8 4 8 8 0-4 2-9 8-8 14 2 14 24-8 40z" class="t"/><path d="M50 14v10M45 19h10"/>`,
    /* VII Chariot */ `<path d="M26 64h48V40H26z"/><path d="M22 40h56M30 40V26h40v14"/><circle cx="34" cy="74" r="8"/><circle cx="66" cy="74" r="8"/>${star(50,18,5,1.8,4)}${dot(50,52,2.2)}`,
    /* VIII Strength */ `<circle cx="50" cy="60" r="14"/><path d="${ray(50, 60, 17, 25, 14)}" class="t"/><path d="M50 26c-6-8-16-8-16 0s10 8 16 0 16-8 16 0-10 8-16 0"/>${dot(45,58,1.6)}${dot(55,58,1.6)}`,
    /* IX Hermit */ `<path d="M50 14v8M40 22h20l4 8v26l-4 6H40l-4-6V30z"/><path d="M44 62v6h12v-6M30 88q20-8 40 0" />${star(50,42,7,2.6,6)}`,
    /* X Wheel of Fortune */ `<circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="20" class="t"/><circle cx="50" cy="50" r="5"/><path d="${ray(50, 50, 5, 30, 8)}"/>`,
    /* XI Justice */ `<path d="M50 14v70M34 84h32M24 30h52"/><path d="M24 30l-8 22h16zM76 30l-8 22h16z"/><path d="M16 52a8 4 0 0 0 16 0M68 52a8 4 0 0 0 16 0"/>${dot(50,14,2.4)}`,
    /* XII Hanged Man */ `<path d="M22 16h56M30 16v10M70 16v10M50 16v24"/><circle cx="50" cy="74" r="8"/><path d="M50 40v26M38 50l12 6 12-6"/><circle cx="50" cy="74" r="14" class="t"/>`,
    /* XIII Death */ `<circle cx="50" cy="48" r="6"/>${[0,1,2,3,4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${(50 + Math.cos(a) * 13).toFixed(1)}" cy="${(48 + Math.sin(a) * 13).toFixed(1)}" r="9"/>`; }).join("")}<path d="M50 72v16M50 80l8-6" class="t"/>`,
    /* XIV Temperance */ `<path d="M20 30h20q0 12-10 14-10-2-10-14zM60 60h20q0 12-10 14-10-2-10-14z"/><path d="M30 44v6M70 74v6"/><path d="M38 32q14 6 26 28" class="t"/><path d="M42 30q12 4 22 26"/>${star(50,16,4,1.5,4)}`,
    /* XV Devil */ `<path d="M30 30q-4-14 6-20M70 30q4-14-6-20"/><path d="M30 30a20 20 0 0 0 40 0"/><path d="M38 62a5 5 0 1 0 0 .1M50 66a5 5 0 1 0 0 .1M62 62a5 5 0 1 0 0 .1" class="t"/><ellipse cx="44" cy="68" rx="6" ry="4"/><ellipse cx="56" cy="68" rx="6" ry="4"/><path d="M50 72v14"/>`,
    /* XVI Tower */ `<path d="M38 86V34h24v52M26 86h48"/><path d="M36 34l4-10h20l4 10"/><path d="M66 10L54 30h10L52 50" stroke-width="2.6"/><path d="M46 56v-6a4 4 0 0 1 8 0v6z" class="t"/>`,
    /* XVII Star */ `${star(50,36,22,6,8)}${star(24,18,4,1.5,4)}${star(78,16,4,1.5,4)}${star(20,48,3,1.2,4)}${star(82,46,3,1.2,4)}<path d="M14 78q9-6 18 0t18 0 18 0 18 0M20 88q8-5 16 0t16 0 16 0" class="t"/>`,
    /* XVIII Moon */ `<circle cx="50" cy="34" r="18"/><path d="M56 22a14 14 0 1 0 0 24 10 10 0 1 1 0-24z" class="t"/><path d="M18 86V64h10v22M72 86V64h10v22"/><path d="M40 86q10-14 0-22M50 60v-4M44 62l-2-3M56 62l2-3" class="t"/>`,
    /* XIX Sun */ `<circle cx="50" cy="46" r="15"/>${Array.from({length:12}, (_, i) => { const a = i * Math.PI / 6, b = a + .26; return `<path d="M${(50 + Math.cos(a) * 20).toFixed(1)} ${(46 + Math.sin(a) * 20).toFixed(1)}Q${(50 + Math.cos(b) * 26).toFixed(1)} ${(46 + Math.sin(b) * 26).toFixed(1)} ${(50 + Math.cos(a) * 32).toFixed(1)} ${(46 + Math.sin(a) * 32).toFixed(1)}"/>`; }).join("")}<path d="M24 86h52" class="t"/>`,
    /* XX Judgement */ `<path d="M22 66L66 26l6 6-44 40z"/><path d="M66 26q10-8 16-2-2 8-10 8"/><path d="M40 52v30h22V64H40" class="t"/><path d="M46 70h10M51 64v14" class="t"/>${star(80,64,4,1.5,4)}`,
    /* XXI World */ `<ellipse cx="50" cy="50" rx="24" ry="34"/><path d="M30 26l-4-4M70 26l4-4M30 74l-4 4M70 74l4 4M26 50h-6M80 50h-6" class="t"/>${star(50,50,10,3.6,5)}<path d="M38 16h24M38 84h24" class="t"/>`
  ];
  const ROMAN = ["0","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"];
  const NAMES = {CU:"Cups", WA:"Wands", SW:"Swords", PE:"Pentacles"};
  const NUMW = ["", "Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
  const MAJ_N = ["The Fool","The Magician","The High Priestess","The Empress","The Emperor","The Hierophant","The Lovers","The Chariot","Strength","The Hermit","Wheel of Fortune","Justice","The Hanged Man","Death","Temperance","The Devil","The Tower","The Star","The Moon","The Sun","Judgment","The World"];
  const cards = [];
  MAJ_N.forEach((t, i) => cards.push({id:"MA" + String(i).padStart(2, "0"), n:i, group:"Major Arcana", title:t}));
  ["CU","WA","SW","PE"].forEach(s => { for(let n = 1; n <= 14; n++) cards.push({id:s + String(n).padStart(2, "0"), n, suit:s, group:NAMES[s], title:NUMW[n] + " of " + NAMES[s]}); });
  function icon(c){
    if(!c.suit) return MAJOR[c.n];
    const S = SUIT[c.suit];
    if(c.n === 1) return `<path d="${ray(50, 50, 30, 36, 16)}" class="t"/><circle cx="50" cy="50" r="27" class="t"/>${put(S, 50, 50, 2.3)}`;
    if(c.n <= 10) return PIPS[c.n].map(([x, y]) => put(S, x, y, SCALE[c.n])).join("");
    return COURT[c.n] + put(S, 50, 66, 1.7) + `<path d="M30 46h40" class="t"/>`;
  }
  const num = c => c.suit ? (c.n === 1 ? "A" : c.n <= 10 ? String(c.n) : ["P","Kn","Q","K"][c.n - 11]) : ROMAN[c.n];
  const GROUPS = [["Major Arcana","g_major"],["Cups","g_cups"],["Wands","g_wands"],["Swords","g_swords"],["Pentacles","g_pentacles"]];
  DTLine.register({
    id:"origin", type:"tarot", free:true, tier:"Common",
    name:L => DTLine.ui(L, "trDeck"), ed:L => DTLine.ui(L, "trDeckEd"),
    cards, showcase:["MA17","MA00","MA19"],
    groups:GROUPS.map(([k, u]) => [k, L => DTLine.ui(L, u)]),
    face(id){ const c = this.byId[id]; return DTLine.face({num:num(c), icon:icon(c), name:c.title, caps:true, label:"CELESTIAL ORIGIN"}); },
    back(){ const S = SUIT; return DTLine.back(`<g fill="none" stroke="url(#g)"><circle cx="100" cy="150" r="72" stroke-opacity=".4"/><circle cx="100" cy="150" r="40" stroke-opacity=".3" stroke-dasharray="1.5 4"/>
        <path d="M100 78v144M28 150h144" stroke-opacity=".18"/></g>${ring(22, 66, 72, 11)}
      <g fill="none" stroke="url(#g)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><style>.s{fill:url(#g);stroke:none}</style>
        ${put(S.CU, 100, 98, 1)}${put(S.WA, 152, 150, 1)}${put(S.SW, 100, 202, 1)}${put(S.PE, 48, 150, 1)}${star(100,150,18,5,4)}${star(100,150,10,3,4,Math.PI/4)}</g>
      <circle cx="100" cy="150" r="3" fill="#fff"/><g fill="url(#g)">${star(100,36,6,2,4)}${star(100,264,6,2,4)}</g>`); },
    info(id, L){ const c = this.byId[id], m = (DTLine.tarotMean && DTLine.tarotMean(id)) || null, u = k => DTLine.ui(L, k);
      const g = GROUPS.find(x => x[0] === c.group);
      return {name:c.title, mean:m ? m.upright : "", extra:m && m.question ? [u("question"), m.question] : null,
        rows:[[u("suit"), u(g[1])], [u("no"), num(c)]]}; },
    readingsNote:"trFreeNote"
  });
})();
