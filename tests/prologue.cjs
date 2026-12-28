const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm=require('node:vm'), path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const src=read('prologue.js');
test('every payoff matches the visible centre line; misses cannot show three alike',()=>{
  const w={};vm.runInNewContext(src,{window:w});
  for(let sym=0;sym<6;sym++)for(let roll=0;roll<1000;roll++){
    let queue=[sym/6,roll/1000];
    const spin=w.TNPrologue.draw(()=>queue.shift()??.9);
    const [a,b,c]=spin.faces;
    assert.equal(a===b,spin.reach);
    assert.equal(a===b&&b===c,spin.win>0);
    assert.equal(a===0&&b===0&&c===0,spin.jackpot);
    assert.equal(spin.win,spin.jackpot?100:spin.win?[100,40,20,10,30,15][a]:0);
  }
});
test('direct mount is playable without private data and stops on movement, hide or logout',()=>{
  const w={},stock=new Map(),handlers=new Map();
  const el=()=>({isConnected:true,className:'',style:{},children:[],append(...items){this.children.push(...items)},
    classList:{contains(){return false},add(){},remove(){},toggle(){}},setAttribute(k,v){this[k]=v},
    querySelector(s){if(!stock.has(s))stock.set(s,el());return stock.get(s)},
    addEventListener(){},removeEventListener(){},remove(){this.isConnected=false}});
  let paused=false,step=null,scoreWrites=0;
  const document={createElement:el,hidden:false,body:el(),addEventListener(){},removeEventListener(){},querySelector:()=>null,documentElement:{matches:()=>paused}};
  const storage={getItem:()=>null,setItem(key){assert.equal(key,'member1/prologue-1');scoreWrites++}};
  Object.assign(w,{addEventListener(n,fn){handlers.set(n,fn)},removeEventListener(){}});
  const context={window:w,document,localStorage:storage,Math:Object.assign(Object.create(Math),{random:()=>.99}),
    MutationObserver:class{observe(){}disconnect(){}},setInterval(fn){step=fn;return 1},clearInterval(){step=null}};
  vm.runInNewContext(src,context);vm.runInNewContext(read('race.js'),context);
  const host={...el(),replaceChildren(){}};
  const cabinet=w.TNFreeDrive.mount(host,{key:'member1',current:()=>true,slot:null});
  const game=host.children.find(n=>n.className==='np');
  assert(game&&!game.hidden);
  assert.equal(stock.get('.np-reels').children.length,3);
  for(let i=0;i<100;i++)step();
  assert(scoreWrites>0);
  paused=true;cabinet.update();assert(game.hidden&&!step);
  paused=false;cabinet.update();assert(!game.hidden&&step);
  handlers.get('pagehide')();assert(!step);
  handlers.get('pageshow')();assert(step);
  cabinet.destroy();assert(!game.isConnected&&!step)
});
test('records load native game before the controller; no file input remains in the game bridge',()=>{
  const html=read('index.html');
  for(const f of ['prologue.js','prologue.css','night-art.css'])assert(html.includes(f+'?v='));
  assert(html.indexOf('prologue.js')<html.indexOf('src="race.js'));
  assert(!read('slot.js').includes('ファイルを選ぶ'));
  assert(!src.includes('fetch('));
});
function episode(initial={auto:false},AudioContext,master,device={},unified=false){
  const stock=new Map(),saved=[],rolls=[],listeners=new Map();
  let step,phase;
  const el=()=>({style:{},children:[],prepend(...items){this.children.unshift(...items)},append(...items){this.children.push(...items)},
    classList:{items:new Set(),add(...ids){for(const id of ids)this.items.add(id)},remove(...ids){for(const id of ids)this.items.delete(id)},
      toggle(id,on){if(on)this.add(id);else this.remove(id)},contains(id){return this.items.has(id)}},setAttribute(k,v){this[k]=v},
    querySelector(s){if(!stock.has(s))stock.set(s,el());return stock.get(s)},remove(){}});
  const document={createElement:el,addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};
  const localStorage={getItem:k=>k.endsWith('/prologue-1')?JSON.stringify(initial):master??null,
    setItem(k,value){if(k==='sample/bg.story21.sound27')master=value;else saved.push(JSON.parse(value))}};
  const window={AudioContext,...device,TNFilm:{mount(){return {run(){},refresh(){},destroy(){},frame(_n,_who,status){phase=status}}}}};
  vm.runInNewContext(src,{window,document,localStorage,Math:Object.assign(Object.create(Math),{random:()=>rolls.shift()??.99}),
    setInterval(fn){step=fn;return 1},clearInterval(){step=null}});
  const game=window.TNPrologue.mount(el(),{key:'sample',blocked:()=>false,unified});
  game.show(true);
  return {saved,rolls,game,phase:()=>phase,master:()=>master,restore:v=>master=v,listeners,
    view:k=>stock.get('.np-'+k),press(){stock.get('.np-action').onclick()},
    advance(n){for(let i=0;i<n;i++){device.advance?.();step?.()}}};
}
test('manual early stop waits for the gold cue, then 30 awards without a false second jackpot',()=>{
  const e=episode();
  e.rolls.push(.1,.001);
  for(let i=0;i<4;i++)e.press();
  assert.equal(e.view('action').textContent,'予約中');
  assert.equal(e.view('action')['aria-label'],'停止予約済み');
  e.advance(12);
  assert.equal(e.view('flash').textContent,'激アツ');
  assert.equal(e.saved.length,0);
  e.advance(16);
  assert.equal(e.saved.at(-1).bonus,30);
  assert.equal(e.view('reels')['aria-label'],'カイトの赤７、カイトの赤７、カイトの赤７');
  let elapsed=0;
  while(elapsed<1700&&e.saved.at(-1).bonus){
    e.advance(1);elapsed++;
    if(e.saved.length>1)assert.notEqual(e.view('reels')['aria-label'],'カイトの赤７、カイトの赤７、カイトの赤７');
  }
  assert(elapsed*40>55000&&elapsed*40<59000);
  assert.equal(e.saved.length,31);assert.equal(e.saved.at(-1).pt,790);
  assert.equal(e.view('flash').textContent,'30連達成\n累計 ＋790 pt');
  assert.equal(e.view('action').textContent,'回す');
});
test('NEXT guarantees another reach, never a forced win or an endless continuation',()=>{
  const e=episode();
  e.rolls.push(.6,.31,.8,.1);
  for(let i=0;i<4;i++)e.press();
  e.advance(28);assert.equal(e.view('flash').textContent,'NEXT！');
  e.rolls.push(.3,.95,.8,.9,.1);
  for(let i=0;i<3;i++)e.press();
  assert.equal(e.view('flash').textContent,'リーチ');
  e.press();e.advance(28);
  assert.equal(e.view('flash').textContent,'ハズレ');
  assert.equal(e.saved.at(-1).pt,0);
});

