'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const drivers=[...'dskajp'];

// The sandbox builds a copy from the function's source. Model decoded sheet
// sizes and a failed video decoder without relying on a linked film archive.
function projector(t,expectMotion=false,time=performance){
  const window={},draws=[],poses=[];
  vm.runInNewContext(source('cinema66.js'),{window});
  const URL={createObjectURL:blob=>blob.key||'retry',revokeObjectURL(){}};
  const build=vm.runInNewContext('('+window.TNCinema66.toString()+')',{URL,Blob,performance:time,setTimeout,clearTimeout});
  const root={
    Image:class{
      set src(key){
        this.key=key;
        [this.naturalWidth,this.naturalHeight]=sizes[key]||(key.startsWith('stride-')?[1600,900]:[1600,880]);
      }
      get src(){return this.key}
    },
    document:{body:{appendChild(){}},createElement:()=>({
      style:{},error:{code:4},readyState:0,paused:true,
      setAttribute(){},removeAttribute(){},load(){},play(){},pause(){},remove(){}
    })}
  };
  const c={drawImage(image,...args){draws.push({key:image.key,args})},save(){},restore(){},fillRect(){}};
  const wear={tracked(ctx,id,x,y,width,time,opt){poses.push({id,x,y,width,opt});return true}};
  let sizes={};
  const player=build(root,null,wear,()=>{},()=>{},expectMotion);
  t.after(()=>player.destroy());
  const blob=key=>Object.assign(new Blob([key]),{key});
  function link(cast=drivers,dimensions={}){
    const plates={};
    sizes=dimensions;
    for(const id of drivers)for(const take of ['lead','perform'])plates[take+'-'+id]=blob(take+'-'+id);
    for(const id of cast)plates['stride-'+id]=blob('stride-'+id);
    player.attach({clip:blob('local'),crew69:blob('crew69'),plates});
  }
  function exposure(take,id,n,render,rect=[0,0,960,540],crop=false){
    const key=take+'-'+id,msg=key+' frame '+n;
    draws.length=poses.length=0;
    assert(render(c),msg);
    assert.deepEqual(draws.map(d=>d.key),[key],msg);
    const [x,y,w,h,...dest]=draws[0].args;
    const row=take==='stride'?225:220,left=(n%4)*400,top=(n>>2)*row;
    assert(w>0&&h>0&&x>=left-.01&&y>=top-.01&&x+w<=left+400.01&&y+h<=top+row+.01,msg);
    assert(dest.every((v,i)=>Math.abs(v-rect[i])<1e-7),msg+' must occupy the stage');
    if(crop)assert(w<400&&h<225,'second camera uses a tighter crop');
    else if(take==='stride')assert.deepEqual([x,y,w,h],[left,top,400,225],msg+' must retain the full frame');
    assert.equal(poses.length,1,msg);
    const pose=poses[0],o=pose.opt;
    assert.equal(pose.id,id,msg);
    assert.equal(o.frame,n,msg);
    assert([pose.x,pose.y,pose.width,o.shoulderX,o.shoulderY,o.shoulderWidth,o.shoulderAngle,o.clothDepth].every(Number.isFinite),msg);
    assert(!o.headOnly&&pose.width>0&&o.shoulderWidth>0&&o.clothDepth>0,msg);
    return pose;
  }
  return {player,link,exposure,blob,c,draws,poses,root};
}

test('motion 71 rejects missing and malformed sheets without ever drawing edition 70',t=>{
  const {player,link,blob,c,draws}=projector(t);
  const messages=[];
  Object.assign(c,{createLinearGradient:()=>({addColorStop(){}}),fillText(s){messages.push(s)}});
  // Individual street assets are not a replacement for a verified pack.
  for(const id of drivers)player.receive('stride-'+id,blob('stride-'+id));
  assert.equal(player.fullMotion(),false);
  link();
  assert.equal(player.fullMotion(),true);
  function held(){
    assert.equal(player.fullMotion(),false);
    assert.equal(player.pendingMotion,true);
    assert.equal(player.allowPublic(),false);
    assert.equal(player.faceKey,'waiting');
    assert.equal(player.castEdition,'');
    assert.equal(player.art,false);
    for(const id of drivers){
      assert(player.reviewLead(c,960,540,id,.5,0));
      assert(player.reviewLead(c,960,540,id,.5,1));
      assert.equal(player.badge(c,id,40,40,25),false);
    }
    assert.deepEqual(draws,[]);
  }
  for(const absent of drivers){
    link(drivers.filter(id=>id!==absent));
    held();
    assert(player.motionFailed);
    assert.match(messages.at(-1),/再接続/);
  }
  for(const size of [[0,0],[1599,900],[1600,880],[1600,901]]){
    link(drivers,{'stride-p':size});
    held();
  }
  link([]);
  held();
  link();
  assert.equal(player.fullMotion(),true);
  assert.equal(player.motionFailed,false);
});

