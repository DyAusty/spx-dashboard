// Chromium regression: public forward bundle, six tabs, private import fallback, responsive layout.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
async function openAnalysis(page,mode){if(await page.locator('#tab-greeks').getAttribute('aria-pressed')!=='true')await page.locator('#tab-greeks').click();assert.equal(await page.locator('#analysis-modes').isVisible(),false);}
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
 else if(p==='/spx-overview.js'&&fs.existsSync(path.join(root,p.slice(1)))){res.writeHead(200,{'content-type':'application/javascript'});res.end(fs.readFileSync(path.join(root,p.slice(1))));}
 else if((/^\/data\/spx-day-surface\/\d{4}-\d{2}-\d{2}\.json$/.test(p)||/^\/data\/spx-realized-path\/\d{4}-\d{2}-\d{2}\.json$/.test(p)||/^\/data\/spx-opening\/\d{4}-\d{2}-\d{2}\.json$/.test(p)||/^\/data\/spx-anchor-key-levels\/\d{4}-\d{2}-\d{2}\.json$/.test(p)||p==='/data/spx-combined.json'||p==='/data/spx-combined-index.json'||p==='/data/expiry-strikes-index.json'||/^\/data\/spx-anchor-expiry-levels\/\d{4}-\d{2}-\d{2}\.json$/.test(p)||/^\/data\/spx-combined\/\d{4}-\d{2}-\d{2}-(matched|single)\.json$/.test(p)||/^\/data\/expiry-strikes\/(SPX24|SPX|SPXW|SPY)\/\d{4}\/\d{4}-\d{2}-\d{2}\.json$/.test(p))&&fs.existsSync(path.join(root,p.slice(1)))){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,p.slice(1))));}
 else if((p==='/data/model-latest.json'||p==='/data/spy-model-daily.json'||p==='/data/spy-rate-repricing.json'||p==='/data/model-levels-index.json'||/^\/data\/model-levels\/(SPX24|SPX|SPXW|SPY)-\d{4}-\d{2}-w[1-5]\.json$/.test(p)||/^\/data\/model-detail\/\d{4}-\d{2}-\d{2}\.json$/.test(p))&&fs.existsSync(path.join(root,p.slice(1)))){res.writeHead(200,{'content-type':'application/json'});res.end(fs.readFileSync(path.join(root,p.slice(1))));}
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
 browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/?legacy=1';
 for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
  const context=await browser.newContext(opts);
  try{
   const page=await context.newPage();const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
   // This suite exercises archived model behavior. Keep the separately published
   // same-generation historical dated route out of this legacy fixture.
   await page.route('**/data/model-detail/*.json',r=>r.fulfill({status:404,body:'Archived fixture'}));
   await page.goto(url);await waitText(page,'#status','Historical JSON loaded');await waitText(page,'#daily-state','GitHub');
   const dailyTables=JSON.parse(fs.readFileSync(path.join(root,'data/daily.json'))),latest=[...dates,...actual.map(x=>x.date),...Object.values(dailyTables.series).flatMap(a=>a.map(r=>r[0]))].sort().at(-1);
   await page.waitForFunction(d=>document.querySelector('#base-date').value===d,latest);assert.equal(await page.locator('#base-date').inputValue(),latest);assert.equal(await page.locator('#global-head #daily-series').count(),0);assert.equal(await page.locator('#daily-box #daily-series').count(),1);assert.equal(await page.locator('input[type=file], textarea').count(),0);
   if(latest!==actual.at(-1).date){assert.equal(await page.locator('#target-date').isDisabled(),false);const exp=page.locator('#daily-expiry');assert.ok(await exp.locator('option').count()>1);const option=await exp.locator('option').nth(1).getAttribute('value');await exp.selectOption(option);assert.equal(await page.locator('#target-date').inputValue(),option);await page.locator('#target-date').fill('2027-07-01');assert.equal(await page.locator('#target-date').inputValue(),'2027-07-01');}
   if(fs.existsSync(path.join(root,'data/model-latest.json'))){
    const current=JSON.parse(fs.readFileSync(path.join(root,'data/model-latest.json')));assert.equal(current.date,latest);await waitText(page,'#base-status','pilnas SPX modelio pjūvis');await page.locator('#daily-expiry').selectOption('');await waitText(page,'#daily-levels','Visi '+current.strikes.length+' lygiai');
    const t=current.endpoints[0].target.slice(0,10);await page.locator('#target-date').fill(t);await waitText(page,'#target-center','NET');
    await page.locator('#chart-mode-levels').click();await page.locator('#strike-all').click();await waitText(page,'#strike-source',current.strikes.length+' strike lygių');assert.ok(await page.locator('#strike-chart rect').count()>0);await page.locator('#chart-mode-gex').click();await waitText(page,'#gex-calendar-source','modelis nuo '+current.generation_start);assert.ok(await page.locator('#gex-calendar-chart rect').count()>0);
    for(const mode of ['charm','vanna']){await page.locator('#chart-mode-'+mode).click();await waitText(page,'#gex-calendar-source','modelis nuo '+current.generation_start);assert.ok(await page.locator('#gex-calendar-chart rect').count()>0);}
    await page.locator('#chart-mode-expiry').click();await waitText(page,'#expiry-source',current.date);assert.ok(await page.locator('#expiry-chart rect').count()>0);await page.locator('#chart-mode-session').click();await fit(page);
    if(current.date==='2026-12-31'&&fs.existsSync(path.join(root,'data/expiry-strikes/SPX/2026/2026-12-31.json'))){const first='2027-01-15',second='2027-02-19',gex=page.locator('#daily-values > div > b').first();await page.locator('#daily-expiry').selectOption(first);await waitText(page,'#daily-levels','Strike · GEX · '+first);assert.equal(await gex.textContent(),(-1883.43).toLocaleString('lt-LT',{maximumFractionDigits:2}));const old=await page.locator('#daily-levels').textContent();await page.locator('#daily-expiry').selectOption(second);await waitText(page,'#daily-levels','Strike · GEX · '+second);assert.equal(await gex.textContent(),(1731.2).toLocaleString('lt-LT',{maximumFractionDigits:2}));assert.notEqual(await page.locator('#daily-levels').textContent(),old);assert.ok(await page.locator('#daily-plot text').count()>=3);assert.ok(await page.locator('#daily-plot [data-daily-day]').count()>0);await page.locator('#daily-expiry').selectOption('');await waitText(page,'#daily-levels','Visi 612 lygiai');await fit(page);}
   }
   await page.locator('#base-date').selectOption(actual.at(-1).date);await page.locator('#target-date').fill(actual.at(-1).forward.target.slice(0,10));await waitText(page,'#base-status','reconstructed dates');await waitText(page,'#base-status','source update N/A');await waitText(page,'#target-range','supplied rows modeled');assert.match(await page.locator('#target-range').textContent(),/SPX only/);assert.match(await page.locator('#base-status').textContent(),/latest verified base/);
   assert.equal(await page.locator('#base-date option').count(),new Set([...dates,...actual.map(x=>x.date),...Object.values(dailyTables.series).flatMap(a=>a.map(r=>r[0]))]).size);
   assert.equal(await page.locator('#base-date').inputValue(),actual.at(-1).date);
   if(fs.existsSync(path.join(root,'data/model-levels-index.json'))){const idx=JSON.parse(fs.readFileSync(path.join(root,'data/model-levels-index.json'))),e=idx.entries.find(e=>e.series==='SPX'&&e.dates.includes(actual.at(-1).date));assert.ok(e);const part=JSON.parse(fs.readFileSync(path.join(root,e.file))),r=part.rows.find(r=>r[0]===actual.at(-1).date);await page.locator('#daily-expiry').selectOption('');await waitText(page,'#daily-levels','Visi '+r[2].length+' lygiai');assert.equal(await page.locator('#base-date').inputValue(),r[0]);}
   assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-history').isVisible(),false);
   const simpleBase=await page.locator('#base-date').inputValue(),simpleTarget=await page.locator('#target-date').inputValue();
   await page.locator('#tab-tradefinder').click();
   const simpleStrategies=JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json')));
   if(simpleStrategies.version===2){
    await page.locator('#base-date').selectOption(simpleStrategies.adaptive.as_of);
    await waitText(page,'#simple-action','Sandorio nėra');
    await waitText(page,'#simple-public-results',simpleStrategies.adaptive.available+'/'+simpleStrategies.adaptive.expected+' istorinių sesijų');
    assert.equal(await page.locator('#strategy-families .strategy-row').count(),simpleStrategies.adaptive.strategies.length);
    await waitText(page,'#simple-model-context','SPY dienos modelis:');
    const other=await page.locator('#base-date option').first().getAttribute('value');
    await page.locator('#base-date').selectOption(other);
    await waitText(page,'#simple-action','Nepakanka duomenų');
    assert.equal(await page.locator('#simple-public-results').textContent(),'');
    await page.locator('#base-date').selectOption(simpleBase);await page.locator('#target-date').fill(simpleTarget);
   }
   const exactSimple=simpleStrategies.version===2&&simpleBase===simpleStrategies.adaptive.as_of;
   await waitText(page,'#simple-action',exactSimple?'Sandorio nėra':'Nepakanka duomenų');
   assert.equal(await page.locator('#panel-flow').isVisible(),false);assert.equal(await page.locator('#panel-simple').isVisible(),true);
   assert.ok(await page.locator('#simple-action').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Simple action below fold');
   await waitText(page,'#simple-time',exactSimple?simpleBase:'Nėra patvirtinto laiko');await waitText(page,'#simple-next','Patikrinti SPY');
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
   assert.equal(await page.locator('.simple-import').isVisible(),false);assert.equal(await page.locator('input[type=file]').count(),0);
   await openAnalysis(page,'flow');await page.locator('#tab-tradefinder').click();
   assert.equal(await page.locator('#strategy-auto').isVisible(),true);assert.equal(await page.locator('#panel-tradefinder').isVisible(),true);assert.equal(await page.locator('#panel-flow').isVisible(),false);
   await page.locator('#tab-decision').click();await page.locator('#tab-tradefinder').click();assert.equal(await page.locator('#strategy-auto').isVisible(),true);assert.equal(await page.locator('#panel-tradefinder').isVisible(),true);assert.equal(await page.locator('#panel-decision').isVisible(),false);
   assert.equal(await page.locator('#base-date').inputValue(),simpleBase);assert.equal(await page.locator('#target-date').inputValue(),simpleTarget);await openAnalysis(page,'flow');

   assert.equal(await page.locator('#expiry-chart rect').count(),actual.at(-1).expiry.buckets.filter(x=>x.modeled_rows>0).length);assert.equal(await page.locator('#expiry-manual').getAttribute('open'),null);
   assert.equal(await page.locator('#daily-box').isVisible(),true);assert.equal(await page.locator('#panel-greeks').isVisible(),true);assert.ok(await page.locator('#daily-plot').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'daily first chart below fold');
   await waitText(page,'#session-source','fixed spot/IV');assert.equal(await page.locator('#session-chart').isVisible(),true);assert.equal(await page.locator('#session-chart').isVisible(),true);const target=actual.at(-1).forward.target.slice(0,10);assert.equal(await page.locator('#target-date').inputValue(),target);await waitText(page,'#target-center','NET');await page.locator('#target-date').fill(new Date(Date.parse(target+'T00:00:00Z')+86400000).toISOString().slice(0,10));await waitText(page,'#target-status','not calculated');assert.equal(await page.locator('#target-center').textContent(),'N/A');await page.locator('#target-date').fill(target);await waitText(page,'#target-center','NET');await page.locator('#target-next').click();await waitText(page,'#target-status','not calculated');await page.locator('#target-prev').click();await waitText(page,'#target-center','NET');await page.locator('#base-prev').click();await waitText(page,'#target-status',actual.at(-2).date);await page.locator('#base-next').click();await waitText(page,'#target-status',actual.at(-1).date);await fit(page);
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-01');await waitText(page,'#selected-interval','NET +33.04');await waitText(page,'#selected-interval','2026-11-30 16:15 → 2026-12-01 09:30 NY');await waitText(page,'#target-center','284.5');await fit(page);await page.locator('#target-date').fill('2026-11-27');await waitText(page,'#selected-interval','13:15 NY');assert.equal(await page.locator('#target-center').textContent(),'N/A');await page.locator('#target-date').fill('2026-11-26');await waitText(page,'#selected-interval','no calculated endpoint');await waitText(page,'#session-comment','Selected endpoint N/A');assert.equal(await page.locator('#session-chart .session-highlight').count(),0);await page.locator('#base-date').selectOption('2026-12-17');await page.locator('#target-date').fill('2026-12-18');await waitText(page,'#session-expiry-summary','534 modeled expiry crossings included');await page.locator('#session-expiry-summary').click();await waitText(page,'#session-expiry-text','Expiry NET +28,050.28; surviving NET −35.88');assert.equal(await page.locator('#session-chart .session-row.selected').count(),1);await fit(page);await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-01');assert.equal(await page.locator('#session-expiry-details').isVisible(),false);await fit(page);
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-18');await page.locator('#chart-mode-trades').click();await waitText(page,'#quantity-summary','Unknown 346,720');assert.ok(await page.locator('#quantity-chart').isVisible());await waitText(page,'#quantity-summary','NET −34,487');await fit(page);await page.locator('#chart-mode-live').click();await waitText(page,'#quantity-summary','Unknown 797,641');await waitText(page,'#quantity-summary','NET −42,558');assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');await fit(page);await page.locator('#chart-mode-session').click();assert.equal(await page.locator('#quantity-view').isVisible(),false);
   // Price levels lazy exact-base map, actual target expiry focus, independent global selectors.
   // Opening the unified Trade view may legitimately load the shared strike index, but no strike payload before the chart.
   assert.equal(requests.filter(u=>u.includes('/data/strikes/')).length,0);
   await page.locator('#chart-mode-levels').click();await page.locator('#strike-live').click();await waitText(page,'#strike-source','7,202.45');
   assert.ok(await page.locator('#strike-chart').isVisible());assert.equal(await page.locator('#strike-chart').isVisible(),true);
   await page.locator('#strike-target').click();await page.locator('#strike-focus').fill('7300');await page.locator('#strike-focus').press('Tab');
   await waitText(page,'#strike-summary','long 346 · short 1,529 · net −1,183 · unknown 7,476');
   await waitText(page,'#strike-detail','Call L 346 / S 0 / U 2,468 · Put L 0 / S 1,529 / U 5,008');await fit(page);
   assert.equal(await page.locator('#strike-chart .strike-row').count(),12);
   await page.locator('#strike-gex').click();await waitText(page,'#strike-title','GEX · USD m per +1% SPX');await waitText(page,'#strike-summary','GEX −58.72 · range −449.74 to +332.3 · 2/2 modeled');await waitText(page,'#strike-caption','Opposite local hedge for +1% SPX: +58.72');assert.ok(await page.locator('#strike-chart .strike-greek-range').count()>0);await fit(page);
   assert.equal(await page.locator('#strike-chart').isVisible(),true);
   await page.locator('#strike-heat').click();await waitText(page,'#strike-title','GEX heatmap');await waitText(page,'#strike-summary','GEX −58.72 · range −449.74 to +332.3 · 2/2 modeled');assert.equal(await page.locator('#strike-chart .heat-cell').count(),25);assert.equal(await page.locator('#strike-chart .heat-target-row').count(),1);await fit(page);
   assert.equal(await page.locator('#strike-chart').isVisible(),true);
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
   assert.equal(await page.locator('#strike-chart').isVisible(),true);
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
   assert.equal(await page.locator('#gex-calendar-chart').isVisible(),true);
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
   assert.equal(await page.locator('#expiry-chart').isVisible(),true);
   await page.locator('#base-date').selectOption('2026-12-24');await waitText(page,'#expiry-gross-status','N/A');assert.equal(await page.locator('#expiry-chart .expiry-gross-buy').count(),0);
   await page.locator('#chart-mode-gex').click();
   await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-12-18');await waitText(page,'#gex-calendar-status','N/A');await page.locator('#chart-mode-session').click();assert.equal(await page.locator('#gex-calendar-view').isVisible(),false);
   // Trade finder has no obsolete filters or independent endpoint picker; uses exact global target only.
   await page.locator('#tab-tradefinder').click();await page.locator('#base-date').selectOption('2026-11-24');await page.locator('#target-date').fill('2026-11-25');
   await waitText(page,'#trade-net','NET +38.1m');assert.equal(await page.locator('#trade-archive').isVisible(),false);assert.equal(await page.locator('#trade-endpoint-wrap').isVisible(),false);assert.equal(await page.locator('#trade-base').isVisible(),false);assert.equal(await page.locator('#trade-graph').isVisible(),true);assert.match(await page.locator('#trade-action').textContent(),/NO TRADE/);await fit(page);
   await page.locator('#target-date').fill('2026-12-09');await waitText(page,'#trade-net','NET +50.6m');await waitText(page,'#trade-coverage','2026-12-08 16:15 → 2026-12-09 16:15 NY');await fit(page);
   await page.locator('#target-date').fill('2027-12-31');await waitText(page,'#trade-coverage','Pasirinkto tikslo intervalas N/A');assert.equal(await page.locator('#trade-net').textContent(),'');assert.equal(await page.locator('#trade-graph').isVisible(),false);
   await page.locator('#base-date').selectOption('2026-12-24');await page.locator('#target-date').fill('2026-12-28');await waitText(page,'#trade-net','NET −268.72m');await waitText(page,'#trade-graph','Gross BUY 1,616.76m');await waitText(page,'#trade-graph','Gross SELL 1,885.48m');await fit(page);
   if(latestStrike){for(const day of ['2027-01-07','2027-02-18']){const record=latestStrike.intervals.find(e=>e.target_date===day);assert.equal(record.availability,'available');await page.locator('#target-date').fill(day);const interval=JSON.parse(fs.readFileSync(path.join(root,record.file)));await waitText(page,'#trade-net','NET '+money(interval.total[2])+'m');assert.equal(await page.locator('#trade-endpoint-wrap').isVisible(),false);await fit(page);}}
   await page.locator('#base-date').selectOption('2026-11-25');await page.locator('#target-date').fill('2026-11-27');await waitText(page,'#trade-coverage','2026-11-27 13:15 NY');assert.doesNotMatch(await page.locator('#trade-net').textContent(),/\+38\.1m/);await fit(page);
   await openAnalysis(page,'flow');assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-tradefinder').isVisible(),false);
   await page.locator('#base-date').selectOption(actual[0].date);await waitText(page,'#expiry-source',actual[0].date);await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));
   await openAnalysis(page,'greeks');await waitText(page,'#greek-caption',actual[0].date);await waitText(page,'#bench-context',actual[0].date);assert.equal(await page.locator('#bench-rows .bench-row').count(),3);await page.locator('#base-date').selectOption('2026-12-01');const gr=dailyTables.series.SPX.find(r=>r[0]==='2026-12-01');await waitText(page,'#bench-rows',(Math.abs(gr[5][0])/1e6).toLocaleString('en-US',{maximumFractionDigits:2}));assert.doesNotMatch(await page.locator('#bench-rows').textContent(),/× avg/);await page.locator('#bench-window').selectOption('10');await waitText(page,'#bench-context','10 earlier');await page.locator('#base-date').selectOption(actual[0].date);await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));await waitText(page,'#greek-caption',actual[0].date);assert.ok(await page.locator('#greek-chart rect').count()>0);await fit(page);
   assert.equal(await page.locator('#detail-forward').isVisible(),false);assert.equal(await page.locator('textarea').count(),0);
   const pending=dates.find(d=>!actual.some(b=>b.date===d));if(pending){await page.locator('#base-date').selectOption(pending);await waitText(page,'#greek-caption','No calculated scenario');assert.equal(await page.locator('#greek-chart rect').count(),0);}
   await openAnalysis(page,'flow');if(pending)await waitText(page,'#expiry-source','No reconstructed');
   await page.locator('#base-date').selectOption(actual[0].date);await waitText(page,'#expiry-source',actual[0].date);await page.locator('#target-date').fill('2026-12-01');await waitText(page,'#target-status','2026-11-23 17:00 → 2026-12-01 09:30 NY');await fit(page);await page.locator('#base-date').selectOption('2026-11-25');await page.locator('#target-date').fill('2026-11-27');await waitText(page,'#target-status','2026-11-25 17:00 → 2026-11-27 13:15 NY');await fit(page);await page.locator('#base-date').selectOption(actual[0].date);await page.locator('#target-date').fill('2026-12-01');
   await page.locator('#chart-mode-expiry').click();assert.equal(await page.locator('#expiry-chart').isVisible(),true);assert.equal(await page.locator('#expiry-manual').isVisible(),false);await fit(page);
   assert.equal(await page.locator('#tab-vix').count(),0);assert.equal(await page.locator('#panel-vix').isVisible(),false);assert.ok(requests.some(url=>url.includes('/data/vol-context.json')));await fit(page);
   await page.locator('#tab-decision').click();await page.locator('#target-date').fill(actual[0].forward.target.slice(0,10));await waitText(page,'#decision-ladder-amount','NET');await waitText(page,'#decision-ladder-status','Direction uncertain');assert.equal(await page.locator('#decision-ladder-action').textContent(),'NO TRADE');await waitText(page,'#decision-ladder-reason','Direction unresolved. Verify dealer-side evidence');assert.equal(await page.locator('#detail-research').getAttribute('open'),null);assert.ok(await page.locator('#decision-ladder-action').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),'decision action below first screen');await fit(page);await page.locator('#target-next').click();await waitText(page,'#decision-ladder-amount','N/A');await waitText(page,'#decision-ladder-reason','No calculated target. Wait for the matching aggregate.');assert.equal(await page.locator('#decision-ladder-coverage').textContent(),'');await page.locator('#target-prev').click();await waitText(page,'#decision-ladder-amount','NET');await waitText(page,'#decision-ladder-reason','Direction unresolved. Verify dealer-side evidence');assert.equal(await page.locator('#support-illustration svg').count(),0);await page.locator('#support-illustration-toggle').click();await waitText(page,'#support-illustration','SYNTHETIC ILLUSTRATION ONLY');assert.equal(await page.locator('#support-illustration svg').count(),2);assert.equal(await page.locator('#support-illustration .teaching-action').count(),2);const boxes=await page.locator('#support-illustration .teaching-card').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,bottom:r.bottom,width:r.width}}));if((await page.viewportSize()).width<=540){assert.ok(boxes[1].y>=boxes[0].bottom,'mobile illustrations must stack');assert.ok(boxes.every(b=>b.width>0&&b.x+b.width<=390),'mobile diagram overflow');}await fit(page);await page.locator('#target-next').click();assert.equal(await page.locator('#support-illustration svg').count(),0);assert.equal(await page.locator('#support-illustration-toggle').getAttribute('aria-expanded'),'false');await page.locator('#target-prev').click();await page.locator('#support-illustration-toggle').click();await page.locator('#base-next').click();assert.equal(await page.locator('#support-illustration svg').count(),0);await page.locator('#base-prev').click();await page.locator('#detail-research > summary').click();await page.locator('#decision-mode').selectOption('aligned');await waitText(page,'#decision-result','NO TRADE');await page.locator('#zone-mode').selectOption('above');await waitText(page,'#zone-result','NO TRADE');await page.locator('#wall-mode').selectOption('synthetic');await waitText(page,'#wall-source','SYNTHETIC EXAMPLE');const decisionBefore=await page.locator('#decision-ladder-amount').textContent();await page.locator('#payoff-range-choice').click();await waitText(page,'#payoff-metrics','710');await waitText(page,'#payoff-cost','Includes 10 estimated costs per strategy unit; break-even and P/L are net of those costs.');assert.ok(await page.locator('#payoff-cost').isVisible());await waitText(page,'#payoff-teaching-gate','rich relative IV');assert.equal(await page.locator('#payoff-range-choice').getAttribute('aria-pressed'),'true');await page.locator('#payoff-expansion-choice').click();await waitText(page,'#payoff-teaching-gate','both premiums and costs');assert.equal(await page.locator('#payoff-mode').inputValue(),'long_straddle');assert.equal(await page.locator('#payoff-chart').count(),1);assert.equal(await page.locator('#decision-ladder-amount').textContent(),decisionBefore);assert.match(await page.locator('#payoff-teaching-gate').textContent(),/SYNTHETIC · NO TRADE/);await fit(page);
   await page.locator('#tab-tradefinder').click();
   assert.deepEqual(await page.locator('#dashboard-tabs button').allTextContents(),['Greeks','Decisions','Trade']);assert.equal(await page.locator('#analysis-modes').isVisible(),false);assert.equal(await page.locator('#panel-tradefinder #strategy-auto').count(),1);
   const strategyTables=JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json')));
   await waitText(page,'#strategy-auto-status','atnaujinta automatiškai');
   if(strategyTables.version===2){const prior=await page.locator('#base-date').inputValue(),asof=strategyTables.adaptive.as_of;await page.locator('#base-date').selectOption(asof);await waitText(page,'#trade-current-research','Tyrimui, ne signalas');const earlier=await page.locator('#base-date option').first().getAttribute('value');if(earlier!==asof){await page.locator('#base-date').selectOption(earlier);await waitText(page,'#trade-current-research','atranka: N/A');assert.doesNotMatch(await page.locator('#trade-current-research').textContent(),/DTE mediana/);}await page.locator('#base-date').selectOption(prior);}
   assert.equal(await page.locator('#strategy-research-archive, #strategy-archive, #strategy-auto-rows, #simple-details').count(),0);
   if(strategyTables.version===2){await page.locator('#base-date').selectOption(strategyTables.adaptive.as_of);await waitText(page,'#strategy-families','Tirtas laikymas');await waitText(page,'#simple-action','Sandorio nėra');assert.equal(await page.locator('#strategy-families .strategy-row:visible').count(),strategyTables.adaptive.strategies.length);}
   else await waitText(page,'#strategy-families','Naujos adaptacinės atrankos suvestinės dar nėra');
   assert.equal(await page.locator('#strategy-auto details').count(),0);
   assert.doesNotMatch(await page.locator('#strategy-auto').innerText(),/Kita sesija|2–4 sav\.|4–8 sav\.|SHA|provider|UW/);
   assert.equal(await page.locator('#strategy-auto input').count(),0);
   await fit(page);
   await openAnalysis(page,'history');assert.equal(await page.locator('#tab-greeks').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#analysis-modes').isVisible(),false);assert.equal(await page.locator('#daily-box').isVisible(),true);assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-greeks').isVisible(),true);assert.equal(await page.locator('#strategy-auto').isVisible(),false);
   const originalDate=await page.locator('#base-date').inputValue();
   for(const [key,series] of Object.entries(dailyTables.series)){
    await page.locator('#base-date').selectOption(series.at(-1)[0]);
    await page.locator('#daily-series').selectOption(key);
    await waitText(page,'#daily-span',series.at(-1)[0]);
    assert.equal(await page.locator('#daily-values div').count(),key.endsWith('_flow')?3:6);
    if(!key.endsWith('_flow')){
     await page.locator('#daily-expiry').selectOption('');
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
   await page.locator('#base-date').selectOption('2026-12-01');await page.locator('#target-date').fill('2026-12-02');assert.equal(await page.locator('#base-date').inputValue(),'2026-12-01');assert.equal(await page.locator('#daily-box').isVisible(),true);assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-greeks').isVisible(),true);await fit(page);
   await page.locator('#base-date').selectOption(latest);assert.equal(await page.locator('#daily-box').isVisible(),true);assert.equal(await page.locator('#panel-flow').isVisible(),true);assert.equal(await page.locator('#panel-greeks').isVisible(),true);assert.equal(await page.locator('#analysis-modes').isVisible(),false);await fit(page);
   assert.equal(await page.locator('#replay-open').isVisible(),false);assert.equal(await page.locator('#replay-view').isVisible(),false);assert.equal(await page.locator('#rp04-view').isVisible(),false);assert.equal(await page.locator('#spxw-local-view').isVisible(),false);assert.equal(await page.locator('input[type=file], textarea').count(),0);assert.equal(await page.locator('#daily-box').isVisible(),true);await fit(page);
   assert.equal(await page.locator('#panel-vix').isVisible(),false);await fit(page);
   assert.deepEqual(errors,[]);
   await page.route('**/data/model-latest.json',r=>r.fulfill({status:503,body:'Unavailable'}));
   // A dated model is an independent valid fallback; simulate an outage of both endpoints.
   await page.route('**/data/model-detail/*.json',r=>r.fulfill({status:503,body:'Unavailable'}));
   let releaseEmpty;const delayedEmpty=new Promise(resolve=>{releaseEmpty=resolve;});
   await page.route('**/data/forward-bases.json',async r=>{await delayedEmpty;await r.fulfill({contentType:'application/json',body:JSON.stringify({...JSON.parse(forward),bases:[]})});});
   await page.reload();await waitText(page,'#base-status','Loading GitHub forward data');
   assert.equal(await page.locator('#base-date').isDisabled(),true);assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
   releaseEmpty();await waitText(page,'#base-status','No reconstructed dates in this aggregate');assert.equal(await page.locator('#expiry-chart rect').count(),0);
   await page.locator('#base-prev').click();await waitText(page,'#base-status','No reconstructed dates in this aggregate');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
   await page.unroute('**/data/forward-bases.json');await page.reload();await waitText(page,'#daily-state','GitHub');await page.locator('#base-date').selectOption(actual.at(-1).date);await waitText(page,'#base-status','reconstructed dates');
   await page.route('**/data/forward-detail.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#daily-state','GitHub');await page.locator('#base-date').selectOption(actual.at(-1).date);await waitText(page,'#base-status','reconstructed dates');await page.locator('#chart-mode-live').click();await waitText(page,'#quantity-source','Quantity N/A');assert.equal(await page.locator('#quantity-chart .quantity-row').count(),0);await waitText(page,'#target-center','NET');await page.locator('#chart-mode-expiry').click();assert.ok(await page.locator('#expiry-chart rect').count()>0);await fit(page);await page.locator('#tab-tradefinder').click();await waitText(page,'#trade-coverage','Detail unavailable');assert.equal(await page.locator('#trade-net').textContent(),'');assert.equal(await page.locator('#trade-graph').isVisible(),false);await fit(page);
   await page.unroute('**/data/forward-detail.json');await page.reload();await waitText(page,'#daily-state','GitHub');await page.locator('#base-date').selectOption(actual.at(-1).date);await waitText(page,'#base-status','reconstructed dates');await page.locator('#chart-mode-live').click();await waitText(page,'#quantity-source','option contracts');assert.ok(await page.locator('#quantity-chart .quantity-row').count()>0);await fit(page);await page.locator('#tab-tradefinder').click();await waitText(page,'#trade-coverage','computed endpoint');await page.locator('#trade-graph').waitFor({state:'visible'});assert.equal(await page.locator('#trade-graph').isVisible(),true);await fit(page);

   await page.route('**/data/flows.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.route('**/data/forward-bases.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#base-status','Forward data unavailable');await waitText(page,'#status','HTTP 503');assert.equal(await page.locator('#expiry-chart rect').count(),0);await page.locator('#base-prev').click();await waitText(page,'#base-status','Forward data unavailable');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});

test('DVS025a real mobile/desktop exact historical series, prefix, coverage and loading states',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/?legacy=1';
  const original=JSON.parse(fs.readFileSync(path.join(root,'data/daily.json')));
  for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
   const context=await browser.newContext(opts);
   try{
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);await waitText(page,'#daily-state','GitHub');await page.waitForFunction(d=>document.querySelector('#base-date').value===d,[...dates,...actual.map(x=>x.date),...Object.values(original.series).flatMap(s=>s.map(r=>r[0]))].sort().at(-1));
    await openAnalysis(page,'history');
    // Exact signed SPY model (not the existing volume-only series), real missing newest values.
    const spy=JSON.parse(fs.readFileSync(path.join(root,'data/spy-model-daily.json'))),spyIndex=JSON.parse(fs.readFileSync(path.join(root,'data/model-levels-index.json')));
    await waitText(page,'#daily-coverage-list','SPY · modelis');
    await page.locator('#base-date').selectOption('2026-12-29');await page.locator('#daily-series').selectOption('SPY');
    await waitText(page,'#daily-info','SPY · modelis');const spyRow=spy.rows.find(r=>r[0]==='2026-12-29');
    assert.equal(await page.locator('#daily-values > div').count(),7);assert.match(await page.locator('#daily-values').textContent(),/Gamma · \+1 % linijinė/);
    await waitText(page,'#bench-context','Charm · elapsed 24h');assert.equal(await page.locator('#daily-expiry option').count(),spyRow[10].length+1);
    const e=spyIndex.entries.find(e=>e.series==='SPY'&&e.dates.includes('2026-12-29'));
    const part=JSON.parse(fs.readFileSync(path.join(root,e.file))),g=part.rows.find(r=>r[0]==='2026-12-29');
    await waitText(page,'#daily-levels','Visi '+g[2].length+' lygiai');assert.equal(await page.locator('#daily-levels > div').count(),2);await fit(page);
    const rates=JSON.parse(fs.readFileSync(path.join(root,'data/spy-rate-repricing.json')));
    for(const day of ['2026-12-30','2026-12-31']){
      await page.locator('#base-date').selectOption(day);const r=rates.rows.find(x=>x[0]===day),stale=r[1]==='one_calendar_day_stale_sensitivity';
      await waitText(page,'#daily-meta',stale?'vieną dieną senesnė prielaida':'ankstesnės dienos palūkanų kontekstas');assert.equal(await page.locator('#base-date').inputValue(),day);
      assert.equal(await page.locator('#daily-values > div > b').filter({hasText:'N/A'}).count(),0);
      assert.match(await page.locator('#daily-values').textContent(),new RegExp(r[5][3][2]+'/'+r[5][1]+' kontr.'));
      assert.equal(await page.locator('#daily-expiry option').count(),r[5][10].length+1);
      await waitText(page,'#daily-levels','Visi '+r[6][2].length+' lygiai');
      assert.ok(await page.locator('#daily-plot rect[data-rate-mode="'+r[1]+'"]').count());
      if(stale){assert.ok(await page.locator('#daily-plot rect[data-rate-mode="'+r[1]+'"][stroke="#f5c46b"]').count());await waitText(page,'#daily-span','geltonas kontūras');}
      await waitText(page,'#bench-context',stale?'senesnė prielaida':'palūkanų kontekstas');await fit(page);
    }
    await page.locator('#base-date').selectOption('2026-12-29');assert.doesNotMatch(await page.locator('#daily-meta').textContent(),/prielaida|palūkanų kontekstas/);assert.equal(await page.locator('#daily-plot rect[data-rate-mode]').count(),0);
    // Independent rate source outage keeps frozen original N/A and exact date/expiry.
    await page.route('**/data/spy-rate-repricing.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#daily-coverage-list','SPY · modelis');await openAnalysis(page,'history');await page.locator('#base-date').selectOption('2026-12-31');await page.locator('#daily-series').selectOption('SPY');
    await waitText(page,'#daily-meta','Trūksta palūkanų konteksto');assert.equal(await page.locator('#daily-values > div > b').filter({hasText:'N/A'}).count(),7);assert.equal(await page.locator('#base-date').inputValue(),'2026-12-31');assert.equal(await page.locator('#daily-expiry option').count(),36);await waitText(page,'#daily-levels','Visi 467 lygiai');await fit(page);await page.unroute('**/data/spy-rate-repricing.json');
    await page.locator('#daily-series').selectOption('SPY_flow');assert.equal(await page.locator('#daily-values > div').count(),3);assert.equal(await page.locator('#daily-levels > div').count(),0);
    // Exact 2024 date, deliberately unavailable SPY series. No silent newest/root fallback.
    const d=original.series.SPX24[0][0], next=original.series.SPX24[1][0];
    await page.locator('#base-date').selectOption(d);
    await page.locator('#daily-series').selectOption('SPX24');
    await waitText(page,'#daily-info','1 ses. iki pasirinktos datos');
    assert.equal(await page.locator('#daily-series').inputValue(),'SPX24');
    assert.equal(await page.locator('#target-date').inputValue(),original.series.SPX24[0][1]);
    assert.equal(await page.locator('#daily-info').textContent(),d+' · SPX · 2024 modelis · 1 ses. iki pasirinktos datos');
    assert.equal(await page.locator('#daily-plot [data-daily-day]').count(),1);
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
    await page.locator('#base-date').selectOption(d);await page.locator('#daily-series').selectOption('SPX24');await page.locator('#daily-expiry').selectOption('');await page.locator('#daily-metric').selectOption('GEX');
    const before=await page.locator('#daily-plot').innerHTML();
    const appended=structuredClone(original);appended.series.SPY_flow.push(['2099-12-31',1,2,3]);if(appended.version===3)appended.expiry_days.SPY_flow.push(['2099-12-31',[1,15]]);
    let response={status:200,body:JSON.stringify(appended)};
    await page.route('**/data/daily.json',r=>r.fulfill({status:response.status,contentType:'application/json',body:response.body}));
    await page.reload();await waitText(page,'#daily-state','ne rinkos data');await page.waitForFunction(()=>document.querySelector('#base-date').value==='2099-12-31');
    await openAnalysis(page,'history');await page.locator('#base-date').selectOption(d);await page.locator('#daily-series').selectOption('SPX24');await page.locator('#daily-expiry').selectOption('');await page.locator('#daily-metric').selectOption('GEX');
    assert.equal(await page.locator('#daily-plot').innerHTML(),before);assert.doesNotMatch(await page.locator('#daily-info').textContent(),/2099/);assert.doesNotMatch(await page.locator('#daily-span').textContent(),/2099/);
    await page.locator('#daily-coverage > summary').click();await waitText(page,'#daily-coverage-list','SPY · modelis');assert.equal(await page.locator('#daily-coverage-list li').count(),6);
    await waitText(page,'#daily-coverage-list','2099-12-31');assert.match(await page.locator('#daily-coverage-list').textContent(),/SPXW · modelis.*SPY · sandorių kiekiai.*SPXW · sandorių kiekiai/);await fit(page);
    await page.locator('#daily-coverage > summary').click();
    // Auto selection preserves date too.
    await page.locator('#daily-series').selectOption('');assert.equal(await page.locator('#base-date').inputValue(),d);
    assert.equal(await page.locator('#daily-series').inputValue(),'');await waitText(page,'#daily-info','SPX · 2024 modelis');
    response={status:503,body:'Unavailable'};await page.route('**/data/spy-model-daily.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();await waitText(page,'#daily-state','Bandysime dar kartą');
    assert.equal(await page.locator('#daily-series').isDisabled(),true);assert.equal(await page.locator('#daily-content').isVisible(),false);assert.equal(await page.locator('#daily-coverage').isVisible(),false);
    assert.deepEqual(errors,[]);
   }finally{await context.close();}
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});


test('DVS028d real historical same-generation selection, isolation and exact target',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/?legacy=1';
  const historical=JSON.parse(fs.readFileSync(path.join(root,'data/model-detail/2026-12-24.json'))),latest=JSON.parse(fs.readFileSync(path.join(root,'data/model-detail/2026-12-31.json')));
  assert.equal(historical.generation_start,latest.generation_start);
  assert.deepEqual([historical.expiry_schedule.supplied_rows,historical.strikes.length,historical.expiries.length,historical.endpoints.length],[8688,611,20,12]);
  assert.deepEqual([latest.expiry_schedule.supplied_rows,latest.strikes.length,latest.expiries.length,latest.endpoints.length],[8800,612,20,12]);
  for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
   const context=await browser.newContext(opts);
   try{
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    let release,seen;const delayed=new Promise(r=>release=r),started=new Promise(r=>seen=r);
    await page.route('**/data/model-detail/2026-12-24.json',async r=>{seen();await delayed;await r.continue();});
    await page.goto(url);await waitText(page,'#daily-state','GitHub');await waitText(page,'#base-status','2026-12-31 · pilnas SPX modelio pjūvis');
    assert.equal(await page.locator('#base-date').inputValue(),'2026-12-31');
    await openAnalysis(page,'history');assert.equal(await page.locator('#daily-box').isVisible(),true);assert.ok(await page.locator('#daily-plot').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'daily first chart below fold');
    await page.locator('#target-date').fill('2027-02-19');await waitText(page,'#target-range','/8800 supplied rows modeled');
    await page.locator('#base-date').selectOption('2026-12-24');await started;
    await waitText(page,'#base-status','Ankstesnis archyvinis modelis');
    await page.locator('#base-date').selectOption('2026-12-31');await waitText(page,'#base-status','2026-12-31 · pilnas SPX modelio pjūvis');
    const response=page.waitForResponse(r=>r.url().endsWith('/data/model-detail/2026-12-24.json'));release();await response;
    assert.equal(await page.locator('#base-date').inputValue(),'2026-12-31');assert.equal(await page.locator('#target-date').inputValue(),'2027-02-19');await waitText(page,'#target-range','/8800 supplied rows modeled');
    await page.locator('#base-date').selectOption('2026-12-24');await waitText(page,'#base-status','2026-12-24 · pilnas SPX modelio pjūvis nuo 2025-01-02 · 12');
    assert.equal(await page.locator('#target-date').inputValue(),'2027-02-19');await waitText(page,'#target-range','/8688 supplied rows modeled');
    await page.locator('#daily-expiry').selectOption('');await waitText(page,'#daily-levels','Visi 611 lygiai');assert.equal(await page.locator('#daily-expiry option').count(),21);
    await page.locator('#chart-mode-levels').click();await page.locator('#strike-all').click();await waitText(page,'#strike-source','2026-12-24 · 611 strike lygių · modelis nuo 2025-01-02');assert.ok(await page.locator('#strike-chart rect').count()>0);await fit(page);
    await page.locator('#target-date').fill('2027-01-15');await waitText(page,'#target-range','/8688 supplied rows modeled');await page.locator('#chart-mode-gex').click();await waitText(page,'#gex-calendar-source','modelis nuo 2025-01-02 · 2026-12-24');assert.ok(await page.locator('#gex-calendar-chart rect').count()>0);
    await page.locator('#chart-mode-expiry').click();await waitText(page,'#expiry-source','2026-12-24');assert.ok(await page.locator('#expiry-chart rect').count()>0);
    await page.locator('#daily-expiry').selectOption('2028-01-21');assert.equal(await page.locator('#target-date').inputValue(),'2028-01-21');await waitText(page,'#target-status','not calculated');assert.equal(await page.locator('#target-center').textContent(),'N/A');await fit(page);
    // The old archived strike path has Feb18 at the same clock/spot; that
    // must not be used by current-generation Dec24. Use only its own daily path.
    await page.locator('#tab-tradefinder').click();await page.locator('#target-date').fill('2026-12-28');
    const next=historical.daily_path.intervals.find(r=>r.kind==='session_close');
    await waitText(page,'#trade-net','NET '+money(next.modeled_total.center_usd)+'m');await waitText(page,'#trade-coverage','daily path');
    await page.locator('#target-date').fill('2027-02-18');await waitText(page,'#trade-coverage','Pasirinkto tikslo intervalas N/A');assert.equal(await page.locator('#trade-net').textContent(),'');assert.equal(await page.locator('#trade-graph').isVisible(),false);
    await openAnalysis(page,'history');await page.locator('#base-date').selectOption('2026-12-31');await waitText(page,'#base-status','2026-12-31 · pilnas SPX modelio pjūvis');await page.locator('#daily-expiry').selectOption('');await waitText(page,'#daily-levels','Visi 612 lygiai');assert.equal(await page.locator('#target-date').inputValue(),'2027-02-18');await fit(page);
    // Reject a wrong-date payload even though the other day is valid; retain
    // exact selected daily/group source and distinctly labeled older archive.
    await page.unroute('**/data/model-detail/2026-12-24.json');
    await page.route('**/data/model-detail/2026-12-24.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(latest)}));
    await page.reload();await waitText(page,'#base-status','2026-12-31 · pilnas SPX modelio pjūvis');
    await page.locator('#base-date').selectOption('2026-12-24');await waitText(page,'#base-status','Ankstesnis archyvinis modelis · 2026-12-24');
    await page.locator('#daily-expiry').selectOption('');await waitText(page,'#daily-levels','Visi 611 lygiai');assert.equal(await page.locator('#base-date').inputValue(),'2026-12-24');assert.doesNotMatch(await page.locator('#base-status').textContent(),/pilnas SPX modelio pjūvis/);await fit(page);assert.deepEqual(errors,[]);
   }finally{await context.close();}
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});


test('Combined SPX chart-first mobile and desktop exact actual expiry and SPY trade separation',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/';
 for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
   const context=await browser.newContext(opts);try{
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date('2027-01-02T12:00:00Z'));await page.goto(url);
    await waitText(page,'#cs-coverage','2026-12-31');assert.equal(await page.locator('#cs-coverage').textContent(),'2026-12-31');await waitText(page,'#cs-expiry-range','55 galiojimų');assert.equal(await page.locator('#target-date').inputValue(),'2027-01-04');await waitText(page,'#cs-selected','2 220,19');assert.equal(await page.locator('#tab-greeks').textContent(),'SPX');assert.equal(await page.locator('#daily-box').isVisible(),false);assert.equal(await page.locator('#combined-spx-view').isVisible(),true);assert.match(await page.locator('#cs-total').textContent(),/1.?993,41/);assert.ok(await page.locator('#cs-price-chart path').count()>0);assert.ok(await page.locator('#cs-map [data-cs-expiry]').count()===61*8);const mapRows=await page.locator('#cs-map text').allTextContents();assert.ok(mapRows.includes('7115')&&mapRows.includes('7415'));assert.equal(await page.locator('#cs-map-note').isVisible(),false);assert.equal(await page.locator('#cs-map-note').textContent(),'');await waitText(page,'#cs-day-title','2027-01-04');assert.equal(await page.locator('#cs-day-chart [data-surface-row]').count(),41*14);assert.match(await page.locator('#cs-day-gradient').getAttribute('href'),/^data:image\/png/);assert.equal(await page.locator('#cs-day-chart').getAttribute('viewBox'),'0 0 600 586');assert.equal(await page.locator('#cs-day-gradient').getAttribute('height'),'520');assert.equal(await page.locator('#cs-day-chart').getAttribute('data-range-mode'),'model');assert.ok(await page.locator('#cs-day-chart text[x="525"]').count()===9);assert.match(await page.locator('#cs-day-readout').textContent(),/309,84/);await page.locator('#cs-day-controls [data-day-metric="1"]').click();assert.equal(await page.locator('#cs-day-chart [data-surface-row]').count(),41*13);assert.equal(await page.locator('#cs-day-chart [data-surface-column="1"]').count(),0);assert.match(await page.locator('#cs-day-readout').textContent(),/09:30–10:00.*1,37/);assert.match(await page.locator('#cs-day-overnight').textContent(),/364,46/);assert.equal(await page.locator('#cs-day-overnight').isVisible(),true);
    await page.locator('#cs-day-controls [data-day-metric="2"]').click();await waitText(page,'#cs-day-legend','IV +1 pp');assert.equal(await page.locator('#cs-day-chart rect[fill="url(#day-uncertain)"]').count(),41*14);
    assert.deepEqual(await page.locator('#cs-day-controls button:visible').allTextContents(),['Gamma','Charm','Vanna']);assert.equal(await page.locator('#cs-day-controls [data-day-metric="3"]').count(),0);
    await page.locator('#cs-day-controls [data-day-metric="0"]').click();assert.equal(await page.locator('#cs-day-overnight').isVisible(),false);assert.equal(await page.locator('#cs-day-chart [data-surface-row]').count(),41*14);assert.ok(await page.locator('#cs-history-chart [data-cs-day]').count()===30);
    assert.equal(await page.locator('#cs-observed-price').count(),0);
    // Exact historical strike marginals are available even without a strike×expiry grid.
    for(const [d,basis] of [['2025-01-02','standard'],['2026-12-17','combined'],['2026-12-30',fs.existsSync(path.join(root,'data/spx-anchor-key-levels/2026-12-30.json'))?'anchor':'standard']]){
     await page.locator('#base-date').selectOption(d);
     await page.locator('#cs-price-chart[data-level-date="'+d+'"][data-level-basis="'+basis+'"] [data-gex-level]').first().waitFor({state:'attached'});
     assert.equal(await page.locator('#cs-price-chart [data-gex-level]').count(),3);
     assert.doesNotMatch(await page.locator('#cs-levels').textContent(),/N\/A/);
    }
    const openingCount=d=>{const f=path.join(root,'data/spx-opening/'+d+'.json');return fs.existsSync(f)&&Number.isFinite(JSON.parse(fs.readFileSync(f)).opening[1])?1:0;};
    const dec7Points=12+openingCount('2026-12-07'),nov6Points=13+openingCount('2026-11-06');
    if(openingCount('2026-12-31')){
     await page.locator('#base-date').selectOption('2026-12-30');await waitText(page,'#cs-day-title','2026-12-31');await waitText(page,'#cs-day-legend','atidarymas');const anchorGridExists=fs.existsSync(path.join(root,'data/spx-anchor-expiry-levels/2026-12-30.json'));await page.locator('#cs-map[data-map-date="2026-12-30"][data-map-basis="'+(anchorGridExists?'anchor':'standard')+'"] [data-cs-expiry]').first().waitFor({state:'attached'});if(!anchorGridExists)assert.match(await page.locator('#cs-map-note').textContent(),/1 šaltinis/);
     await page.locator('#cs-day-controls [data-day-metric="1"]').click();
     const firstMark=page.locator('#cs-observed-price .cs-observed-mark').first();
     assert.equal(await firstMark.getAttribute('cx'),'9.00');assert.equal(await page.locator('#cs-day-chart').getAttribute('data-range-mode'),'observed');const low=Number(await page.locator('#cs-day-chart').getAttribute('data-price-low')),high=Number(await page.locator('#cs-day-chart').getAttribute('data-price-high'));assert.ok(low<7230.41&&high>7312.50&&high-low<150);assert.match(await firstMark.locator('title').textContent(),/09:30 \(pirma minutė\).*7.?312/);assert.equal(await page.locator('#cs-observed-price').getAttribute('data-points'),'14');
     await page.locator('#cs-day-controls [data-day-metric="0"]').click();await fit(page);
    }
    // A verified common-reference grid carries the exact selected-date
    // GEX pair even though the immutable incompatible daily row remains null.
    for(const d of ['2026-12-23','2026-12-21']){
     const gridPath=path.join(root,'data/spx-anchor-expiry-levels/'+d+'.json');
     if(!fs.existsSync(gridPath))continue;
     const surface=JSON.parse(fs.readFileSync(path.join(root,'data/spx-day-surface/'+d+'.json'))),fmtM=x=>(x/1e6).toLocaleString('lt-LT',{maximumFractionDigits:2}),want=fmtM(surface.basis.gex_usd[0])+' mln. USD',radius='± '+fmtM(surface.basis.gex_usd[1]);
     await page.locator('#cs-metric').selectOption('GEX');await page.locator('#base-date').selectOption(d);
     await page.locator('#cs-map[data-map-date="'+d+'"][data-map-basis="anchor"] [data-cs-expiry]').first().waitFor({state:'attached'});
     await waitText(page,'#cs-total > div:first-child b',want);assert.equal(await page.locator('#cs-total > div:first-child small').textContent(),radius);assert.equal(await page.locator('#cs-coverage').textContent(),d+' · GEX/DEX');assert.equal(await page.locator('#cs-total > div:nth-child(2) b').textContent(),'N/A mln. USD');
     await page.locator('#cs-metric').selectOption('DEX');await waitText(page,'#cs-map-title','DEX');assert.equal(await page.locator('#cs-map').getAttribute('data-map-basis'),'anchor');
     await page.locator('#cs-metric').selectOption('Gamma');await waitText(page,'#cs-map-title','Gamma');assert.notEqual(await page.locator('#cs-map').getAttribute('data-map-basis'),'anchor');assert.equal(await page.locator('#cs-total > div:first-child b').textContent(),want);await fit(page);
     await page.locator('#cs-metric').selectOption('GEX');
    }
    await page.locator('#base-date').selectOption('2026-12-10');await waitText(page,'#cs-coverage','2026-12-10');
    if(!fs.existsSync(path.join(root,'data/spx-anchor-expiry-levels/2026-12-10.json'))){assert.equal(await page.locator('#cs-total > div:first-child b').textContent(),'N/A mln. USD');assert.match(await page.locator('#cs-coverage').textContent(),/Greeks N\/A/);}
    await page.locator('#base-date').selectOption('2026-12-04');await waitText(page,'#cs-day-title','2026-12-07');await waitText(page,'#cs-day-legend','SPX kaina');if(dec7Points>12)await waitText(page,'#cs-day-legend','atidarymas');
    assert.equal(await page.locator('#cs-observed-price').getAttribute('data-points'),String(dec7Points));assert.equal(await page.locator('#cs-observed-price .cs-observed-mark').count(),dec7Points);
    await page.locator('#target-date').fill('2026-12-18');await waitText(page,'#cs-day-title','Kita sesija · 2026-12-07');assert.equal(await page.locator('#cs-observed-price').getAttribute('data-points'),String(dec7Points));assert.equal(await page.locator('#target-date').inputValue(),'2026-12-18');
    await page.locator('#target-date').fill('2026-12-07');await waitText(page,'#cs-day-title','Dienos vaizdas · 2026-12-07');
    const realized=JSON.parse(fs.readFileSync(path.join(root,'data/spx-realized-path/2026-12-07.json')));assert.equal(realized.bins[0][1],null);
    assert.ok((await page.locator('#cs-observed-line').getAttribute('d')).startsWith('M'));assert.equal(await page.locator('#cs-day-chart [data-surface-row]').count(),41*14);
    await page.locator('#cs-day-controls [data-day-metric="1"]').click();assert.equal(await page.locator('#cs-observed-price').getAttribute('data-points'),String(dec7Points));assert.equal(await page.locator('#cs-day-chart [data-surface-row]').count(),41*13);await fit(page);
    await page.locator('#cs-day-controls [data-day-metric="0"]').click();await page.locator('#base-date').selectOption('2026-11-05');await page.locator('#target-date').fill('2026-11-06');await waitText(page,'#cs-day-title','Dienos vaizdas · 2026-11-06');await waitText(page,'#cs-day-legend','SPX kaina');if(nov6Points>13)await waitText(page,'#cs-day-legend','atidarymas');assert.equal(await page.locator('#cs-observed-price').getAttribute('data-points'),String(nov6Points));await page.locator('#base-date').selectOption('2026-12-31');await waitText(page,'#cs-day-title','2027-01-04');assert.equal(await page.locator('#cs-observed-price').count(),0);await waitText(page,'#cs-expiry-range','55 galiojimų');
    await page.locator('#cs-expiry-chart [data-cs-expiry="2027-01-04"]').click();await waitText(page,'#cs-selected','2 220,19');assert.equal(await page.locator('#target-date').inputValue(),'2027-01-04');assert.ok(await page.locator('#cs-strike-list > div').count()>0);const first=await page.locator('#cs-strike-list').textContent();
    await page.locator('#target-date').fill('2027-01-15');await waitText(page,'#cs-selected','1 989,57');assert.equal(await page.locator('#target-date').inputValue(),'2027-01-15');await waitText(page,'#cs-day-title','Kita sesija · 2027-01-04');assert.notEqual(await page.locator('#cs-strike-list').textContent(),first);await fit(page);
    // Exact expiry profile never silently switches to the sum of all expiries.
    const map=page.locator('#cs-map'),profile=map.locator('[data-map-profile-strike]'),grid=map.locator('[data-cs-expiry]');
    await waitText(page,'#cs-map [data-map-profile-header]','GEX · 01-15');assert.equal(await map.locator('[data-map-expiry-header]').textContent(),'Galiojimai 8/55');assert.equal(await map.locator('[data-map-selected-expiry]').getAttribute('data-map-selected-expiry'),'2027-01-15');
    await page.locator('#target-date').fill('2027-02-19');await waitText(page,'#cs-map [data-map-profile-header]','GEX · 02-19');assert.ok(await profile.count()>0);assert.equal(await map.locator('[data-map-selected-expiry]').getAttribute('data-map-selected-expiry'),'2027-02-19');
    await page.locator('#target-date').fill('2027-02-11');await waitText(page,'#cs-map [data-map-profile-header]','GEX · N/A');assert.equal(await profile.count(),0);assert.equal(await map.locator('[data-map-selected-expiry]').count(),0);assert.equal(await grid.count(),61*8);assert.equal(await map.locator('[data-map-expiry-header]').textContent(),'Galiojimai 8/55');await fit(page);
    await map.locator('[data-cs-expiry="2027-01-04"]').first().click();await waitText(page,'#cs-map [data-map-profile-header]','GEX · 01-04');assert.equal(await page.locator('#target-date').inputValue(),'2027-01-04');assert.ok(await profile.count()>0);
    await page.locator('#cs-metric').selectOption('DEX');await waitText(page,'#cs-map [data-map-profile-header]','DEX · 01-04');await page.locator('#cs-metric').selectOption('GEX');await waitText(page,'#cs-map [data-map-profile-header]','GEX · 01-04');await fit(page);
    await page.locator('#tab-tradefinder').click();assert.equal(await page.locator('#combined-spx-view').isVisible(),false);assert.equal(await page.locator('#panel-tradefinder').isVisible(),true);assert.equal(await page.locator('#panel-simple').isVisible(),true);
    assert.deepEqual(await page.locator('#dashboard-tabs button:visible').allTextContents(),['SPX','Trade']);
    const strategies=JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json')));
    if(strategies.version===2){await page.locator('#base-date').selectOption(strategies.adaptive.as_of);await waitText(page,'#simple-action','Sandorio nėra');await waitText(page,'#simple-public-results',strategies.adaptive.available+'/'+strategies.adaptive.expected+' istorinių sesijų');assert.equal(await page.locator('#strategy-families .strategy-row').count(),strategies.adaptive.strategies.length);await waitText(page,'#simple-model-context','SPY dienos modelis:');await fit(page);
     const earlier=await page.locator('#base-date option').first().getAttribute('value');await page.locator('#base-date').selectOption(earlier);await waitText(page,'#simple-action','Nepakanka duomenų');assert.equal(await page.locator('#simple-public-results').textContent(),'');assert.equal(await page.locator('#strategy-families .strategy-row').count(),0);await page.locator('#base-date').selectOption(strategies.adaptive.as_of);await waitText(page,'#simple-action','Sandorio nėra');}
    await page.locator('#tab-greeks').click();assert.equal(await page.locator('#combined-spx-view').isVisible(),true);assert.equal(await page.locator('#panel-tradefinder').isVisible(),false);
    await page.locator('#base-date').selectOption('2024-12-31');await waitText(page,'#cs-coverage','nepilna aprėptis 1/2');await waitText(page,'#cs-expiry-range','galiojimų');await fit(page);assert.deepEqual(errors,[]);
   }finally{await context.close();}
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});

test('Trade unified mobile and desktop, automatic exact-date research and source outage',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{browser=await chromium.launch({headless:true});const url='http://127.0.0.1:'+server.address().port+'/';
 const strategy=JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json')));assert.equal(strategy.version,2);const a=strategy.adaptive;
 for(const opts of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{viewport:{width:1365,height:768}}]){
  const context=await browser.newContext(opts);
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);await waitText(page,'#strategy-auto-status','atnaujinta automatiškai');
   await page.waitForFunction(d=>Array.from(document.querySelector('#base-date').options).some(o=>o.value===d),a.as_of);
   await page.locator('#base-date').selectOption(a.as_of);
   await page.locator('#tab-tradefinder').click();await waitText(page,'#simple-action','Sandorio nėra');
   assert.deepEqual(await page.locator('#dashboard-tabs button:visible').allTextContents(),['SPX','Trade']);
   assert.equal(await page.locator('#panel-simple').isVisible(),true);assert.equal(await page.locator('#strategy-auto').isVisible(),true);
   assert.equal(await page.locator('#combined-spx-view').isVisible(),false);assert.equal(await page.locator('#panel-tradefinder .trade-finder').isVisible(),false);
   await waitText(page,'#simple-public-results',a.available+'/'+a.expected+' istorinių sesijų');assert.equal(await page.locator('#strategy-families .strategy-row').count(),a.strategies.length);
   assert.equal(await page.locator('#strategy-families .strategy-row:visible').count(),a.strategies.length);
   assert.equal(await page.locator('#strategy-auto details, #strategy-archive, #strategy-research-archive').count(),0);
   assert.doesNotMatch(await page.locator('#strategy-auto').innerText(),/Kita sesija|2–4 sav\.|4–8 sav\./);
   assert.ok(await page.locator('#strategy-auto').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'strategy results should start in first screen');
   assert.ok(await page.locator('#strategy-auto').evaluate(e=>e.compareDocumentPosition(document.querySelector('#risk-lab'))&Node.DOCUMENT_POSITION_FOLLOWING),'strategies precede risk');
   for(const r of a.strategies){const card=page.locator('.strategy-variant[data-family="'+r.family+'"][data-side="'+r.side+'"]');assert.equal(await card.count(),1);assert.equal(await card.getAttribute('data-status'),r.status);assert.match(await card.innerText(),/Laikymas/);assert.match(await card.innerText(),/DTE mediana/);assert.match(await card.innerText(),/Nuosmukis/);assert.match(await card.innerText(),/Kainų poros/);}
   for(const group of await page.locator('.strategy-family').all()){const positions=await group.locator('.strategy-variant').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right}}));if(positions.length===2){assert.equal(positions[0].y,positions[1].y);assert.ok(positions[0].right<=positions[1].x);}}

   await waitText(page,'#simple-model-context','SPY dienos modelis:');assert.equal(await page.locator('input[type=file]').count(),0);
   assert.ok(await page.locator('#simple-action').evaluate(e=>e.getBoundingClientRect().top<innerHeight),'decision should be visible before charts');
   await fit(page);const earlier=await page.locator('#base-date option').first().getAttribute('value');
   await page.locator('#base-date').selectOption(earlier);await waitText(page,'#simple-action','Nepakanka duomenų');assert.equal(await page.locator('#simple-public-results').textContent(),'');assert.equal(await page.locator('#strategy-families .strategy-row').count(),0);
   await page.locator('#base-date').selectOption(a.as_of);await waitText(page,'#simple-action','Sandorio nėra');
   await page.route('**/data/strategy-results.json',r=>r.fulfill({status:503,body:'Unavailable'}));await page.reload();
   await waitText(page,'#strategy-auto-status','nepasiekiama');await page.locator('#tab-tradefinder').click();await waitText(page,'#simple-reason','suvestinė nepasiekiama');assert.equal(await page.locator('#strategy-families .strategy-row').count(),0);
   await page.unroute('**/data/strategy-results.json');await page.reload();await waitText(page,'#strategy-auto-status','atnaujinta automatiškai');await page.locator('#base-date').selectOption(a.as_of);await page.locator('#tab-tradefinder').click();await waitText(page,'#simple-action','Sandorio nėra');assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});

