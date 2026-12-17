// Rear elevations for the service fleet. The race compositor provides
// contact shadows, personal plates, accessories and all motion.
(() => {
  'use strict';
  const heights = {hiace:343,ambulance:405,patrol:320,fire:405,excavator:400,
    tanker:391,dump:368,crane:405,concrete:394,garbage:387,bus:397,
    highwaybus:405,delivery:400,tow:356};
  function height(id){ return heights[id]||0; }
  function draw(b,id,c,painted){
    const {g,path,oval,box,grad,hor,ver,aura,label,pair,star,tint,shade}=b;
    const H=height(id), ink='#070c14', ice='#f4fcff', red='#ff2538', amber='#ffa11a';
    const silver=ver(-122,-44,'#7d8995','#c4d6e4','#425067','#8e9caf','#09111a');
    const gloss=(x,w,col)=>hor(x,x+w,shade(col,.59),tint(col,.32),col,
      shade(col,.16),col,tint(col,.14),shade(col,.51));
    const steel=(y,h)=>ver(y,y+h,'#627583','#edfaff','#a7b4bf','#596578','#202939','#9fb0c4');
    const edge=(s)=>s<0?'#83deff':'#ffd498';
    const line=(d,col,w=2)=>path(d,null,col,w);
    function rivet(x,y,r=2){oval(x,y,r,r,'#263142');oval(x-.5,y-.8,r*.67,r*.52,'#b7cada')}
    function tire(x,w,y=-96){
      box(x,y,w,-y,8,hor(x,x+w,'#010204','#151d24','#080c13','#1b2025','#080c12'),ink,2);
      for(let u=x+6;u<x+w-3;u+=9)box(u,y,3,-y-3,1,'#040610');
      for(let i=-9;i>y;i-=10)line('M'+x+' '+i+'l7 3m'+(w-15)+' 0l7-3','#40444d',1.2);
    }
    function base(truck=false){
      box(-162,-109,324,81,14,'#090e16');
      oval(0,-48,83,29,'#020408');
      box(-140,-54,280,12,6,steel(-54,12));
      oval(0,-46,25,20,steel(-60,35),ink,3);
      pair(()=>{
        tire(truck?133:128,truck?46:43);
        if(truck)tire(94,38);
        box(110,-85,66,49,4,'#070911');
      });
    }
    function lamp(x,y,w=24,h=12,co=red){
      box(x,y,w,h,Math.min(4,h/3),ver(y,y+h,tint(co,.46),co,shade(co,.54),co),'#200715',1.6);
      for(let i=3;i<w-1;i+=5)box(x+i,y+2,2,h-4,1,'#ffffff55');
      box(x+1.5,y+1,w-3,Math.max(1,h*.21),1,tint(co,.72));
      if(co===red||co===amber)aura(x+w*.5,y+h*.5,w*.91,h*.96,co+'59');
    }
    function mirrors(y){
      pair(()=>{
        line('M160 '+(y+48)+'l39-19v-17',ink,8);
        box(187,y,24,41,7,hor(187,211,'#02050b','#384557','#060e1d'),ink,2);
        box(192,y+4,16,30,5,ver(y+4,y+34,'#859ba3','#203344','#374553','#131822'));
        box(191,y+30,16,3,1,'#f6a03a');
      });
    }
    function pane(d,top,bot,w=145){
      path(d,ver(top,bot,'#141b25','#607982','#2c454f','#12242f','#060d1b'),ink,6);
      g.save();g.clip(new Path2D(d));
      pair(s=>{
        box(w*.38,bot-31,51,36,12,'#0b1119');box(w*.38+4,bot-31,43,3,2,'#2c3743');
        box(w*.72,top,12,bot-top,1,'#06111669');
        for(let i=0;i<5;i++)box(w-57+12*i,top+12+i%3*5,7,10+i%2*8,1,edge(s)+'48');
      });
      for(let i=top+18;i<bot-8;i+=9)box(-w,i,w*2,1,0,'#201c2145');
      path('M-112-420H16L-155-122H-201Z M34-420H54L-115-122H-134Z','#c3f6ff21');
      path('M128-420H190L-36-120H-74Z','#b8dfec1f');
      g.restore();
      line(d,'#91a9b5',1.4);
    }
    function beacon(y,w,co=red){
      box(-w/2+9,y+19,w-18,11,3,steel(y+19,11),ink,2);
      box(-w/2,y,w,22,9,ver(y,y+22,tint(co,.61),co,shade(co,.46),co),ink,1.5);
      pair(()=>{
        const x=w*.22;
        box(x,y+3,w*.24,14,5,co);aura(x+12,y+10,64,20,co+'d0');
        for(let j=0;j<4;j++)box(x+j*w*.05,y+6,w*.04,6,2,'#fffde7');
        aura(x+14,y+9,43,7,'#fff9fdaa');
      });
      box(-w*.12,y+2,w*.24,18,3,steel(y+2,18));
    }
    function chevrons(x,y,w,h,a='#ffb825',z='#151822'){
      g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
      box(x,y,w,h,0,z);
      for(let i=-h;i<w+h;i+=h*1.75)path('M'+(x+i)+' '+y+'h'+h*.9+'l'+(-h*.8)+' '+h+'h'+(-h*.9)+'Z',a);
      box(x,y,w,2,0,'#ffffff60');g.restore();
    }
    function step(y){
      box(-182,y,364,25,5,steel(y,25),ink,2);
      pair(()=>{
        box(70,y+6,95,13,2,'#131b25');
        for(let i=0;i<9;i++)box(72+10*i,y+7,3,9,1,'#697683');
      });
    }
    function bumper(){
      box(-187,-117,374,73,5,'#141d28',ink,2);
      box(-189,-114,378,5,2,'#788292');
      pair(()=>{
        box(72,-107,109,40,4,steel(-107,40),ink,2);
        lamp(77,-103,25,29,'#d3ddca');lamp(104,-103,40,29);lamp(145,-103,30,29,amber);
        box(177,-106,7,38,1,'#881214');
        box(102,-63,74,44,2,'#11151e',ink,1.5);
        box(122,-40,51,6,1,'#dedadb');
      });
      step(-64);
      box(-60,-116,120,59,4,'#080c14');
      pair(s=>{
        line('M68-111L180-111L182-96',edge(s),1.5);
        aura(123,-90,43,17,'#ff1c463d');
        lamp(154,-60,20,8);
      });
    }
    function ladder(x,top,bottom,w=42){
      box(x,top,w,bottom-top,3,'#00051399');
      for(let y=top+12;y<bottom;y+=22)box(x,y,w,6,2,steel(y,6),ink,1);
      for(const u of [x,x+w-6])box(u,top,7,bottom-top,3,hor(u,u+7,'#4d657d','#f8feff','#425068'),ink,1);
    }
    function louvers(x,y,w,n){
      for(let j=0;j<n;j++){
        const z=y+j*7;
        box(x,z,w,5,2,'#030711');box(x+2,z+4,w-4,1,0,'#9cbbce');
      }
    }
    function cutout(y,w=121){
      box(-w/2,y,w,62,6,ver(y,y+62,'#000308','#263140','#03060a'),ink,1.6);
      box(-w/2-7,y-7,w+14,8,3,steel(y-7,8));
    }
    function van(){
      const em=id==='ambulance',top=em?-365:-341, color=em?red:'#434751';
      base();mirrors(-210);
      if(em)beacon(-395,196);
      const shell='M-183-49Q-192-56-186-157L-174 '+(top+41)+'Q-172 '+top+' -137 '+top+'H137Q172 '+top+' 174 '+(top+41)+'L186-157Q192-56 183-49Q0-36-183-49Z';
      path(shell,gloss(-189,378,c),ink,3);
      const door='M-142-55L-150-165L-141-301Q0-309 141-301L150-165L142-55Z';
      path(door,ver(-302,-55,c,tint(c,.22),c,shade(c,.23)),shade(c,.74),2);
      line('M-159 '+(top+15)+'Q0 '+(top-6)+' 159 '+(top+15),ice);
      if(em){
        box(-171,-352,342,27,11,ver(-352,-325,'#ff7071',red,'#990c2d'));
        pair(()=>{lamp(104,-351,54,23);box(113,-345,32,8,3,'#ffe7ca')});
        box(-83,-352,166,27,6,'#650615');label('救 急',0,-338,21,ice,110);
        box(-186,-175,372,24,1,red);box(-186,-147,372,5,1,'#de192b');
      }
      pane('M-151-186L-143-288Q-142-302-130-302H130Q142-302 143-288L151-186Q151-177 140-177H-140Q-151-177-151-186Z',-303,-177);
      box(-33,-311,66,9,3,'#0d1218');lamp(-29,-310,58,7);
      line('M-100-194h83l28 8',ink,6);oval(13,-186,6,5,'#303843',ink,1);
      if(em){
        label('AMBULANCE',0,-163,15,ice,155);
        for(let i=0;i<3;i++){
          g.save();g.translate(0,-231);g.rotate(i*Math.PI/3);box(-7,-27,14,54,1,'#1a87cc',ice,1);g.restore();
        }
        box(-5,-252,10,42,1,'#1a87cc');
        line('M0-246v30M-4-245q13 4 2 10t4 10',ice,2);
      }else{
        box(-142,-172,284,15,2,steel(-172,15),ink,1);
        label('HIACE',0,-163,12,ink,90);
        box(-183,-70,366,4,1,shade(c,.33));
      }
      pair(s=>{
        box(147,-183,34,114,6,'#241425',ink,2);
        lamp(150,-180,28,44);lamp(150,-136,28,18,'#e5e7e6');
        lamp(150,-118,28,16,amber);lamp(150,-102,28,30);
        line('M180-173L171-283',edge(s),2);
        rivet(116,-75);
      });
      label(em?'救急':'DX',-99,-97,14,shade(c,.86),63);
      box(-167,-57,334,17,4,color);line('M-153-56H153','#bac2cf',2);
      pair(s=>{
        box(103,-52,51,5,2,'#171e28');
        box(120,-51,29,2,1,'#ec503e');
        line('M174-316Q169-319 168-298L174-227',edge(s)+'72',3);
        line('M175-74L176-67L159-65',ice,1.6);
        path('M133-148L143-144V-70L130-62L136-115Z','#13203533');
        line('M144-134V-89',ice,1);
      });
      cutout(-117);
    }
    function patrol(){
      base();mirrors(-174);
      beacon(-307,169);
      path('M-179-42L-188-133L-156-162L-126-250Q-121-277-84-277H84Q121-277 126-250L156-162L188-133L179-42Z',
        gloss(-185,370,c),ink,3);
      pane('M-138-170L-112-249Q-109-261-91-261Q0-267 91-261Q109-261 112-249L138-170Q-2-165-138-170Z',-262,-168);
      line('M-105-271Q0-281 105-271',ice,2);
      line('M-123-251L-149-168M123-251L149-168',ink);
      path('M-155-164Q0-158 155-164L183-141Q0-145-183-141Z',ver(-164,-142,shade(c,.56),c,tint(c,.75)));
      box(-187,-139,374,34,6,gloss(-184,368,c),ink,2);
      path('M-187-118Q0-104 187-118L189-68Q189-27 167-26Q0-20-167-26Q-189-27-189-68Z',
        ver(-112,-25,'#121622','#333840','#080a0e','#1f2832','#010207'),ink,3);
      box(-182,-116,364,9,3,'#040816');
      pair(s=>{
        path('M62-117L183-125L182-88L74-88Z',ver(-125,-88,'#350320','#f91933','#bd0320','#e8181c','#650b19'),ink,2);
        line('M72-108L179-116L171-100H85','#ff7264',4);
        line('M76-111L178-119','#ffe5d2',2);
        box(78,-93,98,7,1,steel(-93,7));
        box(81,-92,39,3,1,ice);aura(139,-106,71,30,'#ff173979');
        line('M184-86L177-55L166-35',edge(s));
        box(114,-44,49,5,2,red);
        box(83,-278,3,2,1,ink);line('M84-278L96-305',ink);
      });
      label('大阪府警察',0,-129,17,'#0b1530',134);
      label('P O L I C E',0,-42,21,ice,170);
      cutout(-115,116);
    }
    function cargo(){
      const fire=id==='fire',top=fire?-362:-398;
      base(true);mirrors(top+118);
      if(fire)beacon(-393,198);
      box(-187,top,374,-top-108,10,gloss(-187,374,c),ink,3);
      box(-187,top,374,9,4,steel(top,9));
      if(fire){
        pair(()=>{
          box(114,-400,56,36,5,gloss(114,56,'#af0f24'),ink,3);
          lamp(119,-395,46,22);aura(142,-387,55,18,'#ff042891');
          lamp(155,-324,25,22,'#ecdcac');
          box(147,-297,28,164,3,shade(c,.18),ink,1.7);
          for(let i=0;i<3;i++)oval(161,-272+i*42,12,12,steel(-284+i*42,24),ink,2);
        });
        box(-129,-330,258,195,6,'#17202c',ink,3);
        for(let y=-326;y<-146;y+=10)box(-124,y,248,9,1,ver(y,y+9,'#e6edf9','#99aabd','#58606e'));
        box(-114,-239,228,38,2,'#a50920');
        for(let y=-238;y<-201;y+=9)line('M-114 '+y+'h228','#581421');
        label('消   防',0,-220,28,ice,115);
        box(-35,-164,70,12,4,'#19212d',ice,2);
        ladder(81,-391,-117,47);
        for(const u of [-133,-72,-11]){
          box(u,-355,51,13,3,'#526575',ink,2);box(u+2,-352,43,6,2,ice);
        }
      }else{
        for(const x of [-177,2]){
          const m=x+88;
          box(x,-384,175,252,4,gloss(x,175,c),'#37434f',2);
          box(x+9,-370,156,215,1,shade(c,.08),tint(c,.43),1);
          for(let y=-363;y<-155;y+=22)rivet(m,y,1.7);
          for(const u of [m-31,m+31]){
            box(u-5,-383,11,250,3,hor(u-5,u+6,'#485461',ice,'#465666'),ink,1);
            for(const z of [-377,-253,-193,-146])box(u-10,z,21,12,2,steel(z,12),ink,1.3);
            box(u-25,-195,48,6,2,'#273647',ice,1);
          }
          for(let i=0;i<3;i++)box(x+6+i*55,-149,44,9,1,i%2?'#fdf6e7':'#e51922');
        }
        pair(()=>{
          lamp(133,-397,33,10,amber);
          for(let y=-355;y<-177;y+=70)box(151,y,32,13,2,steel(y,13),ink,1);
        });
      }
      bumper();
    }
    function cab(y){
      mirrors(y+14);
      box(-161,y,322,118,15,gloss(-161,322,c),ink,3);
      line('M-145 '+(y+6)+'h290',ice,2);
      box(-146,y+18,292,65,6,ver(y+18,y+83,'#4d6471','#111b26'),ink,3);
      pair(()=>{lamp(122,y+6,20,8,amber);box(152,y+10,11,115,3,steel(y+10,115))});
    }
    function tanker(){
      base(true);cab(-322);
      box(-120,-390,240,28,8,steel(-390,28),ink,2);
      box(-164,-370,328,252,105,hor(-164,164,'#46505c','#fbf5ea','#344055','#bcc4d4','#364454'),ink,3);
      box(-156,-363,312,238,105,grad(-100,-368,-68,-120,'#dce5eb','#8198a9','#dcebf0','#676e74','#242936','#bfc9d2','#41485e'),ink,1);
      g.save();box(-154,-360,308,233,102);g.clip();
      path('M-183-338Q0-378 183-338V-282Q0-308-183-282Z','#deedff72');
      path('M-181-318Q0-364 181-318V-308Q0-338-181-308Z',ice);
      path('M-171-258Q0-283 171-258V-212Q0-224-171-212Z',gloss(-170,340,c));
      line('M-171-206Q0-219 171-206',c,6);
      pair(()=>path('M124-341Q178-260 121-158L109-161Q142-251 114-342Z','#fcffff5e'));
      g.restore();
      box(-32,-258,64,58,5,ink,'#fff18b',3);label('危',0,-230,39,'#ffe31a',53);
      ladder(56,-383,-125,43);
      box(-149,-157,298,30,5,'#121e29',ink,2);
      for(let i=0;i<5;i++){
        const x=-112+i*56;
        oval(x,-143,14,14,steel(-157,28),ink,2);
        oval(x,-143,9,9,i===2?c:'#273440',ink,2);
      }
      bumper();
    }
    function dump(){
      base(true);cab(-352);
      path('M-194-359L-164-366H164L194-359L179-118H-179Z',gloss(-194,388,c),ink,3);
      for(let i=0;i<4;i++){
        const x=-174+88*i;
        box(x,-331,83,174,3,ver(-330,-156,shade(c,.71),c,shade(c,.14)),ink,2);
        path('M'+x+'-330l12 12v139l-12 20Z',shade(c,.54));
        path('M'+x+'-160l12-15h57l11 15Z',tint(c,.44));
        line('M'+(x+68)+'-321v144',tint(c,.37),3);
      }
      box(-191,-358,382,26,3,steel(-358,26),ink,2);
      box(-184,-154,368,36,2,ver(-154,-118,tint(c,.44),c,shade(c,.42)),ink,2);
      for(const u of [-181,-91,-6,80,167]){
        box(u,-337,14,183,2,gloss(u,14,c),ink,1);
        box(u-6,-155,26,28,3,steel(-155,28),ink,2);rivet(u+7,-141,5);
      }
      pair(()=>{
        box(152,-358,40,39,5,gloss(152,40,c),ink,2);rivet(173,-338,8);
        box(165,-307,16,135,1,steel(-307,135));lamp(164,-197,17,25);
        chevrons(20,-144,50,12);
      });
      bumper();
    }
    function concrete(){
      base(true);cab(-325);
      // Rim, fluted drum and the turned discharge chute.
      box(-117,-393,213,46,9,steel(-393,46),ink,2);
      oval(0,-245,146,142,gloss(-146,292,c),ink,3);
      for(let i=0;i<8;i++){
        g.save();g.translate(0,-245);g.rotate(i*Math.PI/4);
        path('M-18-140Q42-114 49-50L22-40Q36-100-59-128Z',i%2?ice:'#c5d0d9');
        g.restore();
      }
      oval(0,-245,126,122,null,'#03112344',9);
      oval(0,-245,108,105,steel(-351,209),ink,3);
      oval(0,-245,98,96,gloss(-100,200,c),ink,2);
      oval(0,-245,76,74,ver(-319,-169,'#030910','#333f4a'),steel(-319,150),8);
      ladder(120,-356,-116,39);
      path('M-89-389H89L41-304H-41Z',gloss(-89,178,c),ink,4);
      line('M-86-385H87',ice,4);
      pair(()=>line('M38-364L89-194',silver,10));
      path('M-86-274H86L25-174H-25Z',gloss(-86,172,'#8ca4b0'),ink,4);
      path('M-78-268H78L18-179H-18Z',ver(-268,-179,'#4f5458','#11192b','#657887'));
      oval(0,-170,36,18,steel(-188,36),ink,2);
      path('M-4-191L-149-156L-137-115L8-152Z',steel(-188,68),ink,3);
      line('M-2-178L-138-142',c,16);
      bumper();
    }
    function garbage(){
      base(true);cab(-332);
      box(-174,-385,348,248,46,gloss(-174,348,c),ink,3);
      box(-142,-374,284,35,13,gloss(-142,284,c),ink,2);
      lamp(-39,-370,78,10);
      pair(()=>{
        lamp(97,-368,32,20,amber);box(149,-330,26,128,11,steel(-330,128),ink,2);
        line('M161-310V-222',ink,6);rivet(161,-318,5);rivet(161,-222,5);
      });
      path('M-139-145L-135-301Q-134-327-114-327H114Q134-327 135-301L139-145Z',
        ver(-327,-145,'#03121c','#273445','#070a11'),ink,4);
      box(-127,-318,254,68,21,steel(-318,68),ink,4);
      pair(()=>{
        box(96,-317,24,126,6,gloss(96,24,c),ink,2);
        for(const y of [-302,-205])rivet(108,y,8);
      });
      path('M-63-263L-90-221L-65-221L-30-263Z M-57-219L-25-267H9L-22-219Z',tint(c,.49));
      path('M-145-172L-132-210L-90-187H90L132-210L145-172Z',steel(-210,38),ink,3);
      box(-174,-174,348,51,5,gloss(-174,348,c),ink,3);
      chevrons(-145,-165,290,24);
      pair(()=>{box(126,-193,13,74,5,silver,ink,2);lamp(151,-169,16,38)});
      bumper();
    }
    function digger(){
      // Tracked running gear, cab offset to the left, stowed boom on the right.
      box(-148,-113,296,76,8,steel(-113,76),ink,4);
      pair(()=>{
        tire(88,100,-126);
        for(let i=-105;i<-8;i+=13){
          box(87,i,104,11,3,steel(i,13),ink,2);box(95,i,88,6,2,'#111821');
          rivet(98,i+3);rivet(179,i+3);
        }
        box(73,-209,107,82,3,gloss(73,107,c),ink,3);
      });
      path('M-76-193L27-385Q31-399 55-398L89-388L148-193Z',gloss(-75,223,c),ink,4);
      line('M56-382L124-186','#13191f',28);line('M55-380L123-183',c,19);
      for(const [x,y,r] of [[54,-378,18],[80,-307,12]]){
        oval(x,y,r,r,steel(y-r,r*2),ink,3);rivet(x,y,r*.55);
      }
      line('M59-385Q86-414 112-343L154-213',ink,6);
      line('M108-324L146-233',silver,14);line('M104-324L141-233',ice,2);
      box(-165,-350,154,188,13,'#28323d',ink,4);
      pane('M-157-241L-150-330H-31V-241Z',-330,-241);
      box(-165,-351,156,12,4,gloss(-165,156,c),ink,3);
      box(-137,-376,27,24,5,amber,ink,3);aura(-126,-365,51,27,'#ffc53c99');
      box(152,-296,15,109,3,steel(-296,109),ink,3);
      path('M-186-149V-208Q-188-234-153-235H140Q188-235 186-194V-149L169-130H-168Z',gloss(-186,372,c),ink,4);
      line('M-166-222H162',tint(c,.45),3);
      box(-121,-207,242,62,10,'#101923',ink,2);
      label('EX   320',0,-176,33,ice,171);
      pair(()=>{lamp(137,-200,37,21);chevrons(131,-168,47,14)});
      cutout(-118);
    }
    function crane(){
      base(true);cab(-304);
      box(-158,-328,316,183,12,gloss(-158,316,c),ink,4);
      pane('M68-319H143V-234H68Z',-319,-234);
      louvers(-145,-313,78,10);
      box(-66,-376,132,177,9,gloss(-66,132,c),ink,4);
      box(-54,-403,108,127,10,steel(-403,127),ink,3);
      box(-47,-399,94,116,6,'#19212f',ink,2);
      for(let x=-39;x<44;x+=19){
        box(x,-396,10,94,2,gloss(x,10,'#73818d'),ink,2);
        line('M'+(x+5)+'-373V-215','#080913',4);
        line('M'+(x+3)+'-373V-215','#abc6cc',1);
      }
      box(-140,-214,280,84,9,gloss(-140,280,c),ink,2);
      chevrons(-131,-201,262,39);
      box(-56,-264,112,65,9,gloss(-56,112,c),ink,3);
      chevrons(-50,-253,100,39,red,ice);
      rivet(0,-220,9);
      line('M0-207v23Q-7-160-18-156Q-43-151-42-176',ink,12);
      pair(()=>{
        box(155,-209,44,83,7,gloss(155,44,c),ink,2);
        oval(176,-146,19,14,steel(-160,28),ink,3);
        lamp(122,-337,27,15,amber);
      });
      bumper();
    }
    function tow(){
      base(true);cab(-307);
      beacon(-342,182,amber);
      box(-184,-223,368,102,7,gloss(-184,368,c),ink,2);
      box(-156,-218,312,62,5,'#313d48',ink,2);
      pair(()=>{
        line('M17-156L99-295',ink,45);line('M17-156L99-295',c,36);
        line('M53-213L99-294',tint(c,.64),6);
        box(79,-298,72,153,9,gloss(79,72,'#565f67'),ink,3);
        for(let i=0;i<5;i++)box(88,-290+26*i,54,17,4,ink,'#a7b8c4',1);
        chevrons(80,-156,72,23,red,ice);
      });
      box(-35,-302,70,159,5,gloss(-35,70,c),ink,3);
      box(-26,-287,52,85,4,'#283443');
      for(let i=0;i<10;i++)box(-22,-279+7*i,44,5,2,steel(-279+7*i,6));
      box(-8,-247,16,87,4,gloss(-8,16,'#a0adb8'),ink,2);
      oval(0,-156,18,18,steel(-174,36),ink,2);
      line('M-97-205H97',ink,14);
      pair(()=>lamp(156,-202,22,32,amber));
      bumper();
    }
    function coach(){
      const town=id==='bus',roof=town?-372:-391,paint=town?'#eeeee8':c;
      base(true);mirrors(-310);
      box(-114,-H+1,228,44,15,steel(-H,45),ink,2);
      louvers(-84,-H+6,168,2);
      box(-187,roof,374,-roof-35,27,gloss(-187,374,paint),ink,3);
      box(-171,roof+8,342,181,19,'#101720',ink,3);
      const top=roof+21,bot=town?-212:-228;
      pane('M-154 '+bot+'V'+top+'H154V'+bot+'Z',top,bot);
      if(town){
        box(-117,-359,234,45,5,'#0a0c0f','#39414e',2);
        label('88　大阪駅前',0,-336,28,'#ffb444',219);
        box(-181,-192,362,49,1,c);
        box(-181,-138,362,7,1,c);
        label('CITY  BUS',0,-166,20,ice,137);
        louvers(-134,-129,69,9);louvers(65,-129,69,9);
      }else{
        box(-99,-369,198,31,5,'#0d151f');
        label('OSAKA  EXPRESS',0,-353,19,ice,166);
        path('M-183-215Q-44-127 182-188V-125Q-62-70-183-180Z',ice);
        path('M-182-172Q-95-94 177-127Q-53-69-182-148Z','#ffb954');
        louvers(-101,-194,202,7);
      }
      pair(()=>{
        lamp(115,roof+2,39,9,amber);
        box(143,-196,35,126,10,'#230921',ink,3);
        lamp(147,-191,27,46);
        lamp(147,-143,27,25,amber);
        lamp(147,-116,27,18,'#ceede9');lamp(147,-96,27,22);
      });
      pair(s=>{
        line('M173-153L178-159L177-299L174-318',edge(s)+'c3',2);
        box(154,-61,16,10,3,'#161d23');
      });
      box(-172,-59,344,19,5,steel(-59,19),ink,2);
      box(-124,-50,248,6,1,'#0e151b');
      cutout(-117);
    }
    g.save();g.lineCap='round';g.lineJoin='round';
    try {
      switch(id){
        case 'hiace':case 'ambulance':van();break;
        case 'patrol':patrol();break;
        case 'fire':case 'delivery':cargo();break;
        case 'excavator':digger();break;
        case 'tanker':tanker();break;
        case 'dump':dump();break;
        case 'crane':crane();break;
        case 'concrete':concrete();break;
        case 'garbage':garbage();break;
        case 'bus':case 'highwaybus':coach();break;
        case 'tow':tow();break;
      }
    } finally {g.restore()}
  }
  window.TNServiceCars={draw,height};
})();
