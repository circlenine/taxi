/**
 * ================================================================
 *  みんなの記録ページ（004-WebApp.gs）
 *
 *  ★★★  W020ver  （2026/12/08）  ★★★
 *
 *  ファイル記号: C=001-Code / E=002-Extras / L=003-LineReport
 *               W=004-WebApp / U=005-Updater / V=006-Venue
 *  直したら数字を1つ増やし、下の履歴に何を直したか書く。
 *
 *  [W020ver] 📱 イベントの【LINEに送る】を、台帳の画面から直に呼べるようにした
 *    ★新しいページを開く形だったので、iPhone では開かないことがあり、
 *      押しても GAS まで届かず「何も起きなかった」ようにしか見えなかった。
 *      r=1 のときは、字だけを返す（記録は1件も返さない）。
 *  [W019ver] 🗓 祝前日を「金曜」の区分に入れた（これまで「平日」だった）
 *    ★台帳（TAXI NOTE）と、数え方がそろっていなかった。
 *      「Googleスクリプトと、webサイトで表示が違う」の原因の1つ。
 *  [W018ver] ⏱ 「生きていますか」だけ聞かれたときは、その場で返すようにした
 *    ★生き死にを見にいく係は、返事が来るかどうかだけを見ているのに、
 *      こちらは「まるごと診る・新しい中身を取り込む」まで動いていた。
 *      聞いたほうは その終わりまで待たされ、20分おきにそれをやるので、
 *      1日の持ち時間を一番 食っていた。
 *  [W017ver] 📱 イベントを、まーく様の個人LINEへ送れるようにした
 *            （ご指示・2026/11/23「イベント情報ですが、lineに送る、
 *              という機能も追加して 自分のlineメッセージへ、公式lineから、
 *              自分宛のメッセージへ送れるようにしてほしいです」）
 *            ・?line=1&d=today|tomorrow で呼ばれる
 *            ・送り先は、まーく様おひとり。グループへは1文字も出さない
 *            ・記録を1件も渡さないので、関所（合言葉）は通さない
 *  [W016ver] 売上ランキングを、まるごと やめた（ご指示・2026/11/16
 *            「ランキングは、ストレスの発端となるため除外とします
 *              ランキングをつけるにしても、決して売上ランキングではなく
 *              付け待ち回数ランキング(期間分けも)などにしてほしいです」）
 *            ・人と人の売上をならべる画面（ロングランキング・中身くらべ）を外した
 *            ・かわりに「乗り場ごとの付け待ち回数」を出す（期間は上で切り替え）
 *            ・乗り場のならびも、平均売上の順から 付け待ち回数の順にした
 *  [W015ver] 受け口を叩いたときに、いまの様子を台帳の画面へ書き出すようにした
 *            （ご質問・2026/11/16「Googleスクリプトへ別ページへ飛ばすのではなく
 *              webページ上で見る…のは不可能なのでしょうか」）
 *            ★鍵・受け口の住所・しくじりの中身は1文字も書かない
 *  [W014ver] 売上ランキングを「その日のロング」だけに絞った
 *  [W013ver] 外から1回 叩けば、新しい中身が入り、頼まれごとも進むようにした
 *            ★それまでは「診て直す」しか入っておらず、
 *              見張りが止まると、置いた直しが永久に届かなかった
 *  [W012ver] ページを開くたびに、そうさボタンの見張りが消えていないか見るようにした
 *            （Googleの見張りは承認が切れると全部止まるが、外から叩かれる
 *              このページは止まらない。いちばん丈夫な戻り道）
 *  [W011ver] 予定ファイル(.ics)を、ダウンロードさせずに そのまま返すようにした
 *    ★downloadAsFile を付けていたため、iPhone がいったん「ファイル」に
 *      落とそうとして、「ファイルを開くことができません」と出ていた。
 *      札を付けずに中身をそのまま返せば、Safari が
 *      「カレンダーに追加しますか」と聞いてくれる
 *
 *  [W010ver] 予定ファイル（.ics）を渡せるようにした
 *    イベントの絵の「⏰スマホのアラーム」を押すと、ここに来る。
 *    会場名・時刻・アラームだけの小さなファイルを返すので、
 *    乗車の記録はいっさい入っていない。だから関所（wbGate_）は通さない
 *    （通すと、押した人がログインしていないときに開けないため）
 *
 *  [W009ver] グループの宛先を、形を確かめてから使うようにした
 *   ・見出しが混ざったままLINEに渡すと、理由の分からない400になる
 *
 *  [W008ver] 説明タブの控えらんを Y・Z列 → I列（非表示）に移した
 *   ・説明タブは J列から先を消したので、Y・Z には書けなくなっていた
 *   ・ページURLは I3、最後の診断は I4、グループIDは I1
 *
 *  [W007ver] 乗り場をタップすると Googleマップ が開くようにした
 *   ・記録カードの乗り場名と、乗り場ランキングの名前がリンクになる
 *   ・行き先の表は 002-Extras.gs（MapLink）のもの。入っていなければただの文字のまま
 *   ・1件ずつURLを持たせるとページが重くなるので、出てくる乗り場の種類ぶんだけ渡す
 *  [W006ver] LINEへの送信を「まず自分だけ」→「グループ」の2段階にした
 *   ・メニューからは、送る前に必ず聞く（自分だけ／グループ／やめる）
 *   ・そうさタブからは、1回目は自分だけ。3分以内にもう1回でグループへ
 *   ・グループに送るのは取り消せないので、一発で飛ばないようにする
 *  [W005ver] ダイアログが出ない環境でも使えるようにした
 *   ・URLと診断結果を「説明」タブの Z3・Z4 に書き出す（あとから何度でも見られる）
 *   ・トーストでも出す（ダイアログより出やすい）
 *   ・メニューから直接 LINE に送れるようにした（写し間違えようがない）
 *  [W004ver] URLの画面で「本当に開けるか」を実際に叩いて確かめるようにした
 *   ・公開中のURLをログインなしで取りにいき、うちのページが返るか見る
 *   ・返らないときは、理由（doGetが無い／ログインを求められる／デプロイが無い）と直し方を出す
 *  [W003ver] URLの出し方を直した
 *   ・リンクとして押せる／コピーボタンつきの画面にした（前は文字だけで触れなかった）
 *   ・「このURLをグループLINEに送る」ボタンを付けた。トーク上ではリンクになる
 *  [W002ver] 鍵をかけられるようにした（設定タブの「ページを見られるメール」「ページの合言葉」）
 *   ・合言葉は一度入れれば、その端末では次から聞かない
 *   ・鍵がかかっているあいだは、記録を1件もページに渡さない
 *  [W001ver] みんなの記録ページ（ウェブアプリ）の最初の版
 *   ・📊 立ち回り … 時間帯別／曜日区分別の平均、乗り場ランキング、ロングマップ
 *   ・📋 記録     … 日別のカード表示（オプチャも色分けして混ぜる）
 *   ・🏆 ランキング … 期間の個人別 売上・件数・平均・ロング率・出勤日数
 *
 *  ※このファイルは tools/build_webapp.py が作ります。直すのは
 *    gas/parts/WebApp.gs と gas/parts/webapp.html のほうです。
 * ================================================================
 */

const WB_VERSION = "W020ver";

/** 何日ぶんを持っていくか。古い記録まで全部見たいときは URL に ?all=1 を付ける */
const WB_DAYS = 190;

