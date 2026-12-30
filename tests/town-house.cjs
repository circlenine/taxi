'use strict';
// Exercise the real house controller against a local DOM and a fake shared board.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const scripts=['town','town-house'].map(name=>new vm.Script(
 fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8'),{filename:name+'.js'}));
class Element{
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.attrs={};this.children=[];this.style={}}
 setAttribute(k,v){this.attrs[k]=v}
 set innerHTML(_x){throw new Error('plain text only')}
 append(...items){this.children.push(...items)}
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function setup({house={},coins=0,board,...extra}={}){
 const previews=[],writes=[],rides=[];
 const w={document:{createElement:tag=>new Element(tag)},TNInteriors:{
  draw(c,state){previews.push({...state})},ride(c,i){rides.push(i)}
 }};
 w.window=w;vm.createContext(w);scripts.forEach(script=>script.runInContext(w));
 const s={house,coins,selected:2,xp:0,book:[],fish:[],best:0,...extra};
 let scene=[],shop=0;
 const ui={board,shop:()=>shop++,
  text:label=>new Element('p',label),
  row(...items){const row=new Element('div');row.append(...items);return row},
  picture(x,y,draw){draw({});return new Element('canvas')},
  modal(title,...items){
   scene=[new Element('h1',title)];
   function add(n){scene.push(n);n.children.forEach(add)}
   items.forEach(add)
  },
  button(id,label,onclick){return Object.assign(new Element('button',label),{id,onclick})},
  persist:message=>writes.push(message)
 };
 const api=w.TNHouse.create(s,ui);
 const get=id=>scene.find(el=>el.id===id);
 const click=id=>{const b=get(id);assert.ok(b,'no button '+id);b.onclick()};
 function input(content){
  const field=scene.find(el=>el.tag==='textarea');
  assert.ok(field,'missing textarea');
  if(content!==undefined){field.value=content;field.oninput()}
  return field
 }
 const plain=()=>scene.map(el=>el.textContent).join('\n');
 return {...api,s,click,get,input,plain,writes,rides,previews,shops:()=>shop}
}

