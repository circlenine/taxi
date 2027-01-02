const {test}=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const js=require('fs').readFileSync(require('path').join(__dirname,'../web/air-break.js'),'utf8');
const saved=new Map();
function setup(){
 const window={sessionStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k),removeItem:k=>saved.delete(k)}};
 vm.runInNewContext(js,{window});return window.TNAirBreak;
}
test('left, right and alternating centre hits, no early pause, exact 60s and remount',()=>{
 let now=100000;const clock=()=>now;
 const a=setup().counter('member-a',clock);
 assert.equal(a.hit(.13).side,-1);assert.equal(a.hit(.8).side,1);
 for(let i=3;i<=19;i++){
  const hit=a.hit();assert.equal(hit.count,i);assert.equal(hit.side,i%2?-1:1);assert.equal(hit.seconds,0);
 }
 assert.equal(a.hit().seconds,60);assert.equal(a.hit(.2),null);
 assert.equal(setup().counter('member-b',clock).left(),0);
 now+=59999;
 const b=setup().counter('member-a',clock);assert.equal(b.left(),1);assert.equal(b.hit(),null);
 now+=1;assert.equal(b.left(),0);assert.equal(b.hit(.5).count,1);assert.equal(saved.size,0);
});