test('Observed SPX path rejects future/misaligned samples and splits missing bins',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8');
 const valid=src.slice(src.indexOf(' function validObservedPath'),src.indexOf(' function fetchObservedPath'));
 const line=src.slice(src.indexOf(' function observedLine'),src.indexOf(' const dayGradientCache'));
 let now=Date.parse('2027-01-02T12:00:00Z');
 class Clock extends Date{static now(){return now;}}
 const fn=vm.runInNewContext(valid+line+';({validObservedPath,validOpening,observedLine})',{Date:Clock,n:Number.isFinite,eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b),fmt:String});
 const s=JSON.parse(fs.readFileSync(path.join(root,'data/spx-day-surface/2026-12-04.json'))),p=JSON.parse(fs.readFileSync(path.join(root,'data/spx-realized-path/2026-12-07.json')));
 assert.equal(fn.validObservedPath(p,s),true);assert.equal(fn.validObservedPath({...p,session:'2026-12-08'},s),false);
 const x=JSON.parse(JSON.stringify(p));x.bins[5][1]=null;assert.equal(fn.validObservedPath(x,s),true);
 const markup=fn.observedLine(x,s,false,9,510/14,v=>v);assert.equal((/id="cs-observed-line" d="([^"]+)"/.exec(markup)[1].match(/M/g)||[]).length,2);
 assert.match(markup,/data-points="11"/);assert.match(markup,/pointer-events="none"/);
 const opening={schema_version:1,kind:'public_spx_opening_minute',session:s.session,unit:'SPX index points',source_basis:'first eligible observation in opening minute',opening:[s.times[1],7300]};
 assert.equal(fn.validOpening(opening,s),true);assert.equal(fn.validOpening({...opening,session:'2026-12-08'},s),false);
 const openMarkup=fn.observedLine(p,s,true,9,510/13,v=>v,opening);
 assert.match(openMarkup,/data-points="13"/);assert.match(openMarkup,/id="cs-observed-line" d="M9\.00 7300\.00/);assert.match(openMarkup,/09:30 \(pirma minutė\)/);
 const bad=JSON.parse(JSON.stringify(p));bad.bins[1][0]=bad.bins[0][0];assert.equal(fn.validObservedPath(bad,s),false);
 now=Date.parse('2026-12-07T18:00:00Z');assert.equal(fn.validObservedPath(p,s),false);
});