test('sanitizes restored state, never credits offline time, respects active 45s boundary',()=>{
 const a=setup({house:{room:77,vehicle:2,owned:0,seconds:45,notes:[' ',' a ',null,'a'],pin:'bogus',turns:-9,claimed:NaN}});
 assert.equal(a.s.room,1);assert.equal(a.s.vehicle,0);assert.equal(a.s.pin,'');
 assert.deepEqual([...a.s.house.notes],['a']);
 [0,-1,Infinity,NaN,1e9].forEach(a.tick);
 for(let i=0;i<2699;i++)a.tick(1/60);
 assert.equal(a.writes.length,0);a.tick(1/60);
 assert.equal(a.s.coins,4);assert.equal(a.writes.length,1);
 a.tick(13);
 const b=setup({house:JSON.parse(JSON.stringify(a.s.house)),xp:100});
 b.tick(32);assert.equal(b.s.coins,6);assert.equal(b.s.house.paid,10);
 b.tick(45*9);assert.equal(b.s.coins,61);assert.equal(b.s.house.turns,11);
 b.open('daily');assert.match(b.plain(),/カイト　Lv.3/);
 assert.match(b.plain(),/次の街レベルまで 125 XP/);
 b.click('shop');assert.equal(b.shops(),1)
});
test('upgrades and vehicles preview, guard spending and persist ownership, equipment affects wages',()=>{
 const a=setup({coins:79});
 a.open('room');a.click('upgrade');assert.equal(a.previews.at(-1).room,2);
 assert.equal(a.get('buy').disabled,true);a.click('buy');assert.equal(a.s.coins,79);
 a.click('cancel');a.s.coins=5000;
 for(const cost of [80,240,600,1500]){
  const before=a.s.coins;
  a.click('upgrade');const old=a.get('buy');a.click('buy');old.onclick();
  assert.equal(a.s.coins,before-cost)
 }
 assert.equal(a.s.room,5);assert.equal(a.get('upgrade'),undefined);
 a.click('garageList');assert.deepEqual(a.rides,[1,2,3,4]);
 for(const i of [1,2,3,4]){
  a.click('ride'+i);assert.equal(a.previews.at(-1).vehicle,i);
  a.click('buy');assert.equal(a.s.vehicle,i)
 }
 assert.equal(a.s.coins,600);a.tick(45);assert.equal(a.s.coins,636);
 a.click('ride0');assert.equal(a.s.vehicle,0);
 const b=setup({house:a.s.house});
 b.open('room');b.click('garageList');b.click('ride4');
 assert.equal(b.s.vehicle,4);assert.equal(b.s.coins,0);
 b.tick(45);assert.equal(b.s.coins,36)
});
test('goals can be redeemed once across refresh and reload',()=>{
 const a=setup({best:40,book:[1,2,2,2,1],fish:[2,1,2,1,0]});
 a.open('daily');a.click('prize0');assert.equal(a.s.coins,0);
 const old=a.get('prize1');a.click('prize1');old.onclick();a.click('prize1');
 assert.equal(a.s.coins,40);a.click('prize2');a.click('prize3');
 assert.equal(a.s.coins,105);assert.ok(a.get('prize11'));
 const b=setup({house:a.s.house,best:50});
 b.open('daily');b.click('prize1');assert.equal(b.s.coins,0)
});
test('private notes are inert, editable, pinned, removable only with confirmation, never uploaded',()=>{
 let requests=0;
 const a=setup({board:{available:()=>true,list:()=>requests++,post:()=>requests++}});
 a.open('board');a.click('write');a.input('  ');assert.equal(a.get('saveNote').disabled,true);
 const unsafe='<img onerror="test">\nお店で待ち合わせ';
 a.input(unsafe);a.click('saveNote');assert.ok(a.plain().includes(unsafe));
 a.click('pin0');assert.equal(a.s.pin,unsafe);a.click('write');a.input('別のメモ');a.click('saveNote');
 assert.ok(a.plain().indexOf(unsafe)<a.plain().indexOf('別のメモ'));
 a.click('edit1');a.input('別のメモ');a.click('saveNote');assert.match(a.plain(),/同じ内容/);
 a.input('変更');a.click('saveNote');assert.equal(a.s.pin,'変更');
 a.click('pin1');assert.equal(a.s.pin,'');a.click('pin1');
 a.click('remove1');a.click('cancel');assert.equal(a.s.pin,'変更');
 a.click('remove1');a.click('confirmRemove');assert.equal(a.s.pin,'');
 assert.deepEqual([...a.s.house.notes],['別のメモ']);assert.equal(requests,0)
});
test('shared requires explicit separate confirmation. Only own entries can be removed or copied. No shared text is persisted automatically',async()=>{
 const events=[],items=[{id:'other',hero:1,text:'ほかの人'},{id:'mine',hero:2,text:'<script>自分</script>'}];
 const board={available:()=>true,list:async()=>items,
  post:async body=>{events.push(body);return true},remove:async id=>{events.push(id);return true}};
 const a=setup({board,house:{notes:['個人用'],pin:'個人用'}});
 a.open('board');assert.equal(a.get('onlyMe').attrs['aria-pressed'],'true');
 a.click('everyone');await settle();
 assert.ok(a.plain().includes(items[1].text));
 assert.equal(a.get('removeShared0'),undefined);assert.equal(a.get('copyShared0'),undefined);
 assert.equal(a.get('pin1'),undefined);
 a.click('writeShared');assert.equal(a.input().value,'');
 const draft='川沿いに集合';a.input(draft);a.click('saveNote');a.click('cancel');
 assert.equal(a.input().value,draft);assert.deepEqual(events,[]);
 a.click('saveNote');a.click('confirmShared');a.click('confirmShared');await settle();
 assert.deepEqual(events,[draft]);assert.deepEqual([...a.s.house.notes],['個人用']);assert.equal(a.s.pin,'個人用');
 a.click('copyShared1');assert.equal(a.input().value,items[1].text);
 assert.equal(a.s.house.notes.length,1);a.click('saveNote');assert.equal(a.s.house.notes.length,2);
 a.click('everyone');await settle();a.click('removeShared1');a.click('confirmShared');await settle();
 assert.deepEqual(events,[draft,'mine']);assert.equal(a.s.pin,'個人用')
});
test('shared unavailable, rejected or cancelled never leaks private text or reopens overlay',async()=>{
 const a=setup();a.open('board');a.click('everyone');assert.match(a.plain(),/利用できません/);
 let resume;
 const board={available:()=>true,list:async()=>{throw Error('private error')},post:async()=>false};
 const b=setup({board});b.open('board');b.click('everyone');await settle();
 assert.match(b.plain(),/読み込めません/);assert.doesNotMatch(b.plain(),/private error/);
 board.list=async()=>[];b.click('refreshBoard');await settle();
 b.click('writeShared');b.input('共有');b.click('saveNote');b.click('confirmShared');await settle();
 assert.match(b.plain(),/投稿できません/);
 board.list=()=>new Promise(resolve=>{resume=resolve});
 b.open('board');b.click('everyone');b.cancel();b.open('room');
 resume([{hero:1,text:'stale',id:'ignored'}]);await settle();
 assert.match(b.plain(),/マイルーム/);assert.doesNotMatch(b.plain(),/stale/);
 assert.equal(b.writes.length,0)
});
