const test=require('node:test');
const assert=require('node:assert/strict');
const {select,check,endTime}=require('../web/demand.js');
const items=require('../web/data/demand-sources.json');
const at=(d,t)=>Date.parse(d+'T'+t+':00+09:00');
const d='2027-01-02',now=at(d,'19:31');
const base={v:'大阪城ホール',u:'https://www.osaka-johall.com/',d,k:'event',t:'公演',s:'18:00',e:'19:30',official:true,source:now-60000};
test('Only public, non-conflicting, recent end times are eligible',()=>{
  const list=[{k:'barasi'},{k:'hanyu'},{candidate:true},{crew:true},{conflict:true},{old:true},{g:true},{source:now+1},
    {source:now-7200000},{s:'19:30'},{ek:'終演（推定）'},{t:'公演延期'},{t:'搬出'},{e:''},{e:'99:00'},{u:'javascript:void(0)'},
    {u:'https://onetoone-jp.com/schedule.php'}];
  for(const entry of list)assert.equal(select(now,[{...base,...entry}]).length,0,JSON.stringify(entry));
  assert.equal(select(now,[base,base]).length,1);
  assert.equal(select(now,[{...base,k:'hotel'}]).length,1);
});
test('Only -20 to +180 min around the current time. Midnight follows programme dates, independent of ride cutoff',()=>{
  assert.equal(endTime(d,'01:30'),at('2027-01-03','01:30'));
  assert.equal(endTime(d,'25:30'),at('2027-01-03','01:30'));
  assert.equal(endTime(d,'07:00'),at(d,'07:00'));
  const slots=select(now,['19:10','19:11','19:35','22:31','22:32'].map(e=>({...base,e})));
  assert.deepEqual(slots.map(x=>x.at),['19:35','19:11','22:31'].map(e=>at(d,e)));
});
test('Supplemental primary sources are date-bound and duplicates collapse across source names',()=>{
  assert.equal(check(items),true);
  assert.equal(check({...items,items:[{...items.items[0],day:'2027-02-30'}]}),false);
  assert.equal(check({...items,items:[{...items.items[0],url:'data:text/html,no'}]}),false);
  assert.equal(select(at('2027-02-15','20:00'),[],items).length,0);
  const a=select(now,[{...base,v:'ユニバーサル・スタジオ・ジャパン',e:'20:00',u:'https://www.usj.co.jp/'}],items);
  assert.equal(a.filter(x=>x.at===at(d,'20:00')&&/ユニバーサル|USJ/.test(x.venue)).length,1);
});
test('A newer closing hour supersedes an initial dated notice without showing two closing times',()=>{
  const update={...base,v:'ユニバーサル・スタジオ・ジャパン',e:'21:00',ek:'閉園',u:'https://www.usj.co.jp/'};
  const list=select(now,[update],items).filter(x=>/ユニバーサル|USJ/.test(x.venue));
  assert.deepEqual(list.map(x=>x.at),[at(d,'21:00')]);
});
