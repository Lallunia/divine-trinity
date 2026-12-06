/* Divine Trinity · Fråga Trinorya med riktig AI (Ask Trinorya and the Tarot Studio reading).
   Pratar bara med serverfunktionen "trinorya-journey" i Supabase. OpenAI-nyckeln finns aldrig här.
   Är kunden utloggad, Trinorya pausad eller något går fel visar sajten provsvaret som förut.
   Exposes window.DTTrinorya. Needs auth.js (window.DTAuth). */
(function(){
  const cfg = window.DT_SUPABASE || {};
  const fnName = "trinorya-journey";
  const fnUrl = cfg.url ? cfg.url.replace(/\/$/, "") + "/functions/v1/" + fnName : null;
  const MSG = {
    en: {login:"Sign in to get a real answer from Trinorya. ", credits:"Today's free credits and your beta credits are used up. ",
         off:"Trinorya is resting right now. ", cap:"Trinorya is resting right now. ",
         failed:"Trinorya could not complete this request. Check the reading and your wallet before trying again.", thinking:"Trinorya is reading the stars…",
         note:"AI-generated reading for reflection, not a certainty or professional advice.", profile:"Your saved birth data was used."},
    th: {login:"เข้าสู่ระบบเพื่อรับคำตอบจริงจาก Trinorya ตอนนี้แสดงตัวอย่าง", credits:"เครดิตฟรีวันนี้และเครดิตเบต้าของคุณหมดแล้ว ตอนนี้แสดงตัวอย่าง",
         off:"Trinorya กำลังพัก ตอนนี้แสดงตัวอย่าง", cap:"Trinorya กำลังพัก ตอนนี้แสดงตัวอย่าง",
         failed:"ตรวจสอบการอ่านและยอดเครดิตก่อนลองอีกครั้ง", thinking:"Trinorya กำลังอ่านดวงดาว…",
         note:"คำทำนายจาก AI เพื่อการไตร่ตรอง ไม่ใช่สิ่งแน่นอนหรือคำแนะนำจากผู้เชี่ยวชาญ", profile:"ใช้ข้อมูลวันเกิดที่บันทึกไว้"}
  };
  const lang = () => { try{ return (JSON.parse(localStorage.getItem("prefs") || localStorage.getItem("dt.prefs") || "{}").lang) || document.documentElement.lang || "en"; }catch(e){ return "en"; } };
  const msg = (k, l) => (MSG[l] || MSG.en)[k] || MSG.en[k] || (MSG[l] || MSG.en).failed;

  const initialStatus = {live:false, used:0, limit:10, signedIn:false, userId:null};
  let status = {...initialStatus};
  let refreshVersion = 0;
  let lastTrace = null;
  // Developer trace: always in the console; on the page only with ?trace in the address or localStorage dt.dev = "1".
  const devOn = () => { try{ return /[?&]trace\b/.test(location.search) || localStorage.getItem("dt.dev") === "1"; }catch(e){ return false; } };
  function traceBox(tr){
    if(!tr || !devOn()) return null;
    const d = document.createElement("details"); d.className = "trn-trace";
    const s = document.createElement("summary"); s.textContent = "Developer trace · knowledge v" + tr.knowledge_version + " · " + (tr.entries_supplied || []).length + " records";
    const pre = document.createElement("pre"); pre.textContent = JSON.stringify(tr, null, 2);
    d.append(s, pre); return d;
  }

  async function token(){
    try{ const s = window.DTAuth && await window.DTAuth.session(); return s ? s.access_token : null; }catch(e){ return null; }
  }

  // Är Trinorya på, och hur många krediter finns kvar i dag? Uppdaterar status och returnerar den.
  async function refresh(){
    const version = ++refreshVersion;
    const auth = window.DTAuth;
    const session = await auth?.session().catch(() => null);
    if(version !== refreshVersion) return status;
    const userId = session?.user?.id;
    if(!userId){ status = {...initialStatus}; return status; }
    if(status.userId !== userId) status = {...initialStatus, signedIn:true};
    try{
      const { data, error } = await auth.client.rpc("trn_my_credits");
      const wallet = window.DTCredits?.status;
      if(version === refreshVersion && !error && data) status = {...data, signedIn:true, userId,
        used:wallet?.live ? wallet.dailyCard-wallet.dailyRemaining : 0, limit:wallet?.live ? wallet.dailyCard : 0};
    }catch(e){ /* Keep the last confirmed allowance for this account. */ }
    return status;
  }

  async function quote(o){
    try{
      const {data,error} = await window.DTAuth.client.rpc("dt_journey_quote",{p_methods:o.methods,p_depth:o.depth,
        p_mode:o.mode || "ask",p_session:o.session_id || null,p_ticket:o.tarot_ticket || null});
      return !error && data ? data : {ok:false,reason:"unavailable"};
    }catch{ return {ok:false,reason:"unavailable"}; }
  }

  // Returnerar {answer, credits, usedProfile} eller {fallback:"login"|"credits"|"off"|"cap"|"failed"}.
  async function ask(o){
    const tok = await token();
    if(!tok || !fnUrl) return {fallback:"login"};
    let r, j = null;
    try{
      r = await fetch(fnUrl, {method:"POST", headers:{"Content-Type":"application/json", "Authorization":"Bearer " + tok, "apikey":cfg.key},
        body:JSON.stringify({q:o.q, methods:o.methods, depth:o.depth, lang:o.lang, useProfile:!!o.useProfile, session_id:o.session_id || null,
          mode:o.mode || "ask", draw:o.draw || [], spread:o.spread || "", deck:o.deck || "", chart:o.chart || null, calcs:o.calcs || null, context:o.context || "",
          profile_fields:o.profile_fields || [], request_id:o.request_id, approved_cost:o.approved_cost, approved_daily:o.approved_daily, tarot_ticket:o.tarot_ticket || null})});
      j = await r.json().catch(() => null);
    }catch(e){ return {fallback:"failed"}; }
    if(j && j.trace){ lastTrace = j.trace; try{ console.info("[Trinorya trace]", j.trace); }catch(e){} }
    if(r.ok && j && j.answer){
      status.live = true;
      if(window.DTCredits) await window.DTCredits.afterSettlement();
      return j;
    }
    const e = j && j.error;
    if(e === "off" || e === "cap" || e === "not_configured"){ status.live = false; return {fallback:e === "cap" ? "cap" : "off"}; }
    if(e === "credits") return {fallback:"credits"};
    if(e === "login") return {fallback:"login"};
    if(e === "knowledge") return {fallback:"failed"};
    if(e === "failed" || e === "settlement_failed") return {fallback:"request_failed"};
    return {fallback:["pending","settlement_pending","quote_changed","conflict","consent_required","ai_failed","profile_changed","bad_conversation","scope"].includes(e) ? e : "failed"};
  }

  window.DTTrinorya = { refresh, quote, ask, msg, lang, traceBox, devOn, fn:fnName, get status(){ return status; }, get lastTrace(){ return lastTrace; } };
})();
