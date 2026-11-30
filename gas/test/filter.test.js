/**
 * 並べ替えの枠（フィルタ）を張り直すところを確かめる。
 *   実行: node gas/test/filter.test.js
 *
 * ★2026-11-30 12:21 のしくじり
 *     「すでにフィルタが適用されているシートでは
 *       フィルタを作成できません。」
 *   外したつもりで、外れていませんでした。
 *   張り直せないと、**空白行まで並べ替えの対象に入り**、
 *   並べ替えると空の行が上に来ます。
 *
 * ★Googleは「外した」結果を すぐには書きません。
 *   だから、外したあとに1回 書き出して（flush）から作り直します。
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext('function logErr_(){}', ctx);
ctx.PropertiesService = { getScriptProperties: () => ({
  getProperty: () => null, setProperty: () => {}, deleteProperty: () => {} }) };
ctx.CacheService = { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) };
ctx.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
ctx.UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200, getContentText: () => '' }) };
ctx.ScriptApp = { getProjectTriggers: () => [], newTrigger: () => ({}) };

/* 書き出した回数を数えます（flush しているかを見るため） */
let flushed = 0;
ctx.SpreadsheetApp = {
  getUi: () => { throw new Error('no ui'); },
  flush: () => { flushed++; },
  BorderStyle: { SOLID: 'SOLID' }
};
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8'), ctx);

let fail = 0;
const ok = (cond, msg, extra) => {
  if (!cond) { fail++; console.log('NG  ', msg, extra === undefined ? '' : '… 実際: ' + JSON.stringify(extra)); }
  else console.log('ok  ', msg);
};

/**
 * にせもののシート。
 *   strict … 「外しても、書き出すまでは残っている」Googleのふるまいを真似ます。
 */
function fakeSheet(opts) {
  const o = opts || {};
  const st = { filter: o.hasFilter ? {} : null, pendingRemove: false, made: [], removes: 0 };
  const filterObj = { remove: function (){ st.removes++; st.pendingRemove = true;
                                           if (!o.strict) st.filter = null; } };
  const sh = {
    _st: st,
    getFilter: function (){ return st.filter ? filterObj : null; },
    getRange: function (r, c, nr, nc){
      return { createFilter: function (){
        /* まだ在るなら、Googleと同じようにしくじります */
        if (st.filter) throw new Error('すでにフィルタが適用されているシートではフィルタを作成できません。');
        st.made.push([r, c, nr, nc]);
      } };
    }
  };
  /* 書き出し（flush）で、外したことが ほんとうに効きます */
  const base = ctx.SpreadsheetApp.flush;
  ctx.SpreadsheetApp.flush = function (){ flushed++; if (st.pendingRemove) st.filter = null; };
  sh._restore = function (){ ctx.SpreadsheetApp.flush = base; };
  return sh;
}

console.log('■ 並べ替えの枠を、張り直せること');
{
  /* ① もともと枠が無いとき … そのまま張れる */
  let sh = fakeSheet({});
  ctx.resetFilter_(sh, 10);
  ok(sh._st.made.length === 1, '枠が無ければ、そのまま張る', sh._st.made);
  ok(sh._st.made[0][0] === 3, '3行目から張る（1〜2行目は見出し）', sh._st.made[0]);
  sh._restore();

  /* ★②ここが本題。「外しても、書き出すまで残る」とき */
  flushed = 0;
  sh = fakeSheet({ hasFilter: true, strict: true });
  ctx.resetFilter_(sh, 10);
  ok(sh._st.made.length === 1, '★★★すでに枠があっても、張り直せる', sh._st.made);
  ok(flushed >= 1, '★★★外したあとに、1回 書き出している', flushed);
  sh._restore();

  /* ③ データが無いとき（3行目より前）… 張らない。空の枠を作らない */
  sh = fakeSheet({});
  ctx.resetFilter_(sh, 2);
  ok(sh._st.made.length === 0, '記録が1件も無ければ、張らない', sh._st.made);
  sh._restore();

  /* ④ 何があってもこけない（ひとりでに動くしかけから呼ばれるため）。
        getFilter そのものがしくじっても、外へ投げません。 */
  let threw = false;
  try {
    ctx.resetFilter_({ getFilter: function (){ throw new Error('こわれた'); } }, 10);
  } catch (e) { threw = true; }
  ok(!threw, 'こけても、外へ投げない（メールが届かないように）');
}

console.log(fail ? ('\n■ FAIL ' + fail + '件') : '\n■ ぜんぶ通りました');
process.exit(fail ? 1 : 0);
