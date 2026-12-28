'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto,createHash}=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,'../web',name));
const run=(name,env)=>vm.runInNewContext(read(name).toString(),env,{filename:name});
const cast={d:'ダイスケ',s:'シュン',k:'カイト',a:'アナル',j:'ジンキチ',p:'ポンコツ'};
const ids=Object.keys(cast);
const files={crew69:'crew.mp4',...Object.fromEntries(ids.map(id=>['perform-'+id,id+'.webp']))};

test('action69 verifies every film and sheet, retries a damaged response, and caches only the verified data',async()=>{
  const window={},requests=[];
  let bytes;
  const fetch=async(url,opts)=>{
    requests.push([url,opts.credentials,opts.redirect]);
    return new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}});
  };
  run('slot-data.js',{window,Blob,crypto:webcrypto,fetch,AbortController,setTimeout,clearTimeout});
  const {action67}=window.TNSlotData;
  const hashes=new Set();
  for(const [key,name] of Object.entries(files)){
    const url='film/action69/'+name,original=read(url);
    bytes=Buffer.from(original);
    bytes[bytes.length>>1]^=1;
    assert.equal(await action67(key),null,key+' must reject a same-size edit');
    bytes=original;
    const [first,second]=await Promise.all([action67(key),action67(key)]);
    assert(first instanceof Blob,key+' must load the pinned file');
    assert.equal(first,second);
    assert.equal(await action67(key),first);
    assert.equal(first.type,name.endsWith('.mp4')?'video/mp4':'image/webp');
    assert.equal(first.size,original.length);
    assert(Buffer.from(await first.arrayBuffer()).equals(original),key);
    assert.deepEqual(requests.splice(0),[[url,'omit','error'],[url,'omit','error']]);
    hashes.add(createHash('sha256').update(original).digest('hex'));
  }
  assert.equal(hashes.size,7);
  assert.equal(await action67('perform-unknown'),null);
  assert.deepEqual(requests,[]);
});

test('six two-second performances fit the movie clock and the 4 × 4 exposure sheets',()=>{
  const src=read('film/action69/crew.mp4');
  assert.equal(src.toString('ascii',4,8),'ftyp');
  assert(src.indexOf('moov')>0&&src.indexOf('moov')<src.indexOf('mdat'));
  const header=src.indexOf('mvhd'),sizes=src.indexOf('stsz'),video=src.indexOf('avc1',src.indexOf('stsd'));
  assert(header>0&&sizes>0&&video>0);
  assert.equal(src[header+4],0);
  assert.equal(src.readUInt32BE(header+20)/src.readUInt32BE(header+16),ids.length*2);
  assert.equal(src.readUInt32BE(sizes+12),ids.length*2*24);
  const w=src.readUInt16BE(video+28),h=src.readUInt16BE(video+30);
  assert.deepEqual([w,h],[400,220]);
  for(const id of ids){
    const sheet=read('film/action69/'+id+'.webp');
    assert.equal(sheet.toString('ascii',0,4),'RIFF');
    assert.equal(sheet.readUInt32LE(4)+8,sheet.length);
    assert.equal(sheet.toString('ascii',8,16),'WEBPVP8 ');
    assert.equal(sheet.readUInt16LE(26)&0x3fff,w*4);
    assert.equal(sheet.readUInt16LE(28)&0x3fff,h*4);
  }
});

