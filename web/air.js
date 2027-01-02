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
   <div class="air-window">
     <div class="air-stage" aria-hidden="true"></div>
     <button type="button" class="air-hit" aria-label="停車中に顔の左か右をタップ。20回で1分休憩" disabled></button>
     <span class="air-hits" aria-hidden="true" hidden></span>
   </div>
   <div class="air-cover">
     <span class="air-wait" role="status"></span>
     <button type="button" class="air-retry" hidden>映像を再読込</button>
   </div>
   <label class="air-picker"><span aria-hidden="true">ナビ</span>
     <select class="air-person" aria-label="ナビゲーターの切り替え"></select>
   </label>
   <label class="air-picker air-mode-row"><span aria-hidden="true">顔</span>
     <select class="air-mode" aria-label="顔のモードと表示">
       <option value="real">リアル</option><option value="ink">2次元</option>
       <option value="alt">異性化</option><option value="off">非表示</option>
     </select>
   </label>
 </div>
 <div class="air-panel">
   <div class="air-head">
     <div class="air-channel"></div>
     <button type="button" class="air-restore-face" hidden>顔を表示</button>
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
     <button type="button" class="air-more" aria-haspopup="dialog">詳細・音声</button>
     <button type="button" class="air-next" aria-label="次の案内">次へ <span aria-hidden="true">›</span></button>
   </div>
 </div>
 <div class="air-bench" role="status" hidden>
   <b>殴られ続けたので、ナビゲーションは中止します</b>
   <div>顔と音声は1分後に戻ります。<span aria-live="off" class="air-back"></span></div>
 </div>
 <div class="air-message" role="status" hidden></div>
 <dialog aria-label="案内の詳細と音声設定">
   <div class="air-detail">
     <div class="air-bar"><b></b><button type="button" class="air-close">閉じる</button></div>
     <h3></h3><p></p><a rel="noopener noreferrer" target="_blank" hidden>発表元を開く ↗</a><div class="air-traffic" hidden></div>
     <h4>音声案内</h4>
     <div class="air-two">
       <button type="button" class="air-test">音量を確認</button>
       <button type="button" class="air-listen">この案内を試聴</button>
     </div>
     <label>読み上げ方法<select class="air-source"><option value="auto">自動（端末の日本語優先）</option><option value="short">録音の短い案内</option></select></label>
     <label>日本語の声<select class="air-voice"></select></label>
     <div class="air-two">
       <label>声の高さ<select class="air-tone"><option value="auto">ナビ別</option><option value="low">低め</option><option value="standard">標準</option><option value="bright">高め</option></select></label>
       <label>話す速さ<select class="air-speed"><option value="slow">ゆっくり</option><option value="standard">標準</option><option value="fast">速め</option></select></label>
     </div>
     <small class="air-info"></small>
     <small>「音量を確認」で「ナビを始めます」と流れます。試聴しても音声のオン・オフは変わりません。</small>
     <small>音が聞こえないときは、停車中に「音量を確認」を押して音量を上げ、Bluetoothの出力先をご確認ください。</small>
     <h4>ナビの顔</h4>
     <label>表示とモード<select class="air-face-option"></select></label>
     <small>停車中に顔の左か右をタップすると、その方向からパンチします。20回で顔と音声が1分休み、文字の案内は続きます。</small>
     <div class="air-two"><button type="button" class="air-stop"></button>
       <button type="button" class="air-old">前の箱庭に戻す</button></div>
   </div>
 </dialog>`;
 host.replaceChildren(root);host.classList.add('tn-air');
 const $=s=>root.querySelector(s),dialog=$('dialog'),person=$('.air-person'),sound=$('.air-sound');
 const voice=$('.air-voice'),tone=$('.air-tone'),speed=$('.air-speed'),info=$('.air-info');
 const wait=$('.air-wait'),retry=$('.air-retry'),message=$('.air-message'),listen=$('.air-listen');
 const api=w.TNAirRadio,members=api?.members||[],preference=settings.key+'/air-nav-v1';
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(preference))||{}}catch{}
 const source=$('.air-source'),mode=$('.air-mode'),faceOption=$('.air-face-option');
 const reveal=$('.air-restore-face'),hit=$('.air-hit'),test=$('.air-test');
 const validStyle=v=>['real','ink','alt'].includes(v);
 let style=validStyle(saved.style)?saved.style:'real',face=saved.face!==false;
 mode.value=face?style:'off';faceOption.innerHTML=mode.innerHTML;faceOption.value=mode.value;
 source.value=saved.source==='short'?'short':'auto';
 const member=()=>members.find(m=>m.key===person.value)||members[0];
 for(const m of members)person.add(new Option(m.name,m.key));
 if(members.some(m=>m.key===saved.person))person.value=saved.person;
 if([...tone.options].some(x=>x.value===saved.tone))tone.value=saved.tone;
 speed.value=['slow','fast'].includes(saved.speed)?saved.speed:'standard';
 let preferred=typeof saved.voice==='string'?saved.voice:'auto',soundOn=saved.sound===true;
 function save(){
   try{localStorage.setItem(preference,JSON.stringify({person:person.value,sound:soundOn,
     voice:preferred,tone:tone.value,speed:speed.value,style,face,source:source.value}))}catch{}
 }
 const drive=w.TNDriveLog?.open(),next=desk.director();
 const moving=()=>!!drive?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
 let dead=false,away=false,paused=false,held=false,hidden=false,card,evDue=0;
 let intermission,radio,voicebox,reason='',active=false,sampling=false,started=false,mutedByDevice=false;
 const recording=w.TNAirShort?.create();
 let resting=false,shortTest=false,modalCard=null,guideKey='';
 const current=()=>!dead&&settings.current();
 // Movement restricts games and manual settings, never the passive briefing.
 const visible=()=>current()&&!document.hidden&&!hidden&&!paused&&
   !Array.from(document.querySelectorAll('dialog[open],.modal:not([hidden])')).some(el=>
     el!==dialog&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
 const awake=()=>!away&&!dialog.open&&visible();
 function showFilm(state){
   if(!current())return;
   reason=state;hit.disabled=!intermission||state!=='ready'||resting||!face||moving();
   root.toggleAttribute('data-playing',state==='ready');
   wait.textContent=({loading:'映像を読込中…',preparing:'ナビを準備中…',failed:'映像を読み込めません',
     denied:'メンバー認証を確認してください',unavailable:'映像を利用できません'})[state]||'';
   retry.hidden=state!=='failed';
 }
 const film=w.TNAirFilm?.mount(settings,root,(key,error)=>radio?.refresh(key,error));
 radio=api?.create($('.air-stage'),film,showFilm,current);
 if(!radio)showFilm('unavailable');
 function faceLayout(){
   root.toggleAttribute('data-faceless',!face);
   reveal.hidden=face||resting;
   mode.value=face?style:'off';faceOption.value=mode.value;
   radio?.style(style);
   if(resting||!face)radio?.pause(true);
   else if(awake()) {radio?.select(person.value);radio?.pause(false)}
 }
 function changeFace(v){
   if(!current()||moving())return;
   face=v!=='off';if(validStyle(v))style=v;
   faceLayout();save();tick()
 }
 mode.onchange=()=>changeFace(mode.value);
 faceOption.onchange=()=>changeFace(faceOption.value);
 reveal.onclick=()=>changeFace(style);
 retry.onclick=()=>{if(awake())radio?.retry()};
 function listVoices(){
   const list=voicebox?.voices()||[];
   voice.replaceChildren(new Option('ナビ別に自動選択','auto'));
   for(const v of list)voice.add(new Option(v.name,v.voiceURI));
   voice.value=list.some(v=>v.voiceURI===preferred)?preferred:'auto';
   const useShort=source.value==='short';
   voice.disabled=tone.disabled=speed.disabled=useShort;
   info.textContent=useShort?'録音では案内の種類を短くお伝えします。日時や場所は画面で確認できます。':
     list.length?'端末の日本語音声 '+list.length+'種類。読み上げが始まらないときは、録音に切り替えます。':
     '端末の日本語音声を確認できないときは、録音で案内の種類をお伝えします。';
 }
 function controls(){
   sound.setAttribute('aria-pressed',String(soundOn&&!mutedByDevice&&!resting));
   $('.air-sound span').textContent=resting?'休憩中':mutedByDevice?'音声を再開':soundOn?'音声 ON':'音声 OFF';
   listen.disabled=test.disabled=resting;
   listen.textContent=sampling&&!shortTest?'試聴を止める':'この案内を試聴';
   test.textContent=shortTest?'確認を止める':'音量を確認'
 }
 function mute(){
   voicebox?.stop();recording?.stop();sampling=shortTest=false;radio?.speak(false);controls()
 }
 function finished(success=true){
   if(success&&sampling&&soundOn){mutedByDevice=false;message.hidden=true}
   sampling=shortTest=false;controls();radio?.speak(awake()&&!resting)
 }
 function recordingFailed(){
   const tip='音声を開始できません。停車中に右上の「音声を再開」をタップしてください。';
   if(sampling)info.textContent='録音が再生できません。通信と音量、出力先を確認してください。';
   else{message.textContent=tip;message.hidden=false;mutedByDevice=true}
   finished(false)
 }
 function brief(isTest=false){
   if(resting||!current()||!(sampling?dialog.open&&visible():awake()))return;
   if(!recording)return recordingFailed();
   const c=sampling?modalCard:card;
   const kind=isTest?'on':c?.guide?.startsWith('sumiyoshi-2027-')?'sumiyoshi':c?.kind||'status';
   if(!sampling)radio?.speak(true);
   recording.play(kind,finished,recordingFailed)
 }
 function problem(){
   if(resting||!current())return;
   const hint='端末の読み上げを開始できないため、短い録音で案内します。';
   if(sampling)info.textContent=hint;
   else{message.textContent=hint;message.hidden=false}
   brief()
 }
 voicebox=w.TNAirVoice?.create({
   start(){if(!sampling){radio?.speak(true);message.hidden=true}},
   boundary(){if(!sampling)radio?.boundary()},
   end:finished,fail:problem,changed:listVoices
 });
 function announce(preview=false){
   const c=preview?modalCard:card;
   if(resting||!current()||!c?.speech||!(preview?dialog.open&&visible():awake()))return;
   recording?.stop();sampling=preview;shortTest=false;controls();
   if(source.value==='short'){voicebox?.stop();return brief()}
   if(!voicebox)return problem();
   voicebox.say(c.speech,member()?.index||0,{voice:preferred,tone:tone.value,speed:speed.value})
 }
 function narrate(){
   if(resting)return mute();
   if(!soundOn||mutedByDevice){mute();radio?.speak(face)}
   else announce()
 }
 // A saved ON preference may precede the first allowed playback on a new page.
 // Respect OFF, manual pauses and explicit controls; retry a blocked cue only
 // from a real interaction, never from GPS updates or the carousel timer.
 let prime=true;
 function prepareAudio(){
   recording?.unlock();prime=false;
 }
 function userGesture(event){
   if(!event.isTrusted||!soundOn||resting||!awake()||event.target.closest?.('button,select,input,a,textarea,[contenteditable]'))return;
   if(prime||mutedByDevice)prepareAudio();
   if(!mutedByDevice)return;
   mutedByDevice=false;message.hidden=true;narrate()
 }
 document.addEventListener('click',userGesture,true);
 document.addEventListener('touchend',userGesture,{capture:true,passive:true});
 listVoices();controls();
 sound.onclick=()=>{
   if(!awake()||resting)return;
   soundOn=!soundOn||mutedByDevice;mutedByDevice=false;
   if(soundOn)prepareAudio();
   message.hidden=true;save();narrate()
 };
 person.onchange=()=>{
   if(!awake()||resting||!member())return;
   if(soundOn)recording?.unlock();save();radio?.select(person.value);narrate()
 };
 for(const select of [voice,tone,speed,source])select.onchange=()=>{
   if(select===voice)preferred=voice.value;
   if(sampling)mute();if(select===source){if(soundOn&&!resting)recording?.unlock();mutedByDevice=false;listVoices();message.hidden=true}save()
 };
 listen.onclick=()=>{
   if(sampling&&!shortTest)return mute();
   mute();recording?.unlock();listVoices();announce(true)
 };
 test.onclick=()=>{
   if(resting||!dialog.open||!visible())return;
   if(shortTest)return mute();
   mute();recording?.unlock();sampling=shortTest=true;controls();brief(true)
 };
 function show(c){
   const same=card&&card.kind===c.kind&&card.title===c.title&&
      card.meta===c.meta&&card.urgent===c.urgent;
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
   intermission?.sync();
   const lock=moving();
   hit.disabled=!intermission||lock||resting||!face||reason!=='ready';
   mode.disabled=person.disabled=reveal.disabled=$('.air-next').disabled=$('.air-more').disabled=retry.disabled=lock;
   sound.disabled=resting;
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
   const c=next(now,manual,held||!!voicebox?.busy||!!recording?.busy);
   const changed=c&&show(c);
   const map=w.TNRoadGuide, list=map?.cards(now)||[];
   const failed=!!w.TNRoad51?.failed;
   const selected=list.find(x=>x.guide===card?.guide&&x.from===card.from)||list[0];
   const nextMap=JSON.stringify([list, selected?.guide, selected?.from, failed]);
   if(guideKey!==nextMap){
     guideKey=nextMap;map?.mount(root,list,selected,openDetails,failed)
   }
   for(const b of root.querySelectorAll('.rg-preview,.rg-other'))b.disabled=lock;
   if(!started){started=true;faceLayout()}
   radio?.pause(!face||resting);
   if(!active&&!resting&&face)radio?.speak(true);
   if(card&&(manual||changed||!active))narrate();
   active=true
 }
 intermission=w.TNAirBreak?.attach(root,settings.key,()=>awake()&&!moving()&&face&&!resting,seconds=>{
   const was=resting;
   resting=seconds>0;
   if(resting){mute();message.hidden=true}
   if(was&&!resting){active=false;mutedByDevice=false}
   faceLayout();controls()
 },()=>tick());
 $('.air-next').onclick=()=>{if(soundOn&&!resting)recording?.unlock();tick(true)};
 $('.air-close').onclick=()=>{if(soundOn&&!resting)recording?.unlock();dialog.close()};
 $('.air-old').onclick=()=>{if(current()&&!moving()){dialog.close();toGarden()}};
 $('.air-stop').onclick=()=>{
   held=!held;root.toggleAttribute('data-hold',held);dialog.close()
 };
 $('.air-more').onclick=()=>openDetails(card);
 function openDetails(card){
   if(!awake()||moving()||!card)return;
   modalCard=card;
   $('dialog b').textContent=card.label;
   $('dialog h3').textContent=card.title;
   $('dialog p').textContent=card.detail||[card.meta,card.note,card.line].filter(Boolean).join('。');
   const link=$('dialog a');
   link.hidden=true;link.removeAttribute('href');
   if(card.url!==card.original&&card.url&&/^https:\/\//.test(card.url)){link.href=card.url;link.hidden=false}
   const traffic=$('.air-traffic');
   traffic.replaceChildren();
   w.TNRoadGuide?.detail(traffic,card);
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
 dialog.onclose=()=>{modalCard=null;if(current()){mute();tick()}};
 const visibility=()=>tick(),leave=()=>{hidden=true;prime=true;suspend()},enter=()=>{hidden=false;tick()};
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
 w.addEventListener('online',online);w.addEventListener('tn-road51',visibility);
 const timer=setInterval(visibility,1000);
 tick();
 return {update:visibility,setPaused(v){paused=!!v;tick()},destroy(){
   dead=true;intermission?.destroy();recording?.destroy();voicebox?.destroy();radio?.destroy();film?.destroy();
   clearInterval(timer);unsub?.();drive?.disconnect();observer.disconnect();io?.disconnect();
   document.removeEventListener('visibilitychange',visibility);
   document.removeEventListener('click',userGesture,true);
   document.removeEventListener('touchend',userGesture,true);
   w.removeEventListener('pageshow',enter);w.removeEventListener('pagehide',leave);
   w.removeEventListener('online',online);w.removeEventListener('tn-road51',visibility);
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
     restore.textContent='乗務ナビに戻す';restore.onclick=()=>switchTo(false);
     host.after(restore)
   }else active=bulletin(host,settings,()=>switchTo(true));
   if(old!==garden){old=garden;try{localStorage.setItem(preference,garden?'garden':'air')}catch{}}
 }
 switchTo(old);
 return {update(){active?.update?.()},setPaused(v){active?.setPaused?.(v)},destroy(){dead=true;clear()}}
}
w.TNFreeDrive={...game,mount};
})(window);
