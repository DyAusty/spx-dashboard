// F07.02: actual Chromium layout and interaction regression against checked-out public files.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'index.html'));
const json=fs.readFileSync(path.join(root,'data/flows.json'));
const dates=JSON.parse(json).rows.map(r=>r.date).sort();
const example=JSON.parse(index.toString('utf8').match(/const forwardFixture=(\{[^\n]+\});/)[1]);
const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(p==='/') {res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(index);}
  else if(p==='/data/flows.json') {res.writeHead(200,{'content-type':'application/json'});res.end(json);}
  else {res.writeHead(404);res.end();}
});
async function waitText(page,selector,substring){
  await page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,substring]);
}
async function layout(page,label){
  const dims=await page.evaluate(()=>{
    const root=document.documentElement;
    const rects=[...document.querySelectorAll('main, main > section, main .detail-group section, #cards article, #scenario, #forward-file, #decision-mode, #zone-mode, #wall-mode, #vol-mode, #payoff-mode')].map(e=>{
      const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};
    });
    const table=document.querySelector('.scroll');
    return {viewport:root.clientWidth,scrollWidth:root.scrollWidth,
      panelsFit:rects.every(r=>r.width>0&&r.left>=-1&&r.right<=root.clientWidth+1),
      tableWidth:table.clientWidth,tableScrollWidth:table.scrollWidth};
  });
  assert.ok(dims.scrollWidth<=dims.viewport+1,label+' horizontal page overflow: '+JSON.stringify(dims));
  assert.equal(dims.panelsFit,true,label+' panels exceed viewport: '+JSON.stringify(dims));
  console.log(label+' layout '+JSON.stringify(dims));
  return dims;
}
test('real Chromium mobile and desktop dashboard: data, responsive layout, controls, fallback',async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({headless:true});
    const url='http://127.0.0.1:'+server.address().port+'/';
    for(const configuration of [
      {label:'mobile',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},
      {label:'desktop',viewport:{width:1365,height:768},isMobile:false,hasTouch:false,deviceScaleFactor:1}
    ]){
      const {label,...opts}=configuration;
      const context=await browser.newContext(opts);
      try{
        const page=await context.newPage();
        const errors=[],requests=[];page.on('pageerror',err=>errors.push(err.message));page.on('request',req=>requests.push(req.url()));
        await page.goto(url);
        await waitText(page,'#status','Historical JSON loaded');
        assert.equal(await page.locator('#scenario option').count(),dates.length);
        await waitText(page,'#session-detail',dates.at(-1));
        assert.equal(await page.locator('.detail-group[open]').count(),0,'details closed by default');
        await page.locator('#scenario').selectOption({label:'2026-12-01'});
        await waitText(page,'#session-detail','2026-12-01');
        await waitText(page,'#overview-context','5 earlier');
        await waitText(page,'#overview-scenarios','Above prior range');
        await waitText(page,'#overview-scenarios','Below prior range');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
        for(const id of ['detail-forward','detail-hedging','detail-research','detail-history'])await page.locator('#'+id+' > summary').click();
        const dims=await layout(page,label);
        if(label==='mobile'){
          assert.ok(dims.tableScrollWidth>dims.tableWidth,'wide scenario table must scroll within panel');
          assert.ok(await page.locator('.forward-panel .scroll').evaluate(e=>{e.scrollLeft=e.scrollWidth;return e.scrollLeft>0;}),'forward table cannot scroll');
          assert.ok(await page.locator('#ranges').evaluate(e=>{const sc=e.closest('.scroll');sc.scrollLeft=sc.scrollWidth;return sc.scrollLeft>0;}),'historical table cannot scroll');
        }
        await page.locator('#scenario').selectOption({label:dates[0]});
        await waitText(page,'#session-detail',dates[0]);
        await page.locator('#forward-demo').click();
        await waitText(page,'#forward-source','BUILT-IN SYNTHETIC');
        const expiryFixture={schema_version:1,kind:'spx_expiry_base_hedge_release_schedule',visibility:'private_only',as_of:'2027-01-04T22:00:00+00:00',spot_ref:100,scope:'standard SPX only, inferred positions, zero initial inventory',unit:'USD SPX-equivalent notional, positive BUY / negative SELL',interpretation:'base hedge release by expiry if positions stay open; not actual settlement orders or timing',unknown_bounds:'conditional unknown side on modeled supplied rows, not confidence intervals',supplied_rows:3,unmapped_settlement_rows:1,unmapped_abs_signed_qty:0,unmapped_unknown_qty:1,directional_action:'NO TRADE',buckets:[{settlement:'2027-01-15T14:30:00+00:00',supplied_rows:1,modeled_rows:1,unmodeled_rows:0,coverage_status:'complete_supplied_rows',modeled_base_hedge_release:{center_usd:1000000,unknown_radius_usd:200000,low_usd:800000,high_usd:1200000},full_release_usd:1000000,unmodeled_reasons:{}},{settlement:'2027-02-19T14:30:00+00:00',supplied_rows:1,modeled_rows:1,unmodeled_rows:0,coverage_status:'complete_supplied_rows',modeled_base_hedge_release:{center_usd:-2000000,unknown_radius_usd:3000000,low_usd:-5000000,high_usd:1000000},full_release_usd:-2000000,unmodeled_reasons:{}}]};
        const beforeImport=requests.length;
        await page.locator('#expiry-file').setInputFiles({name:'expiry.txt',mimeType:'text/plain',buffer:Buffer.from(JSON.stringify(expiryFixture))});
        await waitText(page,'#expiry-source','LOCAL PRIVATE EXPIRY SCHEDULE');
        await waitText(page,'#expiry-comment','SELL');
        assert.ok(await page.locator('#expiry-chart rect').count()===2);
        assert.equal(requests.length,beforeImport);
        await page.locator('#expiry-clear').click();
        // Test fake private envelope contains only the invented fixture; never actual data.
        const fake={...example,data_basis:'archive_proxy',visibility:'private_only'};
        await page.locator('#forward-file').setInputFiles({name:'forward.txt',mimeType:'text/plain',buffer:Buffer.from(JSON.stringify(fake))});
        await waitText(page,'#forward-source','LOCAL PRIVATE MODEL RESULT');
        await waitText(page,'#forward-summary','2027-01-15T14:30:00+00:00');
        await page.locator('.forward-request summary').click();
        await page.locator('#forward-target').fill('2027-01-11T18:17:00Z');
        await waitText(page,'#forward-request-status','NOT CALCULATED');
        await waitText(page,'#forward-summary','2027-01-15T14:30:00+00:00');
        await layout(page,label+' private local import');
        assert.equal(requests.length,beforeImport,'local private import must not issue requests');
        assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
        await page.locator('#forward-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...fake,contracts:['forbidden']}))});
        await waitText(page,'#forward-source','Local file rejected');
        assert.equal(await page.locator('#forward-summary').textContent(),'');
        assert.equal(requests.length,beforeImport);
        await page.locator('#forward-paste').fill(JSON.stringify(fake));
        await page.locator('#forward-load-paste').click();
        await waitText(page,'#forward-source','validated pasted JSON');
        assert.equal(await page.locator('#forward-paste').inputValue(),'');
        assert.equal(requests.length,beforeImport);
        await page.locator('#forward-clear').click();
        await waitText(page,'#forward-source','No result loaded');
        await page.locator('#decision-mode').selectOption('aligned');
        await waitText(page,'#decision-result','NO TRADE');
        await page.locator('#zone-mode').selectOption('above');
        await waitText(page,'#zone-result','NO TRADE');
        await page.locator('#wall-mode').selectOption('synthetic');
        await waitText(page,'#wall-source','SYNTHETIC EXAMPLE');
        await waitText(page,'#wall-metrics','96.91');
        assert.equal(await page.locator('#wall-charts svg').count(),2);
        await page.locator('#vol-mode').selectOption('mixed');
        await waitText(page,'#vol-result','Index: Upward · VX: Backwardation');
        assert.equal(await page.locator('#vol-charts svg').count(),2);
        await page.locator('#vol-mode').selectOption('missing');
        await waitText(page,'#vol-result','Index: Unavailable · VX: Unavailable');
        await page.locator('#payoff-mode').selectOption('iron_condor');
        await waitText(page,'#payoff-metrics','710');
        await layout(page,label+' selected scenarios');
        assert.deepEqual(errors,[]);
        // Simulate failed refresh; preserve dated fallback and working session selection.
        await page.route('**/data/flows.json',route=>route.fulfill({status:503,body:'Unavailable'}));
        await page.reload();
        await waitText(page,'#status','Refresh unavailable; using embedded historical snapshot');
        for(const id of ['detail-forward','detail-hedging','detail-research','detail-history'])await page.locator('#'+id+' > summary').click();
        await waitText(page,'#status','HTTP 503');
        assert.equal(await page.locator('#scenario option').count(),dates.length);
        await page.locator('#scenario').selectOption({label:dates[0]});
        await waitText(page,'#session-detail',dates[0]);
        await layout(page,label+' fallback');
        assert.deepEqual(errors,[]);
      } finally{await context.close();}
    }
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});
