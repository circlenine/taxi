// Keep the six drivers' equipment tied to the wallet, never to the last
// character a user happened to preview. Runs in both cabinet and opening.
window.TNWardrobe66=function wardrobe66(root){
 'use strict';
 const ids='dskajp',items=['hat','eyes','mask','coat','kagune'];
 const known=id=>typeof id==='string'&&id.length===1&&ids.includes(id);
 const memo=new Map(),sent=new Map();
 let guest=null,detach=null,revision=0,warming=null,readWallet=null;
 // The embedded movie may have captured a costume at the beginning of
 // a turn. Consult the committed six-person wardrobe for every new pose.
 function bind(read){readWallet=read;warm()}
 function signature(v){
   if(!known(v?.hero)||!items.every(p=>Number.isInteger(v[p])&&v[p]>=0&&v[p]<=(p==='kagune'?24:12)&&
     typeof v.colors?.[p]==='string'&&/^#[0-9a-f]{6}$/i.test(v.colors[p])))return '';
   return items.map(p=>v[p]+v.colors[p]).join('.')
 }
 function look(id){
   if(!known(id))return null;
   if(guest)return guest.get(id)?.suit||null;
   const saved=readWallet?.()?.wardrobe33?.looks;
   const worn=saved?.[id];
   const next=worn?.hero===id&&signature(worn)?worn:root.Movie33?.find(id),last=memo.get(id);
   if(!next||next.hero!==id){memo.delete(id);return null}
   if(last?.raw===next&&items.every(p=>last.suit[p]===next[p]&&
     last.suit.colors[p]===next.colors?.[p]))return last.suit;
   const tag=signature(next);
   if(!tag)return null;
   // A round transaction clones all wardrobe records. Reuse only the
   // unchanged driver's sprite on that spin, replacing it on actual wear.
   if(tag===last?.tag){last.raw=next;return last.suit}
   const base=root.Closet33.look({},id);
   const suit={...next,colors:{...next.colors},
     fabric:!!next.coat||next.colors.coat.toLowerCase()!==base.colors.coat.toLowerCase(),
     effect:!!next.kagune||next.colors.kagune.toLowerCase()!==base.colors.kagune.toLowerCase()};
   memo.set(id,{raw:next,tag,suit});return suit
 }
 const visible=v=>!!(v&&(v.hat||v.eyes||v.mask||v.fabric||v.effect));
 // Transparent garment tiles, never the original drawings or face photos.
 // Each entry is [left,top,width,height,originX,originY,nominal face width].
 const W=896,H=768,tiles={
   coat:[0,0,560,344,280,-46,160],hat:[560,0,336,344,728,231,160],
   eyes:[560,344,336,424,728,461,220],power:[0,344,560,424,280,514,72]
 };
 function tilesFor(v){
   const node=document.createElement('canvas');node.width=W;node.height=H;
   const c=node.getContext('2d'),A=root.Avatar33;
   function draw(tile,paint){
     const [x,y,w,h,ax,ay,b]=tiles[tile];
     c.save();c.beginPath();c.rect(x+1,y+1,w-2,h-2);c.clip();paint(ax,ay,b);c.restore()
   }
   if(v.fabric)draw('coat',(x,y,b)=>A.outfit(c,v,x,y,b,true));
   if(v.hat)draw('hat',(x,y,b)=>A.gear(c,{...v,eyes:0,mask:0},x,y,b,0));
   if(v.eyes||v.mask)draw('eyes',(x,y,b)=>A.gear(c,{...v,hat:0},x,y,b,0));
   if(v.effect)draw('power',(x,y,b)=>A.kagune(c,v,x,y,b,.86,{power:.78}));
   return node
 }
 function tile(c,im,part,x,y,b){
   const [sx,sy,w,h,ax,ay,scale]=tiles[part],s=b/scale;
   c.drawImage(im,sx,sy,w,h,x+(sx-ax)*s,y+(sy-ay)*s,w*s,h*s)
 }
 function image(v){
   if(guest)return guest.get(v.hero)?.art;
   const entry=memo.get(v.hero);
   return entry.art??=tilesFor(v)
 }
 // Shoulder gate for each exposure, in the source camera's 188 × 105.75
 // units. Left seam, collar centre, right seam, collar height, visible hem.
 // Keep foreground doors, radio, wheel, hands and the other driver visible.
 const cuts={
   d:[[64,79,100,60,75],[59,78,108,56,85],[58,72,91,54,73],[50,73,96,56,78],
      [48,84,108,52,84],[45,79,109,46,95],[54,82,104,40,91],[56,92,132,44,99],
      [60,94,133,42,101],[57,76,96,41,94],[65,90,117,45,95],[62,95,125,46,79],
      [55,94,134,47,104],[50,90,136,50,103],[47,96,140,51,87],[34,99,155,68,106]],
   s:[[0,0,0,0,0],[31,48,63,85,91],[46,76,103,56,85],[45,82,107,51,81],
      [43,82,111,46,91],[55,92,112,43,87],[53,96,119,45,93],[54,96,133,53,104],
      [58,98,140,49,93],[41,87,145,48,95],[39,81,147,47,104],[45,84,148,54,104],
      [33,73,137,64,105],[36,70,104,65,83],[26,65,95,63,76],[39,71,98,63,75]],
   k:[[48,89,141,74,88],[48,89,129,71,88],[47,92,140,67,88],[47,91,148,65,88],
      [49,95,145,65,88],[47,93,150,64,87],[42,90,146,65,85],[44,86,129,59,86],
      [48,88,150,66,86],[48,85,135,70,87],[47,95,148,65,79],[51,76,105,65,80],
      [65,98,144,62,76],[90,109,145,64,80],[53,91,145,66,82],[49,91,145,64,87]],
   a:[[74,103,127,43,87],[60,106,143,49,102],[53,111,148,52,83],[47,104,137,57,83],
      [42,100,145,67,91],[42,97,131,78,101],[45,92,118,84,103],[45,83,108,87,104],
      [54,104,140,63,88],[61,105,145,57,93],[78,113,155,57,100],[77,117,161,53,99],
      [83,126,165,52,99],[91,117,146,53,92],[94,118,146,55,96],[88,113,146,57,96]],
   j:[[56,81,95,40,89],[48,82,106,39,90],[47,84,105,40,76],[57,92,108,43,88],
      [58,83,112,36,90],[45,76,96,39,84],[42,74,94,41,91],[57,80,99,38,71],
      [53,77,100,38,66],[54,73,86,41,71],[61,83,99,43,74],[61,80,102,49,85],
      [46,77,98,46,85],[34,67,99,50,87],[23,56,88,55,92],[24,53,85,60,99]],
   p:[[15,69,110,64,102],[13,68,106,63,83],[14,67,105,63,93],[27,76,124,72,100],
      [20,75,114,65,83],[25,68,95,62,83],[28,68,90,55,97],[28,68,87,55,99],
      [24,62,86,55,100],[21,63,83,53,99],[21,61,82,52,99],[17,59,82,51,101],
      [22,61,85,59,103],[23,69,96,60,94],[28,81,136,65,100],[25,82,134,68,104]],
   d2:[[44,77,134,67,87],[45,78,133,65,84],[55,84,120,60,70],[53,89,117,51,64],
       [39,84,131,67,82],[62,98,144,68,91],[62,105,150,69,94],[40,96,141,60,86],
       [57,78,104,34,82],[51,79,114,37,84],[56,83,114,29,62],[58,95,119,27,57],
       [47,69,96,43,76],[54,77,109,42,69],[56,77,99,32,76],[61,87,111,47,106]],
   s2:[[45,93,140,66,84],[44,94,140,68,83],[49,88,117,66,78],[45,83,104,65,81],
       [45,83,98,64,84],[49,80,92,63,86],[40,72,82,63,87],[46,88,142,66,91],
       [74,91,110,29,66],[82,96,116,33,60],[91,109,125,32,80],[79,96,112,41,94],
       [27,43,60,38,80],[20,36,48,27,57],[63,89,118,39,94],[62,85,112,36,99]],
   k2:[[44,94,148,67,88],[46,96,136,69,91],[39,81,93,67,94],[43,95,141,65,90],
       [41,85,114,63,94],[45,87,104,65,93],[47,92,148,65,95],[52,91,144,66,99],
       [38,63,91,40,102],[24,54,81,38,105],[17,44,68,38,101],[14,45,65,38,103],
       [16,42,66,45,105],[15,45,69,45,105],[16,47,74,47,104],[22,49,78,48,105]],
   k2double:[null,null,null,null,null,null,null,null,null,
       [125,152,175,42,104],[123,147,169,40,102],[126,149,176,42,105],
       [123,146,178,49,104],[119,139,170,51,104],[110,136,155,58,104],null],
   a2:[[50,105,166,65,85],[53,110,162,60,77],[52,102,162,61,74],[60,117,170,58,86],
       [75,123,172,57,87],[65,112,166,62,88],[99,127,165,61,99],[105,135,166,57,97],
       [47,75,99,31,77],[46,68,95,42,91],[66,101,126,42,75],[66,93,118,47,79],
       [68,97,125,37,67],[50,79,109,56,87],[41,70,93,55,95],[36,59,78,63,99]],
   j2:[[49,78,119,55,78],[50,78,122,54,79],[45,78,119,56,81],[47,70,88,54,80],
       [49,67,82,54,80],[55,73,88,53,78],[50,72,89,50,82],[48,74,94,46,82],
       [66,93,126,42,99],[62,91,121,42,78],[69,92,110,43,77],[58,78,96,42,77],
       [51,71,88,42,88],null,null,null],
   p2:[[48,103,157,61,84],[51,106,155,60,87],null,[45,87,133,55,85],
       [45,100,154,61,84],[45,92,142,67,84],[43,90,141,66,84],null,
       [82,96,109,36,62],[56,74,90,41,67],[58,80,108,42,79],[54,74,87,44,93],
       [42,66,85,38,87],[43,71,90,42,99],[43,71,90,47,99],[48,76,91,48,97]]
 };
 let cloth;
 function fitted(c,im,cx,cy,opt){
   const {cellScale:s,localX:x,localY:y,shot,frame}=opt;
   const pose=cuts[shot]?.[frame];
   if(!pose||!Number.isFinite(s)||s<=0||![x,y].every(Number.isFinite))return false;
   const [l,m,r,top,bottom]=pose,b=(r-l)/2.22;
   if(!(b>0))return true;
   if(!cloth){
     cloth=document.createElement('canvas');cloth.width=564;cloth.height=318
   }
   const g=cloth.getContext('2d');
   g.clearRect(0,0,564,318);g.save();g.scale(3,3);
   tile(g,im,'coat',m,top-.52*b,b*1.19);
   g.globalCompositeOperation='destination-in';
   // Feather at both seam edges and at the hem. A hard cut across the
   // sleeve reads as a second shirt sitting on top of the photographed one.
   const fade=g.createLinearGradient(0,top,0,bottom);
   fade.addColorStop(0,'#0000');fade.addColorStop(.28,'#000');
   fade.addColorStop(.56,'#000');fade.addColorStop(1,'#0000');
   g.fillStyle=fade;g.fillRect(0,0,188,106);
   const edge=g.createLinearGradient(l,0,r,0);
   edge.addColorStop(0,'#0000');edge.addColorStop(.25,'#000');
   edge.addColorStop(.75,'#000');edge.addColorStop(1,'#0000');
   g.fillStyle=edge;g.fillRect(0,0,188,106);g.restore();
   c.save();c.translate(cx-s*x,cy-s*y);c.scale(s,s);
   // A rounded shoulder and low collar gate follow the photographed
   // gesture. Use the filmed cloth as the source of light and creases.
   c.beginPath();c.moveTo(l,bottom);
   c.bezierCurveTo(l,top+b*.13,l+b*.13,top+b*.18,m-.31*b,top);
   c.bezierCurveTo(m-.11*b,top+.23*b,m+.17*b,top+.23*b,m+.31*b,top);
   c.bezierCurveTo(r-.16*b,top+.13*b,r,top+.2*b,r,bottom);
   c.closePath();c.clip();
   const opacity=c.globalAlpha;
   c.globalAlpha=opacity*.87;c.globalCompositeOperation='color';
   c.drawImage(cloth,0,0,188,106);
   c.globalAlpha=opacity*.21;c.globalCompositeOperation='source-over';
   c.drawImage(cloth,0,0,188,106);
   c.restore();return true
 }
 // Protect foreground objects crossing the face, especially the raised
 // receiver. Size these cutouts from the exposure, never the canvas CSS.
 function foreground(c,cx,cy,opt){
   const {shot,frame:i,localX:x,localY:y,cellScale:s}=opt;
   if(!(s>0&&Number.isFinite(x)&&Number.isFinite(y)))return;
   let path;
   if(shot==='p'&&i>=6&&i<=12){
     const left=[101,97,94,93,90,88,92][i-6],y0=[52,47,46,47,45,46,49][i-6];
     path=[left,y0+2,left+19,y0-1,left+29,y0+24,left+15,y0+45,left-23,104,left-13,y0+21]
   }else if(shot==='k2'&&[2,5].includes(i)){
     const l=i===2?113:105;path=[l,57,l+11,54,l+32,75,l+25,108,l+6,92]
   }else if(shot==='s2'&&i>=3&&i<=7){
     const l=[111,106,101,90,91][i-3];path=[l,58,l+13,56,l+25,86,l+15,100,l+1,81]
   }else if(shot==='j2'&&i>=3&&i<=7){
     const l=[98,86,101,105,103][i-3];path=[l,53,l+17,50,l+20,71,l-24,101,l-30,85]
   }else if(shot==='p2'&&i===6)path=[81,3,171,-2,176,58,115,43,94,21];
   if(!path)return;
   const px=u=>cx+(u-x)*s,py=v=>cy+(v-y)*s;
   c.beginPath();c.rect(px(-24),py(-24),s*236,s*154);c.moveTo(px(path[0]),py(path[1]));
   for(let j=2;j<path.length;j+=2)c.lineTo(px(path[j]),py(path[j+1]));
   c.closePath();c.clip('evenodd')
 }
 const side={
   d2:[.12,-.13,.89,.94,.36,-.16,-.16,.98,.2,.4,-.4,-.5,-.4,-.3,-.35,-.14],
   s:[0,.32,.74,.65,.63,.49,.33,.24,.22,.24,.22,.46,.25,.3,.45,.46],
   k:[.28,.29,.33,.3,.3,.38,.75,.93,.12,.22,.21,.48,.18,.21,.12,.11],
   k2:[.36,.36,.34,.34,.32,.24,.31,.4,.31,.44,.94,.93,.32,.32,.3,.31],
   k2double:[0,0,0,0,0,0,0,0,0,-.16,-.89,-.91,-.4,-.33,-.3,0],
   j:[.9,.85,.85,.93,.93,.52,.47,.51,.54,.51,.55,.5,.55,.53,.62,.64],
   j2:[.18,.23,.29,.31,.34,.4,.52,.62,.56,.66,.76,.76,.74],
   p:[.44,.45,.4,.47,.45,.36,.35,.32,.29,.27,.27,.26,.25,.33,.45,.46]
 };
 // Eye lines of the new dispatch cels. Older saved editions retain their
 // own anchors. Each row follows neutral, speech, blink, smile, cry, gold.
 const dispatchEyes={
   d:[[272,227,-.05],[272,227,-.05],[267,228,.03],[260,231,-.13],[281,225,-.09],[334,152,-.21]],
   j:[[323,188,.21],[323,188,.21],[328,202,.21],[326,193,.16],[332,198,.22],[340,156,.05]],
   p:[[285,251,-.16],[285,251,-.16],[283,255,-.14],[295,243,-.17],[306,223,-.20],[324,171,-.19]]
 };
 const landmark=(id,i)=>root.TNCut66?.art&&dispatchEyes[id]?.[i]||null;
 // Trim the costume to the moving shoulders, stopping before the prop.
 // Preserve filmed highlights and folds; do not paint an opaque torso
 // over a raised arm, the delivery tin, or the umbrella handle.
 const collars=new WeakMap();
 function filmCoat(c,im,unit,depth){
   const hem=Math.max(1,Math.min(172,Math.round(depth*100/unit)));
   // Keep one feathered tile per active suit. The edges fade into the
   // lit sleeves and the hem vanishes before the hand in the next plane.
   let collar=collars.get(im);
   if(!collar){
     const layer=document.createElement('canvas');
     layer.width=464;layer.height=368;
     collar={layer,hem:0};collars.set(im,collar)
   }
   if(collar.hem!==hem){
     const g=collar.layer.getContext('2d');
     g.clearRect(0,0,464,368);g.save();g.translate(232,22);g.scale(2,2);
     tile(g,im,'coat',0,-69,100);
     g.globalCompositeOperation='destination-in';
     const edge=g.createLinearGradient(-115,0,115,0);
     edge.addColorStop(0,'#0000');edge.addColorStop(.22,'#000');
     edge.addColorStop(.78,'#000');edge.addColorStop(1,'#0000');
     g.fillStyle=edge;g.fillRect(-116,-11,232,184);
     const fade=g.createLinearGradient(0,-10,0,hem);
     fade.addColorStop(0,'#0000');fade.addColorStop(.26,'#000');
     fade.addColorStop(.52,'#000');fade.addColorStop(1,'#0000');
     g.fillStyle=fade;g.fillRect(-116,-11,232,184);
     g.restore();collar.hem=hem
   }
   c.beginPath();
   c.moveTo(-115,hem);
   c.bezierCurveTo(-115,19,-97,10,-34,-9);
   c.bezierCurveTo(-20,12,22,12,34,-9);
   c.bezierCurveTo(97,10,115,19,115,hem);
   c.closePath();c.clip();
   const a=c.globalAlpha;
   c.globalAlpha=a*.86;c.globalCompositeOperation='color';
   c.drawImage(collar.layer,-116,-11,232,184);
   c.globalAlpha=a*.25;c.globalCompositeOperation='source-over';
   c.drawImage(collar.layer,-116,-11,232,184)
 }
 // cx,cy is already the tracked midpoint between the eyes. Avoid applying
 // the player renderer's built-in face offset a second time. Shoulders
 // have their own centre and roll and must never follow a head turn.
 function tracked(c,id,cx,cy,b,t,opt={}){
   const v=look(id);
   if(!visible(v)||opt.occluded||!(b>0)||![cx,cy,b].every(Number.isFinite))return false;
   const im=image(v);
   if(!im)return false;
   const yaw=Math.max(-1,Math.min(1,opt.facing??side[opt.shot]?.[opt.frame]??0)),theta=opt.angle||0;
   const sx=opt.shoulderX??cx-.215*b*yaw,sy=opt.shoulderY??cy+.83*b;
   const unit=opt.shoulderWidth>0?opt.shoulderWidth/2.22:b;
   c.save();
   if(typeof opt.clip==='function')opt.clip(c);
   if(opt.shot)foreground(c,cx,cy,opt);
   if(v.effect&&opt.power!==0){
     // Keep the effect behind the live performer, even in profile.
     c.save();
     if(opt.film&&c.ellipse){
       // A leaning face can be well outside the upright torso silhouette.
       c.beginPath();c.rect(cx-unit*10,cy-unit*10,unit*20,unit*20);
       c.moveTo(cx+b*.63,cy);c.ellipse(cx,cy,b*.63,b*.81,theta,0,Math.PI*2);
       c.closePath();c.clip('evenodd')
     }
     c.translate(sx,cy);c.scale(unit/100,unit/100);
     c.beginPath();c.rect(-450,-320,900,700);c.moveTo(-65,-130);
     c.lineTo(65,-130);c.lineTo(65,51);c.lineTo(139,89);
     c.lineTo(174,377);c.lineTo(-174,377);c.lineTo(-139,89);c.lineTo(-65,51);
     c.closePath();c.clip('evenodd');
     c.globalAlpha*=Math.min(1,Math.max(0,opt.power??(opt.shot?.34:.68)));
     if(!guest&&root.Avatar33?.kagune)root.Avatar33.kagune(c,v,0,0,100,t,{power:.78});
     else tile(c,im,'power',0,0,100);
     c.restore()
   }
   if(v.fabric&&!opt.headOnly&&!fitted(c,im,cx,cy,opt)){
     c.save();
     if(typeof opt.torsoClip==='function')opt.torsoClip(c);
     c.translate(sx,sy);c.rotate(opt.shoulderAngle||0);c.scale(unit/100,unit/100);
     if(opt.film)filmCoat(c,im,unit,opt.clothDepth??unit*1.6);
     else{
       // Cut a collar line under the jaw so the original skin stays in shot.
       c.beginPath();c.moveTo(-182,-70);c.lineTo(-45,-47);
       c.bezierCurveTo(-28,-3,25,-3,45,-47);c.lineTo(182,-70);
       c.lineTo(182,180);c.lineTo(-182,180);c.closePath();c.clip();
       tile(c,im,'coat',0,-83,100)
     }
     c.restore()
   }
   if(opt.bodyOnly){c.restore();return true}
   c.translate(cx,cy);c.rotate(theta);c.scale(b/100,b/100);
   if(opt.shot)c.globalAlpha*=.77;
   if(v.hat)tile(c,im,'hat',-30*yaw,0,100);
   if(v.eyes||v.mask){
     c.scale(1-.13*Math.abs(yaw),1);
     tile(c,im,'eyes',0,0,100)
   }
   c.restore();return true
 }
 // On the small reel, leave space for caps and collars inside the badge.
 // Use the private player's pose-specific registration when available.
 function badge(c,id,x,y,b,shout){
   const v=look(id),art=root.Cast39;
   if(!visible(v)||!art?.available(id))return false;
   const opt={fixed:true,mood:shout?'rage':'calm',turn:.38};
   const w=b*(v.hat?.74:v.fabric?.82:.93),cy=y+(v.hat?7:v.fabric?-7:0);
   if(!guest){
     const A=root.Avatar33;
     if(v.effect)A.kagune(c,v,x,cy,w*.61,.86,{power:.7});
     if(v.fabric){A.outfit(c,v,x,cy,w,true);opt.headOnly=true}
     art.draw(c,id,x,cy,w,0,opt);
     if(v.hat||v.eyes||v.mask)art.gear(c,v,x,cy,w,0,opt)
   }else{
     // Badges have fixed camera poses unlike the film. Align caps to the
     // crown and glasses to each gaze, including the bell's shouting pose.
     const im=image(v);
     let [dx,dy,angle,neck,chin]=({d:[.066,.008,-.04,.52,.78],s:[.147,.009,.10,.32,.67],
       k:[.154,.020,.13,.28,.64],a:[.108,-.012,.13,.31,.68],j:[.261,0,.17,.43,.72],
       p:shout?[.176,-.079,-.13,.26,.74]:[.063,.029,-.08,.26,.75]})[id];
     const mark=landmark(id,shout?4:0);
     if(mark){
       const [cx,cy,width]=({d:[259,218,243],j:[275,184,234],p:[255,220,239]})[id];
       dx=(mark[0]-cx)/width;dy=(mark[1]-cy)/width;angle=mark[2]
     }
     if(v.effect)tile(c,im,'power',x,cy,w*.61);
     if(v.fabric)tile(c,im,'coat',x,cy,w);
     c.save();c.translate(x,cy);c.scale(w,w);
     if(v.fabric){
       // A replacement collar must hide both shoulders of the base shirt.
       c.beginPath();c.moveTo(-1.2,-1.2);c.lineTo(1.2,-1.2);
       c.lineTo(1.2,neck);c.lineTo(.44,neck);
       c.bezierCurveTo(.3,chin+.09,-.22,chin+.15,-.43,neck);
       c.lineTo(-1.2,neck);c.closePath();c.clip()
     }
     art.draw(c,id,0,0,1,0,opt);c.restore();
     if(v.hat)tile(c,im,'hat',x,cy,w);
     if(v.eyes||v.mask){
       c.save();c.translate(x+w*dx,cy+w*dy);c.rotate(angle);
       tile(c,im,'eyes',0,0,w*(id==='k'?.90:.96));c.restore()
     }
   }
   return true
 }
 // Only store garment layers for the current signed-in wallet, scoped by
 // account and validated again against the saved equipment on every read.
 function database(){
   return new Promise((ok,fail)=>{
     const req=indexedDB.open('tn-clothes',1);
     req.onupgradeneeded=()=>req.result.createObjectStore('outfits');
     let blocked=false;
     req.onblocked=()=>{blocked=true;fail()};
     req.onerror=()=>fail(req.error);
     req.onsuccess=()=>{if(blocked)req.result.close();else ok(req.result)}
   })
 }
 async function cache(key,asset){
   const {id,tag,blob,fabric,effect}=asset||{};
   if(typeof key!=='string'||!key||!known(id)||typeof tag!=='string'||tag.length>64)return;
   if(blob!==null&&(!(blob instanceof Blob)||blob.type!=='image/png'||blob.size>2400000))return;
   // Each message arrives in its own factory instance. Order writes by
   // receipt, not the completion time of an asynchronous PNG conversion.
   const pending=wardrobe66.pending??=new Map();
   const token={},slot=JSON.stringify([key,id]);
   pending.set(slot,token);
   // Publish the garment locally first. In private browsing WebKit may
   // refuse the database altogether; the live opening can still dress.
   if(typeof window.dispatchEvent==='function'&&typeof CustomEvent==='function')
     window.dispatchEvent(new CustomEvent('tn-wear-66',{detail:{key,id,tag,blob,fabric:!!fabric,effect:!!effect}}));
   try{
     // WebKit's ephemeral IndexedDB accepts byte arrays but can abort a
     // whole transaction if a value contains a Blob.
     const bytes=blob?await blob.arrayBuffer():null;
     if(pending.get(slot)!==token)return;
     const db=await database();
     try{
       if(pending.get(slot)!==token)return;
       const tx=db.transaction('outfits','readwrite'),store=tx.objectStore('outfits');
       if(bytes)store.put({tag,bytes,fabric:!!fabric,effect:!!effect},[key,id]);
       else store.delete([key,id]);
       tx.oncomplete=()=>window.dispatchEvent(new CustomEvent('tn-wear-66',{detail:key}))
     }finally{db.close()}
   }catch{/* Volatile outfit layers remain available in this tab. */}
   finally{if(pending.get(slot)===token)pending.delete(slot)}
 }
 // Keep six PNG encodes off the player's startup path. On a wear action
 // the changed driver is refreshed synchronously instead.
 function warm(){
   clearTimeout(warming);
   const queue=[...ids];
   function step(){
     while(queue.length){
       const id=queue.shift();
       if(!look(id)&&!sent.has(id))continue;
       sync(id,false);
       break
     }
     if(queue.length)warming=setTimeout(step,120)
   }
   warming=setTimeout(step,400)
 }
 function sync(only,refresh=true){
   if(!root.Avatar33||!root.Movie33)return;
   const device=root.GameDevice44;
   for(const id of only?[only]:ids){
     const v=look(id),tag=signature(v);
     if(!known(id)||sent.get(id)===tag||(!v&&!sent.has(id)&&!only))continue;
     sent.set(id,tag);
     const transmit=blob=>{
       if(sent.get(id)===tag)device?.send?.({kind:'wardrobe66',assets:{id,tag,blob,fabric:!!v?.fabric,effect:!!v?.effect}})
     };
     const failed=()=>{if(sent.get(id)===tag)sent.delete(id)};
     if(!visible(v))transmit(null);
     else try{image(v).toBlob(blob=>{if(blob)transmit(blob);else failed()},'image/png')}catch{failed()}
   }
   if(only&&refresh){
     root.TNReels?.legend?.(document.getElementById('content')||document);
     root.GameDevice44?.redraw?.()
   }
 }
 function decode(blob){
   return new Promise((ok,fail)=>{
     const url=URL.createObjectURL(blob),im=new Image();
     im.onload=()=>{URL.revokeObjectURL(url);if(im.naturalWidth===W&&im.naturalHeight===H)ok(im);else fail()};
     im.onerror=()=>{URL.revokeObjectURL(url);fail()};im.src=url
   })
 }
 function fromSave(key,refresh){
   destroy();guest=new Map();
   if(!key)return api;
   // Keep only the last live layer for each of this member's six actors.
   // A matching committed colour and item signature is always required.
   const live=new Map();
   const keys=[key+'/tn.ng.private.v9',key+'/tn.ng.private.v6'];
   let scheduled=null;
   function changed(e){
     const m=e.detail;
     if(m===key)return reload();
     if(m?.key!==key||!known(m.id)||typeof m.tag!=='string')return;
     if(m.blob!==null&&(!(m.blob instanceof Blob)||m.blob.type!=='image/png'||m.blob.size>2400000))return;
     live.set(m.id,m);reload()
   }
   function storage(e){
     if(e.key!==null&&!keys.includes(e.key))return;
     if(e.key===null||e.newValue===null)live.clear();
     reload()
   }
   async function read(){
     const n=++revision,next=new Map();
     let outfits={};
     for(const name of keys){
       try{
         const saved=JSON.parse(localStorage.getItem(name)||'null');
         if(saved?.wardrobe33?.looks){outfits=saved.wardrobe33.looks;break}
       }catch{}
     }
     const active=[...ids].filter(id=>outfits[id]?.hero===id&&signature(outfits[id]));
     const pending=[];
     for(const id of active){
       const tag=signature(outfits[id]),before=guest?.get(id),item=live.get(id);
       if(item?.tag===tag&&item.blob===null)continue;
       if(before?.tag===tag){next.set(id,before);continue}
       pending.push(id)
     }
     const restore=async(id,saved)=>{
       const gear=outfits[id];
       if(!saved||saved.tag!==signature(gear))return;
       const blob=saved.blob||(saved.bytes instanceof ArrayBuffer&&saved.bytes.byteLength<=2400000&&
         new Blob([saved.bytes],{type:'image/png'}));
       if(!blob)return;
       try{
         const art=await decode(blob);
         next.set(id,{tag:saved.tag,art,suit:{...gear,fabric:!!saved.fabric,effect:!!saved.effect}})
       }catch{}
     };
     const missing=pending.filter(id=>live.get(id)?.tag!==signature(outfits[id]));
     const tasks=pending.filter(id=>!missing.includes(id)).map(id=>restore(id,live.get(id)));
     if(missing.length)tasks.push((async()=>{
       let db;
       try{
         db=await database();
         const tx=db.transaction('outfits','readonly'),store=tx.objectStore('outfits');
         await Promise.all(missing.map(async id=>{
           const saved=await new Promise(ok=>{
             const req=store.get([key,id]);req.onsuccess=()=>ok(req.result);req.onerror=()=>ok(null)
           });
           await restore(id,saved)
         }))
       }catch{}finally{db?.close()}
     })());
     await Promise.all(tasks);
     if(n!==revision||!guest)return;
     const diff=[...ids].some(id=>guest.get(id)!==next.get(id));
     guest=next;if(diff)refresh?.()
   }
   function reload(){
     if(scheduled!==null)clearTimeout(scheduled);
     scheduled=setTimeout(()=>{scheduled=null;read()},30)
   }
   api.reload=reload;
   window.addEventListener('tn-wear-66',changed);
   window.addEventListener('storage',storage);
   detach=()=>{
     window.removeEventListener('tn-wear-66',changed);
     window.removeEventListener('storage',storage);
     clearTimeout(scheduled);live.clear()
   };
   read();return api
 }
 function destroy(){
   revision++;clearTimeout(warming);detach?.();detach=null;guest=null;readWallet=null;cloth=null;memo.clear();sent.clear();api.reload=()=>{}
 }
 function portraits(container){
   if(!container||!root.Avatar33||!root.Closet33)return;
   for(const btn of container.querySelectorAll('button[data-action]')){
     const id=btn.dataset.action.split('-').at(-1),disc=btn.querySelector('i');
     if(!known(id)||!disc||!root.Cast39?.available(id))continue;
     const v=look(id)||root.Closet33.look({},id);
     const canvas=document.createElement('canvas');canvas.width=canvas.height=156;
     const g=canvas.getContext('2d');
     root.Avatar33.draw(g,v,78,v.hat?86:77,v.hat?77:91,.16,{power:v.effect?.28:0,calm:true});
     disc.style.background='#151421';disc.style.overflow='hidden';
     canvas.style.cssText='width:100%;height:100%;max-width:none!important;display:block';
     disc.replaceChildren(canvas)
   }
 }
 function patch(source,name){
   switch(name){
   case 'cast39.js':
     return source.replace('[ex,ey,r]=eyes[id][i];','[ex,ey,r]=root.TNWear.landmark(id,i)||eyes[id][i];');
   case 'game.js':
     return source.replace('Movie33.bind(()=>wallet.get());',"$&\n window.TNWear.bind(()=>wallet.get());")
       .replace('worn(id,play){',`worn(id,play){
   // Returning from the fitting room must not turn a six-driver story
   // into a solo story or overwrite the user's selected lead.
   if(mix32?.team){
     if(play){manual=false;cancelParking();paused=false;body.classList.remove('hands')}
     return
   }
`);
   case 'gold37.js':
     return source.replace(/const look=extra\.look\|\|[^,]+,A=root\.Avatar33;/,
       'const look=root.Movie33?.find(id)||extra.look,A=root.Avatar33;')
       .replace('const gear=gold>.05?{...look,hat:0}:look;', 'const gear=look;')
       .replace('if(look?.kagune&&gold>.05)A.kagune(c,look,x,y,size,t,{power:.69*gold});',
         'if(root.TNWear.look(id)?.effect)A.kagune(c,look,x,y,size,t,{power:.27+.42*gold});');
   case 'mirror36.js':
   case 'curb34.js':
     return source.replace("!['hat','eyes','mask','coat'].some(s=>q.look[s])",
       "!root.TNWear.look('k')&&!['hat','eyes','mask','coat'].some(s=>q.look[s])")
       .replaceAll('q.look','(root.Movie33?.find(q.look?.hero)||q.look)');
   case 'garage33.js':
     return source.replace("saving=false;host.worn(chosen,dest==='play');",
       "saving=false;root.TNWear.sync(chosen);root.TNWear.portraits($('crew33'));host.worn(chosen,dest==='play');")
       .replace("$('color33').oninput=", "root.TNWear.portraits($('crew33'));$&")
       .replace('worn.hat?84:100,.16,{power:0,calm:true}',
         'worn.hat?77:91,.16,{power:root.TNWear.look(h.id)?.effect?.28:0,calm:true}')
       .replace("const currentLook=()=>C.look(state(),initial());","const currentLook=()=>C.look(state(),draft?.hero||initial());")
       .replace("const driverLook=()=>C.look(state(),driver||initial());","const driverLook=()=>C.look(state(),driver||draft?.hero||initial());");
   case 'studio35.js':
     return source.replace('if(index===2)root.Guests34.warm();',"if(index===0)root.TNWear.portraits($('people35'));$&");
   default:return source
   }
 }
 const api={bind,look,badge,tracked,landmark,cache,sync,warm,fromSave,portraits,patch,destroy,reload(){}};
 return api
};
