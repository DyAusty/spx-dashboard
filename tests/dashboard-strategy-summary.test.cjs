const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const fixture=()=>JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json'),'utf8'));
class Node{constructor(){this.children=[];this._text='';this.className='';this.style={};this.attrs={}}addEventListener(ev,fn){this[ev]=fn}setAttribute(k,v){this.attrs[k]=v}get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ')}set textContent(v){this._text=String(v);this.children=[]}append(...xs){this.children.push(...xs)}replaceChildren(...xs){this.children=xs;this._text=''}}
function setup(payload=fixture(),offline=false){const status=new Node(),rows=new Node(),overview=new Node(),trade=new Node(),base=new Node(),simple=Object.fromEntries(['public-results','model-context','action','mode','time','reason','next'].map(k=>['#simple-'+k,new Node()]));base.value=payload.adaptive?.as_of||'2026-01-01';let current=payload,fail=offline,tick;const c={document:{getElementById:k=>k.endsWith('status')?status:rows,createElement:()=>new Node(),querySelector:k=>k==='#strategy-families'?overview:k==='#trade-current-research'?trade:k==='#base-date'?base:simple[k]||null,addEventListener(){},hidden:false},fetch:async()=>fail?{ok:false}:{ok:true,text:async()=>JSON.stringify(current)},AbortController,setTimeout,clearTimeout,setInterval:fn=>{tick=fn}};vm.runInNewContext(script,c);const settle=()=>new Promise(setImmediate);return {status,rows,overview,trade,base,simple,selectDate(day){base.value=day;trade.baseview()},settle,async refresh(p,offline=false){current=p;fail=offline;tick();await settle()}};}
test('Automatic strategy results, all three horizons, no file or hash and strict aggregate fields',async()=>{
 const p=fixture(),x=setup(p);await x.settle();
 assert.equal(x.rows.children.length,p.cohorts.length);assert.equal(x.rows.children[0].children[1].children.length,3);assert.match(x.rows.textContent,/Kainos atmetimas.*Straddle/);assert.match(x.rows.textContent,/N\/A/);
 const initial=x.rows.textContent;assert.match(x.status.textContent,/atnaujinta automatiškai/);
 const tampered=structuredClone(p);tampered.cohorts[0].contract='raw-invalid';await x.refresh(tampered);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.rows.textContent,initial);
 const changed=structuredClone(p);changed.cohorts[0].horizons[0].indicative_usd+=100;await x.refresh(changed);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.rows.textContent,initial);
 const added=structuredClone(p);const extra=structuredClone(added.cohorts.at(-1));extra.id='S99';needUnique(added,extra);added.cohorts.push(extra);await x.refresh(added);assert.equal(x.rows.children.length,p.cohorts.length+1);await x.refresh(added,true);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.rows.children.length,p.cohorts.length+1);
});
function needUnique(a,b){assert.ok(!a.cohorts.some(x=>x.id===b.id));}


test('DVS026a exact price-pair coverage, no candidates and genuine zero stay distinct on automatic append',async()=>{
 const p=fixture(),x=setup(p);await x.settle();
 const cell=(id,i)=>x.rows.children[p.cohorts.findIndex(c=>c.id===id)].children[1].children[i];
 const track=c=>c.children.find(n=>n.className==='strategy-observation-track');
 const ratio=c=>Number.parseFloat(track(c).children[0].style.width);
 const mNext=cell('M02',0),mSwing=cell('M02',1);
 assert.match(mNext.textContent,/33\/45 kainų porų.*15 teig. iš 33/);
 assert.match(mSwing.textContent,/2\/45 kainų porų.*2 teig. iš 2/);
 assert.ok(Math.abs(ratio(mNext)-100*33/45)<1e-10);
 assert.ok(Math.abs(ratio(mSwing)-100*2/45)<1e-10);
 assert.equal(track(mNext).attrs['aria-hidden'],'true');
 for(let i=0;i<3;i++){let c=cell('S01',i);assert.match(c.textContent,/N\/A.*0\/13 kainų porų.*Kainų porų nėra/);assert.equal(ratio(c),0);}
 const q=structuredClone(p);
 const extra={id:'Z9999',family:'volatility_single_leg',variant:'15m',first:'2026-01-02',last:'2026-01-02',horizons:['next_session','2_4w','4_8w'].map((horizon,i)=>({horizon,attempted:1,candidates:i?1:0,observed:i===2?1:0,positive:0,indicative_usd:i===2?0:null}))};
 needUnique(q,extra);q.cohorts.push(extra);await x.refresh(q);
 const cells=x.rows.children.at(-1).children[1].children;
 assert.match(cells[0].textContent,/N\/A.*Nėra kandidatų/);assert.equal(track(cells[0]),undefined);assert.doesNotMatch(cells[0].textContent,/0\/0/);
 assert.match(cells[1].textContent,/N\/A.*0\/1 kainų porų.*Kainų porų nėra/);assert.equal(ratio(cells[1]),0);
 assert.match(cells[2].textContent,/0 \$.*1\/1 kainų porų.*0 teig. iš 1/);assert.equal(ratio(cells[2]),100);assert.doesNotMatch(cells[2].textContent,/N\/A/);
 const saved=x.rows.textContent,invalid=structuredClone(q);invalid.cohorts.at(-1).horizons[2].observed=2;await x.refresh(invalid);
 assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.rows.textContent,saved);await x.refresh(q,true);assert.equal(x.rows.textContent,saved);
});


