'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const context = rides => {
  const ctx = vm.createContext({
    location:{pathname:'/'}, window:{addEventListener(){}},
    document:{readyState:'loading',addEventListener(){},querySelector(){},getElementById(){}},
    localStorage:{getItem(){return null}}, requireLogin:async () => null,
    simulated:Object.freeze(rides.map(r => Object.freeze({...r})))
  });
  const run = code => vm.runInContext(code, ctx);
  const shared = read('shared.js');
  run(shared.slice(shared.indexOf('const pad  ='), shared.indexOf('function jaError')));
  for (const name of ['normal-days.js','app.js']) vm.runInContext(read(name),ctx,{filename:name});
  run("document.addEventListener=(type,fn)=>{if(type==='click')window.step=fn}");
  vm.runInContext(read('next-hot.js'),ctx,{filename:'next-hot.js'});
  run("ME={user:{id:'A'},profile:{}}; records=simulated; lastRideLoad=Date.now();");
  return run;
};
const sample = (dep, place='北口', attrs={}) => ['2026-12-21','2026-12-22','2026-12-23'].map((date,i) =>
  ({date, dep, place, wait:10, fare:1000*(i+1), method:'', note:'', user_id:'A', ...attrs}));
const at = str => 'new Date("'+str+':00+09:00")';
const first = time => 'window.TNNextHot.first('+at(time)+')';
const card = time => 'hotNowCard_('+at(time)+')';

