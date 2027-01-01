// Offline fixtures. The real garden, accounts, position and feeds are never opened.
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
function run(file,w){w.window=w;vm.runInNewContext(read(file),w)}
const crypto=require('node:crypto');
function stage(timed=true){
 const clips=[],timers=new Map(),states=[];
 let n=0;
 const w={document:{createElement(tag){
   assert.equal(tag,'video');
   const v={paused:true,readyState:4,videoWidth:264,currentTime:0,
     play(){this.paused=false;return Promise.resolve()},
     pause(){this.paused=true},load(){this.cleared=true},
     setAttribute(k,val){this[k]=val||true},removeAttribute(k){delete this[k]}};
   if(timed){
     v.requestVideoFrameCallback=f=>{v.frame=f;return ++n};
     v.cancelVideoFrameCallback=()=>{v.frame=null}
   }
   clips.push(v);return v
 }},setTimeout(f){timers.set(++n,f);return n},clearTimeout(key){timers.delete(key)}};
 run('air-stage.js',w);
 const host={replaceChildren(v){this.current=v}};
 const film={get:key=>({url:key,from:0,until:3,frame(){}})};
 const player=w.TNAirStage.create(host,visible=>states.push(visible),film);
 return {api:w.TNAirStage,clips,host,player,states,timers,
   get visible(){return !!states.at(-1)},
   expire(){assert.equal(timers.size,1);[...timers.values()][0]()},
   advance(time){
     const v=host.current;v.currentTime=time;
     if(timed)v.frame?.(0,{mediaTime:time});else v.ontimeupdate?.()
   }}
}
const manifest=/^const reels=(.+);$/m;
const reels=vm.runInNewContext(read('air-stage.js').match(manifest)[1]);
const desk={module:{}};run('air-desk.js',desk);run('air-stage.js',desk);
const {kit}=desk.module.exports;
const actor=id=>({id,name:kit[id][0],num:kit[id][1],kind:'hot'});
const filesFor=id=>reels[id][3].filter(tag=>tag!=='call').map(tag=>reels[id][0]+'-'+tag);
test('7人の出演と章の対応。通常は4種類。警報・緊急・規制は無線だけ',()=>{
 const {api}=stage();
 assert.equal(kit.length,7);
 assert.equal(reels.map(row=>row[0]).join(''),'dskajpg');
 assert.equal(kit[6][0],'ジュンヤ');assert.equal(kit[6][1],'');
 for(let id=0;id<kit.length;id++){
   const card=actor(id),[key,name,num,films]=reels[id];
   assert.equal(name,card.name);assert.equal(num,card.num);
   assert.equal(films.join(),'call,fight,odd,pose,play');
   assert.ok(filesFor(id).includes(api.movie(card)));
   const call=api.movie({...card,urgent:true});
   assert.equal(call,key+'-call');
   for(const kind of ['warn','road'])assert.equal(api.movie({...card,kind}),call);
   for(const bad of [{id:'0'},{id:-1},{id:7},{name:'別の担当'},{num:'000'}])
     assert.equal(api.movie({...card,...bad}),null)
 }
});
test('旧映像は参照禁止。動画が未登録のときは無通信で文字だけ表示',()=>{
 const stageCode=read('air-stage.js'),film=read('air-film.js');
 assert.doesNotMatch(stageCode+film,/film\/desk|\.mp4['"]|localCast|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|\.upload\(|https?:\/\//);
 const el={replaceChildren(v){this.current=v}};
 for(const loader of [undefined,{get(){return null}}]){
   const x=desk.TNAirStage.create(el,v=>assert.ok(!v),loader);
   kit.forEach((_,i)=>{x.play(actor(i));assert.equal(el.current,undefined)})
 }
 const h=crypto.createHash('sha1').update('blob '+Buffer.byteLength(film)+'\0').update(film).digest('hex').slice(0,12);
 assert.ok(read('index.html').includes('air-film.js?v='+h));
 assert.ok(read('index.html').indexOf('air-film.js?v=')<read('index.html').indexOf('air-stage.js?v='))
});
test('読み込んだ動画の7枠×5章と保存先を検証。異なるファイル・ログアウト後は読み込まない',async()=>{
 const film=read('air-film.js'), expected=film.match(/const sha='([a-f0-9]{64})'/)[1];
 const bytes=+film.match(/const size=(\d+);/)[1];
 assert.ok(bytes>100000&&bytes<30000000);
 const data=new ArrayBuffer(bytes),nodes={},writes=new Map(),calls=[];
 const root={querySelector:q=>nodes[q]??={}};
 let valid=false,active=true,url=0;
 const w={Blob,Uint8Array,URL:{createObjectURL(){return 'blob:test'+(++url)},revokeObjectURL:u=>calls.push(u)},
   crypto:{subtle:{digest:async()=>valid?Buffer.from(expected,'hex'):new Uint8Array(32)}},
   indexedDB:{open(){
     const op={result:{close(){},transaction(){
       const tx={objectStore(){return {get:k=>({result:writes.get(k)}),put:(v,k)=>writes.set(k,v)}}};
       setImmediate(()=>tx.oncomplete());return tx
     }}};
     setImmediate(()=>op.onsuccess());return op
   }}};
 run('air-film.js',w);
 const mount=key=>w.TNAirFilm.mount({key,current:()=>active},root,()=>{});
 const x=mount('one');
 const pick=nodes['.air-file'];
 pick.files=[{size:bytes,arrayBuffer:async()=>data}];
 await pick.onchange();assert.equal(url,0);assert.equal(writes.size,0);
 valid=true;await pick.onchange();assert.equal(url,1);assert.equal(writes.size,1);
 for(const source of ['','../d-call','g-unknown','other-call'])assert.equal(x.get(source),null);
 const seen=new Set();
 for(const k of 'kdsjpag')for(const [idx,tag] of ['call','fight','odd','pose','play'].entries()){
    const c=x.get(k+'-'+tag),el={style:{}};
    assert.equal(c.url,'blob:test1');assert.equal(c.from,idx*64/24);
    assert.ok(Math.abs(c.until-c.from-64/24)<1e-6);
    c.frame(el,{style:{},clientWidth:248,clientHeight:205})();
    seen.add([el.style.left,el.style.top,c.from].join('/'));
    const tile='kdsjpag'.indexOf(k);
    assert.equal(parseFloat(el.style.left),124-(20+tile%2*528+256)/2);
    assert.equal(parseFloat(el.style.top),102.5-(16+Math.floor(tile/2)*492+210)/2)
 }
 assert.equal(seen.size,35);
 active=false;assert.equal(x.get('g-fight'),null);
 x.destroy();assert.deepEqual(calls,['blob:test1']);active=true;
 const flush=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r))};
 const y=mount('two');await flush();assert.equal(y.get('g-fight'),null);y.destroy();
 const z=mount('one');await flush();assert.equal(z.get('g-fight').url,'blob:test2');z.destroy()
});
test('同じ通知で自動切替。7人の抽選は独立、各巡の重複も境界の連続再生もなし',()=>{
 const f=stage(),all=kit.map((_,id)=>({id,files:filesFor(id),last:null,seen:new Set()}));
 function check(person){
   const {src}=f.host.current;
   assert.ok(person.files.includes(src));
   assert.notEqual(src,person.last);assert.ok(!person.seen.has(src));
   person.last=src;person.seen.add(src);
   if(person.seen.size===person.files.length)person.seen.clear()
 }
 for(let round=0;round<8;round++){
   for(const person of all){
     const c=actor(person.id);
     f.player.play(c);
     for(let n=0;n<person.files.length+1;n++){
       const v=f.host.current;
       f.player.play(c);assert.equal(f.host.current,v);
       check(person);f.advance(0);f.advance(.1);
       assert.ok(f.visible&&!v.loop);
       if(n<person.files.length){
         v.onended();assert.ok(v.cleared&&!f.visible);assert.notEqual(v,f.host.current)
       }
     }
     const alert={...c,kind:'warn'};
     f.player.play(alert);
     const v=f.host.current;
     assert.equal(v.src,f.api.movie(alert));assert.ok(!v.loop);
     f.advance(0);f.advance(.85);f.advance(2.96);
     assert.notEqual(f.host.current,v);assert.equal(f.host.current.src,f.api.movie(alert))
   }
 }
});
test('次の動画だけを先読みし、切替・破棄で取り消す。最初の静止フレームは見せない',()=>{
 const f=stage(),card=actor(6);
 f.player.play(card);
 const first=f.host.current;
 first.duration=3;
 f.advance(0);f.advance(.2);assert.equal(f.clips.length,1);
 f.advance(2.3);f.advance(2.4);
 assert.equal(f.clips.length,2);assert.equal(f.host.current,first);
 const warm=f.clips[1];assert.ok(warm.paused&&warm.src!==first.src);
 const stale=first.onended;stale();assert.equal(f.host.current,warm);
 assert.ok(!warm.paused&&!f.visible&&first.cleared);
 f.advance(0);assert.ok(!f.visible);
 warm.duration=3;f.advance(2.4);assert.ok(f.visible);
 assert.equal(f.clips.length,3);
 const unused=f.clips[2],upNext=unused.src;
 f.player.play(actor(2));stale();
 assert.ok(unused.cleared&&warm.cleared);
 assert.equal(f.clips.length,4);
 f.player.play(card);assert.equal(f.host.current.src,upNext);
 f.player.stop();assert.equal(f.timers.size,0)
});
for(const timed of [true,false])test('映像が進んだ後に限り表示。再生待ちと一時停止で即時非表示 '+(timed?'frame':'timeupdate'),()=>{
 const f=stage(timed),c=actor(3);
 f.player.play(c);f.player.play(c);assert.equal(f.clips.length,1);
 const v=f.host.current;
 assert.ok(v.playsInline&&!v.loop&&v.muted&&!v.controls&&!v.poster);
 f.advance(0);f.advance(0);assert.ok(!f.visible);
 f.advance(.12);assert.ok(f.visible);
 for(const kind of ['onwaiting','onpause']){
   v[kind]();assert.ok(!f.visible);
   f.advance(.2);assert.ok(!f.visible);f.advance(.3);assert.ok(f.visible)
 }
 f.player.stop();f.player.stop();assert.ok(!f.visible&&v.cleared&&!v.src);
 assert.equal(f.timers.size,0);assert.ok(!f.host.current)
});
test('交代後や破棄後の再生イベントを捨て、前の人を表示しない',()=>{
 const f=stage();
 f.player.play(actor(0));const old=f.host.current;
 f.advance(0);f.advance(.2);assert.ok(f.visible);
 const cb=old.frame,fail=old.onerror;
 f.player.play(actor(4));const current=f.host.current;
 assert.ok(!f.visible&&old.cleared&&!old.src&&current!==old);
 cb(1,{mediaTime:1});fail();assert.equal(f.host.current,current);assert.ok(!f.visible);
 f.advance(0);f.advance(.1);assert.ok(f.visible);
 f.player.stop();cb(2,{mediaTime:2});
 assert.ok(!f.visible&&!f.host.current);assert.equal(f.timers.size,0);
 f.player.play({id:1});assert.ok(!f.host.current)
});
test('通信切れ・無応答時に1回だけ自動回復を試し、失敗時は文字だけに戻す',()=>{
 for(const network of [true,false]){
   const f=stage(),c=actor(2);
   f.player.play(c);f.advance(.1);f.advance(.2);
   const initial=f.host.current.src;
   if(network){f.host.current.error={code:2};f.host.current.onerror()}
   else f.expire();
   assert.equal(f.clips.length,2);assert.ok(!f.visible);assert.equal(f.host.current.src,initial);
   f.expire();f.player.play(c);assert.ok(!f.host.current&&!f.visible);
   assert.equal(f.clips.length,2);assert.equal(f.timers.size,0);
   f.player.play(actor(5));f.advance(.1);f.advance(.2);assert.ok(f.visible)
 }
});
test('再生拒否・形式エラーで代替画像や無限リトライに進まない',()=>{
 const f=stage(),c=actor(1);
 f.player.play(c);f.host.current.error={code:4};f.host.current.onerror();
 f.player.play(c);assert.equal(f.clips.length,1);
 assert.ok(!f.visible&&!f.host.current);assert.equal(f.timers.size,0)
});
function screen(){
 const nodes=new Map(),subscriptions=new Map(),deferred=new Set();
 let current=true,moving=false,away,driveListener,now=100000,active=false,plays=0;
 const card={name:'見本',num:'1234',kind:'road',label:'交通規制',title:'夜間工事',meta:'21:00 ～ 06:00',
   note:'迂回あり',detail:'工事の詳細',fx:'私のひとこと',aside:'ロゴの横のひとこと',line:'確認しよう',url:'https://example.invalid/'};
 function el(){
   const x={dataset:{},children:[],hidden:false,open:false,clientHeight:132,scrollHeight:120,textContent:'',
     setAttribute(){},toggleAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
     classList:{add(){},remove(){}},remove(){},after(v){nodes.set('restore',v)},
     replaceChildren(...a){this.children=a;this.textContent=a.map(v=>v.textContent).join('')},
     querySelector:q,showModal(){this.open=true},close(){this.open=false;this.onclose?.()}};
   return x
 }
 function q(key){if(!nodes.has(key))nodes.set(key,el());return nodes.get(key)}
 function events(prefix){return {addEventListener(k,v){subscriptions.set(prefix+k,v)},
   removeEventListener(k){subscriptions.delete(prefix+k)}}}
 const motion={matches:false,...events('motion')},host=el();
 const w={Date:{now:()=>now},navigator:{},matchMedia:()=>motion,...events(''),
   document:{...events('doc'),documentElement:{matches:()=>false,dataset:{town:'main'}},
     createElement:el,querySelector:()=>null},
   MutationObserver:class{observe(){}disconnect(){}},
   IntersectionObserver:class{constructor(f){away=v=>f([{isIntersecting:!v}])}observe(){}disconnect(){}},
   setInterval(f){deferred.add(f);return f},clearInterval(f){deferred.delete(f)},
   TNFreeDrive:{mount:()=>({destroy(){}})},
   TNDriveLog:{open:()=>({get moving(){return moving},subscribe(f){driveListener=f;return ()=>driveListener=null},disconnect(){}})},
   TNAirDesk:{director(){let first=true;return (t,manual)=>{
     if(!first&&!manual)return null;
     first=false;return card
   }},refresh:async()=>{}},
   TNAirStage:{create(host,show){return {play(){if(!active)plays++;active=true;show(true)},
     stop(){active=false;show(false)}}}}};
 run('air.js',w);
 const mounted=w.TNFreeDrive.mount(host,{key:'fixture',current:()=>current});
 return {q,host,w,motion,subscriptions,deferred,mounted,away,card,
   get playing(){return active},get plays(){return plays},
   advance(n){now+=n;mounted.update()},move(v){moving=v;driveListener()},logout(){current=false;mounted.update()}}
}
test('顔の文字と共通の一言、実用情報、全文。停止と復帰の後も同じ通知を再生',()=>{
 const f=screen(),{q,card,mounted,motion}=f;
 assert.equal(q('.air-fx').textContent,card.fx);
 assert.equal(q('.air-panel p').textContent,card.aside);
 assert.equal(q('.air-note').textContent,card.note);
 f.advance(5600);assert.equal(q('.air-panel p').textContent,card.line);
 q('.air-more').onclick();
 assert.ok(q('dialog').open&&!f.playing);
 for(const t of [card.fx,card.line,card.aside])assert.ok(q('.air-speech').textContent.includes(t));
 for(const t of [card.note,card.detail])assert.ok(q('dialog p').textContent.includes(t));
 q('.air-close').onclick();assert.ok(f.playing);
 f.w.TNAirDesk.face=()=>'変更した一言';mounted.update();
 assert.equal(q('.air-fx').textContent,'変更した一言');
 f.w.navigator.connection={saveData:true};mounted.update();assert.ok(!f.playing);
 f.w.navigator.connection.saveData=false;mounted.update();assert.ok(f.playing);
 for(const toggle of [f.away,f.move,mounted.setPaused,v=>{motion.matches=v;f.subscriptions.get('motionchange')()},
   v=>f.subscriptions.get(v?'pagehide':'pageshow')(),
   v=>{f.w.document.hidden=v;f.subscriptions.get('docvisibilitychange')()}]){
   const before=f.plays;
   toggle(true);mounted.update();assert.equal(f.playing,false);
   toggle(false);mounted.update();assert.equal(f.playing,true);assert.equal(f.plays,before+1)
 }
 q('.air-more').onclick();f.move(true);assert.ok(!q('dialog').open&&q('.air-next').disabled);
 f.move(false);q('.air-more').onclick();q('.air-stop').onclick();assert.ok(!f.playing);
 q('.air-more').onclick();q('.air-stop').onclick();assert.ok(f.playing);
 f.logout();assert.ok(!f.playing&&f.host.children[0].hidden);
 mounted.destroy();assert.equal(f.deferred.size+f.subscriptions.size,0)
});
test('再生に失敗してもイラスト・画像・私物ファイルで代用しない',()=>{
 const files=read('air.js')+read('air-stage.js')+read('air.css');
 assert.doesNotMatch(files,/<canvas|<img|poster\s*=|getContext\(|drawImage\(|Path2D|background-image:|url\(|localCast|createObjectURL|new Image\(|fetch\(|\.upload\(|img\/air-|air-intro/i);
 assert.match(files,/createElement\('video'\)/);
 assert.match(read('air.css'),/\.air-stage\{[^}]*opacity:0/);
 assert.match(read('air.css'),/\[data-playing\] \.air-stage\{opacity:1/)
});