test('Adaptive strategy aggregate migrates automatically, archive preserved and trade gate stays closed',async()=>{
 const p=fixture(),old={version:1,cohorts:p.cohorts},x=setup(old);await x.settle();
 const adaptive={as_of:'2026-12-31',first:'2026-01-27',train_last:'2026-09-09',check_first:'2026-09-10',check_last:'2026-12-31',available:235,expected:235,holds:[1,3],strategies:[{family:'momentum',side:'P',hold_sessions:1,expiry_rank:9,dte_median:17,train_n:36,test_n:22,observed:33,eligible:42,mean_usd:75.68,mean_return:.077,drawdown_usd:1812,gain_loss:1.78,status:'research'}],forward:{available:0,expected:0,observed:0,eligible:0,nonoverlap:0,mean_usd:null},hypothetical_cost:2,executable:false};
 const q={version:2,cohorts:p.cohorts,adaptive};x.selectDate(adaptive.as_of);await x.refresh(q);
 assert.match(x.status.textContent,/1 strategijų variantai/);assert.match(x.simple['#simple-action'].textContent,/Sandorio nėra/);assert.match(x.overview.textContent,/Krypties tęsinys · PUT.*1 ses. laikymas/);assert.match(x.overview.textContent,/33\/42 kainų porų/);assert.match(x.overview.textContent,/2027 patikra: N\/A/);
 assert.equal(x.rows.children.length,p.cohorts.length);const saved=x.overview.textContent;
 for(const mutate of [v=>v.adaptive.executable=true,v=>v.adaptive.strategies[0].contract='raw',v=>v.adaptive.strategies[0].observed=99,v=>v.adaptive.forward.mean_usd=0]){const bad=structuredClone(q);mutate(bad);await x.refresh(bad);assert.match(x.status.textContent,/paskutinė patvirtinta/);assert.equal(x.overview.textContent,saved);}
 await x.refresh(old);assert.equal(x.overview.textContent,saved);
});


test('Trade finder exact date uses the same accepted cached adaptive data, no later result leakage',async()=>{const p=fixture();if(p.version!==2)return;const x=setup(p);await x.settle();assert.match(x.trade.textContent,/Tyrimui, ne signalas/);assert.match(x.trade.textContent,/0 kontraktų/);for(const day of ['2024-01-02','2027-12-31']){x.selectDate(day);assert.match(x.trade.textContent,/atranka: N\/A/);assert.doesNotMatch(x.trade.textContent,/DTE mediana/);}x.selectDate(p.adaptive.as_of);await x.refresh(p,true);assert.match(x.trade.textContent,/Paskutinė patvirtinta/);const next=structuredClone(p);next.adaptive.as_of='2027-01-04';await x.refresh(next);assert.match(x.trade.textContent,/atranka: N\/A/);x.selectDate(next.adaptive.as_of);assert.match(x.trade.textContent,/Tyrimui, ne signalas/);});

test('Paprastai automatically shows exact-date adaptive evidence, including rejected variants, and never opens a trade',async()=>{
 const p=fixture();assert.equal(p.version,2);const x=setup(p),s=k=>x.simple['#simple-'+k].textContent;
 await x.settle();
 assert.equal(s('action'),'Sandorio nėra');assert.equal(s('time'),p.adaptive.as_of);
 assert.match(s('mode'),/ne prekybos signalas/);assert.match(s('public-results'),new RegExp(p.adaptive.available+'/'+p.adaptive.expected+' istorinių sesijų'));
 for(const r of p.adaptive.strategies)assert.ok(x.overview.textContent.includes(r.hold_sessions+' ses. laikymas · DTE mediana '+r.dte_median));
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
