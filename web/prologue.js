// A small self-contained episode. Its local score is separate from rides and the private game.
((w)=>{
 'use strict';
 const scenes=[
   ['北新地　午前５時','赤い傘の客','「中之島の公会堂まで」'],
   ['北新地　午前５時','乗務員','「正面玄関でいいですか？」'],
   ['淀屋橋　橋のたもと','赤い傘の客','「はい。娘が待ってるんです」'],
   ['中之島　降車後','乗務員','「後ろの席に、封筒と鍵が……」'],
   ['中之島　降車後','封筒の表書き','「初舞台を迎える娘へ」'],
   ['中之島　降車後','乗務員','「赤い傘のお客さんや。届けよ！」'],
   ['公会堂　正面玄関','係員','「赤い傘の方なら、楽屋口へ」'],
   ['公会堂　楽屋口','乗務員','「この鍵、お忘れやないですか？」'],
   ['公会堂　楽屋口','赤い傘の客','「娘の楽器ケースの鍵なんです」'],
   ['公会堂　夜明け','娘','「これで舞台に立てます！」'],
   ['公会堂　夜明け','乗務員','「ほな、頑張ってな」'],
   ['公会堂　夜明け','午前６時','窓からバイオリンの音が響いた。'],
   ['道頓堀　午後７時','乗客','「この写真の場所へ行けますか？」'],
   ['道頓堀　午後７時','乗務員','「観覧車が写ってますね」'],
   ['道頓堀　午後７時','乗客','「父が若い頃に撮った写真です」'],
   ['車内　古い写真','乗客','「同じ場所で花火を撮りたくて」'],
   ['車内　古い写真','乗務員','「港のそばに、この観覧車……」'],
   ['車内　古い写真','乗務員','「天保山や。海側へ回りましょ」'],
   ['天保山　海岸通','乗客','「あの街灯も、写真と一緒！」'],
   ['天保山　海岸通','乗務員','「ちょうど始まりましたね」'],
   ['天保山　海岸通','乗客','「今度は私が、ここから撮るね」'],
   ['天保山　海岸通','午後８時','白い花火が夜空に開いた。'],
   ['天保山　海岸通','乗客','「撮れた！　父と同じ景色です」'],
   ['天保山　海岸通','乗客','「帰ったら、父に見せますね」']
 ];
 const prizes=[100,40,20,10];
 function draw(rand=Math.random){
   const target=Math.floor(rand()*4),r=rand();
   const jackpot=r<.025,hit=r<.21;
   const reach=hit||r<.36, a=jackpot?0:hit?1+target%3:target;
   const other=()=>(a+1+Math.floor(rand()*3))%4;
   return {reach,jackpot,faces:[a,reach?a:other(),hit?a:other()],win:hit?prizes[a]:0};
 }
 const symbols=[
  '<path fill="url(#nr)" stroke="#631020" stroke-width="4" d="M7 10Q27 17 46 11L55 6L62 16Q43 27 36 48L14 50Q22 36 41 21Q23 28 13 24L8 30L3 28Z"/><path d="M9 14Q37 20 54 10L57 14Q37 30 32 44L22 46Q28 35 47 17Q29 25 10 21Z" fill="none" stroke="#ffde8e" stroke-width="2"/>',
  '<path d="M3 27Q28 -2 61 25Q29 53 3 27Z" fill="#310d2a" stroke="#ff4669" stroke-width="3"/><circle cx="32" cy="26" r="15" fill="url(#nr)" stroke="#7b0825" stroke-width="2"/><path d="M32 13Q22 26 32 39Q42 26 32 13Z" fill="#120818"/><circle cx="26" cy="20" r="4" fill="white"/>',
  '<path d="M3 21L16 8H48L61 21L32 47Z" fill="url(#nd)" stroke="#132750" stroke-width="3"/><path d="M4 21H60M16 9L32 46L48 9M21 21L32 9L43 21" stroke="#bcecff" fill="none" stroke-width="2"/><path d="M7 20L17 10L21 20Z" fill="white"/>',
  '<circle cx="32" cy="11" r="6" fill="#955117"/><circle cx="32" cy="40" r="8" fill="#743317"/><path d="M9 37Q15 32 16 22A16 14 0 0 1 48 22Q49 32 55 37L56 42Q32 38 8 42Z" fill="url(#ng)" stroke="#703712" stroke-width="3"/><path d="M13 35Q32 31 51 35" fill="none" stroke="#fff9aa" stroke-width="2"/>'
 ];
 const names=['７','赤い目','ダイヤ','ベル'];
 function mount(host,{key,blocked,retry}){
   const game=document.createElement('section');
   game.className='np';game.setAttribute('aria-label','大阪腐種　序章　赤い傘の忘れ物');
   const gradient=(id,colors)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
   game.innerHTML='<svg class="np-defs" aria-hidden="true"><defs>'+gradient('nr',['ffbe75','ff2540','8f0029','ff2345'])+gradient('nd',['c4faff','24beff','01247c','40ecff'])+gradient('ng',['fff19c','ffaf15','fff7b1','c26b03','ffcf40'])+'</defs></svg>'+
   '<div class="np-scene"><div class="np-art"></div><div class="np-copy"><h2>大阪<span>腐</span>種</h2><div class="np-chapter">序章　赤い傘の忘れ物</div><div class="np-where"></div></div><div class="np-line"><b></b><span></span></div><div class="np-flash" hidden></div></div>'+
   '<div class="np-deck"><div class="np-count"><small>序章 pt</small><strong>0</strong></div><div class="np-reels" role="img" aria-label="リール"></div><div class="np-count"><small>WIN</small><strong>0</strong></div></div>'+
   '<div class="np-controls"><button type="button" class="np-mode">自動</button><button type="button" class="np-sound">音量 OFF</button><button type="button" class="np-action">一時停止</button><button class="np-how" type="button" aria-label="遊び方と本編の開き方" aria-expanded="false">？</button></div>'+
   '<div class="np-guide" hidden><b>序章の遊び方</b><p>中央に同じ図柄が３つ並ぶと当たり。７が揃うと30連に突入。NEXT！は次の回転で再びリーチになります。手動では「回す」の後、左・中・右の順で止めてください。リーチ中に右を押すと、演出の後で止まります。</p><p>序章のポイントはこの端末のゲーム専用です。乗車記録や本編のポイントには影響しません。</p><b>大阪腐種 046 本編</b><p>初回は、チャットで届いた「本編を連携する」リンクを同じブラウザで開いてください。記録画面で約106 MBを自動取得し、準備ができると本編に切り替わります。</p></div>'+
   '<div class="np-info" hidden><span role="status"></span><button hidden type="button">本編を開く</button></div>';
   host.append(game);
   const q=s=>game.querySelector(s);
   const reels=q('.np-reels'),mode=q('.np-mode'),action=q('.np-action'),sound=q('.np-sound'),flash=q('.np-flash');
   const score=q('.np-count strong'),win=q('.np-count:last-child strong');
   const info=q('.np-info'),again=q('.np-info button');
   const storage=key+'/prologue-1';
   let auto=true,audio=false,pt=0,chapter=0,help=false,bonus=0,bonusWin=0;
   let suspense=0,queued=false,continuing=false,nextChance=false;
   try{
     const saved=JSON.parse(localStorage.getItem(storage));
     if(saved){
       if(Number.isSafeInteger(saved.pt)&&saved.pt>=0)pt=saved.pt;
       if(scenes[saved.at]&&Number.isInteger(saved.at))chapter=saved.at;
       if(Number.isInteger(saved.bonus)&&saved.bonus>=1&&saved.bonus<=30){
         bonus=saved.bonus;bonusWin=Number.isInteger(saved.bonusWin)?saved.bonusWin:100
       }
       auto=saved.auto!==false;audio=saved.audio===true;
     }
   }catch{}
   const save=()=>{try{localStorage.setItem(storage,JSON.stringify({pt,at:chapter,auto,audio,bonus,bonusWin}))}catch{}};
   let ac,muted=false,beat=0,nextBeat=0;
   function unlock(){
     if(!audio||muted||blocked())return;
     try{
       if(!ac)ac=new (w.AudioContext||w.webkitAudioContext)();
       if(ac.state!=='running')ac.resume().catch(()=>{});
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
   function renderLine(){
     const [place,who,line]=scenes[chapter],page=chapter%12;
     const title=chapter<12?'赤い傘の忘れ物':'父の見た花火';
     game.classList.toggle('harbour',chapter>=12);
     game.classList.toggle('rainy',chapter<3);
     game.setAttribute('aria-label','大阪腐種　序章　'+title);
     q('.np-chapter').textContent='序章　'+title;
     q('.np-art').style.backgroundPosition='center '+(page<3?0:page<6?50:100)+'%';
     q('.np-where').textContent=place;
     q('.np-line b').textContent=who;q('.np-line span').textContent=line;
   }
   const columns=[0,1,2].map(i=>{
     const cell=document.createElement('div');reels.append(cell);
     const strip=document.createElement('div');cell.append(strip);
     for(let j=0;j<8;j++){
       const badge=document.createElement('span');
       badge.innerHTML='<svg viewBox="0 0 64 54" aria-hidden="true">'+symbols[j%4]+'</svg>';
       strip.append(badge)
     }
     return {cell,strip}
   });
   function settle(i,id){
     const {cell,strip}=columns[i];
     strip.style.transform='translateY('+((id===0?4:id)*-12.5)+'%)';
     cell.classList.remove('rolling');
   }
   [0,2,3].forEach((v,i)=>settle(i,v));
   let dead=false,visible=false,paused=!auto&&!bonus,clock=null,stops=0,round=null,rounds=0,elapsed=0,delay=460;
   function controls(){
     mode.textContent=auto?'自動':'手動';mode.setAttribute('aria-pressed',String(auto));
     sound.textContent=audio?'音量 ON':'音量 OFF';sound.setAttribute('aria-pressed',String(audio));
     action.textContent=paused?(auto||bonus?'再開':nextChance?'次の挑戦':'回す'):auto||bonus?'一時停止':queued?'停止予約済み':['左を止める','中を止める','右を止める'][stops]||'回す';
   }
   function banner(text,style=''){
     flash.hidden=!text;flash.textContent=text;flash.className='np-flash '+style;
   }
   function prizeBoard(){
     const label=bonus?'残り '+bonus+' 回':'30連達成';
     banner(label+'\n＋'+bonusWin.toLocaleString('ja-JP')+' pt','gold rush');
   }
   function roll(){
     round=draw();stops=0;elapsed=0;suspense=0;queued=false;
     continuing=nextChance;nextChance=false;
     if(bonus){
       const v=1+bonus%3;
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
       if(bonus&&bonus%4===0){chapter=(chapter+1)%scenes.length;renderLine()}
       prizeBoard();
       if(!bonus){game.classList.remove('bonus');game.classList.add('finale');if(!auto)paused=true}
       delay=bonus?620:2100
     }else{
       rounds++;
       if(result.jackpot){
         bonus=30;bonusWin=result.win;game.classList.add('bonus','rainbow');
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
         if(!auto)paused=true;
       }
       if(rounds%2===0){chapter=(chapter+1)%scenes.length;renderLine()}
     }
     save();if(paused)sync();else controls()
   }
   function tick(){
     if(dead||!visible||paused||blocked())return;
     if(audio&&nextBeat<=0){
       const root=[110,87.31,130.81,98][(beat>>3)%4],r=beat%8;
       if(!r)note(root,1.7,.06,'triangle');
       note(root*(bonus?[2,3,4,5,6,5,4,3]:[2,3,4,4.75,6,4.75,4,3])[r],.52,.024);
       beat++;nextBeat=bonus?180:390
     }
     nextBeat-=40;
     if(!round){delay-=40;if(delay<=0)roll();return}
     if(round.reach&&stops===2){
       suspense+=40;
       if(suspense===480&&(round.faces[0]===0||continuing)){
         game.classList.add('hot');banner('激アツ','gold');note(1175,.35)
       }
       if((queued||auto)&&suspense>=1120)land();
       return
     }
     if(!auto&&!bonus)return;
     elapsed+=40;
     const target=bonus?[360,760,1200]:[340,690,1030];
     if(elapsed>=target[stops])land()
   }
   function sync(){
     const running=visible&&!help&&!paused&&!dead&&!blocked();
     game.classList.toggle('frozen',!running);
     if(running&&clock===null)clock=setInterval(tick,40);
     if(!running&&clock!==null){clearInterval(clock);clock=null}
     if(!running||!audio)ac?.suspend().catch(()=>{});
     else if(ac?.state==='suspended')ac.resume().catch(()=>{});
     controls()
   }
   const how=q('.np-how'),guide=q('.np-guide');
   function showHelp(value){
     help=value;guide.hidden=!help;
     how.setAttribute('aria-expanded',String(help));how.textContent=help?'×':'？';
     mode.disabled=action.disabled=sound.disabled=help;
     sync()
   }
   how.onclick=()=>{if(visible&&!blocked())showHelp(!help)};
   action.onclick=()=>{
     if(!visible||blocked())return;
     unlock();
     if(auto||bonus)paused=!paused;
     else if(!round){paused=false;roll()}
     else if(stops===2&&round.reach&&suspense<1120)queued=true;
     else land();
     sync()
   };
   mode.onclick=()=>{
     if(!visible||blocked())return;
     unlock();auto=!auto;
     if(!bonus)paused=!auto&&!round;
     save();sync()
   };
   sound.onclick=()=>{
     if(!visible||blocked())return;
     audio=!audio;unlock();note(660,.3);save();sync()
   };
   again.onclick=()=>{if(visible&&!blocked())retry()};
   function message(state,text){
     const percent=text.match(/\d+%/);
     const problem=state==='failed',canRetry=problem||state==='idle'&&!!text;
     const label=state==='loading'?'本編を準備中'+(percent?'　'+percent[0]:''):text;
     if(q('.np-info span').textContent!==label)q('.np-info span').textContent=label;
     if(again.hidden===!!canRetry)again.hidden=!canRetry;
     if(info.hidden===!!label)info.hidden=!label
   }
   score.textContent=pt.toLocaleString('ja-JP');score.classList.toggle('compact',pt>=10000);renderLine();controls();
   if(bonus){game.classList.add('bonus');prizeBoard()}
   const requestAudio=()=>{if(visible&&audio&&!paused&&!help)unlock()};
   document.addEventListener('pointerdown',requestAudio,{passive:true});
   return {
     root:game,message,
     show(on){
       if(on===visible||dead)return;
       visible=on;muted=!on;sync()
     },
     destroy(){
       dead=true;document.removeEventListener('pointerdown',requestAudio);sync();ac?.close().catch(()=>{});game.remove()
     }
   }
 }
 w.TNPrologue={mount,draw};
})(window);
