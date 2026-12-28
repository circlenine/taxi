'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/jackpot-flight.js'),'utf8'),{window});

// Exercise the insertion points of the immutable installed player with a
// minimal clock. No art, account data or original movie files in this test.
function rig(cast,drive){
 const log=[],N={},root={Night23:N,Vault38:{dispose(){},paint(c,m){log.push(['vault',m.age])}},
   TNCut66:{fullMotion:()=>cast,play(c,w,h,q){assert.equal(q.ordinary,true);log.push(['cast',q.t]);return true}}};
 const film=root.Nitro61=window.TNJackpot61({
   warm(){},stop(){},ready:()=>drive,paint(c,w,h,u){log.push(['flight',u]);return true}
 },true);
 const clock=film.prepare(`(p,amount)=>{
   let decision,knocks,fare34,plan,phase='result',since=0,t=0,nextAt=14.62,tailAt=14.62;
   decision=null;knocks=0;fare34=0;plan=p;
   for(let i=0;i<410;i++){
     const delta=.1;
     t+=Math.min(.11,Math.max(delta,0));
   }
   return [nextAt,tailAt,amount]
 }`,'timeline.js');
 const paint=film.prepare(`(function render(c,raw){
   c={};const h=675,m=raw,p=m.plan;
   if(p.devil38&&root.Vault38)root.Vault38.paint(c,m,h,{});
   else prize(c,m,h);
 })`,'screen23.js');
 const begin=vm.runInNewContext(clock,{root});
 const render=vm.runInNewContext(paint,{root,N,prize(c,m){log.push(['prize',m.age])}});
 return {N,begin,at(age,devil38=true){render({},{age,plan:{devil38},amount:500,result:true});return log.pop()}}
}
for(const cast of [false,true])for(const drive of [false,true]){
 test('installed payout clock, cast='+cast+', flight='+drive,()=>{
   const {N,begin,at}=rig(cast,drive);
   const extra=(Number(cast)+Number(drive))*12;
   const [next,tail,win]=begin({slot23:true},500);
   assert.equal(win,500);assert.equal(N.jackpotSec,14+extra);
   assert(Math.abs(next-(14.62+extra))<1e-6&&next===tail);
   assert.deepEqual(at(9),['vault',9]);
   if(cast)assert.deepEqual(at(11.8),['cast',1]);
   if(drive)assert.deepEqual(at((cast?12:0)+11.8),['flight',1]);
   assert.deepEqual(at(13+extra),['vault',13]);
   assert.deepEqual(at(13+extra,false),['prize',13]);
   assert.equal(begin({slot23:true},30)[0],14.62);
   assert.equal(N.jackpotSec,14);assert.equal(N.cast72,0);assert.equal(N.drive72,0);
 });
}

test('the installed jackpot uses the existing full-stage wardrobe clock for six complete performances',()=>{
 const cut=window.TNJackpot61({},true);
 const seen=new Set(),player={fullMotion:()=>true,play(c,w,h,q){
   assert(q.ordinary&&!q.choice&&!q.result&&!q.hot);
   assert.equal(q.age,q.t%2);
   seen.add(Math.floor(q.t*8));return true
 }};
 for(let i=0;i<288;i++)assert(cut.cast(player,{},1200,675,i/24));
 assert.equal(seen.size,96);
 assert.equal(cut.cast(player,{},1200,675,12),false);
 assert.equal(cut.cast({fullMotion:()=>false},{},1200,675,1),false);
});