test('a brief cut can precede a miss or a jackpot, with no third stop or rainbow before the verdict',()=>{
  for(const outcome of [.23,.01])for(const seed of [.01,.12]){
    const e=episode(),root=e.game.root,drums=e.view('reels'),right=drums.children[2];
    e.rolls.push(seed,outcome,.01,.99);
    for(let i=0;i<4;i++)e.press();
    assert.equal(e.view('flash').className,'np-flash red');
    e.advance(12);
    assert.equal(e.view('flash').className,'np-flash gold');
    assert.equal(right.tnBrake.progress,0);
    e.advance(11);
    assert.equal(root.classList.contains('np-cut69'),seed===.01);
    assert.equal(right.tnBrake.progress,11/16);
    e.game.setPaused(true);e.advance(70);
    assert.equal(right.tnBrake.progress,11/16);
    e.game.setPaused(false);e.advance(4);
    assert.equal(root.classList.contains('rainbow'),false);
    assert(right.classList.contains('rolling'));
    assert.equal(drums['aria-label'],'回転中');
    assert.equal(e.saved.length,0);
    e.advance(1);
    assert.equal(root.classList.contains('np-cut69'),false);
    assert.equal(right.tnBrake,null);
    assert(!right.classList.contains('rolling'));
    assert.equal(root.classList.contains('rainbow'),outcome===.01);
    assert.equal(root.classList.contains('lost'),outcome===.23);
    assert.equal(e.saved.at(-1).pt,outcome===.01?100:0);
  }
});

