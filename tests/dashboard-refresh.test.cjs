// F07.02: dependency-free regression for the actual inline dashboard script.
// Run: node --test tests/dashboard-refresh.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const data=JSON.parse(fs.readFileSync(path.join(root,'data/flows.json'),'utf8'));
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function chooseAnalysis(n,mode){n['#tab-greeks'].click();n['#analysis-mode'].value=mode;n['#analysis-mode'].change();}
function setup(publicData,volData,detailData,strikeFetch,gexFetch,grossFetch,flipFetch,surfaceFetch,charmFetch,vannaFetch){
  const nodes=Object.fromEntries(['#global-head','#analysis-modes','#analysis-mode',...['view','file','digest','load','clear','source','status','period','rows','compare','notes','spy-controls','spy-next','spy-2_4w','spy-4_8w','spy-open'].map(k=>'#rp04-'+k),...['view','file','digest','load','clear','clock','status','chart','summary','caption'].map(k=>'#spxw-local-'+k),...['open','exit','view','history','file','day','time','status','prefix','source','context','prev','next','play','reset','chart','chart-message',...['box','long','short','skip','state','form','trade-fields','skip-fields','setup','reason','invalidation','stop','target','slip','fee','skip-reason','risk','freeze','record','result','result-detail','detail-wrap','journal-wrap','journal'].map(k=>'paper-'+k)].map(k=>'#replay-'+k),'#base-prev','#base-next','#target-prev','#target-next','#target-date','#target-status','#target-center','#target-range','#selected-interval','#chart-mode-gex','#chart-mode-charm','#chart-mode-vanna',...['title','mode-wrap','charm-wrap','charm-scope','charm-detail','charm-partition','view','source','summary','status','chart','band','mode','base-wrap','base-only','band-wrap','surface-paging','surface-prev','surface-next','surface-page'].map(k=>'#gex-calendar-'+k),'#chart-mode-session','#chart-mode-expiry','#chart-mode-trades','#chart-mode-live','#chart-mode-levels',...['view','title','source','summary','detail','caption','focus','reset','chart','live','trades','gex','dex','flow','heat','expiry-select','all','target'].map(k=>'#strike-'+k),'#quantity-view','#quantity-chart','#quantity-source','#quantity-summary','#quantity-comment','#quantity-title','#session-view','#expiry-view','#session-chart','#session-source','#session-comment','#session-expiry-details','#session-expiry-text','#session-expiry-summary','#evaluation-window','#evaluation-status','#expiry-gross-status','#expiry-legend','#expiry-bounds','#bench-window','#bench-context','#bench-rows','#base-date','#base-status','#greek-chart','#greek-caption','#detail-research','#support-illustration-toggle','#support-illustration',...['all','next','swing24','swing48','base','coverage','net','range','check','graph','action','endpoint','endpoint-wrap'].map(k=>'#trade-'+k),'#simple-groups','#simple-details','#simple-detail-context','#simple-detail-match','#simple-detail-record','#simple-detail-back',...['action','mode','time','reason','next','file','clear','import-status'].map(k=>'#simple-'+k),...['simple','flow','greeks','vix','decision','history','tradefinder'].flatMap(k=>['#tab-'+k,'#panel-'+k]),'#expiry-file','#expiry-clear','#expiry-paste','#expiry-load-paste','#expiry-source','#expiry-chart','#expiry-comment','#overview-spot','#overview-move','#overview-price-chart','#overview-reason','#overview-context','#overview-scenarios','#forward-paste','#forward-load-paste','#forward-file','#forward-demo','#forward-clear','#forward-source','#forward-summary','#forward-coverage','#forward-ranges','#forward-asof','#forward-target','#forward-spot','#forward-iv','#forward-request-status','#scenario','#status','#session-detail','#coverage-warning','#coverage-counts','#coverage-detail',...['date','amount','interval','range','coverage','status','action','reason'].map(k=>'#decision-ladder-'+k),'#decision-mode','#decision-source','#decision-summary','#decision-evidence','#decision-result','#zone-mode','#zone-source','#zone-metrics','#zone-diagram','#zone-result','#wall-mode','#wall-source','#wall-metrics','#wall-charts','#vol-mode','#vol-source','#vol-charts','#vol-result','#payoff-range-choice','#payoff-expansion-choice','#payoff-teaching-gate','#payoff-mode','#payoff-context','#payoff-legs','#payoff-metrics','#payoff-cost','#payoff-chart','#cards','#ranges','#chart'].map(k=>[k,{
    textContent:'',innerHTML:'',value:'',options:[],disabled:true,
    replaceChildren(){this.options=[]},add(o){this.options.push(o)},
    addEventListener(ev,fn){this[ev]=fn},setAttribute(k,v){this[k]=v}
  }]));
  let resolve,reject;
  const pending=new Promise((yes,no)=>{resolve=yes;reject=no});
  const timers=new Map();let tid=0;
  const context={setInterval:fn=>{timers.set(++tid,fn);return tid},clearInterval:id=>timers.delete(id),crypto:require('node:crypto').webcrypto,TextDecoder,TextEncoder,document:{querySelector:s=>nodes[s]},Option:function(text,value){this.text=text;this.value=value},fetch:url=>url==='data/vanna-surface.json'?(vannaFetch?vannaFetch():Promise.reject(Error('vanna unavailable'))):url==='data/charm-surface.json'?(charmFetch?charmFetch():Promise.reject(Error('charm unavailable'))):url==='data/gamma-surface.json'?(surfaceFetch?surfaceFetch():Promise.reject(Error('surface unavailable'))):url==='data/gamma-flip.json'?(flipFetch?flipFetch():Promise.reject(Error('flip unavailable'))):url==='data/expiry-gross.json'?(grossFetch?grossFetch():Promise.reject(Error('gross unavailable'))):url==='data/gex-calendar.json'?(gexFetch?gexFetch():Promise.reject(Error('GEX not configured'))):url.startsWith('data/strike')?(strikeFetch?strikeFetch(url):Promise.reject(Error('strike test not configured'))):url==='data/forward-detail.json'?(detailData===undefined?new Promise(()=>{}):detailData==='fail'?Promise.resolve({ok:false,status:503}):Promise.resolve({ok:true,json:async()=>detailData})):url==='data/vol-context.json'?(volData===undefined?new Promise(()=>{}):Promise.resolve({ok:true,json:async()=>volData})):url==='data/forward-bases.json'?(publicData===undefined?new Promise(()=>{}):Promise.resolve({ok:true,json:async()=>publicData})):pending};
  vm.runInNewContext(script,context);
  const sel=nodes['#scenario'];
  return {
    sel,nodes,rpLoad:(f,d)=>context.loadRP04(f,d),rpClear:()=>context.clearRP04(),rpValidate:p=>context.validateRP04(p),spxwLoad:(f,d)=>context.loadSPXWLocal(f,d),spxwClear:()=>context.clearSPXWLocal(),spxwValidate:(p,d)=>context.validateSPXWLocal(p,d),renderSimpleGroups:f=>context.renderSimpleGroups(f),loadSimpleFile:f=>context.loadSimpleFile(f),clearSimpleFile:()=>context.clearSimpleFile(),openSimpleDetail:p=>context.openSimpleDetail(p),expiryGrossMember:(w,p)=>context.expiryGrossMember(w,p),paperFreeze:()=>context.paperFreeze(),paperOutcome:(s,r,c)=>context.paperOutcome(s,r,c),paperRecords:()=>vm.runInNewContext('Array.from(paperSessions.values()).flatMap(s=>Array.from(s.records.values()))',context),paperRecord:(s,r)=>context.paperRecord(s,r),paperSession:()=>vm.runInNewContext('paperSession(replaySelected(),replayCursor(replaySelected()))',context),setDigest:f=>{context.replayDigest=f},tickReplay(){for(const fn of [...timers.values()])fn()},timerCount(){return timers.size}, validateReplay:e=>context.validateReplay(e), replayFile:f=>context.loadReplayFile(f),
    renderLadder(day,b,chosen){context.renderDecisionLadder(day,b,chosen)},
    researchRows(asOf,intervals,mode){return Array.from(context.researchRows(asOf,intervals,mode))},
    selectResearchEndpoint(rows,requested){return context.selectResearchEndpoint(rows,requested)},
    swingSources(asOf,daily,entry,mode){return Array.from(context.swingSources(asOf,daily,entry,mode))},
    nextSessionStatus(total,count){return context.nextSessionStatus(total,count)},
    tradeKnownGross(total){return context.tradeKnownGross(total)},
    drawTradeInterval(row,path){return context.drawTradeInterval(row,path)},
    validateLatestModel(p){return context.validateLatestModel(p)},
    validateStrikeIndex(p){return context.validateStrikeIndex(p)},
    groupedStrikeExposure(p,expiry,mode){return Array.from(context.groupedStrikeExposure(p,expiry,mode))},
    heatmapCells(p){return context.heatmapCells(p)},
    validateStrikeBase(p,b){return context.validateStrikeBase(p,b)},
    validateStrikeInterval(p,e,t,b){return context.validateStrikeInterval(p,e,t,b)},
    groupedStrikeInterval(b,p,e){return Array.from(context.groupedStrikeInterval(b,p,e))},
    choose(i){sel.value=i;sel.change()},
    setDailyDates(dates){context.incomingDaily=dates;vm.runInNewContext("dailyFeed={dates:new Set(incomingDaily),target:()=>'',tag:()=> 'daily',selectedLabel:()=> 'daily',show:()=>{}};initBase()",context)},
    async ok(payload){resolve({ok:true,json:async()=>payload});await new Promise(setImmediate)},
    async http(code){resolve({ok:false,status:code});await new Promise(setImmediate)},
    async fail(){reject(Error('offline'));await new Promise(setImmediate)}
  };
}
test('real historical JSON loads sorted sessions and updates selected cards',async()=>{
  const x=setup();
  await x.ok({rows:data.rows.slice().reverse()});
  assert.equal(x.sel.options.length,data.rows.length);
  assert.match(x.nodes['#status'].textContent,/Historical JSON loaded/);
  const dates=data.rows.map(r=>r.date).sort();
  assert.match(x.nodes['#session-detail'].textContent,new RegExp(dates.at(-1)));
  x.choose(0);
  assert.match(x.nodes['#session-detail'].textContent,new RegExp(dates[0]));
  assert.match(x.nodes['#status'].textContent,/Historical JSON loaded/);
});
test('empty, invalid, duplicate, HTTP or offline refresh preserves fallback and source label',async()=>{
  const inputs=[[],{},[data.rows[0],data.rows[0]],'http','offline'];
  for(const payload of inputs){
    const x=setup();
    if(payload==='http') await x.http(500);
    else if(payload==='offline') await x.fail();
    else await x.ok(Array.isArray(payload)?{rows:payload}:payload);
    assert.ok(x.sel.options.length>0);
    assert.equal(x.sel.disabled,false);
    assert.match(x.nodes['#status'].textContent,/Refresh unavailable/);
    x.choose(0);
    assert.match(x.nodes['#status'].textContent,/Refresh unavailable/);
  }
});
test('default latest moves to newly added date, manual selection retained',async()=>{
  const newer={...data.rows.at(-1),date:'2099-12-31',next_session:null}; // synthetic only
  const payload={rows:[...data.rows,newer]};
  const a=setup();await a.ok(payload);
  assert.match(a.nodes['#session-detail'].textContent,/2099-12-31/);
  const b=setup();b.choose(0);
  const chosen=b.sel.options[0].text;
  await b.ok(payload);
  assert.match(b.nodes['#session-detail'].textContent,new RegExp(chosen));
});
test('missing or malformed numeric values render N/A and true zero remains numeric',async()=>{
  const x=setup();
  await x.ok({rows:[{...data.rows[0],gamma:null,charm:'invalid',vanna:0}]});
  const cards=x.nodes['#cards'].innerHTML;
  assert.equal((cards.match(/N\/A/g)||[]).length,2);
  assert.match(cards,/0\.0M/);
  assert.doesNotMatch(x.nodes['#chart'].innerHTML,/NaN/);
});

test('actual historical ranges show both-sided uncertainty and explicit scenario direction',async()=>{
  const x=setup();await x.ok(data);
  assert.match(x.nodes['#coverage-warning'].textContent,/3 of 3 scenario ranges touch or cross zero/);
  assert.equal((x.nodes['#ranges'].innerHTML.match(/BUY or SELL possible/g)||[]).length,3);
  assert.equal((x.nodes['#ranges'].innerHTML.match(/class="interval"/g)||[]).length,3);
  assert.match(x.nodes['#cards'].innerHTML,/Gamma · spot \+1%/);
  assert.match(x.nodes['#cards'].innerHTML,/Modeled center: BUY/);
});
test('conditional one-sided ranges, zero-touch and missing bounds never masquerade as robust direction',async()=>{
  const x=setup();const row={...data.rows[0],gamma:2e6,gamma_low:1e6,gamma_high:3e6,charm:-2e6,charm_low:-3e6,charm_high:-1e6,vanna:1e6,vanna_low:0,vanna_high:2e6};
  await x.ok({rows:[row]});
  const ranges=x.nodes['#ranges'].innerHTML;
  assert.match(ranges,/BUY only within range/);
  assert.match(ranges,/SELL only within range/);
  assert.match(ranges,/Zero also possible/);
  assert.match(x.nodes['#coverage-warning'].textContent,/1 of 3/);
  const y=setup();await y.ok({rows:[{...row,gamma_low:null,charm_low:0,vanna:0,vanna_low:0,vanna_high:0}]});
  assert.equal((y.nodes['#ranges'].innerHTML.match(/Range unavailable/g)||[]).length,2);
  assert.match(y.nodes['#ranges'].innerHTML,/Zero within model/);
  assert.equal((y.nodes['#ranges'].innerHTML.match(/class="interval"/g)||[]).length,1);
  assert.match(y.nodes['#coverage-warning'].textContent,/2 scenario range\(s\) unavailable/);
});

test('0DTE scope and missing coverage remain explicit; selected date updates quantity breakdown',async()=>{
  assert.match(html,/0DTE-only inventory and intraday updates/);
  assert.match(html,/Not separately available/);
  assert.match(html,/SPXW weekly \/ daily expirations/);
  assert.match(html,/Starting inventory before archive/);
  const x=setup();await x.ok(data);
  const last=data.rows.at(-1),first=data.rows[0];
  assert.ok(x.nodes['#coverage-counts'].innerHTML.includes(last.unknown_inventory_qty.toLocaleString('en-US')));
  assert.match(x.nodes['#coverage-detail'].textContent,/overall coverage remains partial/);
  x.choose(0);
  assert.ok(x.nodes['#coverage-counts'].innerHTML.includes((first.unknown_inventory_qty-first.unknown_inventory_unmodeled_qty).toLocaleString('en-US')));
  assert.match(x.nodes['#coverage-detail'].textContent,/cannot be modeled/);
  assert.ok(x.nodes['#coverage-detail'].textContent.includes(first.date));
});
test('unknown quantity missing, negative, inconsistent or zero remains explicit',async()=>{
  for(const [u,m] of [[null,null],[5,7],[-2,1],[9,1.5]]){
    const x=setup();await x.ok({rows:[{...data.rows[0],unknown_inventory_qty:u,unknown_inventory_unmodeled_qty:m}]});
    assert.match(x.nodes['#coverage-counts'].innerHTML,/N\/A/);
    assert.match(x.nodes['#coverage-detail'].textContent,/incomplete or inconsistent/);
    assert.doesNotMatch(x.nodes['#coverage-counts'].innerHTML,/NaN/);
  }
  const x=setup();await x.ok({rows:[{...data.rows[0],unknown_inventory_qty:0,unknown_inventory_unmodeled_qty:0}]});
  assert.equal((x.nodes['#coverage-counts'].innerHTML.match(/<strong>0<\/strong>/g)||[]).length,3);
  assert.match(x.nodes['#coverage-detail'].textContent,/overall coverage remains partial/);
});

test('historical transition-zone panel never invents levels, flow or trade from approved spot',async()=>{
  const x=setup();await x.ok(data);
  assert.match(x.nodes['#zone-source'].textContent,/Transition zone and signed-flow inputs are not in the approved aggregate/);
  assert.match(x.nodes['#zone-metrics'].innerHTML,/NTrans \/ PTrans<strong>N\/A/);
  assert.match(x.nodes['#zone-metrics'].innerHTML,/Signed hedge confirmation<strong>N\/A/);
  assert.match(x.nodes['#zone-metrics'].innerHTML,new RegExp(String(data.rows.at(-1).spot)));
  assert.match(x.nodes['#zone-result'].innerHTML,/NO TRADE/);
  assert.equal(x.nodes['#zone-diagram'].innerHTML,'');
  x.choose(0);
  assert.ok(x.nodes['#zone-source'].textContent.includes(data.rows[0].date));
});
test('synthetic transition examples explicitly separated, conditional candidates and conflict no trade',async()=>{
  const x=setup();await x.ok(data);
  const mode=x.nodes['#zone-mode'];
  for(const [value,result,position] of [['inside','No trend candidate','INSIDE'],['above','LONG momentum hypothesis','ABOVE'],['below','SHORT momentum hypothesis','BELOW'],['conflict','No confirmed candidate','ABOVE']]){
    mode.value=value;mode.change();
    assert.match(x.nodes['#zone-source'].textContent,/SYNTHETIC EXAMPLE/);
    assert.ok(x.nodes['#zone-metrics'].innerHTML.includes(position));
    assert.ok(x.nodes['#zone-result'].innerHTML.includes(result));
    assert.match(x.nodes['#zone-result'].innerHTML,/NO TRADE/);
    assert.match(x.nodes['#zone-diagram'].innerHTML,/Synthetic schematic/);
  }
  mode.value='historical';mode.change();
  assert.match(x.nodes['#zone-source'].textContent,/HISTORICAL/);
  assert.doesNotMatch(x.nodes['#zone-metrics'].innerHTML,/99 \/ 101/);
  assert.equal(x.nodes['#zone-diagram'].innerHTML,'');
});

test('synthetic payoff examples match T defined-risk fixtures, costs and break-evens',async()=>{
 const x=setup();await x.ok(data);
 const mode=x.nodes['#payoff-mode'];
 const examples=[
 ['long_call','210','Unbounded','102.10'],
 ['long_put','210','9,790','97.90'],
 ['call_debit','210','290','102.10'],
 ['put_debit','210','290','97.90'],
 ['put_credit','310','190','98.10'],
 ['call_credit','310','190','101.90'],
 ['call_butterfly','110','390','96.10 / 103.90'],
 ['put_butterfly','110','390','96.10 / 103.90'],
 ['iron_condor','710','290','92.10 / 107.90'],
 ['long_straddle','410','Unbounded','95.90 / 104.10'],
 ['long_strangle','410','Unbounded','90.90 / 109.10']
 ];
 for(const [key,loss,gain,be] of examples){
   mode.value=key;mode.change();
   const metrics=x.nodes['#payoff-metrics'].innerHTML;
   assert.ok(metrics.includes('Max loss<strong>'+loss+'</strong>'),key);
   assert.ok(metrics.includes('Max profit<strong>'+gain+'</strong>'),key);
   assert.ok(metrics.includes('Break-even prices<strong>'+be+'</strong>'),key);
   assert.match(x.nodes['#payoff-chart'].innerHTML,/stroke="#5ee0ae"/);
   assert.match(x.nodes['#payoff-chart'].innerHTML,/stroke="#ff8585"/);
   assert.doesNotMatch(x.nodes['#payoff-chart'].innerHTML,/NaN|Infinity|undefined/);
 }
 assert.match(html,/SYNTHETIC EXAMPLES ONLY/);
 assert.match(html,/No probability of profit or ranking/);
 assert.match(html,/NO TRADE/);
});
test('payoff remains synthetic on historical date changes and invalid strategy fails to fixed example',async()=>{
 const x=setup();await x.ok(data);
 const mode=x.nodes['#payoff-mode'];
 mode.value='call_debit';mode.change();
 const metrics=x.nodes['#payoff-metrics'].innerHTML;
 const chart=x.nodes['#payoff-chart'].innerHTML;
 assert.match(x.nodes['#payoff-legs'].innerHTML,/BUY 1 100 CALL @ 3.00/);
 assert.match(x.nodes['#payoff-legs'].innerHTML,/SELL 1 105 CALL @ 1.00/);
 x.choose(0);
 assert.equal(x.nodes['#payoff-metrics'].innerHTML,metrics);
 assert.equal(x.nodes['#payoff-chart'].innerHTML,chart);
 mode.value='invalid';mode.change();
 assert.match(x.nodes['#payoff-metrics'].innerHTML,/Unbounded/);
});

test('historical decision readiness reports approved coverage and unavailable evidence, never actual signal',async()=>{
 const x=setup();await x.ok(data);
 const n=x.nodes;
 assert.match(n['#decision-source'].textContent,/HISTORICAL.*approved aggregate only/);
 assert.ok(n['#decision-source'].textContent.includes(data.rows.at(-1).date));
 assert.match(n['#decision-summary'].innerHTML,new RegExp('Historical sessions loaded<strong>'+data.rows.length+'</strong>'));
 assert.match(n['#decision-summary'].innerHTML,/Research candidate<strong>N\/A/);
 assert.match(n['#decision-summary'].innerHTML,/Actual action<strong>NO TRADE/);
 assert.match(n['#decision-evidence'].innerHTML,/not a verified GEX sign/);
 assert.match(n['#decision-evidence'].innerHTML,/not an independent training or test sample/);
 assert.match(n['#decision-evidence'].innerHTML,/No validated out-of-sample edge/);
 assert.match(n['#decision-result'].innerHTML,/No actual strategy, expiry, order size, probability of profit or expected net P\/L/);
 x.choose(0);
 assert.ok(n['#decision-source'].textContent.includes(data.rows[0].date));
 const y=setup();
 const row={...data.rows[0],gamma_low:null,charm_low:null,vanna_low:null};
 await y.ok({rows:[row]});
 assert.match(y.nodes['#decision-summary'].innerHTML,/N\/A \(no valid bounds\)/);
 assert.match(y.nodes['#decision-result'].innerHTML,/NO TRADE/);
});
test('synthetic decision report reasons and option families match T fixtures without enabling trades',async()=>{
 const x=setup();await x.ok(data);
 const n=x.nodes, mode=n['#decision-mode'];
 const cases=[
 ['aligned','LONG hypothesis','Call debit spread / Long call','Research alignment'],
 ['conflict','None','None','Price / signed flow conflict'],
 ['gamma','None','None','Gamma regime mismatch'],
 ['missing_iv','LONG hypothesis','None','Relative IV unavailable'],
 ['invalidated','None','None','Price invalidation reached'],
 ['stale','None','None','Gamma evidence stale'],
 ['coverage','None','None','Gamma coverage not verified']
 ];
 for(const [key,candidate,families,reason] of cases){
   mode.value=key;mode.change();
   assert.match(n['#decision-source'].textContent,/SYNTHETIC EXAMPLE/);
   assert.ok(n['#decision-summary'].innerHTML.includes('Research candidate<strong>'+candidate+'</strong>'),key);
   assert.ok(n['#decision-summary'].innerHTML.includes('Option families<strong>'+families+'</strong>'),key);
   assert.ok(n['#decision-evidence'].innerHTML.includes(reason),key);
   assert.match(n['#decision-evidence'].innerHTML,/Risk budget missing/);
   assert.match(n['#decision-evidence'].innerHTML,/No validated out-of-sample edge/);
   assert.match(n['#decision-summary'].innerHTML,/Executable units \/ PoP<strong>N\/A/);
   assert.match(n['#decision-result'].innerHTML,/<strong>NO TRADE<\/strong>/);
 }
 const prev=n['#decision-summary'].innerHTML;x.choose(0);assert.equal(n['#decision-summary'].innerHTML,prev);
 mode.value='invalid';mode.change();
 assert.match(n['#decision-source'].textContent,/HISTORICAL/);
 assert.doesNotMatch(n['#decision-summary'].innerHTML,/LONG hypothesis/);
});

test('wall view historical selection never invents strike data; synthetic levels and distinct flip remain independent',async()=>{
 const x=setup();await x.ok(data);
 const n=x.nodes;assert.match(n['#wall-source'].textContent,/HISTORICAL/);
 assert.equal((n['#wall-metrics'].innerHTML.match(/N\/A/g)||[]).length,3);
 assert.doesNotMatch(n['#wall-charts'].innerHTML,/<svg/);
 n['#wall-mode'].value='synthetic';n['#wall-mode'].change();
 assert.match(n['#wall-source'].textContent,/SYNTHETIC EXAMPLE/);
 assert.match(n['#wall-metrics'].innerHTML,/Put wall candidate<strong>98</);
 assert.match(n['#wall-metrics'].innerHTML,/Call wall candidate<strong>102</);
 assert.match(n['#wall-metrics'].innerHTML,/Illustrative gamma flip<strong>96\.91</);
 assert.match(n['#wall-charts'].innerHTML,/Signed weight/);
 assert.match(n['#wall-charts'].innerHTML,/-15\.8%/);
 assert.match(n['#wall-charts'].innerHTML,/Not a zero crossing of the strike bars/);
 const saved=n['#wall-metrics'].innerHTML;x.choose(0);assert.equal(n['#wall-metrics'].innerHTML,saved);
 n['#wall-mode'].value='unknown';n['#wall-mode'].change();
 assert.match(n['#wall-source'].textContent,new RegExp(data.rows[0].date));
 assert.doesNotMatch(n['#wall-charts'].innerHTML,/<svg/);
});

