// みんなの街 · 河原の小さなおばけたち。Draw and step are independent of wall time.
// The host spends MP at cast time and commits the final encounter result once.
(function(w){
 'use strict';
 const {floor,round,sin,cos,min,max,PI}=Math,ink='#201b39',white='#fff5d4',gold='#ffcf52';
 const roster=Object.freeze(['ネギぴょん','カニまる','コロたこ','ハネゴイ','ほたるん','ポンきち',
   '星かざりの鹿','あかつき鳥','つきかげ竜','からくり獅子']);
 const nature=[0,1,2,1,2,0,0,2,1,0];
 const type=['葉','雫','火'],colour=['#a1ec74','#87dbff','#ff9762'];
 const tones=[
   ['#7f5fa9','#b49de6','#ead8ff','#fff2ed','#ef868e'],
   ['#a33250','#e64946','#ff8751','#ffe5a3','#ffc943'],
   ['#b54f48','#f4853e','#ffca6e','#fff5b3','#d64163'],
   ['#304c99','#2393ca','#62e6e3','#edf9d4','#ff8051'],
   ['#594190','#8977dc','#c9adff','#fff9c0','#8ae9c2'],
   ['#734045','#b46534','#f7af4a','#ffe9ac','#8aefac'],
   ['#176362','#22a580','#a7ee82','#fffdcb','#ffbf42'],
   ['#973155','#f14840','#ff9b28','#fff4b2','#58dfec'],
   ['#482578','#6c43b7','#b898ff','#fff4e5','#64f1fa'],
   ['#632648','#c32b3a','#ff7639','#ffe49a','#71e1ce']
 ];
 function name(p){return p&&roster[p.id]?(p.rare?'★':'')+roster[p.id]:''}
 function pen(c){
   const box=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),a,b)};
   const oval=(x,y,rx,ry,color)=>{
     for(let j=-ry;j<=ry;j++){
       const a=round(rx*Math.sqrt(1-(j/(ry+.15))**2));
       box(x-a,y+j,2*a+1,1,color)
     }
   };
   const star=(x,y,s,color)=>{box(x-s,y,s*2+1,1,color);box(x,y-s,1,s*2+1,color)};
   const tile=(x,y,a,b,color)=>{box(x+2,y,a-4,b,color);box(x,y+2,a,b-4,color);box(x+1,y+1,a-2,b-2,color)};
   function label(s,x,y,size,color=white,align='left',width=384){
     c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
     c.font='bold '+size+'px system-ui, "Noto Sans CJK JP", sans-serif';
     c.fillText(s,x,y,width)
   }
   return {box,oval,star,tile,label}
 }
 // One pixel = one screen pixel in the field. The same animated poses appear
 // in combat and in the notebook; the body is registered to the feet.
 function sprite(c,p,x,y,scale=1,t=0,dir=1){
   if(!p||!tones[p.id])return;
   const id=p.id,tm=t*.001+id*.53,wave=sin(tm*5),wing=round(2*wave),bob=round(.66*wave);
   const rare=p.rare,fly=[3,4,7,8].includes(id);
   const [dark,base,light,milk,trim]=rare?
     (id%2?['#334b8c','#228892','#3bdfc9','#fff5b9','#fff359']:
       ['#903069','#fa5fa8','#ffc5d2','#ffffdc','#ffe044']):tones[id];
   const {box:b,oval:o,star}=pen(c);
   function bead(a,j,r,h,color,edge=ink){
     o(a,j,r,h,edge);if(r&&h)o(a,j,r-1,h-1,color)
   }
   function gem(a,j,col){
     b(a-1,j-1,3,3,ink);b(a-2,j,5,1,ink);b(a,j-2,1,5,ink);
     star(a,j,1,col);b(a,j,1,1,white)
   }
   function feather(a,j,length,rise,shade){
     for(let i=0;i<length;i++)b(a-i,j-round(i*rise/length),2,4,ink);
     for(let i=0;i<length-1;i++)b(a-i,j+1-round(i*rise/length),2,2,shade)
   }
   function antler(a,s){
     b(a-1,-21,3,7,ink);b(a+(s<0?-3:0),-22,4,3,ink);
     b(a+3*s-1,-24,3,5,ink);b(a,-21,1,6,gold);
     b(a+(s<0?-3:0),-21,4,1,gold);b(a+s*3,-23,1,3,white)
   }
   c.save();c.translate(round(x),round(y));c.scale(dir<0?-scale:scale,scale);
   if(rare){
     for(let i=0;i<3;i++)star(-11+i*10,-8-(tm*8+9*i)%16,1+(sin(tm*6+i)>0?1:0),i===1?'#fff680':'#fffcec')
   }
   c.translate(0,fly?wing-1:bob);
   if(id===0){
     // Long striped leek ears and a tuft of roots.
     bead(-8,-6-bob,3,3,white);
     for(const s of [-1,1]){
       const a=s<0?-4:4;
       b(a-2,-20,5,9,ink);b(a-1,-21,3,10,'#91cb56');b(a-1,-18,2,6,white);
       b(a+(s<0?-4:1),-22-bob,4,5,ink);b(a+(s<0?-3:1),-21-bob,2,4,'#3eaf73');
       b(a,-23,2,4,ink);b(a,-22,1,3,'#b9ff67')
     }
   }else if(id===1){
     for(const s of [-1,1]){
       const a=s*10,j=-9+s*wing;
       bead(a,j,4,4,base);o(a,j-1,3,2,light);
       b(a-3,j-5,2,3,ink);b(a+2,j-5,2,3,ink);
       b(a-2,j-4,5,2,light);b(a-1,j-5,2,3,ink);b(a-2,j,2,1,milk);
       for(let i=0;i<3;i++)b(s*(10-i)-1,-6+i*2,3,2,i%2?base:ink)
     }
   }else if(id===2){
     b(0,-20,2,10,ink);b(1,-19,1,6,white);
     bead(-6,-6,4,3,trim);bead(7,-6,3,3,trim)
   }else if(id===3){
     feather(-4,-11,9,6+wing,trim);feather(-4,-10,9,-7+wing,light);
     feather(-3,-14,4,5,dark);feather(1,-14,5,5,base);feather(4,-13,4,4,light)
   }else if(id===4){
     b(-1,-20,4,7,ink);b(0,-20,2,5,trim);gem(1,-20+wing,gold);
     for(const s of [-1,1]){bead(8*s,-10+s*bob,3,4,base);b(8*s,-13+s*bob,1,5,light)}
   }else if(id===5){
     bead(-9,-8-wing,4,6,base);b(-12,-9-wing,7,3,ink);b(-11,-12-wing,5,2,milk);
     for(const u of [-5,6]){bead(u,-15,3,3,dark);b(u-1,-16,2,2,trim)}
   }else if(id===6){
     for(const s of [-1,1]){antler(s*4,s);bead(s*8,-14,3,2,base)}
     bead(-8,-6,4,3,light);gem(-10,-7,trim)
   }else if(id===7){
     for(const s of [-1,1]){
       c.save();c.scale(s,1);
       for(let i=0;i<3;i++)feather(-4,-8-3*i,9+i,1+i*3+wing,i===0?trim:i===1?light:base);
       c.restore()
     }
     for(let i=0;i<3;i++)feather(i*3-2,-3,11-i,-3+i+bob,i===1?base:light)
   }else if(id===8){
     for(let i=0;i<13;i++){
       const a=-12+i*.73,j=-10+(7+wing)*(sin(i*.29)-.1);
       o(a,j,3,3,ink)
     }
     for(let i=0;i<13;i++)o(-12+i*.73,-10+(7+wing)*(sin(i*.29)-.1),2,2,i%3?light:base);
     gem(-12,-11,trim);feather(-2,-16,9,5,trim);feather(4,-15,5,6,milk)
   }else{
     for(let i=0;i<10;i++){
       const a=2*i*PI/10;
       bead(8*cos(a),-10+8*sin(a),4,4,i%2?base:light)
     }
     for(const s of [-1,1])gem(s*9,-14,trim)
   }
   if(!fly&&id!==2){
     for(const s of [-1,1]){
       const a=s*4+(wave*s>.55?s:0);
       b(a-2,-4,5,4,ink);b(a-1,-3,3,2,milk)
     }
   }
   if(id!==1&&id!==3){
     bead(0,-6,6,4,dark);o(1,-5,3,2,milk);
     if(id!==4&&id!==7)for(const s of [-1,1])bead(s*5,-6-s*bob,2,2,base)
   }
   const h=id===1?-8:-11;
   bead(1,h,8,6,dark);o(1,h-1,7,4,base);o(1,h-2,6,3,light);
   b(-3,h-4,4,1,milk);b(-5,h-3,2,1,milk);
   if(id===0||id===5||id===6||id===9)o(2,h+2,5,2,milk);
   if(id===1){for(const a of [-2,5])bead(a+1,h-5,2,3,milk)}
   if(id===2){
     for(let i=0;i<5;i++)bead(-6+i*3,-3+bob*(i%2),2,2,trim);
     o(1,-14,6,2,'#803b34');b(-3,-15,8,1,'#fff6bf');b(-2,-14,8,1,'#fff6bf');
     for(const i of [-3,1,3])b(i,-16+i%2,1,2,'#47b970')
   }
   if(id===3){feather(-3,-10,6,-3+wing,trim);b(0,-15,2,3,milk);b(3,-15,2,2,milk)}
   if(id===4){b(-4,-6,10,1,gold);b(-2,-3,6,2,ink);o(1,-2,1,1,trim)}
   if(id===5){
     bead(0,-17,4,2,'#3caf66');b(-2,-18,3,1,'#bded62');b(3,-19,2,2,ink)
   }
   if(id===6||id===8)gem(1,-15,trim);
   if(id===7){feather(1,-15,7,3,gold);feather(-1,-15,4,6,base)}
   if(id===9){bead(0,-17,5,2,ink);gem(0,-17,gold);b(-4,-8,2,2,white);b(6,-8,2,2,white)}
   const blink=tm%3.9<.14;
   for(const a of [-2,5]){
     const y=id===1?h-5:h-1;
     if(id===5)o(a,y,2,2,dark);
     b(a,y+3,2,1,id===2?trim:'#f08281');
     if(!blink){b(a,y-1,2,3,ink);b(a+1,y-1,1,1,'#fff')}
     else b(a,y,2,1,ink)
   }
   if(id===2){bead(2,-9,2,1,trim);b(2,-9,1,1,ink)}
   else if(id===7||id===3){b(0,-10,4,2,ink);b(1,-10,3,1,gold)}
   else if(id===9){b(-1,-10,6,3,ink);b(0,-8,4,1,'#ec6371')}
   else {b(1,h+1,2,1,ink);b(0,h+2,1,1,dark);b(3,h+2,1,1,dark)}
   if(id===4)for(const a of [-4,4])b(a,-4+bob,1,3,trim);
   c.restore()
 }
 function field(c,t,hour){
   const {box:b,star,oval:o}=pen(c),night=hour<5||hour>=19,dusk=hour>=16||hour<7;
   const sky=night?['#182449','#3f4b95','#b879ad']:dusk?['#995c9e','#ff916a','#ffda87']:['#489ad8','#96e2ff','#fff1bf'];
   const water=night?'#343e84':dusk?'#b96485':'#3e9bba',bank=night?'#305655':dusk?'#9d693c':'#509453';
   const bush=night?'#163535':dusk?'#533647':'#196052',blade=night?'#51a578':dusk?'#efa151':'#98cf5a';
   for(let j=0;j<3;j++){
     b(0,j*21,384,21,sky[j]);
     if(j<2)for(let x=0;x<384;x+=8)b(x,19+j*21,4,2,sky[j+1])
   }
   o(207,26,18,18,'#fffada28');o(207,26,12,12,white);
   if(night){
     o(203,23,10,10,sky[0]);for(let i=0;i<30;i++)star(i*71%384,i*29%37,i%5===0?1:0,'#fff8da')
   }
   for(let i=0;i<7;i++){
     const x=(t*3+79*i)%454-60,y=11+i*41%32;
     b(x,y,45,3,'#fffad642');b(x+13,y-3,26,3,'#fffad642');b(x+30,y+5,31,1,'#fffad68a')
   }
   for(let i=0;i<33;i++){
     const x=i*12-2,y=34+(23*i+11)%24;
     b(x,y,11,65-y,night?'#23254c':'#575c90');b(x+8,y,3,65-y,'#29275361');
     for(let j=y+2;j<61;j+=5)b(x+2,j,i%2?2:6,2,night?gold:'#a9bde0')
   }
   b(0,63,384,38,water);
   for(let i=0;i<60;i++)b((i*83+t*10)%397-10,64+i*29%35,2+i%10,1,i%3?'#ffe79583':'#a3ebff8c');
   for(let i=0;i<7;i++){
     b(5+i*62,53,8,18,ink);b(5+i*62,54,2,17,'#b97c62');
     b(13+i*62,58,4,5,ink);b(63+i*62,58,4,5,ink)
   }
   b(0,52,384,7,ink);b(0,53,384,2,'#e37851');b(0,49,384,1,ink);
   for(let i=0;i<35;i++)b(i*11,50,1,2,ink);
   const train=floor((t*35)%470)-88;
   for(let i=0;i<3;i++){
     const x=train+i*29;
     b(x,43,28,9,ink);b(x+1,44,26,7,'#e78e55');b(x+1,44,26,1,white);
     for(let j=0;j<5;j++)b(x+2+j*5,46,4,3,night?white:'#354467')
   }
   b(0,98,384,118,bush);
   for(let j=0;j<2;j++)for(let i=0;i<38;i++){
     const y=92+(i*17)%9+j*10;
     o(i*11,y,12,8,j?bank:bush);b(i*11-2,y-6,6,2,j?blade:bank)
   }
   b(0,108,384,60,bank);
   for(let i=0;i<86;i++){
     const x=i*83%384,y=111+i*43%55;
     b(x,y,4,1,bush);b(x+1,y-2,2,2,blade)
   }
   for(const [x,y,r] of [[284,109,78],[88,156,91]]){
     o(x,y+6,r,16,bush);o(x,y+2,r,16,blade);o(x,y-1,r-6,13,bank);
     o(x,y,r-22,8,'#19294270');
     for(let i=0;i<7;i++)b(x-30+i*12,y+10-i%3,4,1,bush)
   }
   for(const left of [false,true]){
     c.save();
     if(!left){c.translate(384,0);c.scale(-1,1)}
     for(let i=0;i<15;i++){
       const x=i*7%23,sway=round(sin(i+t*2)*1.8),y=112+i*4,h=13+i*8%14;
       for(let j=0;j<h;j++){
         const a=x+round((j/h)**2*(sway+i%7-1));
         b(a,y-j,j>=h-5?2:4,1,bush);b(a,y-j,j>=h-5?1:2,1,j>h-7?blade:bank)
       }
       if(i%3===0){star(x+3,y-h,2,night?'#a792ff':'#ff9aad');b(x+3,y-h,1,1,gold)}
     }
     c.restore()
   }
   for(let i=0;i<29;i++){
     const x=(i*73+t*4)%384,y=(i*37+sin(i+t)*6)%139+20;
     star(x,y,sin(t*4+i)>.65?1:0,night?'#ffe779':'#fffaa8')
   }
 }
 // Charge, trace an arc with branching filaments, then scatter sparks on impact.
 // The effects use only the animation's progress, never encounter randomness.
 function lightning(c,v){
   const {box,star}=pen(c),cyan='#72efff',violet='#9456fe';
   const charge=min(1,v/.29),reach=min(1,max(0,(v-.24)/.27)),burst=max(0,(v-.51)/.49);
   const x=135,y=104,r=round((9+14*charge)*(1-burst));
   for(let i=0;i<76&&r>1;i++){
     const angle=i*2*PI/76+v*4;
     if(i%19<16)box(x+cos(angle)*r,y+sin(angle)*r,2,2,i%3?cyan:white);
     if(i%4===0)box(x+cos(-angle)*(r+6),y+sin(-angle)*(r+6),3,3,violet);
     if(i%19===0)star(x+cos(angle)*r,y+sin(angle)*r,3,gold)
   }
   const points=[[x,y],[153,90],[167,96],[198,62],[190,84],[217,72],[236,83],[249,60],[245,77],[281,70]];
   function arc(path,progress,width,color){
     for(let i=1;i<path.length;i++){
       const [u,h]=path[i-1],[a,b]=path[i],steps=max(Math.abs(a-u),Math.abs(b-h));
       const limit=min(1,progress*(path.length-1)-(i-1));
       for(let j=0;j<=steps*limit;j++){
         box(u+(a-u)*j/steps-width,h+(b-h)*j/steps-width,2*width+1,2*width+1,color)
       }
     }
   }
   if(reach>0&&burst<.66){
     for(const [width,color] of [[5,'#43309c'],[4,violet],[2,cyan],[1,white]]){
       arc(points,reach,max(0,width-floor(burst*6)),color);
       if(width<=2){
         arc([[198,62],[211,41],[218,46],[239,25]],(reach-.33)*3,width-1,color);
         arc([[236,83],[224,99],[231,96],[221,112]],(reach-.67)*3,width-1,color)
       }
     }
   }
   if(burst>0){
     for(let i=0;i<18;i++){
       const angle=i*2*PI/18,d=(24+11*(i%4))*Math.sqrt(burst);
       const u=281+cos(angle)*d,h=70+sin(angle)*d;
       const radius=round((i%2?6:4)*(1-burst));
       if(radius){star(u,h,radius+1,violet);star(u,h,radius,i%3?cyan:gold);star(u,h,1,white)}
     }
   }
 }
 function encounter({buddy=null,hour=12,hero=0,level=1,charm=0,stats=null,random=Math.random,done=()=>{}}={}){
   const a=buddy&&roster[buddy.id]?{...buddy}:null,bond=p=>min(99,max(1,floor(p?.level)||1));
   const night=hour<6||hour>=18;
   const bin=night?[0,1,2,3,4,4,5,5]:[0,0,1,1,2,3,4,5];
   const odds=(1+max(0,min(3,floor(charm)||0)))/32;
   const foe={id:bin[min(7,floor(random()*8))],rare:random()<odds,level:1};
   const seen=[foe],rank=min(18,max(1,floor(level)||1)),total=17+rank+floor(random()*4);
   const maxHP=22+rank+min(8,bond(a)),adv=a?((nature[a.id]-nature[foe.id]+3)%3):0;
   // 葉 > 雫 > 火 > 葉. A guarded turn blocks the blow and charges a counter.
   const damage=5+floor(rank/3)+(adv===2?2:adv===1?-1:0)+min(3,floor(bond(a)/3));
   const magic=typeof stats?.cast==='function',cost=15;
   const mp=()=>Number.isFinite(stats?.mp)?max(0,min(100,floor(stats.mp))):0;
   const startHP=Number.isFinite(stats?.hp)?max(1,round(maxHP*min(100,stats.hp)/100)):maxHP;
   let phase='fight',elapsed=0,hp=startHP,enemy=total,charged=false,turn=0,failures=0,animation=null;
   let partner=a,won=false,caught=false,fused=false,coins=0,completed=false;
   let message=foe.rare?'きらり！ 色違いの'+name(foe)+'が現れた！':name(foe)+'が 草むらから飛び出した！';
   const heavy=()=>turn%3===1;
   const threat=()=>(heavy()?13:5)+floor(rank/5);
   const rate=()=>min(100,18+round((1-enemy/total)*86)+failures*22);
   function fusion(){
     let id=6+((a.id*5+foe.id+1)%4);
     if(id===a.id)id=6+(id-5)%4;
     return {id,rare:!!(a.rare||foe.rare),level:min(99,bond(a)+1)}
   }
   function stage(next,msg){phase=next;message=msg}
   function friends(){
     if(a)stage('swap',name(foe)+'が 仲間になりたそうに見ている…');
     else stage('invite',name(foe)+'が 仲間になりたそうに見ている…')
   }
   function finish(){
     if(completed)return;
     completed=true;done({buddy:partner,seen,won,caught,fused,coins})
   }
   function win(){
     won=true;coins=foe.rare?24:6+rank;
     if(a)partner={...a,level:min(99,bond(a)+1)}
   }
   function anim(kind,span,msg,after){
     message=msg;
     animation={kind,span,age:0,after}
   }
   function counter(guarded){
     const dmg=guarded?0:threat();
     anim('counter',.55,guarded?'守りきった！ 次は２倍の反撃！':name(foe)+'の攻撃！  体力 −'+dmg,()=>{
       hp=max(0,hp-dmg);turn++;
       if(!hp)stage('end','力尽きた…　少し休んでから再挑戦しよう。');
       else message=guarded?'守りきった！　反撃の準備完了！':
         heavy()?'敵が大技を狙っている！':enemy<=total*.45?'弱ってきた！ ほたる玉を投げるチャンス！':'ほたる玉の成功率が上がった！'
     })
   }
   function choices(){
     if(completed||animation)return [];
     const rows={
       fight:[['hit',charged?'反撃 ×2':'攻撃'],['block','守ってためる'],['orb','ほたる玉 '+rate()+'%'],['leave','逃げる']],
       invite:[['adopt','仲間にする'],['stay','見送る']],
       swap:[['replace','入れ替え'],['fuse','合体する'],['stay','今のまま']],
       replace:[['adopt','さよならして交代'],['back','戻る']],
       fuse:[['combine','２体を合体'],['back','戻る']],
       end:[['exit','草むらに戻る']]
     };
     if(magic)rows.fight.splice(2,0,['magic','雷撃 '+cost+'MP']);
     const best=heavy()||hp<=threat()&&!charged?'block':rate()>=75?'orb':'hit';
     return rows[phase].map(([id,label])=>{
       const disabled=id==='magic'&&mp()<cost;
       return {id,label:disabled?'雷撃　MP不足':label,disabled,hint:phase==='fight'?id===best:id==='exit'}
     })
   }
   // Only the two combatants are actionable. In particular a second tap
   // after a finishing blow can never confirm a swap, fusion or farewell.
   function tap(x,y){
     if(completed||animation||phase!=='fight'||!Number.isFinite(x)||!Number.isFinite(y))return false;
     if(x>=237&&x<=339&&y>=3&&y<110)return choose('hit');
     if(x>=41&&x<=136&&y>=79&&y<165)return choose('block');
     return false
   }
   function choose(id){
     if(!choices().some(x=>x.id===id))return false;
     switch(id){
       case 'leave':case 'exit':finish();break;
       case 'magic':case 'hit':{
         const bolt=id==='magic';
         if(bolt&&(mp()<cost||!stats.cast())){
           message='MP不足！ 街の「お世話」でお水を飲もう。';return false
         }
         const dmg=(damage+(bolt?7+floor(rank/4):0))*(charged?2:1);charged=false;
         anim(id,bolt?1.02:.46,(bolt?'雷撃！  ':'とびこみアタック！  ')+dmg+' ダメージ！',()=>{
           enemy=max(0,enemy-dmg);
           if(!enemy){win();friends()}else counter(false)
         });break
       }
       case 'block':
         charged=true;counter(true);break;
       case 'orb':{
         const ok=random()*100<rate();
         anim('orb',1.25,'光を集めて…　ほたる玉、いけっ！',()=>{
           if(ok){
             win();
             if(a)stage('swap',name(foe)+'を捕まえた！ どうする？');
             else chooseFriend()
           }else{
             failures++;anim('break',.48,'飛び出した！ 次は捕まりやすいぞ。',()=>counter(false))
           }
         });break
       }
       case 'adopt':chooseFriend();break;
       case 'replace':stage('replace',name(a)+'に さよならしていい？');break;
       case 'back':friends();break;
       case 'fuse':stage('fuse','２体は１体になり、元に戻せません。');break;
       case 'combine':
         caught=fused=true;partner=fusion();seen.push(partner);
         anim('fuse',1.24,'ふたつの光が ひとつになる…',()=>stage('end',name(partner)+'が誕生した！'));break;
       case 'stay':stage('end',a?name(foe)+'を見送った。相棒はレベル '+bond(partner)+'！':name(foe)+'は 草むらへ帰っていった。');break
     }
     return true
   }
   function chooseFriend(){
     partner=foe;caught=true;
     if(a)anim('bye',1.15,'ありがとう、'+name(a)+'！ また会おう！',()=>stage('end',name(foe)+'が仲間になった！'));
     else stage('end',name(foe)+'が仲間になった！')
   }
   function step(dt){
     if(completed||!Number.isFinite(dt)||dt<=0)return;
     elapsed+=dt;
     while(animation&&dt>0){
       const remain=animation.span-animation.age;
       if(dt<remain){animation.age+=dt;break}
       const after=animation.after;animation=null;dt-=remain;after()
     }
   }
   function draw(c,t=elapsed*1000){
     const {box:b,oval:o,star,tile,label}=pen(c),sec=t*.001;
     c.save();c.imageSmoothingEnabled=false;field(c,sec,hour);
     function panel(x,y,width,h,edge){
       tile(x,y,width,h,ink);tile(x+1,y+1,width-2,h-2,edge);tile(x+2,y+2,width-4,h-4,'#12182eee')
     }
     function badge(x,y,p,n,amount,cap,isHero){
       const hasMP=isHero&&magic;
       panel(x,y,157,hasMP?52:42,isHero?'#5be8de':p.rare?gold:'#ff9569');
       if(isHero&&!a&&w.TNTownArt)w.TNTownArt.icon(c,hero,x+5,y+3);
       else{
         const i=nature[p?.id??0];
         tile(x+6,y+6,19,18,colour[i]);label(type[i],x+15,y+15,13,ink,'center')
       }
       label(n,x+29,y+15,14,p?.rare?gold:white,'left',119);
       label('HP',x+7,y+31,11,white,'left',18);
       b(x+28,y+28,70,7,'#3d435f');
       b(x+28,y+28,round(70*amount/cap),7,amount>cap*.32?'#55deb1':'#ff8757');
       b(x+28,y+28,round(70*amount/cap),2,'#ffffff55');
       label(amount+'/'+cap,x+150,y+31,12,white,'right',47);
       if(hasMP){
         const amount=mp(),tint=amount<cost?'#ffb667':'#7cdcff';
         b(x+7,y+40,91,5,'#3d435f');b(x+7,y+40,round(91*amount/100),5,tint);
         label('MP '+amount,x+150,y+43,11,tint,'right',47)
       }
     }
     const kind=animation?.kind,v=animation?animation.age/animation.span:0,arc=sin(v*PI);
     const plus=kind==='fuse'?v:0,leap=kind==='hit'?arc:0,enemyLeap=kind==='counter'?arc:0;
     const cast=kind==='magic',recoil=cast&&v>.51?sin(PI*(v-.51)/.49):0;
     const hereX=88+round(leap*91+plus*104-(kind==='bye'?151*v:0));
     const hereY=156-round(leap*37+plus*22+(cast?arc*9:0));
     const awayX=284-round(enemyLeap*88+plus*92-recoil*14),awayY=108-round(enemyLeap*15-plus*26+recoil*8);
     let hint='';
     if(phase==='end'&&caught){
       sprite(c,partner,192,151,4,t,1);
       for(let i=0;i<18;i++)star(192+sin(i)*67,20+(i*43+sec*32)%135,1+i%3,i%2?gold:white);
       panel(127,9,130,25,gold);label('相棒　Lv.'+bond(partner),192,22,14,gold,'center')
     }else{
       if(a)sprite(c,a,hereX,hereY,3,t,kind==='bye'?-1:1);
       else{
         c.save();c.translate(hereX-33,hereY-66+round(sin(sec*5)));
         if(w.TNTownArt)w.TNTownArt.icon(c,hero,0,0,3);
         else {o(33,40,26,26,ink);label('挑戦',33,40,15,gold,'center')}
         c.restore()
       }
       if(kind!=='orb'||v<.57)sprite(c,foe,awayX,awayY,3,t,-1);
       if(charged&&phase==='fight'){
         for(let i=0;i<7;i++){
           const x=hereX+44+i%2*4-round((i-3)**2*1.5),y=hereY-67+i*10;
           tile(x,y,7,10,ink);tile(x+1,y+1,5,8,i===floor(sec*14)%7?white:'#6fffee')
         }
         for(let i=0;i<4;i++)star(hereX+31-i*19,hereY-8-((i*17+sec*35)%74),2,gold)
       }
       if(cast)lightning(c,v);
       if(kind==='orb'){
         const u=min(1,v/.57),x=105+u*179+round(4*sin(v*50)),y=121-u*43-53*sin(PI*u);
         if(u===1)o(x,y,21,21,'#ffdf6188');
         o(x,y,13,13,ink);o(x,y,11,11,'#088482');o(x,y,9,9,'#a9ffb8');
         b(x-6,y-13,13,3,gold);b(x-6,y+10,13,3,gold);
         for(let j=-7;j<=7;j++){
           const width=7-Math.abs(j);
           b(x-width,y+j,1,1,ink);b(x+width,y+j,1,1,ink)
         }
         star(x,y,6,'#fff9bf');b(x-2,y-2,5,5,'#fff')
       }
       if(kind==='break'||leap>.6||enemyLeap>.6||plus>.6){
         const x=kind==='fuse'?192:kind==='break'?284:leap?228:152;
         for(let j=0;j<12;j++)star(x+sin(j*11)*v*52,106+cos(j*11)*v*38,1+j%4,j%2?'#fff':gold)
       }
       badge(8,7,foe,name(foe),enemy,total,false);
       badge(219,magic?110:120,a,a?name(a)+' Lv.'+bond(a):w.TNTown?.names?.[hero]||'あなた',hp,maxHP,true);
       if(phase==='fight'&&!kind){
         const danger=heavy()||threat()>=hp;
         const text=(heavy()?'大技':'次の攻撃')+'　−'+threat()+' HP';
         panel(8,53,137,24,danger?'#ff7955':'#98d2e8');
         label(text,76,65,14,danger?'#ffae81':white,'center',127);
         // These corner cues stay outside both the opponent and the
         // player's silhouette. Matching colours link the cues to the UI.
         const mark=(x,y,accent)=>{
           for(const s of [-1,1])for(const z of [-1,1]){
             const u=x+s*40,v=y+z*36;
             b(u-(s===1?8:0),v,10,2,ink);b(u,v-(z===1?8:0),2,10,ink);
             b(u-(s===1?8:0),v+1,9,2,accent);b(u+1,v-(z===1?8:0),2,9,accent)
           }
         };
         mark(88,121,danger?gold:'#87dec7');mark(284,65,charged?gold:'#fff1bd')
       }
     }
     if(phase==='fight'){
       const advantage=adv===2?'相性有利　':adv===1?'相性不利　':'';
       hint=kind?'':charged?'敵をタップで反撃！　威力２倍':
         heavy()||hp<=threat()?'自分をタップ！ 攻撃を防いで次の威力２倍':
         rate()>=75?'今がチャンス！　ほたる玉で仲間にしよう':
         advantage+'敵タップで攻撃　自分タップで防御'
     }else if(phase==='fuse')hint='合体後　'+name(fusion())+'  Lv.'+bond(fusion());
     else if(phase==='replace')hint='新しい相棒　'+name(foe);
     else if(phase==='end')hint=won?'勝利！　街コイン ＋'+coins:'次は大技を防いで反撃してみよう。';
     else hint=a?'連れて歩ける相棒は１体まで。':'仲間にすると うしろをついてくるよ。';
     panel(5,166,374,48,foe.rare?gold:'#8ad2bf');
     label(message,192,hint?180:186,15,white,'center',354);
     if(hint)label(hint,192,200,13,gold,'center',354);
     else if(animation){
       b(19,201,346,4,'#414768');b(19,201,round(346*v),4,'#6cd5d4')
     }
     c.restore()
   }
   return {draw,step,choices,choose,tap}
 }
 w.TNWild=Object.freeze({roster,name,sprite,encounter})
})(window);
