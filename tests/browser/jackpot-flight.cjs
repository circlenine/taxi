// Run with Playwright installed. The fixture uses the real web assets and
// a synthetic profile. No linked package, user account or remote requests.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../../web');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const styles=index.match(/<link rel="stylesheet" href="[\w.-]+\.css[^"]*">/g);
const scripts=index.match(/<script src="[\w.-]+\.js[^"]*"><\/script>/g)
 .filter(s=>/src="(film[^"]*|slot-controls|slot-flight|jackpot-flight|prologue)\.js\?/.test(s));
const doc='<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+
 styles.join('')+'<style>body{margin:0}#tnRace{margin:12px auto;width:94%;max-width:440px;position:relative}</style><div id=tnRace></div>'+scripts.join('');
function serve(req,res){
 const name=new URL(req.url,'http://localhost').pathname;
 if(name==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(doc)}
 if(!/^\/(film\/)?[\w.-]+\.(js|css|webp|mp4|woff2?)$/.test(name)){res.writeHead(404);res.end();return}
 const file=path.join(root,name);
 const size=fs.statSync(file).size;
 const type={js:'application/javascript',css:'text/css',mp4:'video/mp4',webp:'image/webp'}[name.split('.').pop()]||'application/octet-stream';
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
 const start=range?+range[1]:0,end=range&&range[2]?Math.min(+range[2],size-1):size-1;
 res.writeHead(range?206:200,{'content-type':type,'accept-ranges':'bytes','content-length':end-start+1,
   ...(range?{'content-range':'bytes '+start+'-'+end+'/'+size}:{})});
 fs.createReadStream(file,{start,end}).pipe(res)
}
async function check(engine,url,width){
 const browser=await require('playwright')[engine].launch();
 try{
   const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width,height:840},locale:'ja-JP'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   await p.evaluate(()=>{
     localStorage.setItem('test/prologue-1',JSON.stringify({pt:835}));
     window.demo=TNPrologue.mount(document.getElementById('tnRace'),{unified:true,key:'test',blocked:()=>false});
     demo.show(true);demo.message('idle','本編未連携');
     window.heights=new Set();
     window.frameCheck=requestAnimationFrame(function measure(){
       heights.add(['.np','.np-scene','.np-reels','.tnc-bar'].map(n=>{
         const r=document.querySelector(n).getBoundingClientRect();
         return [r.x,r.y,r.width,r.height].join(',')
       }).join('|'));
       window.frameCheck=requestAnimationFrame(measure)
     })
   });
   const more=p.locator('.tnc-more'),button=p.locator('.np-action');
   assert.equal(await p.locator('.tnc-bar button:visible').count(),3);
   assert.equal(await p.locator('video').count(),0);
   assert.equal(await p.locator('.np-reels > canvas:visible').count(),1);
   const measures=await p.evaluate(()=>{
     const [pt,win]=document.querySelectorAll('.np-count');
     // Mirror the installed player's meter markup without importing a
     // portrait sheet or requiring a signed-in player for this test.
     const frame=document.createElement('section');
     frame.id='game';frame.className='tnc';
     frame.style.cssText='position:fixed;visibility:hidden;inset:0 auto auto 0';
     frame.innerHTML='<div id="machine"><div id="counter"><small id="counterTitle" data-chars="5">STORY</small><b id="games" data-chars="3">4/6</b></div></div>';
     document.body.append(frame);
     const story=frame.querySelector('#counter'),box=pt.getBoundingClientRect();
     story.style.cssText='display:grid;height:'+box.height+'px;width:'+box.width+'px';
     const read=panel=>Array.from(panel.children,el=>{
       const s=getComputedStyle(el),r=el.getBoundingClientRect(),base=panel.getBoundingClientRect();
       return [s.fontFamily,s.fontSize,s.fontWeight,s.fontStyle,s.letterSpacing,r.y-base.y,r.height,r.width<=base.width]
     });
     const main=read(story);frame.remove();
     return [read(pt),read(win),main]
   });
   assert.deepEqual(measures[0],measures[1]);
   assert.deepEqual(measures[0],measures[2]);
   assert(measures.every(pair=>pair.every(line=>line.at(-1))));
   assert.equal(await button.innerText(),'一時停止');
   await button.tap();
   const parked=await p.evaluate(()=>localStorage.getItem('test/prologue-1'));
   await p.locator('.np-sound').tap();
   await more.tap();await p.locator('[data-fn=film]').tap();
   assert.equal(await button.innerText(),'体験を終了');
   const waitPos=async sec=>p.waitForFunction(s=>document.querySelector('.np-film').dataset.source==='nitro'&&
     [...document.querySelectorAll('video')].some(v=>v.src.endsWith('nitro61.mp4')&&v.currentTime>s&&!v.paused),sec,{timeout:20000});
   await waitPos(3);
   await more.tap();
   const stopped=()=>p.evaluate(()=>Array.from(document.querySelectorAll('video'),v=>[v.currentTime,v.paused]));
   const pause=await stopped();
   assert(pause.every(([,off])=>off));await p.waitForTimeout(350);assert.deepEqual(await stopped(),pause);
   await p.locator('.tnc-dismiss').tap();
   await waitPos(8);
   await p.waitForFunction(()=>document.querySelector('.np-action').innerText==='再開',null,{timeout:8500});
   assert.equal(JSON.parse(await p.evaluate(()=>localStorage.getItem('test/prologue-1')))?.pt??0,JSON.parse(parked)?.pt??0);
   assert.equal(await p.evaluate(()=>heights.size),1);
   await more.tap();await p.locator('[data-fn=film]').tap();await button.tap();
   assert.equal(await button.innerText(),'再開');
   await p.evaluate(()=>{cancelAnimationFrame(frameCheck);demo.destroy()});
   assert.equal(await p.locator('video').count(),0);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
async function main(){
 const server=http.createServer(serve);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const run=(engine,width)=>check(engine,'http://127.0.0.1:'+server.address().port+'/',width).then(()=>console.log(engine,width,'OK'));
 try{await Promise.all([run('webkit',430),run('chromium',320)])}finally{server.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
