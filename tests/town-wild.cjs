'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/town-wild.js','utf8'),{window});
const wild=window.TNWild;
const plain=x=>JSON.parse(JSON.stringify(x));
const idList=g=>Array.from(g.choices(),c=>c.id);
const seed=(...rolls)=>()=>rolls.length?rolls.shift():.33;
function start(opts={}){
  const results=[];
  const g=wild.encounter({random:seed(.1,.4,.1),...opts,done:r=>results.push(plain(r))});
  function tap(id){
    assert.ok(idList(g).includes(id),id+' among '+idList(g));
    assert.equal(g.choose(id),true);g.step(5);
  }
  return {g,results,tap};
}
test('草むらの6種、色違いの境界と時刻で変わる出会い',()=>{
  const species=new Set();
  for(const hour of [8,23])for(let i=0;i<8;i++)for(const shiny of [false,true]){
    const {g,tap,results}=start({hour,random:seed((i+.1)/8,shiny?1/32-.00001:1/32,.6)});
    assert.equal(g.choose('combine'),false);
    tap('leave');assert.equal(g.choose('leave'),false);
    const {seen,won,caught,buddy,coins}=results[0];
    assert.equal(won,false);assert.equal(caught,false);assert.equal(buddy,null);assert.equal(coins,0);
    assert.equal(seen[0].rare,shiny);assert.equal(wild.name(seen[0]).startsWith('★'),shiny);
    assert.ok(wild.roster.includes(wild.name(seen[0]).replace('★','')));species.add(seen[0].id)
  }
  assert.equal(species.size,6)
});
test('お守りは1段階で1/32加算、最大4/32。境界では通常色になる',()=>{
  for(const charm of [-1,0,1,2,3,99])for(const rare of [false,true]){
    const odds=(1+Math.max(0,Math.min(3,charm)))/32;
    const {tap,results}=start({charm,random:seed(.5,odds-(rare?.000001:0),.25)});
    tap('leave');assert.equal(results[0].seen[0].rare,rare)
  }
});
test('攻撃で成功率が増し、大技を防いで反撃すると仲間に誘える。選択は一度だけ',()=>{
  for(const decision of ['adopt','stay']){
    const {g,tap,results}=start();
    const chance=()=>parseInt(g.choices().find(c=>c.id==='orb').label.match(/\d+/)[0],10);
    const initial=chance();
    g.choose('hit');assert.deepEqual(idList(g),[]);assert.equal(g.choose('leave'),false);
    for(let i=0;i<50;i++)g.step(.025);
    assert.ok(chance()>initial);
    tap('block');tap('hit');tap('hit');
    assert.deepEqual(idList(g),['adopt','stay']);assert.equal(results.length,0);
    tap(decision);tap('exit');g.step(9999);
    assert.equal(g.choose('exit'),false);assert.deepEqual(idList(g),[]);assert.equal(results.length,1);
    assert.equal(results[0].won,true);assert.ok(results[0].coins>0);
    assert.equal(!!results[0].buddy,decision==='adopt');
    assert.equal(results[0].caught,decision==='adopt')
  }
});
test('ほたる玉の直接捕獲と失敗。連続失敗で倒れても相棒は変わらない',()=>{
  const hit=start({random:seed(.8,0,.9,.17)});
  hit.tap('orb');hit.tap('exit');
  assert.ok(hit.results[0].buddy.rare);assert.equal(hit.results[0].caught,true);
  const pet=Object.freeze({id:4,rare:false,level:1});
  const miss=start({buddy:pet,random:()=>.99});
  for(let n=0;n<4;n++)miss.tap('orb');miss.tap('exit');
  assert.deepEqual(miss.results[0].buddy,pet);assert.equal(miss.results[0].won,false);
  assert.equal(miss.results[0].coins,0)
});
test('交代と合体には確認が必須。戻る操作では入れ替わらず、別れのアニメ中も二重決定しない',()=>{
  const pet=Object.freeze({id:0,rare:true,level:5});
  for(const choice of ['stay','replace','fuse']){
    const {g,tap,results}=start({buddy:pet,random:seed(.77,.9,0,.01)});
    tap('orb');assert.deepEqual(idList(g),['replace','fuse','stay']);
    tap('replace');tap('back');tap('fuse');tap('back');
    assert.equal(results.length,0);tap(choice);
    if(choice!=='stay'){
      const action=choice==='fuse'?'combine':'adopt';
      assert.equal(g.choose(action),true);g.step(.5);
      assert.equal(g.choose(action),false);assert.equal(results.length,0);g.step(1)
    }
    tap('exit');const r=results[0];
    assert.equal(r.fused,choice==='fuse');assert.equal(r.caught,choice!=='stay');
    assert.equal(r.seen.length,r.fused?2:1);
    if(r.fused){assert.ok(r.buddy.id>=6);assert.equal(r.buddy.rare,true)}
    else if(r.caught)assert.deepEqual(r.buddy,r.seen[0]);
    else assert.equal(r.buddy.id,pet.id);
    assert.equal(pet.level,5)
  }
});
test('合体後の4種がすべて出現し、再合体にも別の姿がある。相棒の成長上限は99',()=>{
  const found=new Set();
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
    const {tap,results}=start({buddy:{id:i,level:99,rare:false},random:seed(j/8,0,0,0)});
    for(const a of ['orb','fuse','combine','exit'])tap(a);
    const p=results[0].buddy;
    assert.ok(p.id>=6&&p.id<wild.roster.length);assert.notEqual(p.id,i);
    assert.equal(p.level,99);assert.ok(p.rare);found.add(p.id)
  }
  assert.equal(found.size,4)
});
test('戦闘と連れ歩きは乱数を消費せず、昼夜・全種の描画前後でキャンバスの変形を残さない',()=>{
  let depth=0,calls=0,pixels=0;
  const c={save(){depth++},restore(){depth--},scale(){},translate(){},fillRect(){pixels++},fillText(){}};
  for(let id=0;id<wild.roster.length;id++)for(const rare of [true,false]){
    const buddy={id,rare};
    const {g}=start({buddy,hour:rare?1:15,random:()=>{calls++;return .33}});
    const before=calls;
    wild.sprite(c,buddy,15,50,1,1000,-1);g.draw(c,200);
    assert.equal(depth,0);assert.equal(calls,before)
  }
  assert.ok(pixels>1000)
});

