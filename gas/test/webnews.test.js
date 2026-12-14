/**
 * 台帳の「版」と「お知らせ」を確かめる（web/news.js）。
 *   実行: node gas/test/webnews.test.js
 *
 * ★なぜ要るのか（まーく様のご指示・2026/11/10）
 *     「バージョン情報を、タイトル横に小さく載せてほしいのと、
 *       アップデート情報のお知らせ欄も追加してください、
 *       アップデート内容は、乗務員に必要な、わかりやすい情報に
 *       だけまとめるかたちで載せて下さい」
 *
 *   いちばん こわいのは「直したのに、版を上げ忘れる」ことです。
 *   上げ忘れると、赤い点が出ず、**誰も直ったことに気づけません**。
 *   ここで、版とお知らせが食い違っていないかを見ます。
 */
const fs = require('fs'), path = require('path'), vm = require('vm');

let fail = 0;
const ok = (c, m, got) => {
  if (c) console.log('ok   ' + m);
  else { fail++; console.log('FAIL ' + m + (got === undefined ? '' : '　→ ' + JSON.stringify(got))); }
};

const t = ok;                                   // 書き味をそろえるための別名
const W = path.join(__dirname, '..', '..', 'web');
const G = path.join(__dirname, '..');            // gas/ の中（スプシ→台帳の係）
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(W, 'news.js'), 'utf8'), ctx);
const V = n => vm.runInContext(n, ctx);
const ver = V('APP_VERSION'), news = V('APP_NEWS');

function css2(){ return fs.readFileSync(path.join(W, 'style.css'), 'utf8'); }
function sh2(){ return fs.readFileSync(path.join(W, 'shared.js'), 'utf8'); }
console.log('■ 版の番号');
ok(typeof ver === 'string' && /^v\d+\.\d+$/.test(ver), '★版の番号が、v1.2 の形で入っている', ver);

console.log('■ お知らせ');
ok(Array.isArray(news) && news.length >= 1, '★お知らせが1つ以上ある', news && news.length);
ok(news[0] && news[0].v === ver,
   '★★★いちばん上のお知らせと、いま動いている版が同じ' +
   '（ここがずれると、直したのに赤い点が出ない）', [ver, news[0] && news[0].v]);

const seen = {};
news.forEach((n, i) => {
  ok(!!n.v && !!n.d, '　 ' + (n.v || '?') + ' に、版と日付がある');
  ok(Array.isArray(n.items) && n.items.length >= 1, '　 ' + n.v + ' に、中身が1つ以上ある');
  ok(!seen[n.v], '　 ' + n.v + ' が、二重に並んでいない');
  seen[n.v] = 1;
});

console.log('■ 乗務員の方に分かる言葉で書く');
/*
 * ★中の作りの言葉は、お知らせに出しません。
 *   読むのは乗務員の方で、プログラムの話は関わりがありません。
 */
const NG = ['RLS', 'SQL', 'カラム', 'テーブル', 'デプロイ', 'コミット', 'リポジトリ',
            'API', 'JSON', 'localStorage', 'Supabase', 'Vercel', 'GitHub',
            'バグ', 'リファクタ', '関数', '変数'];
news.forEach(n => (n.items || []).forEach(x => {
  const hit = NG.filter(w => String(x).indexOf(w) !== -1);
  ok(hit.length === 0, '　 中の作りの言葉が入っていない：' + String(x).slice(0, 24) + '…', hit);
}));

console.log('■ 画面に出す場所ができている');
const idx = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
ok(idx.indexOf('id="ver"') !== -1, '★題のとなりに、版を出す場所がある');
ok(idx.indexOf('data-t="news"') !== -1, '★お知らせのタブがある');
ok(idx.indexOf('news.js') !== -1, '　 お知らせの中身を読み込んでいる');
/* ★並びを入れ替えました（ご指示・2026/11/25「まず、お知らせが1番上」） */
ok(app.indexOf('paneNews() + paneSays()') !== -1, '★お知らせのタブを押すと、中身が出る');
ok(app.indexOf('newsSeen()') !== -1, '　 読んだら、赤い点が消える');

console.log('■ 読み込むだけで、画面をいじらない');
{
  /*
   * ★なぜ要るか（2026/11/10・同じ失敗を2回しました）
   *   画面を触る命令を、ファイルのいちばん外側に置いたせいで、
   *   画面の無いところ（検査）で丸ごと落ちました。
   *   1つの飾りのために、ほかの検査まで止まるのは割に合いません。
   *
   *   ここでは「からっぽの画面」を渡して、読み込むだけで
   *   落ちないことを見ます。中身の無い画面でも、
   *   ボタンを待つところまでは通れるはず、という線引きです。
   */
  const stub = () => {
    const el = { textContent:'', innerHTML:'', value:'', hidden:false, style:{},
                 className:'', dataset:{}, classList:{ toggle(){}, add(){}, remove(){} },
                 setAttribute(){}, getAttribute(){ return null; }, addEventListener(){},
                 appendChild(){}, insertBefore(){}, querySelector(){ return null; },
                 querySelectorAll(){ return []; }, closest(){ return null; } };
    const doc = { readyState:'complete', body: el, head: el,
                  addEventListener(){}, createElement(){ return stubEl(); },
                  getElementById(){ return null; },
                  querySelector(){ return null; }, querySelectorAll(){ return []; },
                  createRange(){ return { selectNodeContents(){} }; } };
    function stubEl(){ return Object.assign({}, el); }
    const win = { addEventListener(){}, matchMedia(){ return { matches:false }; },
                  getSelection(){ return { removeAllRanges(){}, addRange(){} }; },
                  open(){}, localStorage:{ getItem(){ return null; }, setItem(){} },
                  supabase:{ createClient(){ return { auth:{ getSession: async()=>({data:{}}) } }; } },
                  SUPABASE_URL:'https://x.example', SUPABASE_ANON_KEY:'k' };
    return { document: doc, window: win, localStorage: win.localStorage,
             navigator: { geolocation: null }, location: { href:'', pathname:'/' },
             fetch: async () => ({ ok:false, json: async()=>({}) }),
             setInterval(){}, setTimeout(){}, requestAnimationFrame(){},
             console: { log(){}, error(){}, warn(){} } };
  };
  ['news.js', 'shared.js', 'app.js'].forEach(function (f) {
    const code = fs.readFileSync(path.join(W, f), 'utf8');
    const box = stub();
    box.globalThis = box;
    vm.createContext(box);
    let err = '';
    try { vm.runInContext(code, box); } catch (e) { err = (e && e.message) || String(e); }
    ok(!err, '★★★' + f + ' は、からっぽの画面でも読み込める', err);
  });
}

console.log('■ ひとこと（ご指示・2026/11/11）／描いていた顔は やめた（2026/11/16）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「ポジティブセリフ100通り／ポジティブ顔100通り
   *       ネガティブセリフ100通り／ネガティブ顔100通り
   *       にできませんか？」
   *   顔も、ひとことに合わせて しかめ顔／笑い顔 に分かれます。
   */
  const code = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const a = code.indexOf('/* ------------------------------------------------------------\n *  ひとこと（ふきだし）');
  const b = code.indexOf('/* ------------------------------------------------------------\n *  ふきだしの字の大きさ');
  /* ★描いていた顔（目×口の100通り）は、まるごと やめました
       （ご指摘・2026/11/16「顔はもう使ってないのに、どうして載せてるのですか？」）。
     2026/11/14 から、顔は まーく様からいただいた絵です。 */
  t(!/FACE_BAD_EYES|FACE_GOOD_EYES|function faceSvg/.test(code),
    '★★★もう使っていない「描く顔」は、1行も残っていない');
  t(a !== -1 && b > a, '★ひとことの中身が、ちゃんと見つかる');
  if (a !== -1 && b > a) {
    const box = { console: { log: function(){} } };
    vm.createContext(box);
    vm.runInContext(code.slice(a, b) + `
      globalThis.OUT = { sb:SAY_BAD.length, sg:SAY_GOOD.length };`, box);
    const o = box.OUT;
    /* ★ひとことは、まーく様がお決めになったものに入れ替えました
         （ご指示・2026/11/14「ふきだしのセリフを以下にしてください」）。
       数は決め打ちにしません。画面から いくつでも足せるためです。
       ただし「交互に出す」ので、両方とも空でないこと・
       数がそろっていることだけは、必ず確かめます。 */
    t(o.sb >= 5 && o.sg >= 5, '★★★ひとことが、どちらも5つ以上ある', [o.sb, o.sg]);
    /* ★数はそろえません（まーく様のお言葉のほうを大事にします）。
         片方が極端に少ないと、すぐ同じものが戻るので、そこだけ見ます。 */
    t(o.sb <= o.sg * 2 && o.sg <= o.sb * 2,
      '★★★ぼやきとほめ、どちらかに かたよりすぎていない', [o.sb, o.sg]);
  }
  /* 顔は、ひとことの気分に合わせて変える */
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  /*
   * ★顔は、まーく様からいただいた絵にしました（ご指示・2026/11/14）
   *     「ふきだしの顔は、さっきお渡しした画像を小さくして載せてください」
   *   気分（ぼやき／ほめ）は、ふきだしのふちと顔のまわりの光で分けます。
   *   描いていた顔（faceSvg）は、一覧の画面で使うので残してあります。
   */
  const css2 = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ★2026/11/22：顔は4人になりました。出るたびに でたらめに1人選び、
       だれなのか分かるように、名前も重ねます。 */
  t(/<img class="face kiraface" src="' \+ sayFaceSrc\(fc\.k, true\)/.test(sh),
    '★★★顔は、いただいた絵になっている');
  t(/function sayFaceSrc\(k, small\)/.test(sh) && /faceDir_\(\) \+ 'img\/'/.test(sh),
    '　 下見用のページからでも、絵が出る');
  t(/const FACES = \[/.test(sh) && /k: 'dai'/.test(sh) && /k: 'shun'/.test(sh)
    && /k: 'jin'/.test(sh) && /k: 'ana'/.test(sh), '★★★顔は4人ぶん');
  t(/function facePick\(\)/.test(sh) && /facePick\(\)/.test(sh),
    '★★★出るたびに、でたらめに1人選ぶ');
  t(/\.facen\{textContent|querySelector\('\.facen'\)\.textContent = fc\.n/.test(sh),
    '★★★だれなのか、名前を出す');
  t(/\.saymount \.facen\{/.test(css2), '　 その見た目もある');
  ['ダイスケ', 'シュン', 'ジンキチ', 'アナル'].forEach(function (n){
    t(sh.indexOf("n: '" + n + "'") !== -1, '　 ' + n + ' が入っている');
  });
  t(/fx: 'あっとございまぁーす！'/.test(sh) && /fx: 'いい人生でした･･･！'/.test(sh)
    && /fx: 'やんね？やんね？'/.test(sh),
    '★★★ふわっと出る字は、その人の言い方');
  t(/'<div class="bubble' \+ \(say\.good \? ' good' : ''\)/.test(sh),
    '★★★ひとことの気分（ぼやき／ほめ）で、ふきだしを切りかえている');
  t(/:has\(\.bubble\.good\) \.kiraface/.test(css2),
    '　 顔のまわりの光も、気分で変える');
  t(!/function faceSvg/.test(sh), '★★★描いていた顔は、もう作らない');
  /* 「できれば、はははのトランジションもあると嬉しいです」 */
  /* ★2026/11/22：ふわっと出る字は残し、言葉をその人のものに変えました。
       言葉が長くなったので、1行まるごとで出します。 */
  t(/<span class="hahafx"[^>]*><i><\/i><\/span>/.test(sh)
    && /querySelector\('\.hahafx i'\)\.textContent = fc\.fx/.test(sh),
    '★★★ひとことが変わると、ふわっと字が出る');
  t(/@keyframes hahafx\{/.test(css2) && /animation:hahafx /.test(css2),
    '★★★その「ははは」が、ふわっと上がる');
  t(/prefers-reduced-motion:reduce\)\{\.hahafx\{display:none\}\}/.test(css2),
    '　 動きを減らす設定の方には、出さない');
}

console.log('■ 顔とひとことの一覧（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「セリフと顔の各パターンの一覧を
   *       別ファイルか何かで見られる形にしてもらえますか」
   *   /say で開ける紙を作ってあります。
   *   ★中身は web/shared.js の写しです。ずれると意味が無いので、
   *     ここで「ぴたり同じ」ことを押さえます。
   */
  const html = path.join(W, 'say.html');
  t(fs.existsSync(html), '★★★一覧のページがある（/say）');
  const faces = path.join(W, 'shared-faces.js');
  t(fs.existsSync(faces), '★★★一覧が読む、ひとことの紙がある');
  if (fs.existsSync(faces)) {
    const src = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
    const cut = fs.readFileSync(faces, 'utf8');
    const a2 = src.indexOf('/* ------------------------------------------------------------\n *  ひとこと（ふきだし）');
    const b2 = src.indexOf('/* ------------------------------------------------------------\n *  ふきだしの字の大きさ');
    const want = src.slice(a2, b2).replace(/\s+$/, '');
    t(cut.indexOf(want) !== -1,
      '★★★一覧の中身は、本体（shared.js）とぴたり同じ' +
      '（ずれたら tools/build_faces.py を走らせ直す）');
    const box2 = { console: { log: function(){} } };
    vm.createContext(box2);
    let err = null;
    try { vm.runInContext(cut, box2); } catch (e) { err = (e && e.message) || String(e); }
    t(!err, '★★★一覧の紙だけで、ちゃんと読み込める（台帳につながなくても動く）', err);
  }
  if (fs.existsSync(html)) {
    const h = fs.readFileSync(html, 'utf8');
    t(/shared-faces\.js/.test(h), '　 一覧は、その紙を読んでいる');
    t(!/supabase/i.test(h), '　 台帳にはつながない（見るだけの紙）');
  }
  {
    /* お知らせの画面から、一覧へ行けること（URLを覚えなくてよいように） */
    const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
    t(/href="\/say"/.test(app), '★★★【お知らせ】から、一覧を開けるようにしてある');
  }
}

console.log('■ 続けて同じ顔・同じセリフは出ない（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「ランダム表示ですが、顔、セリフ両方とも、
   *       続けて同じものが出てこないようにしてください」
   *   pick() を何百回も回して、1回でも「2回続けて同じ」が出たら こけます。
   */
  const code = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const a = code.indexOf('/* ------------------------------------------------------------\n *  ひとこと（ふきだし）');
  const b = code.indexOf('/* ------------------------------------------------------------\n *  ふきだしの字の大きさ');
  if (a !== -1 && b > a) {
    const box = { console: { log: function(){} } };
    vm.createContext(box);
    vm.runInContext(code.slice(a, b) + `
      globalThis.OUT = (function(){
        var bad = 0, seen = {}, arrs = [SAY_BAD, SAY_GOOD, KIRA_NAMES];
        for (var k = 0; k < arrs.length; k++) {
          var prev = null, kinds = {};
          for (var i = 0; i < 2500; i++) {
            var v = pick(arrs[k]);
            if (v === prev) bad++;
            prev = v; kinds[v] = 1;
          }
          seen[k] = Object.keys(kinds).length;
        }
        return { bad: bad, kinds: seen, kira: KIRA_NAMES.length };
      })();`, box);
    const o = box.OUT;
    t(o.bad === 0, '★★★2回続けて同じものは、1度も出ない', o.bad);
    t(o.kinds[0] >= 5 && o.kinds[1] >= 5,
      '　 ひとことも、ぜんぶ出てくる', [o.kinds[0], o.kinds[1]]);
    t(o.kinds[2] === 6 && o.kira === 6, '　 キラの名前は6人ぶん', o.kira);
  } else {
    t(false, '★ひとことの中身が見つからない');
  }
}

console.log('■ 0〜6時までが「その夜の続き」（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「0時～11時ではなく、0時～06時に入力した時刻としてください」
   *   6:00 までは翌日（24時以降）あつかい。6時すぎは そのまま朝の時刻。
   *   ここが web と GAS でずれると、同じ乗車が二重に入ります。
   */
  const code = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const a = code.indexOf('function parseT');
  const b = code.indexOf('/* 時間単価');
  t(a !== -1 && b > a, '★時刻を読むところが見つかる');
  if (a !== -1 && b > a) {
    const box = { console: { log: function(){} } };
    vm.createContext(box);
    vm.runInContext(code.slice(a, b) + `
      globalThis.P = { a: parseT('1:30'), b: parseT('600'), c: parseT('630'),
                       d: parseT('2530'), e: parseT('1130'), f: parseT('3020') };`, box);
    const P = box.P;
    t(P.a === 25.5,  '★★★1:30 → 25:30（その夜の続き）', P.a);
    t(P.b === 30,    '★★★6:00 → 30:00（まだ その夜）', P.b);
    t(P.c === 6.5,   '★★★6:30 → 6:30（もう朝あつかい）', P.c);
    t(P.e === 11.5,  '★★★11:30 → 11:30（24時以降にしない）', P.e);
    t(P.d === 25.5,  '　 25:30 は そのまま', P.d);
    t(P.f === 30 + 20 / 60, '　 30:20 の書き方も入る', P.f);
  }

  /* GAS側（スプシ→台帳）も、同じ数え方になっているか */
  const up = fs.readFileSync(path.join(G, '005-Updater.gs'), 'utf8');
  t(/if \(dep <= 6\) dep \+= 24;/.test(up),
    '★★★スプシ→台帳も「0〜6時」で数えている');
  t(!/if \(dep < 12\) dep \+= 24;/.test(up),
    '　 古い「0〜11時」の数え方は残っていない');
}

console.log('■ 入れる欄のタブ（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「待ち時間や乗車時間は100分まで追加してください」
   *     「種類に、途中乗り、も追加してください」
   */
  const code = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const a = code.indexOf("const METHODS =");
  const b = code.indexOf("/** 書き方のゆれを");
  t(a !== -1 && b > a, '★タブの中身が見つかる');
  if (a !== -1 && b > a) {
    const box = { console: { log: function(){} } };
    vm.createContext(box);
    vm.runInContext(code.slice(a, b) + `
      globalThis.C = { chips: MIN_CHIPS, all: MIN_ALL,
                       m: METHOD_CHIPS, names: METHOD_CHIP_NAMES, ms: METHODS,
                       n: NOTE_CHIPS, way: WAY_NAMES, spot: SPOT_NAMES };`, box);
    const C = box.C;
    /* ★タグが多すぎると「嫌に見えてくる」とのご指示（2026/11/12）。
       0〜60分の13個までにして、2行に収めます。 */
    t(Math.max.apply(null, C.chips) === 95, '★★★分のタグは95分まで', Math.max.apply(null, C.chips));
    /* ★10個ずつの ます目で2段。45までが1段目、50〜95が2段目
         （ご指示・2026/11/12）。 */
    t(C.chips.length === 20, '★★★0〜95分の20個（45までが1段目）', C.chips.length);
    t(Math.max.apply(null, C.all) === 100,   '★★★欄を押したときの候補も100分まで', Math.max.apply(null, C.all));
    /* ★「途中乗り」「ホテル」は、取り方ではなく **場所・状況**です
         （ご指摘・2026/12/08「獲得経路と場所・状況を分ける」）。
       「ホテル前でUber配車」と「ホテルの列から乗車」は別の営業なので、
       取り方の欄に入れてしまうと、その違いが記録に残せません。
       札は「そのほか」へ移しました（むかしの記録は、そのまま読めます）。 */
    t(C.m.indexOf('途中乗り') === -1 && C.m.indexOf('ホテル') === -1,
      '★★★種類のタブは「取り方」だけ（場所・状況は入れない）', C.m.join('/'));
    t(C.n.indexOf('途中乗り') !== -1 && C.n.indexOf('ホテル') !== -1,
      '★★★場所・状況の札は「そのほか」にある', C.n.join('/'));
    t(C.m.indexOf('流し') === -1,            '　 「流し」は出していない（ご指示）');
    /* ★S.Ride は Uber のすぐ右（ご指示・2026/11/12）。
       並び順まで押さえないと、足したつもりで別の場所に出ます。 */
    t(C.m.indexOf('S.Ride') === C.m.indexOf('Uber') + 1,
      '★★★種類のタブ「S.Ride」が Uber のすぐ右にある', C.m.join('/'));
    t(C.m.indexOf('付け待ち') === -1,        '★★★「付け待ち」は出していない（ご指示）', C.m.join('/'));
    /* ★「乗り場」も外しました（ご質問・2026/11/16
         「乗車種類の、乗り場タブというのは必要なのでしょうか
           必要ないならけしてください」）。
       付け待ちで乗せたことは「待ち」の分数で分かるためです。 */
    t(C.m.indexOf('乗り場') === -1, '★★★「乗り場」も、選べる種類から外した', C.m.join('/'));
    t(/const METHODS = \[[^\]]*\]/.test(app) &&
      !/const METHODS = \[[^\]]*'乗り場'/.test(app),
      '　 もとの一覧からも外れている');
    t(C.m.length === C.names.length,
      '★★★タブに並べた名前が、ぜんぶ METHODS にある（書きまちがいなし）',
      C.names.filter(function(x){ return C.ms.indexOf(x) === -1; }).join('/') || 'ぜんぶある');
  }
}

console.log('■ からっぽのときの言い方（ご指示・2026/11/11）');
{
  const code = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(code.indexOf('該当データがありません') !== -1, '★★★「該当データがありません」と出す');
  t(code.indexOf('まず1回ぶん入れてみる') === -1, '　 古い言い方は残っていない');
}

console.log('■ 題の下の一文（ご指示・2026/11/11）');
{
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  t(/id="sub"/.test(html), '★★★名前を入れ替える場所（id="sub"）がある');
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  t(sh.indexOf('ワンメータを乗せたら') !== -1, '★★★ご指示の一文が入っている');
  t(sh.indexOf('function subRoll') !== -1, '　 開くたびに書き換える係がいる');
}

console.log('■ ふきだしは2行ぶんの高さで固定（ご指摘・2026/11/11）');
{
  /*
   * ★まーく様のご指摘（2026/11/11）
   *     「ふきだし、2行の高さで統一してください、高さがズレて、
   *       全体がその度ズレるのがイライラします、顔のサイズも統一してください」
   *   min-height だけだと、1行と2行で高さが変わって、まわりが動きます。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ★高さを決めている書き方を、ひとつ ひとつ 見ます。
       ぜんぶ つなげて見ると、どこか1つに height があるだけで
       通ってしまい、min-height だけの書き方を見逃します
       （実際に見逃しました・2026/11/11）。 */
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「右上のふきだしの枠の高さ幅ですが
   *       TAXI NOTEのフォントの高さに合わせられませんか」
   *   題の大きさは --logo で1か所に決め、ふきだしの高さは
   *   そこから計算します（大きさ × 1.2 ＝ 字の高さ）。
   *   ★高さを題にそろえたので、中身は1行です。
   */
  t(/:root\{--logo:\d/.test(css), '★題の大きさを、1か所で決めている（もとの数）');
  t(/@media\(max-width:640px\)\{:root\{--logo:clamp\(/.test(css),
    '　 細い画面でも、同じ1か所で決めている');
  t(/h1\.dn\{[^}]*font-size:var\(--logo\)/.test(css), '　 題は、その数を使っている');
  const bubs = css.split('.saymount .bubble{').slice(1)
                  .map(function (x) { return x.split('}')[0]; });
  const hs = bubs.filter(function (x) { return /(^|[;\s])height:/.test(x); });
  t(hs.length >= 1, '★ふきだしの高さを決めている所がある', hs.length);
  t(hs.every(function (x) {
      return /[^-]height:calc\(var\(--logo\) \* 1\.2\)/.test(x)
          && /min-height:calc\(var\(--logo\) \* 1\.2\)/.test(x)
          && /max-height:calc\(var\(--logo\) \* 1\.2\)/.test(x); }),
    '★★★ふきだしの高さは、題の字の高さとぴたり同じ（3つそろえて動かない）');
  t(/\.saymount \.bubble \.t\{[^}]*white-space:nowrap/.test(css),
    '★★★中身は1行（高さを題にそろえたので、2行は入らない）');
  const sh2 = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  t(/function sayFit\(mount\)\{|function sayFit\(mount\) \{/.test(sh2),
    '★★★字の大きさを、入る大きさに合わせる係がある');
  t(/\n\s*sayFit\(mount\);/.test(sh2),
    '★★★ひとことを入れ替えたら、ちゃんと呼んでいる（作っただけでは効かない）');
  t(/_sayWidest/.test(sh2),
    '★★★いちばん「太い」ひとことで合わせる（字数が多い＝太い ではない）');
  t(/addEventListener\('resize'/.test(sh2),
    '　 画面の向きを変えたら、測り直す');
  /*
   * ★しくじり（2026/11/11）：字をインターネットから取り寄せる前に測ると、
   *   間に合わせの字で測ってしまい、本物に変わったときに はみ出しました。
   *   実際に、320pxの画面で25通りが切れました。
   */
  t(/document\.fonts\.ready\.then\(refit\)/.test(sh2),
    '★★★字が届いてから、測り直す（届く前に測ると はみ出す）');
  t(/_sayWidest = ''/.test(sh2.slice(sh2.indexOf('const refit'))),
    '　 測り直すときは、いちばん太いひとことも選び直す');
  /* ★2026/11/22：30字を超えるひとことが出てきたので、
       1行で読める大きさに入らないときだけ、2行にします。
       短いひとことは、これまでどおり1行のままです。 */
  t(/\.saymount \.bubble\.two \.t\{[^}]*-webkit-line-clamp:2/.test(css),
    '★★★長いひとことは、2行にして出す');
  t(!/\.saymount \.bubble \.t\{[^}]*-webkit-line-clamp:2/.test(css),
    '★★★短いひとことは、これまでどおり1行のまま');
  t(/bu\.classList\.add\('two'\)/.test(sh2) && /bu\.classList\.remove\('two'\)/.test(sh2),
    '★★★2行にするかどうかは、毎回 決め直す');
  t(/contains\('two'\)\) return;/.test(sh2),
    '★★★2行のときは、幅で測って小さくし直さない');
  const face = css.split('.saymount .face{').slice(1)
                  .map(function (x) { return x.split('}')[0]; }).join(';');
  t(/width:\d+px/.test(face) && /height:\d+px/.test(face),
    '★★★顔の大きさが決め打ちになっている');
}

console.log('■ 営業日の欄が、わくからはみ出さない（ご指摘・2026/11/11）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(/\.f\{[^}]*min-width:0/.test(css), '★★★欄のわくが、中身に押し広げられない');
  t(/input\[type=date\]\{[^}]*max-width:100%/.test(css), '★★★日付の欄が、わくに収まる');
  t(/\.f\.fdate\{grid-column:1 \/ -1\}/.test(css), '★★★細い画面では、営業日を横1列ぜんぶ使う');
  t(/class="f w2 fdate"/.test(app), '　 営業日の欄に、その目じるしが付いている');
}


console.log('■ ふきだしは ぼやき→ありがとう の交互（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「ネガティブばかりだと、嫌な気分になるので
   *       ポジティブワード(乗車して良かった言葉)も
   *       ランダムで100通り作ってください
   *       ネガティブ→ポジティブ→ネガティブ→ポジティブ…と、
   *       連続するようにしてください」
   */
  const code = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const a = code.indexOf('/* ------------------------------------------------------------\n *  ひとこと（ふきだし）');
  const b = code.indexOf('/* ------------------------------------------------------------\n *  ふきだしの字の大きさ');
  t(a !== -1 && b > a, '★ひとことの中身が見つかる');
  if (a !== -1 && b > a) {
    const box = { console: { log: function(){} } };
    vm.createContext(box);
    vm.runInContext(code.slice(a, b) + `
      globalThis.S = (function(){
        var seq = [], badSeen = {}, goodSeen = {};
        for (var i = 0; i < 400; i++) {
          var v = sayNext();
          seq.push(v.good ? 'G' : 'B');
          (v.good ? goodSeen : badSeen)[v.t] = 1;
        }
        var okAlt = true;
        for (var j = 1; j < seq.length; j++) if (seq[j] === seq[j-1]) okAlt = false;
        return { bad: SAY_BAD.length, good: SAY_GOOD.length, alt: okAlt,
                 first: seq[0], kindsB: Object.keys(badSeen).length,
                 kindsG: Object.keys(goodSeen).length,
                 dup: SAY_BAD.filter(function(x){ return SAY_GOOD.indexOf(x) !== -1; }).length,
                 maxlen: Math.max.apply(null, SAY_BAD.concat(SAY_GOOD).map(function(x){ return x.length; })),
                 sameLen: SAY_BAD.concat(SAY_GOOD).length -
                          Object.keys(SAY_BAD.concat(SAY_GOOD).reduce(function(o,x){o[x]=1;return o;},{})).length };
      })();`, box);
    const S = box.S;
    t(S.good >= 5, '★★★ほめのひとことがある', S.good);
    t(S.bad <= S.good * 2 && S.good <= S.bad * 2,
      '★★★ぼやきとほめ、どちらかに かたよりすぎていない', [S.bad, S.good]);
    t(S.alt === true, '★★★かならず「ぼやき→ありがとう」の交互になる');
    t(S.first === 'B', '　 はじめは ぼやきから', S.first);
    t(S.dup === 0, '　 同じ文が、両方に入っていない', S.dup);
    /*
     * ★ふきだしの高さを題にそろえたので、中身は1行です（2026/11/11）。
     *   長いひとことは、1行に入りません。12字までにそろえてあります。
     */
    /* ★2026/11/22 に 34字までへ。まーく様が足されたひとことに
         30字を超えるものが出てきたためです。
         長いひとことは、ふきだしが2行になって出ます。
         9px より小さくはしません（暗い車内で読めなくなるため）。
         どの幅でも切れないことは、画面を測って確かめています。 */
    t(S.maxlen <= 34, '★★★ひとことは34字まで（2行にして読める最大）', S.maxlen);
    t(S.sameLen === 0, '　 同じ文が、同じ側にも入っていない', S.sameLen);
    t(S.kindsB >= S.bad && S.kindsG >= S.good,
      '　 どちらも、ちゃんと散らばる', [S.kindsB, S.kindsG]);
  }
}

console.log('■ 字は真っ白（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「webサイトの文字は全て真っ白文字にしてください、
   *       まだ視認性が悪いです
   *       ただし、選択前のタグであれば、ちょい薄グレーで良いです」
   *   暗い車内で、走りながら読むものです。うすい灰色は読めません。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const root = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));
  const v = n => { const m = root.match(new RegExp('--' + n + ':\\s*(#[0-9A-Fa-f]{3,8})')); return (m ? m[1] : '').toUpperCase(); };
  t(v('paper') === '#FFFFFF', '★★★ふつうの字が、真っ白', v('paper'));
  t(v('muted') === '#FFFFFF', '★★★そえ字も、真っ白（ここが灰色だと読めない）', v('muted'));
  t(/--chipoff:/.test(root), '★まだ押していないタグ用の色がある');
  t(/\.chip\{[^}]*color:var\(--chipoff\)/.test(css), '★★★押していないタグだけ、ちょい薄グレー');
  t(/nav button\{[^}]*color:var\(--chipoff\)/.test(css), '　 選んでいない見出しのタブも、同じ扱い');
}

console.log('■ 題の下の一文は、スマホで1行（ご指示・2026/11/11）');
{
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  /* ★2026/11/11 ご指示：「誰かが、のままでも1行でしたので ここはそのままで良いです」
       「○○くんがキラです → 〝○○くん〟がキラです」
   *   ★2026/11/13 のご指示で「キラ」に戻りました。
       「○○くんの変更回数は1日1回にしてください」 */
  t(sh.indexOf('誰かがワンメータを乗せたら') !== -1, '★「誰かが」のまま');
  t(/〝' \+ kiraToday\(\) \+ '〟がキラです/.test(sh),
    '★★★名前を〝 〟ではさんでいる');
  t(sh.indexOf('function kiraToday') !== -1, '★★★名前は、その日いちど決めたら変わらない');
  t(/KIRA_KEY/.test(sh) && /localStorage/.test(sh.slice(sh.indexOf('function kiraToday'))),
    '　 その日ぶんを、端末に覚えている');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/\.sub\{[^}]*font-size:clamp\(/.test(css),
    '★★★画面が細いほど字を小さくして、1行に収める');
}

console.log('■ 記録の入口（ご指示・2026/11/11）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(app.indexOf('<h2>新規の記録</h2>') !== -1, '★★★見出しが「新規の記録」になっている');
  t(app.indexOf('<h2>1回ぶんを残す</h2>') === -1, '　 古い見出しは残っていない');
  t(/NOTE_CHIPS = \[[^\]]*行先：/.test(app), '★★★「他」のタブに「行先：」がある');
  t(/：\$\/\.test\(val\)/.test(app), '★★★「：」で終わるタグは、続きを打てる（入れ替えない）');
  t(app.indexOf('function mapUrl') !== -1, '★★★場所を地図で開く係がある');
  t(app.indexOf('google.com/maps/search') !== -1, '　 Googleマップの住所を組み立てている');
  t(app.indexOf('placeLink(canonPlace(r.place))') !== -1, '★★★一覧の場所を押すと、地図へ飛ぶ');
  t(app.indexOf('PLACE_OK_KEY') !== -1, '★★★「同じ名前なら同じ場所」の印がある');
}

console.log('■ フィードバックと、イベントの出し直し（ご指示・2026/11/11）');
{
  const app  = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  t(/data-t="fb"/.test(html), '★★★【フィードバック】の入口がある');
  t(app.indexOf('function paneFb') !== -1, '　 その中身もある');
  t(/fb:paneFb/.test(app), '★★★押したら、ちゃんとそこが開く');
  t(app.indexOf("db.from('feedback')") !== -1, '★★★書いたものが、台帳にたまる');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'schema.sql'), 'utf8');
  t(/create table if not exists public\.feedback/.test(sql), '★★★置き場の作り方が書いてある');
  t(/feedback_select[\s\S]{0,200}is_admin\(\)/.test(sql),
    '★★★読めるのは、自分のぶんと まーく様だけ');
  const adm = fs.readFileSync(path.join(W, 'admin.js'), 'utf8');
  t(adm.indexOf('async function loadFb') !== -1, '★★★管理の画面で、フィードバックが読める');

  t(app.indexOf('evAgain') !== -1,
    '★★★「今日はもう表示しない」にしても、イベントを出し直せる');
}


console.log('■ 下見用のページ（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「変更前に、僕に最終確認をとる形にして、
   *       プレビュー用ページの作成も作るようにしてください」
   *   ★本番と見分けがつかないと事故のもとなので、
   *     いちばん上に赤い帯が出ることを押さえます。
   */
  const dir = path.join(W, 'preview');
  t(fs.existsSync(dir), '★★★下見用のページがある');
  if (fs.existsSync(dir)) {
    ['index.html','app.js','shared.js','style.css','news.js','config.js']
      .forEach(function (f) {
        t(fs.existsSync(path.join(dir, f)), '　 ' + f + ' がそろっている');
      });
    const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    t(/pvbar/.test(h) && /下見用/.test(h), '★★★「下見用」と、はっきり出る');
    t(/<title>TA卍I NOTE（下見）<\/title>/.test(h), '　 題でも見分けられる');
    const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/\.pvbar\{/.test(css), '　 その帯の見た目も入っている');
  }
  /* 見本の字（まだ入れていない欄）も、読める明るさにする */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/::placeholder\{color:var\(--chipoff\)/.test(css),
    '★★★入れる前の見本の字も、読める明るさ');
}


console.log('■ 分からない欄は「不明」（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「また、不明点は抜かしてもよい。」
   *     「空白部分は「不明」扱いにしてください」
   *
   *   ★いちばん怖いのは「不明」を 0 として数えることです。
   *     待ち0分（即乗せ）と、待ち時間が分からない、は別もの。
   *     0として数えると、平均も時間単価も下がって、嘘の数字になります。
   */
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const a = sh.indexOf('const UNK');
  const b = sh.indexOf('function bizToday');
  t(a !== -1 && b > a, '★「不明」のあつかいが見つかる');
  if (a !== -1 && b > a) {
    const box = { console: { log: function(){} } };
    vm.createContext(box);
    vm.runInContext(
      'const pad=n=>String(n).padStart(2,"0");' +
      'const yen=n=>"¥"+Math.round(n).toLocaleString("ja-JP");' +
      'const fmtT=d=>{const h=Math.floor(d+1e-9);let m=Math.round((d-h)*60);' +
      'return pad(m===60?h+1:h)+":"+pad(m===60?0:m);};' +
      sh.slice(a, b) + `
      globalThis.U = {
        zero:  rate({ fare: 1000, wait: 0,    ride: 10 }),
        unkW:  rate({ fare: 1000, wait: null, ride: 10 }),
        unkF:  rate({ fare: null, wait: 5,    ride: 10 }),
        t:     [showT(null), showT(25.5)],
        m:     [showMin(null), showMin(0)],
        y:     [showYen(null), showYen(0)],
        txt:   [showTxt(''), showTxt('新地7')],
        has:   [hasDep({dep:null}), hasDep({dep:0}), hasFare({fare:null}), hasFare({fare:0})]
      };`, box);
    const U = box.U;
    t(U.zero === 6000, '★待ち0分は、ちゃんと数える（6000円/h）', U.zero);
    t(U.unkW === 0, '★★★待ちが不明なら、時間単価は出さない（0扱いにしない）', U.unkW);
    t(U.unkF === 0, '★★★金額が不明でも、時間単価は出さない', U.unkF);
    t(U.t[0] === '不明' && U.t[1] === '25:30', '★★★時刻の空欄は「不明」と出る', U.t);
    t(U.m[0] === '不明' && U.m[1] === '0分', '★★★0分と「不明」は、別のものとして出る', U.m);
    t(U.y[0] === '不明' && U.y[1] === '¥0', '★★★0円と「不明」も、別のものとして出る', U.y);
    t(U.txt[0] === '不明' && U.txt[1] === '新地7', '　 場所の空欄も「不明」', U.txt);
    t(U.has[0] === false && U.has[1] === true, '　 時刻0時は、ちゃんと数に入る', U.has);
    t(U.has[2] === false && U.has[3] === true, '　 0円も、ちゃんと数に入る', U.has);
  }

  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(app.indexOf('function numOrUnk') !== -1, '★★★空っぽの欄は、0ではなく「不明」で保存する');
  t(/wait_min: numOrUnk\(/.test(app), '　 待ち時間も、同じあつかい');
  /* ★乗車時間は、入力欄をなくしました（ご指示・2026/11/12）。
       次の1本の「つけ待ちを始めた時刻」から、自動で割り出します。 */
  t(/ride_min: null/.test(app), '★★★乗車時間は、入れさせない（自動で出す）');
  t(/function autoRide\(/.test(app), '★★★次の1本から、自動で割り出す係がある');
  t(/m >= 0 && m <= 180/.test(app), '　 ありえない長さは「不明」にする');
  t(/const F = rs\.filter\(hasFare\)/.test(app),
    '★★★合計・平均は、不明を外して数える');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'schema.sql'), 'utf8');
  t(/alter column fare\s+drop not null/.test(sql),
    '★★★台帳の側も、空っぽを受け取れるようにしてある');
  /* ★台帳のひと手間がまだのあいだも、記録が残せること（止めない） */
  t(/not-null/.test(app) && /fellBack/.test(app),
    '★★★台帳がまだ空欄を受け取れなくても、記録は残せる（走っている最中に止めない）');
  t(/空欄の数値は0として保存されます/.test(app),
    '★★★そのときは、0で入ったと必ず伝える（黙って0にしない）');

  const login = fs.readFileSync(path.join(W, 'login.html'), 'utf8').replace(/<wbr>/g, '');
  t(login.indexOf('不明点は抜かしてもよい') !== -1, '★★★使い方にも、そう書いてある');
  t(login.includes('午前0時から午前6時までは、前夜の続き'),
    '午前0〜6時を前夜の営業日に含めることがわかる');
}

console.log('■ 記録を直せるのは、本人と まーく様だけ');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「記録情報は、誤って送信する可能性も考慮して、
   *       本人と管理者だけ再編集できるようにしてください」
   *   ★画面のボタンを隠すだけでは足りません。
   *     台帳の側（RLS）でも止まっていないと、守りになりません。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(/const canEdit = r => r\.user_id === ME\.user\.id \|\| ME\.profile\.is_admin/.test(app),
    '★★★画面で、本人と管理者だけに「直す」を出す');
  t(/canEdit\(r\)\s*\n?\s*\?/.test(app), '　 一覧のボタンが、それを見ている');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'schema.sql'), 'utf8');
  const up = sql.slice(sql.indexOf('create policy rides_update_own'));
  t(/user_id = auth\.uid\(\) or public\.is_admin\(\)/.test(up.slice(0, 400)),
    '★★★台帳の側でも、本人と管理者だけが直せる');
  const del = sql.slice(sql.indexOf('create policy rides_delete_own'));
  t(/user_id = auth\.uid\(\) or public\.is_admin\(\)/.test(del.slice(0, 300)),
    '★★★消すのも、本人と管理者だけ');
}


console.log('■ ヘッダーの組み方（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「TAXI NOTE の下に、v1.0
   *       v1.0の右に、近日中〜
   *       TAXINOTEの右に、ふきだしと顔
   *       こういう形で 不自然に左下の空白を開けないような
   *       作りにしてください」
   *
   *   ★前は、ふきだしが下の段へ回り込み、その左が ぽっかり空いていました。
   *     3段に組み直して、空きを無くします。
   */
  ['index.html', 'admin.html', 'login.html'].forEach(function (f) {
    const h = fs.readFileSync(path.join(W, f), 'utf8');
    const head = h.slice(h.indexOf('<h1'), h.indexOf('<h1') + 700);
    /* ★題の中にあってよいのは「X」を光らせるための印だけです
         （ご指示・2026/11/11）。それを外してから、ほかに札が
         まぎれ込んでいないかを見ます。 */
    const bare = head.replace(/<span class="(xg|l1|l2)">|<\/span>/g, '');
    t(/<h1[^>]*>[^<]*<\/h1>/.test(bare), '★' + f + '：題だけの行になっている');
    t(!/<h1[^>]*>[\s\S]{0,40}class="ver"/.test(h),
      '　 ' + f + '：版（v1.0）は、題の中に入っていない');
    t(/class="subline"/.test(h), '★★★' + f + '：版と一文が、同じ段にある');
  });
  const idx = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  /* ★2026/11/24 のご指示で、上の帯は 題と ≡ だけの低い1行になりました
       （「上部分のv1.0〜メニューまでは全て取り除き…Googleスクリプトと
         同様くらいの高さに」）。版は、ページの一番下へ移しました。 */
  /* ★ふきだしは、車の絵の中へ移しました（ご指示・2026/12/04）。
       index.html には もう置いていないので、並びから外します。 */
  const i1 = idx.indexOf('<h1'), i2 = idx.indexOf('class="topline"'),
        i4 = idx.indexOf('class="footver"');
  t(i1 !== -1 && i2 > i1 && i4 > i2,
    '★★★並びは 題 → 一番上の一文 …… 版 の順', [i1, i2, i4]);
  t(idx.indexOf('class="copy"') < i4, '★★★版は、©のすぐ下にある');
  t(!/class="hver"/.test(idx), '★★★題のとなりに、版は出さない');

  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ★題の行は、1行だけの横ならびにしました（ご指摘・2026/11/12
       「スクロールがバグってます」）。高さを変えないためです。
       版・一文・称号は、その下（.hsub）に出しています。 */
  /* ★2026/11/13 から、題の行（.hmain）は 貼り付く行の中の1段目です。
       その下に 版・灰色のブロック・▼ が続きます。 */
  t(/\.hmain\{display:flex/.test(css),
    '★★★題の行は、横ならび（回り込ませない）');
  t(/\.hmain\{[^}]*flex-wrap:nowrap/.test(css),
    '★★★ふきだしと ≡ は、題と同じ行（1行で固定）');
  /*
   * ★まーく様のご指摘（2026/11/11）
   *     「ふきだしって、13文字分くらいは、
   *       ロゴにはみ出さずに入れるんじゃないですか？」
   *   幅を決め打ちしていたので、右に余白が残っていました。
   *   題の右に余っているぶんを、ぜんぶ使います。
   *   ★広さが決まるのは「題の幅」だけ。中の字では変わらないので、
   *     ひとことが入れ替わっても、ふきだしは動きません。
   */
  t(/\.hmain > \.saymount\{[^}]*flex:1 1 auto/.test(css),
    '★★★ふきだしは、余っている幅いっぱいまで広がる');
  /* ★basis を 0 にしています（2026/11/14）。auto のままだと、
       中の字を小さくすると ふきだしも一緒に縮むので、
       「入るまで小さくする」がいつまでも終わりません。 */
  t(/\.saymount \.bubble\{[^}]*flex:1 1 0/.test(css),
    '★★★中のふきだしも、伸びる形になっている');
  t(!/\.saymount \.bubble\{[^}]*[^-]width:\d+px/.test(css),
    '★★★幅の決め打ちは、どこにも残っていない');
  t(/\.hsub > \.subline[^{]*\{[^}]*display:flex/.test(css),
    '★★★版と一文は、題の行の下');
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「サブタイトル(近日中～)は、右寄りにしてください」
   *   版（v1.0）は左のまま、一文だけを右へ寄せます。
   */
  t(/\.hsub > \.subline \.sub\{[^}]*margin-left:auto/.test(css),
    '★★★一文（近日中〜）は、右へ寄せる');
  t(/\.hsub > \.subline \.sub\{[^}]*text-align:right/.test(css),
    '　 字そろえも右');
  t(/\.login \.head > \.subline \.sub\{[^}]*margin-left:auto/.test(css),
    '　 ログインの画面も、同じ寄せ方');
  /* ★2026/11/13 の作り直し：称号はロゴ下（1行目）、
       ボタン位置と管理・ログアウトは2行目（.hrow）で同じ列。 */
  t(/\.hrow\{[^}]*flex-wrap:nowrap/.test(css), '　 ボタン位置と管理は、同じ1列に収める');
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「ポンコツ(称号)だけ、左寄せにしてください」
   *   称号は左、ボタンは右。段いっぱいに広げて、左右に振り分けます。
   */
  t(/\.mytitle\{/.test(css), '★★★称号は、ロゴのすぐ下（1行目）に出す');
  t(!/header > \.who\{[^}]*justify-self:end/.test(css),
    '　 右に かためる書き方は残っていない');
  t(/\.hsub > \.hrow > \.whoR\{/.test(css), '　 右がわを まとめる入れものがある');
  {
    const h = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    t(/<b class="mytitle" id="me">/.test(h), '★★★index.html：称号はロゴ下の1行目');
    t(/class="hrow"[\s\S]{0,500}id="out"/.test(h),
      '　 index.html：ログアウトは、ボタン位置と同じ列');
    const h2 = fs.readFileSync(path.join(W, 'admin.html'), 'utf8');
    t(/class="whoR"[\s\S]{0,400}id="out"/.test(h2),
      '　 admin.html：ログアウトは、右がわの入れものの中');
  }
  t(/header > h1[^{]*\{[^}]*white-space:nowrap/.test(css),
    '★★★題は折り返さない（折り返すと、絵との段がずれる）');
  t(/--logo:clamp\(/.test(css),
    '★★★題は、画面の幅に合わせて縮む（決め打ちだと はみ出す）');
  /* ★いちばん細い画面のきまりは、ファイルのいちばん下にあること。
       上に書くと 560px のきまりに上書きされて効きません（実際そうなりました） */
  const i380 = css.lastIndexOf('@media(max-width:380px)');
  const i560 = css.lastIndexOf('@media(max-width:560px)');
  t(i380 > i560,
    '★★★細い画面のきまりは、560pxのきまりより下にある（でないと効かない）', [i380, i560]);
}


console.log('■ 枠の中の字は、ぜんぶ まん中（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「管理者っていう文字が、枠に対して、上じゃありませんか？
   *       枠文字は全て、枠に対して中央位置中央高さで徹底してください」
   *   字は、ふつう「ベースライン」という見えない線にそろうので、
   *   枠の中では上に寄って見えます。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const blk = (css.match(/\.badge, \.mini, \.chip, \.ver, \.btn, \.mtag, nav button, \.kao small\{[^}]*\}/) || [''])[0];
  t(!!blk, '★枠の中の字をまん中にする、きまりがある');
  t(/display:inline-flex/.test(blk),   '★★★枠の中の字を、たて よこ まん中に置いている');
  t(/align-items:center/.test(blk),    '　 たて まん中');
  t(/justify-content:center/.test(blk),'　 よこ まん中');
  t(/line-height:1/.test(blk),
    '★★★行の高さを1にしている（これが無いと、字が下へずれる）');
  ['badge', 'mini', 'ver', 'chip', 'mtag'].forEach(function (k) {
    t(new RegExp('\\.' + k + '\\{[^}]*min-height:\\d+px').test(css),
      '　 ' + k + ' に、つぶれない高さがある');
  });
  t(!/vertical-align:3px/.test(css), '　 古い、ずらして合わせる書き方は残っていない');
}

console.log('■ ならびは 題 → 顔 → ふきだし（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「ロゴ(TAXI NOTE)の右に顔、その横にふきだし
   *       (ふきだしの先っぽは左向きに、もうちょっとわかりやすく)」
   *   ★顔の位置が動かないことが、お約束でした。
   *     顔の場所は「題の幅」だけで決まり、ふきだしが残りを使います。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(!/\.saymount\{flex-direction:row-reverse\}/.test(css),
    '★★★顔を右に置く古い書き方は、残っていない');
  t(/\.saymount\{flex-direction:row\}/.test(css), '★★★顔が先、ふきだしが後ろ');
  t(/\.saymount \.face\{order:1\}/.test(css) && /\.saymount \.bubble\{order:2\}/.test(css),
    '　 ならびを はっきり決めている');
  /* しっぽは左向き。大きさも前より大きく */
  /*
   * ★しっぽは「45度にかたむけた四角」で作ります（2026/11/16・ご指摘
   *     「しっぽと枠はきちんと太さを合わせて、
   *       境目などがないように綺麗にくっつけてください」）。
   *   三角を2つ重ねる作り方だと、
   *   ・ふちの太さが ふきだしと そろわない（ななめのぶん細くなる）
   *   ・ふきだしの左はしが丸いので、まっすぐな三角との間にすき間ができる
   *   の2つで、つなぎ目が見えていました。
   */
  const tail1 = (css.match(/\.saymount \.bubble:before\{content:[^}]*\}/) || [''])[0];
  t(/transform:rotate\(45deg\)/.test(tail1), '★★★しっぽは、かたむけた四角で作る', tail1);
  t(/border-left:1px solid var\(--line\)/.test(tail1)
    && /border-bottom:1px solid var\(--line\)/.test(tail1),
    '★★★ふちの太さは、ふきだしと同じ1px（ふち色も同じもの）');
  t(/background:#17171A/.test(tail1), '★★★中は、ふきだしと同じ色（つなぎ目の線を隠す）');
  t(/\.saymount \.bubble:after\{content:none\}/.test(css),
    '　 三角を2つ重ねる古い作りは、残っていない');
  /* 題の横のふきだしは、角の丸みを小さくして、付け根をまっすぐにそろえます */
  t(/\.saymount \.bubble\{border-radius:5px\}/.test(css),
    '★★★題の横のふきだしは、角の丸みを5pxにする（付け根がまっすぐ収まる）');
  t(/\.saymount \.bubble\.good:before\{border-color:#6E6E7A\}/.test(css),
    '★★★ほめのふきだしでは、しっぽも同じ明るいふち色にする');
  /* ふきだしに overflow:hidden を付けると、しっぽが切り取られる */
  /* ★「書いてある説明」に出てくる字で間違えないよう、説明は先に外します */
  const bub = (css.match(/\.saymount \.bubble\{flex:1 1 auto[^}]*\}/) || [''])[0]
                .replace(/\/\*[\s\S]*?\*\//g, '');
  t(!/overflow:hidden/.test(bub),
    '★★★ふきだしで字を切らない（切ると、しっぽまで消える）', bub.slice(0, 60));
  t(/\.saymount \.bubble \.t\{[^}]*overflow:hidden/.test(css),
    '　 字のはみ出しは、中の字のほうで止めている');
}


console.log('■ 版の番号は、白地に黒字（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「v1.0も、他の文字と同じサイズにして
   *       白背景、黒文字で、差別化してください」
   *
   *   まわりの字は ぜんぶ真っ白です（これも まーく様のご指示）。
   *   同じ真っ白のままだと、版の番号が ただの字にうもれます。
   *   白地に黒字にして、ひと目で見分けられるようにします。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const v = (css.match(/\n\.ver\{[^}]*\}/) || [''])[0];
  t(v !== '', '★版の番号の見た目が見つかる');
  t(/background:#FFFFFF/i.test(v), '★★★白い地になっている', v);
  t(/color:var\(--ink\)/.test(v), '★★★字は黒になっている', v);
  t(!/color:var\(--muted\)/.test(v), '　 前の「真っ白な字」は残っていない', v);
  /* ★大きさは、となりの一文（.sub）と ぴったり同じにします。
       小さいままだと「他の文字と同じサイズ」になりません。 */
  t(/font-size:clamp\(10px,2\.9vw,13px\)/.test(v),
    '★★★大きさは、となりの一文と同じ', v);
  t(!/font-size:11px/.test(v), '　 前の 11px は残っていない', v);
  /* 細い画面でも、一文と同じ大きさで縮むこと（別々に縮むとチグハグになる） */
  t(/\.hsub > \.subline \.sub[\s\S]{0,120}\.ver\{font-size:clamp\(9px,2\.55vw,12\.5px\)\}/.test(css),
    '★★★640px以下でも、一文と同じ大きさ');
  t(/\.hsub > \.subline \.sub[\s\S]{0,120}\.ver\{font-size:clamp\(8\.4px,2\.55vw,12\.5px\)\}/.test(css),
    '★★★380px以下でも、一文と同じ大きさ');
  t(!/\.ver\{padding:1px 5px;font-size:10px/.test(css),
    '　 版だけ小さくする古い書き方は、消えている');
}


console.log('■ 題の「X」が、たまに光る（ご指示・2026/11/11）');
{
  /*
   * ★まーく様のご指示（2026/11/11）
   *     「TAXINOTEのXは、たまに、ランダムに光を入れることは
   *       できますか」
   *
   *   ★いちばん こわいのは「光らせたら、まわりがズレる」ことです。
   *     題の幅が変わると、となりの顔とふきだしの段がずれます。
   *     だから、字の大きさも位置も変えず、光の輪（text-shadow）
   *     だけを一瞬 出します。
   *   ★「たまに」なので、決まった間かくでは光らせません。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');

  ['index.html', 'login.html', path.join('preview', 'index.html')].forEach(function (f) {
    const h = fs.readFileSync(path.join(W, f), 'utf8');
    /* ★2026/11/23：2行の幅をそろえるため、行ごとに札で包みました
         （ご指摘「Iの右の空白が少しだけ気になります」）。
       包んだだけで、字は TAXI NOTE のままです。 */
    /* ★2026/11/24 のご指示で「TAXI NOTE ⇒ TA卍I NOTE」。 */
    t(/<h1 class="dn"><span class="l1">TA<span class="xg">卍<\/span>I<\/span> <span class="l2">NOTE<\/span><\/h1>/.test(h),
      '★★★' + f + '：題は TA卍I NOTE（卍だけに印）');
  });

  t(/h1\.dn \.xg\.on\{animation:xgleam/.test(css), '★★★光らせる動きがある');
  t(/@keyframes xgleam\{/.test(css), '　 その動きの中身も書いてある');
  const kf = (css.match(/@keyframes xgleam\{[\s\S]*?\n\}/) || [''])[0];
  t(/text-shadow:0 0 \d+px/.test(kf), '★★★光るのは、まわりの輪（text-shadow）');
  /* ★大きさ・位置を変えるものが混ざっていないか。
       混ざると、題の幅が変わって、顔とふきだしがずれます。 */
  t(!/font-size|letter-spacing|transform|padding|margin|width/.test(kf),
    '★★★光っても、字の大きさも位置も変わらない', kf.slice(0, 80));
  t(/@media\(prefers-reduced-motion:reduce\)\{[\s\S]{0,120}h1\.dn \.xg\.on\{animation:none\}/.test(css),
    '★★★動きが苦手な方の設定では、光らせない');

  t(/function xGleam\s*\(/.test(sh), '★★★光らせる係が、台帳の中にある');
  t(/boot = function\(\)\{[^}]*xGleam\(\);/.test(sh), '★★★開いたときに、ちゃんと動き出す');
  t(/Math\.random\(\)/.test(sh.slice(sh.indexOf('function xGleam'),
                                    sh.indexOf('function xGleam') + 1200)),
    '★★★待ち時間は、毎回くじ引き（決まった間かくでは光らない）');
  t(/prefers-reduced-motion: reduce/.test(sh),
    '★★★台帳の側でも、動きが苦手な方には光らせない');
  /* 光りっぱなしにならないこと（消す指示があること） */
  t(/classList\.remove\('on'\)/.test(sh), '★★★光ったあと、ちゃんと消える');
  /* 何秒に1回か。短すぎると「たまに」になりません */
  const mn = (sh.match(/XG_MIN_MS = (\d+)/) || [])[1];
  t(mn && +mn >= 5000, '★★★いちばん短い待ちでも5秒以上（「たまに」を守る）', mn);
}



console.log('■ イベントは、何日のぶんかを必ず出す（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「これ、毎回日付を入れてもらえないと、
   *       いつのイベントか分かりません」
   *
   *   ★いちばん こわいのは、ちがう日のぶんを「きょう」と出すことです。
   *     夜中の0時をまわると、営業日（朝6時まわり）とカレンダーの
   *     日付がずれます。実際に、11/12 のぶんを 11/12 の 4:04 に
   *     「きょうのイベント」として出していました。
   *     日付が無いので、見ても どの日のものか分かりません。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(/function evTitle\s*\(/.test(app), '★何日のぶんかを出す係がある');
  t(!/<h2>きょうのイベント/.test(app),
    '★★★日付の無い「きょうのイベント」は、どこにも残っていない');
  t(!/<h2>あすのイベント/.test(app),
    '★★★日付の無い「あすのイベント」も、残っていない');
  /* まん中に出る箱・画面・次の日、3か所とも 題に日付が入ること */
  const uses = (app.match(/<h2>\$\{evTitleHTML\(/g) || []).length;
  t(uses >= 2, '★★★どの題にも、日付が入っている', uses);
  /* ★日付は、いちばん目立たせます（ご指示・2026/11/12） */
  t(/class="evday"/.test(app), '★★★日付に、目立たせる印が付いている');
  const css2 = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/\.evday\{[^}]*font-size:1\.\d+em/.test(css2), '★★★日付は、まわりより大きい字');
  t(/\.evday\{[^}]*color:var\(--kusha\)/.test(css2), '　 色も変えている');
  t(/\.evkyo\{/.test(css2), '　「きょう」も目立つ形になっている');

  /* 中身を、そのまま動かして確かめます */
  const a = app.indexOf('function evTitle'), b = app.indexOf('function evRows');
  t(a !== -1 && b > a, '★係の中身が見つかる');
  if (a !== -1 && b > a) {
    const box = {};
    vm.createContext(box);
    vm.runInContext(
      'const WD=["日","月","火","水","木","金","土"];' +
      'const pad=n=>String(n).padStart(2,"0");' +
      'function fmtD(s){const[y,m,d]=s.split("-").map(Number);' +
      ' return m+"/"+d+"("+WD[new Date(y,m-1,d).getDay()]+")";}' +
      'let _NOW="2026-11-11"; function evNight(){return _NOW;}' +
      /* today() にすり替わっても、ここでは落ちずに
         「evNight を使っているか」の検査のほうで気づけるように */
      'function today(){return "2026-11-30";}' +
      app.slice(a, b), box);
    const T = (d, n) => vm.runInContext(
      'evTitle(' + JSON.stringify({ d: d, list: new Array(n).fill({ s: '19:00' }) }) + ')', box);
    const S = d => vm.runInContext(
      'evStale(' + JSON.stringify({ d: d, list: [] }) + ')', box);

    /* 営業日と同じ日なら「きょう」。日付は、どちらにしても必ず出る */
    t(T('2026-11-11', 4) === 'きょう 11/11(水) のイベント（4件）',
      '★★★きょうのぶんでも、日付が出る', T('2026-11-11', 4));
    /* ちがう日のぶんを出すときは「きょう」と書かない（嘘になる） */
    t(T('2026-11-12', 4) === '11/12(木) のイベント（4件）',
      '★★★ちがう日のぶんは「きょう」と書かない', T('2026-11-12', 4));
    t(T('2026-11-13', 12) === '11/13(金) のイベント（12件）',
      '★★★次の日のぶんも、日付が出る', T('2026-11-13', 12));
    /* 日付が1つも無い形は、作らせない */
    ['2026-11-11', '2026-11-12', '2026-11-13'].forEach(function (d) {
      t(/\d+\/\d+\(.\)/.test(T(d, 1)), '　 ' + d + '：曜日つきの日付が入っている');
    });
    /* 古いまま止まっていたら、黙らない */
    t(S('2026-11-10') !== '', '★★★古いまま止まっていたら、そう書く', S('2026-11-10'));
    t(S('2026-11-11') === '' && S('2026-11-12') === '',
      '　 新しいぶんのときは、よけいなことを書かない');
  }
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/\.evold\{/.test(css), '　 止まっているときの見た目も入っている');
}



console.log('■ 台帳の営業曜日も 16:00 にそろえる（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）：「16:00に変えてください」
   *
   *   ★いちばん こわいのは、スプシと台帳で数え方がずれることです。
   *     帰ってから（たとえば朝10時に）入れた1本が、
   *     スプシでは前の日、台帳では当日、と別の日に入ります。
   *     そうなると、人ごとの売上が静かに狂います。
   *   ★イベントの知らせだけは、別の数え方にしてあります。
   *     昼に見ているときに知りたいのは「今夜」のことだからです。
   */
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');

  t(/function bizToday\(\)[\s\S]{0,80}getHours\(\) - 16/.test(sh),
    '★★★営業曜日は 16:00 で区切る');
  t(!/function today\(\)[\s\S]{0,80}getHours\(\) - 6/.test(sh),
    '　 前の「朝6時で区切る」は、残っていない');
  t(/const today = bizToday;/.test(sh), '　 これまでどおり today() でも呼べる');
  t(/function evNight\(\)[\s\S]{0,80}getHours\(\) - 6/.test(sh),
    '★★★イベント用の「今夜」の数え方は、別に用意してある');

  /* 実際に動かして、時刻ごとに どの日になるかを見ます */
  const box = { console: { log: function(){} }, _Real: Date };
  vm.createContext(box);
  vm.runInContext(
    'const pad=n=>String(n).padStart(2,"0");' +
    'let _H=0;' +
    'class FakeDate{' +
    '  constructor(){ this._d = new _Real(2026,10,12,_H,0,0); }' +
    '  setHours(h){ this._d.setHours(h); }' +
    '  getHours(){ return this._d.getHours(); }' +
    '  getFullYear(){ return this._d.getFullYear(); }' +
    '  getMonth(){ return this._d.getMonth(); }' +
    '  getDate(){ return this._d.getDate(); } }' +
    'var Date = FakeDate;' +
    sh.slice(sh.indexOf('function bizToday'), sh.indexOf('const esc =')), box);
  const at = (h, fn) => { vm.runInContext('_H=' + h + ';', box);
                          return vm.runInContext(fn + '()', box); };

  /* 夜の最中（20時）… その日 */
  t(at(20, 'bizToday') === '2026-11-12', '★★★20時は、その日（11/12）', at(20, 'bizToday'));
  /* 帰ってすぐ（朝6時）… まだ前の日 */
  t(at(6, 'bizToday') === '2026-11-11', '★★★朝6時は、まだ前の日（11/11）', at(6, 'bizToday'));
  /* 昼すぎに入れ直すとき（15時）… ここが変わった所。まだ前の日 */
  t(at(15, 'bizToday') === '2026-11-11',
    '★★★15時も、まだ前の日（11/11）＝ここがスプシとそろった', at(15, 'bizToday'));
  /* 16時ちょうどから、新しい日 */
  t(at(16, 'bizToday') === '2026-11-12', '★★★16時から、新しい日（11/12）', at(16, 'bizToday'));

  /* イベントの「今夜」は、昼のうちに その日に切りかわる */
  t(at(15, 'evNight') === '2026-11-12', '★★★昼の15時に見ても、今夜（11/12）のぶん', at(15, 'evNight'));
  t(at(3,  'evNight') === '2026-11-11', '★★★夜中の3時は、前の晩（11/11）の続き', at(3, 'evNight'));

  /* イベントまわりは、ぜんぶ evNight() を使っていること */
  ['const t = evNight();', "day.d === evNight()", 'day.d < evNight()',
   "localStorage.getItem(EV_KEY) === evNight()", 'localStorage.setItem(EV_KEY, evNight())']
    .forEach(function (x) {
      t(app.indexOf(x) !== -1, '　 イベント：' + x.slice(0, 28));
    });
}



console.log('■ 乗り場と期間でしぼる（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「各乗り場だけをピンポイントで絞る機能」
   *     「1ヶ月おきのレポート機能(期間設定も自由変更可能)」
   *
   *   ★いちばん こわいのは「絞ったまま忘れて、数字を読みちがえる」ことです。
   *     40万円が4万円に見えます。だから、絞っているときは
   *     4つの数のすぐ下に、何で絞っているかを必ず書きます。
   *   ★期の区切りは、スプシのレポートと同じ「16日〜翌月15日」。
   *     ちがう区切りにすると、同じ月なのに数が合わなくなります。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');

  /* ---- 操作するところが、ちゃんとある ---- */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(/data-filt="period"/.test(app), '★★★期間を選ぶところがある');
  t(/data-filt="from"/.test(app) && /data-filt="to"/.test(app),
    '★★★期間は、自分で決めることもできる');
  /* ★2026/12/06：【絞り込みを解除】は、見出しの行の1つだけにしました
       （ご指示「被ってる情報はひとつにまとめる」「ボタンが多すぎ」）。
     たたんでいても押せる所にあるので、中のもう1つは要りません。 */
  t(/id="fClear2"/.test(app), '★★★絞っているときは「絞り込みを解除」が出る');
  t(/\$\{filtOn\(\) \? '<button class="chip warn rst" id="fClear2"/.test(app),
    '　 絞っていないときは出さない（よけいなものを増やさない）');
  t(!/id="fClear"[^2]/.test(app), '　 同じボタンを2つ置いていない');
  t(!/class="fnow"/.test(app), '　 同じ「いま：〜」を2か所に出していない');

  /* ---- 絞り込みは、1か所でまとめて効く ---- */
  const vis = (app.match(/const visible = \(\) => records\.filter\([\s\S]*?\);/) || [''])[0];
  t(/onlyMine/.test(vis),  '★★★人で絞れる', vis.slice(0, 40));
  t(/onlyPlace/.test(vis), '★★★乗り場で絞れる');
  t(/inPeriod/.test(vis),  '★★★期間で絞れる');

  /* ---- 絞っていることが、画面に出る ---- */
  /* ★2026/12/06：見出しの行に出します（たたんでいても見えます）。
       下にもう一度 同じものを出していたので、1つにまとめました。 */
  /* ★「三」でしまう形にしました（ご指示・2026/12/07
       「こういう具体的な設定は『三』などにして省略」）。 */
  const filterSummary = app.match(/<b>≡ 絞り込み<\/b><i>([\s\S]*?)<\/i>/)?.[1] || '';
  t(/filtOn\(\) \? filtNowText\(\) : 'すべての記録'/.test(filterSummary) &&
    filterSummary.includes("split('／')") && filterSummary.includes('esc(part)'),
    '★★★何で絞っているかを、見出しで条件ごとに安全に表示する');
  t(/const filtNowText = \(\) =>/.test(app), '　 その中身を作る係がある');
  /* ★開いたときは、必ず たたんだ状態から始めます（ご指示・2026/12/06）。
       前は「開いたまま」を機械に覚えさせていたので、いちど開くと
       次に開いたときも5つのプルダウンが並んだままでした。 */
  t(/let filtOpen = false;/.test(app), '★★★絞り込みは、はじめは たたんである');
  /* ★探す欄の字が、細い機種で「乗り場をさが」と切れていました
       （ご指摘・2026/12/06）。すぐ左が乗り場のプルダウンなので、
       「探す」だけで通じます。 */
  t(!/placeholder="乗り場を探す/.test(app), '★★★探す欄の字が、途中で切れない');
  t(/id="bestFind"/.test(app) && /placeholder="探す">/.test(app),
    '　 探す欄は「探す」とだけ書く');
  t(!/localStorage\.(get|set)Item\(FILT_OPEN/.test(app),
    '　 「開いたまま」を機械に覚えさせない');

  /* ---- 覚えておく ---- */
  t(/localStorage\.setItem\(FILT_KEY/.test(app), '　 絞った形を、その端末に覚える');

  /* ---- 割合（ショート・ミドル・ロング）・ご指示 2026/11/12 ----
       「集計」はなくして、代わりに割合を出す形にしました。
       期間ごとのまとめは、いちばん上の「過去の記録」で見られます。 */
  t(/function paneRatio\(\)/.test(app), '★★★割合の画面がある');
  t(!/function reportCard\(/.test(app) && !/function paneRank\(/.test(app),
    '★★★「集計」はなくなっている（上の「過去の記録」と同じ中身だったため）');
  const rep = app.slice(app.indexOf('const FARE_SHORT_MAX'), app.indexOf('function paneOut'));
  t(/FARE_SHORT_MAX = 4999/.test(rep) && /FARE_LONG_MIN  = 10000/.test(rep),
    '★★★分け方は、記録用スプレッドシートと同じ');
  t(/if \(isUnk\(v\)\) return '';/.test(rep),
    '★★★金額が「不明」のものは、割合に入れない（0円にしない）');
  t(/o\.unk\+\+/.test(rep), '　 外したぶんが何件かも、ことばで出す');
  /* ★「前の期間と比べる」は外しました（ご指示・2026/11/25
       「前の期間と比べるもいらないので除外」）。
     compareCard の中身は消していないので、戻せます。 */
  t(!/return head \+ rankCard \+ out \+ compareCard\(\);/.test(app),
    '　 【パーセント】では、前の期間と比べない');
  /* ★時間帯と乗り場をつなぐ（ご指示・2026/11/12
       「ロングが出やすい乗り場と時間帯はリンクさせてほしいです
         時間帯別に、どこの乗り場がアツいのかをランキング形式に」） */
  t(/let hourPick = ''/.test(app), '★★★選んだ時間帯を覚える');
  t(/data-hr="' \+ h \+ '"/.test(app), '★★★時間帯の棒を押せる');
  /* ★押すと、まず 詳しい中身が出ます（ご指示・2026/12/08）。
       「その時間だけで並べる」は、その箱の中のボタンです。 */
  t(/hourPop_\(\+v\);/.test(app), '★★★棒を押すと、詳しい中身が出る');
  t(/function hourPop_\(h\)/.test(app), '★★★時間帯の 詳しい中身を作る係がある');
  t(/data-hrpick="' \+ h \+ '">この時間だけで並べる/.test(app),
    '★★★その箱から、その時間だけに絞れる');
  t(/hourPick = \(v === ''\) \? '' : String\(\+v\);/.test(app),
    '★★★押すと、その時間帯になる');
  /* ★「ロングが出やすい乗り場」の表は、ランキングに1つにまとめました
       （ご指示・2026/12/04「被ってる情報はひとつにまとめる」）。
     いま何時台で絞っているかは、ランキングのすぐ下に1行で出ます。 */
  t(/時台<\/b>の記録だけで並べています。/.test(app), '★★★いま何時台で絞っているかを出す');
  t(/全時間に戻す/.test(app), '★★★元に戻す押しどころもある');
  t(/時間帯別 乗り場ランキング/.test(app), '★★★時間帯べつのランキングを、まるごと出す');
  t(/function longRank\(/.test(app), '　 並べる係は1つにまとめてある');
  /* ★乗り場ごとに「何時に着けるのがよいか」（ご指示・2026/11/12
       「乗り場ごとに、何時に着けるのがベストなのかというのも
         導き出せるようにしてください」） */
  t(/function bestTimeCard\(/.test(app), '★★★乗り場ごとの「何時がよいか」を出す係がある');
  /* ★2026/11/17：名前を変えました（ご指示「乗り場別のおすすめ時間帯」） */
  t(/<h2>乗り場別のおすすめ時間帯<\/h2>/.test(app), '★★★その題が出る');
  t(!/この乗り場は、何時がよいか/.test(app), '　 前の名前は、残っていない');
  t(/id="bestPlaceSel"/.test(app), '★★★乗り場を 選べる');
  t(/bestPlace = bps\.value/.test(app), '　 選んだら切り替わる');
  /* ★2026/12/06：注意書きと同じ大きさの字で書いていたので、
       表にまぎれて読み飛ばされていました（ご指摘「どこの乗り場が良いのか、
       パッと見で分かりません」）。一番大きな字で、名前から出します。 */
  t(/<div class="bestbig">/.test(app) && /<b class="bbp">' \+ esc\(pick\)/.test(app),
    '★★★おすすめの乗り場の名前を、一番大きく出す');
  t(/\.bbp\{[^}]*font-size:clamp\(/.test(css),
    '　 細い機種でも はみ出さないよう、幅に合わせて縮める');
  t(/<span class="bbt">' \+ top\.h \+ '時台<\/span>/.test(app), '　 その時間帯も出す');
  /* ★2026/11/22：1ページ立てにしました（ご指示「この3つを一先ず
       主軸にしたサイトにしたい」）。【％】の上の【乗り場別】で行けます。 */
  /* ★【乗り場別】は【パーセント】に1ページでまとめました
       （ご指示・2026/11/25「ロング別と乗り場別はもう1ページに
         まとめてください」）。前の押しどころで来ても、同じ中身が出ます。 */
  t(/function paneBest\(\)\{ return paneRatio\(\); \}/.test(app),
    '★★★【パーセント】に1ページでまとまっている');
  /* ★【パーセント】からは外しました（ご指示・2026/12/04）。
       時間と乗り場の話が3通り並んでいて、被っていたためです。
       「この乗り場は何時」は【記録】に出ています。係は消していません。 */
  t(/function bestTimeCard\(D, noFilt\)\{/.test(app),
    '　 「この乗り場は何時」の係は、残してある');
  t(/best: *paneBest/.test(app), '★★★そのページが、行き先として入っている');
  t(/const R_KINDS = \[/.test(app) && /data-rk=/.test(app),
    '★★★【ロング率】と【乗り場別】を、1回で行き来できる');
  t(/\(tab === 'best'\) \? 'ratio' : tab/.test(app),
    '　 【乗り場別】のときは、押しどころの【％】が光る');
  t(!/leadCard\('ratio'\) \+ topCard/.test(app),
    '★★★【％】の中には、もう出していない（同じものを2か所に置かない）');
  /* ★行き止まりにしません（2026/11/22）。出せる乗り場を、押せる形で並べます。 */
  t(/function bestReady_\(/.test(app), '★★★3件そろっている乗り場を、数えて出す');
  t(/data-bestgo=/.test(app) && /bestPlace = b\.dataset\.bestgo/.test(app),
    '★★★押すと、その乗り場に切り替わる');
  t(/3件そろう乗り場がありません。/.test(app),
    '★★★絞り込みのせいなのか、記録が足りないのかを書き分ける');
  /* ★曜日や期間も、この場で絞り込めます（平日と金土で狙う時間が違うため） */
  /* ★【記録】の画面では出しません（すぐ下の「過去の記録」に同じものが
       並ぶため）。その切り替えが fch です。 */
  t(/const fch = noFilt \? '' : filterChips\(true\);/.test(app),
    '★★★この場でも、曜日や期間を絞り込める');
  t(/fch \+\n[\s\S]{0,700}?'<div class="bestbig">'/.test(app),
    '　 それを、表のすぐ上に置く');
  /* ★計算方法を、その場で開けます（ご指示・2026/12/06
       「しっかりと計算方法を明記すること（誰が見ても突っ込まれないように）」） */
  t(/data-how="best"/.test(app) && /const HOW_TXT = \{/.test(app),
    '★★★計算方法を、押したら出せる');
  t(/HOW_TXT\.best[\s\S]{0,40}|best: \['数えるもと/.test(app), '　 その中身が書いてある');
  t(/const hw = q\('\[data-how\]'\);/.test(app),
    '　 押しどころは body でまとめて受ける');
  t(/\(bestTimeCard\(visible\(\)\.filter\(hasDep\)\) \|\| ''\)/.test(app),
    '★★★【記録】に「この乗り場は何時」が出る');
  t(/x\.o\.n >= HOT_MIN_N/.test(app), '★★★3件そろわない時間帯は出さない');
  t(/x\.o\.n >= HOT_MIN_N/.test(app), '★★★3件より少ない乗り場は、並びに出さない');
  /* ★その1時間だけでは3件に届かないので、前後1時間をふくめて数えます。
       そのことを、必ず画面に書きます（黙って広げない）。 */
  t(/Math\.abs\(Math\.floor\(r\.dep\) - h\) <= 1/.test(app),
    '★★★前後1時間をふくめて数える');
  t(/前後1時間をふくめて/.test(app), '★★★広げたことを、画面に必ず書く');
  t(/\(h - 1\) \+ '〜' \+ \(h \+ 1\) \+ '時の記録から/.test(app), '★★★何時から何時の記録かを出す');
  t(/まだ3件そろった乗り場がありません/.test(app),
    '★★★足りないときは、割合を出さずに件数だけ出す');
  /* ★乗り場べつも（ご指示・2026/11/12
       「乗り場別にも、アツいスポットを出せるようにしてください」） */
  /* ★並べすぎると選べません（ご指摘・2026/11/12
       「こんなたくさんあると、どれ攻めれば良いのか分かりません
         リアルタイム時間に合わせて 3時間おきでまとめてください」） */
  t(/3時間ずつにまとめます/.test(app), '★★★いまの時刻から、3時間おきにまとめる');
  t(/blocks\.push\(\{ a: st, b: Math\.min\(st \+ 2, HOT_TO\) \}\)/.test(app),
    '★★★3時間ずつの枠に切る');
  t(/st \+= 3;/.test(app), '　 3時間ずつ進む');
  t(/blocks\.length < 4/.test(app), '★★★枠は4つまで（並べすぎない）');
  /* ★枠の名前は出しません（ご指示・2026/11/12
       「今 つぎ あと そのさらにあと とかはいらないです」）。
     いまの枠は、赤い枠だけで見分けます。 */
  t(!/'いま', '次', 'そのあと'/.test(app), '★★★枠の名前は、もう出さない');
  t(/i === 0 \? ' now' : ''/.test(app), '★★★いまの枠は、見た目で分かる');
  t(/\.blk3\.now\{/.test(css), '　 その見た目も入っている');
  t(/longRows\(rk, 3\)/.test(app), '★★★1つの枠に出すのは3か所だけ');
  /* ★2026/11/16：3件そろっていない枠は、まるごと出さないことにしました
       （ご指示「不要なもの(データ参考にならないもの)は極力非表示にして、
         必要最低限だけがパッと可視化できることを全ページで徹底してください」） */
  t(/if \(!rk\.length\) return;/.test(app), '★★★そろっていない枠は、まるごと出さない');
  t(!/この枠の記録が、まだありません/.test(app), '　「記録なし」の枠は、並べない');
  t(/if \(!L\.length\) return '';/.test(app),
    '★★★【次に拾えた場所】も、そろっていなければ見出しごと出さない');
  /* ★時間帯べつ 乗り場ランキングも、同じようにしました（ご指示・2026/11/16
       「だから、データとして溜まってない状態なら非表示にしてください」）。
     前は「まだ3件そろった乗り場がありません。この時間に入っている所：
     ○○ 1件・…」と並べていました。1件は たまたまの1本です。 */
  /* ★出している字（HTMLの中）だけを見ます。
       説明のコメントにも同じ字があるので、印（< や >）まで含めて調べます。 */
  t(!/>まだ3件そろった乗り場がありません/.test(app),
    '★★★1件しかない場所を「参考」として並べない');
  t(!/この時間に入っている所（件数）：' \+/.test(app), '　 その並びも、残っていない');
  t(!/>参考（件数が足りません）/.test(app), '★★★狙い目の画面でも、並べない');
  t(!/>この時間の記録が、まだ/.test(app), '　 大きな空の箱も、出さない');
  t(/if \(!rk\.length\) return;\s*\n\s*hb \+=/.test(app),
    '★★★そろっていない時間は、まるごと出さない');
  t(!/乗り場べつ アツい時間帯/.test(app),
    '★★★前の「ずらっと並ぶ形」は、残っていない');
  /* ★「どこを、何時に」ではなく「何時は、どこ」（ご指示・2026/11/12）。
       「まず、リアルタイムで 近い時間にどこを走るべきなのかが
         すぐ分からないといけません
         なので、時間帯順にして おすすめの乗り場を出す形に」 */
  t(/function hourPlanCard\(/.test(app), '★★★時間順に出す係がある');
  /* ★2026/11/17：中身がそのまま分かる題に直しました（ご指示） */
  t(/<h2>時間帯ごとの おすすめ乗り場<\/h2>/.test(app), '★★★題は「時間帯ごとの おすすめ乗り場」');
  /* ★一番上は「この乗り場は、何時がよいか」になりました（2026/11/13）。
       時間順の狙い目は、そのすぐ下です。 */
  /* ★「時間順の狙い目」は、出さなくしました（ご指示・2026/12/04）。
       時間帯別 乗り場ランキングと、同じ話だったためです。
       係（hourPlanCard）は消していません。 */
  t(/function hourPlanCard\(/.test(app), '　 その係は、残してある');
  t(!/狙いどころ（乗り場 × 時間帯）/.test(app),
    '★★★「どこを、何時に」の並びは、残っていない');
  t(!/function spotRank\(/.test(app), '　 その係も、残っていない');
  t(/一番上が、いま走る枠です/.test(app), '★★★どれが「いま」かを、はっきり書く');

  /* ---- 乗り場ランキング（ミドル以上の割合）・ご指示 2026/12/03 ----
       「乗り場ランキングを出して、乗り場別に ミドル以上が出る確率を
         パーセンテージで出して見やすくしてください」
     こわいのは、次の3つです。
       ① 「不明」を0円として数えると、割合が低く出て 嘘になります
       ② 1件しかない乗り場を「100パーセント」と並べると、走る先を間違えます
       ③ ミドル以上なのに、ロングだけで数えてしまう　　　　　　　　　 */
  t(/function midRank\(/.test(app), '★★★乗り場べつに数える係がある');
  t(/function midRankCard\(/.test(app), '　 その表を作る係もある');
  t(/out = midRankCard\(pickRs, null, true, hourNote\);/.test(app),
    '★★★ページの一番上が、乗り場ランキング');
  t(/<h2>乗り場ランキング（ミドル以上）<\/h2>/.test(app), '　 題が分かる言葉');
  t(/\(\(o\.M \|\| 0\) \+ \(o\.L \|\| 0\) \+ \(o\.LL \|\| 0\)\) \/ o\.n/.test(app),
    '★★★ミドル以上＝ミドル＋ロング＋超ロング（ロングだけで数えない）');
  t(/function midRank\(rs\)\{[\s\S]{0,400}?bandCount\(m\[p\]\)/.test(app),
    '★★★金額の入った記録だけで数える（「不明」は数えない）');
  t(/function midRank\(rs\)\{[\s\S]{0,1100}?x\.o\.n >= HOT_MIN_N/.test(app),
    '★★★3件未満の乗り場は出さない');
  t(/<small>%<\/small>/.test(app) && !/<i>パーセント<\/i>/.test(app),
    '割合に単位を添え、右の縦書きラベルをなくした');
  /* ★帯は、一覧から 押した先へ移しました（ご指摘・2026/12/08）。
       色と数え方は、記録ページと同じ係のままです。 */
  t(/H\.push\('<div class="mpband">' \+ bandBar\(x\.o, true\) \+ bandPctLine\(x\.o\)/.test(app),
    '★★★色は、ほかの画面と同じ（記録ページと同じ係を通す）');
  t(/function midPlacePop_\(p\)/.test(app) && /data-midp="/.test(app),
    '★★★乗り場を押すと、詳しい中身が出る');
  t(/'<span class="mwait">待ち ' \+/.test(app) && /x\.wmed/.test(app),
    '★★★一覧に出すのは、待ちの中央値まで');
  t(!/mbar">' \+ bandBar/.test(app),
    '　 5段階の帯は、一覧の行には出さない');
  t(/\.mrow \.sbar\{grid-area:b;/.test(css2()) &&
    /'<span class="sbar"><i style="width:' \+ x\.L/.test(app),
    '　 先輩のデータは、ロング率ひとつだけの帯（別ものとして出す）');
  t(/3件以上 記録のある乗り場が、まだありません。/.test(app), '　 空のときも、黙らない');
  /* ---- 「どういうデータなのか」の根拠（ご指示・2026/12/03）
         「確実な根拠（曜日別、時間帯、データ数）はしっかり分かるようにして
           どういうデータなのか分かるようにしてください」 */
  t(/function dataWhat_\(rs, hr, shown\)\{/.test(app), '★★★根拠を出す係がある');
  t(/dataWhat_\(rs, hourPick, shown\)/.test(app), '　 ランキングの頭に出る');
  /* ★エリアべつに分ける（ご指示・2026/12/03
       「これはきちんと、エリア別(北、南、他)に分けてください」）。
     北と南では、乗る人も 行き先も 金額も まるで違います。
     ひとつに混ぜて並べると、自分が走るエリアの順位が読めません。 */
  t(/const b = recBig\(r\); \(byBig\[b\]/.test(app),
    '★★★エリア（北・南・他）で分けてから数える');
  t(/BIG_ORDER\.forEach\(function \(bk\)\{/.test(app),
    '★★★並びは 北 → 南 → 他（BIG_ORDER のとおり）');
  t(/midRank\(mine\)/.test(app),
    '★★★数えるのも、エリアごと（関空・バラシも正しく分かれる）');
  t(/<h3 class="mbig">/.test(app), '　 エリアの見出しを出す');
  /* ★いただいた「乗り場別のロング率」の表に合わせた所（ご指示・2026/12/03
       「こういう書き方例をしっかり参考にして取り入れてください」）。 */
  const rankHTML = expr => vm.runInNewContext(
    app.slice(app.indexOf('function rankPercentage('), app.indexOf('function midRankCard(')) + '\n' + expr, {esc:String});
  {
    const rate = rankHTML("rankPercentage('5,000円以上',37.5,3,8,true)");
    t(rate.includes('8件中3件') && rate.includes('37.5<small>%</small>') &&
      rate.includes('5,000円以上') && rate.includes('mks'), '件数・割合・少数注記を一緒に表示');
  }
  t(/'%・¥10,000以上（' \+ \(\(x\.o\.L \|\| 0\) \+ \(x\.o\.LL \|\| 0\)\)/.test(app),
    '★★★ロング率は、押した先に 基準額つきで出す');

  /* ---- 乗せずに離脱（ご指摘・2026/12/08） ----
     ★「並んで乗せられた割合」と「乗せたあとロングになった割合」を
       分けて見られるようにします（先輩データと同じ見方）。 */
  t(/const NOTE_CHIPS = \['行先：', '離脱',/.test(app),
    '★★★「離脱」を1押しで残せる');
  t(/function isLeave_\(r\)\{ return \/離脱\/\.test/.test(app),
    '　 見分けは「そのほか」の字（新しい棚は作らない）');
  t(/if \(isLeave_\(r\)\) \{ o\.lv\+\+; return; \}/.test(app),
    '★★★離脱は、乗車として数えない（金額が不明の乗車とも混ぜない）');
  t(/function gotPct\(o\)\{[\s\S]{0,200}?if \(!o \|\| !o\.lv\) return null;/.test(app),
    '★★★離脱の記録が1件も無い乗り場では、割合を出さない（嘘になるため）');
  t(/const lv = all\.filter\(isLeave_\);/.test(app) &&
    /const a  = all\.filter\(function \(r\)\{ return !isLeave_\(r\); \}\);/.test(app),
    '　 いま並ぶとよい所でも、乗車と待機回数を分ける');
  t(/'<div class="mprow"><b>並んで乗せられた<\/b><span>' \+ g \+ '%（'/.test(app),
    '　 乗り場を押した先にも出す');
  t(/const MID_FEW_N = 10;/.test(app) && /const few = x\.o\.n < MID_FEW_N;/.test(app) &&
    /few \? '<span class="mks">※<\/span>' : ''/.test(app),
    '★★★件数が少ない行には ※（1件で数字が大きく動くため）');
  t(/class="mks"/.test(app), '　 その ※ の印');
  t(rankHTML("rankPercentage('ロング率',40,2,5,false)").includes('width:40%') &&
    rankHTML("rankPercentage('ロング率',0,0,5,false)").includes('width:0%'), '割合に合わせた長さのバーを表示');
  t(/data-mhelp/.test(app) && /function midHelpPop_\(\)/.test(app),
    '★★★「表の見方」と「注意」を、押したら出る箱にまとめる');
  t(/if \(q\('\[data-mhelp\]'\)\) \{ midHelpPop_\(\); return; \}/.test(app),
    '★★★押しどころは bodyWire_ に足す（作り直しても外れない）');
  t(/一番高いのは ' \+ line\(hi\)/.test(app), '　 一番高い所と低い所も、その場で数えて出す');
  t(/「待てば、この割合で当たる」という意味ではありません。/.test(app),
    '★★★この数字が「何ではないか」も書く');
  t(/<p class="mdef">ミドル以上＝¥5,000以上（ミドル＋ロング）<\/p>/.test(app),
    '★★★見出しのすぐ下に、言葉の意味を書く');
  {
    const css1 = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/\.mrow \.mv em\{/.test(css1) && /\.mrow \.mv \.mks\{/.test(css1) &&
      /\.mleg \.mhelp\{/.test(css1) && /\.mdef\{/.test(css1),
      '　 見た目の決まりも、ぜんぶ入っている');
  }
  {
    const css0 = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/\.mbig\{/.test(css0), '　 エリアの見出しの決まりも入っている');
  }
    t(/'・3件以上' \+ shown/.test(app),
      '★★★並んでいる乗り場の数も、その場に書く');
  {
    const w = app.slice(app.indexOf('function dataWhat_('),
                        app.indexOf('function midRankCard('));
    t(/li\('期間'/.test(w),       '★★★いつの記録か（期間）');
    t(/li\('営業曜日'/.test(w),   '★★★どの曜日か');
    t(/li\('時間帯'/.test(w),     '★★★何時台か');
    t(/li\('誰の記録'/.test(w), '★★★誰の記録か');
    t(/li\('数えた記録'/.test(w), '★★★何件 数えたか');
    t(/'・不明' \+ unk \+ '除く'/.test(w),
      '★★★数えていない「不明」の件数も、その場に書く');
    t(/const o = bandCount\(rs\)/.test(w),
      '★★★件数も、金額の入った記録のぶん');
  }
  {
    const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/\.mrow\{/.test(css) && /\.mrow \.mbar\{/.test(css), '　 見た目の決まりも入っている');
    t(/\.mleg\{/.test(css), '　 どの色が何かを、字でも出す');
  }
  /* ---- 実際に数えて確かめる（目で見るだけでは気づけません） ---- */
  {
    const src = app.slice(app.indexOf('function midRank(rs){'),
                          app.indexOf('function midRankCard('));
    const mb = { console: { log: function(){} } };
    vm.createContext(mb);
    vm.runInContext(
      'const HOT_MIN_N = 3;' +
      'function recCat(){ return "ｴﾘｱ"; }' +
      /* 本物と同じ数え方：金額が空（不明）の記録は、1本も数えません */
      'function bandCount(rs){ let n=0,S=0,M=0,L=0; rs.forEach(function(r){' +
      '  if (r.fare === "" || r.fare == null) return; n++;' +
      '  if (r.fare >= 10000) L++; else if (r.fare >= 5000) M++; else S++; });' +
      '  return { n:n, S:S, M:M, L:L }; }' +
      /* 待ちの中央値も数えるようになったので、その係も用意します */
      'function isUnk(v){ return v === "" || v == null || v === "不明"; }' +
      'function medOf_(xs){ if(!xs.length) return 0; const a=xs.slice().sort(function(x,y){return x-y;});' +
      '  const m=Math.floor(a.length/2); return (a.length%2)?a[m]:(a[m-1]+a[m])/2; }' +
      'function bandAvg(rs){ const v = rs.filter(function(r){' +
      '  return !(r.fare === "" || r.fare == null); });' +
      '  return v.length ? v.reduce(function(a,r){ return a + r.fare; },0) / v.length : 0; }' +
      src, mb);
    const mr = n => vm.runInContext('midRank(' + JSON.stringify(n) + ')', mb);
    const R = [
      /* 梅田：6本のうち 金額が入っているのは5本（うちミドル2・ロング2）→ 80.0 */
      { place:'梅田', fare:12000 }, { place:'梅田', fare:11000 },
      { place:'梅田', fare:6000 },  { place:'梅田', fare:5000 },
      { place:'梅田', fare:3000 },  { place:'梅田', fare:'' },
      /* 難波：3本ぜんぶロング → 100.0 */
      { place:'難波', fare:10000 }, { place:'難波', fare:10000 }, { place:'難波', fare:20000 },
      /* 天王寺：2本だけ → 出さない */
      { place:'天王寺', fare:9000 }, { place:'天王寺', fare:9000 },
      /* 京橋：金額が入っているのは2本だけ（不明が3本）→ 出さない */
      { place:'京橋', fare:8000 }, { place:'京橋', fare:8000 },
      { place:'京橋', fare:'' }, { place:'京橋', fare:'' }, { place:'京橋', fare:'' }
    ];
    const got = mr(R);
    t(got.length === 2, '★★★3件未満は、ほんとうに出ない', got.map(x => x.p));
    t(got[0].p === '難波' && got[0].pct === 100, '★★★割合の高い順', got[0]);
    t(got[1].p === '梅田' && got[1].pct === 80,
      '★★★「不明」を0円として数えない（梅田は 5本で 80.0）', got[1]);
    t(got[1].o.n === 5, '　 件数も、金額の入ったぶんだけ', got[1].o.n);
    t(!got.some(x => x.p === '京橋'),
      '★★★「不明」ばかりの乗り場は、件数が足りないので出さない');
  }

  /* ---- 期の区切りを、実際に動かして確かめる ---- */
  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext(
    'const pad=n=>String(n).padStart(2,"0");' +
    'const WD=["日","月","火","水","木","金","土"];' +
    'function fmtD(s){const[y,m,d]=s.split("-").map(Number);' +
    ' return m+"/"+d+"("+WD[new Date(y,m-1,d).getDay()]+")";}' +
    'let _T="2026-11-12"; function today(){return _T;} const PERIOD_DEF="auto"; let filterNight=""; function filterNightDate_(){return _T;}' +
    'let records=[]; let period={mode:"all",from:"",to:""};' +
    app.slice(app.indexOf('const ymd = d =>'), app.indexOf('const visible = () =>')), box);
  const C = n => vm.runInContext('JSON.stringify(cycleOf(' + n + '))', box);

  /* 11/12 は「10/16〜11/15」の期の中 */
  t(C(0) === '{"from":"2026-10-16","to":"2026-11-15"}', '★★★今期は 10/16〜11/15', C(0));
  t(C(1) === '{"from":"2026-09-16","to":"2026-10-15"}', '★★★前期は 9/16〜10/15', C(1));
  /* 16日ちょうどは、その日から新しい期 */
  vm.runInContext('_T="2026-11-16";', box);
  t(C(0) === '{"from":"2026-11-16","to":"2026-12-15"}', '★★★16日から、新しい期', C(0));
  /* 15日は、まだ前の期の最後の日 */
  vm.runInContext('_T="2026-11-15";', box);
  t(C(0) === '{"from":"2026-10-16","to":"2026-11-15"}', '★★★15日は、まだ同じ期', C(0));

  /* 自分で決めた日でも、ちゃんと外れる・入る */
  vm.runInContext('period={mode:"free",from:"2026-10-20",to:"2026-10-25"};', box);
  const IN = d => vm.runInContext('inPeriod({date:"' + d + '"})', box);
  t(IN('2026-10-20') === true,  '★★★はじめの日は、入る');
  t(IN('2026-10-25') === true,  '★★★おわりの日も、入る');
  t(IN('2026-10-19') === false, '★★★1日まえは、入らない');
  t(IN('2026-10-26') === false, '★★★1日あとも、入らない');
  /* 「ぜんぶ」なら、どの日も入る */
  vm.runInContext('period={mode:"all",from:"",to:""};', box);
  t(IN('2020-01-01') === true && IN('2030-12-31') === true, '　「ぜんぶ」なら、何も外さない');
}



console.log('■ 名前と、画面のちがい（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「いまアツい、とアツい場所の違いがよく分かりません」
   *     「アツい場所というより つけ待ちデータ の方が良いのではないですか？」
   *     「ごいけん → フィードバック にしてください」
   */
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const app  = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const adm  = fs.readFileSync(path.join(W, 'admin.html'), 'utf8');
  const pv   = fs.readFileSync(path.join(W, 'preview', 'index.html'), 'utf8');

  /* ★3つのグラフは1ページにまとめました（ご指示・2026/11/13
       「比較表が沢山あっても訳が分からなくなるので…同じページにまとめて
         表はそれぞれ1つだけ表示して」）。 */
  /* ★入口の名前は「何をする所か」にしました（ご指摘・2026/12/08）。
       中身（線・棒・表の3つ）は、そのまま1ページです。 */
  t(/data-t="g"[^>]*><b>グラフ</.test(html), '★★★タブは「グラフ」（3つを1ページに）');
  t(!/data-t="heat"/.test(html) && !/data-t="tl"/.test(html) && !/data-t="sc"/.test(html),
    '　 前の3つのタブは、残っていない');
  t(!/アツい場所/.test(html), '　 前の「アツい場所」は、残っていない');
  /* ★フィードバックは、タブの行から外して、いちばん上の行の右端へ
       （ご指示・2026/11/12「左利きとかと同じ文字サイズで、
         丸している右寄せで設置してください、サブタイトルはいりません」）。 */
  /* ★2026/11/13 のご指示で、上の行からは消しました
       （「フィードバックは三の方にあるので、ここでは消して」）。
       ≡ の一覧からは行けるよう、目に見えない形で残します。 */
  t(/data-t="fb"/.test(html), '★★★フィードバックへは ≡ から行ける');
  /* ★2026/11/24：押しどころを5つに絞り、残りは【もっと】の中へ。 */
  t(/<nav id="more" hidden>[\s\S]*data-t="fb"/.test(html),
    '★★★フィードバックは【もっと】の中にある');
  t(!/class="handbar"/.test(html), '　 前の「ボタン位置」の行は、ブロックにまとめた');
  t(!/<nav id="tabs">[\s\S]*?data-t="fb"[\s\S]*?<\/nav>/.test(html),
    '★★★タブの行には、もう入っていない');
  /* ★≡ のボタンと、ふきだしが重ならないこと（ご指摘・2026/11/12） */
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    /* ★余白で避けるのは、その場しのぎでした（ご指摘・2026/11/12
         「もっと考えてください」）。
       ≡ を題の行の中に入れ、その行ごと上に貼り付けます。
       これなら、ふきだしとも下の中身とも、重なりようがありません。 */
    t(/header\{[^}]*position:sticky/.test(cs), '★★★題の行は、上に貼り付ける');
    /* ★2026/11/13：赤丸を「丸の中の右上」に置くため relative にしました。
         貼り付く行の中にあるので、浮いてはいません。 */
    t(/\.fab\.menu\{position:relative/.test(cs), '★★★≡ は、題の行の中に置く（浮かせない）');
    t(/\.fabsheet\{position:absolute/.test(cs), '　 行き先の一覧も、その行にぶら下げる');
    t(!/\.saymount\{padding-right/.test(cs), '★★★ふきだしを よける余白は、もう要らない');
    /* ★高さが変わると、その境目でスクロールがガタつきます
         （ご指摘・2026/11/12「スクロールがバグってます」）。
       貼り付けるのは「題・ふきだし・≡」の1行だけにして、
       版・一文・称号は、貼り付けない所（.hsub）へ出しました。 */
    t(!/body\.scrolled/.test(cs), '★★★下に進んでも、高さは変えない');
    t(!/classList\.toggle\('scrolled'/.test(app), '　 そのための仕掛けも、残っていない');
    t(/\.hsub\{/.test(cs), '★★★版・一文・称号は、貼り付けない所に置く');
    t(/\.hmain\{[^}]*flex-wrap:nowrap/.test(cs), '★★★題の行は、折り返さない（1行で固定）');
    t(/body\{padding-bottom:\d+px\}/.test(cs), '★★★下の固定ボタンに、中身が隠れない');
    const h2 = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    /* ★2026/11/24：【もっと】は、下の帯の いちばん右へ移しました。 */
    t(h2.indexOf('<nav id="tabs"') < h2.indexOf('id="fabMenu"') &&
      h2.indexOf('id="fabMenu"') < h2.indexOf('</nav>', h2.indexOf('<nav id="tabs"')),
      '★★★【もっと】は、下の帯の中にある');
    t(/nav#tabs\.botnav button#fabMenu\{position:relative\}/.test(cs),
      '★★★下の帯の、いちばん右に入れる');
    t(/body\[data-hand="l"\] \.hmain > #fabMenu\{order:-1/.test(cs),
      '★★★左利きのときは、いちばん左に入れる');
    /* ★2026/11/13 のご指示で、灰色のブロックは 貼り付く行の中へ
         （「固定スクロールとドッキングさせる形
           （スクロール後も、タップすると、下が開く）」）。 */
    const h5 = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    /* ★2026/11/24：上の帯は 題と ≡ だけ。ページの行き先は 下の帯へ。 */
    /* ★2026/11/24：下の帯はやめ、上の帯だけにしました
         （「1回でタップして移動してくれないため」）。 */
    t(!/id="botbar"/.test(h5), '★★★下の帯は、もう無い');
    t(h5.indexOf('<nav id="tabs"') < h5.indexOf('</header>'),
      '★★★メニューは、上の帯の中にある');
  }

  /* ★「粛清完了」には「きろく」とルビを振ります（ご指示・2026/11/12） */
  /* ★字は、いちばん見慣れたゴシックにそろえます（ご指示・2026/11/13
       「how to use とロゴ以外、全フォントをいちばんポピュラー
         （吉野家のメニュータッチタブレットと同じ）ゴシック体に統一」） */
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/--body:-apple-system[\s\S]{0,160}Hiragino Sans/.test(cs),
      '★★★ふつうの字は、機種にもとから入っているゴシック');
    t(/--disp:var\(--body\)/.test(cs), '★★★見出しも、同じゴシック');
    t(/--mono:var\(--body\)/.test(cs), '★★★数字も、同じゴシック');
    t(/--goth:'Cinzel',serif/.test(cs), '★★★題と HOW TO USE IT だけ、前の字のまま');
    t(!/Zen Antique/.test(cs) && !/Share Tech Mono/.test(cs) && !/Zen Kaku Gothic/.test(cs),
      '★★★前の字は、どこにも残っていない');
    t(/body\{font-variant-numeric:tabular-nums\}/.test(cs),
      '★★★ゴシックでも、数字の桁はそろう');
    ['index.html', 'login.html'].forEach(function (n) {
      const h7 = fs.readFileSync(path.join(W, n), 'utf8');
      t(!/Zen\+Antique|Share\+Tech\+Mono|Zen\+Kaku/.test(h7),
        '　 ' + n + ' も、要らない字を読み込んでいない');
      t(/family=Cinzel/.test(h7), '　 ' + n + ' は Cinzel だけ読む');
    });
    const lg = fs.readFileSync(path.join(W, 'login.html'), 'utf8');
    t(/<span lang="en">How to use it<\/span>/.test(lg), '　 案内に正式な表題を表示する');
    t(/\.howhead\{font-family:var\(--goth\)/.test(cs), '　 その字も、前のまま');
  }

  /* ★左右を、1本の線にそろえます（ご指示・2026/11/13
       「この左右の文字だったり、枠だったりが揃ってないのは
         不格好なので、ちゃんと徹底してください」）。
     基準は「カードの中の字」＝ページの余白14 + カードの内側19 = 33px。 */
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/:root\{--gut:19px\}/.test(cs), '★★★そろえる位置を、1か所で決めている');
    t(/header\{padding-left:33px;padding-right:33px\}/.test(cs),
      '★★★題の行も、同じ位置にそろえる');
    t(/\.hsub > \.subline, \.hsub > \.hrow\{padding-left:var\(--gut\);padding-right:var\(--gut\)\}/.test(cs),
      '★★★ブロックの中も、同じ位置にそろえる');
  }

  /* ★直したのに前の画面が出る、を起こさない（ご指摘・2026/11/13）。
       読み込むファイルに「いつのものか」の印を付け、
       中身が変われば必ず新しいものが読まれるようにします。 */
  {
    const h6 = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    ['style.css', 'app.js', 'shared.js', 'news.js'].forEach(function (n) {
      t(new RegExp(n.replace('.', '\\.') + '\\?v=\\d{8}-[0-9a-f]{8}').test(h6),
        '★★★' + n + ' に、いつのものかの印が付いている');
    });
    t(!/["']style\.css["']/.test(h6), '　 印の無い読み方は、残っていない');
    const vj = JSON.parse(fs.readFileSync(path.join(W, 'vercel.json'), 'utf8'));
    const hs = (vj.headers[0] || {}).headers || [];
    t(hs.some(x => x.key === 'Cache-Control' && /must-revalidate/.test(x.value)),
      '★★★毎回、新しいかどうかを確かめに行く');
    const pv = fs.readFileSync(path.join(W, 'preview', 'index.html'), 'utf8');
    const m1 = (h6.match(/app\.js\?v=([0-9a-z-]+)/) || [])[1];
    const m2 = (pv.match(/app\.js\?v=([0-9a-z-]+)/) || [])[1];
    t(m1 && m1 === m2, '　 下見用のページも、同じ印になっている', m1 + ' / ' + m2);
  }

  /* ★題の行は、段ごとに薄い帯で区切ります（ご指示・2026/11/12
       「赤く囲った部分を薄グレー背景など引いて
         もっとそれぞれ、くぎって 視覚化しやすくしてください
         もっと、文字も省けるものは省いてください」） */
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    const h4 = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    /* ★2026/11/13 のご指示で、灰背景はブロックぜんたいで1つに
         （「ここはひとつのブロック扱いで、灰背景もひとつでまとめて下さい」）。 */
    t(/\.hsub\{[^}]*background:rgba\(255,255,255,\.0\d+\)/.test(cs),
      '★★★灰背景は、ブロックぜんたいで1つ');
    t(/\.hsub\{[^}]*border-radius/.test(cs), '　 角も丸める');
    t(!/\.hsub > \.subline, \.hsub > \.hrow\{[^}]*background:/.test(cs),
      '　 段ごとの帯は、残っていない');
    t(!/id="meBadge"/.test(h4), '★★★「管理者」の札は、省いた');
    t(!/>管理者</.test(h4), '　 その字も、どこにも残っていない');
    t(/id="toAdmin"/.test(h4), '　 【管理】のボタンは、残っている');
  }

  /* ★メニューは、画面の幅いっぱいに ます目でそろえます（ご指示・2026/11/12
       「ちゃんと、メニューらしく 横幅を画面幅に揃えて、作り直してください」） */
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/nav#tabs\.botnav\{display:grid;grid-template-columns:repeat\(5,1fr\)/.test(cs),
      '★★★メニューは5つずつの ます目（10個を2段で）');
    t(/nav button\{[^}]*width:100%/.test(cs), '★★★1つ1つを、同じ幅にする');
    t(/nav button b\{[^}]*white-space:nowrap/.test(cs), '　 名前は折り返さない');
    const h3 = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    /* ★タブの中の <i> だけを数えます（▼のつまみは、タブではありません） */
    /* ★▼ の中にも nav（#htabs）があるので、#tabs のほうから数えます */
    const nav0 = h3.indexOf('<nav id="tabs"');
    const navH = h3.slice(nav0, h3.indexOf('</nav>', nav0));
    const subs = (navH.match(/<i>([^<]*)<\/i>/g) || []).map(x => x.replace(/<\/?i>/g, ''));
    /* ★2026/11/13：「バラシ」「関空」を足し、
         「イベント」「お知らせ」は画面から外して ≡ だけにしました
         （ご指示「イベントとお知らせは画面では非表示で、
           三の方には追加したままで」）。画面に出るのは8こ。 */
    /* ★2026/11/13：3つのグラフを1つにまとめ、「地図」を足したので7こ */
    /* ★2026/11/15：【特定】にまとめ、【再現】【日報】を足したので8こ */
    /* ★2026/11/16：イベント・お知らせも画面に戻し、5つずつ2段の10こ
         （ご指示「三メニューにある 記録～お知らせまでを ページ内にも
           載せてください…10個になるため、上手い具合に調整してください」） */
    /* ★2026/11/23：【天気】のページをやめ、【再現】を【特定】に入れ、
         【トロフィー】を足したので 9こ（ご指示・同日）。
       最後の1つは2ます分に広げて、行のはしまで埋めています。 */
    /* ★2026/11/24：上の帯に6つ（記録・いま・グラフ・割合・地図・もっと）。
         そえ字は出しません（1段に収めるため）。 */
    {
      /* ★2026/12/06：上のメニュー（行き先の7つ）は、いったん外しました
           （ご指示「いろんなボタンが多すぎてごちゃごちゃし過ぎ…
             上部メニューも いまは除外してください」）。
         行き先は ぜんぶ #more に移したので、【メニュー】を押せば
         いままでと同じものが全画面で出ます。 */
      /* ★2026/12/06：上のメニューから外すのは【いま】だけです
           （ご指示「いまは、上部メニューから除外」）。
         いちど「上のメニューを ぜんぶやめる」と読み違えました。 */
      /* ★2026/12/07：【みんな】のページは やめました（ご指示）。
           日べつの記録は【記録】へ、立ち回りは【グラフ】へ移しています。 */
      const n6 = (navH.match(/data-t="/g) || []).length;
      t(n6 === 4, '★★★上の帯は4つ（記録・乗り場候補・地図・日報）＋メニュー', n6);
      t(navH.indexOf('data-t="hot"') === -1, '★★★【いま】は、上の帯に出さない');
      t(/<button id="fabMenu" type="button" aria-controls="fabSheet" aria-expanded="false"><b>メニュー<\/b><em id="nowPg"><\/em><\/button>/
        .test(navH), '　 【メニュー】も、その行にある');
      const mo = h3.slice(h3.indexOf('<nav id="more"'), h3.indexOf('</nav>', h3.indexOf('<nav id="more"')));
      /* ★【いま】と【先輩データ】は、ページとしては出しません
           （ご指示・2026/12/07）。 */
      /* ★【特定】は、ページとしては出しません（ご指摘・2026/12/08）。
           絞り込みの中の「取り方」「特定」で選べます。 */
      ['g','ratio','ev','tro','news','fb','set'].forEach(function (k){
        t(mo.indexOf('data-t="' + k + '"') !== -1, '　 ' + k + ' は【メニュー】の中');
      });
      t(/const inTop = document\.querySelector\('#tabs \[data-t=/.test(app),
        '　 上の帯に出ているページは、名前を二重に出さない');
    }
    t(/data-t="ev"(?! [^>]*hidden)/.test(h3),
      '★★★イベントも、画面のメニューに出す');
    t(/data-t="news"(?! [^>]*hidden)/.test(h3),
      '★★★お知らせも、画面のメニューに出す');
    t((h3.match(/data-t="(?:ev|news)"/g) || []).length === 2,
      '　 同じタブを二重に置いていない');
    /* ★並び順（ご指示・2026/11/16
         「％のあとに、日報、そのあとに、特定…という順番に入れ替えてください」） */
    const ord = (navH.match(/data-t="([a-z]+)"/g) || [])
      .map(x => x.replace(/data-t="|"/g, ''));
    /* ★2026/11/16：「狙い目」を「天気」に言いかえ、地図とグラフを入れ替えました */
    /* ★「いま」＝いま どこへ行くとよいか。ドライバーが一番 知りたいものを
         2番目に置きます（ご指摘・2026/11/24「タクシードライバーであれば
         知りたい要素について、どう操作したら良いのか全く分かりません」）。 */
    t(ord.join(',') === 'in,recommend,map,nippo',
      '★★★並びは 記録→乗り場候補→地図→日報（＋メニュー）', ord.join(','));
    /* ★【天気】は、押しどころの行から外しました（ご指示・2026/11/23
         「天気ページは一旦やめて 記録ページの1番上に…」）。
       雨雲レーダーだけは、一番上の絵と ≡ から いつでも開けます。 */
    /* ★【いま】は、ページとしては出しません（ご指示・2026/12/07
         「いま、と、先輩データは ページとしてはいりません」）。 */
    t(!/data-t="hot"/.test(h3), '★★★【いま】は、ページとして出さない');
    /* ★「ます目からはみ出さない」が目的です。字数は目安で、
         実際にはみ出していないことは、画面を測って確かめています。 */
    t(subs.every(x => x.length <= 11), '★★★そえる字は11文字まで（ます目からはみ出さない）',
      subs.filter(x => x.length > 11).join('/'));
  }

  /* ★ふきだしが出ているあいだは、固定ボタンを出しません
       （ご指示・2026/11/12「ポップアップの時は表示しないでください」） */
  t(/classList\.add\('modalon'\)/.test(app), '★★★ふきだしを出したら、印を付ける');
  t(/classList\.remove\('modalon'\)/.test(app), '★★★閉じたら、印を外す');
  t(/classList\.toggle\('modalon', !!document\.querySelector\('\.modal'\)\)/.test(app),
    '★★★ふきだしが無ければ、印は必ず外れる（ボタンが消えたままにならない）');
  t(/body\.modalon \.fab\{display:none\}/
    .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★そのあいだ、固定ボタンは出さない');

  /* ★ルビが乗るのは「粛清」だけです（ご指示・2026/11/12
       「粛清の上に、きろくと入れてください」）。 */
  /* ★ruby（ふりがなの仕組み）はやめました（2026/11/13）。
       ボタンが横ならびなので、中身がばらばらに並んで
       「きろく」が左下へ落ちました。いまは字の流れの中に置き、
       「きろく」だけを「粛清」の真上に浮かせています。 */
  t(/<span class="k">粛清<i>きろく<\/i><\/span>完了/
    .test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '★★★「粛清」の上に「きろく」がある');
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    /* ★2026/11/16：【記録する】のボタンも、同じ見た目にそろえました
         （ご指示「記録するも きろく／粛清完了 に合わせてください」）。
       決まりは2つの場所で使うので、まとめて1つに書いてあります。 */
    t(/\.fab\.done \.k i,\.btn \.k i\{/.test(cs), '　 その見た目も入っている');
    t(/'<span class="lab"><span class="k">粛清<i>きろく<\/i><\/span>完了<\/span>'/
      .test(fs.readFileSync(path.join(W, 'app.js'), 'utf8')),
      '★★★【記録する】のボタンも、同じ言い方にそろえてある');
    /* ★離れているとルビに見えません（ご指示・2026/11/13）。
       ★形も、角丸の長方形ではなく ほんとうの楕円にします。 */
    /* ★2026/11/13 のご指示で、前の形（角の丸い横長）に戻しました
         （「なんで、丸になってるんですか。前の形に戻してください」）。
         「きろく」と「粛清」の高さのすき間だけを、さらに詰めます。 */
    /* ★「粛清」と「完了」の下の位置を、ぴったりそろえます（ご指示・2026/11/13）。
       ルビを「浮かせて」置くので、漢字の並びは1つも動きません。 */
    t(/\.fab\.done \.k i,\.btn \.k i\{position:absolute/.test(cs),
      '★★★「きろく」だけを浮かせて、漢字の下の位置をそろえている');
    t(/\.fab\.done \.k,\.btn \.k\{position:relative;display:inline-block\}/.test(cs),
      '　 その置き場も、そのために決めてある');
    t(/bottom:100%/.test(cs), '　 「粛清」の真上に付ける');
    t(!/\.fab\.done rt\{/.test(cs), '　 前のルビの決まりは、残っていない');
    t(!/\.fab\.done\{[^}]*border-radius:50%/.test(cs), '★★★丸にはしない（前の形に戻した）');
    t(/\.fab\.done\{[^}]*height:56px/.test(cs), '　 高さも前の形');
  }

  /* ★選ぶ欄は、▼ と太い枠ではっきり分かるように（ご指示・2026/11/12
       「プルダウンできるやつ、しっかり右際に▼みたいなのつけて
         わかりやすくしてください それに、枠ももう気持ち太くしてください」） */
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/input,select,textarea\{border-width:2px\}/.test(cs), '★★★枠を太くした');
    t(/select\{[\s\S]{0,400}appearance:none/.test(cs), '　 機種ごとのしるしは消す');
    t(/background-image:url\("data:image\/svg\+xml[^"]*M1 1\.5h12L7 8\.5z/.test(cs),
      '★★★自前の ▼ を出す');
    t(/background-position:right 1\dpx center/.test(cs), '★★★▼ は右端に寄せる');
    t(/padding-right:40px/.test(cs), '　 字と ▼ が重ならない');
  }

  /* ★新着の赤丸は、名前の左（ご指示・2026/11/12） */
  t(/<b><span class="dot" id="evDot" hidden><\/span>イベント<\/b>/.test(html),
    '★★★イベントの赤丸は、名前の左');
  t(/<b><span class="dot" id="newsDot" hidden><\/span>お知らせ<\/b>/.test(html),
    '★★★お知らせの赤丸も、名前の左');
  /* ★細い機種（320px）では、入らないときに折り返します
       （2026/11/13、ほかのアカウントの形を確かめて見つけました）。
     nowrap のままだと、フィードバックが画面の外へ出ます。 */
  t(/\.handbar\{flex-wrap:wrap/.test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★入らないときは、折り返す（画面の外へ出さない）');
  t(/\.handbar \.fbtab\{margin-left:auto\}/
    .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')), '★★★右端に寄せている');
  t(!/ごいけん/.test(html) && !/ごいけん/.test(app) && !/ごいけん/.test(adm),
    '★★★「ごいけん」は、どこにも残っていない');
  t(/data-t="g"/.test(pv) && /フィードバック/.test(pv),
    '　 下見用のページも、同じ名前になっている');
  t(/pvbar/.test(pv), '　 下見用の赤い帯も、消えていない');
  /* ★2026/11/17：いまは棒グラフだけなので、題も「棒グラフ」になります */
  t(/<h2>\$\{esc\(gk\.n\)\}　\$\{esc\(gk\.s\)\}<\/h2>/.test(app),
    '　 中の題は、いま出している形の名前');
  t(/<h2>フィードバック<\/h2>/.test(app), '　 中の題も「フィードバック」');

  /* ★2つの画面のちがいが、それぞれに書いてあること */
  t(/時間帯ごとに、どの乗り場が強いかを並べた表です/.test(app),
    '★★★「表グラフ」が何の表かは、選んだときに出る');
  t(/いまの時刻に合わせた、並び始めの実績/.test(app),
    '★★★「いまアツい」は、いまの時刻の話だと書いてある');
  /* ★字を減らしました（ご指示・2026/12/06）。
       「いま何人いるか」とは書かない、という決まりは そのままです。 */
  t(/記録からの傾向です/.test(app),
    '　 いまの人数ではなく、記録からの傾向だと書く');
}


console.log('■ イベントは、開演の時刻を いちばん上に（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「何時に車を着けるのかはこちらで判断するので、
   *       開演時間がいちばん重要なので、
   *       そこを履き違えないでください」
   *
   *   ★着ける時刻は、まーく様ご自身がお決めになるものです。
   *     こちらが大きく出すのは、開演（と終演）。
   *   ★着ける目安は、消さずに下に残します（判断の材料になるため）。
   *   ★開演が分かっていないときに、あやしい時刻を書きません。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const row = app.slice(app.indexOf('function evTimeLine'), app.indexOf('function paneEv'));
  t(/function evTimeLine/.test(app), '★★★時刻の行を作る係がある');
  /* ★「着ける目安」の行は、まるごと外しました（ご指示・2026/12/08
       「イベントの着ける目安とかはまったくいらないので除外してください」）。
     着ける時刻は、まーく様ご自身がお決めになるものです。 */
  t(!/着ける目安：\$\{esc\(x\.a\)\}/.test(app),
    '★★★イベントの札に「着ける目安」を出さない');
  /* ★言い方は会場に合わせます（2026/11/17。USJは「開園・閉園」）。
       ふだんは「開演・終演」のままです。 */
  t(/const sw = esc\(String\(x\.sk \|\| '開演'\)\);/.test(row) &&
    /const ew = esc\(String\(x\.ek \|\| '終演'\)\);/.test(row),
    '★★★ふだんは「開演・終演」。会場が違う言い方なら、そちらに合わせる');
  t(/const st  = x\.s \? \(esc\(x\.s\) \+ ' ' \+ sw\) : \(sw \+ ' 不明'\);/.test(row),
    '★★★開演は、分かっているかぎり必ず出す');
  t(/evgo/.test(row), '★★★いちばん大きい字（evgo）で出す');
  /* ★「見当」ではなく「予定」（ご指示・2026/11/12） */
  t(/（予定）/.test(row) && !/（見当）/.test(row), '★★★終演は「（予定）」と書く');
  t(/\(ew \+ ' 不明'\)/.test(row), '★★★どうしても分からないときだけ「不明」');
  t(!/class="evgo">🚕/.test(app), '　 着ける時刻は、大きい字ではない');
  t(/着ける目安/.test(app), '★★★着ける目安も、消さずに残している');
  t(/\(ew \+ ' 不明'\)/.test(row) && /\(sw \+ ' 不明'\)/.test(row),
    '★★★分からないときは「終演 不明」「開演 不明」とだけ書く');
  t(!/の時刻が、まだ分かっていません/.test(row), '　 前の長い言い方は、残っていない');
  /* ★開演も終演も、いつも両方 出します（ご指示・2026/11/12） */
  t(/const st  =[\s\S]{0,900}const end =/.test(row), '★★★開演と終演を、いつも並べて出す');
  /* ★終演は3つに分けます（ご指摘・2026/12/08）。
       発表された時刻に何も付いていなかったので、見積もりと見分けが
       付きませんでした。（発表）／（予定）／不明 の3つにします。 */
  t(/\(x\.g \? '（予定）' : '（発表）'\)/.test(row),
    '★★★終演は「（発表）」「（予定）」「不明」の3つに分ける');
  /* ★搬入の日は、公演がありません。時刻を1つも出しません */
  t(/x\.k === 'hanyu'\) return ''/.test(row),
    '★★★搬入（設営）の日は、時刻を1つも出さない');
  t(/<b>開演・終演時刻<\/b>/.test(app), '　 画面の説明も、そろっている');
  const news = fs.readFileSync(path.join(W, 'news.js'), 'utf8');
  t(/会場と公演時刻を確認できます/.test(news) && /終演時刻に「予想」とある場合は目安/.test(news),
    '使い方にも会場・時刻と、終演予想の読み方がある');
  /* ★地図とアーティストの公式リンク（ご指摘・2026/11/12） */
  t(/function evArtHTML\(/.test(app), '★★★アーティストの公式リンクを出す係がある');
  /* ★押しどころの名前は「📍 地図」でそろえます（ご指示・2026/11/12）。
       「地図で探す」「地図で見る」のような、ばらばらの書き方はしません。 */
  t((app.match(/📍 地図/g) || []).length >= 3, '★★★地図の押しどころは「📍 地図」');
  t(!/地図で探す/.test(app) && !/📍 地図で見る/.test(app) && !/📍 MAP/.test(app),
    '★★★前のばらばらな書き方は、残っていない');
  t(/詳しく見る/.test(app), '★★★会場のページへの押しどころもある');
  const ven = fs.readFileSync(path.join(W, '..', 'gas', '006-Venue.gs'), 'utf8');
  t(/function vnFeedArtLinks_\(/.test(ven), '★★★GAS側も、公式リンクを渡している');
  t(/al: vnFeedArtLinks_\(ev\)/.test(ven), '　 1件ずつに付けている');
  t(/vnOkUri_/.test(ven.slice(ven.indexOf('function vnFeedArtLinks_'),
     ven.indexOf('function vnFeedArtLinks_') + 1600)),
    '★★★開けない住所は出さない（押せないリンクは嘘と同じ）');
}



console.log('■ 4つの数の出し方と、ことばづかい（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「上の4つは～みたいなやり方は絶対やめてください、見づらすぎます
   *       1番上に、期間と合計を入れて
   *       下の方に、※1日当たりのデータではありません
   *       のような形にしてください」
   *     「ぶん→分」「あたり→当たり」「読みどころ→そんな日本語あるんですか？」
   *
   *   ★走りながら読むものなので、長い1文は ただの壁になります。
   *     「いつの」「いくら」「誰の」を、3つに分けて並べます。
   */
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const app  = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css  = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const news = fs.readFileSync(path.join(W, 'news.js'), 'utf8');
  const pv   = fs.readFileSync(path.join(W, 'preview', 'index.html'), 'utf8');

  /* ---- いちばん上に、期間と合計 ---- */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(/\.ktwhen\{/.test(css) && /\.ktsum b\{/.test(css), '　 その見た目も入っている');
  /* ★ひと区切りごとに、赤い線の見出し（ご指示・2026/11/12
       「赤い線を最初に入れて、見出しとしてだしてもらわないと、
         わけがわかりません」） */
  /* ★乗り場と数字は、1つの区切りにまとめました（ご指示・2026/11/12）。
       見出しは「過去の記録」。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(!/id="blkPlace"/.test(html), '　 前の2つに分かれた形は、残っていない');
  /* ★メニューを、いちばん上に移しました（ご指示・2026/11/12
       「このメニューが1番上の方が良いのではないでしょうか」）。
     ★そのさらに上に、固定ボタンの左右を切り替える所を置きます。 */
  /* ★2026/11/24：ページの行き先は、画面の下の帯へ移しました。
       利き手の切り替えは、≡ の中と【設定】にあります。 */
  t(/<nav id="tabs" class="topnav"[^>]*>/.test(html),
    '★★★ページの行き先は、上の帯にある');
  t(/data-hand="l"/.test(html) && /data-hand="r"/.test(html),
    '★★★利き手の切り替えは、≡ の中にある');
  t(/\.card h2:before\{content:"— "/.test(css), '　 赤い線は、見出しの頭に付く');

  /* ---- 長い1文は、もう出さない ---- */
  t(!/上の4つは /.test(app), '★★★「上の4つは…」の長い1文は、消えている');
  t(/※1日当たりのデータではありません/.test(app),
    '★★★下に「※1日当たりのデータではありません」と出る');

  /* ---- ことばづかい ---- */
  /* ★「該当データがありません」は、まーく様がお決めになった言い方なので
       変えません（ご指示・2026/11/11）。ここでは別の言いかえだけを見ます。 */
  const shown = app.replace(/\/\*[\s\S]*?\*\//g, '');   // 説明書きは見ない
  ['日ぶん', '本ぶん', 'ためたぶん', '1日あたり', '1本あたり',
   '1時間あたり', '読みどころ'].forEach(function (w) {
    t(shown.indexOf(w) === -1, '★★★「' + w + '」は、もう出さない');
  });
  /* ★「1日当たり」は、いちばん上の「過去の記録」（index.html）に出ています。
       かな書きに戻っていないことだけを、上の並びで押さえています。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★耳なれない言い方は使わない（ご指示・2026/11/12
       「ためた分 ぜんぶ ってなんですか」「全期間とかで良いじゃないですか」） */
  ['ためた分', 'ためた記録ぜんぶ', 'ぜんぶに戻す', '乗り場：ぜんぶ',
   'ひとりでに'].forEach(function (w) {
    t(shown.indexOf(w) === -1, '★★★「' + w + '」は、もう出さない');
  });
  t(/'全期間'/.test(shown), '★★★「全期間」と書いている');
  t(/絞り込みを解除/.test(shown), '★★★「絞り込みを解除」と書いている');
  t(shown.indexOf('読みどころ') === -1, '★★★「読みどころ」は使っていない');

  /* ★ふつうの言い方（だ・である）で終わる説明を、残さない */
  ['仕分け。', '高い順。', '手で動かす必要はない。', '足りていない目安。',
   '時間帯がない。', '台帳に入る。', 'まだ1件もない。',
   '時間単価が高い。', '余地がある。', '名義で入る。'].forEach(function (w) {
    t(shown.indexOf(w) === -1, '　 ていねいな言い方に直した：' + w);
  });

  /* お知らせの中にも、おかしな言い方が残っていないこと */
  ['日ぶん', '1日あたり', '1本あたり', '読みどころ'].forEach(function (w) {
    t(news.indexOf(w) === -1, '　 お知らせ：「' + w + '」は出さない');
  });
}



console.log('■ 似ている乗り場に気づく・説明を短く（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「乗り場名入力時、似ている乗り場名があれば
   *       もしかして、○○と同じですか？ という最終確認も出してください」
   *     「この説明長すぎです」「説明はできる限り必要最低限に、端的に」
   *
   *   ★同じ場所が2つの名前で入ると、どちらも件数が足りず、
   *     どちらの数字も当てになりません。いちばん静かな事故です。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');

  t(/function placeSuggest\(/.test(app), '★★★似ている名前を見つける係がある');
  t(/もしかして、/.test(app), '★★★「もしかして、〜と同じですか？」と聞く');
  t(/data-psug=/.test(app) && /data-pkeep=/.test(app),
    '★★★「〜にする」と「このままでよい」の両方を出す');
  t(/const pSug = placeAskOk\[form\.place\]/.test(app),
    '★★★保存の前にも、もう一度だけ聞く');
  t(/\.psug\{/.test(css), '　 その見た目も入っている');

  /* 実際に動かして、気づけるかどうかを見ます */
  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext(
    'let _PL=[]; function places(){return _PL;}' +
    app.slice(app.indexOf('function pkey('), app.indexOf('const placeAskOk')), box);
  const S = (v, list) => { vm.runInContext('_PL=' + JSON.stringify(list) + ';', box);
    return vm.runInContext('placeSuggest(' + JSON.stringify(v) + ')', box); };
  const L = ['新地7', '難波', '梅田ヒルトン'];
  t(S('新地７', L) === '',      '★★★全角ちがいは、同じ名前として通す', S('新地７', L));
  t(S('新地 7', L) === '',      '★★★空白ちがいも、同じ名前として通す', S('新地 7', L));
  t(S('新地8', L) === '新地7',  '★★★1字ちがいは「もしかして」と聞く', S('新地8', L));
  t(S('なんば', L) === '',      '　 まったく別の書き方は、むやみに聞かない', S('なんば', L));
  t(S('梅田ヒルト', L) === '梅田ヒルトン', '★★★打ちかけの名前にも気づく', S('梅田ヒルト', L));
  t(S('難波', L) === '',        '★★★そのものズバリなら、何も聞かない');
  t(S('京橋', L) === '',        '★★★似ていない新しい名前は、そのまま通す', S('京橋', L));

  /* ---- 説明は短く ---- */
  t(/<p class="note">乗車場所と発車時間を入力してください。[^<\n]+空欄で保存できます。<\/p>/.test(app),
    '★★★記録する画面の説明は、1行だけ');
  t(!/この4つだけで、時間単価が出ます/.test(app), '　 長い説明は、残っていない');

  /* ---- タブの名前は短く ---- */
  const tabs = (html.match(/<button[^>]* data-t="[^"]+"[^>]*><b>([^<]*)/g) || [])
    .map(x => x.replace(/^[\s\S]*<b>/, '').trim());
  /* ★タブの名前は、ご指示で付け替えました（2026/11/12）。
       つけ待ち→表グラフ／一日の流れ→横棒グラフ／時間×金額→折れ線グラフ／
       集計→割合／全記録はなくす。 */
  /* ★2026/11/13 のご指示で、表グラフ・横棒グラフ・折線グラフは
       「グラフ」1つにまとめ、ピンの「地図」を足しました。 */
  /* ★2026/11/23：「％」は「パーセント」に戻しました
       （ご指示「%は、やっぱりパーセントにしてください」）。
       字が長くなるので、ます目の字は画面の幅に合わせて
       ぜんぶ同じだけ小さくなります（style.css の clamp）。 */
  /* ★2026/11/24：押しどころは、まーく様のお言葉のまま
       「パーセント」です（ご指示「・パーセント ⇒ メニューに表示」）。 */
  ['記録', 'グラフ', '地図', 'パーセント'].forEach(function (n) {
    t(tabs.indexOf(n) !== -1, '★★★タブ「' + n + '」がある', tabs.join('/'));
  });
  t(tabs.indexOf('全記録') === -1 && tabs.indexOf('集計') === -1,
    '★★★「集計」と「全記録」はなくなっている', tabs.join('/'));
  t(tabs.every(x => x.length <= 7), '★★★どのタブも7字まで', tabs.join('/'));

  /* ---- 表でも、乗り場を目立たせる ---- */
  t(/n:'乗'/.test(app), '★★★表の見出しは、スプシと同じ短い字');
  t(/<td class="c-place">/.test(app), '★★★乗り場の欄に、目立つ印がある');
  t(/td\.c-place\{|\.scroll\.tbl td\.c-place/.test(css), '　 その見た目も入っている');
}



console.log('■ 入力欄と、タグの言い方（ご指示・2026/11/12）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ★見本の字は、もっと薄く */
  t(/::placeholder\{color:var\(--chipoff\);opacity:\.4\d\}/.test(css),
    '★★★見本の字は、もっと薄くした');
  /* ★見本の字（ご指示・2026/11/13）
       発車時間は 0330、乗車金額は 2900。 */
  t(/placeholder="0330"/.test(app), '★★★時刻の見本は「0330」');
  t(!/placeholder="25:30"/.test(app), '　 前の「25:30」は残っていない');
  t(/placeholder="1500"/.test(app), '★★★金額の見本は「1500」');
  /* ★入力欄の幅は、ぜんぶ同じ */
  const form = app.slice(app.indexOf('<h2>新規の記録</h2>'), app.indexOf('<button class="btn" id="add"'));
  const ws = (form.match(/class="f w\d/g) || []).map(x => x.slice(-1));
  t(ws.length >= 7 && ws.every(x => x === '2'),
    '★★★入力欄の幅が、ぜんぶそろっている', ws.join('/'));
  /* ★幅の決まりが抜けていると、1つだけ細くなります */
  t(/\.f\.w4\{grid-column:span 4\}/.test(css), '　 w4 の決まりも入っている');
  t(/\.f\.w3,\.f\.w4,\.f\.w6\{grid-column:span 2\}/.test(css),
    '　 細い画面でも、はみ出さない');
  /* ★「この場所で覚える」は分かりにくい、とのご指摘。
       言いかえた「この地図で合っている」も、やはり分かりにくいとのご指示で
       なくしました（2026/11/13）。下の ⑥-5 で見ています。 */
  t(!/この場所で覚え/.test(app), '★★★「この場所で覚える」は、言いかえた');
}



console.log('■ 入れる順と、下の説明（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「lineと混同しないように、揃えて
   *       乗車場所／乗車時間／乗車金額／待ち時間 の順番に」
   *     「これも長すぎます。もっと、端的に、必要最低限に」
   *
   *   ★打つ順がLINEとちがうと、そのたびに手が止まります。
   */
  const app  = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const form = app.slice(app.indexOf('<h2>新規の記録</h2>'), app.indexOf('<button class="btn" id="add"'));
  const at = w => form.indexOf(w);
  /* ★欄の名前は、記録用スプレッドシートと同じ言い方に（ご指示・2026/11/12）
       営業曜日／乗車場所／乗車金額／発車時間／待ち時間／乗車種類／そのほか */
  /* ★乗車場所と発車時間には「＊必須」が付きます（ご指示・2026/11/12） */
  [['f_date','営業日'],['f_fare','乗車金額（円）'],['f_wait','待ち時間（分）'],['f_method','乗車種類'],['f_note','そのほか']].forEach(function ([id,w]) {
    t(at('<label for="' + id + '">' + w + '</label>') !== -1, '★★★欄の名前：' + w);
  });
  [['f_place','乗車場所'],['f_dep','発車時間']].forEach(function ([id,w]) {
    t(at('<label for="' + id + '">' + w + '<em class="req">＊必須</em></label>') !== -1,
      '★★★必ず要る欄：' + w);
  });
  t(/function needField\(/.test(app),
    '★★★入れ忘れたら、その欄まで画面を動かして知らせる');
  t(at('<label>乗車時間</label>') === -1,
    '★★★乗車時間の欄は、もう出さない（ご指示・2026/11/12）');
  ['営業日（夜の始まった日）','乗せた時刻（出発）','乗車時間（分）',
   '乗車金額（円）','待ち時間（分）','種類','他（行先・ひとこと）'].forEach(function (w) {
    t(at('<label>' + w + '</label>') === -1, '　 前の書き方は残っていない：' + w);
  });
  /* ★LINEに書く順と同じにします（ご指示・2026/11/12） */
  t(at('for="f_place"') < at('for="f_dep"'),
    '★★★乗車場所 → 発車時間 の順');
  t(at('for="f_dep"') < at('for="f_fare"'),
    '★★★発車時間 → 乗車金額 の順（LINEと同じ）');
  t(at('for="f_fare"') < at('for="f_wait"'),
    '★★★乗車金額 → 待ち時間 の順');
  t(at('for="f_wait"') < at('for="f_method"'),
    '★★★待ち時間 → 乗車種類 の順');

  /* ---- 下の説明は、短く ---- */
  const ft = (html.match(/<footer>[\s\S]*?<div class="copy">/) || [''])[0];
  const lines = ft.replace(/<footer>|<div class="copy">/g, '')
                  .split('<br>').map(x => x.trim()).filter(Boolean);
  t(lines.length <= 2, '★★★下の説明は2行まで', lines.length);
  lines.forEach(function (x) {
    t(x.length <= 30, '★★★1行は30字まで：' + x, x.length);
  });
  t(!/つけ待ちで潰した時間まで含めた/.test(html), '　 長い言い回しは、残っていない');
}



console.log('■ タブは、横スクロールさせない（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「PCだと見切れています」
   *     「あまり横スクロール機能は好きじゃないので、なんとかしてください」
   *   入りきらないときは、折り返して2段にします。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const nav = (css.match(/\nnav\{[^}]*\}/) || [''])[0];
  /* ★いまは、ます目（5つずつ2段）で組んでいます。
       横に流さず、画面の幅ぴったりに収まります。 */
  t(/grid-template-columns:repeat\(5,1fr\)/.test(nav),
    '★★★入りきらなければ、2段にする（ます目）', nav.slice(0, 70));
  t(!/overflow-x:auto/.test(nav), '★★★横スクロールは、させない');
  t(!/nav::-webkit-scrollbar/.test(css), '　 スクロールバーを隠す細工も、残っていない');
}



console.log('■ 入力の見出し（ご指示・2026/11/12）');
{
  /* ★まーく様のご指示：「あと35秒…」→「乗車データ」。
       「記録の目安時間」は消す。 */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(/<h2>新規の記録<\/h2>/.test(app), '★★★見出しは「新規の記録」');
  t(!/あと35秒/.test(app), '　「あと35秒…」は残っていない');
  t(!/記録の目安時間/.test(app), '　「記録の目安時間」も残っていない');
}



console.log('■ 見返しやすさの3つ（ご指示・2026/11/12「全部やって下さい」）');
{
  const app  = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const css  = fs.readFileSync(path.join(W, 'style.css'), 'utf8');

  /* ① 期間の切り替えも、上の区切りの中に */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(html.indexOf('id="ktPeriodBox"') < html.indexOf('<div id="panes">'),
    '★★★期間は、画面の中身より上にある');
  t(/const periodBox = /.test(app), '　 その中身も入っている');
  /* ★グラフの画面でも、期間を切り替えられるようにしました（ご指示・2026/11/12）。
       上まで戻らずに切り替えられることのほうが、大事です。 */
  /* ★2026/11/17：タグではなく、1行ずつのプルダウンになりました（ご指示） */
  t(/data-fs="big"/.test(app) && /data-fs="cat"/.test(app),
    '★★★グラフの画面には、エリアと中分類のプルダウンも出す');
  t(/<div class="frow"><label>期間<\/label>\$\{periodSel\(\)\}<\/div>/.test(app),
    '★★★グラフの画面でも、期間を切り替えられる');
  t(/\.ktperiod\{/.test(css), '　 その見た目も入っている');

  /* ② 表グラフは、1枚にまとめます（ご指示・2026/11/13
         「比較表が沢山あっても訳が分からなくなるので…表はそれぞれ1つだけ表示して」）。
       前は 大カテゴリーごとに何枚も出していましたが、
       いまは 絞り込みで1枚だけを出します。並び順は これまでどおり
       大カテゴリー → 中カテゴリー → 件数の多い順です。 */
  const heat = app.slice(app.indexOf('function gChart(kind, R)'), app.indexOf('function paneMap()'));
  t(/BIG_CATS\.forEach/.test(heat), '★★★並びは 大カテゴリー → 中カテゴリーの順');
  t((app.match(/<div class="card">\$\{sub\} \+ gChart/g) || []).length === 0
    && /'<div class="card">' \+ sub \+ gChart\(kind, R\) \+ '<\/div>'/.test(app),
    '★★★出す表は、1枚だけ');
  t(/const BIG_CATS = \[/.test(app), '★★★大カテゴリーは 北・南・他');
  ['北','南','他'].forEach(function (k) {
    t(new RegExp("k: '" + k + "'").test(app), '　 ' + k + ' がある');
  });
  t(/subs: \['関空', 'ﾊﾞﾗｼ', 'ほか'\]/.test(app), '★★★関空とバラシは「他」に入れる');
  t(/sumLabel \|\| 'エリア計'/.test(app),
    '★★★合計の行は、まとまりのある単位だけに出す');
  t(/heatSvg\(R, pls, hrs, mx, '合計'\)/.test(app), '　 1枚にまとめたときの合計は「合計」');
  t(!/slice\(0,10\)/.test(heat), '★★★乗り場は ぜんぶ出す（10か所で切らない）');
  t(/filterChips\(true,/.test(app.slice(app.indexOf('function paneG()'), app.indexOf('function gChart'))),
    '　 大カテゴリーと期間を、その場で切り替えられる');
  /* ★乗り場・探すも、同じ ≡ の中に入れます（ご指示・2026/12/07）。
       外に出したままだと、たたんでも2つ残って見えていました。 */
  t(!/<div class="filt">\n      <div class="frow"><label>乗り場<\/label>/.test(app),
    '★★★乗り場・探すを、ほかの箱で外に出さない');

  /* ③ 前の期間とくらべる */
  t(/function compareCard\(\)/.test(app), '★★★前の期間とくらべる所がある');
  t(/function prevRange\(\)/.test(app) && /function sumIn\(/.test(app),
    '　 くらべる中身も入っている');
  t(/\.cmp\.up\{/.test(css) && /\.cmp\.down\{/.test(css),
    '★★★増えた／減ったで、色が分かれる');

  /* 実際に動かして、1つ前の期を正しく引けるか */
  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext(
    'const pad=n=>String(n).padStart(2,"0");' +
    'let records=[]; let period={mode:"c0",from:"",to:""};' +
    'let _T="2026-11-12"; function today(){return _T;} const PERIOD_DEF="auto"; let filterNight=""; function filterNightDate_(){return _T;}' +
    app.slice(app.indexOf('const ymd = d =>'), app.indexOf('const visible = () =>')) +
    app.slice(app.indexOf('function prevRange()'), app.indexOf('function diffText(')), box);
  const P = () => vm.runInContext('JSON.stringify(prevRange())', box);
  t(JSON.parse(P()).from === '2026-09-16', '★★★今期の1つ前は、前の月', P());
  /* ★「前は」ではなく「前月は」と、何とくらべているかを書く（ご指示・2026/11/12） */
  t(JSON.parse(P()).name === '前月', '★★★名前は「前月」', P());
  vm.runInContext('period={mode:"free",from:"2026-11-01",to:"2026-11-10"};', box);
  const f = JSON.parse(P());
  t(f.from === '2026-10-22' && f.to === '2026-10-31',
    '★★★自分で決めた期間は、同じ長さの1つ前とくらべる', P());
  t(f.name === '前の10日間', '★★★その名前も「前の10日間」', P());
  vm.runInContext('period={mode:"free",from:"2026-11-10",to:"2026-11-10"};', box);
  t(JSON.parse(P()).name === '前日', '★★★1日だけなら「前日」', P());
  vm.runInContext('period={mode:"free",from:"2026-11-04",to:"2026-11-10"};', box);
  t(JSON.parse(P()).name === '前週', '★★★7日なら「前週」', P());
  vm.runInContext('period={mode:"all",from:"",to:""};', box);
  t(vm.runInContext('prevRange()', box) === null,
    '★★★全期間のときは、くらべる相手を作らない（嘘の数を出さない）');
}



console.log('■「前は」ではなく「前月は」（ご指示・2026/11/12）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const cmp = app.slice(app.indexOf('function compareCard()'), app.indexOf('function reportCard()'));
  t(/const pn = pr\.name;/.test(cmp), '★★★何とくらべているかを、名前で持っている');
  t(!/'<i>前は /.test(cmp) && !/<i>前は /.test(cmp),
    '★★★ただの「前は」は、もう出さない');
  t(/\+ pn \+ 'は /.test(cmp), '★★★「前月は」「前日は」の形で出す');
  t(/と比べています/.test(cmp), '　 いちばん上の一文も、言い方をそろえた');
}



console.log('■ ふつうの漢字で書く（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「くらべるも、比べるの方が一般的ではないのですか？
   *       どうして一般的な日本語を使ってくれないのですか？」
   *   ★かな書きにすると やさしく見えますが、かえって読みにくく、
   *     こちらだけの言い回しに見えます。ふつうの漢字で書きます。
   */
  const NG = ['くらべ', 'いちばん', 'ちがう', 'ちがい', 'うすい',
              'もとに戻', 'たしかめ', '取りちがえ', 'とりちがえ',
              'まちがえ', 'まちがっ', 'かならず', 'ふつう', 'いっしょ',
              'ひと目', 'おなじ', 'あやしい'];
  ['app.js', 'news.js', 'index.html'].forEach(function (f) {
    const src = fs.readFileSync(path.join(W, f), 'utf8');
    NG.forEach(function (w) {
      t(src.indexOf(w) === -1, '★★★' + f + '：「' + w + '」は使わない');
    });
  });
}



console.log('■ みんなの記録への行き方（ご質問・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  /* 「このみんなの記録、とても良い感じですが
       webサイトにはそのページは載らないのですか？」 */
  /* ★2026/12/03：上のメニューから1回で開けます。
       それまでは【もっと】の中の下のほうにあり、見つけていただけませんでした。 */
  const idxH = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  t(!/data-t="mina"/.test(idxH), '★★★【みんな】のページは、もう無い（2026/12/07）');
  /* ★2026/11/30：別の紙を はめこむのではなく、この画面が自分で描きます。
       はめこむ形は Google のログインが要るので、白いままになりました。 */
  /* ★2026/12/07：【みんな】のページは やめ、中身を2つに分けて移しました。 */
  t(/mnRides_\(R\)/.test(app) && /mnMove_\(visible\(\)\)/.test(app),
    '★★★日べつの記録は【記録】へ、立ち回りは【グラフ】へ移した');
  t(!/data-t="mina"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '★★★【みんな】は、上のメニューから外した');
  t(/立ち回り/.test(app) && /付け待ち/.test(app),
    '　 中の3つ（立ち回り・記録・付け待ち）がある');
  t(!/function minaOpen\(/.test(app),
    '★★★別の紙へ行かせない（行き止まりにしない）');
  t(/\.mncard\{/.test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '　 その見た目もある');
  t(/仕掛けを起こす<\/b>/.test(app), '　 「仕掛けを起こす」も、そのまま残っている');
}

console.log('■ 表は幅いっぱい、いらない案内は出さない（ご指示・2026/11/14）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* 「左によりすぎて、幅いっぱいに綺麗に作れてません」
     「横スクロール不要なものは、横スクロールしてという説明などは無しに」 */
  /* ★2026/11/16：種と他を分け、日づけの欄を足したので、
       少しはみ出します（ご指示「他の項目からは、少しはみ出ても仕方ない
       ものとしますので、スクロールできることや、横画面推奨を載せてください」）。 */
  /* ★2026/11/23：横に動かさずに、ぜんぶ見えるようにしました（ご指示
       「表はしっかり、金額面などは1画面で見えるような形に整えてくれないと困ります」）。 */
  t(/\.scroll\.tbl table\{table-layout:fixed;width:100%;min-width:354px\}/.test(css),
    '★★★表は、横に動かさずに ぜんぶ見える');
  t(/横にスクロールできます（横画面推奨）/.test(app),
    '★★★横に流れることと、横画面推奨を、先に書いてある');
  t(!/\.scroll\.tbl table\{table-layout:fixed;width:auto\}/.test(css),
    '　 前の「中身の幅のまま」は残っていない');
  t(/function snoteFit\(\)/.test(app)
    && /n\.hidden = \(box\.scrollWidth <= box\.clientWidth \+ 1\);/.test(app),
    '★★★動かせないときは、「横にスクロールできます」を出さない');
  t((app.match(/snoteFit\(\);/g) || []).length >= 3,
    '　 画面を作ったとき・向きを変えたとき・字が届いたときに、見直す');
}

console.log('■ 乗り場のプルダウンが、からっぽにならない（ご指摘・2026/11/14）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  /* 「このオプションなしとはどういうことでしょうか」
     iPhone は、中身が1つも無いプルダウンを押すと
     「オプションなし」という画面を出します。
     中身を入れたあとに その場所を作り直していたため、
     【直近の記録】の中のものが、毎回 からっぽになっていました。 */
  t(/function placeSelFill_\(\)/.test(app), '★★★中身を入れる係がある');
  const a1 = app.indexOf("if (pt) pt.innerHTML =");
  const a2 = app.indexOf('placeSelFill_();', a1);
  t(a1 > 0 && a2 > a1 && a2 - a1 < 1200,
    '★★★作り直した「あと」に、中身を入れ直している');
  t((app.match(/placeSelFill_\(\);/g) || []).length >= 2,
    '　 画面を組み立てる前と、あとの両方で呼んでいる');
  t(!/\[\$\('#ktPlace'\), \$\('#ktPlace2'\)\]\.forEach\(function \(kpl\) \{\s*\n\s*if \(!kpl\) return;\s*\n\s*kpl\.innerHTML = placeOptions\(\);[\s\S]{0,120}\}\);\s*\n\s*const kcl/.test(app),
    '　 前の「入れてから作り直す」書き方は残っていない');
}

console.log('■ 【仕掛けを起こす】は、まーく様だけ（ご質問・2026/11/14）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  /* 「仕掛けを起こすというのは、僕だけのアカウントの表示になってますか？」
     仕組みの手当てなので、乗務員の方々には出しません。 */
  const bar = app.slice(app.indexOf('function gasWakeBar()'),
                        app.indexOf('function gasWakeBar()') + 1800);
  t(/if \(!\(ME\.profile && ME\.profile\.is_admin\)\) return '';/.test(bar),
    '★★★赤い帯は、まーく様だけに出る');
  /* ★【もっと】は全画面の ます目になりました（ご指示・2026/11/25）。
       札の名前が fsrow → msrow に変わっています。 */
  t(/\(\(ME\.profile && ME\.profile\.is_admin && gasInfo && gasInfo\.exec\)\s*\n?\s*\?[\s\S]{0,160}'<a class="msrow wake"/.test(app),
    '★★★【もっと】の【仕掛けを起こす】も、まーく様だけ');
  /* ★2026/12/03：【みんな】は上のメニューへ移しました（みなさんに出したまま）。
       【仕掛けを起こす】だけが まーく様だけ、という形は変わりません。 */
  t(!/data-t="mina"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '　 【みんな】のページは、もう無い（2026/12/07）');
}

console.log('■ ふきだしに、自由に足せる（ご指示・2026/11/14）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8');
  /* 「吹き出しに追加したい一言 みたいな検索枠も付けて
       自由にふやせるようにしてください」 */
  t(/placeholder="吹き出しに追加したい一言"/.test(app),
    '★★★入れる枠がある（そのままの言い方で）');
  /* ★2026/11/17：【お知らせ】の一番上に移しました
       （ご指示「これは、お知らせのページに移動してください」）。 */
  /* ★一番上は「お知らせ」になりました（ご指示・2026/11/25）。
       ふきだしの欄は、そのすぐ下です。 */
  t(/function paneSays\(\)/.test(app) &&
    /news: \(\) => paneNews\(\) \+ paneSays\(\)/.test(app),
    '★★★【お知らせ】の画面に、ふきだしの欄が出る');
  t(!/in: \(\) => paneSays\(\)/.test(app), '★★★【記録】の画面には、もう出さない');
  /* ★探さなくても行けること（ご質問・2026/11/14
       「ふきだし追加したい時のやつ、どこにあるんですか？」）。
     【記録】の一番下にあって、見つけられませんでした。 */
  t(/tab = 'news'; tabSave\(\); msg = ''; render\(\);[\s\S]{0,260}getElementById\('sayCard'\)/
    .test(app),
    '★★★ふきだしを押すと、【お知らせ】を開いて そこへ行ける');
  t(/id="sayCard"/.test(app), '　 行き先の目じるしがある');
  t(/吹き出しをタップすると、この画面が開きます。/.test(app), '　 画面にも、そう書いてある');
  t(/db\.from\('says'\)[\s\S]{0,80}\.insert\(/.test(app), '★★★足したものを、台帳に入れる');
  t(/db\.from\('says'\)[\s\S]{0,80}\.delete\(\)/.test(app), '　 消すこともできる');
  /* 「既にある吹き出し内容の修正もできるようにしてください」 */
  t(/async function sayUpdate\(id, t\)/.test(app)
    && /db\.from\('says'\)[\s\S]{0,90}\.update\(\{ text: t \}\)/.test(app),
    '★★★すでにあるひとことを、直せる');
  /* ★「ほめ・ぼやき」は、まーく様に選ばせません（ご指示・2026/11/13
       「ほめ、ぼやきとかはいりません」）。
       ただし交互に出す決まりは守るので、少ないほうへ こちらで入れます。 */
  t(app.indexOf('data-saykind') === -1, '★★★ほめ・ぼやきの選びは、無くなっている');
  t(/function sayAutoGood_\(\)/.test(app) &&
    /\.insert\(\{ text: t, good: sayAutoGood_\(\), user_id: ME\.id \}\)/.test(app),
    '★★★どちらに入れるかは、こちらで釣り合うように決める');
  t(/<h2>吹き出しの一言を追加<\/h2>/.test(app),
    '★★★見出しは「吹き出しの一言を追加」');
  t(!/>ほめ<\/button>/.test(app) && !/>ぼやき<\/button>/.test(app),
    '　 ほめ・ぼやきのボタンは出ていない');
  t(/data-sayedit=/.test(app) && />編集</.test(app), '　 行ごとに【直す】が出る');
  /* ★すでに台帳へ写したあとでも、足したひとことが出るようにします。
       同じものが入っていれば、何もしません（二重に入れない）。 */
  t(/insert into public\.says \(text, good, user_id\)[\s\S]{0,260}not exists/.test(sql),
    '★★★あとから足したひとことも、台帳へ入る（二重には入れない）');
  t(/create policy says_update[\s\S]{0,220}user_id = auth\.uid\(\) or public\.is_admin\(\)/.test(sql)
    && /grant update \(text, good\) on public\.says to authenticated;/.test(sql),
    '★★★直せるのも、本人と まーく様だけ（台帳の側でも止める）');
  /* 「ふきだしがはみ出さない最大サイズまでの文字数指定して」 */
  t(/const SAY_MAX = 34;/.test(sh),
    '★★★入る字数は34文字（2026/11/22・2行にして読める最大）');
  /* 小さくしすぎない。暗い車内では、9pxより小さいと読めません */
  t(/const SAY_MIN_PX = 9;/.test(sh), '★★★9pxより小さくはしない（読めなくなる）');
  /* ★大きさの合わせ直しは、3段がまえ（2026/11/14）。
       ①いちばん幅を食うものに合わせる ②いま出す字でも確かめる
       ③それでもはみ出すなら、比で一発で合わせる
       ＋ ふきだしの幅が決まったときに、もう一度 合わせ直す */
  t(/function sayShrink\(t, size\)/.test(sh), '★★★はみ出したら、比で一発で合わせる');
  t(/sayShrink\(t, size\);/.test(sh), '　 いま出す字にも、それを通す');
  t(/new ResizeObserver\(/.test(sh) && /ro\.observe\(mount\)/.test(sh),
    '★★★ふきだしの幅が決まったときに、合わせ直す');
  t(/maxlength="\$\{max\}"/.test(app) && /\[\.\.\.t\]\.length > max/.test(app),
    '★★★それより長い字は、入れられない');
  t(/id="sayLeft"/.test(app) && /max - \[\.\.\.sayText\]\.length/.test(app),
    '　 あと何文字かが、打ちながら分かる');
  /* はじめから入っている分も、直せるように台帳へ写す */
  t(/if \(!says\.length && ME\.profile && ME\.profile\.is_admin/.test(app),
    '★★★はじめの分も、台帳へ写して直せるようにする');
  t(/_sayB = b\.length \? b : SAY_BAD;/.test(sh),
    '★★★台帳に入っていれば、そちらだけを出す（二重に出さない）');
  /* まーく様が足されたひとこと（ご指示・2026/11/14） */
  ['松田ァー！誰を乗せてるゥー！','新世界(大阪)の神だァ！','ロングゥー？ふざけるなァ！',
   '出た！合わせてロングマァン！']
    .forEach(function (x) {
      t(sh.indexOf("'" + x + "'") !== -1, '　 「' + x + '」が入っている');
      t([...x].length <= 14, '　 　その字数も14以内', [...x].length);
    });
  t(/function canDelSay\(x\)/.test(app)
    && /x\.user_id === ME\.id \|\| \(ME\.profile && ME\.profile\.is_admin\)/.test(app),
    '★★★消せるのは、足した本人と まーく様だけ（画面の側）');
  t(/create policy says_delete[\s\S]{0,160}user_id = auth\.uid\(\) or public\.is_admin\(\)/.test(sql),
    '★★★台帳の側でも止まっている（片方だけでは守りにならない）');
  t(/create table if not exists public\.says/.test(sql), '　 棚を作る文がある');
  t(/alter table public\.says enable row level security/.test(sql), '　 守りが入っている');
  /* 交互に出す決まりは、足しても こわれないこと */
  t(/function sayAddSet\(bad, good\)/.test(sh)
    && /_sayG = g\.length \? g : SAY_GOOD;/.test(sh),
    '★★★足したぶんも、ぼやき・ほめに分けて持つ');
  t(/const arr = \(_sayTurn\+\+ % 2 === 0\) \? _sayB : _sayG;/.test(sh),
    '★★★足しても、交互に出る');
  t(/_sayWidest = '';/.test(sh), '　 足したら、幅も測り直す');
  /* まーく様がお決めになったひとこと（ご指示・2026/11/14） */
  ['やってんねぇ！','ドリーマーやな！','ええやん！','ぃやぁ～！','やるんだな…！ライナー…！今…！ここで…ッ！',
   '良い人生でした','ﾌｩｰﾝ、そうだねｪｰ','おぅ、しばくぞぉ？','ええとこ行っとるやん！',
   'ドパらせてくれぇ！'].forEach(function (x) {
    t(sh.indexOf("'" + x + "'") !== -1, '　 「' + x + '」が入っている');
  });
}

console.log('■ ふきだしのひとことが、最後まで読める（ご指示・2026/11/14）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  /* ご指示「題を小さくして、幅をゆずる」
     ひとことが「エアコン、ちょうどえ…」と切れていました。 */
  /* ★字の大きさを小さくするより、字と字のすき間を詰めるほうが、
       題は読みやすいまま 幅だけが縮みます（ご質問・2026/11/14）。 */
  t(/--logo:clamp\(13px,4\.4vw,24px\)/.test(css),
    '★★★題は、字づめをキュッとして幅をゆずった');
  t(/h1\.dn\{letter-spacing:\.05em\}/.test(css),
    '★★★題の字づめを詰めた（.17em → .05em）');
  t(/\.saymount \.face\{width:30px/.test(css),
    '　 顔とすき間も、少し詰めてゆずった');
  t(/rg\.getBoundingClientRect\(\)\.width > t\.getBoundingClientRect\(\)\.width - 0\.6/
    .test(sh),
    '★★★はみ出しは、小数のまま測る（整数だと 0.6px の切れを見逃す）');
  t(/while \(over\(\) && size > SAY_MIN_PX/.test(sh),
    '　 入るまで、字を小さくする');
  /* ★ふきだしの置き場所は、もう測りません（ご指摘・2026/11/16
       「ふきだし、バグって表示が画像のように色々ズレてしまってます」）。
     測ってから並べ替えていたので、開くたびに場所が変わっていました。
     いまは「題と≡が1行目、顔とふきだしが2行目」と決め打ちです。 */
  t(!/saywide/.test(sh) && !/saywide/.test(css),
    '★★★開くたびに場所が変わる仕掛けは、もう無い');
  /* ★2026/11/16 のご指示
       「顔とふきだしは、ロゴの右横にしてほしいです
         幅がどうしても難しいなら TAXI / NOTE などにして、
         もっと、ロゴをぎゅっとしてください」 */
  t(/\.hmain\{flex-wrap:nowrap;/.test(css), '★★★題・顔とふきだし・≡ を、1行に並べる');
  t(/\.hmain > h1\{flex:none;min-width:0;width:min-content/.test(css),
    '★★★題は2段（TAXI / NOTE）にして、いちばん細くする');
  t(/\.hmain > \.saymount\{flex:1 1 0/.test(css),
    '★★★顔とふきだしは、題の右横で のこりの幅ぜんぶ');
  t(/\.saymount \.bubble \.t\{[^}]*text-overflow:ellipsis/.test(css),
    '★★★9pxまで小さくしても入らないときは、おしりを「…」にする');
  t(/@media\(max-width:360px\)\{[^}]*--logo:clamp\(10px/.test(css.replace(/\n/g, '')),
    '★★★一番 細い機種では、題をさらに ぎゅっとする');
}

console.log('■ 割合の帯の数字が、帯からはみ出さない（2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* 細い機種（320px）では 14.3% でも 22px しかなく、
     「14.3%」の字（約30px）が帯から はみ出して切れていました。 */
  t(/container:band-segment \/ inline-size/.test(css) &&
    /@container band-segment \(min-width:3\.5em\)/.test(css) &&
    /\.bandbar > span > i\{display:none/.test(css),
    '画面幅ではなく色帯の実幅で、数字が入るときだけ表示する');
  t(!/p >= \(big \? 7 : 12\)/.test(app),
    '　 前の「割合で決める」書き方は残っていない');
  t(/\.bandbar span\{[^}]*overflow:hidden/.test(css),
    '　 それでも はみ出したら、帯の中で止める');
}

console.log('■ 雨雲レーダーの動き（ご指摘・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  /* 「このマップだと雨雲の動きわかりづらいのですが」 */
  /* ★2026/11/15 のご指示で「いま〜3時間後」に変えました */
  t(/mi > 0 && mi <= 60 && mi % 10 === 0/.test(app),
    '★★★1時間後までは、10分きざみで出す');
  t(/mi > 60 && mi <= 215/.test(app), '★★★3時間後を必ず越えるところまで出す');
  t(/\/3000\$\/\.test\(b\)/.test(app),
    '★★★1〜6時間後を持っている出し元を使う（前は空でした）');
  t(/t\.setOpacity\(k === i \? \.85 : 0\)/.test(app),
    '　 見せる1枚だけ濃くする（毎回 読み直さない）');
  t(/id="radarPlay"/.test(app) && />とめる</.test(app) && /'うごかす'/.test(app),
    '★★★とめる・うごかすボタンがある');
  t(/function radarStop\(\)\{/.test(app)
    && /clearInterval\(radarMap\._radarTimer\)/.test(app),
    '★★★ほかの画面に移ったら、こま送りを止める（電池を食わない）');
  t(!/if \(tab === 'hot'\) radarBoot\(\); else radarMap = null;/.test(app),
    '　 前の「止めずに捨てる」書き方は残っていない');
  /* ★「3時間後まで」と決め打ちで書いていたので、
       1時間ぶんしか出ていないのに そう書いていました（ご指摘・2026/11/16
       「矛盾したことは全ページ通して絶対に書かないでください」）。 */
  t(!/いまから3時間後までの雨雲です/.test(app),
    '★★★決め打ちの「3時間後まで」は、もう書いていない');
  t(/id="radarRange"/.test(app) && /'いまから ' \+ radarWhen/.test(app),
    '★★★出せた所までを数えてから、画面に書く');
  t(/雨が降っていないときは、地図だけが映ります/.test(app),
    '　 雨雲が1つも無いときのことも、書いてある');
  {
    const cs = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    /* ★「白い線」は、絵と絵のつぎ目でした（ご指摘・2026/11/16）。
         ① 地図そのものへの色づけ（filter）をやめ、上から幕をかける
         ② 絵を にじませずに引きのばす
       の2つで消えることを、実際に測って確かめました。 */
    t(!/\.wxmap \.basemap\{filter:/.test(cs) &&
      !/\.wxmap \.leaflet-tile-pane\{filter:/.test(cs),
      '★★★地図そのものへの色づけは、やめた（つぎ目に線が出るため）');
    t(/\.wxmap \.mapveil\.v1\{[^}]*mix-blend-mode:saturation/.test(cs),
      '★★★上から幕をかけて、色を落とす');
    t(/\.wxmap \.mapveil\.v2\{[^}]*rgba\(3,7,16/.test(cs), '　 もう1枚で、暗くする');
    t(/\.wxmap \.leaflet-tile-pane img\{image-rendering:pixelated\}/.test(cs),
      '★★★絵を にじませずに引きのばす（つぎ目の線が消える）');
    t(/\.leaflet-container\{background:#060B16\}/.test(cs),
      '　 地図の下じきも、暗くしておく');
    t(/m\.createPane\('rain'\)/.test(app) && /pane: 'rain'/.test(app),
      '★★★雨雲は、幕より上の層に置く（暗くならない）');
    t(/v1\.className = 'mapveil v1'/.test(app) && /v2\.className = 'mapveil v2'/.test(app),
      '　 幕を、地図に置いている');
  }
}

console.log('■ 読み込み中の絵（ご指示・2026/11/13）');
{
  const html  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const adm   = fs.readFileSync(path.join(W, 'admin.html'), 'utf8');
  const css   = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* 「透過の人物が中心で／背景にはははをうごかして表示して／
       さらなる背景に画像のような集中線の動きを出してください」 */
  t(/<div class="bootart">/.test(html), '★★★読み込み中の画面に、絵が入っている');
  t(/<img class="bkira" id="bootFace" src="img\/dai\.png"/.test(html),
    '★★★まん中は、いただいた透過の絵');
  t(/function bootFace\(\)/.test(fs.readFileSync(path.join(W, 'shared.js'), 'utf8')),
    '★★★読み込み中の絵も、でたらめに1人');
  t(/id="bootName"/.test(html) && /id="bootSay"/.test(html),
    '★★★だれなのかと、その人のひとことを出す');
  t(fs.existsSync(path.join(W, 'img', 'kira.png')), '　 その絵が、ちゃんと置いてある');
  t((html.match(/<span class="h\d">は<\/span>/g) || []).length >= 6,
    '★★★背景に「は」が並ぶ');
  t(/@keyframes bha\{/.test(css) && /animation:bha /.test(css),
    '★★★「は」が動く');
  t(/class="blines"/.test(html) && /repeating-conic-gradient/.test(css),
    '★★★さらに後ろに、集中線がある');
  t(/@keyframes bspin\{/.test(css) && /animation:bspin /.test(css),
    '★★★集中線が動く');
  t(/<div class="bootmsg">読み込んでいます…<\/div>/.test(html),
    '　 「読み込んでいます…」も残っている');
  t(/prefers-reduced-motion:reduce\)\{\s*\.blines,\.bstage:before,\.bha span,\.bkira\{animation:none\}/
    .test(css), '　 動きを減らす設定の方には、動かさずに出す');
  t(/<div class="bootart">/.test(adm), '　 管理の画面にも、同じ絵が入っている');
  /* ★四角く切り取らないこと（肩が真横で切れ、集中線も四角く見えました） */
  t(!/\.bstage\{[^}]*overflow:hidden/.test(css),
    '★★★四角く切り取らない（肩が真横で切れないように）');
  /* ★下見用のページにも、絵のフォルダをそろえること。
       /preview/ から開くので、無いと読み込み中の絵が出ません。 */
  t(fs.existsSync(path.join(W, 'preview', 'img', 'kira.png')),
    '★★★下見用のページにも、絵が置いてある');
}

console.log('■ 記録の表と、色の決まり（ご指示・2026/11/12）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');

  /* ① 並びは、記録用スプレッドシートと同じ */
  /* ★2026/11/16：種と他を分け、日づけの欄を足しました。
       並びは 日→名→付→待→発→金→乗→種→他→操作 です。 */
  const cols = ((app.match(/const TBL_COLS = \[[\s\S]*?\n\];/) || [''])[0]
    .match(/n:'([^']+)'/g) || []).map(x => x.slice(3, -1));
  t(cols.join('/') === '日/名/付/待/発/金/乗/種/他',
    '★★★並びは 日→名→付→待→発→金→乗→種→他', cols.join('/'));
  t(/<th class="ops">修正<br>削除<\/th>/.test(app), '　 修正・削除は、いちばん右');

  /* ------------------------------------------------------------
   *  ★表の並びと見た目（ご指示・2026/11/16）
   *    「スプシにならって(順序は逆) まず、日付が新しいものが上に来る形にして
   *      順番は、エリア順でわけてください
   *      また、ドン〇〇や、新地〇〇なども、順番が1が先に来て、
   *      番号が多いものが下に来る形にしてください」
   *    「金額は右揃えにしてください」
   *    「種・他がはみ出てます しっかり直してください
   *      ホテルとかはタグ付けするにしてもしっかり分けてください」
   *    「新規の記録を1番上にしてください」
   * ---------------------------------------------------------- */
  t(/function tableSort\(list\)/.test(app), '★★★表の並びを決める係がある');
  t(/tableSort\(tblFilter\(visible\(\)\)\)/.test(app),
    '★★★表は、絞り込みを通してから、その並びで出している');
  t(/function placeKey\(/.test(app) && /\('0000' \+ d\)\.slice\(-4\)/.test(app),
    '★★★乗り場の数字は、数として比べる（ドン2 → ドン15）');
  t(/td class="n c-fare/.test(app), '★★★金額の欄に、しるしを付けている');
  t(/\.scroll\.tbl td\.c-fare\{text-align:right/.test(css),
    '★★★金額は右にそろえる');
  /* ★種と他は、別々の欄にしました（ご指示・2026/11/16
       「他の文章が長くなる可能性があるため 種と他は、やっぱりわけてください」） */
  t(/\.scroll\.tbl th:nth-child\(8\),\.scroll\.tbl td\.c-meth\{width:40px/.test(css),
    '★★★種（乗せ方）は、それだけの欄');
  t(/\.scroll\.tbl th:nth-child\(9\),\.scroll\.tbl td\.c-note\{width:38px/.test(css),
    '★★★他（書きそえ）も、それだけの欄');
  t(/class="c-meth"/.test(app) && /class="ja c-note"/.test(app),
    '　 どちらも、別の欄に出している');
  t(/<tr class="ahead">/.test(app), '★★★エリアの区切りを入れる');
  t(/function newestId\(\)/.test(app) && /<i class="nw">新<\/i>/.test(app),
    '★★★最後に入れた記録に「新」を付ける');

  /* ------------------------------------------------------------
   *  ★並べ替えと絞り込み（ご指示・2026/11/16）
   *    「名 付 待 発 金 乗 種･他
   *      これらは、スプシと同じく、フィルタをかけられるようにして、
   *      並び替えをできるようにしてください
   *      並び順のデフォルトは、新しい登録が上から順にしてください」
   * ---------------------------------------------------------- */
  t(/const TBL_COLS = \[/.test(app), '★★★欄の一覧がある');
  t(/data-sort="/.test(app) && /\.thb\{/.test(css),
    '★★★見出しを押すと、その欄で並べ替えられる');
  t(/function tblSortSet\(k\)/.test(app) && /tblSort\.d = -tblSort\.d/.test(app),
    '　 もう一度 押すと、逆さまになる');
  t(/\{ k: 'made', d: -1 \}/.test(app),
    '★★★既定は「新しい登録が上」（入れた時刻の順）');
  t(/data-fil="/.test(app) && /function tblFilter\(list\)/.test(app),
    '★★★欄ごとに、絞り込みができる');
  t(/id="tblFilClr"/.test(app), '　 絞り込みを解除できる');
  t(/localStorage\.setItem\(TBL_SORT_KEY/.test(app) &&
    /localStorage\.setItem\(TBL_FIL_KEY/.test(app),
    '　 並べ方と絞り込みは、その端末が覚える');
  t(/again\.setSelectionRange/.test(app),
    '★★★絞り込みを打っている最中に、カーソルが飛ばない');

  /* ★並びを、app.js の中身そのままで動かして確かめます。
       検査のほうに書き写すと、本物を直し忘れても気づけません。 */
  {
    const src = ('/*' + (app.match(/--tsort-start--[\s\S]*?--tsort-end--/) || [''])[0] + '*/')
      .replace(/^\/\*--tsort-start--/, '/*').replace(/--tsort-end--\*\/$/, '*/');
    t(src.length > 100, '★★★並びの係を、app.js から取り出せる');
    const CAT_ORDER = ['北7', '北4', '北他', 'ﾐﾅﾐ', '関空', 'ﾊﾞﾗｼ', 'ほか'];
    const toHalfW = v => String(v || '');
    const canonPlace = v => String(v || '');
    const recCat = r => (/新地\s*7(?!\d)/.test(r.place) ? '北7'
      : /新地/.test(r.place) ? '北他' : /ドン/.test(r.place) ? 'ﾐﾅﾐ' : 'ほか');
    const isUnk = v => (v == null || v === '');
    const tsuke = r => r.dep;
    const kana = v => String(v || '');
    const fmtD = v => String(v || '');
    const mk = (sort) => new Function('CAT_ORDER', 'toHalfW', 'canonPlace', 'recCat',
      'tblSort', 'isUnk', 'tsuke', 'kana', 'fmtD',
      src + '; return tableSort;')(CAT_ORDER, toHalfW, canonPlace, recCat,
      sort, isUnk, tsuke, kana, fmtD);
    const ROWS = [
      { date: '2026-11-10', place: 'ドン15', dep: 20, made: '2026-11-10T01:00:00', fare: 900 },
      { date: '2026-11-12', place: 'ドン15', dep: 20, made: '2026-11-12T01:00:00', fare: 5000 },
      { date: '2026-11-12', place: 'ドン2',  dep: 20, made: '2026-11-12T02:00:00', fare: null },
      { date: '2026-11-12', place: '新地7',  dep: 20, made: '2026-11-12T03:00:00', fare: 300 },
      { date: '2026-11-12', place: '新地1',  dep: 20, made: '2026-11-16T09:00:00', fare: 800 }
    ];
    /* ① 既定は「新しく入れたものが上」（ご指示・2026/11/16） */
    const L0 = mk({ k: 'made', d: -1 })(ROWS).map(r => r.place);
    t(L0[0] === '新地1', '★★★既定は、新しく入れたものが上', L0.join(' / '));
    t(L0[4] === 'ドン15', '　 入れたのが古いものが、下', L0.join(' / '));
    /* ② 日づけで並べたときは、日 → エリア → 乗り場の番号 の順 */
    const L = mk({ k: 'date', d: -1 })(ROWS).map(r => r.date.slice(5) + ' ' + r.place);
    t(L[0] === '11-12 新地7', '★★★一番上は、新しい日の「北7」', L.join(' / '));
    t(L[1] === '11-12 新地1', '　 次は「北他」', L.join(' / '));
    t(L[2] === '11-12 ドン2' && L[3] === '11-12 ドン15',
      '★★★ドン2 が ドン15 より上（字ではなく、数で比べている）', L.join(' / '));
    t(L[4] === '11-10 ドン15', '★★★古い日は、一番下（新しい日が上）', L.join(' / '));
    /* ③ 金で並べたとき、「不明」は どちら向きでも いちばん下 */
    const up = mk({ k: 'fare', d: 1 })(ROWS).map(r => r.fare);
    const dn = mk({ k: 'fare', d: -1 })(ROWS).map(r => r.fare);
    t(up[0] === 300 && up[4] === null,
      '★★★小さい順でも、不明は いちばん下', JSON.stringify(up));
    t(dn[0] === 5000 && dn[4] === null,
      '★★★大きい順でも、不明は いちばん下（0として上に出さない）', JSON.stringify(dn));
  }
  t(app.indexOf('<th class="ops">修正<br>削除</th>') > app.indexOf('const TBL_COLS'),
    '★★★修正・削除が、表の右端（ご指示・2026/11/12）');
  /* ★8つの欄が、390px の画面に ぜんぶ入る（ご指示・2026/11/13
       「この微妙に右が見切れてのが嫌なので 映せるなら映して欲しいですし、
         どうしても無理なら、見切れない幅調整をしてください」）。
       前は 9つの欄のころの幅が残っていて、合計 514px ありました。 */
  {
    const wm = {};
    /* 「th:nth-child(2),th:nth-child(4){width:32px}」のように
       まとめて書いてある分も、ぜんぶ拾います */
    (css.match(/\.scroll\.tbl th:nth-child\(\d\)[^{]*\{width:\d+px/g) || [])
      .forEach(function (x) {
        const w = +x.match(/\{width:(\d+)px/)[1];
        (x.match(/nth-child\((\d)\)/g) || []).forEach(function (c) {
          wm[c.replace(/\D/g, '')] = w;
        });
      });
    const ops = (css.match(/\.scroll\.tbl th\.ops[^{]*\{width:(\d+)px/) || [])[1];
    const pad = (css.match(/\.scroll\.tbl th,\.scroll\.tbl td\{[^}]*padding:6px (\d+)px/) || [])[1];
    /* ★2026/11/16：日づけの欄を足し、種と他を分けたので 10欄になりました。
         390px には収まりませんが、横にスクロールできます（ご指示）。 */
    const driverWidth = Number((css.match(/--crew-column:(\d+)px/) || [])[1]);
    const cols = [wm[1], driverWidth, wm[3], wm[4], wm[5], wm[6], wm[7], wm[8], wm[9], +ops];
    const sum  = cols.reduce(function (t, v) { return t + (v || 0); }, 0)
               + 10 * 2 * (+pad || 0) + 12;
    t(cols.every(function (v) { return v > 0; }),
      '　 10の欄すべてに、幅が決まっている', cols);
    t(sum <= 460, '★★★表の幅は、横画面に収まる大きさ', sum);
    t(/\.scroll\.tbl \.mtag\{font-size:9\.5px/.test(css),
      '　 種のタグは、表の中では小さくする');
  }
  t(/>修正</.test(app) && />削除</.test(app), '★★★「修正」「削除」という名前');
  const tbl = app.slice(app.indexOf('function tableHTML'), app.indexOf('const KANA_SHORT'));
  t(!/>編集</.test(tbl) && !/>消す</.test(tbl), '　 表に、前の「直す」「消す」は残っていない');

  /* ② 日づけは、どの行にも出します（2026/11/16）。
       並びの既定が「新しく入れた順」になり、日づけの見出し行が
       出なくなったので、いつの記録か分からなくなるためです。 */
  t(/class="c-date /.test(app), '★★★日づけは、どの行にも出す');
  t(/if \(byDate && r\.date !== last\)/.test(app),
    '　 日づけで並べたときだけ、日づけの見出し行も出す');
  t(/class="dhead /.test(app), '　 その見出しの行がある');
  /* ★日が変わるところに、1行ぶんの空きを入れます（ご指示・2026/11/16
       「日付をまたぐさい、日付の境目の高さ空白を、ほかと同じくらいの
         高さ分あけて、区切りがわかるようにしてください」） */
  t(/if \(last\) head \+= '<tr class="dgap">/.test(app),
    '★★★日が変わるところに、空きの行を入れる');
  t(/\.scroll\.tbl tr\.dgap td\{height:42px;padding:0;border:0;background:none\}/.test(css),
    '★★★その空きは、ふつうの1行ぶんくらい（線も背景も付けない）');
  t(/if \(last\) head/.test(app),
    '　 一番上の日の前には入れない（見出しのすぐ下なので要らない）');

  /* ③ 削除は、2回たずねる */
  const del = app.slice(app.indexOf('async function delRec'), app.indexOf('async function delRec') + 1200);
  t((del.match(/confirm\(/g) || []).length >= 2,
    '★★★削除は2回たずねる（1回で誤って消えない）');
  t(/本当に削除/.test(del), '　 2回目は、はっきり念を押す');

  /* ④ 人ごとの色・金額の色 */
  /* ★色を付けるのは、いちばん左の名前の欄だけ（ご指示・2026/11/12
       「色変えは、1番左の、名前部分のみ色変えしてください」） */
  ['w-dai','w-shun','w-kaito','w-ana','w-jin','w-mark'].forEach(function (c) {
    t(new RegExp('td\\.' + c + '\\s*\\{background:#').test(css), '★★★人の色：' + c);
  });
  t(!/tr\.w-dai\s+td\{background/.test(css), '★★★行ぜんたいは、もう塗らない');
  ['f1','f2','f3','f4','f5'].forEach(function (c) {
    t(new RegExp('\\.' + c + '\\{color:#').test(css), '★★★金額の色：' + c);
  });
  t(/function fareCls/.test(app), '　 金額の色を決める係がある');
  /* ★待ち時間の色（ご指示・2026/11/12「10分以内は薄い青、30分以内は薄い灰」） */
  t(/function waitCls/.test(app), '★★★待ち時間の色を決める係がある');
  t(/n <= 10\) return 'wt1'/.test(app) && /n <= 30\) return 'wt2'/.test(app),
    '★★★10分以内と30分以内で、色を分ける');
  t(/\.wt1\{color:#/.test(css) && /\.wt2\{color:#/.test(css), '　 その見た目も入っている');
  t(/<td class="n ' \+ waitCls\(r\.wait\)/.test(app), '★★★待ちの欄に、その色が付く');
  t(/n < 1000\)  return 'f1'/.test(app) && /n < 20000\) return 'f4'/.test(app),
    '★★★金額の区切りが、スプレッドシートと同じ');

  /* ⑤ 営業曜日の区分（平日／金・祝前日／土／日・祝） */
  t(/function dayCls/.test(sh) && /JP_HOLIDAYS/.test(sh), '★★★営業曜日の区分がある');
  ['d-wd','d-fri','d-sat','d-sun'].forEach(function (c) {
    t(new RegExp('tr\\.dhead\\.' + c + '\\s*td\\{background:#').test(css), '★★★曜日の色：' + c);
  });
  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext('const pad = n => String(n).padStart(2,"0");' +
    sh.slice(sh.indexOf('const JP_HOLIDAYS'), sh.indexOf('/*\n * いま「どの夜」')), box);
  const D = d => vm.runInContext('dayCls("' + d + '")', box);
  t(D('2026-11-11') === 'd-wd',  '★★★水曜は 平日', D('2026-11-11'));
  t(D('2026-11-13') === 'd-fri', '★★★金曜は 金・祝前日', D('2026-11-13'));
  t(D('2026-11-14') === 'd-sat', '★★★土曜は 土', D('2026-11-14'));
  t(D('2026-11-15') === 'd-sun', '★★★日曜は 日・祝', D('2026-11-15'));
  t(D('2026-11-23') === 'd-sun', '★★★祝日（11/23）も 日・祝', D('2026-11-23'));
  t(D('2026-11-02') === 'd-fri', '★★★祝前日（11/2・文化の日の前）は 金と同じあつかい', D('2026-11-02'));

  /* 月半ばまでは実績のある営業日まで、締め後は15日までを累積表示。 */
  t(/const PERIOD_DEF = 'auto';/.test(app), '★★★期間の初期値は営業日から自動判定する累積表示');
  t(/period = \{ mode: PERIOD_DEF, from: '', to: '' \}/.test(app), '初期表示は自動の期間');
  t(/period = \{ mode: PERIOD_DEF, from:'', to:'' \}/.test(app), '解除したら期間は自動に戻る');
  t(/period\.mode !== PERIOD_DEF/.test(app), '自動から変えた期間は絞り込みとして扱う');

  /* ⑥-2 期間の選びは「日付だけ」。
         ご指示（2026/11/13）「今期、前期～とかいりません 日付だけを載せる形にして。
         直近のは、スプシと同じく 10/16(金)〜〇/〇(曜)←最新の営業曜日 で
         リアルタイム更新するようにして下さい」
         ここを落とすと、また「今期」という こちらだけの言い方が戻る。 */
  /* 画面に出る字（引用符の中）だけを見ます。
     コメントの中には、ご指示そのままの言葉が残っていてよい。 */
  var appStr = (app.match(/'[^'\n]*'/g) || []).join('\n');
  t(!/今期/.test(appStr), '★★★期間の選びに「今期」と書かない（日付だけ）');
  t(!/前期/.test(appStr), '　 「前期」とも書かない');
  t(!/期間：/.test(appStr), '　 「期間：」という前置きも付けない');
  t(/records\.map\(r => r\.date\)\.filter\(Boolean\)\.sort\(\)/.test(app),
    '　 記録の日付をあつめて、一番新しい営業日を出す');
  t(/periodOptions[\s\S]{0,1400}c\.from <= last && last <= c\.to/.test(app),
    '★★★いま進んでいる期は、おしりを「記録のある一番新しい営業日」にする');
  t(/periodLabel[\s\S]{0,900}last < to/.test(app),
    '　 上に出す表示も、同じところで切る');

  /* ⑥-3 乗り場のプルダウンから、エリア（北・南・他）を選べる。
         ご指摘（2026/11/13）「中カテゴリーの 北、南、他の選択が出来ませんが」 */
  t(/const BIGSEL\s*=/.test(app), '★★★エリアを選ぶための印（BIGSEL）がある');
  t(/<optgroup label="エリア">/.test(app), '★★★乗り場のプルダウンに「エリア」の組がある');
  t(/BIGSEL\s*\+\s*esc\(k\)/.test(app), '　 北・南・他が、選べる形で並ぶ');
  t(/indexOf\(BIGSEL\)\s*===\s*0/.test(app), '★★★選んだら、エリアの絞り込みになる');
  t(/onlyBig\s*=\s*v\.slice\(1\)/.test(app), '　 エリアの絞り込みが入る');

  /* ⑥-4 ≡ と ▼ の中身を入れ替えた（ご指示・2026/11/17
         「▼を押したら、今はアカウント情報、配置向き、管理、ログアウトと
           ありますが それらは全て三の方に移して 逆に、三にあったものは
           ページ内のメニューと同様に ▼を押したら
           5列2段のメニューを表示させてください」） */
  const h3b = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'index.html'), 'utf8');
  t(/function htabsFill\(/.test(app), '★★★▼ の中に、行き先を並べる係がある');
  t(/const src = document\.getElementById\('tabs'\)/.test(app),
    '★★★中身は、ページの中のメニューから作る（元は1つ）');
  /* ★2026/11/24：行き先は、画面の下の帯ひとつにしました
       （同じものを2つ出さないため）。 */
  t(/<nav id="tabs" class="topnav"[^>]*>/.test(h3b), '★★★行き先は、上の帯にある');
  t(!/<nav id="htabs">/.test(h3b), '　 上の帯には、同じ一覧を置かない');
  t(/getElementById\('acctBox'\)[\s\S]{0,1600}sheet\.appendChild\(box\)/.test(app),
    '★★★【もっと】の中に、アカウントのことを移してきている');
  t(/id="acctBox" hidden/.test(h3b), '　 アカウントの箱は、はじめは出さない');
  t(!/data-go="/.test(app), '★★★≡ からは、行き先の行を外した');

  /* ⑥-5 「この地図で合っている」のタグはやめ、初回だけ誘う。
         ご指示（2026/11/13）
           「この地図であっている、というタグがやはりよく分かりません。
             場所入力時、自信を持ってピンを刺せるなら自動処理して欲しいですし、
             不明であれば、ピンを刺してくださいと、各乗り場の初回だけ
             誘導する形にしてください」 */
  t(app.indexOf('この地図で合っている') === -1, '★★★「この地図で合っている」のタグをやめた');
  t(app.indexOf('✓ 地図は合っている') === -1, '　 「✓ 地図は合っている」も出さない');
  t(app.indexOf("$('#f_mapok')") === -1, '　 そのボタンの動きも残っていない');
  t(/function placeKnown\(/.test(app), '★★★もう分かっている乗り場かを見分ける');
  t(/if \(placeOk\(p\)\) return true;/.test(app), '　 一度 地図で開いた名前は、二度と聞かない');
  t(/pkey\(q\) === k[\s\S]{0,60}return true;/.test(app), '　 すでに記録にある名前も、聞かない');
  t(/!placeKnown\(f\.place\) \? `<div class="pnew">/.test(app),
    '★★★はじめての乗り場のときだけ、1行で地図へ誘う');
  t(/はじめての乗り場です。/.test(app), '　 その文が入っている');
  t(/function placeOkAdd\(/.test(app), '　 地図を開いたら、覚える');
  t(/'#f_map', '#f_mappin'/.test(app), '　 どちらの地図を押しても覚える');
  t(/\.pnew\{/.test(css), '　 その1行の見た目がある');

  /* ⑥-6 各選択項目に【リセット】（ご指示・2026/11/13） */
  ['place','dep','fare','wait','method','note'].forEach(function (k) {
    t(app.indexOf('data-clr="' + k + '"') !== -1, '★★★' + k + ' に【リセット】がある');
  });
  t(/document\.querySelectorAll\('\[data-clr\]'\)/.test(app), '　 押したら、その欄だけ空に戻る');
  t(/\.chip\.rst\{/.test(css), '　 【リセット】の見た目がある');

  /* ⑥-7 時間単価（¥/h）はやめた。
         ご指示（2026/11/13）
           「大丸 ￥29,502/h という計算は明らかにおかしいのでやめてください。
             場所によってコンスタントに周回できるわけが無いですし」
         1本を1時間に伸ばした数で、同じ場所をずっと回れる前提でした。
         ここを落とすと、また嘘の数字が画面に戻る。 */
  var shown = (app.match(/'[^'\n]*'|`[^`]*`/g) || []).join('\n')
    .split('mm/h').join('');           /* 雨の強さの単位（mm/h）は、別ものです */
  t(!/\/h(?![0-9A-Za-z])/.test(shown), '★★★画面のどこにも「/h」を出さない');
  t(!/時間単価/.test(shown), '★★★「時間単価」という言い方も出さない');
  t(!/\brate\(/.test(app), '★★★時間単価の計算を、1か所も呼んでいない');
  t(/avg:  F\.length \? sum\/F\.length : 0/.test(app),
    '★★★まとめの「avg」は、1本の平均金額になっている');
  t(/1本の平均金額/.test(app), '　 画面には「1本の平均金額」と出す');
  /* ★4つの数は「過去の記録」の中にあったので、いっしょに外れました
       （ご指示・2026/11/25）。計算のほうは、そのまま残しています。 */
  t(idx.indexOf('平均 時間単価') === -1, '　 古い名札は残っていない');

  /* ⑥-8 一番上の行を、何にも ふさがせない。
         ご指摘（2026/11/13）
           「マップの方が上に来て、上のスクロールが隠れてしまってます。
             全ページ、このようなことが起きてないのか見返してください」
         地図（Leaflet）は 400〜1000 の重なり順を自前で持っています。
         上の行が 50 のままだったので、地図が上にかぶさりました。
         重なり順は1か所で決め、地図は箱の中に閉じこめます。 */
  var zHead = /position:sticky;top:0;z-index:(\d+)/.exec(css);
  t(!!zHead, '★★★一番上の行に、重なり順が決めてある');
  t(zHead && Number(zHead[1]) >= 1100,
    '★★★一番上の行は、地図（1000まで）より上にある', zHead && zHead[1]);
  t(/\.radarmap\{[\s\S]{0,220}isolation:isolate/.test(css),
    '★★★地図の重なり順を、地図の箱の中に閉じこめている');
  var zMod = /\.modal\{[^}]*z-index:(\d+)/.exec(css);
  t(zMod && Number(zMod[1]) > Number(zHead[1]),
    '　 まん中の箱は、一番上の行より さらに上', zMod && zMod[1]);
  var zFab = /\.fab\{position:fixed;z-index:(\d+)/.exec(css);
  t(zFab && Number(zFab[1]) > Number(zHead[1]),
    '　 丸いボタンも、一番上の行より上', zFab && zFab[1]);
  var zTip = /\.tip[^{]*\{[\s\S]{0,200}?z-index:(\d+)/.exec(css);
  t(!zTip || Number(zTip[1]) < Number(zHead[1]),
    '　 ふきだしは、一番上の行より下', zTip && zTip[1]);

  /* ⑥-9 表グラフ：乗り場の名前を切らない／22時までを1画面に。
         ご指摘（2026/11/13）
           「見切れてます、直してください。
             また、22時まではしっかり1画面で見れるように
             がんばってちょうせつしてください」
         長い名前（天満モスバーガー前 など）が、左へはみ出して切れていた。 */
  t(/function wrapLabel\(/.test(app), '★★★名前を、左の欄に収まる行に折り返す');
  t(/function fitLabel\(/.test(app), '　 収まらなければ、字を小さくしていく');
  t(/lines\.map\(\(ln,k\) =>[\s\S]{0,60}<tspan/.test(app), '　 折り返した行を、1行ずつ置く');
  t(!/…/.test(app.slice(app.indexOf('function heatSvg'), app.indexOf('const G_KINDS'))),
    '★★★「…」で切らない（どこの乗り場か分からなくなる）');
  t(/22 - hrs\[0\] \+ 1/.test(app), '★★★22時までの本数から、1時間ぶんの幅を決める');
  /* ★縦画面では、ぜんぶが1画面に収まる幅にします（ご指示・2026/11/24
       「グラフ 縦画面の場合は、表は1画面に収まるようにしてください」）。
     幅を決める係は、どのグラフも gCellW_ 1つにまとめてあります。 */
  t(/function gCellW_\(span, needYoko, pad, loTate, loYoko, hi\)/.test(app),
    '★★★1時間ぶんの幅を決める係が、1つにまとまっている');
  t(/\? Math\.max\(loTate, Math\.min\(hi, Math\.floor\(room \/ n\)\)\)/.test(app),
    '★★★縦画面では、ぜんぶが1画面に収まるまで詰める');
  t(/: Math\.max\(loYoko, Math\.min\(hi, Math\.floor\(room \/ Math\.max\(1, needYoko\)\)\)\)/.test(app),
    '　 横画面では、マスの大きさを優先する');
  t(/gCellW_\(Math\.max\(1, hrs\.length\),[\s\S]{0,120}lw \+ 8, 18, 36, 64\)/.test(app),
    '★★★表グラフも、その係で幅を決める');
  t(/window\.innerWidth/.test(app), '　 いまの画面の広さを見ている');
  t(/const fz1 = Math\.min\(11\.5, Math\.max\(7, \(cw - 5\) \/ dig/.test(app),
    '　 一番大きい金額に合わせて、字の大きさを決める');

  /* ⑥-10 マスの中は「¥〇〇」。「k」は使わない。平均だと書く。
          ご指示（2026/11/13）
            「〇〇Kって書き方は全然馴染みがないので ￥〇〇としてください。
              これは平均なのですか？ そうであれば 平均も必ず載せてください」 */
  t(!/\}k<\/text>|\/100\)\/10\}k/.test(app), '★★★マスに「k（千円）」を使わない');
  t(/>\$\{yen\(c\.avg\)\}<\/text>/.test(app), '★★★マスは「¥〇〇」で、そのまま出す');
  t(/'平均・' \+ c\.n \+ '件'/.test(app), '★★★マスの下に「平均・〇件」と書く');
  t(/マスの数字は1本の平均金額、下は件数です/.test(app), '★★★表の上にも、平均だとはっきり書く');
  t(/一番濃いマスの平均/.test(app), '　 色の案内も「平均」と書く');
  t(/style="font-size:\$\{fz1\}px;fill:/.test(app),
    '　 字の大きさも色も style で指定する（.glab の決まりに負けないため）');

  /* ⑥-11 「¥〇〇/h」は、台帳のどこにも残さない。
          ご指示（2026/11/13）「￥〇〇/h って計算は全部却下です、
          これが含んでいるものは取り除いて、再見直ししてください」
          app.js だけでなく、管理の画面・ログイン画面・マニュアルまで見ます。 */
  ['app.js','admin.js','shared.js','index.html','login.html','say.html',
   'docs/01_セットアップ手順書.html','docs/03_使い方マニュアル.html'].forEach(function (f) {
    var fp = path.join(W, f);
    if (!fs.existsSync(fp)) return;
    var txt = fs.readFileSync(fp, 'utf8');
    /* 字として出るところだけを見ます（説明のコメントは、残してよい） */
    var shown2 = f.slice(-5) === '.html'
      ? txt.replace(/<!--[\s\S]*?-->/g, '')
      : (txt.match(/'[^'\n]*'|`[^`]*`|"[^"\n]*"/g) || []).join('\n');
    t(!/¥[^<\s]*\/h|\d\/h(?![0-9A-Za-z])/.test(shown2), '★★★' + f + ' に「¥〇〇/h」が無い');
    if (f !== 'docs/03_使い方マニュアル.html')
      t(shown2.indexOf('時間単価') === -1, '　 ' + f + ' に「時間単価」と出さない');
  });
  var ad = fs.readFileSync(path.join(W, 'admin.js'), 'utf8');
  t(/>平均運賃<\/th>/.test(ad) && /r\.fares \? yen\(r\.sum \/ r\.fares\)/.test(ad),
    '管理の平均運賃は、運賃の入った乗車の件数を分母にする');
  t(ad.indexOf('金額,時間単価,記録者') === -1, '　 書き出しの列からも外した');

  /* ⑥-12 横棒グラフ：左の日付を短く、表の中身を広く。
          ご指示（2026/11/13）
            「もっと左の日付部分スマートに短くできませんか？
              1番大事なのは表の中身なので、表の中身が1画面で
              できるだけはっきり見られる形に見直してください」 */
  /* ★2026/11/13 に、もう一段つめました（「もっと左をスマートに詰められませんか」） */
  t(/const L = 52, Rp = 12, rowH = \(ds\.length > 7 \? 38 : 54\), TOPH = 30;/.test(app),
    '★★★左の日付の欄をせまく、1行の高さも低くした');
  /* ------------------------------------------------------------
   *  ★「重なり」の帯（ご指示・2026/11/17
   *      「恐らく横グラフ？で、アツい部分の重なりみたいなものを
   *        可視化できるようなシステム構築がされてたと思いますが…
   *        あれを上手く復活させて欲しいのですが」）
   *    ふるくんの引き継ぎのときは 14夜 ならべてありました。
   *    7夜に減らしていたので、縦に見たときの重なりが分からなくなっていました。
   * ---------------------------------------------------------- */
  t(/\.sort\(\)\.reverse\(\)\.slice\(0,14\);/.test(app),
    '★★★夜は14こ ならべる（引き継ぎのときと同じ）');
  t(/const DENS = 52;/.test(app), '★★★「重なり」の帯の場所をとってある');
  t(/if \(a2 < h \+ 1 && c2 > h\) n\+\+;/.test(app),
    '★★★付け待ちを始めてから降ろすまでを、1時間ごとに数えている');
  t(/const dmx = Math\.max\.apply\(null, dens\.concat\(\[1\]\)\);/.test(app),
    '　 一番多い時間を基準にして、帯の高さを決める');
  t(/const top = \(n === dmx && n > 0\);/.test(app),
    '★★★一番 重なっている時間は、色を変える');
  t(/この時間に動いていた \$\{n\}本/.test(app),
    '★★★本数だと分かるように書く');
  t(/お客様の人数ではありません。/.test(app),
    '★★★人数ではないと、はっきり書く（数字を嘘にしない）');
  /* ⑥-12b 横棒グラフ：パッと見て分かる形に（ご指摘・2026/11/13
            「これ、パッと見、よく分からないので もっと視覚的に
              わかりやすく工夫して再見直しできませんか？」） */
  /* ★色は、パーセントの画面と同じ BANDS にそろえました（2026/11/13）。
       同じ「ロング」が画面ごとに別の色だと、見るたびに覚え直すことになります。 */
  /* ★金額は5段階になりました（ご指示・2026/12/07）。
       色と名前は bandOf 1か所で決めるので、画面ごとに食い違いません。 */
  t(/\[bandColor\(r\.fare\), bandName\(r\.fare\)\]/.test(app),
    '★★★帯の色は、1か所（bandOf）で決める（どの画面でも同じ色）');
  t(/k:'W',  n:'ワンメーター'/.test(app) && /k:'LL', n:'超ロング'/.test(app),
    '★★★5段階（ワンメーター〜超ロング）になっている');
  /* ★ショートは 真っ白をやめ、明るいグレーにしました
       （ご指摘・2026/12/07「グラフが白だとまったくパーセンテージが
         見えません。視認性の良いグレーにしてください」）。 */
  t(/c:'#8A94A1'/.test(app) && /c:'#D5DCE5'/.test(app) && /c:'#6BA8FF'/.test(app)
    && /c:'#F0A33B'/.test(app) && /c:'#FF8ACB'/.test(app),
    '　 色は 濃いグレー・薄いグレー・青・オレンジ・ピンク');
  t(!/c:'#FFFFFF'/.test(app), '★★★帯に 真っ白は使わない（数字が読めなくなる）');
  /* ★帯に乗せる字の色は、1か所（BAND_TXT）で決めます。
       5段階の色は どれも明るいので、白い字は読めません
       （ショートの上では1.38倍。下限は4.5倍）。 */
  t(/const BAND_TXT = '#121A28';/.test(app) &&
    /\.bandbar span\{[^}]*color:#121A28/.test(css2()),
    '★★★帯の中の数字は、濃い色（どの帯でも読める）');
  /* ★絵（SVG）の中は style で書く。class（.glab）が白で上書きするため。
       実際に3か所、白いままになっていました。 */
  t(!/text-anchor="middle" fill="#14100A"/.test(app) &&
    (app.match(/fill:' \+ BAND_TXT|fill:\$\{t>\.55\?BAND_TXT/g) || []).length >= 3,
    '★★★絵の中の数字も、必ず style で色を書く（白に上書きされない）');
  {
    /* 5段階 ぜんぶの上で、4.5倍以上あることを測ります */
    const lum = function (h){
      const v = [1, 3, 5].map(function (i){
        const c = parseInt(h.substr(i, 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    };
    const seg = app.slice(app.indexOf('const BANDS = ['), app.indexOf('function fareBand'));
    const cols = (seg.match(/c:'(#[0-9A-Fa-f]{6})'/g) || []).map(function (x){ return x.slice(3, 10); });
    const tx = lum('#121A28');
    let worst = 99;
    cols.forEach(function (c){
      const a = lum(c);
      worst = Math.min(worst, (Math.max(a, tx) + 0.05) / (Math.min(a, tx) + 0.05));
    });
    t(cols.length === 5 && worst >= 4.5,
      '★★★5段階ぜんぶの上で、帯の数字が読める（' + worst.toFixed(1) + '倍）');
  }
  t(/function isLong\(v\)\{ return !isUnk\(v\) && \(\+v\) >= FARE_LONG_MIN; \}/.test(app),
    '★★★ロング率は、これまでどおり ¥10,000以上（超ロングもふくむ）');
  t(!/#FF6A60|#F2C14E|#6FB7FF/.test(app), '　 画面ごとに違う色が、残っていない');
  t(/class="trow"/.test(app) && /\.trow\{/.test(css),
    '★★★1日ごとに、下じきを敷いて行を区切る');
  t(/class="tlin"/.test(app) && /\.tlin\{/.test(css),
    '★★★乗り場の名前を、帯の中に出す');
  t(/\$\{rows\.length\}件<\/text>/.test(app) && /\$\{yen\(sum\)\}<\/text>/.test(app),
    '★★★日付の下に、その日の件数と合計を出す');
  t((app.match(/text-anchor="middle" style="font-size:11px">\$\{h\}/g) || []).length >= 2,
    '★★★時刻の数字は、上と下の両方に出す');
  t(/fmtD\(d\)\.replace\('\(', ' '\)\.replace\('\)', ''\)/.test(app),
    '★★★日付は「11/11 水」の形（かっこを外して短く）');
  t((app.match(/Math\.max\(1, Math\.min\(x1 - x0, 22 - x0\)\)/g) || []).length >= 2,
    '★★★横画面では、22時までが横にスクロールせずに見られる');
  t(/const cwT  = fT\.cw;/.test(app) && /const cwS  = fS\.cw;/.test(app),
    '　 1時間ぶんの幅は、どのグラフも同じ係で決める');
  t(/\$\{fT\.fits \? '' :/.test(app) && /\$\{fS\.fits \? '' :/.test(app),
    '★★★収まっているときは「横にスクロールできます」と書かない');
  /* ⑥-12c 目次：隠している見出しは、目次にも出さない（ご指摘・2026/11/13
            「過去の記録は記録ページのみで良いと言いましたよね？
              なんで他のページにも残ったままなのでしょうか」）
            画面からは消えていたのに、目次にだけ名前が残っていました。 */
  t(/\.filter\(function \(h\) \{ return !h\.closest\('\[hidden\]'\); \}\);/.test(app),
    '★★★隠している見出しは、目次に出さない');

  t(/const nm = String\(r\.place \|\| ''\);/.test(app)
    && /bw >= nm\.length\*10 \+ 10/.test(app),
    '★★★乗り場の名前は、入る広さがあるときだけ出す（切れない）');

  /* ⑥-13 折線グラフ：中分類ごとに1枚ずつ＋好きな乗り場を選べる。
          ご指示（2026/11/13）
            「この棒グラフは、スプシでいう
              北7、北4、北他、ﾐﾅﾐ、ほか、関空、ﾊﾞﾗｼ 別に作ってください。
              その他にも好きに乗り場をカスタムできる選択肢も追加してください」
          1枚に全部を重ねていたので、点も字も重なって読めなかった。 */
  t(/function scChart\(R\)\{/.test(app), '★★★1枚ぶんの図を、別々に作れるようにした');
  /* ★2026/11/13 のご指示で、1枚ずつ出すのはやめ、絞り込みで1枚だけにしました。
       中分類で選べること自体は、絞り込みのタグに残しています。 */
  t(/data-fs="cat"/.test(app),
    '★★★中分類（北7・北4・北他・ﾐﾅﾐ・関空・ﾊﾞﾗｼ・ほか）で、絞り込める');
  /* ★2026/11/17：乗り場も、タグではなくプルダウンになりました（ご指示） */
  t(/<select class="fsel \$\{scPicks\.length \? 'on' : ''\}" id="scpSel">/.test(app),
    '★★★好きな乗り場を選ぶ欄がある');
  t(/scPicks = v \? \[v\] : \[\];/.test(app), '　 選ぶと、その乗り場だけになる');
  t(/data-filt-sel="scpSel"/.test(app), '　 字でも さがせる');
  t(/scPicks\.indexOf\(r\.place\) !== -1/.test(app), '　 選んだ乗り場だけで1枚にする');
  t(/data-scp-clear/.test(app), '　 選んだものを、まとめて戻せる');
  t(/localStorage\.setItem\(SCP_KEY/.test(app), '　 次に開いたときも覚えている');
  t(/\$\{v \? yen\(v\) : '0'\}/.test(app), '★★★縦じくも「¥5,000」で出す（¥5k は使わない）');
  t(!/'¥'\+v\/1000\+'k'/.test(app), '　 「k（千円）」の書き方は残っていない');
  t(/\.chip \.cnt\{/.test(css), '　 乗り場のタグに、件数の見た目がある');

  /* ⑥-14 乗り場は、プルダウン以外に「字で探す」でも選べる。
          ご指示（2026/11/13）
            「乗り場の選択は、プルダウン以外に検索で。
              検索の該当文字が含んでいたら、候補を表示する形にしてください」 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★2026/11/16：「直近の記録」の欄は なくしました（ご指示
       「直近の記録は非表示にしてください」）。同じ乗り場選び・
       同じ絞り込みが2つ並んでいたためです。表は「過去の記録」の中へ。 */
  t(!/id="ktFind2"/.test(app) && !/id="ktPlace2"/.test(idx),
    '★★★同じ探す欄が、2つ並んでいない');
  t(/pkey\(n\)\.indexOf\(q\) !== -1/.test(app), '★★★打った字が入っている乗り場を、候補に出す');
  t(/data-fp="/.test(app), '　 候補を押すと、その乗り場で絞り込める');
  t(/見つかりません/.test(app), '　 当たらないときは、そう出す');
  t(/inp\.addEventListener\('input', show\)/.test(app),
    '★★★候補の欄だけを書きかえる（打っている途中で指が離れない）');
  t(/\.fsug\{/.test(css), '　 候補の見た目がある');

  /* ⑥-15 並びのご指示（2026/11/13）
       「時間帯別のりばランキングをそのページの1番上にしてください
         その関連性を考えながら、順序をしっかり組み直してください」
       一番上は「時間帯べつ 乗り場ランキング」、そのすぐ下に
       「この乗り場は、何時がよいか」→「時間順の狙い目」と続けます。 */
  t(/return out \+ rankCard;/.test(app),
    '★★★乗り場ランキング → 時間帯の棒 の順（2026/12/07に2枚へ）');
  t(/\(filt \? filterChips\(true\) : ''\)/.test(app),
    '★★★絞り込みは、ランキングのカードの中に入れる');
  /* ★番号は外しました（ご指示・2026/12/04でカードが3枚になり、
       一番上のランキングに番号が付かないので、ずれて見えたため）。 */
  /* ★2026/12/07：「時間帯別 乗り場ランキング」は出さなくしました
       （ご指示「もっと必要事項だけパッと見でわかるものだけで精査して」）。
     棒を押せば、一番上のランキングが その時間だけになります。
     つまり、同じ話を 全部の時間ぶん 先に並べていたものでした。
     ★係は消していません（HOUR_RANK_ON を true にすれば戻ります）。 */
  t(/const HOUR_RANK_ON = false;/.test(app),
    '★★★時間帯別のランキングは、出さない（同じ話が2つになる）');
  t(/if \(HOUR_RANK_ON\) hrs\.forEach/.test(app),
    '　 出さないので、組み立てもしない');
  /* ★「いまは〇時台だけ」は、**変わる表（ランキング）の頭**に出します
       （ご指摘・2026/12/08「押しても何も変わらないのですが？」）。
     下の棒の欄に置いていたので、上に戻った画面では見えませんでした。 */
  t(/いまは <b>' \+ hourPick \+\s*\n?\s*'時台<\/b>の記録だけで並べています。/.test(app) &&
    /hourNote/.test(app),
    '★★★「いまは〇時台だけ」は、欄を増やさずにランキングの頭へ入れる');
  /* ★どこを押すと どこが変わるのかを、番号で書きます
       （ご指摘・2026/11/25「使い方がまるでわかりません
         (何とリンクしてるのかが分かりづらい)」）。 */
  /* ★説明だけの欄は、なくしました（ご指示・2026/12/04
       「情報量がありすぎ」「1番初めにランキングが出るように」）。
     何が変わるかは、絞ったときに その場で1行だけ出します。 */
  t(/時台<\/b>の記録だけで並べています。/.test(app),
    '★★★絞ったときだけ、その場で1行');
  /* ★2026/12/07：ロングの無い時間にも、一番多い乗り場を書きます
       （ご指摘「これ、なんの乗り場なのか、まるでわかりません」）。 */
  t(/棒の下は乗り場（黄色＝ロングが出た所）/.test(app),
    '★★★棒グラフに、具体的な乗り場の名前を出す');
  t(/let pname = '', pcol = '#FFD36E';/.test(app) && /pcol = '#FFFFFF';/.test(app),
    '　 ロングが無い時間も、一番多い乗り場を書く');
  t(/const cwInfo = gCellW_\(hrs\.length/.test(app),
    '★★★この棒グラフも、横に動かさずに収める');
  /* ★記録の無い時間は、棒を出しません。空の棒ほど横に長くなり、
       読む値打ちもないためです（ご指示・2026/12/07）。 */
  t(/if \(hs\.indexOf\(h\) !== -1\) hrs\.push\(h\);/.test(app),
    '　 記録の無い時間は、棒を出さない');

  /* ⑥-16 2026/11/13 のまとめてのご指示 */

  /* 一番上を、ひとつのブロックに */
  /* ★2026/11/24：下へ進むと 題の行が消え、メニューだけが残ります。 */
  t(/function scWatch_\(/.test(app), '★★★下へ進んだかを見ている');
  t(/body\.sc header#hdr \.hmain\{height:0/.test(css),
    '★★★ロゴが消えて、メニューに切り替わる');
  /* ★つまみと下の帯は、中身ごと やめました（ご指示・2026/11/24）。
       残しておくと、いつか また出てきます。 */
  t(!/^\.botbar/m.test(css) && !/getElementById\('botbar'\)/.test(app),
    '　 下の帯は、中身ごと無い');

  /* 過去の記録は、記録の画面だけ */
  t(/ktop\.hidden = \(tab !== 'in'\)/.test(app),
    '★★★「過去の記録」は、記録の画面だけに出す');
  t(!/#ktop\.on\{border-color/.test(css), '★★★赤枠はやめた（ほかの区切りに合わせる）');

  /* 合計と日付を、同じ高さに */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(/\.ktline\{[^}]*align-items:center/.test(css), '★★★高さをそろえる');
  t(!/\.ktsum\{[^}]*margin-top:-20px/.test(css), '　 むりやり重ねる書き方は、残っていない');

  /* 平均には、必ず「平均」と添える */
  /* ★2026/11/17：同じ「平均」を2つ並べるのをやめました。
       上の大きい数（1本の平均）と、下の小さい数（これも平均）が
       別の計算になっていて、どちらを見ればよいのか分かりませんでした。 */
  t(/'<div class="hv"><i>1本の平均<\/i>'/.test(app), '★★★狙い目の金額に「1本の平均」と添える');
  t(/'<div class="hs">金額あり ' \+ x\.fn \+ '件／' \+ x\.n \+ '件・待ち '/.test(app),
    '★★★下の行には、件数と待ちだけ（平均を2つ出さない）');
  t(/<th class="n">1本の平均<\/th>/.test(app), '　 表は、見出しのほうに書いてある');
  t(/'平均 ' \+ yen\(avg\)/.test(app), '　 エリアごとの行にも添える');
  t(/<span class="ln">1本の平均金額<\/span>/.test(app), '　 見出しも「1本の平均金額」');

  /* イベント */
  t(/function evSplit\(/.test(app), '★★★時刻が分からないものを、より分ける');
  t(/x\.k === 'hanyu' \|\| x\.s \|\| x\.e/.test(app),
    '★★★開演も終演も分からないものは、出さない（搬入はのぞく）');
  t(/function evHidNote\(/.test(app), '　 出さなかったものは、名前だけ1行で出す');
  t(/function evNextCard\(/.test(app), '★★★次の日のぶんは、1枚目の「次」を出す');
  const feedTest = vm.createContext({
    evNight: () => '2026-12-10', nextYmd: () => '2026-12-11',
    evTitleHTML: day => day.d, evLineBtn: () => '', evRows: () => ''
  });
  vm.runInContext(app.slice(app.indexOf('function evForDate('), app.indexOf('function evTitle(')) +
    app.slice(app.indexOf('function evNextCard('), app.indexOf('/* ===', app.indexOf('function evNextCard('))), feedTest);
  const given = dates => { feedTest.evData = { days: dates.map(d => ({d, list:[]})) }; };
  given(['2026-12-09', '2026-12-12']);
  t(vm.runInContext("evToday() === null && evNextCard() === ''", feedTest),
    '★過去や翌々日の催しを今日・明日の候補に出さない');
  given(['2026-12-11', '2026-12-09']);
  t(vm.runInContext("evToday() === null && evNextCard().includes('2026-12-11')", feedTest),
    '★今日の情報が未着でも、明日の情報は明日として読める');
  given(['2026-12-11', '2026-12-10', '2026-12-10']);
  t(vm.runInContext("evToday().d === '2026-12-10' && !evNextCard().includes('2026-12-10')", feedTest),
    '★日付が順不同・重複でも、同じ日を今日と明日に出さない');
  t(!/evData\.days\[1\]\) \?/.test(app), '　 2枚目を days\[1\] に決め打ちしていない');

  /* リセットの置き場所と、左利き */
  t(/body\[data-hand="r"\] \.rst\{order:-1\}/.test(css), '★★★右利きは、リセットが左');
  t(/body\[data-hand="l"\] \.rst\{order:99\}/.test(css), '★★★左利きは、リセットが右');
  t(/body\[data-hand="l"\] \.hrow \.whoR\{[^}]*order:-1/.test(css),
    '　 管理・ログアウトも、左利きなら左へ');
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */

  /* 使い方は、端的に */
  {
    const nj = fs.readFileSync(path.join(W, 'news.js'), 'utf8');
    const g  = nj.slice(nj.indexOf('const APP_GUIDE'), nj.indexOf('const APP_NEWS'));
    /* カード1枚につき、絵文字（i）と題（h）で2つ。
       あとは中身の行。ぜんぶで 2×枚数＋行数 になります。 */
    const cards = (g.match(/\{ i:/g) || []).length;
    const strs  = (g.match(/'[^'\n]*'/g) || []).length;
    const ls    = strs - cards * 2;
    t(cards >= 6 && ls <= cards + 2,
      '★★★使い方のカードは、1枚1行まで（読む気をなくさせない）',
      cards + '枚・' + ls + '行');
  }

  /* ⑥-17 2026/11/13（2回目）のご指示 */

  /* 並びは 新規 → 過去 → 直近 */
  t(/function paneInNew\(/.test(app) && /function paneInRecent\(/.test(app),
    '★★★新規と直近を、別々に出せるようにした');
  t(/<div id="panesTop"><\/div>/.test(idx), '　 新規を入れる場所が、過去の記録より上にある');
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(idx.indexOf('id="ktop"') < idx.indexOf('id="panes"'),
    '★★★過去の記録 → 直近の記録 の順');
  /* ★2026/11/16：新規の記録を、直近の記録より上にしました（ご指示
       「新規の記録の方が、直近の記録より上にしてください」） */
  /* ★2026/11/24：天気の欄も、この画面の一番上へ移しました。 */
  /* ★天気の大きな欄は、やめました（ご指示・2026/11/25
       「天気情報は、車のページと一緒にして 天気マークや、
         何分後に雨予報などの必要最低限だけを端的に」）。
     いまは 絵 → 新規の記録 → この乗り場は何時、の順です。 */
  t(/\(tab === 'in'\)\s*\n?\s*\? \(bannerCard\(\) \+/.test(app) &&
    /leadCard\('in'\) \+ paneInNew\(\)/.test(app) &&
    /bestTimeCard\(visible\(\)\.filter\(hasDep\)\)/.test(app),
    '★★★記録の画面は 絵 → 新規の記録 → この乗り場は何時 の順');
  t(/bnIcon_\(\)/.test(app) && /bnRainLine_\(wx\)/.test(app),
    '★★★天気は、絵の中に マークと「いつ雨か」だけ');
  t(!/<div class="card" id="wxcard">/.test(app),
    '　 大きな天気の欄は、もう出さない');
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */

  /* 目次 */
  t(/function tocBuild\(/.test(app), '★★★目次を作る係がある');
  t(/#panesTop \.card > h2, #ktop > h2, #panes \.card > h2/.test(app),
    '　 その画面に出ている見出しを、ぜんぶ拾う');
  t(/behavior: 'smooth'/.test(app), '★★★押すと、そこまで動く');
  t(/hdr\.getBoundingClientRect\(\)\.height/.test(app),
    '　 貼り付いている行のぶん、下げて止める（見出しが隠れない）');
  t(/\.toc\{/.test(css), '　 目次の見た目がある');
  /* ★目次の作り直し（ご指示・2026/11/13）
       「ただのタブ一覧みたいで、目次っぽくない」
       「一つ一つの見出しを1段に2つずつにして、TAPしやすくして」
       「目次の文字自体は1番上にして、実際の目次見出しとは別の行に」
       「ただし、もくじだけで、そんなに高さを埋めたくない」 */
  t(/<button class="toch" id="tocH">目次/.test(app),
    '★★★「目次」の字は、1段目に 単独で置く');
  /* ★1段に1つ・1行ずつにしました（ご指摘・2026/11/16
       「目次は基本的に 1つずつ、業を分けていくものではないのですか？
         現状は変なとこで改行されてたり、見づらいです」）。
       横に並べると、細い画面で見出しが字の途中で折り返していました。 */
  t(/\.tocg\{display:grid;grid-template-columns:1fr;/.test(css),
    '★★★見出しは、1段に1つずつ');
  t(/\.tocit span\{[^}]*text-overflow:ellipsis;\s*\n?\s*white-space:nowrap/.test(css),
    '★★★必ず1行に収める（字の途中で折り返さない）');
  t(!/\.tocit span\{[^}]*word-break:break-all/.test(css),
    '　 どこでも折り返す指定は、残っていない');
  t(/\.tocit\{[^}]*min-height:30px/.test(css), '★★★押しやすい大きさ（30px）');
  /* ★イベント・お知らせへの行き先は、目次から外しました（ご指示・2026/11/16
       押しどころの行に10個ぜんぶ出したので、目次にも出すと二重になります。
       「不要なもの(データ参考にならないもの)は極力非表示に」） */
  t(!/TOC_TABS|data-tocto/.test(app),
    '★★★目次に、別ページへの行き先を二重に出さない');
  t(/if \(hs\.length < 2\) return;/.test(app),
    '★★★見出しが1つしかない画面では、目次を出さない');
  t(/<em>' \+ \(i \+ 1\) \+ '<\/em>/.test(app), '　 番号を振る（目次らしく）');
  t(/\.toc\.fold \.tocg\{display:none\}/.test(css),
    '★★★「目次」を押せば たためる（高さを食わない）');
  t(/localStorage\.setItem\(TOC_KEY/.test(app), '　 たたんだままを覚える');
  /* ★はじめから たたんでおきます（ご指示・2026/11/16
       「目次とこのページを見てわかることは、デフォルトは折りたたんでください」） */
  t(/localStorage\.getItem\(TOC_KEY\) !== '0'/.test(app),
    '★★★目次は、はじめから たたんである');
  /* ★「このページを見てわかること」は、ページの中から外しました
       （ご指示・2026/11/23）。いまは【説明】を押すと箱で出ます。 */
  t(/const FOLD_SHUT = \['新規の記録', 'エリア別のロング割合'\]/.test(app),
    '★★★「新規の記録」「エリア別のロング割合」は、はじめから たたんである');
  t(/FOLD_OPEN_KEY/.test(app), '　 いちど開けば、開いたままを覚える');

  /* ------------------------------------------------------------
   *  ★「読むときの注意」を、ここにまとめました（ご指示・2026/11/16
   *    「読む時の注意なども、このページを見てわかることとまとめて
   *      もっと端的に読みやすくしてください」）
   * ---------------------------------------------------------- */
  {
    t(!/function hotNoteCard/.test(app),
      '★★★「読むときの注意」の欄は、もう無い（説明を2か所に分けない）');
    t(/line\('注意', L\.n\)/.test(app), '★★★注意は、わかることと同じ欄に出す');
    t(/\.leadr\{display:flex/.test(css), '　 札を頭に付けて、1行ずつ並べる');
    /* 端的に。どの行も短く言い切ります */
    const box2 = {};
    vm.createContext(box2);
    vm.runInContext(app.slice(app.indexOf('const LEADS = {'),
                              app.indexOf('function leadCard(k)')), box2);
    const L = vm.runInContext('LEADS', box2);
    const ks = Object.keys(L);
    t(ks.length >= 10, '★★★どのページにも、わかることがある', ks.length);
    const long = [];
    ks.forEach(function (k){
      (L[k].w || []).forEach(function (x){ if ([...x].length > 26) long.push(k + ':' + x); });
      ['m', 'c', 'n'].forEach(function (f){
        const v = L[k][f] || '';
        if ([...v].length > 34) long.push(k + '.' + f + ':' + v);
      });
    });
    t(!long.length, '★★★どの行も、1行で言い切る（長い説明は【お知らせ】へ）',
      long.join(' / '));
    t(ks.every(function (k){ return !/。.*。/.test(L[k].c || ''); }),
      '　 数え方は、1文だけ');
  }

  /* ------------------------------------------------------------
   *  ★たて方向のリズムと、押すものの高さ（ご指摘・2026/11/16
   *    「ここら辺の、それぞれの高さの幅めちゃくちゃ過ぎます、
   *      こういうところはしっかり見直してと何回も伝えてるはずです」）
   *
   *  直す前は、かたまりの間が 9・14・2・12・0px、
   *  チップの高さが 28・29・32・35・36px と ばらばらでした。
   * ---------------------------------------------------------- */
  {
    t(/\.card > \.gmenu,[\s\S]{0,160}\{margin:10px 0 0\}/.test(css),
      '★★★カードの中の かたまりは、どれも 10px あける');
    t(/\.card \.filt > \*\{margin-top:7px/.test(css),
      '★★★絞り込みの中の 段は、どれも 7px あける');
    t(/\.chips\{align-items:center\}/.test(css),
      '★★★同じ行の中で、背の高いものに引きのばされない');
    t(/\.chip\{height:30px;min-height:30px/.test(css),
      '★★★押すもの（チップ）の高さは、ぜんぶ同じ');
    t(/\.fsel,\.ktfind input\{height:40px/.test(css),
      '★★★選ぶ欄と 探す欄も、同じ高さ');
    t(/\.gm i\{[^}]*white-space:nowrap/.test(css),
      '★★★メニューにそえる字は、1行に収める（折り返すと高さが そろわない）');
    /* そえる字は、1行に収まる長さにする */
    const box3 = {};
    vm.createContext(box3);
    vm.runInContext(app.slice(app.indexOf('const G_KINDS = ['),
                              app.indexOf('const G_KEY')), box3);
    const G = vm.runInContext('G_KINDS', box3);
    const longG = G.filter(function (x){ return [...x.s].length > 8; });
    t(!longG.length, '★★★グラフのメニューにそえる字は8字まで',
      longG.map(function (x){ return x.s; }).join('/'));
  }
  t(/card\.classList\.contains\('fold'\)\) el\.click\(\)/.test(app),
    '★★★閉じてある区切りへ飛ぶときは、開いてから動く');

  /* 乗り場の候補タグは2行まで */
  t(/function placeChipsFit\(/.test(app), '★★★候補タグを2行までに絞る係がある');
  t(/if \(tops\.length > 2\) b\.hidden = true/.test(app), '　 3行目に回ったものは出さない');

  /* ⑥-18 2026/11/13（3回目）のご指示 */

  /* 灰色のブロックを、貼り付く行にドッキング */
  t(/header#hdr\{position:fixed/.test(css),
    '★★★上の帯は、下まで進んでも 画面に貼り付いたまま');
  t(/id="hclock"/.test(idx), '★★★日付と時刻が、上の帯に出る');
  t(/body\.sc nav#tabs\.topnav\{padding-top:0\}/.test(css),
    'スクロール中もメニューの上に余白を足さない');
  t(/<div class="footver">/.test(idx), '★★★版は、ページの一番下（©の下）');
  t(idx.indexOf('class="footver"') > idx.indexOf('class="copy"'),
    '　 上の帯を たたんでも、版は ページの下に残る');
  t(!/HSUB_KEY/.test(app), '★★★閉じたままは覚えない（はじめは いつも開いたまま）');

  /* イベントは、種類ごとに大きな見出し＋時間の早い順 */
  t(/const EV_ORDER = \[/.test(app), '★★★イベントを、種類ごとに分ける');
  t(/'🎤 イベント'[\s\S]{0,200}'🔧 バラシ（搬出）'[\s\S]{0,200}'🚚 搬入（設営）'/.test(app),
    '★★★イベント → バラシ → ホテル宴会 → 搬入 の順');
  t(/sort\(\(a, b\) => tmin\(a\) - tmin\(b\)\)/.test(app),
    '★★★その中は、時間の早い順に並べる');
  t(/<div class="evgrp"><h3>/.test(app), '★★★大きな見出しを付ける');
  t(/この日は 設営だけ。夜の人出は ありません。/.test(app),
    '　 搬入の日は、お客が来ないと必ず書く');
  t(/\.evgrp > h3\{/.test(css), '　 その見出しの見た目がある');

  /* バラシ・関空の 詳しい表 */
  t(/function whenPane\(/.test(app), '★★★バラシ・関空の表を作る係がある');
  t(/function paneBara\(/.test(app) && /function paneKix\(/.test(app),
    '★★★バラシと関空、それぞれの画面がある');
  /* ★2026/11/15 から、バラシ・関空・チケットは1つの押しどころ【特定】です */
  t(!/data-t="tok"/.test(idx), '　 【特定】の入口は、もう無い（絞り込みの中へ）');
  t(/function paneTok\(/.test(app) && /gMenu\(TOK_KINDS, tokKind, 'data-tk'\)/.test(app),
    '★★★バラシ・関空・チケットを、1つのメニューで選べる');
  /* ★GOを足し、並びを GO → Uber → バラシ → 関空 → チケット にしました
       （ご指示・2026/11/16「Uberを1番左にしてください」
         「GOも追加して欲しいのと GOが1番左に来るようにしてください」） */
  {
    const bx = {};
    vm.createContext(bx);
    vm.runInContext(app.slice(app.indexOf('const TOK_KINDS = ['),
                              app.indexOf('const TOK_KEY')), bx);
    const K = vm.runInContext('TOK_KINDS', bx);
    /* ★2026/11/23：【再現】も ここの1つにまとめました（ご指示） */
    t(K.map(x => x.k).join(',') === 'go,uber,bara,kix,ticket,rep',
      '★★★並びは GO → Uber → バラシ → 関空 → チケット',
      K.map(x => x.n).join('/'));
    t(K[0].n === 'GO', '★★★GOが 一番左');
    const longT = K.filter(x => [...x.s].length > 8);
    t(!longT.length, '　 そえる字は8字まで（ます目の高さが そろう）',
      longT.map(x => x.s).join('/'));
  }
  t(/function isGo\(r\)/.test(app) &&
    /normMethod\(String\(\(r && r\.method\) \|\| ''\)\) === 'GO'/.test(app),
    '★★★GOは、記録の「種類」から拾う（書き方のゆれもそろえる）');
  t(/if \(k === 'go'\)/.test(app), '　 その画面を出している');
  t(/\? v : 'go'; \} catch \(e\) \{ return 'go'; \}/.test(app),
    '　 はじめは GO がえらばれている');
  t(/function isTicket\(r\)/.test(app) && /\/チケ\/\.test/.test(app),
    '★★★「他」の欄に「チケ」と書いたものが、チケット乗車');
  t(/if \(tab === 'bara' \|\| tab === 'kix'\) \{ tokKindSet\(tab\); tab = 'tok'; tabSave\(\); \}/.test(app),
    '　 前の押しどころで来ても、同じ画面に行ける');
  t(/bara:paneBara, kix:paneKix/.test(app), '　 画面の割りふりにも入っている');
  t(/whenPane\('ﾊﾞﾗｼ', 'バラシ', '会場'/.test(app), '★★★バラシは、会場ごとに出す');
  t(/whenPane\('関空', '関空', 'ホテル'/.test(app), '★★★関空は、ホテルごとに出す');
  t(/function whenAgg\(/.test(app), '　 場所 × 時間帯に数える');
  /* ★バラシ・関空だけは「3件そろってから」を外しました
       （ご指示・2026/11/13「バラシタブ、関空タブにおいては
         3件ルールは除いてください（圧倒的に情報が少ないので）」）。
       そのかわり、出すのは「件数」だけ。割合は出しません。
       1件・2件のところには「まだ○件」と はっきり添えます。 */
  t(/return o\.nd >= 1;/.test(app), '★★★バラシ・関空は、1件からでも出す');
  t(/o\.nd < HOT_MIN_N \? '<i class="wfew">まだ '/.test(app),
    '★★★数が少ないところには「まだ○件」と書く');
  t(/\.wfew\{/.test(css), '　 その見た目がある');
  t(/記録がたまるほど、当たるようになります。/.test(app),
    '★★★いま何件から出しているかを、必ず書く');
  t(app.includes("集計対象外（' + HOT_MIN_N + '件未満）"), '　 足りない所も、件数だけは出す（黙って消さない）');
  t(/\.wbar\{/.test(css) && /\.wcell\{/.test(css), '　 時間帯の帯の見た目がある');

  /* ⑥-19 止まったときに、まーく様の手をお借りしない仕組み
          ご指示（2026/11/13）
            「止まってしまった際や、あらゆるエラーにおいて
              基本的に僕が行わずに、クロちゃんに依頼したら
              クロちゃん側で全て直せる仕組みづくりにして欲しい」
            「毎回、スプシにおいても色々やらないといけないの面倒なので」
          これまでは スプレッドシート →【拡張機能】→【Apps Script】…と
          たどっていただいていました。それを、台帳のボタン1回にします。 */
  t(/async function gasLoad\(/.test(app), '★★★受け口の住所を、台帳が読む');
  t(/data\/gas\.json/.test(app), '　 置き場は web/data/gas.json');
  t(fs.existsSync(path.join(W, 'data', 'gas.json')), '　 その紙が、もう置いてある');
  {
    const gj = JSON.parse(fs.readFileSync(path.join(W, 'data', 'gas.json'), 'utf8'));
    t(/^https:\/\/script\.google\.com\/macros\/s\//.test(String(gj.exec || '')),
      '　 中身は、GASの受け口の住所');
    t(!/token|key|secret|password/i.test(JSON.stringify(gj)),
      '★★★鍵のたぐいは、1つも入っていない');
  }
  t(/function gasWakeBar\(/.test(app), '★★★止まっていそうなら、赤い帯を出す');
  t(/function gasStale\(/.test(app), '　 イベントの紙の古さで見分ける');
  t(/return gasStaleH\(\) > 20;/.test(app), '　 20時間より古ければ、止まっているとみなす');
  /* ★止まっている長さを書きます。日付だけでは、どれだけ放ってあるか
       分かりませんでした（2026/11/22）。 */
  t(/function gasStaleText\(h\)\{/.test(app) && /gasStaleText\(hrs\)/.test(app),
    '★★★どれだけ止まっているかを、帯に書く');
  /* ★押しても直らないときの道。許可が切れていると受け口も動きません。 */
  t(/const deep = \(hrs > 40\)/.test(app),
    '★★★2日たっても止まったままなら、次の手も出す');
  t(/記録用スプシを開くと ' \+\s*\n?\s*'なおすボタンが出ます/.test(app) ||
    /なおすボタンが出ます/.test(app),
    '　 そこに、次にすることが書いてある');
  t(/仕掛けを起こす/.test(app), '★★★【仕掛けを起こす】のボタンがある');
  t(/msrow wake/.test(app), '★★★【もっと】の一覧からも、いつでも押せる');
  t(/\.wakebar\{/.test(css), '　 その帯の見た目がある');
  {
    const vn = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
    t(/function vnGasPush_\(/.test(vn), '★★★GASが、受け口の住所を置き直す');
    t(/VN_GAS_PATH = "web\/data\/gas\.json"/.test(vn), '　 置き場も同じ');
    t(/vnGasPush_\(\);/.test(vn), '　 1日の仕事の中から呼んでいる');
    t(/String\(old\.exec \|\| ""\) === url\) return true/.test(vn),
      '　 住所が同じときは、置き直さない（むだに作り直さない）');
  }

  /* ⑥-20 2026/11/13（4回目）のご指示 */

  /* ≡ の赤い丸（未読があるとき） */
  t(/function menuDot\(/.test(app), '★★★≡ に赤い丸を付ける係がある');
  /* ★2026/11/24：行き先は 上の帯のメニューと【もっと】だけです。
       たたむつまみは やめたので、そこに点を付ける話も無くなりました。 */
  t(!/getElementById\('hgrab'\)/.test(app), '　 もう無いつまみを、さわらない');
  t(/m\.classList\.toggle\('dotted', !!inMore\)/.test(app),
    '　 【もっと】の中に未読があれば、【もっと】に点を付ける');
  t(/nav#tabs\.botnav button \.dot\{/.test(css), '　 点は、下の帯のボタンに出る');
  t(/menuDot\(\);/.test(app), '　 開いたら、その場で消す');

  /* 見出しだけで、折りたたむ・広げる */
  t(/function foldWire\(/.test(app), '★★★見出しで折りたためる');
  t(/i\.className = 'fmark'; i\.textContent = '▼'/.test(app), '★★★見出しの右に ▼ を付ける');
  t(/\.card\.fold > \*:not\(h2\)/.test(css), '★★★閉じると、中身だけが隠れる（見出しは残る）');
  t(/\.card\.fold > h2 \.fmark[\s\S]{0,60}rotate\(-90deg\)/.test(css),
    '　 ▼ の向きで、開いているか分かる');
  t(/localStorage\.setItem\(FOLD_KEY/.test(app),
    '★★★どこを閉じたかを覚える（画面を作り直しても、開き直さない）');

  /* ⑥-21 乗り場の名前を、きれいに並べる（ご指示・2026/11/13）
          「こういう、新地〇〇なら、ちゃんと順番通りに並べて欲しいです。
            ドン〇〇など、各番号があるものは同様で、
            しっかり綺麗に整列を徹底してください」 */
  t(/function placeSplit\(/.test(app), '★★★名前を「呼び名」と「番号」に分ける');
  t(/function sortPlaces\(/.test(app), '★★★まとまりごと・番号順に並べる係がある');
  t(/x\.s\.num - y\.s\.num/.test(app), '★★★同じ呼び名の中は、番号の小さい順');
  /* ★「エリア別のロング割合」を出さなくしたので、1つ減りました
       （ご指示・2026/12/04。ランキングが もともとエリア別のため）。 */
  t((app.match(/sortPlaces\(/g) || []).length >= 4,
    '★★★表グラフ・バラシ関空・乗り場選びで、ぜんぶ同じ並べ方',
    (app.match(/sortPlaces\(/g) || []).length + 'か所');
  t(!/\.sort\(\(x,y\) => y\.n - x\.n \|\| \(x\.p < y\.p \? -1 : 1\)\)/.test(app),
    '　 前の「件数だけで並べる」書き方は、残っていない');
  {
    /* 中身を、そのまま動かして確かめます */
    const i0 = app.indexOf('function placeSplit'), i1 = app.indexOf("/** 「このままでよい」");
    const box2 = {}; vm.createContext(box2);
    vm.runInContext(app.slice(i0, i1), box2);
    const got = vm.runInContext(
      'sortPlaces([{p:"新地7",n:50},{p:"新地4",n:35},{p:"新地17",n:3},{p:"新地5",n:2},' +
      '{p:"新地12",n:1},{p:"ドン10",n:6},{p:"ドン2",n:4},{p:"ドン1",n:2},{p:"天満",n:9}])' +
      '.map(function(o){return o.p;}).join(",")', box2);
    t(got === '新地4,新地5,新地7,新地12,新地17,ドン1,ドン2,ドン10,天満',
      '★★★新地は 4→5→7→12→17、ドンは 1→2→10 の順になる', got);
  }

  /* ⑥-22 「ミナミ」が他エリアに入っていた／ミナミ15番 は ドン15
          ご指摘（2026/11/13）
            「ミナミって書いてるのに、他エリアにあるのおかしくないですか？
              どうして気づかないのでしょうか。
              また、ミナミ15は、ドン15と同じ扱いですので、ドン15に統一してください」 */
  /* ★2026/11/13：振り分けを、記録用スプレッドシートの表（categoryOf_）
       そのままに写しました（ご指摘「もっとスプシのタブを参照してください」）。 */
  t(/"ミナミ","ﾐﾅﾐ","みなみ"/.test(app), '★★★「ミナミ」は、南エリアに入れる');
  t(/v\.indexOf\('ドン'\) !== -1/.test(app), '★★★ミナミの乗り場「ドン〇〇」も、南エリア');
  t(/const NORTH_WORDS = \[/.test(app) && /const SOUTH_WORDS = \[/.test(app),
    '★★★北と南のことばの表が、そのまま入っている');
  t(/function toHalfW\(/.test(app) && /function matchWord\(/.test(app),
    '　 全角半角・「〜通」のそろえ方も、スプシと同じ');
  {
    /* ★スプシ側（001-Code.gs）と、1語でもずれていないかを見ます。
         ずれると、スプシのタブと台帳の中身が食い違います。 */
    const gas = fs.readFileSync(path.join(__dirname, '..', '001-Code.gs'), 'utf8');
    const pick = function (src, name) {
      const i = src.indexOf('const ' + name + ' = [');
      const j = src.indexOf('];', i);
      return src.slice(i, j).replace(/\s/g, '');
    };
    ['NORTH_WORDS', 'SOUTH_WORDS'].forEach(function (nm) {
      t(pick(app, nm) === pick(gas, nm),
        '★★★' + nm + ' が、スプシ側とぴったり同じ');
    });
  }
  t(/const PLACE_ALIAS = \[/.test(app), '★★★同じ所を、1つの名前にそろえる表がある');
  t(/function aliasPlace\(/.test(app), '　 そろえる係もある');
  t(/list\.forEach\(function \(r\)\{ if \(r\.place\) r\.place = aliasPlace\(r\.place\); \}\)/.test(app),
    '★★★読み込んだところで、そろえる（どの画面でも1行にまとまる）');
  t(/if \(r\.place && first\[pkey\(r\.place\)\]\) r\.place = first\[pkey\(r\.place\)\]/.test(app),
    '★★★書き方のゆれも、はじめに入れた書き方にそろえる');
  {
    const box3 = {}; vm.createContext(box3);
    const i0 = app.indexOf('function pkey(');
    let d = 0, j0 = i0;
    while (true) { const c = app[j0]; if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } j0++; }
    vm.runInContext(app.slice(i0, j0 + 1), box3);
    const k0 = app.indexOf('const PLACE_ALIAS'), k1 = app.indexOf("/** 「このままでよい」");
    vm.runInContext(app.slice(k0, k1), box3);
    ['ミナミ15番', 'ミナミ15', 'ﾐﾅﾐ15番', 'みなみ15'].forEach(function (x) {
      const got = vm.runInContext('aliasPlace(' + JSON.stringify(x) + ')', box3);
      t(got === 'ドン15', '★★★' + x + ' は ドン15 にそろう', got);
    });
    t(vm.runInContext('aliasPlace("ドン15")', box3) === 'ドン15', '　 もともと ドン15 は、そのまま');
    t(vm.runInContext('aliasPlace("ミナミ")', box3) === 'ミナミ', '　 番号の無い「ミナミ」は、変えない');
  }
  {
    /* 中身を、そのまま動かして確かめます（スプシの振り分けと同じか） */
    const m0 = app.indexOf('const NORTH_WORDS'), m1 = app.indexOf('/* 大きな分け方の並び');
    const k0 = app.indexOf('function placeCat(p){');
    let d2 = 0, k1 = k0;
    while (true) { const c = app[k1]; if (c === '{') d2++; else if (c === '}') { d2--; if (!d2) break; } k1++; }
    const box4 = {}; vm.createContext(box4);
    vm.runInContext(app.slice(m0, m1) + '\n' + app.slice(k0, k1 + 1), box4);
    [['ミナミ15番', 'ﾐﾅﾐ'], ['ドン15', 'ﾐﾅﾐ'], ['ドン２', 'ﾐﾅﾐ'], ['難波', 'ﾐﾅﾐ'],
     ['大丸', 'ﾐﾅﾐ'], ['センタラ', 'ﾐﾅﾐ'], ['八幡出口', 'ﾐﾅﾐ'], ['夕陽丘', 'ﾐﾅﾐ'],
     ['新地7', '北7'], ['新地4', '北4'], ['新地17', '北他'],
     ['お初', '北他'], ['ガチマネプラ', '北他'], ['キタ', '北他'], ['西梅田', '北他'],
     ['コナン像前', 'ほか'], ['京橋', 'ほか']].forEach(function (x) {
      const got = vm.runInContext('placeCat(' + JSON.stringify(x[0]) + ')', box4);
      t(got === x[1], '★★★' + x[0] + ' は ' + x[1], got);
    });
  }

  /* ⑥-23 横棒グラフも、スプシのタブごとに（ご指示・2026/11/13）
          「横棒グラフも、スプシに合わせて 北7、北4…と
            スプシに作られてるタブ通りのカテゴリーごとで作ってください。
            自分ですきにカスタムできるようにする機能も残してください」 */
  t(/function tlChart\(R\)\{/.test(app), '★★★1枚ぶんの横棒グラフを、別々に作れる');
  t(/if \(kind === 'tl'\) return tlChart\(R\);/.test(app),
    '★★★横棒グラフも、同じ絞り込みから1枚だけ出す');
  t(/if \(scPicks\.length\) R = R\.filter\(r => scPicks\.indexOf\(r\.place\) !== -1\);/.test(app),
    '★★★選んだ乗り場だけで、1枚にまとめる（3つの形すべてで）');

  /* ⑦ 横スクロールの案内と、区切りの良い位置 */
  t(/横にスクロールできます/.test(app), '★★★横に動かせることを、ことばで出す');
  t(/scroll-snap-type:x/.test(css), '★★★区切りの良い位置で止まる');
  t(/\.scroll\.tbl table\{table-layout:fixed/.test(css), '　 幅を決めて、広がりすぎないようにする');

  /* ⑧ ふきだしは、押した所の真上 */
  const mv = app.slice(app.indexOf('function placeTip'), app.indexOf('function hideTip'));
  t(/r\.top - h - \d+/.test(mv), '★★★ふきだしは、押したものの真上に出す（指や中身にかぶらない）');
  t(/if \(y < 8\) y = r\.bottom \+/.test(mv), '　 上に入らないときだけ、下に出す');
  t(/showTip\(e, g\.dataset\.tip, g\)/.test(app), '　 どれを押したかを、ふきだしに伝えている');

  /* ⑨ いちばん下の2行は、もう出さない */
  t(!/時間単価 ＝ 金額/.test(html), '★★★下の説明は、もう出さない');

  /* ⑩ イベントの札は「今日」「明日」 */
  t(/evkyo">今日</.test(app) && /evkyo">明日</.test(app),
    '★★★「今日」「明日」の赤い札を出す');
  t(!/evkyo">きょう</.test(app), '　「きょう」は残っていない');
  /* ⑫ イベントを開いたら、赤い点は消える */
  t(/if \(tab === 'ev'\) evSeeToday\(\);/.test(app),
    '★★★イベントを開いたら、赤い点が消える');
  /* ★その日に1回 見たら、もう出しません（ご指示・2026/11/16） */
  t(/function evSeenToday\(\)/.test(app) && /EV_SEEN_KEY/.test(app),
    '★★★「その夜、もう見た」を覚えている');
  t(/dot\.hidden = !n \|\| evSeenToday\(\)/.test(app),
    '★★★見たあとは、開き直しても赤い点は付かない');
  t(/function evHideToday\(\)\{[\s\S]{0,400}?evSeeToday\(\);/.test(app),
    '★★★「もう表示しない」にしたら、赤い点も消える');
  /* ★≡ の一覧にも、赤い丸を出します（ご指示・2026/11/16） */
  t(/const dt = b\.querySelector\('\.dot'\);/.test(app) &&
    /'<b>' \+ nd \+ esc\(nm\)/.test(app),
    '★★★≡ を開いたときも、どれが新着か分かる');

  /* ⑪ 分のタグは90分まで、45までが1行目 */
  t(/MIN_CHIPS = \[0,5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95\]/.test(app),
    '★★★分のタグは 0〜95');
  t(/\.chips\.mins\{display:grid;grid-template-columns:repeat\(10,1fr\)/
    .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★10個ずつの ます目で並べる（45が はみ出さない）');
  /* ★2026/11/13 から、金額は「数字を足していく」形（1〜9 ＋ 0〜00000）。 */
  t(/\.chips\.fares\{display:grid;grid-template-columns:repeat\(9,1fr\)/
    .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★金額の1段目は 1〜9 の9個');
  /* ★発車時間の 時・分は、それぞれ1行に収めます（ご指示・2026/11/12
       「これ、なんとかそれぞれ1行にできないですか」）。 */
  t(/\.chips\.deps\{display:grid;grid-template-columns:repeat\(12,1fr\)/
    .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★発車時間は12個ずつの ます目（それぞれ1行）');
  t((app.match(/<div class="chips deps">/g) || []).length === 2,
    '　 時の行と、分の行の2つに使っている');
}



const W2 = W;
console.log('■ 営業曜日でも絞れる（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「平日／金・祝前日／土／日・祝
   *       これは、いまアツいのみならず、各比較のものでも、
   *       すぐ切り替えができる形にしてください」
   *   平日と土日祝では、売上の出方がまるで違います。
   *   混ぜて平均すると、どの数字も当てになりません。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/const DAY_CHIPS = \[/.test(app), '★★★曜日の区分を選ぶタグがある');
  /* ★ご指示（2026/11/13）
         「どうして金曜日がはじめなのですか？
           また、金曜日と金・祝前日があるのはなぜですか？
           金・祝前日だけにして。平日を1番左にしてください。
           ただし、開いた日に応じた曜日が、最初に選択されてる形にしてください」
       「全曜日」のタグはやめ、右端の【リセット】で すべてに戻します。 */
  ['平日','金・祝前日','土','日・祝'].forEach(function (n) {
    t(app.indexOf("n:'" + n + "'") !== -1, '　 ' + n + ' がある');
  });
  t(app.indexOf("n:'全曜日'") === -1, '★★★「全曜日」のタグは出さない（リセットに任せる）');
  t(/DAY_CHIPS = \[\{ k:'d-wd', n:'平日' \}/.test(app), '★★★平日が一番左');
  /* ★2026/11/17：営業曜日もプルダウンになりました。
       「すべて」を選べば、リセットと同じです（ご指示）。 */
  t(/fOpt\('', onlyDay, 'すべて'\)/.test(app),
    '★★★営業曜日は「すべて」に戻せる');
  t(/onlyDay = weekdayKey_\(night\)/.test(app),
    '★★★開いた日に当たる区分が、はじめから選ばれている');
  t(/o\.dayAt === filterNight/.test(app), '　 同じ夜のうちは、押して選んだものが残る');
  t(/dayAt: filterNight/.test(app), '　 いつの夜に選んだかも覚える');
  t(/dayMatches_\(r\.date, onlyDay\) &&/.test(app),
    '★★★選ぶと、どの画面でも その曜日だけになる');
  t(/data-fs="day"/.test(app), '　 選べるようになっている');
  t(/if \(k === 'day'\)  onlyDay  = v;/.test(app), '　 選んだら切り替わる');
  t(/day: onlyDay/.test(app), '　 選んだ形を覚える');
  t(/filtOn = \(\) => !!onlyPlace \|\| !!onlyCat \|\| !!onlyBig \|\| !!onlyDay/.test(app),
    '★★★曜日や大カテゴリーで絞っているときも「絞り込みを解除」が出る');
  t(/DAY_CHIPS\.filter\(d => d\.k === onlyDay\)/.test(app),
    '★★★何で絞っているかを、見出しの行に出す');
  t(/\.chips\.daych/.test(css), '　 その見た目も入っている');

  /* 横棒グラフ・折れ線グラフは、横画面で収まる幅に */
  t(/const W = L \+ Rp \+ Math\.max\(1, \(x1 - x0\)\) \* cwT;/.test(app),
    '★★★横棒グラフは、時間の数から幅を決める（画面に合わせる）');
  t(/const W = L \+ Rp \+ Math\.max\(1, \(x1 - x0\)\) \* cwS, H = 236;/.test(app),
    '★★★折線グラフも、同じ決め方にそろえる');
  /* 折線グラフの読みやすさ（ご指摘・2026/11/13
       「もっと丸のさいずを小さくしたり、極力、数字が被らないような配置に、
         下のメモリもなにもみえなくなってしまってる、
         左の値のスペースがでかすぎますので もっとスマートにギリギリまで詰めて、
         縦1画面でできる限り収まる形に」） */
  /* ★2026/11/13 に、もう一段つめました（「もっと左をスマートに詰められませんか
       また、〇と、きんがくをもっと小さくして」） */
  /* ★2026/11/17 に、金額の数字を線の「上」に重ねました（ご指示
       「左側の金額表記をもっとうまいことキュッとさせて、幅を詰めて
         できるだけ、折れ線グラフがよく見えるように工夫してください」）。
     左の帯が 40px → 8px になったぶん、折れ線そのものが広く見えます。 */
  t(/const L = 8, Rp = 12, T = 16, B = 30;/.test(app),
    '★★★左の数字の場所を、ギリギリまで詰めた');
  t(/<text class="axis ylab" x="\$\{L\+3\}"[^>]*text-anchor="start"/.test(app),
    '★★★金額は、線の上に重ねて出す');
  t(/\.ylab\{[^}]*stroke:/.test(css),
    '★★★線や点に重なっても読めるよう、字のうしろを暗くしている');
  t(/r="2\.2"/.test(app), '★★★丸を小さくした');
  t(/style="font-size:8px" fill="\$\{c\}"/.test(app), '★★★金額の字も、小さくした');
  t(/const axisBottom = \(\) =>/.test(app) && /\.axis-l\{/.test(css),
    '★★★一番下の線と目盛りが、点に隠れない');
  t(/\[500,1000,2000,2500,5000,10000,20000\]/.test(app),
    '★★★目盛りは4〜5本（線だらけにしない）');
  t(/if \(x < L \|\| x \+ w > W - 2 \|\| y < T \+ 2 \|\| y > H - B - 11\) return false;/.test(app),
    '★★★金額の数字は、枠の外にも、時刻の数字の上にも出さない');
  t(/\[5,-4\],\[5,-13\],\[5,5\],\[-5-w,-4\]/.test(app),
    '★★★数字は、右・左・上・下と置き場所を探す（重ねない）');
  t((app.match(/横にスクロールできます（横画面推奨）/g) || []).length >= 3,
    '★★★横画面をすすめる案内を、どのグラフにも出す');
  t(/<div class="scroll fb">/.test(app), '　 図は、カードの端いっぱいまで使う');
  t(/\.scroll\.fb\{margin:0 -16px/.test(fs.readFileSync(path.join(W2,'style.css'),'utf8')),
    '　 その見た目も入っている');
}



console.log('■ 題の下の一文（ご指示・2026/11/15）');
{
  /*
   * ★まーく様のご指示（2026/11/15）
   *   「完全万収ライナーは、やめて
   *     乗り場が、メンバーの中で多く付けている人に対して
   *     例) 最多付け待ちの為、江坂駅タクシー乗り場のLは〝○○〟です
   *     メンバーに偏りがないように
   *     メンバーが2回同時に出ないような形で順に表示させる形に
   *     更新する度に切り替わる形で良いです」
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  /* ★2026/11/24 のご指示で、この一文そのものを やめました
       （「・11/24(火) 最多付け待ちの為、コナン像前のLは〝加藤くん〟です
         ～の部分」を取り除く／日付・曜日・時刻・秒はリアルタイムで）。
     いまは、上の帯の時計が 日付と時刻を出しています。 */
  t(!/完全万収ライナーは〝/.test(app), '★★★万収ライナーの一文は、もう出さない');
  t(!/最多付け待ちの為、/.test(app), '★★★「最多付け待ちの為〜」の一文も、もう出さない');
  t(/function clockTick_\(/.test(app) && /setInterval\(clockTick_, 1000\)/.test(app),
    '★★★かわりに、日付・曜日・時刻・秒が 動いて出る');
  t(/CLK_W\[d\.getDay\(\)\]/.test(app), '　 曜日も出す');
  t(/z\(d\.getSeconds\(\)\)/.test(app), '　 秒まで出す');
  /* 警報・注意報が出ているときだけ、一番上の行に出します */
  t(/subSet\(sb\)/.test(app), '★★★画面に出している');
  t(/const wl = warnLine\(\);/.test(app), '★★★警報・注意報は、これまでどおり出す');

  /* ★乗り場と人を並べていた中身そのものも、消えていること。
       残しておくと、いつか また出てきます。 */
  t(!/function lordList\(/.test(app) && !/function lordOrder\(/.test(app),
    '★★★人と乗り場を並べる中身そのものも、残っていない');
}




console.log('■ 乗り場の分け方と、書き方のゆれ（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「まず大カテゴリーとして、スプシと同じく
   *       関空、ﾊﾞﾗｼ、北7、北4、北他、ﾐﾅﾐ、ほか を作り
   *       小カテゴリーに、それぞれのタブに合わせた
   *       具体的な乗り場名を挙げてください」
   *     「ひらがなやカタカタの表記揺れがある場合は
   *       基本的に、初めに登録した名前に合わせてください」
   *
   *   ★同じ所が2つの名前に分かれると、どちらの数字も当てになりません。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8');

  /* ★2026/11/13：振り分けは、記録用スプレッドシートの表をそのまま写しました
       （PLACE_CATS という思いつきの表は、やめました）。 */
  t(/function placeCat\(p\)\{/.test(app), '★★★大きな分け方がある');
  /* ★中カテゴリーの並び（ご指示・2026/11/12で、北・南・他の下に入りました） */
  t(/const CAT_ORDER = \['北7', '北4', '北他', 'ﾐﾅﾐ', '関空', 'ﾊﾞﾗｼ', 'ほか'\]/.test(app),
    '★★★中分類の並びは 北7／北4／北他／ﾐﾅﾐ／関空／ﾊﾞﾗｼ／ほか');
  ['北7','北4','北他','ﾐﾅﾐ'].forEach(function (k) {
    t(app.indexOf("'" + k + "'") !== -1, '　 ' + k + ' がある');
  });
  t(/return 'ほか';/.test(app), '　 どれにも当たらないものは「ほか」');
  /* ★関空とバラシは、乗り場の名前ではなく「他」の欄で決めます
       （ご指示・2026/11/12）。会場の名前で決めると、ただの流しの1本まで
       バラシに入ってしまいます。 */
  t(/function recCat\(r\)\{[\s\S]{0,400}r\.note/.test(app.replace(/\s+/g,' ').replace(/function recCat\(r\)\{/,'function recCat(r){')) ||
    /const no = String\(\(r && r\.note\) \|\| ''\);/.test(app),
    '★★★関空・バラシは「他」の欄で決める');
  t(/<optgroup label="/.test(app), '★★★大きな分け方の中に、乗り場を並べる');
  t(/function canonPlace/.test(app) && /function placeCanonMap/.test(app),
    '★★★書き方のゆれを、1つにそろえる');
  t(/pkey\(r\.place\) !== pkey\(q\.place\)/.test(app),
    '★★★書き方がゆれていても、同じ所として絞れる');
  t(/placeLink\(canonPlace\(r\.place\)\)/.test(app),
    '★★★表でも、そろえた書き方で出す');
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」でも、全員／自分だけを切り替えられる（ご指示・2026/11/12） */
  /* ★2026/11/24：4つのプルダウンに並べ直し、営業曜日を足しました。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  /* ★「過去の記録」の欄は、いったん外しました（ご指示・2026/11/25
       「過去の記録はもういらないので、一旦除外してください」）。
     中身の係は消していないので、戻したくなったら index.html に
     書き戻すだけです。その日まで、この約束は見張りません。 */
  t(/kdy\.innerHTML = fOpt\('', onlyDay, 'すべて'\) \+/.test(app) &&
    /DAY_CHIPS\.map/.test(app),
    '　 平日・金・祝前日・土曜・日祝が、ぜんぶ出る');
  t(/kmn\.value = onlyMine \? '1' : '0'/.test(app), '　 いまの形に合わせて、色が変わる');

  /* 中身を動かして確かめます */
  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext(
    'let records = [];' +
    app.slice(app.indexOf('function pkey('), app.indexOf('/** 1字違いまでの近さ')) +
    app.slice(app.indexOf('const NORTH_WORDS'), app.indexOf('function placeOptions()'))
       .replace(/\/\* ---[\s\S]*?--- \*\//g, ''), box);
  const C = v => vm.runInContext('placeCat(' + JSON.stringify(v) + ')', box);
  const R2 = (place, note) => vm.runInContext(
    'recCat(' + JSON.stringify({ place: place, note: note }) + ')', box);
  t(R2('新地7', '関空') === '関空',   '★★★他に「関空」と書いてあれば 関空');
  t(R2('大阪城ホール', 'バラシ') === 'ﾊﾞﾗｼ', '★★★他に「バラシ」と書いてあれば ﾊﾞﾗｼ');
  t(R2('大阪城ホール', '') === 'ほか', '★★★会場の名前だけでは、ﾊﾞﾗｼにしない');
  t(R2('新地7', '') === '北7',        '★★★他が空なら、乗り場の名前で決める');
  t(C('新地7') === '北7',        '★★★新地7 → 北7');
  t(C('新地4') === '北4',        '★★★新地4 → 北4');
  t(C('新地8') === '北他',       '★★★新地8 → 北他', C('新地8'));
  t(C('梅田ヒルトン') === '北他','★★★梅田 → 北他');
  t(C('難波') === 'ﾐﾅﾐ',         '★★★難波 → ﾐﾅﾐ');
  t(C('道頓堀') === 'ﾐﾅﾐ',       '★★★道頓堀 → ﾐﾅﾐ');
  t(C('天王寺') === 'ほか',      '★★★当てはまらないものは ほか', C('天王寺'));

  /* 書き方のゆれ … 最初に入れたほうに そろう */
  vm.runInContext('records = [' +
    '{date:"2026-10-01", place:"なんば南"},' +
    '{date:"2026-11-01", place:"ナンバ南"}];', box);
  const K = v => vm.runInContext('canonPlace(' + JSON.stringify(v) + ')', box);
  t(K('ナンバ南') === 'なんば南', '★★★あとから入れた書き方は、最初のものにそろう', K('ナンバ南'));
  t(K('なんば南') === 'なんば南', '　 最初のものは、そのまま');
}



console.log('■ 分のタグの並びと、乗り場のタグ（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「時間タブですが、45までを1行にして90まで入れてと伝えてませんでしたか」
   *     「乗車場所のタブですが、各人にあわせた、
   *       これまででの入力が多いもののタブを入れてください」
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  /* ★2026/11/13 のご指示で、待ち時間も「数字を足していく」形にしました
       （「待ち時間のタブも 1、2、3、4、5、6、7、8、9、0 にしてください」）。
       45・90 のような決め打ちのタグは、やめました。 */
  t(!/MIN_CHIPS\.slice/.test(app), '★★★決め打ちの分のタグは、もう出さない');
  t(/data-wa="\$\{v\}"/.test(app), '★★★待ち時間は 1〜9 を押して足していく');

  /* 乗り場のタグは、その人が よく使う所 */
  t(/function myPlaces\(/.test(app), '★★★その人が よく使う乗り場を出す係がある');
  t(/const f = form, pl = myPlaces\(\);/.test(app), '★★★入力の画面で、それを使っている');
  t(/r\.user_id === ME\.user\.id\) mine\[name\]/.test(app), '　 自分の記録から数えている');
  t(/Object\.keys\(mine\)\.length \? mine : all/.test(app),
    '★★★まだ自分の記録が無い人には、全員ぶんから出す');
}



console.log('■ 発車時間を、押すだけで入れる（ご指示・2026/11/12）');
{
  /*
   * ★まーく様のご指示（2026/11/12）
   *     「発車時間のタブですが、時間と、分数とで、入れたら追加で入れるように
   *       時 17〜04／分 00〜55（5分きざみ）」
   *   走りながら入れるので、字を打たせません。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(/const DEP_H = \['17','18','19','20','21','22','23','00','01','02','03','04'\]/.test(app),
    '★★★時は 17〜23、00〜04');
  t(/const DEP_M = \['00','05','10','15','20','25','30','35','40','45','50','55'\]/.test(app),
    '★★★分は 5分きざみで 00〜55');
  t(/data-dh=/.test(app) && /data-dm=/.test(app), '★★★どちらも押せる');
  t(/form\.dep = depSet\(form\.dep, b\.dataset\.dh, null\)/.test(app), '　 時を押すと、時だけ変わる');
  t(/form\.dep = depSet\(form\.dep, null, b\.dataset\.dm\)/.test(app), '　 分を押すと、分だけ変わる');

  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext(app.slice(app.indexOf('function depPart('),
                            app.indexOf('function depSet(') +
                            app.slice(app.indexOf('function depSet(')).indexOf('\n}') + 2), box);
  const S = (v,h,m) => vm.runInContext('depSet(' + JSON.stringify(v) + ',' +
    (h===null?'null':JSON.stringify(h)) + ',' + (m===null?'null':JSON.stringify(m)) + ')', box);
  t(S('', '25', null) === '2500', '★★★空のときに 時を押すと、分は00');
  t(S('', null, '30') === '0030', '★★★空のときに 分を押すと、時は00');
  t(S('2500', null, '30') === '2530', '★★★あとから 分だけ足せる');
  t(S('2530', '23', null) === '2330', '★★★あとから 時だけ変えられる');
  t(S('23:30', null, '45') === '2345', '　「23:30」の形でも、ちゃんと読める');
  const P = v => vm.runInContext('JSON.stringify(depPart(' + JSON.stringify(v) + '))', box);
  t(P('2530') === '{"h":"25","m":"30"}', '　 時と分に分けられる');
  t(P('') === '{"h":"","m":""}',          '　 空のときは、どちらも空');
}



console.log('■ よく出る乗車金額のタグ（ご指示・2026/11/12）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ★金額は「数字を足していく」形に変えました（ご指示・2026/11/13）
       「1、2、3、4、5、6、7、8、9／0、00、000、0000、00000
         という形で、数値追加できる形にしてください」 */
  t(/const FARE_KEYS  = \['1','2','3','4','5','6','7','8','9'\]/.test(app),
    '★★★1段目は 1〜9');
  /* ★00000 は ありえないので外しました（ご指示・2026/11/13） */
  t(/const FARE_ZEROS = \['0','00','000','0000'\]/.test(app),
    '★★★2段目は 0・00・000・0000');
  t(app.indexOf("'00000'") === -1, '　 00000 は残っていない');
  t(/data-fa="\$\{v\}"/.test(app), '★★★押すと、うしろに足される形');
  t(/form\[fld\] = cur \+ k;/.test(app), '　 押すたびに、足していく');
  /* ★待ち時間も、同じ形にしました（ご指示・2026/11/13
       「待ち時間のタブも 1、2、3、4、5、6、7、8、9、0 にしてください」） */
  t(/padWire\('data-wa', 'wait', 3, 'f_wait'\)/.test(app),
    '★★★待ち時間も、数字を足していく形');
  t(/data-wa="\$\{v\}"/.test(app), '　 1〜9 のタグがある');
  t(/data-wa="0"/.test(app), '　 0 のタグもある');
  t(/data-fa="BS"/.test(app), '　 1つ消すボタンもある');
  t(/\.chips\.fares \.chip\{/.test(css), '　 その見た目も入っている');

  const box = {};
  vm.createContext(box);
  vm.runInContext(app.slice(app.indexOf('const FARE_CHIPS = ['),
                            app.indexOf('const DEP_H =')), box);
  const F = vm.runInContext('FARE_CHIPS', box);
  /* ★8個ずつ3段に、ぴったり収まる数にしています（ご指示・2026/11/12
       「2段目のギリギリまでタブを追加してください」）。 */
  t(F.length === 24, '★★★ぜんぶで24個（8個ずつ3段ぴったり）', F.length);
  t(F.length % 8 === 0, '★★★段のおしりが、余らない');
  t(F[0] === 600 && F[3] === 900, '　 600・700・800・900');
  t(F[4] === 1000 && F[23] === 2900, '　 1000から2900まで', F[4] + '〜' + F[23]);
}



console.log('\n■ 待ち時間のタグと、読み込み中の注記（ご指示・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const ix  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const ad  = fs.readFileSync(path.join(W, 'admin.html'), 'utf8');
  /* ★待ち時間の「0」は1段目に入れました（ご指示・2026/11/13
       「待ち時間の0のタブは1列目に収められませんか？」） */
  t(/class="chips fares w10"/.test(app), '★★★0を含めて10個を1段目に並べる');
  t(/\.chips\.fares\.w10\{grid-template-columns:repeat\(10,1fr\)/.test(css),
    '　 10列分の見た目も入っている');
  /* 2段目に数字が残っていないこと（残ると、2度出る） */
  {
    const w = app.slice(app.indexOf('class="chips fares w10"'));
    const seg = w.slice(0, w.indexOf('</div>', w.indexOf('data-wa="BS"')));
    t(!/data-wa="0"[\s\S]*data-wa="0"/.test(seg), '　 0 は1つだけ');
  }
  /* ★読み込み中の絵に、小さく注記を入れました（ご指示・2026/11/13） */
  const note = '※これはAIによるロイヤリティフリー画像のはずです';
  t(ix.indexOf(note) !== -1, '★★★表の画面に注記がある');
  t(ad.indexOf(note) !== -1, '★★★管理の画面にもある');
  t(/\.bootnote\{/.test(css), '　 その見た目も入っている');
}


console.log('\n■ 表・タグ・期間の直し（ご指示・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');

  /* ★「乗り場」と「付け待ち」は同じものなので、1つにそろえました
       （ご質問・2026/11/13「乗り場と付け待ちは、ほぼ同じ意味合いなのに、
         2つともあるのはなぜですか？」）。
       2つの名前で持つと、同じ乗せ方の売上が別々に数えられます。 */
  const box = {};
  vm.createContext(box);
  vm.runInContext(app.slice(app.indexOf('const METHODS = ['),
                            app.indexOf("/** 種類ごとの色分け")), box);
  const M = vm.runInContext('METHODS', box);
  t(M.indexOf('付け待ち') === -1, '★★★選べる種類から、付け待ちは外した');
  /* ★「乗り場」も外しました（ご質問・2026/11/16） */
  t(M.indexOf('乗り場') === -1, '★★★選べる種類から、乗り場も外した');
  const nm = vm.runInContext('normMethod', box);
  ['付け待ち', '付待ち', 'つけ待ち', 'つけまち'].forEach(function (x) {
    t(nm(x) === '乗り場', '★★★「' + x + '」は「乗り場」にそろえる', nm(x));
  });
  t(nm('乗り場') === '乗り場' && nm('ホテル') === 'ホテル', '　 ほかはそのまま');
  t(/esc\(normMethod\(r\.method\)\)/.test(app),
    '★★★前に入れた記録も、出すときにそろえる');
  /* 横棒グラフの凡例も、乗り場とまぎらわしくない言い方に */
  t(/>待ち時間<\/span>/.test(app), '　 横棒グラフの凡例は「待ち時間」');

  /* ★枠の中の字は、まん中（ご指示・2026/11/13） */
  t(/\.chip\{display:inline-flex;align-items:center;justify-content:center/.test(css),
    '★★★タグの字は、枠のまん中');
  t(/\.scroll\.tbl td\{text-align:center\}/.test(css), '★★★表の中身も、まん中');
  /* ★区切りが見えないとのご指摘（2026/11/13） */
  t(/\.scroll\.tbl th,\.scroll\.tbl td\{border-right:1px solid/.test(css),
    '★★★表に、たての区切り線がある');
  t(/\.grid-l\{stroke:#44598A/.test(css), '★★★表グラフの区切りも、明るくした');
  /* 「待」の欄に「不明」が入っても、となりに重ならないこと */
  /* ★「待」は 半角英数3文字ぶんまで詰めました（ご指示・2026/11/16
       「待は半角英数3文字分くらいまでのスペースで十分かと思います」）。
     「不明」も入るよう、その欄の字だけ小さくしてあります。 */
  t(/\.scroll\.tbl th:nth-child\(4\)\{width:22px/.test(css), '★★★「待」の欄は、半角3文字ぶん');
  t(/\.scroll\.tbl td:nth-child\(4\)\{font-size:9px;overflow:hidden/.test(css),
    '　 「不明」も欄の外に出ない');
  t(/\.scroll\.tbl td\.c-who\{width:var\(--crew-column\)/.test(css) &&
    /\.mnride-list\{grid-template-columns:var\(--crew-column\)/.test(css),
    '「名」と日別の記録で、半角カナ5文字用の列幅が共通');
  const labels = app.slice(app.indexOf('const KANA_SHORT ='), app.indexOf('\n}', app.indexOf('function kana(v)')) + 2) +
    app.slice(app.indexOf('const HAN_KANA ='), app.indexOf('\n}', app.indexOf('function hanName_(v)')) + 2);
  const label = new Function(labels + '\nreturn kana;')();
  ['ﾀﾞｲｷﾁ', 'ﾎﾟﾝｺﾂ', 'ｼﾞﾝｷﾁ', 'ｶｲﾄ', 'ｼｭﾝ', 'ｱﾅﾙ'].forEach(function (name){
    t(label(name) === name && label(name.normalize('NFKC')) === name,
      '半角・全角入力のどちらでも名札が欠けない ' + name);
  });

  /* ------------------------------------------------------------
   *  ★根拠のない数は、出さない（ご指摘・2026/11/16）
   *    「エリア指定してないのに、アツい時間帯というのはなんなのですか？
   *      どこのことをいってるのですか？
   *      根拠のないデータは絶対に載せないでください」
   *
   *  乗り場をしぼっていないときは、新地も関空もバラシも ぜんぶ混ぜた
   *  平均で「一番 高かった時間」を出していました。
   *  場所がバラバラの平均なので、どこの話かも言えない数字でした。
   * ---------------------------------------------------------- */
  {
    const ix = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    t(!/<small>アツい時間帯<\/small>/.test(ix),
      '★★★4つの数から「アツい時間帯」を外した');
    /* ★4つの数は「過去の記録」の中にあったので、
         いっしょに外れました（ご指示・2026/11/25）。 */
    t(!/hourAgg\(\)\.filter\(h => h\.n >= 3\)\.sort\(\(a,b\) => b\.avg - a\.avg\)\[0\]/.test(app),
      '★★★場所を混ぜた平均で「一番の時間」を選ぶ書き方は、残っていない');
    t(/ロングの割合＝¥10,000以上が何割か。金額の分かる記録だけで数えています/.test(app),
      '★★★数え方を、その場に書いてある');
    t(/\(\+r\.fare \|\| 0\) >= 10000/.test(app) && /rs\.filter\(hasFare\)/.test(app),
      '　 金額の分からない記録は、数に入れない');
  }

  /* ------------------------------------------------------------
   *  ★「スプレッドシートから取り込む」は、画面から外しました
   *    （ご指示・2026/11/16
   *      「スプシは、URLから自動読み込み問題なくできてるなら、
   *        スプシから読み込むという見出しや内容は非表示にしてください」）
   *
   *    毎朝7時台に、GASが ひとりでに移しています。
   *    ドライブの「おつかいの控え.txt」で、11/14・11/15・11/16 とも
   *    「読めない 0件」でした。
   * ---------------------------------------------------------- */
  {
    const vn2 = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
    const up2 = fs.readFileSync(path.join(__dirname, '..', '005-Updater.gs'), 'utf8');
    t(!/\$\{paneImport\(\)\}/.test(app),
      '★★★「スプレッドシートから取り込む」は、画面に出さない');
    t(/function paneImport\(\)/.test(app),
      '　 係そのものは消していない（自動が止まったら、戻せる）');
    /* ひとりでに移せているかは、画面で見られるようにします */
    t(/WEB_SYNC_LAST/.test(up2) && /sync: sync/.test(vn2),
      '★★★自動反映の結果（いつ・何件）を、紙に書く');
    t(!/名義/.test(up2.slice(up2.indexOf('WEB_SYNC_LAST') - 400,
                            up2.indexOf('WEB_SYNC_LAST') + 400)),
      '★★★人の名前は、その紙に書かない');
    t(/スプシから台帳へ/.test(app), '★★★【仕組みの様子】で、その結果が見られる');
  }

  /* ★期間のめどしは、営業月（ご指示・2026/11/13） */
  t(/o\.period && typeof o\.period\.mode === 'string' && o\.periodAt === filterNight/.test(app),
    '★★★営業日が変わったら、期間はその日の営業月に戻る');
  t(/periodAt: filterNight/.test(app), '　 いつの分かを、一緒に覚えている');
  t(/let onlyPlace = '', onlyCat = '', onlyBig = '', period = \{ mode: PERIOD_DEF/.test(app),
    '　 何も覚えていなければ、自動の累積期間');
}


console.log('\n■ グラフを１ページに、地図にピン（ご指示・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const ix  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');

  /* ★「比較表が沙山あっても訳が分からなくなるので
       棒グラフ 横グラフ 表グラフ これらは、同じページにまとめて
       表はそれぞれ1つだけ表示して
       好きにカスタムできる検索欄的なものを設けて出す形に」 */
  t(/function paneG\(\)/.test(app), '★★★グラフは1つの画面にまとめた');
  /* ★名前は、まーく様のご指示で付け替えました（2026/11/15）
       「線グラフ 棒グラフ 表グラフ という表記にして
         各サブタイトル(わかりやすい説明)も端的にだしてください」 */
  t(/\{ k:'sc',\s+n:'線グラフ', s:'/.test(app)
    && /\{ k:'tl',\s+n:'棒グラフ', s:'/.test(app)
    && /\{ k:'heat', n:'表グラフ', s:'/.test(app),
    '★★★中で 3つの形を選べる（線・棒・表。説明つき）');
  t(/const gMenu = /.test(app)
    && /\.gmenu\{display:grid/.test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★選び方は、メニューの形（ご指示・2026/11/15「もっとメニューぽくして」）');
  /* ★2026/11/17：いまは棒グラフだけを出します（ご指示
       「一旦棒グラフだけにして、ほかは非表示にしてください」）。
     線グラフ・表グラフは消さずに残してあり、G_SHOW に書き足せば戻ります。 */
  t(/const G_SHOW = \['sc'\];/.test(app), '★★★いまは折れ線グラフだけ');
  t(/G_KINDS_ON\.length > 1 \? gMenu\(G_KINDS_ON, gKind, 'data-gk'\) : ''/.test(app),
    '★★★1つだけのときは、選ぶところを出さない');
  t(/const G_KINDS = \[[\s\S]{0,300}k:'sc'[\s\S]{0,300}k:'heat'/.test(app),
    '　 線グラフ・表グラフは、消さずに残してある');
  t(/function gKindSet\(k\)/.test(app) && /localStorage\.setItem\(G_KEY, gKind\)/.test(app),
    '　 選んだ形を、その端末に覚える');
  t(/g:paneG, heat:paneG, tl:paneG, sc:paneG/.test(app),
    '★★★前の押しどころで来ても、同じ画面に行ける');
  t(/if \(tab === 'heat' \|\| tab === 'tl' \|\| tab === 'sc'\) \{ gKindSet\(tab\); tab = 'g'; tabSave\(\); \}/.test(app),
    '　 そのときは、その形を選んだことにする');

  /* ★地図のページ（ご指示・2026/11/13
       「マップに対して、ピンを打って 時間帯、金額別に
         例えば、20時台の￥3,000以上 という形で」） */
  t(/data-t="map"[^>]*><b>地図</.test(ix), '★★★「地図」の押しどころがある');
  t(/function paneMap\(\)/.test(app) && /map:paneMap/.test(app), '★★★地図の画面がある');
  /* ★2026/11/23：選ぶものは プルダウンにしました
       （ご指示「基本的に、選択系はプルダウンにしてほしくて」）。 */
  t(/data-mhsel="1"/.test(app), '★★★時間帯で絞り込める（プルダウン）');
  t(/data-mfsel="1"/.test(app), '★★★金額でも絞り込める（プルダウン）');
  t(/const MAP_FARES = \[\{ v:0[\s\S]{0,160}v:10000/.test(app), '★★★金額でも絞り込める（¥10,000以上まで）');
  t(/v:3000, n:'¥3,000以上'/.test(app), '　 ¥3,000以上もある（ご指示の例）');
  /* ★2026/11/16：薄い丸をやめ、白いふち付きの塗りつぶし＋件数の数字にしました */
  t(/L\.marker\(\[o\.lat, o\.lon\], \{ icon: ic/.test(app), '★★★ピンを打つ');
  t(!/L\.circleMarker\(/.test(app), '　 前の 薄い丸は、残っていない');
  /* ★お金のかかる地図は使いません（OpenStreetMap・無料・鍵なし） */
  t(/tile\.openstreetmap\.org/.test(app), '★★★地図は無料の OpenStreetMap');
  t(!/googleapis\.com\/maps|mapbox|api_key|apiKey/i.test(app), '★★★お金のかかる地図を使っていない');
  /* ★場所が分からない乗り場は、黙って落とさない */
  t(/<h2>地図に出せていない乗り場<\/h2>/.test(app),
    '★★★場所の分からない乗り場は、名前を出す');
  t(/ピンは、乗り場のあるあたりを指しています/.test(app),
    '★★★「そのあたり」だと、画面に書いてある');
  t(/function mapStop\(\)/.test(app) && /if \(tab === 'map'\) mapBoot\(\); else mapStop\(\);/.test(app),
    '　 ほかの画面に移ったら、地図は片づける');
  t(/\.pinmap\{height:360px\}/.test(css), '　 その見た目も入っている');

  /* ★ピンの見分けやすさ（ご指摘・2026/11/16
       「もっとポイントを分かりやすくしてください、全体の色合いが似ていて、
         どこに丸されてるかすぐに見分けできませんし
         色の違いの説明もしっかり記載してください」） */
  /* ★遠目の丸を「平均の1色」にしていたので、ほとんどが薄い青になり、
       全部ショートだと見えていました（ご指摘・2026/11/25）。
     いまは ショート・ミドル・ロングの割合そのものを円に塗り分けます。 */
  /* ★2026/12/06：ピンの形にしました（ご指示「もっと、ピンを指すような形で、
       もっと分類して見分けがつく形にしてください」）。
     下のとがった先が、その場所を指します。 */
  t(/className: 'pinpin'/.test(app), '★★★ピンは、下がとがった「ピンの形」');
  t(/\.pinpin \.pt\{[\s\S]{0,200}?border-top:13px solid #FFFFFF/.test(css),
    '　 とがった先も、見た目に入っている');
  t(/iconAnchor: \[d \/ 2, d \+ 11\]/.test(app),
    '★★★とがった先が、その場所を指している（丸のまん中ではない）');
  t(/function bandDom_\(o\)\{/.test(app) && /border-color:' \+ dom/.test(app),
    '★★★ふちの色＝一番多い金額帯（遠目でも見分けられる）');
  t(/function bandPie_\(o\)\{/.test(app) && /conic-gradient\(/.test(app),
    '★★★ショート・ミドル・ロングの割合を、そのまま塗る');
  /* ★件数も、円のまん中に出します（ご指摘・2026/12/04
       「これだと、件数がパッと見、分からないじゃないですか」）。
     説明には「ピンの中の数字が件数です」と書いてあったのに、
     数字を1つも出していませんでした。 */
  t(/'<b>' \+ o\.rows\.length \+ '<\/b><\/span>'/.test(app),
    '★★★件数を、ピンのまん中に出す');
  t(/\.pinpin \.ph b\{[\s\S]{0,220}?background:rgba\(8,14,26,\.86\);color:#FFFFFF/.test(css),
    '★★★色の上でも読めるよう、字のうしろに濃い丸を敷く');
  t(/<b>大きさと、中の数字<\/b>＝件数です。/.test(app),
    '　 説明と、出ているものが合っている');
  t(/\.pindot span\{[^}]*border:3px solid #FFFFFF/.test(css), '　 その見た目も入っている');
  /* ★件数の字は、円の中に入れません（ご指示・2026/11/25
       「件数はマストではないので、それよりも色別にきちんと
         遠目でもわかるようにしてください」）。押せば出ます。 */
  t(/o\.rows\.length \+ '件'/.test(app), '★★★件数は、押したときに出す');
  /* ★ピンの地図は、暗くしません（ご指摘・2026/11/17）。
       地域が読めなければ、何の役にも立ちません。 */
  t(!/class="radarmap pinmap wxmap"/.test(app),
    '★★★ピンの地図は、暗くしない（地域が読めるように）');
  /* ★「1本の平均」と書いていましたが、塗っているのは**金額帯の割合**です。
       画面に書いたことと、出ているものを食い違わせません（2026/12/06）。 */
  t(/<b>ピンの中の塗り<\/b>＝金額帯の割合/.test(app), '★★★色の意味を、画面に書く');
  t(/<b>ピンの枠線の色<\/b>＝一番多い金額帯/.test(app), '　 ふちの色の意味も書く');
  t(!/＝その乗り場の、1本の平均/.test(app), '　 もう合っていない説明は残っていない');
  t(/data-how="map"/.test(app), '★★★地図の計算方法も、押したら出せる');
  t(/<b>大きさと、中の数字<\/b>＝件数です。/.test(app),
    '★★★大きさと数字の意味も、画面に書く（1行にまとめた）');
  t(/BANDS\.map\(b => `<span><i style="background:\$\{b\.c\}"><\/i>\$\{b\.n\}（\$\{b\.d\}）<\/span>`\)/.test(app),
    '　 5段階の名前と、金額の幅を並べる');
  /* ★有名な場所とホテルのピン（ご指示・2026/11/15） */
  t(/const SPOT_GEO = \[/.test(app), '★★★有名な場所とホテルの一覧がある');
  t(/id="spotBtn"/.test(app), '★★★出す・出さないを、その場で切り替えられる');
  t(/className: 'pinspot'/.test(app) && /\.pinspot span\{[^}]*rotate\(45deg\)/.test(css),
    '★★★記録のピンとは、形を変える（白いひし形）');
  t(/記録ではありません。場所の目じるしです。/.test(app),
    '★★★記録ではないと、はっきり書く（数字と混ぜない）');

  /* ★「富裕層のお客が多い所」の欄は、まるごと なくしました
       （ご指示・2026/11/17「こんな、情報は既に周知です…
         こんな一般的な情報は、タクシードライバーの侮辱なので
         消してください」）。
     リッツ・カールトンやミシュランの星は、乗務の方ならご存じです。
     出すべきは「まだ知られていない、これから人が集まる所」でした。
     いま出せるものが無いので、何も出しません。 */
  /* ★代わりに「新しく人が集まり出した乗り場」を出します。
       自分たちの記録だけから出すので、ほかの誰も持っていないデータです。 */
  t(/function newPlaces\(\)/.test(app), '★★★新しい乗り場を見つける係がある');
  t(/<h2>新しく人が集まり出した乗り場<\/h2>/.test(app), '★★★その欄がある');
  t(/o\.first >= lim && o\.n >= HOT_MIN_N/.test(app),
    '★★★はじめてが近ごろで、3件以上たまった所だけ');
  t(/if \(!L\.length\) return '';/.test(app), '★★★無ければ、見出しごと出さない');
  t(!/RICH_SPOTS/.test(app), '★★★一般的なホテル・レストランの表は、残っていない');
  t(!/ミシュラン/.test(app.replace(/\/\*[\s\S]*?\*\//g, '')),
    '　 ミシュランの星も、残っていない');
  t(!/ウィキペディア/.test(app.replace(/\/\*[\s\S]*?\*\//g, '')),
    '　 ウィキペディアの数字も、残っていない');

  /* 地図に出す場所の表を、実際に引いてみる */
  const box = {};
  vm.createContext(box);
  vm.runInContext(app.slice(app.indexOf('function toHalfW(s)'), app.indexOf('/* 選んだものは')), box);
  const g = vm.runInContext('placeGeo', box);
  [['新地7', '北新地'], ['難波', '難波'], ['道頓堀', '道頓堀'],
   ['天神橋筋六丁目', '天神橋筋六丁目'], ['梅田ヒルトン', 'ヒルトン']].forEach(function (x) {
    const r = g(x[0]);
    t(!!r && r.key === x[1], '★★★' + x[0] + ' は 「' + x[1] + '」のあたり', r && r.key);
  });
  t(g('こんな場所はありません') === null, '★★★分からない名前には、ピンを打たない');
  /* 緯度・経度が大阪から離れていないこと（打ちまちがいを見つける） */
  const G2 = vm.runInContext('PLACE_GEO', box);
  const bad = G2.filter(function (x) {
    return !(x[1][0] > 34.3 && x[1][0] < 34.9 && x[1][1] > 135.1 && x[1][1] < 135.7); });
  t(bad.length === 0, '★★★どの場所も、大阪の中にある', bad.map(x => x[0]).join('/'));
}


console.log('\n■ パーセントを、帯の下にも出す（ご指示・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/function bandPctLine\(o\)/.test(app), '★★★帯の下に、割合を字でも並べる');
  t(/bandBar\(o\) \+ bandPctLine\(o\)/.test(app), '★★★乗り場ごとの行にも出る');
  t(/bandBar\(x\.o\) \+ bandPctLine\(x\.o\)/.test(app), '　 時間帯の行にも出る');
  t(/\.bpct\{display:flex;flex-wrap:wrap/.test(css), '　 その見た目も入っている（入らなければ折り返す）');
  t(/\.bandbar\{height:20px/.test(css), '★★★帯そのものも、太くした');
}


console.log('\n■ 次に拾えた場所（ご指示・2026/11/13）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  t(/function nextChains\(R\)/.test(app) && /function nextCard\(R\)/.test(app),
    '★★★「次に拾えた場所」がある');
  /* ★画面には出しません（ご指示・2026/12/07「これはいりません」）。
       数える係は残してあります（戻したくなったら呼ぶだけ）。 */
  t(!/nextCard\(visible\(\)\)/.test(app), '　 画面には出さない');

  /* 実際に引いてみます */
  const box = { HOT_MIN_N: 3,
    hasDep:  r => r.dep != null,
    hasFare: r => r.fare != null,
    canonPlace: p => p };
  vm.createContext(box);
  vm.runInContext(app.slice(app.indexOf('function nextChains(R)'),
                            app.indexOf('function nextCard(R)')), box);
  const nc = vm.runInContext('nextChains', box);
  const r = (u, d, dep, p, f) => ({ user_id:u, date:d, dep:dep, place:p, fare:f });
  /* 同じ人・同じ営業日で、3回 新地7 → 難波 */
  const rows = [];
  ['d1','d2','d3'].forEach(function (d){
    rows.push(r('u1', d, 20, '新地7', 1000));
    rows.push(r('u1', d, 20.5, '難波', 6000));
  });
  /* 別の人・別の日をまたいだ組み合わせは、数えない */
  rows.push(r('u2', 'd1', 21, '京橋', 2000));
  rows.push(r('u1', 'd9', 22, '心斎橋', 2000));
  /* 1回だけのつながり（京橋→心斎橋）。たまたまの1本なので出しません */
  rows.push(r('u2', 'd1', 21.5, '心斎橋', 2000));
  const out = nc(rows);
  t(out.length === 1, '★★★3件そろった組み合わせだけが出る', out.length);
  t(out[0].from === '新地7' && out[0].to === '難波', '★★★新地7 のあとは 難波');
  t(out[0].n === 3, '　 3件と数えている', out[0].n);
  t(Math.round(out[0].min) === 30, '★★★30分後と出る', out[0].min);
  t(Math.round(out[0].fare) === 6000, '★★★次の1本は ¥6,000', out[0].fare);
  /* 1件だけの組み合わせは、「たまたまの1本」なので出さない */
  t(!out.some(x => x.to === '心斎橋'), '★★★1件だけの組み合わせは出さない');
  /* 間があきすぎる（3時間超）ものは、つながりと見なさない */
  const far = [];
  ['e1','e2','e3'].forEach(function (d){
    far.push(r('u3', d, 18, 'A', 1000));
    far.push(r('u3', d, 22, 'B', 1000));
  });
  t(nc(far).length === 0, '★★★あきすぎているものは、つながりと数えない');
}


console.log('\n■ 再現性あるかも（ご指示・2026/11/15）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const ix  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  /* ★2026/11/23：【再現】は【特定】の中の1つになりました（ご指示
       「再現も、特定のGOとかの中に、一緒に入れて、ひとまとめにしてください」）。 */
  t(!/data-t="rep"/.test(ix) && /\{ k:'rep',   n:'再現',/.test(app),
    '★★★【再現】は【特定】の中の1つ');
  t(/function paneRep\(\)/.test(app) && /rep:paneRep/.test(app), '★★★その画面がある');
  /* ★2026/11/17：このページは「同じお客様」の話だけにしました（ご指示
       「同じ人のみを再現性ありと言ってるので この部分は不要なので
         消してください」）。印のある乗車だけを出します。 */
  t(/<h2>くり返しの印がある乗車<\/h2>/.test(app), '★★★題は「くり返しの印がある乗車」');
  t(/const REP_RE = /.test(app) && /再現性\|毎週/.test(app),
    '★★★「〇回目」「再現性」などの印を見つける');

  /* 実際に引いてみます */
  const box = { console: { log: function(){} } };
  vm.createContext(box);
  vm.runInContext(
    'const pad=n=>String(n).padStart(2,"0");' +
    'function canonPlace(p){ return p; }' +
    'function hasDep(r){ return r.dep !== null && r.dep !== undefined && r.dep !== ""; }' +
    'function hasFare(r){ return r.fare !== null && r.fare !== undefined && r.fare !== ""; }' +
    app.slice(app.indexOf('const REP_RE = '), app.indexOf('function paneRep()')), box);
  const P = rs => vm.runInContext('repPatterns(' + JSON.stringify(rs) + ')', box);
  const r = (d, p, h, f) => ({ date:d, place:p, dep:h, fare:f, note:'' });

  /* 1回だけは、くり返しと言わない */
  t(P([r('2026-11-06','A',20,5000)]).length === 0, '★★★1回だけは出さない');
  /* 同じ日の2本も、くり返しではない */
  t(P([r('2026-11-06','A',20,5000), r('2026-11-06','A',20,6000)]).length === 0,
    '★★★同じ日の2本は、くり返しに数えない');
  /* 毎週金曜の20時台 → 次は7日後 */
  const g = P([r('2026-10-30','A',20,5000), r('2026-11-06','A',20,7000),
               r('2026-11-13','A',20,6000)]);
  t(g.length === 1 && g[0].n === 3, '★★★3回そろえば出る', JSON.stringify(g[0] || {}));
  t(g[0].gap === 7 && g[0].next === '2026-11-20',
    '★★★間かくがそろっていれば「次は」を出す', g[0].next);
  /* 間かくがばらばらなら、日付を書かない */
  const g2 = P([r('2026-10-02','B',21,5000), r('2026-11-06','B',21,5000),
                r('2026-11-13','B',21,5000)]);
  t(g2.length === 1 && g2[0].gap === 0 && g2[0].next === '',
    '★★★間かくがばらばらなら、日付を書かない', JSON.stringify(g2[0] || {}));
  /* 曜日が違えば、別の組み合わせ */
  t(P([r('2026-11-05','C',22,5000), r('2026-11-06','C',22,5000)]).length === 0,
    '★★★曜日が違えば、くり返しとは数えない');

  const M = rs => vm.runInContext('repMarked(' + JSON.stringify(rs) + ')', box);
  const n = x => ({ date:'2026-11-06', place:'A', dep:20, fare:5000, note:x });
  ['3回目', '３回目', '再現性あり', '毎週くる', '指名'].forEach(function (x){
    t(M([n(x)]).length === 1, '★★★「' + x + '」は印として拾う');
  });
  t(M([n('梅田まで')]).length === 0, '　 そうでないメモは拾わない');

  /* ------------------------------------------------------------
   *  ★同じ枠＝同じお客様ではない（ご指摘・2026/11/16
   *    「これ、ただ単に乗り場と金額が合致してるものだけで追加してませんか？
   *      似た金額のものはあるとしても、それは同じお客様とはかぎらないので
   *      そこはきちんと再精査してください」）
   * ---------------------------------------------------------- */
  /* ★2026/11/17：枠が同じだけの欄は、まるごと なくしました（ご指示）。
       「同じお客様とは限りません」と書き添えていたこと自体が、
       このページに置くものではなかった、という証でした。 */
  t(!/<h2>同じ枠に、何度も付けている<\/h2>/.test(app),
    '★★★枠が同じだけの欄は、もう出さない');
  t(!/同じお客様とは限りません/.test(app),
    '★★★「同じお客様とは限りません」の断り書きも、要らなくなった');
  t(/function repPatterns\(/.test(app),
    '　 中の係は消していない（あとで戻せるように）');
  /* ------------------------------------------------------------
   *  ★【特定】の記録一覧も、表にそろえました（ご指摘・2026/11/16
   *    「各位置がバラバラです(日付の文字数が違った際に、一気にズレてしまってます)
   *      表と同じように構成見直ししてください」）
   * ---------------------------------------------------------- */
  t(/<div class="scroll tbl wtbl"><table>/.test(app),
    '★★★記録の一覧は、欄の幅を決めた表にする');
  /* ★時間帯と曜日を、はっきり大きく出します（ご指示・2026/11/16
       「もっと、それぞれ曜日と時間帯が目立つようにしてください」）。
     前は ふつうの字で1行書くだけで、曜日は1文字も出していませんでした。 */
  t(/<span class="wkl">時間<\/span>/.test(app), '★★★時間帯の札がある');
  t(/<span class="wkl">曜日<\/span>/.test(app), '★★★曜日の札もある（前は1文字も無かった）');

  /* ------------------------------------------------------------
   *  ★イベント1件ずつの「詳しいこと」（ご依頼・2026/11/16
   *    「ポップアップではなく、ページ内であれば アーティスト情報や、
   *      客層、客数など もっとタクシーに必要となる詳細データを、
   *      載せて分かりやすくしてもらえませんか？」）
   * ---------------------------------------------------------- */
  t(/function evDetail\(x\)/.test(app) && /evDetail\(x\) \+ `<div class="evlinks evart">/.test(app),
    '★★★1件ずつ、ページの中に 詳しいことを出す');
  /* ★ふきだし（開いた瞬間の箱）には、詳しいことを出しません
       （ご指示・2026/11/17「ポップアップでの表示では、イベント数が
         見たいのがマストなので 詳細は省き　詳細はページ内だけに」）。
     1件で画面が埋まると、肝心の件数が見えなくなります。 */
  t(/function evRows\(day, slim\)/.test(app), '★★★ふきだし用の、短い出し方がある');
  t(/\$\{evRows\(d, true\)\}/.test(app), '★★★ふきだしは、その短い形で出す');
  t(/\$\{slim \? '' : evDetail\(x\)/.test(app),
    '★★★ふきだしでは、詳しいことも リンクも出さない');
  t(/evCards\(rows, slim\)/.test(app), '　 どの種類の札にも、ちゃんと伝わっている');
  t(/【イベント】の画面で見られます/.test(app),
    '★★★どこで見られるかを、ふきだしに書いてある');
  t(/'満席なら'/.test(app) && /'客層'/.test(app) && /'話のタネ'/.test(app) && /'ひかえる'/.test(app),
    '★★★満席なら・客層・話のタネ・ひかえる の4つ');
  /* ★画面の側でも、言いかけで終わらせません（ご指摘・2026/12/08）。
       Googleスクリプトの控えが入れ替わるまでの間も、言いかけを出さないため。 */
  t(/function talkTrim_\(v\)/.test(app), '★★★言いかけを、文の切れ目まで戻す係がある');
  t(/const au = talkTrim_\(x\.au\), kn = talkTrim_\(x\.kn\), av = talkTrim_\(x\.av\);/.test(app),
    '★★★客層・話のタネ・ひかえる、どれも その係を通す');
  {
    const fn = (app.match(/function talkTrim_\(v\)\{[\s\S]*?\n\}/) || [''])[0];
    const talkTrim_ = new Function('return (' + fn + ')')();
    const cut = '今回のツアーは50年を超えるキャリアの集大成的な演出が話題で、' +
                'ユーミン自身が「宇宙」をテーマに掲げた壮大な構成が注目され';
    t(!/注目され$/.test(talkTrim_(cut)) && /…$/.test(talkTrim_(cut)),
      '★★★言いかけは、読点まで戻して「…」', talkTrim_(cut));
    t(talkTrim_('初日です') === '初日です', '　 短い一言は、そのまま');
  }
  t(/会場の席数です。その日の人数ではありません/.test(app),
    '★★★席数は「その日の人数ではない」と、はっきり書く');
  t(/客層[\s\S]{0,80}見当です/.test(app), '★★★客層は「見当」と書く');
  t(!/台/.test(app.slice(app.indexOf('function evDetail'),
      app.indexOf('function evDetail') + 1400)),
    '★★★台数の目安は、出さない（ご判断・2026/10/16）');
  t(/if \(!rows\.length\) return '';/.test(app.slice(app.indexOf('function evDetail'),
      app.indexOf('function evDetail') + 1400)),
    '★★★無いものは、その行ごと出さない');
  t(/\.evnote\{[^}]*color:#FFFFFF/
      .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '　 そえ書きも 真っ白');
  t(/const dm = \{\};[\s\S]{0,200}dayCls\(r\.date\)/.test(app),
    '★★★乗り場ごとに、曜日の区分を数えている');
  t(/dm: dm, dys: dys/.test(app), '　 その数を、画面へ渡している');
  {
    const cs2 = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/\.wk\.top\{font-size:17px/.test(cs2), '★★★1番多いものは、ひとまわり大きい');
    t(/\.wkd\.d-sun\{background:#4A1A20\}/.test(cs2),
      '★★★曜日は、表の見出しと同じ色分け');
  }
  t(!/<div class="wli">\s*' \+\s*\n?\s*'<b>' \+ esc\(fmtD\(r\.date\)\)/.test(app),
    '　 字を横に流して置く形は、残っていない');
  t(/\.scroll\.tbl\.wtbl th:nth-child\(1\),\.scroll\.tbl\.wtbl td:nth-child\(1\)\{width:42px/
      .test(fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★日づけの欄は、幅を決めてある（文字数で ずれない）');
  t(/<div class="snote">← 横にスクロールできます（横画面推奨）<\/div>' \+\s*\n\s*'<div class="tblwrap"><div class="scroll tbl wtbl"/.test(app),
    '★★★横に流れることも、先に書いてある');
  /* ★表が欄の外へ はみ出して見えていたので、角で切るようにしました
       （ご指摘・2026/11/17）。右のはしに影を出して、先があることを見せます。 */
  {
    const css2 = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
    t(/\.scroll\.tbl\{border-radius:10px/.test(css2), '★★★表は、枠の角で ぴたりと切る');
    /* ★右のはしの黒い影は、やめました（ご指示・2026/11/23
         「縦線の黒いブラーみたいなやつ…見づらすぎるにも程があるので、やめてください」）。
       表そのものが画面に収まったので、先を見せる影も要らなくなりました。 */
    t(!/\.tblwrap::after\{/.test(css2), '★★★右のはしに、黒い影を出さない');
  }

  t(!/くり返していそうな組み合わせ/.test(app),
    '　 前の題も、残っていない');
  t(!/<h2>くり返していそうな組み合わせ<\/h2>/.test(app),
    '　 前の言い方は、残っていない');
  /* 金額の平均は外しました（その人の運賃に見えてしまうため） */
  {
    const pr2 = app.slice(app.indexOf('<h2>同じ枠に、何度も付けている'),
                          app.indexOf('<h2>同じ枠に、何度も付けている') + 1600);
    t(!/o\.avg/.test(pr2), '★★★金額の平均は、この表から外した');
  }
  /* 2回だけのときは「次は」を出さない（間かくが1つしかないため） */
  const two = P([r('2026-08-16','D',23,5000), r('2026-11-15','D',23,5000)]);
  t(two.length === 1 && two[0].next === '',
    '★★★2回だけのときは「次は」を出さない（前は いつも出していた）',
    JSON.stringify(two[0] || {}));
  /* 間かくが長すぎるときも出さない */
  const far = P([r('2026-05-03','E',23,5000), r('2026-08-02','E',23,5000),
                 r('2026-11-01','E',23,5000)]);
  t(far.length === 1 && far[0].next === '',
    '★★★3か月おきのような長い間かくには、日付を書かない',
    JSON.stringify(far[0] || {}));
  t(/gaps\.length >= 2 &&/.test(app), '　 間かくが2つ以上あることを見ている');
  t(/mean <= 35/.test(app), '　 35日いないであることも見ている');
}


console.log('\n■ 仕組みの様子を、台帳にも出す（ご質問・2026/11/15）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const vn  = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  t(/function gasStatCard\(\)/.test(app), '★★★様子を出す欄がある');

  /* ------------------------------------------------------------
   *  ★台帳を開いた人が、そのまま 仕掛けを起こす（ご指示・2026/11/16
   *    「これ、何回止まれば気が済むんですか？
   *      二度と止まらない仕組みづくりにしてください」）
   *
   *  これまでは、外から受け口を叩けるのが まーく様だけでした。
   *  見張りが全部 消えると、気づくまで 止まったままでした。
   * ---------------------------------------------------------- */
  t(/function gasPoke\(\)/.test(app), '★★★台帳を開くと、受け口を叩く');
  t(/mode: 'no-cors'/.test(app), '　 返事は読まない（読めないので、叩くだけ）');
  t(/30 \* 60 \* 1000/.test(app.slice(app.indexOf('function gasPoke'),
      app.indexOf('function gasPoke') + 900)),
    '★★★その端末から叩くのは30分に1回まで');
  t(/script\\.google\\.com/.test(app),
    '★★★叩き先は、受け口の住所だけ（よそへは出さない）');
  t(/gasPoke\(\);/.test(app), '　 読み込みのたびに呼ぶ');
  t(/gasStatCard\(\)/.test(app) && /ME\.profile\.is_admin \? gasStatCard\(\) : ''/.test(app),
    '★★★まーく様だけに出る');
  t(/data\/status\.json/.test(app), '★★★小さな紙を読んでいる');
  t(/function vnStatusPush_\(force\)/.test(vn) && /VN_STATUS_PATH = "web\/data\/status\.json"/.test(vn),
    '★★★GASが、その紙を置きにいく');
  /* ★この紙は、だれでも開けるところに置かれます。
       鍵・住所・しくじりの中身は、1文字も書きません。 */
  {
    const fn = vn.slice(vn.indexOf('function vnStatusPush_'), vn.indexOf('function vnErrJa_'));
    t(!/LAST_ERRORS[\s\S]{0,200}msg/.test(fn), '★★★しくじりの中身は書かない（数だけ）');
    t(!/updWebAppUrl_\(\)\s*\)?\s*;?\s*\n[\s\S]{0,120}exec/.test(fn),
      '★★★受け口の住所も、この紙には書かない');
    t(/errN: errN/.test(fn) && /trig: trig/.test(fn), '　 数と○×だけを書いている');
  }
  t(/スクリプトの画面そのものは、ここには出せません/.test(app),
    '★★★出せない理由も、画面に書いてある');

  /* ------------------------------------------------------------
   *  ★スクリプトの画面を開かなくても済むように、中身を増やしました
   *    （ご質問・2026/11/16
   *      「Googleスクリプトへ別ページへ飛ばすのではなく
   *        webページ上で見る、もしくは同じようなページ作成をするのは
   *        不可能なのでしょうか」）。
   * ---------------------------------------------------------- */
  {
    const fn = vn.slice(vn.indexOf('function vnStatusPush_'), vn.indexOf('function vnErrJa_'));
    t(/const VN_JOB_JA = \{/.test(vn),
      '★★★見張りの名前は、日本語に直してから書く');
    t(/jobs: jobs/.test(fn), '★★★見張りの顔ぶれを書く');
    t(/beat: beat/.test(fn) && /stop: stop/.test(fn),
      '★★★最後に動いた時刻と、止まっていそうかを書く');
    t(/verNo: verNo/.test(fn) && /depN: depN/.test(fn),
      '★★★版と公開の数も書く（200・20で満杯になるため）');
    t(/errs: errs/.test(fn), '★★★しくじりは、いつ・どのあたりかだけ書く');
    t(!/x\.msg|e2\.msg/.test(fn), '★★★しくじりの中身（英語の文）は、やはり書かない');
    t(!/exec|\/exec/.test(fn), '★★★受け口の住所も、やはり書かない');
    /* ★2026/11/23：5分 → 20分。持ち時間を数えたら、
         この置き直しが イベントの見張りの時間のほとんどを食っていました。 */
    t(/Date\.now\(\) - last < 20 \* 60 \* 1000/.test(fn),
      '★★★20分に1回まで（叩かれるたびに書かない）');
    t(/VN_VERDEP_AT/.test(fn),
      '★★★版と公開の数は、1時間に1回だけ数え直す（外へ2回 聞きにいくため）');
  }
  /* ★話題のとどき具合（ここが、持ち時間を一番 食っていました・2026/11/23） */
  {
    const V2 = fs.readFileSync(path.join(G, '006-Venue.gs'), 'utf8');
    const fn2 = V2.slice(V2.indexOf('function vnBuzzPush_'),
                         V2.indexOf('function vnBuzzPush_') + 2600);
    t(/const VN_BUZZ_MIN = 180;/.test(V2), '★★★3時間に1回まで');
    t(/if \(!force && last && \(Date\.now\(\) - last\) < VN_BUZZ_MIN \* 60 \* 1000\) return true;/.test(fn2),
      '★★★しぼりが、ほんとうに効いている');
    t(/pr0\.setProperty\(VN_BUZZ_AT, String\(Date\.now\(\)\)\);[\s\S]{0,200}const rows = \[\];/.test(fn2),
      '★★★札は先に立てる（途中で切られても、すぐ やり直さない）');
    t(/if \(typeof budHeavyOk_ === "function" && !budHeavyOk_\(\)\) return false;/.test(fn2),
      '★★★持ち時間が残り少なければ、見にいかない');
  }
  /* ★様子の紙の置き直しは、黙って失敗しない（2026/11/23） */
  {
    const V4 = fs.readFileSync(path.join(G, '006-Venue.gs'), 'utf8');
    const fn4 = V4.slice(V4.indexOf('function vnStatusPush_'),
                         V4.indexOf('/** しくじりの場所を、ざっくり日本語にします'));
    t(/for \(let k = 0; k < 2 && \(code === 409 \|\| code === 422\); k\+\+\) \{/.test(fn4),
      '★★★ふだのずれで突き返されたら、取り直して 2回まで出し直す');
    t(/Utilities\.sleep\(900 \+ k \* 900\)/.test(fn4),
      '　 少し待ってから（相手が置き終わるのを待つ）');
    t(/if \(!sha3\) break;/.test(fn4),
      '　 ふだが取れなければ、あきらめる（いつまでも叩かない）');
    t(/logErr_\("vnStatusPush", new Error\("置き直せませんでした/.test(fn4),
      '★★★それでもだめなら、黙らずに控えに残す');
    t(/catch \(e\) \{\n    try \{ if \(typeof logErr_ === "function"\) logErr_\("vnStatusPush", e\);/.test(fn4),
      '　 こけたときも、控えに残す');
    const wa = fs.readFileSync(path.join(__dirname, '..', '004-WebApp.gs'), 'utf8');
    t(/vnStatusPush_\(true\)/.test(wa),
      '★★★【仕掛けを起こす】を押すと、紙が新しくなる');
    /* 画面の側 */
    t(/最終実行　/.test(app) && /定期処理一覧<\/h3>/.test(app),
      '★★★画面でも、同じものが見られる');
  }
}


console.log('\n■ 日報（写真）読み込み（ご指示・2026/11/15）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const ix  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8');
  const upd = fs.readFileSync(path.join(__dirname, '..', '005-Updater.gs'), 'utf8');

  t(/data-t="nippo"[^>]*><b>日報</.test(ix), '★★★【日報】の押しどころがある');
  t(/function paneNippo\(\)/.test(app) && /nippo:paneNippo/.test(app), '★★★その画面がある');
  /* ★読んだだけでは、記録に入れません */
  t(/<b>追加したい行だけ<\/b>を選んでください。/.test(app),
    '★★★追加する行を本人が選ぶことを画面で案内する');
  t(/data-nipadd/.test(app) && /function nippoAdd\(id\)/.test(app),
    '★★★選んだ行だけを、押してから足す');
  t(/if \(r\.dep == null \|\| r\.fare == null\) return;/
    .test(app.slice(app.indexOf('async function nippoAdd'))),
    '★★★読めなかった行は、足さない');
  /* ★写真は小さくしてから置く */
  t(/function nippoShrink\(file\)/.test(app) && /const MAX = 1400;/.test(app),
    '★★★写真は、小さくしてから置く');

  /* ★台帳の側：置き場と、見られる人の制限 */
  t(/create table if not exists public\.nippo_scan/.test(sql), '★★★台帳に置き場ができる');
  t(/alter table public\.nippo_scan enable row level security/.test(sql),
    '★★★台帳の側でも、見られる人を止めている');
  t(/create policy nippo_select[\s\S]{0,160}user_id = auth\.uid\(\) or public\.is_admin\(\)/.test(sql),
    '★★★見られるのは、置いた本人と まーく様だけ');

  /* ★GASの側：読む係 */
  t(/function nippoTick_\(\)/.test(upd) && /const NIPPO_PROMPT =/.test(upd),
    '★★★GASに、写真を読む係がある');

  /* ★写真選びの直し（ご指摘・2026/11/16
       「写真選択したのに、読み込みできてないですし、複数選択ができません」）。
     画面を作り直すと <input type="file"> も作り直され、選んだ写真が消えていました。 */
  t(/id="nipFile"[^>]*multiple/.test(app), '★★★写真は、何枚でも選べる');
  t(/let nippoFiles = \[\]/.test(app), '★★★選んだ写真を、画面の外に控える');
  t(/\$\('#nipFile'\)\.onchange/.test(app), '★★★選んだ ところで、すぐ控える');
  t(/nippoFiles\.length\s*\?\s*nippoFiles\s*:/.test(app),
    '　 控えが空のときは、選んだ欄からも拾う（取りこぼさない）');
  t(/枚 選びました/.test(app), '★★★選べたことが、画面で分かる');
  t(/async function nippoSend\(files, date\)/.test(app),
    '★★★まとめて置く（1枚ずつではない）');
  t(/for \(let i = 0; i < L\.length; i\+\+\)/.test(app),
    '★★★1枚しくじっても、残りは置く');
  t(/id="nipClear"/.test(app), '　 選び直せる');
  t(/limit=1/.test(upd.slice(upd.indexOf('function nippoTick_'))),
    '★★★1回に1枚だけ読む（6分で切られないため）');
  t(/state: "read"/.test(upd) && !/from\('rides'\)/.test(upd),
    '★★★GASは読むだけで、記録には入れない');
  t(/"nippo-read":/.test(upd) && /task === "nippo-read"/.test(upd),
    '　 おつかいからも 呼べる');

  /* ★つき合わせの決まり（5分まで・同じ金額） */
  const fn = upd.slice(upd.indexOf('function nippoTick_'));
  t(/Math\.abs\(Number\(r\.dep\) - dep\) > 5 \/ 60/.test(fn),
    '★★★時刻は5分までを「同じ乗車」と見る');
  t(/Number\(r\.fare\) !== fare/.test(fn), '★★★金額が違えば、別の乗車');

  /* ★深夜の時刻の数え方 */
  const box = {};
  vm.createContext(box);
  vm.runInContext(upd.slice(upd.indexOf('function nippoDep_'),
                            upd.indexOf('function nippoRead_')), box);
  const dp = vm.runInContext('nippoDep_', box);
  t(dp('20:35') === 20 + 35/60, '★★★20:35 は 20.58', dp('20:35'));
  t(dp('01:00') === 25, '★★★深夰1時は 25（その夜の続き）', dp('01:00'));
  t(dp('') === null, '★★★読めなければ null');
}


console.log('\n■ 【仕掛けを起こす】は、まーく様だけ（ご質問・2026/11/16）');
{
  /*
   * ★まーく様のご質問
   *   「仕掛けを起こす、というのは、
   *     僕にしか見えてないということで大丈夫でしょうか」
   *   ★出てくる所は3つあります。
   *     どれも「管理者だけ」になっていることを、ここで押さえます。
   */
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  /* その係の中だけを切り出します（かっこの数で見ます）。
     うしろの係まで入れてしまうと、そちらの守りを見て
     「入っている」と思い込みます（2026/11/16 に、実際にそうなりました）。 */
  const cut = function (name) {
    const a = app.indexOf('function ' + name);
    if (a === -1) return '';
    let d = 0, j = a;
    while (j < app.length) {
      const c = app[j];
      if (c === '{') d++;
      else if (c === '}') { d--; if (!d) break; }
      j++;
    }
    return app.slice(a, j + 1);
  };
  /* ① 一番上の赤い帯 */
  t(/if \(!\(ME\.profile && ME\.profile\.is_admin\)\) return '';/.test(cut('gasWakeBar')),
    '★★★赤い帯は、管理者だけ');
  /* ② 【記録】の「仕組みの様子」 */
  t(/if \(!\(ME\.profile && ME\.profile\.is_admin\)\) return '';/.test(cut('gasStatCard')),
    '★★★「仕組みの様子」も、管理者だけ');
  t(/ME\.profile\.is_admin \? gasStatCard\(\) : ''/.test(app),
    '　 管理者でなければ、この欄ごと出ない');
  /* ★「記録を書き出す（CSV）」は出しません（ご指示・2026/11/17） */
  t(!/paneOut\(\) \+/.test(app), '★★★CSVの書き出しは、画面に出さない');
  t(/function paneOut\(\)/.test(app), '　 中の係は消していない（あとで戻せる）');
  /* ③ 【もっと】の一覧 */
  /* ★【仕組み】は index.html の #more に1つだけ置き、
       app.js が まーく様のときだけ出します（同じものを2つ出さないため）。 */
  {
    const ix2 = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    t(/data-t="sys" id="moSys" hidden/.test(ix2), '★★★【仕組み】は、はじめは出さない');
    t(/ms\.hidden = !\(ME\.profile && ME\.profile\.is_admin\)/.test(app),
      '★★★【もっと】の一覧でも、管理者だけ');
  }
  t(/msrow wake/.test(app), '　 【仕掛けを起こす】も、その中');
  /* 【みんなの記録】は、みなさんに出したまま（ご指示・2026/11/14） */
  t(!/data-t="mina"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '　【みんな】のページは、もう無い（2026/12/07）');
  /* 他に「仕掛けを起こす」を出している所が無いこと */
  /* ★注意書き（コメント）の中の字は数えません（2026/12/03）。 */
  const appNC = app.replace(/\/\*[\s\S]*?\*\//g, '');
  t((appNC.match(/>仕掛けを起こす</g) || []).length +
    (appNC.match(/＊<\/span>仕掛けを起こす<\/b>/g) || []).length === 3,
    '★★★出てくる所は3つだけ（どれも管理者だけ）',
    (app.match(/仕掛けを起こす/g) || []).length);
}

/* ============================================================
 *  2026/11/16 のご指示（まとめて）
 * ============================================================ */
console.log('\n■ 2026/11/16 のご指示');
{
  const app  = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const idx  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const css  = fs.readFileSync(path.join(W, 'style.css'), 'utf8');

  /* ① 別のページが開くものには、必ず印と一言を付ける */
  t(/function extMark_\(\)/.test(app), '★★★別のページが開くものに、印を付ける係がある');
  t(/extMark_\(\);/.test(app), '　 画面を組み立てるたびに呼んでいる');
  t(/a\[target="_blank"\]/.test(app), '　 行き先が別ページのものを、ぜんぶ拾っている');
  t(/別のページが開きます/.test(app), '★★★言い方は「別のページが開きます」');
  t(!/content:'↗'/.test(css), '★★★↗ の印は、もう付けない');
  t(!/※ ↗ は、別のページが開きます。/.test(app.replace(/\/\*[\s\S]*?\*\//g, '')),
    '★★★その注の1行も、もう出さない');
  /* ★地図は「📍」でそろえます（ご指示・2026/11/17
       「↗️ これを使ってるのが非常に多いですが非常に分かりづらいです
         地図なら 📍 で統一してください」）。 */
  t(/const isMap = \/google\\\.\[\^\/\]\*\\\/maps\|openstreetmap\\\.org\|maps\\\.app\\\.goo\\\.gl\//
      .test(app),
    '★★★行き先が地図かどうかを、見分けている');
  t(/if \(isMap\) \{\s*\n\s*a\.classList\.add\('extmap'\);/.test(app),
    '★★★地図のリンクには、別の印を付ける');
  t(/a\.insertBefore\(document\.createTextNode\('📍'\), a\.firstChild\);/.test(app),
    '★★★地図には 📍 を付ける');
  t(/a\.extmap::after\{content:none\}/.test(css),
    '★★★地図には ↗ を付けない');
  t(/const first = a\.firstElementChild;/.test(app),
    '★★★印は「最初の中身の中」に入れる（ます目を増やさない）');
  t(/href="\/say"(?![^>]*target="_blank")/.test(app) && /ひとこと一覧を開く/.test(app),
    '　 地図でない行き先は、ボタンの文に その場で書く');

  /* ② 名前の色は「名」の欄だけ */
  t(!/\.scroll\.tbl tr\.fresh td\{background/.test(css),
    '★★★新着でも、行ぜんたいは塗らない');
  t(/\.scroll\.tbl tr\.fresh td\.c-who\{background/.test(css),
    '★★★色を付けるのは「名」の欄だけ');

  /* ③ 赤い帯は、目次より上 */
  t(/<div id="wakeTop"><\/div>/.test(idx), '★★★赤い帯の入れものがある');
  t(idx.indexOf('id="wakeTop"') < idx.indexOf('id="panesTop"'),
    '★★★赤い帯は、目次（#panesTop の上に入る）より上');
  t(/wt\.innerHTML = gasWakeBar\(\);/.test(app), '　 そこに帯を出している');

  /* ④ 乗車金額のタグ … 0 は1段目のおしり */
  t(/<button class="chip" data-fa="\$\{v\}">\$\{v\}<\/button>`\)\.join\(''\)\}<button\s*\n\s*class="chip" data-fa="0">0<\/button>/.test(app),
    '★★★乗車金額の「0」は、1段目のおしりにある');
  t(/FARE_ZEROS\.slice\(1\)/.test(app), '　 2段目は 00・000・0000 の3つ');

  /* ⑤ 天気 … 記録が足りないときは、見出しごと出さない */
  {
    const i = app.indexOf('★見出しごと出しません');
    const seg = app.slice(i, i + 900);
    t(i > 0 && !/<h2>/.test(seg), '★★★記録が足りないときは、見出しも出さない');
    t(/filterChips\(\)/.test(seg), '　 絞り込みの操作だけは残す');
  }

  /* ⑥ 地図 … 「すべて」が2つ並ばない／はじめの絞り込み */
  t(/<label for="mapHourSelect">時間帯<\/label>/.test(app) && /<label for="mapFareSelect">金額<\/label>/.test(app),
    '★★★「すべて」が何の「すべて」かを書いてある');
  t(/\.flab\{/.test(css), '　 その見た目も入っている');
  t(/mfn === 'すべて' \? '金額すべて' : mfn/.test(app),
    '　 まとめの見出しでも「すべて」が2つ並ばない');
  t(/function mapDefault_\(\)/.test(app), '★★★地図の はじめの絞り込みがある');
  /* ★期間は、もう ぜんぶの画面で同じです（PERIOD_DEF）。
       地図だけの既定は「自分の記録から見る」ことだけになりました。 */
  /* ★地図の はじめは、何も絞りません（ご指示・2026/11/17
       「地図に関しては 範囲は乗り場の指定がない状態がデフォルトで良いです」） */
  t(!/onlyMine = true;/.test(app), '★★★地図でも、はじめから絞らない');
  t(/if \(filtOn\(\)\) return;/.test(app), '　 すでに触っていたら、上書きしない');
  t(/function myTopPlace_\(/.test(app), '　 一番 付けている乗り場を出している');

  /* ⑦ タブの名前 */
  t(/<b>日報<\/b><i>写真で取り込む<\/i>/.test(idx), '★★★日報は「写真で取り込む」');
  /* ★【特定】は、絞り込みの中へ移しました（ご指摘・2026/12/08）。
       「Uber × 関空」のように、組み合わせて選べます。 */
  t(/<label>取り方<\/label>/.test(app) && /<label>特定<\/label>/.test(app),
    '★★★取り方と特定は、絞り込みの中で選ぶ');
  t(/const SP_NAMES = \['バラシ', '関空', 'チケット', '離脱'\];/.test(app),
    '　 特定は バラシ・関空・チケット・離脱');
  t((app.match(/\(!onlyWay   \|\| wayOf\(r\) === onlyWay\) &&\n  spHit_\(r, onlySp\) &&/g) || []).length === 2,
    '★★★どの画面でも、そのまま効く（visible と visibleAllDay の両方）');
  t(/onlyWay = ''; onlySp = '';/.test(app),
    '★★★「絞り込みを解除」で、取り方と特定も元に戻る');

  /* ⑧ 右下の固定ボタンは、いったん出さない／ボタン位置は 左利き→右利き */
  t(/id="fabAdd" hidden data-off="1"/.test(idx), '★★★右下の固定ボタンは出さない');
  t(/a\.hidden = a\.hasAttribute\('data-off'\) \|\| \(tab !== 'in'\)/.test(app),
    '　 data-off を外せば、そのまま戻る');
  t(idx.indexOf('data-hand="l"') < idx.indexOf('data-hand="r"'),
    '★★★ボタン位置は 左利き → 右利き の順');

  /* ⑨ 顔は、もう使っていない */
  t(!/faceSvg/.test(app) && !/FACE_EYES/.test(fs.readFileSync(path.join(W, 'shared.js'), 'utf8')),
    '★★★使っていない顔は、どこにも残っていない');
}

/* ------------------------------------------------------------
 *  🗺 地図：1件ずつの📍と、路線図の目立ちすぎ（ご指示・2026/11/17）
 *    「ひとつひとつもっと正確に📍か何かを立てて詳細もわかるように」
 *    「路線図？が目立ちすぎて、分かりづらすぎます」
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  見出しの右の【説明】（ご指示・2026/11/17）
 *    「計算して出しているものは 各見出しの右側…説明 というタブをつけて、
 *      タップしたらポップアップで 詳細の計算方法を記載してください」
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  📊 まとめスプシのレポートから取り入れたもの（ご指示・2026/11/17）
 *    「過去に色々試行錯誤した スプシでのレポートデータも
 *      参考に取り入れられそうなところは取り入れてください」
 *    レポートは、題のすぐ下に「北7 8件・北4 22件・…」と
 *    中カテゴリーごとの件数を1行で置いていました。
 * ---------------------------------------------------------- */
console.log('■ 中カテゴリーごとの件数（2026/11/17）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const idx = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ★「過去の記録」ごと外れました（ご指示・2026/11/25）。
       入れる係（ktArea）は、そのまま残しています。 */
  t(/const ka = \$\('#ktArea'\);/.test(app), '★★★そこへ入れている');
  t(/CAT_ORDER\.filter\(function \(c\)\{ return cnt\[c\]; \}\)/.test(app),
    '★★★1件も無い分けは出さない（0を並べない）');
  t(/const c = recCat\(r\)/.test(app), '　 中カテゴリーで数えている');
  t(/\.ktarea\{/.test(css), '　 その見た目もある');
}

/* ------------------------------------------------------------
 *  小さい赤い字は、白にする（2026/11/17）
 *    ご指示「webサイトの文字は全て真っ白文字にしてください」。
 *    赤（--andon）は塗りの色で、暗い背景に小さく置くと読めません。
 *    大きい数字は、差があっても読めるので そのままにしています。
 * ---------------------------------------------------------- */
console.log('■ 小さい赤い字を白にする（2026/11/17）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  [['.ktsum b', '期間の合計'], ['.newsv b', 'お知らせの版'],
   ['.nipnew', '日報の「新」'], ['.badge.adm', '管理の札'],
   ['.btrow.top .bth', 'オススメ時間帯の一番よい時間']].forEach(function (x){
    const re = new RegExp(x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{color:#FFFFFF\\}');
    t(re.test(css), '★★★' + x[1] + ' は白');
  });
  /* 大きい数字は、今までどおり赤のまま（どれが大事かが分かるように） */
  t(/\.kpi b\{[^}]*color:var\(--andon\)/.test(css), '　 大きい数字は、そのまま');
  /* 【説明】は、走りながらでも押せる高さ */
  t(/\.hhelp\{min-height:28px/.test(css), '★★★【説明】は、押せる高さにしてある');
  /* ★【説明】を足したぶん、見出しが2行に折り返していました。
       細い機種では、字の間とすきまを詰めて、1行に収めます。 */
  t(/@media \(max-width:400px\)\{[\s\S]{0,200}\.hhelp\{font-size:10px/.test(css),
    '★★★細い機種では、【説明】を詰める');
  t(/\.card > h2, #ktop > h2\{letter-spacing:0;gap:4px;font-size:16px\}/.test(css),
    '★★★320pxでは、見出しを少しだけ小さくして1行に収める');
}

/* ------------------------------------------------------------
 *  開いて最初に出るのは【天気】（ご指示・2026/11/17）
 *    「最初の表示を天気ページにしてください」
 *  ★ただし、見ている最中に画面を更新しただけなら、
 *    そのタブのまま戻します（ご指示・2026/11/12）。
 *    見分けは「最後に触ってから30分たったかどうか」。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  見た目の試しのページ（web/try/）・ご指示 2026/11/17
 *    「比較したいので 本番ではなく、テスト用に作成してもらえますか」
 *  ★本番と違うのは try.css だけ。中身は本番と同じものを読みます。
 *  ★帯（trybar）を消すと、本番と見分けがつかなくなります。
 * ---------------------------------------------------------- */
console.log('■ 見た目の試しのページ（2026/11/17）');
{
  const T = path.join(W, 'try');
  const tix = fs.readFileSync(path.join(T, 'index.html'), 'utf8');
  const tcss = fs.readFileSync(path.join(T, 'try.css'), 'utf8');
  t(/<div class="trybar">/.test(tix), '★★★試しの帯が出ている（本番と見分けがつく）');
  t(/見た目の試し/.test(tix), '　 そう書いてある');
  t(/<title>TA卍I NOTE（見た目の試し）<\/title>/.test(tix), '★★★題でも見分けがつく');
  t(/<link rel="stylesheet" href="try\.css\?v=/.test(tix), '★★★試しの上がけを読んでいる');
  t(tix.indexOf('style.css?v=') < tix.indexOf('try.css?v='),
    '★★★本番の見た目の「あと」に上がけする');
  t(/\.trybar \{/.test(tcss), '　 帯の見た目も、そこにある');
  /* 中身は本番と同じ（ここがずれると、比べる意味がなくなります） */
  ['app.js', 'shared.js', 'news.js', 'shared-faces.js', 'style.css'].forEach(function (n){
    t(fs.readFileSync(path.join(T, n), 'utf8') === fs.readFileSync(path.join(W, n), 'utf8'),
      '★★★' + n + ' は、本番と同じもの');
  });
  /* 作り直す道具が、下見と同じ流れから呼ばれていること */
  const sp = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'sync_preview.py'), 'utf8');
  t(/sync_try\.py/.test(sp), '★★★下見を作り直すと、試しも作り直される（通し忘れない）');
  const st = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'sync_try.py'), 'utf8');
  t(/if f\.name == 'try\.css'/.test(st), '★★★try.css は、作り直しで消さない');
}

console.log('■ 最初に出るのは【天気】（2026/11/17）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const idx = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  t(/let ME = null, records = \[\], names = \{\}, tab = 'in'/.test(app),
    '★★★はじめの行き先は【記録】');
  t(app.includes("!Object.hasOwn(PANES, tab)") && app.includes("tab = 'in';"), '　 知らない行き先でも【記録】に戻る');
  t(/const TAB_HOLD_MIN = 30;/.test(app), '★★★30分あいたら、覚えているタブは使わない');
  t(/if \(!at \|\| \(Date\.now\(\) - at\) > TAB_HOLD_MIN \* 60000\) return;/.test(app),
    '★★★そのときは【天気】のまま');
  t(/function tabTouch\(\)/.test(app) && /\n  tabTouch\(\);/.test(app),
    '★★★見ているあいだは、足あとを新しくする（更新しても戻らない）');
  /* ★2026/12/06：上の帯から行き先を外したので、押した形の札はありません。
       いま開いているページの名前は【メニュー】の中に出します。 */
  t(/<button type="button" data-t="in" aria-current="page">/.test(idx),
    '★★★はじめから【記録】を押した形にしておく');
  const nav = vm.createContext({
    localStorage: (() => { const m = new Map(); return { getItem:k=>m.get(k)??null,
      setItem:(k,v)=>m.set(k,v), removeItem:k=>m.delete(k) }; })(),
    history:{ state:null, pushed:0, replaceState(v){this.state=v;}, pushState(v){this.pushed++;this.state=v;} }
  });
  vm.runInContext("let ME={user:{id:'a'}},tab='in',form={};const TAB_KEY='tab',TAB_AT_KEY='at',FORM_KEY='form',TAB_HOLD_MIN=30;" +
    app.slice(app.indexOf('function accountKey_'), app.indexOf('function handLoad()')), nav);
  const routeTest = x => vm.runInContext(x, nav);
  routeTest("localStorage.setItem('form', JSON.stringify({place:'旧下書き'}));localStorage.setItem('tab','g');localStorage.setItem('at',String(Date.now()));migrateAccountRoute_();tabLoad();formLoad();");
  t(routeTest("!form.place && localStorage.getItem('form.a')===null && JSON.parse(localStorage.getItem('form')).place==='旧下書き'"),
    '所有者の記録がない旧下書きは、自動表示・移行せず元のキーに残す');
  t(routeTest("tab==='g' && localStorage.getItem('tab')===null"), '旧タブの選択は引き継ぐ');
  routeTest("form={place:'自分の下書き'};formSave();migrateAccountRoute_();");
  routeTest("routeHistory_(true);tab='recommend';tabSave();tabSave();");
  t(routeTest("history.pushed===1 && history.state.taxiRoute.page==='recommend'"), '同じ行き先を続けて押してもブラウザ履歴を増やさない');
  routeTest("ME.user.id='b';tab='in';form={};migrateAccountRoute_();tabLoad();formLoad();");
  t(routeTest("tab==='in' && !form.place"), '別のアカウントは前の利用者のタブ・下書きを開かない');
  t(routeTest("JSON.parse(localStorage.getItem('form')).place==='旧下書き' && localStorage.getItem('form.b')===null"),
    '別アカウントに切り替えても所有者不明の下書きには触れない');
  routeTest("routeHistory_(true);ME.user.id='a';tabLoad();formLoad();");
  t(routeTest("tab==='recommend' && form.place==='自分の下書き'"), '元のアカウントでタブと下書きが復元される');
  t(/<em id="nowPg"><\/em>/.test(idx),
    '★★★上の帯に無いページ（いま）の名前を出す場所がある');
  t(/const src = document\.querySelector\('#more \[data-t="' \+ litTab/.test(app),
    '　 その名前は、開いているページから取る');
}

/* ------------------------------------------------------------
 *  絞り込みは、はじめ たたんでおく（2026/11/22）
 *    プルダウンが6本 縦に並び、グラフや表が画面のずっと下へ
 *    押しやられていました。先に見たいのは中身のほうです。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  顔から出る字を、各自で変えられる（ご指示・2026/11/22）
 *    「各自で変更申請したら、全体が統一して変わる仕組みに」
 * ---------------------------------------------------------- */
console.log('■ 顔から出る字を変える（2026/11/22）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8');
  t(/function paneFaceFx\(\)/.test(app), '★★★変える欄がある');
  t(/\+ paneFaceFx\(\);/.test(app), '★★★ふきだしの欄の、すぐ下に出す');
  t(/async function faceSave\(\)/.test(app) && /\.from\('faces'\)\s*\n?\s*\.upsert/.test(app),
    '★★★変えると、台帳に入る（みんなの画面が同じ字になる）');
  t(/async function loadFaces\(\)/.test(app) && /loadFaces\(\);/.test(app),
    '★★★開いたときに、台帳から読む');
  t(/function faceFxSet\(rows\)/.test(sh), '　 読んだ字を、顔の係に渡す');
  t(/const FACE_MAX = 20;/.test(sh), '★★★打てる字数に上限がある');
  t(/文字の保存先が設定されていません/.test(app),
    '★★★棚がまだ無くても、何が起きたか分かるように書く');
  t(/create table if not exists public\.faces/.test(sql), '★★★台帳の棚を足す文がある');
  t(/alter table public\.faces enable row level security/.test(sql),
    '★★★台帳の側でも守る');
  t(/grant select, insert, update on public\.faces to authenticated/.test(sql),
    '★★★消すことはできない（字を変えるだけ）');
  /* 顔の絵が4人ぶん、置いてあること */
  ['dai', 'shun', 'jin', 'ana'].forEach(function (k){
    t(fs.existsSync(path.join(W, 'img', k + '.png')), '　 ' + k + ' の絵がある');
    t(fs.existsSync(path.join(W, 'img', k + '_s.png')), '　 ' + k + ' の小さい絵がある');
  });
}

console.log('■ 絞り込みを たたむ（2026/11/22）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/const filterChips = \(full, extra\) => `<div class="filt\$\{filtOpen \? '' : ' shut'\}">/.test(app),
    '★★★はじめは たたんでおく');
  t(/<div class="fbody">\n  \$\{extra \|\| ''\}/.test(app),
    '　 その画面だけの絞りも、同じ中に入る');
  /* ★「開いたまま」は覚えさせません（ご指示・2026/12/06）。
       覚えさせていたので、いちど開くと、次に開いたときも
       5つのプルダウンが並んだままでした。 */
  t(/let filtOpen = false;/.test(app), '　 開いたときは、いつも たたんである');
  t(/\.filt\.shut \.fbody\{display:none\}/.test(css), '　 たたんだら、中身は出さない');
  t(/<button class="fhead"/.test(app) && /id="fHead"/.test(app), '★★★押すと開く');
  t(/filtOn\(\) \? filtNowText\(\) : 'すべての記録'/.test(app),
    '★★★たたんだままでも、いま何で絞っているかが見える');
  t(/id="fClear2"/.test(app), '★★★たたんだままでも、絞り込みを解除できる');
  t(/\.filt \.fhrow\{display:grid;grid-template-columns:1fr auto/.test(css),
    '★★★並びは決め打ち（右利き・左利きで入れ替えない）');
  t(/\.filt \.fhrow \.rst\{[^}]*order:0/.test(css),
    '　 「絞り込みを解除」が、左の細いらんに回り込まない');
}

console.log('■ 見出しの【説明】（2026/11/17）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/const CALC_HELP = \{/.test(app), '★★★数え方の説明が書いてある');
  t(/function calcHelp\(k\)/.test(app), '　 見出しの字から、説明を探す');
  t(/function calcPopup\(/.test(app), '★★★押すと、箱が出る');
  /* ★見出しの名前に【説明】の字を入れません。
       入れると、2回目から名前が変わって、たたんだ覚えが外れ、
       目次にも「…説明」と出てしまいます。 */
  t(/function headText\(h\)/.test(app), '★★★見出しの字だけを取り出す係がある');
  t(/classList\.contains\('fmark'\) \|\| n\.classList\.contains\('hhelp'\)/.test(app),
    '★★★【説明】と ▼ は、名前に入れない');
  t(/function foldKey\(h\)\{ return headText\(h\)/.test(app),
    '　 たたむ名前も、そこから作る');
  t(/esc\(headText\(h\)\.replace/.test(app), '★★★目次も、そこから作る');
  t(/hb\.className = 'hhelp'/.test(app), '★★★▼ の左に【説明】を足す');
  t(/e\.stopPropagation\(\);/.test(app), '★★★押しても、見出しはたたまれない');
  t(/\.hhelp\{/.test(css) && /\.hhelp \+ \.fmark\{margin-left:0\}/.test(css),
    '★★★▼ を押しのけない形にしてある');
  /* ★説明は、実際の計算と合っていること。
       「不明」を 0 として数えない、という決まりが書いてあること。 */
  t(/0円・0分として数えると/.test(app), '★★★「不明」の扱いが書いてある');
  t(/1件は、たまたまの1本だからです。/.test(app), '★★★3件に届かないものの扱いも書いてある');
  ['いまの時間帯に強い乗り場', '乗り場別のおすすめ時間帯', '前の期間と比べる',
   'エリア別のロング割合', '乗り場の地図（ピン）'].forEach(function (k){
    t(app.indexOf("'" + k + "':") !== -1, '　 ' + k + ' の数え方がある');
  });
  /* ★「1日当たり」は、記録のある日だけで割っています（走っていない日は入れない）。
       説明と計算が食い違うと、説明のほうが嘘になります。 */
  t(/const days = new Set\(rs\.map\(r => r\.date\)\)\.size;/.test(app),
    '★★★1日当たりは、記録のある日数で割っている');
  t(/合計 ÷ 記録のある日数です。/.test(app), '　 説明も、そう書いてある');
}

console.log('■ 地図のピンと、下じきの地図（2026/11/17）');
{
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* 「前の期間と比べる」の位置ズレ（ご指摘・2026/11/17「これ、位置がズレてます」）。
     左の名前の幅が auto だと、行ごとに数字の出る場所がずれます。 */
  t(/\.cmprow\{display:grid;grid-template-columns:5\.4em minmax\(0,1fr\) minmax\(0,6\.4em\);/.test(css),
    '★★★「前の期間と比べる」は、左の名前の幅をそろえる');
  /* ★差の字が画面の外へ はみ出していました（320px で4px）。
       1つながりの字をやめて、入らなければ下の行へ落とします。 */
  t(/\.cmprow \.cd\{white-space:normal;min-width:0\}/.test(css),
    '★★★差の字は、入らなければ折り返す（画面の外へ出さない）');
  t(/<span class="cmp ' \+ cls \+ '"><b>/.test(app),
    '　 金額と割合を、2つに分けてある');
  t(/const PIN_ZOOM = 15;/.test(app), '★★★近づいたら、1件ずつの📍にする');
  t(/const drawPins = function \(\)/.test(app) && /m\.on\('zoomend', drawPins\)/.test(app),
    '★★★近づく・離れるのたびに、描き直す');
  t(/className: 'pinone'/.test(app), '★★★1件ずつの📍がある');
  t(/\.pinone span\{/.test(css), '　 その見た目もある');
  t(/isUnk\(r\.fare\) \? '#8A8F98'/.test(app),
    '★★★金額が「不明」の記録を、ショートの色にしない');
  t(/近づけると、1件ずつの📍に変わります/.test(app),
    '　 遠くから見ているときに、そう書いてある');
  /* ★下じきの地図は、暗くしません（どこの乗り場かを読むためです）。
       色みだけを落として、色のついた線路の線を目立たなくします。 */
  t(/\.pinmap \.leaflet-tile-pane\{filter:saturate\(/.test(css),
    '★★★下じきの地図は、色みだけを落とす');
  t(!/\.pinmap \.leaflet-tile-pane\{[^}]*brightness\(0?\.[0-7]/.test(css),
    '★★★暗くはしない（地名が読めなくなるため）');
}

/* ================================================================
 *  主軸の3ページを、もう一段 見やすくする（2026/11/22）
 *    「斉藤さん案：折れ線グラフ／山脇くん案：パーセント／
 *      山敷くん案：乗り場別、何時がアツいか
 *      この3ページについての見やすさの改善や、
 *      もっと向上できる部分があれば取り入れた上でブラッシュアップを」
 * ================================================================ */
console.log('\n■ 主軸の3ページのブラッシュアップ（2026/11/22）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ① ロングが1本も出ていないのに、0％の行を並べない。
        「ロングが出やすい乗り場」の下に 0％ が3つ並ぶと、
        どこも同じに見えて、走る前に何も決められません。 */
  t(/function longNoL\(rank\)\{[\s\S]{0,160}every\(function \(x\)\{ return !x\.L; \}\)/.test(app),
    '★★★ロングが1本も出ていないときを、見分けている');
  t(/function longNote\(rank\)\{[\s\S]{0,260}1本も出ていません/.test(app),
    '★★★そのときは、ロングが無いと はっきり書く');
  /* ★その表は、ランキングに1つにまとめました（ご指示・2026/12/04）。
       係（longNote・longRows）は、時間帯別ランキングで使っています。 */
  t(/longRows\(rk, 3\)/.test(app), '★★★その並びは、時間帯別ランキングで使う');
  t(/\.lrow \.lv\.nov\{color:var\(--paper\)/.test(css),
    '　 「—」は緑にしない（数字が出ているように見えるため）');
  t(/noL[\s\S]{0,300}sort\(function \(a, b\)\{ return b\.avg - a\.avg/.test(app),
    '★★★かわりに、1本の平均金額の高い順に並べ直す');
  t(/\(noL \? '—' : x\.L \+ '%'\)/.test(app),
    '★★★ロング率の欄は「—」にする（0％と書かない）');

  /* ② 線グラフ：上の空きを減らし、ロングの線を1本引く */
  t(/const raw = top \/ 5;/.test(app),
    '★★★線グラフの目盛りを細かくして、上の空きを減らした');
  t(/if \(y1 > 11000\) s \+= `<line class="longline"/.test(app),
    '★★★¥10,000 の線を引く（どの点がロングか、一目で分かる）');
  t(/>ロング<\/text>/.test(app), '　 その線に「ロング」と書いてある');
  t(/\.longline\{stroke:#E0B341;[^}]*stroke-dasharray/.test(css),
    '　 線は破線で、目盛りの線と見分けがつく');

  /* ③ 乗り場別：開いた瞬間が空っぽにならない／同じことを二度書かない */
  t(/const ready = bestReady_\(D, cnt\);/.test(app),
    '★★★出せる乗り場を、先に数えている');
  t(/: \(ready\.length \? ready\[0\]\.p : list\[0\]\);/.test(app),
    '★★★はじめに出すのは、中身が出せる乗り場');
  t(/bestPlace && cnt\[bestPlace\]\) \? bestPlace/.test(app),
    '　 ご自分でえらばれた乗り場は、勝手に変えない');
  t(/const msg = ok\.length/.test(app) &&
    !/この絞り込みでは、どの乗り場も3件そろいません[\s\S]{0,400}まだありません。<\/div>/.test(app),
    '★★★空のときの文は、1つだけ');

  /* ④ エリア別は、はじめから たたむ（上の3つの表が流れないように） */
  t(/FOLD_SHUT = \[[^\]]*'エリア別のロング割合'/.test(app),
    '★★★エリア別のロング割合は、はじめ たたんである');
}

console.log('\n■ 上の行の作り直し（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const ix  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');

  /* ★2026/11/24：ページの行き先は、画面の下の帯 ひとつになりました。
       いつも見えているので、同じ一覧を2つ持つ心配そのものが無くなりました。 */
  t(/function hdrDupe_\(\)\{/.test(app), '★★★同じメニューが2つ並ばないようにしている');
  t(!/<nav id="htabs">/.test(ix), '★★★上の帯には、同じ一覧を置かない');
  t(/nav#tabs\.botnav\{/.test(css), '★★★行き先は、下の帯ひとつ');
  t(/window\.addEventListener\('scroll', run/.test(app) &&
    /window\.addEventListener\('resize', run/.test(app),
    '　 動かしたときと、画面の向きを変えたときに見直す');

  /* ② ▼のメニューと、ページの中のメニューは同じ大きさ */
  const p1 = /#htabs\{margin:0;padding:(\d+)px\}/.exec(css);
  const p2 = /nav\{display:grid;[\s\S]{0,160}?padding:(\d+)px;/.exec(css);
  t(!!p1 && !!p2 && p1[1] === p2[1],
    '★★★▼のメニューの大きさは、ページの中のメニューと同じ',
    (p1 && p1[1]) + ' / ' + (p2 && p2[1]));

  /* ③ ます目の字は、どの札も同じ大きさで、長い名前も1行に収まる */
  t(/nav button b\{font-size:clamp\(/.test(css),
    '★★★ます目の字は、画面の幅に合わせて ぜんぶ同じだけ小さくなる');
  /* ★入口の名前は、まーく様がお決めになった「パーセント」に戻しました
       （CLAUDE.md「まーく様がお決めになった言い方は変えない」）。
       「％」と書かない決まりは、画面の中（<i>パーセント</i>）で守っています。 */
  t(/<b>パーセント<\/b>/.test(ix) && !/[％%]/.test(ix),
    '★★★「％」ではなく「パーセント」と書く');
  /* ★字の長い【パーセント】だけが、ます目から はみ出していました
       （320pxで実際に測りました・2026/11/24）。
     6等分をやめ、長い札には そのぶん広く取ります。
     width:100% が残っていると、また6等分に戻ります。 */
  t(/nav#tabs\.topnav\{display:flex/.test(css),
    '★★★メニューは、字の長さに合わせて幅を取る');
  t(/nav#tabs\.topnav button\{[^}]*flex:1 1 auto;min-width:0;width:auto/.test(css),
    '　 6等分に戻らないようにしてある');

  /* ④ ★2026/11/24：版は ページの一番下へ、一文は ページの一番上の行へ。
         上の帯そのものが たためるので、たたむ係は 帯のほうに移りました。 */
  t(/<div class="footver">/.test(ix), '★★★版は、ページの一番下（©の下）');
  t(/<div class="topline">/.test(ix), '★★★一番上の一文は、ページの一番上の行');
  /* ★下へ進むと、題と時計の行だけが消えて、メニューの行が残ります
       （ご指示・2026/11/24「スクロール時に、ロゴが消えたら、
         上がメニューに切り替わるようにして、上メニューだけに」）。
     たたむつまみは、もう置きません（手で閉じる必要がなくなったため）。 */
  t(/function scWatch_\(/.test(app) && /function barWire_\(/.test(app),
    '★★★下へ進むと、題の行が消えてメニューだけ残る');
  t(/classList\.toggle\('sc', on\)/.test(app), '　 その切り替えをしている');
  t(/body\.sc header#hdr \.hmain\{height:0/.test(
      fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '　 見た目も入っている');
  t(!/\.botbar[^{]*\{[^}]*display:(?!none)/.test(
      fs.readFileSync(path.join(W, 'style.css'), 'utf8')),
    '★★★下の帯は、もう出さない');
}

console.log('\n■ 説明タブと、右上の目次（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const ix  = fs.readFileSync(path.join(W, 'index.html'), 'utf8');

  /* ① 「このページを見てわかること」は、ページの中から外した */
  t(/function leadCard\(k\)\{ return ''; \}/.test(app),
    '★★★「このページを見てわかること」の欄は、ページに出さない');
  t(!/<div class="card lead"><h2>このページを見てわかること/.test(app),
    '　 欄そのものを作っていない');
  t(/function leadPopup\(k\)\{/.test(app),
    '★★★かわりに【説明】を押すと、箱で出る');
  /* ★2026/11/24：【説明】は、上の帯の【?】ひとつにしました
       （同じものを2つ出さない・帯を低くする、の両方のため）。 */
  t((ix.match(/data-lead="1"/g) || []).length === 1,
    '★★★【説明】は、上の帯の【?】ひとつ',
    (ix.match(/data-lead="1"/g) || []).length);
  t(/<button class="hbtn" data-lead="1"/.test(ix), '　 題のとなりに置く');

  /* ② 目次は、右上に貼り付ける */
  t(/\.tocfab\{position:fixed;right:8px/.test(css),
    '★★★目次は、右上に貼り付ける');
  /* ★目次は「縦長」にしました（ご指示・2026/12/08
       「目次はこんな横長にせず、メイン画面がしっかり見えるように、
         縦長仕様にしてください」）。 */
  t(/\.tocfab \.tocg\{grid-template-columns:1fr/.test(css),
    '★★★目次は1列（縦長）');
  t(/\.tocfab\{max-width:min\(/.test(css),
    '★★★目次の幅をおさえて、メイン画面を隠さない');
  t(/<em>' \+ \(i \+ 1\) \+ '<\/em>/.test(app) &&
    /headText\(h\)\.replace/.test(app),
    '　 番号と、見出しの名前の両方を出す');
  t(/function tocTop_\(\)\{/.test(app),
    '　 上の行の高さが変わっても、目次の位置がずれない');

  /* ③ たたむ・隠す。隠しても ≡ から出し直せる */
  t(/id="tocFold">たたむ/.test(app), '★★★【たたむ】がある');
  t(/id="tocHide">隠す/.test(app), '★★★【隠す】がある');
  t(/function tocHidden\(\)\{/.test(app) && /if \(tocHidden\(\)\) return;/.test(app),
    '　 隠したら、目次そのものを出さない');
  t(/id="tocBack"[^]{0,80}目次を出す/.test(app),
    '★★★隠しても、≡ の中から出し直せる（出し直せないと、戻せません）');
}

console.log('\n■ ▼ の形と、顔の大きい絵（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const sh  = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');

  /* ① ▼ は、どの欄でも同じ大きさ・同じ場所 */
  t(/\.fmark\{[\s\S]{0,220}width:26px;height:26px/.test(css),
    '★★★▼ の大きさは、どこでも 26px の丸');
  t(/\.card > h2 \.fmark, #ktop > h2 \.fmark\{margin-right:6px\}/.test(css),
    '★★★▼ の場所も、プルダウンの ▼ と同じ所にそろえる');
  t(/\.hbtn\{width:32px;height:32px/.test(css),
    '　 上の帯のボタンも、同じ大きさにそろえる');
  t(/i\.className = 'fmark'; i\.textContent = '▼';/.test(app),
    '　 字ではなく、同じ札として入れている');

  /* ② 顔を押すと、大きい絵が出る */
  t(/function faceBig\(fc\)\{/.test(sh), '★★★顔を押すと、大きい絵が出る');
  t(/sayFaceSrc\(fc\.k, false\)/.test(sh), '　 小さい絵ではなく、大きいほうを出す');
  t(/box\.querySelector\('\.hahafx\.big i'\)\.textContent = fc\.fx;/.test(sh),
    '★★★顔から出る字も、いっしょに出す');
  t(/\.facebig \.fbimg\{/.test(css) && /\.hahafx\.big\{/.test(css),
    '　 その見た目もある');
  t(/fimg\.onclick = function \(e\)\{ e\.stopPropagation\(\); faceBig\(fc\); \};/.test(sh),
    '　 ふきだしの横の顔から開く');
}

console.log('\n■ 一行のロゴと見出しの帯');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(!app.includes('logoFit_'), 'ロゴの幅はスクロール時に変更しない');
  t(/h1\.dn\{white-space:nowrap\}/.test(css) &&
    /h1\.dn > \.l1,h1\.dn > \.l2\{display:inline/.test(css), 'ロゴを一行で表示する');

  /* ② 見出しは帯にして、区切りを はっきりさせる */
  t(/\.card > h2, #ktop > h2\{margin:-16px -16px 12px;padding:11px 16px;[\s\S]{0,120}border-bottom:1px solid/.test(css),
    '★★★見出しは、欄いっぱいの帯にする');
  t(!/\.card > h2[^{]*\{[^}]*background:#FFF/i.test(css),
    '★★★白地にはしない（暗い車内で まぶしくなるため）');
  t(/\.card\.fold > h2, #ktop\.fold > h2\{margin-bottom:-12px/.test(css),
    '　 たたんだときは、帯だけが欄いっぱいに出る');
}

console.log('\n■ イベントの区切りと、1件だけの図（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* ① イベントは、1件ずつ はっきり区切る */
  t(/\.evrow\{border-top:0;[\s\S]{0,200}border-left:3px solid var\(--andon\)/.test(css),
    '★★★イベントは、1件ずつ 箱にして区切る');
  t(/\.evgrp > h3\{margin:0 0 8px;padding:7px 10px;[\s\S]{0,80}background:/.test(css),
    '★★★種類の見出しも、帯にしてまとまりを分ける');

  /* ② 1件しかないときに、意味のない図を出さない */
  t(/\(\(o\.nd >= 2 && hrs\.length >= 2\) \? whenBar\(o, hrs\) : ''\)/.test(app),
    '★★★記録が1件のときは、時間帯の図を出さない');
  t(/\(\(hrs\.length >= 2\)\s*\n?\s*\? whenBar\(o, hrs\) \+/.test(app),
    '★★★時間が1つしかないときも、図を出さない');
  t(!/左から ' \+ \(hrs\[0\] % 24\)[\s\S]{0,120}\n\s*'<\/div>';\n/.test(app) ||
    /hrs\.length >= 2/.test(app),
    '　 「左から 20時台 〜 20時台」と書かない');
}

console.log('\n■ イベントを LINEに送る（ご指示・2026/11/23）');
{
  t(/function evLineBtn\(which\)\{/.test(app), '★★★【LINEに送る】のボタンがある');
  t(/function evLineBtn\(which\)\{\n  if \(!\(ME\.profile && ME\.profile\.is_admin\)\) return '';/.test(app),
    '★★★まーく様の画面にだけ出す（届くのは まーく様の個人LINEだけのため）');
  t(/'line=1&d=' \+ encodeURIComponent\(which\)/.test(app),
    '　 きょうのぶん・あすのぶんを、押し分けられる');
  t(/\$\{evLineBtn\('today'\)\}/.test(app) && /evLineBtn\('tomorrow'\)/.test(app),
    '　 きょうの欄と、あすの欄の両方に出る');
}

console.log('\n■ ピンの場所を、自分で決める（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const sql = fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8');

  t(/function pinSetOpen\(name\)\{/.test(app), '★★★地図を押して、場所を決められる');
  /* ★地名でさがして、近くへ移動できます（ご指示・2026/12/07
       「Googleマップかなにかみたく、検索して近くに移動できるように」）。
     読み先は OpenStreetMap の検索（無料・鍵なし・課金の設定なし）。 */
  t(/function psFindWire_\(box\)\{/.test(app) && /nominatim\.openstreetmap\.org/.test(app),
    '★★★地名でさがして、地図を動かせる');
  /* ★つかんだ車から、叫び声が四方八方へ飛びます（ご指示・2026/12/07） */
  t(/function carYell_\(el\)\{/.test(app) && /carYell_\(el\);/.test(app),
    '★★★つかむと、叫び声が四方八方へ飛ぶ');
  t(/\.bnyell\{[\s\S]{0,200}?pointer-events:none/.test(css),
    '　 指は通す（下の車をさわれる）');
  t(/@media \(prefers-reduced-motion:reduce\)\{\.bnyell\{display:none/.test(css),
    '　 動きを切っておられる画面では、飛ばさない');
  t(/typeof funOff === 'function' && funOff\(\)/.test(app),
    '　【設定】で おふざけを切っていれば、出さない');
  t(/Date\.now\(\) - psFindAt_ < 2000/.test(app),
    '　 押しすぎを止める（窓口に迷惑をかけない）');
  t(/検索できません。地図を動かして位置を指定してください/.test(app),
    '　 さがせないときも、黙らずに そう書く');
  t(/\.psfind\{/.test(css), '　 その見た目も入っている');
  t(/db\.from\('places'\)\.upsert\(/.test(app), '　 決めた場所を、台帳に入れる');
  t(/let placeFix = \{\};/.test(app) && /async function loadPlaces\(\)\{/.test(app),
    '★★★決めた場所を読み込む');
  t(/try \{ fx = placeFix\[pkey\(p\)\]; \} catch \(e\) \{ fx = null; \}/.test(app),
    '★★★決めた場所は、もとの表より先に使う');
  /* ★一覧は、**地図に立っているピンと、そのまま同じ**にします
       （ご指示・2026/12/08「マップにピンが立ってるものに対して連動して
         マップ一覧として表を表示させて、ピンを編集ボタンも追加して」）。
     ★「ピンの乗り場」と「自分で決めたピン」の2つに分かれていたので、
       地図に出ているものと、一覧が食い違っていました。 */
  t(/data-pinset="/.test(app), '　 場所を決める・直すボタンがある');
  t(/マップ一覧（地図のピン）/.test(app),
    '★★★地図のピンと、そのまま同じ一覧を1つだけ出す');
  t(/'">ピンを修正<\/button><\/td><\/tr>'/.test(app),
    '★★★どの行からも、ピンの場所を直せる');
  t(!/\+ missCard \+ fixCard_\(\)/.test(app),
    '　 【自分で決めたピン】の欄は、もう出さない');
  t(/function fixCard_\(\)/.test(app),
    '　 ただし、係は消していない（戻したくなったら呼ぶだけ）');
  /* ★「自分で決めた」の札は、出しません（ご指示・2026/12/08
       「自分で決めた、とかはいらないです」）。 */
  t(!/<em class="pmine">自分で決めた<\/em>/.test(app),
    '　 「自分で決めた」の札は出さない');
  t(/\.psmap\{height:/.test(css), '　 その見た目もある');

  /* 台帳の棚と、守り（RLS）。消せるのは 本人と まーく様だけ */
  t(/create table if not exists public\.places/.test(sql), '★★★台帳に places の棚を作る');
  t(/create policy places_delete on public\.places[\s\S]{0,260}p\.is_admin/.test(sql),
    '★★★消せるのは、決めた本人と まーく様だけ（台帳の側でも止める）');
  t(/create policy places_insert on public\.places\n  for insert to authenticated with check \(user_id = auth\.uid\(\)\)/.test(sql),
    '　 入れられるのは、自分の名前でだけ');
}

console.log('\n■ 一番上の一文に、警報・注意報を出す（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/const WARN_URL  = 'https:\/\/www\.jma\.go\.jp\/bosai\/warning\/data\/warning\/270000\.json'/.test(app),
    '★★★出どころは 気象庁（無料・鍵なし）');
  t(/const WARN_CITY = '2710000'/.test(app), '　 大阪市に出ているものだけ');
  t(/if \(Date\.now\(\) - at\.getTime\(\) > 24 \* 3600 \* 1000\) \{ warnNow = null; return; \}/.test(app),
    '★★★1日より古い知らせは出さない（きょうの話ではないため）');
  t(/st\.indexOf\('解除'\) !== -1 \|\| st\.indexOf\('なし'\) !== -1/.test(app),
    '★★★解除されたものは出さない');
  t(/const WARN_SHOW = \['02','03'/.test(app) && !/WARN_SHOW[^\]]*'21'/.test(app),
    '★★★走りに関わらないもの（乾燥など）は出さない');
  t(/特別警報[\s\S]{0,80}return 0;/.test(app), '　 強いものから出す');
  t(/\.hver > \.sub\.warn\{/.test(css), '　 ふだんの一文と見分けがつく');
  /* 通行止め・事故を、あて推量で出していないこと */
  t(!/通行止め[\s\S]{0,40}fetch\(/.test(app),
    '★★★通行止め・事故は、確かな出どころが無いので出さない');
}

console.log('\n■ 止まっている帯を たためる（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/const WAKE_KEY = 'tn_wake_fold';/.test(app), '★★★たたんだままを覚える');
  t(/<button class="wfold" id="wFold"/.test(app), '★★★たたむ ▼ がある');
  t(/\.wakebar\.cl > span, \.wakebar\.cl > \.btn, \.wakebar\.cl > \.note\{display:none\}/.test(css),
    '★★★たたむと、中身は消える');
  t(!/\.wakebar\.cl > b\{display:none/.test(css),
    '★★★たたんでも、赤い1行は残る（止まっていることを忘れないため）');
}

console.log('\n■ 止まっていたら、開いた時点で起こす（ご指示・2026/11/23）');
{
  t(/function gasWakeAuto\(\)\{/.test(app), '★★★押していただく前に、こちらで起こす');
  t(/if \(!\(ME\.profile && ME\.profile\.is_admin\)\) return;[\s\S]{0,120}if \(!gasStale\(\)/.test(app),
    '★★★まーく様の画面だけ（ほかの方はログインしていないので、断られるだけ）');
  t(/const WAKE_AUTO_MIN = 30;/.test(app), '★★★30分に1回まで（持ち時間を食わないため）');
  t(/f\.style\.cssText = 'position:absolute;width:1px;height:1px;opacity:0;'/.test(app),
    '　 画面には1つも出さない');
  t(/setTimeout\(function \(\)\{ try \{ f\.remove\(\); \} catch \(e\) \{\} \}, 60000\);/.test(app),
    '　 置きっぱなしにしない');
  t(/gasWakeAuto\(\);/.test(app), '　 画面を作り直すたびに通る');
  /* 画面にも、動いた時間を出していること */
  t(/s2\.budMin == null \? '' :/.test(app), '★★★きょう動いた時間を、画面にも出す');
}

console.log('\n■ 一番上の絵（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* 空・街なみ・ひとことは、動かして確かめます */
  const bx2 = {};
  vm.createContext(bx2);
  vm.runInContext(app.slice(app.indexOf('const BN_POS_KEY'),
                            app.indexOf('/** 絵の中身（SVG）')), bx2);
  /* ひとことの係は、絵の下にあります */
  vm.runInContext(app.slice(app.indexOf('function bnAdvice'),
                            app.indexOf('/** 一番上の絵（【記録】の先頭） */')), bx2);
  const call = function (c){ return vm.runInContext(c, bx2); };

  /* ① 空は、開いた時刻で変わる */
  t(call('bnSky(20).k') === 'night', '★★★20時は 夜の空', call('bnSky(20).k'));
  t(call('bnSky(12).k') === 'day',   '★★★12時は 昼の空', call('bnSky(12).k'));
  t(call('bnSky(2).k')  === 'deep',  '★★★2時は 深夜の空', call('bnSky(2).k'));
  t(call('bnSky(17).k') === 'eve',   '★★★17時は 夕方の空', call('bnSky(17).k'));
  /* 24時間ぜんぶ、どこかに当てはまること（すき間を作らない） */
  let holes = 0;
  for (let h = 0; h < 24; h++) if (!call('bnSky(' + h + ').k')) holes++;
  t(holes === 0, '★★★24時間すべてに、空の色がある', holes);

  /* ② 街なみは、開いた場所の 一番近い所 */
  t(call('bnArea(34.666,135.501).k') === 'minami', '★★★難波あたりなら ミナミの街なみ');
  t(call('bnArea(34.703,135.496).k') === 'umeda',  '★★★梅田あたりなら 梅田の街なみ');
  t(call('bnArea(34.432,135.231).k') === 'kix',    '★★★関空あたりなら 関空の街なみ');

  {
    let watches = 0, stops = 0, accepted, rejected;
    const gps = {
      watchPosition(ok, bad){ watches++; accepted = ok; rejected = bad; return 73; },
      clearWatch(id){ if (id === 73) stops++; }
    };
    const gctx = vm.createContext({
      navigator:{geolocation:gps}, document:{hidden:false}, tab:'in', bnPos:null,
      bnPosAt:0, bnPosAcc:0, bnPosState:'none',
      localStorage:{removeItem(){}}, bnPosRough_:()=>true, bnPosSave:()=>{}, refreshDriveSky_:()=>{}
    });
    vm.runInContext(app.slice(app.indexOf('let bnWatchId ='), app.indexOf('function bnAsk(force)')), gctx);
    const run = code => vm.runInContext(code, gctx);
    run("bnSyncWatch_(); bnPermissionOK = true; bnSyncWatch_(); bnSyncWatch_()");
    t(watches === 1, '　 許可を得てから測位を開始し、同じ画面で監視を重ねない');
    accepted({timestamp:Date.now(),coords:{latitude:34.6688, longitude:135.5458, accuracy:15}});
    t(gctx.bnPos.la === 34.6688 && gctx.bnPosAcc === 15, '　 新しい位置と測位精度を受け取る');
    gctx.document.hidden = true; run('bnSyncWatch_()');
    gctx.document.hidden = false; run('bnSyncWatch_()');
    t(stops === 1 && watches === 2, '　 背景に移ったら停止し、戻ると監視を再開する');
    rejected({code:1});
    t(stops === 2 && gctx.bnPos === null && gctx.bnPosState === 'ng', '　 許可取り消しで監視と以前の現在地を消す');
  }

  /* ③ 走る前のひとこと（傘・防寒） */
  t(/傘/.test(call('bnAdvice({rainNow:true})')), '★★★降っていれば、傘のことを書く');
  t(/傘/.test(call('bnAdvice({rainFrom:"21",rainTo:"23"})')),
    '★★★これから降るときも、傘のことを書く');
  /* ★何時から何時までか、必ず書きます（ご指示・2026/12/07） */
  t(/21時〜24時/.test(call('bnAdvice({rainFrom:"21",rainTo:"23"})')),
    '★★★そのひとことにも、何時〜何時かを書く');
  t(/防寒/.test(call('bnAdvice({dTemp:-6})')), '★★★きのうより冷えるなら、防寒のことを書く');
  t(call('bnAdvice(null)') === '', '★★★天気が読めないときは、何も書かない（当て推量をしない）');
  t(/いってらっしゃいませ/.test(call('bnAdvice({rain3:0,dTemp:0,temp:15,hum:50})')),
    '　 何も無い日は、ひとこと送り出す');

  /* ④ 読み先は 無料・鍵なし。前の日とも比べられる */
  t(/api\.open-meteo\.com/.test(app) && !/key=|apikey/i.test(app.slice(app.indexOf('function bnWxUrl'), app.indexOf('async function bnLoadWx'))),
    '★★★天気は無料・鍵なし');
  t(/'&timezone=Asia%2FTokyo&past_days=1&forecast_days=2'/.test(app),
    '★★★前の日のぶんも取る（前日比を出すため）');
  t(/relative_humidity_2m/.test(app), '　 湿度も取る');

  /* ⑤ 場所は、いきなり聞かない */
  t(/st && st\.state === 'granted'/.test(app),
    '★★★すでに許してくださっているときだけ、黙って読む');
  t(/if \(force\) \{ go\(\); return; \}/.test(app),
    '★★★聞くのは、ボタンを押していただいたときだけ');
  t(/id="bnHere"/.test(app), '　 そのボタンがある');

  /* ⑥ ずっと動く。動きを切っておられる方では、動かさない */
  t(/@keyframes bncar\{/.test(css) && /\.bncar\{animation:bncar/.test(css),
    '★★★タクシーは ずっと走っている');
  t(/@keyframes bnwin\{/.test(css) && /@keyframes bnstar\{/.test(css),
    '　 窓の灯りと星も動く');
  t(/prefers-reduced-motion:reduce\)\{\n  \.bncar,\.bnlane/.test(css),
    '★★★動きを切っておられる方の画面では、動かさない');

  /* ⑦ 【記録】の一番上に出る */
  t(/tab === 'in'\)[\s\S]{0,20}\? \(bannerCard\(\)/.test(app), '★★★【記録】の一番上に出る');
  const periods = ['deep','deep','deep','deep','dawn','dawn','morn','morn','morn',
    'day','day','day','day','day','day','day','eve','eve','night','night','night','night','night','deep'];
  const paints = { deep:['night',.26], dawn:['night',.33], morn:['day',.12], day:['day',0], eve:['day',.34], night:['night',0] };
  t(periods.every((period,h) => {
    const sky = call('bnSky(' + h + ')');
    const scene = call('driveScene_(bnArea(34.7053,135.4905,12),bnSky(' + h + '))');
    return sky.k === period && scene.tint === paints[period][1] &&
      scene.src.endsWith('/land-skybuilding-' + paints[period][0] + '.webp');
  }), '★★★24時間の街並み・朝焼け・夕焼け・深夜の色が各時間帯に対応する');
  t(/if \(tab === 'in'\) \{\s*refreshShiftOutlook\(\);\s*refreshDriveSky_\(\);/.test(app) &&
    /svg\.dataset\.sky === sky\.k && svg\.dataset\.geokey === geoKey/.test(app) &&
    /svg\.outerHTML = bnPlate_\(area, sky\) \+ bannerSvg\(area, sky, bnWx\);/.test(app),
    '　 時間帯または場所が変わったときだけ絵を切り替え、入力フォームを保つ');
  t(call('BN_LANDMARKS.every(p => bnArea(p.la,p.lo,20).landmark.art === p.art)'),
    '★★★登録された名所それぞれの位置で、その名所の絵を選ぶ');
  t(call('bnArea(34.6688,135.5458,20).landmark.art === "imazato" && !bnArea(34.6688,135.5458,800).landmark'),
    '★★★今里を京橋と混同せず、誤差が広い場合は名所を断定しない');
  t(call('!bnArea(34.7209,135.4829,12).landmark && bnMapFrame_(bnArea(34.7209,135.4829,12)).japan'),
    '　 十三では遠くの梅田を描かず、実際の地点の地図を使う');
  t(call('bnArea(48.86,2.35,8).far && !bnMapFrame_(bnArea(48.86,2.35,8)).japan && !bnMapFrame_(bnArea(NaN,0))'),
    '　 国外と測位できなかった場所を区別する');
}

console.log('\n■ グラフの動き（ご指示・2026/11/24）');
{
  /*
   * ★まーく様のご指示（2026/11/24）
   *     「グラフ系は、サイトによくある系の、動きも付けてください」
   *
   *   ★動かしているのは CSS だけです（絵を描き直していません）。
   *   ★動きを切っておられる方の画面では、必ず止めます。
   *     ここを忘れると、乗り物に弱い方の画面で ずっと動き続けます。
   */
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  const app = fs.readFileSync(path.join(W, 'app.js'), 'utf8');

  /* ① 線グラフ：線が左から引かれる */
  t(/class="gline" pathLength="1"/.test(app),
    '★★★線グラフの線に、引いていくための印が付いている');
  t(/\.gline\{stroke-dasharray:1;stroke-dashoffset:1;/.test(css) &&
    /@keyframes gdraw\{to\{stroke-dashoffset:0\}\}/.test(css),
    '★★★線は、左から引かれていく');
  /* ② 点は、線のあとに出す（先に出ると、線より点が目立ちます） */
  t(/class="gdot"/.test(app) && /\.gdot\{[^}]*animation:gpop/.test(css),
    '★★★点は、ぽんと出る');
  t(/animation:gpop[^;}]*\.55s/.test(css), '　 線が引かれたあとに出る');

  /* ③ 棒は、のびる */
  t(/class="gwait"/.test(app) && /class="gride"/.test(app),
    '★★★横棒グラフの棒に、印が付いている');
  t(/\.gwait,\.gride\{[^}]*animation:gwide/.test(css), '★★★横棒は、左からのびる');
  t(/class="gcol"/.test(app) && /\.gcol\{[^}]*animation:gtall/.test(css),
    '★★★時間帯の縦棒は、下からのびる');
  t(/@keyframes gwide\{from\{transform:scaleX\(0\)\}/.test(css), '　 0から横へ');
  t(/@keyframes gtall\{from\{transform:scaleY\(0\)\}/.test(css), '　 0から上へ');

  /* ④ 表の中の棒・割合の帯・トロフィーの棒も、同じ動きで */
  t(/\.bar\{transform-origin:left center;animation:gwide/.test(css),
    '★★★表の中の棒も、左からのびる');
  t(/\.bandbar > span\{[^}]*animation:gwide/.test(css), '★★★割合の帯も、左からのびる');
  t(/\.trobar > span\{[^}]*animation:gwide/.test(css), '　 トロフィーの棒も、同じ動き');

  /* ⑤ 少しずつ ずらして出す（どっと出ると、目が追えません） */
  t(/\.trow:nth-of-type\(2\)\{animation-delay:/.test(css) &&
    /\.hbar:nth-of-type\(2\) \.gcol\{animation-delay:/.test(css),
    '★★★少しずつ ずらして出す');
  t(/#panes \.card\{animation:grise/.test(css), '★★★欄も、ふわっと浮かび上がる');

  /* ⑥ ★動きを切っておられる方の画面では、必ず止める */
  {
    /* ★動きを切る設定は、1か所ではありません（足すたびに増えます）。
         どこに書いてあっても見つかるよう、ぜんぶ つなげて見ます。 */
    const segs = css.match(/@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\n\}/g) || [];
    t(segs.length > 0, '★★★動きを切る設定を見ている');
    const seg = segs.join('\n');
    ['.gline', '.gdot', '.gwait', '.gride', '.gcol', '.bar', '.trow',
     '.bandbar > span', '.trobar > span', '#panes .card'].forEach(function (k){
      t(seg.indexOf(k) !== -1, '　 ' + k + ' も止める');
    });
    t(/animation:none/.test(seg), '★★★そのときは、1つも動かさない');
  }
}

console.log('\n■ トロフィー（ご指示・2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  /* 数えるところを、実際に動かして確かめます */
  const tx = {
    hasFare: function (r){ return r.fare != null && r.fare !== '' && r.fare !== '不明'; },
    isUnk:   function (v){ return v == null || v === '' || v === '不明'; },
    canonPlace: function (p){ return String(p || ''); },
    dayCls:  function (d){ return 'd-wd'; },
    normMethod: function (m){ return String(m || ''); },
    /* しるしの数えもとが増えたので、使う係も渡します（2026/11/25） */
    recBig:  function (r){ return 'ﾐﾅﾐ'; },
    recCat:  function (r){ return 'なんば'; },
    hasDep:  function (r){ return r && r.dep !== '' && r.dep != null; },
    Math: Math, Object: Object, Number: Number, String: String, Date: Date, isFinite: isFinite
  };
  vm.createContext(tx);
  vm.runInContext(app.slice(app.indexOf('const TRO_SEEN_KEY'),
                            app.indexOf('/** 自分の記録だけ')), tx);
  vm.runInContext('var records = []; var ME = { user: { id: "me" } };', tx);
  vm.runInContext(app.slice(app.indexOf('function troMine()'),
                            app.indexOf('/** 取ったもののしるし')), tx);

  const mk = function (n){
    const R = [];
    for (let i = 0; i < n; i++) {
      R.push({ user_id:'me', date:'2026-11-' + ('0' + ((i % 28) + 1)).slice(-2),
               dep: 20, wait: 10, fare: 3000, place:'なんば', method:'GO', note:'' });
    }
    return R;
  };
  vm.runInContext('records = ' + JSON.stringify(mk(12)) + ';', tx);
  let got = vm.runInContext('troAll()', tx);
  const by = {}; got.forEach(function (x){ by[x.k] = x; });
  t(by.n1.on === true,  '★★★1本 入れたら「はじめの1本」がそろう');
  t(by.n10.on === true, '★★★12本なら「10本」もそろう');
  t(by.n50.on === false, '★★★50本は、まだ');
  t(by.n50.raw === 12 && by.n50.need === 50,
    '★★★まだのものも「いま/あと何本か」が分かる', by.n50.raw + '/' + by.n50.need);
  t(by.L1.on === false, '　 ロングが無ければ、ロングのしるしは付かない');
  t(by.mgo.on === true, '　 GOの記録があれば、GOのしるしが付く');
  /* ★100こにしました（ご指示・2026/11/25
       「現時点では、100個のアンロックを作ってください」）。 */
  t(got.length === 100, '★★★しるしは ちょうど100こ', got.length);
  /* ★17時台・毎日出勤のしるしは、やめました（ご指示・2026/11/25） */
  t(!got.some(function (x){ return /17時台/.test(x.d); }),
    '★★★17時台のしるしは、もう無い');
  t(!got.some(function (x){ return /続けて記録/.test(x.d); }),
    '★★★毎日 出勤をすすめるしるしは、もう無い');
  /* しるしの名札が、ぜんぶ ちがうこと（同じ名札があると、見分けがつきません） */
  {
    const ks = got.map(function (x){ return x.k; });
    t(new Set(ks).size === ks.length, '　 名札が重なっていない');
  }

  /* 他人の記録は数えません（人と人を並べないため） */
  vm.runInContext('records = ' + JSON.stringify(
    mk(12).map(function (r){ return Object.assign({}, r, { user_id:'other' }); })) + ';', tx);
  got = vm.runInContext('troAll()', tx);
  t(got.filter(function (x){ return x.on; }).length === 0,
    '★★★人の記録は数えない（自分のぶんだけ）');

  /* 画面の作り */
  t(/function paneTro\(\)\{/.test(app) && /tro:paneTro/.test(app), '★★★トロフィーの画面がある');
  t(/data-t="tro"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '★★★押しどころがある');
  t(/class="trotile ' \+ x\.t \+ \(x\.on \? ' on' : ''\)/.test(app),
    '★★★まだのものも、薄く出す（何が残っているか分かるように）');
  t(/\.trotile:not\(\.on\)\{opacity:\.62/.test(css) && /\.trotile\.on\{opacity:1/.test(css),
    '　 薄いのと、そろったものの見分けがつく');
  t(/つぎの段まで あと <b>' \+ lv\.next/.test(app) &&
    /'<span><i>そろった<\/i><b>' \+ got\.length/.test(app),
    '★★★残りの数を出す');
  t(/もう少しで届くもの/.test(app), '★★★もう少しで届くものを、先に出す');
  t(/function troPopup\(got, demo\)\{/.test(app), '★★★手に入れたら、その場で知らせる');
  /* ★案内では、実際に見本を出します（ご指示・2026/12/07） */
  t(/if \(!demo && troPopOff\(\)\) return;/.test(app), '　 案内の見本は、切っていても出す');
  t(/troPopup\(\[\{ k:'demo'/.test(app), '　 トロフィーの案内で、見本が出る');
  t(/troSeenSave\(now\);/.test(app), '★★★一度 知らせたものは、二度と出さない');
  t(/\.trogrid\{display:grid;grid-template-columns:repeat\(3/.test(css),
    '　 ます目で並べる（ゲームらしく）');
}

console.log('\n■ わざと休んでいるときは、赤い帯を出さない（2026/11/23）');
{
  const css = fs.readFileSync(path.join(W, 'style.css'), 'utf8');
  t(/if \(st\.budMin != null && st\.budStop && st\.budMin >= st\.budStop\) \{/.test(app),
    '★★★持ち時間を使い切って休んでいるときを、見分ける');
  t(/restbar/.test(app) && /\.restbar\{/.test(css), '★★★そのときは、赤くない帯を出す');
  t(/お休み中/.test(app), '　 壊れていないことが、ことばで分かる');
  t(/st\.budMin \+ '分／90分/.test(app), '　 何分 使ったかを出す');
  /* 休んでいるときに【仕掛けを起こす】を出さない（押しても持ち時間を食うだけ） */
  {
    const i0 = app.indexOf('function gasWakeBar(){');
    const seg = app.slice(i0, i0 + 4200);
    const i1 = seg.indexOf('restbar');
    const i2 = seg.indexOf("'仕掛けを起こす</a>'");
    t(i1 > 0 && i2 > i1, '★★★休んでいるときは、起こすボタンを出さない', i1 + '/' + i2);
  }
}

console.log('\n■ 押しどころは、ページを作り直しても効く（2026/11/25・しくじり）');
{
  /*
   * ★トロフィーを押しても何も出ませんでした。
   *   受け付けを「ページの中身を作る前」に1つずつ付けていたので、
   *   作り直すたびに外れていました。設定の切り替え・地図のピン・
   *   ページへ飛ぶボタンも、同じ理由で効いていませんでした。
   *   body でまとめて受ける形にして直しました。
   */
  t(/function bodyWire_\(\)\{/.test(app), '★★★body でまとめて受ける係がある');
  t(/if \(bodyWire_\.done/.test(app), '　 受け付けは1回だけ付ける（二重に動かない）');
  /* 1つずつ付ける書き方が戻っていないこと */
  ['data-tro', 'data-trog', 'data-pinset', 'data-pindel', 'data-goto', 'data-lead']
    .forEach(function (k){
      t(!(new RegExp("querySelectorAll\\('\\[" + k + "\\]'\\)\\.forEach")).test(app),
        '　 ' + k + ' を1つずつ付けていない');
    });
  t(/if \(tro\) \{ troDetail\(tro\.dataset\.tro\); return; \}/.test(app),
    '★★★しるしを押すと、箱が出る');
  t(/t\.id === 'setTro'/.test(app) && /t\.id === 'setToc'/.test(app),
    '★★★設定の切り替えも、body で受ける');
}

console.log('\n■ しるしの箱（ご指示・2026/11/25）');
{
  /* 「各トロフィーをタップしたら、アンロック条件などを
      ポップアップで表示させてください」 */
  t(/<div class="trodetd"><em>開くには<\/em>/.test(app), '★★★開く条件を、まず出す');
  t(/TRO_GINFO\[x\.g\] \? '<div class="trodetg"><em>数え方<\/em>'/.test(app),
    '★★★何を数えているかも出す');
  t(/<div class="trodetx"><em>つぎは<\/em>/.test(app), '★★★つぎの段も出す');
  t(/アンロック済み/.test(app), '　 もう持っているものは、そう書く');
  /* まだのものは、色を抜いて鍵を出します（何が残っているか分かるように） */
  t(/\.trotile:not\(\.on\) \.trobadge\{filter:saturate/.test(css2()),
    '未獲得でも等級が分かる色を残す');
  t(/\.trotile:not\(\.on\):before\{content:"🔒"/.test(css2()), '　 鍵のしるしを出す');
}

console.log('\n■ 走る車のグレード（ご指示・2026/11/25）');
{
  /* 「走る車は、トロフィー数に応じて
      グレードが高い車に変更していってください」 */
  t(/const CAR_GRADES = \[/.test(app), '★★★車のグレードの表がある');
  t(/function carGrade\(got\)\{/.test(app) && /function carNext\(got\)\{/.test(app),
    '★★★いまの車と、つぎの車が出せる');
  t(/function troGot_\(\)\{/.test(app) && /x\.on; \}\)\.length;/.test(app),
    '★★★そろえたしるしの数から決める（作り物の数を使わない）');
  t(/carSvg_\(g, GND - 12/.test(app), '★★★絵も、そのグレードで描き分ける');
  /* ★「いまの車」の札は、やめました（ご指示・2026/12/07）。
       段（Lv）は 上の帯に出て、押すと【トロフィー】へ行けます。 */
  t(/id="lvChip"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')) &&
    /'Lv\.' \+ troLv\(g\)\.lv/.test(app),
    '★★★段（Lv）を、上の帯に出す');
  t(/data-goto="tro"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '　 押すと【トロフィー】へ行ける');

  /* ---- 【記録】にも「いま」を出す（ご指示・2026/12/07） ---- */
  /* ★出せないとき（記録が足りないとき）は、見出しごと出しません。 */
  t(/function hotNowCard_\(now, detailed = false\)/.test(app), '★★★【記録】に「いま」の中身を出す');
  t(/id="shiftOutlook"[^\n]*hotNowCard_\(\)[^\n]*evSoonCard_\(\)[\s\S]{0,100}leadCard\('in'\)/.test(app),
    '　 【記録】の、絵のすぐ下に出す');
  /* ★終演の情報も、1画面目に出します（ご指摘・2026/12/08
       「最初の1画面に…③その時間に関係する乗り場規制・終演情報」）。 */
  t(/function evSoonCard_\(now\)/.test(app) && /evSoonCard_\(\) \+/.test(app),
    '★★★このあと終わる催しも、【記録】の1画面目に出す');
  t(/if \(left < 0 \|\| left > EV_SOON_H \* 60\) return null;/.test(app),
    '　 終わった催しと、まだ先の催しは出さない');
  t(/const m = String\(x\.e \|\| ''\)\.match/.test(app),
    '　 終演の分かっているものだけ（時刻を決められないものは出さない）');
  const outlook = app.slice(app.indexOf('function hotNowCard_('), app.indexOf('function paneHot(now)'));
  t(outlook.includes("if (!detailed) return '';"), '★★★十分な記録がなければ候補は出さない');
  t(outlook.includes('これから並ぶと良い所'), '次に並ぶ場所だと分かる見出し');
  t(outlook.includes('hotWindowLabel_(got)') && outlook.includes('esc(when)'), '対象の時間帯と集計期間が分かる');

  /* ---- 付け待ちは「並び始めた時刻」で数える（ご指摘・2026/12/08） ----
     ★23:50から40分 待って 0:30 に乗せた記録は、これまで
       「0:30ごろの実績」でした。行くべき時刻は 23:50 のほうです。 */
  t(/function hotQueueAt_\(r\)/.test(app) &&
    /let q = dep - \(w \/ 60\);/.test(app),
    '★★★並び始めた時刻（乗せた時刻 − 待ち分数）で数える');
  t(/if \(isUnk\(r\.wait\)\) return dep;/.test(app),
    '　 待ちが不明なら、乗せた時刻のまま（0分とみなさない）');
  t(/const q = hotQueueAt_\(r\);\n    if \(q == null\) return false;\n    return hotDist\(q, c\.h\) <= win;/.test(app),
    '★★★拾うときも、その時刻で見る');
  /* ★根拠の数は「金額の分かっている本数」。総数で見ると、
       3件のうち金額が1件でも並びに出て、その1本が順位を決めていた */
  t(/const okRows = g\.filter\(function \(x\)\{ return x\.fn >= HOT_MIN_N; \}\);/.test(app),
    '★★★金額の分かっている本数で、出すかどうかを決める');
  t(/'<div class="hs">金額あり ' \+ x\.fn \+ '件／' \+ x\.n \+ '件・待ち '/.test(app),
    '　 その件数を、画面にも出す');
  /* ★待ちは中央値（平均だと、1本の長い待ちに引っぱられる） */
  t(/function medOf_\(xs\)/.test(app) && /wmed: medOf_\(wt\)/.test(app) &&
    /Math\.round\(x\.wmed\)/.test(app),
    '★★★待ちは中央値（まん中の値）で出す');

  /* 見本の顔と、台帳の上の顔は、同じ部品で名前とセリフを組み立てる。 */
  {
    const shared = sh2();
    const header = app.match(/function hFaceSet_\(\)\{[\s\S]*?\n\}/)[0];
    const login = fs.readFileSync(path.join(W, 'login.html'), 'utf8');
    const index = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    const logo = html => html.match(/<h1 class="dn">[\s\S]*?<\/h1>/)[0];
    t(logo(login) === logo(index), 'ログイン前後とも同じ2段のロゴ');
    t(/mount\.innerHTML = faceMarkup_\(fc\)/.test(shared) && /bindFace_\(mount, fc\)/.test(shared),
      'ログイン前の顔と効果文字を共通部品で描く');
    const config = shared.slice(shared.indexOf('const FACES = ['),shared.indexOf('function faceDir_'));
    const readPhrase = new Function(config + "FACES[0].fx='認証後の設定';return LOGIN_FACES[0].fx;");
    t(readPhrase() === 'あっとございまぁーす！', '個別に編集した台帳の言葉が、ログイン基準の見出しに混ざらない');
    const render = new Function('document', 'LOGIN_FACES', 'pick', 'sayFaceSrc', 'faceBig', 'sayWire_', 'sayFit',
      shared.slice(shared.indexOf('function faceMarkup_'), shared.indexOf('/** いまの箱に、顔とひとこと')) +
      'let headerGoodNext=false;const SAY_GOOD=["良い"], SAY_BAD=["通常"];' + header + '\nhFaceSet_();');
    for (const [k, n, fx] of [['dai', 'ダイスケ', 'あっとございまぁーす！'], ['jin', 'ジンキチ', 'やんね？やんね？'],
                              ['ana', 'アナル', '※◆§▲＠◇＃'], ['shun', 'シュン', '変更後のひとこと']]) {
      const name = {}, effect = {}, bubble = {}, img = { style: {}, setAttribute(){} };
      const mount = {querySelector(selector) { return {'.facen':name, '.hahafx i':effect, '.bubble .t':bubble, '.facebox .face':img}[selector]; }};
      render({getElementById:id => id === 'hFace' ? mount : null}, [{k,n,fx}], faces => faces[0],
        (key,small) => '/img/' + key + (small ? '_s' : '') + '.png', () => {}, () => {}, () => {});
      t(mount.innerHTML.includes('/img/' + k + '_s.png') && name.textContent === n && effect.textContent === fx && bubble.textContent === '通常',
        '台帳の上の帯で、' + n + 'の絵・名前・設定したセリフが一致する');
    }
  }
  /* ★時計は けっして縮めません（ご指摘・2026/12/07「時刻が見切れる」） */
  t(/header#hdr \.hclock\{flex:0 0 auto;/.test(css2()),
    '★★★時計は縮めない（秒の最後から切れていた）');
  /* ★★★ 上の帯の時計は、**入るときだけ秒まで**出します
       （ご指摘・2026/12/08「上部メニューで秒数表示されてないのは何故ですか？」）。
     分までだと1分に1回しか変わらないので、止まって見えていました。 */
  t(/let clkSec_ = null;/.test(app) && /function clkFits_\(\)/.test(app),
    '★★★秒を出せるかを、その場で測る');
  t(/'>:' \+ z\(d\.getSeconds\(\)\) \+ '<\/s>'/.test(app),
    '★★★入るときは、秒まで出す');
  /* ★秒は、時刻と まったく同じ大きさ・同じ濃さ（ご指摘・2026/12/08
       「秒数の文字大きさと色が日時と違う」）。
     小さく薄くしていたので、同じ1つの時刻に見えませんでした。 */
  t(/header#hdr \.hclock i\{font-style:normal;font-size:11px;opacity:\.8\}/.test(css2()) &&
    /header#hdr \.hclock s\{text-decoration:none;font-size:11px;opacity:\.8\}/.test(css2()),
    '★★★秒は、時刻と同じ大きさ・同じ濃さ');
  t(/header#hdr \.hclock i\{font-size:10px\}/.test(css2()) &&
    /header#hdr \.hclock s\{font-size:10px\}/.test(css2()),
    '　 細い機種でも、同じ大きさ');
  /* ★55〜59秒だけ、薄いピンク（ご指示・2026/12/08） */
  t(/header#hdr \.hclock s\.p5\{color:#FFB3D1;opacity:1\}/.test(css2()),
    '★★★55〜59秒は、薄いピンク');
  t(/d\.getSeconds\(\) >= 55 \? ' class="p5"' : ''/.test(app),
    '★★★55秒から、その色にする');
  t(/clkSec_ = null;                 \/\* 幅が変わったら/.test(app),
    '　 幅が変わったら、測り直す');
  t(/function bnClockTxt_\(\)/.test(app), '　 秒は、絵の中の時計に出す');
  t(/prefers-reduced-motion:reduce\)\{\.hahafx\{display:none\}\}/.test(css2()) &&
    /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) return;/.test(app),
    '動きを減らす設定では、顔の自動切り替えと文字のアニメーションを休む');
  /* 黒い車が、道と同じ暗さで消えないこと */
  {
    const seg = app.slice(app.indexOf('const CAR_GRADES'), app.indexOf('function carGrade'));
    const dark = (seg.match(/body:'#([0-9A-Fa-f]{6})'/g) || []).map(function (x){
      return parseInt(x.slice(7, 13), 16);
    });
    const road = 0x171B26;
    const near = dark.filter(function (v){
      const d = function (a, b){ return Math.abs(((a >> b) & 255) - ((road >> b) & 255)); };
      return d(v, 16) + d(v, 8) + d(v, 0) < 24;
    });
    t(near.length === 0, '★★★道と同じ暗さの車を作らない（見えなくなる）', near.length);
  }
}

console.log('\n■ グラフの色は、人ごと（ご指示・2026/11/25）');
{
  /* 「グラフの丸の色ですが 日付別に色変えするのではなく
      ユーザー別に統一した色変えにしてください」 */
  t(/const UCOL = \{/.test(app) && /function ucol\(uid\)\{/.test(app),
    '★★★人ごとの色を決める係がある');
  t(/const c = ucol\(du\.u\);/.test(app), '★★★線グラフの点と線は、人の色');
  t(!/function dcol\b/.test(app) && !/const dcol /.test(app),
    '★★★日付ごとに色を変える係は、残っていない');
  t(!/dcol\(/.test(app), '　 どこからも呼んでいない');
  /* 名前の分からない方が2人いても、見分けがつくこと */
  t(/'不明' \+ \(unk > 1 \? \(\+\+k\) : ''\)/.test(app),
    '★★★「不明」が並んでも、どちらの色か分かる');
  t(/色は、人ごとに分けています/.test(app), '　 画面の説明も、そうなっている');
  t(!/日付ごとに色を変えています/.test(app), '　 前の説明が残っていない');
}

console.log('\n■ 画面のへりと、読む字の大きさ（2026/11/25）');
{
  /* スマホのゲーム画面の作り方を調べて、効くものだけ入れました。 */
  t(/header#hdr\{padding-top:env\(safe-area-inset-top/.test(css2()),
    '★★★ノッチの下に、題が隠れない');
  t(/padding-bottom:calc\(28px \+ env\(safe-area-inset-bottom/.test(css2()),
    '　 下の線にも、かぶらない');
  t(/\.card \.note,#ktop \.note\{font-size:13px/.test(css2()),
    '★★★走りながら読む字を、小さくしすぎない');
  t(/\.trotile:active[^{]*\{transform:scale\(\.96\)/.test(css2()),
    '★★★押したことが、その場で分かる');
  t(/prefers-reduced-motion:reduce\)\{\n  nav#tabs\.topnav button:active/.test(css2()),
    '★★★動きを切っておられる方の画面では、動かさない');
}

console.log('\n■ 上の帯は いつも出す・たためる（ご指示・2026/11/25）');
{
  const ix = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  t(/body\.sc header#hdr \.hmain\{height:auto/.test(css2()),
    '★★★下へ進んでも、題・時計・【?】は消えない');
  t(/id="hFold"/.test(ix) && /class="hfold"/.test(ix), '★★★たたむつまみがある');
  /* ★たたむのは【メニューの行】だけです（ご指示・2026/12/07
       「上部メニューの折りたたみですが、メニューのみを折りたたむ形に」）。
       題・時計・顔・段（Lv）・【?】は、たたんでも残ります。 */
  t(!/body\.hdrcl header#hdr \.hmain,/.test(css2()), '★★★たたむのは、メニューの行だけ');
  t(/body\.hdrcl header#hdr nav#tabs\.topnav,/.test(css2()), '　 メニューの行は隠れる');
  t(/header#hdr \.hfold\{display:block/.test(css2()),
    '★★★たたんでも、つまみは必ず残る（残さないと戻せない）');
  t(/localStorage\.setItem\(key, on \? '1' : '0'\)/.test(app),
    '　 たたんだままを覚える');
}

console.log('\n■ ふきだしは、車の絵の中（ご指示・2026/12/04）');
{
  const ix = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  /* ★下に固定していた ふきだしは、やめました
       （「下の固定ふきだしはやめて、車のイラスト部分でふきだしをいれて」）。 */
  t(!/<div class="saybar" id="sayBar">/.test(ix), '★★★下に固定する入れものは、もう無い');
  t(/<div id="saymount" class="saymount bnsay"><\/div>/.test(app),
    '★★★ふきだしの置き場は、絵の中（bnover の中）');
  /* ★場所・時刻と重ならず、その右に出ること */
  t(/<span class="bnwho">[\s\S]{0,400}?class="bnwhere"[\s\S]{0,400}?class="bnwhen"/.test(app),
    '★★★場所と時刻は、1つのまとまりで左に置く');
  t(/\.bnover\{[\s\S]{0,260}?grid-template-columns:minmax\(0,auto\) minmax\(0,1fr\)/.test(css2()),
    '★★★ふきだしと場所・時刻は、ます目を分けて重ねない');
  /* ★2026/12/07：左の幅に上限を決め、ふきだしは必ず その右に置きます
       （ご指摘「ふきだしが、梅田・北の地点と被ってるじゃないですか」）。 */
  t(/\.bnover > \.bnwho\{max-width:54%\}/.test(css2()),
    '　 場所・時刻が広がりすぎない');
  t(/\.bnover > \.saymount\.bnsay\{justify-self:end/.test(css2()),
    '　 ふきだしは、必ず右のます目に入る');
  t(/id="bnHere2"/.test(app), '★★★場所の札を押すと、読み直せる');

  /* ---- 顔とふきだしの位置を、ほんとうに固定する（ご指摘・2026/12/07
         「ふきだしと顔の位置がめちゃくちゃ」「どうして固定として直ってないのか」）
     ★顔は ふきだしの**右**に置いていたので、ひとことが長いほど
       顔が右へ、短いほど 左へ ずれていました。
     ★顔を先・ふきだしを後にすれば、どちらも左はしが動きません。 ---- */
  t(/\.bnover > \.saymount\.bnsay > \.facebox\{order:0\}/.test(css2()),
    '★★★顔は、いつも左はし（ひとことの長さで動かない）');
  t(/\.bnover > \.saymount\.bnsay > \.bubble\{order:1;flex:0 1 auto\}/.test(css2()),
    '★★★ふきだしは、顔のすぐ右（左はしは動かず、右へ伸びる）');
  t(/\.bnover > \.saymount\.bnsay\{justify-content:flex-start;align-items:flex-start\}/
      .test(css2()),
    '★★★上ぞろえ（2行になっても、ふきだしの上が動かない）');

  /* ---- 📍 のとなりに「地図」（ご指摘・2026/12/07
         「📍マークの横には 地図という文字を入れてもらわないと
           初見の人がわかると思いますか？」） ---- */
  t(!/rel="noopener">📍<\/a>/.test(app),
    '★★★「📍」だけの札を、1つも残さない');
  t((app.match(/📍 地図/g) || []).length >= 5,
    '　 どの画面でも「📍 地図」と書く');

  /* ---- 名前の色を、1か所でそろえる（ご指示・2026/12/07
         「ﾀﾞｲｽｹ＝水色／ｼｭﾝ＝緑色／ｶｲﾄ＝ピンク／ｱﾅﾙ＝オレンジ／
           ｼﾞﾝｷﾁ＝紫色／ﾏｰｸ＝グレー」） ---- */
  {
    const seg = app.slice(app.indexOf('const UCOL = {'), app.indexOf('const UCOL_ETC'));
    const want = {'w-dai':'#5CC8E8','w-shun':'#5FD39B','w-kaito':'#F07FB4',
                  'w-ana':'#F0A33B','w-jin':'#B18BE8','w-mark':'#C6CEDC'};
    let ok = true;
    Object.keys(want).forEach(function (k){
      if (seg.indexOf("'" + k + "'") < 0 || seg.indexOf(want[k]) < 0) ok = false;
    });
    t(ok, '★★★色を決める所は UCOL ひとつだけ（6人ぶん）');
    /* 黒い地で読めること（小さい字なので 4.5倍が下限） */
    const lum = function (h){
      const v = [1, 3, 5].map(function (i){
        const c = parseInt(h.substr(i, 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    };
    const bg = lum('#1A2435');
    let worst = 99;
    Object.keys(want).forEach(function (k){
      worst = Math.min(worst, (lum(want[k]) + 0.05) / (bg + 0.05));
    });
    t(worst >= 4.5, '★★★黒い地でも、6人ぶん ぜんぶ読める（' + worst.toFixed(1) + '倍）');
  }
  t(/'<span class="w" style="color:' \+ ucol\(r\.who\) \+ '">'/.test(app),
    '★★★記録の一覧の名前も、その人の色');
  t(/'<b style="color:' \+ ucol\(x\.u\) \+ '">' \+ esc\(x\.nm\)/.test(app),
    '　 色の見方の名前も、同じ色');
  t(/const n = String\(names\[uid\] \|\| uid \|\| ''\)\.trim\(\);/.test(app),
    '★★★名札を そのまま渡されても、同じ色になる（画面ごとに変わらない）');

  /* ---- 絵の中の字どうしを、かぶらせない（ご指摘・2026/12/07
         「車のイラスト部分、まだ色んな文字が被る状態が発生してます」） ---- */
  t(/function bnTopSafe_\(card, alsoTaunt\)\{/.test(app),
    '★★★「ここから下なら重ならない」高さを、測って出す');
  t(/function bnArtBottom_\(card\)\{/.test(app) && /\.bnwx/.test(app),
    '★★★天気の字の上はしも、測って守る');
  /* ★★★ 車のひとことも、**右上の同じふきだし**に出します
       （ご指摘・2026/12/08「ふきだし位置、右上で揃ってないじゃないですか」）。
     車のそばに別のふきだしを作っていたので、車の居場所と
     ひとことの長さで、出る場所が毎回ちがっていました。 */
  t(!/card\.classList\.add\('carspeak'\);/.test(app),
    '★★★車のそばに、別のふきだしを作らない');
  {
    const seg = app.slice(app.indexOf('function carBub_'),
                          app.indexOf('function carBub_') + 1800);
    t(/sayOnceSet\(\{ t: line, k: fk, good: true \}\);/.test(seg),
      '★★★車のひとことは、ふだんのふきだしに入れる');
    t(/sayPut_\(m\);/.test(seg), '★★★その場で出し直す');
    t(/\}, CAR_SAY_MS\);/.test(seg), '★★★しばらくしたら、ふだんのひとことに戻す');
    t(/bub\.hidden = true; bub\.innerHTML = '';/.test(seg),
      '　 前の形（車のそばのふきだし）は出さない');
  }
  t(/\.bncard\.carspeak [^\n]*\.bnsay/.test(css2()), '　 見た目の側でも ひっこめる');
  t(/const top = bnTopSafe_\(card, true\) \+ 10;/.test(app),
    '★★★叫び声も、上の帯と天気の間に収める');
  t(!/box\.style\.top = '70px';/.test(app),
    '　 決め打ちの高さは、もう使っていない（帯の高さは変わるため）');

  /* ---- 高さを詰める（ご指示・2026/12/07
         「設定ボタンは、下ではなく、右側に」
         「もっととにかく、ひとつひとつの高さ幅を少なくしてください」） ---- */
  t(/<div class="bncrewh">[\s\S]{0,260}?id="crewEdit"/.test(app),
    '★★★【設定】は、見出しの右はし（下に置いて1行ぶん食わない）');
  t(/\.bncrewh\{display:flex;align-items:center/.test(css2()),
    '　 その見た目も入っている');
  t(/\.bncrewb\{flex:none;margin:0;min-height:28px/.test(css2()),
    '　 ボタンの高さも詰めてある');
  t(/\(bnPos && !bnPosRough_\(\)\s*\n\s*\? ''/.test(app),
    '★★★場所が読めているときは、同じことを2度 書かない');
  /* ★「○○アンロックしてねぇヤツ」は、**ふだんのふきだし**で言います
         （ご指摘・2026/12/07「ふきだしと顔の位置がめちゃくちゃ」）。
       別の顔・別のふきだしを作っていたので、2つ同時に出ていました。
       いまは1つだけなので、場所を測って避ける必要がありません。 */
  t(/sayOnceSet\(\{/.test(app) && /アンロックしてねぇヤツ、いねぇよなぁ！？/.test(app),
    '★★★煽りの字も、ふだんの顔とふきだしで言う（同時に2つ出さない）');
  t(!/box\.className = 'bntaunt'/.test(app),
    '　 別のふきだしを作らない');

  /* ---- 雨は「何時〜何時」。あいまいな言い方をしない（ご指示・2026/12/07） ---- */
  /* 画面に出す字（＝引用符の中）に、この言い方が1つも無いことを見ます
     （コメントの中の引き写しは、画面には出ません）。 */
  t(!/'[^'\n]*ひと雨かも[^'\n]*'/.test(app),
    '★★★「ひと雨かも」という言い方は、画面に出さない');
  t(/雨の予報' \+ pc/.test(app) && /見込み ' \+ wx\.weakMax \+ '%/.test(app),
    '★★★見込みが弱いときも、何時〜何時かを書く（割合を添える）');
  t(/weakFrom/.test(app) && /p >= 30/.test(app),
    '　 30パーセント以上の かたまりも、取っている');
  t(/function rainPop_\(\)\{/.test(app) && /data-rain="1"/.test(app),
    '★★★【詳しく見る】で、1時間ごとの雨が出る');
  t(/if \(q\('\[data-rain\]'\)\) \{ rainPop_\(\); return; \}/.test(app),
    '　 押しどころは body でまとめて受ける');
  t(/降水予報を取得できませんでした。/.test(app),
    '　 読めていないときも、黙らずに そう書く');
  t(/\.rnrow\{/.test(css2()), '　 その見た目も入っている');

  /* ---- 顔と、顔の下の名前が重ならない（ご指摘・2026/12/07） ---- */
  t(/\.saymount\.bnsay \.facebox\{width:30px;height:43px\}/.test(css2()),
    '★★★小さい顔の箱にも、名前のぶんの場所を取る（重ねない）');
  t(/\.saymount\.bnsay \.facebox \.face\{width:30px;height:30px/.test(css2()),
    '　 顔そのものの大きさは、そのまま');
  t(/\.saymount\.bnsay \.facebox\{width:26px;height:38px\}/.test(css2()),
    '　 細い機種でも、重ねない');

  /* ================================================================
   *  先輩からいただいたデータ（ご指示・2026/12/07）
   *  ★一番 大事なのは「記録に混ぜないこと」です。
   *    まとめた数字で、ロングの決まりも違います。
   * ================================================================ */
  t(/const SENPAI = \[/.test(app) && /function paneSenpai\(\)/.test(app),
    '★★★先輩のデータを、台帳に出している');
  /* ★ページとしては出しません（ご指示・2026/12/07）。
       【パーセント】の乗り場ランキングに、参考として出します。 */
  t(!/data-t="senpai"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '★★★先輩データは、ページとして出さない');
  t(/function senpaiNote_\(p\)/.test(app) && /x\.p === q/.test(app),
    '★★★名前が ぴたりと同じ乗り場だけに出す（似た名前を結びつけない）');
  /* ★基準額を、数値のすぐ横に（ご指摘・2026/12/08）。
       「数え方が違います」だけでは、並んだ2つの数字を そのまま比べます。 */
  t(/（取り分5,000円以上・この台帳は乗車1万円以上）/.test(app),
    '★★★基準額を、数値のすぐ横に書く');
  t(/SENPAI\.length/.test(app) && (app.match(/\{ p:'新地/g) || []).length >= 1,
    '　 いただいた表を、そのまま持っている');
  t((app.match(/\{ p:'[^']+', w:/g) || []).length === 27,
    '★★★27か所ぜんぶ（1行も落としていない）',
    (app.match(/\{ p:'[^']+', w:/g) || []).length);
  /* ★★★ 記録に混ぜない（混ぜると、売上も平均も狂います） */
  t(!/records\.push\(SENPAI/.test(app) && !/SENPAI\.forEach\(.{0,40}records/.test(app),
    '★★★乗車記録には、1件も混ぜない');
  /* ★ロングの決まりが違うことを、画面に必ず書く */
  {
    /* 画面（paneSenpai）そのものに書いてあることを見ます。
       説明の箱にだけ書いて、画面に書き忘れると 気づけないためです。 */
    const sp = app.slice(app.indexOf('function paneSenpai()'),
                         app.indexOf('function paneTok()'));
    t(/ロングの決まりが違います/.test(sp), '★★★ロングの決まりが違うと、画面に書く');
    t(/向きの違う乗り場（東向き／西向き）は、別の乗り場/.test(sp),
      '　 向きの違いも、画面に書く');
  }
  t(/取り分5,000円以上（仮）/.test(app), '　 先輩の決まりも、そのまま書く');
  t(/向きの違う乗り場（東向き／西向き）は、別の乗り場/.test(app),
    '★★★向きが違えば別の乗り場、と書く（似た名前の取り違えを防ぐ）');
  t(/senpai: \['これは、まーく様が先輩からいただいたデータです/.test(app),
    '★★★計算方法の箱にも、同じことを書く');
  t(/\.saymount\.bnsay\{[\s\S]{0,120}?justify-content:flex-end/.test(css2()),
    '　 ふきだしは右へ寄せる');
  /* ★時刻は秒まで。1秒ごとに書きかえる */
  t(/function bnClockTxt_\(\)/.test(app) && /getSeconds\(\)/.test(app),
    '★★★絵の中の時刻は、秒まで出す');
  t(/const bc = document\.getElementById\('bnClock'\);/.test(app),
    '★★★その秒を、1秒ごとに書きかえる');
  /* ★絵を描き直しても、ふきだしが止まらないこと */
  t(/function sayMount_\(\)/.test(sh2()) && /m !== _sayEl/.test(sh2()),
    '★★★絵を描き直しても、いまの箱を見つけ直す（止まらない）');

  /* ---- 数だけ並べない（ご指摘・2026/12/04
         「この表示がよく分からないので、もっと分かりやすく
           なんのデータなのか、端的にわかりやすく表示してください」） ---- */
  /* ★「この絞り込みの まとめ」の欄は、やめました（ご指示・2026/12/07
       「これも入りません」）。同じ数字が、すぐ下の図と【過去の記録】に
       出ているためです。数える係（mnKpi_・mnCond_）は残してあります。 */
  t(!/<h2>この絞り込みの まとめ<\/h2>/.test(app), '★★★まとめの欄は出さない');
  t(/function mnCond_\(\)/.test(app) && /function mnKpi_\(/.test(app),
    '　 数える係は消していない（戻したくなったら呼ぶだけ）');

  /* ---- アンロックのお知らせは 黄色＋「アンロック解禁」（ご指示・2026/12/04） ---- */
  t(/class="bubble'[\s\S]{0,120}?say\.news \? ' news' : ''/.test(sh2()),
    '★★★アンロックのお知らせだけ、見た目を変える');
  t(/'<b class="unl">アンロック解禁<\/b>'/.test(sh2()), '★★★「アンロック解禁」と書く');
  t(/\.saymount \.bubble\.news \.t\{color:#FFD86E/.test(css2()), '★★★その字は黄色');

  /* ---- アンロックの箱は、上から出て 画面をふさがない（同じご指示） ---- */
  t(/box\.className = 'trotoast trowin';/.test(app),
    '★★★まん中の箱ではなく、上から出るお知らせ');
  t(!/box\.className = 'modal trowin';/.test(app), '　 前のまん中の箱は、残っていない');
  t(/\.trotoast\{[\s\S]{0,200}?pointer-events:none/.test(css2()),
    '★★★箱の外は指を通す（出ているあいだも画面を触れる）');
  t(/★`modalon` は付けません/.test(app),
    '★★★画面を止めるしるしを付けない');
  t(/shut = setTimeout\(close, 8000\);/.test(app), '　 8秒で、ひとりでに引っこむ');
  t(/const hd = document\.getElementById\('hdr'\);/.test(app),
    '★★★上の帯の「下」に出す（帯に重ねると、題もメニューも読めない）');
  t(/'<div class="modalbox trotop">'/.test(app),
    '★★★名前は trotop（進み具合の棒 .trobar と ぶつかっていた）');
  t(/<i class="trounlock">アンロック解禁<\/i>/.test(app), '　 札の字も「アンロック解禁」');

  /* ---- しるしの形は1つずつ違う／かざり3つ（ご指示・2026/12/07） ---- */
  const awardData = app.slice(app.indexOf('const TRO_LIST = ['), app.indexOf('];', app.indexOf('const TRO_LIST = [')) + 2);
  const crestFns = app.slice(app.indexOf('const TRO_ENGRAVING ='), app.indexOf('function troTitlesOpen()'));
  const awardCheck = vm.runInNewContext(awardData + '\n' + crestFns +
    '\n;({ icons: TRO_LIST.map(troIcon), ranks: [0, 1, 25, 50, 75, 100].map(n => troRank(n, 100).n) })',
    { TRO_TIERS: { bronze:1, silver:1, gold:1, rainbow:1 } });
  t(awardCheck.icons.length === 100 && new Set(awardCheck.icons).size === 100,
    '全100個の紋章に、異なる図柄・外枠・装飾石の組み合わせがある');
  t(new Set(awardCheck.ranks).size === 6, '取得数で6段階の称号が切り替わる');
  t(['bronze','silver','gold','rainbow'].every(tier => fs.existsSync(path.join(W, 'img', 'award-' + tier + '.svg'))),
    '全等級に専用の外枠がある');
  /* ★「かざりのトロフィー（3つ置く）」は、やめました
       （ご指示・2026/12/07「これは撤廃してください」）。 */
  t(!/class="troslot"/.test(app) && !/troDecoPop_/.test(app),
    '★★★かざりのトロフィーは、まるごと外してある');
  t(!/\.troslot\{/.test(css2()) && !/\.decopick\{/.test(css2()),
    '　 見た目も残っていない');
  /* ★並べ替え（ご指示・2026/12/07「レア順や、取得順などの並び替え」）。
       取った時刻は残していないので「そろった順」と書きます。 */
  t(/const TRO_SORTS = \[/.test(app) && /n:'レア順'/.test(app) && /n:'そろった順'/.test(app),
    '★★★トロフィー一覧を、並べ替えられる');
  t(/<h2>トロフィー一覧<\/h2>/.test(app), '　 名前は「トロフィー一覧」');
  t(/if \(ts\) \{ troSort = ts\.dataset\.tsort; render\(\); return; \}/.test(app),
    '　 押しどころは bodyWire_ で受ける');

  /* ---- 背景を選ぶ（ご指示・2026/12/07） ---- */
  t(/const BG_THEMES = \[/.test(app) && /k:'auto',   n:'季節で自動'/.test(app),
    '★★★背景は、季節で自動にできる');
  t(/function bgSeason_\(\)/.test(app) && /return 'sakura';/.test(app),
    '　 季節は、月から決める');
  t((app.match(/\{ k:'[a-z]+',\s*n:'[^']+',\s*\n?\s*a:'linear-gradient/g) || []).length >= 6,
    '　 おしゃれな柄を、いくつも持っている');
  t(/function bgPhotoPick_\(file, done\)/.test(app) && /toDataURL\('image\/jpeg', 0\.72\)/.test(app),
    '★★★自分の写真も使える（小さくしてから入れる）');
  t(/画像が大きすぎるため、この端末に保存できませんでした。/.test(app),
    '　 入りきらないときも、黙らない');
  t(/body\.bgon::before\{/.test(css2()) && /body\.bgon header#hdr\{/.test(css2()),
    '★★★上の帯とページの地、どちらにも効く');
  t(/accept="image\/\*"/.test(app), '　 写真を選ぶ所がある');
  t(/const bgb = q\('\[data-bg\]'\);/.test(app), '　 押しどころは bodyWire_ で受ける');

  /* ---- 止まっているかどうかを、どのページでも出す（ご指示・2026/12/07） ---- */
  t(/連携サービスは正常に稼働しています/.test(app) && /\.okbar\{/.test(css2()),
    '★★★動いているときも、細い1行で知らせる（まーく様だけ）');
  t(/if \(!\(ME\.profile && ME\.profile\.is_admin\)\) return '';/.test(app),
    '　 ほかの方の画面には出さない');
  t(/起こす受け口の住所が、まだ読めていません。/.test(app),
    '　 住所が読めないときも、黙らない');

  /* ---- 画面を直したら、シロタクの案内も直す（ご指示・2026/11/25） ---- */
  t(!/画面の下のふきだし/.test(app),
    '★★★下に貼り付けていた ふきだしの案内は、残っていない（2026/12/04にやめた）');
  /* ★案内から外したもの（ご指示・2026/12/07
       「これらは、チュートリアルに不要なのでいりません」）。 */
  t(!/h:'ふきだしは、絵の中'/.test(app) && !/h:'行き先は【メニュー】から'/.test(app) &&
    !/h:'ここが【いま】'/.test(app),
    '★★★いらない案内は、残っていない');
  t(/h:'記録すると、しるしが増える'/.test(app),
    '★★★トロフィーの案内がある（見本も出る）');
  /* ★しるしの ひとこと（ご指示・2026/12/07
       「トロフィーの説明はもっと 記録が楽しくなるような言い回しで」）。
     開く条件（d）は飾りません（飾ると、何本で開くのか分からなくなります）。 */
  t(/const TRO_FUN = \{/.test(app) && /function troFun_\(x\)/.test(app),
    '★★★しるしに、ひとことが付く');
  t(/<em>開くには<\/em>' \+ esc\(x\.d\)/.test(app),
    '　 開く条件そのものは、飾らない');
  t(/class="trofun"/.test(app) && /\.trofun\{/.test(css2()), '　 見た目も入っている');
  /* ★色が5段階になったので、案内の言い方も直しました（2026/12/07）。
       「赤が多い所ほど」は、もう合っていません。 */
  t(!/赤が多い所ほど/.test(app), '★★★色の案内が、いまの画面と合っている');
  t(/オレンジとピンクが多い所ほど/.test(app), '　 5段階の色で言っている');
  t(!/上のメニューは、どこを見てても ずっと出てる/.test(app),
    '　 もう合っていない案内は、残っていない');
  t(/乗り場にピンが立つ。とがった先が その場所や。/.test(app),
    '　 地図の案内も、ピンの形に合わせた');
  t(/const tb = document\.querySelector\('#tabs \[data-t="' \+ k/.test(app),
    '★★★【?】の説明の題は、上の帯と【メニュー】の両方から探す');

  /* ---- 場所は、開いた所に合わせる（ご指摘・2026/12/04「今里なのに梅田」） ---- */
  t(/\{ k:'kyobashi', n:'今里・東成'/.test(app), '★★★走る所を、細かく足した');
  t(/bnDistance_\(la, lo, nearest\) \+ accuracy > BN_FAR/.test(app),
    '★★★代表地点から遠ければ登録エリアの地名を言い切らない');
  t(/function bnWhere_\(area\)\{[\s\S]{0,260}?if \(!bnPos \|\| bnPosRough_\(\)\)/.test(app),
    '★★★場所を読めていないのに、地名を出さない');
  /* ★古い場所・粗い場所を「いまここ」として出していました
       （ご指摘・2026/12/06「今見てるのは今里なのに、どうして梅田に
         なってるのですか？」）。どちらも地名にしません。 */
  t(/const BN_POS_OLD = 60 \* 60000;/.test(app) && /const BN_ACC_MAX = 450;/.test(app),
    '★★★古い保存位置・450mより粗い測位は名所に使わない');
  t(/function bnPosRough_\(\)\{/.test(app), '　 その見分けをする係がある');
  t(/\(Date\.now\(\) - \(\+o\.at \|\| 0\)\) < BN_POS_OLD/.test(app),
    '　 覚えていた古い場所も、読み込みのときに外す');
  t(/enableHighAccuracy: true/.test(app),
    '★★★ざっくりした読み方（街のまん中が返る）をやめた');
  t(/function bnAskOnce_\(go\)\{[\s\S]{0,420}?sessionStorage/.test(app),
    '★★★1回の開きにつき1回だけ聞く（断ったら二度と聞かない、をやめた）');
  t(/function bnPosFresh_\(\)/.test(app) && /BN_POS_FRESH/.test(app),
    '★★★10分たったら、場所を読み直す（走っているため）');

  /* ---- 横に動かさせない（ご指示・2026/12/04） ---- */
  t(!/'<div class="scroll fb"><div class="plan">'/.test(app),
    '★★★時間帯ごとの狙い目は、横に流さない');
  t(/\.plan\{display:grid;grid-template-columns:repeat\(auto-fill,minmax\(138px,1fr\)\)/.test(css2()),
    '　 画面の幅に合わせて折り返す');
  t(!/'<div class="scroll fb"><div class="wxhs">'/.test(app),
    '★★★1時間ごとの天気も、横に流さない');
  t(/\.wxh\{width:auto;min-width:0/.test(css2()),
    '★★★ます目の中身に、幅を決め打ちしない（決め打ちにすると はみ出す）');
  t(!/いまから先を、取れるだけ出しています。横にスクロールできます。/.test(app),
    '★★★動かないものに「横にスクロールできます」と書かない');
  t(/function snoteFit_\(\)/.test(app) && /snoteFit_\(\);/.test(app),
    '★★★表も、収まっていれば その1行を消す（測ってから決める）');
  t(/body\.saycl\{padding-bottom:/.test(css2()),
    '　 たたんだぶん、ページの下の空きも詰める');
}

console.log('\n■ Googleスクリプトの様子は、この台帳の中に（ご指示・2026/11/25）');
{
  const ix = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  t(/data-t="sys" id="moSys"/.test(ix), '★★★【もっと】から行ける');
  t(/sys: \(\) => \(ME\.profile\.is_admin \? gasStatCard\(\) : ''\)/.test(app),
    '★★★その画面が、この台帳の中に出る');
  t(/ms\.hidden = !\(ME\.profile && ME\.profile\.is_admin\)/.test(app),
    '★★★まーく様だけに出す（乗務員の方には関わりがない）');
}

console.log('\n■ 絵の中の「きょうの出来事」（ご指示・2026/11/25）');
{
  const data = vm.runInNewContext(
    app.slice(app.indexOf('const streetDecks_ ='), app.indexOf('let bnHapT_ =')) +
    app.slice(app.indexOf('const SKIT_FILMS ='), app.indexOf('const SKIT_GEKI =')) +
    '({ street:BN_EVENTS, films:SKIT_FILMS, ads:SKIT_ADS, pick:nextStreetStory_ })');
  for (const [group, stories] of [['street', data.street], ['films', data.films], ['ads', data.ads]]) {
    const minimum = group === 'street' ? 16 : 8;
    t(stories.length >= minimum, group + ' に個別の台本が ' + minimum + ' 本以上ある');
    t(stories.every(story => story.title && (story.line || (story.setup && story.ending))),
      group + ' の各作品に導入と結び、または独立した寸景がある');
    t(stories.every(story => fs.existsSync(path.join(W, 'img/drive', story.art + '.webp'))),
      group + ' の全作品に表示できる専用写真がある');
    const cycle = Array.from(stories, () => data.pick(group, stories).title);
    t(new Set(cycle).size === stories.length, group + ' は一巡するまで同じ台本を繰り返さない');
  }
  for (const art of ['street-chaburi','street-passenger','street-fender','street-ambulance','street-fire']) {
    t(data.street.some(s => s.art === art), art + ' の街の寸景がある');
  }
  const idle = app.slice(app.indexOf('function bnEvent_(sky, wx)'), app.indexOf('function bannerSvg('));
  t(idle.includes('halfHour') && !/street-(?:fender|ambulance|fire)/.test(idle),
    '通常の背景は穏やかな街並み。緊急車両は創作と明記する寸景だけに出す');
  t(app.includes('大阪タクシー寸景　·　創作'), '現地の緊急情報と誤認しないよう、創作の明示がある');
}

console.log('\n■ 日報の ちかちか（2026/11/25・しくじり）');
{
  /* 写真が0枚のときに「まだ読んでいない」と見分けられず、
     読む → 0枚のまま → 画面を作り直す → また読む、が止まりませんでした。 */
  t(/let nippoRead = false;/.test(app), '★★★「もう読んだか」の札がある');
  t(/if \(tab === 'nippo' && !nippoBusy && !nippoRead\) \{/.test(app),
    '★★★0枚でも、読み直しが止まる');
  t(!/!nippoBusy && !nippos\.length\) nippoLoad\(\)\.then\(render\)/.test(app),
    '　 前の書き方は、残っていない');
  t(/if \(tab !== 'nippo'\) nippoRead = false;/.test(app),
    '　 開き直したら、また読む');
}

console.log('\n■ 走る車と、しるし（ご指示・2026/11/25）');
{
  /* 名前は、台帳の呼び名にそろえました */
  /* ★並び順と名札は、まーく様がお決めになったもの（ご指示・2026/12/08
       「ダイスケ、シュン、カイト、アナル、ジンキチ、ポンコツ の順に」
       「マーク表記は全て ポンコツに変えてください」）。 */
  const ORD = ['ダイスケ', 'シュン', 'カイト', 'アナル', 'ジンキチ', 'ポンコツ'];
  ORD.forEach(function (n){
    t((new RegExp("\\{ n: '" + n + "'")).test(app), '　 ' + n + ' の名前');
  });
  t(!/\{ n: 'マーク'/.test(app), '★★★「マーク」の名札は残っていない');
  {
    const cr = app.slice(app.indexOf('const CREW = ['), app.indexOf('const CREW_ALIAS'));
    const got = ORD.map(function (n){ return cr.indexOf("'" + n + "'"); });
    let ok = got.every(function (v){ return v > 0; });
    for (let i = 1; i < got.length; i++) if (got[i] < got[i - 1]) ok = false;
    t(ok, '★★★並びは ダイスケ→シュン→カイト→アナル→ジンキチ→ポンコツ', got);
  }
  t(/CREW_ALIAS\[r\.n\] \|\| r\.n/.test(app),
    '★★★前の名札（マーク）で入っている行も拾う');
  ['しゅんくん', 'かいとくん', 'しろこしくん', 'だいすけくん'].forEach(function (n){
    t(!(new RegExp("\\{ n: '" + n + "'")).test(app), '　 前の呼び名は残っていない（' + n + '）');
  });
  /* 区切りのよいアンロックを、ふきだしに出します */
  t(/const TRO_MARKS = \[10, 25, 50, 75, 100\];/.test(app), '★★★区切りは 10・25・50・75・100');
  t(/'がアンロック数' \+ x\.mark \+ 'を達成しました'/.test(app), '★★★その文が出る');
  /* ★みんなの画面に出します（台帳の棚 tro_marks を使います） */
  t(/from\('tro_marks'\)/.test(app), '★★★みんなのぶんも、台帳から読む');
  t(/create table if not exists public\.tro_marks/.test(
      fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8')),
    '★★★その棚を作る文が、置いてある');
  t(/with check \(user_id = auth\.uid\(\)\)/.test(
      fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8')),
    '★★★入れられるのは、自分のぶんだけ');
  t(/if \(error \|\| !data\) return;          \/\* 棚がまだ無くても/.test(app),
    '★★★棚がまだ無くても、黙って自分のぶんだけ出る（止まらない）');
  t(/function sayNewsSet\(list\)/.test(sh2()), '★★★ふきだしが、その知らせを受け取れる');
  t(/_sayTurn % 3 === 2/.test(sh2()), '　 3回に1回だけ（ひとことが出なくなるのを防ぐ）');
}

console.log('\n■ グラフの下の「色の見方」（ご指示・2026/11/25）');
{
  t(/function userLegend\(R\)\{/.test(app), '★★★人ごとの見方を作る係がある');
  t(/const DCLS_N = \{ 'd-wd':'平日'/.test(app), '★★★営業曜日も書く');
  t(/x\.n \+ '件・' \+ x\.dn \+ '日</.test(app), '★★★件数と日数も書く');
  t(/md\(x\.from\)/.test(app), '★★★いつからいつまでかも書く');
  /* ★1人を1行に収めます（ご指摘・2026/12/07「幅を取りすぎ」） */
  t(!/class="uld"/.test(app), '★★★1人1行（3行ぶん使わない）');
  t((app.match(/\$\{userLegend\(R\)\}/g) || []).length >= 2,
    '　 線グラフにも 棒グラフにも出す');
  t(/\.ulegend\{/.test(css2()), '　 その見た目も入っている');
}

console.log('\n■ 地図（ご指示・2026/11/25）');
{
  t(/<div class="howto">/.test(app), '★★★場所の決め方を、番号で書く');
  t(/この場所にする/.test(app), '★★★押すボタンの名前が、画面と同じ');
  t(/if \(okb\) okb\.disabled = !pinSetAt;/.test(app),
    '★★★地図を押すまでは、決められない（押せるのに効かない、を無くす）');
  t(/className: 'pinpick'/.test(app), '　 立てたピンは、赤くて見分けがつく');
  t(/toast_\(pinSetName \+ ' の場所を決めました/.test(app),
    '★★★決まったことを、その場で知らせる');
}

console.log('\n■ 特定（ご指示・2026/11/25）');
{
  t(/<div class="card tokhit"><h2>一番 多いのは<\/h2>'/.test(app),
    '★★★結論を1行で出す');
  t(/べつの まとめ<\/h2>'/.test(app), '★★★まとめの表を出す');
  t(/<th class="n">時間<\/th>/.test(app), '　 件数・時間・平均・曜日 が1行で分かる');
  t(/まだ ' \+ b\.n \+ '件です。たまたまの可能性があります。/.test(app),
    '★★★数が少ないときは、そう書く（言い切らない）');
}

console.log('\n■ 説明に、計算方法を書く（ご指示・2026/11/25）');
{
  /* 「説明ボタンにも 具体的な計算方法を記載した上で
      間違いが必ずないことを徹底遵守してください」 */
  t(/<div class="leadf"><b>計算方法<\/b>/.test(app), '★★★「計算方法」の欄がある');
  t(/\.leadf\{/.test(css2()), '　 その見た目も入っている');
  /* ページごとに、式が書いてあること */
  {
    const seg = app.slice(app.indexOf('const LEADS = {'), app.indexOf('function leadBody_'));
    ['in', 'hot', 'g', 'map', 'ratio', 'best', 'tok'].forEach(function (k){
      const i = seg.indexOf('\n  ' + k + (k.length === 1 ? ': ' : ':'));
      const i2 = i < 0 ? seg.indexOf('\n  ' + k + ':  {') : i;
      t(i2 >= 0 && seg.slice(i2, i2 + 900).indexOf('f: [') !== -1,
        '★★★' + k + ' のページに、式が書いてある');
    });
  }
  /* ★割合の数え方が、実際の中身と合っていること */
  t(/ロング率 ＝ ロングの本数 ÷ 金額の入った本数 × 100/.test(app),
    '★★★ロング率の式が書いてある');
  t(/const bandPct = \(o, k\) => o\.n \? Math\.round\(o\[k\] \/ o\.n \* 1000\) \/ 10 : 0;/.test(app),
    '　 実際の中身も、その式どおり');
  t(/if \(!b\) \{ o\.unk\+\+; return; \}\n    o\[k?b?\]?/.test(app) ||
    /if \(!b\) \{ o\.unk\+\+; return; \}/.test(app),
    '　 「不明」は、割合の下に数えない');
}

console.log('\n■ 数え方の食い違いを直した（2026/11/25）');
{
  /* 上（合計）は「金額の入った記録」だけなのに、
     下（日数）は「金額の無い記録しかない日」まで数えていました。
     そのぶん、1日当たりが 実際より低く出ます。 */
  t(/const F2 = rs\.filter\(hasFare\);/.test(app) &&
    /const d2 = new Set\(F2\.map\(r => r\.date\)\)\.size;/.test(app),
    '★★★1日当たりは、上と下を同じ記録でそろえる');
  t(!/const d2 = new Set\(rs\.map\(r => r\.date\)\)\.size;/.test(app),
    '　 前の数え方は、残っていない');
  /* 1本の平均は、どこでも同じ数え方であること */
  t(/avg:  F\.length \? sum\/F\.length : 0/.test(app), '　 まとめの平均も、金額の入った本数で割る');
  t(/function bandAvg\(rs\)\{\n  const f = rs\.filter\(r => hasFare\(r\) && !isLeave_\(r\)\);/.test(app),
    '　 帯の平均も、金額が分かる乗車だけで計算');
}

console.log('\n■ 無い欄には書きこまない（2026/11/25・しくじり）');
{
  /* 「過去の記録」の欄を外したとき、そこへ書きこむところが残っていて、
     ぜんぶの画面がこけていました。 */
  t(/function setTxt_\(sel, v\)\{/.test(app) && /function setHtml_\(sel, v\)\{/.test(app),
    '★★★欄が無ければ、黙って何もしない係がある');
  ['#k1', '#k2', '#k3', '#k4', '#ktSum', '#ktWho'].forEach(function (k){
    t(!(new RegExp("\\$\\('" + k + "'\\)\\.(textContent|innerHTML) =")).test(app),
      '　 ' + k + ' へ、じかに書きこんでいない');
  });
}

console.log('\n■ シロタクの案内は、いまの画面に合っている（ご指示・2026/11/25）');
{
  const seg = app.slice(app.indexOf('const TUT_STEPS = ['), app.indexOf('function tutDone'));
  /* 外したものを、案内に残さない */
  ['雨雲レーダー', '過去の記録', '下のメニュー'].forEach(function (w){
    t(seg.indexOf(w) === -1, '　 もう無いものを案内しない：' + w);
  });
  /* いま出ているものは、案内にある */
  ['色の見方', 'パーセント', 'しるし'].forEach(function (w){
    t(seg.indexOf(w) !== -1, '★★★いま出ているものを案内する：' + w);
  });
  /* 行き先は、ぜんぶ ほんとうにある画面であること */
  {
    const ks = (seg.match(/t:'([a-z]+)'/g) || []).map(function (x){ return x.slice(3, -1); });
    const ix = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
    ks.forEach(function (k){
      t(ix.indexOf('data-t="' + k + '"') !== -1, '　 ' + k + ' は、ほんとうにある画面');
    });
  }
}

console.log('\n■ 【もっと】は、全画面に出す（ご指示・2026/11/25）');
{
  /* 「もっとを開いた時 スクロールするような形ではなく
      全画面を映した状態にしてください」 */
  t(/\.fabsheet\{position:fixed;top:var\(--topH\);left:0;right:0;bottom:0;/.test(css2()),
    '★★★画面のはしから はしまで、下まで出す');
  t(/max-height:none;overflow:hidden/.test(css2()),
    '★★★スクロールさせない（高さの上限を外す）');
  t(/grid-auto-rows:minmax\(42px, 1fr\);flex:1 1 auto;min-height:0/.test(css2()),
    '★★★ます目は、画面の高さに合わせて詰める');
  t(/\.fabsheet \.msrow b\{font-size:clamp\(/.test(css2()),
    '　 入らないときは、字のほうを小さくする');
  t(/\.fabsheet \.msclose\{flex:0 0 auto;margin:0\}/.test(css2()),
    '★★★【閉じる】は、いつも一番下');
  /* 下の行も、同じます目に入れる（高さを食わないように） */
  t(/<div class="msgrid ms2">/.test(app), '★★★下の行も、2列のます目に入れる');
  t(!/<button class="fsrow" id="goMina"/.test(app), '　 前の1行ずつの形は、残っていない');
  /* 同じものを2つ出さない */
  t(!/'<button class="msrow" data-t="sys" type="button">'/.test(app),
    '★★★【仕組み】を、2か所に出さない');
}

console.log('\n■ 走っている車を、押してつかめる（ご指示・2026/11/29）');
{
  /* 「タップして、タクシーを掴めたり
      もっと面白要素(タクシーの運転席の窓から、各ユーザーの顔を出したりして、
      一言言うなど) 色々面白おかしくして、飽きのこない作りにしてください」 */
  t(/data-car="' \+ i/.test(app), '★★★車に、押すための札が付いている');
  t(/data-cn="' \+ esc\(nm\) \+ '"/.test(app), '　 どの人の車かを、札に書いている');
  t(/pointer-events="all"/.test(app), '★★★指で押せる広さを、車のまわりに足している');
  /* 押しどころは body でまとめて受ける（2026/11/25 の決まり） */
  {
    const w = app.slice(app.indexOf('function bodyWire_'), app.indexOf('function setTxt_'));
    t(w.indexOf("q('[data-car]')") !== -1, '★★★押しどころは、body でまとめて受ける');
  }
  t(/function carHold_\(/.test(app), '　 つかむ係がある');
  t(/el\.classList\.add\('held'\)/.test(app), '　 押すと、その車が止まる');
  t(/\.bncar\.held\{animation-play-state:paused/.test(css2()),
    '★★★止まるのは、動きを止めるだけ（絵は描き直さない）');
  t(/carHold_\.t = setTimeout/.test(app), '★★★6秒で、ひとりでに走り出す');
  t(/for \(let i = 0; i < held\.length; i\+\+\) held\[i\]\.classList\.remove\('held'\)/.test(app),
    '　 つかめるのは1台ずつ（ぜんぶ止まると、絵が止まる）');

  /* 顔は、その人のもの。よその人の顔を当てはめない */
  t(/const CREW_FACE = \{/.test(app), '★★★誰の顔かの表がある');
  [['ダイスケ', 'dai'], ['シュン', 'shun'], ['ジンキチ', 'jin'], ['アナル', 'ana']].forEach(function (x){
    t(new RegExp("'" + x[0] + "':\\s*'" + x[1] + "'").test(app),
      '　 ' + x[0] + ' の顔は ' + x[1]);
  });
  t(/function carDrv_\(/.test(app), '　 運転席の窓から 顔を出す係がある');
  t(/xlink:href="' \+ u \+ '"/.test(app), '　 古い機種でも、顔の絵が出る');
  /* ★丸く切り抜く型は、やめました（ご指示・2026/11/30）。
       顔の絵は すきとおっているので、そのまま置けば顔だけが出ます。 */
  t(!/clipPath id="bnfcclip"/.test(app), '　 丸く切り抜く型は、もう無い');

  /* ひとこと */
  t(/function carFx_\(/.test(app), '　 その人の決まり文句を使う');
  t(/sayNext\(\)/.test(app.slice(app.indexOf('function carHold_'))),
    '★★★2回めからは、みんなが足した ふきだしの言葉を使う');
  /* ★ふきだしは、ふだんのもの（右上）1つだけです。
       絵のはしから はみ出さないのは、そちらの決まりで守られています。 */
  t(/\.bnover > \.saymount\.bnsay\{justify-self:start;width:100%\}/.test(css2()),
    '★★★ふきだしは、いつも右上の同じ所に出る');

  /* 飽きさせない工夫 */
  t(/const spd = \[11, 9\.6/.test(app), '　 1台ずつ 速さが違う');
  t(/if \(ride\) o \+=/.test(app), '　 たまに、お客さまが乗っている');
  t(/\.bncar\.held \.bnandon\{animation:bnandon/.test(css2()),
    '　 つかまえている間は、行灯が光る');

  /* 動きを切っておられる方の画面では、1つも動かさない */
  {
    const rm = css2().match(/@media\(prefers-reduced-motion:reduce\)\{[^}]*\}/g) || [];
    const all = rm.join(' ');
    t(all.indexOf('.bnbub:not([hidden])') !== -1, '★★★ふきだしの動きも、切れる');
    t(all.indexOf('.bncar.held .bnandon') !== -1, '★★★行灯の光も、切れる');
  }

  /* 押せることが分からないと、だれも気づけない */
  t(/※車はタップ長押しで摘めます/.test(app),
    '　 押せることを、1行だけ書いてある');
}

console.log('\n■ みんなの記録を、この画面の中で描く（ご指示・2026/11/30）');
{
  /* 「Googleスクリプトとしてではなく webページ上に、同じように
      出すことはできないのですか？ UI的にはGoogleスクリプトに
      似せた形がとても使いやすく、見やすいです」 */
  /* ★2026/12/07：ページは やめ、中身を【記録】と【グラフ】へ移しました。
       描く係（mnRides_・mnMove_）は、そのまま使っています。 */
  t(/function mnRides_\(/.test(app) && /function mnMove_\(/.test(app),
    '★★★描く係は、そのまま使っている');
  t(/mina: \(\) => ''/.test(app), '★★★古い行き先で来ても、こけない');
  t(!/function minaOpen\(/.test(app) && !/<iframe class="minaf"/.test(app),
    '★★★別の紙を はめこむ形は、もう使っていない');
  t(!/data-t="mina"/.test(fs.readFileSync(path.join(W, 'index.html'), 'utf8')),
    '　 ページは やめ、中身は【記録】と【グラフ】にある（2026/12/07）');
  /* 3つの中身 */
  t(/const MINA_KINDS = \[/.test(app) && /k:'a', n:'立ち回り'/.test(app) &&
    /k:'b', n:'記録'/.test(app) && /k:'c', n:'付け待ち'/.test(app),
    '★★★中は3つ（立ち回り・記録・付け待ち）');
  t(/\[data-mk\]/.test(app), '　 その3つを押せる');
  t(/function mnMove_\(/.test(app) && /function mnRides_\(/.test(app) &&
    /function mnWait_\(/.test(app), '　 3つとも中身がある');
  /* 数え方を、ほかの画面とそろえる */
  t(/const F = R\.filter\(hasFare\);/.test(app.slice(app.indexOf('function mnMove_'))),
    '★★★合計と平均は、金額の入った記録だけ');
  t(/isLong\(r\.fare\)/.test(app.slice(app.indexOf('function mnMove_'))),
    '　 ロングの見分けは、ほかの画面と同じ');
  t(/0〜6時は、その夜の続き/.test(app.slice(app.indexOf('function mnSlots_'),
    app.indexOf('function mnSlots_') + 200)) ||
    /0〜6時は、その夜の続き/.test(app), '　 時刻の数え方も、同じ');
  /* 説明ボタンに、式を書く（2026/11/25 の決まり） */
  {
    const i0 = app.indexOf('  mina:{ w: [');
    t(i0 > 0, '★★★【説明】に出す中身がある');
    const seg = app.slice(i0, i0 + 900);
    t(/f: \[/.test(seg), '★★★数え方（式）も書いてある');
    t(/ロング率 ＝/.test(seg) && /1本の平均金額 ＝/.test(seg), '　 式が具体的');
  }
  /* 見た目（Googleスクリプトの形） */
  t(/\.mnkpis\{display:grid/.test(css2()), '　 数のます目が3つ並ぶ');
  t(/\.mnbars\{display:flex/.test(css2()), '　 縦棒がある');
  t(/\.mnbar\.top \.fill\{/.test(css2()), '　 一番高いところが分かる');
  t(/\.mnride\.bW\{border-left-color:#8A94A1\}/.test(css2()) &&
    /\.mnride\.bL\{border-left-color:#F0A33B\}/.test(css2()) &&
    /\.mnride\.bLL\{border-left-color:#FF8ACB\}/.test(css2()),
    '★★★金額5段階の色は、ほかの画面と同じ');
  /* ★地図のしるしを戻しました（ご指摘・2026/12/07
       「これの地図ピンマークどこいったのですか」） */
  t(/<a class="pgo" href="' \+ esc\(mapUrl\(r\.place\)\)/.test(app),
    '★★★記録の行に、地図のしるしが出る');
}

console.log('\n■ 車は その人のもの・つかめる・ぶっ飛んだ要素（ご指示・2026/11/30）');
{
  /* ★しくじり：走っている車 ぜんぶに「自分のしるしの数」を当てていた。
       ご自分が金のリムジンになると、みんなの車まで金になっていた。 */
  t(/function troGotOf_\(uid\)/.test(app), '★★★その人のしるしの数を、その人の記録から数える');
  t(/const g = carGrade\(uid \? troGotOf_\(uid\) : 0\);/.test(app),
    '★★★車は1台ずつ、その人の数で決める');
  t(!/const g = carGrade\(\);[\s\S]{0,400}for \(let i = 0; i < n; i\+\+\)/.test(app),
    '★★★ぜんぶに同じ数を当てはめていない');
  t(/function crewUid_\(nm\)/.test(app), '　 名前から、その人を見つける');
  t(/troGotClear_\(\)/.test(app), '　 記録が入れ替わったら、数え直す');

  /* 顔を バカでかく */
  /* ★丸く切り抜かず、すきとおった絵を そのまま置く（ご指示・2026/11/30）。
       丸く切ると、髪や帽子が切れてしまう。 */
  t(/const width = Math.min\(\(x1-x0\) \* 1.24, g.h \* .64\)/.test(app),
    '★★★各車の窓幅と車高から運転手の大きさを決める');
  t(!/clip-path="url\(#bnfcclip\)"/.test(app) && !/clipPath id="bnfcclip"/.test(app),
    '★★★丸く切り抜かない（すきとおった絵を そのまま置く）');
  t(/class="bnhead"/.test(app), '　 顔だけを動かせる');
  t(/'<rect x="-8" y="' \+ \(GND - 66\)/.test(app),
    '　 大きい顔まで、指で押せる');

  /* ★★★ 窓から、ちゃんと顔が出ている（ご指示・2026/12/03）
       「ちゃんと窓から顔が出てるようにしてください」
       顔だけが宙に浮いて見えていたので、次の4つを足しました。 */
  {
    const dv = app.slice(app.indexOf('function carDrv_('),
                         app.indexOf('function carDrv_(') + 2600);
    t(/const SC = 1\.72;/.test(app), '★★★車を大きくして、窓を「顔が通る大きさ」にした');
    t(/translate\(0,' \+ \(y \+ 16 - 16 \* SC\) \+ '\) scale\(' \+ SC/.test(app),
      '　 大きくしても、地面に着く高さは同じ（車が浮かない）');
    t(/fill="#0D1322"/.test(dv), '　 窓の中が暗い（顔のうしろに車内が見える）');
    /* ふち（窓わく）そのものの場所で見ます。注意書きの場所では、
       書きかえても気づけません。 */
    const iHead = dv.indexOf('class="bnhead"');
    const iSill = dv.indexOf('overflow="hidden"><image');
    t(iHead > 0 && iSill > iHead, '★★★顔の手前に、同じ写真から切り出したドアの縁がある');
    t(/sayFaceSrc\(fk, false\)/.test(dv), '　 肩まである元絵を窓から見せる');
    const art = path.join(W, 'img', 'drive');
    const cx = {location:{pathname:'/'}};
    vm.createContext(cx);
    vm.runInContext(app.slice(app.indexOf('const DRIVE_AREAS'), app.indexOf('/** いまの車')), cx);
    const places = vm.runInContext('DRIVE_AREAS.concat("street")', cx);
    const grades = vm.runInContext('CAR_GRADES', cx);
    vm.runInContext(app.slice(app.indexOf('const BN_LANDMARKS'), app.indexOf('function bnDistance_')), cx);
    const landmarkIds = vm.runInContext('BN_LANDMARKS.map(p=>p.art)', cx);
    t(landmarkIds.every(id => ['day', 'night', 'day-wide', 'night-wide'].every(mode => fs.existsSync(path.join(art, 'land-' + id + '-' + mode + '.webp')))),
      '★★★名所の昼景と夜景はすべて実在する画像ファイル');
    t(places.every(a => ['day','night'].every(h => fs.existsSync(path.join(art, a + '-' + h + '.webp')))),
      '★★★各地域に昼と夜の街並みがある');
    t(grades.length === 6 && new Set(grades.map(g => g.art)).size === 6 &&
      grades.every(g => fs.existsSync(path.join(art, 'car-' + g.art + '.webp')) &&
        g.win[0] < g.win[1] && g.win[1] < g.win[2] && g.win[3] < g.win[4]),
      '★★★6車種を別の車体と運転席の窓で描き分ける');
    for (const page of ['index.html', 'preview', 'preview/', 'preview/index.html', 'try', 'try/', 'try/index.html']){
      cx.location.pathname = '/ledger/' + page;
      const pageUrl = 'https://example.test' + cx.location.pathname;
      const asset = vm.runInContext("driveAsset_('car-kei')", cx);
      const events = vm.runInContext("webAssetPath('data/events.json')", cx);
      t(new URL(asset, pageUrl).pathname === '/ledger/img/drive/car-kei.webp' &&
        new URL(events, pageUrl).pathname === '/ledger/data/events.json',
        '　 共通の画像と催事データが読める ' + cx.location.pathname);
    }
  }

  /* 長押しでつかむ */
  t(/function carDragWire_\(\)/.test(app), '★★★長押しで、車をつかめる');
  t(/carDragWire_\.done/.test(app), '　 受け付けは1回だけ付ける');
  t(/kx: 320 \/ \(r\.width \|\| 1\)/.test(app),
    '★★★指の動きを、絵の中の長さに直してから動かす');
  t(/class="bndrag"/.test(app) && /\.bndrag\.back\{transition:/.test(css2()),
    '　 離すと、もとの道へ戻る');
  t(/function carSweat_\(/.test(app) && /\.bncar\.grab \.bnswt path\{animation:/.test(css2()),
    '★★★つかんでいる間は、あせが出る');
  t(/carHold_\.skip/.test(app), '　 長押しのあとに、ふきだしを出さない');

  /* いきなり起きること */
  t(!app.includes('function bnHapSvg_') && app.includes("nextStreetStory_('street', BN_EVENTS)"),
    '通常部分に出るのは大阪のタクシー寸景');
  t(/function bnHapStart_\(\)/.test(app) && /bnHapStop_\(\)/.test(app),
    '　 ほかの画面では、黙って止める');
  t(/prefers-reduced-motion: reduce\)'\)\.matches\) return;/.test(app),
    '★★★動きを切っておられる方の画面では、1つも起こさない');

  /* 大当たり（占い） */
  t(/function bnFever_\(\)/.test(app) && /ボタンを押せッ!!!!!/.test(app),
    '★★★「ボタンを押せッ!!!!!」の演出がある');
  t(/占いです（記録からの予想ではありません）。/.test(app),
    '★★★占いだと、画面にはっきり書く（記録からの予想と まちがえさせない）');
  /* ★★★画面ぜんぶを覆わない（ご指示・2026/12/02）。
       「いきなり全体を埋めるとビビる要素でしかない」 */
  t(/\.fever\{position:absolute;top:0;left:0;right:0;bottom:auto;/.test(css2()),
    '★★★大当たりも、車の絵の中だけに出す');
  t(/const card = document\.querySelector\('\.bncard'\);\n  if \(!card\) return;[\s\S]{0,900}card\.appendChild\(box\);/.test(app),
    '★★★絵の箱の中に出す（絵の無い画面では出さない）');
  t(/isLong\(r\.fare\) && r\.place/.test(app),
    '★★★乗り場は、本当にロングが出た所から選ぶ');
  /* ★押すたびに 中身が変わります（ご指摘・2026/12/07
       「全て同じものしか出てきてませんが？」）。
       前は その日かぎりだったので、何度 押しても同じでした。 */
  t(!/function bnSeed_\(\)/.test(app), '★★★押すたびに 中身が変わる');
  t(/const BN_HIT = \[/.test(app) && /const BN_URA_SHIME = \[/.test(app) &&
    /const BN_URA_KANE = \[/.test(app), '　 当たりの札・金額・ひとことを引く');
  t(/function bnPick_\(a\)\{ return a\[Math\.floor\(Math\.random\(\) \* a\.length\)\]; \}/.test(app),
    '　 でたらめに1つ引く係がある');
  t(/id="fvAgain"/.test(app), '　 【もう1回】で引き直せる');

  /* アンロックのお知らせ */
  t(/String\(x\.user_id \|\| ''\) !== me;/.test(app),
    '★★★自分のぶんは、自分の画面には出さない');
  t(/k: crewFace_\(who\)/.test(app), '★★★その人の顔を付ける');
  t(/say\.face/.test(sh2()), '　 ふきだしが、その顔を使う');

  /* 開いたときの一言 */
  t(/function bnTaunt_\(\)/.test(app), '★★★開いたときに1度だけ、だれかが言う');
  t(/アンロックしてねぇヤツ、いねぇよなぁ！？/.test(app), '　 文言はそのまま');
  t(/if \(bnTaunted_\) return;/.test(app), '　 毎回は出さない');
  t(/\.bntaunt\{position:absolute/.test(css2()), '　 その見た目もある');

  /* 動きを切っておられる方の画面では、ぜんぶ止まる */
  {
    const segs = css2().match(/@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\n\}/g) || [];
    const all = segs.join('\n');
    ['.bncar.grab .bnswt path', '.street-photo', '.reel-photo', '.hapwrap', '.fvbig', '.bntaunt']
      .forEach(function (k){
        t(all.indexOf(k) !== -1, '　 ' + k + ' も止める');
      });
  }
}

console.log('\n■ きょうの出勤を、その場で直す（ご指示・2026/11/30）');
{
  /* 「本日の出庫者は すぐ下かどっかに編集ボタンを添えて
       すぐ人数の修正、誰が休みか出勤かを すぐ切り替えられるように」 */
  /* ★2026/12/07：字を【設定】にして、見出しの右はしへ移しました
       （ご指示「私は出勤じゃないボタンが幅を取りすぎてるので 設定 に変えて」
         「設定ボタンは、下ではなく、右側に移せないのですか？」）。 */
  t(/id="crewEdit"/.test(app) && /'設定'/.test(app),
    '★★★出勤の欄に、直すボタンがある');
  t(/data-crewt="/.test(app), '★★★名前を押すと、出勤と休みが入れ替わる');
  t(/勤務表どおりに戻す/.test(app) && /function shiftReset_/.test(app),
    '★★★勤務表どおりに戻せる');
  /* ★直したぶんが勝つこと。ここが効かないと、押しても数が変わらない */
  t(/function crewToday\(d\)\{?[\s\S]{0,420}if \(fix\[c\.n\] != null\) return !!fix\[c\.n\];/
    .test(app), '★★★直したぶんが、勤務表より先に使われる');
  /* ★走っている車の数も、同じ係から出ていること（ずれると嘘になる） */
  t(/const who = crewToday\(\);/.test(app), '　 走っている車の数も、同じ係から出る');
  /* ★押しどころは body でまとめて受ける（2026/11/25 の決まり） */
  t(/if \(q\('#crewEdit'\)\)/.test(app) && /q\('\[data-crewt\]'\)/.test(app),
    '★★★押しどころは bodyWire_ に足している');
  /* ★台帳に入れば、みんなの画面が同じになること */
  const sql2 = fs.readFileSync(path.join(W, 'supabase', 'pending.sql'), 'utf8');
  t(/create table if not exists public\.shifts/.test(sql2), '★★★台帳の棚（shifts）がある');
  t(/alter table public\.shifts enable row level security/.test(sql2), '　 守り（RLS）が入っている');
  t(/shifts_select on public\.shifts/.test(sql2), '　 読めるのは、ログインした人だけ');
  t(/function loadShifts/.test(app) && /\n  loadShifts\(\);/.test(app),
    '★★★開いたときに、台帳から読む');
  t(/onConflict: 'd,n'/.test(app), '　 同じ日・同じ人は、1行だけ');
  /* ★台帳に入らなかったときは、黙らない（この機械の中だけ と出す） */
  t(/shiftLocalOnly/.test(app) && /この端末にのみ保存されています/.test(app),
    '★★★台帳に入らなければ、そう画面に出す（黙らない）');
  /* ★日付の形を そろえる（ずれると、台帳と突き合わせられない） */
  t(/function shiftDay_/.test(app) && /\('0' \+ dt\.getDate\(\)\)\.slice\(-2\)/.test(app),
    '　 日付は「2026-11-30」の形にそろえる');
  /* ★名前だけは、その人の色にします（ご指示・2026/12/07
         「名前の色変えも統一しろと伝えてましたよね？」）。
       ほかの字は、これまでどおり真っ白です。
       6人ぶんとも、黒い地で 5.7倍以上あることを測ってあります。 */
  t(/\.crewt b\{font-size:13px;font-weight:800\}/.test(css2()) &&
    /'data-crewt="' \+ esc\(c\.n\) \+ '"><b style="color:' \+ ucol\(c\.n\)/.test(app),
    '　 出勤の名前も、その人の色');
  t(/'<b style="color:' \+ ucol\(n\) \+ '">' \+ esc\(n\) \+ '<\/b>';/.test(app),
    '　 出勤の一覧の名前も、その人の色');
  t(/\.crewt\{[^}]*min-height:44px/.test(css2()), '　 押しどころは 44px');
}

console.log('\n■ 読み込み中の絵は、見えている所のまん中（ご指示・2026/12/03）');
{
  const c = css2();
  /* ★ズレていた理由：本文に「上の帯のぶんの余白」（94px）が
       ずっと付いていて、帯の出ていない読み込み中まで効いていた。
       だから本文の流れから外し、画面に貼り付ける。 */
  t(/\.boot\{position:fixed;inset:0;/.test(c),
    '★★★読み込み中の絵は、画面に貼り付ける（本文の余白に引きずられない）');
  t(/\.boot\{[^}]*place-items:center/.test(c), '★★★まん中に置く');
  t(/\.boot\{[^}]*env\(safe-area-inset-top\)/.test(c) &&
    /\.boot\{[^}]*env\(safe-area-inset-bottom\)/.test(c),
    '★★★ノッチと下の線を避ける');
  t(/\.boot\{[^}]*background:var\(--ink\)/.test(c), '　 うしろが透けない');
  /* ★背の低い機種では、絵のほうを縮める（下の字が外へ出ないように） */
  t(/\.bstage\{width:min\(80vw,46dvh,310px\)/.test(c),
    '★★★背の低い機種では、絵を縮める');
  /* ★読み込みが終わったら、必ず消えること（貼り付けたままにしない） */
  t(/\[hidden\]\{display:none!important\}/.test(c),
    '★★★読み込みが終わったら、必ず消える');
}

console.log('\n■ 窓が開いてから、顔がズームアップ（ご指示・2026/12/03）');
{
  /* 「たまに窓が開くアクションがあった後に、顔がズームアップで出る」
     顔を いきなり出すと「ずっと出ている」ように見えます。 */
  const c = css2();
  t(/class="bnglass"/.test(app), '★★★窓ガラスがある（ふだんは閉まっている）');
  t(/class="bnzoom"/.test(app), '★★★ズームの箱がある');
  t(/@keyframes bnglass\{from\{transform:scaleY\(1\)\}to\{transform:scaleY\(0\)\}\}/.test(c),
    '★★★ガラスは、下へ降りて開く');
  t(/@keyframes bnzoom\{[\s\S]{0,120}scale\(\.88\);opacity:0/.test(c),
    '★★★顔は、小さいところから大きくなる');
  /* ★開ききってから顔が出ること（おくれが無いと、同時に出てしまう） */
  const m = c.match(/animation:bnzoom [\d.]+s ([\d.]+)s/);
  t(!!m && Number(m[1]) >= .3, '★★★顔が出るのは、窓が開いたあと', m && m[1]);
  t(/animation:bnzoom [\d.]+s [\d.]+s [^;]*backwards/.test(c),
    '　 開くまでの間、顔は小さいまま（いきなり出ない）');
  /* ★ふだんは閉まっていること（ガラスは、顔といっしょに消さない） */
  t(/\.bncar \.bnglass\{transform-box:fill-box/.test(c) &&
    !/\.bncar \.bnglass\{[^}]*display:none/.test(c),
    '★★★ガラスは、ふだん閉まっている');
  /* ★動きを切っておられる方の画面では、ガラスが顔にかぶらないこと */
  t(/prefers-reduced-motion:reduce\)\{[\s\S]{0,400}\.bncar\.face \.bnglass[\s\S]{0,120}display:none/.test(c),
    '★★★動きを切っている画面では、ガラスを その場で消す');
  /* ★ドアのふちは、窓が閉まっていても出ている */
  t(/const src = driveAsset_\('car-' \+ g.art\), lip = sill - .15/.test(app),
    '　 ドアの上が欠けて見えない');
}

console.log('\n■ まーく様だけに出るものに ＊ を付ける（ご指示・2026/12/03）');
{
  /* 「僕にしか見えないものは ＊か何かで、僕にしか表示してないと分かるように」 */
  const c = css2();
  t(/\.onlyme\{color:#FFD86E/.test(c), '★★★＊のしるしの見た目がある');
  /* まーく様だけに出るもの、1つずつ */
  t(/<h2>' \+ STAR/.test(app) || /class="onlyme"[^>]*>＊<\/span>仕組みの様子/.test(app) ||
    /＊<\/span>仕組みの様子/.test(app) || /onlyme[^]{0,80}仕組みの様子/.test(app),
    '★★★【仕組みの様子】に ＊ が付いている');
  t(/onlyme[^]{0,90}仕掛けが止まっているかもしれません/.test(app),
    '★★★止まっている赤い帯に ＊ が付いている');
  t(/onlyme[^]{0,90}仕掛けを起こす<\/b>/.test(app),
    '★★★【仕掛けを起こす】に ＊ が付いている');
  t(/📱 ＊LINEに送る/.test(app), '★★★【LINEに送る】に ＊ が付いている');
  t(/<span class="onlyme">＊<\/span>管理/.test(idx), '★★★【管理】に ＊ が付いている');
  t(/<span class="onlyme">＊<\/span>仕組み<\/b>/.test(idx), '★★★【仕組み】に ＊ が付いている');
  /* 何のしるしかを、1回だけ書いてある */
  t(/＊は、まーく様だけに出ています/.test(app), '　 何のしるしかが書いてある');

  /* ★★★ 隠してある行を、作り直してはいけない（2026/12/03・しくじり）。
       【仕組み】は まーく様だけの行なのに、【もっと】を開いたときに
       元から作り直す所で hidden を見ておらず、
       **ほかの乗務員の方の画面にも出ていた**。 */
  t(/\[\]\.map\.call\(src\.querySelectorAll\('\[data-t\]'\), function \(b\)\{\n\s*if \(b\.hidden\) return '';/
      .test(app.replace(/\/\*[\s\S]*?\*\//g, '')),
    '★★★隠してある行は、作り直さない（ほかの方に見えていた）');
}

console.log('\n■ 赤い所の字が読めること（ご指摘・2026/12/03）');
{
  /* 「赤タブに黒文字は見づらいです」
     明るい赤（#E0344A）に字を乗せると、黒でも白でも 4.3〜4.4倍しか差がなく、
     暗い車内では読めません。字を乗せる赤は濃くして、白い字にそろえます。 */
  const c = css2();
  t(/--andonink:#A8111F;/.test(c), '★★★字を乗せる赤を、別に決めてある');
  t((c.match(/--andonink:/g) || []).length >= 2,
    '　 明るい画面・暗い画面の どちらにも入っている');
  /* 黒い字を赤に乗せている所が、1つも残っていないこと */
  t(!/background:var\(--andon\);[^}]*color:#14100A/.test(c),
    '★★★赤に黒い字を乗せている所が、残っていない');
  t(!/color:#14100A/.test(c), '　 その色そのものを、もう使っていない');
  t(/\.gm\.on\{background:var\(--andonink\);[^}]*color:#FFFFFF\}/.test(c),
    '★★★中のタブ（立ち回りなど）は、濃い赤に真っ白');
  t(/nav#tabs\.topnav button\[aria-selected=true\]\{background:var\(--andonink\)/.test(c),
    '★★★上のメニューの選んだタブも、濃い赤');
  t(/button#fabMenu\.open\{background:var\(--andonink\)/.test(c),
    '　【もっと】を開いている間も、同じ赤');
  t(/\.copy\{letter-spacing:\.12em;color:#9BA3B4\}/.test(c),
    '　 一番下の © も、読める濃さにした');
}

console.log('\n■ みんなの記録は、上のメニューから1回で開ける（ご指示・2026/12/03）');
{
  /* 「Googleスクリプトに載ってるデータを、webサイト上に表示して」
     「別ページへ移動という形ではなく、TAXI 卍OTE に表示させる形に」
     中身は台帳が自分で描いていたが、**開く道が どこにも出ていなかった**。
     【もっと】の中の、下のほうに置いていたので、見つけていただけなかった。 */
  t(!/data-t="mina"/.test(idx),
    '★★★【みんな】のページは、やめた（ご指示・2026/12/07）');
  /* 同じものを2つ出さない（【もっと】からは外す） */
  t(!/msrow" data-t="mina"/.test(app),
    '★★★【もっと】の中には、もう置かない（同じものが2つになる）');
  /* 絞り込みが、その画面に出ていること（Googleスクリプトの画面と同じ形） */
  const pm = app.slice(app.indexOf('function paneMina()'),
                       app.indexOf('function paneMina()') + 900);
  t(/filterChips\(true\)/.test(pm),
    '★★★乗り場・営業曜日・期間・誰の を、その画面で変えられる');
  t(/gMenu\(MINA_KINDS, minaKind, 'data-mk'\)/.test(pm),
    '　 立ち回り／記録／付け待ち の3つが出ている');
}

console.log('\n■ 顔は たまに・つかむと あわてる（ご指示・2026/12/03）');
{
  const c = css2();
  /* 「常時顔を出すとかではなく たまに、窓から顔を出して、なにかセリフを言う」 */
  t(/class="bnface"/.test(app), '★★★顔は、出し入れできる箱に入っている');
  t(/\.bncar \.bnface\{display:none\}/.test(c), '★★★ふだんは、顔を出さない');
  t(/\.bncar\.face \.bnface,\.bncar\.grab \.bnface,\.bncar\.held \.bnface\{display:block\}/.test(c),
    '　 順番が回った車・押された車・つかまれた車だけ出る');
  t(/function bnFaceStart_\(\)/.test(app) && /function bnFaceGo_\(\)/.test(app),
    '★★★たまに、だれかが顔を出して ひとこと言う');
  t(/if \(bnFaceT_\) return;/.test(app),
    '　 すでに数えているなら、立て直さない（出なくなるため）');
  t(/bnFaceStart_\(\); else bnFaceStop_\(\)/.test(app),
    '　 絵のある画面だけ。ほかでは止める');
  t(/if \(card\.querySelector\('\.bncar\.held'\) \|\| card\.querySelector\('\.bncar\.grab'\)\) return;/.test(app),
    '　 押されている車には、割りこまない');

  /* 「つかむ時は、窓から顔を出して慌てている感じに」 */
  const g = app.slice(app.indexOf('function carGrabOn_('),
                      app.indexOf('function carGrabOn_(') + 1200);
  t(/classList\.add\('face'\)/.test(g), '★★★つかむと、窓から顔を出す');
  t(/carBub_\(el, BN_OMG\[/.test(g), '★★★おどろきのひとことを、でたらめに出す');
  const m = app.match(/const BN_OMG = \[([\s\S]*?)\];/);
  t(!!m, '　 おどろきのひとことの一覧がある');
  const omg = m ? m[1].split(',').map(function (x){ return x.trim().replace(/^'|'$/g, ''); })
                     .filter(function (x){ return x; }) : [];
  t(omg.length >= 8, '★★★毎回 同じにならないだけの数がある', omg.length);
  t(/うわぁあああ/.test(m ? m[1] : ''), '　 「うわぁあああ…!!!!」が入っている');
  /* ひとことは全角14文字まで（一番 細い機種で切れない大きさ） */
  const nagai = omg.filter(function (x){ return [...x].length > 14; });
  t(!nagai.length, '★★★14文字を超えるものが無い（細い機種で切れる）', nagai.join('／'));
  /* 出したままにしない */
  t(/el\.classList\.remove\('face'\)/.test(app), '　 しばらくすると、引っこむ');
}

console.log('\n■ 指で、車をつかんで動かせる（ご指摘・2026/12/03）');
{
  /* iPhoneでは、長押しでつかめても、指を動かした瞬間に落ちていました。
     「ページを動かすほう」が勝って、つかみが取り消されるためです。
     パソコンの検査では指を使わないので、気づけませんでした。 */
  const dw = app.slice(app.indexOf('function carDragWire_()'),
                       app.indexOf('function carDragWire_()') + 4200);
  t(/addEventListener\('touchmove'/.test(dw),
    '★★★指で動かしたときにも、ちゃんと動く');
  t(/\{ passive: false \}/.test(dw),
    '★★★つかんでいる間は、ページが動かないようにする');
  t(/e\.preventDefault\(\)/.test(dw), '　 止める中身が入っている');
  t(/if \(d && d\.on\) return;/.test(dw),
    '★★★つかんでいる間の「取り消し」は、無視する（指が少し動くと落ちていた）');
  t(/addEventListener\('touchend'/.test(dw), '　 指を離したら、道へ戻る');
  const c = css2();
  t(/-webkit-touch-callout:none/.test(c),
    '★★★長押しで「画像を保存」が出ないようにする');
  /* ★★★ここが、長押しで動かせなかった原因です（2026/12/03）。
       「指でページを動かすのを止める」決まり（touch-action）は、
       絵の中の部品（.bncar）に書いても、ブラウザが見てくれません。
       絵そのもの（.bnsvg）に書かないと、1つも効きません。 */
  t(/\.bncard \.bnsvg\{[\s\S]{0,900}?touch-action:none\}/.test(c),
    '★★★止めるのは、絵そのもの（絵の中の部品では効かない）');
  t(!/\.bncar\.grab,\.bncar\.held\{touch-action:none\}/.test(c),
    '　 効かない書き方は、残っていない');
  t(/carScroll_/.test(dw) && /window\.scrollBy\(0, dy\)/.test(dw),
    '★★★絵の上をなぞったときは、こちらで画面を動かす');
  t(/function carScrollEnd_\(\)/.test(app), '　 指を離したあと、少しすべる');
  t(/prefers-reduced-motion: reduce/.test(app.slice(app.indexOf('function carScrollEnd_'),
      app.indexOf('function carScrollEnd_') + 900)),
    '★★★動きを切っておられる方の画面では、すべらせない');

  /* いきなり起きること（爆発・ロケラン…）が、ほとんど出ていなかった */
  const hs = app.slice(app.indexOf('function bnHapStart_()'),
                       app.indexOf('function bnHapStart_()') + 1500);
  t(/if \(bnHapT_\) return;/.test(hs),
    '★★★すでに数えているなら、立て直さない（毎回0に戻って出なかった）');
  t(hs.indexOf('if (bnHapT_) return;') < hs.indexOf('setTimeout('),
    '　 立て直しより先に、見張る');
  /* ★1回めは、開いて数秒後に出します（ご指示・2026/12/06
       「車のランダムイベントのタイミングが少し遅いので、
         開いて数秒後には何かランダムイベントを起こしてください」）。
     25〜55秒のままだと、開いてすぐ閉じた方には一度も出ませんでした。 */
  t(/const ms = first \? \(2600 \+ Math\.floor\(Math\.random\(\) \* 2400\)\)/.test(hs),
    '★★★1回めは、開いて数秒後に出す');
  t(/next\(!bnHapDone_\);/.test(hs) && /let bnHapDone_ = false;/.test(app),
    '　 2回めからは、これまでどおりの間かく');
  t(hs.indexOf('if (streetMotionOff_()) return;') < hs.indexOf('const ms = first'),
    '　 動きを切っておられる画面では、1回めも出さない');

  /* 「アンロックしてねぇヤツ…」が、車をふさいでいた */
  /* ★ふきだしが右上へ来たので、この字は車の上に下りました（2026/12/04）。
       字そのものを押しどころにすると、車に指が届かなくなります。
       8秒で ひとりでに消えるので、押して閉じる必要はありません。 */
  t(/\.bntaunt,\.bntaunt \.tb,\.bntaunt \.tf\{pointer-events:none\}/.test(c),
    '★★★まるごと指を通す（下の車に指が届く）');
  /* ★ふきだしが右上へ来たので、重ならない高さへ下げました（2026/12/04）。
       ここもまだ空の上なので、車はふさぎません。 */
  /* ★2026/12/07：決め打ちをやめ、帯の下はしを**測って**置きます
       （帯の高さは、場所の名前の長さや画面の幅で変わるため）。 */
  t(/function sayOnceSet\(o\)\{/.test(sh2()),
    '　 1回かぎりのひとことは、ふだんのふきだしに渡す');
}

console.log('\n■ 使い方の押さえどころを、案内に入れる（ご指示・2026/12/08）');
{
  /* ★「各自の折りたたまれてるところの説明はしてくれないと、
         表示方法が分かりません」 */
  const seg = app.slice(app.indexOf('const TUT_STEPS = ['),
                        app.indexOf('function tutDone'));
  t(/▼ を押すと、中が開く/.test(seg),
    '★★★たたんである所の開き方を、必ず案内する');
  t(/【≡ 絞り込み】が、一番 大事/.test(seg),
    '★★★絞り込みの開き方と、4つの中身を案内する');
  t(/表や棒は、押したら中身が出る/.test(seg),
    '　 押すと1件ずつ出ることも案内する');
  t(/【メニュー】の中に、残りの画面も ぜんぶ入ってる/.test(seg),
    '　 残りの画面の行き方も案内する');
}

console.log('\n■ 金額の区分の書き方（ご指摘・2026/12/08）');
{
  /* ★大阪市域の普通車は 初乗り600円・以後100円 加算。
       700〜900円の乗車も この区分に入るので、「¥999以下」では
       ワンメーターだけを指しているように読めます。 */
  t(/\{ k:'W',  n:'ワンメーター', d:'¥1,000 未満',/.test(app),
    '★★★ワンメーターの幅は「¥1,000 未満」と書く');
  t(!/¥999 以下/.test(app) && !/ワンメーター ＝ ¥999以下/.test(app),
    '　 「¥999以下」は、どこにも残っていない');
  t(/初乗り600円なので、700〜900円も入ります/.test(app),
    '　 なぜそうなるかも、計算方法に書く');
}

console.log('\n■ 雨の強さに合わせた背景（ご指示・2026/12/08）');
{
  /* ★「車のイラストですが、雨の時は雨量に応じた背景に
         ちゃんと適用してください」 */
  t(/mmNow: weatherNumber\(cur\.precipitation\)/.test(app),
    '★★★いまの雨量（1時間あたりのミリ）を持つ');
  t(/const BN_RAIN_LV = \[/.test(app) && /function bnRainLv_\(wx\)/.test(app),
    '★★★雨量から、強さ（弱い雨〜激しい雨）を決める');
  /* 気象庁の分け方（1・3・10ミリ）と そろっていること */
  t(/if \(mm <  1\) return BN_RAIN_LV\[1\];/.test(app) &&
    /if \(mm <  3\) return BN_RAIN_LV\[2\];/.test(app) &&
    /if \(mm < 10\) return BN_RAIN_LV\[3\];/.test(app),
    '　 分け方は 1・3・10ミリ');
  t(/const mm = \(wx\.mmNow == null\) \? 2 : wx\.mmNow;/.test(app),
    '★★★雨量が読めなくても、止めない（「雨」として描く）');
  t(/function bnDim_\(hex, k\)/.test(app) &&
    /const skyA = rn\.dim \? bnDim_\(sky\.a, rn\.dim\) : sky\.a;/.test(app),
    '★★★空の色も、雨量のぶん 暗くする');
  t(/'<g class="bnrain lv' \+ rn\.lv \+ '">'/.test(app),
    '　 雨つぶの数・太さ・濃さも、強さで変わる');
  t(/\.bnrain\.lv4 line\{animation-duration:\.55s\}/.test(css2()),
    '　 強いほど、速く落ちる');
  t(/if \(rn\.lv >= 3\) \{/.test(app) && /class="bnsplash"/.test(app),
    '　 強い雨からは、道に はねが出る');
  t(/\.bnsplash\}/.test(css2()) || /\.bnsplash\{animation:none\}/.test(css2()) ||
    /\n  \.bnsplash\{animation:none\}/.test(css2()) ||
    /bnrain line,\n  \.bnsplash\{animation:none\}/.test(css2()),
    '★★★動きを切っておられる画面では、1つも動かさない');
  /* 雨量が0のときは、1本も出さない */
  t(/if \(!wx \|\| !wx\.rainNow\) return BN_RAIN_LV\[0\];/.test(app),
    '　 降っていないときは、雨を出さない');
}

console.log('\n■ パーセントの帯を、記録ページとそろえる（ご指示・2026/12/07）');
{
  /* ★「パーセンテージグラフの表示はしっかり統一してください。
         表記方法は記録ページの方がまだ分かりやすいです」
     ★パーセントの画面だけ、ミドルとロングの2色しか塗らず、
       数字も出していませんでした。記録ページと同じ係にそろえます。 */
  /* ★帯そのものは、一覧から 押した先へ移しました（ご指摘・2026/12/08）。
       使う係は、記録ページと同じまま（色も数え方も1か所から）。 */
  t(/bandBar\(x\.o, true\) \+ bandPctLine\(x\.o\)/.test(app),
    '★★★帯は、記録ページと同じ係（bandBar ＋ bandPctLine）');
  t(!/mbM|mbL/.test(app) && !/\.mbM|\.mbL/.test(css2()),
    '　 2色だけの帯は、どこにも残っていない');
  t(/\.mrow \.mbar\{grid-area:b;display:block\}/.test(css2()),
    '　 置き場所だけを決める（見た目は、記録ページと同じもの）');
  /* 色の見方も、5段階ぜんぶ */
  t(/'<p class="mleg">' \+\n\s*BANDS\.map\(function \(bd\)\{/.test(app),
    '★★★色の見方も、5段階ぜんぶ（ミドルとロングだけにしない）');
}

console.log('\n■ Googleスクリプトと台帳で、数え方をそろえる（ご指摘・2026/12/07）');
{
  /* ★ご指摘「Googleスクリプトと、webサイトで表示が違うのは何故ですか？」
       ① 祝前日を、片方は「金曜」、片方は「平日」に入れていました。
          同じ日の同じ記録が、画面によって別の区分に入っていました。
       ② 台帳の「営業曜日べつ」の図が、曜日の絞り込みを受けていて、
          棒が1本しか立っていませんでした。区分どうしを比べる図なのに。 */
  const E = fs.readFileSync(path.join(G, '002-Extras.gs'), 'utf8');
  const WA = fs.readFileSync(path.join(G, '004-WebApp.gs'), 'utf8');
  const SP = fs.readFileSync(path.join(G, 'parts', 'Strategy.gs'), 'utf8');
  const WP = fs.readFileSync(path.join(G, 'parts', 'WebApp.gs'), 'utf8');
  [['002-Extras.gs', E], ['004-WebApp.gs', WA],
   ['parts/Strategy.gs', SP], ['parts/WebApp.gs', WP]].forEach(function (x){
    const fn = x[1].slice(x[1].search(/function (st|wb)DayType_/));
    t(/w === 5 \|\| eve/.test(fn.slice(0, 700)),
      '★★★' + x[0] + '：祝前日も「金曜」に入れる');
  });
  /* 組み立て前（parts）と 組み立て後が、ずれていないこと */
  t(/isHoliEve_/.test(E) && /isHoliEve_/.test(WA),
    '　 組み立て後のファイルにも、ちゃんと入っている');
  /* 台帳の「営業曜日べつ」は、曜日の絞りを外す */
  t(/const visibleAllDay = \(\) => records\.filter/.test(app) &&
    !/visibleAllDay[\s\S]{0,400}?onlyDay/.test(app),
    '★★★台帳：曜日べつの図は、曜日の絞り込みを外して数える');
  t(/const AD = visibleAllDay\(\)\.filter\(hasFare\);/.test(app),
    '　 その図だけが使う（ほかの図は、これまでどおり）');
  t(/区分どうしを比べる図なので、ここだけ 曜日の絞り込みは掛けていません。/.test(app),
    '★★★外したことを、図に必ず書く（黙って変えない）');
  /* どの図にも「いつの・誰の・どの曜日・どの乗り場か」を出す */
  /* ★図の**下**に薄い字で1行では、走りながら読めませんでした。
       題のすぐ下に、札にして分けて並べます（ご指摘・2026/12/08）。 */
  t(/function condChips_\(\)/.test(app) &&
    (app.match(/'<div class="mncond">' \+ condChips_\(\) \+ '<\/div>'/g) || []).length >= 2,
    '★★★どの図にも、何のデータかを題のすぐ下に書く');
  t(/\['期間', periodShort_\(\)\], \['誰の', onlyMine \? '自分だけ' : '全員'\]/.test(app),
    '　 いつの・誰の・どの曜日・どの乗り場を、分けて並べる');
  t(/\.mncond\{display:flex;flex-wrap:wrap/.test(css2()),
    '　 札が増えても、横に動かさず 折り返す');
}

console.log('\n■ ふきだしの顔と名前（ご指摘・2026/12/03）');
{
  /* 「名前と顔が被りすぎてるので ちゃんと調整してください」
     前は名前を顔の上に重ねていたので、口もとが かくれていました。
     顔の下に場所を取って、そこへ名前を入れます（重なりは0）。 */
  const c = css2();
  const m = c.match(/\.saymount \.facebox\{[^}]*height:(\d+)px/);
  t(!!m && Number(m[1]) >= 45, '★★★顔の下に、名前のぶんの場所がある', m && m[1]);
  t(/\.saymount \.facen\{[^}]*bottom:0;/.test(c),
    '★★★名前は、顔に かぶらない（顔の下に置く）');
  t(!/\.saymount \.facen\{[^}]*bottom:-/.test(c),
    '　 顔の上へ はみ出させない');
}

console.log('\n■ 車の窓からの顔（ご指示・2026/12/02）');
{
  const m = app.includes('<image class="bnportrait"');
  t(m, '★★★運転席の窓から人物がのぞく');
  t(app.includes('const cx = x0 + (x1-x0) * .44;') && /const src = driveAsset_\('car-' \+ g.art\), lip = sill - .15/.test(app),
    '★★★人物の中心は運転席に置き、肩の下は手前のドアで隠す');
  t(/preserveAspectRatio="xMidYMax meet"/.test(app),
    '　 形はゆがめない（下そろえ）');
  /* ★丸く切り抜かない・丸いふちを付けない */
  t(!/clipPath/.test(app), '★★★丸く切り抜かない');
  /* ★★★絵の無い方には、顔を出さない（ご指示・2026/12/03
       「誰だか知らん人も混じってますので それは除外してください」）。
       丸い影の顔は、誰の顔でもないので「知らない人」に見えていた。 */
  t(!/<circle cy="-14" r="15" fill="#E3BE98"/.test(app),
    '★★★絵の無い方に、影の顔を出さない');
  t(/顔の絵があるのは4人です/.test(app), '　 顔が出るのは4人だけ');
  /* ★顔を3倍にしたので、絵そのものも上へ広げた（頭が切れないように） */
  t(/const TOP = -20, VH = H - TOP;/.test(app), '★★★絵を上へ広げた（頭が切れない）');
  t(/viewBox="0 ' \+ TOP \+ ' /.test(app), '　 広げたぶんを、絵の枠にも入れた');
  t(/\.bnsvg\{[^}]*height:min\(40vw,175px\)/.test(css2()),
    '　 画面でも、そのぶん高くする（のびて見えないように）');
  const c = css2();
  t(/\.bnbub \.bnbf\{[^}]*object-fit:contain/.test(c) &&
    !/\.bnbub \.bnbf\{[^}]*border-radius/.test(c),
    '★★★ふきだしの横の顔に、丸いふちを付けない');
  t(!/\.bntaunt \.tf img\{[^}]*border-radius/.test(c),
    '★★★ひとことの顔にも、丸いふちを付けない');
  /* ★絵そのものが「顔だけ」になっていること（肩のかたまりが無い）。
       たて長でなければ、肩が残っています。 */
  const fs = require('fs');
  ['dai_s', 'shun_s', 'jin_s', 'ana_s'].forEach(function (n){
    const b = fs.readFileSync(path.join(W, 'img', n + '.png'));
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
    t(h > w, '★★★' + n + ' は顔だけ（たて長）', w + 'x' + h);
    t(h < 110, '　 ' + n + ' 肩のかたまりが切ってある', h);
  });
}

console.log('\n■ 絵の中の字と、出勤の注意書き（ご指示・2026/11/30）');
{
  /* 「今日の出来事とかの文字は全くいりません」 */
  t(!/'きょうの出来事：/.test(app), '★★★「きょうの出来事：○○」の字は出さない');
  t(/const BN_EVENTS = \[/.test(app), '　 絵のほうは、これまでどおり出る');
  /* 「基本スケジュールに沿った表示のため、お休みの場合があります」のような形に */
  t(/勤務表に基づく予定です。実際の勤務と異なる場合があります。/.test(app),
    '★★★出勤の注意書きを、分かる言い方にした');
  t(!/<i>基本スケジュールのため/.test(app),
    '　 前の言い方は、残っていない');
}

console.log('\n■ 寸劇（劇画・CM風・映画の予告風）（ご指示・2026/11/30）');
{
  /* 「急に、劇画調の顔がドアップで出てきたり／cm風の、意味不明な…／
      まるで意味がわからない映画宣伝パロディ」 */
  t(/function bnSkit_\(kind\)/.test(app), '★★★寸劇を出す係がある');
  /* ★画面ぜんぶを覆わない（ご指示・2026/11/30）。
       覆うと「読み込み中の画面」と見分けがつかなかった。
       車が走っている絵の中だけに出す。 */
  t(/\.skit\{position:absolute;top:0;left:0;right:0;bottom:auto;/.test(css2()),
    '★★★画面ぜんぶを覆わない（絵の中だけ）');
  t(/card\.appendChild\(box\);/.test(app), '★★★絵の箱の中に出す');
  t(/box\.style\.height = svg\.clientHeight \+ 'px'/.test(app),
    '★★★覆うのは「車が走っている所」だけ（天気や出勤の行は隠さない）');
  t(/if \(!svg\) return;/.test(app.slice(app.indexOf('function bnSkit_'))),
    '絵の無い画面では、そもそも出さない');
  t(css2().includes('animation:reelIntro') && css2().includes('animation:reelEnd'),
    '導入の台詞から、作品名と結びに切り替える');
  t(/const SKIT_KINDS = \['geki', 'cm', 'yokoku'\]/.test(app), '★★★3つある');
  t(/filter:grayscale\(1\) contrast\(2\.1\)/.test(css2()), '　 劇画は、白黒で濃くする');
  t(/\.skline\{position:absolute/.test(css2()), '　 集中線がある');
  t(app.includes('ad ? SKIT_ADS : SKIT_FILMS') && app.includes('driveAsset_(reel.art)'),
    '選んだ映画・CMの台本と写真が一致する');
  /* 顔は、いまある4人のもの */
  t(/fc = facePick\(\);/.test(app.slice(app.indexOf('function bnSkit_'))),
    '　 顔は、いまある4人から');
  /* 音は鳴らさない（走っている最中に鳴ると危ない） */
  t(!/new Audio\(/.test(app) && !/\.play\(\)/.test(app),
    '★★★音は1つも鳴らさない');
  /* 必ず消える */
  t(/setTimeout\(away, ms\)/.test(app), '★★★数秒で、ひとりでに消える');
  t(/box\.addEventListener\('click', away\)/.test(app), '　 押しても消える');
  /* まるごと切れる */
  t(/const FUN_OFF_KEY = 'tn_fun_off'/.test(app) && /function funOff\(\)/.test(app),
    '★★★【設定】で、まるごと切れる');
  t(/id="setFun"/.test(app) && /t\.id === 'setFun'/.test(app), '　 その切り替えが効く');
  const fxGate = app.slice(app.indexOf('function streetMotionOff_'), app.indexOf('function bnHapGo_'));
  t(fxGate.includes('funOff()') && fxGate.includes('(prefers-reduced-motion: reduce)') &&
    fxGate.includes('if (streetMotionOff_() || document.hidden) return null;'),
    '動きを切った端末・非表示の画面・演出オフでは街の寸景と予告を出さない');
  {
    const segs = css2().match(/@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\n\}/g) || [];
    t(segs.join('\n').indexOf('.skit{display:none}') !== -1,
      '　 見た目の側でも止める（二重に止める）');
  }
}

console.log('\n■ 2026/12/08 のご指示');
{
  const css3 = css2();
  /* ① 絵の中の ふきだし：余分な黒枠と、下へのずれ */
  t(/\.bnsay\{font-size:12px/.test(css3) && !/\.bnsay\{padding:2px 12px 9px/.test(css3),
    '★★★絵の中のふきだしに、帯の余白と地の色を付けない');
  t(/\.bnover > #saymount\.saymount\{margin:0;padding:0/.test(css3),
    '★★★ふきだしは、場所の札と同じ高さから始まる');

  /* ② 設定の「背景」の行が、縦書きになっていた */
  t(/\.setrow\.bgrow \.setb\{flex:1 1 100%/.test(css3),
    '★★★札が多い行は、見出しの下に折り返す');
  t(/\.setrow \.setb\{flex:0 1 auto/.test(css3),
    '★★★選ぶ札は、入らなければ縮む（見出しをつぶさない）');

  /* ③ 雨の札そのものを押す（【詳しく見る】の行を1つ減らした） */
  t(/data-rain="1">' \+\s*\n?\s*esc\(bnRainLine_\(wx\)\)/.test(app) ||
    /'<button class="bnrain" type="button" data-rain="1">'/.test(app),
    '★★★雨の札を押すと、1時間ごとの雨が出る');
  t(/button\.bnrain\{cursor:pointer/.test(css3), '　 押せると分かる見た目');

  /* ④ 日報の言葉 */
  t(/写真選択（複数枚可）/.test(app) && !/写真を選ぶ（何枚でも）/.test(app),
    '★★★「写真選択（複数枚可）」と書く');
  t(/>取込開始</.test(app) && !/nipSend[^>]*>置く</.test(app),
    '★★★「取込開始」と書く（「置く」とは書かない）');

  /* ⑤ 【?】の説明が、どのページにもある */
  ['tro', 'set', 'sys'].forEach(function (k){
    t((new RegExp('\\n  ' + k + ':\\{ w: \\[')).test(app), '　 ' + k + ' の説明がある');
  });

  /* ⑥ メニューの並べ替え */
  t(/const NAV_ORD_KEY = 'tn_navord';/.test(app), '★★★並びを、その機械に覚える');
  t(/function navApply_\(\)/.test(app), '★★★覚えた並びのとおりに置き直す');
  const popBox = app.slice(app.indexOf('function popBox_('), app.indexOf('function mnBar_('));
  t(popBox.includes(`class="modalbody">' + html + '</div>`) && popBox.indexOf('class="modalbody"') < popBox.indexOf('class="modalfoot"') &&
    css3.includes('.modalbox.popbox > .modalbody{min-height:0;overflow:auto'), '狭い画面では並べ替えの項目だけをスクロールし、閉じるボタンを枠内に保つ');
  t(/function navEditPop_\(\)/.test(app), '★★★並べ替えの箱がある');
  t(/function navLongWire_\(\)/.test(app) && /}, 500\);/.test(app),
    '★★★長押しで、その箱が出る');
  t(/id="setNav"/.test(app), '★★★【設定】からも ひらける');
  t(/#tabs button i\{display:none\}/.test(css3),
    '　 上のメニューでは、そえ字を出さない（≡ へ移すと説明になる）');
  t(/if \(!top\.length\) return def;/.test(app),
    '★★★上のメニューを空にはしない（押す所が無くならない）');

  /* ⑦ 乗り場の名前を押すと、詳しい中身が出る（行ぜんぶは地図にしない） */
  t(/function midCalc_\(p\)/.test(app),
    '★★★覚えていない乗り場も、その場で数える');
  t(!/<a class="plink" href/.test(app),
    '★★★乗り場の名前そのものを、地図のリンクにしない');
  t(/class="pmore" type="button" data-midp=/.test(app),
    '★★★押すと、その乗り場の 詳しい中身が出る');

  /* ⑧ 表の上の説明は、たたんだ状態から */
  t(/<details class="dwrap mwrap"><summary>≡ 表の見方/.test(app),
    '★★★乗り場ランキングの上の説明は、たたんである');
}

console.log('\n■ 一般的な日本語にそろえる（ご指示・2026/12/08）');
{
  /* ★「置く」のような、こちらだけの言い回しを 画面に出しません
       （ご指摘・2026/12/08「置くって日本語なんなんですか」
         「他にも本当に一般的な日本語としてきちんと全ページ、
           作られているか、徹底的に見直してください」）。 */
  const NG = [['とじる', '閉じる'], ['くわしく', '詳しく'], ['くわしい', '詳しい'],
              ['えらぶ', '選ぶ'], ['えらん', '選ん'], ['えらび', '選び'],
              ['さがす', '探す'], ['ひらく', '開く'], ['だれの', '誰の']];
  const src = app + '\n' +
    fs.readFileSync(path.join(W, 'index.html'), 'utf8') + '\n' +
    fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  NG.forEach(function (x){
    t(src.indexOf(x[0]) === -1, '　 「' + x[0] + '」ではなく「' + x[1] + '」と書く');
  });
}

console.log('\n■ 1画面に収める（ご指示・2026/12/08）');
{
  const css4 = css2();
  t(/\.card,#ktop\{background:var\(--ink2\);border:1px solid var\(--ink3\);\s*\n\s*border-radius:12px;padding:10px 11px 11px;margin-bottom:8px/.test(css4),
    '★★★欄のまわりの余白を詰めた');
  t(/card\.dataset\.shut === '1'/.test(app),
    '★★★作った側から「はじめは たたむ」を決められる');
  t(/out \+= '<div class="card"' \+ \(gi \? ' data-shut="1"' : ''\)/.test(app),
    '★★★トロフィーは、2つめのまとまりから たたんである');
  t(/return '<div class="card" data-shut="1"><h2>' \+ evTitleHTML\(nx\)/.test(app),
    '★★★イベントは、あすのぶんが たたんである');
  t(/'<div class="card" data-shut="1"><h2>使い方<\/h2>'/.test(app),
    '★★★お知らせの「使い方」は たたんである');
  t(/'<div class="card" data-shut="1"><h2>マップ一覧/.test(app),
    '★★★地図の「マップ一覧」は たたんである');
}

console.log('\n■ ログイン前には使い方の本文をその場で読める');
{
  const login = fs.readFileSync(path.join(W, 'login.html'), 'utf8');
  const section = (login.match(/<section\b[^>]*\bid="loginGuide"[^>]*>[\s\S]*?<\/section>/) || [''])[0];
  const heading = (section.match(/<h2\b[^>]*class="[^"]*howhead[^"]*"[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || '';
  const list = (section.match(/<ol\b[^>]*class="[^"]*howlist[^"]*"[^>]*>([\s\S]*?)<\/ol>/) || [])[1] || '';
  const rules = [...list.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)]
    .map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  const bilingual = [...list.matchAll(/<li\b[^>]*>\s*<span\b[^>]*lang="en"[^>]*>([^<]+)<\/span>([\s\S]*?)<\/li>/g)];
  t(bilingual.length === 6 && bilingual.every(row => /[a-z]/i.test(row[1]) && /[ぁ-ん一-龥]/.test(row[2])),
    '6項目とも英語の条文の次に日本語がある');
  t(bilingual.every(row => row[2].includes('<wbr>')), '各条文に意味のまとまりで折り返せる場所がある');
  t(['平均運賃', '待ち時間', '乗車時間', '午前0時', '午前6時', '「25:30」は、', '泣く（作者が）']
    .every(term => list.includes(term)), '用語・時刻・かっこの途中に改行を入れない');
  const original = ['運賃を記した乗車', '不明点は抜かしてもよい', '25:30', '消せるのは自分の記録だけ',
    '運賃の分かる乗車が3件', '泣く（作者が）'];
  t(/<span lang="en">How to use it<\/span>\s*<span[^>]+class="book-chapter"[^>]*>I<\/span>/.test(heading),
    'ログイン前から正式な見出しと章番号Iを続けて表示する');
  t(/id="guideOpen"[^>]*>文字を拡大<\/button>/.test(section), '拡大操作の目的がわかるボタン名を表示する');
  t(rules.length === original.length && original.every((part,i) => rules[i].includes(part)),
    '6つの使い方を元の順序で表示し、JavaScriptがなくても本文を読める');
  t(!/<(?:section|ol)\b[^>]*\bhidden\b/.test(section) && /id="guideScroll"/.test(section),
    '短い画面では案内の本文をスクロールして読める');
  const script = login.indexOf('src="login-guide.js');
  const auth = login.indexOf('supabase-js');
  t(script >= 0 && auth > script, '案内の操作を認証ライブラリより前に読み込む');
  const loginScript = fs.readFileSync(path.join(W, 'login.js'), 'utf8');
  t(!loginScript.includes('fitLoginGuide'), '画面の高さ・認証状態で本文を隠さない');

  // 認証SDKなしの初回表示で開閉し、元のリストを動かさずに読み続けられる。
  const dialog = new EventTarget();
  dialog.showModal = () => { dialog.open = true; };
  const open = new EventTarget();
  open.hidden = true;
  let focusReturned = false;
  open.focus = () => { focusReturned = true; };
  let dialogList = null;
  const actualList = { rules, cloneNode(deep) { return { rules:deep ? this.rules.slice() : [] }; } };
  const expanded = { scrollTop:17, append(list) { dialogList = list; } };
  const controls = {guideOpen:open, guideDialog:dialog, expandedRules:expanded};
  const document = {
    getElementById(id) { return controls[id]; },
    querySelector(selector) { return selector === '#guideScroll ol' ? actualList : null; }
  };
  const guideCode = fs.readFileSync(path.join(W, 'login-guide.js'), 'utf8');
  vm.runInNewContext(guideCode, {document});
  open.dispatchEvent(new Event('click'));
  t(!open.hidden && dialog.open && expanded.scrollTop === 0 && dialogList !== actualList &&
    dialogList.rules.join('\n') === rules.join('\n'), '全文を開くと、同じ6項目を先頭から読める');
  dialog.dispatchEvent(new Event('close'));
  t(focusReturned, '閉じた後は元の全文ボタンに戻る');

  const fields = {};
  for (const id of ['email','pw','go','msg']) fields[id] = new EventTarget();
  const markup = '<section id="loginGuide"></section>';
  const loginDom = {
    body:{innerHTML:markup},
    getElementById:id => id === 'loginGuide' ? {} : fields[id],
    querySelector:selector => fields[selector.slice(1)]
  };
  const shared = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  const connection = shared.slice(0, shared.indexOf('async function requireLogin'));
  let retried = false;
  vm.runInNewContext(connection + '\n' + loginScript, {window:{}, document:loginDom,
    location:{reload(){ retried = true; }}});
  fields.go.dispatchEvent(new Event('click'));
  t(loginDom.body.innerHTML === markup && fields.email.disabled && fields.pw.disabled &&
    fields.go.textContent === '再読み込み' && retried,
    '認証SDKが読み込めなくても案内を残し、認証情報の入力を止めて再読み込みできる');
}

console.log('\n■ 乗り場ランキングの横積みの帯（ご指摘・2026/12/08）');
{
  /* ★一覧を軽くしたときに、帯を【詳しく】の中へ移していた。
       5段階の内わけは「どの乗り場へ行くか」を決める材料なので、
       押さないと見えないのでは、一覧の値打ちが無い。 */
  t(/'<span class="mband">' \+ bandBar\(x\.o, true\) \+ bandPctLine\(x\.o\)/.test(app),
    '★★★一覧に、5段階の横積みの帯を出す');
  t(/x\.o\.n \+ '件（ロング ' \+ bandPctL\(x\.o\) \+/.test(app),
    '★★★件数とロング率も、一覧に出す');
  t(/'%）<\/b><b>平均 ' \+ yen\(x\.avg\)/.test(app),
    '★★★1本の平均も、一覧に出す');
  t(/grid-template-areas:"i p p" ". v v" "b b b" "w w m"/.test(css2()),
    '★★★帯は、行の中で横いっぱいに広げる');
  t(/\.mrow \.mband\{grid-area:b/.test(css2()), '　 帯の置き場がある');
}

console.log('\n■「この時間だけで並べる」（ご指摘・2026/12/08）');
{
  /* ★じつは並べ替わっていたのに、知らせが **下の棒の欄**にあったため、
       上に戻った画面では「何も変わらない」ようにしか見えなかった。 */
  t(/function midRankCard\(rs, n, filt, hourNote\)\{/.test(app),
    '★★★ランキングの欄が「いまは〇時台」を受け取る');
  t(/'<div class="card"><h2>乗り場ランキング（ミドル以上）<\/h2>' \+\s*\n\s*\(hourNote \|\| ''\) \+/.test(app),
    '★★★その知らせを、表の頭に出す');
  t(/out = midRankCard\(pickRs, null, true, hourNote\);/.test(app),
    '★★★渡している');
  t(/<h2>ロングが出やすい時間帯<\/h2>' \+\s*\n\s*'<div class="scroll fb">/.test(app.replace(/\n\s*\/\*[\s\S]*?\*\/\n/g, '\n')) ||
    !/ロングが出やすい時間帯<\/h2>' \+ hourNote/.test(app),
    '　 下の棒の欄には、同じものを出さない');
  t(/if \(hourNote && !shown\) \{/.test(app),
    '★★★その時間に3件以上の乗り場が無いときは、なぜ出ないかを書く');
  t(/'時台は、記録が ' \+ rs\.length \+/.test(app),
    '　 何件あるかも、その場に書く');
  t(/\.hrnow\{display:flex/.test(css2()), '★★★その行は、字とボタンを1行にそろえる');
  t(/\.hrnow > \.chip\.rst\{flex:0 0 auto;margin-left:auto;order:1\}/.test(css2()),
    '★★★字が先、【全時間に戻す】は右はし');
}

console.log('\n■ 催しの題（ご指摘・2026/12/08）');
{
  /* ★USJに「営業時間」とだけ出ていた。会場の名前と、すぐ上の
       「09:00 開園 ／ 閉園 20:30」で、言うことは全部 出ている。 */
  t(/const EV_T_NG = \['営業時間', '営業', '開園時間', '開館時間'\];/.test(app),
    '★★★何も分からない題は、出さない');
  t(/function evTitleTxt_\(x\)\{/.test(app), '　 その見分けをする係がある');
  t(/\$\{evTitleTxt_\(x\) \? `<div class="evt">/.test(app),
    '★★★題が無いときは、空の行も出さない');
  const V = fs.readFileSync(path.join(__dirname, '..', '006-Venue.gs'), 'utf8');
  t(!/title: "営業時間",/.test(V), '★★★仕組みの側でも、その題を作らない');
  t(/\(r\.events\[0\]\.title \|\| r\.events\[0\]\.venue \|\| ""\)/.test(V),
    '　 読み取り状況では、会場の名前で代わりにする');
}

function ix2(){ return fs.readFileSync(path.join(W, 'index.html'), 'utf8'); }
console.log('\n■ 2026/12/08（午後）のご指摘');
{
  const c = css2();
  /* ① 名札は ﾎﾟﾝｺﾂ */
  t(/'マーク':'ﾎﾟﾝｺﾂ', 'まーく':'ﾎﾟﾝｺﾂ', 'ポンコツ':'ﾎﾟﾝｺﾂ',/.test(app) &&
    /'ﾏｰｸ':'ﾎﾟﾝｺﾂ', 'ﾎﾟﾝｺﾂ':'ﾎﾟﾝｺﾂ',/.test(app),
    '★★★記録の名札は、どこでも ﾎﾟﾝｺﾂ');
  t(/\/マーク\|まーく\|ポンコツ\|ﾏｰｸ\|ﾎﾟﾝｺﾂ\/\.test\(n\)/.test(app),
    '　 色も、半角の名札で合う');
  /* ★★★記録の一覧（日べつ）も、同じ言いかえの表を通します
       （ご指摘・2026/12/08「ここ全て、ﾏｰｸをﾎﾟﾝｺﾂにしろといったのに」）。
     前は1文字ずつ半角にするだけだったので、**ここだけ ﾏｰｸ のまま**でした。 */
  {
    const hn = (app.match(/function hanName_\(v\)\{[\s\S]*?\n\}/) || [''])[0];
    t(/KANA_SHORT\[t\]/.test(hn) && /KANA_SHORT\) if \(t\.indexOf\(k\)/.test(hn),
      '★★★記録の一覧の名札も、言いかえの表（KANA_SHORT）を通す');
  }
  /* ★グラフの吹き出しも同じです */
  t(!/\$\{esc\(r\.who\)\}/.test(app), '★★★グラフの吹き出しも、名札を そのまま出さない');
  /* ★Googleスクリプトの画面でも、まーく様の目に触れる所は直します */
  {
    const G = function (n){ return fs.readFileSync(path.join(__dirname, '..', n), 'utf8'); };
    const cd = G('001-Code.gs'), lr = G('003-LineReport.gs');
    t(/空なら、まーく様の個人LINEに送ります/.test(cd),
      '★★★設定タブの説明に「ﾏｰｸ」と書かない');
    t(!/マーク個人のLINE/.test(lr), '★★★試し送りの欄に「マーク」と書かない');
  }
  /* ② 場所の札の、余計な黒い帯 */
  t(/\.bnwho\{display:flex;flex-direction:column;gap:2px;min-width:0;align-items:flex-start\}/.test(c),
    '★★★場所の札は、字のぶんだけの長さ');
  /* ③ 勝手に出るもの ぜんぶに【スキップ】 */
  t(/function skipBtn_\(box, away\)/.test(app),
    '★★★【スキップ】を付ける係が、1か所にある');
  t(/\.skskip\{position:absolute;right:8px;bottom:8px/.test(c), '　 右下に、いつも出す');
  // 寸劇・大当たり（はじめと占いの結果）・いきなり起きること、ぜんぶで呼ぶ
  t((app.match(/skipBtn_\(box, away\);/g) || []).length >= 1, '　 寸劇で呼ぶ');
  t((app.match(/skipBtn_\(box, close\);/g) || []).length >= 2,
    '　 大当たりは、はじめと 占いの結果の両方で呼ぶ');
  t(app.includes('attachStreetOverlay_(svg, host, 6600)') && app.includes('skipBtn_(box, away)'), '街の寸景も同じスキップ操作で閉じられる');
  t(/host\.className = 'hapwrap';/.test(app), '　 いきなり起きることは、置き場を作ってから付ける');
  t(/\.hapwrap\{position:absolute;inset:0;pointer-events:none/.test(c),
    '　 その置き場は、指を通す（下の車を押せる）');
  t(/\.hapwrap \.skskip\{pointer-events:auto\}/.test(c), '　 【スキップ】だけは押せる');
  /* ④ 卍は回ってズームする */
  t(/animation:xgleam 1\.15s ease-in-out, xgspin 1\.15s/.test(c),
    '★★★卍は、光るだけでなく 回る');
  t(/38% \{transform:rotate\(200deg\) scale\(\.42\)\}/.test(c), '　 回りながら 小さくなる');
  t(/62% \{transform:rotate\(300deg\) scale\(1\.22\)\}/.test(c), '　 回りながら 大きくなって戻る');
  /* ⑤ 上に戻るボタン */
  t(/<button class="topfab" id="topFab"/.test(ix2()), '★★★上に戻るボタンがある');
  t(/\.topfab\{position:fixed;right:8px/.test(c), '★★★右下に置く');
  t(/bottom:calc\(var\(--tocH, 0px\) \+ 18px/.test(c), '★★★目次の上（重ねない）');
  t(/function topFab_\(\)/.test(app) && /--tocH/.test(app),
    '★★★目次の高さを測って合わせる（決め打ちにしない）');
  /* ⑥ グラフのはみ出し */
  t(/\.btrow \.btb\{min-width:0;overflow:hidden\}/.test(c),
    '★★★5段階ぜんぶ出る行でも、右の「平均」を押し出さない');
  /* ⑦ 時間帯の箱に、いつの記録かを出す */
  t(/function mnDetRow_\(r\)/.test(app), '　 1件ずつの行を作る係がある');
  t(/H\.push\('<p class="mdef">この時間の記録（' \+ L\.length \+ '件）<\/p>'\);/.test(app),
    '★★★時間帯の箱に、いつの記録かを1件ずつ出す');
}

console.log(fail ? ('\n☓ ' + fail + '件 こけました') : '\n全テスト通過');
process.exit(fail ? 1 : 0);
