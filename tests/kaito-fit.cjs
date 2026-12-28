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
test('the shoulder adjustment is local to Kaito and clears the jaw',()=>{
 const model=project('avatar33.js','({z:[7,8],k:[1,0],a:[4,3]})');
 assert(model.k[0]>.8&&model.k[0]<.95);
 assert(model.k[1]>=3&&model.k[1]<=5);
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
test('all three cabin shots keep hair and shoulders inside the camera gate',()=>{
 const camera=[20,22,20].map((n,i)=>(i+70)+':.'+n);
 const shotSize=project('photography.js',`(k,h,hat=0)=>{
   const root={Movie33:{find:()=>({hat})}}, {min,max}=Math,sw=422,sh=182,focal={${camera.join(',')},other:.4};
   const span=max(1200,h*sw/sh),high=span*sh/sw;
   const aim=focal[k];
   const y=(h-high)*aim;
   return [span,high,y]
 }`);
 for(const [shot,top] of [['70',8],['71',5],['72',5]]){
   // Lowest measured clearance across the eight poses and both face paths.
   for(const h of [290,360,409,512,630]){
     const [span,high,y]=shotSize(shot,h),scale=span/422;
     assert(Math.abs(high/182-scale)<1e-6);
     assert(top*scale+y>5,shot+' at '+h);
     assert(147*scale+y<h,shot+' shoulder at '+h);
     assert(high>=h && high<=1.106*h);
     assert.equal(shotSize('other',h)[0],Math.max(1200,h*422/182));
     const tops=[-14,-20,-16,-15,-19,-24,13,-33,-27,-40,-14,-28];
     tops.forEach((line,i)=>{
       const [w,v,offset]=shotSize(shot,h,i+1);
       assert(offset+line*w/422>0);
       assert(offset+147*w/422<h);
       assert(offset+v>=h);
       assert(Math.abs(w/422-v/182)<1e-6);
     });
   }
 }
});
test('twelve action poses share a steady camera with room above the hair or hat',()=>{
 const model=project('combat23.js',`(id,hat)=>{
   const root={Movie33:{find:()=>({hat})}},scale=1,n=0,cols=4,image={},fw=516,fh=258,floor=Math.floor;
   let offset=0;
   const c={scale(){},translate(x,y){offset+=y},drawImage(){},fillRect(){},
     createLinearGradient(){return {addColorStop(){}}}};
   c.scale(scale,scale);
 c.drawImage(image,(n%cols)*fw);
   return offset
 }`);
 const poses=[-15,-14,-14,-13,-8,10,3,6,-2,-3,-8,-2];
 for(const y of poses)assert(model('k',0)+y>=5);
 const top=[-31,-36,-33,-33,-33,-40,-6,-43,-39,-48,-27,-45];
 top.forEach((y,i)=>{
   assert(model('k',i+1)+y>=5);
   assert.equal(model('p',i+1),0)
 });
});
test('the verified player actually loads every fitted module before making script URLs',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../web/slot-data.js'),'utf8');
 const names=src.match(/const names=\[([\s\S]*?)\]\.map\(n=>n\+'\.js'/);
 assert(names);
 const loaded=new Set([...names[1].matchAll(/'([^']+)'/g)].map(m=>m[1]+'.js'));
 const cases=[...fit.toString().matchAll(/case '([^']+\.js)':/g)];
 assert(cases.length>=12);
 for(const [,file] of cases)assert(loaded.has(file),file);
 assert(src.includes('fitKaito(source,name)'));
});
test('the fallback jacket has the same anchor and does not scale the head or other drivers',()=>{
 const draw=project('actors37.js',`(id,headOnly)=>{
  const calls=[],opts={headOnly},b={},o={};
  const c={save:()=>calls.push('save'),restore:()=>calls.push('restore'),
     translate:(x,y)=>calls.push([x,y]),scale:(x,y)=>calls.push([x,y])};
  const clothes=()=>calls.push('body');
  if(!opts.headOnly)clothes(b,o);
  calls.push('head');return JSON.stringify(calls)
 }`);
 assert.deepEqual(JSON.parse(draw('k',false)),['save',[0,4],[.858,1],'body','restore','head']);
 assert.deepEqual(JSON.parse(draw('k',true)),['head']);
 assert.deepEqual(JSON.parse(draw('p',false)),['body','head']);
});
test('gold shot and cover track one another through the transformation',()=>{
 const camera=project('gold37.js',`(id,h)=>{
   const {min}=Math,x=579,y=h*.504,s=min(301,h*.449),w=min(301,h*.449)*1.15;
   return [[x,y,s*1.15],[579,h*.504,w]]
 }`);
 for(const h of [290,409,524,630]){
   const [subject,cover]=camera('k',h);
   assert.deepEqual(subject,cover);
   assert(subject[1]+subject[2]*.72<h*.78);
   assert.equal(camera('p',h)[0][1],h*.504);
 }
});
test('the two-choice windshield card preserves the driver aspect ratio',()=>{
 const render=project('mirror36.js',`(w,h,hero)=>{
   const root={Avatar33:{draw(){observed=s}}},look={hero},i=0,t=0;
   let s=w/1200,observed=0,saved;
   const c={save(){saved=s},restore(){s=saved},translate(){},scale(x){s*=x}};
   if(!i){root.Avatar33.draw(c,look,601,201,225,t,{power:.01})}
   return [observed,s]
 }`);
 for(const [w,h] of [[420,150],[360,140],[1200,410]]){
   const [k,street]=render(w,h,'k');
   assert(Math.abs(k-h/410)<1e-6);
   assert.equal(street,w/1200);
   assert.equal(render(w,h,'a')[0],street)
 }
});

test('later radio posture, cabin and jacket use the same framing as the installed player',()=>{
 const jacket=project('avatar33.js','({k:[.835,-2],a:[.95,1]})');
 assert.deepEqual([...jacket.k],[.858,4]);
 assert.deepEqual([...jacket.a],[.95,1]);
 const radio=project('gold37.js',"(h,s,t)=>{const c=null,actor=(_,id,...pos)=>pos;return actor(c,'k',394,h*.5,s*.93,t,false)}");
 assert.deepEqual([...radio(1000,100,2)],[384,407,86,2,false]);
 const cabin=project('kaito-driver.js',"(registered,day,size)=>{function cabinPlate(){} return registered?size:62;}");
 assert.equal(cabin(false,false,50),66);
 assert.equal(cabin(false,true,50),64)
});

test('each moving steering exposure uses one complete portrait, matching gear and a clean canvas',()=>{
 const fixture="function draw(c,id,q,w,h,face,time=q*2.2,talking=false){\n throw Error('old cabin');\n}\ndraw";
 const src=fit(fixture,'kaito-driver.js');
 assert.notEqual(src,fixture);
 assert.equal(fit(src,'kaito-driver.js'),src);
 const base={hero:'k',colors:{coat:'#102030'}};
 let art,look,depth=0,calls=[];
 const root={
   Closet33:{look:()=>base},Movie33:{find:()=>look},
   Cast39:{available:id=>id==='k',fileFor:()=>art,
     draw:(_,id,x,y,w,t,o)=>calls.push(['portrait',id,x,y,w,t,o.talk,o.fixed,o.headOnly]),
     gear:(_,l,x,y,w,t,o)=>calls.push(['gear',l,x,y,w,t,o.talk,o.fixed,o.headOnly])},
   Avatar33:{outfit:(_,l,x,y,w,neck)=>calls.push(['outfit',l,x,y,w,neck])}
 };
 const moves=[];
 const c=new Proxy({
   save(){depth++},restore(){assert(--depth>=0)},
   scale(x,y){assert.equal(Math.abs(x),y)},
   translate(x,y){moves.push([x,y])},
   createLinearGradient:()=>({addColorStop(){}}),
   drawImage:(im,x,y,w,h)=>calls.push(['photo',w/h,im.width/im.height])
 },{get:(o,k)=>o[k]||(()=>{})});
 const draw=vm.runInNewContext(src,{root,films:{70:1,71:1,72:1},
   Path2D:class{constructor(d){assert.doesNotMatch(d,/NaN|undefined|Infinity/)}},
   actor:(_,t,o)=>calls.push(['actor',o.talk]),
   wear:(_,l)=>calls.push(['wear',l]),lighting:image=>({image})});
 for(art of ['cast39/k40.webp','cast39/k45.webp']){
   const width=art.includes('k45')?81:86;
   for(const id of ['70','71','72']){
     const turn=new Set();
     for(let i=0;i<8;i++){
       const talk=i%2===0;
       look={...base,hat:1,eyes:2};calls=[];moves.length=0;
       draw(c,id,i/7,424,184,undefined,i,talk);
       assert.equal(depth,0);
       assert(moves.flat().every(Number.isFinite));
       assert.deepEqual(calls,[['portrait','k',0,0,width,i,talk,true,undefined],
         ['gear',look,0,0,width,i,talk,true,undefined]]);
       turn.add(moves.find(([x,y])=>y>74&&y<81)[0]);
       look={...base,coat:1};calls=[];
       draw(c,id,i/7,842,368,undefined,i,talk);
       assert.equal(depth,0);
       assert.deepEqual(calls,[['outfit',look,0,0,width===81?78:84,true],['actor',talk],['wear',look]]);
       look=base;calls=[];
       draw(c,id,i/7,424,184,{width:90,height:120},i,talk);
       assert.equal(depth,0);
       assert.deepEqual(calls.slice(1),[['photo',.75,.75],['wear',look]]);
     }
     if(id==='71')assert(turn.size>=6,'the torso follows steering into and out of the corner');
   }
 }
});
