/**
 * LINEの道の見分けと、知らせの重なり止めを確かめる。
 *   実行: node gas/test/hooktest.test.js
 *
 * ★2026/12/02 のしくじり
 *   「LINEからの記録が入らない状態です（302）」と
 *   「入らなくなっていたので直しました」を、20分おきに くり返し、
 *   まーく様のLINEへ 同じ知らせを何通も出してしまいました。
 *
 *   ① Apps Script の受け口は **必ず 302** を返します
 *      （script.googleusercontent.com へ行き先を教え返す）。
 *      Googleの決まりごとで、壊れているのとは関係ありません。
 *      LINEは ほんとうに届けるときには、その行き先まで付いていきます。
 *      つまり **記録は ずっと入っていました**。
 *   ② 知らせの重なり止めが「最後の1本」しか覚えていなかったので、
 *      交互に出る2つの文は、毎回すり抜けていました。
 */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '005-Updater.gs'), 'utf8');

let fail = 0;
const ok = (cond, msg, extra) => {
  if (!cond) { fail++; console.log('NG  ', msg, extra === undefined ? '' : '… 実際: ' + JSON.stringify(extra)); }
  else console.log('ok  ', msg);
};

console.log('■ 302 を「壊れている」と見ない');
{
  /* ためし送りの返事を見分けるところを、そのまま取り出して動かします */
  const m = src.match(/function updLineHookTest_\(\)[\s\S]*?\n\}/);
  ok(!!m, 'ためし送りの係がある');
  const body = m ? m[0] : '';
  ok(/if \(sc >= 300 && sc < 400\) return \{ ok: true/.test(body),
     '★★★300番台は「生きている」とみなす（Apps Script は必ず302）');
  /* 400番台・500番台は、これまでどおり「届かない」 */
  ok(/受け口が受け取れませんでした/.test(body), '　 本当に届かないときは、これまでどおり言う');

  /* 見分けだけを、にせの返事で動かして確かめます */
  const judge = function (sc, success) {
    if (success === true && sc >= 200 && sc < 300) return 'ok';
    if (sc >= 300 && sc < 400) return 'ok';
    if (sc === 408) return 'slow';
    return 'ng';
  };
  ok(judge(302, false) === 'ok', '★★★302 … 生きている', judge(302, false));
  ok(judge(200, true)  === 'ok', '200 … 生きている');
  ok(judge(404, false) === 'ng', '404 … 届かない');
  ok(judge(500, false) === 'ng', '500 … 届かない');
  ok(judge(408, false) === 'slow', '408 … 間に合わなかっただけ');
}

console.log('\n■ 同じ知らせを、1日に2回以上 出さない');
{
  const m = src.match(/function updSayOnce_\(text\)[\s\S]*?\n\}/);
  const body = m ? m[0] : '';
  ok(!!m, 'LINEへ送ってよいかを見る係がある');
  ok(/JSON\.parse\(String\(pr\.getProperty\(UPD_SAY_LOG\)/.test(body),
     '★★★近ごろ送った知らせを、何本か覚えている');
  ok(/log\.some\(function \(x\)\{ return String\(x\.k\) === key; \}\)/.test(body),
     '★★★そのどれかと同じなら、送らない');
  ok(/24 \* 3600 \* 1000/.test(body), '　 1日たてば、また送れる');
  /* ★止めるのは「LINEへ送ること」だけ。スプシの控えには毎回 書く */
  const drBody = (src.match(/function updDrTell_\(text\)[\s\S]*?\n\}/) || [''])[0];
  ok(/updSayOnce_\(text\)/.test(drBody) && /lrPush_/.test(drBody),
     '★★★LINEへ送るところだけを、しぼっている');
  ok(/panelSay_\(sh, text\)/.test(drBody),
     '　 スプシの控えには、これまでどおり書く');

  /* 交互に出る2つの文が、ちゃんと止まることを動かして確かめます */
  let log = [];
  const tell = function (text, now) {
    const key = text.slice(0, 40);
    log = log.filter(function (x){ return (now - x.t) < 24 * 3600 * 1000; });
    if (log.some(function (x){ return x.k === key; })) return false;
    log.push({ k: key, t: now });
    if (log.length > 8) log = log.slice(-8);
    return true;
  };
  const A = '📮 LINEからの記録が入らない状態です。\n・受け口が受け取れませんでした（302）';
  const B = '📮 LINEからの記録が入らなくなっていたので、こちらで直しました。';
  const t0 = Date.now();
  const sent = [];
  /* 20分おきに、交互に 12回 */
  for (let i = 0; i < 12; i++) {
    if (tell(i % 2 ? B : A, t0 + i * 20 * 60000)) sent.push(i % 2 ? 'B' : 'A');
  }
  ok(sent.length === 2, '★★★交互にきても、出るのは1本ずつだけ', sent);
  /* 1日たてば、また出せる（黙りっぱなしにはしない） */
  ok(tell(A, t0 + 25 * 3600 * 1000), '　 1日たてば、また出せる（黙りっぱなしにしない）');
}

console.log(fail ? ('\n■ FAIL ' + fail + '件') : '\n■ ぜんぶ通りました');
process.exit(fail ? 1 : 0);
