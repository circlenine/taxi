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
    const episode=window.TNPrologue.mount(host,{
      key:settings.key||settings.slot?.key,blocked,retry:()=>cabinet?.retry(),
      unified:!!(settings.slot&&window.TNCarSlot&&window.TNSlotData),cancel:()=>cabinet?.cancel()
    });
    function paint(){
      if(dead)return;
      const locked=moving();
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
      cabinet=window.TNCarSlot?.attach(shell,{...settings.slot,phase,useCast:episode.useCast,isPaused:()=>episode.isPaused?.(),setPaused:on=>episode.setPaused?.(on),music:(clip,level)=>episode.music(clip,level)},()=>{},blocked)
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
        cabinet?.destroy();episode.destroy();shell.remove();lock.remove();mounts.delete(host)
      }
    };
    mounts.set(host,api);
    if(cabinet)episode.message("loading","");
    paint();cabinet?.autostart();
    return api
  }
  window.TNFreeDrive={mount};
})();
