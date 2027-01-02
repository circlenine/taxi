'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const file = name => path.join(__dirname, '..', 'web', name);
const src = name => fs.readFileSync(file(name), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));
const kinds = ['road','sumiyoshi','event','count','hot','status','on'];
const kindOf = url => /^audio\/nav-([a-z]+)\.mp3(?:\?v=[a-z0-9-]+)?$/.exec(url)?.[1];

// No microphone, speakers, account data, or network. Delay and reject the same
// asynchronous operations involved in a touch unlock, TTS failure and a swipe.
function setup(mode = 'running') {
  const timers = new Map(), requests = [], clips = [], sources = [], events = [], contexts = [];
  const opts = {silent:[], failedStarts:[]};
  class Context {
    constructor() {
      this.state = mode === 'running' ? 'running' : 'suspended';
      this.destination = {}; this.sampleRate = 48000;
      contexts.push(this);
    }
    async resume() {
      if (mode === 'locked') throw new Error('gesture required');
      this.state = 'running';
    }
    createBuffer(){return {silent:true};}
    async decodeAudioData(data) {
      if (opts.decodeFails) throw new Error('codec unavailable');
      return {kind:kindOf(data.url)};
    }
    createBufferSource(){
      return {
        connect(){}, disconnect(){this.disconnected=true;},
        start(){
          if (this.buffer.silent) {opts.silent.push(this);return;}
          if (opts.startFails) {opts.failedStarts.push(this);throw new Error('cannot start');}
          sources.push(this);
        },
        stop(){this.stopped=true; this.onended?.();}
      };
    }
    async close(){this.state='closed';}
  }
  class Audio {
    constructor(url) {this.src=url;this.paused=true;}
    play(){
      this.paused=false;
      clips.push({url:this.src, audio:this, ended:this.onended,error:this.onerror});
      return opts.media ? opts.media() : Promise.resolve();
    }
    pause(){this.paused=true;}
    removeAttribute(name){if (name==='src') this.src='';}
    load(){}
  }
  const window = {Audio};
  if (mode !== 'none') window.webkitAudioContext = Context;
  const env = vm.createContext({window,Audio,
    setTimeout(fn, ms){ timers.set(fn,ms);return fn; },
    clearTimeout(fn){ timers.delete(fn); },
    async fetch(url, init){
      requests.push({url,init});
      if (opts.load) await opts.load(url);
      return {ok:true, arrayBuffer:async()=>({url})};
    }
  });
  vm.runInContext(src('air-short.js'),env);
  const player = window.TNAirShort.create();
  const play = k => player.play(k, ()=>events.push('end:'+k), ()=>events.push('fail:'+k));
  return {env, window, player, play, opts, events, timers, clips, sources, contexts, requests};
}

test('only fixed announcement categories use verified local MP3 assets', async () => {
  const {player, play, events, requests, sources, timers} = setup();
  player.unlock();
  for (const kind of kinds) {
    play(kind);
    await settle();
    const req = requests.at(-1);
    assert.equal(kindOf(req.url),kind);
    assert.equal(req.init.credentials,'omit');
    assert.equal(req.init.referrerPolicy,'no-referrer');
    const audio = fs.readFileSync(file(req.url.split('?')[0]));
    assert.ok(audio.length > 1024 && (audio.toString('ascii',0,3)==='ID3' || audio[0]===0xff));
    const source = sources.at(-1);
    assert.equal(source.buffer.kind,kind);
    source.onended();
    assert.deepEqual(events.splice(0),['end:'+kind]);
    assert.equal(timers.size,0);
    assert.equal(player.busy,false);
  }
  for (const k of ['weather','../invalid','event?text=private','toString']) {
    play(k);
    assert.deepEqual(events.splice(0),['fail:'+k]);
  }
  assert.equal(requests.length,kinds.length);
  player.destroy();
});

test('Web Audio replacement, stop, stale callbacks and watchdog cannot overlap or resume old clips', async () => {
  const {player, play, events, sources, timers, contexts} = setup();
  player.unlock();
  play('event');
  await settle();
  const first = sources[0], late = first.onended, timeout = [...timers.keys()][0];
  play('hot');
  await settle();
  assert.ok(first.stopped && first.disconnected);
  late(); timeout();
  assert.equal(player.busy,true);
  assert.deepEqual(events,[]);
  const next = sources.at(-1);
  const end = next.onended;
  end(); end();
  assert.deepEqual(events,['end:hot']);
  play('event');
  await settle();
  const abort = [...timers.keys()][0];
  abort(); abort();
  assert.deepEqual(events,['end:hot','fail:event']);
  assert.ok(sources.at(-1).stopped);
  play('count');
  await settle();
  player.destroy();
  assert.ok(sources.at(-1).stopped);
  assert.equal(contexts[0].state,'closed');
  assert.equal(player.busy,false);
  assert.equal(timers.size,0);
});

test('switching while a recording loads cannot play or fail a superseded channel', async () => {
  const {player, play, opts, events, sources, timers, clips} = setup();
  player.unlock();
  let complete;
  opts.load = () => new Promise(resolve => {complete=resolve;});
  play('road');
  await settle();
  const completeOld = complete;
  play('sumiyoshi');
  await settle();
  completeOld();
  await settle();
  assert.equal(sources.length,0);
  assert.equal(player.busy,true);
  complete();
  await settle();
  assert.deepEqual(sources.map(x=>x.buffer.kind),['sumiyoshi']);
  player.stop();
  play('status');
  await settle();
  player.stop();
  complete();
  await settle();
  assert.equal(sources.length,1);
  assert.equal(clips.length,0);
  assert.equal(timers.size,0);
  assert.deepEqual(events,[]);
});

