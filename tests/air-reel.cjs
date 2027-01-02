'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..','web',n),'utf8');
function init(){
 const api={};
 const sandbox=vm.createContext({window:api,setTimeout,clearTimeout});
 for(const f of ['air-manifest.js','air-stage.js','air-reel.js'])vm.runInContext(read(f),sandbox);
 return {api,sandbox};
}
test('all 7 performers have both outfits, three solo cuts and all partner arrangements',()=>{
 const {api}=init(),all=api.TNAirStage.members,seen=new Set(),paired=new Set();
 const plan=api.TNAirReel.plan;
 assert.equal(all.length,7);
 for(const a of all)for(const b of all)if(a!==b)for(const suit of ['casual','duty']){
   for(const k of ['call','fight','odd']){
     const [shot]=plan(a.id,b.id,suit,k);
     assert.equal(shot.key,[a.key,suit,k].join('-'));
     assert.match(api.TNAirManifest[shot.key],/^[0-9a-f]{64}$/);
     seen.add(api.TNAirManifest[shot.key]);
   }
   for(let t=0;t<3;t++){
     const clips=plan(a.id,b.id,suit,t);
     assert.equal(clips.length,4);
     clips.forEach((s,i)=>{
       const actor=i%2?b:a;
       assert.equal(s.name,actor.name);
       assert.ok(s.key.startsWith(actor.key+'-'+suit+'-')&&s.text&&api.TNAirManifest[s.key]);
     });
     paired.add(clips.map(x=>x.key).join('/'));
   }
 }
 assert.equal(seen.size,42);assert.equal(paired.size,252);
 assert.equal(plan(0,0,'duty',1).length,0);
});
test('timeupdate reveals moving video when frame callbacks do not arrive, and stops cleanly',()=>{
 const {api,sandbox}=init();let present=false,v;
 sandbox.document={createElement(){
   return v={setAttribute(){},removeAttribute(){},load(){},play:()=>Promise.resolve(),pause(){this.paused=true},
     currentTime:0,paused:false,readyState:3,videoWidth:264,duration:2.667,requestVideoFrameCallback:()=>1};
 }};
 const stage=api.TNAirStage.create({replaceChildren(){}},on=>{present=on},{get:key=>key?{url:'blob:test'}:null});
 try{
   stage.play(api.TNAirStage.members[0]);v.onplaying();v.ontimeupdate();assert.equal(present,false);
   v.currentTime=0.25;v.ontimeupdate();assert.equal(present,true);
   v.onwaiting();assert.equal(present,false);
   v.currentTime=0.42;v.ontimeupdate();assert.equal(present,false);
   v.currentTime=0.62;v.ontimeupdate();assert.equal(present,true);
 }finally{stage.stop()}
 assert.equal(v.ontimeupdate,null);assert.equal(present,false);
});
test('radio navigation takes the place of rotating reels',()=>{
 const html=read('index.html'),steps=['air-desk.js','air-manifest.js','air-film.js','air-radio.js','air-voice.js','air.js'];
 assert.doesNotMatch(html,/src="air-(?:stage|reel)[.]js/);
 let prev=-1;
 for(const s of steps){const i=html.indexOf('src="'+s+'?v=');assert.ok(i>prev);prev=i}
});
