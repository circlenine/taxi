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
 const notice=root.querySelector('.np-flash');
 let talk=-1,receiver=-1,choice=false,cutAway=false;
 // Hold the lip on punctuation. Use different exposures for closed,
 // narrow, broad and rounded vowels instead of a continuous loop.
 let timing=[];
 function cue(){
   const spoken=root.querySelector('.np-line span')?.textContent||w.TNPrologue?.scenes[at]?.[2]||'';
   const line=Array.from(spoken.replace(/[「」　]/g,''));
   const frames=[];
   for(const [i,k] of line.entries()){
     if(/[、。…！？]/.test(k)){frames.push(0,0);continue}
     if(/[んっンッ]/.test(k)){frames.push(0);continue}
     const shape=/[いうしきてみりつぴにひ]/.test(k)?1:
       /[おをよそものとほごょ]/.test(k)?3:/[あわかやたまがはらゃ]/.test(k)?2:
       [2,1,3,2,1][(i+at)%5];
     if(i%3===1)frames.push(1);
     frames.push(shape);
     if(i%3===2)frames.push(0)
   }
   if(frames.length<=27)return frames;
   return Array.from({length:27},(_,i)=>frames[Math.floor(i*frames.length/27)])
 }
 // The expressions are inked on the 384-unit model sheets. Work from
 // the same full cel as the drum. Never cut out or stretch the jaw.
 const mouths=[
   [208,225,-.173,63],[189,189,-.355,103],[207,245,-.142,55],
   [208,212,-.213,88],[208,192,-.173,98],[213,199,-.134,107]
 ];
 const eyes=[
   [[153,155,26,-.22],[240,135,23,-.21]],
   [[125,145,26,-.26],[215,115,23,-.27]],
   [[146,169,21,-.12],[235,156,22,-.18]],
   [[139,143,24,-.16],[232,126,24,-.09]],
   [[152,121,22,-.14],[237,103,22,-.07]],
   [[158,131,20,-.25],[250,118,19,.03]]
 ];
 const emphasis=[.22,.36,.06,.19,.29,.32,.12,.24,.30,.23,.25,.18];
 function ink(d,tone){
   c.fillStyle=tone;c.fill(new Path2D(d))
 }
 function ramp(x,y,xx,yy,...colors){
   const g=c.createLinearGradient(x,y,xx,yy);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function blink(n){
   for(const [x,y,w,r] of eyes[n]){
     c.save();c.translate(x,y);c.rotate(r);c.scale(w/24,w/24);
     const skin=n===3?'#452e2c':n===0||n===2?'#bb7654':'#d99165';
     ink(n===4?'M-25 4 Q-23 -17 0 -16 Q23 -19 26 3 Q3 13 -25 4Z':
       'M-25 3 Q-9 -12 23 -7 L24 2 Q9 14 -25 3Z',
       ramp(0,-12,0,9,n===3?'#231823':'#7a3929',skin,n===3?'#5d4445':'#eeac7c'));
     ink('M-26 2 Q-1 7 20 1 L27 -2 Q15 12 -26 2Z','#23121c');
     ink('M-18 8 Q2 12 15 6 Q8 14 -18 8Z','#49222273');
     c.restore()
   }
 }
 function calmEyes(){
   // Pon listens with his lids down. His wide eyes return on the clue.
   c.save();c.translate(152,121);c.rotate(-.19);
   for(const eye of [0,1]){
     if(eye)c.translate(87,-1);
     const shadow=ramp(0,-22,0,12,'#6d3524','#c47c58','#e59a69','#f9c9a0');
     ink('M-27 3 Q-23 -19 -7 -18 Q11 -20 26 3 L17 5 L-22 9Z',shadow);
     ink('M-24 4 Q-11 -7 17 -4 L24 4 Q0 2 -24 7Z','#472018');
     ink('M-18 4 Q-2 -4 15 -2 L21 3 Q7 1 -18 6Z','#f8e5dd');
     ink('M-5 -1 Q-6 5 4 4 Q12 4 12 -3Z','#130f22');
     ink('M1 -1 L5 -1 L4 1 L1 1Z','#fffbec');
     ink('M-21 8 Q3 8 18 5 Q3 11 -21 8Z','#a65431');
     ink('M-21 3 Q-16 -7 -1 -8 Q-17 -10 -21 3Z','#96401e')
   }
   c.restore()
 }
 function paper(n){
   const pon=n===4;
   c.save();
   // Gradually meet the painted planes of the cheek and chin. Keep the
   // original pencil creases and lower edge of the nose.
   c.scale(1,pon?.748:.43);
   const wash=c.createRadialGradient(0,pon?5:0,pon?54:46,0,pon?5:0,pon?73:65);
   const skin=n===1?'#d68d63':pon?'#e89d6f':'#e6a072';
   wash.addColorStop(0,skin);wash.addColorStop(.32,skin);wash.addColorStop(1,skin+'00');
   c.fillStyle=wash;c.fillRect(-78,-72,156,152);c.restore();
   c.save();c.scale(1,pon?.76:.47);
   const cheek=(x,shade)=>{
     const tone=c.createRadialGradient(x,4,0,x,4,47);
     tone.addColorStop(0,shade+'8f');tone.addColorStop(.6,shade+'55');tone.addColorStop(1,shade+'00');
     c.fillStyle=tone;c.fillRect(x-47,-43,94,94)
   };
   cheek(-35,'#a45731');cheek(22,'#ffc78e');c.restore();
   if(pon){
     ink('M-48 -14 Q-53 -11 -51 0 Q-52 -9 -48 -14 M44 -14 Q54 -11 54 -7 Q56 -13 44 -14','#8e452661');
     ink('M-56 -18 L-45 -25 L-52 -18 M44 -22 L51 -18 L46 -22','#9f412a45')
   }
 }
 function expression(n,live,castShot){
   if(typeof Path2D==='undefined')return;
   const age=t%4.82,beat=t-emphasis[at%12];
   const pause=(live?1.55:.33)+.09*((at+2*n)%5);
   const [x,y,r,w]=mouths[n],finish=at%12>=10;
   if(!calm&&age>=pause&&age<pause+.095)blink(n);
   else if(n===4&&!castShot&&!finish&&(!live||at===24||at===30))calmEyes();
   if(castShot)return;
   // Time holds on the active line, including alternate branch wording.
   const key=live&&!choice&&beat>=0?(timing[Math.floor(beat*12)]||0):0;
   if(finish&&(n===1||n>=4)&&(!key||key===2))return;
   if(!key&&n!==1&&n<4)return;
   c.save();c.translate(x,y);c.rotate(r);
   if(n===1||n>=4)paper(n);
   if(n===4){
     // The chin is tipped up. The light catches the lower lip first,
     // then turns away into the crease above his chin.
     c.translate(0,3);
     ink('M-50 -7 Q-43 19 -16 34 Q-26 32 -33 27 L-32 31 Q-50 15 -50 -7Z',
         ramp(-39,-8,-18,35,'#77382312','#8f4c3170','#81391f00'));
     ink('M-39 3 Q-36 -1 -26 0 Q-34 1 -37 8 L-36 6Z M32 -1 Q40 -4 42 1 L38 -1 L30 3Z','#69291e95');
     const chin=key===2?16:key===1?6:key===3?9:0;
     c.save();c.translate(1,chin);
     ink('M-28 12 Q-20 6 -13 9 Q2 13 25 8 L17 12 L21 12 Q7 20 -13 17Z',
        ramp(-4,6,-4,18,'#542219c7','#8e40249a','#af563112'));
     ink('M-25 13 Q-10 12 -4 14 L-1 14 L-10 16 L-16 14 L-14 16Z','#58221045');
     ink('M-16 7 Q1 1 20 5 Q9 9 4 10 Q-1 9 -16 7Z',
         ramp(-13,4,16,8,'#d6815688','#ffe0aebd','#fff8d700'));
     ink('M-3 5 L8 4 L4 6 L-1 6 M11 4 L15 4 L12 5Z','#fff2d49c');
     c.restore();
     if(!key){
       ink('M-39 4 Q-27 -1 -10 -5 L-5 -4 L0 -3 Q8 -8 21 -3 L36 0 Q16 -1 4 2 Q-16 -2 -39 4Z',
         ramp(-27,-6,25,3,'#9e4f32b0','#71331fb8','#c55f3880'));
       ink('M-40 3 L-35 3 Q-14 -3 -3 -1 L2 0 Q13 -4 34 -1 L39 -2 L37 1 Q33 3 31 1 Q13 -1 4 2 Q-8 1 -20 2 L-35 6 L-39 5Z','#3a1716');
       c.restore();return
     }
   }
   const width=key===3?.8:(n===0||n===2?1:.9);
   c.scale(w*width/80,w*width/80);
   const brown='#33151a',height=[0,5,12,8][key];
   if(n!==4){
     c.save();c.translate(1,height);
     ink('M-19 11 Q-6 8 18 8 Q9 10 5 13 L9 11 L-12 14 Q-12 12 -19 11Z',ramp(-15,8,16,16,'#71311eb2','#af573818'));
     ink('M-10 7 Q0 5 14 6 Q-4 9 -10 7Z','#ffdeafa9');
     c.restore()
   }
   if(!key){
     ink('M-33 3 Q-10 -5 -2 -4 L4 -3 Q14 -5 30 3 Q2 -1 -33 4Z','#a25636aa');
     ink('M-35 2 Q-17 -1 -6 0 L2 0 Q16 -1 29 2 L34 1 Q32 5 25 3 Q11 1 0 2 Q-21 1 -35 4Z',brown)
   }else{
     const cavity=ramp(-32,0,28,0,'#210e17','#5a191f','#281015');
     ink(key===1?'M-39 2 L-29 0 Q5 -7 39 0 L32 2 Q0 12 -39 2Z':
        key===2?'M-37 2 Q-11 -8 37 0 L31 3 Q6 17 -7 15 Q-17 16 -35 3Z':
        'M-33 2 Q0 -5 33 1 Q18 3 16 6 Q-1 14 -18 6 L-20 5Z',cavity);
     ink(key===1?'M-27 1 Q-4 -4 27 0 Q5 4 -27 1Z':key===2?'M-24 0 Q0 -4 27 0 L22 3 Q-10 1 -21 5Z':
        'M-13 0 Q0 -2 14 0 L11 2 Q-5 1 -13 2Z',
        ramp(-26,0,31,2,'#9c6a53','#fff3df','#d4bfb3'));
     if(key===2)ink('M-17 10 Q-4 7 14 9 Q-4 17 -17 10Z','#bc5f60')
   }
   c.restore()
 }
 // One street plate. Reverse the framing on the answering line.
 function actor(n,im,x,y,size,live,group){
   const s=im.naturalWidth/3;
   c.save();c.translate(x-size/2,y);c.scale(size/384,size/384);
   c.drawImage(im,n%3*s,Math.floor(n/3)*s,s,s,0,0,384,384);
   expression(n,live,group);
   c.restore()
 }
 function radio(){
   const group=phase==='lineup';
   const im=bitmap('crew');
   if(!im||!marks||(!group&&talk<0))return;
   c.save();
   if(group){
     for(const [i,n] of team.entries()){
       const x=i*160;
       c.save();c.beginPath();c.moveTo(x+13,0);c.lineTo(x+173,0);
       c.lineTo(x+147,H);c.lineTo(x-13,H);c.closePath();c.clip();
       const head=65+[1,3,-9,-2,5,-5][i];
       actor(n,im,x+80+[0,-9,-4,-4,-8,-4][i],head,274,false,true);
       c.fillStyle=ramp(0,head,0,head+38,'#080814ec','#08081400');c.fillRect(0,0,W,head+38);
       c.fillStyle=ramp(0,241,0,337,'#03061500','#030615ee');c.fillRect(0,241,W,H-241);
       c.restore();
       if(i){
         c.beginPath();c.moveTo(x+13,0);c.lineTo(x-13,H);
         c.strokeStyle='#0c0819';c.lineWidth=4;c.stroke();
         c.strokeStyle='#e3b977ab';c.lineWidth=1;c.stroke()
       }
     }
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
     actor(talk,im,lead,focus?28:44,focus?426:389,true,false);
     if(!solo&&receiver>=0){
       actor(receiver,im,rim,75,296,false,false);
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
   if(!alive||at<0)return;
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
     if(at!==chapter){at=chapter;t=0;cutAway=false}
     if(change)timing=cue();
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
