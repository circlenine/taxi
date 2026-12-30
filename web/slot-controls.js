// The same controls are used during loading, local play and in the
// verified player. Keep the original sound button in the user's gesture path.
window.TNControls=function controls({root,play,sound,items,menuChange,bridge,projection,installed=false,challenge}){
 const make=(tag,cls,title='')=>{
   const node=document.createElement(tag);
   node.className=cls;node.textContent=title;
   if(tag==='button')node.type='button';
   return node
 };
 const icons={
   games:'M7 6h10c2 0 3 2 4 6l1 5c0 2-2 3-4 1l-3-3H9l-3 3c-2 2-4 1-4-1l1-5q1-6 4-6M8 9v4m-2-2h4m5 1h.2m2-2h.2',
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
 :is(#tnRace .np,#game).tnc .tnc-bar:has(.tnc-six){
   grid-template-columns:1.3fr 1.12fr 1fr .8fr;gap:4px;padding-inline:5px
 }
 :is(#tnRace .np,#game).tnc .tnc-bar .tnc-six{color:#fee5c3;background:#432237;border-color:#a75666}
 @container (max-width:365px){
   :is(#tnRace .np,#game).tnc .tnc-bar:has(.tnc-six) button svg{display:none}
   :is(#tnRace .np,#game).tnc .tnc-bar:has(.tnc-six) button{font-size:12px;padding-inline:1px;gap:2px}
 }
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
 #tnRace .np.tnc .tnc-sheet .tnc-choices .tnc-colour{
   display:grid;grid-template-rows:minmax(0,1fr) auto;place-items:center;height:clamp(70px,21cqw,112px);
   padding:0 0 4px;gap:2px;overflow:hidden;font-size:clamp(10px,3.1cqw,13px);border-bottom:3px solid var(--swatch)
 }
 #tnRace .np.tnc .tnc-colour canvas{width:100%;height:100%;object-fit:cover;position:static;min-height:0}
 :is(#tnRace .np,#game).tnc .tnc-choices button[data-fn=games]{
   color:#fff1d0;border-color:#eca349;background:linear-gradient(135deg,#842a23,#461d2b)
 }
 :is(#tnRace .np,#game).tnc .tnc-choices button[data-fn=games]:disabled{
   color:#d9c5ab;background:#30242b;border-color:#a7805b80;cursor:default
 }
 :is(#tnRace .np,#game).tnc .tnc-choices button[data-fn=games] small{font-size:.8em}
 :is(#tnRace .np,#game).tnc .tnc-chance{
   position:absolute;z-index:62;inset:5px auto auto 50%;transform:translateX(-50%);
   box-sizing:border-box;min-height:44px;display:flex;align-items:center;justify-content:center;
   border:1px solid #ffd180;box-shadow:0 2px 12px #090412bb;border-radius:9px;
   background:linear-gradient(155deg,#8d2032f5,#230d1df5);color:#fff5dc;
   width:max-content;max-width:83%;padding:4px 12px;letter-spacing:0;
   font:800 clamp(11px,3.2vw,15px)/1.2 system-ui,sans-serif;touch-action:manipulation
 }
 :is(#tnRace .np,#game).tnc .tnc-chance:disabled{
   pointer-events:none;min-height:27px;background:#0f101cee;color:#ffde92;opacity:1
 }
 :is(#tnRace .np,#game).tnc .tnc-chance[hidden]{display:none!important}
 :is(#tnRace .np,#game).tnc .tnc-choices button[aria-pressed=true]{background:#67422869;border-color:#eabd76a3;color:#ffdc9d}
 :is(#tnRace .np,#game).tnc .tnc-choices button[data-fn=back] svg{color:#ffaabb}
 :is(#tnRace .np,#game).tnc .tnc-showing{padding:0;overflow:hidden;background:#070913}
 :is(#tnRace .np,#game).tnc .tnc-review{display:grid;width:100%;height:100%;grid-template-rows:minmax(0,1fr) 3px 44px clamp(36px,10cqw,60px) 56px}
 :is(#tnRace .np,#game).tnc .tnc-review-title{display:flex;justify-content:space-between;align-items:center;background:#100e19;padding:0 12px;font:700 13px/1.1 system-ui,sans-serif;letter-spacing:.05em}
 :is(#tnRace .np,#game).tnc .tnc-cast{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));background:#110e17}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-cast button{padding:0;border-radius:0;border-color:transparent;font-size:clamp(10px,3cqw,14px)}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-cast button[aria-pressed=true]{color:#ffe0a1;background:#632036;box-shadow:inset 0 -2px #ffb462}
 .tnc-review-title span{color:#ffdb94;font:700 12px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums}
 .tnc-head .tnc-option[data-fn=back]{color:#ffbabb}
 .tnc-head:has(>.tnc-option:nth-of-type(2)){font-size:0!important}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-theater{position:relative;min-height:0;overflow:hidden;background:linear-gradient(180deg,#140b12,#060612);box-sizing:border-box}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-drums{display:block;position:static;min-width:0;min-height:0;width:100%;height:100%}
 :is(#tnRace .np,#game).tnc .tnc-review .tnc-wheel{display:grid;grid-template-columns:14% minmax(0,1fr) 14%;align-items:center;min-height:0;background:linear-gradient(150deg,#211820,#090813);color:#f5c683;font:800 clamp(10px,3.1cqw,14px)/1.2 system-ui;text-align:center}
 :is(#tnRace .np,#game).tnc .tnc-review :is(.tnc-screen,.tnc-lead){position:absolute;inset:0;display:block;min-height:0;max-width:100%;width:100%;height:100%;min-width:0;object-fit:contain;background:#060612;pointer-events:none}
 :is(#tnRace .np,#game).tnc .tnc-progress{appearance:none;width:100%;height:3px;border:0;accent-color:#ff325c;background:#38303a}
 .tnc-progress::-webkit-progress-bar{background:#38303a}
 .tnc-progress::-webkit-progress-value{background:linear-gradient(90deg,#bb1746,#ffd795)}
 :is(#tnRace .np,#game).tnc .tnc-transport{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:6px}
 :is(#tnRace .np,#game).tnc .tnc-transport button:first-child{background:#b71340}
 :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-choices button:is([data-fn=bridge],[data-fn=crew]){color:#ffde99;background:#ffb32b14;border-color:#cf944957}
 :is(#tnRace .np,#game).tnc .tnc-choices:has(> :nth-child(10)){height:calc(100% - 46px);grid-auto-rows:minmax(44px,1fr);row-gap:4px}
 :is(#tnRace .np,#game).tnc .tnc-choices:has(> :nth-child(10)) button{height:100%;min-height:44px;gap:2px}
 @container (max-width:274px){
   :is(#tnRace .np,#game).tnc .tnc-bar button:not(:first-child) svg{display:none}
 }
 /* Keep a 16:9 image above the drums. The parent reserves the same
    height for the controls and status while the private player boots. */
 body.mini:not(.inRoom33):not(.expanded) #game.tnc #visual{
   grid-template-rows:minmax(0,3fr) minmax(0,1fr)
 }
 /* Only the widened frame has a landscape viewport. Put the machine
    beside the picture, without changing or restarting the game. */
 @media (min-width:480px) and (min-aspect-ratio:8/5){
   body.mini:not(.inRoom33):not(.expanded) #game.tnc #visual{
     height:100dvh;grid-template-columns:minmax(0,1fr) 190px;grid-template-rows:minmax(0,1fr) 148px
   }
   body.mini #game.tnc #visual>:not(#machine){grid-area:1/1/3/2;min-width:0}
   body.mini #game.tnc #machine{
     grid-area:1/2;align-self:center;height:min(80px,100%);min-width:0;
     grid-template-columns:36px minmax(0,1fr) 36px
   }
   body.mini #game.tnc .tnc-bar{
     position:absolute;bottom:0;right:0;height:148px;width:190px;padding:4px 7px;
     grid-template-columns:minmax(0,1fr);grid-template-rows:repeat(3,44px);gap:4px
   }
   body.mini #game.tnc .tnc-bar:has(.tnc-six){
     grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,54px);
     align-content:center;gap:6px
   }
 }
 :is(#tnRace .np,#game).tnc .tnc-sheet.tnc-showing{container:tn-gallery / size}
 @container tn-gallery (min-aspect-ratio:8/5){
   :is(#tnRace .np,#game).tnc .tnc-review{grid-template-columns:minmax(0,1fr) 190px;grid-template-rows:92px minmax(0,1fr) 56px 3px}
   .tnc-review .tnc-theater{grid-area:1/1/4/2}
   .tnc-review .tnc-progress{grid-area:4/1/5/3}
   .tnc-review :is(.tnc-cast,.tnc-review-title){grid-area:1/2}
   :is(#tnRace .np,#game).tnc .tnc-cast{grid-template-columns:repeat(3,minmax(0,1fr));align-content:center}
   :is(#tnRace .np,#game).tnc .tnc-review .tnc-review-title{flex-direction:column;justify-content:center;gap:7px}
   :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-cast button{font-size:12px}
   :is(#tnRace .np,#game).tnc .tnc-review .tnc-wheel{grid-area:2/2;grid-template-columns:35px minmax(0,1fr) 48px;align-self:center;height:min(100%,65px);font-size:10px}
   :is(#tnRace .np,#game).tnc .tnc-review .tnc-transport{grid-area:3/2;gap:3px;padding-inline:3px}
   :is(#tnRace .np,#game).tnc .tnc-sheet .tnc-transport button{font-size:12px;padding:0}
 }
 `;
 const bar=make('div','tnc-bar'),more=make('button','tnc-more','その他');
 const projector=projection?.TNCut66;
 const six=projector?.reviewLead&&make('button','tnc-six','六人共闘');
 const available=()=>six&&!projector.pendingMotion&&projector.faceKey!=='waiting'&&
   (projector.fullMotion?.()||projector.firstUnit?.());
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
 let reel=null,canHear=false,waiting=null;
 // Promote the existing host, not a clone of the sandbox. The button
 // lives outside either player and survives the opening-to-main handoff.
 const host=!installed&&root.parentElement?.id==='tnRace'?root.parentElement:null;
 if(host){
   const zoom=make('button','tn-cinema-toggle'),label=make('span','','拡大');
   zoom.append(mark('size'),label);
   zoom.setAttribute('aria-controls',host.id);
   zoom.setAttribute('aria-label','映像を拡大');
   zoom.setAttribute('aria-expanded','false');
   host.append(zoom);
   let space=null,guard=null;
   const unavailable=()=>!root.isConnected||host.hidden||document.hidden||
     host.querySelector('.np-locked:not([hidden]),.tn-slot-wide,.tn-slot-active:not([data-room="0"])')||
     document.querySelector('dialog[open],.modal:not([hidden])');
   function leave(){
     if(!space)return;
     guard?.disconnect();
     document.removeEventListener('keydown',escape);
     document.removeEventListener('visibilitychange',leave);
     host.removeAttribute('popover');host.classList.remove('tn-cinema-open');
     space.remove();space=null;
     zoom.setAttribute('aria-expanded','false');label.textContent='拡大';
     zoom.setAttribute('aria-label','映像を拡大')
   }
   function escape(event){
     if(event.key==='Escape'&&!event.defaultPrevented)leave()
   }
   zoom.onclick=()=>{
     if(space)return leave();
     if(unavailable())return;
     space=make('div','tn-cinema-space');space.setAttribute('aria-hidden','true');
     host.after(space);
     host.classList.add('tn-cinema-open');
     // A manual popover escapes clipping by the ledger's container
     // without reparenting the iframe or requesting fullscreen video.
     if(typeof host.showPopover==='function'){
       host.setAttribute('popover','manual');
       try{host.showPopover()}catch{host.removeAttribute('popover')}
     }
     zoom.setAttribute('aria-expanded','true');label.textContent='戻す';
     zoom.setAttribute('aria-label','元の大きさに戻す');
     document.addEventListener('keydown',escape);
     document.addEventListener('visibilitychange',leave);
     guard=new MutationObserver(()=>{if(unavailable())leave()});
     guard.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','data-room','class']})
   }
 }
 function stopReel(){
   if(!reel)return;
   const {url,v,box,watch,frame,idle}=reel;reel=null;
   clearTimeout(idle);
   if(frame)cancelAnimationFrame(frame);
   v.onpause=v.onended=v.onplay=v.onerror=v.ontimeupdate=null;
   watch?.disconnect();
   document.removeEventListener('visibilitychange',interrupt);
   v.pause();if(url){v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}
   box.remove();head.style.display=grid.style.display='';
   sheet.classList.remove('tnc-showing')
 }
 function interrupt(){if(document.hidden&&reel)reel.v.pause()}
 // Both entrances wait for the same cast. Never time out into an older
 // edition. A different menu action cancels the outstanding request.
 function cancelWait(){
   if(waiting!==null){clearTimeout(waiting);waiting=null}
 }
 function afterCast(key,run){
   cancelWait();
   const crew=key==='crew',until=performance.now()+15000;
   function ready(){
     waiting=null;
     if(reel||sheet.hidden||document.hidden||!root.isConnected||disposed)return;
     if(crew?available():!projector?.pendingMotion){run();return}
     const failed=projector?.motionFailed||performance.now()>=until;
     if(head.firstChild?.nodeType===3)head.firstChild.nodeValue=failed?'映像を読み込めません。再接続してください':crew?'六人共闘を準備中です':'6人の映像を準備中です';
     if(!failed)waiting=setTimeout(ready,180)
   }
   ready()
 }
 function review(crew=false,direct=false){
   // Only the standalone bridge has a movie. For the cast, the live
   // wardrobe renderer owns both passes and the animation clock.
   const squad=!crew&&projector?.registeredCast&&!!projector.battle;
   const clip=crew||squad?null:bridge?.();
   const span=crew?12:15,heading=crew?'六人共闘':'橋上決戦';
   if(reel)return;
   const canvas=(crew&&projector?.reviewLead||squad)&&make('canvas','tnc-lead');
   const lens=canvas&&canvas.getContext('2d');
   if(crew||squad?(!lens||!available()):!clip)return;
   let first=crew;
   if(lens){canvas.width=960;canvas.height=540}
   const url=clip&&URL.createObjectURL(clip),box=make('div','tnc-review');
   const theater=make('div','tnc-theater'),wheel=make('div','tnc-wheel');
   const drums=make('canvas','tnc-drums');
   drums.width=768;drums.height=192;
   const drum=drums.getContext('2d');
   const title=make('div','tnc-review-title',heading),act=make('span','',crew?(first?'出動　':'')+'01 / 06　ダイスケ':'01 / 05　襲来');
   title.append(act);
   // Reuse the transport, including pause, seeking and the visibility gate.
   const v=clip?make('video','tnc-screen'):{
     currentTime:0,paused:true,ended:false,
     play(){this.paused=this.ended=false;this.stamp=null;this.onplay?.();return Promise.resolve()},
     pause(){this.paused=true;this.onpause?.()}
   };
   const row=make('div','tnc-transport'),phase=make('span','','体験');
   const toggle=make('button','','再生'),mute=make('button','',''),back=make('button','','戻る');
   const meter=make('progress','tnc-progress');meter.max=first?span*2:span;meter.value=0;
   meter.setAttribute('aria-label',heading+'の再生位置');
   theater.setAttribute('aria-label',crew?'六人共闘　六人のアクション集':squad?'橋上決戦　六人の迎撃':'橋上決戦　赤い獣と光の鳥');
   if(clip){
     v.playsInline=true;v.setAttribute('playsinline','');v.disablePictureInPicture=true;
     v.muted=!canHear;v.src=url
   }
   const watch=typeof MutationObserver==='function'?new MutationObserver(()=>{
     if(!root.isConnected)stopReel()
   }):null;
   reel={box,v,url,watch,direct};
   watch?.observe(document.body,{childList:true,subtree:true});
   function labels(){
     toggle.textContent=v.paused?'再生':'一時停止';
     mute.textContent=clip?(v.muted?'音を出す':'音を消す'):squad?'最初から':nextTake();
   }
   function nextTake(){return first?'反撃へ':projector?.fullMotion?.()?'全身へ':'出動へ'}
   function run(){
     v.play().catch(()=>{if(reel?.v===v){labels();toggle.textContent=v.error?'再試行':'再生'}})
   }
   // A review uses the film clock and separate surfaces, never a
   // real stake. Do not advance or overwrite a pending manual stop.
   const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
   const cast=make('div','tnc-cast');
   const tabs=crew?names.map((name,i)=>{
     const b=make('button','',name);
     b.onclick=()=>{
       if(reel?.v!==v)return;
       v.currentTime=i*2;v.stamp=null;last=-1;v.ontimeupdate();
       if(v.paused)run()
     };
     cast.append(b);return b
   }):[];
   cast.setAttribute('role','group');cast.setAttribute('aria-label','見たい運転手から再生');
   let last=-1,lastKey,lastLook;
   function follow(now){
     if(reel?.v!==v)return;
     reel.frame=0;
     clearTimeout(reel.idle);
     if(crew&&!available()){
       stopReel();afterCast('crew',()=>review(true,direct));return
     }
     if(!clip&&!v.paused&&now!=null){
       if(v.stamp!=null)v.currentTime=Math.min(span,v.currentTime+(now-v.stamp)/1000);
       v.stamp=now;v.ontimeupdate();
       if(v.currentTime>=span-.00001){v.paused=v.ended=true;v.onended();return}
     }
     const t=Math.max(0,Math.min(span-.001,v.currentTime)),i=squad?Math.max(0,Math.floor((t-3)/2)):Math.floor(t*6/span);
     const id='dskajp'[i],key=canvas&&projector.faceKey,look=canvas&&projection.TNWear?.look?.(id);
     if(t!==last||key!==lastKey||look!==lastLook){
       last=t;lastKey=key;lastLook=look;
       if(lens){
         // Clear the last exposure before painting a new driver. Even a
         // failed draw cannot expose another face or an uncostumed movie.
         lens.clearRect(0,0,canvas.width,canvas.height);
         const shown=squad?projector.battle(lens,canvas.width,canvas.height,t,()=>{}):
           projector.reviewLead(lens,canvas.width,canvas.height,id,t%2,first?0:1);
         if(shown===false){
           stopReel();
           if(head.firstChild?.nodeType===3)head.firstChild.nodeValue='映像を読み込めません。再接続してください';
           close.focus({preventScroll:true});return
         }
       }
       if(drum)projection?.TNReels?.exhibition?.(drum,drums.width,drums.height,t*15/span)
     }
     if(!v.paused&&!v.ended)reel.frame=requestAnimationFrame(follow);
     else if(canvas&&!v.ended)reel.idle=setTimeout(follow,250)
   }
   v.onended=()=>{
     if(reel?.v!==v||!v.ended||v.seeking||v.currentTime<span-.2)return;
     if(!first){dismiss();return}
     first=false;last=-1;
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
     meter.value=v.currentTime+(crew&&!first?span:0);
     const i=Math.min(crew?5:4,Math.floor(v.currentTime/(crew?2:3)));
     const text=crew?(first?'出動　':'反撃　')+'0'+(i+1)+' / 06　'+names[i]:
       squad?(v.currentTime<3?'襲来':'迎撃　'+names[Math.min(5,Math.floor((v.currentTime-3)/2))]):
         '0'+(i+1)+' / 05　'+['襲来','飛翔','激突','反撃','決着'][i];
     if(crew&&act.textContent!==text){
       tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
       phase.textContent=first?(projector?.fullMotion?.()?'全身':'出動'):'反撃'
     }
     if(act.textContent!==text)act.textContent=text
   };
   toggle.onclick=()=>{if(v.error)v.load();if(v.paused||v.ended)run();else v.pause()};
   function swapTake(){
     first=!first;tabs[Math.min(5,Math.floor(v.currentTime/2))].click();labels()
   }
   mute.onclick=()=>{
     if(clip)v.muted=!v.muted;
     else if(squad){v.currentTime=0;v.stamp=null;last=-1;v.ontimeupdate();if(v.paused)run()}
     else swapTake();
     labels()
   };
   back.onclick=()=>{if(direct)return dismiss();stopReel();grid.querySelector(crew?'[data-fn=crew]':'[data-fn=bridge]')?.focus({preventScroll:true})};
   row.append(toggle,mute,back);
   if(clip)theater.append(v);if(lens)theater.append(canvas);wheel.append(phase,drums,make('span','','＋0 pt'));
   if(crew){phase.textContent=first?(projector?.fullMotion?.()?'全身':'出動'):'反撃';tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===0)))}
   box.append(theater,meter,crew?cast:title,wheel,row);
   head.style.display=grid.style.display='none';sheet.append(box);
   sheet.classList.add('tnc-showing');sheet.scrollTop=0;
   document.addEventListener('visibilitychange',interrupt);
   toggle.focus({preventScroll:true});labels();run()
 }
 // A challenge holds the running film and its pending stop exactly like the
 // menu. Only the cabinet may use its verdict, once, on an unopened spin.
 let session=null,hint=null,hintTimer=null,observer=null,disposed=false;
 const availableGame=()=>!disposed&&challenge&&window.TNCabGames&&window.TNCabStreet;
 const canGame=()=>!!(availableGame()&&challenge.ready());
 function clearOffer(){
   if(hintTimer!=null)clearTimeout(hintTimer);
   hintTimer=null;
   if(hint){hint.hidden=true;hint.onclick=null}
 }
 function offer(id,label){
   if(disposed||session||!sheet.hidden||!root.isConnected||!root.classList.contains('tnc')||document.hidden||id&&!canGame())return;
   clearOffer();
   if(!hint){hint=make('button','tnc-chance');hint.setAttribute('aria-live','polite');root.append(hint)}
   hint.disabled=!id;hint.textContent=label;hint.hidden=false;
   if(id)hint.onclick=()=>launch(id);
   hintTimer=setTimeout(clearOffer,id?5500:2400)
 }
 function release(ticket,answer){
   if(!ticket||ticket!==session)return;
   session=null;
   try{
     ticket.instance?.destroy();
     const {game,result}=answer||{};
     if(answer?.interrupted&&result==='cancel'){
       offer(0,'映像を読み込めず中断しました。再挑戦できます')
     }else if(!document.hidden&&root.isConnected&&[1,2,3].includes(game)&&(!ticket.id||ticket.id===game)&&
        (result==='miss'||result===(game===2?'hot':'win'))&&canGame()){
       challenge.finish({game,result});
       const when=challenge.afterBonus?.()?'継続終了後の通常回転':'次の通常回転';
       offer(0,when+'　'+(result==='hot'?'激アツリーチ':result==='win'?'当たり確定':'ハズレ'))
     }
   }finally{
     bar.inert=false;menuChange?.(false);
     if(answer&&!document.hidden&&root.isConnected)more.focus({preventScroll:true})
   }
 }
 function launch(id){
   if(session||reel||document.hidden||!root.isConnected||!canGame())return false;
   clearOffer();
   // Switch directly from the open menu without resuming the payout clock.
   if(!sheet.hidden){sheet.hidden=true;more.setAttribute('aria-expanded','false')}
   else menuChange?.(true);
   const ticket=session={id};
   bar.inert=true;
   try{
     ticket.instance=window.TNCabGames(window,{
       host:root,finish:answer=>release(ticket,answer),
       sound:()=>sound.dataset.soundIntent==null?sound.getAttribute('aria-pressed')==='true':sound.dataset.soundIntent==='1'
     });
     if(ticket.instance.open(id)!==false)return true
   }catch(error){console.warn('ミニゲームを起動できませんでした',error)}
   release(ticket);return false
 }
 function dismiss(focus=true){
   clearOffer();release(session);
   cancelWait();
   const invoker=reel?.direct?six:more;
   stopReel();
   if(sheet.hidden)return;
   sheet.hidden=true;more.setAttribute('aria-expanded','false');bar.inert=false;
   menuChange?.(false);
   if(focus)invoker.focus({preventScroll:true})
 }
 function fitting(){
   if(!projector?.registeredCast||!projection.TNWear?.stageColor)return;
   head.querySelectorAll('.tnc-option').forEach(item=>item.remove());
   if(head.firstChild?.nodeType===3)head.firstChild.nodeValue='タップで衣装の色を変更';
   grid.replaceChildren();
   const palette=['','#f23950','#2fcbed','#376ff6','#f69223','#ab68fc','#0ed59f','#ffca52'];
   const labels=['標準','紅','水色','青','橙','紫','緑','金'];
   const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
   for(const [i,id] of [...'dskajp'].entries()){
     const b=make('button','tnc-colour'),canvas=make('canvas',''),label=make('span','');
     canvas.width=352;canvas.height=198;
     const ctx=canvas.getContext('2d');
     const paint=()=>{
       const value=projection.TNWear.stageColor(id);
       b.disabled=value===null;
       const colour=value===null?'本編':labels[Math.max(0,palette.indexOf(value))];
       b.style.setProperty('--swatch',value||'#776e65');
       label.textContent=names[i]+'　'+colour;
       if(ctx)projector.portrait(ctx,id,canvas.width,canvas.height,0)
     };
     b.onclick=()=>{
       const at=palette.indexOf(projection.TNWear.stageColor(id));
       projection.TNWear.stageColor(id,palette[(at+1)%palette.length]);paint()
     };
     b.append(canvas,label);grid.append(b);paint()
   }
   const back=make('button','','戻る'),apply=make('button','','映像に戻る');
   apply.style.gridColumn='span 2';back.onclick=show;apply.onclick=()=>dismiss();
   grid.append(back,apply);sheet.scrollTop=0
 }
 function show(){
   if(session||disposed)return;
   cancelWait();
   clearOffer();
   grid.replaceChildren();head.querySelectorAll('.tnc-option').forEach(item=>item.remove());
   const choices=items().filter(([key])=>!host||key!=='size');
   const edition=projection?.TNCut66?.castEdition;
   if(head.firstChild?.nodeType===3)head.firstChild.nodeValue=projector?.registeredCast?'6人専用版 73':projector?.fullMotion?.()?'本人限定版　全身アクション':
     ({private:'本人限定版',public:'公開版',stored:'保存版'})[edition]||'スロットメニュー';
   const intent=sound.dataset.soundIntent;
   canHear=intent==null?sound.getAttribute('aria-pressed')==='true':intent==='1';
   if(projector?.registeredCast||bridge?.())choices.unshift(['bridge','橋上決戦',review]);
   if(!installed&&projector?.registeredCast&&projection.TNWear?.stageColor&&
      [...'dskajp'].some(id=>projection.TNWear.stageColor(id)!==null))
     choices.unshift(['shirt','衣装の色',fitting]);
   if(six)choices.unshift(['crew','六人共闘',()=>review(true)]);
   if(availableGame())choices.unshift(['games','ミニゲーム',()=>launch()]);
   for(const [key,label,run,selected] of choices){
     const item=make('button','tnc-option',label);
     item.dataset.fn=key;
     if(key==='games'&&!canGame()){
       item.disabled=true;
       item.append(make('small','',challenge.status?.()||'待機中'))
     }else item.prepend(mark(key));
     if(typeof selected==='boolean')item.setAttribute('aria-pressed',String(selected));
     item.onclick=()=>{
       cancelWait();
       const open=()=>{if(run!==fitting&&key!=='bridge'&&key!=='crew'&&key!=='games')dismiss();run()};
       if(['crew','bridge','shirt','film','story','normal'].includes(key))afterCast(key,open);
       else open()
     };
     if((key==='retry'||key==='back'&&bridge?.())&&choices.length>9)head.insertBefore(item,close);
     else grid.append(item)
   }
   sheet.hidden=false;more.setAttribute('aria-expanded','true');bar.inert=true;
   sheet.scrollTop=0;menuChange?.(true);close.focus({preventScroll:true})
 }
 more.onclick=show;close.onclick=()=>dismiss();
 if(six)six.onclick=()=>{
   show();
   afterCast('crew',()=>review(true,true))
 };
 sheet.onclick=e=>{if(e.target===sheet)dismiss()};
 sheet.onkeydown=e=>{
   if(e.key==='Escape'){e.stopPropagation();e.preventDefault();dismiss()}
   if(e.key==='Tab'){
     const buttons=reel?.box.querySelectorAll('button');
     const first=buttons?.[0]||head.querySelector('.tnc-option')||close,last=buttons?.[buttons.length-1]||grid.lastElementChild||close;
     if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
     else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
   }
 };
 function enable(on){
   if(root.classList.contains('tnc')===on)return;
   root.classList.toggle('tnc',on);
   if(on){bar.append(play,sound);if(six)bar.append(six);bar.append(more);root.append(style,bar,sheet)}
   else{
     dismiss(false);
     for(const [parent,next,button] of previous)parent.insertBefore(button,next);
     bar.remove();sheet.remove();style.remove()
   }
 }
 enable(true);
 if(installed){
   observer=new MutationObserver(()=>enable(document.body.classList.contains('mini')));
   observer.observe(document.body,{attributes:true,attributeFilter:['class']})
 }
 return {dismiss,show,bar,sheet,more,offer,launch,clearOffer,get active(){return !!session},
   destroy(){disposed=true;observer?.disconnect();dismiss(false);hint?.remove()}}
};
