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
function setup(){
  const nodes=Object.fromEntries(['#scenario','#status','#session-detail','#cards','#ranges','#chart'].map(k=>[k,{
    textContent:'',innerHTML:'',value:'',options:[],disabled:true,
    replaceChildren(){this.options=[]},add(o){this.options.push(o)},
    addEventListener(ev,fn){this[ev]=fn}
  }]));
  let resolve,reject;
  const pending=new Promise((yes,no)=>{resolve=yes;reject=no});
  const context={document:{querySelector:s=>nodes[s]},Option:function(text,value){this.text=text;this.value=value},fetch:()=>pending};
  vm.runInNewContext(script,context);
  const sel=nodes['#scenario'];
  return {
    sel,nodes,
    choose(i){sel.value=i;sel.change()},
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
