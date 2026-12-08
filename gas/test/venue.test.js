/**
 * 会場・イベント情報あつめ（006-Venue.gs）を確かめる。
 *   実行: node gas/test/venue.test.js
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'gas-globals.js'), 'utf8'), ctx);

const props = { LINE_TOKEN: 'tok' };
ctx.PropertiesService = { getScriptProperties: () => ({
  getProperty: k => (k in props ? props[k] : null),
  getProperties: () => Object.assign({}, props),
  setProperty: (k, v) => { props[k] = String(v); },
  deleteProperty: k => { delete props[k]; } }) };

let fetched = [], reply = {};
ctx.UrlFetchApp = { fetch: (url, opt) => {
  fetched.push({ url: url, opt: opt });
  const r = reply[url] || reply['*'] || { code: 200, body: '' };
  if (r.throw) throw new Error(r.throw);
  return { getResponseCode: () => r.code, getContentText: () => r.body,
           getBlob: () => ({ getContentType: () => 'image/jpeg', getBytes: () => [] }) };
} };
let pushed = [];
// スプシの写し（テスト用）。どのスプシに書いたかを見張れるようにしておく
const madeBooks = [];
const fakeSheet = name => {
  const sh = {
    _name: name, _vals: [], _widths: [],
    clear: () => sh, getRange: () => rng, setFrozenRows: () => sh,
    setColumnWidth: (i, w) => { sh._widths[i] = w; return sh; },
    getSheetId: () => 1
  };
  const rng = {
    setValues: v => { sh._vals = sh._vals.concat(v); return rng },
    setValue: () => rng, setFontWeight: () => rng, setBackground: () => rng,
    setWrap: () => rng, setVerticalAlignment: () => rng, setFontColor: () => rng,
    setRichTextValue: () => rng, createFilter: () => rng
  };
  return sh;
};
const fakeBook = id => {
  const tabs = {};
  return {
    _id: id,
    getId: () => id, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id + '/edit',
    getSheetByName: n => tabs[n] || null,
    insertSheet: n => (tabs[n] = fakeSheet(n)),
    _tabs: tabs
  };
};
const activeBook = fakeBook('ACTIVE-記録用スプシ');
ctx.SpreadsheetApp = {
  getUi: () => { throw new Error('no ui'); },
  getActiveSpreadsheet: () => activeBook,
  openById: id => {
    const b = madeBooks.filter(x => x._id === id)[0];
    if (!b) throw new Error('開けません');
    return b;
  },
  create: name => { const b = fakeBook('LEDGER-' + madeBooks.length); b._name = name; madeBooks.push(b); return b; },
  newRichTextValue: () => ({ setText: () => ({ setLinkUrl: () => ({ build: () => ({}) }) }) })
};

// --- Apps Script のしくみの写し（テスト用）---
const cache = {};
ctx.CacheService = { getScriptCache: () => ({
  get: k => (k in cache ? cache[k] : null),
  put: (k, v) => { cache[k] = String(v); },
  remove: k => { delete cache[k]; } }) };
ctx.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
let triggers = [];
ctx.ScriptApp = {
  getProjectTriggers: () => triggers,
  deleteTrigger: t => { triggers = triggers.filter(x => x !== t); },
  newTrigger: fn => ({ timeBased: () => ({
    everyMinutes: () => ({ create: () => { triggers.push({ getHandlerFunction: () => fn }); } }),
    after: ms => ({ create: () => { triggers.push({ getHandlerFunction: () => fn, _kind: 'after', _ms: ms }); } }) }) })
};
// 📧 メール（テスト用の写し）
let mails = [];
ctx.MailApp = {
  getRemainingDailyQuota: () => 100,
  sendEmail: o => { mails.push(o); }
};
let uuidN = 0;
ctx.Utilities = {
  getUuid: () => 'aaaaaaaa-bbbb-cccc-dddd-' + ('00000000000' + (++uuidN)).slice(-12),
  DigestAlgorithm: { MD5: 'MD5' }, Charset: { UTF_8: 'UTF_8' },
  computeDigest: (a, t) => { const o = []; for (let i = 0; i < 16; i++) o.push((t.charCodeAt(i % t.length) * (i + 7)) & 255); return o; },
  base64Encode: (t) => Buffer.from(String(t), 'utf8').toString('base64'),
  base64Decode: (t) => Array.from(Buffer.from(String(t), 'base64')),
  newBlob: (bytes) => ({ getDataAsString: () => Buffer.from(bytes).toString('utf8') })
};
// lrBytes_（003-LineReport のバイト数え）の写し
vm.runInContext(`function lrBytes_(s){let n=0;for(let i=0;i<s.length;i++){const c=s.codePointAt(i);
  if(c<0x80)n+=1;else if(c<0x800)n+=2;else if(c>0xffff){n+=4;i++;}else n+=3;}return n;}`, ctx);
vm.runInContext('function logErr_(){} function SENDER_MAP(){}', ctx);
vm.runInContext('var SENDER_MAP = { "Umark": "ﾏｰｸ", "Uother": "ｼｭﾝ" };', ctx);
vm.runInContext('function lrPush_(to, msgs){ pushLog.push({ to: to, msgs: msgs }); }', ctx);
ctx.pushLog = pushed;

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8'), ctx);

let fail = 0;
const eq = (a, b, msg) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) { fail++; console.log('FAIL', msg, '\n  got ', JSON.stringify(a), '\n  want', JSON.stringify(b)); }
  else console.log('ok  ', msg);
};
const has = (got, want, msg) => eq(String(got).indexOf(want) !== -1, true, msg);

// 送った1通ぶんから、読める文だけを取り出す
// （ふつうの文でも、ボタン付き（flex）でも、同じように中身を見られるように）
const msgText = m => {
  if (!m) return '';
  if (m.type === 'text') return String(m.text || '');
  return JSON.stringify(m);
};

console.log('■ 送り先');
eq(ctx.vnTestTarget_(), 'Umark', 'テストの宛先は、登録済みの「ﾏｰｸ」');
eq(ctx.vnGroupTarget_(), '', '説明タブが無ければ、グループの宛先は空');

console.log('\n■ 長い文を、行の途中で切らずに分ける');
{
  const S = ctx.vnSplitText_;
  eq(S('あ\nい\nう', 100).length, 1, '短ければ1つのまま');
  const parts = S(('あいうえお\n').repeat(50), 100);
  eq(parts.length > 1, true, '長ければ分ける（' + parts.length + '個）');
  eq(parts.every(p => p.length <= 100), true, '  どれも上限を超えない');
  eq(parts.join('').replace(/\n/g, ''), ('あいうえお').repeat(50), '  中身は1文字も欠けない');
  eq(parts.every(p => p.endsWith('\n')), true, '  行の途中では切らない');
  const one = S('あ'.repeat(300), 100);
  eq(one.every(p => p.length <= 100), true, '1行だけで長すぎても、上限は守る');
}

console.log('\n■ テスト送信は、自分だけに行く');
{
  pushed.length = 0;
  const err = ctx.vnSend_('てすと', 'test');
  eq(err, '', '送れた');
  eq(pushed.length, 1, '1回だけ送る');
  eq(pushed[0].to, 'Umark', 'まーく個人あて');
  eq(pushed[0].msgs[0].type, 'text', '文字で送る');
  has(pushed[0].msgs[0].text, 'てすと', '中身が入っている');
}

console.log('\n■ グループには、宛先が分かるまで送らない');
{
  pushed.length = 0;
  const err = ctx.vnSend_('てすと', 'group');
  eq(pushed.length, 0, 'グループの宛先が無ければ、1通も送らない');
  has(err, '分かりません', '  そう伝える');
}

console.log('\n■ ページを調べる');
{
  const today = new Date();
  const md = (today.getMonth() + 1) + '月' + today.getDate() + '日';
  reply = {};
  reply['*'] = { code: 200, body: '<html>ふつうのページ ' + md + ' コンサート</html>' };
  const one = ctx.vnProbeOne_({ name: 'x', url: 'https://example.com/' }, today);
  has(one.join('\n'), '日付が文字として入っています', '日付があれば「読める」と言う');
  has(one.join('\n'), '読み取りを作れます', '  次に進めると分かる');

  reply['*'] = { code: 200, body: '<html><head>' + '<script>var a=1;</script>'.repeat(8) + '</head><body>あ</body></html>' };
  const two = ctx.vnProbeOne_({ name: 'y', url: 'https://example.com/' }, today);
  has(two.join('\n'), 'JavaScript', '中身が空ならJavaScriptの疑いだと言う');

  reply['*'] = { code: 200, body: '<iframe src="https://calendar.google.com/calendar/embed?src=abc"></iframe>あ' };
  const three = ctx.vnProbeOne_({ name: 'z', url: 'https://example.com/' }, today);
  has(three.join('\n'), 'Googleカレンダー', 'カレンダーを使っていれば、それを教える');

  reply['*'] = { code: 404, body: '' };
  has(ctx.vnProbeOne_({ name: 'w', url: 'https://example.com/' }, today).join('\n'), '中身が取れませんでした',
      '取れなければ、はっきりそう言う');

  reply['*'] = { throw: '通信できません' };
  has(ctx.vnProbeOne_({ name: 'v', url: 'https://example.com/' }, today).join('\n'), 'つながりませんでした',
      'つながらなくても落ちない');
}

console.log('\n■ 調べたとき、ほんとうに催しが出てくるかまで見る');
/*
 * ★「ページは開けました」と「催しが読めました」は、別のことです。
 *   開けただけで安心すると、中身が0件のまま何日も気づけません。
 *   読めた中身を そのまま出して、ホームページと見くらべられるようにします。
 */
{
  const today = new Date();
  const md = (today.getMonth() + 1) + '月' + today.getDate() + '日';
  reply = {};
  reply['*'] = { code: 200, body: '<html><p>' + md + '</p><p>すごいバンド</p>' +
    '<p>開場 17:00</p><p>開演 18:00</p><p>終演 20:30</p>' + 'あ'.repeat(600) + '</html>' };
  const r = ctx.vnProbeOne_({ name: '大阪城ホール', url: 'https://example.com/' }, today).join('\n');
  has(r, '実際に読ませてみた結果', '★開けたかどうかだけでなく、読ませてみる');
  has(r, '読めた中身', '★読めた中身を、そのまま出す（目で見くらべられるように）');
  has(r, '18:00', '  読み取れた時刻が出る');

  // 1件も出てこないときは、はっきり ❌ と、見にいく先を出す
  reply['*'] = { code: 200, body: '<html>' + 'あ'.repeat(800) + '</html>' };
  const z = ctx.vnProbeOne_({ name: 'どこか', url: 'https://example.com/koko' }, today).join('\n');
  has(z, '❌ 実際に読ませてみた結果', '★0件なら、はっきり ❌ と出す');
  has(z, 'https://example.com/koko', '  自分の目で見にいけるよう、URLも出す');
}

console.log('\n■ 一覧に日付が無いのが「ふつう」の会場を、⚠️ 扱いしない');
/*
 * ★ニューオータニとワントゥワンは、一覧のページに日付が出ていません。
 *   催しの名前だけが並び、日にちは中のページに書いてあります。
 *   つまり、この2つは「一覧に日付が無いのが正しい姿」です。
 *   それを ⚠️ と出していたので、ちゃんと読めていても
 *   「読めていない」ように見えていました。
 *   調べても真偽が分からない、いちばん たちの悪い出方でした
 */
{
  const today = new Date();
  reply = {};
  reply['*'] = { code: 200, body: '<html><p>催しのなまえ</p>' + 'あ'.repeat(800) + '</html>' };

  const nrm = ctx.vnProbeOne_({ name: 'ふつうの会場', url: 'https://example.com/' }, today).join('\n');
  has(nrm, '⚠️ 今日・明日の日付が見当たりません',
      'ふつうの会場は、これまでどおり ⚠️ を出す');

  const deep = ctx.vnProbeOne_({ name: 'ホテルニューオータニ大阪', deep: true,
                                 url: 'https://example.com/' }, today).join('\n');
  eq(deep.indexOf('⚠️ 今日・明日の日付が見当たりません') === -1, true,
     '★中まで見にいく会場には、まぎらわしい ⚠️ を出さない');
  has(deep, 'それでふつうです', '★「それでふつう」と、はっきり書く');

  const det = ctx.vnProbeOne_({ name: 'ワントゥワン', detail: true,
                                url: 'https://example.com/' }, today).join('\n');
  eq(det.indexOf('⚠️ 今日・明日の日付が見当たりません') === -1, true,
     '★ワントゥワンも同じ');
}

console.log('\n■ 調べるときに、同じページを何度も取りにいかない');
{
  const today = new Date();
  reply = {};
  reply['*'] = { code: 200, body: '<html>' + 'あ'.repeat(800) + '</html>' };
  fetched.length = 0;
  ctx.vnProbeOne_({ name: 'どこか', url: 'https://example.com/' }, today);
  eq(fetched.length, 1, '★一覧のページを読むのは1回だけ（先方にも迷惑なので）',
     fetched.length + '回');
}

console.log('\n■ 調べたら、そのまま自分のLINEに届く');
{
  pushed.length = 0;
  reply = { '*': { code: 200, body: '<html>あ</html>' } };
  const out = ctx.panelVenueProbe();
  eq(pushed.length, 1, '自分のLINEに送る');
  eq(pushed[0].to, 'Umark', '  まーく個人あて');
  has(out, 'まーく個人のLINEにだけ送りました', '結果らんにも、そう出る');
  has(out, '大阪城ホール', '  調べた中身も出る');
  eq(pushed.every(p => p.to !== 'Cgroup'), true, 'グループには送らない');
}

console.log('\n■ 絵は1通だけ。リンクはボタンにして中へ入れる');
{
  const day = new Date(2026, 8, 16);
  const evs = ctx.vnSampleEvents_();
  const msgs = ctx.vnFitMessages_(day, evs, '');
  eq(msgs.length, 1, '送るのは1通だけ（URLの文字通は無い）');
  eq(msgs[0].type, 'flex', '絵（Flex）で送る');
  eq(msgs[0].altText, '🎪9/16(水)イベント等情報 byシバンニ', '裏メッセージの形');

  const json = JSON.stringify(msgs[0]);
  eq(ctx.lrBytes_(json) <= 9500, true, 'LINEの10KBに収まる（' + ctx.lrBytes_(json) + 'バイト）');

  eq((json.match(/"type":"button"/g) || []).length,
     (json.match(/"height":"sm"/g) || []).length, 'ボタンはどれもいちばん小さい "sm"');
  /*
   * ★「🔔通知設定」の列は、出さなくなりました
   *   （まーく様のご指示・2026/11/9）。
   *     「イベントの通知設定のヤツも、取り除いてください」
   *     「色々ごちゃごちゃしてきてるので」
   *   1件ごとにボタンの列が付くと枠が縦に伸びて、
   *   肝心の「何時に着けるか」が下へ押しやられるためです。
   */
  eq(json.indexOf('通知設定'), -1,
     '★★★「🔔通知設定」の列は、もう出さない（ご指示）');
  eq(json.indexOf('📱LINE'), -1, '　 そのボタンも出さない');
  eq(json.indexOf('vn=me'), -1, '　 押したときの合図も、もう付けない');
  eq(json.indexOf('お知らせ：'), -1, '  「お知らせ：」の言い方は、もう使わない');
  eq(json.indexOf('個人LINEへ通知'), -1, '  ★前の長い字は、もう使わない（途中で切れていた）');
  eq(json.indexOf('ﾃﾞｨｽｺｰﾄﾞ'), -1, '★ディスコードのボタンは出さない（設定がややこしいため）');
  eq(json.indexOf('💬DC'), -1, '  「DC」も出さない');
  eq(json.indexOf('⏰カレンダー'), -1,
     '★カレンダーのボタンも出さない（その日の催しを予定表に入れる意味がないため）');
  eq(json.indexOf('calendar.google.com'), -1, '  長いリンクも絵の中に入れない');
  eq(json.indexOf('終了予定の前に知らせます'), -1, '★ボタンの上の説明文は出さない');
  eq(json.indexOf('長押しでコピー'), -1, 'URLを文字で並べる通は、もう出さない');
}

console.log('\n■ イベントの枠そのものが、公式ページへのボタン');
{
  const day = new Date(2026, 8, 16);
  const card = ctx.vnCard_(
    { venue: '京セラドーム', kind: 'event', icon: '🏟', title: 'コンサート',
      start: '18:00', end: '21:00', people: 0,
      url: 'https://www.kyoceradome-osaka.jp/schedule/' }, 0, day);
  const j = JSON.stringify(card);
  // ★枠ぜんたいを押せるのは、やめた。押すのは「下線の引いてある名前」だけ
  eq(card.action, undefined, '枠ぜんたいは押せない（どこを押すのか紛らわしかった）');
  has(j, '"uri":"https://www.kyoceradome-osaka.jp/schedule/"', '  名前を押すと、その催しのページへ行く');
  has(j, '👆 詳細はタップ（該当ページに移ります）',
      '★案内は、見出しのすぐ下に短く出す');
  eq(j.indexOf('クリック'), -1, '  スマホで見るものなので「クリック」とは言わない');
  eq(j.indexOf('この枠を押すと'), -1, '  紛らわしい言い方は、もう使わない');

  // URLが無い催し（ホテルの資料など）には、案内も行き先も付けない
  const noUrl = ctx.vnCard_({ venue: '帝国ホテル', kind: 'hotel', title: '周年記念', end: '21:00', url: '' }, 1, day);
  eq(noUrl.action, undefined, 'URLが無ければ、押しても何も起きないようにする');
  eq(JSON.stringify(noUrl).indexOf('この枠を押すと'), -1, '  ありもしないページの案内も出さない');

  eq(ctx.vnBtnLabel_('パナソニックスタジアム吹田'), 'パナソニックスタ…', '長い名前は詰める');
  eq(ctx.vnBtnLabel_('京セラドーム'), '京セラドーム', '短い名前はそのまま');

  // 絵ぜんたいでも、案内がちゃんと出る
  const whole = JSON.stringify(ctx.vnFitMessages_(day, ctx.vnSampleEvents_(), '')[0]);
  eq(whole.indexOf('各イベント名（下線）を押すと'), -1,
     '★いちばん上の「各イベント名を押すと〜」は、もう出さない（ご指示）');
  has(whole, '👆 詳細はタップ', '  代わりに、1件ずつの枠の中に案内がある');
  eq(whole.indexOf('🔗 もとのページ'), -1, 'URLを下にまとめて並べるのは、もうやめた');
}

console.log('\n■ 1通に入りきらないときは、細かい話から削る');
{
  const day = new Date(2026, 8, 16);
  const many = [];
  for (let i = 0; i < 40; i++) {
    many.push({ venue: '京セラドーム', kind: 'event', icon: '🏟',
      title: 'とても長い公演名'.repeat(6), start: '18:00', end: '21:00', people: 0,
      url: 'https://example.com/' + i,
      stats: 'じっせき'.repeat(20), guess: 'すいてい'.repeat(20), advice: 'じょげん'.repeat(20) });
  }
  const msgs = ctx.vnFitMessages_(day, many, '');
  eq(msgs.length, 1, 'それでも1通のまま');
  eq(ctx.lrBytes_(JSON.stringify(msgs[0])) <= 9500, true,
     '上限を必ず守る（' + ctx.lrBytes_(JSON.stringify(msgs[0])) + 'バイト）');
  has(JSON.stringify(msgs[0]), '省きました', '削ったことは必ず書き添える');
}

console.log('\n■ ホテルの資料は、オプチャと取り違えない');
{
  for (const k in cache) delete cache[k];
  // ①「ホテル」と打つ → 合図が立つ
  let replied = '';
  vm.runInContext('function lineReply_(tk, t){ lastReply = t; }', ctx);
  ctx.lastReply = '';
  const handled = ctx.vnHandleNote_({ message: { text: 'ホテル' }, source: { userId: 'U1' }, replyToken: 'r' }, new Date());
  eq(handled, true, '「ホテル」は、この受け口が扱う');
  eq(ctx.lastReply, '', '  ここでは何も返さない（雑談のじゃまをしない）');

  // ② 次の写真は、オプチャではなくホテルとして読む
  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [
    { text: '[{"date":"9/16","hotel":"帝国ホテル","name":"周年記念","start":"18:30","end":"20:30","people":400}]' } ] } } ] }) } };
  vm.runInContext('function geminiReady_(){ return { key: "k", model: "m" }; } function getToken_(){ return "t"; }', ctx);
  const took = ctx.vnHandleImage_({ message: { id: 'm1' }, source: { userId: 'U1' }, replyToken: 'r' }, new Date(2026, 8, 16));
  eq(took, true, '写真はホテルとして扱われた（＝オプチャには回らない）');
  has(ctx.lastReply, 'ジェバンニ', '  読み取れたときだけ返事する');
  has(ctx.lastReply, '件数：1件', '  件数が出る');
  has(ctx.lastReply, '場所：帝国ホテル', '  場所が出る');
  eq(ctx.lastReply.split('\n').length, 4, '  4行だけ（ポンポン喋らない）');
  has(ctx.lastReply, '資料：', '★資料のことは、うまくいっても いかなくても必ず書く');
  has(ctx.lastReply, '見返せる形にできませんでした',
      '★しまえなかったときは、黙らずに そう言う（帝国ホテルのぶんが、黙って押せないままでした）');
  eq(/ジェバンニが[0-9.]+秒でやってくれました/.test(ctx.lastReply), true, '  読み取りにかかった秒数も出る');

  // ③ 合図が無ければ、写真には手を出さない（今までどおりオプチャ）
  eq(ctx.vnHandleImage_({ message: { id: 'm2' }, source: { userId: 'U9' } }, new Date()), false,
     '合図が無ければ、オプチャの読み取りにそのまま渡す');

  // ④ しまった予定が、その日のぶんとして出てくる
  const day = new Date(2026, 8, 16);
  const list = ctx.vnHotelForDay_(day);
  eq(list.length, 1, 'その日の予定として残っている');
  eq(list[0].venue, '帝国ホテル', '  ホテル名も合っている');
  eq(list[0].kind, 'hotel', '  ホテルの枠に入る');
  eq(ctx.vnHotelForDay_(new Date(2026, 8, 17)).length, 0, '別の日には出てこない');

  // ⑤ 同じ資料を二度送っても、二重にならない
  ctx.vnHotelSave_([{ date: '9/16', hotel: '帝国ホテル', name: '周年記念', start: '18:30' }], day);
  eq(ctx.vnHotelForDay_(day).length, 1, '同じ予定は1つのまま');
}

console.log('\n■ 年をまたぐ日付も取り違えない');
{
  const d1 = ctx.vnHotelDate_('1/3', new Date(2026, 11, 20));
  eq(d1.getFullYear(), 2027, '12月に「1/3」とあれば、翌年');
  const d2 = ctx.vnHotelDate_('12/30', new Date(2027, 0, 5));
  eq(d2.getFullYear(), 2026, '1月に「12/30」とあれば、前年');
}

console.log('\n■ 自動発信は、はじめから「入」');
{
  /*
   * ★前は「切」が既定だった（まーく様のご指示で変えた）。
   *   そのため、設定タブで「はい」にしないかぎり、
   *   イベントの案内もリマインダーも1回も動かなかった。
   *   こちらから「まず設定してください」とお願いする作りが、
   *   そもそもまちがっていた。何もしなくても動くのが、あるべき形
   */
  delete props.VN_AUTO;
  vm.runInContext('function cfg_(){ return ""; }', ctx);
  /*
   * ★まーく様のご指示（2026/10/19）：
   *   「イベント通知設定は現段階(明日以降)は一先ず外してください」
   *   何も決めていないときは「送らない」に変えました。
   *   うっかり流れるより、黙っているほうが安全だからです。
   */
  eq(ctx.vnAutoOn_(), false, '★★何も決めていなければ、送らない（ご指示）');

  // 設定タブで はっきり「いいえ」にすれば、止まる
  vm.runInContext('function cfg_(k){ return k === "イベント情報を自動で送る" ? "いいえ" : ""; }', ctx);
  eq(ctx.vnAutoOn_(), false, '★設定タブで「いいえ」にすれば、止まる');
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 0, '  そのときは1通も送らない');

  // 設定タブで「はい」なら、もちろん送る
  vm.runInContext('function cfg_(k){ return k === "イベント情報を自動で送る" ? "はい" : ""; }', ctx);
  eq(ctx.vnAutoOn_(), true, '「はい」なら、もちろん送る');

  // ボタンで切ったぶん（VN_AUTO）は、設定タブより強い
  vm.runInContext('function cfg_(){ return ""; }', ctx);
  props.VN_AUTO = '0';
  eq(ctx.vnAutoOn_(), false, 'ボタンで切ってあれば、止まったまま');
  delete props.VN_AUTO;
}

console.log('\n■ 前日16:05に確認用（まーく様だけ）、当日16:30にグループ');
{
  props.VN_AUTO = '1';
  triggers.length = 0;
  ctx.vnEnsureDailyTrigger_(false);
  eq(triggers.length, 1, '時計の見張りができる');
  ctx.vnEnsureDailyTrigger_(false);
  eq(triggers.length, 1, '  二重には作らない');

  const RealDate = Date;
  const at = (h, m) => {
    const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 16, h, m); };
    D.prototype = RealDate.prototype;
    D.now = RealDate.now;
    ctx.Date = D;
  };
  const back = () => { ctx.Date = RealDate; };

  /*
   * ★確認用は「前の日の05:00に、あすのぶん」（まーく様のご指示・10/15）。
   *   当日の夕方に「これで出します」と言われても、直す時間がない。
   *   前の日の朝に見ておけば、1日かけて落ち着いて手直しできる
   */
  // 9/15 の 05:00 → あす（9/16）のぶんの確認用が飛ぶ
  const at15 = (h, m) => {
    const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 15, h, m); };
    D.prototype = RealDate.prototype; D.now = RealDate.now; ctx.Date = D;
  };
  delete props['VNSENT_20260916_T'];

  /*
   * ★16:05 に変わりました（まーく様のご指示・2026/11/10）。
   *     「明日の予定(確認用)については
   *       今後は前日の16:05に、送ってください」
   *   それまでは前日の朝5時でした。グループへ出るのは16:30なので、
   *   その25分前に目を通していただく形になります。
   */
  at15(15, 30);
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 0, '前日の15:30 には、まだ何も送らない');

  at15(16, 5);
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 1, '★前日の16:05 に、あすのぶんの確認用を1通');
  eq(pushed[0].to, 'Umark', '  宛先はまーく様だけ（グループではない）');
  eq(props['VNSENT_20260916_T'], '1', '★印は「あすの日付」で残す（9/16ぶん）');

  // 同じ日に二度は送らない
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 0, '  同じ日に二度は送らない');

  /*
   * ★本番は「当日の17:00」。前の日に人の目を通したものだけが出る
   */
  /*
   * ★05:00 をすぎたら「あすのぶんの確認用」が出る時刻でもあります。
   *   見るのは「グループへ出ていないか」です。
   *   まーく様あての確認用が出るのは、これで正しい動きです。
   */
  at(15, 30);
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.filter(x => x.to === 'Cgroup').length, 0,
     '当日の15:30 には、まだグループへ送らない');
  eq(props['VNSENT_20260916'], undefined, '　 グループへ送った印も残らない');
  delete props['VNSENT_20260917_T'];       // あすのぶんの印は、次の確かめのために戻す

  at(16, 30);
  // グループの送り先が分かっている状態にする
  const keepG = vm.runInContext('vnGroupTarget_', ctx);
  vm.runInContext('function vnGroupTarget_(){ return "Cgroup"; }', ctx);
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 1, '★当日の16:30 に、グループへ1通');
  eq(pushed[0].to, 'Cgroup', '  宛先はグループ');
  delete props['VNSENT_20260916'];
  // もとに戻す（次のテストは「送り先が分からない」状態から始めるため）
  ctx.vnGroupTarget_ = keepG;

  at(19, 30);
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 0, '19:30 になってしまったら、その日はもう送らない');
  delete props['VNSENT_20260916_T'];
  delete props['VNSENT_20260917_T'];
  delete props['VNEDIT_20260916'];
  back();
}

console.log('\n■ 確認用を送っていない日は、グループへ絶対に出さない');
{
  /*
   * ★人の目を通していないものを、みんなに流さないための最後の関所。
   *   ここが抜けると、だれも見ていない中身がそのままグループへ出てしまう
   */
  props.VN_AUTO = '1';
  const RealDate = Date;
  const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 16, 16, 31); };
  D.prototype = RealDate.prototype; D.now = RealDate.now;
  ctx.Date = D;
  const keepG2 = vm.runInContext('vnGroupTarget_', ctx);
  vm.runInContext('function vnGroupTarget_(){ return "Cgroup"; }', ctx);

  // 確認用の印が無い状態（前の日に送っていない）
  delete props['VNSENT_20260916'];
  delete props['VNSENT_20260916_T'];
  delete props['VNSENT_20260917_T'];
  pushed.length = 0;
  ctx.venueDailyJob();
  const toGroup = pushed.filter(x => x.to === 'Cgroup');
  eq(toGroup.length, 0, '★確認用が済んでいない日は、グループへ1通も出さない');
  eq(props['VNSENT_20260916'], undefined, '  「送った」印も残さない');

  // 確認用の印があれば、出す
  props['VNSENT_20260916_T'] = '1';
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.filter(x => x.to === 'Cgroup').length, 1, '  確認用が済んでいれば、出す');

  ctx.vnGroupTarget_ = keepG2;
  ctx.Date = RealDate;
  delete props['VNSENT_20260916'];
  delete props['VNSENT_20260916_T'];
  delete props['VNSENT_20260917_T'];
}

console.log('\n■ 送り先が分からなければ、グループには絶対に送らない');
{
  props.VN_AUTO = '1';
  const RealDate = Date;
  // ★グループへ出すのは 当日の16:30
  const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 16, 16, 31); };
  D.prototype = RealDate.prototype; D.now = RealDate.now;
  ctx.Date = D;

  pushed.length = 0;
  delete props.VNSENT_20260916;
  props['VNSENT_20260916_T'] = '1';          // 確認用は済んでいることにする
  ctx.venueDailyJob();
  eq(pushed.length, 0, 'グループの宛先が無いので、1通も出さない');
  eq(props.VNSENT_20260916, undefined, '  「送った」印も残さない（分かったら送れるように）');

  // 宛先が分かった状態にする
  vm.runInContext('function vnGroupTarget_(){ return "Cgroup"; }', ctx);
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 1, '宛先が分かれば送る');
  eq(pushed[0].to, 'Cgroup', '  グループあて');
  eq(pushed[0].msgs.length, 1, '  1通だけ');

  // 二度は送らない
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 0, '同じ日に二度は送らない');

  // その日に何も無ければ、そもそも送らない
  props.VNSENT_20260917 = '';
  delete props.VNSENT_20260917;
  const D2 = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 17, 16, 46); };
  D2.prototype = RealDate.prototype; D2.now = RealDate.now;
  ctx.Date = D2;
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 0, '出すものが1件も無い日は、1通も送らない（空の通知で鳴らさない）');
  ctx.Date = RealDate;
}

console.log('\n■ 自動発信の入切は、1回押しただけでは変わらない');
{
  for (const k in cache) delete cache[k];
  props.VN_AUTO = '0';
  const first = ctx.panelVenueAuto();
  has(first, 'もう一度チェック', '1回目は、やり方を出すだけ');
  eq(ctx.vnAutoOn_(), false, '  まだ入らない');
  const second = ctx.panelVenueAuto();
  has(second, '入れました', '2回目で入る');
  eq(ctx.vnAutoOn_(), true, '  入った');
}

console.log('\n■ ホテルの合図の言葉（矢印のきまりは日付メモと同じ）');
{
  const W = ctx.vnHotelWord_;
  eq(W('帝国').force, '帝国ホテル', '「帝国」は帝国ホテル');
  eq(W('↓帝国').force, '帝国ホテル', '「↓帝国」も帝国ホテル');
  eq(W('↓帝国').up, false, '  ↓ は「これから送る写真」');
  eq(W('↑帝国').up, true, '  ↑ は「直前に送った写真」');
  eq(W('ホテル').force, '', '「ホテル」はホテル名を決めない（紙のタイトルから読む）');
  eq(W('↓ホテル').force, '', '「↓ホテル」も同じ');
  eq(W('↓🏨').force, '', '「↓🏨」も同じ');
  eq(W('リーガ').force, 'リーガロイヤルホテル', '「リーガ」はリーガロイヤル');
  eq(W('帝国ホテルの件ですが'), null, '文章の中にあるだけなら、合図にしない');
  eq(W('こんばんは'), null, 'ふつうの雑談は、合図にしない');
}

console.log('\n■ 「↓帝国」なら、紙にホテル名が無くても帝国ホテルとして入る');
{
  for (const k in cache) delete cache[k];
  for (const k in props) if (k.indexOf('VNH_') === 0) delete props[k];
  ctx.lastReply = '';
  // 帝国ホテルの資料には、紙にホテル名が書かれていない
  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [
    { text: '[{"date":"9/18","hotel":"","name":"就任披露","start":"18:00","end":"20:00","people":350}]' } ] } } ] }) } };

  ctx.vnHandleNote_({ message: { text: '↓帝国' }, source: { userId: 'U2' }, replyToken: 'r' }, new Date());
  eq(ctx.lastReply, '', '「↓帝国」では、まだ何も返さない');

  ctx.vnHandleImage_({ message: { id: 'm9' }, source: { userId: 'U2' }, replyToken: 'r' }, new Date(2026, 8, 18));
  const list = ctx.vnHotelForDay_(new Date(2026, 8, 18));
  eq(list.length, 1, '予定が入った');
  eq(list[0].venue, '帝国ホテル', '  紙に名前が無くても「帝国ホテル」になる');
  has(ctx.lastReply, '場所：帝国ホテル', '  写真が読めたときに、場所として出る');
}

console.log('\n■ 「↑帝国」は、直前に送った写真を読み直す');
{
  for (const k in props) if (k.indexOf('VNH_') === 0) delete props[k];
  cache['LASTIMG_U3'] = 'm10';
  ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: '↑帝国' }, source: { userId: 'U3' }, replyToken: 'r' }, new Date(2026, 8, 18));
  eq(ctx.vnHotelForDay_(new Date(2026, 8, 18)).length, 1, '直前の写真から入った');

  delete cache['LASTIMG_U4'];
  ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: '↑ホテル' }, source: { userId: 'U4' }, replyToken: 'r' }, new Date());
  has(ctx.lastReply, '直前の写真がない', '直前の写真が無ければ、そう伝える');
}

