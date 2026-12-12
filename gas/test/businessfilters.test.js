// 営業夜・給与月の初期値は、端末のタイムゾーンや暦日の真夜中に左右されない。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const web = path.join(__dirname, '..', '..', 'web');
const app = fs.readFileSync(path.join(web, 'app.js'), 'utf8');
const shared = fs.readFileSync(path.join(web, 'shared.js'), 'utf8');
function section(source, start, end){
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  return source.slice(a, b);
}
const store = new Map();
let instant;
class Clock extends Date {
  constructor(...parts){ super(...(parts.length ? parts : [instant])); }
  static now(){ return new Date(instant).getTime(); }
}
const ctx = vm.createContext({ Date: Clock, localStorage: {
  getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v)
} });
const run = code => vm.runInContext(code, ctx);
run('const pad = n => String(n).padStart(2, "0"); let records = [], onlyMine = false; ' +
  section(shared, 'const WD ', '/*') +
  section(shared, 'const JP_HOLIDAYS', '/*\n * いま「どの夜」') +
  section(app, 'const PERIOD_DEF =', '/* ★開いていたタブを') +
  section(app, 'let filterNight =', '/* ---------- 起動') +
  section(app, 'const ymd = d =>', '/*\n * ★「営業曜日べつ」') +
  section(app, 'function periodOptions()', '/* 営業曜日の区分'));
function openAt(value){
  instant = value;
  run('filtLoad()');
  return run('[filterNight, onlyDay, period.mode, periodRange().to].join("|")');
}

assert.equal(openAt('2026-12-31T23:59:00+09:00'), '2026-12-31|weekday-4|auto|2026-12-15');
assert.equal(openAt('2027-01-01T05:59:59+09:00'), '2026-12-31|weekday-4|auto|2026-12-15');
assert.equal(openAt('2027-01-01T06:00:00+09:00'), '2027-01-01|weekday-5|auto|2027-01-01');
assert.equal(run('dayCls("2027-01-01")'), 'd-sun'); // 元日でも同じ金曜日を初期選択
run('records = ["2025-06-06","2026-12-24","2026-12-25","2027-01-01","2027-01-08"].map(date => ({date}))');
assert.equal(run('visible().map(r => r.date).join(",")'), '2025-06-06,2026-12-25,2027-01-01');
assert.match(run('periodLabel()'), /2027年1\/1.*までの累積/);
assert.match(run('periodOptions()'), /value="auto" selected/);

assert.equal(openAt('2027-01-15T23:00:00+09:00'), '2027-01-15|weekday-5|auto|2027-01-15');
assert.equal(openAt('2027-01-16T05:59:59+09:00'), '2027-01-15|weekday-5|auto|2027-01-15');
assert.equal(openAt('2027-01-16T06:00:00+09:00'), '2027-01-16|weekday-6|auto|2027-01-15');
assert.equal(openAt('2028-02-29T14:00:00+09:00'), '2028-02-29|weekday-2|auto|2028-02-15');
assert.equal(openAt('2028-03-01T06:00:00+09:00'), '2028-03-01|weekday-3|auto|2028-03-01');
run('onlyDay = "d-fri"; period = {mode:"c1"}; filtSave()');
run('onlyDay = ""; period = {mode:"all"}');
assert.equal(openAt('2028-03-02T02:00:00+09:00'), '2028-03-01|d-fri|c1|2028-02-15');
assert.equal(run('dayMatches_("2026-11-02", onlyDay)'), true); // 月曜の祝前日を手動区分で採用
assert.equal(run('dayMatches_("2026-11-02", "weekday-5")'), false);
run('onlyDay = ""; period = {mode:"all"}; filtSave()');
assert.equal(openAt('2028-03-02T05:30:00+09:00'), '2028-03-01||all|');
assert.equal(openAt('2028-03-02T06:00:00+09:00'), '2028-03-02|weekday-4|auto|2028-03-02');
console.log('✓ 大阪の朝6時・締め15日・年越し・うるう年・曜日の初期化と手動切り替え');
