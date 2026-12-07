/**
 * 順番待ちが取れなくても、LINEの記録を落とさないことを確かめる。
 *   実行: node gas/test/postlock.test.js
 *
 * ★2026-11-27 15:12 と 11-19 20:17 のしくじり
 *     「ロックのタイムアウト: 別のプロセスがロックを保持している時間が
 *       長すぎました。」
 *   このとき、**その下が まるごと動かず、記録が その場で消えて**いました。
 *   LINEへは「受け取りました」と返すので送り直されず、
 *   だれも気づけません。売上が1本、黙って消えます。
 *
 * ★順番待ちは「同時に書いて ぶつからないため」のものですが、
 *   同じ記録を2本 入れない守りは **別にあります**
 *   （営業日・時刻・金額が同じなら入れない）。
 *   だから、取れなくても **書くほうを優先します**。
 */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8');

let fail = 0;
const ok = (cond, msg, extra) => {
  if (!cond) { fail++; console.log('NG  ', msg, extra === undefined ? '' : '… 実際: ' + JSON.stringify(extra)); }
  else console.log('ok  ', msg);
};

console.log('■ 順番待ちが取れなくても、記録を落とさない');
{
  /* doPost の中だけを取り出します */
  const i = src.indexOf('let lock = null;');
  const body = src.slice(i, i + 3000);
  ok(/let gotLock = false;/.test(body), '★★★取れたかどうかを、別に覚えている');
  /* ★札を取りにいくところ自体も、受け止めの中にあること（2026/12/03）。
       ここで落ちても、記録が消えないようにするためです。 */
  ok(/try \{ lock = LockService\.getScriptLock\(\); \} catch/.test(body),
     '★★★札を取りにいくところも、受け止めている');
  ok(/try \{ if \(lock\) \{ lock\.waitLock\(20000\); gotLock = true; \} \}\s*\n\s*catch \(eLk\)/.test(body),
     '★★★取れなくても、そこで止まらない');
  /* ★ここが肝。waitLock と「記録を書く所」が、同じ try の中にあってはいけない */
  const m = body.match(/catch \(eLk\)[^\n]*\n\s*try \{\n\s*const body = body0/);
  ok(!!m, '★★★記録を書く所は、順番待ちとは別の try に分けてある');
  ok(/if \(gotLock\) \{ try \{ lock\.releaseLock\(\); \}/.test(body),
     '　 取れたときだけ、順番待ちを返す');
  /* ★取れなかったことは、控えに残す（黙らない） */
  ok(/logErr_\("doPostLock"/.test(body), '　 取れなかったことは、控えに残す');
  /* ★★★札は、記録を書きおわったら すぐ返すこと（2026/12/07）。
       「まるごと診る」の終わりまで持っていたので、立て続けに届いた
       2本め・3本めが待たされ、時間切れになっていました
       （12-05 の 06:13・06:13・06:14）。 */
  const rel = body.indexOf('gotLock = false;\n    }');
  const doc = body.indexOf('updDoctorTick_');
  ok(rel > 0 && doc > 0 && rel < doc,
     '★★★札は「まるごと診る」の前に返す（立て続けに届いても待たせない）');
}

console.log('\n■ 2本 入らない守りが、別にあること');
{
  /* 台帳へ その場で入れる係（005-Updater.gs）が、
     営業日・時刻・金額で同じものを見分けていること */
  const upd = fs.readFileSync(path.join(__dirname, '..', '005-Updater.gs'), 'utf8');
  const i2 = upd.indexOf('function sbRideNow_');
  const b2 = upd.slice(i2, i2 + 3000);
  ok(i2 > 0, '台帳へ その場で入れる係がある');
  ok(/work_date=eq\./.test(b2) && /fare=eq\./.test(b2) && /dep=eq\./.test(b2),
     '★★★営業日・時刻・金額で、同じものを見分けている');
  ok(/updDayText_/.test(b2), '　 営業日は「2026-12-02」の形にそろえてから渡す');
}

console.log(fail ? ('\n■ FAIL ' + fail + '件') : '\n■ ぜんぶ通りました');
process.exit(fail ? 1 : 0);