test('VIX curve only: actual missing, separate synthetic curves and concise stale comment',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;
 assert.match(n['#vol-source'].textContent,/HISTORICAL/);assert.match(n['#vol-result'].innerHTML,/Context unavailable/);
 assert.equal(n['#vol-charts'].innerHTML,'');
 assert.doesNotMatch(html,/id="vol-metrics"/);
 for(const [mode,index,vx] of [['normal','Upward','Contango'],['stress','Inverted','Backwardation'],['mixed','Upward','Backwardation']]){
   n['#vol-mode'].value=mode;n['#vol-mode'].change();
   assert.match(n['#vol-source'].textContent,/SYNTHETIC EXAMPLE/);
   assert.ok(n['#vol-result'].innerHTML.includes('Index: '+index+' · VX: '+vx));
   assert.equal((n['#vol-charts'].innerHTML.match(/<svg/g)||[]).length,2);
 }
 assert.match(n['#vol-result'].innerHTML,/disagree/);
 n['#vol-mode'].value='missing';n['#vol-mode'].change();
 assert.match(n['#vol-result'].innerHTML,/Index: Unavailable · VX: Unavailable/);
 assert.match(n['#vol-result'].innerHTML,/VIX3M \(stale\)/);
 assert.match(n['#vol-result'].innerHTML,/VX F2 \(missing\)/);
 assert.doesNotMatch(n['#vol-charts'].innerHTML,/NaN/);
 const fixture=n['#vol-charts'].innerHTML;x.choose(0);assert.equal(n['#vol-charts'].innerHTML,fixture);
 n['#vol-mode'].value='invalid';n['#vol-mode'].change();
 assert.match(n['#vol-source'].textContent,new RegExp(data.rows[0].date));assert.equal(n['#vol-charts'].innerHTML,'');
});

const forwardExample=JSON.parse(script.match(/const forwardFixture=(\{[^\n]+\});/)[1]);
test('forward panel validates exact A synthetic schema, no fake as-of or requested target recalculation',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;
 assert.match(n['#forward-source'].textContent,/No result loaded/);
 assert.equal((n['#forward-ranges'].innerHTML.match(/N\/A/g)||[]).length,21);
 n['#forward-demo'].click();
 assert.match(n['#forward-source'].textContent,/BUILT-IN SYNTHETIC/);
 assert.match(n['#forward-summary'].innerHTML,/2027-01-04T22:00:00\+00:00/);
 assert.match(n['#forward-summary'].innerHTML,/2027-01-15T14:30:00\+00:00/);
 assert.match(n['#forward-summary'].innerHTML,/2 \/ 3/);
 assert.match(n['#forward-summary'].innerHTML,/Full supplied book<strong>N\/A/);
 assert.match(n['#forward-coverage'].textContent,/Missing settlement: 1/);
 assert.match(n['#forward-ranges'].innerHTML,/BUY or SELL possible/);
 assert.match(n['#forward-ranges'].innerHTML,/\+0\.00655/);
 const saved=n['#forward-ranges'].innerHTML;
 n['#forward-target'].value='2027-01-11T18:17:00Z';n['#forward-target'].input();
 assert.match(n['#forward-request-status'].textContent,/Synthetic base is for illustration only/);
 assert.equal(n['#forward-ranges'].innerHTML,saved);
 x.choose(0);assert.equal(n['#forward-ranges'].innerHTML,saved);
 n['#forward-clear'].click();assert.match(n['#forward-source'].textContent,/No result loaded/);assert.equal(n['#forward-target'].disabled,true);
});
test('local-file import rejects malformed or extra data and clears old result on error',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;
 // Test-only representation of a private envelope, using IN VITRO entirely invented A fixture numbers.
 const fake={...forwardExample,data_basis:'archive_proxy',visibility:'private_only'};
 const load=async p=>{const s=typeof p==='string'?p:JSON.stringify(p);n['#forward-file'].files=[{size:s.length,text:async()=>s}];await n['#forward-file'].change()};
 await load(fake);
 assert.match(n['#forward-source'].textContent,/LOCAL PRIVATE MODEL RESULT/);
 assert.match(n['#forward-summary'].innerHTML,/2 \/ 3/);
 n['#forward-target'].value='2027-01-11T18:17:00Z';n['#forward-target'].input();
 assert.match(n['#forward-request-status'].textContent,/NOT CALCULATED/);
 assert.match(n['#forward-summary'].innerHTML,/2027-01-15T14:30:00\+00:00/);
 const mutate=(fn)=>{const p=JSON.parse(JSON.stringify(fake));fn(p);return p};
 const wrong=[
  '{bad JSON',mutate(p=>p.contracts=['SECRET_RAW']),
  mutate(p=>p.visibility='public'),mutate(p=>p.coverage.modeled_row_count=3),
  mutate(p=>p.coverage.unmodeled_reasons={unknown:1}),mutate(p=>p.scenario.target_spot=0),
  mutate(p=>p.elapsed_seconds=1),mutate(p=>p.as_of='2027-01-04T22:00:00'),
  mutate(p=>p.target='2027-02-30T14:30:00+00:00'),
  mutate(p=>p.modeled_components.total_joint.high_usd=1),
  mutate(p=>p.full_components.total_joint=p.modeled_components.total_joint),
  mutate(p=>p.scope.root='<img src=x onerror=alert(1)>'),
  mutate(p=>p.modeled_components.total_joint.center_usd='<img>')];
 for(const p of wrong){
   await load(p);assert.match(n['#forward-source'].textContent,/rejected/);
   assert.equal(n['#forward-summary'].innerHTML,'');
   assert.doesNotMatch(n['#forward-ranges'].innerHTML,/SECRET_RAW|<img|0\.00655/);
 }
 // Over-limit without reading, and stale in-flight local reads cannot overwrite clear.
 n['#forward-file'].files=[{size:131073,text:async()=>{throw Error('must not read')}}];await n['#forward-file'].change();
 assert.match(n['#forward-source'].textContent,/rejected/);
 let resolve;n['#forward-file'].files=[{size:20,text:()=>new Promise(r=>resolve=r)}];
 const pending=n['#forward-file'].change();n['#forward-clear'].click();resolve(JSON.stringify(fake));await pending;
 assert.match(n['#forward-source'].textContent,/No result loaded/);
});

test('Android .txt download is selectable while JSON schema remains mandatory',()=>{
 assert.doesNotMatch(html,/<input id="forward-file"[^>]+accept=/);
 assert.match(html,/same JSON content saved as <code>\.txt<\/code>/);
});

test('mobile paste fallback accepts valid JSON, clears text, rejects bad input, no stale result',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;
 const fake={...forwardExample,data_basis:'archive_proxy',visibility:'private_only'};
 n['#forward-paste'].value=JSON.stringify(fake);n['#forward-load-paste'].click();
 assert.match(n['#forward-source'].textContent,/validated pasted JSON/);
 assert.equal(n['#forward-paste'].value,'');
 assert.match(n['#forward-summary'].innerHTML,/2 \/ 3/);
 n['#forward-paste'].value='forward.txt';n['#forward-load-paste'].click();
 assert.match(n['#forward-source'].textContent,/Pasted text rejected/);
 assert.equal(n['#forward-summary'].innerHTML,'');
 n['#forward-paste'].value=JSON.stringify({...fake,contracts:['forbidden']});n['#forward-load-paste'].click();
 assert.match(n['#forward-source'].textContent,/Pasted text rejected/);
 n['#forward-paste'].value=JSON.stringify(fake);n['#forward-clear'].click();assert.equal(n['#forward-paste'].value,'');
});

test('Dec 1 clear overview uses only prior five sessions and flags two signed centers outside observed range',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;x.choose(data.rows.findIndex(r=>r.date==='2026-12-01'));
 assert.match(n['#session-detail'].textContent,/2026-12-01/);
 assert.equal(n['#overview-spot'].textContent,'7,405.35');
 assert.match(n['#overview-move'].textContent,/\+0\.91%/);
 assert.match(n['#overview-reason'].textContent,/3 of 3 hedge ranges include both directions or zero/);
 assert.match(n['#overview-context'].textContent,/5 earlier archived sessions before 2026-12-01/);
 const cards=n['#overview-scenarios'].innerHTML;
 assert.match(cards,/Above prior range/);assert.match(cards,/Below prior range/);assert.match(cards,/Within prior range/);
 assert.equal((cards.match(/Direction uncertain/g)||[]).length,3);
 assert.match(n['#overview-price-chart'].innerHTML,/2026-12-01/);
 assert.doesNotMatch(n['#overview-price-chart'].innerHTML,/2026-12-02/);
 // Changing later values cannot change a selected historical comparison.
 const alt=setup(),modified=data.rows.map(r=>r.date>'2026-12-01'?{...r,gamma:1e15,spot:1e6}:r);
 await alt.ok({rows:modified});alt.choose(data.rows.findIndex(r=>r.date==='2026-12-01'));
 assert.equal(alt.nodes['#overview-scenarios'].innerHTML,cards);
 assert.equal(alt.nodes['#overview-price-chart'].innerHTML,n['#overview-price-chart'].innerHTML);
 x.choose(0);assert.match(n['#overview-move'].textContent,/unavailable/);
 assert.equal((n['#overview-scenarios'].innerHTML.match(/Not enough history/g)||[]).length,3);
});

test('all available trading dates selectable; no preset example shortcut',async()=>{
 const x=setup();await x.ok(data);
 assert.equal(x.sel.options.length,data.rows.length);assert.doesNotMatch(html,/Example: Dec 1/);
 for(let i=0;i<data.rows.length;i++){x.choose(i);assert.match(x.nodes['#session-detail'].textContent,new RegExp(data.rows[i].date));assert.match(x.nodes['#overview-context'].textContent,new RegExp('before '+data.rows[i].date));}
});

const expiryFixture={schema_version:1,kind:'spx_expiry_base_hedge_release_schedule',visibility:'private_only',as_of:'2027-01-04T22:00:00+00:00',spot_ref:100,scope:'standard SPX only, inferred positions, zero initial inventory',unit:'USD SPX-equivalent notional, positive BUY / negative SELL',interpretation:'base hedge release by expiry if positions stay open; not actual settlement orders or timing',unknown_bounds:'conditional unknown side on modeled supplied rows, not confidence intervals',supplied_rows:3,unmapped_settlement_rows:1,unmapped_abs_signed_qty:0,unmapped_unknown_qty:1,directional_action:'NO TRADE',buckets:[{settlement:'2027-01-15T14:30:00+00:00',supplied_rows:1,modeled_rows:1,unmodeled_rows:0,coverage_status:'complete_supplied_rows',modeled_base_hedge_release:{center_usd:1000000,unknown_radius_usd:200000,low_usd:800000,high_usd:1200000},full_release_usd:1000000,unmodeled_reasons:{}},{settlement:'2027-02-19T14:30:00+00:00',supplied_rows:1,modeled_rows:1,unmodeled_rows:0,coverage_status:'complete_supplied_rows',modeled_base_hedge_release:{center_usd:-2000000,unknown_radius_usd:3000000,low_usd:-5000000,high_usd:1000000},full_release_usd:-2000000,unmodeled_reasons:{}}]};
test('future expiry chart local JSON shows signed centers, uncertainty and absence of daily path',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;const load=async p=>{const s=JSON.stringify(p);n['#expiry-file'].files=[{size:s.length,text:async()=>s}];await n['#expiry-file'].change()};
 await load(expiryFixture);
 assert.match(n['#expiry-source'].textContent,/2027-01-04/);
 assert.match(n['#expiry-chart'].innerHTML,/#5ee0ae/);assert.match(n['#expiry-chart'].innerHTML,/#ff8585/);
 assert.match(n['#expiry-chart'].innerHTML,/2027-02-19/);assert.match(n['#expiry-comment'].textContent,/SELL.*Range includes zero/);
 const copy=()=>JSON.parse(JSON.stringify(expiryFixture));const bad=[{...copy(),raw:['secret']},{...copy(),as_of:'2027-02-30T22:00:00+00:00'},{...copy(),supplied_rows:2}];let p=copy();p.buckets[0].modeled_base_hedge_release.low_usd=0;bad.push(p);p=copy();p.buckets.reverse();bad.push(p);
 for(const b of bad){await load(b);assert.match(n['#expiry-source'].textContent,/rejected/);assert.equal(n['#expiry-chart'].innerHTML,'');}
 n['#expiry-paste'].value=JSON.stringify(expiryFixture);n['#expiry-load-paste'].click();assert.match(n['#expiry-source'].textContent,/LOCAL PRIVATE/);assert.equal(n['#expiry-paste'].value,'');
 n['#expiry-clear'].click();assert.equal(n['#expiry-chart'].innerHTML,'');
});

test('direct GitHub aggregate loading, free base date selection and isolated tabs',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes;
 assert.equal(n['#base-date'].value,b.bases.at(-1).date);assert.equal(n['#base-date'].options.length,new Set([...data.rows.map(x=>x.date),...b.bases.map(x=>x.date)]).size);
 assert.match(n['#expiry-source'].textContent,new RegExp('GITHUB AGGREGATE.*'+b.bases.at(-1).date));
 assert.equal((n['#expiry-chart'].innerHTML.match(/<rect/g)||[]).length,b.bases.at(-1).expiry.buckets.filter(x=>x.modeled_rows>0).length);
 assert.match(n['#forward-source'].textContent,/GITHUB AGGREGATE/);
 assert.match(n['#greek-caption'].textContent,new RegExp(b.bases.at(-1).date));
 n['#base-date'].value=b.bases[0].date;n['#base-date'].change();
 assert.match(n['#expiry-source'].textContent,new RegExp(b.bases[0].date));assert.match(n['#greek-caption'].textContent,new RegExp(b.bases[0].date));
 n['#base-date'].value='2099-12-31';n['#base-date'].change();
 assert.match(n['#expiry-source'].textContent,/No reconstructed/);assert.equal(n['#expiry-chart'].innerHTML,'');
 assert.equal(n['#greek-chart'].innerHTML,'');
 assert.equal(n['#panel-flow'].hidden,false);n['#tab-decision'].click();assert.equal(n['#panel-flow'].hidden,true);assert.equal(n['#panel-decision'].hidden,false);
 chooseAnalysis(n,'flow');assert.equal(n['#panel-flow'].hidden,false);
 b.bases[0].expiry.raw=['forbidden'];
 const invalid=setup(b);await invalid.ok(data);assert.match(invalid.nodes['#base-status'].textContent,/unavailable/);
 assert.equal(invalid.nodes['#expiry-chart'].innerHTML,'');
});

test('History selector must synchronize shared simulation date and pending date invalidates in-flight local reads',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes;const first=b.bases[0].date,idx=data.rows.findIndex(r=>r.date===first);
 x.choose(idx);
 assert.equal(n['#base-date'].value,first);
 assert.match(n['#expiry-source'].textContent,new RegExp(first));
 assert.match(n['#greek-caption'].textContent,new RegExp(first));
 assert.match(n['#vol-source'].textContent,new RegExp(first));
 let release;const payload={...b.bases[0].expiry,visibility:'private_only'};
 n['#expiry-file'].files=[{size:200,text:()=>new Promise(r=>release=r)}];const pending=n['#expiry-file'].change();
 n['#base-date'].value='2099-12-31';n['#base-date'].change();release(JSON.stringify(payload));await pending;
 assert.equal(n['#expiry-chart'].innerHTML,'');assert.match(n['#expiry-source'].textContent,/No reconstructed/);
});

test('Greek size benchmark uses earlier-only mean absolute, matches Charm calendar gap, handles missing and zero',async()=>{
 const x=setup();await x.ok(data);const n=x.nodes;const idx=data.rows.findIndex(r=>r.date==='2026-12-01');x.choose(idx);
 const html=n['#bench-rows'].innerHTML;assert.match(n['#bench-context'].textContent,/2026-12-01.*5 earlier/);
 assert.match(html,/2,216\.81/);assert.match(html,/958\.87/);assert.match(html,/73\.73/);assert.match(html,/156\.4/);assert.doesNotMatch(html,/× avg/);
 assert.match(html,/53\.86/);assert.match(html,/22\.95/);assert.match(html,/3 prior · limited sample · 1 calendar-day gap/);
 const y=setup();await y.ok({rows:data.rows.map(r=>r.date>'2026-12-01'?{...r,gamma:1e15,charm:1e15,vanna:1e15}:r)});y.choose(idx);
 assert.equal(y.nodes['#bench-rows'].innerHTML,html);
 x.choose(0);assert.match(n['#bench-rows'].innerHTML,/No earlier comparable values/);assert.doesNotMatch(n['#bench-rows'].innerHTML,/NaN|Infinity/);
 x.choose(data.rows.length-1);n['#bench-window'].value='10';n['#bench-window'].change();
 assert.match(n['#bench-context'].textContent,/10 earlier/);n['#bench-window'].value='all';n['#bench-window'].change();assert.match(n['#bench-context'].textContent,new RegExp((data.rows.length-1)+' earlier'));
 const z=setup();await z.ok({rows:[{...data.rows[0],gamma:0,charm:null,vanna:0}, {...data.rows[1],gamma:1,charm:null,vanna:0}]});z.choose(1);
 assert.doesNotMatch(z.nodes['#bench-rows'].innerHTML,/NaN|Infinity/);assert.match(z.nodes['#bench-rows'].innerHTML,/AVG 0/);
});

test('two independent dates: exact precomputed target only, future target N/A, settlement view readable',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes,latest=b.bases.at(-1),target=latest.forward.target.slice(0,10);
 assert.equal(n['#target-date'].value,target);assert.equal(n['#target-date'].disabled,false);
 assert.match(n['#target-status'].textContent,/modeled net hedge to target/);
 assert.match(n['#target-center'].textContent,/NET (BUY|SELL|ZERO)/);
 assert.match(n['#target-range'].textContent,/direction uncertain/);
 assert.match(n['#expiry-chart'].innerHTML,/Settlement/);
 assert.equal((n['#expiry-chart'].innerHTML.match(/<rect/g)||[]).length,latest.expiry.buckets.filter(x=>x.modeled_rows>0).length);
 assert.match(n['#expiry-bounds'].innerHTML,/ to /);
 n['#target-date'].value=new Date(Date.parse(target+'T00:00:00Z')+86400000).toISOString().slice(0,10);n['#target-date'].change();
 assert.match(n['#target-status'].textContent,/not calculated/);assert.equal(n['#target-center'].textContent,'N/A');assert.equal(n['#greek-chart'].innerHTML,'');
 n['#target-date'].value=latest.expiry.buckets[0].settlement.slice(0,10);n['#target-date'].change();
 assert.match(n['#target-range'].textContent,/Expiry-only allocation/);assert.equal(n['#target-center'].textContent,'N/A');
 n['#target-date'].value=latest.date;n['#target-date'].change();assert.match(n['#target-status'].textContent,/Choose a future date/);
 n['#target-date'].value=target;n['#target-date'].change();assert.match(n['#target-center'].textContent,/NET/);
 n['#base-date'].value=b.bases[0].date;n['#base-date'].change();assert.match(n['#target-status'].textContent,new RegExp(b.bases[0].date));
});

test('date arrows navigate archive sessions and arbitrary future calendar days; normalized real VIX has no future rows',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8')),v=JSON.parse(fs.readFileSync(path.join(root,'data/vol-context.json'),'utf8'));
 const x=setup(b,v);await x.ok(data);const n=x.nodes;const last=b.bases.at(-1),previous=b.bases.at(-2);
 n['#base-prev'].click();assert.equal(n['#base-date'].value,previous.date);assert.match(n['#vol-source'].textContent,new RegExp(previous.date));
 assert.match(n['#vol-charts'].innerHTML,/Index term curve/);assert.match(n['#vol-charts'].innerHTML,/9D/);assert.match(n['#vol-charts'].innerHTML,/30D/);
 n['#base-next'].click();assert.equal(n['#base-date'].value,last.date);
 const target=n['#target-date'].value;n['#target-next'].click();assert.notEqual(n['#target-date'].value,target);assert.equal(n['#target-center'].textContent,'N/A');n['#target-prev'].click();assert.equal(n['#target-date'].value,target);
 const comparisonDate='2026-12-21';n['#base-date'].value=comparisonDate;n['#base-date'].change();
 const current=n['#vol-charts'].innerHTML,changed=JSON.parse(JSON.stringify(v));for(const r of changed.rows)if(r.date>comparisonDate)r.vix_rel_prior_median=100;
 const z=setup(b,changed);await z.ok(data);z.nodes['#base-date'].value=comparisonDate;z.nodes['#base-date'].change();assert.equal(z.nodes['#vol-charts'].innerHTML,current);
 assert.doesNotMatch(n['#vol-source'].textContent,/SYNTHETIC/);
});

test('all published real reconstructed bases render matching forecast and expiry data',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes;
 assert.ok(b.bases.length>=20);
 for(const a of b.bases){
   n['#base-date'].value=a.date;n['#base-date'].change();
   n['#target-date'].value=a.forward.target.slice(0,10);n['#target-date'].change();
   assert.match(n['#target-status'].textContent,new RegExp(a.date));
   assert.match(n['#target-status'].textContent,/modeled net hedge/);
   assert.match(n['#forward-source'].textContent,/GITHUB AGGREGATE/);
   assert.match(n['#expiry-source'].textContent,new RegExp(a.date));
   assert.equal((n['#expiry-chart'].innerHTML.match(/<rect/g)||[]).length,a.expiry.buckets.filter(x=>x.modeled_rows>0).length);
 }
});

test('decision ladder only uses exact selected base and target; no synthetic or stale direction',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes,lookup=k=>n['#decision-ladder-'+k];
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 assert.match(lookup('date').textContent,/2026-11-24 17:00 → 2026-12-01 09:30 NY/);
 assert.equal(lookup('amount').textContent,'NET BUY +284.5 million');
 assert.match(lookup('status').textContent,/Direction uncertain/);
 assert.match(lookup('interval').innerHTML,/Conditional hedge range/);
 assert.match(lookup('coverage').textContent,/3,296\/4,923 supplied rows/);
 assert.equal(lookup('reason').textContent,'Direction unresolved. Verify dealer-side evidence, then price and flow.');
 assert.equal(lookup('action').textContent,'NO TRADE');
 const earlier=lookup('amount').textContent;
 n['#decision-mode'].value='aligned';n['#decision-mode'].change();assert.equal(lookup('amount').textContent,earlier);
 n['#target-next'].click();assert.equal(lookup('amount').textContent,'N/A');assert.equal(lookup('interval').innerHTML,'');assert.equal(lookup('coverage').textContent,'');
 n['#target-prev'].click();assert.equal(lookup('amount').textContent,earlier);
 n['#base-date'].value='2026-12-10';n['#base-date'].change();n['#target-date'].value='2026-12-11';n['#target-date'].change();
 assert.equal(lookup('amount').textContent,'NET SELL −359.6 million');assert.match(lookup('status').textContent,/Direction uncertain/);
 assert.match(lookup('reason').textContent,/Direction unresolved/);
 const z=setup({});await z.ok(data);assert.equal(z.nodes['#decision-ladder-amount'].textContent,'N/A');
});

test('support teaching toggle uses two distinct invented paths, resets on both date selectors',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes,toggle=n['#support-illustration-toggle'],panel=n['#support-illustration'];
 assert.equal(panel.hidden,true);assert.equal(panel.innerHTML,'');
 const amount=n['#decision-ladder-amount'].textContent;
 toggle.click();assert.equal(panel.hidden,false);assert.equal(toggle['aria-expanded'],'true');
 assert.match(panel.innerHTML,/SYNTHETIC ILLUSTRATION ONLY/);
 assert.equal((panel.innerHTML.match(/<svg/g)||[]).length,2);
 assert.equal((panel.innerHTML.match(/class="teaching-action">NO TRADE/g)||[]).length,2);
 assert.match(panel.innerHTML,/Continue below.*Reclaim above/);
 assert.match(panel.innerHTML,/Invented level/);assert.match(panel.innerHTML,/stroke-dasharray="6 3"/);
 assert.doesNotMatch(panel.innerHTML,/2026-\d\d-\d\d/);
 assert.equal(n['#decision-ladder-amount'].textContent,amount);
 n['#target-next'].click();assert.equal(panel.innerHTML,'');assert.equal(panel.hidden,true);assert.equal(toggle['aria-expanded'],'false');
 toggle.click();n['#base-prev'].click();assert.equal(panel.innerHTML,'');assert.equal(panel.hidden,true);
 toggle.click();toggle.click();assert.equal(panel.innerHTML,'');
});

test('range and expansion teaching choices reuse only the existing fictional payoff, never actual decisions',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes,amount=n['#decision-ladder-amount'].textContent,date=n['#decision-ladder-date'].textContent;
 const range=n['#payoff-range-choice'],expansion=n['#payoff-expansion-choice'],gate=n['#payoff-teaching-gate'];
 range.click();assert.equal(n['#payoff-mode'].value,'iron_condor');assert.equal(range['aria-pressed'],'true');assert.equal(expansion['aria-pressed'],'false');assert.match(gate.textContent,/SYNTHETIC · NO TRADE.*both-side rejection.*rich relative IV/);
 const first=n['#payoff-chart'].innerHTML;assert.match(n['#payoff-metrics'].innerHTML,/710/);
 expansion.click();assert.equal(n['#payoff-mode'].value,'long_straddle');assert.equal(range['aria-pressed'],'false');assert.equal(expansion['aria-pressed'],'true');assert.match(gate.textContent,/SYNTHETIC · NO TRADE.*both premiums and costs/);
 const second=n['#payoff-chart'].innerHTML;assert.notEqual(first,second);
 assert.equal(n['#decision-ladder-amount'].textContent,amount);assert.equal(n['#decision-ladder-date'].textContent,date);
 n['#target-next'].click();assert.equal(n['#payoff-chart'].innerHTML,second);assert.equal(n['#decision-ladder-amount'].textContent,'N/A');assert.match(gate.textContent,/SYNTHETIC · NO TRADE/);
 n['#payoff-mode'].value='long_put';n['#payoff-mode'].change();assert.equal(range['aria-pressed'],'false');assert.equal(expansion['aria-pressed'],'false');
 assert.equal((html.match(/id="payoff-chart"/g)||[]).length,1);
});

test('actual VIX context explains index volatility is not candidate option pricing',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8')),v=JSON.parse(fs.readFileSync(path.join(root,'data/vol-context.json'),'utf8'));
 const x=setup(b,v);await x.ok(data);const n=x.nodes;
 const note='VIX describes index volatility; it does not price this option.';
 for(const base of [b.bases[0],b.bases.at(-1)]){
   n['#base-date'].value=base.date;n['#base-date'].change();
   assert.match(n['#vol-source'].textContent,new RegExp(base.date));
   assert.ok(n['#vol-result'].innerHTML.includes(note));
   assert.equal(n['#vol-result'].innerHTML.split(note).length,2);
   assert.match(n['#decision-evidence'].innerHTML,/Relative IV/);
   assert.match(n['#decision-evidence'].innerHTML,/No justified IV-versus-expected-move assessment/);
   assert.match(n['#decision-result'].innerHTML,/NO TRADE/);
 }
 n['#vol-mode'].value='mixed';n['#vol-mode'].change();
 assert.ok(!n['#vol-result'].innerHTML.includes(note));assert.match(n['#vol-source'].textContent,/SYNTHETIC/);
 n['#vol-mode'].value='historical';n['#vol-mode'].change();
 assert.ok(n['#vol-result'].innerHTML.includes(note));
});

