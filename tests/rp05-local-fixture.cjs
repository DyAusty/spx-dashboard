// Invented contract fixture. No actual provider values or strategy results.
const {raw}=require('./rp04-local-fixture.cjs');
const sign=x=>x>0?1:x<0?-1:0;
const interval=(center,lo,hi)=>({center_usd:center,low_usd:lo,high_usd:hi,center_sign:sign(center),strictly_supported_sign:lo>0?1:hi<0?-1:null});
function summary(rows){
 const ok=rows.filter(r=>r.status==='observed_descriptive'),groups=[[1,'amplifying'],[-1,'dampening'],[0,'flat'],[null,'ambiguous']],modes=['center_sign','strictly_supported_sign'];
 const mean=(rs,k)=>rs.length?rs.reduce((n,r)=>n+r.price[k],0)/rs.length:null;
 const gamma={},charm={};
 for(const mode of modes){
  gamma[mode]=Object.fromEntries(groups.map(([v,k])=>{
   const a=ok.filter(r=>r.gamma[mode]===v);return [k,{n:a.length,mean_next_range_bps:mean(a,'next_range_bps'),mean_next_minus_base_range_bps:mean(a,'next_minus_base_range_bps')}];
  }));
  const c=ok.filter(r=>[-1,0,1].includes(r.charm[mode]));
  charm[mode]={n:c.length,center_or_supported_correct:c.filter(r=>r.charm[mode]===r.price.next_open_close_sign).length,matched_prior_day_momentum_correct:c.filter(r=>r.price.base_open_close_sign===r.price.next_open_close_sign).length,matched_no_change_correct:c.filter(r=>r.price.next_open_close_sign===0).length};
 }
 return {roster:rows.length,observed:ok.length,missing:rows.length-ok.length,actual_causal_or_executable_sessions:0,gamma,charm,price_only_range_persistence_mae_bps:ok.length?ok.reduce((n,r)=>n+Math.abs(r.price.next_minus_base_range_bps),0)/ok.length:null};
}
function fixture(){
 const ds=['2027-01-11','2027-01-12','2027-01-13','2027-01-14'],h='a'.repeat(64),g='b'.repeat(40);
 const rows=ds.slice(0,3).map((base,i)=>{
  const price=i===2?null:{base_cash_close:100,base_open_close_sign:1,base_range_bps:80,base_spot_minus_cash_close:1,next_minus_base_range_bps:i===0?20:-10,next_open_close_return_bps:i===0?35:-25,next_open_close_sign:i===0?1:-1,next_range_bps:i===0?100:70};
  return {base,target:ds[i+1],as_of:base+'T22:00:00+00:00',spot_ref:101,historical_first_available_at_verified:false,status:price?'observed_descriptive':'missing_or_invalid_daily_bar',price,gamma:i===0?interval(2,-3,5):interval(-4,-6,-2),charm:i===0?interval(5,2,8):interval(3,-1,7)};
 });
 const sources=Object.fromEntries(['flows','forward','price'].map(k=>[k,{repo:'example/invented',ref:g,path:'data/invented/'+k+'.json',git_blob:g,sha256:h}]));
 return {schema_version:1,kind:'private_rp05_daily_descriptive_report',visibility:'private_only',actual_dealer_inventory_verified:false,actual_option_pnl:null,directional_action:'NO TRADE',expected_profit:null,historical_first_available_at_verified:false,plan_commit:g,plan_sha256:h,price_daily_rows:8,probability_of_profit:null,public_sync_allowed:false,sources,rows,summary:summary(rows)};
}
module.exports={fixture,summary,raw};
