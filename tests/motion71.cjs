'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const drivers=[...'dskajp'];

// The sandbox builds a copy from the function's source. Model decoded sheet
// sizes and a failed video decoder without relying on a linked film archive.
function projector(t){
  const window={},draws=[],poses=[];
  vm.runInNewContext(source('cinema66.js'),{window});
  const URL={createObjectURL:blob=>blob.key||'retry',revokeObjectURL(){}};
  const build=vm.runInNewContext('('+window.TNCinema66.toString()+')',{URL,Blob,performance,setTimeout,clearTimeout});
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
  const player=build(root,null,wear,()=>{},()=>{});
  t.after(()=>player.destroy());
  const blob=key=>Object.assign(new Blob([key]),{key});
  function link(cast=drivers,dimensions={}){
    const plates={};
    sizes=dimensions;
    for(const id of drivers)for(const take of ['lead','perform'])plates[take+'-'+id]=blob(take+'-'+id);
    for(const id of cast)plates['stride-'+id]=blob('stride-'+id);
    player.attach({clip:blob('local'),crew69:blob('crew69'),plates});
  }
  function exposure(take,id,n,render,rect=[0,0,960,540]){
    const key=take+'-'+id,msg=key+' frame '+n;
    draws.length=poses.length=0;
    assert(render(c),msg);
    assert.deepEqual(draws.map(d=>d.key),[key],msg);
    const [x,y,w,h,...dest]=draws[0].args;
    const row=take==='stride'?225:220,left=(n%4)*400,top=(n>>2)*row;
    assert(w>0&&h>0&&x>=left-.01&&y>=top-.01&&x+w<=left+400.01&&y+h<=top+row+.01,msg);
    assert.deepEqual(dest,rect,msg+' must occupy the stage');
    if(take==='stride')assert.deepEqual([x,y,w,h],[left,top,400,225],msg+' must retain the full frame');
    assert.equal(poses.length,1,msg);
    const pose=poses[0],o=pose.opt;
    assert.equal(pose.id,id,msg);
    assert.equal(o.frame,n,msg);
    assert([pose.x,pose.y,pose.width,o.shoulderX,o.shoulderY,o.shoulderWidth,o.shoulderAngle,o.clothDepth].every(Number.isFinite),msg);
    assert(!o.headOnly&&pose.width>0&&o.shoulderWidth>0&&o.clothDepth>0,msg);
    return pose;
  }
  return {player,link,exposure,blob};
}

test('motion 71 switches all six performers together and falls back to edition 70 on a missing or malformed sheet',t=>{
  const {player,link,exposure,blob}=projector(t);
  // Individual street assets are not a replacement for a verified pack.
  for(const id of drivers)player.receive('stride-'+id,blob('stride-'+id));
  assert.equal(player.fullMotion(),false);
  link();
  assert.equal(player.fullMotion(),true);
  function fallback(){
    assert.equal(player.fullMotion(),false);
    for(const id of drivers){
      exposure('lead',id,4,c=>player.reviewLead(c,960,540,id,.5,0));
      exposure('perform',id,4,c=>player.reviewLead(c,960,540,id,.5,1));
    }
  }
  for(const absent of drivers){
    link(drivers.filter(id=>id!==absent));
    fallback();
  }
  for(const size of [[0,0],[1599,900],[1600,880],[1600,901]]){
    link(drivers,{'stride-p':size});
    fallback();
  }
  link([]);
  fallback();
  link();
  assert.equal(player.fullMotion(),true);
});

test('each gallery selection plays 16 full-stage motion frames followed by 16 close-ups with matching costumes',t=>{
  const {player,link,exposure}=projector(t);
  link();
  const scene=player.scene;
  for(const id of drivers)for(const [pass,take] of ['stride','lead'].entries()){
    const positions=new Set();
    for(let n=0;n<16;n++){
      const {opt}=exposure(take,id,n,c=>player.reviewLead(c,960,540,id,n/8,pass));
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

test('both the cast-only refresh and regular install request film revision 71',()=>{
  const slot=source('slot.js').replace(/\s+/g,'');
  assert.match(slot,/kind:'film66',edition,revision:71,only:true/);
  assert.match(slot,/post\('film66',\{edition,revision:71\}\)/);
});
