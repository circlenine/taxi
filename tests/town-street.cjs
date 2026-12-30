'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
const assert=require('node:assert/strict');
const script=new vm.Script(fs.readFileSync(__dirname+'/../web/town-street.js','utf8'));
const copy=x=>JSON.parse(JSON.stringify(x));
function setup(street={},bond=0,reload=null){
  const s=reload?copy(reload):{area:'home',selected:1,coins:0,lures:0,
    people:[0,1,2].map(()=>({x:100,y:150,food:30,toilet:85})),street};
  const saves=[],boosts=[],scenes=[],draws=[];
  let title='',panel=[],active=true,repairs=0;
  const ctx={fillRect(){if(this.fillStyle==='#75dfff')draws.push({phase:'cast'})},save(){},restore(){},translate(){},scale(){}};
  const window={TNTown:{names:['甲','乙','丙']},TNLocals:{
    draw:(c,v)=>draws.push({...v}),scene:(c,k,t,n)=>scenes.push([k,n])
  }};
  const ui={
    alive:()=>active,free:()=>active&&!title,
    modal(t,...items){title=t;panel=items.flat()},
    close(){title='';panel=[]},row:(...items)=>items,
    button:(id,label,run)=>({id,label,run}),text:t=>t,
    persist(msg){saves.push({state:copy(s),msg})},
    picture:()=>({getContext:()=>ctx})
  };
  const shadow={lowest:()=>({i:2,bond}),fixBonds(){repairs++;bond=0},boost:n=>boosts.push(n)};
  script.runInNewContext({window});
  const a=window.TNStreet.create(s,ui,shadow);
  function button(id){
    const b=panel.find(b=>b.id===id);
    assert.ok(b,'missing '+id+' in '+title+' '+panel.map(b=>b.id||b));return b
  }
  function press(id){const b=button(id);assert.ok(!b.disabled,id+' disabled');b.run();return b.run}
  function tick(sec){for(let i=0;i<sec*10;i++)a.advance(.1)}
  function draw(){draws.length=0;a.draw(ctx,1);return draws}
  return {a,s,q:s.street,ui,saves,boosts,scenes,draw,tick,press,button,repairs:()=>repairs,
    content:()=>[title,...panel.map(b=>b.label||b)].join(' '),active:v=>active=v}
}
test('検問は最低の仲良し度が０なら通過。連続検問なし',()=>{
  const f=setup({seed:2,age:18});
  f.tick(8);
  assert.match(f.saves.at(-1).msg,/検問クリア/);
  assert.equal(f.a.locked(),false);
  f.tick(8);assert.equal(f.saves.length,1);
  f.a.list();assert.equal(f.button('local0').disabled,true)
});
test('仲良し度−１で収監。誤答と再起動を挟んでも３課題を達成した時だけ出所',()=>{
  let f=setup({seed:2,age:18},-1);
  f.tick(8);
  assert.equal(f.a.locked(),true);assert.match(f.content(),/刑務所.*1 \/ 3.*丙.*-1/);
  const age=f.q.age;
  f.ui.close();f.tick(10);assert.equal(f.q.age,age);
  assert.equal(f.a.stats.cast(),false);assert.equal(f.q.mp,100);
  f.a.list();f.press('jail0');assert.match(f.content(),/もう一度/);
  assert.equal(f.q.jail,1);const old=f.press('jail2');old();
  assert.equal(f.saves.at(-1).state.street.jail,2);
  f=setup({},-1,f.saves.at(-1).state);
  assert.equal(f.a.locked(),true);f.a.jail();assert.match(f.content(),/2 \/ 3/);
  assert.equal(f.button('jail1').label,'9食');f.press('jail1');
  assert.equal(f.repairs(),0);assert.equal(f.q.jail,3);
  const release=f.press('jail0');release();
  assert.equal(f.repairs(),1);assert.equal(f.a.locked(),false);
  assert.equal(f.saves.at(-1).state.street.jail,0);
  f.tick(3);assert.equal(f.a.locked(),false)
});
for(const [seed,key,other,loss,phase,heal] of [[3,'hp','mp',25,'hit','food'],[1,'mp','hp',20,'vomit','water']]){
  test(phase+' は予告後に一度だけ。再読込でも被害は増えず対応する回復だけ有効',()=>{
    const f=setup({seed,age:18,hp:50,mp:50});
    f.tick(5);assert.equal(f.draw()[0].phase,'warn');assert.equal(f.q[key],50);
    f.tick(1.1);assert.equal(f.draw()[0].phase,phase);
    f.tick(6);assert.equal(f.q[key],50-loss);assert.equal(f.q[other],50);
    const g=setup({},0,f.saves.at(-1).state);g.tick(4);
    assert.equal(g.q[key],50-loss);assert.equal(g.saves.length,0);
    g.a.list();g.press('local0');assert.match(g.content(),/反撃/);
    assert.match(g.a.heal(heal),/40/);assert.equal(g.q[key],90-loss);assert.equal(g.q[other],50);
    g.a.heal(heal);assert.equal(g.q[key],100);assert.equal(g.a.heal(heal),'')
  });
  test(phase+' をタップして離れると無傷。雷撃でMPを15だけ消費し、再タップでも報酬は１回',()=>{
    for(const id of ['dodge','lightning']){
      const f=setup({seed,age:18,mp:15});
      const actor=f.draw()[0];assert.equal(f.a.tap(actor.x,actor.y-16),true);
      const stale=f.button('lightning').run;
      f.press(id);const saved=f.saves.length;stale();
      if(id==='lightning'){f.tick(.25);assert.ok(f.draw().some(v=>v.phase==='cast'));assert.equal(saved,1)}
      f.tick(9);assert.equal(f.q.hp,100);
      assert.equal(f.q.mp,id==='dodge'?15:0);
      assert.equal(f.s.coins,id==='dodge'?0:6);
      assert.equal(f.saves.length,saved);
      assert.equal(f.saves.at(-1).state.coins,f.s.coins)
    }
  })
}
test('MP不足は水を案内。草むらと共用のMPを使い、0以下にはしない',()=>{
  const f=setup({seed:3,age:18,mp:14});
  f.a.list();f.press('local0');
  assert.equal(f.button('lightning').disabled,true);assert.match(f.content(),/お水/);
  f.button('lightning').run();assert.equal(f.q.mp,14);assert.equal(f.s.coins,0);
  assert.equal(f.a.stats.cast(),false);f.a.heal('water');
  assert.equal(f.a.stats.cast(),true);assert.equal(f.a.stats.mp,39);
  assert.equal(f.saves.at(-1).state.street.mp,39)
});
test('別エリア、非アクティブ、選択画面では時間も被害も進まず、失効したボタンは無効',()=>{
  const f=setup({seed:1,age:18});
  f.s.area='grass';f.tick(35);f.s.area='home';
  f.active(false);f.tick(35);f.active(true);f.a.list();f.tick(35);
  f.press('local0');const old=f.button('lightning').run;
  f.active(false);old();f.active(true);f.a.cancel();old();
  assert.equal(f.q.age,18);assert.equal(f.q.mp,100);assert.equal(f.saves.length,0)
});
test('レアなお姉さんの誘いを断って再訪。承諾すると本人だけ全回復、ハート演出後に再利用不可',()=>{
  const f=setup({seed:3,age:54,hp:10,mp:20});
  f.a.list();f.press('local2');assert.match(f.content(),/レア.*パフパフする？/);
  const old=f.button('yes').run;f.press('no');old();
  assert.equal(f.q.hp,10);assert.equal(f.q.mp,20);assert.equal(f.s.people[1].toilet,85);
  f.a.list();f.press('local2');const again=f.press('yes');f.a.paint(1);
  assert.equal(f.scenes.at(-1)[0],'heart');
  assert.equal(f.q.hp,100);assert.equal(f.q.mp,100);
  assert.deepEqual(f.s.people.map(p=>p.toilet),[85,0,85]);f.press('happy');
  f.a.stats.cast();again();assert.equal(f.q.mp,85);
  f.a.list();assert.equal(f.button('local2').disabled,true)
});
for(const [seed,name] of [[6,'おばあさん'],[9,'おじいさん']]){
  test(name+' は断っても再訪可能。助けると全員との仲良し度を一度だけ上げる',()=>{
    const f=setup({seed,age:54});
    f.a.list();f.press('local2');assert.match(f.content(),new RegExp('レア.*'+name+'.*助けますか？'));
    f.press('no');assert.deepEqual(f.boosts,[]);
    f.a.list();f.press('local2');const again=f.press('yes');again();
    assert.deepEqual(f.boosts,[35]);
    const g=setup({},0,f.saves.at(-1).state);g.a.list();assert.equal(g.button('local2').disabled,true)
  })
}
test('街の６つの交流と報酬。来訪者が入れ替わるまで１回限定',()=>{
  for(const [seed,kind,check] of [
    [6,'cat',f=>f.boosts[0]===3],[1,'mage',f=>f.q.mp===100],
    [2,'angler',f=>f.s.lures===1],[3,'chef',f=>f.s.people[1].food===100&&f.q.hp===100],
    [4,'courier',f=>f.s.coins===8],[5,'musician',f=>f.q.hp===25&&f.q.mp===35]
  ]){
    const f=setup({seed,hp:10,mp:20});
    assert.equal(f.draw()[0].kind,kind);
    f.a.list();f.press('local0');const again=f.press('chat');again();
    assert.ok(check(f),kind);assert.equal(f.saves.length,1);
    f.a.list();assert.equal(f.button('local0').disabled,true);
    f.ui.close();f.tick(18.1);f.a.list();assert.equal(f.button('local0').disabled,false)
  }
});
