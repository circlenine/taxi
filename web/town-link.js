// Game-only connection. The server derives the seat from the signed-in account.
// A member-only frame contains only game coordinates, cosmetic indices and inputs.
(function(w){
 'use strict';
 const int=(a,lo,hi)=>Number.isInteger(a)&&a>=lo&&a<=hi;
 const id=()=>Math.floor(Math.random()*2147483646)+1;
 const areas=['home','hall','grass','garage','casino','room','away'];
 const get=k=>{try{return JSON.parse(w.localStorage.getItem(k))}catch{return null}};
 const put=(k,v)=>{try{w.localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 // Pick fields explicitly, including the nested room: private bulletin entries
 // stay on this device. Views, financial amounts and user IDs are never saved.
 function safeSave(data){
   const {room,vehicle,owned,paid,turns,seconds,claimed}=data.house||{};
   const {selected,mess,auto,style,closet,shadow,xp,coins,best,fish,book,buddy,daily,lures,charm,voice,people}=data;
   const income=w.TNIncome.clean(data.income);
   return {selected,mess,garden:data.garden&&w.TNGarden?.restore(data.garden,Date.now(),selected),street:w.TNStreet?.clean(data.street),cleanTime:w.TNTown.cleanSeconds(data.cleanTime),auto,style,closet,shadow,income,xp,coins,best,fish,book,buddy,daily,lures,charm,voice,
     people:Array.isArray(people)?people.map(({x,y,food,water,toilet})=>({x,y,food,water,toilet})):[],
     house:{room,vehicle,owned,paid,turns,seconds,claimed}}
 }
 function decode(p){
   if(!p||!int(p.x,0,384)||!int(p.y,0,216)||!int(p.seq,1,1e10)||!int(p.session,1,2147483647)||!areas.includes(p.area))return null;
   const signal=q=>Array.isArray(q)&&q.length===2&&int(q[0],0,17)&&int(q[1],1,2147483647)?q.slice():null;
   const ticket=typeof p.ticket==='string'&&/^[0-9a-f]{16}$/.test(p.ticket)?p.ticket:'';
   const reply=typeof p.reply==='string'&&/^[jype][0-9a-f]{16}$/.test(p.reply)?p.reply:'';
   const moves=Array.isArray(p.moves)&&p.moves.length<=15?p.moves:null;
   const game=!!(ticket&&moves&&int(p.table,0,2)&&(p.target===-1&&p.reply===''||int(p.target,0,17)&&reply));
   return {x:p.x,y:p.y,dir:p.dir===-1?-1:1,walk:p.walk===true,auto:p.auto!==false,area:p.area,
     vehicle:int(p.vehicle,0,4)?p.vehicle:0,level:int(p.level,1,9999)?p.level:1,
     style:w.TNSalon.clean(p.style),zombie:p.zombie===true,injury:int(p.injury,0,3)?p.injury:0,
     trap:int(p.trap,1,2147483647)?p.trap:0,pardon:signal(p.pardon),wave:signal(p.wave),
     table:game?p.table:-1,target:game?p.target:-1,ticket:game?ticket:'',reply:game?reply:'',
     moves:game?moves:[],seq:p.seq,session:p.session}
 }
 function connect(client,call,entry,store,current){
   const me=entry.hero,peers=Object.create(null),seen={},signals={};
   let subscription,active=false,subscribed=false,seq=0,session=id(),lastFrame='',lastAt=0,pollAt=0,sending=false,polling=false,
     pending=null,writing=false,savedAt=0,conflict=false,delay=0,wave=null,pardon=null,trap=0,failed=false,lastGood=0,
     generation=0,reconnectAt=0,serial=0,urgent=false,receipt='',waveUntil=0,pardonUntil=0;
   let revision=entry.saved?.revision||0,known=entry.offline!==true;
   const cached=get(store),cloud=entry.saved?.progress;
   // Legacy saves without a seat were already stored under accountKey_.
   const local=cached&&(cached.owner===me||cached.owner==null)?cached:{};
   // A reload after an acknowledged-on-server but disconnected-on-device write
   // can still have newer local moves. Trust only the exact in-flight receipt.
   const ownAck=local.owner===me&&local.pending&&local.revision+1===revision&&local.receipt&&local.receipt===cloud?.checkpoint;
   const takeLocal=!cloud||ownAck||local.owner===me&&local.pending&&local.revision===revision;
   const initial=takeLocal?local:{...cloud,house:{...cloud.house,notes:local.house?.notes,pin:local.house?.pin}};
   if(local.pending&&takeLocal&&local.owner===me){
     pending=local;receipt=ownAck?'':local.receipt||''
   }
   const ready=()=>known&&current()&&!conflict;
   async function request(name,args){
     if(!ready())throw Error('unavailable');
     const result=await call(name,args);
     if(!ready())throw Error('unavailable');
     return result
   }
   const board={available:ready,list:()=>request('board'),post:text=>request('post',{text}),remove:k=>request('remove',{id:k})};
   function received(r){
     if(!active||!ready()||!r||r.hero===me||!int(r.hero,0,entry.roster.length-1))return;
     const next=decode(r.frame),prev=peers[r.hero],stamp=Date.parse(r.stamp);
     if(!next||!Number.isFinite(stamp)||stamp<=(seen[r.hero]?.stamp||0))return;
     if(prev&&prev.session===next.session&&prev.seq>=next.seq)return;
     const now=Date.now();
     // "near" includes the last 18 seconds. Do not give an old entry a new
     // lease on every poll. If the device clock is off, use the receipt time.
     const age=now-stamp;
     if(age>18000&&age<60000)return;
     seen[r.hero]={stamp,at:age>=0&&age<=18000?stamp:now};peers[r.hero]=next
   }
   function disconnect(){
     const old=subscription;subscription=null;subscribed=false;
     if(old)try{Promise.resolve(client.removeChannel(old)).catch(()=>{})}catch{}
   }
   function subscribe(){
     if(subscription||!active||!ready()||Date.now()<reconnectAt)return;
     try{
       const ch=client.channel('town-map-'+session).on('postgres_changes',
         {event:'*',schema:'public',table:'tn_city_live'},msg=>{if(subscription===ch)received(msg.new)});
       subscription=ch;
       ch.subscribe(status=>{
         if(subscription!==ch)return;
         subscribed=status==='SUBSCRIBED';pollAt=0;
         if(['CLOSED','TIMED_OUT','CHANNEL_ERROR'].includes(status)){
           reconnectAt=Date.now()+6500;disconnect()
         }
       })
     }catch{reconnectAt=Date.now()+6500;disconnect()}
   }
   function setActive(on){
     if(active===on)return;
     active=on;generation++;
     if(on){pollAt=lastAt=reconnectAt=0;subscribe();return}
     disconnect();
     if(pending)flush()
   }
   function saveLocal(data,dirty){
     if(!current())return false;
     const existing=get(store);
     // A late completion from another tab cannot overwrite this device's
     // more recent cloud revision or someone else's private memo.
     if(existing?.owner===me&&existing.revision>revision){conflict=true;return false}
     return put(store,{...data,owner:me,revision,pending:dirty,receipt})
   }
   async function reconcile(){
     const data=await call('open');
     if(!current())return false;
     const other=data.saved?.revision||0;
     if(data.hero!==me||other!==revision){
       // The first write might have committed just before the connection
       // dropped. Rejoin only our own verified checkpoint.
       if(data.hero===me&&other===revision+1&&receipt&&data.saved.progress?.checkpoint===receipt)revision=other;
       else{conflict=true;return false}
     }
     receipt='';known=true;subscribe();return true
   }
   async function flush(){
     if(!pending||!ready()||writing)return;
     writing=true;urgent=false;
     const data=pending;
     try{
       if(receipt&&!await reconcile())return;
       if(!ready())return;
       receipt=session+'-'+(++serial)+'-'+id();
       if(!saveLocal(pending,true)&&conflict)return;
       const out=await call('save',{revision,progress:{...safeSave(data),checkpoint:receipt}});
       if(!current())return;
       if(out?.revision!==revision+1){conflict=true;return}
       revision=out.revision;receipt='';
       if(pending===data)pending=null;
       savedAt=Date.now();failed=false;saveLocal(pending||data,!!pending)
     }catch{failed=true;savedAt=Date.now()}
     finally{writing=false;if((urgent||!active)&&pending&&pending!==data)flush()}
   }
   function save(data,force=false){
     if(!current())return false;
     pending=JSON.parse(JSON.stringify(data));
     const localOK=saveLocal(pending,true);
     urgent=urgent||force;
     if(force||!active||Date.now()-savedAt>=12000)flush();
     return localOK
   }
   function tick(s,match,area,dt,handlers){
     if(!active||!current())return;
     const now=Date.now(),p=s.people[me];
     if(conflict){disconnect();for(const i in peers){delete peers[i];delete s.remote[i]}return}
     if(!subscription)subscribe();
     if(now>=pollAt&&!polling){
       const at=generation;
       polling=true;pollAt=now+(subscribed?11500:1900);
       (async()=>{
         if(!known&&!await reconcile())return;
         if(at!==generation||!ready())return;
         const rows=await call('near');
         if(at!==generation||!ready())return;
         for(const r of rows)received(r);
         lastGood=Date.now()
       })().catch(()=>{if(at===generation)pollAt=Date.now()+6000}).finally(()=>{polling=false})
     }
     if(pending&&(urgent&&!failed||now-savedAt>=12000))flush();
     if(s.shadow?.trapped){if(!trap)trap=id()}else trap=0;
     for(const key of Object.keys(peers)){
       const i=Number(key),r=peers[i];
       if(now-seen[i].at>18000){delete peers[i];delete s.remote[i];continue}
       if(r.auto&&!r.trap)delete s.remote[i];
       else {
         const prev=s.remote[i],smooth=prev&&prev.area===r.area&&Math.hypot(prev.x-r.x,prev.y-r.y)<160;
         const blend=smooth?Math.min(1,dt*10):1;
         s.remote[i]={...r,x:smooth?prev.x+(r.x-prev.x)*blend:r.x,y:smooth?prev.y+(r.y-prev.y)*blend:r.y,
           walking:r.walk||!!(smooth&&Math.hypot(prev.x-r.x,prev.y-r.y)>1),below:!!r.trap}
       }
       if(r.pardon?.[0]===me&&trap&&r.pardon[1]===trap&&signals['p'+i]!==trap){
         signals['p'+i]=trap;handlers.vote(i)
       }
       if(r.wave?.[0]===me&&r.wave[1]!==signals['w'+i]){
         signals['w'+i]=r.wave[1];handlers.wave(i)
       }
     }
     if(!ready()||sending||now<delay||now-lastAt<210)return;
     if(now>=waveUntil)wave=null;
     if(now>=pardonUntil)pardon=null;
     const {table,ticket,target,reply,moves}=match.frame();
     const packet={area:areas.includes(area)?area:'away',auto:s.auto,x:s.auto?0:Math.round(p.x),y:s.auto?0:Math.round(p.y),dir:s.auto?1:p.dir,
       walk:!s.auto&&!!p.walking,vehicle:s.vehicle,level:w.TNTown.level(s),style:w.TNSalon.clean(s.style),
       zombie:p.zombie,injury:p.injury,trap,pardon,wave,table,ticket,target,reply,moves};
     const key=JSON.stringify(packet);
     if(key===lastFrame&&now-lastAt<5700)return;
     lastAt=now;sending=true;
     call('frame',{...packet,session,seq:++seq}).then(()=>{
       lastFrame=key;lastGood=Date.now()
     }).catch(()=>{delay=Date.now()+4500}).finally(()=>{sending=false})
   }
   return {me,initial,operator:entry.operator===true,peers,board,save,tick,setActive,
     available:()=>active&&ready()&&lastGood>0&&Date.now()-lastGood<19000,
     issue:()=>conflict?'別の画面で更新されました。再読込で同期':failed||!known?'端末に保存中・通信の回復を待っています':'',
     wave(i){if(peers[i]){wave=[i,id()];waveUntil=Date.now()+13000}},
     pardon(i){if(peers[i]?.trap){pardon=[i,peers[i].trap];pardonUntil=Date.now()+13000}},
     requests:()=>request('requests'),accept:key=>request('accept',{key})}
 }
 function enter(host,key,onSwitch){
   const T=w.TNTown,store=key+'/town.v1',client=typeof db==='undefined'?null:db;
   const current=()=>!dead&&typeof ME!=='undefined'&&!!ME&&owner===ME.accountSignal&&!owner?.aborted&&typeof accountKey_==='function'&&key===accountKey_('tn.slot');
   const owner=typeof ME==='undefined'?null:ME?.accountSignal;
   let dead=false,active=false,app=null,timeout,opening=false,wait=0;
   const prompt=document.createElement('div');prompt.className='tc-join';host.append(prompt);
   host.classList.add('tn-neighborhood','town-visible');
   const label=(tag,x)=>{const n=document.createElement(tag);n.textContent=x;return n};
   function action(name,run){
     const b=label('button',name);b.type='button';
     b.onclick=()=>{if(active&&current())run()};return b
   }
   async function call(action,packet={}){
     if(!current())throw Error('session');
     const control=new AbortController(),abort=()=>control.abort(),timer=setTimeout(abort,11000);
     owner?.addEventListener?.('abort',abort,{once:true});
     try{
       const {error,data}=await client.rpc('tn_city_v1',{action,packet}).abortSignal(control.signal);
       if(error||!current())throw Error('city');
       return data
     }finally{clearTimeout(timer);owner?.removeEventListener?.('abort',abort)}
   }
   function apply(pending){
     const n=label('input','');n.placeholder='街の名前（8文字まで）';n.maxLength=8;
     const state=label('p',pending?'参加申請を送りました。承認されると自動で入れます。':'ニックネームを決めて管理者に申請してください。');
     prompt.replaceChildren(label('strong','みんなの街へようこそ'),state,n,action(pending?'申請名を変更':'参加を申請',async()=>{
       const nickname=n.value.normalize('NFKC').trim();
       if(!/^[ぁ-んァ-ヶー一-龥A-Za-z0-9]{1,8}$/.test(nickname)){state.textContent='日本語か英数字を1〜8文字で入力してください。';return}
       try{if(await call('apply',{nickname})){clearTimeout(timeout);apply(true)}else state.textContent='別の名前をお試しください。'}
       catch{state.textContent='通信できません。もう一度お試しください。'}
     }),action('承認状況を確認',()=>open(true)));
     if(pending)timeout=setTimeout(()=>open(true),20000)
   }
   async function open(check=false){
     if(!current()||app||opening)return;
     clearTimeout(timeout);opening=true;
     if(!check)prompt.replaceChildren(label('strong','みんなの街'),label('p','街の記録を確認中…'));
     let entry;
     try{entry=await call('open')}
     catch{
       const cached=get(store+'.seat');
       if(cached&&current())entry={hero:cached.hero,roster:cached.roster,offline:true,saved:{revision:get(store)?.revision||0}}
     }finally{opening=false}
     if(!current())return;
     if(entry?.hero===-1)return apply(entry.applied);
     if(!entry||!Array.isArray(entry.roster)||!int(entry.roster.length,6,18)||!int(entry.hero,0,entry.roster.length-1)){
       prompt.replaceChildren(label('strong','みんなの街'),label('p','街と再接続しています。'),action('もう一度つなぐ',()=>open()));
       timeout=setTimeout(()=>open(),Math.min(60000,4000*2**Math.min(wait++,4)));return
     }
     T.names.splice(6,T.names.length,...entry.roster.slice(6).map((v,i)=>String(v||'住人'+(i+7)).slice(0,8)));
     put(store+'.seat',{hero:entry.hero,roster:entry.roster});
     const link=connect(client,call,entry,store,current);
     app=w.TNCommunity.mount(host,key,onSwitch,link);
     prompt.remove();app.update(active)
   }
   open();
   return {get town(){return app?.town??true},select(v){app?.select(v)},update(v){active=v;prompt.inert=!active;app?.update(v)},
     destroy(){clearTimeout(timeout);app?.destroy();dead=true;prompt.remove();host.classList.remove('tn-neighborhood','town-visible')}}
 }
 w.TNCityLink=Object.freeze({enter,connect,safeSave,decode})
})(window);
