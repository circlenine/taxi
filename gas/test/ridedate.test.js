/**
 * LINEの記録の「一番下の行の日付」を確かめる。
 *   実行: node gas/test/ridedate.test.js
 *
 * ★まーく様のご指示（2026/12/03）
 *   「lineにて 1番下の行に日付があった場合
 *     きちんと、その日付に修正してスプシやwebサイトに反映されてるでしょうか
 *     また日付の書き方は様々な考えうる全てのパターンに対応してるでしょうか」
 *
 *   それまでは、**送った時刻だけ**で営業日を決めていました。
 *   あとから前の日の記録を送ると、きょうの売上として入り、
 *   その日と、ほんとうの日の、両方の数字が狂います。
 *
 *   スプシも台帳（TAXI NOTE）も、同じ `bizDate` を見ているので、
 *   ここが正しければ、両方に そのまま出ます。
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext('function logErr_(){}', ctx);
ctx.PropertiesService = { getScriptProperties: () => ({
  getProperty: () => null, setProperty: () => {}, deleteProperty: () => {} }) };
ctx.SpreadsheetApp = { getUi: () => { throw new Error('no ui'); } };
ctx.CacheService = { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) };
ctx.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
ctx.UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200, getContentText: () => '' }) };
ctx.ScriptApp = { getProjectTriggers: () => [], newTrigger: () => ({}) };
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8'), ctx);

let fail = 0;
const ok = (cond, msg, extra) => {
  if (!cond) { fail++; console.log('NG  ', msg, extra === undefined ? '' : '… 実際: ' + JSON.stringify(extra)); }
  else console.log('ok  ', msg);
};

const P   = ctx.parseRideMessage_;
const RD  = ctx.rideDateLine_;
const ymd = d => d ? (d.getFullYear() + '-' +
  String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')) : null;

/* 送った日時：2026/12/03(木) 22:10（営業日は 12/3） */
const SENT = new Date(2026, 11, 3, 22, 10, 0);

console.log('■ 日付の書き方（考えうるパターンを、ぜんぶ通す）');
{
  const same = [
    /* 区切りのある書き方 */
    ['12/2', '区切りはスラッシュ'],
    ['12-2', 'ハイフン'],
    ['12.2', '点'],
    ['12/02', '0を付けても同じ'],
    ['12月2日', '月日'],
    ['１２／２', '全角'],
    ['12/2(火)', '曜日のかっこ'],
    ['12/2（火）', '全角のかっこ'],
    ['12/2 火', '空白のあとに曜日'],
    ['12/2(Tue)', '英語の曜日'],
    ['12月2日(火)', '月日と曜日'],
    /* 年つき */
    ['2026/12/2', '年つき'],
    ['2026-12-02', '年つき・ハイフン'],
    ['26/12/2', '年の下2けた'],
    ['2026年12月2日', '年月日'],
    /* 数字だけ */
    ['1202', '4けた'],
    ['261202', '6けた'],
    ['20261202', '8けた'],
    /* 日だけ */
    ['2日', '日だけ（今月）'],
    /* 頭の字 */
    ['日付：12/2', '「日付：」つき'],
    ['営業日 12/2', '「営業日」つき']
  ];
  same.forEach(function (x) {
    const d = RD(x[0], SENT);
    ok(ymd(d) === '2026-12-02', '★★★「' + x[0] + '」→ 12/2（' + x[1] + '）', ymd(d));
  });

  /* ことばで書いても分かる */
  ok(ymd(RD('きのう', SENT))   === '2026-12-02', '★★★「きのう」→ 12/2');
  ok(ymd(RD('昨日', SENT))     === '2026-12-02', '　 「昨日」→ 12/2');
  ok(ymd(RD('前日', SENT))     === '2026-12-02', '　 「前日」→ 12/2');
  ok(ymd(RD('おととい', SENT)) === '2026-12-01', '★★★「おととい」→ 12/1');
  ok(ymd(RD('一昨日', SENT))   === '2026-12-01', '　 「一昨日」→ 12/1');
  ok(ymd(RD('今日', SENT))     === '2026-12-03', '　 「今日」→ 12/3');
  ok(ymd(RD('本日', SENT))     === '2026-12-03', '　 「本日」→ 12/3');
}

