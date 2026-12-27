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
function episode(initial={auto:false},AudioContext,master){
  const stock=new Map(),saved=[],rolls=[],listeners=new Map();
  let step,phase;
  const el=()=>({style:{},children:[],append(...items){this.children.push(...items)},
    classList:{items:new Set(),add(...ids){for(const id of ids)this.items.add(id)},remove(...ids){for(const id of ids)this.items.delete(id)},
      toggle(id,on){if(on)this.add(id);else this.remove(id)},contains(id){return this.items.has(id)}},setAttribute(k,v){this[k]=v},
    querySelector(s){if(!stock.has(s))stock.set(s,el());return stock.get(s)},remove(){}});
  const document={createElement:el,addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};
  const localStorage={getItem:k=>k.endsWith('/prologue-1')?JSON.stringify(initial):master??null,
    setItem(k,value){if(k==='sample/bg.story21.sound27')master=value;else saved.push(JSON.parse(value))}};
  const window={AudioContext,TNFilm:{mount(){return {run(){},refresh(){},destroy(){},frame(_n,_who,status){phase=status}}}}};
  vm.runInNewContext(src,{window,document,localStorage,Math:Object.assign(Object.create(Math),{random:()=>rolls.shift()??.99}),
    setInterval(fn){step=fn;return 1},clearInterval(){step=null}});
  const game=window.TNPrologue.mount(el(),{key:'sample',blocked:()=>false});
  game.show(true);
  return {saved,rolls,game,phase:()=>phase,master:()=>master,restore:v=>master=v,listeners,
    view:k=>stock.get('.np-'+k),press(){stock.get('.np-action').onclick()},
    advance(n){for(let i=0;i<n;i++)step?.()}};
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

test('six regulars share the opening, with the same names on the reels',()=>{
  const window={};vm.runInNewContext(src,{window});
  const cast=['カイト','ダイスケ','アナル','ポンコツ','シュン','ジンキチ'];
  const lines=window.TNPrologue.scenes.slice(24);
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

test('a suspended saved sound preference needs one tap and is shared with the main cabinet',()=>{
  let permitted=false,tones=0,context;
  class Audio{
    constructor(){context=this;this.currentTime=0;this.state='suspended'}
    async resume(){if(permitted){this.state='running';this.onstatechange?.()}}
    async suspend(){this.state='suspended';this.onstatechange?.()}
    async close(){this.state='closed'}
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
    createOscillator(){return {frequency:{},connect:n=>n,start(){tones++},stop(){}}}
  }
  const e=episode({auto:false,audio:true,pt:10,bonus:3,bonusWin:650},Audio);
  const sound=e.view('sound');
  assert.equal(e.master(),'1');
  assert.equal(sound.textContent,'音を再開');
  assert.equal(e.game.isSoundOn(),true);
  permitted=true;
  e.listeners.get('pointerdown')({target:sound});
  sound.onclick();
  e.advance(10);
  assert.equal(sound.textContent,'音量 ON');
  assert.equal(context.state,'running');
  assert(tones>0);
  const before=tones;
  e.view('resume').onclick();
  e.advance(70);
  assert(tones>before);
  e.game.show(false);
  assert.equal(context.state,'suspended');
  e.restore('0');e.game.show(true);
  assert.equal(sound.textContent,'音量 OFF');
  assert.equal(e.game.isSoundOn(),false);
  sound.onclick();assert.equal(e.master(),'1');
  sound.onclick();assert.equal(e.master(),'0');
  assert.equal(context.state,'suspended');
  e.game.destroy();
  assert.equal(context.state,'closed');
  assert.equal(e.listeners.size,0);
});