test('manual waits stay in motion, and an ordinary miss immediately returns control',()=>{
  const e=episode(),right=e.view('reels').children[2];
  e.rolls.push(.01,.23,.01,.99);
  for(let i=0;i<3;i++)e.press();
  e.advance(90);
  assert.equal(right.tnBrake,null);
  assert(right.classList.contains('rolling'));
  assert(!e.game.root.classList.contains('np-cut69'));
  e.press();
  assert.equal(e.view('flash').textContent,'ハズレ');
  e.rolls.push(.85,.95,.5,.7);
  for(let i=0;i<4;i++)e.press();
  assert.equal(e.view('action').textContent,'回す');
  assert(e.view('flash').hidden);
  assert(!e.game.root.classList.contains('lost'));
});

test('six regulars share the opening, with the same names on the reels',()=>{
  const window={};vm.runInNewContext(src,{window});
  const cast=['カイト','ダイスケ','アナル','ポンコツ','シュン','ジンキチ'];
  const lines=window.TNPrologue.scenes.slice(0,12);
  for(const [n,name] of cast.entries()){
    for(const half of [lines.slice(0,6),lines.slice(6)])assert.equal(half.filter(line=>line[1]===name).length,1);
    const e=episode();
    e.rolls.push((n+.5)/6,.95,.1,.8);for(let i=0;i<4;i++)e.press();
    assert(e.view('reels')['aria-label'].startsWith(name+'の'));
    assert.equal(e.saved.at(-1).pt,0)
  }
});

function autoWin(e){
  const start=e.saved.length;
  e.rolls.push(.001,.001);
  for(let n=0;n<120&&start===e.saved.length;n++)e.advance(1);
  assert.equal(e.saved.length,start+1);
  return e.saved.at(-1);
}

test('autoplay excludes 30-run starts for twelve spins on each open and during loading only',()=>{
  const e=episode({auto:true});
  for(let n=0;n<12;n++)assert.equal(autoWin(e).bonus,0);
  e.game.show(false);e.game.show(true);
  for(let n=0;n<12;n++)assert.equal(autoWin(e).bonus,0);
  e.game.message('loading','70%');
  assert.equal(autoWin(e).bonus,0);
  e.game.message('idle','');
  assert.equal(autoWin(e).bonus,30);
  assert.equal(e.saved.at(-1).pt,25*40+100);
});

test('autoplay cannot start a fresh 30-run while an interrupted award awaits explicit resume',()=>{
  const e=episode({auto:true,six:true,at:24,pt:234,bonus:17,bonusWin:123});
  assert.match(e.view('chapter').textContent,/全員モード/);
  assert.equal(e.phase(),'');
  assert.equal(e.view('resume').hidden,false);
  for(let n=0;n<60;n++){
    const saved=autoWin(e);
    assert.equal(saved.bonus,0);
    assert.deepEqual(saved.pending,[{n:17,total:123}]);
  }
  assert.equal(e.saved.at(-1).pt,234+60*40);
  e.view('resume').onclick();
  assert.equal(e.phase(),'bonus');
  assert.equal(e.view('flash').textContent,'30連　残り 17 回\n累計 ＋123 pt');
  assert.equal(e.saved.at(-1).pt,234+60*40);
});

test('manual spins may win during opening or loading and preserve an older pending award',()=>{
  const e=episode({auto:false,six:true,at:24,pt:234,bonus:17,bonusWin:123});
  e.game.message('loading','70%');
  e.rolls.push(.001,.001);
  for(let n=0;n<4;n++)e.press();
  e.advance(28);
  assert.equal(e.saved.at(-1).bonus,30);
  assert.equal(e.saved.at(-1).pt,334);
  e.game.show(false);
  e.game.show(true);
  assert.equal(e.phase(),'');
  assert.equal(e.view('flash').hidden,true);
  assert.deepEqual(e.saved.at(-1).pending,[{n:30,total:100},{n:17,total:123}]);
  e.view('resume').onclick();
  assert.equal(e.phase(),'bonus');
  assert.deepEqual(e.saved.at(-1).pending,[{n:17,total:123}]);
  assert.equal(e.saved.at(-1).bonus,30);
  assert.equal(e.saved.at(-1).pt,334);
});

