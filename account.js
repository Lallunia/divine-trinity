/* Divine Trinity · My Account, opened from the profile picture in the header.
   My Universe holds the astrology about you. This page holds the account: profile, birth details,
   credits & membership, settings, privacy & security, help, sign out.
   Real data: name, profile symbol, e-mail, birth details (Supabase profiles), Trinorya's daily credits,
   password change, data download, sign out. Buying credits, customer e-mails and the contact form are demos
   (demo.js, marked "Demo · not active") until there is a company. Notifications and account deletion are later steps.
   Needs the globals of index.html (T, t, tf, el, $, S, H, showView, openSheet, setLang, LANGS, isFounder,
   planTable, MF, today, toast) plus auth.js and trinorya.js. Exposes window.DTAccount. */
(function(){
"use strict";
const A = window.DTApp; if(!A) return;
const {T, t, tf, el, S, H, MF, UNI, ACCESS, LANGS, showView, openSheet, setLang, planTable, today, toast, saveH, applyPersona, renderUniverse} = A;

Object.assign(T.en, {
  acCookies:"Cookies & local storage", acRead:"Read ↗", acLegalT:"How we handle your data, and the rules for using Divine Trinity.",
  acTitle:"My account", acEyebrow:"Account & settings", acSub:"Your profile, credits and choices. Your astrology lives in My Universe.",
  acOverview:"Overview", acProfile:"Profile", acBirth:"Birth details", acCredits:"Credits & membership", acSettings:"Settings",
  acPrivacy:"Privacy & security", acHelp:"Help & terms", acSignOut:"Sign out", acSignedOut:"You are signed out.",
  acMenuUni:"My Universe", acMenuFounder:"Founder Control Center", acToday:"Daily Card credits in your wallet", acLeft:"{n} of {m} credits left",
  acResting:"Trinorya is resting · no credits are used", acSince:"Member since {d}", acPlanFree:"Free plan",
  acGuestT:"Sign in to see your account", acGuestP:"Your profile, birth details, credits and settings are saved to your account so they follow you to every device.",
  acSignIn:"Sign in or create account", acLoading:"Opening your account…", acOffline:"Your account could not be reached right now. Try again in a moment.",
  acName:"Display name", acNameHint:"Shown in the menu and when Trinorya greets you.", acEmail:"E-mail", acSymbol:"Profile symbol",
  acSymbolHint:"Pick a sign or symbol for your profile picture. Uploading your own photo comes in a later step.", acSave:"Save", acSaved:"Saved ✓",
  acSaveErr:"Could not save. Please try again.", acBirthHint:"Used to calculate your charts in My Universe, and by Trinorya when you allow personal context. Only you can see it.",
  acDate:"Date of birth", acTime:"Time of birth", acPlace:"Place of birth", acPlaceHint:"City and country", acPlacePick:"Type and choose your city from the list, so the time zone and houses are right.", acPlaceFail:"The place list could not load. You can still save the name.", acExact:"Exact", acApprox:"Approximate", acUnknown:"Unknown",
  acUseGuest:"Use the details from this device ({d})", acNoBirth:"No birth details saved yet.", acToUni:"See your cosmic profile in My Universe ↗",
  acTriLive:"Free daily AI credits · real balance", acDailyCard:"Daily Card claim today", acDailyCardV:"{n} credits · sample, stored on this device",
  acPlan:"Membership", acGet:"Get more credits", acManage:"Manage membership", acPayLater:"Buying credits and plans comes in a later step. No payment can be made yet.",
  acHistory:"Credit history", acHistoryLater:"A full history of earned and spent credits arrives with real credits.",
  acLang:"Language", acAppear:"Appearance & graphics", acAppearBtn:"Open appearance settings", acNotif:"Notifications", acNotifT:"Daily affirmations, rituals and calendar reminders.",
  acTriMem:"Trinorya memory", acTriMemT:"Trinorya does not remember past conversations yet. When she does, you can review, correct or delete it here.",
  acFounder:"Founder", acFounderT:"Private control center, only visible to you.", acOpen:"Open",
  acPw:"Change password", acPwNew:"New password", acPwRep:"Repeat new password", acPwShort:"Use at least 8 characters.", acPwMatch:"The passwords do not match.", acPwDone:"Password changed ✓",
  acExport:"Download my data", acExportError:"Your export could not be completed. Please try again.", acExportT:"Download your profile, birth details, saved items, reading turns, original cards and your local drafts.", acExportBtn:"Download (.json)",
  acDevice:"This device", acDeviceT:"Remove your private drafts and imported artwork from this browser. You can still reopen readings saved in your account.", acDeviceBtn:"Clear this device's data",
  acDelete:"Delete account", acDeleteT:"Permanently deletes your account, birth details and saved items.", acDeleteLater:"During the beta, e-mail us and we delete everything within 30 days (see the privacy policy).",
  acTerms:"Terms of use", acPrivPol:"Privacy policy", acContact:"Contact & support", acFaq:"Questions & answers", acLegalLater:"Being written · later step",
  acDisclaimer:"Divine Trinity is for reflection and inspiration, not a replacement for medical, legal or financial advice.",
  askMemoryV:"Off in this preview · manage it in My account → Settings",
  uMoreAcc:"Account & settings ↗", prEdit:"Edit birth details", prReal:"Your saved birth details", prNone:"Add your birth details in My account to calculate your charts."
});
Object.assign(T.th, {
  acCookies:"คุกกี้และการจัดเก็บในเครื่อง", acRead:"อ่าน ↗", acLegalT:"วิธีที่เราดูแลข้อมูลของคุณ และกฎการใช้งาน Divine Trinity",
  acTitle:"บัญชีของฉัน", acEyebrow:"บัญชีและการตั้งค่า", acSub:"โปรไฟล์ เครดิต และตัวเลือกของคุณ ส่วนดวงของคุณอยู่ในจักรวาลของฉัน",
  acOverview:"ภาพรวม", acProfile:"โปรไฟล์", acBirth:"ข้อมูลวันเกิด", acCredits:"เครดิตและสมาชิก", acSettings:"การตั้งค่า",
  acPrivacy:"ความเป็นส่วนตัวและความปลอดภัย", acHelp:"ช่วยเหลือและข้อกำหนด", acSignOut:"ออกจากระบบ", acSignedOut:"ออกจากระบบแล้ว",
  acMenuUni:"จักรวาลของฉัน", acMenuFounder:"Founder Control Center", acToday:"Trinorya วันนี้", acLeft:"เหลือ {n} จาก {m} เครดิต",
  acResting:"Trinorya กำลังพัก · ไม่มีการใช้เครดิต", acSince:"สมาชิกตั้งแต่ {d}", acPlanFree:"แพ็กเกจฟรี",
  acGuestT:"เข้าสู่ระบบเพื่อดูบัญชีของคุณ", acGuestP:"โปรไฟล์ ข้อมูลวันเกิด เครดิต และการตั้งค่าจะบันทึกไว้ในบัญชี และตามคุณไปทุกอุปกรณ์",
  acSignIn:"เข้าสู่ระบบหรือสร้างบัญชี", acLoading:"กำลังเปิดบัญชีของคุณ…", acOffline:"ติดต่อบัญชีไม่ได้ในตอนนี้ ลองอีกครั้งในอีกสักครู่",
  acName:"ชื่อที่แสดง", acNameHint:"แสดงในเมนูและเมื่อ Trinorya ทักทายคุณ", acEmail:"อีเมล", acSymbol:"สัญลักษณ์โปรไฟล์",
  acSymbolHint:"เลือกราศีหรือสัญลักษณ์เป็นรูปโปรไฟล์ การอัปโหลดรูปของคุณเองจะมาในขั้นตอนถัดไป", acSave:"บันทึก", acSaved:"บันทึกแล้ว ✓",
  acSaveErr:"บันทึกไม่ได้ ลองอีกครั้ง", acBirthHint:"ใช้คำนวณผังดวงในจักรวาลของฉัน และให้ Trinorya ใช้เมื่อคุณอนุญาต มีเพียงคุณที่เห็น",
  acDate:"วันเกิด", acTime:"เวลาเกิด", acPlace:"สถานที่เกิด", acPlaceHint:"เมืองและประเทศ", acPlacePick:"พิมพ์แล้วเลือกเมืองจากรายการ เพื่อให้เขตเวลาและเรือนถูกต้อง", acPlaceFail:"โหลดรายการสถานที่ไม่ได้ ยังบันทึกชื่อได้", acExact:"แน่นอน", acApprox:"โดยประมาณ", acUnknown:"ไม่ทราบ",
  acUseGuest:"ใช้ข้อมูลจากอุปกรณ์นี้ ({d})", acNoBirth:"ยังไม่มีข้อมูลวันเกิด", acToUni:"ดูโปรไฟล์ดวงในจักรวาลของฉัน ↗",
  acTriLive:"เครดิต AI ฟรีรายวัน · ยอดจริง", acDailyCard:"เครดิตจากไพ่ประจำวันวันนี้", acDailyCardV:"{n} เครดิต · ตัวอย่าง เก็บในอุปกรณ์นี้",
  acPlan:"สมาชิก", acGet:"รับเครดิตเพิ่ม", acManage:"จัดการสมาชิก", acPayLater:"การซื้อเครดิตและแพ็กเกจจะมาในขั้นตอนถัดไป ยังชำระเงินไม่ได้",
  acHistory:"ประวัติเครดิต", acHistoryLater:"ประวัติเครดิตที่ได้รับและใช้ไปจะมาพร้อมเครดิตจริง",
  acLang:"ภาษา", acAppear:"รูปลักษณ์และกราฟิก", acAppearBtn:"เปิดการตั้งค่ารูปลักษณ์", acNotif:"การแจ้งเตือน", acNotifT:"คำยืนยันรายวัน พิธีกรรม และการเตือนในปฏิทิน",
  acTriMem:"ความจำของ Trinorya", acTriMemT:"Trinorya ยังไม่จำบทสนทนาเก่า เมื่อจำได้ คุณจะตรวจ แก้ไข หรือลบได้ที่นี่",
  acFounder:"Founder", acFounderT:"ศูนย์ควบคุมส่วนตัว เห็นได้เฉพาะคุณ", acOpen:"เปิด",
  acPw:"เปลี่ยนรหัสผ่าน", acPwNew:"รหัสผ่านใหม่", acPwRep:"ยืนยันรหัสผ่านใหม่", acPwShort:"ใช้อย่างน้อย 8 ตัวอักษร", acPwMatch:"รหัสผ่านไม่ตรงกัน", acPwDone:"เปลี่ยนรหัสผ่านแล้ว ✓",
  acExport:"ดาวน์โหลดข้อมูลของฉัน", acExportError:"ดาวน์โหลดข้อมูลไม่สำเร็จ โปรดลองอีกครั้ง", acExportT:"ดาวน์โหลดโปรไฟล์ ข้อมูลเกิด รายการที่บันทึก บทสนทนา ไพ่ประจำตัวเดิม และฉบับร่างของคุณ", acExportBtn:"ดาวน์โหลด (.json)",
  acDevice:"อุปกรณ์นี้", acDeviceT:"ล้างฉบับร่างส่วนตัวและรูปที่คุณนำเข้าจากเบราว์เซอร์นี้ การอ่านที่บันทึกในบัญชียังคงเปิดได้", acDeviceBtn:"ล้างข้อมูลในอุปกรณ์นี้",
  acDelete:"ลบบัญชี", acDeleteT:"ลบบัญชี ข้อมูลวันเกิด และรายการที่บันทึกอย่างถาวร", acDeleteLater:"ระหว่างช่วงเบต้า ส่งอีเมลถึงเรา แล้วเราจะลบทุกอย่างภายใน 30 วัน (ดูนโยบายความเป็นส่วนตัว)",
  acTerms:"ข้อกำหนดการใช้งาน", acPrivPol:"นโยบายความเป็นส่วนตัว", acContact:"ติดต่อและช่วยเหลือ", acFaq:"คำถามที่พบบ่อย", acLegalLater:"กำลังเขียน · ขั้นตอนถัดไป",
  acDisclaimer:"Divine Trinity มีไว้เพื่อการไตร่ตรองและแรงบันดาลใจ ไม่ใช่คำแนะนำทางการแพทย์ กฎหมาย หรือการเงิน",
  askMemoryV:"ปิดอยู่ในตัวอย่างนี้ · จัดการได้ที่ บัญชีของฉัน → การตั้งค่า",
  uMoreAcc:"บัญชีและการตั้งค่า ↗", prEdit:"แก้ไขข้อมูลวันเกิด", prReal:"ข้อมูลวันเกิดที่บันทึกไว้", prNone:"เพิ่มข้อมูลวันเกิดในบัญชีของฉันเพื่อคำนวณผังดวง"
});

/* Beta credits (credits.js). Real balance in Supabase; buying is "Coming soon". */
Object.assign(T.en, {
  crTitle:"Your credits", crBeta:"Beta credits · free while we test", crN:"{n} credits", crBuy:"Buy credits", crSoon:"Coming soon",
  crSoonT:"Buying credits is a demo during the beta. You can try the steps, but nothing is charged and your credits stay free.", crUse:"What credits are for", crEarn:"How to get credits",
  crEarnStart:"Welcome gift when you join", crEarnDaily:"Daily Card, once a day", crEarnGift:"Gifts from Divine Trinity during the beta",
  crPDeck:"Unlock a card artwork", crPTarot:"Extra Tarot session, after the 2 free ones", crPTri:"Trinorya, after today's free credits", crPTriV:"1 to 3 credits per method",
  crHistory:"Credit history", crNoHistory:"No credit activity yet.", crOffline:"Your credits could not be loaded right now. Try again in a moment.",
  crOff:"Beta credits are being switched on. Your balance appears here soon.",
  crK_start:"Welcome credits", crK_daily:"Daily Card", crK_spend:"Spent", crK_grant:"Gift from Divine Trinity", crK_trinorya:"Trinorya reading", crK_refund:"Refund",
  crI_deck_artwork:"Card artwork", crI_tarot_session:"Extra Tarot session",
  crShort:"Not enough credits: {n} more needed.", crFail:"The result could not be confirmed. Refresh your wallet and try again.",
  dkPriceLive:"Price {p} credits · your balance {b}", dkLiveNote:"Beta credits are free. An unlocked artwork stays in your collection.", dkDone:"Unlocked ✓ The artwork is now in your collection.",
  dkSignIn:"Sign in to unlock artworks with free beta credits.",
  trExtra:"Extra session for {p} credits", trExtraDone:"An extra Tarot session is ready.", dcWalletLive:"Your credits", dcClaimLive:"+{n} credits added to your balance",
  dcGuestKeep:"Sign in to keep the credits from your Daily Card.", askWallet:"+ {n} beta credits",
  askCostV:"{n} credits · today's free credits first, then your beta credits"
});
Object.assign(T.th, {
  crTitle:"เครดิตของคุณ", crBeta:"เครดิตเบต้า · ฟรีระหว่างทดสอบ", crN:"{n} เครดิต", crBuy:"ซื้อเครดิต", crSoon:"เร็ว ๆ นี้",
  crSoonT:"ระหว่างช่วงเบต้า การซื้อเครดิตเป็นเพียงตัวอย่าง ลองทำตามขั้นตอนได้ แต่ไม่มีการเก็บเงิน และเครดิตของคุณยังฟรี", crUse:"ใช้เครดิตทำอะไรได้", crEarn:"รับเครดิตได้อย่างไร",
  crEarnStart:"ของขวัญต้อนรับเมื่อสมัคร", crEarnDaily:"ไพ่ประจำวัน วันละครั้ง", crEarnGift:"ของขวัญจาก Divine Trinity ระหว่างช่วงเบต้า",
  crPDeck:"ปลดล็อกภาพไพ่", crPTarot:"อ่านไพ่ทาโรต์เพิ่ม หลังจาก 2 ครั้งฟรี", crPTri:"Trinorya หลังเครดิตฟรีวันนี้หมด", crPTriV:"1 ถึง 3 เครดิตต่อศาสตร์",
  crHistory:"ประวัติเครดิต", crNoHistory:"ยังไม่มีรายการเครดิต", crOffline:"โหลดเครดิตไม่ได้ในตอนนี้ ลองอีกครั้งในอีกสักครู่",
  crOff:"กำลังเปิดใช้เครดิตเบต้า ยอดของคุณจะแสดงที่นี่เร็ว ๆ นี้",
  crK_start:"เครดิตต้อนรับ", crK_daily:"ไพ่ประจำวัน", crK_spend:"ใช้ไป", crK_grant:"ของขวัญจาก Divine Trinity", crK_trinorya:"คำทำนายจาก Trinorya", crK_refund:"คืนเครดิต",
  crI_deck_artwork:"ภาพไพ่", crI_tarot_session:"อ่านไพ่ทาโรต์เพิ่ม",
  crShort:"เครดิตไม่พอ: ต้องการอีก {n}", crFail:"ยังยืนยันผลไม่ได้ กรุณารีเฟรชยอดเครดิตแล้วลองอีกครั้ง",
  dkPriceLive:"ราคา {p} เครดิต · ยอดของคุณ {b}", dkLiveNote:"เครดิตเบต้าฟรี ภาพที่ปลดล็อกแล้วจะอยู่ในคอลเลกชันของคุณ", dkDone:"ปลดล็อกแล้ว ✓ ภาพนี้อยู่ในคอลเลกชันของคุณแล้ว",
  dkSignIn:"เข้าสู่ระบบเพื่อปลดล็อกภาพด้วยเครดิตเบต้าฟรี",
  trExtra:"อ่านเพิ่มอีกครั้งด้วย {p} เครดิต", trExtraDone:"พร้อมอ่านไพ่ทาโรต์เพิ่มอีกครั้งแล้ว", dcWalletLive:"เครดิตของคุณ", dcClaimLive:"+{n} เครดิตเข้าบัญชีแล้ว",
  dcGuestKeep:"เข้าสู่ระบบเพื่อเก็บเครดิตจากไพ่ประจำวัน", askWallet:"+ เครดิตเบต้า {n}",
  askCostV:"{n} เครดิต · ใช้เครดิตฟรีวันนี้ก่อน แล้วจึงใช้เครดิตเบต้า"
});
{ const zh = {
  crTitle:"你的积分", crBeta:"测试版积分 · 测试期间免费", crN:"{n} 积分", crBuy:"购买积分", crSoon:"即将推出",
  crSoonT:"测试期间购买积分只是演示。你可以试用流程，但不会扣款，积分仍然免费。", crUse:"积分的用途", crEarn:"如何获得积分",
  crEarnStart:"注册欢迎礼", crEarnDaily:"每日一牌，每天一次", crEarnGift:"测试期间 Divine Trinity 赠送",
  crPDeck:"解锁一张卡牌插画", crPTarot:"额外塔罗占卜（2 次免费之后）", crPTri:"Trinorya（今日免费积分用完后）", crPTriV:"每种方法 1 至 3 积分",
  crHistory:"积分记录", crNoHistory:"还没有积分记录。", crOffline:"暂时无法载入积分，请稍后再试。", crOff:"测试版积分正在开通，余额很快会显示在这里。",
  crK_start:"欢迎积分", crK_daily:"每日一牌", crK_spend:"已使用", crK_grant:"Divine Trinity 赠送", crK_trinorya:"Trinorya 解读", crK_refund:"退回",
  crI_deck_artwork:"卡牌插画", crI_tarot_session:"额外塔罗占卜",
  crShort:"积分不足：还需要 {n}。", crFail:"暂时无法确认结果，请刷新积分钱包后重试。",
  dkPriceLive:"价格 {p} 积分 · 你的余额 {b}", dkLiveNote:"测试版积分免费。解锁的插画会留在你的收藏中。", dkDone:"已解锁 ✓ 这张插画已加入你的收藏。",
  dkSignIn:"登录后可用免费测试版积分解锁插画。",
  trExtra:"用 {p} 积分额外占卜一次", trExtraDone:"额外的塔罗占卜已准备好。", dcWalletLive:"你的积分", dcClaimLive:"+{n} 积分已加入余额",
  dcGuestKeep:"登录即可保留每日一牌的积分。", askWallet:"+ {n} 测试版积分", askCostV:"{n} 积分 · 先用今日免费积分，再用测试版积分"};
  const zht = {
  crTitle:"你的積分", crBeta:"測試版積分 · 測試期間免費", crN:"{n} 積分", crBuy:"購買積分", crSoon:"即將推出",
  crSoonT:"測試期間購買積分只是示範。你可以試用流程，但不會扣款，積分仍然免費。", crUse:"積分的用途", crEarn:"如何獲得積分",
  crEarnStart:"註冊歡迎禮", crEarnDaily:"每日一牌，每天一次", crEarnGift:"測試期間 Divine Trinity 贈送",
  crPDeck:"解鎖一張卡牌插畫", crPTarot:"額外塔羅占卜（2 次免費之後）", crPTri:"Trinorya（今日免費積分用完後）", crPTriV:"每種方法 1 至 3 積分",
  crHistory:"積分紀錄", crNoHistory:"還沒有積分紀錄。", crOffline:"暫時無法載入積分，請稍後再試。", crOff:"測試版積分正在開通，餘額很快會顯示在這裡。",
  crK_start:"歡迎積分", crK_daily:"每日一牌", crK_spend:"已使用", crK_grant:"Divine Trinity 贈送", crK_trinorya:"Trinorya 解讀", crK_refund:"退回",
  crI_deck_artwork:"卡牌插畫", crI_tarot_session:"額外塔羅占卜",
  crShort:"積分不足：還需要 {n}。", crFail:"暫時無法確認結果，請重新整理積分錢包後再試。",
  dkPriceLive:"價格 {p} 積分 · 你的餘額 {b}", dkLiveNote:"測試版積分免費。解鎖的插畫會留在你的收藏中。", dkDone:"已解鎖 ✓ 這張插畫已加入你的收藏。",
  dkSignIn:"登入後可用免費測試版積分解鎖插畫。",
  trExtra:"用 {p} 積分額外占卜一次", trExtraDone:"額外的塔羅占卜已準備好。", dcWalletLive:"你的積分", dcClaimLive:"+{n} 積分已加入餘額",
  dcGuestKeep:"登入即可保留每日一牌的積分。", askWallet:"+ {n} 測試版積分", askCostV:"{n} 積分 · 先用今日免費積分，再用測試版積分"};
  if(T.zh) Object.assign(T.zh, zh); if(T.zht) Object.assign(T.zht, zht); }

const privacyZh = {acExportT:"下载你的个人资料、出生资料、已保存项目、解读对话、原有身份牌及本机草稿。", acExportError:"数据导出未完成，请重试。",
  acDeviceT:"清除本机上的私人草稿和导入的图片。保存在账户中的解读仍可打开。", prefPrivT:"可清除本机私人草稿和导入的图片，保存在账户中的解读仍可打开。",
  prefClear:"清除我的本机数据", prefClearQ:"清除你在本机的草稿和导入的图片吗？"};
if(T.zh) Object.assign(T.zh, privacyZh);
if(T.zht) Object.assign(T.zht, A.toTrad(privacyZh));

// Text presentation (U+FE0E) so the signs never turn into colourful emoji on phones.
const SYMS = ["✦","☉","☾","♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"].map(s => s.length === 1 && s !== "✦" ? s + "︎" : s);
const PAGES = [["overview","acOverview"],["profile","acProfile"],["birth","acBirth"],["credits","acCredits"],["settings","acSettings"],["privacy","acPrivacy"],["help","acHelp"]];
const ACC = {page:"overview", user:null, profile:null, loaded:false, failed:false};

const isOwner = () => !!ACCESS.owner;
function openFounder(){ try{ ACCESS.founderWanted = true; H.persona = "founder"; saveH(); applyPersona(); }catch(e){} showView("founder"); }
const sb = () => window.DTAuth && window.DTAuth.client;
const meta = u => (u && u.user_metadata) || {};
const nameOf = () => (ACC.profile && ACC.profile.display_name) || meta(ACC.user).display_name || (ACC.user && ACC.user.email ? ACC.user.email.split("@")[0] : "");
const symOf = () => meta(ACC.user).avatar || null;
const initialOf = () => (nameOf() || "✦").trim().charAt(0).toUpperCase();
const credits = () => {
  const w = window.DTCredits?.status;
  return {live:!!w?.live,used:(w?.dailyCard || 0)-(w?.dailyRemaining || 0),limit:w?.dailyCard || 0};
};
const wallet = () => (window.DTCredits && window.DTCredits.status) || {live:false, balance:0};
const walletText = () => { const w = wallet(); return w.live ? tf("crN", {n:w.balance}) : t("crOff"); };
const fmtDate = iso => { try{ return new Date(iso).toLocaleDateString(document.documentElement.lang || "en", {year:"numeric", month:"long", day:"numeric"}); }catch(e){ return iso; } };
const birthLine = b => !b || !b.date ? "" : [b.date, b.tmode === "unknown" || !b.time ? t("acUnknown").toLowerCase() : b.time + " (" + t(b.tmode === "approx" ? "acApprox" : "acExact").toLowerCase() + ")", DTChart.birthPlaceText(b)].filter(Boolean).join(" · ");

/* ---------- avatar (header chip, menu, page) ---------- */
function avatar(size){
  const a = el("span", "ac-av" + (size ? " " + size : ""));
  const s = symOf(); a.textContent = s || initialOf(); a.classList.toggle("sym", !!s);
  a.setAttribute("aria-hidden", "true"); return a;
}
function paintChip(){
  const b = document.getElementById("acctBtn"); if(!b) return;
  const i = b.querySelector(".acct-i"); const u = ACC.user;
  b.classList.toggle("in", !!u);
  if(u){ const s = symOf(); i.textContent = s || initialOf(); i.classList.toggle("sym", !!s); i.hidden = false;
    b.setAttribute("aria-label", t("acTitle") + ": " + (u.email || "")); b.setAttribute("aria-haspopup", "menu"); b.setAttribute("aria-expanded", MENU.open ? "true" : "false"); b.setAttribute("href", "#account"); }
  else { i.hidden = true; b.setAttribute("aria-label", "Sign in"); b.removeAttribute("aria-haspopup"); b.removeAttribute("aria-expanded"); b.setAttribute("href", "login.html"); }
}

/* ---------- data ---------- */
async function load(){
  if(!window.DTAuth || !window.DTAuth.configured){ ACC.user = null; ACC.loaded = true; return; }
  try{
    const user = await window.DTAuth.user();
    if(!DTDeviceRecords.current(user?.id || "guest")) return;
    if(ACC.user?.id !== user?.id) ACC.profile = null;
    ACC.user = user;
    if(user && sb()){
      const { data, error } = await sb().from("profiles").select("display_name, birth, created_at").eq("id", user.id).maybeSingle();
      if(!currentOwner(user.id)) return;
      ACC.profile = error ? null : data; ACC.failed = !!error;
    } else ACC.profile = null;
    if(window.DTTrinorya) await window.DTTrinorya.refresh().catch(() => {});
  }catch(e){ ACC.failed = true; }
  ACC.loaded = true;
  document.dispatchEvent(new CustomEvent("dt-profile")); // index.html recalculates the birth chart
}
async function saveProfile(fields, metaFields){
  const c = sb(); if(!c || !ACC.user) return false;
  try{
    if(fields){ const { error } = await c.from("profiles").update(Object.assign({updated_at:new Date().toISOString()}, fields)).eq("id", ACC.user.id); if(error) return false; ACC.profile = Object.assign(ACC.profile || {}, fields); }
    if(metaFields){ const { data, error } = await c.auth.updateUser({data:metaFields}); if(error) return false; if(data && data.user) ACC.user = data.user; }
    paintChip(); if(fields && fields.birth) document.dispatchEvent(new CustomEvent("dt-profile")); return true;
  }catch(e){ return false; }
}
function currentOwner(uid){
  return !!uid && ACC.user?.id === uid && window.DTDeviceRecords?.current(uid);
}
async function exportRows(table, fields, uid){
  const rows = [];
  let last = null;
  while(currentOwner(uid)){
    let query = sb().from(table).select(fields).eq("user_id", uid).order("id").limit(100);
    if(last !== null) query = query.gt("id", last);
    const {data, error} = await query;
    if(error) throw error;
    if(!data.length) return rows;
    rows.push(...data); last = data[data.length - 1].id;
  }
  throw new Error("account_changed");
}
async function exportData(event){
  const user = ACC.user, uid = user?.id, button = event.currentTarget;
  if(!currentOwner(uid)) return;
  button.disabled = true;
  try{
    const [profile, saved, turns, identity] = await Promise.all([
      sb().from("profiles").select("display_name,birth,created_at").eq("id",uid).maybeSingle(),
      exportRows("saved_items", "id,kind,payload,created_at", uid),
      exportRows("trn_reading_turns", "id,session_id,turn_id,request_id,question,methods,mode,depth,edition,spread,draw,reply,used_profile,cost,created_at", uid),
      sb().from("dt_identity_assignments").select("assignment,created_at").eq("user_id",uid).maybeSingle()
    ]);
    if(profile.error || identity.error) throw profile.error || identity.error;
    if(!currentOwner(uid)) return;
    const out = {exported_at:new Date().toISOString(),
      account:{email:user.email, created_at:user.created_at, display_name:nameOf(), symbol:symOf()},
      profile:profile.data, saved_items:saved, reading_turns:turns, identity_assignment:identity.data, this_device:{}};
    for(const key of Object.keys(localStorage).filter(key => DTDeviceRecords.belongsTo(key,uid))){
      const raw = localStorage.getItem(key);
      try{ out.this_device[key] = JSON.parse(raw); }catch{ out.this_device[key] = raw; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], {type:"application/json"}));
    a.download = "divine-trinity-my-data-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }catch{ if(currentOwner(uid)) toast(t("acExportError")); }
  finally{ button.disabled = false; }
}
async function signOut(){
  closeMenu(); try{ await window.DTAuth.signOut(); }catch(e){}
  ACC.user = null; ACC.profile = null; paintChip(); toast(t("acSignedOut"));
  if(A.view === "account") showView("home");
}

/* ---------- profile-picture menu ---------- */
const MENU = {open:false, node:null};
function closeMenu(focusBtn){
  if(!MENU.open) return; MENU.open = false; if(MENU.node){ MENU.node.remove(); MENU.node = null; }
  const b = document.getElementById("acctBtn"); if(b){ b.setAttribute("aria-expanded", "false"); if(focusBtn) b.focus(); }
}
function openMenu(){
  closeMenu(); const b = document.getElementById("acctBtn"); if(!b || !ACC.user) return;
  const m = el("div", "ac-menu" + (S.lang === "th" ? " th" : "")); m.setAttribute("role", "menu"); m.setAttribute("aria-label", t("acTitle"));
  const head = el("div", "ac-mhead"); const who = el("div", "ac-mwho");
  who.append(el("b", null, nameOf()), el("small", null, ACC.user.email || "")); head.append(avatar("md"), who); m.appendChild(head);
  { const w = wallet(); const wb = el("button", "ac-mwallet"); wb.type = "button"; wb.setAttribute("role", "menuitem");
    wb.append(el("span", null, t("crTitle")), el("b", null, w.live ? tf("crN", {n:w.balance}) : "–")); wb.onclick = () => { closeMenu(); go("credits"); }; m.appendChild(wb); }
  const c = credits(); const cr = el("div", "ac-mcred");
  cr.append(el("span", null, t("acToday")), el("b", null, c.live ? tf("journeyDailyIncluded",{n:Math.max(0,c.limit-c.used)}) : t("crOffline")));
  const bar = el("i", "ac-bar"); bar.style.setProperty("--p", c.live ? Math.max(0, (c.limit - c.used) / (c.limit || 1)) : 0); cr.appendChild(bar); m.appendChild(cr);
  const item = (label, fn, cls) => { const x = el("button", "ac-mi" + (cls ? " " + cls : ""), label); x.type = "button"; x.setAttribute("role", "menuitem"); x.onclick = () => { closeMenu(); fn(); }; m.appendChild(x); return x; };
  item(t("acTitle"), () => go("overview"));
  item(t("acCredits"), () => go("credits"));
  item(t("acSettings"), () => go("settings"));
  m.appendChild(el("hr"));
  item("✦ " + t("acMenuUni"), () => showView("universe"));
  if(isOwner()) item(t("acMenuFounder"), openFounder);
  m.appendChild(el("hr"));
  item(t("acSignOut"), signOut, "out");
  document.body.appendChild(m);
  const r = b.getBoundingClientRect();
  m.style.top = Math.round(r.bottom + 8) + "px"; m.style.right = Math.max(8, Math.round(innerWidth - r.right)) + "px";
  MENU.open = true; MENU.node = m; b.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => { m.classList.add("show"); const f = m.querySelector(".ac-mi"); f && f.focus({preventScroll:true}); });
  m.addEventListener("keydown", e => {
    const items = [...m.querySelectorAll(".ac-mi, .ac-mwallet")]; const i = items.indexOf(document.activeElement);
    if(e.key === "ArrowDown"){ e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if(e.key === "ArrowUp"){ e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if(e.key === "Escape"){ e.preventDefault(); closeMenu(true); }
    else if(e.key === "Tab") closeMenu();
  });
}
document.addEventListener("click", e => { if(MENU.open && !e.target.closest(".ac-menu") && !e.target.closest("#acctBtn")) closeMenu(); });
addEventListener("resize", () => closeMenu());
addEventListener("scroll", () => closeMenu(), true);

/* ---------- account page ---------- */
function go(page){ ACC.page = page || "overview"; if(A.view !== "account") showView("account"); else render(); const v = document.getElementById("v-account"); if(v) v.scrollTop = 0; }

function render(){
  const root = document.getElementById("acc"); if(!root) return;
  root.textContent = ""; root.classList.toggle("th", S.lang === "th"); root.classList.toggle("paged", ACC.page !== "overview");
  if(!ACC.loaded){ root.appendChild(el("p", "ac-wait", t("acLoading"))); load().then(render); return; }
  if(!ACC.user){ root.appendChild(guestCard()); return; }
  const nav = el("nav", "uni-nav"); nav.setAttribute("aria-label", t("acTitle"));
  const top = el("div", "ac-navhead"); top.append(avatar("sm"), el("b", null, nameOf())); nav.appendChild(top);
  PAGES.forEach(([k, l]) => { const b = el("button", "uni-link" + (ACC.page === k ? " on" : ""), t(l)); b.type = "button"; if(ACC.page === k) b.setAttribute("aria-current", "page"); b.onclick = () => go(k); nav.appendChild(b); });
  const so = el("button", "uni-link ac-out", t("acSignOut")); so.type = "button"; so.onclick = signOut; nav.appendChild(so);
  const main = el("div", "uni-main");
  main.appendChild(ACC.page === "overview" ? overview() : page(ACC.page));
  root.append(nav, main);
}
function guestCard(){
  const w = el("div", "ac-guest"); w.append(el("div", "ac-orbit"), el("div", "h-eyebrow", t("acEyebrow")), el("h1", null, t("acGuestT")), el("p", null, t("acGuestP")));
  const a = el("a", "btn" + (S.lang === "th" ? " th" : ""), t("acSignIn")); a.href = "login.html"; w.appendChild(a); return w;
}
function overview(){
  const w = el("div", "ac-over");
  const hero = el("section", "ac-hero");
  const av = el("div", "ac-avwrap"); av.append(avatar("lg"), el("i", "ac-ring"));
  const id = el("div", "ac-id"); id.append(el("div", "h-eyebrow", t("acEyebrow")), el("h1", null, nameOf()), el("p", "ac-mail", ACC.user.email || ""));
  const facts = el("div", "ac-facts");
  facts.append(el("span", "tag soft", t("acPlanFree")));
  if(wallet().live){ const wb = el("button", "ac-wchip", "✦ " + tf("crN", {n:wallet().balance})); wb.type = "button"; wb.onclick = () => go("credits"); facts.append(wb); }
  const since = (ACC.profile && ACC.profile.created_at) || ACC.user.created_at; if(since) facts.append(el("span", "ac-since", tf("acSince", {d:fmtDate(since)})));
  id.appendChild(facts); hero.append(av, id);
  hero.appendChild(creditDial()); w.appendChild(hero);
  w.appendChild(el("p", "ac-sub", t("acSub")));
  const grid = el("div", "ac-tiles");
  const b = ACC.profile && ACC.profile.birth;
  [["profile", "acProfile", nameOf()], ["birth", "acBirth", birthLine(b) || t("acNoBirth")], ["credits", "acCredits", walletText() + " · " + creditText()],
   ["settings", "acSettings", t("acLang") + " · " + t("acAppear")], ["privacy", "acPrivacy", t("acPw") + " · " + t("acExport")], ["help", "acHelp", t("acTerms") + " · " + t("acContact")]]
    .forEach(([k, l, s]) => { const x = el("button", "ac-tile"); x.type = "button"; x.append(el("b", null, t(l)), el("span", null, s)); x.onclick = () => go(k); grid.appendChild(x); });
  w.appendChild(grid);
  const out = el("button", "btn ghost ac-signout" + (S.lang === "th" ? " th" : ""), t("acSignOut")); out.type = "button"; out.onclick = signOut; w.appendChild(out);
  return w;
}
function creditText(){ const c = credits(); return c.live ? tf("journeyDailyIncluded",{n:Math.max(0,c.limit-c.used)}) : t("crOffline"); }
function creditDial(){
  const c = credits(); const left = c.live ? Math.max(0, c.limit - c.used) : 0; const p = c.live ? left / (c.limit || 1) : 0;
  const d = el("button", "ac-dial"); d.type = "button"; d.onclick = () => go("credits"); d.setAttribute("aria-label", t("acToday") + ": " + creditText());
  const NS = "http://www.w3.org/2000/svg"; const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("aria-hidden", "true");
  const ring = (r, cls, dash) => { const k = document.createElementNS(NS, "circle"); k.setAttribute("cx", 60); k.setAttribute("cy", 60); k.setAttribute("r", r); k.setAttribute("class", cls); if(dash != null){ const L = 2 * Math.PI * r; k.setAttribute("stroke-dasharray", (L * dash).toFixed(1) + " " + L.toFixed(1)); } s.appendChild(k); };
  ring(52, "ac-d0"); ring(52, "ac-d1", p); ring(42, "ac-d2");
  for(let i = 0; i < 12; i++){ const a = i * Math.PI / 6, l = document.createElementNS(NS, "line"); l.setAttribute("x1", 60 + Math.cos(a) * 44); l.setAttribute("y1", 60 + Math.sin(a) * 44); l.setAttribute("x2", 60 + Math.cos(a) * 47); l.setAttribute("y2", 60 + Math.sin(a) * 47); l.setAttribute("class", "ac-tick"); s.appendChild(l); }
  const mid = el("span", "ac-dmid"); mid.append(el("b", null, c.live ? String(left) : "–"), el("small", null, c.live ? "/ " + c.limit : ""));
  d.append(s, mid, el("span", "ac-dcap", t("acToday"))); return d;
}

function page(k){
  const p = el("div", "uni-page ac-page");
  const back = el("button", "chip uni-back", "‹ " + t("acTitle")); back.type = "button"; back.onclick = () => go("overview");
  p.append(back, el("h1", null, t(PAGES.find(x => x[0] === k)[1])));
  const box = el("div", "uni-box");
  const sec = (h, d, node) => { const s3 = el("div", "uni-pref"); if(h) s3.append(el("b", null, h)); if(d) s3.append(el("p", null, d)); if(node) s3.append(node); box.appendChild(s3); return s3; };
  const field = (label, input, hint) => { const f = el("label", "ac-field"); f.append(el("span", null, label), input); if(hint) f.append(el("small", null, hint)); return f; };
  const input = (type, val, ph) => { const i = el("input", "ac-in"); i.type = type; if(val != null) i.value = val; if(ph) i.placeholder = ph; return i; };
  const btn = (label, fn, cls) => { const b = el("button", (cls || "chip") + (S.lang === "th" && (cls || "").includes("btn") ? " th" : ""), label); b.type = "button"; b.onclick = fn; return b; };
  const later = text => el("span", "tag soft", text || t("soonTag"));
  const status = el("p", "ac-status"); status.setAttribute("role", "status");
  const flash = (ok, msg) => { status.textContent = msg || t(ok ? "acSaved" : "acSaveErr"); status.classList.toggle("err", !ok); };

  if(k === "profile"){
    const nm = input("text", nameOf()); nm.maxLength = 60; nm.autocomplete = "nickname";
    sec(null, null, field(t("acName"), nm, t("acNameHint")));
    const em = input("email", ACC.user.email || ""); em.readOnly = true; sec(null, null, field(t("acEmail"), em));
    let pick = symOf();
    const grid = el("div", "ac-syms"); grid.setAttribute("role", "radiogroup"); grid.setAttribute("aria-label", t("acSymbol"));
    const mk = (s, label) => { const b = el("button", "ac-sym", label); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", pick === s ? "true" : "false");
      b.onclick = () => { pick = s; grid.querySelectorAll(".ac-sym").forEach(x => x.setAttribute("aria-checked", x === b ? "true" : "false")); }; return b; };
    grid.appendChild(mk(null, initialOf())); SYMS.forEach(s => grid.appendChild(mk(s, s)));
    sec(t("acSymbol"), t("acSymbolHint"), grid);
    const save = btn(t("acSave"), async () => { save.disabled = true; const n = nm.value.trim() || null;
      const ok = await saveProfile({display_name:n}, {display_name:n, avatar:pick}); save.disabled = false; flash(ok); if(ok) render(); }, "btn");
    box.append(save, status);
  }
  else if(k === "birth"){
    const b = (ACC.profile && ACC.profile.birth) || {};
    const dt = input("date", b.date || ""); const tm = input("time", b.time || ""); const pl = input("text", DTChart.birthPlaceText(b), t("acPlaceHint")); pl.id = "account-birth-place"; pl.autocomplete = "off";
    let geo = DTChart.savedPlace(b), sourceBirth = b, picker;
    const goal = el("select", "personal-select"); goal.id = "account-personal-goal"; A.fillPersonalGoals(goal, b.personal_goal);
    let mode = b.tmode || (b.time ? "exact" : "exact");
    const seg = el("div", "seg"); [["exact","acExact"],["approx","acApprox"],["unknown","acUnknown"]].forEach(([v, l]) => { const x = el("button", null, t(l)); x.type = "button"; x.setAttribute("aria-pressed", mode === v ? "true" : "false");
      x.onclick = () => { mode = v; seg.querySelectorAll("button").forEach(y => y.setAttribute("aria-pressed", y === x ? "true" : "false")); tm.disabled = v === "unknown"; }; seg.appendChild(x); });
    tm.disabled = mode === "unknown";
    box.appendChild(el("p", "ac-hint", t("acBirthHint")));
    const g = typeof H !== "undefined" && H.guest && H.guest.date ? H.guest : null;
    if(g && !b.date) box.appendChild(btn(tf("acUseGuest", {d:birthLine(g)}), () => { dt.value = g.date || ""; tm.value = g.time || ""; sourceBirth = g; A.fillPersonalGoals(goal, g.personal_goal); pl.value = DTChart.birthPlaceText(g); geo = DTChart.savedPlace(g); picker.setNote(geo, true); mode = g.tmode || "exact"; seg.querySelectorAll("button").forEach((y, i) => y.setAttribute("aria-pressed", ["exact","approx","unknown"][i] === mode ? "true" : "false")); tm.disabled = mode === "unknown"; }));
    sec(null, null, field(t("acDate"), dt));
    const tw = el("div", "ac-row"); tw.append(seg, tm); sec(null, null, field(t("acTime"), tw));
    sec(null, null, field(t("acPlace"), pl));
    sec(null, null, field(t("personalGoalLabel"), goal, t("personalGoalHint")));
    picker = DTChart.attachPlaces(pl, {lang:() => S.lang, allowText:true, onPick:g => { geo = g; }}); picker.setNote(geo, true);
    const save = btn(t("acSave"), async () => {
      if(!dt.value){ dt.focus(); return; }
      if(!await picker.settle()) return;
      save.disabled = true;
      const birth = {...b, ...DTChart.birthPlaceFields(pl.value, geo, sourceBirth), personal_goal:goal.value || null, date:dt.value, tmode:mode, time:mode === "unknown" ? null : (tm.value || null)};
      if("timezone" in b) birth.timezone = birth.tz;
      if("tzGuess" in b) birth.tzGuess = false;
      const ok = await saveProfile({birth}); save.disabled = false; flash(ok); }, "btn");
    box.append(save, status, btn(t("acToUni"), () => { if(typeof UNI !== "undefined") UNI.page = "pProfile"; showView("universe"); }));
  }
  else if(k === "credits"){
    const w = wallet();
    const top = el("div", "ac-wallet");
    const bal = el("div", "ac-wbal"); bal.append(el("small", null, t("crTitle")), el("b", null, w.live ? String(w.balance) : "–"), el("span", null, t("crBeta")));
    const buy = el("div", "ac-wbuy"); const bb = btn(t("crBuy"), () => window.DTDemo ? DTDemo.checkout() : toast(t("crSoonT")), "btn ghost"); bb.setAttribute("aria-describedby", "acSoon");
    const soon = el("span", "tag soft", window.DTDemo ? t("dmBadge") : t("crSoon")); soon.id = "acSoon"; buy.append(bb, soon);
    top.append(bal, buy); box.appendChild(top);
    if(!w.live) box.appendChild(el("p", "ac-hint", w.signedIn && w.ready ? t("crOff") : t("acLoading")));
    box.appendChild(el("p", "ac-hint", t("crSoonT")));
    const pr = el("dl", "uni-dl"); const prow = (a, v) => pr.append(el("dt", null, a), el("dd", null, v));
    const price = item => window.DTCredits ? DTCredits.price(item) : 0;
    prow(t("crPDeck"), tf("crN", {n:price("deck_artwork")})); prow(t("crPTarot"), tf("crN", {n:price("tarot_session")})); prow(t("crPTri"), t("crPTriV"));
    sec(t("crUse"), null, pr);
    const er = el("dl", "uni-dl"); const erow = (a, v) => er.append(el("dt", null, a), el("dd", null, v));
    erow(t("crEarnStart"), "+" + (w.startCredits || 100)); erow(t("crEarnDaily"), "+" + (w.dailyCard || 10)); erow(t("crEarnGift"), "✦");
    sec(t("crEarn"), null, er);
    const dl = el("dl", "uni-dl"); const row = (a, v) => dl.append(el("dt", null, a), el("dd", null, v));
    row(t("acToday"), creditText()); row(t("acPlan"), t("acPlanFree"));
    const tri = sec(t("acTriLive"), null, dl); tri.insertBefore(creditDial(), tri.firstChild.nextSibling);
    const hist = el("ol", "ac-hist");
    (w.history || []).forEach(x => { const li = el("li");
      const what = t("crK_" + x.kind) + (x.item && x.kind === "spend" ? " · " + t("crI_" + x.item) : "") + (x.kind === "grant" && x.note ? " · " + x.note : "");
      li.append(el("span", null, what), el("small", null, fmtDate(x.at)), el("b", x.delta < 0 ? "neg" : "pos", (x.delta > 0 ? "+" : "") + x.delta)); hist.appendChild(li); });
    sec(t("crHistory"), (w.history || []).length ? null : (w.live ? t("crNoHistory") : t("acHistoryLater")), (w.history || []).length ? hist : null);
    if(typeof planTable === "function") box.appendChild(planTable());
  }
  else if(k === "settings"){
    const lg = el("div", "seg"); (typeof LANGS !== "undefined" ? LANGS : [["en","English"],["th","ไทย"]]).forEach(([v, l]) => { const x = el("button", null, l); x.type = "button"; x.setAttribute("aria-pressed", S.lang === v ? "true" : "false"); x.onclick = () => { setLang(v); render(); }; lg.appendChild(x); });
    sec(t("acLang"), null, lg);
    sec(t("acAppear"), null, btn(t("acAppearBtn"), openSheet));
    sec(t("acNotif"), t("acNotifT"), later());
    if(window.DTDemo){ const m = sec(t("dmMailSec"), t("dmMailSecT"), btn(t("dmMailBtn"), () => DTDemo.emails())); m.firstChild.appendChild(DTDemo.badge()); }
    sec(t("acTriMem"), t("acTriMemT"), later());
    if(isOwner()) sec(t("acFounder"), t("acFounderT"), btn(t("acOpen") + " ↗", openFounder));
  }
  else if(k === "privacy"){
    const p1 = input("password", ""); p1.autocomplete = "new-password"; const p2 = input("password", ""); p2.autocomplete = "new-password";
    const pw = el("div", "ac-col"); pw.append(field(t("acPwNew"), p1, t("acPwShort")), field(t("acPwRep"), p2));
    const ps = el("p", "ac-status"); ps.setAttribute("role", "status");
    const pb = btn(t("acPw"), async () => {
      ps.classList.add("err");
      if(p1.value.length < 8){ ps.textContent = t("acPwShort"); return; } if(p1.value !== p2.value){ ps.textContent = t("acPwMatch"); return; }
      pb.disabled = true; const r = await window.DTAuth.updatePassword(p1.value).catch(() => ({error:true})); pb.disabled = false;
      if(r && r.error){ ps.textContent = (r.error && r.error.message) || t("acSaveErr"); } else { ps.classList.remove("err"); ps.textContent = t("acPwDone"); p1.value = p2.value = ""; } });
    pw.append(pb, ps); sec(t("acPw"), null, pw);
    { const a = el("a", "chip", t("acRead")); a.href = "legal.html#privacy"; a.target = "_blank"; a.rel = "noopener"; sec(t("acPrivPol"), t("acLegalT"), a); }
    sec(t("acExport"), t("acExportT"), btn(t("acExportBtn"), exportData));
    sec(t("acDevice"), t("acDeviceT"), btn(t("acDeviceBtn"), async () => {
      const uid = ACC.user?.id;
      if(currentOwner(uid) && confirm(t("prefClearQ")) && await DTDeviceRecords.clear(uid)) location.reload();
    }));
    const del = btn(t("acDelete"), () => {}); del.disabled = true; del.classList.add("danger");
    const dw = el("div", "uni-act"); dw.append(del); sec(t("acDelete"), t("acDeleteT"), dw).appendChild(el("p", "ac-hint", t("acDeleteLater")));
  }
  else if(k === "help"){
    const read = h => { const a = el("a", "chip", t("acRead")); a.href = "legal.html#" + h; a.target = "_blank"; a.rel = "noopener"; return a; };
    if(window.DTDemo){
      sec(t("acFaq"), null, DTDemo.faq());
      const c = sec(t("acContact"), t("dmContactLead"), btn(t("dmContactBtn"), DTDemo.contact)); c.firstChild.appendChild(DTDemo.badge());
    } else [["acFaq"],["acContact"]].forEach(([l]) => sec(t(l), null, later(t("acLegalLater"))));
    [["acPrivPol","privacy"],["acTerms","terms"],["acCookies","cookies"]].forEach(([l, h]) => sec(t(l), null, read(h)));
    box.appendChild(el("p", "note", t("acDisclaimer")));
  }
  p.appendChild(box); return p;
}

/* ---------- wiring ---------- */
function onChip(e){
  const b = e.target.closest && e.target.closest("#acctBtn"); if(!b) return;
  if(!ACC.user) return; // not signed in → the normal link to login.html
  e.preventDefault(); MENU.open ? closeMenu() : openMenu();
}
document.addEventListener("click", onChip, true);

function fromHash(){ if(location.hash === "#account"){ ACC.page = "overview"; showView("account"); } }
addEventListener("hashchange", fromHash);

addEventListener("DOMContentLoaded", async () => {
  if(!window.DTAuth || !window.DTAuth.configured){ ACC.loaded = true; paintChip(); fromHash(); return; }
  await load(); paintChip(); fromHash(); if(A.view === "universe" && typeof renderUniverse === "function") renderUniverse();
  // Loading an account calls Supabase again, so start after the auth callback returns.
  window.DTAuth.onChange((ev, s) => setTimeout(async () => {
    if(ev === "TOKEN_REFRESHED") return;
    const was = ACC.user && ACC.user.id; ACC.user = s && s.user || null;
    if(ACC.user && ACC.user.id !== was){ ACC.loaded = false; await load(); }
    if(!ACC.user){ ACC.profile = null; closeMenu(); }
    paintChip(); if(A.view === "account") render(); if(A.view === "universe" && typeof renderUniverse === "function") renderUniverse();
  }, 0));
});

document.addEventListener("dt-credits", () => {
  const v = A.view;
  if(v === "account" && (ACC.page === "overview" || ACC.page === "credits")) render();
  else if(v === "universe" && UNI && ["pDeck","pMember"].includes(UNI.page) && typeof renderUniverse === "function") renderUniverse();

});

window.DTAccount = {
  render, open:go, refresh: async () => { ACC.loaded = false; await load(); paintChip(); },
  get user(){ return ACC.user; }, get profile(){ return ACC.profile; }, birthLine
};
})();
