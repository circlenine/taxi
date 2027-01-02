// Only fixed, pre-recorded guidance is requested. No driver data in URLs or audio.
// Unlock on an explicit tap, so Safari can still play the short announcements if
// its Japanese speech service is unavailable. Never mix a recording with TTS.
(function(w){
  'use strict';
  const kinds=['road','sumiyoshi','event','count','hot','status','on'];
  function create(){
    let engine,slot,serial=0,dead=false;
    const files=new Map();
    function unlock(){
      if(dead)return;
      try{
        const AC=w.AudioContext||w.webkitAudioContext;
        if(!AC)return;
        if(!engine||engine.state==='closed'){engine=new AC();files.clear()}
        if(engine.state!=='running')engine.resume()?.catch?.(()=>{});
        const source=engine.createBufferSource();
        source.buffer=engine.createBuffer(1,1,engine.sampleRate);
        source.onended=()=>source.disconnect();
        source.connect(engine.destination);source.start();
      }catch{}
    }
    function releaseSource(job){
      const src=job.source;
      if(!src)return;
      job.source=src.onended=null;
      try{src.stop()}catch{}
      try{src.disconnect()}catch{}
    }
    function stop(){
      serial++;
      const old=slot;slot=null;
      if(!old)return;
      clearTimeout(old.timer);
      releaseSource(old);
      if(old.audio){old.audio.onended=old.audio.onerror=null;old.audio.pause();old.audio.removeAttribute('src')}
    }
    function play(kind,finish,fail){
      stop();
      if(dead||!kinds.includes(kind))return fail();
      const i=serial, url='audio/nav-'+kind+'.mp3?v=20270102a';
      const active=()=>!dead&&serial===i;
      function done(ok){
        if(!active())return;
        stop();if(ok)finish();else fail()
      }
      const job=slot={timer:setTimeout(()=>done(false),9500)};
      // Safari can interrupt an unlocked context while a clip is being decoded.
      // Try HTML audio once, only before Web Audio has started playing.
      function media(){
        if(!active()||job.audio||job.started)return;
        releaseSource(job);
        try{
          const audio=job.audio=new w.Audio(url);
          audio.onended=()=>done(true);audio.onerror=()=>done(false);
          audio.play()?.catch(()=>done(false));
        }catch{done(false)}
      }
      const context=engine;
      if(!context||context.state!=='running')return media();
      if(!files.has(kind)){
        const pending=(async()=>{
          const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
          if(!r.ok)throw Error('missing');
          return context.decodeAudioData(await r.arrayBuffer())
        })().catch(()=>{if(files.get(kind)===pending)files.delete(kind);return null});
        files.set(kind,pending);
      }
      files.get(kind).then(buffer=>{
        if(!active())return;
        if(!buffer||context.state!=='running')return media();
        const src=job.source=context.createBufferSource();
        src.buffer=buffer;src.connect(context.destination);
        src.onended=()=>done(true);src.start();job.started=true
      }).catch(media)
    }
    return {unlock,play,stop,get busy(){return !!slot},destroy(){
      dead=true;stop();files.clear();try{engine?.close()?.catch(()=>{})}catch{}
    }};
  }
  w.TNAirShort=Object.freeze({create});
})(window);
