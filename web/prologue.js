// A small self-contained episode. Its local score is separate from rides and the private game.
((w)=>{
 'use strict';
 // One team, three dispatches. Each regular speaks twice in each case.
 // Picking a lead changes the evidence and the reply, never the payout.
 const scenes=[
   ['道頓堀','ポンコツ','「僕ら腐種はうんちしか食べられない。」'],
   ['裏口','カイト','「兄弟に出前や。…今の赤い爪、何や！」'],
   ['裏口','シュン','「お椀を二回たたけば、返事がある。」'],
   ['地下道','アナル','「返事がない。非常ベルを押すよ！」'],
   ['検問所','ジンキチ','「兄ちゃんの傘じゃ。回収車が逃げるぞ！」'],
   ['検問所','ダイスケ','「通せんぼか。こんな鎖、切ったるわ！」'],
   ['路地裏','ポンコツ','「落ちた弁当、ぎりぎりセーフ！」'],
   ['路地裏','カイト','「爪の下を抜けるで。伏せとき！」'],
   ['荷札','シュン','「荷札に、夜明けに焼却って書いてる。」'],
   ['高架下','アナル','「僕らを飢えさせて追い出す気や！」'],
   ['高架下','ジンキチ','「回収車が橋へ向かったぞ！」'],
   ['橋の南詰','ダイスケ','「朝までに、全部取り返すで！」'],
   ['中之島','ポンコツ','「弁当を確保！　回収車は橋で止まった。」'],
   ['橋の手前','カイト','「爪が来た！　みんな、伏せとき！」'],
   ['橋の手前','シュン','「荷台から、コン、コンって音が！」'],
   ['橋の手前','アナル','「非常灯をつける。あの子らの合図や！」'],
   ['橋の上','ジンキチ','「仮面でおとりになる。橋を照らせ！」'],
   ['橋の上','ダイスケ','「お前の相手は俺や。かかってこい！」'],
   ['橋の上','ポンコツ','「荷台が開いた！　お兄ちゃんだ！」'],
   ['橋の上','カイト','「こっちや！　爪は俺が引き受ける。」'],
   ['橋の上','シュン','「赤い爪が砕けた！　弟はどこ？」'],
   ['橋の上','アナル','「お兄ちゃん、指で七って書いとる。」'],
   ['橋の出口','ジンキチ','「七番車庫か。地下に焼却炉がある。」'],
   ['橋の出口','ダイスケ','「兄ちゃんも乗り。弟を迎えに行こか。」'],
   ['七番車庫','ポンコツ','「箱の向こうで弟の声がするよ！」'],
   ['防火扉','カイト','「赤い爪が戻った！　俺が引きつける。」'],
   ['防火扉','シュン','「フォークで鍵、開けられるかも。」'],
   ['防火扉','アナル','「警報が鳴った！　誰がおとりになる？」'],
   ['搬入口','ジンキチ','「わしの仮面はにおいもそっくりじゃ。」'],
   ['搬入口','ダイスケ','「俺の顔で変な走り方すなや！」'],
   ['地下倉庫','ポンコツ','「あっ、弟の背中からあの爪が！」'],
   ['地下倉庫','カイト','「兄ちゃんを捜して伸びてたんか！」'],
   ['地下倉庫','シュン','「鍵は開いたけど、扉が重すぎる！」'],
   ['地下倉庫','アナル','「僕が持ち上げとく。二人とも走って！」'],
   ['食卓','ジンキチ','「兄弟そろって、うんちのおかわりじゃ。」'],
   ['食卓','ダイスケ','「出前六台分やぞ。領収書、誰宛てや？」']
 ];
 const leads=[
   {options:['車を追う','仮面で潜入'],alternate:[
     ['検問所','「仮面を着けろ。連中の鼻をごまかすぞ！」'],
     ['検問所','「俺の顔、何枚持ち歩いとんねん！」'],
     ['路地裏','「あっ、回収車から弁当が落ちた！」'],
     ['路地裏','「爪は俺に任せとけ！　箱、頼むで！」'],
     ['荷札','「箱の底に、焼却炉の地図がある！」'],
     ['高架下','「焼かれたら、兄弟のご飯がなくなるよ。」'],
     ['高架下','「この地図、橋から地下に続いとる。」'],
     ['橋の南詰','「ほな、先回りや。橋へ急ぐで！」']
   ]},
   {options:['橋を照らす','合図を返す'],alternate:[
     ['橋の上','「無線で合図を返すぞ。コン、コン。」'],
     ['橋の上','「返事や！　こっちのドアを開けろ！」'],
     ['橋の上','「飛び出してきた！　お兄ちゃんだ！」'],
     ['橋の上','「後ろや！　その爪は俺が止める！」'],
     ['橋の上','「お兄ちゃん、弟は一緒やないの？」'],
     ['橋の上','「弟だけ、車庫に連れていかれたんやね。」'],
     ['橋の出口','「焼却炉のある七番車庫じゃ。急ごう！」'],
     ['橋の出口','「弟のとこまで、兄ちゃんを送るで！」']
   ]},
   {options:['ジンキチ','ダイスケ'],alternate:[
     ['搬入口','「赤い爪が、ダイスケの方へ行ったぞ！」'],
     ['搬入口','「上等や。こっちの拳で相手したる！」'],
     ['地下倉庫','「お兄ちゃんが弁当を投げてよこした！」'],
     ['地下倉庫','「弟の爪や！　兄ちゃんを捜してたんや！」'],
     ['地下倉庫','「鍵が開いた！　フォークは曲がった！」'],
     ['地下倉庫','「任せて！　扉ごと持ち上げるよ！」'],
     ['食卓','「兄弟で一口ずつ、分けて食べとる。」'],
     ['食卓','「次の出前？　うち、タクシーやぞ！」']
   ]}
 ];
 // Match the four existing radio inserts to events common to both routes.
 // Each number is the driver line that follows the insert.
 const visits=[
   [4,'少女','あの車だよ！　この子が匂いを覚えてる！'],
   [18,'カネキ','荷台の鍵だ！　そっちで受け取れ！'],
   [26,'トーカ','奥を照らすよ。火を止める方法を探して！'],
   [33,'ヤモリ','搬出口は俺が支える！　車を出せ！']
 ];
 const prizes=[100,40,20,10,30,15];
 const drivers='dskajp';
 const crew=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
 const jackets=['初期衣装','濃紺デニム','ボルドーレザー','オリーブツイル','チャコールウール','キャメルスエード','白銀サテン'];
 const price=100;
 function wardrobe(value){
   const owned=jackets.map((_,i)=>i).filter(i=>i>0&&Array.isArray(value?.owned)&&value.owned.includes(i));
   const equipped={};
   for(const id of drivers){
     const fabric=value?.equipped?.[id];
     equipped[id]=owned.includes(fabric)?fabric:0
   }
   return {owned,equipped}
 }
 const order=[0,1,5,4,2,3];
 const names=['カイトの赤７','ダイスケの紅眼','アナルの水晶','ポンコツのベル','シュンの彼岸花','ジンキチの仮面'];
 function draw(rand=Math.random,opening=false,challenge=''){
   const seed=rand(),target=Math.floor(seed*6);
   // Restrict only the upcoming draw. A horn clear grants a reach on
   // the original random outcome, not three matching symbols.
   const raw=rand(),r=challenge==='win'?raw*.21:challenge==='miss'?.36+raw*.64:raw;
   const jackpot=!opening&&r<.025,hit=r<.21;
   const reach=challenge==='hot'||hit||r<.36, a=jackpot?0:hit?1+Math.floor(seed*5):target;
   const other=()=>(a+1+Math.floor(rand()*5))%6;
   // The fraction inside a symbol's bucket is still uniform. A cut can
   // precede either outcome on a pair of sevens, without rolling again.
   const cut=a===0&&seed*6%1<.35;
   return {reach,jackpot,cut,faces:[a,reach?a:other(),hit?a:other()],win:hit?prizes[a]:0};
 }
 function mount(host,{key,blocked,retry,unified=false,cancel,waitForCast}){
   const game=document.createElement('section');
   game.className='np';game.setAttribute('aria-label','TA卍I NOTE　序章　消えた夜食');
   const reelBadge=n=>'<canvas width="464" height="192" aria-hidden="true" data-reel="'+order[n]+'"></canvas>';
   const legend=names.map((name,i)=>'<div>'+reelBadge(i)+'<span>'+name+'</span><strong>'+prizes[i]+' pt</strong></div>').join('');
   game.innerHTML='<span class="np-curtain" aria-hidden="true"></span><div class="np-scene"><canvas class="np-film" width="960" height="540" aria-hidden="true"></canvas><div class="np-copy"><div class="np-chapter">序章　消えた夜食</div><div class="np-where"></div></div><div class="np-line"><b></b><span></span></div><div class="np-flash" hidden></div></div>'+
   '<div class="np-deck"><div class="np-count"><small>序章 pt</small><strong>0</strong></div><div class="np-reels" role="img" aria-label="リール"></div><div class="np-count"><small>WIN</small><strong>0</strong></div></div>'+
   '<div class="np-controls"><button type="button" class="np-mode">自動</button><button type="button" hidden class="np-resume">前回の30連を再開</button><button type="button" class="np-sound">音量 OFF</button><button type="button" class="np-action">停止</button><button class="np-how" type="button" aria-expanded="false">遊び方・配当表</button></div>'+
   '<div class="np-guide" hidden><b>序章の配当表</b><div class="np-rates">'+legend+'</div><b>全員モード</b><p>うんちを食べないと生きられない腐種（ブール）の運転手六人。夜明けまでに地下の兄弟を救えるか。２回転ごとに話し手が替わります。選択肢が出たら、好きな作戦をタップ。選ばなくても５秒で物語は進みます。選択で会話が変わり、抽選確率は変わりません。</p><b>遊び方</b><p>中央に同じ図柄が３つ並ぶと当たり。７が揃うと30連に突入。NEXT！は次の回転で再びリーチになります。手動では「回す」の後、左・中・右の順で止めてください。リーチ中に右を押すと、演出の後で止まります。</p><p>自動再生では、画面を開いて最初の12回転、本編の読み込み中、前回の30連が残っている間は、新しい30連に入りません。途中で閉じた30連は「前回の30連を再開」で続きから遊べます。表示されるのは残りの回転数と、その30連で獲得した合計です。</p><p>序章のポイントはこの端末のゲーム専用です。乗車記録や本編のポイントには影響しません。</p><b>本編</b><p>本人連携が済むと、この枠で本編が始まります。初回は約99 MBを自動で読み込みます。本編を開けない場合も、全員モードの序章が自動で始まります。6人の映像が読み込まれたら「その他」の「衣装ガチャ」で1回100 PTを使い、未所持の上着を1着入手できます。入手した衣装は6人で共有できます。ドライブは本編で使えます。</p></div>'+
   '<div class="np-info" hidden><span role="status"></span><button hidden type="button">本編を開く</button></div>';
   // The compact toolbar reuses the original actions and sound switch.
   // During verification only the group opening runs. Never spend a turn
   // while handing off or restore a bonus without an explicit request.
   let standby=unified,local=false,ordinary=false,vibration=false,installed=false,openMain=false;
   host.append(game);
   const q=s=>game.querySelector(s);
   const reels=q('.np-reels'),mode=q('.np-mode'),action=q('.np-action'),sound=q('.np-sound'),flash=q('.np-flash');
   const score=q('.np-count strong'),win=q('.np-count:last-child strong');
   const info=q('.np-info'),again=q('.np-info button');
   const resume=q('.np-resume'),storage=key+'/prologue-1',soundKey=key+'/bg.story21.sound27';
   // An interrupted award remains available by choice. Keep it separate from
   // live play so a normal save (or a second win) cannot erase the remainder.
   const icon=(d,solid=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>';
   const vibrationLabel=()=>icon('M7 4h10v16H7z M4 8v8 M20 8v8 M1 10v4 M23 10v4')+'<span>振動 '+(vibration?'ON':'OFF')+'</span>';
   let rail,dock,story,normal,feel,leave,slot,focus,panel,menuOpen=false;
   if(unified){
     game.classList.add('np-unified','np-standby');
     rail=document.createElement('div');rail.className='np-rail';
     dock=document.createElement('div');dock.className='np-dock';
     const button=(parent,label)=>{
       const b=document.createElement('button');b.type='button';b.textContent=label;
       parent.append(b);return b
     };
     normal=button(rail,'通常');story=button(rail,'本編');
     rail.append(q('.np-how'));
     feel=button(rail,'振動 OFF');rail.append(sound);
     feel.innerHTML=vibrationLabel();
     focus=button(rail,'');focus.innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');focus.setAttribute('aria-label','映像を拡大');
     leave=button(dock,'閉じる');slot=button(dock,'スロット');
     slot.setAttribute('aria-pressed','true');
     button(dock,'着せ替え').disabled=button(dock,'ドライブ').disabled=true;
     game.append(rail,dock);
     q('.np-guide').prepend(resume)
   }
   const pending=[];
   function remember(n,total){
     if(Number.isInteger(n)&&n>=1&&n<=30)pending.push({n,total:Number.isSafeInteger(total)&&total>=100?total:100});
   }
   const openingSpins=12;
   let requested=false,opening=openingSpins,loading=unified;
   let preview=false,previousInfo='',boot=true,hold=false,openingMs=0,openingCast=false;
   let bowlTicks=0,route=null,questionMs=0,questionDelay=false,notice='';
   const fork=document.createElement('div');
   const roster=document.createElement('div');
   roster.className='np-roster';
   for(const name of crew){
     const driver=document.createElement('b');
     driver.textContent=name;roster.append(driver)
   }
   q('.np-scene').append(roster);
   fork.className='np-fork';fork.hidden=true;
   const actions=[0,1].map(i=>{
     const button=document.createElement('button');button.type='button';
     button.onclick=()=>choose(i);fork.append(button);return button
   });
   const gauge=document.createElement('i');gauge.setAttribute('aria-hidden','true');
   fork.append(gauge);q('.np-scene').append(fork);
   let half=false,auto=true,audio=false,pt=0,chapter=0,help=false,bonus=0,bonusWin=0;
   let firstChapter=0;
   let suspense=0,queued=false,continuing=false,nextChance=false;
   let challenge='',spins=0,rotation=0;
   let closet=wardrobe(),storedPT=0,closetView=null;
   try{
     const saved=JSON.parse(localStorage.getItem(storage));
     if(saved){
       if(Number.isSafeInteger(saved.pt)&&saved.pt>=0)pt=storedPT=saved.pt;
       closet=wardrobe(saved.closet);
       if(!unified&&saved.six&&scenes[saved.at]&&Number.isInteger(saved.at)){
         chapter=saved.at;half=saved.half===true
       }
       // Resume the interrupted act with its setup. Never begin a new
       // story at the old release's last chapter or in mid-dialogue.
       if(unified&&saved.story69===true&&Number.isInteger(saved.at)&&scenes[saved.at])
         firstChapter=12*Math.floor(saved.at/12);
       remember(saved.bonus,saved.bonusWin);
       if(Array.isArray(saved.pending))for(const p of saved.pending)remember(p?.n,p?.total);
       auto=unified||saved.auto!==false;audio=saved.audio===true;
     }
   }catch{}
   function readAudio(){
     try{
       const v=localStorage.getItem(soundKey);
       if(v==='1'||v==='0')audio=v==='1';
       else if(v==null&&audio)localStorage.setItem(soundKey,'1')
     }catch{}
   }
   readAudio();
   // A draw and its debit always share the existing score record. Keep
   // unsaved spin winnings if a different tab has since spent points.
   function reconcile(){
     const current=JSON.parse(localStorage.getItem(storage));
     if(!current?.closet)return;
     if(!Number.isSafeInteger(current.pt)||current.pt<0)throw Error('invalid score');
     const latest=wardrobe(current.closet);
     const changed=JSON.stringify(latest)!==JSON.stringify(closet);
     if(current.pt!==storedPT){
       pt=current.pt+(pt-storedPT);storedPT=current.pt;showPoints()
     }
     if(changed){closet=latest;dress()}
     return changed
   }
   function save(change){
     try{
       if(reconcile()&&change)return false;
       const next=change?change(closet):closet;
       if(!next)return false;
       const balance=pt-(next.owned.length>closet.owned.length?price:0);
       if(!Number.isSafeInteger(balance)||balance<0)return false;
       localStorage.setItem(storage,JSON.stringify({pt:balance,at:chapter,half,six:true,auto,audio,bonus,bonusWin,pending,story69:true,closet:next}));
       storedPT=pt=balance;closet=next;
       return true
     }catch{return false}
   }
   let ac,bus,media,stream,previousType,activeAudio=false,beat=0,nextBeat=0,awardBeat=0;
   const nav=w.navigator,apple=/iPhone|iPad|iPod/i.test(nav?.userAgent||'')||
     (nav?.platform==='MacIntel'&&nav.maxTouchPoints>1);
   const nowMs=()=>w.performance?.now()??Date.now();
   let lastClock,lastMedia,startedAt,clockAt,mediaAt,signalAt,started,ready=false,stall=false,retryStream=false;
   const samples=new Float32Array(256);
   function resetSound(){
     startedAt=clockAt=mediaAt=signalAt=nowMs();
     lastClock=ac?.currentTime;lastMedia=media?.currentTime;
     started=ready=stall=false;nextBeat=0
   }
   function playback(on){
     try{
       const s=nav?.audioSession;
       if(!s)return;
       if(on){
         if(previousType===undefined)previousType=s.type||'auto';
         if(s.type!=='playback')s.type='playback'
       }else if(previousType!==undefined){
         if(s.type==='playback')s.type=previousType;
         previousType=undefined
       }
     }catch{}
   }
   function disconnect(){
     const old=stream;
     stream=null;
     if(old){
       media.onerror=media.onpause=media.onended=null;
       try{media.pause();media.srcObject=null}catch{}
       for(const track of old.stream.getTracks()){track.onended=null;track.stop()}
     }
     try{bus?.disconnect()}catch{}
   }
   // Keep the existing, user-activated sound route until the game sends
   // a real signal. The pending decode must not play after a mute or logout.
   let song=null,source=null,decoding=false;
   function stopSong(){
     try{source?.stop();source?.disconnect()}catch{}
     source=null;decoding=false
   }
   async function startSong(){
     if(!song||source||decoding||!bus||ac?.state!=='running')return;
     const item=song,context=ac,output=bus;
     decoding=true;
     try{
       const data=await context.decodeAudioData(await item.clip.arrayBuffer());
       if(item!==song||context!==ac||output!==bus||dead||!activeAudio||blocked()||document.hidden)return;
       const player=context.createBufferSource(),gain=context.createGain();
       gain.gain.value=item.level;
       player.buffer=data;player.loop=true;
       player.connect(gain).connect(output);player.start();
       source=player;started=true
     }catch{item.failed=true}
     finally{if(item===song)decoding=false}
   }
   function music(clip,level){
     if(dead||(!clip&&!song))return;
     if(clip)readAudio();
     stopSong();
     song=clip&&audio&&!blocked()&&!document.hidden?{clip,level}:null;
     if(!visible)sync()
   }
   function stopAudio(close=false){
     stopSong();
     disconnect();bus=null;resetSound();playback(false);
     if(!ac)return;
     if(close){
       ac.onstatechange=null;ac.close().catch(()=>{});ac=null
     }else if(ac.state!=='closed')ac.suspend().catch(()=>{})
   }
   function direct(){
     disconnect();resetSound();
     try{bus.connect(ac.destination)}catch{stopAudio(true)}
     soundLabel()
   }
   function playStream(route){
     media.play()?.catch(()=>{
       if(stream!==route)return;
       // Automatic playback may be rejected before the first trusted tap.
       retryStream=true;direct()
     })
   }
   function connect(){
     retryStream=false;
     bus=ac.createAnalyser?.()||ac.createGain();
     if(bus.getFloatTimeDomainData)bus.fftSize=samples.length;
     resetSound();
     if(!apple||!w.Audio||!ac.createMediaStreamDestination)return direct();
     // Use the same element across interruptions. The stream is the game's
     // own mix. Both resume() and play() must run inside the initiating tap.
     try{
       if(!media){media=new w.Audio();media.playsInline=true;media.setAttribute('playsinline','')}
       const route=stream=ac.createMediaStreamDestination();
       const fallback=()=>{if(stream===route)direct()};
       bus.connect(route);media.srcObject=route.stream;
       lastMedia=media.currentTime;
       media.onerror=media.onended=fallback;
       media.onpause=()=>{if(media.paused)fallback()};
       for(const track of route.stream.getTracks())track.onended=fallback;
       playStream(route)
     }catch{direct()}
   }
   function unlock(gesture=false){
     if(!audio||!activeAudio||dead||blocked()||document.hidden)return;
     try{
       if(stall||ac?.state==='closed')stopAudio(true);
       playback(true);
       if(!ac){
         const context=ac=new (w.AudioContext||w.webkitAudioContext)();
         ac.onstatechange=()=>{
           if(context!==ac||dead)return;
           if(!activeAudio||document.hidden||blocked()){
             if(ac.state==='running')ac.suspend().catch(()=>{});
           }else resetSound();
           soundLabel()
         }
       }
       if(ac.state!=='running')ac.resume().catch(()=>{});
       if(!bus)connect();
       else if(gesture&&retryStream&&!ready){disconnect();connect()}
       else if(stream&&media.paused)playStream(stream)
     }catch{stopAudio(true)}
   }
   // "running" alone can survive a phone call even when rendering stopped.
   // Require a moving clock and actual samples, plus playback of any stream.
   function monitor(){
     if(!activeAudio||!bus)return;
     if(ac?.state!=='running'||nav?.audioSession?.state==='interrupted'){
       if(ready||started){resetSound();soundLabel()}
       return
     }
     const t=nowMs(),limit=1200;
     if(ac.currentTime>lastClock){lastClock=ac.currentTime;clockAt=t}
     if(stream){
       if(!media.paused&&media.readyState>=2&&media.currentTime>lastMedia){
         lastMedia=media.currentTime;mediaAt=t
       }else if(t-mediaAt>limit)return direct()
     }
     if(started){
       if(bus.getFloatTimeDomainData){
         bus.getFloatTimeDomainData(samples);
         if(samples.some(v=>Math.abs(v)>.0005))signalAt=t
       }else signalAt=clockAt
     }
     stall=t-Math.min(clockAt,signalAt)>limit;
     ready=!stall&&started&&Math.min(clockAt,signalAt)>startedAt&&
       (!stream||mediaAt>startedAt&&!media.paused&&media.readyState>=2);
     soundLabel()
   }
   function note(freq,len=.13,volume=.08,type='sine'){
     if(!audio||!activeAudio||!bus||stall||ac?.state!=='running')return;
     const voice=ac.createOscillator(),gain=ac.createGain(),now=ac.currentTime;
     voice.type=type;voice.frequency.value=freq;
     gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.012);
     gain.gain.exponentialRampToValueAtTime(volume*.42,now+len*.58);
     gain.gain.exponentialRampToValueAtTime(.0001,now+len);
     voice.connect(gain).connect(bus);voice.start(now);voice.stop(now+len+.01);started=true
   }
   // The small edition can play before any private media has loaded.
   // Keep the score on the reel clock, with no loop timers left on hide.
   const theme=[
     [64,67,69,72,71,67,64,62],[60,64,67,71,72,71,67,64],
     [59,62,67,69,71,74,71,69],[66,69,74,76,74,69,66,62]
   ];
   const hz=n=>440*2**((n-69)/12);
   function scoreBeat(){
     if(bonus||preview){
       const bar=Math.floor(awardBeat/8)%4,step=awardBeat%8;
       const bass=[45,41,43,38][bar],lift=preview?film.elapsed()>=10.8:bonus<=10;
       if(step%2===0)note(hz(bass+(step===4?12:0)),.38,.09,'triangle');
       if(!step||step===4){
         note(hz(bass+19),.7,.021);
         note(hz(bass+(!bar?15:16)),.68,.023)
       }
       const melody=theme[bar][step];
       note(hz(melody),.35,step%2?.07:.092,'triangle');
       if(lift||step===0)note(hz(melody+12),.38,.012);
       awardBeat++;nextBeat=lift?160:200
     }else{
       const root=[110,87.31,130.81,98][(beat>>3)%4],r=beat%8;
       if(r%4===0)note(root*2,1.65,.065,'triangle');
       note(root*[3,4,5,6,8,6,5,4][r],.64,.068,'triangle');
       beat++;nextBeat=390
     }
   }
   function lineup(on){
     openingCast=on;
     game.classList.toggle('np-lineup',on)
   }
   function prompt(){
     questionDelay=false;questionMs=4800;
     const options=leads[Math.floor(chapter/12)].options;
     actions.forEach((button,n)=>{button.textContent=options[n]});
     gauge.style.transform='scaleX(1)';
     fork.hidden=false;
     game.classList.add('np-choosing');banner('');note(740,.22);
     controls();paint()
   }
   function choose(n){
     if(!questionMs||blocked()||menuOpen||help||dead||!visible||preview||hold)return;
     route=n;clearPrompt();chapter=(chapter+1)%scenes.length;
     paused=!auto;delay=460;queueReply();note(n?830:988,.38);save();sync()
   }
   function clearPrompt(){
     questionMs=0;questionDelay=false;
     fork.hidden=true;game.classList.remove('np-choosing')
   }
   const castCaption='うんちしか食べられない腐種（ブール）。';
   function renderLine(){
     holdReply=false;
     if(openingCast){
       game.setAttribute('aria-label','TA卍I NOTE　全員モード');
       q('.np-line b').textContent='全員出動';
       q('.np-line span').textContent=castCaption;
       return
     }
     if(standby||ordinary){
       game.setAttribute('aria-label','TA卍I NOTE　全員モード');
       q('.np-chapter').textContent='全員モード';
       q('.np-where').textContent='';
       q('.np-line b').textContent='';
       q('.np-line span').textContent=standby?(loading?'':castCaption):'通常モード';
       return
     }
     const [where,who,words]=scenes[chapter];
     bowlTicks=chapter===2||chapter===14||chapter===16&&route===1?18:0;
     const [place,line]=(route===1&&leads[Math.floor(chapter/12)].alternate[chapter%12-4])||[where,words];
     const title=chapter<12?'消えた夜食':chapter<24?'橋の上の罠':'最後の出前';
     game.classList.toggle('harbour',chapter>=12&&chapter<24);
     game.classList.toggle('rainy',chapter<3);
     game.setAttribute('aria-label','TA卍I NOTE　序章　全員モード　'+title);
     q('.np-chapter').textContent='全員モード　'+title;
     q('.np-where').textContent=place;
     if(visit){
       const [,name,text]=visits[visit.row];
       q('.np-line b').textContent=name;q('.np-line span').textContent='「'+text+'」';
       return
     }
     q('.np-line b').textContent=who;q('.np-line span').textContent=line;
   }
   const columns=[0,1,2].map(i=>{
     const cell=document.createElement('div');reels.append(cell);
     const strip=document.createElement('div');cell.append(strip);
     for(let j=0;j<12;j++){
       const badge=document.createElement('span');
       badge.innerHTML=reelBadge(j%6);
       strip.append(badge)
     }
     return {cell,strip}
   });
   function settle(i,id){
     const {cell,strip}=columns[i];
     cell.tnBrake=null;
     cell.setAttribute('data-stop',String(id));
     strip.style.transform='translateY('+((id===0?6:id)*(-100/12))+'%)';
     cell.classList.remove('rolling');
   }
   function showPoints(){
     const amount=pt.toLocaleString('ja-JP');
     score.textContent=amount;
     score.setAttribute('data-chars',String(amount.length));
     score.style.fontSize=amount.length>7?140/amount.length+'cqw':'';
     score.classList.toggle('compact',pt>=10000)
   }
   [3,0,4].forEach((v,i)=>settle(i,v));
   const impact=w.TNImpact67Factory?.();
   const film=w.TNFilm?.mount(game,(flight,age)=>{
     flight.sound(ac,(sample,scale,offset)=>{
       const source=ac.createBufferSource(),gain=ac.createGain();
       source.buffer=sample;gain.gain.value=scale*.54;
       source.connect(gain).connect(bus);source.start(0,offset);return source
     },age,audio&&activeAudio&&bus&&!stall&&ac?.state==='running')
   },key,(id,u)=>impact?.(id,u,ac,bus,audio&&activeAudio&&!stall&&visible&&!hold&&!menuOpen&&!help&&!document.hidden),waitForCast);
   function dress(){
     film?.projection?.TNWear?.outfits?.({...closet.equipped})
   }
   dress();
   function canDress(){
     const player=film?.projection?.TNCut66;
     return !!key&&visible&&!dead&&!document.hidden&&!blocked()&&!loading&&!standby&&!installed&&!help&&!preview&&
       player?.registeredCast&&!player.pendingMotion&&player.faceKey!=='waiting'&&typeof film.projection.TNWear?.outfits==='function'
   }
   function closeCloset(resume=true){
     if(!closetView)return;
     closetView.remove();closetView=null;panel.bar.inert=false;
     if(resume){sync();panel.more.focus({preventScroll:true})}
   }
   function openCloset(){
     if(closetView||!canDress())return;
     const box=closetView=document.createElement('section');
     box.className='np-closet';box.setAttribute('role','dialog');box.setAttribute('aria-label','衣装ガチャ');
     panel.bar.inert=true;panel.clearOffer?.();game.append(box);sync();
     const live=()=>closetView===box&&canDress();
     function make(parent,tag,cls,label=''){
       const el=document.createElement(tag);
       el.className=cls;el.textContent=label;
       if(tag==='button')el.type='button';
       parent.append(el);return el
     }
     const head=make(box,'div','np-tailor-head');
     make(head,'b','','衣装ガチャ');
     const balance=make(head,'strong',''),back=make(head,'button','','閉じる');
     back.onclick=()=>closeCloset();
     const shop=make(box,'div','np-shop'),drawButton=make(shop,'button','np-draw',price+' PTで引く');
     const result=make(shop,'span','np-won');result.setAttribute('role','status');
     const next=make(shop,'button','np-next','次のガチャへ');
     const members=make(box,'div','np-members'),rail=make(box,'div','np-jackets');
     const hint=make(box,'p','np-hint','全6着。未所持の中から1着が当たります。選んだ人に着せるには、入手した衣装をタップ。6人で共有できます。');
     let selected=0,won=0;
     const people=crew.map((name,i)=>{
       const b=make(members,'button','');
       const canvas=make(b,'canvas','');canvas.width=320;canvas.height=180;
       canvas.setAttribute('aria-hidden','true');
       make(b,'span','',name);
       b.onclick=()=>{if(live()){selected=i;update()}};
       return b
     });
     function portraits(){
       people.forEach((b,i)=>{
         const canvas=b.querySelector('canvas'),ctx=canvas.getContext('2d');
         if(ctx)film.projection.TNCut66.portrait?.(ctx,drivers[i],canvas.width,canvas.height,0)
       })
     }
     const styles=jackets.map((name,i)=>{
       const b=make(rail,'button','np-fabric',name);
       b.setAttribute('data-jacket',String(i));
       b.onclick=()=>{
         const id=drivers[selected];
         if(!live()||closet.equipped[id]===i||i&&!closet.owned.includes(i))return;
         const ok=save(c=>!i||c.owned.includes(i)?{...c,equipped:{...c.equipped,[id]:i}}:null);
         if(ok){dress();won=0}
         portraits();update(ok?crew[selected]+'に'+name+'を着せました。':'保存できません。再度お試しください。')
       };
       return b
     });
     function update(message=''){
       const full=closet.owned.length===jackets.length-1;
       balance.textContent=pt.toLocaleString('ja-JP')+' PT';
       drawButton.disabled=!!won||full||pt<price;
       drawButton.textContent=full?'全6着入手済み':price+' PTで引く';
       next.hidden=!won||full||pt<price;
       result.textContent=message||(won?jackets[won]+'を入手！':full?'全員に着せられます。':pt<price?'あと'+(price-pt)+' PT':'未所持から1着　残り'+(jackets.length-1-closet.owned.length)+'着');
       people.forEach((b,i)=>{
         b.setAttribute('aria-pressed',String(selected===i));
         b.setAttribute('aria-label',crew[i]+'　'+jackets[closet.equipped[drivers[i]]])
       });
       styles.forEach((b,i)=>{
         b.disabled=i!==0&&!closet.owned.includes(i);
         b.setAttribute('aria-pressed',String(closet.equipped[drivers[selected]]===i));
         b.classList.toggle('np-new',i>0&&won===i);
         b.setAttribute('aria-label',jackets[i]+(b.disabled?'　未所持':''))
       })
     }
     drawButton.onclick=()=>{
       if(!live()||drawButton.disabled||won||pt<price)return;
       drawButton.disabled=true;
       let id;
       const ok=save(c=>{
         const pool=jackets.map((_,i)=>i).filter(i=>i&&!c.owned.includes(i));
         if(!pool.length||pt<price)return null;
         id=pool[Math.floor(Math.random()*pool.length)];
         return {...c,owned:[...c.owned,id].sort((a,b)=>a-b)}
       });
       if(ok){won=id;showPoints()}
       else portraits();
       update(ok?'':'保存できません。PTは消費していません。')
     };
     next.onclick=()=>{if(live()&&!next.hidden){won=0;update();drawButton.focus()}};
     box.onkeydown=e=>{
       if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeCloset()}
       if(e.key==='Tab'){
         const last=styles.filter(b=>!b.disabled).at(-1);
         if(e.shiftKey&&e.target===back){e.preventDefault();last.focus()}
         else if(!e.shiftKey&&e.target===last){e.preventDefault();back.focus()}
       }
     };
     try{reconcile()}catch{hint.textContent='この端末でデータを保存できるか確認してください。'}
     portraits();update();back.focus({preventScroll:true})
   }
   let visit=null,holdReply=false;
   let helpers=unified&&film?.visit&&w.Image&&w.TNCabArt?.actions?new w.Image():null;
   if(helpers)helpers.src=w.TNCabArt.actions;
   function radioShot(c,W,H){
     const u=visit.ms/2700,row=visit.row,col=u<.235?0:u<.414?1:u<.6?2:3;
     if(film.projection.TNCut66.helper?.(c,helpers,W,H,row,u))return;
     const sw=helpers.naturalWidth/4,sh=helpers.naturalHeight/4;
     const scale=Math.max(W/(sw-4),H/(sh-4)),width=(sw-4)*scale,height=(sh-4)*scale;
     // Sample the four distinct action exposures without bleeding in the
     // next actor or stretching the view on a narrow phone.
     c.drawImage(helpers,col*sw+2,row*sh+2,sw-4,sh-4,(W-width)/2,(H-height)/2,width,height)
   }
   function guestRow(){
     const projector=film?.projection?.TNCut66;
     if(projector&&'rescue' in projector)helpers=projector.rescue;
     if(!helpers?.complete||helpers.naturalWidth<16||helpers.naturalHeight<16||
        !local||ordinary||bonus||requested||half||standby||preview||!film.projection?.TNCut66?.registeredCast)return -1;
     return visits.findIndex(([before])=>chapter===before)
   }
   function queueReply(){
     // Keep the previous shot under its payout until the dispatch starts.
     // Otherwise the next driver's first gesture and line flash twice.
     holdReply=guestRow()>=0;
     if(!holdReply)renderLine()
   }
   function visitBeforeSpin(){
     const row=guestRow();
     if(row<0)return false;
     visit={row,ms:0};
     if(!film.visit(radioShot)){visit=null;return false}
     banner('');game.classList.remove('lost','won','hot','reach','rainbow','finale','np-cut69');
     renderLine();controls();return true
   }
   function clearVisit(){
     if(holdReply)renderLine();
     if(!visit)return;
     visit=null;film.visit(null);renderLine()
   }
   function paint(dt=0){
     if(!film)return;
     if(holdReply&&!preview)return;
     const phase=bonus?'bonus':game.classList.contains('finale')?'finale':game.classList.contains('hot')?'hot':game.classList.contains('reach')?'reach':'';
     if(preview)return film.frame(24,'','bonus',dt,30);
     if(unified&&openingCast&&!bonus)return film.frame(24,'','lineup',dt,0);
     if(standby)return film.frame(24,'','',dt,0);
     if(ordinary&&!bonus&&phase!=='finale')return film.frame(chapter,'',phase,dt,0);
     film.frame(chapter,scenes[chapter][1],phase,dt,bonus,route)
   }
   let dead=false,visible=false,paused=!auto,clock=null,stops=0,round=null,elapsed=0,delay=460;
   const needsTap=()=>audio&&activeAudio&&(!ready||ac?.state!=='running');
   function soundLabel(){
     if(sound.dataset)sound.dataset.soundIntent=audio?'1':'0';
     const locked=needsTap();
     const label=!audio?'音量 OFF':!activeAudio?'音声休止':locked?'音を出す':'音量 ON';
     if(sound.textContent===label&&sound.getAttribute?.('aria-pressed')!=null)return;
     if(!unified)sound.textContent=label;
     else{
       const mark=!activeAudio?'M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6':'M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6m3-9q6 6 0 12';
       const text=panel?label:label.slice(0,2)+'<br>'+label.slice(2);
       sound.innerHTML=icon(mark)+'<span>'+text+'</span>';
       sound.setAttribute('aria-label',locked?'音を出す':!audio?'音声をオンにする':'音声をオフにする')
     }
     sound.setAttribute('aria-pressed',String(audio&&activeAudio&&!locked))
   }
   function controls(){
     mode.textContent=auto?'自動':'手動';mode.setAttribute('aria-pressed',String(auto));
     soundLabel();
     resume.hidden=!pending.length||!!bonus||unified&&!help;
     resume.disabled=(!unified&&help)||requested;
     resume.textContent=requested?'停止後に再開':'前回の30連を再開';
     const automatic=auto||bonus||requested||questionMs>0||questionDelay;
     const name=(questionMs?hold:paused)?(automatic?'再開':nextChance?'次の挑戦':'回す'):automatic?'一時停止':visit?'回す':queued?'停止予約済み':['左を止める','中を止める','右を止める'][stops]||'回す';
     if(unified){
       normal.setAttribute('aria-pressed',String(ordinary));
       story.setAttribute('aria-pressed',String(!ordinary));
       mode.disabled=help||standby||!!questionMs;action.disabled=help||standby&&loading;
       normal.disabled=story.disabled=feel.disabled=help||standby;
       focus.disabled=standby||help;slot.disabled=standby&&loading;
       leave.disabled=standby&&!loading&&!help;
       if(preview){
         action.textContent='体験を終了';action.setAttribute('aria-label','体験を終了');return
       }
       if(standby){
         action.textContent=loading?'準備中':panel&&!openMain?'序章を開始':'開始';
         action.setAttribute('aria-label',loading?'準備中':openMain?'本編を開始':'序章を開始');
         return
       }
       if(panel&&local){
         const state=hold?'一時停止中':questionMs?'手がかりを選択　／　５秒で自動選択':notice||(auto?'自動':'手動');
         const caption=!guide.hidden?'遊び方':ordinary?'通常モード　'+(auto?'自動':'手動'):
           (bonus?'大当たり':('序章　'+(chapter%12+1)+'/12'))+'　｜　'+state;
         if(q('.np-info span').textContent!==caption)q('.np-info span').textContent=caption;
         info.hidden=false
       }
     }
     action.setAttribute('aria-label',name);
     action.textContent=({'一時停止':panel?'一時停止':'停止','停止予約済み':'予約中','左を止める':'左停止','中を止める':'中停止','右を止める':'右停止','次の挑戦':'次へ'})[name]||name;
   }
   function banner(text,style=''){
     flash.hidden=!text;flash.textContent=text;flash.className='np-flash '+style;
   }
   function prizeBoard(){
     const label=bonus?'30連　残り '+bonus+' 回':'30連達成';
     banner(label+'\n累計 ＋'+bonusWin.toLocaleString('ja-JP')+' pt','gold rush');
   }
   function beginResume(){
     clearVisit();
     const saved=pending.shift();
     requested=false;bonus=saved.n;bonusWin=saved.total;paused=false;delay=1100;
     game.classList.remove('rainbow','finale','won','lost','reach','hot','np-cut69');
     game.classList.add('bonus');
     awardBeat=(30-bonus)*8;nextBeat=0;note(660,.35);prizeBoard();save();sync()
   }
   function parkAward(){
     if(bonus||game.classList.contains('finale')){
       if(bonus)pending.unshift({n:bonus,total:bonusWin});
       bonus=bonusWin=0;round=null;delay=460;stops=0;
       game.classList.remove('rainbow','finale','won','bonus');
       [3,0,4].forEach((v,i)=>settle(i,v));
       reels.setAttribute('aria-label','リール');win.textContent='0';banner('');
       paused=!auto;save()
     }
     if(requested&&!round)paused=!auto;
     requested=false;
   }
   function roll(){
     // Finish the previous payout first. During the insert no roll has
     // been drawn, so pausing it cannot stake PT or consume a spin.
     if(!visit&&visitBeforeSpin())return;
     clearVisit();
     game.classList.remove('np-lead-in');
     const ordinaryOnly=auto&&(loading||opening>0||pending.length>0);
     if(!bonus&&opening>0)opening--;
     const outcome=bonus?'':challenge;
     if(outcome){challenge='';panel?.clearOffer?.()}
     round=draw(Math.random,ordinaryOnly&&(!outcome||pending.length>0),outcome);stops=0;elapsed=0;suspense=0;queued=false;
     continuing=outcome?outcome==='hot':nextChance;nextChance=false;
     if(bonus){
       const v=1+bonus%5;
       round={faces:[v,v,v],win:prizes[v],reach:false,jackpot:false}
     }else if(continuing&&!round.reach){
       // NEXT guarantees a fresh reach, while the new spin still decides the payout.
       round.reach=true;round.faces[1]=round.faces[0]
     }
     reels.setAttribute('aria-label','回転中');
     for(const c of columns)c.cell.classList.add('rolling');
     game.classList.remove('won','lost','reach');win.textContent='0';
     game.classList.remove('rainbow','finale','hot','np-cut69');
     if(!bonus)banner(outcome==='hot'?'激アツ昇格':continuing?'再挑戦':'','red');
     note(165,.2);controls();
   }
   function land(){
     if(!round||stops>=3)return;
     const i=stops++;settle(i,round.faces[i]);note([440,554,659][i]);
     if(stops===2&&round.reach){
       suspense=0;game.classList.add('reach');banner('リーチ','red');note(880,.44)
     }
     if(stops<3){controls();return}
     const result=round;round=null;queued=false;
     reels.setAttribute('aria-label',result.faces.map(j=>names[j]).join('、'));
     pt+=result.win;
     showPoints();
     win.textContent=result.win;
     game.classList.remove('reach','hot','np-cut69');
     if(vibration&&result.win)nav?.vibrate?.(45);
     if(result.win){game.classList.add('won');note(988,.52);note(1318,.55,.025)}
     if(bonus){
       bonus--;bonusWin+=result.win;
       prizeBoard();
       if(!bonus){
         game.classList.remove('bonus');game.classList.add('finale');
         for(const n of [45,52,57,61,64,69])note(hz(n),1.65,.033,'triangle');
         nextBeat=1520;if(!auto)paused=true
       }
       delay=bonus?620:2100
     }else{
       if(!ordinary)half=!half;
       if(result.jackpot){
         requested=false;bonus=30;bonusWin=result.win;awardBeat=nextBeat=0;game.classList.add('bonus','rainbow');
         banner('大当たり\n30連突入','gold rush');delay=1600;
       }else{
         if(result.win)banner('＋'+result.win+' pt','gold');
         else if(result.reach){
           nextChance=!continuing&&Math.random()<.32;
           if(nextChance){game.classList.add('hot');banner('NEXT！','gold');note(740,.41)}
           else{game.classList.add('lost');banner('ハズレ','gray')}
         }
         else banner('');
         delay=result.reach?(result.win?850:nextChance?920:2080):240;
         if(!auto&&!requested)paused=true;
       }
       if(!half&&!ordinary){
         if(unified&&chapter%12===3&&!result.jackpot&&!requested){
           questionDelay=true;
           // Wait for the settled win/miss badge before asking the question.
           if(!auto){paused=false;delay=Math.min(delay,800)}
         }else{
           chapter=(chapter+1)%scenes.length;
           if(chapter%12===0)route=null;
           queueReply()
         }
       }
     }
     save();if(paused)sync();else controls();
     // Never stake an already guaranteed award. The optional encore
     // applies only after the final guaranteed spin has settled.
     if((!bonus||result.jackpot)&&!challenge&&!questionDelay&&!requested&&panel?.offer){
       const last=game.classList.contains('finale');
       if(last||result.win||++spins===5){
         const id=last?3:result.jackpot?2:rotation++%3+1;
         spins=0;
         panel.offer(id,(last?'30連達成　':result.jackpot?'大当たり　':result.win?'継続挑戦　':'挑戦　')+['','チャブリ','クラクション','ムチャブリ'][id]+' ▶')
       }
     }
   }
   function tick(){
     if(dead||(!visible&&!song)||help||closetView||blocked())return;
     if(!visible){
       if(!song.failed)startSong();
       if(!source&&nextBeat<=0&&ac?.state==='running')scoreBeat();
       nextBeat-=40;monitor();return
     }
     if(preview&&film.elapsed()>=22.8){experience(false);return}
     paint(.04);
     if(audio&&ac?.state==='running'&&nextBeat<=0&&(!game.classList.contains('np-cut69')||preview))scoreBeat();
     monitor();
     nextBeat-=40;
     if(standby||preview||menuOpen||hold)return;
     if(openingCast){
       if(film?.projection?.TNCut66?.faceKey==='waiting')return;
       openingMs+=40;
       if(openingMs<1680)return;
       lineup(false);game.classList.toggle('np-lead-in',auto);renderLine();paint()
     }
     if(questionMs){
       questionMs=Math.max(1,questionMs-40);
       gauge.style.transform='scaleX('+questionMs/4800+')';
       if(questionMs===1)choose(Math.random()<.5?0:1);
       return
     }
     if(paused)return;
     if(visit){
       visit.ms+=40;
       if(visit.ms>=2700)roll();
       return
     }
     // The same two taps identify the brothers on both sides of the door.
     if(!preview&&!bonus&&!ordinary&&bowlTicks>0){
       if(bowlTicks===13||bowlTicks===5){
         const pitch=bowlTicks===13?514:553;
         note(pitch,.162,.093,'triangle');note(pitch*2.61,.08,.029)
       }
       bowlTicks--
     }
     if(questionDelay){delay-=40;if(delay<=0)prompt();return}
     if(!round){delay-=40;if(delay<=0){if(requested)beginResume();else roll()}return}
     if(round.reach&&stops===2){
       suspense+=40;
       const right=columns[2].cell;
       const committed=queued||auto||requested;
       // A manual player can wait indefinitely. Only brake a moving
       // drum once its stop has been requested. No timeout can outlive
       // the spin, preview or pause, and no result goes to the renderer.
       if(committed&&suspense===480)right.tnBrake={progress:0};
       if(right.tnBrake)right.tnBrake.progress=(suspense-480)/640;
       if(suspense===480&&(round.faces[0]===0||continuing)){
         game.classList.add('hot');banner('激アツ','gold');note(1175,.35)
       }
       if(committed&&round.cut&&suspense===920){
         note(83,.058,.11,'triangle');
         game.classList.add('np-cut69')
       }
       if(committed&&suspense>=1120)land();
       return
     }
     if(!auto&&!bonus&&!requested)return;
     elapsed+=40;
     const target=bonus?[360,760,1200]:[340,690,1030];
     if(elapsed>=target[stops])land()
   }
   function sync(){
     const running=visible&&!help&&!closetView&&!menuOpen&&!dead&&!blocked()&&(standby||preview||!hold&&(!paused||!auto&&!bonus&&!requested));
     game.classList.toggle('frozen',!running);
     film?.run(running);if(!dead)paint();
     const backing=!visible&&song&&audio&&!document.hidden&&!blocked()&&!dead;
     const ticking=backing||running&&(preview||standby||!paused||audio);
     if(ticking&&clock===null)clock=setInterval(tick,40);
     if(!ticking&&clock!==null){clearInterval(clock);clock=null}
     activeAudio=!!backing||running&&audio;
     if(activeAudio)unlock();
     else stopAudio(dead);
     controls()
   }
   const how=q('.np-how'),guide=q('.np-guide');
   let done;
   function showHelp(value){
     help=value;guide.hidden=!help;
     how.setAttribute('aria-expanded',String(help));how.textContent=help?'閉じる':unified?'演出一覧':'遊び方・配当表';
     mode.disabled=action.disabled=sound.disabled=help;
     if(panel){
       panel.bar.inert=help;
       if(help){guide.scrollTop=0;done.focus({preventScroll:true})}
       else panel.more.focus({preventScroll:true})
     }
     sync()
   }
   function autoStart(){
     if(unified&&boot&&standby&&!loading&&visible&&!blocked()&&!help&&!menuOpen)startLocal(true)
   }
   function startLocal(automatic=false){
     if(!standby||loading||!visible||blocked())return;
     if(openMain)return retry();
     // Detach a failed transfer before committing to local play. A late
     // installer response must never replace an in-progress round.
     if(!automatic&&again.hidden===false)cancel?.();
     boot=false;clearPrompt();route=null;
     openingMs=0;lineup(automatic===true);
     if(openingCast)film?.rewindLineup?.();
     standby=false;local=true;ordinary=false;
     game.classList.remove('np-standby');
     if(help)showHelp(false);
     chapter=firstChapter;half=false;paused=hold||!auto;delay=automatic?260:1450;opening=openingSpins;
     renderLine();sync()
   }
   if(unified){
     how.textContent='演出一覧';
     normal.onclick=story.onclick=e=>{
       if(standby||help||blocked())return;
       ordinary=e.currentTarget===normal;
       if(ordinary){lineup(false);clearPrompt();clearVisit()}
       renderLine();controls();paint()
     };
     feel.onclick=()=>{
       vibration=!vibration;feel.setAttribute('aria-pressed',String(vibration));
       feel.innerHTML=vibrationLabel();if(vibration)nav?.vibrate?.(35)
     };
     focus.onclick=()=>{
       const on=!game.classList.contains('np-focus');
       game.classList.toggle('np-focus',on);focus.setAttribute('aria-pressed',String(on));
       focus.setAttribute('aria-label',on?'元の大きさに戻す':'映像を拡大')
     };
     leave.onclick=()=>{
       if(!visible||blocked())return;
       if(help)return showHelp(false);
       if(standby&&!loading)return;
       clearVisit();
       boot=false;hold=false;lineup(false);clearPrompt();parkAward();game.classList.remove('np-lead-in');local=false;standby=true;game.classList.add('np-standby');
       game.classList.remove('np-focus','lost','won','hot','reach','rainbow','finale','np-cut69');
       focus.setAttribute('aria-pressed','false');focus.setAttribute('aria-label','映像を拡大');
       banner('');round=null;nextChance=false;stops=0;challenge='';panel?.clearOffer?.();
       [3,0,4].forEach((v,i)=>settle(i,v));win.textContent='0';
       cancel?.();renderLine();sync()
     };
     slot.onclick=()=>{
       if(help)return showHelp(false);
       if(standby)return startLocal();
       if(game.classList.contains('np-focus'))return focus.onclick();
       if(paused)action.onclick()
     }
   }
   how.onclick=()=>{if(visible&&!blocked())showHelp(!help)};
   resume.onclick=()=>{
     if(!visible||blocked()||(!unified&&help)||requested||bonus||!pending.length)return;
     if(unified&&standby){
       if(loading)cancel?.();
       startLocal()
     }
     if(help)showHelp(false);
     clearPrompt();lineup(false);hold=false;unlock();
     if(!round)beginResume();
     else{requested=true;paused=false;sync()}
   };
   // Preview freezes a live round and never consumes a saved bonus.
   function experience(on){
     if(on===preview||on&&(bonus||loading||!visible||blocked()))return;
     preview=on;
     if(on){
       previousInfo=q('.np-info span').textContent;
       awardBeat=nextBeat=0;unlock(true)
     }
     q('.np-info span').textContent=on?'大当たり体験　／　ポイント加算なし':previousInfo;
     game.classList.toggle('bonus',on);
     game.classList.toggle('np-preview',on);
     film.preview(on);sync()
   }
   action.onclick=()=>{
     if(!visible||blocked())return;
     if(preview)return experience(false);
     if(standby)return startLocal();
     unlock();
     if(auto||bonus||requested||questionMs||questionDelay){paused=!paused;hold=paused}
     else if(hold){paused=hold=false}
     else if(!round){paused=false;roll()}
     else if(stops===2&&round.reach&&suspense<1120)queued=true;
     else land();
     sync()
   };
   mode.onclick=()=>{
     if(!visible||blocked())return;
     if(questionMs||questionDelay)return;
     unlock();auto=!auto;hold=false;lineup(false);game.classList.remove('np-lead-in');
     if(!auto&&(columns[2].cell.tnBrake||game.classList.contains('np-cut69')))queued=true;
     if(!bonus&&!requested)paused=!auto&&!round;
     save();sync()
   };
   let askedForAudio=false;
   sound.onpointerdown=()=>{askedForAudio=!audio||needsTap()};
   sound.onpointercancel=()=>{askedForAudio=false};
   sound.onclick=()=>{
     const start=askedForAudio;askedForAudio=false;
     if(!visible||blocked())return;
     // A saved ON preference can still be waiting for a user gesture.
     // In that case the first tap must start sound, not switch it off.
     if(needsTap()||start&&audio)unlock(true);
     else audio=!audio;
     try{localStorage.setItem(soundKey,audio?'1':'0')}catch{}
     nextBeat=0;if(!standby)save();sync();note(660,.3)
   };
   again.onclick=()=>{
     if(!visible||blocked())return;
     if(unified&&local){
       const keepPause=hold;
       leave.onclick();
       hold=keepPause
     }
     retry()
   };
   if(unified&&w.TNControls){
     q('.np-count small').textContent='PT';
     const choices=()=>{
       const list=[];
       const player=film?.projection?.TNCut66;
       if(player?.motionFailed&&player.retryCast)list.push(['retry','6人の映像を再読込',()=>player.retryCast()]);
       if(canDress())list.push(['shirt','衣装ガチャ',openCloset]);
       if(!loading&&!bonus&&film?.preview&&!game.classList.contains('finale'))list.push(['film',preview?'体験を終了':'大当たり体験',()=>experience(!preview)]);
       if(preview)return list;
       if(!standby){
         if(!questionMs&&!questionDelay)list.push(['mode',auto?'手動に切替':'自動に切替',()=>mode.click()],
          ['normal',ordinary?'物語に戻る':'通常モード',()=>ordinary?story.click():normal.click()],
          ['vibration','振動 '+(vibration?'ON':'OFF'),()=>feel.click(),vibration],
          ['size',game.classList.contains('np-focus')?'元に戻す':'映像を拡大',()=>focus.click()])
       }
       list.push(['help','遊び方',()=>how.click()]);
       if(!player?.motionFailed&&!again.hidden&&!openMain)list.push(['retry',again.textContent==='再接続'?'本編に再接続':'本編を開く',()=>again.click()]);
       if(!standby||loading)list.push(['back',standby?'読込を中止':'閉じる',()=>leave.click()]);
       return list
     };
     panel=w.TNControls({root:game,play:action,sound,items:choices,bridge:film?.bridge,projection:film?.projection,
       challenge:{
         ready:()=>!dead&&visible&&!blocked()&&!standby&&!loading&&!preview&&!questionMs&&!questionDelay&&!requested&&!challenge,
         afterBonus:()=>bonus>0,
         status:()=>challenge?'通常回転に反映':requested?'継続終了後':preview?'体験終了後':questionMs||questionDelay?'選択後':standby&&!loading?'開始後に遊べます':'準備中',
         finish(answer){challenge=answer.result}
       },
       menuChange:on=>{menuOpen=on;sync()}});
     done=document.createElement('button');done.type='button';done.className='np-done';
     done.textContent='閉じる';done.onclick=()=>showHelp(false);guide.prepend(done);
     guide.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();showHelp(false)}}
   }
   function message(state,text){
     if(state==='active'||state==='loading')closeCloset(false);
     if(preview)experience(false);
     if(state==='active'||state==='loading')clearVisit();
     if(unified&&state==='active'){
       challenge='';panel?.dismiss(false);
       boot=true;lineup(false);clearPrompt();
       installed=true;
       if(help)showHelp(false);
       return
     }
     openMain=installed&&state==='idle'&&text==='本編を閉じました。';
     if(state==='failed')installed=false;
     if(unified&&state==='idle'&&text==='本編を閉じました。'){boot=false;lineup(false);hold=false}
     notice=state==='failed'?'本編は「その他」から再接続':'';
     loading=state==='loading'||unified&&state==='idle'&&!text;
     if(unified){
       if(loading){boot=true;standby=true;local=false;lineup(true);game.classList.add('np-standby')}
       if(state==='failed'&&help)showHelp(false);
       if(state!=='loading')panel?.dismiss(false);
       renderLine();controls()
     }
     const percent=text.match(/\d+%/);
     const problem=state==='failed',canRetry=problem||state==='idle'&&!!text&&!text.startsWith('本編未連携');
     if(!unified&&game.classList.contains('np-pending')!==(state==='loading')){
       game.classList.toggle('np-pending',state==='loading');film?.refresh()
     }
     const label=loading?(unified?'全員モードを準備中':'040 本編を準備中')+(percent?'　'+percent[0]:''):
       panel&&problem?text+'　「その他」から再接続':
       panel&&openMain?'「開始」で本編へ':
       panel&&(text==='本編未連携'||text==='本編を閉じました。')?'序章から遊べます':text;
     if(q('.np-info span').textContent!==label)q('.np-info span').textContent=label;
     if(canRetry)again.textContent=problem?'再接続':'本編を開く';
     if(again.hidden===!!canRetry)again.hidden=!canRetry;
     if(info.hidden===!!label)info.hidden=!label;
     autoStart();if(local)controls()
   }
   showPoints();renderLine();controls();
   const requestAudio=event=>{if(event?.target!==sound&&!sound.contains?.(event?.target))unlock(true)};
   const gestures=['pointerdown','pointerup','touchend','keydown'];
   for(const name of gestures)document.addEventListener(name,requestAudio,{passive:true});
   const sessionChange=()=>{
     if(!activeAudio||dead)return;
     if(nav.audioSession.state==='active')unlock();
     else{resetSound();soundLabel()}
   };
   nav?.audioSession?.addEventListener?.('statechange',sessionChange);
   return {
     root:game,message,music,
     useCast(sheets){
       if(sheets?.movie66?.plates?.['stride-d']&&openingCast)openingMs=0;
       return film?.useCast?.(sheets)
     },isSoundOn:()=>audio,isPaused:()=>hold,
     setPaused(on){
       if(hold===on||dead)return;
       hold=paused=on;sync()
     },
     show(on){
       if(on===visible||dead)return;
       if(on){film?.projection?.TNCut66?.retryCast?.();film?.resumeWear?.();dress();song=null;stopSong();opening=openingSpins;readAudio()}
       else {closeCloset(false);panel?.dismiss(false);if(preview)experience(false);parkAward()}
       visible=on;if(on)autoStart();sync()
     },
     destroy(){
       dead=true;closeCloset(false);panel?.destroy?.();film?.destroy();
       for(const name of gestures)document.removeEventListener(name,requestAudio);
       nav?.audioSession?.removeEventListener?.('statechange',sessionChange);
       sync();game.remove()
     }
   }
 }
 function equipment(key){
   if(!key)return {};
   try{return wardrobe(JSON.parse(localStorage.getItem(key+'/prologue-1'))?.closet).equipped}
   catch{return {}}
 }
 w.TNPrologue={mount,draw,scenes,equipment};
})(window);
