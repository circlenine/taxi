'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../web',name),'utf8');
const source=read('slot-controls.js'),css=read('cabinet52.css');

function stage({video=false,installed=false,ready=true}={}){
  const queue=new Map(),nodes=[],listeners=new Map(),shots=[],clears=[],paused=[],observers=new Set();
  let next=0,locked=false,focus,timeout=null;
  function create(tag){
    const classes=new Set();
    const element={
      tag,style:{},dataset:{},children:[],isConnected:true,
      classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),
        toggle(k,on){if(on)classes.add(k);else classes.delete(k)}},
      setAttribute(k,v){this[k]=String(v)},removeAttribute(k){delete this[k]},getAttribute(k){return this[k]},
      append(...items){this.children.push(...items);for(const el of items)el.parentElement=this},
      prepend(...items){this.children.unshift(...items)},replaceChildren(){this.children=[]},
      after(n){this.sibling=n},showPopover(){this.opened=true},remove(){this.isConnected=false},
      querySelector(){return locked?{}:null},querySelectorAll(){return []},click(){this.onclick()},
      focus(){focus=this},getContext(){return {clearRect(...rect){clears.push(rect)}}},currentTime:0,paused:true,ended:false,
      play(){this.paused=this.ended=false;this.onplay?.();return Promise.resolve()},
      pause(){this.paused=true;this.onpause?.()},load(){}
    };
    nodes.push(element);return element
  }
  const document={body:create('body'),createElement:create,createElementNS:(_,name)=>create(name),
    addEventListener(k,v){listeners.set(k,v)},removeEventListener(k){listeners.delete(k)},querySelector:()=>null};
  const host=create('div'),root=create('div'),window={};
  host.id='tnRace';host.append(root);document.body.classList.add('mini');
  const context=vm.createContext({window,document,performance,URL:{createObjectURL:()=>'blob:test',revokeObjectURL(){}},
    setTimeout(fn){timeout=fn;return 1},clearTimeout(){timeout=null},
    requestAnimationFrame(fn){queue.set(++next,fn);return next},cancelAnimationFrame(id){queue.delete(id)},
    MutationObserver:class{constructor(fn){this.fn=fn}observe(){observers.add(this.fn)}disconnect(){observers.delete(this.fn)}}});
  vm.runInContext(source,context);
  const factory=installed?vm.runInContext('('+window.TNControls.toString()+')',context):window.TNControls;
  const TNCut66={crew69:video&&{},firstUnit:()=>ready,fullMotion:()=>ready,
    get registeredCast(){return ready},get pendingMotion(){return !ready},
    reviewLead(ctx,w,h,id,t,pass){shots.push([id,pass,t,w,h]);return true},
    radio(){assert.fail('review cannot reduce an actor to a side window')}};
  const controls=factory({root,installed,play:create('button'),sound:create('button'),items:()=>[],
    menuChange:b=>paused.push(b),projection:{TNCut66}});
  const node=cls=>nodes.find(n=>n.className==='tnc-'+cls);
  return {host,controls,node,nodes,shots,clears,paused,listeners,queue,focus:()=>focus,
    load(){ready=true;timeout?.()},
    lock(){locked=true;for(const observe of [...observers])observe()},
    tick(t){const callbacks=[...queue.values()];queue.clear();for(const fn of callbacks)fn(t)}}
}

