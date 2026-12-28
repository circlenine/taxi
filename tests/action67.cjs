'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createHash,webcrypto}=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,'../web',name));
const run=(file,env)=>vm.runInNewContext(read(file).toString(),env);
const digest=data=>createHash('sha256').update(data).digest('hex');
const names='breach cab clash claw dive door double flare grab guard key lunge radio riposte'.split(' ');
const films={encounter:'film/encounter67.mp4',bridge:'film/battle67.mp4',clash:'film/action67/clash.webp'};
test('both films and their independent exposure decoder are pinned and cached once, even across a cabinet switch',async()=>{
 const window={},requests=[];
 const fetch=async(name,opt)=>{
   requests.push(name);assert.equal(opt.credentials,'omit');assert.equal(opt.redirect,'error');
   return new Response(read(name))
 };
 run('slot-data.js',{window,Blob,crypto:webcrypto,fetch,AbortController,setTimeout,clearTimeout});
 const {action67}=window.TNSlotData;
 for(const name of Object.keys(films)){
   const [one,two]=await Promise.all([action67(name),action67(name)]);
   const src=read(films[name]);
   assert.equal(one,two);assert.equal(one.size,src.length);
   assert.equal(digest(new Uint8Array(await one.arrayBuffer())),digest(src));
   if(name!=='clash'){
     assert.equal(one.type,'video/mp4');
     assert.equal(src.toString('ascii',4,8),'ftyp');
     assert(src.indexOf('moov')<src.indexOf('mdat'))
   }
 }
 assert.equal(await action67('constructor'),null);
 assert.equal(await action67('../index.html'),null);
 assert.deepEqual(requests,Object.values(films));
 const altered=read(films.bridge);altered[1000]^=4;
 const other={};
 run('slot-data.js',{window:other,Blob,crypto:webcrypto,fetch:async()=>new Response(altered),AbortController,setTimeout,clearTimeout});
 assert.equal(await other.TNSlotData.action67('bridge'),null)
});
test('the low-memory fallback uses only the 14 individually verified sheets',()=>{
 const code=read('slot-data.js').toString();
 assert.equal(names.length,14);
 for(const name of names){
   const data=read('film/action67/'+name+'.webp'),len=data.length,offset=0;
   assert(code.includes(digest(data)));assert(code.includes('action67/'+name+'.webp'));
   assert.equal(data.toString('ascii',offset,offset+4),'RIFF');
   assert.equal(data.toString('ascii',offset+8,offset+12),'WEBP');
   assert.equal(data.readUInt32LE(offset+4)+8,len);
 }
});
async function projector(linked=false){
 const window={};run('cinema66.js',{window});
 const build=vm.runInNewContext('('+window.TNCinema66.toString()+')',{Blob,URL,performance,setTimeout,clearTimeout});
 const host={Image:class{naturalWidth=1200;naturalHeight=656},document:{
   body:{appendChild(){}},createElement(){return {style:{},setAttribute(){},play(){},pause(){},load(){},remove(){},removeAttribute(){},error:{code:4}}}
 }};
 const shots={},seen=new Set();
 for(const name of 'dskajp')for(const suffix of ['','2'])shots[name+suffix]=new Blob(['test']);
 const cast=linked?{clip:new Blob(['bad']),plates:shots}:null;
 const ctx={save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},fillRect(){},moveTo(){},lineTo(){},closePath(){},stroke(){},
   createLinearGradient(){return {addColorStop(){}}},
   drawImage(src,...args){assert(args.every(Number.isFinite));seen.add([src.src,...args].join())}};
 const player=build(host,cast,null,()=>{},()=>{});
 for(const name of names)player.receive(name,new Blob([read('film/action67/'+name+'.webp')]));
 const paint=q=>{
   assert.equal(player.play(ctx,960,416,{actor:'p',...q}),true);
   return player.scene
 };
 return {player,ctx,paint,seen}
}
test('unpaired playback has choreography and two real camera paths in every case, even with no media decoder',async t=>{
 const {player,ctx,paint,seen}=await projector();
 t.after(()=>player.destroy());
 const open=new Set();
 for(let f=0;f<24*8;f++)open.add(paint({all:true,age:f/8,t:f/8}));
 assert(open.size>=8);assert(!open.has('road'));
 for(let i=0;i<3;i++){
   const routes=[0,1].map(route=>Array.from({length:12},(_,j)=>{
     const chapter=12*i+j;
     return paint({caseIndex:i,chapter,turn:j%6,route,preview:true,age:1.25,t:j*2.56})
   }));
   assert.deepEqual(routes[0].slice(0,4),routes[1].slice(0,4));
   assert.notDeepEqual(routes[0].slice(4),routes[1].slice(4));
   for(const shots of routes){
     assert(new Set(shots).size>=6);
     assert(!shots.includes('road'));
     assert(shots.some(id=>['clash','strike','parry','guard','umbrella','riposte'].includes(id)))
   }
   if(i===1)assert.deepEqual(routes[0].slice(4,9),['claw','dive','clash','riposte','shatter'])
 }
 for(const actor of 'dskajp'){
   assert.notEqual(paint({solo:true,actor,age:1,turn:1}),'road');
   assert.notEqual(paint({hot:true,actor,hold:.5}),'road');
   assert(player.duel(ctx,1200,490,{t:1,id:actor,opponent:'rival',duration:2.16},true))
 }
 seen.clear();
 const cuts=new Set();
 for(let frame=0;frame<120;frame++){
   assert(player.battle(ctx,960,416,frame/8));
   cuts.add(player.scene)
 }
 assert.equal(cuts.size,5);assert.equal(seen.size,112);
 assert(!player.battle(ctx,960,416,15))
});
test('all four nights keep the six actors and include action during normal dialogue without a reach or jackpot',async t=>{
 const {player,paint}=await projector(true);
 t.after(()=>player.destroy());
 for(let i=0;i<4;i++){
   const actors=new Set(),inserts=new Set();
   for(let turn=0;turn<6;turn++)for(let part=0;part<3;part++){
     const actor='dskajp'[(turn+part)%6];
     const q={caseIndex:i,actor,turn,part,length:Math.max(2.32,player.span(i,turn,part))};
     actors.add(paint({...q,age:.25}));
     const shot=paint({...q,age:1.48});
     if(shot!==actor&&shot!=='road')inserts.add(shot)
   }
   assert.equal(actors.size,6);assert(inserts.size>=5)
 }
});
test('the shipping entry point uses the current projection, sound, bridge and menu code',()=>{
 const html=read('index.html').toString();
 for(const name of ['cinema66','film','ensemble','slot-audio','slot-controls','prologue','slot-data']){
   const file=name+'.js';assert(html.includes(file+'?v='+digest(read(file)).slice(0,12)),file)
 }
});
test('inline picture seeks omit only the audio track, leaving the scored menu master intact',()=>{
 const b=read(films.bridge);
 const code=read('cinema66.js').toString();
 assert(code.includes('if(full.size!=='+b.length+')return full'));
 const offset=Number(code.match(/full\.slice\(0,(\d+)\),'free'/)[1]);
 assert.equal(b.toString('ascii',offset,offset+4),'trak');
 const end=offset-4+b.readUInt32BE(offset-4);
 const box=b.subarray(offset,end);
 assert(box.includes('soun'));assert(!box.includes('vide'));
 assert(b.subarray(0,offset).includes('vide'));
 assert(b.indexOf('mdat')>end)
});

