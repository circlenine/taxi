// Session-only, on-demand playback. The signed-in app client applies the
// normal member policy; only bytes matching the reviewed build can play.
(function(w){
'use strict';
const MAX_ENCODED=2800000, BUDGET=24*1024*1024;
async function verified(row,key,sha){
 if(row?.clip_key!==key||row.sha!==sha)return null;
 if(typeof row.payload!=='string'||row.payload.length>MAX_ENCODED)return null;
 const encoded=row.payload.replace(/[\r\n]/g,'');
 if(encoded.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return null;
 const raw=w.atob(encoded),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const hash=await w.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===sha?bytes:null
}
function mount(settings,root,refresh){
 const client=settings?.client||(typeof db!=='undefined'?db:null),manifest=w.TNAirManifest;
 if(!client?.from||!settings?.current?.()||!manifest||!Object.isFrozen(manifest)||
    !w.crypto?.subtle||!w.URL?.createObjectURL||!w.AbortController)return null;
 const label=root.querySelector('.air-choice');
 const cache=new Map(),jobs=new Map(),blocked=new Map();
 let dead=false,wanted=null,pendingError=null,bytes=0,denied=false;
 const known=key=>typeof key==='string'&&/^[dskajpg]-[a-z0-9]+-[a-z0-9]+$/.test(key)&&
   Object.prototype.hasOwnProperty.call(manifest,key)&&typeof manifest[key]==='string'&&
   /^[a-f0-9]{64}$/.test(manifest[key]);
 const status=text=>{if(label&&label.textContent!==text)label.textContent=text};
 status('動画は必要な場面だけ自動で読み込みます。');
 function cancel(job){
   jobs.delete(job.key);
   job.stop?.()
 }
 function release(key){
   const entry=cache.get(key);
   w.URL.revokeObjectURL(entry.cut.url);
   bytes-=entry.size;
   cache.delete(key)
 }
 function clear(){
   for(const job of jobs.values())cancel(job);
   for(const key of cache.keys())release(key);
   blocked.clear()
 }
 function destroy(){
   if(dead)return;
   dead=true;wanted=pendingError=null;
   clear()
 }
 function current(){
   if(!dead&&!settings.current())destroy();
   return !dead
 }
 function cached(key){
   const entry=cache.get(key);
   if(!entry)return null;
   cache.delete(key);cache.set(key,entry);
   return entry.cut
 }
 // Only the still-requested shot wakes the player. Prefetch or an old
 // response must never move the card, reset the timer or change the actor.
 function failed(key){
   if(!key||wanted!==key||pendingError===key)return;
   pendingError=key;
   // Even a previously failed key must wake a newly mounted player, after
   // it has installed its waiting callback. Coalesce same-tick requests.
   Promise.resolve().then(()=>{
     if(!current()||pendingError!==key)return;
     status(denied?'動画を表示できません。通知はそのまま読めます。':
       '動画を読み込めませんでした。通知はそのまま読めます。');
     try{refresh(key,'failed')}finally{if(pendingError===key)pendingError=null}
   })
 }
 const active=job=>current()&&jobs.get(job.key)===job;
 async function request(job){
   const ctrl=new w.AbortController();
   let timer;
   try{
     let q=client.from('tn_air_clips').select('clip_key,sha,payload')
       .eq('clip_key',job.key).eq('sha',manifest[job.key]);
     if(q.abortSignal)q=q.abortSignal(ctrl.signal);
     const timeout=new Promise(resolve=>{
       job.stop=()=>{ctrl.abort();resolve({error:true,status:408})};
       timer=w.setTimeout(job.stop,8000)
     });
     return await Promise.race([q.maybeSingle(),timeout])
   }catch(error){return {error,status:error?.status||0}}
   finally{w.clearTimeout(timer);job.stop=null}
 }
 async function read(job){
   const key=job.key;
   for(let attempt=0;attempt<2;attempt++){
     const result=await request(job);
     if(!active(job))return null;
     if(!result.error)return verified(result.data,key,manifest[key]);
     const code=+(result.status||result.error.status||0);
     if(code===401||code===403||['42501','PGRST301','PGRST303'].includes(result.error.code)){
       denied=true;
       clear();
       failed(wanted);
       return null
     }
     if(attempt||key!==wanted||w.navigator?.onLine===false||
        (code&&code!==408&&code<500))return null;
     await new Promise(resolve=>{
       const id=w.setTimeout(resolve,750);
       job.stop=()=>{w.clearTimeout(id);resolve()}
     });
     if(!active(job)||wanted!==key)return null
   }
 }
 function load(key){
   if(jobs.has(key))return jobs.get(key).promise;
   if(jobs.size>=2)cancel(jobs.values().next().value);
   const job={key};
   jobs.set(key,job);
   job.promise=read(job).catch(()=>null).then(data=>{
     if(!active(job))return null;
     jobs.delete(key);
     let cut=null;
     if(data){
       try{
         const blob=new w.Blob([data],{type:'video/mp4'});
         cut=Object.freeze({url:w.URL.createObjectURL(blob)});
         cache.set(key,{cut,size:blob.size});bytes+=blob.size;
         for(const old of cache.keys()){
           if(bytes<=BUDGET)break;
           if(old!==wanted&&old!==key)release(old)
         }
       }catch{}
     }
     if(!cut){
       blocked.set(key,Date.now()+60000);
       failed(key)
     }else{
       blocked.delete(key);
       if(wanted===key){
         status('動画は自動で再生されます。');
         refresh(key)
       }
     }
     return cut
   });
   return job.promise
 }
 function get(key){
   if(!current())return null;
   if(wanted!==key)pendingError=null;
   wanted=key;
   if(!key)return null;
   if(!known(key)||denied||blocked.get(key)>Date.now()){
     failed(key);
     return null
   }
   const hit=cached(key);
   if(hit){status('動画は自動で再生されます。');return hit}
   pendingError=null;
   status('動画を読み込んでいます…');
   load(key);
   return null
 }
 async function prefetch(key){
   if(!current()||!known(key)||denied)return null;
   const hit=cached(key);
   if(hit)return hit;
   if(jobs.has(key))return jobs.get(key).promise;
   const link=w.navigator?.connection;
   if(jobs.size||blocked.get(key)>Date.now()||w.document?.hidden||
      w.navigator?.onLine===false||link?.saveData||/2g$/.test(link?.effectiveType))return null;
   return load(key)
 }
 function retry(key){
   if(!current()||!key)return null;
   pendingError=null;
   blocked.delete(key);
   return get(key)
 }
 return {get,prefetch,retry,destroy,get denied(){return denied}}
}
w.TNAirFilm=Object.freeze({mount});
})(window);
