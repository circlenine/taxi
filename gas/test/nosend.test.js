/**
 * 情報あつめ用のグループへ、こちらから1文字も出さないことを確かめる。
 *   実行: node gas/test/nosend.test.js
 *
 * ★まーく様のご指示（2026/11/9）
 *   「このグループはあくまで情報収集用ですので、
 *     このグループにこちらからなにか送信することは絶対にやめてください」
 *
 * ★なにが危なかったか
 *   送り先のグループを、**あとから届いたグループで上書き**していました。
 *   公式アカウントが情報あつめ用のグループに入れられて、
 *   そこで1回しゃべられたら、その日の16:30のお知らせは
 *   **そのグループへ飛びます**。しかも、だれも気づけません。
 *
 * ★止め方は2つ重ねます（1つだと、いつか すり抜ける）
 *   ① いちど決まった送り先は、ひとりでに変えない
 *   ② 送る手前で、名ざしで止める（NG_GROUP_IDS）
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'gas-globals.js'), 'utf8'), ctx);

let props = {};
ctx.PropertiesService = { getScriptProperties: () => ({
  getProperty: k => (k in props ? props[k] : null),
  setProperty: (k, v) => { props[k] = String(v); },
  deleteProperty: k => { delete props[k]; } }) };
vm.runInContext('function logErr_(){} function infoGet_(){return "";} function infoSet_(){}' +
                ' var INFO_ROW = { GROUP: 1 };', ctx);

const code = fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8');
// 001-Code.gs から、確かめたい2つの係だけを取り出して動かす
const pick = name => {
  const i = code.indexOf('\nfunction ' + name + '(');
  const j = code.indexOf('\nfunction ', i + 1);
  return code.slice(i, j > 0 ? j : undefined);
};
vm.runInContext(pick('rememberGroupId_'), ctx);
vm.runInContext(pick('lineBlockedTo_'), ctx);
const remember = vm.runInContext('rememberGroupId_', ctx);
const blocked  = vm.runInContext('lineBlockedTo_', ctx);

let fail = 0;
const ok = (cond, msg, extra) => {
  if (cond) console.log('ok  ', msg);
  else { fail++; console.log('NG  ', msg, extra === undefined ? '' : '… 実際: ' + JSON.stringify(extra)); }
};
const grp = id => ({ source: { type: 'group', groupId: id } });

console.log('■ いちど決まった送り先は、ひとりでに変わらない');
{
  props = {};
  remember(grp('Gいつもの'));
  ok(props.GROUP_ID === 'Gいつもの', '　 はじめの1回だけは、覚えてよい', props.GROUP_ID);

  remember(grp('G情報あつめ'));
  ok(props.GROUP_ID === 'Gいつもの',
     '★★★別のグループが来ても、送り先は変えない', props.GROUP_ID);
  ok(String(props.GROUP_ID_OTHER || '').indexOf('G情報あつめ') !== -1,
     '★黙らない（別のグループから届いたことは控える）', props.GROUP_ID_OTHER);

  remember(grp('Gいつもの'));
  ok(props.GROUP_ID === 'Gいつもの', '　 同じグループなら、そのまま');
}

console.log('■ 送ってはいけない相手は、送る手前で止まる');
{
  props = { NG_GROUP_IDS: 'G情報あつめ, Gもうひとつ' };
  ok(blocked('G情報あつめ') === true, '★★★名ざしの相手は止める');
  ok(blocked('Gもうひとつ') === true, '　 2つめも止める');
  ok(blocked('Gいつもの') === false, '　 ふだんの送り先は止めない');
  props = {};
  ok(blocked('Gいつもの') === false, '　 控えが空なら、止めない（ふだんの動きを邪魔しない）');
  ok(blocked('') === false, '　 空の相手は、そもそも止める話ではない');
}

console.log('■ LINEへ送る道は、必ずこの関所を通る');
{
  const rep = fs.readFileSync(path.join(__dirname, '..', '003-LineReport.gs'), 'utf8');
  const i = rep.indexOf('\nfunction lrPush_(');
  const j = rep.indexOf('\nfunction ', i + 1);
  const body = rep.slice(i, j);
  ok(body.indexOf('lineBlockedTo_') !== -1,
     '★★★lrPush_（送る係）の中で、必ず確かめている');
  ok(body.indexOf('lineBlockedTo_') < body.indexOf('UrlFetchApp'),
     '★★★確かめるのは、送る前（あとで確かめても遅い）');
}

/* ================================================================
 *  知らないグループへは、はじめから1文字も出さない（2026/12/03）
 *
 *  まーく様に「なぜ毎回 持ち越すのか」とご指摘をいただいた所です。
 *  前は「そのグループのIDが分かったら控えに入れる」形だったので、
 *  IDが分かるまで守りが1枚しかなく、ずっと持ち越しのままでした。
 *  いまは、送り先として入れたグループ以外は ぜんぶ止めます。
 * ================================================================ */
{
  const code = fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8');
  const i = code.indexOf('function lineBlockedTo_(');
  const body = code.slice(i, code.indexOf('\nfunction ', i + 1));
  ok(/\/\^\[CR\]\/\.test\(to\)/.test(body),
     '★★★グループ（C）と部屋（R）は、名ざしで許したものだけ');
  ok(/getProperty\("GROUP_ID"\)/.test(body),
     '★★★許すのは、まーく様が入れた送り先だけ');
  ok(/if \(!ok \|\| to !== ok\) return true;/.test(body),
     '★★★入っていない・食い違うときは、止める');
  ok(/catch \(e\) \{ return true; \}/.test(body),
     '　 読めないときも、送らないほうを選ぶ');

  /* 返事（reply）にも、同じ止めが要る（push だけでは すり抜ける） */
  const j = code.indexOf('function lineReplyMsgs_(');
  const rb = code.slice(j, code.indexOf('\nfunction ', j + 1));
  ok(rb.indexOf('lineBlockedTo_(LINE_CUR_TO)') !== -1,
     '★★★返事も止める（知らないグループで話しかけられたとき）');
  ok(rb.indexOf('lineBlockedTo_') < rb.indexOf('UrlFetchApp'),
     '　 確かめるのは、送る前');
}

