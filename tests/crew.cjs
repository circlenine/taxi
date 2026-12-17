'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const c=require('../web/crew.js');
const now=Date.parse('2026-12-17T06:59:59+09:00');
const start=()=>c.initial(8,now);
function row(id){
 return {id:String(id),date:'2026-12-16',place:'駅前',user_id:'demo',wait:0,made:new Date(now).toISOString()};
}
function snapshot(s,preview){return c.snapshot(s,c.crew[0],8,[],'',preview);}
test('six profiles, including both names and narrow kana, choose their correct cars',()=>{
 assert.deepEqual(c.crew.map(({name,plate})=>[name,plate]),[
  ['ダイスケ','4556'],['シュン','1364'],['カイト','7143'],
  ['アナル','5689'],['ジンキチ','773'],['ポンコツ','855']
 ]);
 assert.equal(c.member('ｼﾞﾝ'),c.crew[4]);
 for(const [i,alias] of ['ﾀﾞｲｽｹ','しゅん','ｶｲﾄ','ｱﾅﾙ','ジンキチ','まーく'].entries()){
  assert.equal(c.member(alias),c.crew[i]);
  assert.match(c.crew[i].plate,/^\d{3,4}$/);
 }
 assert.equal(c.member('ﾎﾟﾝｺﾂ'),c.member('マーク'));
});
test('first snapshot, others, edits, deletion, LINE retries and level re-awards',()=>{
 const s=start(),prepare=rows=>c.prepare(rows,'demo');
 const r={...row(2),source_key:'retry'};
 c.advance(s,prepare([row(1)]),8,now);assert.equal(s.points,10000);
 const list=[{...row(3),user_id:'other'}, {...row(4),method:'離脱'},row(1),r];
 const delta=c.advance(s,prepare(list),10,now);
 assert.equal(delta.rides,100);assert.equal(delta.level,200);assert.equal(delta.quests,30);
 c.advance(s,[],7,now);c.advance(s,prepare([{...r,id:'5'},row(1),{...r,place:'東口'}]),10,now);
 assert.equal(s.points,10330);
});
test('07:00 JST rollover keeps prior earnings and a stale completion cannot earn points',()=>{
 const s=start();const old=c.dayAt(now);assert.equal(old,'2026-12-16');assert.equal(c.dayAt(now+1000),'2026-12-17');
 c.advance(s,[],8,now);
 s.points+=30;s.daily.finishes=1;s.daily.paid.push('finish');
 s.owned.push('hat-1');s.slots.hat='hat-1';s.stamps=3;
 c.advance(s,null,8,now,true);
 assert.equal(s.points,10030);
 assert.equal(snapshot(s).quests.some(q=>q.id==='finish'),false);
 c.advance(s,null,8,now+1000,true);
 assert.equal(s.daily.day,'2026-12-17');assert.equal(s.points,10030);
 assert.deepEqual(s.daily.paid,[]);assert.equal(s.daily.finishes,0);
 c.advance(s,null,8,now,true);assert.equal(s.points,10030);
 assert.equal(snapshot(s).driver.gear.hat.id,'hat-1');assert.equal(s.stamps,3);
 const ride={...row(2),made:new Date(now+1000).toISOString()};
 c.advance(s,c.prepare([ride],'demo'),8,now+1000);
 assert.equal(s.points,10160);assert.deepEqual(s.daily.paid,['ride']);
});
test('all paid draws are reachable at the stated rarity; duplicates are refunded once',()=>{
 const s=start(), seen=new Set();
 for(let i=0;i<100;i++)for(let j=0;j<100;j++){
  const vals=[(i+.5)/100,(j+.5)/100];const pick=c.draw(()=>vals.shift());seen.add(pick.id);
  assert.equal(pick.tier,i<55?1:i<82?2:i<94?3:i<99?4:5);
 }
 assert.deepEqual(seen,new Set(c.catalog.filter(x=>!x.free).map(x=>x.id)));
 assert.equal(c.act(s,[],'draw',null,()=>0).duplicate,false);
 assert.equal(c.act(s,[],'draw',null,()=>0).duplicate,true);assert.equal(s.points,9830);
 s.points=99;assert.equal(c.act(s,[],'draw').ok,false);assert.equal(s.points,99);
});
test('try-on never spends or equips, the draw charges once and equipment can be removed',()=>{
 const s=start(), x=c.catalog.find(x=>x.slot==='wing');
 assert.ok(snapshot(s,x.id).driver.stats.speed>50);assert.deepEqual(s.slots,{});assert.equal(s.points,10000);
 assert.equal(c.act(s,[],'equip',x.id).ok,false);
 assert.equal(c.act(s,[],'buy',x.id).ok,false);
 const pool=snapshot(s).draws.find(d=>d.id==='parts').items.filter(i=>i.tier===x.tier);
 const vals=[0,(pool.findIndex(i=>i.id===x.id)+.5)/pool.length];
 assert.equal(c.act(s,[],'draw','parts',()=>vals.shift()).item.id,x.id);
 assert.equal(s.slots.wing,undefined);
 assert.ok(c.act(s,[],'equip',x.id).ok);
 assert.equal(s.points,9900);assert.ok(snapshot(s).driver.stats.speed>50);
 c.act(s,[],'equip',x.id);assert.equal(snapshot(s).driver.stats.speed,50);
});
test('only earned trophies are wearable; revoked trophy and unsafe plate are refused',()=>{
 const s=start(),cups=c.trophies([{k:'n',on:true,t:'gold',n:'実績'},{k:'m',on:false}]);
 assert.equal(cups.length,1);assert.equal(c.act(s,cups,'equip','cup-m').ok,false);
 assert.ok(c.act(s,cups,'equip','cup-n').ok);assert.equal(snapshot(s).driver.gear.trophy,undefined);
 assert.ok(c.act(s,[],'plate','０８５').ok);assert.equal(snapshot(s).driver.plate,'085');
 for(const plate of ['','-1','12x','<a>','12345'])assert.equal(c.act(s,[],'plate',plate).ok,false);
 c.act(s,[],'resetPlate');assert.equal(snapshot(s).driver.plate,c.crew[0].plate);
});
