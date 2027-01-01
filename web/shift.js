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
    // A previous request isn't a refusal. In particular Safari can report
    // "prompt" or omit Permissions even when a new fix is allowed.
    const blockedKey='taxinote.location.denied.v1';
    let denied=read(blockedKey)==='1', permission=null;
    let entered=false, generation=0, pending=false, retryAt=0;
    const active=()=>tab==='in'&&!document.hidden&&!document.getElementById('app')?.hidden;
    const nativeWatch=bnSyncWatch_;
    document.removeEventListener('visibilitychange',nativeWatch);
    window.removeEventListener('pageshow',nativeWatch);
    // The ride list may finish loading after our first fix or while asking.
    // Never let its cached position replace a live request or a permission refusal.
    const loadPosition=bnPosLoad;
    bnPosLoad=function(){if(bnPosState==='none'&&!denied)loadPosition();};

    function stop(){
      generation++;pending=false;
      if(bnWatchId!=null){
        try{navigator.geolocation?.clearWatch(bnWatchId);}catch(_){}
        bnWatchId=null;
      }
      bnPermissionOK=false;
      bnPos=null;bnPosAt=bnPosAcc=0;
      bnPosState=denied?'ng':'idle';
    }
    function setDenied(value){
      denied=value;save(blockedKey,value?'1':'0');
      if(!value)return;
      stop();
      try{localStorage.removeItem(BN_POS_KEY);}catch(_){}
      if(active()){refreshDriveSky_();bnTick(false);}
    }
    function permissionChanged(){
      if(permission?.state==='denied'){setDenied(true);return;}
      if(permission?.state!=='granted'){
        stop();retryAt=Infinity;
        try{localStorage.removeItem(BN_POS_KEY);}catch(_){}
        if(active()){refreshDriveSky_();bnTick(false);}
        return;
      }
      setDenied(false);
      retryAt=0;
      if(active()&&!pending&&bnWatchId==null)bnAsk(false);
    }
    function leave(){
      entered=false;
      stop();
    }
    bnSyncWatch_=function(){
      if(!active()){leave();return;}
      if(!entered){retryAt=0;bnAsk(false);}
    };
    document.addEventListener('visibilitychange',bnSyncWatch_);
    window.addEventListener('pagehide',leave);
    window.addEventListener('pageshow',bnSyncWatch_);
    bnGeoControl_=function(){
      if(bnPos&&!bnPosRough_())return '';
      if(!navigator.geolocation)return '<span class="bnnote">このブラウザでは現在地を取得できません。</span>';
      if(bnPosState==='asking')return '<span class="bnnote" role="status">現在地を確認しています…</span>';
      const note=bnPosState==='ng'?'ブラウザでこのサイトの位置情報を許可してください。':
        bnPosState==='ok'?'位置精度が低いため、地名を表示していません。':'';
      return '<button class="mini" type="button" id="bnHere">現在地を再取得</button>'+
        (note?'<span class="bnnote">'+note+'</span>':'');
    };
    // app.js calls this from its clock. Keep one foreground watch and use
    // the clock for bounded retries if GPS is stale or temporarily unavailable.
    bnPosFresh_=function(){
      if(active()&&!pending&&!denied&&Date.now()>=retryAt&&bnPosRough_())bnAsk(false);
    };
    bnAsk=async function(force){
      if(!active()||pending||(!force&&entered&&(Date.now()<retryAt||!bnPosRough_())))return;
      entered=true;
      stop();
      if(!navigator.geolocation){retryAt=Infinity;refreshDriveSky_();return;}
      const version=generation;
      const current=()=>version===generation&&active();
      pending=true;
      retryAt=Date.now()+30000;
      bnPosState='asking';refreshDriveSky_();
      let state='unknown',timer;
      try{
        // Send an explicit retry straight to the native browser prompt during the tap.
        const perm=force ? null : await Promise.race([
          navigator.permissions?.query({name:'geolocation'}),
          new Promise(resolve=>{timer=setTimeout(resolve,1200);})
        ]);
        if(!current())return;
        if(perm){
          if(permission!==perm){
            permission?.removeEventListener?.('change',permissionChanged);
            permission=perm;
            perm.addEventListener?.('change',permissionChanged);
          }
          state=perm.state;
        }
      }catch(_){}finally{clearTimeout(timer);}
      if(!current())return;
      if(state==='denied'||(denied&&!force&&state!=='granted')){setDenied(true);return;}
      function failure(error){
        if(!current())return;
        if(error?.code===1){setDenied(true);return;}
        stop();retryAt=Date.now()+30000;
        refreshDriveSky_();bnTick(false);
      }
      function fix(pos){
        if(!current())return;
        const c=pos?.coords,t=Number(pos?.timestamp),now=Date.now();
        if(!Number.isFinite(c?.latitude)||!Number.isFinite(c?.longitude)||
            Math.abs(c.latitude)>90||Math.abs(c.longitude)>180||
            !Number.isFinite(t)||t<now-60000||t>now+3000){
          if(pending)failure();
          return;
        }
        if(t<bnPosAt)return;
        const first=pending,wasRough=bnPosRough_();
        pending=false;
        if(first)setDenied(false);
        bnAcceptPos_(pos);
        if(first||wasRough!==bnPosRough_()){bnDrawMap_();bnTick(false);}
        if(first&&current()&&typeof navigator.geolocation.watchPosition==='function'){
          try{
            bnWatchId=navigator.geolocation.watchPosition(fix,error=>{
              if(error?.code===1)failure(error);
            },{enableHighAccuracy:true,maximumAge:0,timeout:20000});
          }catch(_){/* The clock still refreshes stale fixes. */}
        }
      }
      try{
        navigator.geolocation.getCurrentPosition(fix,failure,{enableHighAccuracy:true,timeout:9000,maximumAge:0});
      }catch(error){failure(error);}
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
