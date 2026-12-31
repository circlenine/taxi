// Five pots, one crop per pot. Only the deadlines run while the page is asleep.
// No time debt, no spoiling and no interval that could duplicate an award.
(function(w){
 'use strict';
 const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ',
   'たこ焼き','桜吹雪','クリームソーダ','喫茶店','柴犬','三毛猫',
   '観覧車','かに道中','通天閣','大阪城','ジンベエザメ','水上バス',
   '月うさぎ','朝焼け','流れ星','虹の橋','王冠','水都の竜'];
 const plates=['4556','1364','7143','5689','773','855'];
 const families=['街の仲間','おやつと動物','大阪名所','空の宝物'];
 const groups=[[0,1,2,3,4,5],[6,7,8,9,10,11],[12,13,14,15,16,17],[18,19,20,21,22,23]];
 const local={namba:13,bay:16,umeda:12,castle:15,tennoji:14,city:17};
 // Keep stamp order stable across changes in the directory.
 const spots=['home','grass','pier','garage','hall','casino','room','salon'];
 const seconds=[55,95,145,225,360];
 const center=i=>44+74*i;
 const integer=(n,l,h)=>Number.isSafeInteger(n)&&n>=l&&n<=h;
 const count=v=>integer(v,0,999999)?v:0;
 const total=g=>g.counts.reduce((n,v)=>n+v,0);
 const known=g=>g.counts.filter(Boolean).length;
 const completed=(g,set)=>groups[set].every(id=>g.counts[id]>0);
 function restore(raw,now,me){
   const counts=names.map((_,id)=>count(raw?.counts?.[id]));
   const start=[6,10,integer(me,0,5)?me:1,8,16],wait=[0,11,0,26,0];
   const beds=seconds.map((d,i)=>{
     const old=raw?.beds?.[i];
     if(integer(old?.id,0,23)&&integer(old.until,0,8640000000000000)){
       return {id:old.id,until:Math.min(now+d*1000,old.until),water:old.water===true}
     }
     return {id:start[i],until:now+(raw?d:wait[i])*1000,water:false}
   });
   return {counts,beds,stamps:spots.map((_,i)=>raw?.stamps?.[i]===true),star:counts[raw?.star]&&integer(raw.star,0,23)?raw.star:-1}
 }
 function drawNext(g,i,now,district,rng){
   const hour=new Date(now+32400000).getUTCHours();
   const n=total(g),pool=[...groups[0],...groups[1],...groups[2]];
   if(n>=5)pool.push(18,19,20);
   if(n>=12)pool.push(21,22);
   if(n>=24)pool.push(23);
   const pick=a=>a[Math.floor(rng()*a.length)];
   // Prefer a missing model at regular milestones. Every model remains
   // obtainable from home, without GPS or having to play at a certain hour.
   const unowned=pool.filter(id=>!g.counts[id]&&!g.beds.some(b=>b.id===id));
   if(unowned.length&&n%3===0)return pick(unowned);
   const bonus=[local[district]??17,6,10,11];
   if(n>=5)bonus.push(hour<5||hour>=18?18:hour<10?19:20);
   if(n>=12&&i===4)bonus.push(21,22);
   if(n>=24&&i===4)bonus.push(23);
   return pick(pool.concat(bonus,bonus))
 }
 function gather(g,indices,now,district,rng=Math.random){
   const rewards=[];
   for(const i of new Set(indices)){
     const bed=g.beds[i];
     if(!integer(i,0,4)||!bed||bed.until>now)continue;
     const id=bed.id,first=!g.counts[id],set=Math.floor(id/6);
     g.counts[id]=Math.min(999999,g.counts[id]+1);
     const complete=first&&completed(g,set);
     rewards.push({id,i,first,complete,coins:(first?8:2)+(set===3?4:0)+(complete?30:0)});
     const d=seconds[i]*1000;
     g.beds[i]={id:drawNext(g,i,now,district,rng),until:now+d,water:false}
   }
   return rewards
 }
 function water(g,i,now){
   const bed=g.beds[i];
   if(!integer(i,0,4)||!bed||bed.water||now>=bed.until)return false;
   bed.until=now+Math.ceil((bed.until-now)*.5);bed.water=true;
   return true
 }
 const hit=(x,y)=>x>=0&&x<384&&y>=53&&y<=146?Math.max(0,Math.min(4,Math.floor((x-7)/74))):-1;
 const left=(bed,now)=>Math.max(0,Math.ceil((bed.until-now)/1000));
 function countdown(n){
   return n>=60?Math.floor(n/60)+'分'+String(n%60).padStart(2,'0')+'秒':n+'秒'
 }
 // Paint the riverside glasshouse on the same grid as the game. Cache
 // scenery between light phases and draw only the moving parts each tick.
 function scene(){
   let back,base,stamp='';
   const {round,sin,cos,PI}=Math;
   function pen(c){
     const box=(x,y,a,b,v)=>{c.fillStyle=v;c.fillRect(round(x),round(y),a,b)};
     const oval=(x,y,a,b,v)=>{
       for(let j=-b;j<=b;j++){
         const r=round(a*Math.sqrt(1-j*j/(b+.25)**2));
         box(x-r,y+j,r*2+1,1,v)
       }
     };
     function spark(x,y,r,col){
       box(x-r,y,2*r+1,1,col);box(x,y-r,1,2*r+1,col);box(x-1,y-1,3,3,col);box(x,y,1,1,'#ffffff')
     }
     function glow(x,y,r,col){
       const g=c.createRadialGradient(x,y,0,x,y,r);
       g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
       box(x-r,y-r,r*2,r*2,g)
     }
     return {box,oval,spark,glow}
   }
   const ink='#121933',butter='#ffedb2',honey='#ffbd52',jade='#78efbc';
   function terrace(c,{tint,mix}){
     const {box,oval,glow}=pen(c);
     let k=17;
     const roll=n=>Math.floor(n*((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296));
     const stone=tint(0xad7970,0x864963,0x383154);
     const floor=tint(0xf0bf90,0xd58778,0x635780);
     const edge=tint(0x914a37,0x643744,0x302446);
     const greens=['#103446','#12524c','#218360','#56b86c','#b9ea7c'];
     function bush(x,y,r){
       oval(x,y,r,r-1,greens[0]);oval(x,y-2,r-1,r-1,greens[1]);
       for(let n=0;n<r*2;n++){
         let u=roll(2*r-2)-r+1,v=Math.floor(Math.sqrt(r*r-u*u)*roll(10)/10);
         box(x+u,y-v-2,2+roll(3),2,greens[(v>r*.4?3:1)+roll(2)])
       }
     }
     for(const side of [0,1]){
       c.save();if(side){c.translate(384,0);c.scale(-1,1)}
       for(let i=0;i<15;i++)bush(roll(10),46+i*5,6+roll(7));
       for(let i=0;i<17;i++)bush(roll(384),135,5+roll(6));
       c.restore()
     }
     box(0,131,384,85,stone);
     for(let j=0;j<9;j++)for(let a=0;a<16;a++){
       const x=a*28-(j%2)*14,y=132+j*9;
       box(x,y,27,8,floor);box(x,y,27,1,'#fff0db3a');box(x,y+1,27,7,roll(2)?'#28265410':'#31153526');
       box(x+3+roll(12),y+3+roll(3),2+roll(9),1,'#ffdfc324')
     }
     box(0,135,384,12,'#21183446');box(0,137,384,6,'#15153036');
     for(const x of [12,82,156,230,304,372]){
       box(x-2,106,4,32,ink);box(x-1,106,1,27,'#9d7280');
       box(x-4,105,8,9,ink);box(x-3,106,6,6,butter);box(x-2,107,4,4,'#ffb441');
       box(x-5,104,10,2,ink);box(x-2,102,4,2,ink);
       if(mix>1)glow(x,108,14,'#ffac5099')
     }
     for(let i=0;i<5;i++){
       const x=center(i);
       oval(x,142,32,5,'#2816327d');
       box(x-26,125,52,14,ink);box(x-23,137,46,5,ink);
       box(x-25,127,50,11,edge);box(x-22,138,44,2,'#633344');
       for(let j=-22;j<=22;j+=8){
         box(x+j,129,6,9,'#aa5040');box(x+j,132,6,4,'#cb7047');box(x+j,131,1,5,'#fcac5c')
       }
       box(x-31,121,62,9,ink);box(x-29,122,58,6,'#ae5442');box(x-29,123,58,2,'#ffd581');box(x-28,125,56,2,'#de814d');
       for(let j=-2;j<3;j++)bush(x+j*11,122,6+roll(3));
       for(let j=0;j<10;j++)box(x-27+roll(52),116+roll(8),2,2,[butter,'#ff7790','#fff'][roll(3)])
     }
     for(let i=0;i<23;i++)bush(i*18,216,7+roll(7));
     for(let i=0;i<25;i++)box(roll(384),204+roll(6),3,2,i%2?honey:'#ff958c')
   }
   function draw(c,s,g,view,ms,now,hour,district){
     const time=ms/1000,scene=w.TNScenery,id=scene.key(district);
     const h=Math.floor(hour*12)/12,key=id+'/'+h;
     if(stamp!==key){
       const plane=()=>{let a=document.createElement('canvas');a.width=384;a.height=216;return a.getContext('2d')};
       const light=w.TNTownArt.lightAt(h);
       back=plane();base=plane();scene.paint(back,id,h,light);terrace(base,light);
       stamp=key
     }
     c.save();c.imageSmoothingEnabled=false;
     c.drawImage(back.canvas,0,0);scene.animate(c,time,h,id,back.canvas);c.drawImage(base.canvas,0,0);
     const {box,oval,spark,glow}=pen(c);
     g.beds.forEach((bed,i)=>{
       const x=center(i),n=left(bed,now),phase=time*2.6+i*1.45;
       const y=119-round(1.6*sin(phase)),remaining=bed.until-now;
       if(!n){
         glow(x,103,42,'#ffb544da');oval(x,119,24,4,'#68342f');oval(x,118,23,3,'#facc55');
         w.TNMinis.draw(c,bed.id,x,y-1,1,ms);
         for(let j=0;j<3;j++){
           const v=phase+2.1*j;
           if(cos(v)>-.6)spark(x+round(26*sin(v)),94+round(20*cos(v)),cos(v)>.3?3:2,butter)
         }
         const tip=round(2*sin(phase))+65;
         for(let j=0;j<7;j++)box(x-7+j,tip+j,15-2*j,2,ink);
         for(let j=0;j<5;j++)box(x-5+j,tip+j+1,11-2*j,1,j?honey:butter)
       }else{
         const amount=1-Math.min(1,remaining/(seconds[i]*1000));
         const v=117-round(9+amount*16),dx=round(1.6*sin(phase));
         oval(x,119,14,3,'#122e39');
         box(x-2,v,5,121-v,ink);box(x-1,v,3,119-v,'#97e876');
         for(const side of [-1,1]){
           const u=x+side*7+dx;
           oval(u,v+4,8,5,ink);oval(u,v+3,7,4,'#37a763');
           box(u-5,v+1,10,2,'#c1fa78');box(u-2,v+4,5,1,'#72d355')
         }
         const r=5+round(amount*5);
         oval(x+dx,v-r+1,r+2,r+2,ink);oval(x+dx,v-r,r,r,bed.water?'#499de3':'#eb6c61');
         oval(x+dx-2,v-r-2,r-3,r-3,bed.water?'#83effa':'#ffb46f');
         box(x+dx-3,v-r-4,3,2,'#fff7dc');
         if(!bed.water){
           const b=v-2*r-12;glow(x,b,12,'#6aecffaa');
           for(let j=0;j<7;j++){const u=Math.floor(j*.7);box(x-u-1,b+j-6,u*2+3,3,ink)}
           oval(x,b+1,5,5,ink);oval(x,b+1,4,4,'#39cfff');box(x-1,b-5,3,5,'#62e6ff');box(x-2,b,2,2,'#edffff')
         }
       }
       box(x-21,127,42,15,ink);box(x-20,128,40,13,n?'#214461':'#804321');
       box(x-19,128,38,1,n?'#61bedb':'#ffc254');
       c.textAlign='center';c.font='bold 11px sans-serif';c.fillStyle=n?'#d6fcff':'#fff4b9';
       c.fillText(n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'収穫',x,139)
     });
     const age=ms-view.walkStart;
     if(view.target!==null){
       const u=view.target;
       for(let dx=1;dx<Math.abs(view.x-u);dx+=8)box(view.x+Math.sign(u-view.x)*dx,177,4,2,butter);
       oval(u,177,13,4,honey);oval(u,176,10,3,'#644456')
     }
     if(age<750)for(let i=0;i<6;i++){
       const a=i*PI/3,r=age*.022;
       box(view.to+cos(a)*r,174+sin(a)*r*.5,2,2,butter)
     }
     if(g.star>=0){
       c.save();c.translate(view.x+(view.x<60?36:view.x>325?-36:-36*view.dir),179);
       c.scale(-view.dir,1);w.TNMinis.draw(c,g.star,0,0,.57,ms);c.restore()
     }else if(s.buddy)w.TNWild.sprite(c,s.buddy,view.x+(view.x<48?30:-30),178,1,ms,view.dir);
     for(const [i,p] of s.remote.entries())if(p&&p.area==='home'&&!p.auto&&!p.below){
       w.TNTownArt.driver(c,{...p,y:174,labelled:true},i,time,false)
     }
     w.TNTownArt.driver(c,{...s.people[s.selected],x:view.x,y:180,dir:view.dir,walking:view.target!==null,
       labelled:true,action:'',weak:false,below:false,vehicle:0},s.selected,time,true);
     for(const f of view.effects){
       const u=(ms-f.at)/750;
       if(u<0||u>1)continue;
       const x=center(f.i);c.save();c.globalAlpha=1-u*u;
       for(let i=0;i<10;i++){
         const t=PI*i/5,r=9+25*u;
         spark(x+cos(t)*r,95+sin(t)*r-20*u,2,i%2?butter:jade)
       }
       if(f.id!=null)w.TNMinis.draw(c,f.id,x+(338-x)*u*u,116-83*u-32*sin(PI*u),1-.62*u,ms);
       c.restore()
     }
     c.restore()
   }
   return draw
 }
 w.TNGarden=Object.freeze({names,plates,groups,families,spots,restore,total,known,completed,gather,water,hit,center,left,countdown,scene})
})(window);
