// TAXINOTE's car and the private game never own the display at the same time.
((w)=>{
 'use strict';
 const tag='tn-install-44',source='https://night-garage-616.upbeatcrayon4.chatgpt.site';

 // A one-time link enables the trial. Remember it only for the account that
 // completed installation. A login redirect in this tab may drop the query.
 const invite='tn.cabinet.preview.044';
 let requested=false,activeKey=null,volatileGame=null;
 try{
   requested=new URL(w.location.href).searchParams.get('slot')==='044';
   if(requested)w.sessionStorage.setItem(invite,'1');
   else requested=w.sessionStorage.getItem(invite)==='1'
 }catch{}
 function offered(key){
   if(!key)return false;
   if(activeKey===key)return true;
   if(activeKey!==null){volatileGame=null;activeKey=null}
   let enabled=requested;
   try{enabled=enabled||w.localStorage.getItem(key+'/installed')==='044'}catch{}
   if(!enabled)return false;
   activeKey=key;requested=false;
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
   const install=el('button','tn-slot-get','本人限定ページを開く');
   const choose=el('button','','ファイルを選ぶ'),input=el('input',''),cancel=el('button','tn-slot-dismiss','閉じる');
   input.type='file';input.hidden=true;
   const heading=el('strong','','大阪腐種 044　試用版');
   const intro=el('p','','安全な場所に駐車してから、初回の追加を行ってください（約106 MB）。データはこのブラウザに保存します。ゲームのポイントは売上や乗車記録に影響しません。');
   setup.append(heading,cancel,intro,install,choose,input);
   bar.append(open);shell.append(nav,note,setup);shell.classList.add('tn-slot-host');
   function status(text=''){note.textContent=text;note.hidden=!text}
   function controls(){
     open.disabled=!!session||pending||blocked();
     install.disabled=choose.disabled=pending;
     open.setAttribute('aria-busy',String(pending));
     open.setAttribute('aria-expanded',String(!setup.hidden))
   }
   function stop(msg='',focus=false){
     const s=session;session=null;serial++;popup=null;pending=false;
     if(s){
       clearTimeout(s.timer);clearInterval(s.pulse);s.device?.close();s.frame.remove();
       s.release?.()
     }
     delete shell.dataset.room;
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
     function fail(){
       if(session===s)showSetup('ゲームを開けません。空き容量を確認して再度お試しください。')
     }
     function receive(m){
       if(session!==s)return;
       if(!valid()||blocked()||document.hidden){stop();return}
       if(m.kind==='error')return fail();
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
         shell.classList.add('tn-slot-active');status(temporary?'一時利用中です。ページを閉じると再追加が必要です。':'')
       }
       if(shell.dataset.room!==String(m.room)){
         // Switching views always returns to the compact camera. In particular
         // a previously expanded reel must not crop the drive or its GPS switch.
         if(m.room!==0&&shell.classList.contains('tn-slot-wide')){
           shell.classList.remove('tn-slot-wide');
           s.device.send({kind:'zoom',full:false})
         }
         shell.dataset.room=String(m.room);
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
   async function start(){
     if(!valid()||pending||session||blocked()||document.hidden)return;
     if(!setup.hidden)return stop('',true);
     stopCar();const token=++serial;pending=true;controls();status('ゲームを確認しています…');
     try{
       const blob=temporary||await data.storage(pack,'read');
       if(token!==serial)return;
       if(!blob)return showSetup();
       await data.verify(blob);
       if(token===serial)launch(blob)
     }catch{if(token===serial)showSetup('ゲームを確認できません。本人限定ページからもう一度追加してください。')}
   }
   async function add(blob,from){
     if(!valid()||blocked()||pending||session||setup.hidden)return;
     const token=++serial;
     pending=true;controls();
     const reply=kind=>{if(from&&from===popup)from.postMessage({tag,kind},source)};
     try{
       await data.verify(blob,p=>{if(token===serial)status('データを確認中　'+p+'%')});
       if(!valid()||blocked()||token!==serial)return;
       try{await data.storage(pack,'write',blob);temporary=null}
       catch{if(!valid()||token!==serial)return;temporary=blob}
       if(!valid()||token!==serial)return;
       volatileGame=temporary?{key,blob:temporary}:null;
       if(!temporary)try{w.localStorage.setItem(key+'/installed','044')}catch{}
       reply(temporary?'temporary':'saved');
       stop(temporary?'端末に保存できなかったため、この画面を開いている間だけ遊べます。':'追加しました。停車中に「スロット」をタップしてください。');
       if(!document.hidden&&!blocked())launch(blob)
     }catch(e){
       if(token===serial){
         pending=false;controls();reply('error');
         status(e.name==='Error'?e.message:'保存できません。端末の空き容量を確認してください。')
       }
     }
   }
   function onMessage(e){
     if(!popup||e.source!==popup||e.origin!==source||e.data?.tag!==tag||!valid()||setup.hidden)return;
     if(e.data.kind==='ready')popup.postMessage({tag,kind:'hello'},source);
     if(e.data.kind==='pack'&&e.data.blob instanceof Blob)add(e.data.blob,popup)
   }
   install.onclick=()=>{
     if(!valid()||blocked()||pending)return;
     popup=w.open(source+'/install.html','_blank');
     status(popup?'自動で追加できない場合は、本人限定ページで保存したファイルを選んでください。':'ポップアップがブロックされました。本人限定ページを別の画面で開いてください。');
     if(!popup){
       const link=el('a','','ファイルを取得');link.href=source+'/install.html';link.target='_blank';link.rel='noopener noreferrer';
       note.append(link)
     }
   };
   choose.onclick=()=>{if(valid()&&!blocked())input.click()};
   input.onchange=()=>{const f=input.files[0];input.value='';if(f)add(f)};
   cancel.onclick=()=>stop('',true);
   for(const [room,title] of [['car','車に戻る'],[0,'スロット'],[1,'着せ替え'],[4,'ドライブ']]){
     const b=el('button','',title);b.dataset.room=room;
     b.onclick=()=>{
       if(room==='car')return stop('',true);
       if(valid()&&!blocked())session?.device?.send({kind:'view',room})
     };nav.append(b)
   }
   const gate=new MutationObserver(records=>{
     // Rebuilding a parent can unload an iframe even if the shell was reattached.
     if(session&&records?.some(r=>[...r.removedNodes].some(n=>n===session.frame||n.contains?.(session.frame))))return stop();
     if(blocked()&&(session||!setup.hidden))stop();
     controls()
   });
   gate.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
   gate.observe(document.body,{attributes:true,attributeFilter:['class','hidden','open'],subtree:true,childList:true});
   function hidden(){if(document.hidden&&session)stop()}
   function escape(e){if(e.key==='Escape'&&(session||!setup.hidden))stop('',true)}
   w.addEventListener('message',onMessage);
   document.addEventListener('visibilitychange',hidden);document.addEventListener('keydown',escape);
   open.onclick=start;controls();
   return {stop,controls,offscreen(){if(session)stop()},destroy(){
     disposed=true;temporary=null;gate.disconnect();stop();w.removeEventListener('message',onMessage);
     document.removeEventListener('visibilitychange',hidden);document.removeEventListener('keydown',escape);
     open.remove();nav.remove();note.remove();setup.remove()
   }}
 }
 w.TNCarSlot={attach,offered,guard}
})(window);
