'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const districts=['city','umeda','namba','tennoji','castle','bay'];
function setup({scene=true,buffers=true}={}){
  const created=[],noop=()=>{};
  function surface(){
    const canvas={getContext:()=>ctx},labels=[];
    const gradient=()=>({addColorStop:noop});
    const ctx={canvas,labels,boxes:[],save:noop,restore:noop,translate:noop,scale:noop,
      createLinearGradient:gradient,createRadialGradient:gradient,drawImage:noop,
      fillRect(x,y,b,h){assert.ok(Number.isFinite(x+y+b+h));this.boxes.push([x,y,b,h,this.fillStyle])},
      fillText(txt){labels.push(txt)}
    };
    created.push(ctx);return canvas
  }
  const w=buffers?{document:{createElement:surface}}:{};
  const context=vm.createContext({window:w});
  for(const file of ['town','town-art',...(scene?['town-scenery']:[]),'town-map'])
    vm.runInContext(fs.readFileSync(__dirname+'/../web/'+file+'.js','utf8'),context);
  const ctx=surface().getContext('2d');
  const s=w.TNTown.restore({},1700000000000),map=w.TNTownMap;
  const frame=(district,h=12,quiet=true,ms=3300)=>{
    ctx.labels.length=0;
    return map.draw(ctx,s,ms,h,null,0,null,{district,quiet})
  };
  return {w,ctx,map,s,created,frame}
}
test('Local scenery has six distinct silhouettes, day and night lighting, no text, and a safe default',()=>{
  const {w,frame,created}=setup();
  const views=new Set();
  for(const id of districts){
    frame(id);
    const back=created.at(-3);
    assert.equal(back.labels.length,0);
    views.add(JSON.stringify(back.boxes));
    frame(id,22);
    assert.notDeepEqual(created.at(-3).boxes,back.boxes)
  }
  assert.equal(views.size,6);
  for(const id of [null,undefined,'','__proto__','unknown',{},'constructor'])assert.equal(w.TNScenery.key(id),'city')
});
test('The plate is reused between ticks and replaced on district, light or display changes without changing the game',()=>{
  const {frame,created,s}=setup();
  const before=JSON.stringify(s);
  frame('umeda');const first=created.length;
  const moving=created.at(-1),initial=JSON.stringify(moving.boxes);
  moving.boxes.length=0;
  frame('umeda',12.01,true,4666);
  assert.notEqual(JSON.stringify(moving.boxes),initial);
  assert.equal(created.length,first);
  frame('bay');assert.equal(created.length,first+3);
  frame('bay',18);assert.equal(created.length,first+6);
  frame('bay',18,false);assert.equal(created.length,first+9);
  assert.equal(JSON.stringify(s),before)
});
test('Ambient plaza hides gate targets and retains the selected character, online friends, urgent needs and occasional speech',()=>{
  const {frame,map,s,ctx}=setup();
  const quiet=frame('castle');
  assert.equal(quiet.length,1);
  assert.equal(quiet[0].i,s.selected);
  assert.equal(ctx.labels.length,1);
  for(const x of Object.values(map.gates))assert.equal(map.pick(quiet,x,63).kind,'none');
  const active=frame('castle',12,false);
  assert.equal(active.length,6);
  for(const [id,x] of Object.entries(map.gates))assert.equal(map.pick(active,x,63).id,id);
  s.people[0].toilet=100;s.remote={1:{area:'home',x:81,y:170}};
  const alert=frame('castle');
  assert.ok(alert.some(a=>a.i===0));assert.ok(alert.some(a=>a.i===1));
  const n=ctx.labels.length;
  frame('castle',12,true,13000);
  assert.ok(ctx.labels.length>n);
  frame('castle',12,true,15700);
  assert.equal(ctx.labels.length,n)
});
test('A missing scenery script or canvas cache does not block play',()=>{
  for(const options of [{scene:false},{buffers:false}]){
    const {frame,map}=setup(options),tags=frame('umeda',18,false);
    assert.equal(map.pick(tags,map.gates.pier,60).id,'pier')
  }
});

test('Fresh, accurate dashboard readings select nearby districts without handing coordinates to the game',()=>{
  const src=fs.readFileSync(__dirname+'/../web/app.js','utf8');
  const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j)};
  const now=Date.UTC(2027,0,1,2),ctx=vm.createContext({Date:{now:()=>now},bnPos:null,bnPosAt:now,bnPosState:'ok',bnPosAcc:25});
  vm.runInContext(cut('const BN_AREAS','function bnMapFrame_')+
    src.match(/const BN_ACC_MAX = [^;]+;/)[0]+src.match(/const BN_POS_FRESH = [^;]+;/)[0]+
    cut('function bnPosRough_','function bnClockTxt_'),ctx);
  assert.equal(ctx.tnTownDistrict_(),null);
  for(const [la,lo,district] of [[34.7025,135.4959,'umeda'],[34.6687,135.5012,'namba'],
       [34.6873,135.5262,'castle'],[34.6461,135.5135,'tennoji'],[34.6562,135.431,'bay'],
       [34.573,135.483,'city'],[34.679,135.601,'city']]){
    ctx.bnPos={la,lo};
    const theme=ctx.tnTownDistrict_();
    assert.deepEqual(Object.keys(theme).sort(),['district','label']);
    assert.equal(theme.district,district);assert.match(theme.label,/周辺|付近/);
  }
  for(const state of [{bnPosAt:now-600001},{bnPosAt:now+1000},{bnPosAcc:500},{bnPosAcc:0},
      {bnPosState:'cached'},{bnPosState:'ng'},{bnPos:{la:35.7,lo:139.7}},{bnPos:{la:NaN,lo:135.5}}]){
    Object.assign(ctx,{bnPos:{la:34.7025,lo:135.4959},bnPosState:'ok',bnPosAt:now,bnPosAcc:12},state);
    assert.equal(ctx.tnTownDistrict_(),null);
  }
});
test('Scenery is versioned and available before the map and controller',()=>{
  const source=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
  const html=source('index.html'),pin=require('node:crypto').createHash('sha256').update(source('town-scenery.js')).digest('hex').slice(0,12);
  const pos=html.indexOf('town-scenery.js?v='+pin);
  assert.ok(pos>0&&pos<html.indexOf('town-map.js?v=')&&pos<html.indexOf('town-play.js?v='));
});
