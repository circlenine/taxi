// TA卍INOTE • Play the original night shift exposures, including when
// the private story is unavailable or the browser declines inline video.
((w)=>{
'use strict';
const cast='kdsjpa';
const cuts=['x0','x1','x2','61','91','k0','60','vk0','D0','62'];
// Index into the 040 reel. Cuts play forward. There is no reverse playback.
const edits=[
 [6,3,4,5],[3,4,6,5],[5,3,6,4],[8,4,6,3],[4,8,3,5],[8,6,3,4],
 [6,3,4,5],[8,4,6,3],[4,8,3,6],[9,3,6,4],[4,6,3,9],[9,6,3,5],
 [5,6,3,4],[6,5,3,4],[5,3,4,6],[3,6,4,5],[6,3,4,5],[5,6,3,4],
 [6,3,5,4],[5,7,6,3],[6,5,3,7],[7,5,6,3],[5,6,3,4],[4,5,6,3],
 [0,1,2,3,4,5,6],[4,3,6,5],[5,4,6,3],[3,4,5,6],[4,5,6,3],[6,3,4,5],
 [4,3,6,5],[5,4,6,3],[3,4,5,6],[6,3,4,5],[5,4,6,3],[6,5,3,4]
];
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
     im.onload=()=>{if(alive){if(key==='crew')art.TNReels.legend(root);paint()}};
     im.src='film/'+key+'.webp'
   }
   const im=cache.get(key);
   return im.naturalWidth>0&&im.naturalHeight>0?im:null
 }
 const art={TNReelFoil:w.TNReelFoil,onReelArtReady(){if(alive)art.TNReels.legend(root)},Cast39:{
   available:()=>!root.classList.contains('np-pending')&&!!bitmap('crew'),warm:()=>{if(!root.classList.contains('np-pending'))bitmap('crew')},
   draw(ctx,id,x,y){
     const im=bitmap('crew'),s=im.naturalWidth/3,n=cast.indexOf(id);
     ctx.drawImage(im,n%3*s,Math.floor(n/3)*s,s,s,x-63,y-61,126,126)
   }
 }};
 w.TNReelArt(art);art.TNReels.legend(root);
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
 let talk=-1,receiver=-1,choice=false;
 function channel(n,im,left,width,y,size,angle,lead,beat){
   const {lo,mid,hi}=marks[n],s=im.naturalWidth/3;
   c.save();
   c.beginPath();c.moveTo(left,0);c.lineTo(left+width,0);
   c.lineTo(left+width-angle,H);c.lineTo(left-angle,H);c.closePath();c.clip();
   const shade=c.createLinearGradient(left,0,left+width,H);
   shade.addColorStop(0,mid+'c0');shade.addColorStop(.45,lo+'8a');shade.addColorStop(1,'#090613e8');
   c.fillStyle=shade;c.fillRect(0,0,W,H);
   const x=left+width/2-size/2-angle*.48;
   c.drawImage(im,n%3*s,Math.floor(n/3)*s,s,s,x,y,size,size);
   const tint=c.createLinearGradient(0,0,0,H);
   tint.addColorStop(0,'#05030adc');tint.addColorStop(.23,'#05030a00');
   tint.addColorStop(.63,'#08061100');tint.addColorStop(1,'#05030afc');
   c.fillStyle=tint;c.fillRect(0,0,W,H);
   if(!lead){c.fillStyle=lo+'4a';c.fillRect(0,0,W,H)}
   if(!calm&&beat<.52){
     c.globalCompositeOperation='screen';c.globalAlpha=.38*(1-Math.max(0,beat)/.52);
     c.fillStyle=hi;c.fillRect(left-100+beat*2.4*width,0,40,H)
   }
   c.restore();
   const edge=lead?left+width:left;
   c.save();c.beginPath();c.moveTo(edge,0);c.lineTo(edge-angle,H);
   c.lineWidth=9;c.strokeStyle='#17091f';c.stroke();
   c.strokeStyle=mid;c.lineWidth=5;c.stroke();c.strokeStyle=hi;c.lineWidth=2;c.stroke();c.restore()
 }
 function radio(){
   const group=phase==='lineup';
   const im=bitmap('crew');
   if(!im||!marks||(!group&&talk<0))return;
   const age=calm?2:t;
   const slide=(dt)=>calm?0:Math.pow(1-Math.min(1,Math.max(0,dt)*3.5),3);
   c.save();
   if(group){
     team.forEach((n,i)=>{
       const dt=age-i*.054,r=slide(dt);
       channel(n,im,i*160+14,160,71+r*25,249+Math.min(22,age*6),28,true,dt);
     })
   }else{
     const rush=phase==='hot'||phase==='reach';
     const p=slide(age),rise=calm?0:Math.min(1,age/2);
     channel(talk,im,-15-p*26,410,49-rise*6,355+rise*16,70,true,age);
     if(!choice&&!rush&&receiver>=0){
       channel(receiver,im,708+slide(age-.10)*64,349,66-rise*6,323+rise*8,64,false,age-.10)
     }
     // A short radio pulse marks the speaker. The captions remain readable
     // over either end of the exchange even with audio disabled.
     c.fillStyle=marks[talk].hi;
     for(let i=0;i<9;i++){
       const wave=calm?1:Math.abs(Math.sin(i*4.63+age*10));
       const h=5+(5-Math.abs(i-4))*wave*5;
       c.fillRect(392+i*7,290-h/2,4,h)
     }
   }
   c.restore()
 }
 function paint(){
   if(!alive||at<0)return;
   const prize=phase==='bonus'||phase==='finale',jack=phase==='bonus'&&b<10.8;
   const list=prize?rush:edits[at];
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
   preview(on){preview=on;b=0;if(!on)flight?.stop()},
   elapsed:()=>b,
   refresh(){art.TNReels.legend(root);paint()},
   frame(chapter,who,status,dt,remaining){
     const n=marks.findIndex(m=>m.name===who);
     const incoming=root.classList.contains('np-choosing');
     const change=at!==chapter||phase!==status||talk!==n||choice!==incoming;
     if((status==='lineup'&&phase!=='lineup')||talk!==n)t=0;
     talk=n;receiver=n<0?-1:team[(team.indexOf(n)+1)%team.length];choice=incoming;
     if(screen.dataset&&change)screen.dataset.cast=status==='bonus'||status==='finale'?'':status==='lineup'?'pksajd':cast[n]||'';
     if(at!==chapter){at=chapter;t=0}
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
     alive=playing=false;flight?.destroy();if(raf)w.cancelAnimationFrame(raf);
     root.removeEventListener?.('pointerdown',wake);
     for(const p of [bonus])if(p){pause(p);p.v.removeAttribute('src');p.v.load();p.v.remove()}
     for(const im of cache.values())im.onload=null;
     cache.clear()
   }
 }
}
w.TNFilm=Object.freeze({mount});
})(window);
