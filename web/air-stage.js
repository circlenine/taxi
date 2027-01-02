// Game-only cast. Never use a portrait, a poster or another actor as a fallback.
(function(w){
'use strict';
const cast=[
 ['d','ダイスケ','4556'],['s','シュン','1364'],['k','カイト','7143'],
 ['a','アナル','5689'],['j','ジンキチ','773'],['p','ポンコツ','855'],['g','ジュンヤ','']
];
const outfits=['duty','casual'];
const manifest=w.TNAirManifest||{};
// Only roll out a new scene when it covers both outfits for the entire cast.
const tags=Object.keys(manifest).map(k=>/^d-duty-([a-z][a-z0-9]*)$/.exec(k)?.[1])
 .filter(tag=>tag&&cast.every(([key])=>outfits.every(suit=>
   /^[a-f0-9]{64}$/.test(manifest[key+'-'+suit+'-'+tag]))));
const radio=tags.filter(t=>t==='call'),normal=tags.filter(t=>t!=='call');
w.TNAirDesk?.setGuest?.(tags.length?cast[6][1]:null);
function programme(card){
 const actor=Number.isInteger(card?.id)&&cast[card.id];
 if(!actor||actor[1]!==card.name||actor[2]!==String(card.num))return null;
 const quiet=card.urgent||card.kind==='warn'||card.kind==='road'||!normal.length;
 const list=quiet?radio:normal;
 return list.length?{key:actor[0],list,quiet}:null
}
// Stable preview. Actual playback consumes a turn only after the video moves.
function movie(card){
 const p=programme(card);
 return p?p.key+'-duty-'+p.list[0]:null
}
function video(){
 const v=document.createElement('video');
 v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=false;
 v.controls=false;v.disablePictureInPicture=true;v.disableRemotePlayback=true;
 v.setAttribute('playsinline','');v.setAttribute('muted','');
 v.setAttribute('webkit-playsinline','');
 v.preload='auto';v.tabIndex=-1;
 return v
}
function reset(v){v.pause();v.removeAttribute('src');v.load()}
function create(host,present,film,enabled=()=>true){
 const bags=new Map();
 let scene=null,release=null,waiting=null,resume=null;
 function clear(){
   waiting=resume=null;
   release?.();release=null;
   host.replaceChildren();
   present(false)
 }
 function stop(){
   if(scene||release){scene=null;clear();film?.get(null)}
 }
 function play(card,sequence){
   if(!card){stop();return}
   if(card===scene)return;
   stop();scene=card;
   const p=programme(card);
   if(!p||!film){present(false,'','unavailable');return}
   // A private screening may cut between two performers. Limit every
   // shot to the same reviewed, complete cast and authenticated film gate.
   const shots=Array.isArray(sequence)?sequence.slice():null;
   if(shots&&(!shots.length||shots.some(source=>{
     const [key,suit,cue]=String(source).split('-');
     return !cast.some(row=>row[0]===key)||!outfits.includes(suit)||
       !tags.includes(cue)||source!==key+'-'+suit+'-'+cue
   }))){present(false,'','unavailable');return}
   let position=0;
   const id=p.key+(p.quiet?'-radio':'-main');
   if(!bags.has(id))bags.set(id,{remaining:[],last:''});
   const bag=bags.get(id);
   function pick(ahead=0){
     if(shots)return shots[(position+ahead)%shots.length];
     const a=bag.remaining;
     if(!a.length){
       const order=[...p.list];
       for(let i=order.length-1;i>0;i--){
         const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]
       }
       if(order[0]===bag.last&&order.length>1)order.push(order.shift());
       // Alternate outfits on every cut and exhaust both sets before a repeat.
       const offset=order.length>2?2:1;
       const start=bag.first??Math.floor(Math.random()*2);
       bag.first=1-start;
       for(let i=0;i<order.length;i++){
         a.push(p.key+'-'+outfits[start]+'-'+order[i],p.key+'-'+outfits[1-start]+'-'+order[(i+offset)%order.length])
       }
     }
     return a[0]
   }
   function open(source,retried=false,prepared=null){
     if(!enabled()||scene!==card){
       if(prepared)reset(prepared);
       if(scene===card)stop();
       return
     }
     const [,outfit,tag]=source.split('-');
     function prompt(reason){
       resume=()=>{
         if(!enabled()||scene!==card)return;
         resume=null;
         if(reason==='failed')film.retry?.(source);
         open(source)
       };
       present(false,tag,reason,outfit)
     }
     const cut=film.get(source);
     if(!cut){
       if(prepared)reset(prepared);
       waiting={source,done(error){
         waiting=null;
         if(film.denied)present(false,tag,'denied',outfit);
         else if(error)prompt('failed');
         else open(source,retried)
       }};
       present(false,tag,'loading',outfit);
       return
     }
     if(prepared&&prepared.src!==cut.url){reset(prepared);prepared=null}
     const v=prepared||video();
     v.setAttribute('data-cue',tag);v.setAttribute('data-outfit',outfit);
     let active=true,visible=false,timer,frame,last=-1,ever=false,warm=null,warming=false;
     const shot=position;
     const timed=typeof v.requestVideoFrameCallback==='function';
     function reveal(value){
       if(active&&value!==visible){visible=value;present(value,tag,value?'':'loading',outfit,shot)}
     }
     function fail(recover,reason='retry'){
       if(!active)return;
       clear();
       if(scene!==card)return;
       if(!enabled()){stop();return}
       if(reason==='unsupported'){present(false,tag,reason,outfit);return}
       if(recover&&!retried)open(source,true);
       else prompt(reason)
     }
     function watch(ms){
       clearTimeout(timer);
       timer=setTimeout(()=>fail(true),ms)
     }
     function check(time){
       if(!active||v.paused||v.seeking||v.readyState<2||!v.videoWidth||!Number.isFinite(time)||time===last)return;
       if(!enabled()){stop();return}
       const advanced=last>=0&&time>last;
       last=time;watch(1200);
       // A loaded first frame alone does not count as playback.
       if(!advanced)return;
       if(!ever&&!shots&&bag.remaining[0]===source){bag.remaining.shift();bag.last=tag}
       ever=true;reveal(true);
       // One additional cut can buffer while this one plays. A switch or
       // stop discards it without advancing the bag or starting two videos.
       if(!warming&&v.duration-time<1.2){
         warming=true;
         film.prefetch?.(pick(1))?.then(c=>{
           if(!active||!enabled()||!c?.url)return;
           warm=video();warm.src=c.url
         }).catch(()=>{})
       }
     }
     // Some WebKit builds expose frame callbacks without delivering them
     // consistently. Use one clock for both paths, and require real progress.
     function progress(){check(v.currentTime)}
     function next(){
       if(!active)return;
       progress();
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
       v.onended=v.onwaiting=v.onpause=v.onerror=v.ontimeupdate=v.onplaying=null;
       reset(v);if(warm)reset(warm)
     };
     v.onerror=()=>fail(v.error?.code===2,v.error?.code===4?'unsupported':'retry');
     v.onpause=v.onwaiting=hide;
     v.onended=()=>{
       if(!active||scene!==card)return;
       if(!ever){fail(false);return}
       const ready=warm&&!warm.error?warm:null;
       if(ready)warm=null;
       if(shots)position++;
       clear();open(pick(),false,ready)
     };
     host.replaceChildren(v);
     present(false,tag,'loading',outfit);
     watch(8500);
     try{
       if(!prepared)v.src=cut.url;
       v.onplaying=v.ontimeupdate=progress;
       if(timed)try{frame=v.requestVideoFrameCallback(next)}catch{}
       v.play()?.catch(e=>fail(e?.name==='AbortError',e?.name==='NotAllowedError'?'tap':
         e?.name==='NotSupportedError'?'unsupported':'retry'))
     }catch{fail(false)}
   }
   open(pick())
 }
 return {play,stop,
   refresh(key,error){
     if(waiting?.source!==key)return;
     if(enabled())waiting.done(error);else stop()
   },
   retry(){resume?.()}}
}
w.TNAirStage=Object.freeze({create,movie,
 members:Object.freeze(cast.map(([key,name,num],id)=>Object.freeze({key,name,num,id}))),
 cues:Object.freeze(tags.slice())});
})(window);
