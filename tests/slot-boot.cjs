'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'), {join}=require('node:path'), vm=require('node:vm');
const code=name=>readFileSync(join(__dirname,'../web',name+'.js'),'utf8');

// The fixture below uses no game content, accounts or external resources.
function illustrations(){
  const script=code('slot-data');
  const entry=script.slice(script.indexOf('function chapter040('),script.indexOf('function roadRounds74('));
  return vm.runInNewContext(entry+';chapter040')
}
test('the original chapter index is separate from shuffled highlights and advances only after settlement',()=>{
  const adapt=illustrations();
  const context=vm.createContext({Osaka:{order:Array.from({length:21},(_,i)=>i)},save:new Map(),qs21:new URLSearchParams()});
  const main=adapt(`
    let seq=0,memories={},mainHero,cab23,duelLink,mix32;
    function record(key,value){if(value===undefined)return save.get(key);save.set(key,value)}
    function boot32(){
      if(!mainHero&&!cab23&&!duelLink&&!qs21.has('scene')&&qs21.get('mode')!=='start')mix32=Program32.create(record);
      return seq
    }
    function settle(p){if(p.serial25){seq=(p.index25+1)%Osaka.order.length}}
  `,'game.js');
  vm.runInContext(main,context);
  const run=s=>vm.runInContext(s,context);
  assert.equal(run('boot32()'),0);
  run('memories[2]=1;settle({serial25:true,index25:3});settle({index25:12});seq=0;memories={}');
  assert.equal(run('boot32()'),4);
  assert.equal(run('memories[2]'),1);
  assert.deepEqual([...context.save.keys()],['illustrated.sequence']);
  assert.equal(run('settle({serial25:true,index25:20});boot32()'),0);
  context.save.set('illustrated.sequence','[29,{}]');
  assert.equal(run('boot32()'),0)
});
test('the two-tap prompt is valid both in the shared story and an individual route',()=>{
  const adapt=illustrations();
  const fn=vm.runInNewContext(adapt(`(p=>{
    const root={Leads:{byId:id=>id?{id,color:'blue'}:undefined}};
    const hero=root.Leads.byId(p.hero),color=hero.color;
    const labels={s:'solo'},label=labels[hero.id];
    return [color,label]
  })`,'lead-art.js'));
  assert.deepEqual([...fn({})],['#ffda88','二回、合図を返せ']);
  assert.deepEqual([...fn({hero:'s'})],['blue','solo'])
});
test('the five-route deck initializes before the sixth driver and the opening has a caption instead of a logo',()=>{
  const adapt=illustrations(),context={};
  context.window=context;
  context.TNSix={addRoute(){context.drivers.push(6)}};
  const play=(name,s)=>vm.runInNewContext(adapt(s,name),context);
  play('leads.js','window.drivers=[1,2,3,4,5]');
  play('program32.js','window.deck=drivers.map(n=>[0,1,2,3,4,5][n].valueOf())');
  play('prologue32.js','window.opening=drivers.length');
  assert.equal(context.deck.length,5);assert.equal(context.opening,6);
  const caption=adapt(`'<div class="line36" id="logo36">'+(root.Brand36?.mark||'fallback')+'</div>'+`,'prologue32.js');
  assert.match(caption,/腐種（ブール）/);assert.doesNotMatch(caption,/logo36|Brand36/);
  play('kaito-photo.js','throw Error("no portrait override")');
  assert.equal(context.KaitoPhoto.face(),null)
});

