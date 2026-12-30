const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../web/prologue.js'),'utf8');
const storageKey='sample/prologue-1',ids='dskajp';
const standard={d:0,s:0,k:0,a:0,j:0,p:0};
function episode(save={pt:100},db={value:JSON.stringify(save),writes:0}){
  let controls,step,blocked=false,fail=false;
  const applied=[],portraits=[],random=[];
  function node(tag){
    const children=[],parts=new Map(),flags=new Set();
    return {tag,children,style:{},append(...items){children.push(...items)},prepend(...items){children.unshift(...items)},
      focus(){},remove(){this.removed=true},setAttribute(k,v){this[k]=v},getContext:()=>({}),
      classList:{contains:x=>flags.has(x),add(...xx){xx.forEach(x=>flags.add(x))},
        remove(...xx){xx.forEach(x=>flags.delete(x))},toggle(x,on){if(on)flags.add(x);else flags.delete(x)}},
      querySelector(name){
        const child=children.find(el=>!el.removed&&(el.tag===name||'.'+el.className===name));
        if(child)return child;
        if(!parts.has(name))parts.set(name,node('div'));
        return parts.get(name)
      }};
  }
  const cast={registeredCast:true,portrait(c,id){portraits.push(id)}};
  const projection={TNCut66:cast,TNWear:{outfits(outfit){applied.push({...outfit})}}};
  const document={createElement:node,addEventListener(){},removeEventListener(){}};
  const window={TNFilm:{mount:()=>({projection,run(){},frame(){},destroy(){}})},
    TNControls(opts){controls=opts;return {bar:node(),more:node(),destroy(){},dismiss(){}}}};
  const localStorage={getItem:key=>key===storageKey?db.value:null,
    setItem(key,value){assert.equal(key,storageKey);if(fail)throw Error('quota');db.value=value;db.writes++}};
  vm.runInNewContext(src,{window,document,localStorage,Math:Object.assign(Object.create(Math),{random:()=>random.shift()??0}),
    setInterval(f){step=f;return 1},clearInterval(){step=null}});
  const game=window.TNPrologue.mount(node(),{key:'sample',blocked:()=>blocked,unified:true});
  game.show(true);
  const option=()=>controls.items().find(item=>item[0]==='shirt');
  return {game,db,applied,random,cast,projection,portraits,document,option,equipment:window.TNPrologue.equipment,read:()=>JSON.parse(db.value),
    block(on){blocked=on},fail(on){fail=on},advance(n){while(n-->0)step?.()},
    ready(){game.message('idle','本編未連携')},
    open(){
      option()[2]();
      const box=game.root.querySelector('.np-closet');
      const [head,shop,people,looks]=box.children;
      return {box,balance:head.children[1],close:head.children[2],draw:shop.children[0],status:shop.children[1],
        next:shop.children[2],people:people.children,styles:looks.children}
    }};
}

test('the local wardrobe is unavailable during handoff, before registration, while blocked, or in the installed player',()=>{
  const e=episode();
  assert(!e.option());e.ready();
  e.cast.registeredCast=false;assert(!e.option());
  e.cast.registeredCast=true;e.cast.faceKey='waiting';assert(!e.option());
  e.cast.faceKey='ready';e.cast.pendingMotion=true;assert(!e.option());
  e.cast.pendingMotion=false;e.block(true);assert(!e.option());
  e.block(false);e.document.hidden=true;assert(!e.option());
  e.document.hidden=false;assert.equal(e.option()[1],'衣装ガチャ');
  const view=e.open();
  e.block(true);view.draw.onclick();e.block(false);e.game.show(false);view.draw.onclick();
  assert(view.box.removed);assert(!e.option());
  e.game.show(true);e.game.message('active','');assert(!e.option());assert.equal(e.db.writes,0);
});

test('spin winnings fund a single atomic draw, double taps and unowned equipment cannot spend or grant a second item',()=>{
  const e=episode({pt:60,bonus:17,bonusWin:230});
  e.ready();const early=e.open();
  assert(early.draw.disabled);early.draw.onclick();assert.equal(e.db.writes,0);
  early.close.onclick();
  for(let n=0;n<200&&!e.db.writes;n++)e.advance(1);
  assert.equal(e.read().pt,100);assert.equal(e.db.writes,1);
  const v=e.open();
  e.advance(200);assert.equal(e.db.writes,1);
  assert(!v.draw.disabled);assert(v.styles.slice(1).every(b=>b.disabled));
  e.random.push(.51);v.draw.onclick();v.draw.onclick();
  assert.equal(e.db.writes,2);assert.deepEqual(e.read().closet.owned,[4]);assert.equal(e.read().pt,0);
  assert.equal(v.balance.textContent,'0 PT');assert.match(v.status.textContent,/チャコールウール/);
  assert.deepEqual(e.read().pending,[{n:17,total:230}]);
  v.styles[3].onclick();assert.equal(e.db.writes,2);assert.deepEqual(e.applied.at(-1),standard);
  v.styles[4].onclick();assert.deepEqual(e.applied.at(-1),{...standard,d:4});
  assert.equal(e.read().pt,0);assert.equal(e.db.writes,3);
});