/** ブラウザからページを開いたとき */
function doGet(e) {
  /*
   * ★「生きていますか」だけを聞かれたときは、その場で返します（2026/11/24）。
   *
   *   生き死にを見にいく係（updUrlAlive_）は、ここを叩いて
   *   返事が来るかどうかだけを見ています。
   *   それなのに、ここから下の「まるごと診る」「新しい中身を取り込む」まで
   *   ぜんぶ動いてしまい、**聞いたほうは その終わりまで待たされていました**。
   *   20分おきにそれをやるので、持ち時間を一番 食っていました。
   *
   *   返事さえ返れば、生きていることは分かります。
   *   だから、ここで すぐ返します。
   */
  try {
    if (e && e.parameter && e.parameter.ping) {
      return ContentService.createTextOutput("ok");
    }
  } catch (e00) {}

  /*
   * ★ページを開いてもらうたびに、見張りが消えていないか見ます。
   *
   *   いちばん丈夫な足は「外から来る人」です。
   *   Googleの見張りは、承認が切れると ぜんぶ止まります。
   *   けれど、このページは外から叩かれるので、止まりません。
   *   みんなが記録ページを開くたびに、見張りが戻ります。
   *
   * ★10分に1回までしか見にいきません（panelHealWatch_ の中でしぼっています）。
   * ★ここで失敗しても、ページは必ず出します。
   */
  try { if (typeof panelHealWatch_ === "function") panelHealWatch_(); } catch (e0) {}

  /*
   * ★ここは「見張りに頼らない、ただ1つの入口」です（2026/11/3）。
   *
   *   Googleの見張りは、全部 消えることがあります。
   *   そうなると、中からも直せず、外からも触れません。
   *   2026/10/16 に実際そうなり、2週間 止まりました。
   *
   *   けれど この受け口は「外から叩かれたとき」に動くので、
   *   見張りが1つも無くても生きています。
   *   だから、ここで **まるごと診て、直します**。
   *   叩かれるたびに、system が起き上がる形です。
   *
   * ★1時間に1回までしか中身は動きません（updDoctorTick_ がしぼります）。
   * ★ここで失敗しても、ページは必ず出します。
   */
  try { if (typeof updDoctorTick_ === "function") updDoctorTick_(); } catch (e0b) {}

  /*
   * ★ここで「新しい中身の取り込み」と「頼まれごと」も走らせます
   *   （2026/11/10 に足しました）。
   *
   *   まーく様のご指示（2026/11/4）：
   *     「今後は全てこのメッセージで指示すれば、
   *       完全に修復可能な状態な仕組みづくりにしてください」
   *
   *   ★ところが、ここには「診て直す」しか入っていませんでした。
   *     見張り（決まった時刻にひとりでに動くしかけ）が止まると、
   *     こちらが置いた直しも、頼まれごとも、**永久に届きません**。
   *     実際に 2026/11/10 の夕方、17:43 を最後に止まり、
   *     直したものが1つも届かないまま、まーく様を待たせました。
   *
   *   ★この1行があれば、見張りが0個でも
   *     「外から1回 叩けば、新しい中身が入り、頼まれごとが進む」。
   *     ご指示の形が、ここではじめて ほんとうに成り立ちます。
   *
   *   ★3分に1回までです（updAutoPullTick_ の中でしぼっています）。
   *     叩かれるたびにGitHubへ聞きにいくと、回数を使い切るためです。
   *   ★ここで失敗しても、ページは必ず出します。
   */
  try { if (typeof updAutoPullTick_ === "function") updAutoPullTick_(); } catch (e0c) {}

  /*
   * ★いまの様子を、台帳（TAXI NOTE）の【記録】の画面にも書き出します
   *   （ご質問・2026/11/16
   *     「Googleスクリプトへ別ページへ飛ばすのではなく
   *       webページ上で見る、もしくは同じようなページ作成をするのは
   *       不可能なのでしょうか」）。
   *
   *   スクリプトの画面そのものは、ここには出せません（Googleのログインが要ります）。
   *   けれど、その画面で見ていたもの（見張りの顔ぶれ・最後に動いた時刻・
   *   版と公開の数・しくじりの数）は、こちらから紙に書けます。
   *   まーく様が【仕掛けを起こす】を押すと、ここが走って、紙が新しくなります。
   *
   * ★鍵・受け口の住所・しくじりの中身は、1文字も書きません
   *   （この紙は、だれでも開けるところに置かれます）。
   * ★5分に1回までです（vnStatusPush_ の中でしぼっています）。
   * ★ここで失敗しても、ページは必ず出します。
   */
  try { if (typeof vnStatusPush_ === "function") vnStatusPush_(true); } catch (e0d) {}

  /*
   * ★予定ファイル（.ics）を取りに来たとき。
   *
   *   イベントの絵の「⏰スマホのアラーム」を押すと、ここに来ます。
   *   返すのは、会場名・時刻・アラームだけの小さなファイルです。
   *   乗車の記録はいっさい入っていないので、
   *   「見せてよい相手か」の関所（wbGate_）は通しません。
   *   （関所を通すと、押した人がログインしていないときに開けません）
   */
  try {
    if (e && e.parameter && e.parameter.ics && typeof vnIcsServe_ === "function") {
      const ics = vnIcsServe_(e.parameter.d, e.parameter.i);
      if (ics) {
        /*
         * ★downloadAsFile を付けてはいけません。
         *
         *   付けると「これはダウンロードするファイルです」という札が立ち、
         *   iPhone の Safari はいったん「ファイル」に落とそうとします。
         *   ところが iPhone は、落とした .ics を開けません。
         *   「ファイルを開くことができません」と出ていたのは、これが原因でした。
         *
         *   札を付けず、中身をそのまま返せば、Safari が
         *   「カレンダーに追加しますか」と聞いてくれます。
         */
        return ContentService.createTextOutput(ics.text)
          .setMimeType(ContentService.MimeType.ICAL);
      }
      return ContentService.createTextOutput("その予定が見つかりませんでした")
        .setMimeType(ContentService.MimeType.TEXT);
    }
  } catch (err) {
    try { logErr_("webapp-ics", err); } catch (e2) {}
    return ContentService.createTextOutput("予定ファイルを作れませんでした")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  /*
   * ★イベントを、まーく様の個人LINEへ送るとき（ご指示・2026/11/23）。
   *
   *   台帳（TAXI NOTE）の【イベント】にある【LINEに送る】を押すと、
   *   ここへ来ます。公式アカウントから、まーく様おひとりへ届きます。
   *   グループへは1文字も出しません。
   *
   * ★記録は1件も渡さないので、関所（wbGate_）は通しません。
   *   通すと、合言葉を入れていないときに押せなくなります。
   * ★月に送れる数が決まっているので、
   *   10分に1回・1日5回までにしぼっています（vnLineSend_ の中）。
   */
  try {
    if (e && e.parameter && e.parameter.line && typeof vnLineSend_ === "function") {
      const r = vnLineSend_(e.parameter.d || "");
      /*
       * ★★★ 画面の中から直に呼べるようにします（2026/12/08）。
       *
       *   これまでは「新しいページを開いて、そこで送る」形でした。
       *   ところが iPhone では、その新しいページが開かないことがあり、
       *   押した側からは **何も起きなかった** ようにしか見えません
       *   （実際に、押しても GAS まで届いていませんでした）。
       *   受け口は ログイン無しで開けるので、台帳の画面から
       *   そのまま呼んで、結果を その場に出せます。
       * ★r=1 のときだけ、字だけを返します（機械が読むため）。
       *   記録は1件も返しません。
       */
      if (e.parameter.r) {
        return ContentService.createTextOutput(
          (r && r.ok ? "OK" : "NG") + "\n" +
          (r && r.ok ? "LINEへ送りました。" : ((r && r.why) || "送れませんでした。")))
          .setMimeType(ContentService.MimeType.TEXT);
      }
      const msg = r && r.ok
        ? "LINEへ送りました。アプリに戻ってください。"
        : ("送れませんでした。" + ((r && r.why) || "") +
           "\n公式LINEに 🎪 と送っても、同じものが返ってきます。");
      return HtmlService.createHtmlOutput(
        '<!doctype html><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<body style="background:#0B0B0D;color:#FFF;font-family:system-ui;' +
        'padding:28px 18px;line-height:1.8;font-size:16px">' +
        '<p>' + (r && r.ok ? "📱 " : "⚠️ ") +
        String(msg).replace(/[<>&]/g, "") + '</p></body>')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
  } catch (err) {
    /*
     * ★こけたときに、そのまま下へ落ちてはいけません（ご指摘・2026/12/08
     *     「lineに送るを試しても上手く動作しませんでした」）。
     *   下へ落ちると、代わりに ふつうの一覧の画面が出るので、
     *   押した側からは「何も起きなかった」ようにしか見えず、
     *   どこでこけたのかも分かりませんでした。
     *   ここで止めて、理由をそのまま画面に出します。
     */
    try { logErr_("webapp-line", err); } catch (e2) {}
    if (e && e.parameter && e.parameter.r) {
      return ContentService.createTextOutput(
        "NG\n" + String((err && err.message) || err))
        .setMimeType(ContentService.MimeType.TEXT);
    }
    return HtmlService.createHtmlOutput(
      '<!doctype html><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body style="background:#0B0B0D;color:#FFF;font-family:system-ui;' +
      'padding:28px 18px;line-height:1.8;font-size:16px">' +
      '<p>⚠️ 送れませんでした。<br>' +
      String((err && err.message) || err).replace(/[<>&]/g, "") + '</p>' +
      '<p>公式LINEに <b>🎪</b> と送ると、同じものが返ってきます。</p>' +
      '</body>')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  const all = !!(e && e.parameter && e.parameter.all);
  const gate = wbGate_();

  let data;
  if (gate.mode !== "ok") {
    // 見せてよい相手か決まるまで、記録は1件も渡さない
    data = { ok: false, gate: gate.mode, error: gate.msg, who: gate.who || "" };
  } else {
    try {
      data = wbCollect_(all);
    } catch (err) {
      data = { ok: false, error: (err && err.message) || String(err) };
      try { logErr_("webapp", err); } catch (e2) {}
    }
  }

  // < を逃がしておく。乗り場名などに </script> が混ざってもページが壊れないように
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  // 差し込みは関数で返す。文字列で渡すと $& などが特別扱いされて中身が化ける
  const html = WB_HTML.replace("/*__DATA__*/null", function () { return json; });

  return HtmlService.createHtmlOutput(html)
    .setTitle("僕はグールだ｜みんなの記録")
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * 合言葉を入れてもらったときに、ページから呼ばれる。
 * 合っていれば記録を返す。合っていなければ何も返さない。
 */
function wbFetch(code, all) {
  const pass = String(wbCfg_("ページの合言葉", "")).trim();
  if (!pass) return JSON.stringify({ ok: false, error: "合言葉は設定されていません" });
  if (String(code || "").trim() !== pass) {
    return JSON.stringify({ ok: false, gate: "pass", error: "合言葉がちがいます" });
  }
  try {
    return JSON.stringify(wbCollect_(!!all));
  } catch (err) {
    try { logErr_("webapp", err); } catch (e2) {}
    return JSON.stringify({ ok: false, error: (err && err.message) || String(err) });
  }
}

/** 「設定」タブの値。001-Code.gs が無いときのために既定値も受け取る */
function wbCfg_(key, def) {
  try {
    if (typeof cfg_ === "function") {
      const v = cfg_(key);
      return (v === undefined || v === null) ? def : v;
    }
  } catch (e) {}
  return def;
}

/**
 * 見せてよい相手かを決める。
 *   ok    … 見せる
 *   pass  … 合言葉を聞く
 *   deny  … このメールは許していない
 *   setup … メールで制限したいのに、デプロイの設定がそれに向いていない
 *
 * メールでの制限は、デプロイの「実行するユーザー」を
 * 「ウェブアプリにアクセスしているユーザー」にしていないと、
 * 相手のメールが取れないので効かない。そのときは合言葉に切り替える。
 */
function wbGate_() {
  const emails = String(wbCfg_("ページを見られるメール", "")).trim();
  const pass   = String(wbCfg_("ページの合言葉", "")).trim();
  if (!emails && !pass) return { mode: "ok" };            // 鍵なし

  if (emails) {
    const allow = emails.split(/[,、\s]+/)
      .map(function (x) { return x.trim().toLowerCase(); })
      .filter(String);
    let who = "";
    try { who = String(Session.getActiveUser().getEmail() || "").toLowerCase(); } catch (e) {}

    if (who) {
      if (allow.indexOf(who) !== -1) return { mode: "ok" };
      return { mode: "deny", who: who,
               msg: "このアカウントでは開けません。管理者に連絡してください。" };
    }
    // メールが取れなかった
    if (!pass) {
      return { mode: "setup",
               msg: "メールでの制限を効かせるには、デプロイの設定を直す必要があります。" };
    }
  }

  if (pass) return { mode: "pass", msg: "合言葉を入れてください" };
  return { mode: "ok" };
}

/** 公開されているページのURL。まだなら空 */
function wbUrl_() {
  try { return ScriptApp.getService().getUrl() || ""; } catch (e) { return ""; }
}

/** いまの鍵の状態を、ひとことで */
function wbLockText_() {
  const g = wbGate_();
  if (g.mode === "pass")  return "🔒 合言葉あり";
  if (g.mode === "setup") return "⚠️ メール制限を入れていますが、デプロイ設定が合っていません";
  if (g.mode === "deny" || g.mode === "ok") {
    const em = String(wbCfg_("ページを見られるメール", "")).trim();
    const pw = String(wbCfg_("ページの合言葉", "")).trim();
    if (em) return "🔒 メールで制限中";
    if (pw) return "🔒 合言葉あり";
  }
  return "🔓 鍵なし（URLを知っている人は誰でも見られます）";
}

/**
 * ページのURLを出す。
 * 前は ui.alert に文字で出していたが、それだとコピーもタップもできなかった。
 * リンクとコピーボタンを置いた画面にする。
 */
function menuWebAppUrl() {
  const ui = SpreadsheetApp.getUi();
  const url = wbUrl_();

  if (!url) {
    ui.alert("📱 みんなの記録ページ",
      "まだ公開されていません。\n\n" +
      "Apps Script の画面で\n" +
      "　右上「デプロイ」→「新しいデプロイ」\n" +
      "　種類：ウェブアプリ\n" +
      "　次のユーザーとして実行：自分\n" +
      "　アクセスできるユーザー：全員\n" +
      "で公開すると、ここにURLが出ます。", ui.ButtonSet.OK);
    return;
  }

  const lock = wbLockText_();
  wbWriteInfo_(url, "");     // ダイアログが出なくても、URLは説明タブに残る
  const html =
    '<style>' +
    'body{font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;' +
      'font-size:13px;padding:14px;margin:0;color:#202124}' +
    'a.u{display:block;word-break:break-all;background:#e8f0fe;border:1px solid #c6dafc;' +
      'border-radius:10px;padding:12px;color:#1155cc;text-decoration:none;font-size:12px;' +
      'line-height:1.6}' +
    'button{width:100%;margin-top:9px;border:0;border-radius:10px;padding:12px;' +
      'font-size:14px;font-weight:700;color:#fff;background:#1a73e8}' +
    'button.g{background:#06c755}button.w{background:#5f6368}' +
    '.lock{background:#f1f3f4;border-radius:9px;padding:9px 11px;margin:11px 0;font-size:12px}' +
    '.ok{color:#188038;font-weight:700;min-height:18px;margin-top:8px;text-align:center}' +
    '.note{color:#5f6368;font-size:11px;margin-top:11px;line-height:1.7}' +
    '</style>' +
    '<a class="u" href="' + wbEsc_(url) + '" target="_blank" rel="noopener">' +
      wbEsc_(url) + '</a>' +
    '<button onclick="cp()">📋 URLをコピー</button>' +
    '<button class="g" onclick="toLine()">💬 このURLをグループLINEに送る</button>' +
    '<div class="ok" id="ok"></div>' +
    '<div class="lock">' + wbEsc_(lock) + '</div>' +
    '<div class="note">・上のURLをタップすると、別のタブで開きます。<br>' +
      '・古い記録まで全部見たいときは、うしろに <b>?all=1</b> を付けます。<br>' +
      '・エラーが出るときは、Apps Script で「デプロイ」→「デプロイを管理」→ 鉛筆 →' +
      ' バージョン「新バージョン」→ デプロイ、をしてください。' +
      'ファイルを足したあとは、これをしないと反映されません。</div>' +
    '<script>' +
    'var U=' + JSON.stringify(url) + ';' +
    'function say(t){document.getElementById("ok").textContent=t;}' +
    'function cp(){' +
      'if(navigator.clipboard&&navigator.clipboard.writeText){' +
        'navigator.clipboard.writeText(U).then(function(){say("コピーしました");},' +
        'function(){fb();});}else{fb();}}' +
    'function fb(){var t=document.createElement("textarea");t.value=U;document.body.appendChild(t);' +
      't.select();try{document.execCommand("copy");say("コピーしました");}' +
      'catch(e){say("コピーできませんでした。URLを長押しして選んでください");}' +
      'document.body.removeChild(t);}' +
    'function toLine(){say("送信中…");' +
      'google.script.run.withSuccessHandler(function(m){say(m);})' +
      '.withFailureHandler(function(e){say("送れませんでした："+(e&&e.message?e.message:e));})' +
      '.wbSendUrlToLine();}' +
    '</script>';

  ui.showModalDialog(
    HtmlService.createHtmlOutput(html).setWidth(400).setHeight(430),
    "📱 みんなの記録ページ");
}

function wbEsc_(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * 公開されているURLを、実際に開いてみて確かめる。
 * 推測で原因を当てにいくより、1回叩いたほうが早い。
 *
 * ここからの取得はログインしていない状態なので、
 * 「アクセスできるユーザー：全員」でなければ、みんなと同じように弾かれる。
 * つまり、メンバーが見る状態をそのまま再現できる。
 */
function wbSelfTest_() {
  const url = wbUrl_();
  if (!url) {
    return { ok: false, url: "",
      title: "まだ公開されていません",
      how: "「デプロイ」→「新しいデプロイ」→ 種類：ウェブアプリ で公開してください。" };
  }

  let code = 0, body = "";
  try {
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    code = res.getResponseCode();
    body = String(res.getContentText() || "").slice(0, 4000);
  } catch (e) {
    return { ok: false, url: url,
      title: "URLを開けませんでした",
      how: (e && e.message) || String(e) };
  }

  if (body.indexOf("wbapp-ok") !== -1) {
    return { ok: true, url: url,
      title: "ページはちゃんと開けます（" + WB_VERSION + "）",
      how: "スマホで開けないなら、ブラウザに残っている古い中身が原因かもしれません。" +
           "画面を引き下げて読み込み直すか、別のブラウザで試してください。" };
  }

  // 目印が無い ＝ うちのページが返っていない。中身から理由を見分ける
  let title = "うちのページが返ってきていません（" + code + "）";
  let how = "";

  if (body.indexOf("doGet") !== -1 ||
      body.indexOf("スクリプト関数が見つかりません") !== -1 ||
      body.indexOf("Script function not found") !== -1) {
    how = "公開されているバージョンに doGet がありません。\n" +
          "004-WebApp を貼る前にデプロイした状態です。\n" +
          "→「デプロイ」→「デプロイを管理」→ 鉛筆 → バージョン「新バージョン」→ デプロイ";
  } else if (code === 401 || code === 403 ||
             body.indexOf("accounts.google.com") !== -1 ||
             body.indexOf("ServiceLogin") !== -1) {
    title = "ログインを求められています（" + code + "）";
    how = "「アクセスできるユーザー」が「全員」になっていません。\n" +
          "→「デプロイを管理」→ 鉛筆 → アクセスできるユーザー：全員 → デプロイ";
  } else if (code === 404 ||
             body.indexOf("ファイルを開くことができません") !== -1 ||
             body.indexOf("Sorry, unable to open the file") !== -1) {
    how = "そのURLのデプロイが見つかりません。消したか、URLが古いかです。\n" +
          "→「デプロイ」→「新しいデプロイ」で作り直し、出てきた新しいURLを使ってください。\n" +
          "　この画面の上に出ているURLが、いま正しいURLです。";
  } else {
    how = "原因を絞りきれませんでした。\n" +
          "→ まず「デプロイを管理」→ 鉛筆 → バージョン「新バージョン」→ デプロイ を試してください。";
  }
  return { ok: false, url: url, title: title, how: how, peek: body.slice(0, 200) };
}

/** 画面から呼ぶ用 */
function wbSelfTest() { return JSON.stringify(wbSelfTest_()); }


/* ============ ダイアログに頼らない出し方 ============ */
/*
 * スマホだと、メニューから出すダイアログが表示されないことがある。
 * そこで「ダイアログを使わない道」を用意する。
 *   ・LINEに送る     … トーク上でリンクになる。文字を写し間違える余地がない
 *   ・セルに書き出す … 説明タブのZ3・Z4に残る。あとから何度でも見られる
 *   ・トーストで出す … ダイアログより出やすい
 */

/** 説明タブの I列（非表示）に、URLと診断を残す（あとから見られるように） */
function wbWriteInfo_(url, diag) {
  try {
    infoSet_(INFO_ROW.WEBAPP, url || "（まだ公開されていません）", "ページURL");
    if (diag) infoSet_(INFO_ROW.DIAG, diag, "最後の診断");
  } catch (e) { /* 書けなくても本題は止めない */ }
}

/** ダイアログを出そうとする。出せない環境では黙って諦める */
function wbAlert_(title, body) {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.alert(title, body, ui.ButtonSet.OK);
  } catch (e) {}
}

/**
 * ページが開けるか調べて、結果をトーストと説明タブに出す。
 * ダイアログが出ない環境でも、結果がセルに残る。
 */
function menuWebAppCheck() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const r = wbSelfTest_();
  const head = (r.ok ? "✅ " : "❌ ") + r.title;
  const body = (r.url ? r.url + "\n" : "") + (r.how || "");

  wbWriteInfo_(r.url, head + "\n" + (r.how || "") +
    (r.peek ? "\n──────\n返ってきた中身の頭：" + r.peek : ""));

  ss.toast(body.slice(0, 400), head, 30);
  wbAlert_(head, body + "\n\n──────────────\n" +
    "この内容は「説明」タブの Z3・Z4 にも書いてあります。");
}

/**
 * URLをグループLINEに送る。ダイアログを開かずに、その場で送る。
 * LINEのトーク上ではリンクになるので、写し間違えようがない。
 */
/**
 * メニューから送るとき。ここでは画面が出せるので、送る前に必ず聞く。
 */
function menuWebAppSendLine() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const url = wbUrl_();
  wbWriteInfo_(url, "");
  if (!url) {
    wbAlert_("💬 まだ公開されていません",
      "先に「デプロイ」→「新しいデプロイ」でページを公開してください。");
    return;
  }

  let ui = null;
  try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  let where = "test";
  if (ui) {
    const a = ui.alert("💬 ページのURLをLINEに送る",
      "まず自分のLINEにだけ送って、見え方を確かめますか？\n\n" +
      "「はい」… 自分だけに送る（テスト）\n" +
      "「いいえ」… グループ全員に送る（取り消せません）",
      ui.ButtonSet.YES_NO_CANCEL);
    if (a === ui.Button.CANCEL) return;
    where = (a === ui.Button.YES) ? "test" : "group";
  }

  const msg = wbSendUrlToLine(where);
  ss.toast(url, "💬 " + msg, 20);
  wbAlert_("💬 " + msg,
    url + "\n\n──────────────\nこのURLは「説明」タブの Z3 にも書いてあります。");
}

/**
 * 「そうさ」タブのチェックから送るとき。
 * 画面が出せないので、2回押してもらうことで確認の代わりにする。
 *   1回目 … 自分だけに送る（テスト）
 *   3分以内にもう1回 … グループへ送る
 */
function menuWebAppSendLineStep() {
  const pr = PropertiesService.getScriptProperties();
  const now = new Date().getTime();
  const at = parseInt(pr.getProperty("WB_SEND_ARMED"), 10);
  const armed = at > 0 && (now - at) < 3 * 60 * 1000;

  if (armed) {
    pr.deleteProperty("WB_SEND_ARMED");
    return "👥 " + wbSendUrlToLine("group");
  }

  const msg = wbSendUrlToLine("test");
  pr.setProperty("WB_SEND_ARMED", String(now));
  return "🧪 " + msg +
    "\n▶ グループ全員に送るなら、3分以内にもう一度チェックしてください。\n" +
    "　 何もしなければ、グループには送りません。";
}

/* ---------- LINEへの送信 ---------- */
/*
 * グループへ送るのは、みんなに届いてしまう＝取り消せない操作。
 * チェックひとつで一発で飛ぶのは危ないので、
 *   1回目 … 自分だけに送る（テスト）
 *   3分以内にもう1回 … グループへ送る
 * という形にしてある。押し間違いでグループに飛ぶことがない。
 */

/** テスト送信の宛先（自分のLINE）。設定タブがあればそちらを優先 */
function wbTestTarget_() {
  const v = String(wbCfg_("テスト送信先（自分のLINE）", "")).trim();
  if (v) return v;
  // 001-Code.gs の登録済み一覧から「ﾏｰｸ」を探す
  try {
    for (const id in SENDER_MAP) {
      if (SENDER_MAP[id] === "ﾏｰｸ") return id;
    }
  } catch (e) {}
  return "";
}

/** グループの宛先（説明タブ I列・非表示） */
function wbGroupTarget_() {
  try {
    if (typeof rpGroupTarget_ === "function") return rpGroupTarget_();
    const v = (typeof infoGet_ === "function") ? infoGet_(INFO_ROW.GROUP) : "";
    return (typeof isLineTarget_ === "function") ? isLineTarget_(v) : v;
  } catch (e) { return ""; }
}

/** 送る文面 */
function wbUrlMessage_(url) {
  const pass = String(wbCfg_("ページの合言葉", "")).trim();
  return "📱 みんなの記録ページ\n" + url +
    (pass ? "\n\n合言葉は各自に伝えます（このメッセージには書きません）" : "");
}

/** 実際に送る。宛先が無ければ送らない（全員配信に落ちないように） */
function wbPushLine_(to, text) {
  if (!to) return "宛先が分かりませんでした";
  const token = PropertiesService.getScriptProperties().getProperty("LINE_TOKEN") || "";
  if (!token) return "LINEトークンが未設定です（メニュー「🔑 LINEトークンを設定」）";

  const res = UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
    method: "post",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
    payload: JSON.stringify({ to: to, messages: [{ type: "text", text: text }] }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    let why = res.getContentText().slice(0, 120);
    try { why = JSON.parse(res.getContentText()).message; } catch (e) {}
    return "送れませんでした（" + res.getResponseCode() + "）" + why;
  }
  return "";
}

/**
 * ページのURLをLINEに送る。
 * where は "test"（自分だけ）か "group"（グループ全員）。
 */
function wbSendUrlToLine(where) {
  const url = wbUrl_();
  if (!url) return "まだ公開されていません";

  if (where === "group") {
    const to = wbGroupTarget_();
    if (!to) return "グループの送信先が未設定です（メニュー「👥 グループIDを設定」）";
    const err = wbPushLine_(to, wbUrlMessage_(url));
    return err || "グループLINEに送りました";
  }

  const to = wbTestTarget_();
  if (!to) return "テストの送信先（自分のLINE）が分かりませんでした";
  const err = wbPushLine_(to, "【テスト送信】\n" + wbUrlMessage_(url));
  return err || "自分のLINEにだけ送りました（テスト）";
}

/* ============ 記録を集める ============ */

/** 「設定」タブがあればそれを、無ければ既定値を使う */
function wbShortMax_() { return (typeof cfgShortMax_ === "function") ? cfgShortMax_() : 4999; }
function wbLongMin_()  { return (typeof cfgLongMin_  === "function") ? cfgLongMin_()  : 10000; }
/* ★営業曜日の区切り（ご指示・2026/11/12「16:00に変えてください」）。
   設定が読めないときの控えも 16 にそろえます。 */
function wbBizStart_() { return (typeof cfgBizStart_ === "function") ? cfgBizStart_() : 16; }

/** 平日 / 金曜 / 土曜 / 日祝 */
function wbDayType_(d) {
  const w = d.getDay();
  const hol = (typeof isHoliday_ === "function") ? isHoliday_(d) : false;
  if (w === 0 || hol) return "日祝";
  if (w === 6) return "土曜";
  /*
   * ★★★ 祝前日も「金曜」に入れます（まーく様のご指示）。
   *   次の日が休みなら、終電を気にせず飲むので、動き方は金曜と同じです。
   *   ここだけ入れ忘れていたので、**台帳（TAXI NOTE）と数が食い違って**
   *   いました。同じ日の同じ記録が、こちらでは「平日」、
   *   あちらでは「金・祝前日」に入っていました。
   */
  const eve = (typeof isHoliEve_ === "function") ? isHoliEve_(d) : false;
  if (w === 5 || eve) return "金曜";
  return "平日";
}

/** 17時起点の枠。00:30 は 24、05:00 は 29 になる */
function wbSlot_(hh) { return hh < wbBizStart_() ? hh + 24 : hh; }

/**
 * 個人タブ＝自社の記録、エリアタブと関空・ﾊﾞﾗｼの「ｵﾌﾟﾁｬ」行＝オプチャ情報。
 * エリアタブには個人タブの写しも入っているので、同じ乗車を二度数えないようにする。
 */
function wbCollect_(all) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const since = all ? null : new Date(Date.now() - WB_DAYS * 86400000);

  const own = [], opu = [];
  const seen = {};
  let minD = null, maxD = null;

  const read = function (name, personal) {
    const sh = ss.getSheetByName(name);
    if (!sh) return;
    const last = sh.getLastRow();
    if (last < START_ROW) return;

    sh.getRange(START_ROW, 1, last - START_ROW + 1, LAST_COL).getValues().forEach(function (r) {
      const d = r[C_DATE - 1];
      if (!(d instanceof Date)) return;

      const who = String(r[C_SENDER - 1]).trim();
      const isOpu = (typeof toFullKana_ === "function")
        ? toFullKana_(who).replace(/[\s　]/g, "").indexOf("オプチャ") !== -1
        : who.indexOf("ｵﾌﾟﾁｬ") !== -1 || who.indexOf("オプチャ") !== -1;

      // 個人タブは自社ぶんだけ、それ以外のタブはオプチャぶんだけ拾う。
      // こうすると、エリアタブに入っている写しを数えずに済む。
      if (personal ? isOpu : !isOpu) return;

      if (minD === null || d < minD) minD = d;
      if (maxD === null || d > maxD) maxD = d;
      if (since && d < since) return;

      const money = parseInt(String(r[C_MONEY - 1]).replace(/[^0-9]/g, ""), 10);
      if (isNaN(money) || money <= 0) return;

      const tm = String(r[C_TIME - 1]).match(/(\d{1,2}):(\d{2})/);
      if (!tm) return;

      const place = String(r[C_PLACE - 1]).replace(/\n/g, " ").replace(/\s+/g, " ").trim();
      const key = (isOpu ? "O" : "S") + "|" + wbYmd_(d) + "|" + tm[0] + "|" + money + "|" + place;
      if (seen[key]) return;
      seen[key] = true;

      const w = String(r[C_WAIT - 1]).replace(/[^0-9]/g, "");
      const rec = {
        w: isOpu ? "ｵﾌﾟﾁｬ" : who,
        d: wbYmd_(d),
        t: tm[0],
        m: money,
        p: place,
        o: String(r[C_OTHER - 1]).replace(/\n/g, " ").trim().slice(0, 60),
        k: String(r[C_MARK - 1]).trim(),
        wt: w === "" ? null : parseInt(w, 10),
        y: wbDayType_(d),
        s: wbSlot_(parseInt(tm[1], 10))
      };
      (isOpu ? opu : own).push(rec);
    });
  };

  PERSONAL_TABS.forEach(function (n) { read(n, true); });
  AREA_TABS.concat(FLAG_TABS).forEach(function (n) { read(n, false); });

  return {
    ok: true,
    updated: wbNow_(),
    all: !!all,
    days: WB_DAYS,
    shortMax: wbShortMax_(),
    longMin: wbLongMin_(),
    members: PERSONAL_TABS.slice(),
    periods: wbPeriods_(minD, maxD),
    own: own,
    opu: opu,
    map: wbMapUrls_(own, opu)
  };
}

/**
 * 乗り場名 → Googleマップ のURL。
 *
 * 1件ずつURLを持たせると、同じ乗り場を何百回も書くことになってページが重くなる。
 * 出てくる乗り場の種類だけ（せいぜい数十）を表にして渡し、
 * 画面側で名前から引く。
 * 002-Extras.gs（MapLink）が入っていないときは空の表を返す。画面側は
 * 表に無い乗り場をただの文字として出すので、それでも何も壊れない。
 */
function wbMapUrls_(own, opu) {
  const out = {};
  if (typeof mapUrlFor_ !== "function") return out;
  const add = function (list) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i].p;
      if (!p || out[p] !== undefined) continue;
      try { out[p] = mapUrlFor_(p) || ""; } catch (e) { out[p] = ""; }
    }
  };
  add(own); add(opu);
  return out;
}