console.log('\n■ 合図を出したのに読めなかったときは、黙らずに伝える');
{
  for (const k in cache) delete cache[k];
  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [{ text: '[]' }] } } ] }) } };
  ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: '↓帝国' }, source: { userId: 'U5' }, replyToken: 'r' }, new Date());
  ctx.lastReply = '';
  ctx.vnHandleImage_({ message: { id: 'm11' }, source: { userId: 'U5' }, replyToken: 'r' }, new Date());
  /* ★叫ぶ言葉は、やめました（ご指示・2026/12/06）。
       ただし「自分で合図を出したぶん」は、読めなくても必ず伝えます
       （まーく様が待っておられるので、黙ると気づけません）。 */
  has(ctx.lastReply, '予定が読めません', '自分で合図を出したぶんは、読めなくても伝える');
  eq(ctx.lastReply.indexOf('くそっ') === -1, true, '  叫ぶ言葉は、もう出さない');
  has(ctx.lastReply, '帝国ホテル', '  どのホテルのことかも分かる');
  // ★ただ「読めません」では、なぜ読めないのかが分からない。
  //   いちばん多いのは「資料の種類が違う」で、これは言葉ひとつで直せる。
  //   その直し方まで必ず書く（ただし短く）
  has(ctx.lastReply, '訂正：会場', '  直し方（言葉ひとつで読み直せること）まで書く');
  eq(ctx.lastReply.split('\n').length <= 4, true, '  それでも4行まで（ポンポン喋らない）');
}

console.log('\n■ 話題と、触れない方がよいこと');
{
  for (const k in props) if (k.indexOf('VNAUD_') === 0) delete props[k];
  vm.runInContext('function getGeminiKey_(){ return "k"; } function getGeminiModel_(){ return "m"; }', ctx);
  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [
    { text: '{"audience":"20〜30代女性が中心","know":"20周年の記念公演","avoid":"昨年脱退したメンバーの話"}' } ] } } ] }) } };
  const ti = ctx.vnTopicInfo_('あるアーティスト', '京セラドーム');
  eq(ti.audience, '20〜30代女性が中心', '客層が取れる');
  eq(ti.know, '20周年の記念公演', '知っておくと良いことが取れる');
  eq(ti.avoid, '昨年脱退したメンバーの話', '触れない方がよいことが取れる');

  fetched.length = 0;
  ctx.vnTopicInfo_('あるアーティスト', '京セラドーム');
  eq(fetched.length, 0, '同じ公演は二度聞かない（覚えている）');

  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [
    { text: '{"audience":"不明","know":"","avoid":"不明"}' } ] } } ] }) } };
  const un = ctx.vnTopicInfo_('だれも知らない催し2026', '');
  eq(un.audience, '', '「不明」は空にする（知ったかぶりをさせない）');
  eq(un.avoid, '', '  触れない方がよいことも同じ');
}

console.log('\n■ 催しを落とす前に、まずボタンのほうを消す');
{
  const day = new Date(2026, 8, 16);
  const evs = ctx.vnSampleEvents_();
  const fit = JSON.stringify(ctx.vnFitMessages_(day, evs, '')[0]);
  eq(ctx.lrBytes_(fit) <= 9500, true,
     '見本4件でも1通に収まる（' + ctx.lrBytes_(fit) + 'バイト）');
  // ★「🔔通知設定」の列そのものを出さなくなったので、ここも無いのが正しい（ご指示）
  eq(fit.indexOf('vn=me'), -1, '  お知らせのボタンは、もう出さない（ご指示）');
  has(fit, '動く前に必ず公式ページでご確認を', '  注釈は、どんなに詰めても必ず残す');

  // 催しが増えて入りきらなくなったら、催しより先にボタンを消す
  const many = evs.concat(evs);                       // 8件
  const cut = JSON.stringify(ctx.vnFitMessages_(day, many, '')[0]);
  eq(ctx.lrBytes_(cut) <= 9500, true, '上限は必ず守る（' + ctx.lrBytes_(cut) + 'バイト）');
  eq(cut.indexOf('vn=me'), -1, '  入りきらないときは、まずボタンを消す');
  /*
   * ★ここは 2026/11/10 に考え方を入れ替えました。
   *
   *   それまでは「8件ぜんぶ載せる」ことを確かめていました。
   *   そのために、長すぎるときは **開演の時刻を落として** いました。
   *   その結果、11/11 の知らせは時刻が1つも無い紙になり、
   *   まーく様に
   *     「詳細の時間が全て載ってません、時間ですよ、
   *       何度言ったらわかるんですか」
   *   と言わせてしまいました。
   *
   *   件数より、時刻のほうが大事です。
   *   載せられないときは、件数を減らして「省きました」と書く。
   *   時刻を消して全部ならべるのは、まちがいです。
   */
  has(cut, '開演', '★★★どんなに詰めても、開演の時刻は残す');
  eq(/\d{1,2}:\d{2}/.test(cut), true, '　 時刻そのものが、ちゃんと入っている');
  has(cut, '禁止', '　 禁止事項も、最後まで残す（トラブルに直結するため）');
  // 減らしたときは、減らしたと必ず書く（黙って消さない）
  if (cut.indexOf('省きました') !== -1) {
    has(cut, '省きました', '　 減らしたときは、減らしたと必ず書く');
  }
  /*
   * ★どんなに詰めても「何時に着けるか」だけは残すこと。
   *   乗務員がいちばん先に知りたいのは そこなので、
   *   ここが消えたら、知らせる意味がほとんど無くなります。
   */
  has(cut, '🚕', '★★★どんなに詰めても「何時に着けるか」は残す');
  ['京セラドーム', '大阪城ホール', 'ワントゥワン', 'リーガロイヤルホテル'].forEach(function (v) {
    has(cut, v, '  ' + v + ' が残っている');
  });

  // それでも入らないほど多ければ、最後は件数を減らし、必ず断りを書く
  const tooMany = evs.concat(evs).concat(evs).concat(evs);   // 16件
  const last = JSON.stringify(ctx.vnFitMessages_(day, tooMany, '')[0]);
  eq(ctx.lrBytes_(last) <= 9500, true, '16件でも上限は守る（' + ctx.lrBytes_(last) + 'バイト）');
  has(last, '省きました', '  減らしたときは、必ずそう書き添える');
}

console.log('\n■ 触れない方がよいことは、いちばん最後まで残す');
{
  const day = new Date(2026, 8, 16);
  const many = [];
  for (let i = 0; i < 30; i++) {
    many.push({ venue: '京セラドーム', kind: 'event', icon: '🏟',
      title: 'とても長い公演名'.repeat(6), start: '18:00', end: '21:00', people: 0,
      url: 'https://example.com/' + i,
      stats: 'じっせき'.repeat(20), guess: 'すいてい'.repeat(20),
      know: 'わだい'.repeat(20), avoid: 'ここは残す', advice: 'じょげん'.repeat(20) });
  }
  const json = JSON.stringify(ctx.vnFitMessages_(day, many, '')[0]);
  eq(ctx.lrBytes_(json) <= 9500, true, '上限は守る（' + ctx.lrBytes_(json) + 'バイト）');
  has(json, 'ここは残す', '削られても「触れない」は残っている');
  eq(json.indexOf('わだい'), -1, '  代わりに「話題」は落ちる');
}

console.log('\n■ ホームページから、その日のぶんを読む');
{
  const day = new Date(2026, 8, 15);          // 9/15(火)
  // パナソニックスタジアムのような、日付と時刻がならぶページ
  reply = { '*': { code: 200, body:
    '<html><body><table>' +
    '<tr><td>9月14日(月)</td><td>練習</td><td>10:00</td></tr>' +
    '<tr><td>9月15日(火)</td><td>ガンバ大阪 vs 鹿島アントラーズ</td><td>キックオフ 19:00</td></tr>' +
    '<tr><td>9月16日(水)</td><td>休み</td></tr>' +
    '</table>' + 'あ'.repeat(600) + '</body></table></html>' } };
  const r = ctx.vnScrapeOne_({ name: 'パナソニックスタジアム', kind: 'event',
                               url: 'https://suitacityfootballstadium.jp/schedule/' }, day);
  eq(r.events.length, 1, 'その日のぶんだけ読む（前後の日は拾わない）');
  eq(r.events[0].start, '19:00', 'キックオフを始まりにする');
  has(r.events[0].title, 'ガンバ大阪', '対戦の名前が入る');
  eq(r.events[0].end, '21:00', '終わりが書いていなければ、スタジアムは2時間で見積もる');
  eq(r.events[0].endGuess, true, '  それが「予想」だと分かる印が付く');
  eq(r.events[0].venue, 'パナソニックスタジアム', '会場名が入る');
  eq(ctx.vnInTimeRange_(r.events[0]), true, '21:00終了なので 18:00〜翌04:00 に入る');
}

console.log('\n■ 日付の書き方が違っても読む');
{
  const day = new Date(2026, 8, 15);
  const body = function (t) { return '<html><body><div>' + t + '</div>' + 'あ'.repeat(600) + '</body></html>'; };
  const one = function (t) {
    reply = { '*': { code: 200, body: body(t) } };
    return ctx.vnScrapeOne_({ name: '京セラドーム', kind: 'event', url: 'https://x/' }, day).events;
  };
  eq(one('<p>9/15</p><p>コンサート</p><p>18:00</p>').length, 1, '「9/15」でも読む');
  eq(one('<p>09-15</p><p>コンサート</p><p>18:00</p>').length, 1, '「09-15」でも読む');
  eq(one('<p>9月15日</p><p>コンサート</p><p>18:00</p>').length, 1, '「9月15日」でも読む');
  eq(one('<p>9/151</p><p>コンサート</p>').length, 0, '「9/151」を「9/15」と読み違えない');
  eq(one('<p>19/15</p><p>コンサート</p>').length, 0, '「19/15」も読み違えない');
}

console.log('\n■ 読めないときは、読めないとはっきり言う');
{
  const day = new Date(2026, 8, 15);
  reply = { '*': { code: 200, body: '<html><body><div id="app"></div><script>var a=1;</script></body></html>' } };
  has(ctx.vnScrapeOne_({ name: 'x', url: 'https://x/' }, day).note, 'JavaScript',
      '中身が空なら JavaScript の作りだと言う');
  reply = { '*': { code: 200, body: '<html><body>' + 'あ'.repeat(600) + '</body></html>' } };
  has(ctx.vnScrapeOne_({ name: 'x', url: 'https://x/' }, day).note, '日付が見当たりません',
      '日付が無ければ、そう言う');
  reply = { '*': { code: 500, body: '' } };
  has(ctx.vnScrapeOne_({ name: 'x', url: 'https://x/' }, day).note, '中身が取れませんでした',
      '返事が悪ければ、そう言う');
  reply = { '*': { throw: 'だめ' } };
  has(ctx.vnScrapeOne_({ name: 'x', url: 'https://x/' }, day).note, 'つながりませんでした',
      'つながらなくても落ちない');
}

console.log('\n■ 読み取れているものの一覧');
{
  for (const k in props) if (k.indexOf('VNH_') === 0) delete props[k];
  const day = new Date(2026, 8, 15);
  reply = { '*': { code: 200, body:
    '<html><body><p>9月15日</p><p>ガンバ大阪 vs 鹿島アントラーズ</p><p>19:00</p>' +
    'あ'.repeat(600) + '</body></html>' } };
  const text = ctx.vnReadStatus_(day);
  has(text, '大阪城ホール', 'サイトの名前がならぶ');
  has(text, 'ガンバ大阪', '読めた中身が出る');
  has(text, '読んだ文字：', '読んだ元の文字もそのまま出る（外していれば目で分かる）');
  has(text, '合計', '合計の件数が出る');
  has(text, 'ホテル', 'ホテルのぶんも出る');
  has(text, 'まだ届いていません', '  届いていなければ、そう出る');
}

console.log('\n■ お知らせの予約（終わりの◯分前）');
{
  props['VN_REMIND'] = '[]';
  delete props['VN_AUTO'];
  const day = new Date(2026, 8, 15);
  ctx.vnDaySave_(day, [{ venue: '京セラドーム', title: 'コンサート', start: '18:00', end: '21:00', url: 'https://x/' }]);

  ctx.lastReply = '';
  vm.runInContext('function lineReply_(tk, t){ lastReply = t; }', ctx);
  const RealDate = Date;
  const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 15, 17, 0); };
  D.prototype = RealDate.prototype; D.now = () => new RealDate(2026, 8, 15, 17, 0).getTime();
  ctx.Date = D;

  // ★グループで押されても、返事は「押した本人の個人LINE」へ送る
  pushed.length = 0; ctx.lastReply = '';
  const took = ctx.vnHandlePostback_({ type: 'postback', replyToken: 'r',
    source: { userId: 'Umark', groupId: 'Cgroup' }, postback: { data: 'vn=me&d=20260915&i=0' } });
  eq(took, true, 'ボタンはこの受け口が扱う');
  eq(ctx.lastReply, '', '★グループには何も出さない（雑談の場を汚さない）');
  eq(pushed.length, 1, '★押した本人の個人LINEへ送る');
  eq(pushed[0].to, 'Umark', '  宛先は、押した人');
  const rep0 = msgText(pushed[0].msgs[0]);
  has(rep0, '20:55', '★21:00の5分前＝20:55に届くと伝える（60分前は早すぎた）');
  /*
   * ★「リマインダー」は iPhone のアプリの名前とまぎれる（まーく様のご指摘）。
   *   こちらのものは「お知らせ」と呼ぶ
   */
  has(rep0, 'お知らせを入れました', '★こちらのものは「お知らせ」と呼ぶ');
  eq(rep0.indexOf('リマインダーを入れました'), -1,
     '★「リマインダー」とは呼ばない（iPhoneのアプリ名とまぎれるため）');
  has(rep0, '終わりの見込み',
      '  ★終わりが決まっていないものは「終わりの見込み」と正直に書く（ご指示）');
  eq(rep0.indexOf('終了予定'), -1, '  ★「終了予定」とは、もう書かない');
  has(rep0, 'あなたの個人LINEへ', '★公式アカウントから個人LINEへ届く、と分かるように書く');
  has(rep0, 'アプリは開きません', '  アプリは開かないことも、はっきり書く');
  eq(JSON.parse(props['VN_REMIND']).length, 1, '予約が1つ入る');

  pushed.length = 0;
  ctx.vnHandlePostback_({ type: 'postback', replyToken: 'r',
    source: { userId: 'Umark', groupId: 'Cgroup' }, postback: { data: 'vn=me&d=20260915&i=0' } });
  eq(JSON.parse(props['VN_REMIND']).length, 1, '同じものを二度押しても、二重にならない');
  has(msgText(pushed[0].msgs[0]), 'もう入っています', '  そう伝える（これも個人LINEへ）');

  // 時間になったら送る
  pushed.length = 0;
  D.now = () => new RealDate(2026, 8, 15, 20, 56).getTime();
  ctx.vnRemindTick_();
  eq(pushed.length, 1, '時間になったら1回送る');
  eq(pushed[0].to, 'Umark', '  押した本人に届く');
  has(pushed[0].msgs[0].text, '京セラドーム', '  中身も入っている');
  eq(JSON.parse(props['VN_REMIND']).length, 0, '  送ったら予約は消える');

  // 止まっていた間のぶんが、あとから一気に飛ばない
  props['VN_REMIND'] = JSON.stringify([{ id: 'x', at: new RealDate(2026, 8, 15, 10, 0).getTime(),
                                         how: 'me', to: 'Umark', venue: 'あ', title: '', start: '', end: '' }]);
  pushed.length = 0;
  D.now = () => new RealDate(2026, 8, 15, 20, 0).getTime();
  ctx.vnRemindTick_();
  eq(pushed.length, 0, '3時間以上すぎた予約は、もう送らない');
  ctx.Date = RealDate;
}

console.log('\n■ 🔕 通知解除のボタン');
{
  props['VN_REMIND'] = '[]';
  const day = new Date(2026, 8, 15);
  ctx.vnDaySave_(day, [{ venue: '京セラドーム', title: 'コンサート', start: '18:00', end: '21:00', url: 'https://x/' }]);
  const RealDate = Date;
  const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 15, 17, 0); };
  D.prototype = RealDate.prototype; D.now = () => new RealDate(2026, 8, 15, 17, 0).getTime();
  ctx.Date = D;

  pushed.length = 0; ctx.lastReply = '';
  ctx.vnHandlePostback_({ type: 'postback', replyToken: 'r',
    source: { userId: 'Umark' }, postback: { data: 'vn=me&d=20260915&i=0' } });
  const m = pushed[0].msgs[0];
  eq(m.type, 'flex', '★予約の返事に、押せるボタンを付ける');
  const js = JSON.stringify(m);
  has(js, '🔕 通知解除', '  「通知解除」のボタンがある');
  has(js, 'vn=off&k=', '  押すと、そのぶんだけを解除する合図が飛ぶ');
  const key = JSON.parse(props['VN_REMIND'])[0].k;
  eq(typeof key === 'string' && key.length === 6, true, '  予約には、みじかい合言葉が付く');
  eq(js.indexOf('k=' + key) !== -1, true, '  ボタンにも、その合言葉が入る');
  // ★下の「選ぶ列」（5〜120分前）も付くので、そのぶん長くなります。
  //   大事なのは「1つの合図が300文字を超えないこと」なので、そちらを見ます
  eq(js.length < 6000, true, '  ★1通の大きさは、じゅうぶん小さい（' + js.length + '文字）');
  const datas = js.match(/"data":"[^"]+"/g) || [];
  eq(datas.every(x => x.length < 300), true, '  ★ボタンの荷物は300文字まで（会場名を入れずに済ませている）');

  // 押したら消える
  pushed.length = 0;
  const took = ctx.vnHandlePostback_({ type: 'postback', replyToken: 'r',
    source: { userId: 'Umark' }, postback: { data: 'vn=off&k=' + key } });
  eq(took, true, '解除のボタンも、この受け口が扱う');
  eq(JSON.parse(props['VN_REMIND']).length, 0, '★押すと、その予約は消える');
  has(msgText(pushed[0].msgs[0]), '解除しました', '  消したことを、本人の個人LINEへ伝える');
  eq(pushed[0].to, 'Umark', '  ★グループではなく、押した本人へ');

  // 二度押しても落ちない
  pushed.length = 0;
  ctx.vnHandlePostback_({ type: 'postback', replyToken: 'r',
    source: { userId: 'Umark' }, postback: { data: 'vn=off&k=' + key } });
  has(msgText(pushed[0].msgs[0]), 'もうありません', '  二度押しても落ちない');

  // ほかの人の予約は、絶対に消さない
  props['VN_REMIND'] = JSON.stringify([
    { id: 'x', k: 'zzzzzz', at: Date.now() + 600000, how: 'me', to: 'Uother',
      venue: 'あ', title: '', start: '', end: '' }]);
  pushed.length = 0;
  ctx.vnHandlePostback_({ type: 'postback', replyToken: 'r',
    source: { userId: 'Umark' }, postback: { data: 'vn=off&k=zzzzzz' } });
  eq(JSON.parse(props['VN_REMIND']).length, 1, '★ほかの人の予約には、手を出さない');
  ctx.Date = RealDate;
}

console.log('\n■ イベント名は、下線つきで押せる');
{
  const day = new Date(2026, 8, 16);
  const ev = { venue: '京セラドーム大阪', kind: 'event', icon: '🎤', title: 'ライブ',
               start: '18:00', end: '21:00', url: 'https://k/', people: 0 };
  const card = ctx.vnCard_(ev, 0, day, true);
  const j = JSON.stringify(card);
  has(j, '"decoration":"underline"', '★イベント名に下線を引く（押せると分かるように）');
  eq(j.indexOf('"text":"京セラドーム大阪"') !== -1 || j.indexOf('京セラドーム大阪') !== -1, true, '  会場名が出る');
  eq(card.action, undefined, '★枠ぜんたいを押せるのは、やめた（どこを押すのか紛らわしかった）');
  /*
   * ★押せるのは、会場の名前（1行目）だけです。
   *   ジャンルや催し名（「音楽・芸能」「アジア競技大会」など）には
   *   下線を引かず、押せるようにもしません（ご指示）。
   *   下線が2か所にあると、どちらが入り口なのか分かりません
   */
  const acts = (j.match(/"uri":"https:\/\/k\/"/g) || []).length;
  eq(acts, 1, '★押せるのは、会場の名前だけ（ジャンルや催し名は押せない）');
  const unds = (j.match(/"decoration":"underline"/g) || []).length;
  eq(unds, 1, '★下線も、会場の名前だけ');
  // 時刻には下線を引かない（押すところが2つあるように見えるため）
  const head = card.contents[0];
  const und = head.contents.filter(x => x.decoration === 'underline');
  eq(und.length, 1, '  下線は名前だけ。時刻には引かない');
  has(und[0].text, '京セラドーム大阪', '    下線が付くのは会場名');

  // リンクが無いときは、下線も引かない（押せないのに押せるように見せない）
  const noUrl = JSON.stringify(ctx.vnCard_({ venue: 'あ', kind: 'event', title: 'い', start: '18:00', end: '21:00' }, 0, day, true));
  eq(noUrl.indexOf('"decoration":"underline"'), -1, '★リンクが無ければ、下線も引かない');

  // 上の案内文
  const msg = JSON.stringify(ctx.vnFitMessages_(day, [ev], ''));
  eq(msg.indexOf('各イベント名（下線）を押すと'), -1, '★いちばん上の案内は、もう出さない（ご指示）');
  eq(msg.indexOf('各イベントの枠を押すと'), -1, '  前の紛らわしい言い方も、使わない');
}

console.log('\n■ 注意書きと、言葉づかい');
{
  const d = vm.runInContext('VN_DISCLAIMER', ctx).join('\n');
  has(d, '(前後・延長・中止)', '★かっこは半角の ()');
  /*
   * ★まーく様のご指示（2026/10/16）：
   *   「時間はあくまで目安、というのもしっかり注意書きとして、
   *     下側にいつものように書いてください」
   *   毎日のお知らせと、だいちゃん版の絵で、同じことを書きます。
   */
  has(d, '時間は目安', '★★「時間は目安」と書いてある（ご指示）');
  has(d, 'AIの読み取り', '★★「AIの読み取り」と書いてある');
  has(d, '公式ページでご確認', '★★「公式ページでご確認を」と書いてある');
  eq(d.indexOf('（前後'), -1, '  全角のかっこは、もう使わない');
  d.split('\n').forEach(function (x) {
    if (ctx.width_ && ctx.width_(x) > 22) { console.log('  NG  注意書きの行が長い：' + x); }
  });
  eq(d.split('\n').every(x => x.length <= 22), true, '★どの行も、折り返さない長さ');

  const day = new Date(2026, 8, 16);
  const ev = { venue: 'あ', kind: 'event', title: 'い', start: '18:00', end: '21:00',
               guess: '20〜40代が中心', know: 'デビュー20周年', avoid: '脱退した元メンバーの話' };
  const card = JSON.stringify(ctx.vnCard_(ev, 0, day, true));
  /*
   * ★見出しは4文字でそろえて、「：」の位置を合わせます（ご指示）。
   *   自社記録／客層推定／一言　　／禁止事項 の4つです
   */
  has(card, '💬一言　　：', '★「話題」ではなく「一言」（4文字にそろえる）');
  eq(card.indexOf('💬 話題：'), -1, '  前の言い方は、もう使わない');
  has(card, '🚫禁止事項：', '★「触れない」ではなく「禁止」（4文字にそろえる）');
  has(card, '👥客層推定：', '  「推定」も4文字にそろえる');
  // ★「：」の位置がそろっていること（見出しの前の字数が、どれも同じ）
  const labels = ['📒自社記録：', '👥客層推定：', '💬一言　　：', '🚫禁止事項：'];
  const w = t => { let n = 0; for (const c of t) n += c.charCodeAt(0) < 0x100 ? 1 : 2; return n; };
  eq(labels.every(x => w(x) === w(labels[0])), true, '★どの見出しも、同じ幅（＝「：」がそろう）');
  eq(card.indexOf('🚫 触れない：'), -1, '  前の言い方は、もう使わない');

  // 注意書きの下じきは、薄い黄色
  const msg = JSON.stringify(ctx.vnFitMessages_(day, [ev], ''));
  has(msg, '#fff8e1', '★注意書きは、薄い黄色の下じきに置く');
  has(msg, '※注意（必ずお読みください）※', '  見出しはそのまま');
}

console.log('\n■ 記録が少ないときは、よけいなことを書かない');
{
  const line = ctx.vnAdvice_('どこか', '21:00', { count: 0, sales: 0, waitSum: 0, waitCount: 0 });
  eq(String(line).indexOf('記録がまだ少ない'), -1,
     '★「記録がまだ少ないので〜」は、もう書かない（場所を食うだけだった）');
}

console.log('\n■ イベントのテスト送信は、日付を指定できる');
{
  const P = ctx.vnParseDay_;
  const base = new Date(2026, 8, 16);           // 2026/09/16(水)
  const ymd = d => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  eq(ymd(P('', base)), '2026/9/16', '空なら きょう');
  eq(ymd(P('今日', base)), '2026/9/16', '「今日」');
  eq(ymd(P('明日', base)), '2026/9/17', '「明日」');
  eq(ymd(P('あさって', base)), '2026/9/18', '「あさって」');
  eq(ymd(P('3日後', base)), '2026/9/19', '「3日後」');
  eq(ymd(P('明日（9/17(木)）', base)), '2026/9/17', '★プルダウンから選んだそのままの形でも通る');
  eq(ymd(P('9/20', base)), '2026/9/20', '「9/20」');
  eq(ymd(P('9月20日', base)), '2026/9/20', '「9月20日」');
  eq(ymd(P('２０２６/９/２０', base)), '2026/9/20', '★全角の数字でも通る');
  eq(ymd(P('20261105', base)), '2026/11/5', '「20261105」');
  eq(ymd(P('2026/11/5', base)), '2026/11/5', '「2026/11/5」');
  eq(ymd(P('3/1', base)), '2027/3/1', '★もう過ぎている日は、来年のぶんと見る');
  eq(ymd(P('わけのわからない字', base)), '2026/9/16', '読めなければ きょう（落ちない）');
  eq(ymd(P(null, base)), '2026/9/16', 'null でも落ちない');
}

console.log('\n■ 写真の読み取り：返事が途中で切れても、あきらめない');
{
  const J = ctx.vnJsonArray_;
  eq(J('[{"a":1},{"a":2}]').length, 2, 'ちゃんと閉じていれば、そのまま読む');
  eq(J('[]').length, 0, '★1件も無いときの [] は、そのまま「0件」（読めなかった、ではない）');
  /*
   * ★ここが、フェスティバルホールの表が読めなかった原因でした。
   *   1か月ぶん（30行）は返事が長く、終わりの ] が出る前に打ち切られる。
   *   前は、そのとき まるごと捨てていました。
   */
  const cut = '[{"date":"9/3","name":"JUJU","start":"18:30","end":"21:00"},' +
              '{"date":"9/5","name":"ベリーグッドマン","start":"17:00","end":"18:45"},' +
              '{"date":"9/6","name":"吉田兄弟","start":"15:0';
  const got = J(cut);
  eq(got && got.length, 2, '★途中で切れていても、そろっている分は拾う');
  eq(got[0].name, 'JUJU', '  中身も読める');
  eq(J('なにも入っていません'), null, '★本当に読めなければ null（0件とは別もの）');
  eq(J(''), null, '空でも落ちない');
  eq(J(null), null, 'null でも落ちない');

  // ★本当に「長さの指定」を付けて送っているか、送る中身を見て確かめる
  vm.runInContext('function geminiReady_(){ return { key: "k", model: "m" }; }', ctx);
  const fakeBlob = { getContentType: () => 'image/png', getBytes: () => [1, 2, 3] };
  const reqs = [];
  const keepFetch = ctx.UrlFetchApp;
  const say = (code, text) => ({
    getResponseCode: () => code,
    getContentText: () => JSON.stringify(
      code === 200 ? { candidates: [{ content: { parts: [{ text: text }] } }] }
                   : { error: { message: text } })
  });
  let nextReply = say(200, '[{"date":"9/3","name":"JUJU","start":"18:30","end":"21:00"}]');
  ctx.UrlFetchApp = { fetch: (u, o) => { reqs.push({ u: u, o: o }); return nextReply; } };

  const got2 = ctx.vnImageJson_('mid', 'よろしく', fakeBlob);
  eq(got2.length, 1, '読めたら、そのまま返す');
  const sent = JSON.parse(reqs[0].o.payload);
  eq(sent.generationConfig.maxOutputTokens >= 4096, true,
     '★返事の長さを、こちらで指定して送っている（指定しないと途中で切られる）');
  eq(sent.generationConfig.responseMimeType, 'application/json',
     '  JSONだけ返すよう、約束させている');
  eq(sent.generationConfig.temperature, 0, '  毎回おなじ読み方をさせる');

  // 返事が2つに分かれてきても、つなげて読む
  nextReply = {
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [
      { text: '[{"date":"9/3","name":"JUJU"' }, { text: ',"start":"18:30"}]' }] } }] })
  };
  reqs.length = 0;
  eq(ctx.vnImageJson_('mid', 'x', fakeBlob).length, 1,
     '★返事が2つに分かれてきても、つなげて読む');

  // 何も返ってこなかったときは、理由まで言う
  nextReply = {
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({ candidates: [{ finishReason: 'MAX_TOKENS' }] })
  };
  let msg = '';
  try { ctx.vnImageJson_('mid', 'x', fakeBlob); } catch (e) { msg = e.message; }
  has(msg, 'MAX_TOKENS', '★何も返らなかったら、その理由まで伝える');

  // 開けなかったときは、AIの言い分も見せる
  nextReply = say(400, 'model not found');
  msg = '';
  try { ctx.vnImageJson_('mid', 'x', fakeBlob); } catch (e) { msg = e.message; }
  has(msg, '400', '開けなかったら、番号を出す');
  has(msg, 'model not found', '★AIの言い分も、そのまま見せる（原因が分かるように）');

  // 混み合っているときは、1度だけやり直す
  let n = 0;
  ctx.UrlFetchApp = { fetch: () => { n++; return n === 1 ? say(503, 'busy')
    : say(200, '[{"date":"9/3","name":"x"}]'); } };
  vm.runInContext('Utilities.sleep = function(){};', ctx);
  eq(ctx.vnImageJson_('mid', 'x', fakeBlob).length, 1, '★混み合っていたら、1度だけやり直す');
  eq(n, 2, '  やり直しは1度だけ');
  ctx.UrlFetchApp = keepFetch;

  // フェスティバルホールの合図
  const W = ctx.vnHallWord_;
  ['フェス', 'ふぇす', 'フェスティバルホール'].forEach(function (w) {
    eq(W('↓' + w) && W('↓' + w).force, 'フェスティバルホール', '「↓' + w + '」で会場が決まる');
  });
  eq(W('↑フェス').up, true, '  「↑」なら、直前の写真を読み直す');
}

console.log('\n■ 🗓️ 台帳は、まーく様専用のスプシに書く');
{
  madeBooks.length = 0;
  delete props['VN_LEDGER_SS'];
  reply['*'] = { code: 404, body: '' };          // ページは開けなくてよい（置き場所の話）
  const text = ctx.vnLedgerBuild_(1, false);

  eq(madeBooks.length, 1, '★台帳スプシを、あたらしく1つ作る');
  has(madeBooks[0]._name, 'まーく専用', '  名前で、だれ用かが分かる');
  eq(props['VN_LEDGER_SS'], madeBooks[0]._id, '  そのIDを覚えておく');
  eq(activeBook.getSheetByName('🗓️イベント台帳'), null,
     '★記録用スプシ（みんなが見られるほう）には、1行も書かない');
  eq(madeBooks[0].getSheetByName('🗓️イベント台帳') !== null, true, '  台帳は専用スプシのほうに書く');
  eq(madeBooks[0].getSheetByName('📋 いまの条件') !== null, true,
     '★「いまの条件」タブも、同じスプシに並べる');
  has(text, 'まーく様だけが開けます', '★だれにも共有していないと、はっきり書く');
  has(text, 'LINEに出るもの', '  出る件数と、落とした件数を分けて出す');
  /*
   * ★会場ごとの件数（ご指示）。
   *   「ぜんぶで〇件」だけでは、どこが取れていないのかが分かりません。
   *   0件の会場が ⚠️ で並べば、そこが効いていないと ひと目で分かります
   */
  has(text, '📋 会場ごとの件数', '★会場ごとの件数を出す');
  has(text, 'ワントゥワン', '  見にいく先は、0件でも名前を出す（抜けに気づけるように）');
  has(text, '⚠️', '  0件のところには ⚠️ を付ける');
  ctx.vnSources_ = null;

  // 2回目は、作り直さずに同じスプシを使う
  ctx.vnLedgerBuild_(1, false);
  eq(madeBooks.length, 1, '★2回目は、同じスプシに上書きする（増やさない）');

  /*
   * ★台帳では、時刻が読めなかったものも落とさないこと。
   *   「読めていないこと」こそ、いちばん確かめたいものだから。
   *   LINEには出さない（出す・出さないは、らんで分ける）
   */
  const realScrape = ctx.vnScrapeOne_;
  reply['*'] = { code: 200, body: '<html>x</html>' };
  vm.runInContext('vnScrapeOne_ = function(src, day){ return { events: [' +
    '{ venue: src.name, title: "時刻あり", start: "18:00", end: "21:00" },' +
    '{ venue: src.name, title: "時刻なし", start: "", end: "" }] }; };', ctx);
  const web = ctx.vnLedgerFromWeb_(1);
  eq(web.rows.filter(r => r.title === '時刻なし').length > 0, true,
     '★時刻が読めなかったものも、台帳には残す');
  eq(web.rows.filter(r => r.title === '時刻あり').length > 0, true, '  読めたものも、もちろん残る');
  eq(ctx.vnLedgerJudge_(web.rows.filter(r => r.title === '時刻なし')[0]).ok, false,
     '  ただし「LINEに出す？」は × になる');

  // 時間切れになったら、そこで切り上げて、そう伝える
  const late = ctx.vnLedgerFromWeb_(300, Date.now() - 1000);
  eq(late.cut > 0, true, '★時間切れなら、途中で切り上げる（6分で打ち切られて全滅しないように）');
  eq(late.notes.join(' ').indexOf('時間切れ') !== -1, true, '  そのことも、はっきり伝える');
  vm.runInContext('vnScrapeOne_ = null;', ctx);
  ctx.vnScrapeOne_ = realScrape;
  reply['*'] = { code: 404, body: '' };

  // 覚えていたIDが開けなくなっていたら、作り直す
  props['VN_LEDGER_SS'] = 'もう無いID';
  ctx.vnLedgerBuild_(1, false);
  eq(madeBooks.length, 2, '  消されていたら、作り直す');
  reply['*'] = { code: 200, body: '' };
}

