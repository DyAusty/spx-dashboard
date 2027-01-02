/* Main combined SPX analysis; prior separate dashboards remain regression-only. */
(()=>{
 if(new URLSearchParams(location.search).get('legacy')==='1')return;
 const q=id=>document.getElementById('cs-'+id),panel=document.getElementById('combined-spx-view');
 if(!panel)return;
 const root=document.body,labels=['GEX','DEX','Gamma','Charm','Vanna','Hedge'],keys=['gex','dex','gamma_price_only','charm_time_only','vanna_iv_only','total_joint'];
 const n=Number.isFinite,fmt=x=>n(x)?x.toLocaleString('lt-LT',{maximumFractionDigits:2}):'N/A',m=x=>n(x)?fmt(x/1e6):'N/A',day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&new Date(x).toISOString().slice(0,10)===x,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 let rows=[],index=[],cache=new Map(),pending=new Set(),failed=new Map(),lastError=false,loading=false;
 const selected=()=>baseEl.value,target=()=>targetEl.value,metric=()=>q('metric').selectedIndex;
 function validDaily(p){return p?.schema_version===1&&p.kind==='public_spx_combined_daily'&&p.unit_usd===1&&eq(p.metrics,keys)&&Array.isArray(p.rows)&&p.rows.length>0&&p.rows.length<5000&&p.rows.every((r,i)=>Array.isArray(r)&&r.length===12&&day(r[0])&&(!i||r[0]>p.rows[i-1][0])&&n(r[1])&&r[1]>0&&typeof r[2]==='string'&&r[2].slice(0,10)===r[0]&&day(r[3])&&r[3]>r[0]&&['matched','single','incompatible'].includes(r[4])&&r[5]===(r[4]==='single'?1:2)&&r.slice(6).every(a=>Array.isArray(a)&&a.length===3&&typeof a[2]==='boolean'&&(a[0]===null&&a[1]===null&&!a[2]||r[4]!=='incompatible'&&n(a[0])&&n(a[1])&&a[1]>=0)));}
 function validIndex(p){return p?.schema_version===1&&p.kind==='public_spx_combined_index'&&Array.isArray(p.entries)&&p.entries.length<5000&&new Set(p.entries.map(e=>e.date)).size===p.entries.length&&p.entries.every(e=>day(e.date)&&['matched','single'].includes(e.coverage)&&e.file==='data/spx-combined/'+e.date+'-'+e.coverage+'.json'&&Number.isSafeInteger(e.bytes)&&e.bytes>0&&e.bytes<900000&&/^[0-9a-f]{64}$/.test(e.sha256));}
 function validDoc(p,r){const v=a=>Array.isArray(a)&&a.length===2&&(a[0]===null&&a[1]===null||Number.isSafeInteger(a[0])&&Number.isSafeInteger(a[1])&&a[1]>=0);return p?.schema_version===1&&p.kind==='public_spx_combined_expiry'&&p.date===r[0]&&p.as_of===r[2]&&p.scenario_target===r[3]&&p.coverage===r[4]&&p.source_count===r[5]&&p.unit_usd===10000&&eq(p.metrics,keys)&&Array.isArray(p.expiries)&&p.expiries.length>0&&p.expiries.every((e,i)=>Array.isArray(e)&&e.length===9&&day(e[0])&&e[0]>r[0]&&(!i||e[0]>p.expiries[i-1][0])&&Number.isSafeInteger(e[1])&&e[1]>0&&e.slice(2,-1).every(v)&&Array.isArray(e[8])&&e[8].length>0&&e[8].every((s,j,a)=>Array.isArray(s)&&s.length===8&&n(s[0])&&s[0]>0&&(!j||s[0]>a[j-1][0])&&Number.isSafeInteger(s[1])&&s[1]>0&&s.slice(2).every(v))&&e[8].reduce((z,s)=>z+s[1],0)===e[1]);}
 async function fetchJSON(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path);return r.json();}
 function request(r){
  const e=index.find(x=>x.date===r[0]&&x.coverage===r[4]);if(!e||cache.has(e.sha256)||pending.has(e.sha256)||Date.now()-(failed.get(e.sha256)||0)<300000)return;
  pending.add(e.sha256);fetch(e.file,{cache:'no-cache'}).then(x=>{if(!x.ok)throw Error('fetch');return x.text();}).then(async raw=>{if(raw.length!==e.bytes)throw Error('bytes');const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==e.sha256)throw Error('digest');const d=JSON.parse(raw);if(!validDoc(d,r))throw Error('schema');cache.set(e.sha256,d);if(selected()===r[0])render();}).catch(()=>{failed.set(e.sha256,Date.now());}).finally(()=>pending.delete(e.sha256));
 }
 function doc(r){const e=index.find(x=>x.date===r[0]&&x.coverage===r[4]);return e&&cache.get(e.sha256);}
 function cards(el,items){el.replaceChildren(...items.map(([name,value,sub])=>{const box=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=value;s.textContent=sub||'';box.append(name,b,s);return box;}));}
 function levels(d,k){const by=new Map();for(const e of d?.expiries||[])for(const s of e[8]){const v=s[k+2][0];if(v!==null)by.set(s[0],(by.get(s[0])||0)+v/100);}return [...by.entries()];}
 function price(prefix,r,d){
  const svg=q('price-chart'),vals=prefix.map(x=>x[1]),p=r[1],near=levels(d,0).filter(x=>Math.abs(x[0]-p)<=p*.03).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
  const lo=Math.min(...vals,...near.map(x=>x[0]))-Math.max(1,p*.002),hi=Math.max(...vals,...near.map(x=>x[0]))+Math.max(1,p*.002),X=i=>18+i*530/Math.max(1,vals.length-1),Y=v=>190-(v-lo)*170/(hi-lo);
  svg.innerHTML='<path d="'+vals.map((v,i)=>(i?'L':'M')+X(i).toFixed(2)+' '+Y(v).toFixed(2)).join(' ')+'" stroke="#8ab6ff" stroke-width="2.6" fill="none"/>'+near.map(([k,g])=>'<path d="M20 '+Y(k)+'H560" stroke="'+(g<0?'#ffa299':'#72dec8')+'" stroke-dasharray="4 4"/><text x="575" y="'+Y(k)+'" fill="#dbe4f3" font-size="17" text-anchor="end">'+k+'</text>').join('')+'<circle cx="'+X(vals.length-1)+'" cy="'+Y(p)+'" r="4" fill="#f5c46b"/><text x="18" y="215" fill="#b9c9de" font-size="17">'+prefix[0][0].slice(5)+'</text><text x="578" y="215" text-anchor="end" fill="#b9c9de" font-size="17">'+r[0].slice(5)+'</text>';
  q('levels').textContent=near.length?'Svarbiausi artimi GEX lygiai: '+near.map(([k,g])=>k+' ('+(g<0?'−':'+')+fmt(Math.abs(g))+' mln.)').join(' · '):'GEX lygiai N/A · nėra atskiro tikslaus pjūvio.';
 }
 function bars(svg,points,sel,type){
  if(!points.length){svg.innerHTML='';return;}
  const w=600/points.length,max=Math.max(1,...points.map(x=>Math.abs(x[1]??0)));
  const ticks=points.length<=12?points.map((_,i)=>i):[...new Set([0,Math.floor((points.length-1)/4),Math.floor((points.length-1)/2),Math.floor(3*(points.length-1)/4),points.length-1])];
  svg.innerHTML='<path d="M0 70H600" stroke="#587090"/>'+points.map(([d,v],i)=>{const x=i*w,h=v===null?0:Math.abs(v)*65/max,fill=v<0?'#f68e84':'#52cdb6';return '<g class="cs-click" data-'+type+'="'+d+'" tabindex="0" role="button" aria-label="'+d+' · '+fmt(v)+' mln. USD"><rect x="'+x+'" y="0" width="'+w+'" height="140" fill="transparent"/>'+(v===null?'<path d="M'+(x+w*.25)+' 70h'+w*.5+'" stroke="#718096" stroke-dasharray="2 2"/>':'<rect x="'+(x+w*.12)+'" y="'+(v<0?70:70-h)+'" width="'+w*.76+'" height="'+Math.max(h,v===0?1:0)+'" fill="'+fill+'"'+(d===sel?' stroke="#f5c46b" stroke-width="2"':'')+'/>')+'<title>'+d+' · '+fmt(v)+'</title></g>';}).join('')+ticks.map(i=>'<text x="'+(i===0?4:i===points.length-1?596:(i+.5)*w)+'" y="159" text-anchor="'+(i===0?'start':i===points.length-1?'end':'middle')+'" font-size="17" fill="#b9c9de">'+points[i][0].slice(5)+'</text>').join('');
 }
 function positionMap(d,r,k){
  const svg=q('map');q('map-title').textContent='Pozicijų žemėlapis · '+labels[k];
  if(!d){svg.innerHTML='';q('map-note').textContent='N/A · dar nėra tikslaus galiojimų ir strike pjūvio.';return;}
  const j=d.expiries.findIndex(e=>e[0]===target()),start=j>=8?Math.min(j-4,d.expiries.length-8):0,ex=d.expiries.slice(Math.max(start,0),Math.max(start,0)+8);
  const xmap=ex.map(e=>new Map(e[8].map(x=>[x[0],x[k+2]]))),strikeSet=[...new Set(ex.flatMap(e=>e[8].map(x=>x[0])))].sort((a,b)=>Math.abs(a-r[1])-Math.abs(b-r[1])).slice(0,13).sort((a,b)=>b-a);
  if(!strikeSet.length){svg.innerHTML='';return;}
  const chosen=d.expiries.find(e=>e[0]===target()),profile=new Map();
  for(const e of chosen?[chosen]:d.expiries)for(const s of e[8]){const v=s[k+2][0];if(v!==null)profile.set(s[0],(profile.get(s[0])||0)+v);}
  const max=Math.max(1,...xmap.flatMap(m=>strikeSet.map(z=>Math.abs(m.get(z)?.[0]??0)))),pm=Math.max(1,...strikeSet.map(z=>Math.abs(profile.get(z)||0))),rowH=23,top=39,x0=235,w=360/ex.length,cx=145;
  const text=(x,y,v,anchor='start',size=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="#dbe4f3">'+v+'</text>';
  svg.setAttribute('viewBox','0 0 600 '+(top+rowH*strikeSet.length+18));
  let out='<defs><pattern id="cs-hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 7 0" stroke="#dbe4f3" stroke-width=".8" opacity=".65"/></pattern></defs>'+text(7,14,'Strike')+text(145,14,'Pozicija','middle')+text(415,14,'Galiojimai →','middle')+'<path d="M145 28V'+(top+rowH*strikeSet.length)+'" stroke="#60738e"/>';
  for(const [i,e] of ex.entries()){let x=x0+(i+.5)*w;out+=text(x,30,e[0].slice(5),'middle',12);if(e[0]===target())out+='<rect x="'+(x0+i*w+1)+'" y="33" width="'+(w-2)+'" height="'+(rowH*strikeSet.length+7)+'" rx="3" stroke="#f5c46b" stroke-width="2" fill="none"/>';}
  const closest=strikeSet.reduce((i,x,j)=>Math.abs(x-r[1])<Math.abs(strikeSet[i]-r[1])?j:i,0);
  for(const [i,s] of strikeSet.entries()){const y=top+i*rowH,px=profile.get(s);out+=text(7,y+16,String(s),'start',15);if(px!==undefined){const ww=75*Math.abs(px)/pm;out+='<rect x="'+(px<0?cx-ww:cx)+'" y="'+(y+5)+'" width="'+Math.max(1,ww)+'" height="13" fill="'+(px<0?'#f68e84':'#52cdb6')+'"><title>'+s+' · '+fmt(px/100)+' mln. USD</title></rect>';}
   for(const [a,exp] of ex.entries()){const val=xmap[a].get(s),v=val?.[0],rad=val?.[1],x=x0+a*w,ok=v!==undefined&&v!==null,fill=ok?(v<0?'#c95456':v>0?'#219e87':'#334155'):'#18283e',alpha=ok?Math.max(.20,Math.abs(v)/max):1,amb=ok&&rad!==null&&Math.abs(v)<=rad;out+='<g class="cs-click" data-cs-expiry="'+exp[0]+'" tabindex="0" role="button" aria-label="'+exp[0]+' strike '+s+' · '+(ok?fmt(v/100):'N/A')+'"><rect x="'+(x+2)+'" y="'+(y+1)+'" width="'+(w-4)+'" height="'+(rowH-2)+'" rx="3" fill="'+fill+'" fill-opacity="'+alpha+'"/>'+(amb?'<rect x="'+(x+2)+'" y="'+(y+1)+'" width="'+(w-4)+'" height="'+(rowH-2)+'" rx="3" fill="url(#cs-hatch)"/>':'')+'<title>'+exp[0]+' · '+s+' · '+(ok?fmt(v/100)+' mln. USD ± '+fmt(rad/100):'N/A')+'</title></g>';}
  }
  const py=top+closest*rowH+rowH/2;out+='<path d="M5 '+py+'H598" stroke="#f5c46b" stroke-width="1.7" stroke-dasharray="4 3"/>';
  svg.innerHTML=out;q('map-note').textContent='SPX '+fmt(r[1])+' · geltona linija ties artimiausiu strike. '+(chosen?'Kairėje '+chosen[0]:'Kairėje visi galiojimai')+' · žalia teigiama, raudona neigiama, dryžiai – intervalas kerta nulį. Galiojimai, ne būsimų kainų scenarijus.';
 }
 function strike(d,r,k){const e=d?.expiries.find(a=>a[0]===target());q('strike-title').textContent='Strike · '+(target()||'pasirink galiojimą');q('strike-list').replaceChildren();if(!e){q('selected').textContent='N/A · nėra šio galiojimo išklotinės.';return;}
  const value=e[k+2];q('selected').textContent=labels[k]+' '+(value[0]===null?'N/A':fmt(value[0]/100)+' mln. USD')+' · '+(value[1]===null?'':'± '+fmt(value[1]/100)+' mln. USD · ')+e[1]+' grupės';const rs=e[8].filter(x=>x[k+2][0]!==null).sort((a,b)=>Math.abs(b[k+2][0])-Math.abs(a[k+2][0])).slice(0,12).sort((a,b)=>a[0]-b[0]),max=Math.max(1,...rs.map(x=>Math.abs(x[k+2][0])));
  for(const s of rs){const row=document.createElement('div'),bar=document.createElement('span'),stick=document.createElement('i'),b=document.createElement('b'),v=s[k+2][0],w=50*Math.abs(v)/max;stick.style.width=w+'%';stick.style.left=(v<0?50-w:50)+'%';stick.style.background=v<0?'#f68e84':'#52cdb6';bar.append(stick);b.textContent=fmt(v/100);row.append(String(s[0]),bar,b);q('strike-list').append(row);}
 }
 function render(){
  const trade=typeof activeDashboardTab!=='undefined'&&activeDashboardTab==='tradefinder';root.classList.toggle('combined-trade',trade);if(trade)return;
  if(!rows.length){q('coverage').textContent=lastError?'SPX duomenys nepasiekiami.':'Įkeliama…';return;}
  for(const o of baseEl.options)o.textContent=o.value;
  const r=rows.find(x=>x[0]===selected());if(!r){q('coverage').textContent='N/A · nėra šios SPX datos';q('total').replaceChildren();for(const k of ['price-chart','expiry-chart','history-chart','map'])q(k).innerHTML='';q('selected').textContent='N/A';q('strike-list').replaceChildren();return;}
  request(r);const d=doc(r),k=metric(),i=rows.indexOf(r),prefix=rows.slice(Math.max(0,i-29),i+1);
  q('coverage').textContent=r[0]+(r[4]==='matched'?' · sujungta aprėptis 2/2 · dalinis pozicijų modelis':r[4]==='single'?' · nepilna aprėptis 1/2':' · nesuderinta kainos bazė · Greeks N/A');q('price-value').textContent=fmt(r[1]);price(prefix,r,d);positionMap(d,r,k);
  cards(q('total'),[['Bendras GEX',m(r[6][0])+' mln. USD',r[6][1]===null?'':('± '+m(r[6][1]))],['Hedge · kitos sesijos scenarijus',m(r[11][0])+' mln. USD','SPX +1 % · IV +1 p. p.']]);
  q('expiry-title').textContent='Būsimi galiojimai · '+labels[k];const ex=d?.expiries||[],points=ex.map(e=>[e[0],e[k+2][0]===null?null:e[k+2][0]/100]),j=points.findIndex(e=>e[0]===target()),start=j>=10?Math.min(j-5,points.length-10):0,shown=points.slice(Math.max(0,start),Math.max(0,start)+10);
  q('expiry-note').textContent='Pozicijos pagal '+r[0]+', ne ateities rinkos duomenys.';bars(q('expiry-chart'),shown,target(),'cs-expiry');q('expiry-range').textContent=shown.length?shown[0][0]+' – '+shown.at(-1)[0]+' · '+shown.length+'/'+points.length+' galiojimų · mln. USD. Bakstelėk datą.':'N/A · šiai dienai tiksli galiojimų išklotinė dar nepaskelbta.';
  strike(d,r,k);bars(q('history-chart'),prefix.map(x=>[x[0],x[k+6][0]===null?null:x[k+6][0]/1e6]),r[0],'cs-day');q('history-meta').textContent='Bendra '+labels[k]+' būsena · '+prefix[0][0]+' – '+r[0]+' · '+prefix.length+' ses. · mln. USD';
 }
 function click(e){const g=e.target.closest?.('[data-cs-expiry],[data-cs-day]');if(!g)return;const d=g.dataset.csExpiry||g.dataset.csDay;if(g.dataset.csExpiry){targetEl.value=d;targetChosen=true;renderTarget(baseEl.value,availableBase(baseEl.value));}else if(Array.from(baseEl.options).some(o=>o.value===d)){baseChosenByUser=true;baseEl.value=d;renderBase();}}
 for(const id of ['expiry-chart','history-chart','map']){q(id).addEventListener('click',click);q(id).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click(e);}});}q('metric').addEventListener('change',render);
 async function refresh(){if(loading)return;loading=true;try{const [d,i]=await Promise.all([fetchJSON('data/spx-combined.json'),fetchJSON('data/spx-combined-index.json')]);if(!validDaily(d)||!validIndex(i))throw Error('schema');rows=d.rows;index=i.entries;lastError=false;}catch(e){lastError=true;}finally{loading=false;render();}}
 root.classList.add('combined-spx');panel.hidden=false;document.getElementById('tab-greeks').textContent='SPX';document.getElementById('tab-tradefinder').textContent='Trade finder · SPY';
 document.addEventListener('spxcombinedview',render);document.getElementById('daily-box').addEventListener('tabview',render);
 refresh();setInterval(()=>{if(!document.hidden)refresh();},300000);
})();