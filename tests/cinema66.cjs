'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,'..','web',name));
const src=name=>read(name).toString();
const sha=b=>createHash('sha256').update(b).digest('hex');
function factory(){
 const window={};
 vm.runInNewContext(src('cinema66.js'),{window});
 return vm.runInNewContext('('+window.TNCinema66.toString()+')',{performance,URL,Blob,setTimeout,clearTimeout})
}
test('TA卍I NOTE keeps only the app brand, including in cached editions',()=>{
 const player=factory()({});
 assert.match(src('index.html'),/<title>TA卍I NOTE<\/title>/);
 for(const name of ['prologue.js','slot.css','slot.js','cab-games.js'])assert.doesNotMatch(src(name),/大阪腐種|BOOHOUL|TA卍INOTE/);
 const old='大阪腐種(OSAKA BOOHOUL)';
 assert.equal(player.title('<title>'+old+' 040</title>','game.html'),'<title>TA卍I NOTE</title>');
 assert.equal(player.title(old,'game.js'),'TA卍I NOTE');
 const brand={},nodes={title36:{innerHTML:old},logo36:{innerHTML:old}};
 vm.runInNewContext(player.title(old,'brand36.js'),{window:brand,document:{getElementById(id){return nodes[id]}}});
 assert.equal(brand.Brand36.mark,'');
 for(const node of Object.values(nodes)){assert.equal(node.innerHTML,'');assert.equal(node.hidden,true)}
 assert.doesNotMatch(src('prologue.js'),/<h2>TA<span>卍/);
 assert.doesNotMatch(src('slot.css'),/content:\s*"TA卍I NOTE"/);
 assert.match(src('slot-data.js'),/#title36,#logo36\{display:none!important\}/);
 assert.match(src('index.html'),/class="dn"[^>]*><span class="l1">TA<span class="xg">卍<\/span>I<\/span> <span class="l2">NOTE<\/span>/);
 assert.doesNotMatch(player.title("const lines=['古い説明'];",'prologue32.js'),/古い説明/);
 player.destroy()
});
test('The story uses ブール for the species in the opening and synopsis',()=>{
 const player=factory()({});
 const intro=player.title("const lines=['old'];",'prologue32.js');
 const book=player.title("function book25(){\n}\n$('book25')",'game.js');
 for(const text of [intro,book])assert.match(text,/腐種（ブール）/);
 player.destroy()
});
test('authenticated movie bytes and drum sheets are verified together before use',async()=>{
 const ids=['d','s45','k45','a45','j','p','shot-d','film'];
 const head=Buffer.from(JSON.stringify(ids.map(x=>[x,1]))),len=Buffer.alloc(4);
 len.writeUInt32LE(head.length);
 const bytes=Buffer.concat([len,head,Buffer.from('dskajp12')]);
 const window={};
 vm.runInNewContext(src('slot-data.js').replace(/const filmSize=\d+;/,'const filmSize='+bytes.length+';')
 .replace(/const filmTag='.+?';/,"const filmTag='"+sha(bytes)+"';"),{window,Blob,crypto:webcrypto});
 const {sheets}=window.TNSlotData;
 const {cast}=await sheets(new Blob([bytes]));
 for(const id of 'dskajp')assert.equal(await cast[id].blob.text(),id);
 assert.equal(await cast.movie66.plates.d.text(),'1');
 assert.equal(await cast.movie66.clip.text(),'2');
 assert.equal(cast.movie66.clip.type,'video/mp4');
 bytes[bytes.length-1]^=1;
 assert.equal(await sheets(new Blob([bytes])),null)
});
test('all six actors retain motion and discrete wardrobe registration during MP4 seek or decode failure',()=>{
 let creations=0,closed=0;
 const host={Image:class{naturalWidth=1616;naturalHeight=888},document:{
   body:{appendChild(){}},createElement(){
     creations++;
     return {style:{},setAttribute(){},play(){},load(){},pause(){},removeAttribute(){},remove(){closed++},error:{code:4}}
   }
 }};
 const drawings=[],gear=[];
 const ctx={save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},fillRect(){},
   drawImage(im,x,y){drawings.push([im.src,x,y].join())}};
 const plates={};
 for(const id of 'dskajp')for(const suffix of ['','2'])plates[id+suffix]=new Blob(['fixture']);
 const movie=factory()(host,{clip:new Blob(['bad']),plates},{tracked(c,id,x,y,w,u,o){
   assert.equal(id,o.shot[0]);assert([x,y,w,o.localX,o.localY,o.cellScale].every(Number.isFinite));
   gear.push([id,o.frame])
 }},()=>{});
 try{
   for(const actor of 'dskajp'){
     drawings.length=gear.length=0;
     for(let i=0;i<16;i++)assert(movie.play(ctx,960,416,{actor,turn:1,part:0,solo:true,age:i/8}));
     assert.equal(new Set(drawings).size,16);
     assert(gear.length>=15&&gear.every(g=>g[0]===actor));
   }
   drawings.length=0;movie.group(ctx,960,416,.25);assert.equal(drawings.length,6);
   assert.equal(creations,2,'stop retrying an unavailable decoder')
 }finally{movie.destroy()}
 assert.equal(closed,creations);
});
test('bridge movie and all projection modules match the deployed index and verification pins',()=>{
 const data=src('slot-data.js'),mp4=read('film/nightshift66.mp4');
 assert.equal(mp4.toString('ascii',4,8),'ftyp');
 assert(mp4.indexOf('moov')<mp4.indexOf('mdat'));
 assert(data.includes(sha(mp4))&&data.includes('data.size==='+mp4.length));
 for(const name of ['cinema66.js','wardrobe66.js','ensemble.js','slot.js','film-reels.js','cabinet52.css']){
   assert(src('index.html').includes(name+'?v='+sha(read(name)).slice(0,12)),name)
 }
});