test('explicitly resuming mid-spin settles the line first and pays only the remaining award',()=>{
  const e=episode({auto:true,six:true,at:24,pt:430,bonus:1,bonusWin:410});
  e.advance(50);
  assert.equal(e.saved.length,1);
  assert.deepEqual(e.saved[0].pending,[{n:1,total:410}]);
  assert.equal(e.view('reels')['aria-label'],'回転中');
  e.view('resume').onclick();
  assert.equal(e.view('resume').disabled,true);
  assert.equal(e.view('resume').textContent,'停止後に再開');
  e.advance(110);
  assert.equal(e.view('resume').hidden,true);
  assert.equal(e.view('flash').textContent,'30連達成\n累計 ＋430 pt');
  assert.equal(e.saved.at(-1).pt,450);
  assert.deepEqual(e.saved.at(-1).pending,[]);
  assert.equal(e.saved.at(-1).at,25);
  e.game.show(false);e.game.show(true);
  assert.equal(e.phase(),'');
});

function audioRig(ios=false){
  let clock=0;
  const rig={permitted:false,tones:0,contexts:[],direct:0,stopped:0,plays:0};
  const session={type:'auto',state:'active',addEventListener(_,cb){this.notify=cb},removeEventListener(_,cb){if(this.notify===cb)this.notify=null}};
  class Context{
    constructor(){rig.context=this;rig.contexts.push(this);this.currentTime=0;this.state='suspended';this.destination={}}
    change(state){this.state=state;this.onstatechange?.()}
    async resume(){if(rig.permitted)this.change('running')}
    async suspend(){this.change('suspended')}
    async close(){this.change('closed')}
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
    createAnalyser(){
      return {connect:target=>{if(target===this.destination)rig.direct++},disconnect(){},
        getFloatTimeDomainData(samples){samples[0]=rig.silent?0:.05}}
    }
    createMediaStreamDestination(){
      const track={stop(){rig.stopped++}};
      return {stream:{getTracks:()=>[track]}}
    }
    createOscillator(){return {frequency:{},connect:n=>n,start(){rig.tones++},stop(){}}}
  }
  class Audio{
    constructor(){rig.media=this;this.currentTime=0;this.paused=true;this.readyState=4}
    setAttribute(){}
    play(){rig.plays++;this.paused=false;return rig.reject?Promise.reject(new Error('blocked')):Promise.resolve()}
    pause(){this.paused=true}
  }
  const device={Audio,performance:{now:()=>clock},navigator:ios?{userAgent:'iPhone',audioSession:session}:{},
    advance(){
      clock+=40;
      if(!rig.frozen&&rig.context?.state==='running')rig.context.currentTime+=.04;
      if(rig.media&&!rig.media.paused&&!rig.still)rig.media.currentTime+=.04;
    }};
  return Object.assign(rig,{session,start:(initial={auto:false,audio:true})=>episode(initial,Context,undefined,device)});
}
test('a suspended saved sound preference needs one tap and is shared with the main cabinet',()=>{
  const rig=audioRig(),e=rig.start({auto:false,audio:true,pt:10,bonus:3,bonusWin:650});
  const sound=e.view('sound');
  assert.equal(e.master(),'1');
  assert.equal(sound.textContent,'音を出す');
  assert.equal(e.game.isSoundOn(),true);
  rig.permitted=true;
  e.listeners.get('pointerdown')({target:sound});
  sound.onclick();
  assert.equal(sound.textContent,'音を出す');
  e.advance(10);
  assert.equal(sound.textContent,'音量 ON');
  assert.equal(rig.context.state,'running');
  assert(rig.tones>0);
  const before=rig.tones;
  e.view('resume').onclick();
  e.advance(70);
  assert(rig.tones>before);
  e.game.show(false);
  assert.equal(rig.context.state,'suspended');
  e.restore('0');e.game.show(true);
  assert.equal(sound.textContent,'音量 OFF');
  assert.equal(e.game.isSoundOn(),false);
  sound.onclick();e.advance(2);assert.equal(e.master(),'1');
  sound.onclick();assert.equal(e.master(),'0');
  assert.equal(rig.context.state,'suspended');
  e.game.destroy();
  assert.equal(rig.context.state,'closed');
  assert.equal(e.listeners.size,0);
});
test('running without a rendering clock or without samples never claims ON, and the tap repairs it',()=>{
  for(const condition of ['frozen','silent']){
    const rig=audioRig();rig.permitted=true;rig[condition]=true;
    const e=rig.start(),sound=e.view('sound');
    e.advance(40);
    assert.equal(rig.context.state,'running');
    assert.equal(sound.textContent,'音を出す');
    assert.equal(sound['aria-pressed'],'false');
    rig[condition]=false;
    sound.onclick();e.advance(3);
    assert.equal(rig.contexts[0].state,'closed');
    assert.equal(e.master(),'1');
    assert.equal(sound.textContent,'音量 ON');
    rig[condition]=true;e.advance(40);
    assert.equal(sound.textContent,'音を出す');
    rig[condition]=false;
    e.listeners.get('pointerup')({target:e.view('action')});e.advance(4);
    assert.equal(sound.textContent,'音量 ON');
    e.game.destroy()
  }
});
test('iOS starts inline playback in the gesture, detects a stalled stream, and restores the previous session',()=>{
  const rig=audioRig(true),e=rig.start({auto:false,audio:false}),sound=e.view('sound');
  rig.permitted=true;rig.still=true;
  sound.onclick();
  assert.equal(rig.plays,1);
  assert.equal(rig.media.playsInline,true);
  assert.equal(rig.session.type,'playback');
  e.advance(20);
  assert.equal(sound.textContent,'音を出す');
  e.advance(15);
  assert.equal(rig.direct,1);
  assert.equal(rig.stopped,1);
  assert.equal(sound.textContent,'音量 ON');
  e.game.show(false);
  assert.equal(rig.session.type,'auto');
  rig.still=false;e.game.show(true);e.advance(5);
  assert.equal(sound.textContent,'音量 ON');
  rig.context.change('interrupted');
  assert.equal(sound.textContent,'音を出す');
  rig.session.notify();e.advance(3);
  assert.equal(sound.textContent,'音量 ON');
  e.game.destroy();
  assert.equal(rig.stopped,2);
  assert.equal(rig.media.srcObject,null);
  assert.equal(rig.session.type,'auto');
  assert.equal(rig.session.notify,null)
});
test('rejected stream falls back directly, stale stream callbacks cannot revive sound after handoff',async()=>{
  const rig=audioRig(true);rig.permitted=true;rig.reject=true;
  const e=rig.start(),sound=e.view('sound');
  await Promise.resolve();e.advance(3);
  assert.equal(rig.direct,1);
  assert.equal(sound.textContent,'音量 ON');
  e.game.show(false);e.game.show(true);
  const error=rig.media.onerror;
  e.game.show(false);error();await Promise.resolve();
  assert.equal(rig.direct,1);
  assert.equal(rig.context.state,'suspended');
  assert.equal(rig.session.type,'auto');
  e.game.destroy()
});
test('a blocked iOS stream can start on the first tap and loses ON even if no interruption event arrives',async()=>{
  const rig=audioRig(true);rig.reject=true;
  const e=rig.start(),sound=e.view('sound');
  await Promise.resolve();e.advance(2);
  assert.equal(sound.textContent,'音を出す');
  rig.reject=false;rig.permitted=true;
  sound.onclick();
  assert.equal(rig.plays,2);
  e.advance(3);
  assert.equal(sound.textContent,'音量 ON');
  rig.context.state='interrupted';
  e.advance(2);
  assert.equal(sound.textContent,'音を出す');
  sound.onclick();e.advance(3);
  assert.equal(sound.textContent,'音量 ON');
  assert.equal(e.master(),'1');
  e.game.destroy()
});

