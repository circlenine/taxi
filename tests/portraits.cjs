// The five existing portrait drawings are test inputs. No live service, photos,
// account or business data are needed. All network requests are intercepted.
'use strict';
const {test,before,after}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
let chromium;
try{({chromium}=require('playwright'));}catch{}
const executablePath=process.env.CHROME_BIN || (fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
const enabled=chromium && (executablePath||fs.existsSync(chromium.executablePath()));
const run=(title,fn)=>test(title,{skip:enabled?false:'Requires Playwright Chromium'},fn);
const web=path.resolve(__dirname,'../web');
let browser;
const errors=[];
before(async()=>{if(enabled)browser=await chromium.launch({executablePath,headless:true})});
after(async()=>{await browser?.close();assert.deepEqual(errors,[])});

async function fixture(block=()=>false){
  const p=await browser.newPage(),paths=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin==='https://unit.invalid' && url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    paths.push(url.pathname);
    if(url.origin!=='https://unit.invalid'||!/^\/img\/(dai|shun|jin|ana|pon)(_s)?\.png$/.test(url.pathname)||await block(url.pathname))return r.abort();
    return r.fulfill({path:path.join(web,url.pathname)});
  });
  await p.goto('https://unit.invalid/');
  await p.evaluate(()=>{
    window.sayFaceSrc=id=>'/img/'+id+'.png';
    window.render=(id,mood='neutral',gear={},r=100)=>{
      const c=document.createElement('canvas');c.width=c.height=260;
      const g=c.getContext('2d');
      TNArt.face(g,{id,gear,face:'https://other.invalid/img/dai.png'},130,130,r,mood);
      return c;
    };
    window.ready=[];
    document.addEventListener('tn-art-ready',e=>ready.push(e.detail));
  });
  for(const file of ['drive-polish.js','crew.js','race-art.js']){
    await p.addScriptTag({path:path.join(web,file)});
  }
  return {p,paths};
}

run('race badges retain the pixels of the coloured header portraits through every reaction',async()=>{
  const {p,paths}=await fixture();
  try{
    const data=await p.evaluate(async ponSource=>{
      const samples=document.createElement('canvas');samples.width=6*180;samples.height=4*180;
      const grid=samples.getContext('2d');grid.fillStyle='#071020';grid.fillRect(0,0,samples.width,samples.height);
      const center=c=>c.getContext('2d').getImageData(96,99,68,82).data;
      const same=(a,b)=>a.every((v,i)=>v===b[i]);
      const start=Object.fromEntries(TNCrew.crew.map(({id})=>[id,center(render(id))]));
      await TNArt.preload();
      const eyes={dai:[220,175,.420],shun:[227,168,.415],jin:[218,153,.405],ana:[227,168,.402],pon:[221,164,.420]};
      const changed=[],correct=[],overwritten=[],unchanged=[];
      for(const [i,{id}] of TNCrew.crew.entries()){
        const badge=render(id),plain=center(badge);
        if(!same(start[id],plain))changed.push(id);
        if(eyes[id]){
          // The fifth drawing already contains the final colours.
          const img=new Image();img.src=id==='pon'?ponSource:await tnPortrait(id);await img.decode();
          const copy=document.createElement('canvas');copy.width=copy.height=260;
          const g=copy.getContext('2d'),[x,y,z]=eyes[id];
          g.imageSmoothingQuality='high';
          g.translate(130,130);
          g.drawImage(img,-x*z,-y*z-13,440*z,440*z*img.naturalHeight/img.naturalWidth);
          const pixels=center(copy);
          // Antialiased hairs can pick up the rim colour. Compare the opaque
          // centre of the original artwork, including the eyes and mouth.
          let solid=0,diff=0;
          // The new full-colour PNG has slightly translucent inks (typically
          // alpha 252–253). Bound the possible background contribution. The
          // original four retain exact equality on their opaque interiors.
          for(let i=0;i<pixels.length;i+=4)if(pixels[i+3] >= (id==='pon'?250:255)){
            solid++;
            const tolerance=255-pixels[i+3];
            if(Math.abs(pixels[i]-plain[i])>tolerance||Math.abs(pixels[i+1]-plain[i+1])>tolerance||Math.abs(pixels[i+2]-plain[i+2])>tolerance)diff++;
          }
          if(solid>5300 && diff<solid*.01)correct.push(id);
        }
        for(const mood of ['happy','surprise','sad','angry']){
          const m=render(id,mood);
          if(!same(center(m),plain))overwritten.push([id,mood]);
          if(m.toDataURL()===badge.toDataURL())unchanged.push([id,mood]);
        }
        const loadout=(...slots)=>Object.fromEntries(slots.map(slot=>[slot,TNCrew.catalog.find(x=>x.slot===slot)]));
        const previews=[badge,render(id,'happy',loadout('hat','glasses','earrings')),render(id,'sad',loadout('mask','earrings')),render(id,'surprise')];
        previews.forEach((c,j)=>grid.drawImage(c,i*180,j*180,180,180));
        // The ranking and road share a compact texture.
        for(const r of [6,22])if(eyes[id] && !render(id,'neutral',{},r).getContext('2d').getImageData(130,130,1,1).data[3])overwritten.push([id,r]);
      }
      return {changed,correct,overwritten,unchanged,ready,sample:samples.toDataURL().split(',')[1]};
    },'data:image/png;base64,'+fs.readFileSync(path.join(web,'img','pon.png'),'base64'));
    if(process.env.PORTRAIT_SAMPLE)fs.writeFileSync(process.env.PORTRAIT_SAMPLE,Buffer.from(data.sample,'base64'));
    assert.deepEqual(paths.sort(),['/img/ana.png','/img/dai.png','/img/jin.png','/img/pon.png','/img/shun.png']);
    for(const key of ['changed','correct','ready'])assert.deepEqual(data[key].sort(),['ana','dai','jin','pon','shun'],key);
    assert.deepEqual(data.overwritten,[]);
    assert.deepEqual(data.unchanged,[]);
  }finally{await p.close()}
});

