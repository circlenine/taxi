// Offline synthesis worker. ctrltokyo/eeh-1 by Alexander Nicholson (Apache 2.0):
// https://huggingface.co/ctrltokyo/eeh-1/blob/9d94d59c10b4a8d52780f0a1565727b23bff676e/LICENSE
// Weights, NAIST Japanese dictionary and engine are fetched from their publisher.
// Only verified, compressed public assets are cached. Text and audio are not.
// No imports, arbitrary URLs or remote JavaScript. A request to fetch assets
// completes *before* the page sends any text to this worker.
'use strict';
const release = '9d94d59c10b4a8d52780f0a1565727b23bff676e';
const root = 'https://huggingface.co/ctrltokyo/eeh-1/resolve/'+release+'/demo/';
const files = [
  ['pkg/eeh_wasm_bg.wasm',951094,'858d115d0a40af27e871d7c570cd834c77f841f7733a146f7fed4e48584fb66f'],
  ['model/eeh.safetensors.gz',16831065,'f54d6ed09ca4810757f07283966a2fd278fb595c3863c0cb891310fe17bead7f',18161348],
  ['model/eeh-dict.bin.gz',9006746,'0934c6a66014bc0c55b3e12c3319c431cf9d2345bcb982ebbbe2db5f6cb3a507',35927036]
];
function check(ok) { if (!ok) throw Error('invalid speech asset'); }
async function read(stream,size) {
  const bytes = new Uint8Array(size), reader = stream.getReader();
  let pos = 0;
  while (true) {
    const {value,done} = await reader.read();
    if (done) break;
    if (pos+value.byteLength > size) { await reader.cancel(); throw Error('size'); }
    bytes.set(value,pos);
    pos += value.byteLength;
  }
  check(pos===size);
  return bytes;
}
async function asset([file,size,digest],cache,signal) {
  // WebKit may discard cross-origin cache entries between worker lifetimes.
  // This key is local to CacheStorage. It is never fetched from the network.
  const url=root+file, key='/_tn_voice_'+digest;
  async function verified(response) {
    check(response?.ok && response.body);
    const bytes = await read(response.body,size);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    check(Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')===digest);
    return bytes;
  }
  if (cache) {
    try {
      const found=await cache.match(key);
      if(found)return await verified(found);
    } catch {}
  }
  const bytes = await verified(await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',mode:'cors'}));
  if (cache) {
    try { await cache.put(key,new Response(bytes)); } catch {}
  }
  return bytes;
}
async function inflate(bytes,size) {
  return read(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')),size);
}

// Minimal interface for the pinned engine's wasm-bindgen ABI. Its imports
// can only read local buffers/options or emit audio. There is no network API.
async function engine(bytes) {
  let wasm;
  const decode = new TextDecoder(), encode = new TextEncoder();
  const str = (p,n)=>decode.decode(new Uint8Array(wasm.memory.buffer,p,n));
  function copy(data) {
    const p = wasm.__wbindgen_malloc(data.length,1);
    new Uint8Array(wasm.memory.buffer,p,data.length).set(data);
    return [p,data.length];
  }
  const api = {
    __wbindgen_init_externref_table(){
      const refs = wasm.__wbindgen_externrefs;
      refs.set(0,undefined);
      [undefined,null,true,false].forEach((value,i)=>refs.set(1024+i,value));
    },
    __wbg___wbindgen_is_null_c22311b1cc228e3a:v=>v===null,
    __wbg___wbindgen_is_object_8b968c3ab8e96595:v=>v!==null && typeof v==='object',
    __wbg___wbindgen_boolean_get_4f1baf9a00be3c74:v=>typeof v==='boolean'?Number(v):0xffffff,
    __wbg___wbindgen_number_get_934b640d0889af78(p,value){
      const data = new DataView(wasm.memory.buffer,p,16), ok = Number.isFinite(value);
      data.setInt32(0,ok?1:0,true);
      data.setFloat64(8,ok?value:0,true);
    },
    __wbg_get_2080c49015e35254:(obj,k)=>Object.hasOwn(obj,k)?obj[k]:undefined,
    __wbindgen_generic_0000000000000001:str,
    __wbg_new_from_slice_355c10c5d8f2addb:(p,n)=>new Float32Array(wasm.memory.buffer,p,n).slice(),
    __wbg_call_fc92fee6137d452d:(emit,unused,sentence,audio)=>emit(sentence,audio),
    __wbg_Error_208446807d0d1e30:()=>Error('synthesis failed'),
    __wbg___wbindgen_throw_4c88d8bf264fd984(){throw Error('synthesis failed');}
  };
  const {instance} = await WebAssembly.instantiate(bytes,{'./eeh_wasm_bg.js':api});
  wasm = instance.exports;
  wasm.__wbindgen_start();
  return async (weights,dictionary)=>{
    const w=copy(await inflate(weights,files[1][3]));
    const d=copy(await inflate(dictionary,files[2][3]));
    const [handle,,bad]=wasm.synthesizer_new(...w,...d);
    check(!bad && handle && wasm.synthesizer_sampleRate(handle)===24000);
    return ({id,text,voice,speed,pitch})=>{
      check(typeof text==='string' && text.length>0 && text.length<=4000 && ['M1','F1'].includes(voice));
      check(Number.isFinite(speed) && speed>=.65 && speed<=1.4 && Number.isFinite(pitch) && Math.abs(pitch)<=.25);
      const options={speed,pitch_shift:pitch,pitchShift:pitch};
      let sent=0;
      function emit(sentence,audio) {
        if (audio?.length) {
          postMessage({op:'audio',id,audio},[audio.buffer]);
          sent++;
        }
        return true;
      }
      const [,error]=wasm.synthesizer_speakEach(handle,...copy(encode.encode(text)),...copy(encode.encode(voice)),options,emit);
      check(!error && sent>0);
      postMessage({op:'end',id});
    };
  };
}
async function load() {
  let cache;
  try { cache=await caches.open('tn-speech-'+release); } catch {}
  const task=new AbortController();
  try {
    const [program,weights,dictionary]=await Promise.all(files.map(file=>asset(file,cache,task.signal)));
    return await (await engine(program))(weights,dictionary);
  } finally { task.abort(); }
}
let talk,loading=false;
self.onmessage=async ({data})=>{
  try {
    if (data.op==='load' && !loading) {
      loading=true;
      talk=await load();
      postMessage({op:'ready'});
    } else if (data.op==='say' && talk) talk(data);
  } catch { postMessage({op:'error',id:data.id}); }
};
