// Source checksum is for the original Site/Existing_Site/index.html card IDs and their EN/TH pairs.
// Run against the local journey preview with the same playwright-core setup as visitor.cjs.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { chromium } = require("playwright-core");

const origin = "http://127.0.0.1:8794";
const source = fs.readFileSync(path.resolve(__dirname, "../../../index.html"), "utf8");
const literal = source.split("const CARDS = [")[1].split("\n];")[0];
const records = vm.runInNewContext("[" + literal + "]").map(({id, aff}) => ({id, aff}));
const digest = crypto.createHash("sha256").update(JSON.stringify(records)).digest("hex");
assert.equal(digest, "f5eb2ca933e1c734b41eb44904dc07010a9dd552d2843d4a8e6a3ca2fbc7dfbb");

async function guest(browser, id){
  const ctx = await browser.newContext({viewport:{width:1280, height:850}, reducedMotion:"reduce"});
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], {origin});
  await ctx.addInitScript(id => {
    if(localStorage.getItem("dt.home:guest")) return;
    const original = {version:1, edition:"celestial-genesis", role:0, id, language:"en",
      reason:"Original guest assignment for a saved-record regression check.", assignedAt:"2026-12-01T10:00:00Z"};
    localStorage.setItem("dt.home:guest", JSON.stringify({persona:"visitor", guestRevealed:true,
      trio:[id, "MA04", "MA07"], originals:[original]}));
  }, id);
  const page = await ctx.newPage();
  await page.goto(origin);
  await page.locator("#h-affCopy:enabled").waitFor();
  return {ctx,page};
}
async function checkBank(page, bank, languageIndex){
  const found = new Set();
  for(let i=0; i<16; i++){
    found.add(await page.locator("#h-affText").textContent());
    await page.locator("#h-affNext").click();
  }
  assert.deepEqual(found, new Set(bank.aff.map(pair => pair[languageIndex])));
}
async function verify(browser){
  for(const [i,id] of ["MA14", "MA01", "MA03"].entries()){
    const {ctx,page} = await guest(browser, id);
    try {
      const shown = page.locator("#h-affText");
      await checkBank(page, records[i], 0);
      assert.equal(await shown.getAttribute("lang"), "en");
      await page.locator("#langBtn").click(); // Thai
      await checkBank(page, records[i], 1);
      const thai = await shown.textContent();
      assert.equal(await shown.getAttribute("lang"), "th");
      await page.locator("#h-affSave").click();
      await page.locator("#langBtn").click(); // Simplified Chinese
      const en = await shown.textContent();
      assert(records[i].aff.some(pair => pair[0] === en && pair[1] === thai));
      assert.equal(await shown.getAttribute("lang"), "en");
      assert((await page.locator("#h-affMeta").innerText()).includes("英文原文"));
      await page.locator("#h-affCopy").click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), en);
      await page.locator("#h-affSave").click();
      await page.locator("#langBtn").click(); // Traditional Chinese
      assert.equal(await shown.textContent(), en);
      assert((await page.locator("#h-affMeta").innerText()).includes("英文原文"));
      await page.locator(".mainnav [data-view=universe]").click();
      assert.equal(await page.locator(".uni-aff").textContent(), en);
      assert.equal(await page.locator(".uni-aff").getAttribute("lang"), "en");
      assert((await page.locator(".uni-aff").locator("..").innerText()).includes("英文原文"));
      await page.locator("#langBtn").click(); // English
      await page.getByRole("button", {name:"My Favorites"}).click();
      assert.equal(await page.locator(".uni-item.aff span[lang=th]").textContent(), thai);
      assert.equal(await page.locator(".uni-item.aff span[lang=en]").textContent(), en);
    } finally { await ctx.close(); }
  }
  const {ctx,page} = await guest(browser, "SW10");
  try {
    assert.match(await page.locator("#h-affbox > .h-eyebrow").innerText(), /reflection/i);
    assert(await page.locator("#h-affNext").isDisabled());
    await page.locator("#langBtn").click(); // Thai
    await page.waitForFunction(() => document.querySelector("#h-affText").lang === "th");
    const reflection = await page.locator("#h-affText").textContent();
    await page.locator("#h-affSave").click();
    await page.locator("#h-affCopy").click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), reflection);
    await page.locator(".mainnav [data-view=universe]").click();
    assert.equal(await page.locator(".uni-aff").textContent(), reflection);
    assert.equal(await page.locator(".uni-aff").getAttribute("lang"), "th");
    assert.match(await page.locator(".uni-aff").locator("xpath=ancestor::details/summary").innerText(), /คำถามชวนคิด/);
  } finally { await ctx.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless:true});
  try { await verify(browser); console.log("48 original EN/TH pairs, language fallback, copy, exact saved text and reflection labels passed."); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
