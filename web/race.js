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
    const choose=!!(account||settings.requireCast);
    // A failed script download must not turn an installation into a guest
    // session. Keep the controls, reels and playback locked as one unit.
    const unavailable=choose&&(!account||!window.TNCarSlot?.attach||!window.TNCarSlot?.completeCast||
      !window.TNSlotData?.sheets||!window.TNCinema66||!window.TNPrologue?.mount||
      settings.requireCast&&(!window.TNFilm?.mount||!window.TNReelArt||!window.TNWardrobe66||!window.TNControls));
    let waiting=choose,continueGame=null,seen=unavailable,reading=false;
    const episode=unavailable ? {root:shell,show(){},destroy(){}} : window.TNPrologue.mount(host,{
      key:settings.key||settings.slot?.key,blocked,retry:()=>cabinet?.retry(),
      waitForCast:choose?true:undefined,
      unified:!!(settings.slot&&window.TNCarSlot&&window.TNSlotData),cancel:()=>cabinet?.cancel()
    });
    const picker=document.createElement('div');
    picker.className='tn-cast-select';picker.hidden=true;
    picker.innerHTML='<strong>6人の映像を準備</strong><span role="status">初回は末尾が「-75.dat」のファイルを選んでください。保存後はこの端末で自動的に読み込みます。</span><div><button type="button">映像ファイルを選ぶ</button><button type="button">再読み込み</button></div><input type="file" hidden>';
    const message=picker.querySelector('span'),input=picker.querySelector('input');
    const load=picker.querySelector('button:first-child'),retry=picker.querySelector('button:last-child');
    if(unavailable){
      load.hidden=true;
      message.textContent='スロットを読み込めませんでした。通信を確認して再読み込みしてください。'
    }
    if(choose)host.append(picker);
    let outdated=false,keepCast=null;
    const storyUpdate=next=>{
      if(!waiting||dead||!current())return;
      keepCast=next;outdated=true;
      message.textContent='6人の映像はそのまま使えます。新しい救援シーンには「映像-75.dat」を選んでください。';
      retry.textContent='あとで追加'
    };
    const outdatedCast=()=>{
      if(!waiting||dead||!current())return;
      if(keepCast)return storyUpdate(keepCast);
      outdated=true;
      message.textContent='6人分の映像がそろっていません。最新版の「-75.dat」を選んでください。'
    };
    const missingCast=next=>{
      if(!waiting||dead||!current())return;
      if(next)continueGame=next;
      seen=true;paint()
    };
    function releaseCast(){
      if(!waiting||dead||!current())return;
      waiting=false;seen=false;keepCast=null;
      cabinet?.castChosen?.();
      const next=continueGame;continueGame=null;
      paint();next?.()
    }
    load.onclick=()=>{if(!blocked()&&waiting&&!reading&&!unavailable){input.value='';input.click()}};
    retry.onclick=()=>{
      if(blocked()||!waiting||reading||away||document.hidden)return;
      if(unavailable)return window.location.reload();
      if(keepCast){
        const next=keepCast;keepCast=null;
        if(next())return;
        retry.textContent='再読み込み'
      }
      continueGame=null;outdated=false;
      message.textContent='端末に保存された6人の映像を再確認しています。';
      retry.disabled=true;
      Promise.resolve(cabinet?.retry()).finally(()=>{
        if(dead||!current()||!waiting||reading)return;
        retry.disabled=false;
        if(!outdated)message.textContent='自動で読み込めない場合は「-75.dat」を選んでください。'
      })
    };
    input.onchange=async()=>{
      const file=input.files?.[0];
      if(!file||!waiting||blocked()||reading||unavailable)return;
      reading=load.disabled=retry.disabled=true;outdated=false;
      message.textContent='6人分の映像を確認中です…';
      let result;
      try{result=await cabinet.importCast(file)}catch{}
      if(dead||!current())return;
      input.value='';reading=load.disabled=retry.disabled=false;
      if(!result&&waiting&&keepCast)storyUpdate(keepCast);
      else if(!result&&waiting&&!outdated)message.textContent='確認できませんでした。末尾が「-75.dat」のファイルを選び直してください。';
      else if(result&&!result.saved&&!active)episode.message('idle','今回はこの画面でのみ再生します。')
    };
    function paint(){
      if(dead)return;
      const locked=moving();
      const showPicker=seen&&waiting&&!locked&&!paused&&!away&&!active&&current();
      if(picker.hidden===showPicker)picker.hidden=!showPicker;
      if(episode.root.inert!==waiting)episode.root.inert=waiting;
      if(lock.hidden===locked)lock.hidden=!locked;
      const real=active&&!locked;
      if(shell.classList.contains('tn-wait')===real)shell.classList.toggle('tn-wait',!real);
      if(shell.inert===real)shell.inert=!real;
      const hide=active||locked;
      if(episode.root.hidden!==hide)episode.root.hidden=hide;
      episode.show(!waiting&&!hide&&!document.hidden&&!away&&!blocked())
    }
    function phase(state,text=''){
      if(dead)return;
      active=state==='active';
      episode.message(state,text);paint()
    }
    if(settings.slot&&!unavailable){
      cabinet=window.TNCarSlot?.attach(shell,{current,...settings.slot,phase,missingCast,outdatedCast,storyUpdate:settings.requireCast?storyUpdate:null,waitingForCast:()=>waiting,importing:()=>reading,
        useCast(sheets){
          if(!waiting||dead||!current()||!window.TNCarSlot.completeCast?.(sheets))return;
          episode.useCast(sheets);
          releaseCast()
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
        continueGame=keepCast=null;picker.remove();cabinet?.destroy();episode.destroy();shell.remove();lock.remove();mounts.delete(host)
      }
    };
    mounts.set(host,api);
    if(cabinet)episode.message("loading","");
    paint();cabinet?.autostart();
    return api
  }
  window.TNFreeDrive={mount};
})();
