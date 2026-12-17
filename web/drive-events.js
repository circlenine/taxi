// Short vignettes for parked playback. All motion uses the caller's clock;
// no timers, inputs, tracking, sounds, point rewards, or effects on the ledger.
(() => {
  'use strict';
  const {sin, cos, PI, min, max, pow}=Math;
  const unit=v=>min(1,max(0,v));
  const ramp=(t,a,b)=>{const u=unit((t-a)/(b-a));return u*u*(3-2*u)};
  function rand(i){
    let v=Math.imul((i+7829)^1271,0x5bd1e995);
    v=Math.imul(v^(v>>>16),0x45d9f3b);
    return ((v^(v>>>16))>>>0)/4294967296;
  }
  function oval(g,col,x,y,rx,ry){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,PI*2);g.fillStyle=col;g.fill();
  }
  function path(g,col,s,w=0){
    const p=new Path2D(s);
    if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}
    else{g.fillStyle=col;g.fill(p)}
  }
  function line(g,col,w,x,y,X,Y){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  function grad(g,y,Y,...colors){
    const f=g.createLinearGradient(0,y,0,Y);
    colors.forEach((col,i)=>f.addColorStop(i/(colors.length-1),col));return f;
  }
  function glow(g,col,x,y,rx,ry=rx){
    if(!(rx>0&&ry>0))return;
    g.save();g.translate(x,y);g.scale(rx,ry);
    const f=g.createRadialGradient(0,0,0,0,0,1);
    f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00');
    g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
  }
  function spot(at,z,lane){
    const p=at(z);return [p.x+p.B*lane,p.y,p.B];
  }
  // The cameo taxi uses the same Crown and 個人 lamp as the garage.
  const visitors={
    taxi:{id:'visitor-kojin',plate:'358',gear:{
      paint:{id:'visitor-pearl',color:'#efebe2'},lamp:{id:'visitor-lamp',style:'kojin'}}},
    ambulance:{id:'visitor-ambulance',plate:'119',gear:{body:{
      id:'visitor-rescue',series:'service',style:'ambulance',color:'#f2f4f4'}}},
    bus:{id:'visitor-bus',plate:'88',gear:{body:{
      id:'visitor-osaka',series:'service',style:'bus',color:'#36a89a'}}}
  };
  function traffic(g,t,at,w,h,kind){
    const ambulance=kind==='ambulance',bus=kind==='bus';
    const z=bus?75-82*t:-5+15*t+(ambulance?92:61)*t*t;
    const [x,y,B]=spot(at,z,-.75+.008*sin(t*6));
    const size=B*(bus?.422:ambulance?.384:.355);
    g.save();g.globalAlpha*=ramp(z,-5,.2)*ramp(t,1,.77);
    for(const s of [-1,1]){
      const left=x+s*size*.31;
      glow(g,'#ff472553',left,y+size*.085,size*.13,size*.32);
      glow(g,'#ff543352',left,y+size*.038,size*.036,size*.22);
    }
    window.TNArt?.car(g,visitors[kind],x,y,size,{});
    if(ambulance){
      // Steady roof light. No strobe.
      glow(g,'#ff343687',x,y-size*.96,size*.68,size*.19);
    }else if(!bus)glow(g,'#ffe8ad50',x,y-size*.76,size*.22);
    g.restore();
  }
  // A jet crosses the approach path, banks and climbs into the cloud.
  function plane(g,t,at,w,h){
    const s=min(w*.0024,h*.005),x=w*(-.16+1.58*t),y=h*(.065+.157*sin(t*PI)-t*.035);
    g.save();g.translate(x,y);g.scale(s*(.58+.56*t),s*(.58+.56*t));g.rotate(.18*cos(t*PI)-.036);
    const hull=grad(g,-13,10,'#feffff','#dde4e6','#8c9cad','#1e3757','#8092a2');
    const fin=grad(g,-42,3,'#127d8c','#0b3459','#5585a5');
    path(g,'#8a9fae','M-60-6L-110-29L-119-30L-93-3Z');
    path(g,'#cfebff','M-60-6L-110-29L-119-30',.8);
    path(g,fin,'M-132-6L-151-40L-143-40Q-139-40-135-36L-105-6Z');
    path(g,'#ef932d','M-145-31L-124-17L-127-22L-147-34Z');
    path(g,hull,'M0 0Q-8-6-14-10Q-19-12-31-12H-121Q-142-11-153-6Q-156-4-150-3L-104 8Q-95 10-79 10H-27Q-1 8 1 3Z');
    path(g,'#1a4858','M0 0Q-12 4-40 4L-122 3L-110 6L-35 7Q-11 7 0 2Z');
    path(g,'#ffb738','M-125 2L-24 3L-13 2L-28 4L-120 3Z');
    path(g,'#142631','M-9-6L-4-2L-12-3L-14-6Z M-15-6L-13-3L-18-3L-19-6Z');
    for(let i=0;i<25;i++){
      const x=-25-i*4;
      if(i%11===0){g.strokeStyle='#53606b';g.lineWidth=.45;g.strokeRect(x-1,-7,3.3,9)}
      else oval(g,i%7===4?'#455f76':'#fff4be',x,-3,.94,1.39);
    }
    path(g,hull,'M-115-4L-153 1L-165 0L-134-6Z');
    path(g,'#536778','M-52 4L-109 27L-122 26L-82 2Z');
    path(g,'#c6ced4','M-54 4L-111 25L-122 25L-82 3Z');
    path(g,'#fff','M-54 4L-111 25L-122 25L-127 20',1.2);
    path(g,'#8f9caa','M-65 7L-55 7L-48 16L-59 17Z');
    path(g,grad(g,9,24,'#edf4fa','#587887','#15292e','#8da2ab'),'M-73 12L-53 9V24L-72 22L-78 19V15Z');
    oval(g,'#cfdce4',-53,16.5,4.6,7.5);oval(g,'#19232c',-52.6,16.5,3.7,6.5);oval(g,'#72808a',-53,16.5,1.1,2);
    glow(g,'#ff433bea',-121,25,12);glow(g,'#ffeabaec',-53,4,14);
    g.restore();
  }
  function saucer(g,t,at,w,h){
    const drift=ramp(t,0,.43),leave=pow(ramp(t,.6,1),2);
    const x=w*(1.16-.53*drift-.96*leave-.046*t),y=h*(.18+.035*sin(t*8)-.22*leave);
    const scale=min(w/410,h/174)*(.8+.17*sin(PI*t)),light=ramp(t,.28,.47)*ramp(t,.78,.59);
    g.save();g.translate(x,y);g.scale(scale,scale);
    if(light>0){
      g.save();g.globalAlpha*=light;
      const p=at(30),X=(p.x+p.B*.65-x)/scale,Y=(p.y-y)/scale;
      path(g,grad(g,10,Y,'#61ffefbf','#63c9ff41','#72ffe72a'),'M-7 8L'+(X-29)+' '+Y+'h58L7 8Z');
      glow(g,'#72ffe7a3',X,Y,43,7);glow(g,'#76eefe86',X,Y,15,4);
      for(let i=0;i<16;i++){
        const u=(rand(i)+t*1.68)%1;
        oval(g,'#a1ffe4b5',X*(1-u)+(1-u*.8)*17*sin(91*i+t*13),Y*(1-u),.42,1.8);
      }
      g.restore();
    }
    g.rotate(.1*cos(t*13));
    glow(g,'#33c6fb76',0,4,63,20);
    oval(g,grad(g,-15,-2,'#f7fffe','#479aa8','#142742'),0,-4,17,11);
    oval(g,'#dfffffbf',-5,-11,5,.9);
    oval(g,grad(g,-6,8,'#ccd4df','#6a829b','#17375c','#05121b','#98cbd7'),0,1,38,8);
    oval(g,'#0c1624',0,3,32,4);
    for(let i=0;i<13;i++){
      const a=PI*2*(i/13+t);
      if(sin(a)>0)oval(g,'#9bffec',31*cos(a),2+3*sin(a),1.8*sin(a),1);
    }
    oval(g,'#75ffe0',0,8,8,1.5);glow(g,'#65f9fdbe',0,8,20,6);g.restore();
  }
  // All cracks, splashes and rubble are projected in road space. Sample
  // by deterministic index so that pausing never changes particle positions.
  function fracture(g,u,hole){
    const out=ramp(u,0,.16);if(!out)return;
    g.save();g.scale(out,out*.25);
    for(let j=0;j<11;j++){
      const a=j*2.4;
      g.beginPath();g.moveTo(0,0);
      for(let n=1;n<=6;n++){
        const k=j*23+n,r=n*(3+rand(j)*4);
        g.lineTo(r*cos(a)+rand(k)*4,r*sin(a)+rand(k+9)*4);
      }
      g.lineWidth=1.85;g.strokeStyle='#090913';g.stroke();g.translate(.4,.65);
      g.lineWidth=.57;g.strokeStyle='#bbc4c788';g.stroke();g.translate(-.4,-.65);
    }
    g.beginPath();
    for(let i=0;i<26;i++){
      const a=i*2*PI/26,r=(hole?25:15)*(1+.25*rand(i));
      g.lineTo(r*cos(a),r*sin(a));
    }
    g.closePath();g.fillStyle=grad(g,-23,18,'#53505a','#100e13','#070812');g.fill();
    g.lineWidth=1.3;g.strokeStyle='#afaea1';g.stroke();g.restore();
  }
  function debris(g,u,hot){
    for(let i=0;i<57;i++){
      const k=i*11,f=u-rand(k)*.39;
      if(f<0)continue;
      const life=.34+rand(k+1)*.79,b=unit(f/life),s=1.5+rand(k+7)*4;
      const x=(rand(k+2)-.5)*84*b,y=-(17+rand(k+3)*54)*4*b*(1-b)+sin(i*8)*6*b;
      g.save();g.translate(x,y);g.rotate(7*b*i);g.scale(s,s);
      if(hot&&i%3>0){
        if(b<1){
          glow(g,'#ffd492c9',0,0,1.9);
          line(g,'#fff7b9',.22,-.55,0,.48,0);
        }
      }else{
        path(g,'#262b33','M-.7.3L-.4-.5L.22-.5L.54.04L.21.48Z');
        path(g,hot?'#dc9768':'#969294','M-.7.3L-.4-.5L.22-.5L-.13-.27Z');
      }
      g.restore();
    }
    for(let i=0;i<15;i++){
      const f=u-rand(23+i)*.55;
      if(f<=0||f>=2.5)continue;
      const x=(rand(3+i)-.5)*(21+41*f),y=-(10+rand(8+i)*32)*f,s=5+15*f;
      g.save();g.globalAlpha*=ramp(f,0,.42)*ramp(f,2.5,.54);
      glow(g,hot?'#aa7e6193':'#a1aabb69',x,y,s,s*1.2);g.restore();
    }
  }
  function meteor(g,u){
    if(u<0){
      const x=92*u,y=147*u;
      g.save();g.translate(x,y);g.rotate(-.55);
      glow(g,'#ee722b86',0,-18,25,66);
      path(g,grad(g,2,-81,'#fffbe1','#ff9b42ac','#ff5b1700'),'M-8 4L-6-88L1-48L5-80L9 4Z');
      for(let j=0;j<21;j++){
        const b=(rand(j)-u*1.72)%1,r=b*68,X=(rand(j+32)-.5)*(14+b*21);
        line(g,'#ffd677ba',.88,X,-r,X*.96,-r+5);
      }
      glow(g,'#ffb236f7',0,0,28);oval(g,'#fff09c',0,0,9.6,9.6);
      path(g,grad(g,-8,7,'#a16650','#613f3f','#241d28'),'M-9 2L-7-5L-3-8L6-6L9 0L5 7L-2 8Z');
      path(g,'#ffa958','M-5-6L-3-2L-5 1L-2 4M5-5L4-2L7 1',.85);
      g.restore();
    }else{
      const f=ramp(u,1.7,.06);
      glow(g,'#ffaa426b',0,-7,52*f,30*f);
      glow(g,'#ff8745ea',0,0,26*f,6*f);
      glow(g,'#fff2a7b7',0,-5,13*f);
    }
  }
  function water(g,u){
    if(u<=0)return;
    const spout=ramp(u,0,.53)*ramp(u,4.7,3);
    glow(g,'#9bdbe9a1',0,0,41,6);
    for(let j=0;j<11;j++){
      const y=-(57+sin(j*19+u*4)*18)*spout,x=sin(j*9+u*1.7)*17;
      g.beginPath();g.moveTo(-4,0);g.quadraticCurveTo(.4*x,.78*y,x,y);g.quadraticCurveTo(.51*x,.79*y,3,0);
      g.fillStyle=grad(g,0,y||-1,'#4283b7b8','#b9e8fdbb','#d6f2ff00');g.fill();
    }
    for(let j=0;j<128;j++){
      const k=j*23,d=u-rand(k)*1.52;
      if(d<0)continue;
      const b=d%1.52,dy=(113+rand(k+1)*125)*ramp(u-b,4.7,3),vx=(rand(k+2)-.5)*66;
      const y=b*(-dy+b*155);if(y>0)continue;
      line(g,j%3?'#c2e7ffd0':'#67a7edd0',.6,b*vx,y,(b+.018)*vx,y+(-dy+b*310)*.018);
    }
  }
  function lightning(g,u,h){
    if(u<-.8||u>1.2)return;
    g.save();g.globalAlpha*=ramp(u,-.8,-.03)*ramp(u,1.2,.02);
    glow(g,'#698ce472',0,-12,79,72);
    for(let j=0;j<3;j++){
      const n=j?9:30;
      g.beginPath();
      for(let i=0;i<=n;i++){
        const k=i+(j?9+j*3:0),dir=j===1?1:-1;
        const x=15*sin(k*.32)+rand(k)*15+k*1.22+(j?dir*i*5.6:0);
        g.lineTo(x-rand(0)*15-(j&&i?rand(i*12)*6:0),k*(-h/30)+(j?i*h/19:0));
      }
      g.lineWidth=j?.68:3.6;g.strokeStyle=j?'#afd7ffbb':'#8db6ff88';g.stroke();
      if(!j){g.lineWidth=1.1;g.strokeStyle='#f7fcff';g.stroke()}
    }
    g.restore();
  }
  function local(g,t,at,w,h,kind){
    const u=(t-.31)*7,waterMain=kind==='water',fall=kind==='collapse',hole=kind==='sinkhole';
    const [x,y,B]=spot(at,52-55*t,fall?.85:.6);
    g.save();g.translate(x,y);g.scale(B/100,B/100);g.globalAlpha*=ramp(t,1,.84);
    if(fall){
      // A roadside panel folds to the shoulder.
      const b=ramp(u,-.16,1.1);
      g.save();g.translate(9,0);g.rotate(-b*1.39);
      path(g,grad(g,-62,0,'#b7b9be','#5a6877','#3e526a'),'M-1.4 0H1.4V-61H-1.4Z');
      path(g,grad(g,-67,-36,'#ede8dc','#a4b8bf','#657592'),'M-16-67H9V-36H-16Z');
      path(g,'#2c3441','M-15-66H8V-37H-15Z');
      for(let i=0;i<2;i++){
        const y=-63+i*12;
        path(g,'#ffbe34','M6 '+y+'h-11l-8 6 8 6H6l-8-6Z');
      }
      glow(g,'#ffb8406b',-4,-48,18);
      line(g,'#e5f8f8',1.1,-13,-67,8,-67);
      g.restore();
    }else if(!waterMain)fracture(g,u,hole);
    if(kind==='meteor')meteor(g,u);
    if(kind==='lightning')lightning(g,u,h*100/B);
    if(waterMain)water(g,u);
    else if(u>0)debris(g,fall?u-.64:u,kind==='meteor'||kind==='lightning');
    g.restore();
  }
  function fireworks(g,t,at,w,h){
    const s=min(w*.38,h),palette=['#ffd295','#ff9ca6','#75dfff'];
    for(let j=0;j<3;j++){
      const u=(t-.22-j*.147)*7,x=w*[.34,.68,.5][j],y=h*[.2,.22,.155][j],r=s*[.21,.17,.14][j];
      if(u<-.73||u>2.9)continue;
      if(u<0){
        const yy=y+pow(u/.73,2)*.2*h;
        glow(g,palette[j]+'c5',x,yy,3,6);line(g,'#ffe9b7a3',.91,x,yy,x,yy+4);continue;
      }
      g.save();g.translate(x,y);g.globalAlpha*=ramp(u,0,.15)*ramp(u,2.9,.78);
      glow(g,palette[j]+'42',0,0,r*1.2);
      const burst=1-Math.exp(-2.5*u);
      for(let i=0;i<64;i++){
        const a=i*2.4,b=r*(.44+.58*rand(i+18))*(i%3?.97:.56);
        const X=b*cos(a),Y=b*sin(a),tail=burst*.87;
        g.globalAlpha*=.75;
        line(g,palette[j]+'95',.73,X*tail,Y*tail+r*.15*u*u,X*burst,Y*burst+r*.19*u*u);
        g.globalAlpha/=.75;
        oval(g,i%3?palette[j]:'#fff5d5',X*burst,Y*burst+r*.19*u*u,.9,.82);
      }
      g.restore();
    }
  }
  function petals(g,t,at,w,h){
    const size=min(h/187,w/395);
    for(let j=0;j<76;j++){
      const k=j*11,d=t-rand(k)*.48;if(d<0)continue;
      const u=d*(1.5+rand(k+5)),a=u*7+rand(k+6)*30;
      const x=w*(.28+rand(k+1)*.88-.47*u+.08*sin(a)),y=h*(-.11+.79*u+.069*sin(a*2));
      if(y>h||x<0)continue;
      const r=size*(.6+2.3*rand(k+3))*(1+u);
      g.save();g.translate(x,y);g.rotate(a);g.scale(r,r*(.16+.52*Math.abs(sin(a*1.6))));
      path(g,j%3?'#ffd6e2dc':'#ee9eaec5','M-.91 0Q-.43-1.13.92-.34L.61.04L.95.36Q-.15 1.1-.91 0Z');
      g.restore();
    }
  }
  const scenes={taxi:traffic,ambulance:traffic,bus:traffic,plane,ufo:saucer,meteor:local,
    sinkhole:local,lightning:local,collapse:local,water:local,fireworks,sakura:petals};
  const kinds=Object.freeze(Object.keys(scenes));
  function draw(g,kind,t,at,w,h){
    if(!kinds.includes(kind)||!(t>0&&t<1&&w>0&&h>0))return;
    g.save();
    try{
      g.globalAlpha*=ramp(t,0,.06)*ramp(t,1,.89);
      g.lineCap='round';g.lineJoin='round';
      scenes[kind](g,t,at,w,h,kind);
    } finally {g.restore()}
  }
  window.TNDriveEvents=Object.freeze({kinds,draw});
})();
