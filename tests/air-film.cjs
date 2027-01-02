// Offline only: synthetic non-media bytes and a fake scoped PostgREST client.
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const code=fs.readFileSync(__dirname+'/../web/air-film.js','utf8');
const a='k-duty-call',b='g-casual-fight',c='s-duty-pose';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=key=>Buffer.from([0,255,1,...Buffer.from(key)]);
function row(key,raw=bytes(key)){
 return {clip_key:key,sha:digest(raw),payload:raw.toString('base64')}
}
const manifest=Object.freeze(Object.fromEntries([a,b,c].map(key=>[key,row(key).sha])));
const step=()=>new Promise(resolve=>setImmediate(resolve));
async function until(ok){
 // WebCrypto runs on a worker thread. Yield actual time under CPU load.
 for(let i=0;i<500;i++){if(ok())return;await new Promise(resolve=>setTimeout(resolve,2))}
 assert.fail('Expected asynchronous operation did not complete')
}
function fixture({lexical=false,active=true,hashes=manifest,crypto=webcrypto,missing=false}={}){
 const requests=[],events=[],timers=new Map(),made=new Map(),released=[],label={};
 let n=0,now=0;
 const client={from(table){
   const req={table,filter:{}};
   return {
     select(fields){req.fields=fields;return this},
     eq(field,value){req.filter[field]=value;return this},
     abortSignal(signal){req.signal=signal;return this},
     maybeSingle(){
       requests.push(req);
       return new Promise((resolve,reject)=>{
         req.resolve=resolve;req.reject=reject;
         req.reply=(data=row(req.filter.clip_key))=>resolve({data,status:200,error:null});
         req.fail=(status,code='')=>resolve({data:null,status,error:{code}})
       })
     }
   }
 }};
 const w={TNAirManifest:hashes,atob,AbortController,Blob,crypto,navigator:{connection:{}},
   document:{hidden:false},Date:{now:()=>now},
   URL:{createObjectURL(blob){
     const url='blob:offline-'+(++n);
     made.set(url,blob);
     return url
   },revokeObjectURL(url){released.push(url)}},
   setTimeout(f,ms){timers.set(++n,{f,ms});return n},
   clearTimeout(id){timers.delete(id)}
 };
 w.window=w;
 const context=vm.createContext(w);
 if(lexical){
   w.stub=client;
   vm.runInContext('const db=stub',context)
 }
 vm.runInContext(code,context);
 const root={querySelector:sel=>{assert.equal(sel,'.air-choice');return label}};
 const settings={current:()=>active};
 if(!lexical&&!missing)settings.client=client;
 const film=w.TNAirFilm.mount(settings,root,(...args)=>events.push(args));
 return {film,w,label,events,requests,made,released,timers,
   leave(){active=false},elapse(ms){now+=ms},
   fire(ms){
     const entry=[...timers].find(([,v])=>v.ms===ms);
     assert.ok(entry,'timer '+ms);
     timers.delete(entry[0]);entry[1].f()
   }}
}
test('起動時の一括取得、旧ファイル選択、端末保存、公開動画への切り替えを禁止',()=>{
 assert.doesNotMatch(code,/indexedDB|localStorage|sessionStorage|air-file|air-choose|\.mp4\b|\bfetch\(|service_role|\.storage\b/);
 for(const opts of [{active:false},{missing:true},{crypto:{}},{hashes:null},{hashes:{...manifest}}])
   assert.equal(fixture(opts).film,null);
 assert.equal(fixture().requests.length,0)
});
test('既存の認証クライアントで指定した1本だけを取得、検証後に再読み込み、重複取得なし',async()=>{
 for(const lexical of [true,false]){
   const {film,events,requests,made,timers,released}=fixture({lexical});
   assert.equal(film.get(a),null);
   assert.equal(film.get(a),null);
   assert.equal(requests.length,1);
   const req=requests[0];
   assert.equal(req.table,'tn_air_clips');
   assert.equal(req.fields,'clip_key,sha,payload');
   assert.deepEqual(req.filter,{clip_key:a,sha:manifest[a]});
   assert.equal(req.signal.aborted,false);
   assert.equal(made.size,0);
   assert.equal(events.length,0);
   req.reply();
   await until(()=>events.length);
   const cut=film.get(a);
   assert.deepEqual(events,[[a]]);
   assert.equal(film.get(a),cut);
   assert.equal(await film.prefetch(a),cut);
   assert.equal(requests.length,1);
   const blob=made.get(cut.url);
   assert.equal(blob.type,'video/mp4');
   assert.deepEqual(Buffer.from(await blob.arrayBuffer()),bytes(a));
   assert.equal(timers.size,0);
   film.destroy();film.destroy();
   assert.deepEqual(released,[cut.url]);
   assert.equal(film.get(a),null)
 }
});
test('別の出演者から遅れて届いたデータや先読み完了では再生位置を変えない',async()=>{
 const {film,events,requests,released,made}=fixture();
 film.get(a);film.get(b);
 requests[1].reply();await until(()=>events.length);
 requests[0].reply();await until(()=>made.size===2);
 assert.deepEqual(events,[[b]]);
 const ready=film.prefetch(c);
 requests[2].reply();
 assert.equal(await ready,film.get(c));
 assert.deepEqual(events,[[b]]);
 assert.equal(requests.length,3);
 film.destroy();
 assert.deepEqual(released,[...made.keys()])
});
test('先読み中に同じキーが必要になったときは二重取得せず一度だけ通知',async()=>{
 const {film,events,requests}=fixture();
 const ready=film.prefetch(b);
 film.get(b);film.get(b);
 requests[0].reply();
 assert.equal(await ready,film.get(b));
 assert.deepEqual(events,[[b]]);
 assert.equal(requests.length,1);
 film.destroy()
});
test('通信量節約中、低速回線、非表示、オフライン、他の取得中は先読みしない',async()=>{
 const {film,w,requests,events}=fixture();
 w.navigator.connection.saveData=true;assert.equal(await film.prefetch(b),null);
 w.navigator.connection={effectiveType:'slow-2g'};assert.equal(await film.prefetch(b),null);
 w.navigator.connection={};w.document.hidden=true;assert.equal(await film.prefetch(b),null);
 w.document.hidden=false;w.navigator.onLine=false;assert.equal(await film.prefetch(b),null);
 w.navigator.onLine=true;film.get(a);assert.equal(await film.prefetch(b),null);
 assert.equal(requests.length,1);
 film.get(null);requests[0].reply();await film.prefetch(a);
 assert.deepEqual(events,[]);
 film.destroy()
});
test('未承認キー、不正なマニフェスト、誤配信、ハッシュ不一致、空応答は一切再生しない',async()=>{
 for(const key of ['k-call','a-duty-call','../k-duty-call','constructor','k-duty-fight']){
   const hashes=Object.freeze({...manifest,'k-duty-fight':'no'});
   const {film,events,requests}=fixture({hashes});
   assert.equal(film.get(key),null);
   assert.equal(events.length,0);
   await step();
   assert.deepEqual(events,[[key,'failed']]);assert.equal(requests.length,0);
   film.destroy()
 }
 for(const data of [null,{...row(a),clip_key:b},{...row(a),sha:manifest[b]},
    {...row(a),payload:row(b).payload},{...row(a),payload:'****'},{...row(a),payload:''}]){
   const {film,events,requests,made,label}=fixture();
   film.get(a);requests[0].reply(data);
   await until(()=>events.length);
   assert.deepEqual(events,[[a,'failed']]);
   assert.match(label.textContent,/通知/);
   assert.equal(made.size,0);
   assert.equal(film.get(a),null);film.get(a);
   await step();
   assert.equal(requests.length,1);
   assert.equal(events.length,2);
   film.destroy()
 }
});
test('失敗時は自動再試行を1回に制限、手動再取得または待機後には回復可能',async()=>{
 for(const manual of [true,false]){
   const {film,requests,events,timers,fire,elapse}=fixture();
   film.get(a);requests[0].fail(503);
   await step();fire(750);await step();
   requests[1].reject(new TypeError('unreachable'));
   await until(()=>events.length);
   assert.deepEqual(events,[[a,'failed']]);
   assert.equal(timers.size,0);
   assert.equal(film.get(a),null);assert.equal(requests.length,2);
   if(manual)film.retry(a);
   else{elapse(61000);film.get(a)}
   assert.equal(requests.length,3);
   requests[2].reply();await until(()=>events.length===2);
   assert.deepEqual(events,[[a,'failed'],[a]]);
   assert.ok(film.get(a)?.url);
   film.destroy()
 }
});
test('タイムアウトは中断し、再試行待ちでの破棄後には再開しない',async()=>{
 const {film,requests,events,fire,timers}=fixture();
 film.get(a);fire(8000);
 assert.ok(requests[0].signal.aborted);
 await step();
 assert.equal(timers.size,1);
 film.destroy();await step();
 assert.equal(timers.size,0);
 assert.equal(requests.length,1);
 assert.equal(events.length,0)
});
test('権限エラーは他の読込を止め、既存URLを破棄し、同一セッションで再試行しない',async()=>{
 for(const [status,code] of [[401],[403],[400,'42501'],[400,'PGRST301']]){
   const {film,requests,events,released,timers}=fixture();
   film.get(a);requests[0].reply();await until(()=>events.length);
   const url=film.get(a).url;
   assert.equal(film.denied,false);
   const warm=film.prefetch(b);
   film.get(c);
   requests[1].fail(status,code);
   assert.equal(await warm,null);
   assert.equal(film.denied,true);
   assert.ok(requests[2].signal.aborted);
   assert.deepEqual(released,[url]);
   assert.deepEqual(events,[[a],[c,'failed']]);
   requests[2].reply();await step();
   assert.equal(film.get(a),null);
   assert.equal(film.retry(c),null);
   assert.equal(await film.prefetch(a),null);
   assert.equal(requests.length,3);
   assert.equal(timers.size,0);
   film.destroy();
   assert.deepEqual(released,[url])
 }
});
test('アカウント切り替え・破棄・ダイジェスト計算中の遅延応答が残らない',async()=>{
 for(const duringHash of [true,false]){
   let finish;
   const crypto={subtle:{digest:()=>new Promise(resolve=>{finish=()=>resolve(Buffer.from(manifest[a],'hex'))})}};
   const {film,requests,events,made,timers,leave}=fixture({crypto});
   film.get(a);
   if(duringHash){
     requests[0].reply();await until(()=>finish);
     leave();finish()
   }else{
     film.destroy();assert.ok(requests[0].signal.aborted);
     requests[0].reply()
   }
   await step();
   assert.equal(film.get(a),null);
   assert.equal(events.length,0);
   assert.equal(made.size,0);
   assert.equal(timers.size,0)
 }
});
