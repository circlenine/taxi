// Public announcements share the existing event feed. Never replay a stale
// performance, or send schedule text to a cloud speech service.
(function(w){
 'use strict';
 const minute=(e,now)=>Math.ceil((e.at-now)/60000);
 const identity=e=>JSON.stringify([e.venue,e.name,e.at,e.what]);
 function announcement(e,now){
   return {title:'館内放送です　'+e.time+' '+e.what,detail:e.venue+(e.name?'　'+e.name:''),left:'あと'+minute(e,now)+'分！'}
 }
 function station(){
   const played=new Map();
   let active=null,until=0,gap=0;
   return (events,now)=>{
     const rows=events.filter(e=>e.at>now&&e.at-now<=1800000);
     for(const [key,expiry] of played)if(expiry<=now)played.delete(key);
     if(active&&(now>=until||!rows.some(e=>identity(e)===identity(active)))){
       active=null;gap=now+9000
     }
     if(!active&&now>=gap){
       const item=rows.find(e=>!played.has(identity(e)));
       if(item){
         active=item;until=now+11500;
         const remaining=minute(item,now);
         const next=[15,5,1,0].find(n=>n<remaining);
         played.set(identity(item),item.at-next*60000)
       }
     }
     return active?announcement(active,now):null
   }
 }
 // A local bell and optional built-in Japanese voice. Silent until opted in.
 function sound(){
   let audio;
   function bell(notes=[659,523,587,392]){
     try{
       if(!audio)audio=new (w.AudioContext||w.webkitAudioContext)();
       if(audio.state==='suspended')audio.resume()?.catch(()=>{});
       notes.forEach((hz,i)=>{
         const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+i*.14;
         o.frequency.value=hz;
         g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.085,at+.025);
         g.gain.exponentialRampToValueAtTime(.0001,at+.51);
         o.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+.52)
       })
     }catch{}
   }
   function speak(line){
     try{
       if(w.speechSynthesis.speaking||w.speechSynthesis.pending)return;
       const v=w.speechSynthesis.getVoices().find(v=>v.localService&&/^ja\b/i.test(v.lang));
       if(!v)return;
       const msg=new w.SpeechSynthesisUtterance(line);
       msg.lang=v.lang;msg.voice=v;msg.volume=.75;
       w.speechSynthesis.speak(msg)
     }catch{}
   }
   return {bell,speak,close(){try{audio?.close()?.catch(()=>{})}catch{}audio=null}}
 }
 function refresh(now){
   // Only refresh when the existing app hasn't already fetched events recently.
   if(typeof loadEv==='function'&&typeof evFetchedAt==='number'&&now-evFetchedAt>300000)
     Promise.resolve(loadEv(true)).catch(()=>{})
 }
 w.TNTownRadio=Object.freeze({station,announcement,sound,refresh})
})(window);
