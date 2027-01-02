// Only illustrated, member-only radio clips. Sample the independently drawn
// mouth and eyelid cels once, then play them to the live speech cadence.
(function(w){
'use strict';
const W=448,H=448,FPS=30;
const members=Object.freeze([
 ['d','ダイスケ'],['s','シュン'],['k','カイト'],['a','アナル'],
 ['j','ジンキチ'],['p','ポンコツ'],['g','ジュンヤ']
].map(([key,name],index)=>Object.freeze({key,name,index})));
function layer(){
 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;return canvas
}
// An ordinary iPhone-compatible H.264 frame carries the colour and greyscale
// matte side by side. Read each pair together, only while loading the clip.
function unpack(reader,video){
 reader.drawImage(video,0,0,2*W,H);
 const colour=reader.getImageData(0,0,W,H),matte=reader.getImageData(W,0,W,H).data;
 for(let i=0;i<matte.length;i+=4){
   const a=matte[i];
   colour.data[i+3]=a<=6?0:a>=249?255:a
 }
 return colour
}
// The gap between the blink and mouth varies with each drawing. Use the
// changed rows of the two extreme poses, ignoring compression noise.
function motionRow(base,pose,fraction){
 const rows=new Uint16Array(H);
 let count=0;
 for(let y=0;y<H;y++){
   for(let i=y*W*4,end=i+W*4;i<end;i+=4){
     if(base[i+3]<240||pose[i+3]<240)continue;
     if(Math.abs(pose[i]-base[i])+Math.abs(pose[i+1]-base[i+1])+Math.abs(pose[i+2]-base[i+2])>90){
       rows[y]++;count++
     }
   }
 }
 if(count<20)throw Error('frozen');
 const target=count*fraction;
 let n=0;
 for(let y=0;y<H;y++){n+=rows[y];if(n>=target)return y}
}
async function prepare(url,signal,gesture){
 const video=document.createElement('video');
 video.setAttribute('aria-hidden','true');video.tabIndex=-1;
 video.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
 video.playsInline=true;video.defaultMuted=true;video.muted=true;video.preload='auto';
 video.setAttribute('playsinline','');video.setAttribute('muted','');
 const cels=[];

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
   if(video.videoWidth!==2*W||video.videoHeight!==H||video.duration<2)throw Error('resolution');
   const buffer=layer();buffer.width=2*W;
   const reader=buffer.getContext('2d',{willReadFrequently:true});
   let base,mouth,lid;
   // Every cel lasts two 24 fps frames. Seek inside, away from boundaries.
   for(const n of [0,1,2,3,4,9,10,11]){
     await once('seeked',()=>{video.currentTime=(n+.42)/12});
     if(signal.aborted)throw Error('cancel');
     const frame=layer(),image=unpack(reader,video);
     if(n===0)base=image.data;
     if(n===4)mouth=motionRow(base,image.data,.025);
     if(n===11)lid=motionRow(base,image.data,.975);
     frame.getContext('2d').putImageData(image,0,0);
     cels.push(frame)
   }
   buffer.width=0;
   if(!(lid<mouth))throw Error('overlap');
   return {split:Math.round((lid+mouth)/2),lips:cels.slice(0,5),eyes:[5,6,7,7,6,5].map(k=>cels[k])}
 }finally{
   video.pause();video.removeAttribute('src');video.load();video.remove()
 }
}
function create(host,film,report,valid){
 let style='male';
 const clip=()=>selected+'-duty-'+(style==='female'?'cabwoman':'cabman');
 let deck=null,selected='',request=null,frame=0,hidden=true,dead=false,speaking=false;
 let previous=-1,eyelid=-1,lip=0,goal=0,blinkAt=0,next=0,breath=0,accent=0;
 const screen=layer(),ctx=screen.getContext('2d');
 screen.setAttribute('aria-hidden','true');
 function draw(n,b){
   if(!deck||n===previous&&b===eyelid)return;
   previous=n;eyelid=b;
   ctx.clearRect(0,0,W,H);
   const {split,lips,eyes}=deck;
   ctx.drawImage(eyes[b]||lips[0],0,0,W,split,0,0,W,split);
   ctx.drawImage(lips[n],0,split,W,H-split,0,split,W,H-split)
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
   frame=0;host.replaceChildren();deck=null;previous=-1;eyelid=-1;lip=goal=accent=breath=next=0
 }
 function load(gesture=false){
   if(!selected||dead||!valid()||request||deck)return;
   if(!film){report('unavailable');return}
   const key=clip();
   const cut=gesture?film.retry(key):film.get(key);
   if(!cut){report('loading');return}
   const task=new AbortController();request=task;report('preparing');
   prepare(cut.url,task.signal,gesture).then(result=>{
     if(task!==request||dead||!valid())return;
     deck=result;
     draw(0,-1);host.replaceChildren(screen);request=null;
     blinkAt=performance.now()+1800+Math.random()*2200;
     report('ready');kick()
   }).catch(()=>{
     if(task!==request||dead)return;
     request=null;deck=null;report('failed')
   })
 }
 return {
   style(mode){
     if(dead||!['male','female'].includes(mode)||style===mode)return;
     detach();style=mode;load()
   },
   select(key){
     if(dead||!members.some(m=>m.key===key)||key===selected)return;
     detach();selected=key;load()
   },
   refresh(key,error){
     if(dead||key!==clip()||!valid())return;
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
