// The same three real buttons are used during loading, local play and in the
// verified player. Keep the original sound button in the user's gesture path.
window.TNControls=function controls({root,play,sound,items,menuChange,bridge,projection,installed=false}){
 const make=(tag,cls,title='')=>{
   const node=document.createElement(tag);
   node.className=cls;node.textContent=title;
   if(tag==='button')node.type='button';
   return node
 };
 const icons={
   more:'M4 12h.1 M12 12h.1 M20 12h.1',close:'M6 6l12 12M6 18L18 6',
   crew:'M4 4h16v16H4zM4 8h16M8 4l3 4m3-4 3 4m-6 3 4 3-4 3z',
   bridge:'M3 4l15 15m-4 0 5-5m2-10L6 19m0-5 5 5',
   story:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14',
   film:'M3 5h18v14H3z M10 9l5 3-5 3z',
   mode:'M3 8h17l-4-4M21 16H4l4 4',
   normal:'M3 5h18v14H3z M9 5v14M15 5v14M3 12h18',
   vibration:'M7 4h10v16H7z M4 8v8 M20 8v8 M1 10v4M23 10v4',
   size:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
   shirt:'M8 4l-6 3 2 5 3-1v10h10V11l3 1 2-5-6-3a4 4 0 0 1-8 0Z',
   car:'M3 17v-5l3-6h12l3 6v5H3ZM5 17v2m14-2v2M4 11h16M7 14h1m8 0h1',
   back:'M14 5H5v14h9M10 12h11m-4-4 4 4-4 4',
   retry:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
   help:'M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z'
 };
 function mark(key){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   svg.innerHTML='<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(key==='more'?4:1.8)+'" d="'+icons[key]+'"/>';
   return svg
 }
 const style=make('style','tnc-style');
 // Both players call this function, including the one in the sandbox.
 // Keep PT, STORY and WIN on the same two baselines. Longer amounts
 // shrink inside the value line, never moving the title or the drums.
 const meter=':is(#tnRace .np.np-unified.tnc .np-count,#game.tnc #machine :is(#counter,#winMeter))';
 style.textContent=`
 ${meter}{
   grid-template-columns:minmax(0,1fr);justify-items:center;align-content:center;
   container-type:inline-size;box-sizing:border-box;min-width:0;gap:0;overflow:hidden;
   background:linear-gradient(135deg,#16121a,#030409 80%);
   border:0;border-block:1px solid;border-block-color:#080409 #685267;
   line-height:1;text-align:center;-webkit-text-size-adjust:100%;text-size-adjust:100%
 }
 ${meter} small{
   font:700 clamp(9px,19cqw,14px)/1.15 system-ui,sans-serif;white-space:nowrap;
   letter-spacing:.1em;text-indent:.1em;color:#dcbd99;text-shadow:none
 }
 ${meter} small:is([data-chars="6"],[data-chars="7"]){font-size:min(14cqw,10px);letter-spacing:0;text-indent:0}
 ${meter} :is(strong,b){
   font:italic 800 min(46cqw,32px)/min(46.92cqw,32.64px) ui-monospace,"Courier New",monospace;
   font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.018em;
   margin:2px 0 0;color:#ff5061;text-shadow:0 0 7px #ff18477a
 }
 ${meter} :is(strong,b)[data-chars="4"]{font-size:min(35cqw,29px)}
 ${meter} :is(strong,b)[data-chars="5"]{font-size:min(29cqw,28px)}
 ${meter} :is(strong,b)[data-chars="6"]{font-size:min(23cqw,26px)}
 ${meter} :is(strong,b)[data-chars="7"]{font-size:min(20cqw,24px)}
 ${meter}:is(#winMeter,.np-count:last-child) :is(strong,b){color:#ffd26d;text-shadow:0 0 8px #ff911e89}
 :is(#tnRace .np,#game).tnc .tnc-bar{
   display:grid;grid-template-columns:minmax(0,1.34fr) minmax(0,1.12fr) minmax(0,.9fr);
   align-items:center;gap:7px;background:linear-gradient(180deg,#201923,#100e16);
   height:60px;padding:8px;box-sizing:border-box;width:100%;margin:0;container-type:inline-size;
 }
 :is(#tnRace .np,#game).tnc :is(.tnc-bar,.tnc-sheet) button{
   box-sizing:border-box;display:flex;align-items:center;justify-content:center;
   grid-area:auto;margin:0;min-width:0;min-height:44px;padding:0 3px;height:44px;width:100%;
   font:700 clamp(12px,3.7cqw,15px)/1.2 system-ui,sans-serif;letter-spacing:normal;
   white-space:nowrap;word-break:normal;gap:5px;color:#fff6ee;border-radius:12px;
   background:#ffffff0c;border:1px solid #ffffff24;box-shadow:inset 0 1px #ffffff08;
   cursor:pointer;touch-action:manipulation;-webkit-appearance:none;appearance:none;
   -webkit-tap-highlight-color:transparent;transition:filter .1s ease
 }
 :is(#tnRace .np,#game).tnc :is(.tnc-bar,.tnc-sheet) button:focus-visible{outline:2px solid #ffdb99;outline-offset:-3px}
 :is(#tnRace .np,#game).tnc :is(.tnc-bar,.tnc-sheet) button:active{filter:brightness(1.3)}
 :is(#tnRace .np,#game).tnc :is(.tnc-bar,.tnc-sheet) svg{flex:none;width:18px;height:18px;pointer-events:none}
 :is(#tnRace .np,#game).tnc .tnc-bar button:first-child{
   border-color:#ff718961;background:linear-gradient(165deg,#df2451,#af092f);color:white;
   box-shadow:inset 0 1px #ffffff28,0 3px 12px #c21b4724;font-size:clamp(14px,4.2cqw,17px)
 }
 :is(#tnRace .np,#game).tnc .tnc-bar button:first-child:disabled{background:#382635;border-color:#644351;color:#f7dbe2}
 :is(#tnRace .np,#game).tnc .tnc-bar button:nth-child(2){color:#ffdda1;background:#ffce7810;border-color:#ffce783d}
 :is(#tnRace .np,#game).tnc .tnc-bar button:nth-child(2) span{width:auto;white-space:nowrap;font:inherit;pointer-events:none}
 :is(#tnRace .np,#game).tnc .tnc-bar button:nth-child(2) svg{max-width:4.9cqw}
 :is(#tnRace .np,#game).tnc .tnc-bar button:nth-child(2):before{display:none}
 :is(#tnRace .np,#game).tnc .tnc-bar button:nth-child(2)[aria-pressed=true]{background:#443320;color:#ffe2aa;border-color:#996e37}
 :is(#tnRace .np,#game).tnc .tnc-bar .tnc-more{color:#efeaf3}
 :is(#tnRace .np,#game).tnc .tnc-bar .tnc-more svg{width:16px}
 :is(#tnRace .np,#game).tnc .tnc-sheet{
   position:absolute;inset:0;z-index:80;box-sizing:border-box;overflow:auto;
   overscroll-behavior:contain;touch-action:pan-y pinch-zoom;padding:0 10px 10px;
   color:white;background:linear-gradient(155deg,#211a27f7,#0a0d16fc);
   container-type:inline-size;line-height:1.25;letter-spacing:normal;
 }
 :is(#tnRace .np,#game).tnc .tnc-sheet[hidden]{display:none!important}
 :is(#tnRace .np,#game).tnc .tnc-head{display:flex;align-items:center;justify-content:space-between;height:46px;padding-inline-start:4px;font:700 15px/1.25 system-ui,sans-serif}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-dismiss{width:44px;border:0;box-shadow:none;background:transparent}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-head .tnc-option{width:auto;margin-left:auto;color:#ffdda1;border:0;box-shadow:none;background:none;font-size:12px}
 :is(#tnRace .np,#game).tnc .tnc-head .tnc-option svg{display:none}
 :is(#tnRace .np,#game).tnc .tnc-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 :is(#tnRace .np,#game).tnc .tnc-choices:has(> :last-child:nth-child(-n+2)){grid-template-columns:repeat(auto-fit,minmax(44%,1fr))}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-choices button{
   flex-direction:column;height:clamp(53px,15.7cqw,66px);font-size:clamp(12px,3.5cqw,14px);gap:4px;
 }
 :is(#tnRace .np,#game).tnc .tnc-choices svg{color:#f7d396}
 :is(#tnRace .np,#game).tnc .tnc-choices button[aria-pressed=true]{background:#67422869;border-color:#eabd76a3;color:#ffdc9d}
 :is(#tnRace .np,#game).tnc .tnc-choices button[data-fn=back] svg{color:#ffaabb}
 :is(#tnRace .np,#game).tnc .tnc-showing{padding:0;overflow:hidden;background:#070913}
 :is(#tnRace .np,#game).tnc .tnc-review{display:grid;width:100%;height:100%;grid-template-rows:minmax(0,1fr) 3px clamp(49px,17cqw,72px) 58px}
 :is(#tnRace .np,#game).tnc .tnc-review-title{position:absolute;inset:0 0 auto;z-index:2;height:25px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(#080712ef,#0807124f);padding:0 12px;font:700 13px/1.1 system-ui,sans-serif;letter-spacing:.05em}
 .tnc-review-title span{color:#ffdb94;font:700 12px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums}
 .tnc-head .tnc-option[data-fn=back]{color:#ffbabb}
 .tnc-head:has(>.tnc-option:nth-of-type(2)){font-size:0!important}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-theater{position:relative;min-height:0;overflow:hidden;background:linear-gradient(180deg,#140b12,#060612);box-sizing:border-box}
 :is(#tnRace .np,#game).tnc .tnc-review :is(.tnc-com,.tnc-drums){display:block;position:static;min-width:0;min-height:0;width:100%;height:100%}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-wheel{display:grid;grid-template-columns:14% minmax(0,1fr) 14%;align-items:center;min-height:0;background:linear-gradient(150deg,#211820,#090813);color:#f5c683;font:800 clamp(10px,3.1cqw,14px)/1.2 system-ui;text-align:center}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-screen{position:absolute;inset:0;display:block;min-height:0;max-width:100%;width:89%;height:100%;min-width:0;object-fit:cover}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-com{position:absolute;inset:0 0 0 auto;width:26%}
 :is(#tnRace .np,#game).tnc .tnc-progress{appearance:none;width:100%;height:3px;border:0;accent-color:#ff325c;background:#38303a}
 .tnc-progress::-webkit-progress-bar{background:#38303a}
 .tnc-progress::-webkit-progress-value{background:linear-gradient(90deg,#bb1746,#ffd795)}
 :is(#tnRace .np,#game).tnc .tnc-transport{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:7px}
 :is(#tnRace .np,#game).tnc .tnc-transport button:first-child{background:#b71340}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-choices button:is([data-fn=bridge],[data-fn=crew]){color:#ffde99;background:#ffb32b14;border-color:#cf944957}
 :is(#tnRace .np,#game).tnc .tnc-choices:has(> :nth-child(10)){height:calc(100% - 46px);grid-auto-rows:minmax(44px,1fr);row-gap:4px}
 :is(#tnRace .np,#game).tnc .tnc-choices:has(> :nth-child(10)) button{height:100%;min-height:44px;gap:2px}
 @container (max-width:274px){
   :is(#tnRace .np,#game).tnc .tnc-bar button:not(:first-child) svg{display:none}
 }
 `;
 const bar=make('div','tnc-bar'),more=make('button','tnc-more','その他');
 more.prepend(mark('more'));more.setAttribute('aria-expanded','false');
 bar.setAttribute('role','group');bar.setAttribute('aria-label','スロット操作');
 const sheet=make('div','tnc-sheet'),head=make('div','tnc-head','スロットメニュー');
 const close=make('button','tnc-dismiss'),grid=make('div','tnc-choices');
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','スロットメニュー');
 more.setAttribute('aria-haspopup','dialog');
 close.setAttribute('aria-label','メニューを閉じる');close.append(mark('close'));
 head.append(close);sheet.append(head,grid);sheet.hidden=true;
 const previous=[play,sound].map(button=>[button.parentElement,button.nextSibling,button]);
 // Keep play suspended through the existing menu, including the live
 // reel, decisions and award clock. The trailer never drives a payout.
 let reel=null,canHear=false;
 function stopReel(){
   if(!reel)return;
   const {url,v,box,watch,frame}=reel;reel=null;
   if(frame)cancelAnimationFrame(frame);
   v.onpause=v.onended=v.onplay=v.onerror=v.ontimeupdate=null;
   watch?.disconnect();
   document.removeEventListener('visibilitychange',interrupt);
   v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);
   box.remove();head.style.display=grid.style.display='';
   sheet.classList.remove('tnc-showing')
 }
 function interrupt(){if(document.hidden&&reel)reel.v.pause()}
 function review(crew=false){
   const clip=crew?projection?.TNCut66?.crew69:bridge?.();
   const span=crew?12:15,heading=crew?'六人共闘':'橋上決戦';
   const debut=crew&&projection.TNCut66.firstUnit?.()&&projection.TNCut66.reviewLead;
   const canvas=debut&&make('canvas','tnc-lead');
   let first=!!canvas;
   if(first){
     canvas.width=800;canvas.height=440;
     canvas.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
   }
   if(!clip||reel)return;
   const url=URL.createObjectURL(clip),box=make('div','tnc-review');
   const theater=make('div','tnc-theater'),wheel=make('div','tnc-wheel');
   const com=make('canvas','tnc-com'),drums=make('canvas','tnc-drums');
   com.width=254;com.height=430;drums.width=768;drums.height=192;
   const radio=com.getContext('2d'),drum=drums.getContext('2d');
   const title=make('div','tnc-review-title',heading),act=make('span','',crew?(first?'出動　':'')+'01 / 06　ダイスケ':'01 / 05　襲来');
   title.append(act);
   const v=make('video','tnc-screen'),row=make('div','tnc-transport');
   const toggle=make('button','','再生'),mute=make('button','',''),back=make('button','','戻る');
   const meter=make('progress','tnc-progress');meter.max=first?span*2:span;meter.value=0;
   meter.setAttribute('aria-label',heading+'の再生位置');
   v.setAttribute('aria-label',crew?'六人共闘　六人のアクション集':'橋上決戦　赤い獣と光の鳥');
   if(crew)v.style.width='100%';
   v.playsInline=true;v.setAttribute('playsinline','');v.disablePictureInPicture=true;
   v.muted=!canHear;v.src=url;
   const watch=typeof MutationObserver==='function'?new MutationObserver(()=>{
     if(!root.isConnected)stopReel()
   }):null;
   reel={box,v,url,watch};
   watch?.observe(document.body,{childList:true,subtree:true});
   function labels(){
     toggle.textContent=v.paused?'再生':'一時停止';
     mute.textContent=v.muted?'音を出す':'音を消す'
   }
   function run(){
     v.play().catch(()=>{if(reel?.v===v){labels();toggle.textContent=v.error?'再試行':'再生'}})
   }
   // A review uses the film clock and separate surfaces, never a
   // real stake. Do not advance or overwrite a pending manual stop.
   let last=-1;
   function follow(){
     if(reel?.v!==v)return;
     reel.frame=0;
     const t=Math.max(0,Math.min(span-.001,v.currentTime)),i=Math.floor(t*6/span);
     if(t!==last||!com.dataset.actor){
       last=t;
       const id='dskajp'[i];
       const projector=projection?.TNCut66;
       if(crew){
         com.dataset.actor=id;
         if(first)projector.reviewLead(canvas.getContext('2d'),800,440,id,t%2)
       }
       else if(radio&&projector?.radio){
         const w=com.width,h=com.height;
         radio.clearRect(0,0,w,h);
         radio.save();radio.translate(w-900,0);
         if(projector.radio(radio,900,h,id,t%2.5,'right',true))com.dataset.actor=id;
         radio.restore()
       }
       if(drum)projection?.TNReels?.exhibition?.(drum,drums.width,drums.height,t*15/span)
     }
     if(!v.paused&&!v.ended)reel.frame=requestAnimationFrame(follow)
   }
   v.onended=()=>{
     if(reel?.v!==v||!v.ended||v.seeking||v.currentTime<span-.2)return;
     if(!first){dismiss();return}
     first=false;canvas.remove();last=-1;
     v.currentTime=0;v.ontimeupdate();
     if(!document.hidden)run()
   };
   v.onplay=v.onpause=()=>{
     if(reel?.v!==v)return;
     if(reel.frame)cancelAnimationFrame(reel.frame);
     labels();follow()
   };
   let retried=false;
   v.onerror=()=>{
     if(reel?.v!==v)return;
     if(retried||document.hidden){toggle.textContent='再試行';return}
     retried=true;URL.revokeObjectURL(reel.url);
     v.src=reel.url=URL.createObjectURL(new Blob([clip],{type:'video/mp4'}));run()
   };
   v.ontimeupdate=()=>{
     meter.value=v.currentTime+(debut&&!first?span:0);
     const i=Math.min(crew?5:4,Math.floor(v.currentTime/(crew?2:3)));
     const text=crew?(debut?(first?'出動　':'反撃　'):'')+'0'+(i+1)+' / 06　'+['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'][i]:'0'+(i+1)+' / 05　'+['襲来','飛翔','激突','反撃','決着'][i];
     if(act.textContent!==text)act.textContent=text
   };
   toggle.onclick=()=>{if(v.error)v.load();if(v.paused||v.ended)run();else v.pause()};
   mute.onclick=()=>{v.muted=!v.muted;labels()};
   back.onclick=()=>{stopReel();grid.querySelector(crew?'[data-fn=crew]':'[data-fn=bridge]')?.focus({preventScroll:true})};
   row.append(toggle,mute,back);
   theater.append(v);if(first)theater.append(canvas);if(!crew)theater.append(com);wheel.append(make('span','','体験'),drums,make('span','','＋0 pt'));
   box.append(title,theater,meter,wheel,row);follow();
   head.style.display=grid.style.display='none';sheet.append(box);
   sheet.classList.add('tnc-showing');sheet.scrollTop=0;
   document.addEventListener('visibilitychange',interrupt);
   toggle.focus({preventScroll:true});labels();run()
 }
 function dismiss(focus=true){
   stopReel();
   if(sheet.hidden)return;
   sheet.hidden=true;more.setAttribute('aria-expanded','false');bar.inert=false;
   menuChange?.(false);
   if(focus)more.focus({preventScroll:true})
 }
 function show(){
   grid.replaceChildren();head.querySelectorAll('.tnc-option').forEach(item=>item.remove());
   const choices=items();
   const edition=projection?.TNCut66?.castEdition;
   if(head.firstChild?.nodeType===3)head.firstChild.nodeValue=({private:'本人限定版',public:'公開版',stored:'保存版'})[edition]||'スロットメニュー';
   const intent=sound.dataset.soundIntent;
   canHear=intent==null?sound.getAttribute('aria-pressed')==='true':intent==='1';
   if(bridge?.())choices.unshift(['bridge','橋上決戦',review]);
   if(projection?.TNCut66?.crew69)choices.unshift(['crew','六人共闘',()=>review(true)]);
   for(const [key,label,run,selected] of choices){
     const item=make('button','tnc-option',label);
     item.dataset.fn=key;item.prepend(mark(key));
     if(typeof selected==='boolean')item.setAttribute('aria-pressed',String(selected));
     item.onclick=()=>{if(key!=='bridge'&&key!=='crew')dismiss();run()};
     if((key==='retry'||key==='back'&&bridge?.())&&choices.length>9)head.insertBefore(item,close);
     else grid.append(item)
   }
   sheet.hidden=false;more.setAttribute('aria-expanded','true');bar.inert=true;
   sheet.scrollTop=0;menuChange?.(true);close.focus({preventScroll:true})
 }
 more.onclick=show;close.onclick=()=>dismiss();
 sheet.onclick=e=>{if(e.target===sheet)dismiss()};
 sheet.onkeydown=e=>{
   if(e.key==='Escape'){e.stopPropagation();e.preventDefault();dismiss()}
   if(e.key==='Tab'){
     const buttons=reel?.box.querySelectorAll('button');
     const first=buttons?.[0]||head.querySelector('.tnc-option')||close,last=buttons?.[2]||grid.lastElementChild||close;
     if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
     else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
   }
 };
 function enable(on){
   if(root.classList.contains('tnc')===on)return;
   root.classList.toggle('tnc',on);
   if(on){bar.append(play,sound,more);root.append(style,bar,sheet)}
   else{
     dismiss(false);
     for(const [parent,next,button] of previous)parent.insertBefore(button,next);
     bar.remove();sheet.remove();style.remove()
   }
 }
 enable(true);
 if(installed){
   const watch=new MutationObserver(()=>enable(document.body.classList.contains('mini')));
   watch.observe(document.body,{attributes:true,attributeFilter:['class']})
 }
 return {dismiss,show,bar,sheet,more}
};
