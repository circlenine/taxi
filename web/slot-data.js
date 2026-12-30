// Only pinned private builds can run. The old pins are for local recovery only. A file is never uploaded.
// The frame has an opaque origin and no network, cookie or ledger access.
((w)=>{
 'use strict';
 const version='040';
 const illustrated=w.document?.documentElement?.dataset?.slot==='illustrated';
 const reusableSize=108422672;
 const deltaSize=1563299;
 const size=96679632;
 const parts=["0ccb2bb3b05363e252b6f426809b6e258e040fa6994eb8f87cfed0b0f5eb19c5","964aef627f9d65feb048f746bcb1f39f2743fd8aa991bdb232adfb46751f2a22","fd2790f67df5d82ac059a85787e5cfd1f9ecc7fdb89f33d79a8ce90e0084eb8c","8526554c2562ed9b2a30f166ee687df4dc097b0d4635b30419db426f8e36f42e","ec6853ec72c3010e1ac9ed1085780b141bd97985139efb89d6007c4ed9d5d55c","a3dbf45c8f898b48836827f4ff537aeb3076d2e7fa4a7a17a30142b050b92434"];
 const legacySize=105694801;
 const legacyParts=["f217ed5f470c50313dccf482ccf27a872df391d14b6c25480c8e4a6fa1848ece","98c8920633846214f731e69f08059b3c884cb9b7ec1fb03a4969fb191c17f41a","96f135ce9ea51fba34b4f659a338ad41786377e7be4fd8e3ef98341f81018a6d","36f04919ce44b324ac198d4ecb947f0d2c9aa957c887d08425330e159c99e0e0","ef0cd4922613632234ae28ea5ad0038719ddde60da8337d358b05ea415ad94de","c30628b3017d46cfdef1e41a4561afbe225f56285653fa12242de438ab466af2","ff4d3ec02dc3d3d399bbe2abe76121692632bbe91e5fb13f28439241936d4c73"];
 const olderBuilds=[{"size":108422672,"parts":["e8f9d5d503e9898b8a56dd2c19c7a06903c1b1747047a6e47965afd33880ab26","4bd443f6c7b33e8cac88a512ff532b631010b8eea7703a217f9566c94f2dfb6b","eabe514fb9a4a20cc248cfd5e3f20cf05fa5d4439dd92d92737bd576d4a9dc74","3b8f441377a9ab78f610aa4a0a967e95fa8dec82acde73721c10f7e0ccec7c6b","743fc949c43c77fbdd631f72911507b98f33193ee262ba4a1c6ce473b3ec7e67","aa5c66831b9f8fa65845b3dc5a6b91082522e6227f1dc3f2ce111680fa78580a","bc41a45040d920cad1434192ac725d74ab59737c56da7312dcdf187a482adb9c"]},{"size":105722560,"parts":["c95e4932f292823e69933c2116c0af1938cf7d0c6b7ac9bcaf2836650f795e5a","be872c81c28e545ce02477cb9c515f8d2f2659713102925d6f95fcbafff88fa2","d97dce156836965ed74f5c1351eb96b497527fa4f2317a060ca18e4abded7eb8","69ee0f2a7f4a0bfd7d288039797fd2af6d2f737b1eace5f5370c4ec8335a25d5","8028f35fb62a1262113e400a75cca8c3c4f7905c791296d39a546c55eb9bfe7b","b4a9e67d3e83aa79eee19a589569c650d674d3aef20b2fed534a0e2b0bc04e30","118628641a1629e00b235eed68a1f5b8db0c9996c6c8f6d18c86e5b7506acac6"]},{"size":105311658,"parts":["598e3fbed5d789e185878ef2d6f77e3b7a2652271b50c9a7e6d5663b10a8d8a8","1f9c9f57d90a4d31ab6dabb8e03b3ef0cff798d4ed322e74aab2d7b1d83ddd78","4adc1b36e3b642ce5609d67cc7c137b0235ebe1395c901e85fa476ced27a243f","33d289f9a2b3bf676203b52c7165aedec7fe6e1a4ada8ba383acdb055377aee2","e7acd4fc176b6b963d115ba436123edd81b389b1e829eafef5e45c4cd47fd3c6","e7fc42d3979802befb3d79d96df69e7838f71785152e9b08ed79420a072bf391","e83aeb7eca453fd6cd162622c9bd28026e4dcf73ddcafcb4e67110d6fbd00ae0"]},{"size":105269713,"parts":["d0bfa8fc42bfc8602d2cb101efe8868c8f7ff343e5b6756203a5ac42d2fa670d","7e2abbec70026586853106835ec7f6cd2670a0896b5d91181a5f7a0c3483382d","c733d5dee6d27b871466483a3349c632d74421c968a997549b70780efca75767","a5f4117f971c11b41cdc849d429957fc793cdc31b06275eb01a0a86429ae3871","1dade653492e31092a5bef038ce7b6a0bc1295775a3f4e6a30995b788bc6bf7f","f647547bf396d79cd7852c5836c1ff9c68cfa4e8ea03baf52afe992d3cdf1838","6f10f8e974b720a6dd4f151bc639f7470ea1639ef0df9a015e5977284aa6c8a4"]}];
 const prefixDigest='b96ecd8c47674c0ca3d91955567aaabb1cddd83bb1c083852b7e72d44149cb0e';
 // Use only assets present in the verified previous edition. The target index
 // is authenticated before parsing. The result is checked again as a whole
 // before persisting or starting, including all of the old asset ranges.
 async function reconstruct(prefix,previous){
   if(prefix.size!==deltaSize||previous.size!==reusableSize)throw Error('差分を確認できません。');
   const digest=hex(await crypto.subtle.digest('SHA-256',await prefix.arrayBuffer()));
   if(digest!==prefixDigest)throw Error('差分が一致しません。');
   async function index(blob){
     const end=8+new DataView(await blob.slice(0,8).arrayBuffer()).getUint32(4,true);
     return {end,items:JSON.parse(await blob.slice(8,end).text())}
   }
   const source=await index(previous),target=await index(prefix),files=new Map();
   let cursor=source.end;
   for(const [name,len] of source.items){
     files.set(name,previous.slice(cursor,cursor+len));cursor+=len
   }
   if(cursor!==previous.size)throw Error('元データを確認できません。');
   const parts=[prefix];cursor=target.end;
   for(const [name,len] of target.items){
     if(cursor>=prefix.size){
       const part=files.get(name);
       if(part?.size!==len)throw Error('必要な素材がありません。');
       parts.push(part)
     }else if(cursor+len>prefix.size)throw Error('差分の長さが違います。');
     cursor+=len
   }
   if(cursor!==size)throw Error('データが不足しています。');
   return new Blob(parts)
 }
 const piece=16777216;
 const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 const verify=(blob,progress)=>check(blob,size,parts,progress);
 const localBuilds=()=>[{size:legacySize,parts:legacyParts},...olderBuilds];
 // A verified local installation supplies the media. Only source edits are
 // distributed with the page. Never store a derived build over the original.
 const checkedLegacy=new WeakSet();
 async function verifyLegacy(blob){
   const pin=localBuilds().find(b=>b.size===blob?.size);
   if(!pin)throw Error('未確認のゲームデータです。');
   await check(blob,pin.size,pin.parts);
   checkedLegacy.add(blob);
   return blob
 }
 const restoreVersions={105311658:'44',105269713:'45',105694801:'46old',105722560:'46',108422672:'47'};
 // Pin the complete 040 file list and every executable byte independently
 // of the edit table. The three intermediate builds need their own anchors
 // for the six illustrated character sheets included on those devices.
 const originalScripts='0018e886437bf8c5c9aa1f25d6daa7b37dbf7cb935df07ae99d6d63c2077b894';
 const fitScripts={
   '45':'935a03722f85d5cceac04515adc57a12ba0d2fd7f64efe3f5fd891a0164b92a1',
   '46old':'f1c05e1987f00de0ac4f93de50d27279fc7cd9555449d4a9763c82fb1f54f700',
   '46':'7fc9ccf46c8f5ddbbd0b0933d433a071658ef0d34e0b32fcb09e6c3b51b5a2ff'
 };
 async function fingerprint(value){
   const bytes=await new Blob([JSON.stringify(value)]).arrayBuffer();
   return hex(await crypto.subtle.digest('SHA-256',bytes))
 }
 // A dropped script request must not strand a valid installation. Retry
 // just the versioned, same-origin repair code, never a user-supplied URL.
 let repairLoad;
 async function loadRepairCode(){
   if(w.TNRestore040||navigator.onLine===false)return;
   if(repairLoad)return repairLoad;
   const path=w.document?.querySelector?.('script[src^="slot-restore.js?v="]')?.getAttribute('src');
   if(!/^slot-restore\.js\?v=[a-f0-9]{12}$/.test(path))return;
   repairLoad=new Promise(resolve=>{
     const node=w.document.createElement('script');
     const finish=()=>{clearTimeout(timer);node.remove();resolve()};
     const timer=setTimeout(finish,8000);
     node.onload=node.onerror=finish;
     node.src=w.location.origin+'/'+path;
     w.document.head.append(node)
   }).finally(()=>{repairLoad=null});
   return repairLoad
 }
 async function restoreIllustrated(blob){
   if(!illustrated||!checkedLegacy.has(blob))throw Error('未確認の保存データです。');
   const release=restoreVersions[blob.size];
   if(!release)return null;
   if(!w.TNRestore040)await loadRepairCode();
   if(!w.TNRestore040)throw Error('復元用のデータを読み込めません。');
   const edit=w.TNRestore040(release);
   const head=await blob.slice(0,8).arrayBuffer();
   if(String.fromCharCode(...new Uint8Array(head,0,4))!=='TN'+release.slice(0,2))throw Error('保存版が一致しません。');
   const end=8+new DataView(head).getUint32(4,true);
   let offset=end;
   const files=new Map();
   for(const [path,length] of JSON.parse(await blob.slice(8,end).text())){
     const start=offset;offset+=length;
     if(/^(?:_046_|cine41\/|dub\/mir44|cast39\/cabin46|(?:windshield|rush41|context45|side45|continuation45|cue45)\.js$)/.test(path))continue;
     const name=path==='mix/skyline41.mp3'?'mix/fanfare25.mp3':
       path.replace(/^cast39\/([dsaj])4[56]\.webp$/,'cast39/$1.webp').replace('cast39/k45.webp','cast39/k40.webp');
     if(files.has(name))throw Error('素材名が重複しています。');
     files.set(name,blob.slice(start,offset))
   }
   const paths=[...files.keys()].sort();
   if(offset!==blob.size||await fingerprint(paths)!=='32c3c80987d05df85945f0032c37b07d11cb4adc977bf2d4609d2dbfac3a9a19')
     throw Error('本編の素材を確認できません。');
   const scripts=await Promise.all(paths.filter(name=>/\.(js|html)$/.test(name)).map(async name=>{
     const source=await files.get(name).text();
     let script=edit(name,source);
     if(name==='cast39.js'&&fitScripts[release])script=source.replace(/function fileFor[^\n]+/,script.match(/function fileFor[^\n]+/)[0]);
     files.set(name,new Blob([script]));
     return [name,script]
   }));
   if(await fingerprint(scripts)!==(fitScripts[release]||originalScripts))throw Error('復元した本編を確認できません。');
   const index=new Blob([JSON.stringify(paths.map(name=>[name,files.get(name).size]))]);
   const signature=new Uint8Array([84,78,52,48,0,0,0,0]);
   new DataView(signature.buffer).setUint32(4,index.size,true);
   return new Blob([signature,index,...paths.map(name=>files.get(name))])
 }
 async function check(blob,size,parts,progress=()=>{}){
   if(!(blob instanceof Blob)||blob.size!==size)throw Error('TA卍I NOTE 040 のデータを最後まで読み込めませんでした。');
   for(let i=0;i<parts.length;i++){
     const bytes=await blob.slice(i*piece,(i+1)*piece).arrayBuffer();
     if(hex(await crypto.subtle.digest('SHA-256',bytes))!==parts[i])throw Error('ゲームデータを確認できませんでした。もう一度お試しください。');
     progress(Math.round((i+1)*100/parts.length))
   }
   return blob
 }
 // Save one part at a time; only a complete edition gets a ready marker.
 // The previous edition stays available across an interrupted write.
 async function indexed(key,mode,blob){
   const db=await new Promise((resolve,reject)=>{
     const request=indexedDB.open('tn-cabinet',1);
     let abandoned=false;
     const fail=()=>{
       abandoned=true;
       clearTimeout(timeout);
       reject(Error('端末の保存領域を開けません。'))
     };
     // A blocked request may still succeed after another page closes.
     // Release a late connection rather than keeping the database open.
     const timeout=setTimeout(fail,12000);
     request.onupgradeneeded=()=>request.result.createObjectStore('edition');
     request.onerror=request.onblocked=fail;
     request.onsuccess=()=>{
       clearTimeout(timeout);
       if(abandoned)request.result.close();
       else resolve(request.result)
     }
   });
   const run=(id,action,value)=>new Promise((resolve,reject)=>{
     const tx=db.transaction('edition',action==='get'?'readonly':'readwrite');
     const shelf=tx.objectStore('edition');
     const req=action==='put'?shelf.put(value,id):shelf[action](id);
     const timeout=setTimeout(()=>{
       try{tx.abort()}catch{}
       reject(Error('端末の保存領域が応答しません。'))
     },15000);
     tx.oncomplete=()=>{clearTimeout(timeout);resolve(req.result)};
     tx.onabort=()=>{clearTimeout(timeout);reject(tx.error||Error('端末に保存できません。'))}
   });
   const count=Math.max(parts.length,...localBuilds().map(b=>b.parts.length));
   const mediaSize=key.endsWith('/cast75')?storySize:key.endsWith('/cast74')?priorStorySize:
     key.endsWith('/cast73')?castSize:key.endsWith('/film72')?counterSize:key.endsWith('/film71')?strideSize:key.endsWith('/film70')?leadSize:key.endsWith('/film69')?actionSize:
     key.endsWith('/film66')?filmSize:key.endsWith('/sheets45')?gallerySize:0;
   const drop=async uid=>{
     for(let i=0;i<count;i++)await run([key,uid,i],'delete')
   };
   try{
     const old=await run(key,'get');
     if(mode==='probe')return !!old;
     if(mode==='read'){
       if(!old)return null;
       const chunks=[];
       for(let i=0;i<count;i++){
         const bytes=await run([key,old,i],'get');
         if(!bytes)break;
         chunks.push(new Blob([bytes]))
       }
       const saved=new Blob(chunks);
       // The caller verifies both size and digest before starting a stored game.
       if(mediaSize)return saved.size===mediaSize?saved:null;
       return chunks.length===parts.length||localBuilds().some(b=>b.parts.length===chunks.length)?saved:null
     }
     if(mode==='write'){
       const uid=crypto.randomUUID();
       try{
         const total=mediaSize?Math.ceil(mediaSize/piece):parts.length;
         for(let i=0;i<total;i++){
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
 const otherCopy=new WeakMap();
 async function alternate(key,failed){
   const found=otherCopy.get(failed);
   if(!found||found.key!==key)return null;
   otherCopy.delete(failed);
   return found.saved||indexed(key,'read')
 }
 async function storage(key,mode,blob){
   let root,handle,opfsError;
   // A backgrounded mobile file handle can remain pending. Only race
   // read-only operations. Never let a late write replace the fallback.
   async function reading(job){
     if(!illustrated||mode!=='read')return job;
     let timer;
     try{
       return await Promise.race([job,new Promise((_,reject)=>{
         timer=setTimeout(()=>reject(Error('保存領域の応答がありません。')),6000)
       })])
     }finally{clearTimeout(timer)}
   }
   try{
     if(!navigator.storage?.getDirectory)return indexed(key,mode,blob);
     root=await reading(navigator.storage.getDirectory());
     const name=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)))+'.tnslot';
     if(mode==='remove'){
       await root.removeEntry(name).catch(()=>{});
       return indexed(key,mode)
     }
     handle=await reading(root.getFileHandle(name,{create:mode==='write'}));
     if(mode==='read'||mode==='probe'){
       const file=await reading(handle.getFile());
       if(illustrated&&mode==='read'&&file.size===size)otherCopy.set(file,{key});
       if(file.size===size)return mode==='probe'?true:file;
       if(localBuilds().some(b=>b.size===file.size)){
         if(mode==='probe')return true;
         // An OPFS write can fail while IndexedDB successfully saved the upgrade.
         const newer=await indexed(key,'read').catch(()=>null);
         if(illustrated&&newer){
           if(newer.size===size)otherCopy.set(newer,{key,saved:file});
           else otherCopy.set(file,{key,saved:newer})
         }
         return newer?.size===size?newer:file
       }
     }
   }catch(e){opfsError=e}
   if(mode==='write'&&handle?.createWritable){
     let stream;
     try{
       stream=await handle.createWritable();
       await stream.write(blob);await stream.close();return
     }catch(e){
       try{await stream?.abort()}catch{}
       opfsError=e
     }
   }
   // Directory access does not imply writable file support. Try the
   // independent IndexedDB API before falling back to tab-only playback.
   if(opfsError && typeof indexedDB==='undefined')throw opfsError;
   return indexed(key,mode,blob)
 }
 // Only these six exposures, in this order, may override another edition.
 // The 045 offsets also allow a verified, local-first intro without opening
 // or executing a script from an unverified package.
 const sheetSpec=[
   ['d',42110238,510046],['s45',44482502,470680],['k45',43342906,486684],
   ['a45',41001470,537838],['j',42976306,366600],['p',43829590,652912]
 ];
 const strideSize=23372039;
 const castSize=6213891;
 const priorStorySize=castSize+476854;
 const priorStoryTag='a24e544a0f911dc7b2dc608f5a20046e4eced5f829aa1c24cd440f39357529b3';
 const storySize=castSize+1507694;
 const storyTag='d5580f92dbc589e0cc2c9320cae0f1d2ee8a30ab1f81e3f086c191d03142c415';
 const castTag='d1e45e7f9b5732e7c68ea4fca87c5a8e04553fe77f40e20b22230c3550d670ee';
 const counterSize=23944073;
 const counterTag='8729b1dc1bb1c6d19b59c7fc8d4bfbd19bf62ee456b669db8b03f20a644cffe1';
 const strideTag='695a93807c7e400666c15cfe89972af5d41a4bd165afbc07cbfaed72657cd18d';
 const leadSize=20075887;
 const leadTag='7358de0b4e7fad697e3540d2b2fda0c400242206b4f5b43a6070828af905e9f4';
 const actionSize=18267797;
 const actionTag='ff3ea87973bd22afe99b39c7f47c9c35396bcf0cb87f51d9aa02185f9700db7b';
 const filmSize=14977748;
 const filmTag='32b05e2e9f4f4469f0d7dc851458543a2a3308da3911b40eb55982ab56a48ace';
 async function dispatch(blob){
   const bytes=await blob.arrayBuffer();
   const expected=blob.size===castSize?castTag:blob.size===counterSize?counterTag:blob.size===strideSize?strideTag:blob.size===leadSize?leadTag:blob.size===actionSize?actionTag:filmTag;
   if(hex(await crypto.subtle.digest('SHA-256',bytes))!==expected)return null;
   const copy=new Blob([bytes]),plates={},movie66={plates},cast={movie66};
   let start=4+new DataView(bytes).getUint32(0,true);
   for(const [id,n] of JSON.parse(await copy.slice(4,start).text())){
     const part=id==='film'||id==='crew69'?new Blob([new Uint8Array(bytes,start,n)],{type:'video/mp4'}):
       copy.slice(start,start+n,'image/webp');
     if(id==='register72'&&blob.size===castSize)movie66.register72=JSON.parse(await part.text());
     else if(id==='film')movie66.clip=part;
     else if(id==='crew69')movie66.crew69=part;
     else if(id.startsWith('shot-'))plates[id.slice(5)]=part;
     else cast[id[0]]={name:'cast39/'+id+'.webp',blob:part};
     start+=n
   }
   if(copy.size===counterSize&&start===strideSize){
     plates['counter-a']=copy.slice(start,counterSize,'image/webp');
     start=counterSize
   }
   return start===copy.size?{cast,copy}:null
 }
 const gallerySize=3024760;
 const galleryTag='c9b897f68c11636291237469c4ab010e8f2b387f01f17bbb704bfccb92e94506';
 async function sheets(blob,counter){
   if(!(blob instanceof Blob))return null;
   // A single, local-only update. Verify both the complete film and its
   // unchanged cast before making any part visible to either projector.
   if(blob.size===storySize||blob.size===priorStorySize){
     const current=blob.size===storySize;
     const bytes=await blob.arrayBuffer();
     if(hex(await crypto.subtle.digest('SHA-256',bytes))!==(current?storyTag:priorStoryTag))return null;
     const copy=new Blob([bytes]),base=await dispatch(copy.slice(0,castSize));
     // Keep the six drivers available offline, but never hand an older
     // rescue performance to a screen using the new characters.
     if(!base||!current)return base;
     base.cast.movie66.plates.rescue75=copy.slice(castSize,storySize,'image/webp');
     return {cast:base.cast,copy}
   }
   if(blob.size===castSize||blob.size===counterSize)return dispatch(blob);
   if(blob.size===strideSize&&counter instanceof Blob&&counter.size===counterSize-strideSize){
     const combined=await dispatch(new Blob([blob,counter]));
     if(combined)return combined
   }
   if(blob.size===strideSize||blob.size===filmSize||blob.size===actionSize||blob.size===leadSize)return dispatch(blob);
   if(blob.size===105269713)blob=new Blob(sheetSpec.map(([,p,n])=>blob.slice(p,p+n)));
   if(blob.size!==gallerySize)return null;
   // Detach from a file handle before checking. Replacing an OPFS file
   // must not invalidate previously checked portrait slices.
   const bytes=await blob.arrayBuffer();
   if(hex(await crypto.subtle.digest('SHA-256',bytes))!==galleryTag)return null;
   let start=0;
   const copy=new Blob([bytes]);
   const cast={};
   for(const [id,,size] of sheetSpec){
     cast[id[0]]={name:'cast39/'+id+'.webp',blob:copy.slice(start,start+size,'image/webp')};
     start+=size
   }
   return {cast,copy}
 }
 async function localCast(key,blob){
   if(blob){
     if(blob.size===storySize)return indexed(key+'/cast75','write',blob);
     if(blob.size===castSize)return indexed(key+'/cast73','write',blob);
     const path=blob.size===counterSize?'/film72':blob.size===strideSize?'/film71':blob.size===leadSize?'/film70':blob.size===actionSize?'/film69':blob.size===filmSize?'/film66':'/sheets45';
     await indexed(key+path,'write',blob);return
   }
   for(const path of ['/cast75','/cast74','/cast73','/film72','/film71','/film70','/film69','/film66','/sheets45']){
     const saved=await sheets(await indexed(key+path,'read'));
     if(saved)return saved
   }
   return null
 }
 // The two cabinets consume the same action footage and fictional radio cast. Share the
 // requests across the switch into the sandbox without exposing its URL.
 const actionFiles={
   'lead-d':['action70/d.webp',254274,'de9291aeabaa1056b43dbb93c76cd6ffd5a1fe2570734532ebadaf8b0eeeda39'],
   'lead-s':['action70/s.webp',204304,'cc56598b614867458f6768b7b752adb5015069d89da8ed307fe6c93cb67b26cb'],
   'lead-k':['action70/k.webp',206906,'6006dda27ca9ef295c408397cee9730f885de95b25cadcd7c5ad3d0dc773c029'],
   'lead-a':['action70/a.webp',238292,'a240c9a87e567eefc6cd2c97e24cdddd674c70e173bba1b075e7dc9ac38839ed'],
   'lead-j':['action70/j.webp',268368,'016c5e125533bada27870d46bdf09e99627590f3a17b5992087865354b17046d'],
   'lead-p':['action70/p.webp',215412,'f14bd91623cd068f521969a83090e9a6619acef630e38131d8b6f4c2b15728e0'],
   'crew69':['action69/crew.mp4',1862427,'26c5ddf509eb4108cdc60b6f9251df756d77530ff07540c3a37136bee8400000'],
   'perform-d':['action69/d.webp',267100,'1bf1ea5ec8539f42d22affe0dae663e1b0cfe596012976630bd4f31670414a1e'],
   'perform-s':['action69/s.webp',250596,'4fa3292eaad3066f11ebc760a541cac9801c4680252696a6343fd8069f45621a'],
   'perform-k':['action69/k.webp',257170,'104283e87f26fa7cbe18845c0d69cb2f27279fbfe410132f89c9acad63b22389'],
   'perform-a':['action69/a.webp',211456,'23041f2a74f72888fa633f662ca5d5ca87f2e2334cb8d1def54f7d3ef737774b'],
   'perform-j':['action69/j.webp',266706,'3ac41606c3cfda8c5efb8e61317057e9de9b671406470c246480361ae5b817f6'],
   'perform-p':['action69/p.webp',261102,'a2f1e79e1ea08ae91a8d81765dbadd41acbc5eb0cad0311421a3b664f6cd4660'],
   dispatch:['dispatch68.webp',397186,'45f105bef2a6da0eb612f026bdf209e7b9cdf3ab944b2052267c7752644c7878'],
   breach:['action67/breach.webp',137444,'0560385055463bf877cef63d01c0d5ca9c7be8002d1c8518b07708745dc65217'],
   grab:['action67/grab.webp',125862,'d7fc845721c173bef577be99015d9e4ecc0e7c12b841eff8820dff48abf86c45'],
   double:['action67/double.webp',111758,'33f9173b7666800abcae6fd8f0336ec5be7f3cf74f5294c7b8f584e6155fbc5c'],
   door:['action67/door.webp',125890,'f414fc52bdb4fe69ce53602bd7650d72b1a4b3b3884dd5bbb0d53c6f3b7100d8'],
   key:['action67/key.webp',91364,'d925a797a237551014833e2d9df16a888322dd4a673ceeaf669faabbfb5f0d35'],
   flare:['action67/flare.webp',174538,'85b7b2d1c26d1b1d984ce64c220441812560ed83a3476c266af1721bb530416f'],
   cab:['action67/cab.webp',99102,'06f93e1af74dda604ff8bd131770b56869367f5bf000ad12ee09dae3e71de47e'],
   radio:['action67/radio.webp',120138,'89e247f87ca85c3470b019125f65b8d20c999a47b977b43fee67575ae260e813'],
   guard:['action67/guard.webp',156218,'68a7a29a9c9a543fdafa1bffb8975bdb155f93ca2feb483121c342c5b2956e9d'],
   lunge:['action67/lunge.webp',123344,'2c11338a26bf536edaad88da3c4b8928d8d9d5ef4128c1ab45d91f0930ff624d'],
   claw:['action67/claw.webp',123100,'8949ad6eea5f6a0ff71d0e8c9495cfb8ecd52d421aa90631b1af9d249d30bb52'],
   dive:['action67/dive.webp',104174,'9b31f8d3b77ada306c2234554982f16a5f51a2c46bdcc0603a259449fbf57c0c'],
   clash:['action67/clash.webp',133590,'e031152d7038909c7d726d9ebaf8481a2c58fd3a14a4e4637969058f48aeddd7'],
   riposte:['action67/riposte.webp',147896,'54985a328583487c58296c679a4beb1ec1f5b3511a5420a5a23b51e69e5553ae'],
   encounter:['encounter67.mp4',4470578,'4fba71ab3db268fbb015d4a3bfb45c6e3c47b58c9c6d12f9f3e2bbb9c0539ee6'],
   bridge:['battle67.mp4',3441057,'bc886512e70af995bb3409941433caf78705ce47c0ee2badee69520dcd00ef7c']
 };
 const pending67=new Map();
 function action67(name){
   if(!Object.hasOwn(actionFiles,name))return Promise.resolve(null);
   if(pending67.has(name))return pending67.get(name);
   const [file,size,digest]=actionFiles[name];
   const job=(async()=>{
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),22000);
     try{
       const r=await fetch('film/'+file,{signal:controller.signal,credentials:'omit',redirect:'error'});
       if(!r.ok||Number(r.headers.get('content-length'))>size)return null;
       const data=await r.blob();
       if(data.size!==size||hex(await crypto.subtle.digest('SHA-256',await data.arrayBuffer()))!==digest)return null;
       return data.slice(0,size,file.endsWith('.webp')?'image/webp':'video/mp4')
     }catch{return null}finally{clearTimeout(timer)}
   })();
   pending67.set(name,job);
   job.then(clip=>{if(!clip)pending67.delete(name)});
   return job
 }
 // The sandbox only projects blobs verified by the parent above.
 function player(art,guide,foil,layout,regulars,fitKaito,ponAccess,ensemble,sound,legacy59,controls,flight,jackpot,wardrobe,cinema,street,miniatures,cabArt,illustrated,illustratedFit,program,meter){
   'use strict';
   window.TNCabArt=cabArt;
   window.TNCabStreet=street;
   window.TNCabGames=miniatures;
   // Keep the original ordered Osaka story, its choices, shuffled highlights
   // and jackpot. Only the optional sixth route extends the cast list.
   function chapter040(raw,name){
     if(name==='brand36.js')return "window.Brand36={mark:''}";
     if(name==='kaito-photo.js')return 'window.KaitoPhoto={init(){},face:()=>null,open(){}}';
     // In the shared bowl scene there is no individual lead. The same
     // two-tap prompt is also used in the optional character routes.
     if(name==='lead-art.js')raw=raw
       .replace('color=hero.color;', "color=hero?.color||'#ffda88';")
       .replace('label=labels[hero.id];',"label=labels[hero?.id]||'二回、合図を返せ';");
     // Program32 constructs its original five-route deck at script load.
     // Register the sixth selectable lead only after it has built the deck.
     if(name==='prologue32.js')raw='window.TNSix.addRoute(window);\n'+raw
       .replace('if(document.hidden||!inView)', 'if(root.GameDevice44?.town||document.hidden||!inView)')
       .replace(/'<div class="line36" id="logo36">'.*?'<\/div>'/,"'<p class=\"line36 call36\">腐種（ブール）</p>'")
       .replace('その名を、大阪腐種(OSAKA BOOHOUL)','その名を、腐種（ブール）');
     if(name==='movie33.js')raw=raw.replace(/function insert\(c,s,m,h\)\{[\s\S]*?\n\}/,'function insert(){}');
     if(name==='screen23.js')raw=raw.replace(/const cast='dskajp',index=cast.indexOf\(lead\);const ids=.*?;/,
       "const ids=[lead==='d'?'s':'d',lead,lead==='j'?'k':'j'];")
       // Combat23 already applies worn gear to every pose. Do not cover
       // that animation with a separate head shot in a winning panel.
       .replace('if(!root.Movie33?.portrait(c,ids[i],',"if(ids[i]!=='p'||!root.Movie33?.portrait(c,ids[i],");
     if(name==='game.html')raw=raw.replace('</head>','<style>.photoLink,[data-act=photo]{display:none!important}</style></head>');
     if(name==='game.js')raw=raw
       .replace('worn(id,play){','worn(id,play){if(!play)return;')
       .replace('const narrative=plan.serial25', "body.dataset.chapter040=plan.serial25?String(plan.index25+1):'';const narrative=plan.serial25")
       .replace("if(h)chip.style.setProperty","chip.classList.toggle('pon56',h?.id==='p');if(h)chip.style.setProperty")
       .replace("id==='k'?'カイトモードで遊ぶ'","id==='p'?'ポンコツモードで遊ぶ':id==='k'?'カイトモードで遊ぶ'")
       .replace('5人の物語','6人の物語')
       .replace('if(Shinchi34.offer(draw))',"if(mainHero?.id==='p')return null;if(Shinchi34.offer(draw))")
       .replace("if(p.stand34)Curb34.warm(p);","$&if(p.hero==='p')Gold37.warm('p');")
       // Only a settled chapter advances this bookmark.
       .replace('function boot32(){',`function remember040(){
 record('illustrated.sequence',JSON.stringify([seq,memories]))
}
function resume040(){
 try{
  const [at,choices]=JSON.parse(record('illustrated.sequence'));
  if(!Number.isInteger(at)||at<0||at>=Osaka.order.length||!choices||typeof choices!=='object')return;
  seq=at;memories={};
  for(const ep of Osaka.order)if(choices[ep]===0||choices[ep]===1)memories[ep]=choices[ep]
 }catch{}
}
function boot32(){`)
       .replace("if(!mainHero&&!cab23&&!duelLink&&!qs21.has('scene')&&qs21.get('mode')!=='start')mix32=Program32.create(record);",
         "if(!mainHero&&!cab23&&!duelLink&&!qs21.has('scene')&&qs21.get('mode')!=='start')resume040();")
       .replace('if(p.serial25){seq=(p.index25+1)%Osaka.order.length}',
         'if(p.serial25){seq=(p.index25+1)%Osaka.order.length;remember040()}')
       .replace('autoPool=S.base();seq=0;memories={};','autoPool=S.base();seq=0;memories={};remember040();');
     return raw.replaceAll('大阪腐種　OSAKA BOOHOUL','').replaceAll('大阪腐種(OSAKA BOOHOUL)','腐種（ブール）')
       .replaceAll('大阪腐種','TA卍I NOTE').replaceAll('OSAKA BOOHOUL','').replaceAll('ふしゅ','ブール')
   }
   // Installed inside the game's own closure. The result is consumed by
   // one regular spin in the same mode. A rehearsal, guaranteed rematch
   // or saved RUSH cannot spend it. Settlement stays with the reel engine.
   function roadRounds74(){
     const device=window.GameDevice44;
     const verdict=['',''];
     const mode=()=>manual?1:0;
     const pending=()=>verdict[mode()];
     const rush=()=>typeof currentRush41==='function'&&currentRush41()?.left;
     const reserved=()=>rescue().again||rescue().left||typeof requested59!=='undefined'&&requested59;
     const ready=()=>!device.waiting&&!document.hidden&&!garage?.page&&!pop.open&&
       !window.Prologue32?.active&&parking!=='checking'&&(!manual||safe())&&
       !run?.practice&&!reserved()&&!pending();
     let rotation=0,seen=null;
     device.challenge={
       ready,afterBonus:rush,
       status:()=>pending()?'通常回転に反映':reserved()?'継続終了後':run?.practice?'本編で遊べます':'準備中',
       finish({result}){if(ready()&&['win','miss','hot'].includes(result))verdict[mode()]=result},
       hold(open){
         lastTime=0;
         if(open){
           feedback.cancel();track.pause();audio.silence();
           device.backing?.()
         }else if(!muted&&alive()&&!garage?.page){
           audio.silence('round');track.resume()
         }
       }
     };
     function draw(card,rank){
       const result=pending();
       if(!result||reserved()||rush())return T.liveDraw(Math.random,card,false,rank);
       verdict[mode()]='';
       // In the 432-entry live table the first 86 entries pay, followed by
       // 36 replays, the extra outfit entries, then misses. Preserve gear,
       // card choice and all subsequent randomness. Horn never grants a win.
       const extra=(C33.rates[rank]||6)-6;
       let first=true;
       const roll=()=>{
         const r=Math.random();
         if(!first||result==='hot')return r;
         first=false;
         if(result==='miss')return (122+extra+r*(310-extra))/432;
         const hit=r*(86+extra);
         return (hit<86?hit:hit+36)/432
       };
       const p=T.liveDraw(roll,card,false,rank);
       return {...p,cab74:result,forceReach:result==='hot'}
     }
     function stage(p){
       if(p.cab74!=='hot')return;
       if(p.role==='miss'&&p.chase==null)p.chase=0;
       if(p.glass)p.signal=2
     }
     function update(m){
       const panel=device.panel74;
       if(!panel||!run||run.practice||device.menuOpen)return;
       if(m.plan.cab74==='hot'&&m.landed===2&&!run.horn74&&!m.result){
         run.horn74=true;
         panel.offer(0,'激アツリーチ　あと１本！')
       }
       if(!m.result||seen===run)return;
       if(run.horn74){panel.clearOffer();run.horn74=false}
       if(!ready()||roundBusy)return;
       const big=m.amount>=200;
       if(big?m.age<Night23.jackpotSec-3.2:rush())return;
       seen=run;
       const last=m.plan.rush41||m.plan.rescue25;
       if(!last&&!m.amount&&games%5)return;
       const id=big||last?3:rotation++%3+1;
       const label=big?'大当たり継続':last?'延長挑戦':m.amount?'継続挑戦':'挑戦';
       panel.offer(id,label+'　'+['','チャブリ','クラクション','ムチャブリ'][id]+' ▶')
     }
     return {draw,pending,stage,update}
   }
   function challenges74(source){
     const header='function spin33(card=-1){',live='T.liveDraw(Math.random,card,false,rank)';
     if(!source.includes(header)||!source.includes(live))return source;
     return source
       .replace(header,'const road74=('+roadRounds74.toString()+')();\nfunction spin33(card=-1,street74=false){')
       .replace('...'+live,'...(street74?road74.draw(card,rank):'+live+')')
       .replace(/function (nextAuto|primary)\(\)\{[\s\S]*?\n\}/g,part=>part
         .replaceAll('spin33()','spin33(-1,true)').replaceAll('spin33(card)','spin33(card,true)')
         .replace('if(mix32?.team&&games<2){','if(!road74.pending()&&mix32?.team&&games<2){'))
       .replace('function insert34(draw){','$&\n if(draw.cab74)return null;')
       .replace('p=p.slot23?p:Night23.equip(p);','$&road74.stage(p);')
       .replace('function refresh(m){','$&\n road74.update(m);')
       .replace('if(wantsSound&&!muted&&!paused&&!document.hidden&&!pop.open)audio.backing59',
         'if(!window.GameDevice44.town&&!window.GameDevice44.meterOpen&&!window.GameDevice44.menuOpen&&wantsSound&&!muted&&!paused&&!document.hidden&&!pop.open)audio.backing59')
       .replace("document.addEventListener('keydown',e=>{","$&\n if(window.GameDevice44.menuOpen)return;")
   }
   // fitStage already measures the drums on resize. Match their bitmap to
   // that rectangle even when only the reel strip, not the LCD, has resized.
   function sizeDrums(source){
     return source.replace('Math.min(630,1200*box.height/box.width)','Math.min(675,1200*box.height/box.width)')
       .replace('if(w!==lcd.width||height!==lcd.height){',
       'const reelW=Math.round(w*954/1080),reelH=strip.width&&strip.height?Math.max(1,Math.round(reelW*strip.height/strip.width)):Math.round(w/3);\n'+
       ' if(w!==lcd.width||height!==lcd.height||reelW!==reels.canvas.width||reelH!==reels.canvas.height){')
       .replace('reels.canvas.width=Math.round(w*954/1080);reels.canvas.height=Math.round(w/3);',
         'reels.canvas.width=reelW;reels.canvas.height=reelH;')
   }
   // The verified 040 build supplies the original 376 × 218 artwork, strip
   // positions and brakes. The third brake precedes the result event.
   // Never draw the locked symbol in that gap or during the blackout.
   function fitClassic(source){
     return source
       .replace('cabinet(ctx,w,h,car,rw,gutter,gap);',
         "if(m?.phase==='blackout'){ctx.save();ctx.fillStyle='#03020a';ctx.fillRect(0,0,w,h);ctx.restore();return}\n"+
         ' cabinet(ctx,w,h,car,rw,gutter,gap);')
       .replace('for(let k=Math.floor(p)-1;',`if(m?.count===3&&!m.result&&m.stopped?.[2]===j){
   const shade=ctx.createLinearGradient(0,0,0,h);
   shade.addColorStop(0,'#13101c');shade.addColorStop(.48,'#60505a');shade.addColorStop(1,'#13101c');
   ctx.fillStyle=shade;ctx.fillRect(x,0,rw,h);
   ctx.fillStyle='#ffe1ac';ctx.fillRect(x+rw*.12,h*.494,rw*.76,h*.012);
   ctx.restore();continue
 }
 for(let k=Math.floor(p)-1;`)
       .replace('const step=h*.336;', 'const {width,height,step,edge}=window.TNReelLayout(rw,h,376/218);')
       .replace(/if\(Math\.abs\(rel\)>1\.95\)continue;[\s\S]*?(?=const sprite=icon\()/,
         'const center=h*.50+rel*step,scale=1-.036*rel*rel;\n'+
         ' const wd=width*scale,ht=height*scale;\n'+
         ' if(Math.abs(center-h*.5)>(h*.936+ht)*.5)continue;\n ')
       .replace('witness(c,h,gutter,gap,rw,m)', 'witness(c,h,gutter,gap,rw,m,edge)')
       .replace('witness(ctx,h,gutter,gap,rw,m)', 'witness(ctx,h,gutter,gap,rw,m,edge)')
       .replace('rect(c,x,0,rw,h*.33,', 'rect(c,x,0,rw,edge,')
       .replace('rect(c,x,h*.67,rw,h*.33,', 'rect(c,x,h-edge,rw,edge,')
       .replace('y1=h*(.33-pulse*.025)', 'y1=edge-pulse*.018*h')
       .replace('y=h*.333;', 'y=edge;')
   }
   addEventListener('message',function accept(e){
     if(e.source!==parent||e.data!=='game-device-44'||!e.ports[0])return;
     removeEventListener('message',accept);
     const port=e.ports[0],send=message=>port.postMessage(message);
     const watches=new Map(),files=new Map(),links=new Map(),queries=new Map();
     let seq=0,started=false,classic=false,readyFaces=0,reconnect=false,checkReady,movie;
     const cast='dskajp';
     // Check the actual decoded sheets on this device. Never transmit images,
     // location, or measurements. Keep loading bounded on low-memory phones.
     function warmCast(){
       if(!window.Cast39?.available)return;
       const id=[...cast].find(id=>!window.Cast39.available(id));
       if(id)window.Cast39.warm(id)
     }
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
       const room=Number(document.body.dataset.room33||0);
       if(room&&window.GameDevice44.panel74?.active)window.GameDevice44.panel74.dismiss(false);
       if(window.TNCut66?.pendingMotion)readyFaces=0;
       else if(window.TNCut66?.fullMotion?.())readyFaces=cast.length;
       else if(readyFaces<6&&window.Cast39?.available){
         warmCast();
         readyFaces=[...cast].filter(id=>window.Cast39?.available(id)).length
       }
       const intro=!!byId('prologue32')?.open;
       const fits=!intro&&room===0&&['lcd','reels','miniLever'].every(id=>{
         const r=byId(id)?.getBoundingClientRect();
         return r?.width>0&&r.height>0&&r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1
       });
       const billing=room===0?(illustrated?document.body.dataset.chapter040:document.body.dataset.cast56):'';
       send({kind:'draw',room,classic,readyFaces,fits,intro,billing})
     }
     let updateMeter;
     function connect(){
       if(controls){
         const click=id=>()=>byId(id).click();
         const pressed=id=>byId(id).getAttribute('aria-pressed')==='true';
         const parentAction=action=>()=>send({kind:'cabinet',action});
         const panel=controls({root:byId('game'),play:byId('miniLever'),sound:byId('sound'),installed:true,
           challenge:window.GameDevice44.challenge,
           bridge:()=>window.TNCut66?.bridge,projection:window,
           menuChange:open=>{
             window.GameDevice44.menuOpen=open;byId('visual').inert=open;
             window.GameDevice44.challenge?.hold(open||!!window.GameDevice44.town)
           },
           items:()=>[
             ...(illustrated?[['story','主役切替',click('castOpen')]]:[
             ['story','本編',click('regular'),pressed('regular')],
             ['normal','通常モード',click('cab23'),pressed('cab23')],
             ['film','演出一覧',click('scene'),pressed('scene')]]),
             ['shirt','着せ替え',parentAction('dress')],
             ...(illustrated?[['mode',byId('miniMode').textContent==='手動'?'自動再生':'自分で回す',click('miniMode')]]:[
             ['car','ドライブ',parentAction('drive')],
             ['size','詳細操作',click('scope')],
             ['mode',byId('miniMode').textContent==='手動'?'自動に切替':'手動に切替',click('miniMode')]]),
             ['vibration','振動 '+byId('feelState26').textContent,click('feel26'),pressed('feel26')],
             ...(illustrated?[]:[['back','閉じる',parentAction('close')]]),
             ...(reconnect?[['retry','本編に再接続',parentAction('retry')]]:[])
           ]
         });
         window.GameDevice44.panel74=panel;
         if(illustrated&&meter)updateMeter=meter(window.GameDevice44);
         addEventListener('pagehide',event=>{
           if(event.persisted)panel.dismiss(false);
           else panel.destroy()
         })
       }
       const watch=new MutationObserver(report);
       watch.observe(document.body,{attributes:true,attributeFilter:['data-room33','data-cast56','data-chapter040']});
       // The parent heartbeat can recheck readiness if a new hidden frame
       // isn't receiving paint callbacks. Never bypass the first draw checks.
       let next=0;
       checkReady=function ready(){
         if(started)return;
         cancelAnimationFrame(next);
         const film=window.TNCut66;
         if(film?.pendingMotion){
           if(film.motionFailed){checkReady=null;send({kind:'error',reason:'motion'});return}
           next=requestAnimationFrame(ready);return
         }
         const motion=film?.fullMotion?.();
         // A complete old portrait cache says nothing about the six
         // performances. Redraw the real opening and reels before revealing.
         if(motion)window.GameDevice44?.redraw?.();
         if(!byId('prologue32')?.open&&(!byId('lcd')?.getAttribute('aria-label')||byId('reels')?.getAttribute('aria-label')==='回転するリール'||!byId('modes33')?.children.length||!byId('miniLever')?.offsetWidth)){next=requestAnimationFrame(ready);return}
         if(byId('save').textContent){send({kind:'error'});return}
         if(!motion&&window.Cast39?.available&&window.GameDevice44?.redraw){
           // The timeline waits for soundSync. Its very first draw may
           // predate the images, so re-render both canvases at the same
           // clock position before allowing the parent to reveal them.
           const missing=[...cast].filter(id=>!window.Cast39.available(id));
           if(missing.length){
             for(const id of missing)window.Cast39.warm(id);
             next=requestAnimationFrame(ready);return
           }
           window.GameDevice44.redraw()
         }
         started=true;checkReady=null;report()
       };
       next=requestAnimationFrame(checkReady)
     }
     async function boot({blob,values,canRetry,portraits45,expectMotion=false,earned}){
       reconnect=canRetry===true;
       if(illustrated&&(portraits45||expectMotion||cinema||wardrobe||flight||ensemble))throw Error('edition');
       if(foil)window.TNReelFoil=foil;
       window.TNWear=wardrobe?.(window);
       if(earned)window.TNWear?.outfits?.(earned);
       movie=portraits45?.movie66;
       window.TNCut66=cinema?.(window,movie,window.TNWear,()=>send({kind:'night66'}),name=>send({kind:'action67',name}),expectMotion);
       if((expectMotion||movie?.plates?.['stride-d'])&&!window.TNCut66)throw Error('motion');
       window.TNCut66?.onReady?.(()=>{
         if(started&&window.TNCut66.fullMotion()){
           window.GameDevice44?.redraw?.();report()
         }
       });
       const head=await blob.slice(0,8).arrayBuffer();
       classic=String.fromCharCode(...new Uint8Array(head,0,4))==='TN40';
       if(illustrated&&!classic)throw Error('edition');
       const end=8+new DataView(head).getUint32(4,true);
       let offset=end;
       const types={webp:'image/webp',mp3:'audio/mpeg',woff:'font/woff',js:'text/javascript',html:'text/html'};
       for(const [path,size] of JSON.parse(await blob.slice(8,end).text())){
         files.set(path,blob.slice(offset,offset+size,types[path.split('.').pop()]||'application/octet-stream'));offset+=size
       }
       if(portraits45?.d?.blob&&files.has('cast39.js')){
         // Keep the save, wardrobe and cut lists. Rebind accessories, the
         // driver collar and every URL alias before any image is decoded.
         for(const [id,{name,blob:sheet}] of Object.entries(portraits45)){
           if(id==='movie66')continue;
           files.set(name,sheet);
           for(const suffix of ['','40','45','46']){
             const alias='cast39/'+id+suffix+'.webp';
             if(files.has(alias))files.set(alias,sheet)
           }
         }
         const script=await files.get('cast39.js').text();
         files.set('cast39.js',new Blob([ensemble().fit45(script)],{type:types.js}))
       }
       if(illustrated){
         const six=window.TNSix=regulars();
         for(const id of cast)if(!files.has('cast39/'+(id==='k'?'k40':id)+'.webp'))throw Error('cast');
         const keep=new Set(['leads.js','game.js','program32.js','dispatch32.js']);
         await Promise.all([...files].map(async([name,file])=>{
           if(!/\.(js|html)$/.test(name))return;
           const original=await file.text();
           let fixed=ponAccess(original,name);
           if(!keep.has(name))fixed=six.prepare(fixed,name);
           fixed=chapter040(fixed,name);
           if(sound)fixed=sound(fixed,name);
           if(fixed!==original)files.set(name,new Blob([fixed],{type:file.type}))
         }));
         if(illustratedFit)await illustratedFit(files,fitKaito)
       }else if(classic&&regulars&&fitKaito&&ponAccess){
         const team=window.TNTeam57=ensemble?.();
         const six=window.TNSix=regulars();
         // The pinned package is immutable. Only adapt the small display and
         // cast modules before any blob URLs have been made for this frame.
         const names=['leads','program32','game','dispatch32','sheets','photography',
           'lead-art','audio','gold37','movie33','night23','venue27','screen23',
           'avatar33','actors37','cast39','kaito-driver','combat23','closet33','studio35','mirror36','curb34',
           'speakers35','drive33','garage33','osaka','timeline','prologue32'].map(n=>n+'.js').concat('game.html');
         await Promise.all(names.map(async name=>{
           const original=files.get(name),source=await original.text();
           let fixed=six.prepare(ponAccess(fitKaito(source,name),name),name);
           if(team)fixed=team.prepare(fixed,name);
           if(sound)fixed=sound(fixed,name);
           fixed=window.TNWear?.patch(fixed,name)??fixed;
           fixed=window.TNCut66?.patch(fixed,name)??fixed;
           if(fixed!==source)files.set(name,new Blob([fixed],{type:original.type}))
         }))
       }
       if(!classic){
         // Saved releases use a different cast and continuation API. Adapt
         // their own code in memory. Never write a patched file to storage.
         window.TNSix=regulars?.();
         window.TNTeam57=ensemble?.();
         // TN44/45 have the ensemble and the P artwork but only five lead
         // records. Add his missing route before the first dispatch. Keep
         // the native game, save format and continuation handling intact.
         const leads=await files.get('leads.js')?.text();
         const five=!!(leads&&leads.includes("['j','jinkichi'")&&!leads.includes("['p','ponkotsu'"));
         const names=['game.js','screen23.js','timeline.js','osaka.js','speakers35.js',
           'audio.js','prologue32.js','game.html','actors37.js','avatar33.js','cast39.js','combat23.js',
           'curb34.js','gold37.js','kaito-driver.js','mirror36.js','photography.js','sheets.js','venue27.js'];
         if(!five)names.push('garage33.js','studio35.js','movie33.js');
         if(five)names.push('leads.js','program32.js','lead-art.js','night23.js','closet33.js','studio35.js','drive33.js','garage33.js');
         await Promise.all(names.map(async name=>{
           const original=files.get(name);
           if(!original)return;
           const source=name==='leads.js'?leads:await original.text();
           let fixed=fitKaito?fitKaito(source,name):source;
           if(legacy59&&window.TNTeam57&&window.TNSix){
             if(ponAccess&&(five||name==='speakers35.js'))fixed=ponAccess(fixed,name);
             if(five&&name!=='game.js'&&name!=='program32.js')fixed=window.TNSix.prepare(fixed,name);
             fixed=legacy59(fixed,name)
           }
           if(sound)fixed=sound(fixed,name);
           fixed=window.TNWear?.patch(fixed,name)??fixed;
           fixed=window.TNCut66?.patch(fixed,name)??fixed;
           if(fixed!==source)files.set(name,new Blob([fixed],{type:original.type}))
         }))
       }
       // Add the cut only after validation. In the opaque frame, the only
       // new media source is a Blob supplied by the record page.
       if(flight&&jackpot){
         const film=window.Nitro61=jackpot(flight(()=>send({kind:'nitro61'})),classic);
         const targets=classic?['game','timeline','screen23','audio']:['game','rush41','screen23','audio'];
         await Promise.all(targets.map(async id=>{
           const name=id+'.js',file=files.get(name);
           if(!file)return;
           const source=await file.text(),updated=film.prepare(source,name);
           if(source!==updated)files.set(name,new Blob([updated],{type:file.type}))
         }))
       }
       if(controls&&files.has('game.js')){
         const native=await files.get('game.js').text();
         const code=street&&miniatures?challenges74(native):native;
         const simple=code.replace('function foreground(){return ',
           'function foreground(){return !window.GameDevice44.meterOpen&&!window.GameDevice44.waiting&&!window.GameDevice44.menuOpen&&')
           .replace('function refresh(m){','window.GameDevice44.redraw=()=>draw(clock.read());\nfunction refresh(m){')
           // Only carry an explicit playback state across a fresh frame.
           // The built-in pagehide cleanup clears run before its own pause.
           .replace('function refresh(m){',`function refresh(m){
 const device=window.GameDevice44;
 device.meterBusy=!!(garage?.page||pop.open||m.decision||m.action||m.result||run?.practice||paused||manual&&active()||window.Prologue32?.active);
 if(run&&!device.waiting&&!document.hidden&&paused!==device.paused){
   device.paused=paused;device.send({kind:'pause',paused})
 }`)
           .replace("waiting?'play':muted?'mute':'vol'","waiting?'vol':muted?'mute':'vol'")
           .replace("+'<span>'+state+'</span>'","+'<span>'+state.replace('音を 出す','音を出す').replace('音声 休止','音声休止')+'</span>'");
         files.set('game.js',new Blob([simple],{type:types.js}));
         if(illustrated&&program)await program(files)
       }
       // Use the LCD's local Cast39 cels on the drums and in the guide.
       // TN40 and TN45 need guide markup. TN46/47 already have it.
       // Keep the original strip for a build without the portrait API.
       if(layout&&files.has('reels.js')&&files.has('game.js')){
         window.TNReelLayout=layout;
         const source=await files.get('game.js').text();
         const updated=illustrated?source:guide(source);
         const original=await files.get('reels.js').text();
         const native=!classic&&source.includes('TNReels.marks')&&original.includes('ht=wd*(192/464)');
         const portraits=!illustrated&&files.has('cast39.js')&&updated.includes('TNReels.marks');
         if(classic||native||portraits){
           if(portraits){
             const sheet=files.get('cast39.js');
             const notify=(await sheet.text()).replace('try{entry.art=matte(im)}catch{}',
               '$&\n   root.TNReels?.refresh?.()');
             files.set('cast39.js',new Blob([notify],{type:types.js}))
           }
           const render=portraits?'('+art.toString()+')(window);':native?
             fitClassic(original).replace('TNReelLayout(rw,h,376/218)','TNReelLayout(rw,h,464/192)'):
             fitClassic(original);
           files.set('reels.js',new Blob([render],{type:types.js}));
           files.set('game.js',new Blob([sizeDrums(portraits?updated:source)],{type:types.js}))
         }
       }
       const compactStyle='<style id="tn-cabinet-fixed">\n'+
         'html,body{max-width:100%;overflow-x:hidden}'+
         '#title36,#logo36{display:none!important}' +
         'body.mini main,body.mini #rooms33,body.mini #game{width:100%;max-width:100%;min-width:0}'+
         'body.mini #machine{grid-template-columns:minmax(46px,14%) minmax(0,1fr) minmax(46px,14%)}'+
         'body.mini:not(.inRoom33):not(.expanded) #game:not([hidden]){display:block!important}'+
          'body.mini:not(.inRoom33):not(.expanded) #game .deck{display:none!important}'+
          'body.mini:not(.inRoom33):not(.expanded) #visual{height:calc(100dvh - 46px);min-height:0;max-height:none;grid-template-rows:minmax(0,68fr) minmax(0,32fr)}'+
         'body.mini #machine{padding:2px 0 1px}'+
         'body.mini:not(.inRoom33) #game .rail{display:grid;position:static;box-sizing:border-box;padding:1px 3px;gap:4px;height:46px;min-height:46px;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.36fr) minmax(0,1.32fr) minmax(0,1.62fr) 44px}'+
         'body.mini #game .rail :is(#cab23,#regular,#scene,#feel26,#sound,#scope){display:flex;align-items:center;justify-content:center;font-size:clamp(11px,3.45vw,14px);min-width:0;overflow:hidden}'+
         'body.mini #game .rail #cab23{grid-column:1}body.mini #game .rail #regular{grid-column:2}body.mini #game .rail #scene{grid-column:3}'+
         '@media(max-width:360px){body.mini #game .rail :is(#sound,#feel26) svg{display:none}body.mini #game .rail #regular:after{display:none}}'+
         'body.mini #game .rail #scene .full26{display:inline}'+
         'body.mini #miniMode,body.mini #miniLever{margin:0 3px;font-size:12px}'+
         'body.mini #crew33{grid-auto-columns:minmax(0,1fr);gap:2px}'+
         'body.mini #crew33 button{font-size:clamp(9px,2.7vw,12px);min-width:0}'+
         'body.mini #modes33 button{font-size:clamp(10px,3vw,13px);gap:2px}'+
         'body.mini #modes33 svg{width:14px;height:14px}'+
         'body.mini #drive41{width:100%;height:100dvh;max-width:100%;--bw:clamp(29px,8vw,37px)}'+
         'body.mini #drive41 #cruise33{width:100%;max-width:100%;height:100%}'+
         'body.mini #game.tnc{position:relative}'+
         'body.mini #game.tnc .rail,body.mini #game.tnc #miniMode{display:none!important}'+
         'body.mini:not(.inRoom33):not(.expanded) #game.tnc #visual{height:calc(100dvh - 60px)}'+
         'body.mini #game.tnc #machine :is(#counter,#winMeter){display:grid;align-content:center;box-sizing:border-box;padding:0;clip-path:none;align-self:stretch;width:100%;margin:0;height:100%}'+
         'body.mini #game.tnc #counter{grid-area:1/1}body.mini #game.tnc #winMeter{grid-area:1/3}'+
         'body.mini #game.tnc #counterTitle{font-size:clamp(9px,16cqw,11px);letter-spacing:0}'+
         'body.mini #game.tnc #counterTitle:is([data-chars="6"],[data-chars="7"]){font-size:min(14cqw,10px)}'+
         'body.mini #game.tnc #miniLever:has(svg):after{content:attr(aria-label)}'+
         'body.mini #game.tnc #miniLever[aria-label="再生"]:after{content:"再開"}'+
         'body.mini #game.tnc #miniLever:not(:has(svg)):is([aria-label="リール停止"],[aria-label="演出中"],[aria-label="選択中"]):before{content:attr(aria-label);font-size:12px}'+
         'body.mini #game.tnc #miniLever[aria-label="リール停止"]{font-size:12px}'+
         '</style>';
       // Apply the same title to saved packages, including their dialogs
       // and old opening, before any of the script object URLs are minted.
       if(window.TNCut66)await Promise.all([...files].map(async([name,file])=>{
         if(!/\.(js|html)$/.test(name))return;
         const src=await file.text(),fixed=window.TNCut66.title(src,name);
         if(fixed!==src)files.set(name,new Blob([fixed],{type:file.type}))
       }));
       const html=(await files.get('game.html').text()).replace(/@@([^@]+)@@/g,(_,path)=>asset(path)).replace('</head>',compactStyle+'</head>');
       const state=new Map(values);
       // The restored introduction and story have a separate playback cursor.
       // Reuse wallet, clothing, audio preferences and local portrait.
       function mapped(k){
         if(illustrated&&/^bg\.story21\.(prologue36|lead|next33\.|rotation32)/.test(k))return 'bg.story21.illustrated.'+k.slice('bg.story21.'.length);
         if(classic && /^bg\.story21\.(prologue36|lead|next33\.|rotation32)/.test(k))return 'bg.story21.classic40.'+k.slice('bg.story21.'.length);
         return k
       }
       const storage={getItem:k=>state.get(mapped(k))??null,setItem(k,v){
         k=mapped(k);
         state.set(k,String(v));send({kind:'save',key:k,value:String(v)})
       },removeItem(k){k=mapped(k);state.delete(k);send({kind:'save',key:k,value:null})}};
       // If WebKit suspends a new frame, keep the already unlocked parent
       // playing a local score. Only these songs from the verified file are
       // available, with no remote URL or third-party audio player.
       let lastSong='';
       function backing(song='',level=0){
         const allowed=['radio28','boulevard23','urban28','tension28','chase28','skyline41','fanfare25'];
         const clip=allowed.includes(song)&&files.get('mix/'+song+'.mp3');
         const target=clip&&Number.isFinite(level)&&level>0?song+':'+level:'';
         if(target===lastSong)return;
         lastSong=target;
         send({kind:'backing',clip:target?clip:null,level:target?Math.min(.6,level):0})
       }
       window.GameDevice44={storage,geo,backing,device:{geolocation:geo,permissions},asset,connect,send,
         waiting:true,paused:false,face:id=>asset(window.Cast39.fileFor(id))};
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
       if(m.kind==='action67')window.TNCut66?.receive(m.name,m.clip);
       if(m.kind==='castUpdate'&&m.register72&&m.plates){
         movie={plates:m.plates,register72:m.register72};
         window.TNCut66?.attach(movie)
       }else if(m.kind==='castUpdate'&&!movie?.register72&&(movie||m.clip)&&m.plates){
         movie={clip:movie?.clip||m.clip,crew69:m.crew69||movie?.crew69,plates:{...movie?.plates,...m.plates}};
         window.TNCut66?.attach(movie)
       }
       if(m.kind==='night66')window.TNCut66?.supply(m.clip);
       if(m.kind==='nitro61')window.Nitro61?.supply(m.clip);
       if(m.kind==='soundSync'&&started){
         window.GameDevice44.paused=m.paused===true;
         window.TNPlayback57?.(m.value,m.paused===true);
         window.GameDevice44.waiting=false
       }
       if(m.kind==='town'&&started){
         const device=window.GameDevice44;
         device.town=!!m.active;
         device.panel74?.suspendForTown(device.town);
         if(device.town)updateMeter?.([]);
         device.challenge?.hold(device.town||device.menuOpen)
       }
       if(m.kind==='ping'){
         if(started){report();updateMeter?.(m.events||[])}
         else checkReady?.()
       }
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
 const skin=w.TNReelArt&&w.TNCastGuide&&w.TNReelLayout?[w.TNReelArt.toString(),w.TNCastGuide.toString(),JSON.stringify(w.TNReelFoil||''),w.TNReelLayout.toString(),
   ...[w.TNRegulars,w.TNFitKaito,w.TNPonAccess,!illustrated&&w.TNEnsemble,w.TNSlotAudio,!illustrated&&w.TNLegacy59,w.TNControls,!illustrated&&w.TNFlight61,!illustrated&&w.TNJackpot61,!illustrated&&w.TNWardrobe66,!illustrated&&w.TNCinema66,w.TNCabStreet,w.TNCabGames].map(fn=>fn?fn.toString():'null'),
   JSON.stringify(w.TNCabArt||{}).replace(/</g,'\\u003c'),String(illustrated),
   ...[w.TNIllustratedFit,w.TNSlotProgram,w.TNEventMeter?.install].map(fn=>fn?fn.toString().replace(/<\/script/gi,'<\\/script'):'null')].join(','):'';
 const frameSource='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+rules+'"><script>('+player.toString()+')('+skin+')<\/script>';
 const allowed=k=>typeof k==='string'&&/^(tn\.ng\.private\.v[69]|bg\.kaito\.head\.v1|bg\.story21\.[\w.-]{1,110})$/.test(k);
 // Keep a consistent in-memory snapshot after a storage failure. Never merge
 // a partial save with a different profile or with a newly reopened page.
 let volatile=null;
 function start(frame,blob,key,onEvent,canRetry=false,portraits45=null,expectMotion=false){
   if(illustrated){portraits45=null;expectMotion=false}
   if(volatile?.key!==key)volatile=null;
   const progress=volatile?.progress||new Map();
   function sessionOnly(){
     volatile={key,progress};onEvent({kind:'volatile'})
   }
   const channel=new MessageChannel(),port=channel.port1;
   const watchers=new Map();
   let begun=false,closed=false;
   const send=m=>{if(!closed)port.postMessage(m)};
   // Only a verified revision can reach this private port. Keep the running
   // spin, decoder resources, and wardrobe while adding the missing takes.
   function useCast(next){
     if(illustrated)return;
     const old=portraits45?.movie66,fresh=next?.movie66;
     if(closed||!fresh)return;
     if(fresh.register72){
       portraits45=next;
       if(begun)send({kind:'castUpdate',plates:fresh.plates,register72:fresh.register72});
       return
     }
     if(old?.register72||!fresh.clip)return;
     portraits45=next;
     if(!begun)return;
     const plates=Object.fromEntries(Object.entries(fresh.plates).filter(([id])=>!old?.plates?.[id]));
     send({kind:'castUpdate',plates,crew69:old?.crew69?null:fresh.crew69,...(!old?.clip?{clip:fresh.clip}:{})})
   }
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
         if(!bnPos||bnPosAt===seen||Date.now()-bnPosAt>15000)return;
         seen=bnPosAt;
         send({kind:'geo',id,position:{timestamp:seen,coords:{latitude:bnPos.la,longitude:bnPos.lo,accuracy:bnPosAcc}}})
       };
       const timer=setInterval(reuse,350);
       watchers.set(id,()=>clearInterval(timer));reuse();return
     }
     try{
       const token=navigator.geolocation.watchPosition(p=>{
         if(!watchers.has(id)||closed)return;
         const {latitude,longitude,accuracy,speed}=p.coords;
         send({kind:'geo',id,position:{coords:{latitude,longitude,accuracy,speed},timestamp:p.timestamp}})
       },error,{maximumAge:parking?0:1000,timeout:15000,enableHighAccuracy:true});
       watchers.set(id,()=>navigator.geolocation.clearWatch(token))
     }catch{error({code:1})}
   }
   let flying=null;
   async function nitro(){
     if(flying||closed)return;
     const controller=flying=new AbortController();
     const timer=setTimeout(()=>controller.abort(),16000);
     let verified=null;
     try{
       const r=await fetch('film/nitro61.mp4',{signal:controller.signal,credentials:'omit',redirect:'error'});
       if(!r.ok||Number(r.headers.get('content-length'))>3000000)return;
       const clip=await r.blob();
       if(clip.size===2219765&&hex(await crypto.subtle.digest('SHA-256',await clip.arrayBuffer()))===
         '9efea76350d91cd727931023377284bd6f09eecfc295a69f583fe243a37715a7')verified=clip
     }catch{}finally{
       flying=null;clearTimeout(timer);send({kind:'nitro61',clip:verified})
     }
   }
   let road=null;
   async function driveFilm(){
     if(road||closed)return;
     const controller=road=new AbortController(),timer=setTimeout(()=>controller.abort(),24000);
     let clip=null;
     try{
       const r=await fetch('film/nightshift66.mp4',{signal:controller.signal,credentials:'omit',redirect:'error'});
       if(!r.ok||Number(r.headers.get('content-length'))>3247105)return;
       const data=await r.blob();
       if(data.size===3247105&&hex(await crypto.subtle.digest('SHA-256',await data.arrayBuffer()))===
         '226b74bf82c5c55d62f9ef4442c8d2a84e3822977a09770d8b2869a4512e4a14')clip=data
     }catch{}finally{
       road=null;clearTimeout(timer);if(!closed)send({kind:'night66',clip})
     }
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
           if(illustrated&&path===prefix+'bg.kaito.head.v1')continue;
           if(path?.startsWith(prefix)&&allowed(path.slice(prefix.length))){
             const value=localStorage.getItem(path);
             if(value!==null)progress.set(path.slice(prefix.length),value)
           }
         }
       }catch{sessionOnly()}
       send({kind:'boot',blob,values:[...progress],canRetry,...(portraits45?{portraits45}:{}),...(expectMotion?{expectMotion:true,earned:w.TNPrologue?.equipment?.(key)}:{})})
     }
     if(begun&&m.kind==='action67'&&typeof m.name==='string'&&Object.hasOwn(actionFiles,m.name)){
       const clip=await action67(m.name);
       if(!closed)send({kind:'action67',name:m.name,clip})
     }
     if(begun&&m.kind==='night66')driveFilm();
     if(begun&&m.kind==='nitro61')nitro();
     if(begun&&m.kind==='wardrobe66')w.TNWardrobe66?.(w).cache(key,m.assets);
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
     if(m.kind==='backing'&&begun){
       const valid=m.clip instanceof Blob&&m.clip.type==='audio/mpeg'&&m.clip.size<=4194304&&
         Number.isFinite(m.level)&&m.level>0&&m.level<=.6;
       onEvent({kind:'backing',clip:valid?m.clip:null,level:valid?m.level:0})
     }
     if(['draw','expand','error','fitting','cabinet','pause'].includes(m.kind))onEvent(m)
   };
   frame.setAttribute('sandbox','allow-scripts allow-downloads');
   frame.setAttribute('allow','autoplay');
   frame.addEventListener('load',()=>{
     // Opaque srcdoc has no target origin. Transfer only the private port at load.
     if(!closed)frame.contentWindow.postMessage('game-device-44','*',[channel.port2])
   },{once:true});
   frame.srcdoc=frameSource;
   return {send,useCast,close(){closed=true;road?.abort();flying?.abort();port.close();for(const id of watchers.keys())clear(id)}}
 }
 w.TNSlotData=Object.freeze({illustrated,action67,version,reusableSize,deltaSize,reconstruct,storage,alternate,verify,verifyLegacy,restoreIllustrated,filmSize,sheets,localCast,start,compact:!!(skin&&w.TNControls)});
})(window);
