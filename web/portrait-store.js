// Store only the processed circular crop. This database is wholly independent
// of rides, login credentials, the points balance and the service worker.
(() => {
  'use strict';
  const allowed=id=>id==='kai'||id==='pon';
  const table='portraits';
  let current=null,channel;
  const active=s=>s===current && s && typeof ME!=='undefined' &&
    ME?.user?.id===s.owner && window.TNTrack?.activeDriver?.()===s.driver;
  function connect(){
    return new Promise((resolve,reject)=>{
      let ended=false;
      const req=indexedDB.open('tn-local-portraits',1);
      const abort=()=>{ended=true;clearTimeout(timer);reject(Error('Storage unavailable'));};
      const timer=setTimeout(abort,3800);
      req.onupgradeneeded=()=>req.result.createObjectStore(table);
      req.onerror=req.onblocked=abort;
      req.onsuccess=()=>{
        clearTimeout(timer);const db=req.result;
        if(ended){db.close();return;}
        db.onversionchange=()=>db.close();resolve(db);
      };
    });
  }
  // Check the same revision within the read/write transaction. A stale
  // editor must not overwrite a portrait replaced or deleted in another tab.
  async function run(s,next,expected){
    const db=await connect(),writing=next!==undefined;
    try{
      return await new Promise((resolve,reject)=>{
        if(!active(s))return reject(Error('Account changed'));
        const tx=db.transaction(table,writing?'readwrite':'readonly');
        const store=tx.objectStore(table),key=[s.owner,s.driver];
        const read=store.get(key);let row;
        read.onsuccess=()=>{
          row=read.result;
          if(!writing)return;
          if(!active(s) || (row?.rev||null)!==expected){tx.abort();return;}
          if(next)store.put(next,key);else store.delete(key);
        };
        tx.onabort=()=>reject(Error('Storage changed'));
        tx.oncomplete=()=>resolve(writing?next:row);
      });
    }finally{db.close();}
  }
  function bitmap(canvas){
    if(!(canvas instanceof HTMLCanvasElement)||canvas.width!==440||canvas.height!==480)throw Error('Invalid portrait size');
    const crop=document.createElement('canvas');crop.width=440;crop.height=480;
    const ctx=crop.getContext('2d');
    ctx.beginPath();ctx.arc(220,170+13/.454,86/.454,0,Math.PI*2);ctx.clip();
    ctx.drawImage(canvas,0,0);
    const pixels=ctx.getImageData(0,0,440,480).data;
    crop.width=0;
    return {pixels,rev:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')};
  }
  function apply(s,row){
    if(!active(s))return;
    if(s.rev===(row?.rev||null))return;
    const valid=row?.pixels instanceof Uint8ClampedArray && row.pixels.length===440*480*4;
    let c=null;
    if(valid){
      c=document.createElement('canvas');c.width=440;c.height=480;
      c.getContext('2d').putImageData(new ImageData(row.pixels,440,480),0,0);
    }
    if(!TNArt.setLocalPortrait(s.driver,c))throw Error('Portrait unavailable');
    if(c)c.width=0;
    s.rev=row?.rev||null;
  }
  async function refresh(s){
    if(!active(s)||!allowed(s.driver))return;
    const n=++s.tick;
    try{
      const row=await run(s);
      if(n!==s.tick||!active(s))return;
      apply(s,row);s.unavailable=false;
    }catch(_){if(n===s.tick)s.unavailable=true;}
  }
  function clear(){
    current=null;window.TNEditor?.close();
    for(const id of ['kai','pon'])window.TNArt?.setLocalPortrait(id,null);
  }
  function select(owner,driver){
    if(owner===current?.owner && driver===current?.driver)return;
    clear();
    if(!owner||!allowed(driver))return;
    const s=current={owner,driver,tick:0};
    // Track is initialized in the same task. Wait for the account guard.
    queueMicrotask(()=>refresh(s));
  }
  async function open(driver,notify){
    const s=current;
    if(!s||!active(s)||s.driver!==driver.id||!allowed(s.driver)||!window.TNEditor||!window.TNInk||!window.TNAlign)
      return notify('顔写真登録を準備できません。画面を再読み込みしてください。',true);
    if(s.opening)return;
    s.opening=true;
    try{
      await refresh(s);
      if(!active(s)||!document.querySelector('#tnGarage[open]')||document.documentElement.classList.contains('tn-guiding'))return;
      if(s.unavailable||s.rev===undefined)return notify('このブラウザで保存先を開けません。サイトデータの設定をご確認ください。',true);
      const rev=s.rev;
      const write=async canvas=>{
        if(!active(s))throw Error('Account changed');
        const row=canvas?bitmap(canvas):null;
        try{await run(s,row,rev);}
        catch(error){await refresh(s);throw error;}
        if(!active(s))return;
        ++s.tick;apply(s,row);
        try{channel?.postMessage('refresh');}catch(_){}
        notify(row?'この端末に顔を登録しました。':'この端末から顔を削除しました。');
      };
      TNEditor.open({id:driver.id,name:driver.name,hasPortrait:!!rev,save:write,remove:()=>write(null)});
    }finally{s.opening=false;}
  }
  try{
    channel=new BroadcastChannel('tn-local-portrait-change');
    channel.onmessage=()=>refresh(current);
  }catch(_){}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(current)});
  window.addEventListener('pagehide',clear);
  // Account guard revalidates persisted pages on return before selecting a driver.
  window.TNPersonal={select,open,clear};
})();
