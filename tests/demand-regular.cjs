'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'web', name), 'utf8');
const now = new Date('2027-02-24T21:00:00+09:00');
const date = '2027-01-06', second = '2027-01-13', third = '2027-01-20';
const ride = (extra = {}) => Object.freeze({date, place:'梅田', dep:21.5, wait:10, fare:1800, ...extra});
const weekday = date => 'weekday-' + new Date(date + 'T00:00:00Z').getUTCDay();
const shift = (d,n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0,10);
const median = values => {
  const sorted = values.slice().sort((a,b) => a-b);
  return (sorted[Math.floor((sorted.length-1)/2)] + sorted[Math.floor(sorted.length/2)])/2;
};
function setup(records = [], extras = {}) {
  const window = {};
  const env = vm.createContext({
    window, records, document:{addEventListener(){},getElementById(){}},
    fmtT:h => new Date(h*3600000).toISOString().slice(11,16), fmtD:d => d,
    nextYmd:d => shift(d,1), prevYmd:d => shift(d,-1),
    hotNowCard_(){return 'detailed'}, hotQueueAt_:r => (Number(r.dep)+24-r.wait/60)%24,
    isLeave_:r => /離脱/.test(r.note || ''), isUnk:x => x==null, hasFare:r => r.fare!=null,
    HOT_MIN_N:3, hotOrder:'fare', medOf_:median,
    DAY_CHIPS:[{k:'weekday-3',n:'水曜日'}], filterNight:'2027-02-24', dayCls:weekday,
    dayMatches_:(d,k) => !k || weekday(d)===k, onlyDay:'weekday-3',
    onlyMine:false, onlyPlace:'', onlyBig:'', onlyCat:'', onlyWay:'', onlySp:'',
    PERIOD_DEF:'auto', period:{mode:'free'}, visibleAllDay:() => records, visible:() => records,
    periodLabel:() => '指定期間', rideLoadFailed:false, lastRideLoad:now.getTime(),
    hotMap:p => 'https://example.invalid/'+encodeURIComponent(p),
    esc:v => String(v).replace(/</g, '&lt;'), yen:n => Math.round(n).toLocaleString('ja-JP')+'円',
    ...extras
  });
  for (const file of ['normal-days.js','next-hot.js']) vm.runInContext(read(file), env, {filename:file});
  return {env, cal:window.TNCalendar, first:() => window.TNNextHot.first(now), html:() => env.hotNowCard_(now)};
}

test('インテックスは会場名だけでバラシ。半角・全角・大小・ひらがな・表記揺れを吸収', () => {
  const {cal} = setup();
  for (const place of ['インテックス大阪','ｲﾝﾃｯｸｽ 5号館','インテツクス','いんてっくす',
      'ＩＮＴＥＸ　ＯＳＡＫＡ','InTeX Osaka Hall 3','in-tex','南港　インテ・ックス','大阪国際見本市会場']) {
    assert.equal(cal.category(ride({place})), 'barashi', place);
  }
  assert.equal(cal.category(ride({rawPlace:'ｲﾝﾃｯｸｽ',place:'南港'})), 'barashi');
  for (const note of ['ﾊﾞﾗｼ','ばらし','バラし','バ ラ シ','機材搬出','BARASHI','barasi']) {
    assert.equal(cal.category(ride({note})), 'barashi', note);
  }
  assert.equal(cal.category(ride({place:'大阪城ホール',note:'バラシ'})), 'barashi');
  assert.equal(cal.category(ride({place:'帝国ホテル',note:'宴会 バラシ'})), 'barashi');
});

test('イベント会場とホテル催事だけを分離し、通常のホテル乗り場や行先を巻き込まない', () => {
  const {cal} = setup();
  for (const place of ['京セラドーム大阪','大阪城ﾎｰﾙ','フェスティバルホール','Ｚｅｐｐ Ｎａｍｂａ','大阪国際会議場',
      '丸善インテックアリーナ大阪','Asue アリーナ大阪','東和薬品ＲＡＣＴＡＢドーム','花園ラグビー場']) {
    assert.equal(cal.category(ride({place})), 'event', place);
  }
  for (const note of ['イベント帰り','コンサート終演','ライブ後','展示会']) {
    assert.equal(cal.category(ride({note})), 'event', note);
  }
  for (const place of ['帝国ホテル大阪','ﾋﾙﾄﾝ大阪','リーガロイヤル','リッツ・カールトン大阪','ホテル乗り場']) {
    for (const note of ['宴会','催事','披露宴','イベント','ﾃﾞｨﾅｰｼｮｰ']) {
      assert.equal(cal.category(ride({place,note})), 'hotel', place + note);
    }
    assert.equal(cal.category(ride({place,note:'チェックアウト'})), 'regular', place);
  }
  for (const note of ['ホテル','行先：京セラドーム大阪','行先：インテックス大阪','ドライブ','すばらしい']) {
    assert.equal(cal.category(ride({note})), 'regular', note);
  }
});

