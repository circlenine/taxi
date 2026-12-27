// TAXINOTE's car and the private game never own the display at the same time.
((w)=>{
 'use strict';
 const tag='tn-install-44',edition='046';
 // Only an authenticated external launch can supply a download address.
 // No address or payload ships with the ledger. This verification key can
 // authenticate the publisher's handoff, never generate one or grant access.
 const issuer='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEJHFUxP68ZlIRqieC9+93rzlpZxEJ2bEfuKb+IMLZmVp2tK6ioRBOStm3I0qS2MvuHn7SEAU+uJI2Z2I6S+UMPg==';
 const pairing='tn.slot.pair.'+edition;
 let installer=null,source=null,checking=false,pairedKey=null;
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
   installer=address;source=u.origin;
   try{w.sessionStorage.setItem(pairing,raw)}catch{}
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
       try{w.sessionStorage.removeItem(pairing);w.sessionStorage.removeItem(pairing+'.account')}catch{}
     }else{
       raw=w.sessionStorage.getItem(pairing);
       pairedKey=w.sessionStorage.getItem(pairing+'.account')||null
     }
     if(!raw)return;
     checking=true;
     return authenticate(raw).catch(()=>{}).finally(()=>{checking=false})
   }catch{}
 }
 const ready=receive();

 // An account that has already installed the game can play its local
 // package even if the original launching tab has since been closed.
 const trial=v=>v==='044'||v==='045'||v===edition;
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
   try{enabled=enabled||trial(w.localStorage.getItem(key+'/installed'))}catch{}
   if(!enabled)return false;
   activeKey=key;requested=false;
   if(pairedKey&&pairedKey!==key){installer=source=null}
   if(!pairedKey){
     pairedKey=key;
     try{w.sessionStorage.setItem(pairing+'.account',key)}catch{}
   }
   try{w.sessionStorage.removeItem(invite)}catch{}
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
 function attach(shell,options,stopCar,blocked){
   const data=w.TNSlotData;
   if(!options||!data)return;
   const stage=shell.querySelector('.tnrx-stage'),bar=shell.querySelector('.tnrx-toolbar');
   const key=options.key;
   let temporary=volatileGame?.key===key?volatileGame.blob:null,session=null,disposed=false,popup=null,pending=false,serial=0;
   const pack=key+'/game';
   let deferred=null,connected=false,waiting=false,loader=null,deadline;
   const marker=key+'/installed';
   // Check only the storage directory entry (or IndexedDB ready marker).
   // A browser may evict the package and leave the small preference intact.
   // Detecting that before the tap preserves mobile popup activation.
   let evicted=false;
   if(activeKey===key&&!temporary)try{
     if(w.localStorage.getItem(marker)===edition){
       data.storage(pack,'probe').then(present=>{
         if(!disposed&&!serial)evicted=present===false
       }).catch(()=>{})
     }
   }catch{}
   const paired=()=>!!installer&&(!pairedKey||pairedKey===key);
   const valid=()=>!disposed&&options.current()&&shell.isConnected;
   const el=(tag,name,text='')=>{
     const node=document.createElement(tag);node.className=name;node.textContent=text;
     if(tag==='button')node.type='button';return node
   };
   const open=el('button','tn-play-slot','スロット');
   open.setAttribute('aria-label','スロット（停車中のみ）');
   open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" fill="none"><rect x="1" y="4" width="22" height="16" rx="3"/><path d="M3.5 9h4l-2 7m4.5-7h4l-2 7m4.5-7h4l-2 7"/></svg>スロット';
   const nav=el('div','tnrx-toolbar tn-slot-nav'),note=el('div','tn-slot-note'),setup=el('div','tn-slot-setup');
   nav.hidden=note.hidden=setup.hidden=true;
   note.setAttribute('role','status');
   const install=el('button','tn-slot-get','再接続');
   const wind=w.TNWindshield?.mount(stage,shell);
   const meter=el('progress','tn-slot-progress');meter.max=100;meter.hidden=true;
   meter.setAttribute('aria-label','ゲームデータの読み込み');
   const choose=el('button','','ファイルを選ぶ'),input=el('input',''),cancel=el('button','tn-slot-dismiss','閉じる');
   input.type='file';input.hidden=true;
   const heading=el('strong','','大阪腐種 '+edition+'　試用版');
   const intro=el('p','','初回と更新時は本人限定ページから自動で読み込みます。ゲームのポイントは売上や乗車記録に影響しません。');
   setup.append(heading,cancel,meter,intro,install,choose,input);
   bar.append(open);shell.append(nav,note,setup);shell.classList.add('tn-slot-host');
   function status(text=''){note.textContent=text;note.hidden=!text}
   function post(kind,fields){
     try{popup?.postMessage({tag,kind,...fields},source)}catch{}
   }
   function release(cancel=true){
     if(cancel&&(connected||waiting))post('cancel');
     clearTimeout(deadline);loader?.remove();loader=null;
     connected=waiting=false;popup=null;meter.hidden=true
   }
   function controls(){
     open.disabled=!!session||pending||blocked()||checking;
     install.hidden=!paired();install.disabled=choose.disabled=pending;
     open.setAttribute('aria-busy',String(pending));
     open.setAttribute('aria-expanded',String(!setup.hidden))
   }
   function stop(msg='',focus=false){
     const s=session;session=null;serial++;release();pending=false;deferred=null;
     if(s){
       clearTimeout(s.timer);clearInterval(s.pulse);s.device?.close();s.frame.remove();
       s.release?.()
     }
     wind?.visible(false);delete shell.dataset.room;
     shell.classList.remove('tn-slot-wide','tn-slot-active');
     stage.querySelector('canvas')?.removeAttribute('aria-hidden');
     nav.hidden=true;bar.hidden=false;setup.hidden=true;
     controls();status(msg);
     if(focus&&valid())open.focus({preventScroll:true})
   }
   function showSetup(text=''){
     stop(text);
     if(!valid()||blocked())return;
     setup.hidden=false;controls();
     setup.scrollIntoView({block:'nearest'})
   }
   function launch(blob){
     if(!valid()||blocked()||document.hidden){stop();return}
     const frame=el('iframe','tn-slot-frame');
     frame.title='大阪腐種　停車中のスロット';frame.referrerPolicy='no-referrer';frame.inert=true;
     const s=session={frame,last:Date.now(),ready:false};
     pending=false;setup.hidden=true;controls();status('ゲームを起動しています…');
     shell.scrollIntoView({block:'nearest'});
     function fail(){
       if(session===s)showSetup('ゲームを開けません。空き容量を確認して再度お試しください。')
     }
     function announce(){
       status([temporary?'一時利用中です。ページを閉じると次回また読み込みます。':'',
         s.volatile?'進み具合はこのページを閉じると消えます。':''].filter(Boolean).join(' '))
     }
     function receive(m){
       if(session!==s)return;
       if(!valid()||blocked()||document.hidden){stop();return}
       if(m.kind==='error')return fail();
       if(m.kind==='fitting'){status('試着中のパーツは保存できません。入手済みのパーツを選んでください。');return}
       if(m.kind==='volatile'){s.volatile=true;announce();return}
       if(m.kind==='expand'&&shell.dataset.room==='0'){
         const full=shell.classList.toggle('tn-slot-wide');
         s.device.send({kind:'zoom',full});
         shell.scrollIntoView({block:'nearest'});return
       }
       if(m.kind!=='draw'||!Number.isInteger(m.room)||m.room<0||m.room>4)return;
       s.last=Date.now();
       if(!s.ready){
         s.ready=true;clearTimeout(s.timer);
         stage.querySelector('canvas')?.setAttribute('aria-hidden','true');
         bar.hidden=true;nav.hidden=false;frame.inert=false;
         shell.classList.add('tn-slot-active');announce()
       }
       if(shell.dataset.room!==String(m.room)){
         // Switching views always returns to the compact camera. In particular
         // a previously expanded reel must not crop the drive or its GPS switch.
         if(m.room!==0&&shell.classList.contains('tn-slot-wide')){
           shell.classList.remove('tn-slot-wide');
           s.device.send({kind:'zoom',full:false})
         }
         wind?.visible(m.room===4);shell.dataset.room=String(m.room);
         for(const b of nav.children)if(b.dataset.room==='4')b.textContent=m.room===1?'保存して走る':'ドライブ';
         announce();
         for(const b of nav.children)if(b.dataset.room!=='car')b.setAttribute('aria-pressed',String(b.dataset.room===String(m.room)));
       }
     }
     function begin(){
       if(session!==s)return;
       s.timer=setTimeout(fail,15000);
       s.device=data.start(frame,blob,key,receive);stage.append(frame);
       s.pulse=setInterval(()=>{
         if(session!==s)return;
         if(!valid()||blocked()||!frame.isConnected||document.hidden)return stop();
         if(s.ready&&Date.now()-s.last>8500)return fail();
         s.device.send({kind:'ping'})
       },1000)
     }
     // Prevent two tabs from crediting or overwriting the same saved game.
     if(navigator.locks?.request){
       navigator.locks.request('tn.cabinet:'+key,{ifAvailable:true},lock=>{
         if(session!==s)return;
         if(!lock){stop('別のタブでスロットが開いています。');return}
         return new Promise(resolve=>{s.release=resolve;begin()})
       }).catch(fail)
     }else try{begin()}catch{fail()}
   }
   function handshake(){
     // The originating tap has already opened the private page, but don't
     // authorize any bytes until we have ruled out a valid local package.
     if(!waiting||pending||!popup||!valid()||blocked()||setup.hidden)return;
     clearTimeout(deadline);waiting=false;connected=true;
     post('hello',{edition});
     status('本人限定ページで読み込みを開始します…')
   }
   function connect(){
     if(!valid()||blocked()||document.hidden)return;
     release();
     setup.hidden=false;controls();
     if(!paired()){
       status('この端末にデータがありません。初回と更新時は、本人限定の連携ページから開いてください。');
       return
     }
     const child=loader=el('iframe','tn-inline-source');
     child.hidden=true;child.title='ゲームデータの取得';
     child.referrerPolicy='no-referrer';
     child.setAttribute('sandbox','allow-scripts allow-same-origin');
     child.src=installer;
     setup.append(child);popup=child.contentWindow;
     status('この画面でゲームデータを確認しています…');
     const abort=()=>{
       if(child!==loader||connected)return;
       release(false);status('本人認証またはブラウザの制限で読み込めません。再接続するか、端末のファイルを選択してください。')
     };
     child.onerror=abort;
     if(!popup)abort();else deadline=setTimeout(abort,20000);
     setup.scrollIntoView({block:'nearest'})
   }
   function playWhenVisible(blob){
     if(!valid()||blocked())return stop();
     if(!document.hidden)return launch(blob);
     deferred=blob;setup.hidden=false;pending=true;
     status('読み込みが終わりました。TAXINOTEに戻ると自動で始まります。');
     controls()
   }
   async function start(){
     if(!valid()||pending||session||blocked()||document.hidden)return;
     if(!setup.hidden)return stop('',true);
     stopCar();const token=++serial;pending=true;controls();status('ゲームを確認しています…');
     // Only mount an authenticated source if the local edition is missing. Users
     // with a current save stay in TAXINOTE, even when playing offline.
     let marked=false;
     try{marked=w.localStorage.getItem(marker)===edition}catch{}

     evicted=false;
     try{
       const blob=temporary||await data.storage(pack,'read');
       if(token!==serial)return;
       if(blob){
         await data.verify(blob);
         if(token!==serial)return;
         if(!valid()||blocked())return stop();
         if(!temporary)try{w.localStorage.setItem(marker,edition)}catch{}
         if(popup&&waiting)release();
         else if(popup)release()
         return playWhenVisible(blob)
       }
     }catch{/* An unavailable, corrupt or outdated cache gets one clean load. */}
     if(token!==serial)return;
     if(!valid()||blocked())return stop();
     temporary=volatileGame=null;
     pending=false;controls();
     if(marked)try{w.localStorage.removeItem(marker)}catch{}
     if(setup.hidden){
       if(document.hidden)return showSetup('データを確認できませんでした。「再接続」を押してください。');
       connect()
     }
     handshake()
   }
   async function add(blob,from){
     if(!valid()||blocked()||pending||session||setup.hidden)return;
     const token=++serial;
     pending=true;controls();
     if(!from)release();
     const reply=kind=>{if(from&&from===popup)post(kind)};
     try{
       await data.verify(blob,p=>{if(token===serial)status('データを確認中　'+p+'%')});
       if(!valid()||blocked()||token!==serial)return;
       try{await data.storage(pack,'write',blob);temporary=null}
       catch{if(!valid()||token!==serial)return;temporary=blob}
       if(!valid()||token!==serial)return;
       volatileGame=temporary?{key,blob:temporary}:null;
       if(!temporary)try{w.localStorage.setItem(marker,edition)}catch{}
       reply(temporary?'temporary':'saved');
       release(false);
       playWhenVisible(blob)
     }catch(e){
       if(token===serial){
         pending=false;controls();reply('error');meter.hidden=true;
         status(e.name==='Error'?e.message:'保存できません。端末の空き容量を確認してください。')
       }
     }
   }
   function onMessage(e){
     if(!popup||e.source!==popup||e.origin!==source||e.data?.tag!==tag||!valid()||setup.hidden)return;
     if(blocked())return stop();
     const {kind,value,blob}=e.data;
     if(kind==='ready'){
       if(e.data.edition!==edition){
         status('本人限定ページを開き直してください。版が異なります。');return
       }
       waiting=true;handshake();return
     }
     if(!connected||pending)return;
     if(kind==='progress'&&Number.isInteger(value)&&value>=0&&value<=100){
       if(meter.hidden||meter.value!==value){
         meter.hidden=false;meter.value=value;
         status('ゲームを読み込み中　'+value+'%')
       }
     }else if(kind==='cancelled'){
       release(false);stop('読み込みを中止しました。')
     }else if(kind==='failed'){
       meter.hidden=true;
       status(e.data.signIn?'認証を確認できません。本人限定の連携ページから開始してください。':'読み込みが途切れました。本人限定ページからもう一度お試しください。')
     }else if(kind==='pack'&&blob instanceof Blob)add(blob,popup)
   }
   install.onclick=()=>{
     if(!valid()||blocked()||pending||setup.hidden||session)return;
     connect()
   };
   choose.onclick=()=>{if(valid()&&!blocked())input.click()};
   input.onchange=()=>{const f=input.files[0];input.value='';if(f)add(f)};
   cancel.onclick=()=>stop('',true);
   for(const [room,title] of [['car','車に戻る'],[0,'スロット'],[1,'着せ替え'],[4,'ドライブ']]){
     const b=el('button','',title);b.dataset.room=String(room);
     b.onclick=()=>{
       if(room==='car')return stop('',true);
       if(valid()&&!blocked())session?.device?.send(room===4&&shell.dataset.room==='1'?{kind:'wearAndDrive'}:{kind:'view',room})
     };nav.append(b)
   }
   const gate=new MutationObserver(records=>{
     // Rebuilding a parent can unload an iframe even if the shell was reattached.
     if(session&&records?.some(r=>[...r.removedNodes].some(n=>n===session.frame||n.contains?.(session.frame))))return stop();
     if((!valid()||blocked())&&(session||!setup.hidden||pending))stop();
     controls()
   });
   gate.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
   gate.observe(document.body,{attributes:true,attributeFilter:['class','hidden','open'],subtree:true,childList:true});
   function hidden(){
     if(document.hidden){if(session)stop();return}
     if(deferred){
       const blob=deferred;deferred=null;
       if(!valid()||blocked())return stop();
       launch(blob)
     }else if(!pending&&popup?.closed&&!setup.hidden){
       status('読み込みが完了していません。「再接続」を押すと再試行できます。')
     }
   }
   function escape(e){if(e.key==='Escape'&&(session||!setup.hidden))stop('',true)}
   w.addEventListener('message',onMessage);
   document.addEventListener('visibilitychange',hidden);document.addEventListener('keydown',escape);
   open.onclick=start;controls();ready?.then(()=>{if(valid())controls()});
   return {stop,controls,offscreen(){if(session)stop()},destroy(){
     disposed=true;wind?.destroy();temporary=null;gate.disconnect();stop();w.removeEventListener('message',onMessage);
     document.removeEventListener('visibilitychange',hidden);document.removeEventListener('keydown',escape);
     open.remove();nav.remove();note.remove();setup.remove()
   }}
 }
 w.TNCarSlot={attach,offered,guard}
})(window);