test('all six unique jackets can be independently equipped, restored, and returned to the original look',()=>{
  const e=episode({pt:900});e.ready();const v=e.open();
  assert.equal(e.portraits.join(''),ids);
  for(let i=0;i<6;i++){
    v.draw.onclick();v.draw.onclick();
    assert.equal(e.read().pt,900-100*(i+1));
    v.people[i].onclick();v.styles[i+1].onclick();
  }
  assert(v.draw.disabled);v.draw.onclick();
  assert.deepEqual(e.read().closet.owned,[1,2,3,4,5,6]);
  const six={d:1,s:2,k:3,a:4,j:5,p:6};
  assert.deepEqual(e.applied.at(-1),six);assert.equal(e.read().pt,300);
  const fresh=episode(e.read());assert.deepEqual(fresh.applied.at(-1),six);
  fresh.ready();const view=fresh.open();
  view.people[3].onclick();view.styles[0].onclick();
  assert.deepEqual(fresh.applied.at(-1),{...six,a:0});assert.equal(fresh.read().pt,300);
  view.close.onclick();view.styles[5].onclick();assert.equal(fresh.db.writes,1);
  fresh.advance(150);
  assert.deepEqual(fresh.read().closet.equipped,{...six,a:0});
});

test('storage failure leaves the score and equipment intact; a retry is charged only once',()=>{
  const e=episode({pt:300});e.ready();const v=e.open();
  e.fail(true);v.draw.onclick();
  assert.equal(e.db.writes,0);assert.equal(v.balance.textContent,'300 PT');assert(!v.draw.disabled);
  assert.match(v.status.textContent,/PTは消費していません/);assert(v.styles[1].disabled);
  e.fail(false);v.draw.onclick();v.draw.onclick();
  assert.equal(e.db.writes,1);assert.equal(e.read().pt,200);
  e.fail(true);v.styles[1].onclick();assert.deepEqual(e.applied.at(-1),standard);
  e.fail(false);v.styles[1].onclick();assert.equal(e.read().pt,200);assert.equal(e.applied.at(-1).d,1);
  v.draw.onclick();assert.equal(e.read().pt,100);
  v.next.onclick();assert.equal(e.read().pt,100);
  v.draw.onclick();assert.equal(e.read().pt,0);assert.deepEqual(e.read().closet.owned,[1,2,3]);
});

test('invalid values and unauthorized equipment are ignored before the first portrait',()=>{
  const e=episode({pt:75,closet:{owned:[0,4,4,7,'1',null],equipped:{d:4,s:1,k:7,a:'4',j:-1,p:3,z:4}}});
  assert.deepEqual(e.applied[0],{...standard,d:4});
  e.ready();const v=e.open();assert(v.styles[1].disabled);assert(!v.styles[4].disabled);
  v.styles[1].onclick();assert.equal(e.db.writes,0);
});

test('the installed player receives only this account’s owned and equipped jackets',()=>{
  const e=episode({pt:25,closet:{owned:[2,6],equipped:{s:5,d:2,p:6}}});
  assert.deepEqual({...e.equipment('sample')},{...standard,d:2,p:6});
  assert.deepEqual({...e.equipment('other')},standard);
  e.db.value='broken';assert.deepEqual({...e.equipment('sample')},{});
  assert.equal(e.db.writes,0);
});

test('a stale cabinet cannot repeat a draw or erase a jacket bought in another tab',()=>{
  const first=episode({pt:200}),second=episode(null,first.db);
  first.ready();second.ready();const a=first.open(),b=second.open();
  a.draw.onclick();a.styles[1].onclick();b.draw.onclick();
  assert.equal(first.read().pt,100);assert.deepEqual(first.read().closet.owned,[1]);
  assert.equal(second.applied.at(-1).d,1);
  b.close.onclick();second.advance(140);
  assert.equal(first.read().pt,140);assert.equal(first.read().closet.equipped.d,1);
});