test('SPX anchor schema preserves exact original parity and discrete expiry colours',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8');
 const valid=src.slice(src.indexOf(' function validDaySurface'),src.indexOf(' function fetchDay'));
 const gradient=src.slice(src.indexOf(' function dayRGB'),src.indexOf(' function renderDay'));
 const clone=x=>JSON.parse(JSON.stringify(x));
 let rgba;
 const doc={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>{rgba=im.data}}),toDataURL:()=> 'data:image/png;base64,fixture'})};
 const f=vm.runInNewContext(valid+gradient+';({validDaySurface,dayGradient,dayRGB})',{n:Number.isFinite,eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b),dayNames:['Gamma','Charm','Vanna','Expiry'],Date,document:doc,dayGradientCache:new Map()});
 const p=JSON.parse(fs.readFileSync(path.join(root,'data/spx-day-surface/2026-12-31.json'))),
    row=JSON.parse(fs.readFileSync(path.join(root,'data/spx-combined.json'))).rows.find(r=>r[0]===p.date);
 assert.equal(f.validDaySurface(p,row),true);
 // Synthetic shape exercising the newly supported repriced schema only, not a real market result.
 const r=clone(row);r[4]='incompatible';r[6]=[null,null,false];
 const base=p.cells[20][0][0].map(v=>v*1e6),q=clone(p);
 q.schema_version=2;q.coverage='SPX anchor; both roots repriced; partial inferred inventory';
 q.basis={anchor:'SPX',original_spots:[p.spot,p.spot-2],root_gex_usd:[base,[0,0]],root_dex_usd:[[2,1],[3,2]],gex_usd:base,dex_usd:[5,3]};
 assert.equal(f.validDaySurface(q,r),true);
 const wrong=clone(q);wrong.basis.gex_usd[0]+=100000;assert.equal(f.validDaySurface(wrong,r),false);
 const wrongSpot=clone(q);wrongSpot.basis.original_spots[1]-=100;assert.equal(f.validDaySurface(wrongSpot,r),false);
 assert.equal(f.validDaySurface(p,r),false);assert.equal(f.validDaySurface(q,row),false);
 // Even though Expiry has no visible control, full model data is retained.
 assert.deepEqual(p.metrics,['Gamma','Charm','Vanna','Expiry']);
 assert.equal(p.cells.flatMap(a=>a.slice(1)).filter(c=>c[3][0]===0&&c[3][1]===0).length,533);
 assert.equal(p.cells.flatMap(a=>a.slice(1)).filter(c=>c[3][1]>0&&Math.abs(c[3][0])<=c[3][1]).length,41);
 // January 4 actual Expiry is zero through 15:30; no event colour may smear into that cell.
 for(let k=0;k<4;k++){assert.deepEqual(Array.from(f.dayRGB(-10,10,k)),[195,50,62]);assert.deepEqual(Array.from(f.dayRGB(10,10,k)),[18,180,132]);assert.deepEqual(Array.from(f.dayRGB(0,10,k)),[19,29,44]);}
 const scale=Math.max(...p.cells.flatMap(a=>a.slice(1).map(c=>Math.abs(c[3][0]))));
 f.dayGradient(p,3,1,scale);
 const px=(x,y)=>Array.from(rgba.slice(4*(y*510+x),4*(y*510+x)+3));
 assert.deepEqual(px(473,260),Array.from(f.dayRGB(0,scale,3)));
 assert.notDeepEqual(px(474,260),Array.from(f.dayRGB(0,scale,3)));
});