test('the one-tap six-driver replay can run before MP4 download, pause and return to the same game',()=>{
  const s=stage();
  s.node('six').click();
  assert.deepEqual(s.paused,[true]);assert(!s.node('screen'));
  const tabs=s.node('cast').children;
  const [pause,change,exit]=s.node('transport').children;
  assert.deepEqual(tabs.map(b=>b.textContent),['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ']);
  s.tick(20);
  for(const pass of [0,1]){
    for(const [i,button] of tabs.entries()){
      button.click();s.tick(21+pass*10+i);
      assert.deepEqual(s.shots.at(-1).slice(0,2),['dskajp'[i],pass]);
      assert.deepEqual(s.shots.at(-1).slice(-2),[960,540]);
      assert.equal(button['aria-pressed'],'true');
      assert.equal(tabs.filter(b=>b['aria-pressed']==='true').length,1)
    }
    if(!pass)change.click()
  }
  pause.click();assert.equal(s.queue.size,0);
  assert.equal(pause.textContent,'再生');
  exit.click();assert.deepEqual(s.paused,[true,false]);
  assert.equal(s.focus(),s.node('six'));assert.equal(s.controls.sheet.hidden,true)
});
test('the local clock completes both passes and automatically releases the real reel clock',()=>{
  const s=stage();
  s.node('six').click();
  for(let t=0;t<=24100;t+=100)s.tick(t);
  assert.equal(new Set(s.shots.map(a=>a[0]+a[1])).size,12);
  assert.equal(s.queue.size,0);assert.deepEqual(s.paused,[true,false])
});
test('an early tap starts on decode, and a dismissed request never reopens the sheet',()=>{
  for(const cancel of [true,false]){
    const s=stage({ready:false});
    s.node('six').click();assert(!s.shots.length);
    if(cancel)s.controls.dismiss();
    s.load();assert.equal(!!s.shots.length,!cancel);
    assert.equal(s.controls.sheet.hidden,cancel)
  }
});
test('a cached crew MP4 never starts a decoder or advances the game during registered review',()=>{
  const s=stage({video:true});
  s.node('six').click();
  assert(s.node('lead').isConnected);
  assert(!s.nodes.some(n=>n.tag==='video'));
  assert.deepEqual(s.paused,[true]);assert.equal(s.queue.size,1);
  s.tick(0);s.tick(2600);assert.equal(s.shots.at(-1)[0],'s');
  assert.equal(s.clears.length,s.shots.length);
  assert.deepEqual(s.clears.at(-1),[0,0,960,540]);
  s.controls.dismiss();assert.deepEqual(s.paused,[true,false]);assert.equal(s.queue.size,0)
});
test('the installed player shows both registered passes on its own clock with no second expansion switch',()=>{
  const s=stage({video:true,installed:true});
  assert(!s.nodes.some(n=>n.className==='tn-cinema-toggle'));
  s.node('six').click();
  const canvas=s.node('lead');
  for(const pass of [0,1]){
    s.tick(pass*12000);
    for(let i=0;i<6;i++){
      s.tick(pass*12000+i*2000+500);
      assert.deepEqual(s.shots.at(-1),['dskajp'[i],pass,.5,960,540]);
      assert(canvas.isConnected);assert.notEqual(canvas.style.visibility,'hidden');
      assert.deepEqual(s.paused,[true]);
    }
    s.tick((pass+1)*12000)
  }
  assert(!s.nodes.some(n=>n.tag==='video'));
  assert.equal(s.clears.length,s.shots.length);
  assert.equal(s.queue.size,0);assert.deepEqual(s.paused,[true,false])
});
test('the parent keeps its frame in place and closes the expanded view on movement, hide, or Escape',()=>{
  for(const reason of ['button','motion','hidden','escape']){
    const s=stage(),zoom=s.nodes.find(n=>n.className==='tn-cinema-toggle');
    const before=s.host.children.slice();
    zoom.click();
    assert.equal(zoom['aria-expanded'],'true');
    assert.equal(s.host.popover,'manual');assert(s.host.opened);
    assert.deepEqual(s.host.children,before);
    if(reason==='button')zoom.click();
    if(reason==='motion')s.lock();
    if(reason==='hidden')s.listeners.get('visibilitychange')();
    if(reason==='escape')s.listeners.get('keydown')({key:'Escape'});
    assert(!s.host.sibling.isConnected);assert.equal(zoom['aria-expanded'],'false');
    assert(!s.host.classList.contains('tn-cinema-open'));assert(!s.listeners.size);
    if(reason==='motion'){zoom.click();assert.equal(zoom['aria-expanded'],'false')}
  }
});
test('the common stage preserves the whole frame and keeps the return button within landscape safe areas',()=>{
  assert.match(css,/\.np-film\{object-fit:contain/);
  assert.match(css,/\.tnc-sheet,\.np-guide\)\{\s*bottom:var\(--tn-cab-note\)/);
  assert.match(css,/grid-template-rows:minmax\(0,3fr\) minmax\(0,1fr\) 60px var\(--tn-cab-note\)/);
  assert.match(source,/grid-template-rows:minmax\(0,3fr\) minmax\(0,1fr\)/);
  assert(!source.includes('tnc-com'));
  for(const [w,h,left,bottom] of [[568,320,0,0],[667,375,0,0],[844,390,47,21],[932,430,59,21]]){
    const width=Math.min(1470,w-left*2,(h-bottom-44)*16/9+190);
    const film=(width-190)*9/16,footer=44;
    assert(width/film>=1.6&&film-148>=64);
    assert(width+2*left<=w&&film+footer+bottom<=h+.01)
  }
});
