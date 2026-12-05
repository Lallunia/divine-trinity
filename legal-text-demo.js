/* Divine Trinity · purchase terms (DEMO) and company details, for legal.html.
   Payments are not active: Bow has no registered company yet (decided 2026-12-04). This file adds a fourth
   page, "Purchase", with draft purchase terms, and the company details box shown on every legal page.
   Fill DT_LEGAL.company once the company exists; empty fields show a clear placeholder.
   BETA DRAFT: to be reviewed by a lawyer before payments open. Loaded after legal-text.js and legal-text-asia.js. */
(function(){
"use strict";
const L = window.DT_LEGAL; if(!L) return;

L.company = {
  name: "",     // Registered company name
  orgnr: "",    // Organisation number
  address: "",  // Postal address
  vat: ""       // VAT number (if registered for VAT)
};

const add = {
en: {
  ui: {purchase:"Purchase", demo:"Demo · not active", coTitle:"Company details", coName:"Company", coOrg:"Org. number", coAddr:"Address", coVat:"VAT number", coMail:"Contact",
       coMissing:"added when the company is registered",
       coNote:"Divine Trinity is in beta and is not yet run by a registered company. These details are filled in before payments open."},
  purchase: {
    title: "Purchase terms",
    lead: "How buying credits and memberships will work. Payments are not open yet: this page is a demo of the terms that will apply.",
    sections: [
      ["Payments are not active yet", [
        "Nothing can be bought during the beta. The checkout on the site is a <b>demo</b>: it takes no payment, collects no card details and adds no credits.",
        "These terms start to apply only when payments open. We will tell you before that happens."
      ]],
      ["Seller", [
        "The seller will be <b>{OWNER}</b>, shown with its organisation number and address in the company details above. Contact: <b>{EMAIL}</b>."
      ]],
      ["What you buy", [
        "• <b>Credits</b> are used inside Divine Trinity, for example to unlock a card artwork, for an extra Tarot session or for Trinorya after the free daily credits.",
        "• Credits have no cash value. They cannot be exchanged for money or moved to another account.",
        "• Credits you buy do not expire while your account is open.",
        "• A <b>membership</b> renews every month until you cancel it. When you cancel, it stays active to the end of the period you have paid for."
      ]],
      ["Prices and payment", [
        "The price is shown before you pay and includes VAT where VAT applies. Prices on the site today are examples only.",
        "Payment will be handled by a certified payment provider. We never see or store your full card details. The provider is named here once it is chosen."
      ]],
      ["Delivery and right of withdrawal", [
        "Credits are delivered to your account straight away, and a receipt is sent to your e-mail.",
        "Under Swedish and EU consumer law you normally have 14 days to withdraw from a purchase made online. For digital content that is delivered at once, the right of withdrawal ends when delivery starts, if you have agreed to this before paying. The checkout asks for that agreement.",
        "You can cancel a membership at any time. The right of withdrawal for the first payment of a membership follows the same rule."
      ]],
      ["Problems and complaints", [
        "If something is wrong with a purchase, contact us at <b>{EMAIL}</b> and we will help.",
        "If we cannot agree, you can turn to the Swedish National Board for Consumer Disputes (<i>Allmänna reklamationsnämnden</i>, arn.se) or the EU's online dispute resolution service."
      ]]
    ]
  }
},
sv: {
  ui: {purchase:"Köp", demo:"Demo · inte aktivt", coTitle:"Företagsuppgifter", coName:"Företag", coOrg:"Org.nummer", coAddr:"Adress", coVat:"Momsnummer", coMail:"Kontakt",
       coMissing:"läggs till när företaget är registrerat",
       coNote:"Divine Trinity är i beta och drivs ännu inte av ett registrerat företag. Uppgifterna fylls i innan betalning öppnar."},
  purchase: {
    title: "Köpvillkor",
    lead: "Så kommer köp av krediter och medlemskap att fungera. Betalning är inte öppen ännu: den här sidan är en demo av villkoren som kommer att gälla.",
    sections: [
      ["Betalning är inte aktiv ännu", [
        "Inget kan köpas under betan. Kassan på sidan är en <b>demo</b>: den tar ingen betalning, samlar inga kortuppgifter och lägger inte till några krediter.",
        "Villkoren börjar gälla först när betalning öppnar. Vi säger till innan dess."
      ]],
      ["Säljare", [
        "Säljare blir <b>{OWNER}</b>, med organisationsnummer och adress i företagsuppgifterna ovan. Kontakt: <b>{EMAIL}</b>."
      ]],
      ["Vad du köper", [
        "• <b>Krediter</b> används i Divine Trinity, till exempel för att låsa upp en kortbild, för en extra tarotläggning eller för Trinorya när dagens gratiskrediter är slut.",
        "• Krediter har inget kontantvärde. De kan inte växlas mot pengar eller flyttas till ett annat konto.",
        "• Köpta krediter går inte ut så länge ditt konto finns.",
        "• Ett <b>medlemskap</b> förnyas varje månad tills du säger upp det. Efter uppsägning gäller det perioden ut som du har betalat för."
      ]],
      ["Pris och betalning", [
        "Priset visas innan du betalar och inkluderar moms där moms gäller. Priserna på sidan i dag är bara exempel.",
        "Betalningen sköts av en certifierad betalleverantör. Vi ser eller sparar aldrig dina fullständiga kortuppgifter. Leverantören namnges här när den är vald."
      ]],
      ["Leverans och ångerrätt", [
        "Krediter levereras till ditt konto direkt och ett kvitto skickas till din e-post.",
        "Enligt svensk och EU:s konsumentlag har du normalt 14 dagars ångerrätt vid köp på nätet. För digitalt innehåll som levereras direkt upphör ångerrätten när leveransen börjar, om du har godkänt det innan du betalar. Kassan ber om det godkännandet.",
        "Du kan säga upp ett medlemskap när som helst. Ångerrätten för första betalningen av ett medlemskap följer samma regel."
      ]],
      ["Problem och klagomål", [
        "Om något är fel med ett köp, kontakta oss på <b>{EMAIL}</b> så hjälper vi dig.",
        "Om vi inte blir överens kan du vända dig till Allmänna reklamationsnämnden (arn.se) eller EU:s plattform för tvistlösning online."
      ]]
    ]
  }
},
th: {
  ui: {purchase:"การซื้อ", demo:"ตัวอย่าง · ยังไม่เปิดใช้", coTitle:"ข้อมูลบริษัท", coName:"บริษัท", coOrg:"เลขทะเบียน", coAddr:"ที่อยู่", coVat:"เลขผู้เสียภาษี", coMail:"ติดต่อ",
       coMissing:"จะเพิ่มเมื่อจดทะเบียนบริษัทแล้ว",
       coNote:"Divine Trinity อยู่ในช่วงเบต้าและยังไม่ได้ดำเนินการโดยบริษัทที่จดทะเบียน ข้อมูลเหล่านี้จะกรอกก่อนเปิดการชำระเงิน"},
  purchase: {
    title: "เงื่อนไขการซื้อ",
    lead: "การซื้อเครดิตและสมาชิกจะทำงานอย่างไร การชำระเงินยังไม่เปิด หน้านี้เป็นตัวอย่างของเงื่อนไขที่จะใช้",
    sections: [
      ["การชำระเงินยังไม่เปิดใช้", [
        "ระหว่างช่วงเบต้ายังซื้ออะไรไม่ได้ หน้าชำระเงินบนเว็บไซต์เป็นเพียง<b>ตัวอย่าง</b> ไม่มีการเก็บเงิน ไม่เก็บข้อมูลบัตร และไม่เพิ่มเครดิต",
        "เงื่อนไขเหล่านี้จะเริ่มใช้เมื่อเปิดการชำระเงินเท่านั้น เราจะแจ้งให้ทราบก่อน"
      ]],
      ["ผู้ขาย", [
        "ผู้ขายคือ <b>{OWNER}</b> พร้อมเลขทะเบียนและที่อยู่ในข้อมูลบริษัทด้านบน ติดต่อ: <b>{EMAIL}</b>"
      ]],
      ["สิ่งที่คุณซื้อ", [
        "• <b>เครดิต</b>ใช้ภายใน Divine Trinity เช่น ปลดล็อกภาพไพ่ อ่านไพ่ทาโรต์เพิ่ม หรือใช้ Trinorya หลังเครดิตฟรีประจำวันหมด",
        "• เครดิตไม่มีมูลค่าเป็นเงินสด แลกเป็นเงินหรือโอนไปบัญชีอื่นไม่ได้",
        "• เครดิตที่ซื้อจะไม่หมดอายุตราบใดที่บัญชียังเปิดอยู่",
        "• <b>สมาชิก</b>ต่ออายุทุกเดือนจนกว่าคุณจะยกเลิก เมื่อยกเลิกแล้วยังใช้ได้จนสิ้นสุดช่วงที่ชำระไว้"
      ]],
      ["ราคาและการชำระเงิน", [
        "ราคาแสดงก่อนชำระเงินและรวมภาษีมูลค่าเพิ่มในกรณีที่ต้องเสีย ราคาบนเว็บไซต์ตอนนี้เป็นเพียงตัวอย่าง",
        "การชำระเงินจะดำเนินการโดยผู้ให้บริการชำระเงินที่ได้รับการรับรอง เราไม่เห็นหรือเก็บข้อมูลบัตรเต็มของคุณ จะระบุชื่อผู้ให้บริการที่นี่เมื่อเลือกแล้ว"
      ]],
      ["การส่งมอบและสิทธิ์ยกเลิก", [
        "เครดิตจะเข้าบัญชีของคุณทันที และส่งใบเสร็จไปที่อีเมลของคุณ",
        "ตามกฎหมายผู้บริโภคของสวีเดนและสหภาพยุโรป โดยปกติคุณมีสิทธิ์ยกเลิกการซื้อออนไลน์ภายใน 14 วัน สำหรับเนื้อหาดิจิทัลที่ส่งมอบทันที สิทธิ์นี้สิ้นสุดเมื่อเริ่มส่งมอบ หากคุณยินยอมก่อนชำระเงิน หน้าชำระเงินจะขอความยินยอมนี้",
        "คุณยกเลิกสมาชิกได้ทุกเมื่อ สิทธิ์ยกเลิกสำหรับการชำระครั้งแรกของสมาชิกใช้กฎเดียวกัน"
      ]],
      ["ปัญหาและข้อร้องเรียน", [
        "หากการซื้อมีปัญหา ติดต่อเราที่ <b>{EMAIL}</b> แล้วเราจะช่วย",
        "หากตกลงกันไม่ได้ คุณติดต่อคณะกรรมการระงับข้อพิพาทผู้บริโภคของสวีเดน (<i>Allmänna reklamationsnämnden</i>, arn.se) หรือบริการระงับข้อพิพาทออนไลน์ของสหภาพยุโรปได้"
      ]]
    ]
  }
},
zh: {
  ui: {purchase:"购买", demo:"演示 · 未启用", coTitle:"公司信息", coName:"公司", coOrg:"注册编号", coAddr:"地址", coVat:"增值税号", coMail:"联系方式",
       coMissing:"公司注册后添加",
       coNote:"Divine Trinity 处于测试阶段，尚未由注册公司运营。开放付款前会填写这些信息。"},
  purchase: {
    title: "购买条款",
    lead: "购买积分和会员将如何运作。付款尚未开放：此页面是将来适用条款的演示。",
    sections: [
      ["付款尚未启用", [
        "测试期间无法购买任何东西。网站上的结账是<b>演示</b>：不收款、不收集银行卡信息，也不增加积分。",
        "这些条款只在开放付款后才生效。在此之前我们会通知你。"
      ]],
      ["卖方", [
        "卖方将是 <b>{OWNER}</b>，注册编号和地址见上方公司信息。联系方式：<b>{EMAIL}</b>。"
      ]],
      ["你购买的内容", [
        "• <b>积分</b>在 Divine Trinity 内使用，例如解锁卡牌插画、额外塔罗占卜，或在每日免费积分用完后使用 Trinorya。",
        "• 积分没有现金价值，不能兑换成钱，也不能转到其他账户。",
        "• 只要账户存在，购买的积分就不会过期。",
        "• <b>会员</b>每月自动续订，直到你取消。取消后，会员在已付费期间结束前仍然有效。"
      ]],
      ["价格与付款", [
        "价格在付款前显示，并在适用时包含增值税。目前网站上的价格仅为示例。",
        "付款将由经过认证的支付服务商处理。我们永远看不到也不保存你的完整卡号。选定服务商后会在此注明。"
      ]],
      ["交付与退货权", [
        "积分会立即加入你的账户，收据会发送到你的邮箱。",
        "根据瑞典和欧盟消费者法，网上购物通常有 14 天退货权。对于立即交付的数字内容，如果你在付款前同意，退货权在交付开始时结束。结账时会请你确认这一点。",
        "你可以随时取消会员。会员首次付款的退货权遵循相同规则。"
      ]],
      ["问题与投诉", [
        "如果购买出现问题，请通过 <b>{EMAIL}</b> 联系我们，我们会帮助你。",
        "如果无法达成一致，你可以联系瑞典国家消费者争议委员会（<i>Allmänna reklamationsnämnden</i>，arn.se）或欧盟在线争议解决平台。"
      ]]
    ]
  }
},
zht: {
  ui: {purchase:"購買", demo:"示範 · 未啟用", coTitle:"公司資訊", coName:"公司", coOrg:"註冊編號", coAddr:"地址", coVat:"增值稅號", coMail:"聯絡方式",
       coMissing:"公司註冊後新增",
       coNote:"Divine Trinity 處於測試階段，尚未由註冊公司經營。開放付款前會填寫這些資訊。"},
  purchase: {
    title: "購買條款",
    lead: "購買積分和會員將如何運作。付款尚未開放：此頁面是將來適用條款的示範。",
    sections: [
      ["付款尚未啟用", [
        "測試期間無法購買任何東西。網站上的結帳是<b>示範</b>：不收款、不收集信用卡資訊，也不增加積分。",
        "這些條款只在開放付款後才生效。在此之前我們會通知你。"
      ]],
      ["賣方", [
        "賣方將是 <b>{OWNER}</b>，註冊編號和地址見上方公司資訊。聯絡方式：<b>{EMAIL}</b>。"
      ]],
      ["你購買的內容", [
        "• <b>積分</b>在 Divine Trinity 內使用，例如解鎖卡牌插畫、額外塔羅占卜，或在每日免費積分用完後使用 Trinorya。",
        "• 積分沒有現金價值，不能兌換成錢，也不能轉到其他帳戶。",
        "• 只要帳戶存在，購買的積分就不會過期。",
        "• <b>會員</b>每月自動續訂，直到你取消。取消後，會員在已付費期間結束前仍然有效。"
      ]],
      ["價格與付款", [
        "價格在付款前顯示，並在適用時包含增值稅。目前網站上的價格僅為示例。",
        "付款將由經過認證的支付服務商處理。我們永遠看不到也不保存你的完整卡號。選定服務商後會在此註明。"
      ]],
      ["交付與退貨權", [
        "積分會立即加入你的帳戶，收據會寄到你的電子郵件。",
        "根據瑞典和歐盟消費者法，網上購物通常有 14 天退貨權。對於立即交付的數位內容，如果你在付款前同意，退貨權在交付開始時結束。結帳時會請你確認這一點。",
        "你可以隨時取消會員。會員首次付款的退貨權遵循相同規則。"
      ]],
      ["問題與投訴", [
        "如果購買出現問題，請透過 <b>{EMAIL}</b> 聯絡我們，我們會幫助你。",
        "如果無法達成一致，你可以聯絡瑞典國家消費者爭議委員會（<i>Allmänna reklamationsnämnden</i>，arn.se）或歐盟線上爭議解決平台。"
      ]]
    ]
  }
}
};

Object.keys(add).forEach(lang => {
  const T = L[lang]; if(!T) return;
  Object.assign(T.ui, add[lang].ui);
  T.purchase = add[lang].purchase;
});
})();