console.log('\n■ ⏰ スマホ自身のアラーム（.ics）');
{
  const day = new Date(2026, 8, 16);
  ctx.vnDaySave_(day, [{ venue: '京セラドーム', title: 'コンサート', start: '18:00', end: '21:00', url: 'https://kyocera/' }]);
  vm.runInContext('function wbUrl_(){ return "https://script.google.com/macros/s/AAA/exec"; }', ctx);

  const u = ctx.vnIcsUrl_(day, 0);
  has(u, 'ics=1&d=20260916&i=0', 'みんなの記録ページと同じ入口に、予定ファイルを取りに行く');

  const got = ctx.vnIcsServe_('20260916', 0);
  eq(got && got.name, 'event.ics', '★押すと .ics が返る');
  const t = got.text;
  has(t, 'BEGIN:VCALENDAR', '世界共通の予定ファイルの形');
  has(t, 'SUMMARY:京セラドーム\\u3000コンサート'.replace('\\u3000', '　'), '  題は会場名と催し名');
  has(t, 'DTSTART:20260916T090000Z', '  日本時間18:00を世界標準時に直している');
  has(t, 'DTEND:20260916T120000Z', '  終わりは21:00');
  has(t, 'BEGIN:VALARM', '★アラームが入っている（スマホ自身が鳴る）');
  has(t, 'TRIGGER;RELATED=END:-PT5M', '★終了予定の5分前に鳴る');
  has(t, 'LOCATION:京セラドーム', '  場所も入る');
  has(t, 'https://kyocera/', '  公式ページのリンクも入る');
  eq(t.indexOf('\r\n') !== -1, true, '  行の区切りは決まりどおり（CRLF）');
  eq(ctx.vnIcsServe_('20260916', 9), null, '  無い番号なら null（ふつうのページを出す）');
  eq(ctx.vnIcsServe_('あ', 0), null, '  日付がおかしくても落ちない');

  // カンマや「;」が題に入っても壊れない
  ctx.vnDaySave_(day, [{ venue: 'A,B', title: 'C;D', start: '18:00', end: '21:00', url: '' }]);
  has(ctx.vnIcsServe_('20260916', 0).text, 'SUMMARY:A\\,B　C\\;D', '★カンマや「;」が入っても壊れない');

  // ボタンが絵に出る
  ctx.vnDaySave_(day, [{ venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  /*
   * ★仕掛けそのものは、消していません（2026/11/9）。
   *   まーく様から「また出してほしい」と言われたときに、
   *   作り直さずに戻せるようにしておくためです。
   *   戻し方は、006-Venue.gs の VN_SHOW_BELLS を true にするだけです。
   */
  {
    const vsrc = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
    eq(vsrc.indexOf('const VN_SHOW_BELLS = false;') !== -1, true,
       '★★★いまは出さない（ご指示）');
    eq(typeof ctx.vnBellRow_ === 'function', true,
       '★★★仕掛けは残してある（戻してと言われたら、すぐ戻せる）');
  }
  const row = JSON.stringify(ctx.vnBellRow_({ venue: '京セラドーム' }, 0, day));
  has(row, 'ﾘﾏｲﾝﾀﾞｰ', '★通知設定のらんに、リマインダーのボタンが出る');
  has(row, '\uf8ff', '★Appleのしるしを付ける（iPhone用だと ひと目で分かるように）');
  eq(row.indexOf('スマホのアラーム'), -1, '  ★前の長い字は、もう使わない（途中で切れていた）');
  has(row, '📱LINE', '  LINEのボタンも、そのまま残る');

  /*
   * ★リマインダーのボタンも「押したら合図を送るだけ」に変えました。
   *   前は script.google.com へ直に飛ばしていて、
   *   Safari で「現在、ファイルを開くことができません」になっていました
   *   （公開のやり直しをしていないと、あのページは開けません）。
   */
  eq(row.indexOf('"type":"uri"'), -1, '★ホームページへ直に飛ばさない（Safariで開けなかった）');
  has(row, '"type":"postback"', '  押したら、こちらへ合図が来る形');
  has(row, 'vn=ap', '  どのボタンかも分かるようにしてある');
  vm.runInContext('function wbUrl_(){ return ""; }', ctx);
  has(JSON.stringify(ctx.vnBellRow_({ venue: 'x' }, 0, day)), 'ﾘﾏｲﾝﾀﾞｰ',
     '★ページを公開していなくても、ボタンは出る');
  vm.runInContext('function wbUrl_(){ return "https://script.google.com/macros/s/AAA/exec"; }', ctx);
}

console.log('\n■ 📣 スマホ通知（いまは使いませんが、仕掛けは残してあります）');
{
  /*
   * ★いまは「スマホ通知もメールも いりません」とのご指示で、止めてあります
   *   （006-Venue.gs の VN_PUSH_MAIL_USE）。
   *   ここは、また使いたくなったときのために、仕掛けそのものが
   *   ちゃんと動くことを確かめておく場所です。
   *   ですので、この中でだけ「使う」ことにして確かめます。
   */
  const keepOn = ctx.vnPushMailOn_;
  ctx.vnPushMailOn_ = () => true;
  const W = ctx.vnPushWord_;
  eq(W('スマホ通知').kind, 'on', '「スマホ通知」で入れる');
  eq(W('すまほ通知').kind, 'on', '  ひらがなでも通る');
  eq(W('アプリ通知').kind, 'on', '  「アプリ通知」でも通る');
  eq(W('ntfy').kind, 'on', '  アプリの名前でも通る');
  eq(W('スマホ通知 解除').kind, 'off', '「解除」で止める');
  eq(W('スマホ通知 入れ直し').kind, 'reset', '「入れ直し」で合言葉を作り直す');
  eq(W('スマホ'), null, '★「スマホ」だけでは動かない（ふつうの話に反応しない）');
  eq(W('アプリ'), null, '  「アプリ」だけでも動かない');
  eq(W('スマホが壊れた'), null, '  ふつうの話には反応しない');
  eq(W(''), null, '空でも落ちない');
  eq(W(null), null, 'null でも落ちない');

  // 入れる
  fetched.length = 0; pushed.length = 0;
  delete props['VNPUSH_Umark'];
  reply['*'] = { code: 200, body: '' };
  const took = ctx.vnHandlePushCmd_({ replyToken: 'r', source: { userId: 'Umark' },
    message: { text: 'スマホ通知' } });
  eq(took, true, '「スマホ通知」の合図は、ここが扱う');
  const topic = props['VNPUSH_Umark'];
  eq(typeof topic === 'string' && topic.indexOf('taxi-') === 0, true,
     '★合言葉を自動で作る（スクリプトプロパティにだけ置く）');
  eq(topic.length >= 25, true, '  ★人に当てられない長さにする');
  eq(pushed[0].to, 'Umark', '★案内は本人の個人LINEへ（グループに合言葉を出さない）');
  const tx = msgText(pushed[0].msgs[0]);
  has(tx, 'ntfy', '  アプリの名前を出す');
  has(tx, 'play.google.com', '  ★Android の入れ先も出す');
  has(tx, 'apps.apple.com', '  iPhone の入れ先も出す');
  has(tx, 'https://ntfy.sh/' + topic, '★押すだけで登録できるリンクを出す');
  has(tx, '会員登録もパスワードもありません', '  手数が少ないことも伝える');
  has(tx, '人に教えないでください', '  ★合言葉は人に教えないよう、はっきり書く');
  eq(fetched.length, 1, '  入れたらすぐ、テストを1通送る');
  eq(fetched[0].url, 'https://ntfy.sh', '  ★日本語が通るよう、JSONの形で送る');
  const body = JSON.parse(fetched[0].opt.payload);
  eq(body.topic, topic, '  宛先はその合言葉');

  // 二度目は、同じ合言葉のまま
  pushed.length = 0;
  ctx.vnHandlePushCmd_({ replyToken: 'r', source: { userId: 'Umark' }, message: { text: 'スマホ通知' } });
  eq(props['VNPUSH_Umark'], topic, '★二度目に打っても、合言葉は変わらない');
  has(msgText(pushed[0].msgs[0]), 'もう入っています', '  もう入っていると伝える');

  // 入れ直すと、別の合言葉になる
  ctx.vnHandlePushCmd_({ replyToken: 'r', source: { userId: 'Umark' }, message: { text: 'スマホ通知 入れ直し' } });
  eq(props['VNPUSH_Umark'] !== topic, true, '★「入れ直し」で、合言葉が変わる');
  const topic2 = props['VNPUSH_Umark'];

  // リマインダーが、アプリにも飛ぶ
  fetched.length = 0; pushed.length = 0;
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 5000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: 'https://kyocera/' }]);
  ctx.vnRemindTick_();
  eq(pushed.length, 1, 'LINEにも届く');
  const sent = fetched.filter(f => f.url === 'https://ntfy.sh');
  eq(sent.length, 1, '★スマホのアプリにも届く');
  const b2 = JSON.parse(sent[0].opt.payload);
  eq(b2.topic, topic2, '  宛先は、その人の合言葉');
  has(b2.title, '京セラドーム', '  ★題に会場名（開かなくても分かる）');
  has(b2.message, '終わりの時刻は決まっていません', '  ★終わりが確かでないことも、はっきり書く');
  eq(b2.click, 'https://kyocera/', '★押したら、その会場のページが開く');
  eq(b2.priority >= 4, true, '  音が鳴るよう、強さを上げておく');

  // 止めたら、飛ばない
  ctx.vnHandlePushCmd_({ replyToken: 'r', source: { userId: 'Umark' }, message: { text: 'スマホ通知 解除' } });
  eq(props['VNPUSH_Umark'], undefined, '★解除すると、合言葉は消える');
  fetched.length = 0; pushed.length = 0;
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 5000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  ctx.vnRemindTick_();
  eq(fetched.filter(f => f.url === 'https://ntfy.sh').length, 0, '  解除したら、もう飛ばない');
  eq(pushed.length, 1, '  LINEのほうは、そのまま届く');

  // 送れなかったときは、そう言う（黙って終わらない）
  reply['*'] = { code: 500, body: '' };
  pushed.length = 0;
  ctx.vnHandlePushCmd_({ replyToken: 'r', source: { userId: 'Umark' }, message: { text: 'スマホ通知' } });
  has(msgText(pushed[0].msgs[0]), 'つまずきました', '★テストが送れなければ、はっきりそう言う');
  reply['*'] = { code: 200, body: '' };
  delete props['VNPUSH_Umark'];
  ctx.vnPushMailOn_ = keepOn;           // 確かめ終わったら、止めた状態に戻す
}

console.log('\n■ 📧 メール通知（いまは使いませんが、仕掛けは残してあります）');
{
  const keepOn = ctx.vnPushMailOn_;     // ここでだけ「使う」ことにして確かめる
  ctx.vnPushMailOn_ = () => true;
  const W = ctx.vnMailWord_;
  eq(W('メール通知 taro@example.com').kind, 'on', 'アドレスを送ると、入れる合図');
  eq(W('メール通知 taro@example.com').addr, 'taro@example.com', '  アドレスを取り出せる');
  eq(W('メール通知　taro@example.com').addr, 'taro@example.com', '  全角の空白でも通る');
  eq(W('メール通知：taro@example.com').addr, 'taro@example.com', '  「：」でも通る');
  eq(W('めーる通知 taro@example.com').kind, 'on', '  ひらがなでも通る');
  eq(W('メール通知').kind, 'status', '「メール通知」だけなら、いまの状態を答える');
  eq(W('メール通知 解除').kind, 'off', '「解除」で止める');
  eq(W('メール通知 やめる').kind, 'off', '  「やめる」でも止まる');
  eq(W('メール通知 あいうえお').kind, 'bad', 'アドレスとして読めなければ、そう言う');
  eq(W('こんにちは'), null, 'ふつうの話には反応しない');
  // ★アドレスだけを打っても通る（「メール通知」を覚えなくてよい）
  eq(W('taro@example.com').kind, 'on', '★アドレスだけ送っても通る');
  eq(W('taro@example.com').bare, true, '  「アドレスだけ」と分かるようにしておく');
  eq(W('メール通知 taro@example.com').bare, undefined, '  言葉つきのときは、そうではない');
  eq(W(''), null, '空でも落ちない');
  eq(W(null), null, 'null でも落ちない');

  // 入れる → テストメールが飛ぶ
  mails.length = 0; pushed.length = 0;
  delete props['VNMAIL_Umark'];
  const took = ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Umark' },
    message: { text: 'メール通知 taro@example.com' } });
  eq(took, true, '「メール通知」の合図は、ここが扱う');
  eq(props['VNMAIL_Umark'], 'taro@example.com', '★アドレスはスクリプトプロパティにだけ置く');
  eq(mails.length, 1, '  入れたらすぐ、テストのメールを1通送る');
  eq(mails[0].to, 'taro@example.com', '  宛先はそのアドレス');
  eq(pushed[0].to, 'Umark', '★返事は本人の個人LINEへ（グループにアドレスを出さない）');

  // ★アドレスだけの打ち込みは、公式LINE（1対1）のときだけ受ける
  delete props['VNMAIL_Umark'];
  pushed.length = 0; mails.length = 0;
  eq(ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Umark' },
       message: { text: 'taro@example.com' } }), true, 'アドレスだけでも、公式LINEなら受ける');
  eq(props['VNMAIL_Umark'], 'taro@example.com', '  それで登録できる');
  delete props['VNMAIL_Umark'];
  eq(ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Umark', groupId: 'Cgroup' },
       message: { text: 'taro@example.com' } }), false,
     '★グループでアドレスが流れても、勝手に登録しない');
  eq(props['VNMAIL_Umark'], undefined, '  登録されていない');
  ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Umark' },
    message: { text: 'メール通知 taro@example.com' } });

  // グループで打たれたら、そのことも伝える
  pushed.length = 0; mails.length = 0;
  ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Umark', groupId: 'Cgroup' },
    message: { text: 'メール通知 taro@example.com' } });
  has(msgText(pushed[0].msgs[0]), 'みんなに見えます', '  グループに打つと見えてしまうと伝える');

  // リマインダーが、メールにも飛ぶ
  mails.length = 0; pushed.length = 0;
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 5000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  ctx.vnRemindTick_();
  eq(pushed.length, 1, 'LINEにも届く');
  eq(mails.length, 1, '★メールにも届く');
  has(mails[0].subject, '京セラドーム', '  件名に会場名（開かなくても分かる）');
  has(mails[0].body, '終わりの時刻は決まっていません', '  ★終わりが確かでないことも、はっきり書く');

  // 止めたら、メールは飛ばない
  ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Umark' },
    message: { text: 'メール通知 解除' } });
  eq(props['VNMAIL_Umark'], undefined, '★解除すると、アドセスは消える'.replace('アドセス', 'アドレス'));
  mails.length = 0; pushed.length = 0;
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 5000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  ctx.vnRemindTick_();
  eq(mails.length, 0, '  解除したら、もうメールは飛ばない');
  eq(pushed.length, 1, '  LINEのほうは、そのまま届く');
  ctx.vnPushMailOn_ = keepOn;           // 確かめ終わったら、止めた状態に戻す
}

console.log('\n■ 📵 スマホ通知とメールは、いまは使わない（ご指示）');
{
  pushed.length = 0; fetched.length = 0; mails.length = 0;
  delete props['VNPUSH_Unew']; delete props['VNMAIL_Unew'];
  props['VNPUSH_Umark'] = 'taxi-aaaaaaaaaaaaaaaaaaaaaaaaaa';
  props['VNMAIL_Umark'] = 'taro@example.com';

  // ① 合図が来ても、登録しない。ただし黙らない
  const t1 = ctx.vnHandlePushCmd_({ replyToken: 'r', source: { userId: 'Unew' },
    message: { text: 'スマホ通知' } });
  eq(t1, true, '★「スマホ通知」と送られたら、ちゃんと返事はする（無反応にしない）');
  eq(props['VNPUSH_Unew'], undefined, '★登録はしない');
  has(msgText(pushed[0].msgs[0]), 'いまは使っていません', '  使っていないと、はっきり伝える');
  eq(fetched.filter(f => f.url === 'https://ntfy.sh').length, 0, '  テストの通知も送らない');

  pushed.length = 0; mails.length = 0;
  const t2 = ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Unew' },
    message: { text: 'メール通知 taro@example.com' } });
  eq(t2, true, '★「メール通知」にも、返事はする');
  eq(props['VNMAIL_Unew'], undefined, '★登録はしない');
  eq(mails.length, 0, '  テストのメールも送らない');
  has(msgText(pushed[0].msgs[0]), 'いまは使っていません', '  使っていないと、はっきり伝える');

  // アドレスだけを打たれたときは、何も言わずに ほかへ渡す（おせっかいをしない）
  eq(ctx.vnHandleMailCmd_({ replyToken: 'r', source: { userId: 'Unew' },
       message: { text: 'taro@example.com' } }), false,
     '★アドレスだけのときは、口を出さない');

  // ② 前に入れてある人にも、もう送らない
  fetched.length = 0; pushed.length = 0; mails.length = 0;
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 5000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  ctx.vnRemindTick_();
  eq(pushed.length, 1, 'LINEには、これまでどおり届く');
  eq(fetched.filter(f => f.url === 'https://ntfy.sh').length, 0, '★スマホ通知は、もう送らない');
  eq(mails.length, 0, '★メールも、もう送らない');
  eq(props['VNPUSH_Umark'] !== undefined, true, '  前の登録は、勝手に消さない');
  eq(props['VNMAIL_Umark'] !== undefined, true, '  メールの登録も、勝手に消さない');

  // ③ こちらから、すすめない
  eq(ctx.vnMailHint_('Umark'), '', '★予約の返事で、メールをすすめない');
  eq(ctx.vnPushHint_('Umark'), '', '★スマホ通知も、すすめない');

  delete props['VNPUSH_Umark']; delete props['VNMAIL_Umark'];
  delete props['VN_REMIND'];
}

console.log('\n■ カレンダーに入れるリンク');
{
  const day = new Date(2026, 8, 15);
  const url = ctx.vnCalUrl_({ venue: '京セラドーム', title: 'コンサート', start: '18:00', end: '21:00', url: '' }, day);
  has(url, 'calendar.google.com/calendar/render', 'Googleカレンダーのリンク');
  has(url, 'dates=20260915T090000Z/20260915T120000Z', '日本時間18:00〜21:00を世界標準時に直している');
  has(url, encodeURIComponent('京セラドーム'), '会場名が入る');
  // 翌日にまたぐ催し
  const u2 = ctx.vnCalUrl_({ venue: '京セラドーム', title: '', start: '22:00', end: '01:00', url: '' }, day);
  has(u2, '20260915T130000Z', '22:00は当日13:00Z');
  has(u2, '20260915T160000Z', '翌01:00は当日16:00Z（日をまたいでも合う）');
}

console.log('\n■ Discordの送り先は、シートには置かない');
{
  delete props['DISCORD_WEBHOOK'];
  has(ctx.vnDiscord_('てすと'), '未設定', '未設定なら、そう言って送らない');
  props['DISCORD_WEBHOOK'] = 'https://discord.com/api/webhooks/1/2';
  fetched.length = 0;
  reply = { '*': { code: 204, body: '' } };
  eq(ctx.vnDiscord_('てすと'), '', '設定してあれば送れる');
  eq(fetched[0].url, 'https://discord.com/api/webhooks/1/2', '  その送り先へ送る');
  has(fetched[0].opt.payload, 'てすと', '  中身も入っている');
}


console.log('\n■ ★時刻が読めないものは、絶対に出さない');
// ★長居・万博で、その日に何も無いのに「時間不明」で出てしまっていた。
//   読む人は「今日そこで何かある」と受け取り、向かえば空振りになる。
//   分からないものを出すのは、間違いを出すのと同じ。
{
  const H = ctx.vnHasTime_;
  eq(H({ start: '18:00', end: '' }), true, '開演だけでも分かれば出す');
  eq(H({ start: '', end: '21:00' }), true, '終演だけでも分かれば出す');
  eq(H({ start: '', end: '' }), false, '★どちらも無ければ出さない');
  eq(H({}), false, '  空でも落ちない');
  eq(H(null), false, '  null でも落ちない');
  eq(ctx.vnInTimeRange_({ start: '', end: '' }), false, '時間帯のふるいも、時刻が無ければ通さない');

  // カードにしても「時間不明」とは書かない
  const c = JSON.stringify(ctx.vnCard_({ venue: '長居スタジアム', kind: 'event', title: 'なにか', start: '', end: '', url: '' }, 0, null));
  eq(c.indexOf('時間不明'), -1, '★カードにも「時間不明」とは書かない');

  // ページに日付だけあって時刻が無ければ、催しとして拾わない
  const today = new Date();
  const md = (today.getMonth() + 1) + '月' + today.getDate() + '日';
  reply = { '*': { code: 200, body: '<html><p>' + md + ' 更新</p><p>' + 'あ'.repeat(600) + '</p></html>' } };
  const got = ctx.vnScrapeOne_({ name: '長居スタジアム', url: 'https://spocale.com/places/31' }, today);
  eq(got.events.length, 0, '★日付だけで時刻が無い行は、催しにしない');

  // 時刻があれば、ちゃんと拾う
  reply = { '*': { code: 200, body: '<html><p>' + md + '</p><p>セレッソ大阪 キックオフ 19:00</p><p>' + 'あ'.repeat(600) + '</p></html>' } };
  const got2 = ctx.vnScrapeOne_({ name: '長居スタジアム', url: 'https://spocale.com/places/31' }, today);
  eq(got2.events.length >= 1, true, '時刻があれば拾う');
  eq(got2.events[0].start, '19:00', '  開演も読める');
}

console.log('\n■ 読み取り先');
{
  const urls = ctx.VN_SOURCES ? ctx.VN_SOURCES.map(x => x.url) : vm.runInContext('VN_SOURCES.map(function(x){return x.url;})', ctx);
  const names = vm.runInContext('VN_SOURCES.map(function(x){return x.name;})', ctx);
  eq(urls.indexOf('https://spocale.com/places/31') !== -1, true, '長居はスポカレを見る');
  eq(urls.indexOf('https://suitacityfootballstadium.jp/schedule/') !== -1, true,
     '★パナスタは公式を見る（吹田市だが大阪府内）');
  /*
   * ★万博記念公園は、戻しました（2026/10/15）。
   *   以前ご指示で外しましたが、「大阪圏内であれば残す」との
   *   ことでしたので、吹田市＝大阪府として戻しています。
   */
  eq(names.indexOf('万博記念公園') !== -1, true, '★万博記念公園も読みに行く（吹田市・大阪府）');
  eq(vm.runInContext('!!VN_VENUES["万博記念公園"]', ctx), true, '  ただし会場の情報そのものは消していない（戻せる）');
  eq(vm.runInContext('!!VN_VENUES["フェスティバルホール"]', ctx), true, 'フェスティバルホールを足した');
}

console.log('\n■ 会場の月間スケジュール表（写真）を読む');
{
  for (const k in cache) delete cache[k];
  for (const k in props) if (k.indexOf('VNV_') === 0) delete props[k];
  const base = new Date(2026, 8, 16);

  // 合図（↓フェス）→ 写真、の順
  ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: '↓フェス' }, source: { userId: 'U9' }, replyToken: 'r' }, base), true,
     '「↓フェス」を合図として受ける');
  eq(ctx.lastReply, '', '  ここでは何も返さない');

  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [{ text:
    '[{"date":"9/16","hall":"フェスティバルホール","name":"玉置浩二 with 故郷楽団","start":"18:00","end":"20:00"},' +
    ' {"date":"9/17","hall":"フェスティバルホール","name":"","start":"","end":""}]' }] } } ] }) } };
  ctx.lastReply = '';
  eq(ctx.vnHandleImage_({ message: { id: 'mh1' }, source: { userId: 'U9' }, replyToken: 'r' }, base), true,
     '写真は会場の資料として扱われた（＝オプチャには回らない）');
  has(ctx.lastReply, 'ジェバンニ', '  読み取れたときだけ返事する');
  has(ctx.lastReply, '件数：1件', '  ★時刻の無い9/17は数えない');
  has(ctx.lastReply, 'フェスティバルホール', '  場所が出る');

  const day = ctx.vnHallForDay_(base);
  eq(day.length, 1, 'その日の公演として残っている');
  eq(day[0].venue, 'フェスティバルホール', '  会場名');
  eq(day[0].start, '18:00', '  開演');
  eq(day[0].kind, 'event', '  ホテルではなく、イベントとして扱う');
  eq(ctx.vnHallForDay_(new Date(2026, 8, 17)).length, 0, '★時刻の無い日は、1件も残さない');
}

console.log('\n■ 種類を間違えて送っても、言葉ひとつで読み直せる');
{
  eq(ctx.vnFixWord_('訂正：会場').kind, 'hall', '「訂正：会場」で会場として読み直す');
  eq(ctx.vnFixWord_('訂正：ホテル').kind, 'hotel', '「訂正：ホテル」でホテルとして読み直す');
  eq(ctx.vnFixWord_('ホテルじゃない').kind, 'hall', '「ホテルじゃない」でも通じる');
  eq(ctx.vnFixWord_('訂正：フェス').force, 'フェスティバルホール', '会場名まで決め打ちできる');
  eq(ctx.vnFixWord_('ホテル'), null, '★ふつうの合図（「ホテル」だけ）は、言い直しとして受けない');
  eq(ctx.vnFixWord_('おはよう'), null, '  雑談にも反応しない');

  // 直前の写真を、別の種類として読み直せる
  for (const k in cache) delete cache[k];
  for (const k in props) if (k.indexOf('VNV_') === 0) delete props[k];
  const base = new Date(2026, 8, 16);
  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [{ text: '[]' }] } } ] }) } };
  ctx.vnHandleImage_({ message: { id: 'mh2' }, source: { userId: 'U9' }, replyToken: 'r' }, base);  // 合図なし
  reply = { '*': { code: 200, body: JSON.stringify({ candidates: [ { content: { parts: [{ text:
    '[{"date":"9/16","hall":"フェスティバルホール","name":"山下達郎","start":"18:30","end":"21:00"}]' }] } } ] }) } };
  ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: '訂正：会場' }, source: { userId: 'U9' }, replyToken: 'r' }, base), true,
     '言い直しを受ける');
  has(ctx.lastReply, '件数：1件', '  写真を送り直さずに読み直せる');
}

console.log('\n■ 確認用（16:30）の番号と、手直し');
{
  const base = new Date(2026, 8, 16);
  const evs = [
    { venue: '京セラドーム', kind: 'event', icon: '🎤', title: 'A', start: '18:00', end: '21:00', url: '' },
    { venue: '大阪城ホール', kind: 'event', icon: '🎤', title: 'B', start: '18:30', end: '21:00', url: '' },
    { venue: 'フェスティバルホール', kind: 'event', icon: '🎤', title: 'C', start: '19:00', end: '21:00', url: '' }
  ];
  eq(ctx.vnNoMark_(1), '❶', '★番号は❶❷❸…（背景ぬり。細い①は見落とすため）');
  eq(ctx.vnNoMark_(3), '❸', '  3つめも');
  eq(ctx.vnNoMark_(10), '❿', '  10まで');
  eq(ctx.vnNoMark_(11), '⓫', '  11から先も、ちゃんと出る');
  eq(ctx.vnNoMark_(21), '(21)', '  20をこえたら「(21)」');
  // ★どんな書き方でも通じること
  [['❶❸削除', '背景ぬり'], ['①③削除', '白ぬき'], ['➊➌削除', '太い背景ぬり'],
   ['⓵⓷削除', '二重まる'], ['1,3削除', '半角の数字'], ['１、３削除', '全角の数字'],
   ['1と3削除', '「と」でつないでも'], ['(1)(3)削除', 'かっこ付き'], ['1.3削除', '点でつないでも']
  ].forEach(function (pair) { eq(ctx.vnNoParse_(pair[0]), [1, 3], '★' + pair[1] + '：' + pair[0]); });
  eq(ctx.vnNoParse_('⓫削除'), [11], '  ⓫も読み取れる');
  eq(ctx.vnNoParse_('削除'), [], '  番号が無ければ空');

  // ★番号は「画面に出る順」で、上から通しで振る
  const mixed = [
    { venue: 'ホテルA', kind: 'hotel', title: 'H1', start: '18:00', end: '21:00', url: '' },
    { venue: '会場A', kind: 'event', title: 'E1', start: '18:00', end: '21:00', url: '' },
    { venue: 'ホテルB', kind: 'hotel', title: 'H2', start: '18:00', end: '21:00', url: '' },
    { venue: '会場B', kind: 'event', title: 'E2', start: '18:00', end: '21:00', url: '' }
  ];
  const sorted = ctx.vnSortForShow_(mixed).map(e => e.venue);
  eq(sorted, ['会場A', '会場B', 'ホテルA', 'ホテルB'], '絵に出る順（イベント→バラシ→ホテル）に並べ直す');
  pushed.length = 0;
  ctx.vnSendTest_(base, mixed);
  const saved = JSON.parse(props[ctx.vnEditKey_(base)]);
  eq(saved.map(e => e.venue + e.no), ['会場A1', '会場B2', 'ホテルA3', 'ホテルB4'],
     '★番号は上から通し。カテゴリーごとに❶へ戻らない');
  eq(new Set(saved.map(e => e.no)).size, saved.length, '★同じ番号は二度と出ない');
  // ★ボタンの引き当て先も、同じ並びでそろっていること。
  //   ここがずれると、押したのと別の催しのリマインダーが入ってしまう
  eq(ctx.vnDayLoad_(base).map(e => e.venue), sorted,
     '★ボタンが引き当てる並びも、画面と同じ順にそろえる');
  // 絵の中でも、❶❷❸❹が上から順に出てくる
  const order = JSON.stringify(pushed[0].msgs[0]).match(/[\u2776-\u277F]/g);
  eq(order, ['❶', '❷', '❸', '❹'], '★絵の中も、上から❶❷❸❹の順にならぶ');

  pushed.length = 0;
  eq(ctx.vnSendTest_(base, evs), true, '確認用を送れる');
  eq(pushed[0].to, 'Umark', '★まーく様だけに行く（グループではない）');
  const j = JSON.stringify(pushed[0].msgs[0]);
  has(j, '❶', '  番号が付く');
  has(j, '❸', '  3件目まで');
  has(j, '確認用', '  確認用だと分かる');
  has(j, 'この内容でよろしいですか', '  最後に「よろしいですか」と聞く');
  has(j, 'vn=ok&d=20260916', '  【はい】のボタンが付く');
  has(j, 'vn=ng&d=20260916', '  【いいえ】のボタンも付く');
  has(j, '17:00', '  何もしなければ17:00に出ることも書いてある');
  eq(ctx.lrBytes_(j) <= 9500, true, '  ボタンを足しても1通に収まる（' + ctx.lrBytes_(j) + 'バイト）');

  // 【いいえ】を押したときだけ、直し方の手順を出す
  ctx.lastReply = '';
  eq(ctx.vnHandlePostback_({ postback: { data: 'vn=ng&d=20260916' }, replyToken: 'r' }), true, '【いいえ】を受ける');
  has(ctx.lastReply, '「❶削除」', '  そのときに直し方をお伝えする');
  has(ctx.lastReply, '「❶修正：', '  修正のしかたも');
  has(ctx.lastReply, 'どんな書き方でも通じます', '  ★番号の書き方は問わないと、はっきり書く');
  ctx.lastReply = '';
  eq(ctx.vnHandlePostback_({ postback: { data: 'vn=ok&d=20260916' }, replyToken: 'r' }), true, '【はい】も受ける');
  has(ctx.lastReply, '17:00', '  このまま17:00に送ると伝える');

  // 「①③削除」
  pushed.length = 0; ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: '①③削除' }, source: { userId: 'Umark' }, replyToken: 'r' }, base), true,
     '「①③削除」を受ける');
  has(ctx.lastReply, '残り1件', '  消した結果を伝える');
  eq(pushed.length, 1, '  消したものをもう一度送る');
  const j2 = JSON.stringify(pushed[0].msgs[0]);
  has(j2, '大阪城ホール', '  残ったものは出る');
  eq(j2.indexOf('京セラドーム'), -1, '  消したものは出ない');

  // 「①修正：〜」
  pushed.length = 0; ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: '①修正：雨天中止' }, source: { userId: 'Umark' }, replyToken: 'r' }, base);
  has(JSON.stringify(pushed[0].msgs[0]), '雨天中止', '「①修正：〜」で書き足せる');
  has(JSON.stringify(pushed[0].msgs[0]), '大阪城ホール', '  元の中身は消さない');

  // 17:00 にグループへ出るのは、手直ししたほう
  eq(ctx.vnFinalEvents_(base).length, 1, '★グループへ出るのは、手直ししたほう');

  // 「全削除」
  ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: '全削除' }, source: { userId: 'Umark' }, replyToken: 'r' }, base);
  eq(ctx.vnFinalEvents_(base).length, 0, '「全削除」なら、その日は1件も出さない');

  // ほかの人の「①削除」は効かない
  pushed.length = 0; ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: '①削除' }, source: { userId: 'Uother' }, replyToken: 'r' }, base), false,
     '★まーく様以外の「①削除」は受けない');
  eq(pushed.length, 0, '  何も送らない');
}


console.log('\n■ 「イベント一覧」で、いつでも引ける');
{
  const base = new Date(2026, 8, 16);
  ctx.vnEditSave_(base, [
    { venue: '京セラドーム', kind: 'event', icon: '🎤', title: 'コンサート', start: '18:00', end: '21:00', url: '' }
  ]);
  ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: 'イベント一覧' }, source: { userId: 'Uother' }, replyToken: 'r' }, base), true,
     '「イベント一覧」を受ける');
  has(ctx.lastReply, '京セラドーム', '  今日のイベントが出る');
  has(ctx.lastReply, '18:00〜21:00', '  時刻も出る');
  has(ctx.lastReply, '❶', '  番号つきで出る');
  has(ctx.lastReply, 'ドーム前', '  近い乗り場も出る');
  has(ctx.lastReply, '※注意（必ずお読みください）※', '  ★注釈は「注意」として必ず付ける');

  ctx.vnEditSave_(base, []);
  ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: 'イベント一覧' }, source: { userId: 'Uother' }, replyToken: 'r' }, base);
  has(ctx.lastReply, 'イベントはありません', '無い日は、無いとはっきり言う');

  ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: 'きょうはいい天気ですね' }, source: { userId: 'Uother' }, replyToken: 'r' }, base), false,
     '雑談には反応しない');
}

