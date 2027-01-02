/* Project only public schedule labels into the isolated player. No new feed,
   permissions or background timer. Re-evaluate the real clock on each ping. */
(function(w){
 'use strict';
 const clean=v=>typeof v==='string'&&!/https?:\/\//i.test(v)?v.replace(/\s+/g,' ').trim().slice(0,100):'';
 function fresh(feed,now){
   if(feed?.snapshot||!Array.isArray(feed?.days)||!Number.isFinite(now))return false;
   const stamp=/^(\d{4}-\d\d-\d\d) (\d\d:\d\d)$/.exec(feed.at);
   if(!stamp)return false;
   const source=Date.parse(stamp[1]+'T'+stamp[2]+':00+09:00');
   return Number.isFinite(source)&&now>=source&&now-source<=48*3600000&&
     new Date(source+32400000).toISOString().slice(0,16).replace('T',' ')===feed.at
 }
 function available(){
   const now=Date.now();
   if(typeof evData==='undefined'||typeof evReadFailed!=='undefined'&&evReadFailed||!fresh(evData,now))return false;
   const night=new Date(now+7200000).toISOString().slice(0,10);
   return evData.days.some(d=>d?.d===night&&!d.last&&Array.isArray(d.list))
 }
 function upcoming(feed,now,title=x=>x.t){
   if(!fresh(feed,now))return [];
   const events=new Map();
   for(const day of feed.days){
     if(day?.last||!/^\d{4}-\d\d-\d\d$/.test(day?.d)||!Array.isArray(day.list))continue;
     const base=Date.parse(day.d+'T00:00:00+09:00');
     if(!Number.isFinite(base)||new Date(base+32400000).toISOString().slice(0,10)!==day.d)continue;
     for(const x of day.list){
       const venue=clean(x?.v);
       if(!venue||x.k==='hanyu'||x.k==='barasi')continue;
       for(const edge of ['e','s']){
         const mt=/^([012]?\d|30):([0-5]\d)$/.exec(x[edge]);
         if(!mt)continue;
         const h=Number(mt[1]),at=base+((h<7?h+24:h)*60+Number(mt[2]))*60000;
         if(at<=now||at-now>30*60000)continue;
         const what=edge==='s'?(clean(x.sk)||'開演'):(clean(x.ek)||'終演')+(x.g?'予定':'');
         const name=clean(title(x)),key=JSON.stringify([venue,name,what,at]);
         events.set(key,{at,what:what.slice(0,9),venue,name,time:String(h%24).padStart(2,'0')+':'+mt[2]})
       }
     }
   }
   return Array.from(events.values()).sort((a,b)=>a.at-b.at)
 }
 function current(){
   try{
     if(typeof evData==='undefined'||!evData||typeof evReadFailed!=='undefined'&&evReadFailed)return [];
     return upcoming(evData,Date.now(),typeof evTitleTxt_==='function'?evTitleTxt_:undefined)
   }catch{return []}
 }
 // This function crosses into the local game as source. It has no references
 // to the parent window or private data, and uses the game's own wardrobe.
 function install(d){
   const stage=document.getElementById('lcd');
   const box=document.createElement('section'),style=document.createElement('style');
   const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
   box.id='tnEventMeter';box.hidden=true;box.setAttribute('aria-label','イベント予告');
   box.innerHTML='<div class="em-face"><canvas width="250" height="380"></canvas><b></b></div>'+
    '<div class="em-case"><div class="em-top"><i>館内放送です</i><span></span><small></small></div>'+
    '<div class="em-read"><strong></strong><p></p><div class="em-dial"><b>あと</b><canvas width="184" height="146"></canvas><b>分</b><em>急げ！</em></div></div></div>'+
    '<button type="button" aria-label="予告を閉じる">×</button>';
   style.textContent=[
    '#tnEventMeter{position:fixed;z-index:19;display:grid;grid-template-columns:24% minmax(0,1fr);align-items:center;background:repeating-linear-gradient(115deg,#12364124 0 2px,transparent 2px 9px),radial-gradient(ellipse at 12% 60%,#497c75,#071926 45%,#030916);overflow:hidden;container-type:size;text-align:left;color:#dffff2;font:800 13px/1.22 system-ui,sans-serif}',
    '#tnEventMeter[hidden]{display:none!important}',
    '#tnEventMeter *{margin:0;padding:0;min-width:0;box-sizing:border-box;font-style:normal;letter-spacing:normal;text-shadow:none}',
    '#tnEventMeter .em-face{position:relative;height:100cqh;overflow:hidden}',
    '#tnEventMeter .em-face canvas{position:absolute;width:125%;left:-11%;height:100%;object-fit:cover;object-position:center}',
    '#tnEventMeter .em-face b{position:absolute;bottom:4cqh;left:0;width:100%;color:#fff;text-align:center;font-size:min(4cqw,9cqh);background:#08131cdb;padding:1cqh 0}',
    '#tnEventMeter .em-case{margin:3cqh 2cqw 3cqh 0;height:94cqh;border:1px solid #68797b;box-shadow:0 3px 7px #0009,inset 0 1px #9da3a5;border-radius:3cqw;background:linear-gradient(#485154,#252a30 22%,#14171b 78%,#373e43);padding:2cqh 1.8cqw 3cqh;display:flex;flex-direction:column;gap:1.6cqh}',
    '#tnEventMeter .em-top{display:flex;height:16cqh;align-items:center;gap:1.6cqw;color:#f1f4f6;font-size:min(3.8cqw,9cqh);font-variant-numeric:tabular-nums}',
    '#tnEventMeter .em-top i{color:#ffdf88;background:#361b11;border:1px solid #dca963;border-radius:3px;padding:0 1cqw;font-size:min(3.4cqw,8cqh)}',
    '#tnEventMeter .em-top small{font-size:3cqw;color:#bad7ce}',
    '#tnEventMeter button{display:grid;place-items:center;position:absolute;top:0;right:1cqw;background:none;border:0;color:white;min-height:0;width:10cqw;height:25cqh;font-size:min(6cqw,13cqh);box-shadow:none}',
    '#tnEventMeter .em-read{flex:1;display:grid;grid-template-rows:1fr 1.75fr 2fr;align-items:center;padding:1.5cqh 2.1cqw;border-radius:1.6cqw;box-shadow:inset 0 3px 7px #000,0 1px 1px #788281;background:radial-gradient(#10342a .6px,transparent .8px) 0 0/3px 3px,#00130f;color:#7dffac;overflow:hidden}',
    '#tnEventMeter .em-read strong,#tnEventMeter .em-read p{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;-webkit-line-clamp:1;line-height:1.2;font-size:min(4.8cqw,10cqh);text-shadow:0 0 4px #30ef7466}',
    '#tnEventMeter .em-read p{color:#bdffd6;font-weight:600;font-size:min(3.8cqw,8cqh);-webkit-line-clamp:2}',
    '#tnEventMeter .em-dial{display:flex;gap:1cqw;align-items:center;font-size:min(4.6cqw,10cqh);white-space:nowrap}',
    '#tnEventMeter .em-dial canvas{width:18cqw;height:26cqh;object-fit:contain;filter:drop-shadow(0 0 3px #00d59266)}',
    '#tnEventMeter .em-dial em{color:#ffd370;font-size:min(5.2cqw,11cqh);margin-left:auto}',
    '@media(prefers-reduced-motion:no-preference){#tnEventMeter:not([hidden]) .em-case{animation:em-intro .28s ease-out}@keyframes em-intro{from{transform:translateY(60%);opacity:.2}}}'
   ].join('\n');
   document.head.append(style);document.body.append(box);
   const q=s=>box.querySelector(s),face=q('.em-face canvas').getContext('2d'),digits=q('.em-dial canvas').getContext('2d');
   const segments=[63,6,91,79,102,109,125,7,127,111];
   function display(n){
     digits.clearRect(0,0,184,146);
     const rects=[[14,5,59,10],[72,14,10,55],[72,77,10,55],[14,132,59,10],[5,77,10,55],[5,14,10,55],[14,68,59,10]];
     String(n).padStart(2,'0').split('').forEach((digit,i)=>{
       rects.forEach(([x,y,w,h],j)=>{
         digits.fillStyle=(segments[digit]&(1<<j))?'#70ff9c':'#0d3a28';
         digits.fillRect(i*94+x,y,w,h)
       })
     });
     q('.em-dial').setAttribute('aria-label','あと'+n+'分、急げ！')
   }
   function fit(){
     const r=stage.getBoundingClientRect();
     Object.assign(box.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'})
   }
   let hero=0,raf=0,prior=0,live=null,until=0,gap=0;
   const recent=new Map();
   function paint(t){
     if(box.hidden)return;
     if(Date.now()>=until||Date.now()>=live.at||d.town||d.menuOpen||document.hidden||d.meterBusy||d.panel74?.active||document.querySelector('dialog[open]'))return hide();
     if(t-prior>80){
       const id='dskajp'[hero],look=window.Movie33?.find(id)||window.Closet33.look({},id);
       face.clearRect(0,0,250,380);face.save();
       window.Avatar33.draw(face,look,125,160,153,t/1000,{talk:true,power:0});
       face.restore();prior=t
     }
     raf=requestAnimationFrame(paint)
   }
   function hide(){
     if(live)gap=Date.now()+16000;
     live=null;box.hidden=true;cancelAnimationFrame(raf);
     if(d.meterOpen){d.meterOpen=false;d.challenge?.hold(!!(d.town||d.menuOpen))}
   }
   q('button').onclick=hide;
   addEventListener('resize',()=>{if(!box.hidden)fit()});
   let start;
   stage.parentElement.addEventListener('touchstart',e=>{
     start=e.touches.length===1&&!e.target.closest('button,input,a')?e.touches[0]:null
   },{passive:true});
   stage.parentElement.addEventListener('touchend',e=>{
     const a=start,b=e.changedTouches[0];start=null;
     if(!a||!b||d.town||d.menuOpen||d.panel74?.active||document.querySelector('dialog[open]'))return;
     const dx=Math.abs(a.clientX-b.clientX);
     if(dx>52&&dx>1.7*Math.abs(a.clientY-b.clientY))d.send({kind:'cabinet',action:'town'})
   },{passive:true});
   return events=>{
     const now=Date.now();
     if(!events.length||document.hidden||d.town||d.menuOpen||d.panel74?.active||d.meterBusy||
        document.querySelector('dialog[open]')||!window.Avatar33?.draw||!window.Closet33)return hide();
     const key=e=>JSON.stringify([e.at,e.what,e.venue,e.name]);
     for(const [k,at] of recent)if(at<=now)recent.delete(k);
     if(live&&(!events.some(e=>key(e)===key(live))||now>=until||live.at<=now))hide();
     if(!live){
       if(gap>now)return;
       const index=events.findIndex(e=>e.at>now&&!recent.has(key(e)));
       if(index<0)return;
       live=events[index];until=now+9500;
       recent.set(key(live),Math.min(live.at,now+(live.at-now<=300000?90000:300000)));
       hero=Math.floor(Math.random()*6);q('.em-face b').textContent=names[hero];
       q('.em-top span').textContent=live.time+' '+live.what;
       q('.em-top small').textContent=events.length>1?(index+1)+'/'+events.length:'';
       q('.em-read strong').textContent=live.venue;
       q('.em-read p').textContent=live.name||live.what+'のご案内';
       box.setAttribute('aria-label',live.venue+' '+live.name+' '+live.time+' '+live.what);
       fit();box.hidden=false;d.meterOpen=true;d.challenge?.hold(true);raf=requestAnimationFrame(paint)
     }
     display(Math.ceil((live.at-now)/60000))
   }
 }
 w.TNEventMeter=Object.freeze({upcoming,current,available,install})
})(window);
