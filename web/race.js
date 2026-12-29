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
    const castKey=account+'/cast-choice-71';
    const choose=!!(account&&window.TNCarSlot&&window.TNSlotData?.sheets&&window.TNCinema66);
    let waiting=choose,continueGame=null,seen=false,refreshCast=false;
    try{
      refreshCast=new URL(location.href).searchParams.get('cast')==='local';
      if(choose&&!refreshCast&&localStorage.getItem(castKey)==='public'&&!window.TNCarSlot.awaiting?.(account))waiting=false
    }catch{}
    const episode=window.TNPrologue.mount(host,{
      key:settings.key||settings.slot?.key,blocked,retry:()=>cabinet?.retry(),
      waitForCast:choose?true:undefined,
      unified:!!(settings.slot&&window.TNCarSlot&&window.TNSlotData),cancel:()=>cabinet?.cancel()
    });
    const picker=document.createElement('div');
    picker.className='tn-cast-select';picker.hidden=true;
    picker.innerHTML='<strong>6人の映像</strong><span role="status">写真をもとに描いた専用版を、この端末で再生します。</span><div><button type="button">専用版を読み込む</button><button type="button">公開版で遊ぶ</button></div><input type="file" hidden>';
    const message=picker.querySelector('span'),input=picker.querySelector('input');
    const load=picker.querySelector('button:first-child'),guest=picker.querySelector('button:last-child');
    if(choose)host.append(picker);
    const missingCast=next=>{
      if(!waiting||dead||!current())return;
      if(next)continueGame=next;
      seen=true;paint()
    };
    function releaseCast(kind){
      if(dead||!current())return;
      waiting=false;seen=false;
      try{localStorage.setItem(castKey,kind)}catch{}
      if(kind==='public')episode.allowPublic?.();
      const next=continueGame;continueGame=null;
      paint();next?.()
    }
    load.onclick=()=>{if(!blocked()&&waiting){input.value='';input.click()}};
    guest.onclick=()=>{if(!blocked()&&waiting)releaseCast('public')};
    input.onchange=async()=>{
      const file=input.files?.[0];
      if(!file||!waiting||blocked())return;
      load.disabled=guest.disabled=true;
      message.textContent='6人分の映像を確認中です…';
      let result;
      try{result=await cabinet.importCast(file)}catch{}
      if(dead||!current())return;
      input.value='';load.disabled=guest.disabled=false;
      if(!result)message.textContent='読み込めませんでした。専用の映像ファイルを選んでください。';
      else if(!result.saved)episode.message('idle','今回はこの画面でのみ再生します。')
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
      cabinet=window.TNCarSlot?.attach(shell,{...settings.slot,phase,missingCast,refreshCast,waitingForCast:()=>waiting,
        useCast(sheets){
          if(dead||!current())return;
          episode.useCast(sheets);
          if(choose&&[...'dskajp'].every(id=>sheets?.movie66?.plates?.['stride-'+id]))releaseCast('local')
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
    if(choose&&!waiting)episode.allowPublic?.();
    paint();cabinet?.autostart();
    return api
  }
  window.TNFreeDrive={mount};
})();