// Exercise the serialized projector used by the sandbox. The local cast and
// the failed video elements are synthetic. No linked files are required.
function projector(t,linked){
  const window={},drawing=[];
  const URL={createObjectURL:blob=>blob.key||'blob:retry',revokeObjectURL(){}};
  run('cinema66.js',{window});
  const build=vm.runInNewContext('('+window.TNCinema66.toString()+')',{URL,Blob,performance,setTimeout,clearTimeout});
  const host={
    Image:class{
      set src(key){
        this.key=key;
        [this.naturalWidth,this.naturalHeight]=key==='dispatch'?[768,2304]:
          /^(perform|lead)-/.test(key)?[1600,880]:key.startsWith('plate-')?[1616,888]:[1200,656];
      }
      get src(){return this.key}
    },
    document:{body:{appendChild(){}},createElement:()=>({
      style:{},error:{code:4},readyState:0,paused:true,
      setAttribute(){},removeAttribute(){},load(){},play(){},pause(){},remove(){}
    })}
  };
  const ctx={
    save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},fillRect(){},
    moveTo(){},lineTo(){},closePath(){},stroke(){},fillText(){},
    createLinearGradient(){return {addColorStop(){}}},
    drawImage(image,...args){drawing.push({key:image.key,args})}
  };
  const blob=key=>Object.assign(new Blob([key]),{key});
  const plates={};
  for(const id of [...ids,'red','gate','dawn'])for(const suffix of ['','2'])plates[id+suffix]=blob('plate-'+id+suffix);
  const requests=[];
  const player=build(host,linked?{clip:blob('local'),plates}:null,null,()=>{},name=>requests.push(name));
  t.after(()=>player.destroy());
  player.play(ctx,960,416,{all:true,age:0});
  for(const name of Object.keys(files))assert.equal(requests.filter(key=>key===name).length,1,'missing or duplicate '+name);
  const shared=fs.readdirSync(path.join(__dirname,'../web/film/action67')).filter(file=>file.endsWith('.webp')).map(file=>file.slice(0,-5));
  for(const key of [...shared,'dispatch','bridge','encounter',...Object.keys(files)])player.receive(key,blob(key));
  function sample(q){
    drawing.length=0;
    assert(player.play(ctx,960,416,q),JSON.stringify(q));
    const key='perform-'+q.actor;
    const shots=drawing.filter(d=>d.key?.startsWith('perform-'));
    if(!shots.length&&!player.scene?.startsWith('perform-'))return null;
    assert.equal(player.scene,key,JSON.stringify(q));
    assert(shots.length>0,'the take must actually be drawn');
    for(const shot of shots)assert.equal(shot.key,key,'the action must match the speaker');
    const [sx,sy,sw,sh,,,dw,dh]=shots[0].args;
    assert(shots[0].args.every(Number.isFinite));
    assert(sw>0&&sh>0&&dw>0&&dh>0);
    const col=Math.floor((sx+sw/2)/400),row=Math.floor((sy+sh/2)/220);
    assert(col>=0&&col<4&&row>=0&&row<4);
    assert(sx>=col*400-.01&&sx+sw<=(col+1)*400+.01,'cropped across two columns');
    assert(sy>=row*220-.01&&sy+sh<=(row+1)*220+.01,'cropped across two rows');
    assert.equal(4*row+col,Math.floor(q.age*16/Math.max(2,q.length||2)),key+' exposure at '+q.age);
    return 4*row+col
  }
  return {player,sample,ctx,blob,drawing,plates}
}

function* serial(player,route){
  const window={};
  run('ensemble.js',{window});
  const team=window.TNEnsemble(),root={Leads:{byId:id=>({start:ids.indexOf(id)*10})},Osaka:{cast,colors:{}},TNCut66:player};
  const session=team.create(root,()=>null,()=>.5);
  for(let i=0;i<24;i++){
    const p=session.next({role:'miss',opening57:true}),{index:caseIndex,at:turn}=p.team57;
    const scene=team.scene(root,{...p,branch:route});
    for(const [part,unit] of scene.units.entries()){
      const {who:actor,at}=unit.dub[0];
      assert.equal(actor,p.team57.actors[part]);
      yield {actor,caseIndex,turn,part,route,length:unit.total-at}
    }
    session.finish({...p,branch:route});
  }
}
function* opening(route){
  const window={};
  run('prologue.js',{window});
  for(const [chapter,[,name]] of window.TNPrologue.scenes.entries()){
    const actor=ids.find(id=>cast[id]===name);
    assert(actor,name);
    yield {actor,preview:true,chapter,caseIndex:Math.floor(chapter/12),turn:chapter%6,part:Math.floor(chapter/6)%2,route}
  }
}
for(const linked of [false,true])for(const route of [0,1]){
  test((linked?'four nights':'three opening acts')+', route '+route+': all six speakers have moving action without MP4 decoding',t=>{
    const {player,sample}=projector(t,linked);
    const moving=new Set();
    let count=0;
    for(const q of linked?serial(player,route):opening(route)){
      const frames=new Set();
      for(const age of [.44,.78,1,1.5]){
        const tile=sample({...q,age,t:count*3+age});
        if(tile!==null)frames.add(tile);
      }
      // Require different source exposures within the same line. A pan
      // over a still or the same pose on several lines cannot satisfy this.
      if(frames.size>=2)moving.add(q.actor);
      count++;
    }
    assert.equal(count,linked?72:36);
    assert.deepEqual([...moving].sort(),[...ids].sort());
  });
}

