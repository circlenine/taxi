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
  return {api, history, events, synth, timers};
}
test('never speaks through online, unknown, non-Japanese or missing voices', () => {
  const list = [], {api, history, events, synth} = setup(list);
  api.say('案内', 4);
  assert.equal(history.length, 0);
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
