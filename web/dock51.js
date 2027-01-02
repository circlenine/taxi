// One compact strip above the existing tabs. Keep the original controls and
// the existing weather, warning and road data providers on their own clocks.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dock = byId('taxiDock'), fold = byId('hFold'), signal = byId('wakeTop');
  if (!dock || !fold || byId('tnBrief51')) return;

  const bar = document.createElement('div');
  bar.id = 'tnBrief51';
  bar.innerHTML = `
    <div class="briefDigest" role="status" aria-atomic="true">
      <span class="briefLine"><b></b><span></span><time></time></span>
      <span class="briefLine"><b></b><span></span><time></time></span>
    </div>
    <button type="button" class="briefOpen" aria-controls="tnNotice51" aria-expanded="false">
      詳しく<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="m2 11 6-6 6 6"/></svg>
    </button>`;
  const sheet = document.createElement('section');
  sheet.id = 'tnNotice51';
  sheet.setAttribute('aria-label', '気象情報と道路規制の予定');
  sheet.hidden = true;
  sheet.innerHTML = `
    <div class="briefHead"><strong>気象・道路情報</strong><button type="button">閉じる</button></div>
    <div class="briefBody">
      <div class="briefWarnings"></div>
      <div class="briefWeather bnwx"></div>
      <div class="briefRoads"></div>
    </div>`;
  const lines = bar.querySelectorAll('.briefLine');
  const toggle = bar.querySelector('button'), close = sheet.querySelector('button');
  const weather = sheet.querySelector('.briefWeather');
  const warnings = sheet.querySelector('.briefWarnings');
  const roads = sheet.querySelector('.briefRoads');
  const content = sheet.querySelector('.briefBody');

  const node = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const stamp = ms => {
    const iso = new Date(ms + 9 * 3600000).toISOString();
    return iso.slice(5, 10).replace('-', '/') + ' ' + iso.slice(11, 16);
  };
  function notices() {
    const now = Date.now(), unique = new Map();
    if (typeof warnNow !== 'undefined' && Array.isArray(warnNow)) {
      for (const warning of warnNow) {
        const age = now - warning.at;
        if (age >= 0 && age <= 86400000 && !unique.has(warning.name)) unique.set(warning.name, warning);
      }
    }
    return [...unique.values()];
  }
  function addLink(host, text, url) {
    try {
      const address = new URL(url);
      if (address.protocol !== 'https:') return;
      const a = node('a', text);
      a.href = address.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      host.append(a);
    } catch { /* Leave the dated notice readable even without a link. */ }
  }
  const dates = row => [row.start, row.end].filter(Boolean).join(' 〜 ');
  function drawRoads(active, soon, links, asOf) {
    roads.replaceChildren();
    if(window.TNRoad51?.failed)roads.append(node('p',asOf ? '最新の規制情報を取得できません。前回確認した予定です。' : '規制情報を取得できません。道路情報で確認してください。'));
    for (const [title, list] of [['規制予定時間内', active], ['48時間以内に始まる規制予定', soon]]) {
      if (!list.length) continue;
      roads.append(node('h3', title));
      for (const entry of list) {
        const card = document.createElement('article');
        card.append(node('strong', entry.title), node('span', dates(entry)), node('p', entry.detail));
        if(entry.publisher)card.append(node('span','出典　'+entry.publisher));
        if(entry.original)addLink(card, '規制の原本を開く ↗', entry.original);
        if(entry.url!==entry.original)addLink(card, '発表元を見る ↗', entry.url);
        roads.append(card);
      }
    }
    if (active.length || soon.length) {
      const note = asOf ? asOf + ' 時点で公表された予定の抜粋です。' : '公表された予定の抜粋です。';
      roads.append(node('p', note + '実際の規制状況は道路交通情報でご確認ください。'));
    }
    if (links.length) {
      const nav = document.createElement('div');
      nav.className = 'briefLinks';
      for (const item of links) addLink(nav, item.title + ' ↗', item.url);
      roads.append(nav);
    }
  }
  function setLine(i, kind = '', label = '', text = '', time = '') {
    const row = lines[i];
    row.hidden = !kind;
    row.dataset.kind = kind;
    [label, text, time].forEach((value, k) => {
      if (row.children[k].textContent !== value) row.children[k].textContent = value;
    });
  }
  // The dot means unread. Reading the panel never changes the underlying
  // warning or invokes recovery. Only the incident type and timestamp persist.
  const readKey = 'tn.brief.read.v1';
  let read = '', opened = '';
  try { read = localStorage.getItem(readKey) || ''; } catch { /* private browsing */ }
  function incident() {
    const state = signal?.dataset.state;
    if (state === 'unknown') return 'unknown';
    if (state !== 'stale') return '';
    // The visible age changes every hour. Use the event timestamp instead.
    const at = typeof evData !== 'undefined' && evData?.at || signal.textContent;
    return 'stale:' + (String(at).match(/\d{4}-\d\d-\d\d[ T]\d\d:\d\d(?::\d\d)?/)?.[0] || '');
  }
  function markRead(id) {
    if (read === id) return;
    read = id;
    try {
      if (id) localStorage.setItem(readKey, id);
      else localStorage.removeItem(readKey);
    } catch { /* retain the in-memory acknowledgement */ }
  }
  function badge() {
    const id = incident(), unread = !!id && id !== read;
    toggle.classList.toggle('hasSignal', unread);
    toggle.setAttribute('aria-label', '気象・道路情報を詳しく見る' + (unread ? '、イベントの更新状況に注意' : ''));
  }
  window.addEventListener('storage', e => {
    if (e.key === readKey || e.key === null) {
      read = e.newValue || '';
      badge();
    }
  });
  let lastWeather, lastWarnings, lastRoads;
  function refresh() {
    const source = window.TNRoad51;
    const asOf = source?.asOf;
    const active = source?.active?.() || [], soon = source?.upcoming?.() || [], links = source?.links || [];
    const alert = notices();
    const sky = typeof bannerWeatherHTML === 'function' ? bannerWeatherHTML() : '';
    if (lastWeather !== sky) {
      // The same app renderer supplies data-rain and data-wx-retry; app.js
      // delegates them to the existing forecast dialog and retry action.
      weather.innerHTML = sky;
      lastWeather = sky;
    }
    const signature = JSON.stringify(alert);
    if (signature !== lastWarnings) {
      lastWarnings = signature;
      warnings.replaceChildren();
      if (alert.length) {
        warnings.append(node('h3', '大阪市の警報・注意報'));
        for (const item of alert) {
          const line = node('p', item.name);
          line.append(node('time', stamp(item.at) + ' 発表'));
          warnings.append(line);
        }
        addLink(warnings, '気象庁で確認 ↗', 'https://www.jma.go.jp/bosai/warning/#area_type=class20s&area_code=2710000');
      }
    }
    const schedule = JSON.stringify([active, soon, links, asOf,source?.failed]);
    if (schedule !== lastRoads) {
      lastRoads = schedule;
      drawRoads(active, soon, links, asOf);
    }
    const first = active[0] || soon[0], count = active.length + soon.length;
    const name = first && first.title + (count > 1 ? ' ほか' + (count - 1) + '件' : '');
    const hasForecast = document.querySelector('#panesTop .bncard .bnwx');
    const summary = [];
    if (alert.length) {
      const top = alert[0];
      summary.push(['alert', '大阪市', top.name + (alert.length > 1 ? ' ほか' + (alert.length - 1) + '件' : ''), stamp(top.at)]);
    }
    if (first) {
      const date = active.length ? first.end + 'まで' : first.start + 'から';
      summary.push(['road', active.length ? '規制予定' : '近日予定', name, alert.length || !hasForecast && sky ? date : '']);
    }
    if (!hasForecast && summary.length < 2 && sky) {
      const temp = weather.querySelector('.bnbig')?.textContent || '気温';
      const line = weather.querySelector('.wxForecast')?.textContent || weather.querySelector('small')?.textContent;
      summary.push(['weather', temp, line]);
    }
    if (first && summary.length < 2) summary.push(['period', '', dates(first)]);
    if (!summary.length) summary.push(['road', '道路情報', '公式サイトで確認']);
    for (let i = 0; i < 2; ++i) setLine(i, ...(summary[i] || []));
    if (signal?.dataset.state === 'ok') markRead('');
    badge();
  }
  function show(open, focus = false) {
    if (!open && sheet.hidden) return;
    if (open) {
      if (document.body.classList.contains('dockOpen')) byId('fabMenu')?.click();
      refresh();
      opened = incident();
      content.scrollTop = 0;
    } else {
      // Never acknowledge a different incident that arrived while open.
      if (opened && opened === incident()) markRead(opened);
      opened = '';
      badge();
    }
    sheet.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (focus) (open ? close : toggle).focus({preventScroll:true});
  }

  dock.insertBefore(bar, fold);
  bar.append(fold);
  dock.insertBefore(sheet, byId('tabs'));
  // Keep the actual admin control, recovery link and its event handlers.
  if (signal) content.append(signal);
  document.body.classList.add('dock51');
  toggle.addEventListener('click', () => show(sheet.hidden, true));
  close.addEventListener('click', () => show(false, true));
  sheet.addEventListener('click', e => { if (e.target.closest('[data-rain]')) show(false, true); });
  const outside = e => { if (!sheet.contains(e.target) && !toggle.contains(e.target)) show(false); };
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('focusin', outside);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !sheet.hidden && !signal?.querySelector('.tnSignal[aria-expanded=true]')) {
      e.preventDefault();
      show(false, true);
    }
  }, true);
  const observer = new MutationObserver(refresh);
  for (const el of [byId('sub'), byId('panesTop')]) if (el) observer.observe(el, {childList:true});
  if (signal) observer.observe(signal, {attributes:true, attributeFilter:['data-state']});
  if (typeof window.refreshBannerWeather === 'function') {
    const original = window.refreshBannerWeather;
    window.refreshBannerWeather = function(...args) {
      const result = original.apply(this, args);
      refresh();
      return result;
    };
  }
  window.addEventListener('tn-road51', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.setInterval(() => { if (!document.hidden) refresh(); }, 60000);
  refresh();
})();
