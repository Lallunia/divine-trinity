const {test} = require("node:test");
const assert = require("node:assert/strict");
require("../../../reading-history.js");
const {consentFields, turns, compactDraw} = globalThis.DTReadingHistory;

test("consent comes from the chosen practice and permitted birth fields", () => {
  const birth = { date:"2000-01-01", time:null, lat:0, place:"", note:"private" };
  assert.deepEqual(consentFields(birth,false,["western"]), []);
  assert.deepEqual(consentFields(birth,true,["tarot"]), []);
  assert.deepEqual(consentFields(null,true,["western"]), []);
  assert.deepEqual(consentFields(birth,true,["western"]), ["date","lat"]);
});

test("reopening reads all pages in stable order without an agent request", async () => {
  const data = Array.from({length:207},(_,i) => ({id:i+1}));
  const calls = [];
  const client = {
    from(table) {
      assert.equal(table,"trn_reading_turns");
      return {
        select(){ return this; },
        eq(key,value){ calls.push([key,value]); return this; },
        gt(key,value){ assert.equal(key,"id"); this.after=value; return this; },
        order(key){ assert.equal(key,"id"); return this; },
        limit(n){ return Promise.resolve({data:data.filter(x => x.id > this.after).slice(0,n)}); }
      };
    }
  };
  assert.deepEqual(await turns(client,"member1","sess_one"),data);
  assert.deepEqual(calls, Array.from({length:3}, () => [["user_id","member1"],["session_id","sess_one"]]).flat());
});

test("card identity, orientation and position survive a restored spread", () => {
  assert.deepEqual(compactDraw([{card_id:"SW09",orientation:"reversed",position:"Advice"}]), [{id:"SW09",rev:true,pos:"Advice"}]);
});
