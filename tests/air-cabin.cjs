'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..','web',f),'utf8');
const nil=()=>{};
function fixture({face=true,sound=false,style='male',noVoices=false,failLocal=false,lateVoices=false}={}){
  const menu=new Map(),events={},requests=[],timers=[],plays=[];
  let stored={face,sound,style,source:'short',person:'s'}, selected, sample, sampleBusy=false, callback;
  const el=()=>({
    options:[],dataset:{},firstChild:{},add(o){this.options.push(o);if(!this.value)this.value=o.value},
    setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    toggleAttribute(k,v){this[k]=v},hasAttribute(k){return !!this[k]},remove:nil,
    replaceChildren(...parts){this.textContent=parts.map(p=>p.textContent||'').join('');this.options=parts},
    getBoundingClientRect(){return{width:100,height:100}},showModal(){this.open=true},close(){this.open=false;this.onclose?.()}
  });
  const $=key=>{if(!menu.has(key))menu.set(key,el());return menu.get(key)};
  const root={...el(),querySelector:$,querySelectorAll:()=>[]};
  const document={documentElement:{matches:()=>false,dataset:{town:'main'}},querySelectorAll:()=>[],createElement:k=>k==='section'?root:el(),addEventListener:(k,f)=>events[k]=f,removeEventListener:nil};
  const entries=['1月2日18時から。会場西出口が閉まります。','1月3日16時まで工事です。東側の道路を使ってください。'].map((speech,i)=>({title:'規制'+i,kind:'road',detail:speech,speech}));
  let step=0;
  const voices=['Otoya','Kyoko'].map(name=>({lang:'ja-JP',name,voiceURI:name,localService:true}));
  const available=noVoices||lateVoices?[]:voices.slice();
  const synth={getVoices:()=>available,cancel(){this.speaking=false},speak(utterance){plays.push(utterance);this.speaking=true;utterance.onstart?.();utterance.onboundary?.()},addEventListener:(k,f)=>events[k]=f,removeEventListener:nil};
  const window={speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
    addEventListener:(k,f)=>events[k]=f,removeEventListener:nil,
    TNFreeDrive:{},TNAirDesk:{director:()=>((now,manual)=>{if(manual)step=1-step;return entries[step]}),refresh:async()=>{}},
    TNAirRadio:{members:[{name:'D',key:'d',index:0},{name:'S',key:'s',index:1}],create(node,film,report){return {
      select(k){if(k===selected)return;selected=k;report('ready')},style(v){sample=v},pause:nil,speak:nil,destroy:nil,boundary:nil
    }}},
    TNAirLocal:{create(cb){callback=cb;return {stop(){sampleBusy=false},unlock:nil,destroy:nil,
      say(text,index,prefs){requests.push({text,index,prefs}); if(failLocal)return cb.fail('blocked');sampleBusy=true;cb.loading()},get busy(){return sampleBusy}
    }}}
  };
  const env={document,window,MutationObserver:class{observe(){}disconnect(){}},Option:class{constructor(text,value){this.text=text;this.value=value}},
    localStorage:{getItem:k=>k.endsWith('air-nav-v1')?JSON.stringify(stored):null,setItem:(k,v)=>stored=JSON.parse(v)},
    setTimeout(fn,ms){const t={fn,ms};timers.push(t);return t},clearTimeout(t){if(t)t.clear=true},setInterval(f){events.tick=f},clearInterval:nil};
  const realm=vm.createContext(env);
  for(const f of ['air-voice.js','air-break.js','air.js'])vm.runInContext(read(f),realm,{filename:f});
  window.TNFreeDrive.mount({classList:{add:nil,remove:nil},replaceChildren:nil},{key:'mock',current:()=>true});
  return {root,$,plays,requests,events,timers,callback,entries,flush(){for(const timer of timers.slice())if(timer.ms===1200&&!timer.clear){timer.clear=true;timer.fn()}},get selected(){return selected},get stored(){return stored},get mode(){return sample}, click(name){$('.air-'+name).onclick({})},select(name,value){const e=$('.air-'+name);e.value=value;e.onchange()},load(name){available.push(...voices.filter(v=>!name||v.name===name));events.voiceschanged()}};
}
test('restore through detail after saved hidden mode',()=>{
 const f=fixture({face:false});
 f.click('more');f.select('face-option','female');f.click('close');f.events.tick();
 assert.equal(f.stored.face,true);assert.equal(f.mode,'female');assert.equal(f.selected,'s');
});
test('reconnecting after permanent failure never forces sound on',()=>{
 const f=fixture({noVoices:true,failLocal:true});f.click('sound');f.flush();
 for(let i=0;i<3;i++){if(!f.stored.sound)break;f.click('sound');f.flush()}
 assert.equal(f.stored.sound,false)
});
test('native male and female changes and dismissal',()=>{
 const f=fixture();f.click('sound');const old=f.plays[0];assert.equal(old.voice.name,'Otoya');
 f.select('mode','female');assert.equal(f.plays[1].voice.name,'Kyoko');assert.equal(old.onend,null);
 f.click('sound'); assert.equal(f.stored.sound,false);
 f.click('next');f.click('more');f.click('listen');assert.equal(f.plays.at(-1).text,f.entries[1].speech);
 f.click('close');f.events.tick();assert.equal(f.plays.length,3);
});
test('local reads same detail when matching voice missing',()=>{
 const f=fixture({noVoices:true,style:'female'});f.click('sound');f.flush();
 assert.equal(f.requests[0].prefs.style,'female');assert.equal(f.requests[0].text,f.entries[0].speech);
 f.click('next');f.flush();assert.equal(f.requests.at(-1).text,f.entries[1].speech);
 f.click('sound');assert.equal(f.stored.sound,false);assert.equal(f.$('.air-message').hidden,true);
});
test('late voice enumeration on iOS does not spend 27MB unnecessarily',()=>{
 const f=fixture({lateVoices:true});f.click('sound');f.load();
 assert.equal(f.requests.length,0);assert.equal(f.plays.length,1);assert.equal(f.plays[0].voice.name,'Otoya');
});
test('voice interrupted in mid-preview is stopped when style changes',()=>{
 const f=fixture();f.click('more');f.click('listen');const old=f.plays.at(-1);assert.equal(old.voice.name,'Otoya');
 f.select('face-option','female');assert.equal(old.onend,null);f.click('listen');assert.equal(f.plays.at(-1).voice.name,'Kyoko');
});