/* ================================================================
 *  しばらく外した会場は、その日になったら ひとりでに戻る（2026/12/03）
 * ================================================================ */
{
  const vn = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  ok(/function vnOnNow_\(x\)/.test(vn),
     '★★★「この日から見に行く」のふるいがある');
  ok(/filter\(function \(x\) \{ return vnOnNow_\(x\); \}\)/.test(vn),
     '★★★会場の一覧に、そのふるいが掛かっている');
  ok(/name: "エディオンアリーナ大阪"[\s\S]{0,160}from: "2027-02-01"/.test(vn),
     '★★★エディオンアリーナ大阪は、2027/2/1 から ひとりでに戻る');
  ok(!/\/\/ \{ name: "エディオンアリーナ大阪"/.test(vn),
     '　 「あとで戻す」と書いたまま 止めていない');
  /* その日が来ていないものは、ほんとうに落ちるか（中身を動かして確かめる） */
  const f = new Function('x', vn.slice(vn.indexOf('function vnOnNow_(x)'),
    vn.indexOf('\nconst VN_SOURCES')).replace('function vnOnNow_(x) {', '') .replace(/\}\s*$/, '') + '');
  ok(f({ from: '2099-01-01' }) === false, '★★★まだ先の日付のものは、入らない');
  ok(f({ from: '2000-01-01' }) === true,  '★★★日が来たものは、入る');
  ok(f({}) === true, '　 日付の書いていないものは、これまでどおり入る');
}

/* ================================================================
 *  ひとりでに直るしくじりは、LINEに出さない（2026/12/03・ご指摘）
 *
 *  Googleの側が混んでいるときのもの（同時呼び出しが多い・503 など）は、
 *  次に動いたときには直っています。それを「🚨 うまくいかなかった…」と
 *  出しても、まーく様には手の打ちようがありません。
 *  控え（報告の紙）には残るので、黙って消すわけではありません。
 * ================================================================ */
{
  const code = fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8');
  ok(/const ERR_QUIET = \[/.test(code), '★★★ひとりでに直るものの一覧がある');
  ['同時呼び出しの数が多すぎます', 'Too many simultaneous invocations', '503']
    .forEach(function (w) {
      ok(code.indexOf("\"" + w + "\"") !== -1, '　 ' + w + ' が入っている');
    });
  const i = code.indexOf('function errTell_(');
  const body = code.slice(i, code.indexOf('\nfunction ', i + 1));
  ok(/if \(errQuiet_\(msg\)\) return;/.test(body),
     '★★★知らせる前に、ひとりでに直るものかを見ている');
  ok(body.indexOf('errQuiet_') < body.indexOf('lrPush_'),
     '　 見るのは、送る前');
  /* 混んでいたときは、1回だけ待ってやり直す */
  ok(/function busyRetry_\(fn\)/.test(code), '★★★混んでいたら、1回だけやり直す');
  ok(/Utilities\.sleep\(1500\)/.test(code), '　 少し待ってから やり直す');
  const ex = fs.readFileSync(path.join(__dirname, '..', '002-Extras.gs'), 'utf8');
  ok(/busyRetry_\(function \(\) \{ return applyMapLinks_\(sh\); \}\)/.test(ex),
     '★★★マップのリンクも、混んでいたら やり直す');
}

console.log(fail ? ('\n☓ ' + fail + '件 こけました') : '\n全テスト通過');
process.exit(fail ? 1 : 0);
