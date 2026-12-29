/* TAXINOTE — original reel artwork. The caller controls all three strip positions and the outcome. */
// Both local editions use one pay window. The art has a different natural
// aspect in each edition, so fit the full sprite before spacing its neighbours.
window.TNReelLayout=function reelLayout(rw,h,aspect){
 const width=Math.min(rw*.985,h*.82*aspect),height=width/aspect;
 const step=Math.max(h*.63,height+h*.045);
 return {width,height,step,edge:(h-height)/2-h*.022}
};
window.TNReelArt=function reelArt(root){
'use strict';
const TAU=Math.PI*2,ink='#100d1b',gold=['#fff4b0','#ffb627','#8d3b01','#ffe367','#fff9d2','#e38807','#723202'],steel=['#eeeefa','#aebed7','#4e5d7a','#f7feff','#8090ad','#333d58','#c4d6ec'];
let sprites=[],casePlate=null,glass=null,cacheKey='',pendingDrums=null,pendingGuide=null;
const foilImage=typeof Image!=='undefined'&&root.TNReelFoil?new Image():null;
let foilReady=false;
if(foilImage){
 // WebKit can expose the intrinsic size before dispatching load. Switch
 // every preview and drum in the same paint once the pixels are ready.
 foilImage.onload=()=>{foilReady=!!(foilImage.naturalWidth&&foilImage.naturalHeight);refresh()};
 foilImage.src=root.TNReelFoil
}
// A sheet can finish decoding after the player has paused. Repaint only the
// most recent incomplete view, without advancing the clock or settling a spin.
function refresh(){
 if(root.onReelArtReady)return root.onReelArtReady();
 if(pendingDrums)draw(...pendingDrums);
 if(pendingGuide?.isConnected)legend(pendingGuide)
}
function surface(ctx,w,h){
 let c;
 if(typeof document!=='undefined'&&document.createElement){
   c=document.createElement('canvas');
   if(!c||typeof c.getContext!=='function')c=null;
 }
 if(!c&&typeof OffscreenCanvas!=='undefined')c=new OffscreenCanvas(w,h);
 if(!c)c=new ctx.canvas.constructor(w,h);
 c.width=w;c.height=h;return c;
}
// Rasterize retained drawing commands once in CPU-backed export canvases.
// Browser canvases can stay GPU-resident, without a synchronous readback.
function raster(canvas){
 if(typeof canvas.toBuffer==='function'){
   const c=canvas.getContext('2d');
   c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
   const pixels=c.getImageData(0,0,canvas.width,canvas.height);
   c.clearRect(0,0,canvas.width,canvas.height);c.putImageData(pixels,0,0);c.restore();
 }
}
function stops(g,a){a.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(a.length-1),v));return g}
function ramp(c,a,x,y,X,Y){return stops(c.createLinearGradient(x,y,X,Y),a)}
function grad(c,a,y=-42,Y=42){return ramp(c,a,0,y,0,Y)}
function spot(c,a,x,y,r){return stops(c.createRadialGradient(x,y,0,x,y,r),a)}
function shape(c,fill,line,d=1){
 if(line){c.lineWidth=d;c.strokeStyle=line;c.stroke()}
 if(fill){c.fillStyle=fill;c.fill()}
}
function oval(c,x,y,a,b,f,l,d=1,ang=0){c.beginPath();c.ellipse(x,y,a,b,ang,0,TAU);shape(c,f,l,d)}
function poly(c,xy,f,l,d=1,open=false){c.beginPath();c.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);if(!open)c.closePath();shape(c,f,l,d)}
function stroke(c,xy,l,d=1){poly(c,xy,null,l,d,true)}
function rect(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function box(c,x,y,w,h,r,f,l,d=1){
 r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);
 c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();shape(c,f,l,d)
}
function star(c,x,y,s,col='#fff'){
 oval(c,x,y,s,s,spot(c,[col,'#ffffff00'],x,y,s));
 poly(c,[x,y-s*1.35,x+s*.16,y-s*.14,x+s,y,x+s*.16,y+s*.14,x,y+s*1.35,x-s*.16,y+s*.14,x-s,y,x-s*.16,y-s*.14],col)
}
function mirror(c,fn){for(const j of [-1,1]){c.save();c.scale(j,1);fn(j);c.restore()}}
function seven(c,car){
 const edge=grad(c,car?steel:gold),red=grad(c,['#a60000','#ff664e','#fa101d','#810019','#ed0613','#ff5d18']);
 c.transform(1,0,-.12,1,0,1);
 const points=[-70,1,-61,-38,-28,-31,6,-39,51,-33,63,-42,72,-26,34,-1,19,16,12,37,-43,39,-28,16,19,-13,-12,-8,-45,-14,-55,-5];
 c.save();c.translate(0,4);poly(c,points,'#5a1520',ink,10);c.restore();
 poly(c,points,edge,ink,10);poly(c,points,red,edge,6);
 poly(c,[-59,-33,-28,-26,6,-35,52,-29,62,-37,63,-27,50,-25,4,-29,-27,-20], '#ffcfbd');
 poly(c,[-29,31,1,10,28,-14,59,-21,24,1,8,27], '#ff4c4b');
 poly(c,[-32,34,-14,21,2,16,10,33],'#a60003');stroke(c,[-32,34,8,32,14,16,34,-4],'#ff9163',2);
 stroke(c,[-60,-29,-67,-5,-49,-15,-12,-11,27,-16],'#6c0013',1.9);
 star(c,-51,-31,7);star(c,16,20,4)
}
function eye(c){
 const red='#d8032c';
 c.save();c.scale(1.09,1);c.rotate(-.055);
 mirror(c,()=>{
 poly(c,[0,-37,20,-34,53,-18,79,-29,63,-10,83,-13,59,5,46,23,26,30,11,37,-5,35,-8,-25],ink,ink,4);
 poly(c,[0,-30,22,-29,55,-12,68,-17,49,5,32,24,-1,31],grad(c,['#162038','#152030','#460b24','#89153d','#09020c']));
 stroke(c,[10,33,43,23,70,-6],red,2);stroke(c,[15,-36,34,-35,66,-23,77,-33],'#460414',2.2);
 stroke(c,[28,-26,49,-10,53,-10],'#c0c6e1',2);
 for(let i=0;i<5;i++){c.beginPath();c.moveTo(28,6-i*4);c.bezierCurveTo(37,14,45-i,-16,55,-9);shape(c,null,'#ba1547',.9)}
 });
 oval(c,0,0,34,34,spot(c,['#0b030c','#500011','#ff163f','#7b001b','#240519'],0,-8,43),ink,3);
 oval(c,0,0,29,29,null,'#ff264c',3.6);
 for(let i=0;i<90;i++){
 c.rotate(TAU/90);stroke(c,[0,13+(i%3),1,23+5*Math.sin(i*22.3)],['#ffbd6c','#d20950','#990729','#fb2618'][i%4],1.5)
 }
 oval(c,0,0,15,15,'#0a0912','#fa0042',4);oval(c,-7,-12,9,5,'#fff5ed',null,1,-.18);oval(c,3,-10,2,2,'white');
 star(c,20,17,7);c.restore()
}
function flower(c){
 c.save();c.rotate(-.06);
 oval(c,0,0,67,29,grad(c,['#0e091d','#301449','#53102c','#0d0713']),ink,7);
 oval(c,0,0,67,29,null,grad(c,steel),2);
 function bloom(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let i=0;i<10;i++){
   c.rotate(TAU/10);
   c.beginPath();c.moveTo(0,2);c.bezierCurveTo(14,1,17,-30,32,-16);c.bezierCurveTo(23,-35,4,-18,0,-5);
   shape(c,ramp(c,['#5a0011','#fd0f38','#ff9882','#8f000c'],2,1,28,-20),'#650516',2);
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(15,-4,25,-33,38,-21);shape(c,null,'#ef1935',2.4);
   oval(c,38,-21,2.5,1.6,'#ffc02a','#801113',1.3,.42)
  }
  for(let i=0;i<12;i++){c.rotate(TAU/12);stroke(c,[0,0,-5,-6,2,-22],'#ffb659',1.4);oval(c,2,-22,1,2,'#fff6c0')}
  oval(c,0,0,7,7,grad(c,gold,-7,7));star(c,-3,-1,5);c.restore()
 }
 bloom(-49,2,.66);bloom(48,1,.68);bloom(1,1,1.05);c.restore()
}
function mask(c){
 const shell=grad(c,['#879dd3','#e4fbff','#ffffff','#4b6498','#b1d5fb','#faf8ee']);
 mirror(c,()=>{
 poly(c,[-1,-38,20,-37,38,-28,45,-8,76,-25,54,5,46,20,17,29,7,43,-1,45],shell,ink,6);
 poly(c,[12,-33,27,-23,31,-8,38,-8,41,-3,29,21,16,27,7,41,13,15,-1,11],grad(c,['#dbe7fc','#375795','#aed2fd','#2b416b']));
 poly(c,[7,3,14,-5,40,-9,26,7,11,8],'#172134',ink,3);
 poly(c,[10,3,29,-3,19,4],'#15daff');
 poly(c,[36,-1,62,-15,42,8,39,14,20,25,30,12],'#e7f9ff');
 stroke(c,[30,12,39,7,44,1],'#405c8f',2.5);
 poly(c,[6,23,14,18,7,39],ink);
 poly(c,[5,-32,23,-22,6,-3], '#fff');
 stroke(c,[20,-30,25,-20,21,-15,27,-10],'#637dae',1.75)
 });
 poly(c,[0,-38,9,-20,0,-12,-9,-20],grad(c,['#ff6677','#860717'],-30,-15),ink,2);
 poly(c,[0,-13,6,9,0,15,-6,9],'#12284a');poly(c,[-3,-3,0,-7,0,12,-4,8],'#d3edff');
 star(c,-29,-19,7)
}
function bell(c){
 const metal=grad(c,gold);
 oval(c,0,-32,11,10,'#ce8110',ink,6);oval(c,0,-32,9,8,ink,'#ffdb56',5);
 oval(c,0,30,17,12,metal,ink,5);
 function form(){
  c.beginPath();c.moveTo(0,-30);c.bezierCurveTo(43,-30,33,-3,51,11);c.bezierCurveTo(82,34,39,33,0,33);
  c.bezierCurveTo(-39,33,-82,34,-51,11);c.bezierCurveTo(-33,-3,-43,-30,0,-30);c.closePath()
 }
 form();shape(c,ramp(c,['#743000','#ffae03','#ffd126','#fff5ae','#f49800','#d25b03','#9f3d08','#ffd537'], -50,-14,49,12),ink,6);
 c.beginPath();c.moveTo(-43,1);c.quadraticCurveTo(0,-10,43,1);shape(c,null,'#a84300',3);
 c.beginPath();c.moveTo(-44,4);c.quadraticCurveTo(0,-7,44,4);shape(c,null,'#fff99f',2);
 oval(c,0,23,60,10,grad(c,gold,16,32),ink,4);oval(c,0,27,54,6,'#531900');oval(c,0,27,13,6,'#ffce43');
 oval(c,-19,-18,12,4,'#fff8ad',null,0,-.44);star(c,-25,-19,6)
}
function gem(c,car){
 c.save();c.scale(1.14,1);
 const p=car?['#4a1776','#9c24e9','#fd86ff','#5619cc','#ffccf3','#1b1054']:['#02347f','#03a6e6','#40f6ff','#0949ae','#d7feff','#08184e'];
 const frame=[-62,-9,-39,-34,39,-34,62,-9,0,42];
 poly(c,frame,p[1],ink,9);poly(c,frame,p[1],grad(c,steel),4);
 mirror(c,j=>{
 const a=j===1;
 poly(c,[0,-32,37,-32,26,-10],p[a?1:4]);
 poly(c,[26,-10,37,-32,60,-10],p[a?3:2]);
 poly(c,[0,39,60,-9,26,-9],ramp(c,[p[1],p[5],p[2]],39,-6,1,33));
 poly(c,[0,-9,26,-9,0,39],ramp(c,[p[a?0:2],p[3],p[1]],4,-8,14,39));
 stroke(c,[0,37,26,-9,37,-31],p[2],1.4);
 stroke(c,[0,-8,59,-8],p[4],2);
 });poly(c,[-25,-10,0,-32,25,-10],p[4]);star(c,-25,-9,11);star(c,21,18,5);c.restore()
}
// IDs match NG.symbolAt. The character is an identifying mark on a reel,
// not an award, a hint about the current story, or an additional payline.
const marks=Object.freeze([
 ['k','カイト','赤7',    '#54051b','#ed1034','#ff9590'],
 ['d','ダイスケ','紅眼', '#290951','#7c26e2','#d2acff'],
 ['s','シュン','彼岸花', '#6e1443','#fa5298','#ffd3ec'],
 ['j','ジンキチ','仮面', '#023736','#009b82','#81ffdf'],
 ['p','ポンコツ','ベル', '#5f2609','#fb9300','#ffe7a4'],
 ['a','アナル','水晶',  '#052466','#1577ef','#87e5ff']
].map(([id,name,symbol,lo,mid,hi])=>Object.freeze({id,name,symbol,lo,mid,hi})));
// Use a taller aperture for the hair and jaw. Cast39's registration is
// relative to the eyes, so cap, curls and fringe need different headroom.
const badgeW=464,badgeH=256;
const faces=[[-54,1,72],[-53,-2,70],[-54,-2,72],[-54,-7,70],[-53,-3,71],[-54,-5,73]];
const badgeRim=[-114,-44,-98,-61,104,-61,114,-52,114,43,97,61,-103,61,-114,50];
function plate(c,n,portrait,renderFoil){
 const {id,lo,mid,hi}=marks[n];
 const foil=ramp(c,[lo,hi,'#fffef0',mid,hi,lo],-98,45,101,-59);
 c.save();
 poly(c,badgeRim,ink,ink,4);
 poly(c,badgeRim,grad(c,[hi,mid,lo,'#08081c',lo,mid],-62,68));
 c.clip();
 // A dark theatrical field and a diagonally lit chevron separate the face and role.
 rect(c,-115,-61,230,122,ramp(c,[mid,lo,ink,ink+'00'],-115,-16,70,8));
 rect(c,-115,-61,140,122,spot(c,[hi,mid,lo+'00'],-54,-16,78));
 for(let k=0;k<7;k++){
  const y=k*20-60;
  poly(c,[27,0,115,y-3,115,y+3],'#ffffff28');
  stroke(c,[33,0,115,y+7],'#ffffff25',1)
 }
 poly(c,[1,-59,101,-59,91,-48,7,-38],ramp(c,[hi+'08',hi+'8f'],23,-38,99,-57));
 poly(c,[2,57,95,57,115,37,115,28,86,44],ramp(c,[mid,hi+'60'],44,57,108,53));
 // This is the same registered cel used in the LCD close-ups. Draw it
 // once at full resolution, not on every machine tick.
 if(portrait){
  c.save();
  poly(c,[-115,-62,17,-62,-8,62,-115,62]);c.clip();
  c.shadowColor=hi;c.shadowBlur=6;
  c.imageSmoothingQuality='high';
  if(root.TNCut66?.firstUnit?.()||!root.Cast39?.available(id))root.TNCut66.badge(c,id,...faces[n]);
  else if(!root.TNWear?.badge(c,id,...faces[n],n===4))root.Cast39.draw(c,id,...faces[n],0,{fixed:true,mood:n===4?'rage':'calm',turn:.38});
  c.restore();
  poly(c,[14,-61,20,-61,-5,61,-11,61],ramp(c,[hi,mid,lo,hi],14,-61,-11,61));
  stroke(c,[14,-61,-11,61],'#fff9df',1.8);
  stroke(c,[21,-61,-4,61],ink,2)
 }
 const iconScale=[.70,.605,.69,.65,.79,.71][n];
 c.save();
 c.translate(portrait?59:0,0);
 if(renderFoil){
  const sw=foilImage.naturalWidth/3,sh=foilImage.naturalHeight/2;
  c.globalCompositeOperation='screen';
  c.drawImage(foilImage,n%3*sw,Math.floor(n/3)*sh,sw,sh,-51,-51,102,102);
 }else{
  c.scale(iconScale,iconScale*1.05);
  [seven,eye,flower,mask,bell,gem][n](c,false);
 }
 c.restore();c.restore();
 poly(c,badgeRim,null,foil,2.8);
 stroke(c,[-106,-42,-94,-54,-80,-54],hi,2);
 stroke(c,[106,40,92,54,78,54],hi,2);
 star(c,87,-58,6)
}
function icon(ctx,mode,n){
 const cached=sprites[n],cast=root.Cast39,id=marks[n].id;
 // Readiness alone cannot distinguish a decoded earlier cast from the
 // full-body film. Invalidate both the blurred and stopped sprite together.
 const faceKey=root.TNCut66?.faceKey,waiting=faceKey==='waiting';
 const unit=!waiting&&!!root.TNCut66?.firstUnit?.(),native=!waiting&&!!cast?.available(id);
 const portrait=!waiting&&(unit||native||!!root.TNCut66?.available?.()),foil=foilReady,style=root.TNWear?.look(id);
 if(cached&&cached.faceKey===faceKey&&cached.unit===unit&&cached.style===style&&cached.cast===cast&&cached.native===native&&cached.portrait===portrait&&cached.foil===foil)return cached;
 if(!native&&!unit&&!waiting)cast?.warm(id);
 const w=badgeW,h=badgeH,normal=surface(ctx,w,h),c=normal.getContext('2d');
 c.lineJoin='round';c.lineCap='round';c.translate(w/2,h/2);c.scale(2,2);
 plate(c,n,portrait,foil);
 raster(normal);
 const fast=surface(ctx,w,h),g=fast.getContext('2d');
 g.globalCompositeOperation='lighter';
 g.globalAlpha=.49/7;
 for(let j=-3;j<=3;j++)g.drawImage(normal,0,j*6);
 g.globalAlpha=.51;
 g.drawImage(normal,0,0);
 raster(fast);
 return sprites[n]=Object.assign([normal,fast],{unit,cast,native,portrait,foil,style,faceKey})
}
const loading=sprite=>!sprite.portrait||!!(foilImage&&!sprite.foil);
// Strip and paytable share each exact stopped raster. Public assets signal
// readiness on load. Only the local edition needs a bounded retry loop.
const drawn=new WeakMap(),retries=new WeakMap();
function legend(container){
 if(retries.has(container)){
  clearTimeout(retries.get(container));retries.delete(container)
 }
 if(root.onReelArtReady&&container.querySelector)opening(container);
 const cells=Array.from(container.querySelectorAll(stage?'.np-guide canvas[data-reel]':'canvas[data-reel]'));
 let remaining=48;
 function update(){
  let waiting=false;
  for(const node of cells){
   if(!node.isConnected)continue;
   const c=node.getContext('2d'),n=Number(node.dataset.reel);
   if(!c||!marks[n])continue;
   const sprite=icon(c,'night',n);
   if(drawn.get(node)!==sprite[0]){
    // Old editions supplied 464 × 192 preview canvases. Match the new
    // intrinsic size before the browser fits them into the cabinet.
    if(node.width!==badgeW)node.width=badgeW;
    if(node.height!==badgeH)node.height=badgeH;
    c.clearRect(0,0,node.width,node.height);
    c.drawImage(sprite[0],0,0,node.width,node.height);
    drawn.set(node,sprite[0])
   }
   if(loading(sprite))waiting=true
  }
  pendingGuide=waiting&&!root.onReelArtReady?container:null;
  if(pendingGuide&&remaining-- > 0)retries.set(container,setTimeout(update,160));
  else retries.delete(container)
 }
 update()
}
function cabinet(ctx,w,h,car,rw,gutter,gap){
 const key=[car,w,h].join(',');
 if(key===cacheKey&&casePlate)return;
 cacheKey=key;
 casePlate=surface(ctx,w,h);glass=surface(ctx,w,h);
 const c=casePlate.getContext('2d'),g=glass.getContext('2d');
 const light=car?'#55ffff':'#ff405d',metal=grad(c,['#1b2333','#54586a','#191823','#14141c','#090916','#45414d','#0a0a14'],0,h);
 rect(c,0,0,w,h,'#070810');box(c,h*.008,h*.01,w-h*.016,h*.98,h*.05,metal,'#9394a280',h*.008);
 for(let y=0;y<h;y+=3)rect(c,0,y,w,1,'#ffffff09');
 const bx=h*.032,sh=h*.058,gear=grad(c,steel,0,h);
 for(let j=0;j<3;j++){
 const x=gutter+j*(rw+gap);
 box(c,x-h*.015,bx-h*.012,rw+h*.03,h-2*bx+h*.024,h*.03,gear,'#0b0c12',h*.012);
 box(c,x-h*.005,bx-h*.004,rw+h*.01,h-2*bx+h*.008,h*.023,'#080914');
 box(c,x,bx,rw,h-2*bx,h*.02,grad(c,['#272735','#9697a2','#e3dfe8','#f7f5fa','#fffdfa','#e7e4e4','#dad7e0','#97919c','#221d2b'],bx,h-bx));
 box(c,x,bx,rw,h-2*bx,h*.02,ramp(c,['#000017ad','#00001818','#ffffff26','#ffffff00','#ffffff18','#00000d14','#07071f9c'],x,0,x+rw,0));
 box(g,x,bx,rw,h-2*bx,h*.02,grad(g,[[0,'#030112eb'],[.13,'#100c293d'],[.3,'#00001800'],[.72,'#00001800'],[.88,'#100c2926'],[1,'#050314e0']],bx,h-bx));
 box(g,x,bx,rw,h-2*bx,h*.02,grad(g,[[0,'#00000000'],[.31,'#ffffff00'],[.39,'#ffffff25'],[.44,'#ffffff00'],[1,'#ffffff00']],bx,h-bx));
 for(const offset of [0,1]){
 const sx=x+offset*rw;
 rect(g,sx-h*.002,bx+sh,h*.004,h-2*(bx+sh),grad(g,['#ffffff00','#ffffff80','#ffffff00'],bx,h-bx))
 }
 }
 for(const dir of [1,-1]){
 g.save();g.translate(dir>0?0:w,h/2);g.scale(dir,1);
 const r=gutter;
 poly(g,[r*.14,-.066*h,r*1.52,0,r*.14,.066*h],ink,'#c0c2cd',h*.005);
 poly(g,[r*.25,-.045*h,r*1.31,0,r*.25,.045*h],light);
 for(const dy of [-.37,.37]){oval(g,r*.49,h*dy,h*.019,h*.019,grad(g,steel,h*dy-.019*h,h*dy+.019*h),ink,.007*h);stroke(g,[r*.4,h*dy+h*.006,r*.58,h*dy-h*.006],ink,h*.004)}
 g.restore()
 }
 raster(casePlate);raster(glass);
}
// The brake controller is the only clock for the three lamps. Shade the
// shoulders of each stopped drum, never its payline or a spinning neighbor.
function witness(c,h,gutter,gap,rw,m,edge){
 if(!m||m.phase==='blackout'||!['spin','brake'].includes(m.phase))return;
 const n=m.landed,signal=root.Night23?.signal(m.plan)||0;
 const pair=n===2&&root.Night23?.reach(m),age=m.landAge;
 const tint=pair||signal===2?'#ff2c49':signal?'#55ccff':'#ffd796';
 const runIn=signal&&m.spinTime<.65&&!m.low?1-m.spinTime/.65:0;
 if(!n&&!runIn)return;
 c.save();
 for(let j=0;j<3;j++){
  const x=gutter+j*(rw+gap);
  const index=m.stopped.indexOf(j);
  const stop=index>=0&&index<n,latest=stop&&index===n-1;
  const pulse=!m.low&&latest&&age<.28?Math.sin(age*Math.PI/.28):0;
  const hold=pair&&stop?(m.low?.66:.71+.23*Math.sin(age*7)):0;
  const charge=stop&&signal?.47:0;
  const glow=Math.max(pulse,hold,charge,runIn,pair&&!stop?.46:0);
  if(glow<=0)continue;
  c.save();c.beginPath();c.rect(x,h*.032,rw,h*.936);c.clip();
  const dim=stop&&(pair||signal);
  if(dim){
   c.globalAlpha=.47*Math.min(1,latest?age/.09:1);
   rect(c,x,0,rw,edge,'#0d071c');rect(c,x,h-edge,rw,edge,'#0d071c')
  }
  c.globalAlpha=glow;
  c.shadowBlur=.041*h;c.shadowColor=tint;
  const y1=edge-pulse*.018*h,y2=h-y1;
  for(const y of [y1,y2]){
   const R=rw*(.1+.39*glow);
   rect(c,x+rw/2-R,y-.009*h,2*R,.018*h,tint);
   rect(c,x+rw/2-R,y-.003*h,2*R,.006*h,'#fff9dc')
  }
  if(pair&&!stop){
   const k=m.low?.5:Math.abs((age*1.4)%2-1);
   star(c,x+k*rw,y1,h*.042,'#ffddac');star(c,x+(1-k)*rw,y2,h*.042)
  }
  c.restore()
 }
 c.restore()
}
function draw(ctx,w,h,t,mode,offsets,spinning,win,m,demo=false){
 if(!demo)pendingDrums=null;
 if(w<4||h<4)return;
 if(m?.phase==='blackout'){
  ctx.save();rect(ctx,0,0,w,h,'#03020a');ctx.restore();return
 }
 const car=false,gap=h*.044,gutter=h*.078,rw=(w-gutter*2-gap*2)/3;
 if(rw<2)return;
 cabinet(ctx,w,h,car,rw,gutter,gap);
 ctx.save();ctx.drawImage(casePlate,0,0,w,h);ctx.imageSmoothingEnabled=true;
 const {width,height,step,edge}=window.TNReelLayout(rw,h,badgeW/badgeH);
 for(let j=0;j<3;j++){
 const p=Number.isFinite(offsets[j])?offsets[j]:0,x=gutter+j*(rw+gap),run=spinning&&spinning[j]?1:0;
 ctx.save();ctx.beginPath();ctx.rect(x,h*.032,rw,h*.936);ctx.clip();
 // TN40 passes the last stop through before the verdict. Rush editions
 // instead remove it from their visible list. Cover the same drum in both.
 if(m?.count===3&&!m.result&&(m.stopped[2]===j||!m.stopped.includes(j))){
   const sweep=ctx.createLinearGradient(0,0,0,h);
   ['#090a19','#41415b','#a46877','#faf6ed','#9ba0b6','#41405c','#090a19'].forEach((v,k)=>sweep.addColorStop(k/6,v));
   ctx.fillStyle=sweep;ctx.fillRect(x,0,rw,h);ctx.fillStyle='#fff6';
   for(let a=0;a<7;a++)ctx.fillRect(x+rw*(.14+a*.116),h*((t*3+a*.313)%1)-h*.25,rw*.033,h*.5);
   ctx.restore();continue
 }
 for(let k=Math.floor(p)-1;k<=Math.ceil(p)+1;k++){
 const rel=k-p;
 const center=h*.50+rel*step,scale=1-.036*rel*rel;
 const wd=width*scale,ht=height*scale;
 if(Math.abs(center-h*.5)>(h*.936+ht)*.5)continue;
 const sprite=icon(ctx,mode,demo?(k%6+6)%6:stage?stage.order[(k%6+6)%6]:root.NG.symbolAt(j,k));
 if(!demo&&!pendingDrums&&loading(sprite)){
   pendingDrums=[ctx,w,h,t,mode,offsets.slice(),spinning?.slice(),win,m&&{...m,stopped:m.stopped?.slice()}]
 }
 ctx.drawImage(sprite[run],x+(rw-wd)/2,center-ht*.50,wd,ht)
 }
 ctx.restore()
 }
 ctx.drawImage(glass,0,0,w,h);
 witness(ctx,h,gutter,gap,rw,m,edge);
 if(win>0){
 ctx.globalAlpha=Math.min(1,win)*(.79+.19*Math.cos(t*6));
 const laser=win===2?'#65dafb':win===3?'#ff536d':'#ffd94a',y=edge;
 ctx.shadowColor=laser;ctx.shadowBlur=.035*h;
 box(ctx,gutter*.44,y,w-gutter*.88,h-2*y,.034*h,null,laser,.014*h);
 ctx.shadowBlur=0;box(ctx,gutter*.44,y,w-gutter*.88,h-2*y,.034*h,null,'#fffee8',.005*h);
 const d=t*.56%1;star(ctx,w*(.05+.90*d),y,.055*h);star(ctx,w*(.95-.90*d),h-y,.055*h)
 }
 ctx.restore()
}
// The short film and the installed cabinet share the same lens, metal,
// glass, centre line and sprite dimensions. Read the prologue's existing
// stops and symbol order; never roll a second outcome or run another clock.
let stage=null;
function opening(host,time){
 if(!stage){
   const reels=host.querySelector('.np-reels');
   if(!reels?.children||reels.children.length!==3||!host.classList.contains('np-unified'))return;
   const cols=Array.from(reels.children);
   const order=Array.from(cols[0].querySelectorAll('canvas[data-reel]'),n=>+n.dataset.reel).slice(0,6);
   if(order.length!==6||order.some(n=>!marks[n]))return;
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   if(!ctx)return;
   canvas.setAttribute('aria-hidden','true');
   const fit=()=>{
     const {width,height}=reels.getBoundingClientRect();
     if(!width||!height)return;
     const w=Math.round(width*2.5),h=Math.round(height*2.5);
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     opening(host)
   };
   const size=typeof ResizeObserver!=='undefined'?new ResizeObserver(fit):null;
   const change=new MutationObserver(()=>opening(host));
   stage={cols,canvas,ctx,order,size,change,t:0};
   reels.classList.add('np-drums');reels.append(canvas);
   size?.observe(reels);
   change.observe(reels,{subtree:true,attributes:true,attributeFilter:['data-stop','class']});
   change.observe(host,{attributes:true,attributeFilter:['class']});
   fit();return
 }
 const {cols,canvas,ctx}=stage;
 const still=host.classList.contains('frozen');
 const demo=host.classList.contains('np-preview')||host.classList.contains('np-lineup')||host.classList.contains('np-lead-in');
 const won=host.classList.contains('won');
 const spinning=cols.map(cell=>demo||cell.classList.contains('rolling'));
 if(time!=null){
   if(still||(!won&&!spinning.some(Boolean)))return;
   stage.t=time
 }
 if(demo)return exhibition(ctx,canvas.width,canvas.height,stage.t);
 const offsets=cols.map((cell,j)=>{
   if(!spinning[j])return +cell.dataset.stop;
   const speed=14+j*1.7,free=j-stage.t*speed,brake=cell.tnBrake;
   if(!brake)return free;
   // Coast to the gap before the matched pair, with the same initial
   // velocity as free play. Only settle() can expose the actual stop.
   if(brake.start==null){
     brake.start=free;
     const gap=free-(Number(cols[0].dataset.stop)+.55);
     brake.distance=gap-6*Math.floor((gap-3)/6)
   }
   const ease=1-Math.pow(1-brake.progress,speed*.64/brake.distance);
   return brake.start-brake.distance*ease
 });
 draw(ctx,canvas.width,canvas.height,stage.t,'night',offsets,spinning,won?1:0)
}
function closeOpening(){
 stage?.size?.disconnect();stage?.change.disconnect();stage=null
}
// A purely visual spin while the actual machine has no wager or is
// suspended in a preview. Keep the real three positions untouched.
function exhibition(c,w,h,t){
 const positions=[0,1,2].map(j=>j*2.17-t*(7.7+1.07*j));
 draw(c,w,h,t,'night',positions,[true,true,true],0,null,true)
}
root.TNReels={exhibition,draw,legend,marks,icon,refresh,opening,closeOpening};
};

