// TA卍I NOTE • Play the original night shift exposures, including when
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
function mount(root,foley,key,impact,waitForCast){
 const flight=w.TNFlight61&&w.TNJackpot61?.(w.TNFlight61());
 const screen=root.querySelector('.np-film'),c=screen.getContext('2d');
 if(!c)return;
 const cache=new Map(),W=960,H=540;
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
 if(key&&w.TNWardrobe66)art.TNWear=w.TNWardrobe66(art).fromSave(key,()=>{
   if(alive){art.TNReels?.legend(root);paint()}
 });
 const moviePlayer=art.TNCut66=w.TNCinema66?.(w,null,art.TNWear,null,null,waitForCast??w.TNCarSlot?.awaiting?.(key));
 // Keep the prologue's award sound and the main game's strike on one clock.
 const awardPlayer={
   fullMotion:()=>moviePlayer?.fullMotion?.(),
   get scene(){return moviePlayer?.scene},
   play:(ctx,width,height,cue)=>moviePlayer.play(ctx,width,height,{...cue,impact})
 };
 const prepareCast=()=>moviePlayer?.preparing?.(root.classList.contains('np-standby'));
 prepareCast();
 w.TNReelArt(art);art.TNReels.legend(root);
 let revealed=false;
 moviePlayer?.onReady?.(()=>{
   if(!alive)return;
   if(!revealed&&moviePlayer.fullMotion?.()){
     revealed=true;
     if(phase==='lineup'){t=0;stamp=0}
   }
   art.TNReels.legend(root);paint()
 });
 async function useCast(sheets){
   if(!alive||!sheets)return;
   const request=++loadId;
   // A current film already contains the six registered close-ups. Do
   // not decode the unrelated earlier portraits as an interim cast.
   if(moviePlayer&&sheets.movie66?.plates?.['stride-d']){
     portraits=null;
     moviePlayer.attach(sheets.movie66);
     art.Cast39={...art.Cast39};
     art.TNReels.legend(root);paint();
     return
   }
   // A late legacy cache lookup must not undo an already accepted film.
   if(waitForCast||moviePlayer?.pendingMotion||moviePlayer?.fullMotion?.())return;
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
   moviePlayer?.attach(sheets.movie66);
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
 const marks=art.TNReels.marks;
 let talk=-1,route=null,reachAt=null,held=null,visitor=null;
 function paint(){
   if(!alive)return;
   picture();
   if(!moviePlayer||at<0)return;
   const lineup=phase==='lineup',all=lineup&&moviePlayer.scene==='cast';
   if(root.classList.contains('np-cast-ready')!==all)root.classList.toggle('np-cast-ready',all);
 }
 function picture(){
   if(!alive)return;
   prepareCast();
   art.TNReels.opening?.(root,now);
   if(at<0)return;
   if(visitor&&!preview&&moviePlayer?.registeredCast){
     visitor(c,W,H);
     if(screen.dataset){screen.dataset.source=mode='dispatch';screen.dataset.cast=''}
     return
   }
   const motion=moviePlayer?.fullMotion?.();
   if(moviePlayer?.faceKey==='waiting'&&moviePlayer.play(c,W,H,{all:true,t:now,age:0})){
     if(screen.dataset)screen.dataset.source=mode='street';
     return
   }
   const castPreview=preview&&motion;
   const prize=phase==='bonus'||phase==='finale',jack=phase==='bonus'&&b<10.8&&!castPreview;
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
   // An award plays the whole bridge fight after surfacing. Neither
   // the introduction nor the regular action waits for a winning spin.
   if(prize&&phase==='bonus'&&!preview&&b>=34&&b<49&&moviePlayer?.battle?.(c,W,H,b-34,impact)){
     if(screen.dataset&&mode!=='bridge')mode=screen.dataset.source='bridge';
     return
   }
   // The short preview has 10.8 seconds before takeoff. Fit all six
   // performances there without changing the 22.8-second playback clock.
   const castTime=castPreview&&b<10.8?b*12/10.8:
     !preview&&b>=10.8&&b<22?(b-10.8)*12/11.2:!preview&&b>=49?b-49:-1;
   if(phase==='bonus'&&castTime>=0&&!moviePlayer?.pendingMotion){
     if((motion&&castTime<12&&flight?.cast?.(awardPlayer,c,W,H,castTime))||
        moviePlayer?.play(c,W,H,{ordinary:true,impact,t:castTime,age:castTime%2})){
       if(screen.dataset&&mode!=='film')mode=screen.dataset.source='film';
       return
     }
   }
   if(phase==='finale'&&motion&&moviePlayer.group?.(c,W,H,t)){
     if(screen.dataset&&mode!=='film')mode=screen.dataset.source='film';
     return
   }
   // A failed partial decode must stay on the car-only inserts below.
   if(!prize&&!moviePlayer?.pendingMotion&&moviePlayer?.play(c,W,H,{
      impact,chapter:at,route,ordinary:talk<0,hot:reachAt!==null,hold:reachAt===null?0:t-reachAt,
      actor:cast[talk]||roster[Math.floor(now/2)%6],all:phase==='lineup',preview:true,caseIndex:Math.floor(at/12),
      turn:at%6,part:Math.floor(at/6)%2,age:phase==='lineup'&&!motion?t%2.35:t,t:now
   })){
     if(screen.dataset&&mode!=='film'){mode=screen.dataset.source='film'}
     return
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

     return
   }
   if(screen.dataset&&mode!==layer){mode=screen.dataset.source=layer}
   if(!calm&&!jack&&w.TNFilmFX?.exposure)w.TNFilmFX.exposure(c,W,H,now,at,phase,index);

 }
 function step(dt){
   now+=dt;
   if(visitor&&!preview)return;
   if(phase!=='lineup'||moviePlayer?.faceKey!=='waiting')t+=dt;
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
   projection:art,bridge:()=>moviePlayer?.bridge,
   // The same compositor owns the guest insert and the driver's reply.
   // Repaints during decoding cannot flash the underlying driver early.
   visit(draw){
     if(!alive||draw&&!moviePlayer?.registeredCast)return false;
     visitor=draw;
     if(!visitor){
       t=0;stamp=0;lastFrame=-1;
       if(screen.dataset)screen.dataset.cast=cast[talk]||''
     }
     paint();return true
   },
   rewindLineup(){if(alive&&phase==='lineup'){t=0;stamp=0;paint()}},
   useCast,resumeWear(){art.TNWear?.reload?.()},
   preview(on){
     if(preview===on)return;
     if(on){held={at,phase,talk,t,route,reachAt,now};b=0}
     else{
       flight?.stop();
       if(held)({at,phase,talk,t,route,reachAt,now}=held);
       held=null;b=0;lastFrame=-1
     }
     preview=on
   },
   elapsed:()=>b,
   refresh(){art.TNReels.legend(root);paint()},
   frame(chapter,who,status,dt,remaining,choice){
     route=choice;
     const n=marks.findIndex(m=>m.name===who);
     const change=at!==chapter||phase!==status||talk!==n;
     if(((status==='lineup'||status==='finale')&&phase!==status)||talk!==n)t=0;
     talk=n;
     if(screen.dataset&&(change||!dt))screen.dataset.cast=status==='bonus'||status==='finale'?'':status==='lineup'?roster:cast[n]||'';
     if(at!==chapter){at=chapter;t=0}
     if(phase!==status&&status==='bonus')b=remaining===30?0:1.6+(30-remaining)*1.84;
     if(status!=='reach'&&status!=='hot')reachAt=null;
     else if(reachAt===null||t<reachAt)reachAt=t;
     phase=status;
     if(!playing&&w.requestAnimationFrame)return;
     if(!w.requestAnimationFrame){step(dt);paint()}
     else if(change||!dt)paint()
   },
   run(on){
     if(on===playing||!alive)return;
     playing=on;stamp=0;
     if(!playing){if(raf)w.cancelAnimationFrame(raf);raf=0;moviePlayer?.stop();pause(active);flight?.stop();return}
     paint();wake();
     if(w.requestAnimationFrame)raf=w.requestAnimationFrame(animate)
   },
   destroy(){
     alive=playing=false;loadId++;portraits=null;moviePlayer?.destroy();art.TNWear?.destroy?.();art.TNReels.closeOpening?.();flight?.destroy();if(raf)w.cancelAnimationFrame(raf);
     root.removeEventListener?.('pointerdown',wake);
     for(const p of [bonus])if(p){pause(p);p.v.removeAttribute('src');p.v.load();p.v.remove()}
     for(const im of cache.values())im.onload=null;
     cache.clear()
   }
 }
}
w.TNFilm=Object.freeze({mount});
})(window);
