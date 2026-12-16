/* TAXINOTE — user preferences, header and location consent. No external requests. */
(() => {
  'use strict';
  const read = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const save = (key,value) => { try { localStorage.setItem(key,value); } catch (_) {} };
  const handPref = () => document.body.dataset.hand = read('tsukemachi.hand') === 'l' ? 'l' : 'r';
  handPref();
  window.addEventListener('storage', e => { if (e.key === 'tsukemachi.hand') handPref(); });

  // The header and clock are measured together in cockpit.js.
  if(!document.getElementById('taxiDock'))return;
  let installed=false;
  function install() {
    if(installed || typeof bnAsk!=='function') return;
    installed=true;
    const key='taxinote.location.asked.v2';
    let asked=read(key)==='1' || !!read(BN_POS_KEY);
    try { asked=asked || sessionStorage.getItem(BN_ASK_KEY)==='1'; } catch(_){}
    if(asked) save(key,'1');
    let querying=false, failedUntil=0, lastCheck=0, permission=null, generation=0;
    const nativeWatch=bnSyncWatch_;
    // A previously granted permission can expire when Safari goes to sleep.
    document.removeEventListener('visibilitychange',nativeWatch);
    window.removeEventListener('pageshow',nativeWatch);
    function stop() {
      if (bnWatchId!=null) {
        try {navigator.geolocation?.clearWatch(bnWatchId)} catch(_){}
        bnWatchId=null;
      }
    }
    function idle(denied) {
      generation++; stop();
      bnPermissionOK=false;
      bnPosState=denied?'ng':'idle';
      bnPos=null;bnPosAt=0;
      try {localStorage.removeItem(BN_POS_KEY)} catch(_){}
      if(tab==='in')refreshDriveSky_();
    }
    function remember() {
      asked=true; save(key,'1');
      try {sessionStorage.setItem(BN_ASK_KEY,'1')}catch(_){}
    }
    function permissionChanged(){
      if(permission?.state!=='granted'){idle(permission?.state==='denied');return;}
      lastCheck=0;failedUntil=0;
      if(tab==='in'&&!document.hidden && bnPosState!=='asking')bnAsk(false);
    }
    const active=()=>tab==='in'&&!document.hidden;
    bnSyncWatch_=function(){
      if(!active()){stop();return;}
      if(bnPermissionOK && permission?.state==='granted')nativeWatch();
    };
    const resume=()=>{
      if(!active()){stop();return;}
      lastCheck=0;bnAsk(false);
    };
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('pageshow',resume);
    bnGeoControl_=function(){
      if(bnPos&&!bnPosRough_())return '';
      if(bnPosState==='asking')return '<span class="bnnote">現在地を確認しています…</span>';
      return '<button class="mini" type="button" id="bnHere">現在地を取得</button>'+
        (bnPosState==='ng'?'<span class="bnnote">取得できない場合は、ブラウザの位置情報設定をご確認ください。</span>':'');
    };
    bnAsk=async function(force){
      if(!navigator.geolocation || !active() || querying || bnPosState==='asking') return;
      const now=Date.now();
      if(!force && (now<failedUntil || now-lastCheck<30000)) return;
      querying=true; lastCheck=now;
      try {
        let state='unknown';
        try {
          const perm=await navigator.permissions?.query({name:'geolocation'});
          if(perm){
            if(permission!==perm){
              permission?.removeEventListener?.('change',permissionChanged);
              permission=perm;
              perm.addEventListener?.('change',permissionChanged);
            }
            state=perm.state;
          }
        }catch(_){}
        if (!active())return;
        if (state==='denied'){remember();idle(true);return;}
        if(!force&&state!=='granted'&&(asked||read(key)==='1')){
          if(bnPosState==='cached'||bnPosRough_())idle(false);
          return;
        }
        if(!force&&bnPermissionOK&&state==='granted'&&!bnPosRough_()){bnSyncWatch_();return;}
        remember();
        const version=++generation;
        bnPosState='asking'; refreshDriveSky_();
        const onFailure=error=>{
          if(version!==generation)return;
          failedUntil=Date.now()+60000;
          if(error?.code===1)idle(true);
          else {bnPosState='idle';if(active()) refreshDriveSky_();}
        };
        try{
          navigator.geolocation.getCurrentPosition(pos=>{
            if(version!==generation)return;
            if(!Number.isFinite(pos?.coords?.latitude)||!Number.isFinite(pos?.coords?.longitude)){onFailure();return;}
            bnAcceptPos_(pos); bnSyncWatch_();
            if(active()){bnDrawMap_();bnTick(true);}
          },onFailure,{enableHighAccuracy:true,timeout:9000,maximumAge:60000});
        }catch(err){onFailure(err);}
      }finally{querying=false;}
    };
    const setPage=paneSet;
    paneSet=function(){
      return setPage().replace('固定ボタンを画面の左端または右端に配置します。','保存・送信・閉じるボタンを、利き手側に寄せます。');
    };
    const feedback=paneFb;
    paneFb=function(){
      return feedback().replace('表示名と内容が管理者に共有されます。','表示名と内容が管理者に共有されます。</p><p class="note tn-fb-note">送信後は、念のためLINEでもまーくにご一報いただけると助かります。送信エラーによる見落としを防ぐためです。');
    };
    document.addEventListener('click',e=>{
      const b=e.target.closest('button[data-hand]');
      if(!b||!['l','r'].includes(b.dataset.hand))return;
      hand=b.dataset.hand;save(HAND_KEY,hand);handApply();
    });
    if (typeof APP_GUIDE!=='undefined'&&Array.isArray(APP_GUIDE)){
      APP_GUIDE.splice(1,0,{i:'📅',h:'LINEの営業日',l:['送信時刻が16:00から翌日15:59までの投稿は同じ営業日です。別の日にする場合は最終行に「12/13」のように月／日だけを書きます。','バラシ・関空は末尾のメモに記入します。日付も指定する場合は、メモの次の行に日付を入れてください。']});
    }
  }
  // The main script calls this as soon as it is available. This hook never
  // changes authentication or waits for an external dependency.
  window.tnShiftReady=install;
  document.addEventListener('DOMContentLoaded',install,{once:true});
  install();
})();
