/* Main combined SPX analysis; prior separate dashboards remain regression-only. */
(()=>{
 if(new URLSearchParams(location.search).get('legacy')==='1')return;
 const q=id=>document.getElementById('cs-'+id),panel=document.getElementById('combined-spx-view');
 if(!panel)return;
 const root=document.body,labels=['GEX','DEX','Gamma','Charm','Vanna','Hedge'],keys=['gex','dex','gamma_price_only','charm_time_only','vanna_iv_only','total_joint'];
 const n=Number.isFinite,fmt=x=>n(x)?x.toLocaleString('lt-LT',{maximumFractionDigits:2}):'N/A',m=x=>n(x)?fmt(x/1e6):'N/A',day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&new Date(x).toISOString().slice(0,10)===x,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 let rows=[],index=[],cache=new Map(),pending=new Set(),failed=new Map(),lastError=false,loading=false;
 const anchorGridCache=new Map(),anchorGridPending=new Set(),anchorGridFailed=new Map();
 let rootGridIndex=[],rootGridCache=new Map(),rootGridPending=new Set(),rootGridFailed=new Map();
 let keyIndex=[],keyCache=new Map(),keyPending=new Set(),keyFailed=new Map(),anchorKeyCache=new Map(),anchorKeyPending=new Set(),anchorKeyFailed=new Map();
 const selected=()=>baseEl.value,target=()=>targetEl.value,metric=()=>q('metric').selectedIndex;
 function validDaily(p){return p?.schema_version===1&&p.kind==='public_spx_combined_daily'&&p.unit_usd===1&&eq(p.metrics,keys)&&Array.isArray(p.rows)&&p.rows.length>0&&p.rows.length<5000&&p.rows.every((r,i)=>Array.isArray(r)&&r.length===12&&day(r[0])&&(!i||r[0]>p.rows[i-1][0])&&n(r[1])&&r[1]>0&&typeof r[2]==='string'&&r[2].slice(0,10)===r[0]&&day(r[3])&&r[3]>r[0]&&['matched','single','incompatible'].includes(r[4])&&r[5]===(r[4]==='single'?1:2)&&r.slice(6).every(a=>Array.isArray(a)&&a.length===3&&typeof a[2]==='boolean'&&(a[0]===null&&a[1]===null&&!a[2]||r[4]!=='incompatible'&&n(a[0])&&n(a[1])&&a[1]>=0)));}
 function validIndex(p){return p?.schema_version===1&&p.kind==='public_spx_combined_index'&&Array.isArray(p.entries)&&p.entries.length<5000&&new Set(p.entries.map(e=>e.date)).size===p.entries.length&&p.entries.every(e=>day(e.date)&&['matched','single'].includes(e.coverage)&&e.file==='data/spx-combined/'+e.date+'-'+e.coverage+'.json'&&Number.isSafeInteger(e.bytes)&&e.bytes>0&&e.bytes<900000&&/^[0-9a-f]{64}$/.test(e.sha256));}
 function validDoc(p,r){const v=a=>Array.isArray(a)&&a.length===2&&(a[0]===null&&a[1]===null||Number.isSafeInteger(a[0])&&Number.isSafeInteger(a[1])&&a[1]>=0);return p?.schema_version===1&&p.kind==='public_spx_combined_expiry'&&p.date===r[0]&&p.as_of===r[2]&&p.scenario_target===r[3]&&p.coverage===r[4]&&p.source_count===r[5]&&p.unit_usd===10000&&eq(p.metrics,keys)&&Array.isArray(p.expiries)&&p.expiries.length>0&&p.expiries.every((e,i)=>Array.isArray(e)&&e.length===9&&day(e[0])&&e[0]>r[0]&&(!i||e[0]>p.expiries[i-1][0])&&Number.isSafeInteger(e[1])&&e[1]>0&&e.slice(2,-1).every(v)&&Array.isArray(e[8])&&e[8].length>0&&e[8].every((s,j,a)=>Array.isArray(s)&&s.length===8&&n(s[0])&&s[0]>0&&(!j||s[0]>a[j-1][0])&&Number.isSafeInteger(s[1])&&s[1]>0&&s.slice(2).every(v))&&e[8].reduce((z,s)=>z+s[1],0)===e[1]);}
 async function fetchJSON(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path);return r.json();}
 // Exact-date next-session scenario only: never draw a future observed price.
 const dayCache=new Map(),dayInflight=new Set(),dayFailures=new Map();
 const observedCache=new Map(),observedInflight=new Set(),observedFailures=new Map(),openingCache=new Map(),openingInflight=new Set(),openingFailures=new Map();
 let dayMetric=0,dayPoint=null;
 const dayNames=['Gamma','Charm','Vanna','Expiry'];
 function validDaySurface(p,r){
  const pair=v=>Array.isArray(v)&&v.length===2&&((v[0]===null&&v[1]===null)||(n(v[0])&&n(v[1])&&v[1]>=0));
  const exact=Array.isArray(p?.spots)&&p.spots.length===41&&p.spots.every((s,i)=>n(s)&&s>0&&(!i||s>p.spots[i-1]))&&p.spots[20]===r[1];
  const rebased=p?.schema_version===2&&r[4]==='incompatible';
  const original=p?.schema_version===1&&r[4]==='matched';
  if(!exact||(!rebased&&!original)||p.kind!=='public_spx_day_surface'||p.date!==r[0]||p.session!==r[3]||Date.parse(p.as_of)!==Date.parse(r[2])||p.spot!==r[1]||!eq(p.metrics,dayNames)||p.unit!=='USD millions'||!Number.isInteger(p.modeled_rows)||!Number.isInteger(p.total_rows)||p.modeled_rows<=0||p.total_rows<p.modeled_rows)return false;
  const times=p.times,ms=Array.isArray(times)?times.map(Date.parse):[];
  if(ms.length<8||ms.length>16||ms[0]!==Date.parse(r[2])||!ms.every((t,i)=>n(t)&&(!i||t>ms[i-1]))||!times.slice(1).every(t=>t.slice(0,10)===p.session))return false;
  if(!Array.isArray(p.cells)||p.cells.length!==41||!p.cells.every(row=>Array.isArray(row)&&row.length===ms.length&&row.every(c=>Array.isArray(c)&&c.length===4&&c.every(pair))))return false;
  const base=p.cells[20][0][0];
  if(original)return n(r[6][0])&&n(r[6][1])&&Math.abs(base[0]-r[6][0]/1e6)<.011&&Math.abs(base[1]-r[6][1]/1e6)<.011;
  const b=p.basis,finitePair=v=>pair(v)&&v.every(n),near=(a,z)=>Math.abs(a-z)<=Math.max(.02,Math.abs(z)*2e-10);
  if(p.coverage!=='SPX anchor; both roots repriced; partial inferred inventory'||!b||!eq(Object.keys(b).sort(),['anchor','original_spots','root_gex_usd','root_dex_usd','gex_usd','dex_usd'].sort())||b.anchor!=='SPX'||!Array.isArray(b.original_spots)||b.original_spots.length!==2||b.original_spots[0]!==r[1]||!n(b.original_spots[1])||b.original_spots[1]<=0||b.original_spots[1]===r[1]||Math.abs(r[1]-b.original_spots[1])/r[1]*100>.1)return false;
  for(const key of ['gex','dex']){const roots=b['root_'+key+'_usd'],total=b[key+'_usd'];if(!Array.isArray(roots)||roots.length!==2||!roots.every(finitePair)||!finitePair(total)||!total.every((v,i)=>near(roots[0][i]+roots[1][i],v)))return false;}
  return finitePair(base)&&base.every((v,i)=>Math.abs(v-b.gex_usd[i]/1e6)<.011);
 }
 function fetchDay(r){
  const key=r[0];if(!['matched','incompatible'].includes(r[4])||dayCache.has(key)||dayInflight.has(key)||Date.now()-(dayFailures.get(key)||0)<300000)return;
  dayInflight.add(key);fetchJSON('data/spx-day-surface/'+key+'.json').then(p=>{if(!validDaySurface(p,r))throw Error('surface');dayCache.set(key,p);}).catch(()=>dayFailures.set(key,Date.now())).finally(()=>{dayInflight.delete(key);if(selected()===key){renderDay(r);requestAnchorKeys(r);}});
 }
 function validObservedPath(o,p){
  if(Date.now()<Date.parse(p.times.at(-1))||!o||!eq(Object.keys(o).sort(),['schema_version','kind','session','unit','interval_minutes','source_basis','bins'].sort())||o.schema_version!==1||o.kind!=='public_spx_observed_path'||o.session!==p.session||o.unit!=='SPX index points'||o.interval_minutes!==30||o.source_basis!=='archived SPX underlying-price observations; last eligible in interval'||!Array.isArray(o.bins)||o.bins.length!==p.times.length-2)return false;
  return o.bins.every((b,i)=>Array.isArray(b)&&b.length===2&&b[0]===p.times[i+2]&&(b[1]===null||n(b[1])&&b[1]>0&&Math.abs(b[1]*100-Math.round(b[1]*100))<1e-6))&&o.bins.some(b=>b[1]!==null);
 }
 function validOpening(o,p){
  return Date.now()>=Date.parse(p.times.at(-1))&&!!o&&eq(Object.keys(o).sort(),['schema_version','kind','session','unit','source_basis','opening'].sort())&&o.schema_version===1&&o.kind==='public_spx_opening_minute'&&o.session===p.session&&o.unit==='SPX index points'&&o.source_basis==='first eligible observation in opening minute'&&Array.isArray(o.opening)&&o.opening.length===2&&o.opening[0]===p.times[1]&&(o.opening[1]===null||n(o.opening[1])&&o.opening[1]>0&&Math.abs(o.opening[1]*100-Math.round(o.opening[1]*100))<1e-6);
 }
 function fetchOpening(p,r){
  const key=p.session;if(Date.now()<Date.parse(p.times.at(-1))||openingCache.has(key)||openingInflight.has(key)||Date.now()-(openingFailures.get(key)||0)<300000)return;
  openingInflight.add(key);fetchJSON('data/spx-opening/'+key+'.json').then(o=>{if(!validOpening(o,p))throw Error('opening');openingCache.set(key,o);}).catch(()=>openingFailures.set(key,Date.now())).finally(()=>{openingInflight.delete(key);if(selected()===r[0])renderDay(r);});
 }
 function fetchObservedPath(p,r){
  const key=p.session;if(Date.now()<Date.parse(p.times.at(-1))||observedCache.has(key)||observedInflight.has(key)||Date.now()-(observedFailures.get(key)||0)<300000)return;
  observedInflight.add(key);fetchJSON('data/spx-realized-path/'+key+'.json').then(o=>{if(!validObservedPath(o,p))throw Error('observed path');observedCache.set(key,o);}).catch(()=>observedFailures.set(key,Date.now())).finally(()=>{observedInflight.delete(key);if(selected()===r[0])renderDay(r);});
 }
 function observedLine(o,p,interval,left,w,Y,opening=null){
  let d='',pen=false,valid=0,marks='';
  const points=opening&&opening.opening[1]!==null?[opening.opening,...o.bins]:o.bins,offset=points.length===o.bins.length?2:1;
  for(let i=0;i<points.length;i++){
   const v=points[i][1],j=i+offset;if(v===null){pen=false;continue;}
   const x=left+(interval?j-1:j-.5)*w,y=Y(v);d+=(pen?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)+' ';pen=true;valid++;
   marks+='<circle class="cs-observed-mark" cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="1.7" fill="#ffffff"><title>'+p.times[j].slice(11,16)+(j===1?' (pirma minutė)':'')+' • SPX '+fmt(v)+'</title></circle>';
  }
  return '<g id="cs-observed-price" data-points="'+valid+'" role="img" aria-label="SPX stebėta kaina, 30 min." pointer-events="none"><path d="'+d.trim()+'" fill="none" stroke="#101827" stroke-width="4.3" stroke-linejoin="round" stroke-linecap="round"/><path id="cs-observed-line" d="'+d.trim()+'" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>'+marks+'</g>';
 }
 const dayGradientCache=new Map();
 function dayRGB(value,scale,k){
  if(value===null)return [35,48,71];
  const base=[19,29,44],dest=value<0?[195,50,62]:[18,180,132];
  const strength=Math.sqrt(Math.min(1,Math.abs(value)/scale));return base.map((x,i)=>Math.round(x+(dest[i]-x)*strength));
 }
 function dayColor(value,scale,k){return 'rgb('+dayRGB(value,scale,k).join(',')+')';}
 // Visual interpolation only: model values and tooltip hitboxes remain the
 // original exact grid. Missing neighbours are never used as numeric zeros.
 function dayGradient(p,k,first,scale){
  const key=p.date+'|'+k,existing=dayGradientCache.get(key);if(existing)return existing;
  try{
   const width=510,height=520,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');if(!ctx)return '';const image=ctx.createImageData(width,height),a=image.data;
   const rows=p.spots.length,cols=p.times.length-first,grid=p.cells.map(row=>row.slice(first).map(c=>c[k][0]));
   const clamp=(v,max)=>Math.max(0,Math.min(max,v));
   for(let y=0;y<height;y++){
    const py=clamp(rows-.5-(y+.5)*rows/height,rows-1),y0=Math.floor(py),y1=Math.min(rows-1,y0+1),dy=py-y0;
    for(let x=0;x<width;x++){
     const px=clamp((x+.5)*cols/width-.5,cols-1),x0=k===3?Math.round(px):Math.floor(px),x1=k===3?x0:Math.min(cols-1,x0+1),dx=k===3?0:px-x0;
     const v00=grid[y0][x0],v01=grid[y0][x1],v10=grid[y1][x0],v11=grid[y1][x1];
     const v=[v00,v01,v10,v11].every(n)?(1-dy)*((1-dx)*v00+dx*v01)+dy*((1-dx)*v10+dx*v11):grid[Math.round(py)][Math.round(px)];
     const rgb=dayRGB(v,scale,k),i=4*(y*width+x);a[i]=rgb[0];a[i+1]=rgb[1];a[i+2]=rgb[2];a[i+3]=255;
    }
   }
   ctx.putImageData(image,0,0);const url=canvas.toDataURL();dayGradientCache.set(key,url);if(dayGradientCache.size>12)dayGradientCache.delete(dayGradientCache.keys().next().value);return url;
  }catch{return '';}
 }
 function dayPriceRange(p,observed,opening){
  const modelLo=p.spots[0]-(p.spots[1]-p.spots[0])/2,modelHi=p.spots.at(-1)+(p.spots.at(-1)-p.spots.at(-2))/2;
  const prices=observed?[...(opening?[opening.opening[1]]:[]),...observed.bins.map(b=>b[1])].filter(v=>n(v)&&v>0):[];
  // A completed session with at least two actual observations gets a tight
  // historical viewport; future/sparse paths retain the model's full range.
  let lo=modelLo,hi=modelHi,dynamic=prices.length>=2;
  if(dynamic){const a=Math.min(...prices),z=Math.max(...prices),mid=(a+z)/2,half=Math.max((z-a)*.65,p.spot*.003);lo=Math.max(.01,mid-half);hi=mid+half;}
  else if(prices.length){const pad=(modelHi-modelLo)*.025;lo=Math.min(lo,...prices.map(v=>v<lo?v-pad:v));hi=Math.max(hi,...prices.map(v=>v>hi?v+pad:v));}
  const ticks=dynamic?Array.from({length:9},(_,i)=>lo+(hi-lo)*i/8):[0,5,10,15,20,25,30,35,40].map(i=>p.spots[i]);
  return {lo,hi,modelLo,modelHi,dynamic,ticks};
 }
 function renderDay(r){
  const box=q('day-box'),svg=q('day-chart');if(!box)return;
  const p=dayCache.get(r[0]);fetchDay(r);
  if(!p||!validDaySurface(p,r)){q('day-title').textContent='Dienos vaizdas';q('day-readout').textContent=dayInflight.has(r[0])?'Įkeliama…':'N/A';svg.innerHTML='';svg.setAttribute('hidden','');q('day-controls').hidden=true;q('day-legend').textContent='';q('day-overnight').textContent='';q('day-overnight').hidden=true;return;}
  svg.removeAttribute('hidden');q('day-controls').hidden=false;if(p.schema_version===2)q('coverage').textContent=r[0]+' · SPX dienos modelis';
  fetchObservedPath(p,r);const o=observedCache.get(p.session),observed=validObservedPath(o,p)?o:null;if(observed)fetchOpening(p,r);const op=openingCache.get(p.session),opening=validOpening(op,p)?op:null;
  q('day-title').textContent=(target()===p.session?'Dienos vaizdas':'Kita sesija')+' · '+p.session+' · modelis';
  q('day-controls').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===dayMetric)));
  const idx=dayMetric,interval=idx===1,first=interval?2:1,cols=p.times.length-first,rowsN=p.spots.length,scale=Math.max(1,...p.cells.flatMap(row=>row.slice(first).map(c=>Math.abs(c[idx][0]??0))));
  const clock=j=>p.times[j].slice(11,16),timeLabel=j=>interval?clock(j-1)+'–'+clock(j):clock(j);
  const left=9,right=519,plotTop=22,plotHeight=520,w=510/cols,gradient=dayGradient(p,idx,first,scale);
  const {lo,hi,modelLo,modelHi,dynamic,ticks}=dayPriceRange(p,observed,opening);
  svg.setAttribute('data-range-mode',dynamic?'observed':'model');svg.setAttribute('data-price-low',String(lo));svg.setAttribute('data-price-high',String(hi));
  const Y=v=>plotTop+(hi-v)*plotHeight/(hi-lo),top=Y(modelHi),modelHeight=Y(modelLo)-top,h=modelHeight/rowsN;
  const label=(x,y,t,anchor='start',size=13)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+anchor+'" fill="#dbe4f3">'+t+'</text>';
  let out='<defs><pattern id="day-uncertain" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#e0e7f2" stroke-width=".7" opacity=".09"/></pattern><clipPath id="cs-day-clip"><rect x="'+left+'" y="'+plotTop+'" width="510" height="'+plotHeight+'"/></clipPath></defs><g clip-path="url(#cs-day-clip)">';
  if(gradient)out+='<image id="cs-day-gradient" x="'+left+'" y="'+top+'" width="510" height="'+modelHeight+'" href="'+gradient+'" preserveAspectRatio="none" pointer-events="none"/>';
  for(let i=0;i<rowsN;i++)for(let j=first;j<p.times.length;j++){ 
   const pair=p.cells[i][j][idx],y=top+(rowsN-i-1)*h,x=left+(j-first)*w;
   const val=pair[0],radius=pair[1],amb=val!==null&&radius>0&&Math.abs(val)<=radius;
   out+='<g data-surface-row="'+i+'" data-surface-column="'+j+'" class="cs-click"><rect x="'+x+'" y="'+y+'" width="'+(w+.15)+'" height="'+(h+.15)+'" fill="'+(gradient?'transparent':dayColor(val,scale,idx))+'"/>'+(amb?'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#day-uncertain)"/>':'')+'<title>'+timeLabel(j)+' • '+fmt(p.spots[i])+' • '+fmt(val)+' ± '+fmt(radius)+' mln. USD</title></g>';
  }
  out+='</g>';
  for(const v of ticks){const y=Y(v);out+=label(right+6,y+4,fmt(v),'start',14)+'<path d="M'+left+' '+y+'H'+right+'" stroke="#b6c1d5" opacity=".19"/>';}
  if(interval){for(const j of [1,3,7,11,p.times.length-1].filter((j,i,a)=>j<p.times.length&&a.indexOf(j)===i)){const x=left+(j-1)*w;out+=label(x,plotTop+plotHeight+19,clock(j),j===1?'start':j===p.times.length-1?'end':'middle',14);}}else{for(const j of [1,3,7,11,p.times.length-1].filter((j,i,a)=>j<p.times.length&&a.indexOf(j)===i)){const x=left+(j-.5)*w;out+=label(x,plotTop+plotHeight+19,clock(j),'middle',14);}}
  const y=top+(rowsN-20-.5)*h;
  if(p.spot>=lo&&p.spot<=hi)out+='<path d="M'+left+' '+y+'H'+right+'" stroke="#f6ce76" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>';
  out+=label(right,plotTop+plotHeight+37,'NY','end',12);
  if(observed){
   if(!dynamic&&lo<modelLo)out+=label(right+6,Y(lo)+3,fmt(lo),'start',12);
   if(!dynamic&&hi>modelHi)out+=label(right+6,Y(hi)+9,fmt(hi),'start',12);
   out+='<g clip-path="url(#cs-day-clip)">'+observedLine(observed,p,interval,left,w,Y,opening)+'</g>';
  }
  svg.innerHTML=out;
  const expiryJ=idx===3?p.times.findIndex((_,j)=>j>=first&&p.cells.some(row=>row[j][idx][0]!==null&&(row[j][idx][0]!==0||row[j][idx][1]!==0))):-1;const saved=dayPoint?.date===p.date?dayPoint:{date:p.date,i:20,j:expiryJ>=first?expiryJ:first};const visible=p.spots.map((v,i)=>[v,i]).filter(([v])=>v>=lo&&v<=hi);const nearest=visible.length?visible.reduce((a,b)=>Math.abs(a[0]-p.spots[saved.i])<=Math.abs(b[0]-p.spots[saved.i])?a:b)[1]:null;
  const point={...saved,i:nearest,j:Math.max(first,saved.j)};const v=nearest===null?[null,null]:p.cells[point.i][point.j][idx];
  const overnight=q('day-overnight');overnight.hidden=!interval||nearest===null;overnight.textContent=interval&&nearest!==null?'Iki atidarymo · '+fmt(p.cells[point.i][1][idx][0])+' ± '+fmt(p.cells[point.i][1][idx][1])+' mln. USD':'';
  q('day-readout').textContent=timeLabel(point.j)+' · SPX '+fmt(nearest===null?null:p.spots[point.i])+' · '+fmt(v[0])+' ± '+fmt(v[1])+' mln. USD';
  q('day-legend').textContent=(idx===0?'− Gamma · + Gamma':idx===3?'Galiojimo pabaiga · Pardavimas / Pirkimas':idx===2?'IV +1 pp · Pardavimas / Pirkimas':'Pardavimas · Pirkimas')+(observed?' · SPX kaina (30 min.'+(opening&&n(opening.opening[1])?' + atidarymas':'')+')':'');
 }
 q('day-controls')?.addEventListener('click',e=>{const b=e.target.closest('button[data-day-metric]');if(!b)return;const value=Number(b.dataset.dayMetric);if(![0,1,2].includes(value))return;dayMetric=value;render();});
 q('day-chart')?.addEventListener('click',e=>{const t=e.target.closest('[data-surface-row]');if(!t)return;dayPoint={date:selected(),i:Number(t.dataset.surfaceRow),j:Number(t.dataset.surfaceColumn)};render();});
 function request(r){
  const e=index.find(x=>x.date===r[0]&&x.coverage===r[4]);if(!e||cache.has(e.sha256)||pending.has(e.sha256)||Date.now()-(failed.get(e.sha256)||0)<300000)return;
  pending.add(e.sha256);fetch(e.file,{cache:'no-cache'}).then(x=>{if(!x.ok)throw Error('fetch');return x.text();}).then(async raw=>{if(raw.length!==e.bytes)throw Error('bytes');const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==e.sha256)throw Error('digest');const d=JSON.parse(raw);if(!validDoc(d,r))throw Error('schema');cache.set(e.sha256,d);if(selected()===r[0])render();}).catch(()=>{failed.set(e.sha256,Date.now());}).finally(()=>pending.delete(e.sha256));
 }
 function doc(r){const e=index.find(x=>x.date===r[0]&&x.coverage===r[4]);return e&&cache.get(e.sha256);}
 function validRootGridIndex(p){
  const entries=p?.entries;if(p?.schema_version!==1||p.kind!=='public_expiry_strike_index'||!Array.isArray(entries)||entries.length>=5000)return false;
  const roots=entries.filter(e=>keyGenerations[e.series]);return new Set(roots.map(e=>e.series+'|'+e.date)).size===roots.length&&roots.every(e=>eq(Object.keys(e).sort(),['series','date','file','bytes','sha256'].sort())&&day(e.date)&&e.file==='data/expiry-strikes/'+e.series+'/'+e.date.slice(0,4)+'/'+e.date+'.json'&&Number.isSafeInteger(e.bytes)&&e.bytes>0&&e.bytes<900000&&/^[a-f0-9]{64}$/.test(e.sha256));
 }
 function validRootGrid(p,e,r){
  if(!p||!eq(Object.keys(p).sort(),['schema_version','kind','series','generation_start','date','scenario_target','unit_usd','metrics','expiries'].sort())||p.kind!=='public_expiry_strike_levels'||p.series!==e.series||p.generation_start!==keyGenerations[e.series]||p.date!==e.date||p.date!==r[0]||p.scenario_target!==r[3])return false;
  const fake={...p,kind:'public_spx_combined_expiry',as_of:r[2],coverage:'single',source_count:1},row=[...r];row[4]='single';row[5]=1;return validDoc(fake,row);
 }
 function rootGridEntry(r,series){return rootGridIndex.find(e=>e.series===series&&e.date===r[0]);}
 function requestRootGrid(r){
  const name=r[0]<'2025-01-02'?'SPX24':'SPX';
  for(const series of r[4]==='matched'?[name,'SPXW']:[name]){
   const e=rootGridEntry(r,series);if(!e||rootGridCache.has(e.sha256)||rootGridPending.has(e.sha256)||Date.now()-(rootGridFailed.get(e.sha256)||0)<300000)continue;
   rootGridPending.add(e.sha256);fetch(e.file,{cache:'no-cache'}).then(x=>{if(!x.ok)throw Error('fetch');return x.text();}).then(async raw=>{
    if(new TextEncoder().encode(raw).length!==e.bytes)throw Error('bytes');
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==e.sha256)throw Error('digest');
    const p=JSON.parse(raw);if(!validRootGrid(p,e,r))throw Error('schema');rootGridCache.set(e.sha256,p);
   }).catch(()=>rootGridFailed.set(e.sha256,Date.now())).finally(()=>{rootGridPending.delete(e.sha256);if(selected()===r[0])render();});
  }
 }
 function rootGridDoc(r){
  const lookup=series=>{const e=rootGridEntry(r,series);return e&&rootGridCache.get(e.sha256);};
  const standard=lookup(r[0]<'2025-01-02'?'SPX24':'SPX'),weekly=r[4]==='matched'?lookup('SPXW'):null;
  if(!standard)return null;
  if(!weekly)return {...standard,coverage:'single',source_count:1,fallback:true};
  const add=rs=>{let v=rs.filter(n);return v.length?v.reduce((a,b)=>a+b,0):null;};
  const group=rs=>{const by=new Map();for(const x of rs){if(!by.has(x[0]))by.set(x[0],[]);by.get(x[0]).push(x);}return by;};
  const merge=rs=>[rs[0][0],rs.reduce((x,r)=>x+r[1],0),...keys.map((_,i)=>[add(rs.map(x=>x[i+2][0])),add(rs.map(x=>x[i+2][1]))])];
  const expiries=[...group([...standard.expiries,...weekly.expiries])].sort((a,b)=>a[0].localeCompare(b[0])).map(([_,rs])=>[...merge(rs),[...group(rs.flatMap(x=>x[8]))].sort((a,b)=>a[0]-b[0]).map(([_,xs])=>merge(xs))]);
  return {...standard,expiries,coverage:'matched',source_count:2,fallback:true};
 }
 function cards(el,items){el.replaceChildren(...items.map(([name,value,sub])=>{const box=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=value;s.textContent=sub||'';box.append(name,b,s);return box;}));}
 function levels(d,k){const by=new Map();for(const e of d?.expiries||[])for(const s of e[8]){const v=s[k+2][0];if(v!==null)by.set(s[0],(by.get(s[0])||0)+v/100);}return [...by.entries()];}
 const keyGenerations={SPX24:'2024-02-02',SPX:'2025-01-02',SPXW:'2026-03-19'};
 const week=d=>d.slice(0,7)+'-w'+(Math.floor((Number(d.slice(-2))-1)/7)+1);
 function validKeyIndex(p){
  const entries=p?.entries;if(p?.schema_version!==1||p.kind!=='public_daily_level_index'||!Array.isArray(entries)||!entries.length||entries.length>=1000||new Set(entries.map(e=>e.file)).size!==entries.length)return false;
  const roots=entries.filter(e=>keyGenerations[e.series]);return roots.length>0&&roots.every(e=>eq(Object.keys(e).sort(),['series','period','file','dates','sha256','bytes'].sort())&&/^\d{4}-\d{2}-w[1-5]$/.test(e.period)&&e.file==='data/model-levels/'+e.series+'-'+e.period+'.json'&&Number.isSafeInteger(e.bytes)&&e.bytes>0&&e.bytes<900000&&/^[a-f0-9]{64}$/.test(e.sha256)&&Array.isArray(e.dates)&&e.dates.length>0&&e.dates.length<=7&&e.dates.every((d,i)=>day(d)&&week(d)===e.period&&(!i||d>e.dates[i-1])));
 }
 function validKeyPartition(p,e){
  const pair=v=>Array.isArray(v)&&v.length===2&&(v[0]===null&&v[1]===null||Number.isSafeInteger(v[0])&&Number.isSafeInteger(v[1])&&v[1]>=0);
  const group=(a,strike)=>Array.isArray(a)&&a.length>0&&a.every((r,i)=>Array.isArray(r)&&r.length===8&&(strike?n(r[0])&&r[0]>0:day(r[0]))&&(!i||r[0]>a[i-1][0])&&Number.isSafeInteger(r[1])&&r[1]>0&&r.slice(2).every(pair));
  return p?.schema_version===1&&p.kind==='public_daily_strike_expiry_groups'&&p.series===e.series&&p.generation_start===keyGenerations[e.series]&&p.period===e.period&&p.unit_usd===10000&&eq(p.metrics,keys)&&Array.isArray(p.rows)&&p.rows.length===e.dates.length&&p.rows.every((r,i)=>Array.isArray(r)&&r.length===4&&r[0]===e.dates[i]&&day(r[1])&&r[1]>r[0]&&group(r[2],true)&&group(r[3],false)&&r[2].reduce((n,r)=>n+r[1],0)===r[3].reduce((n,r)=>n+r[1],0));
 }
 function keyEntry(r,series){return keyIndex.find(e=>e.series===series&&e.dates.includes(r[0]));}
 function requestKeys(r){
  const series=r[0]<'2025-01-02'?'SPX24':'SPX';
  for(const name of r[4]==='matched'?[series,'SPXW']:[series]){
   const e=keyEntry(r,name);if(!e||keyCache.has(e.sha256)||keyPending.has(e.sha256)||Date.now()-(keyFailed.get(e.sha256)||0)<300000)continue;
   keyPending.add(e.sha256);fetch(e.file,{cache:'no-cache'}).then(x=>{if(!x.ok)throw Error('fetch');return x.text();}).then(async raw=>{
    if(new TextEncoder().encode(raw).length!==e.bytes)throw Error('bytes');
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==e.sha256)throw Error('digest');
    const p=JSON.parse(raw);if(!validKeyPartition(p,e))throw Error('partition');keyCache.set(e.sha256,p);
   }).catch(()=>keyFailed.set(e.sha256,Date.now())).finally(()=>{keyPending.delete(e.sha256);if(selected()===r[0])render();});
  }
 }
 function rootKeyRow(r,name){const e=keyEntry(r,name);return e&&keyCache.get(e.sha256)?.rows.find(x=>x[0]===r[0]&&x[1]===r[3]);}
 function mergeKeyRows(rs){
  const by=new Map();for(const row of rs)for(const z of row[2]){const val=z[2][0];if(val!==null)by.set(z[0],(by.get(z[0])||0)+val/100);}
  return [...by.entries()];
 }
 function validAnchorKeys(p,r,s){
  if(!s||s.schema_version!==2||!validDaySurface(s,r)||p?.schema_version!==1||p.kind!=='public_spx_anchor_key_levels'||p.date!==r[0]||p.session!==r[3]||p.as_of!==r[2]||p.spot!==r[1]||p.unit_usd!==1||p.root_count!==2||!Array.isArray(p.rows)||!p.rows.length||p.rows.length>10000||!p.rows.every((x,i)=>Array.isArray(x)&&x.length===3&&x.every(n)&&x[0]>0&&x[2]>=0&&(!i||x[0]>p.rows[i-1][0])))return false;
  return [1,2].every((k,i)=>{const total=p.rows.reduce((v,r)=>v+r[k],0),want=s.basis.gex_usd[i];return Math.abs(total-want)<=Math.max(.02,Math.abs(want)*2e-10);});
 }
 function requestAnchorKeys(r){
  const s=dayCache.get(r[0]);if(!s||s.schema_version!==2||!validDaySurface(s,r)||anchorKeyCache.has(r[0])||anchorKeyPending.has(r[0])||Date.now()-(anchorKeyFailed.get(r[0])||0)<300000)return;
  anchorKeyPending.add(r[0]);fetchJSON('data/spx-anchor-key-levels/'+r[0]+'.json').then(p=>{if(!validAnchorKeys(p,r,s))throw Error('anchor levels');anchorKeyCache.set(r[0],p);}).catch(()=>anchorKeyFailed.set(r[0],Date.now())).finally(()=>{anchorKeyPending.delete(r[0]);if(selected()===r[0])render();});
 }
 function validAnchorGrid(p,r,s,k){
  const pair=x=>Array.isArray(x)&&x.length===2&&x.every(n)&&x[1]>=0,near=(x,y)=>Math.abs(x-y)<=Math.max(.02,Math.abs(y)*2e-10);
  if(!validAnchorKeys(k,r,s)||!p||!eq(Object.keys(p).sort(),['schema_version','kind','date','session','as_of','spot','root_count','unit_usd','metrics','modeled_rows','expiries'].sort())||p.schema_version!==1||p.kind!=='public_spx_anchor_expiry_levels'||p.date!==r[0]||p.session!==r[3]||p.as_of!==r[2]||p.spot!==r[1]||p.root_count!==2||p.unit_usd!==1||!eq(p.metrics,['gex','dex'])||p.modeled_rows!==s.modeled_rows||!Array.isArray(p.expiries)||!p.expiries.length||p.expiries.length>500)return false;
  const by=new Map();let total=0,gex=[0,0],dex=[0,0];
  for(const [i,e] of p.expiries.entries()){
   if(!Array.isArray(e)||e.length!==5||!day(e[0])||e[0]<=r[0]||(i&&e[0]<=p.expiries[i-1][0])||!Number.isSafeInteger(e[1])||e[1]<=0||!pair(e[2])||!pair(e[3])||!Array.isArray(e[4])||!e[4].length)return false;
   let count=0,g=[0,0],d=[0,0];
   for(const [j,z] of e[4].entries()){
    if(!Array.isArray(z)||z.length!==4||!n(z[0])||z[0]<=0||(j&&z[0]<=e[4][j-1][0])||!Number.isSafeInteger(z[1])||z[1]<=0||!pair(z[2])||!pair(z[3]))return false;
    count+=z[1];const prev=by.get(z[0])||[0,0];by.set(z[0],prev.map((v,k)=>v+z[2][k]));for(let l=0;l<2;l++){g[l]+=z[2][l];d[l]+=z[3][l];}
   }
   if(count!==e[1]||!g.every((v,i)=>near(v,e[2][i]))||!d.every((v,i)=>near(v,e[3][i])))return false;
   total+=count;for(let l=0;l<2;l++){gex[l]+=g[l];dex[l]+=d[l];}
  }
  return total===p.modeled_rows&&gex.every((v,i)=>near(v,s.basis.gex_usd[i]))&&dex.every((v,i)=>near(v,s.basis.dex_usd[i]))&&by.size===k.rows.length&&k.rows.every(r=>by.has(r[0])&&near(by.get(r[0])[0],r[1])&&near(by.get(r[0])[1],r[2]));
 }
 function requestAnchorGrid(r){
  const s=dayCache.get(r[0]),k=anchorKeyCache.get(r[0]);if(!validAnchorKeys(k,r,s)||anchorGridCache.has(r[0])||anchorGridPending.has(r[0])||Date.now()-(anchorGridFailed.get(r[0])||0)<300000)return;
  anchorGridPending.add(r[0]);fetchJSON('data/spx-anchor-expiry-levels/'+r[0]+'.json').then(p=>{if(!validAnchorGrid(p,r,s,k))throw Error('anchor expiry grid');anchorGridCache.set(r[0],p);}).catch(()=>anchorGridFailed.set(r[0],Date.now())).finally(()=>{anchorGridPending.delete(r[0]);if(selected()===r[0])render();});
 }
 function anchorGexPair(r){
  // The aggregate card is independent of the selected map metric. Only the
  // already verified exact-date common-SPX grid may replace an incompatible
  // daily GEX display; leave the original historical daily row untouched.
  if(r[4]!=='incompatible')return null;
  const s=dayCache.get(r[0]),k=anchorKeyCache.get(r[0]),p=anchorGridCache.get(r[0]);
  return validAnchorGrid(p,r,s,k)?s.basis.gex_usd.slice():null;
 }
 function anchorGridDoc(r,metric){
  const s=dayCache.get(r[0]),k=anchorKeyCache.get(r[0]),p=anchorGridCache.get(r[0]);if(metric>1||!validAnchorGrid(p,r,s,k))return null;
  const pair=v=>v.map(x=>x/10000),missing=()=>[[null,null],[null,null],[null,null],[null,null]];
  return {coverage:'anchor',source_count:2,expiries:p.expiries.map(e=>[e[0],e[1],pair(e[2]),pair(e[3]),...missing(),e[4].map(z=>[z[0],z[1],pair(z[2]),pair(z[3]),...missing()])])};
 }
 function keyLevels(r,d){
  if(d)return {basis:r[4]==='matched'?'combined':'standard',points:levels(d,0)};
  const anchor=anchorKeyCache.get(r[0]),surface=dayCache.get(r[0]);
  if(validAnchorKeys(anchor,r,surface))return {basis:'anchor',points:anchor.rows.map(x=>[x[0],x[1]/1e6])};
  const name=r[0]<'2025-01-02'?'SPX24':'SPX',standard=rootKeyRow(r,name),weekly=r[4]==='matched'?rootKeyRow(r,'SPXW'):null;
  if(!standard)return {basis:'missing',points:[]};
  // Merge only the exact, already compatible two-root day. If the root
  // spots differ, use the standard root alone until actual anchor repricing.
  return {basis:weekly?'combined':'standard',points:mergeKeyRows(weekly?[standard,weekly]:[standard])};
 }
 function price(prefix,r,d){
  const svg=q('price-chart'),vals=prefix.map(x=>x[1]),p=r[1],result=keyLevels(r,d),near=result.points.filter(x=>Math.abs(x[0]-p)<=p*.03).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
  const lo=Math.min(...vals,...near.map(x=>x[0]))-Math.max(1,p*.002),hi=Math.max(...vals,...near.map(x=>x[0]))+Math.max(1,p*.002),X=i=>18+i*530/Math.max(1,vals.length-1),Y=v=>190-(v-lo)*170/(hi-lo);
  svg.innerHTML='<path d="'+vals.map((v,i)=>(i?'L':'M')+X(i).toFixed(2)+' '+Y(v).toFixed(2)).join(' ')+'" stroke="#8ab6ff" stroke-width="2.6" fill="none"/>'+near.map(([k,g])=>'<path data-gex-level="'+k+'" d="M20 '+Y(k)+'H560" stroke="'+(g<0?'#ffa299':'#72dec8')+'" stroke-dasharray="4 4"/><text x="575" y="'+Y(k)+'" fill="#dbe4f3" font-size="17" text-anchor="end">'+k+'</text>').join('')+'<circle cx="'+X(vals.length-1)+'" cy="'+Y(p)+'" r="4" fill="#f5c46b"/><text x="18" y="215" fill="#b9c9de" font-size="17">'+prefix[0][0].slice(5)+'</text><text x="578" y="215" text-anchor="end" fill="#b9c9de" font-size="17">'+r[0].slice(5)+'</text>';
  svg.dataset.levelDate=r[0];svg.dataset.levelBasis=result.basis;
  q('levels').textContent=near.length?(result.basis==='standard'?'SPX GEX lygiai (1 šaltinis): ':'Svarbiausi artimi GEX lygiai: ')+near.map(([k,g])=>k+' ('+(g<0?'−':'+')+fmt(Math.abs(g))+' mln.)').join(' · '):'GEX lygiai N/A · nėra atskiro tikslaus pjūvio.';
 }
 function bars(svg,points,sel,type){
  if(!points.length){svg.innerHTML='';return;}
  const w=600/points.length,max=Math.max(1,...points.map(x=>Math.abs(x[1]??0)));
  const ticks=points.length<=12?points.map((_,i)=>i):[...new Set([0,Math.floor((points.length-1)/4),Math.floor((points.length-1)/2),Math.floor(3*(points.length-1)/4),points.length-1])];
  svg.innerHTML='<path d="M0 70H600" stroke="#587090"/>'+points.map(([d,v],i)=>{const x=i*w,h=v===null?0:Math.abs(v)*65/max,fill=v<0?'#f68e84':'#52cdb6';return '<g class="cs-click" data-'+type+'="'+d+'" tabindex="0" role="button" aria-label="'+d+' · '+fmt(v)+' mln. USD"><rect x="'+x+'" y="0" width="'+w+'" height="140" fill="transparent"/>'+(v===null?'<path d="M'+(x+w*.25)+' 70h'+w*.5+'" stroke="#718096" stroke-dasharray="2 2"/>':'<rect x="'+(x+w*.12)+'" y="'+(v<0?70:70-h)+'" width="'+w*.76+'" height="'+Math.max(h,v===0?1:0)+'" fill="'+fill+'"'+(d===sel?' stroke="#f5c46b" stroke-width="2"':'')+'/>')+'<title>'+d+' · '+fmt(v)+'</title></g>';}).join('')+ticks.map(i=>'<text x="'+(i===0?4:i===points.length-1?596:(i+.5)*w)+'" y="159" text-anchor="'+(i===0?'start':i===points.length-1?'end':'middle')+'" font-size="17" fill="#b9c9de">'+points[i][0].slice(5)+'</text>').join('');
 }
 function positionMap(d,r,k){
  const svg=q('map');q('map-title').textContent='Pozicijų žemėlapis · '+labels[k];
  if(!d){svg.innerHTML='';delete svg.dataset.mapDate;delete svg.dataset.mapBasis;svg.setAttribute('hidden','');q('map-note').hidden=false;q('map-note').textContent='N/A · dar nėra tikslaus galiojimų ir strike pjūvio.';return;}
  svg.removeAttribute('hidden');svg.dataset.mapDate=r[0];svg.dataset.mapBasis=d.coverage==='anchor'?'anchor':d.coverage==='matched'?'combined':'standard';
  const j=d.expiries.findIndex(e=>e[0]===target()),start=j>=8?Math.min(j-4,d.expiries.length-8):0,ex=d.expiries.slice(Math.max(start,0),Math.max(start,0)+8);
  const xmap=ex.map(e=>new Map(e[8].map(x=>[x[0],x[k+2]]))),strikeSet=[...new Set(ex.flatMap(e=>e[8].map(x=>x[0])))].sort((a,b)=>Math.abs(a-r[1])-Math.abs(b-r[1])).slice(0,61).sort((a,b)=>b-a);
  if(!strikeSet.length){svg.innerHTML='';return;}
  const chosen=d.expiries.find(e=>e[0]===target()),profile=new Map();
  if(chosen)for(const s of chosen[8]){const v=s[k+2][0];if(v!==null)profile.set(s[0],(profile.get(s[0])||0)+v);}
  const max=Math.max(1,...xmap.flatMap(m=>strikeSet.map(z=>Math.abs(m.get(z)?.[0]??0)))),pm=Math.max(1,...strikeSet.map(z=>Math.abs(profile.get(z)||0))),rowH=23,top=39,x0=235,w=360/ex.length,cx=145;
  const text=(x,y,v,anchor='start',size=13,attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="#dbe4f3"'+attr+'>'+v+'</text>';
  svg.setAttribute('viewBox','0 0 600 '+(top+rowH*strikeSet.length+18));
  let out='<defs><pattern id="cs-hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 7 0" stroke="#dbe4f3" stroke-width=".8" opacity=".65"/></pattern></defs>'+text(7,14,'Strike')+text(145,14,labels[k]+' · '+(chosen?chosen[0].slice(5):'N/A'),'middle',13,' data-map-profile-header=""')+text(415,14,'Galiojimai '+ex.length+'/'+d.expiries.length,'middle',13,' data-map-expiry-header=""')+'<path d="M145 28V'+(top+rowH*strikeSet.length)+'" stroke="#60738e"/>';
  for(const [i,e] of ex.entries()){let x=x0+(i+.5)*w;out+=text(x,30,e[0].slice(5),'middle',12);if(e[0]===target())out+='<rect data-map-selected-expiry="'+e[0]+'" x="'+(x0+i*w+1)+'" y="33" width="'+(w-2)+'" height="'+(rowH*strikeSet.length+7)+'" rx="3" stroke="#f5c46b" stroke-width="2" fill="none"/>';}
  const closest=strikeSet.reduce((i,x,j)=>Math.abs(x-r[1])<Math.abs(strikeSet[i]-r[1])?j:i,0);
  for(const [i,s] of strikeSet.entries()){const y=top+i*rowH,px=profile.get(s);out+=text(7,y+16,String(s),'start',15);if(px!==undefined){const ww=75*Math.abs(px)/pm;out+='<rect data-map-profile-strike="'+s+'" x="'+(px<0?cx-ww:cx)+'" y="'+(y+5)+'" width="'+Math.max(1,ww)+'" height="13" fill="'+(px<0?'#f68e84':'#52cdb6')+'"><title>'+s+' · '+fmt(px/100)+' mln. USD</title></rect>';}
   for(const [a,exp] of ex.entries()){const val=xmap[a].get(s),v=val?.[0],rad=val?.[1],x=x0+a*w,ok=v!==undefined&&v!==null,fill=ok?(v<0?'#c95456':v>0?'#219e87':'#334155'):'#18283e',alpha=ok?Math.max(.20,Math.abs(v)/max):1,amb=ok&&rad!==null&&Math.abs(v)<=rad;out+='<g class="cs-click" data-cs-expiry="'+exp[0]+'" tabindex="0" role="button" aria-label="'+exp[0]+' strike '+s+' · '+(ok?fmt(v/100):'N/A')+'"><rect x="'+(x+2)+'" y="'+(y+1)+'" width="'+(w-4)+'" height="'+(rowH-2)+'" rx="3" fill="'+fill+'" fill-opacity="'+alpha+'"/>'+(amb?'<rect x="'+(x+2)+'" y="'+(y+1)+'" width="'+(w-4)+'" height="'+(rowH-2)+'" rx="3" fill="url(#cs-hatch)"/>':'')+'<title>'+exp[0]+' · '+s+' · '+(ok?fmt(v/100)+' mln. USD ± '+fmt(rad/100):'N/A')+'</title></g>';}
  }
  const py=top+closest*rowH+rowH/2;out+='<path d="M5 '+py+'H598" stroke="#f5c46b" stroke-width="1.7" stroke-dasharray="4 3"/>';
  svg.innerHTML=out;q('map-note').textContent=d.fallback&&d.coverage==='single'?'SPX · 1 šaltinis':'';q('map-note').hidden=!q('map-note').textContent;
 }
 function strike(d,r,k){const e=d?.expiries.find(a=>a[0]===target());q('strike-title').textContent='Strike · '+(target()||'pasirink galiojimą');q('strike-list').replaceChildren();if(!e){q('selected').textContent='N/A · nėra šio galiojimo išklotinės.';return;}
  const value=e[k+2];q('selected').textContent=labels[k]+' '+(value[0]===null?'N/A':fmt(value[0]/100)+' mln. USD')+' · '+(value[1]===null?'':'± '+fmt(value[1]/100)+' mln. USD · ')+e[1]+' grupės';const rs=e[8].filter(x=>x[k+2][0]!==null).sort((a,b)=>Math.abs(b[k+2][0])-Math.abs(a[k+2][0])).slice(0,12).sort((a,b)=>a[0]-b[0]),max=Math.max(1,...rs.map(x=>Math.abs(x[k+2][0])));
  for(const s of rs){const row=document.createElement('div'),bar=document.createElement('span'),stick=document.createElement('i'),b=document.createElement('b'),v=s[k+2][0],w=50*Math.abs(v)/max;stick.style.width=w+'%';stick.style.left=(v<0?50-w:50)+'%';stick.style.background=v<0?'#f68e84':'#52cdb6';bar.append(stick);b.textContent=fmt(v/100);row.append(String(s[0]),bar,b);q('strike-list').append(row);}
 }
 function render(){
  const trade=typeof activeDashboardTab!=='undefined'&&activeDashboardTab==='tradefinder';root.classList.toggle('combined-trade',trade);
  const activeRow=rows.find(x=>x[0]===selected());if(activeRow&&!targetChosen&&day(activeRow[3])&&activeRow[3]>activeRow[0]&&targetEl.value!==activeRow[3]){targetEl.value=activeRow[3];renderTarget(activeRow[0],availableBase(activeRow[0]));return;}if(trade)return;
  if(!rows.length){q('coverage').textContent=lastError?'SPX duomenys nepasiekiami.':'Įkeliama…';return;}
  for(const o of baseEl.options)o.textContent=o.value;
  const r=rows.find(x=>x[0]===selected());if(!r){q('coverage').textContent='N/A · nėra šios SPX datos';q('day-chart').innerHTML='';q('day-title').textContent='Dienos vaizdas';q('day-readout').textContent='N/A';q('day-controls').hidden=true;q('day-legend').textContent='';q('day-overnight').textContent='';q('day-overnight').hidden=true;q('total').replaceChildren();for(const k of ['price-chart','expiry-chart','history-chart','map'])q(k).innerHTML='';q('selected').textContent='N/A';q('strike-list').replaceChildren();return;}
  request(r);const d=doc(r),k=metric(),i=rows.indexOf(r),prefix=rows.slice(Math.max(0,i-29),i+1);if(!d){requestKeys(r);requestRootGrid(r);}const mapDoc=d||anchorGridDoc(r,k)||rootGridDoc(r);requestAnchorKeys(r);requestAnchorGrid(r);
  const anchorGex=anchorGexPair(r),gex=anchorGex||r[6];
  q('coverage').textContent=r[0]+(r[4]==='matched'?'':r[4]==='single'?' · nepilna aprėptis 1/2':' · nesuderinta kainos bazė · Greeks N/A');q('price-value').textContent=fmt(r[1]);price(prefix,r,d);renderDay(r);if(anchorGex)q('coverage').textContent=r[0]+' · GEX/DEX';positionMap(mapDoc,r,k);
  cards(q('total'),[['Bendras GEX',m(gex[0])+' mln. USD',gex[1]===null?'':('± '+m(gex[1]))],['Hedge · kitos sesijos scenarijus',m(r[11][0])+' mln. USD','SPX +1 % · IV +1 p. p.']]);
  q('expiry-title').textContent='Būsimi galiojimai · '+labels[k];const ex=mapDoc?.expiries||[],points=ex.map(e=>[e[0],e[k+2][0]===null?null:e[k+2][0]/100]),j=points.findIndex(e=>e[0]===target()),start=j>=10?Math.min(j-5,points.length-10):0,shown=points.slice(Math.max(0,start),Math.max(0,start)+10);
  q('expiry-note').textContent='Pozicijos pagal '+r[0]+', ne ateities rinkos duomenys.';bars(q('expiry-chart'),shown,target(),'cs-expiry');q('expiry-range').textContent=shown.length?shown[0][0]+' – '+shown.at(-1)[0]+' · '+shown.length+'/'+points.length+' galiojimų · mln. USD. Bakstelėk datą.':'N/A · šiai dienai tiksli galiojimų išklotinė dar nepaskelbta.';
  strike(mapDoc,r,k);bars(q('history-chart'),prefix.map(x=>[x[0],x[k+6][0]===null?null:x[k+6][0]/1e6]),r[0],'cs-day');q('history-meta').textContent='Bendra '+labels[k]+' būsena · '+prefix[0][0]+' – '+r[0]+' · '+prefix.length+' ses. · mln. USD';
 }
 function click(e){const g=e.target.closest?.('[data-cs-expiry],[data-cs-day]');if(!g)return;const d=g.dataset.csExpiry||g.dataset.csDay;if(g.dataset.csExpiry){targetEl.value=d;targetChosen=true;renderTarget(baseEl.value,availableBase(baseEl.value));}else if(Array.from(baseEl.options).some(o=>o.value===d)){baseChosenByUser=true;baseEl.value=d;renderBase();}}
 for(const id of ['expiry-chart','history-chart','map']){q(id).addEventListener('click',click);q(id).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click(e);}});}q('metric').addEventListener('change',render);
 async function refresh(){if(loading)return;loading=true;try{const [d,i]=await Promise.all([fetchJSON('data/spx-combined.json'),fetchJSON('data/spx-combined-index.json')]);if(!validDaily(d)||!validIndex(i))throw Error('schema');rows=d.rows;index=i.entries;lastError=false;try{const k=await fetchJSON('data/model-levels-index.json');if(validKeyIndex(k))keyIndex=k.entries.filter(e=>keyGenerations[e.series]);}catch{}try{const z=await fetchJSON('data/expiry-strikes-index.json');if(validRootGridIndex(z))rootGridIndex=z.entries.filter(e=>keyGenerations[e.series]);}catch{}}catch(e){lastError=true;}finally{loading=false;render();}}
 root.classList.add('combined-spx');panel.hidden=false;document.getElementById('tab-greeks').textContent='SPX';document.getElementById('tab-tradefinder').textContent='Trade';
 document.addEventListener('spxcombinedview',render);document.getElementById('daily-box').addEventListener('tabview',render);
 refresh();setInterval(()=>{if(!document.hidden)refresh();},300000);
})();