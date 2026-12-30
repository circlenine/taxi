// Inside the riverside neighbourhood. No remote resources or save state.
(function(w){
 'use strict';
 const {round:R,floor:F,sin:S,cos:C,abs:A}=Math;
 const ink='#1c1932',wood='#6d3741',cream='#fff1c7',gold='#ffbb57',hot='#f25d60',ice='#85e8db';
 function pens(c){
   let seed=73377;
   function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return F(seed*n/4294967296)}
   function b(x,y,l,h,k){c.fillStyle=k;c.fillRect(R(x),R(y),R(l),R(h))}
   function h(x,y,r,l,k){b(x-r,y,2*r+1,l,k)}
   function l(x,y,u,v,k,w=1){
     const n=Math.max(1,Math.ceil(Math.max(A(u-x),A(v-y))));
     for(let i=0;i<=n;i++)b(x+(u-x)*i/n,y+(v-y)*i/n,w,w,k)
   }
   function o(x,y,r,s,k){
     for(let j=-s;j<=s;j++)h(x,y+j,R(r*Math.sqrt(1-j*j/(s+.15)**2)),1,k)
   }
   function gl(x,y,r,k){
     const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k+'7a');g.addColorStop(1,k+'00');
     b(x-r,y-r,r*2,r*2,g)
   }
   function grad(y,end,a,d){
     let g=c.createLinearGradient(0,y,0,end);g.addColorStop(0,a);g.addColorStop(1,d);
     b(0,y,384,end-y,g)
   }
   function cross(x,y,r,k=cream){h(x,y,r,1,k);b(x,y-r,1,2*r+1,k)}
   function frame(x,y,r,d,k,z=ink){
     h(x,y,r-2,d,z);h(x,y+2,r,d-4,z);h(x,y+1,r-2,d-2,k);h(x,y+2,r-1,d-4,k)
   }
   return {b,h,l,o,gl,grad,cross,rand,frame}
 }
 // Draw after the avatar so the wheels and open cab mask the driver's feet.
 function ride(c,id,x,y,dir=1,now=0){
   if(!(id>=1&&id<=4))return;
   const {b,h,o,l,cross}=pens(c),t=now*.001;
   c.save();c.translate(R(x),R(y));if(dir<0)c.scale(-1,1);
   o(0,-1,16,1,'#090a2577');
   function wheel(x,r){
     o(x,-r-1,r+1,r+1,ink);o(x,-r-1,r-1,r-1,'#b0c8d0');
     o(x,-r-1,r-2,r-2,'#36445b');b(x,-r-1,1,1,cream);
     b(x+R(C(t*8)*(r-1)),-r-1+R(S(t*8)*(r-1)),1,1,cream)
   }
   if(id===1){
     wheel(-11,5);wheel(11,5);
     l(-11,-6,-1,-5,gold);l(-11,-6,-4,-12,gold);l(-4,-12,7,-12,gold,2);
     l(-4,-12,-1,-5,hot,2);l(-1,-5,7,-11,gold);l(11,-6,6,-16,cream);
     b(4,-17,5,2,ink);b(-7,-13,6,2,ink);
     o(0,-5,2,2,ink);l(-1,-5,C(t*8)*3,S(t*8)*3-5,cream)
   }else if(id===2){
     wheel(-10,4);wheel(10,4);b(-13,-10,24,6,ink);
     b(-14,-10,13,5,'#cc393f');b(-13,-11,11,3,hot);b(-13,-10,8,1,cream);
     b(-11,-13,11,2,ink);b(-2,-6,10,1,hot);
     l(6,-6,10,-15,'#ca4056',4);b(5,-17,8,3,ink);
     b(10,-16,4,3,gold);b(12,-15,2,2,cream);b(-15,-10,2,3,gold)
   }else{
     const taxi=id===4,body=taxi?'#c97523':'#2b88b6',shine=taxi?'#ffcb54':'#62dae4';
     b(-15,-12,29,9,ink);b(-17,-10,35,6,ink);
     b(-13,-17,21,7,ink);l(7,-16,12,-11,ink,2);
     b(-12,-16,5,5,'#7390af');b(6,-15,2,4,ice);l(7,-14,10,-11,'#8eb7c8');
     b(-14,-12,28,7,body);b(-16,-9,33,4,body);b(-14,-12,24,2,shine);
     b(-16,-9,32,1,cream);b(-1,-11,1,6,ink);b(1,-10,3,1,ink);
     b(-16,-8,3,2,hot);b(14,-8,3,2,cream);b(15,-6,3,1,ice);
     if(taxi){b(-13,-20,7,3,cream);b(-12,-19,5,2,gold);if(S(t*3)>.25)cross(12,-11,2,cream)}
     wheel(-10,3);wheel(10,3)
   }
   c.restore()
 }
 function lounge(c){
   const {b,h,o,l,frame,rand,gl,grad}=pens(c);
   grad(0,136,'#211931','#642545');grad(136,216,'#471933','#752c43');
   // Aubergine wallpaper, woven diamond carpet, inlaid wood dado.
   for(let y=0;y<99;y+=14)for(let x=y%28?0:9;x<384;x+=18){
     for(let k=-4;k<=4;k++)h(x,y+k,4-A(k),1,'#b94a6249');
     h(x,y,1,1,'#d4655c55')
   }
   for(let x=0;x<384;x+=12){
     b(x,99,11,35,'#3b1a32');b(x+1,101,9,32,'#773040');b(x+2,102,8,30,'#461d2f')
   }
   for(let y=138;y<228;y+=14)for(let x=y%28===12?0:13;x<398;x+=26){
     for(let s of [-1,1]){l(x,y,x+s*13,y+7,'#ffc27042');l(x,y+14,x+s*13,y+7,'#ffc27042')}
     h(x,y+7,2,1,'#cc7b555e');b(x,y+5,1,5,'#cc7b555e')
   }
   for(let y of [6,12,94,97,134,138]){b(0,y,384,2,'#b77645');b(0,y,384,1,'#f3bc69')}
   for(let x of [6,130,254,378]){
     h(x,0,7,138,ink);h(x,0,5,135,wood);h(x,0,4,135,'#d98547');
     for(let i=-4;i<5;i+=3)b(x+i,0,1,135,'#854143');
     for(let y of [9,16,83,123,131]){h(x,y,9,4,ink);h(x,y,8,3,gold);h(x,y+1,6,2,'#98603a')}
     h(x,52,6,23,ink);h(x,53,5,21,gold);h(x,55,3,17,cream);gl(x,61,28,'#ff9339')
   }
   for(let j=0;j<3;j++){
     const x=69+123*j;
     // Velvet swags over the three displays.
     for(let u=-53;u<=53;u++){
       const v=R(17+9*C(u*.031)+7*C(u*.13));
       b(x+u,0,1,v+4,ink);b(x+u,0,1,v+2,gold);
       b(x+u,0,1,v,['#932141','#b3304b','#76213b'][F(A(u)/5)%3]);
       if(u%9===0)h(x+u,v+4,1,3,gold)
     }
     frame(x,32,32,54,gold,wood);frame(x,35,29,48,ink,'#d08347');
     h(x,36,26,45,['#273053','#25524b','#502145'][j]);
     for(let i=-23;i<24;i+=6)l(x,62,x+i,40,'#ffbc7c30');
     if(!j){
       // A chess king.
       h(x,41,1,9,gold);h(x,44,4,2,gold);h(x,51,8,5,cream);
       h(x,56,6,2,gold);h(x,58,4,10,cream);h(x,67,6,4,gold);
       h(x,69,8,3,cream);h(x,73,10,3,gold)
     }else if(j===1){
       frame(x,41,12,35,'#e49c4d');frame(x,41,12,32,cream);
       for(const dx of [-5,5])for(const dy of [50,63]){
         o(x+dx,dy,4,4,'#165d59');o(x+dx,dy,2,2,cream);o(x+dx,dy,1,1,hot)
       }
       o(x,56,3,3,'#c12a49');b(x,55,1,3,cream)
     }else{
       frame(x-4,44,11,30,'#e6cc9a');frame(x+5,47,11,30,cream);
       for(let y=0;y<13;y++)h(x+5,55+y,6-A(y-6),1,'#e23847');
       b(x-3,51,2,3,hot);b(x+12,69,2,3,hot)
     }
     for(const s of [-1,1]){
       const a=x+s*42;
       h(a,63,7,23,wood);h(a,65,4,17,gold);h(a,65,2,17,cream);
       h(a,83,8,3,'#ef9556');gl(a,73,16,'#ffbd5c')
     }
     o(x,145,57,8,'#140d28ab');
     for(let u of [-38,38]){h(x+u,127,5,19,ink);h(x+u,130,3,12,'#c87844');h(x+u,142,5,3,gold)}
     frame(x,99,49,41,wood);frame(x,96,50,40,'#b76c40');
     h(x,128,47,2,gold);h(x,134,47,2,'#772337');
     for(let y=0;y<38;y++){
       const r=48-F(Math.max(0,13-y)*.8)-F(Math.max(0,y-31)*1.5);
       h(x,89+y,r+3,1,ink);h(x,89+y,r+1,1,gold);h(x,89+y,r-2,1,'#764237')
     }
     for(let y=0;y<32;y++){
       const r=44-F(Math.max(0,12-y)*.86)-F(Math.max(0,y-27)*1.56);
       h(x,91+y,r,1,'#105948');h(x,91+y,r-2,1,'#197a5c')
     }
     h(x,91,32,1,'#71d595');h(x,123,39,1,'#81eeb3');
     if(j===0){
       for(let u=0;u<8;u++)for(let v=0;v<8;v++)b(x-24+u*6,95+v*3,6,3,(u+v)%2?ink:'#e6b879');
       for(let i=0;i<16;i++){
         const px=x-21+i%8*6,py=i<8?116:98,k=i<8?cream:'#30243e';
         h(px,py,2,1,k);h(px,py-3,1,3,k);b(px,py-4,1,1,gold)
       }
     }else if(j===1){
       for(let v of [95,112])for(let i=0;i<13;i++){
         b(x-32+i*5,v,4,8,ink);b(x-32+i*5,v,4,6,cream);b(x-31+i*5,v+1,2,3,i%2?hot:'#377c74')
       }
       for(let i=0;i<3;i++){b(x-8+i*6,104,5,6,cream);b(x-7+i*6,105,2,2,['#327087',hot,'#398755'][i])}
     }else{
       for(let i=0;i<6;i++){
         const u=x-25+i*9,v=98+A(i-3);
         b(u,v,13,18,ink);b(u+1,v+1,11,16,cream);
         o(u+5,v+5,2,2,i%2?ink:hot);b(u+4,v+10,3,3,i%2?hot:ink)
       }
     }
     frame(x,123,35,21,'#26172e',gold);
     c.fillStyle=cream;c.font='bold 14px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
     c.textAlign='center';c.textBaseline='middle';c.fillText(['チェス','麻雀','大富豪'][j],x,133)
   }
 }
 function apartment(c,level,phase){
   const {b,h,o,l,gl,grad,cross,frame,rand}=pens(c);
   const tone=['','#774546','#62404b','#564263','#34355b','#302d50'][level];
   const trim=['','#da9152','#f19f61','#ffa782','#71cdd9','#ffbf58'][level];
   grad(0,130,tone,level<4?'#df925a':'#51446d');
   for(let x=0;x<384;x+=17)b(x,0,1,121,'#140a2a3b');
   for(let y of [5,10,113,121]){b(0,y,384,4,ink);b(0,y,384,1,trim)}
   for(const x of [8,93,284,376]){h(x,0,4,128,ink);h(x-1,0,2,128,wood)}
   if(level<3){
     b(0,125,384,91,'#3e5b4d');
     for(let i=0;i<2;i++)for(let j=0;j<4;j++){
       const x=98*j-4,y=125+i*46;
       b(x,y,94,45,i===j?'#dca966':'#d3ab70');
       for(let u=0;u<44;u+=3)b(x,y+u,94,1,'#ac735e7f');
       b(x+1,y,1,45,'#fcda89')
     }
   }else{
     grad(124,216,level===5?'#303850':'#74434b',level===5?'#635573':'#a06556');
     for(let j=0;j<10;j++){
       b(0,124+j*10,384,1,'#28173884');b(0,125+j*10,384,1,'#ffc8943d');
       for(let x=j%2*30;x<384;x+=60)b(x,125+j*10,1,10,'#31203c5e')
     }
     for(let i=0;i<160;i++)b(rand(384),127+rand(88),rand(23)+2,1,'#fdb67720')
   }
   // The view widens from a small window to a panoramic wall as the home grows.
   const r=[0,41,64,82,121,170][level],top=level>=4?8:22,base=level>=4?116:87;
   c.save();c.beginPath();c.rect(192-r,top,r*2,base-top);c.clip();
   grad(top,base,['#3f98d7','#6852ac','#101b42'][phase],['#ffe99f','#fe9563','#bf5990'][phase]);
   o(218,phase===1?51:40,9,9,cream);gl(218,phase===1?51:40,23,'#f4df8b');
   if(phase===2)for(let j=0;j<80;j++)b(rand(384),rand(56),1,1,cream);
   for(let j=0;j<2;j++)for(let x=0;x<384;){
     const y=base-13-rand(27)-9*(1-j),k=j?'#293254':'#514678';
     const d=rand(15)+9;b(x,y,d,base-y,k);b(x,y,2,base-y,'#9781b953');
     b(x,y,d,1,phase?hot:'#bdedf3');b(x+3,y-4,3,4,k);
     for(let u=4;u<d-2;u+=4)for(let v=y+4;v<base;v+=5)b(x+u,v,2,2,rand(4)?[gold,ice,'#ff9090'][rand(3)]:'#914e6b');
     x+=d+rand(3)
   }
   if(level>=4){
     const x=151;
     for(const s of [-1,1])l(x+2*s,41,x+9*s,110,ink,3);
     for(let j=0;j<8;j++)l(x-3-j,46+j*8,x+4+j,54+j*8,hot);
     h(x,14,1,34,ink);h(x,17,0,24,gold);h(x,32,9,14,ink);
     for(const y of [31,35,40,45])h(x,y,8,2,hot);
     for(let i=-5;i<7;i+=4)b(x+i,37,3,2,cream);
     for(let i=0;i<3;i++)l(115+i*66,top,78+i*66,base,'#ffffff11',8)
   }
   c.restore();
   for(const y of [top-4,base]){h(192,y,r+5,5,ink);h(192,y,r+5,1,trim)}
   for(let i=-r;i<=r;i+=r/2){h(192+i,top,2,base-top,ink);b(192+i,top,1,base-top,tone)}
   for(const s of [-1,1]){
     const x=192+s*r;
     if(level>=2){
       for(let j=0;j<base-top+13;j++){
         const d=R(12+5*C(j*.076));
         h(x,top-2+j,d,1,level<4?'#823b4c':'#3c3264');
         for(let a=-d+2;a<d;a+=5)b(x+a,top-2+j,2,1,'#db8d9e7a')
       }
       h(x,top+42,9,3,trim)
     }
   }
   if(level<4){
     // Paper lantern and a framed view of the volcano.
     b(112,0,2,28,ink);h(113,25,8,3,ink);o(113,39,10,12,cream);h(113,50,7,3,ink);
     for(let y=30;y<50;y+=4)h(113,y,8,1,'#e88c56');gl(113,39,29,gold);
     frame(51,24,29,45,trim);frame(51,27,26,39,'#61a5bb');
     o(62,40,7,7,hot);
     for(let j=0;j<24;j++)h(47,j+40,j,1,j<7?cream:'#574778');
     h(51,59,25,5,'#32637b');h(51,61,20,1,ice);
     if(level>=2){
       frame(331,22,32,65,wood);
       for(let j=0;j<3;j++){
         h(331,25+j*20,29,18,ink);
         for(let u=0;u<10;u++){
           const v=9+rand(8),x=303+u*6;b(x,43+20*j-v,5,v,[trim,'#54958e',hot,'#d4ad67'][rand(4)]);b(x,40+j*20,5,1,cream)
         }
       }
     }
   }
   // Upgraded corner media centre.
   if(level>=3){
     frame(53,74,43,46,ink);frame(53,76,41,42,'#245579');
     for(let i=0;i<52;i++)b(rand(79)+13,78+rand(36),2,1,ice);
     for(let i=0;i<36;i++)h(54+i%4,110-i,6+F(6*S(i*.2)),1,'#458aaf82');
     o(50,95,9,9,'#4dc5b0');o(47,94,9,9,'#195383');
     for(let j=0;j<3;j++)h(34+18*j,106,6,2,'#8baac6');
     h(53,116,40,1,trim);h(53,120,48,6,ink);h(53,122,46,2,trim);
     if(level===5){
       for(let i=0;i<3;i++){
         const x=299+i*25;
         b(x,1,1,30+i%2*9,gold);o(x,31+i%2*9,7,8,cream);gl(x,31+i%2*9,22,'#ffac65')
       }
     }
   }
   function plant(x,y){
     h(x,y-17,8,15,ink);h(x,y-17,7,14,'#a64143');h(x,y-18,10,4,trim);
     for(let i=-3;i<=3;i++){
       const u=x+i*4,v=y-37+2*A(i);l(x,y-18,u,v,'#19324b',2);o(u,v,5,7,'#17524a');
       o(u-1,v-2,4,5,'#418861');b(u-2,v-4,2,4,'#80c05f')
     }
   }
   plant(level>2?116:14,139);
   if(level>=4)plant(369,119);
   // A folded quilt grows into a deep sofa with patterned cushions.
   const fabric=['','#ae4c47','#4b8294','#317473','#624484','#a73c58'][level];
   const a=level<=2?53:191,y=level===1?118:level<3?102:97;
   o(a,143,54,5,'#311b3e6e');frame(a,y,47,144-y,wood);
   frame(a,y+2,45,141-y,fabric);h(a,y+4,42,1,trim);
   for(let j=0;j<3;j++)frame(a-28+j*28,122,14,14,fabric);
   for(const s of [-1,1]){
     const x=a+s*43;
     if(level>=2){
       frame(x,115,7,26,fabric);h(x,117,5,1,trim);
       frame(x-s*13,107,8,15,s===1?trim:cream);cross(x-s*13,114,3,hot)
     }else if(s<0)frame(x+10,121,10,13,cream);
   }
   if(level>=2){
     o(192,172,80,23,'#291b3977');o(192,169,79,22,trim);o(192,169,76,21,fabric);
     o(192,169,71,19,trim);o(192,169,70,18,level===5?'#672847':fabric);
     for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++)h(192+i*17,169+j,4-A(j),1,'#ffde9f6b')
   }
   if(level<3){
     h(183,130,30,13,wood);h(183,123,32,11,ink);h(183,124,31,8,'#c47543');
     h(185,123,15,4,cream);o(181,120,4,3,hot);o(189,120,4,4,gold);
     b(163,118,7,7,ice);b(164,117,5,1,cream)
   }
   o(311,141,44,8,'#11162b93');frame(311,131,42,15,ink);h(311,133,39,3,trim);h(311,140,36,1,'#67617a');
   if(level>=4)gl(312,120,28,trim)
 }
 let cached;
 function draw(c,{area,now=0,hour=12,room=1,vehicle=0}){
   const level=Math.min(5,Math.max(1,F(room)||1)),phase=hour<5||hour>=19?2:hour<7||hour>=16?1:0;
   const casino=area==='casino',key=casino?'lounge':level*3+phase,fn=casino?lounge:apartment;
   c.save();c.imageSmoothingEnabled=false;
   if(cached?.key!==key){
     const doc=c.canvas?.ownerDocument||w.document;
     const image=doc?.createElement?doc.createElement('canvas'):typeof OffscreenCanvas==='function'?new OffscreenCanvas(384,216):null;
     if(image){
       image.width=384;image.height=216;const ctx=image.getContext('2d');
       if(ctx){fn(ctx,level,phase);cached={key,image}}
     }
   }
   if(cached?.key===key)c.drawImage(cached.image,0,0);else fn(c,level,phase);
   const {b,h,o,cross,gl}=pens(c),t=now*.001;
   if(casino){
     for(let j=0;j<3;j++){
       const x=69+j*123;
       gl(x,58,26+R(S(t*2+j)*6),'#ffba54');
       for(let i=0;i<5;i++){
         const p=t*2+i*5+j;
         if(S(p)>.3)cross(x-43+22*i,37+R(C(i*3+j)*13),S(p)>.8?2:1,cream)
       }
       for(let i=-4;i<=4;i++)b(x+i*10,146,2,2,S(t*4+i)>.15?gold:wood)
     }
   }else{
     if(vehicle){
       c.save();c.translate(311,134);c.scale(2,2);ride(c,vehicle,0,0,1,now);c.restore()
     }else{
       for(const x of [300,323]){o(x,128,9,4,ink);o(x,126,9,3,'#ad6847');b(x-7,120,8,7,wood);b(x-7,120,8,1,gold)}
     }
     if(level>=3){
       const x=20+F(t*10%63),y=90+R(S(t*3)*5);
       o(x,y,5,2,gold);b(x+2,y-1,1,1,ink);b(x-6,y-2,2,4,hot);
       for(let i=0;i<4;i++)b(79+S(t*3+i)*3,110-F((t*8+i*7)%28),1,2,ice)
     }
     if(level>=4){if(S(t*3)>0)cross(151,13,1,hot);gl(151,33,15,hot)}
     for(let i=0;i<11;i++){const x=F(138+i*11+S(t+i)*7),y=18+F((i*29+t*4)%84);b(x,y,1,1,'#ffebb89c')}
   }
   c.restore()
 }
 w.TNInteriors=Object.freeze({draw,ride})
})(window);
