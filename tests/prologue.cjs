const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm=require('node:vm'), path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const src=read('prologue.js');
test('every payoff matches the visible centre line; misses cannot show three alike',()=>{
  const w={};vm.runInNewContext(src,{window:w});
  for(let sym=0;sym<4;sym++)for(let roll=0;roll<1000;roll++){
    let queue=[sym/4,roll/1000];
    const spin=w.TNPrologue.draw(()=>queue.shift()??.9);
    const [a,b,c]=spin.faces;
    assert.equal(a===b,spin.reach);
    assert.equal(a===b&&b===c,spin.win>0);
    assert.equal(a===0&&b===0&&c===0,spin.jackpot);
    assert.equal(spin.win,spin.jackpot?100:spin.win?[100,40,20,10][a]:0);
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
