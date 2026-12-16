/* Member layouts. All progress comes from the existing personal ledger.
   No writes to rides, trophies, account profiles or group announcements. */
(() => {
  'use strict';
  if (typeof paneTro !== 'function' || typeof paneSet !== 'function' ||
      typeof TRO_LIST === 'undefined' || document.documentElement.dataset.tnLayouts) return;
  document.documentElement.dataset.tnLayouts = '1';
  const number = value => Number(value).toLocaleString('ja-JP');
  const money = value => value % 10000 === 0 ? number(value / 10000) + '万円' : number(value) + '円';
  const special = {
    bigall:'乗車エリア 5地域',cat8:'乗り場の中分類 8種',
    h26:'翌2時台の乗車 1本',h27:'翌3時台の乗車 1本',
    hall:'18時〜翌3時台を全制覇',hn10:'乗車時間帯 10区分',wall:'営業曜日 4区分制覇',
    wsat:'土曜日の記録 20本',wfri:'金・祝前日の記録 20本',wwd:'平日の記録 50本',
    mall:'GO・Uber・途中乗り 各1本',tall:'バラシ・関空・チケット 各1本'
  };
  const criteria = {
    hall:'18時台から翌3時台までの各時間帯に1本以上記録する。別の営業日の記録も対象。',
    hn10:'発車時刻を1時間ごとに分け、10種類の時間帯に記録する。',
    wall:'平日、金・祝前日、土曜日、日・祝日の全区分で記録する。',
    bigall:'異なる5つのエリアで乗車を記録する。',
    cat8:'乗り場の中分類が異なる8種類の乗車を記録する。'
  };
  const wording = {
    n:n=>'累計記録 '+n+'本',dayn:n=>'1営業日の記録 '+n+'本',
    d:n=>'1営業日の売上 '+money(n),s:n=>'累計売上 '+money(n),mo:n=>'月間売上 '+money(n),
    avg:n=>'平均運賃 '+money(n)+'以上',L:n=>'1万円以上の乗車 '+n+'本',
    M:n=>'1回の運賃 '+money(n)+'以上',dL:n=>'1営業日に1万円以上 '+n+'本',
    md:n=>'5千円以上・1万円未満 '+n+'本',sh:n=>'5千円未満 '+n+'本',
    p:n=>'乗り場 '+n+'か所',pt:n=>'同じ乗り場で '+n+'本',big:n=>'乗車エリア '+n+'地域',
    lt:n=>'深夜0時以降 '+n+'本',dn:n=>'記録日数 '+n+'営業日',
    mn:n=>'記録した月 計'+n+'か月',sp:n=>'初回〜最新記録 '+n+'日間',
    mgo:n=>'GOの乗車 '+n+'本',mub:n=>'Uberの乗車 '+n+'本',mna:n=>'途中乗り '+n+'本',
    tbara:n=>'バラシの記録 '+n+'本',tkix:n=>'関空の記録 '+n+'本',ttic:n=>'チケット利用 '+n+'本',
    w0_:n=>'待ち5分以内 '+n+'回',wl:n=>'待ち60分以上 '+n+'回',
    note:n=>'メモの記入 '+n+'回',wait:n=>'待ち時間の記入 '+n+'回',full:n=>'5項目の記入 '+n+'本'
  };
  for (const item of TRO_LIST) {
    const family = item.k.replace(/\d+$/,'');
    const format = wording[family];
    const title = special[item.k] || (format && format(item.need));
    if (!title) continue;
    item.n = title;
    const n = number(item.need);
    item.d = criteria[item.k] || ({
      avg:'運賃の記録が20本以上あり、その平均が'+money(item.need)+'以上になる。',
      md:'運賃が5,000円以上10,000円未満の乗車を'+n+'本記録する。',
      full:'乗り場・発車時刻・運賃・待ち時間・メモの全項目を'+n+'本分記入する。',
      lt:'日付をまたいだ深夜0時以降の乗車を'+n+'本記録する。',
      mn:'記録のある月が通算'+n+'か月に達する。連続していなくても対象。',
      sp:'初回から最新の記録まで、両日を含めて'+n+'日以上にわたる。',
      L:'運賃が1万円以上の乗車を累計'+n+'本記録する。',
      dL:'同じ営業日に運賃が1万円以上の乗車を'+n+'本記録する。',
      pt:'同じ乗り場での乗車を累計'+n+'本記録する。',
      note:'「他」欄にメモを'+n+'回記入する。',
      wait:'待ち時間を'+n+'回記録する。0分も対象。',
      n:'乗務記録を累計'+n+'本登録する。',
      p:'異なる'+n+'か所の乗り場で乗車を記録する。',
      mo:'同じ暦月の記録で売上が'+money(item.need)+'以上になる。'
    })[family] || item.d.replace(/ +/g,' ').replace(/ (記録|入|書|を|それぞれ)/g,'$1');
  }
  if (typeof TRO_GINFO !== 'undefined') Object.assign(TRO_GINFO,{
    本数:'登録した記録の累計と、1営業日当たりの最多記録数を集計します。',
    売上:'運賃が分かる記録から、営業日別・暦月別・累計の売上と平均運賃を計算します。',
    ロング:'運賃1万円以上の乗車を集計します。',
    ミドル:'運賃5千円未満と、5千円以上1万円未満を分けて集計します。',
    乗り場:'乗り場の数、同じ乗り場での記録数、エリア・中分類の種類を集計します。',
    時間:'発車時刻を1時間単位で集計します。深夜0時以降は前の営業日の続きとして扱います。',
    曜日:'営業日を平日、金・祝前日、土曜日、日・祝日の4区分で集計します。',
    日数:'記録のある営業日・月の数と、初回から最新の記録までの日数を集計します。',
    特定:'バラシと関空はメモまたは乗り場、チケットはメモの「チケ」を数えます。',
    ていねい:'メモ・待ち時間を入力した回数と、5項目を記入した記録数を集計します。'
  });
  if (typeof TRO_SORTS !== 'undefined') for (const item of TRO_SORTS) {
    item.n = ({g:'項目別',r:'レア度順',o:'獲得済み順'})[item.k] || item.n;
  }

  const rule = '乗車Lvは1から始まり、本人の乗車20本ごとに1上がります。トロフィーLvと乗車Lvの高い方がデザインLvです。';
  if (typeof LEADS !== 'undefined' && LEADS.tro) Object.assign(LEADS.tro, {
    w:['トロフィーの獲得条件とレベル','デザインLvが10上がるごとに、新しいレイアウトを選べます。'],
    m:'絞り込みに関係なく、全期間の本人の記録を集計します。',
    c:'トロフィーを3個獲得するごとに、トロフィーLvが1上がります。',
    n:rule,
    f:['トロフィーLv＝1＋獲得数÷3（小数点以下切り捨て）',
       '乗車によるLv＝1＋離脱を除く乗車数÷20（小数点以下切り捨て）',
       'デザインLv＝上記2つの高い方。トロフィーの獲得条件や称号には影響しません。']
  });

  // name, finish, structure, primary, secondary, page, surface, accent panel
  const finishes = [
    ['スタンダード','標準','base','#ffda75','#87bcff','#121a28','#1b2534','#2a3648'],
    ['湾岸ブルー','水平線','line','#7ddcff','#78a8ff','#061322','#102239','#164269'],
    ['ルージュ','斜線','rail','#ff908c','#ffcf91','#1b0d13','#29171e','#53232e'],
    ['翡翠の庭','青海波','arch','#6bf0be','#ddf5aa','#071b1c','#102a29','#194c40'],
    ['真鍮の時計','金属線','frame','#ffc98b','#f18c65','#180f0a','#28201b','#523326'],
    ['紫苑の月','月影','arch','#d6abff','#87c6ff','#140d26','#241b39','#452a61'],
    ['氷晶','多面体','rail','#9cf9ff','#95afff','#071427','#152d45','#1b546c'],
    ['宵桜','花吹雪','arch','#ffadd7','#fae2bf','#1d1021','#321c30','#602b4e'],
    ['北極光','光の帯','line','#7dfbe5','#baa1ff','#04131f','#0a2238','#194671'],
    ['黒曜の金箔','金箔','frame','#ffda7a','#fff5d1','#0e0e0e','#1c1b18','#45361a'],
    ['銀河の王冠','星雲','crown','#fbdf94','#c2a4ff','#0b0b23','#20183d','#512f71']
  ];
  const key = () => ME?.user?.id ? accountKey_('tn.layout.v1') : '';
  const memory = new Map();
  function saved() {
    const k = key();
    if (!k) return 0;
    let n = memory.get(k);
    if (n === undefined) try { n = Number(localStorage.getItem(k)); } catch (_) {}
    return Number.isSafeInteger(n) && n >= 0 && n%10 === 0 ? n : 0;
  }
  function remember(n) {
    const k = key();
    if (!k) return false;
    memory.set(k,n);
    try { localStorage.setItem(k,String(n)); return true; } catch (_) { return false; }
  }
  function stats(base) {
    const normal = base || troLv(troGot_()).lv;
    const rides = troMine().filter(r => !isLeave_(r) && !/離脱/.test(String(r.method || ''))).length;
    const rideLv = 1 + Math.floor(rides / 20);
    const level = Math.max(normal, rideLv);
    const next = Math.floor(level / 10 + 1) * 10;
    const target = (next - 1)*20;
    return { normal, rides, rideLv, level, next, target, chosen: saved() <= level ? saved() : 0 };
  }
  function design(tier) {
    const i = tier ? 1 + (tier / 10 - 1)%10 : 0;
    let [name, motif, form, primary, secondary, base, panel, tint] = finishes[i];
    const cycle = tier ? Math.floor((tier/10 - 1)/10) : 0;
    if (cycle) {
      const hue = Math.floor(((tier/10)*137.508)%360);
      const companion = (hue+74)%360;
      name += '・第'+(cycle+1)+'章';
      primary = 'hsl('+hue+' 86% 77%)';
      secondary = 'hsl('+companion+' 82% 79%)';
      base = 'hsl('+companion+' 44% 7%)';
      panel = 'hsl('+hue+' 35% 14%)';
      tint = 'hsl('+hue+' 50% 25%)';
      form = ['frame','arch','rail','line','crown'][(i+cycle)%5];
    }
    return {tier,i,form,name,motif, vars:{a:primary,b:secondary,base,panel,tint}};
  }
  const cssVars = d => Object.entries(d.vars).map(([key,value])=>'--tnl-'+key+':'+value).join(';');
  function paint(tier) {
    const body = document.body;
    if (body.dataset.tnLayout === String(tier)) return;
    const d = design(tier);
    if (!tier) {
      delete body.dataset.tnLayout; delete body.dataset.tnFinish; delete body.dataset.tnForm;
      Object.keys(d.vars).forEach(k=>body.style.removeProperty('--tnl-'+k));
      return;
    }
    body.dataset.tnLayout = String(tier);
    body.dataset.tnFinish = String(d.i);
    body.dataset.tnForm = d.form;
    for (const [k,v] of Object.entries(d.vars)) body.style.setProperty('--tnl-'+k,v);
  }
  function link(state) {
    if (preview === null) paint(state.chosen);
    const current = design(state.chosen);
    return '<button type="button" data-layout-open aria-haspopup="dialog" class="tnl-open">'+
      '<span class="tnl-palette" aria-hidden="true" style="'+cssVars(current)+'"></span>'+
      '<span><b>レイアウト切替</b><small data-tnl-current>'+current.name+'を使用中</small></span>'+
      '<span><b>デザインLv.'+state.level+'</b><small>次はLv.'+state.next+'</small></span>'+
      '<span aria-hidden="true">›</span></button>';
  }
  const previousTro = paneTro, previousSet = paneSet;
  paneTro = function () {
    const html = previousTro.apply(this,arguments);
    const state = stats(Number(html.match(/class="trolvn">Lv\.(\d+)/)?.[1]));
    return html.replace('つぎの段まで あと ','次のレベルまであと').replace('</b> つ','</b>個')
      .replace('そろった</i>','獲得済み</i>').replace('ぜんぶで ','獲得率 ')
      .replace('もう少しで届くもの','もうすぐ獲得')
      .replace(/(<div class="trolvsub">獲得率 [^<]+<\/div>)/,'$1'+link(state));
  };
  paneSet = function () {
    return previousSet.apply(this,arguments).replace('<h2>設定</h2>','$&'+link(stats()));
  };
  function sample(tier, state) {
    const d = design(tier);
    const active = state.chosen === tier, locked = tier > state.level;
    return '<button type="button" class="tnl-swatch" data-tnl-preview="'+tier+
      '" aria-label="'+d.name+'をプレビュー。'+(active?'使用中':locked?'デザインレベル'+tier+'で解放':'使用可能')+
      '" data-tn-finish="'+d.i+'" data-tn-form="'+d.form+'" style="'+cssVars(d)+'">'+
      '<span class="tnl-scene" aria-hidden="true">'+
        '<span class="tnl-sky"><i></i><i></i><i></i></span>'+
        '<span class="tnl-graph"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'+
        '<span class="tnl-table"></span><span class="tnl-dock"><i></i><i></i><i></i><i></i></span>'+
      '</span><strong>'+d.name+'</strong><span class="tnl-state'+(locked?' locked':'')+'">'+
      (active?'✓ 使用中':locked?'Lv.'+tier+'で解放':'使用可能')+'</span></button>';
  }
  let dialog = null, preview = null;
  function sync() {
    if (!key()) { paint(0); return; }
    if (preview !== null) return;
    if (!saved()) { if (document.body.dataset.tnLayout) paint(0); return; }
    const levelNode = document.getElementById('lvChip');
    const level = Number(levelNode?.textContent.match(/Lv\.(\d+)/)?.[1]);
    paint(stats(level).chosen);
  }
  function openPicker(source) {
    if (dialog || !key()) return;
    const owner = key();
    const state = stats();
    const sheet = dialog = document.createElement('dialog');
    sheet.className = 'tnl-gallery';
    sheet.setAttribute('aria-labelledby','tnl-heading');
    let tiers = [0];
    for (let tier=10;tier<=Math.max(110,state.next);tier+=10) tiers.push(tier);
    const remaining = state.target - state.rides;
    const needed = (state.next-1)*3 - troGot_();
    const alternative = (state.next - 1)*3 <= TRO_LIST.length ? '、またはトロフィーあと'+number(needed)+'個' : '';
    sheet.innerHTML =
      '<div class="tnl-toolbar"><div><h2 id="tnl-heading">レイアウト切替</h2><span data-tnl-sub>デザインLv.'+state.level+'</span></div>'+
      '<button type="button" class="tnl-close" data-tnl-close>閉じる</button></div>'+
      '<div class="tnl-browser"><div class="tnl-tally"><div><b>次の特典　Lv.'+state.next+'</b><span>'+
      '乗車あと'+number(remaining)+'本'+alternative+'</span></div>'+
      '<p>トロフィーLv.'+state.normal+'　乗車Lv.'+state.rideLv+'（'+number(state.rides)+'本）</p>'+
      '<p>'+rule+' 乗車数に離脱は含みません。</p></div>'+
      '<p class="tnl-hint">タップすると、未解放のレイアウトも全画面で試せます。</p>'+
      '<div class="tnl-grid">'+tiers.map(tier=>sample(tier,state)).join('')+'</div>'+
      '<p class="tnl-hint">この端末の自分のアカウントに保存します。</p></div>'+
      '<div class="tnl-controls" hidden><button type="button" data-tnl-back>一覧へ</button>'+
      '<button type="button" data-tnl-step="-1" aria-label="前のレイアウト">‹</button>'+
      '<button type="button" data-tnl-step="1" aria-label="次のレイアウト">›</button>'+
      '<button type="button" data-tnl-apply></button></div>';
    const action = sheet.querySelector('[data-tnl-apply]');
    const list = sheet.querySelector('.tnl-browser');
    const controls = sheet.querySelector('.tnl-controls');
    const heading = sheet.querySelector('h2');
    const sub = sheet.querySelector('[data-tnl-sub]');
    const close = sheet.querySelector('[data-tnl-close]');
    const select = n => {
      if (!tiers.includes(n)) return;
      preview = n;
      paint(n);
      sheet.classList.add('tnl-trying');
      list.hidden = true; controls.hidden = false;
      heading.textContent = design(n).name;
      sub.textContent = 'プレビュー';
      action.disabled = n > state.level || n === state.chosen;
      action.textContent = n > state.level ? 'Lv.'+n+'で解放' : n === state.chosen ? '使用中' : '適用する';
    };
    const back = () => {
      const selected = preview;
      preview = null;
      paint(state.chosen);
      sheet.classList.remove('tnl-trying');
      list.hidden = false; controls.hidden = true;
      heading.textContent = 'レイアウト切替';
      sub.textContent = 'デザインLv.'+state.level;
      sheet.querySelector('[data-tnl-preview="'+selected+'"]')?.focus({preventScroll:true});
    };
    let message = '';
    function dismiss() {
      if (sheet.open && sheet.close) sheet.close();
      else cleanup();
    }
    function cleanup() {
      if (dialog !== sheet) return;
      sheet.remove();
      dialog = null; preview = null;
      document.body.classList.remove('tnl-visible');
      sync();
      if (source?.isConnected) source.focus({preventScroll:true});
      if (message) {
        for (const text of document.querySelectorAll('[data-tnl-current]')) text.textContent = message;
        for (const palette of document.querySelectorAll('.tnl-palette')) palette.style.cssText = cssVars(design(saved()));
      }
    }
    sheet.addEventListener('close',cleanup);
    sheet.addEventListener('cancel',e=>{ if (preview !== null) { e.preventDefault(); back(); } });
    sheet.addEventListener('click',e=>{
      const button = e.target.closest('button');
      if (!button) return;
      if (key() !== owner || button.hasAttribute('data-tnl-close')) { dismiss(); return; }
      if (button.hasAttribute('data-tnl-back')) { back(); return; }
      if (button.hasAttribute('data-tnl-preview')) {
        select(Number(button.dataset.tnlPreview));
        controls.querySelector('[data-tnl-back]').focus({preventScroll:true});
      } else if (button.hasAttribute('data-tnl-step')) {
        const index = tiers.indexOf(preview);
        select(tiers[(index + Number(button.dataset.tnlStep) + tiers.length)%tiers.length]);
      } else if (button === action && preview !== null && !action.disabled && preview <= stats().level) {
        const savedOk = remember(preview);
        message = design(preview).name + (savedOk ? 'を使用中' : 'を一時適用中（保存不可）');
        dismiss();
      }
    });
    document.body.appendChild(sheet);
    document.body.classList.add('tnl-visible');
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open','');
    close.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const source = e.target.closest?.('[data-layout-open]');
    if (source) openPicker(source);
  });
  const chip = document.getElementById('lvChip');
  if (chip) new MutationObserver(sync).observe(chip,{childList:true,characterData:true,subtree:true});
  window.addEventListener('storage', e=> {
    if (e.key !== key()) return;
    memory.delete(e.key);
    if (dialog?.open) dialog.close();
    sync();
  });
  sync();
})();
