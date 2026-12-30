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
const priorPieces=['wxyz','zyxw','x'],prior=new Blob(priorPieces);
const priorHashes=priorPieces.map(s=>createHash('sha256').update(s).digest('hex'));
const older=['older release 44','edition 45','ef'];
const oldPins=older.map(value=>({size:Buffer.byteLength(value),parts:Array.from({length:Math.ceil(value.length/4)},(_,i)=>createHash('sha256').update(value.slice(i*4,i*4+4)).digest('hex'))}));
const dataScript = source('slot-data.js')
  .replace(/const reusableSize=\d+;/,'const reusableSize=2;')
  .replace(/const deltaSize=\d+;/,'const deltaSize=4;')
  .replace(/const olderBuilds=\[[^;]+;/,'const olderBuilds='+JSON.stringify(oldPins)+';')
  .replace(/const legacySize=\d+;/,'const legacySize='+prior.size+';')
  .replace(/const legacyParts=\[[^\]]+\];/,'const legacyParts='+JSON.stringify(priorHashes)+';')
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

function mount(cached = null, noSpace = false, unpaired = false, illustrated = false) {
  const phases=[];
  const timers = new Map(), observers = new Set(), watches = new Map();
  const calls = [], popups = [], outgoing = [], transfers = [], ports = [];
  const gate = { moving: false, current: true, locked: false };
  const values = new Map([
    ['ledger', 'trip-secret'], ['gear', 'gear-secret'],
    [key + '/ledger', 'trip-secret'], [key + '/gear', 'gear-secret'],
    ['another-game/bg.story21.lens', 'another-secret'], [key + '/bg.story21.lens', 'low']
  ]);
  if(cached) values.set(key+'/installed','046');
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
      append(...items) { for (const child of items) { if(child.className==='tn-inline-source')child.contentWindow=app.loader(child.src);
        child.parent = this; this.children.push(child); } },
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
    open(){throw Error('must not open a new tab')},
    loader(url) {
      const popup = { url, origin: new URL(url).origin, postMessage(m, to) { outgoing.push([structuredClone(m), to]); } };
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
  if(illustrated)document.documentElement.dataset.slot='illustrated';
  vm.runInContext(dataScript, app);
  const data = app.TNSlotData;
  let checked;
  app.TNSlotData = {
    ...data,
    // Tiny fixtures use a plain suffix. Real indexed reconstruction has
    // its own test below, with different orders and an omitted file.
    reconstruct(prefix,base){return new Blob([prefix,base])},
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
  // Install an inert test identity for the synchronous tap tests below.
  // The real handoff is exercised with a throwaway publisher key separately.
  const fixture=shellScript.replace('let installer=null,source=null,',
    "let installer='https://fixture.invalid/asset?slot=046',source='https://fixture.invalid',");
  vm.runInContext(unpaired?shellScript:fixture, app);
  const current = () => gate.current;
  const control = app.TNCarSlot.attach(shell, {key, current, phase:(...args)=>phases.push(args)}, () => calls.push('stopCar'), () => gate.moving);
  const find = selector => shell.querySelector(selector==='iframe'?'.tn-slot-frame':selector);
  const play = find('.tn-play-slot'), setup = find('.tn-slot-setup'), install = find('.tn-slot-get');
  function message(payload, extra = {}) {
    const popup = popups.at(-1);
    app.emit('message', {source: popup, origin: popup?.origin, data: {tag, edition:'046', ...payload}, ...extra});
  }
  return {
    app, document, shell, canvas, bar, gate, calls, timers, observers, watches, values, ports, outgoing, transfers, popups,
    control, find, play, setup, install, message, phases,
    changed() { for (const fn of observers) fn([]); },
    async settle() { await new Promise(resolve => setImmediate(resolve)); await checked?.catch(noop); await new Promise(resolve => setImmediate(resolve)); }
  };
}

test('illustrated cabinet loads the pinned story directly and never asks for separate faces',async()=>{
  assert.match(source('index.html'),/<html [^>]*data-slot="illustrated"/);
  const h=mount(sample,false,true,true);
  assert.equal(h.app.TNSlotData.illustrated,true);
  await h.control.autostart();
  assert.equal(h.popups.length,0);
  assert.equal(h.ports.length,1);
  assert(h.find('iframe'));
  h.control.destroy()
});

test('unpaired illustrated cabinet rejects a different edition and a damaged file before local replacement',async()=>{
  const h=mount(prior,false,true,true);
  await h.control.autostart();
  assert(!h.find('iframe'));assert.equal(h.popups.length,0);
  for(const file of [prior,new Blob(['abcde!'])]){
    await h.control.importIllustrated(file);
    assert(!h.find('iframe'));assert(!h.calls.includes('write'))
  }
  h.gate.moving=true;
  await h.control.importIllustrated(sample);
  assert(!h.find('iframe'));assert(!h.calls.includes('write'));
  h.gate.moving=false;
  await h.control.importIllustrated(sample);
  assert(h.find('iframe'));assert.equal(h.calls.filter(k=>k==='write').length,1);
  assert.equal(h.ports.length,1);assert.equal(h.popups.length,0);
  await h.control.importIllustrated(sample);
  assert.equal(h.ports.length,1);
  h.control.destroy()
});

test('a silent provider gets one reconnect while local selection stays available',async()=>{
  for(const stage of ['waiting','reconnecting','failed']){
    const h=mount(prior,false,false,true);
    await h.control.autostart();
    const timeout=()=>[...h.timers].find(([,ms])=>ms===20000)[0];
    const late=timeout(),first=h.popups[0];
    assert.equal(h.phases.at(-1)[0],'connecting');
    if(stage!=='waiting'){
      late();
      assert.equal(h.popups.length,2);
      assert.equal(h.phases.at(-1)[0],'connecting');
      h.message({kind:'ready'},{source:first});
      assert.equal(h.outgoing.length,0)
    }
    if(stage==='failed'){
      timeout()();
      assert.equal(h.phases.at(-1)[0],'failed');
      assert.equal(h.popups.length,2);
      assert(!h.find('.tn-inline-source'))
    }
    const count=h.popups.length;
    await h.control.importIllustrated(sample);
    late();h.message({kind:'ready'});h.message({kind:'pack',blob:prior});
    assert.equal(h.popups.length,count);assert.equal(h.ports.length,1);
    assert.equal(h.calls.filter(c=>c==='write').length,1);
    assert(!h.find('.tn-inline-source'));assert(h.find('iframe'));
    h.control.destroy()
  }
});

test('after one missing handshake the new provider can complete 040 without user input',async()=>{
  const h=mount(prior,false,false,true);
  await h.control.autostart();
  const old=h.find('.tn-inline-source');
  old.onerror();
  assert.equal(h.popups.length,2);
  assert(!old.isConnected);
  h.message({kind:'ready'});
  assert.equal(h.outgoing[0][0].release,'040');
  old.onerror();
  h.message({kind:'pack',blob:sample});await h.settle();
  assert.equal(h.ports.length,1);
  assert.equal(h.calls.filter(c=>c==='write').length,1);
  h.control.stop();await h.control.autostart();
  assert.equal(h.popups.length,2);assert.equal(h.ports.length,2);
  h.control.destroy()
});

test('a resumed connection retries an offline start but never a sign-in failure',async()=>{
  const h=mount(prior,false,false,true);
  h.app.navigator.onLine=false;await h.control.autostart();
  assert.equal(h.popups.length,0);
  h.app.navigator.onLine=true;
  await h.app.emit('online');await h.app.emit('online');
  assert.equal(h.popups.length,1);
  h.message({kind:'ready'});h.message({kind:'failed',signIn:true});
  await h.app.emit('online');await h.control.autostart();
  assert.equal(h.popups.length,1);assert.equal(h.ports.length,0);
  await h.control.importIllustrated(sample);assert.equal(h.ports.length,1);
  h.control.destroy()
});

test('the selected verified file survives an interrupted storage read without trusting the bad save',async()=>{
  for(const fault of ['missing','damaged','unavailable']){
    const h=mount(null,false,true,true);
    await h.control.autostart();
    h.app.TNSlotData.storage=async(id,action)=>{
      if(action==='write')return;
      if(fault==='unavailable')throw Error('snapshot not available');
      return fault==='missing'?null:new Blob(['abcde!'])
    };
    await h.control.importIllustrated(sample);
    assert.equal(h.ports.length,1);assert(!h.values.has(key+'/installed'));
    h.find('iframe').emit('load');await h.ports[0].receive({kind:'init'});
    assert.equal(await h.ports[0].sent[0].blob.text(),'abcdef');
    await h.ports[0].receive({kind:'draw',room:0});
    assert.match(h.phases.at(-1)[1],/一時利用中/);
    h.control.destroy()
  }
});

test('a selected file never launches behind the picker or across a change of account or movement',async()=>{
  for(const end of ['return','moving','changed','destroyed']){
    const h=mount(null,false,false,true);
    await h.control.autostart();h.control.offscreen();
    h.document.hidden=true;h.document.emit('visibilitychange');
    await h.control.importIllustrated(sample);
    assert.equal(h.ports.length,0);
    assert.equal(h.calls.filter(k=>k==='write').length,1);
    if(end==='moving')h.gate.moving=true;
    if(end==='changed')h.gate.current=false;
    if(end==='destroyed')h.control.destroy();
    h.changed();h.document.hidden=false;h.document.emit('visibilitychange');
    await h.control.autostart();await h.control.autostart();
    assert.equal(h.ports.length,end==='return'?1:0);
    if(end!=='destroyed')h.control.destroy()
  }
});

test('a failed illustrated transfer never starts the mixed legacy player',async()=>{
  const h=mount(prior,false,false,true);
  await h.control.autostart();
  h.message({kind:'ready'});
  h.message({kind:'failed'});await h.settle();
  assert(!h.find('iframe'));assert.equal(h.ports.length,0);
  assert(!h.calls.includes('write'));
  await h.control.retry();h.message({kind:'ready'});
  h.message({kind:'pack',blob:sample});await h.settle();
  assert(h.find('iframe'));assert.equal(h.ports.length,1);h.control.destroy()
});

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
  assert.deepEqual(h.calls, ['stopCar','get:'+key+'/installed','read']); assert(!h.setup.hidden);
  assert.equal(h.popups.length, 1);
  h.gate.moving = true; h.changed(); h.install.onclick();
  assert(h.play.disabled && h.setup.hidden); assert.equal(h.popups.length, 1);
  h.control.destroy();
});

