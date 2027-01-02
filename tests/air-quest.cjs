'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname, '..', 'web', 'air-quest.js'),'utf8');
const base = 'https://audio2.tts.quest/v1/data/' + 'a'.repeat(64) + '/';
const status = base + 'status.json', clip = base + 'audio.mp3';
const data = {success:true, speakerName:'VOICEVOX:ずんだもん（ノーマル）',
  audioStatusUrl:status, mp3DownloadUrl:clip};
const ready = {success:true, isAudioReady:true, isAudioError:false, speaker:3};
const text = 'テスト広場。午後三時から五時までの規制予定です。';
const flush = () => new Promise(resolve=>setImmediate(resolve));
function setup(){
  let now = 0;
  const calls = [], events = [], sources = [], timers = new Map(), scripts = new WeakMap();
  const card = {speech:'not for export', detail:'never sent'};
  scripts.set(card,text);
  const replies = [data, ready, new Uint8Array([1,2,3])];
  class AudioContext {
    state = 'suspended';
    resume(){this.state = 'running'}
    close(){this.state = 'closed'}
    createBuffer(){return {}}
    createBufferSource(){
      return {playbackRate:{}, connect(){}, disconnect(){},
        start(){if(this.buffer.duration) sources.push(this); else this.onended()},
        stop(){this.stopped = true; this.onended?.()}};
    }
    async decodeAudioData(b){assert.equal(b.byteLength,3); return {duration:8}}
  }
  const window = {AbortController, AudioContext, TNAirDesk:{publicSpeech:c=>scripts.get(c)||''},
    async fetch(url,opts){
      calls.push({url,opts});
      const value = replies.shift();
      if(typeof value === 'function') return value();
      return new Response(value instanceof Uint8Array ? value : JSON.stringify(value));
    }};
  vm.runInNewContext(code,{window, URLSearchParams, Date:{now:()=>now},
    setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}});
  const api = window.TNAirQuest;
  const box = api.create({start:()=>events.push('start'),end:()=>events.push('end'),fail:e=>events.push(e)});
  function fire(ms){
    const fn = [...timers].find(x=>x[1]===ms)?.[0];
    assert.ok(fn, 'timer '+ms);
    now += ms; timers.delete(fn); fn();
  }
  return {box,api,card,scripts,replies,calls,events,sources,window,timers,fire,advance:ms=>now+=ms};
}
test('Only desk-approved public narration may leave the device, including on replay',async()=>{
  const {box,api,card,calls,events,window,scripts,sources} = setup();
  assert.deepEqual(Array.from(api.styles,s=>s.id),['quest:3','quest:2','quest:16','quest:61']);
  assert.equal(api.find('quest:2').name,'四国めたん');
  box.say(card,'quest:3');
  box.unlock();
  box.say(card,'quest:3&key=fake');
  box.say({...card,kind:'event'},'quest:3');
  assert.equal(calls.length,0);
  assert.deepEqual(events,['blocked','missing','private']);
  box.say(card,'quest:3','slow'); await flush();
  assert.equal(box.busy,true);
  assert.equal(sources[0].playbackRate.value,.85);
  assert.deepEqual(calls.map(c=>c.url),['https://api.tts.quest/v3/voicevox/synthesis?speaker=3',status,clip]);
  assert.equal(calls[0].opts.method,'POST');
  assert.deepEqual([...calls[0].opts.body],[['text',text]]);
  for(const {opts} of calls){
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.referrerPolicy,'no-referrer');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.cache,'no-store');
  }
  sources[0].onended();
  box.say(card,'quest:3','fast'); await flush();
  assert.equal(sources[1].playbackRate.value,1.15);
  scripts.delete(card); box.say(card,'quest:3');
  delete window.TNAirDesk; box.say(card,'quest:3');
  assert.equal(calls.length,3);
  assert.equal(sources[1].stopped,true);
  assert.deepEqual(events.slice(3),['start','end','start','private','private']);
});
test('Reject foreign hosts, redirects, alternate routes, mixed clips and the wrong speaker',async()=>{
  const replace = fn=>({audioStatusUrl:fn(status),mp3DownloadUrl:fn(clip)});
  for(const edit of [
    replace(x=>x.replace('https:','http:')), replace(x=>x.replace('audio2','other')),
    replace(x=>x.replace('.quest/','.quest.evil/')), replace(x=>x.replace('audio2','user@audio2')),
    replace(x=>x.replace('v1/','v1/../v1/')), replace(x=>x.replace('data/','%64ata/')),
    {audioStatusUrl:status+'?extra'}, {mp3DownloadUrl:clip+'#extra'},
    {mp3DownloadUrl:clip.replace('audio2','audio3')}, {mp3DownloadUrl:clip.replace('aaaa','bbbb')},
    {speakerName:'VOICEVOX:四国めたん（ノーマル）'}, {speakerName:'VOICEVOX:ずんだもん（あまあま）'},
    {host:'audio1.tts.quest'}, {audioId:'b'.repeat(64)}, {success:false}, null
  ]){
    const {box,card,calls,replies,events} = setup();
    replies[0] = edit ? {...data,...edit} : ()=>({redirected:true,ok:true,json:()=>data});
    box.unlock(); box.say(card,'quest:3'); await flush();
    assert.deepEqual(events,['missing']);
    assert.equal(calls.length,1);
  }
  for(const edit of [{speaker:2},{isAudioError:true},{success:false}]){
    const {box,card,calls,replies,events} = setup();
    replies[1] = {...ready,...edit};
    box.unlock(); box.say(card,'quest:3'); await flush();
    assert.deepEqual(events,['missing']);
    assert.equal(calls.length,2);
  }
});
test('Poll only while waiting, cancel in-flight synthesis and ignore stale callbacks',async()=>{
  const {box,card,calls,replies,events,timers,fire,sources} = setup();
  let resolve;
  replies.unshift(()=>new Promise(done=>resolve=done));
  replies.splice(2,0,{...ready,isAudioReady:false});
  box.unlock(); box.say(card,'quest:3');
  box.say(card,'quest:3'); await flush();
  assert.equal(calls[0].opts.signal.aborted,true);
  assert.equal(calls.length,3);
  resolve(new Response(JSON.stringify(data))); await flush();
  fire(750); await flush();
  assert.deepEqual(calls.slice(2).map(c=>c.url),[status,status,clip]);
  const stale = sources[0].onended;
  box.stop(); stale();
  assert.deepEqual(events,['start']);
  assert.equal(timers.size,0);
  assert.equal(box.busy,false);
  box.destroy(); box.unlock(); box.say(card,'quest:3'); await flush();
  assert.equal(sources.length,1);
});
test('Polling is bounded and hanging requests time out once, with no requests after stop',async()=>{
  for(const mode of ['stop','poll','hang']){
    const {box,card,calls,replies,events,timers,fire} = setup();
    replies.splice(1,2,...Array(12).fill({...ready,isAudioReady:false}));
    if(mode==='hang') replies[0] = ()=>new Promise(()=>{});
    box.unlock(); box.say(card,'quest:3'); await flush();
    if(mode==='hang') fire(12000);
    else if(mode==='stop') box.stop();
    else for(let i=0;i<11;i++){fire(750); await flush()}
    await flush();
    assert.deepEqual(events,mode==='stop'?[]:['missing']);
    assert.equal(timers.size,0);
    assert.equal(calls.length,mode==='stop'?2:mode==='poll'?13:1);
    assert.equal(calls[0].opts.signal.aborted,true);
    assert.equal(box.busy,false);
  }
});
test('Observe retryAfter across cards and fall back without automatic retries',async()=>{
  const {box,card,calls,replies,events,advance} = setup();
  replies.unshift(()=>new Response('{"retryAfter":42}',{status:429}));
  box.unlock(); box.say(card,'quest:3'); await flush();
  advance(41000); box.say(card,'quest:2'); await flush();
  assert.equal(calls.length,1);
  advance(1000); box.say(card,'quest:3'); await flush();
  assert.deepEqual(events,['limited','limited','start']);
  box.destroy();
});
test('A small replay cache evicts older clips and never crosses speakers',async()=>{
  const {box,card,scripts,calls,replies,sources} = setup();
  const triplet = replies.slice();
  box.unlock();
  for(const n of [0,1,2,3,0]){
    scripts.set(card,text+n);
    if(!replies.length) replies.push(...triplet);
    box.say(card,'quest:3'); await flush(); sources.at(-1).onended();
  }
  replies.push({...data,speakerName:'VOICEVOX:四国めたん'}, {...ready,speaker:2}, triplet[2]);
  box.say(card,'quest:2'); await flush();
  assert.equal(calls.length,18);
  assert.equal(sources.length,6);
  assert.ok(calls[15].url.endsWith('?speaker=2'));
  box.destroy();
});