// TN40 and TN45 only supplied symbol names. Use their own payout rules.
window.TNCastGuide=function castGuide(source){
  // Send the blackout through draw() too. This cancels any pending repaint
  // if an older local edition receives a late decode during the reveal.
  source=source.replace(/if\(m\.phase==='blackout'\)\{reels\.fillStyle=[^\n]+\n else (?=TNReels\.draw\()/,'');
  if(!source.includes("const names=[['赤7','紅眼','彼岸花','仮面','ベル','水晶']];"))return source;
  const legend="function reelGuide(){\n // Use wallet rules for the awarded points. The two decorative symbols\n // are included for recognition, not advertised as winning combinations.\n return '<p>中央の横一列に同じ図柄が3つ揃うと、赤7と紅眼は大当たり、ベルは20 pt、水晶はリプレイです。</p>'+\n [0,1,4,5,2,3].map(n=>{\n   const {name,symbol,hi}=TNReels.marks[n],ids=[n,n,n],base=NG.reward(ids),strong=NG.reward(ids,true);\n   const value=strong>base?pt(base)+'<br>強 '+pt(strong):base?pt(base):n===5?'リプレイ':'配当なし';\n   return '<div class=\"entry\" style=\"gap:5px;padding:6px 0;line-height:1.35\">'+\n     '<canvas width=\"464\" height=\"192\" aria-hidden=\"true\" data-reel=\"'+n+'\" style=\"display:block;width:32%;max-width:116px;height:auto;flex:none\"></canvas>'+\n     '<span style=\"flex:1;font-size:clamp(12px,3.6vw,15px);color:'+hi+'\"><b>'+name+'</b><br>'+symbol+'</span>'+\n     '<b style=\"font-size:clamp(11px,3.4vw,14px);font-variant-numeric:tabular-nums;text-align:right;color:'+(base?'#ffdf90':'#e1dee7')+'\">'+value+'</b></div>'\n }).join('')\n}\n";
  return source
    .replace("const names=[['赤7','紅眼','彼岸花','仮面','ベル','水晶']];","const reelName=id=>TNReels.marks[id].name+'の'+TNReels.marks[id].symbol;")
    .replace("value.line.map(id=>names[0][id])","value.line.map(reelName)")
    .replace("dialog('演出一覧',shortcut38()","dialog('演出一覧',button('reelGuide','キャラ図柄・配当表','soft')+shortcut38()")
    .replace(" if(a==='devil38')return demo38();"," if(a==='reelGuide')return paytable(()=>showList(old));\n$&")
    .replace("function paytable(){",()=>legend+"function paytable(back){")
    .replace("dialog('中央の横一列で判定',line(","dialog('中央の横一列で判定',reelGuide()+line(")
    .replace("+line('赤7揃い','500 / 2,000 pt')+line('紅眼揃い','200 / 300 pt')+line('ベル揃い','20 pt')+line('水晶揃い','リプレイ・0 pt')+line('その他','0 pt')","")
    .replace("'ポイントの使い道を見る','primary'),shop)","'ポイントの使い道を見る','primary'),shop,typeof back==='function'?back:null);\n TNReels.legend($('content'))")
    .replace("dialog('遊び方と設定',feelFields26()","dialog('遊び方と設定',button('pays','キャラ図柄・配当表','soft')+feelFields26()")
    .replace("+button('pays','配当表を見る','soft')","")
    .replace("a==='pays'?paytable():commit","a==='pays'?paytable(help):commit");
};
