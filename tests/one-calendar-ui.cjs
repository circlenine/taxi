'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parse,selection,dateKey,normalize}=require('../web/one-calendar.js');
const now=Date.parse('2027-01-02T12:00:00+09:00');
const row=(date,kind,venue,area='大阪',name='ＡＢＣ')=>({date:'2027-'+date,venue,name,kind,start:null,end:null,area});
const raw={year:2027,state:'ok',loaded:5,expected:5,asOf:now,rows:[
  row('04-04','other','大阪城ホール'),
  row('01-02','setup','京セラドーム大阪'),
  row('01-03','show','インテックス大阪'),
  row('01-02','strike','大阪城ホール'),
  row('01-02','strike','京セラドーム大阪'),
  row('01-05','strike','神戸国際会館','兵庫')
]};
const view=options=>selection(parse(raw,2027,now).rows,{area:'大阪',kind:'',query:'',...options});
test('Annual cards count distinct dates, preserving multiple roles within a day',()=>{
  const {months,byDay}=view();
  assert.equal(months.length,12);
  assert.deepEqual(months[0],{dates:2,strikes:1});
  assert.deepEqual(months[1],{dates:0,strikes:0});
  assert.deepEqual(months[3],{dates:1,strikes:0});
  assert.deepEqual([...byDay.keys()],['2027-01-02','2027-01-03','2027-04-04']);
  assert.deepEqual(byDay.get('2027-01-02').map(r=>r.kind),['strike','strike','setup']);
  assert.equal(view({area:''}).months[0].strikes,2);
});
test('Region, role and multiple terms combine including alternate venue names',()=>{
  assert.equal(view({query:'大阪ドーム abc',kind:'strike'}).byDay.get('2027-01-02').length,1);
  assert.equal(view({query:'いんてっくす　ＡbＣ'}).byDay.size,1);
  assert.equal(view({area:'兵庫',kind:'show'}).byDay.size,0);
  assert.equal(normalize('大阪城HALL'),normalize('城ホール'));
  assert.equal(view({query:'INTEX',kind:'strike'}).byDay.size,0);
});
test('Midnight in Japan determines the calendar date, independent of 16:00',()=>{
  assert.equal(dateKey(Date.parse('2027-12-31T15:00Z')),'2028-01-01');
  assert.equal(dateKey(Date.parse('2028-02-29T14:59:59Z')),'2028-02-29');
  assert.equal(dateKey(Date.parse('2028-02-29T15:00Z')),'2028-03-01');
});
test('Error, partially parsed, and unlisted schedules have separate states',()=>{
  for(const change of [{loaded:0},{state:'error'},{year:2028},{asOf:now+3600000},
    {rows:[row('02-29','show','大阪')]},{rows:[row('04-01','guess','大阪')]},{rows:[]}]){
    assert.throws(()=>parse({...raw,...change},2027,now));
  }
  assert.equal(parse({...raw,state:'partial'},2027,now).partial,true);
  assert.equal(parse({...raw,loaded:4},2027,now).partial,true);
  assert.equal(parse({...raw,state:'empty',rows:[]},2027,now).rows.length,0);
});
