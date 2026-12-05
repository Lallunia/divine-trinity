/* Divine Trinity · legal texts (privacy policy, terms of use, cookies & local storage).
   Rendered by legal.html. One object per language: en, sv, th, zh, zht.
   Placeholders filled from DT_LEGAL.config: {OWNER} {EMAIL} {UPDATED}.
   Strings may hold <b>, <a> and <i>. A paragraph that starts with "• " becomes a list item.
   BETA DRAFT: to be reviewed by a lawyer before the full launch. */
window.DT_LEGAL = {
config: {
  // Fill in before the full launch. Empty values show a clear placeholder on the page.
  owner: "",   // Legal name of the data controller, e.g. "Firma Divine Trinity (org.nr 000000-0000)"
  email: "",   // Contact e-mail for privacy and support, e.g. "hello@divinetrinity.se"
  updated: "2026-12-05"
},

/* =============================== ENGLISH =============================== */
en: {
  ui: {back:"← Home", eyebrow:"Legal", privacy:"Privacy", terms:"Terms", cookies:"Cookies",
       updated:"Last updated", beta:"Beta version of these texts. They will be reviewed by a lawyer before the full launch of Divine Trinity.",
       ownerMissing:"the Divine Trinity team", emailMissing:"the contact address that will be added here during the beta", toc:"On this page", top:"Back to top"},
  privacy: {
    title: "Privacy policy",
    lead: "Your birth chart is personal. This policy explains, in plain words, what we collect, why, who helps us, and how you stay in control.",
    sections: [
      ["Who is responsible", [
        "Divine Trinity is run by <b>{OWNER}</b>, based in Sweden. We are the data controller for the personal data described here. Contact us at <b>{EMAIL}</b>."
      ]],
      ["The short version", [
        "• We collect only what the service needs: your account, your birth details and the things you choose to save.",
        "• Your charts and horoscopes are calculated in your own browser.",
        "• Your account data is stored with Supabase in Stockholm, Sweden.",
        "• When you ask Trinorya, your question is sent to OpenAI to write the answer. Your birth details go along only if you allow it.",
        "• No ads, no tracking, no selling of data. Ever."
      ]],
      ["What we collect", [
        "<b>Account.</b> E-mail address, password (stored only as a secure hash by our login provider, we never see it), optional display name, profile symbol and the date you joined.",
        "<b>Birth details.</b> Date of birth, time of birth and how sure you are of it, place of birth with its coordinates and time zone. We use them to calculate your birth chart, transits, horoscopes and your three personal cards.",
        "<b>Things you save.</b> Readings, cards, affirmations, charts and notes you choose to save to your account.",
        "<b>Trinorya (AI guidance).</b> Your question, the methods you choose and earlier messages in the same conversation. If <i>Use my permitted personal context</i> is on, your birth details are included too. OpenAI retains your question and Trinorya’s reply in a session so you can ask follow-ups. When you confirm a reading, Supabase saves your question, Trinorya’s answer, your selected practices and any cards drawn to your account. You can reopen the reading and continue it. Supabase also records the credits used.",
        "<b>Visitor mode and this device.</b> Without an account, your settings, birth details you enter and what you create are stored only in your browser. If you later create an account, your guest birth details, your original “Who I am” card and any recorded reason for the match carry over to your account.",
        "<b>Technical data.</b> Like every website, the servers that deliver our pages and fonts process your IP address and basic browser information to send you the page. Our providers keep short security logs."
      ]],
      ["Why we use it, and our legal basis", [
        "• <b>To provide the service you asked for</b> (account, saving, charts, Trinorya): performance of our agreement with you (GDPR art. 6.1 b).",
        "• <b>To use your birth details in Trinorya's answers</b>: your consent (art. 6.1 a). Turn the switch off at any time.",
        "• <b>Security, preventing misuse and keeping AI costs under control</b>: our legitimate interest (art. 6.1 f).",
        "• <b>Bookkeeping</b>, once paid credits exist: legal obligation (art. 6.1 c).",
        "Astrology and spiritual questions can touch on beliefs, health or relationships. Please share only what you are comfortable with. If you write such details to Trinorya, we process them to provide your reading and let you reopen it, based on your explicit consent (art. 9.2 a). Details you include may appear in the OpenAI session and in the reading saved to your account."
      ]],
      ["Who helps us", [
        "We never sell your data and we show no advertising. These providers process data on our behalf:",
        "• <b>Supabase</b>: login, database and server functions. Data is stored in the EU (Stockholm, Sweden).",
        "• <b>OpenAI</b>: writes Trinorya's answers. Located in the USA. Data sent through the API is not used to train their models and may be kept for up to 30 days for abuse monitoring.",
        "• <b>GitHub</b> (Microsoft): hosts the website files. Processes your IP address when you load a page.",
        "• <b>Google Fonts</b>: delivers the typefaces. Processes your IP address when fonts load.",
        "• <b>E-mail delivery</b>: account e-mails (confirmations, password resets) are sent through Supabase or a dedicated e-mail provider. We will name it here when it changes.",
        "Our internal team tools never have access to your conversations with Trinorya or your birth details."
      ]],
      ["Transfers outside the EU", [
        "OpenAI, GitHub and Google are based in the USA. Transfers are protected by the EU–US Data Privacy Framework and/or the European Commission's standard contractual clauses."
      ]],
      ["How long we keep data", [
        "• Account, birth details and saved items: until you delete them or your account.",
        "• Your saved Trinorya readings in Supabase and your daily credit counter are deleted with your account.",
        "• Anonymous usage figures: kept for cost follow-up, they cannot identify you.",
        "• Data in your browser: until you clear it or delete it in the browser settings.",
        "• Provider logs: short periods set by each provider, usually days to weeks."
      ]],
      ["Your rights", [
        "You have the right to access, correct and delete your data, to restrict or object to processing, to receive your data in a portable format and to withdraw consent at any time.",
        "• <b>Download your data</b>: My account → Privacy & security → Download my data.",
        "• <b>Correct your data</b>: My account → Profile or Birth details.",
        "• <b>Delete your account</b>: during the beta, e-mail <b>{EMAIL}</b> and we delete everything within 30 days. Self-service deletion is coming.",
        "You may also complain to the Swedish Authority for Privacy Protection (IMY), <a href=\"https://www.imy.se\" rel=\"noopener\" target=\"_blank\">imy.se</a>, or the authority in your own country."
      ]],
      ["Security", [
        "All traffic is encrypted (HTTPS). Database rows are protected so that only you can read your own data. Keep your password private and use one you do not use elsewhere."
      ]],
      ["Age", [
        "You must be at least 16 years old to create an account."
      ]],
      ["Changes", [
        "If we change this policy, we update the date at the top. If a change is important, we tell you on the site or by e-mail before it applies."
      ]]
    ]
  },
  terms: {
    title: "Terms of use",
    lead: "These terms apply when you use Divine Trinity, with or without an account. By using the site you accept them.",
    sections: [
      ["About Divine Trinity", [
        "Divine Trinity is an astrology and tarot service run by <b>{OWNER}</b>, Sweden. Contact: <b>{EMAIL}</b>."
      ]],
      ["Beta", [
        "The site is in beta. Features may change, pause or disappear, and errors can happen. During the beta the service is free. Please keep your own copy of anything that is important to you (My account → Download my data)."
      ]],
      ["For reflection and inspiration", [
        "Astrology, tarot, numerology and the other traditions on the site are spiritual and cultural practices. They are not scientifically proven and they cannot predict the future with certainty.",
        "Nothing on Divine Trinity, including Trinorya's answers, is medical, psychological, legal or financial advice. Do not make important decisions based only on what you read here.",
        "If you are in crisis or thinking about harming yourself, contact emergency services (112 in Sweden and the EU) or someone you trust right away."
      ]],
      ["Your account", [
        "You must be at least 16 years old. Give a correct e-mail address, keep your password private and use the account only for yourself. You are responsible for what happens in your account. Tell us at once if you think someone else has accessed it."
      ]],
      ["Trinorya and AI answers", [
        "Trinorya's answers are written by artificial intelligence. They can be wrong, incomplete or unexpected, and two answers to the same question can differ.",
        "Each account gets a number of free credits per day. We may change the number, or pause Trinorya, for example to keep costs under control. Please do not enter other people's personal data without their permission."
      ]],
      ["Fair use", [
        "• Do not break the law or other people's rights through the service.",
        "• Do not try to get around limits or credits, overload, copy or attack the service.",
        "• Do not use the service or its content to train other AI systems, or to collect data automatically.",
        "We may limit or close an account that breaks these rules."
      ]],
      ["Content and rights", [
        "The card art, texts, design and name Divine Trinity belong to us or our licensors. You may use readings, cards and wallpapers you create for your own personal, non-commercial use.",
        "What you write and save is yours. You allow us to store and show it to you so that the service works."
      ]],
      ["Credits and payments", [
        "Everything is free during the beta. If we introduce paid credits or memberships, the price and terms, including your right of withdrawal under Swedish consumer law, will be shown clearly before you pay. Nothing is ever charged without your active choice."
      ]],
      ["Liability", [
        "We do our best to keep the service available and correct, but we provide it as it is, without guarantees. To the extent the law allows, we are not responsible for indirect losses or for decisions you make based on the content. Nothing in these terms limits your rights as a consumer."
      ]],
      ["Ending", [
        "You can stop using the service at any time and ask us to delete your account. We may end or change the service. If we close it for good, we will tell you in advance so you can download your data."
      ]],
      ["Changes", [
        "We may update these terms. If a change is important, we tell you before it applies. If you keep using the service after that, the new terms apply."
      ]],
      ["Law and disputes", [
        "Swedish law applies. If something goes wrong, contact us first and we will try to solve it. Consumers in Sweden can also turn to the National Board for Consumer Disputes (ARN), <a href=\"https://www.arn.se\" rel=\"noopener\" target=\"_blank\">arn.se</a>. You always keep the protection that the consumer law of your own country gives you."
      ]]
    ]
  },
  cookies: {
    title: "Cookies and local storage",
    lead: "Divine Trinity does not use advertising cookies, analytics or tracking. We only store what the site needs to work for you.",
    sections: [
      ["What we store on your device", [
        "• <b>Sign-in</b> (<i>dt.auth</i>): keeps you logged in. Only if you sign in.",
        "• <b>Preferences</b> (<i>dt.prefs</i>): language, display and motion settings.",
        "• <b>Your sky and visitor data</b> (<i>dt.home</i> and similar <i>dt.</i> entries): view choices, visitor birth date, intentions and journal entries you create without an account.",
        "• <b>Imported artwork</b> (IndexedDB <i>divine-trinity</i>): images you import yourself in Settings.",
        "• <b>Offline copy</b> (service worker cache): lets the site open faster and work offline."
      ]],
      ["Why we do not ask for consent", [
        "These items are strictly necessary to provide the service you ask for, so Swedish law (Lag om elektronisk kommunikation, ch. 9 § 28) does not require consent. If we ever add anything that is not necessary, such as analytics, we will ask you first."
      ]],
      ["Third parties", [
        "Fonts are loaded from Google Fonts, which sees your IP address. Google states that it sets no cookies for this. We plan to host the fonts ourselves later."
      ]],
      ["How to remove it", [
        "Sign out to remove the sign-in entry. You can delete all of the above in your browser settings (site data for this address). Your account data is not affected by this."
      ]]
    ]
  }
},

/* =============================== SVENSKA =============================== */
sv: {
  ui: {back:"← Hem", eyebrow:"Juridik", privacy:"Integritet", terms:"Villkor", cookies:"Cookies",
       updated:"Senast uppdaterad", beta:"Betaversion av de här texterna. De granskas av en jurist innan Divine Trinity lanseras fullt ut.",
       ownerMissing:"Divine Trinity-teamet", emailMissing:"den kontaktadress som läggs till här under betan", toc:"På den här sidan", top:"Till början"},
  privacy: {
    title: "Integritetspolicy",
    lead: "Ditt födelsehoroskop är personligt. Här förklarar vi med enkla ord vad vi samlar in, varför, vilka som hjälper oss och hur du behåller kontrollen.",
    sections: [
      ["Vem som ansvarar", [
        "Divine Trinity drivs av <b>{OWNER}</b> i Sverige. Vi är personuppgiftsansvariga för de uppgifter som beskrivs här. Kontakta oss på <b>{EMAIL}</b>."
      ]],
      ["Kort sagt", [
        "• Vi samlar bara in det tjänsten behöver: ditt konto, dina födelseuppgifter och det du själv väljer att spara.",
        "• Dina horoskop och födelsehoroskop räknas ut i din egen webbläsare.",
        "• Dina kontouppgifter lagras hos Supabase i Stockholm.",
        "• När du frågar Trinorya skickas frågan till OpenAI som skriver svaret. Dina födelseuppgifter följer bara med om du tillåter det.",
        "• Ingen reklam, ingen spårning och vi säljer aldrig uppgifter."
      ]],
      ["Vad vi samlar in", [
        "<b>Konto.</b> E-postadress, lösenord (sparas bara som en säker kontrollsumma hos vår inloggningstjänst, vi ser det aldrig), valfritt visningsnamn, profilsymbol och datum när du gick med.",
        "<b>Födelseuppgifter.</b> Födelsedatum, födelsetid och hur säker du är på den, födelseort med koordinater och tidszon. Vi använder dem för att räkna ut ditt födelsehoroskop, transiter, horoskop och dina tre personliga kort.",
        "<b>Det du sparar.</b> Läsningar, kort, affirmationer, horoskop och anteckningar som du väljer att spara i ditt konto.",
        "<b>Trinorya (AI-vägledning).</b> Din fråga, de metoder du väljer och tidigare meddelanden i samma samtal. Om <i>Använd mitt tillåtna personliga sammanhang</i> är påslaget skickas även dina födelseuppgifter med. OpenAI sparar din fråga och Trinoryas svar i en session så att du kan ställa följdfrågor. När du bekräftar en läsning sparar Supabase din fråga, Trinoryas svar, de metoder du valt och eventuella dragna kort i ditt konto. Du kan öppna läsningen igen och fortsätta samtalet. Supabase registrerar också hur många krediter som användes.",
        "<b>Besöksläge och den här enheten.</b> Utan konto sparas dina inställningar, de födelseuppgifter du anger och det du skapar bara i din webbläsare. Skapar du senare ett konto följer dina födelseuppgifter, ditt ursprungliga kort ”Vem jag är” och den eventuella motiveringen till kortvalet med.",
        "<b>Teknisk information.</b> Som på alla webbplatser behandlar servrarna som levererar sidorna och typsnitten din IP-adress och grundläggande uppgifter om webbläsaren för att kunna skicka sidan. Våra leverantörer sparar korta säkerhetsloggar."
      ]],
      ["Varför vi använder uppgifterna och med vilken rätt", [
        "• <b>För att ge dig tjänsten du bett om</b> (konto, sparande, horoskop, Trinorya): för att fullgöra vårt avtal med dig (GDPR art. 6.1 b).",
        "• <b>För att använda dina födelseuppgifter i Trinoryas svar</b>: ditt samtycke (art. 6.1 a). Du kan stänga av reglaget när du vill.",
        "• <b>Säkerhet, att förhindra missbruk och hålla AI-kostnaderna under kontroll</b>: vårt berättigade intresse (art. 6.1 f).",
        "• <b>Bokföring</b>, när betalda krediter finns: rättslig förpliktelse (art. 6.1 c).",
        "Frågor om astrologi och andlighet kan röra tro, hälsa eller relationer. Dela bara det du känner dig bekväm med. Skriver du sådant till Trinorya behandlar vi det för att ge dig läsningen och låta dig öppna den igen, med ditt uttryckliga samtycke (art. 9.2 a). Uppgifter som du delar kan finnas både i OpenAI-sessionen och i läsningen som sparas i ditt konto."
      ]],
      ["Vilka som hjälper oss", [
        "Vi säljer aldrig dina uppgifter och visar ingen reklam. De här leverantörerna behandlar uppgifter för vår räkning:",
        "• <b>Supabase</b>: inloggning, databas och serverfunktioner. Uppgifterna lagras inom EU (Stockholm).",
        "• <b>OpenAI</b>: skriver Trinoryas svar. Finns i USA. Uppgifter som skickas via deras API används inte för att träna deras modeller och kan sparas i upp till 30 dagar för att upptäcka missbruk.",
        "• <b>GitHub</b> (Microsoft): lagrar webbplatsens filer. Behandlar din IP-adress när du laddar en sida.",
        "• <b>Google Fonts</b>: levererar typsnitten. Behandlar din IP-adress när typsnitten laddas.",
        "• <b>E-postutskick</b>: kontomejl (bekräftelser, nytt lösenord) skickas via Supabase eller en särskild e-postleverantör. Vi skriver in namnet här när det ändras.",
        "Vårt interna teams verktyg har aldrig tillgång till dina samtal med Trinorya eller dina födelseuppgifter."
      ]],
      ["Överföring utanför EU", [
        "OpenAI, GitHub och Google finns i USA. Överföringen skyddas av EU–US Data Privacy Framework och/eller EU-kommissionens standardavtalsklausuler."
      ]],
      ["Hur länge vi sparar uppgifter", [
        "• Konto, födelseuppgifter och sparade saker: tills du tar bort dem eller ditt konto.",
        "• Dina sparade Trinorya-läsningar i Supabase och den dagliga krediträknaren raderas tillsammans med ditt konto.",
        "• Anonym statistik: sparas för kostnadsuppföljning och kan inte identifiera dig.",
        "• Uppgifter i din webbläsare: tills du rensar dem i webbläsarens inställningar.",
        "• Leverantörernas loggar: korta tider som varje leverantör bestämmer, oftast dagar till veckor."
      ]],
      ["Dina rättigheter", [
        "Du har rätt att få tillgång till, rätta och radera dina uppgifter, att begränsa eller invända mot behandlingen, att få ut dina uppgifter i ett flyttbart format och att när som helst ta tillbaka ett samtycke.",
        "• <b>Ladda ner dina uppgifter</b>: Mitt konto → Integritet och säkerhet → Ladda ner mina uppgifter.",
        "• <b>Rätta dina uppgifter</b>: Mitt konto → Profil eller Födelseuppgifter.",
        "• <b>Radera ditt konto</b>: under betan mejlar du <b>{EMAIL}</b>, så raderar vi allt inom 30 dagar. Radering direkt i kontot kommer snart.",
        "Du kan också klaga hos Integritetsskyddsmyndigheten (IMY), <a href=\"https://www.imy.se\" rel=\"noopener\" target=\"_blank\">imy.se</a>, eller hos myndigheten i ditt eget land."
      ]],
      ["Säkerhet", [
        "All trafik är krypterad (HTTPS). Databasen är skyddad så att bara du kan läsa dina egna uppgifter. Håll ditt lösenord hemligt och använd inte samma lösenord som på andra ställen."
      ]],
      ["Ålder", [
        "Du måste vara minst 16 år för att skapa ett konto."
      ]],
      ["Ändringar", [
        "Om vi ändrar policyn uppdaterar vi datumet högst upp. Är ändringen viktig berättar vi det på sajten eller via e-post innan den börjar gälla."
      ]]
    ]
  },
  terms: {
    title: "Användarvillkor",
    lead: "Villkoren gäller när du använder Divine Trinity, med eller utan konto. Genom att använda sajten godkänner du dem.",
    sections: [
      ["Om Divine Trinity", [
        "Divine Trinity är en tjänst för astrologi och tarot som drivs av <b>{OWNER}</b> i Sverige. Kontakt: <b>{EMAIL}</b>."
      ]],
      ["Beta", [
        "Sajten är i beta. Funktioner kan ändras, pausas eller försvinna, och fel kan uppstå. Under betan är tjänsten gratis. Spara gärna en egen kopia av det som är viktigt för dig (Mitt konto → Ladda ner mina uppgifter)."
      ]],
      ["För eftertanke och inspiration", [
        "Astrologi, tarot, numerologi och de andra traditionerna på sajten är andliga och kulturella metoder. De är inte vetenskapligt bevisade och kan inte förutsäga framtiden med säkerhet.",
        "Ingenting på Divine Trinity, inte heller Trinoryas svar, är medicinska, psykologiska, juridiska eller ekonomiska råd. Fatta inte viktiga beslut enbart utifrån det du läser här.",
        "Om du är i kris eller har tankar på att skada dig själv, ring 112, kontakta 1177 eller Mind Självmordslinjen (90101), eller prata med någon du litar på direkt."
      ]],
      ["Ditt konto", [
        "Du måste vara minst 16 år. Ange en riktig e-postadress, håll lösenordet hemligt och använd kontot bara själv. Du ansvarar för det som händer i ditt konto. Säg till direkt om du tror att någon annan har kommit åt det."
      ]],
      ["Trinorya och AI-svar", [
        "Trinoryas svar skrivs av artificiell intelligens. De kan vara fel, ofullständiga eller oväntade, och två svar på samma fråga kan skilja sig åt.",
        "Varje konto får ett antal gratiskrediter per dag. Vi kan ändra antalet eller pausa Trinorya, till exempel för att hålla kostnaderna nere. Skriv inte in andra personers personuppgifter utan deras tillåtelse."
      ]],
      ["Schysst användning", [
        "• Bryt inte mot lagen eller mot andras rättigheter genom tjänsten.",
        "• Försök inte kringgå gränser eller krediter, överbelasta, kopiera eller angripa tjänsten.",
        "• Använd inte tjänsten eller innehållet för att träna andra AI-system eller för att samla in data automatiskt.",
        "Vi kan begränsa eller stänga ett konto som bryter mot reglerna."
      ]],
      ["Innehåll och rättigheter", [
        "Kortbilderna, texterna, designen och namnet Divine Trinity tillhör oss eller våra licensgivare. Du får använda läsningar, kort och bakgrundsbilder du skapar för eget, privat och icke-kommersiellt bruk.",
        "Det du skriver och sparar är ditt. Du låter oss lagra det och visa det för dig så att tjänsten fungerar."
      ]],
      ["Krediter och betalning", [
        "Allt är gratis under betan. Om vi inför betalda krediter eller medlemskap visas pris och villkor tydligt innan du betalar, inklusive din ångerrätt enligt svensk konsumentlag. Inget dras någonsin utan att du själv aktivt väljer det."
      ]],
      ["Ansvar", [
        "Vi gör vårt bästa för att tjänsten ska fungera och vara korrekt, men vi tillhandahåller den i befintligt skick, utan garantier. I den mån lagen tillåter ansvarar vi inte för indirekta förluster eller för beslut du fattar utifrån innehållet. Ingenting i villkoren begränsar dina rättigheter som konsument."
      ]],
      ["Avslut", [
        "Du kan sluta använda tjänsten när du vill och be oss radera ditt konto. Vi kan avsluta eller ändra tjänsten. Stänger vi den för gott säger vi till i förväg så att du hinner ladda ner dina uppgifter."
      ]],
      ["Ändringar", [
        "Vi kan uppdatera villkoren. Är ändringen viktig säger vi till innan den börjar gälla. Fortsätter du använda tjänsten efter det gäller de nya villkoren."
      ]],
      ["Lag och tvister", [
        "Svensk lag gäller. Om något blir fel, kontakta oss först så försöker vi lösa det. Som konsument kan du också vända dig till Allmänna reklamationsnämnden (ARN), <a href=\"https://www.arn.se\" rel=\"noopener\" target=\"_blank\">arn.se</a>. Du behåller alltid det skydd som konsumentlagen i ditt eget land ger dig."
      ]]
    ]
  },
  cookies: {
    title: "Cookies och lokal lagring",
    lead: "Divine Trinity använder inga reklamcookies, ingen statistik och ingen spårning. Vi sparar bara det som behövs för att sajten ska fungera för dig.",
    sections: [
      ["Det här sparas på din enhet", [
        "• <b>Inloggning</b> (<i>dt.auth</i>): håller dig inloggad. Bara om du loggar in.",
        "• <b>Inställningar</b> (<i>dt.prefs</i>): språk, visning och rörelse.",
        "• <b>Din himmel och besöksuppgifter</b> (<i>dt.home</i> och liknande <i>dt.</i>-poster): vyval, födelsedatum i besöksläge, intentioner och dagboksanteckningar du skapar utan konto.",
        "• <b>Egna bilder</b> (IndexedDB <i>divine-trinity</i>): bilder du själv importerar under Inställningar.",
        "• <b>Offlinekopia</b> (service worker-cache): gör att sajten öppnas snabbare och fungerar utan uppkoppling."
      ]],
      ["Varför vi inte frågar om samtycke", [
        "Det här är nödvändigt för att ge dig tjänsten du ber om, och då kräver lagen om elektronisk kommunikation (9 kap. 28 §) inget samtycke. Om vi någon gång lägger till något som inte är nödvändigt, till exempel statistik, frågar vi dig först."
      ]],
      ["Tredje parter", [
        "Typsnitten laddas från Google Fonts, som då ser din IP-adress. Google uppger att inga cookies sätts för detta. Vi planerar att lägga typsnitten på vår egen server längre fram."
      ]],
      ["Så tar du bort det", [
        "Logga ut för att ta bort inloggningen. Allt ovan kan du radera i webbläsarens inställningar (webbplatsdata för den här adressen). Dina kontouppgifter påverkas inte av det."
      ]]
    ]
  }
}
};
