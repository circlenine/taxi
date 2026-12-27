// 大阪の公表済み規制予定（抜粋）。事故や解除を検出するライブ情報とは分ける。
(() => {
  'use strict';
  const HOUR = 3600000;
  const at = value => Date.parse(value + '+09:00');
  const label = t => new Date(t + 9 * HOUR).toISOString().slice(5, 16).replace('-', '/').replace('T', ' ');
  const city = number => 'https://www.city.osaka.lg.jp/kensetsu/page/' + number + '.html';
  const plans = [];
  function add(from, until, title, detail, url, start = label(from), end = label(until)){
    plans.push({from, until, row:Object.freeze({title, detail, url, start, end})});
  }

  // 大阪市建設局。夜ごとに独立した期間とし、作業のない昼間や休工日は除く。
  for (const night of ['2026-12-25','2026-12-26','2026-12-28',
                       '2027-01-06','2027-01-07','2027-01-08','2027-01-09']) {
    const from = at(night + 'T22:00');
    add(from, from + 8 * HOUR, '新御堂筋 北行き',
        '淀川区の高架上で夜間の車線規制。天候や工事の進み具合で変更あり。', city('0000678704'));
  }
  add(at('2026-12-31T00:00'), at('2027-01-04T00:00'), '住吉大社 駐車場閉鎖',
      '初詣の交通規制に伴い、神社の駐車場を閉鎖。日付は駐車場の閉鎖期間。',
      'https://sumiyoshitaisha.net/newyear/', '12/31', '01/03');
  add(at('2027-01-31T11:20'), at('2027-01-31T15:40'), '大阪国際女子・ハーフマラソン',
      '長居・大阪城周辺などで通行や駐停車を規制。時刻は目安で、区間により異なります。',
      'https://www.osaka-marathon.jp/wp-content/uploads/2027_kisei_jp.pdf');
  add(at('2027-02-28T07:15'), at('2027-02-28T16:35'), '大阪マラソン',
      '大阪市内のコースで通行や横断を規制。時刻は目安で、区間により異なります。',
      'https://www.pref.osaka.lg.jp/hodo/fumin/o070110/prs_51210.html');

  // 日付のみの終了日はその日を含む。月下旬の予定には架空の解除日を表示しない。
  add(at('2022-09-15T22:00'), at('2030-04-01T00:00'), '端建蔵橋 通行止め',
      '橋の架け替えで北区中之島6丁目と西区川口2丁目の間を通行止め。迂回路は新なにわ筋やあみだ池筋。',
      city('0000570101'), '2022/09/15 22:00', '2030/03/31');
  add(at('2023-06-05T00:00'), at('2030-10-01T00:00'), '十三バイパス 北行き',
      '大淀IC（仮称）の整備で、西側の1車線を終日規制。4車線から3車線に減少。',
      city('0000599974'), '2023/06/05', '2030年9月下旬（予定）');

  function active(now = Date.now()){
    return plans.filter(p => p.from <= now && now < p.until)
      .sort((a,b) => a.until - b.until).map(p => p.row);
  }
  const horizon = 48 * HOUR;
  function upcoming(now = Date.now()){
    return plans.filter(p => p.from > now && p.from - now <= horizon)
      .sort((a,b) => a.from - b.from).map(p => p.row);
  }
  const links = [
    {title:'日本道路交通情報センター', url:'https://www.jartic.or.jp/'},
    {title:'阪神高速 交通情報', url:'https://www.hanshin-exp.co.jp/drivers/douro/'}
  ];
  window.TNRoad51 = {active, upcoming, links, asOf:'2026/12/27'};

  // Refresh stale tabs on return, and otherwise wake only at a schedule boundary.
  const times = [...new Set(plans.flatMap(p => [p.from - horizon, p.from, p.until]))].sort((a,b) => a-b);
  let timer, previous;
  function refresh(){
    clearTimeout(timer);
    if (document.hidden) return;
    const now = Date.now(), next = times.find(t => t > now);
    if (next) timer = setTimeout(refresh, Math.min(next - now, 24 * HOUR));
    const key = JSON.stringify([active(now), upcoming(now)]);
    if (key === previous) return;
    previous = key;
    window.dispatchEvent(new Event('tn-road51'));
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();
})();
