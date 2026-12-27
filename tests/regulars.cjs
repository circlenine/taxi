'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const win={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/regulars.js'),'utf8'),{window:win});
const six=vm.runInNewContext('('+win.TNRegulars.toString()+')()');
function setup(){
 const story=Array.from({length:21},()=>({name:'ride'}));
 const root={Osaka:{story,cast:{},colors:{},profiles:[]},Leads:{
   cast:[],art:{},endings:{},byId(id){return this.cast.find(h=>h.id===id)},
   endIndex:m=>2*m[0]+m[4]+4*m[2],
   plan(id,part,choices,draw){
     const ep=this.byId(id).start+part;
     return {...draw,ep,hero:id,part,choice:story[ep].choice,memory:[...choices]};
   }},Motive22:{},Dispatch32:{plan(pickup32,draw){return {...draw,ep:0,pickup32}}}};
 for(const id of 'dskaj'){
   root.Leads.cast.push({id,name:id,start:story.length});
   for(let i=0;i<10;i++)story.push({name:id+i,choice:i%2?null:{options:['left','right']}});
 }
 six.addRoute(root);
 const data=new Map();
 const record=(key,v)=>v===undefined?data.get(key):data.set(key,v);
 const open=()=>six.program(root).create(record,()=>.4);
 const next=m=>m.next({role:'miss',i:3},(owner,take,draw)=>({...draw,star:owner,take}));
 return {root,open,next,record};
}
test('every tour bills all six leads equally across reopens, branches, dispatches and guest turns',()=>{
 const {open,next}=setup();
 const stats={},history=[];
 let m=open();
 for(let n=0;n<780;n++){
   if(n%3===1)m=open();
   const p=next(m),{owner,kind,turn}=p.cast56;
   assert.equal(turn,n+1);
   assert.equal(p.role,'miss');assert.equal(p.i,3);
   assert.notEqual(history.at(-1),owner);
   history.push(owner);
   if(turn%6===0)assert.equal(history.slice(-6).sort().join(''),'adjkps');
   const counts=stats[owner]??={driver:0,taxi:0,guest:0};
   if(kind==='driver'){
     assert.equal(p.hero,owner);
     assert.equal(p.part,counts.driver%10);
     if(p.choice)m.choose(p,1);
     else assert.equal(p.memory[(p.part-1)/2],1);
   }else if(kind==='taxi')assert.equal('pjdsak'[p.pickup32],owner);
   else assert.equal(p.star,owner);
   counts[kind]++;
   m.finish({...p,branch:1});m.finish(p);
 }
 for(const id of 'dskajp')assert.deepEqual(stats[id],{driver:100,taxi:10,guest:20});
});
test('interruption counts the appearance but leaves its chapter pending and ignores old callbacks',()=>{
 const {open,next}=setup();
 let m=open();
 const first=next(m);m.choose(first,1);
 const seen=new Set([first.hero]);
 for(let n=1;n<6;n++){
   m=open();const p=next(m);seen.add(p.hero);m.finish(first);m.finish(p);
 }
 assert.equal(seen.size,6);
 const batch=Array.from({length:6},()=>next(m));
 const retry=batch.find(p=>p.hero===first.hero);
 assert.equal(retry.part,0);assert.equal(retry.memory[0],1);
 for(const p of batch)if(p!==retry)assert.equal(p.part,1);
});
test('the added lead has ten distinct episodes, five choices and eight reachable endings',()=>{
 const {root}=setup();
 six.addRoute(root);
 assert.equal(root.Leads.cast.length,6);
 const chapters=root.Osaka.story.slice(root.Leads.byId('p').start);
 assert.equal(chapters.length,10);
 assert.equal(new Set(chapters.map(e=>e.name)).size,10);
 assert.equal(chapters.filter(e=>e.choice).length,5);
 const endings=new Set();
 for(let k=0;k<32;k++){
   const bits=Array.from({length:5},(_,j)=>k>>j&1);
   for(const c of chapters){
     const shot=c.make(bits,'miss');
     assert.equal(shot.units[0].seg[0].id,'P5');
     for(const u of shot.units){
       for(const d of u.dub){assert.equal(d.who,'p');assert(d.at+d.d<=u.total)}
       assert(Math.abs(u.seg.reduce((n,item)=>n+item.secs,0)-u.total)<.001);
     }
     if(c.final)endings.add(shot.tag);
   }
 }
 assert.equal(endings.size,8);
});
test('only an explicit play action can pin a lead, and all mode clears it',()=>{
 const {record}=setup();record('lead','k');
 const src=six.prepare(`const saved=record('lead');const control={worn(id,play){record('lead',id);}};
 function select(h){record('lead',h?.id||'');}
 function shuffle32(){select(null)}
 function playHero(h){select(h)}
 function pick(key){playHero(Leads.byId(key))}`,'game.js');
 const {saved,control,pick}=vm.runInNewContext(src+';({saved,control,pick})',{record,Leads:{byId:id=>({id})}});
 assert.equal(saved,undefined);
 control.worn('p',false);assert.equal(record('lead56'),undefined);
 control.worn('p',true);assert.equal(record('lead56'),'p');
 pick('k');assert.equal(record('lead56'),'k');
 pick('all');assert.equal(record('lead56'),'');
});
