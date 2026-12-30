'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const source=['town-casino','town-match'].map(name=>new vm.Script(fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8'),{filename:name}));
const copy=x=>JSON.parse(JSON.stringify(x));
const zero={table:-1,ticket:'',target:-1,reply:'',moves:[]};
function arena(){
  let time=1000;
  const live={},players=[];
  function add(hero){
    const window={performance:{now:()=>time},TNTown:{names:Array.from({length:18},(_,i)=>'住人'+i)},
      crypto:{getRandomValues(a){a.set([12345678+hero,87654321-hero]);return a}}};
    const context=vm.createContext({window});
    source.forEach(f=>f.runInContext(context));
    let buttons=[],last;
    const p={hero,ready:true,started:0,stopped:[],results:[],game:null};
    const ui={liveReady:()=>p.ready,close(){buttons=[];p.m.cancel()},text:label=>({label}),
      button:(id,label,run)=>({id,label,run}),modal(t,...nodes){buttons=nodes.flat()}};
    p.m=window.TNMatch.create({hero,peers:()=>live,ui,start(opts){
      p.started++;ui.close();last=opts.opponent;
      p.game=window.TNCasino.create({...opts,hero,done:r=>{p.results.push(copy(r));p.m.leave()}});
      return p.game
    },stop:msg=>{p.stopped.push(msg);p.m.leave();ui.close()}});
    p.press=id=>{
      const b=buttons.find(x=>x.id===id);assert.ok(b,id+' not in '+buttons.map(x=>x.id||x.label));
      b.run();return b.run
    };
    p.ids=()=>buttons.map(x=>x.id).filter(Boolean);
    p.opponent=()=>copy(last);
    p.frame=()=>copy(p.m.frame());
    p.publish=()=>{live[hero]={...p.frame(),area:'casino',hero:999}};players.push(p);return p
  }
  const a=add(17),b=add(0);
  function tick(n=1){
    while(n--){
      players.forEach(p=>p.publish());players.forEach(p=>p.m.tick());time+=35
    }
  }
  function start(id){
    a.m.open(id);a.press('create');tick();
    b.m.open(id);b.press('join17');tick(5);
    for(const p of players){
      assert.equal(p.m.playing(),true);assert.equal(p.started,1);assert.equal(p.frame().reply[0],'p')
    }
    assert.deepEqual(a.opponent(),{hero:0,first:true});assert.deepEqual(b.opponent(),{hero:17,first:false})
  }
  return {a,b,add,start,live,tick,wait:ms=>time+=ms}
}
function play(g,id,move){
  const s=g.state(),m=move||s.legal[0];
  if(!id){
    for(const at of [m.from,m.to]){
      const k=s.seat?35-at:at;assert.ok(g.tap(k%6*33+24,Math.floor(k/6)*33+24))
    }
  }else if(id===1){
    if(s.ready){assert.ok(g.choose('win'));return}
    assert.ok(g.choose('hint'));assert.ok(g.choose('discard'))
  }else{
    if(!m.cards){assert.ok(g.choose('pass'));return}
    const n=s.hand.length,gap=Math.min(42,Math.floor(326/Math.max(1,n-1))),left=Math.round((384-(n-1)*gap-38)/2);
    for(const c of m.cards.split(',').map(Number))assert.ok(g.tap(left+gap*s.hand.indexOf(c)+10,165));
    assert.ok(g.choose('play'))
  }
}
test('受付とCPU戦。通信なしでも遊べ、古いボタンからの二重開始を防ぐ',()=>{
  const {a}=arena();a.ready=false;a.m.open(1);
  assert.deepEqual(a.ids(),['cpu','refresh']);assert.equal(a.m.open(4),false);
  const click=a.press('cpu');click();assert.equal(a.started,1);assert.equal(a.opponent(),null);
  assert.equal(a.m.playing(),false);assert.deepEqual(a.frame(),zero)
});
test('卓は先着１人のみ。取り消し・満席・期限切れの場合に開始しない',()=>{
  const r=arena(),{a,b,add,tick,wait}=r,c=add(1);
  a.m.open(0);a.press('create');tick();a.press('cancel');tick();assert.deepEqual(a.frame(),zero);
  a.m.open(0);a.press('create');tick();wait(120001);tick();assert.equal(a.frame().table,-1);
  a.press('create');tick();c.m.open(0);c.press('join17');b.m.open(0);b.press('join17');tick(6);
  assert.equal(a.started,1);assert.equal(b.started,1);assert.equal(c.started,0);assert.deepEqual(c.frame(),zero);
  assert.equal(a.frame().target,b.hero)
});
test('双方に同じルール・席順・山を復元。対局からの退出を最終手の配信より先に行っても両者の勝敗が一致',()=>{
  for(const id of [0,1,2]){
    const {a,b,tick,start,wait}=arena();
    start(id);
    let turn=0;
    for(let n=0;n<120;n++){
      const s=a.game.state(),t=b.game.state();
      assert.equal(s.turn,t.turn);assert.equal(s.n,t.n);assert.equal(s.winner,t.winner);
      if(s.winner!==null)break;
      if(!id)assert.deepEqual(copy(s.board),copy(t.board));
      if(id===1)assert.deepEqual(copy(s.river),copy(t.river));
      if(id===2){
        assert.equal(s.count,t.hand.length);assert.equal(s.hand.length,t.count);
        assert.deepEqual(copy(s.pile),copy(t.pile))
      }
      const p=s.turn?b:a;
      const chess=[[31,20],[9,15],[20,16],[11,16],[24,18],[1,14],[25,19],[14,1],[26,20],[4,19]];
      play(p.game,id,id?null:{from:chess[n][0],to:chess[n][1]});
      assert.ok(JSON.stringify(p.frame()).length<4096);assert.ok(p.frame().moves.length<=15);
      assert.deepEqual(Object.keys(p.frame()).sort(),['moves','reply','table','target','ticket']);
      if(p.game.state().winner!==null){
        assert.ok(p.game.choose('exit'));assert.equal(p.m.playing(),false);assert.equal(p.frame().reply[0],'e')
      }
      tick(3);turn++
    }
    assert.ok(turn>0);assert.notEqual(a.game.state().winner,null);
    assert.equal(a.game.state().winner,b.game.state().winner);
    for(const p of [a,b]){
      if(!p.results.length)assert.ok(p.game.choose('exit'));
      assert.equal(p.results[0].coins,0);assert.equal(p.stopped.length,0)
    }
    wait(21000);tick();assert.deepEqual(a.frame(),zero);assert.deepEqual(b.frame(),zero)
  }
});
test('切断の猶予中は再接続可能。相手退出後に一度だけ中断し、古い回線から盤を動かせない',()=>{
  const {a,b,start,tick,live,wait}=arena();start(0);
  delete live[b.hero];a.m.tick();wait(3800);tick();assert.equal(a.m.playing(),true);
  const old=a.game;
  b.m.leave();tick();wait(4100);tick(10);
  assert.equal(a.stopped.length,1);assert.deepEqual(a.frame(),zero);
  old.tap(25,25+33*4);assert.equal(old.tap(25,25+33*3),false);
  assert.deepEqual(a.frame(),zero)
});
test('４０手を中継。保持する履歴は各１５手、遅着した古い局面は適用しない',()=>{
  const {a,b,start,tick,live}=arena();start(0);
  let stale;
  for(let n=0;n<40;n++){
    const p=n%2?b:a,actions=p.game.state().legal;
    play(p.game,0,actions[(2+n)%actions.length]);tick();
    assert.equal(a.game.state().n,n+1);assert.equal(b.game.state().n,n+1);
    if(n===4)stale=a.frame()
  }
  for(const p of [a,b]){
    assert.equal(p.frame().moves.length,15);
    assert.ok(JSON.stringify(p.frame()).length<1024);
  }
  live[a.hero]=stale;b.m.tick();tick();
  assert.equal(b.stopped.length,0);assert.equal(b.game.state().n,40);
  assert.deepEqual(copy(a.game.state().board),copy(b.game.state().board))
});
test('同じ人が再募集しても古い卓への参加要求は無効',()=>{
  const {a,b,tick}=arena();a.m.open(2);a.press('create');tick();
  b.m.open(2);const old=a.frame().ticket;
  a.press('cancel');a.m.open(2);a.press('create');tick();
  assert.notEqual(a.frame().ticket,old);
  b.press('join17');tick(5);
  assert.deepEqual(b.frame(),zero);assert.equal(b.started,0);assert.equal(a.started,0)
});
test('相手の取り違え・手順の書き換え・飛ばし・非合法な手・巨大なデータを拒否',()=>{
  for(const bad of [[{n:0,from:0,to:2}],[{n:2,from:31,to:20}],[{n:0,from:31,to:20,won:true}],
    [null],Array.from({length:16},(_,i)=>({n:i,from:31,to:20}))]){
    const {a,b,start,live,wait}=arena();start(0);
    live[3]={...a.frame(),moves:[{n:0,from:31,to:20}]};b.m.tick();assert.equal(b.game.state().n,0);
    live[a.hero]={...a.frame(),moves:bad};b.m.tick();wait(4900);b.m.tick();
    assert.equal(b.game.state().n,0);assert.equal(b.stopped.length,1)
  }
  const {a,b,tick,start,live}=arena();start(0);
  play(a.game,0,{from:31,to:20});tick();
  const frame=a.m.frame();frame.moves[0].to=18;assert.equal(a.frame().moves[0].to,20);
  live[17]=frame;b.m.tick();assert.equal(b.stopped.length,1)
});
