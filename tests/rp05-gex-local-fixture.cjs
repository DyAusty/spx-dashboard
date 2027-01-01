// Invented schema-only fixtures: no actual provider values or results.
const {raw}=require('./rp04-local-fixture.cjs'),scopes=['full_modeled_interval','all_center_or_supported'],mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
function summary(rows){
 return Object.fromEntries(scopes.map(scope=>{
  const subset=rows.filter(r=>scope===scopes[1]||r.sign_basis===scopes[0]),rs=subset.filter(r=>r.roster_status==='registered'),ok=rs.filter(r=>r.anchor.hypothesis_match!==null),pairs=rs.filter(r=>r.matched_status==='same_hour_complete_pair'),next=pairs.filter(r=>r.anchor.next_60m_mark_points!==null),control=r=>mean(r.controls.map(e=>Number(e.hypothesis_match))),diff=r=>Number(r.anchor.hypothesis_match)-control(r);
  const per_session=[...new Set(rows.map(r=>r.target))].sort().map(target=>({target,registered:rs.filter(r=>r.target===target).length,matched:pairs.filter(r=>r.target===target).length,mean_anchor_minus_controls:mean(pairs.filter(r=>r.target===target).map(diff))}));
  return [scope,{roster_rows:subset.length,registered_levels:rs.length,anchor_status_counts:Object.fromEntries([...new Set(rs.map(r=>r.anchor.status))].map(k=>[k,rs.filter(r=>r.anchor.status===k).length])),anchor_resolved_contact_closes:ok.length,anchor_hypothesis_match:ok.filter(r=>r.anchor.hypothesis_match).length,same_hour_matched_levels:pairs.length,matched_distinct_sessions:new Set(pairs.map(r=>r.target)).size,matched_anchor_correct:pairs.filter(r=>r.anchor.hypothesis_match).length,matched_control_equivalent_correct:pairs.reduce((s,r)=>s+control(r),0),matched_anchor_minus_control_rate:mean(pairs.map(diff)),session_equal_weight_difference:mean(per_session.map(x=>x.mean_anchor_minus_controls).filter(x=>x!==null)),exact_next_60m_matched_levels:next.length,mean_anchor_next_60m_mark_points:mean(next.map(r=>r.anchor.next_60m_mark_points)),mean_control_next_60m_mark_points:mean(next.map(r=>mean(r.controls.map(e=>e.next_60m_mark_points)))),per_session}];
 }));
}
function fixture(){
 const hashes={sha:'f'.repeat(64),git:'e'.repeat(40)},days=['2027-01-11','2027-01-12','2027-01-13'],strikes=[98.5,99,99.5,100.5,101,101.5];
 const missing=()=>({status:'missing_price_path',close_side:null,contact_close:null,first_contact_label:null,first_contact_nominal_end:null,hypothesis_match:null,next_60m_mark_points:null});
 const rows=days.slice(0,-1).flatMap((base,b)=>strikes.map((strike,i)=>{
  const target=days[b+1],orient=strike<100?-1:1,robust=i===1,c=i===4?-2:2,hyp=c>0?'origin_close':'beyond_close',registered=i===1||i===4;
  const r={base,target,as_of:base+'T22:00:00+00:00',spot_ref:100,strike,orientation:orient,model_center:c,unknown_radius:robust?1:3,live_rows:2,modeled_rows:2,unmodeled_rows:0,sign_basis:robust?'full_modeled_interval':'center_only_or_missing',hypothesis:hyp,roster_status:registered?'registered':i===0||i===5?'no_bracketing_strikes':'unmatched_same_side_controls',control_levels:null,anchor:null,controls:null,matched_status:'not_registered'};
  if(!registered)return r;
  r.control_levels=[(strikes[i-1]+strike)/2,(strikes[i+1]+strike)/2];
  const event=k=>{if(b)return missing();const close=i===1?99.1:101.1,status=orient*(close-k)>0?'beyond_close':'origin_close';return {status,close_side:status,contact_close:close,first_contact_label:target+'T09:30:00-05:00',first_contact_nominal_end:target+'T10:30:00-05:00',hypothesis_match:status===hyp,next_60m_mark_points:1.5};};
  r.anchor=event(strike);r.controls=r.control_levels.map(event);r.matched_status=b?'unresolved_or_different_first_hour':'same_hour_complete_pair';return r;
 }));
 return {kind:'private_rp05_spx_hourly_gex_control_report',schema_version:1,visibility:'private_only',directional_action:'NO TRADE',actual_causal_or_executable_sessions:0,actual_option_pnl:null,expected_profit:null,probability_of_profit:null,public_sync_allowed:false,registered_bases:2,feature_sha256:hashes.sha,frozen_roster_sha256:hashes.sha,plan_sha256:hashes.sha,source_sha256:hashes.sha,plan_commit:hashes.git,source_commit:hashes.git,price_scope:'same-root SPX cash index hourly retrospective range labels; no within-hour ordering, first-known receipt, full-market GEX, minute acceptance, or execution',rows,summary:summary(rows)};
}
module.exports={fixture,summary,raw};
