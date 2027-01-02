'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname,'..','web','air-voice.js'),'utf8');
const jp = (name, voiceURI=name) => ({name,voiceURI,lang:'ja-JP',localService:true});
const female = jp('Kyoko','com.apple.voice.compact.ja-JP.Kyoko');
const male = jp('おとや','com.apple.ttsbundle.Otoya-premium');
const unknown = jp('Siri 音声1','ja-JP-1');
const detail = '規制の予定です。南側の道路は十九時まで車両通行止めです。臨時の乗り場を利用してください。';
function setup(voices) {
  const history = [], events = [], timers = new Map();
  const synth = Object.assign(new EventTarget(), {
    getVoices:()=>voices,
    speak:u=>history.push(u),
    cancel(){events.push('cancel'); history.at(-1)?.onerror?.({error:'interrupted'});}
  });
  const window = {speechSynthesis:synth,
    SpeechSynthesisUtterance:class {constructor(text){this.text=text;}}};
  vm.runInNewContext(code,{window,setTimeout(fn,ms){timers.set(fn,ms);return fn;},
    clearTimeout(fn){timers.delete(fn);}});
  const api = window.TNAirVoice.create({start:()=>events.push('start'),
    end:()=>events.push('end'),fail:reason=>events.push(reason)});
  function finish(u){u.onstart();u.onboundary();u.onend();}
  return {history,synth,api,timers,events,finish};
}
test('Japanese local picks follow the selected illustration even if the saved URI is stale',()=>{
  const men = [male,jp('Hattori'),jp('Siri 日本語','siri_male_ja-JP_compact'),jp('男性 1')];
  const women = [female,jp('O-Ren'),jp('Siri 日本語','siri_female_ja-JP_compact'),jp('女性 1')];
  const {api,history,finish} = setup([...men,...women,unknown,
    {...male,lang:'en-US'},{...female,localService:false},{...male,localService:undefined}]);
  for (const [style,matches,other] of [['male',men,female],['female',women,male]]) {
    assert.deepEqual(new Set(api.voices(style)),new Set(matches));
    const profiles=new Set();
    for(let i=0;i<7;i++){
      const info=api.describe(style,other.voiceURI,i);
      api.say(detail,i,{style,voice:other.voiceURI});
      const u=history.at(-1);
      assert.ok(matches.includes(u.voice));
      assert.equal(info.adjusted,false);
      assert.equal(u.voice.name,info.name);
      profiles.add([u.rate,u.pitch].join('/'));
      finish(u);
    }
    assert.equal(profiles.size,7);
    for(const voice of matches){
      api.say(detail,0,{style,voice:voice.voiceURI});
      assert.equal(history.at(-1).voice,voice);
      finish(history.at(-1));
    }
  }
});
test('Adjusted pitch is disclosed for single or ambiguous voices and preserves style with tone overrides',()=>{
  for (const one of [female,male,unknown]){
    const {api,history,finish}=setup([one]);
    for (const tone of ['auto','low','standard','bright']){
      for (const style of ['male','female']){
        assert.equal(api.describe(style).adjusted,one !== (style==='male'?male:female));
        api.say(detail,1,{style,tone});
        assert.equal(history.at(-1).voice,one);
        finish(history.at(-1));
      }
      assert(history.at(-1).pitch>history.at(-2).pitch);
    }
    api.destroy();
    assert.equal(api.describe('female'),null);
  }
});
test('Lazy enumeration speaks only the current style, with the entire message and one start/end',()=>{
  const list=[], {api,synth,events,history,finish,timers}=setup(list);
  const text=detail.repeat(8)+'大阪駅。最終の案内です。';
  assert.equal(api.describe('male'),null);
  api.say('変更前',1,{style:'male'});
  api.say(text,1,{style:'female'});
  list.push(male,female);
  synth.dispatchEvent(new Event('voiceschanged'));
  const oldEnd=history[0].onend, oldError=history[0].onerror;
  for(let i=0; i<20&&api.busy; i++){
    assert.equal(history.length,i+1);
    assert.equal(history[i].voice,female);
    assert.ok(Array.from(history[i].text).length<=84);
    finish(history[i]);
    oldEnd();oldError({error:'interrupted'});
  }
  assert.equal(history.map(x=>x.text).join(''),text);
  assert.deepEqual(events,['start','end']);
  assert.equal(api.busy,false);
  assert.equal(timers.size,0);
});
test('Strict narration waits for a matching voice across partial enumeration events',()=>{
  for (const [style,match,other] of [['male',male,female],['female',female,male]]) {
    const list=[], {api,synth,events,history,finish,timers}=setup(list);
    api.say(detail,3,{style,strict:true,voice:other.voiceURI});
    const deadline=[...timers.keys()][0];
    assert.equal(timers.get(deadline),1200);
    list.push(other,unknown);
    synth.dispatchEvent(new Event('voiceschanged'));
    assert.equal(api.busy,true);
    assert.equal(history.length,0);
    list.push(match);
    synth.dispatchEvent(new Event('voiceschanged'));
    deadline();
    assert.equal(history.length,1);
    assert.equal(history[0].voice,match);
    assert.equal(history[0].text,detail);
    finish(history[0]);
    assert.deepEqual(events,['start','end']);
    assert.equal(timers.size,0);
  }
});
test('Strict narration reports missing once when only mismatched or unclassified voices arrive',()=>{
  for (const [style,other,match] of [['male',female,male],['female',male,female],['female',unknown,female]]) {
    const list=[], {api,synth,events,history,timers}=setup(list);
    api.say(detail,2,{style,strict:true});
    const deadline=[...timers.keys()][0];
    list.push(other);
    synth.dispatchEvent(new Event('voiceschanged'));
    assert.deepEqual(events,[]);
    deadline();
    assert.equal(api.busy,false);
    assert.equal(timers.size,0);
    list.push(match);
    synth.dispatchEvent(new Event('voiceschanged'));
    deadline();
    assert.equal(history.length,0);
    assert.deepEqual(events,['missing']);
  }
});
test('Narration preserves times and surrogate pairs when a sentence exceeds the chunk size',()=>{
  const {api,history,finish}=setup([male,female]);
  const text='道'.repeat(79)+'19:45〜21:30'+'駅'.repeat(72)+'🚕駅からご案内します。';
  api.say(text,4,{style:'male'});
  for (let i=0;i<5&&api.busy;i++) finish(history[i]);
  assert.equal(history.map(u=>u.text).join(''),text);
  assert(history.some(u=>u.text.includes('19:45〜21:30')));
  assert(history.some(u=>u.text.includes('🚕')));
});
test('The next phrase waits for speaking to drain, and a mode change discards unspoken phrases',()=>{
  const {api,synth,history,events,finish,timers}=setup([male,female]);
  api.say(detail.repeat(6),2,{style:'male'});
  synth.speaking=true;
  finish(history[0]);
  assert.equal(history.length,1);
  const retry=[...timers.keys()][0];
  assert.equal(timers.get(retry),80);
  synth.speaking=false;
  retry();
  assert.equal(history.length,2);
  const stale=history[1].onend;
  api.say('変更後の案内',2,{style:'female'});
  stale();
  retry();
  assert.equal(history.length,3);
  assert.equal(history.at(-1).voice,female);
  finish(history.at(-1));
  assert.deepEqual(events,['start','cancel','start','end']);
});
test('Missing Japanese voices never start a remote or unspecified utterance',()=>{
  const {api,history,timers,events}=setup([{...female,localService:false},{...male,lang:'en-GB'}]);
  api.say(detail,4,{style:'female'});
  [...timers.keys()][0]();
  assert.deepEqual(events,['missing']);
  assert.equal(history.length,0);
  assert.equal(api.describe('female'),null);
});
test('Stopping preview before re-enabling a live card allows the cancelled voice to drain',()=>{
  const {api,history,timers,synth,events,finish}=setup([female,male]);
  api.say('音声確認',1,{style:'male'});
  history[0].onstart();
  synth.speaking=true;
  api.stop();
  api.say(detail,1,{style:'female'});
  assert.equal(history.length,1);
  synth.speaking=false;
  [...timers.keys()][0]();
  assert.equal(history[1].voice,female);
  finish(history[1]);
  assert.deepEqual(events,['start','cancel','start','end']);
});
