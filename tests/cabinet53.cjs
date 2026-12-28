const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'../web',name),'utf8');

function fixture(){
  const timers=new Map(),images=new Map(),classes=new Set();
  const gradient=()=>({addColorStop(){}});
  function canvas(n){
    const draws=[];
    const context=new Proxy({
      createLinearGradient:gradient,createRadialGradient:gradient,
      drawImage(...args){draws.push(args)}
    },{get:(obj,k)=>obj[k]??(()=>{})});
    return {draws,dataset:{reel:String(n)},width:464,height:192,isConnected:true,
      classList:{toggle(k,set){if(set)classes.add(k);else classes.delete(k)}},
      getContext:()=>context};
  }
  const screen=canvas(),cells=Array.from({length:42},(_,n)=>canvas(n%6));
  const root={querySelector:()=>screen,querySelectorAll:()=>cells,classList:{...screen.classList,contains:k=>classes.has(k)}};
  class Image{
    set src(url){this.url=url;images.set(url,this)}
    load(){this.naturalWidth=1536;this.naturalHeight=1024;this.onload?.()}
  }
  const w={TNReelFoil:'foil',TNFilmFX:{draw(){}}};
  const ctx=vm.createContext({window:w,Image,URL:{createObjectURL:id=>'blob:'+id,revokeObjectURL(){}},document:{createElement:()=>canvas()},
    setTimeout(fn){timers.set(fn,fn);return fn},clearTimeout(fn){timers.delete(fn)}});
  for(const f of ['film-reels.js','film.js','prologue.js'])vm.runInContext(source(f),ctx);
  return {w,root,images,classes,cells,screen,timers};
}


const roster='dskajp';
const sheets=Object.fromEntries([...roster].map(id=>[id,{name:'cast39/'+id+'.webp',blob:id}]));
const sheetId=im=>im.draws?.[0]?.[0]?.url?.split('blob:')[1];
async function provide(film,images,classes){
  const pending=film.useCast(sheets);
  for(const id of roster.slice(0,5))images.get('blob:'+id).load();
  await Promise.resolve();
  assert(!classes.has('np-cast-ready'));
  images.get('blob:p').load();
  await pending;
  assert(classes.has('np-cast-ready'));
  assert(!images.has('film/crew.webp'));
}

test('first complete cast updates all 36 strip symbols and 6 previews once, without polling',async()=>{
  const {w,root,images,classes,cells,timers}=fixture();
  classes.add('np-pending');
  const film=w.TNFilm.mount(root);
  for(let i=0;i<5;i++)film.refresh();
  assert.equal(timers.size,0);
  assert.equal(images.has('film/crew.webp'),false);
  assert.ok(cells.every(c=>c.draws.length===1));
  Object.assign(images.get('foil'),{naturalWidth:1536,naturalHeight:1024});
  film.refresh();
  assert.ok(cells.every(c=>c.draws.length===1),'intrinsic size alone must not swap a drum');
  images.get('foil').load();
  classes.delete('np-pending');
  film.refresh();
  await provide(film,images,classes);
  film.refresh();
  for(const [i,c] of cells.entries()){
    assert.equal(c.draws.length,3);
    const sprite=c.draws.at(-1)[0];
    assert.equal(sprite,cells[i%6].draws.at(-1)[0]);
    const draw=sprite.draws.find(([im])=>im.url==='foil');
    assert.deepEqual(draw.slice(1,5),[i%3*512,Math.floor((i%6)/3)*512,512,512]);
    const [portrait,...crop]=sprite.draws.find(([im])=>sheetId(im));
    assert.equal(sheetId(portrait),'kdsjpa'[i%6]);
    assert.deepEqual(crop.slice(0,4),[i%6===4?513:1,1,510,510]);
    assert.deepEqual(portrait.draws.at(-1).slice(1,5),i%6===4?[512,512,512,512]:[0,0,512,512]);
  }
  cells[0].dataset.reel='4';
  film.refresh();
  assert.equal(cells[0].draws.at(-1)[0],cells[4].draws.at(-1)[0]);
  assert.equal(timers.size,0);
  film.destroy();
});

test('all 36 chapters retain moving exposures and paint the current speaker from the reel sheet with reduced motion',async()=>{
  const {w,root,images,screen,classes}=fixture();
  w.matchMedia=()=>({matches:true});
  const film=w.TNFilm.mount(root);
  await provide(film,images,classes);
  film.run(true);
  const load=()=>{for(const [url,image] of images)if(url.startsWith('film/')&&!image.naturalWidth)image.load()};
  for(let n=0;n<36;n++){
    const frames=new Set();
    for(let i=0;i<25;i++){
      const mark=w.TNPrologue.scenes[n][1];
      const before=screen.draws.length;
      film.frame(n,mark,'',.04,0);load();
      const layer=screen.draws.slice(before);
      const [im,x,y]=layer.findLast(([im])=>im.url?.startsWith('film/'));
      const crew=layer.filter(([im])=>sheetId(im));
      const expected=[4,0,2,5,3,1][n%6];
      assert.equal(screen.dataset.cast,'kdsjpa'[expected]);
      assert(crew.length>=2,'speaker and listener required at '+n);
      assert.equal(sheetId(crew.at(-2)[0]),'kdsjpa'[expected]);
      frames.add([im.url,x,y].join());
    }
    assert(frames.size>=7,'scene '+n);
  }
  const before=screen.draws.length;
  film.frame(0,'','lineup',.04,0);
  assert.equal(screen.draws.slice(before).map(([im])=>sheetId(im)).join(''),roster);
  assert(!images.has('film/crew.webp'));
  assert(!images.has('film/cast.webp'));
  assert.equal(screen.dataset.source,'frames');
  film.destroy()
});

test('when video playback is unavailable, bonus and final use the original moving strips',()=>{
  const {w,root,images,screen}=fixture();
  const film=w.TNFilm.mount(root);film.run(true);
  const exposures=new Set();
  for(let i=0;i<1440;i++){
    film.frame(24,'カイト',i<1410?'bonus':'finale',.04,30);
    for(const [url,im] of images)if(url.startsWith('film/')&&!im.naturalWidth)im.load();
    const [im,x,y]=screen.draws.at(-1);
    exposures.add([im.url,x,y].join());
    if(i<260)assert.equal(im.url,'film/vault.webp');
    if(i>280)assert.notEqual(im.url,'film/vault.webp');
  }
  assert(exposures.size>166);
  film.destroy()
});

test('only one retry runs per local guide, and it ends on dismissal',()=>{
  const {w,root,cells,timers}=fixture();
  w.TNReelArt(w);
  for(let i=0;i<4;i++)w.TNReels.legend(root);
  assert.equal(timers.size,1);
  for(const c of cells)c.isConnected=false;
  for(const fn of Array.from(timers.values())){timers.delete(fn);fn()}
  assert.equal(timers.size,0);
  assert.ok(cells.every(c=>c.draws.length===1));
});

test('a failed or detached decode never publishes a partial cast or an alternate style',async()=>{
  for(const detach of [false,true]){
    const {w,root,images,classes,cells}=fixture();
    const film=w.TNFilm.mount(root),pending=film.useCast(sheets);
    for(const id of roster.slice(0,5))images.get('blob:'+id).load();
    if(detach){film.destroy();images.get('blob:p').load()}
    else images.get('blob:p').onerror();
    await pending;
    assert(!classes.has('np-cast-ready'));
    assert(!images.has('film/crew.webp'));
    assert(cells.every(cell=>cell.draws.length===1));
    if(!detach)film.destroy()
  }
});
