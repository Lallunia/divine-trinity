import assert from "node:assert/strict";
import Astronomy from "../vendor/astronomy.browser.min.js";
import "../identity.js";
import "../natal.js";
import "../horoscope.js";
const {snapshot, originalReason, loadOriginals, validTrio} = globalThis.DTIdentity;
const cards = ["MA05", "MA03", "MA18"].map((id, role) =>
  snapshot({id, role, k:"sun", s:1, how:"sign"}, "en", "Original reason " + role));
const later = ["MA14", "MA08", "MA06"].map((id, role) =>
  snapshot({id, role, k:"mars", s:8, how:"sign"}, "en", "Later profile " + role));
function client(rows){
  return {from(){ return {
    select(){ return {eq(_, user){ return {async maybeSingle(){ return {data:rows.has(user) ? {assignment:rows.get(user)} : null}; }}; }}; },
    async insert({user_id, assignment}){
      if(rows.has(user_id)) return {error:{code:"23505"}};
      rows.set(user_id, assignment); return {};
    }
  }; }};
}
const rows = new Map(), db = client(rows);
assert.ok(validTrio(cards));
assert.equal(validTrio([cards[2],cards[1],cards[0]]), false);
assert.equal(validTrio([{...cards[0],id:"PE00"},cards[1],cards[2]]), false);
assert.equal(originalReason(cards[0], "en", () => { throw Error("Must preserve original wording"); }), cards[0].reason);
assert.equal(originalReason(cards[0], "th", item => item.id + "/" + item.k + "/" + item.s), "MA05/sun/1");
assert.deepEqual(await loadOriginals(db,"new-user",null), null);
const [a,b] = await Promise.all([loadOriginals(db,"user-a",cards),loadOriginals(db,"user-a",later)]);
assert.equal(a[0].id,b[0].id);
assert.deepEqual(await loadOriginals(db,"user-a",later), a);
assert.deepEqual(await loadOriginals(db,"user-b",later), later);
assert.deepEqual(await loadOriginals(db,"user-a",null), cards);
assert.equal(rows.size, 2);
console.log("Original wording, translation basis, versioned IDs, account boundaries and concurrent insert recovery passed.");

// In Taurus and Libra the Sun, Ascendant and Venus can all fall in the same sign.
// The third role then exhausts both matches and takes the first unused card.
const {legacyTrio:trio, trioWhy} = globalThis.DTRead;
const {needsTieCorrection} = globalThis.DTIdentity;
for(const [sign, first] of [[1,"MA05"],[6,"MA11"]]){
  const longitude = sign * 30 + 15;
  const items = trio({lon:{sun:longitude,venus:longitude},asc:longitude});
  assert.deepEqual(items.map(i => [i.id,i.how]), [[first,"sign"],["MA03","planet"],["MA04","first_unused"]]);
  const why = trioWhy(items[2],"en","The Emperor");
  assert.match(why,/first unused card/);
  assert.doesNotMatch(why,/Venus's own card/);
  const fresh = snapshot(items[2],"en",why);
  assert.equal(needsTieCorrection(fresh),false);
  const original = Object.freeze({...fresh,basis:Object.freeze({...fresh.basis,how:"planet"}),reason:"The Emperor is Venus's own card."});
  assert.equal(needsTieCorrection(original),true);
  assert.equal(originalReason(original,"en",()=>""),"The Emperor is Venus's own card.");
  assert.equal(needsTieCorrection({...original,basis:null}),false);
}
const ordinary = trio({lon:{sun:45,venus:45},asc:75});
assert.deepEqual(ordinary.map(i => [i.id,i.how]), [["MA05","sign"],["MA06","sign"],["MA03","planet"]]);
assert.match(trioWhy(ordinary[2],"en","The Empress"),/The Empress is Venus's own card/);
assert.equal(needsTieCorrection(snapshot(ordinary[2],"en","Original")),false);
console.log("New tie explanations, retained legacy wording and unaffected sign/planet matches passed.");

globalThis.Astronomy = Astronomy;
const reference = DTChart.compute({date:"1991-05-01",time:"06:00",tmode:"exact",lat:0,lon:0,tz:"UTC"});
assert.equal(DTChart.signOf(reference.asc),1);       // Taurus Ascendant
assert.equal(DTChart.signOf(reference.lon.venus),2); // Venus itself is in Gemini
const ruler = trio(reference)[1];
assert.deepEqual(ruler,{id:"MA03",k:"asc",s:1,how:"planet",role:1});
const rulerReason = trioWhy(ruler,"en","The Empress");
assert.match(rulerReason,/Ascendant is in Taurus/);
assert.match(rulerReason,/Venus as the ruler of Taurus/);
assert.doesNotMatch(rulerReason,/Venus is in Taurus/);
assert.match(trioWhy(ruler,"th","The Empress"),/ลัคนา.*พฤษภ.*ดาวศุกร์/);
assert.match(trioWhy(ruler,"zh","The Empress"),/上升点.*金牛.*金星/);
const modern = snapshot(ruler,"en",rulerReason);
assert.equal(DTIdentity.needsRulerCorrection(modern),false);
const {explanationVersion,...legacy} = modern;
const before = Object.freeze({...legacy,reason:"Your Venus is in Taurus, whose card already holds another role."});
assert.equal(DTIdentity.needsRulerCorrection(before),true);
assert.equal(originalReason(before,"en",()=>""),before.reason);
assert.equal(DTIdentity.needsRulerCorrection({...before,basis:{...before.basis,k:"venus"}}),false);
console.log("Calculated Ascendant/ruler fixture and original explanation version checks passed.");
