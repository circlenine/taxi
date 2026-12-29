'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const w={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/ensemble.js'),'utf8'),{window:w});
const team=vm.runInNewContext('('+w.TNEnsemble.toString()+')()');
const ids='dskajp',cast=Object.fromEntries([...ids].map(id=>[id,'name-'+id]));
const root={Leads:{byId:id=>({start:ids.indexOf(id)*10})},Osaka:{cast,colors:{}}};
const draw={i:12,role:'miss',opening57:true};
function device(raw){
  const record=(_,v)=>v===undefined?raw:(raw=v);
  return ()=>team.create(root,record,()=>.05);
}
test('240 team turns across reopens give every driver 120 lines and every role once per case',()=>{
  const open=device(),counts=Object.fromEntries([...ids].map(id=>[id,0]));
  assert.equal(team.cases.length,4);
  for(let i=0;i<40;i++){
    const slots=[[],[],[]];
    for(let n=0;n<6;n++){
      const m=open(),p=m.next(draw),q=p.team57,s=team.scene(root,p);
      assert(m.team);assert.equal(q.index,i%4);assert.equal(q.at,n);
      assert.equal(s.name,team.cases[i%4][0]);assert.equal(s.units.length,3);
      assert.equal(q.heat,false);assert.equal(p.chase,null);
      assert.equal(new Set(q.actors).size,3);
      s.units.forEach(({dub:[line],total},j)=>{
        assert.equal(line.who,q.actors[j]);assert.equal(line.speaker,cast[line.who]);
        assert(line.caption.trim()&&line.at+line.d<=total);
        slots[j].push(line.who);counts[line.who]++;
      });
      m.finish({...p,branch:i%2});m.finish(p);
    }
    for(const actors of slots)assert.equal(actors.sort().join(''),'adjkps');
  }
  for(const id of ids)assert.equal(counts[id],120);
});
test('both choices in every case change the cut and two replies, then survive reopening',()=>{
  for(const branch of [0,1]){
    const open=device();let forks=0,follows=false;
    for(const [,rows] of team.cases)for(const [,,,,,,fork] of rows){
      const m=open(),p=m.next(draw),s=team.scene(root,{...p,branch});
      const caption=i=>s.units[i].dub[0].caption;
      assert.equal(fork?.length===3,follows);
      follows=fork?.length===8;
      if(fork?.length===8){
        forks++;
        assert.deepEqual(p.choice.options,fork.slice(1,3));
        assert.notEqual(fork[1],fork[2]);
        assert.equal(new Set(fork[3].split(' ')).size,2);
        assert.equal(s.units[1].seg[0].id,fork[3].split(' ')[branch]);
        for(const [i,offset] of [[1,4],[2,6]]){
          assert.equal(caption(i),fork[offset+branch]);
          assert.notEqual(fork[offset],fork[offset+1]);
        }
        m.choose(p,branch);
      }else{
        assert(!p.choice);
        if(fork){assert.equal(caption(0),fork[1+branch]);assert.notEqual(fork[1],fork[2])}
      }
      m.finish(p);
    }
    assert.equal(forks,4);assert.equal(follows,false);
  }
});
test('malformed progress resets safely, stale callbacks cannot advance a later turn',()=>{
  for(const bad of ['{','null',...[-1,24,'2',.5].map(cursor=>JSON.stringify({cursor}))]){
    const open=device(bad),m=open(),old=m.next(draw),current=m.next(draw);
    assert.equal(old.team57.index,0);assert.equal(old.team57.at,0);
    m.finish(old);assert.equal(open().next(draw).team57.at,0);
    m.finish(current);m.finish(current);assert.equal(open().next(draw).team57.at,1);
  }
});
test('dispatch gives context once after a restart and the next exchange continues without an interruption',()=>{
  const open=device(JSON.stringify({cursor:4,prior:0}));
  const m=open(),first=m.next(draw);
  assert.equal(first.team57.intro,'落ちた弁当をポンコツが受け止めた。');
  assert(team.scene(root,first).units[0].dub[0].at>=2);
  m.finish(first);
  assert.equal(m.next(draw).team57.intro,'');
  assert(open().next(draw).team57.intro);
});
test('both routes have readable timed dialogue, independent endings and no spoilers on reload',()=>{
  const nights=['返事のない夜','仮面のおとり','七番の扉','夜明けの運賃'];
  const endings=nights.map(()=>new Set());
  for(const branch of [0,1]){
    const open=device();
    for(let n=0;n<24;n++){
      const m=open(),p=m.next(draw),q=p.team57,s=team.scene(root,{...p,branch});
      assert.equal(s.name,nights[Math.floor(n/6)]);
      assert(q.intro.length>0&&q.intro.length<=20,q.intro);
      for(const {dub:[line],total} of s.units){
        const words=line.caption;
        assert(words.length>=11&&words.length<=20,words);
        assert.equal(words.trim(),words);
        assert(line.d>=Math.max(1.63,.54+words.length*.092),words);
        assert(total>=line.at+line.d+.27,words);
      }
      if(q.at===5)endings[q.index].add(s.units.map(u=>u.dub[0].caption).join(''));
      m.finish({...p,branch});
    }
  }
  for(const pair of endings)assert.equal(pair.size,2);
});
test('a cold boot ignores both the solo preference and the old introduction flag',()=>{
  const src=team.prepare(`
 let mix32,mainHero=null,duelLink=false,first32=true;
 const qs21=new URLSearchParams();
 function boot32(){
 if(!mainHero&&!duelLink&&!['scene','mode','ride','battle','hero'].some(k=>qs21.has(k))){
   const saved=record('lead56');mainHero=saved;
 }
 const battleLink=qs21.get('battle');
 if(!mainHero&&!qs21.has('scene')&&qs21.get('mode')!=='start')mix32=Program32.create(record);
 }
 if(first32||qs21.get('mode')==='start')intro32(boot32);else boot32();
 mix32.team`,'game.js');
  assert.doesNotMatch(src,/lead56/);
  assert.equal(vm.runInNewContext(src,{window:root,TNTeam57:team,URLSearchParams,record:()=>null}),true);
});
test('the autoplay introduction allows small wins but skips jackpot buckets, then returns to the normal draw',()=>{
 const src=team.prepare('function auto(){start(serial(spin33()))}auto()','game.js');
 for(const sample of [0,.1,.21,.5,.99])for(const games of [0,1,2]){
   let live=0,ordinary=0,result;
   const state={games,mix32:{team:true},Math:{random:()=>sample},start:x=>{result=x},serial:x=>x,
     spin33(){live++;return {role:'seven'}},
     T:{liveDraw(rand){ordinary++;const roll=rand()*432;assert(roll>=6&&roll<432);
       assert.equal(rand(),sample);return {role:roll<86?'bell':'miss'}}}};
   vm.runInNewContext(src,state);
   assert.equal(live,Number(games>=2));assert.equal(ordinary,1-live);
   assert.equal(result.role,games>=2?'seven':sample<.18?'bell':'miss');
 }
});
test('a held vowel continues its exposure, the nasal, a catch and pauses close it',()=>{
 const line='あーん。';
 assert(team.speech(line,.1)>.41);
 assert.equal(team.speech(line,.32),team.speech(line,.1));
 for(const t of [-.01,.57,.9,1,1.5])assert.equal(team.speech(line,t),0);
 assert.equal(team.speech('トンッ',.95),0);
 assert.equal(team.speech('え…',.5),0);
 assert.equal(team.speech('',.5),0);
});
test('the mouth shares resting registration, expressive poses and unknown originals are preserved',()=>{
 const src=team.prepare(`
   const unit=512,floor=Math.floor;
   function load(){try{entry.art=matte(im)}catch{}}
   function cut(c,art,id,index,headOnly){
     const sx=index%3*unit,sy=floor(index/3)*unit;
     c.drawImage(art,sx+1,sy+1,510,510,1,1,510,510);
   }
   cut`,'cast39.js');
 const calls=[],art={},c={drawImage:(_,x,y)=>calls.push([x,y])};
 const api={readyParts:a=>a===art,faceParts:(_,a,mouth,blink)=>calls.push([mouth,blink])};
 const cut=vm.runInNewContext(src,{root:{TNTeam57:api}});
 cut(c,art,'k',1,false,false);
 cut(c,art,'k',0,false,true);
 cut(c,art,'k',3,false,false);
 cut(c,{},'k',1,false,false);
 assert.deepEqual(calls,[[1,1],[true,false],[1,1],[false,true],[1,513],[513,1]]);
 const other='function cut(c,art,id,index,headOnly){return index}';
 assert.equal(team.prepare(other,'cast39.js'),other);
});

