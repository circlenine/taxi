'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/town-casino.js','utf8'),{window});
const {create,games}=window.TNCasino;
const seed=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
const plain=x=>JSON.parse(JSON.stringify(x));
const keys=g=>Array.from(g.choices(),x=>x.id);
function press(g,a){assert.equal(g.choose(a),true,a+' among '+keys(g))}
function init(id,n){
  const sent=[],results=[];
  const players=[0,1].map(seat=>create({id,hero:seat,opponent:{hero:1-seat,first:!seat},random:seed(n),done:x=>results.push(plain(x))}));
  players.forEach((g,i)=>g.setSender(action=>{
    sent.push(plain(action));
    const other=players[1-i];
    assert.equal(other.remote(plain(action)),true);
    assert.equal(other.remote(plain(action)),false,'replay');
    assert.equal(g.remote(plain(action)),false,'echo')
  }));
  function check(){
    const [a,b]=players.map(g=>plain(g.state()));
    assert.equal(a.turn,b.turn);assert.equal(a.winner,b.winner);assert.equal(a.reason,b.reason);
    assert.equal(a.n,b.n);assert.equal(sent.length,a.n);
    if(id===0)assert.deepEqual(a.board,b.board);
    if(id===1){
      assert.deepEqual(a.river,b.river);assert.equal(a.wall,b.wall);
      assert.equal(a.wall+a.hand.length+b.hand.length+a.river.flat().length,72+(a.reason==='ロン'?1:0))
    }
    if(id===2){
      assert.deepEqual(a.pile,b.pile);assert.equal(a.count,b.hand.length);assert.equal(b.count,a.hand.length);
      assert.equal(a.reverse,b.reverse)
    }
    if(id&&a.winner===null)assert.ok(a.other===null&&b.other===null);
    return players[a.turn]
  }
  function finish(){
    check();
    for(const p of players){
      assert.notEqual(p.state().winner,null);
      assert.deepEqual(keys(p),['exit']);press(p,'exit');assert.equal(p.choose('exit'),false);
      p.step(5);assert.deepEqual(keys(p),[])
    }
    assert.equal(results.length,2);assert.equal(results[0].coins,0);assert.equal(results[1].coins,0);
    assert.equal(results.filter(r=>r.won).length,players[0].state().winner===-1?0:1)
  }
  return {players,sent,results,check,finish}
}
function play(g,id,m){
  const s=plain(g.state());
  assert.ok(!keys(g).includes('quit')||!s.online);
  assert.ok(s.legal.some(o=>JSON.stringify(m)===JSON.stringify(o)));
  if(id===0){
    const piece=i=>{const a=s.seat?35-i:i;return g.tap(25+a%6*33,25+Math.floor(a/6)*33)};
    assert.ok(piece(m.from));assert.ok(piece(m.to))
  }else if(id===1){
    if(m.discard===-1)return press(g,'win');
    assert.ok(g.tap(192+(s.hand.indexOf(m.discard)-(s.hand.length-1)/2)*43,167));
    press(g,'discard')
  }else{
    if(!m.cards)return press(g,'pass');
    const gap=Math.min(42,Math.floor(326/Math.max(1,s.hand.length-1)));
    const left=Math.round((384-(s.hand.length-1)*gap-38)/2);
    for(const i of m.cards.split(',').map(Number))assert.ok(g.tap(left+gap*s.hand.indexOf(i)+10,164));
    press(g,'play')
  }
}
test('ネット対戦は自動指しを行わず、なりすまし・重複・非合法手・不明な項目を拒否',()=>{
  assert.equal(games.length,3);
  for(let id=0;id<3;id++){
    const {check,players,sent}=init(id,23),first=players[0],second=players[1];
    const ok=plain(first.state().legal[0]),fake={...ok,n:0};
    assert.equal(first.remote(fake),false);
    for(const bad of [undefined,[],null,{},'exit',{...fake,n:1},{...fake,n:'0'},{...fake,coins:9},
      {...fake,[Object.keys(ok)[0]]:null}, {n:0,from:0,to:3},{n:0,discard:33},{n:0,cards:'1,1,4'}]){
      assert.equal(second.remote(bad),false)
    }
    assert.equal(second.tap(25,185),false);
    for(const p of players){p.step(200);p.step(123);assert.equal(p.state().n,0)}
    assert.equal(sent.length,0);check();
    press(second,'help');play(first,id,ok);
    assert.ok(!keys(second).includes('back'));assert.equal(sent.length,1);check()
  }
});
test('６×６の駒移動、王手の回避とチェックメイト。黒は反転盤',()=>{
  const {players,check,finish}=init(0,1);
  assert.equal(players[0].tap(10,10),false);
  for(const [from,to] of [[31,20],[9,15],[20,16],[11,16],[24,18],[1,14],[25,19],[14,1],[26,20],[4,19]]){
    play(check(),0,{from,to})
  }
  check();assert.equal(players[0].state().winner,1);
  assert.equal(players[1].state().reason,'チェックメイト');finish()
});
test('同じ局面３回で引き分け、キングは取れない',()=>{
  const {players,check,finish}=init(0,42);
  for(let j=0;j<2;j++)for(const [from,to] of [[31,20],[1,14],[20,31],[14,1]])play(check(),0,{from,to});
  assert.equal(players[0].state().winner,-1);finish()
});
test('８枚マージャンは２人の山・河が一致。ツモとロン、流局で終了',()=>{
  const reasons=new Set();
  for(let seed=0;seed<24;seed++){
    const {players,check,finish}=init(1,seed);
    for(let n=0;n<60;n++){
      const g=check(),s=g.state();
      if(s.winner!==null)break;
      if(s.ready)press(g,'win');
      else if(seed<12){press(g,'hint');press(g,'discard')}
      else play(g,1,s.legal[n%s.legal.length])
    }
    reasons.add(players[0].state().reason);finish()
  }
  assert.ok(reasons.has('ツモ'));assert.ok(reasons.has('ロン'));assert.ok(reasons.has('流局'))
});
test('大富豪は同数の組のみ。８切りで手番を保ち、パス後は場が空になる。革命を検証',()=>{
  let cut=0,passes=0,revolutions=0;
  for(let seed=0;seed<80;seed++){
    const {check,finish}=init(2,seed);
    for(let n=0;n<55;n++){
      const g=check(),s=g.state();
      if(s.winner!==null)break;
      const legal=plain(s.legal);
      if(s.pile.length)for(const m of legal){
        if(!m.cards)continue;
        const row=m.cards.split(',').map(Number);
        assert.equal(row.length,s.pile.length);
        assert.ok(row.every(i=>s.reverse?Math.floor(i/4)<Math.floor(s.pile[0]/4):Math.floor(i/4)>Math.floor(s.pile[0]/4)))
      }
      const size=m=>m.cards?m.cards.split(',').length:0;
      const m=legal.sort((a,b)=>size(b)-size(a))[0];play(g,2,m);
      const after=g.state();if(after.winner!==null)continue;
      if(!m.cards){passes++;assert.deepEqual(plain(after.pile),[]);assert.notEqual(s.turn,after.turn)}
      else if(Math.floor(+m.cards.split(',')[0]/4)===5){cut++;assert.deepEqual(plain(after.pile),[]);assert.equal(s.turn,after.turn)}
      if(size(m)===4){revolutions++;assert.notEqual(s.reverse,after.reverse)}
    }
    finish()
  }
  assert.ok(cut&&passes&&revolutions)
});
test('CPU戦は停止・終了に対応し、結果は１回だけ。勝利時だけ街コインを獲得',()=>{
  for(let id=0;id<3;id++){
    let results=[];
    const start=()=>create({id,hero:2,random:seed(40),done:r=>results.push(plain(r))});
    let g=start();press(g,'help');g.step(99);press(g,'back');press(g,'quit');press(g,'exit');
    assert.deepEqual(results,[{won:false,coins:0}]);
    g=start();
    for(let n=0;n<140;n++){
      const state=g.state();if(state.winner!==null)break;
      if(state.turn===0)play(g,id,state.legal[0]);
      else {g.step(.25);assert.equal(g.state().n,n);g.step(.6)}
    }
    assert.notEqual(g.state().winner,null);
    press(g,'exit');assert.equal(g.choose('exit'),false);assert.equal(results.length,2);
    assert.equal(results[1].coins>0,results[1].won)
  }
});
test('同じ盤の再描画・ヒント・説明表示で山や手番を進めない。３種とも操作ボタンは最大４個',()=>{
  for(let id=0;id<3;id++){
    let jitter=seed(8),calls=0,depth=0;
    const g=create({id,random:()=>{calls++;return jitter()}}),start=calls;
    const c={save(){depth++},restore(){depth--},fillRect(){},fillText(){}};
    const render=t=>{g.draw(c,t);assert.equal(depth,0);assert.ok(keys(g).length<=4)};
    const before=plain(g.state());render(0);
    press(g,'help');render(100);press(g,'back');
    assert.deepEqual(plain(g.state()),before);
    press(g,'hint');render(350);render(510);render(700);
    assert.equal(calls,start);assert.equal(g.state().n,0)
  }
});
function display(g){
 const labels=[],rects=[];
 g.draw({save(){},restore(){},fillText(text,x,y){labels.push({text,x,y})},
   fillRect(x,y,w,h){rects.push({color:this.fillStyle,x,y,w,h})}},230);
 return {labels,rects}
}
test('拡大表示で同じ牌が並んでいてもタップした１枚を選択。解除や卓の切り替えだけでは送信しない',()=>{
 const g=create({id:1,random:()=>.32,opponent:{hero:1,first:true}});
 const sent=[];g.setSender(m=>sent.push(plain(m)));
 assert.equal(g.state().hand[0],g.state().hand[2]);
 assert.equal(g.choices().find(o=>o.id==='discard').disabled,true);
 assert.equal(g.choose('discard'),false);
 assert.ok(g.tap(185,28));assert.ok(g.tap(230,90));
 const drawn=display(g);
 assert.ok(drawn.labels.some(o=>o.text==='卓に戻る'));
 const stripes=drawn.rects.filter(o=>o.color==='#bf6923');
 assert.equal(stripes.length,1);assert.equal(stripes[0].x+12,228);
 assert.match(g.choices().find(o=>o.id==='discard').label,/6萬を捨てる/);
 assert.ok(g.tap(85,90));assert.ok(g.state().selected.length);
 assert.ok(g.tap(85,90));assert.ok(!g.state().selected.length);
 assert.ok(g.tap(85,90));press(g,'clear');assert.ok(!g.state().selected.length);
 assert.ok(g.tap(230,90));assert.ok(g.tap(329,30));
 assert.ok(!display(g).labels.some(o=>o.text==='卓に戻る'));
 assert.equal(sent.length,0);press(g,'discard');assert.deepEqual(sent,[{n:0,discard:5}]);
 assert.ok(!g.tap(180,20));assert.ok(!g.choose('hint'))
});
test('大富豪の拡大手札で全13枚が個別に選べ、別の手札の選択や解除で手が進まない',()=>{
 const g=create({id:2,random:seed(8)});
 assert.ok(g.tap(210,22));
 for(let i=0;i<13;i++){
   const x=i<7?32+53*i:59+53*(i-7),y=i<7?89:167;
   assert.ok(g.tap(x-17,y-21));assert.deepEqual(plain(g.state().selected),[g.state().hand[i]]);
   assert.ok(g.tap(x+17,y+21));assert.equal(g.state().selected.length,0)
 }
 assert.ok(g.tap(54,69));assert.ok(g.tap(15,23));
 assert.equal(g.state().selected.length,0);
 assert.equal(g.state().n,0);assert.equal(g.choose('play'),false)
});
test('大富豪の不成立札は除外。選択中のパスは確認後にだけ確定する',()=>{
 const f=init(2,1);
 play(f.check(),2,f.check().state().legal[0]);
 const g=f.check(),s=g.state(),pick=s.legal.find(o=>o.cards);
 assert.ok(pick);assert.ok(g.tap(180,20));
 assert.equal(g.tap(32,89),false);assert.equal(g.choose('play'),false);assert.equal(f.sent.length,1);
 const i=s.hand.indexOf(+pick.cards),x=i<7?32+53*i:59+53*(i-7),y=i<7?89:167;
 assert.ok(g.tap(x,y));press(g,'pass');assert.ok(!g.tap(x,y));
 assert.deepEqual(keys(g),['back','confirmPass']);assert.equal(f.sent.length,1);
 press(g,'back');assert.deepEqual(plain(g.state().selected),[+pick.cards]);
 press(g,'pass');press(g,'confirmPass');assert.equal(f.sent.length,2);f.check()
});
test('チェスの動かせない駒や盤外の誤操作は選択を消さない。確定前は解除可能',()=>{
 const g=create({id:0,random:seed(7)});
 assert.ok(g.tap(58,190));assert.deepEqual(plain(g.state().selected),[31]);
 for(const [x,y] of [[0,0],[25,191],[220,194],[NaN,0]]){
   assert.equal(g.tap(x,y),false);
   assert.deepEqual(plain(g.state().selected),[31])
 }
 press(g,'clear');assert.equal(g.state().selected.length,0);
 assert.equal(g.state().n,0);assert.equal(g.choose('clear'),false);
 assert.ok(display(g).labels.some(o=>String(o.text).includes('◆')))
});

test('Embedded hand toggle has the same selection as the canvas and never doubles help/quit controls',()=>{
  for(const id of [1,2]){
    const g=window.TNCasino.create({id,embedded:true,random:()=>.32});
    assert.ok(!keys(g).includes('help')&&!keys(g).includes('quit'));
    assert.ok(keys(g).includes('zoomHand'));
    const before=g.state();
    assert.equal(g.choose('zoomHand'),true);
    assert.equal(g.choices().find(o=>o.id==='zoomHand').label,'卓に戻る');
    assert.equal(g.choose('zoomHand'),true);
    assert.deepEqual(g.state(),before)
  }
});
