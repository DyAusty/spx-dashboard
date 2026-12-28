// Fabricated aggregate counts and date for UI tests only, not the registered private file.
const crypto=require('node:crypto');
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
const digest=v=>crypto.createHash('sha256').update(canonical(v)).digest('hex');
const clocks=['09:30','09:31','10:00','12:00','15:59','16:00'];
function fixture(date='2026-11-24'){
 const snapshots=clocks.map((clock_ny,i)=>{
  const t=new Date(date+'T'+clock_ny+':00-05:00').toISOString().replace('.000Z','+00:00'), ended=i===5;
  const r={as_of:t,clock_ny,phase:i===0?'empty_completed_prefix':ended?'settled_history_only':'completed_minute_prefix',
   buy_aggressor_contract_qty:i*10,sell_aggressor_contract_qty:i*4,unknown_aggressor_contract_qty:i*15,
   history_signed_proxy_contract_qty:i*-6,live_signed_proxy_contract_qty:ended?0:i*-6,live_unknown_contract_qty:ended?0:i*15,
   eligible_trade_rows:i*20,completed_contract_minute_buckets:i*3,live_series_count:ended?0:i*2,observed_series_count:i*2};
  return {...r,record_sha256:digest(r)};
 });
 const p={schema_version:1,kind:'private_spxw_0dte_intraday_local_projection',visibility:'private_local_only',date,root:'SPXW',dte:0,settlement:'same_day_pm',settlement_clock_ny:'16:00',data_basis:'retrospective_completed_minute_provider_prefix',quantity_unit:'option_contracts_not_underlying_hedge',side_basis:'inferred_aggressor_buy_sell_unknown',signed_proxy_basis:'sell_aggressor_quantity_minus_buy_aggressor_quantity',actual_dealer_inventory_verified:false,initial_inventory_known:false,historical_first_available_at_verified:false,quote_execution_verified:false,actual_decision_eligible:false,action:'NO TRADE',source_summary_sha256:'a'.repeat(64),source_summary_blob:'b'.repeat(40),available_cutoffs_ny:clocks,snapshots};
 return {...p,projection_sha256:digest(p)};
}
module.exports={fixture,digest};
