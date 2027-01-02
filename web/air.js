// The bulletin wraps the original garden mount. Saves stay with that mount.
(function(w){
'use strict';
const game=w.TNFreeDrive,desk=w.TNAirDesk;
if(!game||!desk)return;

// One draw per page load, including when the garden remounts the dashboard.
// Persist only the remaining cast keys and the last draw, per profile.
const launches=new Map();
function drawNavigator(preference,members,again=false){
 const keys=members.map(m=>m.key);
 if(!keys.length)return;
 const previous=launches.get(preference);
 if(!again&&keys.includes(previous?.last))return previous.last;
 const key=preference+'/draw-v1';
 let bag=previous;
 if(!bag)try{bag=JSON.parse(localStorage.getItem(key))}catch{}
 const last=bag?.last;
 let left=bag?.left;
 if(!Array.isArray(left)||!left.length||!keys.includes(last)||
    new Set(left).size!==left.length||left.some(k=>!keys.includes(k)||k===last)){
   left=keys.slice();
 }
 // Every remaining navigator is equally likely. Avoid repeating at a cycle boundary.
 const pool=left.length>1?left.filter(k=>k!==last):left;
 const pick=pool[Math.floor(Math.random()*pool.length)];
 const next={last:pick,left:left.filter(k=>k!==pick)};
 launches.set(preference,next);
 try{localStorage.setItem(key,JSON.stringify(next))}catch{}
 return pick
}

// Keep times, proper names, particles and punctuation together on narrow screens.
const words=w.Intl?.Segmenter&&new Intl.Segmenter('ja',{granularity:'word'});
function write(node,value){
 const text=String(value||'');
 if(node.textContent===text)return;
 if(!text){node.textContent='';return}
 const parts=[];
 for(const token of text.split(/(\d+(?:[.\/:]\d+)*(?:℃|時台|時|分|件|%|mm|日|年|月)?|京セラドーム大阪|大阪城ホール|大阪タクシーセンター|タクシー|JPN TAXI|[\s　]+)/g)){
   if(!token)continue;
   // Keep venue names broken at middle dots instead of mid-word on phones.
   if(/^[ァ-ヺー]+(?:・[ァ-ヺー]+)+$/u.test(token)){
     parts.push(...token.match(/[ァ-ヺー]+・?/gu));continue
   }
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
 <div class="air-panel">
 <video class="air-interior" playsinline muted preload="auto" aria-hidden="true" tabindex="-1" disablepictureinpicture></video>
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
 </div>
 <div class="air-monitor">
   <div class="air-head">
     <div class="air-channel"></div>
     <button type="button" class="air-restore-face" hidden>顔を表示</button>
   </div>
   <div class="air-body">
     <strong></strong><div class="air-meta"></div><div class="air-note"></div><div class="air-line"></div>
   </div>
   <div class="air-actions">
     <button type="button" class="air-more" aria-haspopup="dialog">詳細・音声</button>
     <button type="button" class="air-next" aria-label="次の案内">次へ <span aria-hidden="true">›</span></button>
   </div>
 </div>
 <div class="air-console">
   <label class="air-picker"><span aria-hidden="true">ナビ</span>
     <select class="air-person" aria-label="ナビゲーターの切り替え"></select>
   </label>
   <label class="air-picker air-mode-row"><span aria-hidden="true">顔</span>
     <select class="air-mode" aria-label="イラストの男女と表示">
       <option value="male">男性</option><option value="female">女性</option>
       <option value="off">非表示</option>
     </select>
   </label>
     <button type="button" class="air-sound" aria-pressed="false" aria-label="音声読み上げ">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="air-mute" d="m17 10 4 4m-4 0 4-4"/>
        <path class="air-wave" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
       </svg><span>音声 OFF</span>
     </button>
 </div>
 </div>
 <div class="air-bench" role="status" hidden>
   <b>殴られ続けたので、ナビゲーションは中止します</b>
   <div>顔と音声は1分後に戻ります。<span aria-live="off" class="air-back"></span></div>
 </div>
 <div class="air-message" hidden><span class="air-tip" role="status"></span><button class="air-resume" type="button" hidden>音声を再開</button></div>
 <dialog aria-label="案内の詳細と音声設定">
   <div class="air-detail">
     <div class="air-bar"><b></b><button type="button" class="air-close">閉じる</button></div>
     <h3></h3><p></p><a rel="noopener noreferrer" target="_blank" hidden>発表元を開く ↗</a><div class="air-traffic" hidden></div>
     <h4>イラストと音声</h4>
     <small class="air-navigator-info"></small>
     <label>顔の表示<select class="air-face-option"></select></label>
     <button type="button" class="air-listen">この案内を試聴</button>
     <small class="air-info" role="status"></small>
     <label>日本語の声<select class="air-voice"></select></label>
     <small class="air-credit"></small>
     <div class="air-two">
       <label>声の高さ<select class="air-tone"><option value="auto">ナビ別</option><option value="low">低め</option><option value="standard">標準</option><option value="bright">高め</option></select></label>
       <label>話す速さ<select class="air-speed"><option value="slow">ゆっくり</option><option value="standard">標準</option><option value="fast">速め</option></select></label>
     </div>
     <small>試聴ではこの案内の詳細を読み上げます。音声のオン・オフは変わりません。聞こえない場合は音量とBluetoothの出力先をご確認ください。</small>
     <small>「端末内」は男女それぞれの合成音声に声の高さや響きを加えたものです。自動で合う声がない場合も、端末内の音声を使います。初回などに約27MBを取得します。</small>
     <small>停車中に顔の左か右をタップすると、その方向からパンチします。20回で顔と音声が1分休み、文字の案内は続きます。</small>
     <div class="air-two"><button type="button" class="air-stop"></button>
       <button type="button" class="air-old">前の箱庭に戻す</button></div>
   </div>
 </dialog>`;
 host.replaceChildren(root);host.classList.add('tn-air');
 const $=s=>root.querySelector(s),dialog=$('dialog'),person=$('.air-person'),sound=$('.air-sound');
 const voice=$('.air-voice'),tone=$('.air-tone'),speed=$('.air-speed'),info=$('.air-info');
 const wait=$('.air-wait'),retry=$('.air-retry'),message=$('.air-message'),listen=$('.air-listen');
 const messageText=$('.air-tip'),resume=$('.air-resume');
 const api=w.TNAirRadio,members=api?.members||[],preference=settings.key+'/air-nav-v1';
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(preference))||{}}catch{}
 const mode=$('.air-mode'),faceOption=$('.air-face-option');
 const reveal=$('.air-restore-face'),hit=$('.air-hit');
 const validStyle=v=>['male','female'].includes(v);
 let style=['alt','female'].includes(saved.style)?'female':'male',face=saved.face!==false;
 mode.value=face?style:'off';faceOption.innerHTML=mode.innerHTML;faceOption.value=mode.value;
 let choice=members.some(m=>m.key===saved.person)?saved.person:'random',selected;
 const member=()=>members.find(m=>m.key===selected);
 person.add(new Option('ランダム','random'));
 for(const m of members)person.add(new Option(m.name,m.key));
 function choose(value,again=false){
   choice=value;person.value=choice;
   selected=choice==='random'?drawNavigator(preference,members,again):choice;
   const guide=member();
   if(!guide)return;
   root.dataset.navigator=guide.key;
   const status=choice==='random'?'今回のナビは'+guide.name+'です。ランダムでは起動ごとに担当が交代し、7人が一巡するまで同じ人は選ばれません。':
     'ナビは'+guide.name+'に固定しています。';
   $('.air-navigator-info').textContent=status;
   person.setAttribute('aria-label','ナビゲーターの切り替え。現在の担当は'+guide.name);
 }
 choose(choice);
 if([...tone.options].some(x=>x.value===saved.tone))tone.value=saved.tone;
 speed.value=['slow','fast'].includes(saved.speed)?saved.speed:'standard';
 const preferenceFor=s=>typeof saved.byStyle?.[s]==='string'?saved.byStyle[s]:'auto';
 const byStyle={male:preferenceFor('male'),female:preferenceFor('female')};
 let soundOn=saved.sound===true;
 function save(){
   try{localStorage.setItem(preference,JSON.stringify({person:choice,sound:soundOn,
     byStyle,tone:tone.value,speed:speed.value,style,face}))}catch{}
 }
 const drive=w.TNDriveLog?.open(),next=desk.director();
 const moving=()=>!!drive?.moving||document.documentElement.matches('.tn-guiding,.tn-trip-open');
 let dead=false,away=false,paused=false,held=false,hidden=false,card,evDue=0;
 let intermission,radio,voicebox,reason='',active=false,sampling=false,started=false,mutedByDevice=false;
 let local,quest,request=null,resting=false,modalCard=null,guideKey='';
 const busy=()=>!!(voicebox?.busy||local?.busy||quest?.busy);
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
 // A member-only cabin plate uses the same verification and lifetime as
 // the cast but a separate loader so it never cancels a navigator change.
 const plate=$('.air-interior'),plateKey='d-duty-interior';
 const cabin=w.TNAirFilm?.mount(settings,root,(key,error)=>{
   if(error||key!==plateKey||!current())return;
   const media=cabin?.get(key);
   if(!media?.url)return;
   plate.muted=true;plate.playsInline=true;
   plate.onloadedmetadata=()=>{if(current())plate.currentTime=.1};
   plate.onloadeddata=()=>{if(current())plate.setAttribute('data-ready','')};
   plate.onseeked=plate.onloadeddata;
   plate.onerror=()=>plate.removeAttribute('data-ready');
   plate.src=media.url;plate.load()
 },Object.freeze({[plateKey]:'74d4f6631e3964a16229b2a27d7815ab2c490bb64602366bedabfcd6cad4b032'}));
 cabin?.get(plateKey);
 const film=w.TNAirFilm?.mount(settings,root,(key,error)=>radio?.refresh(key,error));
 radio=api?.create($('.air-stage'),film,showFilm,current);
 if(!radio)showFilm('unavailable');
 function faceLayout(){
   root.toggleAttribute('data-faceless',!face);
   reveal.hidden=face||resting;
   mode.value=face?style:'off';faceOption.value=mode.value;
   radio?.style(style);
   if(resting||!face)radio?.pause(true);
   else if(awake()) {radio?.select(selected);radio?.pause(false)}
 }
 function changeFace(v){
   if(!current()||moving())return;
   const changed=validStyle(v)&&v!==style;
   if(changed)mute();
   face=v!=='off';if(validStyle(v))style=v;
   if(changed&&soundOn&&!resting){
     prepareAudio();mutedByDevice=false;message.hidden=true
   }
   faceLayout();save();listVoices();controls();
   if(changed&&!dialog.open)active=false;
   tick()
 }
 mode.onchange=()=>changeFace(mode.value);
 faceOption.onchange=()=>changeFace(faceOption.value);
 reveal.onclick=()=>changeFace(style);
 retry.onclick=()=>{if(awake()){radio?.retry();if(!plate.hasAttribute('data-ready'))cabin?.retry(plateKey)}};
 const gender=()=>style==='female'?'女性':'男性';
 const describe=()=>voicebox?.describe?.(style,byStyle[style],member()?.index||0);
 function listVoices(){
   const match=describe(),matched=match&&!match.adjusted;
   const list=matched?voicebox.voices(style):[];
   voice.replaceChildren(new Option('自動・'+gender()+'の声','auto'));
   for(const v of list)voice.add(new Option(v.name,v.voiceURI));
   if(local){
     voice.add(new Option('端末内・標準（'+gender()+'）','local'));
     for(const v of w.TNAirLocal?.styles||[])voice.add(new Option('端末内・'+v.name,v.id));
   }
   if(quest)for(const v of w.TNAirQuest.styles)voice.add(new Option('VOICEVOX:'+v.name,v.id));
   voice.value=[...voice.options].some(o=>o.value===byStyle[style])?byStyle[style]:'auto';
   const external=quest&&w.TNAirQuest.find(voice.value);
   const credit=$('.air-credit');
   credit.textContent=quest?'VOICEVOXを選ぶと、発表元を確認した交通規制とイベントの案内文だけをTTS QUESTに送ります。乗務情報や現在地は送りません。通信できない時やその他の案内には端末の声を使います。':'';
   tone.disabled=!!external;
   if(external){
     const eligible=desk.publicSpeech?.(modalCard||card);
     info.textContent='VOICEVOX:'+external.name+' を選択中です。'+
       (eligible?'この案内を試聴できます。':'この案内は端末の声で読み上げます。');
     return
   }
   const detail=w.TNAirLocal?.find?.(voice.value)?.name||(matched&&voice.value!=='local'?match.name:'端末内・標準');
   info.textContent=gender()+'の声（'+detail+'）で読み上げます。'+(!face?'顔は非表示です。':'')
 }
 function controls(){
   sound.setAttribute('aria-pressed',String(soundOn&&!resting));
   $('.air-sound span').textContent=resting?'休憩中':mutedByDevice?'音声を切る':soundOn?'音声 ON':'音声 OFF';
   resume.hidden=!mutedByDevice||resting;
   listen.disabled=resting;
   listen.textContent=sampling?'試聴を止める':'この案内を試聴'
 }
 function mute(){
   request=null;quest?.stop();voicebox?.stop();local?.stop();sampling=false;radio?.speak(false);controls()
 }
 function finished(){
   if(!current()||!request)return;
   if(sampling&&soundOn)mutedByDevice=false;
   request=null;sampling=false;message.hidden=true;controls();radio?.speak(false)
 }
 function problem(why){
   if(!current()||!request)return;
   const tip=why==='blocked'?'音声を開始できません。停車中に「音声を再開」をタップしてください。':
     gender()+'の音声を準備できません。停車中に通信状況を確認し「音声を再開」をタップしてください。';
   if(sampling)info.textContent=gender()+'の声を再生できません。通信と音量を確認して「この案内を試聴」を押してください。';
   else{messageText.textContent=tip;message.hidden=false;mutedByDevice=true}
   mute()
 }
 function fallback(why){
   if(!request||!current())return;
   if(!local||request.local)return problem(why);
   request.local=true;
   local.say(request.text,request.index,request.prefs)
 }
 const callbacks={
   start(){
     if(!request||!current())return;
     if(sampling)info.textContent=(request.external?'VOICEVOX:'+request.external:
       request.backup?request.backup+'端末の声':gender()+'の声')+'でこの案内を試聴中です。';
     else{radio?.speak(face);message.hidden=true}
   },
   boundary(){if(!sampling&&request)radio?.boundary()},
   end(){const preview=sampling;finished();if(preview)listVoices()}
 };
 voicebox=w.TNAirVoice?.create({...callbacks,fail:fallback,changed:listVoices});
 quest=w.TNAirQuest?.create({...callbacks,fail(why){
   if(!request?.external||!current())return;
   request.external='';
   request.backup=why==='private'?'':why==='limited'?'利用制限中です。':'外部音声を利用できません。';
   request.prefs.voice='auto';
   if(!voicebox)return fallback(why);
   voicebox.say(request.text,request.index,request.prefs)
 }});
 local=w.TNAirLocal?.create({...callbacks,fail:problem,loading(){
   if(!request)return;
   const tip=gender()+'の音声を準備中です。初回などに約27MBを取得します。';
   if(sampling)info.textContent=tip;
   else{messageText.textContent=tip;message.hidden=false}
 }});
 function announce(preview=false){
   const c=preview?modalCard:card;
   if(resting||!current()||!(preview?dialog.open&&visible():awake()))return;
   const text=desk.speech?.(c)||c?.speech;
   if(!text)return mute();
   quest?.stop();
   if(local?.busy)local.stop();
   radio?.speak(false);sampling=preview;controls();
   const index=member()?.index||0;
   const prefs={style,strict:true,voice:byStyle[style],tone:tone.value,speed:speed.value};
   request={text,index,prefs};
   const external=quest&&w.TNAirQuest.find(prefs.voice);
   if(external){
     voicebox?.stop();
     request.external=external.name;
     if(preview)info.textContent='VOICEVOX:'+external.name+' の音声を準備中です。';
     return quest.say(c,external.id,prefs.speed)
   }
   // Never use a pitch-shifted opposite voice as a substitute for a missing one.
   if(!voicebox||prefs.voice==='local'||w.TNAirLocal?.find?.(prefs.voice)){
     voicebox?.stop();return fallback('missing')
   }
   voicebox.say(text,index,prefs)
 }
 function narrate(){
   if(resting)return mute();
   if(!soundOn||mutedByDevice){mute();radio?.speak(face&&!soundOn)}
   else announce()
 }
 // A saved ON preference may precede the first allowed playback on a new page.
 // Respect OFF, manual pauses and explicit controls; retry a blocked cue only
 // from a real interaction, never from GPS updates or the carousel timer.
 let prime=true;
 function prepareAudio(){
   if(w.TNAirQuest?.find(byStyle[style]))quest?.unlock();
   local?.unlock();prime=false;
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
   soundOn=!soundOn;mutedByDevice=false;
   if(soundOn)prepareAudio();
   message.hidden=true;save();narrate()
 };
 resume.onclick=()=>{
   if(!awake()||resting||!soundOn)return;
   prepareAudio();mutedByDevice=false;message.hidden=true;narrate()
 };
 person.onchange=()=>{
   if(!awake()||moving()||resting||!(person.value==='random'||members.some(m=>m.key===person.value))){
     person.value=choice;return
   }
   mute();choose(person.value,true);
   if(soundOn){prepareAudio();mutedByDevice=false;message.hidden=true}
   save();listVoices();faceLayout();narrate()
 };
 for(const select of [voice,tone,speed])select.onchange=()=>{
   if(select===voice)byStyle[style]=voice.value;
   if(sampling)mute();
   if(soundOn&&!resting){prepareAudio();mutedByDevice=false;message.hidden=true}
   save();listVoices()
 };
 listen.onclick=()=>{
   if(sampling){mute();listVoices();return}
   mute();prepareAudio();listVoices();announce(true)
 };
 function show(c){
   const same=card&&card.kind===c.kind&&card.title===c.title&&
      card.meta===c.meta&&card.urgent===c.urgent;
   card=c;
   if(!same) $('.air-body').scrollTop=0;
   for(const [selector,key] of [['.air-channel','label'],['.air-body strong','title'],
     ['.air-meta','meta'],['.air-note','note'],['.air-line','line']]){
     const node=$(selector);write(node,c[key]);node.hidden=!c[key]
   }
   root.dataset.kind=c.kind;root.toggleAttribute('data-urgent',!!c.urgent);
   return !same
 }
 function suspend(){
   active=false;mute();radio?.pause(true);if(!mutedByDevice)message.hidden=true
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
   if(!awake()){if(active||busy())suspend();return}
   const now=Date.now();
   if(now>=evDue){
     evDue=now+300000;
     desk.refresh(now).catch(()=>{})
   }
   const c=next(now,manual,held||busy());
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
 $('.air-next').onclick=()=>{if(soundOn&&!resting){prepareAudio();mutedByDevice=false;message.hidden=true}tick(true)};
 $('.air-close').onclick=()=>{if(soundOn&&!resting)prepareAudio();dialog.close()};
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
 dialog.onclose=()=>{modalCard=null;if(current()){mute();faceLayout();tick()}};
 const visibility=()=>tick(),leave=()=>{hidden=true;prime=true;suspend()},enter=()=>{hidden=false;tick()};
 const online=()=>{evDue=0;tick();if(reason==='failed'&&awake())radio?.retry();if(awake()&&!plate.hasAttribute('data-ready'))cabin?.retry(plateKey)};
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
   dead=true;
   if(cabin){plate.onloadedmetadata=plate.onloadeddata=plate.onseeked=plate.onerror=null;plate.removeAttribute('src');plate.load();cabin.destroy()}
   intermission?.destroy();quest?.destroy();local?.destroy();voicebox?.destroy();radio?.destroy();film?.destroy();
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
