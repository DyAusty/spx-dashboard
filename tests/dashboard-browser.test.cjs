// Chromium regression: public forward bundle, six tabs, private import fallback, responsive layout.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
async function openAnalysis(page,mode){if(await page.locator('#tab-greeks').getAttribute('aria-pressed')!=='true')await page.locator('#tab-greeks').click();await page.locator('#analysis-mode').selectOption(mode);}
const index=fs.readFileSync(path.join(root,'index.html'));
const json=fs.readFileSync(path.join(root,'data/flows.json'));
const forward=fs.readFileSync(path.join(root,'data/forward-bases.json'));const vol=fs.readFileSync(path.join(root,'data/vol-context.json'));
const detail=fs.readFileSync(path.join(root,'data/forward-detail.json'));
const dates=JSON.parse(json).rows.map(r=>r.date).sort();
const actual=JSON.parse(forward).bases;
const strikeIndex=JSON.parse(fs.readFileSync(path.join(root,'data/strike-index.json')));
const manifestPaths=new Set(['/data/strike-index.json',...strikeIndex.bases.flatMap(b=>['/'+b.file,...b.intervals.filter(e=>e.availability==='available').map(e=>'/'+e.file)])]);
const latestStrike=strikeIndex.bases.find(b=>b.date==='2026-12-24');
const money=x=>(x<0?'−':x>0?'+':'')+(Math.abs(x)/1e6).toLocaleString('en-US',{maximumFractionDigits:2});
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(index);}
 else if(p==='/data/daily.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/daily.json')));}
 else if(p==='/data/strategy-results.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/strategy-results.json')));}
 else if(p==='/data/flows.json'){res.writeHead(200,{'content-type':'application/json'});res.end(json);}
 else if(manifestPaths.has(p)&&fs.existsSync(path.join(root,p.slice(1)))){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,p.slice(1))));}
 else if(p==='/data/expiry-gross.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/expiry-gross.json')));}
 else if(p==='/data/gamma-surface.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/gamma-surface.json')));}
 else if(p==='/data/charm-surface.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/charm-surface.json')));}
 else if(p==='/data/vanna-surface.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/vanna-surface.json')));}
 else if(p==='/data/gamma-flip.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/gamma-flip.json')));}
 else if(p==='/data/gex-calendar.json'){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,'data/gex-calendar.json')));}
 else if(p==='/data/forward-detail.json'){res.writeHead(200,{'content-type':'application/json'});res.end(detail);}
 else if(p==='/data/forward-bases.json'){res.writeHead(200,{'content-type':'application/json'});res.end(forward);}else if(p==='/data/vol-context.json'){res.writeHead(200,{'content-type':'application/json'});res.end(vol);}
 else{res.writeHead(404);res.end();}
});
// Fabricated prices/counts for contract testing only; no provider data.
function syntheticReplay(){
 const crypto=require('node:crypto'),d=['2026-12-22','2026-12-23','2026-12-24'],prev=['2026-12-21','2026-12-22','2026-12-23'],hash='a'.repeat(64),at=(d,t)=>Date.parse(d+'T'+t+':00-05:00');
 const sessions=d.map((date,i)=>{
  const a=at(date,'09:30'),z=at(date,i===2?'13:00':'16:00'),rows=[[a-60000,400,410,394,404,17],[a,404,416,400,412,29],[a+120000,412,424,408,420,70]],cash=new Set(rows.filter(r=>r[0]>=a).map(r=>r[0])),missing=[];for(let t=a;t<z;t+=60000)if(!cash.has(t))missing.push(t);
  const target=z+900000;
  return {date,window_start_ms:at(prev[i],'18:00'),cash_open_ms:a,cash_close_ms:z,option_target_ms:target,observed_first_start_ms:rows[0][0],observed_last_start_ms:rows.at(-1)[0],bar_count:3,preopen_observed_count:1,cash_expected_count:(z-a)/60000,cash_observed_count:2,missing_cash_start_ms:missing,zero_volume_count:0,bars_sha256:crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex'),bars:rows,yahoo_cash_compare:{matched_minutes:0,exact_close:0,within_tick_close:0,max_close_abs_diff_points:null,scope:'reference comparison only; never splice or use Yahoo as named contract'},prior_context:{prior_base_date:prev[i],as_of_ms:at(prev[i],'17:00'),target_ms:target,known_at_ms:null,status:'reconstructed_prior_eod_not_verified_known_at',modeled_rows:1,supplied_rows:2,conditional_hedge_usd:{center_usd:2,gross_known_buy_usd:3,gross_known_sell_usd:1,low_usd:-3,high_usd:7,unknown_radius_usd:5},scope:'fixed spot/IV inferred standard SPX ledger only; unknown-side range is not confidence; SPXW/initial inventory missing'},actual_known_context:null};
 });
 return {schema_version:1,kind:'es_private_market_replay',visibility:'private_local_import',source_kind:'fixed_contract_ibkr_trade_bars',instrument:'ES',contract_month:'202703',timezone:'America/New_York',bar_step_ms:60000,price_tick_points:.25,bar_columns:['start_ms_utc','open_ticks','high_ticks','low_ticks','close_ticks','volume_contracts'],source:{ibkr_csv_sha256:hash,ibkr_manifest_sha256:hash,yahoo_reference_sha256:hash,forward_base_sha256:hash,forward_detail_sha256:hash,original_rows:9,delay_at_retrieval_seconds:600,historical_first_available_at_verified:false},scope:'historical trade-price research bars; simulated completed-bar clock; actual first-known, executable quote and fill unverified',directional_action:'NO TRADE',sessions};
}

const simpleSynthetic={mode:'synthetic',as_of:'2026-12-28T15:00:00Z',groups:[
 {horizon:'next_session',status:'eligible',candidates:[
 {id:'near-call',action:'BUY CALL',target:'2026-12-29T21:00:00Z',expiry:'2026-12-31T21:00:00Z',planned_exit:'2026-12-29T20:45:00Z'},
 {id:'near-spread',action:'DEBIT SPREAD',target:'2026-12-29T21:00:00Z',expiry:'2027-01-04T21:00:00Z',planned_exit:'2026-12-29T20:40:00Z'}]},
 {horizon:'swing_2_4w',status:'eligible',candidates:[{id:'swing-put',action:'BUY PUT',target:'2027-01-19T21:00:00Z',expiry:'2027-01-22T21:00:00Z',planned_exit:'2027-01-19T20:45:00Z'}]},
 {horizon:'swing_4_8w',status:'unavailable',reason:'Trūksta patvirtintos imties.'},
 {horizon:'custom',status:'wait',reason:'Laukiama patvirtinimo.'},
 {horizon:'intraday',status:'no_trade',reason:'Nėra tinkamo sandorio.'}
]};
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
   await page.goto(url);await waitText(page,'#base-status','reconstructed dates');await waitText(page,'#base-status','source update N/A');await waitText(page,'#target-range','supplied rows modeled');assert.match(await page.locator('#target-range').textContent(),/SPX only/);assert.match(await page.locator('#base-status').textContent(),/latest verified base/);
   await waitText(page,'#status','Historical JSON loaded');
   await waitText(page,'#daily-state','GitHub');
   const dailyTables=JSON.parse(fs.readFileSync(path.join(root,'data/daily.json')));
   assert.equal(await page.locator('#base-date option').count(),new Set([...dates,...actual.map(x=>x.date),...Object.values(dailyTables.series).flatMap(a=>a.map(r=>r[0]))]).size);
   assert.equal(await page.locator('#base-date').inputValue(),actual.at(-1).date);
   assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-history').isVisible(),false);
   const simpleBase=await page.locator('#base-date').inputValue(),simpleTarget=await page.locator('#target-date').inputValue();
   await page.locator('#tab-simple').click();await waitText(page,'#simple-action','Nepakanka duomenų');
   assert.equal(await page.locator('#panel-flow').isVisible(),false);assert.equal(await page.locator('#panel-simple').isVisible(),true);
   assert.ok(await page.locator('#simple-action').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Simple action below fold');
   await waitText(page,'#simple-time','Nėra patvirtinto laiko');await waitText(page,'#simple-next','Patikrinti SPY');
   assert.doesNotMatch(await page.locator('#panel-simple').textContent(),/BUY CALL|BUY PUT|\d+\s*%/);await fit(page);
   assert.equal(await page.locator('#simple-groups').isVisible(),false);
   await page.locator('#risk-lab summary').click();
   await page.fill('#risk-budget','500');await page.fill('#risk-price','2,49');await page.fill('#risk-fee','1');
   await waitText(page,'#risk-estimate','2 kontr. · vienam 250.00 USD · iš viso 500.00 USD');
   await page.fill('#risk-budget','249.99');await waitText(page,'#risk-estimate','0 kontr.');
   await page.fill('#risk-price','-1');await waitText(page,'#risk-estimate','Įrašyk');
   await page.locator('#risk-lab summary').click();
   assert.equal(await page.locator('#simple-groups .simple-group').count(),5);
   assert.equal(await page.locator('#simple-groups .simple-count').allTextContents().then(xs=>xs.filter(x=>x==='N/A · 0 rodomų').length),5);
   await page.evaluate(f=>renderSimpleGroups(f),simpleSynthetic);
   await waitText(page,'#simple-groups .simple-demo-label','DEMONSTRACIJA');
   const near=page.locator('#simple-groups [data-horizon="next_session"]');
   await near.locator(':scope > summary').click();await waitText(page, '[data-horizon="next_session"] .simple-count','2 pavyzdžiai');
   assert.equal(await near.locator('.simple-candidate').count(),2);
   await near.locator('.simple-candidate').first().locator('summary').click();
   await waitText(page,'[data-horizon="next_session"] .simple-candidate:first-of-type','2026-12-31T21:00:00Z');
   assert.match(await near.locator('.simple-candidate').first().innerText(),/2026-12-29T20:45:00Z/);
   await page.locator('[data-horizon="swing_2_4w"] > summary').click();
   await waitText(page,'[data-horizon="swing_2_4w"] .simple-candidate','BUY PUT');
   await page.locator('[data-horizon="swing_4_8w"] > summary').click();
   await waitText(page,'[data-horizon="swing_4_8w"] .simple-group-content','Trūksta patvirtintos imties.');
   await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),simpleBase);assert.equal(await page.locator('#target-date').inputValue(),simpleTarget);
   assert.equal(requests.filter(u=>u.includes('simple')||u.includes('decision')).length,0);
   await page.evaluate(()=>renderSimpleGroups());await waitText(page,'#simple-groups','N/A · 0 rodomų');
   await page.locator('#base-date').selectOption('2026-12-24');await page.locator('#target-date').fill('2027-01-03');
   await page.locator('.simple-import > summary').click();await page.locator('#simple-file').setInputFiles(path.join(__dirname,'fixtures/simple-collection-synthetic.json'));
   await waitText(page,'#simple-mode','Privatus tyrimas');await waitText(page,'#simple-time','2026-12-24 11:00 NY');
   await page.locator('#simple-groups [data-horizon="next_session"] > summary').click();await waitText(page,'[data-horizon="next_session"] .simple-count','0 patvirtintų · 2 tyr.');
   assert.equal(await page.locator('[data-horizon="next_session"] .simple-candidate').count(),2);await page.locator('[data-horizon="next_session"] .simple-candidate').first().locator('summary').click();await waitText(page,'[data-horizon="next_session"] .simple-candidate:first-of-type','2027-01-22T21:00:00+00:00');
   const detailNear=page.locator('[data-horizon="next_session"] .simple-candidate');
   const selectedPlan=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/simple-collection-synthetic.json'),'utf8')).groups[1].targets[0].research_records[0];
   await detailNear.first().locator('[data-simple-plan]').click();
   await waitText(page,'#simple-detail-match','nėra atitinkančio');assert.equal(await page.locator('#panel-decision').isVisible(),true);
   for(const v of [selectedPlan.decision_id,selectedPlan.candidate_id,selectedPlan.as_of,selectedPlan.target,selectedPlan.expiry,selectedPlan.planned_exit,selectedPlan.valid_until,'SPY'])assert.ok((await page.locator('#simple-detail-record').textContent()).includes(v),v);
   assert.equal(await page.locator('#target-date').inputValue(),'2027-01-03');await fit(page);
   await page.locator('#simple-detail-back').click();assert.equal(await detailNear.first().getAttribute('open'),'');assert.equal(await page.locator('[data-horizon="next_session"]').getAttribute('open'),'');
   assert.equal(await detailNear.nth(1).getAttribute('open'),null);
   await detailNear.nth(1).locator('summary').click();await detailNear.nth(1).locator('[data-simple-plan]').click();
   await page.locator('#target-date').fill('2027-01-04');assert.equal(await page.locator('#simple-detail-context').isVisible(),false);
   await page.locator('#tab-simple').click();assert.equal(await detailNear.first().getAttribute('open'),null);
   await page.locator('#target-date').fill('2027-01-03');
   await page.locator('[data-horizon="swing_2_4w"] > summary').click();await waitText(page,'[data-horizon="swing_2_4w"] .simple-candidate','Hipotezė žemyn');
   assert.match(await page.locator('[data-horizon="custom"]').textContent(),/custom-study/);
   await page.locator('#target-date').fill('2027-01-04');await waitText(page,'[data-horizon="custom"]','Pasirinktai datai nėra');assert.match(await page.locator('[data-horizon="next_session"]').textContent(),/near-call/);
   await page.locator('#base-date').selectOption('2026-12-21');await waitText(page,'#simple-reason','nesutampa');assert.doesNotMatch(await page.locator('#simple-groups').textContent(),/near-call/);
   await page.locator('#base-date').selectOption('2026-12-24');await waitText(page,'#simple-mode','Privatus tyrimas');assert.match(await page.locator('#simple-groups').textContent(),/near-call/);await fit(page);
   assert.doesNotMatch(await page.locator('#panel-simple').textContent(),/BUY CALL|BUY PUT|\d+\s*%/);
   assert.equal(requests.filter(u=>u.includes('simple-collection')||u.includes('private_spy')).length,0);
   assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
   await page.locator('#simple-clear').click();await waitText(page,'#simple-action','Nepakanka duomenų');
   await page.locator('#base-date').selectOption(simpleBase);await page.locator('#target-date').fill(simpleTarget);
   await openAnalysis(page,'flow');await page.locator('#tab-simple').click();
   await page.locator('#simple-details').click();assert.equal(await page.locator('#panel-flow').isVisible(),true);
   await page.locator('#tab-vix').click();await page.locator('#tab-simple').click();await page.locator('#simple-details').click();assert.equal(await page.locator('#panel-vix').isVisible(),true);
   assert.equal(await page.locator('#base-date').inputValue(),simpleBase);assert.equal(await page.locator('#target-date').inputValue(),simpleTarget);await openAnalysis(page,'flow');

   assert.equal(await page.locator('#expiry-chart rect').count(),actual.at(-1).expiry.buckets.filter(x=>x.modeled_rows>0).length);assert.equal(await page.locator('#expiry-manual').getAttribute('open'),null);
   if(Object.values(dailyTables.series).some(a=>a.some(x=>x[0]===actual.at(-1).date)))assert.equal(await page.locator('#daily-box').isVisible(),false,'daily summary must not push reconstructed forward chart below fold');
   await waitText(page,'#session-source','fixed spot/IV');assert.equal(await page.locator('#session-chart').isVisible(),true);assert.ok(await page.locator('#session-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'first chart below fold');const target=actual.at(-1).forward.target.slice(0,10);assert.equal(await page.locator('#target-date').inputValue(),target);await waitText(page,'#target-center','NET');await page.locator('#target-date').fill(new Date(Date.parse(target+'T00:00:00Z')+86400000).toISOString().slice(0,10));await waitText(page,'#target-status','not calculated');assert.equal(await page.locator('#target-center').textContent(),'N/A');await page.locator('#target-date').fill(target);await waitText(page,'#target-center','NET');await page.locator('#target-next').click();await waitText(page,'#target-status','not calculated');await page.locator('#target-prev').click();await waitText(page,'#target-center','NET');await page.locator('#base-prev').click();await waitText(page,'#target-status',actual.at(-2).date);await page.locator('#base-next').click();await waitText(page,'#target-status',actual.at(-1).date);await fit(page);
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-01');await waitText(page,'#selected-interval','NET +33.04');await waitText(page,'#selected-interval','2026-11-30 16:15 → 2026-12-01 09:30 NY');await waitText(page,'#target-center','284.5');await fit(page);await page.locator('#target-date').fill('2026-11-27');await waitText(page,'#selected-interval','13:15 NY');assert.equal(await page.locator('#target-center').textContent(),'N/A');await page.locator('#target-date').fill('2026-11-26');await waitText(page,'#selected-interval','no calculated endpoint');await waitText(page,'#session-comment','Selected endpoint N/A');assert.equal(await page.locator('#session-chart .session-highlight').count(),0);await page.locator('#base-date').selectOption('2026-12-17');await page.locator('#target-date').fill('2026-12-18');await waitText(page,'#session-expiry-summary','534 modeled expiry crossings included');await page.locator('#session-expiry-summary').click();await waitText(page,'#session-expiry-text','Expiry NET +28,050.28; surviving NET −35.88');assert.equal(await page.locator('#session-chart .session-row.selected').count(),1);await fit(page);await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-01');assert.equal(await page.locator('#session-expiry-details').isVisible(),false);await fit(page);
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-18');await page.locator('#chart-mode-trades').click();await waitText(page,'#quantity-summary','Unknown 346,720');assert.ok(await page.locator('#quantity-chart').isVisible());await waitText(page,'#quantity-summary','NET −34,487');await fit(page);await page.locator('#chart-mode-live').click();await waitText(page,'#quantity-summary','Unknown 797,641');await waitText(page,'#quantity-summary','NET −42,558');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');await fit(page);await page.locator('#chart-mode-session').click();assert.equal(await page.locator('#quantity-view').isVisible(),false);
   // Price levels lazy exact-base map, actual target expiry focus, independent global selectors.
   assert.equal(requests.filter(u=>u.includes('/data/strike')).length,0);
   await page.locator('#chart-mode-levels').click();await waitText(page,'#strike-source','7,202.45');
   assert.ok(await page.locator('#strike-chart').isVisible());assert.ok(await page.locator('#strike-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Price level chart below first screen');
   await page.locator('#strike-target').click();await page.locator('#strike-focus').fill('7300');await page.locator('#strike-focus').press('Tab');
   await waitText(page,'#strike-summary','long 346 · short 1,529 · net −1,183 · unknown 7,476');
   await waitText(page,'#strike-detail','Call L 346 / S 0 / U 2,468 · Put L 0 / S 1,529 / U 5,008');await fit(page);
   assert.equal(await page.locator('#strike-chart .strike-row').count(),12);
   await page.locator('#strike-gex').click();await waitText(page,'#strike-title','GEX · USD m per +1% SPX');await waitText(page,'#strike-summary','GEX −58.72 · range −449.74 to +332.3 · 2/2 modeled');await waitText(page,'#strike-caption','Opposite local hedge for +1% SPX: +58.72');assert.ok(await page.locator('#strike-chart .strike-greek-range').count()>0);await fit(page);
   assert.ok(await page.locator('#strike-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Greek chart below first screen');
   await page.locator('#strike-heat').click();await waitText(page,'#strike-title','GEX heatmap');await waitText(page,'#strike-summary','GEX −58.72 · range −449.74 to +332.3 · 2/2 modeled');assert.equal(await page.locator('#strike-chart .heat-cell').count(),25);assert.equal(await page.locator('#strike-chart .heat-target-row').count(),1);await fit(page);
   assert.ok(await page.locator('#strike-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Heatmap below first screen');
   await page.locator('#strike-chart [data-strike="7305"][data-heat-expiry="2026-12-18"]').focus();await page.keyboard.press('Enter');await waitText(page,'#strike-summary','1/2 modeled');await page.locator('#strike-expiry-select').selectOption('2027-01-15');await waitText(page,'#strike-summary','2027-01-15');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');await fit(page);
   await page.locator('#strike-focus').fill('7300');await page.locator('#strike-focus').press('Tab');
   await page.locator('#strike-dex').click();await waitText(page,'#strike-title','DEX · USD m');await waitText(page,'#strike-summary','DEX +734.13 · range −2,073.52 to +3,541.78');await fit(page);
   await page.locator('#strike-focus').fill('200');await page.locator('#strike-focus').press('Tab');await waitText(page,'#strike-summary','DEX N/A · 0/1 modeled');await fit(page);
   await page.locator('#strike-focus').fill('7300');await page.locator('#strike-focus').press('Tab');await page.locator('#strike-live').click();await waitText(page,'#strike-summary','long 346 · short 1,529');await fit(page);
   await page.locator('#strike-chart [data-strike="7300"]').focus();await page.keyboard.press('Enter');await waitText(page,'#strike-summary','7,300');
   await page.locator('#strike-trades').click();await waitText(page,'#strike-summary','long 539 · short 1,105 · net −566 · unknown 2,041');await fit(page);
   assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');
   await page.locator('#target-date').fill('2026-12-19');await waitText(page,'#strike-caption','N/A');assert.equal(await page.locator('#strike-chart .strike-row').count(),0);
   await page.locator('#base-date').selectOption('2026-12-01');await waitText(page,'#strike-source','N/A');assert.equal(await page.locator('#strike-chart .strike-row').count(),0);await fit(page);
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-18');await waitText(page,'#strike-source','7,202.45');
   assert.equal(requests.filter(u=>u.includes('/data/strikes/')&&u.includes('interval-')).length,0);assert.equal(requests.filter(u=>u.includes('2026-11-23/base.json')).length,0);
   await page.locator('#strike-focus').fill('7300');await page.locator('#strike-focus').press('Tab');await page.locator('#strike-flow').click();
   await waitText(page,'#strike-title','Modeled interval hedge · USD m');await waitText(page,'#strike-summary','BUY +1,025.67 · SELL 0 · NET +1,025.67');await waitText(page,'#strike-source','2026-12-17 16:15 → 2026-12-18 16:15 NY');await waitText(page,'#strike-detail','2 crossing');
   assert.ok(await page.locator('#strike-chart .strike-flow-net').count()>0);await fit(page);
   assert.ok(await page.locator('#strike-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Interval chart below first screen');
   await page.locator('#strike-expiry-select').selectOption('2026-12-18');
   await page.locator('#target-date').fill('2026-12-17');await waitText(page,'#strike-summary','NET −90.18');await waitText(page,'#strike-source','Reported expiry 2026-12-18');await fit(page);
   await page.locator('#target-date').fill('2026-12-21');await waitText(page,'#strike-summary','NET 0');await waitText(page,'#strike-detail','2 expired');await fit(page);
   assert.equal(requests.filter(u=>u.includes('/data/strikes/')&&u.includes('interval-')).length,3);
   await page.locator('#target-date').fill('2026-12-19');await waitText(page,'#strike-caption','N/A');assert.equal(await page.locator('#strike-chart .strike-row').count(),0);
   await page.locator('#strike-live').click();await page.locator('#strike-all').click();await waitText(page,'#strike-caption','netted live proxy');assert.ok(await page.locator('#strike-chart .strike-row').count()>0);
   await page.locator('#strike-target').click();await page.locator('#target-date').fill('2026-12-18');
   await page.locator('#chart-mode-session').click();assert.equal(await page.locator('#strike-view').isVisible(),false);
   // GEX outlook uses its own exact session-close horizon, lazy and responsive.
   assert.equal(requests.filter(u=>u.includes('/data/gex-calendar.json')).length,0);
   await page.locator('#base-date').selectOption('2026-12-21');await page.locator('#target-date').fill('2026-12-31');
   await page.locator('#chart-mode-gex').click();await waitText(page,'#gex-calendar-summary','2026-12-31');
   await waitText(page,'#gex-calendar-status','sign uncertain');assert.ok(await page.locator('#gex-calendar-chart').isVisible());assert.equal(await page.locator('#gex-calendar-chart .gex-day').count(),7);await fit(page);
   await page.locator('#gex-calendar-band').check();assert.equal(await page.locator('#gex-calendar-chart .gex-bound').count(),7);await fit(page);
   assert.equal(requests.filter(u=>u.includes('/data/gamma-flip.json')).length,0);
   await page.locator('#gex-calendar-band').uncheck();
   await page.locator('#gex-calendar-mode').selectOption('spot');await waitText(page,'#gex-calendar-summary','7,078');await waitText(page,'#gex-calendar-status','center-only');
   assert.equal(await page.locator('#gex-calendar-chart .flip-center').count(),2);assert.equal(await page.locator('#gex-calendar-chart .flip-root').count(),2);await fit(page);
   assert.equal(await page.locator('#target-date').inputValue(),'2026-12-31');await page.locator('#gex-calendar-band').check();assert.equal(await page.locator('#gex-calendar-chart .flip-bound').count(),4);await fit(page);
   await page.locator('#target-date').fill('2027-01-15');await waitText(page,'#gex-calendar-status','N/A');assert.equal(await page.locator('#gex-calendar-chart .flip-center').count(),0);
   await page.locator('#gex-calendar-base-only').check();await waitText(page,'#gex-calendar-summary','Base only');assert.equal(await page.locator('#gex-calendar-chart .flip-center').count(),1);await fit(page);
   await page.locator('#gex-calendar-base-only').uncheck();
   assert.equal(requests.filter(u=>u.includes('/data/gamma-surface.json')).length,0);
   await page.locator('#target-date').fill('2026-12-31');await page.locator('#gex-calendar-mode').selectOption('surface');
   await waitText(page,'#gex-calendar-summary','−1.544B');await waitText(page,'#gex-calendar-status','sign uncertain');
   assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),30);await fit(page);
   await page.locator('[data-surface-row="7"][data-surface-col="4"]').click();await waitText(page,'#gex-calendar-summary','−68.15M');
   await page.locator('#gex-calendar-surface-prev').click();assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),10);await fit(page);
   await page.locator('#gex-calendar-surface-next').click();assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),30);
   await page.locator('#target-date').fill('2027-01-04');await page.locator('[data-surface-row="8"][data-surface-col="4"]').click();await waitText(page,'#gex-calendar-summary','+224.73M');
   assert.equal(await page.locator('#target-date').inputValue(),'2027-01-04');await fit(page);
   await page.locator('#target-date').fill('2027-01-01');await waitText(page,'#gex-calendar-status','N/A');assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),0);
   await page.locator('#gex-calendar-mode').selectOption('time');
   await page.locator('#target-date').fill('2027-01-15');await waitText(page,'#gex-calendar-summary','Δ +3.771B');
   await page.locator('#target-date').fill('2027-01-01');await waitText(page,'#gex-calendar-status','N/A');assert.equal(await page.locator('#gex-calendar-chart .gex-day').count(),0);
   assert.equal(requests.filter(u=>u.includes('/data/charm-surface.json')).length,0);
   await page.locator('#target-date').fill('2026-12-31');await page.locator('#chart-mode-charm').click();
   await waitText(page,'#gex-calendar-summary','−74.64M');await fit(page);
   assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),30);
   await page.locator('[data-surface-row="7"][data-surface-col="3"]').press('Enter');await waitText(page,'#gex-calendar-summary','+108.77M');
   await page.locator('#gex-calendar-surface-prev').click();await page.locator('[data-surface-row="0"][data-surface-col="2"]').click();await waitText(page,'#gex-calendar-summary','N/A');await fit(page);
   await page.locator('#gex-calendar-charm-scope').selectOption('direct_from_as_of');await waitText(page,'#gex-calendar-summary','−578.00M');
   await page.locator('#target-date').fill('2027-01-15');await page.locator('#gex-calendar-charm-scope').selectOption('preceding_interval');
   await waitText(page,'#gex-calendar-summary','+60.49M');await page.locator('#gex-calendar-charm-detail summary').click();await waitText(page,'#gex-calendar-charm-partition','−29.202B');await fit(page);
   assert.equal(requests.filter(u=>u.includes('/data/vanna-surface.json')).length,0);
   await page.locator('#target-date').fill('2026-12-31');await page.locator('#chart-mode-vanna').click();
   await waitText(page,'#gex-calendar-summary','NET 0');assert.equal(await page.locator('#gex-calendar-charm-wrap').isVisible(),false);
   assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),30);await fit(page);
   assert.ok(await page.locator('#gex-calendar-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Vanna chart below first screen');
   await page.locator('[data-surface-row="7"][data-surface-col="0"]').press('Enter');await waitText(page,'#gex-calendar-summary','−2 vol pts');await waitText(page,'#gex-calendar-status','expiry release excluded');
   await page.locator('#gex-calendar-surface-prev').click();await page.locator('[data-surface-row="0"][data-surface-col="2"]').click();await waitText(page,'#gex-calendar-summary','NET 0');await fit(page);
   await page.locator('#target-date').fill('2027-01-04');await page.locator('[data-surface-row="8"][data-surface-col="4"]').click();await waitText(page,'#gex-calendar-summary','+2 vol pts');await fit(page);
   await page.locator('#target-date').fill('2027-01-01');await waitText(page,'#gex-calendar-status','N/A');assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),0);
   await page.locator('#base-date').selectOption('2026-12-24');await waitText(page,'#gex-calendar-status','N/A');assert.equal(await page.locator('#gex-calendar-chart .surface-cell').count(),0);
   await page.locator('#base-date').selectOption('2026-12-21');
   await page.locator('#target-date').fill('2027-01-01');
   assert.equal(requests.filter(u=>u.includes('/data/expiry-gross.json')).length,0);
   await page.locator('#chart-mode-expiry').click();await waitText(page,'#expiry-gross-status','10/12 matched');
   await waitText(page,'#expiry-comment','BUY 9.077B / SELL 42.239B / NET −33.163B');
   assert.equal(await page.locator('#expiry-chart .expiry-gross-buy').count(),10);assert.equal(await page.locator('#expiry-chart .expiry-gross-row').count(),12);
   await waitText(page,'#expiry-chart','Gross N/A · mismatch');await fit(page);
   assert.ok(await page.locator('#expiry-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Expiry chart below first screen');
   await page.locator('#base-date').selectOption('2026-12-24');await waitText(page,'#expiry-gross-status','N/A');assert.equal(await page.locator('#expiry-chart .expiry-gross-buy').count(),0);
   await page.locator('#chart-mode-gex').click();
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-18');await waitText(page,'#gex-calendar-status','N/A');await page.locator('#chart-mode-session').click();assert.equal(await page.locator('#gex-calendar-view').isVisible(),false);
   // Trade finder windows are independent of global target and all existing tabs.
   await page.locator('#tab-tradefinder').click();
   await waitText(page,'#trade-coverage','computed endpoint');
   assert.equal(await page.locator('#trade-next').isVisible(),false);
   assert.equal(await page.locator('#trade-all').getAttribute('aria-pressed'),'true');
   assert.ok(await page.locator('#trade-endpoint option').count()>10);
   assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');
   await page.locator('#trade-archive > summary').click();await page.locator('#trade-next').click();
   await waitText(page,'#trade-base','2026-11-24 17:00 NY');await waitText(page,'#trade-coverage','2026-11-25 16:15 NY');await waitText(page,'#trade-net','NET +38.1m');await waitText(page,'#trade-range','direction unresolved');
   assert.equal(await page.locator('#tab-tradefinder').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#panel-flow').isVisible(),false);assert.equal(await page.locator('#trade-graph').isVisible(),true);assert.equal(await page.locator('#trade-action').textContent(),'NO TRADE · Direction unresolved');await waitText(page,'#trade-check','executable option liquidity');assert.equal(await page.locator('#trade-endpoint-wrap').isVisible(),false);await fit(page);
   assert.ok(await page.locator('#trade-action').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),'Trade finder action below first screen');
   await page.locator('#trade-swing24').focus();await page.keyboard.press('Enter');await waitText(page,'#trade-net','NET +51.38m');await waitText(page,'#trade-coverage','10 computed endpoints · 2026-12-07 16:15 → 2026-12-08 16:15 NY · strike path');assert.equal(await page.locator('#trade-graph').isVisible(),true);assert.equal(await page.locator('#trade-endpoint-wrap').isVisible(),true);assert.equal(await page.locator('#trade-endpoint option').count(),10);assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');await fit(page);
   await page.locator('#trade-endpoint').selectOption({label:'12-08 16:15 → 12-09 16:15 NY'});await waitText(page,'#trade-net','NET +50.6m');await waitText(page,'#trade-graph','Gross BUY 232.16m');await waitText(page,'#trade-graph','Gross SELL 181.56m');await waitText(page,'#trade-coverage','2026-12-08 16:15 → 2026-12-09 16:15 NY');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');assert.match(await page.locator('#trade-action').textContent(),/NO TRADE/);await fit(page);
   await page.locator('#trade-swing48').click();await waitText(page,'#trade-check','rates');await waitText(page,'#trade-coverage','No computed endpoints yet');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');assert.equal(await page.locator('#trade-net').textContent(),'');
   await page.locator('#base-date').selectOption('2026-11-23');await waitText(page,'#trade-net','NET −52.93m');await waitText(page,'#trade-coverage','1 computed endpoint · 2026-12-18 16:15 → 2026-12-21 16:15 NY');assert.equal(await page.locator('#trade-endpoint-wrap').isVisible(),false);await fit(page);
   await page.locator('#base-date').selectOption('2026-12-24');
   if(latestStrike){
    for(const [mode,count,day] of [['swing24',9,'2027-01-07'],['swing48',20,'2027-02-18']]){
      await page.locator('#trade-'+mode).click();await waitText(page,'#trade-coverage',count+' computed endpoints');assert.equal(await page.locator('#trade-endpoint option').count(),count);
      const record=latestStrike.intervals.find(e=>e.target_date===day);assert.equal(record.availability,'available');
      const option=page.locator('#trade-endpoint option').filter({hasText:day.slice(5)+' 16:15 NY'});assert.equal(await option.count(),1);
      await page.locator('#trade-endpoint').selectOption(await option.getAttribute('value'));
      const interval=JSON.parse(fs.readFileSync(path.join(root,record.file)));
      await waitText(page,'#trade-net','NET '+money(interval.total[2])+'m');await waitText(page,'#trade-net','preceding interval only');await waitText(page,'#trade-range','2303/7668 rows');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-28');assert.match(await page.locator('#trade-action').textContent(),/NO TRADE/);await fit(page);
    }
    await openAnalysis(page,'flow');await page.locator('#chart-mode-levels').click();await page.locator('#strike-heat').click();await waitText(page,'#strike-source','2026-12-24');assert.ok(await page.locator('#strike-chart .heat-cell').count()>0);await fit(page);
    await page.locator('#tab-tradefinder').click();
   }else{await waitText(page,'#trade-coverage','No computed endpoints yet');assert.equal(await page.locator('#trade-net').textContent(),'');}
   await page.locator('#base-date').selectOption('2026-12-23');await waitText(page,'#trade-coverage','No computed endpoints yet');assert.equal(await page.locator('#trade-net').textContent(),'');
   await page.locator('#base-date').selectOption('2026-12-24');await page.locator('#trade-next').click();await waitText(page,'#trade-coverage','2026-12-28 16:15 NY');await waitText(page,'#trade-net','NET −268.72m');await waitText(page,'#trade-graph','Gross BUY 1,616.76m');await waitText(page,'#trade-graph','Gross SELL 1,885.48m');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-28');await fit(page);
   await page.locator('#base-date').selectOption('2026-12-23');await waitText(page,'#trade-coverage','2026-12-24 13:15 NY');await waitText(page,'#trade-net','NET −48.09m');await fit(page);
   await page.locator('#base-date').selectOption('2026-11-25');await waitText(page,'#trade-coverage','2026-11-27 13:15 NY');assert.doesNotMatch(await page.locator('#trade-net').textContent(),/\+38\.1m/);assert.equal(await page.locator('#target-date').inputValue(),'2026-11-27');await fit(page);
   await openAnalysis(page,'flow');assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-tradefinder').isVisible(),false);
   await page.locator('#base-date').selectOption(actual[0].date);await waitText(page,'#expiry-source',actual[0].date);await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));
   await openAnalysis(page,'greeks');await waitText(page,'#greek-caption',actual[0].date);await waitText(page,'#bench-context',actual[0].date);assert.equal(await page.locator('#bench-rows .bench-row').count(),3);await page.locator('#base-date').selectOption('2026-12-01');await waitText(page,'#bench-rows','958.87');assert.doesNotMatch(await page.locator('#bench-rows').textContent(),/× avg/);await page.locator('#bench-window').selectOption('10');await waitText(page,'#bench-context','5 earlier');await page.locator('#base-date').selectOption(actual[0].date);await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));await waitText(page,'#greek-caption',actual[0].date);assert.ok(await page.locator('#greek-chart rect').count()>0);await fit(page);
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
   await openAnalysis(page,'flow');if(pending)await waitText(page,'#expiry-source','No reconstructed');
   await page.locator('#base-date').selectOption(actual[0].date);await waitText(page,'#expiry-source',actual[0].date);await page.locator('#target-date').fill('2026-12-01');await waitText(page,'#target-status','2026-11-23 17:00 → 2026-12-01 09:30 NY');await fit(page);await page.locator('#base-date').selectOption('2026-11-25');await page.locator('#target-date').fill('2026-11-27');await waitText(page,'#target-status','2026-11-25 17:00 → 2026-11-27 13:15 NY');await fit(page);await page.locator('#base-date').selectOption(actual[0].date);await page.locator('#target-date').fill('2026-12-01');
   await page.locator('#chart-mode-expiry').click();assert.equal(await page.locator('#expiry-chart').isVisible(),true);await page.locator('#expiry-manual > summary').click();
   // Only already approved public aggregate data; emulate private local envelope.
   const expiry={...actual[0].expiry,visibility:'private_only'};
   const beforeExpiry=requests.length;
   await page.locator('#expiry-file').setInputFiles({name:'expiry.txt',mimeType:'text/plain',buffer:Buffer.from(JSON.stringify(expiry))});
   await waitText(page,'#expiry-source','LOCAL PRIVATE EXPIRY SCHEDULE');assert.equal(requests.length,beforeExpiry);await fit(page);
   await page.locator('#tab-vix').click();await waitText(page,'#vol-source','Yahoo derived');await waitText(page,'#vol-charts','Index term curve');await waitText(page,'#vol-result','VIX describes index volatility; it does not price this option.');await fit(page);await page.locator('#vol-mode').selectOption('mixed');await waitText(page,'#vol-result','Index: Upward · VX: Backwardation');await fit(page);
   await page.locator('#tab-decision').click();await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));await waitText(page,'#decision-ladder-amount','NET');await waitText(page,'#decision-ladder-status','Direction uncertain');assert.equal(await page.locator('#decision-ladder-action').textContent(),'NO TRADE');await waitText(page,'#decision-ladder-reason','Direction unresolved. Verify dealer-side evidence');assert.equal(await page.locator('#detail-research').getAttribute('open'),null);assert.ok(await page.locator('#decision-ladder-action').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),'decision action below first screen');await fit(page);await page.locator('#target-next').click();await waitText(page,'#decision-ladder-amount','N/A');await waitText(page,'#decision-ladder-reason','No calculated target. Wait for the matching aggregate.');assert.equal(await page.locator('#decision-ladder-coverage').textContent(),'');await page.locator('#target-prev').click();await waitText(page,'#decision-ladder-amount','NET');await waitText(page,'#decision-ladder-reason','Direction unresolved. Verify dealer-side evidence');assert.equal(await page.locator('#support-illustration svg').count(),0);await page.locator('#support-illustration-toggle').click();await waitText(page,'#support-illustration','SYNTHETIC ILLUSTRATION ONLY');assert.equal(await page.locator('#support-illustration svg').count(),2);assert.equal(await page.locator('#support-illustration .teaching-action').count(),2);const boxes=await page.locator('#support-illustration .teaching-card').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,bottom:r.bottom,width:r.width}}));if((await page.viewportSize()).width<=540){assert.ok(boxes[1].y>=boxes[0].bottom,'mobile illustrations must stack');assert.ok(boxes.every(b=>b.width>0&&b.x+b.width<=390),'mobile diagram overflow');}await fit(page);await page.locator('#target-next').click();assert.equal(await page.locator('#support-illustration svg').count(),0);assert.equal(await page.locator('#support-illustration-toggle').getAttribute('aria-expanded'),'false');await page.locator('#target-prev').click();await page.locator('#support-illustration-toggle').click();await page.locator('#base-next').click();assert.equal(await page.locator('#support-illustration svg').count(),0);await page.locator('#base-prev').click();await page.locator('#detail-research > summary').click();await page.locator('#decision-mode').selectOption('aligned');await waitText(page,'#decision-result','NO TRADE');await page.locator('#zone-mode').selectOption('above');await waitText(page,'#zone-result','NO TRADE');await page.locator('#wall-mode').selectOption('synthetic');await waitText(page,'#wall-source','SYNTHETIC EXAMPLE');const decisionBefore=await page.locator('#decision-ladder-amount').textContent();await page.locator('#payoff-range-choice').click();await waitText(page,'#payoff-metrics','710');await waitText(page,'#payoff-cost','Includes 10 estimated costs per strategy unit; break-even and P/L are net of those costs.');assert.ok(await page.locator('#payoff-cost').isVisible());await waitText(page,'#payoff-teaching-gate','rich relative IV');assert.equal(await page.locator('#payoff-range-choice').getAttribute('aria-pressed'),'true');await page.locator('#payoff-expansion-choice').click();await waitText(page,'#payoff-teaching-gate','both premiums and costs');assert.equal(await page.locator('#payoff-mode').inputValue(),'long_straddle');assert.equal(await page.locator('#payoff-chart').count(),1);assert.equal(await page.locator('#decision-ladder-amount').textContent(),decisionBefore);assert.match(await page.locator('#payoff-teaching-gate').textContent(),/SYNTHETIC · NO TRADE/);await fit(page);
   await page.locator('#tab-tradefinder').click();
   assert.deepEqual(await page.locator('#dashboard-tabs button').allTextContents(),['Paprastai','Greeks','VIX','Decisions','Trade finder']);assert.equal(await page.locator('#analysis-modes').isVisible(),false);assert.equal(await page.locator('#panel-tradefinder #strategy-auto').count(),1);
   const strategyTables=JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json')));
   await waitText(page,'#strategy-auto-status','atnaujinta automatiškai');
   if(strategyTables.version===2){const prior=await page.locator('#base-date').inputValue(),asof=strategyTables.adaptive.as_of;await page.locator('#base-date').selectOption(asof);await waitText(page,'#trade-current-research','Tyrimui, ne signalas');const earlier=await page.locator('#base-date option').first().getAttribute('value');if(earlier!==asof){await page.locator('#base-date').selectOption(earlier);await waitText(page,'#trade-current-research','atranka: N/A');assert.doesNotMatch(await page.locator('#trade-current-research').textContent(),/DTE mediana/);}await page.locator('#base-date').selectOption(prior);}
   await page.locator('#strategy-research-archive > summary').click();
   assert.equal(await page.locator('#strategy-archive').getAttribute('open'),null);
   if(strategyTables.version===2){await waitText(page,'#strategy-families','Geriausios pagrįstos galimybės');await waitText(page,'#strategy-families','Sandorio nėra · 0 kontraktų');assert.ok(await page.locator('#strategy-families details').count());}else await waitText(page,'#strategy-families','Krypties tęsinys');
   await page.locator('#strategy-archive > summary').click();
   assert.equal(await page.locator('#strategy-auto-rows .strategy-row').count(),strategyTables.cohorts.length);
   assert.equal(await page.locator('#strategy-auto .strategy-cell').count(),strategyTables.cohorts.length*3);
   await waitText(page,'#strategy-auto-rows','Kainos atmetimas');await waitText(page,'#strategy-auto-rows','Straddle');
   assert.equal(await page.locator('#strategy-auto input').count(),0);assert.doesNotMatch(await page.locator('#strategy-auto').textContent(),/SHA|provider|UW/);
   for(const [id,index,observed,candidates] of [['M02',0,33,45],['M02',1,2,45],['S01',0,0,13]]){
    const rowIndex=strategyTables.cohorts.findIndex(c=>c.id===id);
    const cell=page.locator('#strategy-auto-rows .strategy-row').nth(rowIndex).locator('.strategy-cell').nth(index);
    assert.ok((await cell.textContent()).includes(observed+'/'+candidates+' kainų porų'));
    const width=await cell.locator('.strategy-observation-fill').evaluate(e=>parseFloat(e.style.width));assert.ok(Math.abs(width-100*observed/candidates)<0.001);
   }
   await fit(page);
   await openAnalysis(page,'history');assert.equal(await page.locator('#tab-greeks').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#analysis-modes').isVisible(),true);assert.equal(await page.locator('#strategy-auto').isVisible(),false);
   const originalDate=await page.locator('#base-date').inputValue();
   for(const [key,series] of Object.entries(dailyTables.series)){
    await page.locator('#base-date').selectOption(series.at(-1)[0]);
    await page.locator('#daily-series').selectOption(key);
    await waitText(page,'#daily-span',series.at(-1)[0]);
    assert.equal(await page.locator('#daily-values div').count(),key.endsWith('_flow')?3:6);
    if(!key.endsWith('_flow')){
     await page.locator('#daily-metric').selectOption('GEX');
     assert.equal(await page.locator('#daily-levels > div').count(),2);
     await openAnalysis(page,'flow');
     assert.equal(await page.locator('#daily-values').isVisible(),true);
     await openAnalysis(page,'greeks');await fit(page);
     await openAnalysis(page,'history');
    }
    await fit(page);
   }
   await page.locator('#base-date').selectOption(originalDate);
   await page.locator('#scenario').selectOption({label:'2026-12-01'});await waitText(page,'#overview-context','5 earlier');assert.equal(await page.locator('#base-date').inputValue(),'2026-12-01');assert.equal(await page.locator('#detail-evaluation').getAttribute('open'),null);await page.locator('#target-date').fill('2026-12-02');await page.locator('#detail-evaluation > summary').click();await waitText(page,'#evaluation-window','2026-12-01 17:00 → 2026-12-02 16:15 NY');await waitText(page,'#evaluation-status','No independently timestamped SPX outcome');await fit(page);await page.locator('#target-next').click();await waitText(page,'#evaluation-status','No calculated scenario');await waitText(page,'#evaluation-window','2026-12-01 → 2026-12-03');await page.locator('#target-prev').click();await waitText(page,'#evaluation-status','No independently timestamped SPX outcome');assert.equal(await page.locator('#decision-ladder-action').textContent(),'NO TRADE');await fit(page);
   // Independent local retrospective SPXW viewer, all counts invented.
   const sw=require('./spxw-local-fixture.cjs').fixture('2026-12-01');
   assert.equal(await page.locator('#base-date').inputValue(),sw.date);
   const swBase=await page.locator('#base-date').inputValue(),swTarget=await page.locator('#target-date').inputValue();
   await openAnalysis(page,'history');await page.locator('#spxw-local-view > summary').click();const swRequests=requests.length;
   await page.locator('#spxw-local-digest').fill(sw.projection_sha256);
   await page.locator('#spxw-local-file').setInputFiles({name:'invented.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sw))});
   await page.locator('#spxw-local-load').click();await waitText(page,'#spxw-local-status','09:30 NY');await waitText(page,'#spxw-local-caption','not an actual flat book');
   await page.locator('#spxw-local-clock').selectOption('09:31');await waitText(page,'#spxw-local-summary','history -6');const swEarlier=await page.locator('#spxw-local-chart').innerHTML();await fit(page);
   const sg=await page.locator('#spxw-local-chart').evaluate(e=>{
    const rect=s=>{const r=e.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};};
    return {dual:rect('.spxw-local-dual'),buy:rect('.spxw-local-buy'),sell:rect('.spxw-local-sell'),neutral:rect('.spxw-local-neutral'),unknown:rect('.spxw-local-unknown')};
   });
   const swCenter=(sg.dual.left+sg.dual.right)/2, swNear=(a,b)=>Math.abs(a-b)<1.5;
   assert.ok(swNear(sg.buy.right,swCenter)&&swNear(sg.sell.left,swCenter),'BUY left and SELL right must start at shared center');
   assert.ok(swNear(sg.buy.width,sg.dual.width/2*10/15)&&swNear(sg.sell.width,sg.dual.width/2*4/15),'equal quantity units on two halves');
   assert.ok(swNear(sg.unknown.width,sg.dual.width/2)&&swNear((sg.unknown.left+sg.unknown.right)/2,swCenter),'UNKNOWN separate, centered with same quantity scale');
   assert.ok(sg.unknown.left>=sg.neutral.left&&sg.unknown.right<=sg.neutral.right,'neutral must fit');

   await page.locator('#spxw-local-clock').selectOption('16:00');await waitText(page,'#spxw-local-summary','history -30 · live 0');await waitText(page,'#spxw-local-caption','history retained');await page.locator('#spxw-local-clock').selectOption('09:31');assert.equal(await page.locator('#spxw-local-chart').innerHTML(),swEarlier);
   assert.equal(await page.locator('#base-date').inputValue(),swBase);assert.equal(await page.locator('#target-date').inputValue(),swTarget);assert.equal(requests.length,swRequests);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);await page.locator('#spxw-local-clear').click();await waitText(page,'#spxw-local-status','N/A');await page.locator('#spxw-local-view > summary').click();await fit(page);
   const replayBase=await page.locator('#base-date').inputValue(),replayTarget=await page.locator('#target-date').inputValue();
   const rp=require('./rp04-local-fixture.cjs').raw(require('./rp04-local-fixture.cjs').fixture()),rpBaseline=await page.locator('#base-date').inputValue(),rpTarget=await page.locator('#target-date').inputValue(),rpRequests=requests.length;
   await page.locator('#rp04-view > summary').click();await page.locator('#rp04-digest').fill(rp.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-rp04.json',mimeType:'application/json',buffer:rp.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','21/24');await waitText(page,'#rp04-period','USD/share');await waitText(page,'#rp04-rows','MAE 2.00');await fit(page);
   await page.locator('#rp04-source').selectOption('ES_202703_IBKR');await waitText(page,'#rp04-compare','09:30 NY');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   await page.locator('#rp04-digest').fill('c'.repeat(64));await page.locator('#rp04-load').click();await waitText(page,'#rp04-status','N/A');assert.equal(await page.locator('#rp04-rows').innerHTML(),'');
   await page.locator('#rp04-digest').fill(rp.digest);await page.locator('#rp04-load').click();await waitText(page,'#rp04-status','21/24');
   const daily=require('./rp05-local-fixture.cjs').raw(require('./rp05-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(daily.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-rp05.json',mimeType:'application/json',buffer:daily.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','2/3');await waitText(page,'#rp04-rows','Charm centras');await waitText(page,'#rp04-notes','1/2');assert.equal(await page.locator('#rp04-source').isDisabled(),true);await fit(page);
   await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','Stiprinantis');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   const es=require('./rp05-es-local-fixture.cjs').raw(require('./rp05-es-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(es.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-es-control.json',mimeType:'application/json',buffer:es.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','2/5 sesijų');await waitText(page,'#rp04-rows','Pramušimo patvirtinimas');await waitText(page,'#rp04-rows','Atmetimas');await waitText(page,'#rp04-notes','GEX dar netestuotas');
   assert.equal(await page.locator('#rp04-source').inputValue(),'ES_continuous');assert.equal(await page.locator('#rp04-source').isDisabled(),true);await fit(page);
   await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','Prieštaringi įvykiai: 1');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   await page.locator('#rp04-digest').fill('d'.repeat(64));await page.locator('#rp04-load').click();await waitText(page,'#rp04-status','N/A');assert.equal(await page.locator('#rp04-rows').innerHTML(),'');
   await page.locator('#rp04-digest').fill(es.digest);await page.locator('#rp04-load').click();await waitText(page,'#rp04-status','2/5 sesijų');
   const gex=require('./rp05-gex-local-fixture.cjs').raw(JSON.stringify(require('./rp05-gex-local-fixture.cjs').fixture())+' '.repeat(400000));
   await page.locator('#rp04-digest').fill(gex.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-gex-control.json',mimeType:'application/json',buffer:gex.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','1 atitinkančių sesijų');await waitText(page,'#rp04-rows','Patikimas modelio ženklas');await waitText(page,'#rp04-rows','0.5/1');await waitText(page,'#rp04-rows','Visi modelio centrai');await fit(page);
   await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','Trūksta kainų: 2');await waitText(page,'#rp04-compare','Tiriamieji lygiai pagal sesiją');await waitText(page,'#rp04-notes','+50,00');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   const spy=require('./rp05-spy-horizon-local-fixture.cjs').raw(require('./rp05-spy-horizon-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(spy.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-spy-horizons.json',mimeType:'application/json',buffer:spy.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','3/4 langų');await waitText(page,'#rp04-rows','Krypties tęsinys');await waitText(page,'#rp04-rows','Visada aukštyn');await fit(page);
   await page.locator('#rp04-spy-2_4w').click();await waitText(page,'#rp04-period','21+');await waitText(page,'#rp04-status','2/4 langų');assert.equal(await page.locator('#rp04-spy-open').isVisible(),false);await fit(page);
   await page.locator('#rp04-spy-4_8w').click();await waitText(page,'#rp04-period','42+');await fit(page);
   await page.locator('#rp04-spy-next').click();await page.locator('#rp04-spy-open').selectOption('open');await waitText(page,'#rp04-period','nuo kitos open');await fit(page);
   await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','nepersidengiantys langai');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   const marks=require('./spy-option-mark-local-fixture.cjs').raw(require('./spy-option-mark-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(marks.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-spy-option-mark.json',mimeType:'application/json',buffer:marks.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','1/4 kainų poros');await waitText(page,'#rp04-rows','+100 $');await waitText(page,'#rp04-rows','+80 $');assert.equal(await page.locator('#rp04-source').inputValue(),'SPY_option_marks');await fit(page);
   await page.locator('#rp04-spy-2_4w').click();await waitText(page,'#rp04-rows','N/A');await waitText(page,'#rp04-rows','3 kandidatų');assert.equal(await page.locator('#rp04-spy-open').isVisible(),false);await fit(page);
   await page.locator('#rp04-spy-4_8w').click();await waitText(page,'#rp04-rows','N/A');await fit(page);await page.locator('#rp04-spy-next').click();await waitText(page,'#rp04-status','1/4 kainų poros');
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   const contexts=require('./spy-option-context-local-fixture.cjs').raw(require('./spy-option-context-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(contexts.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-spy-option-context.json',mimeType:'application/json',buffer:contexts.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','1/4 kainų poros');await waitText(page,'#rp04-rows','Flow kryptis sutapo');await waitText(page,'#rp04-rows','Flow kryptis nesutapo');await waitText(page,'#rp04-rows','+80 $');await waitText(page,'#rp04-rows','Patvirtintas ženklas');await fit(page);
   await page.locator('#rp04-spy-2_4w').click();await waitText(page,'#rp04-status','0/4 kainų poros');await waitText(page,'#rp04-rows','N/A');await fit(page);
   await page.locator('#rp04-spy-4_8w').click();await waitText(page,'#rp04-rows','Nesikertantys planuoti laikotarpiai');await fit(page);
   await page.locator('#rp04-spy-next').click();await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','GEX nėra krypties signalas');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);

   const windows=require('./spy-option-window-local-fixture.cjs').raw(require('./spy-option-window-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(windows.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-spy-option-window.json',mimeType:'application/json',buffer:windows.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','1 → 2/5 kainų poros');await waitText(page,'#rp04-rows','1 min. · griežtas langas');await waitText(page,'#rp04-rows','15 min. · platesnis langas');await waitText(page,'#rp04-rows','−40 $');await fit(page);
   await page.locator('#rp04-spy-2_4w').click();await waitText(page,'#rp04-status','0 → 0/5 kainų poros');await waitText(page,'#rp04-rows','N/A');await fit(page);
   await page.locator('#rp04-spy-4_8w').click();await waitText(page,'#rp04-rows','Tie patys 0');await fit(page);
   await page.locator('#rp04-spy-next').click();await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','Tik papildomos poros');await waitText(page,'#rp04-compare','−120 $');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);

   const rejection=require('./spy-option-rejection-local-fixture.cjs').raw(require('./spy-option-rejection-local-fixture.cjs').fixture());
   await page.locator('#rp04-digest').fill(rejection.digest);await page.locator('#rp04-file').setInputFiles({name:'invented-spy-rejection.json',mimeType:'application/json',buffer:rejection.b});await page.locator('#rp04-load').click();
   await waitText(page,'#rp04-status','3 sesijos · 2 kandidatai');await waitText(page,'#rp04-rows','Kita sesija');await waitText(page,'#rp04-rows','2–4 savaitės');await waitText(page,'#rp04-rows','4–8 savaitės');await waitText(page,'#rp04-rows','−40 $');await fit(page);
   assert.equal(await page.locator('#rp04-rows .bench-row').count(),3);await page.locator('#rp04-spy-2_4w').click();await waitText(page,'#rp04-rows','−40 $');await page.locator('#rp04-compare details > summary').click();await waitText(page,'#rp04-compare','2 nėra planuotos datos');await fit(page);
   assert.equal(await page.locator('#base-date').inputValue(),rpBaseline);assert.equal(await page.locator('#target-date').inputValue(),rpTarget);assert.equal(requests.length,rpRequests);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);

   await page.locator('#replay-open').click();assert.equal(await page.locator('#rp04-view').isVisible(),false);assert.equal(await page.locator('#overview-spot').isVisible(),false);assert.equal(await page.locator('#detail-evaluation').isVisible(),false);assert.equal(await page.locator('#global-head').isVisible(),false);await fit(page);
   const beforeReplay=requests.length;await page.locator('#replay-file').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(syntheticReplay()))});
   await waitText(page,'#replay-status','Local file integrity checked');await waitText(page,'#replay-prefix','1 completed minutes');assert.match(await page.locator('#replay-prefix').textContent(),/09:29.*101.00 ES points/);assert.equal(requests.length,beforeReplay);await fit(page);
   assert.equal(await page.locator('#replay-chart .replay-candle').count(),1);assert.equal(await page.locator('#replay-chart .replay-volume').count(),1);assert.ok(await page.locator('#replay-chart').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'replay chart below first screen');
   await page.locator('#replay-paper-long').click();assert.equal(await page.locator('#replay-paper-freeze').isDisabled(),true);
   for(const [key,value] of Object.entries({setup:'practice',reason:'manual hypothesis',invalidation:'return to range',stop:'6',target:'2',slip:'0.25',fee:'0.25'}))await page.locator('#replay-paper-'+key).fill(value);
   await waitText(page,'#replay-paper-risk','6.5 points');await fit(page);
   await page.locator('#replay-paper-freeze').click();await waitText(page,'#replay-paper-record','LONG · 09:30 NY');await waitText(page,'#replay-paper-result','Waiting for next completed minute');assert.equal(await page.locator('#replay-chart .replay-paper-marker').count(),0);assert.equal(await page.locator('#replay-paper-short').isDisabled(),true);assert.equal(await page.locator('#replay-paper-form').isVisible(),false);assert.equal(requests.length,beforeReplay);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);await fit(page);
   const replayMarkup=await page.locator('#replay-chart').evaluate(e=>e.innerHTML),replayLabel=await page.locator('#replay-chart').getAttribute('aria-label');
   await page.locator('#replay-next').click();await waitText(page,'#replay-prefix','2 completed minutes');assert.equal(await page.locator('#replay-chart .replay-candle').count(),2);await waitText(page,'#replay-paper-result','TARGET · +1.50 pts net');assert.equal(await page.locator('#replay-chart .replay-paper-marker').count(),2);assert.equal(await page.locator('#replay-paper-long').isDisabled(),false);await page.locator('#replay-paper-journal-wrap > summary').click();await waitText(page,'#replay-paper-journal','09:30 NY · LONG · TARGET');await fit(page);
   await page.locator('#replay-prev').click();assert.equal(await page.locator('#replay-chart').evaluate(e=>e.innerHTML),replayMarkup);assert.equal(await page.locator('#replay-chart').getAttribute('aria-label'),replayLabel);await waitText(page,'#replay-paper-result','Waiting');assert.equal(await page.locator('#replay-chart .replay-paper-marker').count(),0);assert.doesNotMatch(await page.locator('#replay-paper-journal').textContent(),/TARGET/);
   await page.locator('#replay-play').click();await waitText(page,'#replay-prefix','09:31 NY');await page.locator('#replay-play').click();assert.equal(await page.locator('#replay-play').getAttribute('aria-pressed'),'false');await page.locator('#replay-reset').click();assert.equal(await page.locator('#replay-chart .replay-candle').count(),1);

   await waitText(page,'#replay-paper-state','Review only');assert.equal(await page.locator('#replay-paper-long').isDisabled(),true);
   await page.locator('#replay-time').fill('09:31');await waitText(page,'#replay-prefix','2 completed minutes');await page.locator('#replay-day').selectOption('2026-12-24');assert.equal(await page.locator('#replay-time').getAttribute('max'),'13:00');assert.equal(await page.locator('#replay-time').inputValue(),'09:30');await page.locator('#replay-time').fill('12:59');await page.locator('#replay-next').click();assert.equal(await page.locator('#replay-time').inputValue(),'13:00');assert.equal(await page.locator('#replay-next').isDisabled(),true);assert.equal(await page.locator('#replay-play').isDisabled(),true);
   await page.locator('#replay-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});await waitText(page,'#replay-status','Invalid or unsupported');assert.equal(await page.locator('#replay-prefix').textContent(),'N/A');assert.equal(await page.locator('#replay-day').isDisabled(),true);
   await page.locator('#replay-exit').click();assert.equal(await page.locator('#overview-spot').isVisible(),true);assert.equal(await page.locator('#base-date').inputValue(),replayBase);assert.equal(await page.locator('#target-date').inputValue(),replayTarget);await fit(page);
   await page.locator('#tab-vix').click();await page.locator('#vol-mode').selectOption('historical');await waitText(page,'#vol-source','2026-12-01');await fit(page);
   assert.deepEqual(errors,[]);
   let releaseEmpty;const delayedEmpty=new Promise(resolve=>{releaseEmpty=resolve;});
   await page.route('**/data/forward-bases.json',async r=>{await delayedEmpty;await r.fulfill({contentType:'application/json',body:JSON.stringify({...JSON.parse(forward),bases:[]})});});
   await page.reload();await waitText(page,'#base-status','Loading GitHub forward data');
   assert.equal(await page.locator('#base-date').isDisabled(),true);assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
   releaseEmpty();await waitText(page,'#base-status','No reconstructed dates in this aggregate');assert.equal(await page.locator('#expiry-chart rect').count(),0);
   await page.locator('#base-prev').click();await waitText(page,'#base-status','No reconstructed dates in this aggregate');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
   await page.unroute('**/data/forward-bases.json');await page.reload();await waitText(page,'#base-status','reconstructed dates');
   await page.route('**/data/forward-detail.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#base-status','reconstructed dates');await page.locator('#chart-mode-live').click();await waitText(page,'#quantity-source','Quantity N/A');assert.equal(await page.locator('#quantity-chart .quantity-row').count(),0);await waitText(page,'#target-center','NET');await page.locator('#chart-mode-expiry').click();assert.ok(await page.locator('#expiry-chart rect').count()>0);await fit(page);await page.locator('#tab-tradefinder').click();await waitText(page,'#trade-coverage','Detail unavailable');assert.equal(await page.locator('#trade-net').textContent(),'');assert.equal(await page.locator('#trade-graph').isVisible(),false);await fit(page);
   await page.unroute('**/data/forward-detail.json');await page.reload();await waitText(page,'#base-status','reconstructed dates');await page.locator('#chart-mode-live').click();await waitText(page,'#quantity-source','option contracts');assert.ok(await page.locator('#quantity-chart .quantity-row').count()>0);await fit(page);await page.locator('#tab-tradefinder').click();await waitText(page,'#trade-coverage','computed endpoint');await page.locator('#trade-graph').waitFor({state:'visible'});assert.equal(await page.locator('#trade-graph').isVisible(),true);await fit(page);

   await page.route('**/data/flows.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.route('**/data/forward-bases.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#base-status','Forward data unavailable');await waitText(page,'#status','HTTP 503');assert.equal(await page.locator('#expiry-chart rect').count(),0);await page.locator('#base-prev').click();await waitText(page,'#base-status','Forward data unavailable');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});

test('DVS025a real mobile/desktop exact historical series, prefix, coverage and loading states',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/';
  const original=JSON.parse(fs.readFileSync(path.join(root,'data/daily.json')));
  for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
   const context=await browser.newContext(opts);
   try{
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);await waitText(page,'#daily-state','GitHub');await waitText(page,'#base-status','reconstructed dates');
    await openAnalysis(page,'history');
    // Exact 2024 date, deliberately unavailable SPY series. No silent newest/root fallback.
    const d=original.series.SPX24[0][0], next=original.series.SPX24[1][0];
    await page.locator('#base-date').selectOption(d);
    await page.locator('#daily-series').selectOption('SPX24');
    await waitText(page,'#daily-info','1 ses. iki pasirinktos datos');
    assert.equal(await page.locator('#daily-series').inputValue(),'SPX24');
    assert.equal(await page.locator('#target-date').inputValue(),original.series.SPX24[0][1]);
    assert.equal(await page.locator('#daily-info').textContent(),d+' · SPX · 2024 modelis · 1 ses. iki pasirinktos datos');
    assert.equal(await page.locator('#daily-plot rect').count(),1);
    assert.equal(await page.locator('#daily-coverage').getAttribute('open'),null);
    await page.locator('#base-next').click();assert.equal(await page.locator('#base-date').inputValue(),next);
    assert.equal(await page.locator('#daily-series').inputValue(),'SPX24');await waitText(page,'#daily-info','2 ses. iki pasirinktos datos');
    await page.locator('#base-prev').click();assert.equal(await page.locator('#base-date').inputValue(),d);
    await page.locator('#daily-series').selectOption('SPY_flow');
    await waitText(page,'#daily-info','N/A');assert.match(await page.locator('#daily-info').textContent(),/SPY · sandorių kiekiai/);
    assert.equal(await page.locator('#base-date').inputValue(),d);assert.equal(await page.locator('#daily-series').inputValue(),'SPY_flow');
    assert.equal(await page.locator('#target-date').inputValue(),'');assert.equal(await page.locator('#daily-values').innerHTML(),'');
    assert.equal(await page.locator('#daily-levels').innerHTML(),'');assert.equal(await page.locator('#daily-plot').innerHTML(),'');assert.equal(await page.locator('#daily-note').textContent(),'');await fit(page);
    // When the independent verified forward base exists, selecting an unavailable series never overwrites its target.
    const base=actual[0].date;await page.locator('#base-date').selectOption(base);await page.locator('#target-date').fill('2026-12-01');
    await page.locator('#daily-series').selectOption('SPX24');await waitText(page,'#daily-info','N/A');
    assert.equal(await page.locator('#base-date').inputValue(),base);assert.equal(await page.locator('#target-date').inputValue(),'2026-12-01');
    // Full append/recheck/reject/cached-fail behavior runs against the real daily
    // inline script in dashboard-daily-selection.test.cjs. Here verify actual
    // Chromium rendering of both valid payloads and initial network failure,
    // avoiding a headless document.visibilitychange/timer synchronization race.
    await page.locator('#base-date').selectOption(d);await page.locator('#daily-series').selectOption('SPX24');await page.locator('#daily-metric').selectOption('GEX');
    const before=await page.locator('#daily-plot').innerHTML();
    const appended=structuredClone(original);appended.series.SPY_flow.push(['2099-12-31',1,2,3]);
    let response={status:200,body:JSON.stringify(appended)};
    await page.route('**/data/daily.json',r=>r.fulfill({status:response.status,contentType:'application/json',body:response.body}));
    await page.reload();await waitText(page,'#daily-state','ne rinkos data');await waitText(page,'#base-status','reconstructed dates');
    await openAnalysis(page,'history');await page.locator('#base-date').selectOption(d);await page.locator('#daily-series').selectOption('SPX24');await page.locator('#daily-metric').selectOption('GEX');
    assert.equal(await page.locator('#daily-plot').innerHTML(),before);assert.doesNotMatch(await page.locator('#daily-info').textContent(),/2099/);assert.doesNotMatch(await page.locator('#daily-span').textContent(),/2099/);
    await page.locator('#daily-coverage > summary').click();assert.equal(await page.locator('#daily-coverage-list li').count(),5);
    await waitText(page,'#daily-coverage-list','2099-12-31');assert.match(await page.locator('#daily-coverage-list').textContent(),/SPXW · modelis.*SPY · sandorių kiekiai.*SPXW · sandorių kiekiai/);await fit(page);
    await page.locator('#daily-coverage > summary').click();
    // Auto selection preserves date too.
    await page.locator('#daily-series').selectOption('');assert.equal(await page.locator('#base-date').inputValue(),d);
    assert.equal(await page.locator('#daily-series').inputValue(),'');await waitText(page,'#daily-info','SPX · 2024 modelis');
    response={status:503,body:'Unavailable'};await page.reload();await waitText(page,'#daily-state','Bandysime dar kartą');
    assert.equal(await page.locator('#daily-series').isDisabled(),true);assert.equal(await page.locator('#daily-content').isVisible(),false);assert.equal(await page.locator('#daily-coverage').isVisible(),false);
    assert.deepEqual(errors,[]);
   }finally{await context.close();}
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});
