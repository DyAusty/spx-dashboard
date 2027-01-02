const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const fixture=()=>JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json'),'utf8'));
class Node{constructor(){this.children=[];this._text='';this.className='';this.style={};this.attrs={}}addEventListener(ev,fn){this[ev]=fn}setAttribute(k,v){this.attrs[k]=v}get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ')}set textContent(v){this._text=String(v);this.children=[]}append(...xs){this.children.push(...xs)}replaceChildren(...xs){this.children=xs;this._text=''}}
function setup(payload=fixture(),offline=false){const status=new Node(),rows=new Node(),overview=new Node(),trade=new Node(),base=new Node(),simple=Object.fromEntries(['public-results','model-context','action','mode','time','reason','next'].map(k=>['#simple-'+k,new Node()]));base.value=payload.adaptive?.as_of||'2026-01-01';let current=payload,fail=offline,tick;const c={document:{getElementById:k=>k.endsWith('status')?status:rows,createElement:()=>new Node(),querySelector:k=>k==='#strategy-families'?overview:k==='#trade-current-research'?trade:k==='#base-date'?base:simple[k]||null,addEventListener(){},hidden:false},fetch:async()=>fail?{ok:false}:{ok:true,text:async()=>JSON.stringify(current)},AbortController,setTimeout,clearTimeout,setInterval:fn=>{tick=fn}};vm.runInNewContext(script,c);const settle=()=>new Promise(setImmediate);return {status,rows,overview,trade,base,simple,selectDate(day){base.value=day;trade.baseview()},settle,async refresh(p,offline=false){current=p;fail=offline;tick();await settle()}};}
const descend=(node,predicate)=>[...(predicate(node)?[node]:[]),...node.children.flatMap(n=>descend(n,predicate))];
const variants=x=>descend(x.overview,n=>n.className.split(' ').includes('strategy-variant'));
const findVariant=(x,r)=>variants(x).find(n=>n.attrs['data-family']===r.family&&n.attrs['data-side']===r.side);
test('Adaptive strategy results are flat and grouped by family; legacy cohorts validated but never shown',async()=>{
 const p=fixture(),x=setup(p);await x.settle();
 assert.equal(variants(x).length,p.adaptive.strategies.length);
 assert.equal(descend(x.overview,n=>n.className==='strategy-family').length,new Set(p.adaptive.strategies.map(r=>r.family)).size);
 assert.doesNotMatch(x.overview.textContent,/Kita sesija|2–4 sav\.|4–8 sav\.|Straddle/);
 const initial=x.overview.textContent;
 assert.match(x.status.textContent,/atnaujinta automatiškai/);
 for(const mutate of [v=>v.cohorts[0].contract='raw-invalid',v=>v.cohorts[0].horizons[0].indicative_usd+=100]){
  const q=structuredClone(p);mutate(q);await x.refresh(q);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.overview.textContent,initial);
 }
 const added=structuredClone(p),extra=structuredClone(added.cohorts.at(-1));extra.id='S99';assert.ok(!added.cohorts.some(x=>x.id===extra.id));added.cohorts.push(extra);await x.refresh(added);assert.match(x.status.textContent,/atnaujinta automatiškai/);assert.equal(x.overview.textContent,initial);
 await x.refresh(added,true);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.overview.textContent,initial);
 assert.equal(x.rows.children.length,0);
});
test('Adaptive cards show exact chosen holds, DTE, control metrics, zero and missing separately',async()=>{
 const p=fixture(),x=setup(p);await x.settle();
 for(const r of p.adaptive.strategies){
  const n=findVariant(x,r);assert.ok(n);
  assert.match(n.textContent,new RegExp('Laikymas '+r.hold_sessions+' ses\\.'));
  assert.ok(n.textContent.includes('DTE mediana '+r.dte_median.toLocaleString('lt-LT',{maximumFractionDigits:1})+' d.'));
  assert.ok(n.textContent.includes('Mokymo / kontrolės imtis '+r.train_n+' / '+r.test_n));
  assert.ok(n.textContent.includes('Kainų poros '+r.observed+'/'+r.eligible));
  const track=descend(n,n=>n.className==='strategy-observation-track')[0];if(r.eligible)assert.ok(Math.abs(parseFloat(track.children[0].style.width)-100*r.observed/r.eligible)<1e-10);
  assert.equal(n.attrs['data-status'],r.status);
 }
 const q=structuredClone(p),r=q.adaptive.strategies[0];Object.assign(r,{dte_median:29.5,test_n:0,observed:0,eligible:0,mean_usd:null,mean_return:null,drawdown_usd:null,gain_loss:null,status:'missing'});await x.refresh(q);
 const blank=findVariant(x,r);assert.match(blank.textContent,/DTE mediana 29,5 d\./);assert.match(blank.textContent,/N\/A/);assert.match(blank.textContent,/Nepakanka duomenų/);assert.equal(descend(blank,n=>n.className==='strategy-observation-track').length,0);
 Object.assign(r,{test_n:1,observed:1,eligible:1,mean_usd:0,mean_return:0,drawdown_usd:0,gain_loss:0,status:'check_failed'});await x.refresh(q);
 const zero=findVariant(x,r);assert.match(zero.textContent,/0 USD 0 %/);assert.doesNotMatch(zero.textContent,/N\/A/);
});
test('Adaptive strategy aggregate migrates automatically, legacy archive stays hidden and trade gate stays closed',async()=>{
 const p=fixture(),old={version:1,cohorts:p.cohorts},x=setup(old);await x.settle();
 const adaptive={as_of:'2026-12-31',first:'2026-01-27',train_last:'2026-09-09',check_first:'2026-09-10',check_last:'2026-12-31',available:235,expected:235,holds:[1,3],strategies:[{family:'momentum',side:'P',hold_sessions:1,expiry_rank:9,dte_median:17,train_n:36,test_n:22,observed:33,eligible:42,mean_usd:75.68,mean_return:.077,drawdown_usd:1812,gain_loss:1.78,status:'research'}],forward:{available:0,expected:0,observed:0,eligible:0,nonoverlap:0,mean_usd:null},hypothetical_cost:2,executable:false};
 const q={version:2,cohorts:p.cohorts,adaptive};x.selectDate(adaptive.as_of);await x.refresh(q);
 assert.match(x.status.textContent,/1 strategijų variantai/);assert.match(x.simple['#simple-action'].textContent,/Sandorio nėra/);assert.match(x.overview.textContent,/Krypties tęsinys.*PUT.*Laikymas 1 ses\./);assert.match(x.overview.textContent,/Kainų poros 33\/42/);assert.match(x.overview.textContent,/2027 patikra N\/A/);
 assert.equal(x.rows.children.length,0);const saved=x.overview.textContent;
 for(const mutate of [v=>v.adaptive.executable=true,v=>v.adaptive.strategies[0].contract='raw',v=>v.adaptive.strategies[0].observed=99,v=>v.adaptive.forward.mean_usd=0]){const bad=structuredClone(q);mutate(bad);await x.refresh(bad);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.overview.textContent,saved);}
 await x.refresh(old);assert.equal(x.overview.textContent,saved);
});