test('all six unpaired drivers are visible and moving in the opening, dialogue, and the matching badges',async t=>{
 const frames=[],labels=[],requests=[];
 const host={document:{body:{}},Image:class{naturalWidth=768;naturalHeight=2304}};
 const ctx={save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},fillRect(){},
   moveTo(){},lineTo(){},closePath(){},stroke(){},fillText(text){labels.push(text)},
   createLinearGradient(){return {addColorStop(){}}},
   drawImage(im,x,y){frames.push([Math.floor(y/384),Math.floor(y/192)*4+Math.floor(x/192)])}};
 const window={};
 run('cinema66.js',{window,Blob,URL,performance,setTimeout,clearTimeout});
 const player=window.TNCinema66(host,null,null,null,name=>requests.push(name));
 t.after(()=>player.destroy());
 assert.equal(player.play(ctx,960,416,{all:true,age:0}),false);
 assert.equal(requests[0],'dispatch');
 const data=read('film/dispatch68.webp');
 assert.equal(data.toString('ascii',8,12),'WEBP');
 assert(read('slot-data.js').toString().includes(digest(data)));
 player.receive('dispatch',new Blob([data]));
 assert(player.play(ctx,960,416,{all:true,age:.2}));
 assert.equal(player.scene,'cast');
 assert.deepEqual(frames.map(f=>f[0]),[0,1,2,3,4,5]);
 for(const [i,id] of [...'dskajp'].entries()){
   frames.length=0;
   for(let n=0;n<8;n++)assert(player.radio(ctx,960,416,id,(n+.1)/6,'right',n===0));
   assert.equal(new Set(frames.map(f=>f[1])).size,8);
   assert(player.badge(ctx,id,0,0,72));
   assert.equal(frames.at(-1)[1],i*8);
   assert(frames.every(f=>f[0]===i));
 }
 assert.deepEqual(labels,['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ']);
});
