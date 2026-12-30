'use strict';
const vm=require('node:vm'),fs=require('node:fs');
const assert=require('node:assert/strict'),test=require('node:test');
const code=new vm.Script(fs.readFileSync(__dirname+'/../web/town-shadow.js','utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
function setup(prior={},random=()=>0){
  let panel=[],title='',now=0,frame=null;
  const online=new Set(),s={selected:0,coins:50,xp:0,lures:0,charm:0,people:Array.from({length:6},()=>({food:75,water:80})),...prior};
  const saves=[],ctx={fillText(){},fillRect(){}};
  const ui={
    live:i=>online.has(i),free:()=>!title,persist:msg=>saves.push({msg,save:clone(s.shadow)}),
    modal(t,...nodes){title=t;panel=nodes.flat()},
    row:(...a)=>a,text:t=>t,button:(id,label,run)=>({id,label,run}),
    close(){title='';panel=[]},
    picture(x,y,draw){draw(ctx);return {style:{},isConnected:true}}
  };
  const window={TNTown:{names:["","","","","","","新顔","新入り"]},performance:{now:()=>now},requestAnimationFrame:f=>frame=f};
  code.runInNewContext({window});
  const x=window.TNShadow.create({s,ui,random});
  function has(id){return panel.some(b=>b.id===id)}
  function press(id){
    const btn=panel.find(b=>b.id===id);
    assert.ok(btn,id+' missing from '+title+' '+panel.map(n=>n.id||n));
    assert.ok(!btn.disabled);btn.run();return btn.run
  }
  function stop(ms=0){now+=ms;frame();return press('stop')}
  return {x,s,q:s.shadow,online,saves,has,press,stop,title:()=>title,close:ui.close,
    content:()=>panel.map(n=>typeof n==='string'?n:n.label||'').join(' ')}
}
test('前のセーブの移行・不正値への対処。現実の時計で体調や借金は変化しない',()=>{
  const {x,q,s}=setup({shadow:{members:[{injury:27,bond:-4},null,{},'bad'],debt:-1,shift:Infinity,votes:[1,1,-3]}});
  assert.equal(q.members.length,6);assert.equal(s.people[0].injury,3);assert.equal(q.debt,0);
  const before=clone(q);x.advance(NaN);x.advance(-10);assert.deepEqual(clone(q),before);
  assert.equal(x.open('unknown'),false);assert.equal(x.vote(1),false);
  assert.equal(x.isFriend(0),false);assert.equal(x.isFriend(8),false)
});
test('全６人が空腹でゾンビ化し食事で回復。通信中の住人は襲わず、傷は段階的。病院で無料回復',()=>{
  for(let i=0;i<6;i++){
    const {x,s}=setup();
    s.people[i].food=0;x.advance(.1);assert.ok(s.people[i].zombie);
    s.people[i].food=100;x.advance(.1);assert.equal(s.people[i].zombie,false)
  }
  const {x,s,online,press}=setup();online.add(1);s.people[0].food=0;x.advance(36);
  assert.equal(s.people[1].injury,0);assert.equal(s.people[2].injury,1);
  x.advance(36);assert.equal(s.people[2].injury,3);
  x.open('hospital');press('patient2');press('heal');
  assert.equal(s.people[2].injury,0);assert.equal(s.coins,50);
  const face=setup({},()=>.99);face.s.people[2].food=0;face.x.advance(36);
  assert.equal(face.s.people[5].injury,2)
});
test('盗難は架空資産のみ。時限勝負でも親友の返却でも二重回収できない',()=>{
  const {x,s,press,stop}=setup();
  x.advance(90);assert.equal(s.coins,46);
  x.open('friends');press('friend1');press('recover');
  stop(300);const duplicate=stop(300);assert.equal(s.coins,50);duplicate();assert.equal(s.coins,50);
  const b=setup({coins:0,lures:1});b.x.advance(91);assert.equal(b.s.lures,0);
  b.s.coins=100;b.x.open('friends',1);b.press('talk');
  b.press('gift');b.press('gift');assert.ok(b.x.isFriend(1));
  b.press('recover');assert.equal(b.s.lures,1);assert.equal(b.s.coins,84)
});
test('銀行の借入・一部返済・完済、当直交代、悪魔の治療契約からの回復',()=>{
  const {x,s,q,press,close,has}=setup({coins:0});
  x.open('bank');const again=press('loan');again();
  assert.equal(s.coins,60);assert.equal(q.debt,72);
  x.open('bank');press('pay');assert.equal(s.coins,0);assert.equal(q.debt,12);
  s.coins=70;x.open('bank');press('pay');assert.equal(q.debt,0);close();
  x.advance(81);assert.equal(q.visitor,'jack');
  q.members[0].injury=1;
  x.open('hospital',0);press('credit');assert.equal(q.debt,48);assert.equal(s.people[0].injury,0);
  x.open('bank');press('pledge');press('accept');assert.equal(s.people[0].injury,1);assert.equal(q.debt,0);
  x.open('hospital',0);press('cash');assert.equal(s.people[0].injury,0);assert.equal(s.coins,18);
  x.open('bank');press('loan');x.advance(181);assert.ok(has('enter'));
  press('enter');press('confirm');assert.ok(x.locked())
});
test('一発逆転の開始前に地下を保存。強制終了してもリトライ不可。採掘３回で正規脱出',()=>{
  const {x,s,q,saves,press,stop,has}=setup();
  x.open('dark');press('start');
  assert.equal(saves.at(-1).save.trapped,true);
  const resume=setup({shadow:clone(q)});assert.ok(resume.x.locked());
  resume.x.open('friends');assert.ok(resume.has('job'));
  stop(10);assert.ok(x.locked());assert.ok(s.people[0].below);
  for(let i=0;i<3;i++){assert.ok(!has('exit'));press('job');press('pick2')}
  assert.equal(q.work,60);press('exit');assert.equal(s.coins,110);assert.ok(!x.locked());
  x.open('dark');assert.ok(!has('start'));
  const winner=setup();winner.x.open('dark');winner.press('start');const redo=winner.stop(300);redo();
  assert.equal(winner.s.coins,350);assert.equal(winner.x.locked(),false)
});
test('許しは別人２名。自己申告・未接続・重複・仲良し度不足を弾き、通信中の代役は選べない',()=>{
  const {x,q,online,press,has}=setup();online.add(1);online.add(2);
  assert.ok(x.visit(1));assert.ok(!x.visit(1));assert.equal(q.members[1].bond,25);
  q.members[1].bond=q.members[3].bond=75;
  x.open('dark');press('start');press('stop');press('pardon');
  assert.ok(!has('ask1'));assert.ok(has('ask3'));
  assert.equal(x.vote(0),false);assert.equal(x.vote(2),false);assert.equal(x.vote(3),false);
  assert.ok(x.vote(1));assert.ok(!x.vote(1));assert.ok(x.locked());assert.deepEqual(clone(q.votes),[1]);
  press('pardon');press('ask3');assert.equal(x.locked(),false);
  const y=setup({shadow:{trapped:true,members:[{}, {bond:70},{bond:99}],votes:[1,1]}});
  y.online.add(2);assert.ok(y.x.vote(2));assert.ok(!y.x.locked())
});
test('身代わりには確認が必要。通信開始時に再検証し、NPCは一定時間後に復帰する',()=>{
  const {x,q,s,online,press,has,content}=setup();
  x.open('dark');press('start');press('stop');press('replace');press('npc1');
  assert.match(content(),/15 → -65。検問で捕まります/);
  assert.equal(s.people[1].below,false);online.add(1);press('confirm');
  assert.ok(x.locked());assert.ok(!has('npc1'));press('npc2');press('confirm');
  assert.ok(!x.locked());assert.equal(q.members[2].bond,-65);assert.ok(s.people[2].below);
  assert.equal(q.members[1].bond,15);assert.deepEqual(clone(x.lowest()),{i:2,bond:-65});
  x.open('friends');assert.match(content(),/-65 不仲　地下/);
  press('friend2');assert.match(content(),/仲良し度 -65　不仲/);
  x.advance(181);assert.ok(!s.people[2].below);assert.equal(q.members[2].bond,-65)
});
test('検問は自分以外の最低値。通信中・地下の不仲も反映し、0は安全。セーブ復元後も保持',()=>{
  const {x,q,online,saves}=setup({selected:3,shadow:{members:[
    {bond:80},{bond:-1},{bond:-9,exile:120},{bond:-100},{bond:0},{bond:99}
  ]}});
  online.add(1);
  const check=x.lowest();assert.deepEqual(clone(check),{i:2,bond:-9});
  check.bond=100;assert.equal(x.lowest().bond,-9);
  const other=setup({selected:3,shadow:clone(q)});
  assert.deepEqual(clone(other.x.lowest()),{i:2,bond:-9});
  x.boost(9);assert.deepEqual(clone(x.lowest()),{i:2,bond:0});
  x.boost(-10);assert.equal(x.lowest().bond,-10);assert.equal(q.members[1].bond,-2);
  x.fixBonds();x.fixBonds();
  assert.deepEqual(clone(q.members.map(m=>m.bond)),[79,0,0,-100,0,90]);
  assert.equal(q.members[2].exile,120);assert.equal(saves.length,0);
  const only=setup({people:[{food:80,water:80}]});
  assert.deepEqual(clone(only.x.lowest()),{i:-1,bond:0});
  only.x.boost(-180);assert.equal(only.q.members[0].bond,100)
});
test('仲良し度は -100 から 100 まで。負から会話や贈り物で回復し、親友の投票は条件を再検査',()=>{
  const {x,q,press,content}=setup({shadow:{members:[
    {},{bond:-999},{bond:110},{bond:Infinity},{bond:'-9'},{bond:-10}
  ]}});
  assert.deepEqual(clone(q.members.map(m=>m.bond)),[100,-100,100,0,0,-10]);
  for(const n of [NaN,Infinity,-Infinity,null,'10',.9,-.9])x.boost(n);
  assert.deepEqual(clone(q.members.map(m=>m.bond)),[100,-100,100,0,0,-10]);
  x.open('friends',5);assert.match(content(),/-10　不仲/);
  press('talk');assert.equal(q.members[5].bond,0);assert.doesNotMatch(content(),/不仲/);
  press('gift');assert.equal(q.members[5].bond,20);
  x.boost(300);assert.ok(q.members.every(m=>m.bond===100));
  x.boost(-300);assert.equal(q.members[0].bond,100);assert.ok(q.members.slice(1).every(m=>m.bond===-100));
  const b=setup({shadow:{trapped:true,members:[{}, {bond:60}],votes:[1]}});
  b.x.boost(-1);assert.equal(b.x.isFriend(1),false);assert.equal(b.q.votes.length,0)
});
test('怪談は出現期間限定。失敗後に解き直せて報酬は一度だけ',()=>{
  const {x,q,s,press,has}=setup();
  x.open('mystery');assert.ok(!has('key1'));x.advance(126);
  assert.ok(q.active>0);const coins=s.coins;
  x.open('mystery');press('key4');press('key4');press('key4');
  assert.equal(s.coins,coins);press('again');press('key1');press('key1');const last=press('key1');
  last();assert.equal(s.coins,coins+45);assert.equal(s.xp,12);assert.equal(q.active,0)
});
test('18人の街で追加メンバーを使い、6人時代の仲良し度を継承。新しい名前・汎用セリフ・地下・許しに対応',()=>{
  const people=Array.from({length:18},()=>({food:100,water:80}));
  const {x,q,online,press,has,title}=setup({selected:17,people,shadow:{members:[{bond:88}]}});
  assert.equal(q.members.length,18);assert.equal(q.members[0].bond,88);
  x.open('friends');assert.equal(has('friend17'),false);assert.ok(has('friend16'));
  press('friend6');assert.match(title(),/新顔/);press('talk');assert.equal(q.members[6].bond,25);
  x.open('friends',16);press('talk');assert.equal(q.members[16].bond,25);
  people[17].food=0;x.advance(.4);assert.equal(people[17].zombie,true);
  x.open('dark');press('start');press('stop');assert.ok(people[17].below);
  for(const k of [16,6]){online.add(k);q.members[k].bond=80;assert.equal(x.vote(k),true)}
  assert.equal(x.locked(),false);assert.equal(people[17].below,false);
  assert.equal(x.isFriend(18),false);assert.equal(x.isFriend(17),false)
});