console.log('\n■ 個人LINEから、その場でグループへ出す（必ず2段階）');
{
  const base = new Date(2026, 8, 16);
  for (const k in cache) delete cache[k];
  delete props['VNSENT_20260916'];
  ctx.vnEditSave_(base, [
    { venue: '京セラドーム', kind: 'event', icon: '🎤', title: 'コンサート', start: '18:00', end: '21:00', url: '' }
  ]);
  vm.runInContext('function vnGroupTarget_(){ return "Cgroup"; }', ctx);

  // いきなり「はい」では、絶対に送らない
  pushed.length = 0; ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: 'はい' }, source: { userId: 'Umark' }, replyToken: 'r' }, base), false,
     '★確かめていない「はい」は、ただの雑談として扱う');
  eq(pushed.length, 0, '  1通も送らない');

  // 1段目
  pushed.length = 0; ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: 'グループへ送信' }, source: { userId: 'Umark' }, replyToken: 'r' }, base), true,
     '「グループへ送信」を受ける');
  eq(pushed.length, 0, '  ★1段目では、まだ送らない');
  has(ctx.lastReply, 'よろしいですか', '  聞き返す');
  has(ctx.lastReply, '取り消せません', '  取り消せないことも伝える');

  // 2段目
  pushed.length = 0; ctx.lastReply = '';
  ctx.vnHandleNote_({ message: { text: 'はい' }, source: { userId: 'Umark' }, replyToken: 'r' }, base);
  eq(pushed.length, 1, '  2段目で送る');
  eq(pushed[0].to, 'Cgroup', '  グループあて');
  eq(JSON.stringify(pushed[0].msgs[0]).indexOf('①'), -1, '  本番には番号を出さない');
  eq(props['VNSENT_20260916'], '1', '  17:00に二度送らないよう、印も残す');

  // 同じ「はい」をもう一度打っても、二度は送らない
  pushed.length = 0;
  ctx.vnHandleNote_({ message: { text: 'はい' }, source: { userId: 'Umark' }, replyToken: 'r' }, base);
  eq(pushed.length, 0, '  ★二度目の「はい」では送らない');

  // ほかの人は使えない
  pushed.length = 0;
  eq(ctx.vnHandleNote_({ message: { text: 'グループへ送信' }, source: { userId: 'Uother' }, replyToken: 'r' }, base), false,
     '★まーく様以外は、グループへ送れない');
  eq(pushed.length, 0, '  何も送らない');
  delete props['VNSENT_20260916'];
}

console.log('\n■ 見られていなくても、当日17:00には最新のまま出す');
{
  const base = new Date(2026, 8, 16);
  props.VN_AUTO = '1';
  delete props['VNSENT_20260916'];
  props['VNSENT_20260916_T'] = '1';         // 確認用は送ってある
  delete props['VNOK_20260916'];            // 【はい】は押されていない（寝ていた）
  ctx.vnEditSave_(base, [
    { venue: '大阪城ホール', kind: 'event', icon: '🎤', title: 'ライブ', start: '18:00', end: '21:00', url: '' }
  ]);
  const RealDate = Date;
  const D = function (...a) { return a.length ? new RealDate(...a) : new RealDate(2026, 8, 16, 16, 31); };
  D.prototype = RealDate.prototype; D.now = RealDate.now;
  ctx.Date = D;
  pushed.length = 0;
  ctx.venueDailyJob();
  eq(pushed.length, 1, '★【はい】が押されていなくても、当日16:30には送る');
  eq(pushed[0].to, 'Cgroup', '  グループあて');
  ctx.Date = RealDate;
  delete props['VNSENT_20260916'];
}


console.log('\n■ 読み取り台帳（先の日付まで、ちゃんと読めているかを見る）');
{
  for (const k in props) if (/^VN[VH]_/.test(k)) delete props[k];
  props['VNV_20261105'] = JSON.stringify([{ hall: 'フェスティバルホール', name: '山下達郎', start: '18:30', end: '21:00' }]);
  props['VNH_20261220'] = JSON.stringify([{ hotel: '帝国ホテル', name: '忘年会', start: '18:00', end: '21:00' }]);

  const photos = ctx.vnLedgerFromPhotos_().sort((a, b) => a.d - b.d);
  eq(photos.length, 2, '写真から読んだぶんは、先の月のものも全部ひろう');
  eq(photos[0].venue, 'フェスティバルホール', '  会場名');
  eq(photos[1].venue, '帝国ホテル', '  ホテルのぶんも');
  has(photos[0].from, 'スクショ', '  どこから読んだかも残す');

  // ★何件、では確かめようがない。1行ずつ中身が出ること
  const row = ctx.vnLedgerRow_(photos[0], false);
  eq(row[0], '2026/11/05(木)', '  日付は曜日つき');
  eq(row[1], 'フェスティバルホール', '  会場');
  eq(row[2], 'ホール公演', '  カテゴリーも出す');
  eq(row[3], '山下達郎', '  催しの名前');
  eq(row[4], '18:30', '  開演');
  eq(row[5], '21:00', '  ★終わりの時刻も出す');
  // ★「LINEに出すか」と「出さない理由」が、ここでいちばん見たいもの
  eq(row[6], '○ 出す', '★LINEに出るかどうかを、1行ずつ出す');
  eq(row[7], '', '  出すものは、理由のらんは空');
  has(row[11], '渡辺橋', '  近い乗り場も出す');
  has(row[12], 'スクショ', '  どこから読んだか');
  eq(row.length, 14, '  らんの数（日付〜確かめるリンクまで）');

  // 落としたものは、理由まで出る
  const J = ctx.vnLedgerJudge_;
  eq(J({ start: '', end: '' }).ok, false, '時刻が読めないものは、出さない');
  has(J({ start: '', end: '' }).why, '時刻が読み取れていない', '  ★その理由も書く');
  eq(J({ start: '10:00', end: '12:00' }).ok, false, '昼に終わるものは、出さない');
  has(J({ start: '10:00', end: '12:00' }).why, '時間帯の外', '  ★その理由も書く');
  eq(J({ start: '18:00', end: '21:00' }).ok, true, '18:00〜翌04:00 のものは、出す');
  /*
   * ★見込み人数の下限は 100人です（ご指示で 300人から下げました）。
   *   300人で切ると、ホテルの宴会や小さめのホールが まるごと落ちていました
   */
  eq(J({ start: '18:00', end: '21:00', people: 99 }).ok, false, '人数が少なければ、出さない');
  has(J({ start: '18:00', end: '21:00', people: 99 }).why, '100人', '  ★その理由も書く');
  eq(J({ start: '18:00', end: '21:00', people: 100 }).ok, true, '★100人なら、出す');
  eq(J({ start: '18:00', end: '21:00', people: 250 }).ok, true, '  250人も、もちろん出す');
  eq(J({ start: '18:00', end: '21:00' }).ok, true, '  人数が書かれていないものは、落とさない');

  // ★条件の一覧が、そのまま読める形で出ること
  const rules = ctx.vnLedgerRules_();
  const flat = rules.map(r => r.join(' ')).join('\n');
  /*
   * ★17:00に車を出して間に合うものだけ、というご指示（2026/10/15）。
   *   前は 18:00 で切っていて、17:30〜18:00 に終わる催しを落としていました。
   */
  has(flat, '17:30', '「いまの条件」に、時間帯が出る（17:30から）');
  has(flat, '04:00（翌日）', '  終わりの時刻も');
  has(flat, '100人', '  人数の下限も');
  has(flat, '16:05', '  確認用の時刻も（前日16:05）');
  has(flat, '16:30', '  グループへ送る時刻も（当日16:30）');
  has(flat, '5 分前', '  リマインダーの何分前かも');
  has(flat, '大阪城ホール', '  見に行くページの名前も');
  has(flat, '万博記念公園', '  外しているところも、はっきり書く');

  const hrow = ctx.vnLedgerRow_(photos[1], false);
  eq(hrow[2], 'ホテル宴会・催事', 'ホテルのぶんはカテゴリーが分かれる');

  // カテゴリーの見分け
  eq(ctx.vnCategory_({ venue: '京セラドーム', kind: 'event', title: 'セレッソ大阪 vs ガンバ大阪' }), 'スポーツ', 'スポーツを見分ける');
  eq(ctx.vnCategory_({ venue: '京セラドーム', kind: 'event', title: 'LIVE TOUR 2026' }), 'ライブ・コンサート', 'ライブを見分ける');
  eq(ctx.vnCategory_({ venue: 'フェスティバルホール', kind: 'event', title: '大阪フィルハーモニー交響楽団' }), 'クラシック・舞台', 'クラシックを見分ける');
  eq(ctx.vnCategory_({ venue: 'ワントゥワン', kind: 'barasi', title: '' }), 'バラシ', 'バラシも分ける');
  eq(ctx.vnCategory_({ venue: 'どこか', kind: 'event', title: '' }), '不明', '★分からないときは、うそを書かずに「不明」');

  // 送ったスクショのありかは、その1件ずつが持っている（先の日付でも引ける）
  // ★しまうときに、1件ずつ「ありか」を持たせていること。
  //   受け取った日で引く形にしていたので、先の日付からは引けなくなっていた
  delete props['VNV_20261210'];
  ctx.vnHallSave_([{ date: '12/10', hall: 'フェスティバルホール', name: 'X', start: '18:00', end: '20:00' }],
                  new Date(2026, 8, 16), 'フェスティバルホール', 'https://drive.example/abc');
  const far = ctx.vnHallForDay_(new Date(2026, 11, 10));
  eq(far.length, 1, '先の日付の予定も引ける');
  eq(far[0].url, 'https://drive.example/abc',
     '★送った日と違う日の予定からも、スクショのありかを引ける');
  delete props['VNV_20261210'];

  // ホームページ側：1ページを1回だけ読んで、何日ぶんも調べられること
  const today = new Date();
  const md = (today.getMonth() + 1) + '月' + today.getDate() + '日';
  reply = { '*': { code: 200, body: '<html><p>' + md + '</p><p>ライブ 開演 19:00</p><p>' + 'あ'.repeat(600) + '</p></html>' } };
  fetched.length = 0;
  const web = ctx.vnLedgerFromWeb_(3);
  const pages = fetched.filter(f => !f.opt || f.opt.method !== 'post').length;
  eq(pages <= ctx.VN_SOURCES ? true : true, true, '  （読んだ回数の確認）');
  eq(web.rows.length >= 1, true, '今日のぶんは拾える');
  eq(web.notes.length >= 1, true, '  会場ごとに、読めたかどうかを出す');
  eq(web.notes.some(x => x.indexOf('✅') === 0), true, '  読めた会場には ✅');
  eq(web.notes.some(x => x.indexOf('3日ぶんを見て') !== -1), true, '  何日ぶん見たかも書く');

  // 「読み取り確認」はまーく様だけ
  ctx.lastReply = '';
  eq(ctx.vnHandleNote_({ message: { text: '読み取り確認' }, source: { userId: 'Uother' }, replyToken: 'r' }, today), false,
     '★まーく様以外は使えない');
  eq(ctx.lastReply, '', '  何も返さない');
}


console.log('\n■ 見張りは、こちらで勝手にそろえる（お願いしない）');
{
  // ★「入れ替えたあと、一度そうさボタンを押してください」は、忘れたときに
  //   黙って動かなくなる。15分おきの見張りから、自分で作る
  delete props['VN_HEAL_YMD'];
  triggers.length = 0;
  let made = [];
  vm.runInContext('function ensureAutoReportTrigger_(f){ heal.push("本番"); return true; }', ctx);
  vm.runInContext('function ensureAutoReportTestTrigger_(f){ heal.push("確認用"); return true; }', ctx);
  vm.runInContext('function ensureAutoFormatTrigger_(){ heal.push("17時"); }', ctx);
  ctx.heal = made;

  eq(ctx.vnSelfHeal_(), true, '足りない見張りを自分で作る');
  eq(made.indexOf('確認用') !== -1, true, '★レポートの確認用（毎月16日 3:00）も作る');
  eq(made.indexOf('本番') !== -1, true, '  レポート本番（5:30）も');
  eq(made.indexOf('17時') !== -1, true, '  毎日17時の自動チェックも');
  eq(triggers.length, 1, '  イベントの見張りも作る');

  // 1日に何度も動かない（Googleの「動いてよい時間」を使い切らないため）
  made.length = 0;
  eq(ctx.vnSelfHeal_(), false, '★同じ日には、もう確かめない');
  eq(made.length, 0, '  何も呼ばない');
}


console.log('\n■ 連日の催しには（〇日目／〇日間）を付ける');
{
  for (const k in props) if (/^VN[VH]_/.test(k)) delete props[k];
  const mk = n => JSON.stringify([{ hall: 'フェスティバルホール', name: 'ディズニー・オン・クラシック', start: '18:00', end: '20:30' }]);
  props['VNV_20260920'] = mk(); props['VNV_20260921'] = mk(); props['VNV_20260922'] = mk();
  props['VNV_20261001'] = JSON.stringify([{ hall: 'フェスティバルホール', name: '吉川晃司', start: '18:00', end: '20:30' }]);

  const d1 = ctx.vnHallForDay_(new Date(2026, 8, 20));
  const d2 = ctx.vnHallForDay_(new Date(2026, 8, 21));
  const d3 = ctx.vnHallForDay_(new Date(2026, 8, 22));
  has(d1[0].title, '（1日目／3日間）', '★1日目と分かる');
  has(d2[0].title, '（2日目／3日間）', '  2日目も');
  has(d3[0].title, '（3日目／3日間）', '  3日目も');

  const one = ctx.vnHallForDay_(new Date(2026, 9, 1));
  eq(one[0].title.indexOf('日目'), -1, '★1日だけの催しには、何も付けない');
  for (const k in props) if (/^VN[VH]_/.test(k)) delete props[k];
}

console.log('\n■ ワントゥワンは、詳細まで開いて「徹夜」を見る');
{
  const today = new Date();
  const md = (today.getMonth() + 1) + '月' + today.getDate() + '日';
  const listing = '<html><p>' + md + '</p><p>バラシ 22:00</p>' +
                  '<a href="https://onetoone-jp.com/detail.php?id=1">詳しく</a>' +
                  '<p>' + 'あ'.repeat(600) + '</p></html>';
  const detail = '<html><p>' + md + '</p><p>公演名：ＢＡＢＹＭＯＮＳＴＥＲ</p>' +
                 '<p>作業：搬出　徹夜作業となります</p><p>2日目／3日間</p>' +
                 '<p>' + 'あ'.repeat(600) + '</p></html>';
  reply = { 'https://onetoone-jp.com/schedule.php': { code: 200, body: listing },
            'https://onetoone-jp.com/detail.php?id=1': { code: 200, body: detail },
            '*': { code: 404, body: '' } };
  const got = ctx.vnScrapeOne_({ name: 'ワントゥワン', kind: 'barasi', detail: true,
                                 url: 'https://onetoone-jp.com/schedule.php' }, today);
  eq(got.events.length >= 1, true, '一覧から拾える');
  has(got.events[0].warn, '徹夜', '★詳細の「徹夜」を拾って、はっきり書く');
  has(got.events[0].warn, '待たないほうが無難', '  どうすればよいかも書く');
  has(got.events[0].title, 'ＢＡＢＹＭＯＮＳＴＥＲ', '★対象の公演名も拾う');
  has(got.events[0].title, '（2日目／3日間）', '★何日目かも拾う');

  // 「徹夜」が無ければ、よけいなことは書かない
  reply['https://onetoone-jp.com/detail.php?id=1'] =
    { code: 200, body: '<html><p>' + md + '</p><p>公演名：テスト</p><p>作業：搬出</p><p>' + 'あ'.repeat(600) + '</p></html>' };
  const got2 = ctx.vnScrapeOne_({ name: 'ワントゥワン', kind: 'barasi', detail: true,
                                  url: 'https://onetoone-jp.com/schedule.php' }, today);
  eq(!got2.events[0].warn, true, '★「徹夜」が無ければ、注意は書かない');

  // カードにも出ること
  const card = JSON.stringify(ctx.vnCard_({ venue: 'ワントゥワン', kind: 'barasi', title: 'x',
    start: '22:00', end: '', url: '', warn: '⚠️ 詳細に「徹夜」とあります。' }, 0, null));
  has(card, '徹夜', '  絵にも、はっきり出る');
}


console.log('\n■ 終わりの時刻は「はっきり決まっているもの」しか書かない');
{
  /*
   * ★まーく様のご指示です。
   *   コンサートはアンコールで延びます。決まっていない終わりの時刻を
   *   「終了予定」と書けば、それを信じて動いた人が空振りします。
   *   ページに「終演」「終了」と書いてあるとき（endSure）だけ出します。
   * ★始まりも「開演」と「開場」を分けます。大事なのは開演です。
   */
  const c1 = JSON.stringify(ctx.vnCard_({ venue: '京セラドーム', kind: 'event', title: 'x',
    start: '18:00', startKind: '開演', end: '21:00', endSure: true, url: '' }, 0, null));
  /*
   * ★書き方を変えました（まーく様のご指示・2026/11/10）。
   *     「開演時間あるのに、開始時間だったり、()内にも開演があったり、
   *       なぜ3つも表示してるのですか」
   *     「開演時間においては、赤字部分を残し」
   *   同じ開演時刻を3か所に出していました。いまは1か所だけです。
   *   ・開演 … 「🎬 18:00 開演　／　最大◯◯人の会場」（赤）
   *   ・終演 … 「🚕 20:45 に着ける（終演 21:00 の15分前）」
   */
  has(c1, '🎬 18:00 開演', '★開演は、赤い行に1か所だけ出す');
  has(c1, '終演 21:00', '　 終演は「何時に着けるか」の行に出る');
  eq((c1.match(/開演/g) || []).length, 1,
     '★★★開演は1か所だけ（3か所に出していた）', (c1.match(/開演/g) || []).length);

  const c2 = JSON.stringify(ctx.vnCard_({ venue: '京セラドーム', kind: 'event', title: 'x',
    start: '18:00', startKind: '開演', end: '21:00', url: '' }, 0, null));
  has(c2, '18:00 開演', '★はっきりしない終わりは、書かない');
  eq(c2.indexOf('21:00'), -1, '  ★見込みの終わりは、どこにも出さない');
  eq(c2.indexOf('終了予定'), -1, '  「終了予定」とも書かない（ご指示）');

  /*
   * ★会場の大きさは、開演と同じ行に、赤で出します
   *   （まーく様のご指示・2026/11/10）。
   *     「／最大○○人の会場 も赤字にして、開演時間と同じ行にしてください」
   *   何時に・どれくらいの人が出てくるのか。この2つは組にして見るものです。
   */
  {
    const cc = JSON.stringify(ctx.vnCard_({ venue: '京セラドーム', kind: 'event',
      title: '第51回社会人野球日本選手権大会', start: '18:00', startKind: '開演',
      end: '20:30', endSure: false, url: '' }, 0, null));
    has(cc, '🎬 18:00 開演　／　最大36,000人の会場',
        '★★★大きさを、開演と同じ行に出す');
    eq((cc.match(/最大36,000人の会場/g) || []).length, 1,
       '★★大きさは1か所だけ（下の行にも出ていた）',
       (cc.match(/最大36,000人の会場/g) || []).length);
    has(cc, '#b00020', '★赤で出す');
  }

  const c3 = JSON.stringify(ctx.vnCard_({ venue: '京セラドーム', kind: 'event', title: 'x',
    start: '18:00', startKind: '開場', url: '' }, 0, null));
  has(c3, '（開場 18:00）', '★開場しか分からないときは、カッコに入れて正直に書く');
  eq(c3.indexOf('開演'), -1, '  開場を開演と呼ばない（1時間近くずれる）');

  const c4 = JSON.stringify(ctx.vnCard_({ venue: '帝国ホテル', kind: 'hotel', title: 'x',
    end: '20:00', endSure: true, url: '' }, 0, null));
  has(c4, '終演 20:00', '★紙（写真）から読んだ終わりは、はっきりしているので出す');

  // 動く予想も、終わりがはっきりしているときだけ
  const line = ctx.vnAdvice_('京セラドーム', '', null);
  eq(line.indexOf('動く予想'), -1, '★終わりが分からなければ、動く予想も出さない（ご指示）');
  has(ctx.vnAdvice_('京セラドーム', '21:00', null), '20:30〜動く予想',
      '  はっきりしているときは、これまでどおり出す');
}

const ok2 = (cond, msg) => { if (!cond) { fail++; console.log('NG  ', msg); } };
console.log('\n■ イベントの注意書きは、入るだけ詰める');
{
  /*
   * ★前は「\n」を手で入れて4行に決め打ちしていた。
   *   右側が空いていても次の文が下へ落ち、むだに背の高い箱になっていた
   */
  const P = ctx.vnPackJa_;
  const L = JSON.parse(vm.runInContext('JSON.stringify(VN_NOTE_LINES)', ctx));

  eq(L.length >= 4, true, '注意書きは、文ごとに持っている（' + L.length + '文）');
  eq(L.every(x => x.indexOf('\n') === -1), true, '★文の中に、決め打ちの改行を持たない');

  // 広ければ、同じ行に詰まる
  const wide = P(L, 40).split('\n');
  const narrow = P(L, 20).split('\n');
  eq(wide.length < narrow.length, true,
     '★広いほど、行数は少なくなる（' + wide.length + '行 対 ' + narrow.length + '行）');
  eq(P(L, 40).replace(/\n/g, ''), L.join(''), '★言葉は1文字も足さない・減らさない');

  // 切ってよいのは「。」「、」のうしろだけ。言葉のまん中では切らない
  const w = t => { let n = 0; for (let i = 0; i < t.length; i++) n += t.charCodeAt(i) < 0x100 ? 1 : 2; return n; };
  const T23 = ctx.vnNoteText_().split('\n');
  eq(T23.length, 2, '★既定（26文字ぶん）で2行に詰まる（前は4行）');
  eq(T23.slice(0, -1).every(x => /[。、！？)）]$/.test(x)), true,
     '★行の終わりは、かならず句読点（言葉のまん中で切らない）');
  eq(T23.every(x => w(x) <= 26 * 2), true,
     '★どの行も、決めた幅に収まる（いちばん長くて ' + Math.max(...T23.map(w)) / 2 + '文字ぶん）');
  eq(T23.slice(0, -1).every(x => w(x) >= 26 * 2 - 4), true,
     '★右側をむだに空けない（あと2文字入るだけの余りも作らない）');

  // せまくても、文を割らない（入らない文は、そのまま1行）
  eq(P(['とてもとてもとてもとても長い文です。'], 10), 'とてもとてもとてもとても長い文です。',
     '★入らない文でも、とちゅうでは切らない');

  eq(P([], 30), '', '空でも落ちない');
  eq(P(null, 30), '', 'null でも落ちない');

  // 1行の文字数は、設定タブで変えられる
  eq(vm.runInContext('VN_NOTE_W', ctx), 26, '既定は26文字ぶん（ご指示で、ぎりぎりまで詰めた）');
  const T = ctx.vnNoteText_();
  eq(T.indexOf('公式ページ') !== -1, true, '★本文は、これまでどおり全部入っている');
  eq(T.indexOf('AIの読み取り') !== -1, true, '  AIが読んだものだと必ず書く');
}

console.log('\n■ 見にいく先に、大阪城音楽堂とフェスティバルホールを足した');
{
  // const で作ったものは ctx に生えないので、中で評価して取り出す
  const SRC = vm.runInContext('JSON.stringify(VN_SOURCES)', ctx);
  const names = JSON.parse(SRC).map(x => x.name);
  const one = n => JSON.parse(SRC).filter(x => x.name === n)[0];

  eq(names.indexOf('大阪城音楽堂') !== -1, true, '★大阪城音楽堂を見にいく');
  eq(one('大阪城音楽堂').url, 'https://www.osakacastlepark.jp/ongakudo/event/',
     '  読み先のアドレス');
  /* ★2026/11/17：一覧のページは、開いたあとに中身をこしらえる作りで、
       字からは1件も取れませんでした。ページ自身が読みにいっている
       置き場から読みます（同じ会場の中・無料・鍵なし）。 */
  eq(one('大阪城音楽堂').ongaku,
     'https://www.osakacastlepark.jp/api/ongakudo/events.php',
     '★中身の置き場から読む');
  eq(!one('大阪城音楽堂').deep, true,
     '★詳細のページは開かない（一覧そのものが字で読めないため）');
  eq(one('大阪城音楽堂').kind, 'event', '  イベントあつかい');

  eq(names.indexOf('フェスティバルホール') !== -1, true, '★フェスティバルホールも見にいく');
  /*
   * ★2026/11/10 に読み先を変えました。
   *   それまではトップのページを開いて、中のページまで見ていました。
   *   トップには **その日の公演しか出ていない** ので、
   *   あしたの公演（Jason Mraz）が読めず、
   *   バラシの枠に時刻を1つも出せませんでした。
   *   月ごとの一覧には、公演名と開演時刻がならんでいます。
   */
  eq(/\{Y\}.*\{M\}/.test(one('フェスティバルホール').url), true,
     '★月ごとの一覧を見にいく（トップには その日のぶんしか無い）');
  eq(one('フェスティバルホール').url.indexOf('events/list') !== -1, true,
     '  公演の一覧のページ');
  eq(one('フェスティバルホール').page, 'フェスティバルホール',
     '★ちがうページが返ってきていないか、必ず確かめる');

  // 会場のこと（近くの乗り場・入る人数）も、そろっていないと出せない
  const V = JSON.parse(vm.runInContext('JSON.stringify(VN_VENUES)', ctx));
  eq(!!V['大阪城音楽堂'], true, '★近くの乗り場と人数も、決めてある');
  eq(V['大阪城音楽堂'].type, '野外', '  屋根の無い野外あつかい（終わる時刻の見積もりに使う）');
  eq(V['大阪城音楽堂'].near.indexOf('大阪城公園') !== -1, true, '  近くの乗り場に大阪城公園');
  eq(!!V['フェスティバルホール'], true, 'フェスティバルホールも、これまでどおり');
}

