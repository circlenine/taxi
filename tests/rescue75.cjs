'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../web/cinema66.js'),'utf8');
const noop=()=>{};
function projector(reduced,includeNew=true){
  const window={},URL={createObjectURL:blob=>blob.key,revokeObjectURL:noop};
  vm.runInNewContext(source,{window,URL,performance,setTimeout,clearTimeout});
  const plates={},register72={};
  const add=key=>{plates[key]={key}};
  for(const id of 'dskajp'){
    for(const prefix of ['stride-','identity72-','attack72-'])add(prefix+id);
    register72[id]={portrait:Array(2),action:Array(8)}
  }
  add('counter-a');
  add('rescue74'); // Even a previously loaded sheet must not supply a new shot.
  if(includeNew)add('rescue75');
  class Image{
    set src(key){
      this.key=key;
      [this.naturalWidth,this.naturalHeight]=key==='rescue75'?[3344,1882]:
        key==='rescue74'?[1672,941]:key.startsWith('identity72-')?[1280,360]:
        key.startsWith('attack72-')?[1600,450]:[1600,900];
      this.complete=true
    }
    get src(){return this.key}
  }
  const root={Image,matchMedia:()=>({matches:reduced})};
  return window.TNCinema66(root,{register72,plates},null,null,null,true)
}

for(const reduced of [false,true])test('rescue uses nine ordered, isolated exposures per guest, reduced motion='+reduced,()=>{
  const player=projector(reduced);
  assert.equal(player.registeredCast,true);
  const image=player.rescue;
  assert.equal(image?.key,'rescue75');
  const sw=image.naturalWidth/6,sh=image.naturalHeight/6;
  let draws=[];
  const gradient=()=>({addColorStop:noop});
  const c={save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop,scale:noop,
    moveTo:noop,lineTo:noop,stroke:noop,fill:noop,arc:noop,fillRect:noop,
    createRadialGradient:gradient,createLinearGradient:gradient,drawImage(...args){draws.push(args)}};
  for(let guest=0;guest<4;guest++){
    const sequence=[];
    for(let tick=0;tick<=120;tick++){
      draws=[];
      assert.equal(player.helper(c,image,390,219,guest,tick/120),true);
      assert.equal(draws.length,1);
      const [im,x,y,w,h]=draws[0];
      assert.equal(im,image);
      const col=Math.floor(x/sw),row=Math.floor(y/sh);
      assert.equal(Math.floor(row/3),Math.floor(guest/2));
      assert.equal(Math.floor(col/3),guest%2);
      assert.ok(w>sw*.9&&h>sh*.9);
      assert.ok(x>col*sw&&y>row*sh&&x+w<(col+1)*sw&&y+h<(row+1)*sh,
        'sample must stay inside its tile, excluding all dividers');
      const n=row%3*3+col%3;
      if(sequence.at(-1)!==n)sequence.push(n)
    }
    assert.deepEqual(sequence,[0,1,2,3,4,5,6,7,8])
  }
  player.destroy();
  assert.equal(player.rescue,null)
});

test('a verified six-person cast cannot fall back to the retired guest sheet',()=>{
  const player=projector(false,false);
  assert.equal(player.registeredCast,true);
  assert.equal(player.rescue,null);
  player.destroy()
});

test('the four rescue captions cut on the exact 30 fps frame and reset the shot clock',()=>{
  const root={TNCabStreet:()=>({})};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/cab-games.js'),'utf8'),{window:root});
  const sheet={complete:true,naturalWidth:3344,naturalHeight:1882};
  let selected,subtitle;
  const c={save:noop,restore:noop,beginPath:noop,fillRect:noop,stroke:noop,rect:noop,fill:noop,
    strokeText:noop,fillText(s){if(!subtitle)subtitle=s},createLinearGradient:()=>({addColorStop:noop})};
  const game=root.TNCabGames(root,{projector:{rescue:sheet,helper:(ctx,im,w,h,guest,u)=>{
    assert.equal(im,sheet);
    selected={guest,u};
    return true
  }}});
  game.choose(4);
  for(let frame=0;frame<324;frame++){
    const which=Math.floor(frame/81);
    game.step(frame/30-game.read().age);
    subtitle=null;selected=null;game.paint(c);
    assert.equal(selected.guest,which);
    assert.equal(subtitle,['少女','カネキ','トーカ','ヤモリ'][which]);
    assert.ok(Math.abs(selected.u-(frame%81)/81)<1e-8)
  }
  game.destroy()
});
