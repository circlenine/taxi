'use strict';
// Run the real city-first entry point AND cabinet controller. We simulate
// only the town's navigation contract and a verified, inert local game.
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
const scripts=['slot.js','race.js'].map(filename=>new vm.Script(source(filename),{filename}));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const noop=()=>{};
function events(){
 const listeners=new Map();
 return {
  addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn)},
  removeEventListener(name,fn){listeners.get(name)?.delete(fn)},
  fire(name,event={}){for(const fn of [...listeners.get(name)||[]])fn(event)},
  count(){return [...listeners.values()].reduce((n,set)=>n+set.size,0)}
 }
}
function node(tag='div'){
 const selectors=new Map(),attrs=new Map(),classes=new Set();
 const el={tag,style:{},dataset:{},children:[],hidden:false,isConnected:true,inert:false,
   get className(){return [...classes].join(' ')},
   set className(value){classes.clear();this.classList.add(...value.split(/\s+/).filter(Boolean))},
   classList:{
     contains:k=>classes.has(k),add:(...a)=>a.forEach(k=>classes.add(k)),remove:(...a)=>a.forEach(k=>classes.delete(k)),
     toggle(k,v=!classes.has(k)){if(v)classes.add(k);else classes.delete(k);return v}
   },
   setAttribute(k,v){attrs.set(k,v)},removeAttribute(k){attrs.delete(k)},
   append(...items){for(const child of items){
     this.children.push(child);
     if(typeof child==='object'){child.parent=this;child.isConnected=this.isConnected}
   }},
   replaceChildren(...items){for(const x of this.children)x.remove?.();this.children=[];this.append(...items)},
   remove(){
     this.isConnected=false;
     if(this.parent){this.parent.children=this.parent.children.filter(it=>it!==this);this.parent=null}
   },
   matches(){return classes.has('tn-guiding')||classes.has('tn-trip-open')},
   querySelector(selector){
     if(selector==='canvas')return null;
     if(!selectors.has(selector))selectors.set(selector,node());
     return selectors.get(selector)
   }
 };
 return el
}
function setup({missing,defer=false,uninstalled=false}={}){
 const host=node(),document={...events(),documentElement:node('html'),body:node('body'),createElement:node,
   querySelector:()=>null,hidden:false};
 Object.assign(document.documentElement.dataset,{slot:'illustrated',town:'main'});
 const starts=[],reads=[],writes=[],mounts=[],logs=[],cabinets=[],imports=[],waiting=[];
 let account='demo',blocked=false,intersect;
 document.querySelector=()=>blocked?{}:null;
 const delayed=()=>new Promise(resolve=>waiting.push(()=>resolve(new Blob(['illustrated fixture']))));
 const env={...events(),document,Blob,URL,navigator:{onLine:false},location:{href:'https://fixture.invalid/'},
  setTimeout:noop,setInterval:noop,clearTimeout:noop,clearInterval:noop,
  localStorage:{getItem:()=>null,setItem:(k,v)=>writes.push([k,v])},
  sessionStorage:{getItem:()=>null,removeItem:noop,setItem:noop},
  MutationObserver:class{observe(){} disconnect(){}},
  IntersectionObserver:class{constructor(fn){intersect=v=>fn([{isIntersecting:v}])} observe(){} disconnect(){}},
  TNDriveLog:{open(){
    const log={moving:false,subscribe(fn){this.update=fn;return ()=>{this.update=null}},disconnect(){this.dead=true}};
    logs.push(log);return log
  }},
  TNPrologue:{mount(){assert.fail('a second player must never start')}},
  TNSlotData:{illustrated:true,compact:true,
   storage(key,mode){reads.push([key,mode]);assert.equal(mode,'read');
    if(uninstalled)return null;
    return defer?delayed():new Blob(['illustrated fixture'])
   },
   verify:async blob=>assert.ok(blob instanceof Blob),
   localCast(){assert.fail('unrelated portraits')},
   start(frame,blob,key,receive){
    const record={key,frame,receive,sent:[],closed:0};starts.push(record);
    return {send(m){record.sent.push({...m})},close(){record.closed++}}
   }
  },
  TNTown:{mount(parent,key,change){
    assert.equal(parent,host);
    const view={key,town:true,enabled:false,dead:false,
      update(value){this.enabled=value},
      select(on){if(this.dead||!this.enabled||on===this.town)return;
       this.town=on;parent.classList.toggle('town-visible',on);change(on)
      },
      confirm(yes){if(yes)this.select(false)},
      destroy(){this.dead=true;parent.classList.remove('tn-neighborhood','town-visible')}
    };
    parent.classList.add('tn-neighborhood','town-visible');mounts.push(view);return view
  }}
 };
 for(const name of ['TNRegulars','TNPonAccess','TNSlotAudio','TNTownArt','TNCommunity','TNTownRadio',
   'TNTownMap','TNAreas','TNDriveArcade','TNWild','TNFishing','TNCityLink','TNHouse','TNSalon',
   'TNShadow','TNIncome','TNInteriors','TNCasino','TNMatch','TNLocals','TNStreet','TNScenery','TNMinis','TNGarden','TNAlbum'])env[name]={};
 if(missing)delete env[missing];
 env.window=env;vm.createContext(env);scripts.forEach(script=>script.runInContext(env));
 const attach=env.TNCarSlot.attach;
 env.TNCarSlot.attach=(shell,options,...rest)=>{
  const slot=attach(shell,options,...rest);
  cabinets.push({shell,key:options.key});
  const importFile=slot.importIllustrated;
  slot.importIllustrated=file=>{imports.push(file);return importFile(file)};
  return slot
 };
 const open=(key='demo')=>{
   account=key;
   return env.TNFreeDrive.mount(host,{requireCast:true,slot:{key,current:()=>key===account}})
 };
 const api=open();
 const gate=()=>host.children.find(n=>n.className==='tn-cast-select');
 const shell=()=>host.children.find(n=>n.classList?.contains('tnrx'));
 const lock=()=>host.children.find(n=>n.className==='np-locked');
 return {env,api,document,gate,shell,lock,open,host,reads,writes,imports,starts,mounts,logs,cabinets,
  view:()=>mounts.at(-1),resolve:()=>waiting.shift()(),intersect:v=>intersect(v),
  draw:(s=starts.at(-1))=>s.receive({kind:'draw',room:0,classic:true,readyFaces:6,fits:true}),
  moving(on){const log=logs.at(-1);log.moving=on;log.update('movement')},
  block(value){blocked=value;api.update()},
  hidden(value){document.hidden=value;document.fire('visibilitychange')}
 }
}

