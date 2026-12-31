// Hand-pixelled miniature cabs. All coordinates live on a 54 x 48 grid.
// The sprite is grounded between the tyres, with no background or floor.
(function(w){
 'use strict';
 const ink='#15162d',steel='#454564',paper='#fffceb',cool='#99ebff',gold='#ffbd37',lemon='#fff29a',red='#fa5750',
   orange='#ee823b',rose='#ff89b0',cream='#ffe2b1',green='#59e592',violet='#b099ff',sea='#2c9ed2';
 // Body, reflected light, side panel, pinstripe, model (sedan, wagon, tall).
 const paint=[
   ['#293345','#637398','#141e32','#fcfff9',0],['#232b40','#585b78','#11182b','#bbc1cf',0],
   ['#263445','#4b7b90','#101b2e','#a8d5ee',0],['#2d3047','#676889','#14172f','#d2ccd4',1],
   ['#24334b','#5f83b1','#101b33','#c4deed',2],['#332f44','#776780','#16182d','#cfbe98',2],
   ['#e44435','#ff9565','#9e2340',cream,1],['#f783aa','#ffd7d4','#ba487b','#fff2dd',0],
   ['#35cbac','#a0ffdf','#0c8291','#fff9c0',2],['#a05b49','#ecad73','#673645','#ffe3b0',0],
   ['#f3933b','#ffce7e','#b25336',paper,1],['#ece1c5','#fffdf0','#9f8593',orange,2],
   ['#8764ef','#cb9cff','#553ba7',lemon,0],['#fc6656','#ffbaa2','#b23659',paper,1],
   ['#508ac0','#9dd9f3','#344f91',gold,2],['#23897b','#7edec1','#235061',gold,0],
   ['#257ecb','#75d1ff','#26458d',cool,1],['#19bcd0','#8ff9ff','#146198',red,2],
   ['#6a54b1','#b4a6ff','#403175',lemon,0],['#f9ab2f','#fff389','#cb552b',paper,1],
   ['#43439c','#808ff3','#292569','#ffd664',2],['#e962a0','#ffbbee','#8e418c',cool,1],
   ['#ffbc2d','#fff491','#ce7223',red,0],['#39af78','#a9ff9c','#10706a',gold,2]
 ];
 function paintToy(c,i,blink,a){
   const [body,shine,shade,accent,model]=paint[i],van=model===1,tall=model===2;
   const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
   const dot=(x,y,col)=>r(x,y,1,1,col);
   const line=(x,y,u,v,col,n=1)=>{
     const count=Math.max(1,Math.abs(x-u),Math.abs(y-v));
     for(let j=0;j<=count;j++)r(Math.round(x+(u-x)*j/count),Math.round(y+(v-y)*j/count),n,n,col)
   };
   // A chamfered rectangle with a one-pixel, square-edged keyline.
   function tile(x,y,w,h,col,edge=ink){
     r(x+1,y,w-2,h,edge);r(x,y+1,w,h-2,edge);
     r(x+1,y+1,w-2,h-2,col)
   }
   function oval(x,y,u,v,col){
     for(let j=-v;j<=v;j++){
       const d=Math.floor((u+.45)*Math.sqrt(1-(j/(v+.45))**2));
       r(x-d,y+j,d*2+1,1,col)
     }
   }
   const ball=(x,y,u,v,col,edge=ink)=>{oval(x,y,u,v,edge);oval(x,y,u-1,v-1,col)};
   const glint=(x,y,col=paper,b=2)=>{r(x,y-b,1,1+b*2,col);r(x-b,y,1+b*2,1,col)};
   const star=(x,y,s,fill,edge)=>{
     for(const [q,k] of [[s,edge],[s-1,fill]])for(let j=-q;j<=q;j++){
       const width=Math.round(q*Math.pow(1-Math.abs(j)/q,2.3));
       r(x-width,y+j,1+2*width,1,k)
     }
   };
   const base=tall?17:van?18:i===2?21:20;
   // Cabin, slanted windscreen, passenger windows and rear quarter.
   const L=van?14:10,R=tall?44:van?42:36;
   const left=van?5:7;
   for(let y=base;y<=32;y++){
     const f=Math.max(0,1-(y-base)/10),l=left+Math.round((L-left)*f*f),h=48-Math.round((48-R)*f*f);
     r(l,y,h-l,1,ink);
     if(y>base)r(l+2,y,h-l-4,1,y===base+1?shine:body)
   }
   r(16,base+1,14,1,paper);r(34,base+1,R-34,1,shine);
   const top=base+3;
   for(let y=top;y<=31;y++){
     const j=y-top,x=left+2+Math.max(0,(van?5:3)-Math.floor(j*.69));
     r(x-1,y===top?y-1:y,32-x,y===top?2:1,ink);r(x,y,30-x,1,j<2?'#5494b2':y<30?'#bdf4fc':'#77c2de');
     if(j>=1){
       r(x+2,y,2,1,j<2?'#aaf1ff':paper);dot(x+5,y,paper);
       if(y<28)r(27-Math.floor(j*.7),y,2,1,'#e5ffff')
     }
     const u=R-1+Math.round(j*(46-R)/(32-top));
     r(32,y===top?y-1:y,u-31,y===top?2:1,ink);r(33,y,u-33,1,j<2?'#376389':'#438cad');
     if(j>=1)r(34,y,1,1,'#86e3ee')
   }
   if(van||tall){r(39,top-1,2,32-top,ink);line(44,top+2,41,top+6,cool)}
   r(31,top,1,31-top,shine);r(32,31,14,1,ink);
   // Eyes live in the glass, leaving the radiator free for a smile.
   const eyeY=i===2?26:25;
   for(const x of [14,24]){
     if(blink||i===10||i===19||i===5){
       r(x-1,eyeY+2,4,1,ink);
       if(!blink){r(x,eyeY+1,2,1,ink);r(x-1,eyeY+3,1,1,ink);r(x+2,eyeY+3,1,1,ink)}
     }else{
       r(x,eyeY,3,5,ink);r(x-1,eyeY+1,4,3,ink);
       if(i===2)line(x-1,eyeY-1,x+2,eyeY,ink);dot(x,eyeY,paper);dot(x+1,eyeY+3,'#7a8aaf')
     }
   }
   r(10,29,3,1,rose);r(26,29,3,1,rose);
   // Chassis and door, each size gets a different rear arch.
   tile(4,32,46,11,shade);r(6,39,42,5,ink);
   r(30,32,18,8,shade);r(31,32,17,3,body);
   r(32,32,15,1,shine);r(30,36,18,2,accent);r(31,40,16,1,steel);
   r(38,33,1,7,ink);r(34,34,3,1,paper);r(39,34,3,1,paper);
   r(47,33,2,4,red);r(47,33,2,1,cream);
   const wheel=(x,y)=>{
     ball(x,y,4,5,'#28273e');r(x-2,y-3,4,1,'#555675');
     oval(x,y,2,3,ink);oval(x,y,2,2,'#8594ae');
     r(x-1,y-2,3,1,paper);r(x-1,y-1,2,3,steel);dot(x,y-1,accent)
   };
   wheel(10,42);wheel(44,40);wheel(30,42);
   tile(2,32,26,12,shade);r(4,32,22,8,body);r(5,31,20,1,ink);
   r(6,32,19,1,shine);r(7,32,8,1,paper);r(25,33,2,6,shade);
   if(!van&&!tall)r(4,34,22,1,shine);
   r(3,40,24,2,'#a7bad4');r(4,40,21,1,paper);
   tile(11,40,9,5,accent);r(13,42,5,1,ink);
   for(const x of [3,20]){
     tile(x,35,7,5,i===4||i===2?cool:lemon);r(x+1,36,4,2,paper);dot(x+5,38,i===4||i===2?sea:gold);
     if(i===0||i===1||i===2)r(x+3,36,1,3,body);
     if(van)r(x===3?x+1:x+4,34,2,2,paper)
   }
   r(11,36,8,2,ink);r(12,38,6,1,ink);r(13,37,4,1,paper);
   tile(29,29,6,4,shine);r(30,30,3,1,paper);tile(3,29,5,4,shine);
   // Each crew cab has the original lamp silhouette and a distinct trim.
   if(i<6){
     r(19,base-2,12,3,ink);r(21,base-1,8,1,steel);
     if(i===0){
       ball(25,base-5,11,4,'#282534');r(18,base-7,11,1,steel);
       line(19,base-4,21,base-6,paper);line(21,base-4,23,base-6,paper);
       r(23,base-5,5,1,paper);oval(31,base-5,2,2,orange);dot(31,base-6,gold);
       r(33,33,12,6,paper);r(38,33,1,6,'#b3b5bc');
       oval(35,36,2,2,sea);dot(34,37,green);r(39,35,3,1,ink)
     }else if(van){
       tile(17,base-8,16,7,orange);r(19,base-7,12,1,gold);r(20,base-5,10,1,paper);
       r(33,34,8,5,orange);r(34,35,2,2,paper);r(37,35,3,2,paper)
     }else{
       ball(25,base-7,7,7,gold);oval(25,base-7,5,5,'#1352a3');
       r(22,base-10,5,1,sea);r(21,base-8,9,2,lemon);
       for(let k=-2;k<4;k+=3)r(25+k,base-9,1,4,gold);
       r(23,base-4,5,1,paper);
       if(i===2||i===4)r(33,36,6,2,shade)
     }
     glint(32+a,base-10-a,lemon)
   }
   c.save();c.translate(26,Math.max(base,19));
   const face=(x=0,y=-8,col=ink)=>{
     r(x-4,y,2,2,col);r(x+3,y,2,2,col);r(x-1,y+2,3,1,col);
     dot(x-5,y+2,rose);dot(x+5,y+2,rose)
   };
   switch(i){
     case 6: // Takoyaki, with Bonito flecks and a toothpick.
       line(3,-7,12,-17,ink,2);line(4,-7,12,-17,cream);
       ball(0,-8,10,8,'#eb893b');oval(0,-9,8,5,'#ffbc60');
       oval(0,-12,8,3,'#8f372b');oval(-3,-13,4,1,'#c65632');
       for(let j=-6;j<6;j+=4)line(j,-11,j+4,-14,paper);
       for(let j=-4;j<5;j+=4)r(j,-13+(j&4?2:0),2,1,green);
       face(0,-8);tile(-11,-3,23,4,red);break;
     case 7:
       for(let j=0;j<5;j++){
         const t=j*Math.PI*2/5;
         const x=Math.round(Math.sin(t)*6),y=-10-Math.round(Math.cos(t)*6);
         ball(x,y,5,4,rose,'#752550');oval(x,y-1,4,2,'#ffd6e3');dot(x,y-2,paper)
       }
       ball(0,-10,4,4,gold,'#9e422f');oval(-1,-11,2,2,lemon);glint(10,-14-a);break;
     case 8:
       line(4,-8,9,-16,ink,2);line(5,-8,10,-16,red);
       tile(-7,-11,15,12,'#24cea8');r(-6,-7,2,6,paper);r(1,-6,3,2,green);
       ball(-2,-12,6,5,paper);ball(4,-15,3,3,red);dot(3,-16,paper);r(-7,-10,15,2,paper);
       dot(4,-3-a,paper);dot(-2,-4-a,lemon);glint(11,-6-a,cool);break;
     case 9:
       for(const x of [-4,1,6]){r(x,-15-a,1,3,paper);r(x-1,-17-a,1,2,paper)}
       ball(8,-7,5,4,cream);oval(8,-7,3,2,ink);
       tile(-9,-12,18,12,cream);r(-8,-10,15,7,paper);oval(0,-11,7,1,'#572b32');
       oval(-1,-6,2,2,'#a15c3d');line(-2,-5,0,-8,cream);
       tile(-11,-2,22,3,cream);break;
     case 10: case 11:{
       const cat=i===11,fur=cat?paper:orange;
       for(let j=0;j<=8;j++){
         r(-10,-16+j,2+j,1,ink);r(9-j,-16+j,2+j,1,ink);
         if(j>=2){r(-9,-16+j,j,1,orange);r(10-j,-16+j,j,1,cat?steel:orange)}
       }
       ball(0,-7,11,7,fur);oval(0,-5,9,4,paper);
       if(cat){oval(-5,-10,3,2,orange);oval(4,-11,4,2,steel)}
       for(const x of [-5,4]){r(x,-9,2,3,ink);if(!cat)r(x,-11,2,1,paper)}
       r(-1,-7,3,2,cat?rose:ink);dot(0,-5,ink);dot(-1,-4,ink);dot(1,-4,ink);
       if(!cat)r(-1,-4,3,2,red);
       else for(const x of [-13,8]){r(x,-7,6,1,ink);r(x,-5,6,1,ink)}
       r(-5,-1,11,1,red);dot(0,-1,gold);break
     }
     case 12:
       ball(0,-10,9,9,steel);oval(0,-10,7,7,'#462687');
       for(let j=0;j<8;j++){
         const t=Math.PI*j/4+.05*a,x=Math.round(8*Math.cos(t)),y=-10+Math.round(8*Math.sin(t));
         line(x,y,0,-10,rose);tile(x-2,y-2,5,5,[red,cool,gold,green][j%4]);r(x-1,y-1,2,1,paper)
       }
       line(0,-10,-6,-1,lemon,2);line(0,-10,6,-1,lemon,2);ball(0,-10,3,3,gold);dot(0,-11,paper);break;
     case 13:
       for(const j of [-1,1]){
         line(j*6,-7,j*12,-10,ink,3);
         ball(j*13,-11-a,4,4,red);r(j*13,-15-a,1,4,ink);
         ball(j*4,-12,3,3,paper);r(j*4-1,-12,2,2,ink);
         for(let k=0;k<3;k++)line(j*7,-7+k*2,j*(13-k),-5+k*2,red,2)
       }
       ball(0,-6,9,5,red);r(-5,-10,11,1,'#ffb587');r(-2,-6,5,2,ink);r(-1,-6,3,1,paper);break;
     case 14:
       r(-1,-16,3,4,ink);dot(0,-16,red);
       for(const f of [-1,1]){line(f*2,-11,f*7,-2,ink,3);line(f*2,-10,f*7,-2,cream)}
       tile(-7,-13,15,6,rose);r(-5,-12,11,1,paper);
       tile(-4,-9,9,9,sea);for(let j=-8;j<0;j+=2)r(-2,j,5,1,lemon);
       r(-10,-2,22,2,ink);r(-9,-2,20,1,cream);glint(6,-13-a,lemon);break;
     case 15:
       for(let j=0;j<3;j++){
         const d=10-j*2,y=-j*5;
         tile(-d,y-6,2*d+1,7,paper);
         for(let k=2-d;k<d;k+=3)r(k,y-3,1,2,ink);
         for(let k=0;k<4;k++)r(-d-2+k*2,y-4-k,2*d+5-4*k,1,[ink,'#098786',green,ink][k]);
         for(const sign of [-1,1])r(sign*(d+1),y-7,2,2,gold)
       }
       r(-1,-19,3,2,lemon);break;
     case 16:
       line(6,-6,14,-9,ink,4);ball(13,-8,3,6,sea);ball(-3,-7,12,7,sea);
       oval(-3,-4,9,3,paper);oval(1,-4,4,2,'#1757af');r(-10,-8,2,3,ink);dot(-10,-8,paper);
       for(let j=-9;j<7;j+=4)r(j,-11+((j+9)%8?2:0),2,1,cool);
       r(-1,-15,3,3,ink);r(0,-15,1,2,sea);glint(-11,-14-a,cool);break;
     case 17:
       tile(-3,-15,6,8,red);r(-2,-13,4,2,paper);tile(-10,-11,21,8,paper);
       for(let j=-8;j<=7;j+=4)r(j,-9,3,3,sea);
       for(let j=0;j<6;j++)r(-14+j,-6+j,29-j*2,1,[ink,paper,red,red,ink,cool][j]);
       for(let j=-14;j<15;j+=6)r(j,-2+(a%2),3,2,paper);break;
     case 18:
       ball(0,-9,10,10,gold);oval(-1,-11,8,8,lemon);oval(3,-12,6,6,'#7357ad');
       for(const x of [0,6]){ball(x,-12,2,6,paper);r(x,-15,1,5,rose)}
       ball(3,-6,7,5,paper);face(3,-7);glint(-6,-11-a,paper);break;
     case 19:
       for(let k=0;k<9;k++){
         const t=k*Math.PI/8,x=Math.round(Math.cos(t)*12),y=-3-Math.round(Math.sin(t)*12);
         r(x-1,y-1,3,3,gold)
       }
       ball(0,-5,9,8,orange);oval(0,-6,7,6,lemon);face(0,-8);
       for(let j=-13;j<=12;j+=6)oval(j,-2,4,1,paper);break;
     case 20:
       for(let k=0;k<3;k++)line(0,-8+k*2,12,-15+k*3,[rose,cool,green][k],2);
       star(-4,-8,9,gold,ink);oval(-4,-8,3,3,lemon);glint(-4,-8,paper);glint(10,-6-a,lemon);break;
     case 21:
       for(let k=0;k<8;k++){
         const radius=14-k;
         for(let j=-radius;j<=radius;j++){
           const h=Math.round(Math.sqrt(radius*radius-j*j));
           r(j,-3-h,1,h+2,[ink,red,orange,lemon,green,cool,violet,ink][k])
         }
       }
       for(let j=-6;j<=6;j++)r(j,-3-Math.floor(Math.sqrt(36-j*j)),1,2,'#5959af');
       for(const j of [-1,1]){ball(j*11,-4,5,3,paper);oval(j*12,-6,3,2,paper)}
       glint(8,-11-a,paper);break;
     case 22:
       for(let j=-10;j<=10;j++){
         const n=Math.abs(j),h=Math.round(10+Math.abs(n-5)*1.4);
         r(j,-h,1,h,ink);if(n<10)r(j,-h+2,1,h-3,gold)
       }
       for(const j of [-10,0,10])ball(j,-17,2,2,lemon);
       tile(-11,-4,23,5,gold);r(-9,-3,19,1,lemon);
       for(const j of [-6,0,6])ball(j,-7,j?2:3,j?2:4,j?sea:red);
       glint(-6,-12-a);glint(9,-5+a);break;
     case 23:
       for(const f of [-1,1]){
         line(4*f,-9,10*f,-16,gold,2);r(6*f,-16,2,4,lemon);
         line(6*f,-8,13*f,-12,ink,3);line(6*f,-8,13*f,-12,green,2)
       }
       ball(0,-7,10,7,'#30bd85');
       for(const f of [-1,1]){
         ball(f*5,-8,3,3,lemon);r(f*5-1,-9,2,3,ink);
         line(f*2,-11,f*9,-14,ink,2);
         line(f*7,-4,f*14,-7+a,gold)
       }
       ball(0,-4,6,4,'#a0ef9b');r(-3,-6,1,2,ink);r(3,-6,1,2,ink);r(-3,-2,7,1,ink);
       dot(-2,-2,paper);dot(2,-2,paper);break
   }
   c.restore()
 }
 const frames=new Map();
 function draw(ctx,index,x,y,scale=1,timeMs=0){
   if(!Number.isInteger(index)||!paint[index]||!(scale>0)||!Number.isFinite(x+y+scale+timeMs))return;
   const phase=Math.floor(timeMs/320+index)%4;
   const a=phase===3?1:phase,blink=(timeMs+index*279)%4100>3960;
   const key=6*index+(blink?3:0)+a;
   ctx.save();
   ctx.translate(Math.round(x),Math.round(y));
   ctx.scale(scale,scale);
   ctx.translate(-27,-48);
   ctx.imageSmoothingEnabled=false;
   let frame=frames.get(key);
   if(!frame){
     const doc=ctx.canvas?.ownerDocument||w.document;
     const surface=doc?.createElement?.('canvas');
     if(surface){
       surface.width=54;surface.height=48;
       const p=surface.getContext('2d');
       if(p){paintToy(p,index,blink,a);frame=surface;frames.set(key,frame)}
     }
   }
   if(frame)ctx.drawImage(frame,0,0);
   else paintToy(ctx,index,blink,a);
   ctx.restore()
 }
 w.TNMinis=Object.freeze({draw})
})(window);