test('decision next check follows the selected blocker, with no action from opposite centers or same-sign bounds',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes,lookup=k=>n['#decision-ladder-'+k];
 const assertNoTrade=(msg)=>{assert.equal(lookup('action').textContent,'NO TRADE');assert.equal(lookup('reason').textContent,msg);};
 const uncertain='Direction unresolved. Verify dealer-side evidence, then price and flow.';
 for(const [d,dir] of [['2026-11-23','SELL'],['2026-11-24','BUY']]){
   n['#base-date'].value=d;n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
   assert.match(lookup('amount').textContent,new RegExp('NET '+dir));assertNoTrade(uncertain);
 }
 n['#target-next'].click();
 assertNoTrade('No calculated target. Wait for the matching aggregate.');
 for(const k of ['range','coverage'])assert.equal(lookup(k).textContent,'');
 assert.equal(lookup('amount').textContent,'N/A');assert.equal(lookup('interval').innerHTML,'');
 n['#target-prev'].click();assertNoTrade(uncertain);
 n['#target-date'].value='2026-11-23';n['#target-date'].change();
 assertNoTrade('Choose an as-of and a later target.');
 // Test render branch directly with invented range inputs, never publish or load them as actual aggregates.
 const base=b.bases.find(a=>a.date==='2026-11-24');
 const stub=(low,center,high,modeled=2)=>({...base,forward:{...base.forward,coverage:{...base.forward.coverage,modeled_row_count:modeled},modeled_components:{total_joint:{low_usd:low,center_usd:center,high_usd:high}}}});
 for(const [low,center,high] of [[1,2,3],[-3,-2,-1]]){
   x.renderLadder(base.date,stub(low,center,high),'2026-12-01');
   assertNoTrade('Verify point-in-time evidence, then price and flow.');
 }
 x.renderLadder(base.date,stub(0,1,2),'2026-12-01');assertNoTrade(uncertain);
 x.renderLadder(base.date,stub(null,null,null,0),'2026-12-01');
 assertNoTrade('Positioning unavailable. Check model coverage.');assert.equal(lookup('amount').textContent,'N/A');assert.equal(lookup('interval').innerHTML,'');
 x.renderLadder('2026-11-23',base,'2026-12-01');assertNoTrade('No calculated target. Wait for the matching aggregate.');
});

test('synthetic payoff cost label is beside metrics, consistent across strategies and date changes',async()=>{
 const x=setup(JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8')));await x.ok(data);const n=x.nodes;
 const label='Includes 10 estimated costs per strategy unit; break-even and P/L are net of those costs.';
 assert.match(html,/id="payoff-metrics"[^>]*><\/div><p id="payoff-cost"/);
 for(const m of ['long_call','call_debit','iron_condor','long_straddle']){n['#payoff-mode'].value=m;n['#payoff-mode'].change();assert.equal(n['#payoff-cost'].textContent,label);}
 n['#target-next'].click();assert.equal(n['#payoff-cost'].textContent,label);assert.equal(n['#decision-ladder-action'].textContent,'NO TRADE');
});

test('empty versus unavailable forward bundle stays explicit when date changes',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 for(const [payload,label] of [[{...b,bases:[]},'No reconstructed dates in this aggregate.'],[{...b,kind:'invalid'},'Forward data unavailable']]){
  const x=setup(payload);await x.ok(data);const n=x.nodes;
  assert.ok(n['#base-status'].textContent.includes(label));
  n['#base-prev'].click();
  assert.ok(n['#base-status'].textContent.includes(label));
  assert.equal(n['#target-center'].textContent,'N/A');assert.equal(n['#decision-ladder-action'].textContent,'NO TRADE');
  assert.equal(n['#decision-ladder-amount'].textContent,'N/A');assert.doesNotMatch(n['#expiry-chart'].innerHTML,/<rect/);
 }
});

test('forecast labels use the exact NY cutoff and endpoint, not an assumed cash close',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const x=setup(b);await x.ok(data);const n=x.nodes;
 for(const [base,target,label] of [
 ['2026-11-23','2026-12-01','2026-11-23 17:00 → 2026-12-01 09:30 NY'],
 ['2026-11-25','2026-11-27','2026-11-25 17:00 → 2026-11-27 13:15 NY'],
 ['2026-12-01','2026-12-02','2026-12-01 17:00 → 2026-12-02 16:15 NY']]){
  n['#base-date'].value=base;n['#base-date'].change();n['#target-date'].value=target;n['#target-date'].change();
  for(const k of ['#target-status','#greek-caption','#decision-ladder-date'])assert.ok(n[k].textContent.includes(label),k+': '+n[k].textContent);
  assert.equal(n['#decision-ladder-action'].textContent,'NO TRADE');
  n['#target-next'].click();
  assert.match(n['#target-status'].textContent,/not calculated/);
  assert.ok(!n['#target-status'].textContent.includes(label));
  assert.ok(!n['#decision-ladder-date'].textContent.includes(label));
  assert.equal(n['#target-center'].textContent,'N/A');assert.match(n['#greek-caption'].textContent,/No calculated scenario/);
 }
});


test('later outcome is a collapsed History-only placeholder bound to the exact selected window',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 assert.match(html,/<div id="panel-history"[\s\S]*?<details class="detail-group" id="detail-evaluation"><summary>Later outcome · evaluation only<\/summary>/);
 assert.equal((html.match(/id="detail-evaluation"/g)||[]).length,1);
 assert.match(html,/Later observations are separate from the forecast/);
 const x=setup(b);await x.ok(data);const n=x.nodes;
 n['#base-date'].value='2026-11-23';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 assert.equal(n['#evaluation-window'].textContent,'2026-11-23 17:00 → 2026-12-01 09:30 NY');
 assert.match(n['#evaluation-status'].textContent,/^N\/A · No independently timestamped SPX outcome/);
 const before=n['#target-center'].textContent;assert.match(before,/NET/);
 n['#target-next'].click();assert.equal(n['#evaluation-window'].textContent,'2026-11-23 → 2026-12-02');
 assert.match(n['#evaluation-status'].textContent,/No calculated scenario/);assert.equal(n['#target-center'].textContent,'N/A');
 n['#target-prev'].click();assert.equal(n['#target-center'].textContent,before);
 n['#base-date'].value='2026-11-25';n['#base-date'].change();n['#target-date'].value='2026-11-27';n['#target-date'].change();
 assert.equal(n['#evaluation-window'].textContent,'2026-11-25 17:00 → 2026-11-27 13:15 NY');
 assert.match(n['#evaluation-status'].textContent,/No independently timestamped SPX outcome/);
 n['#target-date'].value='2026-11-25';n['#target-date'].change();assert.match(n['#evaluation-status'].textContent,/No valid evaluation window/);
 assert.equal(n['#decision-ladder-action'].textContent,'NO TRADE');
 const unavailable=setup({...b,bases:[]});await unavailable.ok(data);
 assert.match(unavailable.nodes['#evaluation-status'].textContent,/^N\/A/);
});

test('verified detail maps exact offset endpoint, gross interval vs direct horizon, no stale values',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const x=setup(b,undefined,detail);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 assert.match(n['#selected-interval'].innerHTML,/BUY \+115\.28252/);assert.match(n['#selected-interval'].innerHTML,/SELL \+82\.240946/);assert.match(n['#selected-interval'].innerHTML,/NET \+33\.041574/);
 assert.match(n['#selected-interval'].innerHTML,/2026-11-30 16:15 → 2026-12-01 09:30 NY/);assert.match(n['#target-center'].textContent,/284\.5/);
 n['#target-date'].value='2026-11-27';n['#target-date'].change();assert.match(n['#selected-interval'].innerHTML,/259\.646999/);assert.match(n['#selected-interval'].innerHTML,/13:15 NY/);assert.equal(n['#target-center'].textContent,'N/A');
 n['#target-date'].value='2026-11-26';n['#target-date'].change();assert.match(n['#selected-interval'].textContent,/no calculated endpoint/);assert.equal(n['#selected-interval'].innerHTML,'');
 n['#base-date'].value='2026-12-17';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();assert.match(n['#selected-interval'].innerHTML,/57,048\.500638/);
 assert.equal(n['#decision-ladder-action'].textContent,'NO TRADE');
});
test('bad or unavailable detail fails closed without erasing valid v1 horizon',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 for(const corrupt of ['fail',...['raw','wrongTime','gross','quantity'].map(k=>{const d=structuredClone(detail);const row=d.bases[1];if(k==='raw')row.daily_path.intervals[0].raw_id='secret';if(k==='wrongTime')row.daily_path.intervals.at(-1).target='2026-12-01T10:30:00-05:00';if(k==='gross')row.daily_path.intervals[0].modeled_total.gross_known_buy_usd=1;if(k==='quantity')row.selected_trades.buckets[0].total.raw='secret';return d;})]){
  const x=setup(b,undefined,corrupt);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
  assert.match(n['#selected-interval'].textContent,/detail unavailable/);assert.equal(n['#selected-interval'].innerHTML,'');assert.match(n['#target-center'].textContent,/284\.5/);
 }
});

test('actual session path chart uses independent ranges, exact endpoint highlight and expiry once',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const x=setup(b,undefined,detail);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 assert.equal(n['#session-view'].hidden,false);assert.equal(n['#expiry-view'].hidden,true);
 let chart=n['#session-chart'].innerHTML;assert.equal((chart.match(/class="session-net-bar"/g)||[]).length,4);assert.equal((chart.match(/class="session-band"/g)||[]).length,4);
 assert.match(chart,/class="session-row selected" data-endpoint="2026-12-01T09:30:00-05:00"/);
 assert.match(chart,/2026-11-30 16:15 → 2026-12-01 09:30 NY/);assert.match(n['#session-comment'].textContent,/separate scales/);
 n['#target-date'].value='2026-11-27';n['#target-date'].change();assert.match(n['#session-chart'].innerHTML,/class="session-row selected" data-endpoint="2026-11-27T13:15:00-05:00"/);assert.match(n['#target-status'].textContent,/direct horizon not calculated/);
 n['#target-date'].value='2026-11-26';n['#target-date'].change();assert.doesNotMatch(n['#session-chart'].innerHTML,/session-row selected/);assert.match(n['#session-comment'].textContent,/Selected endpoint N\/A/);
 n['#base-date'].value='2026-12-17';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();
 assert.equal(n['#session-expiry-details'].hidden,false);assert.match(n['#session-expiry-summary'].textContent,/534 modeled/);assert.match(n['#session-expiry-text'].textContent,/Expiry NET \+28,050\.28; surviving NET −35\.88/);assert.match(n['#session-chart'].innerHTML,/28,014\.4/);
 assert.equal(n['#decision-ladder-action'].textContent,'NO TRADE');
 n['#chart-mode-expiry'].click();assert.equal(n['#session-view'].hidden,true);assert.equal(n['#expiry-view'].hidden,false);assert.equal(n['#target-date'].value,'2026-12-18');
 n['#chart-mode-session'].click();assert.equal(n['#session-view'].hidden,false);
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 assert.equal(n['#session-expiry-details'].hidden,true);assert.equal(n['#session-expiry-text'].textContent,'');
});
test('session chart fails closed on missing companion while expiry remains selectable',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),x=setup(b,undefined,'fail');await x.ok(data);await new Promise(setImmediate);
 const n=x.nodes;assert.match(n['#session-source'].textContent,/detail unavailable/);assert.equal(n['#session-chart'].innerHTML,'');
 n['#chart-mode-expiry'].click();assert.match(n['#expiry-chart'].innerHTML,/Settlement/);
});

test('synthetic two endpoints on one NY date remain distinct and terminal instant selected',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 // Invented additional endpoint after actual session close for layout/selection only.
 const k=b.bases.findIndex(x=>x.date==='2026-12-01'),f=b.bases[k].forward,d=detail.bases[k],p=d.daily_path;
 const endpoint='2026-12-02T22:00:00+00:00';const first=p.intervals[0],tail=structuredClone(first);
 f.target=endpoint;f.elapsed_seconds+=2700;d.target=endpoint;p.target=endpoint;
 for(const g of ['modeled_total','modeled_surviving','modeled_expiry_interval'])for(const j of Object.keys(first[g])){first[g][j]/=2;tail[g][j]/=2;}
 tail.kind='explicit_target';tail.session=null;tail.previous_target=first.target;tail.target='2026-12-02T17:00:00-05:00';tail.elapsed_seconds+=2700;tail.increment_seconds=2700;p.intervals.push(tail);
 const x=setup(b,undefined,detail);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;n['#base-date'].value='2026-12-01';n['#base-date'].change();n['#target-date'].value='2026-12-02';n['#target-date'].change();
 assert.equal((n['#session-chart'].innerHTML.match(/class="session-net-bar"/g)||[]).length,2);
 assert.match(n['#session-chart'].innerHTML,/data-endpoint="2026-12-02T16:15:00-05:00"/);
 assert.match(n['#session-chart'].innerHTML,/class="session-row selected" data-endpoint="2026-12-02T17:00:00-05:00"/);
 assert.match(n['#selected-interval'].innerHTML,/16:15 → 2026-12-02 17:00 NY/);
});

test('actual trade/live quantities by reported expiry share scale and stay separate',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const x=setup(b,undefined,detail);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();
 n['#chart-mode-trades'].click();assert.equal(n['#quantity-view'].hidden,false);assert.equal(n['#session-view'].hidden,true);
 assert.match(n['#quantity-summary'].textContent,/Long 84,565 · Short 119,052 · NET −34,487 · Unknown 346,720/);
 assert.match(n['#quantity-chart'].innerHTML,/data-expiry="2026-12-18"/);assert.match(n['#quantity-chart'].innerHTML,/long 35,974, short 36,401, net −427, unknown 106,883/);
 assert.match(n['#quantity-chart'].innerHTML,/class="quantity-row selected" data-expiry="2026-12-18"/);
 const scale=n['#quantity-chart'].innerHTML.match(/±([0-9,]+) contracts/)[1];
 n['#chart-mode-live'].click();assert.match(n['#quantity-summary'].textContent,/Long 102,435 · Short 144,993 · NET −42,558 · Unknown 797,641/);
 assert.match(n['#quantity-chart'].innerHTML,/long 29,731, short 38,065, net −8,334, unknown 253,600/);assert.equal(n['#quantity-chart'].innerHTML.match(/±([0-9,]+) contracts/)[1],scale);
 assert.equal(n['#target-date'].value,'2026-12-18');assert.match(n['#quantity-comment'].textContent,/not observed dealer holdings/);
 n['#base-date'].value='2026-11-23';n['#base-date'].change();assert.doesNotMatch(n['#quantity-summary'].textContent,/797,641/);
 n['#chart-mode-session'].click();assert.equal(n['#quantity-view'].hidden,true);assert.equal(n['#session-view'].hidden,false);
});
test('quantity totals and selected/prior/current reconciliation fail closed',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 for(const mutate of [d=>{d.bases[1].selected_trades.total.unknown_side_qty+=1;d.bases[1].selected_trades.total.traded_qty+=1;},
  d=>{const row=d.bases[1].cumulative_live.buckets[0].current_live;row.call.unknown_side_qty+=1;row.total.unknown_side_qty+=1;d.bases[1].cumulative_live.current_live.unknown_side_qty+=1;},
  d=>{d.bases[1].selected_trades.buckets[0].total.dealer_long_proxy_rows+=1;d.bases[1].selected_trades.buckets[0].total.trade_rows+=1;}]){
   const k=structuredClone(detail);mutate(k);const x=setup(b,undefined,k);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;n['#chart-mode-live'].click();assert.match(n['#quantity-source'].textContent,/Quantity N\/A/);assert.equal(n['#quantity-chart'].innerHTML,'');assert.match(n['#target-center'].textContent,/NET/);
 }
});

test('real equal long and short trades net zero does not erase gross activity or surviving inventory',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const x=setup(b,undefined,detail);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;n['#base-date'].value='2026-12-01';n['#base-date'].change();n['#target-date'].value='2028-01-21';n['#target-date'].change();
 n['#chart-mode-trades'].click();assert.match(n['#quantity-chart'].innerHTML,/2028-01-21 reported expiry · selected-day gross · long 4, short 4, net 0, unknown 2,224/);
 n['#chart-mode-live'].click();assert.match(n['#quantity-chart'].innerHTML,/2028-01-21 reported expiry · netted cumulative · long 251, short 2,655, net −2,404, unknown 9,667/);
});

test('Trade finder is separate: real next session coverage, local horizon switches, existing target and tabs preserved',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const x=setup(b,undefined,detail);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 const horizon=n['#target-center'].textContent;
 n['#trade-next'].click();n['#tab-tradefinder'].click();assert.equal(n['#panel-tradefinder'].hidden,false);assert.equal(n['#panel-flow'].hidden,true);
 assert.equal(n['#trade-action'].textContent,'NO TRADE · Direction unresolved');assert.match(n['#trade-check'].textContent,/price\/flow reaction, underlying activity and executable option liquidity/);assert.match(n['#trade-base'].textContent,/2026-11-24 17:00 NY/);assert.match(n['#trade-coverage'].textContent,/2026-11-25 16:15 NY/);
 assert.match(n['#trade-net'].textContent,/NET \+38\.1m/);assert.match(n['#trade-range'].textContent,/−694\.7 to \+770\.91m.*direction unresolved/);assert.equal(n['#trade-graph'].hidden,false);
 n['#trade-swing24'].click();assert.equal(n['#trade-action'].textContent,'NO TRADE · Research pending');await settleStrike(()=>n['#trade-coverage'].textContent.includes('N/A'));assert.match(n['#trade-coverage'].textContent,/No computed swing endpoint/);
 assert.equal(n['#trade-net'].textContent,'');assert.equal(n['#trade-range'].textContent,'');assert.equal(n['#trade-graph'].innerHTML,'');
 assert.equal(n['#trade-endpoint-wrap'].hidden,true);assert.equal(n['#trade-endpoint'].disabled,true);assert.equal(n['#trade-swing24']['aria-pressed'],'true');assert.equal(n['#target-date'].value,'2026-12-01');assert.equal(n['#target-center'].textContent,horizon);
 n['#trade-swing48'].click();assert.match(n['#trade-check'].textContent,/rates/);assert.equal(n['#target-date'].value,'2026-12-01');
 n['#trade-next'].click();n['#target-date'].value='2026-11-27';n['#target-date'].change();assert.match(n['#trade-coverage'].textContent,/2026-11-25 16:15/);assert.match(n['#trade-net'].textContent,/\+38\.1m/);
 n['#base-date'].value='2026-11-25';n['#base-date'].change();assert.match(n['#trade-coverage'].textContent,/2026-11-27 13:15/);assert.doesNotMatch(n['#trade-net'].textContent,/\+38\.1m/);
 chooseAnalysis(n,'flow');assert.equal(n['#panel-flow'].hidden,false);assert.equal(n['#panel-tradefinder'].hidden,true);assert.equal(n['#base-date'].value,'2026-11-25');assert.equal(n['#target-date'].value,'2026-11-27');
 assert.match(html,/id="trade-action">NO TRADE · Research pending/);
});

test('Trade finder window boundaries use NY calendar days and only actual supplied endpoint rows',()=>{
 const x=setup(),asOf='2026-11-24T22:00:00+00:00';
 const mk=(d,kind='session_close',session=2)=>({target:d,kind,session});
 const rows=[mk('2026-11-25T21:15:00Z','session_close',1),mk('2026-12-08T02:00:00Z'),mk('2026-12-08T21:15:00Z'),mk('2026-12-21T21:15:00Z'),mk('2026-12-22T21:15:00Z'),mk('2027-01-19T21:15:00Z','explicit_target',null),mk('2027-01-20T21:15:00Z')];
 const extra=[mk('2026-11-30T21:15:00Z','session_close',3),mk('2027-02-25T21:15:00Z','session_close',60)];
 assert.deepEqual(x.researchRows(asOf,extra,'all'),extra);
 assert.deepEqual(x.researchRows(asOf,rows,'next'),[rows[0]]);
 assert.deepEqual(x.researchRows(asOf,rows,'swing24'),[rows[2],rows[3]]);
 assert.deepEqual(x.researchRows(asOf,rows,'swing48'),[rows[4],rows[5]]);
 const swing=x.researchRows(asOf,rows,'swing24');assert.equal(x.selectResearchEndpoint(swing,rows[3].target),rows[3]);assert.equal(x.selectResearchEndpoint(swing,'2027-01-19T21:15:00Z'),rows[2]);assert.equal(x.selectResearchEndpoint([],'invalid'),null);
 assert.deepEqual(x.researchRows(asOf,[mk('2026-11-25T15:00:00Z','explicit_target',null)],'next'),[]);
 assert.deepEqual(x.researchRows(asOf,[mk('2026-11-24T23:00:00Z','session_close',1)],'next'),[]);
});

test('Trade finder fails closed if companion unavailable, manual forward demo never supplies candidates',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 for(const d of ['fail',{...detail,schema_version:99}]){
  const x=setup(b,undefined,d);await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
  n['#tab-tradefinder'].click();assert.equal(n['#trade-action'].textContent,'NO TRADE · Data unavailable');assert.match(n['#trade-coverage'].textContent,/Detail unavailable · N\/A/);
  n['#trade-swing24'].click();assert.equal(n['#trade-net'].textContent,'');assert.equal(n['#trade-graph'].hidden,true);
  chooseAnalysis(n,'greeks');n['#forward-demo'].click();n['#tab-tradefinder'].click();assert.match(n['#trade-coverage'].textContent,/N\/A/);assert.equal(n['#trade-net'].textContent,'');
 }
});

test('Next-session status distinguishes missing, zero, unresolved and one-sided conditional ranges without trade or liquidity claims',()=>{
 const x=setup(),band=(low,center,high)=>({low_usd:low,center_usd:center,high_usd:high});
 for(const a of [null,band(-1,null,1),band(-1,5,1),band(1,0,-1),band(0,0,Infinity)])
  assert.equal(x.nextSessionStatus(a,1).action,'NO TRADE · Data unavailable');
 assert.equal(x.nextSessionStatus(band(0,0,0),0).action,'NO TRADE · Data unavailable');
 for(const a of [band(-1,0,1),band(0,0,0),band(0,1,2),band(-2,-1,0)])
  assert.equal(x.nextSessionStatus(a,1).action,'NO TRADE · Direction unresolved');
 for(const a of [band(1,2,3),band(-3,-2,-1)])
  assert.equal(x.nextSessionStatus(a,1).action,'NO TRADE · Confirmation missing');
});

function strikeRealFetch(url){
 const raw=fs.readFileSync(path.join(root,url));
 return Promise.resolve({ok:true,json:async()=>JSON.parse(raw),arrayBuffer:async()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)});
}
async function settleStrike(predicate){for(let i=0;i<80;i++){if(predicate())return;await new Promise(r=>setTimeout(r,5));}assert.fail('strike view did not settle');}
test('real strike price levels lazy load exact base, selectable expiry/strike, quantity modes and missing date',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const urls=[];const x=setup(b,undefined,detail,url=>{urls.push(url);return strikeRealFetch(url)});await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 assert.deepEqual(urls,[]);n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();
 n['#chart-mode-levels'].click();await settleStrike(()=>n['#strike-source'].textContent.includes('7202.45')||n['#strike-source'].textContent.includes('7,202.45'));assert.equal(n['#strike-view'].hidden,false);assert.equal(n['#quantity-view'].hidden,true);
 assert.deepEqual(urls,['data/strike-index.json','data/strikes/2026-11-24/base.json']);assert.match(n['#strike-caption'].textContent,/Showing 12 of/);
 n['#strike-target'].click();n['#strike-focus'].value='7300';n['#strike-focus'].change();
 assert.match(n['#strike-summary'].textContent,/7,300.*long 346.*short 1,529.*net −1,183.*unknown 7,476/);
 assert.match(n['#strike-detail'].textContent,/Call L 346 \/ S 0 \/ U 2,468 · Put L 0 \/ S 1,529 \/ U 5,008/);
 n['#strike-trades'].click();assert.match(n['#strike-summary'].textContent,/long 539.*short 1,105.*net −566.*unknown 2,041/);
 assert.equal(n['#target-date'].value,'2026-12-18');assert.match(n['#strike-caption'].textContent,/Spot outside visible strikes/);
 n['#target-date'].value='2026-12-19';n['#target-date'].change();await settleStrike(()=>n['#strike-caption'].textContent.includes('N/A'));assert.equal(n['#strike-chart'].innerHTML,'');
 n['#base-date'].value='2026-12-01';n['#base-date'].change();await settleStrike(()=>n['#strike-source'].textContent.includes('N/A'));assert.equal(n['#strike-summary'].textContent,'');assert.equal(n['#strike-chart'].innerHTML,'');
 n['#chart-mode-session'].click();assert.equal(n['#strike-view'].hidden,true);assert.equal(n['#session-view'].hidden,false);
});
test('strike schema and hash reject malformed source, 503 clears chart, reopen recovers, late base never paints',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const idx=JSON.parse(fs.readFileSync(path.join(root,'data/strike-index.json'))),base=JSON.parse(fs.readFileSync(path.join(root,idx.bases[1].file)));
 const ctl=setup();assert.ok(ctl.validateStrikeIndex(idx));assert.ok(ctl.validateStrikeBase(base,idx.bases[1]));
 assert.equal(ctl.validateStrikeIndex({...idx,extra:'raw'}),null);
 assert.equal(ctl.validateStrikeIndex({...idx,bases:[{...idx.bases[0],file:'https://example.com/raw'}]}),null);
 for(const p of [{...base,columns:base.columns.slice(1)},{...base,rows:[...base.rows.slice(0,-1),[...base.rows.at(-1),'raw']]},{...base,coverage:{...base.coverage,live_rows:0}}])
  assert.equal(ctl.validateStrikeBase(p,idx.bases[1]),null);
 let failure=true;let delayedResolve;
 const x=setup(b,undefined,detail,url=>{
  if(url.endsWith('2026-11-23/base.json'))return new Promise(r=>delayedResolve=()=>strikeRealFetch(url).then(r));
  if(failure&&url.endsWith('2026-11-24/base.json'))return Promise.resolve({ok:false,status:503});
  return strikeRealFetch(url);
 });await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#chart-mode-levels'].click();
 await settleStrike(()=>n['#strike-source'].textContent.includes('unavailable'));assert.equal(n['#strike-chart'].innerHTML,'');
 failure=false;n['#chart-mode-session'].click();n['#chart-mode-levels'].click();
 await settleStrike(()=>n['#strike-source'].textContent.includes('7,202.45'));
 n['#base-date'].value='2026-11-23';n['#base-date'].change();await settleStrike(()=>!!delayedResolve);
 n['#base-date'].value='2026-11-24';n['#base-date'].change();await settleStrike(()=>n['#strike-source'].textContent.includes('7,202.45'));
 delayedResolve();await new Promise(r=>setTimeout(r,40));assert.match(n['#strike-source'].textContent,/7,202.45/);
 const y=setup(b,undefined,detail,url=>url.endsWith('2026-11-24/base.json')?Promise.resolve({ok:true,arrayBuffer:async()=>new TextEncoder().encode(JSON.stringify(base)).buffer}):strikeRealFetch(url));
 await y.ok(data);await new Promise(setImmediate);y.nodes['#base-date'].value='2026-11-24';y.nodes['#base-date'].change();y.nodes['#chart-mode-levels'].click();await settleStrike(()=>y.nodes['#strike-source'].textContent.includes('unavailable'));assert.equal(y.nodes['#strike-chart'].innerHTML,'');
});

