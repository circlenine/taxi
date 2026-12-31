// 水都ライン · a three-lane riverside sprint. The town supplies the play clock.
(function(w){
 'use strict';
 const {round,min,max,abs,sin,cos,floor,PI}=Math;
 const WIDTH=384,H=86,LANE=94,CAR=190,SECONDS=45;
 const ink='#121834',cream='#fff5cb',mint='#72ffe1',gold='#ffca45';
 const clamp=(n,a,b)=>min(b,max(a,n));
 function create({hour=19,level=1,best=0,random=Math.random,done=()=>{}}={}){
   const goal=42+min(18,max(0,floor(level)-1));
   const night=hour<5||hour>=19,twilight=!night&&(hour<8||hour>=16);
   const tint=(d,e,n)=>night?n:twilight?e:d;
   const sky=[tint('#367bc6','#4d4197','#0b1539'),tint('#86dffa','#ff8979','#453994'),tint('#feeab4','#ffdd97','#e47398')];
   const road=tint('#566279','#584b68','#393961');
   let mode='title',elapsed=0,distance=0,coins=0,combo=0,longest=0,gas=0,boost=0,crash=0;
   let lane=0,x=0,nextLane=0,count=0,left=0,from=0,next=60,lastTime=0;
   let rows=[],particles=[],feedback='',display=0,signal=0;
   function feed(){
     while(next-distance<330){
       if(!left){
         from=nextLane;
         nextLane=from===0?(random()<.5?-1:1):0;
         // The middle lane is a brief crossing, not a way to win while idle.
         left=nextLane===0?1+floor(random()*2):3+floor(random()*2);
       }
       const first=++count;
       rows.push({at:next,lane:nextLane,rare:first%8===0,
         cone:left===1&&first>3?from:null});
       next+=25;left--;
     }
   }
   function start(){
     mode='play';feed()
   }
   function finish(){
     if(mode==='closed')return;
     const complete=mode==='finish';
     mode='closed';done({coins:complete?coins:0,won:complete&&coins>=goal})
   }
   function steer(dir){
     if(mode==='play'&&Number.isFinite(dir)){
       lane=clamp(lane+Math.sign(dir),-1,1);signal=.25
     }
   }
   function tap(tx,ty){
     if(!Number.isFinite(tx)||!Number.isFinite(ty)||tx<0||tx>=WIDTH||ty<0||ty>=216)return;
     if(mode==='title'&&tx>=100&&tx<=284&&ty>=7&&ty<97){start();return}
     if(mode!=='play')return;
     // The two HUD chips are deliberately outside the road controls.
     if(ty<49){
       if(tx>269)choose('boost');
       else if(tx>=130&&tx<=254)choose('pause');
       return
     }
     if(ty>=166&&tx>=142&&tx<=242){lane=0;signal=.25;return}
     steer(tx<192?-1:1)
   }
   function choices(){
     const buttons=(...pairs)=>pairs.map(([id,label])=>({id,label}));
     switch(mode){
       case 'title':return [{id:'start',label:'スタート',hint:true},{id:'exit',label:'街へ戻る'}];
       case 'play':{
         const dir=rows[0]?.lane-lane;
         const pad=buttons(['left','◀ 左へ'],['boost',gas===5?'加速！':boost>0?'加速中':'加速 '+gas+'/5'],['right','右へ ▶'],['pause','一時停止']);
         pad[0].hint=dir<0;pad[2].hint=dir>0;pad[1].hint=gas===5;
         return pad
       }
       case 'pause':return buttons(['resume','つづける'],['exit','リタイア']);
       case 'finish':return buttons(['exit','街へ戻る']);
       default:return []
     }
   }
   function notice(text,time=.72){feedback=text;display=time}
   function choose(id){
     if(mode==='play'){
       if(id==='left'||id==='right')steer(id==='left'?-1:1);
       if(id==='pause')mode='pause';
       if(id==='boost'){
         if(gas===5){boost=3.5;gas=crash=0;notice('磁石ターボ！')}
         else if(!boost)notice('あと'+(5-gas)+'枚で加速')
       }
     }else if(mode==='pause'&&id==='resume')mode='play';
     else if(mode==='title'&&id==='start')start();
     else if((mode==='finish'||mode==='pause'||mode==='title')&&id==='exit')finish()
   }
   function burst(hit){
     for(let i=0;i<15;i++){
       const a=i*2.4,v=24+(i*17)%68;
       particles.push({x:192+x*LANE,y:CAR-22,vx:v*sin(a),vy:-42+v*cos(a),t:0,color:hit?'#ff7f68':[gold,mint,cream][i%3]})
     }
   }
   function collect(row){
     if(abs(x-row.lane)<(boost?1.52:.52)){
       combo++;longest=max(longest,combo);
       const amount=row.rare?3:1;
       coins+=amount;
       if(!boost)gas=min(5,gas+amount);
       burst(false);
       if(combo%5===0)notice(combo+' 連続！');
       else if(row.rare)notice('虹コイン ＋3');
     }else{
       combo=0;
       if(!boost&&row.cone!==null&&abs(x-row.cone)<.5){
         crash=1.35;burst(true);notice('減速！')
       }
     }
   }
   function advance(dt){
     elapsed+=dt;
     boost=max(0,boost-dt);display=max(0,display-dt);crash=max(0,crash-dt);signal=max(0,signal-dt);
     x+=clamp(lane-x,-5.8*dt,5.8*dt);
     distance+=dt*(36+elapsed*.21)*(boost?1.36:crash?.55:1);
     for(const p of particles){p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=230*dt;p.t+=dt}
     particles=particles.filter(p=>p.t<.48);
     feed();
     while(rows.length&&distance>=rows[0].at)collect(rows.shift())
   }
   function step(dt){
     if(!Number.isFinite(dt)||dt<=0||mode!=='play')return;
     let t=min(dt,SECONDS-elapsed);
     // Resolve every crossing even if the browser paints only a few frames.
     while(t>1e-9){const n=min(t,1/60);advance(n);t-=n}
     if(elapsed>=SECONDS-1e-8){elapsed=SECONDS;mode='finish'}
   }
   function state(){
     const row=rows[0];
     return {mode,coins,goal,seconds:SECONDS-elapsed,combo,gas,boost,crash,lane,x,
       next:row?{lane:row.lane,cone:row.cone,z:row.at-distance}:null}
   }

   function draw(c,t){
     const clock=mode==='pause'?lastTime:(lastTime=t*.001);
     const scroll=mode==='title'?clock*12:distance;
     const bend=46*sin(scroll*.009)+13*sin(scroll*.024);
     const center=p=>192+bend*(1-p)*(1-p);
     const glint=sin(clock*5);
     c.save();c.imageSmoothingEnabled=false;
     function box(x,y,a,b,col){
       c.fillStyle=col;c.fillRect(round(x),round(y),round(a),round(b))
     }
     function dash(x,y,X,Y,color,width=1){
       const steps=max(1,round(max(abs(x-X),abs(y-Y))));
       c.fillStyle=color;
       for(let i=0;i<=steps;i++)c.fillRect(round(x+(X-x)*i/steps),round(y+(Y-y)*i/steps),width,width)
     }
     function disc(x,y,r,h,color){
       h=max(1,round(h));
       for(let j=-h;j<=h;j++){
         const a=round(r*Math.sqrt(1-j*j/((h+.2)*(h+.2))));
         box(x-a,y+j,1+a*2,1,color)
       }
     }
     function label(str,x,y,size,color=cream,align='center'){
       c.font='900 '+size+'px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
       c.textAlign=align;c.textBaseline='middle';
       c.fillStyle=ink;c.fillText(str,round(x)+1,round(y)+1);
       c.fillStyle=color;c.fillText(str,round(x),round(y))
     }
     function sparkle(x,y,color,r){
       box(x-r,y,2*r+1,1,color);box(x,y-r,1,2*r+1,color)
     }
     function panel(x,y,width,height,accent){
       box(x+3,y,width-6,height,ink);box(x,y+3,width,height-6,ink);
       box(x+2,y+2,width-4,height-4,'#24284b');box(x+4,y+2,width-8,1,'#666087');
       box(x+4,y+height-3,width-8,2,accent)
     }
     function bank(){
       const skyFill=c.createLinearGradient(0,0,0,H);
       sky.forEach((color,i)=>skyFill.addColorStop(i*.5,color));
       box(0,0,WIDTH,H,skyFill);
       if(night){
         for(let i=0;i<56;i++){const a=(i*277)%384,b=(i*137)%63;
           if(i%8===0)sparkle(a,b,cream,1);else box(a,b,1,1,i%4?'#a19fdd':cream)}
       }
       const sx=178+bend*.36,sy=twilight?54:39;
       for(let i=1;i<4;i++)disc(sx,sy,13+i*5,13+i*5,night?'#cfdcff0c':'#ffeda719');
       disc(sx,sy,13,13,night?'#ffece4':'#fff7b1');
       if(night)disc(sx-4,sy-5,11,11,'#282363');
       for(let i=0;i<10;i++){
         const cx=(i*93+clock*1.8)%460-35,cy=28+i*4%29;
         box(cx,cy,14+(i*7)%37,2,night?'#f5b1ff20':'#fff1ca70');
         box(cx+6,cy-2,9,2,night?'#e996ff26':'#fff7ee50')
       }
       const drift=round(bend*.25);
       for(let layer=0;layer<=1;layer++){
         for(let i=-2;i<36;i++){
           const n=abs(i*135+layer*15);
           const bx=i*12+drift-layer*4,by=55+n%23+layer*8;
           const col=layer?tint('#3f6083','#493961','#26234f'):tint('#729ec4','#9e6389','#584782');
           box(bx,by,10,H-by,col);box(bx+3,by-3,4,3,col);
           box(bx,by,1,H-by,layer?'#171c494a':'#ffc9ba45');
           for(let j=by+3;j<H-1;j+=4){
             const lit=(j+n)%3;
             box(bx+2,j,lit?2:6,1,lit?mint:'#ffe396');
             if(lit)box(bx+6,j,2,1,j%2?'#b592bc':'#fff6bd')
           }
         }
       }
       // A stepped observation tower and a turning harbour wheel.
       const bx=92+drift;
       box(bx-1,21,2,55,'#222348');box(bx,24,1,35,'#f8ad67');
       box(bx-1,21,2,2,'#ff475a');
       for(const sign of [-1,1]){
         dash(bx,29,bx+sign*10,83,ink,3);
         dash(bx+1,28,bx+sign*10+1,82,gold);
         dash(bx+sign*4,60,bx-sign*9,78,'#ff9956',2)
       }
       for(const [y,width] of [[34,6],[39,11],[49,9],[56,6],[64,8]]){
         box(bx-width,y,width*2+2,5,ink);box(bx-width+1,y+1,width*2,2,y===39?mint:gold)
       }
       box(bx-8,44,18,5,'#ce4978');
       for(let i=0;i<4;i++)box(bx-6+i*4,44,2,4,cream);
       const wx=300+drift;
       dash(wx,57,wx-13,84,ink,3);dash(wx,57,wx+13,84,ink,3);
       for(let i=0;i<14;i++){
         const a=i*PI/7+clock*.16,b=a+PI/7,px=wx+24*cos(a),py=54+24*sin(a);
         dash(wx,54,px,py,'#706aab');dash(px,py,wx+24*cos(b),54+24*sin(b),cream);
         box(px-2,py-1,5,4,ink);box(px-1,py,3,2,[gold,mint,'#f388b4'][i%3])
       }
       disc(wx,54,3,3,cream);
       const water=c.createLinearGradient(0,H,0,216);
       water.addColorStop(0,tint('#418fbd','#a35c7b','#342c63'));
       water.addColorStop(1,tint('#185787','#373661','#131739'));
       box(0,H,WIDTH,216-H,water);
       for(let i=0;i<270;i++){
         const a=i*67%384,b=H+1+floor((i*19%111)**2/100);
         box(a+2*sin(i+clock*3),b,1+i%10,1,['#e3adff62','#f6cd9285','#6fc7fa7a'][i%3])
       }
     }
     function route(){
       for(let y=H;y<216;y++){
         const p=(y-H)/(CAR-H),r=max(1,round(p*145)),cx=round(center(p));
         const z=50/max(.001,p)-50+scroll,n=floor(z/6);
         box(cx-r,y,2*r,1,n%2?road:tint('#535e75','#564864','#35365c'));
         const marks=n%2===0?cream:'#e05067';
         for(const side of [-1,1]){
           const width=max(1,round(14*p));
           const edge=cx+side*r;
           box(side<0?edge:edge-width,y,width,1,marks);
           box(edge-side*width*1.5,y,max(1,round(2*p)),1,night?'#ff85bf':'#ffe494');
           if(z%18<9)box(cx+side*p*47-p*2,y,max(1,4*p),1,'#dcd8e7');
           for(let i=0;i<2;i++)box(cx+side*p*(81+26*i),y,max(1,5*p),1,'#110f2418')
         }
       }
       for(const side of [-1,1]){
         for(let j=0;j<4;j++){
           const p=j*.33,q=p+.33;
           for(const [y,color,th] of [[0,ink,3],[-12,'#1c2748',3],[-13,mint,1]]){
             dash(center(p)+side*146*p,H+(104+y)*p,center(q)+side*146*q,H+(104+y)*q,color,th)
           }
         }
       }
       for(let i=12;i>=0;i--){
         const z=i*26-scroll%26;if(z< -13)continue;
         const p=50/(50+z),cx=center(p),py=H+104*p;
         for(const side of [-1,1]){
           const sx=cx+side*146*p;
           box(sx-2*p,py-15*p,max(1,p*5),p*15,ink);
           box(sx-p,py-15*p,max(1,p*2),p*10,'#899ec1');
           if((i+floor(scroll/26))%2===0){
             const top=py-134*p;
             box(sx,top,max(1,4*p),135*p,ink);
             box(sx,top,max(1,p),132*p,'#81cbd4');
             dash(sx,top,sx-side*24*p,top-13*p,ink,max(1,round(p*4)));
             const bulb=sx-side*24*p;
             box(bulb-10*p,top-14*p,max(2,p*22),max(2,5*p),ink);
             box(bulb-8*p,top-12*p,max(1,18*p),max(1,p*3),cream);
             if(night)disc(bulb,top-10*p,p*16,p*8,'#fff9ae28');
           }else if(p>.28){
             box(sx-10*p,py-28*p,21*p,16*p,ink);
             box(sx-8*p,py-26*p,17*p,12*p,gold);
             const sign=bend>0?1:-1;
             for(const k of [-1,1])dash(sx-3*sign*p,py-21*p+4*k*p,sx+2*sign*p,py-21*p,ink,max(1,round(3*p)))
           }
         }
       }
     }
     function token(a,b,r,rare,angle){
       const w=max(2,round(r*(.32+.68*abs(cos(angle)))));
       disc(a,b,w+2,r+2,ink);
       disc(a,b,w+1,r+1,rare?'#c16aff':'#c96822');
       disc(a,b-1,w,r,rare?mint:'#fff293');
       disc(a,b-1,w*.76,r*.76,rare?'#287aba':'#ffae23');
       if(r>=5){
         box(a-1,b-r*.56,2,r,'#fffbcc');box(a-2,b-2,3,2,cream);
         sparkle(a-w*.57,b-r*.7,'#fff',rare?3:1)
       }
     }
     function object(row){
       const z=row.at-scroll;
       if(z<0||z>260)return;
       const p=50/(50+z),py=H+104*p,cx=center(p),a=cx+row.lane*LANE*p;
       if(row.cone!==null){
         const bx=cx+row.cone*LANE*p;
         disc(bx,py,24*p,5*p,'#141228b3');
         box(bx-20*p,py-6*p,40*p,7*p,ink);
         for(const [j,width,color] of [[0,16,'#e1353e'],[1,12,cream],[2,9,'#ff6936'],[3,6,cream],[4,3,'#ff5439']]){
           box(bx-(width+2)*p,py-(10+j*6)*p,2*(width+2)*p,7*p+1,ink);
           box(bx-width*p,py-(9+j*6)*p,2*width*p,6*p,color)
         }
       }
       disc(a,py,16*p,4*p,'#14122899');
       const cy=py-p*(26+3*sin(clock*5+row.at));
       token(a,cy,round(p*(row.rare?19:15)),row.rare,clock*4.3+row.at);
       if(row.rare)for(let j=0;j<4;j++)sparkle(a+p*23*sin(j*PI/2+clock),cy+p*23*cos(j*PI/2+clock),mint,2)
     }
     function taxi(){
       const dx=round(192+LANE*x),dy=CAR+(crash>1.02?round(3*sin(clock*92)):0),tilt=round((lane-x)*5);
       disc(dx,dy,35,6,'#100f2590');
       if(boost){
         for(let i=0;i<17;i++){
           const p=.4+((clock*2+i*.17)%1)*.9,s=(i%2?1:-1)*(73+i*5);
           dash(center(p)+s*p,H+p*104,center(p+.15)+s*(p+.15),H+(p+.15)*104,'#86fff9ae')
         }
       }
       // Centre-mounted lantern, wraparound rear glass, two-tone cab and mud flaps.
       function r(a,b,d,e,color){box(dx+a,dy+b,d,e,color)}
       for(const s of [-1,1]){
         const ax=s*21;
         r(ax-6,-14,12,16,ink);r(ax-4,-14,2,14,'#3a3a5b');
         r(ax-5,-2,10,6,'#fe555749');
         r(ax-3,-2,6,11,'#ff472937');
         r(s*31-4,-25,8,5,ink);r(s*31-3,-25,6,2,mint)
       }
       r(-22+tilt,-40,44,8,ink);r(-24+tilt,-36,48,10,ink);
       r(-26+tilt,-31,52,10,ink);r(-28+tilt,-26,56,6,ink);
       r(-20+tilt,-38,40,3,'#8ba9bd');r(-19+tilt,-35,38,10,'#364468');
       r(-21+tilt,-32,42,9,'#314c76');r(-22+tilt,-28,44,6,'#486790');
       for(let j=0;j<9;j++)r(-17+j+tilt,-34+j,6,1,'#91bed348');
       r(-9+tilt,-45,18,6,ink);r(-7+tilt,-46,14,1,ink);
       r(-7+tilt,-44,14,4,gold);r(-5+tilt,-44,10,2,cream);
       r(-31,-22,62,18,ink);r(-28,-24,56,4,ink);
       r(-27,-22,54,2,'#7688ae');r(-29,-19,58,9,'#293356');r(-28,-10,56,2,mint);
       r(-29,-7,58,2,'#40496b');
       for(const s of [-1,1]){
         const ax=s*20;
         r(ax-8,-18,16,7,'#7e1c49');r(ax-7,-18,14,5,'#ff384a');
         r(ax-7,-17,14,2,'#ffb297');r(ax-2,-18,2,5,'#ae2150');
         r(ax-5,-5,10,4,ink);r(ax-4,-4,8,2,'#899fb1');
         if(boost){
           const len=round(13+6*sin(clock*43+s));
           r(ax-4,-3,8,len,mint);r(ax-2,-3,4,len-3,cream);r(ax-2,len-2,3,5,'#3de8ff')
         }
       }
       r(-8,-15,16,10,ink);r(-7,-14,14,7,'#176463');
       r(-5,-12,2,3,cream);r(-1,-12,2,3,cream);r(3,-12,2,3,cream);
       r(-4,-23,8,2,crash?'#ff4444':'#be4964')
     }
     bank();route();
     if(mode==='title'){
       for(let j=5;j>=0;j--)object({at:scroll+21+j*29,lane:j%3-1,cone:null,rare:j===1});
     }else for(let i=rows.length-1;i>=0;i--)object(rows[i]);
     taxi();
     for(const p of particles)sparkle(p.x,p.y,p.color,p.t<.22?2:1);
     if(mode==='title'){
       panel(101,6,182,84,gold);
       label('水 都 ラ イ ン',192,24,21,cream);
       label('45秒で '+goal+' 枚集めよう',192,47,15,gold);
       box(126,60,132,21,'#165657');label('▶ スタート',192,71,15,mint);
       panel(12,131,132,72,mint);panel(240,131,132,72,gold);
       label('左右をタップ',78,151,15);label('車線を移動',78,179,15,mint);
       label('5枚で磁石ターボ',306,151,14);label('ベスト '+best+' 枚',306,179,14,gold)
     }else if(mode==='play'){
       panel(5,5,103,28,gold);token(20,19,7,false,0);
       label(coins+' / '+goal,34,19,16,coins>=goal?mint:cream,'left');
       panel(136,5,112,33,SECONDS-elapsed<=10?'#ff7676':mint);
       box(147,15,4,12,cream);box(154,15,4,12,cream);
       label('残り '+Math.ceil(SECONDS-elapsed)+'秒',201,21,15,SECONDS-elapsed<=10?'#ff9793':cream);
       panel(271,5,108,40,gas===5?gold:mint);
       label(boost?'磁石 '+boost.toFixed(1)+'秒':gas===5?'加速タップ！':'加速 '+gas+' / 5',325,19,14,gas===5?gold:cream);
       if(display>0){panel(126,42,132,27,crash?'#ff6767':gold);label(feedback,192,55,15)}
       if(combo>1)label(combo+' 連続',54,45,14,gold);
       for(let i=0;i<5;i++){
         box(281+i*18,31,16,6,i<gas||boost>i*.7?mint:'#4a4970')
       }
       if(gas===5&&glint>0)sparkle(370,31,cream,3);
       // Show the lane the driver has requested immediately, before the
       // car has completed the move, alongside the next coin's actual lane.
       for(let i=-1;i<=1;i++){
         const u=192+i*LANE,active=i===lane,aim=i===rows[0]?.lane;
         const accent=aim?gold:active?mint:'#8088a0';
         box(u-42,194,84,21,ink);
         box(u-41,195,82,19,active?(signal?'#2f8f8e':'#165657'):'#25294b');
         box(u-42,194,84,2,accent);
         if(aim)token(u-30,205,5,rows[0].rare,0);
         label(['◀ 左','中央','右 ▶'][i+1],u,205,13,active?mint:cream)
       }
     }else{
       box(0,0,384,216,'#0d102657');
       if(mode==='pause'){
         panel(58,48,268,118,mint);label('休憩中',192,74,22,mint);
         label('左右で移動　コーンで減速',192,106,15);
         label('リタイアすると獲得は0枚です',192,136,14,gold)
       }else{
         const win=coins>=goal;
         panel(68,26,248,164,win?gold:mint);
         label(win?'目標クリア！':'ゴール！',192,54,22,win?gold:cream);
         token(128,93,12,true,0);label(coins+' 枚',205,93,26,cream);
         label('最長 '+longest+' 連続　目標 '+goal+' 枚',192,130,15,mint);
         label(coins>best?'自己ベスト更新！':'ベスト '+best+' 枚',192,161,15,gold);
         if(win)for(let i=0;i<16;i++)sparkle(i%2?342+i%5*6:26+i%5*7,(clock*42+i*31)%216,[gold,mint,cream][i%3],2)
       }
     }
     c.restore()
   }
   return {draw,step,steer,tap,choices,choose,state}
 }
 w.TNDriveArcade=Object.freeze({create});
})(window);
