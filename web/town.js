/* A second, quiet screen of the same parked cabinet. No GPS, network or wallet. */
(function(w){
 'use strict';
 const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
 const labels={food:'ごはん',water:'お水',toilet:'トイレ',clean:'洗う'};
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const rand=(a,b)=>a+Math.random()*(b-a);
 function clock(time){
   const d=new Date(time+32400000),h=d.getUTCHours(),m=d.getUTCMinutes();
   return {hour:h+m/60,text:(h<5?'深夜':h<9?'朝':h<16?'昼':h<19?'夕方':'夜')+' '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
 }
 function needs(p){
   p.weak=p.food<=0||p.water<=0;
   p.need=p.weak?(p.water<=0?'water':'food'):p.dirty?'clean':p.toilet>=77?'toilet':
      Math.min(p.food,p.water)<=25?(p.water<p.food?'water':'food'):''
 }
 function create(saved){
   const valid=Array.isArray(saved)&&saved.length===6;
   return names.map((_,i)=>{
     const v=valid&&saved[i];
     const get=(k,f,l=0,h=100)=>Number.isFinite(v?.[k])?clamp(v[k],l,h):f;
     const p={x:get('x',38+i*61,19,365),y:get('y',i%2?192:170,161,200),
       food:get('food',i===0?28:rand(55,96)),water:get('water',i===3?19:rand(51,99)),
       toilet:get('toilet',i===2?79:rand(10,55)),dirty:v?.dirty===true,
       dir:i<3?1:-1,wait:rand(.2,3),walking:false,action:'',goal:null,service:'',time:0};
     needs(p);return p
   })
 }
 function snapshot(people){
   return people.map(({x,y,food,water,toilet,dirty})=>({x,y,food,water,toilet,dirty}))
 }
 function help(p,action){
   if(!Object.hasOwn(labels,action)||p.action||p.service)return false;
   const at=w.TNTownArt.targets[action==='clean'?'water':action];
   // Bring food and water to someone who has collapsed. Escort them to the WC.
   p.service=action;p.goal=p.weak&&action!=='toilet'?{x:p.x,y:p.y}:at;
   p.wait=0;
   return true
 }
 function arrive(p){
   p.action=p.service;p.service='';p.time=2.1;
   if(p.action==='food'||p.action==='water'){
     p[p.action]=100;p.toilet=Math.min(99,p.toilet+(p.action==='food'?9:13))
   }
   if(p.action==='toilet')p.toilet=0;
   if(p.action==='clean')p.dirty=false;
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
 function step(people,dt){
   for(const [i,p] of people.entries()){
     p.walking=false;
     p.food=Math.max(0,p.food-dt*(.115+.011*i));
     p.water=Math.max(0,p.water-dt*(.165+.008*(5-i)));
     if(!p.dirty&&p.service!=='toilet'&&p.action!=='toilet'){
       p.toilet+=dt*(.173+.008*i);
       if(p.toilet>=100){p.dirty=true;p.toilet=0}
     }
     needs(p);
     if(p.action){
       p.time-=dt;
       if(p.time<=0){p.action='';p.wait=.5}
       continue
     }
     if(p.weak&&!p.service){p.goal=null;continue}
     if(!p.goal){
       if((p.wait-=dt)>0)continue;
       p.goal=destination(people,p)
     }
     let dx=p.goal.x-p.x,dy=p.goal.y-p.y,dist=Math.hypot(dx,dy);
     const speed=p.service?82:10+i*1.25;
     if(dist<=speed*dt){
       p.x=p.goal.x;p.y=p.goal.y;p.goal=null;
       p.wait=rand(1.2,5.5);
       if(p.service)arrive(p);
       continue
     }
     if(Math.abs(dx)>1)p.dir=Math.sign(dx);
     const x=p.x+speed*dt*dx/dist,y=p.y+speed*dt*dy/dist;
     if(!p.service&&people.some(o=>o!==p&&Math.hypot(o.x-x,o.y-y)<23&&
       Math.hypot(o.x-p.x,o.y-p.y)>Math.hypot(o.x-x,o.y-y))){
       p.goal=null;p.wait=rand(.4,1.4);p.dir*=-1;continue
     }
     p.walking=true;p.x=x;p.y=y
   }
 }
 function mount(host,key,onSwitch){
   const art=w.TNTownArt,store=key+'/town.v1';
   let saved;try{saved=JSON.parse(w.localStorage.getItem(store))}catch{}
   const people=create(saved?.people);
   let selected=Number.isInteger(saved?.selected)?clamp(saved.selected,0,5):2;
   let town=false,enabled=false,dead=false,frame=0,last=0,next=0,elapsed=0,dirty=false,swipe,ignore=0,wall=0;
   const nav=document.createElement('div'),panel=document.createElement('section');
   nav.className='town-tabs';nav.setAttribute('role','group');nav.setAttribute('aria-label','停車中の画面');
   nav.innerHTML='<button type="button" aria-pressed="true"><i aria-hidden="true">777</i> スロット</button><button type="button" aria-pressed="false"><i aria-hidden="true"></i> みんなの街</button>';
   panel.className='town-panel';panel.hidden=true;panel.setAttribute('aria-label','みんなの街');
   panel.innerHTML='<div class="town-window"><canvas width="384" height="216" aria-label="街を歩く6人。お世話したい人を選べます"></canvas><time></time><span class="town-tip"></span></div>'+
     '<div class="town-list"></div><div class="town-condition"><b role="status"></b><span>満腹</span><i></i><span>水分</span><i></i><span>便意</span><i></i></div><div class="town-care"></div>';
   host.classList.add('tn-neighborhood');host.append(panel,nav);
   const canvas=panel.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false});
   const list=panel.querySelector('.town-list'),care=panel.querySelector('.town-care');
   const status=panel.querySelector('b'),bars=panel.querySelectorAll('i'),time=panel.querySelector('time'),tip=panel.querySelector('.town-tip');
   const write=(n,v)=>{if(n.textContent!==v)n.textContent=v};
   function save(){
     if(!dirty)return;
     try{w.localStorage.setItem(store,JSON.stringify({people:snapshot(people),selected}));dirty=false}catch{}
   }
   const choose=i=>{if(enabled&&town){selected=i;dirty=true;refresh()}};
   const crew=names.map((name,i)=>{
     const b=document.createElement('button');b.type='button';
     const face=document.createElement('canvas');face.width=face.height=22;art.icon(face.getContext('2d'),i);
     b.append(face,name);b.onclick=()=>choose(i);list.append(b);return b
   });
   const actions=Object.keys(labels).map(k=>{
     const b=document.createElement('button');b.type='button';b.dataset.care=k;
     b.textContent=labels[k];care.append(b);
     b.onclick=()=>{
       if(!enabled||!town)return;
       if(help(people[selected],k)){dirty=true;refresh()}
     };
     return b
   });
   function refresh(){
     const p=people[selected];
     crew.forEach((b,i)=>{
       b.setAttribute('aria-pressed',String(i===selected));
       b.toggleAttribute('data-need',!!people[i].need);
       b.setAttribute('aria-label',names[i]+(people[i].need?'　'+labels[people[i].need]:''))
     });
     const state=p.service?'移動中':p.action?({food:'もぐもぐ',water:'ごくごく',toilet:'すっきり',clean:'ぴかぴか'})[p.action]:
       p.weak?'ぐったり':p.dirty?'うんちまみれ':p.need?labels[p.need]+'！':p.walking?'お散歩中':'ひとやすみ';
     write(status,state);
     write(tip,names[selected]+'　'+(p.weak?labels[p.need]+'をお願い…':p.dirty?'洗ってほしい…':p.need==='toilet'?'トイレに連れてって！':state));
     [p.food,p.water,p.toilet].forEach((v,i)=>{
       bars[i].style.setProperty('--amount',Math.round(v)+'%');
       bars[i].toggleAttribute('data-low',i===2?v>=77:v<=25);
       bars[i].setAttribute('aria-label',Math.round(v)+'%')
     });
     for(const b of actions){
       const k=b.dataset.care;
       b.disabled=!!(p.action||p.service)||(k==='clean'&&!p.dirty);
       b.toggleAttribute('data-needed',k===p.need)
     }
   }
   function draw(now){
     if(!enabled||!town||dead)return;
     frame=w.requestAnimationFrame(draw);
     if(now-last<65&&last)return;
     const dt=last?clamp((now-last)/1000,0,.25):0;
     last=now;elapsed+=dt;wall+=dt;dirty=true;
     step(people,dt);
     const jst=clock(Date.now());
     art.draw(c,{people,selected,now:elapsed*1000,hour:jst.hour});
     if(now>=next){write(time,jst.text);refresh();next=now+380}
     if(wall>12){save();wall=0}
   }
   function sync(){
     if(enabled&&town){
       if(!frame){last=next=0;refresh();frame=w.requestAnimationFrame(draw)}
     }else if(frame){
       w.cancelAnimationFrame(frame);frame=0;save()
     }
   }
   function select(on){
     if(dead||!enabled||town===on)return;
     town=on;panel.hidden=!town;host.classList.toggle('town-visible',town);
     nav.children[0].setAttribute('aria-pressed',String(!town));nav.children[1].setAttribute('aria-pressed',String(town));
     onSwitch(town);sync()
   }
   nav.children[0].onclick=()=>select(false);nav.children[1].onclick=()=>select(true);
   canvas.onclick=e=>{
     if(performance.now()<ignore)return;
     const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*384/r.width,y=(e.clientY-r.top)*216/r.height;
     let best=31,index=-1;
     people.forEach((p,i)=>{const d=Math.hypot(x-p.x,y-p.y+14);if(d<best){best=d;index=i}});
     if(index!==-1)choose(index)
   };
   function begin(e){
     swipe=e.touches.length===1&&!e.target.closest('button,input,summary,a')?e.touches[0]:null
   }
   function end(e){
     const p=swipe;swipe=null;if(!p||!e.changedTouches.length)return;
     const dx=e.changedTouches[0].clientX-p.clientX,dy=e.changedTouches[0].clientY-p.clientY;
     if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.7){ignore=performance.now()+400;select(!town)}
   }
   host.addEventListener('touchstart',begin,{passive:true});
   host.addEventListener('touchend',end,{passive:true});
   return {get town(){return town},select,
     update(on){
       if(enabled===on)return;
       enabled=on;nav.inert=panel.inert=!on;sync()
     },
     destroy(){
       dead=true;enabled=false;sync();save();
       host.removeEventListener('touchstart',begin);host.removeEventListener('touchend',end);
       nav.remove();panel.remove();host.classList.remove('tn-neighborhood','town-visible')
     }}
 }
 w.TNTown=Object.freeze({mount,clock,create,step,help,snapshot})
})(window);
