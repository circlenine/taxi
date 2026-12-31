/* Town simulation. Time advances only during active play. */
(function(w){
 'use strict';
 const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
 const labels={food:'ごはん',water:'お水',toilet:'トイレ'};
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const wcStart=[14,39,65,26,52,5];
 const cleanSeconds=value=>Number.isFinite(value)?clamp(value,0,180):0;
 const rand=(a,b)=>a+Math.random()*(b-a);
 function clock(time){
   const d=new Date(time+32400000),h=d.getUTCHours(),m=d.getUTCMinutes();
   return {hour:h+m/60,text:(h<5?'深夜':h<9?'朝':h<16?'昼':h<19?'夕方':'夜')+' '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
 }
 function required(p,k){
   return k==='toilet'?p.toilet>=77:(k==='food'||k==='water')&&p[k]<=25
 }
 function needs(p){
   p.weak=p.food<=0||p.water<=0;
   p.need=p.weak?(p.water<=0?'water':'food'):required(p,'toilet')?'toilet':
      required(p,'food')||required(p,'water')?(p.water<p.food?'water':'food'):''
 }
 function create(saved){
   const valid=Array.isArray(saved)&&saved.length>=6;
   return names.map((_,i)=>{
     const v=valid&&saved[i];
     const get=(k,f,l=0,h=100)=>Number.isFinite(v?.[k])?clamp(v[k],l,h):f;
     const p={x:get('x',32+(i%6)*61+(i>=6?9:0),19,365),y:get('y',i>=6?(i>11?162:183):i%2?192:170,161,200),
       food:get('food',i===0?28:rand(55,96)),water:get('water',i===3?19:rand(51,99)),
       toilet:get('toilet',wcStart[i%6]+4*Math.floor(i/6)),
       dir:i<3?1:-1,wait:rand(.2,3),walking:false,action:'',goal:null,service:'',time:0};
     needs(p);return p
   })
 }
 function snapshot(people){
   return people.map(({x,y,food,water,toilet})=>({x,y,food,water,toilet}))
 }
 function help(p,action){
   if(!Object.hasOwn(labels,action)||p.action||p.service)return false;
   const at=w.TNTownArt.targets[action];
   // Bring food and water to someone who has collapsed. Escort them to the WC.
   p.destination=null;p.service=action;p.goal=p.weak&&action!=='toilet'?{x:p.x,y:p.y}:at;
   p.wait=0;
   return true
 }
 function arrive(p){
   p.action=p.service;p.service='';p.time=2.1;
   if(p.action==='food'||p.action==='water'){
     const extra=(1-p[p.action]/100)*(p.action==='food'?4:5);
     p[p.action]=100;
     if(p.toilet<99)p.toilet=Math.min(99,p.toilet+extra)
   }
   if(p.action==='toilet')p.toilet=0;
   needs(p)
 }
 function destination(people,p){
   const {left,right,top,bottom}=w.TNTownArt.bounds;
   let best,score=-Infinity;
   for(let j=0;j<12;j++){
     const x=rand(left,right),y=rand(top,bottom);
     const space=Math.min(...people.filter(o=>o!==p).map(o=>Math.hypot(x-(o.goal||o).x,y-(o.goal||o).y)));
     const q=Math.min(50,space)-Math.abs(Math.hypot(x-p.x,y-p.y)-55)*.12;
     if(q>score){best={x,y};score=q}
   }
   return best
 }
 function step(people,dt,world){
   // Keep the town-wide pace similar when more members join. The post-clean
   // grace period runs only on simulation ticks, never from wall-clock time.
   const pace=Math.min(1,6/people.length);
   const protectedDt=Math.min(cleanSeconds(world?.cleanTime),dt);
   if(protectedDt>0)world.cleanTime=Math.max(0,world.cleanTime-protectedDt);
   for(const [i,p] of people.entries()){
     p.walking=false;
     if(world?.remote?.[i]||p.below)continue;
     p.food=Math.max(0,p.food-dt*(.115+.011*i));
     p.water=Math.max(0,p.water-dt*(.165+.008*(5-i)));
     if(p.service!=='toilet'&&p.action!=='toilet'){
       const rate=(.082+.003*(i%6))*pace;
       if(protectedDt>0)p.toilet=Math.min(99.99,p.toilet+protectedDt*rate);
       p.toilet+=(dt-protectedDt)*rate;
       if(p.toilet>=100){if(world)world.mess=Math.min(120,world.mess+12);p.toilet=0}
     }
     needs(p);
     if(p.action){
       p.time-=dt;
       if(p.time<=0){p.action='';p.wait=.5}
       continue
     }
     if(p.weak&&!p.service){p.goal=p.destination=null;continue}
     if(world&&world.area!=='home'&&world.selected===i&&!p.service&&!p.destination)continue
     if(!p.goal){
       if(world?.selected===i&&world.auto===false)continue;
       if((p.wait-=dt)>0)continue;
       p.goal=destination(people,p)
     }
     let dx=p.goal.x-p.x,dy=p.goal.y-p.y,dist=Math.hypot(dx,dy);
     const speed=p.destination?152+(world?.vehicle||0)*21:p.service?102:10+i*1.25;
     if(dist<=speed*dt){
       p.x=p.goal.x;p.y=p.goal.y;p.goal=null;
       p.wait=rand(1.2,5.5);
       if(p.service)arrive(p);
       if(p.destination){
         const dest=p.destination;p.destination=null;
         if(world&&world.selected===i)world.arrived=dest
       }
       continue
     }
     if(Math.abs(dx)>1)p.dir=Math.sign(dx);
     const x=p.x+speed*dt*dx/dist,y=p.y+speed*dt*dy/dist;
     if(!p.destination&&!p.service&&people.some(o=>o!==p&&Math.hypot(o.x-x,o.y-y)<23&&
       Math.hypot(o.x-p.x,o.y-p.y)>Math.hypot(o.x-x,o.y-y))){
       p.goal=null;p.wait=rand(.4,1.4);p.dir*=-1;continue
     }
     p.walking=true;p.x=x;p.y=y
   }
 }
 const count=(x,n=1e8)=>Number.isSafeInteger(x)&&x>0?Math.min(n,x):0;
 const today=now=>new Date(now+32400000).toISOString().slice(0,10);
 const level=s=>1+Math.floor(Math.sqrt(s.xp/25));
 const tasks=[
   ['お世話をする','care',3,15],['草むらで勝利','wins',2,25],
   ['魚を釣り上げる','fish',3,30],['ドライブでコイン獲得','drive',15,25]
 ];
 function rollover(s,now){
   const day=today(now);
   if(s.daily?.date!==day)s.daily={date:day,care:0,wins:0,fish:0,drive:0}
 }
 function restore(raw,now){
   const data=raw&&typeof raw==='object'?raw:{};
   const valid=Array.isArray(data.people)&&data.people.length>=6;
   const s={people:create(data.people),selected:Number.isInteger(data.selected)?clamp(data.selected,0,names.length-1):2,
     area:'home',mess:Math.max(count(data.mess,120),valid&&data.people.some(p=>p?.dirty)?12:0),
     cleanTime:cleanSeconds(data.cleanTime),
     xp:count(data.xp),coins:count(data.coins),best:count(data.best),fish:[],book:[],buddy:null,
     daily:{date:data.daily?.date},lures:count(data.lures,3),charm:count(data.charm,3),
     voice:data.voice===true,auto:data.auto!==false,remote:[],
     style:w.TNSalon?.clean(data.style)||[],closet:w.TNSalon?.owned(data.closet)||[],
     street:w.TNStreet?.clean(data.street),shadow:data.shadow,house:data.house,income:data.income};
   if(data.buddy&&w.TNWild?.roster?.[data.buddy.id]&&Number.isInteger(data.buddy.id)){
     s.buddy={id:data.buddy.id,rare:data.buddy.rare===true,level:clamp(count(data.buddy.level),1,99)}
   }
   for(let i=0;i<(w.TNWild?.roster?.length||0);i++)s.book.push(count(data.book?.[i],3));
   for(let i=0;i<(w.TNFishing?.species?.length||0);i++)s.fish.push(count(data.fish?.[i],999));
   tasks.forEach(([,key])=>s.daily[key]=count(data.daily?.[key]));
   rollover(s,now);
   return s
 }
 function serialize(s){
   const {selected,mess,xp,coins,best,fish,book,buddy,daily,lures,charm,voice}=s;
   return {selected,garden:s.garden,auto:s.auto,style:s.style,closet:s.closet,street:s.street,shadow:s.shadow,house:s.house,income:s.income,mess:Math.ceil(mess),cleanTime:cleanSeconds(s.cleanTime),xp,coins,best,fish,book,buddy,daily,lures,charm,voice,people:snapshot(s.people)}
 }
 function award(s,key,n,xp,coins,now){
   rollover(s,now);
   const before=level(s);
   const task=tasks.find(t=>t[1]===key);
   let bonus=0;
   if(task){
     const old=s.daily[key];
     s.daily[key]+=n;
     if(old<task[2]&&s.daily[key]>=task[2])bonus=task[3]
   }
   s.xp+=xp+(bonus?15:0);
   const up=level(s)-before;
   s.coins+=coins+bonus+10*up;
   return up?names[s.selected]+' Lv.'+level(s)+' にアップ！　+'+(10*up+bonus)+'枚':
     bonus?'今日の目標達成！　ボーナス +'+bonus+'枚':''
 }
 function walk(p,x,y,tag='step'){
   if(p.weak||p.action||p.service)return false;
   p.wait=0;p.destination=tag;p.goal={x:clamp(x,19,365),y:clamp(y,118,202)};
   return true
 }
 function follow(p,tail,dt){
   const dist=Math.hypot(p.x-tail.x,p.y-tail.y);
   if(dist>29){
     const t=Math.min(1-29/dist,dt*195/dist);
     tail.dir=Math.sign(p.x-tail.x)||tail.dir;
     tail.x+=(p.x-tail.x)*t;tail.y+=(p.y-tail.y)*t
   }else if(!p.walking&&dist<23){
     const goal=p.x+(p.x<36?28:p.x>348?-28:p.dir*-28);
     tail.x+=(goal-tail.x)*Math.min(1,dt*7);tail.y+=(p.y-tail.y)*Math.min(1,dt*7)
   }
 }
 function sweep(s){
   if(!(s.mess>0))return false;
   s.mess=0;s.cleanTime=180;return true
 }
 function advance(s,dt){
   step(s.people,dt,s);
   if(s.mess)s.mess=Math.min(120,s.mess+dt*1.65)
 }
 w.TNTown=Object.freeze({create,help,required,sweep,cleanSeconds,step,snapshot,clock,restore,serialize,level,award,rollover,advance,tasks,walk,follow,names,labels,
   mount(...a){return w.TNCityLink.enter(...a)}})
})(window);
