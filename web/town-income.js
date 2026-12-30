// Only the already loaded records for the signed-in driver are read. No I/O.
// The wallet contains game coins, a coarse cursor and opaque receipt tokens.
// Sales, ride details, account IDs and registered times stay out of game saves.
(function(w){
 'use strict';
 const DAY=86400000, STALE=300000, LIMIT=3072, LIMIT_COINS=100000000;
 const business=ms=>new Date(ms-7*3600000).toISOString().slice(0,10); // UTC +9, starts at 16:00
 const isDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&
   Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const number=n=>n.toLocaleString('ja-JP');
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=LIMIT_COINS;
 function load(raw){
   if(!raw||raw.v!==1||!Number.isInteger(raw.gate)||raw.gate<0||raw.gate>100000||
      !Array.isArray(raw.used)||raw.used.length>LIMIT||
      !raw.used.every(k=>typeof k==='string'&&/^\??[a-f0-9]{32}$/.test(k)))return null;
   const log=Array.isArray(raw.log)?raw.log.filter(a=>Array.isArray(a)&&a.length===3&&a.every(valid)).slice(0,5).map(a=>a.slice()):[];
   return {v:1,gate:raw.gate,used:raw.used.slice(),log,total:valid(raw.total)?raw.total:0}
 }
 // app.js uses script-scoped lexical bindings, not window properties.
 function source(){
   try{
     if(typeof ME==='undefined'||!ME?.user?.id)return null;
     return {uid:ME.user.id,ms:typeof lastRideLoad==='number'?lastRideLoad:0,
       failed:typeof rideLoadFailed==='undefined'||!!rideLoadFailed,
       list:typeof records!=='undefined'&&Array.isArray(records)?records:null}
   }catch{return null}
 }
 function scan(src){
   const unique=new Map(),days=new Map();
   let invalid=false;
   for(const r of src.list){
     if(r?.user_id!==src.uid)continue;
     if(!(typeof r.id==='string'&&r.id.trim()||Number.isSafeInteger(r.id))){invalid=true;continue}
     const id=String(r.id),date=isDate(r.date)?r.date:null;
     const made=typeof r.made==='string'?Date.parse(r.made):NaN;
     const day=Number.isFinite(made)&&made>=0&&made<=src.ms+STALE?Math.floor(made/DAY):null;
     const fare=Number.isSafeInteger(r.fare)&&r.fare>=0?r.fare:null;
     const old=unique.get(id);
     if(!old)unique.set(id,{id,date,day,fare});
     else {
       // Paged loads can overlap. Never count a row twice, or guess disputed amounts.
       if(date&&old.date&&old.date!==date)old.conflict=true;
       if(fare!=null&&old.fare!=null&&old.fare!==fare)old.conflict=true;
       old.date??=date;old.day??=day;old.fare??=fare
     }
   }
   for(const item of unique.values()){
     if(item.conflict){invalid=true;item.fare=null}
     if(item.day==null||!item.date)invalid=true;
     if(!item.date)continue;
     const entry=days.get(item.date)||{n:0,sum:0,missing:0};
     entry.n++;
     if(item.fare==null)entry.missing++;else entry.sum+=item.fare;
     days.set(item.date,entry)
   }
   return {rows:[...unique.values()],days,invalid}
 }
 async function token(uid,id){
   const data=new TextEncoder().encode(JSON.stringify(['town-reward-v1',uid,id]));
   const bytes=await w.crypto.subtle.digest('SHA-256',data);
   return Array.from(new Uint8Array(bytes,0,16),b=>b.toString(16).padStart(2,'0')).join('')
 }
 const message=([n,later,coins])=>[n?'新規 '+n+'件':'',later?'金額確定 '+later+'件':'','＋'+number(coins)+'枚'].filter(Boolean).join('　');
 function create(s,ui){
   let owner=source()?.uid,view,previous,stats,error='',job=0,current=null;
   s.income=load(s.income);
   const alive=()=>!ui.alive||ui.alive();
   function active(){
     const src=alive()?source():null;
     if(src&&!owner)owner=src.uid;
     return src&&src.uid===owner?src:null
   }
   const fresh=(src,now)=>!!(src?.list&&src.ms>0&&!src.failed&&now-src.ms<=STALE&&src.ms-now<=STALE);
   const same=(a,b)=>!!a&&!!b&&a.list===b.list&&a.ms===b.ms&&a.uid===b.uid&&a.failed===b.failed;
   async function settle(src,rows,rev){
     const base=s.income;
     const used=new Map((base?.used||[]).map(k=>[k.replace(/^\?/,''),k.startsWith('?')]));
     const waiting=base?.used.some(k=>k.startsWith('?'));
     // Retain the current and prior registration day for delayed commits and
     // ties. The gate can only advance, even when the newest record disappears.
     let top=0;
     for(const r of rows)if(r.day!=null)top=Math.max(top,r.day);
     const gate=Math.max(base?.gate||0,top?top-1:(base?.gate??Math.floor(src.ms/DAY)-1));
     let count=0,late=0,coins=0;
     const candidates=rows.filter(r=>waiting||r.day==null||r.day>=(base?.gate??gate));
     if(!base&&candidates.length<LIMIT){
       // Also remember recent historical IDs in case a deleted record is
       // reinserted with a different registration timestamp.
       const older=rows.filter(r=>r.day!=null&&r.day<gate).sort((a,b)=>b.day-a.day);
       candidates.unshift(...older.slice(0,LIMIT-candidates.length).reverse())
     }
     const keep=new Set();
     for(let i=0;i<candidates.length;i+=64){
       if(rev!==job||!same(src,active())||base!==s.income)return;
       const batch=candidates.slice(i,i+64);
       const keys=await Promise.all(batch.map(r=>token(src.uid,r.id)));
       batch.forEach((r,k)=>{
         const key=keys[k],bonus=r.fare==null?0:Math.min(50,Math.floor(r.fare/1000));
         if(r.day>=gate)keep.add(key);
         if(used.has(key)){
           if(used.get(key)&&r.fare!=null){
             used.set(key,false);coins+=bonus;if(bonus)late++
           }
           return
         }
         if(!base){used.set(key,false);return}
         if(r.day==null||!r.date||r.day<base.gate)return;
         used.set(key,r.fare==null);
         count++;coins+=10+bonus
       })
     }
     if(rev!==job||!same(src,active())||base!==s.income)return;
     // Bound cloud state. Never drop receipts inside the replay window or
     // awaiting their first confirmed fare. Fail closed if no room remains.
     if(used.size>LIMIT)for(const [k,pending] of used){
       if(!pending&&!keep.has(k))used.delete(k);
       if(used.size<=LIMIT)break
     }
     if(used.size>LIMIT||!valid(s.coins+coins))throw Error();
     const progress={v:1,gate,used:Array.from(used,([k,p])=>(p?'?':'')+k),log:base?.log.slice()||[],total:(base?.total||0)+coins};
     if(coins){progress.log.unshift([count,late,coins]);progress.log.length=Math.min(5,progress.log.length)}
     if(base&&JSON.stringify(base)===JSON.stringify(progress))return;
     s.coins+=coins;s.income=progress;
     ui.persist(coins?'乗務ボーナス　'+message(progress.log[0]):undefined)
   }
   function paint(now){
     if(!view)return;
     const src=active(),confirmed=src?.ms>0&&src.list&&same(previous,src)&&stats;
     const stale=!fresh(src,now),today=business(now),h=s.income;
     const set=(el,v)=>{if(el.textContent!==v)el.textContent=v};
     const fmt=date=>{
       const value=stats.days.get(date)||{n:0,sum:0,missing:0};
       const amount=value.missing&&value.missing===value.n?'金額未確定':'¥'+number(value.sum);
       return date.slice(5).replace('-','/')+'　'+value.n+'件　'+amount+(value.missing?'（未確定 '+value.missing+'件）':'')
     };
     const dates=confirmed?[...stats.days.keys()].filter(d=>d<today).sort().reverse().slice(0,6):[];
     const warning=!confirmed?'乗務記録を確認できません。':
       src.failed?'更新に失敗。前回の表示は参考値です。':
       stale?'更新から5分以上経過。表示は参考値です。':
       stats.invalid?'未確認の記録があります。表示は参考値です。':
       [...stats.days.values()].some(a=>a.missing)?'金額が未確定の分は売上から除外しています。':'';
     const stamp=confirmed?new Date(src.ms+9*3600000).toISOString().slice(11,16)+' 確認　':'';
     set(view.title,'今日の売上　'+(confirmed?fmt(today):'確認待ち'));
     set(view.status,stamp+(error||warning||'16時切替・LINE登録分も含む'));
     set(view.recent,dates.length?'直近の営業日\n'+dates.map(fmt).join('\n'):'');
     set(view.total,'乗務ボーナス　累計 '+number(h?.total||0)+'枚');
     set(view.log,h?.log.length?h.log.map(message).join('\n'):h?'これからの新規登録が対象です。':'初回の記録を確認中です。')
   }
   function refresh(now=Date.now()){
     const src=active();
     if(!same(src,previous)){
       job++;current=null;error='';
       previous=src;stats=src?.list&&src.ms>0?scan(src):null
     }
     if(stats&&fresh(src,now)&&!current){
       const rev=job;
       current=settle(src,stats.rows,rev).catch(()=>{
         if(rev===job)error='ボーナスを保留中。次の記録更新で再確認します。'
       }).finally(()=>{if(rev===job)paint(now)})
     }
     paint(now);return current
   }
   function open(){
     if(!alive())return;
     function label(css){
       const el=ui.text('');
       el.style.cssText='white-space:pre-line;font-variant-numeric:tabular-nums;'+css;
       return el
     }
     view={title:label('color:#94ffcf;background:#0b292c;border-radius:8px;padding:10px'),
       status:label('font-size:12px;color:#f4d6a1'),recent:label('font-size:13px;line-height:1.7'),
       total:label('color:#ffdd86;border-top:1px solid #526178;padding-top:9px'),
       log:label('font-size:13px')};
     const note=label('font-size:12px;color:#acbdcc');
     note.textContent='日本時間16時切替。初回の確認後、LINEを含む新規登録で1件10枚。さらに1,000円ごとに1枚（最大50枚）を初回の金額確定時に加算します。';
     ui.modal('乗務と街のコイン',view.title,view.status,view.recent,view.total,view.log,note);
     return refresh()
   }
   return Object.freeze({open,refresh})
 }
 w.TNIncome=Object.freeze({create,clean:load});
})(window);
