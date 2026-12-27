// Adapt the verified 040 player in its isolated frame. The opening and the
// full cabinet share one master switch. Channel levels remain player-owned.
window.TNSlotAudio=function slotAudio(source,name){
 switch(name){
 case 'game.js':
   return source
     // Defer restoration until the parent has hidden the opening film. The
     // last toggle may be newer than the save snapshot that booted the frame.
     .replace("let wantsSound=record('sound27')==='1',",
       "const savedSound57=record('sound27');let wantsSound=false,")
     .replace("const state=waiting?'音声 再開'", "const state=waiting?'音を 出す'")
     .replace("waiting?'音声を再開する'", "waiting?'タップして音声を再開'")
     .replaceAll("listen27(true,true)", "listen27(true,!wantsSound)")
     .replace("function unlock27(e){",`let receivedSound57=false;
window.TNPlayback57=value=>{
 if(receivedSound57||journal.has('sound27'))return;
 receivedSound57=true;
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
       "document.addEventListener('pointerup',unlock27,true);\ndocument.addEventListener('click',unlock27,true);")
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
