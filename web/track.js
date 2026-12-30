// Integration is one-way: only complete, authenticated, unfiltered snapshots
// enter the reward rules. Purchases, previews and drives never mutate rides.
(() => {
  'use strict';
  const engine=window.TNCrew, lane=document.getElementById('panesTop');
  const app=document.getElementById('app');
  if(!app || !lane || typeof bannerCard!=='function' || typeof syncRides_!=='function')return;
  const listeners=new Set();
  let key='',driver,level=1,saved,cups=[],host,drive,observed,canSave=false,problem='',syncing=false;
  function human(){
    const member=engine.member(names[ME?.user?.id]) || engine.member(ME?.profile?.display_name);
    if(member)return member;
    const key=typeof whoCls==='function' && whoCls(ME?.user?.id);
    const id=({'w-dai':'dai','w-shun':'shun','w-kaito':'kai','w-ana':'ana','w-jin':'jin','w-mark':'pon'})[key];
    return engine.crew.find(d=>d.id===id) || {id:'dai',name:'自分',plate:'1'};
  }
  const own=()=>!!(key && ME?.user?.id && !ME.accountSignal?.aborted && key===accountKey_('tn.garage.v1'));
  function read(preview) {
    if(!saved || !driver || !own())return null;
    return {...engine.snapshot(saved,driver,level,cups,problem||'この端末のブラウザに保存',preview),canSave};
  }
  const event=()=>document.documentElement.classList.contains('tn-guiding');
  function update(external=true){
    if(!saved || !own())return;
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
    if(!engine)return;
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
      if(!k || key!==k || !own())return unable('再読み込みしてください。');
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
    if(!engine || !ME?.user?.id || ME.accountSignal?.aborted || !lastRideLoad || rideLoadFailed || syncing)return;
    const k=accountKey_('tn.garage.v1'),current=human();
    if(k===key && current.id===driver?.id && current.name===driver.name && observed===records && saved?.daily.day===engine.dayAt(Date.now()) && canSave)return;
    syncing=true;
    try{
      if(k!==key){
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
  // Keep the live cabinet outside panesTop. Replacing an iframe's parent
  // unloads it on Safari, even when that same node is reattached afterwards.
  // Ride reads, garage saves and score reconciliation must never gate startup.
  let mountedKey='',accountSignal;
  function disconnect(){
    accountSignal?.removeEventListener('abort',disconnect);
    accountSignal=null;mountedKey='';
    drive?.destroy();drive=null;
    host?.remove();host=null;
  }
  function connect(){
    const active=()=>!!(ME?.user?.id && !ME.accountSignal?.aborted && !app.hidden && tab==='in');
    if(!active() || !window.TNFreeDrive)return disconnect();
    const owner=accountKey_('tn.slot'),signal=ME.accountSignal;
    if(host?.isConnected && drive && owner===mountedKey && signal===accountSignal)return;
    disconnect();
    const node=document.createElement('div');
    node.id='tnRace';
    node.className='bncard tnTrack';
    node.style.marginBottom='6px';
    lane.before(node);
    host=node;mountedKey=owner;accountSignal=signal;
    signal?.addEventListener('abort',disconnect,{once:true});
    const current=()=>host===node && node.isConnected && active() &&
      ME.accountSignal===signal && owner===accountKey_('tn.slot');
    const settings={key:owner,current,events:false,slot:null,requireCast:true};
    try{
      if(window.TNCarSlot){
        window.TNCarSlot.offered(owner);
        settings.slot={key:owner,current};
      }
    }catch(_){/* Keep the cast gate even if storage is unavailable. */}
    try{
      drive=window.TNFreeDrive.mount(node,settings);
    }catch(_){
      disconnect();
    }
  }
  function paint(){
    connect();
    sync().catch(()=>{});
  }
  const originalSync=syncRides_;
  syncRides_=async function(...args){
    const value=await originalSync.apply(this,args);
    paint();return value;
  };
  window.addEventListener('storage',e=>{
    if(!own() || e.key!==key && e.key!==null)return;
    try{
      const next=readState(key);
      if(!next)throw Error();
      saved=next;canSave=true;problem='';
    }catch(_){canSave=false;problem=noSave;}
    update();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
  setInterval(()=>{if(engine && !document.hidden && saved && saved.daily.day!==engine.dayAt(Date.now()))paint();},15000);
  // Keep the existing location, weather and planned-shift controls.
  const base=bannerCard;
  bnPlate_=()=>'';
  bannerSvg=()=>'<div id="tnRace"></div><div id="tnReward" class="tnEarned" role="status" hidden></div>';
  bnDrawMap_=()=>{};
  bannerCard=function(){
    return base().replace('class="bncard"','class="bncard tnTrack"')
      .replace('<div id="tnRace"></div>','')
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
  if(previous && !previous.classList.contains("tnTrack"))previous.outerHTML=bannerCard();
  new MutationObserver(paint).observe(lane,{childList:true});
  new MutationObserver(paint).observe(app,{attributes:true,attributeFilter:['hidden']});
  // An outage can leave panesTop empty, so changing tabs might not mutate it.
  window.addEventListener('popstate',()=>queueMicrotask(connect));
  window.addEventListener('click',e=>{
    if(e.target?.closest?.('[data-t],[data-goto],[data-go]'))queueMicrotask(connect);
  });
  window.TNTrack={speaker,portrait,activeDriver:()=>own()?driver?.id:null};
  paint();
})();
