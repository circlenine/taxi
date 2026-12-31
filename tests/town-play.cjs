'use strict';
// Run the real scripts together in one browser-like realm. No installed film,
// account, device storage, location, outside clock or remote services needed.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const sources=['town-art','town-areas','town-radio','town-drive','town-wild',
  'town-fishing','town','town-scenery','town-map','town-interiors','town-casino','town-salon','town-shadow','town-house','town-income','town-link','town-match','town-locals','town-street','town-play'].map(id=>{
    const name=id+'.js';
    return new vm.Script(fs.readFileSync(__dirname+'/../web/'+name,'utf8'),{filename:name})
  });
const gardenScripts=['town-minis','town-garden','town-album'].map(name=>
  new vm.Script(fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8'),{filename:name+'.js'}));
function setup(initial={},me=2,folded=false,garden=false){
  const callbacks=new Map(),switches=[],storage=new Map();
  const store='local-game/town.v1';
  storage.set(store,JSON.stringify(initial));
  if(folded)storage.set('tn.town.folded','1');
  const epoch=Date.parse('2026-12-30T20:15:00+09:00');
  let now=0,token=0,draws=0;
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  function context(canvas){
    const base={canvas,createLinearGradient:gradient,createRadialGradient:gradient,
      drawImage(image){assert.ok(image?.tag==='canvas');draws++},
      fillRect:noop,fillText:noop,save:noop,restore:noop,scale:noop,translate:noop};
    return new Proxy(base,{get:(o,k)=>o[k]??noop})
  }
  class Element{
    constructor(tag){
      this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.className='';
      this.style={setProperty(k,v){this[k]=v}};
      this.classList={
        contains:k=>this.className.split(/\s+/).includes(k),
        add:(...xs)=>{this.className+=' '+xs.join(' ')},
        remove:(...xs)=>{this.className=this.className.split(/\s+/).filter(k=>!xs.includes(k)).join(' ')},
        toggle:(k,on)=>on?this.classList.add(k):this.classList.remove(k)
      }
    }
    append(...items){for(const i of items){i.parent=this;this.children.push(i)}}
    prepend(...items){for(const i of items.reverse()){i.parent=this;this.children.unshift(i)}}
    remove(){
      if(!this.parent)return;
      this.parent.children.splice(this.parent.children.indexOf(this),1);
      this.parent=null
    }
    replaceChildren(...xs){this.children.slice().forEach(n=>n.remove());this.append(...xs)}
    get textContent(){return (this.label||'')+this.children.map(i=>i.textContent).join('')}
    set textContent(v){this.label=v;this.replaceChildren()}
    setAttribute(k,v){this.attrs[k]=String(v)}
    toggleAttribute(k,v){if(v)this.attrs[k]='';else delete this.attrs[k]}
    getContext(){return this.ctx??=context(this)}
    getBoundingClientRect(){return {width:336,height:189,left:14,top:30}}
    *descendants(active=false){
      if(active&&(this.hidden||this.inert))return;
      yield this;
      for(const n of this.children)yield* n.descendants(active)
    }
    querySelector(name){
      return [...this.descendants()].find(i=>name.startsWith('.')?i.classList.contains(name.slice(1)):
        name.startsWith('[data-act=')?name==='[data-act="'+i.dataset.act+'"]':i.tag===name)
    }
    getAttribute(name){return this.attrs[name]??null}
    removeAttribute(name){delete this.attrs[name]}
    showPopover(){this.open=true}
    hidePopover(){this.open=false}
    matches(q){return q===':popover-open'&&this.open}
    contains(el){return [...this.descendants()].includes(el)}
    closest(q){
      for(let el=this;el;el=el.parent)if((q.includes('[hidden]')&&el.hidden)||(q.includes('[inert]')&&el.inert))return el;
      return null
    }
    focus(){doc.activeElement=this}
    click(){this.onclick?.({})}
    get isConnected(){return host.contains(this)}
  }
  const doc={createElement:tag=>new Element(tag)};
  const w={document:doc,Date:class extends Date{static now(){return epoch+now}},
    localStorage:{getItem:key=>storage.get(key),setItem(k,v){assert.ok(k===store||k==='tn.town.folded');storage.set(k,v)}},
    requestAnimationFrame(f){callbacks.set(++token,f);return token},
    cancelAnimationFrame(i){callbacks.delete(i)}};
  w.window=w;vm.createContext(w);
  vm.runInContext('let seed=88;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)',w);
  for(const script of sources)script.runInContext(w);
  if(garden)for(const script of gardenScripts)script.runInContext(w);
  const link={initial,me,operator:true,peers:{},issue:()=>'',available:()=>true,
    board:{available:()=>false},save(data){w.localStorage.setItem(store,JSON.stringify(data));return true},
    setActive(){},tick(){},wave(){},pardon(){}};
  const host=new Element('main'),view=w.TNCommunity.mount(host,'local-game',on=>switches.push(on),link);
  const panel=host.querySelector('.town-panel'),nav=host.querySelector('.town-tabs');
  const screen=panel.querySelector('.tc-screen').children[0];
  function tick(frames=1){
    for(let i=0;i<frames;i++){
      now+=100;
      assert.ok(callbacks.size<=1,'Only one clock may run');
      for(const [key,fn] of [...callbacks]){callbacks.delete(key);fn(now)}
    }
  }
  const find=id=>[...host.descendants(true)].find(el=>el.dataset.act===id);
  function press(id){
    const b=find(id);
    assert.ok(b,'Missing active button '+id+' in '+[...host.descendants(true)].map(n=>n.dataset.act).filter(Boolean));
    assert.ok(!b.disabled,id+' is disabled');b.onclick({})
  }
  function tap(x,y){
    const b=screen.getBoundingClientRect();
    screen.onclick({clientX:b.left+x*b.width/384,clientY:b.top+y*b.height/216})
  }
  function saved(){return JSON.parse(storage.get(store))}
  function location(){return panel.querySelector('.tc-top').children[0].textContent}
  view.update(true);tick();
  return {link,view,panel,w,doc,nav,host,press,find,tap,tick,switches,callbacks,location,saved,screen,
    draws:()=>draws,steady:()=>vm.runInContext('Math.random=()=>.015',w)}
}

test('Fold for records pauses the town, persists separately and resumes with just one clock',()=>{
  const {view,press,tick,find,callbacks,switches,host,panel,w,draws}=setup();
  press('daily');press('foldTown');
  assert.ok(panel.hidden&&host.classList.contains('tc-folded'));
  assert.equal(callbacks.size,0);assert.equal(find('daily'),undefined);
  assert.equal(w.localStorage.getItem('tn.town.folded'),'1');
  const reopen=find('unfoldTown'),count=draws();
  assert.ok(reopen);view.select(false);assert.deepEqual(switches,[]);
  view.update(false);reopen.click();tick(4);assert.equal(draws(),count);
  view.update(true);tick(3);assert.equal(callbacks.size,0);
  press('unfoldTown');reopen.click();tick(2);
  assert.ok(draws()>count&&!panel.hidden);assert.equal(callbacks.size,1);
  assert.equal(w.localStorage.getItem('tn.town.folded'),'0');
  press('expand');press('daily');press('foldTown');
  assert.ok(!host.classList.contains('tc-wide'));assert.equal(callbacks.size,0);
  view.destroy();reopen.click();assert.equal(callbacks.size,0);
  assert.ok(!host.classList.contains('tc-folded')&&!host.contains(reopen));
});
test('A folded return visit starts idle and controls still work with unavailable preference storage',()=>{
  const {view,w,callbacks,find,press,tick,draws,saved}=setup({mess:15},2,true);
  assert.equal(callbacks.size,0);assert.equal(draws(),0);
  const save=w.localStorage.setItem;
  w.localStorage.setItem=(k,v)=>{if(k==='tn.town.folded')throw Error('unavailable');save(k,v)};
  press('unfoldTown');tick(2);assert.ok(draws()>0);
  press('daily');assert.ok(find('board')&&find('menuCare'));press('menuSweep');tick(2);
  assert.equal(saved().mess,0);press('daily');assert.ok(find('menuSweep').disabled);
  press('menuCare');assert.ok(find('close'));press('close');
  press('daily');press('foldTown');assert.equal(callbacks.size,0);view.destroy();
});

test('Town starts at the plaza. Only a confirmed machine starts a slot, and returning never doubles the clock',()=>{
  const {view,press,tick,find,tap,location,panel,nav,switches,callbacks,host,draws}=setup();
  assert.equal(location(),'みんなの街');assert.ok(view.town&&nav.hidden&&draws()>0);
  assert.equal(find('yes'),undefined);
  press('hall');tick(14);assert.equal(location(),'遊技場');assert.deepEqual(switches,[]);
  tap(192,98);tick(8);
  assert.ok(panel.textContent.includes('スロットで遊びますか？'));
  assert.equal(find('home'),undefined);
  press('no');tick(8);assert.deepEqual(switches,[]);assert.ok(view.town);
  press('hall');tick(10);press('yes');
  assert.deepEqual(switches,[false]);assert.equal(callbacks.size,0);
  assert.ok(panel.hidden&&!nav.hidden&&!view.town);
  const last=draws();tick(5);assert.equal(draws(),last);
  view.update(false);nav.children[0].onclick();assert.deepEqual(switches,[false]);
  view.update(true);nav.children[0].onclick();tick(3);
  assert.equal(location(),'遊技場');assert.deepEqual(switches,[false,true]);
  assert.equal(callbacks.size,1);assert.equal(nav.hidden,true);
  press('home');tick(5);assert.equal(location(),'みんなの街');
  view.destroy();assert.equal(host.children.length,0);assert.equal(callbacks.size,0);
  view.update(true);tick(5);assert.equal(callbacks.size,0)
});

test('Drive pauses while off screen and returns a completed run to the same town wallet',()=>{
  const {view,press,tick,tap,location,find,callbacks,screen,draws,saved,switches}=setup();
  press('garage');tick(15);assert.equal(location(),'ドライブ');
  press('garage');tick(10);assert.equal(location(),'水都ライン');
  press('start');tap(52,148);tick(10);
  const current=draws(),pause=find('pause');
  view.update(false);tick(600);assert.equal(callbacks.size,0);assert.equal(draws(),current);
  assert.equal(find('pause'),undefined);pause.onclick({});
  view.update(true);tick(2);assert.ok(find('resume'));
  press('resume');screen.onkeydown({key:'ArrowRight',preventDefault(){}});
  tick(451);press('exit');tick(2);
  assert.equal(location(),'みんなの街');
  const state=saved();assert.ok(state.best>0);assert.equal(state.best,state.daily.drive);
  assert.ok(state.coins>=state.best);assert.deepEqual(switches,[]);
  view.destroy()
});

test('Cast and land a fish, persist its length, enter the book and return to the plaza',()=>{
  const {view,press,tick,tap,location,saved,find,steady}=setup();
  steady();press('pier');tick(22);assert.equal(location(),'川辺の釣り場');
  press('cast');tick(32);press('strike');
  for(let i=0;i<250&&!find('again');i++){assert.ok(find('reel'));tap(190,130);tick()}
  assert.ok(find('again'));assert.equal(saved().daily.fish,1);
  assert.equal(saved().fish.filter(Boolean).length,1);
  press('exit');tick(3);assert.equal(location(),'みんなの街');
  press('book');press('fish');assert.ok(view.town);press('close');view.destroy()
});

test('A catch, a fusion and a return walk keep just one partner and update the book',()=>{
  const {view,press,tick,tap,location,saved,steady,find}=setup();
  press('expand');tick(2);tap(43,65);tick(20);assert.equal(location(),'草むら');
  steady();tap(180,115);tick(12);assert.equal(location(),'草むらの対決');
  press('orb');tick(16);press('exit');tick(2);
  assert.equal(location(),'草むら');assert.ok(saved().buddy.rare);
  assert.equal(saved().book.filter(Boolean).length,1);
  press('grass');tick(12);press('orb');tick(16);press('fuse');
  assert.ok(find('combine'));press('back');press('fuse');press('combine');tick(16);
  press('exit');tick(3);assert.ok(saved().buddy.id>=6);assert.ok(saved().buddy.rare);
  assert.equal(saved().book.filter(Boolean).length,2);assert.equal(saved().daily.wins,2);
  tap(32,192);tick(5);assert.equal(location(),'みんなの街');
  press('book');press('close');view.destroy()
});

test('Blocked and destroyed screens ignore actions. Mess and care persist with upgrades and radio settings',()=>{
  const people=Array.from({length:6},()=>({food:52,water:75,toilet:15}));
  people[4].toilet=99.99;people[0].water=0;
  const {view,press,tick,saved,find,host,callbacks,switches}=setup({people,coins:100},0);
  tick(6);press('sweep');assert.equal(saved().mess,0);
  press('care');press('cast0');press('water');tick(30);
  assert.equal(saved().daily.care,1);assert.equal(saved().selected,0);assert.ok(saved().people[0].water>98);
  press('daily');press('shop');press('lures');press('charm');press('close');
  assert.equal(saved().lures,1);assert.equal(saved().charm,1);assert.equal(saved().coins,43);
  press('radio');press('sound');tick(15);assert.equal(saved().voice,true);press('close');
  const old=find('hall');view.update(false);old.onclick({});tick(20);
  assert.equal(callbacks.size,0);view.update(true);tick(12);
  view.destroy();old.onclick({});view.select(false);
  assert.equal(host.children.length,0);assert.equal(callbacks.size,0);assert.deepEqual(switches,[])
});

test('Account owns movement and purchases even when caring for a different resident',()=>{
  const {view,press,tick,tap,saved}=setup({selected:0,coins:400},5);
  press('mode');tick(2);press('care');press('cast0');press('close');
  assert.equal(saved().selected,5);assert.equal(saved().auto,false);
  press('daily');press('salon');press('salon-tab-2');press('salon-pick-1');press('salon-apply');
  assert.equal(saved().style[2],1);assert.ok(saved().coins<400);
  const before=saved().coins;
  press('room');tick(34);tap(190,90);press('upgrade');press('buy');press('garageList');press('ride1');press('buy');
  assert.equal(saved().coins,before-120);assert.equal(saved().house.vehicle,1);assert.equal(saved().house.room,2);
  assert.equal(saved().selected,5);press('close');view.destroy()
});

test('Private notes can be written, pinned, opened from the plaza and unpinned without network',()=>{
  const {view,panel,press,find,tick,saved}=setup();
  press('board');press('write');
  const area=[...panel.descendants(true)].find(n=>n.tag==='textarea');
  area.value='釣り場で待ち合わせ';area.oninput();press('saveNote');press('pin0');
  press('close');tick(4);assert.equal(find('pin').textContent,area.value);
  press('pin');press('pin0');press('close');tick(4);assert.equal(find('pin'),undefined);
  assert.deepEqual(saved().house.notes,[area.value]);view.destroy()
});

test('All three casino tables can be played and exited, returning to the same room',()=>{
  const {view,press,find,tap,tick,location,switches}=setup();
  press('casino');tick(35);
  for(const x of [69,192,315]){
    tap(x,109);tick(25);press('cpu');tick(5);
    assert.equal(location(),'カジノ');assert.ok(find('return'));assert.ok(find('guide'));
    assert.equal(find('quit'),undefined);assert.equal(find('help'),undefined);
    assert.equal(!!find('zoomHand'),x!==69);
    if(x===315&& !find('zoomHand').disabled){
      press('zoomHand');assert.equal(find('zoomHand').textContent,'卓に戻る');
      press('zoomHand');assert.equal(find('zoomHand').textContent,'手札を拡大')
    }
    press('return');tick(3);press('yes');tick(4);assert.ok(find('home'));
  }
  press('home');tick(5);assert.equal(location(),'みんなの街');assert.deepEqual(switches,[]);view.destroy()
});

function crew(){
  return Array.from({length:6},()=>({food:90,water:90,toilet:10}))
}

test('WC quest escorts the most urgent available resident in one tap, exactly once, without switching accounts',()=>{
  const people=crew();
  people[1].toilet=80;people[4].toilet=97;people[5].toilet=89;
  const {view,press,find,tick,saved,link}=setup({people},5);
  assert.match(find('wcQuest').textContent,/ジンキチ.*トイレに行こう/);
  assert.equal(find('care').dataset.need,'toilet');
  // An online guest takes control between the prompt being drawn and the tap.
  link.peers[4]={};press('wcQuest');tick(4);
  const quest=find('wcQuest');
  assert.match(quest.attrs['aria-label'],/ポンコツ/);
  press('wcQuest');quest.onclick({});
  assert.equal(find('wcQuest'),undefined);assert.equal(find('toilet'),undefined);
  tick(45);
  const first=saved();
  assert.equal(first.daily.care,1);assert.equal(first.selected,5);
  assert.equal(first.people[5].toilet,0);
  assert.ok(first.people[4].toilet>=97&&first.people[1].toilet>=80);
  assert.match(find('wcQuest').textContent,/シュン/);
  press('wcQuest');tick(40);
  const second=saved();
  assert.equal(second.daily.care,2);assert.equal(second.selected,5);
  assert.equal(second.people[1].toilet,0);assert.ok(second.people[4].toilet>=97);
  assert.equal(find('wcQuest'),undefined);view.destroy()
});

test('Care switches targets without redirecting old taps. Food and water heal only the owner’s street stats',()=>{
  const people=crew();people[0].food=12;people[0].water=16;
  const {view,press,find,tick,saved}=setup({people,street:{hp:34,mp:68,seed:6}},5);
  press('care');assert.equal(find('cast0').attrs['aria-pressed'],'true');
  const oldFood=find('food');press('cast5');oldFood.onclick({});
  assert.equal(find('cast5').attrs['aria-pressed'],'true');
  assert.equal(find('food').dataset.need,'food');assert.equal(find('water').dataset.need,'water');
  press('cast0');press('food');tick(40);
  assert.equal(saved().street.hp,34);assert.ok(saved().people[0].food>99);
  press('care');press('cast0');press('water');tick(45);
  assert.equal(saved().street.mp,68);assert.ok(saved().people[0].water>99);
  press('care');press('cast5');press('food');tick(55);
  assert.equal(saved().street.hp,74);assert.equal(saved().street.mp,68);
  press('care');press('cast5');press('water');tick(40);
  const end=saved();assert.equal(end.street.hp,74);assert.equal(end.street.mp,100);
  assert.equal(end.selected,5);assert.equal(end.daily.care,2);
  press('daily');assert.match(find('people').textContent,/HP 74.*MP 100/);view.destroy()
});

test('The street menu returns to the plaza and spends the same MP pool as grass combat',()=>{
  const {view,press,find,tick,saved,location}=setup({people:crew(),street:{seed:3,age:18,mp:30}});
  press('hall');tick(22);assert.equal(location(),'遊技場');
  press('daily');press('people');tick(5);
  assert.equal(location(),'みんなの街');assert.match(find('local0').textContent,/けんか屋/);
  press('local0');press('lightning');tick(2);
  assert.equal(saved().street.mp,15);assert.equal(saved().coins,6);
  press('daily');press('people');assert.ok(find('local0').disabled);press('close');
  press('grass');tick(20);press('grass');tick(15);
  assert.equal(location(),'草むらの対決');assert.match(find('magic').textContent,/15MP/);
  press('magic');tick(5);assert.equal(saved().street.mp,0);
  assert.equal(find('magic'),undefined);view.destroy()
});

test('Checkpoint respects every bond, blocks travel across a reload and releases only after all three tasks',()=>{
  const members=[-1,0,14,-21,64,100].map(bond=>({bond}));
  const f=setup({people:crew(),street:{seed:2,age:18},shadow:{members}},5);
  f.press('daily');f.press('people');assert.match(f.find('local0').textContent,/おまわりさん/);
  f.press('local0');f.tick(3);assert.equal(f.saved().street.jail,1);
  assert.match(f.panel.textContent,/アナル.*-21/);
  assert.equal(f.find('close'),undefined);assert.equal(f.find('hall'),undefined);
  f.press('jail2');f.view.update(false);f.tick(50);
  assert.equal(f.callbacks.size,0);assert.equal(f.saved().street.jail,2);
  f.view.destroy();
  const g=setup(f.saved(),5);
  assert.equal(g.find('daily'),undefined);assert.equal(g.find('close'),undefined);
  g.view.select(false);g.tap(43,65);g.tick(15);
  assert.equal(g.location(),'みんなの街');assert.deepEqual(g.switches,[]);
  assert.match(g.panel.textContent,/帰還クエスト 2/);
  g.press('jail2');assert.match(g.panel.textContent,/もう一度/);
  g.press('jail1');assert.equal(g.saved().street.jail,3);g.press('jail0');g.tick(4);
  assert.equal(g.saved().street.jail,0);
  assert.deepEqual(g.saved().shadow.members.map(m=>m.bond),[0,0,14,0,64,100]);
  g.press('hall');g.tick(30);assert.equal(g.location(),'遊技場');g.view.destroy()
});

test('A checkpoint on the gate-arrival frame never replays a trip after release',()=>{
  const f=setup({street:{seed:2,age:23.95},shadow:{members:[{bond:100},{bond:-3}]}},0);
  // The first 100ms step reaches the grass gate as the checkpoint becomes active.
  f.press('grass');f.tick(3);
  if(f.find('jail2')){
    f.press('jail2');f.press('jail1');f.press('jail0');f.tick(4);
    assert.equal(f.location(),'みんなの街')
  }else assert.equal(f.location(),'草むら');
  f.view.destroy()
});

test('Tap the overhead name to open the matching care panel, and a passer-by to speak instead',()=>{
 const v=setup({people:crew(),street:{seed:6}},5);
 v.press('expand');v.tick(2);v.tap(154,125);
 assert.equal(v.find('cast2').attrs['aria-pressed'],'true');v.press('close');v.tick(1);
 v.tap(62,189);assert.ok(v.find('chat'));assert.match(v.panel.textContent,/路地裏の猫/);
 v.press('close');v.view.destroy()
});

function gesture(v,x,y,id=1){
  const b=v.screen.getBoundingClientRect();
  return {pointerId:id,button:0,isPrimary:true,clientX:b.left+x*b.width/384,clientY:b.top+y*b.height/216}
}
const key=key=>({key,preventDefault(){}});

test('Enlarging, opening a menu and returning keeps one live canvas and the same player',()=>{
  const v=setup({people:crew(),street:{hp:86,mp:50}},5);
  const {view,panel,press,find,screen,host,tick}=v;
  assert.match(find('self').textContent,/ポンコツHP86MP50/);
  assert.equal(panel.querySelector('.tc-hp').children[1].children[0].style['--fill'],'86%');
  press('expand');tick(2);assert.ok(host.classList.contains('tc-wide'));
  assert.equal(find('expand').attrs['aria-pressed'],'true');
  assert.ok(panel.open);assert.equal(panel.attrs.popover,'manual');
  press('daily');const pop=panel.querySelector('.tc-pop');
  assert.equal(find('expand'),undefined);
  assert.equal(pop.attrs['aria-label'],'街メニュー');
  assert.equal([...pop.descendants()].filter(i=>i.className==='tc-group').length,5);
  pop.scrollTop=87;press('shop');assert.equal(pop.attrs['aria-label'],'夜店');
  panel.onkeydown(key('Escape'));assert.equal(pop.attrs['aria-label'],'街メニュー');
  assert.equal(pop.scrollTop,87);assert.equal(v.doc.activeElement,find('shop'));
  press('close');panel.onkeydown(key('Escape'));
  assert.equal(host.classList.contains('tc-wide'),false);assert.ok(!panel.open);
  assert.equal(panel.querySelector('.tc-screen').children[0],screen);
  assert.equal(v.callbacks.size,1);
  press('expand');view.update(false);assert.ok(!host.classList.contains('tc-wide'));assert.equal(v.callbacks.size,0);
  view.update(true);tick();assert.equal(v.callbacks.size,1);
  panel.showPopover=undefined;press('expand');assert.ok(host.classList.contains('tc-wide'));
  view.destroy();assert.ok(!host.classList.contains('tc-wide'))
});

test('Only a released sign tap changes areas. Scroll, canceled pointer, duplicate click, multitouch and sky cannot travel',()=>{
  const v=setup({people:crew(),street:{seed:6}},5);
  const {screen,press,find,location,tick}=v;
  let position;
  v.link.tick=s=>{position=[s.people[s.selected].x,s.people[s.selected].y,s.auto]};
  const gate=gesture(v,43,65),finger=gesture(v,43,105);
  screen.onpointerdown(gate);screen.onpointerup(gate);tick(30);
  assert.equal(location(),'みんなの街','no invisible destination in scenery');
  assert.deepEqual(position,[43,161,false],'tap on a blank area walks to its nearest pavement');
  press('expand');tick(3);
  screen.onpointerdown(gate);assert.equal(find('grass').attrs['data-moving'],undefined);
  screen.onpointermove(finger);screen.onpointerup(finger);screen.onclick({...finger,detail:1});
  tick(30);assert.equal(location(),'みんなの街');
  screen.onpointerdown(gate);screen.onpointercancel(gate);screen.onpointerup(gate);screen.onclick({...gate,detail:1});
  screen.onpointerdown(gate);screen.onpointerdown({...finger,pointerId:2,isPrimary:false});screen.onpointerup(gate);
  tick(30);assert.equal(location(),'みんなの街');
  const sky=gesture(v,80,6);screen.onpointerdown(sky);screen.onpointerup(sky);tick(30);
  assert.equal(location(),'みんなの街');assert.ok(find('home'));
  assert.deepEqual(position,[80,161,false]);assert.ok(!find('close'));
  screen.onpointerdown(gate);press('daily');press('close');screen.onpointerup(gate);tick(30);
  assert.equal(location(),'みんなの街');
  screen.onpointerdown(gate);screen.onpointerup(gate);screen.onclick({...gate,detail:1});
  // A tap on the scenery can now move the driver next to the entrance.
  // Check the selected route before the next frame, even on a short walk.
  assert.equal(find('grass').attrs['data-moving'],'');
  tick(28);assert.equal(location(),'草むら');assert.equal(find('grass').textContent,'探す');
  v.view.destroy()
});

test('Dragging on a clear walkway switches to manual, and a canceled swipe over a name never walks',()=>{
  const v=setup({people:crew(),street:{seed:6},auto:true},5);
  v.press('expand');v.tick(2); // Other residents' name tags appear in the expanded view.
  const a=gesture(v,154,125),b=gesture(v,215,191);
  v.screen.onpointerdown(a);v.screen.onpointermove(b);v.screen.onpointerup(b);
  assert.equal(v.find('mode').textContent,'自動');
  const ground=gesture(v,132,210),goal=gesture(v,250,204);
  v.screen.onpointerdown(ground);v.screen.onpointermove(goal);v.screen.onpointerup(goal);v.tick(10);
  assert.equal(v.find('mode').textContent,'手動');
  v.press('mode');assert.equal(v.find('mode').textContent,'自動');v.view.destroy()
});

test('Wild retreat asks first, accepts cancellation and returns to the grass without a match dialog',()=>{
  const {view,press,screen,tick,find,location,doc}=setup({people:crew()});
  press('grass');tick(23);press('prompt');tick(12);
  assert.equal(location(),'草むらの対決');
  assert.ok(find('guide'));assert.ok(!find('salon'));
  const old=find('hit');old.focus();press('hit');assert.equal(doc.activeElement,screen);
  tick(18);press('leave');assert.ok(find('no'));press('no');
  assert.ok(find('hit'));old.onclick({});assert.ok(find('hit'));
  press('leave');press('yes');tick(4);
  assert.equal(location(),'草むら');assert.ok(find('home'));assert.equal(find('return'),undefined);
  assert.ok(!find('quit'));view.destroy()
});

test('Fishing hint, early strike lockout, guide pause and mid-cast exit confirmation',()=>{
  const {view,press,screen,tick,find,location,steady}=setup();
  steady();press('pier');tick(25);screen.onkeydown(key('Enter'));tick(9);
  assert.ok(find('strike').disabled);
  press('guide');tick(100);assert.ok(find('continue'));assert.ok(!find('exit'));
  press('continue');tick(1);assert.ok(find('strike').disabled);
  press('exit');press('no');tick(22);assert.equal(find('strike').disabled,false);
  assert.equal(find('strike').dataset.hint,'true');
  press('strike');press('return');press('yes');tick(3);
  assert.equal(location(),'みんなの街');assert.equal(find('reel'),undefined);view.destroy()
});

test('Drive exit and cancellation do not restart the run or award unearned coins',()=>{
  const {view,press,tick,find,location,screen,saved}=setup({coins:105});
  press('garage');tick(20);press('prompt');tick(10);screen.onkeydown(key('Enter'));tick(5);
  press('guide');tick(480);press('continue');assert.ok(find('pause'));
  press('pause');press('exit');press('no');assert.ok(find('resume'));
  press('resume');press('return');press('yes');tick(4);
  assert.equal(location(),'みんなの街');assert.equal(saved().coins,105);view.destroy()
});

test('Casino keyboard entry chooses a table, shows its actual rules and leaves in the same room',()=>{
  const {view,press,tick,find,screen,location,panel}=setup();
  press('casino');tick(32);screen.onkeydown(key('Enter'));assert.equal(find('table2').textContent,'大富豪');
  press('table2');tick(23);press('cpu');tick(2);press('guide');assert.match(panel.textContent,/８切り/);
  press('continue');press('return');press('yes');tick(3);
  assert.equal(location(),'カジノ');assert.ok(find('home'));view.destroy()
});

test('All three back paths respect unsaved memo edits, and failed local saving blocks a reload',()=>{
  const {view,press,tick,find,panel,w,link}=setup();
  let count=0,reloads=0;
  w.location={reload(){reloads++}};w.confirm=()=>{count++;return false};
  press('daily');press('board');press('write');
  const field=panel.querySelector('textarea');field.value='テスト';field.oninput();
  for(const id of ['close','cancel','menuBack']){press(id);assert.equal(panel.querySelector('textarea'),field)}
  assert.equal(count,3);field.value='';field.oninput();press('menuBack');assert.equal(count,3);
  link.save=()=>false;press('sync');press('yes');assert.equal(reloads,0);assert.ok(find('retrySave'));
  press('close');tick(4);press('prompt');assert.ok(find('retrySave'));
  link.save=()=>true;press('retrySave');tick(3);assert.ok(find('self'));view.destroy()
});

test('Tapping the route prompt cancels a pending trip; another target replaces it without a detour',()=>{
  const {view,press,tick,find,location}=setup({people:crew(),street:{seed:6}},5);
  press('grass');assert.match(find('prompt').textContent,/草むらへ移動中.*取り消す/);
  press('prompt');tick(28);assert.equal(location(),'みんなの街');assert.ok(!find('close'));
  press('grass');press('garage');tick(20);assert.equal(location(),'ドライブ');
  assert.equal(find('garage').textContent,'走る');view.destroy()
});

test('A finger held on cancel until arrival cannot launch an activity on release',()=>{
  const v=setup({people:crew(),street:{seed:6}},5);
  v.press('grass');const b=v.find('prompt');b.onpointerdown();
  v.tick(30);assert.equal(v.location(),'草むら');
  b.onclick({detail:1});v.tick(20);assert.equal(v.location(),'草むら');
  v.press('prompt');v.tick(13);assert.equal(v.location(),'草むらの対決');
  v.view.destroy()
});

test('The single travel key opens eight locations, preserves the running world, and restores the short bar after combat',()=>{
 const {view,press,tick,find,panel,location}=setup({people:crew(),street:{seed:6}},5);
 const summary=panel.querySelector('.tc-summary');
 assert.equal(summary.textContent,'みんなの街');assert.equal(find('expand').textContent,'街で遊ぶ');assert.equal(summary.hidden,false);
 press('destinations');
 for(const id of ['home','grass','pier','garage','hall','casino','room','salon'])assert.ok(find('travel-'+id));
 assert.ok(find('ownStatus')&&find('announce'));assert.ok(!find('care'));
 press('travel-grass');tick(28);assert.equal(location(),'草むら');
 press('prompt');tick(15);assert.equal(location(),'草むらの対決');
 assert.equal(summary.hidden,true);assert.ok('data-double' in panel.attrs);
 press('hit');tick(1);assert.ok(!find('hit'));assert.ok('data-double' in panel.attrs);
 tick(18);assert.ok(find('hit'));
 press('leave');press('yes');tick(3);assert.ok(!('data-double' in panel.attrs));
 assert.equal(summary.hidden,false);assert.equal(location(),'草むら');
 press('destinations');press('journal');assert.ok(find('fish'));press('close');
 press('expand');press('expand');assert.ok(find('destinations'));view.destroy()
});

test('Garden opens without a modal and a physical tap plus compatibility click only harvests once',()=>{
  const v=setup({people:crew(),coins:10},5,false,true);
  const {screen,panel,saved,find,press,view,w}=v;
  assert.ok('data-garden' in panel.attrs);
  assert.match(screen.attrs['aria-label'],/タップ.*収穫/);
  assert.match(find('expand').textContent,/図鑑.*0.*24/);
  assert.equal(saved().garden.beds[2].id,5);
  const a=gesture(v,192,100);
  screen.onpointerdown(a);screen.onpointerup(a);screen.onclick({...a,detail:1});
  assert.equal(saved().coins,18);assert.equal(saved().garden.counts[5],1);
  assert.equal(saved().garden.beds[2].water,false);
  assert.match(find('expand').textContent,/図鑑.*1.*24/);
  press('expand');press('show-0-5');
  assert.match(panel.textContent,/855/);press('favorite');
  assert.equal(saved().garden.star,5);
  press('album-back');press('show-0-23');
  assert.match(panel.textContent,/あと23台/);assert.ok(!find('favorite'));
  const data=saved();
  data.garden.portrait='private';data.garden.beds[0].note='private';
  const safe=w.TNCityLink.safeSave(data);
  assert.ok(!JSON.stringify(safe).includes('private'));
  assert.deepEqual(JSON.parse(JSON.stringify(safe.garden)),saved().garden);
  view.destroy();
  const relaunch=setup(safe,5,false,true);
  relaunch.press('expand');relaunch.press('show-0-5');
  assert.equal(relaunch.find('favorite').attrs['aria-pressed'],'true');
  assert.match(relaunch.find('album0').textContent,/1 .*24/);
  relaunch.press('favorite');assert.equal(relaunch.saved().garden.star,-1);
  assert.equal(relaunch.saved().coins,18);relaunch.view.destroy();
});

test('Garden swipe works both ways. Scroll, canceled pointer and multitouch do not harvest',()=>{
  for(const reverse of [false,true]){
    const v=setup({people:crew()},5,false,true);
    const {screen,view,saved}=v;
    const a=gesture(v,reverse?340:44,103),b=gesture(v,reverse?44:340,103),c=gesture(v,reverse?340:44,183);
    screen.onpointerdown(a);screen.onpointermove(c);screen.onpointerup(c);
    screen.onpointerdown(a);screen.onpointermove(b);screen.onpointercancel(b);screen.onpointerup(b);
    screen.onpointerdown(a);screen.onpointerdown({...b,pointerId:2,isPrimary:false});screen.onpointerup(a);
    assert.equal(saved().coins,0);
    screen.onpointerdown(a);screen.onpointermove(b);
    assert.equal(saved().coins,0,'wait for finger release');
    // Swiping left may continue off the screen before the finger lifts.
    const end=reverse?gesture(v,-12,96):b;
    screen.onpointerup(end);screen.onclick({...end,detail:1});
    assert.equal(saved().coins,24);assert.equal(saved().xp,6);
    assert.equal(saved().garden.counts.filter(Boolean).length,3);
    assert.ok(saved().garden.beds.every(b=>!b.water));
    view.destroy()
  }
});

test('Garden road taps move the selected driver even with depleted stats, without taking a crop',()=>{
  const people=crew();people[5].food=people[5].water=0;
  const v=setup({people},5,false,true);
  const {w,view,screen,tick,saved}=v;
  const art=w.TNTownArt,positions=[];
  const sent=[];
  v.link.tick=(s,_,area)=>{
    const p=s.people[s.selected];sent.push([area,s.auto,p.x,p.walking])
  };
  w.TNTownArt={...art,driver(c,p,i,t,mine){
    if(mine&&i===5)positions.push(p.x);
    art.driver(c,p,i,t,mine)
  }};
  const point=gesture(v,69,179);
  screen.onpointerdown(point);screen.onpointerup(point);tick(16);
  assert.ok(positions[0]>100);assert.equal(positions.at(-1),69);
  assert.ok(sent.some(([area,auto,x,walk])=>area==='home'&&!auto&&x>69&&walk));
  assert.deepEqual(sent.at(-1),['home',false,69,false]);
  assert.equal(saved().people[5].x,69);assert.equal(saved().auto,false);
  screen.onkeydown(key('ArrowRight'));tick(4);assert.equal(positions.at(-1),124);
  assert.equal(saved().people[5].x,124);
  assert.equal(saved().coins,0);
  assert.ok(!v.find('close'));view.destroy()
});

test('The album can gather and water all, show previous catches and access both collecting activities',()=>{
  for(const [section,mode] of [[1,'wild'],[2,'pier']]){
    const v=setup({people:crew(),book:[2],fish:[41]},5,false,true);
    const {press,panel,find,tick,view,saved}=v;
    press('expand');press('pickAll');press('pickAll');
    assert.equal(saved().coins,24);
    assert.ok(saved().garden.beds.every(b=>b.water));
    assert.equal(find('pickAll').disabled,true);
    press('album1');press('show-1-0');assert.match(panel.textContent,/色違い/);
    press('album2');press('show-2-0');assert.match(panel.textContent,/41 cm/);
    press('album'+section);press('hunt');tick(3);
    assert.equal(panel.dataset.game,mode);assert.ok(!find('pickAll'));
    if(mode==='pier')press('expand'); // finish the activity while collapsed
    assert.ok(find('return'));press('return');press('yes');tick(4);
    assert.equal(panel.dataset.game,'');assert.equal(saved().garden.counts[5],1);
    if(mode==='wild')press('expand');
    assert.ok('data-garden' in panel.attrs);
    assert.equal(v.callbacks.size,1);view.destroy()
  }
});

test('Visit from the collection reaches the existing directory; coming back keeps the collection and a single animation clock',()=>{
  const v=setup({people:crew()},5,false,true);
  const {panel,press,tick,find,view}=v;
  press('expand');press('pickAll');press('visit');
  for(const area of ['home','grass','pier','hall','room','garage','casino','salon'])assert.ok(find('travel-'+area));
  press('travel-hall');tick(26);assert.equal(v.location(),'遊技場');
  assert.ok(!find('yes'),'entering the hall does not start the slot');
  press('expand');tick(4);
  assert.ok('data-garden' in panel.attrs);
  assert.match(find('expand').textContent,/図鑑.*3.*24/);
  assert.deepEqual(v.switches,[]);assert.equal(v.callbacks.size,1);
  view.destroy();assert.equal(v.callbacks.size,0)
});

test('Town stamps are collected on arrival only, survive reload and never start a slot by themselves',()=>{
  const v=setup({people:crew(),street:{seed:6}},5,false,true);
  const {press,tick,saved,view}=v;
  press('expand');press('album3');
  assert.equal(saved().garden.stamps.filter(Boolean).length,0);
  press('stamp-hall');
  assert.equal(saved().garden.stamps.filter(Boolean).length,1,'only the plaza until arrival');
  tick(33);
  assert.equal(v.location(),'遊技場');
  assert.equal(saved().garden.stamps.filter(Boolean).length,2);
  assert.deepEqual(v.switches,[]);
  press('expand');press('expand');press('album3');
  assert.ok('data-visited' in v.find('stamp-hall').attrs);
  press('stamp-salon');assert.ok(v.find('salon-reset'));press('close');
  press('expand');press('expand');press('album3');press('stamp-salon');
  assert.equal(saved().garden.stamps.filter(Boolean).length,3);
  const stored=v.w.TNCityLink.safeSave(saved());view.destroy();
  const next=setup(stored,5,false,true);
  next.press('expand');next.press('album3');
  assert.ok('data-visited' in next.find('stamp-home').attrs);
  assert.ok('data-visited' in next.find('stamp-hall').attrs);
  assert.ok('data-visited' in next.find('stamp-salon').attrs);
  assert.ok(!('data-visited' in next.find('stamp-grass').attrs));
  next.view.destroy();
});

test('A backgrounded page clears old watering feedback and shows the grown crops on the first frame back',()=>{
  const v=setup({people:crew()},5,false,true);
  v.w.driveAsset_=id=>'img/drive/'+id+'.webp';
  v.press('expand');v.press('pickAll');
  const prize=v.panel.querySelector('.tc-prize');
  assert.equal(prize.src,'img/drive/car-jpn-milights.webp');assert.equal(prize.hidden,false);
  v.press('pickAll');assert.equal(prize.hidden,true);
  assert.match(v.screen.attrs['aria-label'],/水やり完了/);
  const time=v.w.Date.now;
  v.w.Date.now=()=>time()+400000;
  v.tick(1);
  assert.match(v.screen.attrs['aria-label'],/光る車.*収穫/);
  assert.match(v.find('pickAll').textContent,/5台/);
  assert.equal(v.saved().coins,24);v.view.destroy()
});