test('strike Greek grouping models only covered signed rows, sums disjoint expiry/right radii and distinguishes null from zero',()=>{
 const x=setup(),base=JSON.parse(fs.readFileSync(path.join(root,'data/strikes/2026-11-24/base.json')));
 const r=x.groupedStrikeExposure(base,'2026-12-18','gex').find(r=>r.strike===7300);
 assert.ok(Math.abs(r.center+58720369.00499999)<1e-4);
 assert.ok(Math.abs(r.radius-391021264.5195708)<1e-4);
 assert.equal(r.modeled,2);assert.equal(r.total,2);
 const d=x.groupedStrikeExposure(base,'2026-12-18','dex').find(r=>r.strike===7300);
 assert.ok(Math.abs(d.center-734131019.4421146)<1e-4);
 assert.ok(Math.abs(d.radius-2807653256.925842)<1e-4);
 const missing=x.groupedStrikeExposure(base,'2026-12-18','gex').find(r=>r.strike===200);
 assert.equal(missing.center,null);assert.equal(missing.radius,null);assert.equal(missing.modeled,0);assert.ok(missing.total>0);
 const modelRow=(date,right,total,modeled,center,radius)=>[date,7300,right,0,0,0,0,0,0,0,0,total,modeled,center,radius,center,radius,modeled,null];
 const toy={rows:[modelRow('2026-12-18','call',2,1,100,50),modelRow('2026-12-18','put',1,1,-100,20),modelRow('2026-12-21','call',1,0,null,null)]};
 const t=x.groupedStrikeExposure(toy,null,'gex')[0];assert.equal(t.center,0);assert.equal(t.radius,70);assert.equal(t.modeled,2);assert.equal(t.total,4);
 assert.equal(x.groupedStrikeExposure(toy,'2026-12-21','gex')[0].center,null);
});
test('real GEX and DEX modes show exact strike center and conditional range, no extra fetch or false hedge direction',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const urls=[];const x=setup(b,undefined,detail,url=>{urls.push(url);return strikeRealFetch(url)});await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();
 n['#chart-mode-levels'].click();await settleStrike(()=>n['#strike-source'].textContent.includes('7,202.45'));
 n['#strike-target'].click();n['#strike-focus'].value='7300';n['#strike-focus'].change();n['#strike-gex'].click();
 assert.match(n['#strike-title'].textContent,/GEX · USD m per \+1% SPX/);
 assert.match(n['#strike-summary'].textContent,/7,300 · GEX −58\.72 · range −449\.74 to \+332\.3 · 2\/2 modeled/);
 assert.match(n['#strike-caption'].textContent,/Opposite local hedge for \+1% SPX: \+58\.72 .*not a future order/);
 assert.ok(n['#strike-chart'].innerHTML.includes('strike-greek-range'));
 assert.equal(n['#strike-gex']['aria-pressed'],'true');assert.equal(n['#strike-live']['aria-pressed'],'false');
 n['#strike-dex'].click();assert.match(n['#strike-title'].textContent,/DEX · USD m$/);assert.match(n['#strike-summary'].textContent,/DEX \+734\.13 · range −2,073\.52 to \+3,541\.78 · 2\/2 modeled/);assert.doesNotMatch(n['#strike-caption'].textContent,/Opposite local hedge/);
 n['#strike-focus'].value='200';n['#strike-focus'].change();assert.match(n['#strike-summary'].textContent,/DEX N\/A · 0\/1 modeled/);
 n['#strike-focus'].value='7300';n['#strike-focus'].change();n['#strike-live'].click();assert.match(n['#strike-title'].textContent,/option contracts/);assert.match(n['#strike-summary'].textContent,/long 346.*short 1,529/);
 assert.deepEqual(urls,['data/strike-index.json','data/strikes/2026-11-24/base.json']);
 n['#strike-gex'].click();n['#target-date'].value='2026-12-19';n['#target-date'].change();await settleStrike(()=>n['#strike-caption'].textContent.includes('N/A'));assert.equal(n['#strike-summary'].textContent,'');assert.equal(n['#strike-chart'].innerHTML,'');
});
test('all manifest-listed actual strike intervals validate, exact row coverage and totals; missing vs modeled zero',()=>{
 const x=setup(),idx=JSON.parse(fs.readFileSync(path.join(root,'data/strike-index.json')));
 const digest=raw=>require('node:crypto').createHash('sha256').update(raw).digest('hex');let validated=0;
 for(const b of idx.bases){const raw=fs.readFileSync(path.join(root,b.file)),base=JSON.parse(raw);assert.equal(digest(raw),b.sha256);assert.ok(x.validateStrikeBase(base,b));for(const e of b.intervals){if(e.availability!=='available')continue;const raw=fs.readFileSync(path.join(root,e.file));assert.equal(digest(raw),e.sha256);const p=JSON.parse(raw);assert.ok(x.validateStrikeInterval(p,b,e,base),e.file);validated++;}}
 assert.equal(validated,idx.bases.reduce((n,b)=>n+b.intervals.filter(e=>e.availability==='available').length,0));assert.ok(validated>=37);
 const b=idx.bases[1],base=JSON.parse(fs.readFileSync(path.join(root,b.file))),e=b.intervals.find(r=>r.target_date==='2026-12-18');
 const p=JSON.parse(fs.readFileSync(path.join(root,e.file)));const r=x.groupedStrikeInterval(base,p,'2026-12-18').find(r=>r.strike===7300);
 assert.ok(Math.abs(r.buy-1025667051.2380654)<1e-4);assert.equal(r.sell,0);assert.equal(r.crossing,2);assert.ok(Math.abs(r.radius-3423102974.559622)<1e-4);
 const prev=JSON.parse(fs.readFileSync(path.join(root,b.intervals.find(r=>r.target_date==='2026-12-17').file))),after=JSON.parse(fs.readFileSync(path.join(root,b.intervals.find(r=>r.target_date==='2026-12-21').file)));
 assert.ok(Math.abs(x.groupedStrikeInterval(base,prev,'2026-12-18').find(r=>r.strike===7300).center+90175452)<1);
 const z=x.groupedStrikeInterval(base,after,'2026-12-18').find(r=>r.strike===7300);assert.equal(z.center,0);assert.equal(z.expired,2);
 assert.equal(x.groupedStrikeInterval(base,p,'2026-12-18').find(r=>r.strike===200).center,null);
 for(const bad of [{...p,base_sha256:'0'.repeat(64)},{...p,target:e.previous_target},{...p,rows:p.rows.slice(1)},{...p,rows:[[...p.rows[0],null],...p.rows.slice(1)]},{...p,counts:[0,0,0]},{...p,total:[0,0,0,0]}]) assert.equal(x.validateStrikeInterval(bad,b,e,base),null);
});
test('flow UI lazily reads only selected exact interval, preserves chosen expiry across days and recovers missing',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const urls=[];const x=setup(b,undefined,detail,url=>{urls.push(url);return strikeRealFetch(url)});await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();n['#chart-mode-levels'].click();await settleStrike(()=>n['#strike-source'].textContent.includes('7,202.45'));
 n['#strike-target'].click();n['#strike-focus'].value='7300';n['#strike-focus'].change();n['#strike-flow'].click();
 await settleStrike(()=>n['#strike-summary'].textContent.includes('NET +1,025.67'));assert.match(n['#strike-summary'].textContent,/BUY \+1,025\.67 · SELL 0 · NET \+1,025\.67 · range −2,397\.44 to \+4,448\.77/);assert.match(n['#strike-source'].textContent,/2026-12-17 16:15 → 2026-12-18 16:15 NY/);assert.match(n['#strike-detail'].textContent,/2 crossing/);
 assert.equal(n['#strike-expiry-select'].hidden,false);n['#strike-expiry-select'].value='2026-12-18';n['#strike-expiry-select'].change();
 n['#target-date'].value='2026-12-17';n['#target-date'].change();await settleStrike(()=>n['#strike-summary'].textContent.includes('NET −90.18'));assert.match(n['#strike-source'].textContent,/Reported expiry 2026-12-18/);
 n['#target-date'].value='2026-12-21';n['#target-date'].change();await settleStrike(()=>n['#strike-summary'].textContent.includes('NET 0'));assert.match(n['#strike-detail'].textContent,/2 expired/);
 assert.deepEqual(urls.filter(u=>u.includes('interval-')),['data/strikes/2026-11-24/interval-17.json','data/strikes/2026-11-24/interval-16.json','data/strikes/2026-11-24/interval-18.json']);
 n['#target-date'].value='2026-12-19';n['#target-date'].change();await settleStrike(()=>n['#strike-caption'].textContent.includes('N/A'));assert.equal(n['#strike-chart'].innerHTML,'');
 n['#strike-live'].click();assert.equal(n['#strike-expiry-select'].hidden,true);n['#strike-all'].click();assert.ok(n['#strike-chart'].innerHTML);
});
test('flow bad hash and 503 fail closed, slow interval cannot repaint another target',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 let delayed,fail=true;const x=setup(b,undefined,detail,url=>{
  if(url.endsWith('interval-17.json')&&fail)return Promise.resolve({ok:false,status:503});
  if(url.endsWith('interval-16.json'))return new Promise(r=>delayed=()=>strikeRealFetch(url).then(r));
  return strikeRealFetch(url);
 });await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();n['#chart-mode-levels'].click();await settleStrike(()=>n['#strike-source'].textContent.includes('7,202.45'));n['#strike-target'].click();n['#strike-focus'].value='7300';n['#strike-focus'].change();n['#strike-flow'].click();
 await settleStrike(()=>n['#strike-caption'].textContent.includes('unavailable'));assert.equal(n['#strike-chart'].innerHTML,'');
 fail=false;n['#strike-live'].click();n['#strike-flow'].click();await settleStrike(()=>n['#strike-summary'].textContent.includes('NET +1,025.67'));
 n['#strike-expiry-select'].value='2026-12-18';n['#strike-expiry-select'].change();n['#target-date'].value='2026-12-17';n['#target-date'].change();await settleStrike(()=>!!delayed);
 n['#target-date'].value='2026-12-21';n['#target-date'].change();await settleStrike(()=>n['#strike-summary'].textContent.includes('NET 0'));delayed();await new Promise(r=>setTimeout(r,60));assert.match(n['#strike-summary'].textContent,/NET 0/);
 const y=setup(b,undefined,detail,url=>url.endsWith('interval-17.json')?Promise.resolve({ok:true,arrayBuffer:async()=>new TextEncoder().encode('{}').buffer}):strikeRealFetch(url));
 await y.ok(data);await new Promise(setImmediate);const z=y.nodes;z['#base-date'].value='2026-11-24';z['#base-date'].change();z['#target-date'].value='2026-12-18';z['#target-date'].change();z['#chart-mode-levels'].click();await settleStrike(()=>z['#strike-source'].textContent.includes('7,202.45'));z['#strike-flow'].click();await settleStrike(()=>z['#strike-caption'].textContent.includes('unavailable'));assert.equal(z['#strike-chart'].innerHTML,'');z['#strike-live'].click();assert.ok(z['#strike-chart'].innerHTML);
});
test('swing endpoint merge distinguishes preceding clock, suppresses exact duplicate, only published sessions',()=>{
 const x=setup(),asof='2026-11-24T22:00:00+00:00',target='2026-12-08T21:15:00Z',previous='2026-12-07T21:15:00Z';
 const daily=[{target,previous_target:previous,kind:'session_close',session:9},{target:'2026-12-09T21:15:00Z',previous_target:target,kind:'explicit_target'}];
 const available={target:'2026-12-08T16:15:00-05:00',previous_target:'2026-12-07T16:15:00-05:00',endpoint_kind:'session_close',availability:'available'};
 const entry={intervals:[available,{...available,previous_target:'2026-12-04T16:15:00-05:00'},{...available,target:'2026-12-09T16:15:00-05:00',availability:'computed_not_published'}]};
 const rows=x.swingSources(asof,daily,entry,'swing24');
 assert.equal(rows.length,2);assert.deepEqual(rows.map(r=>r.source).sort(),['daily','strike']);assert.notEqual(rows[0].key,rows[1].key);
});
test('actual long endpoints use exact validated preceding flow and keep global target independent; appended base fallback',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const urls=[];const x=setup(b,undefined,detail,url=>{urls.push(url);return strikeRealFetch(url)});await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#trade-next'].click();n['#tab-tradefinder'].click();assert.match(n['#trade-coverage'].textContent,/2026-12-28 16:15/);assert.match(n['#trade-net'].textContent,/NET −268\.72m/);assert.match(n['#trade-graph'].innerHTML,/Gross SELL 1,885\.48m/);assert.match(n['#trade-graph'].innerHTML,/Gross BUY 1,616\.76m/);assert.equal(urls.length,0);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'data/strike-index.json'))),latest=manifest.bases.find(b=>b.date==='2026-12-24');
 const money=x=>(x<0?'−':x>0?'+':'')+(Math.abs(x)/1e6).toLocaleString('en-US',{maximumFractionDigits:2});
 n['#trade-swing24'].click();
 if(latest){
  for(const [mode,count,day] of [['swing24',9,'2027-01-07'],['swing48',20,'2027-02-18']]){
   n['#trade-'+mode].click();await settleStrike(()=>n['#trade-endpoint'].options.length===count&&n['#trade-net'].textContent.includes('preceding interval only'));
   const record=latest.intervals.find(e=>e.target_date===day);assert.equal(record.availability,'available');
   const option=n['#trade-endpoint'].options.find(o=>o.text.includes(day.slice(5)+' 16:15 NY'));assert.ok(option);
   n['#trade-endpoint'].value=option.value;n['#trade-endpoint'].change();
   const interval=JSON.parse(fs.readFileSync(path.join(root,record.file)));
   await settleStrike(()=>n['#trade-net'].textContent.includes('NET '+money(interval.total[2])+'m'));
   assert.match(n['#trade-coverage'].textContent,new RegExp(count+' computed endpoints'));assert.match(n['#trade-range'].textContent,/2303\/7668 rows/);
   assert.equal(n['#target-date'].value,'2026-12-28');assert.match(n['#trade-action'].textContent,/NO TRADE/);
  }
  assert.ok(urls.filter(u=>u.includes('interval-')).length<=3,'only selected intervals loaded');
  n['#trade-swing24'].click();
 }else{await settleStrike(()=>n['#trade-coverage'].textContent.includes('N/A'));assert.equal(n['#trade-graph'].hidden,true);assert.equal(urls.length,1);}
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-01';n['#target-date'].change();
 await settleStrike(()=>n['#trade-net'].textContent.includes('NET +51.38m'));
 assert.match(n['#trade-coverage'].textContent,/10 computed endpoints · 2026-12-07 16:15 → 2026-12-08 16:15 NY · strike path/);
 assert.equal(n['#trade-endpoint-wrap'].hidden,false);assert.equal(n['#trade-endpoint'].options.length,10);
 assert.equal(n['#trade-action'].textContent,'NO TRADE · Research pending');
 const opt=n['#trade-endpoint'].options.find(o=>o.text.includes('12-09 16:15'));
 n['#trade-endpoint'].value=opt.value;n['#trade-endpoint'].change();await settleStrike(()=>n['#trade-net'].textContent.includes('NET +50.6m'));assert.match(n['#trade-coverage'].textContent,/2026-12-08 16:15 → 2026-12-09 16:15 NY/);assert.match(n['#trade-graph'].innerHTML,/Gross SELL 181\.56m/);assert.match(n['#trade-graph'].innerHTML,/Gross BUY 232\.16m/);assert.equal(n['#target-date'].value,'2026-12-01');
 n['#trade-swing48'].click();await settleStrike(()=>n['#trade-coverage'].textContent.includes('N/A'));assert.equal(n['#trade-net'].textContent,'');
 n['#base-date'].value='2026-11-23';n['#base-date'].change();await settleStrike(()=>n['#trade-net'].textContent.includes('NET −52.93m'));assert.match(n['#trade-coverage'].textContent,/1 computed endpoint · 2026-12-18 16:15 → 2026-12-21 16:15 NY/);assert.equal(n['#trade-endpoint-wrap'].hidden,true);
 n['#base-date'].value='2026-12-23';n['#base-date'].change();await settleStrike(()=>n['#trade-coverage'].textContent.includes('N/A'));assert.equal(n['#trade-net'].textContent,'');
 n['#trade-next'].click();assert.match(n['#trade-coverage'].textContent,/2026-12-24 13:15/);assert.match(n['#trade-net'].textContent,/NET −48\.09m/);
});
test('swing late response and missing strike file cannot override valid next session',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 let delayed,fail=true;const urls=[];const x=setup(b,undefined,detail,url=>{urls.push(url);if(url==='data/strike-index.json'&&fail)return Promise.resolve({ok:false,status:503});if(url.includes('interval-'))return new Promise(r=>delayed=()=>strikeRealFetch(url).then(r));return strikeRealFetch(url)});
 await x.ok(data);await new Promise(setImmediate);const n=x.nodes;n['#tab-tradefinder'].click();n['#trade-swing24'].click();await settleStrike(()=>n['#trade-coverage'].textContent.includes('unavailable'));assert.equal(n['#trade-net'].textContent,'');
 n['#trade-next'].click();assert.match(n['#trade-net'].textContent,/NET −268\.72m/);fail=false;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#trade-swing24'].click();await settleStrike(()=>!!delayed);
 n['#base-date'].value='2026-12-24';n['#base-date'].change();n['#trade-next'].click();delayed();await new Promise(r=>setTimeout(r,60));
 assert.match(n['#trade-net'].textContent,/NET −268\.72m/);assert.match(n['#trade-coverage'].textContent,/2026-12-28 16:15/);
});
test('strike-expiry heatmap aggregates actual same-base GEX and distinguishes absent/no-live/unmodeled/zero',()=>{
 const x=setup(),b=JSON.parse(fs.readFileSync(path.join(root,'data/strikes/2026-11-24/base.json')));
 const m=x.heatmapCells(b);
 const a=m.cells.get('2026-12-18|7300');assert.ok(Math.abs(a.center+58720369.0)<1);assert.equal(a.modeled,2);assert.equal(a.total,2);assert.equal(a.ambiguous,true);
 const partial=m.cells.get('2026-12-18|7305');assert.equal(partial.status,'partial');assert.equal(partial.modeled,1);assert.equal(partial.total,2);
 const row=(k,right,total,modeled,center,radius)=>['2026-12-18',k,right,0,0,0,0,0,0,0,0,total,modeled,center,radius,center,radius,modeled,null];
 const toy=x.heatmapCells({rows:[row(1,'call',1,1,100,10),row(1,'put',1,1,-100,20),row(2,'call',1,1,0,0),row(3,'call',1,0,null,null),row(4,'put',0,0,null,null),row(5,'put',1,1,20,20)]});
 assert.equal(toy.cells.get('2026-12-18|1').center,0);assert.equal(toy.cells.get('2026-12-18|1').radius,30);assert.equal(toy.cells.get('2026-12-18|1').ambiguous,true);
 assert.equal(toy.cells.get('2026-12-18|2').center,0);assert.equal(toy.cells.get('2026-12-18|2').ambiguous,false);
 assert.equal(toy.cells.get('2026-12-18|3').status,'unmodeled');assert.equal(toy.cells.get('2026-12-18|4').status,'no_live');assert.equal(toy.cells.get('2026-12-18|5').ambiguous,true);
 assert.equal(toy.cells.get('2026-12-19|1'),undefined);
});
test('heatmap exact actual focus and local expiry preserves global dates, no interval fetch, missing base clears',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const urls=[];const x=setup(b,undefined,detail,url=>{urls.push(url);return strikeRealFetch(url)});await x.ok(data);await new Promise(setImmediate);const n=x.nodes;
 n['#base-date'].value='2026-11-24';n['#base-date'].change();n['#target-date'].value='2026-12-18';n['#target-date'].change();n['#chart-mode-levels'].click();await settleStrike(()=>n['#strike-source'].textContent.includes('7,202.45'));
 n['#strike-focus'].value='7300';n['#strike-focus'].change();n['#strike-heat'].click();
 assert.match(n['#strike-summary'].textContent,/2026-12-18 · 7,300 · GEX −58\.72 · range −449\.74 to \+332\.3 · 2\/2/);
 assert.match(n['#strike-caption'].textContent,/Showing 5\/.*5\/.*Target expiry 2026-12-18 highlighted/);
 assert.match(n['#strike-chart'].innerHTML,/heat-target-row/);assert.match(n['#strike-chart'].innerHTML,/heat-hatch/);
 assert.equal((n['#strike-chart'].innerHTML.match(/class="heat-cell"/g)||[]).length,25);
 n['#strike-focus'].value='7305';n['#strike-focus'].change();assert.match(n['#strike-summary'].textContent,/1\/2 modeled/);
 n['#strike-expiry-select'].value='2027-01-15';n['#strike-expiry-select'].change();assert.match(n['#strike-summary'].textContent,/2027-01-15/);
 assert.equal(n['#target-date'].value,'2026-12-18');assert.equal(n['#base-date'].value,'2026-11-24');
 assert.deepEqual(urls,['data/strike-index.json','data/strikes/2026-11-24/base.json']);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'data/strike-index.json'))),latest=manifest.bases.find(b=>b.date==='2026-12-24');
 if(latest){
  n['#base-date'].value='2026-12-24';n['#base-date'].change();
  await settleStrike(()=>n['#strike-source'].textContent.includes('2026-12-24')&&n['#strike-chart'].innerHTML.includes('heat-cell'));
  assert.ok(urls.includes(latest.file));assert.equal(urls.filter(u=>u.includes('interval-')).length,0);assert.equal(n['#target-date'].value,'2026-12-28');
 }
 n['#base-date'].value='2026-12-23';n['#base-date'].change();await settleStrike(()=>n['#strike-source'].textContent.includes('N/A'));
 assert.equal(n['#strike-summary'].textContent,'');assert.equal(n['#strike-chart'].innerHTML,'');assert.equal(n['#strike-expiry-select'].disabled,true);
 n['#tab-tradefinder'].click();await settleStrike(()=>n['#trade-net'].textContent.includes('48.09'));
});

