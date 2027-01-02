/* Dashboard presentation. All reports derive from the authenticated in-memory records.
   The chart stand and the selected hour never mutate the persisted dashboard filter. */
(() => {
  'use strict';
  if (typeof paneG !== 'function' || typeof wire !== 'function' || typeof ledgerRide_ !== 'function') return;
  const initial = ''; // Open comparisons on all stands, even when a single stand has no activity.
  const byId = id => document.getElementById(id);
  const selected = value => value ? ' selected' : '';
  const didLeave = r => isLeave_(r) || String(r.method || '').trim() === '離脱';
  const known = r => hasFare(r) && Number.isFinite(+r.fare) && +r.fare >= 0 && !didLeave(r);
  const hasTime = r => hasDep(r) && Number.isFinite(+r.dep) && +r.dep >= 0 && +r.dep < 48;
  const timeKey = r => {
    if (!hasTime(r)) return null;
    const minutes = Math.round(+r.dep * 60);
    return minutes < 420 ? minutes + 1440 : minutes;
  };
  const timeText = n => (n >= 1440 ? '翌' : '') + pad(Math.floor(n / 60) % 24) + ':' + pad(n % 60);
  const windowText = h => timeText(h * 60) + '〜' + pad(h % 24) + ':59';
  const spanText = rs => {
    const times = rs.filter(known).map(timeKey).filter(t => t !== null).sort((a,b) => a-b);
    if (!times.length) return '発車時刻不明';
    const first = times[0], last = times[times.length-1];
    return '発車 ' + timeText(first) + (first === last ? '' : '〜' + timeText(last));
  };
  const source = {
    form: paneInNew, wire, pick: bestTimeCard, ledger: mnRides_
  };
  let formOpen = false, previousTab = '', graphPlace = initial, ratioPick = '';
  let chartSpots = [], timeGroups = new Map(), standDetails = [], ledgerObserver;
  let resizeChart = 0;
  let showSparseLine = false;
  let ledgerSort = {index:1, dir:-1}, ledgerOffset = 0;
  // Dense plots are easier to read with individual amounts available on tap.
  scOpt.label = false;

  paneInNew = function() {
    return source.form().replace('<div class="card">','<div class="card" id="tnRecordForm">')
      .replace('<h2>新規の記録</h2>', '<h2>' + (editId ? '記録を修正' : '新規の記録') + '</h2>');
  };
  bestTimeCard = function(rows, noFilter) {
    const content = source.pick(rows, noFilter);
    if (tab !== 'in' || noFilter || content) return content;
    return '<div class="card tnEmptyFilter">' + filterChips(true) +
      '<p class="note">この条件では、発車時刻が分かる乗車記録がありません。</p></div>';
  };

  // The native picker still handles taps, keyboard selection and VoiceOver.
  // A separate label may wrap to several lines without covering the arrow.
  function fitPicker(id, label) {
    const select = byId(id);
    if (!select || select.closest('.tnChoice')) return;
    const frame = document.createElement('span');
    frame.className = 'tnChoice';
    const value = document.createElement('span');
    value.setAttribute('aria-hidden','true');
    const update = () => { value.textContent = select.selectedOptions[0]?.textContent || label; };
    update();
    select.setAttribute('aria-label',label);
    select.addEventListener('change',update);
    select.before(frame);
    frame.append(value,select);
  }

  // One aligned sheet row per ride. Only the inner sheet can scroll sideways.
  const headers = ['名前','営業日','付け時刻','待ち時間','発車時刻','運賃','乗車場所','種類','メモ'];
  const columnKeys = ledgerFields_.map(([key]) => key);
  const columnLabels = ['名前','営業日','付け時刻','待ち時間','発車時刻','運賃','乗り場','種類','メモ'];
  const shortLabels = ['名','営業日','付け','待ち','発車','運賃','乗り場','種類','メモ'];
  const columnMemory = new Map();
  function preferenceKey() {
    return typeof accountKey_ === 'function' ? accountKey_('taxinote.ledger.columns.v1') : 'taxinote.ledger.columns.v1';
  }
  function readColumns() {
    const key = preferenceKey();
    if (columnMemory.has(key)) return columnMemory.get(key);
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      const columns = columnKeys.filter(k => Array.isArray(stored) && stored.includes(k));
      if (columns.length) return columns;
    } catch (_) {}
    return columnKeys;
  }
  function columnControls(columns) {
    return '<div class="tnLedgerTitle"><h2>乗車記録一覧</h2>' +
      '<button type="button" class="tnColumnsBtn" aria-expanded="false" aria-controls="tnColumns">' +
      '<svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="1.5" y="2.5" width="15" height="13" rx="2"/><path d="M6.5 3v12m5-12v12"/></svg>' +
      '表示列 <span>' + columns.length + '/9</span></button></div>' +
      '<div id="tnColumns" hidden role="group" aria-label="表示する列">' +
      '<div class="tnColumnGrid">' + columnKeys.map((key,i) =>
        '<label><input type="checkbox" value="' + key + '"' + (columns.includes(key) ? ' checked' : '') + '>' + columnLabels[i] + '</label>'
      ).join('') + '</div><div class="tnColumnActions">' +
      '<button type="button" data-columns="core">主要5列</button><button type="button" data-columns="all">すべて表示</button>' +
      '<button type="button" data-columns="close">完了</button></div><small role="status"></small></div>';
  }
  function columnStyle(columns, rows) {
    // The header and every row use one grid. Text fields take the extra width.
    const widths = columns.map(k => 'var(--col-' + k + ')');
    const hasText = columns.some(k => columnKeys.indexOf(k) >= 6);
    const tracks = columns.map((k,i) => {
      if (k === 'who' || (hasText && columnKeys.indexOf(k) < 6)) return widths[i];
      const weight = k === 'memo' ? 1.3 : k === 'method' ? 0.6 : 1;
      return 'minmax(' + widths[i] + ',' + weight + 'fr)';
    });
    // Allow extra digits and thousands separators even with just one column visible.
    const high = columns.includes('fare') ? rows.reduce((max,r) => known(r) ? Math.max(max,+r.fare) : max,0) : 0;
    const fareWidth = Math.max(84, yen(high).length * 10 + 12);
    return '--col-fare:' + fareWidth + 'px;--sheet-width:calc(' + widths.join(' + ') + ');--sheet-cols:' + tracks.join(' ');
  }
  const valueAt = [
    r => hanName_(r.who), r => r.date || '', r => isUnk(r.wait) || !hasTime(r) ? null : ledgerEarlier_({dep:(+r.dep - (+r.wait)/60 + 24) % 24}),
    r => isUnk(r.wait) ? null : +r.wait, r => hasTime(r) ? ledgerEarlier_(r) : null,
    r => hasFare(r) ? +r.fare : null, r => r.rawPlace || r.place, r => r.method, r => r.note
  ];
  const collate = new Intl.Collator('ja', {numeric:true});
  const compare = (a,b) => {
    const value = valueAt[ledgerSort.index];
    const k = value(a), l = value(b);
    if (k == null || l == null) return Number(k == null) - Number(l == null);
    const diff = typeof k === 'number' ? k - l : collate.compare(k,l);
    return diff * ledgerSort.dir || ledgerEarlier_(b) - ledgerEarlier_(a);
  };
  const ledgerMarkup = (rows, columns = readColumns()) => {
    if (!columns.includes(columnKeys[ledgerSort.index])) ledgerSort = {index:1,dir:-1};
    const days = new Map();
    for (const row of rows) {
      if (!days.has(row.date)) days.set(row.date, []);
      days.get(row.date).push(row);
    }
    const labels = ledgerFields_.map(([name], index) => {
      if (!columns.includes(name)) return '';
      const code = shortLabels[index];
      const on = ledgerSort.index === index;
      const direction = on ? ledgerSort.dir > 0 ? 'ascending' : 'descending' : 'none';
      const note = index === 1 ? '営業日順' : '営業日ごとに' + headers[index] + '順';
      return '<span role="columnheader" aria-sort="' + direction + '" class="lr-' + name + '">' +
        '<button type="button" data-tn-sort="' + index + '" aria-label="' + note + 'に並べ替える" title="' + note + '">' +
        code + (on ? '<i aria-hidden="true">' + (ledgerSort.dir > 0 ? '↑' : '↓') + '</i>' : '') + '</button></span>';
    }).join('');
    const dayList = [...days.keys()].sort((a,b) => String(b || '').localeCompare(String(a || '')));
    if (ledgerSort.index === 1 && ledgerSort.dir === 1) dayList.reverse();
    const parts = dayList.map(d => {
      const rides = days.get(d).sort(compare);
      const paid = rides.filter(known);
      const leave = rides.filter(didLeave).length;
      const missing = rides.length - leave - paid.length;
      const sum = paid.reduce((n,r) => n + +r.fare, 0);
      const title = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(0,4)+'年'+ledgerDate_(d) : '営業日不明';
      const count = [rides.length + '件', missing && '運賃不明' + missing + '件', leave && '離脱' + leave + '件'].filter(Boolean).join('・');
      return '<section role="rowgroup" class="ledgerDay" aria-label="' + esc(title) + '"><div class="lr-total" role="row">' +
        '<div role="cell" aria-colspan="' + columns.length + '"><b>' + esc(title) + '</b><span>' + count + '</span>' +
        (columns.includes('fare') ? '<strong>' + (paid.length ? yen(sum) : '合計なし') + '</strong>' : '') + '</div></div>' +
        rides.map(row => ledgerRide_(row,columns)).join('') + '</section>';
    }).join('');
    return '<div class="tnSheet" role="table" aria-label="営業日ごとの乗車記録" style="' + columnStyle(columns,rows) + '">' +
      '<div class="tnSheetHead"><div class="ledgerLine ledgerLabels" role="row">' + labels + '</div></div>' +
      '<div class="ledgerTable" tabindex="0" role="group" aria-label="乗車記録の明細">' + parts + '</div></div>';
  };
  mnRides_ = function(rows) {
    if(tab !== 'in') return source.ledger(rows);
    const columns = readColumns();
    return '<section class="card ledgerCard tnLedger">' + columnControls(columns) +
      '<p class="tnLedgerHint">見出しをタップして並べ替え<span class="tnSwipe">　左右にスワイプで他の列を表示</span></p>' +
      ledgerMarkup(rows,columns) + '</section>';
  };

  // A fixed selector remains available even when the advanced filters are closed.
  function chartPicker(filtered) {
    const counts = new Map();
    for (const r of filtered) {
      const stand = r.place || '';
      if (!stand || !known(r) || !hasTime(r)) continue;
      const key = pkey(stand);
      if (!counts.has(key)) counts.set(key, {name:stand,n:0});
      counts.get(key).n++;
    }
    chartSpots = [...counts.values()].sort((a,b) => b.n-a.n || collate.compare(a.name,b.name));
    if (graphPlace && !counts.get(pkey(graphPlace))) chartSpots.unshift({name:graphPlace,n:0});
    const choices = chartSpots.map(s =>
      '<option value="' + esc(s.name) + '"' + selected(pkey(s.name) === pkey(graphPlace)) + '>' +
      esc(s.name) + '（' + s.n + '件）</option>').join('');
    return '<div class="tnGraphPicker"><label for="scpSel">乗り場</label>' +
      '<select class="fsel" id="scpSel"><option value=""' + selected(!graphPlace) + '>すべての乗り場</option>' +
      choices + '</select><input type="search" autocomplete="off" aria-label="乗り場を検索" ' +
      'id="graph-place-search" aria-controls="tnGraphResults" placeholder="探す"></div>' +
      '<div id="tnGraphResults" aria-live="polite" class="tnGraphResults" hidden></div>';
  }
  // A single point or several overlapping departures cannot show a trend.
  // Give each its own labelled row on the same zero-based fare scale.
  function sparseChart(points) {
    const peak = Math.max(1,...points.map(p => +p.fare));
    const entries = points.slice().sort((a,b) => a.dep - b.dep || String(a.date).localeCompare(String(b.date)));
    return '<div class="tnSparse" role="group" aria-label="発車時刻順の運賃">' + entries.map(p => {
      const title = timeText(Math.round(p.dep*60));
      const date = p.date ? fmtD(p.date) + '営業分' : '営業日不明';
      const key = mnDetPut_('発車 ' + title,[p]);
      const width = (+p.fare / peak * 100).toFixed(2);
      return '<button type="button" data-mnd="' + key + '"><b>' + esc(title) +
        '</b><span>' + esc(date) + '</span><strong>' + esc(yen(+p.fare)) + '</strong>' +
        '<small>' + esc(p.place || '乗り場未入力') + '</small>' +
        '<i aria-hidden="true"><i style="width:' + width + '%"></i></i></button>';
    }).join('') + '</div>';
  }
  paneG = function() {
    // Use the application's own filtering and chart helpers, restoring shared criteria synchronously.
    const previousPlace = onlyPlace, previousDay = onlyDay;
    try {
      onlyPlace = '';
      const candidates = visible();
      const picker = chartPicker(candidates);
      const filterBlock = filterChips(true);
      onlyPlace = graphPlace;
      const rows = visible().filter(known);
      const points = rows.filter(hasTime).map(r => ({...r,dep:timeKey(r)/60}));
      const name = graphPlace || 'すべての乗り場';
      const sparse = points.length <= 6;
      const bars = sparse && !showSparseLine;
      const switchPlot = sparse ? '<button type="button" class="chip" data-tn-plot>' +
        (bars ? '折れ線で見る' : '1件ずつ見る') + '</button>' : '';
      const options = bars ? '' : [['line','線でつなぐ'],['label','金額を表示']].map(([key,text]) =>
        '<button type="button" data-opt="' + key + '" class="chip' + (scOpt[key] ? ' on' : '') +
        '" aria-pressed="' + !!scOpt[key] + '">' + text + '</button>').join('');
      mnDet_ = {};
      const detail = points.length ?
        '<div class="tnGraphOptions">' + ledgerMap_(graphPlace) + '<b>' + points.length + '件</b>' + switchPlot + options + '</div>' +
        (bars ? '<p class="note">催事を含む実績を発車時刻順に表示。各行を押すと詳細が開きます。</p>' + sparseChart(points) :
          '<p class="note">点は催事も含む全実績。下の平均は特別日・催事・バラシを除きます。横軸は発車時刻、縦軸は運賃です。25時は翌1時です。点を押すと詳細が表示されます。</p>' +
          gChart(gKind, points)) :
        '<p class="tnEmpty">' + (ledgerMap_(graphPlace) || esc(name)) + 'では、この条件で時刻と運賃が分かる記録がありません。</p>' +
        (graphPlace && chartSpots.some(x => x.n > 0) ? '<button class="chip" type="button" data-tn-stand="">すべての乗り場を見る</button>' : '');
      const head = '<section class="card tnGraph"><h2>発車時刻と運賃</h2>' + picker + filterBlock + detail + '</section>';
      const hourSets = new Map();
      for (const r of points) {
        const h = Math.floor(timeKey(r)/60);
        if (!hourSets.has(h)) hourSets.set(h,[]);
        hourSets.get(h).push(r);
      }
      const grouped = (key, data) => ({k:key,rows:data});
      const hourly = [...hourSets.keys()].sort((a,b) => a-b).map(h =>
        ({...grouped(mnSlotName_(h), hourSets.get(h)),hour:h}));
      const byHour = mnBar_('時間帯別の平均運賃','発車時刻',hourly,{hourly:true});
      const long = mnPlace_(normalDemand_(rows),'通常日で1万円以上の乗車があった乗り場',r => isLong(r.fare));
      onlyDay = '';
      const weekly = visibleAllDay().filter(known);
      const weekdays = DAY_CHIPS.slice(0,4).map(day => grouped(day.n,weekly.filter(r => dayMatches_(r.date,day.k))));
      const byDay = mnBar_('営業曜日別の平均運賃','1件当たり',weekdays,
        {orange:true,extra:'曜日を比較するため、このグラフのみ全曜日で集計します。'});
      return head + '<div class="tnGraphStats">' + byHour + byDay + long + '</div>';
    } finally { onlyPlace = previousPlace; onlyDay = previousDay; }
  };

  function pickStand(name) {
    graphPlace = name;
    render();
    byId('scpSel')?.focus({preventScroll:true});
  }
  function bindGraph() {
    const selector = byId('scpSel'), search = byId('graph-place-search'), results = byId('tnGraphResults');
    if (!selector || !search || !results) return;
    const panel = selector.closest('.tnGraph');
    panel.dataset.vw = String(window.innerWidth);
    fitPicker('scpSel','グラフの乗り場');
    const switchPlot = panel.querySelector('[data-tn-plot]');
    if (switchPlot) switchPlot.onclick = () => {
      showSparseLine = !showSparseLine;
      render();
      document.querySelector('[data-tn-plot]')?.focus({preventScroll:true});
    };
    selector.onchange = () => pickStand(selector.value);
    const choose = e => {
      const button = e.target.closest('[data-tn-stand]');
      if (button) pickStand(button.dataset.tnStand);
    };
    panel.addEventListener('click',choose);
    search.oninput = () => {
      const q = pkey(search.value);
      results.hidden = !q;
      const hits = q && chartSpots.filter(x => pkey(x.name).includes(q)).slice(0,12);
      results.innerHTML = !q ? '' : hits.length ? hits.map(x =>
        '<button class="chip" type="button" data-tn-stand="' + esc(x.name) + '">' +
        esc(x.name) + '（' + x.n + '件）</button>').join('') : '該当する乗り場がありません。';
    };
    const reset = byId('fClear2');
    if (reset) reset.onclick = () => { graphPlace = initial; filtClear(); render(); };
    document.querySelectorAll('.tnGraph [data-fs="big"],.tnGraph [data-fs="cat"]').forEach(select => {
      select.addEventListener('change',() => { graphPlace=''; },true);
    });
  }

  // Show the measured time span and the actual high-fare departure times;
  // do not invent a recommended time for a stand with too few records.
  function timedEntry(x,i) {
    const key = standDetails.push(x)-1;
    const rides = x.rows.filter(r => known(r) && +r.fare >= 5000);
    const exact = rides.map(timeKey).filter(n => n !== null).sort((a,b) => a-b);
    const missing = rides.length - exact.length;
    const observed = new Map();
    for (const min of exact) observed.set(min,(observed.get(min) || 0)+1);
    const times = [...observed].map(([min,count]) =>
      '<span>' + timeText(min) + (count > 1 ? '×' + count : '') + '</span>');
    if (missing) times.push('<span>時刻不明 ' + missing + '件</span>');
    const high = !times.length ? '' : times.length <= 5 ?
      '<div class="tnHitTimes"><b>5,000円以上</b>' + times.join('') + '</div>' :
      '<div class="tnHitTimes"><b>5,000円以上</b>' + times.slice(0,3).join('') + '</div>' +
      '<details class="tnTimeDetail"><summary>ほかの発車時刻</summary>' +
      '<div class="tnHitTimes">' + times.slice(3).join('') + '</div></details>';
    return rankEntry_(x,i).replace('class="rrName"', 'class="rrName" data-tn-rank="' + key + '"')
      .replace('<div class="rrMetrics">','<div class="tnTimeSpan">' + spanText(x.rows) +
        '</div><div class="rrMetrics">').replace(/<\/li>$/, high + '</li>');
  };

  function rankBlocks(rows,pick) {
    const grouped = new Map(BIG_ORDER.map(area => [area,[]]));
    rows.forEach(r => grouped.get(recBig(r))?.push(r));
    midPop_ = Object.create(null);
    standDetails = [];
    
    const groups = [];
    for (const [area,rides] of grouped) {
      const items = midRank(rides);
      if (!items.length) continue;
      const total = items.reduce((n,x) => n+x.o.n,0);
      const range = spanText(items.flatMap(x => x.rows));
      groups.push('<section class="rrArea ' + areaClass(area) + '"><h3>' + esc(area) +
        '<small>' + items.length + 'か所・' + total + '件</small><small>' + range + '</small></h3>' +
        '<ol class="rrList">' + items.map(timedEntry).join('') + '</ol></section>');
    }
    midRankCard.last = standDetails;
    const count = bandCount(rows);
    const context = [count.n+'件の運賃を集計','特別日・催事・バラシを除外',count.unk && '運賃不明'+count.unk+'件を除外',count.lv && '離脱'+count.lv+'件を除外'].filter(Boolean);
    const selection = pick ? '<p class="tnSelection"><b>' + esc(pick.area) + '　' + windowText(pick.h) +
      '</b><button type="button" class="chip" data-tn-clear>全時間帯に戻す</button></p>' : '';
    const help = '<div class="rrHelp"><span>運賃の記録が' + HOT_MIN_N + '件以上、2営業日以上の乗り場を比較します。※は' +
      MID_FEW_N + '件未満の参考値です。</span><button type="button" data-mhelp="1">集計方法</button>' +
      ([...timeGroups.values()].some(g => g.o.n) ? '<button type="button" data-tn-jump>時間帯別の割合へ ↓</button>' : '') + '</div>';
    return '<section class="card rrPanel tnRanking"><h2>乗り場別｜5,000円以上の割合</h2>' +
      filterChips(true) + selection + '<div class="rrContext">' + context.map(x => '<span>'+x+'</span>').join('') + '</div>' +
      help + (groups.length ? groups.join('') :
        '<p class="note">この条件で運賃が' + HOT_MIN_N + '件以上ある乗り場はありません。</p>') + '</section>';
  }

  const areaClass = a => 'tnArea' + BIG_ORDER.indexOf(a);
  const binId = (area,h) => BIG_ORDER.indexOf(area) + '-' + h;
  function hourChart() {
    const groups = [];
    for (const area of BIG_ORDER) {
      const bins = [...timeGroups.values()].filter(x => x.area === area && x.o.n).sort((a,b) => a.h-b.h);
      if (!bins.length) continue;
      const total = bins.reduce((n,g) => n + g.o.n,0);
      const lines = bins.map(({key,h,o,rows}) => {
        const long = o.L + o.LL;
        const pct = bandPctL(o);
        return '<button type="button" class="rrHour' + (key === ratioPick ? ' selected' : '') +
          '" data-tn-time="' + key + '" aria-label="' + esc(area) + ' ' + windowText(h) + '、' + o.n + '件中' + long +
          '件が1万円以上。詳細を表示"><span>' + windowText(h) + '</span>' +
          '<span class="rrHourTrack"><i style="width:' + pct + '%"></i><b>' + pct + '%</b></span>' +
          '<span>' + long + ' / ' + o.n + '</span><span>' + normalMean_(rows).cell + '</span></button>';
      }).join('');
      groups.push('<section class="rrTimeGroup rrArea ' + areaClass(area) + '"><h3>' + esc(area) +
        '<small>' + total + '件</small></h3><div class="rrHour rrHourHead"><span>発車時刻</span><span>1万円以上</span>' +
        '<span>件数/計</span><span>通常日平均</span></div>' + lines + '</section>');
    }
    return '<section class="card rrPanel rrHourChart tnHourChart"><h2>時間帯別｜1万円以上の割合</h2>' +
      '<p class="note">発車時刻と運賃が分かる乗車をエリア別に集計。特別日・催事・バラシを除外。金額の下は対象件数です。時間帯を押すと詳細を確認できます。</p>' +
      (groups.length ? groups.join('') : '<p class="note">集計できる乗車記録がありません。</p>') + '</section>';
  }
  paneRatio = function() {
    if (previousTab !== tab) ratioPick = '';
    const rows = normalDemand_(visible()).map(r => {
      if (!isLeave_(r) && didLeave(r)) return {...r,note:'離脱'};
      return !isUnk(r.fare) && !known(r) && !didLeave(r) ? {...r,fare:null} : r;
    });
    timeGroups = new Map();
    for (const r of rows) {
      const minute = timeKey(r);
      if (minute == null) continue;
      const h = Math.floor(minute/60), area = recBig(r), key = binId(area,h);
      if (!timeGroups.has(key)) timeGroups.set(key, {key,h,area,rows:[]});
      timeGroups.get(key).rows.push(r);
    }
    for (const bin of timeGroups.values()) bin.o = bandCount(bin.rows);
    if (!timeGroups.get(ratioPick)?.o.n) ratioPick = '';
    const pick = timeGroups.get(ratioPick);
    return rankBlocks(pick ? pick.rows : rows,pick) + hourChart();
  };

  function showTime(key) {
    const bin = timeGroups.get(key);
    if (!bin) return;
    const {area,h,o,rows} = bin;
    const byPlace = new Map();
    for (const row of rows.filter(known)) {
      const place = row.place || '乗り場不明';
      if (!byPlace.has(place)) byPlace.set(place,[]);
      byPlace.get(place).push(row);
    }
    const list = [...byPlace].sort((a,b) => b[1].length-a[1].length).map(([p,items]) =>
      '<div class="mprow"><b>' + ledgerMap_(p) + '</b><span>' + items.length + '件・通常日平均 ' + normalMean_(items).text + '</span></div>').join('');
    const detail = rows.filter(known).sort((a,b) => String(b.date).localeCompare(String(a.date)) || timeKey(b)-timeKey(a));
    const waiting = rows.filter(r => !isUnk(r.wait)).map(r => +r.wait).filter(Number.isFinite);
    const stats = [
      ['通常日平均',normalMean_(rows).text],
      ['1万円以上',bandPctL(o) + '%（' + (o.L + o.LL) + '/' + o.n + '件）'],
      ['5,000円以上',Math.round((o.M + o.L + o.LL) * 1000 / o.n) / 10 + '%（' + (o.M + o.L + o.LL) + '/' + o.n + '件）'],
      ['待ち時間の中央値',waiting.length ? Math.round(medOf_(waiting)) + '分（' + waiting.length + '件）' : '不明']
    ];
    const excluded = o.unk || o.lv ? '<p class="note">運賃不明' + o.unk + '件と離脱' + o.lv + '件は運賃の集計から除いています。</p>' : '';
    popBox_(area + '　' + windowText(h),
      stats.map(([label,value]) => '<div class="mprow"><b>' + label + '</b><span>' + value + '</span></div>').join('') +
      excluded + '<div class="mpband">' + rankBands_(o) + '</div><div class="actions"><button type="button" class="btn" data-tn-focus="' +
        key + '">' + (ratioPick === key ? '全時間帯に戻す' : 'このエリア・時間帯で比較') + '</button></div>' +
      '<p class="mdef">乗り場別の実績</p>' + list + '<p class="mdef">乗車記録（' + detail.length + '件）</p><div class="mndet">' +
      detail.map(r => mnDetRow_({...r,dep:(timeKey(r)%1440)/60})).join('') + '</div>');
    byId('pbClose')?.focus({preventScroll:true});
  }

  function wireLedger() {
    const table = document.querySelector('.tnLedger .ledgerTable');
    const heading = document.querySelector('.tnSheetHead');
    if (!table || !heading) return;
    const hint = document.querySelector('.tnLedger .tnSwipe');
    const sync = () => {
      heading.scrollLeft = ledgerOffset = table.scrollLeft;
      if (hint) hint.hidden = table.scrollWidth <= table.clientWidth+1;
    };
    const measure = () => {
      if (!table.clientWidth) return;
      table.style.setProperty('--sheet-visible',table.clientWidth+'px');
      sync();
    };
    ledgerObserver?.disconnect();
    if (window.ResizeObserver) {
      ledgerObserver = new ResizeObserver(measure);
      ledgerObserver.observe(table);
    }
    table.scrollLeft = ledgerOffset;
    measure();
    table.addEventListener('scroll',sync,{passive:true});
    heading.addEventListener('scroll',() => {
      if (Math.abs(heading.scrollLeft - table.scrollLeft)>1) table.scrollLeft = heading.scrollLeft;
    },{passive:true});
    heading.addEventListener('focusin',e => {
      const b = e.target.getBoundingClientRect(), box = heading.getBoundingClientRect();
      if (b.right > box.right || b.left < box.left || Math.abs(heading.scrollLeft-table.scrollLeft)>1) {
        table.scrollLeft = heading.scrollLeft;
      }
    });
  }
  function setupRecord() {
    const formCard = byId('tnRecordForm');
    if (!formCard) return;
    const heading = formCard.querySelector('h2');
    const mark = heading.querySelector('.fmark');
    const fold = open => {
      formOpen = open;
      formCard.classList.toggle('fold', !open);
      mark?.setAttribute('aria-expanded',String(open));
      if (open) placeChipsFit();
    };
    fold(!!editId || formOpen || !!(msg && msgBad));
    heading.onclick = e => {
      if (e.target.closest('button') && !mark?.contains(e.target)) return;
      fold(formCard.classList.contains('fold'));
    };
  }

  wire = function() {
    ledgerObserver?.disconnect();
    const changed = previousTab !== tab;
    if (changed) {
      previousTab = tab;
      formOpen = false;
      showSparseLine = false;
      ledgerOffset = 0;
      ratioPick = '';
      filtOpenSet(false);
      byId('fHead')?.setAttribute('aria-expanded','false');
      byId('fHead')?.closest('.filt')?.classList.add('shut');
    }
    if (tab === 'in') {
      const card = byId('f_date')?.closest('.card');
      if (card) {
        card.id = 'tnRecordForm';
        document.querySelector('#panesTop > .bncard')?.after(card);
      }
    }
    source.wire.apply(this,arguments);
    if (tab === 'in') {
      fitPicker('bestPlaceSel','乗り場別の過去実績');
      byId('bestFind')?.setAttribute('aria-label','乗り場を探す');
      setupRecord();
      wireLedger();
    }
    if (tab === 'g') bindGraph();
  };
  function updateColumns(panel, columns) {
    const card = panel.closest('.tnLedger');
    const key = preferenceKey();
    const status = panel.querySelector('[role=status]');
    status.textContent = '';
    columnMemory.set(key,columns);
    try { localStorage.setItem(key,JSON.stringify(columns)); }
    catch (_) { status.textContent = 'この端末では設定を保存できません。'; }
    panel.querySelectorAll('input').forEach(input => { input.checked = columns.includes(input.value); });
    card.querySelector('.tnColumnsBtn span').textContent = columns.length + '/9';
    ledgerOffset = 0;
    card.querySelector('.tnSheet').outerHTML = ledgerMarkup(visible(),columns);
    wireLedger();
  }
  document.addEventListener('change',e => {
    if (!e.target.matches('#tnColumns input[type=checkbox]')) return;
    const panel = e.target.closest('#tnColumns');
    const columns = [...panel.querySelectorAll('input:checked')].map(el => el.value);
    if (!columns.length) {
      e.target.checked = true;
      panel.querySelector('[role=status]').textContent = '少なくとも1列は表示してください。';
      return;
    }
    updateColumns(panel,columns);
  });
  document.addEventListener('click',e => {
    const control = e.target.closest('.tnColumnsBtn,#tnColumns [data-columns]');
    if (control) {
      const panel = byId('tnColumns');
      const preset = control.dataset.columns;
      if (preset === 'core' || preset === 'all') {
        updateColumns(panel, preset === 'all' ? columnKeys : ['date','wait','depart','fare','place']);
      } else {
        const button = panel.closest('.tnLedger').querySelector('.tnColumnsBtn');
        panel.hidden = !panel.hidden;
        button.setAttribute('aria-expanded',String(!panel.hidden));
        if (panel.hidden) button.focus({preventScroll:true});
      }
      return;
    }
    const sort = e.target.closest('[data-tn-sort]');
    if (sort) {
      const index = Number(sort.dataset.tnSort);
      if (!Number.isInteger(index) || !valueAt[index]) return;
      const heading = sort.closest('.tnSheetHead');
      ledgerOffset = heading.scrollLeft;
      ledgerSort = {index,dir:ledgerSort.index === index ? -ledgerSort.dir : [1,4,5].includes(index) ? -1 : 1};
      const sheet = sort.closest('.tnSheet');
      sheet.outerHTML = ledgerMarkup(visible());
      wireLedger();
      document.querySelector('[data-tn-sort="' + index + '"]')?.focus({preventScroll:true});
      return;
    }
    const ranked = e.target.closest('[data-tn-rank]');
    if (ranked) {
      const entry = standDetails[+ranked.dataset.tnRank];
      if (entry) midPop_[entry.p] = entry;
    }
    const time = e.target.closest('[data-tn-time]');
    if (time) { showTime(time.dataset.tnTime); return; }
    if (e.target.closest('[data-tn-jump]')) {
      const section = document.querySelector('.tnHourChart');
      if (section?.classList.contains('fold')) section.querySelector('h2 .fmark')?.click();
      section?.scrollIntoView({block:'start'});
      section?.querySelector('h2 .fmark')?.focus({preventScroll:true});
      return;
    }
    const focus = e.target.closest('[data-tn-focus]');
    if (focus || e.target.closest('[data-tn-clear]')) {
      const key = focus?.dataset.tnFocus;
      ratioPick = !key || key === ratioPick ? '' : key;
      if (focus) byId('pbClose')?.click();
      render();
      document.querySelector('.tnRanking')?.scrollIntoView({block:'start'});
    }
    if (e.target.closest('#fClear2')) ratioPick = '';
  },true);
  window.addEventListener('resize',()=>{
    clearTimeout(resizeChart);
    if (tab === 'g') {
      // Recompute the plot after rotation. Keyboard-only height changes leave search intact.
      resizeChart = setTimeout(() => {
        const plot = document.querySelector('.tnGraph');
        if (tab !== 'g' || !plot || Number(plot.dataset.vw) === window.innerWidth) return;
        const search = byId('graph-place-search');
        const query = search?.value;
        const active = document.activeElement === search;
        render();
        const next = byId('graph-place-search');
        if (query && next) { next.value = query; next.oninput(); }
        if (active) next?.focus({preventScroll:true});
      },140);
    }
    const t = document.querySelector('.tnLedger .ledgerTable');
    const hint = document.querySelector('.tnLedger .tnSwipe');
    if (t) t.style.setProperty("--sheet-visible", t.clientWidth+"px");
    if (hint && t) hint.hidden = t.scrollWidth <= t.clientWidth+1;
  },{passive:true});
  // A fast local session can finish the first render before this script loads.
  if (typeof ME !== 'undefined' && ME?.user && (
      (tab === 'in' && byId('f_date') && !byId('tnRecordForm')) ||
      (tab === 'g' && byId('scpSel')) || (tab === 'ratio' && document.querySelector('.rrPanel')))) {
    grab();
    render();
  }
})();
