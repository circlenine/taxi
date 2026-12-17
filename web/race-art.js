// TAXINOTE · rear-view taxi liveries & portrait medallions.
// Rasterise each loadout once. All movement, lighting pulses and boost trails
// are composited in the race frame, independently of the cached illustration.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const paintDefault = '#090a0c';
  const ids = ['dai', 'shun', 'kai', 'ana', 'jin', 'pon'];
  const accents = ['#ffab41','#77d4ff','#ff8db7','#ff8331','#ba9aff','#68ead4'];
  const colorOf = id => accents[ids.indexOf(id)] || '#81eaff';
  const cache = new Map(), portraits = new Map(), personal = new Map();
  const carSlots = ['body','paint','wing','wheels','glow','gadget','trophy','lamp'];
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
    return {g,path,oval,box,grad,ver,hor,aura,label,pair,star,tint,shade,blend};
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
      oval(0,-36,63,20,ver(-56,-17,'#b4cadf','#3a465b','#0a162a','#101d2b'),'#0b101b',3);
      path('M-57-41 Q-20-63 49-45',null,'#efffffab',2);
      g.save();g.transform(1,0,-.16,1,0,0);
      label('Kankyo',-22,-34,21,'#f8ffff',68);
      g.restore();
      oval(36,-35,14,13,'#ff8f24');
      for(let i=-8;i<=8;i+=4)box(32,-36+i,22-Math.abs(i),1,0,'#493026');
      box(-34,-16,68,13,2,'#0a1828');
      label('5000円超 5割引',0,-9,9,'#ffcf7b',62);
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
  // All elevations are in the same coordinate system. Ground = 0; the
  // top includes the company lamp, not just the roof. Keep the three
  // stock cars local, so a failed optional catalogue cannot hide a taxi.
  const taxis={
    crown:{name:'クラウン',top:330,plate:-103,wing:-157,brake:[124,-106]},
    jpn:{name:'ジャパンタクシー',top:410,plate:-146,wing:-346,brake:[149,-202]},
    sienta:{name:'シエンタ',top:393,plate:-138,wing:-326,brake:[147,-189]}
  };
  const stock=d=>d.id==='ana'?'sienta':d.id==='pon'||d.id==='jin'?'jpn':'crown';
  function artist(item){
    if(!item)return;
    if(item.series==='sport')return window.TNSportCars;
    if(item.series==='service')return window.TNServiceCars;
    if(item.series==='special')return window.TNSpecialCars;
  }
  function mountPoint(d){
    const part=d.gear?.body;
    if(!artist(part))return [!part&&stock(d)==='sienta'?66:0,taxis[stock(d)].top-60];
    // On heavy equipment place the sign on a structural ledge. On aircraft
    // use the central fin. Roof lamps keep one scale across different bodies.
    const offset={excavator:[44,396],concrete:[0,387],crane:[0,397],tanker:[0,388],
      heli:[0,321],tram:[0,393],shuttle:[0,297]};
    return offset[part.style]||[0,artist(part).height(part.style)-3];
  }
  const hasRoofLamp=d=>d.gear?.lamp && window.TNRoofSigns?.draw;
  function heightRatio(d){
    const part=d.gear?.body;
    const h=artist(part)?.height(part.style)||taxis[stock(d)].top;
    return (hasRoofLamp(d)?Math.max(h,mountPoint(d)[1]+60):h)/400;
  }
  function roof(g,style,x,y,scale=1){
    if(!window.TNRoofSigns?.draw)return;
    const sign=sprite('lamp:'+style,360,200,ctx=>window.TNRoofSigns.draw(ctx,style,180,160,2));
    if(sign)g.drawImage(sign,x-90*scale,y-80*scale,180*scale,100*scale);
  }
  function supports(item){
    const art=artist(item);
    return !!(art && typeof art.draw==='function' && art.height?.(item.style)>0);
  }
  function modelName(d){
    return d.gear?.body?.name||taxis[stock(d)].name;
  }

  function stockTaxi(b,driver,model,c){
    const {g,box,oval,hor,ver,path,label,pair,aura}=b;
    const ink='#030408', glint='#ebeef0', dark=k=>shade(c,k), lit=k=>blend(c,'#e0e5ee',k);
    const alloy=(x,y)=>hor(x,y,'#353b42','#fbffff','#737a80','#c7ced7','#74838d','#fcffff','#363c44');
    const line=(d,t,w)=>path(d,null,t,w);
    const clip=(d,fn)=>{g.save();g.clip(new Path2D(d));fn();g.restore()};
    function mark(y,scale=1){
      g.save();g.translate(0,y);g.scale(scale,scale);
      const silver=ver(-10,10,'#fafcfe','#adb0b4','#657079','#fff');
      oval(0,1,16,10,ink,silver,1.7);
      oval(0,1,14,8.7,model==='crown'?'#070a0f':'#003566',silver,1.3);
      oval(0,1,4.5,8,null,silver,1.65);
      oval(0,-2.5,11.9,4,null,silver,1.7);
      g.restore();
    }
    function cabin(glass,top,bottom,span){
      path(glass,ver(top,bottom,'#111517','#313c42','#465057','#1c2227','#080a0c'),'#050607',5);
      clip(glass,()=>{
        const beam=hor(-span,span,'#030405da','#15191c21','#b4d6d827','#17222921','#0a0c0dda');
        box(-span,top,span*2,bottom-top,0,beam);
        // Headrests and the interior mirror can be seen through the tinted glass.
        const base=bottom-4;
        box(-2,top+10,4,13,1,'#07090de6');box(-16,top+19,32,7,3,'#06070aec');
        box(-span,bottom-9,2*span,16,5,'#090c12');
        for(const i of [-1,0,1]){
          const x=i*span*.51;
          const w=i?22:17,h=i?29:20;
          if(!i && model==='crown')continue;
          box(x-w,base-h,2*w,h+8,8,'#08090ce0');
          box(x-w+5,base-h+1,2*w-11,2,1,'#979ca52e');
        }
        pair(s=>{
          const a=s<0?'#b9ebff':'#ffddb5';
          box(span-33,top-10,34,bottom-top+11,0,'#00020a67');
          for(let i=0;i<8;i++)box(span-82+i*9,top+7+(i%3)*6,4+i%2*3,(bottom-top)*.39-i,1,a+'1c');
          line('M'+(span-73)+' '+top+'l74 39',a+'49',1.3);
        });
        for(let i=top+19;i<bottom-1;i+=8)box(-span,i,span*2,.8,0,'#dfc6ab29');
        g.save();g.translate(-27,top);g.transform(1,0,-.73,1,0,0);
        box(-67,-20,54,180,0,'#f3f9ff15');box(-6,-20,10,180,0,'#d5eff524');
        box(89,-30,96,180,0,'#d7e3fd0c');g.restore();
      });
      line(glass,'#e4f6ff56',1.6);
    }
    function chromeBar(y,w){
      box(-w,y-5,w*2,14,5,'#020303');
      box(-w,y-5,w*2,10,4,ver(y-5,y+5,'#fafafa','#aab7bd','#454749','#121515','#c9d7db'));
      box(-w+4,y-4,w*2-8,2,1,alloy(-w,w));
    }
    function lamp(x,y,w,h,clear=false){
      const col=clear?['#9b9c9b','#e9e9dd','#656773','#dde4e3']:['#ff7852','#c00215','#5a0410','#ec0c1b'];
      box(x,y,w,h,2,ver(y,y+h,...col),'#101117',1.5);
      for(let i=2;i<w-1;i+=3)box(x+i,y+1,.9,h-1,0,'#fffffa57');
      for(let i=3;i<h;i+=5)box(x,y+i,w,1,0,'#29060949');
      if(!clear){
        box(x+3,y+4,w-6,2,1,'#ffb497');
        box(x+2,y+h*.55,w-4,4,1,'#ff2c22');
        aura(x+w/2,y+h*.55,w*.82,17,'#ff180f64');
      }
    }
    function edge(s,d){
      line(d,s<0?'#9acbed88':'#ffcfb78f',3);
      line(d,'#feffff94',.85);
    }
    // Tyres are visibly narrower than the body and recessed behind the bumper.
    const tall=model!=='crown', foot=tall?154:148;
    box(-157,-79,314,54,15,'#040506');
    box(-108,-51,216,20,8,'#08090c');
    pair(()=>{
      box(foot-21,-87,43,87,8,hor(foot-22,foot+21,'#000','#191b1e','#0e0e0e','#17191b','#040406','#28292c'),ink,2);
      for(let i=0;i<5;i++)box(foot-15+i*7,-43,2,41,1,'#020204');
      for(let i=0;i<6;i++)line('M'+(foot-18)+' '+(-38+i*6)+'l5 4m22 0l5-3','#44454b',.9);
      // Side mirrors appear beyond the pillars, behind the rear fender.
      const high=model==='sienta'?-215:model==='jpn'?-212:-174;
      g.save();g.translate(0,high);
      path('M145 9L166-1L171-10Q185-17 197-10Q202-7 199 3Q195 9 174 6L157 14Z',ver(-12,9,lit(.57),c,ink,lit(.21)),ink,2);
      path('M173-7Q183-11 197-8L195 0L177 2Z',ver(-9,2,'#485465','#161a1c'));
      line('M174-11L194-12','#edfcff9f',2);g.restore();
    });

    if(model==='crown'){
      // Fleet Crown sedan: narrow cabin, deep horizontal boot lid and
      // a straight chrome-and-glass rear panel rather than a fastback.
      const shell='M-180-62L-178-131Q-176-145-160-155L-118-189L-94-246Q-87-263-73-264Q0-269 73-264Q87-263 94-246L118-189L160-155Q176-145 178-131L180-62Z';
      path(shell,ver(-268,-70,lit(.63),c,dark(.18),lit(.28),c,dark(.48),lit(.13)),ink,3);
      line('M-91-252Q-87-261-72-262Q0-268 72-262Q87-261 91-252',glint,1.8);
      const glass='M-112-188L-87-243Q-84-252-74-253Q0-256 74-253Q84-252 87-243L112-188Q0-183-112-188Z';
      cabin(glass,-255,-185,117);
      line(glass,'#9ea7ab',2);
      box(-22,-193,44,5,2,'#291015');box(-17,-192,34,2,1,'#ca1829');
      // The boot is seen from above. Reflections follow its horizontal plane.
      path('M-115-185Q0-182 115-185L159-153Q0-157-159-153Z',ver(-184,-153,lit(.10),lit(.27),lit(.13),lit(.42)));
      pair(s=>{
        path('M84-182L110-183L149-157L124-157Z',s<0?'#cee4ff67':'#fff3e65a');
        line('M114-186L156-154L145-71','#0c0d10',2.8);
        edge(s,'M174-132Q172-145 159-154L117-188L92-246');
      });
      path('M-155-155Q0-160 155-155L144-74H-144Z',ver(-156,-73,lit(.37),c,dark(.3),lit(.11),dark(.38)),'#070709',1.7);
      line('M-152-154Q0-159 152-154','#ffffffae',1.7);
      mark(-143,.84);
      pair(()=>{
        path('M54-128L148-128L156-141Q177-144 178-119L180-77L55-78Z','#4c0610',ink,3);
        lamp(56,-126,94,34);lamp(56,-92,95,13,true);
        lamp(151,-133,26,41);lamp(151,-92,27,13,true);
        path('M147-130L153-130L147-76H143Z',ink);
        line('M55-78H178','#c3cdd2',2.5);
      });
      label('C R O W N',103,-136,10,'#eef5fb',79,650);
      label('Super Deluxe',-106,-136,9,'#e1e6ed',76,550);
      box(-57,-130,114,57,6,alloy(-55,55),'#2e3536',2);
      path('M-181-70Q0-67 181-70Q189-65 184-48L170-30Q0-25-170-30L-184-48Q-189-65-181-70Z',ver(-69,-28,lit(.38),c,dark(.25),lit(.09),ink),ink,3);
      line('M-183-59Q0-54 183-59',alloy(-183,183),2.6);
      line('M-176-39Q0-33 176-39','#b0bdc23f',1.5);
      oval(-117,-26,9,4,ink,'#878684',2);
      if(driver.id==='dai'){
        box(-135,-55,58,20,3,'#f5f6f7');label('TAXI G',-112,-45,12,'#15181b',39);
        oval(-87,-45,6,7,ver(-52,-38,'#4662d2','#00cdaa'));
      }else label('未来都',-113,-46,11,'#e9e5c6',44);
    }else if(model==='jpn'){
      // Large square hatch with raised rear wiper, fine red pillars,
      // separate lower lamps, chrome pull and three-piece utility bumper.
      const shell='M-175-49L-180-132L-169-169L-165-228Q-155-285-137-332Q-132-347-111-348Q0-352 111-348Q132-347 137-332Q155-285 165-228L169-169L180-132L175-49Z';
      path(shell,ver(-350,-47,lit(.46),dark(.3),c,lit(.06),c,lit(.19),dark(.56)),ink,3);
      path('M-138-323Q-134-346-113-347Q0-351 113-347Q134-346 138-323Z',ver(-350,-323,lit(.53),lit(.14),c,dark(.32)));
      line('M-129-340Q-123-347-101-346Q0-349 101-346Q123-347 129-340','#fcffffaf',1.8);
      const glass='M-130-323Q0-327 130-323Q144-283 150-232L135-222Q0-219-135-222L-150-232Q-144-283-130-323Z';
      cabin(glass,-322,-221,149);
      box(-26,-318,52,6,1,'#83172a');box(-19,-317,38,2,1,'#f34333');
      line('M37-315Q-2-317-64-313','#030505',5);
      line('M36-316L-11-317L-49-315','#8c9699',1.2);
      oval(37,-315,6,5,'#0b1012');
      pair(s=>{
        edge(s,'M136-325Q151-274 162-230');
        path('M132-322Q150-290 162-232L153-231Q145-282 132-322Z',ver(-320,-234,'#ffe1cc','#fb4648','#790318','#ff1b23'),'#150d0f',1.3);
        line('M138-307Q151-261 156-237','#ff6265',3.5);
        path('M134-219L162-231Q166-229 169-212L171-165H136Z','#ac0017',ink,2);
        lamp(137,-220,28,24);lamp(138,-195,29,14,true);
        box(139,-180,28,10,1,ver(-180,-170,'#cecbc3','#b57a2f','#ffda8e'));
        for(let i=0;i<5;i++)box(140+5*i,-192,1,19,0,'#fffdea82');
        line('M135-220L137-117',ink,2);
      });
      path('M-136-219Q0-222 136-219V-124Q136-117 127-117H-127Q-136-117-136-124Z',ver(-221,-116,lit(.37),c,dark(.4),lit(.10),dark(.1),ink),ink,2.6);
      line('M-134-217Q0-222 134-217','#daedfcab',1.8);
      mark(-201);
      path('M-85-181H85L61-123H-61Z',ver(-181,-123,ink,lit(.15),lit(.21)));
      chromeBar(-180,83);
      label('JPN TAXI',-96,-130,10,glint,58,800);
      label('未来都',99,-131,12,'#fdf7cf',49);
      path('M-174-162L-181-134Q-184-79-174-49Q0-43 174-49Q184-79 181-134L174-162H138V-116H-138V-162Z',ver(-163,-48,lit(.2),c,dark(.42),c,lit(.12),ink),ink,2);
      pair(s=>{
        line('M128-115V-49',ink,2.6);
        edge(s,'M171-160L178-132L178-78L174-53');
        box(163,-108,12,44,3,ink);
        box(166,-105,6,39,2,hor(166,172,'#49091b','#ff3438','#b30415'));
        line('M139-143H176','#c4d8ff78',1.7);
        oval(62,-104,3,3,ink,'#62666d',1);
        oval(150,-123,3,3,ink,'#70737a',1);
      });
    }else{
      // Sienta: a rounded continuous tailgate, large tinted lower edge,
      // black vertical lamp housings and a low-mounted radial wiper.
      const shell='M-168-28Q-185-39-182-112Q-182-137-173-149Q-180-196-161-211L-148-294Q-143-327-109-329Q0-336 109-329Q143-327 148-294L161-211Q180-196 173-149Q182-137 182-112Q185-39 168-28Q0-21-168-28Z';
      path(shell,ver(-334,-25,lit(.53),c,dark(.13),c,lit(.14),dark(.23),lit(.06),c,ink),ink,3);
      line('M-143-303Q-136-327-107-328Q0-334 107-328Q136-327 143-303','#f9ffffa6',2);
      const glass='M-126-293Q-126-310-107-310Q0-315 107-310Q126-310 126-293L135-201Q0-195-135-201Z';
      cabin(glass,-312,-198,138);
      line('M-118-308Q0-315 118-308','#0b0b0c',8);
      box(-25,-306,50,5,2,'#a50717');
      pair(s=>{
        path('M123-309Q148-306 153-265L162-206Q165-177 139-174L131-222Z',ink,ink,3);
        path('M127-305Q147-298 149-263L158-204Q158-185 139-181L137-198Q149-198 148-215L140-271Q136-295 127-305Z','#f21c28');
        line('M132-301Q149-289 154-216Q159-197 143-190','#ff8972',3);
        for(let k=0;k<8;k++)box(129+k*.86,-282+k*9.2,9,7,2,hor(129,146,'#5d605f','#e7e6d9','#777e86'));
        lamp(135,-209,12,12,true);
        aura(151,-191,27,18,'#ff002878');
        edge(s,'M146-285Q155-240 160-209Q177-192 171-156');
      });
      const hatch='M-134-198Q0-192 134-198L146-113V-65Q146-44 119-44H-119Q-146-44-146-65V-113Z';
      path(hatch,ver(-198,-44,lit(.3),c,dark(.36),lit(.1),c,lit(.18),dark(.25),c,ink),ink,3);
      line('M-131-187Q0-181 131-187',alloy(-131,131),2);
      line('M-125-175Q0-168 125-175','#010202',6);
      line('M34-188L11-205L-77-208','#040404',6);
      line('M35-190L13-207L-74-209','#a8b0ae',1.7);
      oval(34,-188,5,5,'#101114');
      mark(-179,1.06);
      path('M-75-168Q-84-145-73-114Q0-110 73-114Q84-145 75-168Z',ver(-168,-110,ink,lit(.16),dark(.04)),ink,2);
      line('M-74-114Q0-109 74-114','#ccd6df8e',1.5);
      pair(s=>{
        edge(s,'M176-131Q182-69 170-38');
        path('M141-108L153-103L151-64L141-60Z',ver(-108,-60,'#9c0c1b','#ff2c25','#6e0910'),ink,2);
        line('M156-154L170-151L177-140','#cfdae098',1.4);
        line('M121-48Q97-44 0-45','#8689877e',1.2);
      });
      label('S I E N T A',0,-91,12,'#dae2e3',86,700);
      label('625',109,-129,23,'#ff892b',48);
      label('625 TAXI',110,-110,9,'#fff6e5',43);
    }
    if(!hasRoofLamp(driver))taxilight(b,driver.id,-taxis[model].top+60);
  }

  function body(ctx,d,compact){
    const b=brush(ctx),{g,oval,aura,path,box,pair,star}=b;
    const a=d.gear||{},m=stock(d),t=taxis[m],art=artist(a.body);
    const finish=color(a.paint,art?color(a.body):paintDefault);
    const glow=color(a.glow,'#60e0ff');
    oval(0,-2,203,13,'#00020793');oval(0,-5,170,8,'#000205ce');
    if(a.glow){aura(0,-3,236,39,glow+'ca');pair(()=>aura(147,-3,93,19,glow+'bd'));}
    if(art){
      g.save();art.draw(b,a.body.style,finish,!!a.paint);g.restore();
    }else stockTaxi(b,d,m,finish);

    // All models carry the selected running number, custom paint and
    // equipment. Use the existing slot IDs so saved items carry over.
    if(a.wheels){
      const wheel=color(a.wheels);
      pair(()=>{
        const x=art?141:m==='crown'?148:154;
        g.save();g.translate(x,-16);
        const track=a.wheels.style==='track', offroad=a.wheels.style==='rally';
        box(-20,-15,43,28,6,'#111317','#040607',1.5);
        for(let j=-2;j<=2;j++){
          const left=j*8;
          path('M'+left+'-12v23',null,j===2?wheel:'#020307',j===2?5:2);
          if(offroad)path('M-18 '+(j*5)+'l18 3 13-3',null,'#626773',1.25);
        }
        if(track)box(-18,-12,4,23,1,wheel);
        g.restore();
      });
    }
    if(a.glow)path('M-156-20Q0-8 156-20',null,glow,3.5);
    if(a.paint?.tier>=3&&!a.paint.effect) {
      const kind=a.paint.style;
      pair(()=>{
        if(kind==='fire')path('M74-47L117-55L110-49L165-58L140-54L146-52L112-44Z','#ffc759');
        if(kind==='ice'||kind==='neon') {
          path('M160-63L133-58H80',null,kind==='ice'?'#edffff':'#46fff5',3);
          if(kind==='neon')aura(123,-58,52,20,'#00ffe39c');
        }
        if(kind==='gold'){
          path('M76-44L97-54L177-63L141-57Z','#fff7be');
          star(153,-133,14,'#ffffde',.22,4);star(77,-43,8,'#fffde7',.26,4);
        }
      });
    }
    g.save();
    g.translate(0,art?-86:t.plate);
    const scale=art?.79:m==='crown'?.844:.904;
    g.scale(scale,scale);g.translate(0,74);
    plate(b,d.plate,compact);
    g.restore();
    const location=art?-143:t.wing;
    if(a.wing){
      g.save();
      if(!art&&m!=='crown'){
        g.translate(0,location+12);g.scale(.825,.74);wing(b,a.wing,0);
      }else wing(b,a.wing,location);
      g.restore();
    }
    if(a.trophy){
      g.save();g.translate(-13,!art&&m!=='crown'?-72:-7);
      cup(b,a.trophy,a.wing&&a.wing.style!=='duck');g.restore();
    }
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
  // Derive a reusable mask from the two endpoints of the existing paint
  // gradient. Only painted metal changes, so lettering, glass, equipment,
  // plates and taillights all occlude the effect just as they occlude paint.
  const masks=new Map(), coatingSlots=carSlots.filter(k=>k!=='paint');
  const quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const mw=360,mh=336,scale=mw/480;
  const coatingLayers=[];
  function panelMask(d){
    const key=d.id+'|'+look(d.gear,coatingSlots);
    if(masks.has(key)){
      const cached=masks.get(key);
      masks.delete(key);masks.set(key,cached);return cached;
    }
    const mask=document.createElement('canvas');mask.width=mw;mask.height=mh;
    const ctx=mask.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    const endpoint=hex=>{
      ctx.clearRect(0,0,mw,mh);ctx.save();
      ctx.scale(scale,scale);ctx.translate(240,416);
      ctx.lineJoin=ctx.lineCap='round';
      body(ctx,{...d,gear:{...d.gear,paint:{color:hex}}},false);
      ctx.restore();
      return ctx.getImageData(0,0,mw,mh);
    };
    let result;
    try{
      const black=endpoint('#000000').data,white=endpoint('#ffffff'),data=white.data;
      // Deterministic fleck locations on the panels, even on small or odd
      // outlines such as a tailplane. No effect changes the racing RNG.
      const anchors=[];
      for(let i=0;i<data.length;i+=4){
        const amount=data[i+1]-black[i+1];
        // getImageData returns unpremultiplied colour. Never let an almost
        // transparent edge pixel qualify as a painted surface.
        const a=i+3,dy=mw*4;
        const inside=amount>16 && black[a]===255 &&
          black[a-4]===255 && black[a+4]===255 && black[a-dy]===255 && black[a+dy]===255;
        data[a]=inside?(amount-16)*1.22:0;
      }
      for(let i=0,j=37;anchors.length<80 && i<20000;i++,j=(j+48817)%(mw*mh)){
        if(data[j*4+3]>116)anchors.push([j%mw/scale-240,Math.floor(j/mw)/scale-416]);
      }
      ctx.putImageData(white,0,0);
      result={mask,anchors};
    }catch(_){/* Privacy settings may disable pixel reads. Keep the base finish. */}
    masks.set(key,result);
    if(masks.size>8){
      const oldest=masks.keys().next().value;
      const discarded=masks.get(oldest);
      if(discarded)discarded.mask.width=0;
      masks.delete(oldest);
    }
    return result;
  }
  function coating(g,d,paint,o,compact){
    const surface=panelMask(d);if(!surface)return;
    const index=compact?0:1;
    let layer=coatingLayers[index];
    if(!layer){
      const el=document.createElement('canvas');el.width=compact?240:mw;el.height=compact?224:mh;
      const ctx=el.getContext('2d');
      if(!ctx)return;
      ctx.lineCap=ctx.lineJoin='round';
      layer=coatingLayers[index]={ctx};
    }
    const ctx=layer.ctx,{width,height}=ctx.canvas;
    const ms=o.still||quiet?.matches?1300:Number.isFinite(o.time)?o.time:performance.now();
    // The vehicle can move at the display refresh rate, while highlights
    // update at 30Hz. Paused and reduced-motion views reuse the same layer.
    const tick=Math.floor(ms*.03);
    if(layer.surface!==surface||layer.fx!==paint.effect||layer.tick!==tick){
      ctx.clearRect(0,0,width,height);
      ctx.save();ctx.scale(width/480,height/448);ctx.translate(240,416);
      animatePaint(ctx,paint.effect,tick/30,surface.anchors);
      ctx.restore();
      ctx.save();ctx.globalCompositeOperation='destination-in';
      ctx.drawImage(surface.mask,0,0,width,height);ctx.restore();
      layer.surface=surface;layer.fx=paint.effect;layer.tick=tick;
    }
    g.drawImage(ctx.canvas,-240,-416,480,448);
  }
  function animatePaint(g,fx,t,points){
    const {grad,aura,star,oval}=brush(g),sin=Math.sin,cos=Math.cos;
    function band(x,y,dx,dy,...stops){
      g.fillStyle=grad(x,y,x+dx,y+dy,...stops);g.fillRect(-240,-416,480,448);
    }
    function stripe(x,y,dx,dy,c){
      band(x-dx,y-dy,dx*2,dy*2,c+'00',c+'38',c+'ce',c+'38',c+'00');
    }
    function trace(w,c){
      g.lineWidth=w;g.strokeStyle=c;g.stroke();
    }
    function flecks(n,c,size){
      for(let i=0;i<Math.min(n,points.length);i++){
        const [x,y]=points[i],pulse=.5+.5*sin(t*(1.6+(i%4)*.4)+i*2.36);
        const r=size*(.2+.8*pulse*pulse);
        if(r>4){
          aura(x,y,r*1.9,r*1.45,c+'ba');star(x,y,r,'#ffffff',.19,4);
        }else oval(x,y,r,r,c);
      }
    }
    if(fx==='sparkle'){
      const x=240*sin(t*1.26);
      stripe(x,-140,100,43,'#ffdf72');stripe(x-26,-140,22,9,'#fffbe5');
      band(-152,-65,320,-130,'#fe90613c','#ffe49c49','#ffb53b59','#ff785e33');
      flecks(30,'#ffefad',10);
    }else if(fx==='galaxy'){
      const x=95*sin(.78*t),y=-132+40*sin(1.3*t);
      aura(x-84,y,232,141,'#117bffed');aura(x+86,y-12,193,136,'#f935ffee');
      stripe(x,y,20,66,'#cd94ff');
      stripe(x-87,y,11,34,'#87fbff');
      for(let i=0;i<points.length;i++){
        const [u,v]=points[i],r=.74+1.23*(.5+.5*sin(i*3.7+2.6*t));
        oval(u,v,r,r,i%3?'#efffff':'#ffacfa');
      }
      flecks(10,'#e5e2ff',8);
    }else if(fx==='cyber'){
      const x=174*sin(t*1.25);
      band(-210,-230,420,120,'#00f9ff59','#002d5680','#ff009963');
      for(let i=0;i<15;i++){
        const y=-388+27*i,u=i%2===0?1:-1;
        const ink=i%3===2?'#ff51bf':'#19fcff';
        g.beginPath();g.moveTo(-232,y);g.lineTo(-120,y);g.lineTo(-100,y+18*u);
        g.lineTo(34,y+18*u);g.lineTo(54,y);g.lineTo(204,y);
        trace(8,ink+'40');trace(2.7,ink+'da');
        oval(-100,y+18*u,4,4,ink);oval(54,y,3,3,ink);
        const px=164*sin(t*1.24+i*2),py=y+18*u*Math.max(0,Math.min(1,(px+120)/20,(54-px)/20));
        aura(px,py,31,14,ink);oval(px,py,5,2.6,'#ffffff');
      }
      stripe(x,-110,34,8,'#7bfaff');
    }else if(fx==='aurora'||fx==='liquid'){
      const water=fx==='liquid';
      const colors=water?['#7aeaff','#377cff','#f1ffff']:['#3bfdd1','#c3ff74','#9580ff'];
      for(let i=0;i<10;i++){
        const col=colors[i%3],y=-360+i*38,phase=t*1.6+i*.64;
        g.beginPath();
        for(let x=-240;x<=240;x+=8){
          const wave=sin(x*.016+phase)*19+sin(x*.031-t*.9+i)*7;
          g.lineTo(x,y+wave+x*(water?.12:-.35));
        }
        trace(water?32:46,col+'35');trace(water?10:19,col+'60');
        trace(water?3.3:6,col+'c5');
      }
      if(water){
        stripe(188*cos(t),-112,82,47,'#d7f7ff');
        for(let i=0;i<Math.min(16,points.length);i++){
          const [x,y]=points[i],r=4+2*sin(t*2+i*4);
          oval(x,y,r,r*.82,'#05145390','#acf8ffc5',1.3);oval(x-r*.3,y-r*.3,r*.4,1.3,'#ffffff');
        }
      }else{
        stripe(177*sin(t*.86),-161,75,15,'#60ffc0');flecks(14,'#ddffec',5);
      }
    }else if(fx==='prism'){
      const hue=t*49;
      const stops=Array.from({length:13},(_,i)=>'hsla('+((hue+i*47)%360)+',100%,62%,.77)');
      band(-219,-190,432,100*sin(t*.9),...stops);
      stripe(204*sin(t*1.33),-135,54,23,'#ffffff');flecks(14,'#fffdfe',7);
    }else if(fx==='electric'||fx==='solar'){
      const heat=fx==='solar',glow=heat?'#ff6a15':'#2679ff',core=heat?'#ffdc59':'#70fdff';
      for(let i=0;i<9;i++){
        const y=-370+i*42;
        g.beginPath();
        for(let j=0;j<=36;j++){
          const x=j*13-234;
          const wav=13*sin(x*.019+t*2+i)+11*sin(x*.037-t*2.4+i*4.5);
          const pulse=heat?-27*Math.pow(.5+.5*sin(x*.063+t*2.3+i),5):12*sin(6*t+j*2.6+i*7);
          g.lineTo(x,y+wav+pulse);
        }
        trace(heat?36:20,glow+'63');trace(heat?18:8,glow+'c2');
        trace(heat?7:4,core);trace(1.8,'#ffffe8');
      }
      if(heat){
        stripe(162*sin(t),-142,114,-52,'#ffb628');flecks(26,'#ffe875',4.3);
      }else stripe(180*sin(1.57*t),-124,55,26,'#ad9bff');
    }else if(fx==='meteor'){
      band(-240,-220,445,100,'#4e51f16f','#4a15605e','#0e9cff80');
      flecks(41,'#b7dfff',2.5);
      for(let i=0;i<20;i++){
        const x=345-((t*(175+15*(i%4))+i*127)%658),y=-377+i*20-x*.39;
        const c=i%3===0?'#ff7e50':'#14dfff';
        const tail=grad(x,y,x+94,y-37,'#ffffff',c+'dc',c+'00');
        g.beginPath();g.moveTo(x,y);g.lineTo(x+94,y-37);trace(14,c+'25');trace(4,tail);
        aura(x,y,21,17,c);oval(x,y,4,4,'#fff');
      }
    }else if(fx==='frost'){
      stripe(180*sin(t),-136,117,56,'#a1faff');stripe(-167*sin(t+.7),-138,42,-20,'#ecffff');
      for(let i=0;i<Math.min(21,points.length);i++){
        const [x,y]=points[i],r=9+5*sin(t*1.55+i*.7);
        g.save();g.translate(x,y);g.rotate(t*.35+i*2);g.beginPath();
        for(let j=0;j<6;j++){
          g.moveTo(0,0);g.lineTo(0,r);
          g.moveTo(-r*.25,r*.75);g.lineTo(0,r*.5);g.lineTo(r*.25,r*.75);g.rotate(TAU/6);
        }
        trace(4,'#1987c985');trace(1.7,'#eeffff');g.restore();
      }
    }
  }

  function car(g,d,x,y,w,o={}) {
    if(!g||!d||!(w>0))return;
    // The racing view uses a lower-cost plate and texture than the garage.
    const compact=w<=98, resolution=compact ? .5 : 1.25;
    const gear=d.gear||{},key=(compact?'race:':'car:')+d.id+'|'+d.plate+'|'+look(gear,carSlots);
    const img=sprite(key,480*resolution,448*resolution,ctx=>{
      ctx.scale(resolution,resolution);ctx.translate(240,416);body(ctx,d,compact);
    });
    if(!img)return;
    g.save();
    g.translate(x,y);g.scale(w/400,w/400);
    if(o.steer)g.transform(1,0,-Math.min(1,Math.max(-1,o.steer))*.052,1,0,0);
    g.drawImage(img,-240,-416,480,448);
    if(gear.paint?.effect)coating(g,d,gear.paint,o,compact);
    if(hasRoofLamp(d)){
      const [rx,ry]=mountPoint(d);
      roof(g,gear.lamp.style,rx,-ry);
    }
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
  window.TNArt={car,face,roof,motionPaint:true,heightRatio,modelName,supports,preload,hasLocalPortrait,setLocalPortrait};
})();
