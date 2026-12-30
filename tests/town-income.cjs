'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {webcrypto}=require('node:crypto');
const script=fs.readFileSync(__dirname+'/../web/town-income.js','utf8');
const origin=Date.parse('2026-01-05T06:59:59.000Z');
function fixture(state={coins:0},crypto=webcrypto){
 let now=origin,alive=true,parts=[];
 const data={who:'example-driver',stamp:now,failed:false,list:[]},notes=[];
 const w={data,crypto,TextEncoder,Date:class extends Date{static now(){return now}}};
 w.window=w;vm.createContext(w);
 vm.runInContext('let ME,lastRideLoad,rideLoadFailed,records;window.load=()=>{ME={user:{id:data.who}};lastRideLoad=data.stamp;rideLoadFailed=data.failed;records=data.list};load()',w);
 vm.runInContext(script,w);
 const api=w.TNIncome.create(state,{alive:()=>alive,modal(name,...els){parts=els},
   text:textContent=>({style:{},textContent}),persist:msg=>notes.push(msg)});
 return {api,state,data,notes,w,show:()=>parts.map(p=>p.textContent).join('\n'),
   save:()=>JSON.parse(JSON.stringify(state)),leave(){alive=false},
   tick(ms){now+=ms;return api.refresh(now)},
   load(list,opts={}){Object.assign(data,{list,failed:false,stamp:now},opts);w.load();return api.refresh(now)}}
}
const row=(id,fare=1500,plus={})=>Object.freeze({
 id,user_id:'example-driver',date:'2026-01-04',made:new Date(origin-12000).toISOString(),fare,...plus
});
test('Real business dates roll at 16 JST only once. Ignore other users and duplicate rows',async()=>{
 const t=fixture();
 const a=row('sample-A',3456),b=row('sample-B',1800),other=row('other',99999,{user_id:'someone-else'});
 await t.load(Object.freeze([a,a,b,other,row('old',7000,{date:'2026-01-02'})]));
 await t.api.open();
 assert.match(t.show(),/今日の売上　01\/04　2件　¥5,256/);
 assert.match(t.show(),/01\/02　1件　¥7,000/);
 assert.doesNotMatch(t.show(),/99,999|other|sample|driver/);
 assert.equal(t.state.coins,0);assert.equal(t.notes.filter(Boolean).length,0);
 await t.tick(1000);
 assert.match(t.show(),/今日の売上　01\/05　0件　¥0/);
 assert.match(t.show(),/01\/04　2件　¥5,256/);
 const saved=JSON.stringify(t.save());
 assert.doesNotMatch(saved,/sample|old|driver|3456,|2026-|fare|made|user_id|¥/);
 assert.equal(t.state.income.used.length,3)
});
test('A grouped payment includes simultaneous LINE and manual records. No replay after edits, reload or removal',async()=>{
 const t=fixture({coins:30});
 const a=row('sample-one'),b=row('sample-two',6300,{source:'LINE'}),c=row('sample-three',900);
 await t.load([a]);
 await Promise.all([t.load([b,b,c,a]),t.tick(1),t.tick(1)]);
 assert.equal(t.state.coins,56);assert.equal(t.notes.filter(Boolean).length,1);
 assert.match(t.notes.at(-1),/新規 2件　＋26枚/);
 const restored=fixture(t.save());
 await restored.load([c,b,a]);await restored.api.open();
 assert.match(restored.show(),/新規 2件　＋26枚/);
 await restored.load([]);
 await restored.load([a,c,row('sample-two',30000)]);
 assert.equal(restored.state.coins,56);assert.equal(restored.notes.filter(Boolean).length,0);
 await restored.load([c,row('sample-four',90000)]);
 assert.equal(restored.state.coins,116);
 assert.doesNotMatch(JSON.stringify(restored.save()),/example|sample|90000|30000|6300,|LINE|2026-/)
});
test('Null fares and conflicts are explicit, pending bonuses settle once without repricing edits',async()=>{
 const t=fixture();
 const a=row('sample-A',null),b=row('sample-B',null),c=row('sample-C',3200);
 await t.load([a]);await t.api.open();
 assert.match(t.show(),/金額未確定/);assert.doesNotMatch(t.show(),/¥0/);
 await t.load([row('sample-A',9500),b,c,row('sample-C',6000)]);
 assert.equal(t.state.coins,20);assert.match(t.show(),/参考値/);
 await t.load([row('sample-A',9500),row('sample-B',8100),c]);
 assert.equal(t.state.coins,31);assert.match(t.show(),/金額確定 2件　＋11枚/);
 await t.load([row('sample-B',20000),row('sample-C',10000)]);
 assert.equal(t.state.coins,31)
});
test('Stale, failed and missing loads cannot start the ledger or award coins',async()=>{
 const t=fixture(),a=row('A'),b=row('B');
 await t.load([a],{stamp:0});await t.api.open();
 assert.match(t.show(),/確認できません/);assert.equal(t.state.income,null);
 await t.load([a],{stamp:origin-300001});assert.match(t.show(),/参考値/);assert.equal(t.state.income,null);
 await t.load([a]);await t.load([a,b],{failed:true});assert.equal(t.state.coins,0);assert.match(t.show(),/失敗/);
 await t.load([a,b]);assert.equal(t.state.coins,11);
 await t.tick(300001);assert.match(t.show(),/参考値/);
 await t.load([a,b],{who:'different'});assert.doesNotMatch(t.show(),/¥3,000/);
 assert.equal(t.state.coins,11)
});
test('Overlapping loads and account switch during hashing cannot commit stale credits',async()=>{
 const t=fixture();
 const a=row('A'),b=row('B'),c=row('C');
 await t.load([a]);
 await Promise.all([t.load([a,b]),t.load([a,c])]);
 assert.equal(t.state.coins,11);assert.equal(t.notes.filter(Boolean).length,1);
 const pending=t.load([a,b,c]);
 t.leave();await pending;
 assert.equal(t.state.coins,11);
 const u=fixture(t.save());const p=u.load([a,b,c]);
 u.load([a,b,c],{who:'replaced'});await p;
 assert.equal(u.state.coins,11)
});
test('Failure to hash pauses safely, malformed saves cannot grant funds and fresh reads retry',async()=>{
 const t=fixture({coins:5,income:{v:1,gate:1,used:['raw-id'],log:['raw text']}},{});
 assert.equal(t.state.income,null);
 await t.load([row('A')]);await t.api.open();assert.match(t.show(),/保留/);
 assert.equal(t.state.coins,5);assert.equal(t.state.income,null);
 t.w.crypto=webcrypto;
 await t.load([row('A')]);assert.equal(t.state.coins,5);
 await t.load([row('A'),row('B')]);assert.equal(t.state.coins,16)
});
test('Long histories use bounded saves; older IDs stay settled and later registrations can be backdated',async()=>{
 const t=fixture(),made=new Date(origin-10*86400000).toISOString();
 const history=Array.from({length:3100},(_,i)=>row('past-'+i,2000,{date:'2025-12-25',made}));
 const first=row('anchor');
 await t.load([...history,first]);
 assert.equal(t.state.coins,0);assert.ok(JSON.stringify(t.state.income).length<120000);
 await t.load([]);
 await t.load([first,row('past-0'),row('added',2500,{date:'2025-12-29'})]);
 assert.equal(t.state.coins,12);
 await t.load(history);
 assert.equal(t.state.coins,12);
 assert.ok(t.state.income.used.length<=3072)
});
test('A previously missing fare settles after later registrations move the checkpoint',async()=>{
 const t=fixture();
 await t.load([]);const a=row('A',null);await t.load([a]);
 assert.equal(t.state.coins,10);await t.tick(10*86400000);
 const b=row('B',500,{made:new Date(origin+10*86400000).toISOString()});
 await t.load([a,b]);assert.equal(t.state.coins,20);
 await t.load([row('A',7300),b]);assert.equal(t.state.coins,27);
 await t.load([row('A',7300),b]);assert.equal(t.state.coins,27)
});
