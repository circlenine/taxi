'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const page={};
vm.runInNewContext(readFileSync(join(__dirname,'../web/slot-audio.js'),'utf8'),{window:page});
const adapt=vm.runInNewContext('('+page.TNSlotAudio.toString()+')');

// The opening may still own the speakers while its replacement loads.
// Exercise the same transfer of control with a synthetic, isolated frame.
function cabinet(stored){
 const calls=[],listeners={},window={},journal=new Map();
 const src=adapt(`
 let wantsSound=record('sound27')==='1',ready=false;
 function syncSound(){calls.push(wantsSound?'waiting':'muted')}
 function listen27(explicit=false,master=false){calls.push([explicit,master]);ready=true}
 function unlock27(e){
  if(window.Prologue32?.active||body?.dataset?.room33>0||!wantsSound||!alive()||!e.isTrusted||
     e.target.closest('#sound,#mute25,#quick28,#mixer28,#prologue32')||ready)return;
  listen27()
 }
 document.addEventListener('click',unlock27,true);
 window.interrupt=()=>{ready=false};
 window.resume=()=>{if(wantsSound&&muted&&alive())listen27()};
 window.tapSound=()=>listen27(true,true);
 `,'game.js');
 const tabs={window,journal,document:{addEventListener:(k,f)=>listeners[k]=f},pop:{open:false},body:{dataset:{}},
  paused:false,muted:false,calls,record:k=>k==='sound27'?stored:null,audio:{running:()=>false}};
 tabs.alive=()=>!tabs.paused&&!tabs.pop.open&&!tabs.document.hidden;
 vm.runInNewContext(src,tabs);
 function input(kind,selector,trusted=true){
  listeners[kind]({isTrusted:trusted,target:{closest:list=>list.split(',').includes(selector)}})
 }
 return {window,journal,calls,tabs,input};
}
test('saved sound restores after handoff, honouring the newest decision exactly once',()=>{
 for(const [old,newest,expect] of [['1',null,true],['0','1',true],['1','0',false],[null,null,false]]){
   const {window,calls}=cabinet(old);
   assert.equal(calls.length,0);
   window.TNPlayback57(newest);
   window.TNPlayback57(expect?'0':'1');
   assert.equal(calls[0],expect?'waiting':'muted');
   assert.equal(calls.length,expect?2:1);
   if(expect)assert.deepEqual([...calls[1]],[false,old!=='1']);
 }
 const {window,calls,journal}=cabinet('1');
 journal.set('sound27','0');window.TNPlayback57('1');
 assert.equal(calls.length,0);
});
test('activation retries only while requested and on a real, eligible gesture',()=>{
 const {window,input,calls,tabs}=cabinet('1');
 window.TNPlayback57('1');window.interrupt();
 input('pointerup','#volume33');input('click','#sound');input('click','#lcd',false);
 tabs.paused=true;input('pointerup','#lcd');tabs.paused=false;
 tabs.document.hidden=true;input('click','#lcd');tabs.document.hidden=false;
 assert.equal(calls.length,2);
 input('pointerup','#lcd');input('click','#lcd');
 assert.equal(calls.length,3);
 assert.deepEqual([...calls[2]],[false,false]);
 window.interrupt();window.resume();assert.equal(calls.length,4);
 window.tapSound();assert.deepEqual([...calls[4]],[true,false]);
 const muted=cabinet('0');muted.window.TNPlayback57(null);
 muted.input('click','#lcd');muted.window.resume();
 assert.deepEqual(muted.calls,['muted']);
});
test('caption-only scenes release voice playback instead of repeating the previous take',()=>{
 const src=adapt('shot=>{if(shot.dialogue)audio.talk(shot.dialogue.key);else audio.releaseTalk()}','game.js');
 const heard=[];
 const play=vm.runInNewContext(src,{audio:{talk:k=>heard.push(k),releaseTalk:()=>heard.push(null)}});
 for(const dialogue of [{key:'v1'},{key:'v1',silent:true},{key:null},null,{key:'v2'}])play({dialogue});
 assert.deepEqual(heard,['v1',null,null,null,'v2']);
});
test('finished fanfare, a missing cruise track and a late unlock leave a local fallback',()=>{
 const src=adapt(`({section,fanfare,voices,lounge33})=>{
   let bridge=false;
   if(!bridge&&!shock()&&section!=='win')bridge=true;
   const prize=samples.get('fanfare25');
   const resting=section==='lounge';
   return bridge&&!fanfare&&!resting;
 }`,'audio.js');
 const fallback=vm.runInNewContext(src,{samples:new Map(),shock:()=>false});
 const fanfare={},voices=new Set([fanfare]);
 assert.equal(fallback({section:'win',fanfare,voices}),false);
 voices.delete(fanfare);
 assert.equal(fallback({section:'win',fanfare,voices}),true);
 assert.equal(fallback({section:'lounge'}),true);
 assert.equal(fallback({section:'lounge',lounge33:{}}),false);
});

test('the installed status requires a real output signal and yields the backup when sound starts',()=>{
 const src=adapt(`function running(){return live}
 root.TNSound={bind35,running};
 `,'audio.js');
 const requests=[];
 const context={root:{GameDevice44:{backing:(...args)=>requests.push(args)}},bind35:null,live:true,open:true,menu:false,
  usingMedia:false,masterLevel:1,levels:{bgm:.5},all:['skyline41'],section:'drive',mainSong:'radio28',
  shock:()=>false,sample:0,now:5000,Date:{now:()=>context.now}};
 vm.runInNewContext(src+';meter59={getFloatTimeDomainData:a=>a.fill(sample)}',context);
 const output=context.root.TNSound;
 assert.equal(output.heard59(),false);output.backing59();
 assert.deepEqual(requests.pop(),['radio28',.24]);
 context.sample=.1;context.now+=60;assert(output.heard59());output.backing59();
 assert.deepEqual(requests.pop(),[]);
 context.live=false;context.section='win';output.backing59();
 assert.deepEqual(requests.pop(),['skyline41',.24]);
 context.levels.bgm=0;output.backing59();assert.deepEqual(requests.pop(),[])
});
