/* Divine Trinity · cosmic orbit rings around a chart circle.
   DTOrbits.attach(hostElement, {chart: 0.95}) adds two tilted, glowing rings with travelling
   light-moons. Each ring passes behind the chart at the top and in front of it at the bottom.
   Purely decorative: pointer-events off, aria-hidden, static when reduced motion is on. */
(function(){
  const NS = "http://www.w3.org/2000/svg";
  const PAD = 0.24;                       // layers extend this far beyond the host on every side
  const SCALE = 1 + PAD * 2;              // layer size relative to host
  const C = 500;                          // layer viewBox centre (0 0 1000 1000)
  const mk = (tag, a, parent) => { const n = document.createElementNS(NS, tag); for(const k in a) n.setAttribute(k, a[k]); if(parent) parent.appendChild(n); return n; };

  const RINGS = [
    { k:1.16, flat:.24, tilt:-17, w:1.6, c1:"#DCD5FF", c2:"#A8B8FF", speed:.16,
      moons:[{ph:0, r:7, col:"#F3F6FA", glow:"#A8B8FF", trail:18}], dust:34 },
    { k:1.62, flat:.28, tilt:21,  w:1.3, c1:"#E8B4EE", c2:"#8EDFE8", speed:-.10,
      moons:[{ph:2.2, r:5, col:"#FFF5FC", glow:"#E8B4EE", trail:14}, {ph:5.0, r:3.6, col:"#E8F3FF", glow:"#8EDFE8", trail:10}], dust:46 }
  ];

  let uid = 0;
  function layer(host, front){
    const d = document.createElement("div");
    d.className = "dt-orbits " + (front ? "dt-orbits-front" : "dt-orbits-back");
    d.setAttribute("aria-hidden", "true");
    const s = mk("svg", {viewBox:"0 0 1000 1000", preserveAspectRatio:"xMidYMid meet"});
    d.appendChild(s);
    if(front) host.appendChild(d); else host.insertBefore(d, host.firstChild);
    return s;
  }

  function attach(host, opt){
    if(!host || host.dataset.orbits) return; host.dataset.orbits = "1";
    opt = opt || {};
    host.classList.add("dt-orbit-host");
    const chartR = (opt.chart || .95) * (C / SCALE);   // chart radius in layer units
    const back = layer(host, false), front = layer(host, true);
    const id = "dto" + (++uid);
    const defs = mk("defs", {}, back), defsF = mk("defs", {}, front);
    const glowF = '<filter id="' + id + 'g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    defs.innerHTML = glowF; defsF.innerHTML = glowF.replace(id + "g", id + "gf");

    // soft nebula halo behind the chart
    const hid = id + "h";
    const hg = mk("radialGradient", {id:hid, cx:"50%", cy:"50%", r:"50%"}, defs);
    [["0","#05060C",".55"],[".64","#05060C",".45"],[".70","#4B5BD6",".28"],[".80","#2E7FA6",".16"],[".92","#5B3C9E",".07"],["1","#5B3C9E","0"]]
      .forEach(([o, c, a]) => mk("stop", {offset:o, "stop-color":c, "stop-opacity":a}, hg));
    mk("circle", {cx:C, cy:C, r:chartR * 1.42, fill:"url(#" + hid + ")", class:"dt-halo"}, back);
    const anim = [];
    RINGS.forEach((R, i) => {
      const rx = chartR * R.k, ry = rx * R.flat;
      const rad = R.tilt * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
      const at = a => { const x = rx * Math.cos(a), y = ry * Math.sin(a); return [C + x * cs - y * sn, C + x * sn + y * cs]; };
      const gid = id + "r" + i;
      [[defs, back], [defsF, front]].forEach(([df], j) => {
        const g = mk("linearGradient", {id:gid + j, x1:"0", y1:"0", x2:"1", y2:"0"}, df);
        mk("stop", {offset:"0", "stop-color":R.c2, "stop-opacity": j ? ".85" : ".35"}, g);
        mk("stop", {offset:".5", "stop-color":R.c1, "stop-opacity": j ? "1" : ".55"}, g);
        mk("stop", {offset:"1", "stop-color":R.c2, "stop-opacity": j ? ".85" : ".35"}, g);
      });
      const tr = "rotate(" + R.tilt + " " + C + " " + C + ")";
      // back half (top, behind the chart) and front half (bottom, in front of it)
      const gb = mk("g", {transform:tr}, back), gf = mk("g", {transform:tr}, front);
      const halfB = "M" + (C - rx) + " " + C + " A" + rx + " " + ry + " 0 0 1 " + (C + rx) + " " + C;
      const halfF = "M" + (C + rx) + " " + C + " A" + rx + " " + ry + " 0 0 1 " + (C - rx) + " " + C;
      mk("path", {d:halfB, fill:"none", stroke:"url(#" + gid + "0)", "stroke-width":R.w * 5, "stroke-opacity":".08", "stroke-linecap":"round"}, gb);
      mk("path", {d:halfB, fill:"none", stroke:"url(#" + gid + "0)", "stroke-width":R.w, "stroke-linecap":"round"}, gb);
      mk("path", {d:halfF, fill:"none", stroke:R.c1, "stroke-width":R.w * 9, "stroke-opacity":".05", "stroke-linecap":"round", class:"dt-bloom"}, gf);
      mk("path", {d:halfF, fill:"none", stroke:"url(#" + gid + "1)", "stroke-width":R.w * 4, "stroke-opacity":".10", "stroke-linecap":"round"}, gf);
      // star flare at the point nearest the viewer
      const [fx, fy] = [C, C + ry];
      const fl = mk("g", {class:"dt-flare", transform:"translate(" + fx + " " + fy + ")"}, gf);
      mk("circle", {r:R.w * 9, fill:R.c1, "fill-opacity":".18", filter:"url(#" + id + "gf)"}, fl);
      mk("path", {d:"M-" + (R.w * 22) + " 0 L" + (R.w * 22) + " 0 M0 -" + (R.w * 9) + " L0 " + (R.w * 9), stroke:"#F3F6FA", "stroke-width":".9", "stroke-opacity":".75", "stroke-linecap":"round"}, fl);
      mk("circle", {r:R.w * 1.8, fill:"#FFFFFF"}, fl);
      mk("path", {d:halfF, fill:"none", stroke:"url(#" + gid + "1)", "stroke-width":R.w * 1.2, "stroke-linecap":"round", filter:"url(#" + id + "gf)"}, gf);
      // stardust along the ring
      for(let n = 0; n < R.dust; n++){
        const a = Math.random() * Math.PI * 2, j = 1 + (Math.random() - .5) * .06;
        const [x, y] = [C + rx * j * Math.cos(a) * cs - ry * j * Math.sin(a) * sn, C + rx * j * Math.cos(a) * sn + ry * j * Math.sin(a) * cs];
        const dot = mk("circle", {cx:x, cy:y, r:(Math.random() * 1.6 + .5).toFixed(2), fill: n % 3 ? R.c1 : R.c2, class:"dt-twinkle"}, Math.sin(a) > 0 ? front : back);
        dot.style.animationDelay = (-Math.random() * 4).toFixed(2) + "s"; dot.style.animationDuration = (2.6 + Math.random() * 3).toFixed(2) + "s";
      }
      // moons with comet trails; each dot exists in both layers and shows in the one it is on
      R.moons.forEach(M => {
        const dots = [];
        for(let k = 0; k <= M.trail; k++){
          const f = 1 - k / (M.trail + 1), r = k ? M.r * (.25 + .6 * f) : M.r;
          const attrs = {r:r.toFixed(2), fill: k ? M.glow : M.col, opacity: k ? (.55 * f * f).toFixed(3) : "1"};
          if(!k) attrs.filter = "url(#" + id + "g)";
          const b = mk("circle", attrs, back); attrs.filter = k ? "" : "url(#" + id + "gf)"; if(!attrs.filter) delete attrs.filter;
          const fr = mk("circle", attrs, front);
          dots.push([b, fr]);
        }
        anim.push({M, R, at, dots});
      });
    });

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("reduced");
    function draw(time){
      const s = time / 1000;
      for(const o of anim){
        const base = o.M.ph + s * o.R.speed * Math.PI * 2 / 6;
        o.dots.forEach(([b, f], k) => {
          const a = base - Math.sign(o.R.speed || 1) * k * .028;
          const [x, y] = o.at(a), inFront = Math.sin(a) > 0;
          b.setAttribute("cx", x); b.setAttribute("cy", y); f.setAttribute("cx", x); f.setAttribute("cy", y);
          b.style.display = inFront ? "none" : ""; f.style.display = inFront ? "" : "none";
        });
      }
    }
    let on = true;
    function loop(t){ if(on) draw(t); requestAnimationFrame(loop); }
    if(reduce) draw(4000); else requestAnimationFrame(loop);
    // pause while hidden (tab in background or view not shown)
    if("IntersectionObserver" in window){ new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(host); }
  }

  const css = document.createElement("style");
  css.textContent =
    ".dt-orbit-host{position:relative}" +
    ".dt-orbit-host>svg,.dt-orbit-host>.sky{position:relative;z-index:1}" +
    ".dt-orbits{position:absolute;inset:-" + (PAD * 100) + "%;pointer-events:none;z-index:0}" +
    ".dt-orbits-front{z-index:2}" +
    ".dt-orbits svg{width:100%;height:100%;overflow:visible;display:block}" +
    ".dt-twinkle{animation:dtTw 3.4s ease-in-out infinite}" +
    "@keyframes dtTw{0%,100%{opacity:.15}50%{opacity:.9}}" +
    ".dt-halo{transform-origin:50% 50%;transform-box:fill-box;animation:dtHalo 7s ease-in-out infinite}" +
    "@keyframes dtHalo{0%,100%{opacity:.8;transform:scale(.99)}50%{opacity:1;transform:scale(1.02)}}" +
    ".dt-bloom{animation:dtBloom 5s ease-in-out infinite}" +
    "@keyframes dtBloom{0%,100%{stroke-opacity:.03}50%{stroke-opacity:.07}}" +
    ".dt-flare{animation:dtFlare 4.2s ease-in-out infinite}" +
    "@keyframes dtFlare{0%,100%{opacity:.55}50%{opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){.dt-twinkle,.dt-halo,.dt-bloom,.dt-flare{animation:none}.dt-twinkle{opacity:.5}}";
  document.head.appendChild(css);

  window.DTOrbits = { attach };
})();
