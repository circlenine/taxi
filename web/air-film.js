// Only the exact, reviewed seven-person movie can be selected. Nothing is
// posted. Keep a browser-local copy scoped to the existing game save key.
(function(w){
'use strict';
const sha='f29bffbfdf28cb03da1b70456e30a11f1dc9e46afd0fff3a3fce14eb9940ed0e';
const size=7551564;
const order='kdsjpag', chapters=['call','fight','odd','pose','play'];
const start=chapters.map((_,i)=>i*64/24);
const seconds=64/24;
async function check(data){
 if(data?.byteLength!==size)return false;
 const sum=await w.crypto.subtle.digest('SHA-256',data);
 return Array.from(new Uint8Array(sum),n=>n.toString(16).padStart(2,'0')).join('')===sha
}
function store(key,data){
 return new Promise((resolve,reject)=>{
   const open=w.indexedDB.open('tn-air-movie-v1',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('movie');
   open.onerror=()=>reject(open.error);
   open.onblocked=()=>reject(new Error('busy'));
   open.onsuccess=()=>{
     const db=open.result;
     try{
       const tx=db.transaction('movie',data?'readwrite':'readonly'),films=tx.objectStore('movie');
       const req=data?films.put(data,key):films.get(key);
       tx.oncomplete=()=>resolve(req.result);
       tx.onabort=()=>reject(tx.error);
     }catch(e){reject(e)}finally{db.close()}
   }
 })
}
// Isolate the picture region of one tile. The review file itself is a
// normally playable MP4 containing all seven visible performances.
function frame(v,host,i){
 const size=()=>{
   const a=host.clientWidth,b=host.clientHeight;
   const scale=Math.max(a/496,b/410);
   const x=20+(i%2)*528+256,y=16+Math.floor(i/2)*492+210;
   Object.assign(v.style,{position:'absolute',objectFit:'fill',maxWidth:'none',maxHeight:'none',
     width:1080*scale+'px',height:1984*scale+'px',left:a/2-x*scale+'px',top:b/2-y*scale+'px'})
 };
 host.style.overflow='hidden';
 size();
 const resize=w.ResizeObserver&&new w.ResizeObserver(size);
 resize?.observe(host);
 return ()=>resize?.disconnect()
}
function mount(settings,root,refresh){
 const button=root.querySelector('.air-choose'),picker=root.querySelector('.air-file'),label=root.querySelector('.air-choice');
 const current=()=>!dead&&settings.current();
 let url='',dead=false,serial=0;
 function activate(data){
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));
   label.textContent='７人の動画を使用中';
   button.textContent='動画を選び直す';
   refresh()
 }
 const key=settings.key+'/air';
 const init=serial;
 store(key).then(async data=>{
   if(data&&await check(data)&&current()&&serial===init)activate(data)
 }).catch(()=>{});
 button.onclick=()=>{if(current()&&!button.disabled)picker.click()};
 picker.onchange=async()=>{
   const file=picker.files?.[0];picker.value='';
   if(!current()||!file)return;
   const n=++serial;
   button.disabled=true;
   try{
     const data=file.size===size&&await file.arrayBuffer();
     if(!await check(data)){
       if(current())label.textContent='「7人の演技集」のMP4を選んでください。';
       return
     }
     if(!current()||serial!==n)return;
     activate(data);
     try{
       await store(key,data);
       if(current())label.textContent='この端末に保存しました。次回から自動再生します。'
     }catch{if(current())label.textContent='今回は再生できます。端末への保存はできませんでした。'}
   }catch{if(current())label.textContent='動画を読み込めませんでした。'}
   finally{if(current())button.disabled=false}
 };
 function get(source){
   if(!current()||!url)return null;
   const match=/^([dskajpg])-([a-z]+)$/.exec(source);
   if(!match)return null;
   const i=order.indexOf(match[1]),chapter=chapters.indexOf(match[2]);
   if(i<0||chapter<0)return null;
   return {url,from:start[chapter],until:start[chapter]+seconds,
     frame:(v,host)=>frame(v,host,i)}
 }
 return {get,destroy(){dead=true;serial++;picker.onchange=button.onclick=null;
   if(url)URL.revokeObjectURL(url);url=''}}
}
w.TNAirFilm=Object.freeze({mount});
})(window);
