// Show the real page, keep navigation in view and avoid saving intermediate routes.
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  // Keep all names inline if the interactive map couldn't load. Once the
  // station breakdown works, each alias is also available with its count.
  const standWire = window.standWire_;
  if (typeof standWire === 'function') window.standWire_ = function(...args) {
    const result = standWire.apply(this,args);
    document.querySelectorAll('.standtable [data-standinfo]').forEach(button=>{
      if (typeof button.onclick !== 'function') return;
      const names = button.nextElementSibling;
      if (names?.tagName === 'SMALL') {
        button.title = names.textContent;
        names.classList.add('tn-aliases');
      }
      button.setAttribute('aria-label',button.dataset.standinfo+'の内訳を表示');
    });
    return result;
  };
  if (typeof tutOpen !== 'function' || typeof render !== 'function') return;
  const steps = [
    { page:'in', title:'下のメニュー', nav:true,
      text:'俺、シロタク。へへっ。光ってるとこを追ってみてな。下の▼でメニューをたためるで。' },
    { page:'in', title:'天気と雨の見通し', target:'.bncard .bnwx',
      text:'ここで気温や雨の様子が分かるで。「詳しく」が出てたら、雨の降る時間も見てみよか。' },
    { page:'in', title:'新規の記録', target:'#tnRecordForm > h2', fallback:'#f_place', cardTitle:true,
      text:'車の下の「新規の記録」を見てな。矢印のある見出しは、押すたびに開いたり閉じたりするで。' },
    { page:'in', title:'乗車場所と発車時間', target:'label[for="f_place"]', through:'#f_dep', fallback:'#f_place',
      text:'乗車場所と発車時間は忘れんといてな。運賃や待ち時間が分からんときは、空欄でええで。' },
    { page:'in', title:'絞り込み', target:'#fHead', fallback:'#bestPlaceSel', optional:true,
      text:'ここを開くと、集計する期間や営業曜日を選べるで。標準の曜日は朝7時に切り替わるんや。' },
    { page:'in', title:'乗車記録一覧', target:'.tnLedger .tnSheet', fallback:'.ledgerTable', optional:true,
      text:'「付」は付けた時刻、「待」は待ち時間、「発」は発車時刻や。運賃と並べて見比べてみてな。' },
    { page:'g', title:'グラフの乗り場選び', target:'#scpSel', fallback:'#panes .card > h2',
      text:'ここで乗り場を選ぶんや。時間帯によって運賃がどう変わるか、見比べてみよか。' },
    { page:'ratio', title:'乗り場ごとの割合', target:'.rrPanel .rrArea', fallback:'.rrPanel > h2',
      text:'まずは5,000円以上の割合や。時間帯をそろえて、何件のうち何件やったかも見てな。' },
    { page:'ratio', title:'時間帯ごとの割合', target:'.rrHourChart .rrTimeGroup', fallback:'.rrHourChart', optional:true,
      text:'こっちは1万円以上の割合や。エリアごとに、どの時間帯に多かったか比べられるで。' },
    { page:'map', title:'地図の見方', target:'#pinMap', center:true,
      text:'ピンの数字は件数、円の色は運賃の内訳や。ピンを押すと、近くの乗り場の記録が見られるで。' },
    { page:'map', title:'乗り場別の実績', target:'.standtable', optional:true,
      text:'待ち時間と運賃、両方の平均を比べてみてな。乗り場の名前で内訳、「地図」で場所が分かるで。' },
    { page:'nippo', title:'日報の読み取り', target:'#panes .nippick', fallback:'#nipSend',
      text:'日報の写真はここから選ぶんや。読み取ったら営業日や金額を確かめて、追加する行だけ選ぶんやで。' },
    { page:'recommend', title:'これから並ぶなら', target:'#recommendPage .hotc', fallback:'#recommendPage .card', optional:true,
      text:'乗り場と時間を一緒に見てな。昔の記録がもとやから、今日の混み具合も考えて決めよか。' },
    { page:'ev', title:'イベントの予定', target:'.tn-event-week',
      text:'朝7時に日付が切り替わるで。昨日までの7日分も、日付を押したらその日の予定を振り返れるんや。' },
    { page:'ev', title:'簡易版と詳細版', target:'.tn-ev-mode', optional:true,
      text:'予定をさっと比べたいときは「簡易版」や。イベントの中身も知りたいときは「詳細版」に切り替えてな。' },
    { page:'tro', title:'トロフィー', target:'.trohero', demo:true,
      text:'ほら、これが獲得通知の見本や。トロフィーを押したら、獲得条件も分かるで。' },
    { page:'tro', title:'レイアウトの特典', target:'[data-layout-open]', optional:true,
      text:'デザインLvが10上がるたびに、新しいレイアウトが選べるで。解放前でも試せるんや。' },
    { page:'fb', title:'フィードバック', target:'#fb',
      text:'気になったことはここに書いてな。どの画面で何を押したかも書いてくれると助かるわ。' },
    { page:'set', title:'押しやすい側を選ぼか', target:'#panes .setb [data-hand]', row:true,
      text:'左利きやったら「左利き」を選んでな。操作ボタンが押しやすい側に移るで。' },
    { page:'set', title:'案内をもう一度', target:'#setTut', row:true,
      text:'設定の「はじめての案内」から、いつでも俺を呼べるで。ほな、気ぃつけて行ってきてな。' }
  ];
  let current = null;
  let waiting = 0;
  let attempts = 0;
  const seen = window.evSeeToday, trophy = window.troDot;
  // Viewing a tutorial must not acknowledge an unread notification.
  if (typeof seen === 'function') window.evSeeToday = function(...args) {
    if (!current) return seen.apply(this, args);
  };
  if (typeof trophy === 'function') window.troDot = function(on) {
    if (on || !current) return trophy.call(this, on);
  };

  window.tutOpen = function(force) {
    const app = $('#app'), dock = $('#taxiDock'), hdr = $('#hdr');
    if (!app || !dock || !hdr || current || (!force && tutDone())) return;
    clearTimeout(waiting);
    if ($('.modal, dialog[open]') || app.hidden || (typeof rideLoadFailed !== 'undefined' && rideLoadFailed && !lastRideLoad)) {
      if (!force && ++attempts <= 30) waiting = setTimeout(() => window.tutOpen(false), 1500);
      return;
    }
    attempts = 0;
    const previous = {tab, top:window.scrollY, fold:document.body.classList.contains('hdrcl'),
      focus:document.activeElement, inert:app.hasAttribute('inert')};
    const shell = document.createElement('div');
    shell.className = 'modal tn-guide';
    shell.setAttribute('role','dialog');
    shell.setAttribute('aria-modal','true');
    shell.setAttribute('aria-labelledby','tnGuideTitle');
    shell.setAttribute('aria-describedby','tnGuideLine');
    shell.innerHTML = '<div class="tg-ring" aria-hidden="true"></div>'+
      '<section class="tg-pane"><div class="tg-talk" aria-live="polite" aria-atomic="true">'+
      '<div class="tg-head"><img alt="" src="img/shirotaku.png"><span>シロタク</span>'+
      '<h2 id="tnGuideTitle"></h2><span class="tg-step"></span></div>'+
      '<div class="tg-sample" hidden>🏆　乗車記録 1本達成 <small>通知の見本</small></div>'+
      '<p id="tnGuideLine"></p></div>'+
      '<div class="tg-controls"><button type="button" id="tutSkip">スキップ</button>'+
      '<button type="button" id="tutPrev">戻る</button><button type="button" id="tutNext">次へ</button></div></section>';
    const q = s => shell.querySelector(s);
    const panel=q('.tg-pane'), ring=q('.tg-ring'), next=q('#tutNext'), prev=q('#tutPrev'), skip=q('#tutSkip');
    const root = document.documentElement;
    const navMark = 'data-tn-step';
    const controller = new AbortController();
    const historySteps = [];
    let pos = 0, frame=0, focusTarget=null;
    let shown = true;
    function release() {
      if (!shown) return;
      shown = false;
      current = null;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      changes.disconnect();
      controller.abort();
      shell.remove();
      app.toggleAttribute('inert', previous.inert);
      root.classList.remove('tn-guiding');
      document.body.classList.toggle('modalon', !!$('.modal'));
      document.body.classList.toggle('hdrcl', previous.fold);
      dock.querySelectorAll('[' + navMark + ']').forEach(e=>e.removeAttribute(navMark));
      try { localStorage.setItem(TUT_KEY,'1'); } catch(e) {}
    }
    function finish() {
      release();
      tab = previous.tab;
      render();
      window.scrollTo(0,previous.top);
      const focus = previous.focus?.isConnected && previous.focus!==document.body ? previous.focus :
        (previous.focus?.id ? document.getElementById(previous.focus.id) : null) || $('#tabs [aria-current="page"]') || $('#fabMenu');
      focus?.focus({preventScroll:true});
    }
    function find(step) {
      if (step.nav) return dock;
      let el = $(step.target);
      if (!el && step.fallback) {
        el = $(step.fallback);
        if (step.cardTitle) el = el?.closest('.card')?.querySelector('h2');
      }
      if (!el) return null;
      if (step.row) el = el.closest('.setrow') || el;
      // Expand just the displayed copy. The member's saved folds remain untouched.
      const card = el.closest('.card');
      if (card && el.tagName !== 'H2') {
        card.classList.remove('fold');
        card.querySelector('h2 .fmark')?.setAttribute('aria-expanded','true');
      }
      const filter = el.closest('.fbody')?.closest('.filt');
      if (filter) {
        filter.classList.remove('shut');
        filter.querySelector('.fhead')?.setAttribute('aria-expanded','true');
      }
      return el.getClientRects().length ? el : null;
    }
    function place() {
      frame = 0;
      if (!shown) return;
      const step = steps[pos];
      const button = $('#tabs [data-t="'+step.page+'"]') || $('#fabMenu');
      dock.querySelectorAll('['+navMark+']').forEach(el=>{ if (el!==button) el.removeAttribute(navMark); });
      button?.setAttribute(navMark,'');
      const el = find(step) || $('#panes .card > h2') || $('#panesTop .bncard') || dock;
      if (focusTarget !== el) {
        if (focusTarget) observer?.unobserve(focusTarget);
        focusTarget = el;
        observer?.observe(el);
      }
      const bottom = Math.round(dock.getBoundingClientRect().top);
      const top = Math.round(hdr.getBoundingClientRect().bottom);
      shell.style.height = Math.max(0,bottom)+'px';
      panel.style.maxHeight = Math.max(85,bottom - top - 62)+'px';
      // Stay below the fixed header, above the panel and fully clear of the dock.
      const minY = top + 10, maxY = Math.floor(panel.getBoundingClientRect().top) - 12;
      const space = Math.max(0,maxY-minY);
      if (el===dock || space<20) {
        ring.hidden=true;
        if (step.nav) window.scrollTo(0,0);
        return;
      }
      const bounds = () => {
        const box = el.getBoundingClientRect();
        const last = step.through && $(step.through)?.getBoundingClientRect();
        if (!last?.height) return box;
        return {top:box.top,bottom:last.bottom,height:last.bottom-box.top,
          left:Math.min(box.left,last.left),right:Math.max(box.right,last.right)};
      };
      const r = bounds();
      const height = Math.min(space,r.height);
      const offset = step.center ? Math.max(0,(r.height-height)/2) : 0;
      const targetTop = minY + Math.round((space-height)*.34);
      const dy = r.top+offset-targetTop;
      if (Math.abs(dy)>1) window.scrollBy(0, Math.round(dy));
      const box = bounds();
      const y = Math.max(minY,box.top), end = Math.min(maxY,box.bottom);
      const x = Math.max(6,box.left-4), right = Math.min(shell.clientWidth-6,box.right+4);
      ring.hidden = end-y<8 || right-x<8;
      if (!ring.hidden) Object.assign(ring.style,{left:x+'px', top:(y-3)+'px',
        width:(right-x)+'px', height:(end-y+6)+'px'});
    }
    function schedule() {
      if (shown && !frame) frame=requestAnimationFrame(place);
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    const changes = new MutationObserver(schedule);
    function move(to, backwards) {
      if (!shown) return;
      try {
        let step;
        while (to>=0 && to<steps.length) {
          step=steps[to];
          if (tab!==step.page) {
            tab=step.page;
            render();
          }
          if (find(step) || !step.optional) break;
          to+=backwards?-1:1;
        }
        if (to<0 || to>=steps.length) { finish(); return; }
        if (!backwards && to!==pos) historySteps.push(pos);
        pos=to;
        q('#tnGuideTitle').textContent=step.title;
        q('.tg-step').textContent=(pos+1)+' / '+steps.length;
        q('#tnGuideLine').textContent=step.text;
        q('.tg-sample').hidden=!step.demo;
        q('.tg-talk').scrollTop=0;
        prev.hidden=historySteps.length===0;
        next.textContent=pos===steps.length-1?'完了':'次へ';
        next.focus({preventScroll:true});
        place();
        schedule();
      } catch (error) {
        release();
        tab=previous.tab;
        render();
        window.scrollTo(0,previous.top);
        console.warn('操作ガイドを終了しました。');
      }
    }
    skip.onclick=finish;
    prev.onclick=()=>{if (historySteps.length) move(historySteps.pop(),true);};
    next.onclick=()=>move(pos+1,false);
    shell.addEventListener('keydown', e=>{
      if (e.key==='Escape') {e.preventDefault();e.stopPropagation();finish();}
      if (e.key==='Tab' && ((e.shiftKey && e.target===skip) || (!e.shiftKey && e.target===next))) {
        e.preventDefault();
        (e.shiftKey?next:skip).focus();
      }
    });
    if ($('#fabSheet:not([hidden])')) $('#msX')?.click();
    if (tab==='in' && $('#f_place')) grab();
    document.body.classList.remove('hdrcl');
    document.body.classList.add('modalon');
    document.body.appendChild(shell);
    app.setAttribute('inert','');
    root.classList.add('tn-guiding');
    current=shell;
    [panel,dock,hdr,$('#panes'),$('#panesTop')].filter(Boolean).forEach(el=>observer?.observe(el));
    [$('#panes'),$('#panesTop')].filter(Boolean).forEach(el=>changes.observe(el,{childList:true}));
    const listen = (on,type,fn,capture=false) => {
      if (!on) return;
      on.addEventListener(type,fn,capture);
      controller.signal.addEventListener('abort',()=>on.removeEventListener(type,fn,capture));
    };
    listen(window,'resize',schedule);
    listen(window.visualViewport,'resize',schedule);
    listen(window,'popstate',release,true);
    move(0,false);
  };
})();
