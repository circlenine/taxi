'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/town-locals.js','utf8'),{window});
const {draw,scene}=window.TNLocals;
const kinds='punch sick cop lady grandpa grandma cat chef mage courier musician angler'.split(' ');
function trace(paint){
 const ops=[],stack=[];
 const c={
  save(){stack.push(this.fillStyle)},restore(){assert.ok(stack.length);this.fillStyle=stack.pop()},
  translate(x,y){assert.ok(Number.isInteger(x)&&Number.isInteger(y));ops.push(['move',x,y])},
  scale(a,b){ops.push(['flip',a,b])},
  fillRect(x,y,w,h){
   assert.match(this.fillStyle,/^#[a-f0-9]{6}(?:[a-f0-9]{2})?$/i);
   assert.ok([x,y,w,h].every(Number.isInteger));assert.ok(w>=0&&h>0);
   ops.push([this.fillStyle,x,y,w,h])
  }
 };
 paint(c);assert.equal(stack.length,0);assert.equal(c.fillStyle,undefined);
 return ops
}
const sprite=(kind,phase,t,walk=false,dir=1)=>trace(c=>draw(c,Object.freeze({x:23.6,y:106.7,dir,kind,phase,walk}),t));
test('All 12 residents are different, retain a quiet street palette and animate on the pixel grid',()=>{
 const designs=new Set();
 for(const kind of kinds){
   const ops=sprite(kind,'idle',0);
   designs.add(JSON.stringify(ops));
   assert.deepEqual(ops[0],['move',24,107]);
   assert.ok(ops.length>35);
   for(const [key] of ops){
     if(key[0]!=='#')continue;
     const rgb=key.slice(1,7).match(/../g).map(v=>parseInt(v,16));
     assert.ok(Math.max(...rgb)-Math.min(...rgb)<=86,kind+' '+key)
   }
   assert.ok(sprite(kind,'idle',.2,true,-1).some(([id,x])=>id==='flip'&&x===-1));
   const walking=[0,.08,.16,.24,.32].map(t=>JSON.stringify(sprite(kind,'idle',t,true)));
   assert.ok(new Set(walking).size>=3,kind)
 }
 assert.equal(designs.size,kinds.length)
});
test('Warning, fist, spell, splash, affection, joy and pain render with no changes to simulation state',()=>{
 for(const [kind,phase] of [['cop','warn'],['punch','hit'],['mage','cast'],['sick','vomit'],['lady','heart'],['cat','happy'],['courier','hurt']]){
   const active=sprite(kind,phase,1.3);
   assert.notDeepEqual(active,sprite(kind,'idle',1.3));
   assert.deepEqual(active,sprite(kind,phase,1.3))
 }
});
test('Prison puzzle has four visible states. The pink animation fills the 288×84 banner with no text or external resources',()=>{
 const banner=(kind,t,step)=>trace(c=>scene(c,kind,t,step));
 const states=[0,1,2,3].map(step=>banner('jail',.6,step));
 assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,4);
 const heart=banner('heart',1.5,0);
 assert.equal(heart.filter(([k,x,y,w,h])=>x===0&&w===288&&h===2).length,42);
 assert.notDeepEqual(heart,banner('heart',2.5,0));
 assert.notDeepEqual(states[0],banner('jail',1.5,0))
});
