// Citizens at street scale. All coordinates are relative to the soles of the shoes.
(function(w){
 'use strict';
 const ink='#292733',cream='#eee9d8',gold='#ccb57a',rose='#c6788b',round=Math.round,sin=Math.sin,cos=Math.cos;
 const palette={
   // Jacket, shadow, accessory, hair, reflected light
   punch:['#8f6160','#563c45','#bba883','#563f3e','#b1937c'],
   sick:['#dadce0','#7e838e','#966d73','#3a373e','#675c62'],
   cop:['#657b8c','#363c48',gold,'#2b2b31','#46464f'],
   lady:['#ba7891','#7d4862','#ddd8c9','#4f3f46','#8f6269'],
   grandpa:['#807f7c','#4f4b51','#b3a28a','#b6b4b4',cream],
   grandma:['#948398','#4f4659','#aec2bd','#9d9aa4','#e3e0e4'],
   chef:['#e2dfd8','#a6aab2','#8b5d62','#342e34','#6c5c62'],
   mage:['#76698a','#3d364a','#9fc7c0','#768495','#c6dadc'],
   courier:['#af9177','#745954','#a2c5be','#433a3f','#7b6762'],
   musician:['#506a6d','#313a40','#aa827d','#39373d','#695d69'],
   angler:['#8e9379','#4c5853','#d7d0bc','#4b464b','#7b7172']
 };
 function brush(c){
   function p(x,y,a,b,k){c.fillStyle=k;c.fillRect(round(x),round(y),a,b)}
   function tile(x,y,a,b,k){
     p(x+1,y,a-2,b,k);p(x,y+1,a,b-2,k)
   }
   function line(x,y,u,v,k,n=1){
     const d=Math.max(1,Math.abs(u-x),Math.abs(v-y));
     for(let i=0;i<=d;i++)p(x+(u-x)*i/d,y+(v-y)*i/d,n,n,k)
   }
   function glint(x,y,k,r=2){
     p(x-r,y,2*r+1,1,k);p(x,y-r,1,2*r+1,k);p(x,y,1,1,cream)
   }
   function love(x,y,k,n=1){
     for(const [i,l,b] of [[0,1,2],[0,4,2],[1,0,7],[2,0,7],[3,1,5],[4,2,3],[5,3,1]])p(x+(l-3)*n,y+i*n,b*n,n,k)
     p(x-2*n,y+n,n,n,cream)
   }
   return {p,tile,line,glint,love}
 }
 function kitty(b,t,stride,blink,happy){
   const {p,tile,line}=b,fur='#b18962',shade='#7d5e58',tail=round(2*sin(t*4));
   line(-6,-5,-11,-7,ink,3);line(-11,-7,-11,-12+tail,ink,3);
   line(-5,-4,-10,-6,fur);line(-10,-6,-10,-11+tail,fur);p(-10,-11+tail,1,2,cream);
   for(const i of [-1,1]){
     const x=i*4-2+i*stride;
     tile(x,-6,5,6,ink);p(x+1,-3,3,2,cream)
   }
   tile(-7,-10,14,8,ink);tile(-6,-9,12,6,fur);tile(-3,-8,7,5,cream);
   p(-5,-9,11,2,rose);p(0,-8,2,2,gold);
   tile(-8,-19,17,10,ink);tile(-7,-18,15,9,fur);
   for(const i of [-1,1]){
     const x=i*5;
     for(let j=0;j<5;j++)p(x-j-i,-22+j,1+j*2,1,ink);
     p(x-i-1,-20,3,3,fur);p(x-i,-19,1,2,'#c6b1a7');
     p(x-1,-15,2,blink||happy?1:3,ink);if(happy)p(x,-16,1,1,ink);
     p(x+(i>0?1:-5),-12,5,1,ink);
     p(x+(i>0?0:-4),-10,5,1,ink)
   }
   for(const x of [-2,0,2])p(x,-18,1,x?2:3,shade);
   tile(-4,-13,9,4,cream);p(-1,-13,3,1,shade);p(0,-12,1,1,ink);
   p(-2,-11,2,1,ink);p(1,-11,2,1,ink)
 }
 function portrait(b,kind,style,skin,blink,happy,hurt){
   const {p,tile,line,glint}=b,[coat,dark,accent,hair,lit]=style;
   const old=kind==='grandpa'||kind==='grandma',flushed=kind==='sick',pink=kind==='lady',shade='#977268';
   tile(-8,-29,16,15,ink);p(-5,-15,10,2,ink);
   tile(-7,-28,14,14,shade);tile(-6,-27,13,12,skin);p(-4,-15,9,1,skin);
   for(const x of [-9,7]){tile(x,-23,3,6,ink);p(x+1,-22,1,3,shade)}
   tile(-9,-30,18,8,ink);p(-6,-31,12,2,ink);tile(-8,-29,16,6,hair);p(-5,-30,10,3,hair);
   p(-5,-28,4,1,lit);p(-6,-27,2,1,lit);p(2,-28,2,1,lit);
   for(const x of [-8,6])p(x,-24,2,4,hair);
   if(kind==='punch'){
     for(const x of [-6,-2,2,5]){
       const y=x===-2?-34:-33;
       line(x-1,-27,x+1,y,ink,4);line(x,-27,x+2,y+1,lit,2);p(x,-27,2,2,hair)
     }
     p(-6,-24,12,1,lit);p(-8,-18,2,2,gold)
   }else if(pink||kind==='sick'||kind==='musician'||kind==='mage'){
     line(1,-26,-3,-23,hair,2);line(2,-26,4,-23,hair,2);
     line(1,-26,-3,-23,lit);p(-7,-24,4,2,hair);
     if(pink){
       p(-8,-25,2,8,hair);p(7,-22,1,5,lit);p(-9,-26,6,2,rose);p(-7,-28,2,6,rose);glint(-6,-25,gold,1);p(-7,-17,1,2,gold)
     }
   }
   for(const i of [-1,1]){
     const x=i<0?-4:3;
     if(flushed)tile(x-2,-20,5,4,'#bf9283');
     else p(i<0?-6:5,-17,2,1,pink?'#a07b7b':'#ad8f84');
     if(old){
       tile(x-2,-21,6,5,'#52494e');tile(x-1,-20,4,3,'#d5cbbd');p(-1,-20,3,1,'#52494e')
     }
     if(kind==='punch'||hurt){p(x-1,-22,4,1,ink);p(x+(i<0?2:-1),-21,1,1,ink)}
     if(hurt){line(x-i,-20,x+i,-19,ink);line(x+i,-19,x-i,-18,ink)}
     else if(happy||blink||flushed){p(x-1,-19,3,1,ink);if(happy)p(x,-20,1,1,ink)}
     else {p(x,-20,2,old?2:3,ink);p(x,-20,1,1,cream)}
     if(pink&&!blink&&!hurt)p(x+(i<0?-1:0),-21,3,1,ink)
   }
   p(-1,-16,3,1,pink?'#774a57':'#654b50');
   if(happy){p(-2,-16,5,1,'#54393f');p(-1,-16,3,1,cream);p(-1,-15,3,1,'#936f71')}
   if(kind==='grandpa'||kind==='chef'){
     p(-3,-17,7,1,hair);p(-4,-16,3,1,hair);p(2,-16,3,1,hair)
   }
   if(kind==='grandma'){
     tile(-5,-34,9,5,ink);tile(-4,-33,7,4,hair);p(-3,-32,4,1,lit);p(-4,-30,7,1,accent)
   }
   if(kind==='cop'||kind==='courier'){
     tile(-10,-32,20,8,ink);tile(-9,-31,18,6,coat);p(-7,-30,8,1,kind==='cop'?'#93a5b7':cream);
     p(-8,-27,16,2,dark);p(-8,-25,19,2,ink);p(-6,-24,14,1,dark);
     if(kind==='cop'){p(-8,-27,16,1,accent);glint(1,-29,gold);p(0,-30,3,3,gold);p(0,-30,1,1,cream)}
     else p(-3,-30,7,3,cream)
   }
   if(kind==='grandpa'||kind==='angler'||kind==='musician'){
     const cap=kind==='angler'?'#b9ae99':kind==='grandpa'?'#83756a':dark;
     tile(-8,-33,16,9,ink);tile(-7,-32,14,7,cap);p(-6,-31,5,1,accent);p(-7,-28,14,2,ink);
     p(-11,-26,22,3,ink);p(-10,-25,20,1,cap);p(3,-28,3,2,accent)
   }
   if(kind==='chef'){
     for(const x of [-9,-4,1]){const y=x===-4?-35:-34;tile(x,y,9,8,ink);tile(x+1,y+1,7,7,cream)}
     p(-7,-30,14,6,cream);p(-7,-25,14,1,dark);p(-7,-24,14,1,ink);
     for(const x of [-6,-2,3])p(x,-29,1,3,dark)
   }
   if(kind==='mage'){
     for(let j=0;j<9;j++){
       const x=-j+round((j-8)*.65);
       p(x-1,-35+j,j*2+3,1,ink);if(j)p(x,-35+j,j*2+1,1,coat)
     }
     p(-8,-28,16,2,accent);p(-11,-26,22,3,ink);p(-10,-25,20,1,dark);glint(0,-29,gold)
   }
 }
 function draw(c,{kind='courier',x,y,dir=1,walk=false,phase='idle'},t=0){
   const b=brush(c),{p,tile,line,glint,love}=b;
   const style=Object.hasOwn(palette,kind)?palette[kind]:palette.courier;
   const [coat,dark,accent,hair,lit]=style,skin=kind==='punch'?'#bfa38d':'#d2bda7';
   const a=t+kind.length*.71,stride=walk?round(2*sin(13*a)):0,happy=phase==='happy'||phase==='heart';
   const hurt=phase==='hurt',hit=phase==='hit',retch=phase==='vomit',cast=phase==='cast';
   const blink=(a%3.7)<.15,bob=walk?-Math.abs(stride):happy?-round(Math.abs(sin(t*6))*2):sin(a*2.7)>.4?-1:0;
   c.save();c.translate(round(x),round(y));if(dir<0)c.scale(-1,1);
   tile(-10,-3,20,4,'#26173582');
   const lean=hurt?-2:kind==='sick'?round(sin(a*3)):0;
   if(kind==='cat'){c.translate(lean,bob);kitty(b,t,stride,blink,happy)}
   else{
     for(const i of [-1,1]){
       const u=(i<0?-5:0)+i*stride,v=Math.min(0,i*stride)+(happy?bob:0);
       p(u,-7,5,7+v,ink);p(u+1,-6,3,4+v,'#454953');p(u+1,-2+v,5,2,ink);p(u+2,-2+v,3,1,cream)
     }
     c.translate(lean,bob);
     if(kind==='lady'){
       tile(-10,-28,17,18,ink);tile(-9,-27,15,16,hair);p(-9,-18,1,5,lit)
     }
     if(kind==='courier'){
       tile(-10,-15,9,10,ink);tile(-9,-14,7,8,'#8f7568');p(-9,-13,7,2,'#d4ccb8')
     }
     if(kind==='angler'){
       line(-8,-8,-13,-33,ink,2);line(-8,-8,-13,-33,gold);p(-13,-33,1,11,cream);p(-14,-22,3,3,rose)
     }
     tile(-6,-17,12,12,ink);tile(-5,-16,10,10,dark);p(-4,-15,8,8,coat);
     if(['lady','grandma','mage','chef'].includes(kind)){
       tile(-7,-10,14,6,ink);tile(-6,-10,12,5,dark);p(-4,-10,8,4,coat);p(-5,-9,10,1,accent)
     }
     if(kind==='punch'||kind==='sick'||kind==='cop'||kind==='grandpa'){
       p(-2,-14,5,7,kind==='punch'?ink:cream);line(-4,-14,0,-10,dark);line(4,-14,0,-10,dark);
       line(0,-13,kind==='sick'?-3:0,-8,kind==='cop'?dark:accent,2);
       p(-5,-7,10,1,ink);p(1,-7,1,1,gold);
       if(kind==='cop'){p(2,-12,2,2,gold);p(2,-12,1,1,cream)}
     }else{
       p(-3,-14,7,2,accent);p(-1,-12,3,2,accent);p(-1,-13,2,1,cream)
     }
     if(kind==='grandpa'||kind==='grandma'){p(8,-9,2,9,ink);p(7,-9,2,1,gold)}
     for(const i of [-1,1]){
       const up=happy||i>0&&(phase==='warn'||cast);
       const u=i<0?-8:4,v=up?-16:-9+i*stride;
       tile(u,-14,5,Math.max(6,v+18),ink);p(u+1,-13,3,Math.max(3,v+13),coat);
       if(up){tile(u+i*2,v,5,5,ink);p(u+1+i*2,v+1,3,3,skin)}
       else p(u+1,v,3,3,skin)
     }
     if(kind==='lady'){
       line(-4,-14,4,-8,'#745254');tile(2,-10,7,6,ink);p(3,-9,5,4,dark);p(3,-9,5,1,coat);p(5,-8,1,1,gold)
     }
     if(kind==='musician'){
       tile(-6,-12,10,8,ink);tile(-5,-11,8,6,'#8d6d63');p(-3,-10,3,3,ink);p(-4,-10,1,3,cream);p(10,-16,3,4,dark);p(11,-16,1,2,cream);
       line(1,-10,10,-15,ink,3);line(0,-9,11,-14,gold)
     }
     c.translate(hit?2:retch?3:hurt?round(1.3*sin(t*30)):0,retch||hurt?2:0);
     portrait(b,kind,style,skin,blink,happy,hurt||retch);
   }
   const origin=kind==='cat'?-12:-16;
   if(phase==='warn'){for(let i=0;i<3;i++)line(10,-23+i*3,13,-25+i*5,gold,2)}
   if(hit){
     const dx=round(3*sin(t*15)),u=11+dx;
     line(4,origin+3,u,origin-1,ink,6);line(5,origin+4,u,origin,coat,4);
     tile(u,origin-3,8,8,ink);tile(u+1,origin-2,6,6,skin);p(u+2,origin,4,1,cream);p(u+3,origin+2,4,1,'#856b65');
     for(const n of [-1,0,1])line(u+8,origin+1+n*4,u+11,origin+1+n*7,n?gold:cream,2)
   }
   if(retch){
     for(let j=0;j<13;j++){
       const x=2+j,y=origin+round(.082*j*j)+round(1.2*sin(13*t-j/2));
       tile(x,y,5,4,'#9db6a2');p(x+1,y,2,1,'#d7d9bf');if(j%4===0)p(x+4,y-3,2,2,'#9ec4bb')
     }
     tile(11,-4,11,3,'#acc1a3');p(19,-6,3,2,'#dad6bf')
   }
   if(happy||cast||hurt)for(let j=0;j<3;j++){
     const u=(t*1.5+j)%3/3,k=(j%2?-1:1)*(13+round(2*cos(t*5+j)));
     if(phase==='heart')love(k,-13-20*u,rose);else glint(k,-8-26*u,cast?'#aad0c6':gold,1+round(u))
   }
   c.restore()
 }
 // The lock has three tumblers. Completed steps stay lit when the scene repaints.
 function jail(c,b,t,step){
   const {p,tile,line,glint}=b,done=step>=3,light=done?'#a6f2c8':'#ffcf75',mint='#76dfbc';
   p(0,0,288,84,'#151631');
   for(let row=0;row<9;row++)for(let x=row%2?-12:0;x<288;x+=24){
     const k=['#2d3754','#364163','#434968','#404965'][(row*7+(x+12)/12)%4];
     p(x,row*9,23,8,k);p(x+2,row*9,18,1,'#61788f66');
   }
   p(0,66,288,18,'#21263e');p(0,68,288,1,'#697085');
   for(let x=0;x<336;x+=24)line(x,69,x+(x-144)/5,84,'#394359');
   p(0,77,288,1,'#40455c');
   for(const sign of [-1,1]){
     const lamp=144+107*sign;
     for(let j=0;j<26;j++)p(lamp-4-j,14+j*2,8+j*2,2,'#ffd8731d');
     tile(lamp-9,6,18,9,ink);p(lamp-6,11,12,4,light);p(lamp-4,12,8,2,cream);
     for(let i=0;i<5;i++){
       const x=144+sign*(44+23*i+(done?round(13+sin(t*4)):0))-4;
       p(x,3,9,65,ink);p(x+1,3,6,63,'#556a89');p(x+2,3,2,63,'#9cb0c9');p(x+6,3,1,63,'#394360');
       p(x+1,5,6,4,'#283350');p(x-1,63,11,5,ink);p(x,64,9,2,'#7c8ca3')
     }
   }
   p(0,0,288,7,ink);p(0,1,288,4,'#525b77');p(0,1,288,1,'#8696ac');
   for(let i=3;i<288;i+=23)p(i,3,2,2,'#aeb8ba');
   c.save();c.translate(43,81);c.scale(2,2);
   draw(c,{kind:'cop',dir:1,x:0,y:0,phase:done?'happy':sin(t*1.9)>.45?'warn':'idle'},t);
   c.restore();
   // Key on its hook
   const k=226+round(sin(t*3)*2);
   p(222,14,11,5,ink);p(223,15,8,2,'#b4d4df');
   line(227,17,k,26,'#c3b696',2);
   tile(k-9,24,18,17,ink);tile(k-7,26,14,13,'#c98138');tile(k-7,26,14,10,light);
   tile(k-4,29,8,6,'#313650');p(k-3,39,7,20,ink);p(k-2,38,5,19,'#c97b40');p(k-2,38,3,18,light);
   for(const y of [46,52]){p(k+3,y,6,6,ink);p(k+2,y+1,6,3,light)}
   p(k-6,28,4,2,cream);
   // An iron shackle slides up, leaving a gap above the left hinge.
   const cy=done?7:15,dx=done?9:0;
   tile(124+dx,cy,40,34,ink);tile(126+dx,cy+2,36,32,'#7585a3');
   tile(128+dx,cy+2,32,29,'#cad2d4');p(131+dx,cy+3,22,2,cream);
   tile(133+dx,cy+9,22,28,ink);tile(135+dx,cy+11,18,28,'#313b5a');
   if(done){p(124+dx,cy+19,11,11,'#313b5a');glint(131,26,mint,4)}
   p(115,35,58,40,ink);tile(112,32,64,43,ink);tile(114,34,60,38,done?'#2e7165':'#b66b32');
   tile(115,35,58,32,light);p(118,36,52,2,cream);p(118,68,52,2,done?mint:'#ffac48');
   for(const x of [117,168])for(const y of [39,63])p(x,y,3,2,ink);
   tile(122,39,44,23,ink);
   for(let j=0;j<3;j++){
     const x=124+j*14,on=j<step;
     p(x,41,12,19,on?'#254e50':'#3a384a');p(x,42,12,3,on?'#356b6b':'#504964');
     if(on){line(x+2,50,x+4,53,mint,2);line(x+4,53,x+9,47,mint,2)}
     else{p(x+2,49,8,3,j===step&&sin(t*6)>.1?light:'#858099')}
   }
   for(let j=0;j<3;j++)p(134+7*j,64,5,2,j<step?'#266457':'#9a5a37');
   for(let i=0;i<(done?12:3);i++){
     const a=t*2+i*2.23;
     glint(144+cos(a)*48,42+sin(a)*34,done?mint:light,1+round(1+sin(a*2)))
   }
 }
 function heartScene(b,t){
   const {p,love,glint}=b;
   const shades=['#50084c','#73115f','#961360','#b11666','#d31b71','#ed2876','#f8428a','#ff5698','#ff75aa','#ff8fb4'];
   for(let y=0;y<84;y+=2){
     p(0,y,288,2,shades[Math.floor((84-y)/9)]);
     for(let j=0;j<14;j++)p(j*22+(y%4)*4,y,2,2,'#ffdded26')
   }
   // Luminous radial beams on a two-pixel grid.
   for(let ray=0;ray<17;ray++){
     const a=ray*2*Math.PI/17+.08*sin(t*.8);
     for(let q=25;q<154;q+=2){
       const x=144+round(q*cos(a)/2)*2,y=42+round(q*sin(a)/2)*2;
       if(y<0||y>83)continue;
       const s=1+Math.floor(q/18);
       p(x-s,y,2*s,2,'#ffeca31e')
     }
   }
   for(let j=0;j<36;j++){
     const x=(j*91)%290+4*sin(t*2+j),y=91-((j*67+16*t)%113);
     if(Math.abs(x-144)<44)continue;
     if(j%3===0)love(x,y,j%2?'#ff6e9c':'#ffbfd4',j%2?2:3);
     else glint(x,y,j%4?'#ffd691':cream,1+round(1.6+sin(j+t*4)*1.6))
   }
   const pulse=Math.max(0,sin(t*5)),s=4,cx=144,cy=42+round(sin(t*3)*2);
   const rows=[6,8,9,10,10,10,10,9,8,7,6,5,4,3,2,1];
   for(let j=0;j<rows.length;j++){
     const y=cy+(j-8)*s,w=rows[j]*s+round(pulse*rows[j]*.6),gap=[3,2,1][j]||0;
     for(const side of [-1,1]){
       const gapPx=gap*s,x=side<0?cx-w:cx+gapPx,width=w-gapPx;
       p(x-4,y-3,width+8,s+8,'#930d5d')
     }
   }
   for(let j=0;j<rows.length;j++){
     const y=cy+(j-8)*s,w=rows[j]*s+round(pulse*rows[j]*.6),gap=[3,2,1][j]||0;
     for(const side of [-1,1]){
       const gapPx=gap*s,x=side<0?cx-w:cx+gapPx,width=w-gapPx;
       p(x,y,width,s,'#fff5c8');
       if(j===0||j===15)continue;
       const border=side<0?s:gap?s:0;
       p(x+border,y,width-s-(gap?s:0),s,j<5?'#ff788e':j<9?'#ff3069':j<12?'#ef165d':'#bd124f');
     }
   }
   p(cx-7*s,cy-6*s,3*s,s,'#fffbf3');p(cx-8*s,cy-5*s,s,2*s,'#fffbf3');
   p(cx-7*s,cy-5*s,s,s,'#fffbf3');p(cx-8*s,cy-2*s,s,s,'#ffbbc9');
   glint(cx+7*s,cy-5*s,'#fffec2',5+round(2*sin(t*5)));
   glint(cx+7*s-8,cy-5*s+7,cream,2)
 }
 function scene(c,kind,t=0,step=0){
   c.save();const b=brush(c);
   if(kind==='heart')heartScene(b,t);
   else jail(c,b,t,step);
   c.restore()
 }
 w.TNLocals=Object.freeze({draw,scene})
})(window);
