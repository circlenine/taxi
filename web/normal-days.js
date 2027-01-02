// TaxiNote 通常日平均用。乗務日の YYYY-MM-DD をそのまま使う（時刻や端末の時差で日付をずらさない）。
(function () {
  'use strict';

  // 公表済みの祝日・休日と大阪の主な行事。翌年分は公表後に追記する。
  const sources = Object.freeze({
    '内閣府 国民の祝日・休日': 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html',
    '国立天文台 暦要項 2024': 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2024/rekiyou241.html',
    '国立天文台 暦要項 2025': 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2025/rekiyou251.html',
    '今宮戎神社 十日戎': 'https://www.imamiya-ebisu.jp/archives/4301',
    '大阪観光局 愛染まつり': 'https://osaka-info.jp/spot/shomanin/',
    '大阪観光局 生玉夏祭': 'https://osaka-info.jp/spot/ikutamajinjya/',
    '大阪天満宮 天神祭': 'https://osakatemmangu.or.jp/saijireki/tjm',
    '住吉大社 住吉祭': 'https://sumiyoshitaisha.net/events/special.html',
    '住吉大社宿院頓宮 渡御祭・頓宮祭': 'https://shukuin-tongu.com/event/',
    '住吉祭 2024': 'https://shukuin-tongu.com/tongusai_20240801/',
    '住吉祭 2025': 'https://shukuin-tongu.com/togyo_20250727/',
    '住吉祭 2026': 'https://sumiyoshitaisha.net/news/detail.php?seq=149',
    '大阪国際女子マラソン': 'https://www.osaka-marathon.jp/results/',
    '大阪マラソン 2024': 'https://www.osaka-marathon.com/2024/news/img/declaration0528.pdf',
    '大阪マラソン 2025': 'https://www.city.osaka.lg.jp/seisakukikakushitsu/page/0000623291.html',
    '大阪マラソン 2026': 'https://www.pref.osaka.lg.jp/hodo/fumin/o070110/prs_51132.html',
    '大阪マラソン 2027': 'https://www.pref.osaka.lg.jp/hodo/fumin/o070110/prs_51210.html',
    'なにわ淀川花火大会 2024': 'https://www.yodohanabi.com/2692.html',
    'なにわ淀川花火大会 2025': 'https://www.yodohanabi.com/2871.html',
    'なにわ淀川花火大会 2026': 'https://www.yodohanabi.com/3118.html',
    'なにわ淀川花火大会 2027': 'https://www.yodohanabi.com/3270.html',
    '御堂筋ランウェイ 2024': 'https://www.pref.osaka.lg.jp/o070080/miryokuzukuri/autumnparty/autumnparty_10kouhou2024.html',
    '御堂筋ランウェイ 2025': 'https://www.pref.osaka.lg.jp/hodo/fumin/o070080/prs_51181.html',
    '御堂筋ランウェイ 2026': 'https://www.pref.osaka.lg.jp/hodo/fumin/o070080/prs_51249.html',
    '大阪オートメッセ 2024': 'https://www.automesse.jp/pdf/24_oam_press_v5.pdf',
    '大阪オートメッセ 2025': 'https://www.automesse.jp/pdf/automesse2025_houkokusyo.pdf',
    '大阪オートメッセ 2026': 'https://www.automesse.jp/2026/about/',
    '大阪オートメッセ 2027': 'https://www.automesse.jp/about/',
    '大阪モーターショー 2025': 'https://www.tv-osaka.co.jp/event/osaka-motorshow/outline.php',
    '大阪・関西万博': 'https://www.expo2025.or.jp/overview/'
  });

  const holidays = new Map();
  const events = new Map();
  function addEvent(date, name) {
    if (!events.has(date)) events.set(date, new Set());
    events.get(date).add(name);
  }
  const fixed = {
    '01-01': '元日', '02-11': '建国記念の日', '02-23': '天皇誕生日', '04-29': '昭和の日',
    '05-03': '憲法記念日', '05-04': 'みどりの日', '05-05': 'こどもの日',
    '08-11': '山の日', '11-03': '文化の日', '11-23': '勤労感謝の日'
  };
  const moving = {
    2024: {
      '01-08': '成人の日', '02-12': '振替休日', '03-20': '春分の日', '05-06': '振替休日',
      '07-15': '海の日', '08-12': '振替休日', '09-16': '敬老の日', '09-22': '秋分の日',
      '09-23': '振替休日', '10-14': 'スポーツの日', '11-04': '振替休日'
    },
    2025: {
      '01-13': '成人の日', '02-24': '振替休日', '03-20': '春分の日', '05-06': '振替休日',
      '07-21': '海の日', '09-15': '敬老の日', '09-23': '秋分の日', '10-13': 'スポーツの日',
      '11-24': '振替休日'
    },
    2026: {
      '01-12': '成人の日', '03-20': '春分の日', '05-06': '振替休日', '07-20': '海の日',
      '09-21': '敬老の日', '09-22': '国民の休日', '09-23': '秋分の日', '10-12': 'スポーツの日'
    },
    2027: {
      '01-11': '成人の日', '03-21': '春分の日', '03-22': '振替休日', '07-19': '海の日',
      '09-20': '敬老の日', '09-23': '秋分の日', '10-11': 'スポーツの日'
    }
  };
  const annualEvents = {
    '十日戎': ['01-09', '01-10', '01-11'],
    '愛染まつり': ['06-30', '07-01', '07-02'],
    '生國魂祭（生玉夏祭）': ['07-11', '07-12'],
    '天神祭（宵宮）': ['07-24'],
    '天神祭（本宮）': ['07-25'],
    '住吉祭（夏越祓神事）': ['07-31'],
    '住吉祭（頓宮祭）': ['08-01']
  };
  for (const [year, dates] of Object.entries(moving)) {
    for (const [md, name] of Object.entries({ ...fixed, ...dates })) {
      holidays.set(year + '-' + md, name);
    }
    for (const [name, days] of Object.entries(annualEvents)) {
      for (const md of days) addEvent(year + '-' + md, name);
    }
  }
  const announced = {
    '大阪国際女子マラソン': ['2024-01-28', '2025-01-26', '2026-01-25', '2027-01-31'],
    '大阪マラソン': ['2024-02-25', '2025-02-24', '2026-02-22', '2027-02-28'],
    'なにわ淀川花火大会': ['2024-08-03', '2025-10-18', '2026-10-17', '2027-10-16'],
    // 宿院頓宮の年中行事では、2025年から7月最終日曜日。2027年は天神祭と同日。
    '住吉祭（神輿渡御）': ['2024-08-01', '2025-07-27', '2026-07-26', '2027-07-25'],
    '御堂筋ランウェイ': ['2024-11-03', '2025-11-03', '2026-11-23'],
    '大阪オートメッセ': [
      '2024-02-10', '2024-02-11', '2024-02-12', '2025-02-07', '2025-02-08', '2025-02-09',
      '2026-02-13', '2026-02-14', '2026-02-15', '2027-02-12', '2027-02-13', '2027-02-14'
    ],
    '大阪モーターショー': ['2025-12-05', '2025-12-06', '2025-12-07'],
    '大阪・関西万博（初日）': ['2025-04-13'],
    '大阪・関西万博（最終日）': ['2025-10-13']
  };
  for (const [name, dates] of Object.entries(announced)) {
    for (const date of dates) addEvent(date, name);
  }

  // 集計上の目安。期間は両端を含み、年をまたぐ場合も毎年適用する。
  const yearTurn = { name: '年末年始', start: '12-29', end: '01-03' };
  const defaults = [
    yearTurn,
    { name: 'ゴールデンウィーク', start: '04-29', end: '05-05' },
    { name: 'お盆', start: '08-13', end: '08-16' },
    { name: 'ハロウィン', start: '10-31', end: '10-31', night: true },
    { name: 'クリスマス', start: '12-24', end: '12-25', night: true }
  ];
  let periods = defaults;
  let nightShift = true;
  let overrides = new Map();
  // 乗務明細や予測で同日の判定が繰り返される。保存するのは手動設定を適用する前の理由のみ。
  const baseCache = new Map();

  function validDate(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const day = new Date(date + 'T00:00:00Z');
    return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === date;
  }

  // 収録年の範囲。範囲外でも目安の期間と手動設定は有効。
  function covered(date) {
    return validDate(date) && Object.prototype.hasOwnProperty.call(moving, date.slice(0, 4));
  }

  // setPeriods([]) で目安の期間を無効化。引数なしで初期設定に戻す。
  function setPeriods(next = defaults) {
    periods = next.map(({ name, start, end }) => {
      const preset = defaults.find(p => p.name === name);
      if (!preset || typeof start !== 'string' ||
          typeof end !== 'string' || !validDate('2000-' + start) ||
          !validDate('2000-' + end)) throw new TypeError('期間の名称または日付が不正です');
      return { ...preset, start, end };
    });
    baseCache.clear();
  }

  function setNightShift(enabled) {
    nightShift = Boolean(enabled);
    baseCache.clear();
  }

  // 保存は呼び出し元で行う。アカウント切替時には新しい設定で全件を置換し、ログアウト時は空にする。
  function setOverrides(next) {
    overrides = new Map(Object.entries(next || {}).filter(([date, value]) =>
      validDate(date) && (value === 'special' || value === 'regular')
    ));
  }

  function baseReason(date) {
    if (baseCache.has(date)) return baseCache.get(date);
    if (!validDate(date)) return '';
    const labels = [holidays.get(date), ...(events.get(date) || [])].filter(Boolean);
    if (!labels.length) {
      const md = date.slice(5);
      const period = periods.find(({ start, end, night }) =>
        (!night || nightShift) && (start <= end ? md >= start && md <= end : md >= start || md <= end)
      );
      if (period) labels.push(period.name + '（目安）');
    }
    const label = labels.join('・');
    baseCache.set(date, label);
    return label;
  }

  function reason(date) {
    const override = overrides.get(date);
    if (override === 'regular') return '';
    return baseReason(date) || (override === 'special' ? '特別日（手動）' : '');
  }

  function isSpecial(date) {
    return reason(date) !== '';
  }

  const workDate = row => row?.date || row?.work_date;

  // 「通常日」は営業日だけの集計にも使う。催事別の内訳でも同じ暦を使えるように残す。
  function regularDays(rows) {
    return rows.filter(row => {
      const date = workDate(row);
      return validDate(date) && !isSpecial(date);
    });
  }

  // 検索専用。乗り場の表示名、方向、元のメモには触れない。
  function compact(value) {
    return String(value || '').normalize('NFKC').toLowerCase()
      .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))
      .replace(/[\s・._‐‑–—-]/g, '');
  }
  const intex = /インテ[ッツ]?クス|大阪国際見本市会場|(?:^|[^a-z])intex(?:osaka|(?![a-z]))/;
  const barashi = /バラシ(?!イ(?!ベント))|撤収作業|機材搬出|搬出作業|(?:ワントゥワン|onet[o0]one)(?:撤去|搬出)|(?:^|[^a-z])barash?i(?![a-z])/;
  // 会場の名称は乗車地点で判定する。行先に書かれた会場名だけでは判定しない。
  const hall = /城ホール|フェスティバルホール|オリックス劇場|グランキューブ|大阪国際会議場|atcホール|ナンバ(?:hatch|ハッチ)|zepp(?:namba|ナンバ|osaka|大阪)|フェニーチェ堺|大阪松竹座|大阪四季劇場|梅田芸術劇場|skyシアターmbs|bigcat|gorillahall|天満天神繁昌亭|nhk大阪ホール|ザシンフォニーホール|フェニックスホール|ビルボードライブ大阪|billboardlive(?:大阪|osaka)|(?:musicclub|心斎橋)janus|心斎橋(?:varon|clapper)|livehousejuza|ライブハウス|アメリカ村drop|梅田クラブクアトロ|森ノ宮ピロティホール|yogibo(?:metavalley|holymountain)|livesquare2ndline|loftplusonewest|堺ファンダンゴ|阿倍野rocktown|南堀江knave|オオキニアリーナ舞洲/;
  const arena = /京セラドーム|大阪ドーム|大阪府立体育会館|エディオンアリーナ|(?:asue|アスエ|丸善インテック|舞洲)アリーナ|大阪市中央体育館|(?:東和薬品)?ractabドーム|花園ラグビー場|パナソニックスタジアム|ヤンマースタジアム|ヨドコウ桜スタジアム/;
  const hotel = /ホテル|hotel|ヒルトン|リッツカールトン|セントレジス|コンラッド|インターコンチネンタル|リーガロイヤル|ウェスティン|ニューオータニ|マリオット|ハイアット|グランヴィア|センタラグランド|アナクラ|anaクラ/;
  const gathering = /宴会|宴席|婚礼|結婚式|披露宴|挙式|ブライダル|パーティ|ディナーショー|懇親会|懇談会|同窓会|忘年会|新年会|歓送迎会|祝賀会|学会|講演会|展示会|催事|イベント|レセプション|カンファレンス|株主総会/;
  const performance = /コンサート|(?:^|[^ド])ライブ(?!ラリ)|公演|開演|終演|観劇|試合(?:後|前|終了)|プロ野球|花火大会|音楽フェス|(?:^|[^a-z])(?:event|concert)(?![a-z])/;
  function category(row) {
    const place = compact(row?.place);
    const original = row?.rawPlace && row.rawPlace !== row.place ? compact(row.rawPlace) : '';
    const pickup = original ? place + '/' + original : place;
    const note = compact(row?.note);
    const text = pickup + '/' + note + '/' + compact(row?.method);
    if (intex.test(pickup) || barashi.test(text)) return 'barashi';
    if (hall.test(pickup) || arena.test(pickup) || /ワントゥワン|onetoone|搬入作業|機材搬入/.test(text)) return 'event';
    if (gathering.test(text) || performance.test(text)) return hotel.test(text) ? 'hotel' : 'event';
    return isSpecial(workDate(row)) ? 'special' : 'regular';
  }

  // 日別の上書きは暦のみに作用し、個別に分かっている催事を通常需要へ混ぜない。
  function regular(rows) {
    return rows.filter(row => category(row) === 'regular' && validDate(workDate(row)));
  }

  // 過去の集計と、これから向かう場所の提案は別。通常日として手動集計しても、
  // 年末年始の営業状況までは確認できない。照合は暦日ではなく対象の営業日で行う。
  function forecastRule(date) {
    if (!validDate(date)) return 'unknown';
    const md = date.slice(5);
    if (md >= yearTurn.start || md <= yearTurn.end) return 'year-turn';
    // 北新地は一律休業ではない。今季は1/4まで休む店もあるため、この日だけ延長。
    // https://club-dante.com/news.php?id=149
    // https://kushinobo.co.jp/stores/kitashinchi.html
    return date === '2027-01-04' ? 'kitashinchi' : 'ordinary';
  }
  const shinchi = /北新地|曽根崎新地|曾根崎新地|^新地|^(?:キタ)?シンチ|^(?:kita)?shinchi|^北\d|^[47](?:番(?:乗リ?場)?)?$/;
  function forecast(rows, targetDate) {
    const target = forecastRule(targetDate);
    if (target === 'unknown' || target === 'year-turn') return [];
    return regular(rows).filter(row => {
      const date = workDate(row);
      if (date >= targetDate) return false;
      const source = forecastRule(date);
      if (source === 'year-turn') return false;
      if (target !== 'kitashinchi' && source !== 'kitashinchi') return true;
      return !shinchi.test(compact(row.place)) && !shinchi.test(compact(row.rawPlace));
    });
  }

  window.TNCalendar = Object.freeze({
    reason, baseReason, covered, isSpecial, regularDays, regular, category, forecastRule, forecast,
    setOverrides, setPeriods, setNightShift, sources,
    holiday: date => holidays.get(date) || ''
  });
})();
