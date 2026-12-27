'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const script = readFileSync(join(__dirname,'../web/track.js'),'utf8');

// The compact slot must not wait for rides, TNCrew, a storage lock or a private invitation.
function page({linked=false,crew=false}={}){
  const app={hidden:true},mounts=[],observers=new Map(),order=['alerts','ridesStatus','panesTop'];
  const lane={
    querySelector:()=>null,
    before(node){
      assert(!order.includes(node.id));
      order.splice(order.indexOf('panesTop'),0,node.id);node.isConnected=true;
    }
  };
  const document={
    getElementById:id=>({app,panesTop:lane}[id]),
    addEventListener(){},
    createElement:()=>({style:{},remove(){order.splice(order.indexOf(this.id),1);this.isConnected=false}})
  };
  const context={
    document,ME:null,tab:'in',records:[],names:{},lastRideLoad:0,rideLoadFailed:false,
    MutationObserver:class{
      constructor(cb){this.cb=cb}
      observe(node){observers.set(node,this.cb)}
    },
    window:{
      TNFreeDrive:{mount(node,settings){
        assert(settings.current());
        const result={node,settings,destroyed:false,destroy(){this.destroyed=true}};
        mounts.push(result);return result;
      }},
      TNCarSlot:{offered(){if(linked==='denied')throw Error('storage unavailable');return linked}},
      addEventListener(){}
    },
    bannerCard(){return '<div class="bncard"><div id="tnRace"></div><div id="tnReward"></div><div class="bnwx"></div></div>'},
    syncRides_:async()=>{},bnPlate_:null,bannerSvg:null,bnDrawMap_:null,refreshDriveSky_:null,
    setInterval(){},accountKey_:key=>key+'.'+context.ME.user.id,
    navigator:{locks:{request(){return new Promise(()=>{})}}},
    troAll:()=>[],troLv:()=>({lv:1})
  };
  if(crew)context.window.TNCrew={member:()=>({id:'crew',name:'member'}),trophies:()=>[],prepare:()=>[]};
  vm.runInNewContext(script,context);
  return {context,mounts,order,
    login(id='one'){
      const abort=new AbortController();
      context.ME={user:{id},accountSignal:abort.signal};
      app.hidden=false;
      observers.get(app)();
      return abort;
    },
    render(page='in'){context.tab=page;observers.get(lane)()}
  };
}

test('records display the cabinet after login and below alerts even without game data',()=>{
  for(const linked of [false,'denied']){
    const p=page({linked});
    assert.equal(p.mounts.length,0);
    p.login();
    assert.equal(p.mounts.length,1);
    assert.equal(p.mounts[0].settings.slot?.key,linked==='denied'?undefined:'tn.slot.one');
    assert.deepEqual(p.order,['alerts','ridesStatus','tnRace','panesTop']);
    const markup=p.context.bannerCard();
    assert.doesNotMatch(markup,/id="tnRace"/);
    assert.match(markup,/tnReward/);
    assert.match(markup,/bnwx/);
  }
});
test('private game persists through record refreshes, slow saves and outages, but not other tabs',async()=>{
  const p=page({linked:true,crew:true});
  p.login();
  const first=p.mounts[0];
  assert.equal(first.settings.slot.key,'tn.slot.one');
  p.context.lastRideLoad=1;
  p.render();await p.context.syncRides_();
  p.context.rideLoadFailed=true;p.render();
  assert.equal(p.mounts.length,1);assert(first.settings.slot.current());
  p.render('map');
  assert(first.destroyed);assert(!first.settings.slot.current());
  assert(!p.order.includes('tnRace'));
  p.render();
  assert.equal(p.mounts.length,2);
  assert(!first.settings.slot.current());assert(p.mounts[1].settings.slot.current());
});
test('logout and identity changes immediately invalidate the previous slot',()=>{
  const p=page({linked:true});
  p.login();
  const first=p.mounts[0],abort=p.login('two');
  assert(!first.settings.slot.current());assert(first.destroyed);
  assert.equal(p.mounts[1].settings.slot.key,'tn.slot.two');
  abort.abort();
  assert(p.mounts[1].destroyed);assert(!p.mounts[1].settings.slot.current());
  p.render();assert(!p.order.includes('tnRace'));
});
