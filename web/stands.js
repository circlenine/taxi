/* One set of stand columns for records, long fares and the pin map.
   Only filtered in-memory rides are read. No new requests or persistent data. */
(() => {
  'use strict';
  const dock = document.getElementById('taxiDock');
  if (!dock) return;
  const recordsView = window.mnRides_, longView = window.mnPlace_;
  const expanded = {in:false,g:true};
  const groups = {in:[],g:[],map:[]};
  const previewSize = 3;

  function standSummary(rows, title, page) {
    // Use the map's exact pin-name grouping. Missing locations remain visible
    // rather than getting combined into a fictitious pin or silently dropped.
    const {hit,miss} = mapGroups(rows);
    const list = hit.concat(Object.keys(miss).map(key => ({key, rows:miss[key], missing:true})));
    const unnamed = rows.filter(row => !row.place);
    if (unnamed.length) list.push({key:'乗り場未入力',rows:unnamed,unnamed:true});
    list.sort((a,b) => b.rows.length - a.rows.length);
    groups[page] = list;
    if (!list.length) return '';
    const all = page !== 'in' || list.length <= previewSize;
    const markup = list.map((item,i) => {
      const key = esc(item.key);
      const avg = pinStats_(item);
      const register = page === 'map' && item.missing && !item.unnamed ? '<button class="mini set" type="button" data-pinset="' + key +
        '" aria-label="' + key + 'の位置を登録">登録</button>' : '';
      const map = item.unnamed ? '<span>乗り場未入力</span>' :
        '<a class="tnPin" href="' + esc(mapUrl(item.key)) + '" target="_blank" rel="noopener noreferrer" aria-label="' +
        key + 'の位置を見る"><span aria-hidden="true">📍</span><span>' + key + '</span></a>';
      const details = '<button type="button" class="pmore" data-tn-place-detail="' + i + '" aria-label="' +
        key + 'の乗車記録を見る">詳細</button>';
      return '<tr><td>' + map +
        (item.missing && page !== 'map' ? '<small>位置未登録</small>' : '') + '</td><td>' + item.rows.length +
        '</td><td>' + avg.waitCell + '</td><td>' + avg.fareCell + '</td><td>' + details + register + '</td></tr>';
    });
    const id = 'tn-places-' + page;
    const toggle = all ? '' : '<button type="button" class="tnShowPlaces" aria-expanded="' + expanded[page] +
      '" aria-controls="' + id + '" data-tn-total="' + list.length + '">' + toggleLabel(list.length,expanded[page]) + '</button>';
    const table = '<div class="standtable"><table aria-label="' + esc(title) + '"><thead><tr>' +
      ['乗り場','件数','平均待ち','平均運賃',page === 'map' ? '操作' : '明細'].map(h => '<th scope="col">' + h + '</th>').join('') +
      '</tr></thead><tbody>' + markup.slice(0,previewSize).join('') + '</tbody>' +
      '<tbody id="' + id + '"' + (!all && !expanded[page] ? ' hidden' : '') + '>' +
      markup.slice(previewSize).join('') + '</tbody></table></div>';
    if (page === 'map') return table;
    return '<section class="card standlist tnPlaces" data-tn-places="' + page + '"><h2>' + esc(title) + '</h2>' +
      table + toggle + '<p class="note">'+(page==='in'?'件数は特別日や催事も含む全記録。':'件数は通常の乗車のみ。')+'平均は特別日・催事・バラシ・離脱を除き、分かる値だけを集計。</p></section>';
  }
  function toggleLabel(count, open) {
    return open ? '上位' + previewSize + 'か所に戻す' : '全' + count + 'か所を見る';
  }
  if (typeof recordsView === 'function' && typeof longView === 'function' &&
      typeof mapGroups === 'function' && typeof pinStats_ === 'function') {
    window.mnRides_ = function (rows) {
      const sheet = recordsView.apply(this, arguments);
      if (tab !== 'in' || !rows.length) return sheet;
      return (window.TNProgramme?.evidence(rows) || '') + standSummary(rows,'乗り場別の実績','in') + sheet;
    };
    window.mnPlace_ = function (rows,title,pick) {
      if (tab === 'g' && typeof pick === 'function') {
        const summary = standSummary(rows.filter(pick),title,'g');
        if (summary) return summary;
      }
      return longView.apply(this, arguments);
    };
    // A cached review session can reach its first paint before this file loads.
    const existing = document.querySelector('#panesTop .tnLedger');
    if (existing && !document.querySelector('#panesTop .tnPlaces') && typeof visible === 'function') {
      existing.insertAdjacentHTML('beforebegin',standSummary(visible(),'乗り場別の実績','in'));
      if (typeof foldWire === 'function' && existing.previousElementSibling?.matches('.tnPlaces')) foldWire(existing.previousElementSibling);
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest?.('.tnShowPlaces,[data-tn-place-detail]');
    if (!button) return;
    const card = button.closest('.tnPlaces');
    if (!card) return;
    const page = card.dataset.tnPlaces;
    if (button.classList.contains('tnShowPlaces')) {
      const target = document.getElementById(button.getAttribute('aria-controls'));
      if (!target) return;
      const open = target.hidden;
      target.hidden = !open;
      expanded[page] = open;
      button.setAttribute('aria-expanded',String(open));
      button.textContent = toggleLabel(button.dataset.tnTotal,open);
      if (!open && card.getBoundingClientRect().top < 0) card.scrollIntoView({block:'start'});
      return;
    }
    const group = groups[page]?.[Number(button.dataset.tnPlaceDetail)];
    if (!group) return;
    const avg = pinStats_(group);
    const rides = group.rows.slice().sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')) ||
      ledgerEarlier_(b)-ledgerEarlier_(a));
    const lines = rides.map(row => {
      const date = /^\d{4}-\d\d-\d\d$/.test(row.date) ? row.date.slice(0,4)+'/'+fmtD(row.date) : '日付不明';
      const slot = ledgerClock_(row.dep,0);
      const wait = isUnk(row.wait) ? '待ち不明' : '待ち' + esc(row.wait) + '分';
      const fare = isLeave_(row) ? '離脱' : hasFare(row) ? yen(+row.fare) : '運賃不明';
      return '<li><span>' + date + '</span><b>' + esc(slot) + '</b><span>' + wait + '</span><strong>' + fare +
        '</strong><small>' + esc(hanName_(row.who) || '—') + '　' + (ledgerMap_(row.rawPlace || row.place) || '乗り場未入力') +
        (row.method ? ' ・ ' + esc(row.method) : '') + '</small></li>';
    });
    popBox_(group.key + '（' + rides.length + '件）',
      '<p class="tnStandAvg">通常日の平均待ち ' + avg.wait + '　平均運賃 ' + avg.fare + '</p>' +
      '<ul class="tnStandDetail">' + lines.join('') + '</ul>');
    const close = document.querySelector('.tnStandDetail')?.closest('.modalbox')?.querySelector('#pbClose');
    close?.focus({preventScroll:true});
    close?.addEventListener('click',() => button.focus({preventScroll:true}),{once:true});
  });

  // Watch the narrow scrolling regions, not every row. The hint never catches
  // touches, changes table geometry, or covers the navigation buttons.
  const selectors = '.scroll,.ledgerTable,.standtable,.mnsegment,.tblwrap,.graphScroll,[data-tn-scroll]';
  const hint = document.createElement('div');
  hint.id = 'tnSwipeGuide';
  hint.setAttribute('aria-hidden','true');
  hint.innerHTML = '<b>↔</b>左右にスクロール<span><i></i></span>';
  const help = document.createElement('span');
  help.id = 'tnSwipeHelp';
  help.hidden = true;
  help.textContent = '左右にスクロールできます。キーボードでは左右の矢印キーを使います。';
  document.body.append(hint,help);
  const thumb = hint.querySelector('i');
  const tracked = new Map();
  let frame=0, timer, current, pending;
  const schedule = () => { if (!frame) frame=requestAnimationFrame(update); };
  const resize = window.ResizeObserver ? new ResizeObserver(schedule) : null;

  function describe(node, state, overflow) {
    if (overflow === state.described) return;
    state.described = overflow;
    if (overflow) {
      state.focusAdded = !node.hasAttribute('tabindex');
      if (state.focusAdded) node.tabIndex = 0;
    } else if (state.focusAdded && node.tabIndex === 0) node.removeAttribute('tabindex');
    const ids = (node.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== help.id);
    if (overflow) ids.push(help.id);
    if (ids.length) node.setAttribute('aria-describedby',ids.join(' '));
    else node.removeAttribute('aria-describedby');
  }
  function attach(node) {
    if (tracked.has(node)) return;
    tracked.set(node,{seen:false,described:false});
    resize?.observe(node);
    if (node.firstElementChild) resize?.observe(node.firstElementChild);
  }
  function scan(root) {
    // Keep the map's existing registration action and heading. Missing pins
    // can be compared with the rest even when the basemap is unavailable.
    if (typeof tab !== 'undefined' && tab === 'map' && root.matches('.card,body,#panes')) {
      const extra = root.querySelector('.misslist [data-pinset]')?.closest('.misslist');
      if (extra && extra.parentElement && typeof mapRows === 'function') {
        const names = new Set([...extra.querySelectorAll('[data-pinset]')].map(b => b.dataset.pinset));
        const missing = mapRows().filter(r => names.has(r.place));
        if (missing.length) {
          const parent = extra.parentElement;
          parent.classList.add('standlist','tnPlaces');
          parent.dataset.tnPlaces = 'map';
          extra.outerHTML = standSummary(missing,'位置が未登録の乗り場','map');
        }
      }
    }
    if (root.matches(selectors)) attach(root);
    root.querySelectorAll(selectors).forEach(attach);
    schedule();
  }
  function hide() {
    clearTimeout(timer);
    current = null;
    hint.classList.remove('shown');
  }
  function update() {
    frame = 0;
    const blocked = document.documentElement.classList.contains('tn-guiding') || document.hidden ||
      document.body.classList.contains('dockOpen') || document.querySelector('dialog[open],.modal:not([hidden]),.toast');
    const top = Math.max(0,document.getElementById('hdr')?.getBoundingClientRect().bottom || 0);
    const bottom = dock.getBoundingClientRect().top;
    let entering = null;
    for (const [node,state] of tracked) {
      if (!node.isConnected) {
        resize?.unobserve(node);
        if (node.firstElementChild) resize?.unobserve(node.firstElementChild);
        tracked.delete(node);
        continue;
      }
      const overflow = node.clientWidth > 0 && node.scrollWidth > node.clientWidth+2 &&
        /^(auto|scroll)$/.test(getComputedStyle(node).overflowX);
      describe(node,state,overflow);
      const rect = overflow && node.getBoundingClientRect();
      const seen = !blocked && rect && Math.min(rect.bottom,bottom)-Math.max(rect.top,top) >= Math.min(40,rect.height/2);
      if (seen && !state.seen) entering = node;
      state.seen = !!seen;
    }
    const active = tracked.get(pending)?.seen ? pending : entering;
    pending = null;
    if (!active) {
      if (current && !tracked.get(current)?.seen) hide();
      return;
    }
    current=active;
    const width = active.clientWidth / active.scrollWidth;
    const left = Math.max(0,Math.min(1-width, active.scrollLeft / active.scrollWidth));
    thumb.style.width = (100*width) + '%';
    thumb.style.left = (100*left) + '%';
    hint.classList.add('shown');
    clearTimeout(timer);
    timer = setTimeout(hide,1900);
  }
  function interact(event) {
    const element = event.target;
    const sheetHead = element.closest?.('.tnSheetHead');
    const match = sheetHead ? sheetHead.nextElementSibling : element.closest?.(selectors);
    if (match) { pending=match; schedule(); }
    else if (event.type === 'scroll' && (element === document || element === window || element === document.documentElement)) schedule();
  }
  scan(document.body);
  new MutationObserver(changes => {
    for (const change of changes) {
      // Text swaps in the clock, face and race animations need no measurements.
      if (change.target.closest?.('#tnRace,#hclock,#hFace,.leaflet-pane,#tnSwipeGuide')) continue;
      for (const added of change.addedNodes) if (added.nodeType === 1) scan(added);
      if (change.removedNodes.length && !change.target.isConnected) continue;
      if (change.removedNodes.length && !change.addedNodes.length) schedule();
    }
  }).observe(document.body,{childList:true,subtree:true});
  if (resize) resize.observe(dock);
  document.addEventListener('scroll',interact,{capture:true,passive:true});
  document.addEventListener('pointerdown',interact,{capture:true,passive:true});
  document.addEventListener('focusin',interact,true);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
})();