run('offline faces recover from thumbnail or silhouette on reconnect without changing driver',async()=>{
  let offline=true;
  const {p,paths}=await fixture(file=>offline && (file.startsWith('/img/dai')||file==='/img/shun.png'));
  try{
    const first=await p.evaluate(async()=>{
      await TNArt.preload();
      window.previous=['dai','shun','kai','pon'].map(id=>render(id).toDataURL());
      return ready;
    });
    assert.deepEqual(first.sort(),['ana','jin','pon','shun']);
    assert.ok(paths.includes('/img/shun_s.png'));
    offline=false;
    const changed=await p.evaluate(async()=>{
      window.dispatchEvent(new Event('online'));
      await TNArt.preload();
      return ['dai','shun','kai','pon'].map((id,i)=>render(id).toDataURL()!==previous[i]);
    });
    assert.deepEqual(changed,[true,true,false,false]);
    assert.equal(paths.some(s=>/kai/.test(s)),false);
    assert.deepEqual(paths.filter(s=>/pon/.test(s)),['/img/pon.png']);
  }finally{await p.close()}
});

run('replacing or removing a local portrait clears all sizes and moods only for that driver',async()=>{
  const {p,paths}=await fixture();
  try{
    await p.evaluate(async()=>{await TNArt.preload(); ready.length=0});
    paths.length=0;
    const result=await p.evaluate(()=>{
      const sample=document.createElement('canvas'),ctx=sample.getContext('2d');
      const {setLocalPortrait:set,hasLocalPortrait:has}=TNArt;
      const capture=id=>[6,22,64].flatMap(r=>['neutral','happy','sad'].map(m=>render(id,m,{},r).toDataURL()));
      const equal=(x,y)=>x.every((v,i)=>v===y[i]);
      const initial=capture('kai'),stock=capture('pon');
      const invalid=[set('kai',sample),set('pon',{}),set('ana',null),set('dai',sample),has('kai')];
      sample.width=440;sample.height=480;
      const paint=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,440,480)};
      paint('#ffeebb');set('kai',sample);const first=capture('kai');
      paint('#669988');set('pon',sample);const other=capture('pon');
      const retained=equal(first,capture('kai'));
      set('kai',sample);const next=capture('kai');
      const independent=has('kai')&&has('pon')&&equal(other,capture('pon'));
      set('kai',null);
      const reset=equal(initial,capture('kai'))&&!has('kai')&&has('pon')&&equal(other,capture('pon'));
      set('pon',null);
      return {invalid,retained,independent,reset,ready,cleared:!has('pon')&&equal(stock,capture('pon'))&&stock.every((v,i)=>v!==other[i]),
        replaced:first.every((v,i)=>v!==next[i]&&v!==initial[i])};
    });
    assert.deepEqual(result,{invalid:[false,false,false,false,false],retained:true,independent:true,
      reset:true,ready:['kai','pon','kai','kai','pon'],cleared:true,replaced:true});
    assert.deepEqual(paths,[]);
  }finally{await p.close()}
});

