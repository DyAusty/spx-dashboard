// Chromium regression: public forward bundle, five tabs, private import fallback, responsive layout.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'index.html'));
const json=fs.readFileSync(path.join(root,'data/flows.json'));
const forward=fs.readFileSync(path.join(root,'data/forward-bases.json'));const vol=fs.readFileSync(path.join(root,'data/vol-context.json'));
const dates=JSON.parse(json).rows.map(r=>r.date).sort();
const actual=JSON.parse(forward).bases;
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(index);}
 else if(p==='/data/flows.json'){res.writeHead(200,{'content-type':'application/json'});res.end(json);}
 else if(p==='/data/forward-bases.json'){res.writeHead(200,{'content-type':'application/json'});res.end(forward);}else if(p==='/data/vol-context.json'){res.writeHead(200,{'content-type':'application/json'});res.end(vol);}
 else{res.writeHead(404);res.end();}
});
async function waitText(page,selector,substring){await page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,substring]);}
async function fit(page){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'page overflow');}
test('real mobile and desktop: direct data, tabs, no fake dates, file/paste and offline fallback',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
 browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/';
 for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
  const context=await browser.newContext(opts);
  try{
   const page=await context.newPage();const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
   await page.goto(url);await waitText(page,'#base-status','reconstructed dates');
   await waitText(page,'#status','Historical JSON loaded');
   assert.equal(await page.locator('#base-date option').count(),new Set([...dates,...actual.map(x=>x.date)]).size);
   assert.equal(await page.locator('#base-date').inputValue(),actual.at(-1).date);
   assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-history').isVisible(),false);
   assert.equal(await page.locator('#expiry-chart rect').count(),actual.at(-1).expiry.buckets.filter(x=>x.modeled_rows>0).length);assert.equal(await page.locator('#expiry-manual').getAttribute('open'),null);
   assert.ok(await page.locator('#expiry-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'first chart below fold');const target=actual.at(-1).forward.target.slice(0,10);assert.equal(await page.locator('#target-date').inputValue(),target);await waitText(page,'#target-center','NET');await page.locator('#target-date').fill(new Date(Date.parse(target+'T00:00:00Z')+86400000).toISOString().slice(0,10));await waitText(page,'#target-status','not calculated');assert.equal(await page.locator('#target-center').textContent(),'N/A');await page.locator('#target-date').fill(target);await waitText(page,'#target-center','NET');await page.locator('#target-next').click();await waitText(page,'#target-status','not calculated');await page.locator('#target-prev').click();await waitText(page,'#target-center','NET');await page.locator('#base-prev').click();await waitText(page,'#target-status',actual.at(-2).date);await page.locator('#base-next').click();await waitText(page,'#target-status',actual.at(-1).date);await fit(page);
   await page.locator('#base-date').selectOption(actual[0].date);await waitText(page,'#expiry-source',actual[0].date);await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));
   await page.locator('#tab-greeks').click();await waitText(page,'#greek-caption',actual[0].date);await waitText(page,'#bench-context',actual[0].date);assert.equal(await page.locator('#bench-rows .bench-row').count(),3);await page.locator('#base-date').selectOption('2026-12-01');await waitText(page,'#bench-rows','958.87');assert.doesNotMatch(await page.locator('#bench-rows').textContent(),/× avg/);await page.locator('#bench-window').selectOption('10');await waitText(page,'#bench-context','5 earlier');await page.locator('#base-date').selectOption(actual[0].date);await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));await waitText(page,'#greek-caption',actual[0].date);assert.ok(await page.locator('#greek-chart rect').count()>0);await fit(page);
   await page.locator('#detail-forward > summary').click();await page.locator('#forward-demo').click();await waitText(page,'#forward-source','BUILT-IN SYNTHETIC');
   const example=JSON.parse(index.toString('utf8').match(/const forwardFixture=(\{[^\n]+\});/)[1]);
   const fake={...example,data_basis:'archive_proxy',visibility:'private_only'};
   const before=requests.length;
   await page.locator('#forward-file').setInputFiles({name:'forward.txt',mimeType:'text/plain',buffer:Buffer.from(JSON.stringify(fake))});
   await waitText(page,'#forward-source','LOCAL PRIVATE MODEL RESULT');
   assert.equal(requests.length,before);
   await page.locator('#forward-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...fake,contracts:['forbidden']}))});await waitText(page,'#forward-source','Local file rejected');
   await page.locator('#forward-paste').fill(JSON.stringify(fake));await page.locator('#forward-load-paste').click();await waitText(page,'#forward-source','validated pasted JSON');
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   const pending=dates.find(d=>!actual.some(b=>b.date===d));if(pending){await page.locator('#base-date').selectOption(pending);await waitText(page,'#greek-caption','No calculated scenario');assert.equal(await page.locator('#greek-chart rect').count(),0);}
   await page.locator('#tab-flow').click();if(pending)await waitText(page,'#expiry-source','No reconstructed');
   await page.locator('#base-date').selectOption(actual[0].date);await waitText(page,'#expiry-source',actual[0].date);await page.locator('#target-date').fill('2026-12-01');await waitText(page,'#target-status','2026-11-23 17:00 → 2026-12-01 09:30 NY');await fit(page);await page.locator('#base-date').selectOption('2026-11-25');await page.locator('#target-date').fill('2026-11-27');await waitText(page,'#target-status','2026-11-25 17:00 → 2026-11-27 13:15 NY');await fit(page);await page.locator('#base-date').selectOption(actual[0].date);await page.locator('#target-date').fill('2026-12-01');
   await page.locator('#expiry-manual > summary').click();
   // Only already approved public aggregate data; emulate private local envelope.
   const expiry={...actual[0].expiry,visibility:'private_only'};
   const beforeExpiry=requests.length;
   await page.locator('#expiry-file').setInputFiles({name:'expiry.txt',mimeType:'text/plain',buffer:Buffer.from(JSON.stringify(expiry))});
   await waitText(page,'#expiry-source','LOCAL PRIVATE EXPIRY SCHEDULE');assert.equal(requests.length,beforeExpiry);await fit(page);
   await page.locator('#tab-vix').click();await waitText(page,'#vol-source','Yahoo derived');await waitText(page,'#vol-charts','Index term curve');await waitText(page,'#vol-result','VIX describes index volatility; it does not price this option.');await fit(page);await page.locator('#vol-mode').selectOption('mixed');await waitText(page,'#vol-result','Index: Upward · VX: Backwardation');await fit(page);
   await page.locator('#tab-decision').click();await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));await waitText(page,'#decision-ladder-amount','NET');await waitText(page,'#decision-ladder-status','Direction uncertain');assert.equal(await page.locator('#decision-ladder-action').textContent(),'NO TRADE');await waitText(page,'#decision-ladder-reason','Direction unresolved. Verify dealer-side evidence');assert.equal(await page.locator('#detail-research').getAttribute('open'),null);assert.ok(await page.locator('#decision-ladder-action').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),'decision action below first screen');await fit(page);await page.locator('#target-next').click();await waitText(page,'#decision-ladder-amount','N/A');await waitText(page,'#decision-ladder-reason','No calculated target. Wait for the matching aggregate.');assert.equal(await page.locator('#decision-ladder-coverage').textContent(),'');await page.locator('#target-prev').click();await waitText(page,'#decision-ladder-amount','NET');await waitText(page,'#decision-ladder-reason','Direction unresolved. Verify dealer-side evidence');assert.equal(await page.locator('#support-illustration svg').count(),0);await page.locator('#support-illustration-toggle').click();await waitText(page,'#support-illustration','SYNTHETIC ILLUSTRATION ONLY');assert.equal(await page.locator('#support-illustration svg').count(),2);assert.equal(await page.locator('#support-illustration .teaching-action').count(),2);const boxes=await page.locator('#support-illustration .teaching-card').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,bottom:r.bottom,width:r.width}}));if((await page.viewportSize()).width<=540){assert.ok(boxes[1].y>=boxes[0].bottom,'mobile illustrations must stack');assert.ok(boxes.every(b=>b.width>0&&b.x+b.width<=390),'mobile diagram overflow');}await fit(page);await page.locator('#target-next').click();assert.equal(await page.locator('#support-illustration svg').count(),0);assert.equal(await page.locator('#support-illustration-toggle').getAttribute('aria-expanded'),'false');await page.locator('#target-prev').click();await page.locator('#support-illustration-toggle').click();await page.locator('#base-next').click();assert.equal(await page.locator('#support-illustration svg').count(),0);await page.locator('#base-prev').click();await page.locator('#detail-research > summary').click();await page.locator('#decision-mode').selectOption('aligned');await waitText(page,'#decision-result','NO TRADE');await page.locator('#zone-mode').selectOption('above');await waitText(page,'#zone-result','NO TRADE');await page.locator('#wall-mode').selectOption('synthetic');await waitText(page,'#wall-source','SYNTHETIC EXAMPLE');const decisionBefore=await page.locator('#decision-ladder-amount').textContent();await page.locator('#payoff-range-choice').click();await waitText(page,'#payoff-metrics','710');await waitText(page,'#payoff-cost','Includes 10 estimated costs per strategy unit; break-even and P/L are net of those costs.');assert.ok(await page.locator('#payoff-cost').isVisible());await waitText(page,'#payoff-teaching-gate','rich relative IV');assert.equal(await page.locator('#payoff-range-choice').getAttribute('aria-pressed'),'true');await page.locator('#payoff-expansion-choice').click();await waitText(page,'#payoff-teaching-gate','both premiums and costs');assert.equal(await page.locator('#payoff-mode').inputValue(),'long_straddle');assert.equal(await page.locator('#payoff-chart').count(),1);assert.equal(await page.locator('#decision-ladder-amount').textContent(),decisionBefore);assert.match(await page.locator('#payoff-teaching-gate').textContent(),/SYNTHETIC · NO TRADE/);await fit(page);
   await page.locator('#tab-history').click();await page.locator('#scenario').selectOption({label:'2026-12-01'});await waitText(page,'#overview-context','5 earlier');assert.equal(await page.locator('#base-date').inputValue(),'2026-12-01');assert.equal(await page.locator('#detail-evaluation').getAttribute('open'),null);await page.locator('#target-date').fill('2026-12-02');await page.locator('#detail-evaluation > summary').click();await waitText(page,'#evaluation-window','2026-12-01 17:00 → 2026-12-02 16:15 NY');await waitText(page,'#evaluation-status','No independently timestamped SPX outcome');await fit(page);await page.locator('#target-next').click();await waitText(page,'#evaluation-status','No calculated scenario');await waitText(page,'#evaluation-window','2026-12-01 → 2026-12-03');await page.locator('#target-prev').click();await waitText(page,'#evaluation-status','No independently timestamped SPX outcome');assert.equal(await page.locator('#decision-ladder-action').textContent(),'NO TRADE');await fit(page);await page.locator('#tab-vix').click();await page.locator('#vol-mode').selectOption('historical');await waitText(page,'#vol-source','2026-12-01');await fit(page);
   assert.deepEqual(errors,[]);
   let releaseEmpty;const delayedEmpty=new Promise(resolve=>{releaseEmpty=resolve;});
   await page.route('**/data/forward-bases.json',async r=>{await delayedEmpty;await r.fulfill({contentType:'application/json',body:JSON.stringify({...JSON.parse(forward),bases:[]})});});
   await page.reload();await waitText(page,'#base-status','Loading GitHub forward data');
   assert.equal(await page.locator('#base-date').isDisabled(),true);assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
   releaseEmpty();await waitText(page,'#base-status','No reconstructed dates in this aggregate');assert.equal(await page.locator('#expiry-chart rect').count(),0);
   await page.locator('#base-prev').click();await waitText(page,'#base-status','No reconstructed dates in this aggregate');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
   await page.unroute('**/data/forward-bases.json');await page.reload();await waitText(page,'#base-status','reconstructed dates');
   await page.route('**/data/flows.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.route('**/data/forward-bases.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#base-status','Forward data unavailable');await waitText(page,'#status','HTTP 503');assert.equal(await page.locator('#expiry-chart rect').count(),0);await page.locator('#base-prev').click();await waitText(page,'#base-status','Forward data unavailable');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});