test('opening the new story ignores the chapter number from the previous plot',()=>{
 const save=new Map([['rotation32.crew57','{"cursor":19,"prior":1}']]);
 const memory=(key,value)=>value===undefined?save.get(key):save.set(key,value);
 const first=team.create(root,memory),p=first.next(draw);
 assert.equal(p.team57.intro,'返事のない夜');
 first.finish(p);
 assert.equal(JSON.parse(save.get('rotation32.crew57')).cursor,19);
 assert.equal(team.create(root,memory).next(draw).team57.at,1)
});

test('four dispatch inserts precede the first gesture and never consume driver dialogue, including on resume',()=>{
  const view={...root,Image:class{constructor(){this.naturalWidth=1672;this.naturalHeight=941;this.complete=true}},
    TNCabArt:{actions:'test'},Osaka:{...root.Osaka,shot:()=>({})}};
  const labels=[],frames=[];
  view.Gold37={art:{label(c,h,words,speaker){labels.push([speaker,words])}}};
  const c={canvas:{width:960,height:540},save(){},scale(){},beginPath(){},rect(){},clip(){},restore(){},drawImage(...args){frames.push(args)}};
  const casts=['少女','カネキ','トーカ','ヤモリ'];
  for(const resume of [false,true]) {
    let raw;
    const open=()=>team.create(view,(_,x)=>x===undefined?raw:raw=x,()=>.51);
    let state=open(),seen=[];
    for(let n=0;n<24;n++){
      if(resume)state=open();
      const plan=state.next(draw);
      const k=plan.team57.guest;
      if(k>=0){
        seen.push(n);
        const unit=team.scene(view,plan).units[0],start=unit.dub[0].at;
        assert.equal(start,resume?5:2.7);
        assert.equal(unit.seg[0].start,start);
        assert(unit.total-start>=unit.dub[0].d);
        const cols=[];
        for(const frac of [.03,.28,.51,.85]){
          const shot=team.play(view,c,{plan,landed:0,spinTime:start-2.7+2.7*frac,t:0},675);
          assert.equal(shot.id,'guest'+k);assert.equal(shot.dialogue,null);
          assert.equal(labels.at(-1)[0],casts[k]);
          const [,x,y]=frames.at(-1);cols.push(x);
          assert.equal(y,941*k/4+2)
        }
        assert.equal(new Set(cols).size,4);
      }
      state.finish(plan);
    }
    assert.deepEqual(seen,[1,7,14,19])
  }
});
