/* Divine Trinity · Sky Water
   One shared background for every page: a still, dark water surface under a
   starry sky. The stars (and the falling stars) are mirrored in the water,
   and the water ripples where the mouse or a finger moves over it.
   Drop-in: <script src="skywater.js" defer></script>. No libraries.
   Falls back to the page's own CSS background if WebGL is missing. */
(function () {
  "use strict";
  if (window.__dtSkyWater) return; var info = window.__dtSkyWater = { frames: 0 };

  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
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
    "html.skywater .view.scroll:not(#v-founder){background:none}";
  document.head.appendChild(css);

  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "#define NR 24",
    "#define NM 3",
    "uniform vec2 uRes;uniform float uT;uniform float uH;uniform vec3 uMouse;",
    "uniform vec4 uRip[NR];",   // world x, world z, start time, strength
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
    // the sky above the horizon; y measured upward from the horizon
    "vec3 sky(vec2 q,float near){",
    " float y=max(q.y,0.);",
    " vec3 zen=vec3(.035,.047,.094);vec3 mid=vec3(.098,.098,.196);vec3 hor=vec3(.267,.204,.36);",
    " vec3 c=mix(mid,zen,smoothstep(.0,.55,y));c=mix(hor,c,smoothstep(0.,.16,y));",
    " c+=vec3(.63,.6,.86)*.10*exp(-y*14.);",                       // lavender glow on the horizon
    " vec2 mq=vec2(q.x*.8+q.y*.55,q.y*.8-q.x*.5);",                   // tilted Milky Way band
    " float band=exp(-pow((mq.y-.28+.08*sin(mq.x*2.1))*4.2,2.));",
    " float neb=fbm(mq*vec2(3.,7.)+vec2(uT*.004,0.));",
    " c+=band*(.35+.9*neb*neb)*vec3(.20,.20,.34)*.55;",
    " c+=band*fbm(q*9.+4.)*vec3(.22,.14,.28)*.18;",
    " vec3 s=stars(q,34.,.09,2.2,1.25)+stars(q+.37,90.,.11,1.45,.9)+stars(q+.71,210.,.10,1.0,.45);",
    " s*=smoothstep(0.,.05,y);",                                      // stars fade into the horizon haze
    " c+=s*near;",
    " c+=meteor(q);",
    " return c;}",
    "void main(){",
    " vec2 fc=gl_FragCoord.xy;float asp=uRes.x/uRes.y;",
    " vec2 uv=fc/uRes.y;float H=uH;float cx=asp*.5;",
    " vec2 mp=uMouse.xy/uRes.y;",
    " vec3 col;",
    " if(uv.y>=H){",
    "  vec2 q=vec2(uv.x-cx,uv.y-H);",
    "  float md=length(uv-mp);float near=1.+uMouse.z*1.2*exp(-md*md*90.);", // stars brighten near the cursor
    "  col=sky(q,near);",
    " }else{",
    "  float d=H-uv.y;float z=H/max(d,.0015);",                     // depth of this water pixel
    "  vec2 w=vec2((uv.x-cx)*z,z);",
    // slow swell + small waves (gradient only)
    "  vec2 gr=vec2(0.);",
    "  gr+=vec2(.30,1.)*cos(w.x*3.+w.y*10.-uT*.55)*.0045;",
    "  gr+=vec2(-.7,.8)*cos(-w.x*7.+w.y*17.+uT*.8)*.0028;",
    "  gr+=vec2(.9,.4)*cos(w.x*13.+w.y*5.-uT*1.1)*.0016;",
    "  gr+=vec2(.2,1.)*cos(w.x*2.+w.y*31.+uT*1.4)*.0012;",
    "  float crest=0.;",
    "  for(int i=0;i<NR;i++){vec4 r=uRip[i];if(r.w<=0.)continue;",
    "   float age=uT-r.z;if(age<0.||age>6.)continue;",
    "   vec2 dv=w-r.xy;float rr=length(dv)+1e-4;",
    "   float front=age*.32;float x=rr-front;",
    "   float env=exp(-x*x/(.0016+age*.006))*exp(-age*.75)*r.w;",
    "   env*=smoothstep(0.,.05,rr+.02);",
    "   float k=95.;float s=sin(k*x);",
    "   gr+=dv/rr*(-k*s*env*.0011);crest+=cos(k*x)*env;}",
    "  float fz=1./(1.+z*.9);",                                       // distant water: smaller distortion
    "  vec2 off=vec2(gr.x*.8,gr.y)*fz*.9;",
    "  vec2 rq=vec2(uv.x-cx+off.x,d+off.y*1.4);",                      // mirror about the horizon
    "  float fres=mix(.42,.95,exp(-d*7.));",                          // brighter mirror near the horizon
    "  col=sky(rq,1.)*fres;",
    "  col=mix(vec3(.010,.013,.034),col,.85);",
    "  col+=vec3(.62,.6,.95)*(max(crest,0.)*.15+abs(crest)*.04)*fz;",                // moonlit ripple crests
    "  float md=length(uv-mp);col+=vec3(.5,.48,.8)*.05*uMouse.z*exp(-md*md*60.);",
    "  col*=1.-.35*smoothstep(.0,H,d);",                              // darker toward the viewer
    " }",
    " float hl=exp(-pow((uv.y-H)*uRes.y/2.5,2.));col+=vec3(.75,.7,.95)*hl*.10;", // thin horizon line
    " vec2 vg=fc/uRes-.5;col*=1.-.35*dot(vg,vg);",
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
  var uRes = U("uRes"), uT = U("uT"), uH = U("uH"), uMouse = U("uMouse"), uRip = U("uRip"), uMet = U("uMet"), uMet2 = U("uMet2");

  /* ---- state ---- */
  var NR = 24, NM = 3;
  var rip = new Float32Array(NR * 4), ri = 0;
  var met = new Float32Array(NM * 4), met2 = new Float32Array(NM * 4), mi = 0;
  var W = 0, Hpx = 0, scale = 1, horizon = 0.56; // horizon height from the bottom, as a share of the screen height
  var t0 = performance.now(), now = 0;
  var mouse = { x: -1e4, y: -1e4, on: 0, target: 0, lx: -1e4, ly: -1e4, lt: 0 };

  function horizonFor() { return innerWidth < 700 ? 0.6 : 0.56; } // water fills the lower ~44%
  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var base = innerWidth < 700 ? 0.75 : 1;
    W = Math.max(1, Math.round(innerWidth * dpr * base * scale));
    Hpx = Math.max(1, Math.round(innerHeight * dpr * base * scale));
    cv.width = W; cv.height = Hpx; gl.viewport(0, 0, W, Hpx);
    horizon = horizonFor();
  }

  /* screen point (CSS px) → water world position, or null if it is sky */
  function toWorld(px, py) {
    var uvx = px / innerHeight, uvy = 1 - py / innerHeight;
    var d = horizon - uvy; if (d <= 0.004) return null;
    var z = horizon / d, cx = (innerWidth / innerHeight) * 0.5;
    return [(uvx - cx) * z, z];
  }
  function addRipple(px, py, strength) {
    var w = toWorld(px, py); if (!w) return;
    var k = ri * 4; rip[k] = w[0]; rip[k + 1] = w[1]; rip[k + 2] = now; rip[k + 3] = strength;
    ri = (ri + 1) % NR;
  }
  function addMeteor() {
    var asp = innerWidth / innerHeight, sky = 1 - horizon;
    var x0 = (Math.random() - 0.5) * asp * 0.9, y0 = sky * (0.55 + Math.random() * 0.4);
    var ang = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.5); // falling left or right
    var dx = Math.sin(ang), dy = -Math.cos(ang) * 0.75; var l = Math.hypot(dx, dy); dx /= l; dy /= l;
    var k = mi * 4;
    met[k] = x0; met[k + 1] = y0; met[k + 2] = now; met[k + 3] = 0.9 + Math.random() * 0.8;
    met2[k] = dx; met2[k + 1] = dy; met2[k + 2] = 0.12 + Math.random() * 0.14; met2[k + 3] = 0.7 + Math.random() * 0.6;
    mi = (mi + 1) % NM;
  }

  /* ---- input: the cursor (or a finger) touches the water ---- */
  function move(x, y, isTouch) {
    mouse.x = x; mouse.y = y; mouse.target = 1;
    var dx = x - mouse.lx, dy = y - mouse.ly, dist = Math.hypot(dx, dy), dt = now - mouse.lt;
    if (dist > (isTouch ? 14 : 22) || (dist > 3 && dt > 0.12)) {
      var s = Math.min(1.4, 0.35 + dist / 60);
      addRipple(x, y, s);
      mouse.lx = x; mouse.ly = y; mouse.lt = now;
    }
  }
  addEventListener("pointermove", function (e) { move(e.clientX, e.clientY, e.pointerType === "touch"); }, { passive: true });
  addEventListener("pointerdown", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; addRipple(e.clientX, e.clientY, 2.2); mouse.target = 1; }, { passive: true });
  addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY, true); }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.target = 0; });
  addEventListener("blur", function () { mouse.target = 0; });
  addEventListener("resize", size);

  /* ---- loop ---- */
  var nextMeteor = 1.5, nextDrop = 2, running = true, slow = 0, frames = 0, acc = 0, last = 0;
  function frame(ts) {
    if (!running) return;
    requestAnimationFrame(frame);
    var t = (ts - t0) / 1000;
    if (reduce.matches && t - now < 1 / 15) return; // calmer for people who asked for less motion
    var dt = t - now; now = t;

    if (!reduce.matches && now > nextMeteor) { addMeteor(); nextMeteor = now + 2.5 + Math.random() * 5; }
    if (now > nextDrop) { // a quiet drop now and then, so the water lives on phones too
      var asp = innerWidth, y = innerHeight * (1 - horizon) + Math.random() * innerHeight * horizon * 0.95;
      addRipple(Math.random() * asp, y + 4, 0.5 + Math.random() * 0.4);
      nextDrop = now + 2.2 + Math.random() * 3.5;
    }
    mouse.on += (mouse.target - mouse.on) * Math.min(1, dt * 4);

    gl.uniform2f(uRes, W, Hpx);
    gl.uniform1f(uT, now);
    gl.uniform1f(uH, horizon);
    var sx = W / innerWidth;
    gl.uniform3f(uMouse, mouse.x * sx, Hpx - mouse.y * sx, mouse.on);
    gl.uniform4fv(uRip, rip); gl.uniform4fv(uMet, met); gl.uniform4fv(uMet2, met2);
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

  function mount() {
    document.body.insertBefore(cv, document.body.firstChild);
    document.documentElement.classList.add("skywater");
    size(); requestAnimationFrame(frame);
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