test('city-first page, cancellation, visibility, motion and refresh cannot boot a concealed player',async()=>{
 const h=setup(),v=h.view();
 assert.ok(v.town&&v.enabled);assert.equal(v.key,'demo');
 assert.ok(h.gate().hidden&&h.shell().inert);
 v.confirm(false);h.api.update();h.logs[0].update('external');
 h.api.setPaused(true);assert.equal(v.enabled,false);v.confirm(true);h.api.setPaused(false);
 h.intersect(false);assert.equal(v.enabled,false);h.intersect(true);
 h.hidden(true);assert.equal(v.enabled,false);h.hidden(false);
 h.env.fire('pagehide');h.env.fire('pageshow',{persisted:true});
 h.block(true);assert.equal(v.enabled,false);h.block(false);
 h.moving(true);assert.ok(!v.enabled&&!h.lock().hidden);v.confirm(true);h.moving(false);
 assert.ok(v.enabled&&v.town&&h.lock().hidden&&h.gate().hidden);
 await settle();
 for(const list of [h.reads,h.starts,h.cabinets,h.imports,h.writes])assert.deepEqual(list,[]);
 h.api.destroy();assert.equal(h.env.count()+h.document.count(),0)
});
test('only confirmation attaches the illustrated edition. Both return paths reuse its paused cabinet',async()=>{
 const h=setup(),v=h.view();
 v.confirm(true);v.confirm(true);await settle();
 assert.equal(h.starts.length,1);assert.equal(h.cabinets.length,1);
 assert.deepEqual(h.reads,[['demo/game','read']]);
 const first=h.starts[0];
 assert.equal(first.frame.inert,true);assert.equal(h.gate().hidden,false);
 h.draw();assert.equal(first.frame.inert,false);
 assert.ok(h.gate().hidden&&!h.shell().inert&&h.shell().classList.contains('tn-slot-active'));
 for(const leave of [()=>first.receive({kind:'cabinet',action:'town'}),()=>v.select(true)]){
   leave();assert.ok(h.shell().inert&&v.town&&h.gate().hidden);
   assert.deepEqual(first.sent.at(-1),{kind:'town',active:true});
   h.env.fire('pageshow',{persisted:true});h.api.update();await settle();
   assert.ok(v.town&&h.shell().inert);assert.equal(first.closed,0);
   v.confirm(false);assert.equal(first.sent.at(-1).active,true);
   v.confirm(true);await settle();assert.deepEqual(first.sent.at(-1),{kind:'town',active:false});
   assert.equal(h.reads.length,1);assert.equal(h.starts.length,1);assert.equal(h.cabinets.length,1);
   assert.equal(first.frame.isConnected,true);assert.equal(h.shell().inert,false)
 }
 h.api.destroy();h.api.destroy();
 assert.equal(first.closed,1);assert.equal(first.frame.isConnected,false);
 assert.equal(h.env.count()+h.document.count(),0);assert.equal(h.host.children.length,0)
});
test('slow read cancelled by return or account replacement cannot launch a stale cabinet',async()=>{
 const h=setup({defer:true});
 h.view().confirm(true);await settle();assert.equal(h.reads.length,1);
 h.view().select(true);h.resolve();await settle();assert.equal(h.starts.length,0);
 h.view().confirm(true);await settle();assert.equal(h.reads.length,2);
 const old=h.view(),newApi=h.open('second');
 assert.ok(old.dead&&h.logs[0].dead&&h.view().town&&h.gate().hidden);
 h.resolve();old.confirm(true);await settle();assert.equal(h.starts.length,0);
 h.view().confirm(true);await settle();h.resolve();await settle();
 assert.equal(h.starts.length,1);assert.equal(h.starts[0].key,'second');
 assert.deepEqual(h.reads.at(-1),['second/game','read']);
 h.draw();newApi.destroy();assert.equal(h.env.count()+h.document.count(),0)
});
test('offscreen or movement tears down the game. Town still prevents automatic resumption',async()=>{
 const h=setup();h.view().confirm(true);await settle();h.draw();
 h.view().select(true);h.hidden(true);h.hidden(false);await settle();
 assert.equal(h.starts[0].closed,1);assert.equal(h.starts.length,1);
 assert.ok(h.view().town&&h.gate().hidden&&h.shell().inert);
 h.view().confirm(true);await settle();assert.equal(h.starts.length,2);
 assert.equal(h.reads.length,1);h.draw();
 h.view().select(true);h.moving(true);h.moving(false);await settle();
 assert.equal(h.starts.length,2);assert.ok(h.shell().inert&&h.view().town);
 h.api.destroy()
});
test('unavailable town cannot fall through to slot, and a missing slot cannot trap the town',async()=>{
 const modules=['TNHouse','TNCityLink','TNTown','TNMatch','TNLocals','TNStreet'];
 for(const missing of modules){
   const h=setup({missing});h.env.fire('pageshow');await settle();
   assert.equal(h.mounts.length,0);assert.equal(h.cabinets.length,0);
   assert.ok(h.gate().hidden);
   const issue=h.host.children.find(n=>n.className==='tn-cast-select'&&!n.hidden);
   assert.ok(issue?.children.some(item=>item.textContent==='街を再読み込み'));
   // 'hidden' mutations also schedule paint. Each transition must settle.
   let hidden=issue.hidden,writes=0;
   Object.defineProperty(issue,'hidden',{get(){return hidden},set(v){writes++;hidden=v}});
   h.block(true);h.api.update();h.api.update();assert.ok(hidden);assert.equal(writes,1);
   h.block(false);h.api.update();assert.ok(!hidden);assert.equal(writes,2);
   h.api.destroy()
 }
 const h=setup({missing:'TNRegulars'});
 assert.ok(h.view().town&&h.gate().hidden);h.view().confirm(true);await settle();
 assert.equal(h.gate().hidden,false);assert.equal(h.cabinets.length,0);
 h.view().select(true);assert.equal(h.gate().hidden,true);h.api.destroy()
});
test('same member reopening the dashboard always starts in town. No duplicate listeners after a remount',async()=>{
 const h=setup(),base=h.env.count()+h.document.count(),view=h.view();
 view.confirm(true);await settle();h.draw();
 const first=h.starts[0],next=h.open();await settle();
 assert.ok(view.dead&&h.view().town&&h.gate().hidden);
 assert.equal(first.closed,1);assert.equal(h.starts.length,1);assert.equal(h.env.count()+h.document.count(),base);
 first.receive({kind:'cabinet',action:'town'});h.view().confirm(true);await settle();
 assert.equal(h.starts.length,2);assert.equal(h.starts[1].key,'demo');
 next.destroy();assert.equal(h.env.count()+h.document.count(),0)
});
test('an uninstalled game stays optional. Cancelling returns to town with no automatic file picker or retry',async()=>{
 const h=setup({uninstalled:true}),v=h.view();
 v.confirm(true);await settle();
 const gate=h.gate();
 assert.equal(gate.hidden,false);
 assert.match(gate.querySelector('span').textContent,/保存データ/);
 assert.equal(gate.querySelector('details').open||false,false);
 assert.equal(h.reads.length,1);assert.equal(h.starts.length,0);
 v.select(true);assert.ok(v.town&&gate.hidden);
 h.env.fire('online');h.env.fire('storage',{key:'demo/installed',newValue:'046'});
 h.api.setPaused(true);h.api.setPaused(false);await settle();
 assert.equal(h.reads.length,1);assert.deepEqual(h.imports,[]);assert.deepEqual(h.writes,[]);
 v.confirm(true);await settle();assert.equal(h.reads.length,2);
 assert.equal(h.cabinets.length,1);assert.equal(h.starts.length,0);h.api.destroy()
});
test('the illustrated city shell is actually selected on the public entry point',()=>{
 const html=source('index.html'),tag=html.match(/<html\b[^>]*>/i)[0];
 assert.match(tag,/data-slot="illustrated"/);assert.match(tag,/data-town="main"/);
 const src=file=>html.indexOf('"'+file+'?');
 for(const file of ['slot.js','town.js','town-play.js'])assert.ok(src(file)>0&&src(file)<src('race.js'),file);
 for(const file of ['slot.css','prologue.css','cabinet52.css'])assert.ok(src(file)>0&&src(file)<src('town.css'),file);
 assert.match(source('town.css'),/\.town-visible\s*>\s*\.tnrx\s*\{[^}]*pointer-events:\s*none/);
});

test('Reconnecting fetches only the missing pinned city component and never reloads the app or opens a slot',async()=>{
 for(const unmount of [true,false]){
  const h=setup({missing:'TNCityLink'}),requests=[];
  h.document.scripts=['town-art.js?v=000000000000','https://invalid.example/town-link.js?v=123456789abc','town-link.js?v=123456789abc']
    .map(src=>({getAttribute:()=>src}));
  h.document.head={append(el){requests.push(el)}};
  h.env.fire('online');h.env.fire('online');
  assert.deepEqual(requests.map(el=>el.src),['town-link.js?v=123456789abc']);
  if(unmount)h.api.destroy();
  h.env.TNCityLink={};requests[0].onload();await settle();
  h.env.fire('online');assert.equal(requests.length,1);
  assert.equal(h.mounts.length,unmount?0:1);assert.equal(h.cabinets.length,0);
  if(!unmount){assert.ok(h.view().enabled);h.api.destroy()}
 }
});
