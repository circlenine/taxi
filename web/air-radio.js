// Only the seven authenticated radio takes are used. No remote portraits,
// public fallback, cloud face processing or persistent frame storage.
(function(w){
'use strict';
const W=264,H=218,FPS=24;
// Edits in the original 264x218, 24 fps take. A frame can have a one-pixel
// registration correction. Apply appearance changes only after decoding.
// key, display, hold frame, lip centre, eye centre, closed→open, real blink
const takes=[
 ['d','ダイスケ',21,135,157,135,102,[18,21,22,23,25],[37,38,40,[41,-1],[43,-2],[44,-2]]],
 ['s','シュン',21,138,153,138,107,[28,26,25,23,21],[34,36,39,40,42,44]],
 ['k','カイト',22,144,157,143,101,[[18,2],21,22,23,24],[[42,1],[43,1],[44,1],[45,1],[46,1],[47,1]]],
 ['a','アナル',21,139,153,136,99,[[13,-1],15,16,17,21],[25,26,27,28,[30,-1],[32,-1]]],
 ['j','ジンキチ',24,135,142,134,89,[[12,1],[16,1],[18,1],[21,1],24],[37,38,39,40,41,42]],
 ['p','ポンコツ',21,146,151,142,89,[28,26,25,23,21],[29,30,32,33,35,36]],
 ['g','ジュンヤ',23,133,161,133,103,[28,26,25,24,23],[33,35,38,40,42,44]]
];
const members=Object.freeze(takes.map(([key,name],index)=>Object.freeze({key,name,index})));
const number=v=>Array.isArray(v)?v[0]:v;
function layer(width,height){
 const c=document.createElement('canvas');c.width=width;c.height=height;return c
}
function patch(frame,n,x,y,rx,ry){
 const pic=layer(rx*2,ry*2),ctx=pic.getContext('2d');
 const offset=Array.isArray(n)?n[1]:0;
 ctx.drawImage(frame,x-rx,y-ry+offset,rx*2,ry*2,0,0,rx*2,ry*2);
 ctx.translate(rx,ry);ctx.scale(rx,ry);
 const feather=ctx.createRadialGradient(0,0,.56,0,0,1);
 feather.addColorStop(0,'#000');feather.addColorStop(1,'rgba(0,0,0,0)');
 ctx.globalCompositeOperation='destination-in';ctx.fillStyle=feather;ctx.fillRect(-1,-1,2,2);
 return {pic,x:x-rx,y:y-ry}
}
// Decode once. The video is only a local decoder: never restart a player,
// depend on the loop boundary, or advance a take when the news changes.
async function prepare(id,url,signal,gesture){
 const [, ,anchor,mx,my,ex,ey,mouth,blink]=takes[id];
 const video=document.createElement('video');
 video.setAttribute('aria-hidden','true');video.tabIndex=-1;
 video.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
 video.playsInline=true;video.defaultMuted=true;video.muted=true;video.preload='auto';
 video.setAttribute('playsinline','');video.setAttribute('muted','');
 const base=layer(W,H),frame=layer(W,H),ctx=frame.getContext('2d',{willReadFrequently:true});
 const lips=[],eyes=[];
 function once(event,action){
   return new Promise((resolve,reject)=>{
     const fail=()=>finish(false), pass=()=>finish(true);
     function finish(ok){
       clearTimeout(timer);
       signal.removeEventListener('abort',fail);
       video.removeEventListener('error',fail);video.removeEventListener(event,pass);
       if(ok&&!signal.aborted)resolve();else reject(new Error('decode'))
     }
     const timer=setTimeout(fail,event==='loadeddata'?7500:2200);
     if(signal.aborted)return fail();
     signal.addEventListener('abort',fail,{once:true});
     video.addEventListener('error',fail,{once:true});
     video.addEventListener(event,pass,{once:true});
     try{action()}catch{fail()}
   })
 }
 try{
   document.body.append(video);
   await once('loadeddata',()=>{
     video.src=url;video.load();
     if(gesture)video.play()?.catch(()=>{})
   });
   video.pause();
   if(video.videoWidth!==W||video.videoHeight!==H||video.duration<2)throw Error('resolution');
   const order=[...new Set([anchor,...mouth.map(number),...blink.map(number)])].sort((a,b)=>a-b);
   for(const n of order){
     await once('seeked',()=>{video.currentTime=(n+.42)/FPS});
     if(signal.aborted)throw Error('cancel');
     ctx.drawImage(video,0,0,W,H);
     if(n===anchor){
       base.getContext('2d').drawImage(frame,0,0);
       const pix=ctx.getImageData(60,55,140,108).data;
       let lo=255,hi=0;
       for(let i=0;i<pix.length;i+=28){lo=Math.min(lo,pix[i]);hi=Math.max(hi,pix[i])}
       if(hi-lo<15)throw Error('no picture')
     }
     mouth.forEach((sample,i)=>{
       if(number(sample)===n)lips[i]=patch(frame,sample,mx,my,30,id===2?13:16)
     });
     blink.forEach((sample,i)=>{
       if(number(sample)===n)eyes[i]=patch(frame,sample,ex,ey,54,15)
     })
   }
   // Fail closed if the platform kept returning one frozen frame on seek.
   const pixels=lips.map(({pic})=>pic.getContext('2d').getImageData(19,7,22,12).data);
   if(!pixels.at(-1).some((v,i)=>Math.abs(v-pixels[0][i])>10))throw Error('frozen');
   return {base,lips,eyes}
 }finally{
   video.pause();video.removeAttribute('src');video.load();video.remove();frame.width=0
 }
}
function create(host,film,report,valid){
 let look,style='real';
 let deck=null,selected='',request=null,frame=0,hidden=true,dead=false,speaking=false;
 let previous=-1,eyelid=-1,lip=0,goal=0,blinkAt=0,next=0,breath=0,accent=0;
 const screen=layer(W,H),ctx=screen.getContext('2d',{alpha:false});
 screen.setAttribute('aria-hidden','true');
 function draw(n,b){
   if(!deck||n===previous&&b===eyelid)return;
   previous=n;eyelid=b;
   if(look){look(ctx,n,b,style);return}
   ctx.drawImage(deck.base,0,0);
   for(const area of [deck.lips[n],deck.eyes[b]])if(area)ctx.drawImage(area.pic,area.x,area.y)
 }
 function loop(t){
   frame=0;
   if(dead||hidden||!deck||!valid())return;
   if(t>=next){
     next=t+1000/FPS-3;
     if(t>=breath){
       if(!speaking)goal=0;
       else if(goal>1)goal=Math.random()<.66?0:1;
       else goal=Math.random()<.38?2:Math.random()<.38?3:4;
       breath=t+(speaking?67+Math.random()*85:90)
     }
     if(accent>t)goal=3;
     lip+=Math.sign(goal-lip);
     let b=Math.floor((t-blinkAt)/39);
     if(b>=deck.eyes.length){blinkAt=t+2700+Math.random()*3900;b=-1}
     draw(lip,b<0?-1:b)
   }
   frame=w.requestAnimationFrame(loop)
 }
 function kick(){
   if(!hidden&&deck&&!frame&&!dead)frame=w.requestAnimationFrame(loop)
 }
 function detach(){
   request?.abort();request=null;
   if(frame)w.cancelAnimationFrame(frame);
   frame=0;host.replaceChildren();deck=null;look=null;previous=-1;eyelid=-1;lip=goal=accent=breath=next=0
 }
 function load(gesture=false){
   if(!selected||dead||!valid()||request||deck)return;
   if(!film){report('unavailable');return}
   const key=selected+'-duty-call';
   const cut=gesture?film.retry(key):film.get(key);
   if(!cut){report('loading');return}
   const task=new AbortController();request=task;report('preparing');
   const person=members.find(x=>x.key===selected);
   prepare(person.index,cut.url,task.signal,gesture).then(result=>{
     if(task!==request||dead||!valid())return;
     deck=result;
     look=w.TNAirLook?.create(deck,person.index,takes[person.index].slice(3,7));
     draw(0,-1);host.replaceChildren(screen);request=null;
     blinkAt=performance.now()+1800+Math.random()*2200;
     report('ready');kick()
   }).catch(()=>{
     if(task!==request||dead)return;
     request=null;deck=null;look=null;report('failed')
   })
 }
 return {
   style(mode){
     if(!['real','ink','alt'].includes(mode)||style===mode)return;
     style=mode;previous=-1;if(deck)draw(lip,-1)
   },
   select(key){
     if(dead||!members.some(m=>m.key===key)||key===selected)return;
     detach();selected=key;load()
   },
   refresh(key,error){
     if(dead||key!==selected+'-duty-call'||!valid())return;
     if(error)report(film.denied?'denied':'failed');else load()
   },
   retry(){if(!dead&&!film?.denied&&!deck&&!request)load(true)},
   pause(on){
     hidden=!!on;
     if(hidden&&frame){w.cancelAnimationFrame(frame);frame=0}
     if(!hidden)kick()
   },
   speak(on){speaking=!!on;if(!on){goal=0;accent=0}breath=0},
   boundary(){if(speaking)accent=performance.now()+52},
   destroy(){dead=true;detach();film?.get(null);screen.width=0}
 }
}
w.TNAirRadio=Object.freeze({members,create});
})(window);
