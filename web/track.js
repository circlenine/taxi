// Integration is one-way: only complete, authenticated, unfiltered snapshots
// enter the reward rules. Purchases, previews and drives never mutate rides.
(() => {
  'use strict';
  const engine=window.TNCrew, lane=document.getElementById('panesTop');
  if(!lane || !engine || typeof bannerCard!=='function' || typeof syncRides_!=='function')return;
  const listeners=new Set();
  let key='',driver,level=1,saved,cups=[],host,drive,observed,canSave=false,problem='',syncing=false;
  function human(){
    const member=engine.member(names[ME?.user?.id]) || engine.member(ME?.profile?.display_name);
    if(member)return member;
    const key=typeof whoCls==='function' && whoCls(ME?.user?.id);
    const id=({'w-dai':'dai','w-shun':'shun','w-kaito':'kai','w-ana':'ana','w-jin':'jin','w-mark':'pon'})[key];
    return engine.crew.find(d=>d.id===id) || {id:'dai',name:'自分',plate:'1'};
  }
  const own=()=>!!(key && ME?.user?.id && key===accountKey_('tn.garage.v1'));
  function read(preview) {
    if(!saved || !driver || !own())return null;
    return {...engine.snapshot(saved,driver,level,cups,problem||'この端末のブラウザに保存',preview),canSave};
  }
  function lineup(){
    const mine=read().driver;
    return engine.crew.map(c=>c.id===mine.id?mine:{...c,gear:{},stats:engine.stats({})});
  }
  function openGarage(section='car'){
    if(!saved || !window.TNGarage)return;
    window.TNGarage.open(api,typeof section==='string'?section:'car');
  }
  const api={
    read:()=>read(),preview:id=>read(id)?.driver,
    subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},
    act:(action,value)=>transact({action,value})
  };
  const event=()=>document.documentElement.classList.contains('tn-guiding');
  const driveSettings=()=>({drivers:lineup(),userId:driver.id,openGarage,events:!funOff(),
    slot:window.TNCarSlot?.offered(accountKey_('tn.slot'))?{key:accountKey_('tn.slot'),current:own}:null});
  function update(external=true){
    if(!saved || !own())return;
    if(drive)drive.update(driveSettings());
    if(external)for(const fn of listeners)fn();
    headerPortrait();
  }
  const faceSlots=['earrings','glasses','mask','hat'];
  function dressed(){
    return saved && own() && window.TNArt && faceSlots.some(k=>saved.slots[k]);
  }
  function speaker(){
    if(!driver || driver.name==='自分' || !saved || !own())return;
    if(driver.id!=='pon' && !dressed() && !window.TNArt?.hasLocalPortrait?.(driver.id))return;
    const ownLine=typeof FACES!=='undefined' && FACES.find(f=>f.k===driver.id);
    return ownLine || {k:driver.id,n:driver.name,fx:driver.id==='kai'?'いくで！':'よっしゃ！'};
  }
  function portrait(id,small=false){
    const personal=id==='kai'||window.TNArt?.hasLocalPortrait?.(id);
    if(!own()||!driver||!saved||!window.TNArt||driver.id!==id||(!personal&&!dressed()))return '';
    // Leave the small original as a fallback when a canvas is drawn over it.
    if(small&&!personal)return '';
    try{
      const canvas=document.createElement('canvas');
      const n=small?128:512;
      canvas.width=canvas.height=n;
      const g=canvas.getContext('2d');
      if(!g)return '';
      const d=read().driver;
      TNArt.face(g,small?{...d,gear:{}}:d,n/2,n/2,n*.39,'neutral');
      return canvas.toDataURL('image/png');
    }catch(_){return '';}
  }
  function headerPortrait(){
    const img=document.querySelector('#hFace .facebox img.face');
    if(!img || !driver || !saved || !own() || !window.TNArt)return;
    const face=img.closest('.facebox');
    const same=engine.member(face.querySelector('.facen')?.textContent)?.id===driver.id;
    let badge=face.querySelector('.tnHeadGear');
    if(!same||!dressed()){
      badge?.remove();img.style.removeProperty('opacity');return;
    }
    if(!badge){
      badge=document.createElement('canvas');badge.className='tnHeadGear';badge.width=badge.height=128;
      badge.setAttribute('aria-hidden','true');face.appendChild(badge);
    }
    const g=badge.getContext('2d');
    if(!g)return;
    g.clearRect(0,0,128,128);TNArt.face(g,read().driver,64,65,50,'neutral');img.style.opacity='0';
  }
  const changed = document.getElementById('hFace');
  if(changed)new MutationObserver(headerPortrait).observe(changed,{childList:true});
  document.addEventListener('tn-art-ready',({detail:id})=>{
    const localSlot=id==='kai'||id==='pon';
    // A replacement or removal must also update an already open preview.
    for(const el of document.querySelectorAll('#hFace .facebox,.facebig')){
      if(engine.member(el.querySelector('.facen,.fbname')?.textContent)?.id!==id)continue;
      const small=el.classList.contains('facebox');
      if(small&&!localSlot)continue;
      const img=el.querySelector('img.face,img.fbimg');
      if(!img)continue;
      const url=portrait(id,small);
      if(url)img.src=url;
      else if(id==='pon'){
        img.src=typeof sayFaceSrc==='function'?sayFaceSrc('pon',small):'img/pon.png';
      }else if(localSlot){
        img.removeAttribute('src');
        el.querySelector('.tnHeadGear')?.remove();
      }
    }
    headerPortrait();
  });
  const noSave='このブラウザでは保存できません。空き容量とサイトデータの設定を確認してください。';
  const unable=message=>({ok:false,message});
  function readState(k){
    const raw=localStorage.getItem(k);
    if(raw===null)return null;
    const s=JSON.parse(raw);
    const count=n=>Number.isSafeInteger(n)&&n>=0;
    const strings=a=>Array.isArray(a)&&a.every(v=>typeof v==='string');
    const date=s?.daily?.day;
    if(s?.version!==1 || (s.stamps!==undefined&&!count(s.stamps)) || !count(s.points) || !strings(s.seen) || typeof s.ready!=='boolean' ||
       !strings(s.owned) || !s.slots || typeof s.slots!=='object' || Array.isArray(s.slots) ||
       !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0,10)!==date ||
       !strings(s.daily.paid) || !strings(s.daily.spots) || !count(s.daily.rides) ||
       !count(s.daily.wait) || !count(s.top) ||
       (s.plate&&!/^\d{1,4}$/.test(s.plate)))throw Error('Invalid garage');
    return s;
  }
  // Always re-read under the origin lock. One storage write commits draws, expenses
  // and the deduplication index together. Never overwrite a damaged save with zeros.
  function transact({action,value,rows}={}){
    const k=key;
    const expected=action && saved;
    const work=()=>{
      if(!k || key!==k || !ME?.user?.id || k!==accountKey_('tn.garage.v1'))return unable('再読み込みしてください。');
      if(action && event())return unable('見学中はポイントを使えません。');
      // Loading a partial garage must not charge for an invisible car or
      // silently change the advertised odds. Returning to stock still works.
      if(action==='draw'||action==='redeem'||action==='equip'){
        const drawing=action==='draw',kind=value??'all',art=window.TNArt;
        const lampReady=!!(window.TNRoofSigns?.list?.length&&window.TNRoofSigns.draw&&art?.roof);
        const missingParts=drawing&&(kind==='parts'||kind==='all')&&!lampReady;
        const unavailable=missingParts||engine.catalog.some(i=>{
          if(drawing?(i.free||(kind!=='all'&&i.pool!==kind)):(i.id!==value||saved?.slots?.[i.slot]===value))return false;
          return !art || (i.slot==='body'&&!art.supports?.(i)) || (i.slot==='lamp'&&!lampReady)
             || (i.effect&&!art.motionPaint);
        });
        if(unavailable)return unable('一部の画像を読み込めませんでした。画面を再読み込みしてください。ポイントやスタンプは消費していません。');
      }
      let result,bonus;
      try{
        let s=readState(k);
        const before=s&&JSON.stringify(s);
        if(!s && (!rows || saved?.ready))throw Error('Storage no longer available');
        // A different tab may have spent points or changed the selected part
        // while this click was waiting for the lock. Do not toggle it back.
        const stale=action && (!expected || !canSave || s.points!==expected.points ||
          (s.stamps??0)!==(expected.stamps??0) || s.plate!==expected.plate || s.goal!==expected.goal || JSON.stringify(s.slots)!==JSON.stringify(expected.slots) ||
          JSON.stringify(s.owned)!==JSON.stringify(expected.owned));
        const now=Date.now();
        if(!s)s=engine.initial(level,now);
        bonus=engine.advance(s,rows,level,now);
        result=stale?unable('別の画面で変更されました。残高と装備を確認してください。'):
          action?engine.act(s,cups,action,value):{ok:true};
        if(!Number.isSafeInteger(s.points) || s.points<0 || !Number.isSafeInteger(s.stamps??0) || (s.stamps??0)<0)throw Error('Invalid balance');
        const raw=JSON.stringify(s);
        if(raw!==before)localStorage.setItem(k,raw);
        saved=s;canSave=true;problem='';
      }catch(_){
        canSave=false;problem=noSave;
        if(!saved)saved=engine.initial(level,Date.now());
        try{update(true);}catch(_){}
        return unable(noSave);
      }
      // UI failures after persistence must never make a successful spend look
      // like it failed and encourage the user to repeat the purchase.
      try{
        update(!action);
        const pts=bonus.rides+bonus.level+bonus.quests;
        if(pts && !event()){
          const notice=document.getElementById('tnReward');
          if(notice) {
            notice.textContent='+'+pts.toLocaleString('ja-JP')+' pt　'+(bonus.rides?'乗車記録':'')+
              (bonus.level?'  Lvアップ':'')+(bonus.quests?'  クエスト達成':'');
            notice.hidden=false;clearTimeout(notice.timer);
            notice.timer=setTimeout(()=>{notice.hidden=true},4200);
          }
        }
      }catch(_){}
      return result;
    };
    if(navigator.locks?.request)return navigator.locks.request(k,work).catch(()=>unable(noSave));
    return Promise.resolve().then(work);
  }
  async function sync(){
    if(!ME?.user?.id || !lastRideLoad || rideLoadFailed || syncing)return;
    const k=accountKey_('tn.garage.v1'),current=human();
    if(k===key && current.id===driver?.id && current.name===driver.name && observed===records && saved?.daily.day===engine.dayAt(Date.now()) && canSave)return;
    syncing=true;
    try{
      if(k!==key){
        window.TNGarage?.close();
        drive?.destroy();drive=null;host=null;
        key=k;saved=null;canSave=false;problem='';
        window.TNArt?.preload?.();
      }
      observed=records;
      driver=current;
      window.TNPersonal?.select(ME.user.id,driver.id);
      const all=troAll();cups=engine.trophies(all);
      level=troLv(cups.length).lv;
      const rows=engine.prepare(records,ME.user.id);
      await transact({rows});
    }finally{
      syncing=false;
      if(observed!==records)queueMicrotask(sync);
    }
  }
  function connect(){
    const fresh=document.getElementById('tnRace');
    if(!fresh || !saved || !own()){
      drive?.destroy();drive=null;host=null;
      return;
    }
    if(fresh===host && drive)return;
    if(drive && host && !host.isConnected){
      // Background reconciliation rebuilds panels. Keep the same view while editing.
      fresh.replaceWith(host);return;
    }
    host=fresh;
    if(!window.TNFreeDrive || !window.TNArt){
      host.innerHTML='<button type="button" class="tnWorkshop" data-tn-workshop="car">ガレージを開く</button>';
      return;
    }
    try {
      drive=window.TNFreeDrive.mount(host,driveSettings());
    } catch(_){
      host.innerHTML='<button type="button" class="tnWorkshop" data-tn-workshop="car">ガレージを開く</button>';
    }
  }
  function paint(){
    sync().then(connect).catch(()=>{});
  }
  if(window.TNCarSlot && typeof requestRidePaint_==='function' && typeof liveRides_!=='undefined'){
    requestRidePaint_=window.TNCarSlot.guard(requestRidePaint_,liveRides_,()=>tab==='in' &&
      !!lane.querySelector('.tn-slot-frame,.tn-slot-setup:not([hidden]),.tn-play-slot[aria-busy=true]'));
  }
  const originalSync=syncRides_;
  syncRides_=async function(...args){
    const value=await originalSync.apply(this,args);
    paint();return value;
  };
  window.addEventListener('storage',e=>{
    if(e.key==='tn_fun_off' && drive && own())drive.update({events:!funOff()});
    if(!own() || e.key!==key && e.key!==null)return;
    try{
      const next=readState(key);
      if(!next)throw Error();
      saved=next;canSave=true;problem='';
    }catch(_){canSave=false;problem=noSave;}
    update();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
  setInterval(()=>{if(!document.hidden && saved && saved.daily.day!==engine.dayAt(Date.now()))paint();},15000);
  // Keep the existing location, weather and planned-shift controls.
  const base=bannerCard;
  bnPlate_=()=>'';
  bannerSvg=()=>'<div id="tnRace"></div><div id="tnReward" class="tnEarned" role="status" hidden></div>';
  bnDrawMap_=()=>{};
  bannerCard=function(){
    return base().replace('class="bncard"','class="bncard tnTrack"')
      .replace(/<div class="bncaption"[^>]*>[^<]*<\/div>/,'');
  };
  refreshDriveSky_=function(){
    const where=document.getElementById('bnWhereName');
    if(!where)return;
    where.textContent=bnWhere_(bnDriveArea_());
    drive?.refreshArea?.();
    const label=document.getElementById('bnSkyName');
    if(label)label.textContent=bnSky(new Date().getHours()).n;
    const foot=document.querySelector('.bnfoot');
    const state=bnPosState+(bnPosRough_()?'-rough':'-located');
    if(foot && foot.dataset.geo!==state){foot.innerHTML=bnGeoControl_();foot.dataset.geo=state;}
  };
  // The session can resolve while the last script files are still streaming.
  const previous=lane.querySelector('.bncard');
  if(previous && !previous.querySelector('#tnRace'))previous.outerHTML=bannerCard();
  new MutationObserver(paint).observe(lane,{childList:true});
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-tn-workshop]');
    if(b)openGarage(b.dataset.tnWorkshop);
  });
  if(typeof APP_GUIDE!=='undefined')APP_GUIDE.push({i:'🚕',h:'フリーモードとガレージ',l:[
    '記録画面は静止画で開きます。安全な場所に車を止めてから「停車中に再生」を押してください。',
    'ほかのメンバーの車との並走やすれ違いは演出です。実際の居場所は表示しません。ハプニングは「設定」でオフにできます。',
    '「経路」→「この端末に経路を保存」は初期設定でオフです。オンにして位置情報を許可すると、記録ページを表示中に取得した位置をブラウザにアカウントごとに保存します。',
    '「経路」で過去24時間の区間を選び、「地図を重ねる」で周辺の道路を確認できます。破線は未計測の区間です。画面を閉じていた間など、実際に通った道が分からない区間を直線で示します。',
    '「経路の履歴を消す」で、この端末の自分の経路だけを消せます。乗車記録は残ります。',
    '「ガレージ」→「車種」で、後ろ姿と性能を比べて乗り換えられます。標準のタクシーには無料で戻せます。',
    '「ガチャ」で毎回、全部おまかせ・車本体・車パーツ・顔アクセサリーから選べます。1回100pt。重複したら30pt戻ります。',
    '全部おまかせか車本体を引くと、スタンプが1個貯まります。5〜25個で「車種」から好きな車と交換できます。「目標にする」と「クエスト」で残りの個数が分かります。',
    '「パーツ」→「通常色」は何度でも無料です。「動く塗装」と「行灯」は車パーツガチャや全部おまかせガチャで手に入ります。',
    '車体色やパーツ、ナンバーは乗り換えても引き継がれます。所持品とポイントはこのブラウザに保存されます。',
    'カイトとポンコツは「ガレージ」→「顔」→「顔写真登録」で自分の写真からアイコンを作れます。ほかの端末には共有されません。',
    '初回は10,000pt。新しい乗車記録1件とレベルアップ1回につき各100ptです。']});
  window.TNTrack={openGarage,speaker,portrait,activeDriver:()=>own()?driver.id:null};
  paint();
})();
