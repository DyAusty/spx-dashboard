// Fabricated dates, amounts and hashes; no private report values.
const crypto=require('node:crypto');
const hash='b'.repeat(64),q=x=>x.toFixed(6);
const sources=['SPY_Yahoo','ES_202703_IBKR'],horizons=['15m','30m','next_session'];
const dates=[['2027-01-04','2027-01-05','2027-01-06','2027-01-07','2027-01-08'],['2027-01-11','2027-01-12','2027-01-13']];
const dir=(a,b)=>a>b?'UP':a<b?'DOWN':'FLAT';
function next(d){let t=new Date(d+'T12:00Z');do{t.setUTCDate(t.getUTCDate()+1)}while([0,6].includes(t.getUTCDay()));return t.toISOString().slice(0,10);}
function metrics(rows){
 const ok=rows.filter(r=>r.status==='resolved'),bad=rows.filter(r=>r.status!=='resolved'),mean=k=>q(ok.reduce((n,r)=>n+Number(r[k]),0)/ok.length);
 return {attempted:rows.length,resolved:ok.length,unresolved:bad.length,distinct_resolved_dates:new Set(ok.map(r=>r.date)).size,unavailable_reasons:Object.fromEntries([...new Set(bad.map(r=>r.status))].map(k=>[k,bad.filter(r=>r.status===k).length])),directions:Object.fromEntries(['UP','DOWN','FLAT'].map(k=>[k,ok.filter(r=>r.observed_direction===k).length])),direction_correct:ok.filter(r=>r.direction_correct).length,direction_accuracy_resolved:q(ok.filter(r=>r.direction_correct).length/ok.length),mae_native:mean('absolute_error_native'),mean_observed_delta_native:mean('observed_delta_native'),mean_observed_return_pct:mean('observed_return_pct')};
}
function price(ref,pred,obs,hyp='FLAT'){
 return {reference_native:String(ref),predicted_native:q(pred),observed_native:obs===null?null:String(obs),observed_delta_native:obs===null?null:q(obs-ref),observed_return_pct:obs===null?null:q((obs/ref-1)*100),absolute_error_native:obs===null?null:q(Math.abs(obs-pred)),expected_direction:hyp,observed_direction:obs===null?null:dir(obs,ref),direction_correct:obs===null?null:dir(obs,ref)===hyp};
}
function fixture(){
 const rows=[],comparison=[];
 for(const [j,source] of sources.entries())for(const [i,date] of dates[j].entries())for(const [k,horizon] of horizons.entries()){
  const status=k===2&&j===0&&i===3?'blocked_corporate_action':k===2&&i===dates[j].length-1?'missing_same_source_successor':'resolved',ref=j?200:50,obs=status==='resolved'?(k===2?ref:ref+(i%2?-1:1)*(k+1)):null;
  const fixed={source,date,horizon,decision_at:date+'T14:31:00+00:00',target_at:(k===2?next(date):date)+'T'+['14:46','15:01','14:31'][k]+':00+00:00',status,prefix_sha256:hash,action:'NO TRADE'};
  rows.push({...fixed,endpoint_path_sha256:status==='resolved'?hash:null,first_event_status:null,first_event_reason:'no target/invalidation policy for price-only baseline',...price(ref,ref,obs)});
  if(j===1&&k===1){
   const b=201,first=200,pred=b*b/first,persistence={...fixed,...price(b,b,obs)},price_only={...fixed,...price(b,pred,obs,'UP')};
   comparison.push({date,preopen_prefix_sha256:hash,preopen_first_open:String(first),persistence,price_only,baseline_minus_price_only_absolute_error_native:q(+persistence.absolute_error_native-+price_only.absolute_error_native)});
  }
 }
 const persistence=metrics(comparison.map(x=>x.persistence)),price_only=metrics(comparison.map(x=>x.price_only));
 return {schema_version:1,kind:'private_rp04_retrospective_descriptive_benchmark',visibility:'private_only',scope:'RETROSPECTIVE RESEARCH; source-local marks, simulated observation clock only',pins:{'rp02-retrospective-protocol-2027-01-14.json':hash,'rp03-source-local-observations-2027-01-14.json':hash},distinct_source_date_sessions:8,intended_endpoints:24,resolved_endpoints:21,unresolved_endpoints:3,units:{SPY_Yahoo:'USD/share',ES_202703_IBKR:'ES index points'},persistence_by_source_horizon:Object.fromEntries(sources.flatMap(s=>horizons.map(h=>[s+'|'+h,metrics(rows.filter(r=>r.source===s&&r.horizon===h))]))),persistence_rows:rows,direction_accuracy_note:'synthetic only',named_es_30m_preopen_comparison:{rows:comparison,persistence,price_only,baseline_minus_price_only_mae_native:q(+persistence.mae_native-+price_only.mae_native),reference:'09:30 completed preopen close, not RP02-P0 cash-first reference'},uncertainty:null,uncertainty_reason:'synthetic only',level_target_first:null,level_invalidation_first:null,level_no_hit:null,level_ambiguous:null,level_reason:'synthetic only',gex_matched_rows:0,gex_status:'blocked',actual_known_at_sessions:0,actual_executable_option_pnl:null,probability_of_profit:null,expected_profit:null,action:'NO TRADE',eligible_option_candidates:0};
}
function raw(v){const b=Buffer.from(typeof v==='string'?v:JSON.stringify(v));return {file:{size:b.byteLength,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},digest:crypto.createHash('sha256').update(b).digest('hex'),b};}
module.exports={fixture,raw};
