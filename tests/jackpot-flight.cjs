'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file));
const window={};
vm.runInNewContext(read('jackpot-flight.js').toString(),{window});
test('only a settled, decoded 040 win extends the clock, once, including the epilogue',()=>{
 let ready=true;
 const effect=window.TNJackpot61({ready:()=>ready},true);
 const code=effect.prepare(`
   let t=0,since=0,phase='result',nextAt=16,tailAt=14,amount=500,plan,decision,knocks,fare34;
   function begin(p){decision=null;knocks=0;fare34=0;plan=p;t=0;tailAt=14;nextAt=16}
   function tick(delta){t+=Math.min(.11,Math.max(delta,0));}
   function run(win,status){
     begin({slot23:true});amount=win;phase=status;
     for(let i=0;i<255;i++)tick(.05);
     return [root.Night23.jackpotSec,tailAt,nextAt]
   }
   run`,'timeline.js');
 const run=vm.runInNewContext(code,{root:{Night23:{jackpotSec:14},Nitro61:effect}});
 assert.deepEqual([...run(500,'result')],[26,26,28]);
 assert.deepEqual([...run(0,'result')],[14,14,16]);
 assert.deepEqual([...run(500,'spin')],[14,14,16]);
 ready=false;
 assert.deepEqual([...run(500,'result')],[14,14,16]);
 assert.equal(effect.prepare('game','other.js'),'game');
 assert.equal(window.TNJackpot61({},false).prepare('t+=Math.min(.11,Math.max(delta,0));','timeline.js'),'t+=Math.min(.11,Math.max(delta,0));');
});
test('audio follows the visible flight, honours FX off and never repeats a crossed cue',()=>{
 let drawn=true,hits=0,stopped=0;
 const effect=window.TNJackpot61({paint:()=>drawn,stop:()=>{}},true);
 const ac={createBuffer:(_,size)=>({getChannelData:()=>new Float32Array(size)})};
 function step(t,on=true){
   effect.paint(null,1200,500,t);
   effect.sound(ac,()=>{hits++;return {stop(){stopped++}}},t,on)
 }
 step(.28);step(.28);assert.equal(hits,1);
 step(1,false);assert.equal(stopped,1);
 drawn=false;step(6.26);drawn=true;step(6.29);assert.equal(hits,1);
 step(10.33);assert.equal(hits,2);
 effect.stop();assert.equal(stopped,2);
 step(.27);step(6.27);step(10.34);assert.equal(hits,5)
});
test('embedded movie matches its fixed local asset, decoder and resource pins',()=>{
 const clip=read('film/nitro61.mp4'),html=read('index.html').toString(),player=read('slot-data.js').toString();
 const sha=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
 assert.equal(clip.toString('ascii',4,8),'ftyp');
 assert(clip.indexOf('moov')<clip.indexOf('mdat'));
 assert(player.includes(sha(clip))&&player.includes('clip.size==='+clip.length));
 assert(player.includes("media-src blob:;")&&player.includes("connect-src blob:;"));
 for(const file of ['slot-flight.js','jackpot-flight.js','film.js','slot-data.js','prologue.js'])
   assert(html.includes(file+'?v='+sha(read(file)).slice(0,12)),file);
});
