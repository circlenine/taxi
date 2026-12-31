// The garden is the dashboard. The album shares the same mount, save and RAF.
(function(w){
 'use strict';
 const vehicles=['crown-kankyo-go','crown-milights','crown-milights','625-osaka','jpn-milights','jpn-milights'];
 const drivers=['dai','shun','kai','ana','jin','pon'];
 const fmt=n=>String(n).padStart(2,'0');
 const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
 function create({s,canvas,screen,panel,top,expand,node,button,write,picture,save,settle,award,chime,play,routes,wide,canAct}){
   const G=w.TNGarden,art=w.TNTownArt,mini=w.TNMinis;
   const g=s.garden,me=s.selected,hero=s.people[me],draw=G.scene();
   let active=true,section=0,detail=-1,scroll=0;
   let ms=0,location='city',note='',until=0,signature='',actionAt=0;
   const view={x:cap(hero.x,19,365),to:0,dir:hero.dir,target:null,walkStart:-3000,effects:[]};
   const album=node('div','album'),grid=node('div','pages');
   album.hidden=true;grid.tabIndex=0;
   const title=node('div','g-title','みんなの箱庭');
   const go=button('visit','街で遊ぶ',()=>play('home'));
   go.className='tc-visit';
   const strip=node('div','harvest');
   const prompt=node('span');prompt.setAttribute('role','status');
   const counters=node('div','album-tabs'),summary=node('div','album-goal');
   const collect=button('pickAll','まとめて収穫',()=>use([0,1,2,3,4],false));
   collect.className='tc-collect';
   const tip=node('div','instructions');
   const action=node('div','album-action');action.append(tip,collect);
   const home=node('div','album-home');
   const thumb=(id,n=1)=>picture(56*n,48*n,c=>mini.draw(c,id,28*n,48*n,n));
   function portrait(i){
     const slot=node('div','cameo');
     slot.append(picture(22,22,c=>art.icon(c,i,0,0,1,s.people[i]||{})));
     const id=drivers[i];
     if(!id)return slot;
     // Account-local portrait if present. Neither the image nor its URL
     // enters a save, broadcast, network POST, or global image cache.
     let url='';
     try{if(w.TNTrack?.activeDriver?.()===id)url=w.TNTrack.portrait(id,true)}catch{}
     if(!url&&id!=='kai'&&typeof w.sayFaceSrc==='function')url=w.sayFaceSrc(id,true);
     if(url){
       const img=node('img');img.alt='';img.onload=()=>slot.replaceChildren(img);img.src=url
     }
     return slot
   }
   const prize=node('img','prize');prize.hidden=true;prize.alt='';
   strip.append(portrait(me),prize,prompt);
   screen.append(strip);top.append(title,go);
   home.append(counters,summary,grid);album.append(action,home);panel.append(album);
   const cats=['タクシー','仲間','さかな','街めぐり'];
   const books=[g.counts,s.book,s.fish,g.stamps];
   const nav=cats.map((label,i)=>{
     const b=button('album'+i,'',()=>{
       if(!active||!wide())return;
       section=i;detail=-1;scroll=0;render()
     });
     counters.append(b);return b
   });
   function stampCard(id){
     const place=G.spots[id],name=routes[place],found=g.stamps[id];
     const b=button('stamp-'+place,'',()=>play(place,true));
     b.className='tc-postmark';
     b.setAttribute('aria-label',name+(found?' スタンプ取得済み':' 未訪問')+'、ここへ移動');
     b.toggleAttribute('data-visited',found);
     const icon=picture(44,44,c=>w.TNTownMap.icon(c,place,4,4,4));
     const seal=node('div','seal');seal.append(icon);
     b.append(seal,node('span','',name),node('small','',found?'✓ 訪問済み':'行ってみる ›'));
     return b
   }
   function card(id){
     const found=books[section][id],cab=section===0;
     const label=cab?G.names[id]:section===1?w.TNWild.roster[id]:w.TNFishing.species[id];
     const b=button('show-'+section+'-'+id,'',()=>{
       if(!active||!wide())return;
       scroll=grid.scrollTop;detail=id;render()
     });
     const image=node('div','specimen');
     if(cab)image.append(thumb(id));
     else image.append(picture(48,42,c=>{
       if(section===1)w.TNWild.sprite(c,{id,rare:!!(found&2)},24,36,1,0,1);
       else w.TNFishing.sprite(c,id,24,21,1,0)
     }));
     const serial=node('small','no',cab&&id===g.star?'★':'No.'+fmt(id+1));
     const quantity=node('small','quantity',!found?'':cab?'×'+found:section===2?found+'cm':found&2?'★':'');
     b.toggleAttribute('data-missing',!found);b.toggleAttribute('data-favorite',cab&&id===g.star);
     b.append(serial,image,node('span','spec-name',found?label:'？？？'),quantity);
     b.setAttribute('aria-label',cats[section]+' '+(id+1)+' '+(found?label:'未発見、ヒントを見る'));
     return b
   }
   function showcase(id){
     const found=books[section][id],cab=section===0;
     const name=cab?G.names[id]:section===1?w.TNWild.roster[id]:w.TNFishing.species[id];
     const entry=node('div','entry');
     const back=button('album-back','‹ 一覧へ',()=>{
       detail=-1;render();grid.querySelector?.('[data-act="show-'+section+'-'+id+'"]')?.focus?.({preventScroll:true})
     });
     const image=card(id);image.disabled=true;image.removeAttribute?.('data-act');
     const info=node('div','description');
     const first=node('div','entry-title');
     first.append(back,node('strong','','No.'+fmt(id+1)+'　'+(found?name:'未発見')));
     const display=node('div','exhibit');
     display.append(image,info);entry.append(first,display);
     if(!found){
       const need=id===23?24:id>=21?12:id>=18?5:0;
       const clue=section===1?(id>=6?'草むらで違う仲間と合体しよう。':'草むらでほたる玉を使おう。'):
         section===2?'釣り場で投げる距離を変えてみよう。':
         need>G.total(g)?'あと'+(need-G.total(g))+'台収穫すると、次の芽から登場するよ。':
         id<6?'街の仲間の愛車。どの鉢からも育つよ。':
         id<12?'おやつや動物の車。どの鉢からも育つよ。':
         id<18?'名所の近くで出やすいよ。どこでも収穫できます。':'右端の鉢にも注目。光ったら収穫しよう。';
       info.append(node('strong','','見つけるヒント'),node('p','',clue))
     }else if(cab){
       const fav=g.star===id;
       info.append(node('strong','',G.families[Math.floor(id/6)]+'　×'+found));
       if(id<6){
         const garage=node('div','garage-card');
         const model=['クラウン','クラウン','クラウン','シエンタ','JPN TAXI','JPN TAXI'][id];
         garage.append(portrait(id),node('span','',model+'  '+G.plates[id]));
         info.append(garage);
         if(typeof w.driveAsset_==='function'){
           const car=node('img','real-car');car.alt=name+'の'+model;
           car.onerror=()=>car.remove();
           car.src=w.driveAsset_('car-'+vehicles[id]);info.append(car)
         }
       }else{
         const stories=['あつあつの舟盛り。ソースの香りを道しるべに。','桜の花びらを一枚ずつ、春の通りへ。','しゅわっと弾ける泡とさくらんぼを乗せて。','始発前の一杯を街角の喫茶店から。','信号を待つ間も、しっぽは止まらない。','日なたでのんびり、夕方からが本番。','一周するたびに窓の色が変わる。','道頓堀の看板から、今夜は横歩きで。','屋根のてっぺんが新世界の目印。','金のしゃちほこを乗せた小さな天守閣。','大きな水槽を飛び出して港をひと回り。','水面に橋のあかりが映るころ出発。','満月の晩、行灯の影に長い耳。','空の端がオレンジ色になる頃のお迎え。','願いごとをひとつ、後部座席にどうぞ。','雨が上がると七色の光が走り出す。','街のあちこちで集めた光の冠。','水の都を見守る小さな守り神。'];
         info.append(node('p','',stories[id-6]))
       }
       const choose=button('favorite',fav?'飾るのをやめる':'箱庭に飾る',()=>{
         if(!active||detail!==id||section!==0)return;
         g.star=fav?-1:id;save();flash(fav?'飾りを外しました':name+'を飾ったよ！');render()
       });
       choose.setAttribute('aria-pressed',String(fav));info.append(choose)
     }else info.append(node('strong','',section===1?(found&2?'★ 色違い発見':'仲間に登録済み'):'最長 '+found+' cm'),
       node('p','',section===1?'仲間は草むらで出会えます。':'釣り上げた自己ベストを記録します。'));
     return entry
   }
   function render(){
     const rows=books[section];
     nav.forEach((b,i)=>{
       b.setAttribute('aria-pressed',String(section===i));
       b.replaceChildren(node('b','',cats[i]),node('small','',books[i].filter(Boolean).length+' / '+books[i].length))
     });
     const collected=rows.filter(Boolean).length;
     summary.replaceChildren();
     const line=node('span','');
     if(section===0){
       const n=G.total(g),goal=[5,12,24].find(v=>v>n);
       line.textContent=goal?'累計 '+n+'台　あと'+(goal-n)+'台で新しい車が登場':collected===24?'全24種コンプリート！':'各シリーズをそろえると ＋30枚';
       summary.append(line,node('b','wallet',s.coins.toLocaleString('ja-JP')+' 枚'));
     }else if(section===3){
       line.textContent=collected===rows.length?'街めぐり達成！ 全スタンプを集めました':'行き先をタップしてスタンプを集めよう';
       summary.append(line)
     }else{
       line.textContent=section===1?'ほたる玉で仲間を集めよう':'大物を釣って記録を更新しよう';
       summary.append(line,button('hunt',section===1?'草むらへ':'釣り場へ',()=>play(section===1?'grass':'pier')))
     }
     grid.replaceChildren();grid.setAttribute('aria-label',cats[section]+'図鑑');
     if(detail>=0)grid.append(showcase(detail));
     else{
       const sets=section?[rows.map((_,i)=>i)]:G.groups;
       sets.forEach((ids,j)=>{
         if(!section)grid.append(node('h3','',G.families[j]+'　'+ids.filter(i=>rows[i]).length+' / 6'+(G.completed(g,j)?'　✓ 達成':'')));
         const items=node('div','trays');
         for(const id of ids)items.append(section===3?stampCard(id):card(id));
         grid.append(items)
       })
     }
     grid.scrollTop=detail>=0?0:scroll
   }
   function flash(msg){prize.hidden=true;note=msg;until=Date.now()+2400}
   function refresh(now){
     const wait=g.beds.map(b=>G.left(b,now)),n=wait.filter(x=>!x).length;
     const canWater=g.beds.some((b,i)=>wait[i]&&!b.water);
     if(now>=until&&!prize.hidden)prize.hidden=true;
     const message=now<until?note:n?'光る車をタップで収穫！　道で移動':canWater?'水滴をタップで残り時間が半分に！':'次の収穫まで '+G.countdown(Math.min(...wait))+'　道をタップで移動';
     const seen=G.known(g);
     const text=wide()?'閉じる':'図鑑 '+seen+'/24';
     const key=[text,message,n,canWater,Math.min(...wait)].join('.');
     if(signature===key)return;
     signature=key;
     write(prompt,message);write(expand.children[1],text);
     expand.setAttribute('aria-label',wide()?'図鑑を閉じる':'図鑑を開く　タクシー'+seen+'／24');
     write(tip,n?'車を横になぞって連続収穫':'閉じている間も育ちます');
     collect.disabled=!n&&!canWater;
     write(collect,n?'まとめて収穫 '+n+'台':canWater?'まとめて水やり':'あと '+G.countdown(Math.min(...wait)));
     canvas.setAttribute('aria-label',message+'。地面で移動。矢印で歩く、決定で収穫か水やり。')
   }
   function use(ids,waterOne=true){
     if(!active||!canAct())return;
     const now=Date.now(),taken=G.gather(g,ids,now,location);
     if(taken.length){
       const {id,first}=taken[0],reward=taken.reduce((v,t)=>v+t.coins,0);
       const finished=taken.find(t=>t.complete);
       const n=taken.filter(t=>t.first).length;
       const msg=finished?G.families[Math.floor(finished.id/6)]+'制覇！':
        taken.length>1?taken.length+'台収穫！'+(n?' 新種'+n+'台':''):(first?'初収穫！ ':'')+G.names[id];
       flash(msg+'　＋'+reward+'枚');
       const model=taken.find(t=>t.id<6&&t.first);
       if(model&&typeof w.driveAsset_==='function'){
         prize.onerror=()=>{prize.hidden=true};
         prize.src=w.driveAsset_('car-'+vehicles[model.id]);prize.hidden=false
       }
       view.effects.push(...taken.map(t=>({...t,at:ms})));
       award('harvest',taken.length,2*taken.length,reward);chime(523,659,784,1047);
       if(wide()){
         if(detail<0)scroll=grid.scrollTop;
         render()
       }
     }else if(waterOne||ids.length>1){
       const wet=ids.filter(i=>G.water(g,i,now));
       view.effects.push(...wet.map(i=>({i,at:ms})));
       const n=Math.min(...ids.map(i=>G.left(g.beds[i],now)));
       flash((wet.length?'水やり完了！':'水やり済み')+'　あと'+G.countdown(n));
       if(wet.length){save();chime(494,740)}
     }
     refresh(now)
   }
   function move(x){
     if(!active||!canAct())return;
     view.target=view.to=cap(x,19,365);view.walkStart=ms;
     actionAt=ms;s.auto=false;
     if(!hero.action&&!hero.service){hero.goal=hero.destination=null;hero.walking=false}
   }
   function input(x,y){
     if(!active||!canAct())return;
     const i=G.hit(x,y);
     move(i<0?x:G.center(i));
     if(i>=0)use([i]);
     else flash('ここへ移動！　車で収穫、芽で水やり')
   }
   function swipe(from,to){
     if(!active||!canAct())return;
     const ids=[];
     for(let i=Math.min(from,to);i<=Math.max(from,to);i++)ids.push(i);
     move(G.center(to));use(ids,false)
   }
   function keyboard(key){
     if(key.startsWith('Arrow'))move(view.x+(['ArrowLeft','ArrowUp'].includes(key)?-55:55));
     else use([0,1,2,3,4],false)
   }
   function update(c,dt,now,hour,district){
     ms+=dt*1000;location=district;
     view.effects=view.effects.filter(f=>ms-f.at<760);
     const moving=view.target!==null;
     if(moving){
       const distance=view.target-view.x;
       view.dir=Math.sign(distance)||view.dir;
       view.x+=cap(distance,-dt*215,dt*215);
       if(Math.abs(view.target-view.x)<.5)view.target=null
     }else if(s.auto&&ms-actionAt>6000){
       view.target=view.x<190?308:75;actionAt=ms
     }
     if(!hero.service&&!hero.action){
       hero.x=view.x;hero.y=180;hero.dir=view.dir;hero.walking=view.target!==null;
       if(moving&&!hero.walking&&!s.auto)settle()
     }
     draw(c,s,g,view,ms,now,hour,district);refresh(now)
   }
   function show(on){
     if(on!==active){
       view.target=null;hero.walking=false;
       if(on){
         view.x=cap(hero.x,19,365);view.dir=hero.dir;
         if(!hero.service&&!hero.action)hero.goal=hero.destination=null
       }
     }
     active=on;
     panel.toggleAttribute('data-garden',active);
     title.hidden=go.hidden=album.hidden=!(on&&wide());strip.hidden=!on;
     album.inert=!active;
     if(active){
       signature='';refresh(Date.now());
       if(wide()){detail=-1;scroll=0;render()}
     }else canvas.setAttribute('aria-label','行き先や人物をタップして移動')
   }
   show(true);
   return {get active(){return active},show,update,input,keyboard,move,swipe,
     isBed:G.hit,flash,block:on=>{album.inert=on||!active}}
 }
 w.TNAlbum=Object.freeze({create})
})(window);
