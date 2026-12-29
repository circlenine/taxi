'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

// The actual cabinet exposes a clock and input controls when there is no
// DOM host. No renderer, storage, point balance or copied state machine.
const root={TNCabStreet:()=>({})};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/cab-games.js','utf8'),{window:root});

function course(game,sequence=[]){
 const events=[],awards=[];
 let draw=0;
 const g=root.TNCabGames(root,{
   random:()=>sequence[draw++]??.93,
   onCue:name=>events.push(name),
   finish:({game,result})=>awards.push({game,result})
 });
 assert(g.choose(game));
 assert.equal(g.read().phase,'intro');
 g.step(30);
 assert.equal(g.read().stage,0,'the rules screen has no deadline');
 assert(g.start());assert(!g.start());
 function next(phase){
   const {age,duration}=g.read();
   assert(Number.isFinite(duration)&&duration>age);
   g.step(duration-age);
   assert.equal(g.read().phase,phase);
   return g.read()
 }
 function finish(result){
   assert.equal(g.read().result,result);
   assert.deepEqual(awards,[],'settle only after the last cut');
   g.step(30);g.close();g.close();g.step(30);g.destroy();
   assert(!g.input('start'));
   assert.deepEqual(awards,[{game,result}])
 }
 return {...g,next,finish,events,awards}
}

test('回走 skips both unwanted riders, then an early 空車 selection opens reach and boarding',()=>{
 const g=course(1,[.9,.9,.1,.1]);
 for(const rider of [0,1]){
   assert.equal(g.read().subject,rider);
   assert(g.input('switch'));assert.equal(g.read().sign,'空車');
   g.next('judge');
   assert(g.input('回走'));
   const pass=g.next('pass');
   assert.equal(pass.count,rider+1);assert.equal(pass.result,null);
   g.next('approach')
 }
 assert.equal(g.read().subject,2);
 assert(g.input('空車'));
 assert.equal(g.next('judge').sign,'空車');
 assert.equal(g.next('reach').result,null);
 assert(!g.input('回走'));
 g.next('board');assert.equal(g.next('success').sign,'実車');
 assert.deepEqual(g.events.filter(x=>['reach','board','win'].includes(x)),['reach','board','win']);
 g.finish('win')
});

test('a wealthy customer can look over and walk past at reach',()=>{
 const g=course(1,[.2,.1,.9,.9]);
 assert.equal(g.read().subject,3);
 g.next('judge');assert(g.input('空車'));
 g.next('reach');g.next('ignored');
 assert.match(g.next('fail').message,/スルー/);
 assert(!g.events.includes('board'));g.finish('miss')
});

test('the sign at the deadline determines the outcome for all four rider types',()=>{
 for(const rider of [0,1,2,3]){
   const g=course(1,[rider===0?.8:.2,rider<2?.4:.1,rider===3?.9:.2]);
   assert.equal(g.read().subject,rider);
   g.next('judge');
   if(rider<2)g.input('空車');
   const end=g.next('fail');
   assert.match(end.message,rider<2?/が乗車/:/見逃した/);
   assert(!g.events.includes('reach'));g.finish('miss')
 }
});

test('an early horn, a late horn and honking at a checkpoint all fail',()=>{
 for(const when of ['early','late','checkpoint']){
   const g=course(2,[.9,.9,.9,.9,.9,.01]);
   if(when==='early'){
     assert(g.input('horn'));assert.match(g.read().message,/早すぎ/)
   }else if(when==='late'){
     g.next('judge');g.next('fail');assert(!g.input('horn'));
     assert.match(g.read().message,/接触/)
   }else{
     g.next('judge');assert(g.input('horn'));g.next('approach');
     assert.equal(g.next('judge').subject,4);
     assert(g.input('horn'));assert.match(g.read().message,/検問/)
   }
   assert(g.events.includes('police'));g.finish('miss')
 }
});

test('waiting at the checkpoint does not count toward the five hazard saves or give a direct jackpot',()=>{
 for(const position of [.01,.26,.51,.76]){
   const g=course(2,[.9,.9,.9,.9,.9,position]);
   let count=0,police=0;
   const seen=new Set();
   for(let i=0;i<6;i++){
     const {subject,limit}=g.next('judge');
     if(subject===4){
       police++;g.next('pass')
     }else{
       seen.add(subject);g.step(limit-.02);
       assert(g.input('horn'));assert(!g.input('horn'),'a double tap cannot count twice');
       count++
     }
     assert.equal(g.read().count,count);
     assert.equal(g.read().result,null);
     g.next(i===5?'hot':'approach')
   }
   assert.equal(count,5);assert.equal(police,1);assert.equal(seen.size,4);
   assert(!g.events.includes('win'));g.finish('hot')
 }
});

