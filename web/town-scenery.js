// Six illustrated waterfronts. The only location input is a district key.
// The static plate is painted once per light interval, without advancing game RNG.
(function(w){
 'use strict';
 const {sin,cos,round,floor,PI}=Math, tau=2*PI;
 const districts=['city','umeda','namba','tennoji','castle','bay'];
 const wheels={umeda:[279,53,21],bay:[270,55,35]};
 function key(district){return districts.includes(district)?district:'city'}
 function pen(c) {
   const box=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(b),round(h))};
   function line(x,y,x1,y1,col){
     const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x),Math.abs(y1-y))));
     for(let i=0;i<=n;i++)box(x+(x1-x)*i/n,y+(y1-y)*i/n,1,1,col)
   }
   function disc(x,y,r,col){
     for(let v=-r;v<=r;v++){
       const u=round(Math.sqrt(r*r-v*v));box(x-u,y+v,2*u+1,1,col)
     }
   }
   function halo(x,y,r,col){
     const g=c.createRadialGradient(x,y,0,x,y,r);
     g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
     box(x-r,y-r,2*r,2*r,g)
   }
   return {box,line,disc,halo}
 }
 function paint(c,id,h,{mix,tint}){
   const {box,line,disc,halo}=pen(c);
   let seed=1449+districts.indexOf(id)*21;
   const roll=n=>floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
   const night=mix>1.22,lit=tint(0xd6f5ff,0xffcf95,0xffdf8d),
     steel=tint(0x32658b,0x604467,0x102039),cut=tint(0x204665,0x543659,0x081528),
     pane=tint(0x68a0c6,0xa26681,0x233963),rim=tint(0xe2ffff,0xffbf83,0x65bcee),
     tint2=tint(0x5190b4,0x974876,0x37416b),clay=tint(0xc67045,0xcd5b37,0x9f4944),
     bright='#fff3bf',red='#ff5359',gold='#ffc25d',mint='#71f0ef';
   function band(y,y2,...cols){
     const g=c.createLinearGradient(0,y,0,y2);
     cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));box(0,y,384,y2-y,g)
   }
   const skyTop=[0x081836,0x101938,0x170f34,0x0a1236,0x061936,0x09163b][districts.indexOf(id)]||0x081836;
   band(0,95,tint(0x257cc6,0x49599b,skyTop),tint(0x67c5f5,0xf08379,id==='namba'?0x4c2956:0x1b4176),
     tint(0xdffbff,0xffcb75,id==='bay'?0x4082a6:0xad6686));
   if(night){
     for(let i=0;i<65;i++)box(roll(384),roll(60),1,1,i%5?'#defaff72':'#fff4e5dd')
   }
   // Keep a patch of clear sky between the principal buildings and the moon.
   const cx=({city:260,umeda:198,namba:182,tennoji:183,castle:98,bay:196})[id]||195;
   const cy=night?25:16+round(mix*22);
   halo(cx,cy,66,night?'#73ceff60':'#ffce7ef9');halo(cx,cy,21,night?'#89d6ff77':'#fff7a1f2');
   disc(cx,cy,night?8:10,night?'#e9f5ff':'#fffee4');
   if(night){disc(cx-3,cy+2,2,'#d6e7fa');disc(cx+4,cy-3,1,'#d6e7fa')}
   for(let j=0;j<12;j++){
     const x=roll(390),y=9+roll(44);
     if(Math.abs(x-cx)<44)continue;
     const cloud=tint(0xe8feff,0xffd4b8,0x434a7a),mid=tint(0xb3e8fa,0xe59499,0x253b66);
     for(let k=0;k<5;k++){
       const r=roll(6)+2;
       box(x+k*5,y-r,16,r,mid);box(x+k*5+1,y-r-1,12,2,cloud)
     }
     box(x-7,y,53,1,cloud);box(x+12,y+3,31,1,mid)
   }
   // Haze between the hills and the tall buildings on the opposite bank.
   for(let k=0;k<2;k++){
     const color=k?tint(0x73adca,0xce7a82,0x273765):tint(0xa9d8ea,0xe09994,0x39497a);
     for(let x=0;x<384;x+=2){
       const y=round((id==='bay'?74:56)+k*6+5*sin(.048*x-k)+3*sin(x*.112+k)+roll(3));
       box(x,y,2,94-y,color)
     }
   }
   function block(x,y,width,far=false,base=94){
     const wall=far?tint(0x709db6,0xb67182,0x28375d):[steel,tint2,pane][roll(3)];
     box(x,y,width,base-y,wall);
     box(x,y,Math.max(2,width*.21),base-y,'#1419424d');box(x,y,width,1,far?'#ffeec460':rim);
     box(x+2,y-2,4,2,wall);
     if(roll(4)===0){box(x+3,y-7,1,5,wall);box(x+3,y-7,1,1,red)}
     for(let dx=4;dx<width-1;dx+=3)for(let dy=y+3;dy<base-1;dy+=4){
       const on=roll(10)<mix*2.8;
       box(x+dx,dy,far?1:2,1,on?[lit,bright,rim,mint][roll(4)]:roll(3)?'#12204472':'#f0ffff73')
     }
   }
   for(let depth=0;depth<2;depth++){
     for(let x=-3;x<384;){
       const width=6+roll(depth?18:12),y=(id==='bay'?75:50)+depth*6+roll(id==='bay'?8:19);
       if(id!=='bay'||x<56||x>318)block(x,y,width,!depth);
       x+=width+roll(4)
     }
   }
   function tower(x,y,width,base,color,shine,spacing=4){
     box(x,y,width,base-y,steel);box(x+1,y,width-2,base-y,color);
     for(let v=y+3;v<base;v+=spacing){
       box(x+1,v-1,width-2,1,'#1424429b');
       for(let k=2;k<width-3;k+=4)if(roll(8)<1+mix*2)box(x+k,v,3,spacing===3?1:2,roll(5)?lit:mint)
     }
     for(let k=3;k<width;k+=4)box(x+k,y,1,base-y,'#b2dff730');
     box(x+1,y,1,base-y,shine);box(x,y,width,1,shine)
   }
   function umeda(){
     // The floating garden with its two glazed towers and crossed escalators.
     const x=86;
     for(const offset of [0,47]){
       tower(x+offset,29,24,94,pane,rim);
       tower(x+offset+20,30,7,64,steel,lit);
       box(x+offset+6,25,12,4,steel);box(x+offset+8,24,7,1,rim)
     }
     box(x+20,51,33,4,steel);box(x+20,51,33,1,lit);
     for(let off=-1;off<=1;off++){
       const color=off===0?lit:steel;
       line(x+23,50+off,x+45,32+off,color);line(x+48,50+off,x+30,32+off,color)
     }
     box(x-2,27,77,6,steel);box(x,27,73,2,rim);
     for(let i=0;i<17;i++)box(x+i*4,31,3,1,lit);
     for(let i=0;i<11;i++)box(x+i*7,25,2,1,red);
     tower(54,47,24,94,steel,lit);tower(161,56,23,94,tint2,rim);
     tower(219,39,23,94,pane,rim);tower(306,47,32,94,tint2,rim);
     block(289,66,18);block(96,72,18);
     box(234,75,74,19,steel);box(235,76,72,3,red);
     // Station's long, folded glass canopy.
     for(let i=0;i<30;i++){
       const y=70+round(7*sin(PI*i/29));
       box(104+5*i,y,5,93-y,cut);box(104+5*i,y,5,2,rim);box(104+5*i,y+3,4,2,pane);
       box(105+5*i,82,3,6,lit);box(104+5*i,90,5,1,gold)
     }
   }
   function tennoji(){
     // The setback, stacked sections of Abeno Harukas.
     tower(232,17,30,94,pane,rim,3);tower(261,17,10,50,steel,rim,3);
     tower(239,42,37,94,tint2,lit,3);tower(276,43,8,51,steel,rim,3);
     tower(221,66,49,94,pane,rim,3);
     for(const x of [233,238,246,260])box(x,13,1,4,steel);
     for(const y of [24,32,40])box(233,y,28,1,'#fff8c267');
     block(207,53,21);block(285,61,22);
     const x=114,edge=night?'#ffab76':'#d95836';
     for(const s of [-1,1]){
       for(let i=0;i<3;i++)line(x+s*(4+i),53,x+s*(13+i),87,i===1?edge:cut);
       for(let k=0;k<5;k++){
         const v=54+k*6;
         line(x+s*(5+2*k),v,x-s*(6+2*k),v+6,lit)
       }
     }
     box(x-4,40,9,36,cut);box(x-2,41,5,30,edge);
     for(let k=0;k<6;k++)box(x-1,48+k*4,3,2,bright);
     for(const [v,b] of [[50,17],[43,14],[39,19],[32,17],[29,12]]){
       box(x-b,v,2*b+1,5,cut);box(x-b+1,v,2*b-1,1,edge);
       for(let a=-b+3;a<b-2;a+=4)box(x+a,v+2,3,2,lit)
     }
     box(x-7,24,15,5,cut);box(x-6,25,13,2,edge);
     box(x-1,16,3,8,cut);box(x,12,1,9,edge);box(x-1,12,3,1,bright);
     if(night)halo(x,37,28,'#ff9e5569');
     for(let i=0;i<9;i++)block(24+i*19,78+roll(6),19);
     box(71,85,125,3,red);box(71,87,125,1,gold)
   }
   function castle(){
     // Stone foundation, cream plaster, copper roof tiles and gilded fish.
     const x=191,plaster=tint(0xfffcde,0xffdbab,0xe6ebcf),tile=tint(0x217371,0x36596b,0x156672);
     for(let u=-6;u<392;u+=6){
       const y=76+round(5*sin(.095*u))+roll(6);
       disc(u,y,9,steel);disc(u,y-3,7,tint(0x3f9464,0x924f49,0x17605b));
       for(let j=0;j<5;j++)box(u+roll(8)-5,y-9+roll(5),2,1,tint(0x95ce67,0xff8e4d,0x22916b))
     }
     for(let k=0;k<20;k++){
       const b=41+floor(k/2);box(x-b,73+k,b*2,1,steel);
       if(k%4!==0)for(let dx=-b;dx<b-4;dx+=7)box(x+dx+(k%8<4?0:3),73+k,6,1,roll(9)?pane:tint2)
     }
     for(let i=0;i<5;i++){
       const b=39-6*i,y=74-i*10;
       box(x-b,y-8,b*2,10,cut);box(x-b+1,y-7,b*2-2,8,i===4?steel:plaster);
       box(x-b,y,b*2,2,night?lit:clay);
       for(let dx=-b+4;dx<b-1;dx+=6)box(x+dx,y-5,2,4,i===4?lit:cut);
       for(let dx=-b-6;dx<=b+6;dx++){
         const a=Math.abs(dx),v=round(y-14+Math.min(3,a*.18)-Math.max(0,a-b+1)**2*.085);
         box(x+dx,v,1,5,cut);box(x+dx,v,1,3,dx%4?tile:'#47b4a2');
         box(x+dx,v,1,1,night?'#54d8c6':'#79dcc8');
         if(a>b+3)box(x+dx,v-1,1,1,gold)
       }
       if(i<4)for(const s of [-1,1]){
         const u=x+s*(b-10);
         for(let n=-8;n<=8;n++){
           const v=y-17+Math.abs(n);
           box(u+n,v,1,10-Math.abs(n),plaster);box(u+n,v,1,3,steel);box(u+n,v,1,1,gold)
         }
         box(u-1,y-11,3,3,cut)
       }
     }
     for(const s of [-1,1]){
       box(x+10*s-1,17,3,5,gold);box(x+12*s-1,15,2,5,gold);box(x+13*s,14,1,3,bright);
       if(night)halo(x+23*s,62,32,'#ffef8a52')
     }
     for(let u=0;u<=384;u+=4){
       if(Math.abs(u-x)<45)continue;
       const y=88+round(3*sin(.08*u))+roll(6),r=5+roll(4);
       disc(u,y,r,cut);disc(u,y-2,r-1,tint(0x26836b,0xac5f39,0x114544));disc(u-1,y-5,r-3,tint(0x84bf5b,0xe28242,0x287055));
       for(let j=0;j<5;j++)box(u+roll(7)-5,y-6+roll(4),2,2,roll(3)?'#1c2a5149':'#e0ff8e66')
     }
   }
   function bay(){
     const beams=night?'#ff724a':'#c74331';
     for(const x of [312,349,373]){
       box(x-1,59,4,32,steel);line(x,58,x+7,43,steel);line(x+7,43,x+13,58,steel);
       line(x+7,43,x-27,59,steel);line(x-27,59,x+18,59,steel);box(x-19,59,1,14,steel);box(x-20,73,3,2,lit);
       box(x+7,42,1,1,red);box(x-4,60,11,5,clay)
     }
     for(let n=0;n<18;n++)box(301+n%6*14,88-floor(n/6)*6,13,5,[steel,clay,tint2,pane][roll(4)]);
     for(const u of [38,156]){
       box(u-4,75,9,20,cut);box(u-3,79,2,15,pane);box(u,44,1,33,beams);box(u,42,1,1,red)
     }
     // Osaka port's vermilion cantilever truss.
     for(let x=-2;x<204;x+=10){
       const y=u=>round(69-25*Math.exp(-Math.pow((Math.min(Math.abs(u-38),Math.abs(u-156)))/26,2)));
       line(x,y(x),x+10,y(x+10),beams);line(x,y(x)+1,x+10,y(x+10)+1,clay);
       line(x,y(x),x+5,77,beams);line(x+5,77,x+10,y(x+10),beams);
       if(night)box(x,y(x),1,1,bright)
     }
     box(0,76,210,5,cut);box(0,76,210,1,bright);box(0,78,210,1,beams);
     for(let x=0;x<210;x+=18){box(x,71,1,5,steel);box(x,70,2,1,lit)}
   }
   function city(){
     // Riverside brick hall and a lit arch bridge.
     const aqua=tint(0x187079,0x475363,0x188295);
     for(let i=0;i<3;i++){
       const x=194+i*61;
       for(let dx=0;dx<61;dx++){
         const b=round(77+16*(1-sin(PI*dx/61)));
         box(x+dx,73,1,b-72,steel);box(x+dx,b,1,2,lit)
       }
       box(x-2,68,5,26,cut);box(x-1,65,3,4,bright);
       for(let j=0;j<60;j+=4)box(x+j,70,1,3,steel);
       box(x,69,61,1,rim)
     }
     const x=119;
     box(x-62,64,124,30,clay);box(x-62,63,124,3,cut);
     for(let dx=-60;dx<=60;dx+=8){
       disc(x+dx,75,2,paperColor());box(x+dx-2,75,5,7,paperColor());
       box(x+dx-1,75,3,7,night?lit:steel);box(x+dx-2,86,5,5,night?lit:steel)
     }
     function paperColor(){return night?'#e99169':'#fce6bd'}
     for(const u of [x-52,x+52,x]){
       const b=u===x?25:9,y=u===x?46:57;
       for(let j=-b;j<=b;j++){
         const p=y-round(Math.sqrt(b*b-j*j)*.7);
         box(u+j,p,1,y-p+4,aqua);box(u+j,p,1,1,rim);
         if(j%5===0)box(u+j,p+2,1,y-p+2,'#09253577')
       }
       box(u,y-b*.7-7,1,7,gold);box(u-b,y,2*b,48-(y-46),clay);box(u-b,y,2*b,2,lit);
       for(let j=-b+2;j<b;j+=8){
         box(u+j,y+4,2,89-y,lit);box(u+j+3,y+7,4,79-y,night?bright:steel);
         box(u+j+3,85,4,7,night?gold:steel)
       }
       box(u-b,81,2*b,2,lit)
     }
     disc(x,59,11,cut);disc(x,59,10,gold);disc(x,59,8,night?lit:pane);
     for(let j=-1;j<=1;j++)line(x,66,x+j*5,56,steel);
     if(night)halo(x,61,37,'#ff961d75')
   }
   function namba(){
     // Neon roof lines and canalside lanterns. No ad copy or branding.
     const colors=['#ff6667','#64f5e1','#ff7dca','#ffb44f','#85bfff'];
     for(let j=0;j<2;j++)for(let k=0;k<6;k++){
       const x=j?222+k*29:132-k*29,y=31+roll(23)-k*3;
       block(x,y,28);
       const a=colors[(j*2+k)%5],b=colors[(j+k+1)%5];
       box(x+1,y,26,3,a);box(x+3,y+7,19,20,cut);box(x+4,y+8,17,18,b);
       box(x+5,y+9,15,16,steel);
       const u=x+12,v=y+17;
       switch((k+j)%4){
         case 0:
           disc(u,v,5,a);disc(u,v,3,cut);
           for(let t=-4;t<=4;t+=4)box(u+t,v,1,1,bright);
           break;
         case 1:
           for(let t=-5;t<=5;t++)box(u+t,v-5+Math.abs(t),1,11-2*Math.abs(t),a);
           disc(u,v,2,bright);
           break;
         case 2:
           for(let n=0;n<3;n++)for(let t=0;t<6;t++)box(u-6+n*4+round(sin(t)),v-6+t,2,1,bright);
           for(let t=0;t<6;t++)box(u-6+t,v+t,13-2*t,1,a);
           break;
         default:
           for(let t=0;t<5;t++)box(u+t*3-6,v+2-Math.abs(4-t*2),2,5+Math.abs(4-t*2),t%2?a:b)
       }
       box(x+22,y+4,7,42,cut);box(x+23,y+5,5,40,a);
       for(let l=y+7;l<y+44;l+=4)box(x+24,l,3,2,bright);
       for(let l=y+30;l<80;l+=6)box(x+2,l,19,2,b);
       if(night)halo(x+13,y+14,29,a+'71')
     }
     for(const x of [0,228]){
       box(x,75,156,19,cut);
       for(let i=3;i<156;i+=8){
         box(x+i,79,5,11,roll(5)?gold:lit);box(x+i,82,5,1,clay);
         disc(x+i,75,3,red);box(x+i-1,74,2,3,bright)
       }
     }
     // An oversized crab and a narrow, oval observation wheel.
     const x=102,y=39;
     for(const s of [-1,1]){
       for(let j=0;j<4;j++){
         const a=x+s*(20+j*2),v=y-3+j*5;
         line(x,v,a,v,red);line(a,v,a+s*4,v+6,red)
       }
       line(x,y,x+s*15,y-12,red);disc(x+s*16,y-13,6,red);box(x+s*16-1,y-20,3,7,steel)
     }
     disc(x-5,y,9,red);disc(x+5,y,9,red);box(x-8,y+4,17,3,'#ffb95f');
     for(const s of [-1,1])disc(x+s*5,y-5,2,bright);
     for(let k=0;k<144;k++){
       const a=k*tau/144;
       disc(281+18*cos(a),43+32*sin(a),1,k%3===0?bright:gold)
     }
     if(night)halo(281,43,42,'#ffbe4056')
   }
   ({umeda,tennoji,castle,city,namba,bay})[id]();
   const wheel=wheels[id];
   if(wheel){
     const [x,y,r]=wheel,color=id==='bay'?rim:red;
     for(const s of [-1,1])for(let v=0;v<3;v++)line(x+s*v,y,x+s*(16+v),93,color);
     for(let n=0;n<r*8;n++){
       const a=n*tau/(r*8);box(x+r*cos(a),y+r*sin(a),1,1,color)
     }
     if(night)halo(x,y,r+12,id==='bay'?'#61dfff4d':'#ff504a72')
   }
   if(id!=='bay'){
     box(0,92,384,2,cut);
     for(let x=2;x<384;x+=8){
       box(x,91,5,1,roll(4)?lit:rim);
       if(night&&roll(3)===0)halo(x,91,11,'#ffc37099')
     }
   }
   band(94,139,tint(0x57adcd,0xb27686,0x123858),tint(0x2682ac,0x713e68,0x102047));
   // Broad columns of light are fixed, their highlights move with the current.
   for(let i=0;i<55;i++){
     const u=roll(384),n=5+roll(15),col=(night?[gold,bright,mint,'#86c6ff','#ff9c86']:['#e0fbff'])[roll(night?5:1)];
     for(let j=0;j<n;j++)box(u-4+roll(6),95+j*2,1+roll(8),1,col+'37')
   }
 }
 function animate(c,t,h,id,back){
   const {box,line,disc}=pen(c),light=h>=18.5||h<6.5;
   const wheel=wheels[id];
   if(wheel){
     const [x,y,r]=wheel,bay=id==='bay';
     for(let i=0;i<16;i++){
       const a=i*tau/16+t*.08,u=x+r*cos(a),v=y+r*sin(a);
       line(x,y,u,v,bay?'#b4faff99':'#fa7d7399');
       box(u-1,v,3,3,bay?['#ff8d87','#60ecff','#ffd66e','#d998ff'][i%4]:'#ff4848');
       box(u,v,1,2,'#fffad6')
     }
     disc(x,y,3,bay?'#34aef0':'#ff4c3f');disc(x,y,1,'#fff9d0')
   }
   if(id==='bay'||id==='city'){
     const left=id==='bay'?0:194,limit=id==='bay'?210:384;
     for(let i=0;i<4;i++){
       const x=left+(t*11+i*41)%(limit-left-7),y=id==='bay'?73:70;
       box(x,y,6,3,'#253d61');box(x+1,y,3,1,'#c8edff');box(x+5,y+2,2,1,'#fff2ac')
     }
   }
   if(back){
     c.save();c.globalAlpha=.33;c.imageSmoothingEnabled=false;
     for(let v=0;v<42;v+=2){
       const dx=round((1+.11*v)*sin(v*1.4-t*1.75));
       c.drawImage(back,5,91-2*v,374,2,dx,94+v,384,2)
     }
     c.restore()
   }
   for(let j=0;j<58;j++){
     const x=(j*157+3*t)%384,y=96+(j*7)%31;
     box(x,y,3+2*sin(j*4.8+t),1,sin(2.6*t+j)>.7?'#fff5daac':'#8cdeff66')
   }
   const x=(t*6+143)%475-45,y=111+round(sin(t*2)),hull='#10243c';
   for(let j=0;j<4;j++)box(x-7-j*4,y+4+j*2,j*4+6,1,'#d6ffff8c');
   for(let j=0;j<5;j++)box(x+j,y+j,41-j*2,1,hull);
   box(x+1,y,40,1,'#ff9461');box(x+2,y-6,33,6,hull);box(x+2,y-7,32,1,'#ffebc2');
   box(x+21,y-9,8,2,hull);box(x+24,y-11,1,2,'#ff595a');
   for(let j=0;j<6;j++)box(x+4+j*5,y-5,4,4,light?'#ffeb9e':'#b0eafb');
   for(let j=0;j<8;j++)box(x+j*4,y+6+sin(3*t+j),3,1,light?'#ffce8799':'#99e3ff8f');
   if(!light)for(let j=0;j<4;j++){
     const x=(t*6+22+j*10)%390-4,y=33-j*3+2*sin(t+j),flap=1.5*sin(4*t+j);
     line(x-2,y-flap,x,y,'#355374');line(x,y,x+2,y-flap,'#355374')
   }
 }
 w.TNScenery=Object.freeze({key,paint,animate});
})(window);
