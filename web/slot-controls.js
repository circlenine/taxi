// The same three real buttons are used during loading, local play and in the
// verified player. Keep the original sound button in the user's gesture path.
window.TNControls=function controls({root,play,sound,items,menuChange,installed=false}){
 const make=(tag,cls,title='')=>{
   const node=document.createElement(tag);
   node.className=cls;node.textContent=title;
   if(tag==='button')node.type='button';
   return node
 };
 const icons={
   more:'M4 12h.1 M12 12h.1 M20 12h.1',close:'M6 6l12 12M6 18L18 6',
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
 function dismiss(focus=true){
   if(sheet.hidden)return;
   sheet.hidden=true;more.setAttribute('aria-expanded','false');bar.inert=false;
   menuChange?.(false);
   if(focus)more.focus({preventScroll:true})
 }
 function show(){
   grid.replaceChildren();head.querySelector('.tnc-option')?.remove();
   const choices=items();
   for(const [key,label,run,selected] of choices){
     const item=make('button','tnc-option',label);
     item.dataset.fn=key;item.prepend(mark(key));
     if(typeof selected==='boolean')item.setAttribute('aria-pressed',String(selected));
     item.onclick=()=>{dismiss();run()};
     if(key==='retry'&&choices.length>9)head.insertBefore(item,close);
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
     const first=head.querySelector('.tnc-option')||close,last=grid.lastElementChild||close;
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
