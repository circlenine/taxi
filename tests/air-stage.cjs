// Offline fixtures. The real garden, accounts, position and feeds are never opened.
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
function run(file,w){w.window=w;vm.runInNewContext(read(file),w)}
function stage(){
 let now=0,serial=0,depth=0,frames=0,lost=false;
 const requests=new Map();
 const w={performance:{now:()=>now},Path2D:class{},
   requestAnimationFrame(f){const key=serial++;requests.set(key,f);return key},
   cancelAnimationFrame(key){requests.delete(key)}};
 const canvas={width:640,height:560,clientWidth:160,clientHeight:118,hidden:true};
 const gradient=()=>({addColorStop(){}});
 const ctx=new Proxy({canvas,save(){++depth},restore(){assert.ok(--depth>=0)},
   createLinearGradient:gradient,createRadialGradient:gradient,isContextLost:()=>lost,
   fillRect(x,y,w,h){if(x===0&&y===0&&w===320&&h===280)frames++}},
   {get(target,key){
     if(key in target)return target[key];
     return (...args)=>{
       assert.notEqual(key,'drawImage');
       for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),key)
     }
   }});
 canvas.getContext=()=>ctx;
 run('air-stage.js',w);
 return {api:w.TNAirStage,ctx,canvas,requests,get frames(){return frames},get depth(){return depth},
   lose(v){lost=v},advance(){
     now+=40;
     for(const [key,cb] of [...requests]){requests.delete(key);cb(now)}
   }};
}
test('6人の正面、横顔、コント、ダンス、跳び蹴りを毎回描く',()=>{
 const f=stage(),moves=['duel','comic','hero','spar','dance','salute','brief'];
 let n=0;
 for(const move of moves){
   const c={id:n%6,pose:n%4,move},first=f.api.motion(c,0);
   assert.equal(first.u,0);assert.equal(first.yaw,0);
   for(const t of [0,.75,1.84,2.9,3.12,4.05,5.54,6.06,7.56,8.4,10.4]){
     f.api.frame(f.ctx,c,t);n++;
     assert.equal(f.depth,0)
   }
   if(move==='duel'||move==='spar'){
     const jab=f.api.motion(c,move==='duel'?3.12:2.88);
     const jump=f.api.motion(c,move==='duel'?6.06:5.54);
     assert.ok(jab.yaw>1&&jab.hit===1&&jab.kick===0);
     assert.ok(jump.kick===1&&jump.hit===1&&jump.lift < -60)
   }
   if(move==='brief')assert.equal(f.api.motion(c,4).u,0)
 }
 assert.equal(f.frames,n)
});
test('フレームを重複予約しない。停止・復帰・コンテキスト消失をまたいで再生',()=>{
 const f=stage(),player=f.api.start(f.canvas),card={id:0,pose:2,move:'comic'};
 player.play(card);player.play(card);assert.equal(f.requests.size,1);
 assert.equal(f.frames,1);assert.equal(f.canvas.hidden,false);
 player.stop();player.stop();assert.equal(f.requests.size,0);assert.ok(f.canvas.hidden);
 player.play(card);f.advance();assert.equal(f.frames,3);
 player.play({...card,id:1});assert.equal(f.requests.size,1);
 f.lose(true);f.advance();assert.ok(f.canvas.hidden);assert.equal(f.requests.size,0);
 f.lose(false);player.play(card);f.advance();assert.equal(f.requests.size,1);
 assert.equal(f.canvas.hidden,false);player.stop();
 assert.equal(f.api.start({getContext:()=>null}),null)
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
   TNAirStage:{start(canvas){return {play(){if(!active)plays++;active=true;canvas.hidden=false},
     stop(){active=false;canvas.hidden=true}}}}};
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
test('画像、動画、個人ファイルの読み込みとアップロードを行わない',()=>{
 assert.doesNotMatch(read('air.js')+read('air-stage.js')+read('air.css'),
 /<video|<img|drawImage\(|background-image:|url\(|localCast|createObjectURL|new Image\(|fetch\(|\.upload\(/i)
});
