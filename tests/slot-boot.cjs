'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'), {join}=require('node:path'), vm=require('node:vm');
const code=name=>readFileSync(join(__dirname,'../web',name+'.js'),'utf8');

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
