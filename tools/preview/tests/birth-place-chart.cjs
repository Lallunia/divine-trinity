// Run with node --test tools/preview/tests/birth-place-chart.cjs. No live services are needed.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");

const root = path.resolve(__dirname, "../../..");
const code = fs.readFileSync(path.join(root, "natal.js"), "utf8");
const astronomy = require(path.join(root, "vendor/astronomy.browser.min.js"));
function engine(overrides = {}){
  const ctx = {Astronomy:astronomy, URL, Intl, Date, TextEncoder, crypto:webcrypto,
    document:{querySelector:() => ({src:"https://preview.invalid/natal.js"})},
    fetch:async url => {
      const file = path.basename(url.pathname);
      const content = overrides[file] ?? fs.readFileSync(path.join(root, "data", file), "utf8");
      return {ok:true, text:async () => content, json:async () => JSON.parse(content)};
    }};
  vm.runInNewContext(code, ctx);
  return ctx.DTChart;
}
const C = engine();
const birth = {time:"12:00", tmode:"exact", date:"2024-07-01", place:"Stockholm, Sweden",
  city:"Stockholm", country:"Sweden", country_code:"SE", lat:59.329, lon:18.069, tz:"Europe/Stockholm"};

test("selected local time converts using the saved city and time zone", () => {
  const stockholm = C.compute(birth);
  assert.equal(stockholm.utc.toISOString(), "2024-07-01T10:00:00.000Z");
  assert.ok(stockholm.timeKnown && Number.isFinite(stockholm.asc));
  const bangkok = C.compute({...birth, place:"Bangkok, Thailand", lat:13.754, lon:100.501, tz:"Asia/Bangkok"});
  assert.equal(bangkok.utc.toISOString(), "2024-07-01T05:00:00.000Z");
  assert.ok(bangkok.timeKnown && Number.isFinite(bangkok.asc));
});
test("unresolved, unknown, skipped and repeated local times have no timed chart angles", () => {
  for(const [delta, issue] of [
    [{tz:null}, "zone"], [{tz:"Bad/Zone"}, "zone"], [{tzGuess:true}, "zone"], [{place_status:"text"}, "zone"],
    [{date:"2024-03-31", time:"02:30"}, "gap"], [{date:"2024-10-27", time:"02:30"}, "fold"], [{tmode:"unknown"}, null]
  ]){
    const ch = C.compute({...birth, ...delta});
    assert.equal(ch.timeKnown, false);
    assert.equal(ch.asc, null);
    assert.equal(ch.cusps, null);
    assert.equal(ch.timeIssue, issue);
    if(issue === "zone") assert.equal(ch.utc.toISOString(), "2024-07-01T12:00:00.000Z");
  }
  assert.equal(C.compute({...birth, date:"2024-03-31", time:"03:30"}).utc.toISOString(), "2024-03-31T01:30:00.000Z");
  assert.equal(C.compute({...birth, lat:"", lon:""}).hasPlace, false);
});
test("Trinorya receives all Moon signs possible on an unknown-zone civil date and its clock precision", () => {
  const page = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const source = page.slice(page.indexOf("function trnChart(ms)"), page.indexOf("async function answer(intent, owner)"));
  const b = {date:"2024-04-06", time:"10:00", tmode:"exact", place_status:"text"};
  const context = {MYC:{birth:b, chart:C.compute(b)}, DTChart:C, signOf:C.signOf, $:() => ({checked:true})};
  const payload = vm.runInNewContext(source + '\ntrnChart(["western"])', context);
  assert.equal(payload.time_known, false);
  assert.equal(payload.time_uncertainty, "Birth time zone unconfirmed");
  assert.deepEqual(Array.from(payload.placements.moon.possible_signs), ["Aquarius", "Pisces", "Aries"]);
  assert.equal(payload.placements.moon.degree, undefined);
  assert.equal(payload.asc, undefined);
  assert.deepEqual(Array.from(C.dateSignOptions(b.date, "UTC").moon), [11]);
});
test("legacy names and selected coordinates survive edits, and no stale location survives a replacement", () => {
  const old = {...birth, place:null, timezone:birth.tz, tz:null};
  assert.equal(C.birthPlaceText(old), "Stockholm, Sweden");
  assert.equal(C.savedPlace(old).tz, "Europe/Stockholm");
  assert.equal(C.savedPlace({...old, lat:0, lon:0}).lat, 0);
  assert.equal(C.savedPlace({...old, lat:"", lon:0}), null);
  assert.equal(C.savedPlace({...old, tzGuess:true}), null);
  const fields = C.birthPlaceFields("An unlisted village", C.savedPlace(old), old);
  assert.equal(fields.place_status, "text");
  for(const key of ["lat","lon","tz","timezone","country_code","city","country","region"]) assert.equal(fields[key], null, key);
  const verified = C.birthPlaceFields(birth.place, C.savedPlace(birth), {...old, tzGuess:true});
  assert.equal(verified.place_status, "selected");
  assert.equal(verified.tzGuess, false);
  assert.equal(verified.tz, birth.tz);
});
test("lookup searches accented names and localized country names, giving exact matches priority", async () => {
  await C.loadPlaces();
  for(const [q, name, cc] of [
    ["Malmo Sverige","Malmö","SE"], ["London, Canada","London","CA"], ["Stockholm, 瑞典","Stockholm","SE"],
    ["Bangkok ประเทศไทย","Bangkok","TH"], ["กรุงเทพฯ ประเทศไทย","Bangkok","TH"],
    ["สุรินทร์ ไทย","Surin","TH"], ["北京，中国","Beijing","CN"], ["Gothenburg Sweden","Göteborg","SE"], ["Paris Fra","Paris","FR"], ["New York City, U.S.A.","New York City","US"]
  ]){
    const rows = C.searchPlaces(q);
    assert.equal(rows[0]?.name, name, q);
    assert.ok(rows.every(p => p.cc === cc), q);
  }
  assert.equal(await C.resolvePlace("Springfield, US"), null);
  assert.equal(await C.resolvePlace("Lond, Canada"), null);
  assert.equal((await C.resolvePlace("London, Canada")).tz, "America/Toronto");
  const ow = C.searchPlaces("Springfield, US", 100).filter(p => p.name === "Springfield");
  assert.ok(ow.length > 1);
  assert.ok(ow.some(p => C.placeLabel(p, "en") === "Springfield, Massachusetts, United States"));
  assert.equal(C.searchPlaces("Springfield, Massachusetts, US")[0].region, "Massachusetts");
  assert.equal(C.searchPlaces("zzxyqqx undoubtedlymissing").length, 0);
});
test("malformed cached place data raises a lookup error and a fresh load can retry", async () => {
  const overrides = {"cities.tsv":"<!doctype html><html></html>", "city-aliases.json":"{}"};
  const bad = engine(overrides);
  await assert.rejects(bad.loadPlaces(), /Invalid place list/);
  overrides["cities.tsv"] = "Europe\/Stockholm\tAsia\/Bangkok\nStockholm\t\tSE\t59.329\t18.069\t0\t1515017";
  await bad.loadPlaces();
  assert.equal(bad.searchPlaces("Stockholm, SE")[0].name,"Stockholm");
});
