import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
if 'DTTrinorya' in s:
    print('already'); sys.exit(0)
old_head = """function answer(q, ms){
  crystal("done"); // nothing is processed in the preview, so no waiting animation is shown
  ASKS.convs.push({q, ms, at:Date.now()}); saveASK(); renderAskControls();
  const th = $("#ask-thread"); const r = el("article", "ask-reading");"""
new_head = """/* Real answers from Trinorya (trinorya.js → Supabase function → OpenAI) when signed in and switched on; otherwise the labelled sample. */
function askCredits(){ const st = window.DTTrinorya ? DTTrinorya.status : null; const live = !!(st && st.live);
  const c = $(".ask-credit"); if(!c) return; $("#ask-cred").textContent = live ? Math.max(0, st.limit - st.used) : 10;
  const b = c.querySelector("b"); if(b && b.childNodes[1]) b.childNodes[1].textContent = " / " + (live ? st.limit : 10) + " ";
  const tg = c.querySelector(".tag"); if(tg) tg.hidden = live; }
async function answer(q, ms){
  const th = $("#ask-thread"); let live = null;
  const TR = window.DTTrinorya;
  if(TR && TR.status.live){
    crystal("thinking"); const wait = el("p", "ask-prev", TR.msg("thinking", S.lang)); th.appendChild(wait);
    const hist = ASKS.convs.slice(-3).filter(c => c.a).map(c => ({q:c.q, a:c.a}));
    live = await TR.ask({q, methods:ms, depth:ASKS.depth, lang:S.lang, useProfile:$("#ask-ctx").checked, history:hist});
    wait.remove(); askCredits();
    if(live.fallback){ toast(TR.msg(live.fallback, S.lang)); live = null; }
  }
  const A = live && live.answer;
  crystal("done");
  ASKS.convs.push(A ? {q, ms, at:Date.now(), a:(A.overview || "").slice(0, 600)} : {q, ms, at:Date.now()}); saveASK(); renderAskControls();
  const r = el("article", "ask-reading");"""
assert old_head in s, 'head'
s = s.replace(old_head, new_head, 1)
old_show = """    if(k === "ov"){ body.append(el("h4", null, t("askSampleHead")), el("p", null, t("askSampleT")));
      const g = el("div", "ask-two"); const a = el("div"); a.append(el("b", null, t("askShared")), el("p", null, t("askSharedT"))); const b = el("div"); b.append(el("b", null, t("askDiff")), el("p", null, t("askDiffT"))); g.append(a, b); body.appendChild(g); }
    else { const m = ASK_M.find(x => x.k === k); const h = el("h4", null, m.g + " " + m.n); h.style.color = m.acc; body.append(h, el("p", null, tf("askMethodT", {m:m.n}))); }
    body.appendChild(el("p", "ask-prev", t("askPreview"))); };"""
new_show = """    const paras = (txt) => String(txt || "").split(/\\n{2,}|\\n/).filter(x => x.trim()).forEach(x => body.appendChild(el("p", null, x.trim())));
    if(k === "ov"){ if(A){ paras(A.overview); } else body.append(el("h4", null, t("askSampleHead")), el("p", null, t("askSampleT")));
      const g = el("div", "ask-two"); const a = el("div"); a.append(el("b", null, t("askShared")), el("p", null, A ? A.shared || "—" : t("askSharedT"))); const b = el("div"); b.append(el("b", null, t("askDiff")), el("p", null, A ? A.different || "—" : t("askDiffT"))); g.append(a, b); body.appendChild(g); }
    else { const m = ASK_M.find(x => x.k === k); const h = el("h4", null, m.g + " " + m.n); h.style.color = m.acc; body.appendChild(h); if(A) paras(A.methods && A.methods[k]); else body.appendChild(el("p", null, tf("askMethodT", {m:m.n}))); }
    body.appendChild(el("p", "ask-prev", A ? TR.msg("note", S.lang) + (live.usedProfile ? " " + TR.msg("profile", S.lang) : "") : t("askPreview"))); };"""
assert old_show in s, 'show'
s = s.replace(old_show, new_show, 1)
old_fu = """  ["fu1","fu2","fu3"].forEach(k => { const b = el("button", "ask-fub", t(k)); b.type = "button"; b.onclick = () => { $("#ask-q").value = t(k); $("#ask-q").focus(); toast(t("askFollowNote")); }; fu.appendChild(b); });"""
new_fu = """  const fus = A && A.followups && A.followups.length ? A.followups : ["fu1","fu2","fu3"].map(k => t(k));
  fus.forEach(txt => { const b = el("button", "ask-fub", txt); b.type = "button"; b.onclick = () => { $("#ask-q").value = txt; $("#ask-q").focus(); if(!A) toast(t("askFollowNote")); }; fu.appendChild(b); });"""
assert old_fu in s, 'fu'
s = s.replace(old_fu, new_fu, 1)
old_init = """function askInit(){ renderAskControls(); crystal("idle"); if(matchMedia("(min-width:900px)").matches) $("#ask-sel").open = true; }"""
new_init = """function askInit(){ renderAskControls(); crystal("idle"); if(matchMedia("(min-width:900px)").matches) $("#ask-sel").open = true;
  if(window.DTTrinorya) DTTrinorya.refresh().then(askCredits).catch(() => {}); }"""
assert old_init in s, 'init'
s = s.replace(old_init, new_init, 1)
old_sc = '<script src="auth.js" defer></script>'
assert old_sc in s, 'script'
s = s.replace(old_sc, old_sc + '\n<script src="trinorya.js" defer></script>', 1)
open(p, 'w', encoding='utf-8').write(s)
print('patched')