test('all five directions require input after the cue, including straight through',()=>{
 const g=course(3);
 assert.equal(g.read().sign,'実車');
 const seen=new Set();
 for(let turn=1;turn<=5;turn++){
   assert(!g.input(g.read().dir),'cannot preload a turn');
   const {dir,limit}=g.next('judge');seen.add(dir);
   g.step(limit/2);
   assert(g.input(dir));assert(!g.input(dir));
   assert.equal(g.read().phase,'turn');assert.equal(g.read().count,turn);
   assert.equal(g.read().result,null);
   g.next(turn===5?'success':'approach')
 }
 assert.deepEqual([...seen].sort(),[-1,0,1]);
 assert.equal(g.events.filter(k=>k==='judge').length,5);
 g.finish('win')
});

test('a wrong turn or a missed deadline ends the ride, including on the last junction',()=>{
 for(const wrong of [false,true]){
   const g=course(3);
   for(let i=0;i<4;i++){g.input(g.next('judge').dir);g.next('approach')}
   const {dir}=g.next('judge');
   if(wrong)assert(g.input(dir===0?-1:0));else g.next('fail');
   assert(!g.input(dir));assert.match(g.read().detail,/何やってんだ/);
   assert.equal(g.read().count,4);
   g.finish('miss')
 }
});

test('cancel, close during the last cut and destruction are idempotent',()=>{
 const cancel=course(1);
 cancel.close();cancel.close();cancel.step(100);
 assert.deepEqual(cancel.awards,[{game:1,result:'cancel'}]);
 const settled=course(2);
 settled.input('horn');settled.close();settled.step(100);settled.close();
 assert.deepEqual(settled.awards,[{game:2,result:'miss'}]);
 const gone=course(3);
 gone.destroy();gone.step(100);gone.close();
 assert.deepEqual(gone.awards,[])
});

test('closing before selection and watching the story never award a spin',()=>{
 const results=[];
 const make=()=>root.TNCabGames(root,{finish:({game,result})=>results.push([game,result])});
 const early=make();
 assert(!early.start());assert(!early.choose(99));
 early.close();early.close();
 assert(!early.choose(1));assert(!early.start());
 assert.deepEqual(results,[[0,'cancel']]);
 const story=make();
 assert(story.choose(4));assert(!story.start());
 assert.equal(story.read().phase,'story');
 story.step(story.read().duration);
 assert.equal(story.read().game,0);assert.equal(story.read().phase,'intro');
 assert.deepEqual(results,[[0,'cancel']]);
 story.destroy()
});

test('a failed frame recovers without spending the clock twice or locking the host',()=>{
 const source=fs.readFileSync(__dirname+'/../web/cab-games.js','utf8');
 for(const scenario of ['transient','persistent','settled','no-context']){
   let calls=0,release=0,now=1,raf=null,removed=0;
   const finished=[],handlers=new Map();
   const ctx={scale(){},save(){},restore(){}};
   const el=()=>({dataset:{},style:{},setAttribute(){},replaceChildren(){},append(...kids){this.lastElementChild=kids.at(-1)},click(){this.onclick({stopPropagation(){}})},focus(){},
     getContext(){return scenario==='no-context'?null:ctx},
     remove(){removed++},addEventListener(){}});
   const bus={addEventListener(k,v){handlers.set(k,v)},removeEventListener(k){handlers.delete(k)}};
   const window={...bus,document:{...bus,createElement:el},TNCabStreet:()=>({
     background(){++calls;if(scenario!=='transient'||calls===1)throw Error('drawing failed')},
     cockpit(){},release(){release++}
   }),requestAnimationFrame(fn){raf=fn;return 1},cancelAnimationFrame(){raf=null}};
   vm.runInNewContext(source,{window});
   const game=window.TNCabGames(window,{host:el(),finish:v=>finished.push([v.game,v.result,v.interrupted])});
   const ok=game.open(2);
   if(scenario==='no-context'){
     assert.equal(ok,false);assert.equal(game.active,false);assert.equal(removed,0)
   }else{
     assert(ok);
     if(scenario==='settled'){
       const key=key=>handlers.get('keydown')({key,preventDefault(){},stopImmediatePropagation(){}});
       key('Enter');key(' ')
     }
     const tick=raf;raf=null;tick(now);
     if(scenario==='transient'){
       assert.equal(!!raf,true);assert(game.active);assert.equal(calls,2);assert.equal(release,1);
       assert.deepEqual(finished,[]);game.close()
     }
     assert.equal(removed,1)
   }
   game.destroy();game.close();
   assert.equal(game.active,false);assert.equal(raf,null);assert.equal(handlers.size,0);
   assert.deepEqual(finished,[[2,scenario==='settled'?'miss':'cancel',scenario==='transient'?undefined:true]])
 }
});
