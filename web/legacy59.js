// TN46 and TN47 already contain the sixth driver's routes and outfit data.
// Keep their native driver picker, guest rotation, payout rules and recordings.
// This adapter runs only inside the private, verified player.
window.TNLegacy59=function legacy59(source,name){
 const team=window.TNTeam57;
 // TN44 builds its prompt table before the first dispatch. The additional
 // driver's own location supplies the hint absent from its five-lead list.
 if(name==='program32.js')return source.replace('prompts[h.id][part/2]','prompts[h.id]?.[part/2]||first.location');
 if(name==='cast39.js'||name==='gold37.js'||name==='osaka.js'||name==='screen23.js'||name==='timeline.js')return team.prepare(source,name);
 if(name!=='game.js')return source;
 if(!source.includes('mix32=ensemble&&!mainHero?Program32.create(record):null;'))return source;
 const continuation=source.includes('const saved45=Continuation45.read(record);');
 if(!continuation){
   if(!source.includes('let liveRush41=null,autoRush41=null;'))return source;
   source=source.replace("dialog('本編の再生',shortcut38()", "dialog('本編の再生',button('lead','個人編　｜　主役を選ぶ','soft')+shortcut38()")
     .replace("a=>a==='rush41'?", "a=>a==='lead'?modePicker():a==='rush41'?")
     .replace('主役別の物語、本編の名場面、大阪の配車を組み合わせます。','6人で一つの依頼を解決します。')
 }
 const adapted=team.prepare(source,name)
   .replace('mix32=ensemble&&!mainHero?Program32.create(record):null;',
      'mix32=ensemble&&!mainHero?TNTeam57.create(window,record):null;')
   .replace('if(p.stand34)Curb34.warm(p);',`if(p.stand34)Curb34.warm(p);
 TNTeam57.warm(window,p);
 body.dataset.cast56=p.team57?'t'+p.team57.index+(p.team57.at+1):'';`)
   .replace('opening57:true','opening57:true,real41:true,rank33:rank33()');
 // TN44 has no continuation API. Leave its in-memory award state alone.
 if(!continuation)return adapted;
 return adapted
   .replace('cue45.begin(p);','if(p.team57)cue45.end();else cue45.begin(p);')
   .replace('const info45=Cue45.info(plan),tail45=result?', 'const info45=plan.team57?null:Cue45.info(plan),tail45=result&&!plan.team57?')
   .replace('const radio=tail45?', `const radio=plan.team57?
   ['全員モード　'+(plan.team57.at+1)+' / 6',plan.team57.title+'　'+plan.team57.place]:tail45?`)
   .replace('const m=clock.read(),p=m.plan,q=p.program32,info=Cue45.info(p);',
     `const m=clock.read(),p=m.plan,q=p.program32;
 if(p.team57)return '<p>全員モード　'+esc(p.team57.title)+'　'+(q.at+1)+' / 6　'+esc(p.team57.place)+'</p>';
 const info=Cue45.info(p);`)
   // Settle ongoing spins normally. The saved award already paid its first
   // result. Store only validated remaining games, in one atomic save value
   // alongside any new award. Never replay a settlement when restoring.
   .replaceAll('Continuation45.save(record,autoRush41,autoPool)','saveContinuations59()')
   .replace('const saved45=Continuation45.read(record);',`const parked59=[];
 let requested59=false;
 function pending59(rush,pool){return !!(rush?.left||pool?.again||pool?.left)}
 function park59(saved){
   if(pending59(saved.rush,saved.pool))parked59.push(saved)
 }
 park59(Continuation45.read(record));
 try{
   const list=JSON.parse(record('autoContinuation45'))?.parked59;
   if(Array.isArray(list))for(const item of list){
     park59(Continuation45.read(()=>JSON.stringify({v:1,rush:item?.rush,pool:item?.pool})))
   }
 }catch{}
 const saved45={rush:null,pool:S.base()};
 function saveContinuations59(){
   Continuation45.save((key,value)=>{
     const data=JSON.parse(value);
     if(parked59.length)data.parked59=parked59;
     record(key,JSON.stringify(data))
   },autoRush41,autoPool)
 }
 function resumeButton59(){
   if(!parked59.length)return '';
   const {rush,pool}=parked59[0];
   const label=rush?'湾岸 RUSH　残り'+rush.left+'回':pool.again?'再戦':'救済チャンス　残り'+pool.left+'回';
   return button('resume59',requested59?'再開を予約しました':manual?'自動モードで再開できます':'続きから遊ぶ　｜　'+label,'primary',manual||requested59)
 }
 function requestResume59(){
   if(manual||requested59||!parked59.length)return;
   requested59=true;close();
   if(paused){paused=false;lastTime=0;if(!muted){audio.enable();track.resume()}}
   if(!run||run.practice){clear();nextAuto()}
   else toast('今のゲームが終わると再開します')
 }`)
   .replace('if(beginBonus())return;',`if(requested59&&!manual&&!pending59(autoRush41,autoPool)){
   requested59=false;
   const restored=parked59.shift();
   if(restored){autoRush41=restored.rush;autoPool=restored.pool;saveContinuations59()}
 }
 if(beginBonus())return;`)
   .replace("dialog('本編の再生',recap45()+","dialog('本編の再生',resumeButton59()+recap45()+")
   .replace("a=>a==='rush41'?showcase41()", "a=>a==='resume59'?requestResume59():a==='rush41'?showcase41()")
   .replace('全員モードでは本編21話の後、6人の物語を一人ずつ最終話まで追います。配車と番外編は物語の合間に入ります。選んだ行動が、その後の会話や結末を変えます。',
     '全員モードでは6人で一つの依頼を解決します。全4話、各6場面です。3場面目の選択で、その後の会話が変わります。')
   .replace('「初めから」は序章に続いて','「旧本編」は序章に続いて')
};
