'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash, webcrypto } = require('node:crypto');
const vm = require('node:vm');

const source = name => readFileSync(join(__dirname, '../web', name), 'utf8');
const shellScript = source('slot.js');
const tag = 'tn-install-44', key = 'test-game';
const noop = () => {};
// A two-piece inert fixture lets the production verifier hash both chunks
// without reading, downloading or sharing any part of the private game.
const pieces = ['abcd', 'ef'], sample = new Blob(pieces);
const hashes = pieces.map(s => createHash('sha256').update(s).digest('hex'));
const dataScript = source('slot-data.js')
  .replace(/const size=\d+;/, 'const size=' + sample.size + ';')
  .replace(/const piece=\d+;/, 'const piece=' + pieces[0].length + ';')
  .replace(/const parts=\[[^\]]+\];/, 'const parts=' + JSON.stringify(hashes) + ';');

function events() {
  const listeners = new Map();
  return {
    listeners,
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
    emit(type, event) { return listeners.get(type)?.(event); }
  };
}

function mount(cached = null, noSpace = false) {
  const timers = new Map(), observers = new Set(), watches = new Map();
  const calls = [], popups = [], outgoing = [], transfers = [], ports = [];
  const gate = { moving: false, current: true, locked: false };
  const values = new Map([
    ['ledger', 'trip-secret'], ['gear', 'gear-secret'],
    [key + '/ledger', 'trip-secret'], [key + '/gear', 'gear-secret'],
    ['another-game/bg.story21.lens', 'another-secret'], [key + '/bg.story21.lens', 'low']
  ]);
  function node(type, name = '') {
    const classes = new Set(name.split(' ')), attrs = new Map();
    const el = {
      ...events(), type, className: name, dataset: {}, children: [], isConnected: true,
      classList: {
        contains: c => classes.has(c),
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        toggle(c) { return classes.has(c) ? !classes.delete(c) : !!classes.add(c); }
      },
      setAttribute: (n, v) => attrs.set(n, String(v)), getAttribute: n => attrs.get(n),
      removeAttribute: n => attrs.delete(n), focus: noop, scrollIntoView: noop,
      append(...items) { for (const child of items) { child.parent = this; this.children.push(child); } },
      remove() {
        this.isConnected = false;
        if (this.parent) this.parent.children = this.parent.children.filter(n => n !== this);
      },
      querySelector(s) {
        for (const child of this.children) {
          if (s.startsWith('.') ? child.className.split(' ').includes(s.slice(1)) : child.tag === s) return child;
          const result = child.querySelector(s);
          if (result) return result;
        }
      },
      tag: type, click() { if (!this.disabled) return this.onclick?.(); }
    };
    if (type === 'iframe') el.contentWindow = { postMessage: (...args) => transfers.push(args) };
    return el;
  }
  const shell = node('div'), stage = node('div', 'tnrx-stage'), canvas = node('canvas');
  const bar = node('div', 'tnrx-toolbar');
  shell.append(stage, bar); stage.append(canvas);
  const document = { ...events(), body: node('body'), documentElement: node('html'), createElement: node, hidden: false };
  const timer = (fn, delay) => { timers.set(fn, delay); return fn; };
  const clear = fn => timers.delete(fn);
  const app = vm.createContext({
    ...events(), document, Blob, URL, crypto: webcrypto,
    setTimeout: timer, setInterval: timer, clearTimeout: clear, clearInterval: clear,
    MutationObserver: class {
      constructor(fn) { this.fn = fn; }
      observe() { observers.add(this.fn); }
      disconnect() { observers.delete(this.fn); }
    },
    open(url) {
      const popup = { origin: new URL(url).origin, postMessage(m, to) { outgoing.push([structuredClone(m), to]); } };
      popups.push(popup); return popup;
    },
    fetch() { calls.push('network'); throw Error('Unexpected fetch'); },
    localStorage: {
      get length() { return values.size; }, key: n => [...values.keys()][n],
      getItem(k) { calls.push('get:' + k); return values.get(k); },
      setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k)
    },
    navigator: {
      geolocation: {
        watchPosition(fn) { watches.set(fn, true); return fn; },
        clearWatch(fn) { watches.delete(fn); }
      },
      locks: { async request(name, options, callback) { return callback(gate.locked ? null : {}); } }
    },
    MessageChannel: class {
      constructor() {
        const port = this.port1 = {
          closed: false, sent: [], postMessage(m) { this.sent.push(structuredClone(m)); },
          close() { this.closed = true; }, receive(data) { return this.onmessage({data}); }
        };
        this.port2 = {}; ports.push(port);
      }
    }
  });
  app.window = app;
  vm.runInContext(dataScript, app);
  const data = app.TNSlotData;
  let checked;
  app.TNSlotData = {
    ...data,
    verify(blob, update) {
      calls.push('verify');
      return checked = data.verify(blob, update);
    },
    async storage(id, action, blob) {
      assert.equal(id, key + '/game');
      calls.push(action);
      if (action === 'read') return cached;
      assert.equal(action, 'write');
      if (noSpace) throw Object.assign(new Error('quota'), {name:'QuotaExceededError'});
      cached = blob;
    }
  };
  vm.runInContext(shellScript, app);
  const current = () => gate.current;
  const control = app.TNCarSlot.attach(shell, {key, current}, () => calls.push('stopCar'), () => gate.moving);
  const find = selector => shell.querySelector(selector);
  const play = find('.tn-play-slot'), setup = find('.tn-slot-setup'), install = find('.tn-slot-get');
  function message(payload, extra = {}) {
    const popup = popups.at(-1);
    app.emit('message', {source: popup, origin: popup?.origin, data: {tag, ...payload}, ...extra});
  }
  return {
    app, document, shell, canvas, bar, gate, calls, timers, observers, watches, values, ports, outgoing, transfers, popups,
    control, find, play, setup, install, message,
    changed() { for (const fn of observers) fn([]); },
    async settle() { await checked?.catch(noop); await new Promise(resolve => setImmediate(resolve)); }
  };
}

