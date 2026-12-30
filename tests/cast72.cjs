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
function mount({missing=false,production=false,cached=null,game=null,imported=null,quota=false,illustrated=false}={}){
  const nodes=[],events=[],starts=[],saved=[],episodes=[];
  function element(){
    const parts=new Map(),classes=new Set();
    const el={isConnected:true,children:[],dataset:{},className:'',style:{},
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
    TNCinema66:noop,TNControls:noop,TNWardrobe66:noop,TNReelArt:noop,TNFilm:missing?null:{mount:noop},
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
  if(illustrated){
    env.document.documentElement.dataset.slot='illustrated';
    env.TNRegulars=env.TNPonAccess=env.TNSlotAudio=noop;
    env.TNSlotData.illustrated=env.TNSlotData.compact=true;
    env.TNSlotData.storage=async(key,mode,file)=>{
      if(mode==='write')game=file;
      else if(mode==='read')return game
    };
    env.TNSlotData.verify=async file=>assert(file instanceof Blob);
    env.TNSlotData.localCast=()=>assert.fail('read unrelated portraits');
    env.TNSlotData.start=(frame,blob,key,send,retry,cast,expect)=>{
      starts.push({cast,expect,send});return {close:noop,send:noop}
    }
  }
  env.window=env;
  const context=vm.createContext(env);
  for(const file of ['slot.js','race.js'])vm.runInContext(source(file),context);
  const open=()=>env.TNFreeDrive.mount(host,{requireCast:missing||production,slot:{key:'demo',current:()=>true}});
  const first=open();
  const picker=()=>host.children.filter(n=>n.className==='tn-cast-select').at(-1);
  function upload(){
    const input=picker().querySelector('input');
    input.files=[new Blob(['verified by the stub'])];return input.onchange()
  }
  return {first,open,events,starts,saved,episodes,picker,upload,document:env.document,
    retry:()=>picker().querySelector('button:last-child').onclick()}
}

test('illustrated production boot goes straight to the original game without opening another storyline',async()=>{
  const h=mount({illustrated:true,production:true,game:new Blob(['040'])});
  await settle();
  assert.equal(h.episodes.length,0);
  assert.equal(h.starts.length,1);
  assert.equal(h.starts[0].cast,null);
  assert.equal(h.starts[0].expect,false);
  h.starts[0].send({kind:'draw',intro:true,room:0,classic:true});
  assert.equal(h.picker().hidden,true);
  h.starts[0].send({kind:'draw',intro:false,room:0,fits:true,readyFaces:6,billing:'1',classic:true});
  assert.equal(h.picker().hidden,true);
  h.first.destroy()
});

test('offline illustrated setup never requires a file selection',async()=>{
  const h=mount({illustrated:true,production:true});
  await settle();
  assert.equal(h.episodes.length,0);
  assert.equal(h.starts.length,0);
  assert.doesNotMatch(h.picker().querySelector('span').textContent,/\.dat|選んで|ファイル/);
  assert.match(h.picker().querySelector('span').textContent,/保存データ/);
  assert(!h.picker().querySelector('details').open);
  assert(!h.picker().hidden);
  h.first.destroy()
});

test('an iOS file change can arrive before the panel becomes visible again',async()=>{
  const h=mount({illustrated:true,production:true});
  await settle();
  const input=h.picker().querySelector('input');
  h.document.hidden=true;
  await h.upload();
  assert.equal(input.value,'');
  assert.equal(h.starts.length,0);
  h.document.hidden=false;h.first.setPaused(false);
  await settle();assert.equal(h.starts.length,1);
  assert.equal(h.starts[0].cast,null);
  h.first.destroy()
});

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
    assert.doesNotMatch(h.picker().innerHTML,/公開版|別の顔|専用版/);
    h.retry();await settle();
    assert.deepEqual(h.events,[]);
    assert.deepEqual(h.starts,[]);
    assert.equal(h.episodes.at(-1).inert,true);
    h.first.destroy()
  }
});

