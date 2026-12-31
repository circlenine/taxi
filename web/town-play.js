// One mount per account. Only an affirmative choice at the cabinet starts the slot.
(function(w){
 'use strict';
 function mount(host,key,onSwitch,link){
   const T=w.TNTown,map=w.TNTownMap,art=w.TNTownArt,wild=w.TNWild,fish=w.TNFishing,
     radio=w.TNTownRadio,station=radio.station(),sound=radio.sound();
   const s=T.restore(link.initial,Date.now());
   s.selected=link.me;
   s.people[s.selected].style=s.style;
   let garden=null;
   let careFor=link.me,stopMatch,dialog=0;
   let dead=false,town=true,enabled=false,dirty=false,offline=false,game=null,mode='',page='',raf=0,last=0,
     elapsed=0,next=0,savedAt=0,tip='',until=0,wipe=0,tail,painted='',events=[],broadcast=null,
     lastRead=0,lastFetch=0;
   const hero=()=>s.people[s.selected];
   const fallback={district:'city',label:'みんなの街'};
   let skyline=fallback;
   function refreshScenery(){
     // Read the dashboard's existing location only. Never save it to the game.
     try {skyline=w.tnTownDistrict_?.()||fallback}
     catch {skyline=fallback}
     if(panel.dataset.district!==skyline.district)panel.dataset.district=skyline.district
   }
   // A display preference only. Never put it in the shared game save.
   const foldKey='tn.town.folded';
   let folded=false;
   try{folded=w.localStorage.getItem(foldKey)==='1'}catch{}
   const ok=()=>town&&enabled&&!dead&&!folded;
   const node=(tag,cls='',label='')=>{
     const n=document.createElement(tag);
     if(cls)n.className='tc-'+cls;
     if(label)n.textContent=label;
     return n
   };
   const write=(el,x)=>{if(el.textContent!==x)el.textContent=x};
   function button(id,label,click){
     const b=node('button','',label);b.type='button';b.dataset.act=id;
     b.onclick=e=>{if(ok()&&!b.disabled&&!b.closest?.('[hidden],[inert]')&&panel.contains?.(b)!==false)click(e)};
     return b
   }
   const picture=(x,y,paint)=>{
     const a=node('canvas');a.width=x;a.height=y;paint(a.getContext('2d'));a.setAttribute('aria-hidden','true');return a
   };
   // Two-pixel glyphs keep the navigation legible on the same grid as the map.
   const glyphs={
     map:['g..www..g','ggwgwwggg','gwywwgyyy','gywwygwgg','rwwyggwgg','rrwgwwwwg','grywwwrwg','ggywggrgg','gwwggg..g'],
     board:['.bbbbbbb.','.byyyyyb.','.bwbbbwb.','.bwwwwwb.','.bwbbwwb.','.bwwwrwb.','.bbbbbbb.','..y...y..','..o...o..'],
     menu:['yy.ww.gg.','yo.wb.ga.','.........','gg.yy.ww.','ga.yo.wb.','.........','ww.gg.yy.','wb.ga.yo.'],
     friends:['..gg..pp.','.gwwg.ppp','.gwwg.www','..ww..pp.','.gggg.ppp','ggwgggppp','ggggggaap','.aaaa.aaa'],
     ghost:['...www...','..wwwww..','.wwwwwww.','.wbbwbwb.','.wwwpwpp.','.wwwwwww.','.lllllll.','ll.ll.ll.','l...l...l'],
     bank:['....y....','..yyyyy..','oyyyyyyyo','ooooooooo','.w..w..w.','.w..w..w.','.l..l..l.','yyyyyyyyy','ooooooooo'],
     coin:['..yyyyy..','.ywwyyyy.','ywyoooyyo','ywyoyyyyo','yyyoooyyo','yyyoyyyyo','yyyoooyyo','.yyyyyyo.','..ooooo..'],
     medical:['...ggg...','..gwwwg..','.gwwrwwg.','gwwwrwwwg','gwrrrrrwg','gwwwrwwwg','.gwwrwwg.','..gwwwg..','...ggg...'],
     shop:['.rrrrrrr.','.yrryrry.','yyrryrryy','ooorroooo','.y.....y.','.y..w..y.','.y.ggg.y.','yyyyyyyyy','ooooooooo']
   };
   const icon=id=>picture(20,20,c=>{
     if(!glyphs[id])return map.icon(c,id,1,1);
     const colors={y:'#ffdb74',o:'#d38344',r:'#fe7265',g:'#79f5cd',w:'#fff4de',b:'#476592',p:'#ff99be',l:'#88bff3',a:'#148e84'};
     glyphs[id].forEach((r,j)=>[...r].forEach((ch,i)=>{
       if(colors[ch]){c.fillStyle=colors[ch];c.fillRect(1+i*2,1+j*2,2,2)}
     }))
   });

   const nav=node('div'),back=node('button','','← みんなの街に戻る');
   nav.className='town-tabs';back.type='button';nav.append(back);
   const panel=node('section');panel.className='town-panel';panel.setAttribute('aria-label','みんなの街');
   const top=node('div','top'),where=node('strong'),score=node('span'),timer=node('time');
   const screen=node('div','screen'),canvas=node('canvas'),ctx=canvas.getContext('2d',{alpha:false});
   canvas.width=384;canvas.height=216;canvas.tabIndex=0;canvas.setAttribute('aria-label','行き先や人物をタップして移動');
   const info=button('prompt','',actInfo),line=node('span'),message=node('b'),arrow=node('i','','›');
   info.className='tc-info';info.setAttribute('aria-live','polite');
   const links=node('div','links'),actions=node('div','actions'),controls=node('div','pad');
   for(const [group,label] of [[links,'街の行き先'],[actions,'お世話とメニュー'],[controls,'ゲーム操作']]){
     group.setAttribute('role','group');group.setAttribute('aria-label',label)
   }
   const shade=node('div','shade'),pop=node('div','pop');
   shade.hidden=controls.hidden=true;
   pop.setAttribute('role','dialog');shade.append(pop);
   const radioButton=button('radio','',()=>show('radio'));
   radioButton.className='tc-radio';radioButton.setAttribute('aria-label','館内放送と音声設定');
   radioButton.append(icon('radio'),node('span','','放送'));
   const strip=node('div','strip'),heads=node('div','heads');
   const profile=button('self','',()=>care(s.selected));
   const hp=node('span','hp'),mp=node('span','mp');
   const meters=node('div','stats'),portrait=node('div','portrait'),handle=node('strong','handle');
   function gauge(el,tag){
     const number=node('b'),rail=node('i'),bar=node('i');
     rail.append(bar);el.append(node('small','',tag),rail,number);
     return value=>{
       if(number.textContent===String(value))return;
       write(number,''+value);bar.style.setProperty('--fill',value+'%');
       el.toggleAttribute('data-low',value<=25)
     }
   }
   const health=gauge(hp,'HP'),mana=gauge(mp,'MP');
   meters.append(hp,mp);profile.append(portrait,handle,meters);
   profile.className='tc-profile';
   const expand=button('expand','',()=>zoom(!wide)),exit=button('return','終了',requestExit);
   const help=button('guide','遊び方',guide);
   const flag=node('span','flag'),actionHint=node('span','hint');
   const modeText=node('span'),modeKnob=node('i');
   let wide=false,returnFocus=null,menuDepth=false,menuScroll=0,menuLast='';
   expand.className='tc-expand';expand.setAttribute('aria-pressed','false');expand.setAttribute('aria-label','みんなの街を開いて遊ぶ');
   panel.dataset.game=mode;
   expand.append(node('i'),node('span','','街で遊ぶ'));flag.hidden=actionHint.hidden=exit.hidden=help.hidden=true;
   top.append(where,timer,score,expand);
   function zoom(value){
     if(wide===value)return;
     const old=wide;wide=value;release(true);
     panel.toggleAttribute('data-wide',wide);host.classList.toggle('tc-wide',wide);
     // The top layer escapes the dashboard's clipping and safe-area bars without
     // remounting the game or replacing a slot iframe.
     if(typeof panel.showPopover==='function'){
       let opened=false;
       try{
         if(wide){panel.setAttribute('popover','manual');panel.showPopover();opened=panel.matches(':popover-open')}
         else if(old&&panel.matches(':popover-open'))panel.hidePopover()
       }catch{}
       if(!opened)panel.removeAttribute('popover')
     }
     expand.setAttribute('aria-pressed',String(wide));
     updateExpand();
     if(garden?.active)garden.show(true);
     else if(!wide)backToGarden();
     next=0
     if(!dead)expand.focus?.({preventScroll:true})
   }
   function backToGarden(){
     if(!garden||garden.active||game||page||street.locked()||shadow.locked())return;
     if(s.area!=='home')enter('home');
     if(s.area!=='home')return;
     garden.show(true);next=0
   }
   function updateExpand(){
     if(wide&&garden&&!mode&&!garden.active&&!street.locked()&&!shadow.locked()){
       expand.setAttribute('aria-label','箱庭に戻る');write(expand.children[1],'箱庭へ');return
     }
     expand.setAttribute('aria-label',wide?'元の大きさに戻す':mode?'ゲームを拡大':'みんなの街を開いて遊ぶ');
     write(expand.children[1],wide?'縮小':mode?'拡大':'街で遊ぶ')
   }
   let questOwner=-1,labels=[];
   const quest=button('wcQuest','',()=>{
     if(page||game||quest.hidden||questOwner<0||!available(questOwner)||!T.required(s.people[questOwner],'toilet'))return;
     serve(questOwner,'toilet')
   });
   const title=node('span','quest-title'),go=node('b','','連れていく ›');
   quest.hidden=true;quest.className='tc-quest';quest.setAttribute('aria-live','polite');
   quest.append(node('i','','WC'),title,node('strong','','トイレに行こう！'),go);
   const pin=button('pin','',()=>house.open('board'));pin.className='tc-pin';pin.hidden=true;
   info.replaceChildren(line,message,arrow);
   // Never execute a different contextual action if the prompt changed
   // between touch down and release (for example, right on arrival).
   let touchedPrompt=null;
   info.onpointerdown=()=>{touchedPrompt=line.textContent};
   info.onpointercancel=()=>{touchedPrompt=null};
   strip.append(radioButton,info,quest);
   // Informational only: a single line on the sky never intercepts a map tap.
   const summary=node('div','summary'),spot=node('span','spot');
   summary.append(spot);
   screen.append(canvas,summary,pin);
   panel.append(top,screen,heads,strip,links,actions,controls,shade);
   const reopen=node('button','reopen','みんなの街を開く');
   reopen.type='button';reopen.dataset.act='unfoldTown';
   reopen.onclick=()=>{if(enabled&&town&&!dead&&folded)setFolded(false)};
   host.classList.add('tn-neighborhood','town-visible');host.append(panel,nav,reopen);nav.hidden=true;
   function showPanel(){
     host.classList.toggle('tc-folded',folded);
     panel.hidden=folded||!town;reopen.hidden=!folded
   }
   showPanel();
   function setFolded(value){
     if(value){
       if(game||!ok()||street.locked()||shadow.locked())return;
       close();
       if(wide)zoom(false)
     }
     folded=value;
     try{w.localStorage.setItem(foldKey,value?'1':'0')}catch{}
     showPanel();sync();
     (value?reopen:expand).focus?.({preventScroll:true})
   }
   function guide(){
     const title=game?map.places[s.area]:map.places.home;
     const instructions={
       wild:['相手をタップで攻撃、自分をタップで防御。防御した次の攻撃は２倍です。','弱らせて「ほたる玉」で仲間にしよう。雷撃は15 MP。お水で回復できます。'],
       drive:['画面の左右を押して車線変更。道路の下中央で真ん中に戻れます。','コインを集めて加速。タイマーを押すと一時停止します。'],
       pier:['距離を選んで投げます。「！」が出たら画面をタップして合わせます。','魚と引き合っている間は画面を繰り返しタップ。自分で「巻く」「ゆるめる」を選ぶこともできます。'],
       table:mode==='table'?[...(game.rules||[]),'麻雀と大富豪では、自分の番に上部をタップすると手札を拡大できます。']:[],
       plaza:['図鑑の「街で遊ぶ」から行き先を選びます。人や名札をタップすると会話やお世話ができます。','地面をタップすると手動で歩きます。道をなぞっても移動できます。「自動」に切り替えると自由に歩きます。','金色の名札が自分です。掲示板や掃除は「街メニュー」にあります。「行き先」から自分の状態・仲間図鑑・館内放送を確認できます。']
     };
     const message=mode==='table'&&match.playing()?'通信対局は進行中です。':game?'ゲームを一時停止中':'';
     modal((game?where.textContent:title)+'の遊び方',message&&text(message),...instructions[mode||'plaza'].map(text),
       button('continue',game?'ゲームに戻る':'街に戻る',close))
   }
   function requestExit(){
     if(!game||page)return;
     const current=game,kind=mode;
     const opts=()=>current.choices().map(o=>o.id);
     const label={table:'対局',wild:'対決',drive:'ドライブ',pier:'釣り'}[mode];
     const warning={table:match.playing()?'対戦相手との通信も終了します。':'対局の途中経過は残りません。',
       wild:'決定済みの仲間と獲得報酬は保持します。',pier:'釣り上げた魚の記録は残ります。',drive:'走行途中で終了すると今回のコインは入りません。'};
     modal(label+'を終了しますか？',text(warning[kind]),row(button('no','続ける',close),button('yes','終了して戻る',()=>{
       close();
       if(game!==current)return;
       if(kind==='drive'&&opts().includes('pause'))current.choose('pause');
       if(kind==='wild'){
         // Settle the current throw / counter before leaving. Do not
         // implicitly exchange or fuse a buddy from the decision screen.
         for(let i=0;i<2&&!opts().length;i++)current.step(2);
         if(opts().includes('back'))current.choose('back');
         if(opts().includes('stay'))current.choose('stay');
         if(opts().includes('leave')){current.choose('leave');return}
       }
       if(opts().includes('exit'))current.choose('exit');
       else if(kind==='table')stopMatch?.()
     })))
   }
   function resetTail(){
     const p=hero();
     tail={x:p.x+(p.x<192?27:-27),y:p.y,dir:p.x<192?-1:1}
   }
   resetTail();
   function save(force=false){
     if(!dirty&&!force)return;
     try{offline=!link.save(T.serialize(s),force);dirty=false}catch{offline=true}
   }
   function say(text,span=3.5){if(garden?.active)garden.flash(text);tip=text;until=elapsed+span;next=0}
   function chime(...ns){if(s.voice)sound.bell(ns)}
   function award(k,n,xp,coins){
     const win=T.award(s,k,n,xp,coins,Date.now());
     if(win)say(win);
     dirty=true;save(true);next=0
   }
   function select(value){
     if(dead||folded||!enabled||town===value||!value&&(shadow.locked()||street.locked()))return;
     if(wide)zoom(false);release(true);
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
     page='';menuDepth=false;shade.hidden=true;garden?.block(false);pop.replaceChildren();
     top.inert=heads.inert=strip.inert=screen.inert=links.inert=actions.inert=controls.inert=quest.inert=info.inert=false;
     if(returnFocus?.isConnected&&!returnFocus.closest?.('[hidden]'))returnFocus.focus?.({preventScroll:true});
     returnFocus=null;last=0;next=0
   }
   const text=x=>node('p','',x);
   function row(...items){const dest=node('div','row');dest.append(...items);return dest}
   function modalHead(name,kind){
     const held=street.locked()||shadow.locked();
     if(!page)returnFocus=document.activeElement;
     release(true);
     dialog++;page=kind;shade.hidden=false;garden?.block(true);
     top.inert=heads.inert=strip.inert=screen.inert=links.inert=actions.inert=controls.inert=quest.inert=info.inert=true;
     const old=pop.getAttribute?.('aria-label');
     const scroll=old===name?pop.scrollTop:0;
     const hd=node('div','hd'),x=button('close','×',()=>guard(close));
     const fromMenu=menuDepth&&name!=='街メニュー'&&!held&&!game;
     if(fromMenu){
       const back=button('menuBack','‹ 一覧',()=>guard(()=>{
         street.cancel();match.cancel();house.cancel();menu(true)
       }));
       back.setAttribute('aria-label','街メニューに戻る');hd.append(back)
     }
     x.setAttribute('aria-label','閉じる');x.hidden=held;
     hd.append(node('strong','',name));
     if(name==='街メニュー'&&!held&&!game)hd.append(button('foldTown','街をたたむ',()=>setFolded(true)));
     hd.append(x);
     pop.setAttribute('aria-label',name);pop.setAttribute('aria-modal','true');
     pop.replaceChildren(hd);pop.tabIndex=-1;
     function guard(done){
       if(held)return;
       const field=pop.querySelector?.('textarea');
       if(field?.dataset?.editing==='true'&&typeof w.confirm==='function'&&!w.confirm('編集中のメモを保存せずに閉じますか？'))return;
       done()
     }
     const finish=()=>{
       pop.scrollTop=scroll||0;
       if(old!==name||!pop.contains?.(document.activeElement))pop.focus?.({preventScroll:true})
     };
     return finish
   }
   function modal(title,...children){
     if(dead)return;
     const done=modalHead(title,'panel');
     pop.append(...children.filter(Boolean));done()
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
       stop:msg=>{if(mode==='table'){if(page)close();stopMatch?.();say(msg,6)}}});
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
   function menu(returning=false){
     if(returning!==true){menuLast='';menuScroll=0}
     menuDepth=true;
     const section=(label,...items)=>{
       const group=node('section','group'),heading=node('h3','group-title',label);
       group.append(heading,...items.map(([id,name,action,pic])=>{
         const b=button(id,'',()=>{
           menuScroll=pop.scrollTop||0;menuLast=id;
           if(action)action();else shadow.open(id)
         });
         if(pic)b.append(icon(pic));
         b.append(node('span','',name));
         if(id==='people')b.append(node('small','sr',street.line()));return b
       }));
       return group
     };
     const details=shadow.status();
     const tend=button('menuCare','お世話',quickCare);
     tend.dataset.need=player.dataset.need||'';
     const sweep=button('menuSweep','掃除',()=>{close();cleanStreet()});
     sweep.disabled=!s.mess;sweep.dataset.need=s.mess?'sweep':'';
     modal('街メニュー',
       row(tend,button('board','掲示板',()=>house.open('board')),sweep),
       section('みんなと遊ぶ',
         ['people','広場の人たち',()=>{if(s.area!=='home')enter('home');street.list()},'home'],
         ['friends','仲良し度',null,'friends'],['online','通信 '+Object.keys(link.peers).length+'人',online,'radio']),
       section('暮らしとお店',
         ['furniture','部屋・車',()=>house.open('room'),'room'],['salon','美容室',()=>destination('salon'),'salon'],
         ['shop','夜店',()=>show('shop'),'shop']),
       section('お金と目標',
         ['income','乗務報酬',income.open,'garage'],['salary','給料・実績',()=>house.open('daily'),'coin'],
         ['tasks','毎日の目標',()=>show('daily'),'book']),
       section('街の裏側',
         ['hospital','病院',null,'medical'],['mystery',s.shadow.active?'怪談発生中':'怪談・謎解き',null,'ghost'],
         ['dark','一発逆転',null,'casino']),
       details&&text(details),
       section('その他',
         ['bank','街の銀行',null,'bank'],['how','遊び方',guide,'book'],['radio','館内放送',()=>show('radio'),'radio']),
       link.operator?button('members','参加の申請',members):button('onlineMore','街の仲間',online),
       link.issue()&&text(link.issue()),button('sync','街を再読み込み',()=>modal('街を読み直しますか？',text('アプリ全体を再読み込みします。'),
         row(button('no','戻る',()=>menu(true)),button('yes','再読み込み',()=>{save(true);if(offline)return connection();w.location.reload()})))));
     const local=pop.querySelector?.('[data-act="people"]');
     if(local)local.setAttribute('aria-label','広場の人たち　'+street.line());
     if(returning===true){
       pop.scrollTop=menuScroll;
       pop.querySelector?.('[data-act="'+menuLast+'"]')?.focus?.({preventScroll:true})
     }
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
     const titles={care:'街のお世話',slot:'遊技場　７７７',book:'仲間図鑑',fish:'釣り手帳',daily:'街の手帳',shop:'夜店',radio:'館内放送'};
     const finishView=modalHead(titles[kind],kind);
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
     finishView()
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
   const routes={home:'広場',grass:'草むら',pier:'釣り場',garage:'ドライブ',hall:'遊技場',casino:'カジノ',room:'自室',salon:'美容室'};
   const current={home:'街の人',grass:'探す',garage:'走る',hall:'台で遊ぶ',casino:'卓を選ぶ',room:'部屋を改装'};
   const buttons={};
   function stamp(place){
     if(!garden||garden.active)return;
     const i=w.TNGarden.spots.indexOf(place);
     if(i<0||s.garden.stamps[i])return;
     s.garden.stamps[i]=true;
     persist(routes[place]+'のスタンプ！　'+s.garden.stamps.filter(Boolean).length+' / '+s.garden.stamps.length)
   }
   function destination(id){
     if(id==='salon'){w.TNSalon.open(s,ui);stamp(id);return}
     if(id==='home'&&s.area==='home'&&!hero().destination)return street.list();
     if(id==='casino'&&s.area===id)return chooseTable();
     travel(id)
   }
   function chooseTable(){
     modal('遊ぶ卓を選ぶ',...['チェス','麻雀','大富豪'].map((label,i)=>button('table'+i,label,()=>{close();approach('casino',[69,192,315][i])})))
   }
   for(const [id,name] of Object.entries(routes)){
     const b=button(id,'',()=>destination(id));
     b.append(icon(id),node('span','',name));links.append(b);buttons[id]=b
   }
   const mover=button('mode','',()=>{
     s.auto=!s.auto;
     if(!hero().service&&!hero().action){hero().goal=hero().destination=null;hero().walking=false}
     updateCrew();
     persist(s.auto?'自動で歩きます':'手動で移動　地面をタップ、またはなぞる')
   });
   mover.append(modeKnob,modeText);heads.append(profile,mover,flag,actionHint,help,exit);
   function quickCare(){const {who}=priority();care(who<0?s.selected:who)}
   function cleanStreet(){
     if(game||page||!T.sweep(s))return;
     persist('掃除完了！　３分間は汚れません');chime(524,659,784)
   }
   const player=button('care','',quickCare),book=button('book','',()=>show('book')),
     daily=button('daily','',menu),board=button('board','',()=>house.open('board')),broom=button('sweep','',cleanStreet);
   for(const [b,pic,label] of [[daily,'menu','街メニュー'],[broom,'broom','掃除'],[board,'board','掲示板'],[player,'friends','お世話']]){
     b.append(icon(pic),node('span','',label))
   }
   const jump=button('destinations','',directory);
   jump.append(icon('map'),node('span','','行き先'));
   jump.setAttribute('aria-haspopup','dialog');
   actions.append(jump,player,book,daily,board,broom);
   function directory(){
     if(page||game)return;
     const grid=node('div','destinations');
     for(const [id,name] of Object.entries(routes)){
       const here=s.area===id;
       const label=here&&!(id==='home'&&hero().destination)?current[id]:'';
       const b=button('travel-'+id,'',()=>{
         close();
         if(!page&&!game)destination(id)
       });
       b.append(icon(id),node('span','',name));
       if(label){b.append(node('small','',label+' ›'));b.setAttribute('aria-current','location')}
       else if(hero().destination===id)b.append(node('small','','移動中'));
       grid.append(b)
     }
     modal('行き先を選ぶ',grid,
       row(button('ownStatus','自分の状態',()=>care(s.selected)),button('journal','仲間図鑑',()=>show('book')),button('announce','館内放送',()=>show('radio'))))
   }
   function updateCrew(){
     const {who,wc}=priority();
     const need=wc>=0?'toilet':who>=0?s.people[who].need:s.street.hp<100?'food':s.street.mp<100?'water':'';
     write(modeText,s.auto?'自動':'手動');
     mover.setAttribute('aria-pressed',String(s.auto));
     mover.setAttribute('aria-label',s.auto?'自動移動中。手動に切り替え':'手動移動中。自動に切り替え');
     daily.toggleAttribute('data-alarm',!!s.shadow.active||!!link.issue());
     const look=s.style.join(',')+':'+hero().zombie+':'+hero().injury;
     if(portrait.dataset.i!==look){
       portrait.dataset.i=look;
       portrait.replaceChildren(picture(22,22,c=>art.icon(c,s.selected,0,0,1,hero())))
     }
     write(handle,T.names[s.selected]);
     health(s.street.hp);mana(s.street.mp);
     profile.setAttribute('aria-label',T.names[s.selected]+'の状態　'+street.line()+'　自分のお世話');
     player.toggleAttribute('data-alarm',!!need);
     player.dataset.need=need;
     player.setAttribute('aria-label',need?'お世話　'+T.names[who<0?s.selected:who]+'の'+T.labels[need]:'お世話');
     const pet=s.buddy;
     if(book.dataset.i!==(pet?wild.name(pet):'-')){
       book.dataset.i=pet?wild.name(pet):'-';
       const ico=pet?picture(28,25,c=>wild.sprite(c,pet,14,24,1,0,1)):icon('book');
       book.replaceChildren(ico,node('span','','図鑑'))
     }
     broom.disabled=!s.mess;
     broom.dataset.need=s.mess?'sweep':'';
     broom.toggleAttribute('data-alarm',!!s.mess)
   }
   function travel(where){
     if(!ok()||game||page)return;
     if(where==='home'){enter('home');return}
     if(hero().destination===where)return;
     if(hero().weak){care();return}
     if(s.area===where)return approach(where);
     if(s.area==='home'){
       if(!T.walk(hero(),map.gates[where]??(where==='room'?32:345),166,where))return say('お世話が終わるまで、ちょっと待ってね');
       until=0;status(Date.now())
     }else enter(where)
   }
   function enter(where){
     const p=hero();
     if(p.action||p.service)return;
     s.arrived=null;p.goal=p.destination=null;p.walking=false;p.wait=1.4;
     if(where==='pier'){start('pier');return}
     labels=[];s.area=where;p.x=192;p.y=196;
     if(where==='home'){p.x=39+s.selected%6*61;p.y=s.selected%2?192:170}
     resetTail();wipe=.28;until=0;next=0;chime(440,554);stamp(where);status(Date.now())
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
       if(page)close();
       const refocus=controls.contains?.(document.activeElement)||heads.contains?.(document.activeElement);
       panel.toggleAttribute('data-double',false);ended=true;game=null;mode='';painted='';last=0;next=0;wipe=.2;
       canvas.setAttribute('aria-label','行き先や人物をタップして移動');
       links.hidden=actions.hidden=false;controls.hidden=true;controls.replaceChildren();
       if(which==='wild'){hero().x=192;hero().y=191;resetTail()}
       else if(which==='table'){match.leave();stopMatch=null;hero().y=191;resetTail()}
       else enter('home');
       status(Date.now());
       if(!wide)backToGarden();
       if(refocus)canvas.focus?.({preventScroll:true});
       return true
     }
     if(which==='table'){
       stopMatch=finish;
       game=w.TNCasino.create({...common,...options,embedded:true,done:r=>{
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
     if(which==='wild')stamp('grass');
     else if(which==='pier')stamp('pier');
     mode=which;links.hidden=actions.hidden=true;controls.hidden=false;painted='';next=0;until=0;
     canvas.setAttribute('aria-label',({drive:'左右をタップして車線変更',wild:'草むらの対決',pier:'釣り場',table:'カジノ対局'})[mode]);
     const refocus=panel.contains?.(document.activeElement)&&document.activeElement!==expand;
     status(Date.now());pad();
     if(refocus)canvas.focus?.({preventScroll:true});
     return game
   }
   function pad(){
     if(!game)return;
     const opts=game.choices();
     const ids='pad-'+opts.map(o=>o.id).join('/');
     if(painted!==ids){
       const refocus=controls.contains?.(document.activeElement);
       const owner=game;
       painted=ids;controls.replaceChildren(...opts.map(o=>button(o.id,o.label,()=>{
         if(!game||game!==owner||painted!==ids||page)return;
         if(o.id==='leave')return requestExit();
         if(o.id==='exit'&&(mode==='pier'&&['cast','wait','bite','fight'].includes(game.state)
           ||mode==='drive'&&game.state().mode==='pause'))return requestExit();
         if(!game.choices().some(x=>x.id===o.id&&!x.disabled))return;
         game.choose(o.id);pad()
       })));
       if(!opts.length)controls.append(node('span','','・　・　・'));
       controls.dataset.size=String(opts.length);
       // Reserve the larger pad through attacks, pauses and table turns.
       // An empty action list between moves must not shift the canvas.
       panel.toggleAttribute('data-double',mode==='wild'||mode==='drive'||mode==='table'||opts.length>=4);
       if(refocus)canvas.focus?.({preventScroll:true})
     }
     opts.forEach((o,i)=>{
       const b=controls.children[i];
       write(b,o.label);
       if(b.disabled!==!!o.disabled){
         if(o.disabled&&document.activeElement===b)canvas.focus?.({preventScroll:true});
         b.disabled=!!o.disabled
       }
       if(b.dataset.hint!==String(!!o.hint))b.dataset.hint=String(!!o.hint)
     })
   }
   // The home view grows collectibles. Activities and their saves are opened
   // deliberately from its album, never as a side effect of a missed tap.
   if(w.TNAlbum&&w.TNMinis&&w.TNGarden&&w.TNScenery&&art.lightAt){
     s.garden=w.TNGarden.restore(link.initial?.garden,Date.now(),s.selected);
     garden=w.TNAlbum.create({s,canvas,screen,panel,top,expand,node,button,write,picture,
       save:()=>persist(),settle:()=>{dirty=true;save()},award,chime,routes,wide:()=>wide,canAct:()=>ok()&&!page&&!game,
       play(place,visit=false){
         if(!ok()||!wide||page||game||!garden.active)return;
         release(true);garden.show(false);updateExpand();next=0;
         if(street.locked())return street.jail();
         if(shadow.locked())return shadow.open('work');
         stamp('home');
         if(visit){
           if(place==='home')status(Date.now());
           else destination(place)
         }else if(place==='home'){status(Date.now());directory()}
         else if(hero().weak)care();
         else if(place==='grass')start('wild');
         else if(place==='pier')start('pier')
       }
     });
     // Persist the very first sprouting times even on a short first visit.
     if(!link.initial?.garden)dirty=true
   }
   function tap(x,y,frame=labels){
     if(!ok()||page||!Number.isFinite(x+y)||x<0||x>=384||y<0||y>=216)return;
     if(garden?.active)return garden.input(x,y);
     if(game){game.tap?.(x,y);pad();return}
     if(s.area==='home'){
       const hit=map.pick(frame,x,y);
       if(hit.kind==='gate')return travel(hit.id);
       if(hit.kind==='crew')return care(hit.i);
       if(hit.kind==='local')return street.talk(hit.id);
       if(hit.kind==='paint')return broom.onclick({});
       if(hit.kind!=='ground'&&hit.kind!=='none')return
     }else{
       if(s.mess>=95)return broom.onclick({});
       if(x<=67&&y>167)return enter('home');
       if(s.area==='grass'?x>=74&&x<=310&&y<174:y<155||Math.abs(x-192)<38&&y<=170)return approach(s.area,x,y)
     }
     if(hero().weak)return care();
     walkTo(x,y)
   }
   function walkTo(x,y){
     if(T.walk(hero(),x,Math.max(y,s.area==='home'?161:s.area==='grass'?121:154))){
       if(s.auto){s.auto=false;updateCrew()}
       next=0;return true
     }
     say('お世話が終わるまで待ってね');return false
   }
   function point(e){
     const b=canvas.getBoundingClientRect();
     return [(e.clientX-b.left)*384/b.width,(e.clientY-b.top)*216/b.height]
   }
   let contact=null,blockedUntil=0,multi=false;
   // Commit a tap on release, so a vertical page scroll cannot activate an
   // underlying character. A purposeful drag is only for walking in town.
   function release(cancel=false){
     if(contact?.drag&&cancel&&hero().destination==='step'){
       hero().goal=hero().destination=null;hero().walking=false
     }
     if(contact)blockedUntil=Date.now()+500;
     contact=null
   }
   canvas.onpointerdown=e=>{
     if(!ok()||page||e.button>0)return;
     if(e.isPrimary===false){multi=true;release(true);return}
     multi=false;blockedUntil=0;
     const [x,y]=point(e);
     contact={id:e.pointerId,x,y,clientX:e.clientX,clientY:e.clientY,area:s.area,game,page:dialog,frame:labels,
       garden:garden?.active,bed:garden?.active?garden.isBed(x,y):-1,endBed:-1,
       walk:garden?.active||!game&&(s.area==='home'?['ground','none'].includes(map.pick(labels,x,y).kind):y>=155)&&s.mess<65&&!hero().weak&&!hero().action&&!hero().service,drag:false};
     try{canvas.setPointerCapture?.(e.pointerId)}catch{/* Direct taps still work without capture. */}
   };
   canvas.onpointermove=e=>{
     const a=contact;
     if(!a||a.id!==e.pointerId||multi)return;
     if(page||!ok()||a.page!==dialog||a.game!==game||a.area!==s.area)return release(true);
     const dx=e.clientX-a.clientX,dy=e.clientY-a.clientY;
     if(!a.drag&&Math.hypot(dx,dy)<9)return;
     if(!a.walk||!a.drag&&!wide&&Math.abs(dy)>1.4*Math.abs(dx))return release(true);
     a.drag=true;
     if(a.garden){
       const [x,y]=point(e);
       if(a.bed>=0){const i=garden.isBed(x,y);if(i>=0)a.endBed=i}
       else garden.move(x);
       return
     }
     walkTo(...point(e))
   };
   canvas.onpointerup=e=>{
     const a=contact;
     if(!a||a.id!==e.pointerId)return;
     release();
     if(!ok()||multi||page||a.page!==dialog||a.game!==game||a.area!==s.area)return;
     if(a.garden&&a.drag){
       const [x,y]=point(e);
       if(a.bed<0)return garden.move(x);
       const released=garden.isBed(x,y);
       const end=released>=0?released:a.endBed;
       if(end>=0&&end!==a.bed)return garden.swipe(a.bed,end);
       if(end===a.bed)return garden.input(a.x,a.y);
       return
     }
     if(a.drag)return walkTo(...point(e));
     if(Math.hypot(e.clientX-a.clientX,e.clientY-a.clientY)<10)tap(a.x,a.y,a.frame)
   };
   canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(contact?.id===e.pointerId)release(true)};
   canvas.onclick=e=>{
     if(Date.now()<blockedUntil&&(e.detail!==0||e.clientX||e.clientY))return;
     if(e.detail===0&&e.clientX===0&&e.clientY===0){if(ok()&&!page){if(garden?.active)garden.keyboard('Enter');else guide()}return}
     tap(...point(e))
   };
   panel.onkeydown=e=>{
     if(!ok()||e.defaultPrevented)return;
     if(e.key==='Escape'){
       e.preventDefault();
       if(page){
         const key=pop.querySelector?.('[data-act="menuBack"]')||pop.querySelector?.('[data-act="close"]');
         if(key&&!key.hidden)key.click()
       }else if(wide)zoom(false);
       else if(game)requestExit();
       else if(s.area!=='home')travel('home');
       return
     }
     if(e.key==='Tab'&&(page||wide)){
       const root=page?pop:panel;
       const focus=[...root.querySelectorAll('button:not(:disabled),textarea,[tabindex="0"]')].filter(b=>b.getClientRects().length&&!b.closest('[inert]'));
       if(!focus.length)return;
       const el=document.activeElement;
       if(!focus.includes(el)||el===(e.shiftKey?focus[0]:focus.at(-1))){
         e.preventDefault();(e.shiftKey?focus.at(-1):focus[0]).focus()
       }
     }
   };
   canvas.onkeydown=e=>{
     if(!ok()||page)return;
     const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
     if(!direction&&e.key!=='Enter'&&e.key!==' ')return;
     e.preventDefault();
     if(game){
       if(direction){if(direction[0])game.steer?.(direction[0]);return}
       if(e.repeat)return;
       const choices=game.choices();
       const primary=choices.find(o=>!o.disabled&&['start','resume','pause','hit','cast','strike','again'].includes(o.id));
       if(primary)game.choose(primary.id);
       else if(mode==='pier'&&game.state==='fight')game.tap(192,140);
       else if(mode==='table')guide();
       pad();return
     }
     if(garden?.active){if(!e.repeat||direction)garden.keyboard(e.key);return}
     const p=hero();
     if(!direction){if(!e.repeat){if(s.area!=='home')destination(s.area);else care()}return}
     s.auto=false;
     const x=p.x+20*direction[0],y=p.y+15*direction[1];
     if(s.area==='home'&&y<160)return tap(x,70);
     if(s.area!=='home'&&(y<165||x<55&&y>168))return tap(x,y);
     T.walk(p,x,Math.max(s.area==='home'?161:155,y))
   };
   const modes={pier:'川辺の釣り場',drive:'水都ライン',wild:'草むらの対決',table:'カジノ'};
   const cues={grass:['草むらを探す','敵を弱らせて仲間にしよう'],garage:['ドライブ開始','時間内にコインを集めよう'],hall:['スロット台へ','遊ぶ前に確認できます'],room:['部屋と乗り物','改装や乗り換えで給料アップ'],casino:['遊ぶ卓を選ぶ','チェス・麻雀・大富豪']};
   function connection(){
     modal('保存と通信の状態',
       text(offline?'端末に保存できませんでした。ページを閉じずに再試行してください。':'端末には保存できています。'),
       link.issue()&&text(link.issue()),row(button('cancel','戻る',close),button('retrySave','保存を再試行',()=>{
         save(true);
         if(offline||link.issue())return connection();
         close();say('端末に保存しました')
       })))
   }
   function actInfo(e){
     const first=touchedPrompt;touchedPrompt=null;
     if(page||first!==null&&e?.detail!==0&&line.textContent!==first)return;
     if(broadcast)return show('radio');
     if(offline||link.issue())return connection();
     if(game)return guide();
     if(s.mess)return broom.onclick({});
     if(routes[hero().destination]){
       const p=hero();p.destination=p.goal=null;p.walking=false;p.wait=1.5;
       say('移動を取り消しました',1.5);status(Date.now());return
     }
     if(s.area!=='home')return destination(s.area);
     if(priority().who>=0||s.street.hp<100||s.street.mp<100)return player.onclick({});
     if(s.shadow.active)return shadow.open('mystery');
     street.list()
   }
   function status(now){
     write(where,modes[mode]||map.places[s.area]);write(timer,T.clock(now).text);
     write(score,'Lv.'+T.level(s)+'　'+s.coins.toLocaleString('ja-JP')+' 枚');
     write(spot,s.area==='home'?skyline.label:where.textContent);
     summary.hidden=!!mode||!!s.pin;
     if(panel.dataset.game!==mode){
       panel.dataset.game=mode;updateExpand();
       profile.hidden=mover.hidden=!!mode;flag.hidden=actionHint.hidden=exit.hidden=help.hidden=!mode;
       write(flag,({pier:'釣り',drive:'走行',wild:'対決',table:'対局'})[mode]||'');
     }
     if(!game){
       const pending=hero().destination;
       for(const [id,b] of Object.entries(buttons)){
         const here=id===s.area;
         b.setAttribute('aria-pressed',String(here));b.toggleAttribute('data-moving',id===pending);
         write(b.children[1],here?(id==='home'&&pending?'広場':current[id])||routes[id]:routes[id])
       }
       updateCrew()
     }
     const {wc,who}=priority();
     questOwner=!garden?.active&&!game&&!page&&!broadcast&&!offline&&!link.issue()&&elapsed>=until&&!s.mess&&wc>=0?wc:-1;
     const showQuest=questOwner>=0;
     if(quest.hidden===showQuest)quest.hidden=!showQuest;
     if(info.hidden!==showQuest)info.hidden=showQuest;
     if(showQuest){
       write(title,'クエスト　'+T.names[wc]);
       quest.setAttribute('aria-label',T.names[wc]+'　トイレに行こう！　連れていく')
     }

     let main=wide?'広場の人に話しかける':'広場で話す',detail=wide?'名札でお世話・地面で移動':'地面で移動',tone='';
     if(mode){
       const tips={
         pier:()=>({ready:'水面で距離を選んで投げよう',cast:'ウキが沈むまで待とう',wait:'「！」が出たらタップ',bite:'今！ 画面をタップして合わせよう',fight:'連打で巻く・赤くなったら緩める',catch:'釣り手帳に記録しました',miss:'次は違う距離も試してみよう'})[game.state],
         drive:()=>({title:'45秒間でコインを集めよう',play:'左右で移動・下中央で中央車線',pause:'一時停止中',finish:'街に戻るとコインを獲得'})[game.state().mode],
         wild:()=>controls.children[0]?.dataset.act==='hit'?'敵をタップで攻撃・自分で防御':'下のボタンで次の行動を選ぼう',
         table:()=>game.tip?.()
       };
       main=tips[mode]()||'遊び方を確認';detail='タップで遊び方を確認';
       write(actionHint,mode==='table'&&match.playing()?'通信対局中':mode==='table'?'CPU 対局中':mode==='drive'?'最高 '+s.best+' 枚':mode==='pier'?'釣りざお Lv.'+(s.lures+1):'MP '+s.street.mp)
     }else if(s.mess){
       main='ペンキを掃除する';detail='３分間きれい';tone='sweep'
     }else if(routes[hero().destination]){
       main=routes[hero().destination]+'へ移動中';detail='移動を取り消す';tone='area'
     }else if(cues[s.area]){
       [main,detail]=cues[s.area];tone='area'
     }else if(who>=0||s.street.hp<100||s.street.mp<100){
       tone=player.dataset.need;
       main=T.names[who<0?s.selected:who]+'に'+T.labels[tone];
       if(wide)main+=tone==='toilet'?'の案内':'をあげる';
       detail=tone==='water'?'水分とMPを回復':tone==='food'?'満腹度とHPを回復':'お世話でコイン'
     }else if(s.shadow.active){
       main='怪談が発生中！';detail='謎解きで報酬'
     }
     if(elapsed<until&&!routes[hero().destination])detail=tip;
     if(offline||link.issue()){main=offline?'保存できません':link.issue();detail='保存と通信の状態を確認する';tone=''}
     if(broadcast){main=broadcast.left+'　'+broadcast.title;detail=broadcast.detail;tone=''}
     pin.hidden=!s.pin||!!game;
     if(!pin.hidden)write(pin,s.pin);
     panel.toggleAttribute('data-notice',!!(broadcast||offline||link.issue()));
     info.toggleAttribute('data-on',!!broadcast);radioButton.toggleAttribute('data-on',!!broadcast);
     if(info.dataset.need!==tone)info.dataset.need=tone;
     write(line,main);write(message,detail);
     const spoken=main+'。'+detail;
     if(info.getAttribute('aria-label')!==spoken)info.setAttribute('aria-label',spoken)
   }
   function frame(time){
     if(!ok())return;
     raf=w.requestAnimationFrame(frame);
     if(last&&time-last<(game?15:39))return;
     const dt=last?Math.max(0,Math.min(.12,(time-last)/1000)):0;
     const now=Date.now();
     last=time;
     if(now-lastRead>=1000||now<lastRead){lastRead=now;refreshScenery();announce(now);next=0;T.rollover(s,now);income.refresh(now)}
     link.tick(s,match,game?'away':s.area,dt,{vote:i=>shadow.vote(i),wave:i=>{shadow.visit(i);say(T.names[i]+'からあいさつが届きました')}});match.tick();
     if(!page&&!garden?.active&&street.locked())street.jail();
     if(!page&&!garden?.active&&shadow.locked())shadow.open('work');
     if(page)street.paint(time/1000);
     if(!page){
       elapsed+=dt;
       if(garden?.active){
         garden.update(ctx,dt,now,T.clock(now).hour,skyline.district);
         if(dirty)save()
       }else if(!game){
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
       else if(!garden?.active)labels=map.draw(ctx,s,elapsed*1000,T.clock(now).hour,tail,wipe/.28,street.draw,{district:skyline.district,quiet:!wide})
     }
     if(time>=next){status(now);next=time+220}
   }
   function sync(){
     link.setActive(ok());
     if(ok()){
       if(!raf){last=next=lastRead=0;raf=w.requestAnimationFrame(frame)}
     }else{
       release(true);if(wide)zoom(false);
       if(raf)w.cancelAnimationFrame(raf);
       if(mode==='drive'&&game?.state?.().mode==='play')game.choose('pause');
       raf=0;save();sound.close()
     }
   }
   return {get town(){return town},select,
     update(on){
       if(dead||on===enabled)return;
       enabled=on;reopen.inert=nav.inert=panel.inert=!enabled;sync()
     },
     destroy(){
       house.cancel();match.leave();dead=true;enabled=false;sync();nav.remove();panel.remove();reopen.remove();host.classList.remove('tn-neighborhood','town-visible','tc-folded')
     }}
 }
 w.TNCommunity=Object.freeze({mount})
})(window);
