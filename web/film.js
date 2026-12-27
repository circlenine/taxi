// A single clock for the picture, dialogue and reel stops. The public opener
// has its own fictional cels, separate from the user's locally paired cast.
((w)=>{
'use strict';
const cast='kdsjpa',names=['カイト','ダイスケ','シュン','ジンキチ','ポンコツ','アナル'];
const order=[4,0,2,5,3,1,5,2,3,1,0,4];
const cuts=['91','61','k0','60','91','x0','k0','61','x1','60','91','60'];
const parts=['60','61','62','x0','x1','x2'];
function mount(root){
 const screen=root.querySelector('.np-film'),c=screen.getContext('2d');
 if(!c)return;
 const cache=new Map();
 let alive=true,playing=false,t=0,b=0,prev=-1,video,selected,at=0,phase='',seen=false,closeup=false;
 const still=w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const bitmap=key=>{
   if(!cache.has(key)){
     const im=new Image();cache.set(key,im);
     im.onload=()=>{if(alive){if(key==='crew')art.TNReels.legend(root);paint()}};
     im.src='film/'+key+'.webp'
   }
   const im=cache.get(key);
   return im.naturalWidth>0&&im.naturalHeight>0?im:null
 };
 function face(ctx,im,n,x,y,size){
   const s=im.naturalWidth/3;
   ctx.drawImage(im,n%3*s,Math.floor(n/3)*s,s,s,x,y,size,size)
 }
 const art={TNReelFoil:w.TNReelFoil,onReelArtReady(){if(alive)art.TNReels.legend(root)},Cast39:{
   available:()=>!root.classList.contains('np-pending')&&!!bitmap('crew'),warm:()=>{if(!root.classList.contains('np-pending'))bitmap('crew')},
   draw(ctx,id,x,y){face(ctx,bitmap('crew'),cast.indexOf(id),x-52,y-46,103)}
 }};
 w.TNReelArt(art);art.TNReels.legend(root);
 function portrait(n){
   if(root.classList.contains('np-pending'))return;
   const im=bitmap('cast');if(!im)return;
   c.save();
   const x=545,edge=art.TNReels.marks[n].hi;
   c.beginPath();c.moveTo(x+94,0);c.lineTo(960,0);c.lineTo(960,320);c.lineTo(x,320);c.closePath();
   c.clip();face(c,im,n,x-1,-22,420);
   const shade=c.createLinearGradient(x,0,x+245,0);
   shade.addColorStop(0,'#090414db');shade.addColorStop(1,'#09041400');c.fillStyle=shade;c.fillRect(x,0,246,320);
   c.beginPath();c.moveTo(x+94,0);c.lineTo(x,320);c.strokeStyle=edge;c.lineWidth=6;c.shadowBlur=14;c.shadowColor=edge;c.stroke();
   c.restore()
 }
 function syncMovie(){
   if(!video)return;
   if(!playing||phase!=='bonus'||b>=10.8){if(!video.paused)video.pause();return}
   if(video.paused&&!video.ended&&!seen){seen=true;video.play()?.catch(()=>{})}
 }
 function vault(){
   if(!video&&!still){
     video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';
     video.src='film/ride.mp4';syncMovie()
   }
   if(video&&video.readyState>=2&&video.currentTime>.02&&Math.abs(b-video.currentTime)<.45){
     c.drawImage(video,0,video.videoHeight/6,video.videoWidth,video.videoHeight*2/3,0,0,960,320);return true
   }
   const im=bitmap('vault');if(!im)return false;
   const n=Math.min(107,Math.floor(b*10)),sw=im.naturalWidth/9,sh=im.naturalHeight/12;
   c.drawImage(im,n%9*sw,Math.floor(n/9)*sh+sh/6,sw,sh*2/3,0,0,960,320);
   return true
 }
 function take(id,s){
   const im=bitmap(id);if(!im)return;
   const f=Math.floor(s*5)%14,n=f>7?14-f:f,sw=im.naturalWidth/4,sh=im.naturalHeight/2;
   const height=sw/3;
   c.drawImage(im,n%4*sw,Math.floor(n/4)*sh+(sh-height)/2,sw,height,0,0,960,320)
 }
 function paint(){
   if(!alive||prev<0)return;
   const award=phase==='bonus'||phase==='finale';
   const cut=award?Math.max(0,Math.floor((b-10.8)/3.6))%12:0;
   const faceIndex=award?(cut%2&&phase==='bonus'?order[(cut-1)/2]:-1):selected;
   if(closeup!==(faceIndex>=0)){
     closeup=faceIndex>=0;
     screen.classList.toggle('np-portrait',closeup)
   }
   c.clearRect(0,0,960,320);
   const time=still?0:t;
   if(award){
     if(b<10.8&&phase==='bonus'&&vault())return;
     take(cut===10?'vk0':parts[cut%6],time);
     w.TNFilmFX.draw(c,960,320,time,at,phase,b);
     if(faceIndex>=0)portrait(faceIndex);
     return
   }
   if(at>=24){
     take(at===25&&time>1.6?'62':cuts[at-24],time);
     if(phase==='reach'||phase==='hot')w.TNFilmFX.draw(c,960,320,time,3,phase,0);
   }else {
     if(at===3||at===5)take('D0',time);
     if(at===12)take('k0',time);
     w.TNFilmFX.draw(c,960,320,time,at,phase,0)
   }
   if(selected>=0)portrait(selected);
 }
 return {
   refresh(){art.TNReels.legend(root);paint()},
   frame(chapter,who,status,dt,remaining){
     if(chapter!==prev){t=0;prev=at=chapter}
     selected=names.indexOf(who);
     if(phase!==status&&status==='bonus'){
       b=remaining===30?0:1.6+(30-remaining)*1.84;seen=false;
       if(video)video.currentTime=0
     }
     phase=status;t+=dt;if(phase==='bonus')b+=dt;
     syncMovie();paint()
   },
   run(value){playing=value;if(!value)seen=false;syncMovie()},
   destroy(){
     alive=false;playing=false;syncMovie();
     if(video){video.removeAttribute('src');video.load()}
     for(const im of cache.values())im.onload=null;
     cache.clear()
   }
 }
}
w.TNFilm=Object.freeze({mount});
})(window);