function wbYmd_(d) {
  return d.getFullYear() + "-" + pad2_(d.getMonth() + 1) + "-" + pad2_(d.getDate());
}

function wbNow_() {
  const n = new Date();
  const w = ["日", "月", "火", "水", "木", "金", "土"];
  return (n.getMonth() + 1) + "/" + n.getDate() + "(" + w[n.getDay()] + ") " +
         pad2_(n.getHours()) + ":" + pad2_(n.getMinutes());
}

/**
 * 期間の一覧（16日〜翌15日）。新しいものが先。
 * レポートの期間プルダウンと同じ区切りにそろえてある。
 */
function wbPeriods_(minD, maxD) {
  const out = [];
  const today = maxD && maxD > new Date() ? maxD : new Date();
  const start = function (d) {
    return d.getDate() >= 16 ? new Date(d.getFullYear(), d.getMonth(), 16)
                             : new Date(d.getFullYear(), d.getMonth() - 1, 16);
  };
  const lab = function (a, b) {
    const w = ["日", "月", "火", "水", "木", "金", "土"];
    return (a.getMonth() + 1) + "/" + a.getDate() + "(" + w[a.getDay()] + ")〜" +
           (b.getMonth() + 1) + "/" + b.getDate() + "(" + w[b.getDay()] + ")";
  };

  let s = start(today);
  out.push({ from: wbYmd_(s), to: wbYmd_(today), label: lab(s, today) + "（今期）" });

  const limit = minD ? start(minD) : new Date(today.getFullYear(), today.getMonth() - 11, 16);
  let guard = 0;
  while (s.getTime() > limit.getTime() && guard++ < 60) {
    const ps = new Date(s.getFullYear(), s.getMonth() - 1, 16);
    const pe = new Date(s.getFullYear(), s.getMonth(), 15);
    out.push({ from: wbYmd_(ps), to: wbYmd_(pe), label: lab(ps, pe) });
    s = ps;
  }
  return out;
}


