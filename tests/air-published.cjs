'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const now = Date.parse('2027-01-02T17:10:00+09:00');
const venue='公開ホール', name='公演', url='https://example.org/programme';
const row={date:'2027-01-02',kind:'event',venue,name,url,start:'17:30',end:'18:30',what:'開演'};
async function setup(options = {}, rows = [], local = {}){
  const window = {...options};
  class Clock extends Date { static now(){return now} }
  const context = vm.createContext({window, Date:Clock,URL,AbortController,setTimeout,clearTimeout,setInterval(){},
    document:{querySelector(){return null},addEventListener(){}},
    fetch:async url=>{
      assert.equal(url,'/api/osaka-programme');
      return {ok:true,json:async()=>({asOf:now,rows,sources:[]})};
    },evData:null,evReadFailed:false,records:[],lastRideLoad:0,...local});
  for(const file of ['road-guide','programme','air-desk']){
    vm.runInContext(readFileSync(path.join(__dirname,'..','web',file+'.js'),'utf8'),context);
  }
  await window.TNProgramme.refresh(now);
  return {window,context,desk:window.TNAirDesk};
}
test('Only original public programme entries qualify, and private fields cannot enter narration', async()=>{
  const {desk}=await setup({},[{...row,contact:'private',r:'private',user_id:'private'}]);
  const event=desk.director()(now), script=desk.publicSpeech(event);
  assert.equal(event.kind,'event');
  assert.match(script,/公開ホール。公演。開演は1月2日 17時30分.*18時30分/);
  assert.doesNotMatch(script,/private|https/);
  assert.equal(desk.publicSpeech({...event}),'');
  event.speech='private';event.detail='private';
  assert.equal(desk.publicSpeech(event),script);
  for(const kind of ['road','event','hot','tally','status']){
    assert.equal(desk.publicSpeech({kind,verified:true,official:true,url,speech:'private'}),'');
  }
});
test('Legacy schedule, estimated end, handwritten names and local additions stay on device', async()=>{
  const entry={v:venue,t:name,u:url,k:'event',s:'17:30',e:'19:05',g:false};
  const {window,context,desk}=await setup({},[{...row,end:''}]);
  context.evForDate=d=>window.TNProgramme.merge(d,d===row.date?{list:[entry]}:null,'2027-01-02 17:09');
  const combined=desk.director()(now);
  assert.equal(combined.kind,'event');
  assert.match(combined.speech,/19時5分/);
  assert.equal(desk.publicSpeech(combined),'');
  const {desk:legacy}=await setup({},[],{evData:{at:'2027-01-02 17:05',days:[{d:row.date,list:[{...entry,g:true,t:'private'}]}]}});
  const card=legacy.director()(now);
  assert.equal(card.kind,'event');
  assert.equal(legacy.publicSpeech(card),'');
  assert.equal(legacy.publicSpeech(legacy.director()(now+86400000)),'');
});
test('Original sourced road guide works both directly and through the carousel',async()=>{
  const road={id:'example',from:now-1000,until:now+3600000,title:'試験橋',detail:'東側は通行止め。',
    start:'01/02 17:10',end:'01/02 18:10',publisher:'道路管理者',original:url,url,special:true};
  const {window,desk}=await setup({TNRoad51:{active:()=>[road],today:()=>[road],upcoming:()=>[]}});
  const direct=window.TNRoadGuide.cards(now)[0];
  const script=desk.publicSpeech(direct);
  assert.match(script,/試験橋.*通行止め/);
  assert.equal(desk.publicSpeech(desk.director()(now)),script);
  assert.equal(desk.publicSpeech({...direct,detail:'private'}),'');
  road.original='';
  assert.equal(desk.publicSpeech(desk.director()(now)),'');
});
