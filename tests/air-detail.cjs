'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const now = Date.parse('2027-01-20T23:30:00+09:00');
const minute = 60000;
function setup(options = {}, extra = {}) {
  const window = {...options};
  const env = vm.createContext({window, lastRideLoad:0, records:[], rideLoadFailed:false,
    evData:null, evReadFailed:false, ...extra});
  for (const source of ['road-guide.js', 'air-desk.js']) {
    vm.runInContext(readFileSync(join(__dirname, '..', 'web', source), 'utf8'), env);
  }
  const {director, speech} = window.TNAirDesk;
  return {next:director(), speech, window};
}
const feed = (...list) => ({at:'2027-01-20 22:40', days:[{d:'2027-01-20',list}]});
test('Full title, both times, estimates and overnight transitions survive visual abbreviation', () => {
  const title = '会場限定ライブ「夏の音楽祭、スペシャルオーケストラとともに」全国ツアー 2026/2027 最終夜';
  const evData = feed({v:'試験ホール',t:title,s:'23:55',e:'00:30',g:true,u:'https://example.org/events',
    r:'非公開の補足', other:'元の入力', user_id:'private'});
  const {next,speech} = setup({}, {evData});
  const first = next(now);
  assert.notEqual(first.note, title);
  assert.ok(speech(first).includes(title));
  assert.match(first.speech, /試験ホール.*開演は1月20日 23時55分.*あと約25分.*終演は翌日0時30分ごろと推定.*22時40分更新/);
  assert.doesNotMatch(first.speech, /非公開|元の入力|private|https|[〜～]|\d:\d/);
  const end = next(now + 26 * minute);
  assert.match(end.speech, /終演は1月21日 0時30分ごろと推定.*開演は前日23時55分/);
});
test('Published hotel sessions include the second time and never infer a missing end', () => {
  const data = {venue:'試験ホテル', kind:'hotel', name:'記念公演', at:now + minute,
    what:'開始', other:'00:50 終了予定', source:now};
  const get = () => setup({TNProgramme:{broadcast:()=>[data]}}).next(now);
  const first = get();
  assert.match(first.label, /ホテル/);
  assert.match(first.speech, /試験ホテル。記念公演。開始は1月20日 23時31分.*終了は翌日0時50分の予定/);
  data.other = '終了時刻は未確認';
  assert.match(get().speech, /終了時刻は未確認です/);
  assert.doesNotMatch(get().speech, /0時50分/);
  data.kind = 'barashi';
  assert.equal(get().kind, 'status');
});
test('A directly opened map and automatic navigation read all restrictions and exceptions', () => {
  const row = {special:true,id:'test-road',title:'試験橋周辺',from:now,until:now+60*minute,
    start:'01/20 23:30',end:'01/21 00:30',hint:'東側は迂回路',image:'roads/example.jpg',
    detail:'北行きは通行止め。指定車両は除きます。混雑時は規制時間が変わります。'};
  const source = {today:()=>[row], active:()=>[row], upcoming:()=>[],failed:true};
  const {next,window,speech} = setup({TNRoad51:source});
  const direct = window.TNRoadGuide.cards(now)[0];
  const spoken = speech(direct);
  assert.equal(next(now).speech, spoken);
  assert.match(spoken,/前回の取得分.*試験橋周辺.*1月20日 23時30分から1月21日 0時30分/);
  assert.ok(spoken.includes(row.detail));
  assert.match(spoken,/現地の標識.*東側は迂回路/);
  assert.doesNotMatch(spoken,/\.jpg|。。|[〜～]|\d:\d/);
});
test('Standard road notices include later sentences, date range and update date', () => {
  const road = {title:'試験通り',start:'12/31',end:'01/03',detail:'中央通りを規制。迂回路は西通りです。'};
  const {next} = setup({TNRoad51:{active:()=>[road],upcoming:()=>[],asOf:'2027/01/02'}});
  assert.match(next(now).speech,/試験通り。12月31日から1月3日.*迂回路は西通りです。2027年1月2日時点.*道路交通情報/);
});
test('Aggregate comparisons and shift totals contain no rider, note or free-form address', () => {
  const records = ['離脱','',''].map(method=>({date:'2027-01-20',method,note:'非公開備考',user_id:'private',fare:12345}));
  const slot = {label:'01/20(水) 23:30〜翌00:30',special:true,day:'平日',when:'全期間',
    rows:[{p:'個人入力欄',nights:5,fn:6,wn:8,wmed:18,fareMedian:3300}]};
  const {next} = setup({TNNextHot:{first:()=>slot}}, {lastRideLoad:now,records});
  const hot = next(now), count = next(now, true);
  assert.match(hot.speech, /23時30分から翌日0時30分.*全期間の平日.*5営業日.*6件.*3300円.*離脱を含む8件.*18分.*参考値.*現在の待ち時間/);
  assert.match(count.speech, /1月20日 16時から翌日16時.*23時30分時点.*3件.*離脱は1件/);
  assert.doesNotMatch(hot.speech+count.speech, /非公開備考|private|12345|個人入力欄/);
});
test('Status explains each unavailable source without a generic audio label', () => {
  const {next} = setup({TNRoad51:{failed:true}});
  const card = next(now);
  assert.equal(card.speech, card.detail);
  assert.match(card.speech,/乗務記録は未取得.*イベント予定は未確認.*規制予定は未確認/);
});
