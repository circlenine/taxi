'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'web', 'air-voice.js'), 'utf8');
const local = {voiceURI:'ja-a', lang:'ja-JP', localService:true};
const second = {voiceURI:'ja-b', lang:'ja', localService:true};
const others = [{voiceURI:'online', lang:'ja-JP', localService:false, default:true},
  {voiceURI:'unknown', lang:'ja-JP'}, {voiceURI:'en', lang:'en-US', localService:true}];
function setup(available = [local], supported = true) {
  const history = [], events = [], timers = new Map();
  const synth = Object.assign(new EventTarget(), {
    getVoices: () => [...others, ...available],
    speak(u) { history.push(u); },
    cancel() { events.push('cancel'); history.at(-1)?.onerror?.(); }
  });
  const window = supported ? {speechSynthesis:synth,
    SpeechSynthesisUtterance:class { constructor(text) { this.text = text; } }} : {};
  vm.runInNewContext(code, {window, setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); }});
  const api = window.TNAirVoice.create({start:() => events.push('start'),
    boundary:() => events.push('boundary'), end:() => events.push('end'),
    changed:() => events.push('changed'), fail:reason => events.push(reason)});
  return {api, history, events, synth, timers, window};
}
test('never speaks through online, unknown, non-Japanese or missing voices', () => {
  const list = [], {api, history, events, synth, timers} = setup(list);
  api.say('案内', 4);
  assert.equal(history.length, 0);
  assert.equal(api.busy, true);
  assert.deepEqual([...timers.values()], [1200]);
  [...timers.keys()][0]();
  assert.equal(api.busy, false);
  assert.deepEqual(events, ['missing']);
  list.push(local);
  synth.dispatchEvent(new Event('voiceschanged'));
  assert.equal(api.voices().length, 1);
  api.say('案内', 4, {voice:'online'});
  assert.equal(history[0].voice, local);
  api.destroy();
  synth.dispatchEvent(new Event('voiceschanged'));
  api.say('案内', 5);
  assert.equal(history.length, 1);
  assert.deepEqual(events, ['missing', 'changed', 'cancel']);
  const unsupported = setup([], false);
  unsupported.api.say('案内', 0);
  assert.deepEqual(unsupported.events, ['unsupported']);
});
test('delayed local voices only play the latest navigator once, including an initially empty list', () => {
  const {api, history, events, synth, timers} = setup([]);
  const list = [];
  synth.getVoices = () => list;
  api.say('ログイン直後', 1);
  const stale = [...timers.keys()][0];
  api.say('切り替え後', 3, {voice:'ja-b'});
  const deadline = [...timers.keys()][0];
  list.push(...others);
  synth.dispatchEvent(new Event('voiceschanged'));
  assert.equal(history.length, 0);
  list.push(local, second);
  stale();
  synth.dispatchEvent(new Event('voiceschanged'));
  synth.dispatchEvent(new Event('voiceschanged'));
  deadline();
  assert.equal(history.length, 1);
  assert.equal(history[0].text, '切り替え後');
  assert.equal(history[0].voice, second);
  history[0].onstart();
  history[0].onend();
  assert.equal(timers.size, 0);
  assert.deepEqual(events, ['changed', 'changed', 'changed', 'start', 'end']);
});
test('enumeration timeout rechecks once without voiceschanged, then honours stop and destroy', () => {
  const list = [], {api, synth, history, timers, events} = setup(list);
  api.say('音声待ち', 0);
  list.push(local);
  [...timers.keys()][0]();
  assert.equal(history.length, 1);
  api.stop();
  list.length = 0;
  for (const stop of [api.stop, api.destroy]) {
    api.say('保留分', 0);
    const deadline = [...timers.keys()][0];
    stop();
    assert.equal(timers.size, 0);
    assert.equal(api.busy, false);
    list.push(local);
    deadline();
    synth.dispatchEvent(new Event('voiceschanged'));
    assert.equal(history.length, 1);
    list.length = 0;
  }
  assert.deepEqual(events,['cancel','changed']);
  const restored = setup();
  restored.synth.getVoices = () => { throw new Error('temporarily unavailable'); };
  restored.api.say('再ログイン',0);
  [...restored.timers.keys()][0]();
  assert.deepEqual(restored.events, ['missing']);
  restored.synth.getVoices = () => [local];
  restored.api.say('再開',0);
  assert.equal(restored.history.length,1);
});
test('resumes a paused idle engine synchronously, with explicit volume, never touches another queue', () => {
  const {api, history, events, synth} = setup();
  synth.paused = true;
  synth.resume = () => { events.push('resume'); synth.paused = false; };
  synth.pending = true;
  api.say('案内', 2);
  assert.deepEqual(events,['blocked']);
  synth.pending = false;
  api.say('案内', 2);
  assert.deepEqual(events,['blocked','resume']);
  assert.equal(history[0].volume,1);
  api.stop();
  synth.paused = true;
  synth.resume = () => { throw new Error('resume failed'); };
  api.say('案内',0);
  assert.deepEqual(events, ['blocked','resume','cancel','blocked']);
  assert.equal(api.busy,false);
});
test('an engine that can only resume an enqueued voice starts once, or fails and clears its own queue', () => {
  const {api, events, synth, timers, history} = setup([{...local,lang:'ja_JP'}]);
  synth.paused = true;
  synth.resume = () => { if (history.length) synth.paused = false; };
  api.say('再開',1);
  assert.equal(synth.paused,false);
  assert.equal(history.length,1);
  assert.equal(history[0].lang,'ja-JP');
  api.stop();
  synth.speak = () => { throw new Error('speech unavailable'); };
  api.say('案内', 2);
  assert.equal(api.busy,false);
  assert.equal(timers.size,0);
  assert.deepEqual(events,['cancel','cancel','blocked']);
});
test('a draining cancel cannot fire stale timers, cancel a shared utterance or start an obsolete announcement', () => {
  const {api, history, events, synth, timers} = setup();
  api.say('案内',0);
  const stale = [...timers.keys()][0];
  history[0].onstart();
  stale();
  assert.equal(api.busy,true);
  synth.speaking = true;
  api.say('次', 2);
  assert.deepEqual([...timers.values()], [80]);
  const delayed = [...timers.keys()][0];
  api.stop();
  synth.speaking = false;
  delayed();
  assert.equal(history.length,1);
  api.say('戻る',3);
  synth.speaking = true;
  api.say('切り替え',4);
  synth.speaking = false;
  [...timers.keys()][0]();
  assert.equal(history.length,3);
  assert.equal(history[2].text,'切り替え');
  synth.speaking = true;
  api.say('待機', 5);
  [...timers.keys()][0]();
  assert.equal(timers.size,0);
  assert.deepEqual(events,['start','cancel','cancel','cancel','blocked']);
});
test('a discarded voice, unavailable language and immediate silent completion fail exactly once', () => {
  const {api, synth, history, events, timers, window} = setup();
  api.say('今夜の交通情報をお伝えします。',0);
  history[0].onstart();
  history[0].onend();
  api.say('案内', 1);
  history[1].onerror({error:'language-unavailable'});
  synth.speak = u => { u.onerror({error:'not-allowed'}); throw new Error('not allowed'); };
  api.say('案内',2);
  window.SpeechSynthesisUtterance = class {
    set voice(v) {}
    get voice(){ return others[0]; }
  };
  api.say('案内',3);
  assert.deepEqual(events,['start','blocked','missing','blocked','missing']);
  assert.equal(timers.size,0);
  assert.equal(api.busy,false);
});
test('seven profiles, local voice selection, tone and speech rate', () => {
  const {api, history} = setup([second, local]);
  for (let i = 0; i < 7; i++) {
    api.say('予定', i);
    const u = history[i];
    assert.equal(u.voice, i % 2 ? second : local);
    assert.equal(u.lang, u.voice.lang);
    u.onstart();
    u.onend();
  }
  assert.equal(new Set(history.map(u => [u.pitch, u.rate].join('/'))).size, 7);
  api.say('案内', 0, {voice:'ja-b', tone:'low', speed:'slow'});
  const low = history.at(-1);
  api.say('案内', 0, {tone:'standard', speed:'standard'});
  const standard = history.at(-1);
  api.say('案内', 0, {tone:'bright', speed:'fast'});
  const high = history.at(-1);
  assert.equal(low.voice, second);
  assert.ok(low.pitch < standard.pitch && standard.pitch < high.pitch);
  assert.ok(low.rate < standard.rate && standard.rate < high.rate);
  api.destroy();
});
test('stale speech events cannot interrupt a new announcement', () => {
  const {api, history, events, timers} = setup();
  api.say('案内', 0);
  const first = history[0];
  first.onstart();
  const stale = [first.onend, first.onboundary, first.onerror, first.onstart, ...timers.keys()];
  api.say('次の案内', 1);
  const next = history[1];
  next.onstart();
  stale.forEach(fn => fn());
  assert.equal(api.busy, true);
  next.onboundary();
  next.onend();
  api.stop();
  assert.equal(api.busy, false);
  assert.equal(timers.size, 0);
  assert.deepEqual(events, ['start', 'cancel', 'start', 'boundary', 'end']);
});
test('silent start, stuck playback and blocked gestures never cause a retry loop', () => {
  const {api, history, events, timers, synth} = setup();
  for (const timeout of [4000, 45000]) {
    api.say('案内', 0);
    if (timeout === 45000) history.at(-1).onstart();
    assert.deepEqual([...timers.values()], [timeout]);
    [...timers.keys()][0]();
    assert.equal(api.busy, false);
    assert.equal(timers.size, 0);
  }
  api.say('案内', 0);
  history.at(-1).onerror();
  api.say('案内', 0);
  history.at(-1).onend();
  synth.speaking = true;
  api.say('案内', 0);
  api.stop();
  assert.deepEqual(events, ['cancel', 'blocked', 'start', 'cancel', 'blocked', 'blocked', 'blocked', 'blocked']);
  assert.equal(history.length, 4);
});
test('each of the seven navigators uses only an enrolled radio take; notices never advance the cast', () => {
  const window = {}, picks = [], states = [];
  const source = f => fs.readFileSync(path.join(__dirname,'..','web',f),'utf8');
  const sandbox = vm.createContext({window,performance,document:{createElement(tag) {
    assert.equal(tag,'canvas');
    return {setAttribute(){}, getContext(){ return {}; }};
  }}});
  vm.runInContext(source('air-manifest.js'),sandbox);
  vm.runInContext(source('air-radio.js'),sandbox);
  const {create, members} = window.TNAirRadio;
  assert.equal(members.length,7);
  assert.equal(new Set(members.map(x=>x.name)).size,7);
  const radio = create({replaceChildren(){}},{get:k=>{picks.push(k);return null;}},s=>states.push(s),()=>true);
  for (const m of members) {
    const key = m.key+'-duty-call';
    assert.ok(window.TNAirManifest[key]);
    radio.select(m.key);
    const n = picks.length;
    for(let i=0;i<20;i++){
      radio.speak(true);radio.boundary();radio.speak(false);
      radio.select(m.key);radio.pause(true);radio.pause(false);
    }
    assert.equal(picks.length,n);
    assert.equal(picks[n-1],key);
  }
  radio.select('other');radio.refresh('x-duty-call','failed');
  assert.equal(picks.length,7);
  assert.deepEqual(states,Array(7).fill('loading'));
  radio.destroy();
  radio.select(members[0].key);
  assert.equal(picks.at(-1),null);
});