/* ============ ページ本体 ============ */

const WB_HTML = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<title>僕はグールだ｜みんなの記録</title>
<style>
:root{
  --bg:#0a0e17; --card:#121a28; --card2:#0e1522; --line:#22304a;
  --fg:#e8eef7; --dim:#8ca0be; --dim2:#5f7392;
  --blue:#38bdf8; --orange:#fb923c; --green:#34d399; --purple:#a78bfa; --red:#f87171;
  --gold:#fbbf24;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--bg);color:var(--fg);
  font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;
  font-size:14px;line-height:1.5;padding-bottom:76px}
h2{font-size:15px;margin:0 0 10px}
a{color:var(--blue)}

/* --- 上のバー --- */
header{position:sticky;top:0;z-index:20;background:rgba(10,14,23,.94);
  backdrop-filter:blur(8px);border-bottom:1px solid var(--line);padding:10px 12px}
.hrow{display:flex;align-items:center;gap:8px}
.logo{font-weight:800;font-size:15px;letter-spacing:.02em}
.stamp{margin-left:auto;font-size:11px;color:var(--dim2)}
.reload{background:none;border:1px solid var(--line);color:var(--dim);
  border-radius:8px;padding:4px 9px;font-size:11px}

/* --- 絞り込み --- */
.filters{display:flex;gap:6px;overflow-x:auto;padding:8px 12px 0;scrollbar-width:none}
.filters::-webkit-scrollbar{display:none}
select{background:var(--card);color:var(--fg);border:1px solid var(--line);
  border-radius:9px;padding:7px 9px;font-size:12px;max-width:64vw;flex:none}
