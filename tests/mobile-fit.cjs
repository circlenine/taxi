'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'..','web','analytics.js'),'utf8');
const blank = () => '';
const row = (dep, fare, place='テスト乗り場') => Object.freeze({dep, fare, place, date:'2027-01-06'});
function page(rows, tab='g') {
  const details = [];
  const env = {
    window:{addEventListener(){}}, document:{addEventListener(){},getElementById(){}},
    paneG:blank, paneInNew:blank, paneRatio:blank, wire:blank, bestTimeCard:blank, mnRides_:blank,
    ledgerRide_:blank, ledgerFields_:['who','date','start','wait','depart','fare','place','method','memo'].map(k=>[k]),
    ledgerDate_:String, ledgerEarlier_:blank, ledgerMap_:blank, isLeave_:()=>false, isUnk:n=>n==null,
    scOpt:{}, tab, onlyPlace:'', onlyDay:'', gKind:'sc', pkey:String,
    fmtD:d=>d, pad:n=>String(n).padStart(2,'0'), esc:s=>String(s).replaceAll('<','&lt;'),
    yen:n=>'¥'+n.toLocaleString('ja-JP'), visible:()=>rows, visibleAllDay:()=>rows, filterChips:blank,
    hasFare:r=>r.fare!=null, hasDep:r=>r.dep!=null, normalDemand_:r=>r,
    mnSlotName_:String, mnBar_:blank, mnPlace_:blank, DAY_CHIPS:[], mnDet_:{},
    mnDetPut_:(caption,rs)=>String(details.push(rs)), gChart:()=>'<svg></svg>'
  };
  vm.runInNewContext(source,env);
  return {html:tab==='g' ? env.paneG() : env.mnRides_(rows),details};
}
test('少数件は同時刻・同額も省略せず、翌日分を含めた時刻順で表示する',()=>{
  const rows=Object.freeze([row(1.5,800),row(23,1250),row(23,1250),row(22,0,'<test>'),row(20,null),row(null,4100)]);
  const {html,details}=page(rows);
  assert.match(html,/<option value="" selected>すべての乗り場<\/option>/);
  assert.match(html,/折れ線で見る/);
  assert.ok(html.includes('翌01:30') && html.indexOf('23:00')<html.indexOf('翌01:30'));
  assert.ok(html.includes('&lt;test>') && !html.includes('<test>'));
  assert.deepEqual(details.map(rs=>rs[0].fare),[0,1250,1250,800]);
  assert.ok(details.every(rs=>rs.length===1));
  assert.match(html,/width:64\.00%/);
  assert.doesNotMatch(html,/NaN|Infinity/);
});
test('0件・0円・6件・7件を区別して折れ線への切り替えを維持する',()=>{
  assert.doesNotMatch(page([]).html,/tnSparse|<svg/);
  const zero=page([row(22,0)]).html;
  assert.match(zero,/width:0\.00%/);
  assert.doesNotMatch(zero,/NaN|Infinity/);
  const rows=Array.from({length:7},(_,i)=>row(22,i+1));
  assert.match(page(rows.slice(1)).html,/tnSparse/);
  assert.match(page(rows).html,/<svg/);
});
test('運賃の最大桁に応じてヘッダーと行の共通幅を拡張する',()=>{
  const fareWidth=n=>Number(page([row(19,n)],'in').html.match(/--col-fare:(\d+)px/)[1]);
  assert.ok(fareWidth(12345)>=84);
  assert.ok(fareWidth(1234567)>fareWidth(12345));
});
