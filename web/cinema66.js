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
 let waiting=false,edition=0,opening=false;
 // Once a motion archive arrives, never silently downgrade to a different
 // cast. The deadline only changes the message shown to the viewer.
 let linkedMotion=false,brokenMotion=false,deadline=performance.now()+12000;
 let road=null,actors=null,pack=null,alive=true,asked=-Infinity,hold=0,retries=0,roadRetries=0;
 // Keep old save keys, file names, recorded cue IDs and the fixed manifest.
 function title(raw,name){
   if(name==='game.html')raw=raw.replace(/<title>[^<]*<\/title>/i,'<title>TA卍I NOTE</title>');
   if(name==='brand36.js')return `((root)=>{
     // Saved editions retain the API, but no visible slot logo.
     root.Brand36={mark:''};
     for(const key of ['title36','logo36']){
       const el=document.getElementById(key);if(el){el.innerHTML='';el.hidden=true}
     }
   })(window);`;
   if(name==='prologue32.js')raw=raw.replace(/const lines=\[.*?\];/,
     "const lines=['―うんちしか食べられない種族、腐種（ブール）。','―今夜も六人で地下の兄弟に夜食を届ける。','―いつもの合図に、今夜は返事がない。'];");
   if(name==='game.js')raw=raw.replace(/function book25\(\)\{[\s\S]*?\n\}(?=\n\$\('book25'\))/,
     `function book25(){
       dialog('全員モードのあらすじ','<h3>夜明けの晩餐</h3><p>人のふりをして大阪の夜を走る六人。正体は、うんちを食べなければ生きていけない腐種（ブール）だ。</p><p>毎晩、地下の兄弟に夜食を届ける。お椀を二度たたくと同じ音が返ってくるはずが、今夜は静まり返っていた。回収局の車が持ち去ったのは何だったのか。焼却まで、あと一晩。</p><p>全四幕。各幕で一度、二つの行動から選べます。選択で仲間の返事や結末が変わります。</p>')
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
   for(const timer of retrySheets.values())clearTimeout(timer);
   retrySheets.clear();attempts.clear();
   for(const im of images.values())if(im.src)URL.revokeObjectURL(im.src);
   images.clear();release(actors);actors=pack=null
 }
 function destroy(){alive=false;clearTimeout(hold);clear();clearAction();release(road);road=null}
 const pendingPixels=new WeakSet(),retrySheets=new Map(),attempts=new Map();
 function sheetSize(key){
   if(key==='rescue75')return [3344,1882];
   if(key.startsWith('identity72-'))return [1280,360];
   if(key.startsWith('attack72-'))return [1600,450];
   if(key.startsWith('stride-')||key==='counter-a')return [1600,900];
   return null
 }
 function loaded(key,im){
   const [width,height]=sheetSize(key);
   return im?.naturalWidth===width&&im.naturalHeight===height&&im.complete!==false
 }
 function plate(key){
   if(!pack?.plates?.[key]||!root.Image)return null;
   if(!images.has(key)){
     const im=new root.Image();
     im.decoding='async';
     // Some decoders expose dimensions before pixels. Reading the first
     // crop at that point permanently caches a black garment for the pose.
     const motion=!!sheetSize(key),wait=motion&&typeof im.decode==='function';
     const failed=(permanent=false)=>{
       if(!alive||images.get(key)!==im||retrySheets.has(key))return;
       const attempt=attempts.get(key)||0;
       if(permanent||!pack.register72||attempt>=2){brokenMotion=true;return}
       pendingPixels.add(im);
       attempts.set(key,attempt+1);
       // A lost decoder during an iOS background transition is local to
       // the sheet. Keep its verified bytes, wardrobe and game clock.
       retrySheets.set(key,setTimeout(()=>{
         retrySheets.delete(key);
         if(!alive||images.get(key)!==im)return;
         im.onload=im.onerror=null;URL.revokeObjectURL(im.src);
         images.delete(key);plate(key)
       },attempt===0?220:900))
     };
     if(motion)im.onerror=()=>failed();
     if(wait)pendingPixels.add(im);
     if(key.startsWith('lead-')||motion||key==='counter-a')im.onload=async()=>{
       if(wait){
         try{await im.decode()}catch{if(motion)failed();return}
         pendingPixels.delete(im)
       }
       if(motion&&!loaded(key,im)){failed(true);return}
       if(alive&&images.get(key)===im&&(motion?fullMotion():firstUnit())){
         root.TNReels?.refresh?.();ready?.()
       }
     };
     images.set(key,im);im.src=URL.createObjectURL(pack.plates[key])
   }
   const im=images.get(key);
   return !pendingPixels.has(im)&&im.naturalWidth>0&&im.naturalHeight>0?im:null
 }
 function attach(media){
   if(!alive||!(media?.clip||media?.register72)||pack===media||(pack?.register72&&!media.register72))return;
   const motion=[...team].some(id=>media.plates?.['stride-'+id]);
   if(!motion&&(linkedMotion||expectLocal))return;
   if(motion){
     linkedMotion=true;
     brokenMotion=!root.Image||[...team].some(id=>!media.plates['stride-'+id]);
     if(media.register72)brokenMotion||=!media.plates['counter-a']||[...team].some(id=>
       !media.plates['identity72-'+id]||!media.plates['attack72-'+id]||
       media.register72[id]?.portrait?.length!==2||media.register72[id]?.action?.length!==8);
     deadline=performance.now()+12000
   }
   clear();pack=media;retries=0;edition++;
   // A cast change is atomic. Drop any temporary street doubles, including
   // ones that finished downloading while the user's own film was loading.
   for(const id of team){
     const key='lead-'+id;
     if(faces.has(id)){URL.revokeObjectURL(faces.get(id).src);faces.delete(id)}
     if(!motion&&pack.plates?.[key])plate(key);
     if(pack.register72){plate('identity72-'+id);plate('attack72-'+id)}
     plate('stride-'+id)
   }
   // Never mix an arriving local performance with an in-flight public
   // negative. Only the owner's verified archive contains these frames.
   if(motion&&pack.plates['counter-a'])plate('counter-a');
   if(pack.plates?.rescue75)plate('rescue75');
   if(pack.crew69){
     release(crew);crew=null;
     buffers.crew69=pack.crew69;
     for(const key of performances){
       const old=stills.get(key);
       if(old){URL.revokeObjectURL(old.src);stills.delete(key)}
       buffers[key]=pack.plates[key]
     }
   }
   // A complete current film never needs the earlier radio portraits.
   // Leave those large images undecoded on memory-constrained devices.
   if(!motion){
     for(const id of team)plate(id+'2');
     plate('red')
   }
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
 const isLead=id=>typeof id==='string'&&id.length===1&&team.includes(id);
 let dispatch=null,crew=null;
 function pendingMotion(){return !!(linkedMotion||expectLocal)&&!fullMotion()}
 function motionFailed(){return pendingMotion()&&(brokenMotion||performance.now()>=deadline)}
 function waitingForFaces(){return linkedMotion||expectLocal?pendingMotion():waiting}
 // Older cabinets can still send this command during pairing. It cannot
 // cancel the pending cast or release the previous reel faces.
 function allowPublic(){return false}
 function available(){return !linkedMotion&&!waitingForFaces()&&dispatch?.naturalWidth===768&&dispatch.naturalHeight===2304}
 function channel(c,id,w,h,t,badge=false){
   const ix=team.indexOf(id);
   if(ix<0||!id||waitingForFaces())return false;
   if(fullMotion())return closeup(c,id,w,h,badge?0:t);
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
   if(waitingForFaces()||(!fullMotion()&&!firstUnit()&&!available()))return false;
   c.save();const s=b*1.84;c.translate(x-s/2,y-s*.46);
   const shown=channel(c,id,s,s,0,true);c.restore();return shown
 }
 function radio(c,w,h,id,t,side='right',label=false){
   if(!id||!team.includes(id)||waitingForFaces()||(!fullMotion()&&!firstUnit()&&!available()&&!plate(id+'2')))return false;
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
   if(waitingForFaces()||(!fullMotion()&&!firstUnit()&&![...team].every(id=>plate(id+'2'))&&!available()))return false;
   c.save();c.fillStyle='#090711';c.fillRect(0,0,w,h);
   for(const [i,id] of [...'dskajp'].entries()){
     c.save();c.translate(i*w/6,h*(pack?.register72 ? .075 : .12));
     // The radio takes occupy the first second of each two-part clip.
     const height=h*(pack?.register72 ? .79 : .74);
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
 const faces=new Map();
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
   if((expectLocal||linkedMotion)&&(name.startsWith('lead-')||name==='dispatch'||
      name==='crew69'||name.startsWith('perform-')))return;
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
   if(!alive||pack?.register72||now<retryTime)return;
   retryTime=now+30000;
   if(!pack&&(expectLocal||waiting)){
     retryTime=now+300;
     for(const id of ['umbrella','cab','radio','encounter','bridge'])request(id);
     return
   }
   if(!pack){
     // The current opening has a neutral title while the six lead
     // sheets load. Do not insert the old radio faces before them.
     if(!opening)request('dispatch');
     for(const id of 'pkjasd')if(!faces.has(id))request('lead-'+id)
   }
   if(!linkedMotion){
     for(const id of 'pdkjsa')request('perform-'+id);
     request('crew69')
   }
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
   if(pendingMotion())return night(c,w,h,u);
   prime();clearTimeout(hold);hold=setTimeout(stop,380);
   // Keep the three-second introduction and six two-second replies on
   // the same clock. The old bridge movie contains its own performers.
   if(pack?.register72&&fullMotion()){
     if(u<3){
       scene='cast';stopAction();pause(actors);pause(road);
       (sound||root.TNImpact67)?.('claw',u);
       return group(c,w,h,u)
     }
     const age=u-3,id=team[Math.floor(age/2)];
     return stride(c,w,h,id,age%2,sound,false,true,true)
   }
   const index=Math.floor(u/3);
   if(index<4)strip(fight[index+1]);
   return action(c,w,h,fight[index],u%3,sound)
 }
 // Individual exhibitions and glass confrontations use the same
 // camera negatives. Keep the old voices, payoff, impact and stop HUD.
 function duel(c,w,h,b,contact){
   if(!alive||!b)return false;
   const hero=isLead(b.id)?b.id:b.opponent;
   const registered=pack?.register72&&isLead(hero);
   if(b.key24&&!registered)return false;
   if(waitingForFaces())return night(c,w,h,b.t||0);
   prime();clearTimeout(hold);hold=setTimeout(stop,380);
   const age=Math.max(0,b.t||0);
   if(registered){
     const u=Math.min(1.999,age*2/Math.max(.25,b.duration||2));
     return stride(c,w,h,hero,u,null,contact,!b.intro)
   }
   const reply=({d:'parry',s:'umbrella',k:'strike',a:'guard',j:'dive',p:'grab'})[hero];
   const attack=({f:'lunge',w:'claw',i:'breach'})[b.id]||reply||'parry';
   const finish=({d:'clash',s:'strike',k:'riposte',a:'parry',j:'guard',p:'grab'})[hero]||'clash';
   if(b.intro){
     strip(attack);strip(finish);
     return action(c,w,h,'claw',.49+age)
   }
   let id=contact?finish:attack;
   strip(finish);
   if(reply&&fullMotion()&&(contact||hero===b.id)){
     const u=Math.min(1.999,age*2/Math.max(.25,b.duration||2));
     return stride(c,w,h,hero,u,null,contact,true)
   }
   if(!pack&&reply&&firstUnit()&&(contact||hero===b.id)){
     return leadShot(c,w,h,hero,Math.min(1.999,age*2/Math.max(.25,b.duration||2)))
   }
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
   return !linkedMotion&&!expectLocal&&[...team].every(id=>{const im=bank(id);return im?.naturalWidth===1600&&im.naturalHeight===880&&im.complete!==false})
 }
 // Eye registration on the 400 x 220 animation negative, per exposure.
 const leadEyes={"d":[[195,80,108,-0.14],[195,80,108,-0.1],[198,82,108,-0.12],[193,78,108,-0.13],[191,79,108,-0.13],[193,79,106,-0.1],[191,74,104,-0.12],[191,76,106,-0.13],[195,80,106,-0.1],[191,75,104,-0.08],[191,73,104,-0.06],[193,78,104,-0.07],[188,74,104,-0.08],[191,74,104,-0.1],[188,74,104,-0.1],[193,76,104,-0.08]],"s":[[224,89,101,0.26],[224,89,101,0.23],[224,89,101,0.23],[224,89,101,0.23],[224,91,104,0.22],[221,91,104,0.22],[221,93,104,0.22],[221,98,104,0.22],[219,101,104,0.22],[219,96,104,0.21],[221,85,104,0.22],[224,80,106,0.22],[224,79,101,0.22],[226,79,101,0.17],[233,74,101,0.06],[238,67,101,0.1]],"k":[[224,99,99,0.46],[221,104,99,0.46],[221,99,99,0.46],[221,101,99,0.45],[219,98,94,0.42],[216,81,94,0.44],[209,88,92,0.39],[191,76,92,0.42],[188,82,96,0.4],[179,73,92,0.44],[167,78,94,0.44],[169,82,94,0.45],[167,84,94,0.44],[172,88,94,0.42],[179,86,94,0.44],[174,88,94,0.43]],"a":[[162,80,104,-0.3],[193,75,108,-0.27],[205,71,108,-0.3],[198,82,115,-0.19],[195,79,106,-0.11],[193,81,106,-0.06],[195,86,106,0],[179,91,104,0.05],[176,85,106,0.12],[158,101,104,-0.19],[153,108,106,-0.26],[151,101,108,-0.3],[162,98,104,-0.18],[179,81,106,-0.11],[160,74,106,-0.18],[148,74,108,-0.2]],"j":[[195,78,111,0.15],[195,85,108,0.12],[184,80,108,0.09],[188,82,106,0.04],[181,81,101,0.07],[172,65,101,0.02],[167,58,101,0.05],[162,58,101,0.02],[139,64,104,0.04],[127,61,101,0.01],[167,104,101,-0.03],[238,118,101,0.12],[275,91,106,0.2],[261,72,106,0.1],[266,84,106,0.17],[249,91,108,0.15]],"p":[[214,73,104,-0.12],[200,82,106,-0.16],[198,80,104,-0.2],[181,73,104,-0.25],[158,58,106,-0.4],[165,58,104,-0.4],[169,98,104,-0.51],[146,74,104,-0.43],[169,75,104,-0.44],[167,89,104,-0.54],[169,85,101,-0.4],[151,61,101,-0.36],[162,67,106,-0.4],[158,58,108,-0.39],[160,60,111,-0.29],[162,62,108,-0.3]]};
 // Exposure marks for the two public 400 × 220 negatives, expressed in
 // half-resolution units. The public and private performances differ:
 // eye centre, face width/roll, yaw, collar centre, shoulder span/roll,
 // and cloth depth down to the nearest foreground prop or hand.
 const streetLead={
   d:[
    [103,23,32,0,0,103,46,92,0,54],[103,32,31,0,0,103,50,92,0,50],
    [102,46,30,0,0,102,60,90,0,40],[102,56,30,0,0,102,68,74,0,32],
    [103,43,30,0,0,103,61,82,0,42],[104,30,31,0,0,104,52,88,0,36],
    [104,25,32,0,0,104,48,89,0,34],[104,16,32,0,0,104,47,90,0,35],
    [105,16,32,0,0,105,46,92,0,39],[105,15,32,0,0,105,45,90,0,48],
    [105,12,32,0,0,105,44,90,0,66],[105,11,32,0,0,105,44,90,0,66],
    [104,10,32,0,0,104,44,91,0,66],[104,16,32,0,0,104,46,91,0,64],
    [104,24,32,0,0,104,52,90,0,58],[104,24,32,0,0,104,52,90,0,58]
   ],
   s:[
    [88,23,39,-.08,.27,89,58,107,-.09,52],[88,38,38,.06,.29,87,60,90,.14,50],
    [89,42,37,-.16,.55,89,61,86,-.23,44],[85,33,38,.06,.42,86,58,89,-.10,27],
    [87,31,38,-.13,.38,85,57,89,-.06,18],[88,29,38,0,.33,86,60,88,0,15],
    [89,26,38,0,.33,86,57,89,.08,19],[90,21,38,0,.31,88,54,88,.08,20],
    [93,22,38,0,.35,88,52,87,.06,23],[96,13,38,-.1,.43,93,48,86,.15,23],
    [93,15,38,-.06,.44,88,49,89,.09,23],[91,18,38,-.04,.42,86,51,92,.08,22],
    [97,26,42,-.03,.38,90,60,72,-.08,50],[98,37,43,-.19,.36,91,70,70,-.08,40],
    [95,24,43,-.06,.34,88,60,70,-.09,50],[96,18,44,-.03,.31,91,56,72,-.06,54]
   ],
   k:[
    [127,24,37,.02,.26,125,56,99,0,54],[131,26,37,-.05,.43,128,57,93,.07,53],
    [118,34,36,-.09,.43,112,61,88,0,49],[136,39,36,.25,-.91,161,63,80,-.19,47],
    [132,35,37,.24,-.89,159,57,80,-.1,51],[137,25,39,-.09,.29,137,58,82,.04,52],
    [144,26,38,.02,.32,148,58,69,.13,33],[146,34,39,.01,.29,147,64,59,-.1,29],
    [141,40,39,.03,.26,147,71,55,-.06,21],[140,59,37,-.06,.21,150,82,51,.02,25],
    [143,76,36,-.07,.22,151,93,45,.1,16],[137,36,39,0,.27,137,67,61,0,43],
    [132,37,38,-.07,.26,139,68,64,.06,22],[125,36,38,-.18,.18,131,65,58,.1,21],
    [117,36,39,-.16,.14,125,63,55,.12,20],[119,35,39,-.16,.17,128,63,58,0,25]
   ],
   a:[
    [84,65,40,-.08,.41,83,97,103,-.03,13],[81,43,40,-.08,.41,81,77,112,.02,33],
    [84,27,42,-.09,.45,81,62,112,.07,48],[83,23,42,-.16,.52,79,59,113,.12,51],
    [83,20,41,-.14,.55,78,56,114,.14,54],[89,22,42,-.08,.42,84,57,107,.09,53],
    [87,22,43,-.11,.33,83,55,99,.13,55],[96,26,38,.15,.52,83,48,75,-.2,60],
    [104,28,32,.17,.76,83,42,62,-.18,62],[103,30,32,.16,.79,82,44,62,-.17,63],
    [97,32,32,.21,.71,78,45,64,.01,64],[89,33,34,.24,.69,72,46,63,.04,63],
    [85,32,36,-.04,.41,72,53,68,-.1,53],[91,29,37,.11,.53,81,50,68,.05,55],
    [77,20,39,-.04,.36,74,53,79,.09,57],[67,16,40,-.09,.4,68,53,93,.08,57]
   ],
   j:[
    [101,26,43,-.05,.35,97,70,120,0,40],[97,19,44,-.09,.35,94,65,117,.03,45],
    [96,14,44,-.11,.36,91,59,116,0,51],[92,15,44,-.12,.38,92,62,112,-.02,19],
    [92,22,43,-.13,.4,91,63,109,-.05,14],[90,20,44,-.11,.35,86,63,99,-.08,13],
    [87,21,44,-.08,.32,84,61,99,-.07,12],[78,23,44,-.1,.3,76,63,97,-.07,12],
    [73,28,42,-.25,.43,69,66,94,-.12,11],[66,27,43,-.26,.42,63,67,92,-.12,11],
    [63,30,43,-.23,.42,61,67,91,-.1,12],[59,29,43,-.21,.41,61,67,88,-.11,13],
    [59,32,43,-.24,.36,65,73,90,-.17,37],[65,34,44,-.27,.3,78,75,110,-.18,35],
    [70,35,47,-.29,.25,81,77,113,-.15,33],[76,35,49,-.32,.24,88,78,112,-.15,32]
   ],
   p:[
    [105,38,39,-.14,.2,101,66,105,-.07,44],[108,27,39,-.08,.12,103,57,103,.01,34],
    [109,22,39,-.1,.08,104,53,104,.04,17],[110,18,39,-.1,.06,105,51,105,.03,18],
    [108,21,38,-.13,.1,103,53,103,-.02,18],[105,25,38,-.2,.1,104,54,102,-.02,14],
    [106,31,38,-.22,.1,104,56,99,-.05,14],[106,31,38,-.23,.11,104,57,97,-.04,15],
    [109,24,38,-.23,.15,108,51,99,-.06,22],[113,23,38,-.3,.13,113,51,92,-.05,24],
    [115,23,38,-.37,.1,119,52,79,-.15,58],[118,23,38,-.36,.12,128,55,70,-.2,55],
    [119,25,38,-.34,.11,131,59,70,-.22,51],[118,23,38,-.3,.1,130,57,70,-.2,53],
    [118,24,38,-.32,.1,130,58,65,-.17,14],[118,22,38,-.28,.1,132,57,66,-.18,14]
   ]
 };
 const streetAction={
   d:[
    [97,41,45,0,.02,96,79,114,0,31],[95,40,45,-.09,.15,92,79,114,.01,31],
    [84,43,43,-.23,.37,93,73,90,-.18,37],[70,54,44,-.28,.34,84,82,82,-.31,28],
    [67,57,41,-.34,.45,78,86,82,-.39,24],[47,53,40,-.33,.47,64,81,75,-.37,13],
    [43,42,39,-.3,.46,55,70,72,-.33,40],[47,39,39,-.3,.48,56,68,69,-.38,42],
    [50,39,39,-.29,.47,55,68,70,-.4,42],[51,40,39,-.28,.47,55,68,73,-.37,42],
    [55,39,40,-.26,.45,56,68,73,-.34,42],[53,39,40,-.23,.44,53,67,75,-.29,43],
    [53,38,41,-.22,.41,54,67,75,-.26,43],[60,34,41,-.17,.37,63,66,88,-.16,44],
    [70,29,43,-.1,.24,70,67,107,-.03,43],[78,29,44,0,.09,79,67,119,.02,43]
   ],
   s:[
    [102,21,34,.03,.11,100,58,101,.06,52],[104,28,35,.04,.2,102,60,98,.02,50],
    [109,34,36,.12,.41,100,60,90,-.08,50],[108,34,36,.14,.42,94,56,79,.26,54],
    [104,27,35,.2,.45,89,48,76,.25,48],[102,23,34,.16,.47,91,46,72,.29,39],
    [102,25,32,.26,.46,91,44,78,.2,28],[98,28,34,.22,.52,79,49,76,.21,14],
    [99,29,38,.2,.51,75,55,72,.15,15],[101,29,38,.2,.51,75,55,72,.15,15],
    [101,29,38,.2,.51,75,55,72,.15,15],[101,31,38,.24,.5,74,57,74,.15,13],
    [101,33,39,.24,.49,74,59,74,.14,12],[97,28,43,.1,.52,73,62,76,.13,12],
    [96,23,45,-.04,.51,72,70,80,.08,40],[94,21,45,-.1,.44,72,71,80,.11,39]
   ],
   k:[
    [113,26,33,-.12,.3,109,58,89,-.12,52],[116,27,34,-.1,.33,112,58,87,-.1,52],
    [116,33,33,-.15,.44,112,61,76,-.09,49],[112,42,32,-.28,.54,112,70,75,-.27,40],
    [102,42,30,-.4,.61,112,66,72,-.37,42],[72,48,28,-.55,.72,93,69,65,-.66,39],
    [65,57,26,-.68,.87,90,76,58,-.99,43],[62,59,25,-.76,.88,83,73,55,-1,43],
    [66,51,25,-.71,.87,89,66,56,-1,47],[111,31,24,-.1,-.65,113,49,66,-.24,29],
    [132,21,24,.04,-.73,141,41,59,-.02,38],[137,14,25,.05,-.76,149,37,61,.05,39],
    [142,17,25,.12,-.63,153,34,63,.19,39],[145,18,26,.05,-.46,151,38,69,.09,38],
    [137,18,28,.02,-.36,141,40,71,.09,37],[104,16,30,.01,.08,105,43,76,.06,67]
   ],
   a:[
    [95,23,53,-.08,.22,93,75,131,.01,35],[95,23,53,-.08,.22,93,75,127,.02,35],
    [99,35,51,-.12,.3,93,77,119,.11,33],[107,40,47,-.09,.22,99,70,101,.07,40],
    [111,40,46,-.09,.24,99,68,101,.08,40],[106,30,42,-.06,.26,103,68,96,-.01,42],
    [105,29,42,-.07,.23,104,66,95,0,44],[104,34,42,-.06,.23,103,68,93,0,42],
    [103,45,42,-.04,.2,104,81,98,-.01,29],[100,63,41,.04,.14,101,91,92,.03,19],
    [99,53,30,.05,.1,99,77,67,0,24],[100,46,30,.05,.1,100,71,67,0,27],
    [100,36,30,.03,.07,100,63,72,0,31],[101,29,30,.03,.16,101,60,77,0,43],
    [102,33,30,.04,.17,102,61,76,0,49],[100,39,32,0,.05,101,68,76,0,42]
   ],
   j:[
    [108,33,49,-.04,.18,100,82,129,-.07,28],[112,28,47,-.15,.32,107,74,127,-.09,36],
    [115,30,45,-.14,.35,109,69,123,-.11,21],[117,22,44,-.15,.39,110,61,119,-.12,22],
    [120,21,44,-.16,.43,116,58,112,-.15,11],[124,20,43,-.17,.46,119,58,112,-.16,11],
    [125,19,42,-.17,.41,116,57,103,-.12,14],[121,27,45,.17,.29,115,60,99,.07,50],
    [109,28,40,.14,.17,103,59,96,.01,21],[122,21,25,-.16,.26,110,38,62,-.07,20],
    [122,10,15,0,.22,106,20,41,.14,17],[193,12,14,.41,.52,163,17,38,.47,18],
    [149,23,21,.28,.44,134,37,47,.41,21],[156,21,22,.3,.67,126,38,50,.41,29],
    [146,21,34,.29,.78,118,47,60,.58,44],[163,25,43,.3,.56,124,64,85,.52,46]
   ],
   p:[
    [94,22,42,-.12,.14,91,69,113,-.03,41],[91,23,41,-.18,.33,89,68,111,-.06,42],
    [87,31,41,-.25,.41,81,74,108,-.07,36],[82,38,39,-.31,.47,72,76,102,-.02,34],
    [86,36,38,-.29,.54,71,66,91,-.05,19],[99,33,36,-.25,.31,95,62,79,.01,18],
    [100,27,35,-.13,.2,93,55,72,.06,16],[112,32,34,-.12,.15,103,58,70,.08,14],
    [116,31,34,-.16,.11,110,58,73,.11,15],[109,36,35,-.24,.17,102,61,75,.15,9],
    [130,44,36,.5,-.37,111,73,75,.44,28],[144,25,35,.54,-.45,131,52,76,.41,36],
    [144,27,36,.49,-.41,132,60,78,.34,32],[144,25,40,.31,-.37,140,69,79,.13,41],
    [144,25,41,.28,-.36,141,69,77,.11,41],[144,24,41,.29,-.34,142,69,77,.12,41]
   ]
 };
 // Reuse the face and shoulder registration through the whole projector
 // chain, including the fitted strip, the six-person opening and each badge.
 function anchor(id,n){
   if(pack)return leadEyes[id]?.[n]||[200,84,96];
   const [x,y,b,angle]=streetLead[id][n];
   return [x*2,y*2,b*2,angle]
 }
 function costumed(c,id,w,h,t,n,left,top,z,take,small=false,previewLook){
   if(!wear?.tracked)return;
   const local=take==='lead'?!!pack:!!pack?.crew69;
   const detail=local?null:(take==='lead'?streetLead:streetAction)[id][n];
   const point=local?(take==='lead'?leadEyes:closeups)[id][n]:null;
   // In the mask trick the actor's eyes are occluded. Keep the coat and
   // power registered behind his own mask rather than undressing him.
   if(!point&&!detail&&id!=='j')return;
   const [x,y,b,angle=0,facing=0,sx,sy,span,roll,depth]=detail||point||[229,74,83,0,.5];
   const k=detail?2:1;
   const px=v=>(v*k-left)*z,py=v=>(v*k-top)*z;
   const bodyOnly=!detail&&!point||detail&&(take==='action'?id==='j'&&n>=7:id==='a'&&n===12);
   const bodyWidth=span||b*(take==='action'?1.71:1.94);
   const collar=sy??(y+.79*b);
   const opt={
     angle,facing,bodyOnly:!!bodyOnly,film:true,frame:n,
     shoulderX:px(sx??(x-.18*b*facing)),shoulderY:py(collar),
     shoulderWidth:bodyWidth*k*z,shoulderAngle:roll??angle*.48,
     clothDepth:(depth??(b*(n>1&&n<14?.49:1.15)))*k*z,
     // All layers stay within their own panel, including a large cap
     // on a character at the edge of a strip or a split-screen choice.
     clip:g=>{g.beginPath();g.rect(0,0,w,h);g.clip()},
     previewLook,power:small?.38:.58
   };
   // In the public action take these props cross above the collar.
   // Leave the actor's own hand, fork and fox mask in front of the coat.
   if(detail&&take==='action'){
     let front;
     if(id==='j'&&n===6)front=[104,26,130,36,162,25,161,61,125,97,101,90];
     if(id==='s'&&n>=8&&n<=12){
       const wrist=[91,92,97,101,101][n-8],elbow=[78,77,70,63,55][n-8];
       front=[28,elbow,60,elbow-1,wrist,elbow+5,127,elbow-7,169,elbow+2,169,110,32,110]
     }
     if(front)opt.torsoClip=g=>{
       g.beginPath();g.rect(0,0,w,h);g.moveTo(px(front[0]),py(front[1]));
       for(let i=2;i<front.length;i+=2)g.lineTo(px(front[i]),py(front[i+1]));
       g.closePath();g.clip('evenodd')
     }
   }
   wear.tracked(c,id,px(x),py(y),b*k*z,t,opt)
 }
 function portrait(c,id,w,h,t,badge,previewLook){
   const im=bank(id);
   if(!im?.naturalWidth)return false;
   const step=Math.floor(Math.max(t,0)*8)%16;
   const n=badge?0:step,[x,y,b]=anchor(id,n);
   const ratio=w/h;
   const sh=Math.min(220,400/ratio,b*(badge?(wear?.look?.(id)?.hat?2.07:1.72):2.35)),sw=sh*ratio;
   const left=Math.max(0,Math.min(400-sw,x-sw*.5));
   const top=Math.max(0,Math.min(220-sh,y-sh*(badge?.46:.4)));
   const z=w/sw;
   c.drawImage(im,n%4*400+left,(n>>2)*220+top,sw,sh,0,0,w,h);
   costumed(c,id,w,h,t,n,left,top,z,'lead',true,previewLook);
   return true
 }
 function leadShot(c,w,h,id,u,impact){
   const im=bank(id);
   if(!im?.naturalWidth||u<0||u>=2)return false;
   const n=Math.floor(u*8);
   const zoom=Math.max(w/400,h/220),cw=w/zoom,ch=h/zoom;
   // At the impact favour the prop as well as the eyes. Keep one
   // smooth camera move, independent of the blink/registration track.
   const left=Math.max(0,(400-cw)*.5);
   const hand=Math.min(1,u*2.8,Math.max(0,(2-u)*2.8));
   const top=Math.max(0,(220-ch)*(pack?.35+hand*({d:.41,s:.28,k:.08,a:.11,j:.09,p:.12}[id]||0):.08+hand*.06));
   try{c.drawImage(im,n%4*400+left,(n>>2)*220+top,cw,ch,0,0,w,h)}catch{return false}
   costumed(c,id,w,h,u,n,left,top,zoom,'lead');
   scene='lead-'+id;stopAction();pause(actors);pause(road);
   (impact||root.TNImpact67)?.(scene,u);
   return true
 }
 function perform(c,w,h,id,u,impact,review=false){
   const index=team.indexOf(id),key='perform-'+id;
   if(index<0||u>=2||u<0)return false;
   const sheet=strip(key);
   if(!review&&!crew&&buffers.crew69)crew=make(buffers.crew69);
   const base=2*index,frame=review?null:read(crew,base+u,base,base+2);
   if(!frame&&!sheet)return false;
   const source=frame?.v||sheet,sw=frame?source.videoWidth:source.naturalWidth/4;
   const sh=frame?source.videoHeight:source.naturalHeight/4;
   const n=frame?0:Math.min(15,Math.floor(u*8));
   const zoom=Math.max(w/sw,h/sh),cw=w/zoom,ch=h/zoom;
   // Protect the top of the face in the wide display. Captions own
   // the bottom fifth, including during a reach.
   const top=(sh-ch)*.2;
   try{c.drawImage(source,n%4*sw+(sw-cw)/2,(n>>2)*sh+top,cw,ch,0,0,w,h)}catch{return false}
   const f=frame?Math.max(0,Math.min(15,Math.floor((frame.tick-base+.001)*8))):n;
   costumed(c,id,w,h,u,f,(sw-cw)/2,top,zoom,'action');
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
 // Camera coordinates in the 400 × 225 action cels. As well as the
 // eye line we register both shoulders, so a dive does not leave an
 // upright jacket behind. Each shot has its own prop clearances.
 const marks71={
   d:[
    [197,87,91,-0.1,-0.18,215,157,254,-0.09,85],
    [213,84,85,-0.2,0.21,227,144,196,-0.28,95],
    [202,96,82,-0.15,0.08,235,141,188,-0.32,91],
    [224,115,79,0.08,-0.12,221,151,194,0.17,91],
    [220,44,30,0.05,-0.02,221,62,85,0.18,54],
    [220,40,32,0.04,0.05,223,61,97,0.04,53],
    [221,45,34,0.07,0.08,221,69,110,0.04,59],
    [214,58,37,-0.1,-0.05,216,80,112,0.04,53],
    [213,61,37,-0.16,0.04,218,85,114,0.03,54],
    [200,49,40,-0.24,0.08,217,70,77,-0.17,59],
    [205,43,39,-0.52,0.11,210,62,78,-0.31,63],
    [204,28,40,-0.21,0.45,219,60,122,-0.09,73],
    [206,25,40,-0.31,0.61,213,66,137,-0.07,80],
    [204,36,46,-0.33,0.31,216,68,152,-0.09,97],
    [194,47,62,-0.24,-0.14,222,94,180,-0.12,126],
    [195,70,91,-0.26,-0.11,227,147,216,-0.2,108]
   ],
   s:[
    [237.7,86.7,103.4,0.24,0.17,218.4,164.6,277.3,0.15,60.4],
    [236.7,97.4,96.6,0.25,-0.24,219.3,157.8,236.7,0.02,67.2],
    [275.4,101.3,85,0.24,0.47,228,140.3,204.8,0.37,84.7],
    [291.8,95.5,77.3,0.26,0.49,236.7,122.7,190.3,0.43,75],
    [255.1,32,30.9,0.2,0.57,232.9,51.4,74.4,0.23,55.3],
    [234.8,34.9,29,0.18,0.56,211.6,54.3,70.5,0.2,43.6],
    [198.1,39.8,29,0.21,0.54,172,56.3,79.2,0.19,52.4],
    [187.4,58.2,32.9,0.3,0.56,162.3,76.6,83.1,0.31,60.1],
    [171,52.6,37.7,0.26,0.59,143,74,82.1,0.32,55.5],
    [117.9,52.6,42.5,0.23,0.57,87,70.1,74.4,0.17,32.1],
    [135.3,52.6,50.2,0.01,0.28,96.6,76,110.1,0.15,41.9],
    [168.1,66.2,74.4,0.03,0.2,126.6,84.7,124.6,0.14,41.9],
    [196.1,48.7,50.2,0.03,0.27,166.2,71.1,131.4,0.17,42.9],
    [200,48.7,49.3,0.27,-0.23,197.1,80.8,114,0.08,63.3],
    [186.5,63.3,62.8,0.25,0.08,175.8,120.8,154.6,0.22,99.4],
    [222.2,80.8,112.1,0.33,0.26,166.2,157.8,200,0.36,67.2]
   ],
   k:[
    [248,103,105,0.5,0.42,170,168,235,0.38,101],
    [280,99,91,0.4,0.61,207,145,190,0.39,92],
    [297,105,87,0.39,0.63,210,132,179,0.55,99],
    [318,87,76,0.28,0.7,245,105,173,0.74,43],
    [223,39,36,0.38,0.68,191,60,82,0.49,48],
    [236,37,34,0.46,0.7,195,59,83,0.58,43],
    [258,42,37,0.44,0.75,221,51,76,0.62,41],
    [249,32,34,0.49,0.6,218,41,78,0.45,36],
    [226,31,34,0.37,0.66,197,44,78,0.5,36],
    [139,42,36,0.5,0.66,107,60,87,0.45,39],
    [85,40,37,0.39,0.71,62,64,95,0.48,53],
    [74,47,39,0.26,0.72,59,74,97,0.22,62],
    [243,76,47,0.45,0.58,201,81,95,0.66,63],
    [229,43,44,0.44,0.65,192,61,106,0.42,63],
    [228,50,57,0.51,0.47,175,77,128,0.46,94],
    [232,100,113,0.49,0.39,151,146,248,0.59,127]
   ],
   a:[
    [177,81,103,-0.22,-0.43,235,160,228,-0.27,86],
    [177,80,101,-0.21,-0.46,233,158,235,-0.3,82],
    [109,86,83,-0.18,-0.66,160,139,173,-0.57,91],
    [109,94,72,-0.15,-0.68,178,136,159,-0.59,74],
    [215,44,29,-0.2,-0.73,240,61,60,-0.59,59],
    [197,36,28,-0.19,-0.69,220,50,64,-0.57,53],
    [191,36,26,-0.07,-0.85,215,52,51,-0.83,48],
    [200,54,31,-0.15,-0.77,225,78,69,-0.6,36],
    [190,71,35,-0.18,-0.58,222,90,79,-0.47,33],
    [187,107,33,-0.25,-0.41,209,125,78,-0.3,28],
    [191,85,34,-0.2,-0.39,212,105,86,-0.23,36],
    [188,58,36,-0.17,-0.31,204,78,88,-0.15,49],
    [193,60,32,-0.22,-0.32,206,83,87,-0.12,70],
    [196,53,34,-0.23,-0.33,209,78,92,-0.1,83],
    [194,85,57,-0.19,-0.31,218,129,150,-0.1,103],
    [178,83,111,-0.27,-0.41,216,171,245,-0.13,81]
   ],
   j:[
    [216.4,66.2,105.3,0.08,0.4,190.3,162.7,280.2,0.09,62.3],
    [232.9,61.4,97.6,0.12,0.46,199,151,224.2,0.23,74],
    [263.8,52.6,90.8,0.25,0.6,215.5,117.9,205.8,0.26,62.3],
    [287.9,61.4,89.9,0.04,0.52,231.9,113,216.4,0.31,51.6],
    [222.2,31,34.8,0.17,0.49,208.7,58.2,80.2,0.08,29.1],
    [186.5,32,34.8,0.15,0.55,168.1,59.2,85,0.1,26.2],
    [179.7,23.3,27.1,0.13,0.53,167.1,48.5,66.7,0.19,43.6],
    [214.5,21.3,25.1,0.26,0.58,200,43.6,67.6,0.2,48.5],
    [192.3,22.4,30.9,0.19,0.5,173.9,47.7,80.2,0.19,11.7],
    [163.3,28.2,30,0.14,0.48,146.9,51.6,75.4,0.31,17.5],
    [153.6,17.5,30.9,-0.08,0.44,142,41.9,81.2,0.24,14.6],
    [185.5,21.4,30.9,0.16,0.54,156.5,38,64.7,0.31,51.6],
    [251.2,34.1,35.7,0.38,0.56,228,62.3,71.5,0.38,37],
    [236.7,39,45.4,0.18,0.46,220.3,74,112.1,0.23,75],
    [243.5,39,66.7,0.23,0.5,204.8,98.4,184.5,0.14,117.9],
    [233.8,57.5,130.4,0.23,0.41,180.7,172.4,306.3,0.15,52.6]
   ],
   p:[
    [223.2,69.2,97.6,-0.05,0.28,204.8,169.5,258.9,-0.03,55.5],
    [229,69.2,98.6,-0.17,0.54,194.2,161.7,276.3,-0.09,63.3],
    [227.1,70.1,87,-0.15,0.49,187.4,140.3,212.6,0.07,80.8],
    [243.5,90.6,85,-0.14,0.57,187.4,137.3,170,0.25,77.9],
    [180.7,37.8,38.6,-0.27,0.43,164.3,65,109.2,0.05,44.6],
    [210.6,33.9,34.8,-0.19,0.49,190.3,59.2,95.7,0.35,54.3],
    [217.4,28.1,35.7,-0.13,0.43,186.5,51.4,89.9,0.26,35.9],
    [220.3,27.2,32.9,-0.09,0.45,188.4,45.6,60.9,0.41,43.6],
    [237.7,34.1,36.7,-0.11,0.41,203.9,56.5,70.5,0.52,52.6],
    [238.6,37,38.6,-0.18,0.39,201,65.3,70.5,0.58,50.6],
    [244.4,47.7,45.4,-0.17,0.29,198.1,76,87,0.31,55.5],
    [234.8,52.6,46.4,-0.21,0.31,202.9,77.9,102.4,0.36,54.5],
    [239.6,61.4,49.3,-0.23,0.36,205.8,84.7,111.1,0.11,54.5],
    [222.2,40.9,53.1,-0.2,0.4,196.1,78.9,128.5,0.15,72.1],
    [176.8,42.9,57,-0.22,0.35,157.5,86.7,158.5,0.03,61.4],
    [190.3,56.5,97.6,-0.16,0.39,172.9,154.9,193.2,0.24,70.1]
   ]
 };
 function fullMotion(){
   if(!pack?.plates?.['stride-d']||brokenMotion)return false;
   if(pack.register72&&!counterReady())return false;
   if(pack.plates.rescue75&&!loaded('rescue75',plate('rescue75')))return false;
   return [...team].every(id=>loaded('stride-'+id,plate('stride-'+id))&&
     (!pack.register72||loaded('identity72-'+id,plate('identity72-'+id))&&
      loaded('attack72-'+id,plate('attack72-'+id))))
 }
 const drops=Array.from({length:52},(_,i)=>[(i*127.13)%416,(i*37.31)%249,1+(i%7)/7]);
 function rain(c,u){
   if(!c.stroke||!c.beginPath)return;
   c.save();c.strokeStyle='rgba(198,228,255,.28)';c.lineWidth=.49;c.beginPath();
   for(const [x,y,s] of drops){
     const v=(y+u*288*s)%249-12,left=x-v*.055;
     c.moveTo(left,v);c.lineTo(left-.43*s,v+7*s)
   }
   c.stroke();c.restore()
 }
 // The same lens, stage lighting and shot boundaries are used when a
 // dispatch is played inside the story, during an encore or in the menu.
 // Only light, rain and airborne debris move between real exposures.
 function lens(c){
   if(!c.createRadialGradient)return;
   const falloff=c.createRadialGradient(198,93,54,200,103,226);
   falloff.addColorStop(0,'#050b1600');
   falloff.addColorStop(.66,'#050b1612');
   falloff.addColorStop(1,'#06081454');
   c.fillStyle=falloff;c.fillRect(0,0,400,225)
 }
 // The four 3x3 sequences occupy the four quadrants of a single local
 // image. Time each action individually within the existing 2.7s reply.
 const rescueCuts=[
   [.47,.79,1.04,1.27,1.54,1.73,1.91,2.11], // hug, scent, point
   [.31,.52,.69,.98,1.56,1.92,2.06,2.21], // lift the key, aim, throw
   [.23,.45,.71,.99,1.22,1.52,1.74,2.13], // run, turn, light
   [.28,.54,.80,1.09,1.33,1.61,1.90,2.23]  // lift and brace
 ];
 function helper(c,im,w,h,row,u){
   if(!alive||!rescueCuts[row]||!Number.isFinite(u)||!(w>0&&h>0)||
     !loaded('rescue75',im))return false;
   const t=Math.max(0,Math.min(1,u))*2.7;
   let n=0;
   while(n<8&&t>=rescueCuts[row][n])n++;
   const col=(row%2)*3+n%3,line=Math.floor(row/2)*3+Math.floor(n/3);
   const sw=im.naturalWidth/6,sh=im.naturalHeight/6;
   const scale=Math.max(w/(sw-8),h/(sh-8)),dw=(sw-8)*scale,dh=(sh-8)*scale;
   const dx=(w-dw)/2,dy=(h-dh)*(row===3&&n===0 ? .55 : .27);
   c.save();
   try{
     c.beginPath();c.rect(0,0,w,h);c.clip();
     c.drawImage(im,col*sw+4,line*sh+4,sw-8,sh-8,dx,dy,dw,dh);
     c.scale(w/400,h/225);
     lens(c);
     if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return true;
     if(row!==0)rain(c,t);
     c.globalCompositeOperation='screen';
     // Headlights pass outside the window. The second light is the
     // searchlight itself, so its hotspot follows the lens between cuts.
     if(c.createRadialGradient&&(row===0||row===2&&n>=7)){
       const x=row===0?536-116*t:n===7?269:337,y=row===0?133:n===7?164:139;
       const lamp=c.createRadialGradient(x,y,4,x,y,row===0?148:119);
       lamp.addColorStop(0,row===0?'#edc19537':'#ffce7978');
       lamp.addColorStop(1,'#ffaf4c00');
       c.globalAlpha=row===0?1:.36+.58*Math.exp(-6*(t-1.74));
       c.fillStyle=lamp;c.fillRect(0,0,400,225)
     }
     if(row===1&&n===4&&c.createRadialGradient){
       const glint=c.createRadialGradient(119,66,0,119,66,13);
       glint.addColorStop(0,'#fffbe0');glint.addColorStop(1,'#ffb43d00');
       c.globalAlpha=Math.exp(-110*(t-1.25)**2);
       c.fillStyle=glint;c.fillRect(105,52,28,28)
     }
     if(row===2){
       // Small glowing fragments thrown backward by the wing, away from her eyes.
       for(const [x,y,s] of drops){
         const a=(x/420+t*.74*s)%1;
         c.globalAlpha=(1-a)*.88;
         c.fillStyle=s>1.4?'#ff4614':'#ffca46';
         c.fillRect(242+168*a,92+y*.35-a*164*s+80*a*a,1.7*s,.8*s)
       }
     }
     if(row===3&&n>0){
       // Rain shaken loose by the moving shutter. Use elapsed time, not
       // the frame counter, so a pause never changes a drop's trajectory.
       for(const [x,y,s] of drops){
         const a=(t+.006*y)%1;
         if(x>128&&x<276)continue;
         c.globalAlpha=(1-a)*.44;c.fillStyle='#ffe0b9';
         c.fillRect(x+a*(s-1.4)*22,4+182*a*a,.6*s,s*(1+2*a))
       }
     }
   }finally{c.restore()}
   return true
 }
 // Glass follows the actual point of contact on the wide camera. Each
 // fragment starts at the impact, then spins and falls under gravity.
 function spray(c,id,u){
   const start=u-1.125;
   if(start<0||start>.73||!c.fill||!c.lineTo)return;
   const [x,y]=({d:[308,60],s:[302,60],k:[301,56],a:[292,55],j:[300,90],p:[291,65]})[id];
   c.save();
   c.globalCompositeOperation='screen';
   for(let i=0;i<24;i++){
     const angle=i*2.39996,speed=58+(i*31%142),r=start*speed;
     const px=x+Math.cos(angle)*r+start*59,py=y+Math.sin(angle)*r-50*start+173*start*start;
     const tilt=angle+start*(i%2?-1:1)*(i%9+4),len=1+(i%5);
     const dx=len*Math.cos(tilt),dy=len*Math.sin(tilt);
     c.fillStyle=i%4?'#ff5654':'#ffe0a6';
     c.globalAlpha=Math.min(.8,(.73-start)*1.6);
     c.beginPath();c.moveTo(px+dx,py+dy);c.lineTo(px-dy*.25,py+dx*.25);
     c.lineTo(px-dx*.7,py-dy*.7);c.lineTo(px+dy*.22,py-dx*.22);c.fill()
   }
   c.restore()
 }
 // A driver's face and action share a single 4 x 4 sheet. Register the coat
 // against the shoulders even when the face turns or the camera moves.
 // Counterattack, registered against the eyes, collar and shoulders of
 // each exposure. The shutter rescue remains in the regular sequence.
 const counterMarks=[
   [165,79,94,-.16,.28,198,148,243,.22,98],
   [156,77,91,-.17,.32,193,151,247,.15,101],
   [144,61,46,.16,.23,154,95,127,.17,83],
   [137,68,46,.07,.53,143,99,109,.12,78],
   [178,35,29,.02,.66,174,57,77,.14,57],
   [153,83,30,.18,.60,174,102,87,.17,53],
   [138,114,32,.32,.55,164,121,86,.29,58],
   [108,126,31,.37,.57,138,135,84,.35,53],
   [164,44,33,.03,.64,152,80,100,.04,57],
   [220,45,32,.15,.74,193,72,95,.16,59],
   [218,42,30,.03,.94,169,71,71,.04,64],
   [203,44,30,.06,.93,169,72,73,.07,64],
   [196,45,31,.13,.88,172,73,75,.07,65],
   [173,46,33,.1,.55,186,85,101,.15,66],
   [163,71,102,-.23,.12,204,159,250,.27,107],
   [148,74,99,-.22,.12,207,159,253,.27,107]
 ];
 function counterReady(){
   return loaded('counter-a',plate('counter-a'))
 }
 function frame71(c,id,n,t,sx,sy,sw,sh,x,y,z,previewLook,counter=false,take=null){
   const track=take&&pack.register72[id][take][n];
   const [cx,cy,b,angle,facing,ax,ay,span,roll,depth]=track?track[0]:(counter?counterMarks:marks71[id])[n];
   const px=u=>x+(u-sx)*z,py=v=>y+(v-sy)*z;
   const sheet=plate(take==='portrait'?'identity72-'+id:take==='action'?'attack72-'+id:counter?'counter-a':'stride-'+id);
   const density=take==='portrait'?1.6:1;
   c.drawImage(sheet,(n%4*400+sx)*density,((n>>2)*225+sy)*density,sw*density,sh*density,x,y,sw*z,sh*z);
   wear?.tracked?.(c,id,px(cx),py(cy),b*z,t,{
     cel:{sheet,scale:z,left:px(0),top:py(0),density},track,take,
     angle,facing,film:true,counter,frame:n,shoulderX:px(ax),shoulderY:py(ay),
     shoulderWidth:span*z,shoulderAngle:roll,clothDepth:depth*z,power:.64,previewLook,
     clip:g=>{
       const limit=counter||track?0:id==='a'&&n===9?84:id==='a'&&n===10?54:0;
       const top=Math.max(y,py(limit));
       g.beginPath();g.rect(x,top,sw*z,Math.max(0,y+sh*z-top));g.clip()
     }
   })
 }
 function closeup(c,id,w,h,t=0,previewLook){
   if(!alive||!marks71[id]||!fullMotion()||!(w>0&&h>0))return false;
   // The still used on every reel is the first frame of that driver's
   // entrance. Restrict the lineup to its adjacent close-ups.
   const n=t>0&&t%3.2>1.5&&t%3.2<2.67?1:0;
   const take=pack.register72?'portrait':null;
   const [cx,cy,b]=take?pack.register72[id].portrait[n][0]:marks71[id][n];
   const small=w/h<.72,cap=(previewLook||wear?.look?.(id))?.hat;
   // All six upright strips share a top edge and scale through the gaze
   // change. A turn must not shift the edge of one strip up or down.
   const z=take&&small?Math.min(h/225,w/111):
     Math.max(w/400,Math.min(w/(b*(small?1.26:1.66)),h/(b*(cap?2.32:1.95))));
   const sw=Math.min(400,w/z),sh=Math.min(225,h/z);
   const centre=take?cx-({k:14,j:9,p:6,a:-5}[id]||0):cx;
   const sx=Math.max(0,Math.min(400-sw,centre-sw*.5)),sy=Math.max(0,Math.min(225-sh,cy-sh*(cap?.49:.41)));
   const top=Math.max(0,(h-sh*z)*(small?(take ? .34 : .12):.5));
   c.save();
   try{
     if(sh*z<h-.01){c.fillStyle='#080912';c.fillRect(0,0,w,h)}
     frame71(c,id,n,t,sx,sy,sw,sh,(w-sw*z)/2,top,z,previewLook,false,take);
     if(sh*z<h-1&&c.createLinearGradient){
       const edge=top+sh*z,band=Math.min(edge*.26,h*.19);
       const g=c.createLinearGradient(0,edge-band,0,edge);
       g.addColorStop(0,'#08091200');g.addColorStop(1,'#080912');
       c.fillStyle=g;c.fillRect(0,edge-band,w,band+1)
     }
   }finally{c.restore()}
   return true
 }
 function stride(c,w,h,id,u,impact,tight=false,battleShot=false,bridge=false){
   if(!marks71[id]||!(u>=0&&u<2)||!fullMotion())return false;
   const counter=battleShot&&!bridge&&id==='a'&&counterReady();
   const reply=pack.register72&&battleShot&&!counter;
   const intro=pack.register72&&u<.25;
   const take=intro?'portrait':reply?'action':null;
   const n=take==='action'?Math.min(7,Math.floor((u-.25)*8/1.75)):Math.min(15,Math.floor(u*8));
   const key=counter?'counter-a':reply?'attack72-'+id:'stride-'+id;
   const z=Math.min(w/400,h/225),left=(w-400*z)/2,top=(h-225*z)/2;
   // The second cut stays on the same drawing, favouring the working
   // hand or the prop during the strike. Retain all 16 poses.
   const scale=tight&&!counter&&!pack.register72?1.15+.22*Math.sin(u*Math.PI/2)**2:1;
   const sw=400/scale,sh=225/scale;
   const at=take?pack.register72[id][take][n][0]:(counter?counterMarks:marks71[id])[n];
   const sx=Math.max(0,Math.min(400-sw,(at[0]+200-sw)*.5));
   const sy=Math.max(0,Math.min(225-sh,at[1]-sh*.36));
   c.save();
   try{
     if(left>.1||top>.1){c.fillStyle='#050810';c.fillRect(0,0,w,h)}
     frame71(c,id,n,u,sx,sy,sw,sh,left,top,z*scale,undefined,counter&&!intro,take);
     if(!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&c.scale&&c.rect){
       c.translate(left,top);c.scale(z,z);
       c.beginPath();c.rect(0,0,400,225);c.clip();lens(c);rain(c,u)
       if(take==='action')spray(c,id,u)
     }
   }finally{c.restore()}
   scene=key;stopAction();pause(actors);pause(road);
   (impact||root.TNImpact67)?.(counter||reply?'strike':scene,u);
   return true
 }
 // During pairing, show moving lights on wet asphalt. Never fill an
 // unnamed slot with another cast while the six sources are loading.
 function night(c,w,h,t){
   scene='street';
   if(!c.createLinearGradient||!c.fillRect)return false;
   const sky=c.createLinearGradient(0,0,0,h);
   sky.addColorStop(0,'#080e23');sky.addColorStop(.53,'#283357');sky.addColorStop(.55,'#131c31');sky.addColorStop(1,'#070913');
   c.save();c.fillStyle=sky;c.fillRect(0,0,w,h);
   for(const s of [-1,1])for(let i=0;i<22;i++){
     const a=((i+t*2)%22)/22,u=a*a,dx=w*(.035+.56*u),x=w*.5+s*dx;
     const y=h*(.52+.45*u),beam=Math.max(1,w*.011*u);
     c.fillStyle=s>0?'#e96049':'#8ad8f8';c.fillRect(x,h*.51-beam,beam,beam);
     c.globalAlpha=.42;c.fillRect(x,y,beam,beam*.49);
     c.globalAlpha=.17;c.fillRect(x,y+beam,beam,beam*5);c.globalAlpha=1
   }
   if(motionFailed()&&c.fillText&&w>h){
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff5df';
     c.font='700 '+Math.min(w*.042,h*.085)+'px system-ui,sans-serif';
     c.fillText('6人の映像を読み込めません。再接続してください',w/2,h*.37,w*.91)
   }
   c.restore();return true
 }
 // Keep the full action with the speaker. The same reel stop can land
 // on a different line after a choice, so use its actual actor and age.
 function physical(c,w,h,q){
   if(q.choice||!fullMotion())return false;
   const {caseIndex:i=0,turn=0,part=0,actor:id,impact}=q;
   const u=Math.max(0,q.age||0);
   if(q.all){
     const age=u%14.35-2.35;
     return age>=0&&stride(c,w,h,team[Math.floor(age/2)],age%2,impact)
   }
   if(q.ordinary&&!q.hot){
     const t=Math.max(0,q.t||0),lap=Math.floor(t/2);
     const next=Math.floor(lap/6)%2===1;
     return stride(c,w,h,team[lap%6],t%2,impact,next,q.award===true||!!pack.register72&&next)
   }
   if(!marks71[id])return false;
   if(q.result)return stride(c,w,h,id,1.999,()=>{});
   if(q.hot&&(!q.preview||u>=2))return false;
   if(q.solo&&u<4)return stride(c,w,h,id,u%2,impact,turn?u>=2:u<2);
   const index=3*turn+part;
   if(q.preview){
     const line=q.chapter??i*12+6*part+turn;
     if((line<6&&!(q.route===1&&line>=4))||[6,7,12,13,19,25,32,33].includes(line)){
       if(u<2)return stride(c,w,h,id,u,impact);
       if(u<2.65)return stride(c,w,h,id,1.999,()=>{})
     }
     return false
   }
   // Chain, kick, tin, umbrella, shutter. Preserve the mask trick,
   // the fork in the lock and the two knocks in their own takes.
   if((i===0&&[0,1,2,3,4,5,6,11].includes(index))||
      (i===1&&[1,2,12].includes(index))||(i===2&&[0,1,5,9,11,16].includes(index))||
      (i===3&&[0,6,8].includes(index))){
     const span=Math.max(2,q.length||2);
     return u<span&&stride(c,w,h,id,2*u/span,impact)
   }
   return false
 }
 function direct(c,w,h,q){
   // A decoded encounter strip or MP4 must not take over a speaker's
   // line. The strip has no cast or costume information. Keep prop-only
   // cuts without a billed lead on the existing story path.
   if(pack?.register72&&fullMotion()&&!q.all&&!q.choice&&!q.result){
     const age=Math.max(0,q.age||0);
     const id=q.actor||(q.ordinary&&q.hot?team[Math.floor((q.t||0)/2)%6]:null);
     if(isLead(id)){
       if(q.hot)return stride(c,w,h,id,Math.max(0,q.hold??age)%2,q.impact,false,true);
       if(q.solo){
         const action=!!q.turn!==(Math.floor(age/2)%2===1);
         return stride(c,w,h,id,age%2,q.impact,false,action)
       }
       if(!q.ordinary){
         const span=Math.max(2,q.length||2.65);
         const pass=q.preview?Math.floor(age/span):0;
         const u=Math.min(1.999,2*(age-pass*span)/span);
         const action=(stunt(q)===id)!==(pass%2===1);
         return stride(c,w,h,id,u,q.impact,false,action)
       }
     }
   }
   if(physical(c,w,h,q))return true;
   // Stunts and dialogue must not enter a different lead or perform film
   // in the middle of the scene. Keep the environmental countershots.
   if(fullMotion()&&marks71[q.actor]&&!q.choice&&!q.all){
     const span=Math.max(2,q.length||2.65);
     if(stunt(q))return stride(c,w,h,q.actor,Math.min(1.999,2*(q.age||0)/span),q.impact,true)
   }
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
     if((lap%12<6||(!pack&&firstUnit()))&&leadShot(c,w,h,id,age,impact))return true;
     if(perform(c,w,h,id,age,impact))return true
   }
   const take=stunt(q);
   if(take){
     const id=q.actor,span=Math.max(2,q.length||2);
     // Pace every frame through the line, ending before the reach.
     // Do not flash a second angle for the last few milliseconds.
     const age=q.preview?u:u*2/span;
     if(age<2){
       if((take!==id||(!pack&&firstUnit()))&&leadShot(c,w,h,id,age,impact))return true;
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
       if((!turn||(!pack&&firstUnit()))&&leadShot(c,w,h,q.actor,u,impact))return true;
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
   const {actor,caseIndex:i=0,turn=0,part=0,solo=false,hot=false,all=false,choice=false,impact}=q;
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
   if(!actors&&pack&&!linkedMotion)actors=make(pack.clip);
   if(pack&&!linkedMotion&&!road&&performance.now()-asked>30000){
     asked=performance.now();
     if(requestRoad)requestRoad();else supply('film/nightshift66.mp4')
   }
   if(!choice){
     clearTimeout(hold);hold=setTimeout(stop,380)
   }
   if(waitingForFaces()||(!pack&&opening&&all&&!firstUnit()))return night(c,w,h,t);
   if(choice&&fullMotion()&&marks71[actor])return closeup(c,actor,w,h,u);
   if(!pack&&firstUnit()&&q.result&&marks71[actor])return leadShot(c,w,h,actor,1.999,()=>{});
   if(all&&u%14.35<2.35&&group(c,w,h,u)){
     scene='cast';pause(actors);pause(road);stopAction();return true
   }
   if(direct(c,w,h,q))return true;
   // This includes short holds, the first beat of a prop shot, and
   // missing video decoders. Never return to the original cab portraits.
   if(fullMotion()&&marks71[actor]&&!all){
     const span=Math.max(2,q.length||2.65);
     return stride(c,w,h,actor,Math.min(1.999,u*2/span),impact,true)
   }
   // An unavailable decoder must not take over the whole show. The
   // host's local sequence runs while the signed media are coming in.
   scene='';
   if(!pack){
     if(choice)return channel(c,actor,w,h,u);
     if(firstUnit()&&marks71[actor]&&!all)return leadShot(c,w,h,actor,Math.min(1.999,u),impact);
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
 return {get art(){return !waitingForFaces()&&(!!pack||available()||firstUnit())},available,allowPublic,helper,
   firstUnit:()=>!waitingForFaces()&&(fullMotion()||firstUnit()),badge,
   portrait(c,id,w,h,t=0,previewLook){
     if(!marks71[id])return false;
     if(waitingForFaces())return night(c,w,h,t);
     return closeup(c,id,w,h,t,previewLook)||firstUnit()&&portrait(c,id,w,h,0,true,previewLook)
   },
   preparing(on){opening=true;if(waiting!==on){waiting=on;retryTime=0}},
   get faceKey(){return waitingForFaces()?'waiting':fullMotion()?'motion'+edition:firstUnit()?'lead'+edition:'other'+edition},
   get rescue(){return alive&&pack?.plates?.rescue75?plate('rescue75'):null},
   get registeredCast(){return !!pack?.register72&&fullMotion()},
   retryCast(){
     if(!alive||!pack?.register72||!motionFailed())return false;
     attach({...pack});return true
   },
   get castEdition(){return waitingForFaces()?'':fullMotion()?'private':firstUnit()?(pack?'private':'public'):pack?'stored':''},
   get pendingMotion(){return pendingMotion()},
   get motionFailed(){return motionFailed()},
   fullMotion,reviewLead(c,w,h,id,u,pass=0){
     if(!alive||typeof id!=='string'||id.length!==1||!team.includes(id)||!(u>=0&&u<2))return false;
     const prior=scene,quiet=()=>{};
     try{
       if(waitingForFaces())return night(c,w,h,u);
       if(stride(c,w,h,id,u,quiet,!!pass,!!pass))return true;
       if(pass&&(pack||!firstUnit())&&perform(c,w,h,id,u,quiet,true))return true;
       return leadShot(c,w,h,id,u,quiet)||perform(c,w,h,id,u,quiet,true)||stride(c,w,h,id,u,quiet)
     }finally{scene=prior}
   },radio,onReady(fn){ready=fn},get scene(){return scene},get bridge(){return buffers.bridge},get crew69(){return waitingForFaces()?null:buffers.crew69},
   span(i,turn,part){
     const id=story[i]?.[turn*3+part];
     return beats[i]?.[turn*3+part]&&beats[i][turn*3+part]!=='-'?2:id&&id!=='-'?duration(id)+.64:0
   },
   play,battle,duel,supply,receive,attach,stop,destroy,patch,title,group}
};
