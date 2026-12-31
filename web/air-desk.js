// Osaka desk. Display-only: never starts a game, GPS, audio, or a ledger request.
(function(w){
'use strict';
const H=3600000, jst=t=>new Date(t+9*H).toISOString(), clock=t=>jst(t).slice(11,16);
const day=t=>new Date(t-7*H).toISOString().slice(0,10);
const kit=[
 ['ダイスケ','4556','クラウン','大阪','dai'],['シュン','1364','クラウン','滋賀','shun'],
 ['カイト','7143','クラウン','大阪','kai'],['アナル','5689','シエンタ','三重','ana'],
 ['ジンキチ','773','JPN TAXI','広島','jin'],['ポンコツ','855','JPN TAXI','長野','pon']
];
// One line per speaker per cue. Facts stay separate from the performance.
const lines={
 later:['今日はここでイベントやで。','時間、先に見とこか。','会場からの案内や。','今日の予定、チェックやに。','開始時間、確認しとこうや。','本日の予定でございまっせ。'],
 event:['時計見てや。もうすぐやで！','あとちょっとやな。時計、合うてる？','時間や。ここからが見せ場やで。','もうそんな時間なん？ 早いなあ。','そろそろじゃ。会場も見とこうや。','時間やでんがな！ …合ってる？'],
 rain:['傘、後ろの席も見とこか。','傘の忘れ物、増えそうやな。','濡れた足元、気ぃつけてな。','ドア開ける前に、水たまり確認やに。','傘の置き忘れ、よう見とこうや。','傘あるで。骨だけやけど。'],
 cold:['暖房よし。僕の指先だけ冬や。','手ぇ冷えるなあ。あったまろか。','窓の曇り、先に取っとこか。','温いお茶、そろそろ出番やに。','足元から冷えるけぇ、ぬくうしてな。','長野の冬と勝負？ 今日は引き分けや。'],
 weather:['空模様、今のうちに見とこか。','こっちの空、こんな感じやで。','外の様子、数字で見てみよか。','車内との温度差、どうやろな。','外はこんな感じじゃ。','天気係です。髪型の予報は大荒れ。'],
 road:['ここ、予定に入ってるで。','出発前に時間も見とこか。','規制の予定や。標識も見てな。','まだ予定やで、現地で確かめてな。','ここの規制、先に見とこうや。','通れるつもりやった道こそ要確認や。'],
 hot:['この時間、前はここに動きがあったで。','過去の実績なら、ここが候補やな。','実績から読むなら、この辺や。','今の行列は分からんで。参考にな。','この時間なら、前はここじゃったよ。','穴場かどうかは、現地しだいやで。'],
 count:['ここまでの記録、数えたで。','今日のぶん、ここまでやな。','積み重ねてるな。これが今日の分や。','今日の記録、数えてみたに。','ここまでの分じゃ。ひと息入れる？','数えたで！ 指が足りるかは別の話。'],
 plus:['記録が増えたで。あっとございまぁーす！','お、新しい分が反映されたで。','よし、記録の件数が増えたな。','増えとる！ 反映されたに。','おっ、記録が増えとるね。','よっしゃ！ 記録係、出番でっせ。'],
 stand:['目印、頭に入れとこか。','乗り場の場所、ここやで。','ここ、目印ごと覚えとこか。','この乗り場、分かるかな？','場所のおさらいじゃ。','乗り場クイズ！ …先に答え言うてもうた。'],
 news:['センターから一報、届いてるで。','この話、もう見た？','日付も一緒に確認しとこか。','このお知らせ、見といてな。','センターの話題、拾ってきたけぇ。','はい、現場のポンコツからお伝えします。'],
 bio:['黒のクラウン。洗うと翌日、雨や。','琵琶湖一周？ まずは休憩しよか。','ネクタイ、真っすぐやろ？ ３回直した。','シエンタの広さ？ 夢が積めるに。','帽子は正装じゃけぇ。似合う？','長野仕込みの関西弁やでござる。'],
 gag:['このポーズで腰いわしたん、内緒やで。','ええ人生でした…まだ休憩中やけど。','決まった。今の、誰も見てへんの？','※◆§▲＠◇＃ …お腹鳴っただけやに。','やんね？ やんね？ 今の決まったよね？','なんでやねんずら。…どこで混ざった？']
};
const quips=[
 ['忍法、領収書の紙切れ！','犯人は…後部座席の片手袋や！','決め手は、この結び目や。','傘、小さない？ 気のせい？','次の一曲、メーターの音じゃ。','伝説の行灯、手に入れたで！'],
 ['声量だけなら満車やで！','時計見たら、まだ１分しか経ってへん。','風、もうちょい右から頼むわ。','麺が伸びる。話はそれからや。','左右どっちも、わしの決め角度じゃ。','指でハート。手袋で見えへんやん。'],
 ['敬礼！ 洗車したての愛車に。','あれ、めっちゃ遠い。逆やった。','花言葉は、釣り銭あります。','これ、シャリ何人前なん？','地図逆じゃった。道理で海が上じゃ。','王冠より、頭に合うのは行灯やな。'],
 ['予告ホームラン。打席はどこや。','必殺、静電気。ドアで覚えた。','扇子のセンス、聞かんといて。','回しすぎて指が限界やに。','シャドー相手に判定負けじゃ。','ギターは弾けへん。顔だけ聴いて。']
];
const safe=(fn,fallback=null)=>{try{return fn()??fallback}catch{return fallback}};
const pick=(a,i)=>a?.length?a[i%a.length]:null;
const center='https://www.osaka-tc.or.jp/';
const fallback=[
 {kind:'topics',date:'2026/12/25',title:'１月の街頭指導日と指導目標を公表',url:center+'ag_guidance.html'},
 {kind:'noriba',date:'2026/12/08',title:'近鉄東花園駅の待機場に関する案内',url:center+'noriba.html'}
];
let articles=[],refreshAt=0;
let programme=[],due=0,checkAt=0;
function backup(now){
 if(now<due||safe(()=>w.TNEventMeter.available(),false))return;
 due=now+300000;
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),7000);
 fetch('/api/osaka-programme',{credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal})
   .then(r=>r.ok?r.json():null).then(x=>{
     if(!Array.isArray(x?.rows)||!(x.asOf<=Date.now()+60000&&Date.now()-x.asOf<2*H))return;
     checkAt=x.asOf;
     programme=x.rows.filter(e=>typeof e.at==='number'&&typeof e.name==='string'&&
       ['大阪城ホール','京セラドーム大阪'].includes(e.venue)&&typeof e.time==='string'&&
       /^https:\/\/www\.(?:osaka-johall\.com|kyoceradome-osaka\.jp)\//.test(e.url));
     due=now+900000
   }).catch(()=>{}).finally(()=>clearTimeout(timeout))
}
function scheduled(now){
 if(now-checkAt>=2*H||safe(()=>w.TNEventMeter.available(),false))return [];
 return programme.filter(e=>e.at>now&&jst(now).slice(0,10)===jst(e.at).slice(0,10))
}

async function refresh(now){
 backup(now);
 if(now<refreshAt)return;
 refreshAt=now+900000;
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),6500);
 try{
   const r=await fetch('/api/osaka-bulletins',{credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal});
   if(!r.ok)return;
   const data=await r.json();
   if(Array.isArray(data.rows)&&data.rows.length){
     articles=data.rows.slice(0,8);refreshAt=now+6*H
   }
 }catch{}finally{clearTimeout(timeout)}
}
function article(kind,now,index){
 const valid=x=>x?.kind===kind&&typeof x.title==='string'&&x.title.trim()&&x.url?.startsWith(center)&&
   /^20\d\d\/\d\d\/\d\d$/.test(x.date)&&now>=Date.parse(x.date.replaceAll('/','-')+'T00:00:00+09:00')&&
   now-Date.parse(x.date.replaceAll('/','-')+'T00:00:00+09:00')<45*86400000;
 return pick(articles.filter(valid),index)||fallback.find(valid)
}
function stamp(){return Math.max(lastRideLoad,safe(()=>liveRides_.checked,0))}
function count(now){
 if(typeof rideLoadFailed==='undefined'||rideLoadFailed||typeof lastRideLoad!=='number'||!lastRideLoad||
    now-stamp()>300000||now<stamp()||!Array.isArray(records))return null;
 const date=day(now);
 return {n:records.reduce((n,r)=>n+Number(r?.date===date),0),date,at:stamp()}
}
function events(now){
 const primary=safe(()=>w.TNEventMeter.current().filter(e=>e.at>now&&e.at-now<=1800000),[]);
 return primary.length?primary:scheduled(now).filter(e=>e.at-now<=1800000)
}
function hot(now){
 if(rideLoadFailed||!lastRideLoad||now<stamp()||now-stamp()>300000)return;
 const date=new Date(now), c=hotNow(date);
 const slot=hotUpcoming_(c,hotSeason(date))[0]||hotUpcoming_(c,visible())[0];
 if(!slot)return;
 const x=slot.rows.filter(x=>x.nights>=2&&x.fn>=3&&x.p).sort((a,b)=>b.fn-a.fn)[0];
 if(!x)return;
 return {kind:'hot',label:'注目候補・過去実績',title:x.p,meta:hotWindowLabel_(slot)+' ／ '+x.nights+'営業日',detail:'過去の時間帯別の集計です。現在の待機台数や需要を示すものではありません。'}
}
function make(kind,now,i,item){
 if(kind==='event'){
   if(!item||item.at<=now)return;
   const n=Math.ceil((item.at-now)/60000);
   return {kind,label:item.what+'まで '+n+'分',title:item.venue,meta:item.time+' '+item.name,detail:item.name,urgent:true,at:item.at,url:item.url}
 }
 if(kind==='later'){
   const e=pick(scheduled(now).filter(e=>e.at-now>1800000),i);
   if(e)return {kind,label:'本日の予定 ／ '+e.time+e.what,title:e.venue,meta:e.name,url:e.url}
 }
 if(kind==='warn'){
   const x=warnNow.filter(x=>x.at<=now&&now-x.at<24*H).sort((a,b)=>b.rank-a.rank)[0];
   if(x)return {kind,label:'大阪市・気象情報',title:x.name,meta:clock(x.at)+' 発表',line:'詳しくは下の気象情報を見てな。',urgent:true};
 }
 if(kind==='weather'&&bnWx&&Number.isFinite(bnWx.temp)&&recentWeather(bnWx.observedAt)){
   const rain=bnRainLine_(bnWx),area=bnWx.source||'気温';
   return {kind,label:area,title:Math.round(bnWx.temp)+'℃',meta:clock(bnWx.observedAt)+'　'+(rain||'気温更新'),cue:bnWx.rainNow||bnWx.rainFrom?'rain':bnWx.temp<8?'cold':'weather',detail:rain}
 }
 if(kind==='road'){
   const roads=w.TNRoad51,soon=roads.upcoming(now),active=roads.active(now);
   const x=pick(soon.concat(active),i);
   if(x)return {kind,label:soon.includes(x)?'規制予定・48時間内':'規制予定期間内',title:x.title,meta:x.start+' 〜 '+x.end,detail:x.detail,url:x.url}
 }
 if(kind==='hot')return hot(now);
 if(kind==='stand'||kind==='news'){
   const x=article(kind==='stand'?'noriba':'topics',now,i);
   if(x&&(kind==='news'||i%2===0))return {kind,label:kind==='stand'?'乗り場通信':'大阪タクシー通信',title:x.title,meta:x.date.slice(5)+' 大阪タクシーセンター',cue:'news',url:x.url};
   if(kind==='stand'){
     const zone=safe(()=>tnTownDistrict_()?.district);
     const spots=[['大阪駅 桜橋口','駅の西側、桜橋口が目印'],['北新地７号','大阪堂島浜タワー前・東側'],['北新地４号','エルセラーン直売所前'],['北新地８号','新ダイビル前']];
     const j=zone==='umeda'?i%4:Math.floor(i/2)%4;
     return {kind,label:'乗り場案内',title:spots[j][0],meta:spots[j][1],url:center+(j?'take_place':'chief_stand')+'.html'}
   }
 }
 if(kind==='plus'||kind==='count'){
   const c=count(now);
   if(c)return {kind,label:'全員の記録・'+c.date.slice(5).replace('-','/')+'営業日',title:c.n+' 件',meta:'16時区切り ／ '+clock(c.at)+' 確認'}
 }
 if(kind==='bio'||kind==='gag')return {kind,label:kind==='bio'?'乗務員名鑑':'無線のひとこと',title:'',meta:''}
}
function speak(card,id,pose,i){
 const [name,num,model,home,k]=kit[id];
 const out={...card,id,pose,name,num};
 if(card.kind==='bio'){out.title=home+'出身';out.meta=model+' ／ '+num}
 if(card.kind==='gag'){
   const old=safe(()=>FACES.find(f=>f.k===k)?.fx);
   const archive=safe(()=>[..._sayG,..._sayB].filter(s=>typeof s==='string'&&s.length<=30&&!/\d+円/.test(s)),[]);
   out.line=i%4===2&&old?old:i%4===3?pick(archive,Math.floor(i/4))||lines.gag[id]:quips[pose][id]
 }
 out.line=out.line||lines[card.cue||card.kind][id];
 return out
}
function director(){
 const sequence=['weather','event','later','hot','count','stand','gag','road','news','bio','gag'];
 let pos=0,last=-1,deck=[],lastCount,boost=false,lastCheck=0,next=0,previous='',current=null;
 const seen=new Map(),plays={},poses=kit.map(()=>Math.floor(Math.random()*4));
 function choose(card){
   if(!deck.length){
     deck=[0,1,2,3,4,5];
     for(let k=5;k>0;k--){let j=Math.floor(Math.random()*(k+1));[deck[k],deck[j]]=[deck[j],deck[k]]}
     if(deck[5]===last)deck.unshift(deck.pop())
   }
   const id=last=deck.pop(),i=plays[card.kind]||0;plays[card.kind]=i+1;
   let pose=poses[id]++%4;
   if(card.cue==='rain'&&id===3)pose=0;
   return speak(card,id,pose,i)
 }
 function tick(now,manual=false,hold=false){
   const live=events(now),expired=current?.kind==='event'&&!live.some(e=>e.at===current.at&&e.venue===current.title);
   if(now>=lastCheck+5000||!lastCheck||manual){
     const total=safe(()=>count(now));
     if(total&&lastCount&&total.date===lastCount.date&&total.n>lastCount.n)boost=true;
     lastCount=total;lastCheck=now
   }
   for(const [key,end] of seen)if(end<=now)seen.delete(key);
   if(hold&&!manual&&current&&!expired){
     if(current.kind==='event'){
       const e=live.find(e=>e.at===current.at&&e.venue===current.title);
       const label=make('event',now,0,e)?.label;
       if(label&&current.label!==label)return current={...current,label}
     }
     if(!['count','plus'].includes(current.kind)||lastCount&&!boost)return null
   }
   const warning=safe(()=>make('warn',now)),wk=warning&&warning.title+warning.meta;
   let card;
   if(warning&&!seen.has(wk)){seen.set(wk,now+1800000);card=warning}
   const threshold=e=>[1,5,15,30].find(n=>e.at-now<=n*60000);
   const key=e=>[e.at,e.venue,e.what,threshold(e)].join('|');
   const e=live.find(x=>!seen.has(key(x)));
   if(!card&&e&&(now>=next-6500||expired||!current)&&!manual){
     seen.set(key(e),e.at);card=make('event',now,0,e)
   }
   if(!card&&now<next&&!manual&&!expired){
     if(current?.kind==='event'){
       const x=live.find(e=>e.at===current.at&&e.venue===current.title);
       const label=make('event',now,0,x)?.label;
       if(label&&label!==current.label)return current={...current,label}
     }
     if(!['plus','count'].includes(current?.kind)||(!boost&&lastCount))return null
   }
   if(!card&&boost){card=safe(()=>make('plus',now));boost=false}
   for(let k=0;!card&&k<sequence.length;k++){
     const kind=sequence[pos++%sequence.length];
     if(kind===previous)continue;
     card=safe(()=>make(kind,now,plays[kind]||0,kind==='event'?pick(live,plays.event||0):null))
   }
   previous=card?.kind||'bio';next=now+(card?.urgent?13000:10500);
   return current=choose(card||make('bio',now))
 }
 return tick
}
w.TNAirDesk={director,refresh};
if(typeof module!=='undefined')module.exports={director,make,speak,day,count,article,kit,lines};
})(window);
