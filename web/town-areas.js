// Additional neighbourhoods, drawn in the same 384 × 216 space as the river.
(function(w){
 'use strict';
 const {round:R,floor:F,sin:S,cos:C,abs:A}=Math;
 const ink='#19172e',mid='#403555',ivory='#fff8d6',gold='#ffb132',red='#f24255',mint='#63fbe7';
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
   function cross(x,y,r,k=ivory){h(x,y,r,1,k);b(x,y-r,1,2*r+1,k)}
   function glyph(x,y,z,s,k){
     const map={T:'7222222',A:'2557555',X:'5552555',I:'7222227','7':'7711222',D:'6555556',R:'6556655',V:'5555552',E:'7446447',O:'2555552',N:'5777555',S:'3442116',L:'4444447'};
     let a=x-z*(s.length*4-1)/2;
     for(const ch of s){
       const bits=map[ch];
       for(let j=0;j<7;j++)for(let i=0;i<3;i++)if(parseInt(bits[j],16)&(4>>i))b(a+z*i,y+j*z,z,z,k);
       a+=4*z
     }
   }
   return {b,h,l,o,gl,grad,cross,glyph,rand}
 }
 function hall(c){
   const {b,h,l,o,grad,gl,rand,glyph}=pens(c),purple='#783887',blue='#4ec2ff';
   grad(0,137,'#161329','#601e51');grad(137,216,'#29233e','#15172e');
   for(let j=0;j<6;j++)for(let x=0;x<384;x+=25){
     const y=140+j*13;
     b(x,y,24,12,(j+F(x/25))%2?'#33284d':'#3f335e');
     b(x,y,24,1,'#59406d')
   }
   for(const side of [-1,1]){
     c.save();if(side<0){c.translate(384,0);c.scale(-1,1)}
     for(let j=0;j<5;j++){
       const y=5+j*8;
       l(0,y,154,y+6,j%2?'#a93c76':'#352746',4);
       l(0,y,154,y+6,j%2?'#ff95ac':'#6d3e6b')
     }
     for(let i=0;i<5;i++){
       const x=6+i*29;
       b(x,0,1,32,ink);h(x,25,6,4,ink);h(x,29,4,2,'#ff6d68');h(x,30,3,1,ivory);gl(x,30,14,'#ff644b')
     }
     for(let j=0;j<3;j++){
       const x=19+j*45,co=[blue,'#f1709a','#797efc'][j];
       h(x,44,22,95,ink);h(x,45,20,93,mid);h(x,46,19,88,ink);
       h(x,46,19,3,co);h(x,52,16,19,purple);
       for(let i=-14;i<16;i+=6)l(x+i,52,x,65,'#a04e98',2);
       c.save();if(side<0){c.translate(2*x,0);c.scale(-1,1)}
       glyph(x,55,2,'777',ink);glyph(x,54,2,'777','#ffb27e');c.restore();
       h(x,72,18,23,'#735d8a');h(x,73,17,21,'#1b1b3f');
       for(let u=-12;u<14;u+=12){
         h(x+u,75,4,17,'#8caac7');h(x+u,78,4,10,'#fde6c5');
         o(x+u,82,3,3,[red,'#7656b3','#417e90'][rand(3)]);b(x+u-2,80,2,1,ivory)
       }
       h(x,97,19,6,co);h(x,98,18,4,mid);h(x,106,18,18,'#322645');
       for(const i of [-8,0,8])h(x+i,99,2,2,red);
       h(x,108,6,2,co);h(x,132,18,2,co);
       gl(x,140,22,co);
       for(let i=0;i<29;i++)b(x+rand(32)-17,140+rand(38),1+rand(8),1,co+'46');
       o(x,150,16,3,'#170f30aa');h(x,147,10,3,'#716282');h(x,122,3,26,ink);
       h(x,122,1,25,'#987a9c');o(x,123,15,5,ink);o(x,120,14,5,'#81284e');o(x,118,13,4,'#d24668');
       h(x,116,8,1,'#ff9d94')
     }
     c.restore()
   }
   b(0,38,384,105,'#140a353d');
   for(let i=0;i<110;i++)h(191+rand(86)-43,148+rand(60),1+rand(9),1,i%2?'#ffa96822':'#ff6e8c22');
   o(192,147,65,6,'#180e31a1');
   for(const [a,y,r,d,k] of [[192,31,52,116,ink],[192,33,50,111,'#933459'],[192,35,48,108,gold],[192,37,46,104,ink],[192,38,44,95,'#44163a'],[192,42,37,86,'#d45830'],[192,44,35,82,ink]])h(a,y,r,d,k);
   for(const side of [-1,1]){
     const x=192+side*47;
     for(let j=0;j<7;j++)l(x-1,37+j*14,x+1,39+j*14,ivory,2);
     h(x,55,3,47,ink);h(x,57,2,44,'#ff4547');h(x,59,1,40,'#ffd277');
     for(let j=0;j<46;j+=5)h(x,57+j,2,1,'#792443');
     for(let j=0;j<4;j++)l(192+side*44,104+j*5,192+side*39,108+j*5,'#ff9862',2)
   }
   // A fan of stepped rays and a gold crown above the hand-lettered marquee.
   for(let i=-43;i<44;i+=9)l(192,42,192+i,26+A(i)*.22,'#f44b56',4);
   h(192,28,38,29,ink);h(192,30,36,26,gold);h(192,31,35,24,'#aa3447');h(192,33,33,20,'#3d1641');
   for(let x=-24;x<=24;x++){
     const q=R(10+Math.min(A(x)*1.1,24-A(x)));
     b(192+x,q,1,29-q,'#883039');b(192+x,q,1,26-q,gold);b(192+x,q,1,2,'#fff295')
   }
   for(const x of [-24,0,24]){o(192+x,10,3,3,'#e47738');o(192+x,9,2,2,ivory)}
   h(192,26,24,2,'#ffd67f');o(192,21,3,4,ink);o(192,20,2,3,red);b(191,19,2,1,ivory);
   glyph(192,37,2,'SLOT','#e43d48');glyph(192,35,2,'SLOT',ivory);
   for(const x of [165,219]){o(x,42,3,4,'#f75a59');o(x,42,2,2,gold)}
   h(192,57,36,39,gold);h(192,58,35,37,ink);
   for(const x of [169,192,215]){
     h(x,60,10,33,'#b47c8d');h(x,62,10,29,'#f6cfab');h(x,66,10,21,ivory);
     for(const [dx,dy,k] of [[0,2,'#732435'],[0,0,red],[-1,-1,'#ff714b']]){
       b(x-8+dx,67+dy,17,5,k);b(x-8+dx,72+dy,2,2,k);l(x+3+dx,71+dy,x-4+dx,81+dy,k,5)
     }
     b(x-6,67,11,1,ivory)
   }
   h(192,98,39,10,'#db894e');h(192,99,38,8,ink);
   for(const x of [178,192,206]){o(x,103,5,3,'#be2446');o(x,102,4,2,'#ff5748');h(x,101,2,1,ivory)}
   h(165,102,3,2,mint);h(218,102,4,2,gold);
   h(192,110,32,19,ink);h(192,112,29,15,'#67244a');h(192,113,28,13,'#401e45');
   for(let i=0;i<3;i++)for(const s of [-1,1])l(192+s*(25-i*6),117,192+s*(21-i*6),121,gold,2);
   o(192,119,6,6,'#ffd054');o(192,119,4,4,red);h(192,118,2,2,ivory);
   h(192,134,40,5,ink);h(192,135,38,2,'#ff466f');h(192,136,36,1,'#ffbe9b');
   gl(192,145,45,'#ed334e')
 }
 function hallLight(c,t){
   const {o,h,gl,cross}=pens(c);
   for(let i=-6;i<=6;i++){
     const x=192+i*8,col=(i+F(t*6))%3===0?ivory:'#df6937';
     o(x,31,1,1,col);h(x,140,1,2,col)
   }
   for(let i=0;i<6;i++){
     const x=i<3?19+i*45:365-(i-3)*45;
     if(S(t*4+i)>.5){h(x,46,17,1,ivory);gl(x,54,19,i%2?'#ff9358':mint)}
     if(S(t*2+i)>.9)cross(x+5,76,2)
   }
   for(const x of [145,239]){const y=60+F(t*28)%36;h(x,y,2,3,ivory);gl(x,y,14,'#ff774b')}
   for(let i=0;i<8;i++){
     const f=S(t*2+i*5);if(f>.5)cross(129+i*18,21+F(i*27%76),R(f*3),ivory)
   }
 }
 function park(c,phase){
   const {b,h,l,o,gl,grad,rand}=pens(c),pick=(a,e,n)=>[a,e,n][phase];
   const water=pick('#469eb9','#ab7084','#3a426f'),shade=pick('#225a51','#4c3e50','#1c2741');
   grad(0,68,pick('#459fe0','#7b5caa','#141a46'),pick('#fff9c4','#ffb269','#95578c'));
   const sun=phase===2?'#fff5d7':'#fffa9b',mx=247,my=phase===1?40:24;
   gl(mx,my,26,sun);o(mx,my,9,9,sun);o(mx,my-1,8,7,ivory);
   const cloud=pick('#fffbdf','#ffc993','#67558a');
   for(let i=0;i<17;i++)b(rand(374),7+rand(37),6+rand(24),1+rand(2),cloud);
   for(let j=0;j<2;j++)for(let x=0;x<=384;x+=3){
     const y=R(48+j*9+S(x*.044)*5+S(x*.087)*4+rand(3));
     b(x,y,3,78-y,j?pick('#689aa8','#a75c7c','#40365d'):pick('#8dc4cf','#d5838c','#5e487a'))
   }
   for(let x=0;x<385;x+=9){
     const y=43+rand(17);b(x,y,8,75-y,shade);b(x+1,y+1,2,6,'#ffffff35');
     for(let j=y+2;j<73;j+=4)b(x+4,j,2,2,rand(3)?'#ffffff30':'#ffdf93')
   }
   grad(70,108,water,pick('#75d3bf','#ffac72','#326579'));
   for(let i=0;i<230;i++)b(rand(384),70+rand(33),2+rand(10),1,i%3?'#fcd49a45':'#2b477146');
   for(let i=0;i<23;i++)b(mx-16+rand(29),70+rand(30),2+rand(10),1,'#ffe39399');
   // Tiled castle tower, gilded roof ornaments, stone base and tree-covered embankment.
   const cx=171;
   for(let j=0;j<12;j++)h(cx,60+j,29+j,1,'#555273');
   for(let i=0;i<48;i++)b(cx+rand(53)-26,62+rand(9),rand(5)+1,1,'#b4a39d');
   for(let j=0;j<4;j++){
     const y=49-j*10,r=23-j*4;
     h(cx,y,r,11,ivory);b(cx-r,y,6,11,'#b3998b');h(cx,y+1,r,2,'#c78460');
     for(let x=3-r;x<r;x+=5){b(cx+x,y+4,2,5,ink);b(cx+x,y+6,2,2,phase?gold:'#79979d')}
     for(let i=-r-6;i<=r+6;i++){
       const v=y-6+Math.min(5,F(A(i)*.45))-Math.max(0,A(i)-r-3);
       b(cx+i,v,1,y-v+1,ink);b(cx+i,v,1,2,'#35817d');b(cx+i,v,1,1,'#7fc29b')
     }
     for(let s of [-1,1]){b(cx+s*(r+5),y-7,2,4,gold);b(cx+s*(r+4),y-5,2,2,'#ffec91')}
   }
   h(cx,10,4,3,ink);h(cx,9,5,1,gold);
   for(let x=0;x<384;x+=7)if(x<145||x>195){
     o(x,66,7,6,shade);o(x,64+rand(4),6,5,pick('#407c62','#9a5e51','#29425a'))
   }
   for(let j=0;j<2;j++)for(let x=205;x<384;x++){
     const y=77+j*5-R(S((x-205)*.021)*11);
     b(x,y,1,3,'#602847');b(x,y,1,1,'#ff714d');
     if(x%8===0)b(x,y-2,2,9,red);
     if(x%22===0&&j===1)b(x,y+3,3,86-y,ink)
   }
   const grass=pick('#8ecb59','#bbb356','#388678'),low=pick('#4a974f','#9b6d45','#245060');
   grad(102,216,grass,low);
   for(let i=0;i<440;i++)b(rand(384),100+rand(116),rand(6)+1,1,rand(2)?'#182f5141':'#f1e78349');
   for(let y=175;y<216;y++){
     const r=(y-175)*.9+5+rand(4),x=182+S(y*.12)*11;
     h(x,y,R(r),1,pick('#edc57c','#d7835f','#79627a'));
     b(x-r+rand(R(r*2)),y,rand(5)+1,1,'#ffe99770')
   }
   for(let i=0;i<300;i++)b(rand(384),100+rand(6),3,2,rand(2)?low:shade);
   function crown(x,y,r){
     const base=pick('#994462','#973e5d','#423161'),leaf=pick('#ef8193','#e65977','#9c5188'),
       sunlit=pick('#ffb9b3','#ffa884','#d787ab');
     o(x,y,r,r-2,base);o(x,y-3,r-1,r-4,leaf);o(x-2,y-6,r-5,r-6,sunlit);
     for(let i=0;i<55;i++){
       const u=rand(r*2)-r,v=rand(r*2)-r;
       if(u*u+v*v<r*r)b(x+u,y+v,rand(5)+1,rand(3)+1,v<0?rand(2)?sunlit:'#ffe2be99':rand(2)?base:leaf)
     }
   }
   for(const s of [-1,1]){
     const x=192+159*s;
     o(x,126,44,7,'#261d504b');
     for(let j=0;j<64;j++){
       const u=x+R(S(j*.081)*4);
       h(u,62+j,8+F(j/27),1,ink);h(u+2,62+j,5+F(j/30),1,'#6d3543');b(u+5,62+j,2,1,'#a4564b')
     }
     l(x-4,88,x-45,50,ink,8);l(x+1,98,x+42,48,ink,7);
     for(let j=0;j<15;j++)crown(x+rand(102)-50,rand(52)+9,rand(14)+15);
     for(let j=0;j<6;j++)crown(x+rand(95)-47,58+rand(15),rand(8)+10);
     const u=192+s*125;
     h(u,87,2,42,ink);h(u,85,8,2,ink);h(u,84,5,2,ink);h(u,88,6,15,'#a62f48');h(u,88,5,15,'#ff633e');
     h(u,89,3,12,'#ffcc64');h(u,104,5,2,ink);h(u,126,5,3,ink);
     for(let j=0;j<4;j++)h(u,89+j*4,5,1,'#fe8b41');
     gl(u,93,21,'#ffbc61')
   }
   const blades=[pick('#276943','#704249','#143858'),pick('#439745','#aa6c37','#17606b'),pick('#96d744','#f5b245','#37b899'),pick('#d9f954','#fcdf73','#90d790')];
   for(let j=0;j<7;j++)for(let i=0;i<28;i++){
     const x=80+i*8+rand(5),y=123+j*8+rand(5);
     o(x,y,7,4,blades[0]);
     for(let n=0;n<5;n++){
       const u=x+rand(12)-6,v=y-rand(8)-3,a=u+rand(8)-4;
       l(u,y,a,v,blades[1],3);l(u+1,y-2,a,v,blades[2],2);b(a,v,2,2,blades[3])
     }
   }
   for(let j=0;j<100;j++){
     const x=rand(384),y=105+rand(112);
     if(x>75&&x<309&&y<173||A(x-185)<35&&y>182)continue;
     b(x,y,1,3,shade);h(x,y,1,2,[ivory,'#f06374','#ffdb45'][rand(3)])
   }
   for(let x=0;x<384;x+=6)if(x<143||x>237){
     const y=216-rand(5);o(x,y,7,6,shade);o(x,y-2,6,4,blades[1]);h(x,y-5,3,2,blades[2]);b(x-2,y-5,2,1,blades[3])
   }
 }
 function parkLife(c,t,p){
   const {b,l,cross,rand,gl}=pens(c);
   for(let i=0;i<46;i++)b(87+rand(202)+S(t*1.8+i)*4,80+rand(19),rand(7)+1,1,'#ffe3b5bb');
   for(let i=0;i<94;i++){
     const x=80+rand(224),y=126+rand(48),dx=R(S(t*3+x*.08+y*.04)*3);
     l(x,y-2,x+dx,y-8,['#6eba43','#d69639','#1c9183'][p],2);
     b(x+dx,y-9,2,2,['#daff7a','#ffe673','#73f7ad'][p])
   }
   for(let i=0;i<26;i++){
     const x=F((i*149+t*11+S(t+i)*13+384)%384),y=F((i*53+t*(7+i%7))%217);
     b(x,y,2,1,'#ffb1c5');b(x+1,y+1,2,1,'#ffe1d4')
   }
   for(let i=0;i<13;i++){
     const x=92+i*16+S(i+t*.59)*8,y=95+i*79%64+C(i+t)*5;
     if(S(t*2+i*5)>.2){cross(x,y,1,ivory);if(p)gl(x,y,6,'#ffea5c')}
   }
 }
 function garage(c,phase){
   const {b,h,l,o,gl,grad,rand,glyph}=pens(c);
   grad(0,103,['#639bcc','#784397','#142250'][phase],['#ffe8a8','#ff9072','#9d5486'][phase]);
   for(let x=70;x<314;x+=12){
     const y=43+rand(32);
     b(x,y,12,103-y,'#383560');b(x,y,1,103-y,'#7d6198');b(x+3,y-4,5,4,'#514368');
     for(let j=y+3;j<95;j+=6)for(let i=2;i<11;i+=4)b(x+i,j,3,2,rand(3)?'#45476e':rand(2)?'#ffad5a':'#7beae2')
   }
   grad(96,216,'#3a3a59','#28293e');
   b(0,79,384,4,ink);b(0,78,384,2,'#668aab');
   for(let x=16;x<384;x+=36)b(x,87,19,1,'#e3ae86');
   for(let x=0;x<384;x+=36)l(x,97,x*2-192,216,'#4e4c6e');
   for(const y of [109,130,156,188,214])b(0,y,384,1,'#1f2139');
   for(let i=0;i<134;i++)b(rand(384),106+rand(110),rand(14)+1,1,i%2?'#81ccff26':'#fb96aa1b');
   b(0,0,384,24,ink);
   for(let y=3;y<22;y+=4)b(0,y,384,2,'#344763');
   b(0,22,384,2,'#de675c');b(0,24,384,1,'#ffb44b');
   for(const s of [-1,1]){
     c.save();if(s===1){c.translate(384,0);c.scale(-1,1)}
     b(0,0,85,141,ink);b(0,3,70,134,'#3b4360');b(4,8,61,114,'#26283e');
     for(let y=9;y<128;y+=6)b(4,y,61,2,'#41415c');
     b(73,0,10,137,'#5b6078');b(75,0,2,137,'#91acc3');
     b(70,86,14,48,'#341c39');for(let i=0;i<5;i++)l(70,86+i*9,80,90+i*9,gold,4);
     b(84,26,3,67,mint);gl(88,66,28,'#57ded8');
     h(35,23,24,7,ink);h(35,25,22,3,'#76d6e8');h(35,26,21,1,ivory);
     o(36,60,21,21,ink);o(36,60,19,19,'#585a71');o(36,60,17,17,ink);
     b(3,97,62,40,ink);b(5,99,58,36,'#bd3650');
     for(let j=0;j<4;j++){b(6,102+j*8,55,6,'#762845');b(7,101+j*8,54,2,'#fa7c59');b(27,104+j*8,13,1,'#f9b0a3')}
     for(let i=0;i<4;i++){b(12+9*i,88,7,9,'#74c0c8');b(13+9*i,85,4,4,red);b(13+9*i,91,5,3,ivory)}
     for(let y=0;y<3;y++){
       o(58,141-y*8,19,5,ink);h(58,134-y*8,18,7,'#23233a');o(58,134-y*8,18,4,'#4c4960');o(58,134-y*8,10,2,ink)
     }
     for(let j=0;j<2;j++){
       const x=93+j*28,y=135-j*8;
       h(x,y,10,3,ink);
       for(let i=0;i<21;i++)h(x,y-i,7-F(i/3),1,(i>5&&i<10||i>13&&i<17)?ivory:red)
     }
     l(130,138,75,216,gold,4);l(134,138,79,216,ivory,1);
     for(let i=0;i<13;i++)l(88+i*4,14,88+i*4,28,i%2?ivory:ink,4);
     c.restore()
   }
   h(192,5,59,31,ink);h(192,7,57,27,gold);h(192,8,56,25,'#702742');h(192,10,54,21,'#23203a');
   glyph(192,15,2,'DRIVE','#1a7d9a');glyph(192,13,2,'DRIVE',mint);
   for(let i=0;i<2;i++)for(const s of [-1,1]){
     const x=192+s*(37+i*8);l(x+s*4,15,x,20,gold,2);l(x,20,x+s*4,25,gold,2)
   }
   // Black sedan, a lacquered bonnet, chrome grille, and glass highlighted by the bay.
   o(192,143,70,8,'#18142d96');
   for(let y=0;y<29;y++){
     const r=37+F(y*.53);h(192,72+y,r,1,ink);h(192,74+y,r-2,1,'#697798');h(192,76+y,r-4,1,'#253047')
   }
   for(let y=0;y<20;y++)h(192,78+y,35+F(y*.49),1,y<5?'#35506d':'#406785');
   for(let i=0;i<2;i++){
     const x=165+i*51;h(x,88,7,10,'#282a42');h(x,87,5,5,'#282a42')
   }
   for(let j=0;j<23;j++){
     b(177-j,78+j,11,1,'#a4e0ff66');b(191-j,78+j,3,1,'#c8faff88');b(221-j,78+j,7,1,'#ffbea44a')
   }
   h(192,78,1,6,ink);h(192,82,7,3,ink);
   h(192,59,14,13,ink);h(192,60,13,11,gold);h(192,61,12,9,'#ffec89');glyph(192,62,1,'TAXI',ink);
   h(192,72,36,2,'#7aa0be');
   for(const s of [-1,1]){
     const x=192+s*49;
     h(x,122,9,23,'#151329');h(x,142,8,4,'#151329');b(x-7,139,2,3,mid);
     l(x,103,x+10*s,93,ink,3);o(x+11*s,92,8,4,ink);o(x+12*s,91,6,2,'#526586')
   }
   for(let i=0;i<12;i++){
     h(192,99+i,52+F(i*.74),1,ink);h(192,99+i,48+F(i*.74),1,i<3?'#364b64':'#283451')
   }
   h(192,100,44,1,'#7a95ab');h(192,110,60,25,ink);h(192,112,58,22,'#31415c');h(192,115,58,16,ink);
   h(192,134,59,5,'#71869c');h(192,135,58,1,ivory);h(192,139,57,3,ink);
   for(const s of [-1,1]){
     const x=192+43*s;l(x-3*s,100,x+8*s,109,'#7394b5',2);l(x-10*s,100,x-15*s,109,'#485d7d');
     h(x,116,14,11,'#a88d71');h(x,117,13,9,'#f58237');h(x-4*s,117,9,9,'#ffe17c');h(x-4*s,118,8,7,ivory);
     b(x-5*s,117,1,9,'#f6bd75');h(x,128,13,1,'#8595ad');h(x,132,13,1,'#f7ab68')
   }
   h(192,113,26,20,'#98afc4');h(192,114,25,18,ink);
   for(let j=0;j<5;j++)h(192,116+j*3,24,1,'#93a6b7');
   for(let j=-20;j<22;j+=4)b(192+j,115,1,16,'#586481');
   o(192,122,4,4,ink);o(192,122,2,2,ivory);
   h(192,133,10,10,ink);h(192,134,9,8,'#18665e');h(192,136,7,1,ivory);
   for(let i=-6;i<8;i+=4)b(192+i,138,2,3,ivory)
 }
 function garageLife(c,t){
   const {b,h,o,l,gl}=pens(c);
   for(const s of [-1,1]){
     const x=192+156*s;
     for(let i=0;i<5;i++){
       const a=i*1.257+t*3*s;l(x-2,58,x+12*C(a)-2,58+12*S(a),'#515676',5);
       l(x,60,x+14*C(a),60+14*S(a),'#838697')
     }
     o(x,60,5,5,ink);o(x,60,3,3,'#ab96a4');
     for(let i=-12;i<=12;i+=4)h(x,60+i,F(Math.sqrt(256-i*i)),1,'#1c182c9e');
     for(let j=0;j<5;j++){
       const u=192+s*(63+j*8);b(u,16,4,8,'#da425e');b(u,20,4,4,ivory)
     }
     const u=192+s*40;
     gl(u,121,28+R(S(t*2)*4),'#ffd680');o(u+s*9,155,22,5,'#ffce8230');o(u+s*12,161,15,3,'#ffce8228')
   }
   gl(192,64,13+R(S(t)*3),'#ffe463')
 }
 let cached;
 function draw(c,{area,now=0,hour=12}){
   const phase=hour<5||hour>=19?2:hour<7||hour>=16?1:0;
   const scene=area==='hall'?hall:area==='garage'?garage:park;
   c.save();c.imageSmoothingEnabled=false;
   if(!cached||cached.area!==area||cached.phase!==phase){
     const doc=c.canvas?.ownerDocument||w.document;
     const pic=doc?.createElement?doc.createElement('canvas'):
       typeof OffscreenCanvas==='function'?new OffscreenCanvas(384,216):null;
     if(pic){
       pic.width=384;pic.height=216;
       const back=pic.getContext('2d');
       if(back){scene(back,phase);cached={area,phase,pic}}
     }
   }
   if(cached?.area===area&&cached.phase===phase)c.drawImage(cached.pic,0,0);
   else scene(c,phase);
   (scene===hall?hallLight:scene===garage?garageLife:parkLife)(c,now/1000,phase);
   c.restore()
 }
 w.TNAreas=Object.freeze({draw})
})(window);
