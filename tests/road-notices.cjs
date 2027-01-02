'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const source = readFileSync(join(__dirname,'..','web','road51.js'),'utf8');
const at = label => Date.parse(label + '+09:00');
const settle = () => new Promise(resolve => setImmediate(resolve));
const notice = (fields = {}) => ({
  id:'zone-2027', title:'規制予定', detail:'車両通行禁止', publisher:'主催者',
  url:'https://example.org/plan/', original:'https://example.org/plan/full.pdf',
  hint:'対象区域', special:true, image:'roads/original-2027.webp',
  windows:[['2027-01-02T10:00','2027-01-02T19:00']], ...fields
});
const feed = (...notices) => ({asOf:'2027/01/02', notices});
const ids = rows => Array.from(rows, row => row.id);

// No real network, wall-clock delays, geolocation or storage.
async function open(data, when = '2027-01-02T18:59') {
  let now = at(when), seq = 0;
  const timers = new Map(), calls = [], events = [];
  class Clock extends Date { static now(){return now} }
  const window = new EventTarget(), document = new EventTarget();
  const fixture = {
    window, document, calls, events, data,
    async send(type, target = window){
      target.dispatchEvent(new Event(type));
      await settle();
    },
    async advance(ms){
      const end = now + ms;
      for (;;) {
        const next = Array.from(timers).sort((a,b) => a[1].time - b[1].time)[0];
        if (!next || next[1].time > end) break;
        now = next[1].time;
        timers.delete(next[0]);
        next[1].fn();
        await settle();
      }
      now = end;
    }
  };
  window.addEventListener('tn-road51', () => events.push(now));
  vm.runInNewContext(source, {
    window, document, Date:Clock, URL, Event, AbortController,
    setTimeout(fn, delay){ timers.set(++seq, {fn, time:now + delay}); return seq; },
    clearTimeout(id){ timers.delete(id); },
    async fetch(url, options){
      calls.push({url, options});
      const value = fixture.data;
      if (typeof value === 'function') return value();
      return {ok:true, json:async() => value};
    }
  });
  await settle();
  fixture.api = window.TNRoad51;
  return fixture;
}

test('JST windows are half-open, sorted and independent of the taxi day', async () => {
  const {api} = await open(feed(
    notice({id:'night',windows:[['2027-01-02T22:00','2027-01-03T06:00'],['2027-01-01T22:00','2027-01-02T06:00']]}),
    notice({id:'long',windows:[['2026-12-31T00:00','2027-01-04T00:00']],start:'12/31',end:'01/03',special:false}),
    notice(),
    notice({id:'next',windows:[['2027-01-03T00:00','2027-01-03T10:00']]})
  ));
  assert.equal(api.failed,false);
  assert.equal(api.asOf,'2027/01/02');
  assert.equal(api.links.length,2);
  assert.deepEqual(ids(api.today(at('2027-01-02T05:59'))),['night','long','zone-2027','night']);
  assert.deepEqual(ids(api.today(at('2027-01-02T06:00'))),['long','zone-2027','night']);
  assert.deepEqual(ids(api.active(at('2027-01-02T10:00'))),['zone-2027','long']);
  assert.deepEqual(ids(api.active(at('2027-01-02T19:00'))),['long']);
  assert.deepEqual(ids(api.today(at('2027-01-02T23:59'))),['night','long']);
  assert.deepEqual(ids(api.today(at('2027-01-03T00:00'))),['night','next','long']);
  assert.deepEqual(ids(api.upcoming(at('2026-12-31T23:59'))),['night','zone-2027','night']);
  assert.deepEqual(ids(api.upcoming(at('2027-01-01T00:00'))),['night','zone-2027','night','next']);
  const [row, long] = api.active();
  assert.equal(row.start,'01/02 10:00');
  assert.equal(row.end,'01/02 19:00');
  assert.equal(row.from,at('2027-01-02T10:00'));
  assert.equal(row.until,at('2027-01-02T19:00'));
  assert.equal(long.end,'01/03');
  assert.equal('windows' in row,false);
  const {windows, ...rest} = notice();
  for (const [key, value] of Object.entries(rest)) assert.equal(row[key],value);
});

