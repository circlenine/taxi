'use strict';
// Exercise the web app's location hook offline. No network, account or real GPS.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../web/shift.js'), 'utf8');

function fixture(state, previousDenial=false) {
  const requests=[], watches=[], cleared=[], fixes=[];
  const storage = new Map([['taxinote.location.asked.v2','1'],['pos','old']]);
  if(previousDenial)storage.set('taxinote.location.denied.v1','1');
  const permission = Object.assign(new EventTarget(), {state});
  const app={hidden:false};
  const document=Object.assign(new EventTarget(),{
    hidden:false, body:{dataset:{}}, getElementById:id=>id==='app'?app:{}
  });
  let now=Date.UTC(2026,11,31);
  const noop=()=>{};
  const s={
    document,window:new EventTarget(), Date:{now:()=>now}, setTimeout,clearTimeout,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,x)=>storage.set(k,x),removeItem:k=>storage.delete(k)},
    sessionStorage:{getItem:()=>'1'},
    navigator:{
      permissions:state?{query:async()=>{if(state==='unsupported')throw Error('unsupported');return permission;}}:undefined,
      geolocation:{
        getCurrentPosition:(ok,fail,options)=>requests.push({ok,fail,options}),
        watchPosition:(ok,fail,options)=>watches.push({ok,fail,options})-1,
        clearWatch:id=>cleared.push(id)
      }
    },
    tab:'in', bnPos:null, bnPosState:'none', bnPermissionOK:false, bnPosAt:0, bnPosAcc:0,
    BN_POS_KEY:'pos',BN_ASK_KEY:'asked',bnWatchId:null,
    bnAsk:noop,bnSyncWatch_:noop,bnGeoControl_:noop,bnPosFresh_:noop,bnDrawMap_:noop,
    bnPosLoad:()=>{s.bnPosState='cached';}, bnTick:noop,refreshDriveSky_:noop,
    bnPosRough_:()=>s.bnPosState!=='ok'||s.bnPosAcc>450||now-s.bnPosAt>600000,
    bnAcceptPos_:p=>{
      fixes.push(p);s.bnPermissionOK=true;s.bnPosState='ok';
      s.bnPos=p.coords;s.bnPosAt=p.timestamp;s.bnPosAcc=p.coords.accuracy;
    },
    paneSet:noop,paneFb:noop
  };
  vm.runInNewContext(source,s);
  s.window.tnShiftReady();
  return {s,app,requests,watches,cleared,fixes,storage,
    fix:(age=0,accuracy=8)=>({timestamp:now-age,coords:{latitude:34.7,longitude:135.5,accuracy}}),
    advance:ms=>{now+=ms;},
    state:value=>{permission.state=value;permission.dispatchEvent(new Event('change'));},
    show:()=>s.window.dispatchEvent(new Event('pageshow')),
    visible:value=>{document.hidden=!value;document.dispatchEvent(new Event('visibilitychange'));}
  };
}
const turn=()=>new Promise(resolve=>setImmediate(resolve));

for(const status of ['granted','prompt',undefined,'unsupported']){
  test('auto-fix on first render and return despite old asked flags: '+status,async()=>{
    const {s,requests,watches,cleared,fixes,fix,visible,show}=fixture(status);
    s.bnSyncWatch_();s.bnPosLoad();s.bnAsk(false);show();
    await turn();
    assert.equal(requests.length,1);
    assert.equal(requests[0].options.maximumAge,0);
    requests[0].ok(fix());
    s.bnPosLoad();s.bnSyncWatch_();show();
    assert.equal(s.bnPosState,'ok');
    assert.equal(watches.length,1);
    assert.equal(s.bnGeoControl_(),'');
    visible(false);
    assert.deepEqual(cleared,[0]);
    watches[0].ok(fix());
    assert.equal(fixes.length,1);
    visible(true);show();
    await turn();
    assert.equal(requests.length,2);
    requests[1].ok(fix());
    watches[0].fail({code:1});
    assert.equal(watches.length,2);assert.equal(s.bnPosState,'ok');
    s.tab='g';s.bnSyncWatch_();assert.deepEqual(cleared,[0,1]);
    s.tab='in';s.bnSyncWatch_();await turn();
    assert.equal(requests.length,3);
  });
}
test('no GPS before login, off the record page, or after hiding mid-request',async()=>{
  const {s,app,show,visible,requests,fix,fixes}=fixture('prompt');
  app.hidden=true;show();await turn();assert.equal(requests.length,0);
  app.hidden=false;s.tab='g';show();await turn();assert.equal(requests.length,0);
  s.tab='in';s.bnSyncWatch_();await turn();
  visible(false);requests[0].ok(fix());assert.equal(fixes.length,0);
  visible(true);await turn();assert.equal(requests.length,2);
});
test('permission refusal blocks automated retries until permission changes',async()=>{
  const {s,requests,watches,cleared,fix,state,storage,visible}=fixture('denied');
  await s.bnAsk(false);visible(false);visible(true);await turn();
  assert.equal(requests.length,0);
  assert.match(s.bnGeoControl_(),/許可/);
  assert.equal(storage.has('pos'),false);
  state('granted');await turn();
  assert.equal(requests.length,1);requests[0].ok(fix());
  assert.equal(watches.length,1);
  state('denied');assert.deepEqual(cleared,[0]);
  watches[0].ok(fix());assert.equal(s.bnPos,null);
});
test('explicit refusal survives reopening without Permissions API, manual retry remains available',async()=>{
  const {s,storage,requests,visible}=fixture();
  await s.bnAsk(false);requests[0].fail({code:1});visible(false);visible(true);await turn();
  assert.equal(requests.length,1);assert.equal(storage.get('taxinote.location.denied.v1'),'1');
  const again=fixture(undefined,true);
  await again.s.bnAsk(false);assert.equal(again.requests.length,0);
  await again.s.bnAsk(true);again.requests[0].ok(again.fix());
  assert.equal(again.s.bnPosState,'ok');
});
test('stale fixes and temporary failures recover without rapid polling',async()=>{
  const {s,advance,requests,fix,fixes,watches}=fixture('granted');
  await s.bnAsk(false);requests[0].fail({code:3});
  advance(29000);s.bnPosFresh_();await turn();assert.equal(requests.length,1);
  advance(1000);s.bnPosFresh_();await turn();requests[1].ok(fix(90000));
  assert.equal(fixes.length,0);
  advance(30000);s.bnPosFresh_();await turn();requests[2].ok(fix(0,600));
  assert.match(s.bnGeoControl_(),/精度/);
  watches[0].ok(fix());assert.equal(s.bnGeoControl_(),'');
  advance(600001);s.bnPosFresh_();await turn();assert.equal(requests.length,4);
});
