// Hold one footprint and one active player through verification and handoff.
(() => {
  const mounts=new WeakMap();
  function mount(host,settings){
    mounts.get(host)?.destroy();
    host.replaceChildren();
    const shell=document.createElement('div');
    shell.className='tnrx tn-wait';
    shell.inert=true;
    shell.innerHTML='<div class="tnrx-stage"></div><div class="tnrx-toolbar"></div>';
    const lock=document.createElement('div');
    lock.className='np-locked';lock.hidden=true;
    lock.textContent='移動中はスロットを休止します';
    host.append(shell,lock);
    const log=window.TNDriveLog?.open();
    let dead=false,paused=false,away=false,active=false,cabinet;
    const current=settings.current||settings.slot?.current||(()=>true);
    const moving=()=>!!log?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
    const blocked=()=>dead||paused||!current()||moving()||
      !!document.querySelector('dialog[open],.modal:not([hidden])');
    const account=settings.slot?.key;
    const choose=!!(account&&window.TNCarSlot&&window.TNSlotData?.sheets&&window.TNCinema66);
    // Public playback is an explicit choice for this screen only. Always
    // check this account's current package before showing any portraits.
    let waiting=choose,continueGame=null,seen=false;
    const episode=window.TNPrologue.mount(host,{
      key:settings.key||settings.slot?.key,blocked,retry:()=>cabinet?.retry(),
      waitForCast:choose?true:undefined,
      unified:!!(settings.slot&&window.TNCarSlot&&window.TNSlotData),cancel:()=>cabinet?.cancel()
    });
    const picker=document.createElement('div');
    picker.className='tn-cast-select';picker.hidden=true;
    picker.innerHTML='<strong>6人専用版 73</strong><span role="status">「6人専用版-73.dat」を選ぶと、この端末に保存します。公開版は別の顔で再生します。</span><div><button type="button">専用版を読み込む</button><button type="button">公開版で遊ぶ</button></div><input type="file" hidden>';
    const message=picker.querySelector('span'),input=picker.querySelector('input');
    const load=picker.querySelector('button:first-child'),guest=picker.querySelector('button:last-child');
    if(choose)host.append(picker);
    let outdated=false;
    const outdatedCast=()=>{
      if(!waiting||dead||!current())return;
      outdated=true;
      message.textContent='最新版「6人専用版-73.dat」を選んでください。公開版は別の顔で再生します。'
    };
    const missingCast=next=>{
      if(!waiting||dead||!current())return;
      if(next)continueGame=next;
      seen=true;paint()
    };
    function releaseCast(kind){
      if(!waiting||dead||!current())return;
      waiting=false;seen=false;
      cabinet?.castChosen?.();
      if(kind==='public')episode.allowPublic?.();
      const next=continueGame;continueGame=null;
      paint();next?.()
    }
    load.onclick=()=>{if(!blocked()&&waiting){input.value='';input.click()}};
    guest.onclick=()=>{if(!blocked()&&waiting)releaseCast('public')};
    input.onchange=async()=>{
      const file=input.files?.[0];
      if(!file||!waiting||blocked())return;
      load.disabled=true;outdated=false;
      message.textContent='6人分の映像を確認中です…';
      let result;
      try{result=await cabinet.importCast(file)}catch{}
      if(dead||!current())return;
      input.value='';load.disabled=false;
      if(!result&&waiting&&!outdated)message.textContent='確認できませんでした。最新版の専用ファイルを選び直してください。';
      else if(result&&!result.saved&&!active)episode.message('idle','今回はこの画面でのみ再生します。')
    };
    function paint(){
      if(dead)return;
      const locked=moving();
      const showPicker=seen&&waiting&&!locked&&!paused&&!away&&!active&&current();
      if(picker.hidden===showPicker)picker.hidden=!showPicker;
      if(episode.root.inert!==showPicker)episode.root.inert=showPicker;
      if(lock.hidden===locked)lock.hidden=!locked;
      const real=active&&!locked;
      if(shell.classList.contains('tn-wait')===real)shell.classList.toggle('tn-wait',!real);
      if(shell.inert===real)shell.inert=!real;
      const hide=active||locked;
      if(episode.root.hidden!==hide)episode.root.hidden=hide;
      episode.show(!hide&&!document.hidden&&!away&&!blocked())
    }
    function phase(state,text=''){
      if(dead)return;
      active=state==='active';
      episode.message(state,text);paint()
    }
    if(settings.slot){
      cabinet=window.TNCarSlot?.attach(shell,{current,...settings.slot,phase,missingCast,outdatedCast,waitingForCast:()=>waiting,
        useCast(sheets){
          if(!waiting||dead||!current()||!window.TNCarSlot.completeCast?.(sheets))return;
          episode.useCast(sheets);
          releaseCast('local')
        },isPaused:()=>episode.isPaused?.(),setPaused:on=>episode.setPaused?.(on),music:(clip,level)=>episode.music(clip,level)},()=>{},blocked)
    }
    const unsubscribe=log?.subscribe(change=>{
      if(log.moving||change==='external'){
        cabinet?.stop();
        if(!log.moving&&!away&&!document.hidden)cabinet?.autostart()
      }
      cabinet?.controls();paint()
    });
    const leave=()=>{away=true;cabinet?.offscreen();paint()};
    const resume=()=>{if(dead)return;away=false;paint();cabinet?.autostart()};
    const visibility=()=>{if(document.hidden)leave();else resume()};
    const gate=new MutationObserver(paint);
    gate.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    gate.observe(document.body,{attributes:true,attributeFilter:['hidden','open','class'],subtree:true,childList:true});
    window.addEventListener('pagehide',leave);
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange',visibility);
    const io=window.IntersectionObserver && new IntersectionObserver(entries=>{
      if(entries[entries.length-1].isIntersecting){if(away&&!document.hidden)resume()}
      else leave()
    });
    io?.observe(host);
    const api={
      update(){cabinet?.controls();paint()},
      setPaused(v){paused=!!v;if(paused)leave();else resume()},
      destroy(){
        if(dead)return;
        dead=true;io?.disconnect();gate.disconnect();unsubscribe?.();log?.disconnect();
        window.removeEventListener('pagehide',leave);
        window.removeEventListener('pageshow',resume);
        document.removeEventListener('visibilitychange',visibility);
        continueGame=null;picker.remove();cabinet?.destroy();episode.destroy();shell.remove();lock.remove();mounts.delete(host)
      }
    };
    mounts.set(host,api);
    if(cabinet)episode.message("loading","");
    paint();cabinet?.autostart();
    return api
  }
  window.TNFreeDrive={mount};
})();