test('a suspended context is unlocked by the next explicit tap, not by a pending playback', async () => {
  const {player,play,contexts,sources,events} = setup('paused');
  player.unlock();
  await settle();
  assert.equal(contexts[0].state,'running');
  play('event');
  await settle();
  contexts[0].state='suspended';
  player.stop();
  player.unlock();
  play('on');
  await settle();
  assert.equal(contexts[0].state,'running');
  assert.ok(sources[0].stopped);
  assert.equal(sources.at(-1).buffer.kind,'on');
  sources.at(-1).onended();
  assert.deepEqual(events,['end:on']);
  player.destroy();
});

test('legacy synchronous resume also sends and disconnects the one-sample unlock', () => {
  const {window,player,opts} = setup('paused');
  window.webkitAudioContext.prototype.resume = function(){this.state='running';};
  player.unlock();
  assert.equal(opts.silent.length,1);
  opts.silent[0].onended();
  assert.equal(opts.silent[0].disconnected,true);
  player.destroy();
});

test('decoder failure tries a single HTML clip, resets on error, and allows the next decode',async()=>{
  const {player,play,opts,events,sources,clips,timers,requests}=setup();
  player.unlock();opts.decodeFails=true;play('road');await settle();
  assert.equal(sources.length,0);
  assert.equal(clips.length,1);
  assert.equal(kindOf(clips[0].url),'road');
  clips[0].error();clips[0].ended();
  assert.deepEqual(events,['fail:road']);assert.equal(timers.size,0);
  opts.decodeFails=false;play('road');await settle();
  assert.equal(sources.length,1);assert.equal(requests.length,2);
  assert.equal(clips.length,1);
  player.destroy();
});

test('an interruption before start or failed start can fall back once, never after cancellation',async()=>{
  const {player,play,opts,events,sources,clips,contexts,timers}=setup();
  player.unlock();
  play('sumiyoshi');contexts[0].state='interrupted';await settle();
  assert.equal(sources.length,0);
  assert.deepEqual(clips.map(x=>kindOf(x.url)),['sumiyoshi']);
  player.unlock();opts.startFails=true;
  play('event');await settle();
  assert.equal(clips[0].audio.paused,true);
  assert.deepEqual(clips.map(x=>kindOf(x.url)),['sumiyoshi','event']);
  assert.equal(opts.failedStarts.length,1);
  assert.ok(opts.failedStarts[0].disconnected);
  assert.equal(opts.failedStarts[0].onended,null);
  clips[1].ended();
  assert.deepEqual(events,['end:event']);
  opts.decodeFails=true;play('status');player.stop();await settle();
  assert.equal(clips.length,2);
  assert.equal(timers.size,0);
  assert.deepEqual(events,['end:event']);
  player.destroy();
});

for (const mode of ['none','locked']) {
  test('HTML Audio handles '+mode+' Web Audio, stale rejection, pause, end, error and denial', async () => {
    const {player,play,opts,events,clips,sources,timers} = setup(mode);
    player.unlock();
    let reject;
    opts.media = () => new Promise((_,no)=>{reject=no;});
    play('road');
    await settle();
    const road=clips.at(-1);
    assert.equal(kindOf(road.url),'road');
    assert.equal(road.audio.paused,false);
    const staleTimeout = [...timers.keys()][0];
    opts.media=null;
    play('event');
    await settle();
    assert.ok(road.audio.paused || road.audio===clips.at(-1).audio);
    road.ended();road.error();staleTimeout();reject(new Error('aborted'));
    await settle();
    assert.equal(player.busy,true);
    assert.deepEqual(events,[]);
    const event=clips.at(-1);
    event.ended();event.error();
    assert.deepEqual(events,['end:event']);
    assert.equal(timers.size,0);
    play('hot');
    await settle();
    clips.at(-1).error();
    opts.media=()=>Promise.reject(new Error('gesture required'));
    play('count');
    await settle();
    assert.equal(player.busy,false);
    assert.deepEqual(events,['end:event','fail:hot','fail:count']);
    opts.media=null;
    play('on');
    await settle();
    const sample=clips.at(-1);
    player.destroy();sample.ended();
    assert.equal(sample.audio.paused,true);
    assert.equal(timers.size,0);
    assert.equal(sources.length,0);
    assert.equal(events.length,3);
  });
}

test('only a failed device voice starts fallback. Cancelling an unenumerated voice starts nothing', async () => {
  const {env,window,player,play,timers,sources,events,requests}=setup();
  const synth=Object.assign(new EventTarget(),{getVoices:()=>[],cancel(){},speak(){assert.fail('no voice')}});
  Object.assign(window,{speechSynthesis:synth,SpeechSynthesisUtterance:class {}});
  vm.runInContext(src('air-voice.js'),env);
  let failures=0;
  const api=window.TNAirVoice.create({fail:()=>{failures++;play('event');}});
  player.unlock();
  api.say('最初の案内',0);
  const stale=[...timers.keys()][0];
  api.stop();
  stale();
  assert.equal(failures,0);
  api.say('次の案内',1);
  const timeout=[...timers.keys()][0];
  timeout();timeout();
  await settle();
  assert.equal(failures,1);
  assert.equal(api.busy,false);
  assert.equal(sources.length,1);
  assert.deepEqual(requests.map(x=>kindOf(x.url)),['event']);
  sources[0].onended();
  assert.deepEqual(events,['end:event']);
  api.destroy();player.destroy();
});
