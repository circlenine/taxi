// Optional browser coverage. Uses no account, network, or database.
'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
let chromium;
try{({chromium}=require('playwright'));} catch{}
const executablePath=process.env.CHROME_BIN || (fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
const enabled=chromium && (executablePath || fs.existsSync(chromium.executablePath()));
const file=name=>fs.readFileSync(path.join(__dirname,'../web',name),'utf8');
const html=file('index.html');
const styles=[...html.matchAll(/<link rel="stylesheet" href="([\w.-]+\.css)/g)].map(m=>file(m[1])).join('\n');
const fixture=`<!DOCTYPE html><html lang="ja"><meta charset=utf-8>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>${styles}
:root{--topH:67px;--dockH:86px}
#hdr,#taxiDock{position:fixed;inset:auto 0 0 0;z-index:1610}
#hdr{top:0;bottom:auto;height:67px}
#taxiDock{height:86px}
</style><body data-hand="r"><div class="wrap">
<header id="hdr"></header><div id="panesTop"><div class="bncard"></div></div>
<div style="height:100vh"></div><div id="taxiDock"></div></div>
<script>
function bnAcceptPos_(p){} let records=[],ME={user:{id:"unit"}},names={unit:'ポンコツ'},rideLoadFailed=false,lastRideLoad=1;
let bnPlate_,bannerSvg,bnDrawMap_,refreshDriveSky_;
function bannerCard(){return '<div class="bncard">'+bannerSvg()+'</div>'}
function syncRides_(){} function sayFaceSrc(){return ''} function funOff(){return false}
function troAll(){return []} function troLv(){return {lv:1}} function accountKey_(k){return k+'.'+ME.user.id}
window.store=()=>JSON.parse(localStorage.getItem(accountKey_('tn.garage.v1')));
</script>${['roof-signs.js','crew.js','garage.js','car-sports.js','car-service.js','car-special.js','race-art.js','race-night.js','drive-log.js','drive-map.js','drive-front.js','drive-events.js','race.js','track.js'].map(s=>'<script>'+file(s)+'</script>').join('')}</body></html>`;
const errors=[];
let browser,page;
before(async()=>{
  if(!enabled)return;
  browser=await chromium.launch({executablePath,headless:true});
  page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:844,height:390}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:fixture}):r.abort());
  await page.goto('https://example.invalid/');
  page.setDefaultTimeout(2800);
  await page.waitForSelector('[data-drive-play]');
});
after(async()=>{await browser?.close();assert.deepEqual(errors,[])});
const run=(name,fn)=>test(name,{skip:enabled?false:'Install Playwright Chromium or set CHROME_BIN'},fn);
const tap=selector=>page.locator(selector).tap();
const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
async function visible(css,desc){
  const failures=await page.evaluate(css=>[...document.querySelectorAll(css)].filter(el=>{
    const r=el.getBoundingClientRect();
    if(!r.width || !r.height || r.bottom>innerHeight+1 || r.right>innerWidth+1 || r.left<0 || r.top<0)return true;
    for(const f of [.08,.5,.92]){
      const top=document.elementFromPoint(r.x+r.width*f,r.y+r.height*f);
      if(!top || !el.contains(top))return true;
    }
    return false;
  }).map(el=>[el.outerHTML.slice(0,75),el.getBoundingClientRect().toJSON()]),css);
  assert.deepEqual(failures,[],desc+' '+JSON.stringify(failures));
}
run('parked playback only, garage and gacha stay reachable with either hand and both orientations',async()=>{
  for(const [width,height] of [[844,390],[568,320],[640,360],[932,430],[740,360],[480,320],[320,568],[375,667],[430,932],[1024,768]])for(const hand of ['r','l']){
    const desc=width+'x'+height+hand;
    await page.setViewportSize({width,height});
    await page.evaluate(hand=>{document.body.dataset.hand=hand;scrollTo(0,0)},hand);
    await settle();
    await visible('.tnrx-toolbar button',desc);
    assert.equal(await page.locator('[data-race-auto],[data-race-manual],[data-race-key],[data-race-item]').count(),0);
    assert.equal(await page.textContent('[data-drive-play]'),'停車中に再生');
    await tap('[data-drive-play]');await settle();
    assert.equal(await page.textContent('[data-drive-play]'),'再生を終了');
    await tap('[data-drive-play]');
    await tap('[data-drive-route]');await settle();
    await visible('[data-trip-close]',desc+' close');
    await tap('[data-trip-close]');
    await tap('[data-race-garage]');
    await visible('[data-g-tab],[data-g-close],[data-g-plate]',desc+' garage');
    await tap('[data-g-tab="draw"]');
    assert.equal(await page.locator('[data-g-draw-kind]').count(),4);
    await visible('[data-g-close],[data-g-act="draw"],[data-g-draw-kind]',desc+' draw');
    await tap('[data-g-close]');
  }
});
run('motion parks the view, trace remains off until requested and breaks on reopen',async()=>{
  await page.setViewportSize({width:430,height:932});
  await page.evaluate(()=>{window.fixtureTime=Date.now()-50000;
    window.fix=(s,lo,speed)=>bnAcceptPos_({timestamp:fixtureTime+s*1000,coords:{latitude:34.7,longitude:lo,accuracy:5,speed}});
    fix(0,135,0)});
  const stored=()=>page.evaluate(()=>localStorage.getItem('tn.free.path.v1.unit'));
  assert.equal(await stored(),null);
  await tap('[data-drive-route]');await tap('[data-trip-toggle]');await tap('[data-trip-close]');
  await page.evaluate(()=>fix(12,135,0));
  await tap('[data-drive-play]');
  await page.evaluate(()=>fix(18,135.0006,9));
  assert.ok(await page.isDisabled('[data-drive-play]'));
  assert.equal(await page.getAttribute('[data-drive-play]','aria-pressed'),'false');
  await page.evaluate(()=>{fix(19,135.0006,0);fix(29,135.0006,0)});
  assert.equal(await page.getAttribute('[data-drive-play]','aria-pressed'),'false');
  assert.equal(JSON.parse(await stored()).length,2);
  await page.reload();await page.waitForSelector('[data-drive-route]');
  await page.evaluate(()=>bnAcceptPos_({timestamp:Date.now(),coords:{latitude:34.71,longitude:135.004,accuracy:8,speed:0}}));
  await tap('[data-drive-route]');
  assert.equal(await page.textContent('.trip-type'),'未計測');
  await tap('[data-trip-older]');
  assert.equal(await page.textContent('.trip-type'),'GPS記録');
  await tap('[data-trip-play]');await settle();
  assert.match(await page.textContent('.d-label'),/記録した経路/);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.equal(await page.getAttribute('[data-drive-play]','aria-pressed'),'false');
  await tap('[data-drive-route]');
  await tap('[data-trip-clear]');await tap('[data-trip-yes]');
  assert.equal(await stored(),null);
  await tap('[data-trip-toggle]');await tap('[data-trip-close]');
  assert.equal(await page.evaluate(()=>store().points),10000);
});
run('award once per ride, preserve unsaved plate during refresh, reject stale draws and storage failures',async()=>{
  const points=()=>page.evaluate(()=>store().points);
  assert.equal(await points(),10000);
  await tap('[data-race-garage]');
  await tap('[data-g-plate]');
  await page.fill('#ggPlateNo','０４２');
  await page.locator('#ggPlateNo').blur();
  await page.evaluate(()=>{records=[{id:'demo1',date:'2026-01-01',place:'駅前',user_id:'unit',made:new Date().toISOString(),source_key:'unit1'}];syncRides_()});
  await page.waitForFunction(()=>store().points===10130);
  assert.equal(await page.inputValue('#ggPlateNo'),'０４２');
  await tap('[data-g-act="plate"]');
  await page.waitForFunction(()=>store().plate==='042');
  await page.evaluate(()=>{records=[{...records[0],id:'demo2'}];syncRides_()});
  await settle();assert.equal(await points(),10130);
  await tap('[data-g-tab="draw"]');
  // Simulate another tab committing before delivery of its storage event.
  await page.evaluate(()=>localStorage.setItem('tn.garage.v1.unit',JSON.stringify({...store(),points:9800})));
  await tap('[data-g-act="draw"]');
  await page.waitForFunction(()=>document.querySelector('.gg-status').textContent.includes('別の画面'));
  assert.equal(await points(),9800);
  await page.evaluate(()=>{for(let n=0;n<2;n++)document.querySelector('[data-g-act="draw"]').click()});
  await page.waitForFunction(()=>store().points===9700);
  assert.equal(await page.evaluate(()=>store().owned.length),1);
  await page.waitForFunction(()=>!document.querySelector('#tnGarage').hasAttribute('aria-busy'));
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
  await tap('[data-g-act="draw"]');
  await page.waitForFunction(()=>document.querySelector('[data-g-act="draw"]').disabled);
  assert.equal(await points(),9700);
  assert.match(await page.textContent('[data-g-points]'),/—/);
  assert.equal(await page.evaluate(()=>store().owned.length),1);
  await tap('[data-g-close]');
});
run('corrupt storage stays untouched and switching accounts closes the previous garage',async()=>{
  await page.reload();
  await page.waitForSelector('[data-race-garage]');
  await page.evaluate(()=>{
    const broken={...store(),points:9700,daily:{...store().daily,day:'2026-02-31'}};
    localStorage.setItem('tn.garage.v1.unit',JSON.stringify(broken));
  });
  await page.reload();
  await tap('[data-race-garage]');
  await tap('[data-g-tab="draw"]');
  assert.equal(await page.isDisabled('[data-g-act="draw"]'),true);
  assert.equal(await page.evaluate(()=>store().daily.day),'2026-02-31');
  assert.match(await page.textContent('[data-g-points]'),/—/);
  await page.evaluate(()=>{ME={user:{id:'other'}};names.other='シュン';records=[];syncRides_()});
  await page.waitForFunction(()=>store()?.ready&&!document.querySelector('#tnGarage'));
  assert.equal(await page.evaluate(()=>store().points),10000);
  assert.equal(await page.evaluate(()=>store().owned.length),0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tn.garage.v1.unit')).points),9700);
});
