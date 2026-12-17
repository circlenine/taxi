/* TAXINOTE • 夜走
 * A short, solo exhibition race. Distances, route shapes and opponents are
 * fictional. Nothing here reads location, touches the ledger or buys items.
 */
(() => {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;
  const mod = (a,b) => ((a%b)+b)%b;
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const pick = a => a[Math.floor(Math.random()*a.length)];
  const lanes = [-.61,0,.61];
  const colors = ['#ff6869','#58f6d0','#98acff','#ffc663','#f08dff','#80e7ff'];
  const courses = [
    ['道頓堀ネオン','doton','#ff4987','#5bdaff',920,[[7,35],[18,14],[52,20],[77,5],[95,17],[83,34],[57,33],[46,53],[18,50]]],
    ['梅田スカイ','osaka','#30dbfe','#ffb03f',1040,[[6,32],[20,6],[50,15],[73,6],[95,32],[87,52],[61,40],[42,51],[27,34]]],
    ['神戸ベイ','kobe','#49eadf','#f5a6ff',1120,[[9,36],[19,15],[53,14],[81,4],[95,26],[80,47],[40,35],[31,54]]],
    ['新大阪クロス','shinosaka','#a18eff','#5ae9ff',980,[[5,34],[12,12],[33,7],[48,28],[70,10],[94,22],[89,42],[73,50],[50,33],[27,51]]],
    ['北新地ループ','kita-east','#ffb54b','#fe528e',900,[[12,33],[25,7],[53,12],[68,33],[82,13],[95,28],[76,52],[46,39],[25,51]]],
    ['関空ライト','kansai','#56abff','#ff7860',1190,[[5,22],[18,8],[65,13],[92,8],[92,28],[45,28],[22,49],[8,44]]],
    ['心斎橋ナイト','shinsaibashi','#ff71ed','#ffcf62',960,[[6,30],[23,11],[44,18],[62,6],[93,23],[70,37],[81,52],[45,51],[28,32]]],
    ['堺サンセット','sakai','#fe9258','#76f7fc',1030,[[11,38],[26,13],[44,5],[75,15],[93,34],[80,48],[61,32],[36,50]]],
    ['大阪環状ナイト','osaka','#ffc46b','#44eaf1',1440,[[9,17],[28,8],[44,13],[81,6],[93,21],[85,31],[92,43],[71,52],[47,47],[21,54],[7,38],[16,30]]],
    ['天保山ベイ','sakai','#ff8552','#74dfff',1480,[[7,45],[17,17],[33,11],[52,21],[74,6],[94,13],[82,37],[61,45],[41,38],[20,54]]],
    ['生駒ナイト峠','nara','#83caff','#ffe08a',1310,[[7,39],[11,13],[29,7],[35,19],[25,28],[36,34],[56,10],[77,7],[91,18],[68,23],[66,31],[92,41],[73,52],[52,41],[34,51],[16,53]]]
  ];
  const powers = {
    boost:['ブースト','#4bf2ff'],pulse:['音波リング','#f895ff'],meteor:['星の雨','#ff9957'],
    shield:['バリア','#6dffbc'],warp:['ワープ','#bdadff'],magnet:['磁石','#ff8294'],
    jump:['ジャンプ','#ffeb70'],comet:['流星ダッシュ','#9cdaff']
  };
  const laps=2;
  let lastCourse=-1;
  // A closed cubic spline, resampled by arc length. The same world
  // distance drives the map, turn force, car motion and bend rendering.
  function route(){
    const index=mod(lastCourse+1+Math.floor(Math.random()*(courses.length-(lastCourse>=0?1:0))),courses.length);
    lastCourse=index;
    const [name,art,neon,trim,length,knots]=courses[index];
    const poly=[], n=knots.length;
    let sum=0;
    for(let i=0;i<=64*n;i++){
      const k=i>>6, t=i/64-k;
      const point=[0,1].map(j=>{
        const [a,b,c,d]=[k-1,k,k+1,k+2].map(m=>knots[mod(m,n)][j]);
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(-a+3*b-3*c+d)));
      });
      const p={x:point[0],y:point[1]};
      if(i)sum+=Math.hypot(p.x-poly[i-1].x,p.y-poly[i-1].y);
      poly.push({...p,s:sum});
    }
    const points=[],N=640;
    for(let i=0,j=0;i<N;i++){
      const s=i*sum/N;
      while(j<poly.length-2 && poly[j+1].s<s)j++;
      const a=poly[j],b=poly[j+1],p=(s-a.s)/(b.s-a.s||1);
      points.push({x:mix(a.x,b.x,p),y:mix(a.y,b.y,p)});
    }
    for(let i=0;i<N;i++){
      const a=points[mod(i-13,N)],p=points[i],b=points[(i+13)%N];
      p.turn=clamp(Math.sin(Math.atan2(b.y-p.y,b.x-p.x)-Math.atan2(p.y-a.y,p.x-a.x))*1.62,-1,1);
    }
    function at(d){
      const u=mod(d,length)/length*N, a=points[Math.floor(u)%N], b=points[(Math.floor(u)+1)%N], f=u%1;
      return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),turn:mix(a.turn,b.turn,f)};
    }
    const gates=[];
    for(let i=0;i<10;i++){
      const s=length*(.055+i*.1);
      const lane=pick(lanes);
      gates.push({s,lane,kind:i%3===2?'pad':'box'});
      if(i%3!==2)gates.push({s,lane:pick(lanes.filter(x=>x!==lane)),kind:'box'});
      gates.push({s:s+length*.036,lane:pick(lanes),kind:pick(['water','cone','water','pad'])});
    }
    return {name,art,neon,trim,length,points,at,gates,index};
  }
  function specs(actor,driver){
    actor.driver=driver;
    const stat=k=>clamp((Number(driver.stats?.[k])||50)-50,-20,40)/40;
    actor.engine=stat('speed');
    actor.grip=stat('balance');
    actor.force=stat('power');
    actor.tune=Math.max(0,(actor.engine+actor.grip+actor.force)/3);
  }
  function race(settings,goal){
    const course=route(), length=course.length;
    const cars=settings.drivers.map((d,i)=>{const car={}; specs(car,d);return Object.assign(car,{
      color:colors[i%6],me:d.id===settings.userId,pos:0,v:23,x:0,dx:0,lane:0,think:0,grit:0,
      boost:0,shield:0,spin:0,jump:0,magnet:0,slow:0,lock:0,emotion:0,mood:'neutral',item:null,
      use:0,luck:5+Math.random()*7,done:false,draft:0
    });});
    const me=cars.find(v=>v.me)||cars[0];me.me=true;
    const others=cars.filter(c=>c!==me);
    for(let i=others.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[others[i],others[j]]=[others[j],others[i]];
    }
    others.forEach((v,i)=>{v.pos=[10,15,29,37,-8][i]??0;v.x=v.lane=[-.57,.58,-.32,.22,0][i]??0;});
    const rank=()=>cars.slice().sort((a,b)=>a.done&&b.done?a.crossed-b.crossed:b.pos-a.pos);
    const r={course,cars,me,rank:rank(),time:0,finish:0,fx:[],note:null};
    function say(c,text,color,mood='happy',duration=1.3){
      c.emotion=duration;c.mood=mood;
      if(c.me)r.note={text,color,age:duration,span:duration};
    }
    function fx(c,type,color,span=.8){
      if(r.fx.length<20)r.fx.push({c,type,color,span,t:0});
    }
    function hit(v,text,push=0){
      if(v.shield>0||v.jump>0||v.lock>0||v.done)return;
      v.slow=.65-.15*v.grip;v.lock=1.7;v.spin=.47;
      v.v*=.69+.04*v.force;
      v.dx+=push;
      say(v,text,'#ff9c74',pick(['sad','angry','surprise']));
      fx(v,'sparks','#ffb464');
    }
    function use(c){
      if(!c.item||c.done)return;
      const k=c.item;c.item=null;
      const [text,col]=powers[k];
      const rivals=cars.filter(v=>v!==c&&!v.done);
      if(k==='pulse'){
        for(const e of rivals)if(Math.abs(e.pos-c.pos)<25+6*c.force)hit(e,'音波リング！',Math.sign(e.x-c.x)*1.5);
        c.boost=.9;fx(c,'pulse',col,.9);
      }else if(k==='meteor'){
        const leader=r.rank.find(v=>!v.done&&v!==c);
        if(leader){fx(leader,'rain',col,1.05);hit(leader,'星の雨！');}
        c.boost=1.1;
      }else if(k==='shield'){c.shield=5+Math.max(0,c.force);c.slow=0;}
      else if(k==='jump'){c.jump=1.16;c.boost=1.4;}
      else if(k==='magnet'){c.magnet=6;c.boost=.8;}
      else if(k==='warp'){c.boost=1.7;c.shield=1.7;fx(c,'warp',col,1);}
      else {c.boost=k==='comet'?2.8:2;if(k==='comet')c.shield=2.8;}
      if(k==='magnet')fx(c,'magnet',col,1.6);
      if(k==='shield')fx(c,'guard',col,.9);
      say(c,text,col);fx(c,'stars',col);
    }
    function collect(c,g,index){
      if(g.kind==='box'){
        if(c.item)return;
        const gadget=c.driver.gear?.gadget?.style;
        const set=index>=3?['comet','warp','meteor','boost','pulse','jump']:['boost','shield','shield','magnet','jump','pulse'];
        const item=Object.prototype.hasOwnProperty.call(powers,gadget)&&Math.random()<.34?gadget:pick(set);
        c.item=item;c.use=.9+1.2*Math.random();
        say(c,powers[item][0]+' 獲得',powers[item][1],'surprise',1);
        fx(c,'pickup',powers[item][1],.65);
      }else if(g.kind==='pad'){
        c.boost=Math.max(1.3,c.boost);say(c,'加速レーン','#4fedff');fx(c,'stars','#56ebff');
      }else if(g.kind==='cone')hit(c,'コーンに接触',c.x>=0?-1.5:1.5);
      else hit(c,'スリップ！',pick([-1.2,1.2]));
    }
    r.step=(dt,input,manual)=>{
      r.time+=dt;
      if(r.note&&(r.note.age-=dt)<=0)r.note=null;
      r.fx=r.fx.filter(p=>(p.t+=dt)<p.span);
      if(r.finish>0){r.finish+=dt;return;}
      r.rank=rank();
      const lead=r.rank[0].pos,previous=r.rank.indexOf(me);
      for(const [index,v] of r.rank.entries()){
        const auto=!v.me||!manual;
        for(const key of ['boost','shield','spin','jump','magnet','slow','lock','emotion'])if(v[key]>0)v[key]=Math.max(0,v[key]-dt);
        if(!v.emotion)v.mood=v.boost?'happy':v.slow?'angry':'neutral';
        if(v.done)continue;
        const old=v.pos;
        const turn=course.at(v.pos+4).turn;
        if(auto){
          if((v.think-=dt)<=0){
            v.think=.47+Math.random()*.75;
            v.grit=.966+Math.random()*.068;
            const ahead=course.gates.filter(g=>mod(g.s-v.pos,length)<27&&mod(g.s-v.pos,length)>5);
            const best=lanes.map(lane=>{
              let value=Math.random()*.75-Math.abs(lane-v.lane)*.3+turn*lane*.2;
              for(const v2 of cars)if(v2!==v&&v2.pos-v.pos>-1&&v2.pos-v.pos<11&&Math.abs(lane-v2.x)<.34)value-=1;
              for(const g of ahead)if(g.lane===lane)value+=g.kind==='box'?(v.item?0:1):g.kind==='pad'?.83:-.9;
              return {lane,value};
            }).sort((a,b)=>b.value-a.value);
            v.lane=Math.random()<.14?pick(lanes):best[0].lane;
          }
          if(v.item&&(v.use-=dt)<=0)use(v);
        }
        const control=auto?clamp((v.lane-v.x)*2.8,-1,1):input.steer;
        const desired=control*(1.28+.09*v.grip)-turn*(auto?.18:.37)*(.92-.26*v.grip);
        v.dx=mix(v.dx,desired,1-Math.exp(-dt*(5.8+v.grip)));
        v.x+=v.dx*dt;
        if(Math.abs(v.x)>.865){
          hit(v,'ガードに接触',0);v.dx*=-.66;v.x=Math.sign(v.x)*.848;
        }
        // More tuning gives a modest pace benefit but also more slip events.
        if((v.luck-=dt)<0){
          v.luck=(12+Math.random()*11)/(1+v.tune*.8);
          if(Math.random()<.35+.38*v.tune)hit(v,pick(['横風！','タイヤが空転','水しぶき！']),pick([-1.75,1.75]));
        }
        const behind=cars.some(c=>c!==v&&c.pos-v.pos>4&&c.pos-v.pos<15&&Math.abs(c.x-v.x)<.255);
        v.draft=clamp(v.draft+dt*(behind?1:-1.6),0,1.8);
        if(v.draft>=1.8&&!v.boost){v.boost=.78;v.draft=0;say(v,'スリップストリーム','#71fdff');}
        v.brake=!auto&&input.brake;
        const catchup=clamp((lead-v.pos)*.066,0,3.25);
        let speed=(26.8+v.engine*.235+v.force*.052+v.grip*.053)*(!auto?1.02:v.grit)+catchup-Math.abs(turn)*(2.35-.12*v.grip);
        if(v.boost)speed+=9+v.force*.41;
        if(v.slow)speed*=.67;
        if(v.brake)speed*=.34;
        v.v=mix(v.v,speed,1-Math.exp(-dt*(speed<v.v?3.65:1.57+v.force*.11)));
        v.pos+=v.v*dt;
        for(const gate of course.gates){
          if(mod(gate.s-old,length)>=v.pos-old)continue;
          if(Math.abs(gate.lane-v.x)<(v.magnet&&gate.kind==='box'?2:.267))collect(v,gate,index);
        }
        if(old<length&&v.pos>=length)say(v,'最終ラップ','#ffe995','happy',1.5);
        if(v.pos>=laps*length){v.done=true;v.crossed=r.time-(v.pos-laps*length)/v.v;}
      }
      for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
        const a=cars[i],b=cars[j];
        if(a.done||b.done||a.jump||b.jump||a.lock||b.lock||Math.abs(a.pos-b.pos)>3.55||Math.abs(a.x-b.x)>.305)continue;
        const s=a.x>b.x?1:-1;
        const fam=c=>c.force*.27+Math.random()+.14*(c.v-26)+(c.shield?10:0);
        const los=fam(a)>fam(b)?b:a, win=los===a?b:a;
        win.lock=1.1;
        win.dx+=win===a?.64*s:-.64*s;
        hit(los,'接触！',los===a?2.1*s:-2.1*s);fx(win,'sparks','#ffeb84',.4);
        if(win.me)say(win,'競り勝った！','#ffe088');
      }
      r.rank=rank();
      const place=r.rank.indexOf(me);
      if(!me.done && place<2 && place<previous && r.time>(r.lastPass||0)+2){
        r.lastPass=r.time;fx(me,'pass','#6affdf',.6);
        if(!r.note)say(me,place===0?'トップに浮上！':'2位に浮上！','#affff2','happy',.87);
      }
      if(me.done){
        // Rank already-finished cars in their actual crossing order.
        r.finish=.001;r.note=null;
        fx(me,'finish','#ffd556',2.5);
        goal(r.rank.indexOf(me)+1);
      }
    };
    r.use=()=>use(me);
    return r;
  }
  function renderer(canvas,game,refresh){
    const g=canvas.getContext('2d',{alpha:false});
    let w=0,h=0,dpr=1,u=1,base=0,roadY=0,hz=0;
    let r=game,track=r.course,sky=null,glow;
    const art=()=>window.TNArt;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let night,effectsEngine=window.TNRaceFX;
    try{night=window.TNNightRoad?.create();}catch(_){night=null;}
    function picture(){
      const src='img/area/'+track.art+'-n.webp';
      sky=new Image();
      sky.decoding='async';
      sky.onload=refresh;
      sky.src=typeof webAssetPath==='function'?webAssetPath(src):src;
    }
    picture();
    function resize(){
      const box=canvas.getBoundingClientRect();
      if(!box.width||!box.height)return;
      w=box.width;h=box.height;
      // Leave room for all six places even on compact landscape displays.
      u=clamp(Math.min(w/370,h/195),.72,1.85);
      dpr=Math.min(2.5,window.devicePixelRatio||1,Math.sqrt(1900000/(w*h)));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      base=Math.min(w*.528,h*1.11);
      hz=h*.387;roadY=h*.918;
      glow=g.createLinearGradient(0,hz,0,h);
      glow.addColorStop(0,'#516486');glow.addColorStop(.23,'#28344c');glow.addColorStop(1,'#111926');
    }
    function line(x,y,X,Y,color,size=1){
      g.strokeStyle=color;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
    }
    function fill(color,...points){
      g.fillStyle=color;g.beginPath();g.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
      g.closePath();g.fill();
    }
    function dot(x,y,radius,color){
      g.fillStyle=color;g.beginPath();g.arc(x,y,radius,0,TAU);g.fill();
    }
    const font='system-ui,"Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif';
    function text(str,x,y,size,col='white',align='center',weight='bold',max=w){
      g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;
      g.fillText(str,x,y,max);
    }
    function rect(x,y,W,H,rad,c){
      g.fillStyle=c;
      if(!g.roundRect){g.fillRect(x,y,W,H);return;}
      g.beginPath();g.roundRect(x,y,W,H,rad);g.fill();
    }
    function background(){
      const {neon,trim}=track;
      const color=g.createLinearGradient(0,0,0,h);
      color.addColorStop(0,'#071128');color.addColorStop(.38,'#4c5579');color.addColorStop(.72,'#161c33');
      g.fillStyle=color;g.fillRect(0,0,w,h);
      if(sky.complete&&sky.naturalWidth){
        const W=Math.max(w*1.13,h*1.59),H=Math.max(W*sky.naturalHeight/sky.naturalWidth,hz*1.54);
        const x=(w-W)/2-Math.min((W-w)/2,w*.064)*Math.sin(TAU*r.me.pos/track.length*2);
        g.drawImage(sky,x,hz-.67*H,W,H);
      }else{
        for(let i=0;i<32;i++){
          const x=i*w/32,Y=hz*(.33+mod(i*79,23)/38);
          rect(x,Y,w/32+1,hz,0,'#18284a');
          for(let y=Y+3;y<hz;y+=4)line(x+2,y,x+w/34,y,i%3===0?trim:neon);
        }
      }
      const dim=g.createLinearGradient(0,0,0,h);
      dim.addColorStop(0,'#01061764');dim.addColorStop(.32,'#08122938');dim.addColorStop(.45,'#0613297e');
      dim.addColorStop(.72,'#081125');dim.addColorStop(1,'#02040a');
      g.fillStyle=dim;g.fillRect(0,0,w,h);
    }
    function view(){
      // Integrate a short distance ahead and use the same perspective
      // projection for paint stripes, guardrails, lamps, objects and cars.
      const bends=[0];let slope=0;
      for(let i=1;i<42;i++){
        slope=clamp(slope+track.at(r.me.pos+6*i).turn*.043,-.134,.134);
        bends.push(bends[i-1]+slope);
      }
      return z=>{
        const d=clamp(z/6,0,40.99),i=Math.floor(d);
        const side=mix(bends[i],bends[i+1],d-i);
        const scale=18/Math.max(3,z+18);
        const B=base*scale;
        return {x:w*.5+B*(side-.68*r.me.x),y:hz+(roadY-hz)*scale,B,scale};
      };
    }
    function strip(p,q,a,b,color,height=0,top=height){
      fill(color,p.x+p.B*a,p.y-height*p.B,p.x+p.B*b,p.y-top*p.B,
        q.x+q.B*b,q.y-top*q.B,q.x+q.B*a,q.y-height*q.B);
    }
    function road(at){
      if(night){
        try{night.render(g,r,at,sky,w,h,u,reduced.matches);finishLine(at);return;}
        catch(_){night=null;}
      }
      background();
      const {neon,trim}=track;
      let i=Math.floor(r.me.pos/6)+37;
      let prev=at(i*6-r.me.pos);
      for(;i*6-r.me.pos>-4;){
        i--;
        const z=i*6-r.me.pos, q=at(z),p=prev;
        strip(p,q,-1.05,1.05,glow);
        if(i%2===0)strip(p,q,-1,1,'#b7cfff09');
        for(const s of [-1,1]){
          const c=s<0?neon:trim;
          strip(p,q,.98*s,1.08*s,i%2===0?'#dfe8ff':c);
          strip(p,q,.95*s,.963*s,'#f7fdff');
          strip(p,q,.70*s,.95*s,c+(i%3?'1c':'12'));
          strip(p,q,1.08*s,1.08*s,'#182339',0,.126);
          strip(p,q,1.08*s,1.08*s,c,.10,.114);
          strip(p,q,1.08*s,1.08*s,'#cbe9fe',.117,.124);
          if(i%2===0)strip(p,q,s*.323,s*.338,'#e2edffb7');
          if(i%6===0)strip(p,q,.355*s,.36*s,c+'5f');
          if(i%3===0&&q.B>14){
            const x=q.x+s*q.B*1.14, y=q.y-q.B*.108,H=q.B*.69;
            line(x,y,x,y-H,'#0f172b',Math.max(1,q.B*.025));
            line(x,y-H,x-s*.24*q.B,y-H*1.065,'#151d31',Math.max(1,q.B*.031));
            const X=x-s*.23*q.B,Y=y-H*1.065;
            dot(X,Y,q.B*.105,c+'16');dot(X,Y,q.B*.047,c+'47');
            line(X,Y,X+s*.113*q.B,Y+H*.027,'#f6ffff',Math.max(1,q.B*.021));
          }
          if((i+1)%4===0&&q.B>19&&q.B<base*.87){
            const curve=track.at(i*6+14).turn;
            if(Math.sign(curve)===-s&&Math.abs(curve)>.23){
              const x=q.x+s*1.066*q.B,y=q.y-.212*q.B,b=q.B*.093;
              rect(x-b,y-b,2*b,2*b,.2*b,'#142134');
              line(x+s*b*.38,y-b*.65,x-s*b*.32,y,'#ffd571',b*.35);
              line(x-s*b*.32,y,x+s*b*.38,y+b*.65,'#ffd571',b*.35);
            }
          }
        }
        prev=q;
      }
      const fog=g.createLinearGradient(0,hz-6*u,0,hz+27*u);
      fog.addColorStop(0,'#aecaff00');fog.addColorStop(.41,'#b0ceff75');fog.addColorStop(1,'#a2bbf900');
      g.fillStyle=fog;g.fillRect(0,hz-6*u,w,33*u);
      finishLine(at);
    }
    function finishLine(at){
      const end=mod(-r.me.pos+4,track.length)-4;
      if(end<130){
        const a=at(end),b=at(end+1.45),c=at(end+2.9);
        for(let i=0;i<16;i++){
          const x=i/8-1;
          strip(a,b,x,x+.126,i%2?'#fff':'#142034');
          strip(b,c,x,x+.126,i%2?'#142034':'#fff');
        }
      }
    }
    function gate(o,p){
      const x=p.x+o.lane*p.B,y=p.y,d=p.B*.178;
      if(d<1.4)return;
      if(effectsEngine){
        try{if(effectsEngine.gate(g,o.kind,x,y,d,r.time,track.trim,reduced.matches))return;}
        catch(_){effectsEngine=null;}
      }
      g.save();g.translate(x,y);
      if(o.kind==='box'){
        const col=track.trim;
        g.fillStyle=col+'60';g.beginPath();g.ellipse(0,0,d*.69,d*.21,0,0,TAU);g.fill();
        g.translate(0,-d*(.94+Math.sin(r.time*4+o.lane)*.11));
        g.rotate(Math.sin(r.time*2.4+o.s)*.14);
        dot(0,0,d,col+'28');
        fill('#072a61',-.56*d,-.52*d,.4*d,-.52*d,.59*d,-.37*d,.59*d,.53*d,-.38*d,.53*d,-.56*d,.37*d);
        rect(-.56*d,-.52*d,.96*d,.94*d,.16*d,'#56faff');
        rect(-.51*d,-.47*d,.86*d,.84*d,.13*d,'#3352ad');
        fill('#57c8fb86',-.47*d,-.43*d,.28*d,-.43*d,-.47*d,.18*d);
        text('?',-.075*d,-.073*d,.8*d,'#fff9bc','center','900');
      }else if(o.kind==='cone'){
        fill('#ff663b',-.4*d,0,0,-d,.4*d,0);
        fill('#fff',-.22*d,-.4*d,-.13*d,-.63*d,.13*d,-.63*d,.22*d,-.4*d);
        rect(-.57*d,-.088*d,1.14*d,.12*d,1,'#ff9b4b');
      }else if(o.kind==='water'){
        g.fillStyle='#6fb5ff8b';g.beginPath();g.ellipse(0,0,1.52*d,d*.44,.06,0,TAU);g.fill();
        line(-d,.04*d,.45*d,.13*d,'#c0e7ff',d*.066);
      }else{
        fill('#086591',-1.44*d,.16*d,-d,-d,d,-d,1.44*d,.16*d);
        for(let i=0;i<3;i++){
          const a=i*.33*d;
          fill('#80ffff',-d,-a,0,-a-.24*d,d,-a,d,.15*d-a,0,-a-.1*d,-d,.15*d-a);
        }
      }
      g.restore();
    }
    function vehicle(c,p,badges){
      const W=p.B*.382;
      if(W<4)return;
      const x=p.x+c.x*p.B, y=p.y;
      const jump=c.jump?Math.sin(c.jump/1.16*PI)*W*.77:0;
      const Y=y-jump;
      const bounce=c.spin?Math.sin(c.spin*26)*.09:0;
      const angle=bounce-clamp(c.dx,-1,1)*.05;
      // Anchor the marker to the highest point of this vehicle (including
      // its roof lamp). The tyres, jump effects and road keep one origin.
      const height=art()?.heightRatio?.(c.driver)||.75;
      const roof=Y-W*(height+.48*Math.abs(Math.sin(angle)));
      g.save();
      if(!c.me&&c.pos-r.me.pos<1){
        g.globalAlpha=clamp(1+(c.pos-r.me.pos-1)/5,0,1);
      }
      if(c.jump){
        g.fillStyle='#08091677';g.beginPath();g.ellipse(x,y,W*.46,W*.09,0,0,TAU);g.fill();
      }
      if(night&&!c.jump)night.car(g,x,Y,p.B,c);
      if(!effectsEngine&&(c.magnet||c.shield)){
        const col=c.shield?'#69fcd5':'#ff8d97';
        dot(x,Y-W*.37,W*.638,col+'2e');
        g.beginPath();g.arc(x,Y-W*.37,W*.638,0,TAU);g.strokeStyle=col;g.lineWidth=1.2*u;g.stroke();
      }
      g.save();g.translate(x,Y);g.rotate(angle);
      if(art()?.car)art().car(g,c.driver,0,0,W,{boost:c.boost>0,brake:c.brake,steer:clamp(c.dx,-1,1),time:r.time*1000});
      else{
        rect(-.47*W,-.51*W,.94*W,.51*W,W*.08,'#06182c');
        rect(-.35*W,-.62*W,.7*W,.23*W,W*.04,'#163149');
        for(const s of [-1,1])line(s*W*.29,-W*.27,s*W*.42,-W*.27,'#ff3444',W*.08);
        text(c.driver.plate||'TAXI',0,-.2*W,W*.14);
      }
      g.restore();
      // Collect all visible cars. Draw portraits in a separate pass so that
      // overtaking or a nearby car never erases the driver's face.
      if(x+W*.48>0 && x-W*.48<w && roof<h && g.globalAlpha>.01){
        const radius=c.me?clamp(W*.263,13*u,22*u):clamp(W*.245,8*u,14*u);
        badges.push({c,x,roof,bottom:Y,W,radius});
      }
      g.restore();
    }
    function bannerBottom(paused){
      // At the apex of a jump a high roof can reach the usual message row.
      if(!r.finish&&!paused&&!r.note)return 0;
      return r.me.jump?23:r.finish?60:paused?38:33;
    }
    function drawBadges(badges,paused){
      // Own marker first, followed by nearer cars. Keep the same order when
      // two opponents are level. Do not pin off-screen cars to the horizon.
      badges.reverse();
      const player=badges[0];
      const banner=bannerBottom(paused);
      const header=banner?(banner+2)*u:0;
      // Even a distant free spot is preferable to covering another car.
      const penalty=5*(w*w+h*h*1.22);
      function place(a,crowded=false){
        const {c,x,roof,radius:R}=a;
        const margin=R+3*u, stride=crowded?3*u:(R*2+5*u)*.46;
        const tail=Math.max(1.23*R,R+2*u);
        const top=margin+header, bottom=h-tail-5*u;
        const X=clamp(x,margin,w-margin);
        const Y=clamp(roof-tail-2*u,top,bottom);
        let best=Infinity,bx=X,by=Y;
        // Try the roof first, then space to either side during jumps.
        // Lower rows can still fit a marker beside a crowded group.
        for(let row=0;row<(crowded?130:17);row++){
          const y=Y+(row%2?-1:1)*Math.ceil(row/2)*stride;
          if((y-Y)**2*1.22>=best)break;
          if(y<top||y>bottom)continue;
          const left=y-margin<126*u||y+tail>h-60*u?75*u+margin:margin;
          const right=y-margin<86*u||y+tail>h-71*u?w-98*u-margin:w-margin;
          const center=clamp(X,left,right);
          for(let step=0;step<(crowded?150:19);step++){
            const dx=(step%2?1:-1)*Math.ceil(step/2)*stride;
            const xx=clamp(center+dx,left,right);
            let cost=(xx-X)**2+(y-Y)**2*1.22;
            if(cost>=best)continue;
            if(y+tail>roof&&Math.abs(xx-x)<a.W*.48+margin)cost+=penalty*(c.me?2:.75);
            // The player stays anchored. Opponents also yield to the
            // silhouettes of cars whose portraits have yet to be placed.
            if(!c.me)for(const b of badges){
              if(b===a)continue;
              const gap=margin+b.radius+2*u;
              if(b.bx!=null&&(xx-b.bx)**2+(y-b.by)**2<gap*gap)cost+=penalty*(b.c.me?4:1);
              if(Math.abs(xx-b.x)<b.W*.48+margin && y+tail>b.roof && y-margin<b.bottom)cost+=penalty*(b.c.me?2:.24);
            }
            if(cost<best){best=cost;bx=xx;by=y;}
            if(!best)break;
          }
          if(!best)break;
        }
        // A dense pack can fill the first grid. Only then try a finer,
        // wider search with a slightly smaller opponent portrait.
        if(!c.me&&!crowded&&best>=penalty*.24){
          a.radius=Math.max(8*u,R*.85);
          return place(a,true);
        }
        return {bx,by,tail};
      }
      for(const a of badges){
        const {c,x,roof}=a;
        const {bx,by,tail}=place(a);
        a.bx=bx;a.by=by;
        a.col=c.me?'#fff2ad':c.color;
        if(Math.abs(bx-x)>2*u||by+tail+4*u<roof){
          const side=by+tail>roof?Math.sign(bx-x):0;
          const tx=x+side*a.W*.4,ty=side?clamp(by,roof+a.W*.19,a.bottom):roof;
          // A distant car can be behind the player's taxi during a jump.
          // Its leader should disappear behind the roof, glass and plate.
          if(!c.me){
            g.save();g.beginPath();g.rect(0,0,w,h);
            g.rect(player.x-player.W*.5,player.roof,player.W,player.bottom-player.roof);
            g.clip('evenodd');
          }
          line(bx,by,tx,ty,'#090f23bc',2.8*u);
          line(bx,by,tx,ty,a.col,1.1*u);
          if(!c.me)g.restore();
        }
      }
      for(let i=badges.length-1;i>=0;i--){
        const {bx,by,radius:R,col,c}=badges[i];
        dot(bx,by,R+1.9*u,'#090f23');
        dot(bx,by,R+1.2*u,col);
        dot(bx,by,R,'#102439');
        fill(col,bx-R*.24,by+R,bx,by+R*1.23,bx+R*.24,by+R);
        if(art()?.face)art().face(g,c.driver,bx,by,R,c.mood);
        else text(c.driver.name?.slice(0,1)||'?',bx,by,R);
      }
    }
    function effects(at){
      if(effectsEngine){
        g.save();
        try{effectsEngine.draw(g,r,at,w,h,u,reduced.matches);return;}
        catch(_){effectsEngine=null;}
        finally{g.restore();}
      }
      if(reduced.matches)return;
      if(r.me.boost||r.me.slow){
        g.save();
        for(let i=0;i<28;i++){
          const a=i*2.41,L=mod(i*.371+r.time*1.93,1);
          const X=Math.cos(a)*w*.63,Y=Math.sin(a)*h*.73;
          const l=.48+.5*L;
          line(w*.5+X*l,h*.53+Y*l,w*.5+X*(l+.12),h*.53+Y*(l+.12),r.me.boost?'#bafbff9b':'#ffb68f82',u);
        }
        g.restore();
      }
      for(const f of r.fx){
        const z=f.c.pos-r.me.pos;
        if(z<-6||z>100)continue;
        const p=at(z),x=p.x+f.c.x*p.B,y=p.y-.12*p.B,t=f.t/f.span;
        g.save();g.globalAlpha=1-t;
        if(f.type==='ring'){
          g.strokeStyle=f.color;g.lineWidth=4*u;
          g.beginPath();g.ellipse(x,y,t*p.B*2,t*p.B*.7,0,0,TAU);g.stroke();
        }else if(f.type==='finish'){
          for(let i=0;i<84;i++){
            const X=w*(.5+Math.cos(32.7*i)*(.16+t*.7)),Y=h*mod(t*1.48+i*.723,1);
            rect(X,Y,3*u,6*u,0,colors[i%6]);
          }
        }else if(f.type==='rain'){
          for(let i=0;i<14;i++){
            const X=x+Math.sin(i*45.21)*p.B*.54,Y=y-mod(i*43.72-t*2,1)*p.B;
            line(X,Y,X+p.B*.088,Y-p.B*.24,f.color,u*2);dot(X,Y,u*1.8,'#fff5b4');
          }
        }else{
          const k=f.type==='sparks';
          for(let i=0;i<22;i++){
            const a=i*2.48,L=(i%5+3)*p.B*.086*(.4+t);
            const X=x+Math.sin(a)*L,Y=y-(k?.3:.69)*L*Math.abs(Math.cos(a))+.15*t*t*p.B;
            if(k)line(X,Y,X-.13*(X-x),Y+3*u,f.color,1.5*u);
            else{
              line(X-3*u,Y,X+3*u,Y,f.color,1.4*u);line(X,Y-3*u,X,Y+3*u,'#fff',1.4*u);
            }
          }
        }
        g.restore();
      }
    }
    function hud(paused,manual){
      const {me,rank}=r,place=rank.indexOf(me)+1;
      const W=w/u,H=h/u;
      g.save();g.scale(u,u);
      const tint='#050d1fe0';
      const gold='#ffdb77',ice='#92f7ff';
      // Compact standings. A simulator tag avoids implying live multiplayer.
      rect(6,6,66,119,6,tint);
      text(manual?'手動 + AI':'自動 + AI',39,16,10,ice);
      rank.forEach((c,i)=>{
        const y=34+i*16;
        if(c.me)rect(8,y-7.9,62,16,3,gold);
        text(i+1,16,y,11,c.me?'#0c1931':i===0?gold:'white','center','900');
        dot(26,y,6.7,c.me?'#0e2440':c.color);
        if(art()?.face)art().face(g,c.driver,26,y,6,c.mood);
        text(c.driver.name||'—',34,y,11.4,c.me?'#101a29':'white','left','700',36);
      });
      const x=W-96;
      rect(x,6,90,79,7,tint);
      text(track.name,x+45,17,11,'white','center','800',82);
      g.save();g.translate(x+5,25);g.scale(.803,.803);
      g.lineJoin='round';
      g.beginPath();track.points.forEach((p,i)=>{if(i%3===0)g.lineTo(p.x,p.y);});g.closePath();
      g.lineWidth=8;g.strokeStyle='#42546c';g.stroke();
      g.lineWidth=3;g.strokeStyle=track.trim;g.stroke();
      const start=track.points[0];
      line(start.x-3,start.y-4,start.x+3,start.y+4,'#fff',3);
      for(const c of rank.filter(c=>!c.me).concat(me)){
        const p=track.at(c.pos);
        dot(p.x,p.y,c.me?5.6:3.85,c.me?'#fff':'#09152e');
        dot(p.x,p.y,c.me?3.9:2.82,c.me?'#ff9826':c.color);
      }
      g.restore();
      text('LAP  '+Math.min(laps,Math.floor(me.pos/track.length)+1)+' / '+laps,x+45,76,11.2,gold);
      // Repeat the actual rear plate at readable size on small phones.
      const num=String(me.driver.plate||'').slice(0,4);
      const plate=num.length===4?num.slice(0,2)+'-'+num.slice(2):num.padStart(4,'・');
      const panel=H-60;
      rect(6,panel,66,54,6,tint);
      text(place,29,panel+15,23,gold,'center','italic 900');
      text('/ 6',50,panel+18,12);
      rect(12,panel+30,54,20,3,'#cee7db');
      rect(13,panel+31,52,18,2,'#06483b');
      text(plate,39,panel+40,14,'white','center','800',49);
      // Segmented tachometer. Its scale follows the car, never phone sensors.
      const speed=Math.round(me.v*3.6);
      rect(W-89,H-44,83,37,6,tint);
      for(let j=0;j<17;j++){
        const x=W-84+j*4.38,y=H-33-j*.17;
        line(x,y,x+1.6,y-4,j*9<speed?(j<12?'#96efff':'#ff9a4a'):'#475368',2.7);
      }
      text(speed,W-39,H-21,21,me.boost?gold:ice,'right','italic 900');
      text('km/h',W-35,H-18,9.4,'white','left');
      if(me.item){
        rect(W-86,H-71,80,23,5,tint);
        text(powers[me.item][0],W-46,H-59,11.5,powers[me.item][1]);
      }
      const banner=bannerBottom(paused);
      if(banner){
        const end=!!r.finish, compact=!!me.jump, notice=!end&&!paused;
        const L=Math.min(144,W-174),cx=W/2-7,y=compact?3:8;
        const msg=end?'ゴール　'+place+'位'+(compact?'　次のコースへ':''):paused?'一時停止中':r.note.text;
        if(notice)g.globalAlpha=Math.min(1,r.note.age*4);
        rect(cx-L/2,y,L,banner-y,6,notice?tint:'#030a1af0');
        text(msg,cx,end&&!compact?23:(y+banner)/2,end&&!compact?17:13,end?gold:paused?'white':r.note.color,'center','900',L-8);
        if(end&&!compact)text('次のコースへ',cx,45,11.5,ice);
        g.globalAlpha=1;
      }
      g.fillStyle='#1e3449';g.fillRect(0,H-3,W,3);
      g.fillStyle=gold;g.fillRect(0,H-3,W*clamp(me.pos/(laps*track.length),0,1),3);
      g.restore();
    }
    function draw(paused,manual){
      if(!w||!h)return;
      const at=view();
      road(at);
      const objects=[],badges=[];
      for(const gateData of track.gates){
        const z=mod(gateData.s-r.me.pos+4,track.length)-4;
        if(z<125)objects.push({z,gateData});
      }
      for(const c of r.cars){
        const z=c.pos-r.me.pos;
        if(z>-5&&z<143&&!c.me&&!c.done)objects.push({z,c});
      }
      for(const item of objects.sort((a,b)=>b.z-a.z)){
        if(item.c)vehicle(item.c,at(item.z),badges);
        else gate(item.gateData,at(item.z));
      }
      vehicle(r.me,at(0),badges);effects(at);drawBadges(badges,paused);hud(paused,manual);
    }
    return {resize,draw,next(game){r=game;track=r.course;sky.onload=null;picture();},close(){sky.onload=null;}};
  }
  const mounts=new WeakMap();
  function mount(host,settings){
    mounts.get(host)?.destroy();
    if(!host||!settings?.drivers?.length)return;
    const shell=document.createElement('div');
    shell.className='tnrx';
    shell.innerHTML=`
      <div class="tnrx-stage">
        <canvas role="img" aria-label="タクシーレース"></canvas>
        <div class="tnrx-ask" hidden>
          <strong>停車中だけ遊んでな。</strong>
          <span>自動で加速。左右で曲がって<br>「？」を拾ったら、タップで使えるで。</span>
          <div><button type="button" data-race-back>やめる</button>
          <button type="button" data-race-start>手動で走る</button></div>
        </div>
      </div>
      <div class="tnrx-pad" hidden>
        <button type="button" data-race-key="left" aria-label="左に曲がる" title="左矢印">◀</button>
        <button type="button" data-race-key="right" aria-label="右に曲がる" title="右矢印">▶</button>
        <button type="button" data-race-key="brake" title="下矢印で減速">ブレーキ</button>
        <button type="button" data-race-item title="スペースキーで使う" disabled>アイテム</button>
      </div>
      <div class="tnrx-toolbar">
        <div role="group" aria-label="レースの操作">
          <button type="button" data-race-auto aria-pressed="true">自動</button>
          <button type="button" data-race-manual aria-pressed="false">手動</button>
        </div>
        <button type="button" data-race-pause aria-label="一時停止"></button>
        <button type="button" data-race-expand aria-label="レースを拡大"><span aria-hidden="true"></span></button>
        <button type="button" data-race-garage>ガレージ</button>
      </div>`;
    host.replaceChildren(shell);
    const q=s=>shell.querySelector(s),btn=s=>q('[data-race-'+s+']');
    const canvas=q('canvas'), ask=q('.tnrx-ask'),pad=q('.tnrx-pad');
    const item=btn('item'),pause=btn('pause'),expand=btn('expand');
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const off=[];
    function on(el,type,fn,opts){
      el.addEventListener(type,fn,opts);off.push(()=>el.removeEventListener(type,fn,opts));
    }
    let dead=false,manual=false,paused=!!settings.paused||media.matches;
    let visible=true,last=0,frame=0,wake=0,score='',held=null,dialog=null,check=0;
    const keys=new Set(),pointers=new Map();
    function clear(){keys.clear();pointers.clear();}
    function result(place){
      try{settings.onFinish?.(place)?.catch?.(()=>{});}catch(_){}
    }
    let sim=race(settings,result);
    const view=renderer(canvas,sim,()=>{if(!dead)paint();});
    function paint(){
      view.draw(paused,manual);
      const key=sim.me.item;
      if(key!==held){
        held=key;item.disabled=!key;item.textContent=key?powers[key][0]:'アイテム';
      }
      const order=sim.rank.map(c=>c.driver.name).join('、');
      if(order!==score){
        score=order;
        canvas.setAttribute('aria-label',sim.course.name+'。自分以外はAI。順位は上から'+order+'。');
      }
    }
    function resize(){if(!dead){view.resize();paint();}}
    function unwatch(){
      cancelAnimationFrame(frame);clearTimeout(wake);wake=0;frame=0;last=0;
    }
    function start(){
      if(dead||!visible||document.hidden||!ask.hidden||paused||frame||wake)return;
      frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(dead||!host.isConnected){destroy();return;}
      if(!visible||paused||document.hidden||!ask.hidden){last=0;return;}
      if((now-check)>180){
        check=now;
        if(document.querySelector('#tnGarage[open]')||document.documentElement.classList.contains('tn-guiding')){
          last=0;clear();wake=setTimeout(()=>{wake=0;start();},250);return;
        }
      }
      // Up to 30fps in the ledger; high refresh is reserved for manual play.
      const dt=Math.min(.12,(now-(last||now-34))/1000);
      if(dt>=(manual?.0159:.032)){
        last=now;
        const input=new Set([...keys,...pointers.values()]);
        const steering=(input.has('right')?1:0)-(input.has('left')?1:0);
        const n=Math.ceil(dt*60);
        for(let i=0;i<n;i++)sim.step(dt/n,{steer:steering,brake:input.has('brake')},manual);
        if(sim.finish>3.4){
          sim=race(settings,result);view.next(sim);score='';
        }
        paint();
      }
      start();
    }
    function ui(){
      btn('auto').setAttribute('aria-pressed',String(!manual));
      btn('manual').setAttribute('aria-pressed',String(manual));
      shell.toggleAttribute('data-manual',manual);
      pad.hidden=!manual;
      pause.classList.toggle('tnrx-resume',paused);pause.setAttribute('aria-label',paused?'レースを再開':'一時停止');
      expand.setAttribute('aria-label',dialog?'レースを縮小':'レースを拡大');
      paint();start();
    }
    function setPaused(value){paused=!!value;clear();unwatch();ui();}
    function mode(value){
      ask.hidden=true;manual=value;clear();ui();
    }
    function fitControls(){
      if(dialog||dead||!host.isConnected)return;
      const top=Math.max(0,document.getElementById('hdr')?.getBoundingClientRect().bottom||0)+3;
      const bottom=Math.min(window.innerHeight,document.getElementById('taxiDock')?.getBoundingClientRect().top??Infinity)-3;
      const box=shell.getBoundingClientRect();
      // Only move the page in response to an explicit request for manual play.
      if(box.height>bottom-top){enlarge();return;}
      const shift=box.top<top?box.top-top:box.bottom>bottom?box.bottom-bottom:0;
      if(shift)window.scrollBy({top:shift,behavior:'instant'});
    }
    function close(){
      if(!dialog)return;
      const current=dialog;dialog=null;
      if(host.isConnected)host.append(shell);
      if(current.open)current.close?.();
      current.remove();
      document.documentElement.classList.remove('tn-race-open');
      if(!dead){ui();resize();expand.focus({preventScroll:true});}
    }
    function enlarge(){
      if(dialog){close();return;}
      dialog=document.createElement('dialog');
      dialog.id='tnRaceWide';
      dialog.setAttribute('aria-label','タクシーレース 拡大表示');
      dialog.append(shell);document.body.append(dialog);
      document.documentElement.classList.add('tn-race-open');
      dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
      dialog.addEventListener('close',e=>{if(e.target===dialog)close();});
      if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
      ui();resize();expand.focus({preventScroll:true});
    }
    on(shell,'click',e=>{
      const button=e.target.closest('button');if(!button)return;
      if(button===btn('auto')){mode(false);setPaused(false);}
      else if(button===btn('manual')&&!manual){
        unwatch();ask.hidden=false;fitControls();btn('start').focus({preventScroll:true});
      }else if(button===btn('back')){ask.hidden=true;ui();btn('manual').focus({preventScroll:true});}
      else if(button===btn('start')){mode(true);setPaused(false);fitControls();btn('manual').focus({preventScroll:true});}
      else if(button===pause){ask.hidden=true;setPaused(!paused);}
      else if(button===expand)enlarge();
      else if(button===item&&manual&&!paused){sim.use();paint();}
      else if(button===btn('garage')){ask.hidden=true;mode(false);close();settings.openGarage?.();}
      else if(button.dataset.raceKey&&e.detail===0&&manual&&!paused){
        const direction=button.dataset.raceKey;
        keys.add(direction);setTimeout(()=>keys.delete(direction),220);
      }
    });
    on(pad,'pointerdown',e=>{
      const button=e.target.closest('[data-race-key]');
      if(!button||!manual||paused)return;
      pointers.set(e.pointerId,button.dataset.raceKey);button.setPointerCapture?.(e.pointerId);
    });
    for(const type of ['lostpointercapture','pointerup','pointercancel'])on(pad,type,e=>pointers.delete(e.pointerId));
    const controls={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'brake',KeyA:'left',KeyD:'right',KeyS:'brake'};
    on(shell,'keydown',e=>{
      if(e.key==='Escape'&&!ask.hidden){e.preventDefault();ask.hidden=true;ui();return;}
      if(!manual||paused||e.altKey||e.ctrlKey||e.metaKey)return;
      if(controls[e.code]){
        e.preventDefault();keys.add(controls[e.code]);
      }else if(e.code==='Space'&&e.target===btn('manual')){
        e.preventDefault();if(!e.repeat)sim.use();
      }
    });
    on(window,'keyup',e=>keys.delete(controls[e.code]));
    on(shell,'focusout',e=>{if(!shell.contains(e.relatedTarget))clear();});
    on(document,'tn-art-ready',()=>{if(!dead&&paused)paint();});
    on(window,'blur',clear);
    on(document,'visibilitychange',()=>{
      if(document.hidden){clear();if(manual)mode(false);unwatch();}
      else start();
    });
    if(window.ResizeObserver){
      const resizer=new ResizeObserver(resize);resizer.observe(canvas);off.push(()=>resizer.disconnect());
    }else on(window,'resize',resize);
    if(window.IntersectionObserver){
      const observer=new IntersectionObserver(entries=>{
        visible=entries[entries.length-1].isIntersecting;
        if(visible)start();else{clear();unwatch();}
      });
      observer.observe(canvas);off.push(()=>observer.disconnect());
    }
    function update(next){
      if(dead||!next)return;
      settings={...settings,...next};
      if(settings.userId!==sim.me.driver.id||settings.drivers.length!==sim.cars.length||sim.cars.some(v=>!settings.drivers.some(d=>d.id===v.driver.id))){
        sim=race(settings,result);view.next(sim);manual=false;score='';
      }else{
        for(const v of sim.cars)specs(v,settings.drivers.find(d=>d.id===v.driver.id));
      }
      ui();
    }
    function destroy(){
      if(dead)return;dead=true;unwatch();clear();off.forEach(fn=>fn());close();view.close();shell.remove();
      mounts.delete(host);
    }
    const instance={update,setPaused,destroy};
    mounts.set(host,instance);resize();ui();return instance;
  }
  window.TNRace={mount};
})();