test('an expected film stays private past its deadline and can still recover',t=>{
  let now=0;
  const {player,link,blob,c,draws}=projector(t,true,{now:()=>now});
  const messages=[];
  Object.assign(c,{createLinearGradient:()=>({addColorStop(){}}),fillText(s){messages.push(s)},translate(){}});
  player.preparing(false);
  link([]);
  for(const id of drivers)player.receive('lead-'+id,blob('lead-'+id));
  now=8000;
  assert(player.play(c,960,540,{all:true,t:now/1000}));
  assert.equal(player.faceKey,'waiting');
  assert.deepEqual(messages,[]);
  now=15000;
  assert(player.play(c,960,540,{ordinary:true,t:now/1000}));
  assert.match(messages.at(-1),/再接続/);
  assert.equal(player.faceKey,'waiting');
  assert.deepEqual(draws,[]);
  link();
  assert(player.fullMotion());
  assert.equal(player.motionFailed,false);
  assert(player.play(c,960,540,{all:true,age:.2}));
  assert.deepEqual(draws.map(d=>d.key),drivers.map(id=>'stride-'+id));
});

test('a stale public-cast command cannot end pairing or change the waiting faces',t=>{
  const {player,blob}=projector(t,true);
  player.preparing(true);
  assert(player.pendingMotion);
  assert.equal(player.allowPublic(),false);
  assert.equal(player.pendingMotion,true);
  for(const id of drivers)player.receive('lead-'+id,blob('lead-'+id));
  assert.equal(player.castEdition,'');
  assert.equal(player.faceKey,'waiting');
});

test('the sandbox only reveals the redrawn opening when the six actual sheets are ready',()=>{
  const logic=source('slot-data.js').split('checkReady=function ready(){')[1].split('next=requestAnimationFrame(checkReady)')[0];
  const events=[],film={pendingMotion:true,motionFailed:false,fullMotion(){return !this.pendingMotion}};
  const host={
    window:{TNCut66:film,GameDevice44:{redraw(){events.push('redraw')}},
      Cast39:{available(){assert.fail('legacy cast checked')}}},
    send(m){events.push(m.reason)},report(){events.push('visible')},
    requestAnimationFrame(fn){events.push('wait');return 1},cancelAnimationFrame(){},
    byId(){return {open:true,textContent:''}},started:false
  };
  vm.runInNewContext('let next=0;checkReady=function ready(){'+logic,host);
  const check=host.checkReady;
  check();
  assert.deepEqual(events,['wait']);
  film.motionFailed=true;
  check();
  assert.deepEqual(events,['wait','motion']);
  assert.equal(host.started,false);
  film.pendingMotion=film.motionFailed=false;
  check();
  assert.deepEqual(events,['wait','motion','redraw','visible']);
});

test('each gallery selection plays 16 full-stage motion frames followed by 16 close-ups with matching costumes',t=>{
  const {player,link,exposure}=projector(t);
  link();
  const scene=player.scene;
  for(const id of drivers)for(const [pass,take] of ['stride','stride'].entries()){
    const positions=new Set();
    for(let n=0;n<16;n++){
      const {opt}=exposure(take,id,n,c=>player.reviewLead(c,960,540,id,n/8,pass),undefined,!!pass);
      positions.add([opt.shoulderX,opt.shoulderY].join(','));
      assert.equal(player.scene,scene,'gallery playback must not change the running game');
    }
    assert(positions.size>1,take+'-'+id+' shoulders must move with the actor');
  }
});

