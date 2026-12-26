// Only this exact, privately distributed build can run. A file is never uploaded.
// The frame has an opaque origin and no network, cookie or ledger access.
((w)=>{
 'use strict';
 const version='044';
 const size=105311658;
 const parts=["598e3fbed5d789e185878ef2d6f77e3b7a2652271b50c9a7e6d5663b10a8d8a8", "1f9c9f57d90a4d31ab6dabb8e03b3ef0cff798d4ed322e74aab2d7b1d83ddd78", "4adc1b36e3b642ce5609d67cc7c137b0235ebe1395c901e85fa476ced27a243f", "33d289f9a2b3bf676203b52c7165aedec7fe6e1a4ada8ba383acdb055377aee2", "e7acd4fc176b6b963d115ba436123edd81b389b1e829eafef5e45c4cd47fd3c6", "e7fc42d3979802befb3d79d96df69e7838f71785152e9b08ed79420a072bf391", "e83aeb7eca453fd6cd162622c9bd28026e4dcf73ddcafcb4e67110d6fbd00ae0"];
 const piece=16777216;
 const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 async function verify(blob,progress=()=>{}){
   if(!(blob instanceof Blob)||blob.size!==size)throw Error('大阪腐種 044 のファイルを選んでください。');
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
     if(mode==='read'){
       const file=await handle.getFile();
       if(file.size===size)return file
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
 function start(frame,blob,key,onEvent){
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
       try{
         const values=[];
         for(let i=0;i<localStorage.length;i++){
           const path=localStorage.key(i);
           if(path?.startsWith(prefix)&&allowed(path.slice(prefix.length)))values.push([path.slice(prefix.length),localStorage.getItem(path)])
         }
         send({kind:'boot',blob,values})
       }catch{fail()}
     }
     if(m.kind==='save'&&allowed(m.key)){
       try{
         if(m.value===null)localStorage.removeItem(prefix+m.key);
         else if(typeof m.value==='string'&&m.value.length<=1500000)localStorage.setItem(prefix+m.key,m.value);
         else fail()
       }catch{fail()}
     }
     if(m.kind==='permission'){
       let state='prompt';
       try{state=(await navigator.permissions.query({name:'geolocation'})).state}catch{}
       if(state==='prompt'&&typeof bnPermissionOK!=='undefined'&&bnPermissionOK&&typeof bnWatchId!=='undefined'&&bnWatchId!=null)state='granted';
       send({kind:'permission',id:m.id,state})
     }
     if(m.kind==='watch')watch(m.id,m.parking===true);
     if(m.kind==='unwatch')clear(m.id);
     if(['draw','expand','error'].includes(m.kind))onEvent(m)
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
