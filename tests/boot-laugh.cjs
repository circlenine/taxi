'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {webcrypto,createHash}=require('node:crypto');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../web/boot-laugh.js'),'utf8');
const original=source.match(/sha='([a-f0-9]{64})'/)[1];
const mock='test clip',sha=createHash('sha256').update(mock).digest('hex');

function fixture({roll=0,size=5,bad=false,denied=false}={}){
  const events={},revoked=[],calls=[],params={},faces=Array(size).fill(null);
  let auth,observer,shown,cancel,media,signal;
  const face={replaceWith(next){shown=next}},name={textContent:'name'},say={textContent:'say'};
  const boot={hidden:false,isConnected:true,contains:el=>el===shown,append:el=>media=el};
  shown=face;
  const ctx={drawImage:()=>{},getImageData:x=>({data:new Uint8Array(x?[1,0,0,0,250,0,0,0]:[9,8,7,255,6,5,4,255])}),
    putImageData:image=>ctx.pixels=[...image.data]};
  const elements={boot,bootFace:face,bootName:name,bootSay:say};
  const handlers={addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]};
  const document={...handlers,getElementById:k=>elements[k],createElement:k=>k==='canvas'?
    {setAttribute(){},getContext:()=>ctx,replaceWith:m=>shown=m}:
    {videoWidth:896,videoHeight:448,style:{},load(){},removeAttribute(){},setAttribute(){},remove(){media=null}}};
  const db={auth:{onAuthStateChange(fn){auth=fn;return {data:{subscription:{unsubscribe(){auth=null}}}}}},
    from(table){calls.push(table);return {
      select(s){calls.push(s);return this},eq(k,v){params[k]=v;return this},
      abortSignal(s){signal=s;return this},
      async maybeSingle(){return denied?{error:true}:{data:{...params,payload:btoa(bad?'other bytes':mock)}}}
    }}};
  const env={...handlers,document,db,FACES:faces,Math:{random:()=>roll},atob,Blob,Uint8Array,crypto:webcrypto,AbortController,
    URL:{createObjectURL:()=>'blob:fixture',revokeObjectURL:url=>revoked.push(url)},
    MutationObserver:class{constructor(fn){observer=fn}observe(){}disconnect(){observer=null}},
    setTimeout:(fn,delay)=>{if(delay)cancel=fn;else events.run=fn;return fn},clearTimeout:f=>{if(f===cancel)cancel=null}};
  env.window=env;
  vm.runInNewContext(source.replace(original,sha),env);
  return {events,boot,face,name,say,calls,params,revoked,ctx,
    get selected(){return !!auth},get shown(){return shown},get media(){return media},get signal(){return signal},
    async init(user={}){
      auth('SIGNED_IN',{user});
      auth('INITIAL_SESSION',user?{user}:null);
      assert.equal(calls.length,0);
      await events.run?.()
    },
    hide(){boot.hidden=true;observer?.()},logout(){auth?.('SIGNED_OUT',null)},timeout(){cancel?.()}
  }
}
test('extra choice is one equal share; an ordinary selection uses no private data',()=>{
  for(const size of [5,6]){
    let hits=0;
    for(let i=0;i<=size;i++){
      const p=fixture({roll:(i+.5)/(size+1),size});
      if(p.selected)hits++;
      else{assert.equal(p.shown,p.face);assert.equal(p.calls.length,0)}
    }
    assert.equal(hits,1)
  }
});
test('signed-out and guest sessions never request artwork; errors leave the original intact',async()=>{
  for(const user of [null,{is_anonymous:true}]){
    const p=fixture();await p.init(user);
    assert.deepEqual(p.calls,[]);assert.equal(p.selected,false)
  }
  for(const config of [{denied:true},{bad:true}]){
    const p=fixture(config);await p.init();
    assert.equal(p.media,undefined);assert.equal(p.shown,p.face);
    assert.equal(p.name.textContent,'name');assert.equal(p.selected,false)
  }
});
test('verified art keeps the existing animation, alpha and name together until the splash closes',async()=>{
  const p=fixture();await p.init();
  assert.deepEqual(p.calls,['tn_air_clips','clip_key,sha,payload']);
  assert.deepEqual(p.params,{clip_key:'g-duty-laughter',sha});
  assert.equal(p.shown,p.face);
  p.media.onloadeddata();
  assert.deepEqual(p.ctx.pixels,[9,8,7,0,6,5,4,255]);
  assert.equal(p.shown.className,'bkira');assert.equal(p.shown.width,448);
  assert.equal(p.name.textContent,'ジュンヤ');assert.match(p.say.textContent,/ははははは/);
  assert.deepEqual(p.revoked,['blob:fixture']);assert.equal(p.media,null);
  p.hide();
  assert.equal(p.selected,false);assert.equal(p.signal.aborted,true);
  assert.equal(p.shown,p.face);assert.equal(p.name.textContent,'name');assert.deepEqual(p.events,{run:p.events.run})
});
test('late media cannot replace a reconnect prompt or survive a timeout or account change',async()=>{
  for(const finish of [p=>p.hide(),p=>p.logout(),p=>p.timeout(),p=>p.events.pagehide(),
    p=>{p.boot.contains=()=>false;p.events.visibilitychange()}]){
    const p=fixture();await p.init();const late=p.media.onloadeddata;
    finish(p);late();
    assert.equal(p.shown,p.face);assert.equal(p.signal.aborted,true);assert.equal(p.selected,false);
    assert.deepEqual(p.revoked,['blob:fixture'])
  }
});
