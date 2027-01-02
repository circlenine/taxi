'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = file => fs.readFileSync(path.join(__dirname, '..', 'web', file), 'utf8');
const time = value => Date.parse(value + ':00+09:00');
const MIN = 60000, H = 60 * MIN;
const now = time('2027-01-20T23:30');

function init(extra = {}) {
  const window = {};
  const env = vm.createContext({
    window, warnNow:[], records:[], lastRideLoad:0, rideLoadFailed:false, evData:null,
    evReadFailed:false, bnWx:null, bnWxState:'ready', AbortController, setTimeout, clearTimeout, ...extra
  });
  const run = file => vm.runInContext(script(file), env, {filename:file});
  run('normal-days.js');
  run('air-desk.js');
  const desk = window.TNAirDesk;
  return {window, env, desk, next:desk.director(), run};
}
function check(card, kind) {
  const keys = ['kind','label','title','meta','note','line','detail','url','speech','urgent'];
  assert.equal(card.kind, kind);
  assert.deepEqual(Object.keys(card).sort(), keys.sort());
  for (const k of keys) assert.equal(typeof card[k], k === 'urgent' ? 'boolean' : 'string', k);
  assert.ok(card.speech && card.detail);
  assert.doesNotMatch(card.speech, /https?:|undefined|null|NaN|[〜℃%]|\d:\d/);
}
function feed(...list) {
  return {at:'2027-01-20 20:00', days:[{d:'2027-01-20', list}]};
}
test('missing snapshots stay silent between changes, with no fictional or stale fill-ins', () => {
  const {next, env} = init();
  const blank = next(now);
  check(blank, 'status');
  assert.equal(next(now + 40 * MIN), null);
  Object.assign(env, {records:[{date:'2027-01-20'}], lastRideLoad:now - 6 * MIN,
    bnWx:{temp:99, observedAt:now - 2 * H}, warnNow:[{name:'期限切れ', at:now - 25 * H}],
    evData:feed({v:'旧会場',s:'23:40'})});
  env.evData.at = '2027-01-17 20:00';
  const stale = next(now);
  check(stale, 'status');
  assert.match(stale.meta, /更新できません/);
  assert.doesNotMatch(JSON.stringify(stale), /99|旧会場|乗務記録 1件/);
  env.liveRides_ = {checked:now};
  check(next(now), 'count');
  env.rideLoadFailed = true;
  check(next(now, false, true), 'status');
});
test('business dates roll at 16:00 Japan time, no details of individual rides', () => {
  const t = time('2027-01-21T15:59');
  const records = ['2027-01-20','2027-01-20','2027-01-20','2027-01-21'].map((date, i) =>
    ({date, method:i === 1 ? '離脱' : '', user_id:'driver-private', note:'secret', fare:12567, place:'private'}));
  const {next, env} = init({records, lastRideLoad:t});
  const before = next(t);
  check(before, 'count');
  assert.match(before.title, /3件/);
  assert.match(before.meta, /01\/20 16:00/);
  assert.match(before.line, /離脱 1件/);
  check(next(t + MIN), 'status'); // a pre-boundary snapshot cannot confirm a new shift's count
  env.lastRideLoad += MIN;
  const after = next(t + MIN);
  assert.match(after.meta, /01\/21 16:00/);
  assert.match(after.title, /1件/);
  assert.doesNotMatch(JSON.stringify([before, after]), /private|secret|12567/);
});
test('uses the home comparison with regular dates and distinct fare and wait samples', () => {
  const records = [
    ['2027-01-04', 0.25, 15, 3500],
    ['2027-01-05', 24.25, 10, 2400],
    ['2027-01-06', 0.50, 35, 1800],
    ['2027-01-06', 0.25, 5, null, '離脱'],
    ['2027-01-09', 0.25, 45, 9500], // special day
    ['2027-01-20', 0.25, 45, 9500], // current business day
    ['2027-01-04', 0.25, null, 9500]
  ].map(([date, dep, wait, fare, method]) => ({date, dep, wait, fare, method, place:'梅田', note:'private'}));
  const {window, env, next, run} = init({
    records, lastRideLoad:now, document:{addEventListener(){}, getElementById(){}},
    fmtT:h => new Date(h * H).toISOString().slice(11, 16), fmtD:d => d.slice(5).replace('-', '/') + '(水)',
    nextYmd:d => new Date(Date.parse(d) + 24 * H).toISOString().slice(0, 10),
    hotNowCard_(){}, hotQueueAt_:r => (r.dep + 24 - r.wait / 60) % 24,
    isLeave_:() => false, isUnk:x => x == null, hasFare:r => r.fare != null, HOT_MIN_N:3,
    hotOrder:'fare', hotRankRows_:rows => rows,
    medOf_:v => { v.sort((a, b) => a - b); return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2; },
    DAY_CHIPS:[], filterNight:'2027-01-20', dayCls:() => '', dayMatches_:() => true, onlyDay:'',
    onlyMine:false, onlyPlace:'', onlyBig:'', onlyCat:'', onlyWay:'', onlySp:'',
    PERIOD_DEF:'all', period:{mode:'all'}, visibleAllDay:() => records, periodLabel:() => '全期間'
  });
  run('next-hot.js');
  window.TNCalendar.setOverrides({'2027-01-20':'special'});
  const card = next(now);
  check(card, 'hot');
  assert.equal(card.title, '梅田');
  assert.match(card.label, /特別日/);
  assert.match(card.meta, /23:30〜翌00:30/);
  assert.match(card.note, /3営業日・乗車3件/);
  assert.match(card.detail, /2,400円/);
  assert.match(card.detail, /離脱を含む4件で13分/);
  assert.match(card.speech, /梅田/);
  for (const r of records) r.place = 'private';
  env.lastRideLoad += 1;
  assert.doesNotMatch(next(now + 1).speech, /private/);
  for (const r of records) r.date = '2027-01-04';
  env.lastRideLoad += 1;
  check(next(now + 2), 'count'); // multiple records on a single day are insufficient
});
test('announces start and estimated end separately across midnight, then expires', () => {
  const evData = feed({v:'第一会場', t:'演奏会', s:'23:45', e:'00:05', g:true, u:'javascript:ignored'},
    {v:'搬入', s:'23:32', k:'hanyu'}, {v:'無効', s:'32:40'});
  const {next} = init({evData});
  const start = next(now);
  check(start, 'event');
  assert.equal(start.title, '第一会場');
  assert.equal(start.url, '');
  assert.match(start.label, /開始/);
  assert.match(start.meta, /23:45 開演/);
  assert.match(start.detail, /翌00:05/);
  assert.ok(start.urgent);
  assert.equal(next(now + 999, false, true), null);
  const end = next(now + 15 * MIN, false, true);
  check(end, 'event');
  assert.match(end.label, /終了/);
  assert.match(end.meta, /01\/21 00:05 終演（推定）/);
  assert.match(end.speech, /1月21日 0時5分.*推定/);
  check(next(now + 35 * MIN, false, true), 'status');
});
test('later schedules retain the source edge and no snapshots or archived days leak through', () => {
  const evData = feed({v:'公園', sk:'開園', ek:'閉園', s:'16:00', e:'25:00', g:false});
  const {next} = init({evData});
  const card = next(now);
  check(card, 'event');
  assert.equal(card.urgent, false);
  assert.match(card.detail, /01\/21 01:00 閉園（発表）/);
  evData.days[0].last = true;
  check(next(now), 'status');
  evData.days[0].last = false;
  evData.snapshot = true;
  assert.equal(init({evData}).next(now).kind, 'status');
  evData.snapshot = false;
  const earlier = init({evData,evReadFailed:true});
  check(earlier.next(now), 'status');
});
test('warn before imminent event, interrupt hold and remove cleared or expired alerts', () => {
  const {next, env} = init({bnWx:{temp:5, observedAt:now}});
  check(next(now), 'weather');
  env.evData = feed({v:'会場', e:'23:55'});
  env.warnNow = [
    {name:'低い方', rank:2, at:now},
    {name:'大雨警報', rank:3, at:now - H},
    {name:'未来', rank:5, at:now + H}
  ];
  const notice = next(now + 1, false, true);
  check(notice, 'warn');
  assert.equal(notice.title, '大雨警報');
  assert.equal(notice.note, 'ほか1件');
  assert.equal(notice.urgent, true);
  assert.equal(next(now + 20000), null);
  const event = next(now + 20001);
  check(event, 'event');
  assert.equal(next(now + 40000), null);
  env.warnNow.push({name:'大雨特別警報', rank:5, at:now});
  check(next(now + 40001, false, true), 'warn');
  env.warnNow = [];
  check(next(now + 40002, false, true), 'event');
  env.warnNow = [{name:'古い警報', rank:5, at:now - 24 * H}];
  assert.equal(next(now + 40003), null);
});
test('road periods and locations remain public plans, including undetermined end dates', () => {
  const {window, next} = init();
  const active = {title:'高架橋 北行き',start:'2026/02/01',end:'2028年9月下旬（予定）',
    detail:'西側の1車線を規制。',url:'https://roads.example/bridge'};
  const soon = {title:'南側交差点', start:'01/21 00:00',end:'01/21 01:00',
    detail:'北向きの通行を規制。区間により異なります。',url:'https://roads.example/block'};
  window.TNRoad51 = {active:() => [active], upcoming:() => [soon], asOf:'2027/01/16'};
  const first = next(now);
  check(first, 'road');
  assert.match(first.label, /規制予定/);
  assert.equal(first.title, soon.title);
  assert.match(first.line, /2027\/01\/16/);
  assert.match(first.speech, /1月21日 0時から1月21日 1時/);
  assert.match(first.detail, /区間により異なります/);
  assert.equal(next(now + 14999), null);
  const second = next(now + 15000);
  check(second, 'road');
  assert.match(second.meta, /2028年9月下旬（予定）/);
  assert.ok(!second.urgent);
  assert.equal(next(now + 30001, false, true), null);
  assert.equal(next(now + 30002, true, true).title, first.title);
});
test('rain periods wrap at midnight and old weather stops being advertised', () => {
  const t = time('2027-01-20T22:00');
  const bnWx = {source:'大阪市の推定気温', temp:6.6, observedAt:t, rainFrom:'23', rainTo:'00', rainMax:85};
  const {env, next} = init({bnWx});
  const card = next(t);
  check(card, 'weather');
  assert.equal(card.title, '7℃');
  assert.match(card.note, /01\/20 23時〜翌1時/);
  assert.match(card.speech, /最大85パーセント/);
  env.bnWxState = 'error';
  assert.match(next(t).label, /前回/);
  bnWx.rainFrom = '00';
  assert.match(next(t).note, /01\/21 0時〜1時/);
  bnWx.rainFrom = '';
  bnWx.rain3 = 0;
  assert.match(next(t).line, /0%/);
  check(next(t + 91 * MIN, false, true), 'status');
});
test('public backup is isolated, rate limited, expires and yields to the primary schedule', async () => {
  const calls = [];
  const {window, next, desk} = init({
    Date:class extends Date { static now() { return now; } },
    fetch:async (path, options) => {
      calls.push({path, options});
      const entry = {at:now + 3 * H, name:'公演', what:'開演',venue:'大阪城ホール',
        url:'https://www.osaka-johall.com/event/'};
      return {ok:true, json:async () => ({asOf:now, rows:[
        {...entry, at:now + MIN, url:'https://invalid.example/'},
        {...entry, at:now + MIN, venue:'非対象'}, entry
      ]})};
    }
  });
  await desk.refresh(now);
  await desk.refresh(now + MIN);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, '/api/osaka-programme');
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.referrerPolicy, 'no-referrer');
  assert.equal(calls[0].options.body, undefined);
  const backup = next(now);
  check(backup, 'event');
  assert.match(backup.meta, /01\/21 02:30/);
  window.TNEventMeter = {available:() => true, current:() =>
    [{at:now + MIN, venue:'公式会場', what:'終演予定', name:'講演会'}]};
  assert.equal(next(now).title, '公式会場');
  window.TNEventMeter = null;
  check(next(now + 2 * H), 'status');
});