test('all six public action negatives are pinned and have sixteen complete exposures',async()=>{
  const window={},hashes=new Set();
  run('slot-data.js',{window,Blob,crypto:webcrypto,fetch:async url=>new Response(read(url)),AbortController,setTimeout,clearTimeout});
  for(const id of ids){
    const clip=await window.TNSlotData.action67('lead-'+id);
    assert.equal(clip.type,'image/webp');
    const image=Buffer.from(await clip.arrayBuffer());
    assert.equal(image.readUInt32LE(4)+8,image.length);
    assert.equal(image.readUInt16LE(26)&0x3fff,1600);
    assert.equal(image.readUInt16LE(28)&0x3fff,880);
    hashes.add(createHash('sha256').update(image).digest('hex'));
  }
  assert.equal(hashes.size,6);
});

for(const edition of ['public','private'])test(edition+' driver, reel and choreography agree through both branches',t=>{
  const {player,ctx,blob,drawing,plates}=projector(t,false);
  for(const id of ids)player.receive('lead-'+id,blob('lead-'+id));
  assert.equal(player.castEdition,'public');
  if(edition==='private'){
    for(const id of ids)plates['lead-'+id]=blob('lead-private-'+id);
    player.attach({clip:blob('new'),plates});
    for(const id of ids)player.receive('lead-'+id,blob('lead-late-'+id));
  }
  const key=id=>(edition==='private'?'lead-private-':'lead-')+id;
  for(const id of ids){
    assert.equal(player.castEdition,edition);
    drawing.length=0;
    assert(player.badge(ctx,id,45,45,25));
    assert.equal(drawing[0].key,key(id));
    player.play(ctx,960,416,{ordinary:true,preview:true,t:2*ids.indexOf(id)+.51,age:.51});
    assert.equal(player.scene,'lead-'+id);
  }
  for(const route of [0,1]){
    const count=Object.fromEntries(ids.map(id=>[id,0])),roll=[],acts=Array.from({length:4},()=>new Set());
    for(const q of serial(player,route)){
      const positions=new Set();
      for(const age of [.16,.85,1.62]){
        drawing.length=0;
        player.play(ctx,960,416,{...q,age,t:age});
        if(!/^(lead|perform)-/.test(player.scene))continue;
        assert.equal(player.scene.split('-')[1],q.actor);
        const shot=drawing[0];
        assert.equal(shot.key,player.scene.startsWith('lead-')?key(q.actor):player.scene);
        const [x,y,w,h]=shot.args;
        assert(Number.isFinite(x+y+w+h)&&w>0&&h>0);
        positions.add(Math.floor((x+w/2)/400)+4*Math.floor((y+h/2)/220));
      }
      if(!positions.size){roll.push('-');continue}
      assert.equal(positions.size,3,'actor must move during the line');
      acts[q.caseIndex].add(q.actor);count[q.actor]++;roll.push(q.actor);
    }
    assert.equal(roll.length,72);
    assert.deepEqual([...new Set(roll.slice(0,6))].sort(),ids.slice().sort());
    assert.deepEqual(acts.map(a=>a.size),[6,6,6,6]);
    assert.deepEqual(Object.values(count),[6,6,6,6,6,6]);
  }
});
