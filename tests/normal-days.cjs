'use strict';
// node tests/normal-days.cjs  (offline, synthetic shifts only)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {};
const file = path.resolve(__dirname, '../web/normal-days.js');
vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file });
const cal = window.TNCalendar;

// Check every day, including days inside the seasonal windows. Cabinet Office
// and NAOJ tables, in date order, including each additional day off.
const published = {
  2024: '0101 0108 0211 0212 0223 0320 0429 0503 0504 0505 0506 0715 0811 0812 0916 0922 0923 1014 1103 1104 1123',
  2025: '0101 0113 0211 0223 0224 0320 0429 0503 0504 0505 0506 0721 0811 0915 0923 1013 1103 1123 1124',
  2026: '0101 0112 0211 0223 0320 0429 0503 0504 0505 0506 0720 0811 0921 0922 0923 1012 1103 1123',
  2027: '0101 0111 0211 0223 0321 0322 0429 0503 0504 0505 0719 0811 0920 0923 1011 1103 1123'
};
for (const [year, days] of Object.entries(published)) {
  const found = [];
  for (let t = Date.UTC(+year, 0, 1); t < Date.UTC(+year + 1, 0, 1); t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10);
    assert.equal(cal.covered(date), true, date);
    assert.equal(cal.isSpecial(date), Boolean(cal.reason(date)), date);
    if (cal.holiday(date)) {
      found.push(date.slice(5).replace('-', ''));
      assert.ok(cal.reason(date).includes(cal.holiday(date)), date);
    }
  }
  assert.equal(found.join(' '), days, year);
}
for (const date of ['2024-02-12', '2024-05-06', '2024-08-12', '2024-09-23', '2024-11-04',
  '2025-02-24', '2025-05-06', '2025-11-24', '2026-05-06', '2027-03-22']) {
  assert.equal(cal.holiday(date), '振替休日', date);
}
assert.equal(cal.reason('2026-09-22'), '国民の休日');
assert.equal(cal.reason('2026-09-23'), '秋分の日');
assert.equal(cal.reason('2027-01-01'), '元日');
assert.equal(cal.reason('2027-03-21'), '春分の日');

// Published Osaka events, including days when multiple criteria coincide.
for (const [name, dates] of Object.entries({
  '大阪国際女子マラソン': ['2024-01-28', '2025-01-26', '2026-01-25', '2027-01-31'],
  '大阪マラソン': ['2024-02-25', '2025-02-24', '2026-02-22', '2027-02-28'],
  'なにわ淀川花火大会': ['2024-08-03', '2025-10-18', '2026-10-17', '2027-10-16'],
  '天神祭（宵宮）': ['2025-07-24'], '天神祭（本宮）': ['2026-07-25'],
  '愛染まつり': ['2024-06-30', '2026-07-01', '2027-07-02'],
  '生玉夏祭': ['2025-07-11', '2026-07-12'],
  '住吉祭（夏越祓神事）': ['2027-07-31'], '住吉祭（頓宮祭）': ['2026-08-01'],
  '住吉祭（神輿渡御）': ['2024-08-01', '2025-07-27', '2026-07-26', '2027-07-25'],
  '御堂筋ランウェイ': ['2024-11-03', '2025-11-03', '2026-11-23'],
  '大阪オートメッセ': ['2024-02-10', '2025-02-08', '2026-02-15', '2027-02-12', '2027-02-13', '2027-02-14'],
  '大阪モーターショー': ['2025-12-05', '2025-12-06', '2025-12-07'],
  '十日戎': ['2026-01-09', '2027-01-10', '2027-01-11'],
  '大阪・関西万博（初日）': ['2025-04-13'], '大阪・関西万博（最終日）': ['2025-10-13']
})) {
  for (const date of dates) assert.ok(cal.reason(date).includes(name), date);
}
assert.equal(cal.reason('2025-02-24'), '振替休日・大阪マラソン');
assert.equal(cal.reason('2027-01-11'), '成人の日・十日戎');
assert.equal(cal.reason('2027-07-25'), '天神祭（本宮）・住吉祭（神輿渡御）');
assert.equal(cal.reason('2026-11-03'), '文化の日');
assert.equal(cal.reason('2027-11-23'), '勤労感謝の日');
assert.equal(cal.reason('2025-10-13'), 'スポーツの日・大阪・関西万博（最終日）');
for (const date of ['2025-04-14', '2025-08-02', '2026-10-18', '2027-01-24', '2027-02-21',
  '2026-07-30', '2027-07-26', '2027-12-05', '2027-02-15', '2027-12-23', '2027-12-26']) {
  assert.equal(cal.reason(date), '', date);
}

