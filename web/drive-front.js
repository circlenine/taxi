// Oncoming fleet. In these drawings y=0 is the tyre contact patch.
// Bake the body, glass, fixtures and soft headlight spill together.
(() => {
  'use strict';
  const cache=new Map();
  const ink='#04060b',ice='#e4f4ff';
  const model=d=>d.id==='ana'?'sienta':d.id==='jin'||d.id==='pon'?'jpn':'crown';
  const tops={sienta:333,jpn:350,crown:270};
  function illustrate(g,m,color,number,sign) {
    const crown=m==='crown',jpn=m==='jpn';
    const lamp=crown?'#ffebc5':'#b9e2ff';
    const roof=-tops[m],base=crown?-176:jpn?-206:-191;
    g.translate(256,424);g.textAlign="center";g.textBaseline="middle";g.lineJoin=g.lineCap='round';
    function shade(k) {
      const target=k<0?[1,2,7]:[226,239,255];
      return 'rgb('+target.map((v,i)=>{
        const ch=parseInt(color.slice(i*2+1,i*2+3),16);
        return Math.round(ch+(v-ch)*Math.abs(k));
      }).join(',')+')';
    }
    const grad=(x,y,a,b,...stops)=>{
      const brush=g.createLinearGradient(x,y,a,b);
      stops.forEach((s,i)=>brush.addColorStop(i/(stops.length-1),s));
      return brush;
    };
    const vert=(a,b,...c)=>grad(0,a,0,b,...c);
    const alloy=(a,b)=>grad(a,0,b,0,'#626d75','#feffff','#7e8b98','#dadde1','#778698','#fbffff','#4a5259');
    const path=(d,c,s,w=1)=>{
      const p=new Path2D(d);
      if(c){g.fillStyle=c;g.fill(p)}
      if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}
    };
    const line=(d,s,w=1)=>path(d,null,s,w);
    const box=(x,y,w,h,r,c,s,t=1)=>{
      r=Math.min(w/2,h/2,r);
      g.beginPath();g.moveTo(x+r,y);
      g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
      g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
      if(c){g.fillStyle=c;g.fill()}
      if(s){g.strokeStyle=s;g.lineWidth=t;g.stroke()}
    };
    const oval=(x,y,w,h,c,s,t=1)=>{
      g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);
      if(c){g.fillStyle=c;g.fill()}
      if(s){g.strokeStyle=s;g.lineWidth=t;g.stroke()}
    };
    const glow=(x,y,w,h,c)=>{
      g.save();g.translate(x,y);g.scale(w,h);
      const soft=g.createRadialGradient(0,0,0,0,0,1);
      soft.addColorStop(0,c);soft.addColorStop(1,c.slice(0,7)+'00');
      g.fillStyle=soft;g.fillRect(-1,-1,2,2);g.restore();
    };
    const mirror=fn=>{
      for(const side of [-1,1]){g.save();g.scale(side,1);fn(side);g.restore()}
    };
    // Low road reflections and sculpted tread.
    glow(0,-3,224,30,'#020304ff');oval(0,-5,177,12,'#000102c5');
    box(-159,-92,318,65,18,ink);
    mirror(()=>{
      glow(147,16,102,68,lamp+'45');
      glow(146,10,47,79,lamp+'23');
      box(129,-85,46,85,7,grad(129,0,175,0,ink,'#25292f','#0d0c10','#272936',ink),ink,2);
      for(let x=134;x<175;x+=8)box(x,-62,2,61,1,ink);
    });
    // The tall JPN pillars, tapered sedan and rounded van are drawn separately.
    const shell=crown?
      'M-181-68L-179-132L-141-176L-110-252Q-106-264-85-265Q0-272 85-265Q106-264 110-252L141-176L179-132L181-68Z':
      jpn?'M-183-53L-181-159L-160-206L-137-324Q-133-343-108-345Q0-352 108-345Q133-343 137-324L160-206L181-159L183-53Z':
      'M-170-40Q-184-49-183-116Q-182-153-156-191L-125-300Q-118-324-94-326Q0-336 94-326Q118-324 125-300L156-191Q182-153 183-116Q184-49 170-40Z';
    path(shell,vert(roof,-40,shade(.51),color,shade(-.55),shade(.22),shade(-.5),color),ink,4);
    line(shell,'#e9f7ff99',2);
    const glass=crown?
      'M-129-177L-100-246Q-97-254-82-254Q0-259 82-254Q97-254 100-246L129-177Q0-172-129-177Z':
      jpn?'M-149-208L-125-319Q-124-329-108-330Q0-337 108-330Q124-329 125-319L149-208Q0-201-149-208Z':
      'M-143-192L-112-299Q-108-310-93-311Q0-321 93-311Q108-310 112-299L143-192Q0-185-143-192Z';
    path(glass,vert(roof,base,'#0a121f','#304454','#2e3940','#0c111b'),ink,5);
    g.save();g.clip(new Path2D(glass));
    mirror(side=>{
      const highlight=side>0?'#f8d3ac':'#a8d7ff';
      box(42,base-46,46,42,10,'#080d15d7');
      box(36,base-18,60,42,9,'#0b1017');
      for(let i=0;i<8;i++)box(75+i*10,roof+24+(i%4)*8,3+i%2*3,27+i*4,1,highlight+'1a');
      line('M0 '+(base-1)+'l138 -10',ink,3);
    });
    box(-3,roof+8,6,26,0,ink);box(-23,roof+33,46,10,4,ink,'#586069');
    box(74,base-27,47,22,2,ink);
    g.font='bold 16px sans-serif';
    g.fillStyle='#ff694b';g.fillText('空車',97,base-16,41);
    glow(95,base-16,40,20,'#ff514238');
    g.transform(1,0,-.67,1,0,0);
    box(-256,-356,42,200,0,'#dcf3ff20');box(-209,-356,10,200,0,'#ddf5ff25');
    box(-170,-356,82,200,0,'#ddeeff12');
    g.restore();line(glass,'#b9dfed7a',1.7);
    // The same roof artwork as the rear view, centred on the windscreen.
    if(!window.TNRoofSigns?.draw(g,sign,0,roof+3,1)){
      oval(0,roof-25,26,26,sign==='625'?'#ff8b25':'#ffe64d',ink,2);
      g.fillStyle=ink;g.fillText(sign==='625'?'625':'TAXI',0,roof-24,43);
    }
    const hood=crown?-135:jpn?-164:-144;
    path('M-144 '+base+'Q0 '+(base+7)+' 144 '+base+'L177 '+hood+'H-177Z',
      vert(base,hood,shade(.1),shade(.29),color,shade(.4)));
    mirror(s=>{
      const tint=s>0?'#ffd8bf':'#b4e4ff';
      const x=crown?119:134;
      const contour='M'+x+' '+base+'L167 '+hood+'L159 -42';
      line(contour,tint+'8c',2.3);
      path('M'+(x-35)+' '+base+'h22L149 '+hood+'h-21Z',tint+'3a');
      g.translate(0,base+(jpn?8:crown?34:-15));
      line('M153 11L176 3L185 -16',ink,8);
      box(168,-28,32,25,9,vert(-28,-3,shade(.55),color,ink,shade(.18)),ink,2);
      line('M172-24H194',ice,1.6);
      line('M178-9H198',tint,2);
    });
    const bumper=vert(hood,-31,shade(.35),color,shade(-.5),shade(.17),color,ink);
    const chrome=alloy(-180,180);
    const lampY=crown?-112:jpn?-137:-128;
    const lens=vert(lampY-20,lampY+21,'#6883a0','#c4e6fb','#334254','#758796','#effaff');
    if(crown){
      // Squared sealed beams, amber markers and upright chrome grille.
      box(-180,-135,360,91,9,bumper,ink,3);
      box(-181,-87,362,50,8,vert(-87,-37,shade(.42),color,shade(.15),ink),ink,2);
      box(-91,-138,182,54,3,ink,chrome,5);
      for(let i=-83;i<=83;i+=6)box(i,-133,2,45,0,'#9ca7ab');
      for(let y=-127;y<=-92;y+=11)box(-86,y,172,2,0,'#9cabb8');
      path('M-13-117L-6-111L0-121L6-111L13-117L8-104H-8Z','#efc273',ink,1.8);
      line('M-178-78H178',chrome,3);
      box(-119,-63,238,18,4,ink);
      mirror(()=>{
        box(95,-133,81,44,6,lens,chrome,2);
        box(163,-132,12,42,3,'#ff992f');
        box(98,-128,24,34,3,'#ffedca');
        box(125,-128,34,34,4,'#fffdfa');
        for(let k=101;k<161;k+=4)box(k,-129,1,36,0,'#8d826333');
        box(129,-64,34,16,4,'#ffcd73',ink,2);
      });
    }else if(jpn){
      // Deep horizontal louvres, blue hybrid emblem and twin projector lenses.
      box(-181,-166,362,126,14,bumper,ink,2.5);
      box(-181,-117,362,74,13,vert(-117,-43,shade(.23),color,ink,shade(.1)),ink,2);
      box(-91,-169,182,105,12,ink,chrome,5);
      for(let i=0;i<8;i++)box(-85,-162+12*i,170,5,2,vert(-162+i*12,-157+i*12,'#f5fbff','#414f60','#111925'));
      mirror(()=>{
        box(95,-164,77,47,7,lens,chrome,2);
        oval(114,-140,13,15,'#b3dfff',ink,2);
        oval(143,-138,18,18,'#f8fcff',ink,2);
        line('M98-123H164V-155',ice,4);
        box(164,-155,6,28,1,'#ffb24f');
        box(105,-102,56,42,11,ink,'#4c545f',2);
        box(114,-92,38,7,3,'#d7f3ff');
        line('M171-103V-64Q168-52 152-52H104',chrome,4);
      });
    }else{
      // Swept van lenses and tall rounded lower grille.
      path('M-172-154Q-113-146 0-147Q113-146 172-154Q193-90 169-38Q0-26-169-38Q-193-90-172-154Z',bumper,ink,2);
      path('M-137-47Q-127-113-90-119Q0-130 90-119Q127-113 137-47Q0-36-137-47Z',ink,chrome,3);
      for(let i=0;i<7;i++){
        const span=88+6*i;
        box(-span,-111+i*10,span*2,3,1,'#455466');
      }
      mirror(()=>{
        path('M20-145Q66-137 86-145Q119-164 162-159Q173-157 165-133Q155-108 111-117L86-129L20-135Z',lens,ink,4);
        line('M9-143Q77-138 90-144Q124-160 162-157',chrome,3);
        oval(136,-136,15,14,ice,'#2b3545',2);
        line('M94-134Q136-111 159-133','#f7fcff',4);
        path('M166-124Q181-86 161-47L138-58Q144-91 165-93Z',ink,'#506478',2);
        oval(154,-72,8,9,'#f9ffff','#727e8c',2);
      });
    }
    if(!crown){
      g.save();g.translate(0,jpn?-139:-140);
      oval(0,0,19,13,'#072041',chrome,3);
      oval(0,0,6,11,null,ice,2.2);oval(0,-4,14,5,null,ice,2.2);
      g.restore();
    }
    const plateY=crown?-63:jpn?-91:-82;
    box(-57,plateY-27,114,54,5,ink);
    box(-54,plateY-24,108,48,3,vert(plateY-24,plateY+24,'#083e39','#075342','#002d2c'),'#cbe6db',2);
    g.fillStyle='white';g.font='900 33px Arial,sans-serif';
    g.fillText(number,0,plateY+1,101);
    mirror(()=>{
      const x=crown?142:jpn?143:136,y=jpn?-138:crown?-111:-136;
      glow(x,y,91,68,lamp+'99');glow(x,y,107,10,lamp+'a4');
      glow(x,y,43,31,'#ffffffcf');oval(x,y,12,10,'white');
      glow(x,y,9,32,'#ffffff8f');
    });
  }

  function draw(g,d,x,y,w,time) {
    if(!g||!d||!(w>0))return;
    const m=model(d);
    const digits=String(d.plate??'').normalize('NFKC').replace(/\D/g,'').slice(0,4);
    const plate=digits.length===4?digits.slice(0,2)+'-'+digits.slice(2):digits.padStart(4,'・');
    const paint=d.gear?.paint?.color;
    const color=/^#[a-f0-9]{6}$/i.test(paint)?paint:'#090a0c';
    const lamp=d.gear?.lamp?.style||(d.id==='ana'?'625':d.id==='dai'?'kankyo':'milight');
    const key=[m,color,plate,lamp,Boolean(window.TNRoofSigns)].join('/');
    let image=cache.get(key);
    if(!image){
      image=document.createElement('canvas');image.width=512;image.height=512;
      const ctx=image.getContext('2d');if(!ctx)return;
      illustrate(ctx,m,color,plate,lamp);
      if(cache.size>=8)cache.delete(cache.keys().next().value);
      cache.set(key,image);
    }
    const k=w/400;
    g.drawImage(image,x-256*k,y-424*k,512*k,512*k);
  }
  window.TNDriveFront=Object.freeze({draw,heightRatio:d=>(tops[model(d)]+60)/400});
})();
