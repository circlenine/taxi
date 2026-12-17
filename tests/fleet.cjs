// All balances, names and rides here are disposable fixtures. No production calls.
'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const crew=require('../web/crew.js');
const bodies=crew.catalog.filter(i=>i.slot==='body');
const groups=[...new Set(bodies.map(i=>i.group))];
const stock={dai:'crown',shun:'crown',kai:'crown',jin:'jpn',pon:'jpn',ana:'sienta'};
const fresh=()=>crew.initial(1,Date.parse('2026-12-17T02:00:00Z'));
const vehicle=(s,user,preview)=>crew.snapshot(s,user,1,[],'',preview).driver;

test('the six taxis start black, with their own body, plate and no additional chassis',()=>{
  assert.equal(crew.crew.length,6);
  assert.deepEqual(crew.crew.map(d=>d.id).sort(),Object.keys(stock).sort());
  for(const d of crew.crew){
    const car=vehicle(fresh(),d);
    assert.equal(car.model,stock[d.id]);
    assert.equal(car.plate,d.plate);
    assert.equal(car.paint,'#090a0c');
    assert.equal(car.gear.body,undefined);
  }
  assert.equal(crew.member('ﾏｰｸ').model,'jpn');
});

test('50 unique bodies in five categories are all possible 100pt draws and duplicates refund only once',()=>{
  assert.equal(bodies.length,50);
  assert.equal(new Set(bodies.map(x=>x.style)).size,bodies.length);
  assert.equal(new Set(bodies.map(x=>x.name)).size,bodies.length);
  assert.equal(new Set(crew.catalog.map(x=>x.id)).size,crew.catalog.length);
  assert.deepEqual([...groups].sort(),['国産スポーツ','輸入車','人気車','働く車','空と鉄道'].sort());
  const odds=crew.snapshot(fresh(),crew.crew[0],1,[],'').odds;
  for(const item of bodies){
    const pool=crew.catalog.filter(x=>!x.free&&x.tier===item.tier);
    const chance=(odds.slice(0,item.tier-1).reduce((sum,n)=>sum+n,0)+odds[item.tier-1]*.5)/100;
    const own=fresh();
    const spin=()=>{
      const rolls=[chance,(pool.indexOf(item)+.5)/pool.length];
      return crew.act(own,[],'draw',null,()=>rolls.shift());
    };
    const first=spin();
    assert.equal(first.item.id,item.id);
    assert.equal(own.points,9900);
    assert.equal(own.slots.body,undefined);
    assert.equal(spin().duplicate,true);
    assert.equal(own.points,9830);
    assert.deepEqual(own.owned,[item.id]);
    assert.ok(crew.act(own,[],'equip',item.id).ok);
    assert.equal(own.slots.body,item.id);
    assert.equal(own.points,9830);
  }
});

test('trying on, redeeming, storing and removing a body keeps paint, accessories and number plates intact',()=>{
  const starting=fresh(),redeem=(s,i)=>crew.act(s,[],'redeem',i);
  starting.owned.push('wing-1','hat-1');
  for(const part of ['paint-2','wing-1','hat-1'])assert.ok(crew.act(starting,[],'equip',part).ok);
  assert.ok(crew.act(starting,[],'plate','０４２').ok);
  const saved=JSON.stringify(starting);
  for(const d of crew.crew)for(const it of bodies){
    const s=JSON.parse(saved),original=vehicle(s,d);
    const preview=vehicle(s,d,it.id);
    assert.equal(preview.model,it.style);
    assert.equal(preview.plate,'042');
    assert.equal(preview.paint,original.paint);
    assert.notDeepEqual(preview.stats,original.stats);
    assert.ok(!crew.act(s,[],'equip',it.id).ok);
    assert.equal(JSON.stringify(s),saved);
    assert.equal(it.need,[0,5,8,12,18,25][it.tier]);
    s.stamps=it.need-1;
    const broke=JSON.stringify(s);
    assert.ok(!redeem(s,it.id).ok);
    assert.ok(!crew.act(s,[],'buy',it.id).ok);
    assert.equal(JSON.stringify(s),broke);
    s.stamps=it.need*2;
    assert.ok(redeem(s,it.id).ok);
    assert.ok(!redeem(s,it.id).ok);
    assert.equal(s.stamps,it.need);assert.equal(s.points,starting.points);
    const reloaded=JSON.parse(JSON.stringify(s));
    const owned=vehicle(reloaded,d);
    assert.equal(owned.model,preview.model);
    assert.equal(owned.paint,preview.paint);
    assert.equal(owned.plate,preview.plate);
    assert.deepEqual(owned.stats,preview.stats);
    assert.ok(crew.act(reloaded,[],'equip',it.id).ok);
    assert.deepEqual(vehicle(reloaded,d),original);
    assert.equal(reloaded.stamps,it.need);assert.equal(reloaded.points,starting.points);
    assert.equal(reloaded.owned.filter(x=>x===it.id).length,1);
  }
});

