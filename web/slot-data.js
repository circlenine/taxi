// Only this exact, privately distributed build can run. A file is never uploaded.
// The frame has an opaque origin and no network, cookie or ledger access.
((w)=>{
 'use strict';
 const version='045';
 const size=105269713;
 const parts=["d0bfa8fc42bfc8602d2cb101efe8868c8f7ff343e5b6756203a5ac42d2fa670d", "7e2abbec70026586853106835ec7f6cd2670a0896b5d91181a5f7a0c3483382d", "c733d5dee6d27b871466483a3349c632d74421c968a997549b70780efca75767", "a5f4117f971c11b41cdc849d429957fc793cdc31b06275eb01a0a86429ae3871", "1dade653492e31092a5bef038ce7b6a0bc1295775a3f4e6a30995b788bc6bf7f", "f647547bf396d79cd7852c5836c1ff9c68cfa4e8ea03baf52afe992d3cdf1838", "6f10f8e974b720a6dd4f151bc639f7470ea1639ef0df9a015e5977284aa6c8a4"];
 const piece=16777216;
 const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 async function verify(blob,progress=()=>{}){
   if(!(blob instanceof Blob)||blob.size!==size)throw Error('大阪腐種 045 のファイルを選んでください。');
   for(let i=0;i<parts.length;i++){
     const bytes=await blob.slice(i*piece,(i+1)*piece).arrayBuffer();
     if(hex(await crypto.subtle.digest('SHA-256',bytes))!==parts[i])throw Error('ファイルを確認できません。本人限定ページから再取得してください。');
     progress(Math.round((i+1)*100/parts.length))
   }
   return blob
 }
 // Save one part at a time; only a complete edition gets a ready marker.
 // The previous edition stays available across an interrupted write.
 async function indexed(key,mode,blob){
   const db=await new Promise((resolve,reject)=>{
     const request=indexedDB.open('tn-cabinet',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('edition');
     request.onerror=request.onblocked=()=>reject(Error('端末の保存領域を開けません。'));
     request.onsuccess=()=>resolve(request.result)
   });
   const run=(id,action,value)=>new Promise((resolve,reject)=>{
     const tx=db.transaction('edition',action==='get'?'readonly':'readwrite');
     const shelf=tx.objectStore('edition');
     const req=action==='put'?shelf.put(value,id):shelf[action](id);
     tx.oncomplete=()=>resolve(req.result);
     tx.onabort=()=>reject(tx.error||Error('端末に保存できません。'))
   });
   const drop=async uid=>{
     for(let i=0;i<parts.length;i++)await run([key,uid,i],'delete')
   };
   try{
     const old=await run(key,'get');
     if(mode==='probe')return !!old;
     if(mode==='read'){
       if(!old)return null;
       const chunks=[];
       for(let i=0;i<parts.length;i++){
         const bytes=await run([key,old,i],'get');
         if(!bytes)return null;
         chunks.push(new Blob([bytes]))
       }
       return new Blob(chunks)
     }
     if(mode==='write'){
       const uid=crypto.randomUUID();
       try{
         for(let i=0;i<parts.length;i++){
           const chunk=await blob.slice(i*piece,(i+1)*piece).arrayBuffer();
           await run([key,uid,i],'put',chunk)
         }
         await run(key,'put',uid)
       }catch(err){await drop(uid).catch(()=>{});throw err}
     }else if(mode==='remove')await run(key,'delete');
     if(old)await drop(old).catch(()=>{})
   }finally{db.close()}
 }
 // Prefer a single file and an atomic write. This avoids putting the whole
 // package into memory on launch and avoids large IndexedDB clones on iOS.
 async function storage(key,mode,blob){
   if(!navigator.storage?.getDirectory)return indexed(key,mode,blob);
   let root,handle;
   try{
     root=await navigator.storage.getDirectory();
     const name=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)))+'.tnslot';
     if(mode==='remove'){
       await root.removeEntry(name).catch(()=>{});
       return indexed(key,mode)
     }
     handle=await root.getFileHandle(name,{create:mode==='write'});
     if(mode==='read'||mode==='probe'){
       const file=await handle.getFile();
       if(file.size===size)return mode==='probe'?true:file
     }
   }catch(e){if(e.name==='QuotaExceededError')throw e}
   if(mode==='write'&&handle?.createWritable){
     let stream;
     try{
       stream=await handle.createWritable();
       await stream.write(blob);await stream.close();return
     }catch(e){
       try{await stream?.abort()}catch{}
       if(e.name==='QuotaExceededError'||e.name==='NotAllowedError')throw e
     }
   }
   return indexed(key,mode,blob)
 }
 // This function runs entirely inside the sandbox. All file references resolve
 // to frame-owned Blob URLs which the browser releases on frame removal.
 function player(){
   'use strict';
   addEventListener('message',function accept(e){
     if(e.source!==parent||e.data!=='game-device-44'||!e.ports[0])return;
     removeEventListener('message',accept);
     const port=e.ports[0],send=message=>port.postMessage(message);
     const watches=new Map(),files=new Map(),links=new Map(),queries=new Map();
     let seq=0,started=false;
     const geo={
       watchPosition(ok,fail,options){
         const id=++seq;watches.set(id,{ok,fail});send({kind:'watch',id,parking:options?.maximumAge===0});return id
       },
       clearWatch(id){watches.delete(id);send({kind:'unwatch',id})}
     };
     const permissions={query(){return new Promise(resolve=>{
       const id=++seq;queries.set(id,resolve);send({kind:'permission',id})
     })}};
     function asset(path){
       if(typeof path!=='string'||/^(blob:|data:)/.test(path))return path;
       const key=path.split('?')[0].replace(/^\.\//,'');
       if(!files.has(key))return path;
       if(!links.has(key))links.set(key,URL.createObjectURL(files.get(key)));
       return links.get(key)
     }
     const byId=id=>document.getElementById(id);
     function report(){
       if(!started)return;
       send({kind:'draw',room:Number(document.body.dataset.room33||0)})
     }
     function connect(){
       const watch=new MutationObserver(report);
       watch.observe(document.body,{attributes:true,attributeFilter:['data-room33']});
       function ready(){
         if(!byId('lcd')?.getAttribute('aria-label')||byId('reels')?.getAttribute('aria-label')==='回転するリール'||!byId('modes33')?.children.length||!byId('miniLever')?.offsetWidth)return requestAnimationFrame(ready);
         if(byId('save').textContent){send({kind:'error'});return}
         requestAnimationFrame(()=>{started=true;report()})
       }
       ready()
     }
     async function boot({blob,values}){
       const head=await blob.slice(0,8).arrayBuffer();
       const end=8+new DataView(head).getUint32(4,true);
       let offset=end;
       const types={webp:'image/webp',mp3:'audio/mpeg',woff:'font/woff',js:'text/javascript',html:'text/html'};
       for(const [path,size] of JSON.parse(await blob.slice(8,end).text())){
         files.set(path,blob.slice(offset,offset+size,types[path.split('.').pop()]||'application/octet-stream'));offset+=size
       }
       const html=(await files.get('game.html').text()).replace(/@@([^@]+)@@/g,(_,path)=>asset(path));
       const state=new Map(values);
       const storage={getItem:k=>state.get(k)??null,setItem(k,v){
         state.set(k,String(v));send({kind:'save',key:k,value:String(v)})
       },removeItem(k){state.delete(k);send({kind:'save',key:k,value:null})}};
       window.GameDevice44={storage,geo,device:{geolocation:geo,permissions},asset,connect,send,face:id=>asset(window.Cast39.fileFor(id))};
       const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
       Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(url){src.set.call(this,asset(url))}});
       const get=window.fetch.bind(window);
       window.fetch=(u,options)=>get(asset(u),options);
       document.open();
       document.write(html);
       document.close();
       addEventListener('error',event=>{if(event.error)send({kind:'error'})})
     }
     port.onmessage=({data:m})=>{
       if(m.kind==='boot'&&!files.size)boot(m).catch(()=>send({kind:'error'}));
       if(m.kind==='permission'){queries.get(m.id)?.({state:m.state});queries.delete(m.id)}
       if(m.kind==='geo')watches.get(m.id)?.[m.error?'fail':'ok']?.(m.error?{code:m.error}:m.position);
       if(m.kind==='wearAndDrive'&&started&&document.body.dataset.room33==='1'){
         const save=byId('rooms33')?.querySelector('button[data-action="cruise"]');
         if(save?.disabled)send({kind:'fitting'});
         else save?.click()
       }
       if(m.kind==='view'&&started&&[0,1,2,3,4].includes(m.room))byId('modes33').children[m.room]?.click();
       if(m.kind==='ping')report();
       if(m.kind==='zoom'&&started){
         document.body.classList.toggle('mini',!m.full);
         document.body.classList.toggle('expanded',m.full);
         byId('scope')?.setAttribute('aria-label',m.full?'元の大きさに戻す':'最大化');
         dispatchEvent(new Event('resize'))
       }
     };
     send({kind:'init'})
   })
 }
 const rules="default-src 'none'; img-src blob: data:; media-src blob:; font-src blob:; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; connect-src blob:; form-action 'none'; base-uri 'none'; frame-src 'none'";
 const frameSource='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+rules+'"><script>('+player.toString()+')()<\/script>';
 const allowed=k=>typeof k==='string'&&/^(tn\.ng\.private\.v[69]|bg\.kaito\.head\.v1|bg\.story21\.[\w.-]{1,110})$/.test(k);
 // Keep a consistent in-memory snapshot after a storage failure. Never merge
 // a partial save with a different profile or with a newly reopened page.
 let volatile=null;
 function start(frame,blob,key,onEvent){
   if(volatile?.key!==key)volatile=null;
   const progress=volatile?.progress||new Map();
   function sessionOnly(){
     volatile={key,progress};onEvent({kind:'volatile'})
   }
   const channel=new MessageChannel(),port=channel.port1;
   const watchers=new Map();
   let begun=false,closed=false;
   const send=m=>{if(!closed)port.postMessage(m)};
   function clear(id){
     if(watchers.has(id)){watchers.get(id)();watchers.delete(id)}
   }
   function fail(){onEvent({kind:'error'})}
   function watch(id,parking){
     if(!Number.isSafeInteger(id)||watchers.has(id)||watchers.size>=2)return;
     const error=e=>send({kind:'geo',id,error:e?.code||2});
     if(!navigator.geolocation)return error();
     // Reuse the existing weather watch for the background. A manual parking
     // check, by contrast, needs fresh high-accuracy fixes and the speed.
     if(!parking&&typeof bnPermissionOK!=='undefined'&&bnPermissionOK&&typeof bnWatchId!=='undefined'&&bnWatchId!=null){
       let seen=0;
       const reuse=()=>{
         if(!bnPermissionOK){clear(id);error({code:1});return}
         if(!bnPos||bnPosAt===seen||Date.now()-bnPosAt>30000)return;
         seen=bnPosAt;
         send({kind:'geo',id,position:{timestamp:seen,coords:{latitude:bnPos.la,longitude:bnPos.lo,accuracy:bnPosAcc}}})
       };
       const timer=setInterval(reuse,1000);
       watchers.set(id,()=>clearInterval(timer));reuse();return
     }
     try{
       const token=navigator.geolocation.watchPosition(p=>{
         if(!watchers.has(id)||closed)return;
         const {latitude,longitude,accuracy,speed}=p.coords;
         send({kind:'geo',id,position:{coords:{latitude,longitude,accuracy,speed},timestamp:p.timestamp}})
       },error,{maximumAge:parking?0:6000,timeout:15000,enableHighAccuracy:true});
       watchers.set(id,()=>navigator.geolocation.clearWatch(token))
     }catch{error({code:1})}
   }
   const prefix=key+'/';
   port.onmessage=async({data:m})=>{
     if(closed||!m)return;
     if(m.kind==='init'&&!begun){
       begun=true;
       if(volatile?.key===key)sessionOnly();
       else try{
         for(let i=0;i<localStorage.length;i++){
           const path=localStorage.key(i);
           if(path?.startsWith(prefix)&&allowed(path.slice(prefix.length))){
             const value=localStorage.getItem(path);
             if(value!==null)progress.set(path.slice(prefix.length),value)
           }
         }
       }catch{sessionOnly()}
       send({kind:'boot',blob,values:[...progress]})
     }
     if(begun&&m.kind==='save'&&allowed(m.key)){
       if(m.value===null)progress.delete(m.key);
       else if(typeof m.value==='string'&&m.value.length<=1500000)progress.set(m.key,m.value);
       else return fail();
       if(volatile?.key!==key)try{
         if(m.value===null)localStorage.removeItem(prefix+m.key);
         else localStorage.setItem(prefix+m.key,m.value)
       }catch{sessionOnly()}
     }
     if(m.kind==='permission'){
       let state='prompt';
       try{state=(await navigator.permissions.query({name:'geolocation'})).state}catch{}
       if(state==='prompt'&&typeof bnPermissionOK!=='undefined'&&bnPermissionOK&&typeof bnWatchId!=='undefined'&&bnWatchId!=null)state='granted';
       send({kind:'permission',id:m.id,state})
     }
     if(m.kind==='watch')watch(m.id,m.parking===true);
     if(m.kind==='unwatch')clear(m.id);
     if(['draw','expand','error','fitting'].includes(m.kind))onEvent(m)
   };
   frame.setAttribute('sandbox','allow-scripts allow-downloads');
   frame.setAttribute('allow','autoplay');
   frame.addEventListener('load',()=>{
     // Opaque srcdoc has no target origin. Transfer only the private port at load.
     if(!closed)frame.contentWindow.postMessage('game-device-44','*',[channel.port2])
   },{once:true});
   frame.srcdoc=frameSource;
   return {send,close(){closed=true;port.close();for(const id of watchers.keys())clear(id)}}
 }
 w.TNSlotData=Object.freeze({version,storage,verify,start});
})(window);
