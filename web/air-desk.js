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
// Only the game can add this role, once its movies are available. It has no
// seat, login, car number or entry in the shared faces and speech tables.
const guestId=kit.length;
let castRevision=0;
function setGuest(value){
 const name=typeof value==='string'?value.trim():'';
 const enabled=/^[\p{L}\p{N}\p{M}・ー]{1,12}$/u.test(name)&&!kit.slice(0,guestId).some(row=>row[0]===name);
 if((kit[guestId]?.[0]||'')!==(enabled?name:'')){
   kit.length=guestId;
   if(enabled)kit.push([name,'','','','guest']);
   castRevision++
 }
 return enabled
}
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
const guestLines={
 later:'会場と時間、両方に丸つけとこ。',
 event:'時計、見といて。もうすぐやで。',
 rain:'傘の忘れ物、座席の下も見とこか。',
 cold:'曇り止め、窓にも眼鏡にも要るな。',
 weather:'空模様、眼鏡を拭いてもう一度。',
 road:'規制の時間と場所、先に確認しよ。',
 hot:'過去の実績から、次はここに注目。',
 count:'ここまでの件数、眼鏡を上げて確認。',
 plus:'記録が増えた。今日も一歩前進！',
 stand:'乗り場の目印、覚えとこ。',
 news:'お知らせの日付も要チェックやで。',
 bio:'黒いベストの内ポケット？ 眼鏡拭き。',
 gag:'決めた直後に、眼鏡がずれました。'
};
for(const [cue,line] of Object.entries(guestLines))lines[cue][guestId]=line;
['必殺、眼鏡の反射で目くらまし！','無線、了解。…今のは僕のお腹です。',
 'ネクタイよし。向かい風、どうぞ。','眼鏡どこやった？ …掛けてた。']
 .forEach((line,i)=>{quips[i][guestId]=line});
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
// Client data stays in this tab. Dates are already Osaka business dates.
function hot(now){
 if(rideLoadFailed||!lastRideLoad||now<stamp()||now-stamp()>300000)return;
 const date=new Date(now);
 const legacy=()=>{
   const c=hotNow(date);
   const group=rows=>hotUpcoming_(c,w.TNCalendar?.regular(rows)??rows)[0];
   return group(hotSeason(date))||group(visible())
 };
 const slot=w.TNNextHot?w.TNNextHot.first(date):legacy();
 if(!slot)return;
 const x=slot.rows.find(x=>x.nights>=2&&x.fn>=3&&x.p);
 if(!x)return;
 const wait=x.wn>=3&&Number.isFinite(x.wmed)?'待ち中央値 '+Math.round(x.wmed)+'分':'';
 const span=slot.label||hotWindowLabel_(slot),sample=x.nights+'日・'+x.fn+'件';
 const label=slot.label?(slot.current?'いまから':'次の狙い目')+'・実績':'通常日の実績';
 return {kind:'hot',label,title:x.p,meta:span,
   note:wait||sample,detail:[span,sample,wait,slot.special?'特別日のため通常日の実績は参考値です。':'','過去の並び始めの時間帯です。現在の需要や待機台数は分かりません。'].filter(Boolean).join('　')}
}
function rainSummary(x){
 const strong=!!x.rainFrom,from=strong?x.rainFrom:x.weakFrom,to=strong?x.rainTo:x.weakTo;
 const pc=strong?x.rainMax:x.weakMax;
 if(from&&to){
   const last=Number(to)+1,until=(last<Number(from)?'翌':'')+last;
   return Number(from)+'〜'+until+'時'+(Number.isFinite(pc)?'　最大'+pc+'%':'　雨予報')
 }
 if(x.rainNow)return '降水あり'+(Number.isFinite(x.mmNow)?'　'+x.mmNow+'mm':'');
 if(Number.isFinite(x.rain3))return '3時間の降水確率　最大'+x.rain3+'%';
 return ''
}
function make(kind,now,i=0,item){
 if(kind==='event'){
   if(!item||item.at<=now)return;
   const n=Math.ceil((item.at-now)/60000);
   return {kind,label:item.what+'まで '+n+'分',title:item.venue,meta:item.time+' '+item.what,note:item.name,detail:item.name,urgent:true,at:item.at,url:item.url}
 }
 if(kind==='later'){
   const e=pick(scheduled(now).filter(e=>e.at-now>1800000),i);
   if(e)return {kind,label:'本日の予定',title:e.venue,meta:e.time+' '+e.what,note:e.name,detail:e.name,url:e.url}
 }
 if(kind==='warn'){
   const x=warnNow.filter(x=>x.at<=now&&now-x.at<24*H).sort((a,b)=>b.rank-a.rank||b.at-a.at)[0];
   if(x)return {kind,label:'大阪市・気象情報',title:x.name,meta:jst(x.at).slice(5,10).replace('-','/')+' '+clock(x.at)+' 発表',line:'発表内容を確認しよか。',urgent:true,url:'https://www.jma.go.jp/bosai/warning/#area_type=class20s&area_code=2710000',at:x.at};
 }
 if(kind==='weather'&&bnWx&&Number.isFinite(bnWx.temp)&&recentWeather(bnWx.observedAt)&&bnWx.observedAt<=now+900000){
   const rain=rainSummary(bnWx),area=bnWx.source||'気温',time=clock(bnWx.observedAt);
   const old=safe(()=>bnWxState==='error',false);
   return {kind,label:(old?'前回 ':'')+area.replace('の推定気温','')+' '+time,title:Math.round(bnWx.temp)+'℃'+(bnWx.rainNow?'　降水中':''),meta:rain||'推定気温',cue:bnWx.rainNow||bnWx.rainFrom?'rain':bnWx.temp<8?'cold':'weather',detail:[area,time,safe(()=>bnRainLine_(bnWx))].filter(Boolean).join('　')}
 }
 if(kind==='road'){
   const roads=w.TNRoad51,soon=roads.upcoming(now),active=roads.active(now);
   // Prioritise local restrictions for this shift over multi-year works.
   const rows=active.concat(soon),timely=rows.filter(x=>!/^20\d\d\//.test(x.start));
   const x=pick(timely.length?timely:rows,i);
   if(x){
     const advice=/端建蔵橋/.test(x.title)?'迂回は新なにわ筋など':/十三バイパス/.test(x.title)?'西側１車線を規制':/新御堂筋/.test(x.title)?'淀川区高架で車線規制':/マラソン/.test(x.title)?'区間ごとに規制あり':/住吉大社/.test(x.title)?'初詣に伴う駐車場閉鎖':'';
     return {kind,label:soon.includes(x)?'48時間内の規制予定':'交通規制・予定期間内',title:x.title,meta:x.start+' ～ '+x.end,note:advice,detail:x.detail,url:x.url}
   }
 }
 if(kind==='hot')return hot(now);
 if(kind==='stand'||kind==='news'){
   const x=article(kind==='stand'?'noriba':'topics',now,i);
   if(x&&(kind==='news'||i%2===0))return {kind,label:kind==='stand'?'乗り場のお知らせ':'大阪の業界情報',title:x.title,meta:x.date.slice(5)+' 大阪タクシーセンター',cue:'news',url:x.url};
   if(kind==='stand'){
     const zone=safe(()=>tnTownDistrict_()?.district);
     const spots=[['大阪駅 桜橋口','駅の西側、桜橋口が目印'],['北新地７号','大阪堂島浜タワー前・東側'],['北新地４号','エルセラーン直売所前'],['北新地８号','新ダイビル前']];
     const j=(Math.floor(i/2)+(zone==='umeda'?0:1))%4;
     return {kind,label:'乗り場の目印',title:spots[j][0],meta:spots[j][1],url:center+(j?'take_place':'chief_stand')+'.html'}
   }
 }
 if(kind==='plus'||kind==='count'){
   const c=count(now);
   if(c)return {kind,label:c.date.slice(5).replace('-','/')+'営業日・全員',title:c.n+' 件',meta:'16時区切り ／ '+clock(c.at)+' 確認',at:c.at}
 }
 if(kind==='bio'||kind==='gag')return {kind,label:kind==='bio'?'乗務員名鑑':'みんなのひとこと',title:'',meta:''}
}
function face(id){
 if(id===guestId)return kit[id]?'丸眼鏡、視界良好！':'';
 const k=kit[id][4];
 return safe(()=>faceRows.find(f=>f.k===k)?.fx)||safe(()=>FACES.find(f=>f.k===k)?.fx)||
   ['あっとございまぁーす！','いい人生でした･･･！','決まったやろ？','※◆§▲＠◇＃','やんね？やんね？','よっしゃ！'][id]
}
function speak(card,id,pose,i){
 const [name,num,model,home]=kit[id];
 const out={...card,id,pose,name,num,fx:face(id)};
 if(card.kind==='bio'){
   if(id===guestId){out.title='丸眼鏡が目印';out.meta='黒ベストと銀のネクタイ'}
   else{out.title=home+'出身';out.meta=model+' ／ '+num}
 }
 if(card.kind==='gag')out.line=card.line||quips[pose%4][id];
 out.line=out.line||lines[card.cue||card.kind][id];
 return out
}
function director(){
 const sequence=['hot','weather','road','count','event','later','stand','news','hot','weather','count','bio'];
 let awaitRides=false,revision=castRevision;
 let pending=null,delta=0,pos=0,last=-1,deck=[],lastCount,boost=false,lastCheck=0,next=0,previous='',current=null;
 const seen=new Map(),plays={},poses=kit.map(()=>Math.floor(Math.random()*4));
 function choose(card){
   if(revision!==castRevision){
     revision=castRevision;deck=[];
     if(kit[guestId])poses[guestId]=Math.floor(Math.random()*4)
   }
   if(!deck.length){
     deck=kit.map((_,id)=>id);
     for(let k=deck.length-1;k>0;k--){let j=Math.floor(Math.random()*(k+1));[deck[k],deck[j]]=[deck[j],deck[k]]}
     if(deck.at(-1)===last)deck.unshift(deck.pop())
   }
   if(!card.urgent){
     // Use the old shared speech queue. Never read an attributed line as someone else.
     if(!pending)pending=safe(()=>sayNext());
     const who=kit.findIndex(m=>m[4]===pending?.face);
     if(who>=0&&deck.includes(who)&&last!==who){
       deck.splice(deck.indexOf(who),1);deck.push(who)
     }
     if(pending?.t&&(!pending.face||who===deck.at(-1))){
       card={...card,aside:String(pending.t)};pending=null
     }else if(who<0)pending=null;
   }
   const id=last=deck.pop(),i=plays[card.kind]||0;plays[card.kind]=i+1;
   let pose=poses[id]++%4;
   const scene=speak(card,id,pose,i);
   if(scene.kind==='plus'&&delta>0)scene.note='新着 ＋'+delta+'件';
   return scene
 }
 function tick(now,manual=false,hold=false){
   const recast=current?.id===guestId&&current.name!==kit[guestId]?.[0];
   // The stage can mount before the first authenticated snapshot arrives.
   // Promote the first real window once, unless the driver has navigated.
   if(!current)awaitRides=!safe(()=>lastRideLoad);
   if(manual)awaitRides=false;
   const live=events(now);
   const expired=recast||current?.kind==='event'&&!live.some(e=>e.at===current.at&&e.venue===current.title)||
     current?.kind==='warn'&&!safe(()=>warnNow.some(x=>x.name===current.title&&x.at===current.at&&now-x.at<24*H))||
     current?.kind==='hot'&&!safe(()=>count(now))||
     ['road','later','weather'].includes(current?.kind)&&safe(()=>make(current.kind,now,(plays[current.kind]||1)-1))?.title!==current.title;
   if(now>=lastCheck+5000||!lastCheck||manual){
     const total=safe(()=>count(now));
     if(total&&lastCount&&total.date===lastCount.date&&total.n>lastCount.n){boost=true;delta=total.n-lastCount.n}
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
   if(warning&&(!seen.has(wk)||recast&&current.kind==='warn')){seen.set(wk,now+1800000);card=warning}
   const threshold=e=>[1,5,15,30].find(n=>e.at-now<=n*60000);
   const key=e=>[e.at,e.venue,e.what,threshold(e)].join('|');
   const e=live.find(x=>!seen.has(key(x)))||
     (recast&&current.kind==='event'&&live.find(x=>x.at===current.at&&x.venue===current.title));
   if(!card&&e&&(now>=next-6500||expired||!current)&&!manual){
     seen.set(key(e),e.at);card=make('event',now,0,e)
   }
   if(awaitRides&&!hold&&!card&&(!current?.urgent||expired||now>=next)&&safe(()=>lastRideLoad&&!rideLoadFailed)){
     awaitRides=false;
     card=safe(()=>make('hot',now));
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
   if(!card)card=make('gag',now);
   previous=card.kind;next=now+(card?.urgent?13000:10500);
   return current=choose(card)
 }
 return tick
}
w.TNAirDesk={director,refresh,face,setGuest};
if(typeof module!=='undefined')module.exports={director,make,speak,day,count,article,kit,lines};
})(window);
