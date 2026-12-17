// Economy tests use the same pool descriptions as the garage and deterministic RNG.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../web/crew.js');
const now=Date.parse('2026-12-17T08:00:00+09:00');
const fresh=()=>api.initial(8,now);
const cups=api.trophies([{on:true,t:'gold',k:'fixture',n:'記録達成'}]);
const snapshot=(s,item)=>api.snapshot(s,api.crew[0],8,cups,'',item);
const ids=items=>items.map(i=>i.id).sort();
const all=api.catalog.filter(x=>!x.free);
const free=api.catalog.filter(x=>x.free);
const isFace=x=>['hat','mask','glasses','earrings'].includes(x.slot);
const expected={
  all,body:all.filter(x=>x.slot==='body'),
  parts:all.filter(x=>['wing','wheels','glow','gadget','lamp'].includes(x.slot)||x.slot==='paint'&&x.effect),
  face:all.filter(isFace)
};
function roll(pool,item){
  const subset=pool.items.filter(x=>x.tier===item.tier);
  const idx=subset.findIndex(x=>x.id===item.id);
  assert.ok(idx>=0);
  const lower=pool.odds.slice(0,item.tier-1).reduce((s,n)=>s+n,0);
  const draws=[(lower+pool.odds[item.tier-1]/2)/100,(idx+.5)/subset.length];
  return ()=>draws.shift();
}
test('four 100pt draws have disjoint specialist pools, advertised odds and no free paint or trophies',()=>{
  const menus=snapshot(fresh()).draws;
  assert.deepEqual(menus.map(m=>[m.id,m.name]),[
    ['all','全部おまかせガチャ'],['body','車本体ガチャ'],['parts','車パーツガチャ'],['face','顔アクセサリーガチャ']
  ]);
  assert.deepEqual(ids([...expected.body,...expected.parts,...expected.face]),ids(all));
  assert.equal(new Set(ids(all)).size,all.length);
  assert.equal(expected.body.length,50);
  for(const pool of menus){
    assert.deepEqual(ids(pool.items),ids(expected[pool.id]));
    assert.equal(pool.cost,100);assert.equal(pool.refund,30);
    assert.deepEqual(pool.odds,[55,27,12,5,1]);
    assert.equal(pool.odds.reduce((s,n)=>s+n,0),100);
    for(let t=1;t<=pool.odds.length;t++)assert.ok(pool.items.some(i=>i.tier===t));
    for(const entry of pool.items){
      // Test the public API, the actual debit, exact duplicate refunds and stamps.
      const s=fresh(),spin=()=>api.act(s,cups,'draw',pool.id,roll(pool,entry));
      const stamp=Number(pool.id==='all'||pool.id==='body');
      assert.equal(api.draw(roll(pool,entry),pool.id).id,entry.id);
      s.points=100;
      const first=spin();
      assert.ok(first.ok&&!first.duplicate);assert.equal(first.item.id,entry.id);
      assert.deepEqual(s.owned,[entry.id]);assert.deepEqual(s.slots,{});
      assert.equal(s.points,0);assert.equal(snapshot(s).progress,stamp);
      const broke=JSON.stringify(s);
      assert.ok(!spin().ok);assert.equal(JSON.stringify(s),broke);
      s.points=100;
      assert.ok(spin().duplicate);assert.deepEqual(s.owned,[entry.id]);
      assert.equal(s.points,30);assert.equal(snapshot(s).progress,2*stamp);
      assert.ok(api.act(s,cups,'equip',entry.id).ok);assert.equal(s.slots[entry.slot],entry.id);
      assert.ok(api.act(s,cups,'equip',entry.id).ok);assert.deepEqual(s.slots,{});
      assert.equal(s.points,30);
    }
  }
});
test('invalid draw kinds and old buy actions never touch the wallet, inventory or stamps',()=>{
  const s=fresh(), before=JSON.stringify(s);
  for(const kind of ['bad','constructor','__proto__','toString','body-jet',{}]){
    assert.ok(!api.act(s,cups,'draw',kind).ok);
    assert.equal(JSON.stringify(s),before);
  }
  for(const x of api.catalog){
    assert.ok(!api.act(s,cups,'buy',x.id).ok);
    if(!x.free)assert.ok(!api.act(s,cups,'equip',x.id).ok);
    assert.equal(JSON.stringify(s),before);
  }
});
test('ordinary paints are instantly usable at zero balance; premium effects and lamp designs are parts',()=>{
  assert.equal(free.length,72);
  assert.equal(new Set(free.map(x=>x.color)).size,free.length);
  const s=fresh();s.points=0;s.stamps=30;
  for(const paint of free){
    assert.equal(paint.slot,'paint');assert.ok(!paint.effect);
    assert.ok(!api.act(s,cups,'redeem',paint.id).ok);
    assert.ok(api.act(s,cups,'equip',paint.id).ok);
    assert.equal(snapshot(s).driver.paint,paint.color);
    assert.equal(s.points,0);assert.equal(s.stamps,30);
  }
  const lamps=expected.parts.filter(x=>x.slot==='lamp'),paints=expected.parts.filter(x=>x.slot==='paint');
  assert.ok(lamps.length>=15);
  for(const id of ['milight','kankyo','625'])assert.ok(lamps.some(x=>x.style===id));
  assert.equal(new Set(lamps.map(i=>i.style)).size,lamps.length);
  assert.deepEqual(paints.map(i=>i.effect).sort(),
    ['sparkle','galaxy','cyber','aurora','prism','electric','solar','meteor','frost','liquid'].sort());
  for(const item of [...lamps,...paints]){
    assert.ok(!api.act(s,cups,'redeem',item.id).ok);
    assert.ok(!api.act(s,cups,'equip',item.id).ok);
    assert.equal(snapshot(s,item.id).driver.gear[item.slot].id,item.id);
  }
  assert.equal(s.points,0);assert.equal(s.stamps,30);assert.deepEqual(s.owned,[]);
});
test('a pre-stamp garage keeps plate, balance, body, paid paint, face gear, daily quests and saved goal',()=>{
  const old={...fresh(),points:430,plate:'019',top:8,ready:true,owned:['paint-2','hat-1','body-r32'],
    slots:{body:'body-r32',paint:'paint-2',hat:'hat-1'},seen:['old'],goal:'body-jet'};
  delete old.stamps;
  old.daily.rides=1;old.daily.paid=['ride'];
  const before=JSON.stringify(old),state=snapshot(old);
  assert.equal(state.progress,0);assert.equal(state.goal.id,'body-jet');
  assert.equal(state.driver.paint,api.catalog.find(x=>x.id==='paint-2').color);
  assert.equal(state.driver.model,'r32');assert.equal(state.driver.plate,'019');
  assert.equal(state.driver.gear.hat.id,'hat-1');
  assert.equal(JSON.stringify(old),before);
  api.advance(old,[{keys:['old'],made:now}],8,now);
  assert.equal(old.points,430);
  const pool=state.draws.find(d=>d.id==='body');
  const result=api.act(old,cups,'draw','body',roll(pool,pool.items.find(x=>x.id==='body-r32')));
  assert.ok(result.duplicate);assert.equal(old.points,360);assert.equal(old.stamps,1);
  const reloaded=JSON.parse(JSON.stringify(old));
  assert.deepEqual(reloaded.owned,JSON.parse(before).owned);
  assert.deepEqual(reloaded.slots,JSON.parse(before).slots);
  assert.deepEqual(reloaded.daily,JSON.parse(before).daily);
  assert.equal(snapshot(reloaded).progress,1);
  assert.equal(snapshot(reloaded).goal.id,'body-jet');
});
test('mixing draws can earn a chosen model even without a lucky pick; switching the goal is free',()=>{
  const s=fresh(),goal=expected.body.find(i=>i.id==='body-shuttle');
  const state=snapshot(s);
  const draw=kind=>{
    const pool=state.draws.find(d=>d.id===kind);
    return api.act(s,cups,'draw',kind,roll(pool,pool.items.find(i=>i.tier===1)));
  };
  for(let n=0;n<goal.need;n++){
    if(n===1)assert.ok(api.act(s,cups,'goal','body-jet').ok);
    if(n===3)assert.ok(api.act(s,cups,'goal',goal.id).ok);
    assert.ok(draw(n%2===0?'all':'body').ok);
    assert.equal(s.stamps,n+1);
  }
  assert.equal(snapshot(s).goal.id,goal.id);
  assert.ok(!s.owned.includes(goal.id));assert.equal(s.slots.body,undefined);
  const points=s.points;
  assert.ok(api.act(s,cups,'redeem',goal.id).ok);
  assert.equal(s.points,points);assert.equal(s.stamps,0);assert.equal(s.slots.body,goal.id);
  assert.equal(snapshot(s).goal,undefined);
  assert.ok(!api.act(s,cups,'redeem',goal.id).ok);assert.equal(s.points,points);
});
