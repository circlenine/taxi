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
function episode(){
  const stock=new Map(),saved=[],rolls=[];
  let step;
  const el=()=>({style:{},children:[],append(...items){this.children.push(...items)},
    classList:{add(){},remove(){},toggle(){}},setAttribute(k,v){this[k]=v},
    querySelector(s){if(!stock.has(s))stock.set(s,el());return stock.get(s)},remove(){}});
  const document={createElement:el,addEventListener(){},removeEventListener(){}};
  const localStorage={getItem:()=>JSON.stringify({auto:false}),setItem(k,value){saved.push(JSON.parse(value))}};
  const window={};
  vm.runInNewContext(src,{window,document,localStorage,Math:Object.assign(Object.create(Math),{random:()=>rolls.shift()??.99}),
    setInterval(fn){step=fn;return 1},clearInterval(){step=null}});
  window.TNPrologue.mount(el(),{key:'sample',blocked:()=>false}).show(true);
  return {saved,rolls,view:k=>stock.get('.np-'+k),press(){stock.get('.np-action').onclick()},
    advance(n){for(let i=0;i<n;i++)step?.()}};
}
test('manual early stop waits for the gold cue, then 30 awards without a false second jackpot',()=>{
  const e=episode();
  e.rolls.push(.1,.001);
  for(let i=0;i<4;i++)e.press();
  assert.equal(e.view('action').textContent,'停止予約済み');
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
  assert.equal(e.view('flash').textContent,'30連達成\n＋790 pt');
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
