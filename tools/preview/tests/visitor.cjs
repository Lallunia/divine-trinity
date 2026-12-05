// By default this runs two real saved-agent turns and spends two synthetic preview credits.
// --identity-only checks reveal, signup and persisted identity without opening an agent session.
// Use only the loopback preview. Confirmation email is captured in local Mailpit.
const assert = require('node:assert/strict');
const {randomUUID, randomBytes} = require('node:crypto');
const {chromium} = require('playwright-core');
const origin = 'http://127.0.0.1:8794';
const inbox = 'http://127.0.0.1:55236/api/v1';
const identityOnly = process.argv.includes('--identity-only');
const chrome = {executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true};
const email = 'journey-'+randomUUID()+'@example.test';
const password = randomBytes(22).toString('hex');
const reminder = 'blue atlas '+randomBytes(2).toString('hex');
const question = 'My tarot practice is patience. My personal reminder is "'+reminder+'". In one sentence, how can Temperance help me practice that today? Please use the reminder in your answer.';
const signedIn = () => Boolean(JSON.parse(localStorage.getItem('dt.auth') || 'null')?.access_token);

async function confirmationLink(){
  for(let i=0;i<60;i++){
    const list=await (await fetch(inbox+'/messages')).json();
    const found=list.messages.find(m=>m.To.some(r=>r.Address===email));
    if(found){
      const mail=await (await fetch(inbox+'/message/'+found.ID)).json();
      const link=mail.HTML.match(/href="([^"]*verify[^"]*)"/)?.[1]?.replaceAll('&amp;','&');
      assert(link && new URL(link).origin===origin,'Expected a local confirmation link');
      return link;
    }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  throw Error('Confirmation email did not arrive in the preview inbox');
}
async function card(page){
  return {name:await page.locator('#h-cards .hc-name').first().textContent(),why:await page.locator('#h-whyBody p').first().textContent()};
}
async function balance(page,n){
  await page.waitForFunction(n=>new RegExp('(^|[^0-9])'+n+'([^0-9]|$)').test(document.querySelector('#ask-cred')?.innerText || ''),n);
}
async function chooseTarot(page){
  if(!await page.locator('#ask-sel').evaluate(e=>e.open)) await page.locator('#ask-selsum').click();
  await page.locator('#ask-modes [data-m=manual]').click();
  const buttons=page.locator('#ask-methods .ask-m');
  for(let i=0;i<await buttons.count();i++){
    const b=buttons.nth(i);
    if((await b.getAttribute('aria-pressed')==='true')!==/Tarot/i.test(await b.textContent())) await b.click();
  }
}
async function turn(page,text){
  await page.locator('#ask-q').fill(text);
  await page.locator('#ask-send').click();
  const scope=page.locator('.ask-scope').last();
  await scope.locator('[data-d=quick]').click();
  const submit=scope.getByRole('button',{name:/Confirm and ask.*1 credit\b/i});
  const result=page.waitForResponse(r=>new URL(r.url()).pathname==='/functions/v1/trinorya-journey',{timeout:125000});
  await submit.click();
  const res=await result, body=await res.json();
  assert.equal(res.status(),200,body.error);
  assert.equal(body.trace.agent_id,'agent_6b11c408952c8191b4eaa7812742fffc');
  assert(body.trace.text_deltas>0 && body.trace.turn_id);
  assert(body.answer.overview.toLowerCase().includes(reminder),'The assistant must recall the unique phrase');
  await page.locator('.ask-reading .ask-rbody').last().waitFor();
  return body;
}

(async()=>{
  let browser=await chromium.launch(chrome);
  try {
    let page=await browser.newPage({viewport:{width:1366,height:850}});
    await page.goto(origin);
    await page.locator('#h-cards .hc-btn').first().click();
    await page.locator('#gf-date').fill('1990-05-15');
    await page.locator('#gf-tmode [data-v=unknown]').click();
    await page.locator('#gf-form button[type=submit]').click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('dt.home:guest') || 'null')?.originals?.[0]?.basis?.how === 'chart_v2');
    const original=await card(page);
    const guestRecord=await page.evaluate(()=>JSON.parse(localStorage.getItem('dt.home:guest')).originals[0]);
    assert(original.why.includes(guestRecord.reason) && guestRecord.basis.evidence.length);
    await page.goto(origin+'/login.html');
    await page.locator('#tabUp').click();
    await page.locator('#email').fill(email);
    await page.locator('#pw').fill(password);
    await page.locator('#go').click();
    await page.goto(await confirmationLink());
    await page.waitForFunction(signedIn);
    await page.goto(origin);
    await page.waitForFunction(name=>document.querySelector('#h-cards .hc-name')?.textContent===name && window.DTAccount?.user, original.name);
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('dt.home:' + DTAccount.user.id) || 'null')?.originals?.length === 3);
    const stored=await page.evaluate(async () => {
      const row=await DTAuth.client.from('dt_identity_assignments').select('assignment').eq('user_id',DTAccount.user.id).single();
      if(row.error) throw Error(row.error.message);
      return row.data.assignment;
    });
    assert.deepEqual(stored[0], guestRecord);
    assert(stored.every((row,i)=>row.role===i && row.basis.evidence?.length && row.reason.length));
    assert.deepEqual(await card(page),original);
    assert.equal(await page.locator('#h-cards .hc-btn:enabled').count(),3);
    if(identityOnly){
      console.log('Guest card, exact original reason and evidence preserved after confirmed signup. Three matching records verified in the preview account database.');
      return;
    }
    await page.locator('.mainnav [data-view=ask]').click();
    await balance(page,100);
    await page.locator('.mainnav [data-view=manifest]').click();
    await page.locator('.dc-btn').click();
    await balance(page,110);
    await page.reload();
    await balance(page,110);
    await page.locator('.mainnav [data-view=ask]').click();
    await chooseTarot(page);
    const first=await turn(page,question);
    await balance(page,109);
    await browser.close();

    browser=await chromium.launch(chrome);
    page=await browser.newPage({viewport:{width:1366,height:850}});
    await page.goto(origin+'/login.html');
    await page.locator('#email').fill(email);
    await page.locator('#pw').fill(password);
    await page.locator('#go').click();
    await page.waitForFunction(signedIn);
    await page.goto(origin+'/#view/ask');
    await balance(page,109);
    let agentCalls=0;
    page.on('request',req=>{if(new URL(req.url()).pathname==='/functions/v1/trinorya-journey') agentCalls++;});
    await page.locator('#ask-hist button').filter({hasText:question}).click();
    assert((await page.locator('.ask-rbody').first().innerText()).includes(first.answer.overview));
    await balance(page,109);
    assert.equal(agentCalls,0);
    const second=await turn(page,'What exact personal reminder did I give you in my first message? Please repeat it and briefly relate it to the same card.');
    assert.equal(first.session_id,second.session_id);
    assert.notEqual(first.trace.turn_id,second.trace.turn_id);
    assert.equal(agentCalls,1);
    await balance(page,108);
    console.log(JSON.stringify({passed:true,card:original.name,balances:[100,110,109,109,108],streamedEvents:[first.trace.text_deltas,second.trace.text_deltas],sessions:1,turns:2,freeReopen:true}));
  } finally { await browser.close(); }
})().catch(err=>{console.error(err.message); process.exitCode=1;});
