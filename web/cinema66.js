// TA卍I NOTE. This factory also runs inside the opaque-origin player.
// Coordinates refer to the uncropped 188 × 105.75 layout drawings.
window.TNCinema66=function cinema66(root,source,wear,requestRoad){
 'use strict';
 const tracks={"d":[[81,42,21,-0.03],[77,42,22,-0.03],[71.5,41.5,22,-0.07],[81,42,23,0.06],[95,37.5,25,-0.02],[96,29.5,25,-0.05],[94,21,24,-0.04],[97,23.5,24,0.02],[97,22,24,-0.06],[92,20.5,22,-0.09],[97.5,24,23,-0.02],[103,26,23,-0.03],[102,28.5,24,-0.07],[100,28.5,26,-0.12],[111,25.5,32,-0.08],[113,29,51,-0.11]],"s":[null,[65,75,29,0.1],[109,59.5,26,0.08],[112.5,41,27,0.18],[118,29.5,29,0.11],[119.5,24,28,0.11],[123,25.5,28,0.14],[108.5,30.5,29,0.05],[107.5,28.5,29,0.03],[93,21.5,34,0.05],[94.5,19,37,-0.04],[103,27.5,33,-0.12],[90,37.5,36,-0.1],[79,38,37,-0.1],[78,39,38,-0.06],[80.5,35,39,-0.04]],"k":[[98,43.5,40,0.02],[98,39,41,0.06],[98,34,41,0.05],[97,30.5,41,0.04],[97,30.5,41,0.04],[99,29,40,0.08],[109.5,32.5,38,0.1],[113,25.5,33,-0.05],[86,34,39,-0.07],[92,41.5,38,0.18],[103,40.5,38,0.04],[126,48,38,0.31],[110,40.5,38,0.1],[100,38.5,38,0.13],[95,32.5,39,0.06],[94.5,33,39,0.07]],"a":[[107,28.5,17,-0.02],[110,28.5,27,-0.07],[114,25,33,-0.02],[120,42,35,0.03],[127,43,41,0.05],[128,60.5,41,0.02],[122,72,41,0.03],[110,76,41,-0.01],[121,45,41,0.03],[119,33.5,38,0.01],[112,25,37,-0.02],[103,24.5,38,-0.13],[102,23.5,39,-0.15],[106,25.5,38,-0.11],[109,24,39,-0.11],[107,23,37,-0.12]],"j":[[107.5,25,19,0.1],[115,25.5,20,0.08],[118,24,21,0.12],[119,27,19,0.09],[115.5,19,17,0.18],[104.5,23.5,20,0.3],[104,21,25,0.28],[105,17.5,26,0.35],[105.5,20,24,0.31],[98,20.5,23,0.3],[101,23,24,0.31],[99,29,24,0.29],[96,25.5,26,0.19],[96,25,30,0.08],[90,26,37,0.18],[89,28.5,46,0.16]],"p":[[91,37,41,-0.04],[91,37.5,41,-0.03],[94,41,40,-0.06],[107,50,40,-0.06],[111,43.5,42,-0.08],[106,35,40,-0.09],[104,30.5,41,-0.05],[105,29,40,-0.08],[106,28,41,-0.07],[104,27,40,-0.07],[100,25,40,-0.02],[98,27,41,-0.03],[97,30,42,-0.07],[102.5,34,41,-0.09],[114,41,41,-0.1],[113.5,43,41,-0.1]],"d2":[[82.5,40,35,-0.18],[69,43.5,34,-0.3],[130,49,33,0.32],[130,45,26,0.4],[90,37.5,34,-0.12],[101.5,37,41,0.14],[101,37,43,0.03],[138,31,32,0.04],[98,20.5,16,0.07],[87.5,21.5,19,-0.08],[64.5,18.5,20,-0.33],[60.5,16,20,-0.28],[57.5,29,21,-0.32],[73,26,20,-0.26],[71.5,17.5,20,-0.23],[80,28.5,27,-0.27]],"s2":[[104,36.5,37,0.07],[109.5,39,36,0.02],[116.5,41.5,36,0.1],[116,39,36,0.13],[112,35.5,36,0.06],[104,32,36,-0.05],[96.5,35.5,36,-0.09],[97.5,41.5,37,-0.02],[98,20,13,0.25],[100.5,23.5,17,-0.04],[100.5,20.5,16,-0.12],[75,27.5,20,-0.18],[59.5,21.5,14,0.06],[51.5,16,14,-0.07],[87,23,17,-0.32],[82,21.5,19,-0.15]],"k2":[[110,42.5,37,0.02],[114,44.5,38,-0.03],[115,44,38,0.01],[115.5,41.5,37,0.03],[114.5,36,38,0.04],[114,35,38,0.01],[115,31.5,39,0.04],[112.5,28,39,0.03],[76,28,16,0.06],[75,27,15,-0.05],[71,25.5,18,-0.03],[69,26,20,0.01],[65,29,25,0.11],[64.5,28.5,25,0.06],[69,29,28,0.07],[67.5,29,28,0.06]],"a2":[[97,37.5,44,-0.24],[95.5,36.5,44,-0.28],[95.5,37.5,45,-0.32],[103,31.5,45,-0.27],[106,29.5,46,-0.28],[103,32,44,-0.26],[96,32,45,-0.27],[105.5,26.5,44,-0.12],[86,19,16,-0.09],[82.5,27.5,19,-0.03],[107.5,31,18,-0.02],[96.5,46,22,0.02],[98,25,21,-0.15],[89,37,30,-0.13],[81,35,29,-0.09],[70,52,30,-0.17]],"j2":[[83,34.5,32,0.08],[90,35,30,0.09],[102.5,34,31,0.15],[102,34.5,31,0.22],[98,34,32,0.09],[108,32,28,0.15],[113.5,31,27,0.12],[114,31,26,0.11],[104.5,22,22,0.08],[106,24.5,22,0.11],[106,22.5,22,0.02],[99,24.5,22,0.13],[98.5,23.5,21,0.14],null,null,null],"p2":[[102.5,33,40,-0.05],[117.5,32,38,-0.08],null,[119,27,36,-0.02],[102,29,39,-0.09],[95.5,46,37,-0.23],[87.5,47.5,37,-0.22],null,[105.5,29.5,13,-0.01],[73,30,16,-0.04],[87,26,21,-0.08],[76.5,30,19,-0.32],[75,23.5,21,-0.29],[77.5,24.5,22,-0.3],[76.5,27,22,-0.25],[86.5,28.5,26,-0.22]],"k2double":[null,null,null,null,null,null,null,null,null,[145,27.5,18,-0.09],[117,24.5,18,-0.08],[122,26.5,20,-0.08],[125,27,29,-0.17],[120.5,28.5,29,-0.24],[111.5,31,28,-0.1],null]};
 const shots=['d','s','k','a','j','p','d2','s2','k2','a2','j2','p2','red','gate','dawn'];
 const patch=function patchSolo(raw,name){
 if(raw.includes('/*solo66*/'))return raw;
 const s='/*solo66*/\n'+raw;
 switch(name){
 case 'screen23.js':
   return s.replace('function render(c,raw){',`
// The machine owns the timer. Paint only the base exposure. A decoder that
// isn't ready leaves the original renderer, captions and effects intact.
root.TNSolo66=function(c,m,h,actor,age,action=false){
 if(m.plan?.team57||m.plan?.rush41||!root.TNCut66?.play||!(/^[dskajp]$/).test(actor))return false;
 const clock=Math.max(0,Number(m.t)||0);
 c.save();
 try{
  return !!root.TNCut66.play(c,1200,h,{solo:true,actor,t:clock,age:Math.max(0,Number(age??clock)||0),turn:action?1:0,part:0,caseIndex:0})
 }finally{c.restore()}
};
function render(c,raw){`)
     .replace("P.pon(c,1200,h,m.t,{ep:76},m);","if(!root.TNSolo66(c,m,h,'p',b.t,true))$&")
     .replace("P.pon(c,1200,h,m.t,{ep:won?80:lost?76:74},m);","if(!root.TNSolo66(c,m,h,'p',elapsed,true))$&")
     .replace("root.TNSix.portrait(root,c,1200,h,m.t,beat===2?", "if(!root.TNSolo66(c,m,h,'p',b.t,true))$&")
     .replace("if(hero==='p')root.TNSix.portrait(root,c,1200,h,m.t,9,true,'smile');", "if(hero==='p'){if(!root.TNSolo66(c,m,h,'p',t-3.33,true))root.TNSix.portrait(root,c,1200,h,m.t,9,true,'smile')}");
 case 'photography.js':
   return s.replace('function render(c,m,s,pic,h=409){','const group66=new WeakSet();\n$&')
     .replace('const {key:k,progress:p}=s,t=m.t;',`$&
 // Keep the prop, stunt and combat cels. Replace the single-driver portraits
 // and the parked radio views before projection and never redraw a face on top.
 const id66=({P5:'p',70:'k',71:'k',72:'k',d0:'d',f0:'d',c0:'s',c1:'s',h0:'s',a0:'a',a1:'a',e0:'a',e1:'a',b0:'j',b1:'j',g1:'j',p1:m.plan.hero||'a'})[k];
 if(k==='p1')group66.delete(s);
 if(id66&&root.TNSolo66?.(c,m,h,id66,s.sceneAge??s.age,s.block===2)){
  if(k==='p1')group66.add(s);
  if(!m.low)overlay(c,k,t,h);
  return
 }`)
     .replace("s.page==='p1'&&root.CelBank", "s.page==='p1'&&!group66.has(s)&&root.CelBank");
 case 'movie33.js':
   return s.replace('portrait(c,id,dx,0,593,h,m.t,',`c.save();c.translate(dx-303.5,0);
 const played66=root.TNSolo66?.(c,m,h,id,s.sceneAge);
 c.restore();
 if(!played66)portrait(c,id,dx,0,593,h,m.t,`);
 case 'venue27.js':
   return s.replace('const [lead,foe]=tail&&p.after25?.pair?p.after25.pair:people(p,m.board24);',`$&
 if(root.TNSolo66?.(c,m,h,lead,tail?m.tailAge:m.cabIdle?t:m.spinTime,!!p.duel23)){
   rain(c,h,t,m.low);
   return {score23:'drive',key:lead==='p'?'cab855':'venue27'}
 }`);
 case 'curb34.js':
   return s.replace('function driver(c,m,h,t,talk,close=false){',`$&
 if(root.TNSolo66?.(c,m,h,m.plan.star||m.plan.stand34.look?.hero,t,close)){shade(c,h);return}`);
 case 'mirror36.js':
   return s.replace('function driver(c,look,t,h,talk){',`$&
 if(root.TNSolo66?.(c,{t},h,'k',t)){
  box(c,590,0,610,h,shade(c,590,0,1200,0,'#04010a00','#030107d7'));return
 }`).replace('cover(c,poster,h,.396);',"if(!root.TNSolo66?.(c,m,h,'k',u-8.75,true))$&");
 case 'gold37.js':
   return s.replace('function paint(c,m,h){',`
 // Limit suppression to the current painter and canvas. Choice thumbnails,
 // combat, the gym lift and mechanical sequences are separate render passes.
 let film66=null;
 function with66(c,m,h,fn){
  const prev=film66,id=m.plan.gold37?.id||'s',n=m.result?3:m.landed,u=m.result?m.age:m.landAge;
  const actor=id==='p'&&n===0&&(u<2.75||u>=5.56)?'d':id==='n'&&n===2&&u<4.14?'k':actors[id];
  film66=!m.decision&&!['x','y','a','m'].includes(id)?{c,m,h,actor,u,action:n===2}:null;
  try{return fn(c,m,h)}finally{film66=prev}
 }
 function paint(c,m,h){return with66(c,m,h,paint66)}
 function paint66(c,m,h){`)
     .replace('function smile(c,m,h){','function smile(c,m,h){return with66(c,m,h,smile66)}\nfunction smile66(c,m,h){')
     .replace('function back(c,id,t,h,low=false){',`$&
 if(film66?.c===c){
  const f=film66;
  if(f.live||(f.live=root.TNSolo66?.(c,f.m,h,f.actor,f.u,f.action)))return
 }`)
     .replace(/function actor\(c,id,[^\n]*\{/,'$&\n if(film66?.live&&film66.c===c)return;')
     .replace('function stairs(c,h,t){','$&\n if(film66?.live&&film66.c===c)return;')
     .replace('const cabin=!custom(', 'const cabin=film66?.live||!custom(')
     .replace('c.drawImage(im,x,y,w,H);','if(!film66?.live)$&')
     .replaceAll('if(painted)root.Cast39.cover','if(film66?.live){}else if(painted)root.Cast39.cover');
 case 'game.js':
   return s.replace(/panel\.fillStyle=(?:'#090811'|aura);panel\.fillRect\(0,0,w,h\);/,`$&
 const stamp66=performance.now()/1000;
 panel.save();panel.scale(w/1200,w/1200);
 if(window.TNSolo66?.(panel,{t:stamp66},1200*h/w,Gold37.drivers(id),stamp66)){
  panel.fillStyle='#09081199';panel.fillRect(0,0,1200,1200*h/w)
 }
 panel.restore();`);
 default:return raw
 }
};
 const doc=root.document,images=new Map();
 let road=null,actors=null,pack=null,alive=true,asked=-Infinity,hold=0,retries=0,roadRetries=0;
 // Keep old save keys, file names, recorded cue IDs and the fixed manifest.
 function title(raw,name){
   if(name==='game.html')raw=raw.replace(/<title>[^<]*<\/title>/i,'<title>TA卍I NOTE</title>');
   if(name==='brand36.js')return `((root)=>{
     const mark='<span style="white-space:nowrap;font:900 .74em Georgia,serif;letter-spacing:.03em">TA<span style="color:#fb2852">卍</span>I NOTE</span>';
     root.Brand36={mark};
     for(const key of ['title36','logo36']){
       const el=document.getElementById(key);if(el)el.innerHTML=mark
     }
   })(window);`;
   if(name==='prologue32.js')raw=raw.replace(/const lines=\[.*?\];/,
     "const lines=['―雨の夜、大阪の街で、人の影を食べる子に出会った。','―影を失った仲間が、一人ずつ思い出をなくしていく。','―あの子を追うか、車に乗せて守るか。'];");
   if(name==='game.js')raw=raw.replace(/function book25\(\)\{[\s\S]*?\n\}(?=\n\$\('book25'\))/,
     `function book25(){
       dialog('全員モードのあらすじ','<h3>影のない客</h3><p>雨の新世界で、赤い傘を差した子が手を上げた。地面に映っていたのは、傘の影だけだった。</p><p>影を食べられたカイトは、仲間の名前を忘れ始める。六人は無線をつなぎ、失った記憶を追う。あの子が人の影を食べる理由とは？</p><p>各夜に一度、二つの行動から選べます。選択で仲間の返事や結末が変わります。</p>')
     }`);
   return raw.replace(/大阪腐種(?:[　 ]*\(?OSAKA BOOHOUL\)?)?|TA卍INOTE|OSAKA BOOHOUL/g,'TA卍I NOTE')
 }
 function make(src){
   if(!doc?.body||!src)return null;
   const v=doc.createElement('video');
   if(typeof v.play!=='function')return null;
   v.muted=v.defaultMuted=v.playsInline=true;v.preload='auto';v.disablePictureInPicture=true;
   v.setAttribute('playsinline','');v.setAttribute('muted','');v.setAttribute('aria-hidden','true');
   v.style.cssText='position:fixed;pointer-events:none;top:0;left:0;width:2px;height:2px;opacity:.001';
   const url=typeof src==='string'?src:URL.createObjectURL(src);
   v.src=url;doc.body.appendChild(v);
   const item={v,url,pending:false,attempt:-1e6,last:-1,lastChange:-1,frame:-1};
   if(v.requestVideoFrameCallback){
     function present(_,info){
       item.frame=info.mediaTime;
       if(alive&&v.isConnected)item.cb=v.requestVideoFrameCallback(present)
     }
     item.cb=v.requestVideoFrameCallback(present)
   }
   return item
 }
 function release(p){
   if(!p)return;
   const {v,url}=p;
   if(p.cb!=null)v.cancelVideoFrameCallback?.(p.cb);
   v.pause();v.removeAttribute('src');v.load();v.remove();
   if(url.startsWith('blob:'))URL.revokeObjectURL(url)
 }
 function pause(p){if(p&&!p.v.paused)p.v.pause()}
 function stop(){pause(actors);pause(road)}
 function clear(){
   for(const im of images.values())if(im.src)URL.revokeObjectURL(im.src);
   images.clear();release(actors);actors=pack=null
 }
 function destroy(){alive=false;clearTimeout(hold);clear();release(road);road=null}
 function plate(key){
   if(!pack?.plates?.[key]||!root.Image)return null;
   if(!images.has(key)){
     const im=new root.Image();
     im.decoding='async';im.src=URL.createObjectURL(pack.plates[key]);images.set(key,im)
   }
   const im=images.get(key);
   return im.naturalWidth>0&&im.naturalHeight>0?im:null
 }
 function attach(media){
   if(!alive||!media?.clip||pack===media)return;
   clear();pack=media;retries=0;
   // First composite and first dialogue can paint while the decoder opens.
   for(const id of 'dskajp')plate(id+'2');
   plate('red')
 }
 function supply(clip){if(clip&&alive&&!road)road=make(clip)}
 function read(item,time,lo,hi){
   if(!item)return null;
   const {v}=item,now=performance.now();
   if(v.error)return null;
   if(!v.seeking&&v.readyState>=1&&(Math.abs(v.currentTime-time)>.145||v.currentTime<lo-.03||v.currentTime>=hi)){
     try{v.currentTime=time;item.frame=-1}catch{}
   }
   if(v.paused&&!item.pending&&now-item.attempt>640){
     item.attempt=now;item.pending=true;
     const done=()=>{item.pending=false;if(!alive)pause(item)};
     try{Promise.resolve(v.play()).then(done,done)}catch{done()}
   }
   const tick=item.frame>=0?item.frame:v.currentTime;
   if(tick!==item.last){item.last=tick;item.lastChange=now}
   if(v.seeking||v.readyState<2||!v.videoWidth||tick<lo-.002||tick>=hi||
     Math.abs(tick-time)>.13||now-item.lastChange>145)return null;
   return {v,tick}
 }
 function travel(c,w,h,n,u){
   const start=n*3;
   const view=read(road,start+u%3,start,start+3);
   if(!view)return false;
   const v=view.v,f=Math.max(w/v.videoWidth,h/v.videoHeight);
   try{c.drawImage(v,(w-v.videoWidth*f)/2,(h-v.videoHeight*f)/2,v.videoWidth*f,v.videoHeight*f)}catch{return false}
   return true
 }
 // Each clip is two seconds of independently drawn action. The old-device
 // decoder consumes the same exposures on the same clock while MP4 seeks.
 function cut(c,w,h,key,u,split=false){
   const base=shots.indexOf(key)*2;
   const im=plate(key),frame=split?null:read(actors,base+u,base,base+2);
   if(!im&&!frame)return false;
   const n=Math.min(15,Math.max(0,Math.floor(((frame?frame.tick-base:u)+.001)*8)));
   const face=tracks[key]?.[n],ratio=404/222;
   const width=Math.max(w,h*ratio),height=width/ratio,cellScale=width*418/404/188;
   const shift=7/418*188,trim=6/418*188;
   const x=split&&face?Math.min(0,Math.max(w-width,w*.5-(face[0]-shift)*cellScale)):(w-width)/2;
   const y=(h-height)*(face?.[1]<32?.05:.26);
   c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
   try{
     if(frame)c.drawImage(frame.v,x,y,width,height);
     else c.drawImage(im,n%4*404,Math.floor(n/4)*222,404,222,x,y,width,height)
   }catch{c.restore();return false}
   function dress(shot){
     const point=tracks[shot]?.[n];
     if(!point||!wear?.tracked)return;
     const [localX,localY,b,angle=0]=point;
     wear.tracked(c,key[0],x+(localX-shift)*cellScale,y+(localY-trim)*cellScale,b*cellScale,
       n/8,{shot,frame:n,cellScale,localX,localY,angle})
   }
   dress(key);if(key==='k2')dress('k2double');
   c.restore();
   return true
 }
 function group(c,w,h,t){
   if(![...'dskajp'].every(id=>plate(id+'2')))return false;
   c.save();
   for(const [i,id] of [...'dskajp'].entries()){
     c.save();c.translate(i*w/6,0);
     // The radio takes occupy the first second of each two-part clip.
     cut(c,w/6+.4,h,id+'2',(t+i*.054)%1,true);
     c.fillStyle='#090711cc';c.fillRect(0,0,Math.max(1,w/500),h);
     c.restore()
   }
   c.restore();return true
 }
 // The three columns are the three lines of a turn. A radio reverse
 // shot stays inside the car. Reveal the double, the door opening and
 // sunrise only when the corresponding line has been spoken.
 const edit=[
   ['R-U','BRu','-RF','KRD','RR-','-RR'],
   ['UKD','KRR','-23','4BU','RRR','5R6'],
   ['G-R','-R-','GRR','g-B','RR-','-RR'],
   ['R-2','UBR','5BR','06L','l7R','RR7']
 ];
 const inserts={U:['red',0],u:['red',1],D:['k2',1],K:['k2',1],
   G:['gate',0],g:['gate',1],L:['dawn',0],l:['dawn',1],F:['red',.45]};
 function play(c,w,h,q){
   if(!alive||!doc?.body)return false;
   const {actor,caseIndex:i=0,turn=0,part=0,solo=false,hot=false,all=false,choice=false}=q;
   const u=Math.max(0,q.age||0),t=Math.max(0,q.t||0);
   // Some WebKit versions lose an in-flight blob resource after a
   // frame switch. Retry once with a detached URL. The exposure clock
   // keeps moving during recovery and never depends on a media event.
   if(actors?.v.error&&pack&&retries++===0){
     const old=actors;actors=null;release(old);
     pack={...pack,clip:new Blob([pack.clip],{type:'video/mp4'})}
   }
   if(road?.v.error&&roadRetries++===0){
     release(road);road=null;asked=-Infinity
   }
   if(!actors&&pack)actors=make(pack.clip);
   if(!road&&performance.now()-asked>30000){
     asked=performance.now();
     if(requestRoad)requestRoad();else supply('film/nightshift66.mp4')
   }
   if(!choice){
     clearTimeout(hold);hold=setTimeout(stop,380)
   }
   if(!pack){
     if(requestRoad&&!road)return false;
     return travel(c,w,h,Math.floor(t/3)%8,t)
   }
   if(all&&group(c,w,h,u)){pause(actors);return true}
   if(choice)return cut(c,w,h,actor+'2',u%1,true);
   const drive=i===0?0:i===1?[1,2,3,4,5,6][turn%6]:i===2?1:turn<3?6:7;
   let key=actor||'red',at=u%2;
   const pace=Math.min(1.22,Math.max(.84,(q.length||2)/2));
   const tick=Math.min(1.99,u/pace);
   if(hot||all||(!solo&&u>=(q.length||2.67))){
     const passed=hot?q.hold||0:all?u:u-(q.length||2.67);
     if(travel(c,w,h,hot?6:drive,passed))return true;
     key=actor+'2';at=passed%1
   }else if(solo||q.preview){
     const radio=solo?!turn:(turn+part)%2===0;
     if(radio&&actor&&at<1)key=actor+'2';
     else if(radio&&actor)at-=1;
     if(u>=2&&!solo&&travel(c,w,h,Math.floor(t/3)%8,t))return true
   }else{
     const code=edit[i]?.[turn]?.[part]||'-';
     const insert=inserts[code];
     at=tick;
     if(code==='B'||code==='R'||code!=='-'&&tick<1){
       key=actor+'2';
       if(code==='R'&&tick>=1){key=actor;at=tick-1}
     }else if(insert){
       [key,at]=insert;at+=tick-1
     }else if(/^\d$/.test(code)){
       // The middle of the rendered shot contains the action, not the
       // first second of a static lead-in.
       if(travel(c,w,h,+code,1.04+tick-1))return true;
       key=actor;at=tick-1
     }
   }
   if(cut(c,w,h,key,at))return true;
   if(cut(c,w,h,actor+'2',u%1,true))return true;
   return travel(c,w,h,drive,u)
 }
 attach(source);
 return {get art(){return !!pack},play,supply,attach,stop,destroy,patch,title,group}
};
