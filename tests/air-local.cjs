'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {webcrypto}=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,'../web/',name),'utf8');
const player=read('air-local.js'),worker=read('air-local-worker.js');
const example='テストです。公園です。';
function fixture() {
  const calls=[],timers=new Map(),channels=[],sources=[];
  let ctx,next=1;
  class Worker {
    messages=[];
    constructor(url){this.url=url;channels.push(this)}
    postMessage(data){this.messages.push(data)}
    terminate(){this.closed=true}
    fire(op,id,audio){this.onmessage?.({data:{op,id,audio}})}
    audio(id){this.fire('audio',id,new Float32Array(24000))}
  }
  class AudioContext {
    state='running';sampleRate=48000;currentTime=3;
    constructor(){ctx=this}
    createBuffer(n,length,rate){return {n,length,rate,duration:length/rate,copyToChannel(a){assert.equal(a.length,length)}}}
    createBufferSource(){
      const s={connect(){},start(at){this.at=at},stop(){this.stopped=true},disconnect(){this.disconnected=true}};
      sources.push(s);return s;
    }
    close(){this.state='closed'}
    resume(){this.state='running';return Promise.resolve()}
  }
  const window={Worker,AudioContext,WebAssembly,DecompressionStream:class{},crypto:webcrypto};
  vm.runInNewContext(player,{window,Float32Array,
    setTimeout(fn,ms){const id=next++;timers.set(id,{fn,ms});return id},
    clearTimeout(id){timers.delete(id)}});
  const box=window.TNAirLocal.create(Object.fromEntries(
    ['start','end','boundary','loading','fail'].map(k=>[k,reason=>calls.push(reason||k)])));
  const fireTimer=ms=>{
    const selected=Array.from(timers).find(([,item])=>item.ms===ms);
    assert.ok(selected,'expected a '+ms+'ms timer');
    timers.delete(selected[0]);selected[1].fn();
  };
  return {window,channels,calls,box,sources,timers,fireTimer,get ctx(){return ctx}};
}

test('unlock starts no download and speech stays on device until loaded',()=>{
  const {box,calls,channels,sources}=fixture();
  box.unlock();
  assert.equal(channels.length,0);
  box.say(example,1,{style:'female'});
  const channel=channels[0];
  assert.match(channel.url,/^air-local-worker\.js\?v=[a-f0-9]{12}$/);
  assert.equal(JSON.stringify(channel.messages),'[{"op":"load"}]');
  assert.equal(box.busy,true);
  channel.fire('ready');
  const {id,voice,text}=channel.messages[1];
  assert.equal(voice,'F1');assert.equal(text,example);
  channel.audio(id);channel.audio(id);channel.fire('end',id);
  assert.deepEqual(calls,['loading','start']);
  const [tap,first,second]=sources;
  assert.equal(tap.buffer.length,1);
  assert.equal(first.buffer.rate,24000);
  assert.equal(second.at,first.at+first.buffer.duration);
  first.onended();assert.equal(box.busy,true);
  second.onended();assert.equal(box.busy,false);
  assert.deepEqual(calls,['loading','start','boundary','end']);
});

test('changing narrator and gender replaces audio without late starts or overlap',()=>{
  const {box,calls,channels,sources,fireTimer}=fixture();
  box.unlock();box.say(example,0,{style:'female'});
  const channel=channels[0];
  channel.fire('ready');
  const first=channel.messages[1];
  channel.audio(first.id);
  box.say(example,2,{style:'male',speed:'slow',tone:'low'});
  const second=channel.messages[2];
  assert.equal(channels.length,1);
  assert.equal(second.voice,'M1');
  assert.ok(second.speed<first.speed && second.pitch<first.pitch);
  assert.equal(sources[1].stopped,true);
  channel.audio(first.id);channel.fire('end',first.id);channel.fire('error',first.id);
  assert.equal(sources.length,2);assert.equal(box.busy,true);
  channel.audio(second.id);box.stop();channel.fire('end',second.id);
  assert.equal(sources[2].stopped,true);
  assert.deepEqual(calls,['loading','start','start']);
  fireTimer(120000);assert.equal(channel.closed,true);
});