test('Trade finder gross values are supplied, not inferred; zero vs unavailable and stale clearing',()=>{
 const x=setup(),g=x.nodes['#trade-graph'],p={modeled_row_count:1,supplied_row_count:1};
 const row={center_usd:0,low_usd:0,high_usd:0,gross_known_buy_usd:0,gross_known_sell_usd:0};
 x.drawTradeInterval({modeled_total:row},p);
 assert.match(g.innerHTML,/Gross SELL 0m/);assert.match(g.innerHTML,/Gross BUY 0m/);
 for(const invalid of [{...row,gross_known_buy_usd:null},{...row,gross_known_buy_usd:-10},{...row,gross_known_buy_usd:10}]){
  assert.equal(x.tradeKnownGross(invalid),null);x.drawTradeInterval({modeled_total:invalid},p);
  assert.match(g.innerHTML,/Known gross BUY \/ SELL N\/A/);assert.doesNotMatch(g.innerHTML,/trade-gross-buy/);
 }
 x.drawTradeInterval({modeled_total:row},{...p,modeled_row_count:0});
 assert.equal(g.hidden,true);assert.equal(g.innerHTML,'');assert.equal(g['aria-label'],'Modeled flow unavailable');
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

test('local replay strict validation, hash/coverage and known-at fail closed',async()=>{
 const x=setup(), good=syntheticReplay();assert.equal(await x.validateReplay(good),good);
 for(const mutate of [e=>e.source.extra=1,e=>e.source.historical_first_available_at_verified=true,e=>e.sessions[0].bars[1][4]++,e=>e.sessions[0].cash_observed_count++,e=>e.sessions[0].prior_context.known_at_ms=0,e=>e.sessions[2].cash_close_ms+=900000,e=>e.sessions[0].prior_context.conditional_hedge_usd.center_usd=40,e=>e.sessions[0].bars[0][2]=100,e=>e.sessions.reverse(),e=>e.sessions[0].bars[0][5]=2**53]){
  const e=structuredClone(good);mutate(e);await assert.rejects(x.validateReplay(e));
 }
});
test('replay visible prefix independent of future data and global controls; stale file clears',async()=>{
 const x=setup();await x.ok({rows:data.rows});const n=x.nodes,base=n['#base-date'].value,target=n['#target-date'].value; chooseAnalysis(n,'history');n['#replay-open'].click();assert.equal(n['#replay-history'].hidden,true);assert.equal(n['#global-head'].hidden,true);
 const f=e=>({size:10000,text:async()=>JSON.stringify(e)});
 const e=syntheticReplay();await x.replayFile(f(e));const first=n['#replay-prefix'].textContent;assert.match(first,/1 completed minutes.*09:29.*101.00 ES points/);
 const changed=structuredClone(e);changed.sessions[0].bars[2][4]=422;changed.sessions[0].bars[2][5]=100000;changed.sessions[0].bars_sha256=require('node:crypto').createHash('sha256').update(JSON.stringify(changed.sessions[0].bars)).digest('hex');
 await x.replayFile(f(changed));assert.equal(n['#replay-prefix'].textContent,first);
 n['#replay-time'].value='09:31';n['#replay-time'].change();assert.match(n['#replay-prefix'].textContent,/2 completed minutes.*09:30.*103.00/);
 n['#replay-time'].value='09:32';n['#replay-time'].change();assert.match(n['#replay-prefix'].textContent,/1 missing cash minutes/);
 n['#replay-day'].value='2026-12-24';n['#replay-day'].change();assert.equal(n['#replay-time'].max,'13:00');assert.equal(n['#replay-time'].value,'09:30');
 let release;const old=x.replayFile({size:100,text:()=>new Promise(r=>release=r)});await x.replayFile(f({}));assert.equal(n['#replay-prefix'].textContent,'N/A');release(JSON.stringify(e));await old;assert.equal(n['#replay-prefix'].textContent,'N/A');
 chooseAnalysis(n,'flow');assert.equal(n['#global-head'].hidden,false);assert.equal(n['#replay-history'].hidden,false);assert.equal(n['#base-date'].value,base);assert.equal(n['#target-date'].value,target);
});

test('Replay chart uses trailing clock window, exact OHLC/volume and no future scale/ARIA leakage',async()=>{
 const x=setup(),n=x.nodes,f=e=>({size:10000,text:async()=>JSON.stringify(e)}),crypto=require('node:crypto');
 chooseAnalysis(n,'history');n['#replay-open'].click();const e=syntheticReplay();await x.replayFile(f(e));
 const a=n['#replay-chart'],prefix=a.innerHTML,label=a['aria-label'],msg=n['#replay-chart-message'].textContent;
 assert.equal((prefix.match(/class="replay-candle /g)||[]).length,1);assert.match(label,/08:30–09:30 NY.*1 observed minutes.*59 unobserved slots.*O 100.00 H 102.50 L 98.50 C 101.00.*Volume 17 contracts/);
 assert.equal(n['#replay-prev'].disabled,true);assert.equal(n['#replay-next'].disabled,false);
 const changed=structuredClone(e);changed.sessions[0].bars[1][2]=100000;changed.sessions[0].bars[1][5]=1000000;changed.sessions[0].bars[2][4]=422;changed.sessions[0].bars_sha256=crypto.createHash('sha256').update(JSON.stringify(changed.sessions[0].bars)).digest('hex');
 await x.replayFile(f(changed));assert.equal(a.innerHTML,prefix);assert.equal(a['aria-label'],label);assert.equal(n['#replay-chart-message'].textContent,msg);
 n['#replay-next'].click();assert.match(n['#replay-prefix'].textContent,/09:31 NY/);assert.equal((a.innerHTML.match(/class="replay-candle /g)||[]).length,2);assert.match(a['aria-label'],/H 25000.00.*Volume 1000000/);
 n['#replay-prev'].click();assert.equal(a.innerHTML,prefix);assert.equal(a['aria-label'],label);
 n['#replay-next'].click();n['#replay-next'].click();assert.equal((a.innerHTML.match(/class="replay-candle /g)||[]).length,2);assert.match(n['#replay-prefix'].textContent,/1 missing cash minutes/);
 assert.match(a['aria-label'],/58 unobserved slots/);n['#replay-next'].click();assert.equal((a.innerHTML.match(/class="replay-candle /g)||[]).length,3);
 n['#replay-reset'].click();assert.equal(a.innerHTML,prefix);
 n['#replay-time'].value='10:34';n['#replay-time'].change();assert.equal(a.hidden,true);assert.equal(a.innerHTML,'');assert.match(n['#replay-chart-message'].textContent,/No completed bars/);
});
test('Replay transport pauses on manual clock/day/file/exit and stops at early cash close',async()=>{
 const x=setup(),n=x.nodes,f=e=>({size:10000,text:async()=>JSON.stringify(e)});chooseAnalysis(n,'history');n['#replay-open'].click();await x.replayFile(f(syntheticReplay()));
 n['#replay-play'].click();assert.equal(x.timerCount(),1);assert.equal(n['#replay-play'].textContent,'Pause');x.tickReplay();assert.equal(n['#replay-time'].value,'09:31');
 n['#replay-play'].click();assert.equal(x.timerCount(),0);x.tickReplay();assert.equal(n['#replay-time'].value,'09:31');
 n['#replay-play'].click();n['#replay-time'].value='09:32';n['#replay-time'].change();assert.equal(x.timerCount(),0);
 n['#replay-play'].click();n['#replay-day'].value='2026-12-24';n['#replay-day'].change();assert.equal(n['#replay-time'].value,'09:30');assert.equal(x.timerCount(),0);
 n['#replay-time'].value='12:59';n['#replay-time'].change();n['#replay-play'].click();x.tickReplay();assert.equal(n['#replay-time'].value,'13:00');assert.equal(x.timerCount(),0);assert.equal(n['#replay-next'].disabled,true);assert.equal(n['#replay-play'].disabled,true);
 n['#replay-reset'].click();n['#replay-play'].click();await x.replayFile(f({}));assert.equal(x.timerCount(),0);assert.equal(n['#replay-chart'].hidden,true);assert.equal(n['#replay-chart'].innerHTML,'');
 await x.replayFile(f(syntheticReplay()));n['#replay-play'].click();chooseAnalysis(n,'flow');assert.equal(x.timerCount(),0);assert.equal(n['#replay-chart'].innerHTML,'');assert.equal(n['#global-head'].hidden,false);
});

async function openPaper(e=syntheticReplay()){
 const x=setup(),n=x.nodes;chooseAnalysis(n,'history');n['#replay-open'].click();await x.replayFile({size:10000,text:async()=>JSON.stringify(e)});return x;
}
function paperForm(x,action='long'){
 const n=x.nodes;n['#replay-paper-'+action].click();
 const value={setup:'breakout practice',reason:'manual hypothesis',invalidation:'return to range',stop:'6',target:'10',slip:'0.25',fee:'0.25'};
 for(const [k,v] of Object.entries(value)){n['#replay-paper-'+k].value=v;n['#replay-paper-'+k].input();}
}
test('Paper explicit policy, no entry at decision, immutable snapshot and idempotent retry',async()=>{
 const x=await openPaper(),n=x.nodes;
 n['#replay-paper-long'].click();assert.equal(n['#replay-paper-freeze'].disabled,true);
 paperForm(x);
 for(const [k,bad] of [['stop',''],['target','0'],['slip','-1'],['fee','NaN'],['fee','Infinity']]){
  const el=n['#replay-paper-'+k],old=el.value;el.value=bad;el.input();assert.equal(n['#replay-paper-freeze'].disabled,true);el.value=old;el.input();
 }
 n['#replay-paper-fee'].value='0';n['#replay-paper-fee'].input();assert.equal(n['#replay-paper-freeze'].disabled,false);
 n['#replay-paper-fee'].value='0.25';n['#replay-paper-fee'].input();
 assert.match(n['#replay-paper-risk'].textContent,/6\.5 points.*gaps can exceed.*N\/A/);
 await x.paperFreeze();const r=x.paperRecords()[0];assert.equal(x.paperRecords().length,1);assert.equal(r.action,'LONG');assert.equal(r.decision_at_ms,syntheticReplay().sessions[0].cash_open_ms);assert.equal(r.planned_stop_loss_points,6.5);assert.equal(r.prior_known_at_verified,false);assert.equal(r.prior_context.known_at_ms,null);assert.equal(r.actual_order,false);assert.equal(r.quantity,null);
 assert.equal(r.prior_prefix_sha256,require('node:crypto').createHash('sha256').update(JSON.stringify(syntheticReplay().sessions[0].bars.slice(0,1))).digest('hex'));
 assert.equal(x.paperRecord(x.paperSession(),r),r);assert.throws(()=>x.paperRecord(x.paperSession(),{...r,action:'SHORT'}),/Conflicting/);
 await x.paperFreeze();assert.equal(x.paperRecords().length,1);assert.match(n['#replay-paper-record'].textContent,/LONG · 09:30 NY.*Stop 6 \/ target 10/);assert.doesNotMatch(n['#replay-paper-record'].textContent,/P\/L|entry price|profit/i);
 n['#replay-next'].click();assert.equal(n['#replay-paper-short'].disabled,true);n['#replay-prev'].click();assert.match(n['#replay-paper-state'].textContent,/Review only/);assert.equal(n['#replay-paper-long'].disabled,true);
});
test('Paper SKIP reasons, no risk fields, rewind hides future records and maintains per-day watermark',async()=>{
 const x=await openPaper(),n=x.nodes,base=n['#base-date'].value,target=n['#target-date'].value;
 const reasons=['missing_data','no_trigger','missed_trigger','conflicting_evidence','liquidity_or_cost','risk_limit','other'];
 for(const [i,reason] of reasons.entries()){
  if(i)n['#replay-next'].click();
  n['#replay-paper-skip'].click();n['#replay-paper-skip-reason'].value='invalid';n['#replay-paper-skip-reason'].input();assert.equal(n['#replay-paper-freeze'].disabled,true);
  n['#replay-paper-skip-reason'].value=reason;n['#replay-paper-skip-reason'].input();assert.equal(n['#replay-paper-risk'].textContent,'');assert.equal(n['#replay-paper-trade-fields'].hidden,true);await x.paperFreeze();
 }
 assert.equal(x.paperRecords().length,7);assert.ok(x.paperRecords().every(r=>r.policy===null&&r.invalidation===null&&r.planned_stop_loss_points===null));
 n['#replay-prev'].click();assert.doesNotMatch(n['#replay-paper-record'].textContent,/other/);assert.match(n['#replay-paper-state'].textContent,/Review only/);
 n['#replay-day'].value='2026-12-24';n['#replay-day'].change();assert.equal(n['#replay-paper-record'].textContent,'');assert.equal(n['#replay-paper-long'].disabled,false);
 n['#replay-day'].value='2026-12-22';n['#replay-day'].change();assert.match(n['#replay-paper-state'].textContent,/Review only/);assert.equal(n['#replay-paper-freeze'].disabled,true);
 assert.equal(n['#base-date'].value,base);assert.equal(n['#target-date'].value,target);
});
test('Paper rejects missing contiguous prior bar and stale in-flight freeze after clock/day/import',async()=>{
 const x=await openPaper(),n=x.nodes;
 let release;x.setDigest(()=>new Promise(r=>release=r));
 paperForm(x);const pending=x.paperFreeze();assert.equal(n['#replay-paper-freeze'].disabled,true);await x.paperFreeze();
 n['#replay-next'].click();n['#replay-prev'].click();release('a'.repeat(64));await pending;assert.equal(x.paperRecords().length,0);assert.match(n['#replay-paper-state'].textContent,/Review only/);
 n['#replay-next'].click();n['#replay-next'].click();assert.equal(n['#replay-paper-long'].disabled,true);assert.equal(n['#replay-paper-skip'].disabled,false);
 n['#replay-day'].value='2026-12-24';n['#replay-day'].change();paperForm(x);const stale=x.paperFreeze();n['#replay-day'].value='2026-12-23';n['#replay-day'].change();release('b'.repeat(64));await stale;assert.equal(x.paperRecords().length,0);
 paperForm(x);const staleImport=x.paperFreeze();await x.replayFile({size:2,text:async()=>'{}'});release('c'.repeat(64));await staleImport;assert.equal(x.paperRecords().length,0);assert.equal(n['#replay-paper-box'].hidden,true);
});
test('Paper frozen prefix remains invariant to mutated future bars with different provenance',async()=>{
 const e=syntheticReplay(),changed=structuredClone(e);changed.sessions[0].bars[1][2]+=10000;changed.sessions[0].bars[1][5]+=100000;changed.sessions[0].bars_sha256=require('node:crypto').createHash('sha256').update(JSON.stringify(changed.sessions[0].bars)).digest('hex');
 const a=await openPaper(e),b=await openPaper(changed);paperForm(a,'short');paperForm(b,'short');await a.paperFreeze();await b.paperFreeze();
 const x=a.paperRecords()[0],y=b.paperRecords()[0];assert.notEqual(x.session_bars_sha256,y.session_bars_sha256);assert.deepEqual(JSON.parse(JSON.stringify({...x,session_bars_sha256:null})),JSON.parse(JSON.stringify({...y,session_bars_sha256:null})));assert.equal(a.nodes['#replay-paper-record'].textContent,b.nodes['#replay-paper-record'].textContent);
});
test('Paper same-source reimport preserves the watermark and attempts; explicit exit is a new exercise',async()=>{
 const e=syntheticReplay(),x=await openPaper(e),n=x.nodes,f={size:10000,text:async()=>JSON.stringify(e)};
 n['#replay-next'].click();paperForm(x);await x.paperFreeze();assert.equal(x.paperRecords().length,1);
 await x.replayFile(f);assert.equal(n['#replay-paper-record'].textContent,'');assert.match(n['#replay-paper-state'].textContent,/Review only/);assert.equal(n['#replay-paper-long'].disabled,true);
 await x.replayFile({size:2,text:async()=>'{}'});assert.equal(n['#replay-paper-box'].hidden,true);await x.replayFile(f);assert.match(n['#replay-paper-state'].textContent,/Review only/);
 n['#replay-next'].click();assert.match(n['#replay-paper-record'].textContent,/LONG · 09:31 NY/);assert.equal(x.paperRecords().length,1);
 n['#replay-exit'].click();n['#replay-open'].click();await x.replayFile(f);assert.equal(x.paperRecords().length,0);assert.equal(n['#replay-paper-long'].disabled,false);
});

function outcomeFixture(rows,policy={stop_points:6,target_points:10,slippage_points:.25,cost_points:.25},action='LONG',end=5){
 const a=Date.parse('2026-12-22T09:30:00-05:00');
 const s={cash_close_ms:a+end*60000,bars:rows.map(([m,o,h,l,c])=>[a+m*60000,o*4,h*4,l*4,c*4,1])};
 return {a,s,r:{action,decision_at_ms:a,policy}};
}
test('Paper outcome exact waiting/open/stop/target and intrabar excursion semantics',()=>{
 const x=setup(),{a,s,r}=outcomeFixture([[0,100,104,97,102],[1,102,105,93,94],[2,100,200,50,100]]);
 const get=m=>x.paperOutcome(s,r,a+m*60000);
 assert.equal(get(0).entry,null);assert.equal(get(0).status,'waiting_for_next_completed_bar');
 assert.equal(get(1).status,'open_pending');assert.equal(get(1).entry,100.25);assert.equal(get(1).mfe,3.75);assert.equal(get(1).mae,3.25);
 const o=get(2);assert.equal(o.status,'stop');assert.equal(o.exit,94);assert.equal(o.gross,-6.25);assert.equal(o.net,-6.5);assert.equal(o.exit_at,null);assert.equal(o.exit_known_after,a+120000);assert.equal(o.mfe,null);assert.equal(o.held_count,1);
 assert.deepEqual(get(3),o);assert.deepEqual(get(5),o);
 const t=outcomeFixture([[0,100,111,98,110]]);let y=x.paperOutcome(t.s,t.r,t.a+60000);
 assert.equal(y.status,'target');assert.equal(y.exit,110);assert.equal(y.net,9.5);assert.equal(y.mfe,null);
 const short=outcomeFixture([[0,100,102,89,90]],undefined,'SHORT');y=x.paperOutcome(short.s,short.r,short.a+60000);
 assert.equal(y.status,'target');assert.equal(y.entry,99.75);assert.equal(y.exit,90);assert.equal(y.net,9.5);
});
test('Paper outcome ambiguous, first/later gap, open-gap stop/target, early close and overflow fail closed',()=>{
 const x=setup(),get=(rows,m,action='LONG',policy,end)=>{let {a,s,r}=outcomeFixture(rows,policy,action,end);return x.paperOutcome(s,r,a+m*60000);};
 let o=get([[0,100,112,90,100]],1);assert.equal(o.status,'ambiguous_intrabar');assert.equal(o.net,null);assert.equal(o.exit_bar_start,null);assert.equal(o.ambiguity_known_after,Date.parse('2026-12-22T09:31:00-05:00'));
 o=get([[1,100,112,90,100]],2);assert.equal(o.status,'missing_next_completed_bar');assert.equal(o.entry,null);
 o=get([[0,100,104,98,103],[2,100,120,93,110]],3);assert.equal(o.status,'gap_unresolved');assert.equal(o.net,null);assert.equal(o.held_count,1);
 o=get([[0,100,104,98,103],[1,88,113,80,100]],2);assert.equal(o.status,'stop_gap');assert.equal(o.exit,87.75);assert.equal(o.net,-12.75);assert.equal(o.exit_at,Date.parse('2026-12-22T09:31:00-05:00'));assert.equal(o.mae,12.25);assert.equal(o.mfe,3.75);
 o=get([[0,100,104,98,103],[1,112,115,91,100]],2);assert.equal(o.status,'target_gap');assert.equal(o.exit,111.75);assert.equal(o.net,11.25);assert.equal(o.mfe,11.75);
 o=get([[0,100,104,98,103]],1,'LONG',undefined,1);assert.equal(o.status,'cash_session_ended_unresolved');assert.equal(o.net,null);assert.equal(o.mae,null);
 o=get([[0,100,104,98,103]],1,'LONG',{stop_points:1e308,target_points:1e308,slippage_points:1e308,cost_points:0});assert.equal(o.status,'invalid_arithmetic');assert.equal(o.net,null);
});
function replayCustom(e,idx,rows){
 const s=e.sessions[idx],crypto=require('node:crypto'),starts=new Set(rows.filter(r=>r[0]>=s.cash_open_ms).map(r=>r[0]));
 s.bars=rows;s.bar_count=rows.length;s.observed_first_start_ms=rows[0][0];s.observed_last_start_ms=rows.at(-1)[0];s.preopen_observed_count=rows.filter(r=>r[0]<s.cash_open_ms).length;s.cash_observed_count=starts.size;s.zero_volume_count=rows.filter(r=>r[5]===0).length;
 s.missing_cash_start_ms=[];for(let t=s.cash_open_ms;t<s.cash_close_ms;t+=60000)if(!starts.has(t))s.missing_cash_start_ms.push(t);
 s.bars_sha256=crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');e.source.original_rows=e.sessions.reduce((n,s)=>n+s.bar_count,0);return e;
}
test('Paper terminal unlock, journal and marker visibility follow cursor; no lookahead on jump or rewind',async()=>{
 const e=syntheticReplay(),s=e.sessions[0],a=s.cash_open_ms;
 replayCustom(e,0,[s.bars[0],[a,400,448,396,440,20],[a+60000,440,444,432,436,30],[a+120000,436,440,430,436,30]]);
 const x=await openPaper(e),n=x.nodes,chart=n['#replay-chart'],res=n['#replay-paper-result'],journal=n['#replay-paper-journal'];
 paperForm(x);await x.paperFreeze();assert.match(res.textContent,/Waiting/);assert.doesNotMatch(chart.innerHTML,/replay-paper-marker/);
 n['#replay-next'].click();assert.match(res.textContent,/TARGET · \+9\.50 pts net/);assert.equal((chart.innerHTML.match(/class="replay-paper-marker"/g)||[]).length,2);assert.match(chart['aria-label'],/Assumed entry.*Assumed exit/);assert.match(n['#replay-chart-message'].textContent,/E = entry · X = exit/);assert.equal(n['#replay-paper-short'].disabled,false);
 paperForm(x,'short');await x.paperFreeze();assert.equal(x.paperRecords().length,2);assert.match(journal.textContent,/09:30 NY · LONG · TARGET.*\n09:31 NY · SHORT · Waiting/);
 n['#replay-next'].click();assert.match(res.textContent,/SHORT · OPEN/);assert.equal(n['#replay-paper-long'].disabled,true);
 const terminalLine=journal.textContent.split('\n')[0];n['#replay-time'].value='09:30';n['#replay-time'].change();assert.match(res.textContent,/LONG · Waiting/);assert.doesNotMatch(journal.textContent,/SHORT|TARGET/);assert.doesNotMatch(chart.innerHTML,/replay-paper-marker/);assert.doesNotMatch(n['#replay-chart-message'].textContent,/E = entry/);assert.equal(n['#replay-paper-long'].disabled,true);
 n['#replay-time'].value='09:32';n['#replay-time'].change();assert.equal(journal.textContent.split('\n')[0],terminalLine);assert.match(res.textContent,/SHORT · OPEN/);
});
test('Paper visible outcome and journal invariant to every later candle and context mutation',async()=>{
 const e=syntheticReplay(),s=e.sessions[0],a=s.cash_open_ms;
 replayCustom(e,0,[s.bars[0],[a,400,448,396,440,20],[a+60000,440,444,432,436,30]]);
 const other=structuredClone(e);for(const r of other.sessions[0].bars)if(r[0]>=a+60000){for(let i=1;i<=4;i++)r[i]+=90000;r[5]+=50000;}replayCustom(other,0,other.sessions[0].bars);other.sessions[1].prior_context.conditional_hedge_usd={center_usd:3,gross_known_buy_usd:4,gross_known_sell_usd:1,low_usd:-2,high_usd:8,unknown_radius_usd:5};
 const x=await openPaper(e),y=await openPaper(other);
 for(const z of [x,y]){paperForm(z);await z.paperFreeze();z.nodes['#replay-next'].click();}
 for(const id of ['#replay-paper-result','#replay-paper-result-detail','#replay-paper-journal','#replay-chart']){
  assert.equal(x.nodes[id].textContent,y.nodes[id].textContent);assert.equal(x.nodes[id].innerHTML,y.nodes[id].innerHTML);assert.equal(x.nodes[id]['aria-label'],y.nodes[id]['aria-label']);
 }
});

test('GEX calendar lazy exact selection, prefix, uncertainty and unavailable clearing',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json')));
 const detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 const gex=JSON.parse(fs.readFileSync(path.join(root,'data/gex-calendar.json')));
 let calls=0;
 const x=setup(bases,undefined,detail,undefined,()=>{calls++;return Promise.resolve({ok:true,json:async()=>gex})});
 await x.ok(data);await new Promise(setImmediate);assert.equal(calls,0);
 x.nodes['#base-date'].value='2026-12-21';x.nodes['#base-date'].change();
 x.nodes['#target-date'].value='2026-12-31';x.nodes['#target-date'].change();
 x.nodes['#chart-mode-gex'].click();await new Promise(setImmediate);
 assert.equal(calls,1);assert.match(x.nodes['#gex-calendar-summary'].textContent,/2026-12-31/);
 assert.match(x.nodes['#gex-calendar-status'].textContent,/sign uncertain/);
 assert.match(x.nodes['#gex-calendar-source'].textContent,/3262\/7512.*SPXW missing/);
 assert.doesNotMatch(x.nodes['#gex-calendar-chart'].innerHTML,/2027-01-15|gex-bound|NaN/);
 x.nodes['#gex-calendar-band'].checked=true;x.nodes['#gex-calendar-band'].change();
 assert.match(x.nodes['#gex-calendar-chart'].innerHTML,/gex-bound/);
 x.nodes['#target-date'].value='2027-01-15';x.nodes['#target-date'].change();
 assert.match(x.nodes['#gex-calendar-summary'].textContent,/−2.622B → \+1.148B · Δ \+3.771B/);
 x.nodes['#target-date'].value='2027-01-01';x.nodes['#target-date'].change();
 assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);
 x.nodes['#target-date'].value='2027-01-15';x.nodes['#target-date'].change();
 x.nodes['#base-date'].value='2026-12-24';x.nodes['#base-date'].change();
 assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);
});
test('GEX calendar mismatched spot and broken bound fail closed',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json')));
 const detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 for(const mutation of [g=>g.bases[0].calendar.spot_ref++,g=>g.bases[0].calendar.points[1].modeled_gex.low_usd++,g=>g.bases[0].calendar.points[1].modeled_change.center_usd++,null]){
  const g=JSON.parse(fs.readFileSync(path.join(root,'data/gex-calendar.json')));
  if(mutation)mutation(g);
  const x=setup(bases,undefined,detail,undefined,()=>Promise.resolve(mutation?{ok:true,json:async()=>g}:{ok:false,status:503}));
  await x.ok(data);await new Promise(setImmediate);
  x.nodes['#base-date'].value='2026-12-21';x.nodes['#base-date'].change();x.nodes['#target-date'].value='2026-12-22';x.nodes['#target-date'].change();
  x.nodes['#chart-mode-gex'].click();await new Promise(setImmediate);
  assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
 }
});

test('GEX calendar zero change and less-negative center are not buy/sell; missing point is unavailable',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json')));
 const detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json')));
 for(const delta of [0,100000000,null]){
  const g=JSON.parse(fs.readFileSync(path.join(root,'data/gex-calendar.json')));
  const c=g.bases[0].calendar,prev=c.points[0],p=c.points[1];c.points=c.points.slice(0,2);c.target=p.target;
  const bound=(center,r)=>({center_usd:center,unknown_radius_usd:r,low_usd:center-r,high_usd:center+r});
  if(delta===null)c.points.splice(1,1);
  else{
   p.modeled_gex=bound(prev.modeled_gex.center_usd+delta,1e10);
   const m=p.modeled_change;m.center_usd=delta;m.expiry_center_usd=0;m.surviving_reprice_center_usd=delta;
   m.bounds=bound(delta,10);m.expiry_bounds=bound(0,0);m.surviving_reprice_bounds=bound(delta,10);
  }
  const x=setup(bases,undefined,detail,undefined,()=>Promise.resolve({ok:true,json:async()=>g}));
  await x.ok(data);await new Promise(setImmediate);x.nodes['#base-date'].value='2026-12-21';x.nodes['#base-date'].change();x.nodes['#target-date'].value='2026-12-22';x.nodes['#target-date'].change();x.nodes['#chart-mode-gex'].click();await new Promise(setImmediate);
  if(delta===null)assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);
  else {assert.match(x.nodes['#gex-calendar-summary'].textContent,delta===0?/Δ 0B/:/Δ \+0.1B/);assert.match(x.nodes['#gex-calendar-status'].textContent,/Short gamma center/);assert.doesNotMatch(x.nodes['#gex-calendar-summary'].textContent,/BUY|SELL/);}
 }
});
test('Gross expiry exact public companion: lazy, matched amounts, mismatch and base change',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json')));
 const gross=JSON.parse(fs.readFileSync(path.join(root,'data/expiry-gross.json')));
 let calls=0;
 const x=setup(bases,undefined,undefined,undefined,undefined,()=>{calls++;return Promise.resolve({ok:true,json:async()=>gross});});
 await x.ok(data);await new Promise(setImmediate);assert.equal(calls,0);
 x.nodes['#base-date'].value='2026-12-21';x.nodes['#base-date'].change();
 x.nodes['#chart-mode-expiry'].click();await new Promise(setImmediate);
 assert.equal(calls,1);const chart=x.nodes['#expiry-chart'];
 assert.match(x.nodes['#expiry-gross-status'].textContent,/10\/12 matched/);
 assert.match(chart.innerHTML,/BUY 9.077B · SELL 42.239B · NET −33.163B/);
 assert.equal((chart.innerHTML.match(/class="expiry-gross-buy"/g)||[]).length,10);
 assert.equal((chart.innerHTML.match(/Gross N\/A · mismatch/g)||[]).length,2);
 assert.match(chart.innerHTML,/2027-07-16.*?Gross N\/A/);
 assert.match(x.nodes['#expiry-bounds'].innerHTML,/−320.454B to \+254.129B/);
 x.nodes['#base-date'].value='2026-12-24';x.nodes['#base-date'].change();
 assert.doesNotMatch(chart.innerHTML,/expiry-gross-buy/);assert.match(x.nodes['#expiry-gross-status'].textContent,/N\/A/);
 x.nodes['#base-date'].value='2026-12-21';x.nodes['#base-date'].change();
 assert.equal(calls,1);assert.match(chart.innerHTML,/expiry-gross-buy/);
});
test('Gross expiry mismatched spot/count/net and unavailable never replace legacy NET',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json')));
 for(const mutate of [g=>g.bases[0].spot_ref++,g=>g.bases[0].buckets[0].modeled_rows++,g=>g.bases[0].buckets[0].modeled_release.center_usd++,null]){
  const g=JSON.parse(fs.readFileSync(path.join(root,'data/expiry-gross.json')));if(mutate)mutate(g);
  const x=setup(bases,undefined,undefined,undefined,undefined,()=>Promise.resolve(mutate?{ok:true,json:async()=>g}:{ok:false,status:503}));
  await x.ok(data);await new Promise(setImmediate);x.nodes['#base-date'].value='2026-12-21';x.nodes['#base-date'].change();x.nodes['#chart-mode-expiry'].click();await new Promise(setImmediate);
  assert.match(x.nodes['#expiry-gross-status'].textContent,/N\/A/);assert.doesNotMatch(x.nodes['#expiry-chart'].innerHTML,/expiry-gross-buy/);assert.match(x.nodes['#expiry-chart'].innerHTML,/2027-01-15/);
 }
});
test('Gross expiry complete coverage uses identical full release object',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json')));
 const g=JSON.parse(fs.readFileSync(path.join(root,'data/expiry-gross.json')));
 const b=bases.bases.find(b=>b.date==='2026-12-21'),r=b.expiry.buckets[0],xg=g.bases[0].buckets[0];
 // Keep the published wrapper validation unchanged; direct member fixture verifies the full object shape.
 const x=setup();
 const member=x.expiryGrossMember;
 r.unmodeled_rows=0;r.modeled_rows=r.supplied_rows;r.coverage_status='complete_supplied_rows';
 xg.unmodeled_rows=0;xg.modeled_rows=xg.supplied_rows;xg.coverage_status='complete_supplied_rows';xg.full_release={...xg.modeled_release};
 assert.ok(member(g,b.expiry));xg.full_release.center_usd++;assert.equal(member(g,b.expiry),null);
});
test('Gamma flip spot curves lazy, exact target, explicit base-only and no date override',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json'))),gex=JSON.parse(fs.readFileSync(path.join(root,'data/gex-calendar.json'))),flip=JSON.parse(fs.readFileSync(path.join(root,'data/gamma-flip.json')));
 let calls=0;const reply=v=>Promise.resolve({ok:true,json:async()=>v});
 const x=setup(bases,undefined,detail,undefined,()=>reply(gex),undefined,()=>{calls++;return reply(flip)}),n=x.nodes;
 await x.ok(data);await new Promise(setImmediate);n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#target-date'].value='2026-12-31';n['#target-date'].change();n['#chart-mode-gex'].click();await new Promise(setImmediate);assert.equal(calls,0);
 n['#gex-calendar-mode'].value='spot';n['#gex-calendar-mode'].change();await new Promise(setImmediate);
 assert.equal(calls,1);assert.match(n['#gex-calendar-summary'].textContent,/7,028.*7,078.*\+51 pts/);assert.match(n['#gex-calendar-status'].textContent,/center-only; conditional signs unresolved/);assert.match(n['#gex-calendar-source'].textContent,/3262\/7512/);assert.equal((n['#gex-calendar-chart'].innerHTML.match(/class="flip-center"/g)||[]).length,2);
 assert.doesNotMatch(n['#gex-calendar-chart'].innerHTML,/NaN|flip-bound/);n['#gex-calendar-band'].checked=true;n['#gex-calendar-band'].change();assert.equal((n['#gex-calendar-chart'].innerHTML.match(/class="flip-bound"/g)||[]).length,4);
 n['#target-date'].value='2027-01-15';n['#target-date'].change();assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(n['#gex-calendar-chart'].innerHTML,'');
 n['#gex-calendar-base-only'].checked=true;n['#gex-calendar-base-only'].change();assert.match(n['#gex-calendar-summary'].textContent,/7,028.*Base only/);assert.doesNotMatch(n['#gex-calendar-summary'].textContent,/7,078/);assert.equal(n['#target-date'].value,'2027-01-15');
 n['#base-date'].value='2026-12-24';n['#base-date'].change();assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(n['#gex-calendar-chart'].innerHTML,'');assert.equal(calls,1);
});
test('Gamma flip malformed curve metadata, zero and missing fields fail closed',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json'))),gex=JSON.parse(fs.readFileSync(path.join(root,'data/gex-calendar.json')));
 for(const mutate of [b=>b.coverage.modeled_rows++,b=>b.spot_ref++,b=>b.curves[0].grid[20].value.center_usd=0,b=>b.curves[1].crossings=[],b=>b.curves[1].nearest_detected_crossing=null,b=>b.curves[1].target='2027-01-01T21:15:00Z',null]){
  const flip=JSON.parse(fs.readFileSync(path.join(root,'data/gamma-flip.json')));if(mutate)mutate(flip.bases[0]);
  const x=setup(bases,undefined,detail,undefined,()=>Promise.resolve({ok:true,json:async()=>gex}),undefined,()=>Promise.resolve(mutate?{ok:true,json:async()=>flip}:{ok:false,status:503})),n=x.nodes;
  await x.ok(data);await new Promise(setImmediate);n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#target-date'].value='2026-12-31';n['#target-date'].change();n['#chart-mode-gex'].click();await new Promise(setImmediate);n['#gex-calendar-mode'].value='spot';n['#gex-calendar-mode'].change();await new Promise(setImmediate);
  assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(n['#gex-calendar-chart'].innerHTML,'');
 }
});
test('Gamma flip delayed load respects selected mode and base',async()=>{
 const bases=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),detail=JSON.parse(fs.readFileSync(path.join(root,'data/forward-detail.json'))),gex=JSON.parse(fs.readFileSync(path.join(root,'data/gex-calendar.json'))),flip=JSON.parse(fs.readFileSync(path.join(root,'data/gamma-flip.json')));
 let release;const delay=new Promise(r=>release=r);const x=setup(bases,undefined,detail,undefined,()=>Promise.resolve({ok:true,json:async()=>gex}),undefined,()=>delay),n=x.nodes;
 await x.ok(data);await new Promise(setImmediate);n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#target-date'].value='2026-12-31';n['#target-date'].change();n['#chart-mode-gex'].click();await new Promise(setImmediate);n['#gex-calendar-mode'].value='spot';n['#gex-calendar-mode'].change();
 n['#base-date'].value='2026-12-24';n['#base-date'].change();release({ok:true,json:async()=>flip});await new Promise(setImmediate);assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(n['#gex-calendar-chart'].innerHTML,'');
});

function surfaceFixtures(){
 const read=name=>JSON.parse(fs.readFileSync(path.join(root,'data',name+'.json')));
 return {bases:read('forward-bases'),detail:read('forward-detail'),gex:read('gex-calendar'),flip:read('gamma-flip'),surface:read('gamma-surface')};
}
async function openSurface(y,fetchSurface,target='2026-12-31'){
 const reply=v=>Promise.resolve({ok:true,json:async()=>v});
 const x=setup(y.bases,undefined,y.detail,undefined,()=>reply(y.gex),undefined,()=>reply(y.flip),fetchSurface||(()=>reply(y.surface))),n=x.nodes;
 await x.ok(data);await new Promise(setImmediate);n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#target-date'].value=target;n['#target-date'].change();n['#chart-mode-gex'].click();await new Promise(setImmediate);
 return x;
}
function chooseSurface(x){x.nodes['#gex-calendar-mode'].value='surface';x.nodes['#gex-calendar-mode'].change();}
function selectSurfaceCell(x,row,col){x.nodes['#gex-calendar-chart'].click({target:{closest:()=>({getAttribute:k=>String(k==='data-surface-row'?row:col)})}});}
test('GEX surface lazy, exact prices, paged selected prefix and local cell focus',async()=>{
 const y=surfaceFixtures();let calls=0;
 const x=await openSurface(y,()=>{calls++;return Promise.resolve({ok:true,json:async()=>y.surface})}),n=x.nodes;
 assert.equal(calls,0);chooseSurface(x);await new Promise(setImmediate);assert.equal(calls,1);
 assert.match(n['#gex-calendar-summary'].textContent,/2026-12-31.*−1.544B/);assert.match(n['#gex-calendar-status'].textContent,/sign uncertain/);assert.match(n['#gex-calendar-source'].textContent,/3262\/7512/);
 assert.equal((n['#gex-calendar-chart'].innerHTML.match(/class="surface-cell"/g)||[]).length,30);
 assert.doesNotMatch(n['#gex-calendar-chart'].innerHTML,/2027-01-04/);
 selectSurfaceCell(x,7,4);assert.match(n['#gex-calendar-summary'].textContent,/−68.15M/);assert.equal(n['#target-date'].value,'2026-12-31');
 n['#gex-calendar-surface-prev'].click();assert.match(n['#gex-calendar-surface-page'].textContent,/1–2 \/ 8/);
 assert.equal((n['#gex-calendar-chart'].innerHTML.match(/class="surface-cell"/g)||[]).length,10);
 n['#gex-calendar-surface-next'].click();assert.match(n['#gex-calendar-surface-page'].textContent,/3–8 \/ 8/);
 n['#target-date'].value='2027-01-04';n['#target-date'].change();selectSurfaceCell(x,8,4);
 assert.match(n['#gex-calendar-summary'].textContent,/2027-01-04.*\+224.73M/);assert.equal(n['#target-date'].value,'2027-01-04');
 n['#target-date'].value='2027-01-01';n['#target-date'].change();assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(n['#gex-calendar-chart'].innerHTML,'');
 n['#base-date'].value='2026-12-24';n['#base-date'].change();assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(calls,1);
 n['#gex-calendar-mode'].value='time';n['#gex-calendar-mode'].change();assert.equal(n['#gex-calendar-surface-paging'].hidden,true);
});
test('GEX surface future mutation, zero and missing cells are distinct',async()=>{
 const y=surfaceFixtures(),a=await openSurface(y);chooseSurface(a);await new Promise(setImmediate);
 const old=a.nodes['#gex-calendar-chart'].innerHTML,oldStatus=a.nodes['#gex-calendar-status'].textContent;
 const b=y.surface.bases[0],bound=(center,r)=>({center_usd:center,unknown_radius_usd:r,low_usd:center-r,high_usd:center+r});
 b.points[8].cells[0].value=bound(9e12,1e12);
 const z=await openSurface(y);chooseSurface(z);await new Promise(setImmediate);
 assert.equal(z.nodes['#gex-calendar-chart'].innerHTML,old);assert.equal(z.nodes['#gex-calendar-status'].textContent,oldStatus);
 b.points[2].cells[0].value=bound(0,0);b.points[2].cells[1].value=null;b.points[2].missing_cells=1;b.missing_cells=1;
 const x=await openSurface(y);chooseSurface(x);await new Promise(setImmediate);selectSurfaceCell(x,2,0);
 assert.match(x.nodes['#gex-calendar-summary'].textContent,/GEX 0 /);assert.match(x.nodes['#gex-calendar-status'].textContent,/Zero center/);
 selectSurfaceCell(x,2,1);assert.match(x.nodes['#gex-calendar-summary'].textContent,/GEX N\/A/);assert.match(x.nodes['#gex-calendar-status'].textContent,/unavailable/);
});
test('GEX surface malformed scope, grid, bounds and unavailable fetch fail closed',async()=>{
 for(const mut of [b=>b.coverage.modeled_rows++,b=>b.spot_grid[0]++,b=>b.points[0].cells[0].value.low_usd=0,b=>b.points[7].target='2027-01-01T21:15:00Z',b=>b.points[7].cells[2].value.center_usd++,b=>b.points[2].cells[0].full_supplied=true,null]){
  const y=surfaceFixtures();if(mut)mut(y.surface.bases[0]);const x=await openSurface(y,()=>Promise.resolve(mut?{ok:true,json:async()=>y.surface}:{ok:false,status:503}));chooseSurface(x);await new Promise(setImmediate);
  assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
 }
});
test('GEX surface late response cannot restore prior date',async()=>{
 const y=surfaceFixtures();let release;const delay=new Promise(r=>release=r);const x=await openSurface(y,()=>delay);chooseSurface(x);
 x.nodes['#base-date'].value='2026-12-24';x.nodes['#base-date'].change();release({ok:true,json:async()=>y.surface});await new Promise(setImmediate);
 assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
});

function charmFixtures(){const y=surfaceFixtures();y.charm=JSON.parse(fs.readFileSync(path.join(root,'data/charm-surface.json')));return y;}
async function openCharm(y,fetchCharm,target='2026-12-31'){
 const reply=v=>Promise.resolve({ok:true,json:async()=>v});
 const x=setup(y.bases,undefined,y.detail,undefined,()=>reply(y.gex),undefined,()=>reply(y.flip),()=>reply(y.surface),fetchCharm||(()=>reply(y.charm))),n=x.nodes;
 await x.ok(data);await new Promise(setImmediate);n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#target-date'].value=target;n['#target-date'].change();
 return x;
}
async function chooseCharm(x){x.nodes['#chart-mode-charm'].click();await new Promise(setImmediate);}
test('Charm outlook lazy, interval and direct scope, expiry and base N/A distinct',async()=>{
 const y=charmFixtures();let calls=0;const x=await openCharm(y,()=>{calls++;return Promise.resolve({ok:true,json:async()=>y.charm})}),n=x.nodes;
 assert.equal(calls,0);await chooseCharm(x);assert.equal(calls,1);
 assert.match(n['#gex-calendar-summary'].textContent,/BUY \+492.50M.*SELL 567.14M.*NET −74.64M/);
 assert.match(n['#gex-calendar-source'].textContent,/3262\/7512/);assert.match(n['#gex-calendar-status'].textContent,/Interval.*conditional range/);
 selectSurfaceCell(x,7,3);assert.match(n['#gex-calendar-summary'].textContent,/NET \+108.77M/);
 n['#gex-calendar-surface-prev'].click();selectSurfaceCell(x,0,2);assert.match(n['#gex-calendar-summary'].textContent,/N\/A/);
 assert.equal(n['#gex-calendar-charm-detail'].hidden,true);
 n['#gex-calendar-charm-scope'].value='direct_from_as_of';n['#gex-calendar-charm-scope'].change();
 assert.match(n['#gex-calendar-summary'].textContent,/NET −578.00M/);
 n['#gex-calendar-surface-prev'].click();selectSurfaceCell(x,0,2);assert.match(n['#gex-calendar-summary'].textContent,/NET 0/);
 selectSurfaceCell(x,1,2);assert.match(n['#gex-calendar-status'].textContent,/Legacy comparison N\/A; different estimate/);assert.match(n['#gex-calendar-summary'].textContent,/NET −42.36M/);
 n['#target-date'].value='2027-01-15';n['#target-date'].change();n['#gex-calendar-charm-scope'].value='preceding_interval';n['#gex-calendar-charm-scope'].change();
 assert.match(n['#gex-calendar-summary'].textContent,/NET \+60.49M/);assert.match(n['#gex-calendar-charm-partition'].textContent,/Expiry:.*−29.202B.*Total:.*−29.141B.*521 expired/);
 assert.equal(n['#target-date'].value,'2027-01-15');n['#chart-mode-gex'].click();assert.equal(n['#gex-calendar-charm-wrap'].hidden,true);
});
test('Charm valid future mutation cannot change selected prefix',async()=>{
 const y=charmFixtures(),x=await openCharm(y);await chooseCharm(x);const before=x.nodes['#gex-calendar-chart'].innerHTML;
 const z=y.charm.bases[0].points[8].cells[0].value;for(const scope of Object.values(z))for(const k of ['charm','expiry','total'])for(const f of Object.keys(scope[k]))scope[k][f]*=100;
 const a=await openCharm(y);await chooseCharm(a);assert.equal(a.nodes['#gex-calendar-chart'].innerHTML,before);assert.match(a.nodes['#gex-calendar-summary'].textContent,/−74.64M/);
});
test('Charm malformed amount, clock, scope and failed fetch clear the chart',async()=>{
 for(const mut of [b=>b.coverage.modeled_rows++,b=>b.points[7].cells[2].value.preceding_interval.charm.gross_known_buy_usd++,b=>b.points[7].target='2027-01-01T21:15:00Z',b=>b.points[0].cells[0].value.preceding_interval={},b=>b.points[7].cells[2].value.preceding_interval.total.low_usd++,null]){
  const y=charmFixtures();if(mut)mut(y.charm.bases[0]);const x=await openCharm(y,()=>Promise.resolve(mut?{ok:true,json:async()=>y.charm}:{ok:false,status:503}));await chooseCharm(x);assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
 }
});
test('Charm delayed response respects current base and other modes',async()=>{
 const y=charmFixtures();let release;const delay=new Promise(r=>release=r);const x=await openCharm(y,()=>delay);await chooseCharm(x);x.nodes['#base-date'].value='2026-12-24';x.nodes['#base-date'].change();release({ok:true,json:async()=>y.charm});await new Promise(setImmediate);assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
});

test('Simple shell remains unavailable, no fabricated clock, recommendation or probability',async()=>{
 const x=setup(),n=x.nodes;await x.ok(data);
 const panel=html.match(/<div id="panel-simple"[^>]*>([\s\S]*?)<\/section><\/div>/)[1];
 assert.match(panel,/Nepakanka duomenų/);assert.match(panel,/Nėra patvirtinto laiko/);assert.match(panel,/Sprendimas nepatvirtintas/);
 assert.match(html.match(/<section id="trade-context"[\s\S]*?<\/section>/)[0],/Kitas patikrinimas/);assert.ok(html.indexOf('id="strategy-auto"')<html.indexOf('id="risk-lab"'));assert.doesNotMatch(panel,/BUY CALL|BUY PUT|\d+\s*%/);
 assert.equal(n['#panel-simple'].hidden,true);
 const base=n['#base-date'].value,target=n['#target-date'].value;
 n['#tab-decision'].click();n['#tab-tradefinder'].click();
 assert.equal(n['#panel-simple'].hidden,false);assert.equal(n['#panel-tradefinder'].hidden,false);assert.equal(n['#panel-decision'].hidden,true);
 assert.equal(n['#tab-tradefinder']['aria-pressed'],'true');
 n['#tab-tradefinder'].click();assert.equal(n['#panel-tradefinder'].hidden,false);assert.equal(n['#panel-decision'].hidden,true);
 chooseAnalysis(n,'history');n['#tab-tradefinder'].click();assert.equal(n['#panel-history'].hidden,true);assert.equal(n['#panel-simple'].hidden,false);
 assert.equal(n['#base-date'].value,base);assert.equal(n['#target-date'].value,target);
});

// Synthetic layout only; never supplied to live dashboard startup.
const simpleSynthetic={mode:'synthetic',as_of:'2026-12-28T15:00:00Z',groups:[
 {horizon:'next_session',status:'eligible',candidates:[
 {id:'near-call',action:'BUY CALL',target:'2026-12-29T21:00:00Z',expiry:'2026-12-31T21:00:00Z',planned_exit:'2026-12-29T20:45:00Z'},
 {id:'near-spread',action:'DEBIT SPREAD',target:'2026-12-29T21:00:00Z',expiry:'2027-01-04T21:00:00Z',planned_exit:'2026-12-29T20:40:00Z'}]},
 {horizon:'swing_2_4w',status:'eligible',candidates:[{id:'swing-put',action:'BUY PUT',target:'2027-01-19T21:00:00Z',expiry:'2027-01-22T21:00:00Z',planned_exit:'2027-01-19T20:45:00Z'}]},
 {horizon:'swing_4_8w',status:'unavailable',reason:'Trūksta patvirtintos imties.'},
 {horizon:'custom',status:'wait',reason:'Laukiama patvirtinimo.'},
 {horizon:'intraday',status:'no_trade',reason:'Nėra tinkamo sandorio.'}
]};
test('Simple independent horizons keep all synthetic alternatives, targets and unavailable states separate',async()=>{
 const x=setup(),n=x.nodes;await x.ok(data);
 const empty=n['#simple-groups'].innerHTML;assert.equal((empty.match(/data-horizon=/g)||[]).length,5);
 assert.equal((empty.match(/N\/A · 0 rodomų/g)||[]).length,5);assert.doesNotMatch(empty,/BUY CALL|BUY PUT|DEMO ·/);
 x.renderSimpleGroups(simpleSynthetic);const demo=n['#simple-groups'].innerHTML;
 assert.match(demo,/DEMONSTRACIJA/);assert.match(demo,/2 pavyzdžiai/);
 assert.equal((demo.match(/class="simple-candidate"/g)||[]).length,3);
 for(const t of ['DEMO · BUY CALL','DEMO · BUY PUT','DEMO · DEBIT SPREAD','2026-12-29T21:00:00Z','2026-12-31T21:00:00Z','2026-12-29T20:45:00Z','Trūksta patvirtintos imties.','Laukti · 0 rodomų','Sandorio nėra · 0 rodomų'])assert.ok(demo.includes(t),t);
 assert.doesNotMatch(demo,/\d+\s*%/);
 x.renderSimpleGroups({...simpleSynthetic,mode:'actual'});assert.equal(n['#simple-groups'].innerHTML,empty);
 x.renderSimpleGroups(simpleSynthetic);n['#tab-tradefinder'].click();assert.equal(n['#simple-groups'].innerHTML,empty);
});

const privateSimpleFixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/simple-collection-synthetic.json'),'utf8'));
const localSimpleFile=v=>({size:100,text:async()=>JSON.stringify(v)});
test('Simple private collection binds exact NY date, retains independent horizons and never promotes research',async()=>{
 const x=setup(),n=x.nodes;await x.ok(data);n['#base-date'].value='2026-12-24';n['#base-date'].change();n['#target-date'].value='2027-01-03';n['#target-date'].change();
 n['#tab-tradefinder'].click();assert.equal(await x.loadSimpleFile(localSimpleFile(privateSimpleFixture)),true);
 assert.match(n['#simple-time'].textContent,/2026-12-24 11:00 NY/);assert.match(n['#simple-mode'].textContent,/Privatus tyrimas/);
 let v=n['#simple-groups'].innerHTML;assert.match(v,/0 patvirtintų · 2 tyr\./);assert.match(v,/Hipotezė aukštyn · near-call/);assert.match(v,/Hipotezė žemyn · swing-put/);assert.match(v,/custom-study/);assert.match(v,/2027-01-22T21:00:00\+00:00/);assert.doesNotMatch(v,/BUY CALL|BUY PUT|\d+\s*%/);
 n['#target-date'].value='2027-01-04';n['#target-date'].change();v=n['#simple-groups'].innerHTML;assert.match(v,/near-call/);assert.doesNotMatch(v,/custom-study/);assert.match(v,/Pasirinktai datai nėra/);
 n['#base-date'].value='2026-12-21';n['#base-date'].change();assert.doesNotMatch(n['#simple-groups'].innerHTML,/near-call/);assert.match(n['#simple-reason'].textContent,/nesutampa/);
 n['#base-date'].value='2026-12-24';n['#base-date'].change();assert.match(n['#simple-groups'].innerHTML,/near-call/);
 n['#tab-tradefinder'].click();assert.match(n['#simple-groups'].innerHTML,/near-call/);x.clearSimpleFile();assert.doesNotMatch(n['#simple-groups'].innerHTML,/near-call/);
});
test('Simple private collection rejects unsafe fields, counts, identity, version and stale async file reads',async()=>{
 const x=setup(),n=x.nodes;await x.ok(data);n['#base-date'].value='2026-12-24';n['#base-date'].change();n['#tab-tradefinder'].click();
 for(const mutate of [c=>c.schema_version=2,c=>c.groups[1].eligible_count=1,c=>c.groups[1].research_count=1,c=>c.groups[1].targets[0].target='2026-12-29T21:00:00+00:00',c=>c.groups[1].targets[0].research_records[0].action='BUY CALL',c=>c.groups[1].targets[0].research_records[0].private_portfolio='X',c=>c.groups[1].targets[0].research_records[0].valid_until='2026-02-31T12:00:00+00:00',c=>c.groups[1].targets[0].research_records[1].plan_sha256=c.groups[1].targets[0].research_records[0].plan_sha256]){
  const c=structuredClone(privateSimpleFixture);mutate(c);assert.equal(await x.loadSimpleFile(localSimpleFile(c)),false);assert.doesNotMatch(n['#simple-groups'].innerHTML,/near-call/);
 }
 let release;const delay=new Promise(r=>release=r);const p=x.loadSimpleFile({size:100,text:()=>delay});
 n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#base-date'].value='2026-12-24';n['#base-date'].change();release(JSON.stringify(privateSimpleFixture));assert.equal(await p,false);assert.doesNotMatch(n['#simple-groups'].innerHTML,/near-call/);assert.match(n['#simple-import-status'].textContent,/atšauktas/);
 let finish;const older=x.loadSimpleFile({size:100,text:()=>new Promise(r=>finish=r)});assert.equal(await x.loadSimpleFile(localSimpleFile(privateSimpleFixture)),true);finish('{');assert.equal(await older,false);assert.match(n['#simple-groups'].innerHTML,/near-call/);
});

test('Simple detail matches exact local research identity and preserves unrelated global target and return',async()=>{
 const x=setup(),n=x.nodes;await x.ok(data);n['#base-date'].value='2026-12-24';n['#base-date'].change();n['#target-date'].value='2027-01-03';n['#target-date'].change();n['#tab-tradefinder'].click();
 assert.equal(await x.loadSimpleFile(localSimpleFile(privateSimpleFixture)),true);
 const [a,b]=privateSimpleFixture.groups[1].targets[0].research_records;
 assert.equal(x.openSimpleDetail('0'.repeat(64)),false);
 assert.equal(x.openSimpleDetail(a.plan_sha256),true);assert.equal(n['#panel-decision'].hidden,false);assert.equal(n['#simple-detail-context'].hidden,false);
 for(const v of [a.decision_id,a.candidate_id,a.as_of,a.target,a.expiry,a.planned_exit,a.valid_until,'SPY'])assert.ok(n['#simple-detail-record'].innerHTML.includes(v),v);
 assert.doesNotMatch(n['#simple-detail-record'].innerHTML,/BUY CALL|BUY PUT|\d+\s*%/);
 assert.match(n['#simple-detail-match'].textContent,/N\/A.*skiriasi/);assert.equal(n['#target-date'].value,'2027-01-03');
 n['#simple-detail-back'].click();assert.equal(n['#panel-simple'].hidden,false);
 assert.match(n['#simple-groups'].innerHTML,/data-horizon="next_session" open/);assert.match(n['#simple-groups'].innerHTML,new RegExp('class="simple-candidate" open><summary>[^<]*'+a.candidate_id));
 assert.equal(x.openSimpleDetail(b.plan_sha256),true);assert.ok(n['#simple-detail-record'].innerHTML.includes(b.decision_id));assert.equal(n['#target-date'].value,'2027-01-03');
 n['#target-date'].value='2027-01-04';n['#target-date'].change();assert.equal(n['#simple-detail-context'].hidden,true);
 n['#tab-tradefinder'].click();assert.doesNotMatch(n['#simple-groups'].innerHTML,/simple-candidate" open/);
 const custom=privateSimpleFixture.groups[4].targets[0].research_records[0];assert.equal(x.openSimpleDetail(custom.plan_sha256),false);
 assert.equal(x.openSimpleDetail(a.plan_sha256),true);n['#base-date'].value='2026-12-21';n['#base-date'].change();assert.equal(n['#simple-detail-context'].hidden,true);
 n['#tab-tradefinder'].click();assert.equal(x.openSimpleDetail(a.plan_sha256),false);
});


test('AUD30 approved snapshot clock and conditional coverage are distinct from source update',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'))),x=setup(b),n=x.nodes;await x.ok(data);await new Promise(setImmediate);
 const latest=b.bases.at(-1);assert.match(n['#base-status'].textContent,/latest verified base/);assert.ok(n['#base-status'].textContent.includes(latest.date));assert.match(n['#base-status'].textContent,/source update N\/A/);
 const f=latest.forward;assert.ok(n['#target-range'].textContent.includes(f.coverage.modeled_row_count+'/'+f.coverage.supplied_row_count));assert.match(n['#target-range'].textContent,/SPX only/);assert.match(n['#target-range'].textContent,/not actual orders or confidence bounds/);
 n['#base-date'].value=b.bases[0].date;n['#base-date'].change();n['#target-date'].value=b.bases[0].forward.target.slice(0,10);n['#target-date'].change();const f0=b.bases[0].forward;
 assert.ok(n['#target-range'].textContent.includes(f0.coverage.modeled_row_count+'/'+f0.coverage.supplied_row_count));assert.ok(n['#base-status'].textContent.includes(latest.date));assert.notEqual(f0.coverage.modeled_row_count,f.coverage.modeled_row_count);
 n['#target-date'].value='2027-12-31';n['#target-date'].change();assert.doesNotMatch(n['#target-range'].textContent,/supplied rows modeled/);assert.equal(n['#target-center'].textContent,'N/A');
 const y=setup({...b,bases:[]});await y.ok(data);await new Promise(setImmediate);assert.match(y.nodes['#base-status'].textContent,/source update N\/A/);assert.doesNotMatch(y.nodes['#base-status'].textContent,/latest verified base/);
});

function vannaFixtures(){const y=surfaceFixtures();y.vanna=JSON.parse(fs.readFileSync(path.join(root,'data/vanna-surface.json')));return y;}
async function openVanna(y,fetchVanna){
 const reply=v=>Promise.resolve({ok:true,json:async()=>v});
 const x=setup(y.bases,undefined,y.detail,undefined,()=>reply(y.gex),undefined,()=>reply(y.flip),()=>reply(y.surface),undefined,fetchVanna||(()=>reply(y.vanna))),n=x.nodes;
 await x.ok(data);await new Promise(setImmediate);n['#base-date'].value='2026-12-21';n['#base-date'].change();n['#target-date'].value='2026-12-31';n['#target-date'].change();return x;
}
async function chooseVanna(x){x.nodes['#chart-mode-vanna'].click();await new Promise(setImmediate);}
test('15.03 Vanna lazy exact IV-only cells, paging, zero, invalid and prefix invariance',async()=>{
 const y=vannaFixtures();let calls=0;const x=await openVanna(y,()=>{calls++;return Promise.resolve({ok:true,json:async()=>y.vanna})}),n=x.nodes;
 assert.equal(calls,0);await chooseVanna(x);assert.equal(calls,1);
 assert.equal(n['#gex-calendar-charm-wrap'].hidden,true);assert.match(n['#gex-calendar-title'].textContent,/Vanna outlook/);
 assert.match(n['#gex-calendar-summary'].textContent,/0 vol pts.*NET 0/);
 assert.match(n['#gex-calendar-source'].textContent,/3262\/7512.*fixed SPX.*IV-only at the same clock/);
 assert.match(n['#gex-calendar-status'].textContent,/expiry release excluded/);
 assert.equal((n['#gex-calendar-chart'].innerHTML.match(/class="surface-cell"/g)||[]).length,30);
 assert.match(n['#gex-calendar-chart'].innerHTML,/absolute IV shift · vol points/);
 selectSurfaceCell(x,7,0);assert.match(n['#gex-calendar-summary'].textContent,/−2 vol pts.*BUY .*SELL .*NET \+/);assert.match(n['#gex-calendar-status'].textContent,/conditional range.*sign uncertain/);
 const before=n['#gex-calendar-chart'].innerHTML;
 const z=y.vanna.bases[0].points[8].cells[0].value;for(const k of Object.keys(z))z[k]*=100;
 const a=await openVanna(y);await chooseVanna(a);selectSurfaceCell(a,7,0);assert.equal(a.nodes['#gex-calendar-chart'].innerHTML,before);
 n['#gex-calendar-surface-prev'].click();selectSurfaceCell(x,0,2);assert.match(n['#gex-calendar-summary'].textContent,/NET 0/);
 n['#target-date'].value='2027-01-01';n['#target-date'].change();assert.match(n['#gex-calendar-status'].textContent,/N\/A/);assert.equal(n['#gex-calendar-chart'].innerHTML,'');
 const b=y.vanna.bases[0],p=b.points[7],c=p.cells[0];c.status='invalid_scenario_iv';c.value=null;c.invalid_scenario_iv_rows=2;p.missing_cells++;b.missing_cells++;
 const q=await openVanna(y);await chooseVanna(q);selectSurfaceCell(q,7,0);assert.match(q.nodes['#gex-calendar-summary'].textContent,/N\/A/);assert.match(q.nodes['#gex-calendar-status'].textContent,/2 invalid live-row IV values/);
 selectSurfaceCell(q,7,2);assert.match(q.nodes['#gex-calendar-summary'].textContent,/NET 0/);
});
test('15.03 Vanna fails closed on invalid grid, cohort, clock, net or zero; stale loads cannot restore earlier mode',async()=>{
 for(const mutate of [b=>b.iv_shocks_decimal[0]=-.03,b=>b.coverage.modeled_rows++,b=>b.points[7].target='2027-01-01T21:15:00Z',b=>b.points[7].cells[0].value.center_usd+=100,b=>b.points[7].cells[2].value.gross_known_buy_usd=1,b=>b.points[7].cells[0].full_supplied=true,null]){
  const y=vannaFixtures();if(mutate)mutate(y.vanna.bases[0]);const x=await openVanna(y,()=>Promise.resolve(mutate?{ok:true,json:async()=>y.vanna}:{ok:false,status:503}));await chooseVanna(x);assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
 }
 const y=vannaFixtures();let release;const delay=new Promise(r=>release=r);const x=await openVanna(y,()=>delay);await chooseVanna(x);x.nodes['#base-date'].value='2026-12-24';x.nodes['#base-date'].change();release({ok:true,json:async()=>y.vanna});await new Promise(setImmediate);assert.match(x.nodes['#gex-calendar-status'].textContent,/N\/A/);assert.equal(x.nodes['#gex-calendar-chart'].innerHTML,'');
 let complete;const p=new Promise(r=>complete=r),q=await openVanna(y,()=>p);await chooseVanna(q);q.nodes['#chart-mode-session'].click();complete({ok:true,json:async()=>y.vanna});await new Promise(setImmediate);assert.equal(q.nodes['#gex-calendar-view'].hidden,true);assert.equal(q.nodes['#chart-mode-session']['aria-pressed'],'true');
});

test('DVS016a local SPXW exact cutoff, isolated history and frozen proof',async()=>{
 const {fixture,digest}=require('./spxw-local-fixture.cjs');const x=setup(),p=fixture(),file=v=>({size:JSON.stringify(v).length,text:async()=>JSON.stringify(v)});
 const b=x.nodes['#base-date'];b.value=p.date;
 assert.equal(await x.spxwLoad(file(p),p.projection_sha256),true);
 const c=x.nodes['#spxw-local-clock'], status=x.nodes['#spxw-local-status'], chart=x.nodes['#spxw-local-chart'],sum=x.nodes['#spxw-local-summary'],caption=x.nodes['#spxw-local-caption'];
 assert.equal(c.value,'09:30');assert.match(caption.textContent,/not an actual flat book/);assert.match(sum.textContent,/actual|history 0/);
 c.value='09:31';c.change();assert.match(sum.textContent,/history -6 · live -6/);assert.match(chart.innerHTML,/UNKNOWN 15/);
 assert.match(chart.innerHTML,/spxw-local-left"><div class="spxw-local-fill spxw-local-buy" style="width:66\.66666666666667%"/);
 assert.match(chart.innerHTML,/spxw-local-right"><div class="spxw-local-fill spxw-local-sell" style="width:26\.666666666666668%"/);
 assert.match(chart.innerHTML,/spxw-local-unknown" style="width:50%"/);assert.match(chart.innerHTML,/unknown is not directional/);
 const earlier=chart.innerHTML;assert.doesNotMatch(earlier,/UNKNOWN 75/);
 c.value='16:00';c.change();assert.match(sum.textContent,/history -30 · live 0/);assert.match(caption.textContent,/history retained/);
 c.value='09:31';c.change();assert.equal(chart.innerHTML,earlier);
 c.value='09:32';c.change();assert.equal(chart.innerHTML,'');assert.match(status.textContent,/N\/A/);
 const changed=fixture();changed.snapshots[5].buy_aggressor_contract_qty+=1;changed.projection_sha256=digest(Object.fromEntries(Object.entries(changed).filter(([k])=>k!=='projection_sha256')));
 assert.equal(await x.spxwLoad(file(changed),p.projection_sha256),false);assert.equal(chart.innerHTML,'');
 const dup=JSON.stringify(p).replace('"date":"2026-11-24"','"date":"2026-11-24","date":"2026-11-24"');
 assert.equal(await x.spxwLoad({size:dup.length,text:async()=>dup},p.projection_sha256),false);
 assert.equal(await x.spxwLoad(file(p),p.projection_sha256),true);b.value='2026-12-01';b.change();assert.match(status.textContent,/date does not match/);assert.equal(chart.innerHTML,'');
 b.value=p.date;b.change();assert.equal(c.value,'09:30');
 let release;const delayed={size:10,text:()=>new Promise(r=>release=r)},pending=x.spxwLoad(delayed,p.projection_sha256);x.spxwClear();release(JSON.stringify(p));assert.equal(await pending,false);assert.equal(chart.innerHTML,'');assert.match(status.textContent,/N\/A/);
});
test('DVS024a local raw SHA, separate retrospective source and matched reference',async()=>{
 const {fixture,raw}=require('./rp04-local-fixture.cjs'),x=setup(),p=fixture(),{file,digest}=raw(p),n=x.nodes;
 assert.equal(await x.rpLoad(file,digest),true);
 assert.match(n['#rp04-status'].textContent,/21\/24/);assert.match(n['#rp04-rows'].innerHTML,/MAE 2.00/);assert.match(n['#rp04-period'].textContent,/USD\/share/);assert.equal(n['#rp04-compare'].innerHTML,'');
 n['#rp04-source'].value='ES_202703_IBKR';n['#rp04-source'].change();assert.match(n['#rp04-period'].textContent,/ES index points/);assert.match(n['#rp04-compare'].innerHTML,/09:30 NY/);
 const global=[n['#base-date'].value,n['#target-date'].value];x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const mutate of [p=>p.persistence_rows[0].source='SPX',p=>p.persistence_rows[1]=p.persistence_rows[0],p=>p.persistence_by_source_horizon['SPY_Yahoo|15m'].resolved++,p=>p.persistence_rows[0].decision_at=p.persistence_rows[0].target_at,p=>p.expected_profit=1,p=>p.actual_known_at_sessions=1,p=>p.named_es_30m_preopen_comparison.price_only.mae_native='0.00']){
  const z=fixture();mutate(z);const f=raw(z);assert.equal(await x.rpLoad(f.file,f.digest),false);assert.equal(n['#rp04-rows'].innerHTML,'');
 }
 const duplicate=raw(JSON.stringify(p).replace('"schema_version":1','"schema_version":1,"schema_version":1'));assert.equal(await x.rpLoad(duplicate.file,duplicate.digest),false);
 assert.equal(await x.rpLoad(file,'c'.repeat(64)),false);
 let release;const delayed={size:file.size,arrayBuffer:()=>new Promise(r=>release=r)},pending=x.rpLoad(delayed,digest);x.rpClear();release(await file.arrayBuffer());assert.equal(await pending,false);assert.equal(n['#rp04-compare'].innerHTML,'');
});
test('R independent next-session identity regression',async()=>{
 const {fixture,raw}=require('./rp04-local-fixture.cjs'),x=setup(),p=fixture(),r=p.persistence_rows.find(r=>r.horizon==='next_session'&&r.status==='resolved');
 r.target_at='2027-01-06T14:31:00+00:00';const f=raw(p);assert.equal(await x.rpLoad(f.file,f.digest),false,'wrong next session must not be admitted');
 const g=fixture(), row=g.persistence_rows.find(r=>r.horizon==='next_session'&&r.status==='resolved'), next=g.persistence_rows.filter(r=>r.source===row.source&&r.date===row.target_at.slice(0,10));
 // Rewrite all same-date prefix references coherently; the earlier next-day result must still match.
 for(const r of next){r.reference_native='51';r.predicted_native='51.000000';if(r.observed_native!==null){r.observed_delta_native=(+r.observed_native-51).toFixed(6);r.observed_return_pct=((+r.observed_native/51-1)*100).toFixed(6);r.absolute_error_native=Math.abs(+r.observed_native-51).toFixed(6);r.observed_direction=+r.observed_native>51?'UP':+r.observed_native<51?'DOWN':'FLAT';r.direction_correct=r.observed_direction==='FLAT';}}
 assert.equal(x.rpValidate(g),null);
 const good=raw(fixture());assert.equal(await x.rpLoad(good.file,good.digest),true);
});

test('late historical flow response cannot replace selected forward-only VIX and decision context',async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));
 const v=JSON.parse(fs.readFileSync(path.join(root,'data/vol-context.json'),'utf8'));
 // Retain the actual Dec24 failure cohort even when future archive/flow refreshes add dates.
 const day='2026-12-24';b.bases=b.bases.filter(x=>x.date<=day);
 const older={rows:data.rows.filter(x=>x.date<day)};
 assert.equal(b.bases.at(-1).date,day);assert.ok(older.rows.length>0);
 for(const failure of [false,true]){
   const x=setup(b,v),n=x.nodes;
   await new Promise(setImmediate); // independent forward/volatility complete before history
   assert.equal(n['#base-date'].value,day);
   assert.ok(n['#vol-source'].textContent.includes('as-of '+day));
   const initial=n['#vol-charts'].innerHTML;
   if(failure) await x.http(503); else await x.ok(older);
   assert.equal(n['#base-date'].value,day);
   assert.ok(n['#vol-source'].textContent.includes('as-of '+day),n['#vol-source'].textContent);
   assert.equal(n['#vol-charts'].innerHTML,initial);
   assert.ok(n['#decision-source'].textContent.includes(day),n['#decision-source'].textContent);
 }
});

test('DVS024b local RP05 daily comparison validates denominators, no trade and distinct modes',async()=>{
 const {fixture,summary,raw}=require('./rp05-local-fixture.cjs'),x=setup(),p=fixture(),n=x.nodes,f=raw(p),global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,/2\/3.*SPX cash/);
 assert.match(n['#rp04-rows'].innerHTML,/Charm centras.*1\/2 \(50 %\)/);
 assert.match(n['#rp04-compare'].innerHTML,/1 ses.*1\.00 %/);
 assert.match(n['#rp04-notes'].textContent,/1\/2/);
 assert.equal(n['#rp04-source'].disabled,true);assert.equal(n['#rp04-source'].value,'SPX_cash');
 assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const mutate of [z=>z.public_sync_allowed=true,z=>z.actual_option_pnl=5,z=>z.rows[0].as_of=z.rows[1].as_of,z=>z.rows[1]=z.rows[0],z=>z.rows[0].gamma.strictly_supported_sign=1,z=>z.rows[0].price.next_range_bps=-1,z=>z.summary.charm.center_sign.n++,z=>z.summary.gamma.center_sign.amplifying.mean_next_range_bps=0,z=>z.rows[0].raw_contract='protected',z=>z.rows[0].price.base_spot_minus_cash_close=999]){
  const z=fixture();mutate(z);const f=raw(z);assert.equal(await x.rpLoad(f.file,f.digest),false);assert.equal(n['#rp04-rows'].innerHTML,'');
 }
 assert.equal(await x.rpLoad(f.file,'c'.repeat(64)),false);
 const z=fixture();z.rows[0].charm.low_usd=-1;z.rows[0].charm.strictly_supported_sign=null;z.summary=summary(z.rows);
 const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),true);assert.match(n['#rp04-notes'].textContent,/0\/2.*N\/A/);
 const old=require('./rp04-local-fixture.cjs').raw(require('./rp04-local-fixture.cjs').fixture());assert.equal(await x.rpLoad(old.file,old.digest),true);assert.equal(n['#rp04-source'].disabled,false);assert.match(n['#rp04-status'].textContent,/21\/24/);
 let release;const delayed={size:f.file.size,arrayBuffer:()=>new Promise(r=>release=r)},pending=x.rpLoad(delayed,f.digest);x.rpClear();release(await f.file.arrayBuffer());assert.equal(await pending,false);assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024b exact externally staged private report local VM only',{skip:!process.env.RP05_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp05-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.RP05_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,new RegExp(p.summary.observed+'/'+p.summary.roster+' stebėtų'));
 assert.ok(n['#rp04-rows'].innerHTML.includes(p.summary.charm.center_sign.center_or_supported_correct+'/'+p.summary.charm.center_sign.n));
 assert.ok(n['#rp04-rows'].innerHTML.includes(p.summary.charm.center_sign.matched_prior_day_momentum_correct+'/'+p.summary.charm.center_sign.n));
 x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024c local ES level control distinguishes 30-min marks, matched directions, missing and overlap',async()=>{
 const {fixture,summary,raw}=require('./rp05-es-local-fixture.cjs'),x=setup(),p=fixture(),n=x.nodes,f=raw(p),global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,/ES kainos lygiai.*30 min.*2\/5.*NO TRADE/);
 assert.match(n['#rp04-rows'].innerHTML,/Pramušimo patvirtinimas.*1\/2/);assert.match(n['#rp04-rows'].innerHTML,/Atmetimas.*0\/2/);
 assert.match(n['#rp04-rows'].innerHTML,/prieš kaštus, ne P\/L/);assert.match(n['#rp04-compare'].innerHTML,/Prieštaringi įvykiai: 1/);
 assert.match(n['#rp04-notes'].textContent,/GEX dar netestuotas/);assert.equal(n['#rp04-source'].disabled,true);assert.equal(n['#rp04-source'].value,'ES_continuous');
 assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const mutate of [z=>z.public_sync_allowed=true,z=>z.actual_option_pnl=5,z=>z.actual_gex_level_price_match_count=1,z=>z.rows[0].event.confirmed_at='2027-01-12T14:36:00+00:00',z=>z.rows[0].outcome.target='2027-01-12T10:06:00-05:00',z=>z.rows[0].outcome.signed_mark_points=99,z=>z.rows[0].outcome.matched_naive_direction_correct=false,z=>z.rows[0].event.invalidation_reference=3,z=>z.rows[0].event.candidate='SHORT',z=>z.rows[0].event.raw_contract='hidden',z=>z.rows[0].levels.upper=99,z=>z.rows[5].levels.upper=111,z=>z.rows[1]=z.rows[0],z=>z.rows[3].outcome=z.rows[0].outcome,z=>z.rows[4].status='missing_full_cash_path',z=>z.summary.acceptance.direction_correct++,z=>z.summary.rejection.mean_signed_mark_points=0,z=>z.sources.price_files[0].path='data/yahoo/SPY/other.csv',z=>z.rows[0].target='2027-01-13',z=>z.rows[0].historical_first_available_at_verified=true]){
  const z=fixture();mutate(z);const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false);assert.equal(n['#rp04-rows'].innerHTML,'');
 }
 assert.equal(await x.rpLoad(f.file,'c'.repeat(64)),false);
 const z=fixture();for(const r of z.rows)if(r.outcome){r.status='no_confirmed_event';r.event=null;r.outcome=null;}z.summary=summary(z.rows);
 const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),true);assert.match(n['#rp04-status'].textContent,/0\/5/);assert.match(n['#rp04-rows'].innerHTML,/N\/A/);
 const daily=require('./rp05-local-fixture.cjs').raw(require('./rp05-local-fixture.cjs').fixture());assert.equal(await x.rpLoad(daily.file,daily.digest),true);assert.equal(n['#rp04-source'].value,'SPX_cash');
 const old=require('./rp04-local-fixture.cjs').raw(require('./rp04-local-fixture.cjs').fixture());assert.equal(await x.rpLoad(old.file,old.digest),true);assert.equal(n['#rp04-source'].disabled,false);assert.match(n['#rp04-status'].textContent,/21\/24/);
 let release;const delayed={size:f.file.size,arrayBuffer:()=>new Promise(r=>release=r)},pending=x.rpLoad(delayed,f.digest);x.rpClear();release(await f.file.arrayBuffer());assert.equal(await pending,false);assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024c exact externally staged private ES report local VM only',{skip:!process.env.RP05_ES_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp05-es-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.RP05_ES_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 const union=new Set(p.rows.filter(r=>r.outcome).map(r=>r.target)).size,roster=new Set(p.rows.map(r=>r.target)).size;
 assert.ok(n['#rp04-status'].textContent.includes(union+'/'+roster));
 for(const m of Object.values(p.summary))for(const k of ['direction_correct','matched_naive_direction_correct'])assert.ok(n['#rp04-rows'].innerHTML.includes(m[k]+'/'+m.observed_events));
 assert.match(n['#rp04-notes'].textContent,/GEX dar netestuotas/);x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024d exact externally staged private hourly GEX report VM only',{skip:!process.env.RP05_GEX_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp04-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.RP05_GEX_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 const all=p.summary.all_center_or_supported;
 assert.ok(n['#rp04-status'].textContent.includes(all.matched_distinct_sessions+' atitinkančių sesijų'));
 for(const day of all.per_session)assert.ok(n['#rp04-compare'].innerHTML.includes(day.target+' · '+day.matched+'/'+day.registered));
 for(const m of Object.values(p.summary))for(const k of ['matched_anchor_correct','matched_control_equivalent_correct'])assert.ok(n['#rp04-rows'].innerHTML.includes(m.same_hour_matched_levels?m[k]+'/'+m.same_hour_matched_levels:'N/A'));
 x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024d hourly GEX midpoint controls, supported sign, session counts and local-only mode',async()=>{
 const {fixture,summary,raw}=require('./rp05-gex-local-fixture.cjs'),x=setup(),p=fixture(),n=x.nodes,f=raw(p),global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,/SPX GEX lygiai.*1 atitinkančių sesijų.*NO TRADE/);
 assert.match(n['#rp04-rows'].innerHTML,/Patikimas modelio ženklas.*1\/1.*0.5\/1/);
 assert.match(n['#rp04-rows'].innerHTML,/Visi modelio centrai.*2\/2.*1\/2/);
 assert.match(n['#rp04-compare'].innerHTML,/Trūksta kainų: 2/);assert.equal(n['#rp04-source'].disabled,true);
 assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const mutate of [z=>z.public_sync_allowed=true,z=>z.actual_option_pnl=5,z=>z.rows[1].unknown_radius=99,z=>z.rows[1].control_levels[0]=98.8,z=>z.rows[1].controls[0].contact_close=99.2,z=>z.rows[1].controls[0].next_60m_mark_points=3,z=>z.rows[1].controls[0].first_contact_nominal_end='2027-01-12T11:30:00-05:00',z=>z.rows[1].controls[0].raw_contract='hidden',z=>z.rows[1].anchor.hypothesis_match=false,z=>z.rows[1].matched_status='unresolved_or_different_first_hour',z=>z.rows[1].orientation=1,z=>z.rows[2]=z.rows[1],z=>z.rows[1].as_of='2027-01-12T22:00:00+00:00',z=>z.summary.full_modeled_interval.matched_control_equivalent_correct=1,z=>z.summary.all_center_or_supported.matched_distinct_sessions=2,z=>z.rows[7].anchor.status='no_range_contact']){
  const z=fixture();mutate(z);const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false);assert.equal(n['#rp04-rows'].innerHTML,'');
 }
 assert.equal(await x.rpLoad(f.file,'a'.repeat(64)),false);
 const z=fixture();for(const r of z.rows)if(r.anchor){const e={status:'missing_price_path',close_side:null,contact_close:null,first_contact_label:null,first_contact_nominal_end:null,hypothesis_match:null,next_60m_mark_points:null};r.anchor={...e};r.controls=[{...e},{...e}];r.matched_status='unresolved_or_different_first_hour';}z.summary=summary(z.rows);
 const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),true);assert.match(n['#rp04-rows'].innerHTML,/N\/A/);
 const es=require('./rp05-es-local-fixture.cjs').raw(require('./rp05-es-local-fixture.cjs').fixture());assert.equal(await x.rpLoad(es.file,es.digest),true);assert.equal(n['#rp04-source'].value,'ES_continuous');
 let release;const delayed={size:f.file.size,arrayBuffer:()=>new Promise(r=>release=r)},pending=x.rpLoad(delayed,f.digest);x.rpClear();release(await f.file.arrayBuffer());assert.equal(await pending,false);assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024e exact externally staged private SPY price horizon report VM only',{skip:!process.env.RP05_SPY_HORIZON_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp04-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.RP05_SPY_HORIZON_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,/SPY kainos etalonas.*133\/183/);
 for(const [key,h] of [['next','next_close_to_close'],['2_4w','2_4w'],['4_8w','4_8w']]){
  n['#rp04-spy-'+key].click();const s=p.summary[h].all_overlapping;
  for(const k of ['momentum_correct','reversal_correct','always_up_correct'])assert.ok(n['#rp04-rows'].innerHTML.includes(s[k]+'/'+s.observed));
 }
 n['#rp04-spy-next'].click();n['#rp04-spy-open'].value='open';n['#rp04-spy-open'].change();assert.match(n['#rp04-period'].textContent,/Nuo|nuo kitos open/);
 x.rpClear();assert.equal(n['#rp04-spy-controls'].hidden,true);assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024e three SPY horizon local controls, exact labels, disjoint sample, bounds and stale loads',async()=>{
 const {fixture,summary,raw}=require('./rp05-spy-horizon-local-fixture.cjs'),x=setup(),p=fixture(),f=raw(p),n=x.nodes,global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);assert.match(n['#rp04-status'].textContent,/SPY kainos etalonas.*3\/4.*NO TRADE/);assert.equal(n['#rp04-spy-controls'].hidden,false);
 assert.match(n['#rp04-rows'].innerHTML,/Krypties tęsinys/);assert.match(n['#rp04-rows'].innerHTML,/Visada aukštyn/);
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-status'].textContent,/2\/4/);assert.match(n['#rp04-period'].textContent,/21\+.*nepersidengiantys 1\/1/);assert.equal(n['#rp04-spy-open'].hidden,true);
 n['#rp04-spy-4_8w'].click();assert.match(n['#rp04-period'].textContent,/42\+/);assert.equal(n['#rp04-spy-4_8w']['aria-pressed'],'true');
 n['#rp04-spy-next'].click();n['#rp04-spy-open'].value='open';n['#rp04-spy-open'].change();assert.match(n['#rp04-period'].textContent,/nuo kitos open/);assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const mutate of [z=>z.public_sync_allowed=true,z=>z.actual_option_pnl=5,z=>z.rows[0].momentum_sign=-1,z=>z.rows[4].reference_price=z.rows[4].base_price.close,z=>z.rows[0].overnight_gap_pct=0,z=>z.rows[8].target='2026-05-05',z=>z.rows[0].base_price.open_label='2026-04-13T10:30:00-04:00',z=>z.rows[0].target_price.close+=1,z=>z.rows[1].preselected_disjoint=true,z=>z.rows[1]=z.rows[0],z=>z.rows[0].base_price.raw='private',z=>z.summary['2_4w'].preselected_disjoint.observed++,z=>z.summary['4_8w'].all_overlapping.momentum_correct++,z=>z.rows[3].outcome_sign=0]){
  const z=fixture();mutate(z);const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false);assert.equal(n['#rp04-spy-controls'].hidden,true);
 }
 assert.equal(await x.rpLoad(f.file,'a'.repeat(64)),false);
 const old=require('./rp04-local-fixture.cjs');const largeOld=old.raw(JSON.stringify(old.fixture())+' '.repeat(270000));assert.equal(await x.rpLoad(largeOld.file,largeOld.digest),false);
 const padded=raw(JSON.stringify(p)+' '.repeat(650000));assert.equal(await x.rpLoad(padded.file,padded.digest),true);
 const tooLarge=raw(JSON.stringify(p)+' '.repeat(790000));assert.equal(await x.rpLoad(tooLarge.file,tooLarge.digest),false);
 const z=fixture();for(const r of z.rows){r.base_price=null;r.target_price=null;r.status=r.target===null?'missing_calendar_target':'missing_base_price';for(const k of ['always_up_correct','momentum_correct','momentum_mark_pct','momentum_sign','outcome_return_pct','outcome_sign','overnight_gap_pct','reference_price','reversal_correct','reversal_mark_pct','reversal_sign'])r[k]=null;}z.summary=summary(z.rows);
 const missing=raw(z);assert.equal(await x.rpLoad(missing.file,missing.digest),true);assert.match(n['#rp04-rows'].innerHTML,/N\/A/);
 const gex=require('./rp05-gex-local-fixture.cjs').raw(require('./rp05-gex-local-fixture.cjs').fixture());assert.equal(await x.rpLoad(gex.file,gex.digest),true);assert.equal(n['#rp04-spy-controls'].hidden,true);
 let release;const delayed={size:f.file.size,arrayBuffer:()=>new Promise(r=>release=r)},pending=x.rpLoad(delayed,f.digest);x.rpClear();release(await f.file.arrayBuffer());assert.equal(await pending,false);assert.equal(n['#rp04-spy-controls'].hidden,true);
});

