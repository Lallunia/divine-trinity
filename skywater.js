/* Divine Trinity · Sky Water
   One shared background for every page: the whole screen is still, dark
   water seen from above. The starry sky (and its falling stars) is mirrored in it,
   and the water ripples where the mouse or a finger moves over it.
   Drop-in: <script src="skywater.js" defer></script>. No libraries.
   Falls back to the page's own CSS background if WebGL is missing. */
(function () {
  "use strict";
  if (window.__dtSkyWater) return; var info = window.__dtSkyWater = { frames: 0 };

  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  /* "Calm background" (Settings): no falling stars, no random drops, slower swell; the cursor still moves the water */
  var calm = false; try { calm = localStorage.getItem("dt.water") === "calm"; } catch (e) {}
  function quiet() { return calm || reduce.matches; }
  var cv = document.createElement("canvas");
  cv.id = "skywater"; cv.setAttribute("aria-hidden", "true");
  var gl = cv.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" })
        || cv.getContext("experimental-webgl");
  if (!gl) return; // keep the page's own background

  var css = document.createElement("style");
  css.textContent =
    "#skywater{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block}" +
    "html.skywater,html.skywater body{background:#05060d}" +
    /* the old painted backgrounds are replaced by the water */
    "html.skywater :is(.aurora,.sweep,.grid-bg,#stars,#dust){display:none!important}" +
    "html.skywater .view.scroll:not(#v-founder){background:none}" +
    /* a soft dark halo keeps text readable when a ripple passes behind it */
    "html.skywater main :is(p,h1,h2,h3,li,label,small,blockquote,dd,dt,figcaption){text-shadow:0 0 14px rgba(5,6,13,.9),0 1px 3px rgba(5,6,13,.75)}";
  document.head.appendChild(css);

  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
        "#define NM 3",
    "uniform vec2 uRes;uniform float uT;uniform float uStar;uniform vec3 uMouse;",
    "uniform sampler2D uWave;uniform vec2 uGrid;uniform vec2 uTS;uniform vec2 uTO;",   // world x, world z, start time, strength
    "uniform vec4 uMet[NM];",   // x0, y0 (sky units), start time, duration
    "uniform vec4 uMet2[NM];",  // dir x, dir y, length, brightness
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}",
    // one layer of twinkling stars; q in sky units (1 = screen height)
    "vec3 stars(vec2 q,float sc,float prob,float rPx,float gain){",
    " vec2 g=q*sc;vec2 c=floor(g);float h=h21(c);if(h>prob)return vec3(0.);",
    " vec2 sp=c+.2+.6*vec2(h21(c+3.1),h21(c+7.7));",
    " float d=length(g-sp)/sc;float r=rPx/uRes.y;",
    " float tw=.55+.45*sin(uT*(.6+2.2*h21(c+1.3))+h*60.);",
    " float b=exp(-d*d/(r*r))*tw*gain*(.4+.6*h21(c+9.2));",
    " vec3 tint=mix(vec3(.86,.9,1.),mix(vec3(.86,.84,1.),vec3(.9,.78,.9),h21(c+5.)),h21(c+2.));",
    " return tint*b;}",
    "vec3 meteor(vec2 q){vec3 col=vec3(0.);",
    " for(int i=0;i<NM;i++){vec4 m=uMet[i];vec4 m2=uMet2[i];if(m.w<=0.)continue;",
    "  float a=(uT-m.z)/m.w;if(a<0.||a>1.)continue;",
    "  vec2 dir=m2.xy;vec2 head=m.xy+dir*a*m2.z*2.2;",
    "  vec2 v=q-head;float along=-dot(v,dir);float perp=dot(v,vec2(-dir.y,dir.x));",
    "  float L=m2.z*(.35+.65*min(1.,a*3.));",
    "  float tail=smoothstep(L,0.,along)*step(-.002,along);",
    "  float w=(.9/uRes.y)*(1.+.8*clamp(1.-along/L,0.,1.));",
    "  float fade=smoothstep(0.,.12,a)*smoothstep(1.,.6,a);",
    "  float core=exp(-perp*perp/(w*w))*tail;",
    "  float glow=exp(-dot(v,v)/(.000012+w*w*3.));",
    "  col+=(vec3(.85,.88,1.)*core+vec3(.95,.9,1.)*glow)*fade*m2.w;}",
    " return col;}",
    // the night sky as the water mirrors it (seen from above, so no horizon)
    "vec3 sky(vec2 q){",
    " vec3 deep=vec3(.035,.047,.094);vec3 mid=vec3(.098,.098,.196);vec3 lav=vec3(.267,.204,.36);",
    " float gl=exp(-dot(q-vec2(.35,.78),q-vec2(.35,.78))*2.2);",       // soft moon-haze in the water
    " vec3 c=mix(deep,mid,.35+.4*gl);c+=lav*.28*gl;",
    " vec2 mq=vec2(q.x*.8+q.y*.55,q.y*.8-q.x*.5);",                   // tilted Milky Way band
    " float band=exp(-pow((mq.y-.28+.08*sin(mq.x*2.1))*3.4,2.));",
    " float neb=fbm(mq*vec2(3.,7.)+vec2(uT*.004,0.));",
    " c+=band*(.35+.9*neb*neb)*vec3(.20,.20,.34)*.5;",
    " c+=band*fbm(q*9.+4.)*vec3(.22,.14,.28)*.16;",
    " c+=(stars(q,34.,.09,2.2,1.2)+stars(q+.37,90.,.11,1.45,.85)+stars(q+.71,210.,.10,1.0,.42))*uStar;",
    " c+=meteor(q)*uStar;",
    " return c;}",
    "void main(){",
    " vec2 fc=gl_FragCoord.xy;float asp=uRes.x/uRes.y;",
    " vec2 uv=fc/uRes.y;float cx=asp*.5;",
    " vec2 w=vec2(uv.x-cx,uv.y);",                                    // the water plane, seen from above
    " vec2 mp=uMouse.xy/uRes.y;",
    // slow swell + small waves (gradient only)
    " vec2 gr=vec2(0.);",
    " gr+=vec2(.30,1.)*cos(w.x*4.+w.y*9.-uT*.45)*.0035;",
    " gr+=vec2(-.7,.8)*cos(-w.x*9.+w.y*13.+uT*.7)*.0022;",
    " gr+=vec2(.9,.4)*cos(w.x*15.+w.y*6.-uT*.95)*.0013;",
    " gr+=vec2(.2,1.)*cos(w.x*3.+w.y*27.+uT*1.2)*.0009;",
    // the cursor's wake: a real wave simulation, sampled from a small texture
    " vec2 tu=(fc/uRes)*uTS+uTO;vec2 e=uGrid;",
    " float hL=texture2D(uWave,tu-vec2(e.x,0.)).r,hR=texture2D(uWave,tu+vec2(e.x,0.)).r;",
    " float hD=texture2D(uWave,tu-vec2(0.,e.y)).r,hU=texture2D(uWave,tu+vec2(0.,e.y)).r;",
    " vec2 wg=vec2(hR-hL,hU-hD)*2.;",                                // slope of the wake
    " float hc=texture2D(uWave,tu).r-.5;",
    " gr+=wg*.22;",
    " vec2 rq=w+gr*1.1;",
    " vec3 col=sky(rq)*.88;",
    " col=mix(vec3(.010,.013,.034),col,.88);",
    " float lit=dot(wg,normalize(vec2(-.45,.9)));",                    // light from the moon-haze
    " col+=vec3(.66,.64,1.)*max(lit,0.)*1.0+vec3(.03,.03,.07)*min(lit,0.)*3.;",
    " col+=vec3(.5,.5,.85)*abs(hc)*.06;",
    " col+=vec3(.42,.42,.7)*max(0.,gr.x+gr.y)*.9;",                    // soft sheen on the swell
    " float md=length(uv-mp);col+=vec3(.5,.48,.8)*.045*uMouse.z*exp(-md*md*70.);",
    " vec2 vg=fc/uRes-.5;col*=1.-.45*dot(vg,vg);",
    " col+=(h21(fc+fract(uT))-.5)/255.;",                             // dither, no banding
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn("skywater:", gl.getShaderInfoLog(o)); return null; } return o; }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  function U(n) { return gl.getUniformLocation(pr, n); }
  var uRes = U("uRes"), uT = U("uT"), uStar = U("uStar"), uMouse = U("uMouse"), uWave = U("uWave"), uGrid = U("uGrid"), uTS = U("uTS"), uTO = U("uTO"), uMet = U("uMet"), uMet2 = U("uMet2");

  /* ---- state ---- */
  var NM = 3;
  /* the wave simulation: a small grid, two height buffers, damped wave equation */
  var GW = 0, GH = 0, cell = 8, hA = null, hB = null, px8 = null;
  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  function makeGrid() {
    cell = Math.max(3.5, Math.max(innerWidth, innerHeight) / 300);
    var nw = Math.ceil(innerWidth / cell) + 2, nh = Math.ceil(innerHeight / cell) + 2;
    if (nw === GW && nh === GH) return;
    GW = nw; GH = nh; hA = new Float32Array(GW * GH); hB = new Float32Array(GW * GH); px8 = new Uint8Array(GW * GH);
  }
  function step() { // hB = next(hA, hB): classic ripple tank
    for (var y = 1; y < GH - 1; y++) { var r = y * GW;
      for (var x = 1; x < GW - 1; x++) { var i = r + x;
        var v = (hA[i - 1] + hA[i + 1] + hA[i - GW] + hA[i + GW]) * 0.5 - hB[i];
        hB[i] = v * 0.988;
      } }
    var t = hA; hA = hB; hB = t;
  }
  /* push the water down softly around a point (CSS px) */
  function poke(px, py, amount, radius) {
    if (!hA) return;
    var gx = px / cell + 1, gy = (innerHeight - py) / cell + 1, R = Math.ceil(radius * 2);
    for (var y = Math.max(1, Math.floor(gy - R)); y <= Math.min(GH - 2, Math.ceil(gy + R)); y++)
      for (var x = Math.max(1, Math.floor(gx - R)); x <= Math.min(GW - 2, Math.ceil(gx + R)); x++) {
        var d2 = ((x - gx) * (x - gx) + (y - gy) * (y - gy)) / (radius * radius);
        if (d2 < 4) hA[y * GW + x] -= amount * Math.exp(-d2);
      }
  }
  var met = new Float32Array(NM * 4), met2 = new Float32Array(NM * 4), mi = 0;
  var W = 0, Hpx = 0, scale = 1;
  var t0 = performance.now(), now = 0;
  var mouse = { x: -1e4, y: -1e4, on: 0, target: 0, lx: -1e4, ly: -1e4, lt: 0 };

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var base = innerWidth < 700 ? 0.75 : 1;
    W = Math.max(1, Math.round(innerWidth * dpr * base * scale));
    Hpx = Math.max(1, Math.round(innerHeight * dpr * base * scale));
    cv.width = W; cv.height = Hpx; gl.viewport(0, 0, W, Hpx);
    makeGrid();
  }

  function addRipple(px, py, strength) { poke(px, py, strength * 2.2, 1.2 + strength * 0.5); }
  function addMeteor() {
    var asp = innerWidth / innerHeight;
    var x0 = (Math.random() - 0.5) * asp * 0.9, y0 = 0.45 + Math.random() * 0.5;
    var ang = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.5); // falling left or right
    var dx = Math.sin(ang), dy = -Math.cos(ang) * 0.75; var l = Math.hypot(dx, dy); dx /= l; dy /= l;
    var k = mi * 4;
    met[k] = x0; met[k + 1] = y0; met[k + 2] = swell; met[k + 3] = 0.9 + Math.random() * 0.8;
    met2[k] = dx; met2[k + 1] = dy; met2[k + 2] = 0.12 + Math.random() * 0.14; met2[k + 3] = 0.7 + Math.random() * 0.6;
    mi = (mi + 1) % NM;
  }

  /* ---- input: the cursor (or a finger) touches the water ---- */
  function move(x, y, isTouch) {
    mouse.x = x; mouse.y = y; mouse.target = 1;
    var dx = x - mouse.lx, dy = y - mouse.ly, dist = Math.hypot(dx, dy);
    if (dist > 400 || mouse.lx < -1e3) { mouse.lx = x; mouse.ly = y; return; }
    // drag a soft fingertip through the water along the whole path, like a real wake
    var n = Math.max(1, Math.ceil(dist / (cell * 0.7))), amt = Math.min(1.4, 0.3 + dist / 70) / Math.sqrt(n);
    for (var i = 1; i <= n; i++) poke(mouse.lx + dx * i / n, mouse.ly + dy * i / n, amt, isTouch ? 1.6 : 1.15);
    mouse.lx = x; mouse.ly = y;
  }
  addEventListener("pointermove", function (e) { move(e.clientX, e.clientY, e.pointerType === "touch"); }, { passive: true });
  addEventListener("pointerdown", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; addRipple(e.clientX, e.clientY, 2.2); mouse.target = 1; }, { passive: true });
  addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY, true); }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.target = 0; });
  addEventListener("blur", function () { mouse.target = 0; });
  addEventListener("resize", size);

  /* ---- loop ---- */
  var star = document.querySelector('meta[name="dt-stars"][content="soft"]') ? 0.35 : 1, starTo = star;
  var simAcc = 0, swell = 0, nextMeteor = 1.5, nextDrop = 2, running = true, slow = 0, frames = 0, acc = 0, last = 0;
  function frame(ts) {
    if (!running) return;
    requestAnimationFrame(frame);
    var t = (ts - t0) / 1000;
    if (reduce.matches && t - now < 1 / 15) return; // calmer for people who asked for less motion
    var dt = t - now; now = t;

    if (!quiet() && now > nextMeteor) { addMeteor(); nextMeteor = now + 2.5 + Math.random() * 5; }
    if (!quiet() && now > nextDrop) { // a quiet drop now and then, so the water lives on phones too
      addRipple(Math.random() * innerWidth, Math.random() * innerHeight, 0.5 + Math.random() * 0.4);
      nextDrop = now + 2.2 + Math.random() * 3.5;
    }
    mouse.on += (mouse.target - mouse.on) * Math.min(1, dt * 4);
    // run the water at a steady 60 steps a second
    simAcc = Math.min(simAcc + dt, 0.1);
    while (simAcc >= 1 / 60) { step(); simAcc -= 1 / 60; }
    for (var k = 0; k < px8.length; k++) { var v = 128 + hA[k] * 60; px8[k] = v < 0 ? 0 : v > 255 ? 255 : v; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, GW, GH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, px8);

    gl.uniform2f(uRes, W, Hpx);
    swell += dt * (quiet() ? 0.35 : 1);
    gl.uniform1f(uT, swell);
    star += (starTo - star) * Math.min(1, dt * 3); gl.uniform1f(uStar, star); // brightness of the mirrored stars, eased
    var sx = W / innerWidth;
    gl.uniform3f(uMouse, mouse.x * sx, Hpx - mouse.y * sx, mouse.on);
    gl.uniform1i(uWave, 0);
    // texture coords: grid has a 1-cell border; map screen 0..1 into it
    gl.uniform2f(uGrid, 1 / GW, 1 / GH);
    gl.uniform2f(uTS, innerWidth / cell / GW, innerHeight / cell / GH);
    gl.uniform2f(uTO, 1.5 / GW, 1.5 / GH);
    gl.uniform4fv(uMet, met); gl.uniform4fv(uMet2, met2);
    gl.drawArrays(gl.TRIANGLES, 0, 3); info.frames++; info.scale = scale;

    // if the device struggles, draw fewer pixels
    if (dt > 0 && dt < 1) { acc += dt; frames++; }
    if (frames >= 40) { var avg = acc / frames; frames = 0; acc = 0;
      if (avg > 0.024 && scale > 0.5) { scale = Math.max(0.5, scale - 0.15); size(); }
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) running = false;
    else if (!running) { running = true; requestAnimationFrame(frame); }
  });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); running = false; cv.remove(); document.documentElement.classList.remove("skywater"); });

  window.DTSkyWater = {
    calm: function () { return calm; },
    setStars: function (v) { starTo = Math.max(0, Math.min(1, +v)); }, // 1 = full, lower behind text
    setCalm: function (on) { calm = !!on; try { localStorage.setItem("dt.water", calm ? "calm" : "moving"); } catch (e) {} }
  };
  function mount() {
    document.body.insertBefore(cv, document.body.firstChild);
    document.documentElement.classList.add("skywater");
    size(); requestAnimationFrame(frame);
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
