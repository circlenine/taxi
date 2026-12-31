// All purchases use this saved town's coins. No storage or clock loop here.
(function(w){
 'use strict';
 const rooms=['','小さな和室','川辺の洋室','水槽のある家','夜景のスイート','天空の御殿'];
 const wheels=['徒歩','自転車','スクーター','コンパクトカー','黄金タクシー'];
 const price=[0,40,160,480,1300],rent=[0,80,240,600,1500];
 const comfort=[0,0,2,5,10,18],mobility=[0,1,3,7,14];
 const limit=24,capacity=600,period=45;
 const cap=(v,max,base=0)=>Number.isSafeInteger(v)&&v>=base&&v<=max?v:base;
 const clean=x=>typeof x==='string'?x.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'')
   .slice(0,capacity).replace(/[\ud800-\udbff]$/,'').trim():'';
 function create(s,ui){
   const T=w.TNTown,raw=s.house||{};
   const notes=Array.isArray(raw.notes)?[...new Set(raw.notes.slice(0,limit).map(clean).filter(Boolean))]:[];
   const pin=clean(raw.pin);
   const h=s.house={
     room:cap(raw.room,5,1),vehicle:cap(raw.vehicle,4),
     owned:cap(raw.owned,31)|1,
     paid:cap(raw.paid,1e9),turns:cap(raw.turns,1e8),
     seconds:Number.isFinite(raw.seconds)&&raw.seconds>=0&&raw.seconds<period?raw.seconds:0,
     notes,pin:notes.includes(pin)?pin:'',claimed:cap(raw.claimed,65535)
   };
   if(!(h.owned&(1<<h.vehicle)))h.vehicle=0;
   function sync(){s.room=h.room;s.vehicle=h.vehicle;s.pin=h.pin}
   sync();
   const who=()=>T.names[s.selected];
   const experience=()=>Math.min(10,Math.floor(h.turns/10));
   const base=()=>4+Math.min(60,T.level(s)-1);
   const wage=(room=h.room,vehicle=h.vehicle)=>base()+comfort[room]+mobility[vehicle]+experience();
   const cash=n=>n.toLocaleString('ja-JP')+'枚';
   function persist(msg){sync();ui.persist(msg)}
   function tick(dt){
     if(!Number.isFinite(dt)||dt<=0||dt>3600)return;
     h.seconds+=dt;
     let n=0;
     while(h.seconds>=period-1e-8){
       h.seconds=Math.max(0,h.seconds-period);
       n+=wage();h.turns++;
     }
     if(n){
       h.paid+=n;s.coins+=n;
       persist(who()+'のお給料　+'+cash(n))
     }
   }

   // Buttons from a replaced screen cannot spend twice or edit a shifted entry.
   let revision=0;
   const {text,row}=ui;
   function node(tag,label,style){
     const el=document.createElement(tag);
     if(label)el.textContent=label;
     if(style)Object.assign(el.style,style);
     return el
   }
   function btn(id,label,action,disabled=false){
     const rev=revision,b=ui.button(id,label,()=>{
       if(!b.disabled&&rev===revision)action()
     });
     b.disabled=disabled;return b
   }
   function hero(){
     const data=node('div','',{display:'grid',gap:'2px',flex:'1'});
     data.append(node('strong',who()+'　Lv.'+T.level(s)),node('small','所持コイン　'+cash(s.coins),{color:'#ffd47b',fontSize:'13px'}));
     return data
   }
   function preview(room,vehicle){
     const pic=ui.picture(384,216,c=>w.TNInteriors.draw(c,{
       area:'room',room,vehicle,now:1500,hour:T.clock(Date.now()).hour
     }));
     Object.assign(pic.style,{display:'block',width:'100%',height:'auto',imageRendering:'pixelated',borderRadius:'6px',marginTop:'7px'});
     return pic
   }
   function renderRoom(tab=0){
     revision++;
     const nav=row(btn('interior','部屋',()=>renderRoom(0)),btn('garageList','乗り物',()=>renderRoom(1)),btn('income','収入',income));
     nav.children[tab].className='tc-special';
     const parts=[row(hero(),node('b','給料 '+cash(wage()),{color:'#94f6c4'})),nav];
     if(!tab){
       const next=h.room+1,cost=rent[h.room];
       parts.push(text('部屋 Lv.'+h.room+'　'+rooms[h.room]),preview(h.room,h.vehicle));
       if(cost){
         const b=btn('upgrade','次の部屋を見る　'+cash(cost),()=>offer(next,h.vehicle,cost,true));
         parts.push(b,text('改装すると給料が毎回 '+cash(comfort[next]-comfort[h.room])+' 増えます。'))
       }else parts.push(text('最上階のお部屋です。街を一望できます。'))
     }else{
       for(let i=0;i<wheels.length;i++){
         const owned=!!(h.owned&(1<<i)),equipped=h.vehicle===i;
         const icon=ui.picture(44,31,c=>{
           if(i)w.TNInteriors.ride(c,i,22,27,1,0);
           else w.TNTownArt?.icon(c,s.selected,11,5)
         });
         Object.assign(icon.style,{width:'44px',height:'31px',imageRendering:'pixelated'});
         const detail=node('div','',{display:'grid',gap:'3px',flex:'1'});
         detail.append(node('b',wheels[i]),node('small','給料 ＋'+cash(mobility[i]),{color:'#80e5c1'}));
         parts.push(row(icon,detail,btn('ride'+i,equipped?'使用中':owned?'乗り換え':cash(price[i]),()=>{
           if(owned){h.vehicle=i;persist(wheels[i]+'に変更');renderRoom(1)}
           else offer(h.room,i,price[i],false)
         },equipped)))
       }
       parts.push(text('購入するとその場で乗り換えます。持っている乗り物への変更は無料です。給料には使用中の1台が反映されます。'))
     }
     ui.modal('マイルーム',...parts)
   }
   function offer(room,vehicle,cost,isRoom){
     revision++;
     const name=isRoom?rooms[room]:wheels[vehicle],back=()=>renderRoom(isRoom?0:1);
     const buy=btn('buy',isRoom?'改装する':'購入する',()=>{
       if(s.coins<cost||!Number.isSafeInteger(s.coins))return;
       if(isRoom){
         if(room!==h.room+1||cost!==rent[h.room])return;
         h.room=room
       }else{
         if(h.owned&(1<<vehicle)||cost!==price[vehicle])return;
         h.owned|=1<<vehicle;h.vehicle=vehicle
       }
       s.coins-=cost;
       persist(name+(isRoom?'に改装しました':'を手に入れました'));back()
     },s.coins<cost);
     buy.className='tc-special';
     ui.modal(name+'　'+cash(cost),text('給料 '+cash(wage())+' → '+cash(wage(room,vehicle))+' ／ 45秒'),
       preview(room,vehicle),text(s.coins<cost?'あと '+cash(cost-s.coins)+' 必要です。':'所持 '+cash(s.coins)+' → '+cash(s.coins-cost)),
       row(btn('cancel','戻る',back),buy))
   }
   function goals(){
     // Append only. Bits remember previously collected prizes.
     return [
       ['初めての給料',h.turns,1,10],['ドライブで40枚',s.best,40,40],
       ['仲間図鑑 5種',s.book.filter(Boolean).length,5,65],['釣り手帳 5種',s.fish.filter(Boolean).length,5,65],
       ['部屋の改装',h.room-1,1,35],['街レベル 5',T.level(s),5,65],
       ['給料累計 500枚',h.paid,500,90],['乗り物 4台',wheels.slice(1).filter((_,i)=>h.owned&(2<<i)).length,4,175],
       ['街レベル 10',T.level(s),10,170],['給料累計 3,000枚',h.paid,3000,250],
       ['最高級の部屋',h.room,5,200],['給料累計 10,000枚',h.paid,10000,500]
     ]
   }
   function income(){
     revision++;
     const lv=T.level(s),next=25*lv*lv-s.xp;
     const list=node('div');
     for(const [i,[title,value,target,prize]] of goals().entries()){
       const done=!!(h.claimed&(1<<i));
       const titleBox=node('div','',{display:'grid',gap:'3px',flex:'1'});
       titleBox.append(node('b',title),node('small',Math.min(target,value)+' / '+target,{color:'#b7cfdf'}));
       const claim=btn('prize'+i,done?'受取済み':value>=target?cash(prize)+' 受取':'＋'+cash(prize),()=>{
         if(h.claimed&(1<<i)||goals()[i][1]<target)return;
         h.claimed|=1<<i;s.coins+=prize;persist('目標達成　＋'+cash(prize));income()
       },done||value<target);
       if(!claim.disabled)claim.className='tc-special';
       list.append(row(titleBox,claim))
     }
     const tools=[btn('toRoom','マイルーム',()=>renderRoom())];
     if(ui.shop)tools.push(btn('shop','夜店',ui.shop));
     ui.modal('収入と目標',row(hero(),node('b','給料 '+cash(wage()),{color:'#96ffd1'})),
       text('プレイ中は45秒ごとに支給。次まで '+Math.ceil(period-h.seconds)+'秒。累計 '+cash(h.paid)+'。'),
       text('基本 '+base()+' ＋ 部屋 '+comfort[h.room]+' ＋ 乗り物 '+mobility[h.vehicle]+' ＋ 勤続 '+experience()),
       text('合計 '+s.xp+' XP　次の街レベルまで '+next+' XP。'+
         (experience()<10?'あと'+(10-h.turns%10)+'回の給料で勤続手当が1枚増えます。':'勤続手当は最大です。')),
       row(...tools),node('p','長期目標　報酬は各1回',{color:'#ffd681'}),list)
   }

   // Stored notes stay local. The shared view never reads or uploads them.
   const available=()=>{try{return ui.board?.available()===true}catch{return false}};
   let pending=false;
   function scope(shared){
     const only=btn('onlyMe','自分だけ',board),all=btn('everyone','みんな',loadShared);
     for(const b of [only,all]){
       const active=(b===all)===shared;
       b.setAttribute('aria-pressed',String(active));
       if(active)b.className='tc-special'
     }
     return row(only,all)
   }
   function status(label){
     const msg=text(label);msg.setAttribute('role','status');return msg
   }
   async function loadShared(){
     const rev=++revision;
     const render=(...parts)=>ui.modal('街の掲示板',scope(true),...parts);
     const refresh=btn('refreshBoard','更新',loadShared);
     if(!available())return render(status('みんなのメモを利用できません。接続や閲覧権限を確認して、もう一度お試しください。'),refresh);
     render(status('みんなのメモを読み込んでいます…'));
     let items;
     try{items=await ui.board.list()}catch{}
     if(rev!==revision)return;
     if(!Array.isArray(items))return render(status('みんなのメモを読み込めませんでした。接続と閲覧権限をご確認ください。'),refresh);
     const add=btn('writeShared','みんなに書く',()=>edit(-1,true),pending);
     add.className='tc-special';
     const parts=[row(refresh,add),text('街のみんなが読めます。自分の投稿は削除できます。')];
     const posts=items.filter(p=>p&&Number.isInteger(p.hero)&&T.names[p.hero]&&typeof p.id==='string'&&p.id&&clean(p.text));
     if(!posts.length)parts.push(paper('みんなへのメモはまだありません。'));
     posts.forEach(({id,hero,text:value},i)=>{
       const item=node('article'),own=hero===s.selected,body=clean(value);
       item.append(node('b',T.names[hero]+(own?'（自分）':'')),paper(body));
       if(own)item.append(row(
         btn('copyShared'+i,'自分用に複製',()=>edit(-1,false,body),notes.length>=limit),
         btn('removeShared'+i,'削除',()=>confirmShared(body,id),pending)
       ));
       parts.push(item)
     });
     render(...parts)
   }
   function confirmShared(body,id){
     const rev=++revision,remove=id!==undefined;
     const message=status(remove?'全員の掲示板から削除されます。':'街のみんながあなたのキャラ名と投稿を読めるようになります。個人情報は書かないでください。');
     const back=btn('cancel','戻る',remove?loadShared:()=>edit(-1,true,body));
     const go=btn('confirmShared',remove?'削除する':'みんなに投稿する',async()=>{
       if(pending||!available()){
         message.textContent=pending?'処理中です。少し待ってください。':'共有の利用権限や接続をご確認ください。';return
       }
       pending=go.disabled=back.disabled=true;
       message.textContent=remove?'削除中…':'投稿中…';
       let ok=false;
       try{ok=(remove?await ui.board.remove(id):await ui.board.post(body))===true}catch{}
       pending=false;
       if(revision!==rev)return;
       if(ok)return loadShared();
       go.disabled=back.disabled=false;
       message.textContent=(remove?'削除':'投稿')+'できませんでした。接続や権限を確認して、掲示板を更新してください。'
     });
     go.className='tc-special';
     ui.modal(remove?'投稿を削除しますか？':'みんなに公開しますか？',paper(body),message,row(back,go))
   }
   function paper(value){
     return node('div',value,{whiteSpace:'pre-wrap',overflowWrap:'anywhere',font:'650 16px/1.6 system-ui,sans-serif',
       padding:'10px',borderRadius:'4px',marginTop:'6px',color:'#402f23',
       background:'repeating-linear-gradient(#fff1c6 0 24px,#dfcca0 24px 25px)'})
   }
   function board(){
     revision++;
     const add=btn('write','メモを書く',()=>edit(-1),notes.length>=limit);add.className='tc-special';
     const parts=[scope(false),row(node('b','自分のメモ　'+notes.length+' / '+limit),add),
       text('この端末の街に保存します。好きな1件を街の画面に固定できます。')];
     if(!notes.length)parts.push(paper('まだメモはありません。\n「メモを書く」から始めよう。'));
     const pinned=notes.indexOf(h.pin);
     const order=notes.map((_,i)=>i);
     if(pinned>=0){order.splice(pinned,1);order.unshift(pinned)}
     for(const i of order){
       const fixed=i===pinned,old=notes[i];
       const pin=btn('pin'+i,fixed?'固定を外す':'街に固定',()=>{
         h.pin=fixed?'':old;persist(fixed?'固定を外しました':'街に固定しました');board()
       });
       pin.setAttribute('aria-pressed',String(fixed));
       if(fixed)pin.className='tc-special';
       const item=node('article');
       item.append(paper(old),row(pin,btn('edit'+i,'編集',()=>edit(i)),btn('remove'+i,'削除',()=>{
         revision++;
         ui.modal('このメモを削除しますか？',paper(old),row(btn('cancel','戻る',board),
           btn('confirmRemove','削除する',()=>{
             if(notes[i]!==old)return;
             if(fixed)h.pin='';
             notes.splice(i,1);persist('削除しました');board()
           })))
       })));
       parts.push(item)
     }
     ui.modal('街の掲示板',...parts)
   }
   function edit(i,shared=false,initial=''){
     revision++;
     const field=node('textarea','',{display:'block',width:'100%',minHeight:'145px',boxSizing:'border-box',
       marginTop:'8px',padding:'10px',borderRadius:'6px',background:'#fff1c6',color:'#402f23',
       font:'500 16px/1.55 system-ui,sans-serif',resize:'vertical',touchAction:'auto',userSelect:'text',webkitUserSelect:'text'});
     field.setAttribute('aria-label','メモの内容');field.autocomplete='off';
     field.maxLength=capacity;field.spellcheck=false;field.value=i<0?initial:notes[i];
     field.placeholder='忘れたくないことを書いてね';
     const tip=text('');tip.setAttribute('role','status');
     const save=btn('saveNote',shared?'投稿を確認':'保存する',()=>{
       const v=clean(field.value);
       if(!v)return;
       if(shared)return confirmShared(v);
       if(i<0&&notes.length>=limit)return;
       if(notes.some((n,j)=>j!==i&&n===v)){tip.textContent='同じ内容のメモがあります。';return}
       if(i<0)notes.unshift(v);
       else {if(h.pin===notes[i])h.pin=v;notes[i]=v}
       persist('メモを保存しました');board()
     });
     save.className='tc-special';
     const starting=field.value;
     const leaveEditor=()=>{
       if(field.value!==starting&&typeof w.confirm==='function'&&!w.confirm('編集中のメモを保存せずに戻りますか？'))return;
       (shared?loadShared:board)()
     };
     field.oninput=()=>{
       if(field.dataset)field.dataset.editing=String(field.value!==starting);
       save.disabled=!clean(field.value);
       tip.textContent=field.value.length+' / '+capacity+' 文字'
     };
     field.oninput();
     ui.modal(shared?'みんなへのメモ':i<0?'新しいメモ':'メモの編集',
       text(shared?'みんなが見られます。個人情報は書かないでください。':'自分だけが見られます。この端末に保存します。'),
       field,tip,row(btn('cancel','戻る',leaveEditor),save));
     field.focus?.({preventScroll:true})
   }
   return {open(kind){
     if(kind==='room')renderRoom();
     else if(kind==='board')board();
     else if(kind==='daily')income()
   },tick,cancel(){revision++}}
 }
 w.TNHouse=Object.freeze({create})
})(window);