// Exercise the actual sandbox adapters on a tiny synthetic cast. The test
// carries no game assets, installer address, profile, or signed package.
async function cabinet(native){
  const names="['d','driver'],['s','friend'],['k','third'],['a','fourth'],['j','jinkichi']"+(native?",['p','ponkotsu']":'');
  const scripts={
    'leads.js':`const cast=[${names}].map(([id],start)=>({id,start}));
      window.Leads={byId:id=>cast.find(h=>h.id===id),cast,art:{},endings:{},endIndex:()=>0}`,
    'closet33.js':"const heroes={j:[]};const voices=['a','j','w','f','i'];({heroes,voices})",
    'game.html':'<head></head>@@leads.js@@ @@closet33.js@@'
  };
  const rows=Object.entries(scripts).map(([name,s])=>[name,Buffer.byteLength(s)]);
  const manifest=JSON.stringify(rows),header=Buffer.alloc(8);
  header.write(native?'TN47':'TN45');header.writeUInt32LE(Buffer.byteLength(manifest),4);
  const blob=new Blob([header,manifest,...Object.values(scripts)]);
  const files=[],parent={};
  let accept,done,fail;
  const finished=new Promise((resolve,reject)=>{done=resolve;fail=reject});
  const context=vm.createContext({parent,Blob,
    addEventListener(type,fn){if(type==='message')accept=fn},removeEventListener(){},
    URL:{createObjectURL:b=>String(files.push(b))},fetch(){throw Error('external request')},
    HTMLImageElement:class {set src(value){}},
    document:{open(){},write(){},close:done},
    Osaka:{story:[],cast:{},colors:{},profiles:[]},Motive22:{}});
  context.window=context;
  for(const name of ['regulars','ensemble','pon-access','legacy59'])vm.runInContext(code(name),context);
  vm.runInContext(code('slot-data').replace('w.TNSlotData=Object.freeze','w.sandbox=player;w.TNSlotData=Object.freeze'),context);
  context.sandbox(null,null,null,null,context.TNRegulars,null,context.TNPonAccess,context.TNEnsemble,null,context.TNLegacy59);
  const port={postMessage(m){if(m.kind==='error')fail(Error('sandbox boot failed'))}};
  accept({source:parent,data:'game-device-44',ports:[port]});
  port.onmessage({data:{kind:'boot',blob,values:[]}});
  await finished;
  const [leadCode,closet]=await Promise.all(files.map(b=>b.text()));
  if(native)assert.equal(leadCode,scripts['leads.js']);
  vm.runInContext(leadCode,context);
  const settings=vm.runInContext(closet,context);
  return {context,settings};
}

test('five-lead saves can start the same dispatch as six-lead saves on the first frame',async()=>{
  for(const native of [false,true]){
    const {context:c,settings}=await cabinet(native);
    assert.equal(c.Leads.cast.map(h=>h.id).join(''),'dskajp');
    assert.equal(c.Osaka.story.length,native?0:10);
    if(!native){
      assert.equal(settings.heroes.p.length,5);
      assert.equal(settings.voices.filter(id=>id==='p').length,1)
    }
    const team=c.TNTeam57.create(c,()=>null,()=>.4);
    const plan=team.next({role:'miss',opening57:true});
    assert.equal(plan.ep,c.Leads.byId('p').start);
    assert.equal(plan.team57.at,0);
    assert.equal(plan.team57.heat,false)
  }
});

test('TN44 adds its missing prompt and starts dispatch without a continuation API',async()=>{
  const {context:c}=await cabinet(false);
  const prompt=c.TNLegacy59('({h,part,first,prompts})=>prompts[h.id][part/2]','program32.js');
  const hint=vm.runInContext(prompt,c);
  const row={part:0,first:{location:'駅前'},prompts:{d:['交番へ']}};
  assert.equal(hint({...row,h:{id:'p'}}),'駅前');
  assert.equal(hint({...row,h:{id:'d'}}),'交番へ');
  const game=c.TNLegacy59(`let liveRush41=null,autoRush41=null;
    let mix32,ensemble=true,mainHero=null,record=()=>null;
    mix32=ensemble&&!mainHero?Program32.create(record):null;
    if(beginBonus())throw Error('unexpected award');
    mix32`,'game.js');
  c.beginBonus=()=>false;
  const dispatch=vm.runInContext(game,c);
  assert.equal(dispatch.team,true);
  assert.equal(dispatch.next({role:'miss',opening57:true}).team57.at,0)
});

test('a pause while the verified frame loads wins over a prior sound-on preference',()=>{
  const context=vm.createContext({window:{},journal:new Map(),document:{hidden:false},pop:{open:false},
    record:()=>'1',manual:false,paused:false,run:{},lastTime:9,clock:{read:()=>({})},
    refresh(){context.refreshed=true},syncSound(){},listen27(){context.played=true}});
  vm.runInContext(code('slot-audio'),context);
  vm.runInContext(context.window.TNSlotAudio(
    "let wantsSound=record('sound27')==='1',label='';function unlock27(e){}",'game.js'),context);
  context.window.TNPlayback57('1',true);
  context.window.TNPlayback57('1',false);
  assert.equal(context.paused,true);
  assert.equal(context.lastTime,0);
  assert.equal(context.refreshed,true);
  assert.equal(context.played,undefined)
});
