// The home outlook and the on-air bulletin share one JST timeline.
// All calculations use the already loaded rides. No extra request or saved ride data.
(() => {
  'use strict';
  if (typeof hotNowCard_ !== 'function' || typeof hotQueueAt_ !== 'function') return;
  const day = 1440, boundary = 16 * 60;
  const clock = minute => fmtT((minute % day) / 60);
  const civil = (night, minute) => minute >= day ? nextYmd(night) : night;
  const dayLabel = key => DAY_CHIPS.find(x => x.k === key)?.n || '全曜日';
  const slotKey = s => s.date + '/' + s.from;
  const minNights = 2;
  const recorded = v => (typeof v === 'number' || typeof v === 'string' && v.trim() !== '') &&
    !isUnk(v) && Number.isFinite(+v) && +v >= 0;

  function prepare(rows, cutoff) {
    const timed = [];
    for (const r of rows) {
      const date = r.date || r.work_date;
      if (!date || date >= cutoff || !String(r.place || '').trim() ||
          !recorded(r.wait) || !recorded(r.dep) || +r.dep >= 40) continue;
      const q = hotQueueAt_(r);
      if (q == null || q < 0) continue;
      // work_date is already an operating day. Normalize only the clock (e.g. 01:30 / 25:30).
      const m = Math.round(q * 60) % day;
      const left = isLeave_(r) || String(r.method || '').trim() === '離脱';
      if (!left && (!hasFare(r) || !recorded(r.fare))) continue;
      timed.push({minute:m < boundary ? m + day : m, place:String(r.place).trim(),
        date, wait:+r.wait, fare:left ? null : +r.fare});
    }
    return timed;
  }

  function summarize(samples) {
    const groups = new Map();
    for (const item of samples) {
      if (!groups.has(item.place)) groups.set(item.place, []);
      groups.get(item.place).push(item);
    }
    const rows = [];
    for (const [p, all] of groups) {
      const rides = all.filter(x => x.fare !== null);
      const fn = rides.length;
      if (fn < HOT_MIN_N) continue;
      const dates = [...new Set(rides.map(r => r.date))].sort();
      if (dates.length < minNights) continue;
      rows.push({p, fn, nights:dates.length, latest:dates[dates.length - 1],
        startMinute:Math.round(medOf_(rides.map(r => r.minute))),
        pickupMinute:Math.round(medOf_(rides.map(r => r.minute + r.wait))),
        wn:all.length, wmed:medOf_(all.map(r => r.wait)),
        fareMedian:medOf_(rides.map(r => r.fare)), avg:rides.reduce((n,r) => n + r.fare, 0) / fn});
    }
    // 同一夜の集中や単発の高額乗車が順位を決めないよう、同点なら営業日数を優先する。
    return rows.sort((a,b) => (hotOrder === 'wait' ? a.wmed - b.wmed : 0) ||
      b.fareMedian - a.fareMedian || b.nights - a.nights || b.fn - a.fn);
  }

  function shift(now) {
    const jst = new Date(now.getTime() + 9 * 3600000);
    const today = jst.toISOString().slice(0,10);
    const minute = jst.getUTCHours() * 60 + jst.getUTCMinutes();
    const night = minute < boundary ? prevYmd(today) : today;
    const start = minute < boundary ? minute + day : minute;
    return {night, start};
  }

  function timeline(now = new Date()) {
    const calendar = window.TNCalendar;
    if (!calendar?.forecast || !calendar.forecastRule || rideLoadFailed) return [];
    const {night, start} = shift(now);
    const upcoming = nextYmd(night);
    if (calendar.forecastRule(night) === 'year-turn' && calendar.forecastRule(upcoming) === 'year-turn') return [];
    // Apply the target night's exclusions before any comparison, even when
    // widening to all weekdays, all records or counts only. Both target nights
    // exclude records from the ongoing shift, so equal rules can share a sample.
    function byNight(rows) {
      const cache = new Map();
      return date => {
        const rule = calendar.forecastRule(date);
        if (!cache.has(rule)) cache.set(rule, prepare(calendar.forecast(rows, date), night));
        return cache.get(rule);
      };
    }
    // Carry explicitly chosen filters into the next window. Only the default
    // day group follows the new operating day. Never change the ledger filters.
    const automatic = onlyDay === dayCls(filterNight || filterNightDate_(now)) && period.mode === PERIOD_DEF;
    const mixed = automatic && !onlyMine && !onlyPlace && !onlyBig && !onlyCat && !onlyWay && !onlySp;
    const source = byNight(automatic ? visibleAllDay() : visible());
    const selectedPeriod = periodLabel();

    function search(data, when, useMixed, countsOnly) {
      const results = [];
      for (const date of [night, upcoming]) {
        const key = useMixed ? '' : automatic ? dayCls(date) : onlyDay;
        const items = data(date).filter(x => dayMatches_(x.date, key));
        if (!items.length) continue;
        const stop = date === night ? boundary + day : start;
        let from = date === night ? start : boundary;
        while (from < stop) {
          const to = Math.min(from + 60, stop);
          const samples = items.filter(x => x.minute >= from && x.minute < to);
          const rows = countsOnly ? [] : summarize(samples);
          const count = samples.reduce((n,r) => n + (r.fare !== null),0);
          const current = date === night && from === start;
          const early = samples.some(r => r.fare !== null && r.minute < from + 30 &&
            (countsOnly || rows.some(x => x.p === r.place)));
          if ((current || early) && (countsOnly ? count > 0 : rows.length)) {
            const actual = civil(date, from);
            const time = clock(from) + '〜' + (actual !== civil(date, to) ? '翌' : '') + clock(to);
            const label = fmtD(actual) + ' ' + time;
            results.push({date, from, to, rows, count, label, day:dayLabel(key), when,
              current, special:window.TNCalendar.isSpecial(date)});
            from = to;
          } else from = (Math.floor(from / 30) + 1) * 30;
        }
      }
      return results;
    }
    // A good evening match must not hide an earlier morning when the current
    // operating day is empty. Widen only the missing day on untouched defaults.
    const exact = search(source, selectedPeriod, false, false);
    if (!mixed) return exact.length ? exact : search(source, selectedPeriod, false, true);
    const dates = [night, upcoming];
    const chosen = dates.map(d => exact.filter(s => s.date === d));
    const fill = slots => dates.forEach((d,i) => {
      if (!chosen[i].length) chosen[i] = slots.filter(s => s.date === d);
    });
    if (chosen.some(list => !list.length)) fill(search(source, selectedPeriod, true, false));
    if (chosen.some(list => !list.length)) {
      const history = byNight(records);
      fill(search(history, '全期間', true, false));
      if (chosen.every(list => !list.length)) return search(history, '全期間', true, true);
    }
    return chosen.flat();
  }

  let selected = '', scope = '', expanded = false;
  const link = x => '<a class="tnHotPlace" href="' + esc(hotMap(x.p)) +
    '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📍</span>' + esc(x.p) + '</a>';
  function detail(x) {
    return '<div class="tnHotDetail">' + link(x) + '<span>並び始め ' + clock(x.startMinute) +
      ' → 乗車 ' + clock(x.pickupMinute) + '</span><span>平均 ' + yen(x.avg) + '（' + x.fn + '件）</span>' +
      '<span>運賃中央値 ' + yen(x.fareMedian) + '</span><span>待ち中央値 ' + Math.round(x.wmed) +
      '分（' + x.wn + '件）</span><span>' + x.nights + '営業日・最終 ' + esc(fmtD(x.latest)) + '</span></div>';
  }
  const holidayNote = '年末年始は店舗ごとに営業状況が異なるため、通常日の実績を使った乗り場の案内を休止しています。';
  function markup(now = new Date(), move = 0) {
    const slots = timeline(now);
    const context = JSON.stringify([filterNight,onlyDay,onlyMine,onlyPlace,onlyBig,onlyCat,onlyWay,onlySp,period]);
    if (scope !== context || !slots.length) { selected = ''; expanded = false; scope = context; }
    if (!slots.length) {
      const reason = rideLoadFailed ? '乗務記録を取得できません' :
        !window.TNCalendar?.forecast || !window.TNCalendar.forecastRule ? '通常日の設定を読み込めません' :
        !lastRideLoad ? '乗務記録を確認中…' :
        window.TNCalendar.forecastRule(shift(now).night) === 'year-turn' ? holidayNote :
        'この条件で並び始めを比較できる記録がありません';
      return '<section class="tnHot tnHotEmpty"><strong>時間帯別の実績</strong>　' + reason + '</section>';
    }
    const prior = Math.max(0, slots.findIndex(s => slotKey(s) === selected));
    const i = Math.min(slots.length - 1, Math.max(0, prior + move));
    const s = slots[i], x = s.rows[0];
    selected = i ? slotKey(s) : '';
    const nav = (step, label, icon, disabled) => '<button type="button" data-hot-step="' + step +
      '" aria-label="' + label + 'の時間帯"' + (disabled ? ' disabled' : '') + '>' + icon + '</button>';
    const title = !x ? '件数のみ' : s.current ? 'いまから' : '次の狙い目';
    const basis = '通常日・' + esc(s.day) + (s.when === '全期間' ? '・全期間' : '') + (s.special ? '（特別日のため参考）' : '');
    const sort = s.rows.length < 2 ? '' : '<div class="tnHotSort">' +
      [['fare','運賃中央値順'],['wait','待ちが短い順']].map(([key,name]) =>
        '<button type="button" data-hotorder="' + key + '" aria-pressed="' + (hotOrder === key) +
        '">' + name + '</button>').join('') + '</div>';
    return '<section class="tnHot" aria-label="乗り場の時間帯別実績">' +
      '<div class="tnHotHead"><div><strong>' + title + '</strong><b>' + esc(s.label) + '</b></div>' +
      (slots.length === 1 ? '' : nav(-1,'前','‹',i === 0) + nav(1,'次','›',i === slots.length-1)) + '</div>' +
      (x ? '<div class="tnHotTop">' + link(x) + '<span>運賃中央値 <b>' + yen(x.fareMedian) + '</b></span></div>' +
        '<div class="tnHotStats"><span>並び始め <b>' + clock(x.startMinute) +
        '</b></span><span>待ち中央値 <b>' + Math.round(x.wmed) + '分</b></span><span>' + x.nights + '営業日・' + x.fn + '件</span></div>' :
        '<div class="tnHotStats">並び始めの記録 ' + s.count + '件・乗り場別の判定には不足</div>') +
      '<details' + (expanded ? ' open' : '') + '><summary><span>過去の' + basis + '</span><b>' +
      (s.rows.length > 1 ? '比較・詳細' : '集計条件') + '</b></summary>' + sort +
      s.rows.slice(0,3).map(detail).join('') +
      '<div class="tnHotNote">集計期間　' + esc(s.when) +
      '。特別日、イベント、ホテル催事、バラシ（インテックスを含む）は除外。並び始めは乗車時刻から待ち時間を引いて計算します。' +
      '同じ乗り場・時間帯で運賃と待ち時間が分かる乗車が' + minNights + '営業日以上、計' + HOT_MIN_N +
      '件以上のときに比較します。待ちの中央値には離脱を含みます。現在の混雑状況は分かりません。</div>' +
      '</details></section>';
  }

  window.TNNextHot = Object.freeze({first(now) {
    const s = timeline(now)[0];
    return s?.rows.length ? s : undefined;
  }});
  const previous = hotNowCard_;
  hotNowCard_ = function(now, detailed) {
    if (detailed) {
      const date = typeof filterNightDate_ === 'function' ? filterNightDate_(now) : shift(now || new Date()).night;
      if (window.TNCalendar?.forecastRule?.(date) === 'year-turn' && !rideLoadFailed && lastRideLoad) {
        return '<section class="tnHot tnHotEmpty"><strong>時間帯別の実績</strong>　' + holidayNote + '</section>';
      }
      return previous(now, true);
    }
    try { return markup(now); }
    catch (_) { return '<section class="tnHot tnHotEmpty">時間帯別の実績を集計できません</section>'; }
  };
  document.addEventListener('toggle', e => {
    if (e.target.matches?.('.tnHot details') && e.target.isConnected) expanded = e.target.open;
  }, true);
  document.addEventListener('click', e => {
    const button = e.target.closest?.('.tnHot [data-hot-step]');
    if (!button || button.disabled) return;
    const panel = button.closest('.tnHot'), step = Number(button.dataset.hotStep);
    const container = panel.parentElement;
    const keep = document.activeElement === button;
    panel.outerHTML = markup(new Date(), step);
    if (keep) (container.querySelector('[data-hot-step="' + step + '"]:enabled') ||
      container.querySelector('[data-hot-step]:enabled'))?.focus({preventScroll:true});
  });
  if (document.getElementById('shiftOutlook')) refreshShiftOutlook();
})();
