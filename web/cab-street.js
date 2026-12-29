// Osaka night shift. All geometry is in metres, including the four
// approaches to a junction. The outer player supplies the driving clock.
window.TNCabStreet=function cabStreet(root){
 'use strict';
 let stage;
 const surfaces=new Set();
 function release(){
   stage=null;
   for(const a of surfaces){a.width=1;a.height=1}
   surfaces.clear()
 }
 // Starting the slot or checking the challenge rules requires no textures.
 return {
  release,
  background(c,m){if(!stage)stage=build();stage.background(c,m)},
  cockpit(c,m){if(!stage)stage=build();stage.cockpit(c,m)}
 };
 function build(){
 const W=1280,H=720,sky=293,F=745,eye=1.48,A=4.35,L=30.5,B=(L-2*A)/4;
 const PI=Math.PI,{sin,cos,abs,min,max,floor,ceil}=Math;
 const clip=x=>max(0,min(1,x)),smooth=t=>clip(t)**2*(3-2*clip(t)),wrap=(a,b)=>(a%b+b)%b;
 const font='"Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif',serif='"Hiragino Mincho ProN","Noto Serif CJK JP",serif';
 let seq=395449;
 function rand(){seq=(Math.imul(seq,1664525)+1013904223)>>>0;return seq/4294967296}
 function panel(w,h,paint){
   const a=root.document.createElement('canvas');a.width=w;a.height=h;
   surfaces.add(a);
   const g=a.getContext('2d');
   if(!g||g.isContextLost?.())throw Error('背景を描画できません');
   paint(g,w,h);
   // Flush deferred paints once in offline renders. The browser keeps
   // its normal accelerated texture and does not read pixels back.
   if(a.toBuffer&&g.getImageData){const p=g.getImageData(0,0,w,h);g.putImageData(p,0,0)}
   return a
 }
 function stops(g,col){col.forEach((s,i)=>g.addColorStop(i/(col.length-1),s));return g}
 function grad(g,x,y,X,Y,...cs){return stops(g.createLinearGradient(x,y,X,Y),cs)}
 function vert(g,y,Y,...cs){return grad(g,0,y,0,Y,...cs)}
 function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function poly(g,c,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.closePath();g.fillStyle=c;g.fill()}
 function pen(g,col,w,...p){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.stroke()}
 function oval(g,col,x,y,rx,ry){g.beginPath();g.ellipse(x,y,rx,ry,0,0,PI*2);g.fillStyle=col;g.fill()}
 function ring(g,col,w,x,y,r,a=0,b=2*PI){g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 function round(g,col,x,y,w,h,r){g.fillStyle=col;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
 function txt(g,s,x,y,n,color,width,f=font,weight=800){
   g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+n+'px '+f;g.fillStyle=color;g.fillText(s,x,y,width)
 }
 function mist(g,col,x,y,r){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');rect(g,q,x-r,y-r,2*r,2*r)}
 // Repeatedly visited corners use the same signs and openings.
 const stores=[
   ['餃子','赤ちょうちん','#ff412e','#ffb572','手包み','酒'],
   ['夜光','ナイトラウンジ','#ad62ff','#e38dc8','LOUNGE','宵'],
   ['炭火焼','鳥いち','#ff7b27','#ffd896','串焼き','鳥'],
   ['珈琲','アオイ珈琲店','#2edbcc','#87d6bc','COFFEE','豆'],
   ['大衆酒場','福の家','#fa285d','#ff925c','立ち呑み','福'],
   ['寿司','くろしお','#388dff','#eac197','江戸前','鮨'],
   ['串かつ','浪花本店','#ffa22e','#ffcc74','揚げたて','串'],
   ['酒と肴','道頓堀小路','#fc457f','#ebc480','海鮮','肴'],
   ['遊戯場','レトロゲーム','#39caff','#b988ff','ARCADE','遊'],
   ['中華そば','一番軒','#ed3433','#fabb64','自家製麺','麺'],
   ['月灯り','ジャズバー','#6f79ff','#ff8cd5','JAZZ','月'],
   ['おでん','浪速横丁','#ff6447','#ffcca1','のれん街','熱']
 ];
 const shops=[],signs=[],boards=[],lights=[];
 function neon(g,s,x,y,n,col,width,f){
   g.shadowColor=col;g.shadowBlur=n*.32;txt(g,s,x,y,n,'#fffafd',width,f);
   g.shadowBlur=0
 }
 function shop(i){
   if(shops[i])return shops[i];
   const [name,long,col,bulb,sub,kanji]=stores[i];
   const modern=[1,3,8,10].includes(i);
   let code=150120+37*i;const r=()=>{code=(Math.imul(code,1664525)+1013904223)>>>0;return code/4294967296};
   const data=panel(328,696,(g,w,h)=>{
     rect(g,grad(g,0,0,w,0,'#0a1120','#26344b','#152034','#0d1929'),0,0,w,h);
     for(let x=3;x<w;x+=19)rect(g,'#02081355',x,0,1,h);
     for(let y=1;y<h;y+=12)rect(g,'#10141f8a',0,y,w,1);
     for(let j=0;j<3;j++){
       const y=42+j*145;
       const num=3+(i+j)%3,d=272/num;
       rect(g,'#020715',20,y-4,286,89);
       for(let a=0;a<num;a++){
         const x=27+a*d,lamp=r(),light=lamp>.68?'#ffce85':lamp>.51?bulb:lamp>.27?'#5c85ab':'#213149';
         rect(g,vert(g,y,y+76,light,light+'88','#0a1122'),x,y,d-6,76);
         rect(g,'#080d2085',x,y,d-6,9);
         for(let k=0;k<6;k++)rect(g,'#07091a55',x,y+8*k,d-6,2);
         for(let k=0;k<5;k++)rect(g,'#07091a55',x+Math.floor(r()*(d-20)),y+16,4+r()*6,60);
         rect(g,'#060917',x+d*.43,y,3,76);rect(g,'#131323',x,y+39,d-6,3);
         if(lamp>.65)rect(g,'#fffae6',x+7,y+6,d-21,3)
       }
       rect(g,'#4f5971',6,y+85,312,3);rect(g,'#060811',4,y+88,318,10);
       if(j!==2&&(i+j)%2){
         rect(g,'#292f3f',4,y+60,318,4);
         for(let k=0;k<22;k++)rect(g,'#0b1422',8+k*14,y+63,3,22)
       }
       if(j===1){
         rect(g,vert(g,y+75,y+121,'#3a4555','#070c12'),214,y+73,88,46);
         oval(g,'#111723',244,y+95,20,18);ring(g,'#78839c99',2,244,95+y,17);
         for(let b=0;b<8;b++)rect(g,'#7f859855',220,y+77+5*b,75,1)
       }
       rect(g,'#10121a',8,y-14,9,135);rect(g,'#747782',10,y-14,2,135)
     }
     rect(g,'#02060d',0,457,w,240);
     const warm=vert(g,487,686,bulb,bulb+'ae','#3f3238','#120f21');
     for(let k=0;k<5;k++){
       const x=15+k*61;rect(g,warm,x,511,56,161);
       for(let a=0;a<18;a++)rect(g,'#432f3b55',x,529+a*7,57,1);
       for(let b=0;b<11;b++)rect(g,b%3?'#2416208c':'#8c60528d',x+r()*43,596+r()*39,3+r()*6,11+r()*14);
       if(i%3!==2){
         for(let u=0;u<2;u++)for(let v=0;v<6;v++){
           const ht=10+floor(7*r()),px=x+v*9+1,py=619-u*23;
           rect(g,'#3e2831b8',px,py-ht,6,ht);
           rect(g,'#442635bd',px+2,py-ht-4,2,5);
           rect(g,'#fae0c370',px,py-ht*.7,6,5)
         }
       }
       if(i%4===0||k===0){
         rect(g,'#17111dd5',x,607,56,57);
         for(let slat=0;slat<7;slat++)rect(g,'#91634144',x+slat*8,607,4,57)
       }
       if(k===i%5||k===(i+1)%5){
         rect(g,'#f8deb4c9',x+5,539,19,45);
         for(let line=0;line<6;line++)rect(g,line%3?'#34303a':'#ea4e2d',x+8,542+7*line,12,3)
       }
       rect(g,'#331d1b',x,622,56,5);rect(g,'#130f19',x,644,56,13);
       rect(g,'#ffffff85',x,517,1,150);rect(g,col+'68',x+8,531,2,119);
       rect(g,modern?'#031327':'#31191c',x+26,511,4,173)
     }
     rect(g,'#0c0b12',0,671,w,5);rect(g,bulb+'8e',12,676,300,2);
     rect(g,'#0d1724',0,679,w,17);rect(g,'#9496a2',18,681,293,3);rect(g,'#43434f',8,689,306,4);
     if(!modern){
       for(let k=0;k<6;k++){
         const x=19+k*48;
         rect(g,vert(g,521,573,col+'ea','#351b27'),x,520,46,55);
         rect(g,'#05051955',x+8,520,4,55);rect(g,'#ffffff58',x,568,46,2);
         if(k===1||k===4)txt(g,kanji,x+22,545,31,'#fff1dd',34,serif)
       }
       for(const x of [24,289]){
         rect(g,'#181125',x-2,505,4,105);
         oval(g,'#d93d2d',x,570,18,35);
         mist(g,'#ffc579b0',x,571,45);
         for(let j=0;j<9;j++)rect(g,'#892b2499',x-15,545+6*j,30,1);
         txt(g,kanji,x,567,25,'#4c0b04',26,serif);
         rect(g,'#261629',x-12,602,24,7)
       }
     }
     rect(g,'#010616',0,431,w,95);
     rect(g,grad(g,4,441,w,524,col+'84','#11131f',col+'b2'),4,437,w-8,72);
     rect(g,col,3,435,w-6,3);rect(g,'#ffe6ca',3,438,w-6,1);
     rect(g,bulb,3,510,w-6,3);rect(g,col,6,518,w-12,3);
     neon(g,long,160,471,46,bulb,296,modern?font:serif);
     for(let a=0;a<11;a++)rect(g,'#fff4b9',10+a*30,526,6,3);
     rect(g,'#050916',0,0,6,h);rect(g,'#526477',w-5,32,2,h);
     rect(g,'#070d18',0,12,w,16);rect(g,'#675d68',0,13,w,2);
     for(let t=0;t<280;t++)rect(g,'#06081826',r()*w,r()*h,.5+r()*4,1+r()*28);
     rect(g,vert(g,0,h,'#07153584','#1b16503d','#39152510'),0,0,w,h)
   });
   return shops[i]=data
 }
 function sign(i){
   if(signs[i])return signs[i];
   const [name,,col,,sub,kanji]=stores[i],modern=[1,3,8,10].includes(i),light=[2,5,7,11].includes(i),h=110+name.length*69;
   return signs[i]=panel(100,h,(g,w)=>{
     round(g,'#151629',0,0,w,h,5);rect(g,'#64606b',2,4,w-4,3);
     rect(g,light?'#fff4d3':grad(g,0,0,w,0,col+'70','#140e24','#121628',col+'58'),6,9,88,h-20);
     for(const k of [7,90]){rect(g,col,k,10,3,h-22);rect(g,'#fff8e3',k+1,10,1,h-22)}
     rect(g,col,6,10,88,3);rect(g,col,6,h-15,88,3);
     rect(g,col,12,17,76,38);
     txt(g,sub,50,34,20,'#fff9ee',69);
     for(let a=0;a<name.length;a++){
       if(light)txt(g,name[a],50,89+a*69,62,a===0?'#ad1d2c':'#221429',67,serif);
       else neon(g,name[a],50,88+a*69,62,col,69,modern?font:serif)
     }
     for(let x=19;x<90;x+=13)oval(g,light?col:'#fff6ce',x,h-28,2.5,2.5)
   })
 }
 function lantern(i){
   if(lights[i])return lights[i];
   const col=stores[i][2],lit=stores[i][3];
   return lights[i]=panel(64,104,g=>{
     round(g,col,8,12,48,81,22);
     mist(g,lit+'c4',28,53,31);
     for(let k=0;k<12;k++){
       const y=17+k*6.4,x=10+8*(abs(y-53)/37)**4;
       rect(g,'#22071757',x,y,64-2*x,1.55)
     }
     rect(g,'#200b1d',18,7,28,9);rect(g,'#200b1d',17,89,30,7);
     txt(g,stores[i][5],32,52,31,'#3e1422cc',36,serif);
     rect(g,'#ffffe73d',14,27,4,48)
   })
 }
 function board(id){
   if(boards[id])return boards[id];
   const [name,,col,bulb,sub,mark]=stores[id],vending=id===8||id===1;
   return boards[id]=panel(95,160,(g,w,h)=>{
     if(vending){
       rect(g,'#090d21',5,4,85,153);
       rect(g,vert(g,8,150,col,'#183855','#152842'),8,9,78,131);
       rect(g,'#ccf5fc',10,14,74,69);
       for(let r=0;r<3;r++)for(let j=0;j<7;j++){
         const x=j*10+13,y=18+r*22;
         rect(g,[col,bulb,'#9d3240','#d8832c','#164d6f'][(j+r)%5],x,y,7,13);
         rect(g,'#fff7da',x,y+4,7,4);
         rect(g,'#243757',x,y+14,10,3)
       }
       rect(g,'#08111b',57,90,23,17);
       rect(g,'#06f5eb',62,93,13,4);rect(g,'#071832',22,119,51,11);
       rect(g,'#0c131d',17,154,16,6);rect(g,'#0c131d',65,154,16,6);
       return
     }
     pen(g,'#060814',9,11,160,14,9,73,9,86,160);
     round(g,'#080812',3,5,83,135,6);round(g,'#645566',6,7,78,128,4);
     rect(g,vert(g,10,140,'#191628','#281522','#0c1121'),9,10,72,122);
     rect(g,col,11,11,69,26);
     txt(g,sub,45,23,17,'#fff6cf',63,serif);
     neon(g,mark,45,64,40,bulb,54,serif);
     for(let j=0;j<4;j++){
       rect(g,bulb,19,95+j*7,30-j%2*4,2.5);
       rect(g,'#f6d8c9',58,95+j*7,11,2)
     }
     for(let j=0;j<12;j++)for(const x of [12,78])oval(g,bulb,x,15+j*10,1.2,1.2)
   })
 }
 const city=panel(W,570,(g,w,h)=>{
   rect(g,vert(g,0,320,'#090e21','#182c57','#6485a9'),0,0,w,h);
   mist(g,'#965b8599',566,237,260);
   for(let i=0;i<3;i++){
     let x=-30;
     while(x<w){
       const top=40+rand()*143+i*30,width=17+rand()*46;
       rect(g,['#203355','#192645','#111b30'][i],x,top,width,305-top);
       rect(g,'#203656',x+width*.4,top-10,width*.32,10);
       if(rand()>.6){
         rect(g,'#3b4864',x+6,top-19,1,20);mist(g,'#f7333cba',x+6,top-21,7);rect(g,'#ffaf84',x+5,top-22,2,2)
       }
       for(let k=0;k<width/6-1;k++)for(let y=top+5;y<292;y+=7){
         if(rand()<.51)rect(g,['#ffd89886','#91ebff9a','#ddf6f288','#fa7a9778'][floor(rand()*4)],3+x+k*6,y,3,2)
       }
       x+=width+.1
     }
   }
   mist(g,'#5b82bbbd',640,290,167);
   rect(g,vert(g,sky,h,'#3b4867','#253148','#111a2d','#0b1427'),0,sky,w,h-sky)
 });
 const wet=panel(256,512,(g,w,h)=>{
   rect(g,grad(g,0,0,w,0,'#ffffff00','#ffffff33','#ffffff75','#ffffff21','#ffffff00'),0,0,w,h);
   for(let i=0;i<3600;i++){
     const x=rand(),y=rand(),a=1-abs(2*x-1);
     g.globalAlpha=rand()*.52*a*a;rect(g,'#ffffff',x*w-9,y*h,2+rand()*32,.16+rand()*2)
   }
   g.globalAlpha=1
 });
 const streaks={};
 function streak(color){
   if(!streaks[color])streaks[color]=panel(104,208,(g,w,h)=>{
     g.drawImage(wet,0,0,w,h);g.globalCompositeOperation='source-in';
     rect(g,vert(g,0,h,color+'00',color+'83',color,color+'64',color+'00'),0,0,w,h)
   });
   return streaks[color]
 }
 const texture=panel(768,300,(g,w,h)=>{
   for(let i=0;i<14600;i++){
     const v=rand(),x=rand()*w,y=h*v;
     g.globalAlpha=(.03+rand()*.28)*(.3+v);
     rect(g,i%4?'#02020c':'#aacbf9',x,y,1+rand()*9*v,.4+v*1.5)
   }
   for(let k=0;k<69;k++){
     let x=rand()*w,y=rand()*h;
     for(let j=0;j<12;j++){
       const nx=x+rand()*19,ny=y+rand()*5-2.5;
       pen(g,'#0a102b',.9,x,y,nx,ny);
       x=nx;y=ny
     }
   }
 });
 const glow={};
 function light(c,col,x,y,r,k=1){
   if(x+r<=0||x-r>=W||y+r<=0||y-r>=H||r<3)return;
   if(!glow[col])glow[col]=panel(64,64,g=>mist(g,col+'9f',32,32,32));
   const alpha=c.globalAlpha;c.globalAlpha=alpha*k;c.drawImage(glow[col],x-r,y-r,2*r,2*r);c.globalAlpha=alpha
 }
 const arch=panel(840,168,(g,w,h)=>{
   for(let k=0;k<2;k++){
     for(let i=0;i<11;i++)pen(g,'#52506b',4,i*79,100,i*79+39,35,i*79+78,100);
     for(const y of [34,114])rect(g,vert(g,y,y+18,'#a48a9d','#283249','#101527'),0,y,w,18);
     rect(g,k?'#ff9238':'#f0445a',0,46+k*68,w,4)
   }
   round(g,'#0a192b',172,12,496,136,20);
   round(g,'#fc765b',179,20,482,121,14);
   round(g,vert(g,23,139,'#73283d','#350d26','#11102b'),182,23,476,115,12);
   for(let i=0;i<34;i++){const x=i*14+188;oval(g,'#ffd096',x,29,2.5,2.5);oval(g,'#ffd096',x,132,2.5,2.5)}
   neon(g,'浪 花 小 路',420,79,81,'#ff4f10',431,serif);
   for(let j=0;j<2;j++)for(let i=0;i<4;i++){
     const x=21+j*689+i*36;
     rect(g,'#050815',x-1,108,3,25);oval(g,'#fe472e',x,143,13,20);mist(g,'#ffbc54b6',x,144,27);
     rect(g,'#100a21',x-8,161,16,4)
   }
 });
 const sewer=panel(168,168,g=>{
   oval(g,'#070c15',84,84,80,80);
   for(let i=0;i<48;i++){
     const a=PI*i/24;
     pen(g,'#35506e',2,84+65*cos(a),84+65*sin(a),84+38*cos(a+.13),84+38*sin(a+.13))
   }
   for(const r of [18,22,32,36,70,76,81])ring(g,r===81?'#8d8aa2':'#516a83',2,84,84,r);
   ring(g,'#95cced',1.8,84,84,77,3.4,5.7)
 });
 function background(c,m){
   const crossroad=m.game===3,t=m.time||0,d=m.distance||0;
   const cross=crossroad&&Number.isFinite(m.cross)?m.cross:0;
   const turn=crossroad&&(m.phase==='turn'||m.phase==='success'||!m.phase)?smooth(m.turn||0):0,theta=(m.dir||0)*PI*.5*turn;
   const sy=sin(theta),cy=cos(theta),vx=640+sin(t*.75)*3,vy=sky+sin(t*5.78)*.57;
   const walls=[],corners=[],rows=[];
   c.save();
   c.drawImage(city,0,0);
   const travel=wrap(-theta*(W*2/PI),W);
   if(travel>0){
     c.drawImage(city,0,0,W,sky,travel,0,W,sky);c.drawImage(city,0,0,W,sky,travel-W,0,W,sky)
   }
   function camera(angle){
     const q=cos(angle-theta),v=sin(angle-theta);
     function ground(x,z){
       const depth=q*z-v*x+cross*cy;
       const s=F/max(.25,depth);
       return {x:vx+(q*x+v*z-cross*sy)*s,y:vy+eye*s,s,depth}
     }
     return ground
   }
   function face(a,b,lo,hi,color){
     poly(c,color,a.x,a.y-hi*a.s,b.x,b.y-hi*b.s,b.x,b.y-lo*b.s,a.x,a.y-lo*a.s)
   }
   function tile(im,a,b,lo,hi){
     if(b.x<a.x){const tmp=a;a=b;b=tmp}
     const dx=b.x-a.x;
     if(dx<.35||a.x>=W||b.x<=0)return;
     const l=max(0,a.x),r=min(W,b.x),ds=(b.s-a.s)/dx;
     // Advance at equal screen intervals. Divide texture coordinates
     // by depth so vertical shutters stay straight as they pass the cab.
     const strips=min(112,max(1,ceil((r-l)/max(4.6,1/(abs(ds)*1.31+.025)))));
     let u=(l-a.x)/dx,h=a.s+u*(b.s-a.s),source=u*b.s/h*im.width;
     for(let i=0;i<strips;i++){
       const left=l+(r-l)*i/strips,right=l+(r-l)*(i+1)/strips;
       u=(right-a.x)/dx;
       const sc=a.s+(b.s-a.s)*u,z=u*b.s/sc*im.width,k=(sc+h)*.5;
       c.drawImage(im,source,0,max(.025,z-source),im.height,left-.4,vy+(eye-hi)*k,right-left+.81,(hi-lo)*k);
       h=sc;source=z
     }
   }
   function groundQuad(q,x1,x2,z1,z2,col){
     const a=q(x1,z1),b=q(x2,z1),d0=q(x2,z2),e=q(x1,z2);
     if(max(a.depth,b.depth,d0.depth,e.depth)<.8)return;
     poly(c,col,a.x,a.y,b.x,b.y,d0.x,d0.y,e.x,e.y)
   }
   function stripe(q,z,len){
     for(const s of [-1,1]){
       groundQuad(q,s*2.82,s*2.94,z,z+len,'#cbddefa6');
       groundQuad(q,s*3.05,s*4.37,z,z+len,'#4b5264');
       groundQuad(q,s*3.05,s*3.12,z,z+len,'#93a7bd');
       groundQuad(q,s*3.15,s*3.19,z,z+len,'#18162885');
       groundQuad(q,s*3.42,s*3.49,z,z+len,'#252f4a85')
     }
   }
   function street(q,z,n,index,branch){
     stripe(q,z,n*B);
     for(let i=0;i<n;i++)for(const s of [-1,1]){
       const x=A*s,zz=z+i*B;
       const a=q(x,zz),b=q(x,zz+B+.01),node=q(x*.829,zz+.39);
       if(max(a.depth,b.depth)<.1||min(a.x,b.x,node.x)>1510||max(a.x,b.x,node.x)<-230)continue;
       const id=wrap((i+index)*5+(s===-1?4:9)+branch,stores.length);
       const col=stores[id][2],bulb=stores[id][3];
       walls.push({a,b,q,x,s,z:zz,id,col,bulb,depth:(a.depth+b.depth)/2});
       corners.push({a,b,q,s,z:zz,id,col,bulb,node,i:i+index,depth:node.depth});
       const foot=q(s*2.72,zz+1.4);
       if(foot.depth>1&&foot.depth<44&&foot.x>-175&&foot.x<1455){
         const w=min(360,foot.s*2.7),h=min(730,foot.s*6);
         c.save();c.globalAlpha=.93;
         c.drawImage(streak(col),foot.x-w*.5,foot.y-h*.12,w,h);
         if(foot.depth<25)c.drawImage(streak(bulb),foot.x-w*.24,foot.y-h*.08,w*.4,h*.84);
         c.restore()
       }
       if(a.depth>0&&a.depth<32){
         const m1=q(s*3.05,zz),m2=q(s*4.37,zz);
         pen(c,'#24293eb5',min(3,a.s*.02),m1.x,m1.y,m2.x,m2.y)
       }
       if(s===1&&wrap(i+index,crossroad?3:5)===0)rows.push({q,z:zz,depth:q(0,zz).depth})
     }
   }
   const ahead=camera(0);
   if(!crossroad){
     const k=floor(d/B),z=-wrap(d,B);
     street(ahead,z,15,k,m.game===2?2:0)
   }else{
     const ix=Math.round((d+cross)/L)*4;
     street(ahead,A-L,4,ix-4,0);
     street(ahead,A,14,ix,0);
     for(const s of [-1,1])street(camera(s*PI/2),A,11,ix,0);
     for(const angle of [0,PI*.5,-PI*.5,PI]){
       const q=camera(angle);
       for(let i=0;i<10;i++){
         const x=i*.57-2.72;
         groundQuad(q,x,x+.34,3.25,4.68,'#dce0ddac')
       }
       groundQuad(q,-2.8,2.8,5.07,5.25,'#e6f4ffbb')
     }
   }
   const man=wrap(14-d,17.85),ms=F/max(man,1);
   if(man>3&&!theta)c.drawImage(sewer,vx-1.19*ms,vy+(eye-.58*ms/F)*ms,.77*ms,.77*ms*eye/man);
   c.save();
   c.globalAlpha=.7;
   const dt=wrap(d*17,300);
   for(let y=sky+dt-300;y<562;y+=300){
     const h=min(300,y+300-sky);
     if(h>0)c.drawImage(texture,0,300-h,768,h,0,y+300-h,1280,h)
   }
   c.restore();
   for(const x of [340,940])light(c,'#aaccff',x,584,308,.21);
   walls.sort((a,b)=>b.depth-a.depth);
   for(const b of walls){
     const {a,q,x,s,z,id,col}=b,far=b.b;
     const roof=11.5+(id%4)*1.38;
     if(roof>11.5){
       face(a,far,11.5,roof,'#0c1529');
       for(let k=12;k<roof;k+=1.45)face(a,far,k,k+.29,'#38445e')
     }
     tile(shop(id),a,far,0,11.55);
     if(b.depth>29)continue;
     // Project the cloth awning and lamp housings separately from the wall.
     const e=q(x-s*.62,z+.06),f=q(x-s*.62,z+B-.05);
     face(e,f,2.62,2.85,col+'b8');
     face(e,f,2.58,2.64,'#271728');face(e,f,2.82,2.85,'#ffe2bfbe');
     poly(c,'#100d1acb',a.x,a.y-2.86*a.s,e.x,e.y-2.85*e.s,f.x,f.y-2.85*f.s,far.x,far.y-2.86*far.s);
     face(e,f,2.6,2.62,'#ffd8ba');
     if(b.depth<23&&id%2===1)for(let j=0;j<5;j++){
       const st=q(x-s*.22,z+.6+j*1.04),w=st.s*.24;
       c.drawImage(lantern(id),st.x-w*.76,st.y-2.23*st.s-w*1.3,w*1.52,w*2.57);
       light(c,col,st.x,st.y-2.23*st.s,w*1.33,.43)
     }
   }
   corners.sort((a,b)=>b.depth-a.depth);
   for(const line of corners){
     const {q,s,z,id,col,bulb,node:n,i}=line;
     if(n.depth<1.5||n.x>1480||n.x< -200)continue;
     const high=2.5+(id%3)*.33,tall=sign(id).height*.0101;
     const y=n.y-high*n.s;
     if(n.depth<40&&wrap(i+(s===1?1:0),3)===1){
       const p=q(s*3.15,z+.33),pt=q(s*3.15,z+B*3+.33);
       const l=p.s*.094,top=p.y-p.s*7.8;
       rect(c,'#111723',p.x-l,top,l*2,p.y-top);
       rect(c,'#6c7181',p.x-l*.86,top,l*.33,p.y-top);
       for(let j=0;j<4;j++){
         const h0=5.4+j*.54,ty=p.y-p.s*h0,uy=pt.y-pt.s*h0;
         c.strokeStyle='#0a101f';c.lineWidth=min(3,.011*p.s+.34);
         c.beginPath();c.moveTo(p.x,ty);
         c.quadraticCurveTo((p.x+pt.x)*.5,(ty+uy)*.5+p.s*(.25+.14*j),pt.x,uy);c.stroke()
       }
       for(let j=0;j<4;j++)rect(c,j%2?'#0c131e':'#d4a039',p.x-l,p.y-p.s*(.45+.11*j),l*2.12,p.s*.113);
       rect(c,'#202b3b',p.x-p.s*.22,p.y-4*p.s,p.s*.39,p.s*.44)
     }
     const w=n.s*.96;
     if(n.depth<30){
       const arm=q(s*4.34,z+.39);
       for(const h0 of [high+.2,high+tall-.15]){
         const a=arm.y-arm.s*h0;
         pen(c,'#111323',n.s*.071,n.x,n.y-h0*n.s,arm.x,a)
       }
       rect(c,'#1f2535',n.x-w*.52+3,y-tall*n.s,w,tall*n.s);
       light(c,col,n.x,y-n.s*.92,w*1.9,.77)
     }
     c.drawImage(sign(id),n.x-w*.5,y-n.s*tall,w,n.s*tall);
     if(n.depth<25)light(c,col,n.x,y-.435*n.s,w*1.08,.31);
     if(n.depth<31&&![0,3,5,9].includes(id)){
       const machine=id===8||id===1;
       const box=q(s*(machine?3.91:3.42),z+1.25+id%3*1.31),l=box.s*(machine?1.12:.66);
       if(box.depth<1||box.x< -200||box.x>1480)continue;
       oval(c,'#020515b0',box.x,box.y,l*.72,l*.13);
       c.drawImage(board(id),box.x-.5*l,box.y-l*1.72,l,l*1.72);
       light(c,machine?'#93f1ff':bulb,box.x,box.y-l*.94,l*.72,.25)
     }
   }
   for(const {q,z,depth} of rows.sort((a,b)=>b.depth-a.depth)){
     if(depth<2||depth>64)continue;
     const a=q(-4.2,z),b=q(4.2,z);
     if(min(a.depth,b.depth)<1||a.x>=W||b.x<=0)continue;
     for(let j=0;j<3;j++){
       const h0=4.3+j*.27,y=a.y-a.s*h0,yb=b.y-b.s*h0;
       c.strokeStyle='#101524';c.lineWidth=min(3.5,a.s*.012+.37);
       c.beginPath();c.moveTo(a.x,y);c.quadraticCurveTo((a.x+b.x)*.5,(y+yb)*.5+.63*a.s,b.x,yb);c.stroke()
     }
     if(!crossroad){
       tile(arch,a,b,3.37,5.03);
       const p=q(0,z);light(c,'#ff5538',p.x,p.y-p.s*4,p.s*2.5,.23)
     }else{
       for(const j of [-1,1]){
         const pole=q(3.23*j,z),head=q(1.95*j,z);
         pen(c,'#131e2e',pole.s*.064,pole.x,pole.y,pole.x,pole.y-4*pole.s,head.x,head.y-4*head.s);
         rect(c,'#162538',head.x-.5*head.s,head.y-4.23*head.s,head.s,head.s*.4);
         for(let k=-1;k<=1;k++)oval(c,k===-1?'#51f4cb':'#223341',head.x+k*.31*head.s,head.y-4.03*head.s,head.s*.115,head.s*.115);
         light(c,'#54ffda',head.x-.31*head.s,head.y-4.03*head.s,head.s*.49,.84)
       }
     }
   }
   const center=vx-F*sin(theta)/(cos(theta)+.0001);
   if(abs(center-vx)<900){
     light(c,'#7ba8ff',center,sky,236,.58);
     light(c,'#b7caff',center,sky+7,76,.77);
     light(c,'#ff957b',center-20,sky+2,24,.65)
   }
   if(crossroad&&turn>0&&abs(sy)>.58){
     const sideX=vx+F*cy/sy;
     light(c,'#7ba8ff',sideX,sky,236,.58);
     light(c,'#b7caff',sideX,sky+7,76,.77);
     light(c,'#ff957b',sideX-20,sky+2,24,.65)
   }
   rect(c,vert(c,0,560,'#06112960','#05082009','#03082406','#060e2630'),0,0,W,560);
   c.restore()
 }
 function shape(g,col,border,w,x,y,...points){
   g.beginPath();g.moveTo(x,y);
   for(const p of points){
     if(p.length===2)g.lineTo(...p);else if(p.length===4)g.quadraticCurveTo(...p);else g.bezierCurveTo(...p)
   }
   if(col){g.closePath();g.fillStyle=col;g.fill()}
   if(border){g.strokeStyle=border;g.lineWidth=w;g.stroke()}
 }
 const steel=['#1c202d','#5d7691','#ccd6df','#5d6479','#121824'];
 function gauge(g,x,y,r,count){
   oval(g,'#04060e',x,y,r+7,r+7);
   ring(g,vert(g,y-r,y+r,...steel),4,x,y,r+4);
   ring(g,'#435a75',1,x,y,r-9);
   ring(g,'#8eabc8',1.6,x,y,r,PI*.78,PI*2.23);
   ring(g,'#e93e46',4,x,y,r-4,PI*1.94,PI*2.23);
   for(let n=0;n<=40;n++){
     const a=(.78+1.45*n/40)*PI,q=cos(a),v=sin(a);
     const k=n%5===0,col=n>=32?'#ff6659':'#d2eeff';
     pen(g,col,k?2.75:1,x+(r-3)*q,y+(r-3)*v,x+(r-(k?12:7))*q,y+(r-(k?12:7))*v);
     if(k)txt(g,''+(n/5*count),x+(r-24)*q,y+(r-24)*v,13,col,26,'Arial,sans-serif')
   }
   txt(g,count===20?'km/h':'×1000 r/min',x,y+23,10,'#c3dce8',61);
   mist(g,'#49316677',x,y+16,31)
 }
 const dash=panel(W,228,(g,w,h)=>{
   shape(g,vert(g,30,h,'#36445b','#151828','#080d1b','#060914'),'#030510',3,-7,18,[88,46,221,30,456,55],[673,64,876,50,1007,47],[1064,45,1208,43,1290,26],[1290,240],[-3,240]);
   shape(g,null,'#8090ad',2,0,22,[90,52,271,38,457,61],[662,71,871,57,1007,54],[1050,52,1208,51,1290,31]);
   for(let i=0;i<2300;i++){const x=rand()*w,y=rand()*164+64;rect(g,i%2?'#8296a310':'#070b121e',x,y,2+5*rand(),1)}
   for(let k=0;k<2;k++){
     const x=65+427*k;
     round(g,'#040611',x,65,151,17,7);
     for(let i=0;i<17;i++)pen(g,'#3e475f',2,x+6+8*i,67,x+10+i*8,79)
   }
   shape(g,vert(g,17,124,'#465368','#1a2334','#050a17','#111526'),'#04050c',3,
      704,135,[751,23,820,22,955,24],[1115,24,1180,16,1255,142],[1259,208],[675,216]);
   shape(g,'#070a11','#383947',3,727,151,[772,58,815,47,968,46],[1120,45,1172,58,1221,144],[1225,220],[738,220]);
   rect(g,vert(g,161,175,...steel),0,161,w,14);
   rect(g,'#080d18',0,175,w,55);
   for(const x of [34,484,596]){
     const wide=x===34?136:107;
     round(g,'#343645',x,113,wide,95,9);round(g,'#090d17',x+2,115,wide-4,89,9);
     for(let k=0;k<8;k++)rect(g,vert(g,122+9*k,128+9*k,'#4f5971','#0e121d','#060913'),x+6,122+k*9,wide-12,6);
     round(g,vert(g,161,170,...steel),x+wide*.5-12,156,24,15,4)
   }
   round(g,'#100e19',551,104,67,49,8);
   round(g,vert(g,106,150,'#635269','#2d1c29','#1e1524'),555,107,60,44,7);
   pen(g,'#ff7667',2.5,568,142,585,112,602,142,568,142);
   gauge(g,865,137,77,1);gauge(g,1089,137,77,20);
   rect(g,'#153247',949,92,56,67);
   rect(g,'#081726',950,94,54,64);
   txt(g,'D',977,107,16,'#5ce8ca',40);txt(g,'km/h',977,149,9,'#bcdcff',49);
   for(let i=0;i<8;i++)rect(g,i<5?'#4ce8dc':'#19354b',951+7*i,166,5,5);
   // The changeover switch and illuminated super sign are embedded in
   // a single housing on the left of the instrument binnacle.
   shape(g,vert(g,61,163,'#40536c','#091525','#050c12','#222631'),'#050715',3,134,182,[147,70],[148,58,166,58],[442,65],[457,65,461,79],[473,185]);
   round(g,'#010610',162,73,286,91,11);
   round(g,'#44526a',257,79,184,78,8);
   round(g,'#07090e',259,81,180,74,6);
   for(const x of [174,242]){
     oval(g,'#434955',x,85,4,4);pen(g,'#020810',1.1,x-2,87,x+2,83)
   }
   round(g,'#1b1e27',166,95,83,63,6);
   round(g,'#060609',169,97,77,60,7)
 });
 const wheel=panel(536,520,(g,w,h)=>{
   const x=268,y=262,r=225;
   ring(g,'#050814',54,x,y,r);
   const rim=grad(g,57,69,489,475,'#14243a','#12171f','#080b13','#202033','#070c17');
   ring(g,rim,49,x,y,r);
   ring(g,vert(g,6,380,'#658098','#1d2532','#6a727e'),3.5,x,y,r+24);
   ring(g,vert(g,20,309,'#3d4557','#171d28','#222b38'),6,x,y,r-18);
   ring(g,'#080b17',2,x,y,r-15);
   ring(g,grad(g,70,220,448,30,'#383d50','#697e98','#262e40','#9a798e'),2,x,y,r+18,PI*1.05,PI*1.94);
   ring(g,'#d9edf345',2,x,y,r-20);
   for(let i=0;i<220;i++){
     const a=i*PI/110;
     ring(g,'#b9b6ba75',1.2,x,y,r-15,a,a+.015)
   }
   for(const s of [-1,1]){
     const a=PI*(s===1?1.78:1.22);
     pen(g,'#020411',3.8,x+201*cos(a),y+201*sin(a),x+248*cos(a),y+248*sin(a));
     g.save();g.translate(x,y);g.scale(s,1);
     shape(g,vert(g,-55,82,'#414857','#151c27','#101219'),'#060711',3,15,-19,[166,-42],[186,-45,207,-68],[230,-48],[208,32],[160,23,86,77,54,117],[12,88]);
     shape(g,vert(g,-16,66,...steel),null,0,36,30,[144,11],[198,-36],[188,4],[106,38],[69,71]);
     g.restore()
   }
   round(g,'#161926',151,212,234,151,55);
   round(g,vert(g,207,315,'#3b475d','#1e2635','#080f17'),161,210,216,149,50);
   ring(g,'#9ba7bb',4,268,262,28);
   txt(g,'T',268,263,36,'#d7dee9',40,serif)
 });
 const glove=panel(311,196,g=>{
   // Left wrist and knuckles, finger extended toward console.
   const shadow='#263347',mid='#8298b8',bright='#c7d4df',hot='#fff0ce';
   const p=(col,x,y,...points)=>shape(g,col,shadow,1.9,x,y,...points);
   p(vert(g,63,169,'#b2bece','#566b92','#152741'),76,149,[120,68],[158,63],[200,73,212,103],[218,115,211,121],[197,130],[190,138,183,145],[163,151],[128,169]);
   p(vert(g,30,120,'#fff2da','#c3cde0','#8696b5','#5a6890'),55,151,
     [77,125,91,112,95,94],[98,63,102,56,121,51],[175,38,193,21,211,18],
     [228,16,242,23,242,32],[243,41,236,45,219,44],[206,44,178,63,160,66],
     [166,85,174,92,165,112],[148,146,82,170],[56,157]);
   p(grad(g,120,55,193,112,'#e7ebf2','#d5dae3','#b9cbde','#7180a8','#404f70'),108,80,
     [107,62,119,54,138,54],[170,53,188,58,198,64],[208,72,213,86,212,99],
     [211,106,200,106,196,98],[187,82,178,79,166,81],[120,95]);
   p(grad(g,124,73,187,119,'#dce3ed','#e9e8e7','#a8bad1','#435274'),113,97,
     [114,77,127,68,144,74],[168,81,176,77,186,91],[194,103,196,112,191,116],
     [183,121,178,118,170,107],[154,99,130,110]);
   p(grad(g,115,87,169,142,'#d8e2ea','#b8c7db','#5d7193','#394e6e'),108,109,
     [116,89,139,96,152,101],[171,106,178,118,175,130],
     [172,138,163,133,156,123],[140,118,114,128]);
   p(grad(g,94,126,195,94,'#6d7d9a','#bac9dc','#dce3ee','#97a7c1'),97,124,
     [106,119,123,124,139,116],[157,104,176,101,187,98],[198,85,213,82,223,89],
     [228,95,221,105,211,109],[199,127,186,135,165,139],[148,139,136,155,111,158]);
   shape(g,null,'#7084a1',2,137,132,[155,119,188,117,202,101]);
   shape(g,null,'#637a97',1.5,169,49,[181,39,201,29,221,28]);
   shape(g,null,'#eff7fe',2.6,113,59,[144,44,183,34,206,20]);
   shape(g,null,'#f6e7cf',2,120,60,[128,55,135,57,144,58]);
   shape(g,null,mid,1.3,188,30,[194,36,193,39,194,41]);
   pen(g,bright,1.3,190,30,196,40);pen(g,hot,2,204,21,219,20);
   p(grad(g,51,115,120,173,'#ddecf8','#879dbf','#d7e1ee','#466283'),35,154,[76,104],[95,116,119,123,142,161],[108,194]);
   p(grad(g,35,132,122,176,'#33415d','#202e42','#091125'),0,197,[48,116],[57,109,64,112,76,119],[112,142,127,162,130,196]);
   shape(g,null,mid,1,38,137,[55,107,72,126,80,132],[104,149,112,167,120,191]);
   oval(g,shadow,79,160,8,8);oval(g,'#7487a9',78,157,4,3)
 });
 const right=panel(165,224,g=>{
   const ink='#24344d';
   const p=(col,x,y,...points)=>shape(g,col,ink,1.8,x,y,...points);
   const top=grad(g,17,31,139,146,'#ebeced','#a0b0ca','#879ebf','#465573');
   p(top,30,16,[74,18,106,41,122,66],[137,95,147,122,132,148],[92,166,74,132,62,92],[51,55,19,40,30,16]);
   for(let j=3;j>=0;j--){
     const x=12+j*8,y=6+j*19;
     p(vert(g,y,y+36,'#f0eef0','#afb9d0','#6b81a0'),x,y+3,[x+11,y-7,x+29,y,x+45,y+6],[x+60,y+14,x+67,y+27,x+81,y+45],[x+67,y+51,x+55,y+58],[x+32,y+20,x+28,y+27,x+14,y+24],[x-9,y+17,x,y+3])
   }
   p(top,36,131,[15,116,1,94,1,63],[3,47,18,44,24,57],[39,82,47,79,57,105],[81,91,97,73,118,84],[149,108,145,141,129,172],[112,194,90,185,78,169],[54,149,41,141,36,131]);
   shape(g,null,'#eff4ff',2,7,54,[20,47,22,70,33,77],[42,87,45,93,47,100]);
   shape(g,null,'#596f90',1.7,30,123,[64,161,95,137,104,107]);
   p(vert(g,138,200,'#cad9e8','#839bbc','#667e9d'),76,187,[105,180,124,153,150,141],[166,167],[96,224]);
   p(vert(g,162,220,'#34425b','#0d1b32'),80,228,[107,185,134,172,166,168],[170,232])
 });
 const rain=Array.from({length:120},()=>[rand(),rand(),rand(),rand()]);
 const glass=panel(W,570,g=>{
   rect(g,vert(g,0,553,'#050b1b99','#04142a05','#06122a01','#100c2506','#08091888'),0,0,W,563);
   rect(g,grad(g,0,0,W,0,'#07172e80','#050d1a0a','#08051b00','#030d1c06','#090d1688'),0,0,W,561);
   for(let i=0;i<3;i++){
     pen(g,'#eaf8ff0c',9-2*i,70+i*19,0,216+i*19,450);
     pen(g,'#ffe3d60d',6-2*i,1240-i*21,0,1060-i*21,443)
   }
   for(const s of [-1,1]){
     g.save();if(s===1){g.translate(W,0);g.scale(-1,1)}
     poly(g,'#0b121e',0,0,10,0,38,362,56,514,192,544,0,539);
     pen(g,'#3d4e67',4,11,0,38,362,56,514,171,538);
     pen(g,'#02060f',13,0,0,19,355,36,518,100,535);
     pen(g,'#375272',1,5,0,26,400,37,506);
     for(let j=0;j<6;j++)for(let k=0;k<29;k++){
       const x=56+j*3,y=513-k*6;oval(g,'#0003148c',x-k*.52,y,1.52-j*.2,1.52-j*.2)
     }
     g.restore()
   }
   for(let i=0;i<351;i++){
     const x=rand()*W,y=rand()*530,d=rand()*2.6;
     if(x>100&&x<1180&&y>80&&y<493&&d>1)continue;
     oval(g,'#00102766',x,y,d,d*1.4);
     oval(g,'#f1efff99',x+.14*d,y+d,d*.67,d*.34)
   }
 });
 function cockpit(c,m){
   const t=m.time||0,signName=m.sign||'回走';
   const active=!['intro','reach','ignored','board','success','hot','fail'].includes(m.phase);
   const switchTime=Number.isFinite(m.flip)?clip(m.flip/.26):1;
   const press=sin(switchTime*PI),horn=sin(clip(Number.isFinite(m.horn)?m.horn/.36:1)*PI);
   const turning=m.phase==='turn'||!m.phase?(m.dir||0)*sin(clip(m.turn||0)*PI):0;
   c.save();
   c.drawImage(glass,0,0);
   c.lineCap='round';
   for(const [a,b,d,e] of rain){
     const y=wrap(b*590+t*(125+172*e),590)-24;
     const x=wrap((a-.5)*W*(1+y*.0003)-y*.15+W/2,W);
     const h=5+15*d;
     pen(c,e>.65?'#f2f9ff4b':'#c3eaff33',.35+d*.85,x,y,x+h*(.15+(640-x)*.00026),y-h)
   }
   // A slow return stroke stays close to the bonnet.
   const u=wrap(t+1.5,4.75);
   const ang=u<1.05?sin(PI*u/1.05)**2:0;
   c.save();c.globalAlpha=(1-.66*ang)*(m.phase==='judge'&&ang>.22?.37:1);
   for(const [px,size] of [[705,.97],[1219,.87]]){
     c.save();c.translate(px,551);c.rotate(ang*1.13);c.scale(size,size);
     pen(c,'#080e1a',9,0,0,-318,-15,-398,-41);
     pen(c,'#58637a',1.8,0,-5,-316,-20,-395,-45);
     pen(c,'#0b101a',10,-602,-48,-418,-44,-174,-28);
     pen(c,'#67778c',1.5,-602,-53,-422,-50,-171,-32);
     c.restore()
   }
   c.restore();
   c.drawImage(dash,0,492);
   const speed=active?Math.round(21.6+sin(t*1.35)*1.43-abs(turning)*6):m.phase==='intro'?6:0;
   txt(c,''+speed,977,620,25,'#d1f8ff',50);
   for(const [x,v] of [[865,speed*.0596+1.05],[1089,speed/20]]){
     const a=(.78+1.45*v/8)*PI;pen(c,'#ff5836',3.4,x-11*cos(a),629-11*sin(a),x+60*cos(a),629+60*sin(a));
     oval(c,'#272f3b',x,629,6,6);ring(c,'#a3b6c7',1.35,x,629,6)
   }
   const col=signName==='空車'?'#ff4d39':signName==='実車'?'#50dded':'#76ffd4';
   c.save();
   c.shadowBlur=12;c.shadowColor=col;
   txt(c,signName,349,607,53,col,160,font,900);
   c.restore();
   for(let i=0;i<24;i++)rect(c,'#0206135b',265,574+i*2.68,168,1);
   light(c,col,344,610,102,.17+.42*press);
   const off=4*press;
   round(c,vert(c,592,646,'#a1aab8','#475365','#162031','#061019'),174,591+off,67,50-off,7);
   round(c,'#142037',177,595+off,61,39-off,5);
   round(c,col,185,600+off,45,5,2);
   light(c,col,208,602+off,42,.65);
   c.save();c.translate(-20+2*press,568+off+sin(t*2)*.53);
   c.rotate(.019*press);c.drawImage(glove,0,0);c.restore();
   light(c,col,193,602,60,.31);
   c.save();c.translate(986,732+horn*4);c.rotate(.019*sin(t*1.93)+turning*1.22);
   c.drawImage(wheel,-268,-262);c.restore();
   c.save();c.translate(986,732);c.rotate(turning*.48+.012*sin(t*1.93));c.translate(139,-188);
   c.drawImage(right,-15*horn,5*horn);c.restore();
   if(horn)light(c,'#fff0a1',1034,712,162,horn*.55);
   const blink=.17+.13*sin(t*5);
   light(c,'#42adee',222,661,194,blink);
   light(c,'#ee687f',1126,601,223,.25-blink*.55);
   c.restore()
 }
 return {background,cockpit}
 }
};
