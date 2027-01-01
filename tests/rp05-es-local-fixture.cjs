// Invented schema-only fixtures: no actual provider values or results.
const {raw}=require('./rp04-local-fixture.cjs');
const rules=['acceptance','rejection'],sign=x=>x>0?1:x<0?-1:0;
function summary(rows){
 return Object.fromEntries(rules.map(rule=>{
  const rs=rows.filter(r=>r.rule===rule),ok=rs.filter(r=>r.outcome),os=ok.map(r=>r.outcome),count=f=>os.filter(f).length,mean=k=>os.length?os.reduce((n,x)=>n+x[k],0)/os.length:null;
  return [rule,{attempted:rs.length,observed_events:ok.length,distinct_observed_sessions:new Set(ok.map(r=>r.target)).size,
   status_counts:Object.fromEntries([...new Set(rs.map(r=>r.status))].map(k=>[k,rs.filter(r=>r.status===k).length])),
   long_events:count(o=>o.expected_sign===1),short_events:count(o=>o.expected_sign===-1),direction_correct:count(o=>o.event_direction_correct),
   matched_naive_direction_correct:count(o=>o.matched_naive_direction_correct),matched_no_change_correct:count(o=>o.matched_no_change_correct),positive_mark:count(o=>o.signed_mark_points>0),negative_mark:count(o=>o.signed_mark_points<0),flat_mark:count(o=>o.signed_mark_points===0),
   mean_signed_mark_points:mean('signed_mark_points'),mean_signed_mark_return_pct:mean('signed_mark_return_pct')}];
 }));
}
function fixture(){
 const hashes={sha256:'a'.repeat(64),git:'b'.repeat(40)}, days=['2027-01-11','2027-01-12','2027-01-13','2027-01-14','2027-01-15','2027-01-19'];
 const rows=rules.flatMap(rule=>days.slice(0,-1).map((base,i)=>{
  const target=days[i+1],a=rule==='acceptance', r={base,target,rule,full_cash_label_path:i!==3,status:'missing_full_cash_path',actual_trade_eligible:false,historical_first_available_at_verified:false,directional_action:'NO TRADE',event:null,outcome:null,levels:null};
  if(i===3)return r;
  if(i===4)return {...r,status:'missing_preopen_labels'};
  r.levels={lower:90,upper:110,simulated_freeze:target+'T09:30:00-05:00'};
  if(i===2)return {...r,status:a?'no_confirmed_event':'ambiguous_simultaneous_opposite_events'};
  const upper=i===0,dir=(a===upper)?1:-1,reference=upper?112:88,later=i===0?(a?114:115):(a?91:86),actual=sign(later-reference),naive=i===0?1:-1,confirm=target+'T14:35:00+00:00';
  r.event={action:'NO TRADE',as_of:confirm,candidate:dir===1?'LONG':'SHORT',confirmed_at:confirm,event:a?(upper?'UPPER_ACCEPTANCE':'LOWER_ACCEPTANCE'):(upper?'RESISTANCE_REJECTION':'SUPPORT_REJECTION'),invalidation_reference:upper?110:90,level:upper?110:90,reason:a?'price_acceptance_only':'price_rejection_only',side:upper?'resistance':'support',
   ...(a?{crossed_at:target+'T14:33:00+00:00',profile_available_at:null,profile_candidate:'NO TRADE',profile_status:'missing'}:{touch_at:target+'T14:34:00+00:00'})};
  r.outcome={actual_sign:actual,event_direction_correct:actual===dir,expected_sign:dir,matched_naive_direction_correct:naive===actual,matched_no_change_correct:actual===0,
   prior_minute_sign:naive,reference_close:reference,target_close:later,signed_mark_points:dir*(later-reference),signed_mark_return_pct:dir*(later/reference-1)*100,target:target+'T10:05:00-05:00'};
  r.status='confirmed_price_only_event';return r;
 }));
 const name='ES_F_1m_2027-01-11_2027-01-19_Yahoo.csv.gz';
 return {schema_version:1,kind:'private_rp05_es_price_level_control_report',visibility:'private_only',actual_causal_or_executable_sessions:0,actual_gex_level_price_match_count:0,
 actual_option_pnl:null,expected_profit:null,probability_of_profit:null,historical_first_available_at_verified:false,public_sync_allowed:false,directional_action:'NO TRADE',
 plan_commit:hashes.git,plan_sha256:hashes.sha256,source_local_price_rows:800,
 scope:'retrospective simulated minute completion on ES=F continuous labels; price-only preopen levels; no roll/receipt/fill/GEX evidence, returns are conditional mark differences, not strategy profit',
 sources:{existing_rule_code:{acceptance_git:hashes.git,levels_git:hashes.git},price_files:[{base64Length:100,git:hashes.git,name,path:'data/yahoo/ES/'+name,sha256:hashes.sha256}],
 roster:{commit:hashes.git,git_blob:hashes.git,path:'data/quality/price-replay-session-readiness-2027-01-20.json',sha256:hashes.sha256}},rows,summary:summary(rows)};
}
module.exports={fixture,summary,raw};