test('DVS024d bounded multi-session GEX import checks scores and clears stale detail',async()=>{
 const {fixture,raw}=require('./rp05-gex-local-fixture.cjs'),x=setup(),p=fixture(),n=x.nodes;
 const large=()=>raw(JSON.stringify(p)+' '.repeat(400000));
 const f=large();
 assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-notes'].textContent,/vienodai sveriant sesijas \+50,00 p/);
 assert.match(n['#rp04-compare'].innerHTML,/N\/A/);
 const tooLarge=raw(JSON.stringify(p)+' '.repeat(786433));
 assert.equal(await x.rpLoad(tooLarge.file,tooLarge.digest),false);
 assert.equal(n['#rp04-compare'].innerHTML,'');
 p.summary.all_center_or_supported.per_session[0].matched++;
 const changed=large();
 assert.equal(await x.rpLoad(changed.file,changed.digest),false);
});

test('DVS024f exact private SPY option mark report local VM only',{skip:!process.env.SPY_OPTION_MARK_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp04-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.SPY_OPTION_MARK_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(await x.rpLoad(f.file,f.digest),true);const m=p.summary.next_session,money=v=>v===null?'N/A':(v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(0)+' $';assert.ok(n['#rp04-status'].textContent.includes(m.marks+'/'+m.attempted+' kainų poros'));assert.match(n['#rp04-status'].textContent,/NO TRADE/);assert.ok(n['#rp04-rows'].innerHTML.includes(m.gross_positive+'/'+m.marks));assert.ok(n['#rp04-rows'].innerHTML.includes(money(m.conditional_100x_gross_sum_usd)));assert.ok(n['#rp04-rows'].innerHTML.includes(money(m.conditional_100x_spread_sum_usd)));for(const r of p.rows)if(r.candidate)assert.ok(!n['#rp04-rows'].innerHTML.includes(r.candidate.contract));
 for(const h of ['2_4w','4_8w']){const q=p.summary[h];n['#rp04-spy-'+h].click();assert.ok(n['#rp04-status'].textContent.includes(q.marks+'/'+q.attempted));if(!q.marks){assert.match(n['#rp04-rows'].innerHTML,/N\/A/);assert.ok(n['#rp04-rows'].innerHTML.includes(q.candidates+' kandidatų'));}}
 x.rpClear();assert.equal(n['#rp04-spy-controls'].hidden,true);
});
test('DVS024f option mark mode rejects false profits, changed identity and summary; three horizon controls local',async()=>{
 const {fixture,raw}=require('./spy-option-mark-local-fixture.cjs'),x=setup(),p=fixture(),f=raw(p),n=x.nodes,global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);assert.match(n['#rp04-status'].textContent,/1\/4 kainų poros.*NO TRADE/);assert.match(n['#rp04-rows'].innerHTML,/\+100 \$/);assert.match(n['#rp04-rows'].innerHTML,/\+80 \$/);assert.equal(n['#rp04-source'].value,'SPY_option_marks');assert.equal(n['#rp04-spy-open'].hidden,true);
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-rows'].innerHTML,/N\/A/);assert.match(n['#rp04-rows'].innerHTML,/3 kandidatų/);n['#rp04-spy-4_8w'].click();assert.equal(n['#rp04-spy-4_8w']['aria-pressed'],'true');assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const edit of [z=>z.actual_fees_verified=true,z=>z.rows[3].candidate.contract='SPX260630C00100000',z=>z.rows[3].entry_mark.execution_at='2026-03-23T20:00:00+00:00',z=>z.rows[3].entry_mark.quote_freshness_verified=true,z=>z.rows[3].gross_mark_points=3,z=>z.rows[3].actual_net_option_profit_usd=100,z=>z.rows[3].executable=true,z=>z.summary.next_session.conditional_100x_spread_sum_usd=90,z=>z.fixed_roster[0].root='SPX',z=>z.rows[4].exit_date='2026-03-25',z=>z.rows[0].candidate={x:1},z=>z.rows[4].signal_spot=999,z=>z.summary['2_4w'].marks=1]){const z=fixture();edit(z);const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false);assert.equal(n['#rp04-spy-controls'].hidden,true);}
 const large=raw(JSON.stringify(p)+' '.repeat(262145));assert.equal(await x.rpLoad(large.file,large.digest),false);
 assert.equal(await x.rpLoad(f.file,'a'.repeat(64)),false);assert.equal(await x.rpLoad(f.file,f.digest),true);x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');assert.equal(n['#rp04-spy-controls'].hidden,true);
});

