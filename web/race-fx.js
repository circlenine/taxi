// TAXINOTE · Race lighting and item effects. Positions and particle paths
// use simulation time, so pausing, resizing and replaying never re-roll them.
(() => {
  'use strict';
  const PI=Math.PI, TAU=2*PI, sat=x=>Math.max(0,Math.min(x,1)), frac=x=>x-Math.floor(x);
  const random=Array.from({length:127},(_,i)=>frac(Math.sin(i*174.983+12.1)*3948.702));
  const grain=i=>random[i%127];
  const cyan='#4ae9ff',ice='#eaffff',amber='#ffb435';
  function fill(g,col,...v){
    g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.closePath();g.fillStyle=col;g.fill();
  }
  function stroke(g,c,l){
    g.strokeStyle=c;g.lineWidth=l;g.stroke();
  }
  function arc(g,c,l,x,y,rx,ry,start=0,end=TAU,tilt=0){
    g.beginPath();g.ellipse(x,y,rx,ry,tilt,start,end);stroke(g,c,l);
  }
  function grad(g,x,y,a,b,...colors){
    const gr=g.createLinearGradient(x,y,a,b);
    colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));
    return gr;
  }
  // A small cache of soft light sources avoids expensive per-spark shadow blurs.
  const lamps=new Map();
  function glow(g,x,y,w,h,color,alpha){
    if(alpha<=0||w<=0||h<=0)return;
    let spot=lamps.get(color);
    if(!spot){
      spot=document.createElement('canvas');spot.width=spot.height=96;
      const ctx=spot.getContext('2d');
      if(!ctx)return;
      const v=ctx.createRadialGradient(48,48,0,48,48,48);
      v.addColorStop(0,color);v.addColorStop(.21,color+'ae');
      v.addColorStop(.52,color+'42');v.addColorStop(1,color+'00');
      ctx.fillStyle=v;ctx.fillRect(0,0,96,96);
      if(lamps.size>=24)lamps.delete(lamps.keys().next().value);
      lamps.set(color,spot);
    }
    const a=g.globalAlpha;
    g.globalAlpha=a*sat(alpha);g.drawImage(spot,x-w,y-h,2*w,2*h);g.globalAlpha=a;
  }
  // Tapered glints have a point, not a rounded confetti-like end.
  function glint(g,x,y,len,c){
    fill(g,c,x-len,y,x-len*.12,y-len*.09,x,y-len*.69,x+len*.12,y-len*.09,
      x+len,y,x+len*.11,y+len*.1,x,y+len*.69,x-len*.12,y+len*.1);
  }
  function pickup(g,t,trim,near){
    glow(g,0,.08,1.05,.35,cyan,.6);
    arc(g,cyan,.035,0,0,.64,.16);
    arc(g,ice,.032,0,0,.77,.21,t*3,t*3+2.15);
    if(near){
      glow(g,0,.22,.36,.5,cyan,.35);
      fill(g,'#5ff8ff32',-.58,-.8,.58,-.8,.28,.05,-.28,.05);
    }
    g.translate(0,-.94-.074*Math.sin(t*3.6));
    const side=.16*Math.sin(t*2.9),a=side<0?-.48:.48;
    g.rotate(.054*Math.sin(t*2));
    glow(g,0,0,1.23,1.17,trim,.52);
    // Metallic spine, cut glass and a luminous beveled rim.
    fill(g,'#2095bc',a,-.37,a+side,-.47,a+side,.31,a,.46);
    fill(g,'#92f7ff',-.48,-.37,-.34+side,-.57,.34+side,-.57,.48,-.37);
    fill(g,grad(g,-.35,-.4,.42,.42,ice,cyan,'#8886ff',ice),
      -.48,-.36,-.36,-.48,.36,-.48,.48,-.36,.48,.36,.36,.48,-.36,.48,-.48,.36);
    fill(g,grad(g,-.23,-.45,.27,.44,'#348bcb','#09285c','#153467','#477ace'),
      -.421,-.326,-.326,-.421,.326,-.421,.421,-.326,.421,.326,.326,.421,-.326,.421,-.421,.326);
    fill(g,'#9afaff44',-.42,-.33,-.325,-.42,.34,-.42,-.42,.05);
    if(near){
      for(const s of [-1,1]){
        fill(g,amber,.49*s,.15*s,.49*s,.37*s,.37*s,.49*s,.18*s,.49*s,.36*s,.4*s);
      }
      glint(g,-.33,-.46,.17+.03*Math.sin(t*4),ice);
    }
    // Hand-drawn question mark remains sharp at any device pixel ratio.
    g.beginPath();g.moveTo(-.164,-.146);g.bezierCurveTo(-.154,-.36,.17,-.356,.17,-.17);
    g.bezierCurveTo(.17,-.041,-.012,-.062,-.012,.093);
    stroke(g,'#052348',.2);stroke(g,'#fffde9',.128);
    g.fillStyle='#ffec91';g.fillRect(-.08,.169,.143,.137);
  }
  function gate(g,kind,x,y,d,t,trim,reduced){
    if(!['box','cone','water','pad'].includes(kind))return false;
    if(d<1.25)return true;
    if(reduced)t=0;
    g.save();g.translate(x,y);g.scale(d,d);
    if(kind==='box'){
      pickup(g,t,/^#[a-f\d]{6}$/i.test(trim)?trim:cyan,d>11);
    }else if(kind==='pad'){
      fill(g,'#0c234fdd',-1.39,.18,-.96,-.98,.96,-.98,1.39,.18);
      for(const s of [-1,1]){
        fill(g,'#72e6ff',s*1.39,.18,s*.96,-.98,s*.9,-.98,s*1.3,.18);
      }
      glow(g,0,-.27,1.65,.78,'#078ed3',.7);
      for(let i=0;i<3;i++){
        const v=.11-i*.33,w=1.09-.12*i;
        fill(g,Math.sin(5*t-1.3*i)>.2?ice:cyan,-w,v,0,v-.24,w,v,w,v-.14,0,v-.37,-w,v-.14);
      }
    }else if(kind==='cone'){
      glow(g,.18,.048,.84,.21,'#ff5d18',.4);
      fill(g,'#151c23',-.59,.03,-.46,-.16,.44,-.16,.6,.03,.6,.12,-.59,.12);
      fill(g,'#6a7275',-.59,.03,-.46,-.16,.44,-.16,.6,.03);
      fill(g,grad(g,-.32,0,.32,0,'#972413','#ff7831','#ff4209','#8d1b0c'),-.34,.006,-.058,-1,.058,-1,.34,.006);
      for(const y of [.34,.65]){
        const a=.058+y*.28;
        fill(g,'#ffece1',-a,y-1,a,y-1,a+.028,y-.888,-a-.028,y-.888);
      }
    }else{
      // Uneven asphalt puddle with reflected streetlights.
      fill(g,grad(g,0,-.36,0,.27,'#365774','#071620','#38618d','#80a9b9'),
        -1.55,.08,-1.13,-.16,-.42,-.19,-.2,-.33,.8,-.27,1.44,-.1,1.09,.02,1.53,.16,.88,.255,.26,.24,-.49,.36,-1.22,.24,-.96,.13);
      glow(g,-.56,.025,.17,.35,'#96d5ff',.65);
      glow(g,.62,.012,.08,.29,amber,.55);
      for(let i=0;i<8;i++){
        const s=grain(i)*2-.95,h=.16*Math.sin(i*3.7+t);
        g.fillStyle=i%2?'#dff6ffcf':'#b1d4ffc4';g.fillRect(s,h,.09+.34*grain(i+4),.025);
      }
      arc(g,'#b0e7ffbc',.025,-.29,.12,.32,.086,.12,5.72);
    }
    g.restore();
    return true;
  }

  // Vehicle-space units are the apparent rear body width, matching race.js.
  function shield(g,time,magnet,rim){
    const col=magnet?'#ff6279':'#58ffba',alpha=g.globalAlpha;
    g.globalAlpha*=rim;
    for(const side of [-1,1]){
      const a=side<0?PI:0;
      arc(g,col+'5a',.056,0,-.345,.613,.497,a-.93,a+.94);
      arc(g,col,.012,0,-.345,.618,.5,a-.78,a+.74);
      const j=.42*Math.sin(time*3+side);
      arc(g,ice,.021,0,-.345,.613,.496,a+j-.3,a+j+.19);
      glow(g,side*.607,-.35,.137,.48,col,.36);
    }
    arc(g,col+'87',.016,0,-.1,.58,.168,.12,PI-.12);
    g.globalAlpha=alpha;
  }
  function wake(g,time,boost,brake,jet){
    const a=g.globalAlpha;
    if(boost>0){
      g.globalAlpha*=sat(boost*5);
      for(const s of [-1,1]){
        const x=.289*s,len=.44+.073*Math.sin(time*17+s);
        glow(g,x,.072,.172,.47,jet,.76);
        fill(g,jet+'ac',x-.05,-.034,x+.05,-.034,x+.115*s,len);
        fill(g,ice,x-.024,-.034,x+.026,-.034,x+.039*s,len*.49);
      }
      glow(g,0,.073,.81,.076,jet,.54);
    }else if(brake){
      glow(g,0,.05,.78,.16,'#ff442d',.55);
    }
    g.globalAlpha=a;
  }
  function rush(g,r,w,h){
    const me=r.me,braking=me.slow>0&&me.boost<=0;
    const power=braking?me.slow:me.boost;
    const col=braking?'#ff8a43':cyan;
    const a=g.globalAlpha;
    g.globalAlpha*=sat(power*4)*.7;
    const x=w*(.5+me.x*.065),y=h*.44;
    for(let i=0;i<29;i++){
      const k=grain(i)*TAU,phase=frac(grain(i+23)+r.time*(1.35+grain(i+5)));
      const dx=w*.78*Math.cos(k),dy=h*.78*Math.sin(k);
      const start=.42+phase*.53,end=start+.04+phase*.21;
      const nx=x+dx*start,ny=y+dy*start,b=.0032*h*(.38+grain(i+8));
      g.globalAlpha=a*.57*sat(power*4)*Math.sin(phase*PI);
      fill(g,i%4===0?ice:col,nx,ny,x+dx*end-b*Math.sin(k),y+dy*end+b*Math.cos(k),
        x+dx*end+b*Math.sin(k),y+dy*end-b*Math.cos(k));
    }
    g.globalAlpha=a*sat(power*4);
    for(const s of [0,w])glow(g,s,h*.76,w*.21,h*.68,col,.28);
    g.globalAlpha=a;
  }
  function ripple(g,t,color,warp,full){
    const a=g.globalAlpha;
    const n=full?3:1;
    if(full){
      // A brief horizontal lens streak at the emitter. Its intensity fades
      // as the energy travels along the road, never over the whole image.
      const start=sat(1-3.2*t);
      glow(g,0,-.035,2.3,.05,color,.84*start);
      glow(g,0,.02,.95,.24,color,.72*start);
    }
    for(let i=0;i<n;i++){
      const f=(t-.11*i)/.78;
      if(f<0||f>=1)continue;
      const p=1-(1-f)**2;
      const rad=.3+p*(warp?1.6:2.32);
      const h=warp?.73:.28;
      const y=warp?-.32:-.075;
      g.globalAlpha=a*(1-f)*sat(f*9+.22);
      arc(g,color+'4f',.098,0,y,rad,rad*h);
      arc(g,color,.022,0,y,rad,rad*h);
      for(let j=0;j<3;j++){
        const turn=TAU*j/3+f*1.5;
        arc(g,ice,.012,0,y,rad-.012,rad*h-.01,turn,turn+.85);
      }
      if(!full||i!==0)continue;
      for(const s of [-1,1]){
        glow(g,s*rad,y,.35,.15,color,.69);
        glow(g,s*rad,y,.67,.022,ice,.77);
      }
      for(let j=0;j<10;j++){
        const angle=TAU*j/10+.31*f,dx=rad*Math.cos(angle),dy=y+h*rad*Math.sin(angle);
        glint(g,dx,dy,.043+.036*grain(j),ice);
      }
      // Contiguous plasma filaments travel around the leading arc.
      g.beginPath();
      for(let j=0;j<=56;j++){
        const angle=TAU*j/56;
        const r=rad+(grain(j)-.5)*.132*Math.sin(f*8+j);
        g.lineTo(r*Math.cos(angle),y+r*h*Math.sin(angle));
      }
      stroke(g,color,.016);
    }
    g.globalAlpha=a;
  }
  function impact(g,t,y,count){
    const a=g.globalAlpha;
    const kick=1-(1-t)**3;
    for(const s of [-1,1]){
      const x=s*.39;
      glow(g,x,y,.75,.31,'#ff661e',1.1*(1-t)**3);
      glow(g,x,y,1.16,.028,amber,.88*(1-t)**4);
      glow(g,x+.21*s,.04,.58,.15,'#ff521b',.5*(1-t)**2);
      for(let j=0;j<count;j++){
        const i=j+(s>0?21:0),v=grain(i+14);
        const speed=.27+grain(i)*1.09;
        const dx=s*speed*kick;
        const dy=-v*(.4+.8*grain(i+8))*t+.92*t*t;
        const X=x+dx,Y=y+dy;
        const lx=s*speed*(1-t)**2*.24,ly=(.12+grain(i+27))*.076*(v-1.65*t);
        g.globalAlpha=a*sat(1.35-t*1.85)*sat(1+(.11-Y)*3.6);
        fill(g,j%3===0?'#fff4af':j%3===1?'#ffa935':'#ff6320',
          X,Y-.012,X+.012*s,Y+.012,X-lx,Y+ly);
      }
      g.globalAlpha=a;
    }
  }
  function meteors(g,t,n){
    const a=g.globalAlpha;
    for(let i=0;i<n;i++){
      const q=(t-.07*i)*2.1;
      if(q<0||q>1.37)continue;
      const ground=(grain(i+11)-.5)*1.54;
      if(q<1){
        const y=-2.24*(1-q),x=ground-y*.45;
        g.globalAlpha=a*sat(q*5);
        glow(g,x,y,.26,.31,'#ff7922',.8);
        fill(g,'#ff7334be',x-.06,y-.025,x+.4,y-.84,x+.05,y+.031);
        fill(g,'#fffac6',x-.026,y,x+.24,y-.54,x+.032,y+.012);
      }else{
        g.globalAlpha=a*sat(1-(q-1)*2.71);
        glow(g,ground,0,.56,.25,'#ff7c26',1);
        glint(g,ground,0,.28,'#ffe89e');
      }
    }
    g.globalAlpha=a;
  }
  function shards(g,t,col,n,inward){
    const a=g.globalAlpha;
    g.globalAlpha*=sat(1-t*t*1.18);
    for(let i=0;i<n;i++){
      const q=inward?1-t:t;
      const angle=i*2.4+.48*q;
      const radius=.34+(.55+grain(i)*.68)*(1-(1-q)**2);
      const X=Math.cos(angle)*radius,Y=-.29+Math.sin(angle)*radius*.72+.13*t*t;
      if(i%4===0){
        if(n>10)glow(g,X,Y,.16,.12,col,.59);
        glint(g,X,Y,.095,ice);
      }
      else{
        const m=X>0?.052:-.052;
        if(n>10)fill(g,col+'72',X,Y,X+m*.4,Y-.038,X*.81,Y*.81-.064);
        fill(g,i%2?col:ice,X,Y,X+m,Y-.016,X+m*.5,Y-.083);
      }
    }
    g.globalAlpha=a;
    glow(g,0,.013,.89,.23,col,.63*(1-t));
  }
  function overtake(g,t,col){
    const a=g.globalAlpha;
    g.globalAlpha*=sat(1-t*t*1.36);
    for(const s of [-1,1]){
      const x=s*(.52+t*.92),y=.2-(1-t)*.68;
      glow(g,x,y,.13,.8,col,.77);
      glow(g,x,y,.46,.05,ice,.38);
      for(let i=0;i<3;i++){
        const dx=x+.087*i*s,b=y+.18*i;
        fill(g,i===0?ice:col,dx,b-.39,dx+s*.035,b-.19,dx+s*.19,b+.31,dx,b-.16);
      }
    }
    g.globalAlpha=a;
  }
  function finish(g,w,h,u,t){
    const a=g.globalAlpha;
    g.globalAlpha*=sat((1-t)*3);
    for(const s of [-1,1]){
      for(let i=0;i<34;i++){
        const j=i+(s>0?34:0),v=.69+grain(j)*1.46;
        const x=w*(.5+s*(.54-t*(.25+.68*grain(j+9))));
        const y=h*(.74+.48*grain(j+21)-v*t*1.89+2.58*t*t);
        if(y<0||y>h)continue;
        const dx=Math.cos(t*25+i)*1.85*u,dy=Math.sin(t*25+i)*2.86*u;
        fill(g,j%4===0?ice:j%3===0?cyan:amber,x-dx,y-dy,x+dy,y-dx,x+dx,y+dy,x-dy,y+dx);
      }
    }
    g.globalAlpha=a;
  }

  function draw(g,r,at,w,h,u,reduced){
    g.save();g.globalCompositeOperation='lighter';
    if(!reduced&&(r.me.boost||r.me.slow)&&!r.finish)rush(g,r,w,h);
    for(const c of r.cars){
      const z=c.pos-r.me.pos;
      if(!c.me&&(z<-3.4||z>98||c.done))continue;
      const p=at(z),W=p.B*.382;
      const x=p.x+c.x*p.B,y=p.y;
      if(x<-W||x>w+W||W<5)continue;
      const jump=c.jump?Math.sin(c.jump/1.16*PI)*.77:0;
      g.save();g.translate(x,y);g.scale(W,W);
      g.globalAlpha*=c.me?1:sat((z+4)/6)*.73;
      const full=!reduced&&(c.me||W>39);
      if(!r.finish){
        if(jump)glow(g,0,0,.77,.14,'#ffdc7d',.6*jump);
        g.translate(0,-jump);
        if(c.shield||c.magnet)shield(g,reduced?0:r.time,!!c.magnet&&!c.shield,sat(Math.max(c.shield,c.magnet)*3));
        if(c.boost||c.brake)wake(g,reduced?0:r.time,c.boost,c.brake,cyan);
      }
      for(const f of r.fx){
        if(f.c!==c||f.type==='finish'||r.finish)continue;
        const t=sat(f.t/f.span),col=f.color||cyan;
        if(reduced){
          glow(g,0,0,.89,.16,col,.64*(1-t));
          continue;
        }
        if(f.type==='sparks')impact(g,t,-.19,full?19:6);
        else if(f.type==='rain')meteors(g,t,full?8:4);
        else if(f.type==='pulse'||f.type==='ring'||f.type==='warp')ripple(g,t,col,f.type==='warp',full);
        else if(f.type==='guard')ripple(g,t,col,true,false);
        else if(f.type==='pass')overtake(g,t,col);
        else if(f.type==='magnet'||f.type==='pickup'||f.type==='stars'){
          shards(g,t,col,full?(f.type==='stars'?10:20):6,f.type==='magnet');
        }
      }
      g.restore();
    }
    const end=r.fx.find(f=>f.type==='finish');
    if(end&&!reduced)finish(g,w,h,u,sat(end.t/end.span));
    g.restore();
  }
  window.TNRaceFX={draw,gate};
})();