.chips{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{flex:none;background:var(--card);border:1px solid var(--line);color:var(--dim);
  border-radius:999px;padding:6px 13px;font-size:12px;white-space:nowrap}
.chip.on{background:#0b3a52;border-color:var(--blue);color:#bae6fd;font-weight:700}

main{padding:4px 12px 12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;
  padding:13px;margin-bottom:11px}
.card.blue{border-color:#1d4ed8aa;box-shadow:0 0 0 1px #1d4ed822}
.card.orange{border-color:#c2570caa;box-shadow:0 0 0 1px #c2570c22}
.chead{display:flex;align-items:baseline;gap:7px;margin-bottom:11px}
.chead b{font-size:14px}
.chead .sub{font-size:11px;color:var(--dim2)}
.badge{margin-left:auto;background:var(--card2);border:1px solid var(--line);
  border-radius:9px;padding:4px 9px;font-size:11px;color:var(--dim);text-align:right}
.badge i{font-style:normal;color:var(--fg);font-weight:700}

/* --- 数字カード --- */
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:11px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;
  padding:10px 8px;text-align:center}
.kpi .l{font-size:10px;color:var(--dim2)}
.kpi .v{font-size:17px;font-weight:800;margin-top:3px}
.kpi .v small{font-size:11px;font-weight:600;color:var(--dim)}

/* --- 縦棒グラフ --- */
.bars{display:flex;align-items:flex-end;gap:3px;height:130px;padding-top:16px}
.bar{flex:1;display:flex;flex-direction:column;justify-content:flex-end;
  align-items:center;height:100%;position:relative}
.bar .fill{width:100%;border-radius:5px 5px 2px 2px;min-height:2px;
  background:linear-gradient(180deg,#7dd3fc,#0369a1)}
.bar.top .fill{background:linear-gradient(180deg,#fff,#38bdf8);
  box-shadow:0 0 10px #38bdf877}
.bar.o .fill{background:linear-gradient(180deg,#fdba74,#c2410c)}
.bar.o.top .fill{background:linear-gradient(180deg,#fff,#fb923c);
  box-shadow:0 0 10px #fb923c77}
.bar .n{position:absolute;top:-15px;font-size:9px;color:var(--dim2);white-space:nowrap}
.bar.top .n{color:var(--fg);font-weight:700}
.xaxis{display:flex;gap:3px;margin-top:5px}
.xaxis span{flex:1;text-align:center;font-size:9px;color:var(--dim2)}

/* --- 横棒（ランキング） --- */
.rank{display:flex;flex-direction:column;gap:9px}
.rrow .t{display:flex;align-items:baseline;gap:6px;font-size:12px;margin-bottom:4px}
.rrow .t .nm{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rrow .t .r{margin-left:auto;color:var(--dim);font-size:11px;flex:none}
.rrow .t .r b{color:var(--fg);font-size:13px}
.track{height:7px;background:var(--card2);border-radius:99px;overflow:hidden;display:flex}
.track i{display:block;height:100%}
.seg-s{background:#334966}.seg-m{background:#0284c7}.seg-l{background:var(--gold)}
.legend{display:flex;gap:11px;font-size:10px;color:var(--dim2);margin-top:9px}
.legend i{display:inline-block;width:9px;height:9px;border-radius:3px;
  margin-right:4px;vertical-align:-1px}

/* --- 記録カード --- */
.day{display:flex;align-items:baseline;gap:8px;margin:16px 2px 8px}
.day .d{font-size:15px;font-weight:800}
.day .s{font-size:11px;color:var(--dim2)}
.day .tot{margin-left:auto;font-size:13px;font-weight:800;color:var(--orange)}
.ride{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--green);
  border-radius:11px;padding:10px 12px;margin-bottom:7px}
.ride.opu{border-left-color:var(--purple)}
.ride.warn{border-left-color:var(--red)}
.r1{display:flex;align-items:center;gap:8px}
.r1 .tm{font-variant-numeric:tabular-nums;color:var(--dim);font-size:12px}
.r1 .who{font-size:10px;color:var(--dim2);border:1px solid var(--line);
  border-radius:6px;padding:1px 6px}
.r1 .yen{margin-left:auto;font-size:19px;font-weight:800;color:var(--orange);
  font-variant-numeric:tabular-nums}
.r2{margin-top:6px;font-size:13px;font-weight:600}
.r3{margin-top:3px;font-size:11px;color:var(--dim2)}

/* 乗り場をタップすると Googleマップ が開く。
   青字にすると表が読みにくいので、色は本文のままで 📍 だけを目印にする。
   指で押す場所なので、上下に少し余白を持たせて当たりを広くする。 */
a.mapl{color:inherit;text-decoration:none;display:inline-block;padding:2px 0}
a.mapl .pin{font-size:11px;margin-right:3px;opacity:.75}
a.mapl:active{opacity:.55}
.tag{display:inline-block;font-size:10px;border-radius:6px;padding:1px 7px;margin-left:6px}
.tag.l{background:#442f04;color:var(--gold)}
.tag.m{background:#082f49;color:#7dd3fc}
.tag.s{background:#1e293b;color:var(--dim)}

/* --- 下のタブ --- */
nav{position:fixed;left:0;right:0;bottom:0;z-index:30;display:flex;
  background:rgba(10,14,23,.97);backdrop-filter:blur(10px);
  border-top:1px solid var(--line);padding:7px 0 max(7px,env(safe-area-inset-bottom))}
nav button{flex:1;background:none;border:0;color:var(--dim2);
  font-size:10px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:3px}
nav button .ic{font-size:19px;line-height:1}
nav button.on{color:var(--blue)}
.empty{text-align:center;color:var(--dim2);padding:40px 20px;font-size:13px}
.note{font-size:11px;color:var(--dim2);margin-top:9px}
.err{background:#3f1d1d;border:1px solid #7f1d1d;border-radius:12px;padding:13px;
  color:#fecaca;font-size:13px}

/* --- 合言葉 --- */
.gate{max-width:340px;margin:16vh auto 0;text-align:center;padding:0 20px}
.gate .ic{font-size:40px}
.gate h1{font-size:17px;margin:14px 0 6px}
.gate p{font-size:12px;color:var(--dim2);margin:0 0 18px;line-height:1.7}
.gate input{width:100%;background:var(--card);border:1px solid var(--line);
  color:var(--fg);border-radius:11px;padding:13px;font-size:16px;text-align:center;
  letter-spacing:.12em}
.gate button{width:100%;margin-top:10px;background:var(--blue);border:0;color:#04202e;
  border-radius:11px;padding:13px;font-size:15px;font-weight:800}
.gate .ng{color:#fca5a5;font-size:12px;margin-top:11px;min-height:18px}
</style></head><body>
<!--wbapp-ok-->

<header>
  <div class="hrow">
    <span class="logo">🚕 みんなの記録</span>
    <span class="stamp" id="stamp"></span>
    <button class="reload" onclick="location.reload()">更新</button>
  </div>
</header>

<div class="filters">
  <select id="period" onchange="draw()"></select>
  <select id="member" onchange="draw()"></select>
</div>
<div class="chips" id="dayChips"></div>

<main id="view"></main>

<nav>
  <button id="nav-a" class="on" onclick="go('a')"><span class="ic">📊</span>立ち回り</button>
  <button id="nav-b" onclick="go('b')"><span class="ic">📋</span>記録</button>
  <button id="nav-c" onclick="go('c')"><span class="ic">📍</span>付け待ち</button>
</nav>

<script>
const DATA = /*__DATA__*/null;
let tab = 'a', dayType = '全部';

const yen = n => '¥' + Math.round(n).toLocaleString();
const esc = s => String(s == null ? '' : s)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const WD = ['日','月','火','水','木','金','土'];
const dObj = s => { const p = String(s).split('-'); return new Date(+p[0], +p[1]-1, +p[2]); };
const dLabel = s => { const d = dObj(s);
  return (d.getMonth()+1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')'; };
const band = m => m >= D.longMin ? 'l' : (m > D.shortMax ? 'm' : 's');
const bandName = { l:'ロング', m:'ミドル', s:'ショート' };
const slotLabel = s => (s < 24 ? s : s - 24) + '時';

/* 乗り場名を、タップで Googleマップ が開くリンクにする。
   行き先が分からない乗り場（表に無い・002-Extras.gs が未導入）は、
   今までどおりただの文字で出す。押せないだけで、表示は変わらない。 */
function mapLink(place, cls) {
  const t = esc(place || '（乗り場不明）');
  const u = (D && D.map) ? D.map[place] : '';
  if (!place || !u) return cls ? '<span class="' + cls + '">' + t + '</span>' : t;
  return '<a class="mapl' + (cls ? ' ' + cls : '') + '" href="' + esc(u) +
    '" target="_blank" rel="noopener"><span class="pin">📍</span>' + t + '</a>';
}

/* ---------- 起動 ---------- */
let D = DATA;          // 合言葉で読み直したときは、こちらが入れ替わる

function boot() {
  if (D && D.ok) return start();

  const g = D && D.gate;
  if (g === 'pass')  return askPass();
  if (g === 'deny')  return gateMsg('🚫', '開けません',
    'ログイン中のアカウント：' + esc(D.who || '不明') + '<br>' +
    'このアカウントは許可されていません。<br>別のアカウントで開くか、管理者に連絡してください。');
  if (g === 'setup') return gateMsg('⚠️', '設定が足りません',
    'メールでの制限を効かせるには、Apps Script の<br>' +
    '「デプロイを管理」→ 実行するユーザー を<br>' +
    '<b>ウェブアプリにアクセスしているユーザー</b><br>に変えてください。<br><br>' +
    'かんたんに済ませたい場合は、設定タブの<br><b>ページの合言葉</b>を使ってください。');

  document.getElementById('view').innerHTML =
    '<div class="err">記録を読み込めませんでした。<br>' +
    esc((D && D.error) || '原因不明') + '</div>';
}

/** 上のバーと下のタブを隠して、案内だけ出す */
function gateOnly(html) {
  document.querySelector('header').style.display = 'none';
  document.querySelector('nav').style.display = 'none';
  document.querySelectorAll('.filters, .chips').forEach(function (el) {
    el.style.display = 'none';
  });
  document.getElementById('view').innerHTML = html;
}
function gateMsg(ic, title, body) {
  gateOnly('<div class="gate"><div class="ic">' + ic + '</div><h1>' + title + '</h1>' +
           '<p>' + body + '</p></div>');
}

/** 合言葉を聞く。一度通れば、その端末では覚えておく */
function askPass() {
  gateOnly('<div class="gate"><div class="ic">🔒</div>' +
    '<h1>みんなの記録</h1>' +
    '<p>合言葉を入れてください。<br>一度入れれば、この端末では次から聞きません。</p>' +
    '<input id="pw" type="password" inputmode="text" autocomplete="off" placeholder="合言葉">' +
    '<button id="go">開く</button><div class="ng" id="ng"></div></div>');

  const box = document.getElementById('pw');
  const btn = document.getElementById('go');
  const send = function () {
    const v = (box.value || '').trim();
    if (!v) return;
    btn.disabled = true; btn.textContent = '確認中…';
    document.getElementById('ng').textContent = '';
    tryPass(v, false);
  };
  btn.onclick = send;
  box.onkeydown = function (ev) { if (ev.key === 'Enter') send(); };

  // 前に通った合言葉があれば、黙って試す
  let saved = '';
  try { saved = localStorage.getItem('wbpass') || ''; } catch (e) {}
  if (saved) { btn.disabled = true; btn.textContent = '確認中…'; tryPass(saved, true); }
  else { try { box.focus(); } catch (e) {} }
}

function tryPass(code, quiet) {
  google.script.run
    .withSuccessHandler(function (txt) {
      let r = null;
      try { r = JSON.parse(txt); } catch (e) {}
      if (r && r.ok) {
        try { localStorage.setItem('wbpass', code); } catch (e) {}
        D = r;
        document.querySelector('header').style.display = '';
        document.querySelector('nav').style.display = '';
        document.querySelectorAll('.filters, .chips').forEach(function (el) {
          el.style.display = '';
        });
        start();
        return;
      }
      // 合わなかった。覚えていたものが古いだけなら、消してもう一度聞く
      try { localStorage.removeItem('wbpass'); } catch (e) {}
      if (quiet) { askPass(); return; }
      const b = document.getElementById('go');
      if (b) { b.disabled = false; b.textContent = '開く'; }
      const ng = document.getElementById('ng');
      if (ng) ng.textContent = (r && r.error) || '開けませんでした';
    })
    .withFailureHandler(function (err) {
      const b = document.getElementById('go');
      if (b) { b.disabled = false; b.textContent = '開く'; }
      const ng = document.getElementById('ng');
      if (ng) ng.textContent = '通信できませんでした：' + (err && err.message ? err.message : err);
    })
    .wbFetch(code, false);
}

/* ---------- 中身を組み立てる ---------- */
function start() {
  document.getElementById('stamp').textContent = D.updated;

  const ps = document.getElementById('period');
  ps.innerHTML = D.periods.map((p, i) =>
    '<option value="' + i + '">' + esc(p.label) + '</option>').join('');

  document.getElementById('member').innerHTML =
    '<option value="">全員</option>' +
    D.members.map(m => '<option value="' + esc(m) + '">' + esc(m) + '</option>').join('');

  document.getElementById('dayChips').innerHTML =
    ['全部','平日','金曜','土曜','日祝'].map(d =>
      '<button class="chip' + (d === '全部' ? ' on' : '') + '" data-d="' + d +
      '" onclick="setDay(this)">' + d + '</button>').join('');

  draw();
}
function setDay(el) {
  dayType = el.dataset.d;
  document.querySelectorAll('#dayChips .chip')
    .forEach(c => c.classList.toggle('on', c === el));
  draw();
}
function go(t) {
  tab = t;
  ['a','b','c'].forEach(k =>
    document.getElementById('nav-' + k).classList.toggle('on', k === t));
  document.getElementById('member').style.display = '';
  document.getElementById('dayChips').style.display = (t === 'b') ? 'none' : '';
  window.scrollTo(0, 0);
  draw();
}

/* ---------- 絞り込み ---------- */
function pick() {
  const p = D.periods[+document.getElementById('period').value] || D.periods[0];
  const mem = document.getElementById('member').value;
  const f = r => r.d >= p.from && r.d <= p.to
    && (tab === 'b' || dayType === '全部' || r.y === dayType);
  const own = D.own.filter(r => f(r) && (!mem || r.w === mem));
  const opu = D.opu.filter(f);
  return { p: p, own: own, opu: opu, mem: mem };
}

/* ---------- 描く ---------- */
function draw() {
  const s = pick();
  const v = document.getElementById('view');
  v.innerHTML = tab === 'a' ? viewA(s) : tab === 'b' ? viewB(s) : viewC(s);
}

/* ===== ① 立ち回り ===== */
function viewA(s) {
  const rows = s.own;
  if (!rows.length) return empty('この期間の記録がありません');

  const sum = rows.reduce((a, r) => a + r.m, 0);
  const longN = rows.filter(r => band(r.m) === 'l').length;
  const H = [];

  H.push('<div class="kpis">' +
    kpi('件数', rows.length + '<small>件</small>') +
    kpi('平均売上', yen(sum / rows.length)) +
    kpi('ロング率', Math.round(longN / rows.length * 100) + '<small>%</small>') +
    '</div>');

  // 時間帯別（17時〜翌5時）
  const slots = [];
  for (let x = 17; x <= 29; x++) slots.push(x);
  H.push(barCard('⏰ 時間帯別 平均売上', '1時間ごと', slots.map(x => {
    const g = rows.filter(r => r.s === x);
    return { k: slotLabel(x), n: g.length,
             v: g.length ? g.reduce((a, r) => a + r.m, 0) / g.length : 0 };
  }), false));

  // 曜日区分別
  H.push(barCard('📅 曜日区分別 平均売上', '1回あたり',
    ['平日','金曜','土曜','日祝'].map(t => {
      const g = s.own.filter(r => r.y === t);   // ここは区分の比較なので絞らない
      return { k: t, n: g.length,
               v: g.length ? g.reduce((a, r) => a + r.m, 0) / g.length : 0 };
    }), true));

  H.push(placeCard('📍 乗り場（自社）', rows, '付け待ち回数の多い順。3件以上のみ'));

  // ロングマップ（オプチャ込み・件数）
  const map = s.own.concat(s.opu).filter(r => band(r.m) === 'l');
  H.push(longMapCard(map, s.opu.length));

  return H.join('');
}

function kpi(l, v) {
  return '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div></div>';
}
function empty(t) { return '<div class="empty">' + esc(t) + '</div>'; }

function barCard(title, sub, items, orange) {
  const max = Math.max.apply(null, items.map(i => i.v).concat([1]));
  const best = items.reduce((a, b) => b.v > a.v ? b : a, items[0]);
  const bars = items.map(i =>
    '<div class="bar' + (orange ? ' o' : '') + (i === best && i.v > 0 ? ' top' : '') + '">' +
      (i.v > 0 ? '<span class="n">' + Math.round(i.v / 100) / 10 + '千</span>' : '') +
      '<span class="fill" style="height:' + (i.v / max * 100) + '%"></span></div>').join('');
  const xs = items.map(i => '<span>' + esc(i.k) + '</span>').join('');
  return '<div class="card ' + (orange ? 'orange' : 'blue') + '">' +
    '<div class="chead"><b>' + title + '</b><span class="sub">' + sub + '</span>' +
    '<span class="badge">最高：' + esc(best.k) + '<br><i>' + yen(best.v) + '</i></span></div>' +
    '<div class="bars">' + bars + '</div><div class="xaxis">' + xs + '</div>' +
    '<div class="note">棒の上は平均売上（千円）。' +
      items.map(i => i.n).reduce((a, b) => a + b, 0) + '件ぶん</div></div>';
}

function placeCard(title, rows, sub) {
  const by = {};
  rows.forEach(r => {
    const p = r.p || '（不明）';
    (by[p] = by[p] || []).push(r);
  });
  let list = Object.keys(by).map(p => {
    const g = by[p];
    const sum = g.reduce((a, r) => a + r.m, 0);
    const c = { s:0, m:0, l:0 };
    g.forEach(r => c[band(r.m)]++);
    const waits = g.filter(r => r.wt != null).map(r => r.wt);
    const w = waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null;
    return { p: p, n: g.length, avg: sum / g.length, c: c, w: w };
  /* ★並べるのは「付け待ち回数の多い順」です（ご指示・2026/11/16
         「ランキングは、ストレスの発端となるため除外とします
           ランキングをつけるにしても、決して売上ランキングではなく
           付け待ち回数ランキング(期間分けも)などにしてほしいです」）。
       平均売上の順に並べると、それも売上ランキングになります。 */
  }).filter(x => x.n >= 3).sort((a, b) => b.n - a.n || b.avg - a.avg).slice(0, 12);

  if (!list.length) return '<div class="card"><div class="chead"><b>' + title +
    '</b></div>' + empty('3件以上ある乗り場がまだありません') + '</div>';

  const rowsHtml = list.map(x =>
    '<div class="rrow"><div class="t">' + mapLink(x.p, 'nm') +
    '<span class="r">' + x.n + '件' + (x.w != null ? ' / 待' + Math.round(x.w) + '分' : '') +
    ' <b>' + yen(x.avg) + '</b></span></div>' +
    '<div class="track">' +
      seg(x.c.s, x.n, 's') + seg(x.c.m, x.n, 'm') + seg(x.c.l, x.n, 'l') +
    '</div></div>').join('');

  return '<div class="card"><div class="chead"><b>' + title + '</b>' +
    '<span class="sub">' + sub + '</span></div>' +
    '<div class="rank">' + rowsHtml + '</div>' +
    '<div class="legend">' +
      '<span><i class="seg-s"></i>ショート</span>' +
      '<span><i class="seg-m"></i>ミドル</span>' +
      '<span><i class="seg-l"></i>ロング</span></div></div>';
}
function seg(n, tot, cls) {
  return n ? '<i class="seg-' + cls + '" style="width:' + (n / tot * 100) + '%"></i>' : '';
}

function longMapCard(rows, opuTotal) {
  if (!rows.length) return '<div class="card orange"><div class="chead">' +
    '<b>🗺 ロングマップ</b><span class="sub">オプチャ込み</span></div>' +
    empty('この期間のロングがありません') + '</div>';

  const by = {};
  rows.forEach(r => {
    const p = r.p || '（不明）';
    by[p] = by[p] || { n: 0, o: 0, sum: 0 };
    by[p].n++; by[p].sum += r.m;
    if (r.w === 'ｵﾌﾟﾁｬ') by[p].o++;
  });
  const list = Object.keys(by).map(p => ({ p: p, ...by[p] }))
    .sort((a, b) => b.n - a.n).slice(0, 15);
  const max = list[0].n;

  const html = list.map(x =>
    '<div class="rrow"><div class="t"><span class="nm">' + esc(x.p) + '</span>' +
    '<span class="r">' + (x.o ? 'ｵﾌﾟﾁｬ' + x.o + ' / ' : '') + '平均' +
    yen(x.sum / x.n) + ' <b>' + x.n + '件</b></span></div>' +
    '<div class="track"><i class="seg-l" style="width:' + (x.n / max * 100) + '%"></i>' +
    '</div></div>').join('');

  return '<div class="card orange"><div class="chead"><b>🗺 ロングマップ</b>' +
    '<span class="sub">￥' + D.longMin.toLocaleString() + '以上・オプチャ込み</span>' +
    '<span class="badge">ロング<br><i>' + rows.length + '件</i></span></div>' +
    '<div class="rank">' + html + '</div>' +
    '<div class="note">オプチャ情報 ' + opuTotal + '件を含めた件数分布です。' +
    '自社の平均売上には入れていません。</div></div>';
}

/* ===== ② 記録 ===== */
function viewB(s) {
  const rows = s.own.concat(s.opu).slice().sort((a, b) =>
    a.d === b.d ? rank(b.t) - rank(a.t) : (a.d < b.d ? 1 : -1));
  if (!rows.length) return empty('この期間の記録がありません');

  const H = [];
  let cur = '';
  let dayRows = [];
  const flush = () => {
    if (!dayRows.length) return;
    const tot = dayRows.filter(r => r.w !== 'ｵﾌﾟﾁｬ').reduce((a, r) => a + r.m, 0);
    H.push('<div class="day"><span class="d">' + dLabel(cur) + '</span>' +
      '<span class="s">' + dayRows.length + '件</span>' +
      (tot ? '<span class="tot">' + yen(tot) + '</span>' : '') + '</div>');
    H.push(dayRows.map(rideCard).join(''));
    dayRows = [];
  };
  rows.forEach(r => { if (r.d !== cur) { flush(); cur = r.d; } dayRows.push(r); });
  flush();
  return H.join('');
}
function rank(t) { const p = t.split(':'); let h = +p[0]; if (h < 17) h += 24;
  return h * 60 + (+p[1]); }

function rideCard(r) {
  const b = band(r.m);
  const opu = r.w === 'ｵﾌﾟﾁｬ';
  const warn = r.k === '⚠️';
  return '<div class="ride' + (opu ? ' opu' : '') + (warn ? ' warn' : '') + '">' +
    '<div class="r1"><span class="tm">' + esc(r.t) + '</span>' +
    '<span class="who">' + esc(r.w) + '</span>' +
    (r.wt != null ? '<span class="who">待' + r.wt + '分</span>' : '') +
    '<span class="yen">' + yen(r.m) + '</span></div>' +
    '<div class="r2">' + mapLink(r.p) +
    '<span class="tag ' + b + '">' + bandName[b] + '</span></div>' +
    (r.o ? '<div class="r3">' + esc(r.o) + '</div>' : '') + '</div>';
}

/* ===== ③ 付け待ち回数 =====
 *
 *  ★まーく様のご指示（2026/11/16）
 *    「ランキングは、ストレスの発端となるため除外とします
 *      ランキングをつけるにしても、決して売上ランキングではなく
 *      付け待ち回数ランキング(期間分けも)などにしてほしいです」
 *
 *  ★人と人の売上を並べる画面は、まるごと やめました。
 *    （前は「ロングランキング」「中身くらべ」を出していました）
 *  ★いま出しているのは、**乗り場ごとの付け待ち回数**だけです。
 *    期間は、画面のいちばん上のえらびで切り替えられます。
 */
function viewC(s) {
  const rows = D.own.filter(r => r.d >= s.p.from && r.d <= s.p.to
    && (dayType === '全部' || r.y === dayType));
  if (!rows.length) return empty('この期間の記録がありません');

  /* 乗り場ごとに、付け待ちをした回数を数えます */
  const by = {};
  rows.forEach(r => { const p = r.p || '（不明）'; by[p] = (by[p] || 0) + 1; });
  const list = Object.keys(by).map(p => ({ p: p, n: by[p] }))
    .sort((a, b) => b.n - a.n || (a.p < b.p ? -1 : 1));
  const top = list.length ? list[0].n : 1;

  const H = ['<div class="kpis">' +
    kpi('付け待ち回数', rows.length + '<small>回</small>') +
    kpi('乗り場の数', list.length + '<small>か所</small>') +
    kpi('一番 多い所', '<small>' + esc(list.length ? list[0].p : '—') + '</small>') +
    '</div>'];

  H.push('<div class="card"><div class="chead"><b>📍 付け待ち回数</b>' +
    '<span class="sub">' + esc(dLabel(s.p.from)) + '〜' + esc(dLabel(s.p.to)) + '</span></div>' +
    '<div class="rank">' + list.map((x, i) =>
      '<div class="rrow"><div class="t"><span class="nm">' +
      (i + 1) + '. ' + esc(x.p) + '</span>' +
      '<span class="r"><b>' + x.n + '回</b></span></div>' +
      '<div class="track"><i class="seg-m" style="width:' +
      (x.n / top * 100) + '%"></i></div></div>').join('') + '</div>' +
    '<div class="note">付け待ちをした回数の順です。売上の順ではありません。' +
    '期間は、上のえらびで切り替えられます。</div></div>');

  /* 時間帯ごとの付け待ち回数（どの時間に多く付けているか） */
  const slots = [];
  for (let x = 17; x <= 29; x++) slots.push(x);
  const hs = slots.map(x => ({ k: slotLabel(x), n: rows.filter(r => r.s === x).length }));
  const hmax = Math.max.apply(null, hs.map(h => h.n).concat([1]));
  H.push('<div class="card blue"><div class="chead"><b>⏰ 時間帯べつ</b>' +
    '<span class="sub">付け待ち回数</span></div>' +
    '<div class="bars">' + hs.map(h =>
      '<div class="bar' + (h.n === hmax && h.n > 0 ? ' top' : '') + '">' +
      (h.n > 0 ? '<span class="n">' + h.n + '</span>' : '') +
      '<span class="fill" style="height:' + (h.n / hmax * 100) + '%"></span></div>').join('') +
    '</div><div class="xaxis">' + hs.map(h => '<span>' + esc(h.k) + '</span>').join('') +
    '</div><div class="note">棒の上は回数です。</div></div>');

  return H.join('');
}

boot();
</script></body></html>
`;
