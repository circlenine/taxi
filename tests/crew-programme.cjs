'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {collectCrew, parseCrew} = require('../web/lib/crew-programme.cjs');
const now = Date.parse('2027-01-02T00:10:00+09:00');
const site = 'https://onetoone-jp.com/schedule.php';
const calendar = (...entries) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...entries, 'END:VCALENDAR', ''].join('\r\n');
const job = ({name='模擬演奏会', venue='大阪城ホール', desc='公演日：３日（日）',
  from=';VALUE=DATE:20270102', to=';VALUE=DATE:20270104', extra=''} = {}) =>
  ['BEGIN:VEVENT', 'DTSTART' + from, 'DTEND' + to, 'SUMMARY:' + name,
    'LOCATION:' + venue, 'DESCRIPTION:' + desc, extra, 'END:VEVENT'].join('\r\n');
const rows = (...jobs) => parseCrew(calendar(...jobs), now).rows;

test('the final show is a candidate, not a confirmation or a crew time', () => {
  const both = rows(job({desc:'搬入日：２日（土）<br>公演日：２日（土）・\\n３日（日）'.replace('\\n','\r\n ') +
    '\\n公演時間:18:00～20:00'}));
  assert.equal(both.length, 2);
  assert.deepEqual(both.map(r => [r.date, r.kind, r.what]), [
    ['2027-01-02','hanyu','搬入'], ['2027-01-03','barashi','搬出候補（公演最終日）']
  ]);
  for (const r of both) {
    assert.deepEqual([r.at,r.time,r.start,r.end], [null,null,null,null]);
    assert.equal(r.url, site);
  }
});
test('explicit dated dismantling outranks the final show and keeps its own times', () => {
  const [row] = rows(job({desc:'公演日：2日(土)\\n搬出日：3日(日) ２１：１５～２３：３０'}));
  assert.deepEqual(row, {venue:'大阪城ホール', name:'模擬演奏会', date:'2027-01-03', kind:'barashi',
    what:'搬出', url:site, start:'21:15',end:'23:30', time:'21:15', at:Date.parse('2027-01-03T21:15:00+09:00')});
  assert.equal(rows(job({desc:'本番日：2日\\nバラシなし'})).length, 0);
  assert.equal(rows(job({desc:'公演日：2日<br>搬出日：未定'})).length, 0);
});
test('month rollover, old label order and exclusive all-day end', () => {
  const src = job({desc:'搬入日:12月31日\\n本番日:1月1日〜3日', from:':20261231'});
  assert.deepEqual(rows(src).map(r => r.date), ['2027-01-03']);
  assert.deepEqual(rows(job({desc:'2日(土):搬入\\n3日(日):搬出'})).map(r => r.what), ['搬入','搬出']);
  assert.equal(rows(job({from:':20261230',to:':20270102',desc:'公演日：2日'})).length, 0);
  assert.equal(rows(job({desc:'公演日：1/2～1/3'}))[0].date, '2027-01-03');
});
test('JST conversion of timed teardown entries, disallow unknown timezone and generic concert times', () => {
  const timed = {name:'模擬会場の搬出', desc:'', from:':20270102T150000Z', to:':20270102T160000Z'};
  const [row] = rows(job(timed));
  assert.deepEqual([row.date,row.start,row.end], ['2027-01-03','00:00','01:00']);
  assert.equal(rows(job({...timed, from:';TZID=Europe/Paris:20270102T150000'})).length, 0);
  assert.equal(rows(job({...timed, name:'模擬演奏会'})).length, 0);
});
test('exclude cancelled, non-public, out-of-area and speculative small-venue teardown; avoid leaking contacts', () => {
  const list = rows(job({extra:'STATUS:CANCELLED'}), job({name:'開催中止'}),
    job({extra:'CLASS:PRIVATE'}), job({venue:'Zepp,京都府京都市'}),
    job({venue:'小ホール、大阪府大阪市'}), job({name:'担当者:internal@example.invalid'}),
    job({venue:'小ホール\\,大阪市', desc:'設営日：2日\\n連絡先:internal@example.invalid'}));
  assert.equal(list.length, 1);
  assert.equal(list[0].kind,'hanyu');
  assert.equal(list[0].venue,'小ホール');
  assert.doesNotMatch(JSON.stringify(list), /internal|連絡先|大阪市/);
});

