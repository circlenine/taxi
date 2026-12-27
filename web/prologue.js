// A small self-contained episode. Its local score is separate from rides and the private game.
((w)=>{
 'use strict';
 // The six drivers take turns over the radio. Passenger and narrator lines
 // leave that order intact, including at the wrap from the harbour to the bridge.
 const scenes=[
   ['北新地　早朝','赤い傘の客','「中之島の中央公会堂まで」'],
   ['淀屋橋　車内','赤い傘の客','「今日、娘が初舞台なんです」'],
   ['中之島　降車後','ポンコツ','「赤い傘の人、封筒を忘れてる！」'],
   ['中之島　無線','カイト','「封筒に何か書いてへん？」'],
   ['公会堂　車内','封筒の表','「初舞台を迎える娘へ」'],
   ['公会堂　正面','シュン','「赤い傘の人、裏へ回らはったよ」'],
   ['楽屋口　無線','アナル','「ここにおるよ。呼び止めとくね」'],
   ['公会堂　無線','ジンキチ','「ポンコツ、封筒を楽屋口まで頼む！」'],
   ['楽屋口　手渡し','赤い傘の客','「ありがとう！　楽器ケースの鍵なの」'],
   ['公会堂　楽屋','娘','「開いた！　これで本番に間に合う！」'],
   ['公会堂　表通り','ダイスケ','「みんな、窓開けてみ。聞こえるか？」'],
   ['中之島　朝','終幕','六台の車に、バイオリンの音が届いた。'],
   ['道頓堀　夕方','乗客','「父が撮った写真です。ここに行けますか？」'],
   ['道頓堀　無線','ポンコツ','「海沿いに観覧車があるの、どこだっけ？」'],
   ['道頓堀　車内','乗客','「同じ場所で花火を撮りたくて」'],
   ['道頓堀　無線','カイト','「海のそば？　それなら大阪港やな」'],
   ['大阪港　無線','シュン','「天保山の大観覧車に違いないわ」'],
   ['天保山　無線','アナル','「海側の遊歩道から花火が見えるよ」'],
   ['天保山　遊歩道','乗客','「あの街灯、写真と同じだ！」'],
   ['天保山　無線','ジンキチ','「始まったぞ！　最初は赤じゃ」'],
   ['天保山　遊歩道','乗客','「父が撮ったのは白い花火なんです」'],
   ['天保山　無線','ダイスケ','「白いやつ、上がったで。今や！」'],
   ['天保山　遊歩道','乗客','「撮れた！　父と同じ景色！」'],
   ['天保山　帰り道','乗客','「帰ったら、二枚並べて父に見せます」'],
   ['戎橋　深夜','ポンコツ','「青い手袋の子が迷子だ。今、一緒にいる」'],
   ['戎橋　無線','カイト','「交番に連絡するわ。戎橋で待っててや」'],
   ['日本橋　無線','シュン','「こっちに子どもを捜してる人がおる！」'],
   ['道頓堀　無線','アナル','「その人、何か手に持っとらん？」'],
   ['日本橋　無線','ジンキチ','「青い手袋じゃ。片方しかないぞ」'],
   ['難波　無線','ダイスケ','「ポンコツ、その子の手袋は両手にある？」'],
   ['戎橋　北詰','ポンコツ','「右手だけだ。左のを落としたって」'],
   ['戎橋　無線','カイト','「ほな、そっちのは左手用か？」'],
   ['日本橋　無線','シュン','「左手用や！　今から戎橋に向かうって」'],
   ['日本橋　無線','アナル','「じゃあ、うちが戎橋まで乗せてくよ」'],
   ['戎橋　北詰','ジンキチ','「お母さんじゃ！　あの子、笑うとる」'],
   ['道頓堀　再会','ダイスケ','「両手ぬくなったな。手ぇつないで帰りや」']
 ];
 const prizes=[100,40,20,10,30,15];
 const order=[0,1,5,4,2,3];
 const names=['カイトの赤７','ダイスケの紅眼','アナルの水晶','ポンコツのベル','シュンの彼岸花','ジンキチの仮面'];
 function draw(rand=Math.random,opening=false){
   const seed=rand(),target=Math.floor(seed*6),r=rand();
   const jackpot=!opening&&r<.025,hit=r<.21;
   const reach=hit||r<.36, a=jackpot?0:hit?1+Math.floor(seed*5):target;
   const other=()=>(a+1+Math.floor(rand()*5))%6;
   return {reach,jackpot,faces:[a,reach?a:other(),hit?a:other()],win:hit?prizes[a]:0};
 }
 function mount(host,{key,blocked,retry}){
   const game=document.createElement('section');
   game.className='np';game.setAttribute('aria-label','大阪腐種　序章　赤い傘の忘れ物');
   const reelBadge=n=>'<canvas width="464" height="192" aria-hidden="true" data-reel="'+order[n]+'"></canvas>';
   const legend=names.map((name,i)=>'<div>'+reelBadge(i)+'<span>'+name+'</span><strong>'+prizes[i]+' pt</strong></div>').join('');
   game.innerHTML='<div class="np-scene"><canvas class="np-film" width="960" height="416" aria-hidden="true"></canvas><div class="np-copy"><h2>大阪<span>腐</span>種</h2><div class="np-chapter">序章　赤い傘の忘れ物</div><div class="np-where"></div></div><div class="np-line"><b></b><span></span></div><div class="np-flash" hidden></div></div>'+
   '<div class="np-deck"><div class="np-count"><small>序章 pt</small><strong>0</strong></div><div class="np-reels" role="img" aria-label="リール"></div><div class="np-count"><small>WIN</small><strong>0</strong></div></div>'+
   '<div class="np-controls"><button type="button" class="np-mode">自動</button><button type="button" hidden class="np-resume">前回の30連を再開</button><button type="button" class="np-sound">音量 OFF</button><button type="button" class="np-action">停止</button><button class="np-how" type="button" aria-expanded="false">遊び方・配当表</button></div>'+
   '<div class="np-guide" hidden><b>序章の配当表</b><div class="np-rates">'+legend+'</div><b>全員モード</b><p>六人の運転手が無線で協力する、三つの短い物語です。通常の回転を２回進めると、次のセリフに移ります。</p><b>遊び方</b><p>中央に同じ図柄が３つ並ぶと当たり。７が揃うと30連に突入。NEXT！は次の回転で再びリーチになります。手動では「回す」の後、左・中・右の順で止めてください。リーチ中に右を押すと、演出の後で止まります。</p><p>自動再生では、画面を開いて最初の12回転、本編の読み込み中、前回の30連が残っている間は、新しい30連に入りません。途中で閉じた30連は「前回の30連を再開」で続きから遊べます。表示されるのは残りの回転数と、その30連で獲得した合計です。</p><p>序章のポイントはこの端末のゲーム専用です。乗車記録や本編のポイントには影響しません。</p><b>大阪腐種 040 本編</b><p>本人連携が済むと、TA卍INOTEのこの枠で本編が始まります。初回は約99 MBを自動で読み込みます。未連携のときは序章が流れます。</p></div>'+
   '<div class="np-info" hidden><span role="status"></span><button hidden type="button">本編を開く</button></div>';
   host.append(game);
   const q=s=>game.querySelector(s);
   const reels=q('.np-reels'),mode=q('.np-mode'),action=q('.np-action'),sound=q('.np-sound'),flash=q('.np-flash');
   const score=q('.np-count strong'),win=q('.np-count:last-child strong');
   const info=q('.np-info'),again=q('.np-info button');
   const resume=q('.np-resume'),storage=key+'/prologue-1',soundKey=key+'/bg.story21.sound27';
   // An interrupted award remains available by choice. Keep it separate from
   // live play so a normal save (or a second win) cannot erase the remainder.
   const pending=[];
   function remember(n,total){
     if(Number.isInteger(n)&&n>=1&&n<=30)pending.push({n,total:Number.isSafeInteger(total)&&total>=100?total:100});
   }
   const openingSpins=12;
   let requested=false,opening=openingSpins,loading=false;
   let half=false,auto=true,audio=false,pt=0,chapter=24,help=false,bonus=0,bonusWin=0;
   let suspense=0,queued=false,continuing=false,nextChance=false;
   try{
     const saved=JSON.parse(localStorage.getItem(storage));
     if(saved){
       if(Number.isSafeInteger(saved.pt)&&saved.pt>=0)pt=saved.pt;
       if(saved.six&&scenes[saved.at]&&Number.isInteger(saved.at)){
         chapter=saved.at;half=saved.half===true
       }
       remember(saved.bonus,saved.bonusWin);
       if(Array.isArray(saved.pending))for(const p of saved.pending)remember(p?.n,p?.total);
       auto=saved.auto!==false;audio=saved.audio===true;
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
   const save=()=>{try{localStorage.setItem(storage,JSON.stringify({pt,at:chapter,half,six:true,auto,audio,bonus,bonusWin,pending}))}catch{}};
   let ac,muted=false,beat=0,nextBeat=0,awardBeat=0;
   function unlock(){
     if(!audio||muted||blocked()||dead||help||!visible||paused&&(auto||bonus||requested))return;
     try{
       if(!ac||ac.state==='closed'){
         ac=new (w.AudioContext||w.webkitAudioContext)();
         ac.onstatechange=()=>{
           if(dead)return;
           if(ac.state==='running'){
             if(!audio||!visible||help||muted||blocked()||paused&&(auto||bonus||requested))ac.suspend().catch(()=>{});
             else nextBeat=0;
           }
           soundLabel()
         }
       }
       if(ac.state!=='running')ac.resume().then(()=>{if(!dead)soundLabel()}).catch(()=>{});
     }catch{}
   }
   function note(freq,len=.13,volume=.045,type='sine'){
     if(!audio||muted||ac?.state!=='running')return;
     const voice=ac.createOscillator(),gain=ac.createGain(),now=ac.currentTime;
     voice.type=type;voice.frequency.value=freq;
     gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.012);
     gain.gain.exponentialRampToValueAtTime(.0001,now+len);
     voice.connect(gain).connect(ac.destination);voice.start(now);voice.stop(now+len+.01)
   }
   // The small edition can play before any private media has loaded.
   // Keep the score on the reel clock, with no loop timers left on hide.
   const theme=[
     [64,67,69,72,71,67,64,62],[60,64,67,71,72,71,67,64],
     [59,62,67,69,71,74,71,69],[66,69,74,76,74,69,66,62]
   ];
   const hz=n=>440*2**((n-69)/12);
   function scoreBeat(){
     if(bonus){
       const bar=Math.floor(awardBeat/8)%4,step=awardBeat%8;
       const bass=[45,41,43,38][bar],lift=bonus<=10;
       if(step%2===0)note(hz(bass+(step===4?12:0)),.38,.064,'triangle');
       if(!step||step===4){
         note(hz(bass+19),.7,.021);
         note(hz(bass+(!bar?15:16)),.68,.023)
       }
       const melody=theme[bar][step];
       note(hz(melody),.35,step%2?.032:.048,'triangle');
       if(lift||step===0)note(hz(melody+12),.38,.012);
       awardBeat++;nextBeat=lift?160:200
     }else{
       const root=[110,87.31,130.81,98][(beat>>3)%4],r=beat%8;
       if(!r)note(root,1.7,.06,'triangle');
       note(root*[2,3,4,4.75,6,4.75,4,3][r],.52,.024);
       beat++;nextBeat=390
     }
   }
   function renderLine(){
     const [place,who,line]=scenes[chapter];
     const title=chapter<12?'赤い傘の忘れ物':chapter<24?'父の見た花火':'青い手袋';
     game.classList.toggle('harbour',chapter>=12&&chapter<24);
     game.classList.toggle('rainy',chapter<3);
     game.setAttribute('aria-label','大阪腐種　序章　全員モード　'+title);
     q('.np-chapter').textContent='全員モード　'+title;
     q('.np-where').textContent=place;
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
     strip.style.transform='translateY('+((id===0?6:id)*(-100/12))+'%)';
     cell.classList.remove('rolling');
   }
   [3,0,4].forEach((v,i)=>settle(i,v));
   const film=w.TNFilm?.mount(game);
   function paint(dt=0){
     if(!film)return;
     const phase=bonus?'bonus':game.classList.contains('finale')?'finale':game.classList.contains('hot')?'hot':game.classList.contains('reach')?'reach':'';
     film.frame(chapter,scenes[chapter][1],phase,dt,bonus)
   }
   let dead=false,visible=false,paused=!auto,clock=null,stops=0,round=null,elapsed=0,delay=460;
   const needsTap=()=>audio&&ac?.state!=='running'&&!help&&(!paused||!auto&&!bonus&&!requested);
   function soundLabel(){
     const locked=needsTap();
     const label=!audio?'音量 OFF':locked?'音を再開':'音量 ON';
     if(sound.textContent!==label)sound.textContent=label;
     sound.setAttribute('aria-pressed',String(audio&&!locked))
   }
   function controls(){
     mode.textContent=auto?'自動':'手動';mode.setAttribute('aria-pressed',String(auto));
     soundLabel();
     resume.hidden=!pending.length||!!bonus;
     resume.disabled=help||requested;
     resume.textContent=requested?'停止後に再開':'前回の30連を再開';
     const automatic=auto||bonus||requested;
     const name=paused?(automatic?'再開':nextChance?'次の挑戦':'回す'):automatic?'一時停止':queued?'停止予約済み':['左を止める','中を止める','右を止める'][stops]||'回す';
     action.setAttribute('aria-label',name);
     action.textContent=({'一時停止':'停止','停止予約済み':'予約中','左を止める':'左停止','中を止める':'中停止','右を止める':'右停止','次の挑戦':'次へ'})[name]||name;
   }
   function banner(text,style=''){
     flash.hidden=!text;flash.textContent=text;flash.className='np-flash '+style;
   }
   function prizeBoard(){
     const label=bonus?'30連　残り '+bonus+' 回':'30連達成';
     banner(label+'\n累計 ＋'+bonusWin.toLocaleString('ja-JP')+' pt','gold rush');
   }
   function beginResume(){
     const saved=pending.shift();
     requested=false;bonus=saved.n;bonusWin=saved.total;paused=false;delay=1100;
     game.classList.remove('rainbow','finale','won','lost','reach','hot');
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
     const ordinaryOnly=auto&&(loading||opening>0||pending.length>0);
     if(!bonus&&opening>0)opening--;
     round=draw(Math.random,ordinaryOnly);stops=0;elapsed=0;suspense=0;queued=false;
     continuing=nextChance;nextChance=false;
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
     game.classList.remove('rainbow','finale','hot');
     if(!bonus)banner(continuing?'NEXT！':'','red');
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
     score.textContent=pt.toLocaleString('ja-JP');
     score.classList.toggle('compact',pt>=10000);
     win.textContent=result.win;
     game.classList.remove('reach','hot');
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
       half=!half;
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
       if(!half){chapter=(chapter+1)%scenes.length;renderLine()}
     }
     save();if(paused)sync();else controls()
   }
   function tick(){
     if(dead||!visible||help||blocked())return;
     paint(.04);
     if(audio&&ac?.state==='running'&&nextBeat<=0)scoreBeat();
     nextBeat-=40;
     if(paused)return;
     if(!round){delay-=40;if(delay<=0){if(requested)beginResume();else roll()}return}
     if(round.reach&&stops===2){
       suspense+=40;
       if(suspense===480&&(round.faces[0]===0||continuing)){
         game.classList.add('hot');banner('激アツ','gold');note(1175,.35)
       }
       if((queued||auto||requested)&&suspense>=1120)land();
       return
     }
     if(!auto&&!bonus&&!requested)return;
     elapsed+=40;
     const target=bonus?[360,760,1200]:[340,690,1030];
     if(elapsed>=target[stops])land()
   }
   function sync(){
     const running=visible&&!help&&!dead&&!blocked()&&(!paused||!auto&&!bonus&&!requested);
     game.classList.toggle('frozen',!running);
     film?.run(running);if(!dead)paint();
     const ticking=running&&(!paused||audio);
     if(ticking&&clock===null)clock=setInterval(tick,40);
     if(!ticking&&clock!==null){clearInterval(clock);clock=null}
     if(!running||!audio)ac?.suspend().catch(()=>{});
     else unlock();
     controls()
   }
   const how=q('.np-how'),guide=q('.np-guide');
   function showHelp(value){
     help=value;guide.hidden=!help;
     how.setAttribute('aria-expanded',String(help));how.textContent=help?'× 閉じる':'遊び方・配当表';
     mode.disabled=action.disabled=sound.disabled=help;
     sync()
   }
   how.onclick=()=>{if(visible&&!blocked())showHelp(!help)};
   resume.onclick=()=>{
     if(!visible||blocked()||help||requested||bonus||!pending.length)return;
     unlock();
     if(!round)beginResume();
     else{requested=true;paused=false;sync()}
   };
   action.onclick=()=>{
     if(!visible||blocked())return;
     unlock();
     if(auto||bonus||requested)paused=!paused;
     else if(!round){paused=false;roll()}
     else if(stops===2&&round.reach&&suspense<1120)queued=true;
     else land();
     sync()
   };
   mode.onclick=()=>{
     if(!visible||blocked())return;
     unlock();auto=!auto;
     if(!bonus&&!requested)paused=!auto&&!round;
     save();sync()
   };
   sound.onclick=()=>{
     if(!visible||blocked())return;
     // A saved ON preference can still be waiting for a user gesture.
     // In that case the first tap must start sound, not switch it off.
     audio=!audio||needsTap();
     try{localStorage.setItem(soundKey,audio?'1':'0')}catch{}
     nextBeat=0;save();sync();note(660,.3)
   };
   again.onclick=()=>{if(visible&&!blocked())retry()};
   function message(state,text){
     loading=state==='loading';
     const percent=text.match(/\d+%/);
     const problem=state==='failed',canRetry=problem||state==='idle'&&!!text&&!text.startsWith('本編未連携');
     if(game.classList.contains('np-pending')!==(state==='loading')){
       game.classList.toggle('np-pending',state==='loading');film?.refresh()
     }
     const label=state==='loading'?'040 本編を準備中'+(percent?'　'+percent[0]:''):text;
     if(q('.np-info span').textContent!==label)q('.np-info span').textContent=label;
     if(canRetry)again.textContent=problem?'再接続':'本編を開く';
     if(again.hidden===!!canRetry)again.hidden=!canRetry;
     if(info.hidden===!!label)info.hidden=!label
   }
   score.textContent=pt.toLocaleString('ja-JP');score.classList.toggle('compact',pt>=10000);renderLine();controls();
   const requestAudio=event=>{if(event?.target!==sound)unlock()};
   const gestures=['pointerdown','touchend','keydown'];
   for(const name of gestures)document.addEventListener(name,requestAudio,{passive:true});
   return {
     root:game,message,isSoundOn:()=>audio,
     show(on){
       if(on===visible||dead)return;
       if(on){opening=openingSpins;readAudio()}
       else parkAward();
       visible=on;muted=!on;sync()
     },
     destroy(){
       dead=true;film?.destroy();
       for(const name of gestures)document.removeEventListener(name,requestAudio);
       sync();if(ac){ac.onstatechange=null;ac.close().catch(()=>{})}game.remove()
     }
   }
 }
 w.TNPrologue={mount,draw,scenes};
})(window);
