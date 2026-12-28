// TA卍INOTE • Play the original night shift exposures, including when
// the private story is unavailable or the browser declines inline video.
((w)=>{
'use strict';
const cast='kdsjpa';
const cuts=['x0','x1','x2','61','91','k0','60','vk0','D0','62'];
// Index into the 040 reel. Cuts play forward. There is no reverse playback.
const edits=[
 [6,3,4,5],[3,4,6,5],[5,3,6,4],[5,4,6,3],[4,5,3,6],[4,6,3,5],
 [6,3,4,5],[8,4,6,3],[8,4,3,6],[5,3,6,4],[4,6,3,9],[9,6,3,5],
 [5,6,3,4],[6,5,3,4],[5,3,4,6],[3,6,4,5],[6,3,4,5],[5,6,3,4],
 [6,3,5,4],[5,4,6,3],[5,3,4,6],[4,5,6,3],[5,4,5,6],[5,3,6,4],
 [0,4,5,3,6],[4,3,6,5],[5,4,6,3],[3,4,5,6],[4,5,6,3],[6,3,4,5],
 [4,3,6,5],[5,4,6,3],[3,4,5,6],[6,3,4,5],[5,4,6,3],[6,5,3,4]
];
const approach=[0,1,2,3,4,5,6];
const rush=[0,1,2,3,4,5,6,7,3,0,1,2,9,6,3,8,4,0,1,2,6,5,3,9];
function mount(root,foley){
 const flight=w.TNFlight61&&w.TNJackpot61?.(w.TNFlight61());
 const screen=root.querySelector('.np-film'),c=screen.getContext('2d');
 if(!c)return;
 const cache=new Map(),W=960,H=416;
 let alive=true,playing=false,t=0,b=0,at=-1,phase='',now=0,stamp=0,raf=0;
 let active=null,bonus=null,mode='',lastFrame=-1,preview=false;
 const calm=w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function bitmap(key){
   if(!cache.has(key)){
     const im=new Image();cache.set(key,im);
     im.onload=()=>{if(alive){paint()}};
     im.src='film/'+key+'.webp'
   }
   const im=cache.get(key);
   return im.naturalWidth>0&&im.naturalHeight>0?im:null
 }
 // A verified local package supplies the same six 1536 × 1024 sheets as
 // the main player. Keep a street shot until the whole cast has decoded.
 const parts=w.TNEnsemble?.();
 const roster='dskajp';
 const reg={d:[259,218,243],s:[256,215,232],k:[254,216,246],
   a:[263,204,259],j:[275,184,234],p:[255,220,239]};
 let portraits=null,loadId=0;
 function draw(ctx,id,x,y,size,time,opts={}){
   if(!portraits)return;
   const image=portraits[id],turn=opts.turn||0;
   const [cx,cy,width]=reg[id];
   const shout=id==='p'&&opts.mood==='rage';
   const flip=turn*(id==='a'?-1:1)<-.22;
   const scale=size/width;
   ctx.save();ctx.translate(x,y);ctx.scale(flip?-scale:scale,scale);
   ctx.translate(-cx,-cy);
   ctx.drawImage(image,shout?513:1,1,510,510,1,1,510,510);
   if(!shout)parts?.faceParts(ctx,image,opts.talk,opts.blink);
   ctx.restore()
 }
 const art={TNReelFoil:w.TNReelFoil,onReelArtReady(){if(alive)art.TNReels.legend(root)},
   Cast39:{available:()=>!!portraits,warm(){},draw}};
 w.TNReelArt(art);art.TNReels.legend(root);
 async function useCast(sheets){
   if(!alive||!sheets)return;
   const request=++loadId;
   const result=Object.create(null);
   try{
     await Promise.all([...roster].map(async id=>{
       const entry=sheets[id],im=new Image();
       const url=URL.createObjectURL(entry.blob);
       try{
         im.decoding='async';
         await new Promise((ok,fail)=>{im.onload=ok;im.onerror=fail;im.src=url});
         if(im.naturalWidth!==1536||im.naturalHeight!==1024)throw Error('portrait');
         if(!alive||request!==loadId)return;
         const sheet=document.createElement('canvas');
         sheet.width=id==='p'?1024:512;sheet.height=512;
         const g=sheet.getContext('2d');
         // Only the neutral exposure and the bell's shout go to the drum.
         g.drawImage(im,0,0,512,512,0,0,512,512);
         if(id==='p')g.drawImage(im,512,512,512,512,512,0,512,512);
         parts?.register(sheet,im,entry.name);
         result[id]=sheet
       }finally{im.onload=im.onerror=null;URL.revokeObjectURL(url)}
     }))
   }catch{return}
   if(!alive||request!==loadId)return;
   portraits=result;
   art.Cast39={...art.Cast39};
   root.classList.toggle('np-cast-ready',true);
   art.TNReels.legend(root);paint()
 }
 // Attach muted players in the visible viewport. A failed, stale, or seeking
 // player never holds the last frame: use the same cut from the old atlases.
 function movie(file){
   const v=document.createElement('video');
   if(typeof v.play!=='function')return null;
   v.defaultMuted=v.muted=v.playsInline=true;v.preload='auto';
   v.setAttribute('playsinline','');v.setAttribute('muted','');
   v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;
   v.className='np-source';v.src='film/'+file+'.mp4';
   screen.parentNode.append(v);
   return {v,last:-1,since:0,seek:-1,attempt:-1,pending:false}
 }
 function pause(p){if(p&&!p.v.paused)p.v.pause()}
 function start(p){
   if(!p||!playing||p.pending||!p.v.paused||p.v.error||now-p.attempt<.75)return;
   p.attempt=now;p.pending=true;
   const done=()=>{p.pending=false;if(!alive||p!==active||!playing)pause(p)};
   try{Promise.resolve(p.v.play()).then(done,done)}catch{done()}
 }
 function select(jack){
   if(!playing)return;
   if(jack&&!bonus)bonus=movie('ride');
   const next=jack?bonus:null;
   if(active!==next){pause(active);active=next;if(next)next.attempt=-1}
 }
 function cover(im,x,y,width,height){
   const s=Math.min(width/W,height/H),sw=W*s,sh=H*s;
   c.drawImage(im,x+(width-sw)/2,y+(height-sh)/2,sw,sh,0,0,W,H)
 }
 function readVideo(target){
   const p=active;if(!p)return false;
   const v=p.v;
   if(v.error)return false;
   if(v.readyState>=1&&!v.seeking&&Math.abs(v.currentTime-target)>.16&&now-p.seek>.23){
     try{v.currentTime=target;p.seek=now;p.last=-1}catch{}
   }
   start(p);
   if(v.seeking||v.readyState<2||!v.videoWidth||!v.videoHeight||v.paused)return false;
   const s=v.currentTime;
   if(s!==p.last){p.last=s;p.since=now}
   if(now-p.since>.105||Math.abs(s-target)>.12)return false;
   try{cover(v,0,0,v.videoWidth,v.videoHeight);return true}catch{return false}
 }
 function atlas(jack,index,local){
   const key=jack?'vault':cuts[index],im=bitmap(key);
   if(!im)return false;
   const cols=jack?9:4,rows=jack?12:2;
   const n=jack?Math.min(107,Math.floor(local*10)):Math.min(7,Math.floor(local*8));
   const sw=im.naturalWidth/cols,sh=im.naturalHeight/rows;
   cover(im,n%cols*sw,Math.floor(n/cols)*sh,sw,sh);
   return true
 }
 // The film and the drum use the very same cells. Keep the original moving
 // city, car and radio exposures underneath the two ends of each exchange.
 const team=[4,0,2,5,3,1];
 const marks=art.TNReels.marks;
 const notice=root.querySelector('.np-flash');
 let talk=-1,receiver=-1,choice=false,cutAway=false;
 function ramp(x,y,xx,yy,...colors){
   const g=c.createLinearGradient(x,y,xx,yy);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 let line='';
 function actor(n,x,y,size,live){
   const id=cast[n],age=t-.14;
   const blinkAt=live?1.58:.44+(n%3)*.19;
   const blink=!calm&&age>=blinkAt&&age<blinkAt+.113;
   const talk=live&&!choice&&parts?.speech(line,age/2.18)>.41;
   c.save();
   const breath=calm?0:1.5*Math.sin(t*1.67+n);
   draw(c,id,x,y+size*.425+breath,size*.49,t,{talk,blink,turn:x>480?-.46:.46});
   c.restore()
 }
 function radio(){
   const group=phase==='lineup';
   if(!portraits||!marks||(!group&&talk<0))return;
   c.save();
   if(group){
     for(const [i,id] of [...roster].entries()){
       const x=i*160,n=cast.indexOf(id);
       c.save();c.beginPath();c.moveTo(x+15,0);c.lineTo(x+175,0);
       c.lineTo(x+145,H);c.lineTo(x-15,H);c.closePath();c.clip();
       const f=calm?1:Math.min(1,Math.max(0,(t-i*.066)/.54)),arrive=f*f*(3-2*f);
       c.fillStyle=ramp(0,0,0,H,marks[n].mid+'35','#0809141a','#080914cc');
       c.fillRect(x-16,0,192,H);
       draw(c,id,x+80,H*(.411+.063*(1-arrive)+(i<2?.064:0)),H*.305*(.88+.12*arrive),t,
         {turn:(520-200*i)*.001,blink:!calm&&t>1+i*.34&&t<1.11+i*.34});
       c.restore();
       if(i){
         c.beginPath();c.moveTo(x+15,0);c.lineTo(x-15,H);
         c.strokeStyle='#110d21';c.lineWidth=7;c.stroke();
         c.strokeStyle='#ebd4b0';c.lineWidth=2;c.stroke()
       }
     }
     c.fillStyle=ramp(0,H*.56,0,H*.93,'#04071300','#040712ea','#060610');
     c.fillRect(0,H*.56,W,H*.44)
   }else{
     const rush=phase==='hot'||phase==='reach';
     // A win badge or choice uses the right third. Hold the new angle
     // through the end of the line instead of snapping back mid-gesture.
     const solo=rush||choice||notice?.hidden===false||root.classList.contains('lost');
     if(solo)cutAway=true;
     const side=cutAway||at%2===0?1:-1;
     const focus=(at+Math.floor(at/6))%3===1&&!solo;
     const lead=side===1?191:769;
     const rim=side===1?834:126;
     const shadow=side===1?0:W;
     c.fillStyle=ramp(shadow,0,W-shadow,0,'#05081bc4','#07122850','#0b11201c','#050b2272','#03051bce');
     c.fillRect(0,0,W,H);
     actor(talk,lead,focus?28:44,focus?426:389,true,false);
     if(!solo&&receiver>=0){
       actor(receiver,rim,75,296,false,false);
       c.fillStyle=ramp(rim-175*side,0,rim,0,'#0a0e2000','#09152b8f');
       c.fillRect(0,0,W,H);
       c.fillStyle=ramp(0,51,0,129,'#06071700','#06071792','#06071700');
       c.fillRect(side>0?W-283:0,51,283,78)
     }
     const blue=at<12?'#39203e':at<24?'#0d2946':'#112348';
     c.fillStyle=ramp(shadow,0,shadow+side*365,124,blue+'84',blue+'48',blue+'00');
     c.fillRect(0,0,W,H);
     if(!calm){
       const pulse=(t+at*.57)%2.73;
       const d=side===1?-300+pulse*600:1230-pulse*600;
       const lamp=at<12?'#ffb26b':at<24?'#8cc7ff':'#ffb385';
       c.globalCompositeOperation='screen';
       c.fillStyle=ramp(d,62,d-161,18,lamp+'00',lamp+'25',lamp+'18',lamp+'00');
       c.fillRect(0,0,W,H);
       c.globalCompositeOperation='source-over'
     }
     c.fillStyle=ramp(0,0,0,122,'#080815fa','#080815ed','#08081500');c.fillRect(0,0,W,122);
     c.fillStyle=ramp(0,239,0,369,'#05071500','#0507155c','#050715fc');c.fillRect(0,239,W,H-239)
   }
   c.restore()
 }
 function paint(){
   if(!alive)return;
   art.TNReels.opening?.(root,now);
   if(at<0)return;
   const prize=phase==='bonus'||phase==='finale',jack=phase==='bonus'&&b<10.8;
   const list=prize?rush:at===24&&talk<0?approach:edits[at];
   const elapsed=prize?Math.max(0,b-10.8):t,step=Math.floor(elapsed);
   const index=list[step%list.length],local=elapsed-step;
   if(playing){
     select(jack);
     if(flight){
       const cue=preview?10.8:22;
       if(phase==='bonus'&&b<cue)flight.warm();
       if(phase==='bonus'&&b>=cue&&b<cue+12){
         const ok=flight.paint(c,W,H,b-cue);
         foley?.(flight,b-cue);
         if(ok){
           if(screen.dataset&&mode!=='nitro'){mode=screen.dataset.source='nitro'}
           return
         }
       }else if(phase!=='bonus'||b>=cue+12)flight.stop()
     }
     bitmap(jack?'vault':cuts[index]);
     if(jack)bitmap(cuts[0]);
     bitmap(cuts[list[(step+1)%list.length]]);
   }
   let layer=jack&&readVideo(b)?'video':atlas(jack,index,jack?b:local)?'frames':'';
   // During a slow request use the first decoded moving shot, never a poster.
   if(!layer){
     for(const [id,key] of cuts.entries()){
       if(cache.get(key)?.naturalWidth>0&&atlas(false,id,local)){layer='frames';break}
     }
   }
   if(!layer){
     c.fillStyle='#0f0c1b';c.fillRect(0,0,W,H);
     if(!prize)radio();
     return
   }
   if(screen.dataset&&mode!==layer){mode=screen.dataset.source=layer}
   if(!calm&&!jack&&w.TNFilmFX?.exposure)w.TNFilmFX.exposure(c,W,H,now,at,phase,index);
   if(!prize)radio();
 }
 function step(dt){
   now+=dt;t+=dt;
   if(phase==='bonus'||phase==='finale')b+=dt
 }
 function animate(ms){
   raf=0;
   if(!alive||!playing)return;
   if(stamp)step(Math.min(.25,Math.max(0,(ms-stamp)*.001)));
   stamp=ms;
   const n=Math.floor(now*(phase==='bonus'&&b<10.8?60:30));
   if(n!==lastFrame){paint();lastFrame=n}
   raf=w.requestAnimationFrame(animate)
 }
 function wake(){if(active){active.attempt=-1;start(active)}}
 root.addEventListener?.('pointerdown',wake,{passive:true});
 return {
   useCast,
   preview(on){preview=on;b=0;if(!on)flight?.stop()},
   elapsed:()=>b,
   refresh(){art.TNReels.legend(root);paint()},
   frame(chapter,who,status,dt,remaining){
     const n=marks.findIndex(m=>m.name===who);
     const incoming=root.classList.contains('np-choosing');
     const change=at!==chapter||phase!==status||talk!==n||choice!==incoming;
     if((status==='lineup'&&phase!=='lineup')||talk!==n)t=0;
     talk=n;receiver=n<0?-1:team[(team.indexOf(n)+1)%team.length];choice=incoming;
     if(screen.dataset&&change)screen.dataset.cast=status==='bonus'||status==='finale'?'':status==='lineup'?roster:cast[n]||'';
     if(at!==chapter){at=chapter;t=0;cutAway=false}
     if(change)line=root.querySelector('.np-line span')?.textContent||w.TNPrologue?.scenes[chapter]?.[2]||'';
     if(phase!==status&&status==='bonus')b=remaining===30?0:1.6+(30-remaining)*1.84;
     phase=status;
     if(!playing&&w.requestAnimationFrame)return;
     if(!w.requestAnimationFrame){step(dt);paint()}
     else if(change||!dt)paint()
   },
   run(on){
     if(on===playing||!alive)return;
     playing=on;stamp=0;
     if(!playing){if(raf)w.cancelAnimationFrame(raf);raf=0;pause(active);flight?.stop();return}
     paint();wake();
     if(w.requestAnimationFrame)raf=w.requestAnimationFrame(animate)
   },
   destroy(){
     alive=playing=false;loadId++;portraits=null;art.TNReels.closeOpening?.();flight?.destroy();if(raf)w.cancelAnimationFrame(raf);
     root.removeEventListener?.('pointerdown',wake);
     for(const p of [bonus])if(p){pause(p);p.v.removeAttribute('src');p.v.load();p.v.remove()}
     for(const im of cache.values())im.onload=null;
     cache.clear()
   }
 }
}
w.TNFilm=Object.freeze({mount});
})(window);