run('a late stock illustration cannot replace a personal icon, and removal restores the stock at every size',async()=>{
  let release;
  const hold=new Promise(resolve=>{release=resolve});
  const {p,paths}=await fixture(file=>file==='/img/pon.png'?hold:false);
  try{
    await p.evaluate(()=>{
      window.faces=()=>[6,22,64].map(r=>render('pon','neutral',{},r).toDataURL());
      window.shadow=faces();
      window.loading=TNArt.preload();
      window.override=colour=>{
        const c=document.createElement('canvas');c.width=440;c.height=480;
        const g=c.getContext('2d');g.fillStyle=colour;g.fillRect(0,0,c.width,c.height);
        TNArt.setLocalPortrait('pon',c);
        return faces();
      };
      window.chosen=override('#a94ec6');
    });
    release(false);
    const result=await p.evaluate(async()=>{
      await loading;
      const same=(a,b)=>a.every((v,i)=>v===b[i]),different=(a,b)=>a.every((v,i)=>v!==b[i]);
      const priority=TNArt.hasLocalPortrait('pon')&&same(chosen,faces());
      TNArt.setLocalPortrait('pon',null);
      const standard=faces();
      const restored=!TNArt.hasLocalPortrait('pon')&&different(standard,shadow)&&different(standard,chosen);
      const second=override('#1247ae');
      const replace=different(chosen,second)&&different(standard,second);
      TNArt.setLocalPortrait('pon',null);
      return {priority,restored,replace,reusable:same(standard,faces())};
    });
    assert.deepEqual(result,{priority:true,restored:true,replace:true,reusable:true});
    assert.deepEqual(paths.filter(s=>/pon/.test(s)),['/img/pon.png']);
  }finally{release(false);await p.close()}
});

run('a registered face appears on the own ordinary header without gear and clears from the open detail',async()=>{
  const {p}=await fixture();
  try{
    await p.evaluate(()=>{
      document.body.innerHTML='<div id="panesTop"></div><div id="hFace"><span class="facebox"><img class="face"><b class="facen">カイト</b></span></div><div class="facebig"><img class="fbimg"><b class="fbname">カイト</b></div>';
      Object.assign(window,{ME:{user:{id:'unit'}},names:{unit:'カイト'},records:[],lastRideLoad:1,rideLoadFailed:false,
        bannerCard:()=>'',bannerSvg:null,bnPlate_:null,bnDrawMap_:null,refreshDriveSky_:null,syncRides_:async()=>{},
        troAll:()=>[],troLv:()=>({lv:1}),accountKey_:k=>k+'.'+ME.user.id,
        selected:[],TNPersonal:{select:(uid,id)=>selected.push([uid,id])}});
    });
    await p.addScriptTag({path:path.join(web,'track.js')});
    await p.waitForFunction(()=>TNTrack?.portrait('kai',true));
    const info=await p.evaluate(()=>{
      const profile=document.createElement('canvas');profile.width=440;profile.height=480;
      profile.getContext('2d').fillRect(0,0,440,480);
      const img=document.querySelector('.face'),detail=document.querySelector('.fbimg');
      const first=TNTrack.portrait('kai',true),full=TNTrack.portrait('kai');
      const before=!TNTrack.speaker();
      TNArt.setLocalPortrait('kai',profile);
      const active=TNTrack.activeDriver();
      const own=TNTrack.speaker()?.k==='kai'&&img.src===TNTrack.portrait('kai',true)&&img.src!==first&&detail.src!==full;
      const hidden=TNTrack.portrait('pon')==='';
      TNArt.setLocalPortrait('kai',null);
      const cleared=!TNTrack.speaker()&&img.src===first&&detail.src===full;
      return {before,active,own,hidden,cleared};
    });
    assert.deepEqual(info,{before:true,active:'kai',own:true,hidden:true,cleared:true});
    // An attributed quote by a different driver must survive the async load
    // of that driver's default portrait, both in the header and its zoom view.
    const publicFace=await p.evaluate(async()=>{
      for(const el of document.querySelectorAll('.facen,.fbname'))el.textContent='ポンコツ';
      const images=Array.from(document.querySelectorAll('.face,.fbimg'));
      for(const img of images)img.src=sayFaceSrc('pon',img.matches('.face'));
      await TNArt.preload();
      await Promise.all(images.map(img=>img.decode()));
      return images.map(img=>new URL(img.src).pathname);
    });
    assert.deepEqual(publicFace,['/img/pon.png','/img/pon.png']);
    await p.evaluate(()=>{names.unit='ポンコツ';document.dispatchEvent(new Event('visibilitychange'))});
    await p.waitForFunction(()=>TNTrack.activeDriver()==='pon');
    assert.deepEqual(await p.evaluate(()=>selected),[['unit','kai'],['unit','pon']]);
    assert.equal(await p.evaluate(()=>{ME=null;return TNTrack.activeDriver()}),null);
  }finally{await p.close()}
});