test('Historical key levels use exact strike partitions and never mix incompatible roots',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8');
 const block=src.slice(src.indexOf(' const keyGenerations='),src.indexOf(' function price(prefix'));
 const idx=JSON.parse(fs.readFileSync(path.join(root,'data/model-levels-index.json'))),daily=JSON.parse(fs.readFileSync(path.join(root,'data/spx-combined.json'))).rows;
 const keyCache=new Map(),anchorKeyCache=new Map(), dayCache=new Map();
 const f=vm.runInNewContext(block+';({validKeyIndex,validKeyPartition,mergeKeyRows,keyLevels})',{
   n:Number.isFinite,day:x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b),
   keys:['gex','dex','gamma_price_only','charm_time_only','vanna_iv_only','total_joint'],keyIndex:idx.entries,keyCache,anchorKeyCache,dayCache,validDaySurface:()=>true});
 assert.equal(f.validKeyIndex(idx),true);
 const load=(d,rootName)=>{const e=idx.entries.find(x=>x.series===rootName&&x.dates.includes(d));const p=JSON.parse(fs.readFileSync(path.join(root,e.file)));assert.equal(f.validKeyPartition(p,e),true);keyCache.set(e.sha256,p);return p.rows.find(x=>x[0]===d);};
 const a=daily.find(x=>x[0]==='2026-12-30'),b=daily.find(x=>x[0]==='2026-12-17'),c=daily.find(x=>x[0]==='2025-01-02');
 const thirty=load(a[0],'SPX');load(a[0],'SPXW');let result=f.keyLevels(a,null);assert.equal(result.basis,'standard');assert.deepEqual(JSON.parse(JSON.stringify(result.points)),JSON.parse(JSON.stringify(f.mergeKeyRows([thirty]))));
 const standard=load(b[0],'SPX'),weekly=load(b[0],'SPXW');result=f.keyLevels(b,null);assert.equal(result.basis,'combined');assert.deepEqual(JSON.parse(JSON.stringify(result.points)),JSON.parse(JSON.stringify(f.mergeKeyRows([standard,weekly]))));
 const older=load(c[0],'SPX');result=f.keyLevels(c,null);assert.equal(result.basis,'standard');assert.deepEqual(JSON.parse(JSON.stringify(result.points)),JSON.parse(JSON.stringify(f.mergeKeyRows([older]))));
 const unavailable=daily.find(x=>x[0]==='2025-02-04');assert.equal(f.keyLevels(unavailable,null).basis,'missing');
 const exactAnchor={schema_version:2,basis:{gex_usd:[9,7]}},level={schema_version:1,kind:'public_spx_anchor_key_levels',date:a[0],session:a[3],as_of:a[2],spot:a[1],unit_usd:1,root_count:2,rows:[[7300,9,7]]};
 dayCache.set(a[0],exactAnchor);anchorKeyCache.set(a[0],level);assert.equal(f.keyLevels(a,null).basis,'anchor');
 anchorKeyCache.set(a[0],{...level,date:b[0]});assert.equal(f.keyLevels(a,null).basis,'standard');
});


