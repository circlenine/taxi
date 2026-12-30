'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=name=>fs.readFileSync(__dirname+'/../web/'+name,'utf8');

test('the opening settles the displayed line once and the horn affects reach only',()=>{
 const window={};
 vm.runInNewContext(source('prologue.js'),{window});
 for(const verdict of ['miss','win','hot'])for(let i=0;i<600;i++){
   const rolls=[(i%6)/6,Math.floor(i/6)/100];
   const result=window.TNPrologue.draw(()=>rolls.shift()??.5,false,verdict);
   const [a,b,c]=result.faces;
   assert.equal(a===b,result.reach);
   assert.equal(a===b&&a===c,!!result.win);
   assert.equal(result.jackpot,result.win===100);
   if(verdict==='hot'){
     assert(result.reach);
     assert.equal(!!result.win,Math.floor(i/6)<21);
   }else assert.equal(!!result.win,verdict==='win');
 }
});

function control(installed,rescue=false){
 const elements=[],callbacks=[],results=[],changes=[],destroyed=[];
 const build=tag=>{
   const tokens=new Set();
   const element={tag,isConnected:true,style:{},dataset:{},
     classList:{contains:k=>tokens.has(k),add:k=>tokens.add(k),toggle:(k,v)=>v?tokens.add(k):tokens.delete(k)},
     setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},
     append(){},prepend(){},replaceChildren(){},querySelectorAll:()=>[],focus(){},remove(){this.isConnected=false}
   };
   elements.push(element);return element
 };
 const document={body:build(),createElement:build,createElementNS:(s,t)=>build(t)};
 const window={TNCabArt:{actions:'art'},TNCabStreet(){},TNCabGames(w,{host,finish,sound}){
   assert.equal(w,window);
   assert.equal(host,root);
   assert.equal(sound(),true);
   return {open(id){callbacks.push({finish,id});return true},destroy(){destroyed.push(true)}}
 }};
 vm.runInNewContext(source('slot-controls.js'),{window,document,clearTimeout(){},setTimeout(){return 1},
   MutationObserver:class{observe(){}disconnect(){}}});
 const root=build('section'),sound=build('button');
 sound.dataset.soundIntent='1';
 const panel=window.TNControls({root,play:build('button'),sound,items:()=>[],installed,
   projection:rescue?{TNCut66:{registeredCast:true,rescue:{}}}:undefined,menuChange:on=>changes.push(on),challenge:{ready:()=>!rescue,finish:o=>results.push(o.result)}});
 return {open(){
   panel.more.onclick();
   elements.find(el=>el.dataset.fn===(rescue?'rescue':'games')).onclick();
 },offer(){
   panel.offer(2,'継続挑戦');
   elements.find(el=>el.className==='tnc-chance').onclick();
 },panel,callbacks,results,changes,destroyed}
}

for(const installed of [true,false])test((installed?'installed':'opening')+' pauses the clock through a challenge, rejects stale callbacks, and releases it on exit',()=>{
 const s=control(installed);
 s.open();assert.deepEqual(s.changes,[true]);assert(s.panel.active);
 assert.equal(s.panel.launch(3),false);
 s.callbacks[0].finish({game:3,result:'win'});assert.deepEqual(s.results,['win']);
 assert.equal(s.panel.active,false);assert.deepEqual(s.changes,[true,false]);
 s.offer();assert.equal(s.callbacks[1].id,2);
 s.callbacks[0].finish({game:1,result:'win'});assert(s.panel.active);
 s.callbacks[1].finish({game:2,result:'hot'});assert.deepEqual(s.results,['win','hot']);
 for(const bad of [{game:2,result:'win'},{game:1,result:'miss'},{game:2,result:'cancel'}]){
   s.offer();s.callbacks.at(-1).finish(bad)
 }
 s.open();s.panel.destroy();s.callbacks.at(-1).finish({game:3,result:'miss'});
 assert.equal(s.panel.launch(1),false);
 assert.deepEqual(s.results,['win','hot']);
 assert.equal(s.destroyed.length,6);assert.equal(s.changes.length,12);
 assert(s.changes.every((value,index)=>value===!(index%2)));
});

