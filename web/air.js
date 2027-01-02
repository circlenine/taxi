// The bulletin wraps the original garden mount. Saves stay with that mount.
(function(w){
'use strict';
const game=w.TNFreeDrive,desk=w.TNAirDesk;
if(!game||!desk)return;

// Keep times, proper names, particles and punctuation together on narrow screens.
const words=w.Intl?.Segmenter&&new Intl.Segmenter('ja',{granularity:'word'});
function write(node,value){
 const text=String(value||'');
 if(node.textContent===text)return;
 if(!text){node.textContent='';return}
 const parts=[];
 for(const token of text.split(/(\d+(?:[.\/:]\d+)*(?:℃|時台|時|分|件|%|mm|日|年|月)?|京セラドーム大阪|大阪城ホール|大阪タクシーセンター|タクシー|JPN TAXI|[\s　]+)/g)){
   if(!token)continue;
   if(/^\d|^\s|^(京セラドーム大阪|大阪城ホール|大阪タクシーセンター|タクシー|JPN TAXI)$/.test(token)){
     parts.push(token);continue
   }
   const chunks=words?Array.from(words.segment(token),x=>x.segment):
     token.match(/[ァ-ヺー]+|[一-龠々]{1,4}|[a-zA-Z]+|[ぁ-ん]{1,3}|./gu)||[];
   for(const s of chunks){
     if(parts.length&&(/^(?:[。、！？…･・♫♬♪ー」）】]+|です|ます|やで|やな|やに|って|まで|から|だけ|を|は|と|の|や|に|が|で|も|ね|な|か|よ|へ|だ)$/.test(s)||/[（「【]$/.test(parts.at(-1))))parts[parts.length-1]+=s;
     else parts.push(s)
   }
 }
 node.replaceChildren(...parts.map(s=>{
   const span=document.createElement('span');
   span.textContent=s;return span
 }))
}

// One small aside on a later shot. Keep the usual catchphrase on the first
// shot and leave the notice, times, emergency text and shared speech intact.
const beats={
 fight:['空振りや！','反射神経やで','襟、直しとこ','効いたやろ？','風圧じゃ！','髪が命ずら','眼鏡は無事！'],
 odd:['油さしてや','開いたん！？','ギャップやろ','充電切れやに','曲がるぞい','磨きすぎた','全自動です'],
 pose:['釣り銭波！','忍法、空車！','首、つった','気合い十分！','そこじゃ！','行灯に誓う','ここで切り札'],
 play:['着地どこ？','お玉やった','腰が先や！','にゃんやに','綱、放して！','愛でっせ！','風、強すぎ！'],
 take:[,,,,,,'お待たせ！']
};
function bulletin(host,settings,toGarden){
 const root=document.createElement('section');
 root.className='air';root.setAttribute('aria-label','大阪タクシー通信');
 root.innerHTML=`
   <div class="air-cast">
     <div class="air-stage" aria-hidden="true"></div>
     <div class="air-fx"></div>
     <div class="air-name"><span></span><small></small></div>
     <div class="air-wait" role="status" hidden></div>
   </div>
   <div class="air-panel">
     <div class="air-channel"><i aria-hidden="true"></i><span></span></div>
     <strong></strong><small></small><div class="air-note"></div><p></p>
   </div>
   <button type="button" class="air-more" aria-label="通知の詳細と表示切替" aria-haspopup="dialog">詳細</button>
   <button type="button" class="air-next" aria-label="次の通知"></button>
   <button type="button" class="air-start" hidden>動画を再生</button>
   <div class="air-time"></div>
   <dialog aria-label="通知の詳細と映像"><div class="air-detail"><b></b><h3></h3><span></span><p></p>
     <div class="air-speech"></div>
     <a rel="noopener noreferrer" target="_blank" hidden>出典を開く ↗</a>
     <button type="button" class="air-films" hidden>▶ 7人の映像</button>
     <button type="button" class="air-stop"></button>
     <button type="button" class="air-old">前の箱庭に戻す</button>
     <span class="air-choice" role="status">メンバー限定の動画を自動再生します。</span>
     <button type="button" class="air-close">閉じる</button></div></dialog>
   <div class="air-lock" hidden>移動中は演出を休止します</div>`;
 host.replaceChildren(root);
 host.classList.add('tn-air');
 const $=s=>root.querySelector(s),screen=$('.air-stage'),dialog=$('dialog'),panel=$('.air-panel');
 const drive=w.TNDriveLog?.open(),next=desk.director(),motion=w.matchMedia('(prefers-reduced-motion: reduce)');
 const moving=()=>!!drive?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
 let dead=false,away=false,paused=false,held=false,hidden=false,card,scene,stage,evDue=0,started=0;
 let progress,changed=true,beat='',optIn=false,reel,reasonNow='',retryOnline=false;
 const current=()=>!dead&&settings.current();
 const visible=()=>current()&&!document.hidden&&!hidden&&!paused&&!moving()&&
   !Array.from(document.querySelectorAll('dialog[open],.modal:not([hidden])')).some(el=>
     el!==dialog&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
 const awake=()=>!away&&!dialog.open&&visible();
 const animate=()=>!held&&(optIn||!motion.matches&&!navigator.connection?.saveData);
 const start=$('.air-start'),wait=$('.air-wait');
 function hint(reason){
   reasonNow=reason;
   const button={tap:'動画を再生',retry:'もう一度再生',failed:'動画を再取得',limited:'動画を再生'}[reason];
   const line={loading:'動画を読み込み中…',unavailable:'動画を取得できません。再読み込みしてください',denied:'動画の閲覧権限を確認できません',unsupported:'このブラウザでは動画を再生できません',hold:'自動送りを停止中',paused:'動画は一時停止中です'}[reason];
   start.hidden=!button;wait.hidden=!line;
   if(button)start.textContent=button;
   if(line)wait.textContent=line
 }
 function stop(){
   stage?.stop();progress?.cancel();progress=null;
   root.removeAttribute('data-playing');hint('')
 }
 const film=w.TNAirFilm?.mount(settings,root,(key,error)=>{
   if(!dead)(reel?.visible?reel:stage)?.refresh(key,error)
 });
 reel=w.TNAirReel?.create(dialog,film,visible);
 $('.air-films').onclick=()=>{if(card&&visible())reel?.show(card.id)};
 if(!film)$('.air-choice').textContent='動画を取得できません。';
 start.onclick=()=>{
   if(!awake()||held||start.hidden)return;
   if(!animate()){optIn=true;tick();return}
   // Stay in the tap handler so Safari can play the already verified clip.
   stage?.retry()
 };
 function play(now){
   if(!animate()){stop();hint(held?'hold':'limited');return}
   if(!stage)stage=w.TNAirStage?.create?.(screen,(on,tag,reason)=>{
     const shown=on&&awake()&&animate();
     hint(shown?'':reason);
     root.toggleAttribute('data-playing',shown);
     beat=shown&&card&&!card.urgent&&!['road','warn'].includes(card.kind)&&Date.now()-started>=4800
       ?beats[tag]?.[card.id]||'':'';
     if(card)write($('.air-fx'),beat||card.fx)
   },film,()=>awake()&&animate());
   if(!stage)hint('unavailable');
   stage?.play(scene);
   if(!progress){
     const duration=card.urgent?13000:10500;
     progress=$('.air-time').animate?.([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],
       {duration,fill:'forwards'});
     if(progress)progress.currentTime=Math.max(0,now-started)
   }
 }
 function show(c,now){
   const same=card?.kind==='event'&&c.kind==='event'&&card.at===c.at&&card.id===c.id;
   card=c;
   if(!same){scene=c;started=now;progress?.cancel();progress=null}
   $('.air-name span').textContent=c.name;$('.air-name small').textContent=c.num||'';
   $('.air-name small').hidden=!c.num;
   write($('.air-channel span'),c.label);
   write($('.air-fx'),c.fx);
   write($('.air-panel strong'),c.title);
   write($('.air-panel small'),c.meta);
   write($('.air-note'),c.note);
   root.dataset.kind=c.kind;root.toggleAttribute('data-urgent',!!c.urgent);
   changed=true
 }
 function fit(){
   // When a feed supplies an entire paragraph as a title, show a lead-in
   // ending on a word boundary. 詳細 always opens the unabridged text.
   const headline=$('.air-panel strong'),note=$('.air-note'),quote=$('.air-panel p');
   const fields=[note,headline,quote];
   for(const field of fields){
     for(const child of field.children)child.hidden=false;
     field.removeAttribute('data-continued')
   }
   root.removeAttribute('data-fit');
   const available=panel.clientHeight;
   if(!available)return;
   const fits=()=>panel.scrollHeight<=available+1;
   if(!fits())root.dataset.fit='tight';
   for(const field of fields){
     if(fits())break;
     const nodes=field.children,n=nodes.length;
     if(!n||field.clientHeight<parseFloat(getComputedStyle(field).lineHeight)*1.5)continue;
     if(n===1){
       if(field.clientHeight>available/2){
         nodes[0].hidden=true;
         field.setAttribute('data-continued','all')
       }
       continue
     }
     field.setAttribute('data-continued','');
     let lo=1,hi=n-1;
     const showTo=end=>{for(let i=0;i<n;i++)nodes[i].hidden=i>=end};
     while(lo<hi){
       const mid=Math.ceil((lo+hi)/2);
       showTo(mid);
       if(fits())lo=mid;else hi=mid-1
     }
     showTo(lo)
     if(!fits()&&field.clientHeight>available/2){
       showTo(0);field.setAttribute('data-continued','all')
     }
   }
   if(!fits())root.dataset.fit='short';
   changed=false
 }
 function tick(manual=false){
   if(dead)return;
   const lock=moving();
   $('.air-lock').hidden=!lock;
   $('.air-next').disabled=$('.air-more').disabled=lock;
   root.hidden=!current();
   if((lock||root.hidden)&&dialog.open)dialog.close();
   if(!awake()){
     stop();
     if(dialog.open)reel?.update();
     else if(!lock&&!root.hidden)hint('paused');
     return
   }
   const now=Date.now();
   if(now>=evDue){
     evDue=now+300000;
     try{w.TNTownRadio?.refresh(now)}catch{}
     desk.refresh(now).catch(()=>{})
   }
   const c=next(now,manual,held);
   if(c)show(c,now);
   if(!card)return;
   // Shared face text can arrive after the first notification has mounted.
   const fx=desk.face?.(card.id);
   if(fx&&fx!==card.fx){card={...card,fx};write($('.air-fx'),beat||fx)}
   const text=card.aside&&(!animate()||now-started<5200)?card.aside:card.line;
   if($('.air-panel p').textContent!==text){write($('.air-panel p'),text);changed=true}
   if(changed)fit();
   play(now)
   if(retryOnline&&reasonNow==='failed'&&animate()){retryOnline=false;stage?.retry()}
 }
 $('.air-next').onclick=()=>tick(true);
 $('.air-close').onclick=()=>dialog.close();
 $('.air-old').onclick=()=>{if(current()&&!moving()){dialog.close();toGarden()}};
 $('.air-stop').onclick=()=>{
   held=!held;root.toggleAttribute('data-hold',held);dialog.close();
   tick(!held)
 };
 $('.air-more').onclick=()=>{
   if(!awake()||!card)return;
   $('dialog b').textContent=card.label;
   $('dialog h3').textContent=card.title||card.name;
   $('dialog span').textContent=card.meta;
   $('dialog p').textContent=[...new Set([card.note,card.detail].filter(x=>x&&x!==card.meta))].join('\n');
   $('.air-speech').textContent=[card.name,card.num].filter(Boolean).join('　')+'\n'+
     [...new Set([card.fx,beat,card.aside,card.line].filter(Boolean))].map(t=>'「'+t+'」').join('\n');
   const link=$('dialog a');
   link.hidden=true;link.removeAttribute('href');
   if(card.url&&/^https:\/\//.test(card.url)){link.href=card.url;link.hidden=false}
   $('.air-stop').textContent=held?'自動送りを再開':'自動送りを止める';
   dialog.showModal();stop()
 };
 dialog.onclose=()=>{reel?.close();if(current())tick()};
 const visibility=()=>tick(),leave=()=>{hidden=true;stop();reel?.update()},enter=()=>{hidden=false;tick()};
 const online=()=>{retryOnline=reasonNow==='failed';tick()};
 const limitChanged=()=>{optIn=false;tick()};
 const observer=new MutationObserver(visibility);
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const unsub=drive?.subscribe(visibility);
 const io=w.IntersectionObserver&&new IntersectionObserver(entries=>{
   away=!entries.at(-1).isIntersecting;tick()
 });
 const resize=w.ResizeObserver&&new ResizeObserver(()=>{if(awake()&&card)fit()});
 io?.observe(host);resize?.observe(host);
 motion.addEventListener?.('change',limitChanged);
 navigator.connection?.addEventListener?.('change',limitChanged);
 document.addEventListener('visibilitychange',visibility);
 w.addEventListener('pageshow',enter);w.addEventListener('pagehide',leave);
 w.addEventListener('online',online);
 const timer=setInterval(visibility,1000);
 tick();
 return {update:visibility,setPaused(v){paused=!!v;tick()},destroy(){
   dead=true;stop();reel?.close();film?.destroy();
   clearInterval(timer);unsub?.();drive?.disconnect();observer.disconnect();io?.disconnect();resize?.disconnect();
   motion.removeEventListener?.('change',limitChanged);
   navigator.connection?.removeEventListener?.('change',limitChanged);
   document.removeEventListener('visibilitychange',visibility);
   w.removeEventListener('pageshow',enter);w.removeEventListener('pagehide',leave);
   w.removeEventListener('online',online);
   if(dialog.open)dialog.close();
   root.remove();host.classList.remove('tn-air')
 }}
}
function mount(host,settings){
 if(!settings?.key||!settings.current||document.documentElement.dataset.town!=='main')return game.mount(host,settings);
 const preference=settings.key+'/dashboard-v1';
 let old=false,active,restore,dead=false;
 try{old=localStorage.getItem(preference)==='garden'}catch{}
 function clear(){active?.destroy();restore?.remove();active=restore=null}
 function switchTo(garden){
   if(dead||!settings.current())return;
   clear();
   if(garden){
     active=game.mount(host,settings);
     restore=document.createElement('button');restore.type='button';restore.className='air-restore';
     restore.textContent='通知画面に戻す';restore.onclick=()=>switchTo(false);
     host.after(restore)
   }else active=bulletin(host,settings,()=>switchTo(true));
   if(old!==garden){old=garden;try{localStorage.setItem(preference,garden?'garden':'air')}catch{}}
 }
 switchTo(old);
 return {update(){active?.update?.()},setPaused(v){active?.setPaused?.(v)},destroy(){dead=true;clear()}}
}
w.TNFreeDrive={...game,mount};
})(window);