test('04:17 JST automatically shows same-calendar-day morning, before 16:00 and evening rides', () => {
  const r = context([...sample(7.5),...sample(16.25,'昼'),...sample(19.25,'夜')]);
  r('syncFilterNight_("2027-01-05")');
  const t = '2027-01-06T04:17';
  const s = r(first(t));
  assert.equal(s.label,'1/6(水) 07:00〜08:00');
  assert.equal(s.rows[0].avg,2000);
  assert.equal(s.rows[0].fn,3);
  assert.equal(s.rows[0].nights,3);
  const html = r(card(t));
  assert.match(html,/北口/);
  assert.match(html,/07:20/);
  assert.match(html,/¥2,000/);
  assert.match(html,/data-hot-step="1" aria-label="次の時間帯">/);
  assert.match(html,/href="https:\/\/www.google.com\/maps/);
});
test('04:17 JST moves directly to the next operating night if no morning data. 16:00 is included', () => {
  const r = context([...sample(16.3,'昼'),...sample(19.25,'夜')]);
  r('syncFilterNight_("2027-01-05")');
  const s = r(first('2027-01-06T04:17'));
  assert.equal(s.label,'1/6(水) 16:00〜17:00');
  assert.equal(s.date,'2027-01-06');
  assert.equal(s.rows[0].p,'昼');
  assert.equal(r('filterNight'),'2027-01-05');
});
test('previous and next skip empty windows, including the 16:00 boundary, without changing input filters', () => {
  const r = context([...sample(7.5),...sample(16.25,'昼'),...sample(19.25,'夜')]);
  r(`Date = class extends Date {
    constructor(...args){super(...(args.length ? args : ['2027-01-06T04:17:00+09:00']))}
  }; syncFilterNight_(); const turn = n => {
    const panel={}, btn={dataset:{hotStep:String(n)},closest:()=>panel};
    window.step({target:{closest:()=>btn}});
    return panel.outerHTML;
  };`);
  assert.match(r('hotNowCard_()'),/07:00〜08:00/);
  assert.match(r('turn(1)'),/16:00〜17:00/);
  assert.match(r('turn(1)'),/19:00〜20:00/);
  assert.match(r('hotNowCard_()'),/aria-label="次の時間帯" disabled/);
  assert.match(r('turn(-1)'),/16:00〜17:00/);
  assert.match(r('turn(-1)'),/07:00〜08:00/);
  assert.match(r('hotNowCard_()'),/aria-label="前の時間帯" disabled/);
  assert.equal(r('filterNight'),'2027-01-05');
});
test('next night uses its own day group, the current day filter and rides never change', () => {
  const r = context([...sample(19.5,'平日'),...sample(17.5,'土曜',{date:'2026-12-19'})]);
  r('syncFilterNight_("2027-01-01")');
  const s = r(first('2027-01-02T04:17'));
  assert.equal(s.day,'土曜');
  assert.equal(s.rows[0].p,'土曜');
  assert.match(s.label,/1\/2\(土\) 17:00/);
  assert.equal(r('onlyDay'),'d-sun');
  assert.equal(r('records===simulated'),true);
  assert.match(r(card('2027-01-02T04:17')),/特別日/);
});
test('when morning has only all-day samples, it precedes matching evening data and discloses the widened basis', () => {
  const r = context([...sample(7.5,'朝'),...sample(17.5,'夕',{date:'2026-12-19'})]);
  r('syncFilterNight_("2027-01-01")');
  const s = r(first('2027-01-02T04:17'));
  assert.equal(s.day,'全曜日');
  assert.equal(s.rows[0].p,'朝');
  assert.match(s.label,/1\/2\(土\) 07:00/);
  assert.equal(r('onlyDay'),'d-sun');
});
test('rolls midnight and New Year correctly, never displays already elapsed windows', () => {
  const r = context([...sample(20.5,'過去'),...sample(24.75,'年越し')]);
  r('syncFilterNight_("2026-12-31")');
  const s = r(first('2026-12-31T23:42'));
  assert.equal(s.rows[0].p,'年越し');
  assert.equal(s.label,'12/31(木) 23:42〜翌00:42');
  assert.match(r(first('2027-01-01T00:11')).label,/1\/1\(金\) 00:11/);
});
test('explicit rider, day and date filters survive fallback; zero is valid, missing data never treated as zero', () => {
  const r = context([...sample(7.5,'他人',{user_id:'B'}), ...sample(8.5,'別の曜日'),
    ...sample(9.5,'範囲外',{date:'2026-11-28'}),...sample(16.5,'自分',{date:'2026-12-19',fare:0,wait:0})]);
  r('syncFilterNight_("2027-01-05"); onlyMine=true; onlyDay="weekday-6"; period={mode:"free",from:"2026-12-01",to:"2026-12-23"}');
  const s = r(first('2027-01-06T04:17'));
  assert.equal(s.rows[0].p,'自分');
  assert.equal(s.rows[0].avg,0);
  assert.equal(s.rows[0].wmed,0);
  assert.equal(r('onlyDay'),'weekday-6');
});
test('excludes special dates, unknown, invalid, leave and future rides. Sparse records stay unranked', () => {
  const r = context([...sample(19.5).slice(0,2),...sample(19.5,'北口',{date:'2026-12-29'}),
    ...sample(19.5,'北口',{method:'離脱'}),...sample(19.5,'北口',{fare:null}),...sample(19.5,'北口',{fare:-90}),
    ...sample(19.5,'北口',{date:'2027-01-06'}),...sample(19.5,'北口',{wait:null})]);
  r('syncFilterNight_("2027-01-05")');
  const t='2027-01-06T04:17';
  assert.equal(r(first(t)),undefined);
  assert.match(r(card(t)),/記録 2件/);
  assert.doesNotMatch(r(card(t)),/北口|¥|NaN|undefined/);
  r('rideLoadFailed=true');
  assert.match(r(card(t)),/取得できません/);
});
test('shows present time first and reports widened scope when default period has no qualifying stand', () => {
  const r = context([...sample(19.5,'<西>',{date:'2026-10-01'}),...sample(21.5,'南',{date:'2026-10-01'})]);
  r('syncFilterNight_("2027-01-06")');
  const t='2027-01-06T19:05';
  assert.equal(r(first(t)).current,true);
  assert.match(r(card(t)),/全期間/);
  assert.match(r(card(t)),/&lt;西&gt;/);
  assert.doesNotMatch(r(card(t)),/<西>/);
});
