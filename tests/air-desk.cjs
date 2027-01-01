const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const now=Date.parse('2027-01-01T06:00:00+09:00'),hr=3600000;
function fixture(overrides={}){
 const w={module:{},Date,console,rideLoadFailed:false,records:[],lastRideLoad:now,warnNow:[],
   ...overrides};
 w.window=w;vm.runInNewContext(fs.readFileSync(__dirname+'/../web/air-desk.js','utf8'),w);
 return Object.assign(w,w.module.exports)
}
test('日付の境界と更新失敗。乗務本文や運賃に触れない',()=>{
 const a=fixture({records:[{date:'2026-12-31',get fare(){throw Error()}},{date:'2027-01-01'},{date:'2027-01-01'}]});
 assert.equal(a.count(now).n,1);a.lastRideLoad+=10*hr;
 assert.equal(a.day(a.lastRideLoad-1),'2026-12-31');assert.equal(a.count(a.lastRideLoad).n,2);
 assert.equal(a.count(a.lastRideLoad+300001),null);a.rideLoadFailed=true;assert.equal(a.count(a.lastRideLoad),null)
});
test('件数が増えた時だけ通知、営業日をまたいで加算しない',()=>{
 const a=fixture(),next=a.director();next(now);
 a.records.push({date:a.day(now)});assert.equal(next(now+11000).kind,'plus');
 assert.notEqual(next(now+22000).kind,'plus');
 a.lastRideLoad+=10*hr;a.records.push({date:a.day(a.lastRideLoad)},{date:a.day(a.lastRideLoad)});
 assert.notEqual(next(a.lastRideLoad).kind,'plus')
});
test('時間帯予告、分更新、消滅、期限切れ',()=>{
 const e={venue:'会場',name:'公演',what:'終演',at:now+61000,time:'06:01'};
 let live=[e];
 const a=fixture({TNEventMeter:{current:()=>live}}),tick=a.director();
 assert.equal(tick(now).label,'終演まで 2分');
 assert.equal(tick(now+1500).label,'終演まで 1分');live=[];
 assert.notEqual(tick(now+2100).kind,'event');live=[e];
 assert.notEqual(tick(now+61000).kind,'event');e.at+=3600000;
 assert.notEqual(tick(now+63000,true).kind,'event')
});
test('古い気象情報を抑止し、新しい警報を優先',()=>{
 const a=fixture({bnWx:{temp:12},recentWeather:()=>false});
 assert.equal(a.make('weather',now),undefined);const next=a.director();
 a.warnNow.push({name:'前日',at:now-25*hr});assert.notEqual(next(now).kind,'warn');
 a.warnNow.push({name:'警報',at:now,rank:3});assert.equal(next(now+1000).title,'警報')
});
test('実績の少ない場所を除外',()=>{
 const a=fixture({hotNow:()=>({}),hotSeason:()=>[],hotWindowLabel_:()=>'18時台',
 hotUpcoming_:()=>[{rows:[{p:'少数',nights:1,fn:15},{p:'候補',nights:4,fn:10}]}]});
 assert.equal(a.make('hot',now).title,'候補');a.rideLoadFailed=true;assert.equal(a.make('hot',now),undefined)
});
test('６人均等、連続出演なし、240種以上のポーズと台詞の組み合わせ',()=>{
 const a=fixture(),next=a.director();let prior;
 for(let j=0;j<30;j++){
   const bag=new Set();for(let k=0;k<6;k++){
     const c=next(now,true);assert.notEqual(c.id,prior);prior=c.id;bag.add(c.id)
   }assert.equal(bag.size,6)
 }
 const variants=new Set();
 for(let id=0;id<6;id++)for(let p=0;p<4;p++)for(const kind of Object.keys(a.lines)){
   const c=a.speak({kind},id,p,0);assert.ok(c.line);variants.add([c.id,c.pose,c.line].join('|'))
 }
 assert.ok(variants.size>=240)
});
test('出演中にゲストを追加・解除。各巡で全員一度ずつ、境界でも同じ人が続かない',()=>{
 const a=fixture(),tick=a.director(),desk=a.TNAirDesk;
 let prior=tick(now,true).id;
 const cycles=(size,rounds)=>{
   const poses=a.kit.map(()=>new Set());
   for(let i=0;i<rounds;i++){
     const ids=new Set();
     for(let k=0;k<size;k++){
       if(size===7)assert.ok(desk.setGuest('ゲスト'));
       const card=tick(now,true);
       assert.notEqual(card.id,prior);prior=card.id;
       assert.ok(card.id<size);ids.add(card.id);
       assert.ok(Number.isInteger(card.pose));poses[card.id].add(card.pose)
     }
     assert.equal(ids.size,size)
   }
   for(const set of poses)assert.equal(set.size,4)
 };
 assert.equal(a.kit.length,6);
 assert.ok(desk.setGuest('ゲスト'));cycles(7,30);
 assert.equal(desk.setGuest(null),false);cycles(6,10);
 assert.equal(desk.face(6),'');
 assert.ok(desk.setGuest('新人'));cycles(7,10)
});
test('ゲスト用の13種類の台詞、ポーズ別4種類の一言、未提供の情報は名鑑に出さない',()=>{
 const a=fixture({FACES:[{k:'guest',fx:'別の人'}]});
 const desk=a.TNAirDesk;
 for(const value of ['',{},null,'   ',a.kit[1][0],'<タグ>','a@a.com','無\n線']){
   assert.equal(desk.setGuest(value),false);assert.equal(a.kit.length,6)
 }
 assert.ok(desk.setGuest('ゲスト'));
 const lines=Object.keys(a.lines).map(kind=>a.speak({kind},6,0,0));
 assert.equal(new Set(lines.map(x=>x.line)).size,13);
 for(const c of lines){
   assert.ok(c.line);assert.equal(c.num,'');assert.equal(c.name,'ゲスト');
   assert.ok(c.fx.includes('丸眼鏡'))
 }
 const bio=lines.find(c=>c.kind==='bio');
 assert.match(bio.title,/丸眼鏡/);assert.match(bio.meta,/銀のネクタイ/);
 assert.doesNotMatch(JSON.stringify(bio),/undefined|出身|クラウン|TAXI|シエンタ/);
 const quips=new Set([0,1,2,3].map(p=>a.speak({kind:'gag'},6,p,0).line));
 assert.equal(quips.size,4);assert.ok(!quips.has(undefined))
});
test('共有の一言は担当に対応し、７人目の出演枠でも他人の台詞を流さない',()=>{
 const a=fixture({sayNext:()=>({face:'pon',t:'専用の一言'})});
 a.TNAirDesk.setGuest('ゲスト');const tick=a.director();
 for(let round=0;round<12;round++){
   const ids=new Set();
   for(let step=0;step<7;step++){
     const c=tick(now,true);
     if(c.id===5)assert.equal(c.aside,'専用の一言');
     else assert.equal(c.aside,undefined);
     ids.add(c.id)
   }
   assert.equal(ids.size,7)
 }
});
test('ゲスト解除時に名前は残らず、表示中の警報・イベントは別の人が引き継ぐ',()=>{
 for(const kind of ['event','warn']){
   const e={venue:'会場',name:'公演',what:'終演',at:now+61000,time:'06:01'};
   const a=fixture({Math:Object.assign(Object.create(Math),{random:()=>.999}),
     TNEventMeter:{current:()=>[e]},warnNow:kind==='warn'?[{name:'警報',at:now,rank:2}]:[]});
   a.TNAirDesk.setGuest('ゲスト');const tick=a.director();
   const first=tick(now);
   assert.equal(first.kind,kind);assert.equal(first.id,6);
   a.TNAirDesk.setGuest(null);
   const next=tick(now+1500,false,true);
   assert.equal(next.kind,kind);assert.equal(next.title,first.title);
   assert.ok(next.id<6);assert.notEqual(next.name,'ゲスト');
   if(kind==='event')assert.equal(next.label,'終演まで 1分')
 }
});
test('時事の期限切れを抑止',()=>{
 const a=fixture();assert.ok(a.article('topics',now,0));assert.equal(a.article('topics',now+24*hr*60,0),undefined)
});
test('公式の固定２ページのみ。外部リンクやコメント、将来日付を除外',async()=>{
 const old=global.fetch,iso=new Date(Date.now()+9*hr).toISOString().slice(0,10).replaceAll('-','/');
 const row=url=>'<p>'+iso+'</p><a href="'+url+'">案内です</a>';
 const calls=[];let data;
 global.fetch=async url=>{calls.push(url);return {ok:true,text:async()=>row('https://example.invalid/test.html')+'<!--'+row('old.html')+'-->'+row('pdf/test.pdf')+row('future.html').replace(iso,'2099/12/31')}};
 try{await require('../web/api/osaka-bulletins.js')({method:'GET'},{status(){return this},setHeader(){},json(d){data=d}})}finally{global.fetch=old}
 assert.equal(calls.length,2);assert.equal(data.rows.length,2);assert.ok(data.rows.every(r=>r.url==='https://www.osaka-tc.or.jp/pdf/test.pdf'))
});
test('停止中も残り時間を再計算し、配信撤回時に予告を除く',()=>{
 const e={venue:'会場',name:'公演',what:'開始',at:now+66000,time:'06:01'};
 let live=[e];const a=fixture({TNEventMeter:{current:()=>live}}),tick=a.director();
 assert.equal(tick(now).label,'開始まで 2分');
 assert.equal(tick(now+22000,false,true).label,'開始まで 1分');live=[];
 assert.notEqual(tick(now+23000,false,true).kind,'event');
 assert.equal(tick(now+60000,false,true),null)
});
test('大阪城ホール複数公演・京セラ開始時刻。中止と終了予測は含めない',async()=>{
 const get=global.fetch,old=Date.now;let response;
 Date.now=()=>now;
 const row='<div class="slider-inner-right"><span class="date">2027/01/01</span><dt class="event-ttl">テスト</dt><span>開演</span><span class="d-txt">12:30/17:00</span></ul>';
 const d='<section class="event-box " id="event2027-01-01"><h1>試合</h1>開始時間：16:00～</section>';
 global.fetch=async url=>({ok:!url.includes('cat='),headers:new Headers(),text:()=>url.includes('johall')?row+row.replace('テスト','中止'):d});
 try{await require('../web/api/osaka-programme.js')({method:'GET'},{status(){return this},setHeader(){},json(x){response=x}})}
 finally{global.fetch=get;Date.now=old}
 assert.deepEqual(response.rows.map(e=>e.time),['12:30','16:00','17:00']);assert.ok(response.rows.every(e=>!e.what.includes('終演')))
});
