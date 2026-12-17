// Synthetic coordinates and in-memory storage only. The test sandbox has
// neither navigator.geolocation nor access to a network, ledger or real clock.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../web/drive-log.js'),'utf8');
const key='tn.free.path.v1.a';
function fixture(){
  let time=1800000000000,received=0;
  const handlers={},db=new Map();
  const localStorage={
    getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,String(v)),removeItem:k=>db.delete(k)
  };
  const on=(event,callback)=>{handlers[event]=callback};
  const document={hidden:false,documentElement:{classList:{contains:()=>false}},addEventListener:on};
  const c={Date:{now:()=>time},document,localStorage,tab:'in',addEventListener:on,
    accountKey_:k=>k+'.'+c.ME.user.id,ME:{user:{id:'a'}},bnAcceptPos_(){received++;return 'ok'}};
  c.window=c;
  vm.runInNewContext(code,c);
  const log=c.TNDriveLog.open();
  function fix(seconds,lo,changes={},age=0){
    time+=seconds*1000;
    const coords={latitude:12.34567,longitude:lo,speed:null,accuracy:6.2,...changes};
    assert.equal(c.bnAcceptPos_({coords,timestamp:time-age}),'ok');
  }
  return {log,c,fix,db,handlers,points:()=>JSON.parse(db.get(key)||'[]'),
    received:()=>received,now:()=>time,advance:ms=>time+=ms};
}
test('no persistence before opt-in, hidden, during tour, on other pages or after opt-out',()=>{
  const {c,log,fix,db,points,handlers,received}=fixture();
  fix(0,1);assert.equal(db.size,0);assert.equal(log.enabled,false);
  assert.ok(log.toggle(true));fix(10,1.000734);
  const saved=points();
  assert.deepEqual([saved.at(-1).la,saved.at(-1).lo],[12.3457,1.0007]);
  c.document.hidden=true;handlers.visibilitychange();fix(4,1.001);
  c.document.hidden=false;c.tab='map';fix(4,1.002);
  c.tab='in';c.document.documentElement.classList.contains=()=>true;fix(4,1.003);
  c.document.documentElement.classList.contains=()=>false;
  assert.ok(log.toggle(false));fix(4,1.004);
  assert.deepEqual(points(),saved);assert.equal(received(),6);
  assert.ok(log.erase());assert.equal(db.size,0);
});
test('previous account cannot read, toggle or clear a different user’s trace',()=>{
  const {c,log,fix,db}=fixture();
  log.toggle(true);fix(0,1);fix(5,1.0003);
  const original=db.get(key);assert.equal(log.trips.length,1);
  c.ME.user.id='b';const next=c.TNDriveLog.open();
  assert.equal(next.enabled,false);assert.equal(log.trips.length,0);
  next.toggle(true);fix(5,2);fix(5,2.0003);
  assert.equal(next.trips[0].points[0].lo,2);
  assert.equal(log.erase(),false);assert.equal(log.toggle(false),false);
  assert.ok(next.erase());assert.equal(db.get(key),original);
});
test('missing intervals show only separate endpoint previews, never measured turns',()=>{
  const {log,fix,handlers}=fixture();
  log.toggle(true);fix(0,2);fix(8,2.0004);
  handlers.pagehide();fix(8,2.001);fix(8,2.0014);
  fix(95,2.002);fix(10,2.0025);fix(4,2.3);
  assert.deepEqual(Array.from(log.trips,t=>t.gap),[true,false,true,false,true,false]);
  assert.ok(log.trips.every(t=>t.points.length===2));
});
test('movement detection runs without recording, including missing speed, and releases after stable fixes',()=>{
  const {log,fix,db}=fixture();
  fix(0,2,{speed:4});assert.equal(log.moving,true);
  fix(1,2,{speed:0});fix(7,2);assert.equal(log.moving,true);
  fix(2,2);assert.equal(log.moving,false);
  fix(4,2.0004);assert.equal(log.moving,true);
  assert.equal(db.size,0);
});
test('poor or stale GPS, impossible coordinates and stationary noise do not create a trip',()=>{
  const {log,fix,points}=fixture();
  log.toggle(true);fix(0,1);fix(4,1.00002);fix(6,1.00001);
  fix(1,2,{},61000);fix(1,3,{},-4000);fix(1,4,{accuracy:150});
  fix(1,NaN);fix(1,190);fix(1,2,{latitude:-92});
  assert.equal(points().length,1);assert.equal(log.trips.length,0);
});
test('retain at most 2,400 points, clear expired points without touching rides',()=>{
  const {log,db,now,advance,points,fix}=fixture();
  log.toggle(true);
  db.set('rides','untouched');
  db.set(key,JSON.stringify(Array.from({length:2402},(_,i)=>({
    t:now()-(2402-i)*4000,la:12,lo:1+i/10000,acc:5,cut:false}))));
  assert.equal(log.trips[0].points.length,2400);
  fix(5,2);assert.equal(points().length,2400);
  advance(86400000);assert.equal(log.trips.length,0);assert.ok(!db.has(key));
  assert.equal(db.get('rides'),'untouched');
});
test('erased coordinates cannot be restored by switching recording off and on',()=>{
  const {log,fix,points}=fixture();
  log.toggle(true);fix(0,1);fix(5,1.0003);
  assert.ok(log.erase());log.toggle(false);log.toggle(true);
  assert.equal(points().length,0);
});
test('deleting history in another tab invalidates the in-memory point',()=>{
  const {log,fix,points,db,handlers}=fixture();
  log.toggle(true);fix(0,1);
  db.delete(key);handlers.storage({key,newValue:null});
  log.toggle(false);log.toggle(true);
  assert.equal(points().length,0);
});
test('a storage failure cannot stop normal location updates',()=>{
  const {c,log,fix,received}=fixture();
  log.toggle(true);c.localStorage.setItem=()=>{throw new Error('quota exceeded')};
  fix(0,2);assert.equal(log.problem,true);
  assert.equal(received(),1);assert.equal(log.trips.length,0);
});
