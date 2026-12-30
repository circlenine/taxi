'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync(__dirname+'/../web/wardrobe66.js','utf8');
const ids=[...'dskajp'],parts=['hat','eyes','mask','coat','kagune'];
function outfit(hero,n=0){
 const slots=Object.fromEntries(parts.map(k=>[k,n]));
 return {hero,...slots,colors:Object.fromEntries(parts.map(k=>[k,'#820116']))}
}
function boot(){
 const calls=[],messages=[],looks={},wallet={},rows=new Map();
 const op=key=>(...args)=>calls.push([key,...args]);
 const context=()=>new Proxy({globalAlpha:1,createLinearGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]??op(key)});
 const canvas=()=>({getContext:context,toBlob:(callback,type)=>callback(new Blob(['gear'],{type}))});
 const window={addEventListener(){},removeEventListener(){}};
 const root={Movie33:{find:id=>looks[id]},Closet33:{look:(_,id)=>outfit(id)},
   Cast39:{available:()=>true,gear:op('badgeGear'),draw:op('portrait')},
   Avatar33:{outfit:op('coat'),kagune:op('power'),gear:op('gear'),draw:op('avatar')},
   TNReels:{legend:op('guide')},GameDevice44:{send:m=>messages.push(m),redraw:op('redraw')}};
 function operation(result){
   const req={result};queueMicrotask(()=>req.onsuccess());return req
 }
 const store={
   put:(value,key)=>rows.set(JSON.stringify(key),value),
   get:key=>operation(rows.get(JSON.stringify(key))),
   delete:key=>rows.delete(JSON.stringify(key))
 };
 const indexedDB={open:()=>operation({transaction:()=>({objectStore:()=>store}),close(){}})};
 const localStorage={getItem:key=>wallet[key]};
 class Image{
   set src(url){this.naturalWidth=896;this.naturalHeight=768;queueMicrotask(()=>this.onload())}
 }
 const document={getElementById(){},createElement:canvas};
 vm.runInNewContext(src,{window,document,localStorage,indexedDB,URL,Image,Blob,ArrayBuffer,setTimeout,clearTimeout});
 return {root,api:window.TNWardrobe66(root),other:()=>window.TNWardrobe66({}),calls,messages,looks,wallet,rows,context}
}
test('6人の試着と保存を分離し、変更した人だけのリールを更新する',()=>{
 const {api,looks,calls,context,messages}=boot(),ctx=context();
 assert.equal(api.look('p'),null);
 for(const id of ids)looks[id]=outfit(id,3);
 const old=ids.map(api.look);
 for(const id of ids)looks[id]=structuredClone(looks[id]);
 assert(ids.every((id,j)=>old[j]===api.look(id)));
 looks.p.colors.coat='#ffa400';
 api.sync('p');
 assert.equal(old[5].colors.coat,'#820116');
 assert.equal(api.look('p').colors.coat,'#ffa400');
 assert(ids.every((id,j)=>(old[j]===api.look(id))===(id!=='p')));
 assert.deepEqual(calls.slice(-2).map(row=>row[0]),['guide','redraw']);
 assert.equal(messages.length,1);
 assert.equal(messages[0].assets.id,'p');
 assert.equal(messages[0].assets.blob.type,'image/png');
 assert(!calls.some(row=>row[0]==='portrait'||row[0]==='avatar'));
 assert.equal(api.badge(ctx,'p',50,40,80,true),true);
 assert(calls.some(row=>row[0]==='badgeGear'&&row[2].hero==='p'));
 looks.p=outfit('p');api.sync('p');
 assert.equal(messages.at(-1).assets.blob,null);
 assert.equal(api.badge(ctx,'p',50,40,80,true),false)
});
test('映像には衣装だけを重ね、目と肩の別々の姿勢に追従する',()=>{
 const {api,calls,looks,context}=boot(),ctx=context();
 for(const id of ids){
   looks[id]=outfit(id,1);
   calls.length=0;
   assert.equal(api.tracked(ctx,id,50,60,35,1,{occluded:true}),false);
   assert.equal(calls.length,0);
   assert(api.tracked(ctx,id,50,60,35,1,{shoulderX:44,shoulderY:88,angle:.14,shoulderAngle:-.08}));
   assert.deepEqual(calls.filter(row=>row[0]==='translate').slice(-2),[['translate',44,88],['translate',50,60]]);
   assert.deepEqual(calls.filter(row=>row[0]==='rotate'),[['rotate',-.08],['rotate',.14]]);
   assert.equal(calls.filter(row=>row[0]==='drawImage').length,3);
   assert(calls.some(row=>row[0]==='power'));
   assert(!calls.some(row=>row[0]==='portrait'||row[0]==='avatar'))
 }
 looks.k=outfit('k');looks.k.colors.coat='#ffbb22';
 assert.equal(api.look('k').fabric,false,'no unlocked coat, no custom dye');
 looks.k=outfit('k',75);
 assert.equal(api.look('k'),null);
 assert.equal(api.look('x'),null)
});
test('序章ではそのアカウントで保存した衣装と一致する透過レイヤーだけを使う',async()=>{
 const {api,looks,other,messages,wallet,rows}=boot();
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 for(const id of ids)looks[id]=outfit(id,1);
 api.sync();assert.equal(messages.length,6);
 for(const {assets} of messages)await api.cache('member',assets);
 assert.equal(rows.size,6);
 assert([...rows.values()].every(row=>row.bytes instanceof ArrayBuffer&&!row.blob));
 const save=()=>JSON.stringify({wardrobe33:{looks}});
 wallet['member/tn.ng.private.v9']=save();
 wallet['other/tn.ng.private.v9']=save();
 const active=other().fromSave('member'),unrelated=other().fromSave('other');
 await tick();
 assert(ids.every(id=>active.look(id)?.coat===1));
 assert(ids.every(id=>unrelated.look(id)===null));
 looks.k=outfit('k',2);wallet['member/tn.ng.private.v9']=save();
 active.fromSave('member');await tick();
 assert.equal(active.look('k'),null);
 assert.equal(active.look('p').coat,1);
 active.destroy();unrelated.destroy()
});
test('古い配車データより保存後の衣装を優先し、大当たりでも帽子を外さない',()=>{
 const {api}=boot();
 const actor=api.patch("const look=extra.look||(id!=='p'&&root.Movie33?.find(id)),A=root.Avatar33;const gear=gold>.05?{...look,hat:0}:look;",'gold37.js');
 assert.match(actor,/find\(id\)\|\|extra.look/);
 assert.match(actor,/const gear=look;/);
 for(const file of ['mirror36.js','curb34.js']){
   assert.match(api.patch('draw(c,q.look,t)',file),/find\(q.look\?\.hero\)\|\|q.look/)
 }
});
test('全員モードの「この姿で本編へ」は個人編に切り替えない',()=>{
 const {api}=boot();
 const game=api.patch("({worn(id,play){if(play)pendingLead33=id}})",'game.js');
 const ctx={mix32:{team:true},manual:false,paused:true,pendingLead33:'',cancelParking(){},body:{classList:{remove(){}}}};
 const host=vm.runInNewContext(game,ctx);
 host.worn('p',true);
 assert.equal(ctx.pendingLead33,'');assert.equal(ctx.paused,false);
 ctx.mix32=null;host.worn('p',true);
 assert.equal(ctx.pendingLead33,'p')
});
test('新旧素材の目線を混ぜず、車内の無線機とハンドルを衣装で覆わない',()=>{
 const {api,root,calls,looks,context}=boot(),c=context();
 assert.equal(api.landmark('j',0),null);
 root.TNCut66={art:true};
 for(const id of 'djp')for(let pose=0;pose<6;pose++){
   assert(api.landmark(id,pose).every(Number.isFinite))
 }
 assert.equal(api.landmark('k',2),null);
 looks.p=outfit('p');looks.p.coat=8;
 assert(api.tracked(c,'p',212,56,82,1,{shot:'p',frame:8,cellScale:2,localX:106,localY:28}));
 assert(calls.some(row=>row[0]==='clip'&&row[1]==='evenodd'));
 assert.equal(calls.filter(row=>row[0]==='drawImage').length,3);
 assert(calls.some(row=>row[0]==='moveTo'&&row[1]===24&&row[2]===100))
});
