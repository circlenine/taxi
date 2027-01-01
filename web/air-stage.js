// Osaka night shift — articulated character stage. Draw each frame in the client.
// No bitmaps, portrait sheets, movie downloads or personal files.
(function(w){
'use strict';
const {sin,cos,PI,abs,max,min,atan2,hypot,sqrt}=Math,rad=PI/180;
const clamp=n=>min(1,max(0,n)),mix=(a,b,t)=>a+(b-a)*t;
function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const pulse=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c));
const uniform=[
  ['#fc563e','#98283e','#341536','#ffca87','#121327'],
  ['#6ecfff','#2862b6','#132651','#bceeff','#191429'],
  ['#d5b3ff','#54478a','#211c47','#ffeecc','#141524'],
  ['#ffab34','#b54a15','#591d26','#ffebba','#241423'],
  ['#54edd6','#087b87','#003349','#ffce8a','#241d29'],
  ['#ffd75b','#a87615','#30232f','#fcf6ce','#16162b']
];
const recipes={
 duel:[3.12,4.37,6.06,7.21],spar:[2.88,3.73,5.54,6.64,7.56]
};
function motion(scene,elapsed){
 const t=elapsed%10.5,mode=scene.move,combo=recipes[mode],v=scene.pose%4;
 const open=ramp(t,1.4,2.35)*(1-ramp(t,7.95,8.92));
 const bob=sin(t*3.2),wave=sin(t*6.2+v*.21);
 const glance=.12*sin(t*2.5)+.68*pulse(t,.45,1.25,2.48)+.76*pulse(t,8.14,8.88,9.65);
 let yaw=glance;
 let lean=0,lift=0,x=0,split=0,flex=0,tilt=.047*sin(t*3.3);
 let a=-14,b=14,c=-25,d=30,turn=yaw*.47,kick=0,impact=0,hit=0,hop=0;
 if(combo){
   const moves=combo.map((at,j)=>pulse(t,at-.34,at,at+.32));
   const last=combo.length-1;
   const jab=moves.reduce((s,n,i)=>s+(i!==last&&i!==2&&i%2===0?n:0),0);
   const cross=moves.reduce((s,n,i)=>s+(i!==last&&i!==2&&i%2?n:0),0);
   kick=moves[2]+moves[last];impact=max(...moves);
   const wind=combo.reduce((s,at)=>s+pulse(t,at-.56,at-.32,at),0);
   hop=combo.reduce((s,at,j)=>{
     if(j!==2&&j!==last)return s;
     const u=clamp((t-at+.41)/.84);
     return s+4*u*(1-u)
   },0);
   const duck=pulse(t,4.62,4.92,5.27);
   x=-51+7*wave+11*impact-6*wind;
   lean=.13+.23*(jab+cross)-.52*kick+.22*duck;
   yaw=1.25+.08*bob;turn=1.01+.35*cross-.28*jab-.25*kick;
   split=19;flex=12+9*wind+22*duck;lift=-(65+v*3)*hop;
   a=28+52*jab-65*wind-64*kick;c=153-68*jab+24*kick;
   b=52+29*cross+23*kick;d=144-60*cross-14*kick;
   const recent=combo.filter(at=>t>=at).at(-1);
   hit=recent===undefined?0:max(0,1-(t-recent)/.44)
 }else if(mode==='comic'){
   // Alternating flamingo balance and the two elbows of an exaggerated bird.
   const flap=sin(t*11.1),balance=sin(t*3.4);
   split=9;flex=11+10*wave;lean=.41*balance;
   a=-83+35*flap;b=83-35*flap;c=-13-18*flap;d=13+18*flap;
   tilt=-.28*balance;turn=.4*wave;yaw=-.58*balance;
   lift=-12*max(0,bob);x=balance*11;
 }else if(mode==='dance'){
   const s=sin(t*4.35),boogie=sin(t*8.7);
   split=20;flex=13+11*boogie;lean=.27*s;
   a=-95-74*s;b=95-74*s;c=-132-38*s;d=132-38*s;
   x=15*s;yaw=-.86*s;turn=s*.51;tilt=-s*.3
 }else if(mode==='hero'){
   const boost=pulse(t,3.3,4.05,4.98)+pulse(t,5.9,6.65,7.52);
   yaw=.85*bob;turn=.73*bob;lean=.09*wave;
   a=-56+43*wave;b=65+82*boost;
   c=65+95*boost;d=143+32*boost;
   flex=13-12*boost;lift=-42*boost;split=21;impact=boost
 }else{
   a=-22;c=88;b=88+20*wave;d=179+31*wave;
   yaw=.72*sin(t*2.33);turn=yaw*.61;tilt=-.08*wave;flex=4+3*bob;
 }
 if(mode==='brief')yaw=.47*sin(t*2);
 const u=mode==='brief'?0:open;
 const q=angle=>mix(0,angle,u);
 return {t,mode,combo,v,u,bob,wave,yaw:mode==='brief'?yaw:mix(glance,yaw,u),
   turn:mix(.34*glance,turn,u),lean:q(lean),x:q(x),
   lift:q(lift),split:q(split),flex:q(flex),tilt:mix(.047*sin(t*3.3),tilt,u),kick:q(kick),hit,impact,hop,
   arm:[mix(-12,a,u),mix(-7,c,u),mix(12,b,u),mix(9,d,u)]}
}
function frame(ctx,scene,elapsed){
 const {id}=scene,[light,mid,shade,trim,hair]=uniform[id],s=motion(scene,elapsed);
 const {t,u,combo,v,hit,impact,bob,wave}=s;
 const ink='#0d1022',shine='#fff7e0',skin='#e69363';
 const fill=c=>{ctx.fillStyle=c;ctx.fill()};
 const stroke=(c,width)=>{ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()};
 const line=(p,c,w=1)=>{ctx.beginPath();ctx.moveTo(...p[0]);for(const xy of p.slice(1))ctx.lineTo(...xy);stroke(c,w)};
 const poly=(p,c,edge,width=1)=>{ctx.beginPath();ctx.moveTo(...p[0]);for(const xy of p.slice(1))ctx.lineTo(...xy);ctx.closePath();fill(c);if(edge)stroke(edge,width)};
 const oval=(x,y,a,b,c,angle=0,edge='',thick=1)=>{ctx.beginPath();ctx.ellipse(x,y,max(.01,a),max(.01,b),angle,0,PI*2);fill(c);if(edge)stroke(edge,thick)};
 const box=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)};
 const grad=(a,b,c,d,...colors)=>{const g=ctx.createLinearGradient(a,b,c,d);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g};
 const shadeBall=(x,y,r,...colors)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g};
 const glow=(x,y,r,c)=>oval(x,y,r,r,shadeBall(x,y,r,c,c+'00'));
 const path=(str,color,edge,width=1)=>{const p=new Path2D(str);ctx.fillStyle=color;ctx.fill(p);if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke(p)}};
 ctx.save();ctx.scale(ctx.canvas.width/320,ctx.canvas.height/280);
 ctx.lineJoin='round';ctx.lineCap='round';
 // Sodium lamps, river reflections, a passing train and lantern skyline.
 box(0,0,320,280,grad(0,0,0,280,'#071127','#272246','#904057','#142340','#060e25'));
 const drift=t*4+u*18;
 glow(96,114,120,mid);glow(230,107,90,'#e26f44');
 for(let i=0;i<16;i++){
   const x=i*25-62+drift*.67,y=67+(i*113%76);
   box(x,y,25,152-y,'#111c38');
   for(let j=0;j<12;j++)if((j+i)%5)box(x+4+(j%3)*6,y+6+7*Math.floor(j/3),3,2,(i+j)%3?'#f9b68796':'#8cdbffc5')
 }
 for(let i=0;i<16;i++){
   const a=i*PI/8+t*.17,X=249+cos(a)*54,Y=95+sin(a)*54;
   line([[249,95],[X,Y]],'#ffbc8860',1);oval(X,Y,2,2,shine)
 }
 oval(249,95,54,54,'transparent',0,'#ffb46e',1);
 box(0,154,320,126,grad(0,154,0,255,'#243458','#171d37','#090d1c'));
 for(let i=0;i<32;i++){
   const x=(i*79+drift)%353-20;
   box(x,142,15,6,(i%4?'#43dfdb':'#ffa94e'));
   box(x+sin(t*2+i)*5,165+(i*47%90),i%5+6,1.8,i%2?'#ffa95966':'#81ded895')
 }
 for(let i=0;i<7;i++){
   const x=(i*61+t*60)%400-40;
   glow(x,137,15,i%3?'#ffad52':'#10bccc')
 }
 box(0,146,320,4,'#0b1529');box(0,151,320,2,'#4d7c99');
 for(let i=0;i<11;i++)line([[154+(i-5)*8,154],[160+(i-5)*85,280]],'#c8ddff24',1);
 // Interpolate the on-screen head position independently of zoom. Pan up
 // and widen the shot during a jump so the feet, cap and fist stay in frame.
 const rise=clamp(-s.lift/65),zoom=mix(2.55,1.03,u)-.21*rise;
 const aspect=ctx.canvas.width*280/(ctx.canvas.height*320);
 ctx.save();ctx.translate(158+(hit*hit*3)*sin(t*98),mix(113,49,u)+rise*56);
 ctx.scale(zoom/max(aspect,1),zoom*min(aspect,1));
 if(combo||s.mode==='hero'){
   for(let i=0;i<14;i++){
     const a=i*PI/7+(i%2===0?t*.35:-t*.4),r=125-(i*32+t*210)%35;
     line([[cos(a)*r,sin(a)*r+83],[cos(a)*(r+55),sin(a)*(r+55)+83]],i%2?light+'68':'#ffffff48',1+i%2)
   }
 }
 const floor=202;
 oval(s.x,floor+3,63-s.hop*14,8,'#03071cd0');
 const hy=110+s.flex+s.lift+1.7*bob;
 const H=[s.x,hy,0];
 // Forward kinematics in camera coordinates (positive Z points toward camera).
 const joint=(p,len,a,z=0)=>[p[0]+len*sin(a*rad)*cos(z),p[1]+len*cos(a*rad)*cos(z),p[2]+len*sin(z)];
 const point=(h,yaw,lean,x,y,z=0)=>{const l=x*cos(yaw)+z*sin(yaw);return [h[0]+l*cos(lean)-y*sin(lean),h[1]+y*cos(lean)+l*sin(lean),h[2]-x*sin(yaw)+z*cos(yaw)]};
 const body=(x,y,z=0)=>point(H,s.turn,s.lean,x,y,z);
 const project=([x,y,z])=>{const p=680/(680-z);return [x*p,70+(y-70)*p]};
 const b=(x,y,z)=>project(body(x,y,z));
 const neck=body(0,-109,1);
 function taper(A,B,a,c,colors){
   const p=project(A),q=project(B),angle=atan2(q[1]-p[1],q[0]-p[0]),yaw=angle-PI/2,len=hypot(q[1]-p[1],q[0]-p[0]);
   ctx.save();ctx.translate(...p);ctx.rotate(yaw);
   const paint=grad(-a,0,a,0,...colors);
   ctx.beginPath();ctx.moveTo(-a,0);ctx.quadraticCurveTo(0,-a*1.8,a,0);ctx.lineTo(c,len);
   ctx.quadraticCurveTo(0,len+1.6*c,-c,len);ctx.closePath();fill(paint);stroke(ink,1.4);
   line([[-a+1,1],[-c+1,len*.84]],'#ffffff54',.9);ctx.restore()
 }
 function leg(side){
   const hip=body(side*11,0);
   const k=side===1?s.kick:0,up=s.mode==='comic'?u*max(0,side*sin(t*3.4)):0;
   const ft=[s.x+side*(18+s.split)+k*48,195+s.lift-k*84-up*56,side*8];
   const dx=ft[0]-hip[0],dy=ft[1]-hip[1],L=hypot(dx,dy)||1;
   const bend=sqrt(max(0,46*46-L*L/4))*mix(side,1,clamp(s.turn));
   const knee=[hip[0]+dx*.5+dy/L*bend,hip[1]+dy*.5-dx/L*bend,hip[2]+9];
   taper(hip,knee,13,9,[mid,'#272c48','#131528',ink]);taper(knee,ft,10.4,7,[mid,'#1d263f','#101328']);
   const foot=project(ft);ctx.save();ctx.translate(...foot);ctx.rotate(-k*1.1);ctx.scale(side,1);
   path('M-7 -8 L6 -9 L11 -3 Q22 -2 20 7 L-8 7Z',ink,trim,1.3);
   line([[-7,4],[19,4]],light,1.6);line([[5,-5],[11,-4]],shine,1.4);ctx.restore();
 }
 leg(1);leg(-1);
 const arm=side=>{
   const q=side===-1?0:2,shoulder=body(28*side,-65);
   const elbow=joint(shoulder,37,s.arm[q],side*(.13+.2*sin(t*3.5))),hand=joint(elbow,34,s.arm[q+1],.14+.17*wave);
   taper(shoulder,elbow,12,8,[trim,light,mid,shade]);
   taper(elbow,hand,9.9,6.4,[light,mid,shade,ink]);
   const a=project(elbow),h=project(hand);
   ctx.save();ctx.translate(...h);ctx.rotate(atan2(h[1]-a[1],h[0]-a[0])-PI/2);
   box(-7,-8,14,6,ink);box(-7,-6,14,2,trim);
   oval(0,4,7,9,grad(-6,0,6,0,'#fbd69f',skin,'#984745'),0,ink,1.4);
   for(let j=0;j<4;j++)oval(-4+j*3.05,9+sin(j),2.1,3.9,'#f2ae7e',0,'#8c493e',.5);
   oval(-side*5,4,3.5,5,'#ffc48b',side*.6,'#91463a',1);
   if(s.mode==='dance'||s.mode==='salute')oval(3*side,15,2.2,9,skin,0,ink,.7);
   ctx.restore()
 };
 arm(1);
 const size=id===3?1.15:1;
 const coat=[[-19,-77],[-31*size,-66],[-26*size,-43],[-24*size,4],[23*size,5],[26*size,-41],[31*size,-65],[18,-77]];
 poly(coat.map(([x,y])=>b(x,y)),grad(s.x-33,0,s.x+29,0,light,mid,shade,ink),ink,1.7);
 const panel=(coords,col,edge)=>poly(coords.map(([x,y,z])=>b(x,y,z||9)),col,edge);
 panel([[-20,-72],[15,-72],[1,-27]],id===2?shine:ink);
 panel([[-18,-75],[-27,-62],[-16,-58],[-21,-51],[2,-23]],mid,light);
 panel([[15,-75],[24,-62],[15,-56],[18,-52],[1,-29]],shade,light);
 if(id===2)panel([[0,-62],[6,-56],[3,-24],[-3,-32],[-3,-55]],'#d94141',ink);
 line([b(0,-30,10),b(0,1,10)],light,1.5);
 line([b(-21,-3,6),b(18,-3,6)],ink,6);
 panel([[-5,-6],[4,-6],[4,0],[-5,0]],trim,ink);
 for(let i=0;i<5;i++)panel([[-24+i*3,-42],[-21+i*3,-42],[-21+i*3,-38],[-24+i*3,-38]],i%2?ink:trim);
 taper(body(0,-91),body(0,-71),11,10,['#873943','#d57a59','#ffd49b']);
 arm(-1);
 // Head mesh. The jaw, nose, lashes and front hairline are projected on
 // separate depth planes so the far eye disappears during a profile turn.
 const [X,Y]=project(neck);
 ctx.save();ctx.translate(X,Y);ctx.rotate(s.tilt+s.lean*.44);ctx.scale(id===3?1.08:1,1);
 const yaw=s.yaw,dir=sin(yaw),cs=cos(yaw);
 const f=(x,y,z=20)=>[x*cs+z*dir,y+.8*bob+sin(y*.08)*.2];
 const skinPaint=grad(-23,-15,20,20,'#ba5c50','#ffcd9a','#f0a373','#a94e43');
 oval(0,-5,25,27,hair,0,ink,1.2);
 const jaw=id===3?20:id===2?15:17;
 const chin=10*dir;
 ctx.beginPath();ctx.moveTo(-22,-10);ctx.bezierCurveTo(-24,4,-jaw,20,chin-7,26);
 ctx.quadraticCurveTo(chin,31,chin+8,26);ctx.bezierCurveTo(jaw+dir*4,19,24,6,22,-11);
 ctx.bezierCurveTo(20,-33,-21,-32,-22,-10);ctx.closePath();fill(skinPaint);stroke('#3d1a29',1.1);
 for(const side of [-1,1]){
   if(side*dir<.35){
     const x=side*(22-9*max(0,-side*dir))-dir*1.5;
     oval(x,6,4.3,7,'#e38b68',side*.2,'#7e3840',.65);
     oval(x,6,2.1,3.5,'#a54a40')
   }
 }
 const blink=1-.99*max(pulse(t%3.2,1.07,1.14,1.23),pulse(t%4.9,3.5,3.58,3.69));
 for(const side of [-1,1]){
   if(side*dir>.77)continue;
   ctx.save();ctx.translate(...f(side*9.6,1,18));ctx.scale(max(.45,cs-.16*dir*side)*side,1);
   const angry=combo?u:0;
   poly([[-6,-.4],[2,-3],[7,-2],[4,2],[-3,2.3]],'#9a4c434f');
   ctx.save();ctx.scale(1,blink*(id===3?.83:1));
   path('M-5 0 Q0 -3.3 6 -1 L4 1.6 Q0 3 -5 0','#fff5e4',ink,.55);
   oval(side*(1.2*dir-.4),0,2.5,2.6,'#3e2222',0,ink,.6);
   oval(side*(1.2*dir-.4),-.35,1.35,1.9,ink);
   oval(-.5,-1,.78,.72,'white');
   line([[-5,0],[0,-2.3],[6,-1.7],[7,-2.4]],ink,1.05);
   ctx.restore();
   const eyebrow=-5+angry*2.8+(side===1?wave:0);
   poly([[-6,eyebrow],[-6,eyebrow-2.2],[3,-8],[8,-6.6],[4,-5.7]],hair);
   line([[1,3.2],[5,2.6]],'#9e574b',.48);
   if(id===4){
     path('M-7 -3 Q1 -5 8 -3 L6 3 Q3 6 -5 4Z','#74432c87',ink,.9);
     line([[-5,-2],[-2,-2.5]],shine,.65)
   }
   ctx.restore()
 }
 if(id===4)line([f(-3,-1),f(3,-1)],ink,.9);
 poly([f(-1,0),f(1,1),f(3,10,25),f(-3,10,22)],'#bb594678');
 line([f(-2,9,23),f(0,10.3,26),f(2.5,9,23)],'#783335',.85);
 line([f(-.6,1,22),f(-1,7,25)],'#ffdfad',.83);
 const mouth=combo&&u>.5?impact*3:1.3+.88*sin(t*17)+.63*sin(t*26);
 const centerM=f(0,16,17);ctx.save();ctx.translate(...centerM);ctx.scale(.42+.58*cs,1);
 const grin=s.mode==='comic'||s.mode==='dance'||id===5;
 const lip=grin?-2:0;
 ctx.beginPath();ctx.moveTo(-6.7,lip);ctx.quadraticCurveTo(0,-mouth-.6,6.4,lip+.2);
 ctx.quadraticCurveTo(1,1.6*mouth+1,-6.7,lip);fill('#521e2f');stroke('#562232',.75);
 if(mouth>.9)line([[-4,lip*.5],[0,-mouth*.38],[4,lip*.5]],'#fff2d7',1.1);
 line([[-2.4,4],[1.8,4]],'#b65a48',.7);ctx.restore();
 if(id===4||id===2)for(let i=-6;i<7;i++)line([f(i,24-abs(i)*.4,12),f(i+.2,25-abs(i)*.4,12)],'#633633',.5);
 const hairPaint=grad(0,-34,2,-7,'#565065','#282638',hair);
 const style=[
 'M-24 5 Q-33 -21 -18 -26 L-24 -27 L-8 -31 L-14 -35 Q11 -39 20 -23 L24 -25 L23 4 L14 -13 L13 -9 L3 -16 L6 -10 L-8 -15 L-12 -9 L-11 -17Z',
 'M-22 6 Q-31 -15 -19 -26 C-13 -34 12 -39 22 -19 L25 -9 L20 3 L13 -16 L12 -10 L8 -16 L-1 -10 L-1 -15 L-16 -7 L-15 -15Z',
 'M-22 7 Q-29 -6 -25 -18 Q-16 -37 -2 -30 Q17 -38 24 -15 L21 4 L15 -11 Q5 -15 1 -23 Q-5 -11 -16 -10 L-14 -18Z',
 'M-23 6 L-25 -15 Q-21 -30 -15 -28 Q2 -37 17 -27 L21 -28 L25 -13 L22 5 L14 -13 L13 -10 L4 -15 L6 -10 L-7 -16 L-10 -11 L-15 -14Z',
 'M-24 6 Q-25 -28 0 -29 Q26 -31 23 6 L16 -14 L-13 -16Z',
 'M-23 8 Q-33 -17 -17 -25 Q-8 -37 9 -31 Q27 -29 25 1 L16 -14 Q9 -8 -7 -6 L-2 -11 Q-10 -6 -19 -4 L-13 -10Z'
 ][id];
 ctx.save();ctx.rotate(dir*.1);path(style,hairPaint,ink,1.2);
 for(let i=0;i<8;i++){
   const x=4*i-16;
   ctx.beginPath();ctx.moveTo(x,-27+abs(x)*.29);ctx.quadraticCurveTo(x+6,-25,x+(id===5?-6:4)+wave*.7,-16+sin(i)*1.5);
   stroke(i%3?'#b0a5c035':light+'68',.6)
 }
 if(id===4){
   path('M-26 -11 C-25 -36 14 -43 24 -17 L21 -10 Q-4 -14 -26 -7Z',grad(-15,-31,10,-9,'#fce2b4','#b58054'),ink,1.3);
   ctx.translate(9*dir,0);path('M-19 -11 C-4 -17 20 -16 30 -7 Q12 -10 -19 -7Z','#e6bf85',ink,1);
   line([[1,-23],[5,-18],[10,-24]],ink,1.5)
 }
 ctx.restore();
 ctx.beginPath();ctx.moveTo(-22,1);ctx.quadraticCurveTo(-31,-19,-11,-29);stroke('#97effe',.92);
 ctx.beginPath();ctx.moveTo(21,0);ctx.quadraticCurveTo(28,-18,14,-26);stroke(light,1.1);
 ctx.restore();
 if(combo&&u>.2){
   const next=combo.find(at=>at>=t),clock=next==null?0:max(0,1-(next-t)/.4);
   const dx=67+41*hit+wave*6-clock*23,dy=44+12*sin(t*4)+hit*17;
   // A sparring drone evades, attacks and recoils at each point of contact.
   ctx.save();ctx.translate(dx,dy);ctx.rotate(-.18+hit*1.9+.23*wave);
   glow(0,0,44,'#ff2341');
   for(const side of [-1,1]){
     line([[side*13,-2],[side*24,-11]],ink,6);
     oval(side*24,-12,15,3,'#c9f3ffb5');
     oval(side*24,-12,15*abs(sin(t*46)),1.4,shine)
   }
   oval(0,0,22,16,grad(0,-16,0,14,'#ffe4bc','#c73148','#521333'),0,ink,2);
   oval(-5,0,14,9,ink);oval(-8,0,5,5,'#ff3456');oval(-8,0,3,3,shine);ctx.restore();
   if(hit>0){
     const r=(1-hit)*51;
     ctx.save();ctx.globalAlpha=hit;glow(45,46,52,'#ffb148');
     for(let i=0;i<16;i++){
       const a=i*PI/8+.13*t,l=12+r+(i*19%46);
       line([[45+cos(a)*r,46+sin(a)*r],[45+cos(a)*l,46+sin(a)*l]],i%2?shine:light,(i%4)+.7)
     }
     oval(45,46,r+3,r+3,'transparent',0,shine,2);ctx.restore()
   }
 }
 ctx.restore();
 for(let i=0;i<15;i++){
   const y=280-(i*77+t*(18+i*3))%310,x=(i*89+4*wave)%320;
   oval(x,y,i%3+.5,.85,i%3?light:'#fff3bc',-.4)
 }
 ctx.restore()
}
function start(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return null;
 let req=null,since=0,last=-100,scene,offset=0;
 function draw(now){
   if(!scene)return;
   req=null;
   if(ctx.isContextLost?.()){canvas.hidden=true;return}
   if(last+32<=now){
     frame(ctx,scene,(now-since+offset)/1000);last=now
   }
   req=requestAnimationFrame(draw)
 }
 function stop(){
   if(req!==null){cancelAnimationFrame(req);req=null;offset+=performance.now()-since}
   canvas.hidden=true
 }
 function play(card){
   if(scene!==card){stop();scene=card;offset=0;last=-100}
   canvas.hidden=false;
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(width&&height){
     const px=min(canvas.height*2,Math.round(canvas.height*width/height));
     if(canvas.width!==px){canvas.width=px;last=-100}
   }
   if(req!==null)return;
   since=performance.now();last=-100;draw(since)
 }
 return {play,stop}
}
w.TNAirStage=Object.freeze({start,frame,motion})
})(window);
