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

function bulletin(host,settings,toGarden){
 const root=document.createElement('section');
 root.className='air';root.setAttribute('aria-label','乗務ナビ');
 root.innerHTML=`
 <div class="air-cast">
   <div class="air-stage" aria-hidden="true"></div>
   <div class="air-cover">
     <span class="air-wait" role="status"></span>
     <button type="button" class="air-retry" hidden>映像を再読込</button>
   </div>
   <label class="air-picker"><span aria-hidden="true">ナビ</span>
     <select class="air-person" aria-label="ナビゲーターの切り替え"></select>
   </label>
 </div>
 <div class="air-panel">
   <div class="air-head">
     <div class="air-channel"></div>
     <button type="button" class="air-sound" aria-pressed="false" aria-label="音声読み上げ">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="air-mute" d="m17 10 4 4m-4 0 4-4"/>
        <path class="air-wave" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
       </svg><span>音声 OFF</span>
     </button>
   </div>
   <div class="air-body">
     <strong></strong><div class="air-meta"></div><div class="air-note"></div><div class="air-line"></div>
   </div>
   <div class="air-actions">
     <button type="button" class="air-more" aria-haspopup="dialog">詳細・音声設定</button>
     <button type="button" class="air-next" aria-label="次のお知らせ">次へ <span aria-hidden="true">›</span></button>
   </div>
 </div>
 <div class="air-message" role="status" hidden></div>
 <dialog aria-label="お知らせの詳細と音声設定">
   <div class="air-detail">
     <div class="air-bar"><b></b><button type="button" class="air-close">閉じる</button></div>
     <h3></h3><p></p><a rel="noopener noreferrer" target="_blank" hidden>発表元を開く ↗</a><div class="air-traffic" hidden></div>
     <h4>読み上げの設定</h4>
     <label>日本語の声<select class="air-voice"></select></label>
     <div class="air-two">
       <label>声の高さ<select class="air-tone"><option value="auto">ナビ別</option><option value="low">低め</option><option value="standard">標準</option><option value="bright">高め</option></select></label>
       <label>話す速さ<select class="air-speed"><option value="slow">ゆっくり</option><option value="standard">標準</option><option value="fast">速め</option></select></label>
     </div>
     <small class="air-info"></small>
     <button type="button" class="air-listen">この案内を試聴</button>
     <div class="air-two"><button type="button" class="air-stop"></button>
       <button type="button" class="air-old">前の箱庭に戻す</button></div>
   </div>
 </dialog>
 <div class="air-lock" hidden>移動中はナビを休止します</div>`;
 host.replaceChildren(root);host.classList.add('tn-air');
 const $=s=>root.querySelector(s),dialog=$('dialog'),person=$('.air-person'),sound=$('.air-sound');
 const voice=$('.air-voice'),tone=$('.air-tone'),speed=$('.air-speed'),info=$('.air-info');
 const wait=$('.air-wait'),retry=$('.air-retry'),message=$('.air-message'),listen=$('.air-listen');
 const api=w.TNAirRadio,members=api?.members||[],preference=settings.key+'/air-nav-v1';
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(preference))||{}}catch{}
 const member=()=>members.find(m=>m.key===person.value)||members[0];
 for(const m of members)person.add(new Option(m.name,m.key));
 if(members.some(m=>m.key===saved.person))person.value=saved.person;
 if([...tone.options].some(x=>x.value===saved.tone))tone.value=saved.tone;
 speed.value=['slow','fast'].includes(saved.speed)?saved.speed:'standard';
 let preferred=typeof saved.voice==='string'?saved.voice:'auto',soundOn=saved.sound===true;
 function save(){
   try{localStorage.setItem(preference,JSON.stringify({person:person.value,sound:soundOn,
     voice:preferred,tone:tone.value,speed:speed.value}))}catch{}
 }
 const drive=w.TNDriveLog?.open(),next=desk.director();
 const moving=()=>!!drive?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
 let dead=false,away=false,paused=false,held=false,hidden=false,card,evDue=0;
 let radio,voicebox,reason='',active=false,sampling=false,started=false,mutedByDevice=false;
 const current=()=>!dead&&settings.current();
 const visible=()=>current()&&!document.hidden&&!hidden&&!paused&&!moving()&&
   !Array.from(document.querySelectorAll('dialog[open],.modal:not([hidden])')).some(el=>
     el!==dialog&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
 const awake=()=>!away&&!dialog.open&&visible();
 function showFilm(state){
   if(!current())return;
   reason=state;
   root.toggleAttribute('data-playing',state==='ready');
   wait.textContent=({loading:'映像を読込中…',preparing:'ナビを準備中…',failed:'映像を読み込めません',
     denied:'メンバー認証を確認してください',unavailable:'映像を利用できません'})[state]||'';
   retry.hidden=state!=='failed';
 }
 const film=w.TNAirFilm?.mount(settings,root,(key,error)=>radio?.refresh(key,error));
 radio=api?.create($('.air-stage'),film,showFilm,current);
 if(!radio)showFilm('unavailable');
 retry.onclick=()=>{if(awake())radio?.retry()};
 function listVoices(){
   const list=voicebox?.voices()||[];
   voice.replaceChildren(new Option('ナビ別に自動選択','auto'));
   for(const v of list)voice.add(new Option(v.name,v.voiceURI));
   voice.value=list.some(v=>v.voiceURI===preferred)?preferred:'auto';
   info.textContent=list.length?'端末の日本語音声 '+list.length+'種類。ナビ別に声の高さと速さが変わります。':
     '端末で使える日本語音声が見つかりません。時間をおいて試聴してください。';
 }
 function controls(){
   sound.setAttribute('aria-pressed',String(soundOn&&!mutedByDevice));
   $('.air-sound span').textContent='音声 '+(soundOn&&!mutedByDevice?'ON':'OFF');
   listen.textContent=sampling?'試聴を止める':'この案内を試聴'
 }
 function mute(){
   voicebox?.stop();sampling=false;radio?.speak(false);controls()
 }
 function problem(code){
   const hint=({missing:'端末の日本語音声が見つかりません。設定を確認し、音声をタップしてください。',
     unsupported:'このブラウザでは音声を利用できません。',
     blocked:'読み上げが止まりました。音声をタップして再開してください。'})[code];
   if(sampling){sampling=false;info.textContent=hint}
   else{
     message.textContent=hint;message.hidden=false;mutedByDevice=true;
     radio?.speak(true)
   }
   controls()
 }
 voicebox=w.TNAirVoice?.create({
   start(){if(!sampling)radio?.speak(true)},
   boundary(){if(!sampling)radio?.boundary()},
   end(){sampling=false;controls();radio?.speak(awake())},
   fail:problem,changed:listVoices
 });
 function announce(preview=false){
   if(!card||!current()||!card.speech||!(preview?dialog.open&&visible():awake()))return;
   sampling=preview;controls();
   if(!voicebox)return problem('unsupported');
   voicebox.say(card.speech,member()?.index||0,{voice:preferred,tone:tone.value,speed:speed.value})
 }
 function narrate(){
   if(!soundOn||mutedByDevice){mute();radio?.speak(true)}
   else announce()
 }
 listVoices();controls();
 sound.onclick=()=>{
   if(!awake())return;
   soundOn=!soundOn||mutedByDevice;mutedByDevice=false;
   message.hidden=true;save();narrate()
 };
 person.onchange=()=>{
   if(!awake()||!member())return;
   save();radio?.select(person.value);narrate()
 };
 for(const select of [voice,tone,speed])select.onchange=()=>{
   if(select===voice)preferred=voice.value;
   if(sampling)mute();save()
 };
 listen.onclick=()=>{if(sampling)mute();else{listVoices();announce(true)}};
 function show(c){
   const same=card&&card.kind===c.kind&&card.title===c.title&&
      (card.meta===c.meta||c.kind==='weather')&&card.urgent===c.urgent;
   card=c;
   for(const [selector,key] of [['.air-channel','label'],['.air-body strong','title'],
     ['.air-meta','meta'],['.air-note','note'],['.air-line','line']]){
     const node=$(selector);write(node,c[key]);node.hidden=!c[key]
   }
   root.dataset.kind=c.kind;root.toggleAttribute('data-urgent',!!c.urgent);
   return !same
 }
 function suspend(){
   active=false;mute();radio?.pause(true)
 }
 function tick(manual=false){
   if(dead)return;
   root.hidden=!current();
   const lock=moving();
   $('.air-lock').hidden=!lock;
   person.disabled=sound.disabled=$('.air-next').disabled=$('.air-more').disabled=retry.disabled=lock;
   if(dialog.open){
     if(lock||root.hidden)dialog.close();
     if(!visible())suspend();
     return
   }
   if(!awake()){if(active||voicebox?.busy)suspend();return}
   const now=Date.now();
   if(now>=evDue){
     evDue=now+300000;
     desk.refresh(now).catch(()=>{})
   }
   const c=next(now,manual,held||!!voicebox?.busy);
   const changed=c&&show(c);
   if(!started){started=true;radio?.select(person.value)}
   radio?.pause(false);
   if(!active)radio?.speak(true);
   if(card&&(manual||changed||!active))narrate();
   active=true
 }
 $('.air-next').onclick=()=>tick(true);
 $('.air-close').onclick=()=>dialog.close();
 $('.air-old').onclick=()=>{if(current()&&!moving()){dialog.close();toGarden()}};
 $('.air-stop').onclick=()=>{
   held=!held;root.toggleAttribute('data-hold',held);dialog.close()
 };
 $('.air-more').onclick=()=>{
   if(!awake()||!card)return;
   $('dialog b').textContent=card.label;
   $('dialog h3').textContent=card.title;
   $('dialog p').textContent=card.detail||[card.meta,card.note,card.line].filter(Boolean).join('。');
   const link=$('dialog a');
   link.hidden=true;link.removeAttribute('href');
   if(card.url&&/^https:\/\//.test(card.url)){link.href=card.url;link.hidden=false}
   const traffic=$('.air-traffic');
   traffic.replaceChildren();
   if(card.kind==='road'){
     for(const x of w.TNRoad51?.links||[]){
       if(!/^https:\/\/www\.(?:jartic\.or\.jp|hanshin-exp\.co\.jp)\//.test(x.url))continue;
       const a=document.createElement('a');a.href=x.url;a.rel='noopener noreferrer';a.target='_blank';
       a.textContent=x.title+' ↗';traffic.append(a)
     }
   }
   traffic.hidden=!traffic.childElementCount;
   $('.air-stop').textContent=held?'自動送りを再開':'自動送りを止める';
   suspend();listVoices();dialog.showModal();dialog.scrollTop=0
 };
 dialog.onclose=()=>{if(current()){mute();tick()}};
 const visibility=()=>tick(),leave=()=>{hidden=true;suspend()},enter=()=>{hidden=false;tick()};
 const online=()=>{evDue=0;tick();if(reason==='failed'&&awake())radio?.retry()};
 const observer=new MutationObserver(visibility);
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const unsub=drive?.subscribe(visibility);
 const io=w.IntersectionObserver&&new IntersectionObserver(entries=>{
   away=!entries.at(-1).isIntersecting;tick()
 });
 io?.observe(host);
 document.addEventListener('visibilitychange',visibility);
 w.addEventListener('pageshow',enter);w.addEventListener('pagehide',leave);
 w.addEventListener('online',online);
 const timer=setInterval(visibility,1000);
 tick();
 return {update:visibility,setPaused(v){paused=!!v;tick()},destroy(){
   dead=true;voicebox?.destroy();radio?.destroy();film?.destroy();
   clearInterval(timer);unsub?.();drive?.disconnect();observer.disconnect();io?.disconnect();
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
