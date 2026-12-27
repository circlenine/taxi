// Keep the original mount interface for the records panel. No road renderer.
(() => {
  const mounts=new WeakMap();
  function mount(host,settings){
    mounts.get(host)?.destroy();
    host.replaceChildren();
    if(!settings?.slot)return;
    const shell=document.createElement('div');
    shell.className='tnrx';
    shell.innerHTML='<div class="tnrx-stage"></div><div class="tnrx-toolbar"></div>';
    host.append(shell);
    const log=window.TNDriveLog?.open();
    let dead=false,paused=false;
    const blocked=()=>dead||paused||!!log?.moving||
      document.documentElement.matches('.tn-guiding,.tn-trip-open')||
      !!document.querySelector('dialog[open],.modal:not([hidden])');
    const cabinet=window.TNCarSlot.attach(shell,settings.slot,()=>{},blocked);
    if(!cabinet){log?.disconnect();shell.remove();return}
    const unsubscribe=log?.subscribe(change=>{
      if(log.moving||change==='external')cabinet.stop();
      cabinet.controls();
    });
    const leave=()=>cabinet.stop();
    window.addEventListener('pagehide',leave);
    const io=window.IntersectionObserver && new IntersectionObserver(entries=>{
      if(!entries[entries.length-1].isIntersecting)cabinet.offscreen();
    });
    io?.observe(shell);
    const api={
      update(){cabinet.controls()},
      setPaused(v){paused=!!v;if(paused)leave();cabinet.controls()},
      destroy(){
        if(dead)return;
        dead=true;io?.disconnect();unsubscribe?.();log?.disconnect();
        window.removeEventListener('pagehide',leave);
        cabinet.destroy();shell.remove();mounts.delete(host)
      }
    };
    mounts.set(host,api);
    cabinet.autostart();
    return api
  }
  window.TNFreeDrive={mount};
})();