test('ordinary play uses the running clock for all 96 motion frames without an inset',t=>{
  const {player,link,exposure}=projector(t);
  link();
  for(const [index,id] of drivers.entries())for(let n=0;n<16;n++){
    const clock=index===5&&n===15?11.99:index*2+n/8;
    exposure('stride',id,n,c=>player.play(c,960,540,{ordinary:true,t:clock,actor:'p'}));
    assert.equal(player.scene,'stride-'+id);
  }
});

test('a wide cabinet keeps the whole actor in view with the same eye and shoulder registration as the gallery',t=>{
  const {player,link,exposure}=projector(t);
  link();
  for(const id of drivers){
    const a=exposure('stride',id,8,c=>player.reviewLead(c,960,540,id,1));
    const b=exposure('stride',id,8,c=>player.play(c,600,270,{solo:true,turn:1,actor:id,age:1}),[60,0,480,270]);
    assert.equal(b.x,60+a.x/2);
    assert.equal(b.y,a.y/2);
    assert.equal(b.opt.shoulderX,60+a.opt.shoulderX/2);
    assert.equal(b.opt.shoulderY,a.opt.shoulderY/2);
    assert.equal(b.opt.shoulderWidth,a.opt.shoulderWidth/2);
  }
});

test('the bridge and live projector never add a radio inset',()=>{
  assert.doesNotMatch(source('film.js'),/\.radio\s*\(/);
  const play=source('cinema66.js').split('function play(c,w,h,q){')[1].split('let ready=null')[0];
  assert.doesNotMatch(play,/\bradio\s*\(/);
});

test('both the cast-only refresh and regular install request film revision 73',()=>{
  const slot=source('slot.js').replace(/\s+/g,'');
  assert.match(slot,/kind:'film66',edition,revision:73,only:true/);
  assert.match(slot,/post\('film66',\{edition,revision:73\}\)/);
});

function registeredProjector(t){
  const setup=projector(t,true),{player,link,blob,c}=setup;
  const plates={'counter-a':blob('counter-a')},register72={},sizes={'counter-a':[1600,900]};
  Object.assign(c,{translate(){},createLinearGradient:()=>({addColorStop(){}})});
  for(const id of drivers){
    const pose=[[200,88,94,0,0,190,150,210,0,76],'112 225 145 166 250 166 290 225'];
    register72[id]={portrait:Array(2).fill(pose),action:Array(8).fill(pose)};
    for(const prefix of ['stride-','identity72-','attack72-'])plates[prefix+id]=blob(prefix+id);
    sizes['identity72-'+id]=[1280,360];
    sizes['attack72-'+id]=[1600,450];
  }
  link(drivers,sizes);
  player.attach({plates,register72});
  assert.equal(player.registeredCast,true);
  return {...setup,plates,register72,sizes}
}

test('registered private portraits, reels and all action routes use the same six leads',t=>{
  const {player,blob,c,draws,poses,plates,register72,sizes}=registeredProjector(t);
  assert(player.group(c,960,540,.2));
  assert.deepEqual(draws.splice(0).map(item=>item.key),drivers.map(id=>'identity72-'+id));
  for(const [idx,id] of drivers.entries()){
    assert(player.badge(c,id,0,0,45));
    assert.equal(draws.pop().key,'identity72-'+id);
    const reply=id==='a'?'counter-a':'attack72-'+id;
    const seen=new Set();
    for(let n=0;n<48;n++){
      const u=(n+.25)/24;
      const routes=[
        [()=>player.play(c,960,540,{ordinary:true,t:idx*2+u}),'stride-'+id],
        [()=>player.play(c,960,540,{ordinary:true,award:true,t:idx*2+u}),reply],
        [()=>player.reviewLead(c,960,540,id,u,1),reply],
        [()=>player.battle(c,960,540,3+idx*2+u),'attack72-'+id]
      ];
      for(const [draw,key] of routes){
        poses.length=0;draws.length=0;
        assert(draw());assert.equal(draws.length,1);assert.equal(poses.length,1);
        assert.equal(draws[0].key,u<.25?'identity72-'+id:key);
        assert.equal(poses[0].id,id);
        const {frame,cel,take}=poses[0].opt;
        if(take==='action')seen.add(frame);
        assert.equal(cel.density,u<.25?1.6:1);
        const [sx,sy,sw,sh]=draws[0].args;
        assert(sx>=0&&sy>=0&&sx+sw<=cel.sheet.naturalWidth&&sy+sh<=cel.sheet.naturalHeight);
      }
    }
    assert.equal(seen.size,8);
  }
  player.attach({clip:blob('older'),plates:{}});
  assert.equal(player.registeredCast,true);
  for(const key of ['identity72-d','attack72-s','counter-a']){
    const size=sizes[key];sizes[key]=[16,16];
    player.attach({register72,plates});
    assert.equal(player.registeredCast,false);assert.equal(player.pendingMotion,true);
    assert.equal(player.allowPublic(),false);
    sizes[key]=size;player.attach({register72,plates});
    assert.equal(player.registeredCast,true)
  }
});

for(const video of [false,true])test('registered speakers stay dressed with loaded '+(video?'movies':'action strips'),t=>{
  const {player,blob,c,draws,poses,root}=registeredProjector(t);
  if(video){
    const create=root.document.createElement;
    root.document.createElement=()=>Object.assign(create(),{
      key:'movie',error:null,currentTime:0,readyState:4,videoWidth:960,videoHeight:540
    })
  }
  for(const name of 'breach grab double door key flare cab radio guard lunge claw dive clash riposte encounter bridge'.split(' ')){
    player.receive(name,blob(name))
  }
  // Prove the legacy inserts are actually decodable for an unbilled prop.
  assert(player.play(c,960,540,{caseIndex:0,turn:4,part:0,age:1.1}));
  assert.equal(draws.pop().key,video?'movie':'key');
  const seen=new Set();
  const check=(id,run)=>{
    draws.length=poses.length=0;
    assert(run());
    assert.deepEqual(poses.map(p=>p.id),[id]);
    assert.equal(draws.length,1);
    const key=draws[0].key;
    assert(['identity72-'+id,'stride-'+id,'attack72-'+id,...(id==='a'?['counter-a']:[])].includes(key),key);
    seen.add(key)
  };
  const box={};vm.runInNewContext(source('ensemble.js'),{window:box});
  let total=0;
  for(const [caseIndex,[,rows]] of box.TNEnsemble().cases.entries())for(const [turn,[,cast]] of rows.entries()){
    for(const [part,actor] of [...cast].entries()){
      total++;
      for(const route of [0,1])for(const age of [.12,1.1,2.73,2.94]){
        const q={caseIndex,turn,part,actor,route,age,length:2.75,t:age};
        check(actor,()=>player.play(c,960,540,q));
        check(actor,()=>player.play(c,960,540,{...q,hot:true,hold:1.12}))
      }
    }
  }
  assert.equal(total,72);
  for(let chapter=0;chapter<36;chapter++){
    const actor='pksajd'[chapter%6];
    for(const route of [0,1])for(const age of [1.1,3.4]){
      check(actor,()=>player.play(c,960,540,{preview:true,chapter,caseIndex:Math.floor(chapter/12),actor,route,age}))
    }
  }
  for(const actor of drivers){
    for(const age of [.9,2.9,4.5])check(actor,()=>player.play(c,960,540,{solo:true,actor,age}));
    for(const contact of [true,false])for(const b of [{id:actor,intro:true},{id:actor,key24:true},{id:'w',opponent:actor}]){
      check(actor,()=>player.duel(c,960,540,{...b,t:1,duration:2},contact))
    }
    assert(seen.has('stride-'+actor));
    assert(seen.has(actor==='a'?'counter-a':'attack72-'+actor))
  }
  draws.length=poses.length=0;
  assert(player.battle(c,960,540,1));
  assert.deepEqual(draws.map(d=>d.key),drivers.map(id=>'identity72-'+id));
  assert.deepEqual(poses.map(p=>p.id),drivers)
});

test('one cast from standby through the last stop, a costume preview, and both battle angles',t=>{
  const {player,link,blob,c,draws,poses}=projector(t);
  const titles=[];
  Object.assign(c,{translate(){},createLinearGradient:()=>({addColorStop(){}}),fillText(s){titles.push(s)}});
  for(const id of drivers)player.receive('lead-'+id,blob('lead-'+id));
  assert(player.firstUnit());
  player.preparing(true);
  assert.equal(player.faceKey,'waiting');
  assert.equal(player.firstUnit(),false);
  assert(player.play(c,960,540,{all:true,age:9.7}));
  assert.deepEqual(titles,[],'loading film must not show a title or logo');
  assert.equal(draws.length,0);
  assert.equal(player.badge(c,'d',40,40,25),false);
  link();
  assert.match(player.faceKey,/^motion/);
  assert(player.play(c,960,540,{all:true,age:.2}));
  assert.deepEqual(draws.map(d=>d.key),drivers.map(id=>'stride-'+id));
  player.preparing(false);
  for(const [i,id] of drivers.entries()){
    const look={hero:id};
    const check=fn=>{
      draws.length=poses.length=0;
      assert(fn());
      assert.deepEqual(draws.map(d=>d.key),['stride-'+id]);
      assert.deepEqual(poses.map(p=>p.id),[id]);
    };
    check(()=>player.portrait(c,id,156,156,0,look));
    assert.equal(poses[0].opt.previewLook,look);
    check(()=>player.badge(c,id,40,40,25));
    assert.equal(poses[0].opt.previewLook,undefined);
    check(()=>player.play(c,960,540,{actor:id,part:2,age:3.6,result:true}));
    assert.equal(poses[0].opt.frame,15);
    check(()=>player.play(c,960,540,{choice:true,actor:id,age:1}));
    check(()=>player.play(c,960,540,{ordinary:true,t:12+2*i+.5}));
    for(const contact of [false,true])check(()=>player.duel(c,960,540,{id,t:.75,duration:2},contact));
  }
  const initial=player.faceKey;
  link();
  assert.notEqual(player.faceKey,initial,'a new film must invalidate cached reel images');
});

test('unlinked public preview also keeps one lead per person on subsequent passes',t=>{
  const {player,blob,c,draws}=projector(t);
  for(const id of drivers)for(const take of ['lead-','perform-'])player.receive(take+id,blob(take+id));
  for(const [i,id] of drivers.entries()){
    draws.length=0;
    for(const time of [0,12,24])assert(player.play(c,960,540,{ordinary:true,t:time+i*2+.7}));
    assert(player.play(c,960,540,{actor:id,solo:true,turn:1,age:.7}));
    assert(player.reviewLead(c,960,540,id,.7,1));
    assert(player.duel(c,960,540,{id,t:.7,duration:2},false));
    assert.deepEqual(draws.map(d=>d.key),Array(6).fill('lead-'+id));
  }
});

test('a slow sixth image cannot leak another face through the reel cache or the group shot',t=>{
  const window={},pending={},draws=[];
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    drawImage(im){if(im.key)draws.push(im.key)}
  },{get:(target,key)=>target[key]||(()=>{})});
  const document={body:{},createElement:()=>({getContext:()=>ctx})};
  const URL={createObjectURL:b=>b.key,revokeObjectURL(){}};
  const env={window,URL,document,Blob,performance,setTimeout,clearTimeout};
  vm.runInNewContext(source('cinema66.js'),env);
  vm.runInNewContext(source('film-reels.js'),env);
  window.document=document;
  window.Image=class{
    set src(key){
      this.key=key;this.naturalWidth=1600;
      this.naturalHeight=key.startsWith('stride-')?900:880;
      this.complete=key!=='stride-p';
      if(!this.complete)pending.finish=()=>{this.complete=true;this.onload()}
    }
    get src(){return this.key}
  };
  const player=window.TNCut66=window.TNCinema66(window,null,null,()=>{},()=>{});
  t.after(()=>player.destroy());
  const blob=key=>Object.assign(new Blob([key]),{key});
  window.Cast39={available:()=>true,draw(){assert.fail('legacy portrait')},warm(){}};
  window.TNReelArt(window);
  const icon=n=>window.TNReels.icon(ctx,'night',n);
  const plates={};
  for(const id of drivers){
    player.receive('lead-'+id,blob('lead-'+id));
    for(const tag of ['stride-','lead-'])plates[tag+id]=blob(tag+id);
  }
  const old=icon(4);
  assert.deepEqual(draws.splice(0),['lead-p']);
  player.attach({clip:blob('movie'),plates});
  const waiting=icon(4);
  assert(!waiting.portrait);
  assert.equal(player.group(ctx,960,540,.2),false);
  assert.deepEqual(draws,[]);
  pending.finish();
  for(const [n,id] of [...'kdsjpa'].entries()){
    const fresh=icon(n);
    assert.deepEqual(draws.splice(0),['stride-'+id]);
    if(n===4)for(const index of [0,1]){
      assert.notEqual(fresh[index],old[index]);
      assert.notEqual(fresh[index],waiting[index]);
    }
  }
});

