const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../web/prologue.js'),'utf8');
const cast=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];

test('the three dispatches have two complete caption routes in the same six-driver rotation',()=>{
  const window={};
  vm.runInNewContext(source.replace(' const prizes=', ' w.routes=leads;const prizes='),{window});
  const {scenes}=window.TNPrologue;
  assert.equal(scenes.length,36);
  assert.equal(window.routes.length,3);
  for(const [i,{options,alternate}] of window.routes.entries()){
    assert.equal(new Set(options).size,2);
    assert.equal(alternate.length,8);
    for(let turn=0;turn<12;turn++){
      const [place,who,line]=scenes[12*i+turn];
      assert.equal(who,['ポンコツ','カイト','シュン','アナル','ジンキチ','ダイスケ'][turn%6]);
      const takes=[[place,line]];
      if(turn>=4){
        const other=alternate[turn-4];
        assert.notEqual(other[1],line);
        takes.push(other);
      }
      for(const [location,words] of takes){
        assert(location.trim()&&location.length<=6,location);
        assert.match(words,/^「[^「」]{11,18}」$/u);
      }
    }
  }
});

// Read the live caption and the film call, including when returning mid-line.
function session(initial){
  let saved=initial,episode,tick,frame;
  const nodes=new Map();
  function element(){
    const classes=new Set();
    return {style:{},append(){},remove(){},setAttribute(){},
      classList:{contains:k=>classes.has(k),add(...keys){keys.forEach(k=>classes.add(k))},
        remove(...keys){keys.forEach(k=>classes.delete(k))},toggle(k,on){if(on)classes.add(k);else classes.delete(k)}},
      querySelector(k){if(!nodes.has(k))nodes.set(k,element());return nodes.get(k)}
    };
  }
  const window={TNFilm:{mount:()=>({run(){},destroy(){},frame(at,who){frame={at,who}}})}};
  const document={createElement:element,addEventListener(){},removeEventListener(){}};
  const localStorage={getItem:k=>k.endsWith('/prologue-1')?JSON.stringify(saved):null,
    setItem(k,data){if(k.endsWith('/prologue-1'))saved=JSON.parse(data)}};
  vm.runInNewContext(source,{window,document,localStorage,Math:Object.assign(Object.create(Math),{random:()=>.99}),
    setInterval(fn){tick=fn;return 1},clearInterval(){tick=null}});
  function open(){
    episode?.destroy();nodes.clear();frame=null;
    episode=window.TNPrologue.mount(element(),{key:'sample',blocked:()=>false});
    episode.show(true);
  }
  open();
  return {open,
    resume(){
      const button=nodes.get('.np-resume');
      assert.equal(button.hidden,false);
      assert.equal(button.textContent,'前回の30連を再開');
      button.onclick();
      assert.equal(button.hidden,true);
    },
    current(){
      assert.equal(nodes.get('.np-line b').textContent,frame.who);
      assert.equal(nodes.get('.np-line span').textContent,window.TNPrologue.scenes[frame.at][2]);
      return frame;
    },
    spin(){
      const before=saved;
      if(saved?.auto===false&&!saved.bonus){
        for(let n=0;n<4;n++)nodes.get('.np-action').onclick();
      }else{
        for(let n=0;n<100&&before===saved;n++)tick();
        tick?.(); // First film frame after settlement.
      }
      assert.notEqual(saved,before);
      return saved;
    }
  };
}

for(const reload of [false,true]){
  test('one turn per regular in any six driver lines '+(reload?'with a reload after every manual spin':'in continuous autoplay'),()=>{
    const game=session(reload?{auto:false}:null),speakers=[];
    for(let n=0;n<144;n++){
      const {at,who}=game.current();
      assert.equal(at,(24+Math.floor(n/2))%36);
      if(n%2===0&&cast.includes(who))speakers.push(who);
      game.spin();
      if(reload)game.open();
    }
    assert.equal(speakers.length,72);
    for(let i=0;i<=speakers.length-6;i++){
      assert.deepEqual(speakers.slice(i,i+6).sort(),cast.slice().sort());
    }
  });
}

test('legacy pair saves keep chapter, settings and bonus until explicit resume without spending a dialogue turn',()=>{
  const game=session({six:true,at:31,pair:2,auto:false,audio:true,pt:120,bonus:1,bonusWin:100});
  assert.deepEqual(game.current(),{at:31,who:'カイト'});
  game.resume();
  const result=game.spin();
  assert.equal(result.pt,140);
  assert.equal(result.bonusWin,120);
  assert.equal(result.bonus,0);
  assert.equal(result.auto,false);
  assert.equal(result.audio,true);
  assert.equal(game.spin().at,31);
  game.open();
  assert.equal(game.spin().at,32);
});
