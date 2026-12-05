// Run with the isolated preview, Mailpit and Playwright's chromium API. Uses synthetic accounts only.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { chromium } = require("playwright-core");
const origin = "http://127.0.0.1:8794";
const mailpit = "http://127.0.0.1:55236/api/v1";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitWallet(page,n){
  await page.waitForFunction(n => document.querySelector("#ask-cred")?.textContent === n+" credits",n);
}
async function signUp(page){
  const email = "wallet-"+crypto.randomUUID()+"@example.test";
  await page.goto(origin+"/login.html");
  await page.locator("#tabUp").click();
  await page.locator("#name").fill("Preview wallet visitor");
  await page.locator("#email").fill(email);
  await page.locator("#pw").fill(crypto.randomBytes(20).toString("hex"));
  await page.locator("#go").click();
  let emailEntry;
  for(let i=0;i<50 && !emailEntry;i++){
    const box = await (await fetch(mailpit+"/messages")).json();
    emailEntry = box.messages.find(m => m.To.some(to => to.Address===email));
    if(!emailEntry) await pause(250);
  }
  assert(emailEntry,"Local signup confirmation was not delivered");
  const emailBody = await (await fetch(mailpit+"/message/"+emailEntry.ID)).json();
  const link = emailBody.HTML.match(/href="([^"]*verify[^"]*)"/)?.[1]?.replaceAll("&amp;","&");
  assert(link && new URL(link).origin === origin,"Expected a local confirmation link");
  await page.goto(link);
  await page.waitForFunction(() => window.DTAuth?.session().then(s=>!!s?.user));
}
async function check(){
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:true});
  try {
    const first = await browser.newContext();
    const a = await first.newPage();
    await signUp(a);
    await a.goto(origin+"/#view/ask");
    await waitWallet(a,100);
    const second = await browser.newContext({storageState:await first.storageState()});
    const b = await second.newPage();
    // Enter the page before its first confirmed wallet response.
    let release;
    const hold = new Promise(resolve=>{ release=resolve; });
    await b.route("**/rpc/dt_journey_wallet",async route=>{ await hold; await route.continue(); });
    await b.goto(origin+"/#view/manifest");
    const button = b.locator(".dc-btn");
    await button.waitFor();
    assert(await button.isDisabled(),"An unconfirmed wallet should not offer a member reveal");
    release();
    await b.waitForFunction(()=>document.querySelector(".dc-btn")?.disabled===false);
    await a.locator(".mainnav [data-view=manifest]").click();
    await Promise.all([a.locator(".dc-btn").click(),button.click()]);
    await Promise.all([waitWallet(a,110),waitWallet(b,110)]);
    const cards = await Promise.all([a,b].map(p=>p.locator(".dc-name").textContent()));
    assert.equal(cards[0],cards[1],"Both devices should reveal the same server-selected card");
    await b.reload();
    await waitWallet(b,110);
    assert.equal(await b.locator(".dc-name").textContent(),cards[0]);
    await b.evaluate(()=>window.DTAuth.signOut());
    await b.waitForFunction(()=>document.querySelector("#ask-cred")?.textContent?.includes("Sign in"));
    assert.equal(await b.locator(".dc-claim").count(),0,"Guest view should clear the member claim");
    assert.equal(await b.locator(".dc-name").count(),0,"Guest view should clear the member artwork");
    console.log("PASS. Member 100, delayed wallet enables reveal, two browsers reveal one card and receive 110, reload retains both, sign-out clears the account claim.");
  } finally { await browser.close(); }
}
check().catch(err=>{ console.error(err.message); process.exitCode=1; });
