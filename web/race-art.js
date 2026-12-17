// TAXINOTE · rear-view taxi liveries & portrait medallions.
// Rasterise each loadout once. All movement, lighting pulses and boost trails
// are composited in the race frame, independently of the cached illustration.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const paintDefault = '#202d45';
  const ids = ['dai', 'shun', 'kai', 'ana', 'jin', 'pon'];
  const accents = ['#ffab41','#77d4ff','#ff8db7','#ff8331','#ba9aff','#68ead4'];
  const colorOf = id => accents[ids.indexOf(id)] || '#81eaff';
  const cache = new Map(), portraits = new Map(), personal = new Map();
  const carSlots = ['paint','wing','wheels','glow','gadget','trophy'];
  const faceSlots = ['hat','glasses','mask','earrings'];
  const isHex = s => typeof s === 'string' && /^#[a-f\d]{6}$/i.test(s);
  const color = (item, def='#ffcf5d') => isHex(item?.color) ? item.color : def;
  function blend(from,to,k) {
    const a=parseInt(from.slice(1),16), b=parseInt(to.slice(1),16);
    const mix=s=>Math.round(((a>>s)&255)*(1-k)+((b>>s)&255)*k);
    return '#'+(0x1000000+(mix(16)<<16)+(mix(8)<<8)+mix(0)).toString(16).slice(1);
  }
  const tint=(c,k)=>blend(c,'#f0fbff',k), shade=(c,k)=>blend(c,'#03060d',k);
  function sprite(key,w,h,render) {
    let c=cache.get(key);
    if(c) cache.delete(key);
    else {
      c=document.createElement('canvas');
      c.width=w;c.height=h;
      const ctx=c.getContext('2d');
      if(!ctx) return;
      ctx.lineCap=ctx.lineJoin='round';
      render(ctx);
    }
    cache.set(key,c);
    // Keep a bounded working set even when rapidly trying different parts.
    while(cache.size>25) cache.delete(cache.keys().next().value);
    return c;
  }
  const look=(gear,slots)=>slots.map(k=>{
    const v=gear[k];
    return v ? [v.id,v.style,v.color,v.tier].join('/') : '';
  }).join('|');

  // Small drawing vocabulary shared by the taxi, charms and portraits.
  function brush(g) {
    function fill(c,s,w) {
      if(c){g.fillStyle=c;g.fill()}
      if(s){g.strokeStyle=s;g.lineWidth=w||1;g.stroke()}
    }
    function path(d,c,s,w) {
      const p=new Path2D(d);
      if(c){g.fillStyle=c;g.fill(p)}
      if(s){g.strokeStyle=s;g.lineWidth=w||1;g.stroke(p)}
    }
    function oval(x,y,rx,ry,c,s,w) {
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);fill(c,s,w);
    }
    function box(x,y,w,h,r,c,s,sw) {
      r=Math.min(w/2,h/2,r);
      g.beginPath();g.moveTo(x+r,y);
      g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
      g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
      fill(c,s,sw);
    }
    function grad(x,y,a,b,...colors) {
      const m=g.createLinearGradient(x,y,a,b);
      colors.forEach((v,i)=>m.addColorStop(i/(colors.length-1),v));
      return m;
    }
    const ver=(a,b,...c)=>grad(0,a,0,b,...c);
    const hor=(a,b,...c)=>grad(a,0,b,0,...c);
    function aura(x,y,w,h,c) {
      g.save();g.translate(x,y);g.scale(w,h);
      const r=g.createRadialGradient(0,0,0,0,0,1);
      r.addColorStop(0,c);r.addColorStop(1,c.slice(0,7)+'00');
      g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
    }
    function label(t,x,y,size,c,max,weight=900) {
      g.fillStyle=c;g.font=weight+' '+size+'px "Arial Narrow",Arial,sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y,max);
    }
    function pair(f) {
      for(const side of [-1,1]) {g.save();g.scale(side,1);f(side);g.restore()}
    }
    function star(x,y,r,c,inner=.5,n=5) {
      g.beginPath();
      for(let i=0;i<2*n;i++){
        const a=i*Math.PI/n-Math.PI/2,b=i%2?r*inner:r;
        g.lineTo(x+Math.cos(a)*b,y+Math.sin(a)*b);
      }
      g.closePath();fill(c);
    }
    return {g,path,oval,box,grad,ver,hor,aura,label,pair,star};
  }

  function taxilight(b,id,top) {
    const {g,path,box,oval,hor,ver,aura,label}=b;
    const go=id==='dai', m=id==='ana';
    g.save();g.translate(m?66:0,top);
    oval(0,2,48,5,'#02040cab');
    path('M-31 0L-28-10H28L31 0Z',hor(-30,30,'#385167','#eaf6ff','#1f2d42','#07152e','#8da9cd'),'#090b19',2);
    box(-33,-4,66,5,2,'#030912');
    if (go) {
      aura(0,-30,76,36,'#9dcfff66');
      box(-38,-26,76,20,4,ver(-26,-6,'#b8d4ee','#f7ffff','#8ca6b9'),'#18233b',2);
      box(-34,-22,68,12,2,'#0a1828');
      label('5000円超 5割引',0,-15,9,'#ffcf7b',62);
      oval(0,-36,63,20,ver(-56,-17,'#b4cadf','#3a465b','#0a162a','#101d2b'),'#0b101b',3);
      path('M-57-41 Q-20-63 49-45',null,'#efffffab',2);
      g.save();g.transform(1,0,-.16,1,0,0);
      label('Kankyo',-18,-34,23,'#f8ffff',72);
      g.restore();
      oval(36,-35,14,13,'#ff8f24');
      for(let i=-8;i<=8;i+=4)box(32,-36+i,22-Math.abs(i),1,0,'#493026');
    } else {
      const col=m?'#ff8120':'#ffe35c';
      aura(0,-30,55,51,col+'74');
      oval(0,-30,27,27,'#3c455c','#162230',3);
      oval(0,-33,26.5,26.5,ver(-60,-6,'#fffce2',col,m?'#e9560b':'#f3a524'),'#fff8df',1);
      if(m) {
        oval(0,-33,23.4,23.4,null,'#260e22',1.8);
        label('TAXI',0,-48,6,'#24131b',23);
        path('M-9-42L-17-32C-22-19-4-19-6-31C-7-36-12-36-16-33M16-42H9L7-34C22-39 20-20 10-24L7-25',null,'#190d17',4.2);
        path('M-5-33C-4-41 11-36 3-28L-5-19H5',null,'#190d17',4.2);
      } else {
        oval(0,-33,21,21,ver(-54,-13,'#339ee2','#003778','#001d50'),'#fff4b2',1);
        label('未来都',0,-37,13,'#ffeb61',37);
        path('M-16-30H16',null,'#ffdd5f',1);
        label('MILIGHT',0,-24,7,'#fffdf1',30);
      }
      path('M-21-43Q-8-64 16-50Q-9-55-21-35Z','#fffede9b');
    }
    g.restore();
  }
  function wing(b,item,base) {
    const {g,path,box,ver,pair}=b,c=color(item);
    g.save();g.translate(0,base);
    if(item.style==='duck') {
      path('M-168-8Q0 6 168-8L161 4Q0 11-161 4Z',ver(-6,6,tint(c,.5),c,shade(c,.72)),'#11121a',2);
      path('M-162-8Q0 6 162-8',null,tint(c,.77),2);
    } else {
      pair(()=>{
        path('M65 6L78-29H93L84 7Z','#0c1625','#16263a',2);
        path('M71 0L81-23',null,tint(c,.6),2);
      });
      path('M-179-39Q0-29 179-39L176-23Q0-16-176-23Z',ver(-38,-18,tint(c,.3),shade(c,.6),'#040812'),'#090c16',3);
      path('M-174-37Q0-27 174-37',null,tint(c,.75),3);
      pair(()=>{
        if(item.style==='fin') {
          path('M157-26L193-59L182-16L168-8Z',ver(-56,-12,tint(c,.56),c,shade(c,.53)),'#020714',2);
          path('M130-25L151-44L147-22Z',c);
        } else box(170,-49,13,33,4,ver(-49,-16,tint(c,.5),c,shade(c,.7)),'#040616',2);
      });
    }
    g.restore();
  }
  function cup(b,item,wing) {
    const {g,path,oval,box,hor,star,pair,aura}=b,c=color(item);
    const metal=hor(-19,19,shade(c,.44),tint(c,.84),c,shade(c,.3),tint(c,.38));
    g.save();g.translate(-70,wing?-171:-153);const size=wing ? .88 : 1.09;g.scale(size,size);
    aura(0,-20,49,41,c+'65');
    pair(()=>path('M14-39Q39-46 23-25L13-19',null,tint(c,.26),4.5));
    path('M-19-44Q-17-22-4-16V-9L-12-5V-2H12V-5L4-9V-16Q17-22 19-44Z',metal,'#3c261c',1.2);
    oval(0,-44,20,3,tint(c,.73));
    star(0,-33,8,shade(c,.65));star(0,-34,6,tint(c,.92));
    box(-16,-4,32,6,2,'#081628',c,1);
    star(19,-48,10,'#fffdeb',.24,4);
    g.restore();
  }
  function gadget(b,item) {
    const {g,path,box,oval,ver,aura,pair,star}=b,c=color(item,'#63dbff');
    pair(()=>{
      g.translate(142,-40);
      if(item.style==='shield') {
        aura(0,-5,43,35,c+'ab');
        path('M0-29L22-21Q24 0 0 10Q-24 0-22-21Z',ver(-29,10,tint(c,.7),shade(c,.17),shade(c,.65)),'#0a1426',2.5);
        path('M0-24L16-18Q16-3 0 4Q-16-3-16-18Z','#021128',tint(c,.63),1.7);
        star(0,-11,10,c,.55,6);
      } else {
        box(-23,-21,46,32,10,ver(-21,11,'#c8eaff','#172437','#05091b','#6e8199'),'#020812',3);
        aura(0,-5,39,29,c+'8a');
        if(item.style==='pulse') {
          for(let i=0;i<3;i++) {
            const a=i*TAU/3;oval(Math.sin(a)*11,-5-Math.cos(a)*8,6,6,'#05152a',c,2.5);
            oval(Math.sin(a)*11,-5-Math.cos(a)*8,2,2,'#f5ffff');
          }
        } else if(item.style==='meteor') {
          path('M-17 4L-9-16H18L11 4Z','#0d1730',c,2);
          for(let i=-1;i<=1;i++)path('M'+(i*8-3)+' 0l6-12',null,tint(c,.68),3);
        } else {
          oval(0,-5,17,11,'#01081f',c,4);
          oval(0,-5,10,6,c,'#e4ffff',2.5);
        }
      }
    });
  }
  function plate(b,value,compact) {
    const {g,box,oval,ver,label}=b;
    const num=String(value??'').normalize('NFKC').replace(/\D/g,'').slice(0,4);
    const fmt=num.length===4?num.slice(0,2)+'-'+num.slice(2):num.padStart(4,'・');
    g.save();g.translate(0,-74);
    box(-65,-32,130,63,6,ver(-32,31,'#020814','#30435b','#070b12'),'#060811',3);
    box(-60,-28,120,56,4,ver(-28,28,'#08302d','#075241','#002e29'),'#bddad3',2);
    if(compact){
      label(fmt,0,1,44,'#ffffff',111);
      g.restore();
      return;
    }
    oval(-48,-19,2,2,'#d2ddd5');oval(48,-19,2,2,'#d2ddd5');
    label('大 阪   5 0 0',0,-17,12,'#d5f4e7',77,700);
    label(fmt,0,8,35,'#ffffff',107);
    g.restore();
  }
  function body(ctx,d,compact) {
    const b=brush(ctx),{g,path,box,oval,hor,ver,aura,label,pair,star}=b;
    const a=d.gear||{},id=d.id;
    const minivan=id==='ana', wagon=id==='jin'||id==='pon', tall=wagon||minivan;
    const c=color(a.paint,paintDefault),glow=color(a.glow,'#7ab9ff'),wheel=color(a.wheels,'#52647b');
    const roofY=tall?-241:-224, top=roofY+14, width=tall?133:119, bottom=tall?-132:-149;
    const chrome=hor(-175,175,'#36455f','#f6ffff','#718ba6','#354965','#a5b7ce','#f4faff','#5f566c');
    // Shadow, underglow and the tire blocks protruding from the rear valance.
    oval(0,-1,202,13,'#0306118f');oval(0,-4,178,8,'#00040bf0');
    if(a.glow){
      aura(0,-3,242,43,glow+'ca');
      pair(()=>aura(147,-3,98,19,glow+'ce'));
    }
    box(-161,-78,322,59,8,'#050911');
    pair(()=>{
      const tire=a.wheels?.style||'street',x=tire==='track'?113:123;
      box(x,-83,179-x,83,10,hor(x,178,'#00020a','#181f2d','#080c16','#000107','#273241'),'#030614',2);
      for(let i=x+6;i<176;i+=tire==='track'?21:11)box(i,-60,3,57,1,'#01030c');
      if(tire==='rally')for(let i=0;i<4;i++)path('M127 '+(-4-i*10)+'l19-6 22 6',null,'#394350',2);
      if(a.wheels){
        const spoke=tire==='track'?7:tire==='rally'?3:5;
        box(171,-62,spoke,57,2,wheel);
        box(x+4,-58,3,51,1,shade(wheel,.25));
      }
      // City reflections on the mirrored exterior housings.
      g.save();g.translate(0,tall?-172:-152);
      path('M140 10L167 2Q174-17 197-11Q205-8 200 6Q196 12 181 12L166 10L150 20Z',
        ver(-12,13,tint(c,.59),c,'#000713',shade(c,.45)),'#050912',2.5);
      path('M174-5Q182-12 197-8',null,'#c3dded',2);
      path('M177 3L198 1',null,'#ffe493',2);
      g.restore();
    });
    // Roofline and pillars. Lower roof and a stepped trunk distinguish the sedan.
    const shell='M-182-59Q-190-82-180-134L-162-151L-'+(width+11)+' '+(top+10)+
      'Q-'+(width+6)+' '+roofY+' -'+(width-17)+' '+(roofY-2)+
      'Q0 '+(roofY-12)+' '+(width-17)+' '+(roofY-2)+
      'Q'+(width+6)+' '+roofY+' '+(width+11)+' '+(top+10)+
      'L162-151L180-134Q190-82 182-59Z';
    path(shell,ver(roofY,-75,tint(c,.47),c,shade(c,.52),shade(c,.17)),'#04091a',4);
    path('M-'+width+' '+(roofY+2)+'Q0 '+(roofY-14)+' '+width+' '+(roofY+2),null,'#d0e7fe',2.6);
    pair(s=>{
      const edge=s<0?'#73d0fd':'#ffa596';
      path('M'+(width-5)+' '+(roofY+3)+'Q'+(width+6)+' '+(roofY+9)+' '+(width+8)+' '+(top+13)+'L159-147L173-132',null,edge,3);
      path('M'+(width-3)+' '+(roofY+7)+'L153-147L146-157Z',tint(c,.32));
    });
    const glass='M-'+(width-13)+' '+top+'Q0 '+(top-9)+' '+(width-13)+' '+top+
      'Q'+width+' '+(top+1)+' '+(width+4)+' '+(top+15)+'L148 '+(bottom-8)+
      'Q151 '+bottom+' 138 '+bottom+'H-138Q-151 '+bottom+'-148 '+(bottom-8)+
      'L-'+(width+4)+' '+(top+15)+'Q-'+width+' '+(top+1)+' -'+(width-13)+' '+top+'Z';
    path(glass,ver(top,bottom,'#02081c','#2b526b','#13273d','#031327'),'#071123',7);
    g.save();g.clip(new Path2D(glass));
    pair(s=>{
      box(53,bottom-27,44,32,10,'#020817');
      box(64,bottom-25,34,3,1,'#1f324c');
      path('M0 '+(top+7)+'L99 '+(top+7)+'L126 '+(top+17)+'L147 '+(bottom-17)+'L123 '+(bottom-26)+'L87 '+(top+12)+'H0Z','#040918a0');
      const strip=s<0?'#54deff':'#f5908e';
      for(let i=0;i<6;i++)box(65+14*i,top+13+(i%3)*5,4+i%2*5,13-i,1,strip+'4d');
      path('M100 '+top+'L153 '+bottom+'L127 '+bottom+'L72 '+top+'Z',strip+'29');
    });
    path('M-95-250L-3-250L-105-115L-176-115Z M9-250H24L-74-115H-88Z','#ccecff20');
    path('M48-250H160L49-115H-58Z','#d6eaff0c');
    for(let i=top+22;i<bottom-4;i+=9)box(-150,i,300,1,0,'#ffe6bf24');
    g.restore();
    path(glass,null,'#76a4c17a',1.7);
    box(-34,top+1,68,6,3,'#6d1223');box(-28,top+2,56,2,1,'#fc5362');
    if(tall) {
      path('M5-137L69-150L117-152',null,'#040b15',5);
      oval(5,-137,6,4,'#192032');
      path('M-138 '+(top+4)+'Q0 '+(top-8)+' 138 '+(top+4)+'L128 '+(top+7)+'Q0 '+(top-3)+' -128 '+(top+7)+'Z',c);
    }
    taxilight(b,id,roofY-3);
    // Tailgate, trunk lid and inset fascia with continuous reflected highlights.
    const trunk=tall
      ?'M-174-135Q0-129 174-135L186-115L182-45Q174-31 0-32Q-174-31-182-45L-186-115Z'
      :'M-151-151Q0-141 151-151L180-135L185-124L181-53Q170-33 0-34Q-170-33-181-53L-185-124L-180-135Z';
    path(trunk,ver(-150,-37,tint(c,.36),c,shade(c,.48),c,shade(c,.27)),'#090e1d',3);
    g.save();g.clip(new Path2D(trunk));
    path('M-183-130Q0-142 183-130L182-116Q0-124-180-116Z',ver(-136,-116,tint(c,.5),shade(c,.42)));
    path('M-180-128Q-52-139 181-129',null,'#e5fcffb5',2.6);
    pair(s=>{
      const edge=s<0?'#71dcff':'#ffa59c';
      path('M130-155L174-136L184-104L181-41L164-37L168-106Z',edge+'48');
      path('M144-148L157-132L164-101L154-33L145-37L153-84Z',edge+'22');
      path('M182-82L89-59L78-43L125-44L183-65Z','#0c192a4c');
      path('M177-129L184-117L180-53',null,edge,2.4);
      path('M130-119L137-103L124-54L110-48',null,shade(c,.74),2);
    });
    g.restore();
    path('M-186-64Q-98-52-67-55L-61-43H61L67-55Q98-52 186-64L188-43Q188-22 156-19Q0-7-156-19Q-188-22-188-43Z',
      ver(-64,-15,tint(c,.2),c,shade(c,.55),'#020918'),'#030915',2.5);
    path('M-180-59Q-118-47-74-51M74-51Q118-47 180-59',null,tint(c,.57),2);
    path('M-179-37L-94-38L-77-31H77L94-38L179-37L165-19Q0-7-165-19Z','#07101e','#172232',1.5);
    path('M-170-30Q0-12 170-30',null,a.glow?glow:chrome,3);
    pair(()=>{
      box(131,-50,39,6,3,'#ab1430','#360624',1);
      box(135,-49,31,2,1,'#ff7164');
      for(let i=0;i<3;i++)path('M'+(24+i*18)+'-30l2 12',null,'#43506a',2.4);
      oval(113,-26,14,7,ver(-33,-20,'#8198ab','#0e1525','#d4e3fa'),'#020616',1);
      oval(113,-26,10,5,'#02040b');
    });
    // Three light signatures. The central badge and actual plate remain clear.
    path('M-169-112L-86-119H86L169-112L157-98H-157Z',ver(-119,-98,'#6a798d','#0b1422','#02040b'));
    path('M-161-114Q0-127 161-114',null,chrome,3);
    pair(()=>{
      const red=ver(-125,-89,'#ff9f9c','#ea153b','#720527','#fa232c');
      if (wagon) {
        path('M144-207L160-200L175-136L175-88L145-85L137-139Z',ver(-207,-85,'#f9555c','#850d25','#fd2325','#4a0d26'),'#030913',4);
        path('M148-200L161-138L162-100L152-98L147-140Z','#ff5258');
        path('M148-197L161-138V-103',null,'#ffb0a2',4);
        for(let i=0;i<3;i++)box(144,-119+i*9,28,5,1,i===0?'#ffede0':'#ff6451');
        box(87,-111,42,8,1,'#aeb8c7');
        box(88,-110,38,4,1,'#f5faff');
      } else if(minivan) {
        path('M149-194Q170-173 177-140L179-98Q179-83 166-72H146L133-105H84L79-120H150Z','#240c29','#020412',4);
        path('M156-173Q184-87 156-81Q146-81 144-110H95',null,'#eb142a',12);
        path('M158-168Q181-85 156-86Q150-87 147-115H91',null,'#ffaba6',3.6);
        box(155,-130,12,31,5,'#fffded');box(104,-105,32,6,2,'#e7eef3');
      } else {
        path('M71-120L170-126Q180-124 179-111L172-86L98-88L76-99Z',red,'#020717',3.5);
        path('M78-116L169-121L164-112L86-109Z','#ffdfc9');
        path('M95-104L166-108L163-95L110-96Z','#73112e');
        box(101,-103,36,6,2,'#fff8eb');box(146,-103,17,5,2,'#ffd05f');
        path('M96-93L164-91L172-115',null,'#ff6555',3);
        path('M85-120L166-125',null,'#ffc1aa',2);
      }
      aura(145,-107,68,33,'#ff153c75');
      aura(150,-103,88,4,'#ffb8a957');
    });
    oval(0,-113,15,8,'#061928',chrome,2.8);
    path('M-9-116L-6-110H6L9-116L3-113L0-118L-3-113Z','#e1eef6');
    if(id==='ana'){
      label('625',101,-78,25,'#ff802d',53);
      label('SIENTA',-102,-78,10,'#f8feff',52);
    } else if(id==='dai'){
      box(-129,-82,51,18,3,'#effcff');
      label('TAXI GO',-103,-72,12,'#05315a',45);
      oval(-85,-73,5,5,hor(-90,-80,'#478bfd','#0bd0a6'));
      label('CROWN',105,-73,11,'#dbe9f7',47);
    } else {
      label(wagon?'JPN TAXI':'CROWN',-101,-73,10,'#d6edf9',48);
      label('未来都',104,-73,12,'#fff7ca',42);
    }
    // Distinct reflections make the high-tier finishes readable at speed.
    if(a.paint?.tier>=3) {
      const kind=a.paint.style;
      pair(()=>{
        if(kind==='fire')path('M74-47L117-55L110-49L165-58L140-54L146-52L112-44Z','#ffc759');
        if(kind==='ice'||kind==='neon') {
          path('M167-67L133-58H80',null,kind==='ice'?'#edffff':'#46fff5',3);
          if(kind==='neon')aura(123,-58,52,20,'#00ffe39c');
        }
        if(kind==='gold'){
          path('M76-44L97-54L177-63L141-57Z','#fffdc9');
          star(153,-133,14,'#ffffde',.22,4);
          star(77,-43,8,'#fffde7',.26,4);
        }
      });
    }
    plate(b,d.plate,compact);
    if(a.trophy)cup(b,a.trophy,a.wing&&a.wing.style!=='duck');
    if(a.wing)wing(b,a.wing,tall?-134:-139);
    if(a.gadget)gadget(b,a.gadget);
  }

  // Same neutral profile as the original driver-seat illustration. Keep
  // the rim light and gear even if a portrait has not been provided yet.
  const profileLine=typeof DRIVER_SHADOW==='string' && DRIVER_SHADOW.match(/ d="([^"]+)"/);
  const silhouette=new Path2D(profileLine?.[1]||
    'M8 12c0-6 3-10 8-10s8 4 8 10c0 5-3 9-5 10v3c7 1 12 5 13 13H0c1-8 6-12 13-13v-3c-3-1-5-5-5-10Z');
  function profile(b,id) {
    const {g,hor,ver}=b,accent=colorOf(id);
    g.save();
    g.translate(0,-91);g.scale(7.5,6.4);g.translate(-16,0);
    g.shadowBlur=17;g.shadowColor=tint(accent,.15);
    g.fillStyle=ver(2,26,'#526478','#161e2e','#061124');
    g.fill(silhouette);
    g.shadowBlur=0;
    g.strokeStyle=hor(7,25,tint(accent,.55),shade(accent,.57),tint(accent,.55));
    g.lineWidth=.44;g.stroke(silhouette);
    g.restore();
  }

  // Reactions sit outside the portrait crop. Do not replace the eyes or mouth.
  const reactions={happy:'#ffe659',angry:'#ff5b4b',sad:'#66bfff',surprise:'#ffa055'};
  function reaction(b,mood) {
    const c=reactions[mood];
    if(!c)return;
    const {g,path,oval,star}=b;
    g.save();g.translate(85,-72);
    oval(0,0,19,19,'#080e20',c,3);
    if(mood==='happy')star(0,0,14,c,.43,4);
    if(mood==='surprise')path('M-4-12H4L2 3H-2Z M-3 6H3V12H-3Z',c);
    if(mood==='sad')path('M0-13Q10 0 9 4A9 9 0 0 1-9 4Q-10 0 0-13Z',c);
    if(mood==='angry')for(let i=0;i<4;i++){
      path('M-3-12Q-3-3-12-3',null,c,4);g.rotate(Math.PI/2);
    }
    g.restore();
  }
  function wear(b,a) {
    const {g,path,oval,box,hor,ver,pair,star}=b;
    if(a.hat) {
      const c=color(a.hat),mat=ver(-106,-48,tint(c,.47),c,shade(c,.4));
      if(a.hat.style==='headset'){
        path('M-80-10C-97-127 97-127 80-10',null,'#05081c',15);
        path('M-80-10C-97-127 97-127 80-10',null,c,8);
        pair(()=>{
          box(64,-30,29,54,13,mat,'#061024',4);
          box(71,-17,13,24,6,'#141e32',tint(c,.54),3);
        });
        path('M79 17Q78 46 36 45',null,'#090d22',7);box(24,38,23,13,6,c,'#090d22',2);
      } else if(a.hat.style==='crown') {
        path('M-61-57L-76-98L-38-78L0-120L37-78L75-98L61-57Z',
          hor(-75,75,c,tint(c,.66),c,shade(c,.42),tint(c,.48)),'#522934',4);
        path('M-60-57Q-5-75 60-57L58-46Q0-57-58-46Z',c,'#703f31',3);
        path('M-11-80L0-95L11-80L0-68Z','#cb2074','#fff1d4',3);
        for(const x of [-75,0,75])oval(x,x?-97:-118,6,6,tint(c,.63),'#56301b',2);
      } else if(a.hat.style==='beanie'){
        oval(-21,-108,19,17,tint(c,.26),'#13172a',3);
        path('M-77-39Q-78-107-16-106Q60-110 77-41Z',mat,'#0b1121',4);
        for(let i=-3;i<4;i++)path('M'+i*17+'-60l'+(-i*11-9)+'-36',null,shade(c,.24),3);
        path('M-77-54Q-1-67 75-56L80-34Q6-46-79-30Z',tint(c,.11),'#0b1121',4);
        box(-24,-59,48,18,3,'#161a30');b.label('TAXI',0,-49,14,'#fff',42);
      } else {
        path('M-76-40Q-70-107 1-101Q65-98 76-39Q-3-54-76-40Z',mat,'#080c20',4);
        path('M-31-52Q-24-94 0-100Q23-95 32-52',null,tint(c,.42),2);
        path('M-77-46C-16-64 76-55 93-30Q99-15 57-31Q20-49-77-38Z',shade(c,.22),'#100e23',4);
        path('M-60-42Q25-51 87-25',null,tint(c,.56),2.5);
        star(0,-74,15,'#fff8d5');
      }
    }
    if(a.earrings){
      g.save();g.translate(0,-6);g.scale(.79,.92);
      const c=color(a.earrings);
      pair(()=>{
        oval(63,20,6,6,tint(c,.49),'#402831',2);
        if(a.earrings.style==='star') {
          path('M63 24L67 39',null,c,4);
          star(68,44,18,'#481b22');star(68,44,15,c);star(68,44,6,'#fff');
        } else {
          oval(67,33,11,16,null,'#27152b',10);
          oval(67,33,11,16,null,c,6);
          oval(73,45,3,3,'#fff');
        }
      });
      g.restore();
    }
    if(a.mask) {
      const c=color(a.mask);
      pair(()=>path('M43 20L62 3M39 51L64 12',null,c,4));
      path('M-49 17L0 3L49 17L39 53L0 72L-39 53Z',hor(-47,47,shade(c,.52),c,tint(c,.18),shade(c,.58)),'#20192b',3);
      if(a.mask.style==='oni'){
        path('M-36 23Q0 47 36 23L23 49L0 58L-25 49Z','#230822');
        pair(()=>path('M10 36L21 53L28 29L37 16L26 25L20 36Z','#fff3ce'));
        path('M-7 22L0 17L7 22',null,'#370a12',3);
      } else {
        for(const y of [24,35,46])path('M-31 '+y+'l31 8 31-8',null,shade(c,.32),3);
      }
    }
    if(a.glasses) {
      g.save();g.scale(.87,1);
      const c=color(a.glasses);
      const lens=ver(-32,6,shade(c,.45),'#11132d',shade(c,.34));
      path('M-66-21Q-3-13 66-21',null,'#030a1d',9);
      path('M-66-21Q-3-13 66-21',null,c,4);
      if(a.glasses.style==='visor'){
        path('M-65-31Q0-26 65-31L56-5L13 3L0-6L-13 3L-56-5Z',
          hor(-62,62,shade(c,.4),tint(c,.82),c,shade(c,.36),tint(c,.52)),'#090d21',5);
        path('M-56-23L52-23',null,'#f5ffff',2);
        path('M-32-24L-44-7L-35-9L-25-24Z M-16-24L-27-10L-22-11L-12-24Z','#ffffff8e');
      } else pair(()=>{
        if(a.glasses.style==='round'){
          oval(28,-13,22,21,lens,'#090b1e',9);
          oval(28,-13,22,21,null,c,5);
        } else {
          path('M4-26L58-30L53-7Q45 11 19 3Q9 0 4-26Z',lens,'#030818',9);
          path('M4-26L58-30L53-7Q45 11 19 3Q9 0 4-26Z',null,c,4.3);
        }
        path('M17-18L28-23L41-22L23-14Z','#dfffffe0');
      });
      g.restore();
    }
  }

  // The colour routine and original drawings are the ones used by the
  // site header. Coordinates locate the eyes on the 440 px source art.
  const originals=new Map([
    ['dai',[220,175,.420]],['shun',[227,168,.415]],
    ['jin',[218,153,.405]],['ana',[227,168,.402]],
    ['pon',[221,164,.420]]
  ]);
  function loadImage(url){
    return new Promise(resolve=>{
      const img=new Image();
      const done=ok=>{clearTimeout(timer);img.onload=img.onerror=null;resolve(ok?img:null)};
      const timer=setTimeout(()=>done(false),6500);
      img.onload=()=>done(img.naturalWidth>0&&img.naturalHeight>0);
      img.onerror=()=>done(false);
      img.src=url;
    });
  }
  async function source(id) {
    const raw=typeof sayFaceSrc==='function'?sayFaceSrc(id,false):'img/'+id+'.png';
    if(!raw)return;
    const url=new URL(raw,document.baseURI);
    // No profile-supplied URLs. A driver can only load their own local artwork.
    if(!/^https?:$/.test(url.protocol)||url.origin!==location.origin||url.username||url.password||
       !url.pathname.endsWith('/img/'+id+'.png'))return;
    // The new illustration already contains its own colour and highlights.
    if(id!=='pon' && typeof window.tnPortrait==='function'){
      let timer;
      try{
        const painted=await Promise.race([window.tnPortrait(id),new Promise(r=>{timer=setTimeout(r,5500)})]);
        if(typeof painted==='string'&&painted.startsWith('data:image/png;base64,')){
          const img=await loadImage(painted);
          if(img)return {img,quality:'colour'};
        }
      }catch(_){}finally{clearTimeout(timer);}
    }
    const img=await loadImage(url.href);
    if(img)return {img,quality:id==='pon'?'colour':'ink'};
    url.pathname=url.pathname.slice(0,-4)+'_s.png';
    const mini=await loadImage(url.href);
    if(mini)return {img:mini,quality:'small'};
  }
  const retry=[1800,8500,45000];
  function prepare(id) {
    if(!originals.has(id))return;
    let entry=portraits.get(id);
    if(!entry){entry={attempt:0};portraits.set(id,entry);}
    if(entry.ready||entry.pending)return entry.pending;
    clearTimeout(entry.timer);
    entry.pending=source(id).catch(()=>null).then(next=>{
      entry.pending=null;
      entry.ready=next?.quality==='colour'||(next?.quality==='ink'&&!window.tnPortrait);
      if(!entry.ready && entry.attempt<retry.length){
        entry.timer=setTimeout(()=>prepare(id),retry[entry.attempt++]);
      }
      // Keep a successful original texture during a failed upgrade.
      if(next && next.quality!==entry.quality && !(next.quality==='small'&&entry.img)){
        entry.img=next.img;entry.quality=next.quality;
        document.dispatchEvent(new CustomEvent('tn-art-ready',{detail:id}));
      }
    });
    return entry.pending;
  }
  function preload(){return Promise.all([...originals.keys()].map(prepare));}

  // The personal layer is independent from the async public image loader.
  // Keep no reference to the source. Invalid replacements leave the old one intact.
  function hasLocalPortrait(id){return personal.has(id);}
  function setLocalPortrait(id,canvas){
    if(id!=='kai' && id!=='pon')return false;
    let img;
    if(canvas!==null){
      if(!(canvas instanceof HTMLCanvasElement)||canvas.width!==440||canvas.height!==480)return false;
      try{
        img=document.createElement('canvas');img.width=440;img.height=480;
        const g=img.getContext('2d');
        g.drawImage(canvas,0,0);
        g.getImageData(0,0,1,1); // Reject a tainted bitmap before it can reach another canvas.
      }catch(_){return false;}
    }else if(!hasLocalPortrait(id))return true;
    const previous=personal.get(id)?.img;
    if(previous)previous.width=0;
    for(const [key,value] of cache){
      if(key.startsWith('badge:'+id+'|local|')||key.startsWith('face:'+id+'|local|')){
        value.width=0;cache.delete(key);
      }
    }
    if(img)personal.set(id,{quality:'local',img});
    else personal.delete(id);
    document.dispatchEvent(new CustomEvent('tn-art-ready',{detail:id}));
    return true;
  }
  window.addEventListener('online',()=>{
    for(const [id,entry] of portraits)if(!entry.ready){entry.attempt=0;prepare(id);}
  });
  function badge(g,d,mood,src) {
    const b=brush(g),{oval,ver,path}=b;
    const col=reactions[mood]||colorOf(d.id);
    oval(0,5,105,105,'#020713b0');
    path('M-22 87L0 119L22 87Z',col,'#030a17',7);
    oval(0,0,98,98,ver(-100,95,tint(col,.67),col,shade(col,.47)),'#020918',7);
    const accent=colorOf(d.id);
    oval(0,0,88,88,ver(-87,100,shade(accent,.66),accent,tint(accent,.55)),'#121b39',6);
    g.save();
    g.beginPath();g.arc(0,0,86,0,TAU);g.clip();
    if(src?.img) {
      const [x,y,scale]=src.quality==='local'?[220,170,.454]:originals.get(d.id);
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
      const height=440*(src.img.naturalHeight||src.img.height)/(src.img.naturalWidth||src.img.width);
      g.drawImage(src.img,-x*scale,-y*scale-13,440*scale,height*scale);
    } else profile(b,d.id);
    g.restore();
    wear(b,d.gear||{});
    reaction(b,mood);
  }
  function car(g,d,x,y,w,o={}) {
    if(!g||!d||!(w>0))return;
    // The racing view uses a lower-cost plate and texture than the garage.
    const compact=w<=98, resolution=compact ? .5 : 1.25;
    const gear=d.gear||{},key=(compact?'race:':'car:')+d.id+'|'+d.plate+'|'+look(gear,carSlots);
    const img=sprite(key,480*resolution,336*resolution,ctx=>{
      ctx.scale(resolution,resolution);ctx.translate(240,310);body(ctx,d,compact);
    });
    if(!img)return;
    g.save();
    g.translate(x,y);g.scale(w/400,w/400);
    if(o.steer)g.transform(1,0,-Math.min(1,Math.max(-1,o.steer))*.052,1,0,0);
    g.drawImage(img,-240,-310,480,336);
    if(o.brake||o.boost) {
      const {aura,path,pair,ver}=brush(g);
      const jet=color(gear.gadget,'#59d6ff'),len=54+14*Math.sin((o.time||0)*.033);
      g.globalCompositeOperation='lighter';
      pair(()=>{
        if(o.brake) {
          aura(138,-104,116,37,'#ff1927a1');
          aura(138,-104,136,5,'#ff7d459b');
          aura(142,-3,84,14,'#ee0c3283');
        }
        if(o.boost) {
          const k=gear.gadget?.style==='boost'?142:113;
          g.translate(k,gear.gadget?.style==='boost'?-45:-26);
          aura(0,12,50,55,jet+'ca');
          path('M-13-3L4 '+len+'L16 4L0-6Z',ver(-6,len,'#ffffff',jet,jet+'00'));
        }
      });
    }
    g.restore();
  }
  function face(g,d,x,y,r,mood='neutral') {
    if(!g||!d||!(r>0))return;
    if(!personal.has(d.id)&&!portraits.has(d.id))prepare(d.id);
    const src=d.name==='自分'?null:(personal.get(d.id)||portraits.get(d.id)),v=src?.quality||'shadow';
    const compact=r<27,side=compact?104:260;
    const key=(compact?'badge:':'face:')+d.id+'|'+v+'|'+mood+'|'+look(d.gear||{},faceSlots);
    const img=sprite(key,side,side,ctx=>{
      ctx.scale(side/260,side/260);ctx.translate(130,130);badge(ctx,d,mood,src);
    });
    if(img)g.drawImage(img,x-r*1.3,y-r*1.3,r*2.6,r*2.6);
  }
  window.TNArt={car,face,preload,hasLocalPortrait,setLocalPortrait};
})();
