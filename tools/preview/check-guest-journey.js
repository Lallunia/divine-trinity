const { chromium } = require('playwright');
// Local check of the guest journey (Home → birth details → reveal → Trinorya) with fixtures. Supabase is blocked; nothing is sent.
// Run: python3 -m http.server 8794 (repo root), then: node tools/preview/check-guest-journey.js 390 844 390
// Screenshots go to /tmp/claude-0/shots (change `out` to suit).
const BASE = 'http://127.0.0.1:8794/';
const [,, W = '390', H = '844', tag = '390'] = process.argv;
const out = n => `/tmp/claude-0/shots/${tag}-${n}.png`;
(async () => {
  const b = await chromium.launch();
  const mobile = +W < 700;
  const ctx = await b.newContext({viewport:{width:+W,height:+H}, deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile});
  await ctx.route(/supabase\.co/, r => r.abort());
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const reqs = []; p.on('request', r => { if(/supabase|openai/.test(r.url())) reqs.push(r.url()); });
  const log = (...a) => console.log(tag, ...a);
  await p.goto(BASE); await p.waitForTimeout(1800);
  await p.screenshot({path: out('01-home')});
  const go = await p.locator('#jo-go').boundingBox(); log('primary button box', JSON.stringify(go), 'visible in first screen:', go.y + go.height <= +H - (mobile ? 70 : 0));
  await p.click('#jo-go'); await p.waitForTimeout(400);
  await p.screenshot({path: out('02-form')});
  await p.click('#gf-submit'); await p.waitForTimeout(200);
  log('validation:', await p.textContent('#gf-err'), 'aria-invalid', await p.getAttribute('#gf-date','aria-invalid'));
  await p.screenshot({path: out('03-form-error')});
  // type, leave with Do this later, come back: typed value retained
  await p.fill('#gf-date', '1992-05-14'); await p.fill('#gf-nick', 'Testa');
  await p.click('#gf-later'); await p.waitForTimeout(400);
  await p.click('#jo-go'); await p.waitForTimeout(400);
  log('draft kept:', await p.inputValue('#gf-date'), await p.inputValue('#gf-nick'), 'tmode', await p.getAttribute('#gform','data-tmode'));
  await p.click('#gf-submit'); await p.waitForTimeout(1200);
  log('view after continue:', await p.evaluate(() => location.hash), 'state', await p.getAttribute('#jr','data-state'));
  await p.screenshot({path: out('04-ready')});
  await p.click('#jr-reveal'); await p.waitForTimeout(1700);
  const name = await p.textContent('#jr-name'); log('revealed:', name, 'state', await p.getAttribute('#jr','data-state'));
  await p.screenshot({path: out('05-revealed')});
  const card1 = await p.evaluate(() => JSON.parse(localStorage.getItem('dt.home:guest')).originals[0]);
  log('assigned', card1.id, card1.assignedAt, 'reason?', !!card1.reason);
  // double tap / refresh
  await p.reload(); await p.waitForTimeout(1800);
  const card2 = await p.evaluate(() => JSON.parse(localStorage.getItem('dt.home:guest')).originals[0]);
  log('after refresh', location => 0, card2.id === card1.id && card2.assignedAt === card1.assignedAt ? 'SAME card' : 'CHANGED', await p.getAttribute('#jr','data-state'), await p.textContent('#jr-name'));
  // Trinorya as guest -> sign-in requirement
  await p.click('#jr-ask'); await p.waitForTimeout(400);
  await p.screenshot({path: out('06-login-gate')});
  log('gate:', (await p.textContent('#jr-read')).slice(0, 90));
  // home returning
  await p.click('#jr-home'); await p.waitForTimeout(500);
  log('home button now:', await p.textContent('#jo-go'));
  await p.screenshot({path: out('07-home-returning')});
  // fixture answer
  await p.goto(BASE + '?fixture=answer#view/card'); await p.waitForTimeout(1800);
  await p.click('#jr-ask'); await p.waitForTimeout(300);
  log('quote:', (await p.textContent('#jr-read')).slice(0, 140));
  await p.screenshot({path: out('08-quote')});
  await p.click('#jr-read .jr-row .btn'); await p.waitForTimeout(150);
  await p.screenshot({path: out('09-loading')});
  await p.waitForTimeout(1000);
  await p.click('.jr-why summary');
  await p.evaluate(() => document.querySelector('#v-card').scrollTo(0, 0));
  await p.waitForTimeout(200);
  await p.screenshot({path: out('10-reading')});
  await p.evaluate(() => { const v = document.querySelector('#v-card'); v.scrollTo(0, v.scrollHeight); }); await p.waitForTimeout(200);
  await p.screenshot({path: out('11-reading-end')});
  await p.fill('#jr-fq', 'What should I notice this week?'); await p.click('.jr-ask .btn'); await p.waitForTimeout(300);
  await p.click('#jr-read .jr-state .jr-row .btn'); await p.waitForTimeout(1100);
  log('turns:', await p.locator('.jr-turn').count());
  await p.evaluate(() => { const v = document.querySelector('#v-card'); v.scrollTo(0, v.scrollHeight); }); await p.waitForTimeout(200);
  await p.screenshot({path: out('12-followup')});
  // refresh keeps the reading without asking again
  await p.reload(); await p.waitForTimeout(1600); log('turns after refresh:', await p.locator('.jr-turn').count());
  for (const f of ['credits','noquote','off','failed']) {
    await p.evaluate(() => sessionStorage.clear());
    await p.goto(BASE + '?fixture=' + f + '#view/card'); await p.waitForTimeout(1500);
    await p.click('#jr-ask'); await p.waitForTimeout(300);
    if (f === 'off' || f === 'failed') { await p.click('#jr-read .jr-row .btn'); await p.waitForTimeout(1000); }
    log('state', f, ':', (await p.textContent('#jr-read .jr-state')).slice(0, 120));
    await p.screenshot({path: out('13-' + f)});
  }
  log('errors:', errs.length ? errs : 'none'); log('requests:', [...new Set(reqs.map(u => u.split('?')[0]))]);
  await b.close();
})();