console.log('■ 年をまたいでも、取り違えない');
{
  /* 2027/1/2(土) 1:30 に送ると、営業日は 1/1。そこで「12/31」と書いたら前の年 */
  const NY = new Date(2027, 0, 2, 1, 30, 0);
  ok(ymd(RD('12/31', NY)) === '2026-12-31',
    '★★★年を書かなければ、過ぎたほうの年（1/1に「12/31」→ 前の年）', ymd(RD('12/31', NY)));
  ok(ymd(RD('2027/12/31', NY)) === null,
    '★★★先の日（1年先）は、打ち間違いとみなして使わない', ymd(RD('2027/12/31', NY)));
}

console.log('■ 日付ではないものを、日付と読まない');
{
  ['梅田', '3500', '21:30', '20:15〜20:40', 'GO', '新地4', '￥3,500', '12:30',
   '', '2026/13/2', '12/32', '2/30', '1234567890123'].forEach(function (x) {
    ok(RD(x, SENT) === null, '★「' + x + '」は日付ではない', ymd(RD(x, SENT)));
  });
}

console.log('■ 記録に付けたら、その日の記録になる');
{
  const a = P('梅田\n21:30\n3500', SENT);
  ok(a && ymd(a.bizDate) === '2026-12-03', '　 日付を書かなければ、送った日の営業日', a && ymd(a.bizDate));

  const b = P('梅田\n21:30\n3500\n12/2', SENT);
  ok(b && ymd(b.bizDate) === '2026-12-02', '★★★一番下に「12/2」→ 12/2の記録になる', b && ymd(b.bizDate));
  ok(b && b.place === '梅田' && b.time === '21:30' && b.money === 3500,
    '★★★乗り場・時刻・金額は、そのまま', b && [b.place, b.time, b.money]);
  ok(b && String(b.other).indexOf('12/2') === -1,
    '★★★日付の行が「他」の欄に残らない', b && b.other);

  const c = P('梅田\n21:30\n3500\nきのう', SENT);
  ok(c && ymd(c.bizDate) === '2026-12-02', '★★★「きのう」でも、前の日の記録になる', c && ymd(c.bizDate));

  const e = P('新地4\n20:15\n5200\n11/28(土)', SENT);
  ok(e && ymd(e.bizDate) === '2026-11-28', '★★★曜日つきでも読める', e && ymd(e.bizDate));
}

console.log('■ 金額を、日付と読み違えない（記録を落とさない）');
{
  /*
   * ★ここが一番 こわいところです。
   *   「1230」は 12月30日とも読めますが、金額のこともあります。
   *   日付として外すと読めなくなる書き方なら、元に戻して読み直します。
   *   記録が1本 消えるほうが、日付が1日ずれるより ずっと重いためです。
   */
  const f = P('梅田\n21:30\n1230', SENT);
  ok(f && f.money === 1230, '★★★金額しか無い行は、日付にしない（記録を落とさない）', f && f.money);
  ok(f && ymd(f.bizDate) === '2026-12-03', '　 営業日は、送った日のまま', f && ymd(f.bizDate));
}

console.log('■ スプシと台帳の、両方に同じ日で入る');
{
  const g = P('梅田\n21:30\n3500\n12/1', SENT);
  /* スプシの行（B列＝営業日） */
  const C_DATE = vm.runInContext('C_DATE', ctx);
  const row = ctx.buildRow_(g);
  ok(ymd(row[C_DATE - 1]) === '2026-12-01', '★★★スプシのB列に 12/1が入る', ymd(row[C_DATE - 1]));
  /* 台帳へ渡すときの形（updDayText_ と同じ「2026-12-01」） */
  ok(ymd(g.bizDate) === '2026-12-01', '★★★台帳へも、同じ営業日で渡る', ymd(g.bizDate));
  /* 二重に入らない合言葉も、書いた日で作られる */
  ok(ctx.dedupKey_('ﾏｰｸ', g.bizDate, g.time, g.money) === 'ﾏｰｸ|2026-12-01|21:30|3500',
    '★★★同じものを2本 入れない合言葉も、書いた日で作る',
    ctx.dedupKey_('ﾏｰｸ', g.bizDate, g.time, g.money));
}

console.log(fail ? ('\n☓ ' + fail + '件 こけました') : '\n✓ すべて通りました');
process.exit(fail ? 1 : 0);
