const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const page={};
for(const f of ['kaito-fit','illustrated-fit']){
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/',f+'.js'),'utf8'),{window:page});
}
const fit=vm.runInNewContext('('+page.TNIllustratedFit.toString()+')',{Blob});
const tailor=vm.runInNewContext('('+page.TNFitKaito.toString()+')');
const script=s=>new Blob([s],{type:'text/javascript'});
test('illustrated fit is scoped, repeatable and does not load any external portrait',async()=>{
  assert.doesNotMatch(fit.toString(),/fetch\(|localStorage|indexedDB|\.src\s*=|<\/script/i);
  const other=script('const mannequin={k:[1,0],a:[]};');
  const files=new Map(['avatar33.js','other.js','cast39/test.webp'].map(key=>[key,other]));
  await fit(files,tailor);
  const result=files.get('avatar33.js');
  assert.equal(result.type,other.type);
  assert.match(await result.text(),/k:\[\.835,3\],a:\[\]/);
  await fit(files,tailor);
  assert.equal(files.get('avatar33.js'),result);
  assert.equal(files.get('other.js'),other);
  assert.equal(files.get('cast39/test.webp'),other);
});
test('the driver keeps his uniform and facial anchor across coats',async()=>{
  const files=new Map([
    ['kaito-driver.js',script('function draw(c,id,q,w,h,face,time=q*2.2,talking=false){\n}')],
    ['avatar33.js',script("function draw(){const tailoring={k:[1,0],a:[1,1]};const portraits=root.Cast39;if(h!=='k'&&portraits?.available(h)){portraits.draw()}}")],
    ['gold37.js',script("function custom(look,id){return false}const look=extra.look||(root.Movie33?.find(id)),A=root.Avatar33;")]
  ]);
  await fit(files,tailor);
  const cabin=await files.get('kaito-driver.js').text();
  assert.match(cabin,/const painted=false;/);
  assert.match(cabin,/A\.outfit\(c,look,0,0,width,true\)/);
  assert.match(cabin,/wear\(c,look,width,time/);
  const avatar=await files.get('avatar33.js').text();
  assert.match(avatar,/if\(portraits\?\.available\(h\)\)\{portraits.draw/);
  assert.match(avatar,/if\(h!=='k'&&portraits\?\.available\(h\)&&!look.coat/);
  const gold=await files.get('gold37.js').text();
  assert.match(gold,/if\(id==='k'\)return true/);
  assert.match(gold,/id==='k'&&root\.Closet33\.look\(\{\},id\)/);
  for(const file of files.values())new vm.Script(await file.text());
});
test('reel caches follow each actor finishing, including after a failed decode',async()=>{
  for(const name of ['screen23.js','glass24.js']){
    const files=new Map([[name,script("const finished=n!==3||!!photo||!!root.Cast39?.available('k');finished")]]);
    await fit(files,tailor);
    const source=await files.get(name).text();
    for(const id of 'dskajp'){
      const ready=new Set();
      const root={Night23:{faces:[id]},Cast39:{available:key=>ready.has(key)}};
      assert.equal(vm.runInNewContext(source,{n:0,root}),false);
      ready.add(id);
      assert.equal(vm.runInNewContext(source,{n:0,root}),true);
    }
  }
});
test('canvas failure never exposes the unprocessed portrait',async()=>{
  const files=new Map([['cast39.js',script(`function matte(im){
    const c=null;if(!c)return im;
    c.drawImage(im,0,0);
  }
  function decode(im,id,entry){
    entry.art=im;
    try{entry.art=matte(im)}catch{}
  }
  decode`)]]);
  await fit(files,tailor);
  const decode=vm.runInNewContext(await files.get('cast39.js').text());
  const entry={art:null};let failures=0;
  decode({onerror(){failures++}},'k',entry);
  assert.equal(failures,1);
  assert.equal(entry.art,null);
});
test('native ink drawings stay intact when only some sheets are newer',async()=>{
  const source="function matte(im){const c=ctx;c.drawImage(im,0,0);return c}";
  for(const [sizes,ids] of [[[510046,524430,457782,366600],'k'],
    [[510046,470680,537838,366600],'ksa'],[[443896,470680,537838,421000],'kdsaj']]){
    const files=new Map([['cast39.js',script(source)]]);
    [...'dsaj'].forEach((id,n)=>files.set('cast39/'+id+'.webp',{size:sizes[n]}));
    await fit(files,tailor);
    const result=await files.get('cast39.js').text();
    assert.ok(result.includes("if('"+ids+"'.includes(id))inkCels(c,im);"));
    new vm.Script(result);
  }
});
test('readback denial switches to composited ink on every pose, without retry loops',async()=>{
  const source="function matte(im){const c=ctx;c.drawImage(im,0,0);return c}matte";
  const files=new Map([['cast39.js',script(source)]]);
  await fit(files,tailor);
  let reads=0,strokes=0,silhouettes=0;
  const ctx={
    save(){this.saved=this.globalCompositeOperation},
    restore(){this.globalCompositeOperation=this.saved},
    rect(){},beginPath(){},clip(){},clearRect(){},
    drawImage(){
      if(this.globalCompositeOperation==='multiply')strokes++;
      if(this.globalCompositeOperation==='destination-in')silhouettes++;
    }
  };
  const document={createElement:()=>({getContext:()=>({
    getImageData(){reads++;throw Error('blocked')},drawImage(){},fillRect(){}
  })})};
  const matte=vm.runInNewContext(await files.get('cast39.js').text(),{ctx,document});
  assert.equal(matte({},'k'),ctx);
  assert.deepEqual([reads,strokes,silhouettes],[1,6,6]);
});
