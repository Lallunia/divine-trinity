/* Divine Trinity · natal chart engine (runs in the browser, nothing is sent anywhere)
   Planet positions: Astronomy Engine (MIT, vendor/astronomy.browser.min.js), apparent geocentric tropical
   longitudes of date. Houses: Placidus (Porphyry above the polar circles), Ascendant and Midheaven from the
   local sidereal time and the true obliquity. Lunar node: mean node.
   Birth time → UTC uses the browser's IANA time-zone database (Intl), which includes historical daylight saving.
   Cross-checked against the Swiss Ephemeris in tools/check-natal.js. */
(function(root){
  "use strict";
  const BODIES = ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto"];
  const AE = {mercury:"Mercury", venus:"Venus", mars:"Mars", jupiter:"Jupiter", saturn:"Saturn", uranus:"Uranus", neptune:"Neptune", pluto:"Pluto"};
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const norm = x => ((x % 360) + 360) % 360;
  const A = () => root.Astronomy;

  /* ---------- time ---------- */
  const fmtCache = {};
  function tzOffsetMin(utcMs, tz){ // minutes east of UTC for this zone at this instant
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat("en-US", {timeZone:tz, hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit"}));
    const p = {}; f.formatToParts(new Date(utcMs)).forEach(x => p[x.type] = x.value);
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
  }
  function localToUtc(date, time, tz){ // "YYYY-MM-DD", "HH:MM", IANA zone → Date (UTC)
    const [y, m, d] = date.split("-").map(Number); const [h, mi] = (time || "12:00").split(":").map(Number);
    const guess = Date.UTC(y, m - 1, d, h, mi || 0);
    if(!tz) return new Date(guess);
    let off = tzOffsetMin(guess, tz), utc = guess - off * 60000;
    const off2 = tzOffsetMin(utc, tz); if(off2 !== off){ utc = guess - off2 * 60000; }
    return new Date(utc);
  }

  /* ---------- positions ---------- */
  function lonOf(body, date){
    const a = A();
    if(body === "sun") return a.SunPosition(date).elon;
    if(body === "moon") return a.EclipticGeoMoon(date).lon;
    return a.Ecliptic(a.GeoVector(AE[body], date, true)).elon;
  }
  function meanNode(date){
    const T = (date.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525;
    return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441 - T * T * T * T / 60616000);
  }
  function positions(date){
    const o = {}, speed = {};
    const d2 = new Date(date.getTime() + 3600000), d0 = new Date(date.getTime() - 3600000);
    BODIES.forEach(b => { o[b] = norm(lonOf(b, date)); speed[b] = ((norm(lonOf(b, d2)) - norm(lonOf(b, d0)) + 540) % 360 - 180) * 12; }); // degrees per day
    o.node = meanNode(date); speed.node = -0.053;
    return {lon:o, speed};
  }

  /* ---------- angles & houses ---------- */
  function angles(date, lat, lon){
    const a = A(), t = a.MakeTime(date);
    const eps = a.e_tilt(t).tobl * D2R;
    const ramc = norm(a.SiderealTime(date) * 15 + lon) * D2R, phi = lat * D2R;
    const mc = norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * R2D);
    let asc = norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) * R2D);
    if(norm(asc - mc) > 180) asc = norm(asc + 180); // polar latitudes: keep the Ascendant in the eastern half
    return {asc, mc, ramc, eps, phi};
  }
  function placidus(g){
    const {ramc, eps, phi} = g;
    const raToLon = r => norm(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(eps)) * R2D);
    const cusp = (f, below) => {
      let r = ramc + (below ? Math.PI - f * Math.PI / 2 : f * Math.PI / 2);
      for(let i = 0; i < 60; i++){
        const l = raToLon(r) * D2R, dec = Math.asin(Math.sin(eps) * Math.sin(l));
        const x = Math.tan(phi) * Math.tan(dec); if(Math.abs(x) >= 1) return null;
        const ad = Math.asin(x);
        const next = below ? ramc + Math.PI - f * (Math.PI / 2 - ad) : ramc + f * (Math.PI / 2 + ad);
        if(Math.abs(next - r) < 1e-10){ r = next; break; } r = next;
      }
      return raToLon(r);
    };
    const c11 = cusp(1/3, false), c12 = cusp(2/3, false), c2 = cusp(2/3, true), c3 = cusp(1/3, true);
    if([c11, c12, c2, c3].some(v => v == null || isNaN(v))) return null;
    const h = [g.asc, c2, c3, norm(g.mc + 180), norm(c11 + 180), norm(c12 + 180), norm(g.asc + 180), norm(c2 + 180), norm(c3 + 180), g.mc, c11, c12];
    return h;
  }
  function porphyry(g){
    const h = new Array(12);
    const arcAI = norm(norm(g.mc + 180) - g.asc); // ASC → IC (houses 1–3)
    const arcIM = 180 - arcAI;                    // IC → DSC (houses 4–6)
    h[0] = g.asc; h[1] = norm(g.asc + arcAI / 3); h[2] = norm(g.asc + 2 * arcAI / 3);
    h[3] = norm(g.mc + 180); h[4] = norm(h[3] + arcIM / 3); h[5] = norm(h[3] + 2 * arcIM / 3);
    for(let i = 6; i < 12; i++) h[i] = norm(h[i - 6] + 180);
    return h;
  }
  function houseOf(lon, cusps){
    if(!cusps) return null;
    for(let i = 0; i < 12; i++){ const a = cusps[i], b = cusps[(i + 1) % 12]; const span = norm(b - a), d = norm(lon - a); if(d < span) return i + 1; }
    return 1;
  }

  /* ---------- aspects ---------- */
  const ASPECTS = [[0, "conjunction"], [60, "sextile"], [90, "square"], [120, "trine"], [180, "opposition"]];
  const sep = (a, b) => { let d = Math.abs(norm(a - b)); return d > 180 ? 360 - d : d; };
  function aspectBetween(a, b, orbs){
    const d = sep(a, b);
    for(const [ang, name] of ASPECTS){ const orb = Math.abs(d - ang); const max = typeof orbs === "function" ? orbs(ang) : (orbs || 8); if(orb <= max) return {ang, name, orb}; }
    return null;
  }
  const LUM = {sun:1, moon:1};
  function natalOrb(p, q){ return ang => (LUM[p] || LUM[q] ? (ang === 60 ? 6 : 9) : (ang === 60 ? 5 : 7)); }

  /* ---------- the chart ---------- */
  /* birth: {date:"YYYY-MM-DD", time:"HH:MM"|null, tmode:"exact"|"approx"|"unknown", lat, lon, tz, place} */
  function compute(birth){
    if(!birth || !birth.date || !A()) return null;
    const timeKnown = birth.tmode !== "unknown" && !!birth.time;
    const hasPlace = isFinite(birth.lat) && isFinite(birth.lon) && birth.lat !== null && birth.lon !== null;
    const utc = localToUtc(birth.date, timeKnown ? birth.time : "12:00", birth.tz || null);
    const {lon, speed} = positions(utc);
    const ch = {utc, timeKnown, approxTime:birth.tmode === "approx", hasPlace, tz:birth.tz || null, lon, speed,
      retro:Object.fromEntries(Object.keys(speed).filter(k => k !== "node").map(k => [k, speed[k] < 0])), asc:null, mc:null, cusps:null, houseSystem:null};
    if(birth.tz) ch.utcOffset = tzOffsetMin(utc.getTime(), birth.tz);
    if(timeKnown && hasPlace){
      const g = angles(utc, +birth.lat, +birth.lon); ch.asc = g.asc; ch.mc = g.mc;
      const p = Math.abs(birth.lat) < 66 ? placidus(g) : null;
      ch.cusps = p || porphyry(g); ch.houseSystem = p ? "Placidus" : "Porphyry";
    }
    ch.house = k => houseOf(ch.lon[k] != null ? ch.lon[k] : k, ch.cusps);
    const keys = BODIES.concat(["node"]).concat(ch.asc != null ? ["asc", "mc"] : []);
    const pos = Object.assign({}, lon, ch.asc != null ? {asc:ch.asc, mc:ch.mc} : {});
    ch.aspects = [];
    keys.forEach((p, i) => keys.slice(i + 1).forEach(q => {
      if((p === "asc" && q === "mc") || (p === "node" || q === "node") && (p === "asc" || q === "asc" || p === "mc" || q === "mc")) return;
      const a = aspectBetween(pos[p], pos[q], natalOrb(p, q)); if(a) ch.aspects.push(Object.assign({p, q}, a));
    }));
    ch.aspects.sort((x, y) => x.orb - y.orb);
    ch.elements = balance(ch); ch.dominant = dominantPlanets(ch);
    return ch;
  }
  const signOf = lon => Math.floor(norm(lon) / 30);
  const ELEM = ["fire","earth","air","water"], MODE = ["cardinal","fixed","mutable"];
  const RULER = ["mars","venus","mercury","moon","sun","mercury","venus","pluto","jupiter","saturn","uranus","neptune"];
  const TRAD_RULER = ["mars","venus","mercury","moon","sun","mercury","venus","mars","jupiter","saturn","saturn","jupiter"];
  function balance(ch){
    const w = {sun:3, moon:3, mercury:2, venus:2, mars:2, jupiter:1, saturn:1, uranus:.5, neptune:.5, pluto:.5, asc:3};
    const el = {fire:0, earth:0, air:0, water:0}, md = {cardinal:0, fixed:0, mutable:0};
    Object.keys(w).forEach(k => { const l = k === "asc" ? ch.asc : ch.lon[k]; if(l == null) return; const s = signOf(l); el[ELEM[s % 4]] += w[k]; md[MODE[s % 3]] += w[k]; });
    return {el, md};
  }
  function dominantPlanets(ch){ // simple, transparent score: angularity, aspects, rulership of Sun/Moon/Asc signs
    const score = {}; BODIES.forEach(b => score[b] = 0);
    BODIES.forEach(b => { const h = ch.house(b); if(h && [1,4,7,10].includes(h)) score[b] += 3; if(h && [2,5,8,11].includes(h)) score[b] += 1; });
    ch.aspects.forEach(a => { [a.p, a.q].forEach(k => { if(score[k] != null) score[k] += a.orb < 2 ? 2 : 1; }); });
    [ch.lon.sun, ch.lon.moon, ch.asc].forEach((l, i) => { if(l == null) return; score[RULER[signOf(l)]] += i === 2 ? 3 : 2; });
    return Object.entries(score).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }

  /* ---------- transits ---------- */
  const TR_ORB = {moon:4, sun:2, mercury:2, venus:2, mars:2, jupiter:2, saturn:2, uranus:1.5, neptune:1.5, pluto:1.5};
  function transitsAt(ch, date, opts){
    opts = opts || {};
    const now = positions(date), out = [];
    const targets = BODIES.concat(ch.asc != null ? ["asc", "mc"] : []);
    const tbodies = opts.bodies || BODIES;
    tbodies.forEach(tp => targets.forEach(np => {
      const nl = np === "asc" ? ch.asc : np === "mc" ? ch.mc : ch.lon[np];
      const orbMax = (opts.orb && opts.orb[tp]) || TR_ORB[tp];
      const a = aspectBetween(now.lon[tp], nl, () => orbMax); if(!a) return;
      // applying if the orb shrinks over the next hours
      const later = norm(now.lon[tp] + now.speed[tp] / 24); const a2 = sep(later, nl); const d1 = sep(now.lon[tp], nl);
      const applying = Math.abs(a2 - a.ang) < Math.abs(d1 - a.ang);
      out.push({tp, np, ang:a.ang, name:a.name, orb:a.orb, applying, house:houseOf(now.lon[tp], ch.cusps), retro:now.speed[tp] < 0});
    }));
    return {now, list:out};
  }
  /* strongest moments between two dates: for each transit pair, the day it is tightest */
  function transitWindow(ch, from, days, bodies, step){
    step = step || 1; const best = {};
    for(let i = 0; i <= days; i += step){
      const d = new Date(from.getTime() + i * 86400000);
      transitsAt(ch, d, {bodies}).list.forEach(x => { const k = x.tp + x.ang + x.np; if(!best[k] || x.orb < best[k].orb) best[k] = Object.assign({date:d}, x); });
    }
    return Object.values(best);
  }

  /* periods in orb: start, exact (tightest) and end of each transit between two dates */
  function transitSpans(ch, from, days, bodies, step, orb){
    step = step || 1; const open = {}, done = [];
    for(let i = 0; i <= days; i += step){
      const d = new Date(from.getTime() + i * 86400000), seen = {};
      transitsAt(ch, d, {bodies, orb}).list.forEach(x => { const k = x.tp + "|" + x.ang + "|" + x.np; seen[k] = 1;
        const s = open[k]; if(!s) open[k] = Object.assign({start:d, end:d, exact:d, min:x.orb, open0:i === 0}, x);
        else { s.end = d; if(x.orb < s.min){ s.min = x.orb; s.exact = d; s.orb = x.orb; s.house = x.house; } } });
      Object.keys(open).forEach(k => { if(!seen[k]){ done.push(open[k]); delete open[k]; } });
    }
    Object.values(open).forEach(s => { s.openEnd = true; done.push(s); });
    return done.sort((a, b) => a.exact - b.exact);
  }

  /* ---------- birth places (data/cities.tsv, GeoNames CC BY 4.0), loaded only when needed ---------- */
  let PLACES = null, placesP = null;
  const fold = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  let regionNames = null;
  function country(cc, lang){
    try{ regionNames = regionNames && regionNames.lang === lang ? regionNames : Object.assign(new Intl.DisplayNames([lang === "zht" ? "zh-Hant" : lang || "en"], {type:"region"}), {lang}); return regionNames.of(cc); }catch(e){ return cc; }
  }
  const enNames = (() => { try{ return new Intl.DisplayNames(["en"], {type:"region"}); }catch(e){ return null; } })();
  function loadPlaces(){
    if(PLACES) return Promise.resolve(PLACES);
    if(!placesP){
      const base = (document.querySelector('script[src*="natal.js"]') || {}).src || location.href;
      placesP = fetch(new URL("data/cities.tsv", base)).then(r => { if(!r.ok) throw new Error("places " + r.status); return r.text(); }).then(txt => {
        const lines = txt.split("\n"), tzs = lines[0].split("\t");
        PLACES = lines.slice(1).filter(Boolean).map(l => { const f = l.split("\t"); return {name:f[0], alt:f[1], cc:f[2], lat:+f[3], lon:+f[4], tz:tzs[+f[5]], pop:+f[6], k:fold(f[0]), ka:fold(f[1])}; });
        return PLACES;
      }).catch(e => { placesP = null; throw e; });
    }
    return placesP;
  }
  function searchPlaces(q, n){
    if(!PLACES) return [];
    n = n || 8; const parts = String(q || "").split(","); const city = fold(parts[0]), ctry = fold(parts.slice(1).join(","));
    if(!city) return [];
    const okC = p => !ctry || fold(p.cc) === ctry || fold(enNames ? enNames.of(p.cc) : "").startsWith(ctry) || fold(country(p.cc, "sv")).startsWith(ctry);
    const pre = [], inc = [];
    for(const p of PLACES){
      if(pre.length >= n) break;
      if(p.k.startsWith(city) || (p.ka && p.ka.split(",").some(a => a.startsWith(city)))){ if(okC(p)) pre.push(p); }
      else if(city.length > 2 && inc.length < n && p.k.includes(city) && okC(p)) inc.push(p);
    }
    const exact = pre.filter(p => p.k === city);
    return exact.concat(pre.filter(p => p.k !== city), inc).slice(0, n);
  }
  const placeLabel = (p, lang) => p.name + ", " + country(p.cc, lang);
  /* attach a suggestion list to a text input; onPick({place, lat, lon, tz}) */
  function attachPlaces(input, o){
    o = o || {}; const lang = () => (o.lang ? o.lang() : "en");
    const wrap = document.createElement("div"); wrap.className = "plc"; input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    const list = document.createElement("ul"); list.className = "plc-list"; list.setAttribute("role", "listbox"); list.hidden = true; wrap.appendChild(list);
    const note = document.createElement("small"); note.className = "plc-note"; wrap.appendChild(note);
    input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list"); input.setAttribute("aria-expanded", "false"); input.autocomplete = "off";
    let items = [], act = -1;
    const show = () => { list.textContent = ""; items.forEach((p, i) => { const li = document.createElement("li"); li.setAttribute("role", "option"); li.id = "plc" + i + Math.random().toString(36).slice(2, 5);
        li.setAttribute("aria-selected", i === act ? "true" : "false"); li.textContent = placeLabel(p, lang());
        const s = document.createElement("small"); s.textContent = " " + p.lat.toFixed(2) + "°, " + p.lon.toFixed(2) + "° · " + p.tz; li.appendChild(s);
        li.addEventListener("mousedown", e => { e.preventDefault(); pick(p); }); list.appendChild(li); if(i === act) input.setAttribute("aria-activedescendant", li.id); });
      list.hidden = !items.length; input.setAttribute("aria-expanded", items.length ? "true" : "false"); };
    const pick = p => { input.value = placeLabel(p, lang()); items = []; show(); setNote(p); o.onPick && o.onPick({place:input.value, lat:p.lat, lon:p.lon, tz:p.tz}); };
    const setNote = p => { note.textContent = p ? (o.okText ? o.okText(p) : "✓ " + p.lat.toFixed(2) + "°, " + p.lon.toFixed(2) + "° · " + p.tz) : (o.hint ? o.hint() : ""); };
    input.addEventListener("input", () => { o.onPick && o.onPick(null); setNote(null);
      loadPlaces().then(() => { items = searchPlaces(input.value, 8); act = items.length ? 0 : -1; show(); }).catch(() => { note.textContent = o.failText ? o.failText() : "Place list could not load."; }); });
    input.addEventListener("keydown", e => {
      if(list.hidden) return;
      if(e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length; show(); }
      else if(e.key === "Enter" && act >= 0){ e.preventDefault(); pick(items[act]); }
      else if(e.key === "Escape"){ items = []; show(); }
    });
    input.addEventListener("blur", () => setTimeout(() => { items = []; show(); }, 120));
    input.addEventListener("focus", () => loadPlaces().catch(() => {}));
    return {setNote:(geo) => setNote(geo && isFinite(geo.lat) ? {lat:geo.lat, lon:geo.lon, tz:geo.tz} : null)};
  }
  /* for birth details saved before places had coordinates: best guess from the text (largest matching place) */
  function resolvePlace(text){ return loadPlaces().then(() => { const r = searchPlaces(text, 1)[0]; return r ? {place:text, lat:r.lat, lon:r.lon, tz:r.tz, guessed:placeLabel(r, "en")} : null; }); }

  root.DTChart = {BODIES, compute, positions, transitsAt, transitWindow, transitSpans, loadPlaces, searchPlaces, attachPlaces, resolvePlace, placeLabel, localToUtc, tzOffsetMin, houseOf, aspectBetween, signOf, norm, sep,
    RULER, TRAD_RULER, ELEM, MODE, meanNode, angles, version:"natal-1.0 (Astronomy Engine 2.1.19, Placidus, mean node)"};
})(typeof window !== "undefined" ? window : globalThis);
