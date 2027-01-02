// shared.js has already picked one of the original faces uniformly.
// Give the extra member one equal slot without changing the public login roster.
(function(){
 'use strict';
 const boot=document.getElementById('boot'),face=document.getElementById('bootFace');
 const name=document.getElementById('bootName'),say=document.getElementById('bootSay');
 if(!boot||!face||!name||!say||boot.hidden||document.hidden||
    typeof FACES==='undefined'||!FACES.length||Math.random()>=1/(FACES.length+1)||
    typeof db==='undefined'||!db?.auth?.onAuthStateChange||!db.from||
    !window.crypto?.subtle||!window.URL?.createObjectURL||!window.AbortController)return;
 const key='g-duty-laughter',sha='f6862fb049cc6f43d9a80f596984179ca7bfe1f0118bebd5e528bba3659549b1';
 const ctrl=new AbortController(),oldName=name.textContent,oldSay=say.textContent;
 let video,url,canvas,subscription,start,done=false;
 const live=()=>!done&&!document.hidden&&!boot.hidden&&boot.isConnected&&boot.contains(canvas||face);
 const watch=new MutationObserver(()=>{if(!live())stop()});
 const timeout=setTimeout(stop,5000);
 function release(){
   clearTimeout(timeout);
   if(video){
     video.onloadeddata=video.onerror=null;
     video.removeAttribute('src');video.load();video.remove();video=null
   }
   if(url){URL.revokeObjectURL(url);url=null}
 }
 function stop(){
   if(done)return;
   done=true;clearTimeout(start);watch.disconnect();ctrl.abort();release();
   document.removeEventListener('visibilitychange',check);
   window.removeEventListener('pagehide',stop);
   window.removeEventListener('storage',accountChange);
   if(canvas){
     canvas.replaceWith(face);canvas.width=0;
     name.textContent=oldName;say.textContent=oldSay;canvas=null
   }
   subscription?.unsubscribe()
 }
 function check(){if(!live())stop()}
 function accountChange(e){if(e.key===null||e.key==='tn.session.change.v1')stop()}
 function draw(){
   if(!live()||video.videoWidth!==896||video.videoHeight!==448)return stop();
   try{
     const layer=document.createElement('canvas');
     layer.width=896;layer.height=448;
     const ctx=layer.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(video,0,0);
     const color=ctx.getImageData(0,0,448,448),alpha=ctx.getImageData(448,0,448,448).data;
     for(let i=0;i<alpha.length;i+=4){
       const a=alpha[i];color.data[i+3]=a<=6?0:a>=249?255:a
     }
     layer.width=448;ctx.putImageData(color,0,0);
     layer.className='bkira';layer.setAttribute('aria-hidden','true');
     canvas=layer;face.replaceWith(canvas);
     name.textContent='ジュンヤ';say.textContent='ははははは！';
     release()
   }catch{stop()}
 }
 async function read(){
   if(!live())return stop();
   const {error,data}=await db.from('tn_air_clips').select('clip_key,sha,payload')
      .eq('clip_key',key).eq('sha',sha).abortSignal(ctrl.signal).maybeSingle();
   if(!live()||error||data?.clip_key!==key||data.sha!==sha||
      typeof data.payload!=='string'||data.payload.length>196608)return stop();
   const bytes=Uint8Array.from(atob(data.payload),c=>c.charCodeAt(0));
   const hash=await crypto.subtle.digest('SHA-256',bytes);
   if(!live()||Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==sha)return stop();
   url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
   video=document.createElement('video');
   video.muted=true;video.playsInline=true;video.preload='auto';video.tabIndex=-1;
   video.setAttribute('aria-hidden','true');
   video.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
   video.onerror=stop;video.onloadeddata=draw;
   boot.append(video);video.src=url;video.load()
 }
 watch.observe(boot,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pagehide',stop);
 window.addEventListener('storage',accountChange);
 // Never start a login or wait for this clip in requireLogin(). Start the
 // member-policy read outside the SDK's synchronous auth callback.
 try{
   subscription=db.auth.onAuthStateChange((event,session)=>{
     if(event==='INITIAL_SESSION'){
       if(!session?.user||session.user.is_anonymous||!live())return stop();
       if(start===undefined)start=setTimeout(()=>read().catch(stop),0)
     }else if(event==='SIGNED_OUT'||(start!==undefined&&(event==='SIGNED_IN'||event==='USER_UPDATED')))stop()
   }).data.subscription;
   if(done)subscription.unsubscribe()
 }catch{stop()}
})();