test('verification opens with all six without spending, then a failed install autoplays without resuming an award',()=>{
  const saved={auto:true,six:true,at:9,half:true,pt:680,bonus:14,bonusWin:410};
  const e=episode(saved,undefined,'0',{},true);
  const {game,view,advance}=e;
  for(const [state,message] of [['loading',''],['loading','26%'],['idle','']]){
    game.message(state,message);advance(650);
    assert.equal(view('chapter').textContent,'全員モード');
    assert.match(view('line span').textContent,/腐種（ブール）/);
    assert(!view('line span').textContent.includes('おじいさん、泣いとる'));
    assert.equal(view('resume').hidden,true);
    assert.equal(view('count strong').textContent,'680');
    assert.equal(e.saved.length,0);
    assert.equal(e.phase(),'lineup');
    assert(view('action').disabled);
  }
  game.message('failed','本編を起動できませんでした');
  assert.match(view('line span').textContent,/腐種（ブール）/);
  assert.match(game.root.innerHTML,/腐種（ブール）の運転手/);
  assert.equal(view('action')['aria-label'],'一時停止');
  advance(76);
  assert.equal(e.saved.length,1);
  assert.equal(e.saved[0].bonus,0);
  assert.equal(e.saved[0].pending[0].n,14);
  assert.equal(e.saved[0].pt,680);
  assert.equal(e.phase(),'');
  assert.equal(view('line b').textContent,'ポンコツ');
  assert.equal(view('resume').hidden,true);
  view('how').onclick();
  assert.equal(view('resume').hidden,false);
  view('resume').onclick();
  assert.equal(e.saved.at(-1).pt,680);
  assert.equal(e.saved.at(-1).bonus,14);
  assert.equal(e.saved.at(-1).bonusWin,410);
  assert.equal(view('guide').hidden,true);
  game.destroy()
});

