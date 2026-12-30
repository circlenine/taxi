'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const element=()=>({style:{},children:[],append(...xs){this.children.push(...xs)},setAttribute(k,v){this[k]=v}});
const w={document:{createElement:element}};w.window=w;vm.createContext(w);
for(const n of ['art','salon','map'])vm.runInContext(fs.readFileSync(__dirname+'/../web/town-'+n+'.js','utf8'),w);
const salon=w.TNSalon;
function canvas(){
 const calls=[];let depth=0;
 return {calls,get depth(){return depth},save(){depth++},restore(){depth--},scale(){},translate(){},clip(){calls.push('clip')},rect(){},beginPath(){},
  fillRect(x,y,a,b){assert.ok([x,y,a,b].every(Number.isFinite));calls.push([this.fillStyle,x,y,a,b].join(':'))}}
}
function open(state){
 const hud={},calls=[];let picture;
 const ui={button(id,label,on){return hud[id]={...element(),label,on}},text:element,row:element,
   modal(title){assert.equal(title,'美容室')},persist(m){calls.push(m)},close(){calls.push('closed')},
   picture(a,b,draw){picture=canvas();draw(picture);assert.equal(picture.depth,0);return element()}};
 salon.open(state,ui);
 return {hud,calls,preview:()=>picture.calls.join(';'),tap:id=>hud['salon-'+id].on()}
}
const make=()=>({style:[],closet:[],selected:2,coins:40,people:Array.from({length:6},()=>({}))});
test('Appearance and closet migration are bounded, deduplicated, and pure',()=>{
 assert.deepEqual([...salon.clean([-1,'3',0.3,5,null,4,99])],[0,0,0,5,0,4]);
 assert.deepEqual([...salon.clean(null)],[0,0,0,0,0,0]);
 const old=Object.freeze(['0:1','hair-1','xyz','color.3','3:9','hat:2',null,'5:3','6:1','4:0']);
 assert.deepEqual([...salon.owned(old)],['0:1','1:3','3:2','5:3']);
 assert.deepEqual([...salon.owned({'eyes:2':true,'extra:4':false})],['4:2'])
});
test('Try-on is local, one application charges once, returning to default and rewearing are free',()=>{
 const s=make(),before=JSON.stringify(s),shop=open(s),regular=shop.preview();
 shop.tap('pick-1');assert.notEqual(shop.preview(),regular);
 shop.tap('tab-1');shop.tap('pick-2');assert.equal(JSON.stringify(s),before);
 shop.tap('reset');assert.equal(shop.preview(),regular);
 shop.tap('pick-2');shop.tap('tab-0');shop.tap('pick-1');shop.tap('apply');shop.tap('apply');
 assert.equal(s.coins,15);assert.equal(shop.calls.length,2);assert.equal(s.closet.length,2);
 assert.equal(s.people[2].style[0],1);assert.equal(s.people[0].style,undefined);
 const base=open(s);base.tap('pick-0');base.tap('apply');assert.equal(s.coins,15);
 const again=open(s);again.tap('pick-1');again.tap('apply');assert.equal(s.coins,15);assert.equal(s.style[0],1)
});
test('Insufficient coins and a switched driver cannot commit a stale purchase',()=>{
 const s=make(),shop=open(s);
 shop.tap('tab-3');shop.tap('pick-2');
 assert.ok(shop.hud['salon-apply'].disabled);shop.tap('apply');assert.equal(s.coins,40);
 shop.tap('pick-1');s.selected=5;shop.tap('apply');
 assert.equal(s.coins,40);assert.equal(shop.calls.length,0)
});
test('All residents have distinct clothes and accessories. Each zombie injury changes the sprite with a non-graphic cutout',()=>{
 for(let id=0;id<6;id++){
   const poses=new Set();
   for(let n=0;n<6;n++)for(let j=1;j<=5;j++){
     const style=Array(6).fill(0);style[n]=j;
     const c=canvas();salon.preview(c,id,style,{});poses.add(c.calls.join(';'));assert.equal(c.depth,0)
   }
   assert.equal(poses.size,30);
   const stages=new Set();
   for(let injury=0;injury<=3;injury++)for(const zombie of [true,false]){
     const c=canvas();salon.preview(c,id,[],{injury,zombie});
     assert.equal(c.calls.includes('clip'),!!(injury&2));assert.equal(c.depth,0);
     stages.add(c.calls.join(';'))
   }
   assert.equal(stages.size,8)
 }
});
test('Map hides missing residents and keeps visiting players’ outfits separate',()=>{
 const s=make();s.area='home';s.style=[2,3];s.people[1].below=true;
 s.remote={0:{x:55,y:182,area:'home',style:[1],zombie:true,injury:1}};
 const crowd=w.TNTownMap.residents(s);assert.equal(crowd[0].style[0],1);assert.equal(crowd[0].zombie,true);
 assert.equal(crowd[0].injury,1);assert.equal(crowd[1],null);assert.equal(crowd[2].style[0],2)
});
