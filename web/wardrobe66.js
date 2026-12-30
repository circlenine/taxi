// Keep the six drivers' equipment tied to the wallet, never to the last
// character a user happened to preview. Runs in both cabinet and opening.
window.TNWardrobe66=function wardrobe66(root){
 'use strict';
 const ids='dskajp',items=['hat','eyes','mask','coat','kagune'];
 const known=id=>typeof id==='string'&&id.length===1&&ids.includes(id);
 const memo=new Map(),sent=new Map();
 let guest=null,detach=null,revision=0,warming=null,readWallet=null,fitting=null;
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
   if(guest)return guest.get(id)?.suit||earned.get(id)||null;
   const saved=readWallet?.()?.wardrobe33?.looks;
   const worn=saved?.[id];
   const next=worn?.hero===id&&signature(worn)?worn:saved?null:root.Movie33?.find(id),last=memo.get(id);
   if(!next||next.hero!==id){memo.delete(id);return null}
   if(last?.raw===next&&items.every(p=>last.suit[p]===next[p]&&
     last.suit.colors[p]===next.colors?.[p]))return last.suit;
   const tag=signature(next);
   if(!tag)return null;
   // A round transaction clones all wardrobe records. Reuse only the
   // unchanged driver's sprite on that spin, replacing it on actual wear.
   if(tag===last?.tag){last.raw=next;return last.suit}
   const suit=costume(next);
   memo.set(id,{raw:next,tag,suit});return suit
 }
 function costume(next){
   return {...next,colors:{...next.colors},
     fabric:!!next.coat,
     effect:!!next.kagune};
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
 // Tailor each outer seam to its frame in original camera coordinates.
 // Curves are intentionally broken at the front of hands, props, and skin.
 const seams={
   d:[
     '93 225 108 192 119 179 170 155 184 146 186 164 199 176 218 177 245 165 260 136 321 161 352 177 381 225',
     '152 225 163 180 180 154 202 135 215 162 237 158 258 125 263 99 281 107 316 128 347 162 384 225',
     '184 225 180 181 186 141 209 161 228 163 246 134 253 84 278 92 333 116 385 162 391 173 366 187 331 225',
     '121 56 140 44 173 47 196 141 221 155 250 147 273 98 326 139 353 192 355 225 169 225 149 123 124 115',
     '174 52 187 41 201 39 211 68 227 71 236 47 262 58 282 85 264 98 254 89 254 116 188 108 187 74 177 66',
     '159 53 175 42 202 33 213 62 226 67 236 37 256 45 281 66 267 81 255 79 260 118 181 107 187 101 175 71 164 69',
     '157 73 177 42 196 34 210 61 231 65 242 32 260 40 296 77 278 88 268 97 282 120 222 126 172 119 188 97 174 84',
     '151 96 160 70 178 46 195 40 200 74 226 91 237 42 259 55 290 97 267 111 257 124 185 127 183 101 158 94',
     '150 91 164 62 185 46 195 82 212 96 225 91 235 43 257 54 292 89 268 106 264 113 277 129 227 141 172 130 185 110 169 95',
     '156 73 167 55 182 49 200 70 215 73 226 30 250 36 279 62 271 83 266 63 251 67 238 76 242 120 212 121 193 100 175 99 162 111',
     '150 85 167 55 183 46 199 62 218 63 229 28 255 32 284 58 278 62 259 68 250 79 251 87 237 116 191 124 176 93 161 89 152 95',
     '139 78 163 61 189 56 211 63 230 51 262 49 291 65 280 93 262 93 281 134 181 134 163 100 152 112',
     '130 94 154 73 183 63 210 72 227 60 255 57 291 80 281 112 267 111 282 153 186 150 174 121 156 128',
     '120 117 148 85 191 65 208 79 222 77 236 56 276 62 322 113 297 136 286 136 286 179 167 194 182 165 162 137 145 152',
     '113 169 144 127 162 107 194 95 201 113 220 113 242 91 243 72 281 85 316 105 357 167 324 180 306 198 299 225 157 225 160 193 149 207',
     '109 225 138 179 189 155 198 149 201 168 227 173 256 155 272 117 335 143 374 169 400 225'
   ],
   s:[
     '47 225 57 205 121 166 177 140 192 182 214 197 236 193 255 155 309 178 351 203 362 225',
     '40 225 70 179 132 143 188 120 194 151 215 179 230 188 250 176 263 144 284 149 307 171 306 225',
     '74 103 87 89 130 76 157 74 205 93 200 131 211 161 228 167 250 153 278 149 289 132 334 155 373 225 111 225 125 163 92 141',
     '105 55 151 52 190 50 219 65 211 106 225 137 238 147 261 138 294 148 310 113 332 130 364 202 310 198 281 158 240 161 263 206 277 225 112 225 132 182 140 138 104 103',
     '166 34 198 29 219 32 229 58 238 59 257 48 270 59 273 93 254 92 250 76 237 74 232 89 241 93 230 116 208 115 181 105 171 102 182 66 172 58',
     '149 37 176 30 201 33 210 58 222 60 232 56 243 65 243 84 230 88 217 108 183 99 155 100 172 62 152 56',
     '105 39 133 33 164 37 168 55 183 66 195 57 205 55 220 69 213 83 194 79 186 109 153 108 123 125 127 92 130 66 109 60',
     '89 66 116 59 147 62 165 82 185 80 193 84 198 114 203 125 179 136 161 183 144 160 119 124 114 95 99 95',
     '68 68 100 49 126 53 143 76 155 82 164 82 171 93 172 116 143 122 120 172 104 147 91 132 82 98',
     '0 63 32 40 72 33 79 58 94 75 113 68 122 78 118 99 81 111 54 148 38 95 16 92',
     '9 55 22 33 56 21 81 24 84 73 92 90 111 87 128 78 149 62 157 50 199 79 176 88 165 115 144 111 127 127 104 128 69 121 36 103 32 82 19 76',
     '33 47 64 26 105 25 110 75 125 98 151 91 171 105 196 79 207 40 230 46 255 91 231 99 211 128 212 137 167 146 143 142 75 114 64 94 38 102 27 93',
     '66 81 102 36 146 29 150 61 161 78 182 83 207 70 216 44 243 63 261 86 243 113 222 111 198 124 165 117 135 152 107 143 110 136 140 121 140 103 110 105 91 108',
     '99 127 118 76 121 109 139 120 144 80 153 53 177 45 186 83 203 96 222 83 233 42 259 52 288 111 250 129 244 137 207 163 196 186 132 199 148 177 140 138|106 103 119 80 124 86',
     '60 176 67 157 82 138 78 180 65 211|89 198 97 166 122 140 123 113 147 102 162 126 178 139 193 134 206 118 254 136 290 216 275 225 105 225 111 211',
     '0 225 19 191 43 177 97 155 137 139 146 168 164 182 183 178 206 158 234 184 236 225'
   ],
   k:[
     '33 225 82 198 119 184 139 148 153 164 180 225|203 225 231 183 275 225',
     '0 225 32 183 64 162 72 135 92 116 124 106 185 94 207 157 181 225|205 225 238 168 275 221',
     '42 225 61 203 111 174 128 153 124 134 104 130 75 148 58 139 57 115 71 87 118 69 165 56 225 67 203 136 163 225|208 225 241 172 300 104 345 129 351 169 337 225',
     '31 225 77 180 61 165 110 162 137 131 171 72 131 94 89 128 71 108 95 64 110 48 138 40 205 38 237 56 267 129 262 141 269 145 262 162 250 198 248 225',
     '64 113 112 79 116 57 160 40 189 34 190 61 166 102 144 112 127 105 112 119 69 132|181 115 215 68 228 82 230 105 218 111 212 91 195 139',
     '73 104 81 83 141 80 137 65 160 47 189 28 206 30 206 63 191 90 179 96 162 121 111 123 88 117|193 115 216 68 215 90',
     '109 27 151 20 206 17 229 25 208 66 196 105 172 79 131 98 122 90 145 61 169 55 159 45 108 43|225 100 255 51 278 43 303 127 295 135 259 88 234 114',
     '120 13 164 2 228 0 208 48 188 61 158 37 173 32 188 24 124 27|208 67 243 28 270 39 282 128 267 138 259 108 252 121',
     '98 34 123 18 189 3 204 16 169 57 143 60 108 87 128 49 162 34 134 32 100 43|192 78 233 35 255 44 285 99 274 105 246 76 200 89',
     '17 68 36 50 81 25 108 29 80 97 53 84 59 63 40 58 27 76|51 129 82 99 107 81 153 43 167 34 203 43 203 56 168 53 181 72 150 73 105 114 68 139',
     '0 108 13 97 19 62 30 49 55 43 37 110 47 115 19 121 10 111 6 118|42 126 77 84 111 45 139 30 163 32 174 44 163 53 155 49 133 57 152 82 155 94 100 123 56 135',
     '2 103 21 73 30 56 52 49 41 104 53 121 15 122 0 118|29 151 82 84 90 44 120 38 166 42 177 51 172 64 126 58 151 93 100 134 49 155',
     '68 97 110 69 121 51 176 8 206 6 221 16 208 42 199 89 187 110 175 134 186 181 156 188 143 134 127 108 94 106 71 121|200 121 234 78 256 117',
     '59 98 95 66 121 46 162 18 195 20 191 59 167 100 145 90 113 116 111 124 88 119 80 126|198 111 242 51 263 74 259 150 278 170 259 166 258 200 235 199 223 126 210 147',
     '85 225 88 179 116 109 156 75 172 61 197 68 232 82 244 139 272 225',
     '41 225 74 178 98 159 125 117 159 133 209 154 241 189 245 225'
   ],
   a:[
     '146 225 153 199 191 148 198 186 179 225|211 225 239 166 266 113 288 129 345 153 377 180 394 225',
     '139 225 157 184 192 150 193 188 181 225|208 225 238 164 264 111 290 133 339 155 373 196 378 225',
     '126 148 140 146 155 170 163 225 133 225|168 149 185 94 206 104 258 114 308 150 356 197 337 205 320 225 197 225|185 80 203 68 231 74 258 112 194 96',
     '83 212 83 190 104 138 132 139 142 147 151 165 136 158 116 186 93 198 89 225|122 225 140 194 151 185 179 213 177 225|167 82 193 67 260 62 290 76 315 102 294 128 256 118 275 150 339 188 340 216 301 195 214 178 175 154',
     '216 87 219 61 230 61 241 88 255 113 236 132 232 102 235 90 227 84|241 35 272 30 295 41 317 57 307 68 295 64 310 84 312 102 265 76',
     '182 90 188 68 195 49 210 53 222 104 209 116 201 94 212 72 202 67 189 79|219 35 238 27 268 28 276 37 272 50 256 49 284 74 293 89 261 74 229 58',
     '191 80 209 45 231 34 256 43 295 66 324 63 317 89 289 97 260 89 228 82 209 92',
     '181 105 197 71 212 77 220 99 203 122|224 54 238 44 273 51 301 66 336 80 321 108 292 100 269 94 259 112 239 101',
     '172 114 185 83 211 96 220 120 228 130 212 129 204 116 185 141|218 66 240 61 281 79 305 109 311 129 292 135 276 104 247 106 237 110',
     '134 132 150 111 172 100 186 127 207 148 195 155 174 134 145 138|210 98 238 91 265 93 270 114 286 114 282 128 248 126 229 139',
     '122 101 140 99 147 89 175 81 195 139 177 134 161 114 127 113|209 77 234 71 265 76 273 93 288 94 284 104 252 111 264 126 233 129',
     '119 66 141 66 152 55 174 50 191 114 176 116 165 87 138 83 119 74|208 49 236 46 265 52 270 58 288 61 286 72 250 86 272 116 229 98',
     '138 65 154 51 180 70 193 83 180 127 179 156 164 167 168 101 149 82|216 69 235 70 267 48 280 58 257 92 257 116 282 147 249 156 242 126',
     '138 55 154 39 177 66 196 78 177 139 174 173 154 177 165 103 145 75|216 76 239 68 265 46 277 55 251 103 268 166 252 172 232 116',
     '109 96 126 76 141 77 179 119 199 132 204 159 180 225 134 225 142 181|235 126 254 116 278 80 304 92 285 149 281 173 302 225 267 225',
     '44 134 75 101 102 94 143 137 193 176 194 209 182 225 77 225|253 163 269 151 278 161 308 129 328 89 354 89 385 108 362 205 363 225 289 225'
   ],
   j:[
     '28 225 47 195 68 171 145 147 172 171 208 182 224 180 233 154 290 173 314 194 325 225',
     '54 131 78 107 141 102 167 109 175 149 192 167 220 162 241 125 292 160 315 184 320 225 116 225 104 191 67 178',
     '81 97 122 64 173 76 194 76 198 117 221 125 253 105 296 114 316 142 318 198 308 225 258 225 250 200 216 184 197 197 155 219 144 159 120 140 96 124',
     '75 93 91 64 130 56 193 55 219 69 231 119 242 128 288 92 325 96 354 135 348 225 238 225 288 194 281 170 253 152 220 166 184 177 152 121 116 94 109 58',
     '155 55 161 45 199 39 210 60 232 53 249 68 252 90 274 117 218 116 212 102 198 86 190 86 177 70 166 66',
     '108 43 129 33 159 32 164 58 180 61 198 52 210 83 234 96 233 115 173 114 158 87 146 80 126 59 114 60',
     '118 49 136 38 158 32 168 54 187 39 205 47 223 60 242 77 228 102 187 92 161 105 146 66 126 60',
     '148 19 164 19 187 32 196 49 213 39 229 42 253 36 248 54 219 66 204 103 179 94 155 62',
     '111 34 140 27 165 22 178 46 199 41 228 42 224 61 177 57 148 44 123 44|133 76 151 66 173 70 216 69 193 108 124 89',
     '92 32 119 33 143 29 146 52 167 48 202 59 196 75 145 71 121 54 106 47|104 101 119 68 143 78 190 81 172 109 128 113',
     '86 33 103 24 127 27 143 45 163 35 188 52 178 57 134 53 112 44|96 55 127 65 190 67 182 85 160 85 128 109 82 105',
     '100 17 127 12 158 17 174 31 203 45 190 69 180 72 181 101 137 109 105 116 100 89 119 65 138 47',
     '177 17 195 15 221 25 228 53 258 60 244 87 205 115 176 89 170 121 142 128 162 88 181 56',
     '137 38 164 43 199 39 216 83 240 64 283 87 311 119 285 138 265 133 285 171 174 164 178 127 159 85 147 80',
     '107 105 136 88 191 85 198 113 226 110 242 94 295 118 312 137 339 200 314 202 292 225 143 225 132 174 109 149',
     '0 202 45 169 131 156 138 185 159 204 190 201 226 178 232 163 323 190 366 225 0 225'
   ],
   p:[
     '48 225 78 191 133 164 152 225|189 182 223 188 249 177 267 225 207 225|283 168 334 194 351 225 317 225',
     '62 225 84 190 140 162 135 225|171 170 205 192 237 162 225 225 177 225|287 151 345 167 375 192 389 225 275 225',
     '84 225 98 166 125 106 143 97 126 160 132 197 161 137 189 157 216 144 192 225|250 135 267 95 318 114 382 180 392 225 371 225 345 195 327 185 306 190 276 225 246 225',
     '73 96 93 89 151 67 129 123 136 177 165 178 174 140 189 152 211 143 201 181 194 212 222 225 133 225 122 165 101 135 88 136|272 103 332 141 391 225 354 186 289 146 276 160 250 155|226 197 252 182 272 205 292 225 207 225',
     '89 72 105 54 145 39 127 81 141 89 158 69 170 74 177 101 191 85 204 51 228 71 241 110 213 114 209 89 194 125 114 99 124 80 108 87',
     '91 54 123 34 176 29 148 71 170 72 181 46 191 62 208 58 191 89 220 71 226 55 247 93 238 92 221 88 211 96 208 113 179 122 120 96 133 71 105 67',
     '109 42 145 19 181 21 156 57 169 57 184 45 203 54 186 74 210 68 228 45 250 65 264 97 243 100 231 83 215 104 141 88 149 58 121 58',
     '120 69 145 23 147 13 180 8 190 48 226 33 263 60 253 77 235 70 217 81 188 78 169 67 172 56 199 67 222 66 237 81 202 91 168 80 138 89',
     '116 91 135 65 161 55 182 27 201 37 210 51 249 47 257 34 286 61 271 69 231 62 218 72 217 91 181 109|157 29 174 23 193 27 201 38 169 41',
     '92 89 120 62 148 67 164 37 195 31 220 73 211 96 213 104 167 113|248 38 289 64 277 72 257 68',
     '104 82 131 65 151 76 156 54 171 37 191 45 212 98 195 109 191 132 145 130 118 107|245 94 260 57 278 66 266 84|248 123 266 134 284 144 278 120',
     '114 100 124 77 148 83 157 51 182 39 198 62 211 116 235 94 250 59 282 75 254 83 235 104 219 123 194 121 187 139 139 125',
     '98 145 129 113 140 65 167 49 191 59 212 117 234 90 253 51 287 102 259 107 229 127 222 145 195 150 193 168 132 145|259 136 279 159 255 157',
     '87 158 98 83 129 47 155 44 179 124 195 109 192 82 216 78 210 125 236 142 242 50 271 86 248 96 254 128 237 172 198 151 133 146 121 160|250 165 277 150 277 170 252 185',
     '51 150 68 99 103 52 119 58 137 135 153 126 151 88 168 95 185 79 177 143 211 144 199 51 233 67 261 110 246 136 253 149 280 144 271 165 186 169 115 149 99 129 79 160',
     '16 225 36 171 76 132 127 135 177 225|181 170 201 165 225 225 207 225|228 146 246 161 248 187'
   ]
 };
 // The counter uses a different take from the shutter lift. Follow the
 // open jacket and rolled cuffs in each 400 x 225 exposure, leaving the
 // white shirt, fists and foreground glass in their original colours.
 const counterSeams=[
   '105 225 109 205 117 190 141 168 155 145 161 158 153 188 145 225|175 225 199 159 220 129 228 110 234 109 248 130 271 140 305 160 327 179 351 225',
   '111 225 117 197 114 147 120 132 137 116 152 134 151 159 146 224|190 225 178 194 175 166 183 136 199 111 208 86 214 85 224 99 255 106 290 121 312 137 334 168 365 225',
   '79 160 82 141 99 133 104 102 110 89 122 80 133 92 145 102 141 147 146 170 157 205 169 225 132 225 124 178 115 189 96 194 84 189 98 189 113 181 117 153 124 149 133 144 139 124 129 117 111 113 103 129 95 144|172 99 182 65 203 72 222 72 248 85 265 106 282 129 301 134 315 161 312 188 306 195 305 170 296 159 279 156 268 162 260 182 248 193 234 192 221 205 218 213 202 193 183 149|272 225 286 204 299 197 312 225',
   '24 129 31 114 48 104 58 83 79 70 97 67 108 90 98 121 94 159 86 191 72 215 56 225 48 189 54 154 66 142 85 140 92 123 86 115 72 110 57 123 39 120|144 99 153 80 180 94 199 110 206 128 222 143 239 171 242 189 232 199 223 204 234 189 228 174 215 166 195 172 175 164 163 164 154 175 157 188 170 198 193 195 210 202 217 225 168 225 146 197 134 163 130 135',
   '124 82 129 69 134 52 144 43 155 39 164 52 163 81 166 96 162 117 150 131 153 107 148 94 155 88 157 78 148 73 139 80 132 77|184 51 191 40 212 46 222 55 231 69 245 77 250 87 241 86 229 94 233 114 235 122 228 135 209 126 194 111 184 90 181 69',
   '105 121 111 105 115 89 128 76 132 88 146 101 155 112 158 124 170 131 151 131 151 122 141 114 130 123 116 119|169 70 192 73 206 80 221 85 241 99 235 115 219 111 227 134 199 128 184 124 175 112 170 95',
   '104 138 111 132 118 128 122 139 112 140 105 149|148 92 167 89 187 92 208 100 237 112 231 129 216 125 226 145 241 150 220 155 188 156 168 149 159 129 157 107',
   '78 164 76 141 80 127 77 119 84 110 91 132 105 143 111 153 103 156 100 165|113 104 142 98 168 98 190 102 200 112 195 134 188 142 185 160 175 143 158 149 138 147 125 142 122 119',
   '106 80 115 70 119 57 129 52 142 48 149 64 145 91 144 115 128 128 130 99 122 91 117 83|164 66 174 50 194 56 208 65 216 71 231 78 235 85 224 85 217 96 220 104 211 103 222 133 199 119 183 113 169 99 165 82',
   '123 65 136 55 153 52 166 44 181 44 191 48 195 61 186 85 168 115 163 128 145 131 147 107 152 98 166 94 168 88 161 81 148 77 140 64 132 60|218 65 229 57 245 64 254 78 268 94 255 108 241 103 252 133 224 125 226 104',
   '137 77 148 62 157 51 175 47 199 50 216 55 259 57 258 83 228 86 209 114 193 124 171 131 146 126 154 99 154 86 144 84',
   '123 77 141 55 156 47 174 47 198 52 213 57 243 60 241 83 208 88 192 106 178 120 161 128 143 128 124 137 129 109 141 83 127 80',
   '119 75 136 60 153 52 168 52 192 60 229 65 224 89 193 91 176 114 158 125 132 128 108 131 126 101 127 86',
   '105 98 112 86 119 79 126 62 137 54 151 50 157 59 150 81 147 111 141 119 142 111 130 108 126 101 117 95|175 69 185 54 205 60 219 72 233 101 220 103 211 111 205 108 212 132 224 150 216 151 195 131 180 107|123 147 122 133 130 124 139 128 144 123 141 134 129 140',
   '132 225 136 192 147 170 164 154 177 135 181 146 168 182 153 225|182 225 198 180 221 135 241 104 248 104 257 122 288 135 325 160 354 196 364 225',
   '112 225 121 199 135 180 153 164 163 147 169 161 154 193 144 225|170 225 184 186 204 148 231 110 238 108 249 125 283 141 317 168 345 199 353 225'
 ];
 const counterArms=[
   '',
   '',
   '81 162 100 139 110 116 121 114 138 122 130 145 118 151 117 176 107 190 88 190 81 181|221 207 237 192 250 193 263 178 266 166 274 158 291 156 304 164 305 181 294 200 268 219 261 225 224 225',
   '25 138 33 122 45 121 57 124 70 111 83 113 91 121 85 139 71 142 57 153 35 156 26 150|154 173 165 164 176 164 194 172 217 166 230 174 234 187 226 198 215 203 193 195 169 197 156 189',
   '123 83 131 77 140 80 147 73 157 77 154 90 139 93 130 98 123 93|231 94 239 85 249 87 251 118 254 131 245 135 233 129 236 112',
   '105 125 113 118 130 121 139 115 150 120 144 132 133 132 119 139 107 135|234 113 241 98 268 124 282 133 279 147 261 143 258 131',
   '231 127 237 111 266 132 281 137 291 145 287 155 267 149 258 140',
   '78 164 99 163 111 192 124 204 111 216 89 214 98 199|195 133 200 113 230 130 246 131 256 143 241 148 223 141',
   '106 82 114 79 121 86 126 104 119 111 104 106|217 95 225 84 235 86 244 106 255 114 252 124 236 121 230 112',
   '122 66 132 60 142 64 148 77 164 81 168 91 155 98 146 91 126 81|255 107 267 94 275 109 284 118 280 129 266 128 264 115',
   '259 61 278 62 311 66 320 64 328 70 324 81 312 80 303 77 261 83',
   '243 59 273 60 302 63 307 77 269 81 242 83',
   '228 65 269 71 279 66 287 70 287 81 277 82 262 82 225 88',
   '105 104 113 94 123 96 131 109 141 112 143 120 136 128 125 124|214 110 222 102 232 102 233 131 239 145 233 152 221 148 221 131',
   '',
   ''
 ];
 function garment(id,opt){
   if(opt.track)return opt.track[1];
   return (id==='a'&&opt.counter===true?counterSeams:seams[id])[opt.frame]
 }
 // The cap already exists in Jinkichi's footage. Dye the actual canvas
 // weave and brim in place, so his custom cap cannot become a second hat.
 const crown=[
   '144 63 144 35 153 16 178 2 219 0 253 23 264 43 260 55 249 37 229 25 206 28 172 43 157 43',
   '151 63 151 33 167 13 190 1 219 0 258 17 269 38 266 49 252 37 236 23 219 22 178 42 165 42',
   '190 57 191 29 209 8 243 0 259 5 277 16 293 18 296 37 283 32 267 22 208 32',
   '216 49 213 22 234 4 274 0 302 22 319 25 327 40 300 31 269 40 241 36',
   '197 28 197 17 205 7 223 6 241 19 232 18 217 21 204 19',
   '159 30 157 18 165 9 178 8 201 24 193 24 175 23 161 25',
   '154 23 155 13 163 4 173 4 193 17 181 16 165 19',
   '190 18 193 8 203 2 215 5 230 14 221 14 199 15',
   '167 22 167 8 182 0 207 11 209 17 188 14 175 18',
   '142 25 143 13 162 6 182 17 174 19 154 20',
   '126 16 128 5 139 0 159 0 169 9 145 12',
   '157 18 160 5 176 1 198 10 200 15 173 14',
   '219 26 222 12 237 3 251 6 272 27 250 22 232 21',
   '200 32 198 21 211 5 235 0 250 7 262 27 253 26 231 23 218 28',
   '184 42 188 19 206 4 226 1 239 11 256 12 266 22 267 32 240 22 200 29',
   '121 64 121 40 143 0 278 0 282 32 277 48 262 28 229 13 151 37'
 ];
 const limit=q=>q<=0?0:q>=1?1:q;
 // Rasterise the garment in the source exposure before projection. This
 // keeps every crop (reel, fitting mirror, normal, bonus) registered.
 // Only the item silhouettes from tilesFor() can reach persistent storage.
 let dyed=new WeakMap(),dyedCounter=new WeakMap(),dyedClose=new WeakMap(),dyedAction=new WeakMap();
 function textile(c,v,opt){
   const {sheet,scale,left,top}=opt.cel,frame=opt.frame,id=v.hero;
   const layers=opt.take==='portrait'?dyedClose:opt.take==='action'?dyedAction:
     id==='a'&&opt.counter===true?dyedCounter:dyed;
   let entry=layers.get(v);
   if(!entry||entry.sheet!==sheet){
     entry={sheet,frames:[]};layers.set(v,entry)
   }
   let layer=entry.frames[frame];
   const cap=id==='j'&&v.hat>0;
   if(!layer){
     const pieces=[];
     function cut(poly,hat){
       for(const path of poly.split('|')){
         const points=path.split(' ').map(Number);
         pieces.push({points,hat})
       }
     }
     if(v.fabric)cut(garment(id,opt),false);
     if(cap)cut(opt.track?opt.track[2]:crown[frame],true);
     const xs=[],ys=[];
     for(const {points} of pieces)for(let i=0;i<points.length;i+=2){xs.push(points[i]);ys.push(points[i+1])}
     const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
     const node=document.createElement('canvas');node.width=w;node.height=h;
     const g=node.getContext('2d',{willReadFrequently:true});
     if(!g?.getImageData||!g.putImageData)throw Error('cloth sampling unavailable');
     const d=opt.cel.density||1;
     g.drawImage(sheet,((frame%4)*400+x)*d,((frame>>2)*225+y)*d,w*d,h*d,0,0,w,h);
     const light=g.getImageData(0,0,w,h);
     g.clearRect(0,0,w,h);
     for(const {points,hat} of pieces){
       g.beginPath();g.moveTo(points[0]-x,points[1]-y);
       for(let p=2;p<points.length;p+=2)g.lineTo(points[p]-x,points[p+1]-y);
       g.closePath();g.fillStyle=hat?'#ff0000':'#000';g.fill()
     }
     const matte=g.getImageData(0,0,w,h).data;
     const cloth=parseInt(v.colors.coat.slice(1),16),capTone=parseInt(v.colors.hat.slice(1),16);
     const f=light.data,coat=v.coat,dx=(opt.shoulderX-left)/scale-x,dy=(opt.shoulderY-top)/scale-y;
     const span=opt.shoulderWidth/scale,roll=opt.shoulderAngle;
     const cos=Math.cos(roll),sin=Math.sin(roll);
     const frequency=coat===8?19:coat===1?14:coat===6?10:coat===10?26:0;
     const {min,max,sqrt,round,abs}=Math;
     for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
       if(!matte[k+3]){f[k+3]=0;continue}
       const hat=matte[k]>100,tone=hat?capTone:cloth;
       const r=f[k],g=f[k+1],b=f[k+2],l=r*.27+g*.60+b*.13;
       const white=hat||id==='s',edge=i>0&&i<w-1&&j>0&&j<h-1?
         (matte[k-1]+matte[k+7]+matte[k-w*4+3]+matte[k+w*4+3])/1020:.43;
       // Preserve warm skin, gold chains, cross-body straps and hard
       // reflections. White cotton has a different tone curve to navy.
       const protect=opt.track&&white?limit((82-l)/39):hat?limit((r-b-47)/33):white?
         max(limit((r-b-39)/23),limit((85-l)/45)):
         max(limit((r-b-5)/23),limit((l-130)/86));
       const alpha=limit((1-protect)*edge)*(.95-.23*limit((l-176)/65));
       if(!alpha){f[k+3]=0;continue}
       const u=((i-dx)*cos+(j-dy)*sin)/span;
       const v0=((j-dy)*cos-(i-dx)*sin)/span;
       // Distort the weave with the lit folds, rather than pasting
       // a second copy of a V-neck, tie or lapel across the chest.
       let glint=0,panel=1;
       if(!hat){
         const seam=abs(u+.035*max(0,v0)*(opt.facing||0)+.00021*(l-50));
         if(v.textile){
           // Work in moving shoulder coordinates, with specularity from
           // the actual exposure. Keep fine yarn below the pixel Nyquist limit.
           const bright=limit((l-(white?115:44))/(white?125:90));
           const grain=limit(span/125)*Math.cos((u+v0*.57)*Math.min(86,span*1.6));
           const edge=limit(1-abs(seam-.31)*56);
           switch(v.textile){
             case 1:glint=(3.4*grain+edge*18)*limit(l/39);panel=.89;break;
             case 2:glint=bright*bright*34;panel=.82+.30*bright;break;
             case 3:glint=grain*3;panel=seam>.33?.82:1;break;
             case 4:glint=(grain+1)*1.8;panel=.95-.13*bright;break;
             case 5:glint=2*grain;panel=.98-.19*bright;break;
             case 6:glint=bright*bright*25;panel=.71+.30*bright;break
           }
         }else if(frequency){
           const line=abs(seam*frequency-round(seam*frequency));
           glint=limit(1-line*8)*(coat===8?17:10)*limit(l/39);
           if(coat===1&&v0<.13&&seam>.23&&seam<.41)glint+=10;
         }else if(coat===3){
           glint=limit((l-56)/58)*23+limit(1-abs(seam+.33*v0-.24)*64)*34;
           panel=1.12
         }else if(coat===2||coat===4){
           panel=coat===2?.86:seam>.32?.52:.97;
           glint=coat===2&&v0<.23&&v0>0&&abs(seam-.1)<.009?22:0
         }else if(coat===5||coat===7||coat===9){
           panel=coat===5&&seam>.29?.28:coat===7?1.16:1;
           const piping=coat===9?.145:.32;
           glint=limit(1-abs(seam-piping)*64)*(coat===9?43:32)*limit(l/42)
         }else if(coat===11||coat===12){
           glint=limit(1-abs((v0*9+.8*seam)%1-.5)*11)*44;
           panel=coat===11?.87:1.16
         }
       }
       const d=white?limit((l-22)/236):limit((l-3)/145);
       const strength=white?d*.85:sqrt(d)*(.83-.24*d)*(opt.track?1.18:1);
       const scatter=white?.27:min(.88,.32+.45*d);
       const highlight=white?max(0,l-191)*.65:max(0,l-95)*.22;
       const dye=strength*panel,base=glint+highlight;
       f[k]=r*scatter+(tone>>16)*dye+base;
       f[k+1]=g*scatter+((tone>>8)&255)*dye+base*.97;
       f[k+2]=b*scatter+(tone&255)*dye+base*.92;
       f[k+3]=matte[k+3]*alpha
     }
     g.putImageData(light,0,0);
     layer=entry.frames[frame]={node,x,y,w,h}
   }
   c.drawImage(layer.node,left+layer.x*scale,top+layer.y*scale,layer.w*scale,layer.h*scale);
   return true
 }
 // A 100-unit face in eye-line coordinates. Each lens has its own
 // foreshortening, temple and reflection. Re-use the native metal frame
 // in Jinkichi's square spectacles instead of drawing one over it.
 function glass(c,v,yaw){
   const kind=v.eyes,C=v.colors.eyes,sun=[3,4,5,7,9,11].includes(kind);
   const native=v.hero==='j'&&kind===2;
   c.save();c.lineJoin=c.lineCap='round';
   if(!native){
     c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(0,-6,7,0);
     if(kind===4){c.moveTo(-10,-9);c.lineTo(10,-9)}
     c.strokeStyle='#15121a';c.lineWidth=2;c.stroke();
     c.strokeStyle=kind===4?'#eed29d':C+'b0';c.lineWidth=.72;c.stroke()
   }
   for(const s of [-1,1]){
     const turn=s*yaw,reach=1-.37*Math.abs(yaw)-.32*turn;
     c.save();c.scale(s*reach,1);
     if(!native&&turn<.23){
       const edge=(53-41*turn)/reach;
       c.beginPath();c.moveTo(35,-5);c.quadraticCurveTo(42,-6,edge,-9-7*turn);
       c.strokeStyle='#120f16de';c.lineWidth=3.1;c.stroke();
       c.strokeStyle=C+'99';c.lineWidth=.8;c.stroke()
     }
     if(native)c.translate(0,2);
     if(kind>4&&kind!==8){
       c.translate(20,0);c.rotate((kind%3-1)*.105);
       c.scale(kind%2?1.08:.94,.75+(kind%4)*.105);c.translate(-20,0)
     }
     c.beginPath();
     if(kind===1||kind===6||kind===9)c.ellipse(21,1,16.5,16,0,0,Math.PI*2);
     else if(kind===4){
       c.moveTo(5,-5);c.bezierCurveTo(7,-12,37,-14,40,-7);
       c.bezierCurveTo(42,1,37,17,24,17);c.quadraticCurveTo(10,16,5,-5)
     }else if(kind===8){
       c.moveTo(22,18);c.bezierCurveTo(9,11,-2,-7,9,-12);
       c.quadraticCurveTo(16,-16,22,-9);c.bezierCurveTo(35,-23,54,-9,22,18)
     }else{
       c.moveTo(4,-6);c.quadraticCurveTo(16,-13,41,-9);c.lineTo(40,1);
       c.quadraticCurveTo(38,12,27,12);c.quadraticCurveTo(10,13,7,7)
     }
     c.closePath();
     const lens=c.createLinearGradient(20,-12,21,17);
     lens.addColorStop(0,sun?'#070511fa':C+'48');
     lens.addColorStop(.54,sun?'#180f20de':C+'23');
     lens.addColorStop(1,sun?C+'bc':C+'16');
     if(!native){
       c.save();c.translate(0,2);
       c.strokeStyle='#10091750';c.lineWidth=3;c.stroke();c.restore()
     }
     c.fillStyle=lens;c.fill();
     c.save();c.clip();
     const light=c.createLinearGradient(16,-11,18,9);
     light.addColorStop(0,'#b9dfff7d');light.addColorStop(.43,'#bfdfff09');
     light.addColorStop(.75,sun?C+'66':'#feeebb12');light.addColorStop(1,'#37263600');
     c.fillStyle=light;c.fillRect(0,-15,45,35);
     for(let q=0;q<5;q++){
       const x=13+5*q+8*turn,y=-4+Math.sin(q*4.1)*2;
       c.fillStyle=q%2?'#ffc36f64':'#94deff64';
       c.fillRect(x,y,q%2?1.4:2.5,1+q*.4)
     }
     c.restore();
     if(!native){
       c.lineWidth=kind===3?2.8:1.7;c.strokeStyle='#171425';c.stroke();
       const metal=c.createLinearGradient(17,-10,20,11);
       metal.addColorStop(0,kind===4?'#ffe3b6':C);metal.addColorStop(.45,'#201a23');
       metal.addColorStop(1,kind===4?'#e7c490':C+'88');
       c.lineWidth=kind===3?1.15:.9;c.strokeStyle=metal;c.stroke()
     }
     c.restore()
   }
   c.restore()
 }
 function veil(c,v,yaw){
   const C=v.colors.mask,band=[2,5,8,11].includes(v.mask),ninja=[4,7,10].includes(v.mask);
   c.save();if(yaw<0)c.scale(-1,1);
   const turn=Math.abs(yaw),l=-40-turn*32,r=39-turn*32,nose=turn*19;
   c.lineCap=c.lineJoin='round';
   const gradient=(x0,y0,x1,y1,stops)=>{
     const color=c.createLinearGradient(x0,y0,x1,y1);
     stops.forEach((stop,i)=>color.addColorStop(i/(stops.length-1),stop));return color
   };
   const silk=gradient(l,0,r,7,['#090e1a',C,'#182032',C,'#090d16']);
   c.beginPath();c.moveTo(l,19);c.lineTo(l-12-15*turn,0);c.lineTo(l,35);
   if(turn<.27){c.moveTo(r,19);c.lineTo(r+10,2);c.lineTo(r,35)}
   c.strokeStyle='#0c0d14d9';c.lineWidth=2.8;c.stroke();
   c.strokeStyle=C+'ec';c.lineWidth=1.5;c.stroke();
   c.beginPath();c.moveTo(l,16);
   c.bezierCurveTo(l*.45,20,nose-6,11,nose,12);c.quadraticCurveTo(nose+6,14,r,18);
   c.quadraticCurveTo(r,31,r-3,43);c.quadraticCurveTo(r-10,58,band?-7:1,band?79:67);
   c.quadraticCurveTo(-21,60,l+7,47);c.closePath();
   c.fillStyle=silk;c.fill();c.strokeStyle='#101222c0';c.lineWidth=1.4;c.stroke();
   c.clip();
   const shade=gradient(0,13,3,66,['#ebf6ff19','#10131d20','#0c0e16a5','#0c0d17b0']);
   c.fillStyle=shade;c.fillRect(l,10,r-l,70);
   c.beginPath();c.moveTo(l,18);c.quadraticCurveTo(-17,24,nose,14);c.lineTo(r,20);
   c.lineWidth=.96;c.strokeStyle='#e8f3ff70';c.stroke();
   for(let i=0;i<4;i++){
     const y=23+9*i,tilt=ninja?((i%2)*-14+7):band?16:4;
     c.beginPath();c.moveTo(l,y-2);c.quadraticCurveTo(1,y+tilt,r,y-1);
     c.quadraticCurveTo(0,y+tilt+7,l,y-2);
     c.fillStyle='#06071270';c.fill();
     c.beginPath();c.moveTo(l,y+1);c.quadraticCurveTo(1,y+tilt+8,r,y);
     c.strokeStyle='#b7d7fe33';c.lineWidth=1;c.stroke()
   }
   if(band){
     c.fillStyle='#fff1c688';
     for(let i=-2;i<=2;i++){c.save();c.translate(i*10,49-Math.abs(i)*4);c.rotate(.8);c.fillRect(-2,-2,4,4);c.restore()}
   }
   c.restore()
 }
 // Hands which reach past the shoulders carrying the umbrella, chains
 // and lunch tin must stay in front of a selected energy effect.
 const raised={
   j13:'95 49 94 23 106 17 126 21 140 17 168 37 207 42 203 68 154 50 151 92 106 89 106 58 120 37 110 31 112 49',
   j14:'59 127 67 96 95 56 79 43 82 22 97 20 114 32 139 28 190 61 203 93 138 63 113 86 111 146',
   j15:'0 92 32 94 71 112 149 145 146 168 78 143 56 147 0 181',
   d14:'0 218 22 163 43 148 66 160 71 177 118 161 149 201 101 220 60 206 45 225 0 225',
   d15:'11 225 27 186 57 143 79 135 101 153 98 187 92 191 100 225',
   p13:'235 103 274 95 309 99 315 133 279 153 283 174 251 186 244 152',
   p14:'236 125 266 83 262 41 316 35 352 47 359 81 302 105 283 157',
   p15:'231 225 249 136 254 88 297 75 364 81 391 111 387 145 295 175 283 225'
 };
 function shield(c,v,opt){
   const {left,top,scale}=opt.cel;
   function clip(path){
     const p=path.split(' ').map(Number);
     c.beginPath();c.rect(left,top,400*scale,225*scale);
     c.moveTo(left+p[0]*scale,top+p[1]*scale);
     for(let j=2;j<p.length;j+=2)c.lineTo(left+p[j]*scale,top+p[j+1]*scale);
     c.closePath();c.clip('evenodd')
   }
   const hand=opt.track?opt.track[3]:v.hero==='a'&&opt.counter===true?counterArms[opt.frame]:raised[v.hero+opt.frame];
   if(hand)for(const arm of hand.split('|'))clip(arm);
   for(const part of garment(v.hero,opt).split('|'))clip(part)
 }
 // cx,cy is already the tracked midpoint between the eyes. Avoid applying
 // the player renderer's built-in face offset a second time. Shoulders
 // have their own centre and roll and must never follow a head turn.
 function tracked(c,id,cx,cy,b,t,opt={}){
   // The mirror edits one mutable draft. Its tiles must never enter the
   // saved wardrobe, the reels or the cache sent to the opening film.
   const draft=opt.previewLook;
   let v;
   if(draft!=null){
     if(guest||draft.hero!==id||!root.Closet33||!root.Avatar33)return false;
     const tag=signature(draft);
     if(!tag)return false;
     if(fitting?.tag!==tag||fitting.suit.hero!==id)fitting={tag,suit:costume(draft)};
     v=fitting.suit
   }else v=look(id);
   // An installed, equipped coat takes precedence. A different slot
   // (glasses or mask, for example) must not make the earned jacket vanish.
   const jacket=opt.cel&&!draft&&!v?.fabric?earned.get(id):null;
   if((!visible(v)&&!jacket)||opt.occluded||!(b>0)||![cx,cy,b].every(Number.isFinite))return false;
   if(!v)v=jacket;
   const im=v.textile?null:draft!=null?(fitting.art??=tilesFor(v)):image(v);
   if(!im&&!(opt.cel&&v.textile))return false;
   const yaw=Math.max(-1,Math.min(1,opt.facing??side[opt.shot]?.[opt.frame]??0)),theta=opt.angle||0;
   const sx=opt.shoulderX??cx-.215*b*yaw,sy=opt.shoulderY??cy+.83*b;
   const unit=opt.shoulderWidth>0?opt.shoulderWidth/2.22:b;
   c.save();
   if(typeof opt.clip==='function')opt.clip(c);
   if(opt.shot)foreground(c,cx,cy,opt);
   if(v.effect&&opt.power!==0){
     // Keep the effect behind the live performer, even in profile.
     c.save();
     if(opt.cel)shield(c,v,opt);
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
     if(opt.cel){
       // Expose the existing street and rain through the power effect.
       c.globalAlpha*=.68;c.globalCompositeOperation='screen'
     }
     if(!guest&&root.Avatar33?.kagune)root.Avatar33.kagune(c,v,0,0,100,t,{power:.78});
     else tile(c,im,'power',0,0,100);
     c.restore()
   }

   if(opt.cel&&(jacket||v.fabric||id==='j'&&v.hat>0)){
     try{
       textile(c,jacket||v,opt);
       if(jacket&&id==='j'&&v.hat>0)textile(c,v,opt)
     }catch{
       // Even a restricted canvas must not paste the flat avatar over a film.
       if(jacket||v.fabric){
         const {left,top,scale}=opt.cel;
         c.save();c.translate(left,top);c.scale(scale,scale);
         c.globalCompositeOperation='color';c.globalAlpha=.72;c.fillStyle=(jacket||v).colors.coat;
         for(const part of garment(id,opt).split('|')){
           const p=part.split(' ').map(Number);c.beginPath();c.moveTo(p[0],p[1]);
           for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
           c.closePath();c.fill()
         }
         c.restore()
       }
     }
   }
   if(!opt.cel&&im&&v.fabric&&!opt.headOnly&&!fitted(c,im,cx,cy,opt)){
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
   if(v.hat&&!(opt.cel&&id==='j')){
     c.save();c.scale(1-.12*Math.abs(yaw),1);tile(c,im,'hat',-30*yaw,0,100);c.restore()
   }
   if(opt.cel){
     if(v.mask)veil(c,v,yaw);
     if(v.eyes)glass(c,v,yaw)
   }else if(v.eyes||v.mask){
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
     if(!im)return false;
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
 // Only the six equipment indices that survived the PT inventory check
 // cross the player boundary. Never import colours from the old palette.
 const earned=new Map();
 const dyes=[null,'#2c5989','#a52b43','#76864b','#4a505e','#c88748','#becbdc'];
 function outfits(equipped){
   let changed=false;
   for(const hero of ids){
     const n=equipped?.[hero];
     const textile=Number.isInteger(n)&&n>0&&n<dyes.length?n:0;
     if((earned.get(hero)?.textile||0)===textile)continue;
     changed=true;
     if(!textile){earned.delete(hero);continue}
     earned.set(hero,{hero,textile,coat:textile,fabric:true,eyes:0,hat:0,mask:0,kagune:0,effect:false,
       colors:{coat:dyes[textile],hat:'#e7d9bd',eyes:'#000000',mask:'#000000',kagune:'#000000'}})
   }
   if(changed){if(root.onReelArtReady)root.onReelArtReady();else root.TNReels?.refresh?.()}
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
         next.set(id,{tag:saved.tag,art,suit:{...gear,fabric:!!gear.coat&&!!saved.fabric,effect:!!gear.kagune&&!!saved.effect}})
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
   revision++;clearTimeout(warming);detach?.();detach=null;guest=null;earned.clear();readWallet=null;cloth=null;fitting=null;
   dyed=new WeakMap();dyedCounter=new WeakMap();dyedClose=new WeakMap();dyedAction=new WeakMap();
   memo.clear();sent.clear();api.reload=()=>{}
 }
 // A picker can open before the six film sheets finish decoding. Redraw
 // its disks once when the new portraits are ready, not every movie tick.
 const waiting=new WeakSet();
 function refreshPortraits(container){
   if(waiting.has(container)&&root.TNCut66?.fullMotion?.())portraits(container)
 }
 function portraits(container){
   if(!container||!root.Avatar33||!root.Closet33)return;
   if(root.TNCut66?.fullMotion?.())waiting.delete(container);
   else waiting.add(container);
   for(const btn of container.querySelectorAll('button[data-action]')){
     const id=btn.dataset.action.split('-').at(-1),disc=btn.querySelector('i');
     if(!known(id)||!disc)continue;
     const canvas=document.createElement('canvas');canvas.width=canvas.height=156;
     const g=canvas.getContext('2d');
     if(!root.TNCut66?.portrait?.(g,id,156,156,0)){
       if(!root.Cast39?.available(id))continue;
       const v=look(id)||root.Closet33.look({},id);
       root.Avatar33.draw(g,v,78,v.hat?86:77,v.hat?77:91,.16,{power:v.effect?.28:0,calm:true})
     }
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
       .replace('function illustration(c,i,time,w,h,actor){',
         "$&\n if(/^[dskajp]$/.test(actor)&&window.TNCut66?.portrait?.(c,actor,w,h,time))return;")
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
       .replace("$('color33').oninput=", "root.TNWear.portraits($('crew33'));$('color33').disabled=true;$('color33').hidden=true;$&")
       .replace('root.Avatar33.draw(c,draft,',
         "root.TNWear.refreshPortraits($('crew33'));\n      if(!root.TNCut66?.portrait?.(c,draft.hero,w,h,t,draft))$&")
       .replace('root.Avatar33.draw(g,worn,',
         'if(!root.TNCut66?.portrait?.(g,h.id,156,156,0))$&')
       .replace('worn.hat?84:100,.16,{power:0,calm:true}',
         'worn.hat?77:91,.16,{power:root.TNWear.look(h.id)?.effect?.28:0,calm:true}')
       .replace("const currentLook=()=>C.look(state(),initial());","const currentLook=()=>C.look(state(),draft?.hero||initial());")
       .replace("const driverLook=()=>C.look(state(),driver||initial());","const driverLook=()=>C.look(state(),driver||draft?.hero||initial());");
   case 'studio35.js':
     return source.replace('if(index===2)root.Guests34.warm();',"if(index===0)root.TNWear.portraits($('people35'));$&")
       .replace('if(idx===0)root.Avatar33.draw(c,C.look(state(),actor),',
         "if(idx===0)root.TNWear.refreshPortraits($('people35'));\n   if(idx===0&&!root.TNCut66?.portrait?.(c,actor,w,h,t))root.Avatar33.draw(c,C.look(state(),actor),");
   default:return source
   }
 }
 const api={bind,look,outfits,badge,tracked,landmark,cache,sync,warm,fromSave,portraits,refreshPortraits,patch,destroy,reload(){}};
 return api
};
