'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),vm=require('node:vm'),fs=require('node:fs');
const drivers=[...'dskajp'];
function look(hero,index){
 const keys=['hat','coat','eyes','mask','kagune'];
 const fields=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
 return {hero,...fields(()=>index),colors:fields(()=>'#5a9e'+String(10+index))};
}
function cabinet(t){
 const events=new EventTarget(),keys=new Map(),draw=[],messages=[],poses=[];
 const window={addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events)};
 const context=()=>new Proxy({globalAlpha:1,createLinearGradient:()=>({addColorStop(){}})},
   {get:(obj,key)=>obj[key]??((...args)=>draw.push([key,...args]))});
 const canvas=()=>({getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]??(()=>{})}),toBlob:fn=>fn(new Blob(['garment'],{type:'image/png'}))});
 const document={createElement:canvas,getElementById(){}};
 class Image{
   set src(v){this.naturalWidth=896;this.naturalHeight=768;queueMicrotask(()=>this.onload())}
 }
 const env={window,document,Image,Blob,CustomEvent,URL,performance,setTimeout,clearTimeout,
   localStorage:{getItem:k=>keys.get(k)},indexedDB:{open(){throw Error('private tab')}}};
 for(const file of ['wardrobe66.js','cinema66.js']){
   vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web',file),'utf8'),env);
 }
 const wardrobe=window.TNWardrobe66;
 const looks=Object.fromEntries(drivers.map((id,i)=>[id,look(id,1+i)]));
 const wear=wardrobe({
   Movie33:{find:id=>look(id,10)},Closet33:{look:(_,id)=>look(id,0)},
   Avatar33:{kagune(){},gear(){},outfit(){}},GameDevice44:{send:m=>messages.push(m)}
 });
 wear.bind(()=>({wardrobe33:{looks}}));
 const track=wear.tracked;
 wear.tracked=(ctx,id,x,y,width,time,opt)=>{
   draw.length=0;
   const suit=wear.look(id);
   assert.equal(suit.hero,id);
   assert.equal(suit.coat,drivers.indexOf(id)+1);
   assert([x,y,width,opt.shoulderWidth,opt.shoulderY,opt.shoulderX,opt.shoulderAngle,opt.clothDepth].every(Number.isFinite));
   assert(width>0&&opt.clothDepth>0&&opt.shoulderWidth>0);
   assert(!opt.headOnly);
   assert(track(ctx,id,x,y,width,time,opt));
   const stamps=draw.filter(op=>op[0]==='drawImage');
   assert.equal(stamps.length,opt.bodyOnly?2:4,id+' frame '+opt.frame);
   poses.push({id,x,y,width,opt})
 };
 const root={
   document:{body:{appendChild(){}},createElement(){return {style:{},error:{code:4},
      setAttribute(){},removeAttribute(){},load(){},play(){},pause(){},remove(){}}}},
   Image:class{naturalWidth=1600;naturalHeight=880}
 };
 const cinema=window.TNCinema66(root,null,wear,()=>{},()=>{});
 const blob=()=>new Blob(['exposure']);
 for(const id of drivers)for(const take of ['lead','perform'])cinema.receive(take+'-'+id,blob());
 function link(){
   const plates={};
   for(const id of drivers)for(const take of ['lead','perform'])plates[take+'-'+id]=blob();
   cinema.attach({clip:blob(),crew69:blob(),plates})
 }
 t.after(()=>{cinema.destroy();wear.destroy()});
 return {cinema,wear,wardrobe,looks,keys,messages,poses,link,c:context()};
}
for(const local of [false,true])test((local?'Private':'Public')+' costumes follow every actor through 192 moving exposures, badges and a resized group shot',t=>{
 const {cinema,poses,c,link}=cabinet(t);
 if(local)link();
 for(const id of drivers){
   for(const take of ['lead','perform']){
     poses.length=0;
     for(let n=0;n<16;n++){
       const u=(n+.01)/8;
       const ok=take==='lead'?cinema.reviewLead(c,960,416,id,u):
         cinema.play(c,960,416,{solo:true,actor:id,age:u,t:u,turn:1});
       assert(ok);
       assert.equal(poses.length,n+1);
       assert.equal(poses[n].id,id);
       assert.equal(poses[n].opt.frame,n);
     }
     assert(new Set(poses.map(p=>p.y)).size>=5,'wardrobe is moving with '+id);
   }
   poses.length=0;
   assert(cinema.badge(c,id,100,100,80));
   assert.equal(poses[0].id,id);
 }
 poses.length=0;
 for(const scale of [1,2])assert(cinema.group(c,960*scale,416*scale,.25));
 assert.deepEqual(poses.map(p=>p.id),drivers.concat(drivers));
 for(let i=0;i<6;i++)assert(Math.abs(poses[i+6].width-poses[i].width*2)<1);
});
test('Six live costume layers reach the matching prologue even with IndexedDB blocked, reset and account switch',async t=>{
 const {wear,wardrobe,looks,keys,messages}=cabinet(t);
 const stage=wardrobe({}).fromSave('driver');
 t.after(()=>stage.destroy());
 const save=()=>keys.set('driver/tn.ng.private.v9',JSON.stringify({wardrobe33:{looks}}));
 save();wear.sync();
 const pause=()=>new Promise(done=>setTimeout(done,70));
 assert.equal(messages.length,6);
 for(const m of messages)await wardrobe({}).cache('driver',m.assets);
 await pause();
 for(const id of drivers)assert.equal(stage.look(id)?.coat,looks[id].coat);
 const old=stage.look('k');
 looks.p=look('p',0);save();wear.sync('p');
 assert.equal(messages.at(-1).assets.blob,null);
 await wardrobe({}).cache('driver',messages.at(-1).assets);
 await pause();
 assert.equal(stage.look('p'),null);
 assert.equal(stage.look('k'),old);
 stage.fromSave('other');
 await pause();
 for(const id of drivers)assert.equal(stage.look(id),null)
});
