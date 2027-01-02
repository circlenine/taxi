'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const script=name=>fs.readFileSync(path.join(__dirname,'../web',name),'utf8');
const app=script('app.js');
const section=(a,b)=>app.substring(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
const d='2027-01-02', now=Date.parse(d+'T16:30:00+09:00'), hour=3600000;
const row={name:'公演',kind:'event',date:d,venue:'BIGCAT',url:'https://bigcat-live.com/',start:'17:00',end:'19:00',what:'開演'};
async function setup(rows=[],list=[],fail=false){
  const window={},document={addEventListener(){},querySelector(){return null}};
  const context={window,document,Date:class extends Date{static now(){return now}},
    evData:{days:[{d,list}],at:'2027-01-02 14:53'},evReadFailed:false,evNight:()=>d,
    fmtD:s=>s,ledgerMap_:s=>context.esc(s),esc:s=>String(s).replace(/</g,'&lt;'),
    fetch:async()=>({ok:!fail,json:async()=>({asOf:now,rows,sources:[]})}),
    URL,AbortController,setTimeout,clearTimeout,setInterval(){},isLeave_:r=>r.method==='離脱',
    isUnk:x=>x==null,hasFare:r=>r.fare!=null,medOf_:a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)],
    HOT_MIN_N:3, yen:n=>String(n),hotQueueAt_:r=>r.dep-r.wait/60};
  vm.createContext(context);
  for(const f of ['normal-days.js','programme.js','air-desk.js'])vm.runInContext(script(f),context);
  vm.runInContext(section('function evForDate(','function evToday(')+section('function isCrewPickup_(', 'function placeCat(')+
    section('function hotGroup(', 'function hotPick(')+section('function hotUpcoming_(', 'function hotWindowLabel_(')+
    section('function normalMean_(', 'function normalRank_('),context);
  await window.TNProgramme.refresh(now);
  return {ctx:context,pg:window.TNProgramme,items:context.evForDate(d).list,desk:window.TNAirDesk};
}
test('二回公演と別会場は残し、重複表記と開始の重複だけを統合',async()=>{
  const {items,pg}=await setup([row,{...row,start:'20:00',end:null},{...row,venue:'グランキューブ大阪'},
    {...row,venue:'リーガロイヤルホテル大阪',kind:'hotel'}],
    [{v:'心斎橋 BIGCAT',s:'17:00',t:'公演',e:'18:30',g:true}]);
  assert.equal(items.length,4);
  assert.equal(pg.broadcast(now).length,4);
  assert.equal(pg.broadcast(now+hour).filter(x=>x.what==='終了').length,3);
  assert.match(pg.home({list:items},now),/19:00 終了予定/);
  assert.match(pg.board(),/終了未確認/);
});
test('ワントゥワンの公演日のみ・搬入日は無線で終了扱いしない',async()=>{
  const {items,pg,desk}=await setup([{...row,kind:'barashi',what:'搬出候補（公演最終日）',start:null,end:null}],
    [{v:'BIGCAT',k:'barasi',s:'16:40',e:'20:00',t:'公演（公演日）［コンサート］'},{v:'会場',k:'hanyu',s:'16:45'}]);
  assert.equal(items.length,2);
  assert.equal(pg.broadcast(now).length,0);
  assert.match(pg.board(),/搬出未確認/);
  assert.doesNotMatch(pg.board(),/20:00|16:40|16:45/);
  assert.notEqual(desk.director()(now).kind,'event');
});
test('推定を発表扱いしない。時刻の矛盾、未取得、不正なリンクを安全に処理',async()=>{
  const {items,pg}=await setup([row,{...row,end:'21:00'},{...row,name:'bad',url:'javascript:void(0)'}]);
  assert.equal(items.length,1);assert.match(pg.board(),/終了情報に相違/);
  assert.equal(pg.broadcast(now).length,0);
  const old=await setup([],[{v:'会場',t:'速報',k:'event',e:'17:00',g:true}],true);
  assert.match(old.pg.board(),/更新できません/);
  assert.doesNotMatch(old.pg.home({list:old.items},now),/終了予定/);
});
test('通常の比較と詳細からインテックスを外し、バラシ専用の集計と全体件数を保持',async()=>{
  const {ctx,pg}=await setup();
  const days=['2026-11-10','2026-11-11','2026-11-12'];
  const rows=days.flatMap(date=>['ｲﾝﾃｯｸｽ','普段の乗り場','大阪城ホール','テストホテル（宴会）'].map(place=>({date,dep:21.5,wait:15,place,fare:100})));
  const result=ctx.hotUpcoming_({date:'2026-11-13',ah:21},rows);
  assert.equal(result[0].rows.length,1);
  assert.equal(result[0].rows[0].p,'普段の乗り場');
  assert.equal(ctx.normalMean_(rows).n,3);
  assert.equal(ctx.normalMean_(rows,'fare',true).n,3);
  assert.equal(ctx.recCat(rows[0]),'ﾊﾞﾗｼ');
  assert.match(pg.evidence(rows),/バラシ<\/b><span>3件・3営業日/);
  assert.equal(rows.length,12);
});
test('外部サイトの全障害でもゼロ件とは断定しない',async()=>{
  const result=await require('../web/api/osaka-programme').collect(now,async()=>{throw Error('offline')});
  assert.ok(result.sources.length>=10);
  assert.ok(result.sources.every(x=>['error','unconfirmed'].includes(x.state)));
  assert.equal(result.rows.length,0);
});
test('公式と配信の終了情報は新しさと根拠を維持して統合する', async()=>{
  const scheduled={...row,name:'模擬催事名 ロング版',end:null};
  const feed={k:'event',t:'模擬催事名',s:'17:00',e:'18:30',v:'心斎橋 BIGCAT',u:'https://bigcat-live.com/events/'};
  const {pg,items}=await setup([scheduled],[feed]);
  assert.equal(items.length,1);
  assert.equal(items[0].e,'18:30');
  assert.equal(pg.broadcast(now+hour)[0].url,feed.u);
  const estimated=await setup([scheduled],[{...feed,g:true}]);
  assert.equal(estimated.pg.broadcast(now+hour)[0].estimated,true);
  assert.match(estimated.pg.broadcast(now)[0].other,/推定/);
  assert.doesNotMatch(estimated.pg.home({list:estimated.items},now),/終了予定/);
  const current=await setup([row]);
  const stale=current.pg.merge(d,{list:[{...feed,t:'公演'}]},'2026-12-21 19:00');
  assert.equal(stale.list[0].e,'19:00');
  assert.equal(stale.list[0].conflict,undefined);
  assert.equal(current.pg.merge(d,{list:[{...feed,t:'公演'}]},'2027-01-02 14:00').list[0].conflict,true);
  assert.equal(current.pg.broadcast(now+hour)[0].at,now+hour*2.5);
});
test('早朝に朝7時をまたぐ催事は開始後も終了まで残る',async()=>{
  const {pg}=await setup([{...row,date:'2027-01-03',start:'06:30',end:'08:00'}]);
  assert.match(pg.board(),/翌08:00 終了/);
  const b=pg.broadcast(now+14.5*hour);
  assert.equal(b[0].at,Date.parse('2027-01-03T08:00:00+09:00'));
  assert.equal(pg.broadcast(now+15.5*hour).length,0);
});