test('DVS024g actual private 46-session option context report VM only',{skip:!process.env.SPY_OPTION_CONTEXT_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp04-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.SPY_OPTION_CONTEXT_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(f.digest,'29abf5c10cbe3b393d7968d3b60bfdde0df695377325cd2be9a6a12980041a62');assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,/33\/46 kainų poros.*NO TRADE/);assert.match(n['#rp04-rows'].innerHTML,/\+1767 \$/);assert.match(n['#rp04-rows'].innerHTML,/\+2683 \$/);assert.match(n['#rp04-rows'].innerHTML,/−916 \$/);assert.match(n['#rp04-rows'].innerHTML,/Flow N\/A · 0\/46; GEX N\/A · 0\/46/);assert.match(n['#rp04-rows'].innerHTML,/12\/15 kainų poros/);
 for(const r of p.rows)if(r.candidate)assert.ok(!n['#rp04-rows'].innerHTML.includes(r.candidate.contract));
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-status'].textContent,/2\/46/);assert.match(n['#rp04-compare'].innerHTML,/28 trūksta.*15 nėra/);n['#rp04-spy-4_8w'].click();assert.match(n['#rp04-status'].textContent,/1\/46/);assert.match(n['#rp04-compare'].innerHTML,/14 trūksta.*30 nėra/);assert.match(n['#rp04-rows'].innerHTML,/−1182 \$/);
 x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');assert.equal(n['#rp04-spy-controls'].hidden,true);
});
test('DVS024g local context strict bounds, subgroup partitions, older schema cap, disjoint and horizon controls',async()=>{
 const {fixture,raw,contextSummary}=require('./spy-option-context-local-fixture.cjs'),x=setup(),p=fixture(),f=raw(p),n=x.nodes,global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);assert.match(n['#rp04-rows'].innerHTML,/Flow kryptis sutapo/);assert.match(n['#rp04-rows'].innerHTML,/\+80 \$/);assert.match(n['#rp04-status'].textContent,/NO TRADE/);assert.equal(n['#rp04-spy-open'].hidden,true);
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-rows'].innerHTML,/N\/A/);n['#rp04-spy-4_8w'].click();assert.equal(n['#rp04-spy-4_8w']['aria-pressed'],'true');assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const edit of [z=>z.rows[3].spy_flow.supported_sign='positive',z=>z.rows[3].spy_flow.unknown_premium_points=-1,z=>z.rows[3].spy_flow.center_premium_points=4,z=>z.rows[3].spy_flow.excluded_contracts=1,z=>z.rows[3].flow_center_agreement='opposes',z=>z.rows[3].spxw_gex.center_usd=9,z=>z.fixed_spxw_gex_rows[1].as_of='2026-04-09T21:00:00+00:00',z=>z.fixed_spxw_gex_rows[3].gex_full_supplied='False',z=>z.rows[3].gex_supported_regime='positive',z=>z.context_comparisons.next_session.flow_center_agreement.agrees.marks=2,z=>z.context_comparisons.next_session.disjoint_planned.attempted=99,z=>z.context_comparisons.next_session.all.marks+=1e-10,z=>z.rows[3].actual_net_option_profit_usd=10,z=>z.rows[3].candidate.contract='SPX260630C00100000',z=>z.fixed_spxw_gex_rows[1].source_sha256='bad',z=>z.fixed_spxw_gex_rows[1].source_cash_cutoff='2026-04-07T17:00:00-04:00',z=>z.rows[3].spy_flow.extra='x']){let z=fixture();edit(z);let g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false,String(edit));assert.equal(n['#rp04-spy-controls'].hidden,true);}
 const fits=raw(JSON.stringify(p)+' '.repeat(280000));assert.equal(await x.rpLoad(fits.file,fits.digest),true);
 const large=raw(JSON.stringify(p)+' '.repeat(524288));assert.equal(await x.rpLoad(large.file,large.digest),false);
 const old=require('./spy-option-mark-local-fixture.cjs').fixture();const oldLarge=raw(JSON.stringify(old)+' '.repeat(280000));assert.equal(await x.rpLoad(oldLarge.file,oldLarge.digest),false);
 assert.equal(await x.rpLoad(f.file,'a'.repeat(64)),false);assert.equal(await x.rpLoad(f.file,f.digest),true);x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');
});


