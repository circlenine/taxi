'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

const source=name=>readFileSync(join(__dirname,'../web',name),'utf8');
const noop=()=>{};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function film(){
  const plates={'counter-a':{}},register72={};
  for(const id of 'dskajp'){
    plates['stride-'+id]={};
    plates['identity72-'+id]={};
    plates['attack72-'+id]={};
    register72[id]={portrait:Array(2),action:Array(8)}
  }
  return {cast:{movie66:{register72,plates}},copy:new Blob(['checked'])}
}
// Exercise the real picker, cache and player handoff. No network, accounts,
// private art or data are needed: the media verifier returns inert fixtures.
function mount({cached=null,game=null,imported=null,quota=false}={}){
  const nodes=[],events=[],starts=[],saved=[],episodes=[];
  function element(){
    const parts=new Map(),classes=new Set();
    const el={isConnected:true,children:[],dataset:{},className:'',
      append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
      setAttribute:noop,removeAttribute:noop,matches:()=>false,remove(){this.isConnected=false},
      classList:{add:(...c)=>c.forEach(x=>classes.add(x)),remove:(...c)=>c.forEach(x=>classes.delete(x)),
        contains:c=>classes.has(c),toggle(c,v){if(v)classes.add(c);else classes.delete(c)}},
      querySelector(selector){
        if(!parts.has(selector))parts.set(selector,element());
        return parts.get(selector)
      }};
    nodes.push(el);return el
  }
  const host=element(),dom={addEventListener:noop,removeEventListener:noop};
  const env={...dom,Blob,URL,location:{href:'https://fixture.invalid/'},navigator:{onLine:false},
    document:{...dom,body:element(),documentElement:element(),createElement:element,querySelector:()=>null},
    localStorage:{getItem:key=>key.endsWith('/cast-choice-71')?'public':null,
      setItem:key=>{if(key!=='demo/installed')events.push('wrote '+key)},removeItem:noop},
    MutationObserver:class{observe(){} disconnect(){}},
    setTimeout:noop,setInterval:noop,clearTimeout:noop,clearInterval:noop,
    TNCinema66:noop,
    TNSlotData:{
      localCast:async(key,copy)=>{
        if(!copy)return cached;
        if(quota)throw Error('quota');
        saved.push(copy)
      },
      storage:async()=>game,verify:async()=>{},
      sheets:async file=>file===game?null:imported,
      start(frame,blob,key,send,retry,cast,expect){
        starts.push({cast,expect});return {close:noop}
      }
    },
    TNPrologue:{mount(host,{waitForCast}){
      assert.equal(waitForCast,true);
      const root=element();episodes.push(root);
      return {root,message:noop,show:noop,destroy:noop,music:noop,
        allowPublic(){events.push('public')},useCast(cast){events.push(cast)}}
    }}
  };
  env.window=env;
  const context=vm.createContext(env);
  for(const file of ['slot.js','race.js'])vm.runInContext(source(file),context);
  const open=()=>env.TNFreeDrive.mount(host,{slot:{key:'demo',current:()=>true}});
  const first=open();
  const picker=()=>nodes.filter(n=>n.className==='tn-cast-select').at(-1);
  function upload(){
    const input=picker().querySelector('input');
    input.files=[new Blob(['verified by the stub'])];return input.onchange()
  }
  return {first,open,events,starts,saved,episodes,picker,upload,
    public:()=>picker().querySelector('button:last-child').onclick()}
}

test('an old public preference never skips the account lookup or paints a temporary face',async()=>{
  let finish;
  const h=mount({cached:new Promise(resolve=>{finish=resolve})});
  await settle();
  assert.deepEqual(h.events,[]);
  const current=film();finish(current);await settle();
  assert.deepEqual(h.events,[current.cast]);
  assert.equal(h.picker().hidden,true);
  h.first.destroy()
});