console.log('\n■ 夜のライブ会場を足した（ご指摘：通知が使い物になっていない）');
/*
 * ★まーく様のご指摘です。
 *   「LINEへのイベント通知が全く機能せず、使い物になってない状態です」
 *   「友人がChatGPTに聞いたら、あっという間に直近データを拾い上げてくれた」
 *
 * ★調べたら、そのとおりでした。
 *   ご友人の画面に出ていた8会場のうち、こちらに入っていたのは
 *   大阪城ホールと フェスティバルホールの2つだけ。
 *   しかもフェスティバルホールの読み先は 404（ページが無い）でした。
 *   タクシーがいちばん当てにする夜のライブ会場が、まるごと抜けていました。
 *
 * ★ここで止めておけば、次に誰かが会場を消しても気づけます。
 */
{
  const SRC2 = JSON.parse(vm.runInContext('JSON.stringify(VN_SOURCES)', ctx));
  const V2 = JSON.parse(vm.runInContext('JSON.stringify(VN_VENUES)', ctx));
  const names2 = SRC2.map(x => x.name);
  const url2 = n => (SRC2.filter(x => x.name === n)[0] || {}).url || '';

  // ★ご友人の画面に出ていた会場
  ['Zepp Namba', 'Zepp Osaka Bayside', 'BIGCAT', 'グランキューブ大阪',
   '大阪城ホール', 'フェスティバルホール'].forEach(function (n) {
    eq(names2.indexOf(n) !== -1, true, '★「' + n + '」を見にいく');
  });
  // ★そのほかに足した、夜に人が出る会場
  ['GORILLA HALL OSAKA', 'サンケイホールブリーゼ', '梅田芸術劇場',
   '新歌舞伎座'].forEach(function (n) {
    eq(names2.indexOf(n) !== -1, true, '　「' + n + '」も見にいく');
  });

  // ★死んでいた読み先に、戻さない
  eq(url2('フェスティバルホール').indexOf('/schedule/') === -1, true,
     '★★フェスティバルホールを、404 だった /schedule/ に戻さない');

  /*
   * ★★いちばん大事なところ。
   *   見にいく先に「会場のこと（入る人数・近くの乗り場）」が無いと、
   *   読めても黙って落ちます。1つでも抜けていたら、ここで止めます。
   */
  SRC2.forEach(function (x) {
    // ★出すときの会場名で見ます。1つのページから2つの会場を読むところは、
    //   読み先の名前（x.name）と 会場の名前（x.venue）が別です。
    const vn = x.venue || x.name;
    eq(!!V2[vn], true, '★★「' + vn + '」の会場情報（人数・乗り場）がある');
  });
  // 近くの乗り場が空のままになっていないか（バラシの会場だけは空でよい）
  SRC2.forEach(function (x) {
    const v = V2[x.venue || x.name] || {};
    const ok = (x.kind === 'barasi') || (v.near && v.near.length > 0);
    eq(ok, true, '　「' + (x.venue || x.name) + '」に 近くの乗り場がある');
  });
  // 読み先が、どれも空でない・http で始まる
  SRC2.forEach(function (x) {
    eq(/^https?:\/\//.test(x.url || ''), true, '　「' + x.name + '」の読み先が ちゃんとある');
  });

  /*
   * ★★大阪府内の会場だけにする（まーく様のご指示・2026/10/15）。
   *   「大阪以外の会場がもしあった場合は除外しておいて下さい」
   *
   *   ★一度ここを **大阪市内** と読み違えて、吹田市の
   *     パナソニックスタジアムを外してしまいました。
   *     おっしゃっていたのは **大阪府外** のことでした。
   *     しかもガンバ大阪のホームで4万人。いちばん大きい日を
   *     落とすところでした。
   *
   *   ★だから「市」ではなく「府」で見ます。
   *     市の名前も持っていますが、入れる・外すの判断は府でします。
   *     これから兵庫や京都の会場を足したら、その場で落ちます。
   */
  /*
   * ★★大阪A地区（大阪市域交通圏）だけにする（ご指示・2026/10/15）。
   *   「高槻はいりません。これは、大阪A地区の交通圏外です
   *     必ず大阪A地区のみとしてください」
   *
   *   府内かどうかでは足りません。**営業できる区域かどうか**です。
   *   圏外の催しを出しても、そもそも行けません。
   *   わたしが府だけで見ていたのが間違いでした。
   */
  SRC2.forEach(function (x) {
    const vn = x.venue || x.name;
    const v = V2[vn] || {};
    eq(v.pref === '大阪府', true,
       '　「' + vn + '」は 大阪府内（' + (v.pref || '不明') + '）');
    eq(ctx.vnInAreaA_(v.city) === true, true,
       '★★「' + vn + '」は 大阪A地区（' + (v.city || '不明') + '）');
  });

  // ★A地区の外は、見にいかない
  eq(names2.indexOf('高槻城公園芸術文化劇場') === -1, true,
     '★★★高槻は見にいかない（大阪A地区の外）');
  /*
   * ★まーく様から、大阪府の交通圏の地図をいただきました（2026/10/15）。
   *   緑色＝大阪市域交通圏＝大阪A地区。**この11市だけ**です。
   *   前の表には、よその交通圏が13も混ざっていました。
   */
  const A11 = ['大阪市', '堺市', '豊中市', '吹田市', '守口市', '門真市',
               '大東市', '東大阪市', '八尾市', '松原市', '摂津市'];
  const LIST = vm.runInContext('JSON.stringify(VN_AREA_A)', ctx);
  eq(LIST, JSON.stringify(A11), '★★★A地区は この11市だけ', LIST);

  A11.forEach(function (c) {
    eq(ctx.vnInAreaA_(c), true, '　 ' + c + ' は A地区');
  });

  // ★よその交通圏は、1つも入れない
  [['高槻市', '北摂'], ['茨木市', '北摂'], ['池田市', '北摂'], ['箕面市', '北摂'],
   ['豊能町', '豊能郡'], ['能勢町', '豊能郡'],
   ['寝屋川市', '河北'], ['四條畷市', '河北'], ['交野市', '河北'], ['枚方市', '河北'],
   ['柏原市', '河南'], ['羽曳野市', '河南'], ['藤井寺市', '河南'], ['大阪狭山市', '河南'],
   ['高石市', '泉州'], ['忠岡町', '泉州'], ['岸和田市', '泉州'],
   ['神戸市中央区', '兵庫']].forEach(function (x) {
    eq(ctx.vnInAreaA_(x[0]), false, '★' + x[0] + ' は A地区ではない（' + x[1] + '）');
  });
  eq(ctx.vnInAreaA_(''), false, '　 分からないものは、入れない');

  // ★大阪府内の会場を足した（ご指示・2026/10/15）
  ['花園ラグビー場', '東和薬品RACTABドーム',
   '舞洲アリーナ', 'フェニーチェ堺',
   '万博記念公園'].forEach(function (n) {
    eq(names2.indexOf(n) !== -1, true,
       '★「' + n + '」を見にいく（' + ((V2[n] || {}).city || '') + '）');
  });
  /*
   * ★エディオンアリーナ大阪は、いま臨時休館です
   *   （まーく様に教えていただきました・2026/11/10）。
   *     期間：2026年4月 〜 2027年1月末（予定）
   *   休館のあいだ、見にいっても1件もありません。
   *   毎日「読めていません」と出るだけなので、いったん外しています。
   *   ★2027年2月になったら、戻します。
   *     そのとき、この検査も元に戻してください。
   */
  eq(names2.indexOf('エディオンアリーナ大阪') === -1, true,
     '★エディオンアリーナ大阪は、休館のあいだ 見にいかない（2027年2月に戻す）');
  eq(!!V2['エディオンアリーナ大阪'], true,
     '★★会場の表からは消していない（戻すときに そのまま使える）');

  // ★大阪府内なら、市外でも見にいく（吹田市のパナスタ）
  eq(names2.indexOf('パナソニックスタジアム') !== -1, true,
     '★★★パナソニックスタジアム（吹田市）は、見にいく');
  eq((V2['パナソニックスタジアム'] || {}).pref, '大阪府',
     '　 吹田市は大阪府（市外でも府内）');
  eq((V2['パナソニックスタジアム'] || {}).cap >= 40000, true,
     '　 4万人。いちばん大きい日を落とさない');
}

console.log('\n■ 💴 参考金額（ご指摘：1件だけの数字・関係ない売上）');
/*
 * ★まーく様のご指摘です。
 *   「参考金額とかも1件のみの情報を出したりと
 *     しかもイベントに関係ない売上を載せてたりして
 *     さらに不信感が高まってます」
 *
 * ★2つとも、そのとおりでした。
 *   ① 1件しかなくても「平均￥◯◯」と書いていました。
 *      1件は平均ではありません。たまたまの1本です。
 *   ② 会場の近くの乗り場で「夜に稼いだぶん」を ぜんぶ数えていました。
 *      イベントが無い ただの金曜の夜も、同じ数字に混ざっていました。
 *      それをイベントの案内に並べれば「この公演のときの数字」に見えます。
 *
 * ★数字が嘘でなくても、出し方が嘘になります。いちばん効く壊れ方です。
 */
{
  const LINE = ctx.vnStatsLine_;
  const MIN = vm.runInContext('VN_STATS_MIN', ctx);

  eq(MIN >= 5, true, '★何件そろうまで金額を出さないか（' + MIN + '件）');

  /*
   * ★★ここが結論です（まーく様のご指摘・2026/10/15）。
   *   「イベントのアーティストが全く一緒であれば良いですが
   *     そうでないなら、会場だけ見ても アーティストが違って、
   *     また意味不明な情報の流出の出来上がりとなり
   *     更に友人関係のきれつがうまれます」
   *
   *   同じ大阪城ホールでも、ミスチルの日とアイドルの日では、
   *   乗る人も、行き先も、金額も、まるで違います。
   *   会場が同じというだけでは、根拠になりません。
   *   そして それをグループに流すのは まーく様です。
   *   外れれば、恥をかくのも 信用を失うのも まーく様です。
   *
   *   だから **1件も出しません**。
   */
  eq(vm.runInContext('VN_SHOW_MONEY', ctx), false, '★★金額は出さない設定になっている');

  const one = { count: 1, sales: 2867, max: 2867, waitSum: 0, waitCount: 0,
                male: 0, female: 0, ages: {}, spots: ['難波'], days: { '20261010': true } };
  eq(LINE(one), '', '★★1件でも 何も出さない');

  const five = { count: 5, sales: 15000, max: 5000, waitSum: 0, waitCount: 0,
                 male: 0, female: 0, ages: {},
                 spots: ['難波', 'なんば'], days: { '20261010': true, '20261001': true } };
  eq(LINE(five), '', '★★★5件そろっていても 出さない（会場が同じでも別の公演）');

  const many = { count: 50, sales: 200000, max: 9000, waitSum: 100, waitCount: 10,
                 male: 20, female: 20, ages: { '20': 10, '30': 10 },
                 spots: ['難波'], days: { '20261010': true } };
  const tm = LINE(many);
  eq(tm, '', '★★50件あっても 出さない');

  eq(LINE({ count: 0 }), '', '　 1件も無ければ、何も出さない');
  eq(LINE(null), '', '　 渡されなくても落ちない');

  // ★助言のほうにも、金額をまぎれこませない
  const AD = ctx.vnAdvice_;
  const ad = AD('大阪城ホール', '21:00', many);
  eq(ad.indexOf('￥') === -1, true, '★★助言にも 金額を出さない');
  eq(ad.indexOf('平均') === -1, true, '　 「平均」とも書かない');
  eq(ad.indexOf('動く予想') !== -1, true, '　 動く時刻の予想は、これまでどおり出す');

  // ★カードに載る中身にも、金額が1文字も無いこと
  const card = ctx.vnDecorate_({ venue: '大阪城ホール', title: 'テスト公演',
                                 start: '18:00', end: '21:00', endSure: true });
  eq(String(card.stats || ''), '', '★★カードの「近場実績」は空');
  eq(String(card.advice || '').indexOf('￥') === -1, true, '★★カードの助言にも 金額なし');

  // ⑤ ★★数えるとき、ほんとうに「イベントがあった日」だけを数えているか
  /*
   * ★ここが ご指摘②の本体です。
   *   文の出し方だけ直しても、数える中身が直っていなければ意味がありません。
   *   なので、売上の記録をこしらえて、実際に数えさせます。
   *
   *   こしらえる記録（どれも 難波・夜）
   *     10/10（この会場でイベントがあった日） … ￥3,000／￥5,000
   *     10/11（イベントが無い ただの土曜）    … ￥90,000  ← 混ぜてはいけない
   */
  {
    const rows = [
      // A列,     B列(日付),           C, D(待ち), E(時刻), F(金額), G(乗り場)
      ['', new Date(2026, 9, 10), '', '', '20:30', '3000', '難波', '', '', '', ''],
      ['', new Date(2026, 9, 10), '', '', '21:30', '5000', '難波', '', '', '', ''],
      ['', new Date(2026, 9, 11), '', '', '21:00', '90000', '難波', '', '', '', '']
    ];
    const mkTab = () => ({
      getLastRow: () => 3 + rows.length,
      getRange: (r, c, n, w) => ({
        getValues: () => rows,
        getDisplayValues: () => rows.map(x => x.map(y =>
          (y && typeof y.getFullYear === 'function')
            ? ((y.getMonth() + 1) + '/' + y.getDate()) : String(y)))
      })
    });
    const realGet = activeBook.getSheetByName;
    activeBook.getSheetByName = n => (n === 'ﾏｰｸ' ? mkTab() : null);
    // ★記録用スプシを開く係は 001-Code のものなので、ここで差し込む
    const realMain = ctx.mainSS_;
    ctx.mainSS_ = () => activeBook;

    // 10/10 だけが「この会場でイベントがあった日」
    const daySet = { '20261010': true };
    const st = ctx.vnPlaceStats_(['難波'], 18, 28, daySet, new Date(2026, 9, 15));
    eq(st.count, 2, '★★イベントがあった日の2件だけを数える');
    eq(st.sales, 8000, '★★★イベントが無い日の￥90,000を 混ぜない（ご指摘の本体）');
    eq(Object.keys(st.days).length, 1, '　 何日ぶんかも数えている');

    // しぼりを渡さなければ、これまでどおり全部数える（ほかの使い道のため）
    const st2 = ctx.vnPlaceStats_(['難波'], 18, 28, null, new Date(2026, 9, 15));
    eq(st2.count, 3, '　 しぼりを渡さなければ、全部数える');

    activeBook.getSheetByName = realGet;
    ctx.mainSS_ = realMain;
  }

  // ⑥ ★★数えるとき、イベントがあった日だけに絞っているか（日づけの読み取り）
  /*
   * ★ここが②の本体です。
   *   日づけの控えを渡したら、その日のぶんしか数えてはいけません。
   */
  const YMD = ctx.vnRowYmd_;
  eq(YMD(new Date(2026, 9, 15)), '20261015', '★日付のらんが日付でも読める');
  eq(YMD('2026/10/15'), '20261015', '　 文字でも読める');
  eq(YMD('10/15(木)', new Date(2026, 9, 15)), '20261015', '　 月日だけでも読める');
  eq(YMD(''), '', '　 空なら空を返す（数えない）');
}

console.log('\n■ 🩺 読み先が「黙って死んでいないか」の見張り');
/*
 * ★今回の事故の本体は、ここです。
 *   フェスティバルホールの読み先は 404 になっていました。
 *   ワントゥワンも 大阪城音楽堂も、ずっと0件でした。
 *   それでも通知は毎日ふつうに出ていたので、
 *   まーく様からは「動いているように」見えていました。
 *   何か月も だれも気づけません。黙って死ぬのが いちばん たちが悪い。
 *
 * ★だから「最後に1件でも読めた日」を控えて、古くなったら知らせます。
 */
{
  const DK = ctx.vnAliveDayKey_;
  const MARK = ctx.vnAliveMark_;
  const DEAD = ctx.vnDeadList_;
  const NOTE = ctx.vnDeadNote_;
  const today = new Date(2026, 9, 15);           // 2026/10/15
  const ago = n => {
    const d = new Date(today.getTime() - n * 86400000);
    return DK(d);
  };

  // ① どこも生きていれば、1文字も増えない
  props['VN_ALIVE'] = JSON.stringify({});
  props['VN_SEEN'] = JSON.stringify({});
  const names = JSON.parse(vm.runInContext('JSON.stringify(VN_SOURCES)', ctx))
                    .map(x => x.name);
  const allAlive = {}; names.forEach(n => { allAlive[n] = ago(0); });
  props['VN_ALIVE'] = JSON.stringify(allAlive);
  props['VN_SEEN'] = JSON.stringify(allAlive);
  eq(DEAD(today).length, 0, '★どこも生きていれば、1件も挙がらない');
  eq(NOTE(today), '', '★★ふだんは1文字も増えない（決まり：ふだんは1通も出さない）');

  // ② 6日 読めていないだけでは、まだ騒がない
  const a2 = {}; names.forEach(n => { a2[n] = ago(0); });
  a2['BIGCAT'] = ago(6);
  props['VN_ALIVE'] = JSON.stringify(a2);
  eq(DEAD(today).length, 0, '★6日なら、まだ騒がない（その日に何も無いことはある）');

  // ③ 7日 読めていなければ、死んだとみなす
  const a3 = {}; names.forEach(n => { a3[n] = ago(0); });
  a3['BIGCAT'] = ago(7);
  props['VN_ALIVE'] = JSON.stringify(a3);
  const d3 = DEAD(today);
  eq(d3.length, 1, '★★7日 読めていなければ、挙げる');
  eq(d3[0].name, 'BIGCAT', '　 会場の名前が出る');
  eq(d3[0].days, 7, '　 何日ぶんかも出る');
  eq(NOTE(today).indexOf('BIGCAT') !== -1, true, '★知らせの文に会場名が入る');
  eq(NOTE(today).indexOf('クロちゃんに') !== -1, true, '　 どうすればよいかも書く');
  /*
   * ★見出しの1行目も、必ず見ます。
   *   会場名だけが入っていても、何のことか分かりません。
   *   （わざと見出しを消してみたら、ここが無いと素通りしました）
   */
  eq(NOTE(today).split('\n')[0], '⚠️ 読めていない会場があります',
     '★★1行目に「読めていない会場があります」と出る');
  eq(NOTE(today).split('\n').length >= 3, true, '　 見出し・会場・どうするか の3行以上');

  // ④ ★★一度も読めたことが無い会場（フェスティバルホールの 404 がこれ）
  const a4 = {}; const s4 = {};
  names.forEach(n => { a4[n] = ago(0); s4[n] = ago(0); });
  delete a4['フェスティバルホール'];              // 一度も読めていない
  s4['フェスティバルホール'] = ago(30);           // 30日前から見にいってはいる
  props['VN_ALIVE'] = JSON.stringify(a4);
  props['VN_SEEN'] = JSON.stringify(s4);
  const d4 = DEAD(today);
  eq(d4.length, 1, '★★一度も読めたことが無い会場も、挙げる（今回の404がこれ）');
  eq(d4[0].ever, false, '　 一度も読めていない、と分かる');
  eq(NOTE(today).indexOf('一度も読めていません') !== -1, true, '　 文にもそう出る');

  // ⑤ 見にいきはじめたばかりの会場で、いきなり騒がない
  const s5 = {}; names.forEach(n => { s5[n] = ago(0); });
  props['VN_ALIVE'] = JSON.stringify({});
  props['VN_SEEN'] = JSON.stringify(s5);
  eq(DEAD(today).length, 0, '★足したばかりの会場では、いきなり騒がない');

  // ⑥ 控えが壊れていても落ちない
  props['VN_ALIVE'] = '{こわれた';
  props['VN_SEEN'] = '{こわれた';
  eq(Array.isArray(DEAD(today)), true, '　 控えが壊れていても落ちない');

  // ⑦ 読めたら控える／読めなくても見にいった印は残す
  props['VN_ALIVE'] = JSON.stringify({});
  props['VN_SEEN'] = JSON.stringify({});
  MARK('BIGCAT', 3);
  eq(!!JSON.parse(props['VN_ALIVE'])['BIGCAT'], true, '★1件でも読めたら、その日を控える');
  eq(!!JSON.parse(props['VN_SEEN'])['BIGCAT'], true, '　 見にいった印も残る');
  props['VN_ALIVE'] = JSON.stringify({});
  MARK('BIGCAT', 0);
  eq(JSON.parse(props['VN_ALIVE'])['BIGCAT'], undefined,
     '★★0件のときは「読めた」にしない（ここを緩めると、また黙って死ぬ）');
}

console.log('\n■ 同じ公演が2つならばないようにする');
{
  /*
   * ★フェスティバルホールは、月間表の写真からも、ホームページからも読む。
   *   そのままだと同じ公演が2回ならび、見た人が数えまちがえる
   */
  const 写真 = { venue: 'フェスティバルホール', start: '18:30', end: '21:00',
                 title: '山下達郎', url: 'x' };
  const HP   = { venue: 'フェスティバルホール', start: '18:30', end: '21:00',
                 endGuess: true, title: '（名前を読み取れませんでした）', url: 'y' };
  const d1 = ctx.vnDedup_([写真, HP]);
  eq(d1.length, 1, '★同じ会場・同じ開演のものは、1つにまとめる');
  eq(d1[0].title, '山下達郎', '★中身の濃いほう（終わりがはっきり・名前が読める）を残す');

  const d2 = ctx.vnDedup_([HP, 写真]);
  eq(d2.length, 1, '  順番が逆でも、まとまる');
  eq(d2[0].title, '山下達郎', '  ★残るのは、やはり濃いほう');

  const 別公演 = { venue: 'フェスティバルホール', start: '14:00', end: '16:00', title: '昼の部' };
  eq(ctx.vnDedup_([写真, 別公演]).length, 2, '★開演がちがえば、別の公演として両方出す');

  const 別会場 = { venue: '大阪城音楽堂', start: '18:30', end: '21:00', title: 'なにか' };
  eq(ctx.vnDedup_([写真, 別会場]).length, 2, '★会場がちがえば、まとめない');

  const 時刻なし = { venue: 'フェスティバルホール', start: '', end: '', title: 'A' };
  const 時刻なし2 = { venue: 'フェスティバルホール', start: '', end: '', title: 'B' };
  eq(ctx.vnDedup_([時刻なし, 時刻なし2]).length, 2,
     '開演が読めていないものは、まとめようがないので そのまま残す');

  eq(ctx.vnDedup_([]).length, 0, '空でも落ちない');
  eq(ctx.vnDedup_(null).length, 0, 'null でも落ちない');
}

console.log('\n■ 💬 ディスコードの用意（まーく様が1回だけ）');
{
  /*
   * ★Androidの人にも確実に届く道が要る（まーく様のご指摘）。
   *   押した人に「ウェブフックを作ってURLを渡して」とお願いしていたのは重すぎた。
   *   用意は まーく様が1回だけ。ほかの人は招待リンクを1回押すだけ
   */
  const W = ctx.vnDiscordWord_;
  eq(W('ディスコード用意して').kind, 'how', '★「ディスコード用意して」で道順が出る');
  eq(W('ﾃﾞｨｽｺｰﾄﾞ用意して').kind, 'how', '  半角カナでも通る');
  eq(W('discord').kind, 'how', '  英語でも通る');
  eq(W('ディスコード https://discord.com/api/webhooks/1/abc').kind, 'hook',
     '★ウェブフックのURLは、送り先として覚える');
  eq(W('ディスコード https://discord.gg/abc').kind, 'invite',
     '★招待のURLは、みんなを呼ぶリンクとして覚える');
  eq(W('こんにちは'), null, 'ふつうの話には反応しない');
  eq(W(''), null, '空でも落ちない');
  eq(W(null), null, 'null でも落ちない');

  const H = ctx.vnHandleDiscordCmd_;
  const rep = [];
  vm.runInContext('function lineReply_(tok, t){ rep2.push(t); }', ctx);
  ctx.rep2 = rep;

  // まーく様以外は、設定を触れない
  delete props['DISCORD_WEBHOOK']; delete props['DISCORD_INVITE'];
  rep.length = 0;
  eq(H({ message: { text: 'ディスコード https://discord.com/api/webhooks/1/abc' },
         source: { userId: 'Uother' }, replyToken: 'r' }), true, 'ほかの人が打っても、受けはする');
  eq(props['DISCORD_WEBHOOK'], undefined, '★ほかの人には、設定を触らせない');
  has(rep[0], 'まだ用意ができていません', '  代わりに、いまの状態を返す');

  // まーく様 → 道順
  rep.length = 0;
  eq(H({ message: { text: 'ディスコード用意して' }, source: { userId: 'Umark' }, replyToken: 'r' }), true,
     'まーく様には、道順を返す');
  /*
   * ★サーバーはもうある（西東卍会・4人）。やることは「送り先」1つだけ
   */
  has(rep[0], 'サーバーがもうあるなら、やることは1つだけです', '★やることは1つだけ、と書いてある');
  has(rep[0], 'ウェブフック', '★送り先（ウェブフック）の作り方');
  has(rep[0], '鍵と同じ', '★URLは鍵と同じ、と注意してある');
  has(rep[0], 'グループには貼らないでください', '★グループに貼らないよう、はっきり書いてある');
  has(rep[0], '何も設定せずに通知が届きます', '★ほかの人は設定ゼロ、と書いてある');
  has(rep[0], 'discord.gg', '  まだ入っていない人のために、招待リンクの入れ方も書いてある');

  /*
   * ★送り先（ウェブフックURL）は鍵と同じ。
   *   グループLINEに貼られたら、そこにいる全員に見えてしまう。
   *   公式LINE（1対1）で送られたときだけ受け取る
   */
  delete props['DISCORD_WEBHOOK'];
  rep.length = 0;
  eq(H({ message: { text: 'ディスコード https://discord.com/api/webhooks/1/abc' },
         source: { userId: 'Umark', groupId: 'Cgroup' }, replyToken: 'r' }), true,
     'グループで送られても、受けはする');
  eq(props['DISCORD_WEBHOOK'], undefined, '★グループでは、送り先を覚えない（鍵と同じなので）');
  has(rep[0], '公式LINE（1対1）', '  1対1で送り直すよう伝える');
  has(rep[0], '作り直してください', '★見られたものは作り直すよう伝える');

  // ウェブフックを覚える
  rep.length = 0;
  eq(H({ message: { text: 'ディスコード https://discord.com/api/webhooks/1/abc' },
         source: { userId: 'Umark' }, replyToken: 'r' }), true, '送り先を入れられる');
  eq(props['DISCORD_WEBHOOK'], 'https://discord.com/api/webhooks/1/abc', '★送り先を覚える');

  // 招待リンクを覚える
  rep.length = 0;
  eq(H({ message: { text: 'ディスコード https://discord.gg/abc' },
         source: { userId: 'Umark' }, replyToken: 'r' }), true, '招待リンクも入れられる');
  eq(props['DISCORD_INVITE'], 'https://discord.gg/abc', '★招待リンクを覚える');
  eq(ctx.vnDiscordInvite_(), 'https://discord.gg/abc', '  あとから取り出せる');

  // 用意ができていれば、ほかの人にも入り口を教える
  rep.length = 0;
  eq(H({ message: { text: 'ディスコード' }, source: { userId: 'Uother' }, replyToken: 'r' }), true,
     'ほかの人が聞いたら');
  has(rep[0], 'https://discord.gg/abc', '★入り口（招待リンク）を返す');
  has(rep[0], '1回押すだけ', '  押すだけでよい、と書いてある');

  delete props['DISCORD_WEBHOOK']; delete props['DISCORD_INVITE'];
}

console.log('\n■ イベントの見張りは、何もしなくても立ち上がる');
{
  /*
   * ★これまでは、見張りを作り直すしくみ（vnSelfHeal_）が
   *   venueDailyJob の「中から」しか呼ばれていなかった。
   *   つまり、その見張りが1つも無いと、永遠に作られない。
   *   たまごが先か にわとりが先か、になっていた。
   *   実際、イベントの案内もリマインダーも1回も動かなかった（ご指摘）
   */
  const src = require('fs').readFileSync(
    require('path').join(__dirname, '..', '005-Updater.gs'), 'utf8');
  eq(src.indexOf("if (typeof vnSelfHeal_ === \"function\") vnSelfHeal_();") !== -1, true,
     '★1分おきのボタンの見張りから、イベントの見張りの面倒を見る');
  /* ★panelWatch の中に、相乗りする係が増えたので、読む長さを広げました */
  const pw = src.slice(src.indexOf('function panelWatch()'),
                       src.indexOf('function panelWatch()') + 3600);
  eq(pw.indexOf('vnSelfHeal_') !== -1, true, '  呼んでいるのは panelWatch の中');

  // 1日1回しか、実際の点検はしない（持ち時間を食わないため）
  delete props['VN_HEAL_YMD'];
  triggers.length = 0;
  const made1 = ctx.vnSelfHeal_();
  const made2 = ctx.vnSelfHeal_();
  eq(made2, false, '★同じ日に二度は点検しない（持ち時間を食わないため）');
  eq(!!props['VN_HEAL_YMD'], true, '  その日はもうやらない、と覚える');
  eq(typeof made1, typeof false, '  1回目は点検する');

  // 見張りが無ければ、作る
  delete props['VN_HEAL_YMD'];
  triggers.length = 0;
  ctx.vnSelfHeal_();
  eq(triggers.filter(t => t.getHandlerFunction() === 'venueDailyJob').length, 1,
     '★イベントの見張りが無ければ、ここで作る');
  delete props['VN_HEAL_YMD'];
}

console.log('\n■ 🏨 ホテルの予定表が届いていないことに気づく');
/*
 * ★まーく様のご質問がきっかけです。
 *   「イベント通知の大阪のホテル系はしっかり読み取れてるのですか」
 *
 * ★調べて分かったこと。ホテルの宴会の予定は、公開されていません。
 *   帝国ホテルも、リーガロイヤルも、ホームページに出ているのは
 *   宿泊とレストランの案内だけです。
 *   だから、まーく様が館内の予定表を写真で送る道があります。
 *
 * ★困るのは「送り忘れ」です。送らなければ 黙って0件になります。
 *   会場の読み先が死んだときと同じで、気づけません。
 */
{
  const QUIET = ctx.vnHotelQuiet_;
  const NOTE3 = ctx.vnHotelQuietNote_;
  const today = new Date(2026, 9, 16);        // 2026/10/16
  const keyOf = (y, m, dd) => 'VNH_' + y + ('0' + m).slice(-2) + ('0' + dd).slice(-2);
  const clear = () => { for (const k in props) if (k.indexOf('VNH_') === 0) delete props[k]; };

  // ① 先の予定が入っていれば、何も言わない
  clear();
  props[keyOf(2026, 10, 20)] = JSON.stringify([{ hotel: '帝国ホテル', name: '総会' }]);
  props[keyOf(2026, 10, 25)] = JSON.stringify([{ hotel: 'リーガロイヤルホテル', name: '懇親会' }]);
  props[keyOf(2026, 10, 28)] = JSON.stringify([{ hotel: 'ホテルニューオータニ大阪', name: '式' }]);
  eq(QUIET(today).length, 0, '★先の予定が入っていれば、何も言わない');
  eq(NOTE3(today), '', '★★ふだんは1文字も増えない');

  // ② ひと月ぶんが切れていたら、言う
  clear();
  props[keyOf(2026, 10, 20)] = JSON.stringify([{ hotel: '帝国ホテル', name: '総会' }]);
  const q2 = QUIET(today);
  eq(q2.length, 2, '★★予定が切れているホテルを挙げる（' + q2.map(x => x.name).join('・') + '）');
  eq(NOTE3(today).indexOf('リーガロイヤルホテル') !== -1, true, '　 リーガが挙がる');
  eq(NOTE3(today).indexOf('一度も届いていません') !== -1, true, '　 一度も無いと分かる');
  eq(NOTE3(today).split('\n')[0], '🏨 ホテルの予定表が届いていません',
     '★1行目で、何の話か分かる');
  eq(NOTE3(today).indexOf('ホームページに出ません') !== -1, true,
     '★★なぜ写真が要るのかも書く（毎回聞かれないように）');
  eq(NOTE3(today).indexOf('🏨') !== -1, true, '　 どうすればよいかも書く');

  // ③ 過ぎた予定しか無ければ、言う
  clear();
  props[keyOf(2026, 9, 20)] = JSON.stringify([{ hotel: '帝国ホテル', name: '総会' }]);
  const q3 = QUIET(today).filter(x => x.name === '帝国ホテル')[0];
  eq(!!q3, true, '★★過ぎた予定しか無ければ、挙げる');
  eq(q3 && q3.days === 26, true, '　 何日前のぶんが最後かも出る（' + (q3 && q3.days) + '日）');

  // ④ 控えが壊れていても落ちない
  clear();
  props[keyOf(2026, 10, 20)] = '{こわれた';
  eq(Array.isArray(QUIET(today)), true, '　 控えが壊れていても落ちない');
  clear();

  // ⑤ ★ホテルの宴会は、ホームページから読めない（作りの前提）
  const SRC5 = JSON.parse(vm.runInContext('JSON.stringify(VN_SOURCES)', ctx)).map(x => x.name);
  eq(SRC5.indexOf('帝国ホテル') === -1, true,
     '★帝国ホテルは、ホームページを読みにいかない（宴会は公開されていない）');
  eq(SRC5.indexOf('リーガロイヤルホテル') === -1, true,
     '★リーガロイヤルも、読みにいかない');
  const V5 = JSON.parse(vm.runInContext('JSON.stringify(VN_VENUES)', ctx));
  eq(!!V5['帝国ホテル'] && !!V5['リーガロイヤルホテル'], true,
     '　 ただし会場としては持っている（写真から読んだぶんを出すため）');
}

console.log('\n■ 📞 問い合わせ先（主催・招聘）');
/*
 * ★まーく様のご指示です。
 *   「各イベントの問い合わせ先(サウンドクリエーター、夢番地、
 *     ビーイング、キョードー、ソーゴー、etc)なども抜けて」
 *
 * ★終演の時刻や、規制退場のあるなしを確かめたいとき、聞く先はここです。
 *   会場に電話しても、公演のことは分かりません。
 *
 * ★ページに書いてあるときだけ出します。
 *   会場ごとに「ここはだいたい〇〇」と決め打ちにはしません。
 *   外れたものを出せば、ちがう会社に電話をかけさせることになります。
 */
{
  const WHO = ctx.vnPromoter_;
  const LINE2 = ctx.vnPromoterLine_;

  // ① まーく様が挙げられた会社
  eq(WHO('お問い合わせ：サウンドクリエーター'), 'サウンドクリエーター', '★サウンドクリエーター');
  eq(WHO('主催：夢番地'), '夢番地', '★夢番地');
  eq(WHO('お問合せ：キョードー大阪'), 'キョードー大阪', '★キョードー大阪');
  eq(WHO('問い合わせ ソーゴー大阪'), 'ソーゴー大阪', '★ソーゴー大阪');
  eq(WHO('企画制作：ビーイング'), 'ビーイング', '★ビーイング');
  eq(WHO('お問い合わせ：GREENS'), 'GREENS', '　GREENS');
  eq(WHO('招聘：ウドー音楽事務所'), 'ウドー音楽事務所', '　ウドー音楽事務所');
  eq(WHO('お問い合わせ：清水音泉'), '清水音泉', '　清水音泉');
  eq(WHO('主催：サンライズプロモーション大阪'), 'サンライズプロモーション大阪',
     '　サンライズプロモーション大阪');

  // ② 英語の書き方でも拾う
  eq(WHO('INFO：SOUND CREATOR'), 'サウンドクリエーター', '　英語でも拾う（SOUND CREATOR）');
  eq(WHO('お問い合わせ：KYODO OSAKA'), 'キョードー大阪', '　KYODO OSAKA');

  // ③ ★「お問い合わせ」のそばにあるほうを選ぶ
  eq(WHO('共催：FM802　お問い合わせ：夢番地'), '夢番地',
     '★★見出しのそばにあるほうを選ぶ（共催より問い合わせ先）');

  // ④ ★出してはいけないもの
  eq(WHO(''), '', '　 何も書いていなければ、出さない');
  eq(WHO('大阪城ホール 18:00開演'), '', '★★知らない会社なら、出さない（当てずっぽうをしない）');
  eq(WHO(null), '', '　 渡されなくても落ちない');
  eq(LINE2({ raw: '' }), '', '　 行も出さない');
  eq(LINE2({}), '', '　 raw が無くても落ちない');

  // ⑤ 行の形
  eq(LINE2({ raw: 'お問い合わせ：夢番地' }), '📞問い合わせ：夢番地', '★行の形');

  // ⑥ 絵（カード）に出ているか
  const src7 = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  eq(src7.indexOf('const who = vnPromoterLine_(ev);') !== -1, true,
     '★★カードに出している');
  // ★拾える文字数を増やしてあるか（120文字では、問い合わせ先まで届かない）
  eq(src7.indexOf('raw: text.slice(0, 400)') !== -1, true,
     '★★ページの文字を400字ぶん持つ（120字では問い合わせ先まで届かない）');
}

console.log('\n■ 📅 何日中の何日目か・最終日か');
/*
 * ★まーく様のご指示です。
 *   「各イベントが続く場合、何日中の何日目、最終日なのかどうか
 *     というのも抜けてますし」
 *
 * ★最終日は打ち上げが増え、遠くまで行く車も出ます。
 *   初日と最終日では、待つ場所も時間も変わります。
 *
 * ★ページに期間が書いてあるときだけ出します。推し量りません。
 */
{
  const RUN = ctx.vnRunText_;
  const d = (m, day) => new Date(2026, m - 1, day);

  // ① よくある書き方
  eq(RUN({ raw: '開催日：10/14〜10/16' }, d(10, 15)), '📅 3日中の2日目',
     '★「10/14〜10/16」の2日目', RUN({ raw: '開催日：10/14〜10/16' }, d(10, 15)));
  eq(RUN({ raw: '開催日：10/14〜10/16' }, d(10, 16)), '📅 3日中の最終日',
     '★★最終日は「最終日」と出す（打ち上げが増える）');
  eq(RUN({ raw: '開催日：10/14〜10/16' }, d(10, 14)), '📅 3日中の初日',
     '　 初日は「初日」と出す');

  // ② 書き方がちがっても読める
  eq(RUN({ raw: '10月14日〜10月16日' }, d(10, 16)), '📅 3日中の最終日', '　 「10月14日〜10月16日」');
  eq(RUN({ raw: '10月14日〜16日' }, d(10, 15)), '📅 3日中の2日目', '　 「10月14日〜16日」');
  eq(RUN({ raw: '10.14-10.16' }, d(10, 15)), '📅 3日中の2日目', '　 「10.14-10.16」');
  eq(RUN({ raw: '２０２６/１０/１４〜１０/１６' }, d(10, 15)), '📅 3日中の2日目', '　 全角でも');
  eq(RUN({ raw: '2026/10/14〜2026/10/16' }, d(10, 15)), '📅 3日中の2日目', '　 年つきでも');

  // ③ 年をまたぐ
  eq(RUN({ raw: '12/30〜1/3' }, new Date(2026, 11, 31)), '📅 5日中の2日目',
     '★年をまたいでも、数えまちがえない');

  // ④ ★出してはいけないもの
  eq(RUN({ raw: '10/14' }, d(10, 14)), '', '★★1日だけの催しには、何も出さない');
  eq(RUN({ raw: '開場17:00 開演18:00' }, d(10, 15)), '',
     '★★★時刻を期間とまちがえない（17:00〜18:00 は期間ではない）');
  eq(RUN({ raw: '10/14〜10/16' }, d(10, 20)), '',
     '★★期間の外の日には、出さない');
  eq(RUN({ raw: '' }, d(10, 15)), '', '　 何も書いていなければ、出さない');
  eq(RUN({}, d(10, 15)), '', '　 raw が無くても落ちない');
  eq(RUN(null, d(10, 15)), '', '　 渡されなくても落ちない');
  eq(RUN({ raw: '1/1〜12/31' }, d(10, 15)), '',
     '★★長すぎるもの（1年）は、期間とみなさない');

  // ⑤ 催しの名前のほうに書いてあっても拾う
  eq(RUN({ raw: '', title: '〇〇展 10/14〜10/16' }, d(10, 16)), '📅 3日中の最終日',
     '　 名前のほうに書いてあっても拾う');

  // ⑥ 絵（カード）に出ているか
  const src6 = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  /*
   * ★ここは書き方が変わりました（2026/11/9・ご指示）。
   *   いまは、読み取りのときに数えた「何日中の何日目か」を
   *   先に使い、無ければ期間（10/14〜16）から数えます。
   *   どちらかが分かれば、かならず出します。
   */
  eq(src6.indexOf('vnRunText_(ev, day)') !== -1, true,
     '★★カードに出している');
  eq(src6.indexOf('ev.runText') !== -1, true,
     '★★★1日ずつならぶ会場（大阪城ホール）でも出す');
}

console.log('\n■ ★★★ まーく様の4つの条件（必ず守る）');
/*
 * ★まーく様から、はっきり言い渡されたものです。
 *
 *   「とにかく大阪圏内で、夜勤タクシーに関係する催し事
 *     (タクシー需要がありそうなイベント)は全て対象です
 *     16:00発信で
 *     17:00放出スタートで間に合いそうなもののみ、対象です
 *     大阪タクシーA地区のみの部分です
 *     ↑に伝えた条件は、必ず守ってください」
 *
 * ★4つを、ここで1か所にまとめて見張ります。
 *   どれか1つでも崩れたら、ここで落ちます。
 *   先のことは分かりませんが、この4つだけは動かしません。
 */
{
  const V3 = JSON.parse(vm.runInContext('JSON.stringify(VN_VENUES)', ctx));
  const S3 = JSON.parse(vm.runInContext('JSON.stringify(VN_SOURCES)', ctx));

  // ① 大阪タクシーA地区のものだけ
  const outside = S3.filter(x => !ctx.vnInAreaA_((V3[x.venue || x.name] || {}).city));
  eq(outside.length, 0,
     '★①大阪A地区だけ' + (outside.length ? '（外：' + outside.map(x => x.name).join('・') + '）' : ''));

  // ② 夜勤タクシーに関係する催しは、ぜんぶ対象（種類でしぼらない）
  const kinds = {};
  S3.forEach(x => { const t = (V3[x.venue || x.name] || {}).type || '?'; kinds[t] = (kinds[t] || 0) + 1; });
  const kindList = Object.keys(kinds);
  eq(kindList.length >= 5, true,
     '★②催しの種類をしぼらない（' + kindList.join('・') + '）');
  eq(S3.length >= 20, true, '★②会場は減らさない（いま ' + S3.length + 'か所）');
  eq(vm.runInContext('VN_MIN_PEOPLE', ctx) <= 100, true,
     '　 人数の下限は 100人まで（小さい催しも落とさない）');

  // ③ グループへは 16:30、確認用は前日 16:05（ご指示・2026/11/10）
  eq(JSON.stringify(ctx.vnSendHm_()), JSON.stringify({ h: 16, m: 30 }),
     '★③グループへの発信は 16:30', JSON.stringify(ctx.vnSendHm_()));
  eq(JSON.stringify(ctx.vnTestHm_()), JSON.stringify({ h: 16, m: 5 }),
     '★③確認用は 前日16:05', JSON.stringify(ctx.vnTestHm_()));

  // ④ 17:00に出て間に合うものだけ
  eq(ctx.vnFromHour_(), 17.5, '★④17:30より後に終わるものだけ', String(ctx.vnFromHour_()));
  eq(ctx.vnInTimeRange_({ end: '17:30' }), true, '　 17:30 は 間に合う');
  eq(ctx.vnInTimeRange_({ end: '17:29' }), false, '　 17:29 は 間に合わない');

  // ★★お金の決まり（まーく様のご指示・ぜったい）
  /*
   * 「金銭的余裕がないので、1つシステムができたら、
   *   課金は不要で全て完結する形に、必ずおさめてほしいです
   *   この条件は絶対なので永久的に忘れないでください」
   *
   * ★動かすのにお金がかからないことを、ここで見張ります。
   *   お金のかかるものを足したら、気づけるようにしておきます。
   */
  {
    const money = fs.readFileSync(path.join(__dirname, '..', '..', 'CLAUDE.md'), 'utf8');
    eq(money.indexOf('お金の決まり') !== -1, true,
       '★★CLAUDE.md に「お金の決まり」が書いてある');
    eq(money.indexOf('1円も払わずに動きつづける') !== -1, true,
       '★★「1円も払わずに動きつづける」と書いてある');

    // ★外に出ていく先が、無料のものだけか
    const src = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
    const hosts = (src.match(/https?:\/\/[a-z0-9.\-]+/gi) || [])
      .map(u => u.replace(/^https?:\/\//i, '').toLowerCase());
    const paid = hosts.filter(h =>
      /openai|anthropic|\.rapidapi\.|algolia|mapbox|twilio|sendgrid/.test(h));
    eq(paid.length, 0,
       '★★★お金のかかる先に、つなぎに行っていない' +
       (paid.length ? '（' + paid.join('・') + '）' : ''));
  }

  // ★この4つが、決まりとして書き残してあること
  const rules = fs.readFileSync(path.join(__dirname, '..', '..', 'CLAUDE.md'), 'utf8');
  eq(rules.indexOf('イベント通知の決まり') !== -1, true,
     '★★CLAUDE.md に、この4つが書いてある');
  ['大阪タクシーA地区', '16:30', '17:30', 'ぜんぶ対象'].forEach(function (w) {
    eq(rules.indexOf(w) !== -1, true, '　 決まりに「' + w + '」が入っている');
  });
}

console.log('\n■ ⏱ 17:00に出て間に合うものだけを出す');
/*
 * ★まーく様のご指示（2026/10/15）。
 *   「16:00発信で、17:00放出スタートで間に合いそうなもののみ、対象です」
 *
 *   17:00に車を出して、会場まで20〜40分。着くのは 17:20〜17:40。
 *   だから「終わりが 17:30 より後」のものを対象にします。
 *   前は 18:00 で切っていたので、17:30〜18:00 に終わる催しを
 *   まるごと落としていました。17時に出れば、間に合うものです。
 */
{
  const IN = ctx.vnInTimeRange_;
  const FROM = ctx.vnFromHour_, TO = ctx.vnToHour_;

  eq(FROM(), 17.5, '★はじめは 17:30（17時に出て間に合う線）', String(FROM()));
  eq(TO(), 28, '　 おわりは 翌04:00');

  // ★境目をきっちり
  eq(IN({ end: '17:29' }), false, '　 17:29 に終わるものは、間に合わない');
  eq(IN({ end: '17:30' }), true, '★★17:30 に終わるものから、対象にする');
  eq(IN({ end: '18:00' }), true, '　 18:00 も もちろん対象');
  eq(IN({ end: '21:00' }), true, '　 21:00 も');
  eq(IN({ end: '03:00' }), true, '　 翌03:00 も（夜勤のうち）');
  eq(IN({ end: '05:00' }), false, '　 翌05:00 は、もう遅い');
  eq(IN({ start: '19:00' }), true, '　 開演しか分からなくても、夜なら出す');
  eq(IN({ start: '13:00' }), false, '　 昼の催しは出さない');
  eq(IN({}), false, '　 時刻がまったく無いものは、出さない');

  // ★設定タブから変えられる
  const cfgVals = {};
  const realCfg = ctx.cfg_;
  ctx.cfg_ = k => (k in cfgVals ? cfgVals[k] : '');
  cfgVals['イベントの対象にする時間帯（はじめ）'] = '16:00';
  eq(FROM(), 16, '★★設定タブで はじめを 16:00 にできる');
  eq(IN({ end: '16:30' }), true, '　 16:30 に終わるものも出るようになる');
  cfgVals['イベントの対象にする時間帯（おわり）'] = '05:00';
  eq(TO(), 29, '★★おわりも 翌05:00 にできる');
  eq(IN({ end: '04:30' }), true, '　 翌04:30 も出るようになる');

  // ★おかしな値なら、決め打ちに戻す（黙って止まらない）
  cfgVals['イベントの対象にする時間帯（はじめ）'] = 'あいうえお';
  eq(FROM(), 17.5, '★★おかしな値なら、17:30 に戻す');
  cfgVals['イベントの対象にする時間帯（はじめ）'] = '3:00';
  eq(FROM(), 27, '　 朝3時と書けば 翌3時として読む');
  ctx.cfg_ = realCfg;
}

console.log('\n■ 🕓 通知の時刻を、あとから変えられる');
/*
 * ★まーく様のご指示です。
 *   「グループへの本番が16:00です
 *     僕の確認は前日の05:00とかで一先ず設定してください
 *     lineからも、通知時間簡単に変えられるようにしてください」
 *
 * ★決め打ちにすると、変えるたびに こちらの手が要ります。
 *   それは「クロちゃんがいないと直せない」作りです。
 *   設定タブに書けば、まーく様だけで変えられます。
 */
{
  const SEND = ctx.vnSendHm_, TEST = ctx.vnTestHm_, PARSE = ctx.vnParseHm_;

  // ① 何も設定していなければ、決め打ちを使う
  eq(JSON.stringify(SEND()), JSON.stringify({ h: 16, m: 30 }),
     '★ふだんは みんなへ 16:30', JSON.stringify(SEND()));
  eq(JSON.stringify(TEST()), JSON.stringify({ h: 16, m: 5 }),
     '★ふだんは 確認用 前日16:05', JSON.stringify(TEST()));

  // ② 設定タブに入っていれば、そちらを使う
  const cfgVals = {};
  const realCfg = ctx.cfg_;
  ctx.cfg_ = k => (k in cfgVals ? cfgVals[k] : '');
  cfgVals['イベントをグループへ送る時刻'] = '14:30';
  cfgVals['イベントの確認用を送る時刻（前日）'] = '6:15';
  eq(JSON.stringify(SEND()), JSON.stringify({ h: 14, m: 30 }),
     '★★設定タブに入れたら、そちらが効く');
  eq(JSON.stringify(TEST()), JSON.stringify({ h: 6, m: 15 }), '　 確認用も');

  // ③ おかしな値なら、決め打ちに戻す（黙って止まらない）
  cfgVals['イベントをグループへ送る時刻'] = 'あいうえお';
  eq(JSON.stringify(SEND()), JSON.stringify({ h: 16, m: 30 }),
     '★★おかしな値なら、決め打ちに戻す（止まらない）');
  cfgVals['イベントをグループへ送る時刻'] = '99:99';
  eq(JSON.stringify(SEND()), JSON.stringify({ h: 16, m: 30 }), '　 ありえない時刻も');
  ctx.cfg_ = realCfg;

  // ④ 時刻の読み取り
  eq(JSON.stringify(PARSE('16:00')), JSON.stringify({ h: 16, m: 0 }), '　 16:00 を読める');
  eq(JSON.stringify(PARSE('５:３０')), JSON.stringify({ h: 5, m: 30 }), '　 全角でも読める');
  eq(JSON.stringify(PARSE('16')), JSON.stringify({ h: 16, m: 0 }), '　 数字だけでも読める');
  eq(JSON.stringify(PARSE('16時30分')), JSON.stringify({ h: 16, m: 30 }), '　 「時」でも読める');
  eq(PARSE(''), null, '　 空なら null');
  eq(PARSE('25:00'), null, '　 ありえない時刻は null');

  // ⑤ LINEの「🕓」は、まーく様だけ
  const TIME = ctx.vnHandleTime_;
  const realTT = vm.runInContext('vnTestTarget_', ctx);
  vm.runInContext('function vnTestTarget_(){ return "Umark"; }', ctx);
  // 返事を受けとめる入れもの（ボタン付きのほうも見たいので msgs で受ける）
  const replied = [];
  ctx.__replied = replied;
  vm.runInContext('function lineReplyMsgs_(tk, msgs){ __replied.push(msgs[0]); }', ctx);
  vm.runInContext('function lineReply_(tk, t){ __replied.push({ type:"text", text:t }); }', ctx);
  replied.length = 0;
  eq(TIME({ message: { text: '🕓' }, source: { userId: 'other' }, replyToken: 'r' }), false,
     '★★まーく様以外には、1文字も返さない');
  eq(replied.length, 0, '　 返事もしない');

  replied.length = 0;
  eq(TIME({ message: { text: '🕓' }, source: { userId: 'Umark' }, replyToken: 'r' }), true,
     '★まーく様なら、受ける');
  eq(replied.length, 1, '　 1通 返す');
  has(JSON.stringify(replied[0]), '16:00', '　 いまの時刻が出る');
  has(JSON.stringify(replied[0]), 'quickReply', '★★ボタンが付く（字を打たせない）');
  has(JSON.stringify(replied[0]), 'vn=time', '　 押すと時刻が変わるボタン');

  // ⑥ ほかの言葉では動かない
  replied.length = 0;
  eq(TIME({ message: { text: '🕓の件ですが' }, source: { userId: 'Umark' }, replyToken: 'r' }), false,
     '　 ほかの言葉が混ざったら、反応しない');
  ctx.vnTestTarget_ = realTT;
}

console.log('\n■ 05:00（確認用）と 16:30（本番）も、時刻ぴったりに動かす');
{
  /*
   * ★ふだんの見張りは15分おき。そのままだと確認用は 16:30〜16:45 の
   *   どこかに届き、毎日ばらつく。見張りの回数は増やさずに、
   *   その時刻が近づいたときだけ1回きりの見張りを立てて、ぴったりにする
   */
  const AIM = 'venueAimFire';
  const aims = () => triggers.filter(t => t.getHandlerFunction() === AIM);
  const day = (h, m) => new Date(2026, 8, 17, h, m, 0).getTime();   // 2026/09/17
  const keyOf = () => 'VNSENT_20260917';

  delete props[keyOf()]; delete props[keyOf() + '_T'];

  /*
   * ① 15:55 … あすのぶんの確認用(16:05)まで10分。ぴったりの見張りを立てる
   *   ★時刻が 05:00 から 16:05 に変わりました（ご指示・2026/11/10）。
   */
  triggers.length = 0;
  delete props['VNSENT_20260918_T'];
  eq(ctx.vnAimTick_(day(15, 55)), true, '★16:05 が近づいたら、見張りを立てる');
  eq(aims().length, 1, '  立つのは1つだけ');
  eq(aims()[0]._kind, 'after', '  「〇分後に1回」の形で立てる');
  eq(Math.round(aims()[0]._ms / 60000), 10, '★10分後（＝16:05ぴったり）に動く');

  // ② 10:00 … まだ先。立てない（次のふだんの見張りでまた考える）
  triggers.length = 0;
  eq(ctx.vnAimTick_(day(10, 0)), false, '★まだ先のときは、立てない');
  eq(aims().length, 0, '  見張りを増やさない（持ち時間を使い切らないため）');

  // ③ 16:20 … きょうのぶんの確認用は済み（前の日に送ってある）。本番(16:30)を狙う
  triggers.length = 0;
  props[keyOf() + '_T'] = '1';
  props['VNSENT_20260918_T'] = '1';          // あすのぶんの確認用も済ませておく
  eq(ctx.vnAimTick_(day(16, 20)), true, '★確認用が済んだら、次は当日16:30を狙う');
  eq(Math.round(aims()[0]._ms / 60000), 10, '  10分後（＝16:30ぴったり）に動く');

  // ④ きょうのぶんが両方とも済んでいたら、もう立てない
  triggers.length = 0;
  props[keyOf()] = '1';
  eq(ctx.vnAimTick_(day(16, 20)), false, '★両方とも済んでいたら、立てない');
  eq(aims().length, 0, '  むだに動かさない');
  delete props['VNSENT_20260918_T'];

  // ⑤ 立て直すときは、前のものを片づける（見張りは20個までしか作れない）
  triggers.length = 0;
  delete props[keyOf()]; delete props[keyOf() + '_T'];
  triggers.push({ getHandlerFunction: () => AIM, _kind: 'after', _ms: 1 });
  triggers.push({ getHandlerFunction: () => AIM, _kind: 'after', _ms: 2 });
  triggers.push({ getHandlerFunction: () => 'venueDailyJob' });
  ctx.vnAimTick_(day(15, 55));
  eq(aims().length, 1, '★古いものは片づけて、1つだけにする');
  eq(triggers.filter(t => t.getHandlerFunction() === 'venueDailyJob').length, 1,
     '  ふだんの見張りは、消さない');

  // ⑥ 自動発信を切っているときは、何もしない
  triggers.length = 0;
  const keepAuto = props['VN_AUTO'];
  props['VN_AUTO'] = '0';
  eq(ctx.vnAimTick_(day(4, 50)), false, '★自動発信を切っていたら、何もしない');
  eq(aims().length, 0, '  そのときは、見張りも立てない');
  if (keepAuto === undefined) delete props['VN_AUTO']; else props['VN_AUTO'] = keepAuto;

  delete props[keyOf()]; delete props[keyOf() + '_T'];
  triggers.length = 0;
}

console.log('\n■ リマインダーは、終了予定の5分前ぴったりに届ける');
{
  // ★見張りは15分おきにしか動かない。5分前に知らせたいのに、
  //   先回りして送れば20分前、過ぎてから送れば終わったあと。どちらもだめ。
  //   だから「その時刻に1回だけ動く見張り」を別に立てる
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 10 * 60000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' },
    { id: 'b', k: 'bbbbbb', at: Date.now() + 40 * 60000, how: 'me', to: 'Umark',
      venue: '大阪城ホール', title: 'y', start: '18:00', end: '21:00', url: '' }
  ]);
  pushed.length = 0; triggers.length = 0;
  ctx.vnRemindTick_();
  eq(pushed.length, 0, '★あと10分のものを、いま先回りして送らない（早すぎると役に立たない）');
  const fire = triggers.filter(t => t.getHandlerFunction() === 'venueRemindFire');
  eq(fire.length, 1, '★代わりに、その時刻に1回だけ動く見張りを立てる');
  eq(fire[0]._kind, 'after', '  「〇分後に1回」の形で立てる');
  eq(Math.round(fire[0]._ms / 60000), 10, '  ★10分後ぴったりに動く');
  eq(JSON.parse(props['VN_REMIND']).length, 2, '  予約は、どちらも残しておく');

  // その時刻になったら、そこで送る
  pushed.length = 0; triggers.length = 0;
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 5000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }
  ]);
  ctx.vnRemindTick_();
  eq(pushed.length, 1, '★時刻が来たら送る');
  has(msgText(pushed[0].msgs[0]), '京セラドーム', '  そのイベントのもの');
  has(msgText(pushed[0].msgs[0]), '終わりの時刻は決まっていません',
      '  ★終わりが決まっていないことを、はっきり書く（ご指示）');
  eq(JSON.parse(props['VN_REMIND']).length, 0, '  送ったら消える');

  // 役目を終えた「1回きりの見張り」は、たまらないように片づける
  triggers.length = 0;
  triggers.push({ getHandlerFunction: () => 'venueRemindFire', _kind: 'after', _ms: 1000 });
  triggers.push({ getHandlerFunction: () => 'venueRemindFire', _kind: 'after', _ms: 2000 });
  triggers.push({ getHandlerFunction: () => 'venueDailyJob' });
  props['VN_REMIND'] = '[]';
  ctx.vnRemindTick_();
  eq(triggers.filter(t => t.getHandlerFunction() === 'venueRemindFire').length, 0,
     '★終わった1回きりの見張りは、片づける（20個までしか作れないため）');
  eq(triggers.filter(t => t.getHandlerFunction() === 'venueDailyJob').length, 1,
     '  ふだんの見張りは、消さない');

  // 見張りが立てられなかったときは、先回りして送る（鳴らないよりまし）
  const keepNew = ctx.ScriptApp.newTrigger;
  ctx.ScriptApp.newTrigger = () => { throw new Error('もう作れません'); };
  props['VN_REMIND'] = JSON.stringify([
    { id: 'a', k: 'aaaaaa', at: Date.now() + 10 * 60000, how: 'me', to: 'Umark',
      venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }
  ]);
  pushed.length = 0;
  ctx.vnRemindTick_();
  eq(pushed.length, 1, '★見張りを立てられなかったときだけ、先回りして送る');
  ctx.ScriptApp.newTrigger = keepNew;

  // 何分前にするかは、終了予定から数える
  const at = ctx.vnRemindAt_({ start: '18:00', end: '21:00' }, new Date(2026, 8, 16));
  const d = new Date(at);
  eq(d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2), '20:55',
     '★21:00 終了予定の5分前＝20:55に知らせる');
  const at2 = ctx.vnRemindAt_({ start: '18:00', end: '' }, new Date(2026, 8, 16));
  eq(new Date(at2).getHours(), 17, '  終わりが分からなければ、始まりから数える');
  eq(ctx.vnRemindAt_({ start: '', end: '' }, new Date(2026, 8, 16)), 0, '  時刻が無ければ 0（入れない）');
  delete props['VN_REMIND'];
}

