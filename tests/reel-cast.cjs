const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../web/film-reels.js'),'utf8');
// Exercise the same serialized renderer without needing a private package.
function fixture(){
  const available=new Set(),painted=[],calls=[],warmed=new Set();
  function canvas(n){
    const images=[],gradient=()=>({addColorStop(){}});
    const ctx=new Proxy({
      drawImage(...a){images.push(a)},
      createLinearGradient:gradient,createRadialGradient:gradient
    },{get:(o,k)=>o[k]??(()=>{})});
    return {images,getContext:()=>ctx,setAttribute(){},isConnected:true,dataset:{reel:String(n)},width:464,height:192};
  }
  const window={
    Cast39:{
      available:id=>available.has(id),warm:id=>warmed.add(id),
      draw(c,id,x,y,size,t,opt){assert(opt.fixed);painted.push(id)}
    },
    NG:{symbolAt(j,k){calls.push([j,k]);return k===0?j:j+3}}
  };
  vm.runInNewContext(source,{window,document:{createElement:()=>canvas()},setTimeout(){},clearTimeout(){},
    MutationObserver:class{observe(){}disconnect(){}}});
  window.TNReelArt(window);
  const reels=window.TNReels,screen=canvas(),ctx=screen.getContext();
  const draw=(state,offsets=[0,0,0])=>reels.draw(ctx,300,70,0,'night',offsets,[false,true,false],0,state);
  return {window,canvas,available,painted,calls,warmed,reels,screen,ctx,draw}
}

test('the public reach visibly decelerates to the gap before the pair, then lands the real symbol',()=>{
  const {window,canvas,reels}=fixture();
  const cells=[0,1,2].map(i=>({
    dataset:{stop:String(i===2?3:0)},classList:{contains:()=>i===2},
    querySelectorAll:()=>Array.from({length:6},(_,n)=>canvas(n))
  }));
  let screen;
  const rack={children:cells,classList:{add(){}},append(c){screen=c},
    getBoundingClientRect(){return {width:240,height:64}}};
  const host={classList:{contains:k=>k==='np-unified'},querySelector:()=>rack};
  reels.opening(host);
  const ctx=screen.getContext(),h=screen.height,w=screen.width;
  const faces=cells[0].querySelectorAll().map((_,i)=>reels.icon(ctx,'night',i));
  const {step}=window.TNReelLayout((w-h*.244)/3,h,faces[0][0].width/faces[0][0].height);
  const render=t=>{
    screen.images.length=0;reels.opening(host,t);
    return screen.images.filter(([,x])=>x>w*.60);
  };
  const last=cells[2];
  for(const start of [0,.1,.29,.52]){
    last.tnBrake={};
    let previous,speed=1;
    for(let i=0;i<=16;i++){
      last.tnBrake.progress=i/16;
      const [[sprite,,y,,height]]=render(start+i*.04);
      const id=faces.findIndex(pair=>pair[1]===sprite);
      assert.notEqual(id,-1);
      const raw=id-(y+height/2-h/2)/step;
      if(i===0){previous=raw;continue}
      const p=raw-6*Math.round((raw-previous)/6);
      assert(previous>p&&previous-p<speed);
      speed=previous-p;previous=p
    }
    assert(Math.abs(previous-6*Math.floor(previous/6)-.55)<1e-6)
  }
  last.classList.contains=()=>false;last.tnBrake=null;
  assert(render().some(([img,,y,,height])=>img===faces[3][0]&&Math.abs(y+height/2-h/2)<1e-6));
  reels.closeOpening();
});

test('late portrait decode upgrades a paused strip and the guide from the same six LCD cels',()=>{
  const {canvas,available,painted,calls,warmed,reels,screen,ctx,draw}=fixture();
  const nodes=Array.from({length:6},(_,n)=>canvas(n));
  const order=['k','d','s','j','p','a'];
  assert.deepEqual(Array.from(reels.marks,m=>m.id),order);
  reels.legend({isConnected:true,querySelectorAll:()=>nodes});
  assert.deepEqual([...warmed],order);
  const offsets=[0,0,0];
  draw({phase:'idle'},offsets);
  const expected=calls.slice();
  calls.length=0;screen.images.length=0;
  offsets.fill(5);
  for(const id of order)available.add(id);
  reels.refresh();
  assert.deepEqual(calls,expected);
  assert.deepEqual(new Set(painted),new Set(order));
  assert.equal(painted.length,6);
  for(const [i,node] of nodes.entries()){
    const sprite=reels.icon(ctx,'night',i);
    assert(sprite.portrait);
    assert.equal(node.images.length,2);
    assert.equal(node.images.at(-1)[0],sprite[0]);
    assert.equal(node.width/node.height,sprite[0].width/sprite[0].height);
    if(i<3){
      const [,,y,width,height]=screen.images.find(([img])=>img===sprite[Number(i===1)]);
      assert(Math.abs(width/height-node.width/node.height)<1e-8);
      assert(Math.abs(y+height/2-35)<1e-8)
    }
  }
  calls.length=0;reels.refresh();assert.equal(calls.length,0);
});