test('missing counter, stride or identity never enters the opening or the saved game',async()=>{
  const required=Object.keys(film().cast.movie66.plates);
  for(const key of required){
    const old=film();
    delete old.cast.movie66.plates[key];
    const h=mount({cached:old,game:new Blob(['game']),imported:old});
    await settle();
    assert.deepEqual(h.events,[],key);assert.deepEqual(h.starts,[],key);
    assert.equal(h.picker().hidden,false,key);
    assert.match(h.picker().querySelector('span').textContent,/最新版/);
    await h.upload();
    assert.deepEqual(h.saved,[],key);assert.deepEqual(h.events,[],key);
    h.public();await settle();
    assert.deepEqual(h.events,['public']);
    assert.deepEqual(h.starts,[{cast:null,expect:false}]);
    h.first.destroy()
  }
});

test('the public choice lasts one mount and cancels an in-flight private import',async()=>{
  let finish;
  const h=mount({imported:new Promise(resolve=>{finish=resolve})});
  await settle();
  const pending=h.upload();
  h.public();finish(film());await pending;
  assert.deepEqual(h.events,['public']);
  assert.deepEqual(h.saved,[]);
  assert.equal(h.picker().hidden,true);
  const second=h.open();await settle();
  assert.equal(h.picker().hidden,false);
  assert.equal(h.episodes.at(-1).inert,true);
  assert.deepEqual(h.events,['public']);
  second.destroy()
});

test('a complete import is shared by both screens, even if the tab cannot save it',async()=>{
  for(const quota of [true,false]){
    const current=film();
    const h=mount({game:new Blob(['game']),imported:current,quota});
    await settle();await h.upload();
    assert.equal(h.picker().hidden,true);
    assert.ok(h.events.includes(current.cast));
    assert.deepEqual(h.starts,[{cast:current.cast,expect:true}]);
    assert.deepEqual(h.saved,quota?[]:[current.copy]);
    h.first.destroy()
  }
});

test('colour edits on a film-only device persist per account and never write to the game wallet',async()=>{
  const memory=new Map(),window={addEventListener:noop,removeEventListener:noop};
  const localStorage={getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)};
  vm.runInNewContext(source('wardrobe66.js'),{window,localStorage,setTimeout,clearTimeout});
  const wear=window.TNWardrobe66({});
  wear.fromSave('first',noop);
  for(const [i,id] of [...'dskajp'].entries())wear.stageColor(id,'#ebab1'+i);
  assert.deepEqual([...memory.keys()],['first/stage-colors-73']);
  wear.fromSave('other',noop);
  for(const id of 'dskajp')assert.equal(wear.look(id),null);
  wear.fromSave('first',noop);await settle();
  for(const [i,id] of [...'dskajp'].entries())assert.equal(wear.look(id).colors.coat,'#ebab1'+i);
  wear.stageColor('k','');
  assert.equal(wear.look('k'),null);assert.equal(wear.look('p').colors.coat,'#ebab15');
  wear.destroy()
});

test('a transient decoder failure retries the same verified sheet and cannot substitute public art',async()=>{
  const timers=[],calls=new Map(),window={};
  const URL={createObjectURL:blob=>blob.key,revokeObjectURL:noop};
  vm.runInNewContext(source('cinema66.js'),{
    window,URL,performance,clearTimeout:noop,setTimeout:fn=>{timers.push(fn);return timers.length}
  });
  const movie=film().cast.movie66;
  for(const [key,plate] of Object.entries(movie.plates))plate.key=key;
  class Image{
    set src(key){
      this.key=key;calls.set(key,(calls.get(key)||0)+1);
      this.naturalWidth=key.startsWith('identity72-')?1280:1600;
      this.naturalHeight=this.naturalWidth===1280?360:key.startsWith('attack72-')?450:900;
      queueMicrotask(()=>this.onload())
    }
    get src(){return this.key}
    async decode(){if(this.key==='counter-a'&&calls.get(this.key)===1)throw Error('interrupted')}
  }
  const player=window.TNCinema66({Image},movie,null,null,null,true);
  await settle();assert.equal(player.pendingMotion,true);assert.equal(player.allowPublic(),false);
  assert.equal(timers.length,1);timers.shift()();await settle();
  assert.equal(player.registeredCast,true);assert.equal(calls.size,19);
  for(const [key,count] of calls)assert.equal(count,key==='counter-a'?2:1);
  player.destroy()
});
