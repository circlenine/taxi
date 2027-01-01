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
 const player=w.TNAirStage.create(host,visible=>states.push(visible));
 return {api:w.TNAirStage,clips,host,player,states,timers,
   get visible(){return !!states.at(-1)},
   expire(){assert.equal(timers.size,1);[...timers.values()][0]()},
   advance(time){
     const v=host.current;v.currentTime=time;
     if(timed)v.frame?.(0,{mediaTime:time});else v.ontimeupdate?.()
   }}
}
const desk={module:{}};run('air-desk.js',desk);
const {kit}=desk.module.exports;
const actor=id=>({id,name:kit[id][0],num:kit[id][1],kind:'hot'});
test('6人の名前・番号と動画12本を固定。注意報・規制・緊急通知では無線カットのみ',()=>{
 const {api}=stage();
 assert.equal(kit.length,6);
 const pinned={
   'a-call':'a1082354a9c87155ca35766b87ef0c3e88b46366f4afaacd5e1a7b699f6d7c04',
   'a-take':'06505ecdf741047ec3249d09eed2962889366c306779649c85ac38392da95483',
   'd-call':'cd155fd3ba1686572010c27f715a112df6559cb85e098667a550ecc43bc0e55e',
   'd-take':'c81230aba92a34be041040b901dca505ad3ade8fef6c0e27396070fc11c79e90',
   'j-call':'f4912c7748cec273952f50d7f52b3ae9614122988f7aa8106983789333346ec5',
   'j-take':'8aba8f71713d46a675c05b671ef87bb84b4777323a78b06baa329857702e8df2',
   'k-call':'b661dece50b03dd719be0b6d955ba9f56800d82b392419bfa5176c14f20fbb3a',
   'k-take':'500a261c6d423651331f54fe7ae1693816044a6b336230ea0a160c5d4226afda',
   'p-call':'7e8098e09ac40a984f4ced7fedd86612db7724cf3d64465ec3f4ddec617a0ab3',
   'p-take':'9bd92dfddede05fdacf692d162a7af95a028d918f525f3801454e3de87e4ddd3',
   's-call':'78692f8071a50a077a511628acee8f61d8ff42ab551ade7ef6fbd304972b260a',
   's-take':'983e33ba3261a219bb340f01e25b876e09f5d43e9488a2f0db7d6713da700f1a'
 };
 const checked=new Set();
 for(let id=0;id<6;id++){
   const card=actor(id);
   const full=api.movie(card),call=api.movie({...card,urgent:true});
   assert.equal(api.movie({...card,kind:'road'}),call);
   assert.equal(api.movie({...card,kind:'warn'}),call);
   for(const [path,type] of [[full,'take'],[call,'call']]){
     const key='dskajp'[id]+'-'+type;
     assert.equal(path,'film/desk/'+key+'-'+pinned[key].slice(0,12)+'.mp4');
     const clip=fs.readFileSync(__dirname+'/../web/'+path);
     assert.equal(crypto.createHash('sha256').update(clip).digest('hex'),pinned[key]);
     assert.ok(clip.includes('avc1')&&!clip.includes('soun'));
     assert.ok(clip.indexOf('moov')>0&&clip.indexOf('moov')<clip.indexOf('mdat'));
     checked.add(path)
   }
   for(const bad of [{id:'0'},{id:-1},{id:6},{name:'別の担当'},{num:'000'}])
     assert.equal(api.movie({...card,...bad}),null)
 }
 assert.equal(checked.size,12)
});
for(const timed of [true,false])test('映像が進んだ後に限り表示。再生待ちと一時停止で即時非表示 '+(timed?'frame':'timeupdate'),()=>{
 const f=stage(timed),c=actor(3);
 f.player.play(c);f.player.play(c);assert.equal(f.clips.length,1);
 const v=f.host.current;
 assert.ok(v.playsInline&&v.loop&&v.muted&&!v.controls&&!v.poster);
 f.advance(0);f.advance(0);assert.ok(!f.visible);
 f.advance(.12);assert.ok(f.visible);
 for(const kind of ['onwaiting','onpause','onended']){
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
   if(network){f.host.current.error={code:2};f.host.current.onerror()}
   else f.expire();
   assert.equal(f.clips.length,2);assert.ok(!f.visible);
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
