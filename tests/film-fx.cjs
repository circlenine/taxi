const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/film-fx.js'),'utf8'),{window});
function frame(index,phase,t,bonus){
 let depth=0,calls=[];
 const check=(...args)=>args.forEach(v=>{if(typeof v==='number')assert(Number.isFinite(v))});
 const grad=(...args)=>{check(...args);return {addColorStop:check}};
 const c=new Proxy({
  save(){depth++},restore(){assert(depth>0);depth--},
  createRadialGradient:grad,createLinearGradient:grad
 },{set:(o,k,v)=>{if(typeof v==='string')calls.push([k,v]);o[k]=v;return true},get:(o,k)=>o[k]??((...args)=>{check(...args);calls.push([k,...args])})});
 window.TNFilmFX.draw(c,960,320,t,index,phase,bonus);
 assert.equal(depth,0);
 assert(calls.length>25);
 return calls;
}
test('all 24 cuts animate, preserve the canvas and freeze on the cabinet clock',()=>{
 for(let i=0;i<24;i++){
  const a=frame(i,'story',.39);
  assert.notDeepEqual(a,frame(i,'story',1.9));
  assert.deepEqual(a,frame(i,'story',.39))
 }
});
test('reach effects, prize cuts and tier turns do not depend on hidden future outcomes',()=>{
 assert.notDeepEqual(frame(0,'reach',1),frame(0,'hot',1));
 assert.deepEqual(frame(0,'bonus',5,26),frame(19,'bonus',18,26));
 const times=[0,2.1,4.7,11,14,25,30,42,45,52,55.9];
 for(const t of times)assert.notDeepEqual(frame(4,'bonus',1,t),frame(4,'bonus',1,t+.1));
 assert.notDeepEqual(frame(4,'bonus',1,55.9),frame(4,'finale',1,55.9));
});
