'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/town-garden.js','utf8'),{window});
const G=window.TNGarden,now=Date.parse('2027-01-01T00:00:00+09:00');
const chooseLast=()=>.999999;
const fresh=()=>G.restore(null,now,5);
const copy=x=>JSON.parse(JSON.stringify(x));

test('Each founding driver starts with their own cab, two other ripe models and two growing pots',()=>{
  for(let me=0;me<6;me++){
    const g=G.restore(undefined,now,me);
    assert.equal(g.beds[2].id,me);
    assert.deepEqual(Array.from(g.beds,b=>G.left(b,now)),[0,11,0,26,0]);
    assert.equal(G.known(g),0);assert.equal(g.star,-1);
    for(let i=0;i<5;i++)for(const y of [53,65,113,146])assert.equal(G.hit(G.center(i),y),i);
  }
  for(const pos of [[-1,90],[384,90],[44,180],[44,30],[NaN,100]])assert.equal(G.hit(...pos),-1);
});

test('Watering halves the remaining time once. A saved pot matures offline, exactly once at its deadline',()=>{
  const g=fresh();
  assert.equal(G.water(g,2,now),false);
  assert.equal(G.water(g,1,now+1000),true);
  assert.equal(g.beds[1].until,now+6000);
  assert.equal(G.water(g,1,now+1500),false);
  const saved=copy(g),resumed=G.restore(saved,now+5999,5);
  assert.equal(G.left(resumed.beds[1],now+5999),1);
  assert.equal(G.gather(resumed,[1],now+5999,'city').length,0);
  const result=G.gather(resumed,[1,1,1],now+6000,'city');
  assert.equal(result.length,1);assert.equal(result[0].coins,8);
  assert.equal(resumed.beds[1].water,false);
  assert.equal(G.left(resumed.beds[1],now+6000),95);
  const later=now+30*86400000;
  const reopened=G.restore(copy(resumed),later,5);
  assert.equal(G.gather(reopened,[0,1,2,3,4],later,'city').length,5);
  assert.equal(G.gather(reopened,[0,1,2,3,4],later,'city').length,0);
  assert.equal(G.total(reopened),6);
});

test('A set bonus pays once, even when identical cabs mature in the same sweep',()=>{
  const g=fresh();
  g.counts.fill(1,0,5);
  g.beds[0].id=5;g.beds[2].id=5;
  const batch=G.gather(g,[-1,0,0,2,5,1,'2'],now,'city');
  assert.deepEqual(Array.from(batch,r=>[r.first,r.complete,r.coins]),[[true,true,38],[false,false,2]]);
  assert.equal(G.completed(g,0),true);
  assert.equal(G.total(g),7);assert.equal(G.known(g),6);
});

test('Special cabs unlock at cumulative harvest counts 5, 12 and 24, independently of location permission',()=>{
  for(const [amount,id] of [[4,11],[5,18],[11,18],[12,22],[23,22],[24,23]]){
    const g=fresh();
    g.counts[0]=amount-1;
    if(amount%3===0){
      // No milestone should force an arbitrary locked model.
      g.counts[0]=0;
      for(let i=0;i<amount-1;i++)g.counts[i]=1;
    }
    G.gather(g,[4],now,'city',chooseLast);
    assert.equal(G.total(g),amount);
    assert.equal(g.beds[4].id,id,'unlock at '+amount);
  }
  const g=fresh();
  let time=now;
  for(let i=0;i<90&&G.known(g)<24;i++){
    G.gather(g,[0,1,2,3,4],time,undefined,()=>0);
    time+=360000;
  }
  assert.equal(G.known(g),24);
  for(let i=0;i<4;i++)assert.ok(G.completed(g,i));
});

test('Restoring bounds malformed fields, caps clock rollback and keeps only owned favorites',()=>{
  const g=fresh();g.star=5;
  g.counts[1]=-2;g.counts[2]='2';g.counts[3]=Infinity;
  g.beds[0]={id:99,until:now,water:true};g.beds[1].until=now+86400000;
  const next=G.restore(g,now,5);
  assert.equal(G.total(next),0);assert.equal(next.star,-1);
  assert.equal(G.left(next.beds[1],now),95);
  assert.equal(next.beds[0].water,false);
  assert.equal(G.gather(next,[0],now,'city').length,0);
  next.counts[5]=4;next.star=5;
  assert.deepEqual(copy(G.restore(copy(next),now,5)),copy(next));
});
