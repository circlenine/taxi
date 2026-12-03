/**
 * ================================================================
 *  ひとりでに動く入口は、必ず「受け止めて」から中へ入る
 *  （2026/12/03・まーく様のご指摘「不要な通知が多い」「止まらない形に」）
 *
 *  ★なぜ要るか
 *    入口（決まった時刻に ひとりでに動く係）から しくじりが外へ こぼれると、
 *    Googleが まーく様へ「見張りがこけました」というメールを自動で送ります。
 *    まーく様に「迷惑です」と言われているメールは、これです。
 *    こちらから送っているのではないので、**こけないようにするしかありません**。
 *
 *  ★この検査は、入口を1つずつ数えて、
 *    「中身に入る前に try で受け止めているか」を見ます。
 *    新しい入口を作って、受け止めを忘れたら、ここで落ちます。
 * ================================================================ */
const fs = require('fs');
const path = require('path');

let fail = 0;
function ok(cond, name, extra) {
  if (cond) { console.log('ok   ' + name); return; }
  fail++; console.log('NG   ' + name + (extra ? '　→ ' + extra : ''));
}

const FILES = ['001-Code.gs', '003-LineReport.gs', '004-WebApp.gs',
               '005-Updater.gs', '006-Venue.gs'];
const src = {};
FILES.forEach(function (f) {
  src[f] = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
});

/* ① ひとりでに動く入口の名前を、ぜんぶ拾う（newTrigger("名前") の形） */
const names = [];
FILES.forEach(function (f) {
  const re = /newTrigger\("([A-Za-z_][A-Za-z0-9_]*)"\)/g;
  let m;
  while ((m = re.exec(src[f]))) if (names.indexOf(m[1]) === -1) names.push(m[1]);
});
/* スプシを開いたとき・直したときに動くものも入口です */
['onOpen', 'onOpenReport', 'panelOnEdit', 'doGet', 'doPost'].forEach(function (n) {
  if (names.indexOf(n) === -1) names.push(n);
});

console.log('■ ひとりでに動く入口：' + names.length + 'こ');
ok(names.length >= 10, '★★★入口を数えられている', names.length + 'こ');

/* ② それぞれの中身を取り出して、最初の「意味のある行」を見る */
function bodyOf(name) {
  for (let i = 0; i < FILES.length; i++) {
    const s = src[FILES[i]];
    const at = s.indexOf('\nfunction ' + name + '(');
    if (at === -1) continue;
    const open = s.indexOf('{', at);
    return s.slice(open + 1, open + 1400);
  }
  return null;
}

/*
 * コメントと空行を飛ばして、最初の「しくじりうる行」を返す。
 * ★`let x = null;` のような、ただの置き場づくりは飛ばします。
 *   それ自体はこけようがないので、受け止めの前にあっても害がありません。
 */
const HARMLESS = /^(let|const|var) [A-Za-z_$][A-Za-z0-9_$]* = (null|""|''|0|false|\[\]|\{\});$/;
function firstLine(body) {
  const lines = body.split('\n');
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    let t = lines[i].trim();
    if (inBlock) { if (t.indexOf('*/') !== -1) inBlock = false; continue; }
    if (!t) continue;
    if (t.indexOf('/*') === 0) { if (t.indexOf('*/') === -1) inBlock = true; continue; }
    if (t.indexOf('//') === 0) continue;
    if (HARMLESS.test(t)) continue;
    return t;
  }
  return '';
}

/*
 * 受け止めている形は、次のどれか。
 *   try {                     … その場で受け止める
 *   return budRun_(           … 時間を数える係ごしに呼ぶ（中で受け止めている）
 *   if (typeof budRun_        … 数える係がまだ無い版のための書き方
 *   const 〜 = 〜;            … ここは許さない（しくじるとメールが飛ぶ）
 */
const OK_HEAD = /^(try\b|return budRun_\(|if \(typeof budRun_)/;
names.forEach(function (n) {
  const b = bodyOf(n);
  if (b === null) { ok(false, '　 ' + n + ' の中身が見つからない'); return; }
  const head = firstLine(b);
  ok(OK_HEAD.test(head), '★★★' + n + ' は、中へ入る前に受け止めている', head.slice(0, 40));
});

/* ③ 時間を数える係そのものも、こぼさないこと */
{
  const s = src['005-Updater.gs'];
  const at = s.indexOf('function budRun_(');
  const b = s.slice(at, at + 600);
  ok(/try \{ budAdd_\(/.test(b),
     '★★★時間を数えるところでこけても、外へ こぼさない');
  ok(/try \{ budDetFlush_\(\); \} catch/.test(b),
     '　 内わけを書くところも、同じく こぼさない');
}

console.log(fail ? ('\n☓ ' + fail + '件 こけました') : '\n全テスト通過');
process.exit(fail ? 1 : 0);
