const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname, '../../web/app.js'), 'utf8');
const read = (start, end) => {
  const a = app.indexOf(start), b = app.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  return app.slice(a, b);
};
const owner = 'owner-A', day = '2026-12-11', otherDay = '2026-12-10';
const n1 = 'empty-day', n2 = 'zero-day';
const items = [
  {id:'a', user_id:owner, work_date:day, fare:0}, {id:'b', user_id:owner, work_date:day, fare:null},
  {id:'c', user_id:owner, work_date:day, fare:1400}, {id:'d', user_id:owner, work_date:day, fare:8000, note:'離脱'},
  {id:'e', user_id:'owner-B', work_date:day, fare:12000},
  {id:'f', user_id:owner, work_date:otherDay, fare:null}, {id:'g', user_id:owner, work_date:n2, fare:0}
];
const dates = {};
let undoWait, failNext = false;
const db = {from(table){
  let verb = 'get', payload, filters = [], cap = Infinity, summary = false;
  const q = {
    select(cols){summary = cols === 'id,fare,note'; return q;},
    eq(k,v){filters.push(r => r[k] === v); if (k === 'work_date') q.date = v; return q;},
    gt(k,v){filters.push(r => r[k] > v); return q;}, order(){return q;}, limit(n){cap = n; return q;},
    insert(o){verb='insert'; payload=o; return q;}, delete(){verb='delete'; return q;},
    async then(ok, bad){try{
      if (table === 'profiles') return ok({data:[]});
      if (verb === 'insert'){ items.push({...payload,id:'new'}); return ok({error:null}); }
      let rows = items.filter(r => filters.every(f => f(r))).sort((a,b) => a.id.localeCompare(b.id));
      if (verb === 'delete'){ for(const r of rows)items.splice(items.indexOf(r),1); return ok({error:null}); }
      if (summary){
        if (failNext){ failNext=false; return ok({data:null,error:{message:'offline'}}); }
        if (dates[q.date]){ const p=dates[q.date];delete dates[q.date]; await p; }
      }
      return ok({data:rows.slice(0, Math.min(summary ? 2 : 5000,cap)),count:rows.length,error:null});
    } catch(e){return bad(e);}}
  };
  return q;
}};
const input={value:day}, out={textContent:'',replaceChildren(...nodes){this.textContent=nodes.map(node=>node.textContent).join('');}}, formFields={f_date:input,f_place:{value:'テスト乗り場'},f_dep:{value:'2400'},f_fare:{value:'1600'}};
const doc={createElement:()=>({}),getElementById:k=>k==='shiftFareSummary'?out:formFields[k]};
const ctx=vm.createContext({db, document:doc, records:[], ME:{user:{id:owner}}, console,
  fmtD:s=>s, yen:n=>'¥'+n.toLocaleString('ja-JP'), isUnk:v=>v==null||v==='',
  confirm:()=>true, showT:String, showYen:String, jaError:e=>String(e), placeAskOk:{}, placeSuggest:()=>'', normMethod:v=>v,
  parseT:()=>24, numOrUnk:v=>v==null||v===''?null:Number(v), $:()=>({disabled:false}), formSave:()=>{},
  fillRides:x=>x, rowToRec:r=>({...r,date:r.work_date}), form:{}, editId:null, names:{}, msg:'', msgBad:false
});
vm.runInContext(read('function isLeave_(', '/*') + read('let shiftFareRequest =','function paneInNew()') +
  read('async function reload(){','/* ---') + read('function grab(){','/**') +
  read('async function addRec(){','/* ---- CSV ----') +
  'function render(){globalThis.renderPending = refreshShiftFare_();}', ctx);
(async function(){
  await ctx.refreshShiftFare_();
  assert.match(out.textContent,/¥1,400（運賃入力済み 2本・未入力 1本）/);
  input.value=n1; await ctx.refreshShiftFare_(); assert.match(out.textContent,/乗車記録なし/);
  input.value=n2; await ctx.refreshShiftFare_(); assert.match(out.textContent,/¥0（運賃入力済み 1本）/);
  input.value=otherDay; await ctx.refreshShiftFare_(); assert.match(out.textContent,/合計未確定（運賃未入力 1本）/);
  input.value=''; await ctx.refreshShiftFare_(); assert.match(out.textContent,/営業日を選んで/);
  dates[day]=new Promise(resolve => {undoWait=resolve;});
  input.value=day; const pending=ctx.refreshShiftFare_();
  await Promise.resolve(); input.value=n1; await ctx.refreshShiftFare_();
  undoWait(); await pending; assert.ok(out.textContent.startsWith(n1),'古い日付の応答が新しい日付を上書きしない');
  input.value=day; failNext=true; await ctx.refreshShiftFare_(); assert.match(out.textContent,/取得できません/);
  await ctx.refreshShiftFare_(); assert.match(out.textContent,/¥1,400/);
  await ctx.addRec(); await ctx.renderPending;
  assert.match(out.textContent,/¥3,000（運賃入力済み 3本・未入力 1本）/);
  await ctx.delRec('new'); await ctx.renderPending;
  assert.match(out.textContent,/¥1,400（運賃入力済み 2本・未入力 1本）/);
  assert.match(app,/dateInput\.addEventListener\('change',[\s\S]{0,120}refreshShiftFare_\(\)/);
  console.log('✓ 本人・選択営業日のみの記録済み運賃、離脱除外、不明と0円、日付切替、実際の保存・削除後の再集計');
})().catch(e=>{ console.error(e);process.exitCode=1;});
