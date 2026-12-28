// The dispatch channel is the default in the installed edition. The local
// films, wallet, individual stories and sound recordings stay on the device.
window.TNEnsemble=function ensemble(){
 'use strict';
 // Six shifts of the microphone per case. Each regular opens, responds and
 // closes once. A fork changes the next two cuts and the following exchange.
 const cases=[
  ['影のない客',[
   ['新世界','pkj','91 70 b0','待って。手を上げた子、影がないよ。','赤い爪や！　あの子が傘で弾いたで！','「おなかすいた」って、こっちに来るぞ。'],
   ['横断歩道','asd','s2 c0 d0','カイト、足元！　何か引っ張られとる！','黒い糸みたいな……あっ、口に入れた！','食われた影の中から、赤い獣が！'],
   ['街灯の下','kja','71 b1 e1','なあ、俺の影、ちゃんとあるか？','ライトで照らすぞ。そこに立っとれ。','車の影はあるのに、カイトのがない！',
     ['何を確かめる？','足元を照らす','傘の下を見る','k1 k0','ライトで照らすぞ。そこに立っとれ。','水たまりに、傘の下の顔が映っとる。','車の影はあるのに、カイトのがない！','あの子、カイトと同じ顔になっとるよ！']],
   ['雨の交差点','sdp','h1 d0 D0','影が消えた途端、カイトが二人に！','二人とも、俺の声が聞こえるか？','同じ声で「聞こえる」って、二回……。',
     ['続き','影が消えた途端、カイトが二人に！','傘の下に一人。車の横に、もう一人！']],
   ['無線の声','jas','s1 e2 h1','ほいじゃ、わしの名前を言うてみい。','傘の方が「ジンキチ」って答えたよ。','車の横の人は、思い出せないって。'],
   ['消えた名前','dpk','h2 92 72','名前を忘れた方が、本物なんか？','影と一緒に、記憶まで食べられたの？','なあ、俺の名前……カイトで合ってるか？']
  ]],
  ['二人のカイト',[
   ['翌晩・中之島','sdk','c1 91 70','昨日のお客さんや。カイトの影を食べた子！','橋の上やな。まだカイトの顔しとる。','「逃げて」って……俺の声で言うとる。'],
   ['橋のたもと','pja','k0 b0 e2','二人とも、こっちに歩いてくるよ。','おかしいのう。耳を澄ましてみい。','足音が三人分、聞こえとるよ。'],
   ['三人目の足音','dkp','d0 91 x0','三人目はどこや？　確かめるで。','ライトの先、赤い影が走っとる！','影だけだ。人はどこにもいないよ！',
     ['三人目を探せ','橋を照らす','無線を開く','k0 91','ライトの先、赤い影が走っとる！','マイクに足音が入る。俺のすぐ後ろや！','影だけだ。人はどこにもいないよ！','カイト、後ろ！　赤い影が追ってくる！']],
   ['橋の上','jas','s1 x0 c0','光で追い返すぞ。カイトを頼む！','カイト、手ぇ貸して！　引き上げるよ！','傘でかばってる。顔が女の子に戻った！',
     ['続き','光で追い返すぞ。カイトを頼む！','爪の音が近い。光で追い返すぞ！']],
   ['停車中の車内','kpj','61 91 b0','俺の影を食うたのに、何で俺をかばうんや？','あの子が鍵を投げてきた。札に「七」って。','その札なら、うちの古い車庫の鍵じゃ。'],
   ['橋を離れて','asd','a1 c1 62','ライトは消さんといて。橋を離れるよ！','無線や。あの子が「明日の夜に」って。','「七番の扉を開けて」か。みんなで行こ。']
  ]],
  ['七番の扉',[
   ['三日目・旧車庫','ajp','a0 b0 91','赤い傘の子が、七番の扉で待っとるよ。','昨日の鍵じゃ回らん。先が曲がっとる。','あの子の指、真っ赤だ。何度も試したんだ。'],
   ['鍵の行方','ksd','70 c1 d0','ここ、前にも来たわ。合鍵があるはずや。','カイト、車庫のことは覚えてるんやね。','手分けして探そ。どこに隠したんや？'],
   ['合鍵探し','jpk','b1 91 61','中から「家に帰りたい」って声がするぞ！','無線機の下に、鍵が貼ってあるよ！','せや。そこに隠したんは俺や。',
     ['どこを探す？','無線室','予備の車','60 a0','無線機の下に、鍵が貼ってあるよ！','車の日よけを下ろしたら、鍵が落ちた！','せや。そこに隠したんは俺や。','思い出した。あの車、俺が乗ってた。']],
   ['扉の奥','sda','c0 d0 e0','合鍵で開いた！　中から人の影が！','赤い爪や！　ここは俺が食い止める！','獣に食われる前に、ここに隠したんやね。',
     ['続き','合鍵で開いた！　中から人の影が！','車の鍵で開いた！　中から人の影が！']],
   ['七番車庫','pks','x0 71 c1','あれ……カイトの影だけ、どこにもない。','「ごめんね。おなか、すいてたの」って。','最後の影まで返したら、あの子は消える。'],
   ['彼女の約束','daj','60 a0 b0','腹が減ったら、記憶まで奪ってええんか？','「明日、返すね。私、もういいの」って。','待て。あんたも家に帰りたいんじゃろ？']
  ]],
  ['夜明けの運賃',[
   ['四日目・夜明け前','jds','b0 d0 c0','約束の晩じゃ。あの子が「さよなら」って。','影は返してほしい。けど消えんといてくれ！','待って。橋の上に、また赤い影が！'],
   ['中之島','apk','s2 91 71','あの子の傘が、また爪を弾いたよ！','あの子が泣いたら、獣まで泣いてる。','あれ、あんたの影や。今度は俺が助ける。'],
   ['朝日の迫る橋','dsa','91 c1 61','もう夜が明ける。どっちを先に助ける？','カイトに影が戻った！　あの子が透けてく！','ライトの光が集まって、鳥になったよ！',
     ['先に助けるのは？','カイト','傘の子','91 k0','カイトに影が戻った！　あの子が透けてく！','あの子に傘を差したよ。少しはもつかな。','赤い影は光を嫌う。ライトで追い込んで！','光の鳥が降りてきた。今がチャンスやよ！']],
   ['六台のライト','pkj','x0 70 s1','消えないで！　僕のライトも使って！','鳥が獣を押さえた！　六台で囲むで！','獣が砕けた！　影が足元に戻ったぞ！',
     ['続き','消えないで！　僕のライトも使って！','傘の下だけ暗いんだ。ライトで囲もう！']],
   ['日の出','sap','c1 e1 91','車庫の影も、それぞれの家に帰っていく！','カイト、みんなの名前、思い出せた？','ねえ、もう一度、僕の名前を呼んで。'],
   ['帰りの一台','kjd','72 s1 62','ポンコツ。……ただいま、ポンコツ。','「おなかすいた。おにぎりがいい」って。','運賃は今度でええ。まず、朝飯にしよか。']
  ]]
 ];
 const ids='dskajp',storeKey='rotation32.crew66';
 const cards={p:'P5',k:'70',j:'b0',a:'a1',s:'c0',d:'d0'};
 // The answer on the third spin comes back at the end of the case,
 // even if the viewer left the game between the two scenes.
 const alternateEndings=[
   [1,'偽物は、水たまりで顔が変わった方だよ。'],
   [0,'爪の音が遠のいた。今のうちに橋を出て！'],
   [0,'車のことは覚えてても、仲間の名前は？'],
   [1,'カイトの影も戻ったぞ。傘を閉じてええ。']
 ];
 // A saved chapter can start in the middle of an exchange. Give the
 // viewer a short lead-in once, without revealing its outcome.
 const recall=[
  ['','赤い傘の子には影がない。','あの子がカイトの足元で何かを食べた。','街灯の下、カイトの影が消えた。','同じ顔の二人が、同じ声で返事をした。','相棒の名前を言えたのは傘の子だけ。'],
  ['','橋の上にカイトと、彼に化けた子がいる。','二人しかいないのに、足音は三人分。','三人目の正体は赤い影だった。','傘の子が赤い影からカイトを守った。','託されたのは、古い車庫の鍵。'],
  ['','七番の扉の鍵は曲がっていた。','カイトは車庫に合鍵を残していた。','合鍵を手に七番の扉へ。','あの子は車庫に人の影をかくまっていた。','影を返せば、あの子は消えてしまう。'],
  ['','影を返しに来た子のそばに、赤い影が。','赤い影は、あの子自身の影だった。','光を使って、赤い影を足元へ。','赤い影が持ち主の足元に戻った。','カイトは仲間の名前を思い出せるか。']
 ];
 function scene(root,plan){
   const q=plan.team57;
   return q.versions[plan.branch??0]
 }
 function compose(root,index,at,prior,draw,rand,resuming){
   const [title,rows]=cases[index];
   const intro=at===0?title:resuming?recall[index][at]:'';
   const [place,actors,reel,a,b,c,fork]=rows[at];
   const pick=fork?.length===8,continuity=fork?.[0]==='続き';
   const choice=pick?{at:1,title:fork[0],options:fork.slice(1,3)}:null;
   const ep=root.Leads.byId(actors[0]).start;
   const near=!draw.opening57&&draw.role==='miss'&&rand()<.16;
   const heat=near||draw.role==='eye'||draw.role==='seven';
   const salt=Math.floor(rand()*5);
   const lines=new Set();
   function cut(text,who,id,n){
     const take=who==='p'&&root.Speakers35?.ponTakes().find(t=>t.caption===text);
     const sound=take?[take.key,take.d]:root.Lines22?.[who]?.[text]||root.Voices23?.[who+'|'+text];
     const d=Math.max(1.63,.54+text.length*.092,sound?.[1]||0);
     const lead=intro&&n===0?(at===0?2.15:2.3):.10;
     // Leave room for the reaction and then the complete physical action.
     // No hold on ordinary replies, no change to the three-stop draw.
     const span=root.TNCut66?.span?.(index,at,n)||0;
     const total=lead+Math.max(d+.28,span)+(n===2&&heat?1.55:0);
     if(sound)lines.add(sound[0]);
     // Hold the title before the first exposure. Do not spend the opening
     // gestures (or the end of the line) underneath the six-person lineup.
     const start=intro&&n===0?lead:0;
     return {total,seg:[{id,secs:total-start,start}],dub:[{
        who,speaker:root.Osaka.cast[who],caption:text,key:sound?.[0]||null,silent:!sound,d,at:lead,color:root.Osaka.colors[who]
     }]}
   }
   function version(i){
     const words=[continuity?fork[1+prior]:a,pick?fork[4+i]:b,pick?fork[6+i]:c];
     if(at===5&&prior){
       const [turn,line]=alternateEndings[index];
       words[turn]=line
     }
     const shots=reel.split(' ');if(pick)shots[1]=fork[3].split(' ')[i];
     const units=words.map((s,n)=>cut(s,actors[n],shots[n],n));
     return {ep,num:(at+1)+'/6',name:title,location:place,thumb:cards[actors[0]],units,race:false,choice}
   }
   const v=version(0),versions=[v,pick?version(1):v];
   for(const item of versions)item.lines=[...lines];
   return {...draw,ep,choice,autoPick:pick?+(rand()>=.5):undefined,slot23:true,salt,challenge:false,
     chase:near?(salt%2):null,eyeDigit:actors[0]==='p'?9:ids.indexOf(actors[0])+1,
     program32:{at,count:6,kind:'crew',title,label:'全員編',hint:place,owner:actors[0]},
     team57:{index,at,actors,versions,heat,title,place,intro}}
 }
 function create(root,record,rand=Math.random){
   let data;
   try{data=JSON.parse(record(storeKey))}catch{}
   let cursor=Number.isInteger(data?.cursor)&&data.cursor>=0&&data.cursor<cases.length*6?data.cursor:0;
   let prior=Number(data?.prior===1),chosen,active,resuming=true;
   function next(draw){
     const p=compose(root,Math.floor(cursor/6),cursor%6,prior,draw,rand,resuming);
     active=p.team57;chosen=null;
     return p
   }
   function choose(p,i){if(active&&p?.team57===active&&p.choice&&(i===0||i===1))chosen=i}
   function finish(p){
     if(!active||active!==p?.team57)return;
     if(p.choice)choose(p,p.branch);
     prior=active.at===5?0:chosen??prior;
     cursor=(cursor+1)%(cases.length*6);active=null;resuming=false;
     record(storeKey,JSON.stringify({cursor,prior}))
   }
   return {next,choose,finish,team:true};
 }
 // Reuse the installed sound mix and its reel clock. These inserts have
 // different cues from the standalone action reels they were cut from.
 const cues={
   h1:[[.18,'knock',.38],[.32,'knock',.43,1.08]],
   s2:[[.14,'wind',.24],[.43,'rev',.32]],
   62:[[.11,'rev',.27],[.48,'swell',.34]],
   91:[[.24,'cloth',.22],[.58,'switch',.33]]
 };
 // Speech and lowered lids were painted as separate full exposures. Keep
 // the hair, eyes, collar and silhouette on the resting registration.
 // Coordinates are in the 512-unit portrait, before mirroring or headgear.
 const marks64={
   k40:[[302,333,32,21,0.19],[292,217,34,16,0.34,2,11],[359,240,17,10,0.3,-3,6]],
   k45:[[277,317,39,22,0.08],[255,215,32,15,0.26,-1,2],[335,228,24,13,0.14,-1,2]],
   d:[[275,328,46,30,0],[224,222,36,16,0.05,0,10],[315,217,36,16,-0.11,-1,10]],
   d46:[[244,331,47,30,0],[198,223,33,15,0.05,1,3],[286,217,35,15,-0.13,3,3]],
   a:[[221,299,47,27,-0.08],[167,201,26,14,0.17,4,30],[253,194,38,17,-0.14,4,32]],
   a45:[[245,298,48,26,-0.14],[190,209,35,14,-0.14,0,3],[280,194,35,13,-0.15,0,3]],
   j:[[320,279,35,24,0.15]],
   j46:[[328,280,37,25,0.15]],
   p:[[281,330,46,29,-0.1],[317,222,33,13,-0.21,3,34]],
   s:[[271,325,45,27,0],[227,218,34,17,0.12,20,37],[316,218,34,17,-0.1,18,37]],
   s45:[[282,311,47,27,0.07],[249,213,34,15,0.15,1,3],[332,224,32,14,0.13,2,2]],
 };
 const details=new WeakMap();
 function register(art,im,path){
   const marks=marks64[path.split('/').pop().split('.')[0]];
   if(!marks||!art.getContext||details.has(art))return;
   // Only the mouth and the visible eyes are sampled. Keep the full
   // downcast pose available for bows. All work is done once on decode.
   function patch([x,y,rx,ry,theta,dx=0,dy=0],cell){
     const r=Math.ceil(Math.max(rx,ry))+2,d=2*r;
     const tile=document.createElement('canvas');
     tile.width=tile.height=d;
     const g=tile.getContext('2d');
     g.drawImage(im,cell*512+x+dx-r,y+dy-r,d,d,0,0,d,d);
     g.globalCompositeOperation='destination-in';
     g.translate(r,r);g.rotate(theta);g.scale(rx,ry);
     const feather=g.createRadialGradient(0,0,0,0,0,1);
     feather.addColorStop(0,'#000');
     feather.addColorStop(cell===1?.86:.75,'#000');
     feather.addColorStop(1,'#0000');
     g.fillStyle=feather;g.fillRect(-4,-4,8,8);
     return [tile,x-r,y-r]
   }
   const [mouth,...lids]=marks;
   details.set(art,{lip:patch(mouth,1),eyes:lids.map(eye=>patch(eye,2))})
 }
 function faceParts(c,art,talk,blink){
   const parts=details.get(art);
   if(!parts)return;
   if(talk)c.drawImage(...parts.lip);
   if(blink)for(const eye of parts.eyes)c.drawImage(...eye)
 }
 // Registration in the 512-unit reference sheets. Apply every measurement
 // together, before the accessory and talking overlays are attached.
 function fit45(src){
   return src.replace(/function fileFor\(id\)\{[^\n]+/,"function fileFor(id){return 'cast39/'+('sak'.includes(id)?id+'45':id)+'.webp'}")
     .replace(/const regs=\{[\s\S]*?\n\};/,`const regs={
 p:[255,220,239],d:[259,218,243],k:[254,216,246],
 a:[263,204,259],s:[256,215,232],j:[275,184,234]
};`)
     .replace(/(const neckline=\{\s*k:\{)[\s\S]*?(?=\n \},)/,`$1
  normal:[512,288,357,288,338,324,305,360,278,373,248,371,206,344,171,306,152,278,0,278],
  4:[512,293,355,293,333,347,303,377,277,385,247,380,209,353,168,310,148,280,0,280]`)
     .replace(/\n s:\{\s*normal:[\s\S]*?(?=\n \},\s*j:\{)/,`
 s:{
  normal:[512,294,355,294,335,331,306,362,278,370,251,364,212,330,180,293,150,282,0,282],
  4:[512,309,362,309,338,347,310,381,282,385,251,376,198,325,170,280,0,280]
 },
 a:{
  normal:[512,268,389,268,356,306,322,347,295,369,264,380,233,375,208,364,172,335,148,302,0,302],
  4:[512,273,383,273,333,346,287,383,252,394,215,382,171,346,146,310,0,310]`)
     .replace(/\n d:\[\[275,220,[^\n]+|\n d:\[\[237,220,[^\n]+/,'\n d:[[275,220,-.04],[275,220,-.04],[275,228,0],[225,224,-.09],[281,219,-.03],[352,154,-.09]],')
     .replace(/\n k:\[\[[^\n]+\n s:\[\[[^\n]+\n a:\[\[[^\n]+/,`
 k:[[292,221,.13],[292,221,.13],[292,221,.13],[292,221,.13],[293,218,.13],[293,221,.13]],
 s:[[290,217,.10],[290,217,.10],[290,218,.10],[290,217,.10],[290,225,.10],[290,217,.10]],
 a:[[235,201,-.13],[235,201,-.13],[235,201,-.13],[235,200,-.13],[235,200,-.13],[235,201,-.13]],`)
     .replace(/const gaze=[^;]+;/,"const gaze=id==='a'||(id==='d'&&[3,4].includes(index))?-1:1;")
     .replace(/(function registration\(id,index,headOnly\)\{[^\n]*\n[^\n]*\n)[^\n]+/,'$1 return [251,215,247,-.049]')
     .replace(/(function cover\(c,x,y,size,t,gold,headOnly,drawMosaic\)\{[^\n]*\n[^\n]*\n)[^\n]+/,'$1 const [mx,my]=gold?[278,313]:[275,325];')
 }
 function castScript(src){
   if(!src.includes('function cut(c,art,id,index,headOnly){')||
      !src.includes('try{entry.art=matte(im)}catch{}'))return src;
   return src
     .replace('try{entry.art=matte(im)}catch{}',"$&\n   root.TNTeam57.register(entry.art,im,fileFor(id));")
     .replace('if(!talk&&(t+phase[id])%4.43<.15)return 2;', '')
     .replace('function cut(c,art,id,index,headOnly){','function cut(c,art,id,index,headOnly,blink){')
     .replace('const sx=index%3*unit,sy=floor(index/3)*unit;',
        'const mouth=index===1&&root.TNTeam57.readyParts(art);const sx=mouth?0:index%3*unit,sy=floor(index/3)*unit;')
     .replace('c.drawImage(art,sx+1,sy+1,510,510,1,1,510,510);',
        '$&\n if(mouth||blink&&index===0)root.TNTeam57.faceParts(c,art,mouth,blink);')
     .replace('cut(c,art,id,index,opt.headOnly);',
        'cut(c,art,id,index,opt.headOnly,!opt.fixed&&!opt.talk&&(opt.blink??((t+phase[id])%4.43<.115)));')
     .replace('8*bow+1.05*sin(2.34*t+phase[id])','8*bow+.54*sin(1.53*t+phase[id])')
     .replace('.014*sin(1.8*t+phase[id])+.052*turn+.046*bow','.028*turn+.039*bow')
 }
 // A silent caption still has phrasing. Budget time for punctuation,
 // close the mouth for a stop or nasal, carry the preceding long vowel.
 // Keep the actual dialogue clock and the recording duration untouched.
 const phrasing=new Map();
 function speech(line,fraction){
   if(fraction<0||fraction>=1)return 0;
   let seq=phrasing.get(line);
   if(!seq){
     let end=0,last=0,beat=0;
     const events=[];
     for(const ch of line){
       if(/[「」『』]/.test(ch))continue;
       const stop=/[、。…！？　]/.test(ch),short=/[っッんン]/.test(ch);
       const weight=stop?(ch==='…'?2.2:1.42):short?.77:/[ぁぃぅぇぉゃゅょャュョ]/.test(ch)?.36:/[一-龯]/.test(ch)?1.46:1;
       const carry=/[ーぁぃぅぇぉゃゅょャュョ]/.test(ch);
       const level=stop||short?0:carry?last:[.82,.29,.93,.66,.24][beat++%5];
       if(stop||short)beat=0;
       end+=weight;
       events.push({end,level});last=level
     }
     seq={events,end};phrasing.set(line,seq)
   }
   return seq.events.find(e=>e.end>fraction*seq.end)?.level||0
 }

 // Use the installed driving exposures if the separate film transfer
 // cannot run. Do not substitute a portrait, including during decisions.
 function alternate(root,c,m,w,h,t){
   const phase=Math.max(0,t||0),n=Math.floor(phase*8)%8;
   const page=['61','91','60','62'][Math.floor(phase)%4];
   const pic=root.CelBank.picture(m,{page,id:page,key:page,frame:n,osaka:true});
   if(!pic?.image||pic.cols!==4||pic.rows!==2)return false;
   const sw=pic.image.width/4,sh=pic.image.height/2,k=Math.max(w/sw,h/sh);
   c.drawImage(pic.image,n%4*sw+(sw-w/k)*.5,Math.floor(n/4)*sh+(sh-h/k)*.5,w/k,h/k,0,0,w,h);
   return true
 }
 function warm(root,p){
   if(!p.team57)return;
   for(const id of ids)root.Cast39.warm(id);
   root.Gold37.warm('p')
 }
 function option(root,c,m,i){
   const {plan:p,t,decision:d}=m,w=c.canvas.width,h=c.canvas.height;
   const id=p.team57.actors[i+1];
   if(!root.TNCut66?.play(c,w,h,{choice:true,actor:id,age:d.age,t}))alternate(root,c,m,w,h,t+i)
 }
 function play(root,c,m,h){
   const p=m.plan,q=p.team57,t=m.t,a=root.Gold37.art;
   const k=m.decision?0:Math.min(2,m.landed),unit=scene(root,p).units[k];
   const cue=unit.dub[0],who=cue.who;
   const age=m.result?unit.total:m.decision?0:k?m.landAge:m.spinTime;
   const elapsed=age-cue.at;
   const say=elapsed>=0&&elapsed<cue.d+.16&&!m.decision&&!m.result;
   const all=q.intro&&k===0&&elapsed<0&&!m.decision;
   const length=unit.total-cue.at-(k===2&&q.heat?1.55:0);
   const hot=q.heat&&!m.result&&k===2&&elapsed>=length;
   const current=root.Osaka.shot(m);
   // A short payout is a hold on the last exposure, not a fourth angle
   // flashing a three-person lineup for a fraction of a second.
   const end=m.result&&k===2;
   const page=unit.seg[0].id;
   const shot=end?{...current,key:page,page,id:'held'+page,osaka:true,frame:7,progress:1,
     block:k,part:k,sceneAge:unit.total,duration:unit.total,repeat:0,dialogue:null,thought:null}:current;
   const screen=root.TNCut66;
   c.save();c.scale(c.canvas.width/1200,c.canvas.height/h);
   c.beginPath();c.rect(0,0,1200,h);c.clip();
   const shown=screen?.play(c,1200,h,{actor:who,caseIndex:q.index,turn:q.at,part:k,length,
     age:m.decision?m.decision.age:all?age:Math.max(0,elapsed)+(end?m.age||0:0),
     t,all,hot,result:end,route:p.branch??0,hold:elapsed-length});
   if(!shown)alternate(root,c,m,1200,h,t);
   const action=!all&&!hot&&!m.decision&&!m.result;
   if(all||hot){
     a.label(c,h,hot?(elapsed<cue.d+1.02?'リーチ':'最後の一つ！'):q.intro,
       hot||!q.at?'全員出動':'前回まで',hot?'#ffda7a':'#fffaf0');
     if(!hot&&shown&&screen?.art)for(let i=0;i<6;i++){
       a.txt(c,root.Osaka.cast[ids[i]],100+200*i,h-Math.min(105,h*.29),Math.min(42,h*.104),'#fff5e0',178,6,a.sans)
     }
   }else if(!m.decision){
     if(k<2||!root.Night23.reach(m)){
       const span=Math.max(194,q.place.length*39+43);
       a.rect(c,1184-span,12,span,57,'#080a18cf');
       a.rect(c,1184-span,12,6,57,cue.color||'#ffce82');
       a.txt(c,q.place,1184-span/2,40,37,'#fff2da',span-19,2,a.sans)
     }
     if(!m.result||!m.amount)a.label(c,h,cue.caption,cue.speaker)
   }
   c.restore();
   return {score23:hot?'tension':'drive',key:hot?'teamReach':action?page:'teamRadio',
     id:'team'+q.index+'-'+q.at+'-'+k,duration:shot?.duration,progress:shot?.progress,
     fx34:action?cues[page]:undefined,osaka:true,dialogue:say?{...cue,elapsed}:null}
 }
 function prepare(source,name){
   if(name==='cast39.js')return castScript(source);
   if(name==='gold37.js')return source
     .replace('const art=Object.freeze({rect,path,','const art=Object.freeze({plate:key=>images[key],rect,path,')
     .replace('const opt={mood,bow:extra.bow,headOnly:coat,','const opt={mood,blink:extra.blink,bow:extra.bow,headOnly:coat,');

   if(name==='osaka.js')return source.replace('function scene(p,m){','function scene(p,m){if(p.team57)return root.TNTeam57.scene(root,p);');
   if(name==='screen23.js')return source
     .replace('shot=root.YakoStage.render(c,w,H,m);','shot=p.team57?root.TNTeam57.play(root,c,m,h):root.YakoStage.render(c,w,H,m);')
     .replace('shot={...shot,score23:(p.ep','if(!p.team57)shot={...shot,score23:(p.ep')
     .replace('if(age>=0){finish25(c,m,h,age);mode=null}',"if(age>=0&&(!p.team57||p.chase!=null||m.amount>0||p.role==='replay')){finish25(c,m,h,age);mode=null}");
   if(name==='timeline.js')return source
     .replace('picked:null,limit:2.55','picked:null,limit:plan.team57?4.8:2.55')
     .replace("if(!force&&plan.slot23&&won>=200&&phase!=='blackout')",
       "if(!force&&plan.slot23&&won>=200&&phase!=='blackout'&&(!plan.team57||plan.role==='seven'||plan.devil38||plan.special))")
     .replace('const rest=plan.live25&&big()',`const rest=plan.team57&&!big()?(plan.chase!=null?2.35:plan.role==='miss'?.29:.84):plan.live25&&big()`);
   if(name!=='game.js')return source;
   return source
     // Let viewers join the radio conversation in autoplay. Use the same
     // parking check as a manual choice, and revalidate after the dialog.
     // Closing it or doing nothing leaves the clock's automatic pick intact.
     .replace(/function pick\(i\)\{\n if\(!manual\|\|!alive\(\)([^\n]*)\n/,`function pick(i){
 const here=clock.read();
 if(!manual&&(!here.plan.team57||!here.decision||here.decision.picked!=null))return;
 if(!alive()$1
 if(!manual&&!safe())return requestControl(()=>{
   if(safe()&&clock.read().plan===here.plan)pick(i)
 });
`)
     .replace('b.disabled=!manual||d.picked!=null;', 'b.disabled=(!manual&&!p.team57)||d.picked!=null;')
     .replace('if(manual&&clock.read().decision&&','if((manual||clock.read().plan.team57)&&clock.read().decision&&')
     .replace('if(!manual)$(\'timeLine\').style.transform=',`if(p.team57&&!manual&&d.picked==null){
   const hint='選ぶ・あと'+Math.max(1,Math.ceil(d.limit-d.age))+'秒';
   if($('pickMode').textContent!==hint)$('pickMode').textContent=hint
 }
 if(!manual)$('timeLine').style.transform=`)
     .replace('if(!CelBank.portrait(c,b.dataset.key,',`if(p.team57){TNTeam57.option(window,c,m,b===choiceButtons[0]?0:1);continue}
  if(!CelBank.portrait(c,b.dataset.key,`)
     // The result handler announces the final payline. The mechanical stop
     // precedes a possible blackout, so it must not announce the line too.
     .replace(/if\(kind==='detent'&&value===3\)\{const m=clock\.read\(\);\$\('reels'\)\.setAttribute\('aria-label',[^\n]+/, '')
     // The same session can intentionally choose a solo film. A new visit
     // always opens on dispatch, even if the last wardrobe was saved in solo.
     .replace(/ if\(!mainHero&&!duelLink&&!\['scene','mode','ride','battle','hero'\][\s\S]*?(?= const battleLink=)/,'')
     .replace("if(first32||qs21.get('mode')==='start')intro32(boot32);else boot32();","if(qs21.get('mode')==='start')intro32(boot32);else boot32();")
     .replace('function serial(draw){',`function serial(draw){
 if(mix32?.team)return mix32.next(draw);`)
     .replace("function shuffle32(){","function shuffle32(individual=false){")
     .replace("mix32=Program32.create(record);seq=0;","mix32=individual?Program32.create(record):TNTeam57.create(window,record);seq=0;")
     .replace("qs21.has('scene')&&qs21.get('mode')!=='start')mix32=Program32.create(record);","qs21.has('scene')&&qs21.get('mode')!=='start')mix32=TNTeam57.create(window,record);")
     .replace("if(p.cast56)mix32?.finish(p);","if(p.cast56||p.team57)mix32?.finish(p);")
     .replace("if(p.cast56){","if(p.cast56||p.team57){")
     .replace("body.dataset.cast56=p.cast56?",`TNTeam57.warm(window,p);
 body.dataset.cast56=p.team57?'t'+p.team57.index+(p.team57.at+1):p.cast56?`)
     .replace("$('heroName').textContent='全員モード';","$('heroName').textContent=p.team57?'全員モード':'個人編リレー';")
     .replace("'主役切替　現在は全員モード'","'主役切替　現在は'+$('heroName').textContent")
     .replace("const story=Osaka.story[plan.ep];","const story=plan.team57?Osaka.scene(plan):Osaka.story[plan.ep];")
     .replace("$('epNum').textContent=Leads.byId(variety.owner).name;","$('epNum').textContent=plan.team57?'全員モード':Leads.byId(variety.owner).name;")
     .replace("start(serial(spin33()))",`// The opening two autoplay scenes draw from ordinary street
 // outcomes. Only the first roll selects the bucket. Manual play is unchanged.
 if(mix32?.team&&games<2){
   let first=true;
   const roll=()=>{const n=Math.random();if(!first)return n;first=false;return (6+n*426)/432};
   return start(serial({...T.liveDraw(roll),opening57:true}))
 }
 start(serial(spin33()))`)
     .replace("if(!p.cast56&&Gold37.schedule","if(!p.cast56&&!p.team57&&Gold37.schedule")
     .replace("else if(!p.cast56&&!p.gold37)Mirror36.coda","else if(!p.cast56&&!p.team57&&!p.gold37)Mirror36.coda")
     .replace('全員モードでは、6人が一巡するまで主役は重なりません。物語の合間には配車や特別編が入ります。','全員モードでは6人で一つの依頼を解決します。全4話、各6場面です。')
     .replace("dialog('本編の再生',shortcut38()",`dialog('本編の再生',button('mix32','全員モード　｜　6人で出動','primary')+
  button('lead','個人編　｜　主役を選ぶ','soft')+
  button('relay57','個人編リレー　｜　6人の別々の物語','soft')+shortcut38()`)
     .replace("a=>a==='devil38'?demo38():a==='night37'?menu37():a==='files37'?library37()", "a=>a==='lead'?modePicker():a==='relay57'?shuffle32(true):a==='devil38'?demo38():a==='night37'?menu37():a==='files37'?library37()")
     .replace("function options32(){",`function reset57(){
 if(blocked32())return;
 record('rotation32.crew66','');shuffle32()
}
function options32(){`)
     .replace("button('mix32','<b>おまかせ</b><small>違う物語を選ぶ</small>","button('reset57','<b>全員編を最初から</b><small>最初の依頼へ戻る</small>")
     .replace("a=>a==='lead'?modePicker():a==='relay57'", "a=>a==='reset57'?reset57():a==='lead'?modePicker():a==='relay57'")
     .replace("if(a==='mix32')return shuffle32();","if(a==='reset57')return reset57();if(a==='mix32')return shuffle32();")
     .replace("本編　おまかせ・初めから","本編　全員モード・個人編の選択")
     .replace("<b>'+restartIcon32+'初めから</b><small>序章から全21話</small>","<b>'+restartIcon32+'旧本編</b><small>序章から全21話</small>")
     .replace('「初めから」は序章に続いて','「旧本編」は序章に続いて')
     .replace('通常の自動と手動は同じ抽選です。','')
     .replace('自動も手動も同じ確率で抽選します。','全員モードの自動再生では、冒頭の2回転は大当たりを除きます。')
     .replace('「音声 再開」と出たら','「音を出す」と出たら')
     .replace('大当たりの間だけ unravel に切り替わります。YouTubeが再生できないときは内蔵曲が流れます。','大当たりでは内蔵曲が流れます。')
     .replace(/本編は全21話。[^<]+(?=<\/p>)/,'最初は全員モードです。6人が無線で協力する全4話で、各話の3場面目は二択です。自動再生中も、車外または停車中に選択できます。約5秒で自動的に決まります。「本編」から全員編のやり直し、個人編、個人編リレー、旧本編（全21話）を選べます。')
     .replace("data-act=\"all\" aria-pressed=\"'+!mainHero+'","data-act=\"all\" aria-pressed=\"'+!!mix32?.team+'")
     .replace("主役切替　｜　6人の物語","全員モード・個人編の選択")
 }
 return {cases,create,scene,warm,play,option,prepare,fit45,register,readyParts:art=>details.has(art),faceParts,speech};
};
