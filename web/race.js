// TAXINOTE — parked playback. The scene has no game input, competition,
// completion reward, or connection to other drivers' current positions.
(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const mix=(a,b,t)=>a+(b-a)*t;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const PI=Math.PI, tau=2*PI;
  const icons={
    start:'<path fill="currentColor" stroke="none" d="M6 3.6v16.8L20 12z"/>',
    stop:'<rect fill="currentColor" stroke="none" x="5" y="5" width="14" height="14" rx="2"/>',
    route:'<circle cx="5" cy="18" r="3"/><circle cx="19" cy="6" r="3"/><path d="M8 18h9a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h9"/>',
    garage:'<path d="M2 20V7l10-4 10 4v13M6 20V10h12v10M7 14h10M7 17h10"/>'
  };
  const symbol=k=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+icons[k]+'</svg>';
  const themes={doton:0,osaka:1,kobe:2,shinosaka:3,'kita-east':4,'kita-west':4,kansai:5,shinsaibashi:6,sakai:7,tempozan:9};
  function backdrop(p){
    let area,src;
    const hour=new Date((p?.t||Date.now())+32400000).getUTCHours(),day=hour>=6&&hour<18;
    try{
      area=p?bnArea(p.la,p.lo,p.acc):bnDriveArea_();
      if(area?.landmark)src=driveScene_(area,bnSky(hour)).src;
      else if(area&&Number.isFinite(area.la))src=driveAsset_('street-'+(day?'day':'night'));
    }catch(_){}
    const id=area?.landmark?.art;
    return {src:src||'img/area/osaka-'+(day?'d':'n')+'.webp',day,index:id==null?-1:themes[id]??-1,
      water:['kobe','sakai','kansai','tempozan','ama'].includes(id),hill:false};
  }
  // Along-path distance, bearing changes, direction of travel and relative
  // pace come from the same trace. Projection is illustrative, not guidance.
  function timeline(trip){
    const a=trip.points, cos=Math.cos(a[0].la*PI/180);
    const nodes=[];let m=0,x0=0,y0=0,x1=0,y1=0;
    for(const p of a){
      const x=(p.lo-a[0].lo)*cos*111195,y=(a[0].la-p.la)*111195,b=nodes[nodes.length-1];
      if(b){
        const d=Math.hypot(x-b.x,y-b.y);
        if(d<1)continue;
        m+=d;
      }
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
      nodes.push({...p,x,y,m});
    }
    if(!m)return null;
    const duration=clamp(m/(trip.gap?34:17),8,88);
    const unit=duration*10/m;
    let seconds=0;
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i],prev=nodes[i-1],next=nodes[i+1];
      n.turn=0;
      if(prev){
        const d=n.m-prev.m;
        seconds+=d/clamp(1000*d/Math.max(1,n.t-prev.t),6,17);
        if(next){
          const angle=Math.atan2(next.y-n.y,next.x-n.x)-Math.atan2(n.y-prev.y,n.x-prev.x);
          n.turn=clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*.91,-1,1);
        }
      }
      n.clock=seconds;
    }
    function index(target,key){
      let lo=0,hi=nodes.length-1;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(nodes[mid][key]<target)lo=mid;else hi=mid}
      return lo;
    }
    function sample(t){
      const time=clamp(t/duration,0,1)*seconds;
      const i=index(time,'clock'),p=nodes[i],q=nodes[i+1],f=(time-p.clock)/(q.clock-p.clock||1);
      return {x:mix(p.x,q.x,f),y:mix(p.y,q.y,f),s:mix(p.m,q.m,f)*unit,t:mix(p.t,q.t,f),
        la:mix(p.la,q.la,f),lo:mix(p.lo,q.lo,f),acc:Math.max(p.acc,q.acc)};
    }
    // Bound the work per frame even for all-day logs.
    const turns=new Float32Array(Math.ceil(m*unit)+2);
    if(!trip.gap)for(const n of nodes){
      const at=n.m*unit;
      for(let j=Math.max(0,Math.floor(at-23));j<Math.min(turns.length,at+23);j++)
        turns[j]+=n.turn*(.5+.5*Math.cos(PI*(j-at)/23));
    }
    function at(s){return {turn:clamp(turns[Math.round(s)]||0,-1,1)}}
    function draw(g,w,h,sample){
      const W=clamp(w*.24,76,138),H=clamp(h*.29,48,80),x=w-W-9,y=9;
      const scale=Math.min((W-21)/(x1-x0||1),(H-18)/(y1-y0||1));
      const X=v=>x+W/2+(v-(x1+x0)/2)*scale;
      const Y=v=>y+H/2+(v-(y1+y0)/2)*scale;
      const col=trip.gap?'#ffce78':'#86e4cd';
      g.save();g.fillStyle='#071222e8';g.beginPath();
      if(g.roundRect)g.roundRect(x,y,W,H,8);else g.rect(x,y,W,H);g.fill();
      g.lineWidth=2.2;g.lineJoin='round';g.lineCap='round';g.strokeStyle=col;g.beginPath();
      if(trip.gap)g.setLineDash([2.5,5]);
      for(const n of nodes)g.lineTo(X(n.x),Y(n.y));g.stroke();
      g.fillStyle='#fff';g.strokeStyle='#162434';g.setLineDash([]);
      g.beginPath();g.arc(X(sample.x),Y(sample.y),4.2,0,tau);g.fill();g.stroke();g.restore();
    }
    return {duration,at,draw,sample,gap:trip.gap,first:nodes[0],last:nodes[nodes.length-1]};
  }
  const ambient=s=>({turn:.28*Math.sin(s/71+.2)+.22*Math.sin(s/107+1)+.12*Math.sin(s/39)});
  function projection(w,h,pos,route){
    const base=Math.min(w*.57,h*1.10),hz=h*.387;
    const bends=[0];let slope=0;
    for(let i=1;i<42;i++){
      slope=clamp(slope+route.at(pos+i*6).turn*.029,-.129,.129);
      bends.push(bends[i-1]+slope);
    }
    return z=>{
      const k=clamp(z/6,0,40.99),i=Math.floor(k);
      const side=mix(bends[i],bends[i+1],k-i);
      const scale=18/Math.max(4,z+18), B=base*scale;
      return {x:w*.5+B*(side+.25),y:hz+(h*.925-hz)*scale,B,scale};
    };
  }
  const mounts=new WeakMap();
  function mount(host,settings){
    mounts.get(host)?.destroy();
    if(!host||!settings?.drivers?.length)return;
    const shell=document.createElement('div');
    shell.className='tnrx';
    shell.innerHTML='<div class="tnrx-stage"><canvas role="img" aria-label="フリーモード・後方から見たタクシー"></canvas><span class="d-label"></span></div>'+
      '<div class="tnrx-toolbar"><button type="button" data-drive-play></button><button type="button" data-drive-route>'+symbol('route')+'経路</button>'+
      '<button type="button" data-race-garage>'+symbol('garage')+'ガレージ</button></div>';
    host.replaceChildren(shell);
    const canvas=shell.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false});
    const label=shell.querySelector('.d-label'),[play,route,garage]=shell.querySelectorAll('button');
    const log=window.TNDriveLog?.open(),off=[],night=window.TNNightRoad.create();
    const road={me:{x:-.25,pos:0},course:{at:ambient,length:1800}};
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let cabinet;
    let w=0,h=0,playing=false,dead=false,frame=0,last=0,now=0,clock=0,next=3,act=null,replay=null;
    let sky=null,loading=null,src='',driver,others,pool=[],lastKind='',lastEvent='',until=0,leg='',shown='';
    function on(el,type,fn){el.addEventListener(type,fn);off.push(()=>el.removeEventListener(type,fn))}
    function syncDrivers(){
      driver=settings.drivers.find(d=>d.id===settings.userId)||settings.drivers[0];
      others=settings.drivers.filter(d=>d!==driver);
    }
    syncDrivers();
    function picture(p){
      const style=backdrop(p);Object.assign(road.course,style);
      if(src===style.src)return;
      src=style.src;
      if(loading)loading.onload=loading.onerror=null;
      const img=loading=new Image();img.decoding='async';
      img.onload=()=>{if(!dead&&loading===img){sky=img;draw()}};
      img.onerror=()=>{
        img.onerror=null;
        if(!dead&&loading===img)img.src='img/area/osaka-n.webp';
      };
      img.src=src;
    }
    function encounter(){
      if(now<next||act||replay||!playing)return;
      const fx=window.TNDriveEvents?.kinds||[];
      let kind=lastKind==='pass'?'along':'pass';
      if(lastKind===''&&Math.random()<.6)kind='along';
      if(settings.events&&fx.length&&now>=until){
        const name=pick(fx.filter(k=>k!==lastEvent))||fx[0];lastEvent=name;
        act={kind:'event',name,start:now,length:7.8};until=now+32+Math.random()*30;
        return;
      }
      if(!others.length)return;
      if(!pool.length)pool=others.map(d=>d.id);
      const id=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
      act={kind,id,start:now,length:kind==='pass'?6.8:13};lastKind=kind;
    }
    function paintCar(d,point,lane,front,main=false,alpha=1){
      const size=point.B*(main?.399:.385),x=point.x+lane*point.B,y=point.y;
      const ratio=(front?window.TNDriveFront?.heightRatio(d):TNArt.heightRatio(d))||1;
      const turn=road.course.at(road.me.pos+12).turn;
      g.save();g.globalAlpha=alpha;
      if(front)window.TNDriveFront?.draw(g,d,x,y,size,now);
      else{
        night.car(g,x,y,point.B,{});
        g.globalAlpha=alpha;
        TNArt.car(g,d,x,y,size,{time:now*1000,steer:turn*.42,still:!playing});
      }
      const r=clamp(size*.22,9,Math.min(29,h*.125));
      if(main||size>=29){
        const by=y-size*ratio-r*1.18-2;
        if(by>r){
          g.globalAlpha=alpha*(main?1:clamp((size-29)/13,0,1));
          TNArt.face(g,d,x,by,r,main&&act?.kind==='event'?'surprise':act?'happy':'neutral');
        }
      }
      g.restore();
    }
    function draw(){
      if(dead||!w||!h)return;
      const pos=road.me.pos,at=projection(w,h,pos,road.course);
      night.render(g,road,at,sky,w,h);
      if(act){
        const t=clamp((now-act.start)/act.length,0,1);
        const other=others.find(d=>d.id===act.id);
        if(act.kind==='event'){
          g.save();try{window.TNDriveEvents?.draw(g,act.name,t,at,w,h,now)}finally{g.restore()}
        }else if(other){
          const pass=act.kind==='pass';
          const z=pass?mix(134,-12,t):.26+89*Math.pow(Math.abs(t*2-1),2.8);
          paintCar(other,at(z),pass?.25:-.75,pass,false,Math.min(1,t*8,(1-t)*9));
        }
      }
      paintCar(driver,at(0),-.25,false,true);
      if(replay)replay.draw(g,w,h,replay.sample(clock));
    }
    function resize(){
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height||dead)return;
      w=rect.width;h=rect.height;
      const f=Math.min(2.5,window.devicePixelRatio||1,Math.sqrt(1800000/(w*h)));
      canvas.width=Math.round(w*f);canvas.height=Math.round(h*f);
      g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);draw();
    }
    function ui(){
      const moving=!!log?.moving;cabinet?.controls();
      const title=moving?'移動中は停止':playing?'再生を終了':'停車中に再生';
      if(title!==shown){shown=title;play.innerHTML=(moving?'':symbol(playing?'stop':'start'))+title}
      play.disabled=moving;play.setAttribute('aria-pressed',String(playing));
      route.disabled=!log||!window.TNDriveMap||moving;
      route.toggleAttribute('data-on',!!log?.enabled);
      route.setAttribute('aria-label',log?.enabled?'経路・記録オン':'経路・記録オフ');
      if(moving)label.textContent='';
      else label.textContent=log?.problem?'経路を保存できません':replay?(replay.gap?'未計測・2地点のイメージ':'記録した経路の再生'):'フリーモード';
    }
    function stop(){
      cancelAnimationFrame(frame);frame=0;last=0;
      const restore=!!replay;
      playing=false;act=replay=null;road.course.at=ambient;
      if(dead)return;
      if(restore){road.me.pos=0;picture()}
      draw();ui();
    }
    function tick(stamp){
      frame=0;
      if(dead||!playing)return;
      if(!host.isConnected||document.hidden||log?.moving||document.documentElement.classList.contains('tn-guiding')||document.querySelector('dialog[open],.modal')){
        stop();return;
      }
      const dt=(stamp-(last||stamp-42))/1000;
      if(dt>=.039){
        last=stamp;now+=Math.min(dt,.12);clock+=Math.min(dt,.12);
        if(replay){
          const current=replay.sample(clock);
          road.me.pos=current.s;
          // During breaks only the two known districts are used. Never infer
          // which streets or landmarks were passed while the page was closed.
          const screen=replay.gap?(clock>=replay.duration/2?replay.last:replay.first):current;
          const token=replay.gap?screen.t:Math.floor(clock/2);
          if(leg!==token){picture(screen);leg=token}
          if(clock>=replay.duration){stop();label.textContent='再生が終わりました';return}
        }else{
          if(clock>=120){stop();return}
          road.me.pos+=Math.min(dt,.12)*(10.4+.85*Math.sin(now*.42));
          if(act&&now>=act.start+act.length){act=null;next=now+6+Math.random()*10}
          encounter();
        }
        draw();
      }
      frame=requestAnimationFrame(tick);
    }
    function start(trip){
      if(dead||document.hidden||log?.moving||document.documentElement.classList.contains('tn-guiding'))return;
      cabinet?.stop();if(playing)stop();
      replay=trip?timeline(trip):null;
      if(trip&&!replay)return;
      playing=true;next=now+2;clock=0;leg='';until=now+18+Math.random()*8;
      road.course.at=replay?.at||ambient;
      if(replay){road.me.pos=0;picture(replay.first)}
      else picture();
      ui();draw();frame=requestAnimationFrame(tick);
    }
    function location(change){
      if(log?.moving||change==='external'){
        cabinet?.stop();
        window.TNDriveMap?.close();
        if(playing)stop();
      }
      ui();
    }
    function destroy(){
      if(dead)return;dead=true;
      cabinet?.destroy();stop();window.TNDriveMap?.close();log?.disconnect();
      off.forEach(fn=>fn());shell.remove();mounts.delete(host);
      if(loading)loading.onload=loading.onerror=null;
    }
    function update(nextSettings){
      settings={...settings,...nextSettings};syncDrivers();
      if(!settings.events&&act?.kind==='event')act=null;
      if(!playing&&!log?.moving)picture();
      ui();draw();
    }
    function hidden(){if(document.hidden){stop();window.TNDriveMap?.close()}}
    cabinet=window.TNCarSlot?.attach(shell,settings.slot,stop,()=>dead||!!log?.moving||
      document.documentElement.matches('.tn-guiding,.tn-trip-open')||!!document.querySelector('dialog[open],.modal:not([hidden])'));
    on(window,'pagehide',()=>cabinet?.stop());
    on(play,'click',()=>playing?stop():start());
    on(garage,'click',()=>{cabinet?.stop();stop();settings.openGarage?.()});
    on(route,'click',()=>{
      cabinet?.stop();stop();if(log.moving)return;
      window.TNDriveMap.open({enabled:log.enabled,trips:log.trips,problem:log.problem,moving:log.moving,
        toggle:on=>log.toggle(on),erase:()=>log.erase(),replay:start});
    });
    on(document,'visibilitychange',hidden);on(window,'pagehide',stop);on(window,'blur',stop);
    on(document,'tn-art-ready',draw);
    if(reduced.addEventListener)on(reduced,'change',stop);
    if(log)off.push(log.subscribe(location));
    if(window.ResizeObserver){
      const ro=new ResizeObserver(resize);ro.observe(canvas);off.push(()=>ro.disconnect());
    }else on(window,'resize',resize);
    if(window.IntersectionObserver){
      const io=new IntersectionObserver(entries=>{if(!entries[entries.length-1].isIntersecting){cabinet?.offscreen();if(playing)stop()}});
      io.observe(canvas);off.push(()=>io.disconnect());
    }
    const api={update,setPaused(v){if(v){cabinet?.stop();stop()}},refreshArea(){if(!dead&&!playing&&!log?.moving)picture()},destroy};
    mounts.set(host,api);picture();resize();ui();return api;
  }
  window.TNFreeDrive={mount};
})();
