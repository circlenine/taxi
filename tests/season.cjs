'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const script = readFileSync(join(__dirname, '../web/season.js'), 'utf8');
function page(iso) {
  let now = Date.parse(iso), id = 0;
  const timers = new Map(), events = {};
  const addEventListener = (type, fn) => { events[type] = fn; };
  const dataset = { tnTrophyLabels: '1' };
  const document = { documentElement: { dataset }, addEventListener };
  // The same decorations must work before login, without storage or an account.
  vm.runInNewContext(script, {
    window: { addEventListener }, document,
    Date: class extends Date { static now() { return now; } },
    clearTimeout(key) { timers.delete(key); },
    setTimeout(fn, delay) { timers.set(++id, {fn, delay}); return id; }
  });
  function timer() {
    assert.equal(timers.size, 1);
    return timers.values().next().value;
  }
  return {
    get season() { return dataset.tnSeason; },
    get delay() { return timer().delay; },
    midnight() {
      const {fn, delay} = timer();
      timers.clear();
      now += delay;
      fn();
    },
    resume(at, event, hidden = false) {
      now = Date.parse(at);
      document.hidden = hidden;
      events[event]();
      assert.equal(dataset.tnTrophyLabels, '1');
    }
  };
}

test('Christmas ends at Japanese midnight after Dec 26, 2026 on an open page', () => {
  const p = page('2026-12-26T14:59:59.999Z');
  assert.equal(p.season, 'christmas');
  assert.equal(p.delay, 1);
  p.midnight();
  assert.equal(p.season, 'winter');
  assert.equal(p.delay, 86400000);
  assert.equal(page('2026-12-26T15:00:00Z').season, 'winter');
});

test('calendar transitions use JST even outside Japan and in leap years', () => {
  for (const [date, before, after] of [
    ['2026-11-30', 'autumn', 'christmas'],
    ['2026-12-25', 'christmas', 'christmas'],
    ['2026-12-31', 'winter', 'winter'],
    ['2027-02-28', 'winter', 'spring'],
    ['2027-05-31', 'spring', 'summer'],
    ['2027-08-31', 'summer', 'autumn'],
    ['2027-12-25', 'christmas', 'winter'],
    ['2028-02-29', 'winter', 'spring']
  ]) {
    const p = page(date + 'T14:59:00Z');
    assert.equal(p.season, before, date);
    assert.equal(p.delay, 60000);
    p.midnight();
    assert.equal(p.season, after, date);
  }
});

test('restoring a page or a hidden tab catches up and keeps one midnight timer', () => {
  const p = page('2026-12-26T09:00:00+09:00');
  p.resume('2026-12-27T00:01:00+09:00', 'pageshow');
  assert.equal(p.season, 'winter');
  assert.equal(p.delay, 86400000 - 60000);
  p.resume('2027-02-28T21:00:00+09:00', 'visibilitychange', true);
  p.resume('2027-03-01T11:00:00+09:00', 'visibilitychange');
  assert.equal(p.season, 'spring');
  assert.equal(p.delay, 13 * 3600000);
});
