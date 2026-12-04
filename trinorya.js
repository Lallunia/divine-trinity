/* Divine Trinity · Fråga Trinorya med riktig AI.
   Pratar bara med serverfunktionen "trinorya" i Supabase. OpenAI-nyckeln finns aldrig här.
   Är kunden utloggad, Trinorya pausad eller något går fel visar sajten provsvaret som förut.
   Exposes window.DTTrinorya. Needs auth.js (window.DTAuth). */
(function(){
  const cfg = window.DT_SUPABASE || {};
  const fnUrl = cfg.url ? cfg.url.replace(/\/$/, "") + "/functions/v1/trinorya" : null;
  const MSG = {
    en: {login:"Sign in to get a real answer from Trinorya. Showing a sample.", credits:"Today's free credits and your beta credits are used up. Showing a sample.",
         off:"Trinorya is resting right now. Showing a sample.", cap:"Trinorya is resting right now. Showing a sample.",
         failed:"Trinorya could not answer just now. Showing a sample. No credits were used.", thinking:"Trinorya is reading the stars…",
         note:"AI-generated reading for reflection, not a certainty or professional advice.", profile:"Your saved birth data was used."},
    th: {login:"เข้าสู่ระบบเพื่อรับคำตอบจริงจาก Trinorya ตอนนี้แสดงตัวอย่าง", credits:"เครดิตฟรีวันนี้และเครดิตเบต้าของคุณหมดแล้ว ตอนนี้แสดงตัวอย่าง",
         off:"Trinorya กำลังพัก ตอนนี้แสดงตัวอย่าง", cap:"Trinorya กำลังพัก ตอนนี้แสดงตัวอย่าง",
         failed:"Trinorya ตอบไม่ได้ในตอนนี้ แสดงตัวอย่างแทน ไม่มีการใช้เครดิต", thinking:"Trinorya กำลังอ่านดวงดาว…",
         note:"คำทำนายจาก AI เพื่อการไตร่ตรอง ไม่ใช่สิ่งแน่นอนหรือคำแนะนำจากผู้เชี่ยวชาญ", profile:"ใช้ข้อมูลวันเกิดที่บันทึกไว้"}
  };
  const lang = () => { try{ return (JSON.parse(localStorage.getItem("prefs") || localStorage.getItem("dt.prefs") || "{}").lang) || document.documentElement.lang || "en"; }catch(e){ return "en"; } };
  const msg = (k, l) => (MSG[l] || MSG.en)[k] || MSG.en[k];

  let status = {live:false, used:0, limit:10, signedIn:false};

  async function token(){
    try{ const s = window.DTAuth && await window.DTAuth.session(); return s ? s.access_token : null; }catch(e){ return null; }
  }

  // Är Trinorya på, och hur många krediter finns kvar i dag? Uppdaterar status och returnerar den.
  async function refresh(){
    const tok = await token();
    status.signedIn = !!tok;
    if(!tok || !window.DTAuth || !window.DTAuth.client){ status.live = false; return status; }
    try{
      const { data, error } = await window.DTAuth.client.rpc("trn_my_credits");
      if(!error && data){ status = Object.assign(status, data); }
    }catch(e){ /* provläge */ }
    return status;
  }

  // Returnerar {answer, credits, usedProfile} eller {fallback:"login"|"credits"|"off"|"cap"|"failed"}.
  async function ask(o){
    const tok = await token();
    if(!tok || !fnUrl) return {fallback:"login"};
    let r, j = null;
    try{
      r = await fetch(fnUrl, {method:"POST", headers:{"Content-Type":"application/json", "Authorization":"Bearer " + tok, "apikey":cfg.key},
        body:JSON.stringify({q:o.q, methods:o.methods, depth:o.depth, lang:o.lang, useProfile:!!o.useProfile, history:o.history || []})});
      j = await r.json().catch(() => null);
    }catch(e){ return {fallback:"failed"}; }
    if(j && j.credits){ status.used = j.credits.used; status.limit = j.credits.limit; }
    if(r.ok && j && j.answer){ status.live = true; return j; }
    const e = j && j.error;
    if(e === "off" || e === "cap" || e === "not_configured"){ status.live = false; return {fallback:e === "cap" ? "cap" : "off"}; }
    if(e === "credits") return {fallback:"credits"};
    if(e === "login") return {fallback:"login"};
    return {fallback:"failed"};
  }

  window.DTTrinorya = { refresh, ask, msg, lang, get status(){ return status; } };
})();
