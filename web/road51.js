// 大阪の公表済み規制予定（抜粋）。事故や解除を検出するライブ情報とは分ける。
(() => {
  'use strict';
  const HOUR = 3600000, DAY = 24 * HOUR, JST = 9 * HOUR;
  const horizon = 48 * HOUR, interval = 15 * 60000;
  const iso = t => new Date(t + JST).toISOString().slice(0, 16);
  const label = t => iso(t).slice(5).replace('-', '/').replace('T', ' ');
  const midnight = now => Math.floor((now + JST) / DAY) * DAY - JST;
  const links = [
    {title:'日本道路交通情報センター', url:'https://www.jartic.or.jp/'},
    {title:'阪神高速 交通情報', url:'https://www.hanshin-exp.co.jp/drivers/douro/'}
  ];
  let plans = [], boundaries = [], asOf = '', failed = false;
  function active(now = Date.now()){
    return plans.filter(p => p.from <= now && now < p.until).sort((a,b) => a.until - b.until);
  }
  function upcoming(now = Date.now()){
    return plans.filter(p => p.from > now && p.from - now <= horizon).sort((a,b) => a.from - b.from);
  }
  function today(now = Date.now()){
    const tomorrow = midnight(now) + DAY;
    return [...active(now), ...upcoming(now).filter(p => p.from < tomorrow)];
  }
  window.TNRoad51 = {active, upcoming, today, links, get asOf(){return asOf}, get failed(){return failed}};

  function check(ok){
    if (!ok) throw new Error('Invalid road notice');
  }
  function plain(value, limit){
    check(typeof value === 'string' && value.trim() && value.length <= limit &&
      !/[\x00-\x1f\x7f<>"`\\\u202a-\u202e\u2066-\u2069]/.test(value));
  }
  function source(value){
    plain(value, 2048);
    check(/^https:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(value) && !/[\s']/.test(value));
    const url = new URL(value);
    check(!url.username && !url.password && !url.port &&
      /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(url.hostname));
  }
  function at(value){
    check(typeof value === 'string' && /^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(value));
    const ms = Date.parse(value + '+09:00');
    // Date.parse は 2/30 や 24:00 を翌月・翌日に丸めるため、往復して検証する。
    check(Number.isFinite(ms) && iso(ms) === value);
    return ms;
  }
  function displayDate(text, time, end){
    plain(text, 32);
    const stamp = iso(time).replaceAll('-', '/').replace('T', ' ');
    const day = iso(end ? time - 1 : time).slice(0, 10).replaceAll('-', '/');
    const late = day.slice(0, 4) + '年' + Number(day.slice(5, 7)) + '月下旬（予定）';
    check(text === stamp || text === stamp.slice(5) || text === day || text === day.slice(5) ||
      (end && Number(day.slice(8)) >= 21 && text === late));
  }
  const fields = new Set(['id','title','detail','url','publisher','original','image','hint','special','windows','start','end']);
  function parse(data){
    check(data && Object.keys(data).every(k => k === 'asOf' || k === 'notices') &&
      typeof data.asOf === 'string' && /^20\d\d\/\d\d\/\d\d$/.test(data.asOf));
    at(data.asOf.replaceAll('/', '-') + 'T00:00');
    check(Array.isArray(data.notices) && data.notices.length <= 500);
    const ids = new Set(), rows = [];
    for (const item of data.notices) {
      check(item && Object.keys(item).every(k => fields.has(k)));
      const {windows, ...entry} = item;
      plain(entry.id, 100);
      check(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(entry.id) && !ids.has(entry.id));
      ids.add(entry.id);
      plain(entry.title, 160);
      plain(entry.detail, 1200);
      plain(entry.publisher, 160);
      plain(entry.hint, 400);
      source(entry.url);
      source(entry.original);
      check(typeof entry.special === 'boolean');
      if ('image' in entry) {
        plain(entry.image, 160);
        check(/^roads\/[a-z0-9][a-z0-9_@-]*\.(?:jpg|webp|png)$/i.test(entry.image));
      }
      check(Array.isArray(windows) && windows.length && windows.length + rows.length <= 3000);
      const slots = windows.map(pair => {
        check(Array.isArray(pair) && pair.length === 2);
        const from = at(pair[0]), until = at(pair[1]);
        check(from < until);
        return {from, until};
      }).sort((a,b) => a.from - b.from);
      if ('start' in entry || 'end' in entry) {
        check(slots.length === 1);
        displayDate(entry.start, slots[0].from, false);
        displayDate(entry.end, slots[0].until, true);
      }
      for (const [i, {from, until}] of slots.entries()) {
        // 同じ案件の時間帯は重複不可。異なる工事や大会の同時開催は可。
        check(!i || slots[i - 1].until <= from);
        rows.push(Object.freeze({...entry, from, until, start:entry.start || label(from), end:entry.end || label(until)}));
      }
    }
    return rows;
  }

  // 通信中やオフラインでも、JST 日付・予告・開始・終了の判定は端末内で進める。
  let timer, poll, previous, signature, revision = 0, busy = false;
  function refresh(){
    clearTimeout(timer);
    if (document.hidden) return;
    const now = Date.now(), day = midnight(now);
    const next = Math.min(day + DAY, boundaries.find(t => t > now) ?? Infinity);
    timer = setTimeout(refresh, next - now);
    const key = [revision, failed, day, boundaries.findIndex(t => t > now)].join(':');
    if (key === previous) return;
    previous = key;
    window.dispatchEvent(new Event('tn-road51'));
  }
  async function reload(){
    if (busy || document.hidden) return;
    clearTimeout(poll);
    busy = true;
    let timeout;
    try {
      const controller = new AbortController();
      const limit = new Promise((_, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error('Road notice timeout'));
        }, 10000);
      });
      const request = fetch('data/road-notices.json', {
        cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
        mode:'same-origin', redirect:'error', signal:controller.signal
      }).then(response => {
        check(response.ok);
        return response.json();
      });
      const data = await Promise.race([request, limit]);
      // 全件が有効な場合だけ一括で置き換える。読取失敗を「規制なし」としない。
      const rows = parse(data);
      const key = JSON.stringify([data.asOf, rows]);
      if (key !== signature) {
        boundaries = [...new Set(rows.flatMap(p => [p.from - horizon, p.from, p.until]))].sort((a,b) => a-b);
        plans = rows;
        asOf = data.asOf;
        signature = key;
        revision++;
      }
      failed = false;
    } catch {
      failed = true;
    } finally {
      clearTimeout(timeout);
      busy = false;
      if (!document.hidden) poll = setTimeout(reload, interval);
      refresh();
    }
  }
  function resume(){
    clearTimeout(poll);
    refresh();
    if (!document.hidden) reload();
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', e => { if (e.persisted) resume(); });
  window.addEventListener('online', resume);
  resume();
})();