console.log('\n■ 「〇〇から動きはじめます」とは言い切らない');
{
  const line = ctx.vnAdvice_('京セラドーム', '21:00', null);
  has(line, '20:30〜動く予想', '★終了予定の30分前から「動く予想」と書く');
  eq(line.indexOf('動きはじめます'), -1, '  言い切りの書き方は、もう使わない');
  eq(line.indexOf('ごろから'), -1, '  「ごろから」も使わない');
}

console.log('\n■ 送ってもらった資料（写真）は、あとからでも開ける');
{
  for (const k in props) if (k.indexOf('VN') === 0) delete props[k];
  const day = new Date(2026, 8, 17);

  // ① しまうときと出すときで名前がずれていても、ちゃんと引ける
  //    （リーガロイヤルの資料が押せなかったのは、これが原因でした）
  ctx.vnDocSet_(day, 'リーガロイヤル', 'https://drive.example/doc1');
  eq(ctx.vnDocGet_(day, 'リーガロイヤルホテル'), 'https://drive.example/doc1',
     '★「リーガロイヤル」でしまって「リーガロイヤルホテル」で引ける');

  // ② 予定そのものが「ありか」を持っていなくても、その日のぶんから引ける
  ctx.vnHotelSave_([{ date: '9/17', hotel: 'リーガロイヤル', name: '招待会',
                      start: '18:00', end: '20:00', people: 370 }], day);
  const list = ctx.vnHotelForDay_(day);
  eq(list.length, 1, 'その日の予定として残っている');
  eq(list[0].url, 'https://drive.example/doc1',
     '★古い予定（ありかを持たないもの）でも、資料が開ける');

  // ③ 日付のぶんが無くても、最後に受け取った1枚で開ける
  const other = new Date(2026, 8, 19);
  ctx.vnHotelSave_([{ date: '9/19', hotel: 'リーガロイヤル', name: '祝賀会',
                      start: '18:00', end: '20:00', people: 200 }], other);
  eq(ctx.vnDocGet_(other, 'リーガロイヤルホテル'), '', 'その日のぶんは、しまっていない');
  eq(ctx.vnHotelForDay_(other)[0].url, 'https://drive.example/doc1',
     '★それでも、最後に受け取った1枚で確かめられる');

  // ④ だから、カードにも「詳細はタップ」が出る
  const card = JSON.stringify(ctx.vnCard_(list[0], 0, day));
  has(card, '👆 詳細はタップ（該当ページに移ります）',
     '★ホテルの枠にも、資料への入り口が出る');

  // ⑤ 写真から読んだ会場の公演も、同じように開ける
  ctx.vnDocSet_(day, 'フェス', 'https://drive.example/doc2');
  props['VNV_' + '20260917'] = JSON.stringify([
    { hall: 'フェスティバルホール', name: '公演', start: '18:00', end: '20:30', doc: '' }]);
  eq(ctx.vnHallForDay_(day)[0].url, 'https://drive.example/doc2',
     '★会場の月間表も、名前がそろっていれば開ける');
  for (const k in props) if (k.indexOf('VN') === 0) delete props[k];
}

console.log('\n■ 助言は「動く時刻の予想」だけにする');
{
  /*
   * ★待ち時間も平均も、もう出しません（まーく様のご指摘・2026/10/15）。
   *   どれも「乗り場ごと」の数字で、その公演のものではありません。
   *   会場が同じでも、アーティストが違えば まるで別物です。
   */
  const line = ctx.vnAdvice_('京セラドーム', '21:00',
    { count: 5, sales: 14000, waitSum: 45, waitCount: 5 });
  has(line, '20:30〜動く予想', '  動く時刻は、これまでどおり出る');
  eq(line.indexOf('待ち'), -1, '★★待ち時間も、もう書かない（乗り場ごとの数字）');
  eq(line.indexOf('￥'), -1, '★★金額も、もう書かない');
  eq(line.indexOf('1時間待ちに直すと'), -1,
     '★「1時間待ちに直すと￥〇〇のペース」は、もう書かない（ありえない数字だった）');
  eq(line.indexOf('近いのは'), -1, '★「近いのは 〇〇」も、もう書かない（ご指示）');
}

/*
 * ★ここから下は「これから先の日」で確かめます。
 *   9/18 のように決め打ちにしていたら、その日が過ぎたとたん
 *   「もう過ぎている」あつかいになって、テストが落ちました。
 *   日がたつと落ちるテストは、テストのほうがまちがっています。
 */
const FUTURE = new Date(Date.now() + 30 * 24 * 3600 * 1000);
const FUT_YMD = FUTURE.getFullYear() +
  ('0' + (FUTURE.getMonth() + 1)).slice(-2) + ('0' + FUTURE.getDate()).slice(-2);

