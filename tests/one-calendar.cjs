'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {parse,collect,yearOf}=require('../web/lib/one-calendar.cjs');
const handler=require('../web/api/one-calendar.js');
const site='https://onetoone-jp.com/schedule.php';
const calendar=(...events)=>'BEGIN:VCALENDAR\r\n'+events.join('\r\n')+'\r\nEND:VCALENDAR\r\n';
function event(desc,options={}) {
  return ['BEGIN:VEVENT','DTSTART:'+(options.start||'20270107'),'DTEND:'+(options.end||'20270112'),
    'SUMMARY:'+(options.name||'公開演目'),'LOCATION:'+(options.venue||'Asueアリーナ大阪\\, 大阪府大阪市'),
    'DESCRIPTION:'+desc,options.extra||'','END:VEVENT'].join('\r\n');
}
const a=event('搬入日：7日（木）・8日（金）\\n公演日：9日（土）～10日（日）\\n搬出日：11日（月）');
const html='<iframe src="https://www.google.com/calendar/embed?src=excluded%40gmail.com'+
  [0,1,2,3,4,4].map(i=>'&amp;src=group'+i+'%40group.calendar.google.com').join('')+'"></iframe>'+
  '<iframe src="https://fake.invalid/calendar/embed?src=fake%40group.calendar.google.com"></iframe>';
test('Daily role dates, not the last show, determine loading and strike',()=>{
  const data=parse(calendar(a),2027);
  assert.equal(data.partial,false);
  assert.deepEqual(data.rows.map(x=>[x.date.slice(-2),x.kind]),[['07','setup'],['08','setup'],['09','show'],['10','show'],['11','strike']]);
  assert.ok(data.rows.every(x=>!x.start&&!x.end&&x.area==='大阪'&&x.venue==='Asueアリーナ大阪'));
  const b=event('搬入日：7日\\n公演日：8日～11日\\n休演日：9日');
  const shows=parse(calendar(b),2027).rows;
  assert.deepEqual(shows.map(x=>x.date.slice(-2)),['07','08','10','11']);
  assert.ok(!shows.some(x=>x.kind==='strike'));
});
test('JST boundaries, folded lines, year rollover and leap day',()=>{
  assert.equal(yearOf(Date.parse('2026-12-31T15:00:00Z')),2027);
  const b=event('準備日：12月31日\\n試合日：1月1日～\r\n 3日',{start:'20261231',end:'20270104',venue:'神戸国際会館'});
  assert.equal(parse(calendar(b),2026).rows[0].kind,'setup');
  const rows=parse(calendar(b),2027).rows;
  assert.equal(rows.length,3);
  assert.ok(rows.every(x=>x.kind==='show'&&x.area==='兵庫'));
  const leap=event('本番日：29日',{start:'20280229',end:'20280301'});
  assert.equal(parse(calendar(leap),2028).rows[0].date,'2028-02-29');
  assert.equal(parse(calendar(leap),2027).rows.length,0);
});
test('Explicit times only. No synthesis of a strike from a title or multi-day end',()=>{
  const b=event('搬出日：11日 22:30～02:00\\n公演日：11日');
  const rows=parse(calendar(b),2027).rows;
  assert.equal(rows.length,2);
  assert.deepEqual(rows.map(x=>x.start),['22:30',null]);
  assert.equal(rows[0].end,'02:00');
  assert.ok(parse(calendar(event('')) ,2027).rows.every(x=>x.kind==='other'));
  assert.equal(parse(calendar(event('搬出日：31日')),2027).partial,true);
});
test('Private, cancelled and unsupported recurring events are not published',()=>{
  const body=calendar(...['CLASS:PRIVATE','CLASS:CONFIDENTIAL','STATUS:CANCELLED','RRULE:FREQ=YEARLY'].map(extra=>event('公演日：8日',{extra})),
    event('公演日：8日',{venue:'担当者名'}),event('公演日：8日',{name:'連絡先'}));
  assert.equal(parse(body,2027).rows.length,0);
  assert.throws(()=>parse('<html>Login</html>',2027));
});
test('Deduplication, ignored personal calendars and distinction between unavailable and empty',async()=>{
  const mock=async(url,options)=>{
    assert.equal(options.credentials,'omit');
    if (url===site) return new Response(html);
    assert.match(url,/^https:\/\/calendar\.google\.com\/calendar\/ical\/group[0-4]%40group\.calendar\.google\.com\/public\/basic\.ics$/);
    return new Response(calendar(a));
  };
  const d=await collect({year:2027,fetcher:mock});
  assert.deepEqual([d.state,d.loaded,d.expected,d.rows.length],['ok',5,5,5]);
  assert.ok(!JSON.stringify(d).includes('group.calendar'));
  assert.equal((await collect({year:2026,fetcher:mock})).state,'empty');
  const bad=await collect({year:2027,fetcher:(u,s)=>u.includes('group1')?new Response('error'):mock(u,s)});
  assert.deepEqual([bad.state,bad.loaded],['partial',4]);
  assert.equal((await collect({year:2027,fetcher:()=>new Response('invalid')})).state,'error');
});
test('API rejects other methods and invalid year input before requesting calendars',async()=>{
  const out={setHeader(){},status(s){this.code=s;return this},end(){},json(){}};
  await handler({method:'POST'},out);
  assert.equal(out.code,405);
  for (const year of ['1911','2099','http://fake.invalid',['2027']]) {
    await handler({method:'GET',query:{year}},out);
    assert.equal(out.code,400);
  }
});
