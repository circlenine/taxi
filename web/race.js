// Hold one footprint and one active player through verification and handoff.
(() => {
  const mounts=new WeakMap();
  // Automatic repair is the primary path. Keep a user-owned backup optional
  // and collapsed, and never present a missing file as a required step.
  function illustratedGate(host,getCabinet,allowed,unavailable){
    const root=document.createElement('div');
    root.className='tn-cast-select';
    root.innerHTML='<strong>本編を準備中</strong><span role="status">イラスト版を確認しています…</span><div hidden><details><summary>その他の復元方法</summary><button type="button">保存済みの本編を使う</button></details><button type="button">再読み込み</button></div><input type="file" hidden>';
    const title=root.querySelector('strong'),message=root.querySelector('span'),actions=root.querySelector('div');
    const extra=root.querySelector('details'),load=root.querySelector('details button'),retry=root.querySelector('div > button'),input=root.querySelector('input');
    host.append(root);
    let reading=false,held=false;
    function status(state,text){
      const connecting=state==='connecting';
      const ready=state==='idle'||state==='failed'||unavailable;
      const closed=text==='本編を閉じました。';
      title.textContent=unavailable?'本編を読み込めませんでした':closed?'本編を一時終了しました':connecting?'本編に接続中':ready?'イラスト版の本編':'本編を準備中';
      actions.hidden=!ready;actions.style.display=ready?'flex':'none';
      extra.hidden=!ready||unavailable||closed||text.includes('自動で');
      if(extra.hidden)extra.open=false;
      retry.textContent=closed?'再開':unavailable?'再読み込み':'今すぐ再確認';
      message.textContent=unavailable?'通信を確認して再読み込みしてください。':
        closed?'続きから再開できます。':
        (text||'イラスト版を確認しています…')
    }
    if(unavailable)status('failed');
    load.onclick=()=>{if(!reading&&allowed()){input.value='';input.click()}};
    retry.onclick=()=>{
      if(reading||!allowed())return;
      if(unavailable)return location.reload();
      getCabinet()?.retry()
    };
    input.onchange=async()=>{
      const file=input.files?.[0];
      // The Files sheet can return a File before Safari becomes visible.
      // The cabinet checks the current account and driving lock again and
      // defers playback until the same panel is visible.
      if(!file||reading||unavailable)return;
      reading=load.disabled=retry.disabled=true;
      try{await getCabinet()?.importIllustrated(file)}
      finally{reading=load.disabled=retry.disabled=false;input.value=''}
    };
    // Reuse only the score supplied by the verified frame when its own
    // output is suspended. A mute, pause or exit releases the object URL.
    let backup=null;
    function music(clip,level){
      if(backup){
        backup.pause();URL.revokeObjectURL(backup.src);backup=null
      }
      if(!clip||held||!allowed()||typeof Audio==='undefined')return;
      backup=new Audio(URL.createObjectURL(clip));
      backup.volume=level;backup.loop=true;
      backup.play()?.catch(()=>{})
    }
    return {root,message:status,show(){},music,isPaused:()=>held,
      setPaused(v){held=v;if(v)music(null)},destroy(){music(null);root.remove()}}
  }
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
    let dead=false,paused=false,away=false,active=false,cabinet,views;
    const current=settings.current||settings.slot?.current||(()=>true);
    const moving=()=>!!log?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
    const blocked=()=>dead||paused||!current()||moving()||
      !!document.querySelector('dialog[open],.modal:not([hidden])');
    const account=settings.slot?.key;
    const illustrated=document.documentElement.dataset?.slot==='illustrated';
    const cityFirst=illustrated&&document.documentElement.dataset?.town==='main';
    const choose=!illustrated&&!!(account||settings.requireCast);
    // A failed script download must not turn an installation into a guest
    // session. Keep the controls, reels and playback locked as one unit.
    const unavailable=illustrated?(!account||!window.TNSlotData?.illustrated||!window.TNCarSlot?.illustrated||
      !window.TNSlotData.compact||!window.TNRegulars||!window.TNPonAccess||!window.TNSlotAudio):
      choose&&(!account||!window.TNCarSlot?.attach||!window.TNCarSlot?.completeCast||
      !window.TNSlotData?.sheets||!window.TNCinema66||!window.TNPrologue?.mount||
      settings.requireCast&&(!window.TNFilm?.mount||!window.TNReelArt||!window.TNWardrobe66||!window.TNControls));
    let waiting=choose,continueGame=null,seen=unavailable,reading=false;
    const episode=illustrated?illustratedGate(host,()=>cabinet,()=>!blocked()&&!away&&!document.hidden,unavailable):
      unavailable ? {root:shell,show(){},destroy(){}} : window.TNPrologue.mount(host,{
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
      views?.update(!locked&&!blocked()&&!away&&!document.hidden);
      const real=active&&!locked;
      if(shell.classList.contains('tn-wait')===real)shell.classList.toggle('tn-wait',!real);
      const inert=!real||!!views?.town;
      if(shell.inert!==inert)shell.inert=inert;
      const hide=active||locked||!!views?.town;
      if(episode.root.hidden!==hide)episode.root.hidden=hide;
      episode.show(!waiting&&!hide&&!document.hidden&&!away&&!blocked())
    }
    function phase(state,text=''){
      if(dead)return;
      active=state==='active';
      episode.message(state,text);paint()
    }
    function prepare(){
      if(cabinet||!settings.slot||unavailable)return;
      cabinet=window.TNCarSlot?.attach(shell,{current,...settings.slot,phase,missingCast,outdatedCast,storyUpdate:settings.requireCast?storyUpdate:null,waitingForCast:()=>waiting,importing:()=>reading,
        onTown:()=>views?.select(true),
        useCast(sheets){
          if(!waiting||dead||!current()||!window.TNCarSlot.completeCast?.(sheets))return;
          episode.useCast(sheets);
          releaseCast()
        },isPaused:()=>episode.isPaused?.(),setPaused:on=>episode.setPaused?.(on),music:(clip,level)=>episode.music(clip,level)},()=>{},blocked)
    }
    function startSlot(){
      if(cityFirst&&views?.town!==false)return;
      prepare();
      cabinet?.autostart()
    }
    if(cityFirst){
      const files={TNScenery:'-scenery',TNMinis:'-minis',TNGarden:'-garden',TNAlbum:'-album',TNTownArt:'-art',TNAreas:'-areas',TNWild:'-wild',TNDriveArcade:'-drive',
        TNFishing:'-fishing',TNTownMap:'-map',TNTownRadio:'-radio',TNTown:'',TNInteriors:'-interiors',
        TNCasino:'-casino',TNSalon:'-salon',TNShadow:'-shadow',TNHouse:'-house',TNIncome:'-income',
        TNCityLink:'-link',TNMatch:'-match',TNLocals:'-locals',TNStreet:'-street',TNCommunity:'-play'};
      const missing=()=>Object.keys(files).filter(name=>!window[name]);
      const join=()=>window.TNTown.mount(host,account||settings.key,on=>{
        if(!on)prepare();
        cabinet?.setTown(on);paint();
        if(!on)startSlot()
      });
      if(!missing().length&&(account||settings.key))views=join();
      else {
        // Keep the dashboard and unsaved inputs mounted. Never open a game
        // while reconnecting or fetch a file outside this release's manifest.
        const issue=document.createElement('div'),reload=document.createElement('button'),note=document.createElement('span');
        issue.className='tn-cast-select';note.setAttribute('role','status');
        note.textContent='みんなの街を再接続中…';
        reload.type='button';reload.textContent='街を再読み込み';
        issue.append(note,reload);host.append(issue);
        let timer,attempt=0,busy=false,closed=false;
        const stop=()=>{
          closed=true;clearTimeout(timer);window.removeEventListener('online',again);issue.remove()
        };
        const loadPart=name=>new Promise(resolve=>{
          const prefix='town'+files[name]+'.js?v=';
          const path=Array.from(document.scripts||[],s=>s.getAttribute('src')||'')
            .find(p=>p.startsWith(prefix)&&/^[a-f0-9]{12}$/.test(p.slice(prefix.length)));
          if(!path||!document.head)return resolve();
          const part=document.createElement('script');
          let wait;
          const finish=()=>{clearTimeout(wait);part.onload=part.onerror=null;part.remove();resolve()};
          part.onload=part.onerror=finish;part.src=path;part.async=false;
          wait=setTimeout(finish,12000);document.head.append(part)
        });
        async function retryParts(){
          clearTimeout(timer);
          if(closed||dead||!current()||busy||!(account||settings.key))return;
          busy=reload.disabled=true;
          note.textContent='みんなの街を再接続中…';
          try{await Promise.all(missing().map(loadPart))}catch{}
          if(closed||dead||!current())return;
          if(!missing().length){stop();views=join();paint();return}
          busy=reload.disabled=false;
          note.textContent='街の一部を読み込めませんでした。通信が戻ると再試行します。';
          if(attempt<3)timer=setTimeout(retryParts,[3000,9000,27000][attempt++])
        }
        function again(){if(!busy&&!closed){attempt=0;retryParts()}}
        reload.onclick=again;window.addEventListener('online',again);
        views={town:true,update(on){if(issue.hidden===on)issue.hidden=!on},destroy:stop};
        timer=setTimeout(retryParts,900)
      }
      lock.textContent='移動中はスロットと街を休止します'
    }else prepare();
    const unsubscribe=log?.subscribe(change=>{
      if(log.moving||change==='external'){
        cabinet?.stop();
        if(!log.moving&&!away&&!document.hidden)startSlot()
      }
      cabinet?.controls();paint()
    });
    const leave=()=>{away=true;cabinet?.offscreen();paint()};
    const resume=()=>{if(dead)return;away=false;paint();startSlot()};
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
        continueGame=keepCast=null;views?.destroy();picker.remove();cabinet?.destroy();episode.destroy();shell.remove();lock.remove();mounts.delete(host)
      }
    };
    mounts.set(host,api);
    if(cabinet)episode.message("loading","");
    paint();startSlot();
    return api
  }
  window.TNFreeDrive={mount};
})();