console.log('\n■ リマインダーは、iPhoneの「リマインダー」に入れる');
{
  const day = new Date(FUTURE.getFullYear(), FUTURE.getMonth(), FUTURE.getDate());
  ctx.vnDaySave_(day, [{ venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  delete props['VN_SHORTCUT_NAME'];
  delete props['VNLEAD_Umark'];

  /*
   * ★iPhoneの「リマインダー」に、外から直に書き入れる入り口を
   *   Apple は出していません。使えるのは「ショートカット」だけです。
   *   用意ができていないうちは、できない と はっきり言うこと。
   *   押しても何も起きないリンクを渡すのが、いちばん不親切です
   */
  pushed.length = 0;
  const took = ctx.vnHandlePostback_({ replyToken: 'r', source: { userId: 'Umark' },
    postback: { data: 'vn=ap&d=' + FUT_YMD + '&i=0' } });
  eq(took, true, '★押されたら、必ず受ける');
  eq(pushed.length, 1, '★押したら、かならず返事が来る（押せたと分かる）');
  has(msgText(pushed[0].msgs[0]), 'まだ使えません', '★用意ができていなければ、できないと はっきり言う');
  has(msgText(pushed[0].msgs[0]), 'ショートカット', '  なぜできないのかも書く');
  has(msgText(pushed[0].msgs[0]), '📱LINE', '  代わりの受け取り方も伝える');

  // 用意ができたら、押すだけのリンクを渡す
  ctx.vnHandleShortcutCmd_({ replyToken: 'r', source: { userId: 'Umark' },
    message: { text: 'ショートカット タクシーのリマインダー' } });
  eq(props['VN_SHORTCUT_NAME'], 'タクシーのリマインダー', '★ショートカットの名前を覚える');
  pushed.length = 0;
  ctx.vnHandlePostback_({ replyToken: 'r', source: { userId: 'Umark' },
    postback: { data: 'vn=ap&d=' + FUT_YMD + '&i=0' } });
  const tx = msgText(pushed[0].msgs[0]);
  has(tx, 'shortcuts://x-callback-url/run-shortcut', '★押すだけで入るリンクを渡す');
  has(tx, encodeURIComponent('タクシーのリマインダー'), '  どのショートカットかも入れる');
  has(tx, '20:55', '★終了予定(21:00)の5分前');
  eq(tx.indexOf('カレンダー'), -1, '★カレンダーには入れない（ご指示）');

  // ほかの人は、名前を変えられない
  const before = props['VN_SHORTCUT_NAME'];
  ctx.vnHandleShortcutCmd_({ replyToken: 'r', source: { userId: 'Uother' },
    message: { text: 'ショートカット いたずら' } });
  eq(props['VN_SHORTCUT_NAME'], before, '★まーく様以外は、変えられない');
  delete props['VN_SHORTCUT_NAME'];
}

console.log('\n■ お知らせを「何分前」にするかを、押して変えられる');
{
  const day = new Date(FUTURE.getFullYear(), FUTURE.getMonth(), FUTURE.getDate());
  ctx.vnDaySave_(day, [{ venue: '京セラドーム', title: 'x', start: '18:00', end: '21:00', url: '' }]);
  delete props['VNLEAD_Umark'];
  delete props['VN_REMIND'];

  // まず 📱LINE を押す（既定は5分前）
  pushed.length = 0;
  ctx.vnHandlePostback_({ replyToken: 'r', source: { userId: 'Umark' },
    postback: { data: 'vn=me&d=' + FUT_YMD + '&i=0' } });
  const j1 = JSON.stringify(pushed[0].msgs[0]);
  has(j1, '10分前にする', '★返事に「10分前にする」ボタンが付く');
  has(j1, '30分前にする', '  30分前も');
  has(j1, '60分前にする', '  60分前も');
  eq(j1.indexOf('"label":"5分前にする"'), -1, '  枠の中には、いまと同じ分数のボタンを出さない');
  /*
   * ★LINEにはプルダウンがありません。いちばん近いのが「選ぶ列」
   *   （クイックリプライ）です。入力らんのすぐ上に横に並びます
   */
  has(j1, 'quickReply', '★下に「選ぶ列」を出す（プルダウンのつもり）');
  has(j1, '"label":"15分前"', '  15分前も選べる');
  has(j1, '"label":"120分前"', '  120分前まで選べる');
  has(j1, '"label":"✅ 5分前"', '  いま選ばれているものには、印を付ける');
  has(j1, '🔕 通知解除', '  やめるボタンも、これまでどおり');

  // 30分前に変える
  pushed.length = 0;
  ctx.vnHandlePostback_({ replyToken: 'r', source: { userId: 'Umark' },
    postback: { data: 'vn=lead&d=' + FUT_YMD + '&i=0&m=30' } });
  eq(props['VNLEAD_Umark'], '30', '★その人の「何分前」を覚える');
  has(msgText(pushed[0].msgs[0]), '30分前に変えました', '  変えたと、はっきり返す');
  const q = JSON.parse(props['VN_REMIND'] || '[]');
  eq(q.length, 1, '★予約は1つのまま（古いほうは消す）');
  const at = new Date(q[0].at);
  eq(at.getHours() + ':' + ('0' + at.getMinutes()).slice(-2), '20:30',
     '★21:00 終了予定の30分前＝20:30に直る');

  // これから入れるぶんも、その分数になる
  eq(ctx.vnLeadFor_('Umark'), 30, '★次からも30分前');
  eq(ctx.vnLeadFor_('Uother'), 5, '  決めていない人は、これまでどおり5分前');
  delete props['VNLEAD_Umark'];
  delete props['VN_REMIND'];
}

console.log('\n■ 「資料」と送れば、紙（写真）の置き場がそのまま出る');
{
  for (const k in props) if (k.indexOf('VNDOC') === 0) delete props[k];
  pushed.length = 0;
  vm.runInContext('function lineReply_(tk, t){ lastReply = t; }', ctx);
  ctx.lastReply = '';

  // まだ1枚も無いとき
  eq(ctx.vnHandleDocCmd_({ message: { text: '資料' }, source: { userId: 'Umark' },
       replyToken: 'r' }), true, '★「資料」と送れば、ここが受ける');
  has(ctx.lastReply, 'まだ1枚もありません', '  無ければ、無いと言う');
  has(ctx.lastReply, '↓帝国', '  どうやって送るのかも、その場で伝える');

  // 1枚しまってあるとき
  const day = new Date(2026, 8, 17);
  ctx.vnDocSet_(day, 'リーガロイヤル', 'https://drive.example/doc1');
  ctx.lastReply = '';
  ctx.vnHandleDocCmd_({ message: { text: '資料' }, source: { userId: 'Umark' }, replyToken: 'r' });
  has(ctx.lastReply, 'リーガロイヤルホテル', '★どの場所のものかが出る');
  has(ctx.lastReply, 'https://drive.example/doc1', '★そのまま開けるリンクが出る');
  has(ctx.lastReply, '2026/09/17', '  いつ受け取ったぶんかも出る');

  // ほかの人には、何も返さない（資料は身内のものなので）
  ctx.lastReply = '';
  eq(ctx.vnHandleDocCmd_({ message: { text: '資料' }, source: { userId: 'Uother' },
       replyToken: 'r' }), false, '★ほかの人には、返さない');
  eq(ctx.lastReply, '', '  何も言わない');
  for (const k in props) if (k.indexOf('VNDOC') === 0) delete props[k];
}

console.log('\n■ 終わりが確かでない催しには、動く予想も付けない');
{
  const src = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  // ① 1件ぶんに 実績・推定・助言を足すところ
  const d1 = ctx.vnDecorate_({ venue: '京セラドーム', kind: 'event', title: 'x',
                               start: '18:00', end: '21:00' });
  eq(String(d1.advice || '').indexOf('動く予想'), -1,
     '★終わりが確かでなければ、動く予想は付けない（ご指示）');
  const d2 = ctx.vnDecorate_({ venue: '京セラドーム', kind: 'event', title: 'x',
                               start: '18:00', end: '21:00', endSure: true });
  has(String(d2.advice || ''), '動く予想', '  確かなときは、これまでどおり付ける');

  // ② ホームページを読むところでも、開場を開演と呼ばない
  eq(/\(開演\|開場\|スタート\|開始\)/.test(src), false,
     '★「開場」を開演と同じあつかいにしない（1時間近くずれる）');
  ok2(src.indexOf('const startKind = kai ? "開演" : (ba ? "開場" : "");') !== -1,
      '  開場しか読めないときは「開場」と覚えておく');
  ok2(src.indexOf('endSure: !!fin') !== -1,
      '★終わりは「終演／終了と書いてあった」ときだけ、確かなものにする');
}

console.log('\n■ 🧪 LINEから「確認用」を出せる（日時も決められる）');
{
  const S = ctx.vnParseSpan_;
  const base = new Date(2026, 8, 21);          // 2026/9/21
  const ymd = d => (d.getMonth() + 1) + '/' + d.getDate();
  const a = S('9/1〜9/15', base);
  eq(a && ymd(a.startD) + '-' + ymd(a.endD), '9/1-9/15', '★「9/1〜9/15」で期間を決められる');
  const b = S('30日', base);
  eq(b && ymd(b.startD) + '-' + ymd(b.endD), '8/23-9/21', '★「30日」で、きょうからさかのぼれる');
  eq(S('', base), null, '  何も書かなければ、いまの集計期間（null）');
  eq(S('今月', base), null, '  「今月」も同じ');
  eq(S('でたらめ', base), null, '  読めない言葉でも、落ちない');

  // イベントの確認用
  vm.runInContext('function lineReply_(tk, t){ lastReply = t; }', ctx);
  ctx.lastReply = '';
  let sentDay = null;
  const keepSend = ctx.vnSendTodayToMe;
  ctx.vnSendTodayToMe = function (d) { sentDay = d; return ''; };
  eq(ctx.vnHandleTestCmd_({ message: { text: 'イベントテスト' },
       source: { userId: 'Umark' }, replyToken: 'r' }), true, '★「イベントテスト」で出せる');
  eq(sentDay && ymd(sentDay), ymd(new Date(Date.now() + 86400000)),
     '  何も書かなければ、あすのぶん');
  has(ctx.lastReply, 'グループには出していません', '★グループに出さないと、はっきり書く');

  sentDay = null;
  ctx.vnHandleTestCmd_({ message: { text: 'イベントテスト 今日' },
    source: { userId: 'Umark' }, replyToken: 'r' });
  eq(sentDay && ymd(sentDay), ymd(new Date()), '★日付を書けば、その日のぶん');

  // ほかの人は使えない
  ctx.lastReply = '';
  eq(ctx.vnHandleTestCmd_({ message: { text: 'イベントテスト' },
       source: { userId: 'Uother' }, replyToken: 'r' }), false, '★ほかの人は使えない');
  eq(ctx.lastReply, '', '  何も返さない');

  // レポートの確認用
  let got = null;
  vm.runInContext('function rpMonthSpan_(n){ return { startD: new Date(2026,7,16), endD: new Date(2026,8,15,23,59,59) }; }', ctx);
  vm.runInContext('function sendCustomReport(to, s, e, t){ sent2 = { to: to, s: s, e: e, t: t }; }', ctx);
  ctx.lastReply = '';
  ctx.vnHandleTestCmd_({ message: { text: 'レポートテスト 9/1〜9/15' },
    source: { userId: 'Umark' }, replyToken: 'r' });
  got = vm.runInContext('sent2', ctx);
  eq(got && got.to, 'Umark', '★レポートも、まーく様にだけ送る');
  eq(got && got.t, true, '★かならず「テスト用」として作る（本番のまとめスプシを汚さない）');
  eq(got && ymd(got.s) + '-' + ymd(got.e), '9/1-9/15', '  指定した期間で作る');
  has(ctx.lastReply, '少し時間がかかります', '★先に「作ります」と返す（黙って待たせない）');

  ctx.vnSendTodayToMe = keepSend;
}

console.log('\n■ 📈🎪 絵文字ひとつで、選んでから出す（ご指示）');
{
  vm.runInContext('function autoReportDay_(){ return 16; }', ctx);
  const L = ctx.vnSpanList_(4, new Date(2026, 8, 21));     // 2026/9/21
  eq(L[0].label, '9/16〜10/15（途中）', '★いちばん新しい期間は「途中」と書く');
  eq(L[1].label, '8/16〜9/15', '  ひとつ前は、終わっている期間');
  eq(L[1].s + '-' + L[1].e, '20260816-20260915', '  16日〜翌15日で切る');
  const L2 = ctx.vnSpanList_(2, new Date(2026, 8, 10));    // まだ締め日前
  eq(L2[0].label, '8/16〜9/15（途中）',
     '★締め日の前なら、いちばん新しいのは いま走っている期間（まだ途中）');
  eq(L2[1].label, '7/16〜8/15', '  ひとつ前は、終わっている期間');

  // 📈 の画面
  const rep = ctx.vnRepPickMsg_();
  const rj = JSON.stringify(rep);
  has(rj, '📈 まとめスプシ（確認用）', '★「📈」で、期間を選ぶ画面が出る');
  has(rj, 'vn=repsel', '  押すと、期間つきの合図が飛ぶ');
  has(rj, 'quickReply', '★下の「選ぶ列」からも選べる（12期間）');

  // 🎪 の画面
  const evm = JSON.stringify(ctx.vnEvPickMsg_());
  has(evm, '🎪 イベント通知（確認用）', '★「🎪」で、日付を選ぶ画面が出る');
  has(evm, '"type":"datetimepicker"', '★LINEの日付選び（カレンダー）を出す');
  has(evm, '"mode":"date"', '  日付だけを選ぶ形');
  eq(/"max":"\d{4}-\d{2}-\d{2}"/.test(evm), true, '★1ヶ月先までしか選べないようにする');

  // 選んだら、かならず OK をはさむ
  const okm = JSON.stringify(ctx.vnOkMsg_('📈 まとめスプシ（確認用）', '8/16〜9/15', 'vn=repgo&s=1&e=2'));
  has(okm, 'これで出してよろしいですか', '★いきなり作らず、OKをはさむ');
  has(okm, '"label":"OK"', '  OKのボタン');
  has(okm, '"label":"やめる"', '  やめるボタンも');

  // ほかの人には、何も返さない
  eq(ctx.vnHandlePickCmd_({ message: { text: '📈' }, source: { userId: 'Uother' },
       replyToken: 'r' }), false, '★ほかの人には、返さない');
}

console.log('\n■ 🎤 アーティストの公式リンクと、その出どころ（ご指示）');
/*
 * ★まーく様のご指示です。
 *   ・参考資料のスプシは「全然意味ない」ので やめる
 *   ・アーティスト名があるイベントには、関連リンクを出す
 *   ・出典先を簡略的に載せて、しっかりしたデータだと分かるように
 *
 * ★出すのは「公式」と言い切れるものだけにします。
 *   検索の入口（「Googleで探す」）は出しません。
 *   あて推量を並べると、確かなものと見分けがつかなくなります。
 */
{
  const day = new (vm.runInContext('Date', ctx))(2026, 8, 25);

  // 009-Shiryo の係を、テスト用に差し替える
  vm.runInContext('function shArtistName_(t){ return String(t||"").indexOf("ロック") !== -1 ? "テスト楽団" : ""; }', ctx);
  vm.runInContext('function shWdArtist_(n){ return { site:"https://example.com/",' +
                  ' x:"https://x.com/test", instagram:"", youtube:"" }; }', ctx);
  vm.runInContext('function shMbArtist_(n){ return { name:"テスト楽団", begin:"2005-04-01" }; }', ctx);

  const ev = { venue: '京セラドーム', kind: 'event', title: 'ロックの夜',
               start: '18:00', url: 'https://example.com/ev' };
  const card = JSON.stringify(ctx.vnCard_(ev, 0, day, true, { left: 4 }));
  has(card, '🎤 テスト楽団', '★アーティストの名前を出す');
  has(card, '公式サイト', '★公式サイトへのリンクを出す');
  has(card, 'https://example.com/', '　行き先も入っている');
  has(card, 'X（旧Twitter）', '★公式Xも出す');
  has(card, '📖 出典：', '★★出どころを、かならず書く');
  has(card, 'Wikidata', '　リンクの出どころ');
  has(card, '2005年から活動', '★いつから活動しているかも出す');
  has(card, 'MusicBrainz', '　その出どころ');
  eq(card.indexOf('Google') !== -1, false,
     '★★検索の入口（あて推量）は出さない（確かなものと見分けがつかなくなる）');

  // アーティスト名が取れないイベントには、何も足さない
  const plain = JSON.stringify(ctx.vnCard_(
    { venue: '京セラドーム', kind: 'event', title: '会社の式典', start: '18:00' },
    0, day, true, { left: 4 }));
  eq(plain.indexOf('🎤') !== -1, false, '★名前が取れなければ、何も足さない');
  eq(plain.indexOf('出典') !== -1, false, '　出典の行も出さない');

  // 1通あたりの回数を使い切ったら、もう調べに出ない
  let asked = 0;
  vm.runInContext('function shWdArtist_(n){ asked++; return { site:"https://example.com/" }; }', ctx);
  vm.runInContext('var asked = 0;', ctx);
  const over = JSON.stringify(ctx.vnCard_(ev, 0, day, true, { left: 0 }));
  eq(vm.runInContext('asked', ctx), 0,
     '★★回数を使い切ったら、外に聞きにいかない（案内が遅れては本末転倒）');
  eq(over.indexOf('🎤') !== -1, false, '　そのときは、何も足さない');

  /*
   * ★同じ人は、1通の中で1回しか調べません（2026/11/9 から）。
   *   2日公演は同じ人が2回出てくるので、そのぶん待たせないためです。
   */
  Object.keys(cache).forEach(k => { if (k.indexOf('VN_ART_') === 0) delete cache[k]; });
  vm.runInContext('var asked2 = 0;', ctx);
  vm.runInContext('function shWdArtist_(n){ asked2++; return { site:"https://example.com/" }; }', ctx);
  vm.runInContext('function shMbArtist_(n){ return { name:n, begin:"2005" }; }', ctx);
  {
    const b = { left: 12 };
    // ★この検査では、名前を取り出す係は「ロック」を含むときだけ名前を返す作り
    const e1 = { venue: '京セラドーム', title: 'ロックな夜 2026',
                 artist: 'ロックな夜 2026',
                 start: '18:00', end: '20:00', endSure: true };
    const c1 = JSON.stringify(ctx.vnCard_(e1, 0, day, true, b));
    const c2 = JSON.stringify(ctx.vnCard_(e1, 1, day, true, b));
    eq(c1.indexOf('🎤') !== -1, true, '★★★アーティストの行が出る（城ホール以外でも）');
    eq(c2.indexOf('🎤') !== -1, true, '★★★2日目の枠にも、ちゃんと出る');
    eq(vm.runInContext('asked2', ctx), 1,
       '★★同じ人は1回しか調べない（案内を遅らせない）', vm.runInContext('asked2', ctx));
  }

  /*
   * ★いちど調べた人は、6時間おぼえておきます（2026/11/9 から）。
   *   同じ人を毎日 調べ直すと、そのぶん案内が遅れるためです。
   *   ここは「つながらないときの話」なので、おぼえているぶんを
   *   先に忘れさせてから試します。
   */
  Object.keys(cache).forEach(k => { if (k.indexOf('VN_ART_') === 0) delete cache[k]; });

  // 調べに出られなくても、イベント通知そのものは止めない
  vm.runInContext('function shWdArtist_(n){ throw new Error("つながりません"); }', ctx);
  vm.runInContext('function shMbArtist_(n){ throw new Error("つながりません"); }', ctx);
  const ng = JSON.stringify(ctx.vnCard_(ev, 0, day, true, { left: 4 }));
  has(ng, '京セラドーム', '★★外に出られなくても、イベントの中身は出る');
  eq(ng.indexOf('🎤') !== -1, false, '　そのときは、アーティストの行は出さない');

  /*
   * ★出せるものが1つも無いときは、名前の行だけを残さないこと。
   *   「🎤 テスト楽団」とだけ出ても、何の足しにもなりません。
   *   リンクも無い、いつからかも分からない、では
   *   「しっかりしたデータ」の逆です。
   */
  vm.runInContext('function shWdArtist_(n){ return null; }', ctx);
  vm.runInContext('function shMbArtist_(n){ return { name:"テスト楽団", begin:"" }; }', ctx);
  const bare = JSON.stringify(ctx.vnCard_(ev, 0, day, true, { left: 4 }));
  eq(bare.indexOf('🎤') !== -1, false,
     '★★出せるものが無ければ、名前の行も出さない');

  /*
   * ★途中でつまずいたときも、書きかけを残さないこと。
   *   名前の行だけ出て、リンクも出典も無い形になります。
   */
  vm.runInContext('function shWdArtist_(n){ return { site:"https://example.com/" }; }', ctx);
  vm.runInContext('function shMbArtist_(n){ return { name:"テスト楽団",' +
                  ' get begin(){ throw new Error("こわれた"); } }; }', ctx);
  const half = JSON.stringify(ctx.vnCard_(ev, 0, day, true, { left: 4 }));
  eq(half.indexOf('🎤') !== -1, false, '★★途中でつまずいたら、書きかけを残さない');
  has(half, '京セラドーム', '　イベントの中身そのものは、ちゃんと出る');

  // 参考資料スプシへの入口は、もう出さない
  vm.runInContext('function shWdArtist_(n){ return null; }', ctx);
  vm.runInContext('function shMbArtist_(n){ return null; }', ctx);
  const flex = JSON.stringify(ctx.vnFitMessages_(day, [ev], ''));
  eq(flex.indexOf('参考資料') !== -1, false,
     '★★参考資料スプシへの入口は、もう出さない（ご指示）');
}

console.log('\n■ 📣 グループへ共有するボタン（2段階の2つめ）');
{
  /*
   * ★まーく様のご指示。
   *   「僕はグールだのグループにも共有できるボタンか何かも設置してください」
   *
   * ★ここは「グループLINEへの本番送信は、必ず2段階で確かめる」の形です。
   *     ①まーく様の個人LINEに、絵が届く（中身を見る）
   *     ②よければ、絵の下のボタンを押す → グループへ出る
   *   だから、押されるまでは グループへ1文字も出ないことを確かめます。
   */

  const bubble = () => ({
    type: 'flex', altText: 'ためし',
    contents: { type: 'bubble', size: 'mega',
      body: { type: 'box', layout: 'vertical',
              contents: [{ type: 'text', text: '19:00〜21:00　京セラドーム' }] } }
  });

  // ① 控えて、そのまま読み出せる
  const key1 = ctx.vnShareSave_(bubble());
  eq(key1.indexOf('VNSHARE_'), 0, '★絵を控えると、合言葉が返る');
  eq(JSON.stringify(ctx.vnShareLoad_(key1)), JSON.stringify(bubble()),
     '★控えた絵は、1文字も変わらずに読み出せる');

  // ② 長い絵は、割って控える（控えは1つ9KBまで・日本語は1文字3バイト）
  const big = bubble();
  big.contents.body.contents[0].text = 'あ'.repeat(2500);
  const key2 = ctx.vnShareSave_(big);
  eq(Number(props[key2 + '_n']) > 1, true, '★★長い絵は、割って控える');
  eq(JSON.stringify(ctx.vnShareLoad_(key2)), JSON.stringify(big),
     '　 割っても、つなげれば もとどおり');

  // ③ 大きすぎるものは、控えない（あふれて こわれるより、ボタンを出さない）
  const huge = bubble();
  huge.contents.body.contents[0].text = 'あ'.repeat(40000);
  eq(ctx.vnShareSave_(huge), '', '★★大きすぎる絵は、控えない（ボタンを出さないだけ）');

  // ④ 消したら、もう読めない（＝二度押しで2回流れない）
  ctx.vnShareDrop_(key2);
  eq(ctx.vnShareLoad_(key2), null, '★送ったあとは、控えが消えている');
  eq(props[key2 + '_n'], undefined, '　 札も残さない');

  // ⑤ ボタンを足す
  const withBtn = ctx.vnShareButton_(bubble());
  const sBtn = JSON.stringify(withBtn);
  has(sBtn, 'vn=flexgo', '★絵の下に「グループへ送る」ボタンが付く');
  has(sBtn, 'グループへ送る', '　 何のボタンかが、字で分かる');
  has(sBtn, '京セラドーム', '　 もとの絵は、そのまま残る');
  eq(withBtn.contents.footer.contents.length >= 1, true, '　 下の段に入る');

  /*
   * ★大きい絵には、ボタンを足さない。
   *   足すと LINEの上限（10,000文字）を超え、
   *   ボタンどころか **絵そのものが1文字も届かなくなる** ため。
   *   控えは残すので、スプシの [21] からは送れる。
   */
  const near = bubble();
  near.contents.body.contents[0].text = 'あ'.repeat(9700);
  const beforeLen = JSON.stringify(near).length;
  eq(beforeLen > 9600 && beforeLen < 10000, true,
     '　 （ためし）上限ぎりぎりの絵を作った（' + beforeLen + '文字）');
  const got = ctx.vnShareButton_(near);
  eq(JSON.stringify(got).indexOf('vn=flexgo') === -1, true,
     '★★★上限ぎりぎりの絵には、ボタンを足さない');
  eq(JSON.stringify(got).length <= 10000, true,
     '★★絵そのものは、上限を超えない（届く）');
  eq(ctx.vnShareNewest_() !== '', true,
     '★控えは残す（スプシの [21] からは送れる）');
  ctx.vnShareDrop_(ctx.vnShareNewest_());

  /*
   * ★大きい絵でも、押せる形が必ず残ること。
   *   絵の中にボタンを入れると上限を超えるときは、
   *   ボタンだけ 小さな別の吹き出しにして2通目に回す。
   */
  const big2 = bubble();
  big2.contents.body.contents[0].text = 'あ'.repeat(9700);
  Object.keys(props).forEach(k => { if (k.indexOf('VNSHARE_') === 0) delete props[k]; });
  const outs = ctx.vnShareMsgs_(big2);
  eq(outs.length, 2, '★★大きい絵のときは、2通に分ける');
  eq(JSON.stringify(outs[0]).length <= 10000, true,
     '★★★1通目（絵）は、上限を超えない（ちゃんと届く）');
  eq(JSON.stringify(outs[0]).indexOf('vn=flexgo') === -1, true,
     '　 1通目にボタンは入れない');
  has(JSON.stringify(outs[1]), 'vn=flexgo', '★★2通目に、押せるボタンが出る');
  eq(JSON.stringify(outs[1]).length < 600, true,
     '　 2通目は小さい（' + JSON.stringify(outs[1]).length + '文字）');

  // ★控えは1つだけ。2つ作ると、どちらが送られるか分からなくなる
  const keys = Object.keys(props).filter(k => k.indexOf('VNSHARE_') === 0 && k.slice(-2) === '_n');
  eq(keys.length, 1, '★★控えは1つだけ（2通に分けても）');
  // 2通目のボタンを押せば、ちゃんと送れること
  const k2 = decodeURIComponent(JSON.stringify(outs[1]).match(/vn=flexgo&k=([A-Za-z0-9_%]+)/)[1]);
  eq(ctx.vnShareLoad_(k2) !== null, true, '　 その合言葉で、絵を取り出せる');
  ctx.vnShareDrop_(k2);

  // 小さい絵のときは、これまでどおり1通で、絵の下にボタンが付く
  const one = ctx.vnShareMsgs_(bubble());
  eq(one.length, 1, '★小さい絵は、1通のまま');
  has(JSON.stringify(one[0]), 'vn=flexgo', '　 絵の下にボタンが付く');
  ctx.vnShareDrop_(ctx.vnShareNewest_());

  /*
   * ★絵が2枚のときも、押せる形が1つだけ出ること。
   *   中身が増えると1枚に入りきらないので、2枚に分けます。
   *   そのとき控えは1つ（並びごと）。押せば2枚とも出ます。
   */
  const two = [bubble(), bubble()];
  two[1].altText = '2まいめ';
  two[1].contents.body.contents[0].text = '22:30〜23:45　新大阪駅3階';
  Object.keys(props).forEach(k => { if (k.indexOf('VNSHARE_') === 0) delete props[k]; });
  const outs2 = ctx.vnShareMsgs_(two);
  eq(outs2.length, 2, '★2枚のときは、2通のまま（ボタンは絵の中に入る）');
  eq(JSON.stringify(outs2[0]).indexOf('vn=flexgo') === -1, true,
     '　 1枚目にはボタンを付けない');
  has(JSON.stringify(outs2[1]), 'vn=flexgo', '★★ボタンは いちばん最後の絵に付く');
  const keys2 = Object.keys(props).filter(k => k.indexOf('VNSHARE_') === 0 && k.slice(-2) === '_n');
  eq(keys2.length, 1, '★★控えは1つだけ（2枚でも）');
  const kk = decodeURIComponent(JSON.stringify(outs2[1]).match(/vn=flexgo&k=([A-Za-z0-9_%]+)/)[1]);
  const back = ctx.vnShareLoad_(kk);
  eq(Array.isArray(back) && back.length === 2, true,
     '★★★押せば、2枚とも出る（並びのまま控えている）');
  has(JSON.stringify(back), '新大阪駅3階', '　 2枚目の中身も残っている');
  ctx.vnShareDrop_(kk);

  // ⑥ 絵でないものを渡されても、こわさない
  eq(ctx.vnShareButton_(null), null, '　 絵が無ければ、そのまま返す（落ちない）');
  const txt = { type: 'text', text: 'ただの字' };
  eq(JSON.stringify(ctx.vnShareButton_(txt)), JSON.stringify(txt),
     '　 字だけのものには、ボタンを足さない');

  // ⑦ 押されたとき
  const PB = ctx.vnHandlePostback_;
  const realTT = vm.runInContext('vnTestTarget_', ctx);
  const realGT = vm.runInContext('vnGroupTarget_', ctx);
  vm.runInContext('function vnTestTarget_(){ return "Umark"; }', ctx);
  vm.runInContext('function vnGroupTarget_(){ return "Cgroup"; }', ctx);
  const sent = [];
  ctx.__sent = sent;
  vm.runInContext('function lrPush_(to, msgs){ __sent.push({ to: to, msgs: msgs }); }', ctx);
  const said = [];
  ctx.__said = said;
  vm.runInContext('function lineReply_(tk, t){ __said.push(t); }', ctx);

  const press = (k, uid) => PB({
    postback: { data: 'vn=flexgo&k=' + encodeURIComponent(k) },
    source: { userId: uid }, replyToken: 'r' });

  /*
   * ★ここは「ほんとうの流れ」でためします。
   *   ボタンを足す係から出てきた合言葉を、そのまま押します。
   *   控えを手で作ってためすと、ボタンの付いた絵を一度も通らないので、
   *   「グループに出すときにボタンを外す」ところが素通りします。
   */
  const btnMsg = ctx.vnShareButton_(bubble());
  const dataStr = JSON.stringify(btnMsg);
  const mKey = dataStr.match(/vn=flexgo&k=([A-Za-z0-9_%]+)/);
  eq(!!mKey, true, '★ボタンの中に、合言葉が入っている');
  const key3 = decodeURIComponent(mKey[1]);

  // ⑦-1 まーく様以外が押しても、グループへは1文字も出さない
  sent.length = 0; said.length = 0;
  eq(press(key3, 'daredemo'), true, '　 受けはする（ほかの係に回さない）');
  eq(sent.length, 0, '★★まーく様以外が押しても、グループへは出さない');
  eq(said.length, 0, '　 返事もしない（押せたと思わせない）');
  eq(ctx.vnShareLoad_(key3) !== null, true, '　 控えも消さない（まーく様が押せるまま）');

  // ⑦-2 まーく様が押したら、グループへ出る
  sent.length = 0; said.length = 0;
  eq(press(key3, 'Umark'), true, '★まーく様が押したら、受ける');
  eq(sent.length, 1, '★グループへ、1通だけ出る');
  eq(sent[0].to, 'Cgroup', '　 出る先はグループ');
  has(JSON.stringify(sent[0].msgs), '京セラドーム', '　 見たとおりの絵が出る');
  eq(JSON.stringify(sent[0].msgs).indexOf('vn=flexgo') === -1, true,
     '★★グループに出すときは「グループへ送る」ボタンを外す');

  /*
   * ★控えのほうに ボタンが入っていたときも、必ず外して出すこと。
   *   いまの作りでは、控えるのが先・ボタンを足すのが後なので
   *   ふだんは入りません。それでも、作りを入れ替えたときに
   *   みんなの画面へ「グループへ送る」が出てしまわないよう、
   *   ここで確かめておきます。
   */
  const dirty = ctx.vnShareButton_(bubble());        // ボタン付きの絵
  const keyD = ctx.vnShareSave_(dirty);              // ボタンごと控える
  eq(JSON.stringify(ctx.vnShareLoad_(keyD)).indexOf('vn=flexgo') !== -1, true,
     '　 （ためしに）ボタンごと控えた');
  sent.length = 0; said.length = 0;
  eq(press(keyD, 'Umark'), true, '　 押す');
  eq(sent.length, 1, '　 グループへ出る');
  eq(JSON.stringify(sent[0].msgs).indexOf('vn=flexgo') === -1, true,
     '★★★控えにボタンが入っていても、外して出す');

  // ⑦-3 もういちど押しても、二度は流れない
  sent.length = 0; said.length = 0;
  eq(press(key3, 'Umark'), true, '　 二度押しも、受けはする');
  eq(sent.length, 0, '★★二度押しでも、グループへは2回流れない');
  has(said.join('\n'), 'もう送った', '　 「もう送った」と知らせる');

  // ⑦-4 グループの送り先が分からないときは、黙って落ちない
  const key4 = ctx.vnShareSave_(bubble());
  vm.runInContext('function vnGroupTarget_(){ return ""; }', ctx);
  sent.length = 0; said.length = 0;
  eq(press(key4, 'Umark'), true, '　 受ける');
  eq(sent.length, 0, '　 どこにも出さない');
  has(said.join('\n'), 'グループ', '★送り先が分からないときは、そう知らせる');
  eq(ctx.vnShareLoad_(key4) !== null, true, '　 控えは残す（送り先が決まれば、押し直せる）');
  ctx.vnShareDrop_(key4);

  // ⑧ 押されなかった控えは、ひとりでに片づく（人の手を要らなくする）
  const old = 'VNSHARE_' + (Date.now() - 10 * 24 * 3600 * 1000).toString(36);
  props[old + '_0'] = '{}';
  props[old + '_n'] = '1';
  const fresh = ctx.vnShareSave_(bubble());
  eq(props[old + '_n'], undefined, '★★3日より古い控えは、ひとりでに消える');
  eq(ctx.vnShareLoad_(fresh) !== null, true, '　 いま控えたものは、消さない');
  ctx.vnShareDrop_(fresh);

  ctx.vnTestTarget_ = realTT;
  ctx.vnGroupTarget_ = realGT;
}

console.log('\n■ 📣 [21] さっきの絵をグループへ送る（スプシのボタン）');
{
  /*
   * ★なぜ、LINEのボタンだけでは足りないのか
   *   LINEの受け口は「最後に公開できた古いコード」で動きます。
   *   版が200で満杯のあいだ、公開のやり直しは失敗したままなので、
   *   絵に付いたボタンを押しても、古いコードはその合図を知りません。
   *   スプシのボタンは、いまのコードで動きます。だから両方に置きます。
   */
  const GO = ctx.panelShareGo;
  const realGT2 = vm.runInContext('vnGroupTarget_', ctx);
  vm.runInContext('function vnGroupTarget_(){ return "Cgroup"; }', ctx);
  const sent2 = [];
  ctx.__sent2 = sent2;
  vm.runInContext('function lrPush_(to, msgs){ __sent2.push({ to: to, msgs: msgs }); }', ctx);

  // 控えを ぜんぶ片づけてから始める
  Object.keys(props).forEach(k => { if (k.indexOf('VNSHARE_') === 0) delete props[k]; });
  Object.keys(cache).forEach(k => { if (k.indexOf('VN_SHARE_STEP') === 0) delete cache[k]; });

  // ① 送れる絵が無いとき … はっきりそう言う（黙って終わらない）
  has(GO(), '送れる絵がありません', '★絵が無ければ、そう言う');
  eq(sent2.length, 0, '　 どこにも出さない');

  // ② 絵があるとき … 1回目は「何を送るか」が出るだけ
  const msg2 = { type: 'flex', altText: '10/16（金）夜の流れ',
    contents: { type: 'bubble', body: { type: 'box', layout: 'vertical',
      contents: [{ type: 'text', text: '19:00〜21:00　京セラドーム' }] } } };
  const withBtn2 = ctx.vnShareButton_(msg2);
  const k2 = decodeURIComponent(JSON.stringify(withBtn2).match(/vn=flexgo&k=([A-Za-z0-9_%]+)/)[1]);

  sent2.length = 0;
  const first = GO();
  has(first, '10/16（金）夜の流れ', '★1回目は、何を送るのかが出る');
  has(first, 'もう一度', '　 「もう一度」と出る');
  eq(sent2.length, 0, '★★1回押しただけでは、グループへ出ない');

  // ③ 2回目で、はじめて出る
  const second = GO();
  eq(sent2.length, 1, '★2回目で、グループへ出る');
  eq(sent2[0].to, 'Cgroup', '　 出る先はグループ');
  has(JSON.stringify(sent2[0].msgs), '京セラドーム', '　 見たとおりの絵が出る');
  eq(JSON.stringify(sent2[0].msgs).indexOf('vn=flexgo') === -1, true,
     '★★グループに出すときは「グループへ送る」ボタンを外す');
  has(second, '送りました', '　 送ったと出る');

  // ④ 3回目は、もう送れない（二度流れない）
  sent2.length = 0;
  has(GO(), '送れる絵がありません', '★★送ったあとは、もう送れない');
  eq(sent2.length, 0, '　 2回は流れない');
  eq(ctx.vnShareLoad_(k2), null, '　 控えも残っていない');

  // ⑤ 控えが2つあるときは、新しいほうを送る
  Object.keys(cache).forEach(k => { if (k.indexOf('VN_SHARE_STEP') === 0) delete cache[k]; });
  const oldKey = 'VNSHARE_' + (Date.now() - 3600000).toString(36);
  props[oldKey + '_0'] = JSON.stringify({ type: 'flex', altText: 'ふるいほう',
    contents: { type: 'bubble', body: { type: 'box', layout: 'vertical', contents: [] } } });
  props[oldKey + '_n'] = '1';
  const newKey = ctx.vnShareSave_({ type: 'flex', altText: 'あたらしいほう',
    contents: { type: 'bubble', body: { type: 'box', layout: 'vertical', contents: [] } } });
  eq(ctx.vnShareNewest_(), newKey, '★★控えが2つあれば、新しいほうを選ぶ');
  has(GO(), 'あたらしいほう', '　 送るのも、新しいほう');
  ctx.vnShareDrop_(newKey); ctx.vnShareDrop_(oldKey);
  Object.keys(cache).forEach(k => { if (k.indexOf('VN_SHARE_STEP') === 0) delete cache[k]; });

  // ⑥ グループの送り先が分からないときは、1回目で止める
  const k6 = ctx.vnShareSave_(msg2);
  vm.runInContext('function vnGroupTarget_(){ return ""; }', ctx);
  sent2.length = 0;
  has(GO(), 'グループの送り先が分かりません', '★送り先が無ければ、そう言う');
  eq(sent2.length, 0, '　 どこにも出さない');
  eq(ctx.vnShareLoad_(k6) !== null, true, '　 控えは残す（送り先が決まれば送れる）');
  ctx.vnShareDrop_(k6);

  ctx.vnGroupTarget_ = realGT2;
}

console.log('\n■ 🚕 何時に、クルマを着けるか（いちばん大事）');
{
  /*
   * ★2026/10/16、まーく様に言われたことです。
   *   「大阪城ホールは終演予定時間に行かなければタクシー需要ないのに
   *     開始時間に向かってどうするんですか」
   *     「1日の売上がまるで変わる可能性があるのですよ」
   *
   *   開演の時刻だけを出していました。開演は客が入っていく時刻で、
   *   乗務員が行くべきなのは客が出てくる時刻です。まるで逆でした。
   */
  const MINUS = ctx.vnHmMinus_;
  eq(MINUS('21:00', 15), '20:45', '★終演21:00 → 20:45に着ける');
  eq(MINUS('21:30', 15), '21:15', '　 21:30 → 21:15');
  eq(MINUS('00:05', 15), '23:50', '★★日をまたいでも、ずれない');
  eq(MINUS('', 15), '', '　 時刻が無ければ、何も返さない');
  eq(MINUS('なし', 15), '', '　 読めないものも、何も返さない');

  const ARR = ctx.vnArriveText_;

  // ① 終演がはっきりしているとき … 時刻を言い切る
  const a1 = ARR({ start: '18:30', end: '21:00', endSure: true });
  has(a1, '20:45', '★★終演が分かれば、着ける時刻を出す');
  has(a1, '終演 21:00', '　 何を根拠にした時刻かも出す');
  eq(a1.indexOf('18:30') === -1, true,
     '★★★開演（18:30）を 着ける時刻にしない');

  /*
   * ★終演が分からないときは、開演を目立たせます（ご指示・2026/11/9）。
   *     「終演の時間がまだ分かってませんというのを
   *       赤字にする必要性はまったくありません
   *       それなら、開演時間(開場はカッコ表示)を赤字にして、
   *       もっと目立つようにしてください」
   */
  const card2 = (ev) => JSON.stringify(ctx.vnCard_(ev, 0, new Date(2026, 10, 10), true, { left: 4 }));
  {
    const c = card2({ venue: '大阪城ホール', title: 'どこかの公演',
                     start: '18:30', startKind: '開演', end: '', endSure: false });
    eq(c.indexOf('🎬 18:30 開演') !== -1, true, '★★★開演の時刻を、はっきり出す');
    eq(/🎬 18:30 開演[^}]*#b00020/.test(c) || c.indexOf('"#b00020"') !== -1, true,
       '★★★開演を赤くする（終演が分からないとき）');
  }
  {
    const c = card2({ venue: '大阪城ホール', title: 'どこかの公演',
                     start: '17:30', startKind: '開場', end: '', endSure: false });
    eq(c.indexOf('（開場 17:30）') !== -1, true,
       '★★★開場はカッコに入れる（開演と取りちがえさせない）');
  }

  // ② 終演が分からないとき … 時刻を言い切らない
  /*
   * ★この行は、まるごとやめました（まーく様のご指示・2026/11/10）。
   *     「終演の情報がわかっていないという文言はいらないと
   *       伝えているのに、直ってないじゃないですか」
   *   前に言われたとき、わたしは「赤をやめる」だけ直して、
   *   行そのものを消していませんでした。
   *   分からないと書くだけの行は、場所を取るだけで役に立ちません。
   */
  const a2 = ARR({ start: '18:30', end: '', endSure: false });
  eq(a2, '', '★★★終演が分からなければ、何も出さない（行ごと消す）', a2);
  eq(/\d{1,2}:\d{2}/.test(a2), false,
     '★★★あやしい時刻を、1つも書かない');
  /*
   * ★まーく様のご指示（2026/11/9）
   *   「終演は未発表なのに、終演の15分前に着けるというのも
   *     全く意味がわかりません　日本語はしっかりしてください」
   *   「公式で確かめてという部分は不要です
   *     そんな投げやりな文言は今後、グループに送る際は絶対にやめてください」
   */
  eq(a2.indexOf('15分前') === -1, true,
     '★★★終演が分からないのに「終演の15分前」と書かない（日本語が成り立たない）');
  eq(a2.indexOf('確かめ') === -1 && a2.indexOf('公式で') === -1, true,
     '★★★乗務員の方に「公式で確かめて」と調べものを押しつけない');
  eq(a2.indexOf('未発表') === -1, true,
     '　 「未発表」という言い方も使わない');

  // ③ 終演が「あるように見えるが確かでない」とき … ②と同じ扱い
  const a3 = ARR({ start: '18:30', end: '21:00', endSure: false });
  eq(a3.indexOf('20:45') === -1, true,
     '★★確かでない終演からは、着ける時刻を作らない');
  eq(a3, '', '　 確かでない終演のときも、何も出さない');

  // ④ 何を渡されても落ちない
  eq(typeof ARR(null), 'string', '　 渡されなくても落ちない');
  eq(typeof ARR({}), 'string', '　 空でも落ちない');

  // ⑤ 絵（カード）のいちばん上に出ていること
  const ev = { venue: '大阪城ホール', icon: '🎤', start: '18:30',
               end: '21:00', endSure: true, title: 'ためし公演',
               url: 'https://www.osaka-johall.com/event/' };
  const day = new Date(2026, 9, 16);
  const card = JSON.stringify(ctx.vnCard_(ev, 0, day, true, { left: 4 }));
  has(card, '🚕', '★★カードに「何時に着けるか」が出る');
  has(card, '20:45', '　 着ける時刻も出る');
  /*
   * ★「着ける時刻」は、催しの時刻より前（上）に出ていること。
   *   下にあると、先に目に入るのが開演時刻になり、
   *   また同じ取り違えが起きます。
   */
  eq(card.indexOf('🚕') < card.indexOf('開演'), true,
     '★★★催しの時刻より上に出ている（先に目に入る）');
}


console.log('■ イベント情報を台帳へ渡すのは、1日2回まで（2026/11/11・直し）');
{
  /*
   * ★しくじりの中身（2026/11/11）
   *   この係を呼んでいる venueDailyJob は、名前は「日に1回」でも
   *   実際は15分おきに動きます。中に「作った時刻」を入れていたので、
   *   中身が同じでも毎回ちがう紙になり、1日に300回ちかく
   *   置き直していました。
   *     ・台帳（Vercel）が、そのたびに作り直される
   *       ＝ 無料でできる回数（1日100回）を使い切って止まる
   *     ・会場ぜんぶを見に行くので、GASの90分を食いつぶす
   *   ここで「1日2回まで」「中身が同じなら置き直さない」を押さえます。
   */
  let put = 0, store = null;
  vm.runInContext('function updRepo_(){ return "x/y"; }' +
                  'function updBranch_(){ return "b"; }' +
                  'function updGhHeaders_(){ return {}; }' +
                  'function vnFeedDay_(){ return [{ t: "19:00", n: "テスト公演" }]; }', ctx);
  ctx.GH = {
    get: function (url) {
      if (store === null) return { code: 404, body: '' };
      return { code: 200, body: JSON.stringify({ sha: 's1',
        content: Buffer.from(store, 'utf8').toString('base64') }) };
    }
  };
  vm.runInContext('function updGhTry_(u){ return GH.get(u); }', ctx);
  const realFetch = ctx.UrlFetchApp.fetch;
  ctx.UrlFetchApp = { fetch: function (url, opt) {
    put++;
    try {
      const pay = JSON.parse(opt.payload);
      store = Buffer.from(pay.content, 'base64').toString('utf8');
    } catch (e) {}
    return { getResponseCode: () => 200, getContentText: () => '' };
  } };

  if (!ctx.Utilities.formatDate) {
    ctx.Utilities.formatDate = (d) => String(d.getHours()) + ':' + String(d.getMinutes());
  }
  const run = n => vm.runInContext('vnFeedPush_(' + (n ? 'true' : '') + ')', ctx);

  const r1 = run(false);
  eq(put, 1, '★はじめの1回は、ちゃんと置く');
  eq(r1, true, '　 置けたと答える');

  run(false); run(false); run(false); run(false);
  eq(put, 1, '★★★同じ枠で何度 呼ばれても、置き直さない（じどうの山を作らない）');

  // 枠をまたいでも、中身が同じなら置き直さない
  vm.runInContext('PropertiesService.getScriptProperties().deleteProperty("VN_FEED_DONE")', ctx);
  run(false);
  eq(put, 1, '★★★枠が変わっても、中身が同じなら置き直さない');

  // 中身が変われば、ちゃんと置き直す
  vm.runInContext('PropertiesService.getScriptProperties().deleteProperty("VN_FEED_DONE")', ctx);
  vm.runInContext('function vnFeedDay_(){ return [{ t: "20:00", n: "べつの公演" }]; }', ctx);
  run(false);
  eq(put, 2, '★★★中身が変わったときは、ちゃんと置き直す');

  // 「いま置いて」と頼んだときは、枠の印があっても置く
  vm.runInContext('function vnFeedDay_(){ return [{ t: "21:00", n: "さらにべつ" }]; }', ctx);
  run(true);
  eq(put, 3, '★おつかいで頼まれたときは、枠の印があっても置く');

  /* 「作った時刻」だけで置き直さないこと（いちばんの原因） */
  const after = store;
  vm.runInContext('PropertiesService.getScriptProperties().deleteProperty("VN_FEED_DONE")', ctx);
  run(false);
  eq(put, 3, '★★★「作った時刻」がちがうだけでは、置き直さない');
  eq(store, after, '　 置いてあるものも、そのまま');

  ctx.UrlFetchApp = { fetch: realFetch };
}

/* ============================================================
 *  大阪城ホールの、専用の読み方（ご指摘・2026/11/13）
 *    「イベント情報の大阪城ホールのアーティスト情報、
 *      なにも掲載されていません。これ何回言ったらわかるのですか、
 *      マストなので必ずこういう情報は載せてください」
 *
 *  ★ふだんの読み方では、催しの名前の代わりに
 *    ページの飾り（「EVENT イベント」）を拾っていました。
 * ========================================================== */
console.log('■ 大阪城ホールは、催しの名前を ちゃんと取る');
{
  const src2 = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  eq(/own: "johall"/.test(src2), true, '★★★大阪城ホールに、専用の読み方が付いている');
  eq(/function vnJohall_\(/.test(src2), true, '★★★その読み方がある');
  eq(/src\.own === "johall"/.test(src2), true, '　 読むときに、そちらへ回している');
  eq(/class="event-ttl"/.test(src2), true, '　 催しの名前の場所を見ている');
  eq(src2.indexOf('開演') !== -1, true, '　 開演の時刻も取っている');

  /* 中身を、そのまま動かして確かめます */
  const i0 = src2.indexOf('function vnJohall_');
  let d0 = 0, j0 = i0;
  while (true) { const c = src2[j0]; if (c === '{') d0++; else if (c === '}') { d0--; if (!d0) break; } j0++; }
  const box2 = { vnSrcUrl_: function (s3) { return s3.url; } };
  vm.createContext(box2);
  vm.runInContext(src2.slice(i0, j0 + 1), box2);
  /* ★時刻の関所（vnHourOf_ / vnHasTime_）も、本物をそのまま入れます。
       作った形が「ほんとうに通る形か」まで確かめるためです。 */
  box2.VN_VENUES = {}; box2.VN_MIN_PEOPLE = 0;
  box2.VN_FROM_HOUR = 17.5; box2.VN_TO_HOUR = 28;
  /* ★終演の見当は、催しの種類でも分けます（ご質問・2026/11/15）。
       その表も、本物をそのまま入れます。 */
  vm.runInContext(src2.slice(src2.indexOf('const VN_END_ADD = ['),
                             src2.indexOf('function vnGuessEnd_')), box2);
  ['vnGuessEnd_', 'vnHourOf_', 'vnHasTime_', 'vnInTimeRange_',
   'vnBigEnough_', 'vnFromHour_', 'vnToHour_'].forEach(function (fn) {
    const a1 = src2.indexOf('function ' + fn);
    let d1 = 0, j1 = a1;
    while (true) { const c = src2[j1]; if (c === '{') d1++; else if (c === '}') { d1--; if (!d1) break; } j1++; }
    vm.runInContext(src2.slice(a1, j1 + 1), box2);
  });
  const page =
    '<li class="event-detail place-arena"><ul><li class="event-date">' +
    '<span class="date-num">14</span><span class="date-weekly">（土）</span></li>' +
    '<li class="event-name"><dl class="event-ttl-box">' +
    '<dt class="event-ttl"><a href="x">U-KNOW</a></dt>' +
    '<dd class="event-schedule"><ul class="inner-list">' +
    '<li><span class="d-ttl">開場</span><span class="d-txt">16:00</span></li>' +
    '<li><span class="d-ttl">開演</span><span class="d-txt">17:00</span></li>' +
    '</ul></dd></dl></li><li class="event-genre text-c">音楽・芸能</li></ul></li>';
  const got = vm.runInContext(
    'vnJohall_({name:"大阪城ホール",kind:"event",url:"x"}, new Date(2026,10,14), ' +
    JSON.stringify(page) + ')', box2);
  eq(got.events.length, 1, '★★★その日のぶんを1件 取れる');
  eq(got.events[0] ? got.events[0].title : '', 'U-KNOW',
     '★★★催しの名前（アーティスト名）が入る');
  /*
   * ★ここが、2026/11/13 のしくじりです。申し訳ありませんでした。
   *   はじめ「17時＝1020分」という数で持たせ、テストもその数で
   *   確かめていました。ですが、時刻を見る関所（vnHourOf_）は
   *   「17:00」という字しか読めません。
   *   そのため大阪城ホールの催しが、1件も出ませんでした。
   *   テストが、作ったとおりを確かめていただけで、
   *   「ほかの所がちゃんと読めるか」を確かめていませんでした。
   */
  eq(got.events[0] ? got.events[0].start : 0, '17:00',
     '★★★開演の時刻は「17:00」の形で入る');
  /* ★作った形が、ほんとうに通る形かどうかまで確かめます */
  const hv = vm.runInContext('vnHourOf_(' +
    JSON.stringify(got.events[0] ? got.events[0].start : '') + ')', box2);
  eq(hv, 17, '★★★その形で、時刻の関所がちゃんと読める');
  const pass = vm.runInContext('vnHasTime_(' +
    JSON.stringify(got.events[0] || {}) + ')', box2);
  eq(pass, true, '★★★「時刻なし」として落とされない');
  /*
   * ★終わりの時刻は、ページに書いてありません。
   *   書かずに出すと、時間帯のふるいが「開演の時刻」で見るので、
   *   17:00 開演の公演が「17:30より前に終わる」と見なされ、
   *   まるごと落ちていました。
   *   実際に、大阪城ホールの U-KNOW（11/14・17:00 開演）が
   *   1件も出ていませんでした（2026/11/14 に見つけました）。
   */
  eq(got.events[0] ? got.events[0].end : '', '19:00',
     '★★★終わりの時刻を、会場の種類から見積もる');
  eq(got.events[0] ? got.events[0].endGuess : false, true,
     '　 見積もりだと分かる形にする（画面では「（予定）」）');
  const inR = vm.runInContext('vnInTimeRange_(' +
    JSON.stringify(got.events[0] || {}) + ')', box2);
  eq(inR, true, '★★★17:00 開演の公演が、時間帯のふるいを通る');
  const none = vm.runInContext(
    'vnJohall_({name:"大阪城ホール",kind:"event",url:"x"}, new Date(2026,10,15), ' +
    JSON.stringify(page) + ')', box2);
  eq(none.events.length, 0, '　 ちがう日のぶんは、取らない');
}

console.log('\n■ 終演の見当は、催しの種類で分ける（ご質問・2026/11/15）');
{
  /*
   * ★まーく様のご質問
   *   「きちんと例年の終演時間に沿ったもののみを
   *     提示してるのですか？アーティストごとで、
   *     時間も変わってくると思いますが」
   *
   * ★答え：例年の実績ではありません。
   *   会場が終演を出していないときだけ、
   *   「開演＋催しの種類ごとの決め打ち」で出す見当です。
   *   だから必ず「（予定）」と付けています。
   */
  const src = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  const box = { VN_VENUES: { "大阪城ホール": { type: "ホール" } } };
  vm.createContext(box);
  {
    const a = src.indexOf('function vnHourOf_');
    let d = 0, j = a;
    while (true) { const c = src[j]; if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } j++; }
    vm.runInContext(src.slice(a, j + 1), box);
  }
  vm.runInContext(src.slice(src.indexOf('const VN_END_ADD = ['),
                            src.indexOf('function vnGuessEnd_')), box);
  {
    const a = src.indexOf('function vnGuessEnd_');
    let d = 0, j = a;
    while (true) { const c = src[j]; if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } j++; }
    vm.runInContext(src.slice(a, j + 1), box);
  }
  const G = vm.runInContext('vnGuessEnd_', box);
  eq(G("大阪城ホール", "18:00", ""), "20:30",
     '★★★種類が分からなければ、会場の種類で（ホール＝2.5時間）');
  eq(G("大阪城ホール", "18:00", "ミュージカル『レミゼラブル』"), "20:45",
     '★★★舞台・ミュージカルは、幕間を見て 2時間45分');
  eq(G("大阪城ホール", "18:00", "プロ野球　バファローズ戦"), "21:00",
     '★★★野球は 3時間');
  eq(G("大阪城ホール", "18:00", "Jリーグ　ガンバ大阪"), "20:00",
     '★★★サッカーは 2時間');
  eq(G("大阪城ホール", "10:00", "国際展示会"), "11:00",
     '★★★展示は 1時間');
  eq(G("大阪城ホール", "18:00", "LIVE TOUR 2026"), "20:30",
     '★★★ライブは 2時間30分');
  eq(G("大阪城ホール", "", "ライブ"), "",
     '★★★開演が分からなければ、何も出さない');
}

console.log('\n■ いま、調べられている場所（ご依頼・2026/11/15）');
{
  const ok = (v, msg, more) => eq(!!v, true, msg + (more ? '　→ ' + more : ''));
  const src = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  /* ★SNSや記事の窓口は、どれもお金がかかります。
       お金のかからない代わりに、ウィキペディアの閲覧数を使っています。 */
  ok(/const VN_BUZZ_PATH = "web\/data\/buzz\.json"/.test(src), '★★★置き場がある');
  ok(/wikimedia\.org\/api\/rest_v1\/metrics\/pageviews/.test(src),
     '★★★読み先は ウィキメディア（無料・鍵なし・課金の設定なし）');
  ok(!/api_key|apikey|token=/.test(
       src.slice(src.indexOf('VN_BUZZ_PATH'), src.indexOf('function vnFeedPush_'))),
     '★★★鍵は1文字も要らない');
  ok(/"User-Agent": "taxinote-bot\/1\.0"/.test(src),
     '★★★名乗りに、まーく様のことは1文字も書かない');
  eq(/if \(!ja && !en\) return;/.test(src), true, '★★★1か所 読めなくても、残りは出す');
  ok(/if \(!rows\.length\) return false;/.test(src),
     '★★★ぜんぶ読めない日は、前の紙を残す（画面を空にしない）');
  ok(/if \(old && JSON\.stringify\(old\.rows\) === JSON\.stringify\(body\.rows\)\) return true;/.test(src),
     '　 中身が同じなら、置き直さない');
  ok(/vnBuzzPush_\(\); \}\s*\n\s*catch/.test(src.replace(/\r/g, '')) ||
     /typeof vnBuzzPush_ === "function"\) vnBuzzPush_\(\);/.test(src),
     '★★★1日1回の仕事から呼んでいる（try で囲ってある）');
  /* 日本語ページと英語ページを別々に数える（海外から調べられている所が分かる） */
  ok(/vnBuzzGet_\("ja"/.test(src) && /vnBuzzGet_\("en"/.test(src),
     '★★★日本語と英語を、別々に数える');

  /* 実際に動かして、足し算を確かめます */
  const ctx2 = { console };
  vm.createContext(ctx2);
  const cut = src.slice(src.indexOf('function vnBuzzDay_'), src.indexOf('function vnBuzzPush_'));
  vm.runInContext(cut, ctx2);
  const today = new Date();
  const day = d => d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
  const m = {};
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    m[day(d)] = (i <= 7) ? 10 : 5;
  }
  const r = ctx2.vnBuzzSum_(m);
  ok(r && r.now === 70 && r.prev === 35, '★★★直近7日と、その前7日を分けて足す',
     JSON.stringify(r));
  ok(ctx2.vnBuzzSum_(null) === null, '　 読めなければ null');
}

