// One effect track per cabinet. The game clock owns both cuts and sound.
// No points, player data, vehicle settings or new random draws here.
window.TNJackpot61=function jackpot61(movie,classic){
 'use strict';
 let visible=false,last=-1,voice=null,clipError=false;
 const cache=new Map();
 function silence(){
   try{voice?.stop()}catch{}
   voice=null
 }
 function stop(){
   if(visible||last>=0)silence();
   visible=false;last=-1;movie.stop()
 }
 function paint(ctx,w,h,t){
   if(!(t>=0&&t<12)){stop();return false}
   visible=movie.paint(ctx,w,h,t);
   return visible
 }
 // Build three short, original engine / splash / bubble cues. The game
 // routes these to its existing FX gain, including when the user mutes.
 function sample(ac,id){
   if(cache.has(id))return cache.get(id);
   const hz=24000,duration=[2.5,1.84,1.36][id],n=Math.ceil(hz*duration);
   const b=ac.createBuffer(1,n,hz),out=b.getChannelData(0);
   let low=0,mid=0,seed=42,p=0,q=0;
   for(let i=0;i<n;i++){
     const s=i/hz,x=s/duration;
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;
     const noise=seed/2147483648-1;
     low+=.042*(noise-low);mid+=.26*(noise-mid);
     const edge=Math.min(1,s*45,(1-x)*7);
     if(id===1){
       const f=(s*7.25)%1;
       q+=(450+740*f+260*Math.sin(37*s))*6.283185/hz;
       out[i]=edge*(Math.exp(-2.7*s)*(low*2.1+mid*.63+noise*.14+Math.sin(430*s/(1+1.1*s))*.28)
         +Math.sin(q)*Math.sin(f*Math.PI)**6*Math.min(1,s*4)*.19*(1-x))
     }else{
       const rise=Math.min(1,s/(id?.48:1.03)),rev=61+116*rise**2;
       p+=6.283185*rev/hz;
       out[i]=edge*(1-x*x)*(.35+.65*rise)*(
         .26*Math.sin(p)+.2*Math.sin(p*2)+.13*Math.sin(p*4)+.13*Math.sin(5.01*p)
         +low*.82+(noise-mid)*.12+mid*.31)
     }
   }
   cache.set(id,b);return b
 }
 function sound(ac,play,t,enabled){
   if(!enabled||!visible||!ac||clipError){silence();last=t;return}
   if(t<last)last=-1;
   try{
     for(const [at,id,gain] of [[.26,0,.46],[6.25,1,.54],[10.32,2,.36]]){
       if(last<at&&t>=at&&t-at<.18){
         silence();voice=play(sample(ac,id),gain,t-at)
       }
     }
   }catch{clipError=true}
   last=t
 }
 const eyes=[[177,81,103],[177,80,101],[109,86,83],[109,94,72],[215,44,29],[197,36,28],[191,36,26],[200,54,31],[190,71,35],[187,107,33],[191,85,34],[188,58,36],[193,60,32],[196,53,34],[194,85,57],[178,83,111]];
 // The installed cast also works offline. The enemy's talons track the
 // steel shutter edge; the middle blade breaks as the driver pushes up.
 function intercept(c,w,h,t){
   if(!c.createRadialGradient||!c.lineTo||t<.13||t>=1.98)return;
   const z=Math.min(w/400,h/225);
   c.save();
   c.translate((w-400*z)/2,(h-225*z)/2);c.scale(z,z);
   c.beginPath();c.rect(0,0,400,225);c.clip();
   const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   const sat=x=>Math.max(0,Math.min(1,x));
   function facet(pts,color,line){
     c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
     c.closePath();c.fillStyle=color;c.fill();
     if(line){c.lineWidth=.65;c.strokeStyle=line;c.stroke()}
   }
   function glow(x,y,r,v){
     c.save();c.globalCompositeOperation='lighter';c.globalAlpha=v;
     const g=c.createRadialGradient(x,y,.1,x,y,r);
     g.addColorStop(0,'#fff8d2');g.addColorStop(.19,'#ff8d42c2');
     g.addColorStop(.49,'#f6261e65');g.addColorStop(1,'#de061300');
     c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
   }
   const wind=sat((t-.13)/.38),slash=sat((t-.53)/.5),breakAt=1.29;
   const edge=t<1.12?77:t<1.25?69:40;
   const x=wind*82+slash**3*115-38,y=185-130*wind+(edge-55)*slash;
   const burst=t-breakAt;
   // A sweep from the alley goes behind the shutter lip on contact.
   if(burst<.09){
     const fly=sat(burst/.09);
     c.save();c.globalAlpha=1-fly;
     c.translate(x-fly*60,y-fly*76);
     c.rotate(-.1-.67*(1-wind)+.29*slash);
     for(const k of [-1,1,0]){
       c.save();c.rotate(k*.24);c.translate(k?-37:0,5*k);
       const red=c.createLinearGradient(-130,-47,-80,23);
       red.addColorStop(0,'#270616');red.addColorStop(.49,'#b00024');red.addColorStop(.78,'#640016');red.addColorStop(1,'#ff3141');
       facet([-235,30,-156,-22,-85,-33,-32,-19,0,0,-63,-7,-132,4,-225,53],red,'#f95367');
       facet([-85,-33,-37,-20,0,0,-52,-15],'#fc4657','#ffb184');
       facet([-156,-22,-85,-33,-103,-16,-174,6],'#68071a','#ec4151');
       facet([-52,-15,-85,-33,-103,-16,-63,-7],'#460016','#ff7278');
       facet([-63,-7,0,0,-36,-7],'#fff6c2');
       facet([-130,4,-63,-7,-103,-16],'#d60b36','#ff7474');
       facet([-235,30,-156,-22,-173,2,-225,53],'#520619','#c4253c');
       c.restore()
     }
     c.restore()
   }
   if(t>.98&&t<1.5)glow(x,y,52,(reduced?.22:.61)*sat((t-.98)*22)*sat((1.5-t)*6));
   for(let i=0;i<(reduced?12:54);i++){
     const spark=i%3!==1;
     const age=t-(spark?1.02:breakAt)-(i%9)*.009;
     if(age<=0)continue;
     const a=-.6-i*2.4,speed=105+(i*83)%397;
     const dx=speed*Math.cos(a),dy=speed*Math.sin(a)-125;
     const px=159+dx*age,py=(spark?76:39)+dy*age+510*age*age;
     if(px<0||px>400||py<0||py>225)continue;
     const [eyeX,eyeY,width]=eyes[Math.floor(t*8)];
     if(Math.hypot(px-eyeX,py-eyeY)<width*.78)continue;
     c.save();c.translate(px,py);c.globalAlpha=sat((.68-age)*3);
     if(spark){
       c.rotate(Math.atan2(dy+1020*age,dx));c.fillStyle=i%2?'#ffc04f':'#fffeda';
       c.fillRect(-9,0,7+i%8,.7)
     }else{
       c.rotate(i+age*(i%2?12:-16));const r=3+i%11;
       facet([-r,0,0,-r*.52,r*.72,r*.14,r*.44,r*.63],'#a8062b','#ff7a72');
       facet([-r,0,0,-r*.52,r*.72,r*.14],'#fa253b','#ffccab')
     }
     c.restore()
   }
   c.restore()
 }

 const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
 // Let the existing film player dress the six drivers. Its ordinary
 // sequence spends two seconds on each full-stage performance.
 function cast(projector,c,w,h,t,rounds=false){
   if(!(t>=0&&t<12)||!projector?.fullMotion?.())return false;
   const index=Math.floor(t/2),u=t-index*2;
   if(!projector.play(c,w,h,{ordinary:true,award:true,age:u,t}))return false;
   if(index===3&&projector.scene!=='counter-a')intercept(c,w,h,u);
   if(!c.fillText||!c.createLinearGradient)return true;
   c.save();
   try{
     const z=Math.min(w/400,h/225);
     c.translate(w-400*z,(h-225*z)/2);c.scale(z,z);
     const stripe=c.createLinearGradient(0,0,400,0);
     stripe.addColorStop(0,'#9d5127');stripe.addColorStop(.47,'#fffde1');stripe.addColorStop(1,'#ffb337');
     c.fillStyle=stripe;
     c.fillRect(0,0,400,1.2);c.fillRect(0,223.8,400,1.2);
     const y=rounds?43:9;
     c.translate(391,y);c.textAlign='right';c.textBaseline='middle';
     c.fillStyle='#160918db';c.fillRect(-88,0,88,32);
     c.fillStyle='#ffcd67';c.fillRect(-2,0,2,32);
     c.font='bold 10px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN",sans-serif';c.fillText('大当たり  '+(index+1)+' / 6',-6,8);
     c.fillStyle='#fff9ed';c.font='bold 13px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN",sans-serif';c.fillText(names[index],-6,22);
     c.fillStyle='#fff4b5';c.fillRect(-88,31,44*u,1)
   }finally{c.restore()}
   return true
 }
 function prepare(source,file){
   if(file==='game.js')return source
     .replace('大当たり体験　／　14秒','大当たり体験　／　赤７揃い')
     .replace('function frame(ts){',`function frame(ts){
 if(document.hidden||garage?.page||pop.open||!alive())window.Nitro61.stop();`)
     .replace('p.devil38=Vault38.pick(p,practice,run.id);',`p.devil38=Vault38.pick(p,practice,run.id);
 if(p.devilDemo38)window.Nitro61.warm();`);
   // Freeze both optional cuts once per settled win. The base 14 seconds
   // (including the original last 3.2 seconds) stay on their own clock.
   if(file==='timeline.js'&&classic)return source
     .replace("decision=null;knocks=0;fare34=0;plan=p;",`Object.assign(root.Night23,{jackpotSec:14,cast72:0,drive72:0,locked72:false});
   decision=null;knocks=0;fare34=0;plan=p;`)
     .replace('t+=Math.min(.11,Math.max(delta,0));',`t+=Math.min(.11,Math.max(delta,0));
   if(phase==='result'&&amount>=200&&plan.slot23&&t-since>=9&&t-since<10.7){
     const N=root.Night23;
     if(!N.locked72){
       const cast=root.TNCut66?.fullMotion?.(),drive=root.Nitro61.ready();
       if(cast&&drive||t-since>=10.4){
         N.locked72=true;
         N.cast72=cast?12:0;N.drive72=drive?12:0;
         const extra=N.cast72+N.drive72;
         N.jackpotSec=14+extra;nextAt+=extra;tailAt+=extra
       }
     }
   }`);
   if(file==='screen23.js'){
     source=source.replace('function render(c,raw){',`function render(c,raw){
 if(raw.result&&raw.amount>=200&&raw.age<9)root.Nitro61.warm();
 if(!raw.result||raw.amount<200||raw.age>=${classic?'root.Night23.jackpotSec-3.2':41})root.Nitro61.stop();`);
     if(!classic)return source;
     return source.replace('if(p.devil38&&root.Vault38)root.Vault38.paint(c,m,h,',`const extra72=N.jackpotSec-14;
  const u72=m.age-10.8,flight72=u72-(N.cast72||0);
  const original61=u72>=extra72?{...m,age:m.age-extra72}:m;
  if(u72>=0&&u72<N.cast72&&root.Nitro61.cast(root.TNCut66,c,1200,h,u72)){
   root.Vault38?.dispose();
  }else if(flight72>=0&&flight72<N.drive72&&root.Nitro61.paint(c,1200,h,flight72)){
   root.Vault38?.dispose();
  }else if(p.devil38&&root.Vault38)root.Vault38.paint(c,original61,h,`)
     .replace('else prize(c,m,h);','else prize(c,original61,h);')
   }
   // The longer edition keeps its eight rounds and original meters.
   if(file==='rush41.js'&&!classic)return source
     .replace('shot(c,h,cuts[i],t,m.low);',`const cast72=t>=14&&t<26&&w.Nitro61.cast(w.TNCut66,c,1200,h,t-14,true);
 const flight61=t>=29&&t<41&&w.Nitro61.paint(c,1200,h,t-29);
 if(!cast72&&!flight61)shot(c,h,cuts[i],t,m.low);`)
     .replace('if(i===5||i===7||i===10||i===13){','if(!cast72&&(i===5||i===7||i===10||i===13)){')
     .replace('if(centered){','if(centered&&!flight61&&!cast72){')
     .replace('text(c,scenes[n-1],600,',`if(!cast72)text(c,flight61?(t<31?'ニトロ点火！':t<35.3?'大阪の夜空へ！':t<39.3?'大阪湾の海中を突っ走れ！':'水面へ、一気に浮上！'):scenes[n-1],600,`);
   if(file==='audio.js')return source
     .replace('queueMusic(m,shot);',`queueMusic(m,shot);
  if(shot?.key==='jackpot'){
    root.Nitro61.sound(ac,(b,g,lag)=>sound(b,g,1,false,false,0,lag)?.node,m.age-${classic?'10.8-(root.Night23.cast72||0)':29},levels.fx&&masterLevel)
  }`)
     .replace('root.Foley38.tick(ac,m,levels.fx&&masterLevel,sound)',classic?
       `if(m.age<10.8||m.age>=root.Night23.jackpotSec-3.2)
     root.Foley38.tick(ac,m.age>=10.8?{...m,age:m.age-(root.Night23.jackpotSec-14)}:m,levels.fx&&masterLevel,sound)`
       :'root.Foley38.tick(ac,m,levels.fx&&masterLevel,sound)');
   return source
 }
 return {warm:movie.warm,supply:movie.supply,ready:movie.ready,stop,paint,cast,sound,prepare,
   destroy(){stop();cache.clear();movie.destroy()}}
};
