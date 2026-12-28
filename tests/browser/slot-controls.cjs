// Run with Playwright installed: node tests/browser/slot-controls.cjs
// A synthetic, unlinked session exercises the real opening without any account.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../../web',name),'utf8');
async function check(browser){
 const p=await browser.newPage({isMobile:true,hasTouch:true,locale:'ja-JP',viewport:{width:430,height:820}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const css=[...read('index.html').matchAll(/href="([\w.-]+\.css)\?v=/g)].map(m=>m[1])
   .filter(n=>fs.existsSync(path.join(__dirname,'../../web',n))).map(read).join('\n');
 await p.route('**/*',route=>route.request().isNavigationRequest()?route.fulfill({contentType:'text/html',body:
   '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>'+css+
   'body{margin:0}#tnRace{margin:10px auto;width:94%}</style><div id=tnRace></div>'}):route.abort());
 await p.goto('https://test.invalid/');
 for(const script of ['slot-controls.js','prologue.js'])await p.addScriptTag({content:read(script)});
 await p.evaluate(()=>{
   window.AudioContext=window.webkitAudioContext=undefined;
   localStorage.setItem('test/bg.story21.sound27','1');
   window.retries=0;
   window.game=TNPrologue.mount(document.getElementById('tnRace'),{
     key:'test',blocked:()=>false,unified:true,retry:()=>window.retries++
   });
   game.show(true);
   game.message('failed','本編を起動できませんでした')
 });
 const checkEdges=async selector=>p.evaluate(selector=>{
   const bounds=document.getElementById('tnRace').getBoundingClientRect();
   const list=[...document.querySelectorAll(selector)].filter(el=>el.offsetWidth);
   if(!list.length)throw Error('missing controls');
   for(const el of list){
     const b=el.getBoundingClientRect(),tree=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
     if(b.height<44||b.width<44||b.left<bounds.left||b.right>bounds.right||
        b.top<bounds.top||b.bottom>bounds.bottom||!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
       throw Error('cannot tap '+el.innerText);
     // Centered text with overflow:hidden can lose the last character even
     // with a correct button width. Measure every glyph after layout.
     const range=document.createRange();
     for(let t=tree.nextNode();t;t=tree.nextNode())for(let i=0;i<t.length;i++){
       if(!t.data[i].trim())continue;
       range.setStart(t,i);range.setEnd(t,i+1);
       const g=range.getBoundingClientRect();
       if(g.left<b.left+1||g.right>b.right-1||g.top<b.top||g.bottom>b.bottom)
         throw Error('clipped '+t.data+' at '+innerWidth)
     }
   }
   return list.length
 },selector);
 const bar='.tnc-bar > button',more=p.locator('.tnc-more');
 for(const width of [320,350,375,385,390,393,414,430,480]){
   await p.setViewportSize({width,height:820});
   const box=await p.locator('#tnRace').boundingBox();
   assert.equal(await p.locator('.np-sound').innerText(),'音を出す');
   assert.equal(await checkEdges(bar),3);
   assert.equal(await p.locator('#tnRace button:visible').count(),3);
   await more.tap();await checkEdges('.tnc-sheet button');
   await p.locator('.tnc-dismiss').tap();
   assert.deepEqual(await p.locator('#tnRace').boundingBox(),box)
 }
 await p.waitForFunction(()=>localStorage.getItem('test/prologue-1')!==null);
 assert.equal(await p.locator('.np-action').innerText(),'一時停止');
 await p.locator('.np-action').tap();
 assert.equal(await p.locator('.np-action').innerText(),'再開');
 await more.tap();await p.locator('[data-fn=retry]').tap();
 assert.equal(await p.evaluate(()=>retries),1);
 await p.evaluate(()=>{game.message('loading','');game.message('failed','オフライン')});
 await p.locator('.np-action').tap();await checkEdges(bar);
 assert.equal(await p.locator('.np-action').innerText(),'一時停止');
 await p.locator('.np-action').tap();
 assert.equal(await p.locator('.np-action').innerText(),'再開');
 await more.tap();await checkEdges('.tnc-sheet button');
 await p.locator('[data-fn=mode]').tap();
 assert.equal(await p.locator('.tnc-sheet').isVisible(),false);
 await p.evaluate(()=>game.destroy());
 assert.deepEqual(errors,[]);await p.close()
}
module.exports=check;
if(require.main===module)(async()=>{
 for(const engine of ['webkit','chromium']){
   const browser=await require('playwright')[engine].launch();
   try{await check(browser);console.log(engine,'OK')}finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