test('no connection before a click, and blocked or inactive cabinets stay idle', async () => {
  const h = mount();
  h.changed();
  for (const [target, k, value] of [[h.gate,'moving',true], [h.document,'hidden',true],
    [h.gate,'current',false], [h.shell,'isConnected',false]]) {
    const before = target[k]; target[k] = value; h.changed();
    await h.play.onclick(); // Exercise the handler even if the button is disabled.
    target[k] = before; h.changed();
  }
  assert.deepEqual(h.calls, []); assert.equal(h.popups.length + h.ports.length + h.watches.size, 0);
  assert(!h.find('iframe')); assert(h.setup.hidden);
  await h.play.click();
  assert.deepEqual(h.calls, ['stopCar','read']); assert(!h.setup.hidden);
  assert.equal(h.popups.length, 0);
  h.gate.moving = true; h.changed(); h.install.onclick();
  assert(h.play.disabled && h.setup.hidden); assert.equal(h.popups.length, 0);
  h.control.destroy();
});

test('only the active installer window, exact origin and tag can transfer a file', async () => {
  const h = mount();
  await h.play.click(); h.install.click();
  const first = h.popups.at(-1);
  h.install.click();
  const sender = h.popups.at(-1);
  assert.notEqual(sender, first);
  for (const extra of [{source:first}, {source:{}}, {origin:'null'}, {origin:sender.origin + '.invalid'}]) {
    h.message({kind:'ready'}, extra); h.message({kind:'pack',blob:sample}, extra);
  }
  h.message({kind:'pack', tag:'obsolete', blob:sample});
  h.message({kind:'pack', blob:{size:sample.size}}); h.message({kind:'pack', blob:null});
  assert.deepEqual(h.calls, ['stopCar','read']); assert.deepEqual(h.outgoing, []);
  h.message({kind:'ready'});
  assert.deepEqual(h.outgoing, [[{tag,kind:'hello'},sender.origin]]);
  for (const blob of [new Blob(),new Blob(['abcdefg']),new Blob(['abcde!'])]) {
    h.message({kind:'pack',blob}); await h.settle();
    assert.deepEqual(h.outgoing.at(-1), [{tag,kind:'error'},sender.origin]);
    assert(!h.calls.includes('write')); assert(!h.find('iframe')); assert(!h.setup.hidden);
  }
  assert.equal(h.calls.filter(s => s === 'verify').length, 3);
  h.message({kind:'pack',blob:sample}); await h.settle();
  assert.equal(h.calls.at(-1), 'write');
  assert.deepEqual(h.outgoing.at(-1), [{tag,kind:'saved'},sender.origin]);
  assert(h.find('iframe').inert);
  h.control.destroy();
});

