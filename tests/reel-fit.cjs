const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'../web',name),'utf8');
const window={};
vm.runInNewContext(source('film-reels.js'),{window});
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('the entire 040 or character symbol fits the payline without flattening',()=>{
  for(const [w,h] of [[188,54],[238,61],[282,69],[312,73],[448,74],[560,92]]){
    const rw=(w-.244*h)/3;
    for(const aspect of [376/218,464/192]){
      const {width,height,step,edge}=window.TNReelLayout(rw,h,aspect);
      close(width/height,aspect);
      assert(width<=rw&&height<=h*.82+1e-7);
      assert(width>=rw*.98||height>=h*.819);
      assert(step>height&&edge>h*.04&&edge<(h-height)/2);
      assert(step+height*.48>h*.5,'neighbour is cropped or entirely hidden');
    }
  }
});

test('local resize keeps pixel aspect on a drum-only change, without resizing the LCD layout',()=>{
  const player=source('slot-data.js');
  const code=player.slice(player.indexOf('function sizeDrums('),player.indexOf("addEventListener('message',function accept"));
  const {sizeDrums,fitClassic}=vm.runInNewContext(code+';({sizeDrums,fitClassic})');
  const fit=vm.runInNewContext(sizeDrums(`(strip,reels)=>{
    const w=1080,height=374,lcd={width:w,height};
    if(w!==lcd.width||height!==lcd.height){
      reels.canvas.width=Math.round(w*954/1080);reels.canvas.height=Math.round(w/3);
    }
  }`));
  const reels={canvas:{width:954,height:360}};
  for(const width of [232,310,215]){
    fit({width,height:62},reels);
    assert.equal(reels.canvas.width,954);
    assert.equal(reels.canvas.height,Math.round(954*62/width));
  }
  const stub=`const step=h*.336;
    if(Math.abs(rel)>1.95)continue;
    const sprite=icon(ctx,mode,root.NG.symbolAt(j,k))[run];`;
  const changed=fitClassic(stub);
  assert.match(changed,/TNReelLayout\(rw,h,376\/218\)/);
  assert(changed.endsWith(stub.slice(stub.indexOf('const sprite='))));
});

test('the public strip centers every stopped badge and hides the rows on either side',()=>{
  const css=source('prologue.css');
  const strip=css.match(/\.np \.np-reels>div>div\{([^}]+)\}/)[1];
  assert.match(strip,/height:1200%/);
  assert.match(strip,/top:0\b/);
  assert.match(css,/\.np \.np-reels>div\{[^}]*overflow:hidden/);
  assert.match(css,/\.np \.np-reels span canvas\{[^}]*object-fit:contain/);
  assert.match(css,/\.np \.np-reels span\{[^}]*height:calc\(100% \/ 12\)/);
});
