// TA卍I NOTE. This factory also runs inside the opaque-origin player.
// Coordinates refer to the uncropped 188 × 105.75 layout drawings.
window.TNCinema66=function cinema66(root,source,wear,requestRoad,requestAction,expectLocal){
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
     .replace('if(!b.cross)preload(b.clash);','const clash67=root.TNCut66?.duel(c,1200,h,b,true);if(!clash67&&!b.cross)preload(b.clash);')
     .replace('if(b.cross){','if(clash67){}else if(b.cross){')
     .replace('if(b.intro||!root.Combat23?.draw(c,id,b.q,h,m.low))','if(!root.TNCut66?.duel(c,1200,h,b,false)&&(b.intro||!root.Combat23?.draw(c,id,b.q,h,m.low)))')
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
     "const lines=['―うんちしか食べられない種族がいる。','―その名は腐種。今夜も六人で地下の兄弟に夜食を届ける。','―いつもの合図に、今夜は返事がない。'];");
   if(name==='game.js')raw=raw.replace(/function book25\(\)\{[\s\S]*?\n\}(?=\n\$\('book25'\))/,
     `function book25(){
       dialog('全員モードのあらすじ','<h3>夜明けの晩餐</h3><p>人のふりをして大阪の夜を走る六人。正体は、うんちを食べなければ生きていけない腐種（ふしゅ）だ。</p><p>毎晩、地下の兄弟に夜食を届ける。お椀を二度たたくと同じ音が返ってくるはずが、今夜は静まり返っていた。回収局の車が持ち去ったのは何だったのか。焼却まで、あと一晩。</p><p>全四幕。各幕で一度、二つの行動から選べます。選択で仲間の返事や結末が変わります。</p>')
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
 function stop(){pause(actors);pause(road);stopAction()}
 function clear(){
   for(const im of images.values())if(im.src)URL.revokeObjectURL(im.src);
   images.clear();release(actors);actors=pack=null
 }
 function destroy(){alive=false;clearTimeout(hold);clear();clearAction();release(road);road=null}
 function plate(key){
   if(!pack?.plates?.[key]||!root.Image)return null;
   if(!images.has(key)){
     const im=new root.Image();
     im.decoding='async';
     if(key.startsWith('lead-'))im.onload=()=>{if(alive&&images.get(key)===im&&firstUnit())ready?.()};
     im.src=URL.createObjectURL(pack.plates[key]);images.set(key,im)
   }
   const im=images.get(key);
   return im.naturalWidth>0&&im.naturalHeight>0?im:null
 }
 function attach(media){
   if(!alive||!media?.clip||pack===media)return;
   clear();pack=media;retries=0;
   // A cast change is atomic. Drop any temporary street doubles, including
   // ones that finished downloading while the user's own film was loading.
   for(const id of team){
     const key='lead-'+id;
     if(faces.has(id)){URL.revokeObjectURL(faces.get(id).src);faces.delete(id)}
     if(pack.plates?.[key])plate(key)
   }
   // Never mix an arriving local performance with an in-flight public
   // negative. Only the owner's verified archive contains these frames.
   if(pack.crew69){
     release(crew);crew=null;
     buffers.crew69=pack.crew69;
     for(const key of performances){
       const old=stills.get(key);
       if(old){URL.revokeObjectURL(old.src);stills.delete(key)}
       buffers[key]=pack.plates[key]
     }
   }
   // First composite and first dialogue can paint while the decoder opens.
   for(const id of 'dskajp')plate(id+'2');
   plate('red')
 }
 function supply(clip){if(clip&&alive&&!road)road=make(clip)}
 function read(item,time,lo,hi,actionFilm=false){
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
   // Only the private wardrobe track requires exact presented frames.
   // WebKit can briefly report the next keyframe after a seek.
   const tick=!actionFilm&&item.frame>=0?item.frame:v.currentTime;
   if(tick!==item.last){item.last=tick;item.lastChange=now}
   if(v.seeking||v.readyState<2||!v.videoWidth||tick<lo-.002||tick>=hi||
     Math.abs(tick-time)>(actionFilm ? .15:.13)||now-item.lastChange>145)return null;
   return {v,tick}
 }
 function travel(c,w,h,n,u){
   const start=n*3;
   const view=read(road,start+u%3,start,start+3);
   if(!view)return false;
   scene='road';pause(actors);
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
 // The public radio reel contains only original fictional performances.
 // Individual dashboard takes stay attached to the account's local player.
 const team='dskajp',names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
 let dispatch=null,crew=null;
 function available(){return dispatch?.naturalWidth===768&&dispatch.naturalHeight===2304}
 function channel(c,id,w,h,t,badge=false){
   const ix=team.indexOf(id);
   if(ix<0||!id)return false;
   // The quick duck in the radio take crosses his eyes. Keep it in the
   // long shot and use the surrounding reply frames in the narrow strip.
   const beat=id==='p'?[0,1,3,4,5,4,3,1][Math.floor(8*t)%8]/8:t%1;
   if(firstUnit()&&portrait(c,id,w,h,badge?0:t,badge))return true;
   if(!badge&&pack&&cut(c,w,h,id+'2',beat,true))return true;
   if(!available())return false;
   // Eight independently drawn exposures per driver. Register on the eye
   // line and trim the seams where successive exposures meet.
   const n=badge?0:Math.floor(t*6)%8;
   const sx=192*(n%4),sy=192*(ix*2+(n>>2));
   const sw=Math.min(184,184*w/h),sh=Math.min(184,184*h/w);
   const offset=Math.min(192-sw-4,Math.max(4,96-sw/2+([3,2,0,1,0,1][ix])));
   c.drawImage(dispatch,sx+offset,sy+(192-sh)*.46,sw,sh,0,0,w,h);
   if(wear?.tracked){
     const x=w/2+([0,0,-1,6,10,10,4,0][n])*h/184;
     wear.tracked(c,id,x,.413*h,.47*h,t,{facing:[0,0,-.08,.58,.77,.73,.4,0][n]})
   }
   return true
 }
 function badge(c,id,x,y,b){
   if(!firstUnit()&&!available())return false;
   c.save();const s=b*1.84;c.translate(x-s/2,y-s*.46);
   channel(c,id,s,s,0,true);c.restore();return true
 }
 function radio(c,w,h,id,t,side='right',label=false){
   if(!id||!team.includes(id)||(!firstUnit()&&!available()&&!plate(id+'2')))return false;
   // The speaker stays in the outer quarter of the action picture. Keep
   // the timecode, payline and dialogue clear even on a 320px viewport.
   const left=side==='left',width=Math.round(Math.min(w*.285,h*.72)),edge=width*.115;
   const x=left?0:w-width,y=0;
   c.save();c.translate(x,y);
   c.beginPath();c.moveTo(left?0:edge,0);c.lineTo(width,0);
   c.lineTo(left?width-edge:width,h);c.lineTo(0,h);c.closePath();c.clip();
   const ok=channel(c,id,width,h,t);
   if(ok){
     const grad=c.createLinearGradient(0,0,0,h);
     grad.addColorStop(0,'#03071475');grad.addColorStop(.25,'#03071400');grad.addColorStop(.64,'#04061400');grad.addColorStop(1,'#080616ed');
     c.fillStyle=grad;c.fillRect(0,0,width,h);
     c.strokeStyle='#110915';c.lineWidth=w*.009;c.stroke();
     c.strokeStyle='#f4c683';c.lineWidth=w*.004;c.stroke();
     if(label){
       const font=Math.min(h*.113,width*.182);
       c.font='800 '+font+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
       c.fillStyle='#fff2d6';c.shadowBlur=font*.12;c.shadowColor='#09030a';
       c.fillText(names[team.indexOf(id)],width*(left?.45:.55),h*.854,width*.81)
     }
   }
   c.restore();return ok
 }
 function group(c,w,h,t){
   if(!firstUnit()&&![...team].every(id=>plate(id+'2'))&&!available())return false;
   c.save();c.fillStyle='#090711';c.fillRect(0,0,w,h);
   for(const [i,id] of [...'dskajp'].entries()){
     c.save();c.translate(i*w/6,h*.12);
     // The radio takes occupy the first second of each two-part clip.
     const height=h*.74;
     channel(c,id,w/6+.4,height,t+i*.054);
     if(height<h&&c.createLinearGradient){
       const shade=c.createLinearGradient(0,h*.51,0,height);
       shade.addColorStop(0,'#08061100');shade.addColorStop(1,'#080611');
       c.fillStyle=shade;c.fillRect(0,h*.51,w/6+.5,h*.49)
     }
     c.fillStyle='#090711cc';c.fillRect(0,0,Math.max(1,w/500),h);
     c.restore()
   }
   c.restore();return true
 }
 // A full take stays on its speaker. Old 'double' and driving inserts
 // belonged to the previous script and must not override this shot.
 // No likenesses on the public reels. Times refer to the film clock in
 // seconds, independent of the draw, reel stops, and current frame rate.
 const scenes='breach parry umbrella grab double door key flare cab radio guard sun shadow lunge strike shelter'.split(' ');
 const fight=['claw','dive','clash','riposte','shatter'];
 // The new shots use local 400 x 220 camera registration. Null readings
 // protect the fox mask when it covers the performer's own eyes.
 const closeups={"d":[[171,83,94,-0.12,0.1],[174,94,91,-0.13,0.13],[174,97,91,-0.26,0.39],[140,93,87,-0.29,0.34],[142,85,85,-0.29,0.37],[146,82,82,-0.3,0.46],[147,78,78,-0.31,0.47],[202,66,77,-0.26,0.64],[211,66,75,-0.26,0.73],[212,59,74,-0.24,0.76],[211,58,75,-0.18,0.78],[212,71,75,-0.11,0.76],[210,74,78,-0.1,0.69],[195,78,83,-0.15,0.5],[180,68,89,-0.08,0.28],[174,56,89,-0.09,0.16]],"s":[[218,69,55,0.04,0.07],[237,74,83,0.08,0.21],[248,75,99,0.12,0.37],[258,68,99,0.16,0.55],[252,78,103,0.1,0.55],[256,77,103,0.13,0.56],[255,66,110,0.13,0.58],[226,66,121,0.13,0.58],[232,69,119,0.13,0.58],[227,67,115,0.13,0.56],[222,65,110,0.15,0.56],[218,65,111,0.15,0.54],[213,62,117,0.22,0.51],[196,57,120,0.22,0.48],[188,51,117,0.26,0.44],[188,58,119,0.29,0.37]],"k":[[230,78,83,0.14,0.46],[237,80,85,0.11,0.55],[208,95,80,0.03,0.48],[149,89,72,-0.03,0.56],[153,70,59,-0.15,0.62],[119,59,61,-0.42,0.72],[90,63,59,-0.72,0.72],[75,60,54,-0.96,0.81],[102,66,51,-0.99,0.82],[240,69,49,0.17,-0.37],[277,62,51,0.2,-0.42],[279,65,51,0.19,-0.42],[278,67,51,0.24,-0.35],[249,51,53,0.19,0.37],[229,81,69,0.15,0.42],[218,68,77,0.16,0.43]],"a":[[199,65,111,-0.26,0.21],[211,66,110,-0.16,0.36],[231,76,95,-0.13,0.41],[229,72,67,-0.03,0.36],[225,62,59,-0.04,0.36],[232,99,66,-0.19,0.54],[217,105,68,-0.26,0.45],[219,89,68,-0.09,0.37],[224,55,66,0.11,0.33],[213,51,56,0.1,0.36],[208,69,56,-0.07,0.31],[205,62,56,-0.15,0.37],[211,66,60,-0.17,0.36],[213,68,61,-0.08,0.33],[212,70,65,-0.14,0.31],[211,70,69,-0.12,0.23]],"j":[[227,65,88,0.18,0.57],[232,77,86,0.2,0.59],[230,79,85,0.16,0.62],[235,65,86,0.22,0.62],[232,56,85,0.27,0.61],[225,69,85,0.21,0.61],null,null,null,null,null,null,null,[231,78,84,-0.04,0.39],[249,49,89,0.24,0.56],[248,47,91,0.25,0.53]],"p":[[218,85,85,-0.13,0.11],[225,62,85,-0.19,0.28],[218,58,81,-0.23,0.38],[209,77,71,-0.2,0.49],[208,67,67,-0.2,0.44],[202,45,49,-0.24,0.38],[194,56,55,-0.24,0.25],[216,73,61,-0.31,0.3],[227,71,71,-0.28,0.19],[225,81,77,-0.22,0.15],[288,46,72,-0.03,-0.22],[298,115,67,0.47,-0.28],[251,70,71,-0.16,0.08],[240,71,70,-0.17,0.37],[193,67,84,-0.32,0.21],[194,43,85,-0.29,0.26]]};
 const faces=new Map(),waitLocal=expectLocal?performance.now()+6500:0;
 const performances=[...team].map(id=>'perform-'+id);
 const keys=[...scenes,...fight,...performances];
 const media={},buffers={},tries={},stills=new Map();
 let scene='',retryTime=0;
 const duration=id=>fight.includes(id)?3:2;
 function clearAction(){
   release(crew);crew=null;
   for(const im of faces.values())URL.revokeObjectURL(im.src);
   faces.clear();
   if(dispatch){dispatch.onload=null;URL.revokeObjectURL(dispatch.src);dispatch=null}
   for(const p of Object.values(media))release(p);
   for(const im of stills.values())URL.revokeObjectURL(im.src);
   stills.clear()
 }
 // All 21 takes are on the two MP4s. Under sustained decoder failure
 // use the closest reaction shot when there is no same-take exposure bank.
 const coverCut={parry:'guard',umbrella:'clash',shadow:'double',shelter:'cab',
   strike:'riposte',shatter:'flare',sun:'door'};
 const requests=new Map();
 function receive(name,clip){
   if(!clip||!alive||buffers[name])return;
   if(name.startsWith('lead-')&&root.Image){
     const id=name.slice(5);
     if(pack||!id||id.length!==1||!team.includes(id)||faces.has(id))return;
     const im=new root.Image();
     im.decoding='async';
     im.onload=()=>{if(alive&&faces.get(id)===im&&firstUnit())ready?.()};
     faces.set(id,im);im.src=URL.createObjectURL(clip)
   }else if(name==='dispatch'&&root.Image){
     buffers[name]=clip;
     dispatch=new root.Image();dispatch.decoding='async';
     dispatch.onload=()=>{if(alive&&available())ready?.()};
     dispatch.src=URL.createObjectURL(clip)
   }else if(name==='bridge'||name==='encounter'||name==='crew69')buffers[name]=clip;
   else if(keys.includes(name)){
     buffers[name]=clip;
     strip(name)
   }
 }
 function request(name){
   name=coverCut[name]||name;
   if(buffers[name]||!alive)return;
   const now=performance.now();
   if(now<(requests.get(name)||0))return;
   requests.set(name,now+30000);
   if(requestAction)requestAction(name);
   else root.TNSlotData?.action67?.(name)?.then(clip=>receive(name,clip)).catch(()=>{})
 }
 function prime(){
   const now=performance.now();
   if(!alive||now<retryTime)return;
   retryTime=now+30000;
   if(!pack&&now<waitLocal){
     retryTime=waitLocal;
     for(const id of ['umbrella','cab','radio','encounter','bridge'])request(id);
     return
   }
   if(!pack){
     request('dispatch');
     for(const id of 'pkjasd')if(!faces.has(id))request('lead-'+id)
   }
   for(const id of 'pdkjsa')request('perform-'+id);
   request('crew69');
   // Fetch the first shots before the two movie files and only
   // prefetch the following exposures for the actual route chosen.
   for(const id of ['umbrella','double','cab','radio','breach','guard','encounter','bridge'])request(id)
 }
 function strip(id){
   id=coverCut[id]||id;
   if(!root.Image||!keys.includes(id))return null;
   if(!buffers[id]){request(id);return null}
   let im=stills.get(id);
   if(!im){
     if(stills.size>=9){
       const first=stills.keys().next().value;
       URL.revokeObjectURL(stills.get(first).src);stills.delete(first)
     }
     im=new root.Image();im.decoding='async';
     im.src=URL.createObjectURL(buffers[id]);
     im.decode?.().catch(()=>{})
   }else stills.delete(id);
   stills.set(id,im);
   return im.naturalWidth>0&&im.naturalHeight>0?im:null
 }
 // The on-demand presentation carries a mixed stereo score. It is not
 // needed for game playback. WebKit can fail a seek on its interleaved
 // audio track. The pinned fast-start file contains a second (audio)
 // trak box at 3744. Leave the byte offsets intact for the picture samples.
 function bridgePicture(){
   const full=buffers.bridge;
   if(full.size!==3441057)return full;
   return new Blob([full.slice(0,3748),'free',full.slice(3752)],{type:'video/mp4'})
 }
 function stopAction(){pause(media.bridge);pause(media.encounter);pause(crew)}
 function action(c,w,h,id,age,sound,rate=1){
   const span=duration(id),cg=span===3,name=cg?'bridge':'encounter';
   const n=(cg?fight:scenes).indexOf(id);
   if(n<0||age<0||!Number.isFinite(age))return false;
   const u=Math.min(span-.043,age),base=span*n;
   if(media[name]?.v.error&&(tries[name]||0)<2){
     tries[name]=(tries[name]||0)+1;release(media[name]);media[name]=null
   }
   if(!media[name]&&buffers[name]){
     media[name]=make(cg?bridgePicture():buffers[name])
   }
   const v=media[name]?.v;
   if(v&&v.playbackRate!==rate)try{v.playbackRate=rate}catch{}
   // Let contiguous shots play through the cut. Forcing a seek to
   // every scene boundary causes gaps on mobile hardware decoders.
   const im=strip(id),frame=read(media[name],base+u,0,cg?15:32,true);
   if(!frame&&!im)return false;
   const src=frame?.v||im;
   const alt=coverCut[id]||id,altSpan=duration(alt);
   const sw=frame?src.videoWidth:src.naturalWidth/4,sh=frame?src.videoHeight:src.naturalHeight/(altSpan*2);
   const tile=frame?0:Math.floor(u*altSpan/span*8);
   const k=Math.max(w/sw,h/sh),cw=w/k,ch=h/k;
   try{
     c.drawImage(src,tile%4*sw+(sw-cw)/2,Math.floor(tile/4)*sh+(sh-ch)*.39,cw,ch,0,0,w,h)
   }catch{return false}
   pause(actors);pause(road);pause(crew);pause(cg?media.encounter:media.bridge);
   scene=id;
   (sound||root.TNImpact67)?.(id,u);
   return true
 }
 function battle(c,w,h,u,sound){
   if(!alive||u<0||u>=15)return false;
   prime();clearTimeout(hold);hold=setTimeout(stop,380);
   const index=Math.floor(u/3);
   if(index<4)strip(fight[index+1]);
   return action(c,w,h,fight[index],u%3,sound)
 }
 // Individual exhibitions and glass confrontations use the same
 // camera negatives. Keep the old voices, payoff, impact and stop HUD.
 function duel(c,w,h,b,contact){
   if(!alive||!b||b.key24)return false;
   prime();clearTimeout(hold);hold=setTimeout(stop,380);
   const hero='dskajp'.includes(b.id)?b.id:b.opponent;
   const reply=({d:'parry',s:'umbrella',k:'strike',a:'guard',j:'dive',p:'grab'})[hero];
   const attack=({f:'lunge',w:'claw',i:'breach'})[b.id]||reply||'parry';
   const finish=({d:'clash',s:'strike',k:'riposte',a:'parry',j:'guard',p:'grab'})[hero]||'clash';
   const age=Math.max(0,b.t||0);
   if(b.intro){
     strip(attack);strip(finish);
     return action(c,w,h,'claw',.49+age)
   }
   let id=contact?finish:attack;
   strip(finish);
   if(!contact&&reply&&hero===b.id&&perform(c,w,h,hero,age))return true;
   if(!contact&&reply&&hero===b.id&&pack){
     strip(id);
     if(age<.68)return cut(c,w,h,hero,age);
   }
   const span=duration(id),lead=contact?0:reply&&hero===b.id&&pack?.clip ? .68:0;
   const u=age-lead+Math.max(0,span+lead-(b.duration||span))*.47;
   if(u>=span+.05)return sequence(c,w,h,['clash','parry','guard'],u-span);
   return action(c,w,h,id,Math.max(0,u))
 }
 // Each encounter has a foreground action and a reaction. The fork
 // changes what is shown, not only the text underneath the film.
 // Each letter belongs to the speaker of that line. Capital letters
 // are the new close action, lower case the combat cut. A dash lets
 // the environment or the other end of the radio answer the driver.
 const acts=[
   'PKSAJD pk--j-',
   'PkSAjd pK---D',
   'PksAjd -KsaJ-'
 ].map(row=>row.replaceAll(' ',''));
 const beats=[
   'PKJ ASD k-- -dp --- ---',
   'SDk PJA --- j-- k-- ---',
   'AJP KsD j-- --- P-S -a-',
   'Jd- APK DSa --- S-- ---'
 ].map(row=>row.replaceAll(' ',''));
 function stunt(q){
   if(q.all||q.ordinary||q.choice||q.result||q.solo)return '';
   const i=q.caseIndex||0;
   const j=q.preview?(q.chapter??(12*i+6*(q.part||0)+(q.turn||0)))%12:3*(q.turn||0)+(q.part||0);
   let take=(q.preview?acts:beats)[i]?.[j];
   if(q.preview&&q.route===1){
     if(i===0&&j===4)take='j';
     if(i===0&&j===5)take='d';
     if(i===2&&j===4)take='J'
   }

   return take?.toLowerCase()===q.actor?take:''
 }
 function bank(id){return pack?plate('lead-'+id):faces.get(id)}
 function firstUnit(){
   // Switch the entire cast and every reel together on the first
   // complete decode. Never use a different driver's substitute frame.
   return [...team].every(id=>{const im=bank(id);return im?.naturalWidth===1600&&im.naturalHeight===880})
 }
 // Eye registration on the 400 x 220 animation negative, per exposure.
 const leadEyes={"d":[[195,80,108,-0.14],[195,80,108,-0.1],[198,82,108,-0.12],[193,78,108,-0.13],[191,79,108,-0.13],[193,79,106,-0.1],[191,74,104,-0.12],[191,76,106,-0.13],[195,80,106,-0.1],[191,75,104,-0.08],[191,73,104,-0.06],[193,78,104,-0.07],[188,74,104,-0.08],[191,74,104,-0.1],[188,74,104,-0.1],[193,76,104,-0.08]],"s":[[224,89,101,0.26],[224,89,101,0.23],[224,89,101,0.23],[224,89,101,0.23],[224,91,104,0.22],[221,91,104,0.22],[221,93,104,0.22],[221,98,104,0.22],[219,101,104,0.22],[219,96,104,0.21],[221,85,104,0.22],[224,80,106,0.22],[224,79,101,0.22],[226,79,101,0.17],[233,74,101,0.06],[238,67,101,0.1]],"k":[[224,99,99,0.46],[221,104,99,0.46],[221,99,99,0.46],[221,101,99,0.45],[219,98,94,0.42],[216,81,94,0.44],[209,88,92,0.39],[191,76,92,0.42],[188,82,96,0.4],[179,73,92,0.44],[167,78,94,0.44],[169,82,94,0.45],[167,84,94,0.44],[172,88,94,0.42],[179,86,94,0.44],[174,88,94,0.43]],"a":[[162,80,104,-0.3],[193,75,108,-0.27],[205,71,108,-0.3],[198,82,115,-0.19],[195,79,106,-0.11],[193,81,106,-0.06],[195,86,106,0],[179,91,104,0.05],[176,85,106,0.12],[158,101,104,-0.19],[153,108,106,-0.26],[151,101,108,-0.3],[162,98,104,-0.18],[179,81,106,-0.11],[160,74,106,-0.18],[148,74,108,-0.2]],"j":[[195,78,111,0.15],[195,85,108,0.12],[184,80,108,0.09],[188,82,106,0.04],[181,81,101,0.07],[172,65,101,0.02],[167,58,101,0.05],[162,58,101,0.02],[139,64,104,0.04],[127,61,101,0.01],[167,104,101,-0.03],[238,118,101,0.12],[275,91,106,0.2],[261,72,106,0.1],[266,84,106,0.17],[249,91,108,0.15]],"p":[[214,73,104,-0.12],[200,82,106,-0.16],[198,80,104,-0.2],[181,73,104,-0.25],[158,58,106,-0.4],[165,58,104,-0.4],[169,98,104,-0.51],[146,74,104,-0.43],[169,75,104,-0.44],[167,89,104,-0.54],[169,85,101,-0.4],[151,61,101,-0.36],[162,67,106,-0.4],[158,58,108,-0.39],[160,60,111,-0.29],[162,62,108,-0.3]]};
 const publicEyes={
   d:[201,201,201,204,201,201,201,201,201,201,201,201,201,201,201,201],
   s:[159,173,181,174,178,179,180,175,176,173,169,177,173,174,179,178],
   k:[249,268,249,288,268,264,262,277,281,280,266,266,270,253,247,237],
   a:[156,144,145,151,150,146,144,169,189,172,164,166,158,142,135,143],
   j:[194,193,179,183,169,166,151,143,138,131,125,131,128,136,143,150],
   p:[194,198,201,211,198,197,209,219,220,211,215,221,234,225,222,222]
 };
 function anchor(id,n){
   if(!pack)return [publicEyes[id]?.[n]||200,id==='k'&&n>=8&&n<11?109:66,id==='d'?74:88];
   const pair=leadEyes[id]?.[n];
   return pair||[200,84,96]
 }
 function portrait(c,id,w,h,t,badge){
   const im=bank(id);
   if(!im?.naturalWidth)return false;
   const step=Math.floor(Math.max(t,0)*8)%16;
   const n=badge?0:step,[x,y,b,angle=0]=anchor(id,n);
   const ratio=w/h;
   const sh=Math.min(220,400/ratio,b*(badge?1.72:2.35)),sw=sh*ratio;
   const left=Math.max(0,Math.min(400-sw,x-sw*.5));
   const top=Math.max(0,Math.min(220-sh,y-sh*(badge?.46:.4)));
   const z=w/sw;
   c.drawImage(im,n%4*400+left,(n>>2)*220+top,sw,sh,0,0,w,h);
   if(pack)wear?.tracked?.(c,id,(x-left)*z,(y-top)*z,b*z,t,{angle,headOnly:n>=2&&n<=13,power:0});
   return true
 }
 function leadShot(c,w,h,id,u,impact){
   const im=bank(id);
   if(!im?.naturalWidth||u<0||u>=2)return false;
   const n=Math.floor(u*8),[x,y,b,angle=0]=anchor(id,n);
   const zoom=Math.max(w/400,h/220),cw=w/zoom,ch=h/zoom;
   // At the impact favour the prop as well as the eyes. Keep one
   // smooth camera move, independent of the blink/registration track.
   const left=Math.max(0,(400-cw)*.5);
   const hand=Math.min(1,u*2.8,Math.max(0,(2-u)*2.8));
   const top=Math.max(0,(220-ch)*(.35+hand*({d:.41,s:.28,k:.08,a:.11,j:.09,p:.12}[id]||0)));
   try{c.drawImage(im,n%4*400+left,(n>>2)*220+top,cw,ch,0,0,w,h)}catch{return false}
   const guard=n>1&&n<14;
   if(pack)wear?.tracked?.(c,id,(x-left)*zoom,(y-top)*zoom,b*zoom,u,{angle,headOnly:guard,power:guard?0:.48});
   scene='lead-'+id;stopAction();pause(actors);pause(road);
   (impact||root.TNImpact67)?.(scene,u);
   return true
 }
 function perform(c,w,h,id,u,impact){
   const index=team.indexOf(id),key='perform-'+id;
   if(index<0||u>=2||u<0)return false;
   const sheet=strip(key);
   if(!crew&&buffers.crew69)crew=make(buffers.crew69);
   const base=2*index,frame=read(crew,base+u,base,base+2);
   if(!frame&&!sheet)return false;
   const source=frame?.v||sheet,sw=frame?source.videoWidth:source.naturalWidth/4;
   const sh=frame?source.videoHeight:source.naturalHeight/4;
   const n=frame?0:Math.min(15,Math.floor(u*8));
   const zoom=Math.max(w/sw,h/sh),cw=w/zoom,ch=h/zoom;
   // Protect the top of the face in the wide display. Captions own
   // the bottom fifth, including during a reach.
   const top=(sh-ch)*.2;
   try{c.drawImage(source,n%4*sw+(sw-cw)/2,(n>>2)*sh+top,cw,ch,0,0,w,h)}catch{return false}
   if(pack?.crew69&&wear?.tracked){
     const f=frame?Math.max(0,Math.min(15,Math.floor((frame.tick-base+.001)*8))):n;
     const anchor=closeups[id][f];
     if(anchor){
       const [x,y,b,angle,facing]=anchor;
       // In close combat keep the attacking arm, the fork and the
       // delivery tin in front of the uniform and shoulder effects.
       const guard=f>=3&&f<=13||id==='a'||id==='p'&&f>8;
       wear.tracked(c,id,(x-(sw-cw)/2)*zoom,(y-top)*zoom,b*zoom,u,
         {angle,facing,headOnly:guard,power:guard?0:1})
     }
   }
   scene=key;pause(media.bridge);pause(media.encounter);pause(actors);pause(road);
   (impact||root.TNImpact67)?.(key,u);
   return true
 }
 const previewCuts=[
   'grab cab radio door shadow strike grab parry key flare cab guard',
   'cab breach radio grab claw dive clash riposte shatter key radio cab',
   'door parry key radio shadow guard grab breach key door radio sun'
 ].map(s=>s.split(' '));
 const forkCuts=[
   'guard lunge grab riposte key door radio cab',
   'radio door grab strike claw shelter key cab',
   'breach strike grab cab key guard sun radio'
 ].map(s=>s.split(' '));
 // Each row follows one night's six exchanges, three cues per exchange.
 // A dash keeps the performer's full take and any registered accessories.
 const story=[
   'grab - radio radio - cab cab shelter shelter shelter strike grab key - flare - - radio',
   'radio breach parry door - - shadow - cab guard lunge claw strike shatter - - - cab',
   'door key - - key - flare - door door - - - grab - - guard cab',
   'cab breach guard shadow - - - - - grab - flare - - - - radio -'
 ].map(s=>s.split(' '));
 const extra=['parry','guard','strike','riposte','umbrella','clash'];
 const trailer=['umbrella','breach','parry','claw','dive','clash','riposte','grab','key','door','guard','strike','flare','sun'];
 function sequence(c,w,h,list,t,sound){
   const span=list.reduce((a,id)=>a+duration(id),0);
   let u=t%span;
   for(const id of list){
     if(u<duration(id)){
       strip(list[(list.indexOf(id)+1)%list.length]);
       return action(c,w,h,id,u,sound)
     }
     u-=duration(id)
   }
   return false
 }
 function direct(c,w,h,q){
   const {caseIndex:i=0,part=0,turn=0,hold:lead=0,impact}=q;
   const u=Math.max(0,q.age||0),t=Math.max(0,q.t||0);
   if(q.all){
     // Keep the six real takes for the opening roll call. A long
     // background download should turn into a trailer, not six loops.
     if((available()||pack)&&u%14.35<2.35)return false;
     return sequence(c,w,h,trailer,pack?u-2.35:u,impact)
   }
   if(q.choice)return false;
   // In free rotation the chapter counter need not advance. Use the
   // running cinema clock, stopped by pause, to cycle the entire team.
   if(q.ordinary&&!q.hot&&!q.result){
     const lap=Math.floor(t/2),id=team[lap%6],age=t%2;
     if(lap%12<6&&leadShot(c,w,h,id,age,impact))return true;
     if(perform(c,w,h,id,age,impact))return true
   }
   const take=stunt(q);
   if(take){
     const id=q.actor,span=Math.max(2,q.length||2);
     // Pace every frame through the line, ending before the reach.
     // Do not flash a second angle for the last few milliseconds.
     const age=q.preview?u:u*2/span;
     if(age<2){
       if(take!==id&&leadShot(c,w,h,id,age,impact))return true;
       if(perform(c,w,h,id,age,impact))return true
     }
     if(q.preview&&u>=2&&u<2.65&&!q.hot&&pack){
       if(cut(c,w,h,id+'2',(u-2)*.8)){scene=id;return true}
     }
   }
   pause(crew);
   if(!q.preview&&q.result&&pack)return false;
   const hint=extra[(i*3+turn+part)%extra.length];
   strip(hint);
   if(q.hot&&(!q.preview||u>=2.5)){
     const id=hint;
     return lead<1.7?action(c,w,h,id,Math.max(0,lead)+duration(id)/2-.58,impact)
       :sequence(c,w,h,trailer,lead-1.7,impact)
   }
   if(q.solo){
     if(u<2){
       if(!turn&&leadShot(c,w,h,q.actor,u,impact))return true;
       if(turn&&perform(c,w,h,q.actor,u,impact))return true
     }
     if(pack&&u<2)return false;
     const ix=Math.max(0,'dskajp'.indexOf(q.actor));
     const list=turn?[extra[ix],fight[ix%5],'grab','guard']:['radio','shadow',extra[ix],'breach'];
     return sequence(c,w,h,list,pack?u-2:u,impact)
   }
   if(q.preview){
     if(q.ordinary)return sequence(c,w,h,trailer,t,impact);
     const j=(q.chapter??(i*12+part*6+turn))%12;
     const row=q.route===1&&j>=4?forkCuts[i]:previewCuts[i];
     const offset=row===forkCuts[i]?4:0;
     const id=row?.[j-offset];
     if(!id)return false;
     const span=duration(id);
     strip(row[j-offset+1]||previewCuts[(i+1)%3][0]);
     if(j===3)strip(forkCuts[i][0]);
     const follow=extra[(j+2*i)%extra.length];
     strip(follow);
     // Most lines last 2.56 seconds. Hold the reply on the actor
     // only where we have the authenticated take.
     if(pack&&u<.62&&span===2){strip(id);return false}
     const rate=!pack&&span===2 ? .76:1;
     const age=(u-(pack&&span===2 ? .62:0))*rate;
     if(age<span)return action(c,w,h,id,age,impact,rate);
     if(pack&&age<span+1.6)return false;
     return sequence(c,w,h,[follow,'radio','umbrella','guard'],u-span/rate,impact)
   }
   const idx=turn*3+part;
   const next=story[i]?.[idx+1];
   if(next&&next!=='-')strip(next);
   let id=story[i]?.[idx];
   if(i===0&&turn===2&&part===2&&q.route===1)id='cab';
   if(i===1&&turn===2&&part===1&&q.route===1)id='radio';
   if(i===2&&turn===2&&part===1&&q.route===1)id='flare';
   if(i===3&&turn===2&&part===1&&q.route===1)id='radio';
   if(!id||id==='-'){
     if(pack)return false;
     id=['radio','shelter','shadow','key','cab','double'][(idx+i)%6]
   }
   const start=pack ? .64:0;
   if(u<start){
     strip(id);
     // Cue the upcoming angle under the speaker's reaction.
     const name=duration(id)===3?'bridge':'encounter';
     if(!media[name]&&buffers[name])media[name]=make(name==='bridge'?bridgePicture():buffers[name]);
     const v=media[name]?.v;
     const at=duration(id)*(name==='bridge'?fight:scenes).indexOf(id);
     if(v&&v.readyState>=1&&v.paused&&!v.seeking&&Math.abs(v.currentTime-at)>.06){
       try{v.currentTime=at}catch{}
     }
     return false
   }
   if(u-start<duration(id))return action(c,w,h,id,u-start,impact);
   if(pack)return false;
   return sequence(c,w,h,trailer,u-start-duration(id),impact)
 }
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
   prime();
   if(!actors&&pack)actors=make(pack.clip);
   if(pack&&!road&&performance.now()-asked>30000){
     asked=performance.now();
     if(requestRoad)requestRoad();else supply('film/nightshift66.mp4')
   }
   if(!choice){
     clearTimeout(hold);hold=setTimeout(stop,380)
   }
   if(all&&u%14.35<2.35&&group(c,w,h,u)){
     scene='cast';pause(actors);pause(road);stopAction();return true
   }
   if(direct(c,w,h,q)){
     if(!choice&&!q.preview&&actor&&!all&&!q.result&&scene!==actor&&scene!=='perform-'+actor&&scene!=='lead-'+actor)radio(c,w,h,actor,u);
     return true
   }
   // An unavailable decoder must not take over the whole show. The
   // host's local sequence runs while the signed media are coming in.
   scene='';
   if(!pack){
     if(choice)return channel(c,actor,w,h,u);
     return false
   }
   stopAction();
   if(!choice)scene=all?'cast':actor;
   if(all&&group(c,w,h,u)){pause(actors);pause(road);return true}
   if(choice)return channel(c,actor,w,h,u);
   const drive=i===0?0:i===1?[1,2,3,4,5,6][turn%6]:i===2?1:turn<3?6:7;
   let key=actor||'red',at=u%2,driving=false;
   const pace=Math.min(1.22,Math.max(.84,(q.length||2)/2));
   const tick=Math.min(1.99,u/pace);
   if(q.preview&&!all&&!hot&&!solo&&u>=2.62){
     return cut(c,w,h,actor,(u-2.62)%2)
   }
   if(hot||all||(!solo&&u>=(q.length||2.67))){
     const passed=hot?q.hold||0:all?u:u-(q.length||2.67);
     // The payoff stays with the speaker, even when the last stop lasts longer.
     if(!q.result&&!hot&&!all&&passed>.45){
       driving=true;if(travel(c,w,h,drive,passed))return true
     }
     key=actor+'2';at=passed%1
   }else if(solo||q.preview){
     const radio=solo?!turn:(turn+part)%2===0;
     if(radio&&actor&&at<1)key=actor+'2';
     else if(radio&&actor)at-=1;
     if(u>=2&&!solo){key=actor;at=u%2}
   }else{
     key=actor;at=tick;
     if((turn+part+i)%3===0&&tick<1){
       key=actor+'2';at=actor==='p'?.57*tick:tick
     }
   }
   if(!driving)pause(road);
   if(cut(c,w,h,key,at))return true;
   if(cut(c,w,h,actor+'2',u%1,true))return true;
   return travel(c,w,h,drive,u)
 }
 let ready=null;
 attach(source);
 return {get art(){return !!pack||available()||firstUnit()},available,firstUnit,badge,
   get castEdition(){return firstUnit()?(pack?'private':'public'):pack?'stored':''},
   reviewLead(c,w,h,id,u){
     // No game sounds, reel clock, or live scene changes in the gallery.
     const prior=scene,ok=leadShot(c,w,h,id,u,()=>{});
     scene=prior;return ok
   },radio,onReady(fn){ready=fn},get scene(){return scene},get bridge(){return buffers.bridge},get crew69(){return buffers.crew69},
   span(i,turn,part){
     const id=story[i]?.[turn*3+part];
     return beats[i]?.[turn*3+part]&&beats[i][turn*3+part]!=='-'?2:id&&id!=='-'?duration(id)+.64:0
   },
   play,battle,duel,supply,receive,attach,stop,destroy,patch,title,group}
};