let chromium;
try{({chromium}=require('playwright'))}catch{}
const executablePath=process.env.CHROME_BIN||(fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
const enabled=chromium&&(executablePath||fs.existsSync(chromium.executablePath()));
const run=(title,fn)=>test(title,{skip:enabled?false:'Requires Playwright Chromium'},fn);
const read=f=>fs.readFileSync(path.join(__dirname,'../web',f),'utf8');
const scripts=['roof-signs','crew','garage','car-sports','car-service','car-special','race-art','race-night','drive-log','drive-map','drive-front','drive-events','race','track'];
const errors=[];
let browser;
before(async()=>{if(enabled)browser=await chromium.launch({headless:true,executablePath})});
after(async()=>{await browser?.close();assert.deepEqual(errors,[])});
async function open(stamps=0){
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:430,height:932},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  const shell=read('index.html');
  const css=[...shell.matchAll(/<link rel="stylesheet" href="([\w.-]+\.css)/g)].map(m=>read(m[1])).join('\n');
  const files=[...shell.matchAll(/<script src="([\w.-]+)\.js/g)].map(m=>m[1]).filter(x=>scripts.includes(x));
  assert.deepEqual([...files].sort(),[...scripts].sort(),'All vehicle scripts must also load in the actual app');
  const fixture=`<!doctype html><html lang="ja"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <style>${css}:root{--topH:67px;--dockH:86px}</style>
    <body data-hand="r"><div class="wrap"><div id="panesTop"><div class="bncard"></div></div></div>
    <script>
    let records=[],ME={user:{id:'fixture'}},names={fixture:'ﾏｰｸ'},rideLoadFailed=false,lastRideLoad=1;
    let bnPlate_,bannerSvg,bnDrawMap_,refreshDriveSky_;
    function bannerCard(){return '<div class="bncard">'+bannerSvg()+'</div>'}
    function syncRides_(){} function sayFaceSrc(){return ''} function funOff(){return false}
    function troAll(){return []} function troLv(){return {lv:1}} function accountKey_(k){return k+'.'+ME.user.id}
    window.store=()=>JSON.parse(localStorage.getItem(accountKey_('tn.garage.v1')));
    </script>${files.map(f=>'<script>'+read(f+'.js')+'</script>').join('')}</body></html>`;
  await page.route('**/*',r=>r.request().url()==='https://test.invalid/'?r.fulfill({contentType:'text/html',body:fixture}):r.abort());
  page.setDefaultTimeout(5000);
  await page.goto('https://test.invalid/');
  await page.waitForSelector('#tnRace canvas');
  if(stamps)await page.evaluate(stamps=>{
    const key=accountKey_('tn.garage.v1');
    localStorage.setItem(key,JSON.stringify({...store(),stamps}));
    window.dispatchEvent(new StorageEvent('storage',{key}));
  },stamps);
  return page;
}

run('full size and compact rear art has distinct renders and visible paint on every model',async()=>{
  const page=await open();
  try{
    const result=await page.evaluate(makeSheet=>{
      const c=document.createElement('canvas');c.width=268;c.height=250;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const sheet=makeSheet?document.createElement('canvas'):null;
      if(sheet){sheet.width=6*250;sheet.height=9*266}
      const poster=sheet?.getContext('2d');
      if(poster){poster.fillStyle='#08111d';poster.fillRect(0,0,sheet.width,sheet.height)}
      const errors=[],taxi=new Set();
      const cars=TNCrew.crew.filter(d=>!taxi.has(d.model)&&taxi.add(d.model)).map(who=>({who}));
      for(const body of TNCrew.catalog.filter(x=>x.slot==='body'))cars.push({body,who:TNCrew.crew[0]});
      function paint(d,w){
        ctx.clearRect(0,0,c.width,c.height);
        TNArt.car(ctx,d,134,232,w,{});
        const pixels=ctx.getImageData(0,0,c.width,c.height).data;
        let hash=2166136261,count=0,top=250,left=c.width,right=0;
        for(let i=0;i<pixels.length;i+=4){
          if(pixels[i+3]<154)continue;
          const x=(i/4)%c.width,y=Math.floor(i/4/c.width);
          count++;top=Math.min(top,y);left=Math.min(left,x);right=Math.max(right,x);
          // Exclude the number plate from uniqueness checks.
          if(Math.abs(x-134)<w*.17&&y>232-w*.36)continue;
          for(let j=0;j<3;j++)hash=Math.imul(hash^pixels[i+j],16777619);
        }
        return {hash,count,height:(232-top)/w,width:(right-left)/w};
      }
      for(const w of [81,200]){
        const seen=new Map();
        for(const [idx,{body,who}] of cars.entries()){
          const state=TNCrew.initial(1,Date.now());
          const view=()=>TNCrew.snapshot(state,who,1,[],'',body?.id).driver;
          const d=view(),ratio=TNArt.heightRatio(d),name=d.model;
          const a=paint(d,w);
          if(body&&body.name!==TNArt.modelName(d))errors.push([name,'wrong model name']);
          if(!Number.isFinite(ratio)||Math.abs(a.height-ratio)>.065||a.height>=1.04||a.width<.52||a.width>1.17||a.count<w*w*.07)
            errors.push([name,w,'body bounds',a,ratio]);
          if(poster&&w===200){
            const x=idx%6*250,y=Math.floor(idx/6)*266;
            poster.drawImage(c,9,0,250,250,x,y,250,250);
            poster.textAlign='center';poster.font='bold 14px sans-serif';poster.fillStyle='#fff';
            poster.fillText(TNArt.modelName(d),x+125,y+258,232);
          }
          // Give every car the same colour so paint alone cannot distinguish models.
          TNCrew.act(state,[],'equip','paint-2');
          const b=paint(view(),w);
          if(a.hash===b.hash)errors.push([name,w,'paint invisible']);
          if(seen.has(b.hash))errors.push([name,w,'identical body',seen.get(b.hash)]);
          seen.set(b.hash,name);
        }
      }
      return {errors,n:cars.length,sheet:sheet?.toDataURL().split(',')[1]};
    },!!process.env.FLEET_SHEET);
    if(result.sheet)fs.writeFileSync(process.env.FLEET_SHEET,Buffer.from(result.sheet,'base64'));
    assert.equal(result.n,53);
    assert.deepEqual(result.errors,[]);
  }finally{await page.close()}
});

run('mobile garage previews, cancels, switches cars and repaints on the track after reload',async()=>{
  const page=await open(25);
  const tap=selector=>page.locator(selector).tap();
  const action=key=>tap('[data-g-act="'+key+'"]');
  const saved=()=>page.evaluate(()=>store());
  const cards=()=>page.locator('[data-g-item^="body-"]').evaluateAll(els=>els.map(e=>e.dataset.gItem).sort());
  const watch=async()=>{
    await page.waitForSelector('#tnRace canvas');
    // Observe calls to the real renderer. A gallery preview cannot pass for a
    // change to the driver's car on the free drive canvas.
    await page.evaluate(()=>{
      const car=TNArt.car;
      TNArt.car=function(g,d,...args){
        const result=car.call(this,g,d,...args);
        if(d.id==='pon'&&g.canvas===document.querySelector('#tnRace canvas'))
          window.lastCar={model:d.model,paint:d.paint,plate:d.plate};
        return result;
      };
      document.dispatchEvent(new CustomEvent('tn-art-ready'));
    });
  };
  const onTrack=async expected=>{
    await page.waitForFunction(m=>window.lastCar?.model===m,expected.model);
    assert.deepEqual(await page.evaluate(()=>lastCar),expected);
  };
  try{
    const item=bodies.find(i=>i.id==='body-r32'),paint=crew.catalog.find(i=>i.id==='paint-2');
    const stockCar={model:'jpn',paint:paint.color,plate:'042'};
    const customCar={...stockCar,model:item.style};
    await watch();
    await tap('[data-race-garage]');
    await tap('[data-g-plate]');
    await page.locator('#ggPlateNo').fill('０４２');
    await action('plate');
    await page.waitForFunction(()=>store()?.plate==='042');
    await tap('[data-g-slot="paint"][aria-pressed]');
    await tap('[data-g-item="paint-2"]');
    await action('equip');
    await page.waitForFunction(()=>store()?.slots.paint==='paint-2');
    await onTrack(stockCar);

    await tap('[data-g-tab="body"]');
    const before=await saved();
    assert.equal(before.points,10000);assert.equal(before.stamps,25);
    assert.deepEqual(await cards(),bodies.map(i=>i.id).sort());
    await tap('[data-g-owned][aria-pressed]');
    assert.deepEqual(await cards(),[]);
    await tap('[data-g-owned][aria-pressed]');
    for(const group of groups){
      await tap('[data-g-group="'+group+'"]');
      assert.deepEqual(await cards(),bodies.filter(i=>i.group===group).map(i=>i.id).sort());
    }
    await tap('[data-g-group="'+item.group+'"]');
    await tap('[data-g-item="'+item.id+'"]');
    assert.equal(await page.locator('.gg-show').getAttribute('aria-label'),item.name);
    await action('review');
    await tap('[data-g-cancel-buy]');
    assert.deepEqual(await saved(),before);
    await onTrack(stockCar);

    await action('review');
    await action('redeem');
    await onTrack(customCar);
    const paid=await saved();
    assert.equal(paid.points,before.points);assert.equal(paid.stamps,before.stamps-item.need);
    assert.deepEqual(paid.slots,{paint:paint.id,body:item.id});
    await tap('[data-g-close]');
    await page.reload();
    await watch();
    await onTrack(customCar);
    assert.equal((await saved()).points,paid.points);assert.equal((await saved()).stamps,paid.stamps);
    await tap('[data-race-garage]');
    await tap('[data-g-tab="body"]');
    await action('stock');
    await onTrack(stockCar);
    assert.deepEqual((await saved()).slots,{paint:paint.id});
    await tap('[data-g-owned][aria-pressed]');
    assert.deepEqual(await cards(),[item.id]);
    await tap('[data-g-item="'+item.id+'"]');
    await action('equip');
    await onTrack(customCar);
    assert.equal((await saved()).points,paid.points);assert.equal((await saved()).stamps,paid.stamps);
  }finally{await page.close()}
});

test('setting a goal is free, never auto-redeems, and clears when exchanged or won',()=>{
  const s=fresh(),first=bodies[0],later=bodies.at(-1);
  const goal=()=>crew.snapshot(s,crew.crew[0],1,[],'').goal?.id;
  const set=id=>crew.act(s,[],'goal',id).ok;
  assert.ok(!set('paint-1')&&!set('missing'));
  assert.ok(set(first.id));assert.equal(goal(),first.id);
  assert.ok(set(later.id));assert.equal(goal(),later.id);
  assert.ok(set(later.id));assert.equal(goal(),undefined);
  assert.equal(s.points,10000);assert.deepEqual(s.slots,{});assert.deepEqual(s.owned,[]);
  s.stamps=later.need;assert.ok(set(later.id));assert.equal(s.stamps,later.need);
  assert.ok(crew.act(s,[],'redeem',later.id).ok);
  assert.equal(goal(),undefined);assert.ok(!set(later.id));
  assert.equal(s.points,10000);assert.equal(s.stamps,0);
  assert.ok(set(first.id));
  const pool=crew.catalog.filter(x=>!x.free&&x.tier===first.tier);
  const rolls=[.58,(pool.indexOf(first)+.5)/pool.length];
  const result=crew.act(s,[],'draw',null,()=>rolls.shift());
  assert.equal(result.item.id,first.id);assert.equal(goal(),undefined);
  assert.equal(s.slots.body,later.id);
});

test('10 and 20 unique records pay each quest once, retries, edits and old records are excluded',()=>{
  const t=Date.parse('2026-12-17T06:59:59+09:00'),s=crew.initial(1,t);
  const rows=n=>crew.prepare(Array.from({length:n},(_,idx)=>({
    id:String(idx+1),source_key:'source'+idx,user_id:'fixture',place:'駅前',date:'2026-12-16',made:new Date(t).toISOString()
  })),'fixture');
  crew.advance(s,rows(5),1,t);
  crew.advance(s,rows(14),1,t);
  const tenth=crew.advance(s,rows(15),1,t);
  assert.equal(tenth.quests,150);assert.equal(tenth.rides,100);
  const twentieth=crew.advance(s,rows(25),1,t);
  assert.equal(twentieth.quests,300);assert.equal(twentieth.rides,1000);
  const total=s.points;
  crew.advance(s,rows(25).map(r=>({...r,keys:['new'+r.keys[0],r.keys[1]]})),1,t);
  assert.equal(s.points,total);
  crew.advance(s,rows(25),1,t+1000);
  assert.equal(s.daily.rides,0);assert.equal(s.points,total);
});

run('a saved goal links back from quests, and a missing artwork file cannot cost points',async()=>{
  const p=await open(25), tap=s=>p.locator(s).tap();
  try{
    await tap('[data-race-garage]');
    await tap('[data-g-group="空と鉄道"]');
    await tap('[data-g-item="body-shuttle"]');
    await tap('[data-g-act=goal]');
    await p.waitForFunction(()=>store().goal==='body-shuttle');
    await p.reload();
    await tap('[data-race-garage]');
    await tap('[data-g-tab=quests]');
    assert.match(await p.textContent('.gg-target'),/スペースシャトル/);
    await tap('[data-g-show-goal]');
    assert.equal(await p.getAttribute('[data-g-item="body-shuttle"]','aria-pressed'),'true');
    await tap('[data-g-act=review]');
    await p.evaluate(()=>{window.TNSpecialCars=undefined});
    await tap('[data-g-act=redeem]');
    await p.waitForFunction(()=>document.querySelector('.gg-status').textContent.includes('再読み込み'));
    await tap('[data-g-tab=draw]');
    await tap('[data-g-act=draw]');
    assert.equal(await p.evaluate(()=>store().points),10000);
    assert.equal(await p.evaluate(()=>store().stamps),25);
    assert.deepEqual(await p.evaluate(()=>store().owned),[]);
  }finally{await p.close()}
});

run('mobile gacha can select a different pool after every draw, then wear its actual result',async()=>{
  const p=await open(),tap=s=>p.locator(s).tap();
  try{
    await tap('[data-race-garage]');
    await tap('[data-g-tab="draw"]');
    // Force the item, NOT the category. The UI must pass its own selected pool
    // to the real engine; the wallet and storage still go through track.js.
    await p.evaluate(()=>{
      window.rolls=[];
      const original=TNCrew.act;
      TNCrew.act=function(s,cups,act,value,...rest){
        return act==='draw'?original(s,cups,act,value,()=>rolls.shift()):original(s,cups,act,value,...rest);
      };
    });
    const pools=crew.snapshot(fresh(),crew.crew[0],1,[],'').draws;
    let points=10000,stamps=0;
    const slots={};
    for(const [kind,id] of [['all','wing-1'],['face','hat-1'],['body','body-jet'],
                            ['parts','lamp-625'],['parts','paint-galaxy'],['parts','paint-galaxy']]){
      const pool=pools.find(d=>d.id===kind);
      const item=pool.items.find(i=>i.id===id);
      const group=pool.items.filter(i=>i.tier===item.tier);
      const lower=pool.odds.slice(0,item.tier-1).reduce((a,b)=>a+b,0);
      const rolls=[(lower+pool.odds[item.tier-1]/2)/100,(group.indexOf(item)+.5)/group.length];
      const before=await p.evaluate(()=>store());
      await tap('[data-g-draw-kind="'+kind+'"]');
      assert.equal(await p.getAttribute('[data-g-draw-kind][aria-pressed=true]','aria-label'),pool.name);
      assert.deepEqual(await p.evaluate(()=>store()),before);
      await p.evaluate(values=>{window.rolls=values},rolls);
      await tap('[data-g-act=draw]');
      points-=before.owned.includes(id)?70:100;
      if(kind==='all'||kind==='body')stamps++;
      await p.waitForFunction(n=>store().points===n,points);
      await p.waitForFunction(()=>!document.querySelector('#tnGarage').hasAttribute('aria-busy'));
      assert.equal(await p.textContent('.gg-result strong'),item.name);
      const won=await p.evaluate(()=>store());
      assert.equal(won.stamps,stamps);assert.deepEqual(won.slots,slots);
      assert.equal(won.owned.filter(x=>x===id).length,1);
      assert.equal(await p.locator('[data-g-draw-kind]').count(),4);
      if(!before.owned.includes(id)){
        await tap('[data-g-act=wear]');
        slots[item.slot]=id;
        await p.waitForFunction(([slot,id])=>store().slots[slot]===id,[item.slot,id]);
      }else assert.match(await p.textContent('.gg-result'),/30.*還元/);
      assert.deepEqual(await p.evaluate(()=>store().slots),slots);
    }
    await tap('[data-g-close]');
    await p.reload();await p.waitForSelector('#tnRace canvas');
    const saved=await p.evaluate(()=>store());
    assert.equal(saved.points,points);assert.equal(saved.stamps,stamps);
    assert.deepEqual(saved.slots,slots);
    await tap('[data-race-garage]');
    await tap('[data-g-tab="car"]');
    await tap('[data-g-slot="lamp"]');
    assert.equal(await p.getAttribute('[data-g-item="lamp-625"]','aria-pressed'),'true');
    assert.match(await p.textContent('[data-g-act=equip]'),/元の行灯/);
    await tap('[data-g-act=equip]');
    await p.waitForFunction(()=>!store().slots.lamp);
    delete slots.lamp;
    assert.deepEqual(await p.evaluate(()=>store().slots),slots);
    assert.equal(await p.evaluate(()=>store().points),points);
  }finally{await p.close()}
});

run('locked item previews route to the correct pool without spending or equipping',async()=>{
  const p=await open(),tap=s=>p.locator(s).tap();
  try{
    await tap('[data-race-garage]');
    const before=await p.evaluate(()=>store());
    for(const [tab,slot,id,pool] of [['body',null,'body-r32','body'],['car','lamp','lamp-625','parts'],
      ['car','effect','paint-cyber','parts'],['face',null,'hat-1','face']]){
      await tap('[data-g-tab="'+tab+'"]');
      if(slot)await tap('[data-g-slot="'+slot+'"]');
      await tap('[data-g-item="'+id+'"]');
      await tap('[data-g-pool="'+pool+'"]');
      assert.equal(await p.getAttribute('[data-g-draw-kind][aria-pressed=true]','data-g-draw-kind'),pool);
      assert.deepEqual(await p.evaluate(()=>store()),before);
    }
  }finally{await p.close()}
});

run('lamp replacements and animated finishes render on all models, and reduced motion stays still',async()=>{
  const p=await open();
  try{
    await p.emulateMedia({reducedMotion:'no-preference'});
    const checks=await p.evaluate(()=>{
      const c=document.createElement('canvas');c.width=158;c.height=168;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const lamps=TNCrew.catalog.filter(i=>i.slot==='lamp');
      const fx=TNCrew.catalog.filter(i=>i.effect);
      const normal=TNCrew.catalog.find(i=>i.id==='paint-2');
      const stock=TNCrew.crew.filter((who,i)=>TNCrew.crew.findIndex(d=>d.model===who.model)===i);
      const fleet=stock.concat(TNCrew.catalog.filter(i=>i.slot==='body').map(body=>({...stock[0],gear:{body}})));
      const errors=[];
      window.vehicleHash=(who,gear,time,still=false)=>{
        ctx.clearRect(0,0,c.width,c.height);
        const d={...who,gear:{...who.gear,...gear}},w=92;
        TNArt.car(ctx,d,79,150,w,{time,still});
        const pixels=ctx.getImageData(0,0,c.width,c.height).data;
        let hash=2166136261,top=168;
        for(let j=0;j<pixels.length;j+=4){
          if(pixels[j+3]<154)continue;
          if(top===168)top=Math.floor(j/4/c.width);
          for(let k=0;k<3;k++)hash=Math.imul(hash^pixels[j+k],16777619);
        }
        if(top===168||Math.abs((150-top)/w-TNArt.heightRatio(d))>.08)
          errors.push([d.gear.body?.id||d.model,d.gear.lamp?.id,'height',top,TNArt.heightRatio(d)]);
        return hash;
      };
      const forms=new Set(lamps.map(lamp=>vehicleHash(stock[0],{lamp},0)));
      if(forms.size!==lamps.length)errors.push(['signs not distinct',forms.size,lamps.length]);
      const lamp=lamps.find(t=>t.style==='mk')||lamps.at(-1);
      for(const who of fleet){
        const model=who.gear?.body.id||who.model;
        const stockView=vehicleHash(who,{paint:normal},0);
        const custom=vehicleHash(who,{paint:normal,lamp},0);
        if(custom===stockView)errors.push([model,'lamp invisible']);
        if(custom!==vehicleHash(who,{paint:normal,lamp},777))errors.push([model,'ordinary colour moves']);
        if(stockView!==vehicleHash(who,{paint:normal},0))errors.push([model,'default lamp not restored']);
        for(const paint of fx){
          const gear={paint,lamp};
          if(vehicleHash(who,gear,111)===vehicleHash(who,gear,1311))
            errors.push([model,paint.id,'effect static']);
        }
      }
      window.staticHash=ms=>fx.map(paint=>vehicleHash(stock[0],{paint,lamp},ms));
      for(const paint of fx)if(vehicleHash(stock[0],{paint},100,true)!==vehicleHash(stock[0],{paint},700,true))
        errors.push([paint.id,'static thumbnail moves']);
      return {n:fleet.length,finishes:fx.length,errors:errors.slice(0,10)};
    });
    assert.equal(checks.n,53);assert.equal(checks.finishes,10);assert.deepEqual(checks.errors,[]);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [before,after]=await p.evaluate(()=>[staticHash(100),staticHash(1100)]);
    assert.deepEqual(after,before);
  }finally{await p.close()}
});
