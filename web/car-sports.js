// Rear elevations for the sports collection. Local datum is the road at the
// centre of the rear axle. The garage draws the editable number and equipment.
(() => {
  'use strict';
  // Roof, half width at the roof, window sill, belt, flank, exhaust layout.
  const shells={
    r32:[280,97,188,168,'square','single'],
    r34:[289,104,199,179,'square','single'],
    r35:[267,88,201,178,'muscle','quad'],
    ae86:[287,109,181,163,'square','small'],
    rx7:[251,81,177,158,'round','single'],
    supra:[254,89,185,163,'round','single'],
    nsx:[248,99,186,158,'classic','twin'],
    brz:[270,94,191,169,'muscle','twin'],
    evo:[294,103,201,179,'box','single'],
    wrx:[293,102,210,185,'box','quad'],
    z:[260,95,174,158,'classic','twin'],
    civic:[293,106,198,176,'box','triple'],
    '911':[253,83,177,153,'round','sport'],
    f40:[248,96,213,174,'classic','triple'],
    aventador:[245,74,208,173,'wedge','hex'],
    chiron:[246,89,188,164,'round','wide'],
    mustang:[267,97,195,173,'muscle','quad'],
    corvette:[246,87,207,175,'wedge','quad'],
    m4:[278,102,200,172,'muscle','quad'],
    amggt:[245,81,181,159,'round','wide'],
    audi:[248,89,199,179,'wedge','twin'],
    mini:[294,129,169,159,'mini','sport']
  };
  const height=id=>Object.prototype.hasOwnProperty.call(shells,id)?shells[id][0]:0;
  function draw(b,id,c){
    if(!Object.prototype.hasOwnProperty.call(shells,id))return false;
    const {g,path,box,oval,hor,ver,pair,aura,tint,shade}=b;
    const [H,W,B,T,kind,pipes]=shells[id];
    const tall=kind==='mini',angular=kind==='wedge',soft=kind==='round';
    const old=kind==='square'||kind==='classic',muscle=kind==='muscle';
    const fast=angular||soft;
    const bright=k=>tint(c,k),dark=k=>shade(c,k);
    const ink='#03060c',shadow='#06080f',black='#0c1019',steel='#95aab8',white='#ffefdb';
    const red='#fb1029',dusk='#530518',blue='#7fc5ef',peach='#ffae83';
    const metal=ver(-62,-18,'#303d4b','#c1d9e9','#1e2433','#7a8691',ink);
    const bumper=ver(-70,-18,'#2b3544','#0a0e17','#05070b','#141a24',ink);
    const lens=ver(-170,-100,'#f6706c','#a2041e','#500214','#e80a22','#54051a');
    const stroke=(d,col,w=1)=>path(d,null,col,w);
    const trace=(d,w=6)=>{
      stroke(d,'#790218',w+5);stroke(d,red,w+2);
      stroke(d,'#ff5653',w);stroke(d,'#fff2d9',Math.max(w*.29,1.4));
    };
    const rows=(x,y,width,n,pitch=5)=>{
      for(let i=0;i<n;i++){
        const v=y+pitch*i;
        box(x,v,width,2,.8,ink);box(x,v+2,width,.95,.4,'#c9daef44');
      }
    };
    const edge=fast?188:tall?173:old?178:183;
    const tire=fast?64:tall?37:old?46:55;
    const haunch=fast?124:tall?149:139;
    const seat=(x,y,r)=>{
      box(x-r,y-16,r*2,43,9,'#030a13');
      box(x-r+5,y-16,r*2-10,2,1,'#abcce245');
    };
    g.save();g.lineJoin='round';g.lineCap='round';
    // Rear tires. Silver edge light is narrow so the body colour stays legible.
    box(-152,-96,304,68,11,'#010308');
    pair(s=>{
      const x=edge-8-tire;
      box(x,-88,tire,87,10,hor(x,x+tire,ink,'#252a32','#171c25','#05070b','#1f2733',ink),ink,1.5);
      for(let k=6;k<tire-3;k+=10){
        box(x+k,-51,2.5,49,1,'#010207');
        for(let i=0;i<5;i++)stroke('M'+(x+k+1)+' '+(-6-i*8)+'l7-4','#ffffff20',1.15);
      }
      // Mirrors are projected behind the shoulder rather than stuck to the deck.
      g.save();g.translate(tall?-3:0,-(tall?193:angular?190:B+8));
      path('M122 20L164 0L173-15L194-17Q207-16 204-6L200 1L180 4L168 3L146 26Z',
        ver(-17,5,bright(.46),c,dark(.5),ink),ink,2);
      path('M174-11Q187-15 201-12L198-3Q184 1 171-1Z',ver(-14,1,'#9aa8b7','#1a2534','#090f16'));
      stroke('M173-13L193-16L201-14',s<0?blue:peach,2);
      g.restore();
    });
    // Roof skin, pillars, black seals and inset rear glass. The haunch
    // converges toward the roof of each coupe at a different angle.
    const h=H-2,tip=old?3:angular?8:tall?6:14,D=W-4;
    const roof='M-164 '+(-T+16)+'L-'+haunch+' '+(-B)
      +'Q-'+(W+14)+' '+(-h+tip)+' -'+W+' '+(-h+tip)
      +'Q0 '+(-h-tip+1)+' '+W+' '+(-h+tip)
      +'Q'+(W+14)+' '+(-h+tip)+' '+haunch+' '+(-B)+'L164 '+(-T+16)+'Z';
    const top=tall?'#141922':c;
    path(roof,ver(-h,-B,tint(top,.6),top,shade(top,.48),top),ink,3);
    stroke('M-'+W+' '+(-h+tip+1)+'Q0 '+(-h-tip+1)+' '+W+' '+(-h+tip+1),'#e8f6ff97',2);
    const a=H-(old?12:17),V=haunch-(tall?4:angular?26:old?7:14);
    const window='M-'+(D-9)+' '+(-a+5)+'Q0 '+(-a-5)+' '+(D-9)+' '+(-a+5)
      +'Q'+D+' '+(-a+5)+' '+V+' '+(-B-5)+'Q0 '+(-B+4)+' -'+V+' '+(-B-5)
      +'Q-'+D+' '+(-a+5)+' -'+(D-9)+' '+(-a+5)+'Z';
    path(window,ver(-a,-B,'#060e19','#293a4c','#324861','#101c2b',ink),ink,4);
    g.save();g.clip(new Path2D(window));
    pair(s=>{
      seat(58,-B-7,21);
      box(83,-B-25,19,29,6,'#060b1466');
      const shine=s<0?'#80eaff45':'#ffca9f55';
      for(let i=0;i<5;i++)box(81+i*9,-a+17+(i%2)*4,3+i%2*3,9+(3*i)%13,1,shine);
    });
    path('M-40-306L50-306L-130-140H-197Z M62-306H78L-102-140H-118Z','#c1eafe1d');
    path('M152-305L218-305L29-157H-28Z','#fff4e40a');
    for(let y=B+10;y<a-6;y+=9)box(-149,-y,298,.9,0,'#efe6c424');
    if(id==='f40'||id==='aventador'||id==='corvette')rows(0-V,-a+10,V*2,6,6);
    g.restore();
    stroke(window,'#8ab0d660',1.3);
    pair(s=>{
      stroke('M'+W+' '+(-h+tip+1)+'Q'+(W+12)+' '+(-h+tip)+' '+(haunch-1)+' '+(-B),s<0?'#b7effe':'#ffdaad',2.25);
      if(!old)stroke('M'+(W+3)+' '+(-h+tip+7)+'L'+(haunch-7)+' '+(-B+6),bright(.35),2);
    });
    if(tall){
      path('M-136-280Q-133-294 0-293Q133-294 136-280L127-274Q0-282-127-274Z',
        ver(-293,-274,'#f6ffff','#ced9e3','#9baebb','#16202a'),ink,2);
      box(-40,-278,80,5,2,dusk);
      box(-34,-277,68,2,1,'#ff704f');
    }else if(!angular){
      box(-29,-B-8,58,4,2,'#8f1426');
      box(-24,-B-7,48,1.5,1,'#ff9b75');
    }
    // Different belt heights, bumper shoulders and lower profiles.
    const outer=soft?24:old?4:tall?12:angular?2:9;
    const shoulder=old?23:angular?29:tall?16:soft?42:33;
    const half='M0 '+(-B)+'L'+haunch+' '+(-B-1)
      +'Q'+(edge-shoulder)+' '+(-T-12)+' '+(edge-outer)+' '+(-T)
      +'Q'+edge+' '+(-T+outer)+' '+edge+' '+(-T+outer+12)
      +'L'+(edge-2)+' -81Q'+(edge+4)+' -74 '+(edge+3)+' -58'
      +'L'+(edge-1)+' -43Q'+(edge-6)+' -25 '+(edge-24)+' -25L0 -20Z';
    const body=ver(-B,-23,bright(.44),c,dark(.46),dark(.15),c,dark(.38),dark(.72));
    pair(s=>{
      const cool=s<0,light=cool?'#86dbff':'#ffba8e';
      path(half,body,ink,2.5);
      g.save();g.clip(new Path2D(half));
      const r=edge;
      path('M'+(r-31)+' -200L'+r+' -179V-79L'+(r-4)+' -40L'+(r-18)+' -39L'+(r-14)+' -106Z',
        hor(r-31,r,'#10203400',light+'26','#020713a0',light+'9e'));
      path('M42-52L122-90L192-96L192-87L131-84L81-56Z',light+'21');
      path('M'+(r-53)+' -146L'+(r-27)+' -155L'+(r-25)+' -99L'+(r-47)+' -87Z','#02071725');
      stroke('M173-80Q110-70 50-75',bright(.21),1.6);
      stroke('M'+(r-4)+' '+(-T+18)+'L'+(r-6)+' -81L'+(r-2)+' -66L'+(r-6)+' -47',light+'b4',2);
      g.restore();
    });
    // Remove the centre seam where the two stamped halves meet.
    box(-4,-B-1,8,B-21,0,body);
    const lip=T-(angular?1:3);
    const deck='M-'+haunch+' '+(-B)+'Q0 '+(-B+6)+' '+haunch+' '+(-B)
      +'L'+(edge-outer-6)+' '+(-lip)+'Q0 '+(-lip-7)+' -'+(edge-outer-6)+' '+(-lip)+'Z';
    path(deck,ver(-B,-lip,dark(.26),bright(.22),bright(.52),c));
    stroke('M-'+(edge-outer-6)+' '+(-lip)+'Q0 '+(-lip-7)+' '+(edge-outer-6)+' '+(-lip),
      hor(-edge,edge,'#a8dfff','#586c7887','#effaff','#3e4a5b88','#ffe3c5'),2.6);
    pair(s=>{
      const edgeLight=s<0?'#70d5ff':'#ffcb96';
      // Flank creases and the shop lights reflected along the boot lid.
      const tipX=edge-outer-7;
      const inside=Math.max(95,haunch-29);
      g.save();g.clip(new Path2D(deck));
      path('M'+(inside-11)+' '+(-B)+'L'+inside+' '+(-B)+'L'+tipX+' '+(-lip)+'H'+(tipX-33)+'Z',edgeLight+'44');
      stroke('M'+(inside-19)+' '+(-B-1)+'L'+(tipX-48)+' '+(-lip),edgeLight+'71',2.5);
      stroke('M'+(inside+4)+' '+(-B-1)+'L'+(tipX-5)+' '+(-lip),edgeLight+'a0',1.25);
      g.restore();
      if(muscle){
        path('M55-74L116-91L176-99L164-79L116-73Z',dark(.53));
        stroke('M68-75L118-87L173-95',edgeLight+'a0',2);
      }
      if(tall||old)stroke('M'+(haunch-4)+' '+(-B)+'L'+(edge-32)+' '+(-T)+'L'+(edge-45)+' -79L'+(edge-55)+' -75',ink+'bd',1.8);
      else stroke('M58-63L132-68L156-78',dark(.72),1.6);
    });
    const port='M-64-119Q0-124 64-119L58-61L47-56H-47L-58-61Z';
    path(port,ver(-119,-56,ink,dark(.62),dark(.27)),ink,2);
    stroke('M-51-57L51-57','#d5edff72',1.7);
    // Aerodynamic undertrays & exhaust assemblies.
    const r=edge-2;
    path('M-'+r+' -77Q0 -67 '+r+' -77L'+(r+3)+' -61L'+(r-9)+' -33L'+(r-20)+' -24Q0-14 -'+(r-20)+' -24L-'+(r-9)+' -33L-'+(r+3)+' -61Z',
      ver(-77,-20,dark(.13),bright(.16),c,dark(.46),ink),ink,2);
    stroke('M-'+(r-3)+' -69Q0-55 '+(r-3)+' -69',bright(.49),2);
    if(old||tall){
      box(-r,-69,r*2,13,5,bumper,shadow,1);
      box(-r+5,-68,r*2-10,2,1,'#d8edff8e');
      box(-r+8,-42,r*2-16,8,3,'#07081099');
    }else{
      const winged=angular||id==='r35'||soft;
      path('M-'+r+' -46L-'+(r-9)+' '+(winged?-72:-53)+'L-73-46L-55-52H55L73-46L'+(r-9)+' '+(winged?-72:-53)+'L'+r+' -46L'+(r-14)+' -23Q0-11 -'+(r-14)+' -23Z',bumper,ink,2);
      pair(()=>{
        for(let i=1;i<=4;i++){
          const x=20*i;
          path('M'+x+' -45l4 1 5 29 -7-3Z',hor(x,x+8,ink,'#657285',ink));
        }
        path('M92-49L166-62L157-32L96-36Z',ink,black,2);
        rows(103,-48,48,3);
        stroke('M100-22L164-26L180-34',steel,1.7);
      });
    }
    function tube(x,y,rx,ry=rx*.79){
      oval(x,y,rx+2,ry+2,metal,ink,2);
      oval(x,y,rx-1,ry-1,ink,steel,1.2);
      oval(x,y-1,rx-3,ry-4,shadow);
      stroke('M'+(x-rx*.69)+' '+(y-ry*.77)+'q'+rx*.5+' '+(-ry*.45)+' '+rx*1.1+' '+(-ry*.14),'#e0f9ff',2);
      stroke('M'+(x-rx*.49)+' '+(y+ry*.52)+'q'+rx*.5+' 3 '+rx+' 0','#776d66',1);
    }
    pair(()=>{
      if(pipes==='quad'){tube(110,-39,14);tube(144,-40,14)}
      if(pipes==='twin')tube(134,-39,19);
      if(pipes==='sport')tube(18,-34,13);
      if(pipes==='wide'){
        path('M97-47L161-53L152-32L106-31Z',ink,steel,3);
        stroke('M127-47L126-32','#a8bdca',2);
      }
      if(pipes==='triple')tube(28,-34,11);
    });
    if(pipes==='triple')tube(0,-33,12);
    if(pipes==='single'||pipes==='small')tube(-126,-31,pipes==='small'?10:16);
    if(pipes==='hex'){
      path('M-54-48L-38-57H38L54-48L36-25H-36Z',ink,steel,3);
      rows(-33,-47,66,3);
    }
    // Rear optical assemblies. Lamps are laid out in matching mirrored pairs,
    // with individual reflectors, luminous rails and silver/amber sections.
    const shine=(x,y,r=20)=>{
      aura(x,y,r*2.1,r*1.55,'#ff163864');
      aura(x,y,r*3.2,3,'#ff553748');
    };
    const ring=(x,y,r,lit=true,core=false)=>{
      oval(x,y,r+3,r+3,ink,'#b9e0ff66',1.4);
      oval(x,y,r,r,lit?lens:metal,lit?'#990819':steel,1.6);
      oval(x,y,r*.77,r*.77,lit?dusk:ink,lit?'#ff4042':'#bdcad8',r*.31);
      oval(x,y,r*.84,r*.84,null,lit?'#ff9d79':'#fff7e6',r*.09);
      oval(x,y,r*.48,r*.48,core?'#ead4ad':lit?'#8e0a23':'#a4a9ab',lit?'#f31f35':'#eeeeff',1.6);
      oval(x-r*.16,y-r*.55,r*.4,r*.092,'#fff4e689');
      if(lit)shine(x,y,r);
    };
    const band=(x,y,w,h)=>{
      box(x,y,w,h,3,lens,ink,2);box(x+2,y+3,w-4,h*.13,1,'#ffa597');
      for(let i=x+6;i<x+w;i+=6)box(i,y+4,2,h-7,0,'#ed455f60');
      box(x+3,y+h*.64,w-6,h*.2,2,'#ff2736');
      shine(x+w/2,y+h/2,h);
    };
    const panel=(y,h,r=3)=>box(-edge+7,y,(edge-7)*2,h,r,ver(y,y+h,'#252b34','#020309','#10141c'),ink,2);
    if(id==='r32'||id==='r34'||id==='r35'){
      const r32=id==='r32',r35=id==='r35';
      if(r32){
        panel(-152,56,6);
        box(-61,-145,122,24,4,hor(-61,61,'#1f2532','#111621','#272a33'));
        box(-53,-140,106,2,1,'#728293');
      }else if(r35){
        path('M-138-178L-112-188H112L138-178L116-165H-116Z',dark(.33),ink,2);
        stroke('M-130-179Q0-188 130-179',bright(.66),2);
        box(-41,-163,82,6,2,'#2a0911');box(-36,-162,72,2,1,'#ff433e');
        path('M-17-50L-10-65H10L17-50Z',red,ink,1);
      }else{
        box(-61,-144,122,13,2,dark(.54),ink,1.5);
        rows(-53,-141,106,1);
        stroke('M-78-159H78',bright(.58),2);
      }
      pair(()=>{
        const y=r35?-136:r32?-126:-137;
        if(!r32)path('M65-135Q69-160 101-161L150-166Q178-166 178-135L173-99L106-94L67-109Z',dark(.34),dark(.71),1.3);
        ring(r35?149:143,y,r35?24:r32?19:22);
        ring(r35?94:93,y+2,r35?19:r32?19:15);
        if(!r32)box(123,-102,43,7,2,'#d0dae6',ink,2);
        else box(76,-99,78,8,1,'#d5cfc6',ink,1.5);
        if(r35)path('M60-73L77-95L171-92L156-78Z',black,shadow,2);
        if(!r35){
          box(122,-62,38,6,2,'#710919',ink,1);
          box(124,-61,23,2,1,'#fa564a');
        }
      });
    } else if(id==='ae86'){
      panel(-157,49);
      box(-173,-75,346,24,5,ink);
      box(-168,-74,336,4,2,'#454c5e');
      box(-67,-129,134,7,0,'#7e1721');
      box(-65,-118,130,2,0,'#be3240');
      pair(()=>{
        band(63,-151,104,33);
        box(139,-151,28,33,2,ver(-151,-118,'#e79943','#fe7215','#a8370e'),ink,1.5);
        box(145,-147,20,2,0,'#ffebb6');
        box(67,-129,33,9,1,'#ddd6d1');
        box(67,-114,97,3,1,'#a02a31');
        box(150,-126,9,4,1,'#ffd79c');
        box(128,-69,33,5,1,'#8b0b1a');
      });
      stroke('M-6-181L53-194L106-197',ink,4);
      oval(-8,-181,4,4,black);
    }else if(id==='rx7'){
      path('M-178-139C-170-155-89-150 0-147C89-150 170-155 178-139L165-104Q102-85 62-108L42-122H-42L-62-108Q-102-85-165-104Z',
        ver(-151,-96,'#6d2131','#1f0f1d','#030918','#07111e'),ink,3);
      pair(()=>{
        ring(142,-124,16);ring(102,-124,15);
        oval(74,-126,8,5,'#f69334');
        stroke('M36-145Q120-151 167-142','#ffaca0ba',2);
        stroke('M87-92Q142-87 165-101',bright(.33),1.7);
      });
    }else if(id==='supra'){
      pair(()=>{
        path('M53-128C59-161 149-161 173-139Q184-121 157-110Q110-99 62-111Z',
          ver(-153,-105,'#68333c','#1a1421',ink),ink,2.6);
        [72,97,124,151].forEach((x,i)=>ring(x,[-126,-129,-130,-129][i],[8,10,11,10][i],i!==1,i===3));
        stroke('M72-146Q128-157 166-141','#ffe2c27d',1.8);
      });
      box(-28,-147,56,5,2,'#c11e29');
    }else if(id==='nsx'){
      panel(-155,55);
      box(-172,-150,344,34,4,lens,'#3c080e',1.8);
      box(-167,-146,334,6,3,'#f82e37');
      box(-132,-126,264,4,1,'#fe473f');
      box(-29,-146,58,25,4,'#110913');
      pair(()=>{
        box(132,-144,36,21,3,'#ff8427');
        box(133,-133,33,4,1,'#fee69d');
        box(57,-140,63,16,1,'#a10c22');
        box(63,-138,52,5,1,'#ff5452');
        box(61,-111,58,6,1,'#fff6d9');
        shine(104,-137,25);
      });
      box(-176,-72,352,11,2,'#090c15');
    }else if(id==='brz'){
      pair(()=>{
        path('M68-134L90-151L168-156L176-145L164-110L133-105L112-115L87-115Z',lens,ink,3);
        trace('M84-131L123-142L161-144L151-117L129-117L117-127L92-125',5);
        path('M103-134L146-139L138-124L124-127Z',metal);
        stroke('M70-135L101-153H164','#fff2de',2);
      });
      path('M-30-49H30L0-23Z',dusk,ink,2);trace('M-20-45H20L0-31Z',2);
    }else if(id==='evo'){
      pair(()=>{
        path('M61-142Q70-150 102-150L165-167L175-154L170-111L132-104L108-117L79-120Z',ver(-160,-107,'#e7e3d2','#535a65','#150e1e',steel),ink,3);
        ring(145,-135,19);ring(104,-133,12,false);
        path('M79-143L121-150L109-142Z','#ffdfc0');
        path('M87-66L145-69L123-53L98-56Z',dark(.67),ink,1);
      });
      stroke('M-41-153H41',steel,2);
    }else if(id==='wrx'){
      pair(()=>{
        path('M55-139L102-144L117-166L175-153L175-117L127-111L104-117L87-133Z',lens,ink,3);
        trace('M112-138L125-156L165-149V-123L129-120L113-129',5);
        path('M127-144L163-139L144-130H121Z',white,'#730719',2);
        shine(140,-143,22);
        path('M155-72L171-76L165-50L134-53Z','#140b17',dark(.56),2);
        stroke('M142-63L162-69',red,4);
      });
      box(-76,-143,152,8,1,hor(-76,76,ink,steel,ink));
    }else if(id==='z'){
      panel(-147,47,7);
      pair(()=>{
        for(const y of [-139,-121]){
          box(62,y,108,14,7,'#880e27');
          box(66,y+2,99,8,4,'#f92b36');
          box(71,y+3,86,2,1,'#ffbe9d');
        }
        shine(125,-125,23);
        box(104,-94,58,6,3,'#edf3ef');
        box(129,-64,33,6,2,'#b81125');
      });
    }else if(id==='civic'){
      panel(-164,47,6);
      trace('M-117-150Q0-144 117-150',3);
      pair(()=>{
        path('M95-145L130-175L174-162L175-113L115-117L91-128L119-137Z',lens,ink,2.5);
        trace('M116-151L133-163L164-156L162-126L111-129',6);
        box(139,-149,22,10,2,white);
        path('M146-111L174-108L177-57L135-60L128-74Z',black,ink,2);
        rows(144,-91,24,5);
        stroke('M141-102L166-99',red,4);
        shine(140,-144,24);
      });
      stroke('M-171-34L-75-30L-57-42H57L75-30L171-34',red,3);
    }else if(id==='911'){
      rows(-93,-187,186,5,5);
      box(-9,-185,18,19,3,ink,steel,1);
      box(-4,-183,3,15,1,'#f42d38');box(1,-183,3,15,1,'#f42d38');
      path('M-179-143Q0-127 179-143L166-112L124-109L94-122H-94L-124-109L-166-112Z',dusk,ink,3);
      trace('M-171-136Q0-125 171-136',4.4);
      pair(()=>{
        path('M100-126L171-132L160-116L129-115Z',lens);
        stroke('M117-123L159-126','#ff453e',4);
        shine(140,-127,20);
        box(124,-73,40,4,2,'#ff1e29');
        box(84,-105,68,3,1,steel);
      });
    }else if(id==='f40'){
      panel(-161,79);
      for(let k=-71;k<=71;k+=6)box(k,-156,1.5,34,0,'#8493a449');
      rows(-78,-155,156,7);
      pair(()=>{
        ring(104,-128,19);ring(154,-128,19);
        oval(154,-128,13,13,'#ff9625aa');
        box(89,-97,68,6,1,'#dadadd');
        // Fixed buttresses are part of the engine lid.
        path('M153-159L156-207L167-216L177-215L171-157Z',hor(153,178,bright(.67),c,dark(.35)),ink,2.5);
        rows(135,-63,33,4);
      });
      path('M-176-215L-163-225H163L176-215L161-209H-161Z',ver(-225,-209,bright(.51),c,dark(.59)),ink,2);
      stroke('M-155-224H155',bright(.63),2);
      box(-177,-77,354,6,2,ink);
    }else if(id==='aventador'){
      path('M-178-160L-120-152L-72-168H72L120-152L178-160L161-106H-161Z',
        ver(-168,-105,'#353a42',ink,'#171922'),ink,2.4);
      rows(-60,-155,120,4);
      pair(()=>{
        path('M79-135L58-157L120-144L174-154L164-126L99-125Z',dusk);
        for(let i=0;i<3;i++){
          const x=81+i*28,y=-148+i*1.8;
          trace('M'+x+' '+y+'l13 8 14-5M'+(x+13)+' '+(y+8)+'l-4 11',3);
        }
        shine(124,-137,21);
        path('M61-113L171-119L137-73L86-72Z',black,ink,3);
        rows(90,-108,47,6);
        stroke('M64-112L89-70H150',bright(.66),3);
      });
    }else if(id==='chiron'){
      path('M-180-134Q-182-155-149-157H149Q182-155 180-134L157-75L77-79L52-117H-52L-77-79L-157-75Z',
        ver(-157,-75,'#19202b',ink,'#0a0e15'),ink,3);
      pair(()=>{
        rows(82,-121,73,7);
        stroke('M73-113L89-86L151-85',bright(.3),2);
        shine(103,-135,31);
      });
      stroke('M-173-137H173',steel,11);trace('M-178-137H178',4.7);
      path('M-4-244L-8-171H8L4-244Z',hor(-9,9,dark(.44),bright(.42),c),ink,1);
      stroke('M0-241V-171',steel,2);
    }else if(id==='mustang'){
      panel(-161,68,10);
      pair(()=>{
        for(let i=0;i<3;i++){
          const x=80+i*30;
          const blade='M'+x+' -151l18-1 8 22 -8 26 -18 1 7-26Z';
          path(blade,red,dusk,3);
          trace('M'+(x+8)+' -148l7 18 -7 22',6);
        }
        shine(134,-127,26);
        box(113,-70,55,5,2,red);
      });
    }else if(id==='corvette'){
      pair(()=>{
        path('M58-158L126-149L173-163L174-130L143-108L115-112L96-131L72-134Z',ink,dark(.58),3);
        trace('M70-151L114-143L137-122L119-123L102-136L81-138Z',3);
        trace('M128-142L166-153V-136L151-121Z',4);
        shine(135,-138,23);
        path('M97-101L163-117L152-88L115-78L81-85Z',black,ink,2);
        rows(108,-98,35,3);
        stroke('M99-75L157-90',bright(.58),2);
      });
    }else if(id==='m4'){
      pair(()=>{
        path('M60-137L76-143L128-145L153-157L179-154L174-114L120-112L86-121Z',lens,ink,3);
        trace('M65-136L143-136L165-147L161-128L123-122L90-128',5);
        stroke('M95-132L151-132','#e1d0c6',2);
        shine(143,-134,24);
        path('M165-102L171-91L166-55L152-55Z',ink);
        stroke('M163-89L159-64',red,2.5);
      });
    }else if(id==='amggt'){
      pair(()=>{
        path('M82-125Q98-141 168-138Q181-136 172-120L142-111L102-116Z',lens,ink,3);
        trace('M91-126Q124-134 167-131L158-121L117-120',4);
        for(let i=0;i<5;i++)stroke('M'+(109+i*9)+' -127l-5 5','#fd4d38',2);
        shine(127,-125,18);
        path('M166-103Q180-95 170-76L124-80L146-87Z',shadow);
        stroke('M158-80L170-92',red,2);
      });
    }else if(id==='audi'){
      panel(-161,61,7);
      pair(()=>{
        path('M65-148L164-156L175-146L162-121H83Z',lens,ink,3);
        trace('M78-143L160-147L155-132L87-132L80-139',5);
        box(88,-129,71,5,1,'#e0ae81');
        shine(134,-138,22);
        path('M63-114L177-115L167-72L91-73Z',black,ink,2);
        rows(92,-109,70,7);
        stroke('M73-107L91-70H158',bright(.34),2);
      });
    }else if(id==='mini'){
      // Dark hatch surround and split flag-style LED signature.
      stroke('M-102-163L-107-97L-93-67H93L107-97L102-163',ink,2);
      stroke('M22-171L-32-185H-90',ink,5);oval(22,-171,5,5,steel);
      box(-79,-125,158,11,5,metal,ink,1.5);
      pair(()=>{
        box(115,-154,47,78,20,lens,steel,3);
        box(120,-149,37,67,15,'#480516','#ff3443',3.5);
        trace('M126-141L152-95M154-139L124-97',3);
        trace('M122-116H155M138-146V-86',5);
        shine(139,-114,26);
        box(103,-58,44,8,4,red,ink,2);
      });
    }
    // A short, unbranded chrome catch. The wider centre stays unpainted
    // by all attached markings so the registered number remains readable.
    if(id!=='chiron'&&id!=='mini'&&id!=='f40'&&id!=='911'){
      box(-17,-131,34,6,3,hor(-17,17,steel,'#e4edf3',steel),ink,1);
      box(-8,-128,16,2,1,'#223146');
    }
    g.restore();
    return true;
  }
  window.TNSportCars=Object.freeze({height,draw});
})();
