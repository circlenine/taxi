// Before the bulletin: 3b5a88ab00fbe814a8dcc30fe6000e98ac626dac.
// Remove only the three air-* includes to undo the switch globally.
// The original TNFreeDrive entry and all saves are kept intact.
(function(w){
'use strict';
const game=w.TNFreeDrive,desk=w.TNAirDesk;
if(!game||!desk)return;
function bulletin(host,settings,toGarden){
 const root=document.createElement('section');
 root.className='air';root.setAttribute('aria-label','大阪タクシー通信');
 root.innerHTML=`
   <div class="air-photo" aria-hidden="true"><div class="air-pose"></div>
     <video muted playsinline preload="none" disablepictureinpicture></video>
     <canvas width="384" height="396" hidden></canvas>
   </div>
   <div class="air-name"><span></span><small></small></div>
   <div class="air-panel">
     <div class="air-channel"><i aria-hidden="true"></i><span></span></div>
     <strong></strong><small></small><p></p>
   </div>
   <button type="button" class="air-more" aria-label="通知の詳細と表示切替">•••</button>
   <button type="button" class="air-next" aria-label="次の通知"></button>
   <div class="air-time"></div>
   <dialog aria-label="通知の詳細"><div><b></b><h3></h3><span></span><p></p>
     <a rel="noopener noreferrer" target="_blank" hidden>出典を開く ↗</a>
     <button type="button" class="air-stop"></button>
     <button type="button" class="air-old">前の箱庭に戻す</button>
     <button type="button" class="air-close">閉じる</button></div></dialog>
   <div class="air-lock" hidden>移動中は演出を休止します</div>`;
 host.replaceChildren(root);
 host.classList.add('tn-air');
 const $=s=>root.querySelector(s),video=$('video'),pose=$('.air-pose'),canvas=$('canvas'),dialog=$('dialog');
 const drive=w.TNDriveLog?.open(),next=desk.director(),motion=w.matchMedia('(prefers-reduced-motion: reduce)');
 const moving=()=>!!drive?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
 let dead=false,away=false,paused=false,held=false,card,film,epoch=0,frame,evDue=0;
 const current=()=>!dead&&settings.current();
 const awake=()=>current()&&!document.hidden&&!away&&!paused&&!moving()&&!dialog.open&&
   !document.querySelector('dialog[open],.modal:not([hidden])');
 const animate=()=>awake()&&!held&&!motion.matches&&!navigator.connection?.saveData;
 function stop(){
   epoch++;clearTimeout(frame);video.pause();video.onplaying=video.onended=null;
   video.style.visibility='hidden';canvas.hidden=true
 }
 // Only decoded, verified, account-local frames. No import, no export.
 async function local(scene,ticket){
   const id='dskajp'[scene.id];
   const action=scene.kind==='gag'||scene.kind==='bio';
   const take=action?'action':'portrait';
   const marks=film.register72[id][take];
   const clip=film.plates[(action?'attack72-':'identity72-')+id];
   const url=URL.createObjectURL(clip),img=new Image();
   try{
     img.src=url;await img.decode();
     if(epoch!==ticket||!awake())return;
     const ctx=canvas.getContext('2d'),unit=action?1:1.6;
     const draw=n=>{
       if(epoch!==ticket||!awake())return;
       const [cx,cy]=marks[n][0];
       const height=225,width=height*canvas.width/canvas.height;
       const x=Math.max(0,Math.min(400-width,cx-width/2));
       ctx.drawImage(img,(n%4*400+x)*unit,Math.floor(n/4)*height*unit,width*unit,height*unit,0,0,canvas.width,canvas.height);
       canvas.hidden=false;
       if(!animate())return;
       if(action&&n<7)frame=setTimeout(()=>draw(n+1),165);
       else if(!action&&n===0)frame=setTimeout(()=>draw(1),2250);
       else frame=setTimeout(()=>{if(epoch===ticket)canvas.hidden=true},action?950:2500)
     };
     draw(0)
   }finally{URL.revokeObjectURL(url)}
 }
 function picture(c){
   stop();
   const ticket=epoch,slot=c.id+6*(c.pose%2);
   pose.style.backgroundImage='url("img/air-'+(c.pose<2?'night':'day')+'.webp")';
   pose.style.backgroundPosition=(slot%4*100/3)+'% '+Math.floor(slot/4)*50+'%';
   const showLocal=()=>{if(film&&ticket===epoch&&awake())local(c,ticket).catch(()=>{})};
   if(!animate()||c.urgent||film&&c.kind!=='gag'||c.pose>=2){showLocal();return}
   video.style.left=(-c.id%3*100)+'%';video.style.top=(-(c.id<3?0:150)-21)+'%';
   video.onplaying=()=>{if(epoch===ticket&&animate())video.style.visibility='visible'};
   video.onended=()=>{if(epoch===ticket){video.style.visibility='hidden';showLocal()}};
   if(!video.getAttribute('src'))video.src='img/air-intro.mp4';
   video.muted=true;video.currentTime=0;
   video.play()?.catch(()=>{if(epoch===ticket)showLocal()})
 }
 function show(c){
   const same=card?.kind==='event'&&c.kind==='event'&&card.at===c.at&&card.id===c.id;
   card=c;
   $('.air-name span').textContent=c.name;$('.air-name small').textContent=c.num;
   $('.air-channel span').textContent=c.label;
   $('.air-panel strong').textContent=c.title;
   $('.air-panel small').textContent=c.meta;
   $('.air-panel p').textContent='「'+c.line+'」';
   root.dataset.kind=c.kind;root.toggleAttribute('data-urgent',!!c.urgent);
   if(!same){
     picture(c);
     $('.air-time').getAnimations?.().forEach(a=>a.cancel());
     if(animate())$('.air-time').animate?.([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:c.urgent?13000:10500,fill:'forwards'})
   }
 }
 function tick(manual=false){
   if(dead)return;
   const lock=moving();
   if($('.air-lock').hidden===lock)$('.air-lock').hidden=!lock;
   if(lock&&dialog.open)dialog.close();
   if(!awake()){stop();return}
   const now=Date.now();
   if(now>=evDue){
     evDue=now+300000;
     try{w.TNTownRadio?.refresh(now)}catch{}
     desk.refresh(now).catch(()=>{})
   }
   const c=next(now,manual,held);
   if(c)show(c)
 }
 $('.air-next').onclick=()=>tick(true);
 $('.air-close').onclick=()=>dialog.close();
 $('.air-old').onclick=()=>{if(current()&&!moving()){dialog.close();toGarden()}};
 $('.air-stop').onclick=()=>{
   held=!held;root.toggleAttribute("data-hold",held);dialog.close();
   if(held)stop();else tick(true)
 };
 $('.air-more').onclick=()=>{
   if(!awake()||!card)return;
   $('dialog b').textContent=card.label;
   $('dialog h3').textContent=card.title||card.name;
   $('dialog span').textContent=card.meta;
   $('dialog p').textContent=card.detail&&card.detail!==card.meta?card.detail:card.name+'「'+card.line+'」';
   const link=$('dialog a');
   link.hidden=true;link.removeAttribute('href');
   if(card.url&&/^https:\/\//.test(card.url)){link.href=card.url;link.hidden=false}
   $('.air-stop').textContent=held?'自動送りを再開':'自動送りを止める';
   dialog.showModal();stop()
 };
 dialog.onclose=()=>{if(current())tick()};
 const visibility=()=>tick(),observer=new MutationObserver(visibility);
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const unsub=drive?.subscribe(visibility);
 const io=w.IntersectionObserver&&new IntersectionObserver(entries=>{
   away=!entries.at(-1).isIntersecting;tick()
 });
 io?.observe(host);
 document.addEventListener('visibilitychange',visibility);
 w.addEventListener('pageshow',visibility);
 const timer=setInterval(visibility,1000);
 tick();
 if(settings.key&&w.TNSlotData?.localCast){
   Promise.resolve(w.TNSlotData.localCast(settings.key)).then(data=>{
     if(current()&&w.TNCarSlot?.completeCast?.(data?.cast)){
       film=data.cast.movie66;
       if(card&&awake())picture(card)
     }
   }).catch(()=>{})
 }
 return {update:visibility,setPaused(v){paused=!!v;tick()},destroy(){
   dead=true;stop();film=null;
   clearInterval(timer);unsub?.();drive?.disconnect();observer.disconnect();io?.disconnect();
   document.removeEventListener('visibilitychange',visibility);
   w.removeEventListener('pageshow',visibility);
   if(dialog.open)dialog.close();
   video.removeAttribute('src');video.load();root.remove();host.classList.remove('tn-air')
 }}
}
function mount(host,settings){
 if(!settings?.key||!settings.current||document.documentElement.dataset.town!=='main')return game.mount(host,settings);
 const preference=settings.key+'/dashboard-v1';
 let old=false,active,restore,dead=false;
 try{old=localStorage.getItem(preference)==='garden'}catch{}
 function clear(){active?.destroy();restore?.remove();active=restore=null}
 function switchTo(garden){
   if(dead||!settings.current())return;
   clear();
   if(garden){
     active=game.mount(host,settings);
     restore=document.createElement('button');restore.type='button';restore.className='air-restore';
     restore.textContent='通知画面に戻す';restore.onclick=()=>switchTo(false);
     host.after(restore)
   }else active=bulletin(host,settings,()=>switchTo(true));
   if(old!==garden){old=garden;try{localStorage.setItem(preference,garden?'garden':'air')}catch{}}
 }
 switchTo(old);
 return {update(){active?.update?.()},setPaused(v){active?.setPaused?.(v)},destroy(){dead=true;clear()}}
}
w.TNFreeDrive={...game,mount};
})(window);
