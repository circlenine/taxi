'use strict';
// Offline fixture. No login, Supabase or ride data required.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const app = read('app.js');
const code = read('shared.js').match(/function bizToday\([^]*?\n}/)[0] +
  app.match(/function crewKey_\([^]*?\n}/)[0] +
  app.match(/const CREW = \[[^]*?async function shiftReset_\([^]*?\n}/)[0] +
  '\n' + read('duty.js');
const turn = () => new Promise(resolve => setImmediate(resolve));
async function fixture(name = 'ﾏｰｸ', rows = []) {
  const local = new Map(), writes = [], reads = [];
  const card = {dataset:{}, querySelector:()=>null, replaceChildren:h=>{card.html=h.innerHTML;}};
  const lane = {querySelector:()=>card, addEventListener:(_,fn)=>{lane.click=fn;}};
  let at = Date.parse('2027-01-02T04:17:00+09:00');
  let redraw;
  const ctx = {
    Date:class extends Date { constructor(...args){super(...(args.length?args:[at]));} static now(){return at;} },
    ME:{user:{id:'me'},profile:{display_name:name}},names:{},
    document:Object.assign(new EventTarget(),{getElementById:()=>lane,createElement:()=>({})}),
    window:new EventTarget(), MutationObserver:class{constructor(fn){redraw=fn;}observe(){}},
    setTimeout:()=>1,clearTimeout(){}, esc:String, ucol:()=>'#fff', readWithTimeout_:x=>x,
    localStorage:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)},
    db:{from:table=>{
      assert.equal(table,'shifts');
      return {
        select:()=>({eq:(_,d)=>({limit:()=>{reads.push(d);return {data:rows.filter(r=>r.d===d)};}})}),
        upsert:(row,opt)=>{writes.push({row,opt});return ctx.reply || {};}
      };
    }}
  };
  vm.runInNewContext(code,ctx);
  await turn();
  async function click(value) {
    const btn={dataset:{duty:value},closest:()=>card};
    lane.click({target:{closest:sel=>sel.includes('data-duty')?btn:null}});
    await turn();
  }
  return {ctx,writes,reads,card,click,redraw,setDate:value=>{at=Date.parse(value);}};
}
test('schedule is separate from explicit duty, even if already scheduled',async()=>{
  const {card,writes,click,redraw}=await fixture();
  assert.match(card.html,/ポンコツ/);
  assert.match(card.html.replace(/<[^>]*>/g,''),/1\/1営業分・出勤予定/);
  assert.equal((card.html.match(/aria-pressed="false"/g)||[]).length,2);
  await click('on');
  assert.equal(writes[0].row.n,'ポンコツ');
  assert.equal(writes[0].row.d,'2027-01-01');
  assert.equal(writes[0].row.user_id,'me');
  assert.equal(writes[0].row.onduty,true);
  assert.equal(writes[0].opt.onConflict,'d,n');
  redraw();
  assert.match(card.html,/出勤中/);
  assert.match(card.html,/出勤 1人/);
  await click('off');
  assert.equal(writes[1].row.onduty,false);
  assert.match(card.html,/退勤済み/);
  assert.doesNotMatch(card.html,/出勤 1人/);
});
test('16:00 JST rollover drops stale taps and refreshes the workday',async()=>{
  const {card,setDate,click,writes,reads}=await fixture();
  setDate('2027-01-02T15:59:59+09:00');
  await click('on');
  assert.equal(writes[0].row.d,'2027-01-01');
  setDate('2027-01-02T16:00:00+09:00');
  await click('off');
  assert.equal(writes.length,1);
  assert.equal(reads.at(-1),'2027-01-02');
  assert.match(card.html.replace(/<[^>]*>/g,''),/1\/2営業分・休み予定/);
  await click('on');
  assert.equal(writes[1].row.d,'2027-01-02');
});
test('unknown, changed, ambiguous, and expired sessions cannot mark a different driver',async()=>{
  const {ctx,writes,click,card}=await fixture('新人');
  assert.match(card.html,/名前を確認できません/);
  await click('on');
  ctx.ME={user:{id:'new'},profile:{display_name:'シュン'}};
  await click('on');
  assert.equal(writes.length,0);
  ctx.names={other:'ｼｭﾝ'};
  await click('on');
  assert.equal(writes.length,0);
  ctx.names={};
  ctx.window.dispatchEvent(new Event('online'));
  await turn();
  await click('off');
  assert.equal(writes[0].row.n,'シュン');
  assert.equal(writes[0].row.user_id,'new');
  ctx.ME.accountSignal={aborted:true};
  await click('on');
  assert.equal(writes.length,1);
});
test('a canonical duty row wins over a legacy alias, with no automatic write',async()=>{
  const d='2027-01-01';
  const {card,writes}=await fixture('まーく',[{d,n:'ポンコツ',onduty:false},{d,n:'マーク',onduty:true}]);
  assert.match(card.html,/退勤済み/);
  assert.equal(writes.length,0);
});
test('pending writes cannot double-submit, and failure is visible outside settings',async()=>{
  const {ctx,writes,click,card}=await fixture();
  let finish;
  ctx.reply=new Promise(resolve=>finish=resolve);
  await click('off');
  await click('on');
  assert.equal(writes.length,1);
  finish({error:true});
  await turn();
  assert.match(card.html,/この端末のみ/);
  ctx.reply={};
  await click('off');
  assert.doesNotMatch(card.html,/この端末のみ/);
});
