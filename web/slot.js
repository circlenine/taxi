// Edition 046 is the signed installer protocol. The requested game is 040.
// A single cabinet owns playback. The opening film cannot spin under the saved game.
((w)=>{
 'use strict';
 const tag='tn-install-44',edition='046';
 // Only an authenticated external launch can supply a download address.
 // No address or payload ships with the ledger. This verification key can
 // authenticate the publisher's handoff, never generate one or grant access.
 const issuer='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEJHFUxP68ZlIRqieC9+93rzlpZxEJ2bEfuKb+IMLZmVp2tK6ioRBOStm3I0qS2MvuHn7SEAU+uJI2Z2I6S+UMPg==';
 const pairing='tn.slot.pair.'+edition;
 let installer=null,source=null,checking=false,pairedKey=null;
 let signed=null;
 // A login redirect may interrupt WebCrypto after the URL is cleaned.
 // This short-lived candidate cannot start a connection: revalidate it on
 // every page, and persist to the owner only after signature verification.
 const interrupted=pairing+'.candidate';
 function stagePair(raw){
   try{
     if(raw.length>1024)return;
     const [url,sig]=JSON.parse(raw),u=new URL(url);
     if(!/^https:$/.test(u.protocol)||u.username||u.password||u.hash||
       !/^\?slot=\d{3}$/.test(u.search)||!/^[-A-Za-z0-9+/]{86}==$/.test(sig))return;
     w.sessionStorage.setItem(interrupted,JSON.stringify([Date.now(),raw]))
   }catch{}
 }
 function pendingPair(){
   try{
     const [at,raw]=JSON.parse(w.sessionStorage.getItem(interrupted));
     if(typeof raw==='string'&&Date.now()>=at&&Date.now()-at<600000)return raw;
     w.sessionStorage.removeItem(interrupted)
   }catch{}
 }
 const remembered=key=>key+'/source.'+edition;
 function storedSource(key){
   try{return w.localStorage.getItem(remembered(key))}catch{return null}
 }
 // This is only the signed location. The provider still authenticates each request.
 // Never persist login links, access tokens, or a fragment as part of a pairing.
 function persist(key){
   if(!signed||!installer||pairedKey!==key||activeKey!==key)return;
   const params=new URL(installer).searchParams;
   if([...params].some(([k,v])=>k!=='slot'||!/^\d{3}$/.test(v)))return;
   try{w.localStorage.setItem(remembered(key),signed)}catch{}
 }
 async function authenticate(raw){
   if(!raw||raw.length>1024)return;
   const pair=JSON.parse(raw);
   if(!Array.isArray(pair)||pair.length!==2)return;
   const [address,signature]=pair;
   if(typeof address!=='string'||typeof signature!=='string')return;
   const u=new URL(address);
   if(u.protocol!=='https:'||u.username||u.password||u.hash||u.href!==address)return;
   const decode=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
   const key=await crypto.subtle.importKey('spki',decode(issuer),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(signature),new TextEncoder().encode(address)))return;
   return {address,origin:u.origin}
 }
 function receive(){
   try{
     const here=new URL(w.location.href),prefix='#tn-pair=';
     let raw='';
     if(here.hash.startsWith(prefix)){
       const value=here.hash.slice(prefix.length);
       // Remove only this fragment, before sign-in or page analytics.
       here.hash='';
       w.history.replaceState(w.history.state,'',here.href);
       raw=decodeURIComponent(value);
       try{w.sessionStorage.removeItem(pairing);w.sessionStorage.removeItem(pairing+'.account');w.sessionStorage.removeItem(interrupted);stagePair(raw)}catch{}
     }else{
       raw=w.sessionStorage.getItem(pairing)||pendingPair();
       pairedKey=w.sessionStorage.getItem(pairing+'.account')||null
     }
     if(!raw)return;
     checking=true;
     return authenticate(raw).then(result=>{
       try{w.sessionStorage.removeItem(interrupted)}catch{}
       if(!result)return;
       installer=result.address;source=result.origin;signed=raw;
       try{w.sessionStorage.setItem(pairing,raw)}catch{}
     }).catch(()=>{}).finally(()=>{checking=false})
   }catch{}
 }
 const ready=receive();
 async function restore(key,valid){
   if(activeKey!==key||pairedKey!==key||installer)return;
   const raw=storedSource(key);
   if(!raw)return;
   const result=await authenticate(raw).catch(()=>null);
   if(!valid()||key!==activeKey||pairedKey!==key||installer)return;
   if(!result)return;
   installer=result.address;source=result.origin;signed=raw
 }

 // An account that has already installed the game can play its local
 // package even if the original launching tab has since been closed.
 const trial=v=>v==='040'||v==='044'||v==='045'||v===edition;
 const installed=v=>trial(v)||v==='047';
 const invite='tn.cabinet.preview.044';
 let requested=false,activeKey=null,volatileGame=null;
 try{
   requested=trial(new URL(w.location.href).searchParams.get('slot'));
   if(requested)w.sessionStorage.setItem(invite,'1');
   else requested=w.sessionStorage.getItem(invite)==='1'
 }catch{}
 function offered(key){
   if(!key)return false;
   if(activeKey===key)return true;
   if(activeKey!==null){volatileGame=null;activeKey=null}
   let enabled=requested;
   try{enabled=enabled||installed(w.localStorage.getItem(key+'/installed'))}catch{}
   if(!enabled&&!storedSource(key)&&!(pairedKey===key&&(installer||checking)))return false;
   activeKey=key;requested=false;
   if(pairedKey&&pairedKey!==key){installer=source=signed=null}
   const previous=pairedKey;
   pairedKey=key;
   if(!previous)try{w.sessionStorage.setItem(pairing+'.account',key)}catch{}
   try{w.sessionStorage.removeItem(invite)}catch{}
   const claim=()=>{
     if(activeKey!==key)return;
     if(previous&&previous!==key){installer=source=signed=null;return}
     persist(key)
   };
   if(checking)ready.then(claim);else claim();
   return true
 }
 // Let live ride fetches, storage, GPS, and explicit screen changes continue.
 // Replacing the ride panel during a spin would unload the game iframe.
 function guard(refresh,state,occupied){
   return function repaint(...args){
     if(!occupied())return refresh.apply(this,args);
     clearTimeout(state.paint);state.pending=true;
     state.paint=setTimeout(()=>repaint.apply(this,args),1200)
   }
 }
 // Validation of bytes belongs to TNSlotData. This check is common to the
 // opening, the cabinet, and manual imports, including previously saved films.
 function completeCast(cast){
   const film=cast?.movie66,p=film?.plates;
   return !!(film?.register72&&p?.['counter-a']&&[...'dskajp'].every(id=>
     p['stride-'+id]&&p['identity72-'+id]&&p['attack72-'+id]&&
     film.register72[id]?.portrait?.length===2&&film.register72[id]?.action?.length===8))
 }
 function attach(shell,options,stopCar,blocked){
   const data=w.TNSlotData;
   if(!options||!data)return;
   const illustrated=data.illustrated===true;
   let town=false;
   const stage=shell.querySelector('.tnrx-stage'),bar=shell.querySelector('.tnrx-toolbar');
   const key=options.key;
   let temporary=volatileGame?.key===key?volatileGame.blob:null,session=null,disposed=false,popup=null,pending=false,serial=0;
   const pack=key+'/game';
   let resumeBlob=null,previous=null,deferred=null,connected=false,waiting=false,loader=null,deadline;
   let reconnectOnline=false,awaitingSave=false,backoff=null,due=false,attempts=0,frameRetries=0,readRetries=0;
   const marker=key+'/installed';
   let explicitUpdate=false,auto=false,onscreen=true,wanted=false,suspended=false,closed=false;
   function phase(state,text=''){
     if(!disposed)options.phase?.(state,text)
   }
   const paired=()=>!!installer&&(!pairedKey||pairedKey===key);
   const valid=()=>!disposed&&options.current()&&shell.isConnected;
   const el=(tag,name,text='')=>{
     const node=document.createElement(tag);node.className=name;node.textContent=text;
     if(tag==='button')node.type='button';return node
   };
   // Keep art tied to this mount. Never retain a portrait on the global
   // game singleton or use one account's preview for a different account.
   let gallery=null,castWait=null,movieReady=null;
   const currentCast=()=>completeCast(gallery);
   const canPreview=!illustrated&&typeof options.useCast==='function'&&!!data.sheets;
   const wantsCast=()=>canPreview&&!currentCast()&&options.waitingForCast?.()!==false;
   const held=()=>wantsCast()&&!!options.waitingForCast;
   function acceptCast(checked,token,save=false,keep=false){
     if(!checked||token!==serial||!valid()||!wantsCast())return false;
     if(!completeCast(checked.cast)){
       options.outdatedCast?.();
       return false
     }
     if(!keep&&options.storyUpdate&&!checked.cast.movie66.plates.rescue75){
       // A previously verified cast remains playable while its owner
       // obtains the new guest footage. It can never start with other faces.
       options.storyUpdate(()=>acceptCast(checked,token,false,true));
       return false
     }
     gallery=checked.cast;
     options.useCast(gallery);
     if(save)data.localCast(key,checked.copy).catch(()=>{});
     return true
   }
   async function importCast(file){
     if(!wantsCast()||!valid()||blocked()||!(file instanceof Blob))return false;
     const token=serial;
     const checked=await data.sheets(file);
     if(blocked()||!acceptCast(checked,token))return false;
     // Only the recognised media digest is accepted. Never upload the file,
     // interpret file names, or transfer data between account namespaces.
     let saved=true;
     try{await data.localCast(key,checked.copy)}catch{saved=false}
     return valid()&&gallery===checked.cast?{saved}:false
   }
   function requestCast(token){
     if(!wantsCast()||castWait||!paired()||navigator.onLine===false||!valid()||document.hidden||!onscreen)return;
     // On an older installation ask the signed provider only for the
     // signed movie and its wardrobe tracks. An unavailable connection must not block offline play.
     return new Promise(resolve=>{
       const child=el('iframe','tn-inline-source');
       child.hidden=true;child.title='本編のキャラクター';
       child.referrerPolicy='no-referrer';child.setAttribute('sandbox','allow-scripts allow-same-origin');
       const expected=source;
       let sent=false;
       function finish(){
         if(castWait!==finish)return;
         castWait=null;clearTimeout(timer);clearTimeout(prompt);w.removeEventListener('message',receive);
         child.remove();resolve();
       }
       async function receive(e){
         if(e.source!==child.contentWindow||e.origin!==expected||e.data?.tag!==tag)return;
         if(!valid()||serial!==token||blocked())return finish();
         if(e.data.kind==='ready'&&!sent&&e.data.edition===edition){
           sent=true;
           child.contentWindow.postMessage({tag,kind:'film66',edition,revision:73,only:true},expected)
         }else if(sent&&e.data.kind==='film66'){
           try{
             const got=await data.sheets(e.data.blob,e.data.counter);
             if(castWait===finish&&paired()&&!blocked())acceptCast(got,token,true)
           }catch{}finally{finish()}
         }
       }
       const timer=setTimeout(finish,46000);
       // The public cast stays selectable on a slow or disconnected provider.
       const prompt=setTimeout(()=>{
         if(token===serial&&valid()&&held())options.missingCast?.()
       },2200);
       castWait=finish;child.onerror=finish;
       w.addEventListener('message',receive);child.src=installer;
       setup.append(child)
     })
   }
   const open=el('button','tn-play-slot','スロット');
   open.setAttribute('aria-label','スロット（停車中のみ）');
   open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" fill="none"><rect x="1" y="4" width="22" height="16" rx="3"/><path d="M3.5 9h4l-2 7m4.5-7h4l-2 7m4.5-7h4l-2 7"/></svg>スロット';
   const nav=el('div','tnrx-toolbar tn-slot-nav'),note=el('div','tn-slot-note'),setup=el('div','tn-slot-setup');
   nav.hidden=note.hidden=setup.hidden=true;
   note.setAttribute('role','status');
   const reconnect=el('button','tn-retry-040','040に再接続');
   reconnect.onclick=()=>retry();
   if(data.compact){
     const simple=el('button','tn-simple-return','シンプル表示に戻す');
     simple.onclick=()=>{
       if(!session?.ready||!valid()||blocked()||!shell.classList.contains('tn-slot-wide'))return;
       shell.classList.remove('tn-slot-wide');
       session.device.send({kind:'zoom',full:false})
     };
     shell.append(simple)
   }
   const install=el('button','tn-slot-get','再接続');
   const wind=w.TNWindshield?.mount(stage,shell);
   const meter=el('progress','tn-slot-progress');meter.max=100;meter.hidden=true;
   meter.setAttribute('aria-label','ゲームデータの読み込み');
   const cancel=el('button','tn-slot-dismiss','閉じる');
   setup.append(cancel,meter,install);
   bar.append(open);shell.append(nav,note,setup);shell.classList.add('tn-slot-host');
   if(data.compact)shell.classList.add('tn-compact');
   function status(text='',state='loading'){
     reconnect.remove();
     note.textContent=text;note.hidden=!text;
     if(session?.ready&&!session.current&&paired())note.append(reconnect);
     phase(session?.ready?'active':state,text)
     if(held()&&!session?.ready&&(state==='failed'||(state==='idle'&&text)))options.missingCast?.()
   }
   function post(kind,fields){
     try{popup?.postMessage({tag,kind,...fields},source)}catch{}
   }
   function release(cancel=true){
     clearTimeout(backoff);backoff=null;due=false;
     awaitingSave=reconnectOnline=false;
     if(cancel&&(connected||waiting))post('cancel');
     movieReady?.finish();movieReady=null;
     clearTimeout(deadline);loader?.remove();loader=null;
     connected=waiting=false;popup=null;meter.hidden=true
   }
   function controls(){
     const hideBar=!!session||pending||!setup.hidden;
     if(bar.hidden!==hideBar)bar.hidden=hideBar;
     shell.classList.toggle('tn-loading',!!session||pending);
     open.disabled=!!session||pending||blocked()||checking;
     if(install.hidden===paired())install.hidden=!paired();
     install.disabled=pending;
     open.setAttribute('aria-busy',String(pending));
     open.setAttribute('aria-expanded',String(!setup.hidden))
   }
   function stop(msg='',focus=false,state='idle'){
     reconnectOnline=false;
     if(focus){closed=true;msg='本編を閉じました。'}
     if(state==='failed')closed=true;
     if(wanted&&!closed&&!disposed&&(document.hidden||!onscreen||blocked()))suspended=true;
     // Only keep a verified immutable Blob across a brief off-screen pause
     // of this very mount. Drop it on error, identity change or destruction.
     if(suspended&&valid()&&!closed&&session?.ready){
       resumeBlob={blob:session.blob,current:session.current}
     }else if(!suspended||closed||disposed)resumeBlob=null;
     auto=false;const s=session;session=null;serial++;castWait?.();release();pending=false;deferred=previous=null;
     if(s){
       options.music?.(null,0);
       clearTimeout(s.timer);clearInterval(s.pulse);s.device?.close();s.frame.remove();
       s.release?.()
     }
     wind?.visible(false);delete shell.dataset.room;
     shell.classList.remove('tn-slot-wide','tn-slot-active');
     stage.querySelector('canvas')?.removeAttribute('aria-hidden');
     nav.hidden=true;for(const b of nav.children)b.disabled=false;bar.hidden=false;setup.hidden=true;
     controls();status(msg,state);
     if(focus&&valid()&&!options.phase)open.focus({preventScroll:true})
   }
   function showSetup(text=''){
     const shouldScroll=!auto&&!options.phase;stop(text,false,'failed');
     if(!valid()||blocked())return;
     setup.hidden=false;controls();
     if(shouldScroll)setup.scrollIntoView({block:'nearest'})
   }
   function launch(blob){
     if(!valid()||blocked()||document.hidden){stop();return}
     if(held()){
       const token=serial;
       pending=true;
       options.missingCast?.(()=>{
         if(token!==serial||!valid()||held())return;
         pending=false;playWhenVisible(blob)
       });
       return
     }
     const frame=el('iframe','tn-slot-frame');
     frame.title='TA卍I NOTE　停車中のスロット';frame.referrerPolicy='no-referrer';frame.inert=true;
     const s=session={frame,blob,current:previous!==blob,last:Date.now(),ready:false,badFit:0};
     pending=false;setup.hidden=true;controls();status('ゲームを起動しています…');
     if(!auto&&!options.phase)shell.scrollIntoView({block:'nearest'});
     function fail(reason){
       if(session!==s)return;
       const text=reason==='startup'?'本編の起動がタイムアウトしました':
         reason==='heartbeat'?'本編の応答が止まりました':
         reason?.name==='QuotaExceededError'?'保存領域の上限に達しました':
         s.ready?'本編を再生できなくなりました':'本編を起動できませんでした';
       if(illustrated&&wanted&&valid()&&!blocked()&&frameRetries<2){
         // Tear down the old port, lock and timers before opening the saved
         // checkpoint. Never run two clocks against the same wallet.
         stop();closed=false;
         scheduleRecovery(text,++frameRetries*2000);
         return
       }
       showSetup(text)
     }
     function announce(){
       status([s.current?'':s.check?'':'保存版でプレイ中',temporary?'一時利用中 · 次回は再読み込みします':'',
         s.volatile?'進み具合はこのページを閉じると消えます。':'',s.volatile||temporary?'':s.check||''].filter(Boolean).join(' '))
     }
     function receive(m){
       if(session!==s)return;
       if(!valid()||blocked()||document.hidden){stop();return}
       if(m.kind==='error')return fail();
       if(m.kind==='pause'){
         if(s.ready&&typeof m.paused==='boolean')options.setPaused?.(m.paused);
         return
       }
       if(m.kind==='cabinet'){
         if(!s.ready||s.intro||shell.dataset.room!=='0'||!onscreen)return;
         if(m.action==='town'&&illustrated)return options.onTown?.();
         if(m.action==='close')return stop('',true);
         if(m.action==='retry'&&!s.current&&paired())return retry();
         if(m.action==='dress'||m.action==='drive'){
           s.device.send({kind:'view',room:m.action==='dress'?1:4})
         }
         return
       }
       if(m.kind==='backing'){
         if(s.ready&&!town)options.music?.(m.clip,m.level);
         return
       }
       if(m.kind==='fitting'){status('試着中のパーツは保存できません。入手済みのパーツを選んでください。');return}
       if(m.kind==='volatile'){s.volatile=true;announce();return}
       if(m.kind==='expand'&&shell.dataset.room==='0'){
         const full=shell.classList.toggle('tn-slot-wide');
         s.device.send({kind:'zoom',full});
         return
       }
       if(m.kind!=='draw'||!Number.isInteger(m.room)||m.room<0||m.room>4)return;
       s.last=Date.now();
       if(!s.started){s.started=s.last;attempts=readRetries=0}
       if(s.last-s.started>60000)frameRetries=0;
       if(!!m.intro!==!!s.intro){
         s.intro=!!m.intro;
         for(const b of nav.children)if(b.dataset.room!=='car')b.disabled=s.intro;
         if(s.intro){s.check='TA卍I NOTE　序章';announce()}
       }
       if(m.intro||m.room!==0||shell.classList.contains('tn-slot-wide'))s.badFit=0;
       else if(m.classic||m.billing){
         if(m.fits)s.badFit=0;
         else if(!s.badFit)s.badFit=s.last;
         const code=typeof m.billing==='string'&&/^[dskajp][1-6]$/.test(m.billing)?m.billing:'';
         const lead=code&&({d:'ダイスケ',s:'シュン',k:'カイト',a:'アナル',j:'ジンキチ',p:'ポンコツ'})[code[0]];
         const team=typeof m.billing==='string'&&/^t[0-3][1-6]$/.test(m.billing)?m.billing:'';
         const title=team&&['返事のない夜','仮面のおとり','七番の扉','夜明けの運賃'][team[1]];
         const chapter=illustrated&&/^(?:[1-9]|1\d|2[01])$/.test(m.billing)?Number(m.billing):0;
         const showing=illustrated?(chapter?'本編　第'+chapter+'話 ／ 全21話':'イラスト版'):
           team?'全員モード　'+title+'　'+team[2]+'/6':lead?'040　個人編リレー　'+code[1]+'/6　主役 '+lead:'TA卍I NOTE　スロット';
         const next=m.readyFaces===6&&m.fits?showing:s.badFit&&s.last-s.badFit>=2000?'画面の一部が枠からはみ出しています。':m.fits?'':s.check;
         if(next!==s.check){s.check=next;announce()}
       }
       if(!s.ready){
         {
           let value=null;
           try{value=w.localStorage.getItem(key+'/bg.story21.sound27')}catch{}
           const sync={kind:'soundSync',value:value==='0'||value==='1'?value:null};
           if(options.isPaused?.())sync.paused=true;
           s.device.send(sync);
           if(town)s.device.send({kind:'town',active:true})
         }
         s.ready=true;clearTimeout(s.timer);
         stage.querySelector('canvas')?.setAttribute('aria-hidden','true');
         bar.hidden=true;nav.hidden=false;frame.inert=false;
         shell.classList.add('tn-slot-active')
       }
       if(shell.dataset.room!==String(m.room)){
         // Switching views always returns to the compact camera. In particular
         // a previously expanded reel must not crop the drive or its GPS switch.
         if(m.room!==0&&shell.classList.contains('tn-slot-wide')){
           shell.classList.remove('tn-slot-wide');
           s.device.send({kind:'zoom',full:false})
         }
         wind?.visible(m.room===4);shell.dataset.room=String(m.room);
         for(const b of nav.children){
           if(b.dataset.room==='4')b.textContent=m.room===1?'保存して走る':'ドライブ';
           if(b.dataset.room==='0'&&data.compact)b.textContent=m.room?'スロットに戻る':'スロット'
         }
         announce();
         for(const b of nav.children)if(b.dataset.room!=='car')b.setAttribute('aria-pressed',String(b.dataset.room===String(m.room)));
       }
     }
     function begin(){
       if(session!==s)return;
       s.timer=setTimeout(()=>fail('startup'),15000);
       s.device=data.start(frame,blob,key,receive,!s.current&&paired(),gallery,currentCast());stage.append(frame);
       s.pulse=setInterval(()=>{
         if(session!==s)return;
         if(!valid()||blocked()||!frame.isConnected||document.hidden)return stop();
         if(s.ready&&Date.now()-s.last>8500)return fail('heartbeat');
         const ping={kind:'ping'};
         if(illustrated&&s.ready&&!town&&!s.intro&&shell.dataset.room==='0'&&w.TNEventMeter){
           ping.events=w.TNEventMeter.current()
         }
         s.device.send(ping)
       },1000)
     }
     // Prevent two tabs from crediting or overwriting the same saved game.
     if(navigator.locks?.request){
       navigator.locks.request('tn.cabinet:'+key,{ifAvailable:true},lock=>{
         if(session!==s)return;
         if(!lock){stop('別のタブで本編が開いています。',false,'failed');return}
         return new Promise(resolve=>{s.release=resolve;begin()})
       }).catch(fail)
     }else try{begin()}catch(error){fail(error)}
   }
   function fallback(){
     // A 045–047 installation is a potential source of matching bytes
     // for a verified delta, never an alternative presentation of 040.
     if(!previous||illustrated)return false;
     release(false);
     playWhenVisible(previous);
     return true
   }
   function handshake(){
     // Use the signed origin and the specific child window only.
     if(!waiting||pending||!popup||!valid()||blocked()||setup.hidden)return;
     waiting=false;connected=true;watchTransfer();
     if(wantsCast()){
       let done;
       const ready=new Promise(resolve=>{done=resolve});
       const timeout=setTimeout(done,46000);
       movieReady={ready,finish(){clearTimeout(timeout);done()}};
       post('film66',{edition,revision:73})
     }
     post('hello',{edition,release:'040',reuse:!!previous&&previous.size===data.reusableSize});
     status('TA卍I NOTEを読み込んでいます…')
   }
   function watchTransfer(){
     clearTimeout(deadline);
     deadline=setTimeout(()=>{
       if(!connected||pending)return;
       if(fallback())return;
       release(false);
       scheduleRecovery('本編の通信が途切れました。')
     },45000)
   }
   function scheduleRecovery(text,delay){
     if(!illustrated||!wanted)return status(text,'failed');
     if(!valid()||blocked())return stop();
     setup.hidden=false;controls();
     if(!delay){
       reconnectOnline=paired();
       if(navigator.onLine===false)return status('通信が戻り次第、本編を自動で再開します。','failed');
       delay=[12000,45000,120000][attempts++];
       if(!delay)return status(text+' 接続が戻ると再確認します。','failed')
     }
     const token=serial;
     clearTimeout(backoff);
     backoff=setTimeout(()=>{
       if(token!==serial||!wanted||!valid()||closed||pending||session)return;
       if(document.hidden||!onscreen||blocked()){due=true;return}
       return retry(true)
     },delay);
     status(text+' '+Math.round(delay/1000)+'秒後に自動で再試行します。','failed')
   }
   function connect(retrying=false,localError=false){
     if(!valid()||blocked()||document.hidden||!onscreen)return;
     release();
     setup.hidden=false;controls();
     if(previous&&!illustrated&&(!paired()||navigator.onLine===false))return fallback();
     if(illustrated&&(!paired()||navigator.onLine===false)){
       closed=true;
       const onlineRetry=(paired()||localError)&&navigator.onLine===false;
       stop(onlineRetry?'通信が戻り次第、本編を自動で再開します。':
         localError?'保存データを読み込めませんでした。元のデータは保持しています。':
         'この端末には本編の保存データと配信元の連携がありません。',false,'idle');
       reconnectOnline=onlineRetry;
       awaitingSave=true;
       return
     }
     if(!paired()){
       // Only the user can start the local game when linking is unavailable.
       closed=true;
       return stop('本編未連携',false,'idle')
     }
     const child=loader=el('iframe','tn-inline-source');
     child.hidden=true;child.title='ゲームデータの取得';
     child.referrerPolicy='no-referrer';
     child.setAttribute('sandbox','allow-scripts allow-same-origin');
     child.src=installer;
     setup.append(child);popup=child.contentWindow;
     // A verified local game must not wait through a network timeout.
     // An intentional retry allows the provider its full connection window.
     const wait=previous&&!illustrated&&!retrying?1250:20000;
     if(illustrated)status(retrying?'配信元に再接続しています…':'本編を自動で読み込んでいます…','connecting');
     else status('この画面でゲームデータを確認しています…');
     const abort=()=>{
       if(child!==loader||connected||fallback())return;
       release(false);
       // Retry only a missing handshake, never an authentication failure
       // or a download in progress. Local import cancels the remote attempt.
       if(illustrated&&!retrying&&valid()&&!blocked()&&!document.hidden&&onscreen)return connect(true);
       scheduleRecovery(illustrated?'配信元から応答がありません。':'本編に接続できません')
     };
     child.onerror=abort;
     if(!popup)abort();else deadline=setTimeout(abort,wait);
     if(!auto&&!options.phase)setup.scrollIntoView({block:'nearest'})
   }
   function playWhenVisible(blob){
     if(!valid()||blocked())return stop();
     if(!document.hidden&&onscreen)return launch(blob);
     deferred=blob;setup.hidden=false;pending=true;
     status('読み込みが終わりました。TA卍I NOTEに戻ると自動で始まります。');
     controls()
   }
   async function start(){
     if(!valid()||pending||session||blocked()||document.hidden||!onscreen)return;
     if(!setup.hidden)return stop('',true);
     const retrying=explicitUpdate;explicitUpdate=false;
     closed=suspended=false;
     stopCar();const token=++serial;pending=true;controls();status('ゲームを確認しています…');
     // Only mount an authenticated source if the local edition is missing. Users
     // with a current save stay in TAXINOTE, even when playing offline.
     // A missing game must not start a different cast while a slow device
     // is still checking the local film. Keep reads scoped to this mount.
     const cached=wantsCast()
       ?data.localCast(key).then(got=>acceptCast(got,token)).catch(()=>{}):null;
     let marked=false,localError=false;
     try{marked=w.localStorage.getItem(marker)===edition}catch{}
     try{
       if(cached)await cached;
       if(token!==serial||!valid())return;
       if(resumeBlob){
         const {blob,current}=resumeBlob;resumeBlob=null;
         previous=current?null:blob;
         return playWhenVisible(blob)
       }
       let blob=temporary||await data.storage(pack,'read');
       if(token!==serial)return;
       if(illustrated&&blob){
         // Never play an older engine, even briefly. Recover the complete
         // illustrated edition before creating the first frame or connecting.
         for(let attempt=0;blob&&attempt<2;attempt++){
           let game=null;
           try{
             try{await data.verify(blob);game=blob}
             catch(error){
               if(temporary||token!==serial||!valid()||blocked())throw error;
               await data.verifyLegacy(blob);
               if(token!==serial)return;
               if(!valid()||blocked())return stop();
               previous=blob;
               status('端末の保存データから本編を復元しています…');
               game=await data.restoreIllustrated?.(blob)
             }
           }catch{localError=true}
           if(token!==serial)return;
           if(!valid()||blocked())return stop();
           if(game){
             previous=null;
             if(!temporary)try{w.localStorage.setItem(marker,edition)}catch{}
             return playWhenVisible(game)
           }
           blob=attempt===0&&!temporary?await data.alternate?.(pack,blob):null;
           if(token!==serial)return;
           if(!valid()||blocked())return stop()
         }
       }
       if(blob){
         // This slice has its own digest. Show the matching opening while
         // the rest of the game is verified, without waiting for 100 MB.
         const intro=canPreview?data.sheets(blob).then(got=>{
           acceptCast(got,token,true);return !!got
         }).catch(()=>false):null;
         try{await data.verify(blob)}
         catch(error){
           // Recovery is restricted to this account's existing verified file.
           // Incoming transfers below must always match the new release.
           if(temporary||token!==serial)throw error;
           await data.verifyLegacy(blob);
           if(token!==serial)return;
           previous=blob
         }
         if(token!==serial)return;
         if(!valid()||blocked())return stop();
         const original=await intro;
         if(!valid()||token!==serial)return;
         if(wantsCast()){
           await restore(key,()=>valid()&&token===serial);
           if(!valid()||token!==serial)return;
           await requestCast(token);
           if(!valid()||token!==serial)return;
           if(blocked())return stop()
         }
         // A verified 045 installation is already the requested edition.
         // Never let a background 040 upgrade swap its faces or reset it.
         if(original&&!retrying)return playWhenVisible(blob);
         if(!previous){
           if(!temporary)try{w.localStorage.setItem(marker,edition)}catch{}
           if(popup)release();
           return playWhenVisible(blob)
         }
       }
     }catch{localError=true}
     if(token!==serial)return;
     if(!valid()||blocked())return stop();
     temporary=volatileGame=null;
     await restore(key,()=>valid()&&token===serial);
     if(token!==serial)return;
     if(!valid()||blocked()||document.hidden||!onscreen){
       suspended=wanted;
       return stop()
     }
     pending=false;controls();
     if(illustrated&&localError&&readRetries<2&&(!paired()||previous||navigator.onLine===false)){
       scheduleRecovery('保存データを再確認します。',++readRetries*2000);
       return
     }
     if(marked&&!previous&&!illustrated)try{w.localStorage.removeItem(marker)}catch{}
     if(setup.hidden)connect(retrying,localError)
   }
   async function add(blob,from,patch=false){
     if(!valid()||blocked()||pending||session||setup.hidden)return;
     const token=++serial;
     pending=true;controls();
     clearTimeout(deadline);
     const reply=kind=>{if(from&&from===popup)post(kind)};
     try{
       if(patch)blob=await data.reconstruct(blob,previous);
       await data.verify(blob,p=>{if(token===serial)status('データを確認中　'+p+'%')});
       if(!valid()||blocked()||token!==serial)return;
       try{await data.storage(pack,'write',blob);temporary=null}
       catch{if(!valid()||token!==serial)return;temporary=blob}
       if(!valid()||token!==serial)return;
       // Replacing a file can invalidate the OPFS snapshot underlying a patch.
       // Reopen and verify the committed file before creating frame Blob URLs.
       if((patch||illustrated&&!from)&&!temporary){
         try{
           const committed=await data.storage(pack,'read');
           await data.verify(committed);
           if(!valid()||blocked()||token!==serial)return;
           blob=committed
         }catch(error){
           // A full verified file remains usable when Safari cannot
           // reopen the save. A patch may depend on a replaced snapshot.
           if(patch)throw error;
           if(!valid()||blocked()||token!==serial)return;
           temporary=blob
         }
       }
       // A delta may finish before the film on a cold device. Wait for
       // the matching verified media before committing this screen.
       if(movieReady&&!currentCast())await movieReady.ready;
       if(!valid()||blocked()||token!==serial)return;
       volatileGame=temporary?{key,blob:temporary}:null;
       if(!temporary)try{w.localStorage.setItem(marker,edition)}catch{}
       previous=null;
       reply(temporary?'temporary':'saved');
       release(false);
       playWhenVisible(blob)
     }catch(e){
       if(token===serial){
         pending=false;controls();reply('error');meter.hidden=true;
         if(!fallback())status('本編のデータを確認できませんでした。','failed')
       }
     }
   }
   function onMessage(e){
     if(!popup||e.source!==popup||e.origin!==source||e.data?.tag!==tag||!valid()||setup.hidden)return;
     if(blocked())return stop();
     const {kind,value,blob}=e.data;
     if(kind==='ready'){
       if(connected||pending)return;
       if(e.data.edition!==edition){
         if(fallback())return;
         if(illustrated)release(false);
         status('本編のバージョンを確認できませんでした。','failed');return
       }
       waiting=true;handshake();return
     }
     if(!connected)return;
     if(kind==='film66'&&wantsCast()){
       const job=movieReady,from=popup;
       data.sheets(blob,e.data.counter).then(checked=>{
         if(valid()&&popup===from&&movieReady===job&&!blocked())acceptCast(checked,serial,true)
       }).catch(()=>{}).finally(()=>job?.finish());
       return
     }
     if(pending)return;
     if(kind==='progress'&&Number.isInteger(value)&&value>=0&&value<=100){
       if(meter.hidden||meter.value!==value){
         watchTransfer();meter.hidden=false;meter.value=value;
         status('ゲームを読み込み中　'+value+'%')
       }
     }else if(kind==='cancelled'){
       release(false);stop('読み込みを中止しました。')
     }else if(kind==='failed'){
       if(fallback())return;
       release(false);
       if(e.data.signIn)status('本編の本人確認が必要です','failed');
       else scheduleRecovery('本編の通信が途切れました。')
     }else if(kind==='pack'&&blob instanceof Blob){
       if(e.data.delta!==true)return add(blob,popup);
       if(!previous||previous.size!==data.reusableSize||blob.size!==data.deltaSize){
         if(!fallback()){release(false);status('本編の更新データを確認できませんでした。','failed')}
         return
       }
       // Only the full reassembled release can pass verification or be saved.
       return add(blob,popup,true)
     }
   }
   install.onclick=()=>{
     if(!valid()||blocked()||pending||setup.hidden||session)return;
     connect(true)
   };
   cancel.onclick=()=>stop('',true);
   for(const [room,title] of [['car','閉じる'],[0,'スロット'],[1,'着せ替え'],[4,'ドライブ']]){
     const b=el('button','',title);b.dataset.room=String(room);
     b.onclick=()=>{
       if(room==='car')return stop('',true);
       if(valid()&&!blocked())session?.device?.send(room===4&&shell.dataset.room==='1'?{kind:'wearAndDrive'}:{kind:'view',room})
     };nav.append(b)
   }
   const gate=new MutationObserver(records=>{
     // Rebuilding a parent can unload an iframe even if the shell was reattached.
     if(session&&records?.some(r=>[...r.removedNodes].some(n=>n===session.frame||n.contains?.(session.frame)))){
       stop();return
     }
     update()
   });
   gate.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
   gate.observe(document.body,{attributes:true,attributeFilter:['class','hidden','open'],subtree:true,childList:true});
   function update(){
     if(disposed)return;
     if((!valid()||blocked())&&(session||!setup.hidden||pending))stop();
     controls();
     if(suspended&&wanted&&onscreen&&!document.hidden&&valid()&&!blocked())resume()
   }
   function hidden(){
     if(document.hidden){if(session)stop();return}
     if(deferred&&onscreen){
       const blob=deferred;deferred=null;
       if(!valid()||blocked())return stop();
       launch(blob)
     }else update()
   }
   function escape(e){if(e.key==='Escape'&&(session||!setup.hidden))stop('',true)}
   function restored(e){
     if(e.persisted&&wanted&&!closed&&onscreen)resume()
   }
   function refreshFilm(){
     if(disposed||!valid()||blocked()||document.hidden||!onscreen||options.importing?.())return;
     if(reconnectOnline&&navigator.onLine!==false&&!session&&!pending)return retry();
     if(session?.ready||held()&&paired())requestCast(serial)
   }
   function otherTab(e){
     if(!illustrated||!wanted||!valid()||pending||session||!e.newValue||
        (e.key!==marker&&e.key!==remembered(key))||!awaitingSave&&!reconnectOnline)return;
     if(document.hidden||!onscreen||blocked()){due=true;return}
     retry()
   }
   w.addEventListener('storage',otherTab);
   w.addEventListener('online',refreshFilm);
   w.addEventListener('pageshow',restored);
   w.addEventListener('message',onMessage);
   document.addEventListener('visibilitychange',hidden);document.addEventListener('keydown',escape);
   open.onclick=start;controls();ready?.then(()=>{if(valid())controls()});
   async function resume(){
     suspended=false;
     await ready;
     if(town)return;
     if((due||reconnectOnline&&!backoff&&navigator.onLine!==false)&&valid()&&wanted&&onscreen&&!document.hidden&&!blocked()&&!session&&!pending)return retry(true);
     if(closed||!valid()||!wanted||session)return;
     if(!onscreen||document.hidden||blocked()){suspended=true;return}
     if(deferred)return hidden();
     if(pending||!setup.hidden)return;
     auto=true;
     return start()
   }
   function autostart(){wanted=onscreen=true;return resume()}
   function retry(automatic=false){
     if(disposed||!onscreen||document.hidden||!valid()||blocked())return;
     if(session?.ready&&session.current)return;
     if(!automatic)attempts=frameRetries=readRetries=0;
     // A failed launch has already released its session. Keep the full
     // update window for this request even when no ready frame survives.
     explicitUpdate=true;
     stop();closed=false;wanted=true;
     return resume()
   }
   // The offline file and signed installer share the same whole-package
   // verification, account-scoped storage and single-tab launch lock.
   async function importIllustrated(file){
     if(!illustrated||!(file instanceof Blob)||!valid()||blocked()||pending||session)return;
     reconnectOnline=false;
     release();closed=false;wanted=true;auto=true;setup.hidden=false;
     status('選んだ本編を確認しています…');
     await add(file,null)
   }
   return {stop,controls:update,autostart,retry,importCast,importIllustrated,
     setTown(on){
       town=!!on;
       if(town){
         options.music?.();
         if(!session?.ready){wanted=false;stop();return}
       }else closed=false;
       if(session?.ready)session.device.send({kind:'town',active:town})
     },
     castChosen(){castWait?.();movieReady?.finish()},
     cancel(){closed=true;stop('本編を閉じました。')},
     offscreen(){
     onscreen=false;
     if(session)stop()
   },destroy(){
     w.removeEventListener('storage',otherTab);
     w.removeEventListener('online',refreshFilm);
     w.removeEventListener('pageshow',restored);
     disposed=true;gallery=null;wind?.destroy();temporary=null;gate.disconnect();stop();w.removeEventListener('message',onMessage);
     document.removeEventListener('visibilitychange',hidden);document.removeEventListener('keydown',escape);
     open.remove();nav.remove();note.remove();setup.remove()
   }}
 }
 w.TNCarSlot={attach,offered,guard};
 w.TNCarSlot.illustrated=true;
 w.TNCarSlot.completeCast=completeCast;
 w.TNCarSlot.awaiting=function(key){
   if(!key)return false;
   if(storedSource(key)||checking||installer&&(!pairedKey||pairedKey===key))return true;
   try{return installed(w.localStorage.getItem(key+'/installed'))}catch{return false}
 }
})(window);