test('営業日の手動指定や祝日と個別の催事は独立。元の明細と日別内訳を保持', () => {
  const {cal} = setup();
  const holiday = '2027-01-01';
  const rows = Object.freeze([ride(), ride({place:'ホテル',note:'宴会'}), ride({note:'イベント'}),
    ride({date:holiday}), ride({date:holiday,place:'インテックス'}), Object.freeze({work_date:second})]);
  assert.equal(cal.category(rows[3]),'special');
  assert.equal(cal.category(rows[4]),'barashi');
  assert.deepEqual(cal.regular(rows), [rows[0],rows[5]]);
  assert.deepEqual(cal.regularDays(rows), [rows[0],rows[1],rows[2],rows[5]]);
  cal.setOverrides({[holiday]:'regular',[date]:'special'});
  assert.deepEqual(cal.regular(rows), [rows[3],rows[5]]);
  assert.equal(cal.category(rows[4]),'barashi');
  assert.equal(cal.category(rows[1]),'hotel');
  cal.setOverrides({});
  assert.deepEqual(cal.regular(rows), [rows[0],rows[5]]);
  assert.equal(rows.length,6);
  assert.deepEqual(cal.regular([null,{},ride({date:'2027-02-30'})]),[]);
});

test('同一営業日への集中、離脱のみの別日、運賃・待ち不明、当日分だけでは推奨しない', () => {
  const rows = [ride(),ride(),ride({fare:90000}),ride({date:second,method:'離脱'}),
    ride({date:second,note:'離脱'}),ride({date:second,fare:null}),ride({date:second,wait:' '}),
    ride({date:second,dep:''}),ride({date:second,fare:-1}),ride({date:second,note:'催事'}),
    ride({date:'2027-02-24'}),ride({date:'2027-03-03'})];
  const {first,html} = setup(rows);
  assert.equal(first(),undefined);
  assert.match(html(),/件数のみ/);
  assert.doesNotMatch(html(),/次の狙い目|tnHotPlace|90,000/);
  assert.equal(setup([ride(),ride({date:second})]).first(),undefined);
  assert.equal(setup([ride(),ride(),ride({date:second,place:'別の乗り場'})]).first(),undefined);
  assert.equal(setup([ride(),ride(),ride({date:second,dep:23})]).first(),undefined);
});

test('運賃中央値で比較。営業日数、待ち中央値、離脱と通常ホテルの扱いを表示に反映', () => {
  const rows = Object.freeze([ride({fare:1000}),ride({fare:1000}),ride({date:second,fare:90000}),
    ride({date:third,wait:20,method:'離脱'}),ride({date:second,note:'イベント',fare:80000}),
    ...[date,second,third].map(d => ride({place:'帝国ホテル大阪',date:d,wait:15,fare:2400})),
    ...[date,second,third].map(d => ride({place:'帝国ホテル大阪',date:d,note:'宴会',fare:81000})),
    ...[date,second,third].map(d => ride({place:'インテックス',date:d,fare:90000})),
    ...[date,second,third].map(d => ride({place:'大阪城ホール',date:d,fare:90000}))]);
  const {first,html,env,cal} = setup(rows);
  const result = first();
  assert.equal(result.rows.length,2);
  assert.equal(result.rows[0].p,'帝国ホテル大阪');
  assert.equal(result.rows[0].fareMedian,2400);
  assert.equal(result.rows[0].fn,3);
  const x = result.rows[1];
  assert.equal(x.fn,3); assert.equal(x.wn,4); assert.equal(x.nights,2);
  assert.equal(x.fareMedian,1000); assert.equal(x.wmed,10); assert.ok(x.avg>30000);
  assert.match(html(),/運賃中央値 <b>2,400円/);
  assert.match(html(),/3営業日・3件/);
  assert.match(html(),/ホテル催事、バラシ/);
  env.hotOrder='wait';
  assert.equal(first().rows[0].p,'梅田');
  cal.setOverrides({'2027-02-24':'special'});
  assert.equal(first().special,true);
  assert.match(html(),/特別日のため参考/);
  assert.equal(env.hotNowCard_(now,true),'detailed');
});

test('明示した曜日や対象を拡大せず、初期条件の全期間検索でも特殊需要を混ぜない', () => {
  const records = [ride(),ride(),ride({date:'2027-01-07'})];
  assert.equal(setup(records).first(),undefined);
  const period = {mode:'auto'};
  const restricted = setup(records,{period,onlyMine:true});
  assert.equal(restricted.first(),undefined);
  const expanded = setup(records,{period,visibleAllDay:()=>[]});
  assert.equal(expanded.first().day,'全曜日');
  assert.equal(expanded.first().when,'全期間');
  assert.equal(expanded.env.onlyDay,'weekday-3');
  assert.equal(expanded.env.period.mode,'auto');
  const events = records.map(r => ride({...r,place:'ｲﾝﾃｯｸｽ'}));
  const result = setup(events,{period,visibleAllDay:()=>[]});
  assert.equal(result.first(),undefined);
  assert.doesNotMatch(result.html(),/tnHotPlace|次の狙い目/);
});

const yearTurnRows = (place, dep = 21.5) =>
  ['2026-12-09', '2026-12-16', '2026-12-23'].map(date => ride({date, place, dep}));