test('DVS024h actual private 43-session same-contract 15-minute observation report VM only',{skip:!process.env.SPY_OPTION_WINDOW_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp04-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.SPY_OPTION_WINDOW_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(f.digest,'73a46bd04fd097bf700e1727acfa36134760170931dfcf6b3ec65be5202d8920');assert.equal(await x.rpLoad(f.file,f.digest),true);
 assert.match(n['#rp04-status'].textContent,/32 → 40\/43 kainų poros.*NO TRADE/);assert.match(n['#rp04-rows'].innerHTML,/−4843 \$/);assert.match(n['#rp04-rows'].innerHTML,/−2204 \$/);assert.match(n['#rp04-rows'].innerHTML,/Tie patys 32/);assert.match(n['#rp04-compare'].innerHTML,/−2217 \$/);
 for(const r of p.rows)if(r.candidate)assert.ok(!n['#rp04-rows'].innerHTML.includes(r.candidate.contract));
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-status'].textContent,/6 → 21\/43/);assert.match(n['#rp04-rows'].innerHTML,/−13091 \$/);n['#rp04-spy-4_8w'].click();assert.match(n['#rp04-status'].textContent,/2 → 9\/43/);assert.match(n['#rp04-rows'].innerHTML,/−10677 \$/);
 x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');assert.equal(n['#rp04-spy-controls'].hidden,true);
});
test('DVS024h local mark window exact pair recovery, ages, strict invariant, groups and size guards',async()=>{
 const {fixture,raw}=require('./spy-option-window-local-fixture.cjs'),x=setup(),p=fixture(),f=raw(p),n=x.nodes,global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);assert.match(n['#rp04-status'].textContent,/1 → 2\/5 kainų poros.*NO TRADE/);assert.match(n['#rp04-rows'].innerHTML,/\+80 \$/);assert.match(n['#rp04-rows'].innerHTML,/−40 \$/);assert.match(n['#rp04-rows'].innerHTML,/Tie patys 1/);assert.match(n['#rp04-compare'].innerHTML,/−120 \$/);
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-rows'].innerHTML,/N\/A/);n['#rp04-spy-4_8w'].click();assert.equal(n['#rp04-spy-4_8w']['aria-pressed'],'true');assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const edit of [z=>z.mark_sensitivity.window_minutes=16,z=>z.rows[6].mark_window_15m.entry_seconds_before_cash_close=900,z=>z.rows[6].mark_window_15m.entry_mark.execution_at='2026-06-12T19:44:00+00:00',z=>z.rows[6].mark_window_15m.exit_mark.quote_freshness_verified=true,z=>z.rows[6].mark_window_15m.actual_net_option_profit_usd=10,z=>z.rows[6].mark_window_15m.gross_mark_points=2,z=>z.rows[6].mark_window_15m.status='missing_final_15min_print',z=>z.rows[3].mark_window_15m.entry_mark.price=9,z=>z.rows[3].mark_window_15m.entry_mark=null,z=>z.rows[3].mark_window_15m.executable=true,z=>z.mark_window_comparison.next_session.recovered_only.marks=4,z=>z.mark_window_comparison.next_session.wide_15m.status_counts.descriptive_mark_only=0,z=>z.context_comparisons_15m.next_session.flow_center_agreement.agrees.marks=999,z=>z.rows[3].spy_flow.supported_sign='positive',z=>z.rows[3].mark_window_15m.extra='x']){let z=fixture();edit(z);let g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false,String(edit));assert.equal(n['#rp04-spy-controls'].hidden,true);}
 const fits=raw(JSON.stringify(p)+' '.repeat(280000));assert.equal(await x.rpLoad(fits.file,fits.digest),true);
 const large=raw(JSON.stringify(p)+' '.repeat(524288));assert.equal(await x.rpLoad(large.file,large.digest),false);
 assert.equal(await x.rpLoad(f.file,'a'.repeat(64)),false);assert.equal(await x.rpLoad(f.file,f.digest),true);x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');
});

test('DVS024i actual private 42-session SPY rejection report VM only',{skip:!process.env.SPY_OPTION_REJECTION_PRIVATE_REPORT},async()=>{
 const {raw}=require('./rp04-local-fixture.cjs'),x=setup(),bytes=fs.readFileSync(process.env.SPY_OPTION_REJECTION_PRIVATE_REPORT),p=JSON.parse(bytes),f=raw(bytes.toString('utf8')),n=x.nodes;
 assert.equal(f.digest,'3c5452ee866945aa4e1bf02be92a6fc0aa3ec51f428722a267d9a0e68e7255d3');
 assert.equal(await x.rpLoad(f.file,f.digest),true);assert.match(n['#rp04-status'].textContent,/42 sesijos.*9 kandidatai.*NO TRADE/);
 assert.match(n['#rp04-rows'].innerHTML,/\+1063 \$/);assert.match(n['#rp04-rows'].innerHTML,/−3057 \$/);assert.match(n['#rp04-rows'].innerHTML,/−1474 \$/);assert.match(n['#rp04-rows'].innerHTML,/9 kainų poros su bid\/ask · 4 teigiamos/);
 for(const r of p.rows)if(r.candidate)assert.ok(!n['#rp04-rows'].innerHTML.includes(r.candidate.contract));
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-compare'].innerHTML,/3 nėra planuotos datos · 1 trūksta paskutinių kainų/);assert.match(n['#rp04-rows'].innerHTML,/\+1063/);n['#rp04-spy-4_8w'].click();assert.match(n['#rp04-compare'].innerHTML,/5 nėra planuotos datos · 1 trūksta paskutinių kainų · 1 nėra rodomo bid\/ask/);
 x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');assert.equal(n['#rp04-spy-controls'].hidden,true);
});
test('DVS024i three horizon rejection marks on one view, exact events, context, clock and no trade guards',async()=>{
 const {fixture,raw}=require('./spy-option-rejection-local-fixture.cjs'),x=setup(),p=fixture(),f=raw(p),n=x.nodes,global=[n['#base-date'].value,n['#target-date'].value];
 assert.equal(await x.rpLoad(f.file,f.digest),true);assert.match(n['#rp04-status'].textContent,/3 sesijos.*2 kandidatai.*NO TRADE/);assert.match(n['#rp04-rows'].innerHTML,/−40 \$/);assert.match(n['#rp04-rows'].innerHTML,/2–4 savaitės.*N\/A/);assert.match(n['#rp04-rows'].innerHTML,/4–8 savaitės.*N\/A/);
 n['#rp04-spy-2_4w'].click();assert.match(n['#rp04-rows'].innerHTML,/−40 \$/);assert.match(n['#rp04-compare'].innerHTML,/2 nėra planuotos datos/);n['#rp04-spy-4_8w'].click();assert.equal(n['#rp04-spy-4_8w']['aria-pressed'],'true');assert.deepEqual([n['#base-date'].value,n['#target-date'].value],global);
 for(const edit of [z=>z.source_path_complete=true,z=>z.actual_profitability_verified=true,z=>z.policy.prior_cash_sessions=4,z=>z.signal_dates[0]='2026-08-10',z=>z.rows[0].prior_dates[4]='2026-08-09',z=>z.rows[0].prior_spots[0]=1000,z=>z.rows[0].event.prior_close_min=99,z=>z.rows[0].event.upper_breach_at='2026-08-11T16:00:00+00:00',z=>z.rows[0].event.lower_breach_at='2026-08-11T20:01:00+00:00',z=>z.rows[0].event.signal_spot=105,z=>z.rows[1].event.ambiguous_timestamps++,z=>z.rows[0].direction='P',z=>z.rows[0].candidate.contract='SPX261120C00100000',z=>z.rows[0].entry_seconds_before_cash_close=100,z=>z.rows[0].entry_mark.execution_at='2026-08-12T19:44:59+00:00',z=>z.rows[0].entry_mark.quote_freshness_verified=true,z=>z.rows[0].actual_net_option_profit_usd=80,z=>z.rows[0].gross_mark_points=2,z=>z.rows[0].conditional_100x_spread_mark_usd=90,z=>z.rows[0].spy_flow.supported_sign='positive',z=>z.rows[0].spxw_gex.center_usd=99,z=>z.summary.next_session.spread_positive=3,z=>z.summary.next_session.disjoint_planned.attempted=99,z=>z.context_comparisons.next_session.all.marks=99,z=>z.summary.next_session.status_counts.descriptive_mark_only=0,z=>z.rows[0].event.extra='raw']){const z=fixture();edit(z);const g=raw(z);assert.equal(await x.rpLoad(g.file,g.digest),false,String(edit));assert.equal(n['#rp04-spy-controls'].hidden,true);}
 const fits=raw(JSON.stringify(p)+' '.repeat(280000));assert.equal(await x.rpLoad(fits.file,fits.digest),true);
 const large=raw(JSON.stringify(p)+' '.repeat(524288));assert.equal(await x.rpLoad(large.file,large.digest),false);
 assert.equal(await x.rpLoad(f.file,'a'.repeat(64)),false);assert.equal(await x.rpLoad(f.file,f.digest),true);x.rpClear();assert.equal(n['#rp04-rows'].innerHTML,'');
});

// DVS025a: verify the separate automatic daily-feed script as well.
require("./dashboard-daily-selection.test.cjs");

// Automated aggregate strategy report UI.
require("./dashboard-strategy-summary.test.cjs");


test('Greeks consolidates analysis modes and preserves date selection; order research belongs only to Trade finder',async()=>{const x=setup();await x.ok({rows:data.rows});const n=x.nodes,base=n['#base-date'].value,target=n['#target-date'].value;for(const mode of ['flow','greeks','history']){chooseAnalysis(n,mode);assert.equal(n['#tab-greeks']['aria-pressed'],'true');assert.equal(n['#analysis-modes'].hidden,true);for(const pane of ['flow','greeks','history'])assert.equal(n['#panel-'+pane].hidden,false);assert.equal(n['#base-date'].value,base);assert.equal(n['#target-date'].value,target);}n['#tab-tradefinder'].click();assert.equal(n['#analysis-modes'].hidden,true);assert.equal(n['#tab-greeks']['aria-pressed'],'false');assert.equal(n['#panel-tradefinder'].hidden,false);n['#tab-greeks'].click();assert.equal(n['#panel-history'].hidden,false);assert.equal(n['#analysis-mode'].value,'history');const nav=html.match(/<nav class="tabs" id="dashboard-tabs"[\s\S]*?<\/nav>/)[0];assert.doesNotMatch(nav,/tab-flow|tab-history|tab-vix/);assert.match(html,/<div id="panel-tradefinder"[\s\S]*?id="strategy-auto"[\s\S]*?<div id="panel-history"/);});


test('Startup selects newest available date and manual base survives source reinitialization',async()=>{const p=JSON.parse(fs.readFileSync(path.join(root,'data/forward-bases.json'),'utf8'));const x=setup(p);await x.ok(data);const n=x.nodes;const available=n['#base-date'].options.map(o=>o.value).sort();assert.equal(n['#base-date'].value,available.at(-1));x.setDailyDates(['2099-12-30']);assert.equal(n['#base-date'].value,'2099-12-30');n['#base-prev'].click();const chosen=n['#base-date'].value;assert.notEqual(chosen,'2099-12-30');x.setDailyDates(['2099-12-30','2099-12-31']);assert.equal(n['#base-date'].value,chosen);assert.doesNotMatch(html,/<input\b[^>]*type="file"|<textarea\b/);assert.match(html,/<div id="daily-tools">[\s\S]*?id="daily-series"/);});


test('Actual newest checkpoint aggregate validates without mixing legacy generation',async()=>{const p=path.join(root,'data/model-latest.json');if(!fs.existsSync(p))return;const m=JSON.parse(fs.readFileSync(p,'utf8'));const x=setup();await x.ok(data);assert.ok(x.validateLatestModel(m));assert.equal(m.root,'SPX');assert.ok(m.expiry_dates.length>=m.endpoints.length);const changed=structuredClone(m);changed.source_sha256='private';assert.equal(x.validateLatestModel(changed),null);});
