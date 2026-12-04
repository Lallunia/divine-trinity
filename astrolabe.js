/* Divine Trinity · animated astrolabe (zodiac ring, ticks, scanner, orbiting points, prism core).
   Used on login.html and on Home for visitors without birth data.
   DTAstrolabe.create(base) returns an <svg>; base is the path prefix for brand/ images ("" or "../"). */
(function(){
  const NS = "http://www.w3.org/2000/svg", C = 300;
  let n = 0;
  const mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for(const k in a) e.setAttribute(k, a[k]); if(p) p.appendChild(e); return e; };
  const pt = (r, deg) => [C + r * Math.cos((deg - 90) * Math.PI / 180), C + r * Math.sin((deg - 90) * Math.PI / 180)];

  function create(base){
    const id = "dta" + (++n);
    const svg = mk("svg", {viewBox:"0 0 600 600", class:"dta", "aria-hidden":"true", focusable:"false"});
    svg.innerHTML =
      '<defs>' +
        '<radialGradient id="' + id + 'core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#DCD5FF" stop-opacity=".9"/><stop offset=".35" stop-color="#A8B8FF" stop-opacity=".35"/><stop offset="1" stop-color="#A8B8FF" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="' + id + 'holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8B4EE"/><stop offset=".5" stop-color="#A8B8FF"/><stop offset="1" stop-color="#8EDFE8"/></linearGradient>' +
        '<radialGradient id="' + id + 'pmG" cx="50%" cy="54%" r="50%"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>' +
        '<mask id="' + id + 'pm" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#' + id + 'pmG)"/></mask>' +
        '<linearGradient id="' + id + 'sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A8B8FF" stop-opacity="0"/><stop offset="1" stop-color="#A8B8FF" stop-opacity=".35"/></linearGradient>' +
      '</defs>' +
      '<circle cx="300" cy="300" r="270" fill="rgba(8,9,16,.42)"/>' +
      '<circle cx="300" cy="300" r="120" fill="url(#' + id + 'core)" class="dta-pulse"/>' +
      '<g class="dta-spin dta-a"></g><g class="dta-spin dta-b"></g>' +
      '<circle cx="300" cy="300" r="214" fill="none" stroke="url(#' + id + 'holo)" stroke-opacity=".6" stroke-width="2.2"/>' +
      '<circle cx="300" cy="300" r="180" fill="none" stroke="#5E5296" stroke-opacity=".8" stroke-width="1.6" stroke-dasharray="2 6"/>' +
      '<g class="dta-spin dta-c"><circle cx="300" cy="300" r="150" fill="none" stroke="#6E62AE" stroke-opacity=".85" stroke-width="2" stroke-dasharray="70 14 6 14"/></g>' +
      '<g class="dta-spin dta-scan"><path d="M300 300 L300 86 A214 214 0 0 1 451 149 Z" fill="url(#' + id + 'sw)" opacity=".5"/></g>' +
      '<g class="dta-asp" stroke-width=".9" fill="none"></g>' +
      '<g class="dta-spin dta-o1"><circle cx="300" cy="190" r="5" fill="#EEF2F7"/><circle cx="300" cy="190" r="11" fill="none" stroke="rgba(238,242,247,.35)"/></g>' +
      '<g class="dta-spin dta-o2"><circle cx="300" cy="150" r="4" fill="#E3C0DF"/></g>' +
      '<g class="dta-spin dta-o3"><circle cx="300" cy="120" r="3.5" fill="#8EDFE8"/></g>' +
      '<image href="' + (base || "") + 'brand/prism-symbol.webp" x="250" y="250" width="100" height="100" mask="url(#' + id + 'pm)" opacity=".95"/>';
    const Z = svg.querySelector(".dta-a"), TK = svg.querySelector(".dta-b"), AS = svg.querySelector(".dta-asp");
    const signs = ["♈︎","♉︎","♊︎","♋︎","♌︎","♍︎","♎︎","♏︎","♐︎","♑︎","♒︎","♓︎"];
    mk("circle", {cx:C, cy:C, r:268, fill:"none", stroke:"#6E5FA6", "stroke-width":2.4}, Z);
    mk("circle", {cx:C, cy:C, r:232, fill:"none", stroke:"#6E5FA6", "stroke-width":2.4}, Z);
    signs.forEach((g, i) => {
      const a = i * 30, [x1, y1] = pt(232, a), [x2, y2] = pt(268, a);
      mk("line", {x1, y1, x2, y2, stroke:"#6E5FA6", "stroke-width":2}, Z);
      const [tx, ty] = pt(250, a + 15); mk("text", {x:tx, y:ty, class:"dta-glyph"}, Z).textContent = g;
    });
    for(let d = 0; d < 360; d += 5){ const L = d % 30 === 0, [x1, y1] = pt(L ? 214 : 220, d), [x2, y2] = pt(226, d);
      mk("line", {x1, y1, x2, y2, stroke: L ? "#9A8BCB" : "#5A5088", "stroke-width": L ? 2 : 1.3}, TK); }
    const P = [12, 74, 131, 196, 250, 318].map(d => pt(180, d));
    [[0,2,"#7C8EE0"],[1,4,"#B98AB5"],[2,5,"#5FAFBE"],[0,3,"#8E7CC0"],[3,5,"#74B79A"]].forEach(([a, b, c], i) => {
      const l = mk("line", {x1:P[a][0], y1:P[a][1], x2:P[b][0], y2:P[b][1], stroke:c, "stroke-opacity":".6", "stroke-width":1.7, class:"dta-pulse"}, AS); l.style.animationDelay = (i * .7) + "s"; });
    P.forEach(([x, y]) => mk("circle", {cx:x, cy:y, r:3, fill:"#C9C2EE"}, AS));
    return svg;
  }

  const css = document.createElement("style");
  css.textContent =
    ".dta{width:100%;height:auto;overflow:visible;display:block}" +
    ".dta-spin{transform-origin:300px 300px}" +
    ".dta-a{animation:dtaSpin 140s linear infinite}.dta-b{animation:dtaSpin 90s linear infinite reverse}.dta-c{animation:dtaSpin 46s linear infinite}" +
    ".dta-scan{animation:dtaSpin 9s linear infinite}.dta-o1{animation:dtaSpin 22s linear infinite}.dta-o2{animation:dtaSpin 37s linear infinite}.dta-o3{animation:dtaSpin 61s linear infinite}" +
    "@keyframes dtaSpin{to{transform:rotate(360deg)}}" +
    ".dta-pulse{animation:dtaPulse 3.6s ease-in-out infinite}@keyframes dtaPulse{0%,100%{opacity:.55}50%{opacity:1}}" +
    ".dta-glyph{font-family:'Segoe UI Symbol','Apple Symbols','Noto Sans Symbols 2',Inter,sans-serif;font-size:21px;font-weight:600;fill:#A99BDA;text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:#0B0A16;stroke-width:3px}" +
    "@media (prefers-reduced-motion:reduce){.dta-spin,.dta-pulse{animation:none}}";
  document.head.appendChild(css);
  window.DTAstrolabe = { create };
})();