test('stop while loading, delayed resume, and destroy suppress stale callbacks',async()=>{
  const f=fixture(),{box,channels,calls}=f;
  box.unlock();box.say(example,1);
  const channel=channels[0];
  box.stop();
  let resume;
  f.ctx.state='suspended';
  f.ctx.resume=()=>new Promise(done=>resume=done);
  box.say(example,2);
  channel.fire('ready');
  assert.equal(channel.messages.length,1);
  f.ctx.state='running';resume();await new Promise(setImmediate);
  assert.equal(channel.messages.length,2);
  box.destroy();channel.audio(2);box.say(example,1);
  assert.equal(box.busy,false);assert.equal(f.ctx.state,'closed');assert.equal(f.timers.size,0);
  assert.deepEqual(calls,['loading']);
});

test('missing features, gesture, playback, and loading timeout do not signal success',()=>{
  const f=fixture(),{box,calls,window,channels,fireTimer}=f;
  box.say(example,0);assert.deepEqual(calls,['blocked']);
  box.unlock();box.say(example,0);fireTimer(90000);
  assert.equal(channels[0].closed,true);assert.equal(box.busy,false);
  box.say(example,0);channels[1].fire('ready');channels[1].fire('end',2);
  box.say(example,0);f.ctx.state='suspended';channels[1].audio(3);
  window.crypto=null;box.say(example,0);
  assert.deepEqual(calls,['blocked','loading','missing','loading','missing','blocked','unsupported']);
});

test('a corrupt full-size worker asset fails before any execution or audio',async()=>{
  const messages=[],requests=[];
  let instantiated=false;
  const scope={self:{},Uint8Array,Response,AbortController,crypto:webcrypto,
    WebAssembly:{instantiate(){instantiated=true;throw Error('unexpected')}},
    fetch:async(url,options)=>{
      requests.push({url,options});
      return new Response(new Uint8Array(url.endsWith('.wasm')?951094:
        url.endsWith('tensors.gz')?16831065:9006746));
    },
    postMessage:data=>messages.push(data.op)};
  vm.runInNewContext(worker,scope);
  await scope.self.onmessage({data:{op:'load'}});
  assert.equal(requests.length,3);
  for (const {url,options} of requests){
    assert.match(url,/^https:\/\/huggingface\.co\/ctrltokyo\/eeh-1\/resolve\/[a-f0-9]{40}\/demo\/(pkg|model)\/[a-z_.-]+$/);
    assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');
    assert.equal(options.mode,'cors');assert.equal(options.body,undefined);
  }
  assert.equal(instantiated,false);assert.deepEqual(messages,['error']);
});

test('local voice options preserve each announcement, gender, and valid synthesis settings',()=>{
  const {box,channels,window}=fixture();
  const styles=window.TNAirLocal.styles;
  assert.equal(styles.length,6);
  const variants=new Set();
  box.unlock();
  for(const style of ['male','female']){
    for(const voice of styles){
      for(let index=0;index<7;index++){
        for(const speed of ['slow','standard','fast']){
          box.say(example,index,{style,speed,voice:voice.id});
          if(!channels[0].messages[1])channels[0].fire('ready');
          const msg=channels[0].messages.at(-1);
          assert.equal(msg.voice,style==='male'?'M1':'F1');
          assert.equal(msg.text,example);
          assert.ok(msg.speed>=.65 && msg.speed<=1.4 && Math.abs(msg.pitch)<=.25);
          if(index===0&&speed==='standard')variants.add([msg.voice,msg.pitch,msg.speed].join('/'));
        }
      }
    }
  }
  assert.equal(variants.size,12);
  box.destroy()
});
