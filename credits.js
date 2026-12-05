/* Divine Trinity · beta credits (no payment yet).
   Every signed-in account gets free beta credits, earns more from the Daily Card, and spends them on
   premium things: unlocking a card artwork, an extra Tarot session, Trinorya after today's free credits.
   The balance lives in Supabase (dt_wallet / dt_credit_log). Prices and rules are checked in the database,
   never here. Buying credits shows "Coming soon".
   If the database part is not switched on yet, `live` stays false and the site keeps its labelled samples.
   Needs auth.js. Exposes window.DTCredits and fires a "dt-credits" event on document after each change. */
(function(){
  "use strict";
  const sb = () => window.DTAuth && window.DTAuth.client;
  const blank = {ready:false, signedIn:false, live:false, balance:0, startCredits:100, dailyCard:10,
    prices:{deck_artwork:40, tarot_session:5}, lastDaily:null, unlocks:[], history:[]};
  let st = Object.assign({}, blank);
  let pending = null;
  let generation = 0;

  // The visitor's own calendar day as YYYY-MM-DD (the Daily Card follows the local day).
  const dayISO = (d) => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const emit = () => { try{ document.dispatchEvent(new CustomEvent("dt-credits", {detail:st})); }catch(e){} };
  const merge = (o) => { st = Object.assign({}, st, o); };

  function refresh(){
    if(!st.signedIn) return Promise.resolve(st);
    if(pending) return pending;
    const version = generation;
    pending = (async () => {
      try{
        const { data, error } = await sb().rpc("dt_my_wallet");
        if(version !== generation) return st;
        if(!error && data?.signedIn && Number.isFinite(data.balance)){
          merge(Object.assign({prices:blank.prices}, data, {ready:true, live:true}));
        } else merge({ready:true, live:false});
      }catch(e){ if(version === generation) merge({ready:true, live:false}); }
      return st;
    })().finally(() => {
      if(version === generation){ pending = null; emit(); }
    });
    return pending;
  }

  function onSession(event, session){
    const userId = session?.user?.id || null;
    if(st.userId !== userId){
      generation++;
      pending = null;
      st = Object.assign({}, blank, {userId, signedIn:!!userId, ready:!userId});
      emit();
    } else if(event !== "SIGNED_IN") return;
    // Run the wallet RPC after Supabase releases its auth callback lock.
    if(userId) setTimeout(refresh, 0);
  }

  // Daily Card credits for today. Safe to call more than once: the database only pays once per day.
  async function claimDaily(){
    const day = dayISO();
    if(!st.live || st.lastDaily >= day) return {ok:true, already:true, balance:st.balance};
    try{
      const { data, error } = await sb().rpc("dt_claim_daily", {p_day:day});
      if(error || !data) return {ok:false, reason:"failed"};
      if(data.ok){ merge({lastDaily:day}); await refresh(); }
      return data;
    }catch(e){ return {ok:false, reason:"failed"}; }
  }

  // Spend credits on something from the price list. The same item + ref is only charged once.
  async function spend(item, ref){
    if(!st.live) return {ok:false, reason:"off"};
    try{
      const { data, error } = await sb().rpc("dt_spend", {p_item:item, p_ref:String(ref)});
      if(error || !data) return {ok:false, reason:"failed"};
      if(data.ok) await refresh();
      return data;
    }catch(e){ return {ok:false, reason:"failed"}; }
  }

  const price = (item) => { const p = st.prices && st.prices[item]; return Number.isFinite(+p) ? +p : (blank.prices[item] || 0); };
  const owns = (id) => !!(st.live && st.unlocks && st.unlocks.includes(id));

  window.DTCredits = {
    refresh, claimDaily, spend, price, owns, dayISO,
    get status(){ return st; }, get live(){ return st.live; }, get balance(){ return st.balance; },
    get unlocks(){ return st.live ? (st.unlocks || []) : []; },
    get claimedToday(){ return !!(st.live && st.lastDaily && st.lastDaily >= dayISO()); }
  };

  // Styles for the credit parts of My account, the menu and the deck (kept here so home.css stays untouched).
  const css = `
.ac-mwallet{appearance:none;width:100%;display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0 0 6px;padding:10px 12px;border-radius:14px;cursor:pointer;
  border:1px solid rgba(230,207,154,.28);background:linear-gradient(120deg,rgba(230,207,154,.12),rgba(168,184,255,.06));color:var(--muted,#A7AFBE);font:12.5px var(--f-inter)}
.ac-mwallet b{font:500 15px var(--f-inter);color:#E6CF9A}
.ac-mwallet:hover,.ac-mwallet:focus-visible{border-color:rgba(230,207,154,.55);outline:none}
.ac-wchip{appearance:none;cursor:pointer;border:1px solid rgba(230,207,154,.4);background:rgba(230,207,154,.1);color:#E6CF9A;border-radius:999px;padding:4px 10px;font:500 12.5px var(--f-inter)}
.ac-wallet{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:18px 20px;border-radius:22px;border:1px solid rgba(230,207,154,.28);
  background:radial-gradient(120% 160% at 0% 0%,rgba(230,207,154,.14),rgba(18,16,30,.6) 60%);font-family:var(--f-inter)}
.ac-wbal{display:flex;flex-direction:column;gap:2px;min-width:0}
.ac-wbal small{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--lav-2,#C9C2F0)}
.ac-wbal b{font:500 46px/1.05 "Cormorant Garamond",var(--f-body);color:#E6CF9A}
.ac-wbal span{font-size:12.5px;color:var(--muted)}
.ac-wbuy{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
@media (max-width:520px){.ac-wbuy{align-items:flex-start}}
.ac-hist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;width:100%;font-family:var(--f-inter)}
.ac-hist li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid rgba(200,209,220,.1)}
.ac-hist li:last-child{border-bottom:0}
.ac-hist span{font-size:14px;color:var(--pearl);overflow-wrap:anywhere}
.ac-hist small{grid-column:1;font-size:12px;color:var(--ink-faint,#8B93A3)}
.ac-hist b{grid-column:2;grid-row:1/3;align-self:center;font-weight:500;font-size:15px}
.ac-hist b.pos{color:#A4E4C7}.ac-hist b.neg{color:#F1B8C8}
body:is(.rt-pearl,.rt-comfort) #v-account .ac-wallet{background:var(--rt-surf);border-color:var(--rt-div)}
body:is(.rt-pearl,.rt-comfort) :is(.ac-wbal b,.ac-wchip,.ac-mwallet b){color:#8A6A1F}`;
  function addCss(){ if(document.getElementById("dt-credits-css")) return; const s = document.createElement("style"); s.id = "dt-credits-css"; s.textContent = css; document.head.appendChild(s); }

  addEventListener("DOMContentLoaded", () => {
    addCss();
    if(sb()) window.DTAuth.onChange(onSession); // Includes the restored INITIAL_SESSION.
    else onSession("INITIAL_SESSION", null);
  });
})();