// Seasonal assumptions, including weekends, the year boundary and future years.
for (const date of ['2026-12-29', '2026-12-31', '2027-01-02', '2027-01-03', '2028-01-03']) {
  assert.equal(cal.reason(date), '年末年始（目安）', date);
}
assert.equal(cal.reason('2026-04-30'), 'ゴールデンウィーク（目安）');
assert.equal(cal.reason('2027-05-02'), 'ゴールデンウィーク（目安）');
assert.equal(cal.reason('2027-05-05'), 'こどもの日');
assert.equal(cal.reason('2026-08-13'), 'お盆（目安）');
assert.equal(cal.reason('2026-08-16'), 'お盆（目安）');
assert.equal(cal.reason('2026-10-31'), 'ハロウィン（目安）');
assert.equal(cal.reason('2026-12-24'), 'クリスマス（目安）');
assert.equal(cal.reason('2026-12-25'), 'クリスマス（目安）');
cal.setNightShift(false);
for (const date of ['2026-10-31', '2026-12-24', '2026-12-25']) assert.equal(cal.reason(date), '');
assert.equal(cal.reason('2026-12-31'), '年末年始（目安）');
cal.setNightShift(true);
assert.equal(cal.reason('2026-10-31'), 'ハロウィン（目安）');
for (const date of ['2026-12-28', '2027-01-04', '2027-04-28', '2027-05-06', '2026-08-12',
  '2026-08-17', '2024-02-29', '2026-06-06', '2026-06-07', '2028-10-16']) {
  assert.equal(cal.reason(date), '', date);
}
for (const date of ['2023-12-31', '2028-01-01', '2028-02-29']) assert.equal(cal.covered(date), false);
for (const invalid of ['', '2025-02-29', '2026-00-01', '2026-12-32', '2026-01-00', '2026-1-1',
  '2026-07-25T00:00:00Z', 'constructor', undefined, null, 1, {}]) {
  assert.equal(cal.covered(invalid), false);
  assert.equal(cal.reason(invalid), '');
}

// Replacing a user's configuration must never merge with the previous one.
const rows = Object.freeze([
  { date: '2025-02-24' }, { work_date: '2026-06-07' }, { date: '2026-12-31' },
  { work_date: '2027-01-04' }, { date: '2027-01-04' }
].map(Object.freeze));
assert.deepEqual(cal.regular(rows), [rows[1], rows[3], rows[4]]);
assert.deepEqual(cal.regular([rows[0], rows[2]]), []);
assert.deepEqual(cal.regular([]), []);
const settings = { '2025-02-24': 'regular', '2026-06-07': 'special', '2027-01-04': 'bad',
  '2026-12-31': 'special', '2026-02-29': 'special' };
cal.setOverrides(settings);
settings['2025-02-24'] = 'special';
assert.equal(cal.baseReason('2025-02-24'), '振替休日・大阪マラソン');
assert.equal(cal.reason('2025-02-24'), '');
assert.equal(cal.reason('2026-06-07'), '特別日（手動）');
assert.equal(cal.reason('2026-12-31'), '年末年始（目安）');
assert.equal(cal.reason('2026-02-29'), '');
assert.deepEqual(cal.regular(rows), [rows[0], rows[3], rows[4]]);
cal.setOverrides({ '2028-03-01': 'special' });
assert.equal(cal.isSpecial('2028-03-01'), true);
assert.deepEqual(cal.regular(rows), [rows[1], rows[3], rows[4]]);
cal.setOverrides({});
assert.equal(cal.reason('2028-03-01'), '');
cal.setPeriods([]);
assert.equal(cal.reason('2027-01-03'), '');
assert.equal(cal.reason('2027-01-01'), '元日');
cal.setPeriods([{ name: 'ハロウィン', start: '10-30', end: '10-31' }]);
assert.equal(cal.reason('2026-10-30'), 'ハロウィン（目安）');
assert.equal(cal.reason('2026-12-25'), '');
cal.setNightShift(false);
assert.equal(cal.reason('2026-10-30'), '');
cal.setNightShift(true);
cal.setPeriods([{ name: '年末年始', start: '12-26', end: '01-04' }]);
assert.equal(cal.reason('2026-12-26'), '年末年始（目安）');
assert.equal(cal.reason('2027-01-04'), '年末年始（目安）');
assert.throws(() => cal.setPeriods([{ name: 'お盆', start: '08-13', end: '08-32' }]));
assert.equal(cal.reason('2027-01-04'), '年末年始（目安）');
cal.setPeriods();
assert.equal(cal.reason('2026-12-26'), '');
assert.equal(cal.reason('2027-01-04'), '');
assert.equal(cal.reason('2026-08-13'), 'お盆（目安）');
console.log('TNCalendar OK — 2024–2027, 1,461 days, 75 holidays, Osaka events, periods and overrides');
