// The dispatch channel is the default in the installed edition. The local
// films, wallet, individual stories and sound recordings stay on the device.
window.TNEnsemble=function ensemble(){
 'use strict';
 // Six shifts of the microphone per case. Each regular opens, responds and
 // closes once. A fork changes the next two cuts and the following exchange.
 const cases=[
  ['返事のない夜',[
   ['道頓堀','pkj','91 70 b0','僕ら腐種は、うんちしか食べられない。','地下の兄弟に出前や。…誰や、今の！','この赤い傘、兄ちゃんが大事にしとった。'],
   ['店の裏口','asd','s2 c0 d0','裏口の非常ベルや！　中におるんか？','いつもの合図、コン、コン。…返事がない。','鎖は俺が切る！　奥で回収車が動いたぞ！'],
   ['分かれ道','kja','71 b1 e1','また赤い爪や！　蹴り飛ばしたる！','回収車の荷台に、兄ちゃんの手が見えた！','あの傷のある手、お兄ちゃんやよ！',
     ['どこを捜す？','回収車を追う','裏口に戻る','k1 k0','回収車の荷台から、手を振っとるぞ！','裏口の床に、傘の先で書いた地図じゃ。','あの傷のある手、お兄ちゃんやよ！','この印、中之島の橋を指しとるよ。']],
   ['中之島','sdp','h1 d0 D0','回収車を追ってきたら、橋で止まった！','横から赤い爪や！　俺の後ろへ！','荷台から弁当が！　ぎりぎりセーフ！',
     ['続き','回収車を追ってきたら、橋で止まった！','地図の印のとこに、回収車がおる！']],
   ['荷札','jas','s1 e2 h1','その弁当、底の紙を読んでみい。','七番車庫で、夜明けに一斉焼却やって。','この街のうんち、全部燃やす気や！'],
   ['橋のたもと','dpk','h2 92 72','回収局め。俺らを飢えさせて誘い出す気や。','じゃあ、兄弟をさらったのも罠？','せやけど聞こえるやろ。荷台から二回。']
  ]],
  ['仮面のおとり',[
   ['中之島','sdk','c1 91 70','コン、コン。これ、お兄ちゃんの合図や！','荷台の鎖は切った！　あとは赤い爪や。','俺が下をくぐって、荷台を開ける！'],
   ['荷台','pja','k0 b0 e2','弁当をどけたら…いた！　弟はどこ？','この傘、返すぞ。弟は七番車庫じゃと？','非常灯をつけるよ。爪、まだおる？'],
   ['追っ手','dkp','d0 91 x0','くそっ！　なんで兄ちゃんばっかり狙う？','目ぇ閉じとる。においで追ってるんや！','僕の上着を貸すよ。これで隠せる？',
     ['どう逃げる？','上着で隠す','車に誘う','k0 91','目ぇ閉じとる。においで追ってるんや！','座席にも兄ちゃんのにおいが残っとる。','僕の上着を貸すよ。これで隠せる？','空の車を狙ったよ。今なら逃げられる！']],
   ['橋の上','jas','s1 x0 c0','上着で隠れとれ。わしが兄の仮面をかぶる！','においまで同じや！　爪がつられとる！','ジンキチさん、橋の端まで追い詰められた！',
     ['続き','その隙に、わしが兄ちゃんの仮面をかぶる！','車の横で仮面をかぶる。次はわしを追え！']],
   ['欄干','kpj','61 91 b0','ジンキチ、頭下げえ！　蹴り飛ばすで！','爪が砕けた！　あの仮面、どうやって……','石こうに、晩飯を少々混ぜたんじゃ。'],
   ['後部座席','asd','a1 c1 62','ポンコツ、上着、返してもろた？','あっ、爪のかけらが上着にくっついてる！','窓から干しとけ！　七番車庫へ急ぐで。']
  ]],
  ['七番の扉',[
   ['七番車庫','ajp','a0 b0 91','非常停止が効かへん！　奥で弟の声や！','火の粉は傘で防ぐ。誰か、鍵を！','箱に鍵は…シュン、なんでフォーク？'],
   ['鍵穴','ksd','70 c1 d0','車のドアを盾にする。今のうちや！','先を一本曲げて、こう回したら……開いた！','仕上げに鎖を切るで。…お前、何者や？'],
   ['焼却炉','jpk','b1 91 61','仮面で爪を引きつける。火を消せ！','赤いレバーがある！　僕が引くよ！','火は消えた。けど防火扉が下りてくる！',
     ['火を消せ！','レバーを引く','放水する','60 a0','赤いレバーがある！　僕が引くよ！','僕がホースを持つ。水、出して！','火は消えた。けど防火扉が下りてくる！','消えた！　防火扉が勝手に閉まるぞ！']],
   ['防火扉','sda','c0 d0 e0','火は止まったのに、扉が止まらへん！','アナル、頼む！　俺らじゃ支えきれん！','腹ぺこで、もう腕に力が入らんよ。',
     ['続き','火は止まったのに、扉が止まらへん！','水で滑る！　みんな、壁に手ぇついて！']],
   ['最後の一口','pks','x0 71 c1','残ってるのは、弟の弁当だけだ。','弟が手ぇ伸ばしとる。自分のをやるって。','僕の分、隠してたんや。これ、食べて。'],
   ['脱出','daj','60 a0 b0','うんち一口で、ほんまに持ち上がるんか？','おかわり！　……うそうそ、今のうちや！','二人とも出たぞ！　あとは晩飯の奪還じゃ。']
  ]],
  ['夜明けの運賃',[
   ['搬出口','jds','b0 d0 c0','傘の下に集まれ！　また火の粉じゃ！','伏せえ！　赤い爪が兄ちゃんを狙っとる！','爪の先、兄ちゃんを包んで守ってる！'],
   ['爪の正体','apk','s2 91 71','非常灯をつけるよ。…爪、弟の背中から！','弁当より、お兄ちゃんを捜してたんだ。','二人とも乗り！　まだ爪が止まらへん！'],
   ['暴走','dsa','91 c1 61','最後の鎖も切った。もう怖ないで！','兄ちゃん、いつもの合図や。コン、コン。','扉は僕が支える。弟がこっちを見たよ！',
     ['弟を安心させろ','お椀を鳴らす','無線を渡す','91 k0','兄ちゃん、いつもの合図や。コン、コン。','お兄ちゃん、その無線で弟を呼んで！','扉は僕が支える。弟がこっちを見たよ！','扉を支えとく！　お兄ちゃんの声、届いた？']],
   ['二度の合図','pkj','x0 70 s1','コン、コン。返事だ！　弟の手を見て！','二人で一つの椀、しっかり握ってるわ。','爪がほどけた。もう、逃げんでええぞ。',
     ['続き','コン、コン。返事だ！　弟の手を見て！','弟が泣きながら、無線に返事したよ！']],
   ['朝の食卓','sap','c1 e1 91','お椀、二つとも大盛りにしといたよ。','お兄ちゃん、半分よけて何しとるの？','シュンにだって。隠してた分のお返し。'],
   ['お会計','kjd','72 s1 62','兄ちゃん、運賃やったら気にせんでええ。','椀を二度たたいたぞ。何の合図じゃ？','おかわりや。……うち、タクシーやぞ！']
  ]]
 ];
 const ids='dskajp',storeKey='rotation32.crew69';
 const cards={p:'P5',k:'70',j:'b0',a:'a1',s:'c0',d:'d0'};
 const alternateEndings=[
   [1,'地図まで描いて、僕らを誘ったの？'],
   [0,'車に乗ったら、また爪が寄ってこやん？'],
   [0,'足元ぬれてんで！　踏ん張れるか？'],
   [1,'無線でまた呼んどるぞ。今度は何じゃ？']
 ];
 const recall=[
  ['','今夜は地下の兄弟から返事がない。','回収車が兄弟の夜食を奪った。','兄弟を捜す六人は中之島へ。','落ちた弁当をポンコツが受け止めた。','夜明けには全員の食料が焼かれる。'],
  ['','荷台には兄が閉じ込められている。','弟は七番車庫に連れ去られた。','赤い爪は兄のにおいを追っている。','ジンキチが仮面で爪を引きつけた。','仮面のおかげで兄を救い出せた。'],
  ['','弟のいる焼却炉へは鍵が必要だ。','銀のフォークで扉を開けた。','火は消えたが、防火扉が下りてきた。','空腹のアナルには扉が重すぎる。','シュンが最後の一口を差し出した。'],
  ['','赤い爪は兄を守ろうとしていた。','兄を捜す弟の爪が暴走していた。','兄の声なら弟に届くはずだ。','兄弟の合図が通じ、赤い爪は消えた。','兄はシュンのために半分残していた。']
 ];
 // Each insert lives on the reel clock, before the next driver's first line.
 // Keep this inside the factory so the installed iframe gets it as well.
 const visits=[
   [0,1,'少女','あの車だよ！　この子が匂いを覚えてる！'],
   [1,1,'カネキ','荷台の鍵だ！　そっちで受け取れ！'],
   [2,2,'トーカ','奥を照らすよ。火を止める方法を探して！'],
   [3,1,'ヤモリ','搬出口は俺が支える！　車を出せ！']
 ];
 let guestArt;
 function guests(root){
   if(root.TNCut66&&'rescue' in root.TNCut66)return root.TNCut66.rescue;
   if(!root.Image||!root.TNCabArt?.actions)return null;
   if(!guestArt){
     guestArt=new root.Image();
     guestArt.src=root.TNCabArt.actions
   }
   return guestArt
 }
 function scene(root,plan){
   const q=plan.team57;
   return q.versions[plan.branch??0]
 }
 function compose(root,index,at,prior,draw,rand,resuming){
   const [title,rows]=cases[index];
   const intro=at===0?title:resuming?recall[index][at]:'';
   const guest=guests(root)?visits.findIndex(([act,scene])=>act===index&&scene===at):-1;
   const [place,actors,reel,a,b,c,fork]=rows[at];
   const pick=fork?.length===8,continuity=fork?.[0]==='続き';
   const choice=pick?{at:1,title:fork[0],options:fork.slice(1,3)}:null;
   const ep=root.Leads.byId(actors[0]).start;
   const near=draw.role==='miss'&&(draw.cab74==='hot'||!draw.opening57&&rand()<.16);
   const heat=near||draw.cab74==='hot'||draw.role==='eye'||draw.role==='seven';
   const salt=Math.floor(rand()*5);
   const lines=new Set();
   function cut(text,who,id,n){
     const take=who==='p'&&root.Speakers35?.ponTakes().find(t=>t.caption===text);
     const sound=take?[take.key,take.d]:root.Lines22?.[who]?.[text]||root.Voices23?.[who+'|'+text];
     const d=Math.max(1.63,.54+text.length*.092,sound?.[1]||0);
     const lead=n===0&&(intro||guest>=0)?(intro?(at===0?2.15:2.3):0)+(guest>=0?2.7:0):.10;
     // Leave room for the reaction and then the complete physical action.
     // No hold on ordinary replies, no change to the three-stop draw.
     const span=root.TNCut66?.span?.(index,at,n)||0;
     const total=lead+Math.max(d+.28,span)+(n===2&&heat?1.55:0);
     if(sound)lines.add(sound[0]);
     // Hold the title before the first exposure. Do not spend the opening
     // gestures (or the end of the line) underneath the six-person lineup.
     const start=(intro||guest>=0)&&n===0?lead:0;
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
     team57:{index,at,actors,versions,heat,title,place,intro,guest}}
 }
 function create(root,record,rand=Math.random){
   guests(root);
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
   bowl:[[.28,'knock',.45],[.6,'knock',.5,1.08]],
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
   if(!root.TNCut66?.pendingMotion&&!root.TNCut66?.fullMotion?.()){
     for(const id of ids)root.Cast39.warm(id)
   }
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
   if(q.guest>=0&&!k&&!m.decision&&elapsed>=-2.7&&elapsed<0){
     const im=guests(root);
     if(im?.naturalWidth&&im.complete!==false){
       const u=1+elapsed/2.7,frame=u<.235?0:u<.414?1:u<.6?2:3;
       const w0=im.naturalWidth/4,h0=im.naturalHeight/4;
       const [,,speaker,words]=visits[q.guest];
       const scale=Math.max(1200/(w0-4),h/(h0-4));
       const w1=(w0-4)*scale,h1=(h0-4)*scale;
       if(!screen?.helper?.(c,im,1200,h,q.guest,u))
         c.drawImage(im,frame*w0+2,q.guest*h0+2,w0-4,h0-4,(1200-w1)/2,(h-h1)/2,w1,h1);
       a.label(c,h,words,speaker);
       c.restore();
       return {score23:'drive',key:'teamRadio',id:'guest'+q.guest,duration:2.7,progress:u,osaka:true,dialogue:null}
     }
   }
   const shown=screen?.play(c,1200,h,{actor:who,caseIndex:q.index,turn:q.at,part:k,length,
     age:m.decision?m.decision.age:all?age:Math.max(0,elapsed)+(end?m.age||0:0),
     t,all,hot,result:end,route:p.branch??0,hold:elapsed-length});
   if(!shown)alternate(root,c,m,1200,h,t);
   const action=!all&&!hot&&!m.decision&&!m.result;
   if(all||hot){
     a.label(c,h,hot?(elapsed<cue.d+1.02?'リーチ':'最後の一つ！'):q.intro,
       hot||!q.at?'全員出動':'前回まで',hot?'#ffda7a':'#fffaf0');
     if(!hot&&shown&&screen?.scene==='cast')for(let i=0;i<6;i++){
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
     fx34:action?cues[cue.caption.includes('コン、コン')||cue.caption.includes('椀を二度')?'bowl':page]:undefined,osaka:true,dialogue:say?{...cue,elapsed}:null}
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
 record('rotation32.crew69','');shuffle32()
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
