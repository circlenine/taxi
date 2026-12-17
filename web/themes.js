/* Consistent trophy labels. All progress comes from the existing personal ledger.
   No writes to rides, trophies, account profiles or group announcements. */
(() => {
  'use strict';
  if (typeof paneTro !== 'function' || typeof paneSet !== 'function' ||
      typeof TRO_LIST === 'undefined' || document.documentElement.dataset.tnTrophyLabels) return;
  document.documentElement.dataset.tnTrophyLabels = '1';
  const number = value => Number(value).toLocaleString('ja-JP');
  const money = value => value % 10000 === 0 ? number(value / 10000) + '万円' : number(value) + '円';
  const special = {
    bigall:'乗車エリア 5地域',cat8:'乗り場の中分類 8種',
    h26:'翌2時台の乗車 1本',h27:'翌3時台の乗車 1本',
    hall:'18時〜翌3時台を全制覇',hn10:'乗車時間帯 10区分',wall:'営業曜日 4区分制覇',
    wsat:'土曜日の記録 20本',wfri:'金・祝前日の記録 20本',wwd:'平日の記録 50本',
    mall:'GO・Uber・途中乗り 各1本',tall:'バラシ・関空・チケット 各1本'
  };
  const criteria = {
    hall:'18時台から翌3時台までの各時間帯に1本以上記録する。別の営業日の記録も対象。',
    hn10:'発車時刻を1時間ごとに分け、10種類の時間帯に記録する。',
    wall:'平日、金・祝前日、土曜日、日・祝日の全区分で記録する。',
    bigall:'異なる5つのエリアで乗車を記録する。',
    cat8:'乗り場の中分類が異なる8種類の乗車を記録する。'
  };
  const wording = {
    n:n=>'累計記録 '+n+'本',dayn:n=>'1営業日の記録 '+n+'本',
    d:n=>'1営業日の売上 '+money(n),s:n=>'累計売上 '+money(n),mo:n=>'月間売上 '+money(n),
    avg:n=>'平均運賃 '+money(n)+'以上',L:n=>'1万円以上の乗車 '+n+'本',
    M:n=>'1回の運賃 '+money(n)+'以上',dL:n=>'1営業日に1万円以上 '+n+'本',
    md:n=>'5千円以上・1万円未満 '+n+'本',sh:n=>'5千円未満 '+n+'本',
    p:n=>'乗り場 '+n+'か所',pt:n=>'同じ乗り場で '+n+'本',big:n=>'乗車エリア '+n+'地域',
    lt:n=>'深夜0時以降 '+n+'本',dn:n=>'記録日数 '+n+'営業日',
    mn:n=>'記録した月 計'+n+'か月',sp:n=>'初回〜最新記録 '+n+'日間',
    mgo:n=>'GOの乗車 '+n+'本',mub:n=>'Uberの乗車 '+n+'本',mna:n=>'途中乗り '+n+'本',
    tbara:n=>'バラシの記録 '+n+'本',tkix:n=>'関空の記録 '+n+'本',ttic:n=>'チケット利用 '+n+'本',
    w0_:n=>'待ち5分以内 '+n+'回',wl:n=>'待ち60分以上 '+n+'回',
    note:n=>'メモの記入 '+n+'回',wait:n=>'待ち時間の記入 '+n+'回',full:n=>'5項目の記入 '+n+'本'
  };
  for (const item of TRO_LIST) {
    const family = item.k.replace(/\d+$/,'');
    const format = wording[family];
    const title = special[item.k] || (format && format(item.need));
    if (!title) continue;
    item.n = title;
    const n = number(item.need);
    item.d = criteria[item.k] || ({
      avg:'運賃の記録が20本以上あり、その平均が'+money(item.need)+'以上になる。',
      md:'運賃が5,000円以上10,000円未満の乗車を'+n+'本記録する。',
      full:'乗り場・発車時刻・運賃・待ち時間・メモの全項目を'+n+'本分記入する。',
      lt:'日付をまたいだ深夜0時以降の乗車を'+n+'本記録する。',
      mn:'記録のある月が通算'+n+'か月に達する。連続していなくても対象。',
      sp:'初回から最新の記録まで、両日を含めて'+n+'日以上にわたる。',
      L:'運賃が1万円以上の乗車を累計'+n+'本記録する。',
      dL:'同じ営業日に運賃が1万円以上の乗車を'+n+'本記録する。',
      pt:'同じ乗り場での乗車を累計'+n+'本記録する。',
      note:'「他」欄にメモを'+n+'回記入する。',
      wait:'待ち時間を'+n+'回記録する。0分も対象。',
      n:'乗務記録を累計'+n+'本登録する。',
      p:'異なる'+n+'か所の乗り場で乗車を記録する。',
      mo:'同じ暦月の記録で売上が'+money(item.need)+'以上になる。'
    })[family] || item.d.replace(/ +/g,' ').replace(/ (記録|入|書|を|それぞれ)/g,'$1');
  }
  if (typeof TRO_GINFO !== 'undefined') Object.assign(TRO_GINFO,{
    本数:'登録した記録の累計と、1営業日当たりの最多記録数を集計します。',
    売上:'運賃が分かる記録から、営業日別・暦月別・累計の売上と平均運賃を計算します。',
    ロング:'運賃1万円以上の乗車を集計します。',
    ミドル:'運賃5千円未満と、5千円以上1万円未満を分けて集計します。',
    乗り場:'乗り場の数、同じ乗り場での記録数、エリア・中分類の種類を集計します。',
    時間:'発車時刻を1時間単位で集計します。深夜0時以降は前の営業日の続きとして扱います。',
    曜日:'営業日を平日、金・祝前日、土曜日、日・祝日の4区分で集計します。',
    日数:'記録のある営業日・月の数と、初回から最新の記録までの日数を集計します。',
    特定:'バラシと関空はメモまたは乗り場、チケットはメモの「チケ」を数えます。',
    ていねい:'メモ・待ち時間を入力した回数と、5項目を記入した記録数を集計します。'
  });
  if (typeof TRO_SORTS !== 'undefined') for (const item of TRO_SORTS) {
    item.n = ({g:'項目別',r:'レア度順',o:'獲得済み順'})[item.k] || item.n;
  }

  if (typeof LEADS !== 'undefined' && LEADS.tro) Object.assign(LEADS.tro, {
    w:['トロフィーの獲得条件とレベル','手に入れたトロフィーをガレージで車に飾れます。'],
    m:'絞り込みに関係なく、全期間の本人の記録を集計します。',
    c:'トロフィーを3個獲得するごとに1レベル上がり、100ptを獲得します。',
    n:'ガレージの利用開始後に追加された本人の乗車記録1件につき100pt。ガチャ1回分です。',
    f:['Lv＝1＋トロフィーの獲得数÷3（小数点以下切り捨て）','一度到達したレベルの報酬は再度付与されません。']
  });
  const garage = '<button class="tnWorkshop" type="button" data-tn-workshop="trophy" aria-haspopup="dialog">ガレージでトロフィーを飾る <span aria-hidden="true">›</span></button>';
  const previousTro = paneTro, previousSet = paneSet;
  paneTro = function () {
    return previousTro.apply(this,arguments).replace('つぎの段まで あと ','次のレベルまであと').replace('</b> つ','</b>個')
      .replace('そろった</i>','獲得済み</i>').replace('ぜんぶで ','獲得率 ')
      .replace('もう少しで届くもの','もうすぐ獲得')
      .replace(/(<div class="trolvsub">獲得率 [^<]+<\/div>)/,'$1'+garage);
  };
  paneSet = function () {
    return previousSet.apply(this,arguments)
      .replace('<h2>設定</h2>','$&'+garage.replace('="trophy"','="car"').replace('ガレージでトロフィーを飾る','ガレージ・ナンバー変更'))
      .replace('走行中のハプニング','フリーモードのハプニング')
      .replace('走行シーンに隕石や落雷など、架空の出来事が時々起こります。','停車中に再生すると、時々ハプニングが起こります。自動再生はせず、1回約2分で終了します。');
  };
})();
