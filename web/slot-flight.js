// Also serialized into the game's sandbox. Keep all playback state per cabinet.
window.TNFlight61=function flight61(request){
 'use strict';
 let video=null,url='',asked=false,active=false,disposed=false;
 let nextPlay=0,nextSeek=0,retryAt=0;
 const gestures=['pointerup','touchend','keydown'];

 function attach(source){
   const v=document.createElement('video');
   if(typeof v.play!=='function')return;
   video=v;
   v.defaultMuted=v.muted=v.playsInline=true;
   v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
   v.setAttribute('muted','');v.setAttribute('aria-hidden','true');
   v.disablePictureInPicture=v.disableRemotePlayback=true;
   v.preload='auto';v.loop=v.autoplay=v.controls=false;
   // Keep the decoder in the viewport without covering the game or taking taps.
   v.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:.001;pointer-events:none;z-index:-1';
   document.body.append(v);
   document.addEventListener('visibilitychange',visibility);
   window.addEventListener('pagehide',stop);
   for(const name of gestures)document.addEventListener(name,wake,{passive:true,capture:true});
   v.src=source;
   v.load()
 }
 function supply(blob){
   if(disposed||video||url||!request)return;
   if(!(blob instanceof Blob)||!blob.size){asked=false;retryAt=performance.now()+20000;return}
   try{
     url=URL.createObjectURL(blob.type==='video/mp4'?blob:blob.slice(0,blob.size,'video/mp4'));
     attach(url)
   }catch{}
 }
 function warm(){
   if(disposed)return;
   if(video){
     // A new jackpot's prelude can cue the first frame ahead of time. Merely
     // stopping for a menu never changes the playback position.
     if(!active&&!video.seeking&&video.currentTime>11.5)try{video.currentTime=0}catch{}
     return
   }
   if(asked||performance.now()<retryAt)return;
   asked=true;
   try{
     if(request)request()?.catch?.(()=>{});
     else attach('film/nitro61.mp4')
   }catch{}
 }
 // Read-only preflight. The first play attempt still belongs to the cue.
 function ready(){
   return !!(video&&!disposed&&!video.error&&!video.seeking&&video.readyState>=2&&video.videoWidth&&video.videoHeight)
 }
 function play(now){
   if(!active||!video||document.hidden||video.error||!video.paused||video.ended||now<nextPlay)return;
   nextPlay=now+750;
   try{
     video.play()?.then(()=>{if(!active||document.hidden)stop()},()=>{})
   }catch{}
 }
 function wake(){
   if(active&&video?.paused){nextPlay=0;play(performance.now())}
 }
 function visibility(){if(document.hidden)stop()}
 function stop(){
   if(active&&!video)asked=false;
   active=false;nextPlay=nextSeek=0;
   if(video&&!video.paused)video.pause();
   if(video?.error){release();retryAt=performance.now()+20000}
 }
 function paint(ctx,width,height,seconds){
   if(disposed||document.hidden||!Number.isFinite(seconds)||seconds<0||seconds>=12){
     stop();return false
   }
   active=true;
   if(!video)warm();
   const v=video;
   if(!v||v.error||v.seeking)return false;
   const now=performance.now();
   if(v.paused&&!v.ended&&now<nextPlay)return false;
   try{
     // The game owns time. Ease out small startup delays and seek only after
     // a larger stall, a jump in the game clock or the next jackpot.
     if(v.readyState>=1){
       const lag=seconds-v.currentTime;
       if(Math.abs(lag)>.24&&now>=nextSeek){
         nextSeek=now+300;
         v.currentTime=Math.min(seconds,12-1/30)
       }
       const rate=lag>.10 ? 1.08 : lag<-.10 ? .92 : Math.abs(lag)<.04 ? 1 : v.playbackRate;
       if(rate!==v.playbackRate)try{v.playbackRate=rate}catch{}
     }
     play(now);
     if(!ready()||v.paused&&!v.ended||Math.abs(seconds-v.currentTime)>.24)return false;
     const w=v.videoWidth,h=v.videoHeight;
     if(!(width>0&&height>0))return false;
     const scale=Math.min(w/width,h/height),sw=width*scale,sh=height*scale;
     ctx.drawImage(v,(w-sw)/2,(h-sh)/2,sw,sh,0,0,width,height);
     return true
   }catch{return false}
 }
 function release(){
   asked=false;
   document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('pagehide',stop);
   for(const name of gestures)document.removeEventListener(name,wake,true);
   if(video){
     video.removeAttribute('src');
     try{video.load()}catch{}
     video.remove();video=null
   }
   if(url){URL.revokeObjectURL(url);url=''}
 }
 function destroy(){
   if(disposed)return;
   disposed=true;stop();
   if(video||url)release()
 }
 return {supply,warm,ready,paint,stop,destroy}
};
