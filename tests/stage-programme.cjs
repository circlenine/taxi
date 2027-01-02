'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {collectStages} = require('../web/lib/stage-programme.cjs');
const J = 'https://janusosaka.com/schedule/';
const H = 'https://www.hanjotei.jp/performances/';
const C = 'https://www.cerezo.jp/matches/';
const january = J + '2027-01/';
const instant = value => Date.parse(value + ':00+09:00');
const now = instant('2027-01-02T00:01');

// Synthetic schedules only. Requests stay in-memory, including failures and month changes.
async function run(pages, time = now) {
  const calls = [];
  const result = await collectStages({now:time,fetcher:async (url,options) => {
    calls.push({url,options});
    const p = pages[url];
    if (p == null) return new Response(null,{status:503});
    return typeof p === 'string' ? new Response(p,{headers:{'Content-Type':'text/html; charset=utf-8'}}) : p;
  }});
  for (const {url,options} of calls) {
    assert.ok([H,C].includes(url) || (url.startsWith(J) && /^20\d\d-\d\d\/$/.test(url.slice(J.length))));
    assert.equal(options.redirect,'error');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.ok(options.signal instanceof AbortSignal);
  }
  return {...result,urls:calls.map(c => c.url)};
}
function calendar(content, month = '2027/01') {
  return '<title>' + month + ' | Music Club JANUS</title>' + content;
}
function show(day, title, start) {
  return '<article class="c-scheduleList"><div>' + day + '</div><div class="c-scheduleList__head--title">' +
    title + '</div><div class="c-scheduleList__head--act">出演者一覧</div><dt>OPEN/START</dt><dd>13:15 / ' +
    start + '</dd><dt>TICKET</dt><dd>販売開始 09:00</dd><a href="https://other.example/">予約</a></article>';
}
function theatre(content, year = '2027') {
  return '<span class="month_data" data-year="' + year + '" data-month="1" data-zone="day">今月</span>' +
    '<div class="day_price"><p>13:00開演（開場は12:30）～15:10頃終演</p></div>' + content;
}
function matinee(date, name, text = '') {
  return '<div class="performances_box row"><div class="date"><span>昼</span><span><i>1</i>月' +
    date + '</span></div><div><h3>' + name + '</h3><p>' + text + '</p></div></div>';
}
const season = '<h2><span>SCHEDULE / RESULT</span></h2>';
function game(id, day, options = {}) {
  const {home = 'HOME', venue = 'YANMAR HANASAKA STADIUM', score = '-', opponent = '架空クラブ',
    time = '14:00', link = '/matches/result/' + id + '/'} = options;
  return '<header><span>' + home + '</span><span>' + venue + '</span></header><p>第1節</p><span>' +
    day + '</span><p>' + time + '</p><p>セレッソ大阪</p><p>' + score + '</p><p>' + opponent +
    '</p><a href="' + link + '">試合情報</a>';
}