test('Trade finder exact date uses the same accepted cached adaptive data, no later result leakage',async()=>{const p=fixture();if(p.version!==2)return;const x=setup(p);await x.settle();assert.match(x.trade.textContent,/Tyrimui, ne signalas/);assert.match(x.trade.textContent,/0 kontraktų/);for(const day of ['2024-01-02','2027-12-31']){x.selectDate(day);assert.match(x.trade.textContent,/atranka: N\/A/);assert.doesNotMatch(x.trade.textContent,/DTE mediana/);}x.selectDate(p.adaptive.as_of);await x.refresh(p,true);assert.match(x.trade.textContent,/Paskutinė patvirtinta/);const next=structuredClone(p);next.adaptive.as_of='2027-01-04';await x.refresh(next);assert.match(x.trade.textContent,/atranka: N\/A/);x.selectDate(next.adaptive.as_of);assert.match(x.trade.textContent,/Tyrimui, ne signalas/);});

test('Paprastai automatically shows exact-date adaptive evidence, including rejected variants, and never opens a trade',async()=>{
 const p=fixture();assert.equal(p.version,2);const x=setup(p),s=k=>x.simple['#simple-'+k].textContent;
 await x.settle();
 assert.equal(s('action'),'Sandorio nėra');assert.equal(s('time'),p.adaptive.as_of);
 assert.match(s('mode'),/ne prekybos signalas/);assert.match(s('public-results'),new RegExp(p.adaptive.available+'/'+p.adaptive.expected+' istorinių sesijų'));
 for(const r of p.adaptive.strategies)assert.ok(findVariant(x,r).textContent.includes('Laikymas '+r.hold_sessions+' ses. DTE mediana '+r.dte_median.toLocaleString('lt-LT',{maximumFractionDigits:1})));
 assert.match(s('public-results'),/nėra pasirinktos būsimos datos prognozė ar faktinis pelnas/);
 assert.doesNotMatch(s('public-results'),/BUY CALL|BUY PUT/);
 for(const d of ['2025-01-02','2027-12-31']){x.selectDate(d);assert.equal(s('action'),'Nepakanka duomenų');assert.match(s('reason'),/nėra atitinkančios/);assert.equal(s('public-results'),'');assert.match(x.overview.textContent,/N\/A · pasirinktos analizės datos/);}
 x.selectDate(p.adaptive.as_of);await x.refresh(p,true);assert.match(s('public-results'),/Paskutinė patvirtinta suvestinė/);
 const passed=structuredClone(p);const r=passed.adaptive.strategies.find(r=>r.test_n>0);r.status='research';await x.refresh(passed);
 assert.match(x.overview.textContent,/Atranką praėjo · tik tyrimui/);assert.equal(s('action'),'Sandorio nėra');assert.match(s('reason'),/nėra patvirtinto vykdymo/);
 const invalid=structuredClone(passed);invalid.adaptive.executable=true;await x.refresh(invalid);assert.equal(s('action'),'Sandorio nėra');assert.match(s('public-results'),/Paskutinė patvirtinta/);
 const newer=structuredClone(passed);newer.adaptive.as_of='2027-01-04';await x.refresh(newer);assert.equal(s('public-results'),'');assert.match(x.overview.textContent,/N\/A · pasirinktos analizės datos/);x.selectDate(newer.adaptive.as_of);assert.equal(s('action'),'Sandorio nėra');
});

test('Paprastai initial source outage stays unavailable, recovers without import',async()=>{
 const p=fixture(),x=setup(p,true),s=k=>x.simple['#simple-'+k].textContent;
 await x.settle();assert.equal(s('action'),'Nepakanka duomenų');assert.match(s('reason'),/suvestinė nepasiekiama/);assert.equal(s('public-results'),'');
 await x.refresh(p);assert.equal(s('action'),'Sandorio nėra');assert.match(s('public-results'),/istorinių sesijų/);
});
