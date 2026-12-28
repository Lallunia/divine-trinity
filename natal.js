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
    const zone = birth.place_status !== "text" && !birth.tzGuess && validZone(birth.tz) ? birth.tz : null;
    const hasPlace = birth.place_status !== "text" && coordinate(birth.lat, 90) && coordinate(birth.lon, 180);
    let timeIssue = zone ? null : "zone";
    let utc = null;
    if(zone && birth.tmode !== "unknown" && birth.time){
      const wall = localToUtc(birth.date, birth.time, null).getTime(), day = 86400000;
      // Try both sides of any civil-clock change. A gap has zero matches, a fold has two.
      const offsets = new Set([tzOffsetMin(wall - day, zone), tzOffsetMin(wall, zone), tzOffsetMin(wall + day, zone)]);
      const matches = [...offsets].filter(offset => tzOffsetMin(wall - offset * 60000, zone) === offset);
      if(matches.length === 1) utc = new Date(wall - matches[0] * 60000);
      else timeIssue = matches.length ? "fold" : "gap";
    }
    const timeKnown = !!utc;
    if(!utc) utc = localToUtc(birth.date, "12:00", zone);
    const {lon, speed} = positions(utc);
    const ch = {utc, timeKnown, timeIssue, approxTime:timeKnown && birth.tmode === "approx", hasPlace, tz:zone, lon, speed,
      retro:Object.fromEntries(Object.keys(speed).filter(k => k !== "node").map(k => [k, speed[k] < 0])), asc:null, mc:null, cusps:null, houseSystem:null};
    if(zone) ch.utcOffset = tzOffsetMin(utc.getTime(), zone);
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
  // Conservative bounds for date-only matching. Sample each interval at its midpoint,
  // then pad by 3 degrees per hour in BOTH directions for every point in that interval.
  // This deliberately generous guard covers even much faster motion than the geocentric
  // Moon's normal daily path. Cross-check: Swiss Ephemeris Moshier apparent longitude speeds
  // (SEFLG_MOSEPH | SEFLG_SPEED, result[3] / 24) for all ten bodies every 13.125 days
  // from 1900-01-01 to 2101-01-01 gave a sampled maximum of 0.641°/hour, rounded up.
  // Subdivide near boundaries; an unresolved sliver admits
  // both sectors. A station/retrograde return between samples cannot look falsely stable
  // merely because the endpoints share a sector. This is a preview model, not an ephemeris certificate.
  function dateSectorOptions(date, zone, divisions=36){
    if(divisions!==12 && divisions!==36) throw new RangeError("Unsupported sector count");
    const hour=3600000, width=360/divisions;
    let first=localToUtc(date,"00:00",zone).getTime(), last=localToUtc(date,"23:59",zone).getTime()+60000;
    if(!zone){
      const historic=Number(date.slice(0,4))<1900;
      first-=(historic ? 16 : 14)*hour; last+=(historic ? 16 : 12)*hour;
    }
    if(!Number.isFinite(first) || !Number.isFinite(last) || last<=first) throw new RangeError("Invalid civil date");
    const result={};
    for(const body of BODIES){
      const cells=new Set();
      function visit(a,b){
        const mid=(a+b)/2, longitude=norm(lonOf(body,new Date(mid)));
        const margin=3*((b-a)/hour/2)+.005; // small angular allowance in addition to the time envelope
        const low=Math.floor((longitude-margin)/width), high=Math.floor((longitude+margin)/width);
        if(low===high || b-a<=hour/12){
          for(let index=low;index<=high;index++) cells.add((index+divisions)%divisions);
        } else { visit(a,mid); visit(mid,b); }
      }
      visit(first,last);
      result[body]=Array.from(cells);
    }
    return result;
  }
  const dateSignOptions=(date,zone)=>dateSectorOptions(date,zone,12);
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
  const regionNames = new Map(), countryNames = new Map();
  // Strip Latin accents without dropping the vowel and tone marks of other scripts.
  const fold = value => String(value || "").normalize("NFKC").toLowerCase().normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC")
    .replace(/[’'‘.]/g, "").replace(/[-_–]/g, " ").replace(/\s+/g, " ").trim();
  function country(cc, lang){
    const locale = lang === "zht" ? "zh-Hant" : lang || "en";
    try{
      if(!regionNames.has(locale)) regionNames.set(locale, new Intl.DisplayNames([locale], {type:"region"}));
      return regionNames.get(locale).of(cc);
    }catch{ return cc; }
  }
  const countryAliases = {TH:["ประเทศไทย","ไทย","泰國","泰国","Siam"], GB:["UK","Great Britain","Britain","英国","英國"],
    US:["USA","United States of America","America","สหรัฐอเมริกา"], CN:["PRC","中国","中國"], TW:["台灣","台湾","臺灣"], AE:["UAE"]};
  function loadPlaces(){
    if(!placesP){
      const base = (document.querySelector('script[src*="natal.js"]') || {}).src || location.href;
      const read = async file => {
        const response = await fetch(new URL("data/" + file, base));
        if(!response.ok) throw new Error("places " + response.status);
        return response;
      };
      placesP = Promise.all([read("cities.tsv").then(r => r.text()), read("city-aliases.json").then(r => r.json()).catch(() => null)]).then(async ([txt, names]) => {
        const lines = txt.trimEnd().split(/\r?\n/), zones = lines.shift().split("\t");
        if(!lines.length || zones.length < 2 || !zones.every(z => /^[A-Za-z0-9_+./-]+$/.test(z))) throw new Error("Invalid place list");
        let extras = {};
        if(names?.version === 1 && names.rowCount === lines.length && root.crypto?.subtle){
          const bytes = await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
          const digest = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
          if(names.baseSha256 === digest) extras = names.places;
        }
        const duplicates = new Map();
        PLACES = lines.map((line, i) => {
          const [name, , cc, lat, lon, zone, pop] = line.split("\t");
          if(!name || !/^[A-Z]{2}$/.test(cc) || !coordinate(lat, 90) || !coordinate(lon, 180) ||
             !/^\d+$/.test(zone) || !zones[+zone] || !/^\d+$/.test(pop)) throw new Error("Invalid place row");
          const extra = extras[i], cityKey = cc + ":" + fold(name);
          duplicates.set(cityKey, (duplicates.get(cityKey) || 0) + 1);
          if(!countryNames.has(cc)){
            const variants = [cc, ...["en","sv","th","zh","zht"].map(lang => country(cc, lang)), ...(countryAliases[cc] || [])];
            countryNames.set(cc, [...new Set(variants.map(fold))]);
          }
          return {name, cc, cityKey, aliases:extra?.aliases || [], lat:+lat, lon:+lon, tz:zones[+zone], pop:+pop, region:extra?.region || "",
            keys:[...new Set([name, ...(extra?.aliases || [])].map(fold).filter(Boolean))]};
        });
        for(const p of PLACES) p.duplicate = duplicates.get(p.cityKey) > 1;
        return PLACES;
      }).catch(e => { placesP = null; throw e; });
    }
    return placesP;
  }
  function countries(text, prefix){
    const found = new Set();
    for(const [cc, names] of countryNames){
      if(names.some(name => name === text || (prefix && text.length >= 2 && name.startsWith(text)))) found.add(cc);
    }
    return found;
  }
  function placeQuery(query){
    const parts = String(query || "").replace(/[，、]/g, ",").split(",").map(fold);
    if(parts.length > 1 && parts[parts.length - 1]){
      const filter = countries(parts[parts.length - 1], true);
      return {city:parts[0], region:parts.slice(1,-1).join(" "), filter};
    }
    const full = parts[0];
    for(let i = full.indexOf(" "); i >= 0; i = full.indexOf(" ", i + 1)){
      const suffix = full.slice(i + 1);
      const filter = countries(suffix, suffix.length >= 3);
      if(filter.size) return {city:full.slice(0, i), region:"", filter, full};
    }
    return {city:full, region:"", filter:null};
  }
  function searchPlaces(query, limit = 8){
    if(!PLACES) return [];
    const {city, region, filter, full} = placeQuery(query);
    if(!city) return [];
    const ranks = [[],[],[],[]];
    for(const p of PLACES){
      // A city can have a country-looking suffix in its own name (e.g. Georgia).
      const key = filter && !filter.has(p.cc) ? full : city;
      if(!key || (region && !fold(p.region).startsWith(region))) continue;
      let rank = 4;
      for(let i = 0; i < p.keys.length; i++){
        const name = p.keys[i];
        if(name === key) rank = Math.min(rank, i === 0 ? 0 : 1);
        else if(name.startsWith(key)) rank = Math.min(rank, 2);
        else if(key.length > 2 && name.includes(key)) rank = Math.min(rank, 3);
      }
      if(rank < 4 && ranks[rank].length < limit) ranks[rank].push(p);
    }
    return ranks.flat().slice(0, limit);
  }
  const placeLabel = (p, lang) => [p.name, p.duplicate && p.region, country(p.cc, lang)].filter(Boolean).join(", ");
  // Legacy lookup callers may resolve only a unique exact result, never a population-ranked guess.
  async function resolvePlace(text){
    await loadPlaces();
    const {city, region, filter} = placeQuery(text);
    const matches = PLACES.filter(p => p.keys.includes(city) && (!filter || filter.has(p.cc)) && (!region || fold(p.region) === region));
    if(matches.length !== 1) return null;
    const p = matches[0];
    return {place:text, city:p.name, country:country(p.cc, "en"), country_code:p.cc, region:p.region || null, lat:p.lat, lon:p.lon, tz:p.tz};
  }
  function birthPlaceText(b){
    if(!b) return "";
    const place = String(b.place || "").trim();
    const city = place || b.city || "", region = b.country || b.country_code;
    if(!region || /[,，]/.test(city) || (place && b.city && place !== b.city)) return city;
    return [city, region].filter(Boolean).join(", ");
  }
  const coordinate = (v, max) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) && Number.isFinite(+v) && Math.abs(+v) <= max;
  function validZone(tz){
    if(!tz || typeof tz !== "string") return false;
    try{ tzOffsetMin(0, tz); return true; }catch{ return false; }
  }
  function savedPlace(b){
    const place = birthPlaceText(b);
    if(!place || b.place_status === "text" || b.tzGuess || !coordinate(b.lat, 90) || !coordinate(b.lon, 180) || !validZone(b.tz || b.timezone)) return null;
    return {place, city:b.city || null, country:b.country || null, country_code:b.country_code || null, region:b.region || null,
      lat:+b.lat, lon:+b.lon, tz:b.tz || b.timezone};
  }
  function birthPlaceFields(text, geo, old){
    const place = text.trim() || null, selected = place && geo?.place === place ? geo : null;
    const same = place && birthPlaceText(old) === place;
    const fields = {place, place_status:selected ? "selected" : (place ? "text" : null),
      city:selected?.city || (same && old.city) || null, country:selected?.country || (same && old.country) || null,
      country_code:selected?.country_code || (same && old.country_code) || null, region:selected?.region || (same && old.region) || null,
      lat:selected?.lat ?? null, lon:selected?.lon ?? null, tz:selected?.tz || null};
    if(old && "timezone" in old) fields.timezone = fields.tz;
    if(old && "tzGuess" in old) fields.tzGuess = false;
    return fields;
  }
  const pickerText = {
    en:{hint:"Enter a city and country, then choose a match.", loading:"Looking up places…", choose:"Choose the matching city and country.", none:"No places found. Try the local or English city name and country.", fail:"The place list could not load.", text:"Keep as text only", unverified:"Text only. Coordinates and time zone are unconfirmed.", selected:"Selected"},
    th:{hint:"พิมพ์เมืองและประเทศ แล้วเลือกสถานที่จากรายการ", loading:"กำลังค้นหาสถานที่…", choose:"เลือกเมืองและประเทศที่ตรงกับสถานที่เกิด", none:"ไม่พบสถานที่ ลองพิมพ์ชื่อเมืองเป็นภาษาท้องถิ่นหรือภาษาอังกฤษพร้อมประเทศ", fail:"โหลดรายชื่อสถานที่ไม่ได้", text:"เก็บเป็นข้อความเท่านั้น", unverified:"เก็บเป็นข้อความ ยังไม่ยืนยันพิกัดและเขตเวลา", selected:"เลือกแล้ว"},
    zh:{hint:"输入城市和国家或地区，然后从列表中选择。", loading:"正在查找地点…", choose:"请选择相符的城市和国家或地区。", none:"未找到地点。请尝试当地或英文城市名，并加上国家或地区。", fail:"无法加载地点列表。", text:"仅保留文字", unverified:"仅保留文字，坐标和时区尚未确认。", selected:"已选择"},
    zht:{hint:"輸入城市和國家或地區，然後從清單中選擇。", loading:"正在查找地點…", choose:"請選擇相符的城市和國家或地區。", none:"找不到地點。請嘗試當地或英文城市名，並加上國家或地區。", fail:"無法載入地點清單。", text:"僅保留文字", unverified:"僅保留文字，座標和時區尚未確認。", selected:"已選擇"}
  };
  let pickerCount = 0;
  function attachPlaces(input, o = {}){
    const lang = () => o.lang?.() || "en", words = () => pickerText[lang()] || pickerText.en;
    const id = "dt-places-" + ++pickerCount;
    const label = input.closest("label")?.querySelector(":scope > span");
    if(label){ if(!label.id) label.id = id + "-label"; input.setAttribute("aria-labelledby", label.id); }
    const wrap = document.createElement("div"); wrap.className = "plc"; input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    const list = document.createElement("ul"); list.className = "plc-list"; list.id = id; list.setAttribute("role","listbox"); list.hidden = true;
    const note = document.createElement("small"); note.className = "plc-note"; note.id = id + "-note"; note.setAttribute("role","status");
    const textButton = document.createElement("button"); textButton.type = "button"; textButton.className = "linkbtn plc-text"; textButton.hidden = true;
    wrap.append(list, note, textButton);
    input.setAttribute("role","combobox"); input.setAttribute("aria-autocomplete","list"); input.setAttribute("aria-expanded","false");
    input.setAttribute("aria-controls",id); input.setAttribute("aria-describedby",note.id); input.autocomplete = "off";
    let items = [], active = -1, request = 0, selected = null, acceptedText = "";
    function hide(){
      request++; items = []; active = -1; list.replaceChildren(); list.hidden = true;
      input.removeAttribute("aria-activedescendant"); input.setAttribute("aria-expanded","false");
    }
    function status(message){
      note.classList.remove("need");
      note.textContent = message;
      textButton.textContent = words().text;
      textButton.hidden = !o.allowText || !input.value.trim() || !!selected || acceptedText === input.value.trim();
    }
    function setNote(geo, savedText = false){
      hide(); selected = geo; acceptedText = !geo && savedText ? input.value.trim() : "";
      if(geo) status(words().selected + " · " + geo.place + " · " + Number(geo.lat).toFixed(2) + "°, " + Number(geo.lon).toFixed(2) + "° · " + geo.tz);
      else status(acceptedText ? words().unverified : words().hint);
    }
    function pick(p){
      const record = {place:placeLabel(p, lang()), city:p.name, country:country(p.cc, "en"), country_code:p.cc, region:p.region || null, lat:p.lat, lon:p.lon, tz:p.tz};
      input.value = record.place; setNote(record); o.onPick?.(record);
    }
    function show(){
      const typedCity = placeQuery(input.value).city;
      list.replaceChildren();
      items.forEach((p, i) => {
        const li = document.createElement("li"); li.setAttribute("role","option"); li.id = id + "-" + i; li.setAttribute("aria-selected","false");
        li.textContent = placeLabel(p, lang());
        const small = document.createElement("small");
        const matchedAlias = p.keys[0].includes(typedCity) ? "" : p.aliases.find(alias => fold(alias).includes(typedCity));
        small.textContent = " · " + [matchedAlias, !p.duplicate && p.region, p.lat.toFixed(3) + "°, " + p.lon.toFixed(3) + "°", p.tz].filter(Boolean).join(" · ");
        li.appendChild(small); li.addEventListener("pointerdown", e => e.preventDefault());
        li.addEventListener("click", e => { e.preventDefault(); pick(p); }); list.appendChild(li);
      });
      list.hidden = !items.length; input.setAttribute("aria-expanded", String(!!items.length));
    }
    async function suggest(){
      hide(); if(!input.value.trim() || selected) return;
      const seq = request;
      if(!PLACES) status(words().loading);
      try{
        await loadPlaces(); if(seq !== request || document.activeElement !== input) return;
        items = searchPlaces(input.value); show();
        const detail = items.length ? words().choose : words().none;
        status(acceptedText ? words().unverified + " " + detail : detail);
      }catch{ if(seq === request) status(words().fail); }
    }
    input.addEventListener("input", () => { selected = null; acceptedText = ""; o.onPick?.(null); status(words().hint); suggest(); });
    input.addEventListener("focus", () => { if(input.value.trim()) suggest(); else loadPlaces().catch(() => {}); });
    // Close the list only after a press is finished: closing it earlier moves the page, and the button under the finger is missed.
    let pressed = false;
    addEventListener("pointerdown", () => { pressed = true; }, true);
    ["pointerup","pointercancel"].forEach(n => addEventListener(n, () => { pressed = false; }, true));
    const hideSoon = () => setTimeout(() => { if(document.activeElement !== input) hide(); }, 120);
    input.addEventListener("blur", () => { if(pressed) addEventListener("pointerup", hideSoon, {once:true}); else hideSoon(); });
    input.addEventListener("keydown", e => {
      if(e.isComposing || list.hidden) return;
      if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); hide(); }
      else if(e.key === "Enter" && active >= 0){ e.preventDefault(); pick(items[active]); }
      else if(e.key === "ArrowDown" || e.key === "ArrowUp"){
        e.preventDefault(); if(active >= 0) list.children[active].setAttribute("aria-selected","false");
        active = e.key === "ArrowDown" ? (active + 1) % items.length : (active <= 0 ? items.length - 1 : active - 1);
        const row = list.children[active]; row.setAttribute("aria-selected","true"); input.setAttribute("aria-activedescendant",row.id); row.scrollIntoView({block:"nearest"});
      }
    });
    textButton.addEventListener("click", e => { e.preventDefault(); input.focus(); setNote(null, true); });
    setNote(null);
    const settled = () => !input.value.trim() || selected?.place === input.value.trim() || acceptedText === input.value.trim();
    // On save: a typed city with exactly one match is chosen for the person. Otherwise the list opens with a clear request.
    async function settle(){
      if(settled()) return true;
      const typed = input.value;
      const only = await resolvePlace(typed).catch(() => null);
      if(input.value !== typed) return false;
      const match = only && searchPlaces(typed).find(p => p.lat === only.lat && p.lon === only.lon);
      if(match){ pick(match); return true; }
      input.focus(); await suggest(); note.classList.add("need"); wrap.scrollIntoView({block:"center"}); return false;
    }
    return {setNote, settle};
  }

  root.DTChart = {BODIES, compute, positions, dateSignOptions, dateSectorOptions, transitsAt, transitWindow, transitSpans, loadPlaces, searchPlaces, attachPlaces, resolvePlace, birthPlaceText, birthPlaceFields, savedPlace, placeLabel, localToUtc, tzOffsetMin, houseOf, aspectBetween, signOf, norm, sep,
    RULER, TRAD_RULER, ELEM, MODE, meanNode, angles, version:"natal-1.0 (Astronomy Engine 2.1.19, Placidus, mean node)"};
})(typeof window !== "undefined" ? window : globalThis);
