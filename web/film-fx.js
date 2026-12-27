// Transparent motion pass. The cabinet owns the clock, including freezes and skips.
((root)=>{
'use strict';
const {sin,cos,PI,abs,min,max,floor,exp}=Math,tau=2*PI;
const unit=x=>x-floor(x),sat=x=>min(1,max(0,x)),ease=x=>(x=sat(x),x*x*(3-2*x));
const noise=Array.from({length:512},(_,i)=>unit(1947.45*sin(i*78.371+143.242)));
const r=i=>noise[i&511];
function path(c,a,fill,stroke,size=1){
 c.beginPath();c.moveTo(a[0],a[1]);
 for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=size;c.strokeStyle=stroke;c.stroke()}
}
function dot(c,x,y,a,b,color,angle=0){
 c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);c.fillStyle=color;c.fill()
}
function light(c,x,y,size,rgb,energy=1){
 if(size<=0||energy<=0)return;
 const g=c.createRadialGradient(x,y,0,x,y,size);
 g.addColorStop(0,'rgba('+rgb+','+sat(energy)+')');
 g.addColorStop(.29,'rgba('+rgb+','+(sat(energy)*.35)+')');
 g.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)
}
function star(c,x,y,size){
 if(size<1)return;
 c.save();c.translate(x,y);c.scale(size,size);
 path(c,[0,-.85,.13,-.13,1.6,0,.13,.13,0,.85,-.13,.13,-1.6,0,-.13,-.13],'#fff6cc');
 c.restore()
}
function drizzle(c,t,windshield){
 const age=unit(t/4.7),w=age<.31?sin(age*PI/.31)**2:0;
 for(let d=0;d<3;d++){
  c.strokeStyle=['#afd7ff54','#d6e7ff66','#e9eaff73'][d];c.lineWidth=d*.6+.85;c.beginPath();
  for(let j=0;j<52-d*14;j++){
   const n=j+75*d,y=unit(r(n)+t*(.92+d*.85+r(n+4)*.25))*340;
   const x=260+unit(r(n+10)+t*.022)*690-y*.166;
   if(windshield&&w>0&&x<743&&(268-y)<(740-x)*.86*w)continue;
   c.moveTo(x,y);c.lineTo(x-2-d*2,y+9+d*9)
  }
  c.stroke()
 }
 for(let i=0;i<12;i++){
  const p=unit(r(i)+t*1.8),x=331+r(i+20)*265,y=208+59*r(i+50),s=1+p*14;
  c.beginPath();c.ellipse(x,y,s,s*.19,0,0,tau);c.strokeStyle='rgba(255,225,209,'+(.6*(1-p))+')';c.lineWidth=1.4;c.stroke()
 }
 if(windshield&&w>.035){
  c.save();c.translate(747,353);c.rotate(Math.PI+.17+w*.96);
  path(c,[0,0,203,-32,436,-19],null,'#060812f2',9);
  path(c,[160,-20,419,-20,534,-12],null,'#171b2a',13);
  path(c,[160,-26,419,-26,534,-18],null,'#88aac582',2);
  c.restore()
 }
}
// Wheel angle is derived from displacement, so that it also tracks the slower bridge pass.
function taxi(c,x,y,s,travel){
 c.save();c.translate(x,y);c.scale(s,s);
 dot(c,0,0,175,7,'#080714b3');
 const body=c.createLinearGradient(0,-100,0,0);
 ['#8798b4','#16172c','#172236','#635658','#0c0d19','#222239','#050915'].forEach((clr,i)=>body.addColorStop(i/6,clr));
 path(c,[-166,-22,-164,-62,-112,-67,-62,-103,27,-104,89,-68,153,-55,166,-44,166,-15,155,-11,-149,-11],body,'#101124',4);
 path(c,[-101,-66,-57,-98,22,-98,76,-68], '#0a1427','#c9b9ad',3);
 path(c,[-95,-68,-55,-95,-9,-95,-21,-70],'#344465');
 path(c,[-12,-70,-4,-95,20,-95,53,-78,2,-70], '#6d889c');
 path(c,[-105,-64,93,-66,153,-53,117,-52,-60,-55],'#d7d5e5a0');
 path(c,[-105,-37,100,-37],null,'#b4905e',4);
 for(const x of [-102,-17,81])path(c,[x,-63,x-3,-48,x+2,-19],null,'#080814',2);
 for(const x of [-93,-5]){c.fillStyle='#dee4ff';c.fillRect(x,-58,16,4)}
 dot(c,35,-40,13,13,'#c5a164');dot(c,35,-40,9,9,'#15263a');dot(c,35,-40,6,6,'#80d6ce');
 path(c,[-38,-105,-33,-117,-6,-117,1,-105],'#fff0b3','#1f1a28',2);
 for(const dx of [-108,110]){
  c.save();c.translate(dx,-22);c.rotate(travel/23);
  dot(c,0,0,24,24,'#090910');dot(c,0,0,17,17,'#7c8ba1');dot(c,0,0,14,14,'#22293b');
  for(let n=0;n<6;n++){c.rotate(PI/3);path(c,[-2,0,-2,15,3,15,2,0],'#d3d2d7')}
  dot(c,0,0,5,5,'#a98b56');c.restore()
 }
 c.globalCompositeOperation='lighter';
 path(c,[-167,-54,-132,-52,-139,-42,-167,-43],'#ff2a43');
 path(c,[132,-53,163,-47,161,-37,141,-38],'#ffefb1');
 light(c,155,-44,54,'255,218,131',.92);
 light(c,-156,-48,48,'255,24,45',.96);
 light(c,-18,-115,24,'255,212,82',.66);
 c.restore()
}
function street(c,t,i){
 drizzle(c,t,i===1||i===2);
 const fog=.52+.15*sin(t*3);
 light(c,886,98,58,'255,172,42',fog);
 light(c,825,238,77,'248,6,55',fog);
 for(let j=0;j<4;j++){
  const p=unit(.51*t+r(j)),x=240+679*p;
  c.fillStyle=['#f15a584a','#eeecbd45','#47c2fe72','#fc775161'][j];
  c.fillRect(x,202+j*13,50+90*r(j),2.7);
 }
 if(i===2){
  const x=unit(t*.329)*1360-200;
  taxi(c,x,264,.73,x/.73)
 }
}
function clue(c,t,photo){
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<9;i++){
  const x=518-unit(t*.24+r(i))*450,y=23+r(i+31)*116;
  const e=sin(PI*sat((x-68)/450))**2;
  light(c,x,y,14+21*r(i+11),i%2?'37,139,255':'246,125,110',.57*e)
 }
 const q=unit(t*.36);
 if(photo){
  const x=671+q*213,y=201-q*97;
  light(c,x,y,53,'255,185,86',.35*sin(PI*q));
  star(c,x,y,15*sin(PI*q)**5);
  // Brief focus brackets on the wheel in the photograph.
  const b=17+10*(1-ease(q*1.6));
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const x=822+dx*b,y=117+dy*b;
   path(c,[x-dx*10,y,x,y,x,y-dy*9],null,'rgba(255,235,201,'+sin(q*PI)*.89+')',2.5)
  }
 }else{
  const x=533+q*230,y=183-q*69;
  light(c,x,y,56,'255,173,41',.74*sin(PI*q));
  star(c,x,y,19*sin(PI*q));
  const pulse=.5+.5*cos(t*4);
  light(c,691,223,54,'210,12,4',.32*pulse);
  star(c,772,95,16*pulse)
 }
 c.restore()
}
function dawn(c,t,i){
 const glow=.54+.19*sin(t*1.9);
 light(c,399,153,103,'255,179,80',glow);
 star(c,399,153,16+9*sin(t*1.9));
 c.fillStyle='#ffe0a58a';
 for(let n=0;n<23;n++){
  const x=400+sin(t*2+n)*r(n)*38,y=207+r(n+46)*52;
  c.fillRect(x,y,5+18*r(n+53),2)
 }
 if(i<9){
  c.save();c.beginPath();c.rect(229,134,307,73);c.clip();
  const x=unit(t*.195)*414+173;
  taxi(c,x,201,.22,x/.22);
  c.restore()
 }else{
  // Separate bowed phrases rise with the morning light.
  for(let j=0;j<5;j++){
   const p=unit(t*.18+j*.2),x=651-p*309,y=166-114*p+16*sin(2*PI*p+t+j*.61);
   c.save();c.globalAlpha=.94*sin(PI*p);c.translate(x,y);c.rotate(.24);
   dot(c,0,0,9,6,'#ffe9a4',-.56);
   path(c,[7,0,7,-31,17,-19,17,-13,8,-23,8,0],'#ffe6a0','#ffefbf',2);
   c.restore()
  }
 }
 for(let j=0;j<24;j++){
  const q=unit(t*(.13+.15*r(j))+r(j+11)),x=370+460*r(j+57)-84*q+44*sin(5*q+j);
  dot(c,x,q*330-20,3+6*r(j+8),.9+3*abs(sin(t*3+j)),j%3?'#ffb9bbce':'#fff7d8c9',j+q*11)
 }
}
function firework(c,t,x,y,size,color,period){
 const u=unit(t/period)*period;
 if(u<.68){
  const q=u/.68,h=224+(y-224)*q*(1.55-.55*q);
  path(c,[x,h,x,h+23*(1-q*.54)],null,color,2.3);
  light(c,x,h,15,'255,195,108',.87);return
 }
 const age=u-.68;if(age>1.78)return;
 const radius=size*(1-exp(-2*age)),previous=size*(1-exp(-2*max(0,age-.31)));
 c.save();c.globalAlpha=sat((1.76-age)*1.13);c.globalCompositeOperation='lighter';
 light(c,x,y,70,'255,202,134',exp(-age*6));
 for(let layer=0;layer<2;layer++){
  c.beginPath();c.lineWidth=layer?2:2.6;c.strokeStyle=layer?'#ffe5bf':color;
  const count=layer?21:42;
  for(let i=0;i<count;i++){
   if(age>1+r(i)*.87)continue;
   const a=(i+.4*r(i+3))*tau/count,k=(layer?.6:1)*(.86+r(i+24)*.25),dx=cos(a)*k,dy=sin(a)*k;
   c.moveTo(x+dx*previous,y+dy*previous+29*max(0,age-.31)**2);
   c.lineTo(x+dx*radius,y+dy*radius+29*age**2)
  }
  c.stroke()
 }
 c.globalAlpha*=.49;c.fillStyle=color;
 for(let i=0;i<17;i++){
  const y=221+r(i)*42;
  c.fillRect(x-19+19*sin(y+t*3),y,r(i+23)*36+3,2)
 }
 c.restore()
}
function harbour(c,t,i){
 const shot=i<15;
 firework(c,t,shot?449:447,shot?93:100,shot?70:84,'#ffc886',3.4);
 firework(c,t+1.14,shot?561:555,shot?65:69,54,i===21?'#fffefa':'#ffa3e0',2.93);
 if(i===21)firework(c,t+1.82,524,71,96,'#fffdfa',2.63);
 if(i===22){
  const a=unit(t*.36);
  light(c,539,109,250,'235,246,255',.82*exp(-a*19))
 }
 const p=unit(t/8);
 for(let i=0;i<24;i++){
  const x=273+r(i+20)*350,y=222+34*r(2*i);
  c.fillStyle=i%2?'#ffa5c166':'#f8ce8977';c.fillRect(x+sin(y+t*3)*11,y,2+r(i)*19,1.7)
 }
 c.save();c.globalAlpha=.92*sin(p*PI);c.translate(297+p*360,214+1.5*sin(t*3));
 path(c,[-58,4,54,4,41,12,-47,12],'#0d1022');
 path(c,[-29,-9,22,-9,36,3,-42,3],'#292539');
 c.fillStyle='#ffc979';for(let n=0;n<6;n++)c.fillRect(n*10-28,-6,7,6);
 light(c,28,0,11,'245,80,91',.8);c.restore()
}
// Project a mechanical puzzle. The upper tier unlocks and turns about its own axis.
const pieces=[];
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)pieces.push([x,y,z]);
const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
const tones=[
 ['#4d0d1a','#a72335','#e35142','#ffb06c','#ffce86'],
 ['#733111','#bf601e','#ffa941','#ffdc81','#fff5ce'],
 ['#151931','#303556','#596c91','#aac4e6','#e2ebff'],
 ['#192b3a','#167581','#62bbc1','#a1eeea','#f3fbf5']
];
function puzzle(c,t,finale){
 const step=floor(t/4.7),act=floor(step/3)%4,progress=unit(t/4.7);
 const split=sin(progress*PI)**4,cam=t*.5+.33,tilt=.38+sin(.84*t)*.23;
 const yaw=cos(cam),side=sin(cam),high=sin(tilt),low=cos(tilt);
 const size=29+2*sin(t*1.7),gap=size+3+split*(act===2?21:12),half=size/2;
 const stack=[];
 for(const [a,b,d] of pieces){
  const angle=(b*PI/2)*(step+ease((progress-.26)/.44));
  const u=cos(angle),v=sin(angle),pts=[];
  for(let i=0;i<8;i++){
   const x=a*gap+(i&1?half:-half),z=d*gap+(i&4?half:-half),y=b*gap+(i&2?half:-half);
   const xx=x*u-z*v,zz=x*v+z*u;
   const h=xx*side+zz*yaw,Y=y*low-h*high,Z=y*high+h*low,k=500/(500-Z);
   pts.push([(xx*yaw-zz*side)*k,Y*k,Z])
  }
  const colors=tones[finale?1:!a&&!b||!b&&!d||!a&&!d?1:(a+b+2*d+act+8)%4];
  for(const [i,j,k,l] of faces){
   const A=pts[i],B=pts[j],C=pts[k],D=pts[l];
   const weight=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);
   if(weight>-.04)continue;
   const n=min(3,max(0,floor(.73-weight/1140+(C[2]-A[2])*.05)));
   stack.push([A[2]+C[2],A,B,C,D,colors[n],colors[n+1]])
  }
 }
 stack.sort((a,b)=>a[0]-b[0]);
 for(const [,a,b,d,e,base,edge] of stack){
  path(c,[a[0],a[1],b[0],b[1],d[0],d[1],e[0],e[1]],base,'#100913',1.6);
  path(c,[a[0],a[1],b[0],b[1],d[0],d[1]],'#ffffff26');
  path(c,[a[0],a[1],b[0],b[1],d[0],d[1]],null,edge,1.8)
 }
}
function sparks(c,t,gold,n){
 c.beginPath();
 for(let i=0;i<n;i++){
  const p=unit(r(i)+t*(.39+.48*r(i+5))),a=tau*r(i+11),d=(125+r(i+33)*344)*(1-(1-p)**2);
  const x=cos(a)*d,y=sin(a)*d*.65+52*p*p;
  c.moveTo(x,y);c.lineTo(x*(.91+.075*p),y*(.91+.075*p))
 }
 c.strokeStyle=gold?'#ffe08ed4':'#ff5361b0';c.lineWidth=2.3;c.stroke()
}
function rush(c,t,finale){
 c.save();
 const cx=473,cy=128;
 const backdrop=c.createLinearGradient(0,0,0,320);
 backdrop.addColorStop(0,'#110b1be8');backdrop.addColorStop(.5,'#270912d6');backdrop.addColorStop(1,'#160715ef');
 c.fillStyle=backdrop;c.fillRect(0,0,960,320);
 c.translate(cx,cy);
 light(c,0,0,222,'226,71,21',.78);
 sparks(c,t,true,66);
 for(let j=0;j<3;j++){
  c.save();c.rotate(t*(j===1?.4:-.27)+j*.24);
  for(let n=0;n<12;n++){
   c.rotate(PI/6);c.beginPath();c.arc(0,0,90+19*j,.06,.49);
   c.lineWidth=j===1?4:1.7;c.strokeStyle=['#ffdea1bb','#ffbd50ad','#ffc6ba66'][j];c.stroke();
   if(j===1)path(c,[105,0,110,-4,115,0,110,4],'#ffe3b2')
  }
  c.restore()
 }
 puzzle(c,t,finale);c.restore();
 const x=unit(t/5.9)*1340-190;
 taxi(c,x,257,.48,x/.48);
 if(finale||t>42)firework(c,t,665,81,70,'#fff1b0',2.65)
}
function draw(c,width,height,seconds,index,phase,bonusSeconds){
 if(!c||!(width>0&&height>0))return;
 const t=Number.isFinite(seconds)?max(0,seconds):0;
 c.save();
 try{
  c.scale(width/960,height/320);
  c.lineJoin='round';c.lineCap='round';
  if(phase==='bonus'||phase==='finale'){
   rush(c,Number.isFinite(bonusSeconds)?max(0,bonusSeconds):t,phase==='finale');return
  }
  if(index<3)street(c,t,index);
  else if(index<6)clue(c,t,false);
  else if(index<12)dawn(c,t,index);
  else if(index<15||index>=18)harbour(c,t,index);
  else clue(c,t,true);
  if(phase==='reach'||phase==='hot'){
   const gold=phase==='hot';
   c.translate(475,130);light(c,0,0,178,gold?'255,153,14':'250,14,52',.26+.14*sin(t*7));
   sparks(c,t*1.6,gold,gold?53:26)
  }
 }finally{c.restore()}
}
// Only transparent atmospheric effects belong over the original exposures.
function exposure(c,w,h,t,scene,phase,cut){
 const award=phase==='bonus'||phase==='finale',hot=phase==='hot',red=phase==='reach';
 c.save();
 try{
  c.scale(w/960,h/320);
  if(scene>=19&&scene<24&&(cut===5||cut===7)&&!award){
    firework(c,t,515,107,86,'#fff3bb',2.7);
    firework(c,t+.82,747,82,57,'#ffacbc',2.4);
  }else if(cut<3||cut===5||cut===6){
    c.globalAlpha=.50;drizzle(c,t,false);c.globalAlpha=1
  }
  if(hot||red||award){
    c.translate(488,150);
    light(c,0,0,340,red?'255,29,51':'255,178,61',.13+.06*Math.sin(t*5));
    sparks(c,t*1.3,!red,award?58:hot?38:22)
  }
 }finally{c.restore()}
}
root.TNFilmFX=Object.freeze({draw,exposure});
})(window);