test('only the active installer window, exact origin and tag can transfer a file', async () => {
  const h = mount();
  await h.play.click();
  const first = h.popups.at(-1);
  h.install.click();
  const sender = h.popups.at(-1);
  assert.notEqual(sender, first);
  for (const extra of [{source:first}, {source:{}}, {origin:'null'}, {origin:sender.origin + '.invalid'}]) {
    h.message({kind:'ready'}, extra); h.message({kind:'pack',blob:sample}, extra);
  }
  h.message({kind:'pack', tag:'obsolete', blob:sample});
  h.message({kind:'pack', blob:{size:sample.size}}); h.message({kind:'pack', blob:null});
  assert.deepEqual(h.calls, ['stopCar','get:'+key+'/installed','read']); assert.deepEqual(h.outgoing, []);
  h.message({kind:'ready'});
  assert.deepEqual(h.outgoing, [[{tag,kind:'hello',edition:'046',release:'040',reuse:false},sender.origin]]);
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

test('invalid downloads or cached bytes never start a player, and cancelled checks cannot save', async () => {
  const h = mount(new Blob(['abcde!']));
  await h.play.click();
  assert(!h.setup.hidden); assert.equal(h.ports.length, 0);
  assert.equal(h.find('input'),undefined);
  h.message({kind:'ready'});
  h.message({kind:'pack',blob:new Blob(['!bcdef'])}); await h.settle();
  assert(!h.calls.includes('write')); assert(!h.find('iframe'));
  h.message({kind:'pack',blob:sample});
  h.gate.moving = true; h.changed(); await h.settle();
  assert(!h.calls.includes('write')); assert(!h.find('iframe'));
  h.control.destroy();
});

test('the sandbox receives only its game saves and never reads or writes ledger or gear data', async () => {
  const h = mount(sample);
  await h.play.click();
  const frame = h.find('iframe'), port = h.ports[0];
  assert(frame.inert && h.bar.hidden);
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
  assert.deepEqual(Object.keys(boot).sort(),['blob','canRetry','kind','values']);
  assert.equal(boot.canRetry,false);
  assert.equal(boot.kind,'boot'); assert.equal(await boot.blob.text(),'abcdef');
  assert.deepEqual(boot.values,[['bg.story21.lens','low']]);
  assert.deepEqual(h.calls.filter(c => c.startsWith('get:')),['get:' + key + '/installed', 'get:' + key + '/bg.story21.lens']);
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
    assert(frame.inert && h.bar.hidden && nav.hidden);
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
    assert(port.closed && !frame.isConnected && (end==='error' ? h.bar.hidden && !h.setup.hidden : !h.bar.hidden) && nav.hidden, end);
    assert.equal(h.timers.size + h.watches.size,0,end);
    assert.equal(h.canvas.getAttribute('aria-hidden'),undefined);
    assert(!h.shell.classList.contains('tn-slot-wide'));
    await port.receive({kind:'save',key:'bg.story21.lens',value:'stale'});
    assert.equal(h.values.get(key + '/bg.story21.lens'),'low');
    if (end !== 'destroy') h.control.destroy();
    assert.equal(h.observers.size + h.app.listeners.size + h.document.listeners.size,0,end);
  }
});

test('busy tabs allow reopening and startup timeout offers recovery', async () => {
  const h = mount(sample);
  h.gate.locked = true; await h.play.click();
  assert(!h.find('iframe') && !h.bar.hidden && !h.play.disabled);
  h.gate.locked = false; await h.play.click();
  const [timeout] = [...h.timers].find(([,ms]) => ms === 15000);
  timeout();
  assert.equal(h.phases.at(-1)[1],'本編の起動がタイムアウトしました');
  assert(!h.find("iframe") && h.bar.hidden && !h.setup.hidden && !h.install.disabled);
  assert.equal(h.timers.size,0);
  h.control.destroy();
});

test('a failed legacy frame gets a full reconnection window even after teardown',async()=>{
  const h=mount(prior);
  await h.control.autostart();
  const [quick]=[...h.timers].find(([,ms])=>ms===1250);
  quick();
  await h.ports[0].receive({kind:'error',name:'QuotaExceededError'});
  assert.equal(h.phases.at(-1)[1],'本編を起動できませんでした');
  assert(!h.find('iframe'));
  await h.control.retry();
  assert.equal(h.popups.length,2);
  assert.deepEqual([...h.timers.values()],[20000]);
  h.message({kind:'ready'});h.message({kind:'pack',blob:sample});await h.settle();
  assert(h.find('iframe'));assert(h.calls.includes('write'));
  h.control.destroy();
});

test('only real quota failures report storage limits, with distinct playback and heartbeat errors',async()=>{
  const quota=mount(sample);
  quota.app.TNSlotData.start=()=>{throw Object.assign(new Error(),{name:'QuotaExceededError'})};
  await quota.control.autostart();await quota.settle();
  assert.equal(quota.phases.at(-1)[1],'保存領域の上限に達しました');
  quota.control.destroy();
  for(const stalled of [false,true]){
    const h=mount(sample);h.app.Date={now:()=>0};
    await h.control.autostart();
    await h.ports[0].receive({kind:'draw',room:0});
    if(stalled){
      h.app.Date.now=()=>9000;
      const [pulse]=[...h.timers].find(([,ms])=>ms===1000);
      pulse();
    }else await h.ports[0].receive({kind:'error'});
    assert.equal(h.phases.at(-1)[1],stalled?'本編の応答が止まりました':'本編を再生できなくなりました');
    assert.equal(h.timers.size,0);h.control.destroy();
  }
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
  assert(page('?slot=046').offered(key));
  assert(page('?slot=040').offered(key));
  assert(!page('?slot=047').offered(key));
  store.setItem(key+'/installed','047');
  assert(page('').offered(key));assert(page('').awaiting(key));
  assert(!page('').offered('other'));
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
  await h.play.click();h.message({kind:'ready'});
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
  await open().storage(key,'write',prior);
  await open().verifyLegacy(await open().storage(key,'read'));
  await assert.rejects(open().verify(await open().storage(key,'read')));
  await open().storage(key,'write',sample);
  assert.equal(await open().storage(key,'probe'),true);
  await open().verify(await open().storage(key,'read'));
  fail=true;
  await assert.rejects(open().storage(key,'write',new Blob(['wrong!'])),/out of room/);
  await open().verify(await open().storage(key,'read'));
  assert.equal(files.size,1);
});

test('one tap authorizes only the requested edition after local lookup and auto-plays on return', async () => {
  const h=mount();
  const attempt=h.play.click();
  assert.equal(h.popups.length,0);
  await attempt;
  assert(h.find('.tn-inline-source').hidden);
  assert.equal(h.popups.length,1);
  assert.equal(new URL(h.popups[0].url).search,'?slot=046');
  h.message({kind:'ready',edition:'044'});
  h.message({kind:'pack',blob:sample});
  assert.equal(h.outgoing.length,0);
  h.document.hidden=true;h.document.emit('visibilitychange');
  h.message({kind:'ready'});
  assert.deepEqual(h.outgoing.map(([m])=>m.kind),['hello']);
  h.message({kind:'progress',value:52});
  h.message({kind:'progress',value:200});
  assert.equal(h.find('progress').value,52);
  h.message({kind:'pack',blob:sample});await h.settle();
  assert.equal(h.outgoing.at(-1)[0].kind,'saved');
  assert.equal(h.values.get(key+'/installed'),'046');
  assert(!h.find('iframe'));
  h.document.hidden=false;h.document.emit('visibilitychange');
  assert(h.find('iframe'));assert.equal(h.ports.length,1);
  h.document.emit('visibilitychange');
  assert.equal(h.ports.length,1);
  h.control.stop();await h.play.click();
  assert(h.find('iframe'));assert.equal(h.ports.length,2);
  assert.equal(h.popups.length,1);
  h.control.destroy();
});

test('cached game opens locally with no request; stale or missing files trigger a fresh lookup', async () => {
  const h=mount(sample);
  await h.play.click();
  assert(h.find('iframe'));assert.equal(h.popups.length,0);
  h.control.destroy();
  for(const stale of [new Blob(['abcde!']),new Blob(['earlier edition']),null]){
    const j=mount(stale);
    j.values.set(key+'/installed','046');
    await j.play.click();
    assert(!j.find('iframe'));assert.equal(j.popups.length,1);
    assert.equal(j.values.get(key+'/installed'),undefined);
    j.message({kind:'ready'});j.message({kind:'pack',blob:sample});await j.settle();
    assert(j.find('iframe'));assert.equal(j.values.get(key+'/installed'),'046');
    j.control.destroy();
  }
});

test('same-page retry recovers from an unreachable provider with no file chooser',async()=>{
  const h=mount(null,true);
  const loader=h.app.loader;h.app.loader=()=>null;
  await h.play.click();
  assert(!h.setup.hidden && !h.install.disabled);
  assert.equal(h.find('a'),undefined);
  assert.equal(h.phases.at(-1)[0],'failed');
  assert.equal(h.find('input'),undefined);
  h.app.loader=loader;
  await h.control.retry();
  assert.equal(h.popups.length,1);
  h.message({kind:'ready'});h.message({kind:'pack',blob:sample});await h.settle();
  assert(h.find('iframe'));assert.equal(h.values.get(key+'/installed'),undefined);
  h.control.destroy();
});

test('cancellation, motion and profile changes revoke pending and deferred starts', async () => {
  for(const action of ['close','mobile','moving','profile','deferred','destroy']){
    const h=mount();
    await h.play.click();h.message({kind:'ready'});
    if(action==='close')h.find('.tn-slot-dismiss').click();
    if(action==='mobile')h.message({kind:'cancelled'});
    if(action==='deferred'){
      h.document.hidden=true;h.document.emit('visibilitychange');
      h.message({kind:'pack',blob:sample});await h.settle();
      assert(!h.find('iframe'));
    }
    if(action==='moving'||action==='deferred'){h.gate.moving=true;h.changed();}
    if(action==='profile'){h.gate.current=false;h.changed();}
    if(action==='destroy')h.control.destroy();
    if(!['mobile','deferred'].includes(action))assert.equal(h.outgoing.at(-1)[0].kind,'cancel');
    h.gate.moving=false;h.gate.current=true;h.changed();
    h.document.hidden=false;h.document.emit('visibilitychange');
    h.message({kind:'pack',blob:sample});await h.settle();
    assert(!h.find('iframe'));assert.equal(h.ports.length,0);
    assert.equal(h.calls.filter(s=>s==='write').length,action==='deferred'?1:0);
    if(action!=='destroy')h.control.destroy();
  }
});

test('blocked localStorage or a full game save keeps play alive in the tab and warns once', async()=>{
  for(const reason of ['SecurityError','QuotaExceededError']){
    const h=mount(null,true);
    const denied=()=>{throw Object.assign(Error('storage disabled'),{name:reason})};
    if(reason==='SecurityError')Object.defineProperty(h.app,'localStorage',{get:denied});
    else h.app.localStorage.setItem=denied;
    await h.play.click();h.message({kind:'ready'});h.message({kind:'pack',blob:sample});await h.settle();
    const first=h.ports[0];
    await first.receive({kind:'init'});await first.receive({kind:'draw',room:0});
    await first.receive({kind:'save',key:'bg.story21.lens',value:'stable'});
    await first.receive({kind:'save',key:'bg.story21.music',value:'off'});
    await first.receive({kind:'save',key:'bg.story21.music',value:null});
    await first.receive({kind:'save',key:'ledger',value:'rejected'});
    assert(!first.closed && h.find('iframe') && h.setup.hidden);
    const note=h.find('.tn-slot-note');
    assert.match(note.textContent,/進み具合/);assert.match(note.textContent,/一時利用/);
    assert.equal(h.values.get(key+'/bg.story21.lens'),'low');
    h.control.stop();await h.play.click();const second=h.ports[1];
    await second.receive({kind:'init'});await second.receive({kind:'draw',room:0});
    assert.deepEqual(second.sent[0].values,[['bg.story21.lens','stable']]);
    assert.match(note.textContent,/進み具合/);
    h.control.destroy();
    h.app.TNSlotData.storage=async()=>sample;
    const other=h.app.TNCarSlot.attach(h.shell,{key:'other',current:()=>true},noop,()=>false);
    await h.find('.tn-play-slot').click();
    await h.ports[2].receive({kind:'init'});
    assert.deepEqual(h.ports[2].sent[0].values,[]);
    await h.ports[2].receive({kind:'save',key:'bg.story21.lens',value:42});
    assert(h.ports[2].closed);
    other.destroy();
  }
});

test('an evicted package can reopen the installer within the next tap',async()=>{
  const h=mount(sample);
  h.control.destroy();
  assert(h.app.TNCarSlot.offered(key));
  h.app.TNSlotData.storage=async(id,mode)=>mode==='probe'?false:null;
  const control=h.app.TNCarSlot.attach(h.shell,{key,current:()=>true},noop,()=>false);
  await h.settle();
  assert.equal(h.popups.length,0);
  const attempt=h.find('.tn-play-slot').click();
  assert.equal(h.popups.length,0);
  await attempt;
  assert.equal(h.popups.length,1);
  control.destroy();
});

test('only the issuer can supply an endpoint, and the handoff clears the fragment',async()=>{
  const {generateKeyPairSync,sign}=require('node:crypto');
  const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const key=publicKey.export({type:'spki',format:'der'}).toString('base64');
  const origin='https://fixture.invalid';
  const endpoint=origin+'/asset?slot=046';
  const signature=sign('sha256',Buffer.from(endpoint),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64');
  const code=shellScript.replace(/const issuer='[^']+';/,"const issuer='"+key+"';")
    .replace('w.TNCarSlot={attach,offered,guard}', 'w.TNCarSlot={attach,offered,guard,ready,restore,address:()=>installer}');
  const values=new Map(),storage={
    setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)
  };
  async function page(arg){
    const location={href:'https://app.invalid/?slot=046'+(arg?'#tn-pair='+encodeURIComponent(JSON.stringify(arg)):'')};
    const window={location,sessionStorage:storage,localStorage:storage,history:{replaceState(_,x,url){location.href=url}}};
    vm.runInNewContext(code,{window,URL,atob,crypto:webcrypto,TextEncoder});
    assert.equal(location.href,'https://app.invalid/?slot=046');
    await window.TNCarSlot.ready;
    return window.TNCarSlot
  }
  assert.equal((await page()).address(),null);
  assert.equal((await page([endpoint+'.invalid',signature])).address(),null);
  assert.equal((await page([endpoint,'broken'])).address(),null);
  const approved=await page([endpoint,signature]);assert.equal(approved.address(),endpoint);
  assert(approved.offered('a'));
  const another=await page();assert.equal(another.address(),endpoint);
  assert(another.offered('b'));assert.equal(another.address(),null);
  await another.restore('b',()=>true);
  assert.equal(another.address(),null);
  assert.equal(values.get('a/source.046'),JSON.stringify([endpoint,signature]));
  for(const k of values.keys())if(k.startsWith('tn.'))values.delete(k);
  const restored=await page();
  assert(restored.offered('a'));
  await restored.restore('a',()=>true);
  assert.equal(restored.address(),endpoint);
  values.set('a/source.046',JSON.stringify([endpoint+'.invalid',signature]));
  const tampered=await page();assert(tampered.offered('a'));
  await tampered.restore('a',()=>true);
  assert.equal(tampered.address(),null);
});

test('the wardrobe explicitly offers to save before driving, and regular drive stays separate',async()=>{
 const h=mount(sample);await h.play.click();
 const port=h.ports[0],drive=h.find('.tn-slot-nav').children.find(b=>b.dataset.room==='4');
 h.find('iframe').emit('load');await port.receive({kind:'init'});
 await port.receive({kind:'draw',room:1});
 assert.equal(drive.textContent,'保存して走る');
 drive.click();assert.deepEqual(port.sent.at(-1),{kind:'wearAndDrive'});
 await port.receive({kind:'fitting'});
 assert.match(h.find('.tn-slot-note').textContent,/試着中/);
 await port.receive({kind:'draw',room:0});
 assert.equal(drive.textContent,'ドライブ');
 drive.click();assert.deepEqual(port.sent.at(-1),{kind:'view',room:4});
 h.control.destroy();
});

test('records panel starts saved slot without a click or network',async()=>{
  const h=mount(sample);
  await h.control.autostart();
  assert(h.find('iframe'));assert.equal(h.popups.length,0);
  assert(h.bar.hidden);
  h.control.destroy();
});
test('initial visit downloads in place, while motion blocks automatic play',async()=>{
  const h=mount();
  await h.control.autostart();
  assert.equal(h.popups.length,1);
  h.message({kind:'ready'});h.message({kind:'pack',blob:sample});await h.settle();
  assert(h.find('iframe'));h.control.destroy();
  const j=mount(sample);j.gate.moving=true;await j.control.autostart();
  assert(!j.find('iframe'));assert.equal(j.popups.length,0);j.control.destroy();
});

test('clean install exposes only the prologue and never asks for a package',async()=>{
  const h=mount(null,false,true);
  await h.control.autostart();
  assert.equal(h.find('input'),undefined);
  assert(h.setup.hidden);assert.deepEqual(h.phases.at(-1),['idle','本編未連携']);
  assert.equal(h.popups.length,0);
  for(let i=0;i<10;i++)h.changed();
  await h.settle();
  assert.equal(h.calls.filter(c=>c==='read').length,1);
  h.control.destroy();
});

test('automatic playback waits for visibility, an unobstructed view and an actual draw',async()=>{
  const h=mount(sample);
  h.gate.moving=true;
  await h.control.autostart();assert.equal(h.calls.length,0);
  h.gate.moving=false;h.changed();await h.settle();
  assert(h.find('iframe'));
  assert.equal(h.phases.at(-1)[0],'loading');
  h.find('iframe').emit('load');
  await h.ports[0].receive({kind:'init'});
  await h.ports[0].receive({kind:'draw',room:0});
  assert.equal(h.phases.at(-1)[0],'active');
  h.document.hidden=true;h.document.emit('visibilitychange');
  assert.equal(h.phases.at(-1)[0],'idle');
  assert(!h.find('iframe'));
  h.document.hidden=false;h.document.emit('visibilitychange');await h.settle();
  assert(h.find('iframe'));assert.equal(h.ports.length,2);
  h.control.offscreen();assert(!h.find('iframe'));
  h.changed();await h.settle();assert(!h.find('iframe'));
  await h.control.autostart();assert(h.find('iframe'));
  h.document.emit('keydown',{key:'Escape'});assert(!h.find('iframe'));
  await h.control.autostart();assert(!h.find('iframe'));
  await h.control.retry();assert(h.find('iframe'));
  h.control.destroy();
});

test('only verified account-local previous builds may run unpaired',async()=>{
  const h=mount(prior,false,true);
  await h.control.autostart();
  assert(h.find('iframe'));assert.equal(h.popups.length,0);
  assert.equal(h.values.get(key+'/installed'),'046');
  assert(!h.calls.includes('write'));assert(!h.calls.includes('network'));
  h.control.destroy();
  for(const bad of [new Blob(['wxyzzyxw!']),new Blob(['bad'])]){
    const j=mount(bad,false,true);
    await j.control.autostart();
    assert.equal(j.popups.length+j.ports.length,0);
    j.control.destroy()
  }
  const absent=mount(prior,false,true);absent.values.delete(key+'/installed');
  await absent.control.autostart();assert.equal(absent.ports.length,1);assert.equal(absent.popups.length,0);absent.control.destroy()
});
test('restoring old 044 and 045 is account-local and digest-checked even after losing the install marker',async()=>{
  for(const value of older){
    const h=mount(new Blob([value]),false,true);
    h.values.delete(key+'/installed');
    await h.control.autostart();assert.equal(h.ports.length,1);assert.equal(h.popups.length,0);
    h.control.destroy();
    const j=mount(new Blob([value.slice(0,-1)+'?']),false,true);
    await j.control.autostart();assert.equal(j.ports.length,0);j.control.destroy();
  }
});
test('authenticated update either boots the current build or resumes verified local bytes',async()=>{
  for(const end of ['offline','denied','outdated','corrupt','timeout','saved']){
    const h=mount(prior);
    await h.control.autostart();
    assert.equal(h.popups.length,1);assert.equal(h.ports.length,0);
    if(end==='offline')h.find('.tn-inline-source').onerror();
    else if(end==='outdated')h.message({kind:'ready',edition:'044'});
    else{
      h.message({kind:'ready'});
      if(end==='denied')h.message({kind:'failed',signIn:true});
      else if(end==='timeout')[...h.timers].find(([,ms])=>ms===45000)[0]();
      else h.message({kind:'pack',blob:end==='saved'?sample:prior});
    }
    await h.settle();
    assert.equal(h.ports.length,1);assert.equal(h.calls.includes('write'),end==='saved');
    assert.equal(h.values.get(key+'/installed'),'046');
    h.find('iframe').emit('load');await h.ports[0].receive({kind:'init'});
    const boot=h.ports[0].sent.find(m=>m.kind==='boot');
    assert.equal(await boot.blob.text(),await (end==='saved'?sample:prior).text());
    h.control.destroy()
  }
  const offline=mount(prior);offline.app.navigator.onLine=false;await offline.control.autostart();
  assert.equal(offline.popups.length,0);assert.equal(offline.ports.length,1);offline.control.destroy();
  const stale=mount(prior);await stale.control.autostart();
  stale.message({kind:'ready'});stale.gate.current=false;stale.message({kind:'failed'});
  assert.equal(stale.ports.length,0);stale.control.destroy();
  const fresh=mount();await fresh.control.autostart();
  fresh.message({kind:'ready'});fresh.message({kind:'pack',blob:prior});await fresh.settle();
  assert.equal(fresh.ports.length,0);assert(!fresh.calls.includes('write'));fresh.control.destroy()
});

test('same-page art patch needs a verified base and a verified combined release',async()=>{
 for(const [before,prefix,success] of [['ef','abcd',true],['ef','xxxx',false],['ef','abc',false],['gh','abcd',false]]){
   const h=mount(new Blob([before]));
   await h.control.autostart();h.message({kind:'ready'});
   assert.equal(h.outgoing[0][0].reuse,before==='ef');
   h.message({kind:'pack',blob:new Blob([prefix]),delta:true});
   await h.settle();await h.settle();
   assert.equal(h.calls.includes('write'),success);
   assert.equal(h.ports.length,before==='ef'?1:0);
   if(h.ports.length){
     h.find('iframe').emit('load');await h.ports[0].receive({kind:'init'});
     const boot=h.ports[0].sent.find(m=>m.kind==='boot');
     assert.equal(await boot.blob.text(),success?'abcdef':before)
   }
   h.control.destroy()
 }
});

test('only stable layout and decoded art report readiness, and scroll reuses verified bytes',async()=>{
 const h=mount(sample);
 await h.control.autostart();
 h.find('iframe').emit('load');await h.ports[0].receive({kind:'init'});
 const draw=(readyFaces,fits,room=0)=>h.ports[0].receive({kind:'draw',room,classic:true,readyFaces,fits});
 await draw(4,true);assert.doesNotMatch(h.phases.at(-1)[1],/TA卍I NOTE　スロット/);
 await draw(6,true);assert.match(h.phases.at(-1)[1],/TA卍I NOTE　スロット/);
 const bill=billing=>h.ports[0].receive({kind:'draw',room:0,classic:true,readyFaces:6,fits:true,billing});
 await bill('t01');assert.equal(h.phases.at(-1)[1],'全員モード　返事のない夜　1/6');
 await bill('t36');assert.equal(h.phases.at(-1)[1],'全員モード　夜明けの運賃　6/6');
 await bill('t37');assert.match(h.phases.at(-1)[1],/TA卍I NOTE　スロット/);
 await bill('p6');assert.match(h.phases.at(-1)[1],/個人編リレー　6\/6　主役 ポンコツ/);
 await bill('k1');assert.match(h.phases.at(-1)[1],/個人編リレー　1\/6　主役 カイト/);
 await bill('x2');assert.match(h.phases.at(-1)[1],/TA卍I NOTE　スロット/);
 assert.equal(h.ports[0].sent.filter(m=>m.kind==='soundSync').length,1);
 await draw(6,false,1);await draw(6,false);await draw(6,true);
 assert(!h.phases.some(([,label])=>label?.includes('はみ出し')));
 h.control.offscreen();assert(!h.find('iframe'));
 await h.control.autostart();assert.equal(h.ports.length,2);
 assert.equal(h.calls.filter(x=>x==='read').length,1);
 h.control.destroy()
});

test('040 reassembles matching files by name, omits newer files and rejects damaged updates',async()=>{
 const hash=b=>createHash('sha256').update(b).digest('hex');
 function head(tag,list){
   const header=Buffer.from(JSON.stringify(list)),prefix=Buffer.alloc(8);
   prefix.write(tag);prefix.writeUInt32LE(header.length,4);
   return Buffer.concat([prefix,header])
 }
 const before=new Blob([head('TN47',[['b',2],['retired',3],['a',3]]),'bbXXXaaa']);
 const prefix=Buffer.concat([head('TN40',[['changed',1],['a',3],['b',2]]),Buffer.from('Z')]);
 const target=Buffer.concat([prefix,Buffer.from('aaabb')]);
 const sourceData=source('slot-data.js')
   .replace(/const size=\d+;/,'const size='+target.length+';')
   .replace(/const parts=\[[^;]*;/,'const parts=["'+hash(target)+'"];')
   .replace(/const deltaSize=\d+;/,'const deltaSize='+prefix.length+';')
   .replace(/const prefixDigest='[^']+';/,"const prefixDigest='"+hash(prefix)+"';")
   .replace(/const reusableSize=\d+;/,'const reusableSize='+before.size+';');
 const w={};vm.runInNewContext(sourceData,{window:w,Blob,crypto:webcrypto});
 const d=w.TNSlotData,part=new Blob([prefix]);
 const result=await d.reconstruct(part,before);await d.verify(result);
 assert.deepEqual(Buffer.from(await result.arrayBuffer()),target);
 await assert.rejects(d.reconstruct(new Blob([Buffer.alloc(prefix.length)]),before));
 await assert.rejects(d.reconstruct(part,before.slice(1)));
 const modified=new Blob([before.slice(0,-1),'?']);
 await assert.rejects(d.verify(await d.reconstruct(part,modified)));
});
test('040 intro can appear before cabinet initialization and keeps navigation inert until ready',async()=>{
 const h=mount(sample);
 await h.control.autostart();h.find('iframe').emit('load');
 await h.ports[0].receive({kind:'init'});
 const draw=intro=>h.ports[0].receive({kind:'draw',room:0,classic:true,intro,readyFaces:6,fits:!intro});
 await draw(true);assert.equal(h.phases.at(-1)[0],'active');assert.match(h.phases.at(-1)[1],/序章/);
 const nav=h.find('.tn-slot-nav');
 assert.equal(nav.children[2].disabled,true);
 await draw(false);assert.equal(nav.children[2].disabled,false);assert.match(h.phases.at(-1)[1],/TA卍I NOTE　スロット/);
 h.control.destroy()
});
test('a login navigation can interrupt validation without losing or trusting the candidate',async()=>{
 const {generateKeyPairSync,sign}=require('node:crypto');
 const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 const pub=publicKey.export({type:'spki',format:'der'}).toString('base64');
 const endpoint='https://fixture.invalid/asset?slot=045';
 const signature=sign('sha256',Buffer.from(endpoint),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64');
 const code=shellScript.replace(/const issuer='[^']+';/,"const issuer='"+pub+"';")
   .replace('w.TNCarSlot={attach,offered,guard}', 'w.TNCarSlot={ready,address:()=>installer}');
 for(const valid of [true,false]){
   const map=new Map(),sessionStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
   function page(hash,crypto){
     const location={href:'https://app.invalid/?slot=040'+hash};
     const window={location,sessionStorage,history:{replaceState(_,x,url){location.href=url}}};
     vm.runInNewContext(code,{window,URL,atob,crypto,TextEncoder});return window.TNCarSlot
   }
   const link=[endpoint,valid?signature:'A'.repeat(86)+'=='];
   const away=page('#tn-pair='+encodeURIComponent(JSON.stringify(link)),{subtle:{importKey:()=>new Promise(()=>{})}});
   assert.equal(away.address(),null);
   const returned=page('',webcrypto);await returned.ready;
   assert.equal(returned.address(),valid?endpoint:null);
   assert.equal(map.has('tn.slot.pair.046.candidate'),false);
 }
});
test('a verified but outdated game can reconnect without another tab',async()=>{
 const h=mount(prior);await h.control.autostart();
 h.message({kind:'ready'});h.message({kind:'failed',signIn:true});
 await h.settle();h.find('iframe').emit('load');await h.ports[0].receive({kind:'init'});
 await h.ports[0].receive({kind:'draw',room:0,fits:true,readyFaces:6});
 await h.find('.tn-retry-040').click();assert.equal(h.popups.length,2);
 h.message({kind:'ready'});h.message({kind:'pack',blob:sample});await h.settle();
 assert(h.calls.includes('write'));assert.equal(h.ports.length,2);h.control.destroy()
});

test('a paired verified save has a short launch deadline and keeps its sound preference across scrolling',async()=>{
 const h=mount(prior);
 h.values.set(key+'/bg.story21.sound27','1');
 await h.control.autostart();
 const [quick]=[...h.timers].find(([,ms])=>ms===1250);
 quick();await h.settle();
 for(let i=0;i<2;i++){
   h.find('iframe').emit('load');
   const port=h.ports[i];
   await port.receive({kind:'init'});
   const report={kind:'draw',room:0,classic:false,billing:'t01',readyFaces:6,fits:true};
   await port.receive(report);await port.receive(report);
   assert.deepEqual(port.sent.filter(m=>m.kind==='soundSync'),[{kind:'soundSync',value:'1'}]);
   assert.equal(h.phases.at(-1)[1],'全員モード　返事のない夜　1/6');
   if(!i){h.control.offscreen();await h.control.autostart()}
 }
 assert.equal(h.popups.length,1);
 assert.equal(h.calls.filter(x=>x==='read').length,1);
 assert.equal(h.calls.includes('write'),false);
 h.control.destroy()
});
test('legacy autoplay parks earlier credits until the resume option is chosen',()=>{
 const window={TNTeam57:{prepare:text=>text}};
 vm.runInNewContext(source('legacy59.js'),{window});
 const fixture=`
 let mix32,mainHero=false,ensemble=true;
 mix32=ensemble&&!mainHero?Program32.create(record):null;
 const saved45=Continuation45.read(record);
 let autoRush41=saved45.rush,autoPool=saved45.pool;
 function next(){ if(beginBonus())return; }
 function save(){Continuation45.save(record,autoRush41,autoPool)}
 ({next,save,parked59,select(){requested59=true},get:()=>autoRush41})`;
 const updated=window.TNLegacy59(fixture,'game.js');
 const saved=new Map([['autoContinuation45',JSON.stringify({v:1,rush:{left:4,total:200},pool:{left:0}})]]);
 const record=(k,v)=>v==null?saved.get(k):saved.set(k,v);
 const Continuation45={
   read:read=>JSON.parse(read('autoContinuation45')),
   save:(write,rush,pool)=>write('autoContinuation45',JSON.stringify({v:1,rush,pool}))
 };
 const start=()=>vm.runInNewContext(updated,{window,record,Continuation45,manual:false,TNTeam57:{create:()=>({team:true})},S:{base:()=>({left:0})},beginBonus:()=>false});
 const first=start();first.next();assert.equal(first.get(),null);first.save();
 const second=start();second.next();assert.equal(second.get(),null);
 assert.equal(second.parked59.length,1);second.select();second.next();
 assert.deepEqual(second.get(),{left:4,total:200});assert.equal(second.parked59.length,0)
});

test('compact menu can only request the defined rooms in a visible running game',async()=>{
 const h=mount(sample);
 await h.control.autostart();
 const p=h.ports[0],send=action=>p.receive({kind:'cabinet',action});
 await send('drive');assert.equal(p.sent.length,0);
 await p.receive({kind:'draw',room:0,classic:true,readyFaces:6,fits:true});
 const n=p.sent.length;
 for(const action of [0,1,4,'view','boot','retry','watch','unknown'])await send(action);
 assert.equal(p.sent.length,n);
 await send('drive');assert.deepEqual(p.sent.at(-1),{kind:'view',room:4});
 await p.receive({kind:'draw',room:4});
 await send('dress');assert.equal(p.sent.length,n+1);
 await p.receive({kind:'draw',room:0});
 await send('dress');assert.deepEqual(p.sent.at(-1),{kind:'view',room:1});
 await send('close');assert(!h.find('iframe'));
 assert.equal(h.phases.at(-1)[0],'idle');
 h.control.destroy()
});

test('the same verified six portraits can come from the opening cache or the original local game',async()=>{
  // Use a tiny, deliberately out-of-order substitute. No private art in CI.
  const names=['d','s45','k45','a45','j','p'];
  const spec=names.map((name,i)=>[name,6-i,1]);
  const hash=createHash('sha256').update('dskajp').digest('hex');
  const fixture=source('slot-data.js')
    .replace(/const sheetSpec=\[[^;]+;/,'const sheetSpec='+JSON.stringify(spec)+';')
    .replace(/const galleryTag='[^']+';/,"const galleryTag='"+hash+"';")
    .replace('const gallerySize=3024760;','const gallerySize=6;')
    .replace('blob.size===105269713','blob.size===8');
  const w={};
  vm.runInNewContext(fixture,{window:w,Blob,crypto:webcrypto});
  const {sheets}=w.TNSlotData;
  for(const data of ['dskajp','-pjaksd-']){
    const {copy,cast}=await sheets(new Blob([data]));
    assert.equal(await copy.text(),'dskajp');
    assert.equal(Object.keys(cast).join(''),'dskajp');
    for(const name of names){
      const entry=cast[name[0]];
      assert.equal(entry.name,'cast39/'+name+'.webp');
      assert.equal(entry.blob.type,'image/webp');
      assert.equal(await entry.blob.text(),name[0])
    }
  }
  for(const bad of ['','dskaj','dskapj','-pjakxd-']){
    assert.equal(await sheets(new Blob([bad])),null)
  }
  assert.equal(await sheets({size:6}),null)
});

test('unpaired local opening waits for all six sheets, even when the game is absent',async()=>{
  const h=mount(null,false,true);
  h.control.destroy();
  let done,seen=0,missing=0;
  const library=new Promise(resolve=>{done=resolve});
  h.app.TNSlotData.localCast=()=>library;
  const register72={},plates={'counter-a':{}};
  for(const id of 'dskajp'){
    register72[id]={portrait:Array(2),action:Array(8)};
    for(const take of ['identity72','stride','attack72'])plates[take+'-'+id]={}
  }
  const cast={movie66:{register72,plates}};
  const control=h.app.TNCarSlot.attach(h.shell,{
    key,current:()=>true,waitingForCast:()=>true,
    useCast(v){assert.equal(v,cast);seen++},missingCast(){missing++}
  },noop,()=>false);
  const launch=control.autostart();
  await h.settle();assert.equal(missing,0);assert.equal(seen,0);
  done({cast});await launch;
  assert.equal(seen,1);assert.equal(missing,0);control.destroy()
});

test('an older preview cannot take over on a new device and unrelated files do not install',async()=>{
  const h=mount(null,false,true);
  h.control.destroy();
  let seen=0,missing=0;
  h.app.TNSlotData.localCast=async()=>({cast:{movie66:{plates:{'lead-d':{}}}}});
  const control=h.app.TNCarSlot.attach(h.shell,{
    key,current:()=>true,waitingForCast:()=>true,
    useCast(){seen++},missingCast(){missing++}
  },noop,()=>false);
  await control.autostart();
  assert.equal(seen,0);assert.equal(missing,1);
  assert.equal(await control.importCast(new Blob(['wrong file'])),false);
  assert.equal(seen,0);assert.equal(h.calls.includes('network'),false);control.destroy()
});

test('illustrated startup converts a verified local installation before pairing, without rewriting the file',async()=>{
  for(const unpaired of [true,false]){
    const h=mount(prior,false,unpaired,true);
    h.values.delete(key+'/installed');
    h.app.navigator.onLine=!unpaired;
    let converted=0;
    h.app.TNSlotData.restoreIllustrated=async input=>{
      assert.equal(input,prior);converted++;
      return sample
    };
    await h.control.autostart();
    assert.equal(h.popups.length,0);assert(!h.calls.includes('write'));
    assert.equal(h.ports.length,1);
    h.find('iframe').emit('load');await h.ports[0].receive({kind:'init'});
    const first=h.ports[0].sent.find(m=>m.kind==='boot');
    assert.equal(await first.blob.text(),'abcdef');assert.equal(first.canRetry,false);
    await h.ports[0].receive({kind:'draw',room:0});
    h.control.offscreen();
    await h.control.autostart();
    assert.equal(h.ports.length,2);
    assert.equal(converted,1);assert.equal(h.popups.length,0);
    h.control.destroy()
  }
});

test('the recovery path cannot run damaged or different-account bytes or bypass a movement lock',async()=>{
  const bad=new Blob(['wxyZzyxwx']),h=mount(bad,false,true,true);
  h.app.TNSlotData.restoreIllustrated=async()=>assert.fail('attempted unverified conversion');
  await assert.rejects(h.app.TNSlotData.verifyLegacy(bad));
  const w={document:h.document};
  vm.runInNewContext(dataScript,{window:w,Blob,crypto:webcrypto});
  await assert.rejects(w.TNSlotData.restoreIllustrated(prior));
  await h.control.autostart();
  assert.equal(h.ports.length,0);assert(!h.calls.includes('write'));
  h.control.destroy();
  for(const outcome of ['destroy','account','moving','offscreen']){
    const k=mount(prior,false,false,true);
    let finish,ready;
    const seen=new Promise(resolve=>{ready=resolve});
    k.app.TNSlotData.restoreIllustrated=()=>new Promise(resolve=>{finish=resolve;ready()});
    const job=k.control.autostart();
    await seen;
    if(outcome==='destroy')k.control.destroy();
    if(outcome==='account')k.gate.current=false;
    if(outcome==='moving')k.gate.moving=true;
    if(outcome==='offscreen')k.control.offscreen();
    finish(sample);await job;
    assert.equal(k.ports.length+k.popups.length,0);
    if(outcome==='offscreen'){await k.control.autostart();assert.equal(k.ports.length,1)}
    k.control.destroy()
  }
});

test('damaged first store yields to a verified separate save before any remote request',async()=>{
  for(const backup of [sample,prior]){
    const corrupt=new Blob(['abcde!']),h=mount(corrupt,false,false,true);
    let checked=0;
    h.app.TNSlotData.alternate=async(id,failed)=>{
      assert.equal(id,key+'/game');assert.equal(failed,corrupt);
      checked++;return backup
    };
    h.app.TNSlotData.restoreIllustrated=async input=>{assert.equal(input,prior);return sample};
    await h.control.autostart();
    assert.equal(checked,1);assert.equal(h.ports.length,1);
    assert.equal(h.popups.length,0);assert(!h.calls.includes('write'));
    h.control.destroy()
  }
});

test('lost provider and transfer resume automatically once, without retries on account errors or cancellation',async()=>{
  for(const ending of ['ready','signIn','wrongVersion','destroy','cancel','offline']){
    const h=mount(null,false,false,true);
    const at=ms=>[...h.timers].find(([,n])=>n===ms)?.[0];
    await h.control.autostart();
    if(ending==='wrongVersion')h.message({kind:'ready',edition:'044'});
    else if(ending==='signIn'){
      h.message({kind:'ready'});h.message({kind:'failed',signIn:true})
    }else{
      if(ending==='ready'){at(20000)();at(20000)()}
      else{h.message({kind:'ready'});at(45000)()}
      const retry=at(12000);assert(retry);
      if(ending==='cancel')h.control.cancel();
      if(ending==='destroy')h.control.destroy();
      if(ending==='offline')h.app.navigator.onLine=false;
      await retry();
      if(ending==='ready'||ending==='offline'){
        if(ending==='offline'){h.app.navigator.onLine=true;await h.app.emit('online')}
        h.message({kind:'ready'});h.message({kind:'pack',blob:sample});await h.settle();
        assert.equal(h.ports.length,1);assert.equal(h.calls.filter(v=>v==='write').length,1)
      }else assert.equal(h.popups.length,1)
    }
    assert(!at(12000));
    if(ending==='signIn'||ending==='wrongVersion'){
      await h.app.emit('online');await h.control.autostart();
      assert.equal(h.popups.length,1);assert.equal(h.timers.size,0)
    }
    h.control.destroy();assert.equal(h.timers.size,0)
  }
});

test('a stalled illustrated cabinet releases the old session and automatically resumes with one wallet',async()=>{
  for(const phase of ['boot','running']){
    const h=mount(sample,false,true,true);
    const at=ms=>[...h.timers].find(([,n])=>n===ms)?.[0];
    h.app.Date={now:()=>1};
    await h.control.autostart();
    if(phase==='boot')at(15000)();
    else{
      await h.ports[0].receive({kind:'draw',room:0});
      h.app.Date.now=()=>9100;at(1000)()
    }
    assert(h.ports[0].closed);assert.equal(h.ports.length,1);
    await at(2000)();
    assert.equal(h.ports.length,2);assert.equal(h.popups.length,0);
    assert.equal(h.calls.includes('write'),false);
    at(15000)();await at(4000)();at(15000)();
    assert.equal(h.timers.size,0);assert.equal(h.ports.length,3);
    h.control.destroy()
  }
});

test('recovery refuses a modified script or missing media even when the old input is intact',async()=>{
  const html=source('index.html');
  assert(html.indexOf('src="slot-restore.js?')>0);
  assert(html.indexOf('src="slot-restore.js?')<html.indexOf('src="slot-data.js?'));
  const w={document:{documentElement:{dataset:{slot:'illustrated'}}}};
  vm.runInNewContext(source('slot-restore.js'),{window:w});
  for(const release of ['44','45','46old','46','47']){
    const edit=w.TNRestore040(release);
    assert.throws(()=>edit('game.html',''));
    assert.equal(edit('unchanged.js','keep'),'keep')
  }
  assert.throws(()=>w.TNRestore040('unknown'));
  const hash=s=>createHash('sha256').update(s).digest('hex');
  const input={'game.html':'old','mix/skyline41.mp3':'music','cast39/k45.webp':'face','side45.js':'omit'};
  const meta=JSON.stringify(Object.entries(input).map(([k,v])=>[k,v.length]));
  const head=Buffer.alloc(8);head.write('TN45');head.writeUInt32LE(meta.length,4);
  const blob=new Blob([head,meta,...Object.values(input)]);
  const pin=hash(Buffer.from(await blob.arrayBuffer()));
  const catalog=hash(JSON.stringify(['cast39/k40.webp','game.html','mix/fanfare25.mp3']));
  const scripts=hash(JSON.stringify([['game.html','restored']]));
  const fixture=source('slot-data.js')
    .replace(/const olderBuilds=\[[^;]+;/,'const olderBuilds=[{size:'+blob.size+',parts:["'+pin+'"]}];')
    .replace("105269713:'45'",blob.size+":'45'")
    .replace(/fingerprint\(paths\)!=='[a-f0-9]+'/,"fingerprint(paths)!=='"+catalog+"'")
    .replace(/'45':'[a-f0-9]{64}'/,"'45':'"+scripts+"'");
  vm.runInNewContext(fixture,{window:w,Blob,crypto:webcrypto});
  const data=w.TNSlotData;
  await data.verifyLegacy(blob);
  w.TNRestore040=()=>()=>'changed';
  await assert.rejects(data.restoreIllustrated(blob),/本編を確認/);
  w.TNRestore040=()=>()=>'restored';
  const result=await data.restoreIllustrated(blob);
  assert.equal(await result.slice(0,4).text(),'TN40');
  assert.equal(await result.slice(-17).text(),'facerestoredmusic');
  assert.equal(await blob.slice(-4).text(),'omit');
  const other={document:w.document,TNRestore040:w.TNRestore040};
  vm.runInNewContext(fixture.replace(catalog,hash('missing')),{window:other,Blob,crypto:webcrypto});
  await other.TNSlotData.verifyLegacy(blob);
  await assert.rejects(other.TNSlotData.restoreIllustrated(blob),/素材/)
});

test('briefly unavailable storage and a sleeping tab recover on their own without opening a file picker',async()=>{
  const h=mount(null,false,true,true);
  let reads=0;
  h.app.TNSlotData.storage=async(id,action)=>{
    assert.equal(id,key+'/game');assert.equal(action,'read');
    if(++reads===1)throw Error('temporary storage error');
    return sample
  };
  await h.control.autostart();
  const again=[...h.timers].find(([,ms])=>ms===2000)[0];
  h.control.offscreen();h.document.hidden=true;
  await again();assert.equal(reads,1);assert.equal(h.ports.length,0);
  h.document.hidden=false;await h.control.autostart();
  assert.equal(reads,2);assert.equal(h.ports.length,1);
  assert.equal(h.popups.length,0);
  h.control.destroy()
});

test('a late local installation wakes only the current waiting account',async()=>{
  const h=mount(null,false,true,true);
  await h.control.autostart();
  h.app.TNSlotData.storage=async()=>sample;
  h.app.emit('storage',{key:'different/installed',newValue:'046'});await h.settle();
  assert.equal(h.ports.length,0);
  h.app.emit('storage',{key:key+'/installed',newValue:'046'});
  await h.settle();assert.equal(h.ports.length,1);
  h.app.emit('storage',{key:key+'/installed',newValue:'046'});
  await h.settle();assert.equal(h.ports.length,1);h.control.destroy()
});

test('a hung device file API gives way to an intact secondary store, and late results stay inert',async()=>{
  const timers=new Map(),bytes=new Map([[JSON.stringify(key),'v1']]);
  pieces.forEach((s,i)=>bytes.set(JSON.stringify([key,'v1',i]),Buffer.from(s)));
  let unblock;
  const w={document:{documentElement:{dataset:{slot:'illustrated'}}}};
  const ctx={window:w,crypto:webcrypto,Blob,TextEncoder,
    setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)},
    navigator:{storage:{getDirectory:()=>new Promise(done=>{unblock=done})}},
    indexedDB:{open(){
      const r={result:{transaction(){
        const tx={objectStore(){return {get(id){return {result:bytes.get(JSON.stringify(id))}}}}};
        setImmediate(()=>tx.oncomplete());return tx
      },close(){}}};
      setImmediate(()=>r.onsuccess());return r
    }}
  };
  vm.runInNewContext(dataScript,ctx);
  const task=w.TNSlotData.storage(key,'read');
  const alarm=[...timers].find(([,ms])=>ms===6000)[0];
  alarm();const game=await task;
  await w.TNSlotData.verify(game);
  unblock({getFileHandle:()=>assert.fail('late file handle was used')});
  assert.equal(await game.text(),'abcdef');
  assert.equal(timers.size,0)
});

test('a disconnected local installation retries a missing repair module even without pairing',async()=>{
  const h=mount(prior,false,true,true);
  h.app.navigator.onLine=false;
  h.app.TNSlotData.restoreIllustrated=async()=>{
    if(!h.app.navigator.onLine)throw Error('script offline');
    return sample
  };
  await h.control.autostart();
  for(const delay of [2000,4000])await [...h.timers].find(([,ms])=>ms===delay)[0]();
  assert.equal(h.popups.length+h.ports.length,0);
  h.app.navigator.onLine=true;await h.app.emit('online');
  assert.equal(h.ports.length,1);assert.equal(h.popups.length,0);
  assert(!h.calls.includes('write'));
  h.control.destroy()
});
