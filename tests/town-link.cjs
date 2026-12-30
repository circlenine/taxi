'use strict';
// Offline in-memory RPC, two independent sessions, and simulated row changes.
// No production accounts, credentials, network access or ride data.
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const scripts=['town-salon','town-income','town-street','town','town-link'].map(name=>new vm.Script(fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8'),{filename:name}));
const flush=()=>new Promise(r=>setImmediate(r));
const copy=value=>JSON.parse(JSON.stringify(value));
const hero=5,key='local',roster=Array(6).fill(null);
function setup({saved=null,cache,offline=false,heroIndex=hero}={}){
 const values=new Map(),listeners=[],calls=[],handlers={},events=[],timers=new Set();
 if(cache)values.set(key,JSON.stringify(cache));
 let current=true,ms=Date.parse('2026-12-30T20:00:00+09:00'),mount;
 const advance=n=>ms+=n;
 const localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const client={
   channel(){
     const item={on(name,filter,fn){
       assert.equal(name,'postgres_changes');
       assert.deepEqual(copy(filter),{schema:'public',table:'tn_city_live',event:'*'});
       this.receive=fn;return this
     },subscribe(status){this.status=status;status('SUBSCRIBED')}};
     listeners.push(item);return item
   },
   removeChannel(sub){sub.removed=true;sub.status('CLOSED')},
   rpc(name,{action,packet}){
     assert.equal(name,'tn_city_v1');
     return {abortSignal:async signal=>({data:await call(action,packet,signal),error:null})}
   }
 };
 const entry={hero:heroIndex,roster,offline,saved};
 async function call(action,packet,signal){
   calls.push({action,packet:packet&&copy(packet)});
   if(handlers[action])return handlers[action](packet,signal);
   if(action==='open')return entry;
   if(action==='near')return [];
   if(action==='save')return {revision:packet.revision+1};
   return true
 }
 const callbacks={vote:i=>events.push('v'+i),wave:i=>events.push('w'+i)};
 const ME={accountSignal:new AbortController().signal};
 const document={createElement:()=>({append(){},replaceChildren(...xs){this.nodes=xs},remove(){this.removed=true}})};
 const window={
   ME,document,db:client,accountKey_:()=>key,
   localStorage,Date:class extends Date{static now(){return ms}},AbortController,
   setTimeout(fn){timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)},
   TNCommunity:{mount(h,k,on,link){mount={link,update(on){this.active=on},destroy(){this.destroyed=true}};return mount}}
 };
 window.window=window;vm.createContext(window);
 scripts.forEach(script=>script.runInContext(window));
 const link=window.TNCityLink.connect(client,call,entry,key,()=>current);
 const state=window.TNTown.restore(link.initial,ms);
 state.selected=heroIndex;state.house={room:1,vehicle:0,notes:['only me'],pin:'only me'};
 const game={frame:()=>({table:-1,target:-1,ticket:'',reply:'',moves:[],internal:'only me'})};
 function frame(extra={},i=1){return {hero:i,stamp:new Date(ms).toISOString(),frame:{auto:false,x:200,y:178,area:'home',walk:true,dir:-1,style:[1,2],session:17,seq:1,...extra}}}
 return {window,entry,link,state,frame,values,listeners,calls,handlers,events,timers,advance,
   tick:()=>link.tick(state,game,state.area,.1,callbacks),
   sync:force=>link.save(window.TNTown.serialize(state),force),stop:()=>{current=false},
   local:()=>JSON.parse(values.get(key)),draw:()=>mount}
}
test('Only game progress is synchronized. Private board text, unrecognized room fields and raw activity never leave the device.',async()=>{
 const a=setup();a.link.setActive(true);
 Object.assign(a.state.house,{cashSale:'only me',staff:'only me'});
 a.state.income={id:'only me',fare:'only me'};a.state.people[1].account='only me';
 a.state.coins=334;a.state.auto=false;a.tick();a.sync(true);await flush();
 const remote=a.calls.find(c=>c.action==='save').packet.progress;
 assert.equal(remote.coins,334);assert.deepEqual(remote.house,{room:1,vehicle:0});
 assert.ok(!JSON.stringify(a.calls).includes('only me'));assert.equal(remote.income,null);
 assert.equal(JSON.stringify(a.local().house.notes),'["only me"]');assert.equal(a.local().pending,false);
 const frame=a.calls.find(c=>c.action==='frame').packet;
 assert.equal(frame.x,Math.round(a.state.people[5].x));
 assert.ok(!('coins' in frame||'house' in frame||'income' in frame||'hero' in frame));
 a.state.auto=true;a.advance(211);a.tick();await flush();
 assert.equal(a.calls.at(-1).packet.x,0);assert.equal(a.calls.at(-1).packet.y,0);
 assert.ok(!a.calls.some(c=>c.action==='post'));
 await a.link.board.post('みんなへ');assert.deepEqual(a.calls.at(-1),{action:'post',packet:{text:'みんなへ'}})
});
test('The cleanup timer syncs only as a bounded number and survives reopening on another device',async()=>{
 const a=setup();a.link.setActive(true);
 a.state.mess=45;assert.ok(a.window.TNTown.sweep(a.state));
 a.state.cleanTime-=1.25;a.sync(true);await flush();
 const progress=a.calls.find(c=>c.action==='save').packet.progress;
 assert.equal(progress.cleanTime,178.75);assert.equal(progress.mess,0);
 assert.equal(a.local().cleanTime,178.75);
 const b=setup({saved:{revision:1,progress}});
 assert.equal(b.state.cleanTime,178.75);
 for(const value of ['private',{},[],true,-20,Infinity]){
   assert.equal(a.window.TNCityLink.safeSave({cleanTime:value}).cleanTime,0)
 }
});
test('Restore current account and device-only notes independently. Never import a different seat’s cache.',()=>{
 const cache={owner:5,pending:true,coins:32,revision:2,house:{room:1,notes:['自分だけ'],pin:'自分だけ'}};
 const saved={progress:{coins:40,house:{room:3}},revision:3};
 const a=setup({cache,saved});
 assert.equal(a.link.initial.coins,40);assert.equal(a.link.initial.house.room,3);
 assert.equal(a.link.initial.house.pin,'自分だけ');
 const b=setup({cache,saved:{...saved,revision:2}});
 assert.equal(b.link.initial.coins,32);
 const c=setup({cache,heroIndex:2});
 assert.equal(c.link.initial.coins,undefined);assert.equal(c.link.initial.house,undefined)
});
test('Offline progress waits for the same account and revision to reconnect. A failed push retries without a duplicate award.',async()=>{
 const a=setup({offline:true,cache:{owner:5,revision:0,coins:32}});
 a.link.setActive(true);a.state.coins++;a.sync(true);
 assert.equal(a.calls.length,0);assert.equal(a.local().pending,true);assert.ok(!a.link.board.available());
 a.handlers.open=async()=>{throw Error('offline')};a.tick();await flush();
 assert.ok(a.link.issue());assert.equal(a.listeners.length,0);
 delete a.handlers.open;
 a.handlers.save=async()=>{throw Error('retry')};
 a.advance(6100);a.tick();await flush();a.tick();await flush();
 assert.equal(a.local().pending,true);assert.equal(a.listeners.length,1);
 delete a.handlers.save;a.advance(12500);a.tick();await flush();
 assert.equal(a.link.issue(),'');assert.equal(a.local().pending,false);assert.equal(a.local().coins,33);
 assert.deepEqual(a.calls.filter(c=>c.action==='save').map(x=>x.packet.revision),[0,0])
});
test('A lost reply can be attributed to this exact save. Reject competing saves and stale clients.',async()=>{
 const a=setup();a.link.setActive(true);
 a.handlers.save=async p=>{a.entry.saved={progress:p.progress,revision:1};throw Error('ACK lost')};
 a.state.coins=5;a.sync(true);await flush();
 delete a.handlers.save;a.state.coins=10;a.sync(true);await flush();
 assert.equal(a.local().revision,2);assert.equal(a.local().pending,false);
 assert.deepEqual(a.calls.filter(c=>c.action==='save').map(x=>x.packet.revision),[0,1]);
 const b=setup();b.link.setActive(true);
 b.handlers.save=async()=>({revision:null});
 b.sync(true);await flush();b.sync(true);b.tick();await flush();
 assert.equal(b.calls.filter(c=>c.action==='save').length,1);assert.match(b.link.issue(),/別の画面/);
 const c=setup({offline:true});c.link.setActive(true);c.sync(true);c.entry.hero=2;c.tick();await flush();
 assert.ok(c.link.issue());assert.deepEqual(c.calls.map(z=>z.action),['open']);
 const d=setup();d.link.setActive(true);d.values.set(key,JSON.stringify({owner:5,revision:3,coins:88}));
 assert.equal(d.sync(true),false);assert.equal(d.local().coins,88);assert.equal(d.calls.length,0)
});
test('Concurrent checkpoints serialize outgoing revisions. A stale user guard never commits a late response.',async()=>{
 const a=setup();a.link.setActive(true);
 let release;a.handlers.save=async()=>new Promise(r=>{release=r});
 a.state.coins=10;a.sync(true);a.state.coins=40;a.sync(true);
 assert.equal(a.calls.length,1);assert.equal(a.local().coins,40);
 delete a.handlers.save;release({revision:1});await flush();
 assert.deepEqual(a.calls.map(x=>[x.packet.revision,x.packet.progress.coins]),[[0,10],[1,40]]);
 assert.equal(a.local().revision,2);assert.equal(a.local().coins,40);
 a.handlers.save=async()=>new Promise(r=>{release=r});
 a.sync(true);a.stop();release({revision:3});await flush();
 assert.equal(a.local().revision,2);assert.equal(a.sync(true),false);
 await assert.rejects(a.link.board.post('blocked'));assert.ok(!a.calls.some(x=>x.action==='post'))
});
test('Only an authenticated peer can move its own avatar. Out-of-order coordinates and repeated waves or pardons are ignored.',async()=>{
 const a=setup();a.link.setActive(true);a.state.shadow={trapped:true};a.tick();await flush();
 const sub=a.listeners[0],send=(extra={},i=1)=>{a.advance(1);sub.receive({new:a.frame(extra,i)});a.tick()};
 const trap=a.calls.find(c=>c.action==='frame').packet.trap;
 send({},5);send({},6);send({x:400});send({y:'9'});send({seq:0});send({area:'not a game scene'});
 assert.deepEqual(Object.keys(a.link.peers),[]);
 send({wave:[5,14],pardon:[5,trap],hero:4});assert.equal(a.state.remote[1].x,200);
 assert.deepEqual(a.events,['v1','w1']);
 send({x:80,seq:1});assert.equal(a.state.remote[1].x,200);
 send({x:90,seq:2,pardon:[5,trap],wave:[5,14]});assert.equal(a.state.remote[1].x,90);
 assert.deepEqual(a.events,['v1','w1']);
 send({x:201,seq:3,pardon:[5,trap+1],wave:[2,17],auto:true});
 assert.equal(a.state.remote[1],undefined);assert.deepEqual(a.events,['v1','w1']);
 a.advance(18500);a.tick();await flush();assert.equal(a.link.peers[1],undefined)
});
test('Realtime reconnects after an error and falls back to a poll. A suspended subscription cannot add a ghost avatar.',async()=>{
 const a=setup();a.link.setActive(true);a.tick();await flush();
 assert.ok(a.link.available());a.listeners[0].status('CHANNEL_ERROR');
 a.handlers.near=async()=>[a.frame()];a.advance(2000);a.tick();await flush();assert.ok(a.link.peers[1]);
 a.advance(6700);a.tick();await flush();assert.equal(a.listeners.length,2);assert.ok(a.listeners[0].removed);
 a.listeners[0].receive({new:a.frame({},3)});assert.equal(a.link.peers[3],undefined);
 a.link.setActive(false);assert.ok(a.listeners[1].removed);assert.ok(!a.link.available());
 a.listeners[1].receive({new:a.frame({},2)});assert.equal(a.link.peers[2],undefined);
 const old=a.calls.length;a.advance(21000);a.tick();assert.equal(a.calls.length,old)
});
test('Waiting for membership is not guest mode and an abandoned open call cannot remount after a sign-out.',async()=>{
 const a=setup(),host={append(p){this.p=p},classList:{add(){},remove(){}}};
 let resolve;
 a.handlers.open=async(p,signal)=>new Promise(r=>{resolve=r;a.signal=signal});
 const view=a.window.TNCityLink.enter(host,key,()=>{});view.update(true);await flush();
 assert.ok(!a.draw());assert.ok(!a.signal.aborted);
 a.window.ME={accountSignal:new AbortController().signal};resolve(a.entry);await flush();
 assert.ok(!a.draw());view.destroy();
 const b=setup();b.entry.hero=-1;
 const other=b.window.TNCityLink.enter(host,key,()=>{});other.update(true);await flush();
 assert.ok(!b.draw());assert.ok(host.p.nodes.some(n=>n.textContent==='参加を申請'));
 host.p.nodes.find(n=>n.placeholder).value='新人';
 await host.p.nodes.find(n=>n.textContent==='参加を申請').onclick();await flush();
 assert.equal(b.calls.at(-1).action,'apply');assert.ok(b.timers.size===1);
 b.entry.hero=6;b.entry.roster=[...roster,'新人'];await [...b.timers][0]();await flush();
 assert.equal(b.draw().link.me,6);assert.equal(b.window.TNTown.names[6],'新人');
 assert.equal(b.draw().active,true);other.destroy();
 assert.equal(b.timers.size,0);assert.ok(b.draw().destroyed)
});

test('Reload after a dropped acknowledgement retains later edits only if the exact checkpoint committed.',async()=>{
 const cache={revision:9,pending:true,owner:5,coins:99,receipt:'21-1-28'};
 const saved={revision:10,progress:{coins:77,checkpoint:'21-1-28'}};
 const a=setup({cache,saved});assert.equal(a.link.initial.coins,99);
 a.link.setActive(true);a.tick();await flush();
 const writes=a.calls.filter(c=>c.action==='save');
 assert.equal(writes.length,1);assert.equal(writes[0].packet.revision,10);
 assert.equal(writes[0].packet.progress.coins,99);assert.equal(a.local().revision,11);
 const b=setup({cache:{...cache,receipt:'26-1-28'},saved});
 assert.equal(b.link.initial.coins,77);b.link.setActive(true);b.tick();await flush();
 assert.ok(!b.calls.some(c=>c.action==='save'))
});
test('Only the private progress packet carries street health, jail stage and visitor flags',async()=>{
 const a=setup();a.link.setActive(true);
 a.state.street={hp:57,mp:31,jail:2,age:120.5,seed:33,used:1,hit:4,memo:'not synchronized'};
 a.tick();a.sync(true);await flush();
 const progress=a.calls.find(c=>c.action==='save').packet.progress;
 assert.deepEqual(progress.street,{hp:57,mp:31,jail:2,age:120.5,seed:33,used:1,hit:4});
 assert.ok(!('street' in a.calls.find(c=>c.action==='frame').packet));
 assert.ok(!JSON.stringify(a.calls).includes('not synchronized'));
 const b=setup({saved:{revision:1,progress}});
 assert.deepEqual(copy(b.state.street),progress.street);
 assert.deepEqual(copy(b.window.TNCityLink.safeSave({street:{hp:111,mp:-3,jail:true,age:-3,hit:'x'}}).street),
   {hp:100,mp:0,jail:0,age:0,seed:0,used:0,hit:0})
});