test('invalid file selection or cached bytes never start a player, and cancelled checks cannot save', async () => {
  const h = mount(new Blob(['abcde!']));
  await h.play.click();
  assert(!h.setup.hidden); assert.equal(h.ports.length, 0);
  const input = h.find('input');
  input.files = [new Blob(['!bcdef'])]; input.onchange(); await h.settle();
  assert(!h.calls.includes('write')); assert(!h.find('iframe'));
  input.files = [sample]; input.onchange();
  h.gate.moving = true; h.changed(); await h.settle();
  assert(!h.calls.includes('write')); assert(!h.find('iframe'));
  h.control.destroy();
});

test('the sandbox receives only its game saves and never reads or writes ledger or gear data', async () => {
  const h = mount(sample);
  await h.play.click();
  const frame = h.find('iframe'), port = h.ports[0];
  assert(frame.inert && !h.bar.hidden);
  assert.equal(frame.referrerPolicy,'no-referrer');
  assert.equal(frame.getAttribute('sandbox'),'allow-scripts allow-downloads');
  assert.match(frame.srcdoc,/default-src 'none'/); assert.match(frame.srcdoc,/connect-src blob:/);
  assert.equal(h.transfers.length,0); frame.emit('load');
  assert.equal(h.transfers.length,1);
  const [[token, target, transferred]] = h.transfers;
  assert.equal(token,'game-device-44'); assert.equal(target,'*'); assert.equal(transferred.length,1);
  await port.receive({kind:'init'}); await port.receive({kind:'init'});
  assert.equal(port.sent.length,1);
  const [boot] = port.sent;
  assert.deepEqual(Object.keys(boot).sort(),['blob','kind','values']);
  assert.equal(boot.kind,'boot'); assert.equal(await boot.blob.text(),'abcdef');
  assert.deepEqual(boot.values,[['bg.story21.lens','low']]);
  assert.deepEqual(h.calls.filter(c => c.startsWith('get:')),['get:' + key + '/bg.story21.lens']);
  const before = new Map(h.values);
  for (const k of ['gear','ledger','../ledger','../gear','bg.story21.x/ledger','another-game/bg.story21.lens']) {
    await port.receive({kind:'save',key:k,value:'unexpected'});
  }
  assert.deepEqual(h.values,before);
  await port.receive({kind:'save',key:'bg.story21.lens',value:'calm'});
  assert.equal(h.values.get(key + '/bg.story21.lens'),'calm');
  assert.equal(h.outgoing.length,0);
  h.control.destroy();
});

test('a valid draw mounts once, room controls use the port, and every exit releases the frame and GPS', async () => {
  for (const end of ['car','moving','hidden','offscreen','escape','expired','error','destroy']) {
    const h = mount(sample);
    await h.play.click();
    const frame = h.find('iframe'), nav = h.find('.tn-slot-nav'), port = h.ports[0];
    frame.emit('load'); await port.receive({kind:'init'});
    for (const room of [null,-1,1.5,5,'0']) await port.receive({kind:'draw',room});
    assert(frame.inert && !h.bar.hidden && nav.hidden);
    await port.receive({kind:'draw',room:0});
    assert(!frame.inert && h.bar.hidden && !nav.hidden);
    assert.equal(h.canvas.getAttribute('aria-hidden'),'true');
    await port.receive({kind:'expand'});
    assert.deepEqual(port.sent.at(-1),{kind:'zoom',full:true});
    nav.children.find(b => Number(b.dataset.room) === 4).click();
    assert.deepEqual(port.sent.at(-1),{kind:'view',room:4});
    await port.receive({kind:'draw',room:4});
    assert.equal(+h.shell.dataset.room,4);
    assert.deepEqual(port.sent.at(-1),{kind:'zoom',full:false});
    assert(!h.shell.classList.contains('tn-slot-wide'));
    await port.receive({kind:'expand'});
    assert(!h.shell.classList.contains('tn-slot-wide'));
    await port.receive({kind:'watch',id:3}); assert.equal(h.watches.size,1);
    if (end === 'car') nav.children.find(b => b.dataset.room === 'car').click();
    if (end === 'moving') { h.gate.moving = true; h.changed(); }
    if (end === 'hidden') { h.document.hidden = true; h.document.emit('visibilitychange'); }
    if (end === 'escape') h.document.emit('keydown',{key:'Escape'});
    if (end === 'expired') { h.gate.current = false; await port.receive({kind:'draw',room:4}); }
    if (end === 'error') await port.receive({kind:'error'});
    if (end === 'offscreen') h.control.offscreen();
    if (end === 'destroy') h.control.destroy();
    assert(port.closed && !frame.isConnected && !h.bar.hidden && nav.hidden, end);
    assert.equal(h.timers.size + h.watches.size,0,end);
    assert.equal(h.canvas.getAttribute('aria-hidden'),undefined);
    assert(!h.shell.classList.contains('tn-slot-wide'));
    await port.receive({kind:'save',key:'bg.story21.lens',value:'stale'});
    assert.equal(h.values.get(key + '/bg.story21.lens'),'low');
    if (end !== 'destroy') h.control.destroy();
    assert.equal(h.observers.size + h.app.listeners.size + h.document.listeners.size,0,end);
  }
});

