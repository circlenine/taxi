'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const labels=['少女','カネキ','トーカ','ヤモリ'];
const cast=['カイト','ダイスケ','シュン','ジンキチ','ポンコツ','アナル'];
// Run the actual reel and RAF compositors with no user data or private media.
function episode({ready=true,registered=true,branch=0}={}){
  let tick,raf,ms=0,player,draws=0;
  const writes=[],shots=[],nodes=new Map(),frames=[];
  const ctx={drawImage(img,x,y,sw,sh,dx,dy,w,h){
    assert.equal(img.src,'radio');
    assert(w>=960&&h>=540);
    assert(Math.abs(w/h-sw/sh)<1e-6);
    shots.push({col:(x-2)/418,row:(y-2)/235.25,ms})
  }};
  function element(){
    const types=new Set(),children=[];
    return {children,dataset:{},style:{},append(...items){children.push(...items)},prepend(...items){children.unshift(...items)},
      remove(){},setAttribute(k,v){this[k]=v},getContext:()=>ctx,querySelector(k){
        if(!nodes.has(k))nodes.set(k,element());
        return nodes.get(k)
      },classList:{add(...keys){keys.forEach(k=>types.add(k))},remove(...keys){keys.forEach(k=>types.delete(k))},
        contains:k=>types.has(k),toggle(k,on){if(on)types.add(k);else types.delete(k)}}};
  }
  const document={createElement:element,addEventListener(){},removeEventListener(){}};
  class Image{set src(value){this._src=value;if(value==='radio')Object.assign(this,{naturalWidth:1672,naturalHeight:941,complete:ready})}get src(){return this._src}}
  const window={Image,TNCabArt:{actions:'radio'},
    TNCinema66(){return player={registeredCast:registered,fullMotion:()=>registered,stop(){},destroy(){},preparing(){},
      play(c,w,h,params){frames.push({...params});return true}}},
    TNReelArt(a){a.TNReels={legend(){},marks:cast.map(name=>({name}))}},
    requestAnimationFrame(fn){raf=fn;return 1},cancelAnimationFrame(){raf=null}};
  const localStorage={getItem:k=>k.endsWith('/prologue-1')?JSON.stringify(writes.at(-1)||{pt:145}):null,
    setItem(k,v){assert(k.endsWith('/prologue-1'));writes.push(JSON.parse(v))}};
  const math=Object.assign(Object.create(Math),{random:()=>{draws++;return .99}});
  const context=vm.createContext({window,document,Image,localStorage,Math:math,
    setInterval(f){tick=f;return 1},clearInterval(){tick=null}});
  for(const file of ['film.js','prologue.js'])vm.runInContext(read(file),context);
  const game=window.TNPrologue.mount(element(),{key:'sample',unified:true,blocked:()=>false});
  game.show(true);game.message('idle','本編未連携');
  const node=k=>nodes.get('.np-'+k);
  function advance(n=1){
    for(let i=0;i<n;i++){
      ms+=40;tick?.();raf?.(ms);
      if(game.root.classList.contains('np-choosing'))node('scene').children.find(x=>x.className==='np-fork').children[branch].onclick()
    }
  }
  return {game,advance,node,writes,shots,frames,player,draws:()=>draws}
}
test('both story routes show every guest before the driver reply with no extra draws or PT changes',()=>{
  for(const branch of [0,1]){
    const live=episode({branch}),plain=episode({branch,ready:false});
    for(const app of [live,plain]){
      for(let i=0;i<4900&&app.writes.length<75;i++){
        app.advance();
        if(app.node('film').dataset.source==='dispatch'){
          const {row}=app.shots.at(-1);
          assert.equal(app.node('line b').textContent,labels[row]);
          assert.match(app.node('line span').textContent,/^「.+」$/);
          assert.equal(app.node('film').dataset.cast,'');
          assert.equal(app.writes.at(-1).at,[4,18,26,33][row]);
        }
      }
      assert.equal(app.writes.length,75);
    }
    assert.deepEqual(live.writes,plain.writes);assert.equal(live.draws(),plain.draws());
    assert.equal(plain.shots.length,0);
    for(let row=0;row<4;row++){
      const shots=live.shots.filter(s=>s.row===row);
      assert.deepEqual([...new Set(shots.map(s=>s.col))],[0,1,2,3]);
      const duration=shots.at(-1).ms-shots[0].ms;
      assert(duration>=2600&&duration<=2720);
    }
  }
});
test('a cameo freezes on pause and page hide, then returns to the first gesture of the same regular',()=>{
  const e=episode();
  for(let i=0;i<600&&!e.shots.length;i++)e.advance();
  assert(e.shots.length);e.advance(20);
  e.game.setPaused(true);
  const count=e.shots.length,draws=e.draws(),pt=e.writes.length;
  e.advance(120);assert.equal(e.shots.length,count);
  e.game.setPaused(false);e.advance(3);e.game.show(false);
  const after=e.shots.length;e.advance(120);assert.equal(e.shots.length,after);
  e.game.show(true);e.advance(38);
  assert.equal(e.draws(),draws);assert.equal(e.writes.length,pt);
  assert.equal(e.node('line b').textContent,'少女');
  e.advance(7);
  assert.equal(e.node('line b').textContent,'ジンキチ');
  assert.equal(e.node('film').dataset.source,'film');
  assert.equal(e.frames.at(-1).actor,'j');assert(e.frames.at(-1).age<.05)
});
test('no guest insert is started while the registered film is unavailable',()=>{
  const app=episode({registered:false});
  app.advance(1100);assert(app.writes.length>12);assert.equal(app.shots.length,0);
});
test('the reply cannot flash before the dispatch and a handoff cancels every pending guest repaint',()=>{
  const e=episode();
  for(let i=0;i<600&&!e.shots.length;i++){
    e.advance();
    if(e.writes.at(-1)?.at===4)assert.notEqual(e.node('line b').textContent,'ジンキチ')
  }
  assert.equal(e.node('line b').textContent,'少女');
  assert(!e.frames.some(frame=>frame.chapter===4));
  e.game.message('active','');e.game.show(false);
  const count=e.shots.length;
  e.advance(160);assert.equal(e.shots.length,count);
  assert.notEqual(e.node('line b').textContent,'少女')
});
