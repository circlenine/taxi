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
 const stage=['osaka','river','cafe','bank'];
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
   a0:'noodles',a1:'pair',b0:'pair',b1:'close',c0:'close',c1:'pair',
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
 function warm(root,p){
   if(!p.team57)return;
   for(const who of ids)root.Cast39.warm(who);
   root.Gold37.warm('p')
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
   const cue=unit.dub[0],who=cue.who,place=stage[q.index];
   const age=m.result?unit.total:m.decision?0:k?m.landAge:m.spinTime;
   const elapsed=age-cue.at;
   const say=elapsed>=0&&elapsed<cue.d+.16&&!m.decision&&!m.result;
   const all=q.intro&&k===0&&elapsed<0&&!m.decision;
   const hot=q.heat&&!m.result&&k===2&&elapsed>=cue.d+.12;
   const shot=root.Osaka.shot(m);
   const pic=shot?.page?root.CelBank.picture(m,shot):null;
   const speaking=say&&elapsed<cue.d;
   const ending=q.at===5;
   const motion=!m.low&&!m.calm?1:m.low?0:.65;
   const accent=cue.color||'#ffce82';
   const beat=ease((elapsed+.1)/.48),progress=ease(elapsed/cue.d);
   // Use the registered open and closed mouth cels. Pause at the same
   // punctuation as the caption, even for lines with no recorded take.
   const word=cue.caption[Math.floor(elapsed/cue.d*cue.caption.length)];
   const talk=speaking&&word&&!/[！？…。、　]/.test(word);
   const amplitude=talk?.54+.4*Math.sin(elapsed*26)+.16*Math.sin(elapsed*39):0;
   c.save();c.scale(c.canvas.width/1200,c.canvas.height/h);
   c.beginPath();c.rect(0,0,1200,h);c.clip();

   function seam(x,lean,tint){
     c.beginPath();c.moveTo(x+lean,0);c.lineTo(x-lean,h);
     c.lineWidth=11;c.strokeStyle='#110d21';c.stroke();
     c.lineWidth=3;c.strokeStyle=tint;c.stroke()
   }
   function player(id,x,y,size,active=false,turn=(600-x)*.001){
     const bow=active?.28*Math.sin(Math.PI*beat)*motion:0;
     const smile=ending&&(!active||progress>.85);
     a.actor(c,id,x,y,size,t,smile?'smile':'calm',active&&talk,0,turn,
       {amplitude:active?amplitude:0,bow,look:root.Movie33?.find(id)})
   }
   function lineup(){
     // One moving background across all six cuts. Keep the title and names
     // below the faces and the left two actors clear of the live number HUD.
     a.back(c,place,t,h,m.low);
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
     // The actual handoff order determines who looks across the cut. In a
     // slow decode this is also a complete shot while the film loads.
     a.back(c,place,t,h,m.low);
     const center=600+motion*24*(1-progress);
     const s=Math.min(285,h*(.397+.041*progress*motion));
     for(const [i,side] of [[(k+2)%3,-1],[(k+1)%3,1]]){
       const x=600+side*(429+motion*(1-beat)*28);
       player(q.actors[i],x,h*.495,Math.min(206,h*.325));
     }
     a.rect(c,0,0,1200,h,a.shade(c,0,0,1200,0,'#10133278','#10133228','#10133278'));
     for(const side of [-1,1])seam(600+side*260,34,accent);
     player(who,center,h*.425,s,true,k%2?-.33:.33)
   }
   function exchange(single){
     // Reverse the angle on the answer. The listener is the previous
     // speaker, or the driver about to respond at the start of a turn.
     const side=(q.index+q.at+k)%2?1:-1;
     const other=q.actors[k?k-1:1];
     const move=motion*(1-progress);
     const focus=600+side*(single?26:159);
     c.save();
     const zoom=1+.062*motion*progress;
     c.translate(focus,h*.48);c.scale(zoom,zoom);c.translate(-focus,-h*.48);
     a.back(c,place,t,h,m.low);c.restore();
     if(!single){
       const x=600-side*(274+move*26);
       player(other,x,h*.492,Math.min(220,h*(.338+.022*move)),false,side*.54);
       a.rect(c,0,0,1200,h,a.shade(c,x,0,focus,0,'#08072168','#0b092647','#12091c00'))
     }
     player(who,focus+side*move*33,h*.423,Math.min(single?302:278,
       h*((single?.478:.447)-move*.047)),true,-side*.46)
   }
   function detail(kind){
     // Each insert has its own camera so the tiny 424 x 184 exposures
     // never need to fill the LCD. Crop on cel borders in the full sheet;
     // no low-resolution poster or face from a different drawing leaks in.
     if(!pic?.image||pic.rows!==2||pic.cols!==4)return exchange(true);
     const door=kind==='door',food=kind==='noodles',car=kind==='car';
     const frame=door?Math.min(2,shot.frame):food?Math.round(4*progress):
       car?5+Math.round(2*progress):4+Math.round(2*progress);
     const im=pic.image,w=im.width/4,v=im.height/2;
     const [x,y,width,height]=door?[.675,.02,.32,.97]:food?[.292,.559,.32,.435]:
       [.005,.01,.99,.98];
     const half=Math.min(305,h*(door?.30:food?.455:.60));
     const center=600-(door?76:0),lean=Math.min(37,half*.16);
     const from=center-half,to=center+half;
     const factor=Math.max((half+lean)*2/(w*width),h/(v*height))*(1+.082*motion*progress);
     const sw=w*width*factor,sh=v*height*factor;
     a.back(c,place,t,h,m.low);
     c.save();c.beginPath();c.moveTo(from+lean,0);c.lineTo(to+lean,0);
     c.lineTo(to-lean,h);c.lineTo(from-lean,h);c.closePath();c.clip();
     c.drawImage(im,w*(frame%4+x),v*(Math.floor(frame/4)+y),w*width,v*height,
       center-sw/2,(h-sh)*(food?.64:.48),sw,sh);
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
   const page=unit.seg[0].id;
   const action=shot?.page===page&&!m.result&&!m.decision&&!all&&!hot&&!shot.repeat;
   if(all||hot){
     lineup()
   }else if(m.decision){
     a.back(c,place,t,h,m.low)
   }else{
     const cabin=page==='70'||page==='71'||page==='72';
     const angle=page==='s1'&&ending?'shift':angles[page];
     const native=action&&pic?.image;
     const insert=native&&!angle&&!cabin;
     if(insert){
       // The moving hand, lock, brothers or street remain on the left.
       // Start on the driver, never slide them in after the line has begun.
       const brothers=page==='92',edge=(brothers?785:673)-motion*43*progress;
       c.save();c.translate(brothers?-242:-204,0);
       root.Photography.render(c,m,shot,pic,h);c.restore();
       c.save();c.beginPath();c.moveTo(edge+39,0);c.lineTo(1200,0);
       c.lineTo(1200,h);c.lineTo(edge-39,h);c.closePath();c.clip();
       a.back(c,place,t,h,m.low);
       player(who,(edge+1200)/2+motion*22*(1-beat),h*.427,
         Math.min(281,h*(.399+.042*motion*progress)),true);
       c.restore();seam(edge,39,accent)
     }else if(native&&cabin&&who==='k'&&shot.frame<=7){
       // Reserve the caption strip *inside* the LCD. Keep the wheel and
       // the hand at full turn above it, even in the shortest cabinet.
       const gate=h-Math.min(83,h*.19);
       a.rect(c,0,0,1200,h,'#04040a');
       root.Photography.render(c,m,shot,pic,gate);
       a.rect(c,0,gate-22,1200,23,a.shade(c,0,gate-22,0,gate,'#04040a00','#04040a'))
     }else if(action&&angle&&angle!=='group'){
       if(angle==='pair'||angle==='close')exchange(angle==='close');
       else detail(angle)
     }else reply();
     if(k<2||!root.Night23.reach(m)){
       const center=action&&pic?.cols===4&&pic.rows===2&&['noodles','car','door','shift'].includes(angle);
       location(insert?633:center?768:1184)
     }
     if(!m.result&&elapsed>=-.045)a.label(c,h,cue.caption,cue.speaker)
   }
   c.restore();
   return {score23:hot?'tension':'drive',key:hot?'teamReach':action?page:'teamRadio',id:'team'+q.index+'-'+q.at+'-'+k,
     duration:shot?.duration,progress:shot?.progress,fx34:action?cues[page]:undefined,
     osaka:true,dialogue:say?{...cue,elapsed}:null}
 }
 function prepare(source,name){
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
 return {cases,create,scene,warm,play,option,prepare};
};
