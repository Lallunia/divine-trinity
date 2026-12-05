// Run against the local journey preview. A synthetic signup uses its isolated Auth and Mailpit.
const assert = require("node:assert/strict");
const {randomUUID, randomBytes} = require("node:crypto");
const {chromium} = require("playwright-core");
const origin = "http://127.0.0.1:8794";
const inbox = "http://127.0.0.1:55236/api/v1";
const email = "matching-" + randomUUID() + "@example.test";
const password = randomBytes(22).toString("hex");
async function confirmLink(){
  for(let i=0;i<60;i++){
    const list = await (await fetch(inbox + "/messages")).json();
    const found = list.messages.find(m => m.To.some(r => r.Address === email));
    if(found){
      const mail = await (await fetch(inbox + "/message/" + found.ID)).json();
      const link = mail.HTML.match(/href="([^"]*verify[^"]*)"/)?.[1]?.replaceAll("&amp;", "&");
      assert(link && new URL(link).origin === origin);
      return link;
    }
    await new Promise(resolve => setTimeout(resolve,250));
  }
  throw Error("Confirmation email did not arrive at the local preview inbox");
}
async function check(){
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:true});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"});
    const errors = [], agentRequests = [];
    page.on("pageerror",error => errors.push(error.message));
    page.on("request",r => { if(new URL(r.url()).pathname === "/functions/v1/trinorya-journey") agentRequests.push(r.url()); });
    await page.goto(origin);
    await page.locator("#h-cards .hc-btn").first().click();
    await page.locator("#gf-date").fill("1990-06-08");
    await page.locator("#gf-goal").selectOption("learning");
    await page.getByRole("button",{name:"Reveal my card"}).click();
    await page.locator("#gform").waitFor({state:"hidden"});
    const guest = await page.evaluate(() => JSON.parse(localStorage.getItem("dt.home:guest")));
    const original = guest.originals[0];
    assert.equal(original.method, "preview-whole-sign-v2");
    assert.equal(original.basis.precision, "limited");
    assert.equal(original.basis.goalUsed, false);
    assert.ok(original.basis.evidence.length);
    assert.equal(guest.guest.personal_goal,"learning");
    await page.locator("#h-why summary").first().click();
    const body = page.locator("#h-whyBody");
    await body.getByText("Compare cards using my birth chart",{exact:true}).click();
    const select = body.getByLabel("Explore a card");
    await select.waitFor();
    assert.equal(await select.locator("option").count(),78);
    await select.selectOption("MA14");
    await body.locator(".match-result").filter({hasText:"Temperance"}).waitFor();
    await body.getByText("How does this card feel to me?",{exact:true}).click();
    const words = "I learn by drawing with my sister.";
    await body.locator("textarea").fill(words);
    await body.getByRole("button",{name:"Save my reflection"}).click();
    const savedReflection = body.locator(".reflection-response");
    assert((await savedReflection.innerText()).includes(words));
    const deck = require("../../../deck/web-deck.json").cards;
    const meanings = require("../../../deck/meanings.json");
    const deckQuestion = meanings.find(row => row.name === deck.find(card => card.id === original.id).title).question;
    assert.equal(await savedReflection.locator("p").last().innerText(),deckQuestion);
    await page.goto(origin + "/login.html");
    await page.locator("#tabUp").click(); await page.locator("#email").fill(email); await page.locator("#pw").fill(password);
    await page.locator("#go").click(); await page.goto(await confirmLink());
    await page.waitForFunction(()=>Boolean(JSON.parse(localStorage.getItem("dt.auth") || "null")?.access_token));
    await page.goto(origin);
    await page.waitForFunction(()=>DTIdentity.validTrio(window.DTApp?.H.originals) && !localStorage.getItem("dt.home:guest"));
    const member = await page.evaluate(() => ({
      cards:DTApp.H.originals, notes:DTApp.H.identityNotes, birth:DTAccount.profile.birth,
      sharedGuest:DTAccount.user.user_metadata.guest_birth
    }));
    assert.deepEqual(member.cards[0],original);
    assert(member.cards[1].basis.evidence.length && member.cards[2].basis.evidence.length);
    assert.equal(member.notes[original.id],words);
    assert(!JSON.stringify(member.birth).includes(words) && !JSON.stringify(member.sharedGuest).includes(words));
    assert.equal(member.birth.personal_goal,"learning");
    await page.goto(origin + "/#view/universe/pProfile");
    await page.getByRole("button",{name:"Edit birth details"}).click();
    await page.locator("#account-personal-goal").selectOption("connection");
    await page.locator("#v-account").getByRole("button",{name:"Save",exact:true}).click();
    await page.waitForFunction(()=>DTAccount.profile.birth.personal_goal === "connection");
    assert.deepEqual(await page.evaluate(()=>DTApp.H.originals),member.cards);
    // A visitor returning from the Sun-sign matcher keeps their exact reveal, including its original date and reason.
    const legacy = {version:1, explanationVersion:2, edition:"celestial-genesis", method:"preview-natal-correspondence-v1",
      id:"MA06", role:0, basis:{how:"sign", k:"sun", s:2}, language:"en",
      reason:"My recorded Who I am match was The Lovers because my Sun was in Gemini.", assignedAt:"2026-12-01T10:00:00Z"};
    const old = await browser.newContext({viewport:{width:1366,height:850}});
    await old.addInitScript(record => {
      if(localStorage.getItem("dt.home:guest")) return;
      localStorage.setItem("dt.home:guest", JSON.stringify({persona:"visitor",guestRevealed:true, originals:[record],
        trio:[record.id,"MA01","MA03"], guest:{date:"1990-06-08",tmode:"unknown",time:null}}));
    }, legacy);
    const archived = await old.newPage();
    await archived.goto(origin);
    await archived.locator("#h-why summary").first().click();
    assert.equal(await archived.locator("#h-whyBody p").first().textContent(),legacy.reason);
    await archived.locator("#h-whyBody").getByText("Compare cards using my birth chart",{exact:true}).click();
    await archived.locator("#h-whyBody").getByLabel("Explore a card").selectOption("MA14");
    await archived.locator("#h-whyBody .match-result").filter({hasText:"Temperance"}).waitFor();
    assert.deepEqual(await archived.evaluate(()=>DTApp.H.originals[0]),legacy);
    await old.close();
    assert.deepEqual(errors,[]); assert.deepEqual(agentRequests,[]);
    console.log("Guest preview matched a real birth date, compared Temperance against the chart, kept a private card-specific reflection, and preserved the original across confirmed signup and profile edits.");
  } finally { await browser.close(); }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