test('busy tabs and a startup timeout leave the car available', async () => {
  const h = mount(sample);
  h.gate.locked = true; await h.play.click();
  assert(!h.find('iframe') && !h.bar.hidden && !h.play.disabled);
  h.gate.locked = false; await h.play.click();
  const [timeout] = [...h.timers].find(([,ms]) => ms === 15000);
  timeout();
  assert(!h.find('iframe') && !h.bar.hidden && !h.play.disabled);
  assert.equal(h.timers.size,0);
  h.control.destroy();
});

test('invitation survives a login redirect, then is scoped to the installing account', () => {
  const memory = new Map();
  const store = {
    getItem:k=>memory.get(k), setItem:(k,v)=>memory.set(k,v), removeItem:k=>memory.delete(k)
  };
  function page(path) {
    const window = {location:{href:'https://example.test/'+path}, sessionStorage:store, localStorage:store};
    vm.runInNewContext(shellScript,{window,URL});
    return window.TNCarSlot;
  }
  assert(!page('').offered(key));
  page('?slot=044');
  const next=page('');
  assert(next.offered(key));
  assert(next.offered(key));
  assert(!next.offered('other'));
  assert(!page('').offered(key));
  store.setItem(key+'/installed','044');
  assert(page('').offered(key));
  assert(!page('').offered('other'));
});

test('background reconciliation coalesces while the game is on screen', () => {
  const h=mount();
  const state={paint:null,pending:false};
  let occupied=true, count=0;
  const guarded=h.app.TNCarSlot.guard(()=>{state.pending=false;count++},state,()=>occupied);
  guarded();guarded();guarded();
  assert.equal(count,0);assert(state.pending);assert.equal(h.timers.size,1);
  const retry=state.paint;
  h.timers.delete(retry);
  occupied=false;retry();
  assert.equal(count,1);assert(!state.pending);
  guarded();assert.equal(count,2);
  h.control.destroy();
});

test('a quota error allows a tab-local re-open, never reuse on account switch', async () => {
  const h=mount(null,true);
  await h.play.click();h.install.click();
  h.message({kind:'pack',blob:sample});await h.settle();
  assert.equal(h.outgoing.at(-1)[0].kind,'temporary');
  assert(h.find('iframe'));
  h.control.destroy();
  const reattach = id => h.app.TNCarSlot.attach(h.shell,{key:id,current:()=>true},noop,()=>false);
  const second=reattach(key);
  await h.find('.tn-play-slot').click();
  assert(h.find('iframe'));assert.equal(h.calls.filter(a=>a==='read').length,1);
  second.destroy();
  // A new account always starts with its own storage and no temporary package.
  h.app.TNSlotData.storage=async id=>{assert.equal(id,'other/game');return null};
  const third=reattach('other');
  await h.find('.tn-play-slot').click();
  assert(!h.find('iframe'));assert(!h.find('.tn-slot-setup').hidden);
  third.destroy();
});

test('the on-device file survives reopen and an aborted replacement', async()=>{
  const files=new Map();
  let fail=false;
  const directory={
    async getFileHandle(name,{create}){
      if(!create&&!files.has(name))throw Error('No file');
      return {
        async getFile(){return files.get(name)},
        async createWritable(){
          let buffer;
          return {async write(data){buffer=data},async close(){
            if(fail)throw Object.assign(Error('out of room'),{name:'QuotaExceededError'});
            files.set(name,buffer)
          },async abort(){buffer=null}}
        }
      };
    }
  };
  const open=()=>{
    const window={};
    vm.runInNewContext(dataScript,{window,crypto:webcrypto,TextEncoder,Blob,navigator:{storage:{getDirectory:async()=>directory}}});
    return window.TNSlotData;
  };
  await open().storage(key,'write',sample);
  await open().verify(await open().storage(key,'read'));
  fail=true;
  await assert.rejects(open().storage(key,'write',new Blob(['wrong!'])),/out of room/);
  await open().verify(await open().storage(key,'read'));
  assert.equal(files.size,1);
});