test('Historical price viewport uses actual observations with padding and preserves future model range',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8');const fn=vm.runInNewContext(src.slice(src.indexOf(' function dayPriceRange'),src.indexOf(' function renderDay'))+';dayPriceRange',{n:Number.isFinite});
 const p=JSON.parse(fs.readFileSync(path.join(root,'data/spx-day-surface/2026-12-30.json'))),o=JSON.parse(fs.readFileSync(path.join(root,'data/spx-realized-path/2026-12-31.json'))),op={opening:[p.times[1],7312.5]};
 const full=fn(p,null,null),past=fn(p,o,op);assert.equal(full.dynamic,false);assert.equal(past.dynamic,true);assert.ok(past.lo<7230.41&&past.hi>7312.5&&past.hi-past.lo<150);assert.equal(past.ticks.length,9);assert.ok(past.hi-past.lo<full.hi-full.lo);
 const outside=fn(p,{bins:[[p.times[2],8000],[p.times[3],8010]]},null);assert.ok(outside.lo<8000&&outside.hi>8010&&outside.lo>full.modelHi);assert.equal(fn(p,{bins:[[p.times[2],null]]},null).dynamic,false);
});


test('Exact historical root grid fallback preserves basis and merges only compatible roots',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p)));
 const idx=read('data/expiry-strikes-index.json'),daily=read('data/spx-combined.json'),r=daily.rows.find(x=>x[0]==='2026-12-30'),e=idx.entries.find(x=>x.series==='SPX'&&x.date===r[0]),standard=read(e.file),w=idx.entries.find(x=>x.series==='SPXW'&&x.date===r[0]),weekly=read(w.file),rootGridCache=new Map([[e.sha256,standard],[w.sha256,weekly]]);
 const val=src.slice(src.indexOf(' function validDoc'),src.indexOf(' async function fetchJSON')),part=src.slice(src.indexOf(' function validRootGridIndex'),src.indexOf(' function cards'));
 const f=vm.runInNewContext(val+part+';({validRootGridIndex,validRootGrid,rootGridDoc})',{n:Number.isFinite,day:x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b),keys:['gex','dex','gamma_price_only','charm_time_only','vanna_iv_only','total_joint'],keyGenerations:{SPX:'2025-01-02',SPX24:'2024-02-02',SPXW:'2026-03-19'},rootGridIndex:idx.entries,rootGridCache});
 assert.equal(f.validRootGridIndex(idx),true);assert.equal(f.validRootGrid(standard,e,r),true);assert.equal(f.validRootGrid({...standard,date:'2026-12-29'},e,r),false);const single=f.rootGridDoc(r);assert.equal(single.source_count,1);assert.equal(single.expiries.length,standard.expiries.length);assert.equal(f.rootGridDoc({...r,0:'2026-12-17'}),null);
 const m=[...r];m[4]='matched';const joined=f.rootGridDoc(m);assert.equal(joined.source_count,2);assert.ok(joined.expiries.length>standard.expiries.length);assert.ok(joined.expiries.every(e=>e[1]===e[8].reduce((s,x)=>s+x[1],0)));
});


