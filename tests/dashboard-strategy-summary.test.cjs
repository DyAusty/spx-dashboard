const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const fixture=()=>JSON.parse(fs.readFileSync(path.join(root,'data/strategy-results.json'),'utf8'));
class Node{constructor(){this.children=[];this._text='';this.className=''}get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ')}set textContent(v){this._text=String(v);this.children=[]}append(...xs){this.children.push(...xs)}replaceChildren(...xs){this.children=xs;this._text=''}}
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
