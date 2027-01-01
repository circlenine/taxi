// Game-only cast. Never use a portrait, a poster or another actor as a fallback.
(function(w){
'use strict';
// Actor code, display name, optional vehicle number, reviewed local chapters.
const reels=[["d","ダイスケ","4556",["call","fight","odd","pose","play"]],["s","シュン","1364",["call","fight","odd","pose","play"]],["k","カイト","7143",["call","fight","odd","pose","play"]],["a","アナル","5689",["call","fight","odd","pose","play"]],["j","ジンキチ","773",["call","fight","odd","pose","play"]],["p","ポンコツ","855",["call","fight","odd","pose","play"]],["g","ジュンヤ","",["call","fight","odd","pose","play"]]];
const cast=reels.map(([key,name,num,films])=>{
 const radio=[],normal=[];
 for(const tag of films){
   if(!['call','fight','odd','pose','play'].includes(tag))continue;
   const list=tag==='call'?radio:normal;
   list.push(key+'-'+tag)
 }
 return {name,num,radio,normal}
});
const guest=cast[6];
w.TNAirDesk?.setGuest?.(guest&&(guest.normal.length||guest.radio.length)?guest.name:null);
function choices(card){
 const actor=Number.isInteger(card?.id)&&cast[card.id];
 if(!actor||actor.name!==card.name||actor.num!==String(card.num))return [];
 return card.urgent||card.kind==='warn'||card.kind==='road'?actor.radio:actor.normal
}
// A stable lookup for checks and previews. Only actual playback advances the bag.
function movie(card){return choices(card)[0]||null}
function video(){
 const v=document.createElement('video');
 v.muted=true;v.defaultMuted=true;v.playsInline=true;
 v.controls=false;v.disablePictureInPicture=true;v.disableRemotePlayback=true;
 v.setAttribute('playsinline','');v.setAttribute('muted','');
 v.preload='auto';v.tabIndex=-1;
 return v
}
function reset(v){v.pause();v.removeAttribute('src');v.load()}
function create(host,present,film){
 const bags=cast.map(()=>({remaining:[],last:null}));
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
   const list=choices(card).filter(source=>film?.get(source));
   if(!list.length){clear();return}
   const bag=bags[card.id];
   function pick(consume){
     // The radio cut loops on its own and never consumes a normal scene.
     if(list.length===1)return list[0];
     const a=bag.remaining;
     if(!a.length){
       a.push(...list);
       for(let i=a.length-1;i>0;i--){
         const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
       }
       if(a.at(-1)===bag.last)a.unshift(a.pop())
     }
     if(!consume)return a.at(-1);
     bag.last=a.pop();return bag.last
   }
   function open(source,retried,prepared){
     const cut=film.get(source);
     if(!cut){clear();return}
     const v=prepared||video();
     const tag=source.split('-')[1];
     v.loop=false;
     let active=true,visible=false,timer,frame,last=-1,ever=false,warm=null,detach;
     const timed=typeof v.requestVideoFrameCallback==='function';
     function reveal(value){
       if(active&&value!==visible){visible=value;present(value,tag)}
     }
     function fail(recover){
       if(!active)return;
       clear();
       if(recover&&!retried&&scene===card)open(source,true)
     }
     function watch(ms){
       clearTimeout(timer);
       timer=setTimeout(()=>fail(true),ms)
     }
     function check(time){
       if(!active||v.paused||v.seeking||v.readyState<2||!v.videoWidth||!Number.isFinite(time)||time===last)return;
       if(time<cut.from-.01)return;
       if(time>=cut.until-(timed ? .05 : .27)){
         if(ever)v.onended();else fail(false);
         return
       }
       const advanced=last>=0;
       last=time;watch(1100);
       // A loaded first frame alone does not count as playback.
       if(!advanced)return;
       ever=true;reveal(true);
       // Buffer only the next cut, off screen. A stop or card change releases
       // it without consuming it. Never autoplay two actors at the same time.
       if(!warm&&cut.until-time<.8){
         const preparedCut=film.get(pick(false));
         if(preparedCut){warm=video();warm.src=preparedCut.url;warm.currentTime=preparedCut.from}
       }
     }
     function next(_,meta){
       if(!active)return;
       check(meta.mediaTime);
       if(active)frame=v.requestVideoFrameCallback(next)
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
       detach?.();reset(v);if(warm)reset(warm)
     };
     v.onerror=()=>fail(v.error?.code===2);
     v.onpause=v.onwaiting=hide;
     v.onended=()=>{
       if(!active||scene!==card)return;
       if(!ever){fail(false);return}
       const ready=warm&&!warm.error?warm:null;
       if(ready)warm=null;
       clear();open(pick(true),false,ready)
     };
     host.replaceChildren(v);
     watch(8500);
     try{
       detach=cut.frame(v,host);
       if(!prepared){v.src=cut.url;v.currentTime=cut.from}
       if(timed)frame=v.requestVideoFrameCallback(next);
       else v.ontimeupdate=()=>check(v.currentTime);
       v.play()?.catch(e=>fail(e?.name==='AbortError'))
     }catch{fail(false)}
   }
   open(pick(true),false)
 }
 return {play,stop}
}
w.TNAirStage=Object.freeze({create,movie});
})(window);