test('a retry cannot bypass the cast requirement or race with file verification',async()=>{
  let finish;
  const h=mount({imported:new Promise(resolve=>{finish=resolve})});
  await settle();
  const pending=h.upload();
  h.retry();const verified=film();finish(verified);await pending;
  assert.deepEqual(h.events,[verified.cast]);
  assert.deepEqual(h.saved,[verified.copy]);
  assert.equal(h.picker().hidden,true);
  const second=h.open();await settle();
  assert.equal(h.picker().hidden,false);
  assert.equal(h.episodes.at(-1).inert,true);
  assert.deepEqual(h.events,[verified.cast]);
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

test('legacy free colours cannot load or override PT-issued garments',async()=>{
  const reads=[],window={addEventListener:noop,removeEventListener:noop};
  const localStorage={getItem:key=>{reads.push(key);return '{"k":"#ff0000"}'}};
  vm.runInNewContext(source('wardrobe66.js'),{window,localStorage,setTimeout,clearTimeout});
  const wear=window.TNWardrobe66({});
  wear.fromSave('first',noop);
  assert.equal(wear.stageColor,undefined);
  assert.equal(wear.look('k'),null);
  assert(!reads.some(s=>s.includes('stage-colors')));
  const worn=Object.fromEntries([...'dskajp'].map((id,i)=>[id,i+1]));
  wear.outfits(worn);
  for(const id of 'dskajp')assert.equal(wear.look(id).textile,worn[id]);
  wear.outfits({...worn,k:'#ffa999',a:10,p:0});
  assert.equal(wear.look('k'),null);assert.equal(wear.look('p'),null);assert.equal(wear.look('a'),null);
  assert.equal(wear.look('s').textile,2);
  wear.fromSave('other',noop);await settle();
  for(const id of 'dskajp')assert.equal(wear.look(id),null);
  wear.destroy()
});

test('production stays closed if a player script is missing', async()=>{
  const h=mount({missing:true,cached:film()});await settle();
  assert.deepEqual(h.events,[]);assert.deepEqual(h.episodes,[]);
  assert.equal(h.picker().hidden,false);
  assert.equal(h.picker().querySelector('button:first-child').hidden,true);
  h.first.destroy()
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

test('an existing six-person film can add the new scenes without changing the actor or resetting a spin',async()=>{
  const old=film(),next=film();
  next.cast.movie66.plates.rescue75={};
  const h=mount({production:true,cached:old,game:new Blob(['game']),imported:next});
  await settle();
  assert.equal(h.picker().hidden,false);
  assert.equal(h.episodes[0].inert,true);
  assert.equal(h.starts.length,0);
  await h.upload();await settle();
  assert.deepEqual(h.starts,[{cast:next.cast,expect:true}]);
  assert.deepEqual(h.events,[next.cast]);
  assert.deepEqual(h.saved,[next.copy]);
  h.first.destroy();
  const later=mount({production:true,cached:old,game:new Blob(['game'])});
  await settle();later.retry();await settle();
  assert.deepEqual(later.starts,[{cast:old.cast,expect:true}]);
  assert.deepEqual(later.saved,[]);
  later.first.destroy()
});

test('the local story is restored before showing any picker or alternate artwork',async()=>{
  const next=film();next.cast.movie66.plates.rescue75={};
  const h=mount({production:true,cached:next});
  await settle();
  assert.equal(h.picker().hidden,true);
  assert.equal(h.episodes[0].inert,false);
  assert.deepEqual(h.events,[next.cast]);
  h.first.destroy();
  assert.doesNotMatch(source('index.html'),/cab-actions\.js|\.dat[?"]/);
  assert.doesNotMatch(source('slot-controls.js'),/公開版|専用版|衣装の色/)
});

test('a damaged story archive is rejected before any face or helper can be decoded',async()=>{
  const window={};
  vm.runInNewContext(source('slot-data.js'),{window,Blob,crypto:require('node:crypto').webcrypto});
  for(const size of [6690745,7721585]){
    assert.equal(await window.TNSlotData.sheets(new Blob([new Uint8Array(size)])),null)
  }
});
