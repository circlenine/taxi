// All sources are local doubles. These tests never connect to a service.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../web',name),'utf8');
const app=read('app.js'), patch=read('source-health.js');
function before(a,b){
  const start=app.indexOf(a),end=app.indexOf(b,start);
  assert.ok(start>=0&&end>start,a);return app.slice(start,end);
}
const script=[
  before('function weatherNumber(','async function fetchPublicData('),
  before('function bnWxUrl(','async function bnLoadWx('),
  before('function bnRainLine_(','function bnAdvice('),
  before('function usableEventFeed(','function previousEventFeed('),
  before('function nippoParsedRows(','function nippoCanImport('),
  before('function nippoLoadMessage(','async function nippoLoad('),
  before('function leafletReady(','function osakaReferenceMap(')
].join('\n');
const at=Date.parse('2026-12-17T22:34:00+09:00');
function setup(){
  const timers=new Map(),asset=new Map(), window=new EventTarget(),document=new EventTarget();
  let id=0,calls=0,retries=0;
  class Clock extends Date{static now(){return at}}
  const state={
    Date:Clock, window,document,navigator:{onLine:true},mapAssetLoads:asset,
    mapAsset:async name=>{asset.set(name,true);if(name.endsWith('.js')){calls++;window.L=calls===1?{}:{map(){},tileLayer(){}}}},
    WX_SPANS:[{k:'d2',n:'old'}],bnLoadWx(){},
    fetchPublicData:async()=>state.data,
    setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id;},
    clearTimeout:id=>timers.delete(id),
    tab:'nippo',nippoBusy:false,nippoOwner:'unit',ME:{user:{id:'unit'}},
    nippoState:'error',nippoWireLoad(){},nippoRefresh:()=>{retries++;state.nippoState='loading';}
  };
  vm.createContext(state);vm.runInContext(script+'\n'+patch,state);
  state.nippoProblem=state.nippoLoadMessage(null);
  return {state,timers,calls:()=>calls,retries:()=>retries};
}
function forecast(p){
  const time=p.map((_,i)=>new Date(Math.floor(at/3600000)*3600000+(10+i)*3600000).toISOString().slice(0,16));
  return {current:{time:'2026-12-17T22:30',temperature_2m:0,precipitation:0},hourly:{time,precipitation_probability:p}};
}
test('map initialization failure releases the bad script and retry restores it',async()=>{
  const {state,calls}=setup();
  await assert.rejects(state.leafletReady(),/地図/);
  assert.equal(state.mapAssetLoads.has('leaflet/leaflet.js'),false);
  await state.leafletReady();assert.equal(calls(),2);
  await state.leafletReady();assert.equal(calls(),2);
});
test('a dry gap stops the summary, but not the remaining hours of detail',async()=>{
  const {state}=setup();
  state.data=forecast([50,70,0,0,20,60,70,80,80,30,10,0]);
  const w=await state.bnLoadWx(0,0);
  assert.equal(w.temp,0);assert.equal(w.rainHours.length,12);
  assert.equal(w.rainHours.at(-1).h,'34');
  assert.equal(state.bnRainLine_(w),'23時〜25時 雨の予定');
  assert.equal(state.WX_SPANS[0].n,'今日・明日');
});
test('sporadic light rain and missing readings are not joined or replaced by zeroes',async()=>{
  const {state}=setup();
  state.data=forecast([30,0,40,40]);
  let w=await state.bnLoadWx(0,0);
  assert.equal(w.weakFrom,'23');assert.equal(w.weakTo,'23');assert.equal(w.weakMax,30);
  state.data=forecast([null,110,0,-3]);
  w=await state.bnLoadWx(0,0);assert.equal(w.rain3,null);assert.equal(w.rainHours.length,1);
  assert.match(state.bnRainLine_(w),/未取得/);
  state.data.current.time='2026-12-16T22:30';
  assert.equal(await state.bnLoadWx(0,0),null);
});
test('a broken or duplicate publication is rejected while a dated empty schedule remains valid',()=>{
  const {state}=setup();
  const d={d:'2026-12-17',list:[]};
  assert.equal(state.usableEventFeed({days:[]}),false);
  assert.equal(state.usableEventFeed({days:[d,d]}),false);
  assert.equal(state.usableEventFeed({days:[{...d,d:'2026-02-29'}]}),false);
  assert.equal(state.usableEventFeed({days:[{...d,list:[{v:'A',s:{}}]}]}),false);
  assert.equal(state.usableEventFeed({days:[d]}),true);
  assert.equal(state.usableEventFeed(JSON.parse(read('data/events.json'))),true);
});
test('scan values must be usable numbers and malformed times cannot be selected',()=>{
  const {state}=setup();
  const rows=state.nippoParsedRows({rows_json:JSON.stringify([
    {dep:'',fare:''},{dep:25.5,fare:'900',time:'01:30'},{dep:26.5,fare:'1,000',time:'01:90'},
    {dep:36,fare:1.1},{dep:24,fare:null},{dep:20,fare:false}
  ])});
  assert.equal(rows.length,6);
  assert.deepEqual(Array.from(rows,r=>[r.dep,r.fare]),[[null,null],[25.5,900],[null,null],[null,null],[24,null],[20,null]]);
});
test('transient report failures use only one bounded read retry and recover on reconnect',()=>{
  const {state:s,timers,retries}=setup();
  for(const ms of [45000,90000,180000,300000,300000]){
    s.nippoState='error';s.nippoWireLoad();s.nippoWireLoad();
    assert.equal(timers.size,1);const [job]=timers.values();assert.equal(job.ms,ms);job.fn();
  }
  assert.equal(retries(),5);
  s.nippoState='ready';s.nippoWireLoad();s.nippoState='error';s.nippoWireLoad();
  assert.equal([...timers.values()][0].ms,45000);
  s.document.hidden=true;s.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(timers.size,0);
  s.document.hidden=false;s.window.dispatchEvent(new Event('online'));
  assert.equal(retries(),6);
});
test('no retry while other accounts, unrelated pages or permission and schema errors are active',()=>{
  for(const props of [{tab:'map'},{nippoBusy:true},{nippoOwner:'someone'}, {code:'42501'},{code:'42P01'}]){
    const {state:s,timers,retries}=setup();
    Object.assign(s,props);if(props.code)s.nippoProblem=s.nippoLoadMessage(props);
    s.nippoWireLoad();s.window.dispatchEvent(new Event('online'));
    assert.equal(retries(),0);assert.equal(timers.size,0);
  }
});