test('Anchored GEX/DEX expiry grid validates modeled count and exact strike marginals',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p))),s=read('data/spx-day-surface/2026-12-30.json'),r=read('data/spx-combined.json').rows.find(x=>x[0]===s.date),k=read('data/spx-anchor-key-levels/2026-12-30.json');
 const p={schema_version:1,kind:'public_spx_anchor_expiry_levels',date:r[0],session:r[3],as_of:r[2],spot:r[1],root_count:2,unit_usd:1,metrics:['gex','dex'],modeled_rows:s.modeled_rows,expiries:[['2027-01-15',s.modeled_rows,s.basis.gex_usd,s.basis.dex_usd,k.rows.map((x,i)=>[x[0],i===0?s.modeled_rows-k.rows.length+1:1,[x[1],x[2]],i===0?s.basis.dex_usd:[0,0]])]]};
 const a=src.slice(src.indexOf(' function validAnchorKeys'),src.indexOf(' function keyLevels'));const f=vm.runInNewContext(a+';({validAnchorGrid,anchorGridDoc,anchorGexPair})',{n:Number.isFinite,day:x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b),validDaySurface:()=>true,dayCache:new Map([[r[0],s]]),anchorKeyCache:new Map([[r[0],k]]),anchorGridCache:new Map([[r[0],p]])});
 assert.equal(f.validAnchorGrid(p,r,s,k),true);assert.equal(f.anchorGridDoc(r,0).coverage,'anchor');assert.equal(f.anchorGridDoc(r,2),null);assert.deepEqual(Array.from(f.anchorGexPair(r)),s.basis.gex_usd);assert.equal(f.anchorGexPair({...r,0:'2026-12-29'}),null);let matched=r.slice();matched[4]='matched';assert.equal(f.anchorGexPair(matched),null);assert.deepEqual(r[6],[null,null,false]);const bad=JSON.parse(JSON.stringify(p));bad.expiries[0][4][0][2][0]+=100;assert.equal(f.validAnchorGrid(bad,r,s,k),false);assert.equal(f.validAnchorGrid({...p,date:'2026-12-29'},r,s,k),false);p.expiries[0][4][0][2][0]+=100;assert.equal(f.anchorGexPair(r),null);
});


 test('Position map exact reported expiry scope and missing target',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(root,'spx-overview.js'),'utf8'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p))),d=read('data/spx-combined/2026-12-31-matched.json'),r=read('data/spx-combined.json').rows.find(x=>x[0]===d.date);
 let selected='2027-01-04';const nodes={map:{innerHTML:'',dataset:{},setAttribute(){},removeAttribute(){}},'map-title':{},'map-note':{}};const f=vm.runInNewContext(src.slice(src.indexOf(' function positionMap'),src.indexOf(' function strike('))+';positionMap',{q:x=>nodes[x],labels:['GEX','DEX','Gamma','Charm','Vanna','Hedge'],target:()=>selected,fmt:String});const map=nodes.map;
 f(d,r,0);assert.match(map.innerHTML,/GEX · 01-04/);assert.match(map.innerHTML,/Galiojimai 8\/55/);assert.match(map.innerHTML,/data-map-selected-expiry="2027-01-04"/);assert.match(map.innerHTML,/data-map-profile-strike=/);const jan=map.innerHTML;
 selected='2027-02-19';f(d,r,0);assert.match(map.innerHTML,/GEX · 02-19/);assert.match(map.innerHTML,/data-map-selected-expiry="2027-02-19"/);assert.notEqual(map.innerHTML,jan);
 selected='2027-02-11';f(d,r,0);assert.match(map.innerHTML,/GEX · N\/A/);assert.doesNotMatch(map.innerHTML,/data-map-profile-strike=|data-map-selected-expiry=/);assert.equal((map.innerHTML.match(/data-cs-expiry=/g)||[]).length,488);
 selected='2027-01-04';f(d,r,1);assert.match(map.innerHTML,/DEX · 01-04/);assert.match(map.innerHTML,/data-map-profile-strike=/);f(null,r,0);assert.equal(map.innerHTML,'');assert.equal(map.dataset.mapDate,undefined);
 });
