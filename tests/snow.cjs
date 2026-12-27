const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('fs').readFileSync(__dirname+'/../web/snow.js','utf8');
function boot(memory=new Map()){
  const attrs=new Set(), listeners={};
  const addEventListener=(event,f)=>listeners[event]=f;
  const window={addEventListener};
  const document={addEventListener,getElementById:()=>null,documentElement:{
    toggleAttribute:(k,v)=>v?attrs.add(k):attrs.delete(k)
  }};
  vm.runInNewContext(source,{document,window,localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},
    clearTimeout(){},setTimeout(){}});
  return {snow:window.TNSnow,attrs,document,listeners};
}
test('flakes require a fresh current snow observation',()=>{
  const {snow,attrs,document,listeners}=boot();
  const current=code=>({code,observedAt:Date.now()});
  for(const c of [71,73,75,77,85,86,0,61,80,95,null]){
    snow.weather(current(c),'ready');
    assert.equal(attrs.has('data-snowfall'),[71,73,75,77,85,86].includes(c));
  }
  snow.weather(current(71),'error');assert(!attrs.has('data-snowfall'));
  snow.weather({code:75,observedAt:Date.now()-1800001},'ready');assert(!attrs.has('data-snowfall'));
  snow.weather(current(73),'ready');document.hidden=true;listeners.visibilitychange();
  assert(!attrs.has('data-snowfall'));
});
test('switch hides both snow effects and survives reopening',()=>{
  const memory=new Map(),a=boot(memory);
  a.snow.weather({code:71,observedAt:Date.now()},'ready');
  a.snow.change(false);
  assert(!a.attrs.has('data-snowfall'));assert(a.attrs.has('data-snow-off'));
  const b=boot(memory);assert(!b.snow.enabled);
  b.snow.change(true);a.listeners.storage({key:'tn.snow.off'});
  assert(a.attrs.has('data-snowfall'));assert(!a.attrs.has('data-snow-off'));
});
