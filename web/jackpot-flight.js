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
 function prepare(source,file){
   if(file==='game.js')return source
     .replace('大当たり体験　／　14秒','大当たり体験　／　空と海のドライブ')
     .replace('function frame(ts){',`function frame(ts){
 if(document.hidden||garage?.page||pop.open||!alive())window.Nitro61.stop();`)
     .replace('p.devil38=Vault38.pick(p,practice,run.id);',`p.devil38=Vault38.pick(p,practice,run.id);
 if(p.devilDemo38)window.Nitro61.warm();`);
   // The 040 clock has a 14 s payoff. Extend only a settled win whose
   // film decoded in time. Its last 3.2 s and any epilogue follow the cut.
   if(file==='timeline.js'&&classic)return source
     .replace("decision=null;knocks=0;fare34=0;plan=p;",`root.Night23.jackpotSec=14;
   decision=null;knocks=0;fare34=0;plan=p;`)
     .replace('t+=Math.min(.11,Math.max(delta,0));',`t+=Math.min(.11,Math.max(delta,0));
   if(phase==='result'&&amount>=200&&plan.slot23&&t-since>=9&&t-since<10.7&&
      root.Night23.jackpotSec===14&&root.Nitro61.ready()){
     root.Night23.jackpotSec=26;nextAt+=12;tailAt+=12
   }`);
   if(file==='screen23.js'){
     source=source.replace('function render(c,raw){',`function render(c,raw){
 if(raw.result&&raw.amount>=200&&raw.age<9)root.Nitro61.warm();
 if(!raw.result||raw.amount<200||raw.age>=${classic?22.8:41})root.Nitro61.stop();`);
     if(!classic)return source;
     return source.replace('if(p.devil38&&root.Vault38)root.Vault38.paint(c,m,h,',`const extended61=N.jackpotSec===26;
  const age61=extended61&&m.age>=22.8?m.age-12:m.age;
  const original61={...m,age:age61};
  const drive61=extended61&&m.age>=10.8&&m.age<22.8;
  if(drive61&&root.Nitro61.paint(c,1200,h,m.age-10.8)){
   root.Vault38?.dispose();
  }else if(p.devil38&&root.Vault38)root.Vault38.paint(c,original61,h,`)
     .replace('else prize(c,m,h);','else prize(c,original61,h);')
   }
   // The later 60 s cut already has eight rounds. Replace only the
   // middle background, keeping the cast, point counter and round meter.
   if(file==='rush41.js'&&!classic)return source
     .replace('shot(c,h,cuts[i],t,m.low);',`const flight61=t>=29&&t<41&&w.Nitro61.paint(c,1200,h,t-29);
 if(!flight61)shot(c,h,cuts[i],t,m.low);`)
     .replace('if(centered){','if(centered&&!flight61){')
     .replace('text(c,scenes[n-1],600,',`text(c,flight61?(t<31?'ニトロ点火！':t<35.3?'大阪の夜空へ！':t<39.3?'大阪湾の海中を突っ走れ！':'水面へ、一気に浮上！'):scenes[n-1],600,`);
   if(file==='audio.js')return source
     .replace('queueMusic(m,shot);',`queueMusic(m,shot);
  if(shot?.key==='jackpot'){
    root.Nitro61.sound(ac,(b,g,lag)=>sound(b,g,1,false,false,0,lag)?.node,m.age-${classic?10.8:29},levels.fx&&masterLevel)
  }`)
     .replace('root.Foley38.tick(ac,m,levels.fx&&masterLevel,sound)',classic?
       `if(root.Night23.jackpotSec!==26||m.age<10.8||m.age>=22.8)
     root.Foley38.tick(ac,root.Night23.jackpotSec===26&&m.age>=22.8?{...m,age:m.age-12}:m,levels.fx&&masterLevel,sound)`
       :'root.Foley38.tick(ac,m,levels.fx&&masterLevel,sound)');
   return source
 }
 return {warm:movie.warm,supply:movie.supply,ready:movie.ready,stop,paint,sound,prepare,
   destroy(){stop();cache.clear();movie.destroy()}}
};
