// Runs inside the isolated, verified 040 player. The private edition stays on
// the device. The six leads share a billing order, never a payout table.
window.TNRegulars=function regulars(){
 'use strict';
 const ids='dskajp';
 const rides={p:0,j:1,d:2,s:3,a:4,k:5};
 const extras={d:['d','y'],s:['m'],k:['k','mirror'],a:['a'],j:['j','x','c'],p:['p','n']};
 const key='rotation32.six56';
 const validOrder=s=>typeof s==='string'&&s.length===6&&[...ids].every(id=>s.includes(id));
 const number=x=>Number.isSafeInteger(x)&&x>=0&&x<1e12?x:0;
 function create(root,record,rand=Math.random){
   let raw;
   try{raw=JSON.parse(record(key))}catch{}
   const state={order:validOrder(raw?.order)?raw.order:'',turn:number(raw?.turn),routes:{}};
   for(const id of ids){
     const r=raw?.routes?.[id];
     state.routes[id]={step:number(r?.step),acts:number(r?.acts),
       choices:Array.from({length:5},(_,i)=>+(r?.choices?.[i]===1))};
   }
   const save=()=>record(key,JSON.stringify(state));
   let active;
   function deal(){
     const last=state.order.at(-1),bag=[...ids];
     for(let i=5;i>0;i--){
       const k=Math.min(i,Math.floor(rand()*(i+1)));
       [bag[k],bag[i]]=[bag[i],bag[k]];
     }
     if(bag[0]===last)[bag[0],bag[1]]=[bag[1],bag[0]];
     state.order=bag.join('');
   }
   // Stagger dispatches and guest shots at pair boundaries. Every driver has
   // ten story turns, one dispatch and two specials per complete tour.
   function next(draw,guest){
     if(!state.order||state.turn%6===0)deal();
     const owner=state.order[state.turn%6],r=state.routes[owner],n=ids.indexOf(owner);
     const cursor=r.step%13,breaks=[2,5,8,11].filter((_,i)=>i!==n%4);
     const pause=breaks.indexOf(cursor);
     const part=cursor-breaks.filter(v=>v<cursor).length;
     const kind=pause<0?'driver':pause===n%3?'taxi':'guest';
     const hero=root.Leads.byId(owner);
     let plan;
     if(kind==='driver'){
       plan=root.Leads.plan(owner,part,r.choices,draw);
       if(plan.choice)plan.autoPick=r.step>=13?1-r.choices[part/2]:+(rand()>=.5);
     }else if(kind==='taxi'){
       plan=root.Dispatch32.plan(rides[owner],draw,+(rand()>=.5));
     }else{
       const options=extras[owner];
       plan=guest(owner,options[r.acts%options.length],draw);
     }
     // Save the billed appearance when the turn opens. Reloading immediately
     // moves to the next regular, but does not skip unfinished story content.
     const stamp={owner,kind,turn:++state.turn,part};
     active=stamp;
     plan.cast56=stamp;
     if(kind!=='guest'){
       const shot=root.Osaka.story[plan.ep];
       plan.program32={id:owner+cursor,owner,kind,at:pause<0?part:0,count:pause<0?10:1,
         title:shot.name,label:hero.name+(pause<0?'編':'の配車'),hint:shot.location};
       if(kind==='driver'&&part%2){
         const prev=root.Osaka.story[hero.start+part-1];
         plan.program32.last=prev.choice.options[r.choices[(part-1)/2]];
       }
     }
     save();
     return plan;
   }
   function owns(p){
     return !!active&&p?.cast56===active&&state.turn===active.turn;
   }
   function choose(p,value){
     if(!owns(p)||!p.choice||active.kind!=='driver'||![0,1].includes(value))return;
     state.routes[active.owner].choices[active.part/2]=value;
     if(p.memory)p.memory[active.part/2]=value;
     save();
   }
   function finish(p){
     if(!owns(p))return;
     if(p.choice)choose(p,p.branch);
     const r=state.routes[active.owner];
     r.step++;
     if(active.kind==='guest')r.acts++;
     active=null;save();
   }
   return {next,choose,finish};
 }
 function program(root){
   return {count:78,create:(record,rand)=>create(root,record,rand),radio(p){
     const q=p.program32;
     if(!q)return null;
     const selected=p.choice?.options[p.branch];
     return [q.label+'　'+(q.at+1)+' / '+q.count,
       selected?'選択　'+selected:q.last?'「'+q.last+'」の続き':q.hint];
   }};
 }
 // Route 855. All performances use the existing local actor, voice cues and
 // camera cuts. Unrecorded lines use timed captions, never another voice.
 function addRoute(root){
   const O=root.Osaka,L=root.Leads;
   if(L.byId('p'))return;
   const hero={id:'p',slug:'ponkotsu',name:'ポンコツ',no:'855',pic:'P5',color:'#ffd16c',
     title:'五分遅れの迎車',bio:'鍵に残された伝言を頼りに、迎えを待つ兄弟を探す。',start:O.story.length};
   L.cast.push(hero);L.art.p=hero.pic;O.cast.p=hero.name;O.colors.p=hero.color;
   O.profiles.push(['p',hero.pic,hero.start,hero.title,hero.bio]);
   const clues=root.Motive22.p=[['お椀の音','二人の声'],['真ちゅうの鍵','鍵札の番号'],['弟の口笛','二度の光']];
   const ends=L.endings.p=[
     ['60','三人そろって','三人そろったね。気をつけて帰ろう。'],
     ['P5','迎車の約束','今度は五分前に来るからね。'],
     ['D0','鍵の持ち主','鍵、今度は落とすなよ。俺もだけど。'],
     ['P5','次も八五五号車','次も俺を呼んでくれるの？　任せときやで！'],
     ['61','消えない灯り','あの光、ちゃんと届いてたよ。'],
     ['P5','朝の予約','次の予約は、三人で朝ごはんだね。'],
     ['91','六人の無線','みんな、聞こえる？　三人とも乗ったよ。'],
     ['P5','長野から来た運転手','ただいまやで。俺、長野の人だぞ。']
   ];
   // A choice and its consequence remain paired even when other drivers
   // take turns between them.
   const pairs=[
    ['拾った鍵','閉店後の喫茶店','鍵なら、俺が拾ったじゃんやで！','何を確かめる？',
      ['配車履歴','鍵の札'],['五分前に迎車だ。二人、まだ待ってる？','札の裏に「兄弟二人を裏口へ」って。'],
      ['91','D0'],'二人の待ち場所',['迎車先は新世界の喫茶店。ここだ！','この札、店の裏口の鍵だ！'],
      ['兄弟の姿がない。店の中かな？','奥から何か聞こえる。']],
    ['壁の向こう','喫茶店の裏口','誰かいる？　迎えに来たよ。','音の正体は？',
      ['耳を澄ます','呼びかける'],['お椀をたたく音だ。二回ずつ。','「ここだよ」って、二人分の声だ。'],
      ['S0','91'],'地下への階段',['お椀の音が下から聞こえる。','二人とも、階段の下だね？'],
      ['地下に続く階段があるぞ。','でも、下の扉に鍵がかかってる。']],
    ['閉ざされた扉','地下通路','この鍵、ここにも合うかな？','どうやって開ける？',
      ['鍵を回す','鍵札を調べる'],['回った！　もう少しで開くよ。','札の番号は八五五。暗証番号かな？'],
      ['D0','91'],'扉の先',['鍵が外れた。中からも押して！','八、五、五。開いたぞ！'],
      ['二人とも無事だね。よかった。','お母さん？　橋のたもとで待ってるよ。']],
    ['停電','地下通路の出口','あれ、明かりが消えた！','出口をどう知らせる？',
      ['口笛を頼む','ライトを頼む'],['その口笛、頼りにするよ。','仲間の車だ！　二回ずつ光ってる。'],
      ['91','60'],'地上の灯り',['口笛の方へ。みんな、手をつないで。','光った方へ。段差に気をつけて。'],
      ['外に出た！　後ろの席に乗ってね。','シートベルト、二人とも大丈夫？']],
    ['橋のたもと','夜明けの川沿い','お母さん、どこにいるかな？','向こう岸に合図を送ろう',
      ['無線で頼む','ライトで知らせる'],['仲間が橋の向こうを探してくれるよ。','ここだよ。二回、光らせるよ。'],
      ['91','61'],'おかえり',['無線が入った。橋の向こうで見つけたって！','向こうからも二回。お母さんだ！'],
      ['手を振ってる。あの人だね？','お母さんもどうぞ。三人で帰ろう。']]
   ];
   function unit(id,caption){
     const clip=caption===pairs[0][2]?['bg37keyp',2.691]:
       caption===ends[7][2]?['bg37backp',3.057]:null;
     const d=clip?.[1]||Math.max(1.68,.5+caption.length*.103),total=d+.48;
     const dub=[{who:'p',key:clip?.[0]||null,silent:!clip,d,at:.13,
       caption,speaker:hero.name,color:hero.color}];
     return {total,dub,seg:[{id,secs:total,start:0}]};
   }
   pairs.forEach(([title,location,opening,prompt,options,answers,cuts,then,replies,close],i)=>{
     for(const follow of [false,true]){
       const part=2*i+Number(follow),ep=O.story.length,final=part===9;
       const base={ep,part,hero:'p',name:follow?then:title,num:(part+1)+'/10',thumb:'P5',location,race:true,final,
         defaultRole:'bell',choice:follow?null:{at:part===8?2:1,title:prompt,options}};
       const memo=new Map();
       function make(mem,role){
         const pick=mem[i],end=final?L.endIndex(mem):0,cache=pick+':'+end+':'+role+':'+(final?mem[3]:0);
         if(memo.has(cache))return memo.get(cache);
         const [exit,ending,reply]=ends[end];
         const action=unit(cuts[pick],answers[pick]);
         const intro=unit('P5',opening);
         const hint=part===8?unit('91','橋の向こうまで届くかな？'):null;
         const units=follow?[unit('P5',replies[pick]),unit(cuts[pick],close[0]),unit('P5',close[1])]:
           part===8?[intro,hint,action]:[intro,action,unit('P5',['裏口に回ってみよう。','音のした方を探そう。','中からも二回たたいて！','行こう。出口はもうすぐだ。'][i])];
         const item=follow&&i>0&&i<4?clues[i-1][pick]:null;
         const id=follow?cuts[pick]:'91';
         const outro=final?unit(exit,reply):{total:1.55,dub:[],seg:[{id,start:0,secs:1.55}]};
         units.push(outro);
         if(final){
           const lead=2.65;
           outro.seg[0].start=lead;outro.dub[0].at+=lead;outro.total+=lead;
           outro.seg.unshift({id:'91',start:0,secs:1.08},{id:mem[3]?'60':'D0',start:1.08,secs:1.57});
         }
         const tag=final?ending:item?'手がかり　'+item:({miss:'すれ違い',replay:'もう一度',bell:'好機',eye:'紅眼覚醒',seven:'赤７突破'})[role];
         const scene={...base,units,item,tag,lines:base.lines};
         memo.set(cache,scene);return scene;
       }
       base.lines=part===0?['bg37keyp']:final?['bg37backp']:[];
       O.story.push({...make([0,0,0,0,0],'bell'),make});
     }
   });
 }
 // Choice cards and the solo player can bypass the main film renderer.
 // Resolve the current cast at draw time, including after a local retry.
 const faces={P5:'p',70:'k',71:'k',72:'k',d0:'d',f0:'d',c0:'s',c1:'s',h0:'s',
   a0:'a',a1:'a',e0:'a',e1:'a',b0:'j',b1:'j',g1:'j'};
 function project(root,c,id,w,h,t){
   const film=root.TNCut66;
   if(!film||typeof id!=='string'||id.length!==1||!ids.includes(id))return false;
   // The projector paints the night street while the cast is decoding.
   if(film.portrait?.(c,id,w,h,t))return true;
   if(!film.pendingMotion&&!film.motionFailed&&film.faceKey!=='waiting'&&!film.registeredCast&&!film.fullMotion?.())return false;
   // A missed frame must not expose an old drawing beneath this take.
   c.save();c.fillStyle='#080912';c.fillRect(0,0,w,h);c.restore();
   return true
 }
 function previewFace(root,c,key,w,h,t){
   if(key==='P5')return portrait(root,c,w,h,t);
   return project(root,c,faces[key],w,h,t)
 }
 function portrait(root,c,w,h,t,part=0,talking=false,mood='calm'){
   if(project(root,c,'p',w,h,t))return true;
   const a=root.Gold37.art,place=part<2?'cafe':part<8?'osaka':part===8?'river':'bank';
   c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
   const z=Math.max(w/1200,h/530);
   c.save();c.translate((w-1200*z)/2,(h-530*z)/2);c.scale(z,z);
   a.back(c,place,t,530);c.restore();
   const near=w<1.4*h,side=part%2?1:-1;
   const size=Math.min(w*.52,h*(near?.465:.399));
   a.actor(c,'p',w*(near?.5:.50+.105*side),h*.466,size,t,mood,talking,0,-side*.31);
   c.restore();return true;
 }
 function prepare(s,name){
   switch(name){
   case 'leads.js':
     return s+'\nwindow.TNSix.addRoute(window);';
   case 'program32.js':
     return 'window.Program32=window.TNSix.program(window);';
   case 'game.js':
     return s
       .replace(/if\(first32&&mix32&&[^\n]+\{[\s\S]*?\}else nextAuto\(\)/,'nextAuto()')
       .replace('playHero(Leads.byId(key))',"if(key==='all')return shuffle32();playHero(Leads.byId(key))")
       // Old saves could pin a character just by saving a coat. Only an
       // explicit selection in this player may opt out of the six-way order.
       .replace("const saved=record('lead');", "const saved=record('lead56');")
       .replace("if(saved&&C33.active(wallet.get())&&Leads.byId(saved))", "if(saved&&Leads.byId(saved))")
       .replace("record('lead',h?.id||'');", "record('lead56',h?.id||'');")
       .replace("worn(id,play){","worn(id,play){if(!play)return;")
       .replace("if(Gold37.schedule(p,page37))","if(!p.cast56&&Gold37.schedule(p,page37))")
       .replace("else if(!p.gold37)Mirror36.coda(p);","else if(!p.cast56&&!p.gold37)Mirror36.coda(p);")
       .replace("record('lead',id);","record('lead56',id);")
       .replace('if(C33.active(wallet.get()))record(\'next33.', 'record(\'next33.')
       .replace('全員の物語','全員モード').replace('5人の物語','6人の物語').replace('乗務員の五人','乗務員の六人')
       .replace("id==='k'?'カイトモードで遊ぶ'", "id==='p'?'ポンコツモードで遊ぶ':id==='k'?'カイトモードで遊ぶ'")
       .replace('おまかせでは、主役別の物語、本編の名場面、大阪の配車を組み合わせます。','全員モードでは、6人が一巡するまで主役は重なりません。物語の合間には配車や特別編が入ります。')
       .replace('if(h)chip.style.setProperty', "chip.classList.toggle('pon56',h?.id==='p');if(h)chip.style.setProperty")
       .replace("h?h.name+'モード':'主役切替'", "h?h.name+'モード':mix32?'全員モード':'主役切替'")
       .replace('if(p.program32)mix32?.finish(p);','if(p.cast56)mix32?.finish(p);')
       .replace('if(variety){\n', "if(variety){\n   $('epNum').textContent=Leads.byId(variety.owner).name;\n")
       .replace(/function serial\(draw\)\{[\s\S]*?(?= if\(!seq\)memories=)/,
         `function serial(draw){
 if(mix32){
   const plan=mix32.next(draw,(id,take,roll)=>{
     const look=C33.look(wallet.get(),id);
     if(id!=='p'&&!rescue().left&&Shinchi34.offer(roll)){
       const ride=Shinchi34.plan(roll,id,look,'',Math.random,record('last34')||'');
       record('last34',ride.stand34.passenger+ride.stand34.other);
       return Gold37.tears(ride)
     }
     return take==='mirror'?Mirror36.plan(roll,look,{quote:nextVerse36()}):Gold37.plan(roll,take,look)
   });
   if(plan.hero)record('visit.'+plan.hero+'.'+plan.part,JSON.stringify(plan.memory));
   return plan
 }
 const special=insert34(draw);if(special)return special;
`)
       .replace("if(p.stand34)Curb34.warm(p);",`if(p.stand34)Curb34.warm(p);
 body.dataset.cast56=p.cast56?p.cast56.owner+((p.cast56.turn-1)%6+1):'';
 if(p.hero==='p'||p.cast56?.owner==='p')Gold37.warm('p');
 if(p.cast56){
   $('heroName').textContent='全員モード';
   $('castOpen').setAttribute('aria-label','主役切替　現在は全員モード');
 }`)
       .replace('if(Shinchi34.offer(draw))', "if(mainHero?.id==='p'){if(Math.random()>.25)return null;cooldown34=3;return Gold37.plan(draw,Math.random()<.5?'p':'n',C33.look(wallet.get(),'p'))}\n if(Shinchi34.offer(draw))");
   case 'dispatch32.js':
     // The old six dispatches opened with K twice. Give one radio handoff
     // to 855, preserving both destination choices, actors and outcomes.
     return s.replace('const lines=[open.dub[0].key]',`if(id===0){
   open.seg=[{id:'P5',start:0,secs:open.total}];
   open.dub=[{who:'p',key:null,silent:true,at:.13,d:open.total-.42,
     caption:'二件同時だ。どっちへ行く？',speaker:O.cast.p,color:O.colors.p}]
 }
 const lines=id===0?[]:[open.dub[0].key]`);
   case 'sheets.js':
     return s.replace("if(s.page==='K0'){request", "if(s.page==='P5'){root.Cast39.warm('p');return}\n   if(s.page==='K0'){request")
       .replace("if(s.page==='K0')return", "if(s.page==='K0'||s.page==='P5')return")
       .replace('const row=castRows[actor];', "if(actor==='p')return root.TNSix.portrait(root,c,w,h,t);if(root.TNSix.project(root,c,actor,w,h,t))return true;$&")
       .replace('const img=request(preview(id));', "if(root.TNSix.previewFace(root,c,id,w,h,pose*.4))return true;$&");
   case 'photography.js':
     return s.replace("if(k==='K0'){",`if(k==='P5'){
   const part=m.plan.part||0;
   root.TNSix.portrait(root,c,1200,h,t,part,!!s.dialogue,part>6?'smile':part===2?'sad':'calm');
   return
 }
 if(k==='K0'){`);
   case 'lead-art.js':
     return s.replace('const labels={d:',"const labels={p:'鍵で二回、合図を返せ',d:")
       .replace("if(hero==='k'){","if(hero==='k'||hero==='p'){");
   case 'audio.js':
     return s.replace("const key={d:'cuffs'", "const key={p:'knock',d:'cuffs'");
   case 'gold37.js':
     return s.replace("actors[id]==='p'?'d':actors[id]","actors[id]")
       .replace("id!=='p'&&root.Movie33?.find(id)","root.Movie33?.find(id)")
       .replace('eyeDigit:Math.max(1,root.Night23.faces.indexOf(star))',"eyeDigit:star==='p'?9:Math.max(1,root.Night23.faces.indexOf(star))");
   case 'movie33.js':
     // A cutaway with only a prop still opens on the billed performer.
     return s.replace('if(!find(id)||s.repeat', "if(!id||s.repeat")
       .replace('if(cast[key]?.[0]===id', "if(key==='P5'||cast[key]?.[0]===id")
       .replace('c.strokeStyle=find(id).colors.kagune','c.strokeStyle=(find(id)||C.look({},id)).colors.kagune')
       .replace("const look=find(id)||(id==='k'&&driverLook);",`if(id==='p'||root.TNCut66){
   c.save();c.translate(x,y);
   const shown=id==='p'?root.TNSix.portrait(root,c,w,h,t,0,talking):root.TNSix.project(root,c,id,w,h,t);
   c.restore();if(shown)return true
 }
 const look=find(id)||(id==='k'&&driverLook)||(power===.94?C.look({},id):null);`);
   case 'night23.js':
     return s.replace('const title={',"const title={p:'五分遅れの迎車',")
       .replace('const cards={',"const cards={p:'P5',")
       .replace('if(p.hero)return [p.hero,foes[p.hero]];', "if(p.hero==='p')return ['p','d'];if(p.hero)return [p.hero,foes[p.hero]];")
       .replace('if(!p.challenge)return 0;', "if(!p.challenge)return 0;if(actorsFor(p)[0]==='p')return 3.48;")
       .replace('if(t<0)return null;', "if(t<0)return null;if(actorsFor(r)[0]==='p')return {id:'p',signal56:true,t,q:Math.min(1,t/3.48),duration:3.48};")
       .replace('function warm(p){',"function warm(p){if(actorsFor(p)[0]==='p'){root.Gold37.warm('p');return}")
       .replace('eyeDigit:p.eyeDigit||faces.indexOf(lead)||1',"eyeDigit:lead==='p'?9:p.eyeDigit||faces.indexOf(lead)||1");
   case 'venue27.js':
     return s.replace('if(key){\n    const star=owner;', "if(id==='p'){if(!root.TNSix.project(root,c,id,1200,h,t))root.Gold37.art.actor(c,id,790,h*.47,h*.395,t,'calm',false)}else $&");
   case 'screen23.js':
     return s.replace('function battle(c,m,h,b){',`function battle(c,m,h,b){
 if(b.signal56){
   const beat=b.t<1.02?0:b.t<2.04?1:2;
   root.TNSix.portrait(root,c,1200,h,m.t,beat===2?9:2,false,beat===2?'gasp':'calm');
   if(beat<2)star(c,834+beat*96,h*.52,42+15*sin(7*b.t),'#ffe197');
   stamp(c,['一度目の合図','二度目の合図','扉の向こうに、返事は？'][beat],600,h*.84,906,69);
   return {score23:'battle',key:'signal56',progress:b.q,duration:b.duration}
 }`)
       .replace("new Set(['d','s','j','k',hero])","new Set(['d','s','j','k','a',hero])")
       .replace('if(!root.Combat23?.draw(c,hero,',"if(hero==='p')root.TNSix.portrait(root,c,1200,h,m.t,9,true,'smile');else if(!root.Combat23?.draw(c,hero,")
       .replace("const ids=[lead==='d'?'s':'d',lead,lead==='j'?'k':'j'];",
         "const cast='dskajp',index=cast.indexOf(lead);const ids=index>=0?[cast[(index+5)%6],lead,cast[(index+1)%6]]:['d',lead,'j'];");
   case 'game.html':
     return s.replace('</head>',`<style>#chapter #castOpen.pon56 i{background-image:url("@@cast39/p.webp@@")!important;background-size:300% 200%!important;background-position:0 0!important}</style></head>`);
   default:return s;
   }
 }
 return {prepare,create,addRoute,program,portrait,project,previewFace};
};
