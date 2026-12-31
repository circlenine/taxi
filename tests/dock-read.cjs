'use strict';
// The real dock in a small offline DOM. No weather, account or recovery requests.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const dock = new vm.Script(fs.readFileSync(__dirname + '/../web/dock51.js', 'utf8'));

function mount(storage = new Map(), state = 'stale') {
  function node() {
    const classes = new Set();
    const parts = new Map();
    return {
      dataset:{}, attrs:{}, listeners:{},
      classList:{
        add:k=>classes.add(k), contains:k=>classes.has(k),
        toggle:(k,on)=>on ? classes.add(k) : classes.delete(k)
      },
      setAttribute(k,v){this.attrs[k]=v},
      addEventListener(k,fn){this.listeners[k]=fn},
      contains(t){return this===t},
      focus(){}, append(){}, insertBefore(){}, replaceChildren(){},
      querySelector(k){
        if (k.startsWith('.tnSignal')) return null;
        if (!parts.has(k)) parts.set(k,node());
        return parts.get(k);
      },
      querySelectorAll(){return [0,1].map(()=>({...node(),children:[node(),node(),node()]}))}
    };
  }
  const signal=node(), bar=node(), panel=node();
  signal.dataset.state=state;
  signal.textContent='仕掛けが止まっているかもしれません。';
  const ids={taxiDock:node(),hFold:node(),tabs:node(),wakeTop:signal};
  const document={...node(),body:node(),getElementById:id=>ids[id],
    createElement:tag=>tag==='section'?panel:bar};
  const window={...node(),setInterval(fn){this.tick=fn}};
  const evData={at:'2026-12-20 08:00'};
  const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  dock.runInNewContext({document,window,evData,localStorage,MutationObserver:class {observe(){}}});
  const toggle=bar.querySelector('button');
  return {
    toggle:toggle.listeners.click, close:panel.querySelector('button').listeners.click,
    outside:()=>document.listeners.pointerdown({target:document.body}),
    escape:()=>document.listeners.keydown({key:'Escape',preventDefault(){}}),
    dot:()=>toggle.classList.contains('hasSignal'),
    label:()=>toggle.attrs['aria-label'], tick:window.tick, show:window.listeners.pageshow,
    panel, signal, evData
  };
}

test('詳しく → 閉じる persists only the read marker through refresh and reload',()=>{
  const storage=new Map(), ui=mount(storage);
  assert.ok(ui.dot());
  ui.outside();
  assert.ok(ui.dot());
  ui.toggle();
  assert.equal(ui.panel.hidden,false);
  ui.close();
  assert.equal(ui.panel.hidden,true);
  assert.equal(ui.dot(),false);
  assert.doesNotMatch(ui.label(),/注意/);
  assert.equal(ui.signal.dataset.state,'stale');
  assert.match(ui.signal.textContent,/止まって/);
  ui.signal.textContent+='（20時間）';
  ui.tick();
  ui.show();
  assert.equal(ui.dot(),false);
  assert.equal(mount(storage).dot(),false);
  ui.evData.at='2026-12-21 08:00';
  ui.tick();
  assert.ok(ui.dot());
});

test('all ways of closing acknowledge the same unknown warning, recovery rearms it',()=>{
  for (const action of ['toggle','escape','outside','close']) {
    const ui=mount(new Map(),'unknown');
    assert.ok(ui.dot());
    ui.toggle();
    ui[action]();
    ui.tick();
    assert.equal(ui.dot(),false,action);
    ui.signal.dataset.state='ok';
    ui.tick();
    assert.equal(ui.dot(),false);
    ui.signal.dataset.state='unknown';
    ui.tick();
    assert.ok(ui.dot());
  }
});

test('an arriving incident is not swallowed by the previous panel',()=>{
  const ui=mount();
  ui.toggle();
  ui.evData.at='2026-12-21 06:00';
  ui.tick();
  ui.close();
  assert.ok(ui.dot());
  ui.toggle();
  ui.close();
  assert.equal(ui.dot(),false);
});

test('private browsing retains the acknowledgement in memory, no dot for regular states',()=>{
  const ui=mount(null);
  ui.toggle();
  ui.close();
  ui.tick();
  assert.equal(ui.dot(),false);
  for(const state of ['ok','rest','']) assert.equal(mount(null,state).dot(),false);
});
