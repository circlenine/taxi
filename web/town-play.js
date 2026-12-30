// One mount per account. Only an affirmative choice at the cabinet starts the slot.
(function(w){
 'use strict';
 function mount(host,key,onSwitch,link){
   const T=w.TNTown,map=w.TNTownMap,art=w.TNTownArt,wild=w.TNWild,fish=w.TNFishing,
     radio=w.TNTownRadio,station=radio.station(),sound=radio.sound();
   const s=T.restore(link.initial,Date.now());
   s.selected=link.me;
   s.people[s.selected].style=s.style;
   let careFor=link.me,stopMatch,dialog=0;
   let dead=false,town=true,enabled=false,dirty=false,offline=false,game=null,mode='',page='',raf=0,last=0,
     elapsed=0,next=0,savedAt=0,tip='',until=0,wipe=0,tail,painted='',events=[],broadcast=null,
     lastRead=0,lastFetch=0;
   const hero=()=>s.people[s.selected];
   const ok=()=>town&&enabled&&!dead;
   const node=(tag,cls='',label='')=>{
     const n=document.createElement(tag);
     if(cls)n.className='tc-'+cls;
     if(label)n.textContent=label;
     return n
   };
   const write=(el,x)=>{if(el.textContent!==x)el.textContent=x};
   function button(id,label,click){
     const b=node('button','',label);b.type='button';b.dataset.act=id;
     b.onclick=e=>{if(ok())click(e)};
     return b
   }
   const picture=(x,y,paint)=>{
     const a=node('canvas');a.width=x;a.height=y;paint(a.getContext('2d'));a.setAttribute('aria-hidden','true');return a
   };
   const icon=id=>picture(20,20,c=>map.icon(c,id,1,1));
   const nav=node('div'),back=node('button','','← みんなの街に戻る');
   nav.className='town-tabs';back.type='button';nav.append(back);
   const panel=node('section');panel.className='town-panel';panel.setAttribute('aria-label','みんなの街');
   const top=node('div','top'),where=node('strong'),score=node('span'),timer=node('time');
   const screen=node('div','screen'),canvas=node('canvas'),ctx=canvas.getContext('2d',{alpha:false});
   canvas.width=384;canvas.height=216;canvas.tabIndex=0;canvas.setAttribute('aria-label','行き先や人物をタップして移動');
   const info=button('radio','',()=>show('radio')),line=node('span'),message=node('b'),arrow=node('i','','›');
   info.className='tc-info';info.setAttribute('aria-live','polite');info.append(icon('radio'),line,message,arrow);
   const links=node('div','links'),actions=node('div','actions'),controls=node('div','pad');
   const shade=node('div','shade'),pop=node('div','pop');
   shade.hidden=controls.hidden=true;
   pop.setAttribute('role','dialog');shade.append(pop);
   top.append(where,timer,score);
   let questOwner=-1,labels=[];
   const quest=button('wcQuest','',()=>{
     if(page||game||quest.hidden||questOwner<0||!available(questOwner)||!T.required(s.people[questOwner],'toilet'))return;
     serve(questOwner,'toilet')
   });
   const title=node('span','quest-title'),go=node('b','','連れていく ›');
   quest.hidden=true;quest.className='tc-quest';quest.setAttribute('aria-live','polite');
   quest.append(node('i','','WC'),title,node('strong','','トイレに行こう！'),go);
   const pin=button('pin','',()=>house.open('board'));pin.className='tc-pin';pin.hidden=true;
   screen.append(canvas,pin);panel.append(top,screen,info,quest,links,actions,controls,shade);
   host.classList.add('tn-neighborhood','town-visible');host.append(panel,nav);nav.hidden=true;
   function resetTail(){
     const p=hero();
     tail={x:p.x+(p.x<192?27:-27),y:p.y,dir:p.x<192?-1:1}
   }
   resetTail();
   function save(force=false){
     if(!dirty&&!force)return;
     try{offline=!link.save(T.serialize(s),force);dirty=false}catch{offline=true}
   }
   function say(text,span=3.5){tip=text;until=elapsed+span;next=0}
   function chime(...ns){if(s.voice)sound.bell(ns)}
   function award(k,n,xp,coins){
     const win=T.award(s,k,n,xp,coins,Date.now());
     if(win)say(win);
     dirty=true;save(true);next=0
   }
   function select(value){
     if(dead||!enabled||town===value||!value&&(shadow.locked()||street.locked()))return;
     town=value;nav.hidden=value;panel.hidden=!value;
     host.classList.toggle('town-visible',value);
     save();onSwitch(value);sync()
   }
   back.onclick=()=>select(true);
   // Only call select(false) from the confirmation button below.
   function close(){
     if(street.locked())return street.jail();
     if(shadow.locked())return shadow.open('work');
     street.cancel();
     match.cancel();house.cancel();dialog++;
     page='';shade.hidden=true;pop.replaceChildren();
     screen.inert=links.inert=actions.inert=controls.inert=quest.inert=info.inert=false;
     last=0;next=0
   }
   const text=x=>node('p','',x);
   function row(...items){const dest=node('div','row');dest.append(...items);return dest}
   function modal(title,...children){
     if(dead)return;
     dialog++;page='panel';shade.hidden=false;
     screen.inert=links.inert=actions.inert=controls.inert=quest.inert=info.inert=true;
     const hd=node('div','hd'),x=button('close','×',close);
     x.setAttribute('aria-label','閉じる');x.hidden=shadow.locked()||street.locked();
     hd.append(node('strong','',title),x);
     pop.replaceChildren(hd,...children.filter(Boolean));
     pop.setAttribute('aria-label',title);pop.scrollTop=0
   }
   function persist(msg){
     if(dead)return;
     if(msg)say(msg,5);
     dirty=true;save(true);next=0
   }
   const ui={modal,button,row,picture,text,persist,close,board:link.board,
     free:()=>ok()&&!document.hidden&&!page&&!game&&s.area==='home',
     alive:()=>!dead,live:i=>!!link.peers[i],liveReady:link.available,shop:()=>show('shop')};
   const house=w.TNHouse.create(s,ui),shadow=w.TNShadow.create({s,ui,random:Math.random}),
     street=w.TNStreet.create(s,ui,shadow),income=w.TNIncome.create(s,ui),match=w.TNMatch.create({hero:s.selected,ui,peers:()=>link.peers,
       start:options=>{close();return start('table',options)},
       stop:msg=>{if(mode==='table'){stopMatch?.();say(msg,6)}}});
   function online(){
     const rows=[];
     for(const [key,q] of Object.entries(link.peers)){
       const i=Number(key),label=T.names[i];
       const greet=button('wave'+key,'あいさつ',()=>{
         if(!link.peers[i])return online();
         if(shadow.visit(i)){link.wave(i);close()}
         else modal('あいさつ',text('少し待ってから、また話しかけよう。'),button('again','戻る',online))
       });
       const forgive=button('pardon'+key,'許してあげる',()=>{
         if(link.peers[i]?.trap){link.pardon(i);say(label+'に許しを送りました');close()}
         else online()
       });
       rows.push(row(node('b','',label+'　Lv.'+q.level),greet,...(q.trap?[forgive]:[])))
     }
     modal('街の仲間',text(link.available()?rows.length?'手動操作中の仲間が同じ場所にいると、動きが見えます。':'ほかの仲間は今いません。':'街に接続中です。'),...rows,
       text('地下の仲間から見た仲良し度が60以上なら、2人の許しで地上に戻れます。'),
       button('refresh','更新',online),link.operator&&button('members','新規メンバーの承認',members))
   }
   async function members(){
     modal('参加の申請',text('申請を確認中…'));
     const guard=dialog;
     try{
       const applicants=await link.requests();if(dead||dialog!==guard)return;
       modal('参加の申請',text('承認した人は街に入れます。参加前の掲示板は見えません。'),
         ...applicants.map((r,i)=>button('request'+i,r.name+'　申請を確認',()=>{
           modal('参加の確認',text(r.name+' を街のメンバーに追加しますか？'),
             row(button('no','戻る',members),button('allow','承認する',async e=>{
               if(e?.currentTarget)e.currentTarget.disabled=true;
               const guard=dialog;let accepted=false;
               try{accepted=await link.accept(r.key)}catch{}
               if(!dead&&guard===dialog)modal('参加の申請',text(accepted?'承認しました。街を開き直すと新しい仲間が加わります。':'すでに登録済みの名前、満員、または通信エラーです。'),button('reload','最新の街を開く',()=>w.location.reload()))
             })))
         })),!applicants.length&&text('現在、申請はありません。'),button('back','戻る',online))
     }catch{if(dialog===guard)modal('参加の申請',text('申請を確認できませんでした。'),button('retry','再試行',members))}
   }
   function menu(){
     const place=(k,name,fn)=>button(k,name,fn||(()=>shadow.open(k)));
     const details=shadow.status();
     modal('街メニュー',text(T.names[s.selected]+'　Lv.'+T.level(s)+'　街コイン '+s.coins+'枚'),
       button('people','広場の人たち　'+street.line()+'　›',()=>{if(s.area!=='home')enter('home');street.list()}),
       details&&text(details),
       row(place('income','売上・乗務報酬',income.open),place('salary','給料・実績',()=>house.open('daily'))),
       row(place('salon','美容室',()=>w.TNSalon.open(s,ui)),place('furniture','自室・乗り物',()=>house.open('room'))),
       row(place('friends','交流・仲良し度'),place('online','通信中 '+Object.keys(link.peers).length+'人',online)),
       row(place('hospital','病院'),place('mystery',s.shadow.active?'怪談発生中！':'怪談・謎解き')),
       row(place('bank','街の銀行'),place('dark','一発逆転')),
       row(place('tasks','毎日の目標',()=>show('daily')),place('shop','夜店',()=>show('shop'))),
       row(place('board','掲示板',()=>house.open('board')),place('radio','館内放送',()=>show('radio'))),
       link.operator&&button('members','新規メンバーの承認',members),
       link.issue()&&text(link.issue()),button('sync','最新の街を開く',()=>w.location.reload()))
   }
   function available(i){
     const p=s.people[i];
     return p&&!p.below&&!p.service&&!p.action&&!link.peers[i]&&!s.remote[i]
   }
   function priority(){
     let wc=-1,other=-1;
     s.people.forEach((p,i)=>{
       if(!available(i))return;
       if(T.required(p,'toilet')&&(wc<0||p.toilet>s.people[wc].toilet))wc=i;
       if(p.need&&(other<0||Math.min(p.food,p.water)<Math.min(s.people[other].food,s.people[other].water)))other=i
     });
     return {wc,who:wc>=0?wc:other}
   }
   function serve(i,k){
     if(!available(i)||game||shadow.locked()||street.locked())return;
     const p=s.people[i];
     if(s.area!=='home')enter('home');
     const useful=k==='toilet'?p[k]>=45:p[k]<=60;
     if(!T.help(p,k))return;
     p.reward=useful;p.treat=true;
     if(page)close();
     questOwner=-1;quest.hidden=true;info.hidden=false;
     say(T.names[i]+'　'+T.labels[k]+(k==='toilet'?'へ出発！':'の時間！'))
   }
   function care(i=s.selected){
     if(link.peers[i])return online();
     if(s.people[i].below)return shadow.open('friends',i);
     careFor=i;show('care')
   }
   function show(kind){
     if(!ok())return;
     dialog++;page=kind;shade.hidden=false;
     screen.inert=links.inert=actions.inert=controls.inert=quest.inert=info.inert=true;
     const titles={care:'街のお世話',slot:'遊技場　７７７',book:'仲間図鑑',fish:'釣り手帳',daily:'街の手帳',shop:'夜店',radio:'館内放送'};
     const hd=node('div','hd'),x=button('close','×',close);x.setAttribute('aria-label','閉じる');
     hd.append(node('strong','',titles[kind]),x);
     pop.replaceChildren(hd);pop.setAttribute('aria-label',titles[kind]);pop.scrollTop=0;
     if(kind==='slot'){
       pop.append(text('スロットで遊びますか？'),
         row(button('no','いいえ',close),button('yes','はい',()=>{close();select(false)})))
     }
     if(kind==='care'){
       const list=node('div','cast');
       T.names.forEach((name,i)=>{
         const person=s.people[i];
         const b=button('cast'+i,'',()=>care(i));
         const kind=available(i)?T.required(person,'toilet')?'toilet':person.need:'';
         b.dataset.need=kind;
         b.append(picture(22,22,c=>art.icon(c,i)),node('span','',name),node('small','',kind?T.labels[kind]+'！':person.below?'地下':link.peers[i]?'通信中':person.action||person.service?'お世話中':''));
         b.setAttribute('aria-pressed',String(i===careFor));list.append(b)
       });
       const p=s.people[careFor],buttons=node('div','row'),gauges=node('div','meters');
       for(const [k,label] of Object.entries(T.labels)){
         const out=node('div'),bar=node('i'),a=Math.round(p[k]);
         bar.style.setProperty('--ratio',a+'%');
         const vital=careFor===s.selected&&(k==='food'?s.street.hp<100:k==='water'&&s.street.mp<100);
         const attention=T.required(p,k)||vital;
         const tone=attention?k:'';
         bar.dataset.need=tone;
         if(attention)bar.className='tc-low';
         out.append(node('span','',({food:'満腹',water:'水分',toilet:'便意'})[k]+' '+a+'%'),bar);
         gauges.append(out);
         const target=careFor;
         const b=button(k,label+(attention?'！':''),()=>{
           if(page!=='care'||target!==careFor)return;
           if(link.peers[target])return online();
           serve(target,k)
         });
         b.disabled=!available(target);b.dataset.need=tone;
         b.setAttribute('aria-label',T.names[target]+'　'+label+(attention?'　必要です':''));
         buttons.append(b)
       }
       pop.append(list,node('p','health',T.names[s.selected]+'　'+street.line()+'　ごはんでHP・お水でMP回復'),gauges,buttons,button('walk',T.names[s.selected]+'に戻る',close))
     }
     if(kind==='book'||kind==='fish'){
       const aqua=kind==='fish',catalog=aqua?fish.species:wild.roster,records=aqua?s.fish:s.book;
       const change=button(aqua?'book':'fish',aqua?'仲間図鑑へ':'釣り手帳へ',()=>show(aqua?'book':'fish'));
       pop.append(row(node('b','',records.filter(Boolean).length+' / '+catalog.length+' 種'),change));
       if(!aqua)pop.append(text(s.buddy?'相棒　'+wild.name(s.buddy)+'　Lv.'+s.buddy.level:'草むらで出会ったら、ほたる玉を投げてみよう。'));
       const grid=node('div','shelf');
       catalog.forEach((name,id)=>{
         const item=node('div'),found=records[id],rare=!!(found&2);
         if(found)item.append(picture(40,32,c=>aqua?fish.sprite(c,id,20,16,1,0):wild.sprite(c,{id,rare},20,29,1,0,1)));
         else item.append(node('span','','？'));
         item.append(node('b','',found?name:'未発見'),node('small','',found?(aqua?found+' cm':rare?'★ 色違い':id>=6?'合体':'通常'):'No.'+String(id+1).padStart(2,'0')));
         grid.append(item)
       });
       pop.append(grid)
     }
     if(kind==='daily'){
       T.rollover(s,Date.now());
       pop.append(row(node('b','','Lv.'+T.level(s)+'　次まで '+(25*T.level(s)**2-s.xp)+' XP'),button('shop','夜店　'+s.coins+'枚',()=>show('shop'))));
       const jobs=node('div','tasks');
       for(const [goal,id,n,reward] of T.tasks){
         const reached=s.daily[id]>=n;
         const r=row(node('span','',goal),node('b','',Math.min(s.daily[id],n)+' / '+n),node('small','',reached?'達成！':'+'+reward+'枚'));
         if(reached)r.classList.add('tc-done');jobs.append(r)
       }
       pop.append(jobs,text('ドライブ最高記録　'+s.best+'枚'),text('目標は毎日0時に更新。達成報酬は自動でもらえます。'))
     }
     if(kind==='shop'){
       pop.append(text('街のコイン　'+s.coins+'枚　／　強化は各3段階'));
       for(const [id,item,hint] of [['lures','釣りざお','糸が切れにくくなる'],['charm','星のお守り','色違いの出現率　'+(s.charm+1)+' / 32']]){
         const price=[30,80,180][s[id]];
         const b=button(id,price?'強化 '+price+'枚':'最大',()=>{
           if(!price||s.coins<price)return;
           s.coins-=price;s[id]++;dirty=true;save();chime(440,660,880);show('shop')
         });
         b.disabled=!price||s.coins<price;
         pop.append(row(node('b','',item+'　Lv.'+s[id]),b),text(hint))
       }
       pop.append(button('daily','手帳に戻る',()=>show('daily')))
     }
     if(kind==='radio'){
       pop.append(button('sound','チャイムと音声　'+(s.voice?'オン':'オフ'),()=>{
         s.voice=!s.voice;dirty=true;save();
         if(s.voice){sound.bell();sound.speak('館内放送です。')}else sound.close();
         show('radio')
       }),text('開演・終演などの30分前からお知らせします。日本語の端末内音声がない場合はチャイムのみです。'));
       const feed=node('div','schedule');pop.append(feed);schedule(feed)
     }
     x.focus?.({preventScroll:true})
   }
   function schedule(feed){
     if(!feed)return;
     const now=Date.now();
     const upcoming=events.map(e=>radio.announcement(e,now)).map(v=>v.title.replace('館内放送です　','')+'　'+v.left+'　'+v.detail);
     const state=upcoming.join('\n')||(w.TNEventMeter?.available?.()?'30分以内の予定はありません。':'最新の予定は未取得です。');
     if(feed.dataset.ready!==state){feed.dataset.ready=state;feed.replaceChildren(...state.split('\n').map(text))}
   }
   function announce(now){
     if(now-lastFetch>=300000){lastFetch=now;radio.refresh(now)}
     events=w.TNEventMeter?.current()||[];
     const post=station(events,now);
     if(post&&!broadcast&&s.voice){
       sound.bell();sound.speak('館内放送です。'+post.detail+'。'+post.title.slice(7)+'。'+post.left)
     }
     broadcast=post;
     if(page==='radio')schedule(pop.querySelector('.tc-schedule'))
   }
   const routes={home:'広場',grass:'草むら',hall:'遊技場',garage:'ドライブ',pier:'釣り場',casino:'カジノ',room:'自室'};
   const buttons={};
   for(const [id,name] of Object.entries(routes)){
     const b=button(id,'',()=>travel(id));b.append(icon(id),node('span','',name));links.append(b);buttons[id]=b
   }
   const mover=button('mode','',()=>{
     s.auto=!s.auto;
     if(!hero().service&&!hero().action){hero().goal=hero().destination=null;hero().walking=false}
     persist(s.auto?'自動操作に切り替えました':'手動操作です。行きたい場所をタップ')
   });
   links.append(mover);
   const player=button('care','',()=>{const {who}=priority();care(who<0?s.selected:who)}),book=button('book','',()=>show('book')),
     daily=button('daily','街メニュー',menu),board=button('board','掲示板',()=>house.open('board')),broom=button('sweep','掃除',()=>{
       if(game||page||!T.sweep(s))return;
       persist('掃除完了！　３分間は汚れません');chime(524,659,784)
     });
   daily.prepend(icon('book'));broom.prepend(icon('broom'));actions.append(player,book,daily,board,broom);
   function updateCrew(){
     const {who,wc}=priority();
     const need=wc>=0?'toilet':who>=0?s.people[who].need:s.street.hp<100?'food':s.street.mp<100?'water':'';
     write(mover,s.auto?'自動 ⇄ 手動':'手動 ⇄ 自動');
     mover.setAttribute('aria-pressed',String(!s.auto));
     daily.toggleAttribute('data-alarm',!!s.shadow.active||!!link.issue());
     if(player.dataset.i!==s.style.join(',')){
       player.dataset.i=s.style.join(',');
       player.replaceChildren(picture(22,22,c=>art.icon(c,s.selected,0,0,1,hero())),node('span','','お世話'))
     }
     player.toggleAttribute('data-alarm',!!need);
     player.dataset.need=need;
     player.setAttribute('aria-label',need?'お世話　'+T.names[who<0?s.selected:who]+'の'+T.labels[need]:'お世話');
     const pet=s.buddy;
     if(book.dataset.i!==(pet?wild.name(pet):'-')){
       book.dataset.i=pet?wild.name(pet):'-';
       const ico=pet?picture(28,25,c=>wild.sprite(c,pet,14,24,1,0,1)):icon('grass');
       book.replaceChildren(ico,node('span','','図鑑'))
     }
     broom.disabled=!s.mess;
     broom.dataset.need=s.mess?'sweep':'';
     broom.toggleAttribute('data-alarm',!!s.mess)
   }
   function travel(where){
     if(!ok()||game||page)return;
     if(where==='home'){enter('home');return}
     if(hero().weak){care();return}
     if(s.area===where)return approach(where);
     if(s.area==='home'){
       if(!T.walk(hero(),map.gates[where]??(where==='room'?32:345),166,where))return say('お世話が終わるまで、ちょっと待ってね');
       say(routes[where]+'へ移動中…',2.6)
     }else enter(where)
   }
   function enter(where){
     const p=hero();
     if(p.action||p.service)return;
     s.arrived=null;p.goal=p.destination=null;p.walking=false;p.wait=1.4;
     if(where==='pier'){start('pier');return}
     labels=[];s.area=where;p.x=192;p.y=196;
     if(where==='home'){p.x=39+s.selected%6*61;p.y=s.selected%2?192:170}
     resetTail();wipe=.28;until=0;next=0;chime(440,554)
   }
   function approach(area,x=192,y=141){
     if(hero().weak)return care();
     if(area==='room')return house.open('room');
     if(area==='casino'){
       const table=x<130?0:x<254?1:2;
       return T.walk(hero(),[69,192,315][table],163,'table'+table)
     }
     if(area==='grass')T.walk(hero(),x,Math.max(118,Math.min(166,y)),'wild');
     if(area==='hall')T.walk(hero(),192,155,'slot');
     if(area==='garage')T.walk(hero(),192,155,'drive')
   }
   function arrived(){
     const tag=s.arrived;s.arrived=null;
     if(/^table[0-2]$/.test(tag))match.open(Number(tag.slice(-1)));
     else if(tag==='slot')show('slot');
     else if(tag==='wild'||tag==='drive')start(tag);
     else if(routes[tag])enter(tag)
   }
   function start(which,options){
     const common={hour:T.clock(Date.now()).hour,level:T.level(s),hero:s.selected,random:Math.random};
     let ended=false;
     function finish(){
       if(ended||dead)return false;
       ended=true;game=null;mode='';painted='';last=0;next=0;wipe=.2;
       canvas.setAttribute('aria-label','行き先や人物をタップして移動');
       links.hidden=actions.hidden=false;controls.hidden=true;controls.replaceChildren();
       if(which==='wild'){hero().x=192;hero().y=191;resetTail()}
       else if(which==='table'){match.leave();stopMatch=null;hero().y=191;resetTail()}
       else enter('home');
       return true
     }
     if(which==='table'){
       stopMatch=finish;
       game=w.TNCasino.create({...common,...options,done:r=>{
         if(!finish())return;
         if(r.coins){say('勝利！ ＋'+r.coins+'枚');award('table',0,8,r.coins)}
       }})
     }else if(which==='wild'){
       game=wild.encounter({...common,stats:street.stats,buddy:s.buddy,charm:s.charm,done:r=>{
         if(!finish())return;
         s.buddy=r.buddy;
         for(const pet of r.seen)s.book[pet.id]|=pet.rare?2:1;
         if(r.won)say((r.caught?wild.name(s.buddy)+'が仲間入り！':'勝利！')+'　+'+r.coins+'枚');
         award('wins',+r.won,r.won?12:0,r.coins)
       }})
     }else if(which==='drive'){
       game=w.TNDriveArcade.create({...common,best:s.best,done:r=>{
         if(!finish())return;
         s.best=Math.max(s.best,r.coins);
         if(r.coins)say('ドライブ　+'+r.coins+'枚');
         award('drive',r.coins,r.won?18:r.coins?6:0,r.coins)
       }})
     }else if(which==='pier'){
       game=fish.create({...common,records:s.fish,lures:s.lures,landed:r=>{
         if(dead||ended)return;
         s.fish[r.id]=Math.max(s.fish[r.id]||0,r.cm);
         chime(523,659,784,1046);say(fish.species[r.id]+'　'+r.cm+' cm　+'+r.coins+'枚');
         award('fish',1,10,r.coins)
       },done:finish})
     }
     mode=which;links.hidden=actions.hidden=true;controls.hidden=false;painted='';next=0;until=0;
     canvas.setAttribute('aria-label',({drive:'左右をタップして車線変更',wild:'草むらの対決',pier:'釣り場',table:'カジノ対局'})[mode]);
     pad();return game
   }
   function pad(){
     if(!game)return;
     const opts=game.choices();
     if(mode==='table'&&match.playing()&&!opts.some(o=>o.id==='exit'))opts.push({id:'leave',label:'対局をやめる'});
     const ids='pad-'+opts.map(o=>o.id).join('/');
     if(painted!==ids){
       painted=ids;controls.replaceChildren(...opts.map(o=>button(o.id,o.label,()=>{
         if(!game||page)return;
         if(o.id==='leave')return modal('対局をやめますか？',row(button('no','続ける',close),button('yes','対局を終了',()=>{close();stopMatch?.()})));
         game.choose(o.id);pad()
       })));
       if(!opts.length)controls.append(node('span','','・　・　・'));
       controls.dataset.size=String(opts.length)
     }else opts.forEach((o,i)=>write(controls.children[i],o.label))
   }
   function tap(x,y){
     if(!ok()||page)return;
     if(game){game.tap?.(x,y);pad();return}
     if(s.area==='home'){
       const tag=labels.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h);
       if(tag)return care(tag.i);
       if(y<112){
         const id=Object.keys(map.gates).find(k=>Math.abs(map.gates[k]-x)<=48);
         if(id)return travel(id)
       }
       let i=-1,best=21;
       map.residents(s).forEach((p,k)=>{if(!p)return;const d=Math.hypot(x-p.x,y-p.y+14);if(d<best){i=k;best=d}});
       if(i>=0)return care(i);
       if(street.tap(x,y))return;
       if(hero().weak)return care();
       s.auto=false;
       T.walk(hero(),x,Math.max(161,y));return
     }
     if(x<=67&&y>167)return enter('home');
     if(s.area==='grass'?x>=74&&x<=310&&y<174:y<155||Math.abs(x-192)<38&&y<=170)return approach(s.area,x,y);
     s.auto=false;T.walk(hero(),x,Math.max(y,s.area==='grass'?121:154))
   }
   canvas.onclick=e=>{
     const b=canvas.getBoundingClientRect();
     tap((e.clientX-b.left)*384/b.width,(e.clientY-b.top)*216/b.height)
   };
   canvas.onkeydown=e=>{
     if(!ok()||page)return;
     const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
     if(!direction&&e.key!=='Enter'&&e.key!==' ')return;
     e.preventDefault();
     if(game){if(direction)game.steer?.(direction[0]);else game.tap?.(192,140);return}
     const p=hero();
     if(!direction){if(s.area!=='home')approach(s.area);else care();return}
     s.auto=false;
     const x=p.x+20*direction[0],y=p.y+15*direction[1];
     if(s.area==='home'&&y<160)return tap(x,70);
     if(s.area!=='home'&&(y<165||x<55&&y>168))return tap(x,y);
     T.walk(p,x,Math.max(s.area==='home'?161:155,y))
   };
   function status(now){
     const label=mode?{pier:'川辺の釣り場',drive:'水都ライン',wild:'草むらの対決',table:'カジノ'}[mode]:map.places[s.area];
     write(where,label);write(timer,T.clock(now).text);
     write(score,'Lv.'+T.level(s)+'　'+s.coins+' 枚');
     if(!game){
       for(const [id,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(id===s.area));
       updateCrew()
     }
     const {wc,who:waiting}=priority();
     questOwner=!game&&!page&&!broadcast&&!offline&&!link.issue()&&elapsed>=until&&wc>=0?wc:-1;
     const showQuest=questOwner>=0;
     if(quest.hidden===showQuest)quest.hidden=!showQuest;
     if(info.hidden!==showQuest)info.hidden=showQuest;
     if(showQuest){
       write(title,'クエスト　'+T.names[wc]);
       quest.setAttribute('aria-label',T.names[wc]+'　トイレに行こう！　連れていく')
     }
     const line1=mode?({wild:'草むら',pier:'釣り場',drive:'ドライブ',table:'カジノ'})[mode]:
       T.names[s.selected]+'　'+street.line()+(s.buddy?' ＋ '+wild.name(s.buddy):'');
     const line2=offline?'保存できないため、今回はこの画面で遊べます':
       elapsed<until?tip:mode?({wild:'弱らせて、ほたる玉で捕まえよう',pier:'引きが強いときは糸を緩めよう',drive:'左右をタップしてコインを集めよう',table:match.playing()?'友達と対局中':'CPUと対局中'})[mode]:
       link.issue()?link.issue():s.area==='room'?'部屋をタップして改装・乗り物選び':s.area==='casino'?'好きな卓をタップして対局しよう':
       s.mess?'ペンキまみれ！　右下の「掃除」でピカピカに':s.area==='hall'?'遊びたい台をタップしよう':s.area==='garage'?'車をタップしてドライブへ':s.area==='grass'?'草むらをタップして探そう':
       shadow.status()?shadow.status():waiting!==-1?T.names[waiting]+'が'+T.labels[s.people[waiting].need]+'を待っています':'看板をタップして出かけよう';
     pin.hidden=!s.pin||!!game;
     if(!pin.hidden)write(pin,s.pin);
     info.toggleAttribute('data-on',!!broadcast);
     write(line,broadcast?broadcast.title+'　'+broadcast.left:line1);
     write(message,broadcast?broadcast.detail:line2);
     info.setAttribute('aria-label',broadcast?line.textContent+' '+message.textContent:'館内放送と音声設定')
   }
   function frame(time){
     if(!ok())return;
     raf=w.requestAnimationFrame(frame);
     if(last&&time-last<(game?15:39))return;
     const dt=last?Math.max(0,Math.min(.12,(time-last)/1000)):0;
     const now=Date.now();
     last=time;
     if(now-lastRead>=1000||now<lastRead){lastRead=now;announce(now);next=0;T.rollover(s,now);income.refresh(now)}
     link.tick(s,match,game?'away':s.area,dt,{vote:i=>shadow.vote(i),wave:i=>{shadow.visit(i);say(T.names[i]+'からあいさつが届きました')}});match.tick();
     if(!page&&street.locked())street.jail();
     if(!page&&shadow.locked())shadow.open('work');
     if(page)street.paint(time/1000);
     if(!page){
       elapsed+=dt;
       if(!game){
         T.advance(s,dt);shadow.advance(dt);house.tick(dt);street.advance(dt);dirty=true;
         for(const [i,p] of s.people.entries())if(p.action&&p.treat){
           p.treat=false;
           const gain=i===s.selected?street.heal(p.action):'';
           const msg=p.action==='toilet'&&p.reward?'トイレ完了！　'+T.names[i]+'もすっきり':gain||'ありがとう！';
           say(msg+(p.reward?'　＋3枚':''));
           if(p.reward){p.reward=false;award('care',1,3,3)}
           else persist()
         }
         if(s.arrived&&!page)arrived();
         T.follow(hero(),tail,dt);
         wipe=Math.max(0,wipe-dt);
         if(elapsed-savedAt>10){save();savedAt=elapsed}
       }else game.step(dt);
       if(game){game.draw(ctx,elapsed*1000);pad()}
       else labels=map.draw(ctx,s,elapsed*1000,T.clock(now).hour,tail,wipe/.28,street.draw)
     }
     if(time>=next){status(now);next=time+220}
   }
   function sync(){
     link.setActive(ok());
     if(ok()){
       if(!raf){last=next=lastRead=0;raf=w.requestAnimationFrame(frame)}
     }else{
       if(raf)w.cancelAnimationFrame(raf);
       if(mode==='drive'&&game?.state?.().mode==='play')game.choose('pause');
       raf=0;save();sound.close()
     }
   }
   return {get town(){return town},select,
     update(on){
       if(dead||on===enabled)return;
       enabled=on;nav.inert=panel.inert=!enabled;sync()
     },
     destroy(){
       house.cancel();match.leave();dead=true;enabled=false;sync();nav.remove();panel.remove();host.classList.remove('tn-neighborhood','town-visible')
     }}
 }
 w.TNCommunity=Object.freeze({mount})
})(window);