const at = time => new Date(time + ':00+09:00');

test('年末年始のホーム・詳細・無線に通常日を流用しない。全期間・全曜日・件数だけへの拡大も同じ', () => {
  const records = Object.freeze([...yearTurnRows('新地4'), ...yearTurnRows('北新地７', 25.5),
    ...yearTurnRows('梅田'), ...yearTurnRows('インテックス')]);
  for (const extras of [{}, {period:{mode:'auto'}}, {period:{mode:'auto'},visibleAllDay:()=>[]}]) {
    const {env,cal} = setup(records, extras);
    const first = env.window.TNNextHot.first;
    for (const t of ['2026-12-29T16:00', '2026-12-31T23:58', '2027-01-02T05:45',
        '2027-01-02T17:00', '2027-01-03T15:59', '2027-01-03T17:00']) {
      const time = at(t);
      assert.equal(first(time),undefined);
      assert.match(env.hotNowCard_(time), /年末年始/);
      assert.doesNotMatch(env.hotNowCard_(time), /いまから|次の狙い目|件数のみ|tnHotPlace/);
      assert.match(env.hotNowCard_(time,true),/年末年始/);
    }
    cal.setPeriods([]);
    cal.setOverrides({'2027-01-02':'regular'});
    assert.equal(first(at('2027-01-02T20:30')),undefined);
    assert.equal(cal.regular(records).length,9);
    assert.equal(records.length,12);
  }
});

test('1/4は北新地の表記揺れ・別名だけ個別に抑制。次営業日を越えて他地域まで隠さない', () => {
  const rows = [...['新地４', '北新地 7番', '北 ４', '7', 'ｷﾀｼﾝﾁ', '曽根崎新地', 'Kita-shinchi',
    'インテックス', '大阪城ホール'].flatMap(place => yearTurnRows(place)),
    ...yearTurnRows('別名').map(r => ride({...r, rawPlace:'北新地21'})),
    ...yearTurnRows('帝国ホテル').map(r => ride({...r, note:'新年会'})),
    ...yearTurnRows('梅田').map(r => ride({...r, note:'行先 北新地'}))];
  const {env,cal} = setup(rows);
  const first = env.window.TNNextHot.first;
  const list = result => Array.from(result.rows, x => x.p);
  for (const t of ['2027-01-03T23:00', '2027-01-04T13:00','2027-01-04T16:00']) {
    const result = first(at(t));
    assert.equal(result.date, '2027-01-04');
    assert.deepEqual(list(result), ['梅田']);
  }
  assert.ok(list(first(at('2027-01-05T16:00'))).includes('新地４'));
  assert.ok(list(first(at('2028-01-04T16:00'))).includes('新地４'));
  assert.equal(cal.forecast(rows,'2027-01-03').length,0);
  assert.equal(cal.forecast(rows,'2027-01-04').length,3);
  assert.equal(cal.forecast(rows,'2027-02-30').length,0);
});

test('年末年始の記録は手動で通常日として集計しても、自動候補の根拠に使わない', () => {
  const rows = ['2026-12-30', '2027-01-01', '2027-01-04'].map(date => ride({date,place:'北新地'}));
  const {env,cal} = setup(rows, {onlyDay:''});
  cal.setPeriods([]);
  cal.setOverrides({'2027-01-01':'regular'});
  assert.deepEqual(cal.regular(rows),rows);
  assert.equal(cal.forecast(rows,'2027-01-05').length,0);
  assert.equal(env.window.TNNextHot.first(at('2027-01-05T16:00')),undefined);
  env.rideLoadFailed = true;
  const failed = env.hotNowCard_(at('2027-01-02T23:30'));
  assert.match(failed,/取得できません/);
  assert.doesNotMatch(failed,/年末年始/);
});

test('旧版の現在時刻付近・次候補・時間帯別案内にも営業日ごとの除外を適用', () => {
  const rows = [...yearTurnRows('新地4'), ...yearTurnRows('大阪城ホール')];
  const context = {date:'2027-01-02', h:21, ah:21};
  const {env} = setup(rows, {
    hotNow:()=>context, HOT_TO:28, normalDemand_:rows=>env.window.TNCalendar.regular(rows)
  });
  const app = read('app.js');
  for (const fn of ['hotDist','hotQueueAt_','hotGroup','hotPick','hotUpcoming_','hourPlanCard']) {
    const start = app.indexOf('function ' + fn + '(');
    assert.ok(start >= 0, fn);
    vm.runInContext(app.slice(start, app.indexOf('\n}',start)+2), env, {filename:fn});
  }
  for (const date of ['2027-01-02','2027-01-04']) {
    context.date = date;
    assert.equal(env.hotPick(context, 1, false).length,0);
    assert.equal(env.hotUpcoming_(context,rows).length,0);
    assert.equal(env.hourPlanCard(rows),'');
  }
  context.date = '2027-01-05';
  assert.equal(env.hotPick(context,1,false)[0].p,'新地4');
  assert.equal(env.hotUpcoming_(context,rows)[0].rows[0].p,'新地4');
});
