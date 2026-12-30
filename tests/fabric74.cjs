'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../web/wardrobe66.js'),'utf8');
const ids='dskajp';
function clothes(hero,coat=0){
  return {hero,coat,hat:0,eyes:0,mask:0,kagune:0,
    colors:{hat:'#ed6324',eyes:'#3dacbc',mask:'#22242f',coat:'#a3315e',kagune:'#a4214b'}}
}
function fixture(t){
  // Synthetic Cel: two dry yarns, a cheek, and rain catching a rim light.
  // The test only needs a few samples per frame, never any real footage.
  const window={},plots=[],rasters=[],stamps=[],shapes=[];
  const draw={
    save(){},restore(){},clearRect(){},rect(){},clip(){},translate(){},rotate(){},scale(){},
    beginPath(){},closePath(){},moveTo(){},lineTo(){},fill(){},stroke(){},ellipse(){},fillRect(){},
    quadraticCurveTo(){},bezierCurveTo(){},
    createLinearGradient(){return {addColorStop(){}}},
    drawImage(...args){stamps.push(args)}
  };
  const document={createElement(){
    const node={};let pass=0;
    const context={
      ...draw,drawImage(...args){plots.push(args)},
      beginPath(){if(pass)shapes.push([])},
      moveTo(x,y){shapes.at(-1).push([x,y])},lineTo(x,y){this.moveTo(x,y)},
      getImageData(x,y,w,h){
        const data=new Uint8ClampedArray(w*h*4);
        const i=4*(w+1);
        if(pass++===0)data.set([25,25,25,255,80,80,80,255,217,136,82,255,252,252,252,255],i);
        else{
          for(let p=3;p<data.length;p+=4)data[p]=255;
          data[i-1]=0;
        }
        return {data}
      },
      putImageData({data}){
        const i=4*(node.width+1);
        rasters.push({node,values:data.slice(i-4,i+16)})
      }
    };
    node.getContext=()=>context;return node
  }};
  vm.runInNewContext(source,{window,document,setTimeout,clearTimeout});
  const wears=Object.fromEntries([...ids].map(id=>[id,clothes(id,1)]));
  const wear=window.TNWardrobe66({
    Movie33:{find:id=>wears[id]},Closet33:{look:(_,id)=>clothes(id)},
    Avatar33:{outfit(){},gear(){},kagune(){}}
  });
  t.after(()=>wear.destroy());
  const sheets=Object.fromEntries([...ids].map(id=>[id,{id}]));
  function tracked(id,frame,{scale=1,sheet=sheets[id],previewLook}={}){
    return wear.tracked(draw,id,200,65,60,.2,{
      frame,film:true,shoulderX:200*scale,shoulderY:130*scale,shoulderAngle:.17,
      shoulderWidth:140*scale,angle:.12,facing:.4,
      cel:{sheet,scale,left:0,top:0},previewLook
    })
  }
  return {plots,rasters,stamps,shapes,wears,tracked}
}
test('All 96 garment silhouettes and 16 cap contours stay in their original exposures',t=>{
  const {plots,rasters,shapes,stamps,wears,tracked}=fixture(t);
  wears.j.hat=1;
  for(const id of ids){
    const contours=new Set();
    for(let frame=0;frame<16;frame++){
      shapes.length=0;
      assert(tracked(id,frame));
      const [sheet,x,y,w,h]=plots.at(-1);
      assert.equal(sheet.id,id);
      const left=frame%4*400,top=(frame>>2)*225;
      assert(w>0&&h>0&&x>=left&&x+w<=left+400&&y>=top&&y+h<=top+225);
      assert(shapes.length>=(id==='j'?2:1));
      for(const shape of shapes){
        assert(shape.length>=3);
        assert(shape.every(([x,y])=>0<=x&&x<=w&&0<=y&&y<=h))
      }
      contours.add(JSON.stringify(shapes));
      assert.deepEqual(stamps.at(-1),[rasters.at(-1).node,x-left,y-top,w,h])
    }
    assert.equal(contours.size,16)
  }
  assert.equal(plots.length,96);
  assert.equal(stamps.length,96,'no duplicate outfit tile or second cap')
});
test('Material retains folds, protects skin and wet highlights, and invalidates only changed looks',t=>{
  const {rasters,stamps,wears,tracked}=fixture(t);
  wears.d.colors.coat='#e12338';
  assert(tracked('d',0));
  const {node,values:p}=rasters[0];
  assert.equal(p[3],0,'outside the silhouette');
  assert(p[4]>p[5]&&p[7]>0&&p[8]>p[4]&&p[11]>0,'red, with fold variation');
  assert.equal(p[15],0,'skin');assert.equal(p[19],0,'rain highlight');
  const [,x,y,w,h]=stamps[0];
  assert(tracked('d',0,{scale:2}));
  assert.deepEqual(stamps.at(-1),[node,2*x,2*y,2*w,2*h]);
  const draft=clothes('d',8);draft.colors.coat='#2332f2';
  assert(tracked('d',0,{previewLook:draft}));
  assert(rasters[1].values[6]>rasters[1].values[4]);
  assert(tracked('d',0));
  assert.equal(stamps.at(-1)[0],node,'the fitting mirror never mutates the saved layer');
  wears.d.colors.coat='#179d26';
  assert(tracked('d',0));
  assert(rasters[2].values[5]>rasters[2].values[4]);
  assert(tracked('d',0,{sheet:{id:'replacement'}}));
  assert.equal(rasters.length,4)
});
test('Lenses and cloth masks use the live eye line, with no second gear tile',t=>{
  const {stamps,wears,tracked}=fixture(t);
  for(const eyes of [1,2,3,4,8])for(const mask of [0,1,2,4]){
    Object.assign(wears.k,{eyes,mask});
    assert(tracked('k',0));
  }
  assert.equal(stamps.length,20);
  assert(stamps.every(stamp=>stamp.length===5))
});

test('all equipped glasses and masks keep separate depth and never flatten together on a film frame',t=>{
  const {wears,stamps,tracked}=fixture(t);
  for(let i=1;i<=12;i++){
    Object.assign(wears.j,{eyes:i,mask:13-i,hat:i});
    stamps.length=0;
    assert(tracked('j',3));
    assert.equal(stamps.length,1,'one fabric surface for the jacket and native cap');
    assert.equal(stamps[0].length,5)
  }
});