test('A malformed update is rejected as one unit and never supersedes the last valid source', async () => {
  const f = await open(feed(notice()));
  const original = f.api.active()[0];
  for (const bad of [
    null, {}, {asOf:'2027/02/29', notices:[]}, {...feed(notice()), extra:true},
    feed(notice(),notice()), feed(notice({windows:[]})),
    feed(notice({windows:[['2027-02-29T08:00','2027-03-02T09:00']]})),
    feed(notice({windows:[['2027-01-02T24:00','2027-01-03T02:00']]})),
    feed(notice({windows:[['2027-01-02T09:00Z','2027-01-03T09:00']]})),
    feed(notice({windows:[['2027-01-02T10:00','2027-01-02T10:00']]})),
    feed(notice({windows:[['2027-01-02T11:00','2027-01-02T13:00'],['2027-01-02T09:00','2027-01-02T12:00']]})),
    feed(notice({start:'02/30', end:'01/02'})),
    ...[{id:'../escape'},{title:'<script>'},{hint:''},{publisher:null},{special:'true'},
      {url:'javascript:alert(1)'},{original:'https://a@example.org/map.pdf'},{url:'http://example.org'},
      {image:'https://example.org/map.jpg'},{image:'roads/../test.jpg'},{image:'roads/x.svg'},
      {image:'roads/x.jpg?path'},{image:'roads/x.jpg" onerror="x'}]
      .map(fields => feed(notice({id:'fresh'}),notice(fields)))
  ]) {
    f.data = bad;
    await f.send('online');
    assert.equal(f.api.failed,true,JSON.stringify(bad));
    assert.equal(f.api.active().length,1);
    assert.equal(f.api.active()[0],original);
  }
  f.data = feed(notice({title:'更新後'}));
  await f.send('online');
  assert.equal(f.api.failed,false);
  assert.equal(f.api.active()[0].title,'更新後');
});

test('Resumption, network recovery and 15-minute foreground polling use a private-data-free GET', async () => {
  const f = await open(() => {throw new Error('offline')});
  assert.equal(f.api.failed,true);
  assert.equal(f.api.asOf,'');
  assert.equal(f.calls.length,1);
  assert.equal(f.calls[0].url,'data/road-notices.json');
  const options = f.calls[0].options;
  assert.equal(options.cache,'no-store');
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.redirect,'error');
  f.data = feed(notice());
  await f.send('online');
  assert.equal(f.api.failed,false);
  const before = f.events.length;
  await f.advance(60000);
  assert.equal(f.api.active().length,0);
  assert.equal(f.events.length,before+1);
  assert.equal(f.calls.length,2);
  await f.advance(14*60000);
  assert.equal(f.calls.length,3);
  assert.equal(f.events.length,before+1);
  f.document.hidden = true;
  await f.send('visibilitychange',f.document);
  await f.advance(16*60000);
  assert.equal(f.calls.length,3);
  f.document.hidden = false;
  await f.send('visibilitychange',f.document);
  assert.equal(f.calls.length,4);
  f.window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
  await settle();
  assert.equal(f.calls.length,5);
});

test('Timeout covers the body, ignores late completion and reports recovery without a data change', async () => {
  const f = await open(feed(notice()));
  let finish;
  f.data = () => ({ok:true,json:() => new Promise(resolve => { finish = resolve; })});
  await f.send('online');
  await f.send('online');
  assert.equal(f.calls.length,2);
  const before = f.events.length;
  await f.advance(10000);
  assert.equal(f.calls.at(-1).options.signal.aborted,true);
  assert.equal(f.api.failed,true);
  assert.equal(f.events.length,before+1);
  f.data = feed(notice());
  await f.send('online');
  finish(feed());
  await settle();
  assert.equal(f.api.failed,false);
  assert.equal(f.events.length,before+2);
  assert.equal(f.api.active().length,1);
});

test('JST midnight updates today even when no rule starts or ends at midnight', async () => {
  const f = await open(feed(notice()),'2027-01-01T23:59');
  const before = f.events.length;
  assert.equal(f.api.today().length,0);
  await f.advance(60000);
  assert.equal(f.events.length,before+1);
  assert.equal(f.api.today().length,1);
});

test('Every bundled road notice and local attachment is readable', async () => {
  const dir = join(__dirname,'..','web');
  const data = JSON.parse(readFileSync(join(dir,'data','road-notices.json'),'utf8'));
  const {api} = await open(data);
  assert.equal(api.failed,false);
  for(const item of data.notices){
    if (item.image) assert.ok(readFileSync(join(dir,item.image)).length);
    for(const [start, end] of item.windows){
      const row = api.active(at(start)).find(x => x.id === item.id);
      assert.equal(row.until,at(end));
      assert.ok(!api.active(at(end)).includes(row));
    }
  }
});
