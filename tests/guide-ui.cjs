// Local fixtures only. Serve the real app from an in-memory route with synthetic rides.
'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
let chromium;
try {({chromium}=require('playwright'));} catch {}
const executablePath=process.env.CHROME_BIN || (fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
const enabled=chromium && (executablePath || fs.existsSync(chromium.executablePath()));
const run=(name,fn)=>test(name,{skip:enabled?false:'Install Playwright Chromium or set CHROME_BIN'},fn);
const dir=path.resolve(__dirname,'../web');
let browser;
const errors=[];
before(async()=>{if(enabled)browser=await chromium.launch({executablePath,headless:true});});
after(async()=>{await browser?.close();assert.deepEqual(errors,[]);});
async function open(width,height,login=false,driver='見本'){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(driver=>{
    localStorage.setItem('tn_tutorial_done','1');
    localStorage.setItem('taxinote.location.asked.v2','1');
    window.SUPABASE_URL='local:review';
    const person={id:sessionStorage.getItem('fixtureId')||'fixture',display_name:driver,email:'demo@example.invalid'};
    const rides=Array.from({length:18},(_,i)=>({
      id:'r'+String(i).padStart(3,'0'),user_id:person.id,work_date:'2026-12-01',
      place:i<13?'新地4':'新地7',dep:20+i/6,wait:4,ride:12,fare:800+i*600
    }));
    window.writes=[];
    window.supabase={createClient:()=>({
      auth:{getSession:async()=>({data:{session:location.pathname.includes('login')?null:{user:person}}}),onAuthStateChange:()=>{}},
      from:t=>{
        let data=t==='profiles'?[person]:t==='rides'?rides:[];
        const proxy=new Proxy({},{get(_,key){
          if(key==='then')return ok=>ok({data,count:data.length,error:null});
          return ()=>{
            if(key==='maybeSingle')data=data[0];
            if(['insert','update','delete','upsert'].includes(key))window.writes.push([t,key]);
            return proxy;
          };
        }});
        return proxy;
      }
    })};
  },driver);
  await page.route('**/*',route=>{
    const u=new URL(route.request().url()),file=path.join(dir,u.pathname);
    if(u.origin!=='https://unit.invalid'||u.pathname==='/config.js'||u.pathname.startsWith('/vendor/supabase/')||!file.startsWith(dir+'/')||
       !/\.(css|js|html)$|\/data\/events\.json$|\/img\/pon(_s)?\.png$/.test(file)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  await page.clock.setFixedTime(new Date('2026-12-17T13:59:58+09:00'));
  await page.goto('https://unit.invalid/'+(login?'login':'index')+'.html');
  if(!login){
    await page.waitForSelector('#tnRecordForm');
    await page.evaluate(()=>document.getElementById('evClose')?.click());
  }
  await settle(page);
  return page;
}
const settle=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
run('LINE examples, login controls and inline errors fit the viewport without page scrolling',async()=>{
  const p=await open(390,844,true);
  assert.equal(await p.locator('#loginGuide .guide-title').textContent(),'LINEとの連携方法');
  assert.match(await p.locator('#loginGuide .guide-clock').innerText(),/16:00〜翌日15:59/);
  assert.equal(await p.locator('#loginGuide .chat-example:last-of-type strong').textContent(),'12/13');
  for(const [width,height] of [[280,540],[320,480],[320,568],[360,640],[375,667],[390,844],[430,932],[480,320],[568,320],[667,375],[740,360],[844,390],[926,428],[768,1024],[1366,768]]){
    await p.setViewportSize({width,height});
    for(const error of ['','メールアドレスとパスワードを入れてください。','ログイン状態を保存できません。通常のブラウザでサイトデータの保存を許可してください。']){
      await p.evaluate(error=>{
        document.getElementById('msg').textContent=error;
        document.querySelector('#saymount .t').textContent='長い文章の見本として、上にある案内に合わせてこの文章をテストするで。';
      },error);
      await settle(p);
      const actual=await p.evaluate(()=>[
        document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollHeight<=innerHeight,
        document.querySelector('#go').getBoundingClientRect().bottom<=innerHeight,
        document.querySelector('#signin').getBoundingClientRect().top>=document.querySelector('#loginGuide').getBoundingClientRect().bottom
      ]);
      assert.deepEqual(actual,[true,true,true,true],width+'x'+height+' '+error);
    }
  }
  await p.setViewportSize({width:320,height:480});
  await p.locator('#guideOpen').tap();
  await p.evaluate(()=>document.querySelector('#expandedRules').scrollTop=1000);
  assert.ok(await p.locator('#guideClose').evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight && r.left>=0;
  }));
  await p.locator('#guideClose').tap();
  assert.equal(await p.locator('#guideDialog').isVisible(),false);
  await p.close();
});
run('Clock is wordmark-wide, seconds change only at 55–00, and quotes keep dates intact',async()=>{
  const p=await open(390,844);
  const line='12月13日の朝8時なら、LINEでは12月12日分やで。';
  for(const width of [280,320,360,390,430,768,1440]){
    await p.setViewportSize({width,height:700});
    await p.evaluate(line=>document.querySelector('#hFace .bubble .t').textContent=line,line);
    await settle(p);
    const {lines,fits,help,bounds}=await p.evaluate(()=>{
      const el=s=>document.querySelector(s),box=s=>el(s).getBoundingClientRect();
      return {lines:[...document.querySelectorAll('.tnQuoteLine')].map(n=>n.textContent),
        fits:Math.abs(box('#hdr h1').width-box('#hclock').width)<1&&el('#hclock').scrollWidth<=el('#hclock').clientWidth+1,
        help:Math.min(box('#hdr .hbtn').width,box('#hdr .hbtn').height),bounds:box('#hdr').height};
    });
    assert.ok(fits && help>=44 && bounds<=68);
    assert.equal(lines.join(''),line);
    assert.match(lines.join('|'),/12月13日/);
    assert.match(lines.join('|'),/12月12日/);
    assert.doesNotMatch(lines.join('|'),/な\|ら/);
  }
  for(const sec of [54,55,59,0,1]){
    await p.evaluate(s=>document.querySelector('#hclock s').textContent=':'+String(s).padStart(2,'0'),sec);
    const [on,uniform]=await p.evaluate(()=>[
      document.querySelector('#hclock s').classList.contains('p5'),
      new Set([...document.querySelectorAll('#hclock b,#hclock i,#hclock s')].map(n=>getComputedStyle(n).fontSize)).size===1
    ]);
    assert.equal(on,sec>=55||sec===0);assert.ok(uniform);
  }
  await p.close();
});
for (const [width,height] of [[390,844],[568,320]])run('Real guide controls, nested menus and drilldowns at '+width+'x'+height,async()=>{
  const p=await open(width,height);
  await p.evaluate(()=>{window.writes=[];tutOpen(true);});
  await p.waitForSelector('.tn-guide');
  const names=[],examples=[];
  for(let i=0;i<70;i++){
    await settle(p);
    const step=await p.evaluate(()=>{
      const el=s=>document.querySelector(s),box=s=>el(s).getBoundingClientRect();
      if(!el('.tn-guide'))return null;
      const title=el('#tnGuideTitle').textContent,pane=box('.tg-pane'),ring=box('.tg-ring'),dock=box('#taxiDock');
      const overlaps=ring.top<pane.bottom&&ring.bottom>pane.top;
      return {title,button:el('#tutTry').hidden?'':el('#tutTry').textContent,visible:!el('.tg-ring').hidden&&
        ring.height>5&&ring.width>5&&!overlaps&&pane.bottom<=dock.top&&dock.bottom<=innerHeight+1,
        advance:!el('.tg-hit').hidden&&el('#tutTry').hidden,ringHeight:ring.height};
    });
    if(!step)break;
    names.push(step.title);
    assert.ok(step.visible,JSON.stringify(step));
    if(step.title==='今日と過去7日間'||step.title==='記録の営業日は16時から')assert.ok(step.ringHeight>=44);
    if(step.button){
      examples.push(step.button);
      const zoom=step.button==='拡大する'?await p.evaluate(()=>pinMap.getZoom()):null;
      await p.locator('.tg-hit').tap();
      await settle(p);
      if(step.button==='見学する'){
        assert.equal(await p.locator('#tnGarage').getAttribute('data-guide'),'1');
        await p.locator('#tnGarage [data-g-close]').tap();
      } else if(zoom!==null)assert.equal(await p.evaluate(()=>pinMap.getZoom()),zoom+1);
      else if(step.button==='右の列へ')assert.ok(await p.evaluate(()=>document.querySelector('.ledgerTable').scrollLeft>0));
      else if(step.button==='前日を見る')assert.equal(await p.locator('.tn-event-days button').nth(1).getAttribute('aria-pressed'),'true');
      else if(step.button==='詳細版へ')assert.equal(await p.locator('[data-ev-mode="full"]').getAttribute('aria-pressed'),'true');
      else if(step.button==='ピンを見る')assert.ok(await p.locator('#pinMap .leaflet-popup').count());
      else {
        assert.ok(await p.locator('.tg-view .modalbox').isVisible(),step.title);
        await p.locator('#tutTry').tap();
      }
    }
    await p.locator(step.advance?'.tg-hit':'#tutNext').tap();
  }
  assert.equal(names.at(-1),'もう一度見るには');
  assert.equal(await p.locator('.tn-guide').count(),0);
  assert.equal(await p.evaluate(()=>tab),'in');
  assert.deepEqual(await p.evaluate(()=>window.writes.filter(([table])=>table==='rides')),[]);
  for(const label of ['拡大する','前日を見る','明細を見る','見てみる','ピンを見る','詳細版へ'])assert.ok(examples.includes(label),label);
  await p.close();
});

run('all six local profiles show the selected rear plate, face accessories, ranks and controls',async()=>{
  for(const [name,id,plate] of [['ﾀﾞｲｽｹ','dai','4556'],['しゅん','shun','1364'],['ｶｲﾄ','kai','7143'],['アナル','ana','5689'],['ｼﾞﾝ','jin','773'],['まーく','pon','855']]){
    const p=await open(430,932,false,name);
    try{
      await p.waitForSelector('#tnRace canvas');
      const before=await p.evaluate(()=>window.writes);
      await p.evaluate(()=>{
        const k=accountKey_('tn.garage.v1');
        const s=JSON.parse(localStorage.getItem(k));
        s.owned.push('hat-1');
        TNCrew.act(s,[],'equip','hat-1');TNCrew.act(s,[],'equip','paint-2');
        localStorage.setItem(k,JSON.stringify(s));
        window.dispatchEvent(new StorageEvent('storage',{key:k}));
      });
      await p.waitForFunction(id=>window.TNTrack?.speaker?.()?.k===id,id);
      const check=await p.evaluate(id=>{
        sayOnceSet({t:'おつかれ！'});sayPut_(document.getElementById('hFace'));
        const poster=TNTrack.portrait(id);
        const race=document.querySelector('#tnRace canvas');
        const faces=[],autos=[],labels=[];
        const f=TNArt.face,c=TNArt.car,ctx=race.getContext('2d'),txt=ctx.fillText;
        try{
          TNArt.face=function(g,d,x,y,r){if(g===ctx)faces.push({id:d.id,r,hat:d.gear.hat?.id});return f(...arguments)};
          TNArt.car=function(g,d){if(g===ctx)autos.push([d.id,d.plate,d.gear.paint?.id]);return c(...arguments)};
          ctx.fillText=function(s){labels.push(String(s));return txt.apply(ctx,arguments)};
          document.querySelector('[data-race-auto]').click();
        }finally{TNArt.face=f;TNArt.car=c;ctx.fillText=txt}
        return {
          plate:autos.at(-1),rank:faces.filter(d=>d.r===6).slice(-6).map(d=>d.id).sort(),
          self:faces.some(d=>d.r>6&&d.id===id&&d.hat==='hat-1'),
          poster:poster.startsWith('data:image/png;base64,'),labels,
          auto:document.querySelector('[data-race-auto]').ariaPressed
        };
      },id);
      assert.deepEqual(check.plate,[id,plate,'paint-2']);
      assert.deepEqual(check.rank,['ana','dai','jin','kai','pon','shun']);
      assert.ok(check.poster && check.self && check.auto==='true');
      assert.ok(check.labels.includes(plate.length===3?'・'+plate:plate.slice(0,2)+'-'+plate.slice(2)));
      await settle(p);
      assert.equal(await p.locator('#hFace .tnHeadGear').count(),1);
      await p.locator('#hFace .face').click();
      assert.ok((await p.locator('.facebig .fbimg').getAttribute('src')).startsWith('data:image/png;base64,'));
      await p.locator('[data-fbclose]').click();
      await p.evaluate(()=>{
        sayOnceSet({k:'dai',t:'お知らせ'});sayPut_(document.getElementById('hFace'));
      });
      assert.equal(await p.locator('#hFace .facen').textContent(),'ダイスケ');
      assert.deepEqual(await p.evaluate(()=>window.writes),before);
    }finally{await p.close()}
  }
});

run('public portrait appears on the login page and in other drivers’ messages and detail views',async()=>{
  for(const login of [true,false]){
    const p=await open(390,844,login,'ｼｭﾝ');
    try{
      const box=login?'#saymount':'#hFace';
      const details=await p.evaluate(async box=>{
        const fc=(box==='#saymount'?LOGIN_FACES:FACES).find(x=>x.k==='pon');
        const mount=document.querySelector(box);
        paintSpeech_(mount,fc,{t:'見本'});
        const img=mount.querySelector('img.face');
        await img.decode();
        return [fc.n,fc.fx,img.naturalWidth,new URL(img.src).pathname];
      },box);
      assert.deepEqual(details,['ポンコツ','よっしゃ！',88,'/img/pon_s.png']);
      await p.tap(box+' img.face');
      await p.waitForSelector('.facebig .fbimg');
      const zoom=await p.locator('.facebig .fbimg').evaluate(async img=>{
        await img.decode();
        return [img.naturalWidth,img.naturalHeight,new URL(img.src).pathname];
      });
      assert.deepEqual(zoom,[440,440,'/img/pon.png']);
      await p.tap('[data-fbclose]');
    }finally{await p.close()}
  }
});

run('photo editor is restricted to the two personal portrait slots',async()=>{
  const p=await open(390,844,false,'ﾀﾞｲｽｹ');
  try{
    await p.tap('[data-race-garage]');
    await p.tap('[data-g-tab="face"]');
    assert.equal(await p.locator('[data-g-portrait]').count(),0);
  }finally{await p.close()}
});

for(const [name,id,w,h] of [['ｶｲﾄ','kai',320,568],['まーく','pon',430,932]]){
  run('local photo registration, isolation, return and erasure for '+id,async()=>{
    const p=await open(w,h,false,name);
    try{
      const requests=[];
      p.on('request',r=>{if(!['GET','HEAD'].includes(r.method())||r.url().length>1024)requests.push(r.method())});
      const start=async()=>{
        await p.tap('[data-race-garage]');
        await p.tap('[data-g-tab="face"]');
        await p.tap('[data-g-portrait]');
        await p.waitForSelector('#tnPortraitEditor[open]');
      };
      const inspect=()=>p.evaluate(async()=>{
        const req=indexedDB.open('tn-local-portraits');
        const db=await new Promise((res,rej)=>{req.onsuccess=()=>res(req.result);req.onerror=rej});
        try{
          const rows=db.transaction('portraits').objectStore('portraits').getAll();
          await new Promise((res,rej)=>{rows.onsuccess=res;rows.onerror=rej});
          return rows.result.map(x=>[Object.keys(x).sort(),x.pixels.length,x.pixels[3],x.pixels[(220+200*440)*4+3]]);
        }finally{db.close()}
      });
      const reload=async owner=>{
        await p.evaluate(owner=>sessionStorage.setItem('fixtureId',owner),owner);
        await p.reload();
        await p.waitForSelector('#tnRace canvas');
        await p.evaluate(()=>document.getElementById('evClose')?.click());
      };
      const preview=()=>p.evaluate(async()=>{
        await TNArt.preload();
        return document.querySelector('[data-pe-view]').toDataURL();
      });
      await start();
      const original=await preview();
      // Existing project illustration only. No photos or live accounts are used.
      await p.locator('[data-pe-file]').setInputFiles(path.join(dir,'img','shun.png'));
      await p.tap('[data-pe-save]:enabled',{timeout:10000});
      await p.tap('[data-pe-confirm]');
      await p.waitForFunction(k=>window.TNArt.hasLocalPortrait(k),id);
      await p.waitForSelector('#tnPortraitEditor',{state:'detached'});
      assert.equal(await p.evaluate(()=>TNTrack.speaker()?.k),id);
      assert.deepEqual(await inspect(),[[['pixels','rev'],440*480*4,0,255]]);
      assert.deepEqual(await p.evaluate(()=>window.writes.filter(([t])=>t==='rides')),[]);
      await reload('other');
      await start();
      assert.equal(await p.locator('[data-pe-remove]').isVisible(),false);
      assert.equal(await p.evaluate(k=>TNArt.hasLocalPortrait(k),id),false);
      await reload('fixture');
      await p.waitForFunction(k=>window.TNArt.hasLocalPortrait(k),id);
      // A persisted page must first go through the existing account guard.
      await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.evaluate(()=>{
        dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
        dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      })]);
      await p.waitForFunction(k=>window.TNArt?.hasLocalPortrait(k),id);
      await p.evaluate(()=>document.getElementById('evClose')?.click());
      await start();
      assert.notEqual(await preview(),original);
      await p.tap('[data-pe-remove]');
      assert.match(await p.locator('#peText').innerText(),id==='pon'?/標準イラスト/:/シルエット/);
      await p.tap('[data-pe-confirm]');
      await p.waitForFunction(k=>!window.TNArt.hasLocalPortrait(k),id);
      assert.deepEqual(await inspect(),[]);
      await reload('fixture');
      await start();
      assert.equal((await preview())===original,true);
      assert.equal(await p.locator('[data-pe-remove]').isVisible(),false);
      assert.equal(await p.evaluate(k=>TNArt.hasLocalPortrait(k),id),false);
      assert.deepEqual(requests,[]);
    }finally{await p.close()}
  });
}
