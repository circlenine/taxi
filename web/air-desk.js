// Notifications use the app's existing snapshots. No driver, GPS, audio or ride requests.
(function (w) {
  'use strict';
  const MIN = 60000, H = 60 * MIN, DAY = 24 * H;
  const jst = t => new Date(t + 9 * H).toISOString();
  const civil = t => jst(t).slice(0, 10);
  const day = t => civil(t - 16 * H);
  const md = date => date.slice(5, 10).replace('-', '/');
  const clock = t => jst(t).slice(11, 16);
  const stamp = t => md(civil(t)) + ' ' + clock(t);
  const fresh = (at, now, age) => Number.isFinite(at) && at > 0 && now >= at && now - at < age;
  const read = (fn, fallback = null) => { try { return fn() ?? fallback; } catch { return fallback; } };
  const clean = (x, limit = 160) => typeof x === 'string' && !/[<>]|https?:\/\//i.test(x)
    ? x.replace(/\s+/g, ' ').trim().slice(0, limit) : '';
  function short(s, n = 20) {
    if ([...s].length <= n) return s;
    // Prefer full place names and complete phrases over cuts inside Japanese words.
    const first = s.split(/[。｜「（【]/, 1)[0].trim();
    if (first.length >= 5 && first.length <= n) return first + '…';
    let lead = '';
    if (w.Intl?.Segmenter) {
      for (const part of new Intl.Segmenter('ja', {granularity:'word'}).segment(s)) {
        if ((lead + part.segment).length >= n) break;
        lead += part.segment;
      }
    }
    return (lead.trim() || [...s].slice(0, n-1).join('')) + '…';
  }
  const link = s => typeof s === 'string' && /^https:\/\/[a-z0-9.-]+\//i.test(s) ? s : '';
  const speak = s => s.replace(/(^|\D)(?:(\d{4})\/)?(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])(?!\d)/g,
    (_, lead, y, m, d) => lead + (y ? y + '年' : '') + Number(m) + '月' + Number(d) + '日')
    .replace(/(\d{1,2}):(\d\d)/g, (_, h, m) => Number(h) + '時' + (+m ? Number(m) + '分' : ''))
    .replace(/(翌|前)(?=\d{1,2}時)/g, '$1日')
    .replace(/(\d(?:時|分|日))\s*[〜～]\s*/g, '$1から').replace(/[〜～]/g, '、')
    .replaceAll('%', 'パーセント').replaceAll('℃', '度')
    .replace(/。+/g, '。');
  // Only public road cards are read directly from detail. The other card types
  // use purpose-built scripts, especially for places entered by the drivers.
  // A map opened directly must sound the same as one reached by the carousel.
  function speech(c) {
    if (!c) return '';
    if (c.kind !== 'road' || !c.guide) return c.speech || '';
    const title = clean(c.title), detail = clean(c.detail, 1600), hint = clean(c.line, 400);
    if (!title || !detail) return c.speech || '';
    const parts = [title + 'の交通規制です', detail];
    if (hint && c.image && !detail.includes(hint)) {
      parts.push('規制図では、' + hint.replaceAll('・', '、') + (/(?:です|ます|。)$/.test(hint) ? '' : 'です'));
    }
    if (w.TNRoad51?.failed) parts.unshift('規制予定を更新できなかったため、前回の取得分です');
    return speak(parts.join('。') + '。');
  }
  // Object identity, never a caller-supplied kind, URL or permission flag.
  // Snapshot the public script before it is handed to the UI.
  const scripts = new WeakMap();
  function published(c, allowed) {
    if (allowed && link(c.url)) scripts.set(c, speech(c));
    return c;
  }
  function publicSpeech(c) {
    if (!c) return '';
    if (scripts.has(c)) return scripts.get(c);
    if (w.TNRoadGuide?.isPublished?.(c) && link(c.url)) return speech(c);
    return '';
  }
  function card(kind, {label, title, meta, note, line, detail, url = '', urgent = false, speech}) {
    return {kind, label, title:short(title), meta, note:short(note, 20), line, detail,
      url:link(url), urgent, speech:speak(speech)};
  }

  // Use only grouped statistics from the same comparison as the home screen.
  // Free-form place names may contain private text; only known public names are spoken.
  function publicPlace(p) {
    const base = p.normalize('NFKC').replace(/\s+/g, '').replace(/\d{1,2}(番|号)?(乗り場|乗場)?$/, '');
    return read(() => PLACE_GEO.some(([name]) => name === base), false) ||
      /^(?:北新地|新地|大阪駅|梅田|ドン|難波|なんば)$/.test(base) ? p : '表示中の乗り場';
  }
  function hot(now) {
    const slot = w.TNNextHot?.first(new Date(now));
    const x = slot?.rows?.find(r => r.nights >= 2 && r.fn >= 3 && r.wn >= 3 && clean(r.p) &&
      Number.isFinite(r.wmed) && r.wmed >= 0 && Number.isFinite(r.fareMedian) && r.fareMedian >= 0);
    if (!x || !slot.label) return;
    const place = clean(x.p), wait = Math.round(x.wmed), fare = Math.round(x.fareMedian);
    const sample = x.nights + '営業日・乗車' + x.fn + '件';
    const span = slot.label.replace(/\([日月火水木金土]\)/, '');
    const basis = ['通常日', slot.day, slot.when].filter(Boolean).join('・');
    const note = slot.special ? '特別日のため、通常日の実績は参考値です。' : '';
    return card('hot', {
      label:slot.special ? '特別日・通常日の参考値' : '通常日の乗り場実績',
      title:place, meta:span, note:sample, line:'中央値　待ち' + wait + '分・' + fare.toLocaleString('ja-JP') + '円',
      detail:place + '。' + slot.label + 'に並び始めた過去の記録。' + basis + '。' + sample +
        'の運賃中央値は' + fare.toLocaleString('ja-JP') + '円。待ち時間の中央値は離脱を含む' +
        x.wn + '件で' + wait + '分です。' + note + '現在の待ち時間は分かりません。',
      speech:publicPlace(place) + '。' + span + 'までに並び始めた通常日の実績です。' +
        (slot.day && slot.when ? '対象は' + slot.when + 'の' + slot.day + 'です。' : '') +
        x.nights + '営業日で乗車' + x.fn + '件、運賃の中央値は' + fare + '円。' +
        '離脱を含む' + x.wn + '件の待ち時間の中央値は' + wait + '分です。' +
        note + '現在の待ち時間は分かりません。'
    });
  }
  function rideState(now) {
    const at = Math.max(lastRideLoad, read(() => liveRides_.checked, 0));
    if (rideLoadFailed || !lastRideLoad || !fresh(at, now, 5 * MIN) || !Array.isArray(records) ||
        day(at) !== day(now)) return;
    return {date:day(now), at, rows:records};
  }
  function tally({date, at, rows}) {
    const today = rows.filter(r => r?.date === date);
    if (!rows.length) return;
    const left = today.filter(r => r.method === '離脱' || read(() => isLeave_(r))).length;
    const total = today.length + '件', time = clock(at);
    const special = read(() => w.TNCalendar.isSpecial(date), false);
    const start = md(date) + ' 16:00';
    return card('count', {
      label:'営業日集計' + (special ? '・特別日' : ''), title:'乗務記録 ' + total,
      meta:start + 'から', note:time + ' 確認',
      line:today.length >= 3 ? 'うち離脱 ' + left + '件' : '全員の記録を集計',
      detail:date.replaceAll('-', '/') + 'の16時から翌日16時までを1営業日として、読み込み済みの全員の記録を集計。' +
        stamp(at) + '確認。離脱を含む件数です。',
      speech:start + 'から翌日16時までの営業日集計です。' + (special ? '特別日です。' : '') +
        stamp(at) + '時点で、読み込み済みの全員の乗務記録は離脱を含めて' + total + 'です。' +
        (today.length >= 3 ? 'このうち、離脱は' + left + '件です。' : '')
    });
  }

  // The public fallback is only used when there is no fresh app schedule.
  let backup = [], checked = 0, retry = 0;
  async function refresh(now = Date.now()) {
    if (w.TNProgramme) return w.TNProgramme.refresh(now);
    if (now < retry || read(() => w.TNEventMeter.available()) || typeof fetch !== 'function') return;
    retry = now + 5 * MIN;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
    try {
      const r = await fetch('/api/osaka-programme', {
        credentials:'omit', referrerPolicy:'no-referrer', signal:ctl.signal
      });
      const data = r.ok && await r.json();
      if (!Array.isArray(data?.rows) || !fresh(data.asOf, Date.now(), 2 * H)) return;
      backup = data.rows.filter(e => ['大阪城ホール','京セラドーム大阪'].includes(e?.venue) &&
        /^https:\/\/www\.(osaka-johall\.com|kyoceradome-osaka\.jp)\//.test(e.url));
      checked = data.asOf;
      retry = now + 15 * MIN;
    } catch { /* Do not extend a failed snapshot's lifetime. */ }
    finally { clearTimeout(timer); }
  }
  function feedTime(s) {
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s)) return NaN;
    const t = Date.parse(s.replace(' ', 'T') + ':00+09:00');
    return Number.isFinite(t) && jst(t).slice(0, 16).replace('T', ' ') === s ? t : NaN;
  }
  function eventTime(base, s) {
    const m = /^([012]?\d|30):([0-5]\d)$/.exec(s);
    if (!m) return NaN;
    // The schedule files group 00–06 under the previous date, separately from ride dates.
    const hour = +m[1];
    return base + (hour < 7 ? hour + 24 : hour) * H + Number(m[2]) * MIN;
  }
  function events(now) {
    const rows = new Map(), feed = read(() => evData);
    const current = !read(() => evReadFailed) && !feed?.snapshot && Array.isArray(feed?.days) &&
      fresh(feedTime(feed.at), now, 48 * H);
    function add({at, what, venue, name, url, estimated, source, kind, other = ''}, verified = false) {
      if (!Number.isFinite(at) || at <= now || at - now > DAY || !clean(venue) || !clean(what)) return;
      if (['hanyu','barasi','barashi'].includes(kind)) return;
      const end = /終|閉|退場/.test(what);
      if (!end && !/始|開/.test(what)) return;
      const edge = clean(what).replace(/（?(予定|推定|発表)）?$/, '');
      const key = JSON.stringify([at, end, clean(venue), clean(name)]);
      rows.set(key, {at, edge, end, kind, verified, venue:clean(venue), name:clean(name), url,
        estimated:end && Boolean(estimated || /推定|予定/.test(what)), source, other:clean(other)});
    }
    if (current) {
      for (const d of feed.days) {
        if (!d || d.last || !Array.isArray(d.list)) continue;
        const base = feedTime(d.d + ' 00:00'), source = feedTime(d.at || feed.at);
        if (!Number.isFinite(base) || !fresh(source, now, 48 * H)) continue;
        const listing = w.TNProgramme?.merge(d.d,d,feed.at)?.list || d.list;
        for (const x of listing) {
          if (x?.official || x?.old || x?.conflict) continue;
          if (!x || x.crew || x.candidate || ['hanyu','barasi','barashi'].includes(x.k)) continue;
          const start = eventTime(base, x.s);
          let end = eventTime(base, x.e);
          if (end < start && end + DAY - start <= 16 * H) end += DAY;
          const sk = clean(x.sk) || '開演', ek = clean(x.ek) || '終演';
          const info = {kind:x.k, venue:x.v, name:read(() => evTitleTxt_(x), x.t), url:x.u, source};
          const validEnd = Number.isFinite(end) && (!Number.isFinite(start) || end > start);
          if (start > now) {
            add({...info, at:start, what:sk,
              other:validEnd ? ek + ' ' + (civil(end) === civil(start) ? '' : '翌') + clock(end) +
                (x.g ? '（推定）' : '（発表）') : ek + '時刻は未確認'});
          } else if (validEnd) {
            add({...info, at:end, what:ek, estimated:x.g,
              other:Number.isFinite(start) ? sk + ' ' + (civil(end) === civil(start) ? '' : '前日') + clock(start) : ''});
          }
        }
      }
    } else if (!feed && !read(() => evReadFailed)) {
      for (const e of read(() => w.TNEventMeter.current(), [])) if (e) add(e);
    }
    if (!read(() => w.TNEventMeter.available()) && fresh(checked, now, 2 * H)) {
      for (const e of backup) add({...e, source:checked}, true);
    }
    for (const item of w.TNProgramme?.broadcast(now) || []) add(item, w.TNProgramme.isPublished?.(item) === true);
    return [...rows.values()].sort((a, b) => a.at - b.at || Number(b.end) - Number(a.end));
  }
  // Both schedule sources supply the second time in slightly different forms.
  // Keep an estimated end separate from any published start, including overnight.
  function companion(e) {
    const other = e.other;
    if (!other) return '';
    if (other.includes('未確認')) return other + 'です。';
    const edge = other.match(/(開演|開場|開園|開始|終演|閉場|閉園|閉館|終了|退場)/)?.[1];
    const when = other.match(/(翌|前日)?(\d{1,2}:[0-5]\d)/);
    if (!edge || !when) return '';
    const [, prefix, hm] = when;
    const tomorrow = !e.end && hm.padStart(5, '0') < clock(e.at);
    const time = (prefix || (tomorrow ? '翌' : '')) + hm;
    return edge + 'は' + time + (/推定|予想/.test(other) ? 'ごろと推定されています。' : 'の予定です。');
  }
  function eventCard(e, now) {
    const urgent = !e.estimated && e.at - now <= 30 * MIN;
    const time = stamp(e.at), kind = e.end ? '終了' : '開始';
    const status = e.estimated ? '推定' : '発表';
    const when = e.edge + (e.estimated ? '（推定）' : '');
    const minutes = Math.ceil((e.at - now) / MIN);
    const countdown = minutes === 1 ? '1分以内' : 'あと約' + minutes + '分';
    return published(card('event', {
      label:(e.kind==='hotel'?'ホテル催事・':'イベント・') + kind + '予定', title:e.venue, meta:time + ' ' + when,
      note:e.name || e.other, line:urgent ? countdown : e.name && e.other || status + '時刻',
      detail:[e.venue, e.name, time + ' ' + e.edge + '（' + status + '）', e.other,
        e.source && stamp(e.source) + '更新', e.estimated && '終了は推定時刻です'].filter(Boolean).join('。') + '。',
      url:e.url, urgent,
      speech:e.venue + '。' + (e.name ? e.name + '。' : '') +
        e.edge + 'は' + time + (e.estimated ? 'ごろと推定されています。' : 'の予定です。') +
        (urgent ? e.edge + 'まで' + countdown + 'です。' : '') + companion(e) +
        (Number.isFinite(e.source) && e.source > 0 ? stamp(e.source) + '更新の情報です。' : '')
    }), e.verified && !e.estimated);
  }

  function roads(now) {
    const source = w.TNRoad51;
    if (!source) return [];
    const active = source.active(now), soon = source.upcoming(now);
    // Keep long construction periods available, after restrictions for this shift.
    const long = x => /^20\d\d\//.test(x.start);
    const rows = [...active.filter(x => !long(x)), ...soon, ...active.filter(long)];
    const issue = clean(source.asOf);
    const asOf = issue ? issue + '時点' : '更新日不明';
    return rows.filter(x => !(x.special && w.TNRoadGuide?.cards) && clean(x.title) && clean(x.start) && clean(x.end)).map(x => {
      const upcoming = soon.includes(x), period = x.start + '〜' + x.end;
      const detail = clean(x.detail, 1200), summary = detail.split('。')[0]
        .replace(/^.*?整備で、|^橋の架け替えで/, '').replace(/の間を通行止め$/, '');
      return published(card('road', {
        label:upcoming ? '48時間以内に規制予定' : '規制の予定期間内',
        title:x.title, meta:period, note:summary, line:asOf + 'の予定',
        detail:x.title + '。' + period + '。' + detail + '　' + asOf + 'の規制予定です。実際の通行状況は道路交通情報で確認してください。',
        url:x.url,
        speech:(source.failed ? '規制予定を更新できなかったため、前回の取得分です。' : '') +
          clean(x.title) + '。' + period + 'までの規制予定です。' +
          (detail ? detail + '。' : '') + (issue ? asOf + 'の情報です。' : '') +
          '実際の通行状況は道路交通情報で確認してください。'
      }), Boolean(x.publisher && x.original));
    });
  }

  function status(now) {
    const rides = read(() => rideState(now));
    const reason = rides ? '乗務記録がありません' :
      read(() => lastRideLoad || rideLoadFailed) ? '乗務記録を更新できません' : '乗務記録は未取得です';
    const event = read(() => evData && !evReadFailed && !evData.snapshot && fresh(feedTime(evData.at), now, 48 * H))
      ? '案内できる予定なし' : 'イベント予定は未確認';
    const roads = w.TNRoad51?.failed || !w.TNRoad51?.asOf
      ? '規制予定は未確認です' : '案内できる規制予定はありません';
    const detail = reason + '。' + event + '。' + roads + '。';
    return card('status', {
      label:'情報の取得状況', title:'最新情報がありません',
      meta:reason, note:'', line:event,
      detail, speech:detail
    });
  }

  function director() {
    let current, due = 0, comparison, comparisonKey, totals, countedAt;
    const positions = new Map(), seen = new Set();
    return function tick(now = Date.now(), manual = false, hold = false) {
      const state = read(() => rideState(now));
      if (!state) {
        comparison = comparisonKey = totals = countedAt = null;
      } else {
        // The home comparison scans historical rides. Reuse it between clock minutes.
        const key = [Math.floor(now / MIN), lastRideLoad, state.rows.length].join('/');
        if (key !== comparisonKey || manual) {
          comparison = read(() => hot(now));
          comparisonKey = key;
        }
        if (countedAt !== state.at || manual || day(countedAt) !== state.date) {
          totals = read(() => tally(state));
          countedAt = state.at;
        }
      }
      const choices = [];
      function add(value, key) {
        if (value) choices.push({value, key:key || value.kind});
      }
      const guides = read(() => w.TNRoadGuide?.cards(now), []);
      for (const guide of guides) add(published({...guide, speech:speech(guide)},
        w.TNRoadGuide.isPublished?.(guide) === true), 'map/' + guide.guide + '/' + guide.from);
      add(comparison);
      for (const e of read(() => events(now), [])) {
        add(eventCard(e, now), JSON.stringify(['event', e.at, e.edge, e.venue, e.name]));
      }
      for (const r of read(() => roads(now), [])) {
        add(r, 'road/' + r.title + '/' + r.meta);
      }
      add(totals);
      if (!choices.length) add(status(now));

      const present = choices.find(x => x.key === current?.key);
      const urgent = choices.filter(x => x.value.urgent);
      for (const key of seen) if (!urgent.some(x => x.key === key)) seen.delete(key);
      const incoming = urgent.find(x => !seen.has(x.key));
      // Let simultaneous restrictions finish speaking before advancing.
      const interrupt = incoming && (!present || !present.value.urgent ||
        incoming.value.guide && !present.value.guide);
      let next;
      if (interrupt && (!manual || !present || incoming.value.guide)) {
        next = incoming;
      } else if (present && !manual && (now < due || hold)) {
        next = present;
      } else if (incoming && !manual) {
        next = incoming;
      } else if (!present) {
        next = choices[0];
      } else {
        // Visit each kind before cycling to a second venue or restriction.
        const groups = [...new Set(choices.map(x => x.value.kind))];
        const kind = groups[(groups.indexOf(current.value.kind) + 1) % groups.length];
        const group = choices.filter(x => x.value.kind === kind);
        const index = group.findIndex(x => x.key === positions.get(kind));
        next = group[(index + 1) % group.length];
      }
      if (next.value.urgent) seen.add(next.key);
      if (current?.key !== next.key || now >= due && !hold) {
        due = now + (next.value.urgent ? 20000 : 15000);
        positions.set(next.value.kind, next.key);
      }
      if (current && JSON.stringify(current.value) === JSON.stringify(next.value)) return null;
      current = next;
      return next.value;
    };
  }
  w.TNAirDesk = Object.freeze({director, refresh, speech, publicSpeech});
})(window);