test('if only the opposite voice appears late, use the matching fallback',()=>{
 const f=fixture({lateVoices:true});f.click('sound');f.load('Kyoko');f.flush();
 assert.equal(f.requests.at(-1).prefs.style,'male');assert.equal(f.plays.length,0);
});

test('deployed HTML loads the new radio, private cabin and voice modules in order',()=>{
 const html=read('index.html');
 assert.doesNotMatch(html,/air-(?:short|look)\.js/);
 let pos=0;
 for(const file of ['air.css','air-desk.js','air-manifest.js','air-film.js','air-radio.js','air-voice.js','air-local.js','air.js']){
   const index=html.indexOf(file+'?v=');
   assert.ok(index>pos,file+' must be loaded');pos=index;
 }
 assert.match(read('air.js'),/class="air-monitor"/);
 assert.doesNotMatch(read('air.css'),/url\(.*(?:mp4|webp|png|jpeg)/);
});
test('separate resume button recovers a blocked cue without toggling off',()=>{
 const f=fixture({noVoices:true,failLocal:true});f.click('sound');f.flush();
 assert.equal(f.$('.air-resume').hidden,false);
 f.load();f.click('resume');
 assert.equal(f.plays.at(-1).text,f.entries[0].speech);
 assert.equal(f.stored.sound,true);
 assert.equal(f.$('.air-message').hidden,true);
 f.click('sound');assert.equal(f.stored.sound,false);
});
