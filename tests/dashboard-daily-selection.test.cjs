const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes("fetch('data/daily.json'"))[1];
const model=(day,target,n)=>[day,target,0,...Array.from({length:6},()=>[n,2,false]),[],[]];
const source=()=>({version:2,series:{
 SPX24:[model('2024-02-02','2024-02-05',100),model('2024-02-05','2024-02-06',200)],
 SPX:[model('2026-03-19','2026-03-20',300)],SPXW:[model('2026-03-20','2026-03-23',400)],
 SPY_flow:[['2026-03-19',1,2,3]],SPXW_flow:[['2026-03-20',4,5,6]]
}});
class Node{
 constructor(id){this.id=id;this.hidden=false;this.disabled=false;this.value='';this._text='';this._html='';this.children=[];this.attrs={};this.style={};}
 get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('');}
 set textContent(x){this._text=String(x);this.children=[];this._html='';}
 get innerHTML(){return this._html;}
 set innerHTML(x){this._html=x;this.children=[];this._text='';}
 replaceChildren(...xs){this.children=xs;this._text='';this._html='';if(xs[0]?.value!==undefined)this.value=xs[0].value;}
 append(...xs){this.children.push(...xs);}
 get selectedIndex(){return Math.max(0,this.children.findIndex(x=>x.value===this.value));}
 setAttribute(k,v){this.attrs[k]=v;}
 removeAttribute(k){delete this.attrs[k];}
 addEventListener(ev,fn){this[ev]=fn;}
 before(){}
}
function setup(payload=source(),spyFixture=null,rateFixture=null,levelFixtures={}){
 const ids='box state series metric expiry info content meta values plot span levels note coverage coverage-list'.split(' ');
 const nodes=Object.fromEntries(ids.map(k=>[k,new Node(k)]));
 const date=new Node('date');date.value='2024-02-02';let current=payload, fail=false,tick,spyCurrent=spyFixture,spyFail=false,rateCurrent=rateFixture,rateFail=false;
 const target=new Node('target');const context={baseEl:date,targetEl:target,targetChosen:false,renderTarget(){},availableBase(){},publicBases:[],publicForwardState:'ready',activeDashboardTab:'history',legacyDay:()=>false,dailyFeed:null,
  document:{getElementById:id=>nodes[id.slice(6)],querySelector:()=>new Node('panel'),createElement:()=>new Node('created'),body:{classList:{toggle(){}}},addEventListener(){},hidden:false},
  Option:function(s,v){this.value=v??s;this.textContent=s;},
  initBase(){this.dailyFeed.show(date.value)},renderBase(){this.dailyFeed.show(date.value)},
  fetch:async(url)=>{if(url==='data/spy-rate-repricing.json')return !rateCurrent||rateFail?{ok:false}:{ok:true,text:async()=>JSON.stringify(rateCurrent)};if(url==='data/spy-model-daily.json')return !spyCurrent||spyFail?{ok:false}:{ok:true,text:async()=>JSON.stringify(spyCurrent)};if(levelFixtures[url])return {ok:true,text:async()=>levelFixtures[url],json:async()=>JSON.parse(levelFixtures[url])};if(url==='data/model-levels-index.json'&&spyFixture)return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/model-levels-index.json'),'utf8'))};if(url.startsWith('data/model-levels/')&&spyFixture){const file=path.join(__dirname,'..',url);if(fs.existsSync(file))return {ok:true,text:async()=>fs.readFileSync(file,'utf8')};return {ok:false};}return fail?{ok:false}:{ok:true,text:async()=>JSON.stringify(current)};},crypto:require('node:crypto').webcrypto,TextEncoder,AbortController,setTimeout,clearTimeout,setInterval:fn=>{tick=fn}
 };
 // Bind top-level functions to the VM object regardless of strict mode.
 context.initBase=()=>context.dailyFeed.show(date.value);context.renderBase=context.initBase;
 vm.runInNewContext(script,context);
 const settle=()=>new Promise(setImmediate);
 return {nodes,date,context,settle,select(key){nodes.series.value=key;nodes.series.onchange()},choose(d){date.value=d;context.dailyFeed.show(d)},async refresh(next,offline=false){current=next;fail=offline;tick();await settle()},async refreshSpy(next,offline=false){spyCurrent=next;spyFail=offline;tick();await settle()},async refreshRate(next,offline=false){rateCurrent=next;rateFail=offline;tick();await settle()}};
}
test('DVS025a exact selected series, missing clears, prefix chart, and target never falls back',async()=>{
 const x=setup();await x.settle();
 const {nodes:n,context:c}=x;
 x.select('SPX24');const orig=x.date.value;
 assert.match(n.info.textContent,/2024-02-02.*1 ses. iki pasirinktos datos/);
 assert.equal(c.dailyFeed.target(orig),'2024-02-05');
 assert.doesNotMatch(n.info.textContent,/2024-02-05/);
 assert.doesNotMatch(n.plot.innerHTML,/2024-02-05/);
 x.select('SPY_flow');assert.equal(x.date.value,orig);assert.equal(n.series.value,'SPY_flow');assert.match(n.info.textContent,/SPY .*N\/A/);
 assert.equal(c.dailyFeed.target(orig),'');assert.equal(n.content.hidden,true);assert.equal(n.plot.innerHTML,'');assert.equal(n.values.children.length,0);assert.equal(n.note.textContent,'');
 x.choose('2026-03-19');assert.equal(n.series.value,'SPY_flow');assert.equal(n.content.hidden,false);assert.equal(c.dailyFeed.target(x.date.value),'');assert.match(n.info.textContent,/SPY .*1 ses./);
 x.select('SPXW');assert.equal(x.date.value,'2026-03-19');assert.equal(c.dailyFeed.target(x.date.value),'');assert.match(n.info.textContent,/SPXW .*N\/A/);
 x.select('');assert.equal(x.date.value,'2026-03-19');assert.equal(c.dailyFeed.target(x.date.value),'2026-03-20');assert.equal(n.series.value,'');
});
test('DVS025a append/recheck/failure preserves choice, prefix and last good coverage; changed prior rejected',async()=>{
 const base=source(),x=setup(base);await x.settle();x.select('SPX24');const n=x.nodes,chart=n.plot.innerHTML,info=n.info.textContent;
 assert.equal(n['coverage-list'].children.length,5);assert.match(n.state.textContent,/ne rinkos data/);
 const appended=structuredClone(base);appended.series.SPX24.push(model('2024-02-06','2024-02-07',888));await x.refresh(appended);
 assert.equal(x.date.value,'2024-02-02');assert.equal(n.series.value,'SPX24');assert.equal(n.plot.innerHTML,chart);assert.equal(n.info.textContent,info);
 assert.match(n['coverage-list'].textContent,/2024-02-06.*3 ses./);
 await x.refresh(appended);assert.match(n.state.textContent,/failas patikrintas/);
 const changed=structuredClone(appended);changed.series.SPX24[0][3][0]=999;await x.refresh(changed);
 assert.match(n.state.textContent,/paskutinė gauta suvestinė.*Paskutinė patikra/);assert.equal(n.plot.innerHTML,chart);
 await x.refresh(appended,true);assert.match(n.state.textContent,/Paskutinė patikra/);assert.equal(n.info.textContent,info);
 await x.refresh(appended);assert.match(n.state.textContent,/ne rinkos data/);
});


test('Full expiry dates v3 select exact as-of and instrument; prior roster cannot be altered',async()=>{const p=source();p.version=3;p.expiry_days=Object.fromEntries(Object.entries(p.series).map(([k,rs])=>[k,rs.map(r=>[r[0],[3,15,45]])]));const x=setup(p);await x.settle();x.select('SPX24');const n=x.nodes;assert.equal(n.expiry.children.length,4);assert.deepEqual(n.expiry.children.map(o=>o.value),['','2024-02-05','2024-02-17','2024-03-18']);n.expiry.value='2024-03-18';n.expiry.onchange();assert.equal(x.context.targetEl.value,'2024-03-18');assert.equal(x.context.targetChosen,true);x.select('SPY_flow');assert.equal(n.expiry.hidden,true);assert.equal(n.expiry.children.length,1);const changed=structuredClone(p);changed.expiry_days.SPX24[0][1]=[15,45];await x.refresh(changed);assert.match(n.state.textContent,/paskutinė gauta suvestinė/);x.select('SPX24');assert.equal(n.expiry.children.length,4);});


test('Full current strike and expiry groups are exact-date only in existing daily chart',async()=>{const x=setup();await x.settle();const mk=(value,n)=>({value,gex_center_usd:n,gex_unknown_radius_usd:20000});x.context.latestModel={date:'2026-03-19',strikes:[mk(100,30000),mk(101,-20000)],expiries:[mk('2026-04-17',10000),mk('2026-05-15',20000)]};x.choose('2026-03-19');x.select('SPX');assert.match(x.nodes.levels.textContent,/2 \/ 2 lygių/);assert.match(x.nodes.levels.textContent,/2026-04-17/);x.choose('2024-02-02');x.select('SPX24');assert.doesNotMatch(x.nodes.levels.textContent,/2026-04-17/);});

test('DVS028a SPY actual signed model, exact missing rate days and no historical substitution',async()=>{
 const p=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/spy-model-daily.json'),'utf8'));
 const x=setup(source(),p);await x.settle();const n=x.nodes,c=x.context;
 x.select('SPY');x.choose('2024-02-02');assert.equal(n.content.hidden,true);assert.match(n.info.textContent,/SPY · modelis.*N\/A/);
 const day='2026-12-29',a=p.rows.find(r=>r[0]===day);x.choose(day);assert.equal(x.date.value,day);
 assert.equal(n.values.children.length,7);assert.match(n.meta.textContent,new RegExp(String(a[1])));assert.match(n.values.textContent,/Gamma · \+1 % linijinė/);
 assert.equal(c.dailyFeed.target(day),'');assert.equal(n.expiry.children.length,a[10].length+1);
 assert.equal(c.dailyFeed.benchmarkRows(day).basis,'spy_elapsed');assert.equal(c.dailyFeed.benchmarkRows(day).rows.find(r=>r.date===day).gamma,a[5][0]);
 // WebCrypto calculation is asynchronous; use a bounded wait for the real partition.
 for(let i=0;i<30&&!n.levels.textContent.includes('lygiai · modelio centrai');i++)await new Promise(r=>setTimeout(r,5));
 const e=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/model-levels-index.json'))).entries.find(e=>e.series==='SPY'&&e.dates.includes(day));
 const pack=JSON.parse(fs.readFileSync(path.join(__dirname,'..',e.file))).rows.find(r=>r[0]===day);assert.match(n.levels.textContent,new RegExp('Visi '+pack[2].length+' lygiai'));
 for(const d of ['2026-12-30','2026-12-31']){const r=p.rows.find(x=>x[0]===d);x.choose(d);assert.equal(x.date.value,d);assert.match(n.meta.textContent,/Trūksta palūkanų konteksto/);assert.equal(n.values.children.filter(v=>v.children[1].textContent==='N/A').length,7);assert.equal(n.expiry.children.length,r[10].length+1);assert.doesNotMatch(n.plot.innerHTML,new RegExp('<title>'+d));assert.equal(c.dailyFeed.benchmarkRows(d).rows.find(r=>r.date===d).charm,null);}
 x.select('SPY_flow');x.choose('2026-03-19');assert.equal(n.values.children.length,3);assert.equal(n.levels.children.length,0);
 x.select('SPY');x.choose('2026-12-29');const chart=n.plot.innerHTML;const altered=structuredClone(p);altered.rows[0][3][0]=42;await x.refreshSpy(altered);assert.equal(n.plot.innerHTML,chart);assert.match(n.info.textContent,/paskutinė gauta SPY suvestinė/);
 await x.refreshSpy(p);assert.doesNotMatch(n.info.textContent,/paskutinė gauta/);
});

test('DVS028b exact rate overlay, stale marker, original group and outage fall closed',async()=>{
 const p=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/spy-model-daily.json'),'utf8'));
 const rate=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/spy-rate-repricing.json'),'utf8'));
 const x=setup(source(),p,rate);await x.settle();const n=x.nodes,c=x.context;
 x.select('SPY');x.choose('2026-12-29');const original=n.values.textContent;
 x.choose('2026-12-30');for(let i=0;i<80&&!n.meta.textContent.includes('ankstesnės dienos palūkanų kontekstas');i++)await new Promise(r=>setTimeout(r,5));
 assert.match(n.meta.textContent,/4,50 % · ankstesnės dienos palūkanų kontekstas/);assert.match(n.values.textContent,/2896\/10185 kontr./);assert.equal(n.values.children.filter(v=>v.children[1].textContent==='N/A').length,0);
 assert.match(n.levels.textContent,/Visi 491 lygiai/);assert.equal(n.expiry.children.length,35);assert.match(n.plot.innerHTML,/data-rate-mode="strict_prior_date"/);
 x.choose('2026-12-31');assert.match(n.meta.textContent,/4,50 % · vieną dieną senesnė prielaida/);assert.match(n.values.textContent,/2814\/10005 kontr./);assert.match(n.levels.textContent,/Visi 467 lygiai/);assert.equal(n.expiry.children.length,36);
 assert.match(n.plot.innerHTML,/data-rate-mode="one_calendar_day_stale_sensitivity" stroke="#f5c46b"/);assert.match(n.span.textContent,/geltonas kontūras/);
 assert.equal(c.dailyFeed.benchmarkRows('2026-12-31').rows.find(r=>r.date==='2026-12-31').gamma,rate.rows[1][5][5][0]);
 assert.equal(c.dailyFeed.benchmarkRows('2027-01-04').rows.find(r=>r.date==='2026-12-31').gamma,null);
 x.choose('2026-12-29');assert.equal(n.values.textContent,original);assert.doesNotMatch(n.plot.innerHTML,/data-rate-mode/);x.choose('2026-12-31');
 const wrong=structuredClone(rate);wrong.rows[1][6][2][0][0]-=0.01;await x.refreshRate(wrong);assert.match(n.meta.textContent,/Trūksta palūkanų konteksto/);assert.equal(n.values.children.filter(v=>v.children[1].textContent==='N/A').length,7);assert.equal(n.expiry.children.length,36);
 await x.refreshRate(rate);assert.match(n.meta.textContent,/senesnė prielaida/);await x.refreshRate(rate,true);assert.match(n.meta.textContent,/Trūksta palūkanų konteksto/);assert.equal(x.date.value,'2026-12-31');assert.doesNotMatch(n.plot.innerHTML,/data-rate-mode/);
 await x.refreshRate(rate);assert.match(n.meta.textContent,/senesnė prielaida/);x.select('SPY_flow');x.choose('2026-03-19');assert.equal(n.values.children.length,3);assert.doesNotMatch(n.meta.textContent,/prielaida/);
});

test('DVS028c synthetic older vintage age 3–5 only, same chart and stale benchmark exclusion',async()=>{
 const p=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/spy-model-daily.json'),'utf8'));
 const rate=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/spy-rate-repricing.json'),'utf8'));
 const day='2027-01-04',expiry='2027-01-15',period='2027-01-w1',file='data/model-levels/SPY-'+period+'.json';
 const originalRow=[day,10,false,...Array.from({length:7},()=>[null,null,0,false]),[11]];p.rows.push(originalRow);
 const exact=[day,10,true,...Array.from({length:7},()=>[10000,20000,5,false]),[11]];
 const g=[day,null,[[100,10,...Array.from({length:7},()=>[null,null])]],[[expiry,10,...Array.from({length:7},()=>[null,null])]]];
 const ng=[day,null,[[100,10,...Array.from({length:7},()=>[1,2])]],[[expiry,10,...Array.from({length:7},()=>[1,2])]]];
 rate.rows.push([day,'older_prior_rate_sensitivity','2026-12-30','2026-12-31',.0446,exact,ng]);
 const part={schema_version:1,kind:'public_daily_strike_expiry_groups',series:'SPY',generation_start:p.generation_start,period,unit_usd:10000,metrics:p.metrics,rows:[g]},raw=JSON.stringify(part);
 const idx=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data/model-levels-index.json'),'utf8'));idx.entries.push({series:'SPY',period,file,bytes:Buffer.byteLength(raw),sha256:require('node:crypto').createHash('sha256').update(raw).digest('hex'),dates:[day]});
 const fixtures={'data/model-levels-index.json':JSON.stringify(idx),[file]:raw};
 const x=setup(source(),p,rate,fixtures);await x.settle();x.select('SPY');x.choose(day);const n=x.nodes,c=x.context;
 for(let i=0;i<80&&!n.meta.textContent.includes('3 d. senesnė prielaida');i++)await new Promise(r=>setTimeout(r,5));
 assert.match(n.meta.textContent,/4,46 % · 3 d. senesnė prielaida/);assert.match(n.values.textContent,/5\/10 kontr./);assert.match(n.levels.textContent,/1 \/ 1 lygių/);assert.match(n.plot.innerHTML,/data-rate-mode="older_prior_rate_sensitivity" stroke="#f5c46b"/);assert.match(n.span.textContent,/geltonas kontūras/);
 assert.equal(c.dailyFeed.benchmarkRows(day).rows.find(r=>r.date===day).gamma,10000);assert.equal(c.dailyFeed.benchmarkRows('2027-01-05').rows.find(r=>r.date===day).gamma,null);
 x.choose('2026-12-31');for(let i=0;i<80&&!n.meta.textContent.includes('vieną dieną senesnė');i++)await new Promise(r=>setTimeout(r,5));
 assert.match(n.meta.textContent,/4,50 % · vieną dieną senesnė prielaida/);x.choose(day);
 const bad=structuredClone(rate);bad.rows[2][3]='2026-12-29';bad.rows[2][2]='2026-12-29';
 const y=setup(source(),p,bad,fixtures);await y.settle();y.select('SPY');y.choose(day);assert.match(y.nodes.meta.textContent,/Trūksta palūkanų konteksto/);assert.equal(y.nodes.values.children.filter(v=>v.children[1].textContent==='N/A').length,7);
 const changed=structuredClone(rate);changed.rows[2][4]=.0447;await x.refreshRate(changed);assert.match(n.meta.textContent,/Trūksta palūkanų konteksto/);assert.equal(x.date.value,day);
 await x.refreshRate(rate);assert.match(n.meta.textContent,/3 d. senesnė prielaida/);await x.refreshRate(rate,true);assert.match(n.meta.textContent,/Trūksta palūkanų konteksto/);assert.equal(x.date.value,day);assert.equal(n.expiry.children.length,2);
});

test('Target expiry changes GEX and strike groups, past bars show exact session labels, and missing is N/A',async()=>{
 const p=source(),d='2026-03-19',e1='2026-04-17',e2='2026-05-15',ms=['gex','dex','gamma_price_only','charm_time_only','vanna_iv_only','total_joint'];
 p.version=3;p.expiry_days=Object.fromEntries(Object.entries(p.series).map(([k,rs])=>[k,rs.map(r=>[r[0],k==='SPX'?[29,57]:[3,15]])]));
 const pairs=n=>ms.map(()=>[n,2]),g=(e,n,k)=>[e,1,...pairs(n),[[k,1,...pairs(n)]]];
 const joint={schema_version:1,kind:'public_expiry_strike_levels',series:'SPX',generation_start:'2025-01-02',date:d,scenario_target:'2026-03-20',unit_usd:10000,metrics:ms,expiries:[g(e1,100,7000),g(e2,-200,7100)]};
 const x=setup(p,null,null,{'data/expiry-strikes/SPX/2026/2026-03-19.json':JSON.stringify(joint)});await x.settle();
 const m=(value,n)=>({value,rows:1,...Object.fromEntries(ms.flatMap(k=>[[k+'_center_usd',n*10000],[k+'_unknown_radius_usd',20000]]))});
 x.context.latestModel={date:d,strikes:[m(7000,100),m(7100,-200)],expiries:[m(e1,100),m(e2,-200)]};
 x.choose(d);x.select('SPX');assert.match(x.nodes.plot.innerHTML,/data-daily-day="2026-03-19"/);assert.match(x.nodes.plot.innerHTML,/>03-19</);
 x.nodes.expiry.value=e1;x.nodes.expiry.onchange();x.context.dailyFeed.show(d);await x.settle();
 assert.match(x.nodes.meta.textContent,/Galiojimas 2026-04-17/);assert.equal(x.nodes.values.children[0].children[1].textContent,'1');assert.match(x.nodes.levels.textContent,/7000/);assert.doesNotMatch(x.nodes.levels.textContent,/7100/);
 x.nodes.expiry.value=e2;x.nodes.expiry.onchange();x.context.dailyFeed.show(d);assert.equal(x.nodes.values.children[0].children[1].textContent,'−2');assert.match(x.nodes.levels.textContent,/7100/);assert.doesNotMatch(x.nodes.levels.textContent,/7000/);
 x.context.targetEl.value='2026-03-21';x.context.dailyFeed.useTarget();x.context.dailyFeed.show(d);assert.equal(x.nodes.values.children[0].children[1].textContent,'N/A');assert.match(x.nodes.levels.textContent,/N\/A/);
 x.nodes.expiry.value='';x.nodes.expiry.onchange();assert.match(x.nodes.meta.textContent,/visi galiojimai/);assert.match(x.nodes.levels.textContent,/7000/);assert.match(x.nodes.levels.textContent,/7100/);
});
