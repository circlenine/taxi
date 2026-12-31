'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Load the real display functions without booting the signed-in application.
const app = readFileSync(join(__dirname, '../web/app.js'), 'utf8');
const shared = readFileSync(join(__dirname, '../web/shared.js'), 'utf8');
const analytics = readFileSync(join(__dirname, '../web/analytics.js'), 'utf8');
function part(start, end, source = app) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, 'Missing section ' + start);
  return source.slice(a, b);
}
const stored = new Map(), user = {id: 'one'};
const { render, ledgerMarkup, columnControls, updateColumns, readColumns } = vm.runInNewContext([
  ...shared.split('\n').filter(line => /^(?:const (?:pad|WD|esc|UNK)\s*=|function fmtD\()/.test(line)),
  part('const KANA_SHORT =', 'function kana('),
  part('const HAN_KANA =', 'function mnDay_('),
  part('function wdayOf(', 'function dayGap('),
  part('const ledgerFields_ =', 'function mnRides_('),
  part('function accountKey_(', 'function migrateAccountRoute_('),
  part('const didLeave =', 'const timeKey =', analytics),
  part('let ledgerSort =', '// Dense plots', analytics),
  part('const headers =', 'mnRides_ = function', analytics),
  part('function updateColumns(', "document.addEventListener('change'", analytics),
  '({ render: ledgerRide_, ledgerMarkup, columnControls, updateColumns, readColumns })'
].join('\n'), {
  ME: {user}, localStorage: {getItem: k => stored.get(k) ?? null, setItem: (k,v) => stored.set(k,v)},
  mapUrl: place => 'https://example.invalid/?q=' + encodeURIComponent(place),
  isLeave_: () => false, wireLedger() {}, visible: () => [], dayCls: () => 'd-wd', hasDep: () => true,
  isUnk: x => x == null, hasFare: () => false, fareBand: () => 'M', ucol: () => '#abc'
});

test('ledger shows one half-width kana including its sound mark, retaining the accessible name', () => {
  for (const [who, name, initial] of [
    ['ﾀﾞｲｽｹ','ダイスケ','ﾀﾞ'], ['シュン','シュン','ｼ'], ['ｶｲﾄ','カイト','ｶ'],
    ['アナル','アナル','ｱ'], ['ｼﾞﾝｷﾁ','ジンキチ','ｼﾞ'], ['ポンコツ','ポンコツ','ﾎﾟ'],
    ['ﾏｰｸ','ポンコツ','ﾎﾟ'], ['ぽんこつ','ぽんこつ','ﾎﾟ'], ['D','ダイスケ','ﾀﾞ'],
    ['s','シュン','ｼ'], ['Ｋ','カイト','ｶ'], ['A','アナル','ｱ'], ['J','ジンキチ','ｼﾞ'],
    ['P','ポンコツ','ﾎﾟ'], ['Mark','ポンコツ','ﾎﾟ'], [' kaito ','カイト','ｶ'],
    ['John','John','J'], ['雪','雪','雪'], ['', '—', '—']
  ]) {
    const html = render(Object.freeze({ who, date: '2026-01-02' }));
    const cell = html.match(/<span class="lr-who"[^>]*>.*?<\/span>/)[0];
    assert.equal(cell.replace(/<[^>]+>/g, ''), initial, who);
    assert.ok(cell.includes('aria-label="' + name + '"'), who);
    assert.ok(cell.includes('title="' + name + '"'), who);
  }
});

test('the ledger links one pin and the full escaped stop name as a single target', () => {
  const row = Object.freeze({who:'シュン', date:'2026-12-04', place:'北口 & <交差点>'});
  const html = render(row, ['place']);
  const links = html.match(/<a\b[^>]*>.*?<\/a>/g) || [];
  assert.equal(links.length, 1);
  assert.match(links[0], /class="ledgerMap"/);
  assert.match(links[0], /data-stand-map="北口 &amp; &lt;交差点&gt;"/);
  assert.ok(links[0].includes(encodeURIComponent(row.place)));
  assert.match(links[0], /<span aria-hidden="true">📍<\/span><span>北口 &amp; &lt;交差点&gt;<\/span>/);
  const visible = html.replace(/<[^>]*>/g, '');
  assert.equal((visible.match(/北口/g) || []).length, 1);
  assert.doesNotMatch(visible, /地図/);
  for (const place of [undefined, '', '   ', '—', '不明', '（無記入）']) {
    const missing = render({...row, place}, ['place']);
    assert.doesNotMatch(missing, /<a\b|📍/);
    assert.ok(missing.includes('<span>' + (place?.trim() || '不明') + '</span>'));
  }
  assert.doesNotMatch(render(row, ['who']), /<a\b|📍|北口/);
});

test('the sticky initial stays centered and the stop column reserves space at every breakpoint', () => {
  const css = readFileSync(join(__dirname, '../web/stands.css'), 'utf8');
  const who = css.match(/\.tnLedger \.ledgerRide>\.lr-who,[^{]+\{([^}]+)\}/)[1];
  for (const rule of ['text-align:center', 'justify-content:center', 'padding-inline:0', 'border-inline:0']) {
    assert.ok(who.includes(rule), rule);
  }
  const widths = [...css.matchAll(/--col-place:(\d+)px/g)].map(m => Number(m[1]));
  assert.ok(widths.length > 0);
  // Pin, gap, nine full-width characters, cell padding and divider.
  for (const width of widths) assert.ok(width >= 13 + 3 + 9 * 13 + 6 + 1, String(width));
  assert.doesNotMatch(css, /\.(?:ledgerMap|tnPin) span\s*\{\s*display:none/);
});

test('operating day uses aligned MM/DD and a single weekday, including after midnight', () => {
  for (const [date, text] of [
    ['2026-01-02','01/02 金'], ['2024-02-29','02/29 木'],
    ['2026-12-04','12/04 金'], ['2026-12-11','12/11 金'], ['2026-12-26','12/26 土']
  ]) {
    const html = render(Object.freeze({ date, who: 'カイト', dep: 0.25, wait: 30 }));
    const time = html.match(/<time\b([^>]*)>(.*?)<\/time>/);
    assert.ok(time[1].includes('datetime="' + date + '"'));
    assert.equal(time[2], text);
    assert.match(html, />23:45</);
    assert.match(html, />00:15</);
  }
});

const keys = ['who','date','start','wait','depart','fare','place','method','memo'];
test('all nonempty visibility combinations keep headers, body, sort keys and grid widths aligned', () => {
  const css = readFileSync(join(__dirname, '../web/stands.css'), 'utf8');
  for (const key of keys) assert.ok(css.includes('--col-' + key + ':'), key);
  assert.deepEqual(css.match(/--col-who:\d+px/g), ['--col-who:20px']);
  const row = Object.freeze({who:'シュン', date:'2026-12-04'});
  for (let mask = 1; mask < 1 << keys.length; mask++) {
    const selected = keys.filter((k,i) => mask & (1 << i));
    const html = ledgerMarkup([row], selected);
    const fields = pattern => Array.from(html.matchAll(pattern), m => m[1]);
    assert.deepEqual(fields(/data-tn-sort="(\d+)"/g).map(i => keys[i]), selected);
    assert.deepEqual(fields(/class="lr-(\w+)" role="cell"/g), selected);
    assert.deepEqual(fields(/var\(--col-(\w+)\)/g), [...selected, ...selected]);
    if (selected.includes('who')) assert.ok(html.includes('--sheet-cols:var(--col-who)'));
    assert.ok(html.includes('aria-colspan="' + selected.length + '"'));
    assert.equal(html.includes('合計なし'), selected.includes('fare'));
    assert.equal((columnControls(selected).match(/ checked/g) || []).length, selected.length);
  }
  assert.equal([row,row].map(render)[1], render(row));
});

test('visibility persists by account and ignores malformed and unknown keys', () => {
  const restored = () => [...readColumns()];
  assert.deepEqual(restored(), keys);
  const count = {}, sheet = {}, inputs = keys.map(value => ({value}));
  const card = {querySelector: selector => selector === '.tnSheet' ? sheet : count};
  const panel = {closest: () => card, querySelector: () => ({}), querySelectorAll: () => inputs};
  const selected = ['date','fare','memo'];
  updateColumns(panel, selected);
  assert.equal(count.textContent, '3/9');
  assert.deepEqual(inputs.filter(i => i.checked).map(i => i.value), selected);
  assert.equal(sheet.outerHTML, ledgerMarkup([], selected));
  assert.deepEqual(restored(), selected);
  const [key] = stored.keys();
  assert.deepEqual(JSON.parse(stored.get(key)), selected);
  user.id = 'two';
  assert.deepEqual(restored(), keys);
  const other = key.replace(/\.one$/, '.two');
  stored.set(other, '["memo","fare","date","memo","bogus"]');
  assert.deepEqual(restored(), selected);
  for (const bad of ['{','null','{}','[]','["bogus"]']) {
    stored.set(other, bad);
    assert.deepEqual(restored(), keys);
  }
  user.id = 'one';
  assert.deepEqual(restored(), selected);
});