test('the standby screen keeps the lineup reading when the main story closes',()=>{
  const {game,view}=episode({},undefined,'0',{},true);
  game.message('loading','');
  const caption=view('line span').textContent;
  game.message('active','');
  game.message('idle','本編を閉じました。');
  assert.match(caption,/腐種（ブール）/);
  assert.equal(view('line span').textContent,caption);
  game.destroy();
});

test('all three openings advance on their own, offer two leads and keep a parked award intact',()=>{
  for(const [at,answers] of [
    [27,['わしの仮面','ダイスケの方']],
    [2,['兄ちゃんの傘','仮面を着けろ']],
    [19,['仮面でおとり','無線で合図']]
  ]){
    for(const pick of [0,1,null]){
      const e=episode({story69:true,at,auto:false,pt:680,bonus:9,bonusWin:360},undefined,'0',{},true);
      const {game,advance,view}=e;
      // A load failure can arrive while a dialog has the game suspended.
      game.show(false);
      game.message(pick===0?'idle':'failed',pick===0?'本編未連携':'本編を起動できませんでした');
      advance(500);assert.equal(e.saved.length,0);
      game.show(true);assert.equal(view('action')['aria-label'],'一時停止');
      const fork=view('scene').children.find(c=>c.className==='np-fork');
      for(let i=0;i<560&&fork.hidden;i++)advance(1);
      assert.equal(fork.hidden,false);
      assert.equal(e.saved.length,8);
      assert.equal(e.saved.at(-1).pending[0].total,360);
      const choices=fork.children.slice(0,2);
      assert.notEqual(choices[0].textContent,choices[1].textContent);
      e.press();advance(150);choices[1].onclick();
      assert.equal(fork.hidden,false);
      e.press();
      if(pick===null){advance(118);assert(!fork.hidden);advance(3)}
      else choices[pick].onclick();
      assert(fork.hidden);
      assert.equal(view('line b').textContent,'ジンキチ');
      assert(view('line span').textContent.includes(answers[pick??1]));
      assert.equal(e.saved.at(-1).pt,680);
      assert.equal(e.saved.at(-1).bonus,0);
      assert.equal(e.saved.at(-1).pending[0].n,9);
      game.destroy()
    }
  }
});
