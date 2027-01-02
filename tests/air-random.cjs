'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const read = file => require('node:fs').readFileSync(require('node:path').join(__dirname,'../web',file),'utf8');
const noop = () => {};
const pref = 'profile/air-nav-v1';

// One realm per page load. Recreate the dashboard in-place for tab changes.
function page(storage, random=()=>0) {
  const nodes = {}, requests = [], drive = {moving:false,subscribe:noop,disconnect:noop};
  let selected, style;
  function node() {
    return {
      dataset:{},options:[],add(o){this.options.push(o)},replaceChildren(...items){this.options=items},
      toggleAttribute:noop,setAttribute:noop,removeAttribute:noop,remove:noop,
      showModal(){this.open=true},close(){this.open=false;this.onclose?.()}
    }
  }
  const $ = name => nodes[name] ??= node();
  const root = {...node(),querySelector:$,querySelectorAll:()=>[]};
  const document = {documentElement:{dataset:{town:'main'},matches:()=>false},querySelectorAll:()=>[],
    createElement:k=>k==='section'?root:node(),addEventListener:noop,removeEventListener:noop};
  const window = {addEventListener:noop,removeEventListener:noop,TNFreeDrive:{},TNDriveLog:{open:()=>drive},
    TNAirDesk:{director:()=>()=>({kind:'generic',title:'表示',speech:'この案内の詳細です。'}),refresh:async()=>{}},
    TNAirVoice:{create:()=>({stop:noop,destroy:noop,say(text,index,prefs){requests.push({text,index,style:prefs.style})}})}};
  const env=vm.createContext({window,document,Math:Object.assign(Object.create(Math),{random}),
    Option:class {constructor(text,value){this.text=text;this.value=value}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    MutationObserver:class{observe(){}disconnect(){}},setInterval:noop,clearInterval:noop});
  vm.runInContext(read('air-radio.js'),env);
  const {members}=window.TNAirRadio;
  window.TNAirRadio={members,create:()=>({select:k=>selected=k,style:s=>style=s,pause:noop,speak:noop,destroy:noop})};
  vm.runInContext(read('air.js'),env);
  const mount=()=>window.TNFreeDrive.mount({replaceChildren:noop,classList:{add:noop,remove:noop}},{key:'profile',current:()=>true});
  const view=mount();
  return {drive,requests,members,view,mount,
    get key(){return root.dataset.navigator},get face(){return selected},get style(){return style},
    get info(){return $('.air-navigator-info').textContent},get menu(){return $('.air-person')},
    click(name){$('.air-'+name).onclick()},choose(name,value){const el=$('.air-'+name);el.value=value;el.onchange()}
  }
}
test('random by default, exactly seven real navigators, no repeats in each cycle or at the boundary',()=>{
  const store=new Map(), picks=[];
  for(let n=0;n<21;n++){
    const p=page(store,()=>n%2?.999:0);
    assert.equal(p.menu.value,'random');
    assert.equal(p.menu.options[0].text,'ランダム');
    assert.equal(p.menu.options.length,8);
    assert.equal(p.face,p.key);
    const m=p.members.find(x=>x.key===p.key);
    assert.ok(m);
    p.click('sound');
    if(!p.requests.length)p.click('sound');
    assert.equal(p.requests.at(-1).index,m.index);
    p.click('more');
    assert.ok(p.info.includes(m.name));
    p.click('close');
    p.click('next');p.view.update();
    assert.equal(p.face,m.key);
    assert.notEqual(p.key,picks.at(-1));
    picks.push(p.key);
    if(picks.length%7===0)assert.equal(new Set(picks.slice(-7)).size,7);
    p.view.destroy();p.mount();
    assert.equal(p.key,m.key);
  }
});
test('explicit legacy selection, hidden face, and a change to random keep the correct voice and style',()=>{
  const store=new Map([[pref,JSON.stringify({person:'g',style:'female',sound:true,face:false})]]);
  const p=page(store);
  assert.equal(p.menu.value,'g');
  assert.equal(p.face,undefined);
  assert.equal(p.requests[0].style,'female');
  assert.equal(p.requests[0].index,6);
  p.click('restore-face');
  assert.equal(p.face,'g');
  p.choose('person','random');
  assert.equal(JSON.parse(store.get(pref)).person,'random');
  assert.equal(p.face,p.key);
  assert.equal(p.requests.at(-1).index,p.members.find(m=>m.key===p.key).index);
  const q=page(store);
  assert.equal(q.menu.value,'random');
  assert.notEqual(q.face,p.face);
  assert.equal(q.style,'female');
  q.choose('person','j');
  assert.equal(q.face,'j');
  assert.equal(page(store).face,'j');
  q.drive.moving=true;q.choose('person','random');
  assert.equal(q.menu.value,'j');
  assert.equal(q.face,'j');
});
test('invalid stored person or draw entries never become an extra navigator',()=>{
  const store=new Map([[pref,JSON.stringify({person:'missing'})],[pref+'/draw-v1',JSON.stringify({left:['missing'],last:'g'})]]);
  const p=page(store);
  assert.equal(p.menu.value,'random');
  assert.ok(p.members.some(m=>m.key===p.face));
});