// Exercise the post-validation hook without distributing a saved game.
// This stand-in has the live draw signature but no wallet or storage.
function installedCabinet(){
 const js=source('slot-data.js');
 const patch=vm.runInNewContext(js.slice(js.indexOf('function roadRounds74()'),js.indexOf('function sizeDrums('))+'; challenges74');
 const offers=[],sounds=[];
 const state={
   window:{GameDevice44:{panel74:{offer:(...a)=>offers.push(a),clearOffer(){offers.push([])}}}},
   document:{},pop:{},garage:{page:0},parking:'none',manual:false,roundBusy:false,
   safe:()=>true,run:{},games:1,mix32:{team:true},lastTime:1,
   rescue:()=>state.pool,pool:{},currentRush41:()=>state.rush,
   rank33:()=>state.rank,rank:0,C33:{rates:[6,7,8,10,12]},
   Math:{random:()=>state.random},random:.94,
   Night23:{jackpotSec:14},track:{pause(){sounds.push('pause')},resume(){sounds.push('resume')}},
   feedback:{cancel(){}},audio:{silence(){}},muted:false,alive:()=>true,
   T:{liveDraw(rand,card,rematch,rank){
     const slot=Math.floor(rand()*432);
     return {slot,card,rematch,rank,role:slot<1?'seven':slot<6?'eye':slot<86?'bell':slot<122?'replay':
       slot<116+state.C33.rates[rank]?'eye':'miss',second:rand()}
   }}
 };
 const code=patch(`
function spin33(card=-1){
 const rank=rank33();
 return {...T.liveDraw(Math.random,card,false,rank),real41:true,rank33:rank}
}
function nextAuto(){
 if(mix32?.team&&games<2){return {opening:true}}
 return spin33()
}
function primary(){
 const card=12;
 return spin33(card)
}
function refresh(m){}
function stage(p){p=p.slot23?p:Night23.equip(p);return p}
({spin33,nextAuto,primary,refresh,stage})`);
 return {state,api:vm.runInNewContext(code,state),control:state.window.GameDevice44.challenge,offers,sounds}
}

test('installed results only affect a new regular spin and preserve card, outfit and horn draw',()=>{
 const {state,api,control}=installedCabinet();
 for(const manual of [true,false])for(const result of ['win','miss','hot']){
   state.manual=manual;
   for(let rank=0;rank<5;rank++)for(let i=0;i<432;i+=7){
     state.rank=rank;state.random=(i+.5)/432;
     control.finish({result});
     assert(!control.ready());
     const base=api.spin33();
     assert.equal(base.slot,i);assert.equal(base.cab74,undefined);
     const p=manual?api.primary():api.nextAuto();
     assert(control.ready());assert.equal(p.cab74,result);
     assert.equal(p.rank33,rank);assert.equal(p.card,manual?12:-1);
     assert.equal(p.second,base.second);assert.equal(p.real41,true);
     if(result==='win')assert(['bell','eye','seven'].includes(p.role));
     if(result==='miss')assert.equal(p.role,'miss');
     if(result==='hot'){
       assert.equal(p.slot,i);assert.equal(p.role,base.role);
       const hot=api.stage({...p,slot23:true,glass:true});
       assert.equal(hot.signal,2);
       if(p.role==='miss')assert.equal(hot.chase,0)
     }
   }
 }
 assert.equal(api.nextAuto().opening,true)
});

test('the linked player leaves existing awards in place and offers an optional final encore only once',()=>{
 const {state,api,control,offers,sounds}=installedCabinet();
 const m={result:true,amount:200,plan:{},age:1};
 state.rush={left:5};assert(control.afterBonus());
 control.hold(true);control.hold(false);assert.deepEqual(sounds,['pause','resume']);
 api.refresh(m);assert.equal(offers.length,0);
 m.age=13;api.refresh(m);api.refresh(m);
 assert.equal(offers.length,1);assert.equal(offers[0][0],3);
 control.finish({result:'win'});
 state.run={};
 assert(!control.ready());
 assert.equal(api.nextAuto().cab74,undefined);
 api.refresh(m);assert.equal(offers.length,1);
 state.rush=null;state.pool.again=true;
 assert.equal(api.nextAuto().cab74,undefined);
 state.pool.again=false;state.manual=true;
 assert.equal(api.primary().cab74,undefined);
 state.manual=false;assert.equal(api.nextAuto().cab74,'win');
 assert.equal(api.nextAuto().opening,true);
 state.run={practice:true};assert(!control.ready());
 api.refresh(m);assert.equal(offers.length,1)
});

