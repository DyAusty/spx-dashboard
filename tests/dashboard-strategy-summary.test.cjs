const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const fixture=()=>JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json'),'utf8'));
class Node{constructor(){this.children=[];this._text='';this.className='';this.style={};this.attrs={}}setAttribute(k,v){this.attrs[k]=v}get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ')}set textContent(v){this._text=String(v);this.children=[]}append(...xs){this.children.push(...xs)}replaceChildren(...xs){this.children=xs;this._text=''}}
function setup(payload=fixture()){const status=new Node(),rows=new Node();let current=payload,fail=false,tick;const c={document:{getElementById:k=>k.endsWith('status')?status:rows,createElement:()=>new Node(),addEventListener(){},hidden:false},fetch:async()=>fail?{ok:false}:{ok:true,text:async()=>JSON.stringify(current)},AbortController,setTimeout,clearTimeout,setInterval:fn=>{tick=fn}};vm.runInNewContext(script,c);const settle=()=>new Promise(setImmediate);return {status,rows,settle,async refresh(p,offline=false){current=p;fail=offline;tick();await settle()}};}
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
