// The dispatch channel is the default in the installed edition. The local
// films, wallet, individual stories and sound recordings stay on the device.
window.TNEnsemble=function ensemble(){
 'use strict';
 // Six shifts of the microphone per case. Each regular opens, responds and
 // closes once. A fork changes the next two cuts and the following exchange.
 const cases=[
  ['はぐれた兄弟',[
   ['新世界','pkj','91 70 b0','兄弟のお迎えだ。弟が迷子だって！','兄ちゃんは今、どこや？','わしと一緒じゃ。弟は赤い帽子じゃと。'],
   ['商店街','asd','s2 c0 d0','赤い帽子の子なら、店の裏に入ったよ。','店の裏、階段と路地に分かれてる。','階段か路地か。どっちを捜そか？'],
   ['店の裏口','kja','71 b1 e1','俺は交番に連絡する。捜索頼むで！','気になる方から調べてくれ。','ここ、下から音がせえへん？',
     ['どちらを調べる？','地下の階段','裏の路地','k1 k0','階段の下に赤い帽子が落ちとる！','路地の奥の通気口から声がするぞ。','扉の向こうから声がするで！','この通気口、地下につながっとる。']],
   ['地下の入口','sdp','h1 d0 D0','小さな音が二回、聞こえる。','店長さんが地下の鍵を落としたって！','鍵なら、俺が拾ったじゃんやで！',
     ['続き','帽子のそばの扉、二回鳴ったよ。','通気口の隣の扉、二回鳴ったよ。']],
   ['扉の前','jas','s1 e2 h1','二回たたくのが兄弟の合図じゃと。','こっちからも返したろ。','トントン……ほら、返事が来た！'],
   ['兄弟の再会','dpk','h2 92 72','頼む。あと、ひとひねり。','赤い帽子、ちゃんと返せたよ！','ほな、二人そろって出発や。']
  ]],
  ['花嫁の忘れ物',[
   ['中之島','sdk','c1 91 70','後部座席に花嫁さんの指輪が！','どこの式場や？　届けに行こ！','橋の向こうに教会が二つあるで。'],
   ['川沿い','pja','k0 b0 e2','どっちだろ。何か聞いてない？','花婿が「ばあちゃんが鐘を鳴らす」って。','ほな、鐘が目印やな！'],
   ['橋のたもと','dkp','d0 91 x0','橋まで来たで。どうやって確かめる？','右の教会には鐘があるで。','花嫁さん、ここにいるよ！',
     ['場所を確かめるには？','鐘を探す','式場に聞く','k0 91','川沿いに鐘楼が見えたで。','電話で確認したで。川沿いの方や！','鐘の下で、花嫁さんが手を振ってる！','着いたよ。入口で待ってるって。']],
   ['教会前','jas','s1 x0 c0','入口で待っとく。箱は今どこじゃ？','シュンの車や。橋で渋滞に巻き込まれた。','ここからは走った方が早い！',
     ['続き','鐘の下に着いたぞ。指輪は今どこじゃ？','入口で待っとるぞ。指輪は今どこじゃ？']],
   ['橋の上','kpj','61 91 b0','こっちに駐車場あるで。停めて走れ！','花嫁さんに、もうすぐ着くって伝えたよ。','シュン、こっちじゃ！　花嫁さんが待っとる。'],
   ['指輪の交換','asd','a1 c1 62','式には間に合ったけど、指輪は？','鐘の下で、指輪を渡せたよ！','鐘、聞こえたか？　おばあちゃんや！']
  ]],
  ['最後の一杯',[
   ['閉店前の食堂','ajp','a0 b0 91','ここのラーメン、今夜で食べ納めや。','店主が引退するんじゃと。','夜勤明けに、六人でよく来たよね。'],
   ['駅前','ksd','70 c1 d0','最後にみんなで食べに行かへん？','閉店まであと十分だよ。','全員は無理や。俺はまだ迎車中や。'],
   ['店のカウンター','jpk','b1 91 61','大将が店の外でも食べられるって。','じゃあ、どうやって運ぼう？','どこで落ち合おか？',
     ['店主に頼むのは？','出前を頼む','丼を借りる','60 a0','配達してくれるって。六人分ね。','丼は明日返す約束で借りたよ。','じゃあ届け先を決めよか。','ほな、こぼさんように運ぼか。']],
   ['車庫の休憩室','sda','c0 d0 e0','車庫の休憩室なら六人で座れるよ。','最後の送迎、終わったで！','俺が先に着いた。箸、並べとくわ。',
     ['続き','配達先は車庫にしよう。机もあるよ。','車庫で食べよう。丼を洗って返せるよ。']],
   ['車庫の前','pks','x0 71 c1','ラーメンが届いたよ。あれ、七人分？','一つ多いで。誰の分や？','いつもは厨房にいる、あの人の分。'],
   ['七つ目の席','daj','60 a0 b0','出前の車に、大将も乗せてきたで！','おっちゃん、替え玉は人数分な！','こら。今日は大将もお客さんじゃ。']
  ]],
  ['消えた相棒',[
   ['夜明け前','jds','b0 d0 c0','相棒の無線が急に切れたんじゃ。','カイトか？　最後はどのへんや？','駅の近くで、タイヤがパンクしたって。'],
   ['駅の周辺','apk','s2 91 71','駅の出口、北と南のどっちや？','カイト、聞こえたら返事して！','……聞こえるか？　きた……踏切の……'],
   ['途切れた無線','dsa','91 c1 61','また切れた！　どこの踏切やろ？','もう一度聞いてみるね。','場所が分かったら教えてな。',
     ['手がかりを探す','無線を聞き直す','目撃者に聞く','91 k0','「北」って言ってる。北口の踏切だ！','駅員さんが北口の踏切で見たって！','踏切なら場所は分かる。行ってくるわ。','北側やな。近くの車も呼んどくわ。']],
   ['北の踏切','pkj','x0 70 s1','カイト！　こっちのライト見える？','ライトを二回光らせるで。見えるか？','見えた。踏切の先で光ったぞ！',
     ['続き','携帯がつながった！　カイト、合図して！','駅員さんの言う場所だ。カイト、合図を！']],
   ['踏切の先','sap','c1 e1 91','車は見えた。みんな無事？','空車やし、カイトもけがしとらんよ！','よかった。交換はロードサービスに頼んだよ。'],
   ['帰り道','kjd','72 s1 62','タイヤも直った。帰りは俺が先導するで。','無線で「北」って聞き取れてよかった。','ほな、六台そろって帰ろか！']
  ]]
 ];
 const ids='dskajp',storeKey='rotation32.crew57';
 const cards={p:'P5',k:'70',j:'b0',a:'a1',s:'c0',d:'d0'};
 // The answer on the third spin comes back at the end of the case,
 // even if the viewer left the game between the two scenes.
 const alternateEndings=[
   [1,'通気口からの声、届いてたよ！'],
   [1,'電話のとおり、入口で指輪を渡せた！'],
   [0,'大将が丼を回収しに来てくれたで！'],
   [1,'あの駅員さんに、礼を言わんとな。']
 ];
 // A saved chapter can start in the middle of an exchange. Give the
 // viewer a short lead-in once, without revealing its outcome.
 const recall=[
  ['','弟が迷子に。目印は赤い帽子。','赤い帽子の子を捜して店の裏へ。','地下に迷子の弟がいるかもしれない。','閉じた扉の奥から、二度の物音。','扉の中から兄弟の合図が返ってきた。'],
  ['','花嫁が車に指輪を忘れた。式場はどっち？','花嫁の指輪を届けたい。目印は鐘。','式場が判明。指輪はまだ車の中。','指輪を届ける車が渋滞に。','式の直前、指輪を手に橋を走る。'],
  ['','今夜で閉店。六人で最後の一杯を。','閉店までに全員がそろわない。','最後のラーメンを店の外で食べることに。','六人分のラーメンを頼んで車庫に集合。','六人なのに、なぜか丼は七つ。'],
  ['','パンクしたカイトと連絡が取れない。','無線の最後の一言は「踏切」。','カイトは北口の踏切にいるらしい。','踏切の先でカイトのライトが光った。','カイトは無事。タイヤ交換を待つ。']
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
     const total=lead+d+.28+(n===2&&heat?1.55:0);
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
 // The action sheets also contain gags from the individual episodes. In
 // the group story keep their props, but stage the dialogue with the same
 // registered faces and outfits that appear on the opening cut.
 const angles={
   a1:'pair',b0:'pair',b1:'close',c0:'close',c1:'pair',
   d0:'group',e0:'pair',e1:'close',e2:'pair',h1:'door',s1:'pair',s2:'car'
 };
 // Reuse the installed sound mix and its reel clock. These inserts have
 // different cues from the standalone action reels they were cut from.
 const cues={
   h1:[[.18,'knock',.38],[.32,'knock',.43,1.08]],
   s2:[[.14,'wind',.24],[.43,'rev',.32]],
   62:[[.11,'rev',.27],[.48,'swell',.34]],
   91:[[.24,'cloth',.22],[.58,'switch',.33]]
 };
 const ease=x=>{const n=Math.max(0,Math.min(1,x));return n*n*(3-2*n)};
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

 // Keep the axis for both sides of a conversation. Move the camera to a
 // different mark only when a character changes location.
 const rooms=[
   ['osaka','shops','lane','stairs','stairs','osaka'],
   ['bank','bank','bank','bank','bank','bank'],
   ['cafe','osaka','cafe','counter','lane','counter'],
   ['osaka','shops','shops','crossing','crossing','bank']
 ];
 const extraPlates={stairs:'cast39/stairs.webp',lane:'stand34/street.webp',shops:'stand34/queueRoad.webp'};
 const plates=Object.create(null);
 function prepareRoom(root,r){
   if(r==='crossing')r='shops';
   if(!root.Image||!extraPlates[r]||plates[r])return;
   const img=plates[r]=new root.Image();
   img.decoding='async';img.src=extraPlates[r]
 }
 // Scale the background once per angle, keeping the foreground at native
 // resolution. Short focus is optical separation, not a filter on faces.
 let ground,groundKey,portrait;
 function canvas(width,height){
   const elem=document.createElement('canvas');
   elem.width=width;elem.height=height;
   return elem
 }
 function room(c,a,id,h,t,angle,near,quiet){
   const stair=id==='stairs',inside=id==='counter',food=inside||id==='cafe';
   const bank=id==='bank',crossing=id==='crossing';
   const plate=crossing?'shops':inside?'cafe':bank?'river':id;
   const im=plates[plate]||a.plate?.(plate);
   if(!im?.naturalWidth)return a.back(c,food?'cafe':bank?'bank':'osaka',t,h,quiet);
   const key=[id,h,angle,near].join('/');
   if(groundKey!==key){
     const res=near?372:760;
     ground=canvas(res,Math.ceil(res*h/1200));
     const ctx=ground.getContext('2d');
     const sw=im.naturalWidth,sh=bank?im.naturalHeight/2-4:im.naturalHeight;
     const zoom=inside?2.42:near?1.39:1.055;
     const ratio=Math.max(ground.width/sw,ground.height/sh)*zoom;
     const w=ground.width/ratio,v=ground.height/ratio;
     const left=(sw-w)*(.5+angle*(inside?.066:.26));
     const high=(sh-v)*(inside?.38:food?.31:stair?.64:.52);
     ctx.imageSmoothingQuality='high';
     ctx.drawImage(im,left,high+(bank?im.naturalHeight/2+2:0),w,v,0,0,ground.width,ground.height);
     groundKey=key
   }
   c.save();c.imageSmoothingEnabled=true;
   c.drawImage(ground,0,0,1200,h);
   const side=angle<0?1200:0;
   a.rect(c,0,0,1200,h,a.shade(c,side,h*.29,1200-side,h*.67,
     food?'#170c17a0':'#010d1ca8',food?'#38221b0e':'#0a1f322b','#05091e64'));
   if(!inside){
     // Thin rain in the distance. Short bright drops hang in the pool
     // under each lamp, while the rest of the street stays in shadow.
     const span=stair?1000:1280;
     const limit=quiet?21:60;
     c.beginPath();
     for(let i=0;i<limit;i++){
       const y=((t*(.83+.143*(i%6))+i*.81)%1)*h;
       const x=(i*337%span)-.064*y;
       if(food&&x>206&&x<940)continue;
       c.moveTo(x,y);c.lineTo(x-1.5,y+9+(i%4)*5)
     }
     c.lineWidth=1.36;c.strokeStyle=stair?'#bde9ff42':'#e3f6ff57';c.stroke()
   }
   if(crossing){
     // The crossing is an actual light source on the far pavement.
     const lamp=.5+.5*Math.sin(t*6.67);
     a.glow(c,266,h*.66,h*.72,'#e3402932');
     c.globalAlpha=.18+.63*lamp;
     a.glow(c,266,h*.34,h*.6,'#ff622748')
   }
   c.restore()
 }
 // Light just the silhouette in its own transparent buffer. A listener
 // stays farther from the key light, without darkening the lead's eyes.
 function lightActor(c,a,params,roomName,active,dir){
   const [id,x,y,size,t,mood,talk,gold,turn,extra]=params;
   const side=Math.max(128,Math.min(640,Math.ceil(size*2.88*c.canvas.width/1200)));
   if(!portrait)portrait=canvas(640,640);
   const ctx=portrait.getContext('2d'),s=side/2.88;
   ctx.clearRect(0,0,side,side);ctx.save();
   ctx.beginPath();ctx.rect(0,0,side,side);ctx.clip();
   ctx.imageSmoothingQuality='high';
   a.actor(ctx,id,side/2,side/2,s,t,mood,talk,gold,turn,extra);
   const cafe=roomName==='counter'||roomName==='cafe';
   const red=roomName==='crossing'||roomName==='lane';
   const shadow=dir<0?side*.80:side*.20;
   const hue=red?'#bd3429':cafe?'#ffb452':'#88beeb';
   ctx.globalCompositeOperation='source-atop';
   const g=ctx.createLinearGradient(shadow,side*.60,side-shadow,side*.34);
   g.addColorStop(0,cafe?'#2619218a':'#0410269c');
   g.addColorStop(.44,cafe?'#55231918':'#0a1f371c');
   g.addColorStop(.66,hue+'04');
   g.addColorStop(1,hue+(red?'58':'39'));
   ctx.fillStyle=g;ctx.fillRect(0,0,side,side);
   if(!active){ctx.fillStyle=cafe?'#1d0c1631':'#06152b3d';ctx.fillRect(0,0,side,side)}
   ctx.restore();
   c.drawImage(portrait,0,0,side,side,x-1.44*size,y-1.44*size,2.88*size,2.88*size)
 }

 // Give the inserts a continuous foreground plane. The horizon is behind
 // the object, with the contact shadow just under the front edge.
 function foreground(c,a,kind,dir,h,y,scale,t){
   const seat=kind==='ring',wood=kind==='bowl';
   const top=y+(seat?-62:wood?35:6)*scale,base=y+(wood?117:90)*scale;
   c.save();
   if(dir<0){c.translate(1200,0);c.scale(-1,1)}
   const color=(...tones)=>a.shade(c,0,top,0,h,...tones);
   const edge=(x0,y0,x1,y1,color,width=1)=>{
     c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.strokeStyle=color;c.lineWidth=width;c.stroke()
   };
   c.beginPath();c.moveTo(0,top+24);c.lineTo(642,top-18);c.lineTo(874,h);c.lineTo(0,h);c.clip();
   const plane=seat?color('#12131e','#34364b','#0a1121','#060913'):
     wood?color('#482822','#a7582c','#71351b','#130e1a'):
     color('#262137','#383346','#171a29','#050715');
   a.rect(c,0,top-18,900,h,plane);
   edge(0,top+29,647,top-13,seat?'#454766':wood?'#feb865':'#605267',5);
   if(seat){
     for(let i=0;i<6;i++){
       const x=90+i*107;
       const dx=(x-486)*.55;
       edge(x,top,dx+x,h,'#080c188c',8);edge(x+6,top,x+dx+6,h,'#9291ad47',2)
     }
     edge(0,base+62,875,base+5,'#000414',10);
     edge(0,base+65,875,base+8,'#777995',1.8)
   }else{
     for(let i=0;i<100;i++){
       const x=(73*i+22)%695,py=top+(h-top)*(i*29%101)/101;
       const l=9+(i*43)%(wood?118:64);
       edge(x,py,x+l,py-l*.066,i%3?'#100d162e':wood?'#ffc77b46':'#bbc3fe48',1+i%4)
     }
     if(wood){
       edge(0,base+48,865,base-9,'#350f0aab',6);
       edge(0,base+52,865,base-5,'#ffbc6e85',2)
     }else{
       edge(472,top-10,612,h,'#090d1eb3',6);
       for(let i=0;i<4;i++){
         const u=(t*.76+i*.25)%1;
         c.beginPath();c.ellipse(104+i*167,base-24+i%2*42,4+48*u,1+7*u,-.065,0,Math.PI*2);
         c.globalAlpha=.44*(1-u);c.strokeStyle='#deeaff';c.lineWidth=2;c.stroke()
       }
       c.globalAlpha=1
     }
   }
   c.translate(361,base);c.scale(scale,scale);c.rotate(-.067);
   a.dot(c,8,0,218,'#05061854',37);
   a.dot(c,0,2,wood?98:167,'#070515c4',wood?16:23);
   c.restore()
 }

 // Objects in the radio story. The same little piece of business returns
 // at the answer to the call. All dimensions are in the prop's local plane.
 function business(c,a,kind,time,progress,motion){
   const ink='#100e1a',ivory='#ffedc7';
   const paint=(d,color,outline,width=2)=>{
     const p=new Path2D(d);
     if(color){c.fillStyle=color;c.fill(p)}
     if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(p)}
   };
   const dot=(x,y,rx,ry,tone)=>a.dot(c,x,y,rx,tone,ry);
   const grad=(x,y,X,Y,...tones)=>a.shade(c,x,y,X,Y,...tones);
   const horizon=(...tones)=>grad(-160,0,155,0,...tones);
   const shine=(x,y,l)=>{
     if(l<=0)return;
     a.glow(c,x,y,48*l,'#ffdf9c99');c.save();c.translate(x,y);c.rotate(.34);
     c.scale(l,l);paint('M-25 0 L-3 -2 L0 -34 L2 -3 L28 0 L3 2 L0 32 L-2 2 Z','#fff9dc');c.restore()
   };
   c.save();c.lineCap='round';c.lineJoin='round';
   const {sin,cos,PI}=Math;
   const glint=Math.pow(Math.max(0,sin(progress*PI)),6);
   if(kind==='ring'){
     // Burgundy velvet, a cool window reflected in the band, two prongs
     // in front of the stone. The highlight follows the box opening.
     c.rotate(-.067);
     const lid=ease((progress+.065)/.47)*motion;
     const back=-95-34*lid;
     paint('M-142 34 L-162 '+back+' Q-163 '+(back-23)+' -121 '+(back-29)+
       ' Q-17 '+(back-41)+' 123 '+(back-29)+' Q158 '+(back-26)+' 158 '+(back-5)+' L148 43Z',
       grad(0,-163,0,40,'#aa4b50','#511632','#210c1e','#0d0b1c'),ink,6);
     paint('M-125 31 L-139 '+(back+6)+' Q-85 '+(back-19)+' 125 '+(back-6)+' L139 26Z',
       grad(-21,back,31,54,'#dd926e','#623748','#260d24','#160720'),'#efaf7994',2);
     paint('M-171 31 L-146 0 Q-14 -11 148 -1 L179 31 L166 92 Q145 109 -153 94 Z',
       horizon('#271127','#7d2336','#8e3444','#5a1229','#240b1a'),ink,5);
     paint('M-169 39 Q-60 58 175 47 M-158 85 Q-10 103 160 88',null,'#dc9055',2.7);
     paint('M-169 33 L-142 -3 Q-36 16 146 -2 L174 36 Q48 54 -169 33Z',
       grad(0,0,0,48,'#835362','#381521','#260e1d'),'#fec9a0',2);
     dot(0,21,99,12,'#120914bc');
     const silver=grad(-65,-54,63,13,'#82532d','#fff7de','#b27531','#ffcb70','#fffbe4','#663521','#e6a26e');
     c.save();c.translate(2,0);c.rotate(.135);
     const arc=new Path2D();arc.ellipse(0,-22,59,53,0,0,2*PI);
     c.strokeStyle=ink;c.lineWidth=20;c.stroke(arc);
     c.strokeStyle=silver;c.lineWidth=15;c.stroke(arc);
     paint('M-64 -31 Q-60 -78 -8 -80 M31 28 Q53 16 55 -7',null,ivory,2.8);
     paint('M-38 -93 L-21 -109 L20 -109 L38 -92 L0 -59Z',
       grad(0,-109,0,-59,'#fefeff','#8d9cbc','#bad6f6','#f9d598'),ink,3);
     paint('M-37 -93 L-13 -95 L0 -60 L10 -94 L37 -92 L5 -88 L-17 -108 L-20 -95 Z','#fffffa');
     paint('M-31 -83 L-16 -70 L13 -70 L33 -84 L19 -59 L-21 -59 Z',silver,'#7e4128',2);
     shine(16,-107,glint);c.restore()
   }else if(kind==='cap'){
     // A damp knitted cap dropped against the stair rail.
     const red=horizon('#371327','#8e2031','#d54039','#ab1c2c','#460f21');
     c.rotate(-.074);
     paint('M-157 67 Q-127 -30 -136 -52 Q-108 -120 -23 -113 Q78 -121 99 -65 Q122 -18 143 30 L119 70Z',red,ink,5);
     for(let i=-4;i<=4;i++){
       const x=i*27;
       paint('M'+x+' 17 Q'+(x*.98)+' -53 '+(-29+x*.51)+' -102',null,'#510c218c',3.3)
     }
     paint('M-118 -65 Q-55 -115 8 -107 Q-66 -92 -118 -52 M26 -77 Q45 -52 108 -25 Q51 -33 26 -77','#ff9b703d');
     paint('M-158 25 Q-105 -7 -8 -5 Q91 -16 148 8 L159 66 Q131 95 -16 98 Q-114 102 -164 77Z',red,ink,5);
     for(let i=0;i<30;i++){
       const x=-150+i*10,y=18-.086*x+.00077*x*x;
       paint('M'+x+' '+(y-12)+' l-4 57 m5 -53 l-3 51',null,i%2?'#510f2199':'#ffb68144',3);
     }
     paint('M-154 27 Q-77 -7 55 -6 Q128 -5 145 11 M-159 76 Q-71 113 119 84',null,'#ffba935c',3);
     paint('M29 12 L92 9 L94 65 L28 69Z',grad(42,6,97,65,'#c7a78e','#fff3c9','#d1967a'),ink,2);
     paint('M43 50 L53 29 L62 40 L70 26 L83 47 L76 53 L49 54Z','#842b36');
     for(let i=0;i<7;i++)dot(-125+i*40,13+cos(i*2)*9,2,2.4,'#fff8d878');
     const drop=(time*.57)%1;
     dot(-128,89+drop*drop*54,3,4+5*drop,'#c0e6ffab')
   }else if(kind==='bowl'){
     const ceramic=horizon('#663537','#e0ad81','#fff1cb','#e2bb97','#583440');
     paint('M-192 -21 Q-170 67 -78 102 L-73 116 Q-22 136 75 116 L80 102 Q166 75 192 -21Z',ceramic,ink,4);
     paint('M-183 -7 Q-12 83 184 -7 L174 13 Q18 93 -172 15Z','#902a25');
     paint('M-166 23 Q0 98 165 23 M-76 102 Q6 120 80 102',null,'#7f342f',3);
     dot(0,-21,194,63,ink);dot(0,-22,191,61,ceramic);
     dot(0,-19,180,52,'#702e1f');dot(-2,-16,177,47,'#cb6926');
     for(let i=0;i<13;i++){
       const j=i*6-59;
       paint('M-119 '+j+' q20 12 44 0 t45 0 t45 0 t45 0 t46 0',null,i%3?'#f3af49':'#febf66',3.4)
     }
     for(const n of [-1,0,1]){
       c.save();c.translate(90+n*25,-51+n*8);c.rotate(.28+n*.16);
       paint('M-26 16 L-34 -67 L20 -72 L22 22Z',grad(0,-77,0,18,'#10191a','#354a36','#0c171e'),ink,2);
       for(let i=0;i<9;i++)paint('M'+(4*i-24)+' -60 l4 70',null,'#8a975d4a',2);
       c.restore()
     }
     for(let i=0;i<2;i++){
       const x=-105+42*i,y=-32+22*i;
       dot(x,y,54,26,'#773327');dot(x,y-3,51,24,'#edba89');
       dot(x-3,y-4,43,20,'#ac5a40');dot(x-2,y-2,29,13,'#ecab78');dot(x-2,y-3,21,8,'#aa5034');
     }
     dot(90,-13,49,28,'#89351c');dot(90,-17,46,28,'#fff1c5');
     dot(89,-16,24,17,'#eb771c');dot(84,-21,12,8,'#ffb122');dot(82,-23,6,3,ivory);
     for(let i=0;i<32;i++){
       const x=14+sin(i*9)*35+cos(i)*17,y=-29+cos(i*3)*16;
       dot(x,y,8,5,i%2?'#38662e':'#7a9231');dot(x,y-1,4,3,'#c2c85d')
     }
     paint('M-188 -10 Q-17 94 188 -13',null,'#fff9e2c2',3);
     for(let i=0;i<5;i++){
       const x=i*36-84,v=(time*.47+i*.317)%1;
       c.save();c.globalAlpha=.31*sin(v*PI);c.translate(x,-51-v*98);
       paint('M0 0 q-14 -17 0 -30 t7 -30 q38 -6 0 27 t0 33','#ffecd2');c.restore()
     }
   }else{
     // Crossing lamps alternate. The semaphore post and the lamps share
     // a vanishing line; illumination is confined to the active lens.
     const brass=grad(-27,0,24,0,'#32222b','#cc7e30','#e9bc55','#49232a');
     c.rotate(.085);
     paint('M-22 -185 H20 V420 H-22Z',brass,ink,4);
     for(let i=-3;i<8;i++)paint('M-21 '+(i*52)+' l40 19 v27 l-40 -19Z',ink);
     for(const sign of [-1,1]){
       c.save();c.translate(0,-83);c.rotate(sign*.43);
       paint('M-156 -19 H156 V19 H-156Z',brass,ink,4);
       for(let i=-2;i<=2;i++)paint('M'+i*62+' -17 h29 v34 h-29Z','#141523');
       c.restore()
     }
     paint('M-84 11 L92 12 L91 43 H-84Z','#263047',ink,4);
     for(const sign of [-1,1]){
       const x=sign*76,y=34,lit=sign*sin(time*6.67)>0;
       dot(x,y,65,67,'#080c19');dot(x,y-4,60,58,'#333A4B');dot(x,y,56,54,ink);
       dot(x,y,48,47,lit?'#c72723':'#3b141e');dot(x,y,40,40,lit?'#ff5031':'#671d25');
       paint('M'+(x-59)+' 17 q53 -47 118 -8 q-19 -57 -88 -36Z','#141c2b','#596885',2);
       if(lit){
         a.glow(c,x,y,98,'#ff4121c9');dot(x,y+1,28,28,'#ff9155');
         for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<7)dot(x+i*12,y+j*12,4,4,'#ffecad')
       }
     }
   }
   c.restore()
 }

 function warm(root,p){
   if(!p.team57)return;
   for(const who of ids)root.Cast39.warm(who);
   root.Gold37.warm('p');
   prepareRoom(root,rooms[p.team57.index][p.team57.at])
 }
 // Both choices keep their actual city/prop previews. Put the two drivers
 // joining the call on the buttons, above the existing HTML option labels.
 function option(root,c,m,i){
   const {plan:p,t,decision:d}=m,w=c.canvas.width,h=c.canvas.height;
   const id=p.team57.actors[i+1],page=p.team57.versions[i].units[1].seg[0].id;
   const pose=7*ease(d.age/Math.min(3.4,d.limit));
   const a=root.Gold37.art;
   if(page==='a0'){
     c.save();c.translate((w-1200)/2,0);a.back(c,'cafe',t,h,m.low);c.restore()
   }else if(!root.CelBank.portrait(c,page,pose,w,h))a.rect(c,0,0,w,h,'#131729');
   a.rect(c,0,0,w,h,a.shade(c,0,0,0,h,'#130c1b19','#03051f94'));
   a.actor(c,id,w*(i?.62:.38),h*.424,h*.414,t,d.picked===i?'smile':'calm',false,0,i?-.38:.38)
 }
 function play(root,c,m,h){
   const p=m.plan,q=p.team57,t=m.t,a=root.Gold37.art;
   const k=m.decision?0:Math.min(2,m.landed),unit=scene(root,p).units[k];
   const cue=unit.dub[0],who=cue.who;
   const age=m.result?unit.total:m.decision?0:k?m.landAge:m.spinTime;
   const elapsed=age-cue.at;
   const say=elapsed>=0&&elapsed<cue.d+.16&&!m.decision&&!m.result;
   const all=q.intro&&k===0&&elapsed<0&&!m.decision;
   const hot=q.heat&&!m.result&&k===2&&elapsed>=cue.d+.12;
   const current=root.Osaka.shot(m);
   // A short payout is a hold on the last exposure, not a fourth angle
   // flashing a three-person lineup for a fraction of a second.
   const end=m.result&&k===2;
   const page=unit.seg[0].id;
   const shot=end?{...current,key:page,page,id:'held'+page,osaka:true,frame:7,progress:1,
     block:k,part:k,sceneAge:unit.total,duration:unit.total,repeat:0,dialogue:null,thought:null}:current;
   const pic=shot?.page?root.CelBank.picture(m,shot):null;
   const speaking=say&&elapsed<cue.d;
   const ending=q.at===5;
   const motion=!m.low&&!m.calm?1:m.low?0:.65;
   const accent=cue.color||'#ffce82';
   const beat=ease((elapsed+.1)/.48),progress=ease(elapsed/cue.d);
   // Use the registered open and closed mouth cels. Pause at the same
   // punctuation as the caption, even for lines with no recorded take.
   const amplitude=speaking?speech(cue.caption,elapsed/cue.d):0;
   const talk=amplitude>.41;
   c.save();c.scale(c.canvas.width/1200,c.canvas.height/h);
   c.beginPath();c.rect(0,0,1200,h);c.clip();

   function seam(x,lean,tint){
     c.beginPath();c.moveTo(x+lean,0);c.lineTo(x-lean,h);
     c.lineWidth=11;c.strokeStyle='#110d21';c.stroke();
     c.lineWidth=3;c.strokeStyle=tint;c.stroke()
   }
   const setting=rooms[q.index][q.at];
   const side=(q.at+q.index+k)%2?1:-1;
   const staging=(view=side,near=false)=>room(c,a,setting,h,t,view,near,m.low);
   function player(id,x,y,size,active=false,turn=(600-x)*.001){
     // Blink under a pause or when a listener takes in the new information.
     // Keep a reaction within its shot; don't flip from one hairstyle to
     // another for the last syllable of the speaker's line.
     const cut=q.index*18+q.at*3+k;
     const check=ids.indexOf(id);
     const response=(active?.07:.19)+.049*((cut+check)%4);
     const nod=ease((elapsed-response)/.18)-ease((elapsed-response-.18)/.31);
     const resting=!active&&ending&&!all&&!hot&&k!==0;
     const focus=cue.caption.search(/[、…！？。]/);
     const cueTime=active?cue.d*focus/cue.caption.length:response+.112;
     const shut=!all&&!hot&&!resting&&elapsed>=cueTime&&elapsed<cueTime+.116&&
         (active?focus>0&&focus<cue.caption.length-1:(cut+check)%3!==1);
     const bow=(active?.165:.36)*motion*nod;
     const opt={blink:shut,bow,amplitude:active?amplitude:0,look:root.Movie33?.find(id)};
     const smile=resting?'smile':'calm';
     const pose=[id,x,y,size,t,smile,active&&talk,0,turn,opt];
     if(all||hot)a.actor(c,...pose);
     else lightActor(c,a,pose,setting,active,x>600?-1:1)
   }
   function lineup(){
     // One moving background across all six cuts. Keep the title and names
     // below the faces and the left two actors clear of the live number HUD.
     staging(0);
     const lean=19;
     for(let i=0;i<6;i++){
       const id=ids[i],x=100+200*i;
       const u=hot?elapsed-cue.d-.12:age;
       const arrive=ease((u-.066*i)/.54);
       const size=Math.min(162,h*.305)*(1-.12*(1-arrive)*motion);
       c.save();c.beginPath();
       c.moveTo(x-100+lean,0);c.lineTo(x+100+lean,0);
       c.lineTo(x+100-lean,h);c.lineTo(x-100-lean,h);c.closePath();c.clip();
       const tint=root.Osaka.colors[id]||'#ffe3ac';
       a.rect(c,x-122,0,244,h,a.shade(c,0,0,0,h,tint+'49',tint+'09','#080914cf'));
       player(id,x,h*(.411+.063*(1-arrive)*motion+(i<2?.064:0)),size);
       c.restore();
       if(i)seam(200*i,lean,hot?'#ffca68':'#ebd4b0')
     }
     const y=h-Math.min(105,h*.292);
     a.rect(c,0,y-55,1200,h-y+55,a.shade(c,0,y-55,0,h,'#04071300','#040712ef','#060610'));
     a.label(c,h,hot?(elapsed<cue.d+1.02?'リーチ':'最後の一つ！'):q.intro,
       hot||!q.at?'全員出動':'前回まで',hot?'#ffda7a':'#fffaf0');
     for(let i=0;i<6;i++){
       a.txt(c,root.Osaka.cast[ids[i]],100+200*i,y,Math.min(42,h*.105),'#fff5e0',178,6,a.sans)
     }
   }
   function location(right){
     const span=Math.max(194,q.place.length*39+43);
     a.rect(c,right-span,12,span,57,'#080a18df');
     a.rect(c,right-span,12,6,57,accent);
     a.txt(c,q.place,right-span/2,40,37,'#fff2da',span-19,2,a.sans)
   }
   function reply(){
     // At a handoff the caller and the next driver share one axis.
     // A third, already present driver stays on the shadow side.
     staging(0);
     const shift=(q.at%2?1:-1)*53;
     const center=600+shift;
     for(const [i,sign] of [[(k+2)%3,-1],[(k+1)%3,1]]){
       player(q.actors[i],600+sign*382+shift*.4,h*.492,Math.min(211,h*.348),false,-sign*.5)
     }
     player(who,center,h*.43,Math.min(290,h*.46),true,side*.35)
   }
   function exchange(single){
     const other=q.actors[k?k-1:1],pause=cue.caption.indexOf('…')>=0;
     const follow=cue.caption.includes('！')&&!pause;
     const focus=600+side*(single?118:189);
     // Hold the lens for quiet lines. Push once on a discovery. A reverse
     // shot takes its screen direction from the last speaker, not a timer.
     const pull=follow?.048*motion*ease((progress-.18)/.62):0;
     c.save();
     c.translate(focus,h*.45);c.scale(1+pull,1+pull);c.translate(-focus,-h*.45);
     staging(side,single);
     if(!single){
       player(other,600-side*244,h*.484,Math.min(224,h*.348),false,side*.54)
     }
     player(who,focus,h*.426,Math.min(single?302:278,h*(single?.451:.434)),true,-side*.46);
     c.restore()
   }
   function detail(kind){
     // Each insert has its own camera so the tiny 424 x 184 exposures
     // never need to fill the LCD. Crop on cel borders in the full sheet;
     // no low-resolution poster or face from a different drawing leaks in.
     if(!pic?.image||pic.rows!==2||pic.cols!==4)return exchange(true);
     const door=kind==='door',car=kind==='car';
     const frame=door?Math.min(2,shot.frame):
       car?5+Math.round(2*progress):4+Math.round(2*progress);
     const im=pic.image,w=im.width/4,v=im.height/2;
     const [x,y,width,height]=door?[.675,.02,.32,.97]:
       [.005,.01,.99,.98];
     const half=Math.min(305,h*(door?.30:.60));
     const center=600-(door?76:0),lean=Math.min(37,half*.16);
     const from=center-half,to=center+half;
     const factor=Math.max((half+lean)*2/(w*width),h/(v*height))*(1+.082*motion*progress);
     const sw=w*width*factor,sh=v*height*factor;
     staging(0);
     c.save();c.beginPath();c.moveTo(from+lean,0);c.lineTo(to+lean,0);
     c.lineTo(to-lean,h);c.lineTo(from-lean,h);c.closePath();c.clip();
     c.drawImage(im,w*(frame%4+x),v*(Math.floor(frame/4)+y),w*width,v*height,
       center-sw/2,(h-sh)*.48,sw,sh);
     if(door){
       const beat=shot.progress;
       for(const hit of [.18,.32]){
         const dt=beat-hit;
         if(dt>=0&&dt<.13){
           c.globalAlpha=1-dt/.13;a.glow(c,center,h*.64,h*(.16+dt*1.3),'#b3d7ff60')
         }
       }
     }
     c.restore();
     const other=q.actors[k?k-1:1];
     // The counter and the red reach strip occupy the upper left of the
     // screen. Give the caller the opposite edge, clear of both.
     player(other,from/2,h*.539,Math.min(183,h*.285),false,.46);
     seam(from,lean,accent);seam(to,lean,accent);
     player(who,to+(1200-to)*.49-motion*(progress-.5)*30,h*.443,
       Math.min(252,(1200-to)*.565,h*(.407+.032*motion*progress)),true,-.44)
   }
   const action=shot?.page===page&&!m.decision&&!all&&!hot&&!shot.repeat;
   if(all||hot){
     lineup()
   }else if(m.decision){
     staging(0)
   }else{
     const cabin=page==='70'||page==='71'||page==='72';
     const prop=q.index===0&&q.at===2&&k===1&&p.branch!==1?'cap':
       q.index===1&&((q.at===0&&k===0)||(ending&&k===1))?'ring':
       q.index===2&&page==='a0'?'bowl':
       q.index===3&&((q.at===2&&k===2)||(q.at===3&&k===2))?'crossing':'';
     const angle=page==='s1'&&ending?'shift':angles[page];
     const native=action&&pic?.image;
     const insert=native&&!angle&&!cabin&&!prop;
     if(prop){
       const food=prop==='bowl',rail=prop==='crossing';
       const dir=ending?-1:1;
       const x=600-dir*239,y=h*(food?.485:.476);
       staging(-dir,true);
       const scale=Math.min(1.22,h/(rail?533:food?485:445));
       if(!rail)foreground(c,a,prop,dir,h,y,scale,t*motion);
       c.save();c.translate(x,y);
       c.scale(scale,scale);
       business(c,a,prop,t,progress,motion);c.restore();
       player(who,600+dir*245,h*.428,Math.min(291,h*.446),true,-dir*.46)
     }else if(insert){
       // The moving hand, lock, brothers or street remain on the left.
       // Start on the driver, never slide them in after the line has begun.
       const brothers=page==='92',edge=(brothers?785:673)-motion*43*progress;
       c.save();c.translate(brothers?-242:-204,0);
       root.Photography.render(c,m,shot,pic,h);c.restore();
       c.save();c.beginPath();c.moveTo(edge+39,0);c.lineTo(1200,0);
       c.lineTo(1200,h);c.lineTo(edge-39,h);c.closePath();c.clip();
       staging(0);
       player(who,(edge+1200)/2+motion*22*(1-beat),h*.427,
         Math.min(281,h*(.399+.042*motion*progress)),true);
       c.restore();seam(edge,39,accent)
     }else if(native&&cabin&&who==='k'&&shot.frame<=7){
       // Reserve the caption strip *inside* the LCD. Keep the wheel and
       // the hand at full turn above it, even in the shortest cabinet.
       const gate=h-Math.min(83,h*.19);
       a.rect(c,0,0,1200,h,'#04040a');
       // The stranded car is stationary. Preserve the live driver's
       // face and hold the steering wheel until the call is answered.
       const parked=q.index===3&&!ending;
       const drive=parked?{...shot,frame:0,progress:0}:shot;
       const sheet=parked?{...pic,frame:0,pose:0}:pic;
       root.Photography.render(c,m,{...drive,dialogue:talk?cue:null,thought:null},sheet,gate);
       if(parked&&q.at===3){
         const twice=Math.max(0,1-Math.abs(progress-.37)*14,1-Math.abs(progress-.68)*14);
         if(twice>0){
           c.save();c.globalAlpha=twice*(m.low?.36:.7);
           for(const x of [164,1036])a.glow(c,x,gate*.92,gate*.74,'#ffefc38e');
           c.restore()
         }
       }
       a.rect(c,0,gate-22,1200,23,a.shade(c,0,gate-22,0,gate,'#04040a00','#04040a'))
     }else if(action&&angle&&angle!=='group'){
       if(angle==='pair'||angle==='close')exchange(angle==='close');
       else detail(angle)
     }else reply();
     if(k<2||!root.Night23.reach(m)){
       const center=!prop&&action&&pic?.cols===4&&pic.rows===2&&['car','door','shift'].includes(angle);
       location(insert?633:center?768:1184)
     }
     if((!m.result||!m.amount)&&elapsed>=-.045)a.label(c,h,cue.caption,cue.speaker)
   }
   c.restore();
   return {score23:hot?'tension':'drive',key:hot?'teamReach':action?page:'teamRadio',id:'team'+q.index+'-'+q.at+'-'+k,
     duration:shot?.duration,progress:shot?.progress,fx34:action?cues[page]:undefined,
     osaka:true,dialogue:say?{...cue,elapsed}:null}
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
 record('rotation32.crew57','');shuffle32()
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