test('the verified player brings both factories and local images through its restricted document',()=>{
 const window={TNReelArt:function(){},TNCastGuide:function(){},TNReelLayout:function(){},
   TNCabArt:{guests:'data:image/webp;base64,AA==',test:'</script>'},TNCabGames:function(){return 'game'},TNCabStreet:function(){return 'street'}};
 vm.runInNewContext(source('slot-data.js').replace('const allowed=k=>','w.frame=frameSource;const allowed=k=>'),{window});
 assert.equal(window.frame.match(/<\/script>/g).length,1);
 const frame={};
 vm.runInNewContext(window.frame.slice(window.frame.indexOf('<script>')+8,-9),{window:frame,addEventListener(){}});
 assert.equal(frame.TNCabStreet(),'street');assert.equal(frame.TNCabGames(),'game');
 assert.equal(frame.TNCabArt.guests,window.TNCabArt.guests)
});

function opening(rand=()=>.9){
 const saved=[],nodes=new Map(),offers=[];
 let api,advance;
 function node(){
   const classes=new Set();
   return {style:{},children:[],append(...els){this.children.push(...els)},prepend(...els){this.children.unshift(...els)},
    classList:{add(...keys){keys.forEach(k=>classes.add(k))},remove(...keys){keys.forEach(k=>classes.delete(k))},
      toggle(k,on){on?classes.add(k):classes.delete(k)},contains:k=>classes.has(k)},
    setAttribute(k,v){this[k]=v},querySelector(k){if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},remove(){}}
 }
 const document={createElement:node,addEventListener(){},removeEventListener(){}};
 const window={TNControls(config){
   api=config;
   return {bar:{},dismiss(){},offer(...args){offers.push(args)},clearOffer(){}}
 }};
 const localStorage={getItem(){return null},setItem(k,v){saved.push(JSON.parse(v))}};
 vm.runInNewContext(source('prologue.js'),{window,document,localStorage,
   Math:Object.assign(Object.create(Math),{random:rand}),
   setInterval(fn){advance=fn;return 1},clearInterval(){advance=null}});
 const episode=window.TNPrologue.mount(node(),{key:'test',blocked:()=>false,unified:true});
 episode.show(true);
 assert.equal(api.challenge.ready(),false);
 episode.message('failed','');
 const tick=n=>{for(let i=0;i<n;i++)advance?.()};
 const wait=n=>{for(let i=0;i<300&&saved.length<n;i++)tick(1);assert.equal(saved.length,n)};
 return {episode,api,tick,wait,saved,offers}
}
test('a challenge during a spin cannot rewrite the active line, and the next award offers a continuation',()=>{
 const {episode,api,tick,wait,saved,offers}=opening();
 tick(55);
 assert.equal(api.challenge.ready(),true);
 api.menuChange(true);tick(500);
 assert.equal(saved.length,0);
 api.challenge.finish({game:3,result:'win'});
 assert.equal(api.challenge.ready(),false);
 api.menuChange(false);
 wait(1);assert.equal(saved[0].pt,0);
 wait(2);assert(saved[1].pt>0);
 assert.equal(offers.length,1);assert(offers[0][1].includes('継続'));
 wait(3);assert.equal(saved[2].pt,saved[1].pt);
 episode.destroy()
});

test('an optional game on jackpot entry cannot interrupt or remove any of the 30 guaranteed wins',()=>{
 let r=.9;
 const {episode,api,tick,wait,saved,offers}=opening(()=>r);
 tick(55);
 r=.01;
 api.challenge.finish({game:3,result:'win'});
 wait(2);
 assert.equal(saved[1].bonus,30);
 assert.equal(offers.at(-1)[0],2);
 assert.equal(api.challenge.afterBonus(),true);
 api.challenge.finish({game:2,result:'miss'});
 for(let n=3;n<=32;n++){
   wait(n);
   assert.equal(saved[n-1].bonus,32-n);
   assert(saved[n-1].pt>saved[n-2].pt)
 }
 assert.equal(api.challenge.ready(),false);
 wait(33);
 assert.equal(saved[32].pt,saved[31].pt);
 assert.equal(saved[32].bonus,0);
 assert.equal(api.challenge.ready(),true);
 episode.destroy()
});

test('the rescue review is accessible even with a pending result, and can never award a spin',()=>{
 for(const installed of [true,false]){
   const s=control(installed,true);
   s.open();assert.equal(s.callbacks.length,1);
   assert.equal(s.callbacks[0].id,4);
   assert.deepEqual(s.changes,[true]);
   s.callbacks[0].finish({game:4,result:'cancel'});
   assert.deepEqual(s.changes,[true,false]);assert.deepEqual(s.results,[]);
   assert.equal(s.panel.active,false);
   s.panel.destroy()
 }
});