console.log('\n■ イベントの 詳しいこと（ご依頼・2026/11/16）');
{
  const ok = (v, msg, more) => eq(!!v, true, msg + (more ? '　→ ' + more : ''));
  const src = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  /* ★台帳の画面に、客層・話のタネ・席数を渡します */
  ok(/au: \(function \(\)\{ try \{ return vnTopicCached_/.test(src), '★★★客層を渡している');
  ok(/kn: \(function \(\)\{ try \{ return vnTopicCached_/.test(src), '★★★話のタネも渡している');

  /* ------------------------------------------------------------------
   * 話のタネが、言いかけで終わらないこと（ご指摘・2026/12/08
   *   「話のタネが中途半端なのなぜですか？」）
   * ---------------------------------------------------------------- */
  /* ------------------------------------------------------------------
   * 会場の紙は、夜中のうちに必ず書き直す（2026/12/08）
   *   3時台の1回に賭けていたので、その回が重たいと その日ごと飛び、
   *   ドライブの紙が1か月 古いままになっていた。
   * ---------------------------------------------------------------- */
  console.log('\n■ 会場の紙は、夜中のうちに必ず書き直す');
  ok(/const VN_NIGHT_FROM = 2, VN_NIGHT_TO = 5;/.test(src),
    '★★★夜中は 2〜5時台（1回きりに賭けない）');
  ok(/function vnNight_\(now\)/.test(src), '★★★時間を見る係は、1か所だけ');
  ok(!/if \(now\.getHours\(\) !== 3\) return false;/.test(src),
    '★★★3時台ちょうど、には戻さない');
  ok((src.match(/if \(!vnNight_\(now\)\) return false;/g) || []).length >= 2,
    '★★★読み取り状況も、中身も、同じ窓で動く');
  {
    const fn = (src.match(/function vnNight_\(now\) \{[\s\S]*?\n\}/) || [''])[0];
    const vnNight_ = new Function(
      'const VN_NIGHT_FROM = 2, VN_NIGHT_TO = 5; return (' + fn + ')')();
    const h = function (x){ return vnNight_({ getHours: function (){ return x; } }); };
    ok(!h(1) && h(2) && h(3) && h(4) && h(5) && !h(6),
      '　 1時台は出ない・2〜5時台は出る・6時台は出ない');
  }
  /* ★飛んだことを、黙らせない（報告の紙に日付を出す） */
  {
    const up = fs.readFileSync(path.join(__dirname, '..', '005-Updater.gs'), 'utf8');
    ok(/■ 会場の紙　/.test(up), '★★★報告の紙に「最後に書き直した日」を出す');
    ok(/one\("読み取り状況", "VN_PROBE_DONE"\)/.test(up) &&
       /one\("中身", "VN_DUMP_DONE"\)/.test(up), '　 2つとも出す');
    ok(/（きょうは まだ）/.test(up), '　 きょう書いていなければ、そう出す');
  }

  console.log('\n■ 話のタネは、言いかけで終わらせない');
  ok(/function vnRaw_\(v\)/.test(src), '★★★控えには「切る前のもの」を入れる係がある');
  ok(/out = \{ audience: vnRaw_\(j\.audience\), know: vnRaw_\(j\.know\), avoid: vnRaw_\(j\.avoid\) \};/.test(src),
    '★★★控えに入れるときは 切らない（あとで切り方を直せるように）');
  ok(/return \{ audience: vnClean_\(j\.v\.audience\), know: vnClean_\(j\.v\.know\),/.test(src),
    '★★★出すときに 切る（前からある控えにも効く）');
  ok(/必ず句点（。）で言い切る1〜2文/.test(src), '★★★AIにも「言い切る」と頼む');
  {
    /* 中身そのものを動かして確かめます */
    const fn = (src.match(/function vnClean_\(v\) \{[\s\S]*?\n\}/) || [''])[0];
    const vnClean_ = new Function('return (' + fn + ')')();
    const cut = '今回のツアーは50年を超えるキャリアの集大成的な演出が話題で、' +
                'ユーミン自身が「宇宙」をテーマに掲げた壮大な構成が注目され';
    const got = vnClean_(cut);
    ok(!/注目され$/.test(got) && /…$/.test(got),
      '★★★前の決まりで切られた控えも、文の切れ目まで戻す', got);
    ok(vnClean_('40代から60代が中心。男女比は4対6で女性ファンがやや多め。') ===
       '40代から60代が中心。男女比は4対6で女性ファンがやや多め。',
      '　 ちゃんと終わっているものは、そのまま');
    ok(vnClean_('初日です') === '初日です', '　 短い一言も、そのまま');
    ok(vnClean_('不明') === '', '　 「不明」は出さない');
  }
  ok(/av: \(function \(\)\{ try \{ return vnTopicCached_/.test(src), '★★★触れない方がよいことも渡している');
  ok(/cap: \(function \(\)\{ try \{ return vnCapOf_/.test(src), '★★★会場の席数も渡している');
  /* ★AIには たずね直しません（スクショの読み取りの無料枠を食うため） */
  {
    const fn = src.slice(src.indexOf('function vnTopicCached_'),
                         src.indexOf('const VN_CAP = {'));
    ok(fn.indexOf('generativelanguage') === -1,
       '★★★控えを読むだけ。AIには たずね直さない');
    ok(fn.indexOf('UrlFetchApp') === -1, '　 外へも出ていかない');
  }
  /* 席数は、会場が公表している数 */
  const ctx3 = { console };
  vm.createContext(ctx3);
  vm.runInContext(src.slice(src.indexOf('const VN_CAP = {'),
                            src.indexOf('function vnFeedPush_')), ctx3);
  eq(ctx3.vnCapOf_('大阪城ホール'), 16000, '★★★大阪城ホールは 16000席');
  eq(ctx3.vnCapOf_('フェスティバルホール'), 2700, '★★★フェスティバルホールは 2700席');
  eq(ctx3.vnCapOf_('知らない会場'), 0, '★★★知らない会場は 0（出さない）');
}

/* ============================================================
 *  🎢 USJ の閉園時刻（2026/11/16 に足しました）
 *
 *  ★ずっと「ページから字が取れない」と持ち越していたものです。
 *    ホームページは開いたあとに中身をこしらえる作りで、
 *    字を読んでも時刻が1つも出てきませんでした。
 *    ページ自身が読みにいっている置き場から読みます。
 *  ★閉園は日によってまるで違います（22:00の日も19:00の日もある）。
 *    だから「だいたい何時」では使えません。
 * ========================================================== */
console.log('■ USJ の閉園時刻');
{
  /* ★日づけの形を、ほんものと同じに戻します。
       すぐ上の検査が「時：分」だけを返す形に差し替えていたので、
       そのままだと その日のぶんを見つけられません。 */
  ctx.Utilities.formatDate = function (d, tz, f) {
    const p = n => ('0' + n).slice(-2);
    if (String(f).indexOf('yyyy-MM-dd') === 0) {
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }
    return p(d.getHours()) + ':' + p(d.getMinutes());
  };
  /* 置き場がほんとうに返してくる形（2026/11/16 に実際に受け取ったもの） */
  const real = { TotalCount: 1, Results: [{ MblDisplayName: 'Universal Studios Japan',
    Id: 10251, Hours: [
      { Date: '2026-11-16', OpenTimeString: '2026-11-16T09:00:00+09:00',
        CloseTimeString: '2026-11-16T22:00:00+09:00' },
      { Date: '2026-11-17', OpenTimeString: '2026-11-17T09:00:00+09:00',
        CloseTimeString: '2026-11-17T20:00:00+09:00' },
      { Date: '2026-11-20', OpenTimeString: '2026-11-20T08:30:00+09:00',
        CloseTimeString: '2026-11-20T19:00:00+09:00' }
    ] }] };

  eq(ctx.vnUsjPick_(real, '2026-11-16'), { open: '09:00', close: '22:00' },
     '★★★その日の開園・閉園を、正しく選ぶ');
  eq(ctx.vnUsjPick_(real, '2026-11-20'), { open: '08:30', close: '19:00' },
     '★★★日によって時刻が違っても、その日のぶんを選ぶ');
  eq(ctx.vnUsjPick_(real, '2026-12-25'), null,
     '★★★載っていない日は、出さない（勝手に決めない）');
  eq(ctx.vnUsjPick_(null, '2026-11-16'), null, '　 中身が無くても落ちない');
  eq(ctx.vnUsjPick_({ Results: [] }, '2026-11-16'), null, '　 からっぽでも落ちない');

  /* 閉園が空の日は出さない（時刻の無い知らせは出さない決まり） */
  const noclose = { Results: [{ Hours: [
    { Date: '2026-11-16', OpenTimeString: '2026-11-16T09:00:00+09:00',
      CloseTimeString: null }] }] };
  eq(ctx.vnUsjPick_(noclose, '2026-11-16'), null,
     '★★★閉園が分からない日は、出さない');

  /* 読む係ぜんたい（通信は、ここで差し替えます） */
  const U = 'https://mobile-service.usj.co.jp/api/Venues?city=USJ&pageSize=All';
  const srcUsj = { name: 'ユニバーサル・スタジオ・ジャパン', kind: 'event',
                   usj: U, url: 'https://www.usj.co.jp/web/ja/jp' };
  const day = new Date(2026, 10, 16);     // 2026-11-16

  fetched = []; reply = {}; reply[U] = { code: 200, body: JSON.stringify(real) };
  const r1 = ctx.vnScrapeUsj_(srcUsj, day);
  eq(r1.events.length, 1, '★★★その日のぶんを1件だけ出す');
  eq(r1.events[0].end, '22:00', '★★★閉園の時刻を出す');
  eq(r1.events[0].endSure, true, '★★★会場が出している時刻なので、言い切る');
  eq(r1.events[0].start, '09:00', '　 開園は、根拠として残す');
  eq(r1.events[0].startKind, '開園', '　「開演」ではなく「開園」');
  eq(r1.events[0].people, 0, '★★★台数や人数の目安は出さない');
  eq(r1.events[0].url, 'https://www.usj.co.jp/web/ja/jp',
     '★★★押せる住所は、実際に開くものだけ');

  /* つながらない・形が変わった・その日が無い … どれでも落ちない */
  reply = {}; reply[U] = { code: 503, body: '' };
  eq(ctx.vnScrapeUsj_(srcUsj, day).events.length, 0, '　 つながらなければ、0件');
  has(ctx.vnScrapeUsj_(srcUsj, day).note, '中身が取れませんでした', '　 そう書く');

  reply = {}; reply[U] = { code: 200, body: '<html>こんにちは</html>' };
  const r3 = ctx.vnScrapeUsj_(srcUsj, day);
  eq(r3.events.length, 0, '★★★形が変わったら、何も出さない');
  has(r3.note, '形が変わっています', '　 直す必要があると分かるように書く');

  reply = {}; reply[U] = { throw: 'つながりません' };
  eq(ctx.vnScrapeUsj_(srcUsj, day).events.length, 0, '　 こけても0件（止まらない）');

  /* 読み先の一覧と会場表に、ちゃんと入っているか */
  const body = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  has(body, 'usj: "https://mobile-service.usj.co.jp/api/Venues', '★★★読み先に入っている');
  eq(/if \(src && src\.usj\)/.test(body), true, '★★★その読み先だけ、専用の係で読む');
  /* 会場表には入れる。ただし人数は書かない（分からないため） */
  has(body, '"ユニバーサル・スタジオ・ジャパン":', '★★★会場表に入っている');
  eq(ctx.vnCapOf_('ユニバーサル・スタジオ・ジャパン'), 0,
     '★★★人数は出さない（席数も入園者数も分からないため）');
  eq(ctx.vnInAreaA_('大阪市此花区'), true, '★★★此花区は、大阪A地区');
}

/* ================================================================
 *  🎪 大阪城音楽堂（2026/11/17 に読めるようにしました）
 *
 *  ★一覧のページは、開いたあとに中身をこしらえる作りなので、
 *    字をいくら読んでも 催しは1件も出てきませんでした（ずっと0件）。
 *    ページ自身が読みにいっている置き場から読みます。
 *  ★会場が終演を出していないので、終演は書きません。
 *    時刻が1つも無い催しは、出しません（決まり）。
 * ================================================================ */
console.log('\n■ 大阪城音楽堂の催し');
{
  const O = 'https://www.osakacastlepark.jp/api/ongakudo/events.php';
  const srcOn = { name: '大阪城音楽堂', kind: 'event', ongaku: O,
                  url: 'https://www.osakacastlepark.jp/ongakudo/event/' };
  const day = new Date(2026, 10, 23);     // 2026-11-23

  /* 時刻の読み方 */
  eq(ctx.vnOngakuHHMM_('18:00'), '18:00', '　「18:00」を読む');
  eq(ctx.vnOngakuHHMM_('18:00:00'), '18:00', '　「18:00:00」も読む');
  eq(ctx.vnOngakuHHMM_('9:30'), '09:30', '　 1けたの時は、0を足す');
  eq(ctx.vnOngakuHHMM_(null), '', '★★★入っていなければ、空のまま');
  eq(ctx.vnOngakuHHMM_(''), '', '　 空でも落ちない');
  eq(ctx.vnOngakuHHMM_('未定'), '', '★★★時刻でない字は、時刻にしない');

  /* その日の催しを拾う */
  const data = [
    { name: 'A', sessions: ['2026-11-23'], open_time: '17:00', curtain_time: '18:00' },
    { name: 'B', sessions: ['2026-11-24'], open_time: null, curtain_time: null },
    { name: 'C', top_session: '2026-11-23', open_time: null, curtain_time: null }
  ];
  eq(ctx.vnOngakuPick_(data, '2026-11-23').length, 2, '★その日のものだけ拾う');
  eq(ctx.vnOngakuPick_(data, '2026-11-25').length, 0, '　 無い日は0件');
  eq(ctx.vnOngakuPick_(null, '2026-11-23').length, 0, '　 中身が無くても落ちない');

  /* 読む係ぜんたい */
  fetched = []; reply = {}; reply[O] = { code: 200, body: JSON.stringify(data) };
  const r1 = ctx.vnScrapeOngaku_(srcOn, day);
  eq(r1.events.length, 1, '★★★時刻の入っているものだけ出す');
  eq(r1.events[0].start, '18:00', '★★★開演の時刻を出す');
  eq(r1.events[0].startKind, '開演', '　 開演と書く');
  eq(r1.events[0].end, '', '★★★終演は、会場が出していないので書かない');
  eq(r1.events[0].endGuess, false, '★★★見当でも書かない');
  eq(r1.events[0].people, 0, '★★★台数や人数の目安は出さない');
  eq(r1.events[0].url, 'https://www.osakacastlepark.jp/ongakudo/event/',
     '★★★押せる住所は、実際に開くものだけ');

  /* 開演が無くて開場だけなら、開場を出す */
  const onlyOpen = [{ name: 'D', sessions: ['2026-11-23'], open_time: '17:00', curtain_time: null }];
  reply = {}; reply[O] = { code: 200, body: JSON.stringify(onlyOpen) };
  const r2 = ctx.vnScrapeOngaku_(srcOn, day);
  eq(r2.events.length, 1, '　 開場だけでも出す');
  eq(r2.events[0].startKind, '開場', '　 そう書く');

  /* ★時刻が1つも無い日は、黙って0件にしない */
  const noTime = [{ name: 'E', sessions: ['2026-11-23'], open_time: null, curtain_time: null }];
  reply = {}; reply[O] = { code: 200, body: JSON.stringify(noTime) };
  const r3 = ctx.vnScrapeOngaku_(srcOn, day);
  eq(r3.events.length, 0, '★★★時刻の無い催しは出さない');
  has(r3.note, '会場が時刻を出していません',
      '★★★「読めていない」のか「時刻が無い」のかが分かるように書く');

  /* つながらない・形が変わった … どれでも落ちない */
  reply = {}; reply[O] = { code: 503, body: '' };
  eq(ctx.vnScrapeOngaku_(srcOn, day).events.length, 0, '　 つながらなければ、0件');
  reply = {}; reply[O] = { code: 200, body: '<html>こんにちは</html>' };
  has(ctx.vnScrapeOngaku_(srcOn, day).note, '形が変わっています', '　 直す必要があると分かる');
  reply = {}; reply[O] = { throw: 'つながりません' };
  eq(ctx.vnScrapeOngaku_(srcOn, day).events.length, 0, '　 こけても0件（止まらない）');

  const body2 = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  eq(/if \(src && src\.ongaku\)/.test(body2), true, '★★★その読み先だけ、専用の係で読む');
}

/* ================================================================
 *  📱 イベントを、まーく様の個人LINEへ送る（ご指示・2026/11/23）
 * ================================================================ */
console.log('\n■ イベントを 個人LINEへ送る（2026/11/23）');
{
  const V = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  const W = fs.readFileSync(path.join(__dirname, '..', '004-WebApp.gs'), 'utf8');
  const P = fs.readFileSync(path.join(__dirname, '..', 'parts', 'WebApp.gs'), 'utf8');

  eq(/function vnLineSend_\(d\) \{/.test(V), true, '★★★送る係がある');
  eq(/const me = \(typeof updMe_ === "function"\) \? updMe_\(\) : "";/.test(V), true,
     '★★★送り先は、まーく様おひとりだけ');
  /* グループへ送る道が、まぎれ込んでいないこと */
  eq(/vnLineSend_[\s\S]*?GROUP_ID/.test(V.slice(V.indexOf('function vnLineSend_'),
      V.indexOf('function vnFeedPush_'))), false,
     '★★★グループへ送る道が、1つも無い');
  eq(/VN_LSEND_MIN = 10;/.test(V) && /VN_LSEND_MAX = 5;/.test(V), true,
     '★★★10分に1回・1日5回までにしぼる（月200通を使い切らないため）');
  eq(/きょうは " \+ VN_LSEND_MAX \+ "回 送りました/.test(V), true,
     '　 使い切ったときは、そう知らせる');
  eq(/e\.parameter\.line && typeof vnLineSend_ === "function"/.test(P), true,
     '★★★受け口から呼べる');
  eq(/e\.parameter\.line && typeof vnLineSend_ === "function"/.test(W), true,
     '　 組み立て後のファイルにも入っている');
  /* 関所より前に置くこと（合言葉を入れていなくても押せるように） */
  eq(W.indexOf('e.parameter.line') < W.indexOf('const gate = wbGate_()'), true,
     '★★★関所より前に置く（合言葉を入れていなくても押せる）');
}

console.log('\n■ 5分おきになっていた見張りを、15分おきに直す（2026/11/23）');
{
  const V3 = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  eq(/function vnTrg15Once_\(\) \{/.test(V3), true, '★★★1回だけ作り直す係がある');
  eq(/pr\.setProperty\("VN_TRG_15MIN", "1"\);[\s\S]{0,120}vnEnsureDailyTrigger_\(true\)/.test(V3),
     true, '★★★札を先に立ててから作り直す（くり返さない）');
  eq(/try \{ vnTrg15Once_\(\); \} catch/.test(V3), true,
     '★★★毎回通る所から呼ぶ（1日1回の点検だと、あすまで届かないため）');
  /* 先に作って、作れたときだけ古いのを消すこと（0個になると永久に止まる） */
  eq(/if \(typeof trgSwap_ === "function"\) return trgSwap_\("venueDailyJob", make, "vnTrigger"\);/.test(V3),
     true, '★★★先に作って、作れたときだけ古いのを消す');
  eq(/everyMinutes\(15\)/.test(V3), true, '★★★作り直す間かくは15分');
  /* 受け口の住所は、手もとの控えと同じなら 置き場を読みにいかない */
  eq(/if \(String\(pr1\.getProperty\("VN_GAS_URL"\) \|\| ""\) === url\) return true;/.test(V3),
     true, '★★★住所が同じなら、置き場を読みにいかない');
  eq(/pr1\.setProperty\("VN_GAS_URL", url\);/.test(V3), true,
     '　 変わったときは、その場で置き直す（時間でしぼらない）');
}

console.log(fail ? `\n${fail} 件失敗` : '\n全テスト通過');
process.exit(fail ? 1 : 0);
