// Offline fixtures. The real garden, accounts, position and feeds are never opened.
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
function run(file,w){w.window=w;vm.runInNewContext(read(file),w)}
const crypto=require('node:crypto');
const keys='dskajpg',tags=['call','fight','odd','pose','play'],suits=['duty','casual'];
const testManifest=Object.freeze(Object.fromEntries([...keys].flatMap(key=>suits.flatMap(s=>tags.map(t=>{
 const name=[key,s,t].join('-');
 return [name,crypto.createHash('sha256').update(name).digest('hex')]
})))));
function stage(timed=true,options={}){
 const clips=[],timers=new Map(),states=[],hints=[];
 const samples=options.manifest||testManifest;
 let n=0;
 const w={TNAirManifest:samples,document:{createElement(tag){
   assert.equal(tag,'video');
   const v={paused:true,readyState:4,videoWidth:264,currentTime:0,duration:3,
     play(){
       if(options.reject)return Promise.reject({name:options.reject});
       this.paused=false;return Promise.resolve()
     },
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
 const film=options.film||{get:key=>({url:key}),prefetch:async key=>({url:key})};
 const player=w.TNAirStage.create(host,(visible,tag,reason)=>{
   states.push(visible);hints.push(reason)
 },film,options.enabled);
 return {api:w.TNAirStage,clips,host,player,states,timers,hints,
   get visible(){return !!states.at(-1)},
   expire(){assert.equal(timers.size,1);[...timers.values()][0]()},
   advance(time){
     const v=host.current;v.currentTime=time;
     if(timed)v.frame?.(0,{mediaTime:time});else v.ontimeupdate?.()
   }}
}
const desk={module:{},TNAirManifest:testManifest};run('air-desk.js',desk);run('air-stage.js',desk);
const {kit}=desk.module.exports;
const actor=id=>({id,name:kit[id][0],num:kit[id][1],kind:'hot'});
const filesFor=id=>Object.keys(testManifest).filter(k=>k.startsWith(keys[id]+'-')&&!k.endsWith('-call'));
test('7人の出演と場面の対応。警報・緊急・規制は無線だけ',()=>{
 const {api}=stage();
 assert.equal(kit.length,7);
 assert.equal(kit[6][0],'ジュンヤ');assert.equal(kit[6][1],'');
 for(let id=0;id<kit.length;id++){
   const card=actor(id);
   assert.ok(filesFor(id).includes(api.movie(card)));
   const call=api.movie({...card,urgent:true});
   assert.equal(call,keys[id]+'-duty-call');
   for(const kind of ['warn','road'])assert.equal(api.movie({...card,kind}),call);
   for(const bad of [{id:'0'},{id:-1},{id:7},{name:'別の担当'},{num:'000'}])
     assert.equal(api.movie({...card,...bad}),null)
 }
});
test('旧映像・ファイル選択・任意のURLを使用しない。配信準備中は通知文を維持',()=>{
 const stageCode=read('air-stage.js'),film=read('air-film.js');
 assert.doesNotMatch(stageCode+film,/film\/desk|\.mp4['"]|localCast|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|\.upload\(|https?:\/\//);
 assert.doesNotMatch(stageCode+film+read('air.js'),/air-file|air-choose|indexedDB|type="file"|演技集/);
 const el={replaceChildren(v){this.current=v}};
 for(const loader of [undefined,{get(){return null}}]){
   const x=desk.TNAirStage.create(el,v=>assert.ok(!v),loader);
   kit.forEach((_,i)=>{x.play(actor(i));assert.equal(el.current,undefined)})
 }
});
test('本番の配信リストは全員の乗務服と私服を網羅し、すべて別の動画。読込順と更新キーも一致',()=>{
 const w={};run('air-manifest.js',w);
 const catalog=w.TNAirManifest,files=Object.keys(catalog);
 assert.ok(Object.isFrozen(catalog));
 const all=new Set(files.map(k=>k.split('-')[2]));
 assert.ok(all.has('call')&&all.size>=2);
 assert.equal(files.length,keys.length*suits.length*all.size);
 assert.equal(new Set(Object.values(catalog)).size,files.length);
 for(const key of keys)for(const outfit of suits)for(const tag of all){
   assert.match(tag,/^[a-z][a-z0-9]*$/);
   assert.match(catalog[[key,outfit,tag].join('-')],/^[a-f0-9]{64}$/)
 }
 const html=read('index.html');let last=-1;
 for(const name of ['air-manifest.js','air-film.js','air-stage.js','air.js']){
   const file=read(name),hash=crypto.createHash('sha1').update('blob '+Buffer.byteLength(file)+'\0').update(file).digest('hex').slice(0,12);
   const i=html.indexOf(name+'?v='+hash);
   assert.ok(i>last,name);last=i
 }
});
test('1人でも片方の衣装が欠ける新しい章は再生しない。中途半端な告知に別人の動画を使わない',()=>{
 const manifest={...testManifest};
 for(const key of keys)for(const outfit of suits)manifest[key+'-'+outfit+'-newshot']='a'.repeat(64);
 delete manifest['g-casual-newshot'];
 delete manifest['k-duty-call'];
 const t=stage(true,{manifest}),c=actor(6);
 t.player.play(c);
 for(let n=0;n<32;n++){
   assert.ok(filesFor(6).includes(t.host.current.src));t.advance(0);t.advance(.3);t.host.current.onended()
 }
 t.player.play({...actor(0),kind:'warn'});assert.ok(!t.host.current);
 assert.equal(t.hints.at(-1),'unavailable');
 assert.equal(stage(true,{manifest:{}}).api.movie(c),null)
});
test('初回選択不要。到着前も後も同じ通知を維持し、先読みや交代前の遅延応答を破棄',()=>{
 const ready=new Set(),requests=[];
 const film={get(k){if(!k)return null;requests.push(k);return ready.has(k)?{url:k}:null}};
 const f=stage(true,{film}),first=actor(0),next=actor(6);
 f.player.play(first);f.player.play(first);assert.equal(requests.length,1);
 assert.equal(f.hints.at(-1),'loading');assert.ok(!f.visible);
 f.player.play(next);assert.equal(requests.length,2);
 ready.add(requests[0]);f.player.refresh(requests[0]);assert.ok(!f.host.current);
 f.player.refresh('k-duty-call');assert.ok(!f.host.current);
 ready.add(requests[1]);f.player.refresh(requests[1]);
 assert.equal(requests.length,3);assert.equal(requests[1],requests[2]);
 assert.match(f.host.current.src,/^g-duty-/);f.advance(0);f.advance(.2);assert.ok(f.visible);
 f.player.refresh(requests[1]);assert.equal(f.clips.length,1);
 f.player.stop();f.player.refresh(requests[1]);assert.ok(!f.host.current)
});
test('動画取得失敗時だけ再取得できる。自動連打せず、指示後に同じ人から再開',()=>{
 let pending,ready=false,count=0;
 const f=stage(true,{film:{get(k){pending=k;return ready?{url:k}:null},retry(k){assert.equal(k,pending);count++;ready=true}}});
 const c=actor(5);f.player.play(c);f.player.refresh(pending,'failed');
 f.player.play(c);assert.ok(!f.host.current);assert.equal(count,0);assert.equal(f.hints.at(-1),'failed');
 f.player.retry();f.player.retry();assert.equal(count,1);assert.equal(f.host.current.src,pending)
});
test('Safariが自動再生を拒否した時は、次の通知に飛ばさずタップで再生',async()=>{
 const options={reject:'NotAllowedError'},f=stage(true,options),c=actor(5);
 f.player.play(c);const key=f.host.current.src;await Promise.resolve();
 assert.equal(f.hints.at(-1),'tap');assert.ok(!f.host.current);
 f.player.play(c);assert.equal(f.clips.length,1);
 options.reject=null;f.player.retry();assert.equal(f.host.current.src,key);
 f.advance(.01);f.advance(.05);assert.ok(f.visible)
});
test('同じ通知で自動切替。7人の抽選は独立、各巡の重複も境界の連続再生もなし',()=>{
 const f=stage(),all=kit.map((_,id)=>({id,files:filesFor(id),last:null,seen:new Set()}));
 function check(person){
   const {src}=f.host.current;
   assert.ok(person.files.includes(src));
   assert.notEqual(src,person.last);assert.ok(!person.seen.has(src));
   assert.equal(src.split('-')[1],suits[person.seen.size%2]);
   assert.equal(f.host.current['data-outfit'],src.split('-')[1]);
   assert.equal(f.host.current['data-cue'],src.split('-')[2]);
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
     f.advance(0);f.advance(.85);f.advance(2.96);v.onended();
     assert.notEqual(f.host.current,v);assert.equal(f.host.current.src,keys[person.id]+'-casual-call');
     f.advance(.02);f.advance(.3)
   }
 }
});
test('次の動画だけを先読みし、切替・破棄で取り消す。最初の静止フレームは見せない',async()=>{
 const f=stage(),card=actor(6);
 f.player.play(card);
 const first=f.host.current;
 first.duration=3;
 f.advance(0);f.advance(.2);assert.equal(f.clips.length,1);
 f.advance(2.3);f.advance(2.4);await Promise.resolve();
 assert.equal(f.clips.length,2);assert.equal(f.host.current,first);
 const warm=f.clips[1];assert.ok(warm.paused&&warm.src!==first.src);
 const stale=first.onended;stale();assert.equal(f.host.current,warm);
 assert.ok(!warm.paused&&!f.visible&&first.cleared);
 f.advance(0);assert.ok(!f.visible);
 warm.duration=3;f.advance(2.4);await Promise.resolve();assert.ok(f.visible);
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
 assert.equal(f.hints.at(-1),'unsupported');f.player.retry();
 f.player.play(c);assert.equal(f.clips.length,1);
 assert.ok(!f.visible&&!f.host.current);assert.equal(f.timers.size,0)
});
function screen(setup){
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
 setup?.(w,card);
 run('air.js',w);
 const mounted=w.TNFreeDrive.mount(host,{key:'fixture',current:()=>current});
 return {q,host,w,motion,subscriptions,deferred,mounted,away,card,
   get playing(){return active},get plays(){return plays},
   advance(n){now+=n;mounted.update()},move(v){moving=v;driveListener()},logout(){current=false;mounted.update()}}
}
test('最初のジンキチの気象通知。実際の動画読込処理から表示まで、選択不要で通信後のタップにも対応',async()=>{
 const reads=[],releases=[],wait=()=>new Promise(done=>setImmediate(done));
 let blocked=true,requests=0;
 const f=screen((w,card)=>{
   Object.assign(card,actor(4),{kind:'warn',urgent:true,title:'強風注意報',fx:'やんね？やんね？'});
   const db={from(table){
     assert.equal(table,'tn_air_clips');
     const row={};
     return {select(s){assert.equal(s,'clip_key,sha,payload');return this},
       eq(k,v){row[k]=v;return this},
       async maybeSingle(){reads.push(row.clip_key);return {data:{...row,payload:Buffer.from(row.clip_key).toString('base64')}}}}
   }};
   // Provide the same lexical client that shared.js installs, no app or network.
   Object.assign(w,{db,TNAirManifest:testManifest,setTimeout,clearTimeout,atob,AbortController,
     Blob,crypto:{subtle:{digest:async(_,b)=>crypto.createHash('sha256').update(b).digest()}},
     URL:{createObjectURL(){return 'blob:fixture'+(++requests)},revokeObjectURL(url){releases.push(url)}}});
   const el=w.document.createElement;
   w.document.createElement=tag=>tag!=='video'?el():{
     play(){return blocked?Promise.reject({name:'NotAllowedError'}):Promise.resolve()},
     requestVideoFrameCallback(cb){this.frame=cb},
     setAttribute(){},removeAttribute(){},pause(){},load(){},readyState:4,videoWidth:264
   };
   run('air-film.js',w);run('air-stage.js',w)
 });
 const {q,host}=f,root=host.children[0],start=q('.air-start');
 assert.equal(q('.air-name span').textContent,'ジンキチ');
 assert.equal(q('.air-fx').textContent,'やんね？やんね？');
 assert.equal(q('.air-panel strong').textContent,'強風注意報');
 assert.equal(q('.air-wait').hidden,false);assert.ok(start.hidden);
 await wait();assert.deepEqual(reads,['j-duty-call']);
 assert.ok(!start.hidden);assert.equal(start.textContent,'動画を再生');
 blocked=false;start.onclick();assert.ok(start.hidden);
 const v=q('.air-stage').children[0];
 assert.equal(v.src,'blob:fixture1');assert.ok(!root['data-playing']);
 v.frame(0,{mediaTime:0});v.frame(0,{mediaTime:.1});
 assert.ok(root['data-playing']);assert.equal(q('.air-panel strong').textContent,'強風注意報');
 v.onended();await wait();assert.deepEqual(reads,['j-duty-call','j-casual-call']);
 const next=q('.air-stage').children[0];
 assert.equal(next.src,'blob:fixture2');assert.ok(!root['data-playing']);
 next.frame(0,{mediaTime:0});next.frame(0,{mediaTime:.1});
 assert.ok(root['data-playing']);assert.equal(q('.air-name span').textContent,'ジンキチ');
 f.logout();assert.ok(root.hidden);f.mounted.destroy();
 assert.deepEqual(releases,['blob:fixture1','blob:fixture2'])
});
test('非表示中に到着した動画は再生を待ち、同じ通知に復帰できる。権限エラーで再試行しない',()=>{
 let ready=false,key,enabled=true;
 const film={get(k){key=k;return ready?{url:k}:null}};
 const f=stage(true,{film,enabled:()=>enabled}),card=actor(1);
 f.player.play(card);enabled=false;ready=true;const wanted=key;
 f.player.refresh(key);assert.ok(!f.host.current);
 enabled=true;f.player.play(card);assert.equal(f.host.current.src,wanted);
 f.player.stop();ready=false;film.denied=true;
 f.player.play(actor(3));f.player.refresh(key,'failed');
 assert.equal(f.hints.at(-1),'denied');
 ready=true;f.player.retry();assert.ok(!f.host.current)
});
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
 assert.doesNotMatch(files,/<canvas|<img|poster\s*=|getContext\(|drawImage\(|Path2D|background-image:|url\(|localCast|createObjectURL|new Image\(|\bfetch\s*\(|\.upload\(|img\/air-|air-intro/i);
 assert.match(files,/createElement\('video'\)/);
 assert.match(read('air.css'),/\.air-stage\{[^}]*opacity:0/);
 assert.match(read('air.css'),/\[data-playing\] \.air-stage\{opacity:1/)
});