function readFrame(g){
  const labels=[],pixels=new Set();
  const ctx={save(){},restore(){},scale(){},translate(){},
    fillRect(...args){assert.ok(args.every(Number.isFinite));pixels.add(this.fillStyle)},
    fillText(s){labels.push(s)}};
  g.draw(ctx);
  return {labels,pixels}
}
test('雷撃は発動時に15MPだけ消費。連打と再描画は無効で、ためた魔法で倒しても仲間を選べる',()=>{
  let casts=0,rolls=0;
  const stats={hp:50,mp:15,cast(){casts++;this.mp-=15;return true}};
  const {g,tap,results}=start({stats,random:()=>{rolls++;return .33}});
  assert.deepEqual(idList(g),['hit','block','magic','orb','leave']);
  assert.equal(g.choices()[2].label,'雷撃 15MP');
  const initial=readFrame(g);
  assert.ok(initial.labels.includes('12/24'));assert.ok(initial.labels.includes('MP 15'));
  tap('block');
  assert.equal(g.choose('magic'),true);assert.equal(g.choose('magic'),false);
  assert.equal(casts,1);assert.equal(stats.mp,0);
  const before=rolls;
  g.step(.52);const strike=readFrame(g);assert.ok(strike.pixels.has('#9456fe'));
  assert.ok(strike.labels.includes('MP 0'));assert.ok(strike.labels.some(t=>t.includes('24 ダメージ')));
  g.step(.24);readFrame(g);g.step(.4);assert.equal(rolls,before);
  assert.deepEqual(idList(g),['adopt','stay']);assert.equal(g.choose('magic'),false);
  tap('adopt');tap('exit');assert.equal(results[0].won,true);assert.equal(results[0].caught,true);
  assert.equal(casts,1);assert.equal(stats.hp,50)
});
test('MP不足・詠唱失敗時は消費も反撃もなく、水の案内が出る。体力0でも最低1から始まる',()=>{
  for(const mp of [14,15]){
    let calls=0;
    const stats={hp:0,mp,cast(){calls++;return false}};
    const {g,tap,results}=start({stats});
    tap('block');
    assert.equal(g.choose('magic'),false);assert.equal(calls,mp===14?0:1);
    assert.equal(stats.mp,mp);assert.equal(g.choices()[0].label,'反撃 ×2');
    const {labels}=readFrame(g);assert.ok(labels.includes('1/24'));
    assert.ok(labels.some(t=>t.includes('お水')));
    tap('leave');assert.equal(results[0].won,false)
  }
  assert.equal(start().g.choose('magic'),false)
});
test('雷撃が効いた後はほたる玉の確率が上がり、敵の反撃は街の体力を減らさない',()=>{
  const stats={hp:100,mp:73,cast(){this.mp-=15;return true}};
  const {g,tap}=start({stats});
  const chance=()=>parseInt(g.choices().find(c=>c.id==='orb').label.match(/\d+/)[0],10);
  const before=chance();tap('magic');assert.ok(chance()>before);
  const {labels}=readFrame(g);
  assert.ok(labels.includes('19/24'));assert.ok(labels.includes('MP 58'));
  assert.equal(stats.hp,100);assert.equal(stats.mp,58)
});

test('Direct taps guard or attack only in battle. They never spend MP or confirm a farewell',()=>{
 const {g,tap,results}=start({buddy:{id:0,level:3},stats:{mp:8,cast(){throw Error('unwanted cast')}}});
 assert.equal(g.choices().find(o=>o.id==='magic').disabled,true);
 assert.equal(g.choices().find(o=>o.hint).id,'hit');
 for(const [x,y] of [[NaN,133],[190,132],[88,39],[288,188],[288,133]])assert.equal(g.tap(x,y),false);
 assert.equal(g.tap(284,65),true);assert.equal(g.tap(284,65),false);
 g.step(2);assert.equal(g.choices().find(o=>o.hint).id,'block');
 assert.equal(g.tap(88,117),true);g.step(2);
 for(let n=0;n<3&&idList(g).includes('hit');n++){g.tap(284,65);g.step(2)}
 assert.deepEqual(idList(g),['replace','fuse','stay']);tap('replace');
 assert.equal(g.tap(88,117),false);assert.equal(g.tap(284,65),false);
 assert.deepEqual(idList(g),['adopt','back']);assert.equal(results.length,0)
});
