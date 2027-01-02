'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {collectVenues} = require('../web/lib/venue-programme.cjs');
const h = 'https://www.newotani.co.jp/osaka/event/';
const r = 'https://www.rihga.co.jp/osaka/event/';
const i = 'https://www.intex-osaka.com/jp/';
const g = 'https://www.gco.co.jp/event/';
const f = 'https://www.festivalhall.jp/events/';
const t = s => Date.parse('2027-' + s + ':00+09:00');
const anchor = (url, name) => '<a href="'+url+'">'+name+'</a>';
function run(pages, {now=t('01-02T16:30'),days=7}={}) {
  return collectVenues({now,days,fetcher:async (url,opt) => {
    assert.equal(opt.redirect,'error');
    assert.equal(opt.credentials,'omit');
    if (!(url in pages)) return new Response('', {status:404});
    const value = pages[url];
    if (value instanceof Response) return value;
    return new Response(value, {headers:{'Content-Type':'text/html;charset=UTF-8'}});
  }});
}
// Minimal public schedule shapes. No chat, attendee identifiers or ride records.
const rihga = '<title>新春バイキング｜催事</title><th>開催日</th><td>2027年1月1日（金・祝）・2日（土）</td>'+
 '<th>料金</th><td>別掲</td><th>時間</th><td>1部 12：00～14：00（受付時間 11：00～）<br>2部 17：00～19：00（受付時間 15：30～）</td><th>会場</th>宴会場 お問い合わせ 10:00～17:00';
const otani = '<title>新春ビュッフェ | 大阪</title><h3>開催期間</h3>2027/1/1（元日）・2（土）'+
 '<h3>時間</h3>ランチ 11:30～14:30（最終入場 12:45）<br>ディナー 17:00～／19:30～※2部制 ≪各100分制≫<h3>会場</h3>宴会場';
