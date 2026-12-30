'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/town-interiors.js','utf8'),sandbox);
const {draw,ride}=sandbox.window.TNInteriors;
function canvas(){
 const gradient={addColorStop(){}};
 let depth=0;
 return {count:0,art:[],labels:[],save(){depth++},restore(){depth--},get depth(){return depth},
  translate(){},scale(){},beginPath(){},rect(){},clip(){},createLinearGradient(){return gradient},createRadialGradient(){return gradient},
  fillText(v){this.labels.push(v)},fillRect(x,y,w,h){
    if(![x,y,w,h].every(Number.isInteger)||w<0||h<0)throw Error('invalid pixel geometry');
    this.count++;this.art.push([x,y,w,h,this.fillStyle].join(':'))
  }}
}
test('The three amusement tables have distinct names and no betting controls',()=>{
 const c=canvas();draw(c,{area:'casino',now:2555,hour:0});
 assert.deepEqual(c.labels,['チェス','麻雀','大富豪']);assert.equal(c.depth,0)
});
test('Five apartment upgrades and three lighting phases are distinct with no state leakage',()=>{
 const scenes=new Set();
 for(let room=1;room<=5;room++)for(const hour of [6,10,23]){
   const c=canvas();draw(c,{area:'room',room,hour,vehicle:0,now:2733});
   assert.equal(c.depth,0);assert.ok(c.count>500);scenes.add(c.art.join(';'))
 }
 assert.equal(scenes.size,15)
});
test('Walking, bicycle, scooter, car and taxi differ. Ride icons leave the transform intact',()=>{
 const icons=new Set();
 for(let i=0;i<5;i++){
   const c=canvas();ride(c,i,222,180,-1,1300);
   assert.equal(c.depth,0);assert.equal(c.count===0,i===0);icons.add(c.art.join(';'))
 }
 assert.equal(icons.size,5)
});
