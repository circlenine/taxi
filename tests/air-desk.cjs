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
