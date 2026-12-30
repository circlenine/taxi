// Shared by the prologue, both signed players and the local rehearsal.
// The host alone settles a spin. This game never reads a wallet or sets a balance.
window.TNCabGames=function cabGames(root,options){
 'use strict';
 options=options||{};
 const {host,finish=()=>{},sound=()=>false,random=Math.random}=options;
 // Only a film intermission has a deadline. The stand-alone rehearsal and
 // legacy menus still wait for input. An unattended paid game is skipped.
 const intermission=root.GameDevice44?.challenge?.unified;
 const needed=g=>g===3?[]:g===2?['people','hazards']:['people','reach'];
 const doc=root.document,art=root.TNCabArt||{},images={},silhouettes={},street=root.TNCabStreet(root);
 const W=1280,H=720,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
 const titles=['夜の乗務','チャブリチャレンジ','クラクションチャレンジ','ムチャブリチャレンジ'];
 const riders=['女性客','泥酔客','リーマン客','富裕層客'];
 const risks=['ゾロ目ナンバー','電動自転車','電動キックボード','泥酔客','警察の検問'];
 const command=['そこ左！','まっすぐ！','そこ右！'];
 const rules=[[],['女性客・泥酔客　→　回走','リーマン客・富裕層客　→　空車','早めの切替もOK！ 乗車で当たり。'],['飛び出しには「見極めろッ!!!!」で鳴らせ！','警察の検問では押さずに待とう。','危険を5回回避で激アツへ。検問は数えない。'],['交差点の手前で、お客の指示を聞け！','「見極めろッ!!!!」で左・直進・右を選ぼう。','時間内に5回連続正解で当たり。']];
 const font='"Hiragino Sans","Noto Sans CJK JP",sans-serif',serif='"Hiragino Mincho ProN","Noto Serif CJK JP",serif';
 let m,run=false,ended=false,paused=false,town=false,dead=false,canvas,node,tools,clock=0,raf=0,last=0,audio=null,storyDeck=null;
 const pick=n=>Math.min(n-1,Math.floor(random()*n));
 function shuffled(values){
   const r=[...values];for(let i=r.length-1;i>0;i--){const j=pick(i+1);[r[i],r[j]]=[r[j],r[i]]}return r
 }
 const assets=['people','hazards','reach','actions'];
 for(const key of assets){
   if(key==='actions'&&options.projector&&'rescue' in options.projector){
     if(options.projector.rescue)images.actions=options.projector.rescue;
     continue
   }
   if(!art[key])continue;
   const im=images[key]=new root.Image();im.decoding='async';im.onload=()=>{if(node&&!dead)refresh()};
   im.onerror=()=>{if(node&&!dead)refresh()};im.src=art[key]
 }
 const ready=k=>!!(images[k]?.naturalWidth&&images[k].complete!==false);
 function audioOn(){
   if(!sound()||audio||!(root.AudioContext||root.webkitAudioContext))return;
   try{audio=new (root.AudioContext||root.webkitAudioContext)();audio.resume().catch(()=>{})}catch{audio=null}
 }
 function tone(freq,sec,delay=0,kind='sine',vol=.046,end=freq){
   if(!audio||!sound()||paused)return;
   try{
     const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
     osc.type=kind;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+sec);
     g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);
     g.gain.exponentialRampToValueAtTime(.0001,t+sec);osc.connect(g);g.connect(audio.destination);
     osc.start(t);osc.stop(t+sec+.01)
   }catch{}
 }
 function speak(words){
   // Prefer an installed Japanese voice. Keep the written instruction
   // available even on a silent device or inside a restricted frame.
   if(!sound()||!root.speechSynthesis||!root.SpeechSynthesisUtterance)return;
   try{
     const voice=root.speechSynthesis.getVoices().find(v=>v.localService&&/^ja(-|_)/i.test(v.lang));
     if(!voice||root.speechSynthesis.speaking||root.speechSynthesis.pending)return;
     const u=new root.SpeechSynthesisUtterance(words);u.lang='ja-JP';u.voice=voice;u.rate=1.14;u.volume=.7;
     root.speechSynthesis.speak(u)
   }catch{}
 }
 function call(id){
   options.onCue?.(id,m?.time||0);
   if(id==='horn'){tone(415,.51,0,'sawtooth',.067,398);tone(525,.48,.012,'square',.052,505)}
   else if(id==='judge'){tone(530,.13);tone(1060,.31,.084)}
   else if(id==='switch'){tone(285,.085,0,'square',.022);tone(810,.09,.072)}
   else if(id==='board'){tone(98,.2,0,'triangle',.11,42);tone(1255,.38,.2)}
   else if(id==='fail'){tone(248,.85,0,'triangle',.12,64);tone(187,.85,.06,'square',.036,46)}
   else if(id==='police'){for(let i=0;i<3;i++){tone(510,.39,i*.52,'sine',.06,870);tone(870,.29,i*.52+.23,'sine',.04,510)}}
   else if(id==='reach'){for(let j=0;j<6;j++)tone(78,.25,.296*j,'triangle',.15,40)}
   else if(id==='ok')tone(696,.2,0,'sine',.05,1049);
   else if(id==='win'||id==='hot')[523,659,784,1046,1318].forEach((f,i)=>tone(f,.68,.084*i,'triangle',.115))
 }
 function enter(phase,duration){
   m.phase=phase;m.age=0;m.duration=duration;m.turn=0;
   if(node)refresh()
 }
 function select(game=0){
   if(dead||ended||![0,1,2,3,4].includes(game))return false;
   m={game,time:0,distance:0,flip:10,horn:10,phase:game===4?'story':'intro',duration:Infinity,age:0,sign:game===3?'実車':'回走',
      stage:0,count:0,dir:0,turn:0,progress:0,cross:30.5,subject:null,result:null,message:'',queue:[],choice:null,detail:'',streak:0};
   if(game===4)m.duration=10.8;
   else if(intermission&&game){
     m.demo=!!root.GameDevice44.challenge.demo();
     m.duration=m.demo?5:7;
   }
   if(node)refresh();return true
 }
 function begin(){
   if(!m||dead||ended||paused||town||m.phase!=='intro'||!m.game)return false;
   if(m.game===1){
     m.queue=shuffled([0,1]).slice(0,pick(3));m.queue.push(2+pick(2));
   }else if(m.game===2){
     m.queue=shuffled([0,1,2,3,pick(4)]);m.queue.splice(1+pick(4),0,4);
   }else m.queue=shuffled([-1,0,1,pick(3)-1,pick(3)-1]);
   call('switch');next();return true
 }
 function next(){
   const i=m.queue.shift();
   m.stage++;m.turn=0;m.stopProgress=null;m.subject=i;m.progress=0;m.cross=30.5;m.choice=null;m.dir=0;m.message='';m.detail='';
   if(m.game===3)m.dir=i;
   m.approach=m.game===1?2.16:m.game===2?1.55+pick(5)*.085:2.2;
   m.limit=m.game===1?2.18:m.game===2?Math.max(1.14,1.72-m.count*.102):1.8;
   enter('approach',m.approach)
 }
 function settle(result,why,detail=''){
   if(m.result)return;
   m.result=result;m.message=why;m.detail=detail;
   call(result==='miss'?'fail':result);
   if(result==='miss'&&m.game===2)call('police');
   enter(result==='miss'?'fail':result==='hot'?'hot':'success',result==='miss'?2.65:2.28)
 }
 function act(key,automatic=false){
   if(!m||ended||dead||paused)return false;
   if(key==='start')return begin();
   const g=m.game,p=m.phase;
   if(!automatic&&((g===1&&['空車','回走','switch'].includes(key))||
      (g===2&&key==='horn')||(g===3&&[-1,0,1].includes(key))))m.watching=false;
   if(g===1&&(p==='approach'||p==='judge')&&['空車','回走','switch'].includes(key)){
     const sign=key==='switch'?(m.sign==='空車'?'回走':'空車'):key;
     if(sign!==m.sign){m.sign=sign;m.flip=0;call('switch');if(node)refresh()}
     return true
   }
   if(g===2&&key==='horn'){
     if(p!=='judge'&&p!=='approach')return false;
     m.stopProgress=.32+.68*ease(m.age/m.limit);m.horn=0;call('horn');
     if(m.subject===4){settle('miss','検問で鳴らした！','御用！　ハズレ');return true}
     if(p==='approach'){settle('miss','早すぎた！','合図が出てから鳴らそう');return true}
     m.count++;m.message='回避成功';call('ok');enter('pass',.82);return true
   }
   if(g===3&&p==='judge'&&[-1,0,1].includes(key)){
     m.choice=key;
     if(key!==m.dir)settle('miss','道が違う！','何やってんだワｒ…○！※□◇＃△！');
     else{m.count++;m.message=['左折','直進','右折'][key+1];call('ok');enter('turn',1.25)}
     return true
   }
   return false
 }
 function advance(){
   switch(m.phase){
    case 'intro':
     if(!m.demo){end('cancel');break}
     m.watching=true;begin();break;
    case 'story':if(options.fixed)end('cancel');else select(0);break;
    case 'approach':enter('judge',m.limit);call('judge');if(m.game===3)speak(command[m.dir+1]);break;
    case 'judge':
     if(m.game===1){
       const bad=m.subject<2,occupied=m.sign==='空車';
       if(bad&&occupied)settle('miss',riders[m.subject]+'が乗車','回走に切り替えよう');
       else if(!bad&&!occupied)settle('miss',riders[m.subject]+'を見逃した','空車で迎えよう');
       else if(bad){m.count++;m.message='回走で通過！';call('ok');enter('pass',1.02)}
       else{m.boarding=random()<.69;call('reach');enter('reach',2.3)}
     }else if(m.game===2){
       if(m.subject===4){m.message='検問を通過';call('ok');enter('pass',.96)}
       else settle('miss','接触！　御用！','遅すぎた…　ハズレ')
     }else settle('miss','曲がりそびれた！','何やってんだワｒ…○！※□◇＃△！');
     break;
    case 'reach':enter(m.boarding?'board':'ignored',1.42);if(m.boarding)call('board');break;
    case 'board':m.sign='実車';settle('win','ご乗車！','乗車成功　当たり');break;
    case 'ignored':settle('miss','スルーされた…','ハズレ');break;
    case 'pass':
     if(m.game===2&&m.count>=5)settle('hot','5件回避成功！','激アツへ昇格　当落は次のリーチで');
     else next();
     break;
    case 'turn':
     if(m.count===5)settle('win','目的地に到着！','5回連続正解　当たり');else next();break;
    case 'fail':case 'hot':case 'success':end(m.result);break
   }
 }
 // Monotonic, foreground-only time. Changing tabs never costs a judgment.
 function step(dt){
   if(!m||paused||dead||ended||!Number.isFinite(dt)||dt<=0)return;
   let left=dt;
   while(left>1e-7&&!ended&&!dead){
     const n=Math.min(left,m.duration-m.age);m.age+=n;left-=n;
     m.time+=n;m.flip+=n;m.horn+=n;
     if(m.phase==='approach'||m.phase==='judge'){
       m.progress=clamp(((m.phase==='judge'?m.approach:0)+m.age)/(m.limit+m.approach));
       m.cross=6.5+24*(1-m.progress);m.distance+=6*n
     }else if(m.phase==='turn'){m.turn=clamp(m.age/1.25);m.cross=6.5*(1-m.turn);m.distance+=5.2*n}
     else if(m.phase==='pass')m.distance+=7*n;
     else if(m.phase==='intro'||m.phase==='story')m.distance+=1.8*n;
     if(m.watching&&m.phase==='judge'&&!m.shown&&m.age>=.68){
       m.shown=true;
       if(m.game===1)act(m.subject<2?'回走':'空車',true);
       else if(m.game===2&&m.subject!==4)act('horn',true);
       else if(m.game===3)act(m.dir,true)
     }
     if(m.phase!=='judge')m.shown=false;
     if(m.age>=m.duration-1e-7)advance()
   }
 }
 function end(result,interrupted=false){
   if(ended||dead)return;
   ended=true;run=false;const game=m?.game??0;
   destroy();finish(interrupted?{game,result,interrupted:true}:{game,result})
 }
 const line=(c,s,x,y,size,color,w,opts={})=>{
   c.save();c.font='900 '+size+'px '+(opts.serif?serif:font);c.textAlign=opts.align||'center';c.textBaseline='middle';
   c.lineJoin='round';c.strokeStyle='#090615e6';c.lineWidth=opts.stroke??Math.max(3,size*.115);
   c.strokeText(s,x,y,w);c.fillStyle=color;c.fillText(s,x,y,w);c.restore()
 };
 function rect(c,x,y,w,h,r,fill,edge){
   c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
   if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
 }
 function shade(c,y,h,a,b){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,y,W,h)}
 // Keep real hand / foot positions within one photographic exposure.
 function cell(key,n){
   const im=images[key];if(!ready(key))return null;
   const w=im.naturalWidth,h=im.naturalHeight;
   if(key==='hazards'){
     const r=[[10,82,632,423],[678,24,570,519],[77,555,487,665],[750,550,390,676]][n];
     return [im,r[0]*w/1254,r[1]*h/1254,r[2]*w/1254,r[3]*h/1254]
   }
   const cols=key==='people'?2:4,rows=key==='actions'?4:2;
   return [im,(n%cols)*w/cols+2,Math.floor(n/cols)*h/rows+2,w/cols-4,h/rows-4]
 }
 function sprite(c,key,n,x,y,h,lit,flip=false){
   const frame=cell(key,n);if(!frame)return;
   const w=h*frame[3]/frame[4],tag=key+n;
   if(lit<1&&!silhouettes[tag]){
     const a=doc.createElement('canvas'),ratio=Math.min(1,288/frame[4]);
     a.width=Math.ceil(frame[3]*ratio);a.height=Math.ceil(frame[4]*ratio);
     const g=a.getContext('2d');
     if(!g||g.isContextLost?.()){a.width=a.height=1;throw Error('シルエットを描画できません')}
     g.drawImage(...frame,0,0,a.width,a.height);g.globalCompositeOperation='source-in';g.fillStyle='#060716';g.fillRect(0,0,a.width,a.height);silhouettes[tag]=a
   }
   c.save();c.translate(x,y);if(flip)c.scale(-1,1);
   const glow=c.createRadialGradient(0,-h*.42,0,0,-h*.42,h*.68);
   glow.addColorStop(0,lit>.8?'#aab8df44':'#ffce7b88');glow.addColorStop(1,'#b9ecff00');c.fillStyle=glow;c.fillRect(-h*.8,-h*1.2,1.6*h,h*1.42);
   c.fillStyle='#080914af';c.beginPath();c.ellipse(0,0,w*.46,h*.043,0,0,7);c.fill();
   c.save();c.scale(1,-.37);c.globalAlpha=.15*lit;c.drawImage(...frame,-w/2,-h,w,h);c.restore();
   if(lit<1){c.shadowBlur=11;c.shadowColor='#cff2ffab';c.drawImage(silhouettes[tag],-w/2,-h,w,h);c.shadowBlur=0}
   if(lit>0){c.globalAlpha=lit;c.drawImage(...frame,-w/2,-h,w,h)}
   c.restore()
 }
 function speed(c,cx,cy,t,clr='#ffcf77'){
   c.save();c.translate(cx,cy);
   for(let i=0;i<102;i++){
     const a=i*2.39996,l=330+((i*73+Math.floor(t*12)*17)%121),d=1.4+i%6;
     c.save();c.rotate(a);c.scale(1.4,1);c.globalAlpha=.26+.36*Math.sin(i*11+t*9)**2;c.fillStyle=i%3?clr:'#fffaf4';
     c.beginPath();c.moveTo(l*.65,0);c.lineTo(1190,-d);c.lineTo(1300,d);c.fill();c.restore()
   }
   c.restore()
 }
 function subject(c){
   const {game:g,phase:p,age:t,progress:q,subject:i}=m;
   if(!['approach','judge','reach','board','ignored','pass','fail'].includes(p)||g===3)return;
   const light=p==='approach'?0:p==='judge'?ease(t/.14):1;
   let x,y,h,frame,src;
   const pass=p==='pass'?ease(t/m.duration):0;
   if(g===1){
     const u=q*q,reach=p==='reach'?ease(t/2.3):['board','ignored'].includes(p)?1:0;
     const approach=p==='board'?ease(t/1.42):0;
     const leave=p==='ignored'?ease(t/1.42):0;
     x=488-146*q+reach*125-570*approach-650*pass+960*leave;
     h=94+247*u+reach*62+approach*270+pass*150;y=293+.78*h;
     if(i<2){src='people';frame=i+2*(Math.floor(m.time*2.1)%2);x+=i===1?Math.sin(m.time*5)*h*.046:0}
     else{
       src='reach';
       frame=4*(i-2)+(p==='board'?3:p==='ignored'?0:p==='reach'?t<.52?1:t<1.3?2:m.boarding?3:1:
             p==='judge'&&t>m.limit*.55?1:0)
     }
     if(p==='reach')speed(c,x,y-h*.69,m.time);
     sprite(c,src,frame,x,y-Math.abs(Math.sin(m.time*6.4))*h*.013,h,light);
     if(p==='board')shade(c,400,310,'#36180500','#ffe0a798');
   }else if(g===2){
     const drunk=i===3,police=i===4,car=i===0;
     const eff=p==='pass'?m.stopProgress??q:q;
     const base=p==='approach'?ease(t/m.approach)*.32:p==='judge'?.32+.68*ease(t/m.limit):p==='pass'?eff:1;
     x=(police?660:car?844:245+490*base)+(police?-655:car?850:1150)*pass;
     h=(car?126:132)+(car?203:215)*base;
     y=303+(car?.72:.76)*h;
     if(car)x+=68*(1-base);
     if(p==='fail'&&!police){
       if(m.message.startsWith('早')||t>.56)return;
       // A quick off-screen comic impact, with no injury shown.
       const a=t/.56;
       x+=a*(car?860:570);y-=Math.sin(a*2.3)*430;h*=1-.62*a
     }
     if(police){
       const a=clamp((Math.sin(m.time*10)+1)/2);
       const g=c.createLinearGradient(160,0,1160,0);g.addColorStop(0,'#1879ff00');g.addColorStop(.32,'rgba(36,90,250,'+a*.52+')');g.addColorStop(.68,'rgba(253,30,55,'+(1-a)*.5+')');g.addColorStop(1,'#e0083400');c.fillStyle=g;c.fillRect(0,190,W,354)
     }
     sprite(c,drunk?'people':'hazards',drunk?1+2*(Math.floor(m.time*3)%2):police?3:i,x,y,h,light);
   }
 }
 function burn(c,s,y,size=80,limit=1140){
   const l=c.createLinearGradient(0,y-size*.55,0,y+size*.46);l.addColorStop(0,'#fffefa');l.addColorStop(.45,'#ffe595');l.addColorStop(.62,'#ffad35');l.addColorStop(1,'#ff502e');
   c.save();c.shadowBlur=13;c.shadowColor='#e43117';c.translate(640,y);c.transform(1,0,-.13,1,0,0);line(c,s,0,0,size,l,limit,{stroke:size*.15,serif:true});c.restore()
 }
 function hud(c){
   const {game:g,phase:p,age:t,subject:i}=m;
   const count=g===1?'客 '+m.stage:g===2?'回避 '+m.count+' / 5':'交差点 '+Math.min(m.stage,5)+' / 5';
   shade(c,0,125,'#060918ee','#09061500');
   rect(c,20,16,229,63,8,'#090c1fec','#e7b779');
   line(c,count,134,46,37,'#ffdf92',209);
   if(g===2)for(let j=0;j<5;j++)rect(c,268+47*j,32,34,29,5,j<m.count?'#ffd768':'#121727af','#fff1b8');
   if(p==='judge'||p==='approach'){
     const pct=p==='judge'?1-m.age/m.limit:1;
     rect(c,24,94,1232,11,4,'#071425cd');
     if(pct>0)rect(c,24,94,1232*pct,11,4,p==='approach'?'#85b5cf':pct>.33?'#ffdb72':'#f3584a');
     if(p==='approach'){
       line(c,g===3?'交差点まで '+Math.ceil(m.cross)+' m':g===2?'前方に人影…':'歩道に人影…',690,48,42,'#fbf8ea',630);
       if(g===3){
         rect(c,445,292,390,67,12,'#071424bc');
         line(c,'指示を待て',640,324,43,'#caebff',370)
       }
     }else{
       burn(c,'見極めろッ!!!!',166,76+13*(1-clamp(t/.22)),670);
       const label=g===1?riders[i]:g===2?risks[i]:command[m.dir+1];
       const x=g===1?837:g===2?(i===0?290:999):640,y=g===3?313:g===2?363:404;
       rect(c,x-248,y-47,496,94,10,'#060c1ce0','#fdcc86');
       line(c,label,x,y-2,g===3?66:55,'#fffaf2',459,{serif:true});
       if(g===3){
         c.save();c.translate(640,451);c.strokeStyle='#ffc441';c.lineJoin='round';c.lineWidth=19;c.lineCap='round';
         if(m.dir<0)c.scale(-1,1);
         c.beginPath();
         if(m.dir){c.moveTo(-47,42);c.lineTo(-47,-3);c.quadraticCurveTo(-47,-24,-24,-24);c.lineTo(59,-24);c.moveTo(23,-59);c.lineTo(59,-24);c.lineTo(23,11)}
         else{c.moveTo(0,42);c.lineTo(0,-53);c.moveTo(-38,-16);c.lineTo(0,-53);c.lineTo(38,-16)}
         c.stroke();c.restore()
       }
       line(c,(Math.ceil(pct*m.limit*10)/10).toFixed(1)+' 秒',640,45,44,'#fff9d0',280)
     }
   }
   if(p==='reach'||p==='ignored'||p==='board'){
     burn(c,'リーチ',164,106,610);
     rect(c,676,333,534,85,9,'#080818e0','#eeb875');
     const s=p==='board'?'ドアが開いた！':p==='ignored'?'通り過ぎる…':t<.76?'目が合った…':t<1.4?'手を上げた！':m.boarding?'近づいてくる！':'まさか…';
     line(c,s,943,374,52,'#fff2cd',508,{serif:true})
   }
   if(p==='pass'||p==='turn'){
     line(c,m.message,640,175,74,'#b7ffeb',900);
     if(p==='turn')line(c,m.count+' / 5',640,272,64,'#ffffff',400)
   }
   if(m.horn<.46)for(let j=0;j<3;j++){
     c.strokeStyle='rgba(255,221,106,'+(1-m.horn/.46)+')';c.lineWidth=8;c.beginPath();c.arc(960,624,100+35*j+300*m.horn,-2.65,-.69);c.stroke()
   }
   if(m.result){
     const fail=m.result==='miss';
     if(fail&&g===2&&t<.3){
       c.fillStyle='rgba(255,235,213,'+(.6*(1-t/.3))+')';c.fillRect(0,0,W,H)
     }
     c.fillStyle=fail?'#06041695':'#1d0a1754';c.fillRect(0,0,W,H);
     if(fail&&g===2){
       const beam=c.createLinearGradient(0,0,W,0);
       beam.addColorStop(0,'rgba(255,46,39,'+(.33+.21*Math.sin(6*t))+')');beam.addColorStop(.48,'#00000000');beam.addColorStop(1,'rgba(20,69,255,'+(.32-.21*Math.sin(6*t))+')');
       c.fillStyle=beam;c.fillRect(0,0,W,H)
     }
     if(fail&&g===3){
       for(let j=0;j<60;j++){
         const u=Math.max(0,t-.22-j%9*.019),r=(j%12+1)*2.3*clamp(8*u),x=985-(j*79%935)*clamp(u*2),y=724-Math.min(1,u*2)*(210+Math.sin(j*11)*140)+80*u;
         c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=j%3?'#a7bd45c7':'#ffe283d4';c.fill()
       }
       line(c,'車内で嘔吐…　ハズレ',640,511,54,'#fff2a7',980)
     }
     if(!fail)speed(c,640,320,t,m.result==='hot'?'#ff5821':'#ffda75');
     rect(c,80,201,1120,252,10,'#090718d9',fail?'#aa6474':'#f2c77b');
     if(fail)line(c,m.message,640,281,80,'#ff8690',1040,{serif:true});else burn(c,m.message,281,88);
     line(c,m.detail,640,388,53,'#fff4db',1060);
     if(fail&&g!==3&&!m.detail.includes('ハズレ'))line(c,'ハズレ',640,511,57,'#ffc4b0',760);
   }
 }
 const chapters=[
   ['少女','あの車だよ！　この子が匂いを覚えてる！'],
   ['カネキ','荷台の鍵だ！　そっちで受け取れ！'],
   ['トーカ','奥を照らすよ。火を止める方法を探して！'],
   ['ヤモリ','搬出口は俺が支える！　車を出せ！']
 ];
 function story(c,which,u){
   if(!ready('actions'))return false;
   const [who,say]=chapters[which];
   if(options.projector&&'rescue' in options.projector){
     if(!options.projector.helper?.(c,images.actions,W,H,which,u))return false
   }else{
     const frame=u<.235?0:u<.414?1:u<.6?2:3;
     c.drawImage(...cell('actions',which*4+frame),0,0,W,H)
   }
   // Keep the brass key on the ground and the girl's embrace visible
   // below the words. The outline keeps type legible on bright clothing.
   const backdrop=c.createLinearGradient(0,440,0,720);
   backdrop.addColorStop(0,'#0d102100');
   backdrop.addColorStop(.6,'#040414ae');
   backdrop.addColorStop(1,which===1?'#0404140a':which===0?'#04041452':'#040414ef');
   c.fillStyle=backdrop;c.fillRect(0,440,W,280);
   rect(c,44,479,244,70,7,'#130e18dc','#e3b674');line(c,who,166,512,49,'#ffe5a9',223);
   line(c,say,54,609,52,'#fff8e9',1172,{align:'left',serif:true});
   c.fillStyle='#ffc870';c.fillRect(0,712,W*u,8);
   return true
 }
 function paint(c){
   if(!m)return;c.save();
   if(m.game===4){
     // Use one clock for the image and the subtitle, including the precise
     // 8.1s cut (8.1 / 2.7 is just below 3 in binary floating point).
     const chapter=Math.min(3,Math.floor((m.age+1e-7)/2.7));
     if(!story(c,chapter,clamp((m.age-2.7*chapter)/2.7))){
       c.fillStyle='#0b101e';c.fillRect(0,0,W,H);line(c,'読込中',640,360,44,'#fff',400)
     }
     c.restore();return
   }
   const impact=m.game===2&&m.phase==='fail'&&m.age<.26&&m.subject!==4;
   if(impact)c.translate(8*Math.sin(m.age*45),6*Math.sin(m.age*76));
   street.background(c,m);subject(c);street.cockpit(c,m);
   if(m.phase!=='intro')hud(c);
   c.restore()
 }
 const style=`
 .cab74{position:absolute!important;inset:0!important;background:#070912;color:#f7f3e9;display:grid!important;grid-template-rows:minmax(0,1fr) auto;z-index:2000;isolation:isolate;font:700 14px/1.32 "Hiragino Sans","Noto Sans CJK JP",sans-serif;overflow:hidden;container-type:size;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
 .cab74 *{box-sizing:border-box;letter-spacing:normal}
 .cab74 .cab74-v{position:relative;min-height:0;min-width:0;display:grid;place-items:center;overflow:hidden}
 .cab74 .cab74-v canvas{position:absolute!important;inset:0!important;display:block!important;max-width:none!important;max-height:none!important;width:100%!important;height:100%!important;object-fit:contain;background:#040710;touch-action:none}
 .cab74 .cab74-keys{display:flex;align-items:stretch;gap:6px;padding:6px 8px 8px;background:linear-gradient(#281a24,#0e0d16);border-top:1px solid #b68261;min-height:58px}
 .cab74 .cab74-keys button,.cab74 .cab74-v button{font:800 clamp(14px,4.1cqw,21px)/1.15 "Hiragino Sans","Noto Sans CJK JP",sans-serif!important;display:flex!important;align-items:center;justify-content:center;appearance:none;color:#fff4df!important;border-radius:9px!important;min-width:0;min-height:44px;height:auto!important;flex:1;margin:0!important;padding:4px!important;box-shadow:inset 0 1px #ffffff18;background:linear-gradient(#372635,#1b1421)!important;border:1px solid #82586a!important;cursor:pointer;touch-action:manipulation}
 .cab74 .cab74-keys button[data-lit="gold"],.cab74 .cab74-v button[data-lit="gold"]{color:#281308!important;background:linear-gradient(#ffeab1,#e49d53)!important;border-color:#fff1c2!important}
 .cab74 .cab74-keys button[data-lit="red"]{background:linear-gradient(#b73248,#691733)!important;border-color:#fc8f85!important}
 .cab74 .cab74-keys button[data-lit="green"]{background:linear-gradient(#0c7466,#094139)!important;border-color:#8ef7e9!important}
 .cab74 .cab74-keys button:disabled{opacity:.64;cursor:default}
 .cab74 .cab74-keys button:active:not(:disabled),.cab74 .cab74-v button:active{filter:brightness(1.28)}
 .cab74 .cab74-v .cab74-nav{position:absolute;top:4px;right:5px;display:flex;gap:5px;z-index:6}
 .cab74 .cab74-v .cab74-nav button{font-size:13px!important;min-height:35px;min-width:40px;padding:3px 6px!important;background:#080914cc!important;border-color:#c7ad8977!important}
 .cab74 .cab74-rules{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:clamp(4px,1.4cqh,12px);padding:8px 3.6%;background:linear-gradient(90deg,#060918ec,#090918d9 60%,#0b0e19a6);overflow:auto}
 .cab74 .cab74-rules b{font:900 clamp(16px,5cqw,32px)/1.2 "Hiragino Mincho ProN","Noto Serif CJK JP",serif;color:#ffe2a0}
 .cab74 .cab74-rules p{margin:0;font-size:clamp(12px,min(3.65cqw,6.3cqh),21px);text-align:left;line-height:1.42;white-space:normal;color:#fffaf5;text-shadow:1px 2px 2px #030410}
 .cab74 .cab74-rules .cab74-cap{font-size:clamp(10px,3cqw,16px);letter-spacing:.13em;color:#f1b484}
 .cab74 .cab74-rules .cab74-choices{display:grid;grid-template-columns:1fr;gap:5px}
 .cab74 .cab74-choices button{font-size:clamp(13px,4cqw,21px)!important;justify-content:space-between;padding:7px 12px!important;min-height:39px!important;text-align:left}
 .cab74 .cab74-choices small{font-size:.78em;color:#edc782}
 .cab74 .cab74-keys span{flex:1;text-align:center;align-self:center;padding:5px;color:#ffe4b6;font-size:clamp(13px,3.7cqw,18px)}
 @container (max-height:265px){.cab74 .cab74-rules{display:block;padding-block:5px}.cab74 .cab74-rules .cab74-choices{gap:2px}.cab74 .cab74-choices button{min-height:32px!important;padding-block:3px!important}.cab74 .cab74-rules .cab74-cap{display:none}}
 `;
 let info,nav,view,ctx,backFocus,manualPause=false;
 const make=(tag,cls='',content='')=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(content)el.textContent=content;return el};
 function btn(parent,label,fn,lit='',disabled=false){
   const b=make('button','',label);b.type='button';b.dataset.lit=lit;b.disabled=disabled;
   b.onclick=e=>{e.stopPropagation();audioOn();if(!dead)fn()};parent.append(b);return b
 }
 function refresh(){
   if(!node||dead)return;
   const g=m.game,p=m.phase;
   tools.replaceChildren();info.replaceChildren();nav.replaceChildren();
   info.style.display=paused||p==='intro'?'flex':'none';
   const back=()=>select(0),leave=()=>end(m.result||'cancel');
   if(paused){
     info.append(make('b','','一時停止'),make('p','','再開するまで残り時間は進みません。'));
     btn(tools,'中断して戻る',leave);btn(tools,'再開',resume,'gold');return
   }
   if(g===4){
     if(options.fixed){
       btn(tools,'閉じる',leave);btn(tools,'もう一度',()=>select(4),'gold')
     }else btn(tools,'一覧に戻る',back);
     return
   }
   if(p==='intro'){
     if(!g){
       info.append(make('b','','乗務チャレンジ'));
       const list=make('div','cab74-choices');info.append(list);
       for(let i=1;i<4;i++)btn(list,'0'+i+'　'+titles[i],()=>select(i)).append(make('small','',['','見極め','反射神経','道案内'][i]+'  ›'));
       btn(tools,'閉じる',leave);if(images.actions)btn(tools,'物語を見る',()=>select(4),'gold');return
     }
     const hint=intermission?(m.demo?'5秒後に自動プレイ　操作で参加':'7秒後にスキップ'):'遊び方';
     info.append(make('div','cab74-cap','挑戦 0'+g+'　／　'+hint),make('b','',titles[g]));
     for(const row of rules[g])info.append(make('p','',row));
     const required=needed(g),ok=required.every(ready);
     if(!ok)info.append(make('p','',required.some(k=>!images[k]||images[k].complete&&!ready(k))?'画像を読み込めません。閉じて再度お試しください。':'映像を読み込み中…'));
     btn(tools,intermission?'スキップ':options.fixed?'閉じる':'戻る',options.fixed?leave:back);
     btn(tools,ok?'挑戦開始':'読込中',begin,'gold',!ok);return
   }
   if(!m.result){btn(nav,'Ⅱ',pauseManual).setAttribute('aria-label','一時停止');btn(nav,'×',leave).setAttribute('aria-label','中断して閉じる')}
   if(m.result){tools.append(make('span','',m.result==='hot'?'激アツリーチへ':m.result==='win'?'当たり':'ハズレ'));return}
   if(!['approach','judge'].includes(p)){
     tools.append(make('span','',p==='reach'?'この客は乗るのか…？':p==='ignored'?'あっ…':p==='board'?'ご乗車ありがとうございます':p==='turn'?'実車　／　'+m.message:m.message));return
   }
   if(g===1){
     for(const key of ['回走','空車']){
       const on=m.sign===key;btn(tools,(on?'●  ':'')+key,()=>act(key),on?(key==='空車'?'red':'green'):'').setAttribute('aria-pressed',String(on))
     }
   }else if(g===2)btn(tools,'クラクション',()=>act('horn'),p==='judge'?'gold':'');
   else for(const k of [-1,0,1])btn(tools,['← 左','↑ 直進','右 →'][k+1],()=>act(k),p==='judge'?'gold':'',p!=='judge')
 }
 function pauseManual(){if(!paused&&!m.result&&m.phase!=='intro'){manualPause=true;pause()}}
 function pause(){paused=true;last=0;if(raf)root.cancelAnimationFrame(raf);raf=0;audio?.suspend?.().catch(()=>{});if(node)refresh()}
 function resume(){if(dead||town||!paused||doc?.hidden)return;manualPause=false;paused=false;last=0;audio?.resume?.().catch(()=>{});if(node){refresh();if(!raf)raf=root.requestAnimationFrame(loop)}}
 function suspendForTown(on){
   if(dead||town===!!on)return;
   town=!!on;
   if(town){if(m)delete m.loadingSince;if(!paused)pause()}
   else if(!manualPause)resume()
 }
 function visibility(){if(!node||dead)return;if(doc.hidden){if(intermission||m.phase!=='intro')pause()}else if(!manualPause&&paused)resume()}
 function blur(){if(!paused&&!dead&&(intermission||m.phase!=='intro'))pause()}
 function focus(){if(!manualPause&&paused)resume()}
 function releaseScene(){
   street.release?.();
   for(const tag of Object.keys(silhouettes)){
     silhouettes[tag].width=silhouettes[tag].height=1;
     delete silhouettes[tag]
   }
 }
 function paintFrame(){
   if(!ctx||ctx.isContextLost?.())throw Error('描画領域を確保できません');
   paint(ctx)
 }
 function loop(now){
   raf=0;if(dead||paused||!run)return;
   try{
     if(intermission&&m.phase==='intro'&&!needed(m.game).every(ready)){
       m.loadingSince??=now;
       if(now-m.loadingSince>10000||needed(m.game).some(k=>!images[k]||images[k].complete&&!ready(k)))return end('cancel',true);
     }else if(m.phase==='story'&&!ready('actions')){
       // The first exposure must get its entire time even on a cold cache.
       if(!images.actions||images.actions.complete||m.loadingSince&&now-m.loadingSince>12000)return end('cancel',true);
       m.loadingSince??=now;
     }else if(last)step(Math.min(.25,Math.max(0,(now-last)/1000)));
     last=now;
     if(dead||!run)return;
     try{paintFrame()}
     catch{
       // Rebuild the textures once, preserving the clock, queue and verdict.
       // Resetting the surface also clears an interrupted save/clip stack.
       releaseScene();last=0;
       canvas.width=640;canvas.height=360;ctx=canvas.getContext('2d');
       ctx?.scale(.5,.5);paintFrame()
     }
   }catch(error){
     if(dead||ended)throw error;
     end(m?.result||'cancel',true);
     return
   }
   if(!dead&&run&&!paused)raf=root.requestAnimationFrame(loop)
 }
 function hit(e){
   const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H);
   const x=(e.clientX-r.left-r.width/2)/scale+640,y=(e.clientY-r.top-r.height/2)/scale+360;
   audioOn();
   if(m.game===1&&y>494&&y<=720&&x>=0&&x<545)act('switch');
   if(m.game===2&&y>440&&y<=720&&x>660&&x<=1280)act('horn')
 }
 function onKey(e){
   if(dead||town||!node||e.metaKey||e.ctrlKey||e.altKey)return;
   const key=e.key;
   if(key==='Tab'){
     const list=Array.from(node.querySelectorAll('button:not(:disabled)'));
     if(list.length){e.preventDefault();const n=list.indexOf(doc.activeElement);list[(n+(e.shiftKey?-1:1)+list.length)%list.length].focus()}return
   }
   if(!['ArrowLeft','ArrowRight','ArrowUp',' ','Escape','Enter','1','2','3'].includes(key))return;
   if((key==='Enter'||key===' ')&&e.target?.tagName==='BUTTON'&&!e.repeat)return;
   e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
   audioOn();
   if(key==='Escape'){if(paused)resume();else if(m.phase==='intro'||m.phase==='story')end('cancel');else pauseManual();return}
   if(paused)return;
   if(!m.game&&['1','2','3'].includes(key))select(+key);
   else if(m.phase==='intro'&&key==='Enter')tools.lastElementChild?.click();
   else if(m.game===1)act(({ArrowLeft:'回走',ArrowRight:'空車',' ':'switch'})[key]);
   else if(m.game===2&&key===' ')act('horn');
   else if(m.game===3)act(({ArrowLeft:-1,ArrowUp:0,ArrowRight:1})[key])
 }
 function open(id=0){
   if(dead||run||!host||![0,1,2,3,4].includes(id))return false;
   backFocus=doc.activeElement;options.fixed=!!id;select(id);
   node=make('section','cab74');node.setAttribute('role','dialog');node.setAttribute('aria-modal','true');node.setAttribute('aria-label',id===4?'救援シーン':'乗務チャレンジ');node.tabIndex=-1;
   const css=make('style','',style);view=make('div','cab74-v');canvas=make('canvas');const size=(root.innerWidth||400)<=550?864:1280;
   canvas.width=size;canvas.height=size*9/16;ctx=canvas.getContext('2d');ctx?.scale(size/W,size/W);
   if(!ctx){node=null;end('cancel',true);return false}
   info=make('div','cab74-rules');nav=make('div','cab74-nav');tools=make('div','cab74-keys');tools.setAttribute('aria-live','polite');
   view.append(canvas,info,nav);node.append(css,view,tools);host.append(node);
   canvas.addEventListener('pointerdown',hit);node.addEventListener('click',e=>e.stopPropagation());
   node.addEventListener('pointerdown',e=>e.stopPropagation());
   root.addEventListener('keydown',onKey,true);doc.addEventListener('visibilitychange',visibility);root.addEventListener('blur',blur);root.addEventListener('focus',focus);
   node.focus({preventScroll:true});refresh();run=true;last=0;raf=root.requestAnimationFrame(loop);return true
 }
 function destroy(){
   if(dead)return;dead=true;run=false;
   if(raf)root.cancelAnimationFrame(raf);raf=0;
   releaseScene();
   if(canvas)canvas.width=canvas.height=1;
   for(const im of Object.values(images))if(im!==options.projector?.rescue)im.onload=im.onerror=null;
   if(node){
     doc.removeEventListener('visibilitychange',visibility);root.removeEventListener('keydown',onKey,true);
     root.removeEventListener('blur',blur);root.removeEventListener('focus',focus);
     node.remove();node=null;backFocus?.focus?.({preventScroll:true})
   }
   audio?.close?.().catch(()=>{});audio=null
 }
 // Rehearsal uses the exact same clock and renderer with no player host.
 const api={open,destroy,suspendForTown,close:()=>end(m?.result||'cancel'),get active(){return run}};
 if(!host)Object.assign(api,{choose:select,start:begin,input:act,step,paint,read:()=>({...m,queue:m.queue.slice()}),ready});
 return api
};
