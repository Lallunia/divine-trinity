/* Divine Trinity · Fråga Trinorya med riktig AI (Ask Trinorya and the Tarot Studio reading).
   Pratar bara med serverfunktionen "trinorya-agent" i Supabase. OpenAI-nyckeln finns aldrig här.
   Är kunden utloggad, Trinorya pausad eller något går fel visar sajten provsvaret som förut.
   Exposes window.DTTrinorya. Needs auth.js (window.DTAuth). */
(function(){
  const cfg = window.DT_SUPABASE || {};
  const fnName = "trinorya-agent";
  const fnUrl = cfg.url ? cfg.url.replace(/\/$/, "") + "/functions/v1/" + fnName : null;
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

  const initialStatus = {live:false, used:0, limit:10, signedIn:false, userId:null};
  let status = {...initialStatus};
  let refreshVersion = 0;
  let lastTrace = null;
  // Developer trace: always in the console; on the page only with ?trace in the address or localStorage dt.dev = "1".
  const devOn = () => { try{ return /[?&]trace\b/.test(location.search) || localStorage.getItem("dt.dev") === "1"; }catch(e){ return false; } };
  const dry = () => { try{ return localStorage.getItem("dt.trinoryaDry") === "1"; }catch(e){ return false; } };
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
      if(version === refreshVersion && !error && data) status = {...data, signedIn:true, userId};
    }catch(e){ /* Keep the last confirmed allowance for this account. */ }
    return status;
  }

  // Returnerar {answer, credits, usedProfile} eller {fallback:"login"|"credits"|"off"|"cap"|"failed"}.
  async function ask(o){
    const tok = await token();
    if(!tok || !fnUrl) return {fallback:"login"};
    let r, j = null;
    try{
      r = await fetch(fnUrl, {method:"POST", headers:{"Content-Type":"application/json", "Authorization":"Bearer " + tok, "apikey":cfg.key},
        body:JSON.stringify({q:o.q, methods:o.methods, depth:o.depth, lang:o.lang, useProfile:!!o.useProfile, session_id:o.session_id || null,
          mode:o.mode || "ask", draw:o.draw || [], spread:o.spread || "", deck:o.deck || "", chart:o.chart || null, context:o.context || "",
          dry_run:dry() || undefined})});
      j = await r.json().catch(() => null);
    }catch(e){ return {fallback:"failed"}; }
    if(j && j.trace){ lastTrace = j.trace; try{ console.info("[Trinorya trace]", j.trace); }catch(e){} }
    // Tester dry run: the server shows what Trinorya would receive; no AI call and no credits.
    if(r.ok && j && j.dry_run) return {answer:{overview:"[Dry run · no AI call · no credits]\n" + j.prompt, shared:"", different:"", methods:{}, followups:[]},
      draw:(j.trace.draw_sent || []).map(c => ({card_id:c.id, position:c.pos, orientation:c.rev ? "reversed" : "upright"})), trace:j.trace, dryRun:true};
    if(j && j.credits){ status.used = j.credits.used; status.limit = j.credits.limit; }
    if(r.ok && j && j.answer){ status.live = true; return j; }
    const e = j && j.error;
    if(e === "off" || e === "cap" || e === "not_configured"){ status.live = false; return {fallback:e === "cap" ? "cap" : "off"}; }
    if(e === "credits") return {fallback:"credits"};
    if(e === "login") return {fallback:"login"};
    if(e === "knowledge") return {fallback:"failed"};
    return {fallback:"failed"};
  }

  window.DTTrinorya = { refresh, ask, msg, lang, traceBox, devOn, fn:fnName, get status(){ return status; }, get lastTrace(){ return lastTrace; } };
})();
