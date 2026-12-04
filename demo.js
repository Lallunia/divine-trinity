/* Divine Trinity · demo flows for things that wait for Bow's company.
   Payment, customer e-mail sending and the final legal texts can only go live once there is a registered
   company, a seller name and a contact address. Until then these flows can be tried, but they are
   clearly marked "Demo · not active":
   - DTDemo.checkout(opts): buy credits or a plan in three steps. Nothing is charged, no card number is
     collected (the fields are locked), no credits are added and nothing is sent anywhere.
   - DTDemo.emails(key): preview of the e-mails customers will get (emails/demo/*.html). Nothing is sent.
   - DTDemo.contact(): contact form that shows what would be sent. Nothing is sent.
   Needs the globals of index.html via window.DTApp (T, t, tf, el, S, toast). */
(function(){
"use strict";
const A = window.DTApp; if(!A) return;
const {T, t, tf, el, S, toast} = A;

Object.assign(T.en, {
  dmBadge:"Demo · not active", dmChoose:"Choose (demo)", dmClose:"Close", dmBack:"‹ Back", dmNext:"Continue",
  dmBuyTitle:"Buy credits", dmPlanTitle:"Choose a membership",
  dmLead:"Try how buying will work. This is a demo: no payment is taken, no card details are collected and no credits are added.",
  dmStep1:"Choose", dmStep2:"Pay", dmStep3:"Done",
  dmPack1:"Starter", dmPack2:"Seeker", dmPack3:"Oracle", dmBonus:"+{n} bonus", dmPopular:"Most chosen",
  dmExample:"Example price · final prices are set at launch", dmCr:"{n} credits", dmPerMonth:"per month",
  dmMethod:"Payment method", dmCard:"Card", dmWallet:"Apple Pay / Google Pay", dmPromptPay:"PromptPay (Thailand)", dmSwish:"Swish (Sweden)",
  dmCardNo:"Card number", dmExp:"MM / YY", dmCvc:"CVC", dmLocked:"Locked in the demo. Never type real card details here.",
  dmSummary:"Summary", dmTotal:"Total", dmSeller:"Seller", dmSellerV:"Company name is added when the company is registered",
  dmAccept:"I accept the {terms} and agree that the credits are delivered right away, which ends the 14-day right of withdrawal.",
  dmTerms:"purchase terms", dmNeedAccept:"Please accept the purchase terms first.",
  dmPay:"Pay {p} (demo)", dmPaying:"Processing the demo…",
  dmDoneT:"Demo complete", dmDoneP:"Nothing was charged and your balance did not change. When payments open, the credits are added here at once and a receipt is sent by e-mail.",
  dmSeeReceipt:"See the receipt e-mail", dmToCredits:"Back to my credits",
  dmMailTitle:"E-mails from Divine Trinity", dmMailLead:"These are the e-mails customers will get. Sending turns on when the company and its sender address are in place. Nothing is sent from this page.",
  dmMailFrom:"From", dmMailFromV:"Divine Trinity · sender address added later", dmMailTo:"To", dmMailToV:"your e-mail address", dmMailSubj:"Subject",
  dmMail_confirm:"Confirm sign-up", dmMail_reset:"New password", dmMail_magic:"Sign-in link", dmMail_change:"Change e-mail", dmMail_invite:"Invitation", dmMail_receipt:"Credit receipt",
  dmMailBtn:"Preview e-mails", dmMailSec:"E-mails from us", dmMailSecT:"Account e-mails (sign-up, new password, sign-in link) and receipts. See exactly how they look.",
  dmContactT:"Write to us", dmContactLead:"During the beta this form is a demo. Your message is not sent and not stored. The contact address is added when the company is registered.",
  dmTopic:"Topic", dmTopic1:"My account", dmTopic2:"Credits & payment", dmTopic3:"Something does not work", dmTopic4:"Delete my data", dmTopic5:"Other",
  dmMsg:"Message", dmMsgPh:"Write your message…", dmSend:"Send (demo)", dmSentT:"Not sent · demo", dmSentP:"This is what would have been sent. Nothing left your browser.",
  dmContactBtn:"Open contact form",
  faq1q:"Is Divine Trinity free?", faq1a:"Yes, during the beta everything is free. You get free beta credits when you join and from the Daily Card.",
  faq2q:"Can I buy credits?", faq2a:"Not yet. You can try the buying steps as a demo, but nothing is charged. Payments open after the beta.",
  faq3q:"Where is my birth data kept?", faq3a:"In your account, stored in Stockholm, Sweden. Your charts are calculated in your own browser. Only you can see your birth details.",
  faq4q:"How do I delete my account?", faq4a:"During the beta we delete everything within 30 days on request. See the privacy policy for how.",
  faq5q:"Is astrology advice?", faq5a:"No. Divine Trinity is for reflection and inspiration, never medical, legal or financial advice."
});
Object.assign(T.th, {
  dmBadge:"ตัวอย่าง · ยังไม่เปิดใช้", dmChoose:"เลือก (ตัวอย่าง)", dmClose:"ปิด", dmBack:"‹ ย้อนกลับ", dmNext:"ต่อไป",
  dmBuyTitle:"ซื้อเครดิต", dmPlanTitle:"เลือกสมาชิก",
  dmLead:"ลองดูว่าการซื้อจะเป็นอย่างไร นี่คือตัวอย่าง: ไม่มีการเก็บเงิน ไม่มีการเก็บข้อมูลบัตร และไม่มีการเพิ่มเครดิต",
  dmStep1:"เลือก", dmStep2:"ชำระเงิน", dmStep3:"เสร็จ",
  dmPack1:"เริ่มต้น", dmPack2:"ผู้แสวงหา", dmPack3:"ผู้หยั่งรู้", dmBonus:"+{n} โบนัส", dmPopular:"เลือกมากที่สุด",
  dmExample:"ราคาตัวอย่าง · ราคาจริงกำหนดตอนเปิดตัว", dmCr:"{n} เครดิต", dmPerMonth:"ต่อเดือน",
  dmMethod:"วิธีชำระเงิน", dmCard:"บัตร", dmWallet:"Apple Pay / Google Pay", dmPromptPay:"พร้อมเพย์ (ไทย)", dmSwish:"Swish (สวีเดน)",
  dmCardNo:"หมายเลขบัตร", dmExp:"ดด / ปป", dmCvc:"CVC", dmLocked:"ล็อกไว้ในตัวอย่าง อย่าพิมพ์ข้อมูลบัตรจริงที่นี่",
  dmSummary:"สรุป", dmTotal:"รวม", dmSeller:"ผู้ขาย", dmSellerV:"ชื่อบริษัทจะเพิ่มเมื่อจดทะเบียนบริษัทแล้ว",
  dmAccept:"ฉันยอมรับ{terms} และตกลงให้ส่งมอบเครดิตทันที ซึ่งทำให้สิทธิ์ยกเลิกภายใน 14 วันสิ้นสุดลง",
  dmTerms:"เงื่อนไขการซื้อ", dmNeedAccept:"กรุณายอมรับเงื่อนไขการซื้อก่อน",
  dmPay:"ชำระ {p} (ตัวอย่าง)", dmPaying:"กำลังดำเนินการตัวอย่าง…",
  dmDoneT:"ตัวอย่างเสร็จสมบูรณ์", dmDoneP:"ไม่มีการเรียกเก็บเงินและยอดของคุณไม่เปลี่ยน เมื่อเปิดการชำระเงิน เครดิตจะเพิ่มที่นี่ทันทีและส่งใบเสร็จทางอีเมล",
  dmSeeReceipt:"ดูอีเมลใบเสร็จ", dmToCredits:"กลับไปที่เครดิตของฉัน",
  dmMailTitle:"อีเมลจาก Divine Trinity", dmMailLead:"นี่คืออีเมลที่ลูกค้าจะได้รับ การส่งจะเปิดเมื่อมีบริษัทและที่อยู่ผู้ส่งแล้ว หน้านี้ไม่ส่งอะไรออกไป",
  dmMailFrom:"จาก", dmMailFromV:"Divine Trinity · จะเพิ่มที่อยู่ผู้ส่งภายหลัง", dmMailTo:"ถึง", dmMailToV:"อีเมลของคุณ", dmMailSubj:"เรื่อง",
  dmMail_confirm:"ยืนยันการสมัคร", dmMail_reset:"รหัสผ่านใหม่", dmMail_magic:"ลิงก์เข้าสู่ระบบ", dmMail_change:"เปลี่ยนอีเมล", dmMail_invite:"คำเชิญ", dmMail_receipt:"ใบเสร็จเครดิต",
  dmMailBtn:"ดูตัวอย่างอีเมล", dmMailSec:"อีเมลจากเรา", dmMailSecT:"อีเมลบัญชี (สมัคร รหัสผ่านใหม่ ลิงก์เข้าสู่ระบบ) และใบเสร็จ ดูได้ว่าหน้าตาเป็นอย่างไร",
  dmContactT:"เขียนถึงเรา", dmContactLead:"ระหว่างช่วงเบต้า แบบฟอร์มนี้เป็นตัวอย่าง ข้อความของคุณจะไม่ถูกส่งหรือเก็บไว้ ที่อยู่ติดต่อจะเพิ่มเมื่อจดทะเบียนบริษัทแล้ว",
  dmTopic:"หัวข้อ", dmTopic1:"บัญชีของฉัน", dmTopic2:"เครดิตและการชำระเงิน", dmTopic3:"มีบางอย่างใช้ไม่ได้", dmTopic4:"ลบข้อมูลของฉัน", dmTopic5:"อื่น ๆ",
  dmMsg:"ข้อความ", dmMsgPh:"เขียนข้อความของคุณ…", dmSend:"ส่ง (ตัวอย่าง)", dmSentT:"ไม่ได้ส่ง · ตัวอย่าง", dmSentP:"นี่คือสิ่งที่จะถูกส่ง ไม่มีข้อมูลออกจากเบราว์เซอร์ของคุณ",
  dmContactBtn:"เปิดแบบฟอร์มติดต่อ",
  faq1q:"Divine Trinity ฟรีไหม", faq1a:"ฟรี ระหว่างช่วงเบต้าทุกอย่างฟรี คุณได้รับเครดิตเบต้าฟรีเมื่อสมัครและจากไพ่ประจำวัน",
  faq2q:"ซื้อเครดิตได้ไหม", faq2a:"ยังไม่ได้ คุณลองขั้นตอนการซื้อแบบตัวอย่างได้ แต่ไม่มีการเก็บเงิน การชำระเงินจะเปิดหลังช่วงเบต้า",
  faq3q:"ข้อมูลวันเกิดของฉันเก็บไว้ที่ไหน", faq3a:"ในบัญชีของคุณ เก็บที่สตอกโฮล์ม สวีเดน ผังดวงคำนวณในเบราว์เซอร์ของคุณเอง มีเพียงคุณที่เห็นข้อมูลวันเกิด",
  faq4q:"ลบบัญชีได้อย่างไร", faq4a:"ระหว่างช่วงเบต้า เราลบทุกอย่างภายใน 30 วันเมื่อมีคำขอ ดูวิธีได้ในนโยบายความเป็นส่วนตัว",
  faq5q:"โหราศาสตร์เป็นคำแนะนำไหม", faq5a:"ไม่ใช่ Divine Trinity มีไว้เพื่อการไตร่ตรองและแรงบันดาลใจ ไม่ใช่คำแนะนำทางการแพทย์ กฎหมาย หรือการเงิน"
});
{ const zh = {
  dmBadge:"演示 · 未启用", dmChoose:"选择（演示）", dmClose:"关闭", dmBack:"‹ 返回", dmNext:"继续",
  dmBuyTitle:"购买积分", dmPlanTitle:"选择会员方案",
  dmLead:"试试购买流程。这只是演示：不会收款，不会收集银行卡信息，也不会增加积分。",
  dmStep1:"选择", dmStep2:"付款", dmStep3:"完成",
  dmPack1:"入门", dmPack2:"探索者", dmPack3:"神谕", dmBonus:"+{n} 赠送", dmPopular:"最多人选",
  dmExample:"示例价格 · 正式价格在上线时确定", dmCr:"{n} 积分", dmPerMonth:"每月",
  dmMethod:"付款方式", dmCard:"银行卡", dmWallet:"Apple Pay / Google Pay", dmPromptPay:"PromptPay（泰国）", dmSwish:"Swish（瑞典）",
  dmCardNo:"卡号", dmExp:"月 / 年", dmCvc:"CVC", dmLocked:"演示中已锁定。请勿在此输入真实卡号。",
  dmSummary:"摘要", dmTotal:"合计", dmSeller:"卖方", dmSellerV:"公司注册后会加上公司名称",
  dmAccept:"我接受{terms}，并同意积分立即交付，因此 14 天退货权随之结束。",
  dmTerms:"购买条款", dmNeedAccept:"请先接受购买条款。",
  dmPay:"支付 {p}（演示）", dmPaying:"正在处理演示…",
  dmDoneT:"演示完成", dmDoneP:"没有扣款，你的余额也没有变化。开放付款后，积分会立即加到这里，并通过邮件发送收据。",
  dmSeeReceipt:"查看收据邮件", dmToCredits:"返回我的积分",
  dmMailTitle:"来自 Divine Trinity 的邮件", dmMailLead:"这些是客户将收到的邮件。公司和发件地址就绪后才会开始发送。此页面不会发送任何内容。",
  dmMailFrom:"发件人", dmMailFromV:"Divine Trinity · 发件地址稍后添加", dmMailTo:"收件人", dmMailToV:"你的邮箱", dmMailSubj:"主题",
  dmMail_confirm:"确认注册", dmMail_reset:"新密码", dmMail_magic:"登录链接", dmMail_change:"更改邮箱", dmMail_invite:"邀请", dmMail_receipt:"积分收据",
  dmMailBtn:"预览邮件", dmMailSec:"我们的邮件", dmMailSecT:"账户邮件（注册、新密码、登录链接）和收据。看看它们的样子。",
  dmContactT:"写信给我们", dmContactLead:"测试期间此表单仅为演示。你的消息不会被发送或保存。公司注册后会添加联系地址。",
  dmTopic:"主题", dmTopic1:"我的账户", dmTopic2:"积分与付款", dmTopic3:"有功能无法使用", dmTopic4:"删除我的数据", dmTopic5:"其他",
  dmMsg:"消息", dmMsgPh:"写下你的消息…", dmSend:"发送（演示）", dmSentT:"未发送 · 演示", dmSentP:"这是本来会发送的内容。没有任何数据离开你的浏览器。",
  dmContactBtn:"打开联系表单",
  faq1q:"Divine Trinity 免费吗？", faq1a:"是的，测试期间一切免费。注册时和每日一牌都会获得免费测试版积分。",
  faq2q:"可以购买积分吗？", faq2a:"暂时不行。你可以试用购买流程演示，但不会扣款。付款将在测试结束后开放。",
  faq3q:"我的出生资料保存在哪里？", faq3a:"保存在你的账户中，存放于瑞典斯德哥尔摩。星盘在你自己的浏览器中计算。只有你能看到你的出生资料。",
  faq4q:"如何删除账户？", faq4a:"测试期间，我们会在收到请求后 30 天内删除所有内容。方法见隐私政策。",
  faq5q:"占星是建议吗？", faq5a:"不是。Divine Trinity 用于反思与启发，绝不是医疗、法律或财务建议。"};
  const zht = {
  dmBadge:"示範 · 未啟用", dmChoose:"選擇（示範）", dmClose:"關閉", dmBack:"‹ 返回", dmNext:"繼續",
  dmBuyTitle:"購買積分", dmPlanTitle:"選擇會員方案",
  dmLead:"試試購買流程。這只是示範：不會收款，不會收集信用卡資訊，也不會增加積分。",
  dmStep1:"選擇", dmStep2:"付款", dmStep3:"完成",
  dmPack1:"入門", dmPack2:"探索者", dmPack3:"神諭", dmBonus:"+{n} 贈送", dmPopular:"最多人選",
  dmExample:"示例價格 · 正式價格在上線時確定", dmCr:"{n} 積分", dmPerMonth:"每月",
  dmMethod:"付款方式", dmCard:"信用卡", dmWallet:"Apple Pay / Google Pay", dmPromptPay:"PromptPay（泰國）", dmSwish:"Swish（瑞典）",
  dmCardNo:"卡號", dmExp:"月 / 年", dmCvc:"CVC", dmLocked:"示範中已鎖定。請勿在此輸入真實卡號。",
  dmSummary:"摘要", dmTotal:"合計", dmSeller:"賣方", dmSellerV:"公司註冊後會加上公司名稱",
  dmAccept:"我接受{terms}，並同意積分立即交付，因此 14 天退貨權隨之結束。",
  dmTerms:"購買條款", dmNeedAccept:"請先接受購買條款。",
  dmPay:"支付 {p}（示範）", dmPaying:"正在處理示範…",
  dmDoneT:"示範完成", dmDoneP:"沒有扣款，你的餘額也沒有變化。開放付款後，積分會立即加到這裡，並透過電子郵件寄送收據。",
  dmSeeReceipt:"查看收據郵件", dmToCredits:"返回我的積分",
  dmMailTitle:"來自 Divine Trinity 的郵件", dmMailLead:"這些是客戶將收到的郵件。公司和寄件地址就緒後才會開始寄送。此頁面不會寄出任何內容。",
  dmMailFrom:"寄件人", dmMailFromV:"Divine Trinity · 寄件地址稍後新增", dmMailTo:"收件人", dmMailToV:"你的電子郵件", dmMailSubj:"主旨",
  dmMail_confirm:"確認註冊", dmMail_reset:"新密碼", dmMail_magic:"登入連結", dmMail_change:"變更電子郵件", dmMail_invite:"邀請", dmMail_receipt:"積分收據",
  dmMailBtn:"預覽郵件", dmMailSec:"我們的郵件", dmMailSecT:"帳戶郵件（註冊、新密碼、登入連結）和收據。看看它們的樣子。",
  dmContactT:"寫信給我們", dmContactLead:"測試期間此表單僅為示範。你的訊息不會被寄出或保存。公司註冊後會新增聯絡地址。",
  dmTopic:"主題", dmTopic1:"我的帳戶", dmTopic2:"積分與付款", dmTopic3:"有功能無法使用", dmTopic4:"刪除我的資料", dmTopic5:"其他",
  dmMsg:"訊息", dmMsgPh:"寫下你的訊息…", dmSend:"寄出（示範）", dmSentT:"未寄出 · 示範", dmSentP:"這是本來會寄出的內容。沒有任何資料離開你的瀏覽器。",
  dmContactBtn:"開啟聯絡表單",
  faq1q:"Divine Trinity 免費嗎？", faq1a:"是的，測試期間一切免費。註冊時和每日一牌都會獲得免費測試版積分。",
  faq2q:"可以購買積分嗎？", faq2a:"暫時不行。你可以試用購買流程示範，但不會扣款。付款將在測試結束後開放。",
  faq3q:"我的出生資料保存在哪裡？", faq3a:"保存在你的帳戶中，存放於瑞典斯德哥爾摩。星盤在你自己的瀏覽器中計算。只有你能看到你的出生資料。",
  faq4q:"如何刪除帳戶？", faq4a:"測試期間，我們會在收到請求後 30 天內刪除所有內容。方法見隱私政策。",
  faq5q:"占星是建議嗎？", faq5a:"不是。Divine Trinity 用於反思與啟發，絕不是醫療、法律或財務建議。"};
  if(T.zh) Object.assign(T.zh, zh); if(T.zht) Object.assign(T.zht, zht); }

const LG = () => (["en","th","zh","zht"].includes(S.lang) ? S.lang : "en");
const PACKS = [
  {id:"p100", name:"dmPack1", credits:100, bonus:0, price:"$1.99"},
  {id:"p300", name:"dmPack2", credits:300, bonus:30, price:"$4.99", popular:true},
  {id:"p800", name:"dmPack3", credits:800, bonus:120, price:"$11.99"}
];
const MAILS = [
  ["confirm", "confirm-signup", "Divine Trinity · Confirm your e-mail / ยืนยันอีเมล / 确认邮箱"],
  ["reset", "reset-password", "Divine Trinity · New password / รหัสผ่านใหม่ / 新密码"],
  ["magic", "magic-link", "Divine Trinity · Your sign-in link / ลิงก์เข้าสู่ระบบ / 登录链接"],
  ["change", "change-email", "Divine Trinity · Confirm new e-mail / ยืนยันอีเมลใหม่ / 确认新邮箱"],
  ["invite", "invite", "Divine Trinity · You are invited / คำเชิญ / 邀请"],
  ["receipt", "receipt", "Divine Trinity · Receipt DT-DEMO-0001"]
];

/* ---------- modal shell ---------- */
let shell = null, lastFocus = null;
function close(){
  if(!shell) return; shell.remove(); shell = null; document.removeEventListener("keydown", onKey, true);
  document.documentElement.classList.remove("dm-lock"); if(lastFocus && lastFocus.focus) lastFocus.focus();
}
function onKey(e){
  if(e.key === "Escape"){ e.stopPropagation(); close(); return; }
  if(e.key === "Tab" && shell){
    const f = [...shell.querySelectorAll("button,a[href],input:not([disabled]),select,textarea,iframe")].filter(x => x.offsetParent !== null);
    if(!f.length) return; const a = f[0], b = f[f.length - 1];
    if(e.shiftKey && document.activeElement === a){ e.preventDefault(); b.focus(); } else if(!e.shiftKey && document.activeElement === b){ e.preventDefault(); a.focus(); }
  }
}
function open(title, wide){
  close(); lastFocus = document.activeElement;
  shell = el("div", "dm-veil"); shell.addEventListener("click", e => { if(e.target === shell) close(); });
  const box = el("div", "dm-box" + (wide ? " wide" : "") + (LG() === "th" ? " th" : ""));
  box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title);
  const head = el("div", "dm-head");
  const badge = el("span", "dm-badge", t("dmBadge"));
  const x = el("button", "dm-x", "✕"); x.type = "button"; x.setAttribute("aria-label", t("dmClose")); x.onclick = close;
  head.append(el("h2", null, title), badge, x);
  const body = el("div", "dm-body");
  box.append(head, body); shell.appendChild(box); document.body.appendChild(shell);
  document.documentElement.classList.add("dm-lock");
  document.addEventListener("keydown", onKey, true);
  setTimeout(() => x.focus(), 30);
  return body;
}
const btn = (label, fn, cls) => { const b = el("button", cls || "btn", label); b.type = "button"; if(fn) b.onclick = fn; return b; };
function steps(n){
  const s = el("ol", "dm-steps"); ["dmStep1","dmStep2","dmStep3"].forEach((k, i) => { const li = el("li", i < n ? "done" : i === n ? "on" : "", t(k)); if(i === n) li.setAttribute("aria-current", "step"); s.appendChild(li); });
  return s;
}

/* ---------- checkout ---------- */
// opts: {plan:{name, price}} for a membership, otherwise credit packs.
function checkout(opts){
  opts = opts || {};
  const isPlan = !!opts.plan;
  const items = isPlan ? [{id:"plan", label:opts.plan.name, price:opts.plan.price, per:true}] :
    PACKS.map(p => ({id:p.id, label:t(p.name) + " · " + tf("dmCr", {n:p.credits}), credits:p.credits, bonus:p.bonus, price:p.price, popular:p.popular}));
  const st = {pick:items.find(x => x.popular) || items[0], method:"card", accepted:false};
  const body = open(t(isPlan ? "dmPlanTitle" : "dmBuyTitle"));

  function choose(){
    body.textContent = ""; body.append(steps(0), el("p", "dm-lead", t("dmLead")));
    const g = el("div", "dm-packs"); g.setAttribute("role", "radiogroup");
    items.forEach(it => {
      const b = el("button", "dm-pack"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", st.pick === it ? "true" : "false");
      if(it.popular) b.appendChild(el("span", "dm-pop", t("dmPopular")));
      b.append(el("b", null, it.label));
      if(it.bonus) b.append(el("small", "dm-bonus", tf("dmBonus", {n:it.bonus})));
      b.append(el("span", "dm-price", it.price + (it.per ? " " + t("dmPerMonth") : "")));
      b.onclick = () => { st.pick = it; g.querySelectorAll(".dm-pack").forEach(x => x.setAttribute("aria-checked", x === b ? "true" : "false")); };
      g.appendChild(b);
    });
    body.append(g, el("p", "dm-note", t("dmExample")));
    const act = el("div", "dm-act"); act.append(btn(t("dmNext"), pay)); body.appendChild(act);
  }
  function pay(){
    body.textContent = ""; body.appendChild(steps(1));
    const m = el("div", "dm-methods"); m.setAttribute("role", "radiogroup"); m.setAttribute("aria-label", t("dmMethod"));
    [["card","dmCard"],["wallet","dmWallet"],["promptpay","dmPromptPay"],["swish","dmSwish"]].forEach(([k, l]) => {
      const b = el("button", "dm-meth", t(l)); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", st.method === k ? "true" : "false");
      b.onclick = () => { st.method = k; pay(); }; m.appendChild(b); });
    body.append(el("b", "dm-sub", t("dmMethod")), m);
    if(st.method === "card"){
      const f = el("div", "dm-card");
      const inp = (ph, cls) => { const i = el("input", "dm-in " + (cls || "")); i.disabled = true; i.placeholder = ph; i.setAttribute("aria-label", ph); return i; };
      const no = inp("4242 4242 4242 4242", "no"); const row = el("div", "dm-row"); row.append(inp(t("dmExp")), inp(t("dmCvc")));
      f.append(el("small", null, t("dmCardNo")), no, row, el("p", "dm-note", "🔒︎ " + t("dmLocked")));
      body.appendChild(f);
    } else body.appendChild(el("p", "dm-note", "🔒︎ " + t("dmLocked")));
    const sum = el("dl", "dm-sum");
    const row = (a, b) => sum.append(el("dt", null, a), el("dd", null, b));
    row(t("dmSummary"), st.pick.label + (st.pick.bonus ? " " + tf("dmBonus", {n:st.pick.bonus}) : ""));
    row(t("dmSeller"), t("dmSellerV"));
    row(t("dmTotal"), st.pick.price + (st.pick.per ? " " + t("dmPerMonth") : ""));
    body.appendChild(sum);
    const lab = el("label", "dm-accept"); const cb = el("input"); cb.type = "checkbox"; cb.checked = st.accepted; cb.onchange = () => { st.accepted = cb.checked; err.textContent = ""; };
    const txt = el("span"); const parts = t("dmAccept").split("{terms}");
    const a = el("a", null, t("dmTerms")); a.href = "legal.html#purchase"; a.target = "_blank"; a.rel = "noopener";
    txt.append(parts[0] || "", a, parts[1] || ""); lab.append(cb, txt); body.appendChild(lab);
    const err = el("p", "dm-err"); err.setAttribute("role", "alert"); body.appendChild(err);
    const act = el("div", "dm-act");
    const go = btn(tf("dmPay", {p:st.pick.price}), () => {
      if(!st.accepted){ err.textContent = t("dmNeedAccept"); cb.focus(); return; }
      go.disabled = true; go.textContent = t("dmPaying"); setTimeout(done, 900);
    });
    act.append(btn(t("dmBack"), choose, "btn ghost"), go); body.appendChild(act);
  }
  function done(){
    body.textContent = ""; body.appendChild(steps(2));
    const ok = el("div", "dm-done"); ok.append(el("div", "dm-seal", "✦"), el("h3", null, t("dmDoneT")), el("p", null, t("dmDoneP")));
    body.appendChild(ok);
    const act = el("div", "dm-act");
    act.append(btn(t("dmSeeReceipt"), () => emails("receipt"), "btn ghost"), btn(t("dmToCredits"), close));
    body.appendChild(act);
  }
  choose();
}

/* ---------- e-mail preview ---------- */
function emails(key){
  const body = open(t("dmMailTitle"), true);
  let cur = MAILS.find(m => m[0] === key) || MAILS[0];
  body.appendChild(el("p", "dm-lead", t("dmMailLead")));
  const wrap = el("div", "dm-mail");
  const list = el("div", "dm-mlist"); list.setAttribute("role", "tablist");
  const view = el("div", "dm-mview");
  const meta = el("dl", "dm-meta");
  const frame = el("iframe"); frame.setAttribute("sandbox", ""); frame.setAttribute("loading", "lazy"); frame.title = t("dmMailTitle");
  view.append(meta, frame);
  function show(m){
    cur = m;
    list.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", b.dataset.k === m[0] ? "true" : "false"));
    meta.textContent = "";
    const r = (a, b) => meta.append(el("dt", null, a), el("dd", null, b));
    r(t("dmMailFrom"), t("dmMailFromV")); r(t("dmMailTo"), (window.DTAccount && DTAccount.user && DTAccount.user.email) || t("dmMailToV")); r(t("dmMailSubj"), m[2]);
    frame.src = "emails/demo/" + m[1] + "-" + LG() + ".html";
  }
  MAILS.forEach(m => { const b = btn(t("dmMail_" + m[0]), () => show(m), "dm-mtab"); b.dataset.k = m[0]; b.setAttribute("role", "tab"); list.appendChild(b); });
  wrap.append(list, view); body.appendChild(wrap); show(cur);
}

/* ---------- contact form (demo) ---------- */
function contact(){
  const body = open(t("dmContactT"));
  body.appendChild(el("p", "dm-lead", t("dmContactLead")));
  const f = el("form", "dm-form");
  const sel = el("select", "dm-in"); ["dmTopic1","dmTopic2","dmTopic3","dmTopic4","dmTopic5"].forEach(k => { const o = el("option", null, t(k)); o.value = k; sel.appendChild(o); });
  const ta = el("textarea", "dm-in"); ta.rows = 5; ta.placeholder = t("dmMsgPh"); ta.maxLength = 2000; ta.required = true;
  const lab = (l, n) => { const x = el("label", "dm-field"); x.append(el("small", null, l), n); return x; };
  f.append(lab(t("dmTopic"), sel), lab(t("dmMsg"), ta));
  const act = el("div", "dm-act"); const send = btn(t("dmSend")); send.type = "submit"; act.appendChild(send); f.appendChild(act);
  f.onsubmit = e => {
    e.preventDefault(); if(!ta.value.trim()){ ta.focus(); return; }
    const topic = sel.options[sel.selectedIndex].text, msg = ta.value.trim();
    body.textContent = "";
    const ok = el("div", "dm-done"); ok.append(el("div", "dm-seal", "✉︎"), el("h3", null, t("dmSentT")), el("p", null, t("dmSentP")));
    const pv = el("div", "dm-sent"); pv.append(el("b", null, topic), el("p", null, msg)); ok.appendChild(pv);
    body.appendChild(ok); const a2 = el("div", "dm-act"); a2.appendChild(btn(t("dmClose"), close)); body.appendChild(a2);
  };
  body.appendChild(f);
}

/* ---------- FAQ (real content, shown in My account → Help) ---------- */
function faq(){
  const w = el("div", "dm-faq");
  [1,2,3,4,5].forEach(i => { const d = el("details"); d.append(el("summary", null, t("faq" + i + "q")), el("p", null, t("faq" + i + "a"))); w.appendChild(d); });
  return w;
}

const css = `
html.dm-lock{overflow:hidden}
.dm-veil{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,6,11,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:dmIn .25s ease}
@keyframes dmIn{from{opacity:0}to{opacity:1}}
.dm-box{width:min(560px,100%);max-height:calc(100dvh - 32px);overflow:auto;border-radius:24px;border:1px solid rgba(183,167,218,.3);
  background:radial-gradient(130% 90% at 0% 0%,rgba(183,167,218,.14),rgba(13,12,24,.97) 55%);color:var(--pearl,#E7ECF2);font-family:var(--f-inter,system-ui,sans-serif);box-shadow:0 30px 80px rgba(0,0,0,.55)}
.dm-box.wide{width:min(980px,100%)}
.dm-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:16px 18px 12px;background:rgba(13,12,24,.92);border-bottom:1px solid rgba(200,209,220,.1)}
.dm-head h2{margin:0;flex:1;font:500 22px/1.2 "Cormorant Garamond",var(--f-body,serif);color:#F3F6FA}
.dm-badge{font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:5px 10px;border-radius:999px;color:#20182B;background:linear-gradient(90deg,#F1D79A,#E6CF9A);white-space:nowrap}
.dm-x{appearance:none;border:1px solid rgba(200,209,220,.22);background:transparent;color:inherit;border-radius:50%;width:34px;height:34px;cursor:pointer;font-size:14px}
.dm-x:hover,.dm-x:focus-visible{border-color:#DCD5FF;outline:none}
.dm-body{padding:16px 18px 20px;display:flex;flex-direction:column;gap:12px}
.dm-lead{margin:0;font-size:14px;line-height:1.55;color:var(--muted,#A7AFBE)}
.dm-note{margin:0;font-size:12px;line-height:1.5;color:var(--ink-faint,#8B93A3)}
.dm-steps{list-style:none;display:flex;gap:6px;margin:0;padding:0;counter-reset:s}
.dm-steps li{flex:1;counter-increment:s;font-size:12px;color:var(--ink-faint,#8B93A3);padding-top:8px;border-top:2px solid rgba(200,209,220,.15)}
.dm-steps li::before{content:counter(s) " · "}
.dm-steps li.on{color:#DCD5FF;border-color:#B7A7DA}.dm-steps li.done{color:#A4E4C7;border-color:rgba(164,228,199,.6)}
.dm-packs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.dm-pack{position:relative;appearance:none;cursor:pointer;text-align:left;display:flex;flex-direction:column;gap:4px;padding:16px 14px 14px;border-radius:18px;
  border:1px solid rgba(200,209,220,.18);background:rgba(255,255,255,.03);color:inherit;font:inherit}
.dm-pack b{font-weight:500;font-size:15px}.dm-bonus{color:#A4E4C7;font-size:12px}
.dm-price{margin-top:6px;font:500 22px "Cormorant Garamond",var(--f-body,serif);color:#E6CF9A}
.dm-pack[aria-checked="true"]{border-color:#DCD5FF;background:rgba(220,213,255,.1);box-shadow:0 0 0 1px #DCD5FF inset}
.dm-pop{position:absolute;top:-9px;right:12px;font-size:10.5px;padding:3px 8px;border-radius:999px;background:#B7A7DA;color:#1B1428}
.dm-act{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;margin-top:4px}
.dm-sub{font-weight:500;font-size:13px}
.dm-methods{display:flex;flex-wrap:wrap;gap:8px}
.dm-meth{appearance:none;cursor:pointer;padding:8px 12px;border-radius:999px;border:1px solid rgba(200,209,220,.22);background:transparent;color:inherit;font:13px var(--f-inter,system-ui)}
.dm-meth[aria-checked="true"]{border-color:#DCD5FF;background:rgba(220,213,255,.12);color:#F3F6FA}
.dm-card{display:flex;flex-direction:column;gap:6px;padding:14px;border-radius:16px;border:1px dashed rgba(230,207,154,.4);background:rgba(230,207,154,.05)}
.dm-card small,.dm-field small{font-size:12px;color:var(--muted,#A7AFBE)}
.dm-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dm-in{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid rgba(200,209,220,.2);background:rgba(5,6,11,.5);color:inherit;font:14px var(--f-inter,system-ui)}
.dm-in:disabled{opacity:.6;cursor:not-allowed}
textarea.dm-in{resize:vertical;min-height:110px}
.dm-sum{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0;font-size:13.5px}
.dm-sum dt{color:var(--muted,#A7AFBE)}.dm-sum dd{margin:0;text-align:right}
.dm-sum dt:last-of-type,.dm-sum dd:last-of-type{padding-top:6px;border-top:1px solid rgba(200,209,220,.12);font-weight:500;color:#E6CF9A}
.dm-accept{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.5;cursor:pointer}
.dm-accept input{margin-top:3px;accent-color:#B7A7DA;width:16px;height:16px;flex:none}
.dm-accept a{color:#DCD5FF}
.dm-err{margin:0;min-height:1em;font-size:12.5px;color:#F1B8C8}
.dm-done{text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0}
.dm-done h3{margin:4px 0 0;font:500 24px "Cormorant Garamond",var(--f-body,serif)}
.dm-done p{margin:0;max-width:420px;font-size:14px;line-height:1.55;color:var(--muted,#A7AFBE)}
.dm-seal{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:26px;color:#E6CF9A;border:1px solid rgba(230,207,154,.45);
  background:radial-gradient(circle,rgba(230,207,154,.2),transparent 70%);animation:dmGlow 2.4s ease-in-out infinite}
@keyframes dmGlow{50%{box-shadow:0 0 28px rgba(230,207,154,.35)}}
.dm-sent{width:100%;text-align:left;margin-top:8px;padding:12px 14px;border-radius:14px;border:1px dashed rgba(200,209,220,.25);font-size:13.5px}
.dm-sent p{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--pearl,#E7ECF2)}
.dm-mail{display:grid;grid-template-columns:200px minmax(0,1fr);gap:14px}
@media (max-width:700px){.dm-mail{grid-template-columns:1fr}.dm-mlist{flex-direction:row!important;overflow-x:auto}}
.dm-mlist{display:flex;flex-direction:column;gap:6px}
.dm-mtab{appearance:none;cursor:pointer;text-align:left;white-space:nowrap;padding:9px 12px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--muted,#A7AFBE);font:13.5px var(--f-inter,system-ui)}
.dm-mtab[aria-selected="true"]{color:#F3F6FA;border-color:rgba(220,213,255,.4);background:rgba(220,213,255,.08)}
.dm-mview{display:flex;flex-direction:column;gap:10px;min-width:0}
.dm-meta{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0;font-size:12.5px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.03)}
.dm-meta dt{color:var(--ink-faint,#8B93A3)}.dm-meta dd{margin:0;overflow-wrap:anywhere}
.dm-mview iframe{width:100%;height:min(640px,62dvh);border:1px solid rgba(200,209,220,.14);border-radius:14px;background:#07080F}
.dm-form{display:flex;flex-direction:column;gap:10px}.dm-field{display:flex;flex-direction:column;gap:4px}
.dm-faq{display:flex;flex-direction:column;width:100%}
.dm-faq details{border-bottom:1px solid rgba(200,209,220,.1);padding:10px 0}
.dm-faq summary{cursor:pointer;font-size:14px;color:var(--pearl,#E7ECF2)}
.dm-faq p{margin:8px 0 0;font-size:13.5px;line-height:1.55;color:var(--muted,#A7AFBE)}
.dm-tag{display:inline-block;margin-left:6px;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:999px;color:#20182B;background:#E6CF9A;vertical-align:middle}
body:is(.rt-pearl,.rt-comfort) .dm-box{background:var(--rt-surf,#F7F4EE);color:#2A2433;border-color:var(--rt-div,#D9D2C3)}
body:is(.rt-pearl,.rt-comfort) .dm-head{background:var(--rt-surf,#F7F4EE)}
body:is(.rt-pearl,.rt-comfort) .dm-head h2{color:#2A2433}
@media (prefers-reduced-motion:reduce){.dm-veil,.dm-seal{animation:none}}`;
function addCss(){ if(document.getElementById("dt-demo-css")) return; const s = document.createElement("style"); s.id = "dt-demo-css"; s.textContent = css; document.head.appendChild(s); }
addCss();

window.DTDemo = {checkout, emails, contact, faq, close, badge:() => el("span", "dm-tag", t("dmBadge"))};
})();
