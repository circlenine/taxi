// The duty card uses the existing shifts(d,n) overrides. A roster entry alone
// is never displayed as confirmation that a driver has started work.
(() => {
  'use strict';
  const lane = document.getElementById('panesTop');
  if (!lane || typeof crewToday !== 'function' || typeof bizToday !== 'function') return;
  const active = () => ME?.user?.id && !ME.accountSignal?.aborted;
  const canonical = value => {
    const key = crewKey_(value).replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96))
      .replace(/(クン|サン|様)$/, '');
    return crewKey_(key === 'ジン' ? 'ジンキチ' : key === 'ダイキチ' ? 'ダイスケ' : key);
  };
  function self() {
    if (!active()) return '';
    const name = canonical(names[ME.user.id] || ME.profile?.display_name);
    // No substring matching or default driver when profiles are missing or ambiguous.
    if (!CREW.some(c => c.n === name) ||
        Object.keys(names).some(id => id !== ME.user.id && canonical(names[id]) === name)) return '';
    return name;
  }

  // The settings panel, the initial fetch and quick actions use one date, even
  // after midnight. Derive the rota from the calendar date of that workday.
  shiftDay_ = bizToday;
  crewToday = function(now = new Date()) {
    const date = new Date(bizToday(now) + 'T12:00:00');
    const overrides = shiftMap_(now);
    return CREW.filter(c => overrides[c.n] ?? !crewOff_(c.han, date)).map(c => c.n);
  };
  const dayLabel = day => day.slice(5).split('-').map(Number).join('/') + '営業分';
  let generation = 0, saving = false, syncedDay = '', visibleDay = '', errorText = '', timer;
  const nameTag = n => '<b style="color:' + ucol(n) + '">' + esc(n) + '</b>';
  function paint() {
    const card = lane.querySelector('.bncrew');
    if (!card || !active()) return;
    const now = new Date(), day = bizToday(now), name = self(), duties = shiftMap_(now);
    const list = crewToday(now), synced = syncedDay === day;
    const mine = name && duties[name];
    const state = !name ? '名前を確認できません' : saving ? '保存中…' :
      mine === true ? '出勤中' : mine === false ? '退勤済み' : list.includes(name) ? '出勤予定' : '休み予定';
    const button = (value, label) => '<button type="button" class="duty-action" data-duty="' + (value ? 'on' : 'off') +
      '" aria-label="' + esc(name || '自分') + 'の' + label + '" aria-pressed="' + (mine === value) + '"' +
      (!name || saving ? ' disabled' : '') + '>' + label + '</button>';
    const roster = (label, people) => people.length ?
      '<div class="duty-list"><small>' + label + ' ' + people.length + '人</small><span>' +
      people.map(nameTag).join('・') + '</span></div>' : '';
    // Keep the existing group editor and its delegated controls intact.
    const editor = card.querySelector('.bncrewe');
    const localOnly = !synced ? false : Object.keys(duties).some(n =>
      !shiftRows.some(r => r.d === day && r.n === n));
    const status = saving ? '' : errorText || (shiftLocalOnly ? 'この端末のみ。共有するにはもう一度押してください。' :
      localOnly ? 'この端末のみの変更を含みます。' : !synced ? '勤務状況を確認中…' : '');
    const header = document.createElement('div');
    header.className = 'duty-summary';
    header.innerHTML = '<div class="duty-bar"><div role="status">' + nameTag(name || '自分') +
      '<small><span>' + dayLabel(day) + '</span><span>・' + state + '</span></small></div>' +
      button(true, '出勤') + button(false, '退勤') +
      '<button type="button" id="crewEdit" class="bncrewb" aria-expanded="' + !!editor + '">' +
      (editor ? '閉じる' : '設定') + '</button></div>' +
      roster('出勤', list.filter(n => duties[n] === true)) +
      roster('予定', list.filter(n => duties[n] == null)) +
      (!list.length ? '<small>出勤・予定ともに0人</small>' : '') +
      (status ? '<small role="status" class="duty-note">' + status + '</small>' : '');
    card.dataset.dutyDay = day;
    card.dataset.dutyName = name;
    if (editor) {
      for (const b of editor.querySelectorAll('[data-crewt]')) {
        const on = list.includes(b.dataset.crewt);
        b.disabled = saving;
        b.classList.toggle('on', on);
        b.querySelector('i').textContent = on ? '出勤' : '休み';
      }
      editor.querySelector('#crewReset').disabled = saving;
      editor.querySelector('.crewnt').textContent = '勤務表の修正は全員に適用されます。16時に営業日が変わります。';
    }
    card.replaceChildren(header);
    if (editor) card.appendChild(editor);
  }

  let reading;
  loadShifts = async function() {
    if (!active() || saving) return;
    const user = ME, day = bizToday();
    if (reading?.user === user && reading.day === day && reading.request === generation) return;
    const request = ++generation;
    reading = {user, day, request};
    const current = () => active() && user === ME && request === generation && day === bizToday();
    try {
      const {data, error} = await readWithTimeout_(db.from('shifts').select('d,n,onduty').eq('d', day).limit(40));
      if (!current()) return;
      if (error || !Array.isArray(data)) throw Error();
      // Canonical rows win over pre-rename aliases irrespective of database order.
      shiftRows = data.filter(r => r.d === day && typeof r.onduty === 'boolean')
        .sort((a,b) => Number(a.n === canonical(a.n)) - Number(b.n === canonical(b.n)))
        .map(r => ({d:day, n:canonical(r.n), onduty:r.onduty}));
      syncedDay = day;
      errorText = '';
    } catch (_) {
      if (!current()) return;
      errorText = '共有状況を取得できません。勤務表と端末の情報を表示中です。';
    } finally {
      if (reading?.request === request) reading = null;
    }
    paint();
  };

  async function setDuty(n, next) {
    if (!active() || saving || !CREW.some(c => c.n === n)) return;
    const day = bizToday(), user = ME;
    ++generation;
    saving = true;
    errorText = '';
    paint();
    const row = {d:day, n, onduty:next};
    let shared = false;
    try {
      const result = await readWithTimeout_(db.from('shifts').upsert(
        {...row, user_id:user.user.id, updated_at:new Date().toISOString()}, {onConflict:'d,n'}));
      shared = !result.error;
    } catch (_) { /* Keep the existing device-only fallback visible. */ }
    saving = false;
    if (!active() || user !== ME) return;
    if (day !== bizToday()) { paint(); resume(); return; }
    const local = shiftLoc_(day);
    local[n] = next;
    shiftLocSet_(day,local);
    if (shared || shiftLoc_(day)[n] === next) {
      shiftRows = shiftRows.filter(r => r.d !== day || canonical(r.n) !== n);
      shiftRows.push(row);
      shiftLocalOnly = !shared;
    } else {
      errorText = '保存を確認できません。通信をご確認ください。';
    }
    paint();
    if (shared && syncedDay !== day) loadShifts();
  }
  shiftToggle_ = n => setDuty(n, !crewToday().includes(n));
  const reset = shiftReset_;
  shiftReset_ = async function() {
    if (saving || !active()) return;
    ++generation;
    saving = true;
    try { await reset(); } finally { saving = false; paint(); resume(); }
  };
  lane.addEventListener('click', event => {
    if (event.target.closest?.('#crewEdit,#crewReset')) grab();
    const button = event.target.closest?.('.bncrew [data-duty]');
    if (!button || button.disabled || saving) return;
    const card = button.closest('.bncrew'), name = self();
    if (!name || name !== card.dataset.dutyName || card.dataset.dutyDay !== bizToday()) {
      paint(); resume(); return;
    }
    setDuty(name, button.dataset.duty === 'on');
  });

  function resume() {
    clearTimeout(timer);
    if (!active() || document.hidden) return;
    const day = bizToday();
    if (day !== visibleDay) {
      visibleDay = day;
      shiftLocalOnly = false;
      errorText = '';
      paint();
    }
    timer = setTimeout(resume, Math.max(100, Date.parse(day + 'T16:00:00+09:00') + 86400000 - Date.now()));
    loadShifts();
  }
  // Only update the duty block so neither a form draft nor the bulletin restarts.
  new MutationObserver(() => {
    if (!lane.querySelector('.bncrew')) return;
    paint();
    if (!timer || visibleDay !== bizToday()) resume();
  }).observe(lane, {childList:true});
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', e => { if (e.persisted) resume(); });
  window.addEventListener('online', resume);
  resume();
})();
