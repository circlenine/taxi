// A quiet night at the pier. Everything runs on the town's pausable clock.
(function(w){
 'use strict';
 const {round:R,sin:S,cos:C,min,max,floor:F,abs:A}=Math;
 const ink='#151a37',cream='#fff3c8',ice='#7deade',gold='#ffcf5b',hot='#ff6b67';
 // Name, adult length (cm), preferred cast, rarity, activity, back, belly, fins, shape.
 const fish=[
  ['アジ',12,32,0,0,0,'#5f9b9e','#f5edd7','#eebe57',0],
  ['ハゼ',7,19,0,0,1,'#8c6652','#ffcb86','#e49e5e',1],
  ['メバル',13,34,0,1,2,'#a04a46','#fdc46c','#de613a',2],
  ['イワシ',9,24,1,0,0,'#416ab1','#c3f0ff','#6894ba',0],
  ['クロダイ',27,60,1,1,0,'#37456b','#bac4d2','#647099',2],
  ['キス',11,30,1,1,1,'#a37472','#ffeac3','#efa986',1],
  ['スズキ',34,97,2,1,2,'#517b81','#ebf4c7','#72bf8b',0],
  ['マダイ',30,82,2,2,1,'#db4561','#ffd8b0','#ff7168',2],
  ['タチウオ',58,138,2,2,2,'#6e84c9','#e1fdff','#8cfaff',3],
  ['黄金のコイ',39,103,1,3,0,'#e88525','#fff8a2','#ffc842',4]
 ];
 function pens(c){
   function b(x,y,l,h,k){c.fillStyle=k;c.fillRect(R(x),R(y),R(l),R(h))}
   function l(x,y,u,v,k,d=1){
     const n=max(1,R(max(A(u-x),A(v-y))));
     for(let j=0;j<=n;j++)b(x+j*(u-x)/n,y+j*(v-y)/n,d,d,k)
   }
   function o(x,y,r,s,k){
     for(let j=-s;j<=s;j++){
       const n=R(r*Math.sqrt(1-(j/(s+.15))**2));b(x-n,y+j,2*n+1,1,k)
     }
   }
   function text(v,x,y,k=cream,size=13,align='center'){
     c.font='bold '+size+'px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';
     c.fillStyle=ink;c.fillText(v,x,y+1);c.fillStyle=k;c.fillText(v,x,y)
   }
   function spark(x,y,r,k=cream){b(x-r,y,r*2+1,1,k);b(x,y-r,1,r*2+1,k)}
   function light(x,y,r,k){
     const g=c.createRadialGradient(x,y,1,x,y,r);
     g.addColorStop(0,k+'83');g.addColorStop(1,k+'00');b(x-r,y-r,r*2,r*2,g)
   }
   function band(y,h,a,z){
     const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,z);b(0,y,384,h,g)
   }
   return {b,l,o,text,spark,light,band}
 }
 function sprite(c,id,x,y,scale=1,t=0){
   const spec=fish[id];if(!spec)return;
   const [,,,,,,back,belly,fin,shape]=spec;
   const {b,l,o,spark}=pens(c),wave=S(t*.007+id),tail=R(wave*2);
   c.save();c.translate(R(x),R(y));c.scale(scale,scale);
   const r=shape===3?15:shape===1?12:10,sz=[4,3,6,2,5][shape];
   for(let i=0;i<8;i++){
     const dy=tail*i/7,xx=r-4+i;
     l(xx,dy-i*.75,xx,dy+i*.75,ink);
     if(i<7)l(xx,dy-i*.75+1,xx,dy+i*.75-1,fin)
   }
   for(let j=-6;j<6;j++){
     const dy=sz+(shape===2?(j%2?1:3):shape===4?3:1);
     l(j,-dy,j+1,-2,ink);l(j,-dy+1,j+1,-2,fin)
   }
   for(let i=-r;i<=r;i++){
     const f=(i+1)/(r+1),m=max(1,R(sz*Math.sqrt(max(0,1-f*f))*(1-.29*f)));
     const u=shape===3?R(S(i*.25+t*.004)*1.5):0;
     b(i,u-m,1,m*2+1,ink);
     b(i,u-m+1,1,m,back);b(i,u+1,1,max(0,m-1),belly);
     if(!(i%3)&&m>2)b(i,u-m+1,1,1,'#ffffff92');
     if(i>-5&&i<7&&i%3===0){
       if(shape===2||shape===1)b(i,u-m+1,1,m,'#33194068');
       if(id===3||id===7)b(i,u-1,1,1,id===3?ink:ice);
       if(id===9){b(i,u-1,2,1,cream);b(i+1,u+1,1,1,fin)}
     }
   }
   o(-r+4,-1,2,2,ink);b(3-r,-2,2,1,cream);b(-r,1,2,1,ink);
   if(id===9){l(-r+1,2,-r-2,4,fin);spark(-5,-8,1,cream);spark(11,6,1,gold)}
   for(let i=0;i<5;i++)b(i-4,1+R(i*(.4+.2*wave)),1,3-F(i/2),fin);
   c.restore()
 }
 function scenery(c,hour){
   const {b,l,o,band,light,spark}=pens(c);
   const night=hour<5||hour>=19,dusk=hour<7||hour>=16,pick=(a,e,n)=>night?n:dusk?e:a;
   let seed=373;const rnd=n=>{seed=seed*16807%2147483647;return F(n*seed/2147483647)};
   band(0,67,pick('#3685c6','#70449e','#0b1537'),pick('#f5f8bc','#ffab67','#72539a'));
   const sun=pick('#fff3a7','#ffdb89','#f8efff'),y=night?22:dusk?33:19;
   light(246,y,33,sun);o(246,y,10,10,sun);o(244,y-2,7,7,'#fff7db');
   if(night)for(let i=0;i<47;i++)spark(rnd(384),rnd(48),i%7===0?1:0);
   else for(let i=0;i<25;i++)b(rnd(384),9+rnd(31),4+rnd(34),rnd(2)+1,'#ffe9c399');
   for(let j=0;j<2;j++)for(let x=0;x<384;x+=3){
     const ym=R(40+j*8+S(x*.053)*3+C(x*.12)*2+rnd(4));
     b(x,ym,3,65-ym,j?'#24345888':'#58678b77')
   }
   for(let i=0;i<384;){
     const h=6+rnd(18),v=6+rnd(12);b(i,64-h,v,h,'#28335a');b(i,64-h,2,h,'#415678');
     b(i+2,61-h,2,3,'#373961');
     for(let j=3;j<h;j+=4)for(let n=3;n<v;n+=4)b(i+n,62-j,2,1,rnd(3)?'#666c83':rnd(2)?gold:ice);
     i+=v+1+rnd(3)
   }
   // A suspension bridge passing through the illuminated warehouses.
   const tower=pick('#4f6079','#5c395e','#25203d');
   for(const x of [66,182,298]){
     b(x-2,24,4,47,tower);b(x-1,24,1,47,'#b78594');b(x-1,22,2,2,hot);
     for(let i=-58;i<58;i++){
       const dy=R(24+A(i)*.73-i*i*.0061);
       b(x+i,dy,1,1,tower);if(i%6===0){b(x+i,dy,1,52-dy,tower);b(x+i,dy,1,1,cream)}
     }
   }
   b(0,53,384,5,tower);b(0,53,384,1,'#e7896f');b(0,65,384,2,ink);
   band(67,150,pick('#53b3c9','#bd819b','#484476'),pick('#075877','#463777','#0a1e36'));
   for(let i=0;i<21;i++){
     const x=rnd(384),k=[gold,'#ff8865',ice][rnd(3)]+'3b';
     for(let j=0;j<24;j++)b(x+rnd(7)-3,68+rnd(39),1+rnd(8),1,k)
   }
   for(let i=0;i<132;i++)b(246+rnd(48)-24,67+rnd(68),1+rnd(11),1,sun+'5d');
   for(let i=0;i<137;i++)b(rnd(384),71+rnd(145),2+rnd(10),1,'#34547448');
   for(const x of [12,55,98]){b(x,153,9,49,ink);b(x+1,153,4,47,'#733e45');o(x+4,200,10,1,'#e19d7955')}
   b(0,152,114,10,ink);b(0,153,113,6,'#76414a');b(0,156,113,2,'#9c5552');
   for(let i=0;i<8;i++){
     const xx=i*14;b(xx,132,14,20,ink);b(xx,133,13,18,i%2?'#b16a54':'#99504c');
     b(xx,134,12,1,'#f7b070');b(xx,150,13,1,'#f0a264');
     for(let j=0;j<6;j++)b(xx+rnd(11),135+rnd(11),2,2,'#82414e88')
   }
   b(5,116,12,34,ink);b(6,117,8,31,'#7c4b48');o(11,116,6,2,'#dd985f');
   b(11,85,2,32,ink);b(10,84,21,2,ink);b(26,85,1,6,ink);b(21,91,11,15,ink);
   b(22,92,9,13,hot);b(24,93,5,11,gold);b(21,97,11,1,'#bf4851');light(26,98,22,gold);
   o(39,144,9,4,ink);b(30,135,17,9,'#74889d');o(38,135,9,4,'#9ac4de');o(38,135,7,3,'#395573')
 }
 function create({hour=12,hero=0,level=1,lures=0,records=[],random=Math.random,landed=()=>{},done=()=>{}}={}){
   const night=hour<6||hour>=18;
   const gear=max(0,min(3,F(lures)||0));
   let phase='ready',age=0,cast=0,id=0,cm=0,coins=0,record=false,fail='',near=0,delay=0;
   let distance=0,tension=0,burst=0,hold=0,slack=0,beat=0,elapsed=0,back;
   const clamp=x=>max(0,min(1,x));
   const meter=()=>.5-.5*C(age*2.6);
   const zone=n=>n<.34?0:n<.67?1:2;
   const zones=['手前','中ほど','沖'];
   const targets=zones.map((_,i)=>{
     const n=(i+.5)/3;
     return {n,x:195+n*140,y:160-n*65}
   });
   const biteWindow=1.8+gear*.13;
   // The canvas shortcut, the highlighted button and the angler's cue
   // must agree, even when a previous surge left the line under tension.
   const ease=()=>beat===2||tension>.65;
   function reset(next){phase=next;age=0}
   function miss(txt){fail=txt;reset('miss')}
   function pick(){
     const target=zone(cast);
     const weights=fish.map((f,i)=>{
       const preferred=(f[5]===(night?2:1));
       const location=f[3]===target?1:.13;
       return i===9?.05+min(.05,level*.002):[1,.6,.21][f[4]]*location*(preferred?1.6:1)
     });
     let r=random()*weights.reduce((a,k)=>a+k,0);
     id=weights.findIndex(v=>(r-=v)<0);if(id<0)id=0;
     const [,a,b]=fish[id];cm=R(a+random()*(b-a));
     coins=[5,10,19,34][fish[id][4]]+R((cm-a)/(b-a)*6);
     record=cm>(records[id]||0)
   }
   function fight(){
     reset('fight');burst=0;beat=0;tension=.18;hold=0;slack=0;elapsed=0;
     distance=9+cast*5+fish[id][4]*2
   }
   function launch(n){cast=n;pick();reset('cast')}
   function choose(k){
     if(phase==='done')return;
     if(k==='exit'){reset('done');done();return}
     if(phase==='ready'&&k==='cast'){launch(meter());return}
     if(k==='strike'&&(phase==='wait'||phase==='bite')){
       if(phase==='bite')fight();else miss('少し早かった！ ウキが沈んでから合わせよう');
       return
     }
     if(phase==='fight'){
       if(k==='reel'){hold=.41;slack=0}
       if(k==='relax'){hold=0;slack=.6}
     }
     if(k==='again'&&['miss','catch'].includes(phase))reset('ready')
   }
   function tap(x,y){
     if(x!==undefined&&(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=384||y<0||y>=216))return;
     if(phase==='ready'){
       // The three landing rings and corresponding lower buttons use
       // the same distances. A tap elsewhere times the moving meter.
       if(y>=168)launch(targets[F(x/128)].n);
       else{
         const ring=targets.find(o=>Math.hypot(x-o.x,y-o.y)<=25);
         if(ring)launch(ring.n);else choose('cast')
       }
     }else if(phase==='bite')choose('strike');
     else if(phase==='fight')choose(ease()?'relax':'reel')
   }
   function choices(){
     const out={id:'exit',label:'街へ戻る'};
     switch(phase){
     case 'ready':return [{id:'cast',label:'投げる',hint:true},out];
     case 'cast':case 'wait':return [{id:'strike',label:'沈むまで待つ',disabled:true},out];
     case 'bite':return [{id:'strike',label:'今！ 合わせる',hint:true},out];
     case 'fight':return [{id:'reel',label:'巻く',hint:!ease()}, {id:'relax',label:'ゆるめる',hint:ease()},out];
     case 'catch':case 'miss':return [{id:'again',label:'もう一度',hint:true},out];
     default:return []
     }
   }
   function step(dt){
     if(!Number.isFinite(dt)||dt<=0||phase==='done')return;
     age+=dt;
     if(phase==='cast'&&age>=.72){reset('wait');delay=2.1+random()*2.1;near=.7+random()*.25}
     if(phase==='wait'&&age>=delay)reset('bite');
     if(phase==='bite'&&age>biteWindow)miss('逃げた！ 「！」が出たら画面をタップ');
     if(phase!=='fight')return;
     elapsed+=dt;burst+=dt;
     if(burst>=3.8)burst=0;
     beat=burst<2?0:burst<2.7?1:2;
     hold=max(0,hold-dt);slack=max(0,slack-dt);
     const pulling=hold>0,run=beat===2,rest=slack>0;
     const stress=rest?-.91:pulling?(run?1.06:.25):run?.24:-.31;
     tension=clamp(tension+dt*stress*(stress>0?1-gear*.11:1));
     distance+=dt*(pulling?-(run?.65:3.1+gear*.4):rest?.46:run?.78:.08);
     if(tension>=1)miss('糸が切れた！ 赤い合図でゆるめよう');
     else if(elapsed>39)miss('バレちゃった！ 青い合図で何度も巻こう');
     else if(distance<=0){
       reset('catch');landed({id,cm,coins})
     }
   }
   function draw(c,tMs=0){
     const t=tMs*.001,{b,o,l,text,light,spark}=pens(c);
     c.save();c.imageSmoothingEnabled=false;
     if(!back){
       const doc=c.canvas?.ownerDocument||w.document;
       const image=doc?.createElement?doc.createElement('canvas'):
         typeof OffscreenCanvas==='function'?new OffscreenCanvas(384,216):null;
       if(image){
         image.width=384;image.height=216;
         const context=image.getContext('2d');if(context){scenery(context,hour);back=image}
       }
     }
     if(back)c.drawImage(back,0,0);else scenery(c,hour);
     function ripple(x,y,a){
       for(let j=0;j<28;j++){
         const d=j*.2244;
         b(x+R(a*17*C(d)),y+R(a*5*S(d)),2,1,a>.78?'#cef7ff55':'#ecfffeac')
       }
     }
     function splash(x,y,a){
       if(a<0||a>1)return;
       ripple(x,y,a*1.6);
       for(let i=0;i<15;i++)b(x+S(i*8)*24*a,y-(9+i*1.28)*4*a*(1-a),2,2,i%2?ice:cream)
     }
     for(let i=0;i<93;i++){
       const x=i*67%384+S(t+i)*5,y=69+i*41%144;
       b(x,y,i%7+1,1,S(t*2+i)>.6?'#f9efef93':'#1d385762')
     }
     for(let j=0;j<3;j++){
       const x=(t*21+j*128)%440-33,y=96+j*40+S(t+j)*3;
       o(x,y,11,4,'#06364d66');o(x-12,y+S(t*6)*2,3,4,'#06364d66');b(x+6,y-1,1,1,'#98c6c69f')
     }
     for(let j=0;j<3;j++){
       const x=(t*8+j*123)%421-26,y=49;
       b(x,y,15,4,ink);b(x+3,y-2,8,3,ink);b(x+4,y-1,6,2,ice);b(x+14,y+1,2,2,gold)
     }
     w.TNTownArt?.driver?.(c,{x:83,y:145,dir:1},hero,t,true);
     const fightOn=phase==='fight',biting=phase==='bite',floating=phase==='wait';
     const castIn=phase==='cast',u=castIn?clamp(age/.72):1;
     const bend=fightOn?tension*28+10:0,sway=R(S(t*2)*2);
     const tipX=145+(castIn?R(28*S(u*Math.PI)):0)+bend*.42;
     const tipY=64+sway+bend;
     let last=[88,135];
     for(let i=1;i<=24;i++){
       const a=i/24,x=88+(tipX-88)*a,y=135+(tipY-135)*a-S(Math.PI*a)*(7+bend*.43);
       l(...last,x,y,ink,i<6?4:2);l(...last,x,y,i%6===0?hot:i<6?'#b77551':gold);
       last=[x,y]
     }
     o(100,115,5,5,ink);o(100,115,3,3,'#bbc7c5');b(100,114,4,2,ink);
     const nib=floating&&((age>near&&age<near+.2)||(age>near+1&&age<near+1.2));
     const fx=195+cast*140,fy=160-cast*65;
     const bx=castIn?tipX+(fx-tipX)*u:fightOn?118+distance*10+S(t*6)*7:floating||biting?fx+S(t)*2:145;
     const by=castIn?tipY+(fy-tipY)*u-62*S(u*Math.PI):fightOn?145+S(t*3)*7:floating||biting?fy+(biting?12:nib?4:0)+S(t*4):96+sway;
     last=[tipX,tipY];
     for(let i=1;i<=20;i++){
       const a=i/20,x=tipX+(bx-tipX)*a,y=tipY+(by-tipY)*a+S(a*Math.PI)*(fightOn?4:12);
       l(...last,x,y,tension>.76&&fightOn?'#ff8277':'#fffadaae');last=[x,y]
     }
     if(floating||biting||fightOn){
       const y=biting||nib?fy:by;
       ripple(bx,y,(t*1.28)%1);ripple(bx,y,(t*1.28+.5)%1);
       if(floating)splash(bx,y,age/.48);
       if(biting)splash(bx,y,age/.45);
       if(fightOn){
         sprite(c,id,bx+8,by-1,1,tMs);
         splash(bx,by,age*2%1)
       }
     }
     if(!fightOn&&!biting){
       b(bx-1,by-13,3,13,ink);b(bx,by-13,1,7,cream);
       o(bx,by-4,4,5,ink);o(bx,by-4,3,4,cream);b(bx-3,by-6,7,3,hot);b(bx-2,by-7,5,2,hot);
       b(bx-1,by-1,3,1,ice);light(bx,by-8,7,gold)
     }
     function bar(x,y,width,h,value,k){
       b(x,y,width,h,ink);b(x+1,y+1,width-2,h-2,'#526481');
       b(x+1,y+1,(width-2)*clamp(value),h-2,k)
     }
     b(8,6,112,23,'#10152fea');text('なにわ桟橋',64,18,cream,14);
     const nickname=w.TNTown?.names?.[hero];
     if(nickname){
       b(125,6,146,23,'#10152fea');text(nickname,198,18,gold,13)
     }
     b(277,6,100,23,'#10152fea');text('釣り竿  Lv.'+(gear+1),327,18,ice);
     b(6,173,372,39,'#0d1830ee');b(7,173,370,1,'#68abbd');
     if(phase==='ready'){
       const d=meter(),focus=zone(d),colors=[ice,gold,'#ffa3a3'];
       b(162,37,214,26,'#132039f2');text('輪か下の距離をタップ！',269,50,cream,15);
       for(let i=0;i<3;i++){
         const {x,y}=targets[i];
         const active=focus===i,k=colors[i],left=8+i*123;
         b(left,175,121,35,active?'#304963':'#16273e');
         b(left,175,121,2,k);b(left+7,199,107,6,active?k:'#4a637b');
         text(zones[i],left+60,188,active?k:cream,14);
         o(x,y,17,7,ink);o(x,y,15,6,k);o(x,y,12,4,'#285770');
         if(active){spark(x,y,4);ripple(x,y,(t*1.2)%1)}
       }
       const x=10+362*d;b(x-3,195,7,15,ink);b(x-2,196,5,13,cream)
     }else if(castIn||floating){
       const tag=zones[zone(cast)];
       text(tag+'　'+R(5+cast*30)+' m　・　'+(castIn?'キャスト！':nib?'つついている…':'ウキに注目'),192,185,gold,14);
       text('「！」が出るまで待とう',192,202,cream,14)
     }else if(biting){
       b(bx-14,fy-50,28,32,ink);b(bx-12,fy-48,24,28,hot);text('!',bx,fy-34,cream,23);
       text('今だ！ 画面をタップ！',192,187,gold,18);
       bar(44,200,296,8,1-age/biteWindow,hot)
     }else if(fightOn){
       const warning=ease()?'ゆるめる！':beat===1?'もうすぐ暴れる！':'巻く！';
       const color=ease()?'#ff9184':beat===1?gold:ice;
       b(168,38,195,36,'#10162ff0');b(168,38,4,36,color);text(warning,264,52,color,17);
       bar(179,65,172,6,beat===2?(3.8-burst)/1.1:(2.7-burst)/2.7,color);
       text('糸の張り',49,185,cream);bar(88,179,174,11,tension,tension>.65?hot:ice);
       b(201,178,2,13,hot);text('残り '+Math.ceil(distance)+'m',318,185,gold,14);
       text('画面を連打すると、合図に合わせて操作',192,202,cream,13)
     }else if(phase==='miss'){
       text('惜しい！',192,185,hot,15);text(fail,192,202)
     }else if(phase==='catch'){
       b(102,31,244,135,ink);b(104,33,240,131,gold);b(106,35,236,127,'#183652');
       for(let i=0;i<88;i++)b(112+i*97%225,38+i*29%121,2,2,'#40789155');
       light(224,94,70,fish[id][6]);
       for(let i=0;i<9;i++){
         const a=i*2.4+t*.5;spark(224+92*C(a),92+32*S(a),1+i%2,i%2?gold:cream)
       }
       const rank=fish[id][4];
       text(['釣れた！','いい引き！','珍しい魚だ！','幻の一匹！'][rank],224,50,gold,16);
       sprite(c,id,224,91+S(t*4)*3,4,tMs);
       text(fish[id][0]+'  '+cm+' cm',224,143,cream,18);
       text(record?'自己ベスト更新！':'魚図鑑に記録した！',192,185,ice,14);
       text('街コイン  ＋'+coins,192,202,gold,14)
     }
     c.restore()
   }
   return {draw,step,tap,choices,choose,get state(){return phase}}
 }
 w.TNFishing=Object.freeze({create,sprite,species:fish.map(f=>f[0])})
})(window);