test('hotel dates, explicit closing, no calculated cutoff and no reception times', async () => {
  const cards = [
    {publish_period:'2026年10月13日(火)14:00 ～ 2027年1月3日(日)00:00',text_contents:[anchor(r+'newyear2027/','イベント')]},
    {publish_period:'2027年1月3日(日)09:00 ～ 2027年2月3日(水)00:00',text_contents:[anchor(r+'unpublished/','未公開')]},
    {is_edit_preview_page:true,text_contents:[anchor(r+'preview/','仮')]}
  ];
  const pages = {[r]:'<script type="application/json">'+JSON.stringify({media_objects:cards})+'</script>',[r+'newyear2027/']:rihga,
    [h]:anchor('gournergy/','新春ビュッフェ'), [h+'gournergy/']:otani};
  const {rows,sources} = await run(pages);
  assert.equal(rows.length,3);
  assert.ok(rows.every(a=>a.kind==='hotel' && a.date==='2027-01-02'));
  assert.deepEqual(rows.filter(a=>a.url.startsWith(h)).map(a=>[a.start,a.end]),[['17:00',null],['19:30',null]]);
  assert.deepEqual(rows.filter(a=>a.url.startsWith(r)).map(a=>[a.start,a.end]),[['17:00','19:00']]);
  assert.deepEqual(sources.slice(0,2).map(s=>s.state),['ok','ok']);
  const second = await run(pages,{now:t('01-02T18:00')});
  const during = second.rows.find(a=>a.url.startsWith(r));
  assert.equal(during.at,t('01-02T19:00'));
  assert.equal(during.what,'終了');
  assert.ok(!(await run(pages,{now:t('01-02T19:00')})).rows.some(a=>a.url.startsWith(r)));
});
test('show time wins over meal and door times, keep two performances, ignore ticket sales',async()=>{
  const {rows} = await run({[h]:anchor('stage/','新春')+anchor('sale/','販売期間')+anchor('stage/','再掲'),
    [h+'stage/']:'<h1>催事</h1>開催日 2027/1/3（日）<b>時間</b>【1部】受付 11:00／お食事 12:00／ショー 13:30 【2部】受付 16:00／お食事 17:00／ショー 18:30 会場 2F'});
  assert.deepEqual(rows.map(a=>a.time),['13:30','18:30']);
  assert.ok(rows.every(a=>a.what==='開演'&&a.end===null));
});
test('intex keeps civil-day hours separate from restricted staff access and ticket times',async()=>{
  const {rows} = await run({[i]:'<h3>見本市</h3>会場 3号館 開催時間 <div>2027年1月16日（土）12:00～17:00</div>2027年1月17日（日）12:00～16:00※関係者のみ10:30～12:00 料金 前売券の販売を中止する場合があります'},{now:t('01-16T15:00')});
  assert.deepEqual(rows.map(a=>[a.kind,a.date,a.start,a.end,a.time]),[
    ['event','2027-01-16','12:00','17:00','17:00'],['event','2027-01-17','12:00','16:00','12:00']]);
});
test('public Grand Cube dates never use agency phone hours, restricted events excluded',async()=>{
  const {rows} = await run({[g]:'開催月 前月へ 2027年 1月 2月 次月へ <a><span>コンサート</span>新年公演</a><th>開催日</th>01/10 SUN-01/11 MON- 参加対象 一般向け 連絡先 12:00～17:00 会議・その他 一般未公開 開催日 01/12 TUE- 参加対象 関係者（会員、招待者含む）'},{now:t('01-08T16:00')});
  assert.deepEqual(rows.map(a=>[a.date,a.at,a.time,a.name]),[['2027-01-10',null,null,'新年公演'],['2027-01-11',null,null,'新年公演']]);
});
test('festival hall month validated, distinct links and sessions, canceled slot not served',async()=>{
  const shows = '<h2>2027年1月</h2><td>2 休館</td><td><span>3</span>'+anchor('/events/6819/','新年公演')+' 開演／15:30'+
    anchor('/events/6820/','別公演')+' 開演／18:30 終演予定 20:00'+anchor('/events/6821/','中止')+' 開演／22:00</td>';
  const {rows} = await run({[f+'calendar/2027/01/']:shows});
  assert.deepEqual(rows.map(x=>[x.url,x.at,x.end]),[[f+'6819/',t('01-03T15:30'),null],[f+'6820/',t('01-03T18:30'),'20:00']]);
});
test('empty and unknown and failed are separate, malformed page cannot imply healthy source',async()=>{
  const {sources,rows} = await run({[h]:anchor('show/','催事'),[h+'show/']:'<title>来月催事</title>開催日 2027/2/28 時間 11:20 会場 X',
    [i]:'<h3>催事</h3>開催時間 未定 料金 未定', [g]:'<h1>形式変更</h1>'});
  assert.deepEqual(sources.map(s=>s.state),['empty','error','unconfirmed','unconfirmed','error']);
  assert.deepEqual(rows,[]);
});
test('no cross-domain fetching, no date coercion, no dead booking dates, body cap',async()=>{
  const pages = {[h]:anchor('https://example.invalid/osaka/event/a/','催事')+anchor('bad/','催事')+anchor('big/','大きい'),
    [h+'bad/']:'<title>催事</title>開催日 2027/2/31 時間 12:30 会場 X', [h+'big/']:'a'.repeat(1600001)};
  let outbound = false;
  const result = await collectVenues({now:t('02-27T10:00'),fetcher:async url=>{
    if(url.includes('example.invalid'))outbound=true;
    return new Response(pages[url]||'',{headers:{'Content-Type':'text/html'}});
  }});
  assert.equal(outbound,false);
  assert.equal(result.sources[0].state,'error');
  assert.deepEqual(result.rows,[]);
});
test('hotel ending labels cannot create a false start and cancellation on index wins', async () => {
  const detail = '<title>定期催事</title>開催日 2027/1/3（日） 時間 ';
  const pages = {[h]:anchor('start/','催事A') + anchor('end/','催事B') + anchor('bad/','催事C') + anchor('bad/','中止'),
    [h+'start/']:detail+' 開場 16:00 開演 17:00 終演予定 19:00 会場 別館',
    [h+'end/']:detail+' 受付 17:00～17:30 終了 21:00 会場 別館',
    [h+'bad/']:detail+' 開演 12:00 会場 別館'};
  const {rows} = await run(pages);
  assert.deepEqual(rows.map(a=>[a.start,a.end,a.what]),[['17:00','19:00','開演'],[null,'21:00','終了']]);
});
test('unknown schedules neither cross-assign time to other dates nor use contact hours', async () => {
  const pages = {[h]:anchor('show/','催事A')+anchor('stage/','催事B'),
    [h+'show/']:'<title>会合</title>開催日 2027/1/3（日） お問い合わせ 営業 時間 10:00～19:00',
    [h+'stage/']:'<title>公演</title>開催日 2027/1/3（日）・4（月） 時間 3日は18:00、4日は19:00 会場 本館'};
  const {rows,sources} = await run(pages);
  assert.equal(rows.length,3);
  assert.equal(sources[0].state,'unconfirmed');
  assert.ok(rows.every(a=>a.at===null && a.end===null && a.time===null));
});
test('JST New Year rollover loads both calendars and ignores the wrong month',async()=>{
  const pages = {
    [f+'calendar/2026/12/']:'<h2>2026 年 12 月</h2><td>31 '+anchor('/events/111/','大晦日')+' 開演／23:45</td>',
    [f+'calendar/2027/01/']:'<h2>2027年1月</h2><td>1 '+anchor('/events/222/','年明け')+' 開演／00:15</td>'};
  const {rows} = await run(pages,{now:Date.parse('2026-12-31T23:30:00+09:00')});
  assert.deepEqual(rows.map(a=>a.date),['2026-12-31','2027-01-01']);
  const old = await run({[f+'calendar/2027/01/']:pages[f+'calendar/2026/12/']},{now:t('01-30T16:00')});
  assert.deepEqual(old.rows,[]);
});
test('Intex uses same-card civil badges for a single day only and never joins multiple days', async()=>{
  const cards = '<p>2027</p><p>01/10<span>SUN.</span></p><h3>展示</h3>開催時間 11:00-15:00 料金 未定'+
    '<p>2027 01/11 MON.</p><p>2027 01/12 TUE.</p><h3>催事</h3>開催時間 10:30-18:00 料金 未定';
  const {rows} = await run({[i]:cards},{now:t('01-08T17:30')});
  assert.deepEqual(rows.map(x=>[x.date,x.start,x.end]),[['2027-01-10','11:00','15:00']]);
});
test('Intex monthly fallback excludes adjacent venues and separates each final closing time',async()=>{
  const link='https://www.cosmosquare-djc.jp/eventinfo/';
  const row=(name,date,time)=>'<tr><td>'+name+'</td><td>'+date+'</td><td>'+time+'</td></tr>';
  const table=(venue,rows)=>'<table><thead><tr><th>'+venue+' 2027年1月～2月分予定表</th></tr></thead><tbody>'+rows+'</tbody></table>';
  const monthly=table('インテックス大阪',
    row('公開催事','10日（日）','11：00～15：00')+row('週末の展示会','16日（土）〜17日（日）','10:00～17:00 （最終日は16:00まで）')+
    row('曜日違い','16日（月）','11:00～15:00')+row('中止・催事','16日（土）','11:00～15:00')+row('時刻なし','17日（日）','ウェブサイト参照'))+
    table('ATC',row('別施設','10日（日）','12:00〜15:00'));
  const {rows,sources}=await run({[link]:monthly},{days:17});
  assert.deepEqual(rows.map(r=>[r.date,r.end]),[['2027-01-10','15:00'],['2027-01-16','17:00'],['2027-01-17','16:00'],['2027-01-17',null]]);
  assert.ok(rows.every(x=>x.kind==='event'&&x.url===link));
  assert.equal(sources[2].state,'unconfirmed');
  const cancel=await run({[link]:monthly,[i]:'<h3>開催中止</h3>開催時間 未定 料金 未定'},{days:17});
  assert.equal(cancel.rows.length,0);
});
