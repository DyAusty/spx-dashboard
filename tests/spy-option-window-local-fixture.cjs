// Invented only; private report is never embedded.
const {fixture:base,raw,contextSummary,stats}=require('./spy-option-context-local-fixture.cjs');
const hs=['next_session','2_4w','4_8w'];
const policy="Only entry and exit mark sensitivity, no change to standard 1-minute signal/selection/contract/target. Same exact contract selected prior to outcome, last observed literal transaction whose execution time falls in [cash_close−15 min,cash_close) and clock valid; record entry/exit minutes/seconds stale relative cash close, not exact close and not executable. Same underlying source, no substitute if missing. Mark after displayed ask/bid before commissions only quote-clock-unverified. Preserve strict 1min result unchanged, compare recovery/missing and exact paired equality; since same last print, every available original mark must remain identical in sensitivity. Separate counts and sums per fixed horizon; preselected disjoint uses original candidate/date, not mark availability. No new tests on previously evaluated signal dates; no tuning. No active strategy or actual trade.";
const fields=['actual_net_option_profit_usd','conditional_100x_mark_usd','conditional_100x_spread_mark_usd','conditional_roundtrip_fee_break_even_usd','entry_mark','executable','exit_mark','gross_mark_points','indicative_after_displayed_spread_points','status'];
function mark(d,mins,price){return {displayed_ask:price+.1,displayed_bid:price-.1,execution_at:d+'T19:'+String(60-mins).padStart(2,'0')+':00+00:00',price,quote_freshness_verified:false};}
function statusCounts(rs){return Object.fromEntries([...new Set(rs.map(r=>r.status))].map(s=>[s,rs.filter(r=>r.status===s).length]));}
function comparisons(base,wide){return Object.fromEntries(hs.map(h=>{const a=base.filter(r=>r.horizon===h),b=wide.filter(r=>r.horizon===h),p=[],r=[],d=[];let end='';for(let i=0;i<a.length;i++){if(a[i].gross_mark_points!==null)p.push(b[i]);else if(b[i].gross_mark_points!==null)r.push(b[i]);if(b[i].candidate!==null&&b[i].signal_date>end){d.push(b[i]);end=b[i].exit_date;}}return [h,{strict_1m:stats(a),wide_15m:{...stats(b),status_counts:statusCounts(b)},recovered_only:stats(r),paired_unchanged:stats(p),wide_disjoint_planned:stats(d)}];}));}
function fixture(){
 const p=base(['2026-06-09','2026-06-10','2026-06-11','2026-06-12','2026-06-15'],'2026-09-30');
 const wide=[];
 for(const r of p.rows){
  const q={...r};let entryAge=null,exitAge=null;
  if(r.entry_mark)entryAge=(Date.parse(r.entry_date+'T20:00:00Z')-Date.parse(r.entry_mark.execution_at))/1000;
  if(r.exit_mark)exitAge=(Date.parse(r.exit_date+'T20:00:00Z')-Date.parse(r.exit_mark.execution_at))/1000;
  if(r.status==='missing_final_minute_print'){
   q.status='missing_final_15min_print';
   if(r.signal_date==='2026-06-11'&&r.horizon==='next_session'){
    q.entry_mark=mark(r.entry_date,5,3);q.exit_mark=mark(r.exit_date,10,2);entryAge=300;exitAge=600;
    q.status='descriptive_mark_only';q.gross_mark_points=-1;q.conditional_100x_mark_usd=-100;q.indicative_after_displayed_spread_points=-1.2;q.conditional_100x_spread_mark_usd=-120;q.conditional_roundtrip_fee_break_even_usd=0;
   }
  }
  r.mark_window_15m={...Object.fromEntries(fields.map(k=>[k,q[k]])),entry_seconds_before_cash_close:entryAge,exit_seconds_before_cash_close:exitAge};
  wide.push(q);
 }
 p.kind='SPY source-local option marks; descriptive distinct cohort and fixed 15-minute observation sensitivity';p.schema_version=2;p.mark_sensitivity={policy,window_minutes:15};p.mark_window_comparison=comparisons(p.rows,wide);p.context_comparisons_15m=contextSummary(wide);return p;
}
module.exports={fixture,raw,comparisons};