function page(n = 5) {
  const ids = Array.from({length:n}, (_,i) => 'src=synthetic' + i + '%40group.calendar.google.com');
  const good = '<iframe src="https://www.google.com/calendar/embed?ctz=Asia%2FTokyo&amp;' + ids.join('&amp;') +
    '&amp;src=personal%40example.invalid&amp;src=ja%23holiday%40group.v.calendar.google.com"></iframe>';
  return good + good + '<iframe src="https://other.invalid/calendar/embed?src=ignored%40group.calendar.google.com"></iframe>';
}
async function mock(responses, html = page()) {
  const calls = [];
  const result = await collectCrew({now, fetcher:async (url,opts) => {
    calls.push({url,opts});
    if (url === site) return new Response(html);
    const value = responses[calls.length-2] ?? calendar();
    if (value === false) return new Response('', {status:503});
    return new Response(value);
  }});
  return {result,calls};
}
test('only unique public group feeds are fetched, not personal, holiday or injected URLs', async () => {
  const data = calendar(job());
  const {calls, result} = await mock([data, data]);
  assert.equal(calls.length, 6);
  assert.equal(calls[0].url, site);
  calls.slice(1).forEach(({url,opts}) => {
    assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/ical\/synthetic\d%40group\.calendar\.google\.com\/public\/basic\.ics$/);
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.referrerPolicy, 'no-referrer');
  });
  assert.deepEqual(result.sources,[{venue:'ワントゥワン',url:site,state:'ok',count:1}]);
  assert.equal(result.rows.length, 1);
  assert.doesNotMatch(JSON.stringify(result), /synthetic|calendar\.google\.com|personal|ignored/);
});
test('mixed success keeps verified rows, distinguishes empty, uncertain and failed sources', async () => {
  const partial = (await mock([calendar(job()),false])).result;
  assert.equal(partial.rows.length, 1);
  assert.equal(partial.sources[0].state, 'unconfirmed');
  assert.equal((await mock([])).result.sources[0].state,'empty');
  assert.equal((await mock([], page(4))).result.sources[0].state,'unconfirmed');
  assert.equal((await mock([], '<html>unrecognised</html>')).result.sources[0].state,'unconfirmed');
  assert.equal((await mock([calendar(job({desc:'詳細未定'}))])).result.sources[0].state,'unconfirmed');
  assert.equal((await mock([calendar(job({from:':20250101',to:':20250102'}))])).result.sources[0].state,'unconfirmed');
  assert.equal((await mock(Array(5).fill('<html>failure</html>'))).result.sources[0].state,'error');
  const failed = await collectCrew({now,fetcher:async()=>{throw new Error('fixture');}});
  assert.equal(failed.sources[0].state, 'error');
  assert.deepEqual(failed.rows,[]);
});
test('inconsistent published times are cleared rather than silently picking one feed', async () => {
  const {result} = await mock(['21:15','22:00'].map(t => calendar(job({desc:'撤去日：3日 ' + t + '〜23:30'}))));
  assert.equal(result.rows.length,1);
  assert.equal(result.sources[0].state,'unconfirmed');
  assert.equal(result.rows[0].what,'搬出');
  assert.equal(result.rows[0].at,null);
  assert.equal(result.rows[0].time,null);
});
test('seven Japanese civil days and an optional shorter collection window', () => {
  const data = calendar(job({from:':20270108', to:':20270109', desc:'撤去日:8日'}),
    job({from:':20270109', to:':20270110', desc:'搬入日:9日'}));
  const full = parseCrew(data, now, 7).rows;
  assert.equal(full.length, 1);
  assert.equal(full[0].date,'2027-01-08');
  assert.deepEqual(parseCrew(data, now, 2).rows,[]);
});
test('a performance or check-in time cannot become a crew release time', () => {
  for (const label of ['集合','公演時間','終演','受付']) {
    const [row] = rows(job({desc:'搬出日:3日 ' + label + ':18:00〜20:00'}));
    assert.equal(row.what,'搬出');
    assert.deepEqual([row.start,row.end,row.time,row.at],[null,null,null,null]);
  }
});

test('explicit crew work at a smaller Osaka venue remains visible',()=>{
  const result=rows(job({venue:'小ホール、大阪市',desc:'搬出日：3日(日) 20:00〜21:00'}));
  assert.equal(result.length,1);
  assert.equal(result[0].what,'搬出');
  assert.equal(result[0].end,'21:00');
});