test('both private stop formats conceal the last symbol, including a late decode during blackout',()=>{
  for(const key of ['012','021','102','120','201','210']){
    const order=[...key].map(Number);
    for(const stopped of [order,order.slice(0,2)]){
      const {draw,calls,available,reels,screen}=fixture();
      draw({phase:'brake',landed:0,count:3,stopped,result:false});
      assert.deepEqual(new Set(calls.map(([j])=>j)),new Set(order.slice(0,2)));
      screen.images.length=0;
      draw({phase:'blackout'});
      available.add('k');reels.refresh();
      assert.equal(screen.images.length,0);
      calls.length=0;draw({phase:'result',count:3,stopped,result:true});
      assert.deepEqual(new Set(calls.map(([j])=>j)),new Set(order));
    }
  }
});

test('TN40 guide links work without the RUSH action and newer guides stay single',()=>{
  const {window}=fixture();
  const old=window.TNCastGuide("const names=[['赤7','紅眼','彼岸花','仮面','ベル','水晶']];\n"+
    "dialog('演出一覧',shortcut38());\n if(a==='devil38')return demo38();\nfunction paytable(){}");
  assert.match(old,/button\('reelGuide'/);
  assert.match(old,/if\(a==='reelGuide'\)return paytable\(/);
  assert.match(old,/NG\.reward\(ids,true\)/);
  assert.equal(window.TNCastGuide(old),old);
  const native="if(m.phase==='blackout'){reels.fillStyle='#000';reels.fillRect(0,0,w,h)}\n else TNReels.draw(reels,w,h)";
  assert.equal(window.TNCastGuide(native),'TNReels.draw(reels,w,h)');
});

test('illustrated releases keep the original strip while portrait releases use the shared renderer',async()=>{
  const {window}=fixture();
  const player=fs.readFileSync(path.join(__dirname,'../web/slot-data.js'),'utf8');
  const code=player.slice(player.indexOf("if(layout&&files.has('reels.js')"),player.indexOf('const compactStyle='));
  const install=vm.runInNewContext('(async(files,classic,illustrated=false)=>{'+code+'})',{
    fitClassic:s=>'fit:'+s,
    window,Blob,types:{js:'text/javascript'},sizeDrums:s=>s,
    art:window.TNReelArt,layout:window.TNReelLayout,guide:window.TNCastGuide
  });
  for(const [classic,native,illustrated] of [[true,false,true],[true,false],[false,false],[false,true]]){
    const game=native?'const name=TNReels.marks[0].name;':"const names=[['赤7','紅眼','彼岸花','仮面','ベル','水晶']];";
    const files=new Map([
      ['game.js',new Blob([game])],
      ['reels.js',new Blob([native?'ht=wd*(192/464)':'original'])],
      ['cast39.js',new Blob(['try{entry.art=matte(im)}catch{}'])]
    ]);
    await install(files,classic,illustrated);
    if(illustrated){
      assert.equal(await files.get('reels.js').text(),'fit:original');
      assert.equal(await files.get('game.js').text(),game);
      assert.doesNotMatch(await files.get('cast39.js').text(),/TNReels/);
      continue
    }
    assert.equal(await files.get('reels.js').text(),'('+window.TNReelArt.toString()+')(window);');
    assert.match(await files.get('game.js').text(),/TNReels\.marks/);
    assert.match(await files.get('cast39.js').text(),/TNReels\?\.refresh/);
  }
});

test('loading and both previews move each drum without drawing or overwriting any outcome',()=>{
 const {window,ctx,screen,reels,calls,available,painted}=fixture();
 const fictional=[];
 window.TNCut66={available:()=>true,badge(c,id){fictional.push(id)}};
 const columns=[new Set(),new Set(),new Set()];
 for(let t=0;t<60;t++){
   screen.images.length=0;
   reels.exhibition(ctx,768,192,t/30);
   for(const [image,x,y,w] of screen.images){
     if(image.width!==464)continue;
     const j=Math.floor((x+w/2)/256);
     columns[j].add(y.toFixed(2))
   }
 }
 assert(columns.every(points=>points.size>40));
 assert.equal(calls.length,0);
 assert.equal(new Set(fictional).size,6);
 for(const id of 'dskajp')available.add(id);
 for(let t=0;t<20;t++)reels.exhibition(ctx,768,192,t/30);
 assert.equal(new Set(painted).size,6,'prefer the signed cast as soon as it has decoded');
 assert.equal(calls.length,0);
 reels.draw(ctx,768,192,0,'night',[0,0,0],[false,false,false],0,{phase:'result',result:true});
 assert.deepEqual([...new Set(calls.map(a=>a[0]))],[0,1,2]);
});
