// Optional VOICEVOX via TTS QUEST. Only the desk can issue public narration.
(function(w){
  'use strict';
  const styles = Object.freeze([
    [3,'ずんだもん'], [2,'四国めたん'], [16,'九州そら'], [61,'中国うさぎ']
  ].map(([speaker,name]) => Object.freeze({id:'quest:'+speaker, name})));
  const find = id => styles.find(s => s.id === id);
  const endpoint = 'https://api.tts.quest/v3/voicevox/synthesis?speaker=';
  // No URL parser normalization, alternate ports, redirects or mixed jobs.
  const statusPattern = /^https:\/\/(audio[1-9]\d*\.tts\.quest)\/v1\/data\/([a-f0-9]{64})\/status\.json$/;
  const maxBytes = 2 * 1024 * 1024;
  let retryAt = 0;

  function create(callbacks = {}){
    let context, active, dead = false;
    const AC = w.AudioContext || w.webkitAudioContext;
    const cache = new Map(); // Up to three encoded clips, only for this mount.
    function unlock(){
      if(dead || !AC) return;
      try {
        if(!context || context.state === 'closed') context = new AC();
        if(context.state !== 'running') context.resume()?.catch?.(()=>{});
        const src = context.createBufferSource();
        src.buffer = context.createBuffer(1,1,context.sampleRate);
        src.connect(context.destination);
        src.onended = () => src.disconnect();
        src.start();
      } catch {}
    }
    function stop(){
      const job = active;
      if(!job) return;
      active = null;
      clearTimeout(job.deadline);
      clearTimeout(job.poll);
      job.wake?.();
      job.controller.abort();
      if(job.src){
        job.src.onended = null;
        try {job.src.stop()} catch {}
        try {job.src.disconnect()} catch {}
      }
    }
    function fail(job, why){
      if(job !== active) return;
      stop();
      callbacks.fail?.(why);
    }
    function check(job){
      if(job !== active) throw Error('cancelled');
    }
    async function request(job, url, body){
      check(job);
      const response = await w.fetch(url, {
        method:body ? 'POST' : 'GET', body, signal:job.controller.signal,
        mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', cache:'no-store'
      });
      check(job);
      if(response.redirected || (response.url && response.url !== url)) throw Error('redirect');
      if(response.status === 429){
        let seconds = Number(response.headers.get('Retry-After'));
        try {seconds = Math.max(seconds || 0, Number((await response.json()).retryAfter) || 0)} catch {}
        retryAt = Date.now() + (Number.isFinite(seconds) && seconds > 0 ? seconds : 30) * 1000;
        throw Error('limited');
      }
      if(!response.ok) throw Error('unavailable');
      return response;
    }
    async function download(job, style, text){
      if(Date.now() < retryAt) throw Error('limited');
      const speaker = style.id.slice(6);
      const response = await request(job, endpoint + speaker, new URLSearchParams({text}));
      const data = await response.json();
      if(!data.success && Number(data.retryAfter) > 0 && Number.isFinite(+data.retryAfter)){
        retryAt = Date.now() + Number(data.retryAfter) * 1000;
        throw Error('limited');
      }
      const {audioStatusUrl:status, mp3DownloadUrl:clip, speakerName} = data;
      const match = typeof status === 'string' && status.match(statusPattern);
      const name = speakerName?.normalize('NFKC').replace(/\s/g,'').replace(/\(ノーマル\)$/,'');
      if(data.success !== true || !match || match[0] !== status ||
         clip !== status.replace(/status\.json$/, 'audio.mp3') ||
         (data.host != null && data.host !== match[1]) ||
         (data.audioId != null && data.audioId !== match[2]) ||
         (speakerName != null && name !== 'VOICEVOX:'+style.name)) throw Error('invalid');
      for(let n = 0; n < 12; n++){
        const state = await (await request(job, status)).json();
        check(job);
        if(state.success !== true || state.isAudioError !== false ||
           (typeof state.isAudioReady !== 'boolean') ||
           ((state.speaker != null || !name) && String(state.speaker) !== speaker)) throw Error('invalid');
        if(state.isAudioReady){
          const audio = await request(job, clip);
          if(Number(audio.headers.get('Content-Length')) > maxBytes) throw Error('size');
          const bytes = await audio.arrayBuffer();
          if(!bytes.byteLength || bytes.byteLength > maxBytes) throw Error('size');
          return bytes;
        }
        if(n < 11) await new Promise(resolve=>{
          job.wake = resolve;
          job.poll = setTimeout(resolve, 750);
        });
      }
      throw Error('timeout');
    }
    async function play(job, style, text, speed){
      const ac = context;
      if(ac.state !== 'running') await ac.resume();
      check(job);
      if(ac.state !== 'running') return fail(job,'blocked');
      const key = style.id + '/' + text;
      const bytes = cache.get(key) || await download(job,style,text);
      check(job);
      // Safari can detach the input when decoding. Cache only verified clips.
      const buffer = await ac.decodeAudioData(bytes.slice(0));
      check(job);
      if(!(buffer.duration > 0 && buffer.duration <= 120)) throw Error('duration');
      if(ac.state !== 'running') return fail(job,'blocked');
      cache.delete(key);
      cache.set(key,bytes);
      if(cache.size > 3) cache.delete(cache.keys().next().value);
      const src = job.src = ac.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = speed === 'slow' ? .85 : speed === 'fast' ? 1.15 : 1;
      src.connect(ac.destination);
      src.onended = () => {
        if(active !== job) return;
        stop();
        callbacks.end?.();
      };
      clearTimeout(job.deadline);
      job.deadline = setTimeout(()=>fail(job,'blocked'), 5000 + buffer.duration * 1000 / src.playbackRate.value);
      src.start();
      callbacks.start?.();
    }
    function say(card, id, speed){
      if(dead) return;
      stop();
      const style = find(id);
      if(!style) return callbacks.fail?.('missing');
      let text;
      try {text = w.TNAirDesk?.publicSpeech?.(card)} catch {}
      if(typeof text !== 'string' || !text.trim()) return callbacks.fail?.('private');
      if(!context || context.state === 'closed') return callbacks.fail?.('blocked');
      if(!w.AbortController || !w.fetch || text.length > 400) return callbacks.fail?.('missing');
      const job = active = {controller:new w.AbortController()};
      job.deadline = setTimeout(()=>fail(job,'missing'),12000);
      play(job,style,text,speed).catch(e=>fail(job,e?.message === 'limited' ? 'limited' : 'missing'));
    }
    function destroy(){
      dead = true;
      stop();
      cache.clear();
      try {context?.close()?.catch?.(()=>{})} catch {}
      context = null;
    }
    return {unlock,say,stop,destroy,get busy(){return !!active}};
  }
  w.TNAirQuest = Object.freeze({styles,find,create});
})(window);
