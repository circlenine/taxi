const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/kaito-fit.js'),'utf8'),{window:page});
// Use the same serialization boundary as the frame. Fixtures contain only
// numeric layout samples and synthetic drawing calls, with no installed game.
const fit=vm.runInNewContext('('+page.TNFitKaito.toString()+')');
function project(name,fixture){
 const revised=fit(fixture,name);
 assert.notEqual(revised,fixture);
 assert.equal(fit(revised,name),revised);
 return vm.runInNewContext(revised)
}
test('the isolated adjustment leaves unrelated scripts and assets alone',()=>{
 const content='const example={k:[1,0],a:[],other:0}';
 for(const file of ['drive33.js','game.html','reels.js','portrait.webp','assets/avatar33.js']){
   assert.equal(fit(content,file),content)
 }
 assert.equal(fit('/* unknown layout */','cast39.js'),'/* unknown layout */');
 assert.doesNotMatch(fit.toString(),/fetch\(|localStorage|indexedDB|\.src\s*=|<\/script/i)
});
test('the shoulder adjustment is local to Kaito and raises the collar',()=>{
 const model=project('avatar33.js','({z:[7,8],k:[1,0],a:[4,3]})');
 assert(model.k[0]>.8&&model.k[0]<.95);
 assert(model.k[1]<0&&model.k[1]>=-5);
 assert.deepEqual([...model.z],[7,8]);
 assert.deepEqual([...model.a],[4,3])
});
test('radio reaction and mouth cover use the same framing above the captions',()=>{
 const shout=[440,'h*.45','s*1.14','t',false].join(',');
 const opening=[394,'h*.5','s','t',true].join(',');
 const layout=project('gold37.js',`(h,s,t)=>{
   const c=null,actor=(_,id,...pos)=>pos;
   return [actor(c,'k',${opening}),[${shout}],[${shout}]]
 }`);
 for(const h of [290,409,524,630]){
   const open=layout(h,Math.min(272,.505*h),2)[0];
   const [,reply,cover]=layout(h,Math.min(306,.55*h),5);
   for(const [x,y,width] of [open,reply]){
     // Top of hair and jaw in the complete, uncut dialogue portrait.
     assert(y-width*.77>0);
     assert(y+width*.69<h*.78);
     assert(x+width*.73<666)
   }
   assert(open[0]+open[2]<666);
   assert(reply[2]>open[2]);
   assert.deepEqual(reply,cover);
   assert.equal(reply[3],5)
 }
});
test('all three cabin shots keep headroom at the shortest supported height',()=>{
 const camera=[20,22,20].map((n,i)=>(i+70)+':.'+n);
 const focal=project('photography.js','({'+camera.join(',')+',other:.4})');
 assert.equal(focal.other,.4);
 for(const [shot,top] of [[70,15],[71,11],[72,7]]){
   // Minimum measured hairline, in a 422 by 182 unscaled frame.
   const scale=1200/422;
   for(const height of [290,360,409,512]){
     const headroom=top*scale+(height-182*scale)*focal[shot];
     assert(headroom>5,shot+' at '+height)
   }
 }
});
