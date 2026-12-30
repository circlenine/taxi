// みんなの街・路地裏編。All effects belong to this save. No remote inventories,
// cash, addresses, messages, real-world deadlines or background timers.
(function(w){
 'use strict';
 const {max,min,round,floor,ceil,abs}=Math;
 const original=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
 const parts=['元気','片腕','顔の半分','片腕と顔の半分'];
 const finds=['','街コイン','釣りエサ','お守り'];
 const words=[
   ['腹ぺこや。粉もんでも食べに行かへん？','金色の魚、今度は一緒に釣ろな。'],
   ['川の音って、なんか落ち着くなあ。','朝焼けのころ、また橋で会おう。'],
   ['コーヒー冷める前に、ちょっと休んでいき。','困ったら呼んでや。すぐ行くで。'],
   ['あそこの夜店、寄ってこ。おまけしてくれるで。','あんたとおると、よう笑うわ。'],
   ['今夜は星がよう見えるのう。','わしに任せんさい。'],
   ['たこ焼き食べたいでんがな！','道は任せてやで！…あれ、こっち？']
 ];
 const GOLD='#ffdb82',ICE='#85fce2',INK='#11132a';
 const number=(v,limit=1e6)=>Number.isFinite(v)?max(0,min(v,limit)):0;
 const threshold=60,cost=40,goal=60,substitutePenalty=80;
 const bondValue=n=>Number.isFinite(n)?max(-100,min(100,Math.trunc(n)))||0:0;
 const clock=t=>floor(ceil(t)/60)+'分'+String(ceil(t)%60).padStart(2,'0')+'秒';
 // Pixel dioramas. All figures and props are drawn here, using the town palette.
 function art(c,kind,{actor=0,hero=0,lamps=[],chosen=-1,meter=null}={}){
   const ghost=kind==='mystery',angel=kind==='angel',dark=kind==='dark',mine=kind==='work';
   const accent=ghost?'#d0b4ff':angel?ICE:dark||kind==='jack'?'#ff9d95':GOLD;
   function b(x,y,a,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),a,h)}
   function star(x,y,r,col){b(x-r,y,2*r+1,1,col);b(x,y-r,1,2*r+1,col)}
   function label(s,x,y,color=GOLD,size=12){
     c.fillStyle=color;c.font='bold '+size+'px system-ui, "Noto Sans CJK JP", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,144)
   }
   function stamp(x,y,rows,scale=2){
     const palette={k:INK,a:accent,t:'#6f5387',f:'#f6b998',h:'#fff5cb',o:'#d98542',m:ICE,r:'#fa4362'};
     rows.forEach((line,j)=>{for(let i=0;i<line.length;i++){
       const col=palette[line[i]];if(col)b(x+i*scale,y+j*scale,scale,scale,col)
     }})
   }
   b(0,0,252,60,INK);
   for(let i=0;i<8;i++){
     b(1+i*32,2,30,39,angel?'#26606a':mine?'#543e41':'#32274a');
     b(4+i*32,5,24,30,angel?'#3f8e84':mine?'#383144':'#171831');
     if(!mine)for(let j=0;j<3;j++)b(8+i*32,11+j*6,16,1,'#ffffff14');
     b(0,40+i*3,252,2,i%2?'#503553':'#382b48')
   }
   for(let x=0;x<252;x+=13)b(x,2,6,1,accent);
   if(ghost||mine){
     for(let j=0;j<3;j++){
       const x=30+72*j;
       b(x-2,6,52,43,j===chosen?GOLD:'#12162b');
       b(x,8,48,38,mine?'#806142':'#524771');
       b(x+2,12,44,34,INK);
       for(let i=0;i<lamps[j];i++){
         const a=x+8+i%2*19,v=18+floor(i/2)*11;
         if(mine){
           b(a,v,10,6,'#cf6730');b(a+2,v-2,6,9,GOLD);b(a+4,v-1,2,6,'#fff4d4')
         }else{
           b(a-2,v,6,4,'#ff3e5b');b(a+6,v,6,4,'#ff3e5b');b(a,v,2,3,'#fff4bc');b(a+8,v,2,3,'#fff4bc')
         }
       }
       label(['左','中','右'][j],x+24,53,j===chosen?GOLD:'#f2e1c7')
     }
     return
   }
   for(let i=0;i<21;i++)star(i*47%244+4,i*31%27+7,i%3===0?1:0,accent);
   if(angel){
     b(38,7,30,2,GOLD);b(34,9,4,2,GOLD);b(68,9,4,2,GOLD);b(38,11,30,2,GOLD);
     stamp(30,12,['........hhhrhhh........','.......hhhrrrhhh.......','.......hhhhrhhhh.......','.......ttttttttt.......','.......tffftffft.......','...h...tfkfffkft...h...','.hhh...tffffffft..hhh.','hhahh..ttffrfftt..hhahh','.hhhhh..thffffht..hhhhh.','..aahhh.hhahhah.hhhhaa.','...hhh.hhhhaahhh.hhh...','......hhhaaaaahhh......','......fhhaahaahhf......','.......hhhhhhhhh.......','.......hhhhhhhhh.......','........tt...tt........']);
     label('天使のナース',159,25,ICE,15);label('今なら無料で治療',159,43,'#fff6d4')
   }else if(kind==='jack'||dark){
     stamp(34,8,['r................r','tr..tttttttttt..rt','trrttttttttttttrrt','.trtttkttttktttrt.','..tttttttttttttt..','..ttaattttttaatt..','..tthhattttahhtt..','..tttttttttttttt..','...tttthhhhtttt...','...ttthrrrrhttt...','....tttttttttt....','...kattttttttak...','..khaahffffhaahk..','.kkhaahhrrhhaahkk.','.kkkathaaarhtakkk.','kkkkktthrrhttkkkkk','kkkkkkthhhhtkkkkkk','kkkkkkkrrrkkkkkkkk','tttttttttttttttttt']);
     label(dark?'一発逆転':'悪魔のジャック',159,24,accent,16);
     label(dark?'扉の向こうは…':'夜の診療所',159,42,'#fff3bd')
   }else{
     if(w.TNTownArt?.icon)w.TNTownArt.icon(c,hero%6,30,8,2);
     else stamp(20,12,['.aa.','affa','kffk','ahha','a..a'],6);
     if(w.TNTownArt?.icon)w.TNTownArt.icon(c,actor%6,166,8,2);
     for(let i=0;i<3;i++)stamp(77+i*29,22,['.aa.aa.','ahaaaaa','aaaaaaa','.aaaaa.','..aaa..','...a...'],2)
   }
   if(meter){
     b(0,33,252,27,INK);b(8,40,236,13,'#343959');
     b(8+(meter.center-meter.radius)*236,38,round(472*meter.radius),17,'#117d63');
     b(8+(meter.center-meter.radius)*236,39,round(472*meter.radius),2,ICE);
     b(8+meter.pos*236-2,35,5,23,'#fff6c0');b(8+meter.pos*236,35,1,23,GOLD)
   }
 }
 function create({s,ui,random=Math.random}){
   const me=s.selected,people=s.people,old=s.shadow||{},source=i=>old.members?.[i];
   const valid=i=>Number.isInteger(i)&&i>=0&&i<people.length&&i<18;
   const indices=()=>Array.from({length:min(18,people.length)},(_,i)=>i);
   const rand=n=>min(n-1,max(0,floor(random()*n)));
   function makeMember(i){
     const m=source(i),t=floor(number(m?.stolen,3)),amount=t===1?floor(number(m?.amount,10)):t?1:0;
     return {bond:bondValue(m?.bond??(i===me?100:15)),injury:floor(number(m?.injury??people[i].injury,3)),
       exile:i===me?0:number(m?.exile,180),stolen:amount?t:0,amount,
       hunger:number(m?.hunger,40),chat:number(m?.chat,25),talk:floor(number(m?.talk,999999))}
   }
   const members=indices().map(makeMember);
   const names=indices().map(i=>w.TNTown?.names?.[i]||original[i]||'住人'+(i+1));
   const q=s.shadow={v:1,members,trapped:old.trapped===true,work:floor(number(old.work,goal)),
     debt:floor(number(old.debt,999)),due:number(old.due,180),pass:number(old.pass,300),
     votes:[],theft:number(old.theft??90,180),visitor:old.visitor==='jack'?'jack':'angel',
     shift:number(old.shift??80,120),mystery:number(old.mystery??125,240),active:number(old.active,80)};
   if(q.trapped&&Array.isArray(old.votes))q.votes=[...new Set(old.votes.filter(i=>valid(i)&&i!==me&&members[i].bond>=threshold))].slice(0,1);
   const {row,text,modal}=ui;
   const live=i=>!!ui.live?.(i);
   const npc=i=>valid(i)&&i!==me&&!live(i);
   const available=i=>npc(i)&&!members[i].exile;
   const isFriend=i=>valid(i)&&i!==me&&members[i]?.bond>=threshold;
   const locked=()=>q.trapped;
   const save=msg=>ui.persist(msg);
   const now=()=>w.performance?.now?.()??Date.now();
   let serial=0,eventAt=0;
   function sync(){
     for(const [i,p] of people.entries()){
       if(!valid(i))continue;
       const m=members[i];
       p.injury=m.injury;
       p.below=i===me?q.trapped:!!m.exile;
       p.zombie=!p.below&&p.food<=0;
       if(!p.zombie)m.hunger=0
     }
   }
   sync();
   // A modal is replaced on every decision. Ignore callbacks from detached
   // prompts, including an old confirm button fired twice on a touch screen.
   function button(id,label,run){
     const owner=serial+1;
     return ui.button(id,label,()=>{if(owner===serial)return run()})
   }
   function panel(title,...nodes){
     serial++;modal(title,...nodes.filter(Boolean))
   }
   function close(msg){
     serial++;ui.close();save(msg)
   }
   function picture(kind,params={}){
     const canvas=ui.picture(252,60,c=>art(c,kind,{...params,hero:me}));
     if(canvas?.style){canvas.style.width='100%';canvas.style.height='auto';canvas.style.maxWidth='332px';canvas.style.margin='4px auto'}
     return canvas
   }
   const back=(kind,i)=>button('back','戻る',()=>open(kind,i));
   const status=()=>{
     if(q.trapped)return '地下帝国　'+q.work+' / '+goal+'枚　許し '+q.votes.length+'/2';
     if(q.debt&&!q.due)return '返済日です。銀行で相談しよう';
     const starving=people.findIndex((p,i)=>p.food<=0&&!p.below&&(i===me||npc(i)));
     if(starving>=0)return names[starving]+'がゾンビ化！ ごはんを急いで';
     const who=members.findIndex(m=>m.stolen);
     if(who>=0)return names[who]+'が'+finds[members[who].stolen]+'を持っている';
     if(q.active)return '怪談「地下道の目」 残り'+ceil(q.active)+'秒';
     if(members[me].injury)return '病院へ　'+(q.visitor==='angel'?'天使のナースがいます':'悪魔のジャックがいます');
     if(q.debt)return '返済 '+q.debt+'枚　あと'+clock(q.due);
     return ''
   };
   function take(i){
     const m=members[i],items=[];
     if(!available(i)||m.stolen)return '';
     if(s.coins>0)items.push(1);
     if(s.lures>0)items.push(2);
     if(s.charm>0)items.push(3);
     if(!items.length)return '';
     const t=items[rand(items.length)];
     m.stolen=t;m.amount=t===1?min(s.coins,4+rand(7)):1;
     if(t===1)s.coins-=m.amount;else s[t===2?'lures':'charm']--;
     return names[i]+'が'+finds[t]+'を盗んだ！ 交流から取り戻そう'
   }
   function attack(i){
     const victims=indices().filter(k=>k!==i&&(k===me||available(k))&&!people[k].below&&members[k].injury!==3);
     if(!victims.length)return '';
     const target=victims[rand(victims.length)],m=members[target];
     m.injury=m.injury?3:1+rand(2);
     return names[i]+'が'+names[target]+'にかみついた！ 病院へ'
   }
   function advance(dt){
     if(!(Number.isFinite(dt)&&dt>0))return;
     sync();
     if(q.trapped)return;
     let message='';
     for(const [i,m] of members.entries()){
       if(!valid(i))continue;
       m.chat=max(0,m.chat-dt);
       if(m.exile){m.exile=max(0,m.exile-dt);if(!m.exile)message=names[i]+'が地下から戻ってきた！'}
       if(!people[i].zombie||i!==me&&!available(i))continue;
       m.hunger+=dt;
       if(m.hunger>=35){m.hunger=0;message=attack(i)||message}
     }
     q.pass=max(0,q.pass-dt);q.shift=max(0,q.shift-dt);
     if(!q.shift){
       q.visitor=q.visitor==='angel'?'jack':'angel';q.shift=65+rand(46);
       if(members.some(m=>m.injury))message=message||(q.visitor==='angel'?'ナースの無料診療が始まった！':'病院の当直が交代しました')
     }
     if(q.active)q.active=max(0,q.active-dt);
     else if((q.mystery-=dt)<=0){
       q.active=80;q.mystery=160+rand(81);
       message=message||'地下道から声がする…。怪談の謎を解こう'
     }
     if((q.theft-=dt)<=0){
       q.theft=120+rand(61);
       const list=indices().filter(i=>available(i)&&!members[i].stolen);
       if(list.length&&!message)message=take(list[rand(list.length)])
     }
     const due=q.due;
     if(q.debt)q.due=max(0,q.due-dt);
     sync();
     if(due&&!q.due&&q.debt)message='借りた街コインの返済日です！';
     if(message)save(message);
     if(ui.free()&&q.debt&&!q.due&&eventAt<=0){eventAt=45;open('bank')}
     eventAt=max(0,eventAt-dt)
   }
   function raise(i,n){members[i].bond=bondValue(members[i].bond+n)}
   // The checkpoint covers every other member, including those currently
   // online or below ground. A zero score is neutral. Never expose a live ref.
   function lowest(){
     let i=-1;
     for(let k=0;k<members.length;k++)if(k!==me&&(i===-1||members[k].bond<members[i].bond))i=k;
     return {i,bond:i===-1?0:members[i].bond}
   }
   // The calling event persists its outcome and relationship changes together.
   function boost(delta){
     if(!Number.isFinite(delta))return;
     for(const i of indices())if(i!==me)raise(i,Math.trunc(delta));
     if(q.votes.length)q.votes=q.votes.filter(isFriend);
     sync()
   }
   function fixBonds(){
     for(const i of indices())if(i!==me&&members[i].bond<0)members[i].bond=0;
     sync()
   }
   function visit(i){
     if(!valid(i)||i===me||!live(i)||members[i].chat)return false;
     members[i].chat=15;raise(i,10);save(names[i]+'にあいさつ！ 仲良し度 ＋10');return true
   }
   function returnLoot(i){
     const m=members[i],t=m.stolen;
     if(!t||!available(i))return friends(i);
     let msg=finds[t]+'を取り戻した！';
     if(t===1)s.coins+=m.amount;
     else{
       const key=t===2?'lures':'charm';
       if(s[key]<3)s[key]++;
       else{s.coins+=10;msg='持ち物がいっぱい。街コイン10枚で返してくれた！'}
     }
     m.stolen=m.amount=0;
     close(msg)
   }
   function duel(i){
     if(!available(i))return friends(i);
     let hits=0;
     function round(n){
       timing('取り返せ！　'+(n+1)+' / ３','friend',i,'緑の中で止めよう！ ３回中２回成功で奪還。成功 '+hits+'回',.16,hit=>{
         if(!available(i)||!members[i].stolen)return friends(i);
         if(hit)hits++;
         if(hits===2)return returnLoot(i);
         if(n===2||n===1&&!hits)return panel('惜しい！',text('何度でも挑戦できるよ。仲良くなってから頼んでもOK。'),
           row(back('friends',i),button('retry','もう一度',()=>duel(i))));
         round(n+1)
       })
     }
     round(0)
   }
   function friends(i,speech=''){
     if(!valid(i)||i===me){
       const peers=indices().filter(k=>k!==me);
       return panel('みんなと交流',text('仲良し度60以上で親友。検問は全員が0以上なら通れます。'),
         ...peers.map(k=>{
           const m=members[k];
           const state=live(k)?'通信中':m.exile?'地下':m.stolen?'持ち去り中':isFriend(k)?'親友':m.bond<0?'':'ご近所';
           const label=names[k]+'　'+m.bond+(m.bond<0?' 不仲':'')+(state?'　'+state:'');
           const item=button('friend'+k,label,()=>friends(k));
           if(m.bond<0&&item.style){item.style.color='#ffd1c9';item.style.borderColor='#ed886c';item.style.background='#512536'}
           return item
         }))
     }
     const m=members[i],friend=isFriend(i);
     const score='仲良し度 '+m.bond+(m.bond<0?'　不仲・検問に注意！':friend?'　親友':'');
     if(live(i))return panel(names[i]+'　通信中',text(score),text('あいさつで仲良くなろう。端末内の代役はお休み中。'),back('friends'));
     if(m.exile)return panel(names[i]+'　地下帝国',text(score),text('あと'+clock(m.exile)+'で自動的に戻ります。'),back('friends'));
     const ask=()=>{if(!available(i))return friends(i);if(isFriend(i))return returnLoot(i);duel(i)};
     function bond(isGift){
       if(!available(i)||isGift&&s.coins<8||!isGift&&m.chat)return friends(i);
       if(isGift)s.coins-=8;
       else m.chat=15;
       raise(i,isGift?20:10);
       const lines=words[i]||['今度一緒に釣りに行こうよ。','この街、居心地がいいね。'];
       const line=lines[m.talk++%lines.length];save('仲良し度 '+m.bond);
       friends(i,line)
     }
     const talk=button('talk',m.chat?'話したばかり':'話す ＋10',()=>bond(false));
     talk.disabled=!!m.chat;
     const gift=button('gift','贈る ８枚 ＋20',()=>bond(true));gift.disabled=s.coins<8;
     panel(names[i]+'と交流',text(score),picture('friend',{actor:i}),
       text(speech|| (m.stolen?finds[m.stolen]+'を持っている。'+(friend?'お願いして返してもらおう。':'勝負で取り返すか、仲良し度60で返してもらおう。'):
         (friend?'親友だよ！':'お話は15秒おき。贈り物は街コインを使います。'))),
       m.stolen&&button('recover',friend?'返してもらう':'勝負で取り戻す',ask),row(talk,gift),back('friends'))
   }
   function hospital(i){
     const angel=q.visitor==='angel',title=angel?'天使のナース':'悪魔のジャック';
     const due=()=>text('次の交代まで '+clock(q.shift)+'。'+(angel?'けがを無料で治せます。':'治療費40枚。交代を待てば無料です。'));
     if(!valid(i)){
       const wounded=members.flatMap((m,k)=>m.injury&&(k===me||available(k))?[k]:[]);
       return panel(title,picture(q.visitor),due(),
         wounded.length?null:text('今はみんな元気です。'),
         ...wounded.map(k=>button('patient'+k,names[k]+'　'+parts[members[k].injury]+'のけが',()=>hospital(k))),
         !angel&&q.debt?button('deal','借金の相談',()=>bank()):null)
     }
     const m=members[i];
     if(!m.injury||i!==me&&!available(i))return hospital();
     function heal(pay){
       if(!m.injury||i!==me&&!available(i)||angel!==(q.visitor==='angel'))return hospital();
       if(pay==='cash'){if(s.coins<cost)return hospital(i);s.coins-=cost}
       if(pay==='borrow'){
         if(q.debt)return bank();
         q.debt=48;q.due=180
       }
       m.injury=0;sync();
       close(names[i]+'のけがが治った！'+(pay==='borrow'?' 返済は48枚':''))
     }
     const cash=button('cash','治療する　40枚',()=>heal('cash'));cash.disabled=s.coins<cost;
     panel(title+'　診療室',text(names[i]+'　'+parts[m.injury]+'のけが'),due(),
       angel?button('heal','無料で治療',()=>heal('free')):cash,
       !angel&&!q.debt?button('credit','後払いで治療　３分後に48枚',()=>heal('borrow')):null,
       back('hospital'))
   }
   function bank(){
     if(!q.debt){
       return panel('街の銀行',text('ゲームの中だけで使える街コイン。借りると60枚増えて、プレイ時間３分以内に72枚返します。'),
         text('時間を過ぎても返済、または地下で働いて完済できます。'),
         button('loan','60枚借りる　返済72枚',()=>{
           if(q.debt)return bank();
           s.coins+=60;q.debt=72;q.due=180;
           close('街コインを60枚借りました')
         }))
     }
     const amount=min(q.debt,s.coins);
     const repay=button('pay',amount===q.debt?'完済する　'+amount+'枚':'一部返済　'+amount+'枚',()=>{
       const part=min(q.debt,s.coins,amount);
       if(!part)return bank();
       q.debt-=part;s.coins-=part;
       if(!q.debt){q.due=0;return close('完済した！')}
       save('残り'+q.debt+'枚');bank()
     });
     repay.disabled=amount===0;
     const offers=[];
     if(q.visitor==='jack'&&members[me].injury!==3){
       offers.push(button('pledge','悪魔のジャックに相談',()=>{
         const lost=members[me].injury&1?2:1;
         panel('悪魔のジャックの契約',picture('jack'),
           text('借金を全て帳消しにする代わりに、'+names[me]+'は'+parts[lost]+'を失います。病院で回復できます。'),
           row(back('bank'),button('accept','契約する',()=>{
             if(!q.debt||q.visitor!=='jack')return bank();
             members[me].injury|=lost;q.debt=q.due=0;sync();close('契約成立… 病院で治療できます')
           })))
       }))
     }
     panel('街の銀行　返済 '+q.debt+'枚',
       text((q.due?'期限まで '+clock(q.due):'期限を過ぎています。利息は増えません。')+'　手持ち '+s.coins+'枚'),repay,...offers,
       !q.pass&&button('dark','一発逆転に挑む',()=>dark()),
       button('enter','地下帝国で働いて完済',()=>panel('地下行きの切符',
         text('地下で賃金60枚分を稼ぐまで街に戻れません。働いたお金は受け取り、借金は完済となります。'),
         row(back('bank'),button('confirm','地下へ行く',()=>{enter();work()})))))
   }
   // The visible cursor is the source of truth. Never score a different frame
   // because the device is slow. Detached dialogs stop their animation loop.
   function timing(title,kind,actor,instruction,radius,finish){
     const center=.29+.42*random(),start=now(),meter={center,radius,pos:0};
     let ctx,called=false;
     const canvas=ui.picture(252,60,c=>{ctx=c;art(c,kind,{actor,hero:me,meter})});
     if(canvas?.style){canvas.style.width='100%';canvas.style.height='auto';canvas.style.maxWidth='332px';canvas.style.margin='6px auto'}
     const stop=button('stop','ここで止める！',()=>{
       if(called)return;
       called=true;finish(abs(meter.pos-center)<=radius)
     });
     panel(title,text(instruction),canvas,stop);
     const owner=serial;
     function frame(){
       if(owner!==serial||called||canvas.isConnected===false)return;
       meter.pos=1-abs(((now()-start)/1050)%2-1);
       art(ctx,kind,{actor,hero:me,meter});
       w.requestAnimationFrame(frame)
     }
     if(w.requestAnimationFrame)w.requestAnimationFrame(frame)
   }
   function enter(){
     q.votes=[];q.trapped=true;q.work=0;sync();save('地下帝国へ…')
   }
   function release(msg){
     q.votes=[];q.trapped=false;q.debt=q.due=q.work=0;
     people[me].food=max(50,people[me].food);people[me].water=max(50,people[me].water);
     sync();close(msg)
   }
   function dark(){
     if(q.pass)return panel('一発逆転',text('１度きりの勝負。次の開場まで '+clock(q.pass)+'。'));
     panel('一発逆転',picture('dark'),
       text('止められるのは１回。緑で止めれば街コイン300枚と借金帳消し。失敗すると地下帝国へ。'),
       text('開始後はやり直せません。途中で閉じても地下から再開します。'),
       button('start','勝負する',()=>{
         if(q.pass||q.trapped)return;
         // Commit the cost before opening the challenge, so a reload cannot
         // grant another try or bypass the fallback job.
         q.pass=300;enter();
         timing('一発逆転　最後の扉','dark',me,'カーソルを緑色の枠で止めよう。',.095,win=>{
           if(!q.trapped)return;
           if(win){s.coins+=300;release('大成功！ 借金は消えた！ ＋300枚')}
           else work('失敗… それでも出口はある！')
         })
       }))
   }
   function vote(i,local=false){
     if(!q.trapped||!isFriend(i)||q.votes.includes(i)||!(local?available(i):live(i)))return false;
     q.votes.push(i);
     if(q.votes.length>=2)release('ふたりが許してくれた！ 街に帰ろう');
     else{
       save(names[i]+'が許してくれた！ あと１人');
       work()
     }
     return true
   }
   function pardon(){
     const candidates=indices().filter(i=>i!==me&&isFriend(i)&&!q.votes.includes(i));
     panel('許してあげる　'+q.votes.length+' / ２',text('仲良し度60以上の２人が必要。通信中の相手には本人の返事を待ってね。'),
       q.votes.length?text('許してくれた人　'+q.votes.map(i=>names[i]).join('・')):null,
       ...candidates.map(i=>available(i)?button('ask'+i,names[i]+'（住人）にお願い',()=>{if(!vote(i,true))pardon()}):
         text(names[i]+(live(i)?'の返事を待っています':'は今、地下にいます'))),
       !candidates.length?text('今はお願いできる親友がいません。'):null,
       back('work'))
   }
   function substitute(){
     const pool=indices().filter(available);
     panel('身代わりを選ぶ',text('街の住人だけが対象。仲良し度が'+substitutePenalty+'下がります（下限 -100）。'),
       ...pool.map(i=>button('npc'+i,names[i]+'　仲良し度 '+members[i].bond,()=>{
         if(!available(i))return substitute();
         const after=bondValue(members[i].bond-substitutePenalty);
         panel('本当に身代わりにする？',text(names[i]+'が代わりに３分間地下へ行きます。'),
           text('仲良し度 '+members[i].bond+' → '+after+(after<0?'。検問で捕まります。':'。')),
           row(back('work'),button('confirm','身代わりにする',()=>{
             if(!q.trapped||!available(i))return substitute();
             raise(i,-substitutePenalty);members[i].exile=180;
             release(names[i]+'が身代わりに…。仲良し度 '+members[i].bond)
           })))
       })),!pool.length?text('今は代われる住人がいません。'):null,back('work'))
   }
   function job(){
     const a=[1,2,3,4],lamps=[0,1,2].map(()=>a.splice(rand(a.length),1)[0]);
     const largest=lamps.indexOf(max(...lamps));
     panel('地下帝国　金鉱の仕分け',picture('work',{lamps}),
       text('金塊が一番多い箱を選ぼう。正解なら＋20枚、外れても＋５枚。'),
       row(...['左','中','右'].map((label,i)=>button('pick'+i,label,()=>{
         if(!q.trapped)return;
         const pay=i===largest?20:5;s.coins+=pay;q.work+=pay;
         save('賃金 ＋'+pay+'枚');work((i===largest?'正解！':'惜しい！')+' 賃金 ＋'+pay+'枚')
       }))),back('work'))
   }
   function work(line=''){
     if(!q.trapped)return panel('地下帝国',text('今は自由の身です。借金があるときは銀行から地下での仕事を選べます。'));
     panel('地下帝国　'+q.work+' / '+goal+'枚',
       text(line||'賃金が合計60枚になったら脱出できます。稼いだ街コインは手元に残ります。'),
       q.work>=goal?button('exit','地上へ脱出！',()=>release('地下帝国から脱出！')):button('job','働く　金鉱の仕分け',job),
       row(button('pardon','許しを求める',pardon),button('replace','身代わり',substitute)))
   }
   function mystery(){
     if(!q.active)return panel('怪談　地下道の目',text('今は何も聞こえない。街を歩いて、地下道から声がするのを待とう。'));
     const lamps=[0,1,2].map(()=>1+rand(4)),sequence=[0,1,2],digits=[];
     if(rand(2))sequence.reverse();
     const order=sequence[0]?'右 → 中 → 左':'左 → 中 → 右';
     function ask(){
       panel('怪談　地下道の目',picture('mystery',{lamps,chosen:sequence[digits.length]}),
         text('「'+order+'…赤い目のペアを数えて鍵を開けて…」　成功で＋45枚'),
         text('暗証番号　'+digits.join('　')+'　'+'＿　'.repeat(3-digits.length)),
         row(...[1,2,3,4].map(n=>button('key'+n,String(n),()=>{
           if(!q.active)return mystery();
           digits.push(n);
           if(digits.length<3)return ask();
           if(!digits.every((d,j)=>d===lamps[sequence[j]])){
             digits.length=0;
             return panel('地下道　後ろに気配がする…',text('左右の順番に気をつけて。目２つで１組。'),button('again','もう一度',ask))
           }
           q.active=0;s.coins+=45;s.xp+=12;close('足音が消えた。＋45枚')
         }))))
     }
     ask()
   }
   function open(kind,index){
     sync();
     if(q.trapped){work();return true}
     switch(kind){
       case 'friends':friends(index);break;
       case 'hospital':hospital(index);break;
       case 'bank':bank();break;
       case 'dark':dark();break;
       case 'work':work();break;
       case 'mystery':mystery();break;
       default:return false
     }
     return true
   }
   return {open,advance,status,locked,isFriend,visit,lowest,boost,fixBonds,vote:i=>vote(i,false)}
 }
 w.TNShadow=Object.freeze({create})
})(window);
