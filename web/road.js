// Traffic and incidents live in the existing street coordinates. No layout or input takeover.
(() => {
  'use strict';

  // Preserve the car body's proportions in WebViews without CSS
  // container lengths or trigonometric functions. Road speed is unchanged.
  const pane=document.getElementById?.('panesTop');
  if(pane && !window.CSS?.supports?.('transform','scaleX(tan(atan2(1px,100cqw)))')){
    let resize, scene, changed;
    function sizeVehicles(){
      if(!scene)return;
      const frame=scene.getBoundingClientRect(), units=scene.viewBox?.baseVal;
      if(!(frame.width>0 && frame.height>0 && units?.width>0 && units.height>0))return;
      const factor=frame.height*units.width/(frame.width*units.height);
      for(const car of scene.querySelectorAll('.bnvehicle')) car.style.transform='scaleX('+factor+')';
    }
    function bindScene(){
      const next=pane.querySelector('.bncard .bnsvg');
      if(scene===next)return;
      resize?.disconnect();
      changed?.disconnect();
      scene=next;
      if(!scene)return;
      const plate=scene.previousElementSibling;
      if(plate?.classList.contains('bnplate'))plate.style.width='100%';
      const card=scene.parentElement;
      changed?.observe(card,{childList:true});
      resize?.observe(card);
      sizeVehicles();
    }
    if(window.ResizeObserver)resize=new ResizeObserver(sizeVehicles);
    else window.addEventListener('resize',sizeVehicles);
    if(window.MutationObserver){
      changed=new MutationObserver(bindScene);
      new MutationObserver(bindScene).observe(pane,{childList:true});
    }
    bindScene();
  }
  const kinds = ['meteor','plane','collapse','lightning','sinkhole','water','taxi'];
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = x => Math.min(1, Math.max(0,x));
  const ease = x => 1 - (1-clamp(x))**3;
  const rand = (min,max) => min + Math.random() * (max-min);
  const times = (n,f) => Array.from({length:n}, (_,i)=>f(i));
  const hidden = () => document.hidden || reduced?.matches || (typeof funOff === 'function' && funOff());
  let running, nextTimer, faceTimer, current, previous, bag = [];
  function peek(el) {
    if (!el || reduced?.matches || !el.dataset.cf) return;
    el.classList.remove('retract');
    el.classList.add('face');
    clearTimeout(el.peekTimer);
    el.peekTimer=setTimeout(()=>{
      el.classList.add('retract');
      el.peekTimer=setTimeout(()=>el.classList.remove('retract','face'),300);
    },3900);
  }
  function candidates(svg) {
    const scene=svg.getBoundingClientRect();
    return [...svg.querySelectorAll('.bncar')].map(el=>{
      const p=el.querySelector('.taxi625-body, image').getBoundingClientRect();
      return {el, x:(p.left+p.width*.64-scene.left)/scene.width};
    });
  }
  function visible() {
    if (hidden() || document.querySelector('.modal:not([hidden]),dialog[open]')) return null;
    const svg=document.querySelector('.bncard .bnsvg');
    if (!svg) return null;
    const box=svg.getBoundingClientRect();
    return box.width>0 && box.height>0 && box.bottom>0 && box.top<innerHeight ? svg : null;
  }
  function faceTick() {
    const svg=visible();
    if (svg && !current) {
      const who=candidates(svg).filter(p=>p.el.dataset.cf && p.x>.075 && p.x<.75);
      if (who.length) peek(who[Math.floor(Math.random()*who.length)].el);
    }
    if (running) faceTimer=setTimeout(faceTick,rand(4800,7500));
  }
  function tick() {
    if (!bag.length) {
      bag=kinds.slice();
      for(let i=bag.length-1;i>0;i--) {
        const j=Math.floor(rand(0,i+1)); [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      if (bag[0]===previous) bag.push(bag.shift());
    }
    const shown=play(bag[0]);
    if (shown) previous=bag.shift();
    if (running) nextTimer=setTimeout(tick,shown ? rand(24000,39000) : 4500);
  }
  function start() {
    if (running) return;
    running=true;
    faceTimer=setTimeout(faceTick,1850);
    nextTimer=setTimeout(tick,rand(7000,11500));
  }
  function cancel() {
    if (!current) return false;
    cancelAnimationFrame(current.id);
    current.layers.forEach(c=>c.remove());
    current=null;
    return true;
  }
  function stop() {
    running=false;
    clearTimeout(nextTimer); clearTimeout(faceTimer);
    cancel();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
  window.addEventListener('resize',cancel);
  reduced?.addEventListener?.('change',cancel);
  window.TaxiRoad=Object.freeze({kinds:Object.freeze(kinds),start,stop,play,peek,cancel});

  function canvas(w,h) {
    const c=document.createElement('canvas');
    c.width=Math.ceil(w); c.height=Math.ceil(h);
    return c;
  }
  function play(kind='meteor') {
    if (current || !kinds.includes(kind)) return false;
    const svg=visible();
    if (!svg) return false;
    const card=svg.closest('.bncard'), rect=svg.getBoundingClientRect();
    const W=150*rect.width/rect.height, d=Math.min(window.devicePixelRatio||1,2);
    const lead={meteor:.83,plane:1.34,lightning:.21,collapse:.23,sinkhole:.1,water:.18,taxi:0}[kind];
    // The SVG covers 41 units per second in a 320-wide viewBox.
    const hits=candidates(svg).map(c=>c.x+41*lead/320).filter(x=>x>.2&&x<.8);
    hits.sort((a,b)=>Math.abs(a-.55)-Math.abs(b-.55));
    const X=(hits[0]||rand(.44,.64))*W;
    const layers=times(2,i=>{
      const layer=canvas(rect.width*d,rect.height*d);
      layer.className='road-fx'+(i?' front':'');
      layer.setAttribute('aria-hidden','true');
      return layer;
    });
    const ctx=layers.map(c=>c.getContext('2d'));
    if (ctx.some(c=>!c)) return false;
    const [back,front]=ctx;
    const draw=incident(kind,W,X,card,back,front);
    card.append(...layers);
    const active=current={layers,id:0};
    const startAt=performance.now();
    let last=-100;
    const end=kind==='taxi'?3.45:4.4;
    function frame(now) {
      if (current!==active) return;
      const t=(now-startAt)/1000-lead;
      if (!svg.isConnected || t>=end || hidden()) {cancel();return;}
      if (now-last>=29) {
        last=now;
        try {
          for(const g of ctx) {
            g.setTransform(g.canvas.width/W,0,0,g.canvas.height/150,0,0);
            g.clearRect(0,0,W,150);
            g.globalAlpha=clamp((end-t)/.8);
          }
          draw(t);
        } catch (err) {
          cancel(); console.warn('走行シーンの描画を中断しました。',err); return;
        }
      }
      active.id=requestAnimationFrame(frame);
    }
    active.id=requestAnimationFrame(frame);
    return true;
  }

  function path(g,points) {
    g.beginPath();
    for(let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
  }
  function poly(g,color,...p) {path(g,p);g.fillStyle=color;g.fill()}
  function line(g,color,width,...p) {path(g,p);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
  function grad(g,x,y,x2,y2,...colors) {
    const q=g.createLinearGradient(x,y,x2,y2);
    colors.forEach((c,i)=>q.addColorStop(i/(colors.length-1),c));
    return q;
  }
  function ellipse(g,color,x,y,w,h) {
    g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fillStyle=color;g.fill();
  }
  function glow(g,x,y,r,color,ratio=1) {
    if (r<=0) return;
    g.save();g.translate(x,y);g.scale(1,ratio);
    const q=g.createRadialGradient(0,0,0,0,0,r);
    q.addColorStop(0,color);q.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);g.restore();
  }
  // Cache irregular plumes. Individual puffs roll, expand and cool under their own motion.
  function plume(light) {
    const pic=canvas(128,128), g=pic.getContext('2d');
    for(let i=0;i<36;i++){
      const a=i*2.4,r=rand(3,39),x=64+r*cos(a),y=64+r*sin(a);
      glow(g,x,y,rand(15,30),light?'#a99e8c90':'#201f23ce');
      glow(g,x-2,y-4,rand(10,23),light?'#e2d8c496':'#70676491');
    }
    return pic;
  }
  function smoke(g,pic,x,y,size,rotation,alpha) {
    if(alpha<=0 || size<=0) return;
    g.save();g.translate(x,y);g.rotate(rotation);g.globalAlpha*=alpha;
    g.drawImage(pic,-size/2,-size/2,size,size);
    g.restore();
  }
  function aircraft(g,x,y,angle) {
    g.save();g.translate(x,y);g.rotate(angle);
    const alloy=grad(g,0,-13,0,10,'#9daab4','#fafbf6','#d5dce0','#46505c','#8a99a7');
    const fin=grad(g,-147,-42,-131,3,'#205779','#0d2336','#43798a');
    const shape=(fill,seq)=>{g.fillStyle=fill;g.fill(new Path2D(seq))};
    poly(g,'#8a9fae',-60,-6,-110,-29,-119,-30,-93,-3);
    line(g,'#cfebff',.8,-60,-6,-110,-29,-119,-30);
    shape(fin,'M-132 -6L-151 -40L-143 -40Q-139 -40 -135 -36L-105 -6Z');
    poly(g,'#fa8234',-145,-31,-124,-17,-127,-22,-147,-34);
    shape(alloy,'M0 0Q-8 -6 -14 -10Q-19 -12 -31 -12H-121Q-142 -11 -153 -6Q-156 -4 -150 -3L-104 8Q-95 10 -79 10H-27Q-1 8 1 3Z');
    shape('#1a4858','M0 0Q-12 4 -40 4L-122 3L-110 6L-35 7Q-11 7 0 2Z');
    poly(g,'#fd8239',-125,2,-24,3,-13,2,-28,4,-120,3);
    poly(g,'#142631',-9,-6,-4,-2,-12,-3,-14,-6);
    poly(g,'#142631',-15,-6,-13,-3,-18,-3,-19,-6);
    for(let i=0;i<25;i++) {
      const a=-25-i*4;
      if(i%11===0) {
        g.strokeStyle='#53606b';g.lineWidth=.45;g.strokeRect(a-1,-7,3.3,9);
      } else ellipse(g,'#26343e',a,-3,.9,1.17);
    }
    poly(g,alloy,-115,-4,-153,1,-165,0,-134,-6);
    poly(g,'#536778',-52,4,-109,27,-122,26,-82,2);
    poly(g,'#c6ced4',-54,4,-111,25,-122,25,-82,3);
    line(g,'#f3fcff',.9,-52,4,-112,26,-122,25);
    line(g,'#ff8838',1.4,-122,25,-127,20);
    poly(g,'#8f9caa',-65,7,-55,7,-48,16,-59,17);
    const nacelle=grad(g,0,9,0,24,'#edf4fa','#587887','#15292e','#8da2ab');
    shape(nacelle,'M-73 12L-53 9V24L-72 22L-78 19V15Z');
    ellipse(g,'#cfdce4',-53,16.5,4.6,7.5);ellipse(g,'#19232c',-52.6,16.5,3.7,6.5);ellipse(g,'#72808a',-53,16.5,1.1,2);
    glow(g,-120,25,4.3,'#ff394ce0');glow(g,-53,4,7,'#ffebbfe0');
    g.restore();
  }
  function bolt(x,y,x2,y2,n,amplitude) {
    const p=[];
    for(let i=0;i<=n;i++) {
      const u=i/n;
      p.push(x+(x2-x)*u+rand(-1,1)*amplitude*sin(PI*u)**.65,y+(y2-y)*u);
    }
    return p;
  }
  // Sample the visible crop and anchor the break to textured masonry or lights.
  // A soft displacement of the actual facade keeps windows and signage aligned.
  function facade(card,W,impact) {
    const img=card.querySelector('.bnplate img');
    if (!img?.complete || !img.naturalWidth) return null;
    const outer=card.querySelector('.bnplate').getBoundingClientRect();
    const r=img.getBoundingClientRect();
    if (!r.width || !r.height || !outer.height) return null;
    const k=150/outer.height;
    const cover=typeof getComputedStyle!=='function' || getComputedStyle(img).objectFit==='cover';
    const scale=(cover?Math.max:Math.min)(r.width/img.naturalWidth,r.height/img.naturalHeight);
    const w=img.naturalWidth*scale, h=img.naturalHeight*scale;
    const lx=(r.left-outer.left+(r.width-w)*.5)*k, ly=(r.top-outer.top+(r.height-h)*.5)*k;
    const L=Math.max(0,lx,(r.left-outer.left)*k),R=Math.min(W,lx+w*k,(r.left+r.width-outer.left)*k);
    if (R-L<45) return null;
    const ref=canvas(W*2,300), g=ref.getContext('2d');
    if(!g) return null;
    g.drawImage(img,2*lx,2*ly,2*w*k,2*h*k);
    let pixels;
    try { pixels=g.getImageData(0,0,ref.width,ref.height).data; }
    catch (_) { return null; }
    function light(x,y) {
      const n=4*(Math.round(2*x)+Math.round(2*y)*ref.width);
      return (.24*pixels[n]+.67*pixels[n+1]+.09*pixels[n+2])*pixels[n+3]/255;
    }
    // Smooth sky, water and empty edge strips are left untouched.
    function detail(x,y) {
      let amount=0;
      for(let u=x-8;u<=x+8;u+=2)for(let v=y-9;v<=y+9;v+=3){
        const a=light(u,v);
        amount+=Math.min(105,Math.abs(a-light(u+1.5,v))+Math.abs(a-light(u,v+1.5)));
      }
      return amount/63;
    }
    let X=0,Y=0,high=8;
    for(let x=Math.max(L+22,impact-43);x<=Math.min(R-22,impact+43);x+=5){
      for(let y=47;y<95;y+=6){
        const score=detail(x,y)/(1+Math.abs(x-impact)*.024+Math.abs(y-77)*.009);
        if(score>high){X=x;Y=y;high=score}
      }
    }
    if(!X) return null;
    const radius=Math.min(32,R-X,X-L);
    // Feathered, local, pre-rendered shear of the source. No generic black
    // rectangles appear behind the moving fragments.
    const area=canvas(160,190), a=area.getContext('2d');
    if(!a) return null;
    const x0=X-40,y0=Y-47;
    for(let j=0;j<95;j++){
      const t=j/95;
      const slit=1.2*Math.sin(j*.28)+.63*Math.sin(j*1.33);
      const u=Math.sin(Math.PI*t);
      const fall=6.6*u+slit*.36;
      a.drawImage(ref,x0*2+(slit+3*u)*2,(y0+j-fall)*2,160,2,0,j*2,160,2.1);
    }
    a.save();a.scale(2,2);
    glow(a,40,48,37,'#0a1119c4',1.28);
    const scars=[];
    for (let i=0;i<18;i++) {
      const theta=2*PI*i/18, reach=rand(.52,1.05);
      const p=times(7,j=>{
        const distance=(j+1)/7*reach;
        return [40+cos(theta)*distance*radius+rand(-2,2),47+sin(theta)*distance*35+rand(-1,1)];
      }).flat();
      line(a,'#0a0c10ac',rand(.35,1.7),...p);
      line(a,'#ffcf962b',.46,...p.map((v,j)=>j%2?v+.7:v));
      scars.push({x:X+p[6]-40,y:Y+p[7]-47,size:rand(1.1,3.8),phase:rand(0,2*PI)});
    }
    a.globalCompositeOperation='destination-in';
    const mask=a.createRadialGradient(40,47,3,40,47,radius);
    mask.addColorStop(0,'#000');mask.addColorStop(.42,'#000e');mask.addColorStop(1,'#0000');
    a.translate(40,47);a.scale(1,1.28);a.translate(-40,-47);
    a.fillStyle=mask;a.fillRect(0,0,80,95);a.restore();
    const grit=times(63,(_,i)=>{
      const t=rand(0,2*PI),r=rand(.04,.94),x=X+r*radius*cos(t),y=Y+r*26*sin(t);
      const edge=rand(1.05,i%4?3.8:7.8),v=rand(.5,1.4);
      const shape=times(5,j=>{
        const angle=j*PI*.4;
        return [cos(angle)*edge*rand(.45,1.05),sin(angle)*edge*v*rand(.44,1)];
      }).flat();
      return {x,y,shape,edge,wait:.04+r*.24+rand(0,.2),spin:rand(-6,6),
        vx:(x-X)*rand(.4,1.8)+rand(-15,15),lift:rand(7,48),fade:rand(.43,.85),
        reflection:i%4===0?'#abc6d4ba':'#c3b19373'};
    });
    const powder=plume(true), soot=plume(false);
    const billows=times(18,(_,i)=>({
      x:X+rand(-19,19),y:Y+rand(-12,15),delay:rand(.01,.64),radius:rand(20,48),
      drift:rand(-11,11),rise:rand(-7,23),spin:rand(-1.5,1.5),dark:i%3===0
    }));
    return (ctx,t)=>{
      ctx.save();
      ctx.globalAlpha*=ease(t*4.9);
      ctx.drawImage(area,x0,y0,80,95);
      for(const scar of scars) {
        const heat=clamp(1.2-t*.52);
        if(heat>0)glow(ctx,scar.x,scar.y,heat*scar.size*(.86+.17*sin(t*17+scar.phase)),'#ffab52a1');
      }
      ctx.restore();
      for(const c of grit) {
        const age=t-c.wait;
        if(age<0||age>c.fade)continue;
        const y=c.y+age*(170*age-c.lift);
        if(y>125)continue;
        const x=c.x+c.vx*age;
        ctx.save();ctx.translate(x,y);ctx.rotate(c.spin*age);
        ctx.globalAlpha*=clamp((c.fade-age)*5)*clamp((125-y)*.08);
        ctx.scale(.46+.54*Math.abs(cos(age*c.spin)),1);
        path(ctx,c.shape);ctx.closePath();ctx.clip();
        const size=c.edge*1.55;
        ctx.drawImage(ref,(c.x-size)*2,(c.y-size)*2,size*4,size*4,-size,-size,size*2,size*2);
        ctx.fillStyle='#18243148';ctx.fillRect(-size,-size,size*2,size*2);
        line(ctx,c.reflection,.48,...c.shape.slice(0,6));ctx.restore();
      }
      for(const p of billows){
        const age=t-p.delay;
        if(age<0 || age>2.9) continue;
        const speed=1-Math.exp(-age*2.5);
        const size=p.radius*(.62+age*.78)*ease(age*5);
        smoke(ctx,p.dark?soot:powder,p.x+p.drift*speed+4*age,p.y-p.rise*age,size,p.spin*age,
          (.34+.12*speed)*clamp(1.14-age*.45));
      }
    };
  }
  function fracture(g,ring,cracks,x,t,hole) {
    g.save();g.translate(x,136);g.scale(ease(t*3),ease(t*3));
    for(const c of cracks) {
      line(g,'#cabda7a0',1.9,...c);line(g,'#18191c',1.1,...c);
      line(g,'#121214',.5,c[4],c[5],c[4]*1.08,c[5]+2,c[4]*1.35,c[5]+3);
    }
    if(hole) g.scale(1.42,1.5);
    const surface=grad(g,0,-10,0,9,'#2f3235','#17191b','#030508','#15171d');
    poly(g,surface,...ring.flat());
    for(let i=0;i<ring.length;i++) {
      const [x,y]=ring[i], [x2,y2]=ring[(i+1)%ring.length];
      const h=1.3+Math.sin(i*12)*1.1;
      poly(g,i%2?'#484645':'#6f6a63',x,y,x2,y2,x2*.82,y2*.92+h,x*.85,y*.82+h);
      line(g,i%3?'#aa9e8a':'#56616b',.6,x,y,x2,y2);
      if(i%2) poly(g,'#464345',x,y,x2,y2,x*1.19,y*1.12-4);
    }
    g.restore();
  }
  function incident(kind,W,X,card,b,f) {
    const air=kind==='plane', hot=air||kind==='meteor', electric=kind==='lightning', water=kind==='water';
    if (kind==='taxi') {
      const taxi=new Image();
      taxi.src=typeof driveAsset_==='function'?driveAsset_('street-chaburi'):'img/drive/street-chaburi.webp';
      return t=>{
        if (!taxi.complete || !taxi.naturalWidth) return;
        const x=-140+t*(W+175)/3.28;
        glow(f,x+62,146,74,'#08080bee',.09);
        glow(f,x+144,132,37,'#ffebbb88',.17);
        f.drawImage(taxi,x,102,128,44.8);
      };
    }
    const dust=plume(true), sooty=plume(false);
    const cx=X+(air?-54:kind==='collapse'?0:41);
    const building=hot||kind==='collapse'?facade(card,W,cx):null;
    const rocks=times(42,i=>({
      life:rand(.48,1.8), vx:rand(-108,108), vy:rand(25,152),
      offset:rand(-11,11), delay:rand(0,.25), size:rand(.5,3.7), spin:rand(-7,7), face:i%3
    }));
    const sparks=times(89,()=>({angle:rand(.04,PI-.04),speed:rand(55,218),delay:rand(0,.4),life:rand(.22,1.24)}));
    const clouds=times(33,()=>({
      vx:rand(-65,65),vy:rand(11,62),spin:rand(-1,1),delay:rand(.05,1.36),r:rand(12,41)
    }));
    const ring=times(37,i=>{
      const a=2*PI*i/37,r=rand(.77,1.18);
      return [41*cos(a)*r,8*sin(a)*r];
    });
    const cracks=times(17,i=>{
      const a=i*2.4,l=rand(38,95);
      return times(6,j=>{
        const r=l*(j+1)/6;
        return [r*cos(a)+rand(-7,7),.2*r*sin(a)+rand(-2,2)];
      }).flat();
    });
    const trail=times(16,i=>{
      const a=i*PI/8,r=rand(9.8,13.35);
      return [cos(a)*r,sin(a)*r];
    });
    const lightning=bolt(X+38,-1,X,131,23,15);
    const forks=times(7,i=>{
      const j=4+i*4;
      return bolt(lightning[j],lightning[j+1],lightning[j]+rand(-66,66),lightning[j+1]+rand(26,78),9,5);
    });
    const drops=water?times(224,()=>({
      vx:rand(-68,68),vy:rand(85,262),alpha:rand(.4,1),delay:rand(0,1.5)
    })):[];
    function meteor(t) {
      const x=X-109*t,y=119+183*t;
      glow(b,x,136,69,'#ff7c2db8',.17);
      for(let i=17;i>0;i--){
        const u=i*.038;
        smoke(b,sooty,x+u*109,y-u*183,27+u*36,u*2,1-u);
      }
      f.save();f.translate(x,y);f.rotate(.54);
      glow(f,0,-15,36,'#ff922acc',2.1);
      for(let i=0;i<16;i++) {
        const r=sin(i*42+t*9)*12;
        const z=(t*120+i*23)%93;
        line(f,'#ffce729f',.62,r*1.7,z,r*1.72,z-6+cos(i)*4);
        const flame=grad(f,0,-8,0,-67,i%3?'#fff9a9':'#ff6a13','#ff5c0a7b','#ff5c0a00');
        poly(f,flame,r-3,4,r+1,4,r+sin(t*9+i)*6,-49+cos(t*9+i)*19);
      }
      ellipse(f,'#ffc046',0,0,13.4,13.4);
      poly(f,grad(f,-8,-12,4,12,'#98918c','#5e453c','#151517'),...trail.flat());
      for(let i=0;i<trail.length;i++) {
        const [x,y]=trail[i], [x2,y2]=trail[(i+1)%trail.length];
        poly(f,i%3?'#261e1ab0':'#76574bb0',x,y,x2,y2,x*.25,y*.25+3);
        if(i%3===0) line(f,'#ff8234',.65,x,y,x*.76,y*.81,x*.58-1,y*.57);
      }
      glow(f,0,13,22,'#fffacbc9',.29);f.restore();
    }
    function plane(t) {
      const slide=ease(t*1.6);
      const x=X+Math.min(0,t)*166+slide*59;
      const y=t<0?112+65*t+10*t*t:112+7*slide;
      const theta=t<0 ? .34+t*.071 : .34*(1-slide)-.013*slide;
      glow(b,x-64,136,104,'#100d0e97',.11);
      for(let i=0;i<13;i++){
        const u=i*.067;
        smoke(b,sooty,x-70-u*111,y+4-56*theta-25*u,21+u*29,u+t*.7,.85-u*.8);
      }
      aircraft(f,x,y,theta);
      glow(f,x-67,y+14-60*theta,15+sin(t*28)*4,'#ff872ce6',.5);
    }
    function fountain(t) {
      const height=clamp(t*5)*clamp((3.4-t)*1.7);
      for (let i=0;i<11;i++){
        const h=height*(83+sin(i+t*4)*27);
        const x=sin(i*5+t*2)*12;
        const jet=grad(f,X,138,X,137-h,'#85b5d38f','#afdcf585','#ebfbff00');
        f.beginPath();
        f.moveTo(X-3+sin(i)*3.5,135);
        f.quadraticCurveTo(X+x*.53,135-h*.74,X+x*1.8,135-h);
        f.quadraticCurveTo(X+x*.8,135-h*.74,X+4+sin(i)*3.5,135);
        f.fillStyle=jet;f.fill();
        smoke(f,dust,X+x*1.65,138-h*.75,36,i*.33+t,.09*height);
      }
      for (const p of drops) {
        const a=(t-p.delay)%1.6;
        if (a<=0 || t-a>3) continue;
        const x=X+p.vx*a, y=135-p.vy*a+155*a*a;
        if (y>141) continue;
        f.globalAlpha*=p.alpha;
        line(f,'#def5ff',1,x,y,x+p.vx*.021,y+(-p.vy+310*a)*.022);
        f.globalAlpha/=p.alpha;
      }
      glow(f,X,136,53,'#c3dbe4cd',.12);
    }
    function flash(t) {
      if (t>.46) return;
      f.save();f.globalAlpha*=clamp(1-t*2.2);
      glow(f,X,88,135,'#81c2ffd9');
      for (const v of forks) line(f,'#afdaffbb',.84,...v);
      for(const [color,r] of [['#79bbff49',11],['#b7e8ff95',4],['#f7fcff',1.51]]) line(f,color,r,...lightning);
      glow(f,X,123,39,'#f0faff');
      f.restore();
    }
    return t=>{
      if(t<0) {
        if (air) plane(t);
        else if (hot) meteor(t);
        else if (electric) glow(b,X+12,-4,111,'#99caff6e');
        return;
      }
      if (building) building(b,t);
      if (hot || electric) {
        glow(b,X,94,145,'#ffa047'+(t<.3?'96':'40'));
        glow(b,X,136,114,'#ff9334b7',.1);
      }
      fracture(b,ring,cracks,X,t,kind==='sinkhole');
      if(water) {fountain(t);return;}
      if(electric) flash(t);
      if(air) plane(t);
      if(hot) {
        // Localized bloom and incandescent debris. No screen-wide flashes.
        const power=clamp((1.3-t)*.9);
        glow(f,X,115,83*power,'#ff6a13eb');
        glow(f,X,118,50*power,'#ffe893');
        for(let i=0;i<23;i++) {
          const u=(t+i*.051)%.68;
          if (t<u || t-u>2.05) continue;
          const x=X+sin(i*3.52)*34+u*11, y=128-u*(49+sin(i*7)*41);
          const r=(10+cos(i)*4)*(1.3-u)*clamp((2.7-t)*1.25);
          glow(f,x,y,r,'#ff6729da',1.7);
          glow(f,x,y+2,r*.77,'#ffd881dd',1.25);
        }
      }
      for(const p of clouds){
        const a=t-p.delay;
        if (a<0) continue;
        const x=X+p.vx*(1-Math.exp(-a*2.5))+a*7, y=130-p.vy*a*(hot ? .85 : .52);
        const d=(p.r+Math.min(1.6,a)*36)*ease(a*5);
        const dark=hot && p.vy>31;
        smoke(dark||p.vy>27?b:f,dark?sooty:dust,x,y,d,p.spin*a,(dark ? .84 : .55)*clamp(1.25-a*.58));
      }
      for(const p of rocks) {
        const a=t-p.delay;
        if(a<0 || a>p.life) continue;
        const x=X+p.offset+p.vx*a,y=130-p.vy*a+126*a*a;
        if(y>149) continue;
        const r=p.size;
        f.save();f.translate(x,y);f.rotate(p.spin*a);f.globalAlpha*=clamp((p.life-a)*4);
        poly(f,p.face===2?'#635c55':'#272628',-r,0,-.4*r,-r,r,.18*r,r*.51,r);
        line(f,p.face?'#b4a993':'#8ba8ba',.6,-r,0,-.4*r,-r,r,.18*r);f.restore();
      }
      if(hot||electric) for(const p of sparks) {
        const a=t-p.delay;
        if(a<0 || a>p.life) continue;
        const dx=p.speed*cos(p.angle),dy=-p.speed*sin(p.angle);
        const x=X+dx*a,y=128+dy*a+103*a*a;
        if(y>149) continue;
        line(f,electric?'#d5f7ff':'#ffb951',.85,x,y,x-dx*.036,y-(dy+206*a)*.036);
        ellipse(f,'#fff4c1',x,y,.8,.8);
      }
    };
  }
})();
