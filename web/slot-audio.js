// Adapt each verified player in its isolated frame. The opening and the
// full cabinet share one master switch. Channel levels remain player-owned.
window.TNSlotAudio=function slotAudio(source,name){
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
     .replace("pressed(b,!waiting&&!muted);","pressed(b,!paused&&!waiting&&!muted);")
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
