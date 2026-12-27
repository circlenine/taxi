'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:fs').readFileSync(__dirname+'/../web/road51.js','utf8');
const jst=value=>Date.parse(value+'+09:00');
function boot(when='2026-12-27T12:00'){
  const handlers={},events=[];
  const addEventListener=(name,f)=>handlers[name]=f;
  const window={addEventListener,dispatchEvent:e=>events.push(e.type)};
  const document={addEventListener,hidden:false};
  let now=jst(when),timer;
  class Clock extends Date {static now(){return now}}
  vm.runInNewContext(source,{window,document,Date:Clock,Event,
    setTimeout:(f,delay)=>timer={f,delay}, clearTimeout:()=>timer=null});
  return {road:window.TNRoad51,handlers,events,document,get timer(){return timer},
    move(when){now=jst(when)}};
}
const find=(rows,keyword)=>rows.find(r=>r.title.includes(keyword));
test('2026/12/27 大阪市の公表予定と今後48時間の予定を区別する',()=>{
  const {road}=boot();
  const rows=road.active(),next=road.upcoming();
  assert.deepEqual(Array.from(rows,r=>r.title),['端建蔵橋 通行止め','十三バイパス 北行き']);
  assert.equal(next.length,1);
  assert.equal(next[0].title,'新御堂筋 北行き');
  assert.equal(next[0].start,'12/28 22:00');
  assert.equal(next[0].end,'12/29 06:00');
  for(const row of [...rows,...next]){
    for(const key of ['title','detail','url','start','end'])assert(row[key].trim());
    assert.equal(new URL(row.url).hostname,'www.city.osaka.lg.jp');
    assert(!/事故|積雪|解除済み/.test(row.title+row.detail));
  }
  assert(road.links.some(link=>link.url==='https://www.jartic.or.jp/'));
  assert(road.links.some(link=>new URL(link.url).hostname==='www.hanshin-exp.co.jp'));
});
test('新御堂筋の指定夜のみ。午前0時をまたぎ、翌朝6時に消える',()=>{
  const {road}=boot();
  for(const night of ['2026-12-25','2026-12-26','2026-12-28','2027-01-06','2027-01-07','2027-01-08','2027-01-09']){
    const start=Date.parse(night+'T13:00Z'),end=start+8*3600000;
    for(const now of [start,end-1])assert(find(road.active(now),'新御堂筋'));
    for(const now of [start-1,end])assert(!find(road.active(now),'新御堂筋'));
  }
  for(const night of ['2026-12-27','2026-12-29','2027-01-05','2027-01-10','2027-12-28']){
    assert(!find(road.active(jst(night+'T22:00')),'新御堂筋'));
  }
});
test('駐車場閉鎖・各大会・工事の終了時刻を過ぎたら表示しない',()=>{
  const {road}=boot();
  for(const [keyword,begin,end] of [
    ['住吉大社','2026-12-31T00:00','2027-01-04T00:00'],
    ['ハーフ','2027-01-31T11:20','2027-01-31T15:40'],
    ['大阪マラソン','2027-02-28T07:15','2027-02-28T16:35'],
    ['端建蔵橋','2022-09-15T22:00','2030-04-01T00:00'],
    ['十三バイパス','2023-06-05T00:00','2030-10-01T00:00']
  ]){
    const start=jst(begin),until=jst(end);
    assert(!find(road.active(start-1),keyword));
    assert(!find(road.upcoming(start-48*3600000-1),keyword));
    assert(find(road.upcoming(start-48*3600000),keyword));
    assert(!find(road.upcoming(start),keyword));
    assert(find(road.active(start),keyword));
    assert(find(road.active(until-1),keyword));
    assert(!find(road.active(until),keyword));
  }
  assert.equal(road.active(jst('2031-01-01T00:00')).length,0);
  assert.equal(road.active(NaN).length,0);
});
test('画面復帰と掲載時間の境界でだけ一覧の変更を通知する',()=>{
  const box=boot('2026-12-27T05:59');
  assert.deepEqual(box.events,['tn-road51']);
  assert.equal(box.timer.delay,60000);
  box.move('2026-12-27T06:00');box.timer.f();
  assert.equal(box.events.length,2);
  box.handlers.pageshow();
  assert.equal(box.events.length,2);
  box.document.hidden=true;box.handlers.visibilitychange();
  assert.equal(box.timer,null);
  box.move('2026-12-28T23:00');
  box.document.hidden=false;box.handlers.visibilitychange();
  assert.equal(box.events.length,3);
  assert.equal(box.timer.delay,3600000);
  box.move('2026-12-29T00:00');box.timer.f();
  assert(find(box.road.upcoming(),'住吉大社'));
  assert.equal(box.events.length,4);
  assert.equal(box.timer.delay,6*3600000);
  box.move('2031-01-01T12:00');box.handlers.pageshow();
  assert.equal(box.events.length,5);
  assert.equal(box.timer,null);
});
