// Adapt each verified player in its isolated frame. The opening and the
// full cabinet share one master switch. Channel levels remain player-owned.
window.TNSlotAudio=function slotAudio(source,name){
 // This factory travels inside the sandbox adapter. Each screen owns its
 // cue cursor. No extra context, timers, permissions or output connections.
 function impact67(emit){
   // [film time, material, peak, pitch, pan]. Short air pulls anticipate
   // contact. Metal, recoil and falling fragments decay on separate beats.
   const cuts={
     'stride-d':[[.52,'air',.11,.95],[1,'hit',.23,.88],[1.14,'steel',.14,1.13],[1.22,'glass',.075,1.32,.26]],
     'stride-s':[[.53,'air',.085,.84,-.18],[.94,'hit',.095,.71],[1.38,'steel',.106,1.65,.33]],
     'stride-k':[[.58,'air',.1,1.15,-.26],[1,'air',.12,1.19],[1.25,'hit',.23,1.01,.34],[1.32,'glass',.12,.87,.33],[1.52,'hit',.1,.74]],
     'stride-a':[[.84,'air',.08,.72],[1.1,'hit',.17,.78],[1.26,'steel',.13,.67,-.1],[1.61,'steel',.1,.95]],
     'stride-j':[[.52,'air',.1,.86,-.24],[.93,'air',.12,1.35],[1.13,'hit',.14,1.49,.37],[1.21,'steel',.1,1.36],[1.53,'hit',.096,.74]],
     'stride-p':[[.63,'air',.11,.86],[1.25,'steel',.1,1.41,.21],[1.39,'hit',.17,.79]],
     'lead-d':[[.45,'steel',.1,1.14],[.82,'hit',.22,.88], [.89,'glass',.095,1.24]],
     'lead-s':[[.54,'steel',.09,1.51],[.96,'steel',.09,1.51]],
     'lead-k':[[.5,'air',.1,.88],[1.11,'hit',.16,1.23],[1.18,'glass',.09,1.38]],
     'lead-a':[[.41,'air',.07,.93],[.94,'hit',.18,.79],[1.18,'steel',.06,1.19]],
     'lead-j':[[.5,'steel',.05,1.41],[.85,'air',.12,1.05],[1.05,'hit',.12,.85]],
     'lead-p':[[.38,'air',.1,.74],[.78,'hit',.13,.87],[1.35,'steel',.08,1.49]],
     'perform-d':[[.49,'air',.11,.73,-.2],[1.06,'hit',.25,.92],[1.16,'glass',.14,1.1,.25]],
     'perform-s':[[.66,'steel',.05,1.32],[1.26,'steel',.12,1.69],[1.49,'hit',.12,1.56]],
     'perform-k':[[.38,'air',.13,1.01,.26],[1.26,'air',.15,1.12,-.34],[1.43,'hit',.21,.88]],
     'perform-a':[[.38,'steel',.13,.68],[.64,'hit',.21,.74],[1.38,'steel',.14,.87]],
     'perform-j':[[.59,'air',.08,1.41],[1.1,'air',.1,.78],[1.33,'steel',.15,.92,-.21]],
     'perform-p':[[.45,'air',.085,.98],[.92,'steel',.08,1.26],[1.23,'hit',.14,.8]],

     breach:[[.73,'air',.12,.86,-.2],[1.05,'hit',.24,.93],[1.14,'glass',.07,.9,.2]],
     parry:[[.78,'air',.13,1.15,.3],[1.05,'steel',.16,1.08,-.15],[1.1,'hit',.13,1.24]],
     umbrella:[[.86,'air',.12,1.38],[1.05,'hit',.1,1.75]],
     grab:[[.74,'air',.085,.94],[1.05,'hit',.17,1.13]],
     double:[[.87,'air',.095,.73,-.27],[1.12,'air',.075,.93,.27]],
     door:[[.76,'steel',.045,.63],[1.05,'hit',.2,.78],[1.28,'hit',.055,1.41]],
     key:[[1.05,'steel',.073,1.44],[1.19,'hit',.066,1.9]],
     flare:[[.63,'air',.13,.71],[1.05,'hit',.17,.84],[1.1,'air',.14,.61]],
     guard:[[.78,'air',.12,1.12],[1.05,'hit',.19,.92],[1.07,'steel',.095,.72]],
     shadow:[[.52,'air',.085,.85,-.2],[1.13,'air',.08,1.25,.22]],
     lunge:[[.75,'air',.11,.91,-.21],[1.45,'hit',.16,.91,.24]],
     strike:[[.43,'air',.085,1.13],[.97,'steel',.145,1.2],[1.16,'glass',.12,.72]],
     claw:[[.49,'air',.085,1.12,-.27],[1.31,'air',.17,1.07,.22],[1.6,'hit',.25,1.1],[1.65,'steel',.1,.87,-.14]],
     dive:[[.76,'air',.105,.61],[1.2,'air',.145,.74],[1.6,'hit',.28,.78],[1.7,'air',.115,.52]],
     clash:[[.33,'steel',.086,1.14,-.24],[.62,'air',.14,1.12],[.917,'hit',.24,.87],[.917,'steel',.18,.91,.19],[1.21,'glass',.055,1.01]],
     riposte:[[.71,'steel',.12,.73,.17],[1.32,'air',.17,1.21,-.23],[2.042,'hit',.265,1.04],[2.08,'steel',.108,1.26,.15]],
     shatter:[[.67,'air',.13,.69],[1.167,'hit',.25,.87],[1.18,'glass',.17,1,-.15],[1.86,'glass',.085,.77,.23]]
   };
   // Four small mono samples, made lazily and shared across all shots.
   // Fixed noise seed keeps repeated renders independent of the slot RNG.
   const bank=new Map();
   function sample(ac,key){
     if(bank.has(key))return bank.get(key);
     const rate=16000,seconds={air:.44,hit:.31,steel:.5,glass:.55}[key];
     const buf=ac.createBuffer(1,Math.round(rate*seconds),rate),out=buf.getChannelData(0);
     const {exp,sin,imul,min,max,abs}=Math,tau=Math.PI*2,end=out.length-1;
     let seed=67,lo=0,hi=0,peak=.001;
     for(let i=0;i<out.length;i++){
       const t=i/rate,x=i/end;
       seed=(imul(1664525,seed)+1013904223)>>>0;
       const noise=seed/2147483648-1;
       lo+=.084*(noise-lo);hi+=(.19+.56*x)*(noise-hi);
       let v=0;
       if(key==='air'){
         v=(hi-lo)*x*x*x*x*(1-x)*(1-x)
       }else if(key==='hit'){
         const phase=tau*(76*t+2.5*(1-exp(-49*t)));
         v=(sin(phase)+.42*sin(phase*2.11)+lo)*exp(-19*t)+noise*exp(-105*t)
       }else if(key==='steel'){
         v=(sin(947*tau*t)+.74*sin(1526*tau*t)+.46*sin(2918*tau*t))*exp(-9*t)+noise*exp(-93*t)
       }else{
         // Uneven, increasingly quiet impacts of individual pieces.
         v=hi*exp(-19*t);
         for(let n=1;n<=8;n++){
           const d=t-.007*n*n;
           if(d<0)break;
           if(d<.085)v+=sin((1520+n%3*670+n*91)*tau*d)*exp(-63*d)/(1+n*.35)
         }
       }
       out[i]=v*min(1,i/17,(end-i)/215);peak=max(peak,abs(out[i]))
     }
     for(let i=0;i<out.length;i++)out[i]/=peak;
     bank.set(key,buf);return buf
   }
   let shot,last=-1,next=0;
   return (id,u,ac,bus,enabled)=>{
     if(!Number.isFinite(u)||u<0)return;
     const cues=cuts[id];
     if(!Array.isArray(cues))return;
     if(shot!==id||u<last-.25){shot=id;next=0}
     last=u;
     while(next<cues.length&&cues[next][0]<=u){
       const [at,key,level,rate,pan=0]=cues[next++];
       // Consume muted or missed frames, so a seek or unlock never plays
       // a burst of earlier impacts. No cues scheduled beyond this frame.
       if(!enabled||!bus||ac?.state!=='running'||u-at>.115)continue;
       try{
         const buf=sample(ac,key);
         if(emit){emit(buf,level,rate,false,false,0,0,pan);continue}
         const node=ac.createBufferSource(),gain=ac.createGain();
         node.buffer=buf;node.playbackRate.value=rate;gain.gain.value=level*.62;
         node.connect(gain);gain.connect(bus);
         node.onended=()=>{node.disconnect();gain.disconnect()};
         node.start()
       }catch{/* An audio interruption must never stop the film. */}
     }
   }
 }
 if(!arguments.length)return impact67;
 switch(name){
 case 'game.js':
   return source
     // Defer restoration until the parent has hidden the opening film. The
     // last toggle may be newer than the save snapshot that booted the frame.
     .replace("let wantsSound=record('sound27')==='1',",
       "const savedSound57=record('sound27');let wantsSound=false,")
     .replace("const waiting=wantsSound&&(muted||(!paused&&!audio.running()));",
       "const waiting=wantsSound&&(muted||(!paused&&!audio.heard59()));")
     .replace("const state=waiting?'音声 再開'", "const state=paused&&wantsSound?'音声 休止':waiting?'音を 出す'")
     // Output can be suspended while the player still wants the next
     // explicitly launched clip to be audible. Keep both states distinct.
     .replace("pressed(b,!waiting&&!muted);","b.dataset.soundIntent=wantsSound?'1':'0';pressed(b,!paused&&!waiting&&!muted);")
     .replace("b.setAttribute('aria-label',waiting?", "b.setAttribute('aria-label',paused&&wantsSound?'再開時の音声をオフにする':waiting?")
     .replace('paused=!paused;if(paused)feedback.cancel();',
       'paused=!paused;if(!paused&&muted&&wantsSound)listen27();if(paused)feedback.cancel();')
     .replace("if(!muted&&(paused||audio.running()))", "if(!muted&&(paused||audio.heard59())&&!request59)")
     .replace("$('sound').onclick=()=>{",`let asked59=false;
 $('sound').addEventListener('pointerdown',()=>{asked59=$('sound').dataset.resume==='yes'});
 $('sound').addEventListener('pointercancel',()=>{asked59=false});
 $('sound').onclick=()=>{
 const request59=asked59;asked59=false;
 if(paused&&!manual&&!garage?.page){
   wantsSound=!wantsSound;record('sound27',wantsSound?'1':'0');quiet();return
 }`)
     .replace("function frame(ts){",`function frame(ts){
 if(window.GameDevice44?.backing){
   if(wantsSound&&paused)syncSound();
   if(wantsSound&&!muted&&!paused&&!document.hidden&&!pop.open)audio.backing59?.();
   else window.GameDevice44.backing()
 }`)
     .replace("waiting?'音声を再開する'", "waiting?'タップして音声を再開'")
     .replaceAll("listen27(true,true)", "listen27(true,!wantsSound)")
     .replace("function unlock27(e){",`let receivedSound57=false;
window.TNPlayback57=(value,hold=false)=>{
 if(receivedSound57||journal.has('sound27'))return;
 receivedSound57=true;
 if(hold&&!manual&&run){paused=true;lastTime=0;refresh(clock.read())}
 const desired=value==='1'||value==='0'?value:savedSound57;
 wantsSound=desired==='1';
 syncSound();
 if(wantsSound&&!document.hidden&&!paused&&!pop.open)listen27(false,savedSound57!=='1')
};
function unlock27(e){`)
     .replace("if(window.Prologue32?.active||body?.dataset?.room33>0||!wantsSound||!alive()",
       "if(!wantsSound||!alive()")
     .replace("#sound,#mute25,#quick28,#mixer28,#prologue32","#sound,#volume33,#mute25,#quick28,#mixer28,#prologue32")
     .replace("document.addEventListener('click',unlock27,true);",
       (source.includes("document.addEventListener('pointerup',unlock27,true);")?"":
       "document.addEventListener('pointerup',unlock27,true);\n")+
       "document.addEventListener('touchend',unlock27,true);\ndocument.addEventListener('click',unlock27,true);")
     // A return from an interruption can leave an unmuted but suspended
     // graph. Resume without touching independent BGM, FX and voice mutes.
     .replace("if(wantsSound&&muted&&alive())listen27()",
       "if(wantsSound&&alive()&&(muted||!audio.running()))listen27()")
     .replace("if(wantsSound&&muted)listen27();enterRoom33",
       "if(wantsSound&&(muted||!audio.running()))listen27();enterRoom33")
     .replace("if(shot.dialogue)audio.talk(", "if(shot.dialogue?.key&&!shot.dialogue.silent)audio.talk(")
     .replace("if(!muted&&alive()&&!garage?.page)track.resume()",
       "if(wantsSound&&alive()&&!garage?.page){if(muted||!audio.running())listen27();else track.resume()}");
 case 'audio.js':
   return source
     .replace('root.TNSound={bind35,',`const impact67=(${impact67.toString()})((...args)=>sound(...args));
 root.TNImpact67=(id,u)=>impact67(id,u,ac,foley,open&&!menu&&!document.hidden&&!shock()&&masterLevel&&levels.fx);
 root.TNSound={bind35,`)
     // A live context can still have no output. Sample the post-fader
     // signal and, for an iOS media route, require its playback clock too.
     .replace('function running(){',`let meter59,heardAt59=0,checked59=-1,mediaClock59=-1,mediaMoved59=false;
 const sample59=new Float32Array(512);
 function heard59(){
   if(!running())return false;
   if(usingMedia){
     if(media.paused||media.readyState<2)return false;
     if(mediaClock59!==media.currentTime){
       mediaMoved59=mediaClock59>=0;
       mediaClock59=media.currentTime
     }
     if(!mediaMoved59)return false
   }
   if(!meter59)return true;
   const ms=Date.now();
   if(ms-checked59>=45){
     checked59=ms;meter59.getFloatTimeDomainData(sample59);
     if(sample59.some(n=>Math.abs(n)>.0001))heardAt59=ms
   }
   return heardAt59>0&&(ms-heardAt59<1500||shock()||!levels.bgm)
 }
 function backing59(){
   const emit=root.GameDevice44.backing;
   if(!open||menu||shock()||!masterLevel||!levels.bgm||heard59())return emit();
   const winSong=all.includes('skyline41')?'skyline41':'fanfare25';
   const song=section==='win'?winSong:section==='tension'?'tension28':mainSong;
   emit(song,.48*levels.bgm*masterLevel)
 }
 function running(){`)
     .replace('root.TNSound={bind35,','root.TNSound={heard59,backing59,bind35,')
     .replace('function connectOutput(){',`function connectOutput(){
   heardAt59=0;checked59=mediaClock59=-1;mediaMoved59=false;`)
     .replace('const route=!open||suspended();','const route=!open||suspended()||!heard59();')
     .replace('if(route)connectOutput();',`if(route){
     connectOutput();
     meter59=null;
     try{
       const meter=ac.createAnalyser();
       meter.fftSize=sample59.length;master.connect(meter);meter59=meter
     }catch{}
   }`)
     .replace('try{master.disconnect();master.connect(ac.destination)}catch{}',
       'try{master.disconnect();master.connect(ac.destination);if(meter59)master.connect(meter59)}catch{}')
     // A late unlock needs the local pickup even if a win is already on
     // screen. Never let a finished fanfare suppress the remaining score.
     .replace("if(!bridge&&!shock()&&section!=='win')","if(!bridge&&!shock())")
     .replace("const prize=samples.get('fanfare25');",`const prize=samples.get('fanfare25');
  if(fanfare&&!voices.has(fanfare))fanfare=null;`)
     .replace("const resting=section==='lounge';","const resting=section==='lounge'&&!!lounge33;")
     .replace("&&!(waiting34&&doorstep34)&&!film34","&&!film34")
     .replace("const drive=section==='drive'||waiting34", "const drive=section==='drive'||section==='lounge'||waiting34");
 case 'prologue32.js':
   // The optional opening's button also tracks asynchronous context resumes.
   return source.replace('function sync(on){',`let previousSound57;
 function sync(on){
  if(previousSound57===!!on)return;
  previousSound57=!!on;`).replace("function motion(t){",
       "function motion(t){if(options.toggleSound)sync(options.soundOn?.());");
 default:return source;
 }
};
window.TNImpact67Factory=window.TNSlotAudio();