test('JST seven civil dates include the last day, no ticket sales, doors, cancelled or duplicate slots', async () => {
  const slot = show('01/<b>02</b> SAT','試験公演 A &amp; B','１４：５５');
  const {rows,urls,sources} = await run({[january]:calendar(slot + slot +
    show('01/01 FRI','前日','15:00') + show('01/02 SAT','中止','18:00') +
    show('01/02 SAT','試験公演 A &amp; B','18:20') + show('01/08 FRI','最終日','未定') +
    show('01/09 SAT','翌週','15:00') + '<script>' + show('01/03 SUN','広告','21:00') + '</script>')});
  assert.equal(urls.length,3);
  assert.deepEqual(rows.map(r=>[r.date,r.start,r.time,r.what]),[
    ['2027-01-02','14:55','14:55','開演'],['2027-01-02','18:20','18:20','開演'],
    ['2027-01-08',null,null,'時刻未確認']]);
  assert.equal(rows[0].name,'試験公演 A & B');
  assert.equal(rows[0].at,instant('2027-01-02T14:55'));
  assert.equal(rows[2].at,null);
  assert.ok(rows.every(r=>r.kind==='event' && r.end===null && r.url===january && r.venue==='Music Club JANUS'));
  assert.deepEqual(sources.map(s=>[s.state,s.count]),[['ok',3],['error',0],['error',0]]);
});
test('new year has two month requests, verified against page title and weekday', async () => {
  const december = J+'2026-12/';
  const pages = {[december]:calendar(show('12/31 THU','年末公演','17:00'),'2026/12'),
    [january]:calendar(show('01/01 FRI','初日','18:00') + show('01/03 MON','曜日不一致','16:00'))};
  const when = new Date('2026-12-30T15:00:00Z');
  const {rows,urls,sources} = await run(pages,when);
  assert.deepEqual(urls.sort(),[december,january,H,C].sort());
  assert.deepEqual(rows.map(r=>r.date),['2026-12-31','2027-01-01']);
  assert.equal(sources.find(s=>s.url===january).state,'unconfirmed');
  const stale = await run({[january]:calendar(show('01/04 MON','年違い','16:00'),'2026/01')});
  assert.equal(stale.rows.length,0);
  assert.equal(stale.sources[0].state,'unconfirmed');
});
test('regular matinees use published standard start only, special show details override, approximate ends omitted',async()=>{
  const programme = matinee('2日（土）','昼席：番組案内','出演者一覧') +
    matinee('3日（日）','記念公演','開演：午後２時半（1時開場） 当日券あり') +
    matinee('4日（月）','追加公演','開場 12:00）') +
    matinee('5日（火）','中止公演','開演 11:00') +
    matinee('6日（水）','特別席','開演：午前11時30分') +
    matinee('7日（木）','昼席：番組案内','開演時間未定');
  const {rows,sources} = await run({[H]:theatre(programme)});
  assert.deepEqual(rows.map(x=>x.start),['13:00','14:30',null,'11:30',null]);
  assert.ok(rows.every(r=>r.end===null && r.url===H && r.venue==='天満天神繁昌亭'));
  assert.equal(sources.find(s=>s.url===H).state,'ok');
  assert.doesNotMatch(JSON.stringify(rows),/出演者一覧|当日券/);
  const wrong = await run({[H]:theatre(programme,'2026')});
  assert.equal(wrong.rows.length,0);
  assert.equal(wrong.sources.find(s=>s.url===H).state,'unconfirmed');
});
test('only future or unscored Osaka home fixtures, matching year and stadium, use the canonical club URL',async()=>{
  const games = game('2027010201','1.2土') + season + game('2027010201','1.2土',{venue:'ヤンマースタジアム長居'}) +
    game('20270103','1.3日',{home:'AWAY'}) + game('20270104','1.4月',{venue:'遠征競技場'}) +
    game('20270105','1.5火',{score:'1 - 0'}) + game('20270106','1.6水',{opponent:'延期'}) +
    game('20270107','1.7木',{time:'未定'}) + game('20270108','1.8金',{time:'19:30'});
  const {rows,sources} = await run({[C]:games});
  assert.deepEqual(rows.map(x=>[x.venue,x.date,x.start]),[
    ['ヤンマースタジアム長居','2027-01-02','14:00'],
    ['YANMAR HANASAKA STADIUM','2027-01-07',null],
    ['YANMAR HANASAKA STADIUM','2027-01-08','19:30']]);
  assert.ok(rows.every(r=>r.end===null && r.name==='セレッソ大阪 vs 架空クラブ'));
  assert.equal(rows[0].url,C+'result/2027010201/');
  assert.equal(rows[0].what,'試合開始');
  assert.equal(sources.find(s=>s.url===C).state,'ok');
});
test('bad fixture ID and off-site results cannot supply a date, href or opponent',async()=>{
  const {rows,sources} = await run({[C]:season + game('20270102','1.3日') +
    game('20270103','1.3日',{link:'https://other.example/matches/result/2027010309/'})});
  assert.deepEqual(rows,[]);
  assert.equal(sources.find(s=>s.url===C).state,'unconfirmed');
});
test('missing markup, a valid schedule outside the window, and failed download are distinct',async()=>{
  const {rows,sources} = await run({[january]:'<html>構成変更</html>',
    [C]:season + game('20270110','1.10日'),[H]:new Response('{}',{headers:{'Content-Type':'application/json'}})});
  assert.deepEqual(rows,[]);
  assert.deepEqual(sources.map(s=>s.state),['unconfirmed','error','empty']);
  const large = await run({[H]:new Response('x'.repeat(1500001),{headers:{'Content-Type':'text/html'}})});
  assert.equal(large.sources.find(s=>s.url===H).state,'error');
});
test('a failed source leaves other venues ordered by Japanese time',async()=>{
  const {rows,sources} = await run({[january]:calendar(show('01/03 SUN','事実のみ','18:45')),
    [H]:theatre(matinee('3日（日）','昼席：番組案内'))});
  assert.deepEqual(rows.map(r=>r.start),['13:00','18:45']);
  assert.equal(sources.reduce((n,s)=>n+s.count,0),rows.length);
});
