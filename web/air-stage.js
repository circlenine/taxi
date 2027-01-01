// The only cast sources are these reviewed, silent movie cuts from the public
// slot reels. No portrait, generated avatar or poster if a movie can't play.
(function(w){
'use strict';
// Same order as air-desk's kit. The two cuts open on the same radio close-up.
// The longer one continues into the actor's action scene. No guest characters.
const reels=[
 ['ダイスケ', '4556', 'd-call-cd155fd3ba16.mp4', 'd-take-c81230aba92a.mp4'],
 ['シュン', '1364', 's-call-78692f8071a5.mp4', 's-take-983e33ba3261.mp4'],
 ['カイト', '7143', 'k-call-b661dece50b0.mp4', 'k-take-500a261c6d42.mp4'],
 ['アナル', '5689', 'a-call-a1082354a9c8.mp4', 'a-take-06505ecdf741.mp4'],
 ['ジンキチ', '773', 'j-call-f4912c7748ce.mp4', 'j-take-8aba8f71713d.mp4'],
 ['ポンコツ', '855', 'p-call-7e8098e09ac4.mp4', 'p-take-9bd92dfddede.mp4']
];
function movie(c){
 if(!Number.isInteger(c?.id))return null;
 const row=reels[c.id];
 if(!row||row[0]!==c.name||row[1]!==String(c.num))return null;
 return 'film/desk/'+row[c.urgent||c.kind==='road'||c.kind==='warn'?2:3]
}
function create(host,present){
 let scene=null,release=null;
 function clear(){
   release?.();release=null;
   present(false);
   host.replaceChildren()
 }
 function stop(){if(scene||release){scene=null;clear()}}
 function play(card){
   if(!card){stop();return}
   if(card===scene)return;
   stop();scene=card;
   const source=movie(card);
   if(!source){clear();return}
   function open(retried){
     const v=document.createElement('video');
     v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;
     v.controls=false;v.disablePictureInPicture=true;v.disableRemotePlayback=true;
     v.setAttribute('playsinline','');v.setAttribute('muted','');
     v.preload='auto';v.tabIndex=-1;
     let active=true,visible=false,timer,frame,last=-1,ever=false;
     const timed=typeof v.requestVideoFrameCallback==='function';
     function reveal(value){
       if(active&&value!==visible){visible=value;present(value)}
     }
     function fail(recover){
       if(!active)return;
       clear();
       if(recover&&!retried&&scene===card)open(true)
     }
     function watch(ms){
       clearTimeout(timer);
       timer=setTimeout(()=>fail(true),ms)
     }
     function check(time){
       if(!active||v.paused||v.seeking||v.readyState<2||!v.videoWidth||!Number.isFinite(time)||time===last)return;
       // A loaded first frame alone does not count as playback.
       const advanced=last>=0;
       last=time;watch(1100);
       if(advanced){ever=true;reveal(true)}
     }
     function next(_,meta){
       if(!active)return;
       check(meta.mediaTime);
       frame=v.requestVideoFrameCallback(next)
     }
     function hide(){
       if(!active)return;
       reveal(false);last=-1;
       if(ever)watch(2400)
     }
     release=()=>{
       active=false;clearTimeout(timer);
       if(frame!=null)v.cancelVideoFrameCallback?.(frame);
       v.onended=v.onwaiting=v.onpause=v.onerror=v.ontimeupdate=null;
       v.pause();v.removeAttribute('src');v.load()
     };
     v.onerror=()=>fail(v.error?.code===2);
     v.onended=v.onpause=v.onwaiting=hide;
     host.replaceChildren(v);
     watch(8500);
     try{
       v.src=source;
       if(timed)frame=v.requestVideoFrameCallback(next);
       else v.ontimeupdate=()=>check(v.currentTime);
       v.play()?.catch(e=>fail(e?.name==='AbortError'))
     }catch{fail(false)}
   }
   open(false)
 }
 return {play,stop}
}
w.TNAirStage=Object.freeze({create,movie});
})(window);