test('all 24 team turns have a defined fallback between the last gesture and each reel stop',t=>{
  const {player,link,c,draws,poses}=projector(t);
  link();
  const box={};vm.runInNewContext(source('ensemble.js'),{window:box});
  const scenes=box.TNEnsemble().cases;
  for(const [caseIndex,[,rows]] of scenes.entries())for(const [turn,[,cast]] of rows.entries()){
    for(const [part,actor] of [...cast].entries())for(const route of [0,1]){
      for(const age of [0,.28,1.99,2.01,2.74,2.91]){
        poses.length=draws.length=0;
        const state={caseIndex,turn,part,route,actor,age,length:2.75,t:age};
        assert.equal(player.play(c,960,540,state),true,[caseIndex,turn,part,route,actor,age].join('/'));
        for(const p of poses)assert.equal(p.id,actor);
      }
    }
  }
});

test('do not sample the garment until all six images provide decoded pixels',async t=>{
 const win={};vm.runInNewContext(source('cinema66.js'),{window:win});
 const requests=new Map(),decoders=new Map();
 const make=vm.runInNewContext('('+win.TNCinema66.toString()+')',{URL:{createObjectURL:b=>b.key,revokeObjectURL(){}},Blob,performance,setTimeout,clearTimeout});
 const host={document:{body:{}},Image:class{
   set src(k){this.name=k;requests.set(k,this);this.complete=true;this.naturalWidth=1600;this.naturalHeight=900}
   get src(){return this.name}
   decode(){return new Promise(resolve=>decoders.set(this.name,resolve))}
 }};
 const plates=Object.fromEntries(drivers.map(id=>['stride-'+id,{key:'stride-'+id}]));
 const player=make(host,{clip:{},plates},null,()=>{},()=>{});
 t.after(()=>player.destroy());
 assert.equal(player.fullMotion(),false);
 const jobs=drivers.map(id=>requests.get('stride-'+id).onload());
 assert.equal(player.fullMotion(),false);
 assert.equal(player.faceKey,'waiting');
 for(const id of drivers.slice(0,-1))decoders.get('stride-'+id)();
 await Promise.all(jobs.slice(0,-1));assert.equal(player.fullMotion(),false);
 assert.equal(player.faceKey,'waiting');
 assert.equal(player.badge({},'p',40,40,25),false);
 decoders.get('stride-p')();await jobs.at(-1);assert.equal(player.fullMotion(),true)
});

test('counter and rescue use separate 16-frame takes with pose-specific clothing',t=>{
  const {player,link,blob,c,draws,poses}=projector(t,true);
  link(drivers,{'counter-a':[1600,900]});
  const plates=Object.fromEntries(drivers.map(id=>['stride-'+id,blob('stride-'+id)]));
  plates['counter-a']=blob('counter-a');
  player.attach({clip:blob('local'),plates});
  for(let n=0;n<16;n++){
    for(const award of [false,true]){
      const t=6+(n+.1)/8;
      draws.length=poses.length=0;
      assert(player.play(c,960,540,{ordinary:true,award,t}));
      assert.equal(draws.length,1);
      assert.equal(draws[0].key,award?'counter-a':'stride-a');
      assert.equal(poses[0].id,'a');
      assert.equal(poses[0].opt.frame,n);
      assert.equal(poses[0].opt.counter,award);
      assert.deepEqual(draws[0].args.slice(0,4),[400*(n%4),225*(n>>2),400,225]);
    }
    draws.length=0;
    assert(player.duel(c,960,540,{id:'a',t:(n+.1)/8,duration:2},true));
    assert.equal(draws[0].key,'counter-a')
  }
});
