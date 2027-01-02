'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm');
const source = file => require('node:fs').readFileSync(require('node:path').join(__dirname, '../web', file), 'utf8');

// Run the real dashboard and break timer. No device location, network, audio or wall-clock timers.
function fixture(moving) {
  const events = {}, nodes = {}, spoken = [], pauses = [];
  const noop = () => {}, on = (name, fn) => { events[name] = fn; };
  const element = () => ({
    dataset:{}, options:[], firstChild:{}, add:noop, setAttribute:noop, remove:noop,
    toggleAttribute(k, v) { this[k] = v; }, hasAttribute(k) { return !!this[k]; },
    getBoundingClientRect:() => ({}),
    replaceChildren(...parts) { this.textContent = parts.map(p => p.textContent).join(''); }
  });
  const get = selector => nodes[selector] ??= element();
  const root = {...element(), querySelector:get, querySelectorAll:() => [get('.rg-preview')]};
  const document = {documentElement:{dataset:{town:'main'}, matches:() => false}, querySelectorAll:() => [],
    addEventListener:on, removeEventListener:noop, createElement:t => t === 'section' ? root : element()};
  let now = 100000, stops = 0, current = 0, selected;
  const roads = ['北行','南行'].map((title, from) => ({kind:'road', guide:title, title, speech:title, from}));
  const drive = {moving, subscribe:fn => on('gps',fn), disconnect:noop};
  const window = {
    addEventListener:on, removeEventListener:noop, TNFreeDrive:{}, TNDriveLog:{open:() => drive},
    TNAirDesk:{director:() => () => roads[current], refresh:async () => {}},
    TNRoadGuide:{cards:() => roads, mount:(_, list, card) => { selected = card.title; }},
    TNAirVoice:{create:() => ({voices:() => [], say:s => spoken.push(s), stop:() => stops++, destroy:noop})},
    TNAirRadio:{create:(_, film, ready) => {
      ready('ready');
      return {select:noop, style:noop, pause:v => pauses.push(v), speak:noop, destroy:noop};
    }}
  };
  const env = vm.createContext({window, document, Date:{now:() => now}, Option:class {},
    localStorage:{getItem:() => '{"sound":true}'}, MutationObserver:class { observe() {} disconnect() {} },
    setInterval:fn => on('timer',fn), clearInterval:noop, setTimeout:noop, clearTimeout:noop});
  for (const file of ['air-break.js','air.js']) vm.runInContext(source(file), env, {filename:file});
  window.TNFreeDrive.mount({classList:{add:noop},replaceChildren:noop}, {key:'mock',current:() => true});
  return {events, root, get, spoken, pauses, stops:() => stops, selected:() => selected,
    move:v => { drive.moving = v; events.gps(); },
    swap:() => { current = 1 - current; events['tn-road51'](); },
    advance:ms => { now += ms; events.timer(); }};
}

test('GPS changes never interrupt an active announcement, but pagehide suspends it', () => {
  const f = fixture(false), before = f.stops();
  f.move(true); f.advance(1000); f.move(false); f.move(true);
  assert.equal(f.root.hidden, false);
  assert.doesNotMatch(f.root.innerHTML, /air-lock|移動中はナビを休止/);
  assert.ok(!f.pauses.includes(true));
  assert.equal(f.stops(), before);
  assert.deepEqual(f.spoken, ['北行']);
  f.events.pagehide(); f.swap();
  assert.ok(f.stops() > before);
  assert.equal(f.pauses.at(-1), true);
  assert.equal(f.selected(), '北行');
  f.events.pageshow();
  assert.equal(f.pauses.at(-1), false);
  assert.deepEqual(f.spoken, ['北行','南行']);
});

test('starting in motion allows road updates but no hits; a real break expires in motion', () => {
  const f = fixture(true), hit = f.get('.air-hit');
  for (const s of ['.air-hit','.air-next','.air-more','.rg-preview']) assert.equal(f.get(s).disabled, true);
  hit.onclick({}); // Queued event after movement began.
  f.swap();
  assert.deepEqual(f.spoken, ['北行','南行']);
  assert.equal(f.selected(), '南行');
  assert.equal(f.get('.air-body strong').textContent, '南行');
  f.move(false);
  assert.equal(hit.disabled, false);
  for (let i = 0; i < 19; i++) hit.onclick({});
  assert.equal(f.get('.air-bench').hidden, true);
  hit.onclick({});
  f.move(true); f.swap(); f.advance(59999);
  assert.equal(f.get('.air-bench').hidden, false);
  assert.equal(f.get('.air-body strong').textContent, '北行');
  assert.equal(f.pauses.at(-1), true);
  assert.equal(f.spoken.length, 2);
  f.advance(1);
  assert.equal(f.get('.air-bench').hidden, true);
  assert.equal(f.pauses.at(-1), false);
  assert.deepEqual(f.spoken, ['北行','南行','北行']);
  assert.equal(hit.disabled, true);
});
