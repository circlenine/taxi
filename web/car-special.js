// Original rear elevations for the sky, rail and touring collections.
// Ground line 0, centre line x=0. The garage draws the owner's plate last.
(() => {
  'use strict';
  const tops={jet:272,airliner:302,prop:260,heli:326,shuttle:303,
    bullet:293,tram:399,limo:272,alphard:356,jimny:352,gclass:357,
    landcruiser:333,beetle:292,roadster:227};
  const height=id=>typeof tops[id]==='number'?tops[id]:0;
  function draw(b,id,c,painted){
    if(!height(id))return false;
    const {g,box,oval,path,hor,ver,aura,pair,label,tint,shade}=b;
    const black='#060a12', ice='#eeffff', scarlet='#ff233d';
    const light=k=>tint(c,k),dark=k=>shade(c,k);
    const chrome=hor(-170,170,'#61687d','#e7fcff','#7f96ae','#effaff','#505069','#f8f7ef','#566578');
    const alloy=ver(-25,20,'#28384d','#ebfaff','#73859c','#1b2636','#bdc6cf');
    const ruby=ver(-201,-103,'#f94231','#930017','#f51230','#4a010f');
    const lacquer=(a,z)=>ver(a,z,light(.68),light(.09),c,dark(.54),dark(.23),light(.18),dark(.45),dark(.81));
    const edge=w=>hor(-w,w,dark(.7),light(.3),c,c,c,dark(.28),light(.28),dark(.68));
    const line=(d,s,w=2)=>path(d,null,s,w);
    function beam(d,w=9){
      line(d,'#530712',w+5);line(d,'#fa1537',w+2);line(d,'#ff7057',w*.65);line(d,'#fff6c6',w*.19);
    }
    function lightAt(x,y,k=1,hue=scarlet){
      // Keep the running-light bloom inside the exported sprite bounds.
      const rx=222-Math.abs(x),ry=height(id)+y;
      aura(x,y,Math.min(rx,39*k),Math.min(ry,31*k),hue+'a2');
      aura(x,y,Math.min(rx,57*k),6*k,hue+'76');
      oval(x,y,5*k,5*k,'#fff7d4',hue,3);
    }
    function glass(d,top,bottom,headrests=true){
      path(d,ver(top,bottom,'#040812','#24384f','#364f60','#192a38','#050c17'),black,7);
      g.save();g.clip(new Path2D(d));
      if(headrests)pair(()=>{
        box(43,bottom-38,55,55,15,'#09101b');
        box(51,bottom-36,38,3,2,'#233242');
      });
      for(let y=bottom-14;y>top+4;y-=11)box(-180,y,360,1,0,'#ddceb628');
      g.save();g.translate(0,top);
      path('M-114 0H-20L-148 142H-234ZM-9 0H3L-125 142H-135Z','#c0ddf52b');
      path('M67 0H140L202 159H189Z','#f7a08a2b');
      path('M-174 0H173L170 16Q123 47-174 24Z','#0305165c');
      g.restore();g.restore();line(d,'#a7c4d984',2.2);
    }
    function tire(x=145,w=42){
      pair(()=>{
        box(x-w/2,-88,w,88,8,hor(x-w/2,x+w/2,'#020307','#19202a','#04070b','#202831',black),black,2);
        for(let k=-2;k<=2;k++)box(x+k*w*.17,-63,2,59,1,'#000208');
        for(let j=1;j<=8;j++)line('M'+(x-w*.4)+' '+(-j*7)+'l7 3m'+(w*.8-14)+' 0l7-3','#56617063',1);
      });
      box(-145,-66,290,48,12,'#00030a');box(-95,-31,190,12,4,'#0d121b');
    }
    function mirror(y){
      pair(()=>{
        g.translate(0,y);
        path('M137 3L175-2Q178-17 205-12Q215-10 208 6Q202 14 172 7L143 21Z',lacquer(-14,17),black,3);
        line('M179-6Q191-13 205-9',ice);line('M177 2L206 1','#ffcf80',3);
      });
    }
    function wiper(x,y){
      g.save();g.translate(x,y);
      line('M0 0L-34-27L-124-31','#010612',8);line('M0-3L-33-29L-112-33','#748798',2);
      oval(0,0,6,6,'#070d15','#6f7c87',1.5);g.restore();
    }
    function jetMotor(x,y,r,hot=false){
      g.save();g.translate(x,y);g.scale(r/40,r/40);
      oval(0,0,40,40,hor(-40,40,'#374250','#ebf8ff','#607588','#131b26','#a5b6c9','#273449'),black,3);
      oval(0,0,34,34,'#1b2432','#8ca1b9',2);
      for(let i=0;i<22;i++){
        path('M0-32L6-31L-4-13L-9-10Z',i%2?'#465363':'#758493');
        g.rotate(Math.PI/11);
      }
      oval(0,0,24,24,black,'#0f151c',2);
      const col=hot?'#ff5f28':'#46ceff';
      oval(0,0,20,20,'#060913',col,3);
      aura(0,0,36,36,col+'ce');oval(0,0,9,9,'#f7fcff');
      aura(0,0,50,4,col+'a8');
      g.restore();
    }
    function aircraft(){
      const jumbo=id==='airliner',biz=id==='jet';
      const y=jumbo?-152:biz?-142:-134;
      const r=jumbo?64:biz?53:64;
      const h=height(id)-2;
      const hull=painted?light(.18):light(.55);
      if(!jumbo&&!biz){
        // Translucent spinning propeller seen through the high wing.
        oval(0,-143,112,112,'#c4edff0c','#9bbec348',2);
        g.save();g.translate(0,-143);
        for(let i=0;i<3;i++){
          path('M-9-10L-26-104Q10-120 44-98L14-15Z','#b9d6e628');
          line('M-26-104Q2-113 38-100','#e1f6ff89',4);g.rotate(Math.PI*2/3);
        }g.restore();
        pair(()=>{
          line('M31-93L161-194',black,8);line('M31-93L161-194',chrome,4);
          line('M30-102L94-33',black,12);line('M30-102L94-33',light(.57),7);
          box(81,-51,24,46,10,hor(81,105,black,'#495265',black),black,2);
          path('M73-31Q69-72 91-74Q115-73 111-31Z',lacquer(-74,-31),black,3);
          line('M75-48H109',ice,4);
        });
      }
      pair(side=>{
        g.translate(0,y);
        const dy=jumbo?-6:biz?5:-61;
        g.save();g.translate(0,dy);
        if(jumbo){
          for(const i of [160,91]){
            path('M'+(i-9)+' -10l2 45h17l4-45Z',chrome,black,2);
            jetMotor(i,i===91?49:38,i===91?30:25);
          }
        }
        path('M13-5L201-30L217-50L211-19L113 7L52 15L14 17Z',
          ver(-30,14,hull,'#cad6e4','#44536a',dark(.6)),black,3);
        path('M74-12L195-27L143-15L64 0Z',light(.1));
        line('M41-7L200-29','#e5f6ff',2.7);line('M66 8L203-21',dark(.16),3);
        for(const i of [89,129,167])oval(i,8-(i-89)/4,6,4,'#4d5e77','#b9d2e8',1.3);
        lightAt(208,-26,.86,side===-1?'#ff3523':'#29ffa8');
        g.restore();
        if(biz){
          path('M38-16L91-41L99-22L44 8Z',chrome,black,3);
          jetMotor(93,-29,37);
          line('M90-67Q114-72 129-44',light(.42),5);
        }
      });
      g.save();g.translate(0,y);
      oval(0,0,r,r+10,hor(-r,r,dark(.42),hull,light(.45),c,dark(.46)),black,3);
      if(!biz&&!jumbo)glass('M-47-14Q-45-64-7-64H7Q45-64 47-14Z',-64,-14,false);
      path('M-59-4Q0 24 59-4L54 22Q0 72-54 22Z',ver(-7,41,c,dark(.72)),black,1.5);
      line('M-54 3Q0 35 54 3','#e6edf4',3);
      if(jumbo)pair(()=>{for(let i=0;i<3;i++)box(47,-39+i*11,6,8,3,black)});
      if(biz)oval(0,-32,15,12,black,'#beccd5',4);
      g.restore();
      // Tailplanes. The private jet's T-tail is much higher than the jumbo's.
      pair(side=>{
        g.translate(0,biz?-249:jumbo?-193:-139);
        path('M0-6L102-20L121-16L116-9L11 13L2 12Z',ver(-18,13,light(.85),c,dark(.65)),black,3);
        line('M12-5L108-18',ice,2);
      });
      path('M-20 '+(y+8)+'L-9 '+(-h+13)+'Q0 '+(-h-10)+' 9 '+(-h+13)+'L20 '+(y+8)+'Q0 '+(y+25)+'-20 '+(y+8)+'Z',
        hor(-20,20,dark(.45),light(.39),c,dark(.36)),black,3);
      line('M-6 '+(-h+22)+'L-10 '+(y-20),ice,2);
      box(-12,-h+7,24,7,3,scarlet);lightAt(0,-h+11,.65);
      box(-57,-115,114,58,7,ver(-115,-57,dark(.38),c,dark(.65)),black,3);
      oval(0,-54,13,6,chrome,black,2);
      if(jumbo||biz)pair(()=>{
        const x=jumbo?91:93;
        const from=jumbo?-83:-147;
        path('M'+(x-9)+' '+from+'h18l-7 '+(-from-6)+'h-4Z',ver(from,-6,'#dcfeff88','#70cfff00'));
      });
    }
    function helicopter(){
      pair(()=>{
        box(80,-83,11,63,4,alloy,black,2);
        line('M38-100L102-21','#101624',13);line('M38-100L102-21',chrome,7);
        box(68,-24,81,15,6,alloy,black,3);oval(126,-16,15,11,black,'#8698ab',2);
        box(86,-131,54,9,3,c,black,2);
      });
      box(-9,-321,18,69,3,chrome,black,3);
      oval(0,-268,46,19,edge(46),black,3);
      oval(0,-306,220,13,'#beedff19','#deefff45',1);
      g.save();g.translate(0,-306);g.rotate(-.035);
      pair(()=>{
        path('M1-7L156-6L217-2L216 3L-8 6Z',alloy,black,2);
        box(191,-3,16,7,1,'#ffe648');
      });g.restore();
      oval(0,-310,24,14,lacquer(-322,-298),black,3);
      path('M-110-148Q-112-260-60-269Q0-283 60-269Q112-260 110-148Q113-52 55-46H-55Q-113-52-110-148Z',lacquer(-272,-47),black,3);
      glass('M-98-155Q-102-239-51-249H51Q102-239 98-155Q0-125-98-155Z',-249,-135,false);
      pair(()=>{
        path('M23-251Q49-249 65-236L53-188L21-196Z',c,black,2);
        jetMotor(44,-217,22);
        line('M110-144Q81-119 38-126',ice,9);beam('M98-129L64-120',5);
        line('M85-105L85-85',ice,6);line('M75-95L95-95',ice,6);
        path('M5-149L145-162L159-152L15-130Z',lacquer(-159,-130),black,3);
      });
      path('M-23-160L-11-291H8L26-157L8-113H-10Z',edge(23),black,3);
      lightAt(0,-286,.82);
      oval(16,-210,56,56,edge(56),black,3);oval(16,-210,43,43,black,'#e6e8f6',4);
      g.save();g.translate(16,-210);
      for(let i=0;i<10;i++){path('M-6 0L-17-39L-8-42L6-10Z',i%2?'#b8dced':'#8295a6');g.rotate(Math.PI/5)}
      oval(0,0,12,12,c,chrome,3);g.restore();
      lightAt(-148,-157,.75);lightAt(148,-157,.75,'#48fda1');
    }
    function shuttle(){
      const enamel=light(.43);
      pair(()=>{
        path('M52-173L103-136L212-57L215-14L71-32L19-83Z',ver(-141,-20,ice,enamel,c,dark(.58)),black,4);
        path('M204-63L212-57L215-14L71-32L95-48L201-36Z','#242c38');
        for(let i=0;i<4;i++)line('M'+(105+24*i)+' -40l8-19','#131d2d',2);
        line('M75-145L199-60',ice,3);lightAt(205,-30,.65);
        oval(75,-182,42,50,edge(50),black,4);jetMotor(76,-176,25,true);
      });
      path('M-60-51Q-131-74-89-178Q-66-232 0-236Q66-232 89-178Q131-74 60-51Z',lacquer(-236,-51),black,4);
      path('M-37-185L-12-295Q0-307 12-295L37-185Z',hor(-28,28,enamel,black,c,ice),black,4);
      box(-14,-274,28,8,1,'#1b2736');
      jetMotor(0,-175,46,true);pair(()=>jetMotor(74,-105,45,true));
      pair(()=>path('M52-80L95-83L76-4Z',ver(-79,-4,'#fff7d589','#ee541300')));
      box(-56,-118,112,64,8,alloy,black,3);
    }
    function rail(){
      const fast=id==='bullet';
      const stripe=fast?'#16448f':'#ffeabb';
      box(-127,-50,254,48,8,'#0b111a');
      pair(()=>{
        box(73,-38,32,38,6,alloy,black,2);box(69,-17,4,16,1,'#4d5663');
        box(13,-26,47,18,2,'#414b57',black,2);
      });
      if(fast){
        path('M-163-75Q-164-203-105-259Q-65-290 0-291Q65-290 105-259Q164-203 163-75Q162-39 107-26Q0-8-107-26Q-162-39-163-75Z',
          lacquer(-290,-21),black,4);
        path('M-154-136Q0-221 154-136L162-97Q0-155-162-97Z',light(.4));
        glass('M-125-183Q-85-270 0-270Q85-270 125-183Q0-211-125-183Z',-268,-181,false);
        line('M-109-187Q0-221 109-187','#9faeae',2);
        line('M0-270V-197',black,5);
        path('M-102-112C-101-173-37-188 0-188C37-188 101-173 102-112L86-74Q0-56-86-74Z',ver(-188,-71,light(.83),light(.33),c,dark(.36)),dark(.46),2);
        pair(()=>{
          const band='M159-102Q140-78 106-67L50-47';
          line(band,stripe,13);line('M159-116Q142-91 103-80',stripe,4);
          path('M111-128L135-180L146-148L118-116Z',black,black,3);
          beam('M136-160L118-126',8);lightAt(126,-142,.9);
          line('M163-74Q119-49 63-41',dark(.36),2);
          for(let j=0;j<4;j++)line('M'+(93+8*j)+' -171l-8 19',dark(.46),3);
        });
        line('M-98-109Q0-127 98-109',light(.92),2);
        line('M-69-42Q0-20 69-42','#364357',6);
      }else{
        line('M-103-338L-5-393L92-338M-5-393L67-369L4-332','#101925',9);
        line('M-103-339L-5-393L92-339','#b1c9cf',2);
        box(-95,-398,181,7,2,chrome,black,1);
        box(-125,-354,248,31,6,chrome,black,3);
        box(-165,-343,330,309,34,lacquer(-340,-33),black,4);
        path('M-163-313Q-138-338 0-333Q138-338 163-313V-149H-163Z',ver(-334,-149,'#fffbdb',stripe,'#d4b687'),black,2);
        box(-145,-302,290,136,11,'#1a1717','#715537',3);
        pair(()=>{
          g.translate(86,0);
          glass('M-45-286H41V-179H-45Z',-286,-179,false);
          for(let i=0;i<3;i++)box(-34+i*31,-278,15,45,4,'#ffdd8a54');
          box(-49,-254,95,4,1,'#8d7d67');
          oval(38,-118,18,18,black,'#e0bf7f',4);
          oval(38,-118,13,13,'#e61d19');lightAt(38,-118,1.3);
          line('M-26-74H67',stripe,4);line('M-26-65H67',stripe,2);
        });
        box(-35,-296,70,146,5,'#706555','#eedcbe',3);
        box(-29,-278,58,102,4,ver(-278,-176,'#0d1c30','#68492c','#161c23'));
        box(-45,-330,90,25,4,'#15171b','#a89973',3);
        label('天王寺',0,-317,19,'#fff19e',77);
        box(-151,-159,302,6,3,'#503523');
        oval(0,-140,21,19,'#ffedb1','#675835',4);aura(0,-140,52,45,'#fff7a2ab');
        box(-162,-53,324,21,7,ver(-52,-32,'#978f7d','#312c2f','#716c67'),black,4);
        box(-27,-36,54,28,3,alloy,black,4);
        pair(()=>box(35,-23,24,15,1,'#8c8274',black,3));
      }
    }
    function van(){
      const d='M-175-67L-174-256Q-172-345-135-347Q0-357 135-347Q172-345 174-256L175-67Q175-26 153-24H-153Q-175-26-175-67Z';
      tire(143,45); mirror(-199);
      path(d,lacquer(-351,-24),black,4);
      glass('M-156-308Q0-327 156-308L161-201L126-182H-126L-161-201Z',-316,-180);
      box(-153,-345,306,19,8,edge(154),black,3);
      line('M-150-342Q0-352 150-342','#b0c4d8',3);
      box(-46,-334,92,6,2,scarlet);
      path('M-175-213L-126-194L126-194L175-213V-150L118-124H-118L-175-150Z',
        ver(-202,-123,'#130c15','#981628','#130912','#0f1019'),black,3);
      pair(()=>{
        for(let i=0;i<5;i++){
          const x=153-20*i,y=-182+(i===0?0:10);
          path('M'+x+' '+y+'l14 0-3 29-16 5Z','#a01429','#050712',1);
          line('M'+(x+12)+' '+(y+4)+'l-1 21-13 6','#ff5f4d',4);
        }
        beam('M165-195L143-180H33',6);
        line('M170-147L144-133L70-126',chrome,6);
        line('M132-128L128-54L102-32',dark(.85),3);
        path('M178-126L181-42L162-23H84L145-62L148-115Z',edge(180),black,3);
        path('M172-98L166-50L127-36L150-96Z',black);
        line('M168-99L160-52L132-40',chrome,5);
        beam('M158-86L154-63',4);
        line('M179-118L179-52','#afdfff',2);
      });
      box(-54,-183,108,43,4,'#0e111c');
      oval(0,-163,17,12,alloy,black,2);oval(0,-164,12,7,black,chrome,2);
      label('A L P H A R D',0,-133,14,'#edeef5',139);
      box(-94,-109,188,54,7,dark(.67),light(.36),2);
      path('M-165-24L-90-42H90L165-24L132-14H-132Z',black);
      line('M-163-25L-86-38H86L163-25',chrome,5);
    }
    function offroad(){
      const jim=id==='jimny',benz=id==='gclass';
      const r=jim?146:156;
      const top=jim?-344:benz?-351:-326;
      tire(jim?151:147,54);mirror(jim?-209:-218);
      if(!benz)pair(()=>{
        box(88,top-6,44,17,6,'#28303c',black,2);
        line('M91 '+(top-4)+'h34','#a7bcce',2);
      });
      let shell;
      if(benz)shell='M-170-63V-309Q-170-349-153-349Q0-358 153-349Q170-349 170-309V-63Q165-31 148-30H-148Q-165-31-170-63Z';
      else if(jim)shell='M-165-48L-164-210L-151-320Q-150-342-128-342Q0-347 128-342Q150-342 151-320L164-210L165-48Z';
      else shell='M-177-60L-175-216L-151-301Q-148-323-121-323Q0-328 121-323Q148-323 151-301L177-216L177-60Q171-23 143-23H-143Q-171-23-177-60Z';
      path(shell,lacquer(top,-25),black,4);
      g.save();g.clip(new Path2D(shell));
      pair(()=>{
        box(r-8,top+2,35,277,13,edge(r+12));
        line('M'+(r-8)+' '+(top+8)+'v270',dark(.77),3);
        line('M'+(r+7)+' '+(top+10)+'v225',light(.53),3);
        box(r-37,-173,27,112,5,'#badeff19');
      });g.restore();
      if(jim||benz){
        glass(benz?'M-140-319Q0-325 140-319V-202H-140Z':'M-119-313Q0-318 119-313L133-198H-133Z',top+29,-198);
        box(-r-1,top+5,r*2+2,7,2,chrome,black,1);
        box(-32,top+15,64,8,2,'#c01028','#231629',2);
        line('M-28 '+(top+18)+'h56','#ff8774',2);
        wiper(66,-190);
        pair(s=>{
          line('M140-191L141-78H64',dark(.8),2.4);
          if(s<0){
            box(92,-172,36,12,4,black);box(96,-170,30,4,1,chrome);
          }else{
            box(124,-177,33,12,3,chrome,black,2);box(124,-111,33,12,3,chrome,black,2);
          }
          path('M136-118H173L190-91V-48L171-41H134Z',jim?'#232a33':edge(187),black,3);
        });
        const y=jim?-181:-185;
        oval(0,y,79,79,'#0204099e');
        if(jim){
          oval(0,y,71,71,'#1b222b',black,4);
          g.save();g.translate(0,y);
          for(let j=0;j<36;j++){
            box(-4,-74,8,22,1,'#343942',black,1);
            line('M-3-69L4-65','#161821',5);
            g.rotate(Math.PI/18);
          }g.restore();
          oval(0,y,47,47,chrome,black,4);
          oval(0,y,40,40,black);
          g.save();g.translate(0,y);
          for(let j=0;j<5;j++){path('M-6-12L-10-41H10L6-12Z',chrome,black,1);g.rotate(Math.PI*2/5)}
          oval(0,0,16,16,'#434c56',chrome,4);g.restore();
        }else{
          oval(0,y,76,76,chrome,black,3);oval(0,y,68,68,edge(68),black,3);
          oval(0,y,59,59,lacquer(y-56,y+61),light(.56),2);
          path('M-48-211Q-15-265 43-218Q-20-224-46-184Z','#dceaff45');
          oval(0,y,26,26,black,chrome,3);oval(0,y,15,15,null,chrome,4);
        }
        box(-187,-102,374,70,12,jim?ver(-101,-32,'#414751','#11151a','#2b3037','#040612'):lacquer(-103,-32),black,3);
        pair(()=>{
          if(jim){
            box(81,-87,90,35,6,black,'#555962',3);
            box(85,-84,77,28,3,ruby);
            beam('M87-76H131',7);
            box(135,-84,26,27,3,'#ff7b11');box(135,-68,26,10,1,ice);
            for(let i=0;i<4;i++)line('M'+(88+i*11)+'-83v26','#61091888',1.6);
          }else{
            box(81,-93,92,28,9,black,chrome,2);
            box(85,-90,84,21,6,'#90051d');
            beam('M89-85H162Q170-82 162-75H125',4);
            box(86,-78,31,6,2,ice);
          }
          line('M86-45H157',benz?chrome:'#343943',5);
          oval(179,-50,4,4,black,light(.37),1);
        });
        box(-67,-113,134,65,6,black,chrome,3);
        label(jim?'JIMNY':'G',-103,-124,13,ice,51);
      }else{
        glass('M-126-294Q0-305 126-294L151-194H-151Z',-300,-193);
        box(-156,-321,312,19,6,edge(158),black,3);box(-35,-312,70,7,3,'#f32535');
        wiper(37,-191);
        path('M-177-178L-136-182H136L177-178V-119H-177Z',dark(.68));
        pair(()=>{
          box(95,-175,78,57,9,ruby,black,2);
          beam('M104-166H164V-130H103',8);
          box(99,-156,48,13,4,'#d6f2ff',black,2);
          box(151,-156,8,14,1,'#ff9336');
          line('M123-171V-64L142-49',dark(.84),3);
          path('M138-102H171L181-49L153-26H57L119-47Z',edge(180),black,2);
          beam('M161-82V-58',4);
        });
        box(-95,-173,190,49,3,edge(100));
        oval(0,-164,18,12,black,chrome,3);
        label('L A N D  C R U I S E R',0,-141,14,ice,164);
        line('M-131-123H131',chrome,5);
        path('M-179-57Q-161-37-48-45H48Q161-37 179-57L157-24H-157Z',ver(-54,-22,'#a3adbb','#292f39',black),black,3);
        line('M-98-40H98',chrome,3);
      }
    }
    function limousine(){
      tire(148,41);mirror(-146);
      path('M-193-89L-185-176L-133-184L-104-247Q-98-275 0-269Q98-275 104-247L133-184L185-176L193-89L175-35H-175Z',lacquer(-268,-32),black,4);
      glass('M-84-251Q0-260 84-251L111-195Q0-200-111-195Z',-253,-193);
      line('M-102-245L-123-188H123L102-245',chrome,6);
      path('M-116-190Q0-180 116-190L185-143H-185Z',ver(-186,-140,light(.12),dark(.32),light(.52)));
      path('M-111-182L-72-181L-49-147H-130ZM84-181L105-182L147-147H119Z','#f6ffff2e');
      box(-172,-145,344,103,12,lacquer(-145,-42),black,3);
      pair(()=>{
        path('M125-170L158-199L179-221Q194-233 196-212L187-44H137Z',edge(195),black,3);
        line('M128-168L182-217Q191-220 191-201L185-73',chrome,5);
        path('M160-124L182-199L175-62H150Z',ruby,black,4);
        beam('M178-174L161-76',7);lightAt(166,-108,.89);
        line('M146-118L60-117',chrome,4);line('M144-113H65',scarlet,3);
        for(let i=0;i<3;i++)line('M'+(99+12*i)+'-93l-11 14',chrome,3);
      });
      path('M-188-60L-48-49H48L188-60L187-33Q0-20-187-33Z',ver(-61,-29,'#e8f5ff','#435871','#1c2434','#aebecd'),black,3);
      line('M-186-45Q0-36 186-45',black,4);
      pair(()=>oval(136,-32,19,8,black,chrome,3));
      box(-53,-138,106,22,4,dark(.47));
      label('L I M O',0,-127,13,'#ffd17d',91);
    }
    function beetle(){
      tire(144,40);
      path('M-162-64Q-151-279-62-286Q0-293 62-286Q151-279 162-64Z',edge(164),black,4);
      glass('M-110-195Q-103-256-54-261Q0-268 54-261Q103-256 110-195Q0-182-110-195Z',-264,-187,false);
      line('M-111-192Q0-178 111-192',chrome,4);
      pair(()=>{
        path('M101-136Q186-175 184-85Q180-24 122-29L92-55Z',lacquer(-152,-24),black,4);
        line('M111-136Q164-165 177-116',light(.78),3);
        oval(147,-99,24,32,black,chrome,3);
        oval(147,-99,20,28,ruby,'#5f211a',1.5);
        path('M128-108Q147-145 166-108Z','#ff8b31');
        box(134,-86,26,7,3,'#ffe0bd');
        lightAt(149,-99,1.2);
      });
      path('M-116-148Q0-171 116-148Q108-49 91-38Q0-29-91-38Q-108-49-116-148Z',
        hor(-117,117,dark(.65),light(.08),light(.34),c,dark(.63)),black,3);
      line('M0-179V-46',chrome,4);
      pair(()=>{
        for(let i=0;i<13;i++){
          const x=12+i*6,y=-170+(i/6)**2;
          box(x,y,4,9,2,black);
        }
        for(let i=0;i<8;i++)box(16+i*7,-145+i*.6,4,16,1,dark(.82));
      });
      path('M-171-65Q0-36 171-65L170-48Q0-17-170-48Z',ver(-62,-28,'#778aa1',ice,'#4b5966',black,'#dbeff7'),black,3);
      pair(()=>{
        box(97,-66,17,39,5,chrome,black,3);
        oval(55,-22,8,7,black,chrome,3);
      });
    }
    function openTop(){
      tire(143,51);mirror(-145);
      path('M-145-142L-112-206Q-104-224 0-224Q104-224 112-206L145-142Z',
        ver(-225,-139,'#576876','#10141c','#1b1d29',black),black,3);
      line('M-131-151L-105-206Q0-221 105-206L131-151','#73889c',2);
      glass('M-87-162L-71-191Q0-200 71-191L87-162Z',-195,-161,false);
      path('M-181-56Q-201-138-152-157Q0-145 152-157Q201-138 181-56L156-28Q0-17-156-28Z',
        lacquer(-157,-19),black,3);
      path('M-146-153Q0-165 146-153L100-127H-100Z',ver(-160,-128,light(.46),c,dark(.55)));
      line('M-173-133Q-104-128 0-133Q104-128 173-133',light(.73),3);
      box(-38,-154,76,6,2,scarlet,black,2);
      pair(()=>{
        path('M70-86V-107Q76-129 111-128L176-113L119-92Q101-63 70-86Z',black,black,3);
        path('M116-119L175-113L119-100Z','#f62948');
        line('M118-112L162-111','#ffceae',3);
        oval(96,-104,25,24,'#210914','#460519',3);
        oval(96,-104,19,19,black,'#ff1541',8);oval(96,-104,19,19,null,'#ff826b',3);
        oval(96,-104,11,11,'#172035','#c6cfd4',2);aura(98,-98,62,33,'#ff12423e');
        line('M133-65L170-69',scarlet,5);
        line('M176-75L183-106',light(.56),2);
      });
      oval(0,-123,14,8,black,chrome,2);
      path('M-172-53L-93-55L-70-46H70L93-55L172-53L147-22Q0-11-147-22Z',ver(-54,-20,'#394355',black,'#171e29'),black,3);
      for(const x of [96,126])oval(x,-35,13,9,black,chrome,3);
      line('M-122-26Q0-14 81-25',chrome,2);
    }
    g.save();
    try{
      if(id==='airliner'||id==='jet'||id==='prop')aircraft();
      else if(id==='heli')helicopter();
      else if(id==='shuttle')shuttle();
      else if(id==='bullet'||id==='tram')rail();
      else if(id==='alphard')van();
      else if(id==='limo')limousine();
      else if(id==='beetle')beetle();
      else if(id==='roadster')openTop();
      else offroad();
    }finally{g.restore()}
    return true;
  }
  window.TNSpecialCars={draw,height};
})();
