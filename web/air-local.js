// Optional Japanese fallback for devices without a suitable installed voice.
// The same-origin worker loads the verified speech model only when needed.
(function(w){
  'use strict';
  const workerURL='air-local-worker.js?v=f5111cf0025b';
  const profiles=[[-.035,1],[.026,.96],[-.078,.93],[.062,1.02],[-.012,.92],[-.055,1.04],[.015,.98]];
  // Original treatments of the two local eeh voices, not character recordings.
  const styles=[
    ['clear','明るくはっきり',.064,1.04],
    ['soft','やさしくゆっくり',.021,.89],
    ['night','落ち着いた低音',-.082,.94],
    ['radio','タクシー無線',-.016,1.05],
    ['digital','電子ボイス',.096,1],
    ['robot','ロボット',-.046,.92]
  ].map(([id,name,shift,rate])=>Object.freeze({id:'local-'+id,name,shift,rate}));
  const find=id=>styles.find(x=>x.id===id);
  // Mono 24 kHz. Process each phrase before queuing it, keeping the original
  // length so that the end callback and the navigator's mouth stay in sync.
  function colour(samples,mode){
    if(!mode)return samples;
    const out=new Float32Array(samples.length);
    let bass=0,mid=0;
    for(let i=0;i<samples.length;i++){
      const x=samples[i];
      bass+=.065*(x-bass);
      mid+=.55*(x-mid);
      let y=x;
      switch(mode.id){
        case 'local-radio': y=.75*Math.tanh(2.3*(mid-bass));break;
        case 'local-clear': y=x+.32*(x-mid);break;
        case 'local-soft': y=.55*x+.45*mid;break;
        case 'local-night': y=x+.36*bass;break;
        case 'local-digital': {
          const delay=232+Math.round(15*Math.sin(i*2*Math.PI*2.5/24000));
          y=.83*x+.21*(samples[i-delay]||0)+.13*(samples[i-445]||0);break;
        }
        case 'local-robot': y=x*(.80+.52*Math.sin(i*2*Math.PI*46/24000));break;
      }
      out[i]=Math.max(-.99,Math.min(.99,y));
    }
    return out
  }
  function create(callbacks={}){
    let context,worker,ready=false,job=null,sequence=0,dead=false,idle;
    const AC=w.AudioContext||w.webkitAudioContext;
    // Call directly from a tap. Use no bandwidth and retain no speech here.
    function unlock(){
      if(dead||!AC)return;
      try{
        if(!context||context.state==='closed')context=new AC();
        if(context.state!=='running')context.resume()?.catch?.(()=>{});
        const source=context.createBufferSource();
        source.buffer=context.createBuffer(1,1,context.sampleRate);
        source.connect(context.destination);
        source.onended=()=>source.disconnect();
        source.start();
      }catch{}
    }
    function dismiss(){
      clearTimeout(idle);ready=false;
      if(!worker)return;
      worker.onmessage=worker.onerror=worker.onmessageerror=null;
      worker.terminate();worker=null;
    }
    function stop(){
      const old=job;
      if(!old)return;
      job=null;
      clearTimeout(old.timer);
      for(const src of old.sources){
        src.onended=null;
        try{src.stop()}catch{}
        try{src.disconnect()}catch{}
      }
      old.sources.clear();
      if(worker&&!dead)idle=setTimeout(()=>{if(!job)dismiss()},120000);
    }
    function fail(current,reason){
      if(!current||current!==job)return;
      stop();
      callbacks.fail?.(reason);
    }
    function arm(current,ms,reason){
      clearTimeout(current.timer);
      const timer=current.timer=setTimeout(()=>{
        if(current!==job||current.timer!==timer)return;
        dismiss();fail(current,reason);
      },ms);
    }
    function complete(current){
      if(current!==job||!current.done||current.sources.size)return;
      if(!current.began)return fail(current,'missing');
      stop();callbacks.end?.();
    }
    function add(current,samples){
      if(context.state!=='running')return fail(current,'blocked');
      if(!(samples instanceof Float32Array)||!samples.length)return fail(current,'missing');
      const buffer=context.createBuffer(1,samples.length,24000);
      buffer.copyToChannel(colour(samples,current.mode),0);
      const src=context.createBufferSource();
      src.buffer=buffer;
      src.connect(context.destination);
      current.sources.add(src);
      src.onended=()=>{
        if(current!==job)return;
        src.disconnect();current.sources.delete(src);
        if(current.sources.size)callbacks.boundary?.();
        complete(current);
      };
      const when=Math.max(context.currentTime+.045,current.next);
      current.next=when+buffer.duration;
      src.start(when);
      arm(current,Math.ceil((current.next-context.currentTime)*1000)+12000,'blocked');
      if(!current.began){
        current.began=true;
        callbacks.start?.();
      }
    }
    function speak(current){
      if(current!==job||current.sent||!ready)return;
      if(context.state!=='running')return fail(current,'blocked');
      current.sent=true;
      arm(current,25000,'missing');
      worker.postMessage(current.request);
      current.request=null;
    }
    function load(current){
      if(current!==job)return;
      if(context.state!=='running')return fail(current,'blocked');
      current.readyForLoad=true;
      try{
        if(ready)return speak(current);
        arm(current,90000,'missing');
        if(!worker){
          const channel=worker=new w.Worker(workerURL);
          channel.onerror=channel.onmessageerror=event=>{
            if(worker!==channel)return;
            event?.preventDefault?.();
            dismiss();fail(job,'missing');
          };
          channel.onmessage=({data})=>{
            if(worker!==channel)return;
            const task=job;
            try{
              if(data.op==='ready'){
                ready=true;
                if(task?.readyForLoad)speak(task);
              }else if(data.op==='error'&&(data.id===undefined||data.id===task?.id)){
                dismiss();fail(task,'missing');
              }else if(task&&data.id===task.id){
                if(data.op==='audio')add(task,data.audio);
                if(data.op==='end'){task.done=true;complete(task)}
              }
            }catch{fail(task,'blocked')}
          };
          channel.postMessage({op:'load'});
        }
        callbacks.loading?.();
      }catch{dismiss();fail(current,'unsupported')}
    }
    function say(text,index,prefs={}){
      if(dead)return;
      stop();
      if(!AC||!w.Worker||!w.WebAssembly||!w.DecompressionStream||!w.crypto?.subtle)
        return callbacks.fail?.('unsupported');
      if(!context||context.state==='closed')return callbacks.fail?.('blocked');
      if(typeof text!=='string'||!text.trim())return callbacks.fail?.('missing');
      clearTimeout(idle);
      const [base,rate]=profiles[Number.isInteger(index)?index:0]||profiles[0];
      const mode=find(prefs.voice);
      const tone=prefs.tone==='bright' ? .08 : prefs.tone==='low' ? -.08 : prefs.tone==='standard' ? 0 : base;
      const pitch=tone+(mode?.shift||0);
      const speed=(prefs.speed==='slow' ? .85 : prefs.speed==='fast' ? 1.15 : 1)*rate*(mode?.rate||1);
      const id=++sequence;
      const current=job={id,mode,sources:new Set(),next:0,
        request:{op:'say',id,text,voice:prefs.style==='female'?'F1':'M1',pitch,speed}};
      if(context.state==='running')return load(current);
      try{
        arm(current,3000,'blocked');
        Promise.resolve(context.resume()).then(()=>load(current),()=>fail(current,'blocked'));
      }catch{fail(current,'blocked')}
    }
    function destroy(){
      dead=true;stop();dismiss();
      try{context?.close()?.catch?.(()=>{})}catch{}
      context=null;
    }
    return {unlock,say,stop,destroy,get busy(){return !!job}};
  }
  w.TNAirLocal=Object.freeze({create,styles:Object.freeze(styles),find});
})(window);
