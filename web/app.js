/* TAXI NOTE 本体 */
const $ = s => document.querySelector(s);

/* ★はじめに出すのは【天気】です（ご指示・2026/11/17
     「天気情報をデフォルトで1番初めに表示する形にしてください」）。
   走り出す前に、まず空と雨雲を見るためです。
   いちど別の画面を選べば、その端末は そこを覚えます。 */
let ME = null, records = [], names = {}, tab = 'in', form = {}, editId = null, msg = '', msgBad = false;
let scOpt = { line: true, label: true }, onlyMine = false;
/* ★折線グラフで、自分で選んだ乗り場（ご指示・2026/11/13
     「その他にも好きに乗り場をカスタムできる選択肢も追加してください」）。
     押した乗り場は、次に開いたときも覚えています。 */
const SCP_KEY = 'tn_sc_picks';
let scPicks = (function (){
  try { return JSON.parse(localStorage.getItem(SCP_KEY) || '[]') || []; }
  catch (e) { return []; }
})();
function scPicksSave(){
  try { localStorage.setItem(SCP_KEY, JSON.stringify(scPicks)); } catch (e) {}
}
/*
 * しぼり込み（まーく様のご指示・2026/11/12）
 *   「各乗り場だけをピンポイントで絞る機能」
 *   「1ヶ月おきのレポート機能(期間設定も自由変更可能)」
 *
 * ★onlyPlace … 1つの乗り場だけに絞る（空なら ぜんぶ）
 * ★period    … いつからいつまでを数えるか
 *      mode:'all'  … ぜんぶ
 *      mode:'c0'   … 今期（16日〜翌月15日）。c1 は前期、c2 はその前…
 *
 *      mode:'auto' … 16日〜月末は前月分、1〜15日は当月分と過去年の同じ締め月（各月15日締め）が対象
 *      mode:'free' … 開始日・終了日を指定
 */
const PERIOD_DEF = 'auto';
let onlyPlace = '', onlyCat = '', onlyBig = '', period = { mode: PERIOD_DEF, from: '', to: '' };
/* ★取り方（GO・Uber…）と、特定（バラシ・関空・チケット・離脱）でも絞れます
     （ご指摘・2026/12/08）。【特定】のページのかわりです。 */
let onlyWay = '', onlySp = '';
const SP_NAMES = ['バラシ', '関空', 'チケット', '離脱'];
/** その記録が、選んだ「特定」に当たるか */
function spHit_(r, k){
  if (!k) return true;
  const no = String((r && r.note) || '') + ' ' + String((r && r.place) || '');
  if (k === 'バラシ') return isCrewPickup_(r);
  if (k === '関空')     return /関空|関西空港/.test(no);
  if (k === 'チケット') return /チケ/.test(no);
  if (k === '離脱')     return isLeave_(r);
  return true;
}
/* 初期値は営業夜と同じ曜日。営業曜日の区分も手動で選べます。 */
let onlyDay = '';
const FILT_KEY = 'tsukemachi.filter';
/* ★開いていたタブを覚えます（ご指示・2026/11/12）
     「更新した時に、勝手に記録に戻ってしまうので、
       開いてたままのタブのまま開き直すようにして欲しい」 */
const TAB_KEY  = 'tsukemachi.tab';
/* ★書きかけの記録も覚えます（ご指示・2026/11/12）
     「1回バックグラウンドにしたり、消したりしても
       できる限り、入力した情報は残った状態にできるように」 */
const FORM_KEY = 'tsukemachi.form';
/* ★固定ボタンを、右に置くか左に置くか（左利きの方のため） */
const HAND_KEY = 'tsukemachi.hand';
let hand = 'r';

/* ★開き直したときは【天気】から出します（ご指示・2026/11/17
     「最初の表示を天気ページにしてください」）。
   ★ただし、見ている最中に画面を更新しただけなら、
     そのタブのまま戻します（ご指示・2026/11/12
     「更新した時に、勝手に記録に戻ってしまうので、
       開いてたままのタブのまま開き直すようにして欲しい」）。
   ★見分けは「最後に触ってから30分たったかどうか」です。
     30分あいたら、乗務のはじめに開き直したとみなして【天気】から。 */
const TAB_AT_KEY   = TAB_KEY + '.at';
const TAB_HOLD_MIN = 30;
// 端末を共用しても、前の利用者の画面・書きかけの乗務記録を開かない。
function accountKey_(key){
  return key + '.' + ME.user.id;
}
function migrateAccountRoute_(){
  // 旧版の表示設定のみを移行する。所有者を保存していない旧下書きは端末に残す。
  try {
    for (const key of [TAB_KEY, TAB_AT_KEY]) {
      const value = localStorage.getItem(key);
      if (value === null) continue;
      if (localStorage.getItem(accountKey_(key)) === null) localStorage.setItem(accountKey_(key), value);
      localStorage.removeItem(key);
    }
  } catch (e) {}
}
function tabTouch(){
  try {
    const key = accountKey_(TAB_AT_KEY);
    const at = Number(localStorage.getItem(key) || 0);
    if (Date.now() - at > 20000) localStorage.setItem(key, String(Date.now()));
  } catch (e) {}
}
function routeHistory_(replace){
  try {
    const current = history.state?.taxiRoute;
    if (current?.user === ME.user.id && current.page === tab) return;
    const state = { ...history.state, taxiRoute:{ user:ME.user.id, page:tab } };
    if (replace || current?.user !== ME.user.id) history.replaceState(state, '');
    else history.pushState(state, '');
  } catch (e) {}
}
function tabSave(replace = false){
  try {
    localStorage.setItem(accountKey_(TAB_KEY), tab);
    localStorage.setItem(accountKey_(TAB_AT_KEY), String(Date.now()));
  } catch (e) {}
  routeHistory_(replace);
}
function tabLoad(){
  try {
    if (sessionStorage.getItem('tn.cabinet.preview.044') === '1') {
      tab = 'in';
      return;
    }
    const at = Number(localStorage.getItem(accountKey_(TAB_AT_KEY)) || 0);
    if (!at || (Date.now() - at) > TAB_HOLD_MIN * 60000) return;
    const current = history.state?.taxiRoute;
    tab = (current?.user === ME.user.id ? current.page : localStorage.getItem(accountKey_(TAB_KEY))) || 'in';
  } catch (e) {}
}
function onRouteBack_(event){
  if (!ME) return;
  const route = event.state?.taxiRoute;
  grab();
  tab = route?.user === ME.user.id ? route.page : 'in';
  msg = '';
  render();
  tabSave(true);
  const sheet = document.getElementById('fabSheet');
  if (sheet && !sheet.hidden) document.getElementById('fabMenu').click();
  window.scrollTo(0, 0);
  (document.querySelector('#tabs [aria-current="page"]') || document.getElementById('fabMenu'))?.focus({preventScroll:true});
}
/** 書きかけが1つでもあるか（日付だけなら、書きかけとは見なしません） */
function formDirty(){
  const f = form || {};
  return !!(String(f.place || '') || String(f.dep || '') || String(f.wait || '') ||
            String(f.fare || '') || String(f.method || '') || String(f.note || ''));
}
function formSave(){
  try {
    if (formDirty()) localStorage.setItem(accountKey_(FORM_KEY), JSON.stringify(form));
    else localStorage.removeItem(accountKey_(FORM_KEY));
  } catch (e) {}
}
function formLoad(){
  try {
    const o = JSON.parse(localStorage.getItem(accountKey_(FORM_KEY)) || 'null');
    if (o && typeof o === 'object') { form = Object.assign({}, form, o); editId = form.editRecordId || null; }
  } catch (e) {}
}
function handLoad(){
  try { const v = localStorage.getItem(HAND_KEY); if (v === 'l' || v === 'r') hand = v; } catch (e) {}
  handApply();
}
function handApply(){
  try {
    document.body.setAttribute('data-hand', hand);
    document.querySelectorAll('[data-hand]').forEach(function (b) {
      if (b.tagName === 'BUTTON') b.classList.toggle('on', b.dataset.hand === hand);
    });
  } catch (e) {}
}

/* 大阪の朝7時に、今夜の候補・曜日・集計終了日を一緒に切り替える。
   記録入力の日付（16時切替）は独立している。 */
let filterNight = '';
function filterNightDate_(now = new Date()){
  return new Date(now.getTime() + (9 - 7) * 3600000).toISOString().slice(0, 10);
}
function weekdayKey_(date){
  return 'weekday-' + new Date(date + 'T00:00:00Z').getUTCDay();
}
function dayMatches_(date, key){
  return !key || (key.startsWith('weekday-') ? weekdayKey_(date) : dayCls(date)) === key;
}
let selectedEventDate_ = '';
function syncFilterNight_(night = filterNightDate_()){
  if (night === filterNight) return false;
  const previous = filterNight;
  filterNight = night;
  onlyDay = dayCls(night);
  period = { mode: PERIOD_DEF, from: '', to: '' };
  selectedEventDate_ = '';
  if (previous && typeof document !== 'undefined') {
    const notice = document.getElementById('eventNotice');
    if (notice) {
      notice.close?.();
      notice.remove();
      document.body.classList.toggle('modalon', !!document.querySelector('.modal'));
    }
    // 時刻が切り替わった直後に古い日付の通知を残さない。
    Promise.resolve().then(() => { evDotOnly_(); loadEv(true); });
  }
  return true;
}
function startNightWatch_(){
  let timer;
  const check = () => {
    clearTimeout(timer);
    if (document.hidden) return;
    const current = filterNightDate_();
    const next = Date.parse(nextYmd(current) + 'T07:00:00+09:00');
    timer = setTimeout(check, Math.max(20, next - Date.now()));
    if (syncFilterNight_(current)) { grab(); render(); }
  };
  window.addEventListener('pageshow', check);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', check);
  check();
}
function filtLoad(){
  syncFilterNight_();
  try {
    const o = JSON.parse(localStorage.getItem(FILT_KEY) || '{}') || {};
    if (typeof o.place === 'string') onlyPlace = o.place;
    if (typeof o.cat === 'string') onlyCat = o.cat;
    if (typeof o.big === 'string') onlyBig = o.big;
    if (typeof o.way === 'string') onlyWay = normMethod(o.way);
    if (typeof o.sp === 'string')  onlySp  = o.sp;
    /* 同じ営業夜の間は、手動で選んだ期間と曜日を引き継ぎます。 */
    if (typeof o.day === 'string' && o.viewRule === 7 && o.dayAt === filterNight) onlyDay = o.day;
    if (typeof o.mine === 'boolean') onlyMine = o.mine;
    if (o.period && typeof o.period.mode === 'string' && o.viewRule === 7 && o.periodAt === filterNight) {
      period = { mode: o.period.mode,
                 from: String(o.period.from || ''), to: String(o.period.to || '') };
    }
  } catch (e) {}
}
function filtSave(){
  try {
    localStorage.setItem(FILT_KEY,
      JSON.stringify({ place: onlyPlace, cat: onlyCat, big: onlyBig, day: onlyDay,
        way: onlyWay, sp: onlySp,
        viewRule: 7, dayAt: filterNight, mine: onlyMine, period: period, periodAt: filterNight }));
  } catch (e) {}
}
/* ★「絞り込みを解除」は、**ぜんぶ**元に戻します（取り方・特定もふくめて）。
     1つでも残ると、数字を読み違えます。 */
function filtClear(){ onlyPlace = ''; onlyCat = ''; onlyBig = '';
  onlyDay = dayCls(filterNight || filterNightDate_());
  onlyMine = false;
  onlyWay = ''; onlySp = '';
  period = { mode: PERIOD_DEF, from:'', to:'' }; filtSave(); }
const filtOn = () => onlyMine || !!onlyPlace || !!onlyCat || !!onlyBig || !!onlyDay ||
  !!onlyWay || !!onlySp || period.mode !== PERIOD_DEF;

/* ---------- 起動 ---------- */
(async () => {
  const s = await requireLogin();
  if (!s) return;
  ME = s;
  /* ★右上は「称号」を出します（まーく様のご指示・2026/11/10）。
     称号を入れていない人は、短い名前。それも無ければメールアドレス。 */
  $('#me').textContent = s.profile.title || s.profile.display_name || s.user.email;
  /* ★「管理者」の札は消しました（ご指示・2026/11/12「文字も省けるものは省いて」）。
       【管理】のボタンが、まーく様にしか出ないので、それで足ります。 */
  if (s.profile.is_admin) { $('#toAdmin').hidden = false; }
  $('#out').addEventListener('click', signOut);
  /* ★タブは nav の中だけとはかぎりません（フィードバックは上の行にあります）。
       どこにあっても、data-t を持つボタンなら切り替わるようにします。 */
  document.body.addEventListener('click', e => {
    const b = e.target.closest ? e.target.closest('[data-t]') : null;
    if (!b || !b.dataset.t) return;
    if (b.dataset.t === 'ev') selectedEventDate_ = '';
    grab(); tab = b.dataset.t; tabSave(); msg = ''; render();
    /*
     * ★押したら、必ず画面の一番上へ戻します（ご指摘・2026/11/24
     *     「各メニューに移動時、どうしてページ上にいかないのでしょうか」
     *     「1回でタップして移動してくれないため」）。
     *
     *   これまで「メニューの中から押したときは戻さない」としていたため、
     *   下のほうを見ている最中にメニューを押すと、
     *   中身は変わっているのに その場に留まり、
     *   **押しても何も起きていないように見えていました**。
     *   ゆっくり動かすのもやめます（動き終わるまで変わらなく見えるため）。
     */
    window.scrollTo(0, 0);
  });
  filtLoad();
  startNightWatch_();                      /* 前に絞ったままの形を思い出す */
  migrateAccountRoute_();
  tabLoad();
  routeHistory_(true);
  window.addEventListener('popstate', onRouteBack_);
  formLoad();                      /* 書きかけの記録を取り戻す */
  handLoad();                      /* 固定ボタンの位置（右利き／左利き） */
  $('#boot').hidden = true; $('#app').hidden = false;
  if (evData) evBoot();
  watchRides_();
  await reload();
  /* 足されたひとことを読みます（台帳に棚が無くても、黙って元のまま） */
  loadSays();
  loadFaces();
  /* きょうの出勤の直しも読みます（棚が無くても、黙って勤務表のまま） */
  loadShifts();
  /* 区切りのアンロックを、みんなのぶんも読みます（ご指示・2026/11/25）。
     台帳に棚が無くても、黙って自分のぶんだけ出ます。 */
  troMarksLoad();
  /* ★はじめての方には、先に案内を出します（ご指示・2026/11/24）。
       とばせます。1回 見たら、もう出しません。 */
  setTimeout(function (){ try { tutOpen(false); } catch (e) {} }, 700);
  /* 新しく手に入れたしるしがあれば、まん中で知らせます */
  setTimeout(function (){ try { troCheck(); } catch (e) {} }, 2200);
  /* 一番上の絵（場所と天気）。場所は、すでに許してくださっているときだけ */
  bnPosLoad(); bnAsk(false); bnTick(false);
  setInterval(function (){ if (!document.hidden) bnTick(false); }, 60000);
  /* 自分で決めたピンの場所を読みます（棚が無くても、黙って元のまま） */
  loadPlaces().then(function (){ if (tab === 'map') render(); });
  /* いま出ている警報・注意報（気象庁）。30分おきに見ます */
  const warnTick = function (){
    loadWarn().then(function (){ try { subSet(document.getElementById('sub')); } catch (e) {} });
  };
  warnTick();
  setInterval(warnTick, 30 * 60 * 1000);
  /*
   * ★「いまアツい」は時刻で中身が変わるので、
   *   1分ごとに描き直します（通信はしません）。
   *   天気は30分ごとに読み直します（気象庁・無料）。
   */
  loadWx();
  /* ★ウィキペディアの紙は、もう読みません（ご指示・2026/11/17
       「Wikipediaを観光する人が見ると思いますか？」）。
     いまは、名前のついたホテル・レストランの表を出しています。
     読む係（buzzLoad）は消していません。あとで戻せるようにしてあります。 */
  setInterval(function (){
    if (document.hidden) return;
    if (syncFilterNight_()) { grab(); render(); return; }
    if (tab === 'in') {
      refreshShiftOutlook();
      refreshDriveSky_();
    } else if (tab === 'recommend') refreshShiftOutlook();
    else if (tab === 'hot' || tab === 'ratio') requestRidePaint_();
    else if (tab === 'sys' && gasStat) {
      const status = document.querySelector('[data-gas-status]');
      if (status) status.outerHTML = gasStatusHead_(gasStat, Date.now());
    }
  }, 60 * 1000);
  setInterval(loadWx, 30 * 60 * 1000);
})();

/* ---------- 読み込み ---------- */
// One reader per page. Do not refresh the whole page or cache private records in storage.
let lastRideLoad = 0;
let rideLoadFailed = false;
const liveRides_ = {
  watched:false, running:null, followUp:0, timer:null, failures:0, checked:0,
  revision:null, probeAfter:0, paint:null, pending:false, quietUntil:0, composing:false,
  touched:new Set(), offline:false
};
function rideStatus_(){
  const status=document.getElementById('ridesStatus');
  if (!status) return;
  status.hidden=!rideLoadFailed;
  if (!rideLoadFailed) return;
  const when=lastRideLoad && new Date(lastRideLoad).toLocaleString('ja-JP',{
    timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  status.querySelector('span').textContent=(liveRides_.offline?'オフラインです。':'乗務記録を更新できません。')+
    (when?when+'に取得した内容を表示しています。':'集計は読み込み後に表示します。')+
    (liveRides_.offline?'通信復帰時に再取得します。':'自動で再試行します。');
  status.querySelector('button').onclick=()=>queueRides_(2);
}
function stopRidePaint_(){
  clearTimeout(liveRides_.paint);
  liveRides_.pending=false;
}
function requestRidePaint_(){
  const state=liveRides_;
  clearTimeout(state.paint);
  state.pending=true;
  if (document.hidden) return;
  // Leave unrelated forms and file pickers intact. Their next normal render sees the new records.
  if (['sys','nippo','ev','set'].includes(tab) && lastRideLoad &&
      (document.getElementById('panes')?.childElementCount || 0)>0) { stopRidePaint_(); return; }
  const focus=document.activeElement;
  if (state.composing || state.touched.size || state.quietUntil>Date.now() || savingRide ||
      focus?.matches?.('input,textarea,select,[contenteditable=true]') ||
      document.querySelector('.modal,dialog[open],.leaflet-popup,.leaflet-dragging')){
    state.paint=setTimeout(requestRidePaint_,1200);
    return;
  }
  stopRidePaint_();
  const x=window.scrollX,y=window.scrollY;
  const draft=document.getElementById('f_date');
  if (draft) grab();
  // Search inputs can contain partial, unapplied text even when no field is focused.
  const texts=Array.from(document.querySelectorAll('#panes input[id],#panesTop input[id],#ktop input[id]'))
    .filter(e=>['text','search','date','number','tel'].includes(e.type)).map(e=>[e.id,e.value]);
  const areas='.scroll,.ledgerTable,.standtable,.tblwrap,.graphScroll';
  const offsets=Array.from(document.querySelectorAll(areas),e=>[e.scrollLeft,e.scrollTop]);
  const focused=focus?.id;
  const view=tab==='map' && pinMap ? [pinMap.getCenter(),pinMap.getZoom()] : null;
  const visibleRide=document.elementFromPoint?.(Math.floor(innerWidth/2),Math.floor(innerHeight/2))?.closest?.('[data-ride-anchor]');
  const anchor=visibleRide && [visibleRide.dataset.rideAnchor,visibleRide.getBoundingClientRect().top];
  render();
  for (const [id,value] of texts) {
    const e=document.getElementById(id);
    if(e && e.value!==value)e.value=value;
  }
  if (focused) document.getElementById(focused)?.focus({preventScroll:true});
  document.querySelectorAll(areas).forEach((el,i)=>{
    if(offsets[i]){el.scrollLeft=offsets[i][0];el.scrollTop=offsets[i][1];}
  });
  if(view){
    const mapContainer=document.getElementById('pinMap');
    leafletReady().then(()=>{
      if(mapContainer?.isConnected && pinMap?._box===mapContainer) pinMap.setView(view[0],view[1],{animate:false});
    }).catch(()=>{});
  }
  let correction=0;
  if(anchor && y>0){
    const row=Array.from(document.querySelectorAll('[data-ride-anchor]')).find(e=>e.dataset.rideAnchor===anchor[0]);
    if (row) correction=row.getBoundingClientRect().top-anchor[1]+window.scrollY-y;
  }
  window.scrollTo({left:x,top:Math.max(0,y+correction),behavior:'instant'});
}

// Optional, row-security-scoped digest. Missing installations keep working with count and full reconciliation.
async function rideVersion_(){
  if (window.SUPABASE_URL==='local:review' || typeof db.rpc!=='function' ||
      Date.now()<liveRides_.probeAfter) return null;
  try {
    const {data,error}=await readWithTimeout_(db.rpc('taxi_note_ride_revision'),5000);
    if (!error && typeof data==='string' && data.length>0) return data;
    liveRides_.probeAfter=Date.now()+30*60000;
  } catch(e){ liveRides_.probeAfter=Date.now()+5*60000; }
  return null;
}
async function readRidePages_(){
  const rows=[];
  let after='',expected=null;
  while(true){
    let query=db.from('rides').select('*',after?{}:{count:'exact'}).order('id',{ascending:true});
    if (after) query=query.gt('id',after);
    const {data,count,error}=await readWithTimeout_(query.limit(500));
    if(error) throw error;
    if(!Array.isArray(data))throw new Error('乗務記録を読み込めませんでした。');
    if(!after && Number.isInteger(count))expected=count;
    if(!data.length)break;
    for(const row of data){
      if(!row?.id || (after && row.id<=after))throw new Error('乗務記録の続きが確認できません。');
      after=row.id; rows.push(row);
    }
    if(expected!==null && rows.length>=expected)break;
  }
  if(expected!==null && rows.length!==expected)throw new Error('乗務記録の件数を再確認します。');
  return rows.sort((a,b)=>String(b.work_date).localeCompare(String(a.work_date)) ||
    (b.dep??-1)-(a.dep??-1) || String(a.id).localeCompare(String(b.id)));
}
function changedRideRows_(next,users){
  if(!lastRideLoad || records.length!==next.length || Object.keys(names).length!==Object.keys(users).length ||
      Object.keys(users).some(id=>names[id]!==users[id]))return true;
  const fields=['id','user_id','date','dep','rawPlace','rawRide','wait','fare','method','note','made','source_key'];
  return next.some((r,i)=>fields.some(k=>records[i][k]!==r[k]));
}
async function getRideSnapshot_(force){
  const state=liveRides_;
  const version=await rideVersion_();
  if(!force && !rideLoadFailed && lastRideLoad){
    const age=Date.now()-lastRideLoad;
    if(version && version===state.revision && age<15*60000)return null;
    if(!version && age<180000 && window.SUPABASE_URL!=='local:review'){
      const head=await readWithTimeout_(db.from('rides').select('id',{count:'exact',head:true}));
      if(head.error)throw head.error;
      if(head.count===records.length)return null;
    }
  }
  // Wait for both requests to settle, even after an error. Never publish only some of the pages.
  const [profiles,pages]=await Promise.allSettled([
    readWithTimeout_(db.from('profiles').select('id,display_name')),readRidePages_()
  ]);
  if(profiles.status!=='fulfilled'||pages.status!=='fulfilled'||profiles.value.error||!Array.isArray(profiles.value.data))
    throw new Error('乗務記録を再確認します。');
  if(version && await rideVersion_()!==version)throw new Error('読み込み中に台帳が更新されました。');
  const users=Object.fromEntries(profiles.value.data.map(p=>[p.id,p.display_name]));
  const next=pages.value.map(rowToRec);
  return {version,users,rows:changedRideRows_(next,users)?fillRides(next):null};
}
function scheduleRides_(){
  const state=liveRides_;
  clearTimeout(state.timer);
  if(!state.watched||document.hidden||state.offline||state.running)return;
  const delay=state.failures?Math.min(120000,5000*Math.pow(2,Math.min(5,state.failures-1))):45000;
  state.timer=setTimeout(()=>queueRides_(1),delay);
}
async function syncRides_(priority){
  const state=liveRides_,first=!lastRideLoad;
  let changed=false;
  try{
    const result=await getRideSnapshot_(priority>=2);
    if(state.followUp>=3)return; // A write completed during this read. Only show its post-write result.
    if(result){
      if(result.rows){
        records=result.rows;names=result.users;
        changed=true;
        try{troGotClear_();}catch(e){}
      }
      lastRideLoad=Date.now();
      state.revision=result.version;
    }
    state.failures=0;state.checked=Date.now();rideLoadFailed=state.offline;
  } catch(e){
    state.failures++;
    rideLoadFailed=true;
  }
  rideStatus_();
  if(priority===3 || (first && lastRideLoad))render();
  else if(changed)requestRidePaint_();
}
// 1 ordinary check, 2 reconnect or retry, 3 initial/post-write load. Polls join a running request.
function queueRides_(priority){
  const state=liveRides_;
  clearTimeout(state.timer);
  if(state.running){
    if(priority===3 || (priority===2 && state.offlineRetry))state.followUp=Math.max(priority,state.followUp);
    return state.running;
  }
  if(priority<3 && (document.hidden||state.offline))return Promise.resolve();
  state.running=(async()=>{
    let next=priority;
    while(next){
      state.followUp=0;
      await syncRides_(next);
      next=state.followUp;
    }
  })().finally(()=>{state.running=null;scheduleRides_();});
  return state.running;
}
async function reload(){return queueRides_(3);}
function watchRides_(){
  const state=liveRides_;
  if(state.watched)return;
  state.watched=true;
  const wake=()=>{
    if(document.hidden){clearTimeout(state.timer);return;}
    if(state.pending)requestRidePaint_();
    if(state.offline && navigator.onLine!==false)state.offline=false;
    if(state.offline)return;
    if(rideLoadFailed || Date.now()-state.checked>=15000)queueRides_(2);
    else scheduleRides_();
  };
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('pageshow',wake);
  window.addEventListener('offline',()=>{
    state.offline=true;rideLoadFailed=true;
    clearTimeout(state.timer);rideStatus_();
  });
  window.addEventListener('online',()=>{
    state.offline=false;
    if(document.hidden)return;
    state.offlineRetry=true;
    queueRides_(2);
    state.offlineRetry=false;
  });
  const quiet=()=>{state.quietUntil=Date.now()+700;};
  window.addEventListener('scroll',quiet,{passive:true});
  document.addEventListener('compositionstart',()=>{state.composing=true;},true);
  document.addEventListener('compositionend',()=>{state.composing=false;quiet();},true);
  document.addEventListener('pointerdown',e=>{state.touched.add(e.pointerId);quiet();},true);
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{
    state.touched.delete(e.pointerId);quiet();
  },true);
  window.addEventListener('blur',()=>{state.touched.clear();state.composing=false;});
}

/* ------------------------------------------------------------
 *  種類（記録用スプレッドシートの「種」と同じ扱い）
 *
 *  ★まーく様のご指示（2026/10/26）：
 *    「GOをゴーとだいちゃん(ダイスケ)が書いてる項目もあるため
 *      4行目以降にゴーがあれば、GOで統一してください」
 *    スプシ側と同じ決まりにしておかないと、
 *    同じ乗車が別の種類として数えられてしまいます。
 * ---------------------------------------------------------- */
/* ★「付け待ち」は、選べる種類から外しました（ご質問・2026/11/13
     「乗り場と付け待ちは、ほぼ同じ意味合いなのに、2つともあるのはなぜですか？」）。
     おっしゃるとおり、同じ乗せ方を2つの名前で持っていました。
     2つあると、同じものが別々に数えられます。
     前に「付け待ち」で入れた記録は、下の normMethod で「乗り場」にそろえます。 */
/* ★「乗り場」は、選べる種類から外しました（ご質問・2026/11/16
     「乗車種類の、乗り場タブというのは必要なのでしょうか
       必要ないならけしてください」）。
     付け待ちで乗せたことは「待ち」の分数で分かるので、
     種類にも持つと、同じことを2か所で言うことになります。
   ★前に「乗り場」「付け待ち」で入れた記録は、そのまま「乗り場」と出ます
     （消していません）。また要るようになれば、ここに1語 戻すだけです。 */
const METHODS = ['GO', 'Uber', 'S.Ride', 'newmo', '無線', '流し', '手上げ',
                 'ホテル', '途中乗り', '呼び込み', '道路'];

const WAY_NAMES  = ['GO', 'Uber', 'S.Ride', 'newmo', '無線', '流し', '手上げ'];
const SPOT_NAMES = ['ホテル', '途中乗り', '呼び込み', '道路'];
/** その記録の「取り方（経路）」。分からなければ空 */
function wayOf(r){
  const m = normMethod(r && r.method);
  return (WAY_NAMES.indexOf(m) !== -1) ? m : '';
}
/** その記録の「場所・状況」。種類の欄にも、そのほかの欄にも入りえます */
function spotOf(r){
  const m = String((r && r.method) || '').trim();
  if (SPOT_NAMES.indexOf(m) !== -1) return m;
  const no = String((r && r.note) || '');
  for (let i = 0; i < SPOT_NAMES.length; i++) {
    if (no.indexOf(SPOT_NAMES[i]) !== -1) return SPOT_NAMES[i];
  }
  return '';
}

/* ----------------------------------------------------------
 *  入れるときに、ひと押しで選べるもの（タブ）
 *  ★まーく様のご指示（2026/11/10）
 *      「待ち時間や乗車時間の分数のタブですが、０～６０分まで
 *        追加してください、また、種類のタブに「流し」は除外して、
 *        他のところに、チケット、バラシ、関空というタブを
 *        追加して下さい」
 * ---------------------------------------------------------- */

/* 分のタブ。0分から100分まで。
   ★まーく様のご指示（2026/11/11）
       「待ち時間や乗車時間は100分まで追加してください」
   ★60分までは5分きざみ、そこから先は10分きざみにしてあります。
     100個ぜんぶをタブにすると、画面が埋まって かえって押しにくい。
   ★1分きざみの細かい数も、欄を押せば候補として出ます（MIN_ALL）。 */
/* ★0〜60分。2行に収めるため、タグの字は数字だけにします（ご指示・2026/11/12） */
/* ★0〜90分。45までが1行目、50以降が2行目に収まります（ご指示・2026/11/12） */
/* ★分のタグ。1段目に 0〜45、2段目に 50〜95（ご指示・2026/11/12
     「45までを1段目にできないのでしょうか
       できたら、区切りよく95まで追加してください」）。
     10個ずつの ます目で並べるので、どの機種でも この形で収まります。 */
const MIN_CHIPS = [0,5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95];
const MIN_ALL = Array.from({ length: 101 }, (_, i) => i);

/* ------------------------------------------------------------
 *  発車時間を、押すだけで入れられるようにする（ご指示・2026/11/12）
 *
 *  ★走りながら入れるので、字を打たせません。
 *    時を押して、分を押せば、それで入ります。
 *  ★時は 17時から 翌4時まで。夜の乗務にある時間だけです。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  よく出る乗車金額（まーく様のご指示・2026/11/12）
 *    600〜900 は100円きざみ、1000〜2900 も100円きざみ。
 *  ★短い乗車は、ここから押すだけで入ります。
 *    これより大きい額は、そのまま打ち込みます。
 * ---------------------------------------------------------- */
/* ★金額のタグ。8個ずつ3段ぴったりに埋まる数にします
     （ご指示・2026/11/12「2段目のギリギリまでタブを追加してください」）。
     600〜900 の4つ＋1000〜2900 の20で、ちょうど24個です。 */
const FARE_CHIPS = [600,700,800,900].concat(
  Array.from({ length: 20 }, (_, i) => 1000 + i * 100));
/* ★乗車金額は、数字を押して足していく形にします（ご指示・2026/11/13）。
     1〜9 を1段目、0・00・000・0000・00000 を2段目に置きます。 */
const FARE_KEYS  = ['1','2','3','4','5','6','7','8','9'];
/* ★00000 は、ありえないので外しました（ご指示・2026/11/13） */
const FARE_ZEROS = ['0','00','000','0000'];

const DEP_H = ['17','18','19','20','21','22','23','00','01','02','03','04'];
const DEP_M = ['00','05','10','15','20','25','30','35','40','45','50','55'];

/** いま入っている発車時間を、時と分に分けて返す */
function depPart(v){
  const t = String(v == null ? '' : v).trim();
  const m = t.match(/^(\d{1,2})\D?(\d{2})$/);
  if (!m) return { h: '', m: '' };
  return { h: ('0' + m[1]).slice(-2), m: m[2] };
}
/** 時か分を押したときの、新しい発車時間 */
function depSet(v, h, mi){
  const p = depPart(v);
  const H = (h != null) ? h : (p.h || '00');
  const M = (mi != null) ? mi : (p.m || '00');
  return H + M;
}

/* 種類のタブ。「流し」は出しません（ご指示）。
   ★METHODS からは消していません。
     消すと、前に「流し」で入れた記録の書き方がそろわなくなるためです。
   ★「途中乗り」を足しました（ご指示・2026/11/11）。
     タブに出すものは、ここに名前で並べます。
     書き間違えると出なくなるので、検査（webnews.test.js）で
     「7つ ぜんぶ METHODS にある」ことを押さえています。 */
/* ★S.Ride を Uber の横に。付け待ちは出しません（ご指示・2026/11/12）
   ★「乗り場」も外しました（ご質問・2026/11/16） */
/* ★取り方（経路）の札だけにします。場所・状況は「そのほか」の札へ移しました
     （ご指摘・2026/12/08）。むかしの記録は、そのまま読めます。 */
const METHOD_CHIP_NAMES = ['GO', 'Uber', 'S.Ride', 'newmo', '無線', '手上げ'];
const METHOD_CHIPS = METHOD_CHIP_NAMES.filter(m => METHODS.indexOf(m) !== -1);

/* 「他」のタブ。よく書くものを、ひと押しで入れられるように。
   ★「行先：」は“書き出し”なので、押すと欄に入れたうえで
     そのまま続きを打てるようにしています（ご指示・2026/11/11）。 */
/*
 * ★★★「乗せずに離脱」を1押しで残せるようにします（ご指摘・2026/12/08
 *   「日々の記録にも、場所と待ち分数を残せる『乗せずに離脱』があると、
 *     各乗務員の経験から同じ比較ができます」）。
 *
 *   これが入ると、乗り場ごとに
 *     ・並んで、お客さまを乗せられた割合
 *     ・乗せたあと、ロングになった割合
 *   を分けて見られます（先輩データと同じ見方です）。
 *   新しい棚は作りません。「そのほか」の欄に字を入れるだけなので、
 *   スプレッドシートにも台帳にも、そのまま入ります。
 */
const NOTE_CHIPS = ['行先：', '離脱', 'ホテル', '途中乗り', 'チケット', 'バラシ', '関空'];
/* 見分ける係（isLeave_）は、「いまアツい」の始めに置いてあります */

/* ------------------------------------------------------------
 *  つけ待ち場所を、地図で確かめる
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「記録の際の乗車位置ですが、Googleマップと連携して、
 *        場所の確認作業（今後、同じ名前なら同じ場所として記録する、
 *        みたいなチェックボタンも付ける）、
 *        一覧を見た時に場所をクリックしたら、
 *        そこへGoogleマップへ飛ぶ形にしてください」
 *
 *  ★お金はかかりません。Googleマップの「検索して開くだけ」の
 *    住所を組み立てています。地図の鍵（有料のもの）は使いません。
 *  ★「同じ名前なら同じ場所」の印は、**その端末に覚えます**。
 *    みんなで分け合う形にするには台帳の棚を足す必要があるので、
 *    まずは自分の端末だけ。印が付いた場所は、一覧で ✓ が出ます。
 * ---------------------------------------------------------- */
const PLACE_OK_KEY = 'tsukemachi.place.ok';

/* ------------------------------------------------------------
 *  似ている乗り場の名前に、気づく（ご指示・2026/11/12）
 *    「乗り場名入力時、似ている乗り場名があれば
 *      もしかして、○○と同じですか？ という最終確認も出してください」
 *
 *  ★同じ場所が2つの名前で入ると、どちらも件数が足りず、
 *    どちらの数字も当てになりません。一番静かな事故です。
 * ---------------------------------------------------------- */
/** 見比べ用に、名前をそろえる（全角・半角・空白・記号を取る） */
function pkey(v){
  let t = String(v == null ? '' : v).trim().toLowerCase();
  t = t.replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  t = t.replace(/[\s\u3000ー－\-・．.,、。「」（）()]/g, '');
  /* ★ひらがなとカタカナのゆれも、同じ所として見ます
       （ご指示・2026/11/12「ひらがなやカタカタの表記揺れがある場合は
         基本的に、初めに登録した名前に合わせてください」）。
       「なんば南」と「ナンバ南」が別の所になると、
       どちらの数字も当てになりません。 */
  t = t.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  return t;
}
/** 1字違いまでの近さを見る（レーベンシュタイン） */
function pdist(a, b){
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 9;
  const d = [];
  for (let i = 0; i <= m; i++) d[i] = [i];
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1,
                       d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  }
  return d[m][n];
}
/** いま打った名前に似ている、すでにある乗り場を1つ返す（無ければ空） */
function placeSuggest(name){
  const k = pkey(name);
  if (k.length < 2) return '';
  const list = places();
  /* そのものズバリがあれば、聞く必要はありません */
  for (const p of list) if (pkey(p) === k) return '';
  let best = '', bd = 9;
  for (const p of list) {
    const q = pkey(p);
    if (!q) continue;
    /* 片方がもう片方を丸ごと含むときも、同じ所の言い方違いが多い */
    let dd = pdist(k, q);
    if (dd > 1 && (q.indexOf(k) === 0 || k.indexOf(q) === 0) &&
        Math.abs(q.length - k.length) <= 2) dd = 1;
    if (dd < bd) { bd = dd; best = p; }
  }
  return bd <= 1 ? best : '';
}
/* ------------------------------------------------------------
 *  乗り場の名前を、きれいに並べる
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「こういう、新地〇〇なら、ちゃんと順番通りに並べて欲しいです。
 *      ドン〇〇など、各番号があるものは同様で、
 *      しっかり綺麗に整列を徹底してください」
 *
 *  ★番号の付いた名前（新地4・新地17…）は、番号の小さい順に。
 *  ★同じ呼び名のまとまり（新地／ドン…）ごとに、ひとかたまりにします。
 *  ★まとまりの順は、記録の多い順。よく行く所が、上に来ます。
 *    （1〜2件しか無い所が、名前の順で上に来ると使えません）
 * ---------------------------------------------------------- */
/** 名前を「呼び名」と「番号」に分けます（新地17 → 新地 / 17） */
function placeSplit(p){
  const t = String(p == null ? '' : p).trim();
  const m = t.match(/^(.*?)[ 　]*(\d+)[ 　]*([^\d]*)$/);
  if (!m || !m[1]) return { base: t, num: -1, tail: '' };
  return { base: m[1].trim(), num: +m[2], tail: (m[3] || '').trim() };
}
/** [{p, n}] を、まとまりごと・番号の小さい順に並べます */
function sortPlaces(rows){
  const g = {}, order = [];
  rows.forEach(function (o){
    const sp = placeSplit(o.p);
    const k = sp.base || String(o.p);
    if (!g[k]) { g[k] = { k: k, n: 0, items: [] }; order.push(k); }
    g[k].n += (+o.n || 0);
    g[k].items.push({ o: o, s: sp });
  });
  return order.map(function (k){ return g[k]; })
    .sort(function (a, b){ return b.n - a.n || (a.k < b.k ? -1 : 1); })
    .reduce(function (acc, grp){
      grp.items.sort(function (x, y){
        if (x.s.num !== y.s.num) return x.s.num - y.s.num;
        return (String(x.o.p) < String(y.o.p)) ? -1 : 1;
      });
      grp.items.forEach(function (it){ acc.push(it.o); });
      return acc;
    }, []);
}

/* ------------------------------------------------------------
 *  同じ所は、1つの名前にそろえる
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「ミナミ15は、ドン15と同じ扱いですので、ドン15に統一してください」
 *
 *  ★別の名前で入っていると、同じ乗り場が2行に分かれ、
 *    どちらの数字も当てになりません。読み込んだ時点でそろえます。
 *  ★新しい言いかえが出てきたら、ここに1行足すだけです。
 * ---------------------------------------------------------- */
const PLACE_ALIAS = [
  /* ミナミ15番・ミナミ15 → ドン15（ご指示・2026/11/13） */
  { t: /^(?:ミナミ|ﾐﾅﾐ|みなみ)[ 　]*(\d+)[ 　]*番?$/, to: function (m){ return 'ドン' + m[1]; } }
];
function aliasPlace(p){
  const t = String(p == null ? '' : p).trim();
  if (!t) return t;
  for (let i = 0; i < PLACE_ALIAS.length; i++) {
    const m = t.match(PLACE_ALIAS[i].t);
    if (m) return PLACE_ALIAS[i].to(m);
  }
  return t;
}

/** 「このままでよい」と言われた名前は、二度と聞きません */
const placeAskOk = {};

/** 場所の名前から、Googleマップで開く住所を作る */
function mapUrl(place){
  const q = String(place || '').trim();
  if (!q) return '';
  // Exact registered pins take priority. A district match alone can
  // incorrectly collapse several numbered stands into one point.
  const pin = placeFix[pkey(q)];
  const point = pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lon) &&
    Math.abs(pin.lat) <= 90 && Math.abs(pin.lon) <= 180 && (pin.lat !== 0 || pin.lon !== 0);
  const query = point ? pin.lat + ',' + pin.lon : /大阪|梅田|新地|難波|ミナミ/.test(q) ? q : '大阪 ' + q;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
}
/** 「この名前は、この場所でよい」と印をつけた一覧 */
function placeOkList(){
  try { return JSON.parse(localStorage.getItem(PLACE_OK_KEY) || '[]') || []; }
  catch (e) { return []; }
}
function placeOk(p){ return placeOkList().indexOf(String(p || '')) !== -1; }
/**
 * この乗り場の場所が、もう分かっているか。
 *
 * ★まーく様のご指示（2026/11/13）
 *   「この地図であっている、というタグがやはりよく分かりません。
 *     場所入力時、自信を持ってピンを刺せるなら自動処理して欲しいですし、
 *     不明であれば、ピンを刺してくださいと、各乗り場の初回だけ
 *     誘導する形にしてください」
 *
 * ★「分かっている」とみなすのは、次のどれか。
 *     ① すでに記録に出てくる名前（みんなの記録ぜんぶから見ます）
 *     ② 一度でも地図で開いた名前
 *   どちらかに当たれば、何も聞かずに そのまま記録します。
 *   初めて出てきた名前のときだけ、1回だけ 地図へ誘います。
 */
function placeKnown(p){
  const k = pkey(p);
  if (!k) return true;                     // 空のときは、聞きません
  if (placeOk(p)) return true;             // ② 一度 地図で開いた
  for (let i = 0; i < records.length; i++) {
    const q = records[i].place;
    if (q && pkey(q) === k && records[i].id !== editId) return true;   // ① もう記録にある
  }
  return false;
}
/** 地図を開いた名前は、以後 聞きません */
function placeOkAdd(p){
  const k = String(p || '').trim(); if (!k || placeOk(k)) return;
  try { localStorage.setItem(PLACE_OK_KEY, JSON.stringify(placeOkList().concat([k]))); } catch (e) {}
}
function placeOkToggle(p){
  const k = String(p || ''); if (!k) return;
  let L = placeOkList();
  L = (L.indexOf(k) !== -1) ? L.filter(x => x !== k) : L.concat([k]);
  try { localStorage.setItem(PLACE_OK_KEY, JSON.stringify(L)); } catch (e) {}
}

/** 書き方のゆれを、1つの言い方にそろえる */
function normMethod(v){
  const t = String(v == null ? '' : v).trim();
  if (!t) return '';
  // 「ゴ」「ゴー」「ｺﾞｰ」「go」「ＧＯ」→ GO
  if (/^(ゴ[ー\-ｰ]?|ｺﾞ[ー\-ｰ]?|go|ＧＯ)$/i.test(t)) return 'GO';
  if (/^(uber|ウーバー|ｳｰﾊﾞｰ|うーばー)$/i.test(t)) return 'Uber';
  if (/^(newmo|ニュ[ー-]モ|ﾆｭｰﾓ)$/i.test(t)) return 'newmo';
  if (/^(無線|むせん)$/.test(t)) return '無線';
  /* ★エスライドは S.Ride にそろえます（ご指示・2026/11/12）。
       2つの書き方が残ると、同じものが別々に数えられます。 */
  if (/^(s[\.\s]?ride|エスライド|ｴｽﾗｲﾄﾞ|Ｓライド|sライド)$/i.test(t)) return 'S.Ride';
  /* ★「付け待ち」＝「乗り場」。同じ乗せ方なので、1つにそろえます
       （ご質問・2026/11/13）。別々に残すと、売上が2つに割れて読めません。 */
  if (/^(付け?待ち?|つけ待ち|つけまち|ﾂｹﾏﾁ)$/.test(t)) return '乗り場';
  return t;
}

/** 種類ごとの色分け（スプシの H列と同じ考え方） */
function mcls(v){
  const t = String(v || '');
  if (t.indexOf('GO') !== -1)   return 'go';
  if (t.indexOf('Uber') !== -1) return 'uber';
  if (t.indexOf('無線') !== -1) return 'musen';
  return '';
}

/**
 * その1本にかけた時間（分）を、次の記録から自動で割り出します。
 *
 * ★まーく様のご指示（2026/11/12）
 *   「乗車時間は入力として不要ですし、その後の記録としての
 *     待ち時間－発車時間で、自動で割り出せるじゃないですか」
 *
 * ★同じ人・同じ営業日で、次に発車した1本の
 *   「つけ待ちを始めた時刻（発車 − 待ち）」までを数えます。
 * ★その夜の最後の1本は、次が無いので「不明」のままにします。
 *   0分として数えると、時間単価が跳ね上がって嘘になります。
 */
function autoRide(r, next){
  if (!isUnk(r.ride)) return r.ride;             // 昔の記録は、入っている値を使う
  if (!next || isUnk(r.dep) || isUnk(next.dep) || isUnk(next.wait) || +next.dep <= +r.dep) return null;
  const m = Math.round((+next.dep - +r.dep) * 60) - Number(next.wait);
  /* ★ありえない長さ（3時間超・マイナス）は「不明」にします。
       入力のずれを、そのまま数字にしないためです。 */
  return (m >= 0 && m <= 180) ? m : null;
}
/** 読み込んだ記録ぜんぶに、自動の乗車時間を入れます */
function fillRides(list){
  /* ★まず、言いかえを1つの名前にそろえます（ミナミ15番 → ドン15）。
       そのあと、書き方のゆれ（ひらがな・カタカナ・空白）も、
       一番はじめに入れた書き方にそろえます。
       ここでそろえておけば、どの画面でも 1行にまとまります。 */
  list.forEach(function (r){ if (r.place) r.place = aliasPlace(r.place); });
  const first = {};
  [...list].sort(function (a, b){ return (a.date < b.date ? -1 : 1); })
    .forEach(function (r){
      if (!r.place) return;
      const k = pkey(r.place);
      if (!first[k]) first[k] = r.place;
    });
  list.forEach(function (r){
    if (r.place && first[pkey(r.place)]) r.place = first[pkey(r.place)];
  });
  const byShift = new Map();
  for (const r of list) {
    if (isUnk(r.dep)) continue;
    const key = r.user_id + '|' + r.date;
    if (!byShift.has(key)) byShift.set(key, []);
    byShift.get(key).push(r);
  }
  for (const shift of byShift.values()) {
    shift.sort((a,b) => a.dep - b.dep);
    shift.forEach((row,i) => {
      const next = shift[i+1];
      const tied = shift[i-1]?.dep === row.dep || (next && shift[i+2]?.dep === next.dep);
      row.ride = autoRide(row, tied ? null : next);
    });
  }
  return list;
}

const rowToRec = r => ({
  id: r.id, user_id: r.user_id, date: r.work_date, place: r.place, rawPlace: r.place, rawRide: r.ride_min,
  /* ★不明（空っぽ）は、0に変えずに そのまま持ちます。
       0と不明を混ぜると、平均も時間単価も狂うためです。 */
  dep: (r.dep == null ? null : +r.dep), wait: r.wait_min, ride: r.ride_min, fare: r.fare,
  method: r.method || '', note: r.note || '', source_key: r.source_key || '',
  /* ★入れた時刻。「どれが今いれた記録か」を出すために持ちます
       （ご指示・2026/11/16「新規の記録を1番上にしてください」） */
  made: r.created_at || '',
  get who(){ return names[this.user_id] || '—'; }
});
/**
 * 表示名から、その人の id を引く。
 *
 * ★記録用スプレッドシートから移すとき、「営」の欄に
 *   ﾀﾞｲｽｹ・ｼｭﾝ のような名前が入っています。
 *   それを、このアプリの人と結びつけるために使います。
 *   半角カナ・全角・空白の違いは気にしません。
 */
/* --nkey-start-- ここから下は gas/test/webname.test.js が取り出して検査します */
const nkey = v => {
  /*
   * ★半角カナを、きちんと全角に直します（2026/11/10 に直しました）。
   *
   *   前は「ﾀﾞｲｽｹ」が「タﾞイスケ」にし必ず、
   *   「ダイスケ」と別の字あつかいでした。
   *   小さい字（ｭ）と長音（ｰ）も直していませんでした。
   *   そのため、スプシから取り込むと
   *   **ほとんどの記録が、取り込んだ人の名義で入って**いました。
   *   売上が人ごとに狂うので、一番重い間違いです。
   */
  let s = String(v == null ? '' : v).replace(/[\s　]/g, '');
  const H  = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝｧｨｩｪｫｬｭｮｯｰ';
  const Z  = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンァィゥェォャュョッー';
  const DK = 'カキクケコサシスセソタチツテトハヒフヘホウ';
  const DZ = 'ガギグゲゴザジズゼゾダヂヅデドバビブベボヴ';
  const PK = 'ハヒフヘホ';
  const PZ = 'パピプペポ';
  let out = '';
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    const j = H.indexOf(c);
    if (j >= 0) c = Z[j];
    const nx = s[i + 1];
    // ★濁点・半濁点は、前の字とくっつけて1文字にします
    if (nx === 'ﾞ' || nx === '゛' || nx === '\u3099') {
      const k = DK.indexOf(c);
      if (k >= 0) { c = DZ[k]; i++; }
    } else if (nx === 'ﾟ' || nx === '゜' || nx === '\u309A') {
      const k = PK.indexOf(c);
      if (k >= 0) { c = PZ[k]; i++; }
    }
    out += c;
  }
  return out.toLowerCase();
};
/* --nkey-end-- */

function idByName(name){
  const k = nkey(name);
  if (!k) return '';
  for (const id in names) if (nkey(names[id]) === k) return id;
  // 「ﾀﾞｲｽｹ」と「ダイスケ」のように、片方が片方を含む形も拾う
  for (const id in names) {
    const n = nkey(names[id]);
    if (n && (n.indexOf(k) !== -1 || k.indexOf(n) !== -1)) return id;
  }
  return '';
}

/* ------------------------------------------------------------
 *  1か月ざんまいの「期」（まーく様のご指示・2026/11/12）
 *
 *  ★16日から、翌月の15日まで を1つの期として数えます。
 *    スプシのレポートと、まったく同じ区切りです。
 *    違う区切りにすると、同じ月なのに数が合わなくなります。
 * ---------------------------------------------------------- */
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());

/** その日が入っている期の、はじまりの日（16日） */
function cycleStart(d){
  return (d.getDate() >= 16) ? new Date(d.getFullYear(), d.getMonth(), 16)
                             : new Date(d.getFullYear(), d.getMonth()-1, 16);
}
/** n期まえの「はじまり〜おわり」 */
function cycleOf(n){
  const [y,m,dd] = (filterNight || filterNightDate_()).split('-').map(Number);
  const s = cycleStart(new Date(y, m-1, dd));
  s.setMonth(s.getMonth() - n);
  const e = new Date(s.getFullYear(), s.getMonth()+1, 15);
  return { from: ymd(s), to: ymd(e) };
}
/** 選べる期を、新しい順に。記録のある所までしか出しません */
function cycleList(){
  const ds = records.map(r => r.date).filter(Boolean).sort();
  const oldest = ds[0] || today();
  const out = [];
  for (let n = 0; n < 36; n++) {
    const c = cycleOf(n);
    out.push(c);
    if (c.from <= oldest) break;
  }
  return out;
}
/** いま数えている「いつからいつまで」 */
// 締め月は前月16日から当月15日。月初から15日だけ過去年の同じ締め月も集計。
let cachedAutoCycle_;
function autoCycle_(night = filterNight || filterNightDate_()){
  if (cachedAutoCycle_?.night === night) return cachedAutoCycle_;
  const [year, month, day] = night.split('-').map(Number);
  const from = new Date(Date.UTC(year, month - 2, 16)).toISOString().slice(0, 10);
  const to = day <= 15 ? night : night.slice(0, 8) + '15';
  cachedAutoCycle_ = { from, to, night, history: day <= 15 };
  return cachedAutoCycle_;
}
function autoIncludes_(date, p){
  if (typeof date !== 'string' || date.length !== 10 || date > p.to) return false;
  if (date >= p.from) return true;
  if (!p.history) return false;
  // 1月締めは前年12月から始まる。過去年の締め月は15日分まで含める。
  const m = date.slice(5, 7), d = date.slice(8);
  return (m === p.from.slice(5, 7) && d >= '16') || (m === p.to.slice(5, 7) && d <= '15');
}
function shortPeriodDay_(date){
  return Number(date.slice(5, 7)) + '/' + Number(date.slice(8));
}
function autoLabel_(p){
  return shortPeriodDay_(p.from) + '〜' + shortPeriodDay_(p.to) + (p.history ? ' ＋過去年の同月' : '（前月分）');
}
function autoPeriodNote_(){
  if (period.mode !== PERIOD_DEF) return '';
  const p = autoCycle_();
  const year = Number(p.to.slice(0,4)), month = Number(p.to.slice(5,7));
  const first = shortPeriodDay_(p.from), last = shortPeriodDay_(p.to);
  const range = Number(p.from.slice(0,4)) + '/' + first + '〜' + (month === 1 ? year + '/' : '') + last;
  return '<div class="tn-date-scope"><span>営業日 ' + fmtD(p.night) + ' ・ 朝7時に切り替え</span>' +
    '<span>' + (p.history ? '当月分 ' : '前月分 ') + range + '</span>' +
    (p.history ? '<span>過去年も ' + first + '〜' + month + '/15 を集計</span>' : '') + '</div>';
}
function periodRange(){
  if (period.mode === PERIOD_DEF) return autoCycle_();
  if (period.mode === 'free') return { from: period.from || '', to: period.to || '' };
  const m = /^c(\d+)$/.exec(period.mode);
  if (m) return cycleOf(Number(m[1]));
  return { from: '', to: '' };
}
/** 画面に出す、期間の言い方 */
function periodLabel(){
  if (period.mode === 'all') return '全期間';
  const r = periodRange();
  if (period.mode === PERIOD_DEF) return autoLabel_(r);
  if (!r.from && !r.to) return '全期間';
  /* ★いま進んでいる期は、おしりを「記録のある 一番新しい営業日」に
       します（ご指示・2026/11/13「〇/〇(曜)←最新の営業曜日」）。
     まだ来ていない日まで書くと、いつの分か分からなくなります。 */
  const ds = records.map(x => x.date).filter(Boolean).sort();
  const last = ds[ds.length - 1] || '';
  let to = r.to;
  if (to && last && last < to && (!r.from || r.from <= last)) to = last;
  const a = r.from ? fmtD(r.from) : 'はじめ';
  const b = to     ? fmtD(to)     : 'いま';
  return a + ' 〜 ' + b;
}

/** 選んだ乗り場（と分け方）に当てはまるか */
function hitPlace(r){
  const q = splitSel(onlyPlace);
  if (q.place && pkey(r.place) !== pkey(q.place)) return false;
  if (q.cat && recCat(r) !== q.cat) return false;
  return true;
}

const inPeriod = r => {
  const p = periodRange();
  if (period.mode === PERIOD_DEF) return autoIncludes_(r.date, p);
  if (p.from && r.date < p.from) return false;
  if (p.to   && r.date > p.to)   return false;
  return true;
};
/*
 * ★ここが、ぜんぶの画面のもとになる「数える記録」です。
 *   人・乗り場・期間、3つとも ここで1回だけ絞ります。
 *   画面ごとに別々に絞ると、どこかで必ず取りこぼします。
 */
const visible = () => records.filter(r =>
  (!onlyMine  || r.user_id === ME.user.id) &&
  (!onlyPlace || hitPlace(r)) &&
  (!onlyCat   || recCat(r) === onlyCat) &&
  (!onlyBig   || recBig(r) === onlyBig) &&
  dayMatches_(r.date, onlyDay) &&
  (!onlyWay   || wayOf(r) === onlyWay) &&
  spHit_(r, onlySp) &&
  inPeriod(r));
/*
 * ★「営業曜日べつ」のグラフだけは、**営業曜日の絞りを外して**数えます。
 *   区分どうしを比べる図なので、1つの区分だけに絞ると
 *   棒が1本しか立たず、何も比べられません
 *   （ご指摘・2026/12/07「Googleスクリプトと、webサイトで表示が違う」）。
 *   ほかの絞り（乗り場・期間・誰の）は、そのまま効きます。
 */
const visibleAllDay = () => records.filter(r =>
  (!onlyMine  || r.user_id === ME.user.id) &&
  (!onlyPlace || hitPlace(r)) &&
  (!onlyCat   || recCat(r) === onlyCat) &&
  (!onlyBig   || recBig(r) === onlyBig) &&
  (!onlyWay   || wayOf(r) === onlyWay) &&
  spHit_(r, onlySp) &&
  inPeriod(r));
const canEdit = r => r.user_id === ME.user.id || ME.profile.is_admin;
const sorted  = () => [...visible()].sort((a,b) => a.date === b.date ? b.dep - a.dep : (a.date < b.date ? 1 : -1));

/* ------------------------------------------------------------
 *  表の並び（ご指示・2026/11/16）
 *
 *  ★まーく様のご指示
 *    「これ、どういう順番なのですか？
 *      スプシにならって(順序は逆) まず、日付が新しいものが上に来る形にして
 *      順番は、エリア順でわけてください
 *      また、ドン〇〇や、新地〇〇なども、順番が1が先に来て、
 *      番号が多いものが下に来る形にしてください」
 *
 *  ① 営業日が新しい順（記録用スプレッドシートの逆）
 *  ② 同じ日の中は、エリアの近い順（CAT_ORDER）
 *  ③ 同じエリアの中は、乗り場の名前順。数字は数として比べます
 *     （新地1 → 新地7 → 新地8、ドン1 → ドン15）
 *  ④ 同じ乗り場の中は、遅い時刻が上
 * ---------------------------------------------------------- */

/* ------------------------------------------------------------
 *  表の並べかえと、絞り込み（ご指示・2026/11/16）
 *
 *  ★まーく様のご指示
 *    「名 付 待 発 金 乗 種･他
 *      これらは、スプシと同じく、フィルタをかけられるようにして、
 *      並び替えをできるようにしてください
 *      並び順のデフォルトは、新しい登録が上から順にしてください」
 *
 *  ★並びの既定は「新しく入れたものが上」です（入れた時刻の順）。
 *    営業日の順ではありません。入れたばかりのものが、必ず一番上に来ます。
 *  ★見出しを押すと、その欄で並べ直します。もう一度押すと 逆さまになります。
 *  ★絞り込みは、見出しの下の欄に字を入れるだけです。
 *    書いてある字が ふくまれていれば残ります（スプシのフィルタと同じ考え方）。
 * ---------------------------------------------------------- */
const TBL_SORT_KEY = 'tn_tbl_sort';
const TBL_FIL_KEY  = 'tn_tbl_fil';
/* k … どの欄で並べるか　d … 1なら小さい順、-1なら大きい順 */
let tblSort = (function (){
  try { return JSON.parse(localStorage.getItem(TBL_SORT_KEY) || 'null') ||
    { k: 'made', d: -1 }; } catch (e) { return { k: 'made', d: -1 }; }
})();
let tblFil = (function (){
  try { return JSON.parse(localStorage.getItem(TBL_FIL_KEY) || '{}') || {}; }
  catch (e) { return {}; }
})();
let tblFilOpen = false;      /* 絞り込みの欄を出しているか */

function tblSortSet(k){
  if (tblSort.k === k) tblSort.d = -tblSort.d;
  else tblSort = { k: k, d: (k === 'made' || k === 'fare' || k === 'dep') ? -1 : 1 };
  try { localStorage.setItem(TBL_SORT_KEY, JSON.stringify(tblSort)); } catch (e) {}
}
function tblFilSet(k, v){
  if (v) tblFil[k] = v; else delete tblFil[k];
  try { localStorage.setItem(TBL_FIL_KEY, JSON.stringify(tblFil)); } catch (e) {}
}
function tblFilOn(){ return Object.keys(tblFil).length > 0; }

/* 絞り込みに使う「その行の字」を作ります（画面に出ている形と同じにします） */
function tblCell(r, k){
  if (k === 'date')   return String(fmtD(r.date || '')).replace(/\((.)\)/, '$1');
  if (k === 'who')    return kana(r.who);
  if (k === 'tsuke')  return showT(tsuke(r));
  if (k === 'wait')   return isUnk(r.wait) ? UNK : String(r.wait);
  if (k === 'dep')    return showT(r.dep);
  if (k === 'fare')   return isUnk(r.fare) ? UNK : String(r.fare);
  if (k === 'place')  return canonPlace(r.place || '');
  if (k === 'method') return normMethod(r.method || '');
  if (k === 'note')   return String(r.note || '');
  return '';
}
/** 絞り込みを通します（書いてある字が ふくまれていれば残ります） */
function tblFilter(list){
  const ks = Object.keys(tblFil);
  if (!ks.length) return list;
  return list.filter(function (r){
    return ks.every(function (k){
      const want = toHalfW(String(tblFil[k] || '')).toLowerCase();
      if (!want) return true;
      return toHalfW(tblCell(r, k)).toLowerCase().indexOf(want) !== -1;
    });
  });
}

/* --tsort-start-- ここから下は gas/test/webnews.test.js が取り出して検査します */
/**
 * 乗り場の名前を、並べるための形にします。
 * ★数字は4桁にそろえて書き直します。
 *   字のまま比べると「ドン15」が「ドン2」より前に来てしまいます。
 */
function placeKey(p){
  const v = toHalfW(String(p == null ? '' : p)).trim();
  return v.replace(/\d+/g, function (d){ return ('0000' + d).slice(-4); });
}

/**
 * 表に出す順に並べ替えます。
 *
 * ★既定は「新しく入れたものが上」です（ご指示・2026/11/16
 *     「並び順のデフォルトは、新しい登録が上から順にしてください」）。
 *   営業日の順ではありません。入れたばかりのものが、必ず一番上に来ます。
 * ★見出しを押すと、その欄で並べ直します。
 * ★並べ方が決まらないときは、日 → エリア → 乗り場の番号 の順にします。
 */
function tableSort(list){
  const k = (tblSort && tblSort.k) || 'made';
  const d = (tblSort && tblSort.d) || -1;
  /* その欄の「並べるための値」。数で比べられるものは数で比べます */
  const key = function (r){
    if (k === 'made')   return String(r.made || '');
    if (k === 'who')    return kana(r.who);
    if (k === 'tsuke')  { const v = tsuke(r); return v == null ? -1 : v; }
    if (k === 'wait')   return isUnk(r.wait) ? -1 : +r.wait;
    if (k === 'dep')    return r.dep == null ? -1 : r.dep;
    if (k === 'fare')   return isUnk(r.fare) ? -1 : +r.fare;
    if (k === 'place')  return placeKey(canonPlace(r.place));
    if (k === 'method') return normMethod(r.method || '');
    if (k === 'note')   return String(r.note || '');
    if (k === 'date')   return String(r.date || '');
    return '';
  };
  /* ★「不明」は、どちら向きに並べても 一番 下にします。
       0として上に出すと、0円・0分だと思われてしまいます
       （不明と0は、別のものです）。 */
  const unk = function (r){
    if (k === 'wait') return isUnk(r.wait);
    if (k === 'fare') return isUnk(r.fare);
    if (k === 'dep')  return r.dep == null;
    if (k === 'tsuke') return tsuke(r) == null;
    return false;
  };
  return [...list].sort(function (a, b){
    const ua = unk(a), ub = unk(b);
    if (ua !== ub) return ua ? 1 : -1;
    const ka = key(a), kb = key(b);
    if (ka !== kb) return (ka < kb ? -1 : 1) * d;
    /* 同じときの、決まった並び（いつ見ても同じ順になるように） */
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    const ca = CAT_ORDER.indexOf(recCat(a)), cb = CAT_ORDER.indexOf(recCat(b));
    if (ca !== cb) return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
    const pa = placeKey(canonPlace(a.place)), pb = placeKey(canonPlace(b.place));
    if (pa !== pb) return pa < pb ? -1 : 1;
    return (b.dep == null ? -1 : b.dep) - (a.dep == null ? -1 : a.dep);
  });
}

/* --tsort-end-- */

/** 一番あとに入れた記録の id（表の上に「新」と出します） */
function newestId(){
  let id = '', at = '';
  (records || []).forEach(function (r){
    if (r.made && r.made > at) { at = r.made; id = r.id; }
  });
  return id;
}
const places  = () => [...new Set(records.map(r => r.place).filter(Boolean))];
/* ★日付ごとに色を変える係は、やめました（ご指示・2026/11/25）。
     色は「人ごと」にそろえます（ucol）。残しておくと、また日付で
     色が付いてしまいます。 */

/* ---------- 描画 ---------- */
/* ------------------------------------------------------------
 *  押しどころの受け付け（body でまとめて受けます）
 *
 *  ★ページの中身は、押すたびに作り直しています。
 *    作り直すと、1つずつ付けた受け付けは外れます。
 *    body で受けておけば、何度 作り直しても効きます。
 *  ★1回だけ付けます（押すたびに増やすと、1回の押しで何度も動きます）。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  たたむ・広げる（上の帯／ふきだし）
 *  ★たたんだままを覚えます。開き直すたびに広がると、わずらわしいためです。
 *  ★たたんでも つまみは必ず残します（残さないと二度と戻せません）。
 * ---------------------------------------------------------- */
const HDR_FOLD = 'tn_hdr_fold_15';
const SAY_FOLD = 'tn_say_fold';
function foldSet_(cls, key, on){
  try { document.body.classList.toggle(cls, !!on); } catch (e) {}
  try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) {}
  try { barPad_(); } catch (e) {}
}
function foldLoad_(){
  [[ 'hdrcl', HDR_FOLD ], [ 'saycl', SAY_FOLD ]].forEach(function (x){
    let on = false;
    try { on = localStorage.getItem(x[1]) === '1'; } catch (e) {}
    try { document.body.classList.toggle(x[0], on); } catch (e) {}
  });
}

function bodyWire_(){
  if (bodyWire_.done || typeof document === 'undefined') return;
  bodyWire_.done = true;

  document.body.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('.modal:not([hidden]),dialog[open]')) return;
    if (e.target !== document.body && !e.target.closest?.('.bncard')) return;
    if (window.TaxiRoad?.cancel()) e.preventDefault();
  });
  document.body.addEventListener('click', function (e){
    const q = function (sel){ return e.target.closest ? e.target.closest(sel) : null; };

    /* しるしを押すと、どうすれば開くのかが出ます（ご指示・2026/11/24） */
    if (q('[data-tro-titles]')) { troTitlesOpen(); return; }
    const tro = q('[data-tro]');
    if (tro) { troDetail(tro.dataset.tro); return; }
    /* まとまりの見出しの【?】 */
    const trg = q('[data-trog]');
    if (trg) { e.stopPropagation(); troGroup(trg.dataset.trog); return; }
    /* 地図のピンの場所を、自分で決める（ご指示・2026/11/23） */
    const ps = q('[data-pinset]');
    if (ps) { pinSetOpen(ps.dataset.pinset); return; }
    const pd = q('[data-pindel]');
    if (pd) { pinSetDel(pd.dataset.pindel); return; }
    /* 一番上の絵：いまいる所に合わせる */
    if (q('#bnHere') || q('#bnHere2')) { bnAsk(true); return; }
    if (q('[data-wx-retry]')) { bnTick(true); return; }
    /* 一番上の絵：車を押すと つかめます（ご指示・2026/11/29） */
    const car = q('[data-car]');
    if (car) { carHold_(car); return; }
    /* 一番上の絵：きょうの出勤を その場で直す（ご指示・2026/11/30） */
    if (q('#crewEdit')) { shiftOpen = !shiftOpen; render(); return; }
    const ct = q('[data-crewt]');
    if (ct) { shiftToggle_(ct.dataset.crewt); return; }
    if (q('#crewReset')) { shiftReset_(); return; }
    /* 📱 イベントを、まーく様の個人LINEへ送る */
    const el = q('[data-evline]');
    if (el) { evLineGo_(el.dataset.evline); return; }
    /* ほかのページへ飛ぶボタン */
    if (q('#topFab')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const gt = q('[data-goto]');
    if (gt) {
      grab(); tab = gt.dataset.goto; tabSave(); msg = '';
      render(); window.scrollTo(0, 0);
      return;
    }
    /* メニューの並べ替え（ご指示・2026/12/08） */
    { const mv = q('[data-nvmv]');
      if (mv) { const a = mv.getAttribute('data-nvmv').split('|');
        navMove_(a[0], +a[1]); return; } }
    { const sw = q('[data-nvsw]');
      if (sw) { navSwap_(sw.getAttribute('data-nvsw')); return; } }
    if (q('[data-nvrst]')) {
      try { localStorage.removeItem(NAV_ORD_KEY); } catch (e2) {}
      navApply_(); navEditReopen_(); return;
    }
    if (q('#setNav')) { navEditPop_(); return; }
    /* 時間帯の箱の中の【この時間だけで並べる】（ご指示・2026/12/08） */
    { const hp = q('[data-hrpick]');
      if (hp) {
        document.querySelectorAll('.modal').forEach(function (m){ m.remove(); });
        try { document.body.classList.remove('modalon'); } catch (e) {}
        const v = hp.getAttribute('data-hrpick');
        hourPick = (v === '') ? '' : String(+v);
        render(); window.scrollTo(0, 0);
        return;
      } }
    /* 乗り場ランキングの【表の見方】（ご指示・2026/12/03） */
    if (q('[data-mhelp]')) { midHelpPop_(); return; }
    /* ★乗り場の【詳しく】（ご指摘・2026/12/08）。
         一覧から外した 5段階の内訳・ロング率・先輩データは、ここに出ます。 */
    { const b = q('[data-midp]');
      if (b) { midPlacePop_(b.getAttribute('data-midp')); return; } }
    /* 【詳しく見る】（雨・ご指示・2026/12/07） */
    if (q('[data-rain]')) { rainPop_(); return; }
    /* 棒や行を押すと、その中身の1件ずつが出ます（ご指摘・2026/12/07） */
    const md = q('[data-mnd]');
    if (md) { mnDetPop_(md.dataset.mnd); return; }
    /* トロフィー一覧の並べ替え（ご指示・2026/12/07） */
    const orderButton = q('[data-hotorder]');
    if (orderButton) {
      const keepFocus = document.activeElement === orderButton;
      hotOrder = orderButton.dataset.hotorder === 'wait' ? 'wait' : 'fare';
      refreshShiftOutlook();
      if (keepFocus) document.querySelector('[data-hotorder][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    const ts = q('[data-tsort]');
    if (ts) { troSort = ts.dataset.tsort; render(); return; }
    /* かざりのトロフィー（ご指示・2026/12/07） */

    /* 背景を選ぶ（ご指示・2026/12/07） */
    const bgb = q('[data-bg]');
    if (bgb) {
      if (bgb.dataset.bg === 'photo' && !bgImgGet()) {
        const fi = document.getElementById('bgFile');
        if (fi) fi.click();
        return;
      }
      bgSet(bgb.dataset.bg); render(); return;
    }
    if (q('#bgClr')) {
      try { localStorage.removeItem(BG_IMG_KEY); } catch (e) {}
      bgSet('auto'); render(); return;
    }
    /* 【計算方法】（ご指示・2026/12/06） */
    const hw = q('[data-how]');
    if (hw) { howPop_(hw.dataset.how); return; }
    /* 【説明】は、いま開いているページの話を出します */
    if (q('[data-lead]')) { leadPopup(tab); return; }
    /* 設定の「はじめての案内を もう一度」 */
    if (q('#setTut')) { tutOpen(true); return; }
    /* 上の帯を たたむ・広げる（ご指示・2026/11/25） */
    if (q('#hFold')) { foldSet_('hdrcl', HDR_FOLD, !document.body.classList.contains('hdrcl')); return; }
    /* ふきだしを たたむ・広げる */
    if (q('#sayFold')) { foldSet_('saycl', SAY_FOLD, !document.body.classList.contains('saycl')); return; }
  });

  /* 写真を選んだとき（背景・ご指示・2026/12/07） */
  document.body.addEventListener('change', function (e){
    const t = e.target;
    if (!t || t.id !== 'bgFile' || !t.files || !t.files[0]) return;
    bgPhotoPick_(t.files[0], function (ok, msg){
      try { render(); } catch (e2) {}
      if (!ok) {
        const m = document.getElementById('bgMsg');
        if (m) m.textContent = msg;
      }
    });
  });

  /* 設定の切り替え（チェックの入り切り） */
  document.body.addEventListener('change', function (e){
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === 'setSnow') { window.TNSnow?.change(t.checked); return; }
    if (t.id === 'setTro') { troPopOffSet(!!t.checked); return; }
    /* おふざけ演出（街の寸景・映画・大当たり）を、まるごと切る（ご指示・2026/11/30） */
    if (t.id === 'setFun') { funOffSet(!t.checked); return; }
    if (t.id === 'setToc') {
      try {
        if (t.checked) localStorage.setItem(TOC_HIDE, '1');
        else localStorage.removeItem(TOC_HIDE);
      } catch (e2) {}
      const old = document.getElementById('toc');
      if (old) old.remove();
      if (!t.checked) tocBuild();
    }
  });
}

/* ------------------------------------------------------------
 *  無い欄には、書きこまない
 *
 *  ★「過去の記録」の欄を外したとき（ご指示・2026/11/25）、
 *    その欄へ書きこむところが残っていて、**ぜんぶの画面がこけて**
 *    いました。欄が無ければ、黙って何もしません。
 *  ★これから欄を外すときも、ここを通していれば こけません。
 * ---------------------------------------------------------- */
function setTxt_(sel, v){
  try { const e = $(sel); if (e) e.textContent = v; } catch (e2) {}
}
function setHtml_(sel, v){
  try { const e = $(sel); if (e) e.innerHTML = v; } catch (e2) {}
}

// 時間が変わっても、入力中の欄・キーボード・車の再生位置をそのまま保つ。
function refreshShiftOutlook(){
  const candidate = document.getElementById('recommendPage');
  if (candidate) {
    candidate.innerHTML = hotNowCard_(undefined, true);
    foldWire(candidate);
    return;
  }
  const section = document.getElementById('shiftOutlook');
  if (!section) return;
  section.innerHTML = hotNowCard_() + evSoonCard_();
  foldWire(section);
}

function render(){
  stopRidePaint_();
  rideStatus_();
  if (rideLoadFailed && !lastRideLoad){
    for (const id of ['panesTop','panes','toc']) document.getElementById(id)?.replaceChildren();
    return;
  }
  syncFilterNight_();
  const rs = visible();
  /* ★「過去の記録」の欄は外しました（ご指示・2026/11/25）。
       欄が無いときに書きこもうとして、ぜんぶの画面がこけていました。
       setTxt_ / setHtml_ は、欄が無ければ 黙って何もしません。 */
  setTxt_('#k1', rs.length);
  /* ★合計は、すぐ上の見出しの横に大きく出しています。
       ここで同じ数をくり返しても読みどころが増えないので、
       「1日当たり」に替えました（ご指示・2026/11/12で、
       見返すのに一番良い形かを見直したため）。 */
  {
    /* ★数え方が食い違っていました（2026/11/25 に数え直して分かりました）。
         上（合計）は「金額の入った記録」だけなのに、
         下（日数）は「金額の無い記録しかない日」まで数えていました。
         そのぶん、1日当たりが 実際より低く出ます。
         どちらも「金額の入った記録」でそろえます。 */
    const F2 = rs.filter(hasFare);
    const sum2 = F2.reduce((a,r) => a + (+r.fare || 0), 0);
    const d2 = new Set(F2.map(r => r.date)).size;
    setTxt_('#k2', d2 ? yen(sum2 / d2) : '—');
  }
  /* ★「時間単価」はやめました（ご指示・2026/11/13）
       「大丸 ￥29,502/h という計算は明らかにおかしいのでやめてください。
         場所によってコンスタントに周回できるわけが無いですし」
       1本の金額を、待ち時間と乗車時間で1時間に伸ばした数でした。
       その1本をずっと繰り返せる前提になっていて、現実と合いません。
       代わりに「1本の平均金額」を出します。これは水増しのない数です。 */
  {
    const fr = rs.filter(hasFare);
    setTxt_('#k3', fr.length
      ? yen(fr.reduce((a,r) => a + (+r.fare || 0), 0) / fr.length) : '—');
  }
  /*
   * ★「アツい時間帯」は、やめました（ご指摘・2026/11/16
   *     「エリア指定してないのに、アツい時間帯というのはなんなのですか？
   *       どこのことをいってるのですか？
   *       根拠のないデータは絶対に載せないでください」）。
   *
   *   おっしゃるとおりでした。乗り場をしぼっていないときは、
   *   新地も関空もバラシも ぜんぶ混ぜた平均で「一番 高かった時間」を
   *   出していました。場所がバラバラの平均なので、
   *   「その時間に行けばよい」という意味には まったくなりません。
   *   どこの話かも言えない数字でした。
   *
   *   代わりに「ロングの割合」を出します。
   *   これは、いま出している記録のうち ¥10,000以上が何割か、というだけの数です。
   *   どこへ行け、とは言いません。数え方は、すぐ下に書いてあります。
   */
  {
    const fr2 = rs.filter(hasFare);
    const lg  = fr2.filter(r => (+r.fare || 0) >= 10000).length;
    /* ★割合だけでは、何本のうち何本かが分かりません（ご指摘・2026/11/17）。
         数えたもとの数と、ロングの本数を そえます。 */
    setHtml_('#k4', fr2.length
      ? (Math.round(lg * 100 / fr2.length) + '%' +
         '<i class="kpsub">' + fr2.length + '本中 ' + lg + '本</i>')
      : '—');
  }
  /*
   * ★一番上に「期間」と「合計」。下に小さく「1日当たりではありません」
   *   （まーく様のご指示・2026/11/12）
   *     「上の4つは～みたいなやり方は絶対やめてください、見づらすぎます
   *       1番上に、期間と合計を入れて
   *       下の方に、※1日当たりのデータではありません
   *       のような形にしてください」
   *
   *   ★前は、4つの数の下に長い1文を置いていました。
   *     走りながら読むものなので、1文が長いと ただの壁になります。
   *     「いつの」「いくら」「誰の」を、3つに分けて並べます。
   */
  const ktop = $('#ktop');
  /* ★「過去の記録」は、記録の画面だけに出します（ご指示・2026/11/13
       「過去の記録は記録のページだけに残して、他は出さないでください」）。
       どの画面にも出していたので、グラフを見たいときに邪魔でした。 */
  if (ktop) ktop.hidden = (tab !== 'in');
  if (ktop && !ktop.hidden) {
    const ds   = rs.map(r => r.date).sort();
    const days = new Set(ds).size;
    const sum  = rs.filter(hasFare).reduce((a2, r) => a2 + (+r.fare || 0), 0);

    /* ① いつの分か */
    const when = (period.mode !== 'all')
      ? periodLabel()
      : (ds.length ? fmtD(ds[0]) + ' 〜 ' + fmtD(ds[ds.length - 1]) : '全期間');

    /* ② 誰の・どこの分か */
    const who = [];
    if (onlyPlace) {
      const q = splitSel(onlyPlace);
      who.push((q.cat ? q.cat + '／' : '') + q.place + ' だけ');
    }
    if (onlyDay) who.push((DAY_CHIPS.filter(d => d.k === onlyDay)[0] || {}).n + ' だけ');
    who.push(onlyMine ? '自分だけ' : '全員');
    /* ★「記録のある日」には、いつから入っているかも出します
         （ご指示・2026/11/12「記録のある日ですが、開始日も載せてください」）。 */
    who.push(ds.length ? ('記録のある日 ' + days + '日・' + rs.length + '件')
                       : '記録なし');
    if (ds.length) who.push(fmtD(ds[0]) + ' から');

    /* 期間は、見出しの下に出します（見出しは「過去の記録」） */
    const kw = $('#ktWhen'); if (kw) kw.textContent = when;
    setTxt_('#ktSum', yen(sum));
    /* ★ひとかたまりの言葉が、行の途中で切れないようにします。
         「記録のある日 9 ／ 日・10件」のような切れ方をすると、読めません。 */
    setHtml_('#ktWho', who.map(x => '<span>' + esc(x) + '</span>').join(''));
    /* ★中カテゴリーごとの件数を、1行で出します（ご指示・2026/11/17）。
         まとめスプシのレポートが、同じ形で 一番上に置いていました。
         「この期間、どこで何本だったか」が、これだけで分かります。
       ★1件も無い分けは、出しません（0が並ぶと読むところが増えます）。 */
    const ka = $('#ktArea');
    if (ka) {
      const cnt = {};
      rs.forEach(function (r){ const c = recCat(r); cnt[c] = (cnt[c] || 0) + 1; });
      const line = CAT_ORDER.filter(function (c){ return cnt[c]; })
        .map(function (c){ return '<span>' + esc(c) + ' <b>' + cnt[c] + '</b>件</span>'; });
      ka.innerHTML = line.length ? line.join('') : '';
      ka.hidden = !line.length;
    }
    /* 乗り場は、どの画面にいても ここで すぐ切り替えられます。
       ★中身を入れるのは placeSelFill_（画面を組み立てたあとに呼びます）。 */
    placeSelFill_();
    const kcl = $('#ktClear');
    if (kcl) kcl.hidden = !filterChanged_();
    /* ★営業曜日。ここだけ 選べませんでした（ご指摘・2026/11/24）。
         平日と土日祝では、売上の出方がまるで違います。 */
    const kdy = $('#ktDay');
    if (kdy) {
      kdy.innerHTML = fOpt('', onlyDay, 'すべて') +
        DAY_CHIPS.map(function (d){ return fOpt(d.k, onlyDay, d.n); }).join('');
      kdy.classList.toggle('on', !!onlyDay);
    }
    const kmn = $('#ktMine');
    if (kmn) { kmn.value = onlyMine ? '1' : '0'; kmn.classList.toggle('on', onlyMine); }
    /* 期間の切り替えも、ここに出します（ご指示・2026/11/12） */
    const kpb = $('#ktPeriodBox');
    if (kpb) kpb.innerHTML = periodBox();
  }
  const kp = $('#kperiod');
  if (kp) {
    kp.innerHTML = rs.length
      ? '※上の期間の合計です（1日当たりではありません）<br>' +
        '※ロングの割合＝¥10,000以上が何割か。金額の分かる記録だけで数えています。'
      : ('※この絞り込みでは、1件もありません。' +
         (filtOn() ? '「標準に戻す」で、この営業曜日と自動の集計期間に戻せます。' : ''));
  }
  /*
   * ★行灯は、台帳の画面でも回します（まーく様のご指摘・2026/11/10）。
   *     「管理画面だとしっかり動きがありますが、
   *       実際の画面だと全く動きがありません」
   *
   *   前は「記録が1件でもあれば賃走、無ければ空車」と出していました。
   *   けれど、これは**本当の空車・賃走ではありません**。
   *   台帳に記録があるかどうか、というだけのものでした。
   *   守る値打ちがないので、ほかの画面と同じように回します。
   *   （中身は shared.js の andonRoll）
   */
  /* ★【乗り場別】は【％】の中の見方なので、押しどころは【％】を光らせます */
  /* ★【みんな】は やめたので、古い行き先で来たら【記録】に送ります */
  if (tab === 'mina') { tab = 'in'; try { tabSave(); } catch (e) {} }

  /* ★顔と、顔から出る字を、上の帯に出します（ご指示・2026/12/07）。
       10秒ごとに、ふわっと入れ替わります（hFaceTick_）。 */
  try { hFaceStart_(); } catch (e) {}
  /* ★自分の段（Lv）を、上の帯に出します（ご指示・2026/12/07）。
       押すと【トロフィー】へ飛びます（data-goto は bodyWire_ が受けます）。 */
  try {
    const lc = document.getElementById('lvChip');
    if (lc) {
      const g = troGot_();
      lc.textContent = 'Lv.' + troLv(g).lv;
      lc.hidden = false;
    }
  } catch (e) {}
  htabsFill();
  try { hdrDupe_(); } catch (e) {}
  /* 区切りのよいアンロックを、ふきだしに出します（ご指示・2026/11/25） */
  try { troNewsPush(); } catch (e) {}
  /* ★Googleスクリプトの様子は、この台帳の中に出します（ご指示・2026/11/25）。
       仕組みの手当てなので、まーく様だけに出します。 */
  try {
    const ms = document.getElementById('moSys');
    if (ms) ms.hidden = !(ME.profile && ME.profile.is_admin);
  } catch (e) {}
  /* ★押しどころの受け付けは、ページを作り直したあとでも効くように
       body で受けます（下の bodyWire_）。
     ここで1つずつ付けていたので、**ページの中身を作る前に付けて**
     いました。作り直すたびに外れるので、
     **トロフィーを押しても何も出ない／設定の切り替えが効かない／
       ピンの場所を決められない**状態になっていました。 */
  bodyWire_();
  /* ★メニューの並び（ご指示・2026/12/08）。覚えている形に置き直します */
  try { navApply_(); navLongWire_(); } catch (e) {}
  /* 長押しで車をつかむ受け付け（1回だけ付けます・ご指示・2026/11/30） */

  /* 動かないものに「横にスクロールできます」と書かないようにします */
  try { snoteFit_(); } catch (e) {}
  /* 見ているあいだは、足あとを新しくしておきます（上の tabLoad の見分けに使います） */
  tabTouch();
  /* ★「集計」と「全記録」は、ご指示でなくしました（2026/11/12）。
       前の形を覚えている方のために、「記録」に戻します。 */
  /* ★書き出しと取り込みは、まーく様だけに出します（ご指示・2026/11/12）。
       ほかの乗務員の方には、要らない画面です。 */
  /* ★グラフは3つを1ページにまとめました（ご指示・2026/11/13）。
       前の押しどころを覚えている方のために、heat/tl/sc も同じ画面へ回します。 */
  /* ★「記録を書き出す（CSV）」は出しません（ご指示・2026/11/17）。
       paneOut は消していません。あとで戻せるようにしてあります。
     ★「ふきだしにひとことを足す」を一番上にします（ご指示・2026/11/17）。 */
  /* ★ひとことを足す欄は、【お知らせ】の一番上に移しました
       （ご指示・2026/11/17「これは、お知らせのページに移動してください」）。 */
  const PANES = { in: () => '', hot:paneHot,
    recommend: () => '<div class="card recommend-filter">' + filterChips(true) +
      '</div><div id="recommendPage">' + hotNowCard_(undefined, true) + '</div>',
    g:paneG, heat:paneG, tl:paneG, sc:paneG, map:paneMap,
    ratio:paneRatio, best:paneBest, tok:paneTok, rep:paneRep, nippo:paneNippo,
    senpai:paneSenpai,
    bara:paneBara, kix:paneKix, tro:paneTro,
    /* ★【みんな】のページは、やめました（ご指示・2026/12/07
         「みんなというページは消してください」）。
       中身は【記録】（日べつの記録）と【グラフ】（立ち回り）へ移しています。
       古い行き先で開かれても困らないよう、【記録】へ送ります。 */
    mina: () => '',
    ev:paneEv, set:paneSet,
    sys: () => (ME.profile.is_admin ? gasStatCard() + paneImport() : '') };
  /* 古い押しどころで来たときは、その形を選んだことにします */
  if (tab === 'heat' || tab === 'tl' || tab === 'sc') { gKindSet(tab); tab = 'g'; tabSave(); }
  /* バラシ・関空は、1つのメニューにまとめました（ご指示・2026/11/15） */
  if (tab === 'bara' || tab === 'kix') { tokKindSet(tab); tab = 'tok'; tabSave(); }
  if (!Object.prototype.hasOwnProperty.call(PANES, tab) || (tab === 'sys' && !ME.profile.is_admin)) {
    tab = 'in';
    tabSave(true);
  }
  navLit_();
  $('#panes').innerHTML = PANES[tab]();
  /* ★いきなり起きること（街の寸景など）は、絵のある画面だけ。
       ほかの画面では、黙って止めます（ご指示・2026/11/30）。 */
  try { if (tab === 'in') bnHapStart_(); else bnHapStop_(); } catch (e) {}
  /* ★たまに、だれかが窓から顔を出して ひとこと言います（ご指示・2026/12/03） */

  /* ★開いたときに1度だけ、だれかが「アンロックしてねぇヤツ…」と言います */

  /* 新規の記録は、過去の記録より上に出します（ご指示・2026/11/13）。
     仕掛けが止まっていそうなときは、その上に 赤い帯を出します。 */
  /* ★並びは 新規の記録 → 直近の記録 → 過去の記録（ご指示・2026/11/16
       「新規の記録の方が、直近の記録より上にしてください」） */
  /* ★赤い帯だけは、目次より上の入れものに出します（ご指示・2026/11/16
       「仕掛けが止まっているかもしれませんの表示は、目次より上にしてください」）。 */
  const wt = $('#wakeTop');
  if (wt) {
    wt.innerHTML = gasWakeBar();
    /* 止まっていたら、押していただく前に、こちらで起こします */
    gasWakeAuto();
    const wf = wt.querySelector('#wFold');
    if (wf) wf.onclick = function (){
      const bar = wt.querySelector('.wakebar');
      if (!bar) return;
      const on = !bar.classList.contains('cl');
      bar.classList.toggle('cl', on);
      try { localStorage.setItem(WAKE_KEY, on ? '1' : '0'); } catch (e) {}
    };
  }
  const pt = $('#panesTop');
  /* ★「直近の記録」は出しません（ご指示・2026/11/16
       「直近の記録は非表示にしてください」）。
     すぐ下の「過去の記録」の表に、同じものが新しい順で並ぶためです。 */
  if (pt) pt.innerHTML =
    ((tab === 'in')
      ? (bannerCard() +
         '<p id="shiftFareSummary" class="note" role="status"></p>' +
         /* ★「いま 行くとよい所」を【記録】にも出します
              （ご指示・2026/12/07）。出せないときは、見出しごと出しません。 */
         '<div id="shiftOutlook">' + hotNowCard_() + evSoonCard_() + '</div>' +
         leadCard('in') + paneInNew() +
         /* ★「この乗り場は、この時間がアツい」を【記録】に出します
              （ご指示・2026/11/24）。
            「過去の記録」を外したので（ご指示・2026/11/25）、
            絞り込みは この欄のものを使います。 */
         (bestTimeCard(visible().filter(hasDep)) || '') +
         /* ★日べつの記録は、この【記録】の画面へ移しました
              （ご指示・2026/12/07「これは、記録のページに移動させてください」）。
            【みんな】のページは、やめました。 */
         (function (){ const R = visible(); return R.length ? mnRides_(R) : ''; })())
      : '');
  /* 記録の表は「過去の記録」の中へ（欄を2つに分けません） */
  if (tab === 'in') bnDrawMap_();
  bnSyncWatch_();
  const ktb = $('#ktTbl');
  if (ktb) ktb.innerHTML = (tab === 'in') ? paneInRecent() : '';
  /* ★作り直したあとに、乗り場のプルダウンへ中身を入れ直します。
       これを忘れると、iPhoneで「オプションなし」と出ます（2026/11/14）。 */
  placeSelFill_();
  /* 題の下の一文（前日の万収をほめる） */
  const sb = $('#sub');
  subSet(sb);
  if (tab === 'tro') troDot(false);
  /* ★イベントを開いたら、赤い点は消します（ご指摘・2026/11/12
       「イベント、スクロールし終えても、タブにある、赤い丸が消えません」）。
     見たのに点が残ると、いつまでも新しいものがあるように見えます。 */
  if (tab === 'ev') evSeeToday();
  menuDot();
  extMark_();
  wire();
}

/* ------------------------------------------------------------
 *  別のページが開くものに、印と一言を付けます
 *  （ご指示・2026/11/16「別ページへ飛ぶものに関しては、必ず
 *    別ページへ飛びます（もっと良い一般的な言い方があれば合わせます）
 *    と必ずつけてください」）
 *
 *  ★一つずつ手で書かず、画面を組み立てたあとに まとめて付けます。
 *    手で書くと、新しい行き先を足したときに必ず付け忘れるためです。
 *    ここで自動で付くので、付け忘れが起きません。
 *  ★言い方は「別のページが開きます」にしました。
 *    「別ウィンドウ」「新しいタブ」より、ふだん使う言葉だからです。
 * ---------------------------------------------------------- */
function extMark_(){
  try {
    const ins = ['#wakeTop', '#panesTop', '#panes', '#ktop', '#fabSheet'];
    ins.forEach(function (sel){
      const box = document.querySelector(sel);
      if (!box) return;
      box.querySelectorAll('a[target="_blank"]').forEach(function (a){
        /*
         * ★地図は「📍」で そろえます（ご指示・2026/11/17
         *     「↗️ これを使ってるのが非常に多いですが非常に分かりづらいです
         *       地図なら 📍 で統一してください」）。
         *   ↗ が どの行にも付いていて、何の印なのか分からなくなっていました。
         *   行き先が地図のものは、↗ をやめて 📍 だけにします。
         */
        const isMap = /google\.[^/]*\/maps|openstreetmap\.org|maps\.app\.goo\.gl/
          .test(String(a.getAttribute('href') || ''));
        if (isMap) {
          a.classList.add('extmap');
          if ((a.textContent || '').indexOf('📍') === -1) {
            /*
             * ★印は「最初の中身の中」に入れます（ご指摘・2026/11/17
             *     「平均が縦文字になって、変なスペースがうまれてしまってます、
             *       何故ですか？」）。
             *
             *   原因はこれでした。並びを ます目（グリッド）で組んでいる行に、
             *   印を**直に**足したので、ます目が1つ増えて、
             *   中身が ぜんぶ1つ右へずれていました。
             *   その結果、最後の「平均 ¥7,717」が細い欄に押し込まれて、
             *   「平」「均」と縦に折れていました。
             *   中身の中に入れれば、ます目は増えません。
             */
            const first = a.firstElementChild;
            if (first) first.insertBefore(document.createTextNode('📍'), first.firstChild);
            else a.insertBefore(document.createTextNode('📍'), a.firstChild);
          }
        }
        /*
         * ★↗ の印は、やめました（ご指摘・2026/11/17
         *     「※ ↗ は、別のページが開きます。が残ってますが…」
         *      その前に「↗️ これを使ってるのが非常に多いですが
         *      非常に分かりづらいです」）。
         *   どの行にも付いていて、何の印か分からなくなっていました。
         *   地図は 📍 だけ。そのほかの行き先は、ボタンの文に
         *   「別のページが開きます」と、その場で書いてあります。
         */
        /* 読み上げでも分かるようにします */
        if (!a.getAttribute('aria-label')) {
          a.setAttribute('aria-label',
            (a.textContent || '').trim() +
            (isMap ? '（地図が、別のページで開きます）' : '（別のページが開きます）'));
        }
      });
    });
    /* ★印の意味を書いた1行も、やめました（ご指摘・2026/11/17）。
         📍 は見れば分かります。どの欄にも同じ注が付いていて、
         そのぶん 画面が長くなっていました。 */
  } catch (e) {}
}
const msgHTML = id => `<span class="msg ${msgBad?'bad':''}" id="${id}">${esc(msg)}</span>`;
let impMsg = '', impMsgBad = false;
const impMsgHTML = id => `<span class="msg ${impMsgBad?'bad':''}" id="${id}">${esc(impMsg)}</span>`;
const ibad = t => { impMsg = t; impMsgBad = true;  render(); };
const iok  = t => { impMsg = t; impMsgBad = false; render(); };
const emptyCard = t => `<div class="card"><div class="empty">${t}</div></div>`;

/* ------------------------------------------------------------
 *  「このページを見てわかること」（ご指示・2026/11/15）
 *
 *  ★まーく様のご指示
 *    「各ページの1番上に、説明書きとして
 *      『このページを見てわかること』を載せて、
 *      わかりやすい説明や根拠、計算方法を提示してください」
 *
 *  ★短くします（走りながら読むものなので、長いと壁になります）。
 *    ・わかること … 3つまで
 *    ・もと … どの記録から出しているか
 *    ・数え方 … どう計算しているか
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  このページを見てわかること（ご指示・2026/11/15）
 *
 *  ★「読むときの注意」は、ここにまとめました（ご指示・2026/11/16
 *      「読む時の注意なども、このページを見てわかることとまとめて
 *        もっと端的に読みやすくしてください」）。
 *    別の欄に分けると、同じような説明が2か所に出て、どちらも読まれません。
 *  ★どの行も、1行で言い切ります。長い説明は【お知らせ】のほうへ。
 *    w … わかること（2〜3つ）／m … もと／c … 数え方／n … 注意
 * ---------------------------------------------------------- */
const LEADS = {
  recommend: { w:['今の時刻から並べる乗り場候補を比較できます。'],
    m:'乗車時刻と運賃を入力した乗務記録', c:'選んだ曜日・期間の記録を時間帯ごとに集計',
    n:'過去の実績を表示します。' },
  in: { w: ['乗り場・乗車時刻・運賃を記録できます。',
            '乗り場ごとに、並び始める時間帯を確認できます。',
            '今日の天気と出勤予定人数'],
        m: '自分たちの記録（LINEと台帳の両方）',
        c: '合計は、金額の入った記録だけ',
        n: '「不明」は数えません',
        f: ['営業曜日とイベントは日本時間の朝7時に切り替わります。最初は同じ曜日区分の記録を表示します。',
            '毎月16日〜翌月15日を1か月として集計します。16日〜月末は前月分、1〜15日は当月分と過去年の同じ締め月が対象です。',
            '合計 ＝ 金額の入った記録の、運賃の合計',
            '1本の平均金額 ＝ 合計 ÷ 金額の入った記録の本数',
            '※「不明」は、分子・分母のどちらにも含めません（0円として扱うと、平均が実際より低くなります）'] },
  mina:{ w: ['時間帯・曜日・乗り場別の乗務実績',
             '乗務記録を営業日ごとに表示します。',
             '付け待ちの回数と時間帯別の待ち時間'],
        m: '台帳に入っている、みんなの記録',
        c: '棒の高さは1本の平均金額。合計と平均は、金額の入った記録だけ',
        n: '「不明」は数えません',
        f: ['1本の平均金額 ＝ 運賃の合計 ÷ 金額の入った本数',
            'ロング率 ＝ ロング（¥10,000以上）の本数 ÷ 金額の入った本数',
            '時間帯別 ＝ 出発の時刻で分けます（0〜6時は、その夜の続き）',
            '付け待ち回数 ＝ その乗り場の記録の本数（3件より少ない乗り場は出しません）',
            '※「不明」は、分子・分母のどちらにも含めません'] },
  hot:{ w: ['現在の時間帯の乗り場別実績',
            '夜勤の時間帯別に見た乗り場の候補'],
        m: '選択中の期間内の乗務記録',
        c: '運賃が分かる乗車が3件以上ある乗り場を平均運賃順に表示します。',
        n: '近くで催しがある日は、開演・終演時刻も確認できます。',
        f: ['並び始めの時刻は、乗車時刻から待ち時間を引いて求めます。待ち時間が不明の場合は乗車時刻を使います。',
            'まず同じ曜日区分（平日、金・祝前日、土曜、日・祝日）の前後1時間を集計します。件数が少ない場合は、前後2時間、次に選択中の曜日全体へと広げます。',
            '期間を手動で選ぶと、直近45日と前年同月を優先し、件数が足りない場合は選択中の期間全体を使います。',
            '平均運賃は運賃が分かる乗車、待ち時間の中央値は離脱を含めて待ち時間が分かる記録から計算します。'] },
  /* ★出しているのは線グラフだけなので、表と棒の説明は外しました
       （2026/11/22）。出していないものを書くと、探す手間が増えます。 */
  g:  { w: ['乗車時刻ごとの運賃',
            '営業日や乗務員による運賃の違い'],
        m: '絞り込みで選んだ期間・乗り場の記録',
        c: '横軸は乗車時刻、縦軸は運賃で、点1つが乗車1件です。',
        n: '乗車時刻と運賃が分かる記録を表示します。',
        f: ['点の高さ ＝ その1本の金額（そのままの数です。平均ではありません）',
            '点の横 ＝ 乗せた時刻。25 は 翌1時です（0〜6時は、その夜の続きとして数えます）',
            '色 ＝ 人。同じ人は、どの日でも同じ色です',
            '線 ＝ 同じ乗務員の乗車順。営業日ごとに区切ります。'] },
  map:{ w: ['選んだ時間帯・金額の記録が、どのあたりに多いか',
            '降車後、次に乗客を乗せた場所'],
        m: '乗務記録と国土地理院・OpenStreetMap・国土数値情報の地図',
        c: '丸の大きさは件数、色は 金額5段階の割合',
        n: 'ピンは、乗り場のあるあたりです',
        f: ['丸の大きさ ＝ 件数の平方根に合わせています（件数が多いほど大きい）',
            '丸の色 ＝ 金額の5段階（ワンメーター・ショート・ミドル・ロング・超ロング）の割合を、そのまま円に塗り分けています',
            '割合 ＝ その段の本数 ÷ 金額の入った本数（「不明」は数えません）',
            '近づけると、1件ずつのピンに変わります'] },
  ratio:{ w: ['ロング（¥10,000以上）が出やすい乗り場と時間帯',
              '金額5段階の割合'],
        m: '金額の入った記録だけ',
        c: 'その乗り場の記録のうち、何パーセントか',
        n: '3件に届かない乗り場は出しません',
        f: ['ワンメーター ＝ ¥1,000未満（初乗り600円なので、700〜900円も入ります）／ショート ＝ ¥1,000〜4,999／ミドル ＝ ¥5,000〜9,999／ロング ＝ ¥10,000〜19,999／超ロング ＝ ¥20,000以上',
            'ロング率 ＝ ¥10,000以上の本数（ロング＋超ロング） ÷ 金額の入った本数 × 100',
            '1本の平均金額 ＝ 運賃の合計 ÷ 金額の入った本数',
            '時間帯別の並びは、前後1時間をふくめて数えています',
            '※金額が「不明」の記録は、どの段にも入れません（0円として数えると、ワンメーターが増えて嘘になります）',
            '★並んで乗せられた割合 ＝ 乗せた本数 ÷ 待機回数（乗せた本数 ＋ 離脱の本数） × 100',
            '　「そのほか」の欄に【離脱】と入れた記録が、1件でもある乗り場にだけ出します',
            '　（離脱を書いていないだけなのに「100パーセント」と出すのは、嘘になるためです）',
            '★先輩データのロング率は、基準が違います（先輩＝取り分5,000円以上・この台帳＝乗車1万円以上）'] },
  /* ★「乗り場別、何時がアツいか」を1ページ立てにしました
       （ご指示・2026/11/22「この3つを一先ず主軸にしたサイトにしたい」）。 */
  best:{ w: ['選んだ乗り場は、何時に着けるのがよいか',
             'その時間の、ロング率と1本の平均'],
        m: '選んだ乗り場で並び始めた時間帯の記録（前後1時間帯をふくむ）',
        c: 'ロング率＝¥10,000以上が、何本中 何本か',
        n: '3件に届かない時間帯は出しません',
        f: ['ロング率 ＝ ロングの本数 ÷ 金額の入った本数 × 100',
            '「一番よさそうな時間」は、ロング率の高いほうです（同じときは、1本の平均運賃が高いほうを選びます）',
            '前後1時間をふくめて数えます（1時間だけでは3件に届かないためです）'] },
  tok:{ w: ['種類ごとに、何時台に多いか',
            '会場やホテルごとの、呼ばれやすい時間'],
        m: 'GO／Uber の記録と、「他」に書いた印の記録',
        c: 'ここだけは1件からでも出します',
        n: '少ない所には「まだ○件」と書いてあります',
        f: ['件数 ＝ そのまま数えた本数です',
            '時間 ＝ その乗り場で、一番よく出ている時間帯（同じ数なら、早いほう）',
            '1本の平均 ＝ 運賃の合計 ÷ 金額の入った本数',
            'バラシは記載があるものと、インテックスでの乗車が対象です',
            '※ここは件数が少ないので、割合は出しません。該当する記録の件数のみ表示します。'] },
  rep:{ w: ['「他」に印のある、くり返しの乗車',
            'いつ・どこで・いくらだったか'],
        m: '「他」に 〇回目・再現性 と書いた記録',
        c: 'ご自身で付けた印が、そのまま出ます',
        n: '印の無い乗車は出ません（書いた分だけです）' },
  ev: { w: ['今後の予定と過去7日間のイベント、開演・終演時刻',
            '会場の場所（押すと地図）'],
        m: '会場の公式ページと、職場で回ってくる予定表',
        c: '車を着ける目安は、終演の15分前',
        n: '終演は（発表）／（予定）／不明 の3つで書きます' },
  nippo:{ w: ['紙の日報の写真から、1行ずつ読み取ったもの',
              '既存の乗務記録と照合し、登録済みか確認できます。'],
        m: '置いた写真と、台帳の記録',
        c: '営業日・時刻（5分まで）・金額が同じなら「もう入っています」',
        n: '読んだだけでは記録に入りません' },
  news:{ w: ['使い方と更新内容'], m: '', c: '', n: '' },
  fb: { w: ['気づいたことを書いて送れます'], m: '', c: '', n: '' },
  /* ★【?】を押しても「まだ説明がありません」と出ていました
       （ご指摘・2026/12/08「トロフィーページの？の説明がありません」
         「設定ページも同様です」）。 */
  tro:{ w: ['獲得したトロフィーと現在のレベル',
            '未獲得のトロフィーは薄い色で表示します。'],
        m: '自分の記録だけ（人と人は並べません）',
        c: 'トロフィーを3つ獲得するごとにレベルが1上がります。',
        n: '絞り込みに関わらず、いつも全期間・自分の記録で数えます',
        f: ['段＝（そろえたしるしの数）÷3 の切り捨て',
            '進み具合＝いまの数 ÷ そのしるしに要る数'] },
  set:{ w: ['通知・目次・ボタンの位置・背景を設定できます。'],
        m: 'この端末に保存されます',
        c: '',
        n: 'ほかの端末や利用者には反映されません。' },
  sys:{ w: ['連携サービスの稼働状況'],
        m: '連携サービスの日次集計と処理結果',
        c: '',
        n: '管理者のみ表示されます。' }
};
function leadBody_(k){
  const L = LEADS[k];
  if (!L) return '';
  /* ★もと・数え方・注意は、1行ずつ並べます。
       札（もと／数え方／注意）を頭に付けると、どれが何の話か すぐ分かります。 */
  const line = function (t, v){
    return v ? '<div class="leadr"><b>' + t + '</b><span>' + esc(v) + '</span></div>' : '';
  };
  /* ★具体的な計算のしかたも書きます（ご指示・2026/11/25
       「説明ボタンにも 具体的な計算方法を記載した上で
         間違いが必ずないことを徹底遵守してください」）。
     ここに書いた式は、実際に動いている中身と 1つずつ突き合わせてあります。 */
  const calc = (L.f && L.f.length)
    ? '<div class="leadf"><b>計算方法</b><ul>' +
      L.f.map(function (x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'
    : '';
  return '<ul class="leadw">' + L.w.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
    line('もと', L.m) + line('数え方', L.c) + line('注意', L.n) + calc;
}
/*
 * ★「このページを見てわかること」は、ページの中から外しました
 *   （ご指示・2026/11/23「説明タブが追加されたので、
 *     このページを見てわかることは、各ページ上では消してください」
 *    「メニューのとこに…説明タブを追加して、
 *      どういうページなのか、直感的にわかるように」）。
 *   いまは、メニューのすぐ下の【説明】を押すと、箱で出ます。
 *   どのページにも同じ見出しの欄が並んでいたので、
 *   そのぶん、中身が上に来ました。
 */
function leadCard(k){ return ''; }
function leadPopup(k){
  const body = leadBody_(k);
  let nm = '';
  try {
    /* ★ページの名前は #more から取ります（2026/12/06）。
         上の帯から行き先を外したので、そこには もう名前がありません。 */
    const tb = document.querySelector('#tabs [data-t="' + k + '"] b, #more [data-t="' + k + '"] b');
    if (tb) nm = (tb.textContent || '').trim();
  } catch (e) {}
  if (!body) { calcPopup('このページ', ['まだ説明がありません。']); return; }
  const box = document.createElement('div');
  box.className = 'modal';
  box.innerHTML = '<div class="modalbox"><h2>' + esc(nm ? (nm + ' のページ') : 'このページ') +
    '</h2><div class="modalbody lead">' + body + '</div>' +
    '<div class="modalfoot"><button class="btn" id="leadClose">閉じる</button></div></div>';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    box.remove();
    try { document.body.classList.remove('modalon'); } catch (e) {}
  };
  box.querySelector('#leadClose').addEventListener('click', close);
  box.addEventListener('click', function (e){ if (e.target === box) close(); });
}

/* ---- 記録する ---- */
/*
 * ★地図は、いつでも開けるようにしておきます。
 *   「地図は合っている」という印のタグは、やめました
 *   （ご指示・2026/11/13「やはりよく分かりません」）。
 *   もう記録にある乗り場なら、何も聞かずに そのまま記録します。
 *   初めて出てきた名前のときだけ、1行で地図へ誘います。
 */
/* ★並びは 新規の記録 → 過去の記録 → 直近の記録（ご指示・2026/11/13）。
     「過去の記録」は index.html の #ktop なので、
     新規のぶんだけを先に（#panesTop）、直近のぶんをあとに（#panes）出します。 */
/* ================================================================
 *  トロフィー（ご指示・2026/11/23）
 *
 *    「○○を記録した！みたいな、トロフィーのアンロック要素を追加して
 *      トロフィー一覧ページも用意して ゲーム風に、やる気が出るような画面に
 *      アンロック候補も、トロフィー一覧に、薄い形で出すなどして
 *      残り何があるか、みたいなのも可視化して
 *      （記録回数をいくつこえた、など、とにかくゲーム性を豊富に）」
 *
 *  ★ぜんぶ、**自分の記録から** その場で数えます。
 *    台帳に新しい棚を作っていないので、棚ができるのを待たずに動きます。
 *    記録を直せば、その場で数えなおります。
 *  ★出すのは「自分のぶん」だけです。人と人を並べません
 *    （ご指示・2026/11/16「ランキングは、ストレスの発端となるため除外」）。
 *  ★取ったものは、いつ取ったかも出します。
 *    まだのものは薄く出して、あと何本かを棒で見せます。
 * ================================================================ */
const TRO_SEEN_KEY = 'tn_tro_seen';

/* 段。色と名前をそろえます（どの画面でも同じ） */
const TRO_TIERS = {
  bronze: { n:'ブロンズ', c:'#C98A5B' },
  silver: { n:'シルバー', c:'#AFBACB' },
  gold:   { n:'ゴールド', c:'#E0B341' },
  rainbow:{ n:'レインボー', c:'#E23B30' }
};

/* 数えるための下ごしらえ（1回だけ） */
function troStat(R){
  const st = {
    n: R.length, sum: 0, days: {}, places: {}, hours: {}, dcls: {},
    methods: {}, longs: 0, max: 0, notes: 0, waits: 0,
    bara: 0, kix: 0, ticket: 0, go: 0, uber: 0, naka: 0,
    first: '', last: ''
  };
  R.forEach(function (r){
    const f = hasFare(r) ? (+r.fare || 0) : null;
    if (f != null) { st.sum += f; if (f > st.max) st.max = f; if (f >= 10000) st.longs++; }
    const d = String(r.date || '');
    if (d) {
      st.days[d] = (st.days[d] || 0) + (f || 0);
      if (!st.first || d < st.first) st.first = d;
      if (!st.last  || d > st.last)  st.last  = d;
    }
    const p = canonPlace(r.place || '');
    if (p) st.places[p] = (st.places[p] || 0) + 1;
    if (!isUnk(r.dep) && r.dep !== '' && r.dep != null) {
      const h = Math.floor(+r.dep);
      if (isFinite(h)) st.hours[h] = (st.hours[h] || 0) + 1;
    }
    if (d) { const c = dayCls(d); if (c) st.dcls[c] = (st.dcls[c] || 0) + 1; }
    const m = normMethod(String(r.method || ''));
    if (m) st.methods[m] = (st.methods[m] || 0) + 1;
    if (m === 'GO') st.go++;
    if (m === 'Uber') st.uber++;
    if (/途中/.test(String(r.method || ''))) st.naka++;
    const nt = String(r.note || '');
    if (nt) st.notes++;
    if (isCrewPickup_(r)) st.bara++;
    if (/関空/.test(nt) || /関空/.test(String(r.place || ''))) st.kix++;
    if (/チケ/.test(nt)) st.ticket++;
    if (!isUnk(r.wait)) st.waits++;
  });
  st.dayN = Object.keys(st.days).length;
  st.placeN = Object.keys(st.places).length;
  st.bestDay = 0; st.bestDayAt = '';
  Object.keys(st.days).forEach(function (d){
    if (st.days[d] > st.bestDay) { st.bestDay = st.days[d]; st.bestDayAt = d; }
  });
  st.topPlace = 0;
  Object.keys(st.places).forEach(function (p){
    if (st.places[p] > st.topPlace) st.topPlace = st.places[p];
  });
  /* 続けて記録した日数（一番長かったところ） */
  const ds = Object.keys(st.days).sort();
  let run = 0, best = 0, prev = null;
  ds.forEach(function (d){
    const t = new Date(d + 'T00:00:00').getTime();
    if (prev != null && Math.round((t - prev) / 86400000) === 1) run++; else run = 1;
    if (run > best) best = run;
    prev = t;
  });
  st.streak = best;

  /* ------------------------------------------------------------
   *  ★しるしを100こにするために、数えるもとを増やしました
   *    （ご指示・2026/11/25「現時点では、100個のアンロックを
   *      作ってください」）。
   *  ★どれも **自分の記録から その場で数えています**。
   *    作り物の数は1つも使っていません。
   * ---------------------------------------------------------- */
  /* 金額の3段階（「不明」は数えません。0円として数えると嘘になります） */
  st.shorts = 0; st.mids = 0;
  R.forEach(function (r){
    if (!hasFare(r)) return;
    const f = +r.fare || 0;
    if (f >= 10000) return;
    if (f >= 5000) st.mids++; else st.shorts++;
  });
  /* 深夜（24〜29時台）の本数 */
  st.late = 0;
  Object.keys(st.hours).forEach(function (h){
    if (+h >= 24) st.late += st.hours[h];
  });
  /* 記録のある時間帯の数・月の数 */
  st.hourN = Object.keys(st.hours).length;
  st.monN = (function (){
    const m = {};
    Object.keys(st.days).forEach(function (d){ m[d.slice(0, 7)] = 1; });
    return Object.keys(m).length;
  })();
  /* 1か月の最高合計・1日の最高本数 */
  st.bestMon = 0;
  (function (){
    const m = {};
    R.forEach(function (r){
      if (!r.date || !hasFare(r)) return;
      const k = String(r.date).slice(0, 7);
      m[k] = (m[k] || 0) + (+r.fare || 0);
    });
    Object.keys(m).forEach(function (k){ if (m[k] > st.bestMon) st.bestMon = m[k]; });
  })();
  st.bestDayN = 0;
  (function (){
    const m = {};
    R.forEach(function (r){ if (r.date) m[r.date] = (m[r.date] || 0) + 1; });
    Object.keys(m).forEach(function (k){ if (m[k] > st.bestDayN) st.bestDayN = m[k]; });
  })();
  /* 1日に出たロングの最高本数 */
  st.bestDayL = 0;
  (function (){
    const m = {};
    R.forEach(function (r){
      if (!r.date || !hasFare(r) || (+r.fare || 0) < 10000) return;
      m[r.date] = (m[r.date] || 0) + 1;
    });
    Object.keys(m).forEach(function (k){ if (m[k] > st.bestDayL) st.bestDayL = m[k]; });
  })();
  /* 大カテゴリー（エリア）の数 */
  st.bigN = (function (){
    const m = {};
    R.forEach(function (r){ const b = recBig(r); if (b) m[b] = 1; });
    return Object.keys(m).length;
  })();
  st.catN = (function (){
    const m = {};
    R.forEach(function (r){ const c = recCat(r); if (c) m[c] = 1; });
    return Object.keys(m).length;
  })();
  /* 待ち時間（入っているものだけ） */
  st.noWait = 0; st.longWait = 0; st.waitSum = 0;
  R.forEach(function (r){
    if (isUnk(r.wait)) return;
    const w = +r.wait || 0;
    st.waitSum += w;
    if (w <= 5) st.noWait++;
    if (w >= 60) st.longWait++;
  });
  st.waitAvg = st.waits ? (st.waitSum / st.waits) : 0;
  /* 1本の平均金額（金額の入っているものだけ） */
  st.nf = R.filter(hasFare).length;
  st.avg = st.nf ? (st.sum / st.nf) : 0;
  /* ていねいさ：乗り場・時刻・金額・待ち・他 を ぜんぶ書いた本数 */
  st.full = R.filter(function (r){
    return !!String(r.place || '').trim() && hasDep(r) && hasFare(r) &&
           !isUnk(r.wait) && !!String(r.note || '').trim();
  }).length;
  /* 記録をはじめてから、きょうまでの日数 */
  st.spanD = (function (){
    if (!st.first || !st.last) return 0;
    const a = new Date(st.first + 'T00:00:00').getTime();
    const b2 = new Date(st.last + 'T00:00:00').getTime();
    return Math.round((b2 - a) / 86400000) + 1;
  })();
  return st;
}

/* しるしの一覧。c は「いまの数」、g は「あと何で届くか」 */
const TRO_LIST = [
  /* ① 本数 */
  { k:'n1',    g:'本数', t:'bronze',  n:'はじめの1本',     d:'記録を1本 入れる',        v:s=>s.n,     need:1 },
  { k:'n10',   g:'本数', t:'bronze',  n:'10本',            d:'記録を10本 入れる',        v:s=>s.n,     need:10 },
  { k:'n30',   g:'本数', t:'bronze',  n:'30本',            d:'記録を30本 入れる',        v:s=>s.n,     need:30 },
  { k:'n50',   g:'本数', t:'silver',  n:'50本',            d:'記録を50本 入れる',        v:s=>s.n,     need:50 },
  { k:'n100',  g:'本数', t:'silver',  n:'100本',           d:'記録を100本 入れる',       v:s=>s.n,     need:100 },
  { k:'n200',  g:'本数', t:'silver',  n:'200本',           d:'記録を200本 入れる',       v:s=>s.n,     need:200 },
  { k:'n300',  g:'本数', t:'gold',    n:'300本',           d:'記録を300本 入れる',       v:s=>s.n,     need:300 },
  { k:'n500',  g:'本数', t:'gold',    n:'500本',           d:'記録を500本 入れる',       v:s=>s.n,     need:500 },
  { k:'n1000', g:'本数', t:'rainbow', n:'1000本',          d:'記録を1000本 入れる',      v:s=>s.n,     need:1000 },
  { k:'n2000', g:'本数', t:'rainbow', n:'2000本',          d:'記録を2000本 入れる',      v:s=>s.n,     need:2000 },
  { k:'dayn8', g:'本数', t:'bronze',  n:'1日 8本',         d:'1日に8本 記録する',        v:s=>s.bestDayN, need:8 },
  { k:'dayn15',g:'本数', t:'silver',  n:'1日 15本',        d:'1日に15本 記録する',       v:s=>s.bestDayN, need:15 },
  { k:'dayn25',g:'本数', t:'gold',    n:'1日 25本',        d:'1日に25本 記録する',       v:s=>s.bestDayN, need:25 },

  /* ② 売上 */
  { k:'d20',   g:'売上', t:'bronze',  n:'1日 2万円',       d:'1日の合計が ¥20,000',      v:s=>s.bestDay, need:20000, yen:1 },
  { k:'d30',   g:'売上', t:'bronze',  n:'1日 3万円',       d:'1日の合計が ¥30,000',      v:s=>s.bestDay, need:30000, yen:1 },
  { k:'d40',   g:'売上', t:'silver',  n:'1日 4万円',       d:'1日の合計が ¥40,000',      v:s=>s.bestDay, need:40000, yen:1 },
  { k:'d50',   g:'売上', t:'gold',    n:'1日 5万円',       d:'1日の合計が ¥50,000',      v:s=>s.bestDay, need:50000, yen:1 },
  { k:'d70',   g:'売上', t:'rainbow', n:'1日 7万円',       d:'1日の合計が ¥70,000',      v:s=>s.bestDay, need:70000, yen:1 },
  { k:'s10',   g:'売上', t:'bronze',  n:'通算 10万円',     d:'合計が ¥100,000',          v:s=>s.sum,   need:100000, yen:1 },
  { k:'s50',   g:'売上', t:'silver',  n:'通算 50万円',     d:'合計が ¥500,000',          v:s=>s.sum,   need:500000, yen:1 },
  { k:'s100',  g:'売上', t:'gold',    n:'通算 100万円',    d:'合計が ¥1,000,000',        v:s=>s.sum,   need:1000000, yen:1 },
  { k:'s300',  g:'売上', t:'rainbow', n:'通算 300万円',    d:'合計が ¥3,000,000',        v:s=>s.sum,   need:3000000, yen:1 },
  { k:'mo30',  g:'売上', t:'silver',  n:'1か月 30万円',    d:'1か月の合計が ¥300,000',   v:s=>s.bestMon, need:300000, yen:1 },
  { k:'mo60',  g:'売上', t:'gold',    n:'1か月 60万円',    d:'1か月の合計が ¥600,000',   v:s=>s.bestMon, need:600000, yen:1 },
  { k:'avg4',  g:'売上', t:'silver',  n:'1本 平均4千円',   d:'1本の平均が ¥4,000以上（20本から）',
    v:s=>(s.nf>=20 ? s.avg : 0), need:4000, yen:1 },
  { k:'avg6',  g:'売上', t:'gold',    n:'1本 平均6千円',   d:'1本の平均が ¥6,000以上（20本から）',
    v:s=>(s.nf>=20 ? s.avg : 0), need:6000, yen:1 },

  /* ③ ロング */
  { k:'L1',    g:'ロング', t:'bronze', n:'はじめのロング', d:'¥10,000以上を1本',         v:s=>s.longs, need:1 },
  { k:'L5',    g:'ロング', t:'bronze', n:'ロング5本',      d:'¥10,000以上を5本',         v:s=>s.longs, need:5 },
  { k:'L10',   g:'ロング', t:'bronze', n:'ロング10本',     d:'¥10,000以上を10本',        v:s=>s.longs, need:10 },
  { k:'L20',   g:'ロング', t:'silver', n:'ロング20本',     d:'¥10,000以上を20本',        v:s=>s.longs, need:20 },
  { k:'L50',   g:'ロング', t:'gold',   n:'ロング50本',     d:'¥10,000以上を50本',        v:s=>s.longs, need:50 },
  { k:'L100',  g:'ロング', t:'rainbow',n:'ロング100本',    d:'¥10,000以上を100本',       v:s=>s.longs, need:100 },
  { k:'M20',   g:'ロング', t:'silver', n:'2万円の1本',     d:'1本で ¥20,000以上',        v:s=>s.max,   need:20000, yen:1 },
  { k:'M30',   g:'ロング', t:'rainbow',n:'3万円の1本',     d:'1本で ¥30,000以上',        v:s=>s.max,   need:30000, yen:1 },
  { k:'dL2',   g:'ロング', t:'silver', n:'1日にロング2本', d:'同じ日に ロングを2本',     v:s=>s.bestDayL, need:2 },
  { k:'dL3',   g:'ロング', t:'gold',   n:'1日にロング3本', d:'同じ日に ロングを3本',     v:s=>s.bestDayL, need:3 },
  { k:'dL5',   g:'ロング', t:'rainbow',n:'1日にロング5本', d:'同じ日に ロングを5本',     v:s=>s.bestDayL, need:5 },

  /* ④ ミドル・ショート */
  { k:'md10',  g:'ミドル', t:'bronze', n:'ミドル10本',     d:'¥5,000〜9,999 を10本',     v:s=>s.mids,  need:10 },
  { k:'md50',  g:'ミドル', t:'silver', n:'ミドル50本',     d:'¥5,000〜9,999 を50本',     v:s=>s.mids,  need:50 },
  { k:'sh50',  g:'ミドル', t:'bronze', n:'ショート50本',   d:'¥4,999以下 を50本',        v:s=>s.shorts,need:50 },
  { k:'sh200', g:'ミドル', t:'silver', n:'ショート200本',  d:'¥4,999以下 を200本',       v:s=>s.shorts,need:200 },
  /* ⑤ 乗り場 */
  { k:'p5',    g:'乗り場', t:'bronze', n:'5か所',          d:'5か所で付ける',            v:s=>s.placeN, need:5 },
  { k:'p10',   g:'乗り場', t:'bronze', n:'10か所',         d:'10か所で付ける',           v:s=>s.placeN, need:10 },
  { k:'p15',   g:'乗り場', t:'silver', n:'15か所',         d:'15か所で付ける',           v:s=>s.placeN, need:15 },
  { k:'p30',   g:'乗り場', t:'gold',   n:'30か所',         d:'30か所で付ける',           v:s=>s.placeN, need:30 },
  { k:'p50',   g:'乗り場', t:'rainbow',n:'50か所',         d:'50か所で付ける',           v:s=>s.placeN, need:50 },
  { k:'pt5',   g:'乗り場', t:'bronze', n:'なじみの1か所',  d:'同じ乗り場で5本',          v:s=>s.topPlace, need:5 },
  { k:'pt10',  g:'乗り場', t:'bronze', n:'通いの1か所',    d:'同じ乗り場で10本',         v:s=>s.topPlace, need:10 },
  { k:'pt30',  g:'乗り場', t:'gold',   n:'主（ぬし）',     d:'同じ乗り場で30本',         v:s=>s.topPlace, need:30 },
  { k:'pt60',  g:'乗り場', t:'rainbow',n:'ぬしの中のぬし', d:'同じ乗り場で60本',         v:s=>s.topPlace, need:60 },
  { k:'big3',  g:'乗り場', t:'silver', n:'3エリア',        d:'3つのエリアで付ける',      v:s=>s.bigN,  need:3 },
  { k:'bigall',g:'乗り場', t:'gold',   n:'どのエリアも',   d:'5つのエリアで付ける',      v:s=>s.bigN,  need:5 },
  { k:'cat8',  g:'乗り場', t:'silver', n:'8つの分け',      d:'8つの中分類で付ける',      v:s=>s.catN,  need:8 },

  /* ⑥ 時間 */
  { k:'h26',   g:'時間', t:'silver',  n:'丑三つの1本',     d:'26時台（翌2時台）に1本',   v:s=>(s.hours[26]||0), need:1 },
  { k:'h27',   g:'時間', t:'gold',    n:'明け方の1本',     d:'27時台（翌3時台）に1本',   v:s=>(s.hours[27]||0), need:1 },
  { k:'hall',  g:'時間', t:'gold',    n:'夜どおし',        d:'18時台〜27時台の10の時間すべてで1本',
    v:s=>{ let c=0; for(let h=18;h<=27;h++) if(s.hours[h]) c++; return c; }, need:10 },
  { k:'hn10',  g:'時間', t:'silver',  n:'10の時間帯',      d:'10の時間帯で付ける',       v:s=>s.hourN, need:10 },
  { k:'lt10',  g:'時間', t:'bronze',  n:'深夜10本',        d:'24時台より後に10本',       v:s=>s.late,  need:10 },
  { k:'lt50',  g:'時間', t:'silver',  n:'深夜50本',        d:'24時台より後に50本',       v:s=>s.late,  need:50 },
  { k:'lt150', g:'時間', t:'gold',    n:'深夜150本',       d:'24時台より後に150本',      v:s=>s.late,  need:150 },

  /* ⑦ 曜日・日数 */
  { k:'wall',  g:'曜日', t:'silver',  n:'どの曜日も',      d:'平日・金・土・日祝 すべてで記録',
    v:s=>['d-wd','d-fri','d-sat','d-sun'].filter(x=>s.dcls[x]).length, need:4 },
  { k:'wsat',  g:'曜日', t:'bronze',  n:'土曜の常連',      d:'土曜に20本',               v:s=>(s.dcls['d-sat']||0), need:20 },
  { k:'wfri',  g:'曜日', t:'bronze',  n:'金曜の常連',      d:'金・祝前日に20本',         v:s=>(s.dcls['d-fri']||0), need:20 },
  { k:'wwd',   g:'曜日', t:'bronze',  n:'平日の常連',      d:'平日に50本',               v:s=>(s.dcls['d-wd']||0), need:50 },
  { k:'dn10',  g:'日数', t:'bronze',  n:'10営業日',        d:'営業日を10日 記録',        v:s=>s.dayN,  need:10 },
  { k:'dn30',  g:'日数', t:'silver',  n:'30営業日',        d:'営業日を30日 記録',        v:s=>s.dayN,  need:30 },
  { k:'dn60',  g:'日数', t:'gold',    n:'60営業日',        d:'営業日を60日 記録',        v:s=>s.dayN,  need:60 },
  { k:'dn120', g:'日数', t:'rainbow', n:'120営業日',       d:'営業日を120日 記録',       v:s=>s.dayN,  need:120 },
  { k:'mn3',   g:'日数', t:'bronze',  n:'3か月',           d:'3つの月に記録がある',      v:s=>s.monN,  need:3 },
  { k:'mn6',   g:'日数', t:'silver',  n:'半年',            d:'6つの月に記録がある',      v:s=>s.monN,  need:6 },
  { k:'mn12',  g:'日数', t:'gold',    n:'1年',             d:'12の月に記録がある',       v:s=>s.monN,  need:12 },
  { k:'sp100', g:'日数', t:'silver',  n:'100日の歩み',     d:'はじめの記録から100日',    v:s=>s.spanD, need:100 },
  { k:'sp365', g:'日数', t:'rainbow', n:'1年の歩み',       d:'はじめの記録から365日',    v:s=>s.spanD, need:365 },

  /* ⑧ 種類 */
  { k:'mgo',   g:'種類', t:'bronze',  n:'GOを1本',         d:'種類が GO の記録を1本',    v:s=>s.go,    need:1 },
  { k:'mgo100',g:'種類', t:'gold',    n:'GOを100本',       d:'種類が GO の記録を100本',  v:s=>s.go,    need:100 },
  { k:'mub',   g:'種類', t:'bronze',  n:'Uberを1本',       d:'種類が Uber の記録を1本',  v:s=>s.uber,  need:1 },
  { k:'mub20', g:'種類', t:'silver',  n:'Uberを20本',      d:'種類が Uber の記録を20本', v:s=>s.uber,  need:20 },
  { k:'mna',   g:'種類', t:'bronze',  n:'途中乗りを1本',   d:'途中乗りの記録を1本',      v:s=>s.naka,  need:1 },
  { k:'mna10', g:'種類', t:'silver',  n:'途中乗り10本',    d:'途中乗りの記録を10本',     v:s=>s.naka,  need:10 },
  { k:'mall',  g:'種類', t:'gold',    n:'ぜんぶの種類',    d:'GO・Uber・途中乗りを それぞれ1本',
    v:s=>[s.go,s.uber,s.naka].filter(x=>x>0).length, need:3 },

  /* ⑨ 特定 */
  { k:'tbara', g:'特定', t:'silver',  n:'バラシ',          d:'バラシの記録を1本',        v:s=>s.bara,  need:1 },
  { k:'tbara10',g:'特定',t:'gold',    n:'バラシ10本',      d:'バラシの記録を10本',       v:s=>s.bara,  need:10 },
  { k:'tkix',  g:'特定', t:'gold',    n:'関空',            d:'関空の記録を1本',          v:s=>s.kix,   need:1 },
  { k:'tkix5', g:'特定', t:'rainbow', n:'関空5本',         d:'関空の記録を5本',          v:s=>s.kix,   need:5 },
  { k:'ttic',  g:'特定', t:'silver',  n:'チケット',        d:'チケットの記録を1本',      v:s=>s.ticket,need:1 },
  { k:'ttic10',g:'特定', t:'gold',    n:'チケット10本',    d:'チケットの記録を10本',     v:s=>s.ticket,need:10 },
  { k:'tall',  g:'特定', t:'rainbow', n:'3つ そろえる',    d:'バラシ・関空・チケットを それぞれ1本',
    v:s=>[s.bara,s.kix,s.ticket].filter(x=>x>0).length, need:3 },

  /* ⑩ 待ち */
  { k:'w0_10', g:'待ち', t:'bronze',  n:'すぐ乗せた10回',  d:'待ち5分以内を10回',        v:s=>s.noWait, need:10 },
  { k:'w0_50', g:'待ち', t:'silver',  n:'すぐ乗せた50回',  d:'待ち5分以内を50回',        v:s=>s.noWait, need:50 },
  { k:'w0_150',g:'待ち', t:'gold',    n:'すぐ乗せた150回', d:'待ち5分以内を150回',       v:s=>s.noWait, need:150 },
  { k:'wl10',  g:'待ち', t:'silver',  n:'ねばりの10回',    d:'待ち60分以上を10回',       v:s=>s.longWait, need:10 },
  { k:'wl30',  g:'待ち', t:'gold',    n:'ねばりの30回',    d:'待ち60分以上を30回',       v:s=>s.longWait, need:30 },

  /* ⑪ ていねいさ */
  { k:'note10',g:'ていねい', t:'bronze', n:'ひとこと10回', d:'「他」の欄を10回 書く',    v:s=>s.notes, need:10 },
  { k:'note50',g:'ていねい', t:'silver', n:'ひとこと50回', d:'「他」の欄を50回 書く',    v:s=>s.notes, need:50 },
  { k:'note150',g:'ていねい',t:'gold',   n:'ひとこと150回',d:'「他」の欄を150回 書く',   v:s=>s.notes, need:150 },
  { k:'wait50',g:'ていねい', t:'silver', n:'待ち50回',     d:'待ち時間を50回 入れる',    v:s=>s.waits, need:50 },
  { k:'wait200',g:'ていねい',t:'gold',   n:'待ち200回',    d:'待ち時間を200回 入れる',   v:s=>s.waits, need:200 },
  { k:'full10',g:'ていねい', t:'bronze', n:'全部うめた10本', d:'乗り場・時刻・金額・待ち・他 を ぜんぶ書いた記録を10本',
    v:s=>s.full,  need:10 },
  { k:'full50',g:'ていねい', t:'silver', n:'全部うめた50本', d:'ぜんぶ書いた記録を50本', v:s=>s.full,  need:50 },
  { k:'full200',g:'ていねい',t:'rainbow',n:'全部うめた200本',d:'ぜんぶ書いた記録を200本',v:s=>s.full,  need:200 }
];


/** 自分の記録だけ（絞り込みは効かせません。しるしは ためた全部で数えます） */
function troMine(){
  const me = String((ME.user && ME.user.id) || '');
  return records.filter(function (r){ return String(r.user_id || '') === me; });
}

/** いまの様子（取った・まだ・進み具合）を、ぜんぶ返します */
function troAll(){
  const st = troStat(troMine());
  return TRO_LIST.map(function (x){
    let now = 0;
    try { now = Number(x.v(st)) || 0; } catch (e) { now = 0; }
    const on = now >= x.need;
    return { k:x.k, g:x.g, t:x.t, n:x.n, d:x.d, yen:!!x.yen,
             now: Math.min(now, x.need), raw: now, need: x.need, on: on };
  });
}

/** 取ったもののしるし（覚えておく用） */
function troSeenLoad(){
  try { return JSON.parse(localStorage.getItem(TRO_SEEN_KEY) || '[]') || []; }
  catch (e) { return []; }
}
function troSeenSave(ks){
  try { localStorage.setItem(TRO_SEEN_KEY, JSON.stringify(ks.slice(0, 200))); } catch (e) {}
}

/*
 * ★新しく取ったものがあれば、まん中で知らせます（ご指示・2026/11/23
 *     「○○を記録した！みたいな、トロフィーのアンロック要素」）。
 *   ★一度に何個 取っても、箱は1つです（続けて出すと、うるさいため）。
 *   ★知らせたものは覚えておき、二度と出しません。
 */
let troWait_ = 0;
function troCheck(){
  try {
    if (!ME || !ME.user) return;
    /* ★ほかの箱（イベントの知らせなど）が出ている間は、待ちます。
         2つ重なると、どちらを閉じればよいのか分からなくなるためです。
         30秒ほど待っても閉じないときは、あきらめて次の回にまわします。 */
    if (document.querySelector('.modal')) {
      if (troWait_++ > 6) return;
      setTimeout(troCheck, 5000);
      return;
    }
    troWait_ = 0;
    const now = troAll().filter(function (x){ return x.on; }).map(function (x){ return x.k; });
    const seen = troSeenLoad();
    const fresh = now.filter(function (k){ return seen.indexOf(k) === -1; });
    troSeenSave(now);
    if (!fresh.length) return;
    /* はじめて開いた方（もう何本も記録がある）には、まとめて1回だけ */
    const got = troAll().filter(function (x){ return fresh.indexOf(x.k) !== -1; });
    /*
     * ★お知らせは、**ふだんのふきだしと同じ所**に出します
     *   （ご指示・2026/12/07「トロフィーのお知らせの位置も、
     *     通常ふきだしとの同時出しを避けた状態で、
     *     通常ふきだしと全く同じ顔位置とふきだし位置に統一してください」）。
     *   別の帯で出していたので、場所も見た目も バラバラでした。
     *   同じふきだしに入れれば、いちどに1つしか出ません。
     */
    const nm = String((ME.profile && (ME.profile.display_name || ME.profile.title)) || '');
    troOwn_ = got.map(function (x){
      return { t: x.n + ' をアンロック', k: crewFace_(nm) };
    });
    try { troNewsPush(); } catch (e) {}
    troDot(true);
  } catch (e) {}
}
function troDot(on){
  try {
    const d = document.getElementById('troDot');
    if (d) d.hidden = !on;
  } catch (e) {}
}

/* ★トロフィーの箱を出すか（ご指示・2026/11/24
     「トロフィーのポップアップ表示をやめる…チェックボタンも実装し
       設定画面から、切り替えができる、という形に」）。
   ★切っても、手に入れたことは記録されます（しるしは付きます）。
     出なくなるのは、まん中の箱だけです。 */
const TRO_POP_KEY = 'tn_tro_popup_off';
function troPopOff(){
  try { return localStorage.getItem(TRO_POP_KEY) === '1'; } catch (e) { return false; }
}
function troPopOffSet(on){
  try { localStorage.setItem(TRO_POP_KEY, on ? '1' : '0'); } catch (e) {}
}

/* ================================================================
 *  計算方法（ご指示・2026/12/06
 *    「しっかりと計算方法を明記すること（誰が見ても突っ込まれないように）」）
 *
 *  ★書いた式は、**実際に動いている中身と1つずつ突き合わせて**います。
 *    合っていない式を出すのは、嘘を配るのと同じです。
 *  ★画面を直したら、ここも直します。どちらか片方だけを直しません。
 * ================================================================ */
const HOW_TXT = {
  best: ['数えるもと … 選んだ乗り場の記録のうち、乗せた時刻の入っているものです。',
    '時間帯 … 乗車時刻から待ち時間を引いた、並び始めの時間帯です。待ち不明は乗車時刻を使います。0〜6時は その夜の続きとして、24〜30時と書きます。',
    'その1時間だけでは3件に届かないので、前後1時間をふくめて数えています（25時台＝24・25・26時台）。',
    '3件未満の時間帯は出しません。1件は、たまたまの1本だからです。',
    'ロング率 ＝ ロング（¥10,000以上）の本数 ÷ 金額の入った本数 × 100',
    '平均 ＝ 運賃の合計 ÷ 金額の入った本数',
    '件数 ＝ 金額の入った本数です。',
    '金額が「不明」の記録は、平均にもロング率にも数えていません。0円として数えると、どちらも低く出て嘘になります。',
    '過去の通常日をロング率の高い順にしています。同じときは、1本の平均金額が高いほうを選びます。'],
  senpai: ['これは、まーく様が先輩からいただいたデータです。この台帳の記録とは別ものです。',
    'ロングの決まりが違います。先輩＝取り分5,000円以上（仮）・迎車料金と高速代を除く税込／この台帳＝10,000円以上。',
    'そのため、同じ「ロング率」でも 並べて比べられません。',
    'ロング率 ＝ ロングの件数 ÷ 金額ありの件数 × 100（表の「21/53」がその数です）。',
    '待った回数 … 空振りを含みます。乗れた率 … 待った回数のうち、乗せられた割合です。',
    '待ち始め1回当たり … 空振りも含めて、待ち始め1回当たりにロングが取れた平均です。',
    '出しているのは、金額ありの乗車が20件以上・3人以上の乗り場だけです（27か所）。',
    '※は、金額ありが40件未満の行です（1件で数字が大きく動きます）。',
    '向きの違う乗り場（東向き／西向き）は、別の乗り場として数えています。',
    'この数字は「待てばこの確率で当たる」という意味ではありません。'],
  map: ['ピンの中の数字 … その乗り場の件数です（金額が「不明」の記録も含みます）。',
    'ピンの大きさ … 件数が多いほど大きくなります。',
    'ピンの色 … その乗り場で一番多い金額帯です（金額の入った記録だけで決めています）。',
    'ワンメーター ＝ ¥1,000未満（初乗り600円なので、700〜900円も入ります）／ショート ＝ ¥1,000〜4,999／ミドル ＝ ¥5,000〜9,999／ロング ＝ ¥10,000〜19,999／超ロング ＝ ¥20,000以上',
    '同じ数で並んだときは、高いほうの帯を色にします。',
    'ピンは、乗り場のあるあたりを指しています。1件ごとの正確な場所ではありません。',
    'ピンを押すと、乗り場別に明細が表示されます。']
};
const HOW_TTL = { best: '乗り場別の過去実績', map: '地図のピン',
  senpai: '先輩のデータ' };
/**
 * 1時間ごとの雨を、押したら出します（ご指示・2026/12/07）。
 *  ★出どころは Open-Meteo（無料・鍵なし・課金の設定なし）。
 *    一番上の絵で すでに読んだものを使うので、**外へ聞きにいきません**。
 *  ★読めていなければ、黙らずに そう書きます。
 *  ★「かも」で濁しません。何時に 何パーセントか、そのまま並べます。
 */
function rainPop_(){
  const wx = bnWx;
  if (!wx || !wx.rainHours || !wx.rainHours.length) {
    calcPopup('雨の予報', ['降水予報を取得できませんでした。',
      '少し待ってから、もう一度お試しください。'], '');
    return;
  }
  const rows = wx.rainHours.map(function (x){
    const w = Math.max(2, Math.round(x.p));
    const col = (x.p >= 50) ? '#6BA8FF' : (x.p >= 30 ? '#7FC4F2' : '#44597F');
    return '<div class="rnrow"><b>' + Number(x.h) + '時</b>' +
      '<span class="rnbar"><i style="width:' + w + '%;background:' + col + '"></i></span>' +
      '<em>' + Math.round(x.p) + '%</em>' +
      '<u>' + ((x.mm != null && x.mm > 0) ? (x.mm.toFixed(1) + 'mm') : '—') + '</u></div>';
  }).join('');
  const box = document.createElement('div');
  box.className = 'modal';
  box.innerHTML = '<div class="modalbox"><h2>これから12時間の雨</h2>' +
    '<div class="modalbody"><p class="note">' + esc(bnRainLine_(wx)) + '</p>' +
    '<div class="rnlist">' + rows + '</div>' +
    '<p class="note">数字は、その時間に雨が降る見込みです。' +
    'mm は、降る量の見込みです（気象の予報・Open-Meteo）。</p></div>' +
    '<div class="modalfoot"><button class="btn" id="rnX">閉じる</button></div></div>';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    box.remove();
    try { document.body.classList.remove('modalon'); } catch (e) {}
  };
  box.querySelector('#rnX').onclick = close;
  box.addEventListener('click', function (e){ if (e.target === box) close(); });
}

function howPop_(k){
  const L = HOW_TXT[k];
  if (!L) return;
  calcPopup(HOW_TTL[k] || 'この画面', L, '　の計算方法');
}

function troPopup(got, demo){
  /* 切っておられるときは、箱を出しません（しるしは付いたままです）。
     ただし、案内の見本（demo）は そのまま出します。 */
  if (!demo && troPopOff()) return;
  const top = got[0] || {};
  const box = document.createElement('div');
  /*
   * ★まん中に出して画面をふさぐのを、やめました（ご指示・2026/12/04
   *   「真ん中にポップアップででるのではなく、雀魂のように 上めのポップアップで
   *     操作中の画面の邪魔にならず、そのまま画面操作が行える状態に」）。
   *   上から すべり出て、そのあいだも画面は 普通に触れます。
   *   箱の外は指を通すので（pointer-events:none）、下の画面が押せます。
   */
  box.className = 'trotoast trowin';
  /*
   * ★細い帯にします（ご指示・2026/12/04「操作中の画面の邪魔にならず」）。
   *   まん中の大きな箱のままだと、上に出しても絵を覆ってしまいます。
   *   出すのは「しるし・名前・段」と、閉じる ✕ だけ。
   *   詳しいことは【一覧を見る】で見られます。
   */
  box.innerHTML =
    /* ★段の色は、しるしの丸にだけ付けます。
         箱ぜんたいに付けると、金色の地が字の下まで広がって読めません。 */
    '<div class="modalbox trotop">' +
      '<span class="trobi ' + esc(top.t || 'bronze') + '">' + troIcon(top) + '</span>' +
      '<span class="trobt">' +
        '<i class="trounlock">アンロック解禁</i>' +
        '<b>' + esc(top.n || '') + '</b>' +
        '<em>' + esc((TRO_TIERS[top.t] || {}).n || '') + '　' + esc(top.d || '') +
        (got.length > 1 ? '　ほか ' + (got.length - 1) + 'つ' : '') + '</em>' +
      '</span>' +
      '<button class="trobx" id="troClose" type="button" aria-label="閉じる">✕</button>' +
      '<button class="troba" data-goto="tro" type="button">一覧</button>' +
      '<label class="troboff"><input type="checkbox" id="troOff">' +
        '<span>次から出さない</span></label>' +
    '</div>';
  document.body.appendChild(box);
  /*
   * ★上の帯の「下」に出します。帯に重ねると、題もメニューも読めません。
   *   帯の高さは、たたんでいるかどうかで変わるので、出すときに測ります。
   */
  try {
    const hd = document.getElementById('hdr');
    const y = hd ? Math.max(0, Math.round(hd.getBoundingClientRect().bottom)) : 0;
    box.style.top = (y + 8) + 'px';
  } catch (e) {}
  /* ★`modalon` は付けません。付けると、下の画面が動かせなくなります。 */
  let shut = 0;
  const close = function (){
    try { clearTimeout(shut); } catch (e) {}
    box.classList.add('out');
    setTimeout(function (){ try { box.remove(); } catch (e) {} }, 260);
  };
  /* 出しっぱなしにしません。8秒で、ひとりでに引っこみます */
  shut = setTimeout(close, 8000);
  const ck = box.querySelector('#troOff');
  if (ck) ck.onchange = function (){ troPopOffSet(!!ck.checked); };
  box.querySelector('#troClose').addEventListener('click', close);
  /* 箱の中を触っているあいだは、引っこめません（読んでいる最中のため） */
  box.addEventListener('pointerdown', function (){ try { clearTimeout(shut); } catch (e) {} });
  const go = box.querySelector('[data-goto]');
  if (go) go.onclick = function (){
    close(); grab(); tab = 'tro'; tabSave(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
}

/* ★押すと、どういう条件なのかが出ます（ご指示・2026/11/24
     「各トロフィーや見出しを押すと どういうアンロック要素なのか、
       わかるように」）。 */
/* ================================================================
 *  しるしの ひとこと（ご指示・2026/12/07
 *    「トロフィーの説明はもっと 記録が楽しくなるような言い回しとして、
 *      説明してください」）
 *
 *  ★**開く条件（d）は、そのままにします。** ここを飾ると、
 *    何本で開くのかが分からなくなり、数字が嘘になります。
 *  ★飾るのは、その下に足す ひとことだけです。
 *  ★まとまりごとに いくつか持っていて、同じまとまりの中でも
 *    しるしごとに 変わります（並びで決まるので、毎回は変わりません）。
 * ================================================================ */
const TRO_FUN = {
  '本数': ['最初の1本が、振り返りの出発点です。', '同じ営業日の記録は、時刻順に見返せます。'],
  '売上': ['その日の運賃を、乗った場所や時刻と一緒に振り返れます。', '月の合計を比べるときは、記録した営業日数も参考になります。'],
  'ロング': ['ロングの記録から、乗車場所と時間帯を振り返れます。', '同じ乗り場のほかの運賃帯も、場所選びの参考になります。'],
  'ミドル': ['運賃帯ごとに、よく利用された乗り場を見返せます。'],
  '乗り場': ['いつもの乗り場にも、時間帯ごとの違いがあります。'],
  '日数': ['間が空いても、これまでの営業日の記録は残ります。'],
  'ていねい': ['乗った場所や待ち時間が残っていると、あとで状況を思い出せます。'],
  '種類': ['配車アプリや手上げなど、お客様と出会ったきっかけを振り返れます。'],
  '特定': ['備考に残した言葉が、その乗車を探す手がかりになります。'],
  '時間': ['同じ時間帯の乗車を並べると、営業日ごとの違いを見返せます。'],
  '待ち': ['待ち時間は、次に同じ乗り場を選ぶときの目安になります。'],
  '曜日': ['同じ曜日の記録を比べると、次の乗務の参考になります。']
};
/** そのしるしの ひとこと（同じまとまりの中でも、しるしごとに変わります） */
function troFun_(x){
  const a = TRO_FUN[x.g];
  if (!a || !a.length) return '';
  let i = 0;
  for (let j = 0; j < TRO_LIST.length; j++) {
    if (TRO_LIST[j].g !== x.g) continue;
    if (TRO_LIST[j].k === x.k) break;
    i++;
  }
  return a[i % a.length];
}

function troDetail(k){
  const x = troAll().filter(function (y){ return y.k === k; })[0];
  if (!x) return;
  const p = Math.min(100, Math.round(x.raw / x.need * 100));
  const box = document.createElement('div');
  box.className = 'modal';
  box.innerHTML =
    '<div class="modalbox trodet ' + esc(x.t) + (x.on ? ' on' : '') + '">' +
      '<div class="trodeth"><span class="trobadge">' + troIcon(x) + '</span>' +
        '<b>' + esc(x.n) + '</b>' +
        '<i>' + esc((TRO_TIERS[x.t] || {}).n || '') + '</i></div>' +
      /* ★アンロックの条件を、まず大きく出します（ご指示・2026/11/25） */
      '<div class="trodetd"><em>開くには</em>' + esc(x.d) + '</div>' +
      /* ★条件の下に、ひとこと（ご指示・2026/12/07）。
           条件そのものは飾りません（数字が嘘になるため）。 */
      (function (){ const f = troFun_(x);
        return f ? '<p class="trofun">' + esc(f) + '</p>' : ''; })() +
      '<div class="trobar"><span style="width:' + p + '%"></span></div>' +
      '<div class="trodetn">' +
        (x.on
          ? '<b class="ok">アンロック済み</b>'
          : '<b>' + troNum(x, x.raw) + ' / ' + troNum(x, x.need) + '</b>' +
            '<i>あと ' + troNum(x, Math.max(0, x.need - x.raw)) + '</i>') +
      '</div>' +
      /* ★数え方（そのまとまりの共通の決まり）。
           これが無いと「何を数えているのか」が分からないままでした。 */
      (TRO_GINFO[x.g] ? '<div class="trodetg"><em>数え方</em>' +
        esc(TRO_GINFO[x.g]) + '</div>' : '') +
      /* ★つぎの段（同じまとまりの、1つ上）。
           「これが開いたら、つぎは何か」が見えると、続けたくなります。 */
      (function (){
        const nx = troAll().filter(function (y){
          return y.g === x.g && !y.on && y.need > x.need;
        }).sort(function (a2, b2){ return a2.need - b2.need; })[0];
        if (!nx) return '';
        /* 名前に数が入っているときは、同じ数を二度 出しません */
        const num = troNum(nx, nx.need);
        const dup = String(nx.n).indexOf(String(nx.need)) !== -1;
        return '<div class="trodetx"><em>つぎは</em>' + esc(nx.n) +
          (dup ? '' : '<i>' + num + '</i>') + '</div>';
      })() +
      '<div class="modalfoot"><button class="btn" id="tdClose">閉じる</button></div>' +
    '</div>';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    box.remove();
    try { document.body.classList.remove('modalon'); } catch (e) {}
  };
  box.querySelector('#tdClose').addEventListener('click', close);
  box.addEventListener('click', function (e){ if (e.target === box) close(); });
}

/* まとまり（本数・売上…）の見出しを押したとき */
/* ★「続けて（毎日 出勤）」のしるしは、やめました（ご指示・2026/11/25
     「毎日出勤って、労働基準法違反なので、このアンロックも除外」）。
   「17時台に1本」も やめました（17時台に出勤しない方がいるため）。 */
const TRO_GINFO = {
  '本数':   '入れた記録の本数です。1本 入れるたびに進みます。1日の本数も見ます。',
  '売上':   '金額の合計です。1日・1か月・通算、それに1本の平均で見ます。',
  'ロング': '¥10,000以上の記録です。本数・1本の最高額・1日に出た本数で見ます。',
  'ミドル': '¥5,000〜9,999 と ¥4,999以下 の本数です（ワンメーターも含みます）。',
  '乗り場': '付けた乗り場の数と、同じ乗り場に通った本数、エリアの広さです。',
  '時間':   '何時台に付けたかです。夜どおしは18時台〜27時台のすべてです。',
  '曜日':   '平日・金・土・日祝の4つで数えます。',
  '日数':   '記録した営業日の数と、月の数です。続けてでなくても進みます。',
  '種類':   'GO・Uber・途中乗りです。記録の「種類」の欄から数えます。',
  '特定':   'バラシ・関空・チケットです。「他」の欄の字から見分けます。',
  '待ち':   '待ち時間の欄から数えます。「不明」は数えません。',
  'ていねい': '欄を どれだけ書いたかです。ぜんぶ書いた記録も数えます。'
};
function troGroup(g){
  const rows = troAll().filter(function (x){ return x.g === g; });
  const n = rows.filter(function (x){ return x.on; }).length;
  calcPopup(g, [
    TRO_GINFO[g] || '',
    'この まとまりは ' + rows.length + 'つ。いま ' + n + 'つ そろっています。',
    '一つひとつを押すと、あと何本かが出ます。'
  ], ' のしるし');
}

/** しるしの絵（段ごとに形を変えます） */
/* The outline shows rarity, the central engraving shows the category and the
   small stones distinguish achievements in the same category and tier. */
const TRO_ENGRAVING = {
  '本数':'M29 30h19v15H32l-3 3Zm5 5h10m-10 5h7',
  '売上':'m32 29 8 9 8-9m-8 9v10m-7-10h14m-14 5h14',
  'ロング':'M29 46c1-7 13-5 13-10s-8-1-8-6m7 0h9v9m0-9-9 9',
  'ミドル':'M29 45h12c8 0 9-5 9-8s-2-6-7-6H31m4 4-4-4 4-4',
  '乗り場':'M40 48s-9-8-9-14a9 9 0 0 1 18 0c0 6-9 14-9 14Zm0-18a4 4 0 1 0 .1 0',
  '時間':'M40 28a10 10 0 1 0 .1 0Zm0 4v7l5 2',
  '曜日':'M29 32h22v15H29Zm0 5h22m-16-8v5m10-5v5m-11 7h3m4 0h3',
  '日数':'m31 46 5-17m8 17 5-17m-18 6h19m-21 6h19',
  '種類':'M31 46v-6c0-5 6-2 9-8m0 0v11m0-11c2 6 9 4 9 10v4m-12-11 3-5 3 5',
  '特定':'m40 27 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z',
  '待ち':'M32 29h16m-16 18h16m-14-17c0 5 3 6 6 8-3 2-6 4-6 8m12-16c0 5-3 6-6 8 3 2 6 4 6 8',
  'ていねい':'m30 43 2-7 12-10 5 5-12 11-7 1Zm13-14 4 4m-16 13h18'
};
const TRO_STONES = {};
{
  const counts = {};
  TRO_LIST.forEach(function (x) {
    const group = x.g + '/' + x.t;
    counts[group] = (counts[group] || 0) + 1;
    TRO_STONES[x.k] = counts[group];
  });
}

function troCrest(tier, engraving, stones) {
  const gems = Array.from({ length: stones }, function (_, i) {
    const x = 40 + (i - (stones - 1) / 2) * 5;
    return '<path d="M' + x + ' 49l2 2.5-2 2.5-2-2.5Z"/>';
  }).join('');
  return '<svg class="tro-crest ' + tier + '" viewBox="0 0 80 80" aria-hidden="true" focusable="false">' +
    '<image href="img/award-' + tier + '.svg" width="80" height="80"/>' +
    '<path d="' + engraving + '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<g fill="currentColor">' + gems + '</g></svg>';
}
function troIcon(x){
  const tier = Object.prototype.hasOwnProperty.call(TRO_TIERS, x.t) ? x.t : 'bronze';
  return troCrest(tier, TRO_ENGRAVING[x.g] || TRO_ENGRAVING['本数'], TRO_STONES[x.k] || 1);
}

const TRO_TITLES = [
  {n:'収集開始', t:'bronze', p:0, engraving:'m31 43 9-11 9 11m-14 0h10'},
  {n:'初獲得', t:'bronze', p:null, engraving:'m31 37 9-7 9 7m-18 6 9-7 9 7'},
  {n:'25%達成', t:'silver', p:.25, engraving:'M30 43v-9l7 5 3-11 3 11 7-5v9H30Z'},
  {n:'50%達成', t:'silver', p:.5, engraving:'m40 27 9 7-2 9-7 5-7-5-2-9Zm-4 11 3 3 5-7'},
  {n:'75%達成', t:'gold', p:.75, engraving:'m40 27 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z'},
  {n:'全種達成', t:'rainbow', p:1, engraving:'m29 33 7 5 4-10 4 10 7-5-3 12H32Zm5 15h12'}
];
function troTitleNeed(title, total) {
  return title.p === null ? 1 : Math.ceil(total * title.p);
}
function troRank(n, all){
  if (!all) return TRO_TITLES[0];
  return TRO_TITLES.slice().reverse().find(function (title) { return n >= troTitleNeed(title, all); });
}

function troTitlesOpen() {
  const all = troAll();
  const count = all.filter(function (x) { return x.on; }).length;
  const current = troRank(count, all.length);
  const dialog = document.createElement('dialog');
  dialog.className = 'tro-titles';
  dialog.setAttribute('aria-labelledby', 'tro-titles-heading');
  const items = TRO_TITLES.map(function (title, i) {
    const need = troTitleNeed(title, all.length);
    return '<li>' + troCrest(title.t, title.engraving, i + 1) +
      '<span><b>' + esc(title.n) + '</b><small>' +
      (need ? 'トロフィーを' + need + '個獲得' : '最初の称号') + '</small></span>' +
      (title === current ? '<em>現在の称号</em>' : '') + '</li>';
  }).join('');
  dialog.innerHTML = '<h2 id="tro-titles-heading">称号一覧</h2><ol>' + items +
    '</ol><form method="dialog"><button class="btn">閉じる</button></form>';
  dialog.addEventListener('close', function () { dialog.remove(); });
  document.body.appendChild(dialog);
  dialog.showModal();
}

/* ================================================================
 *  段（レベル）。しるしの数から出します（ご指示・2026/11/24
 *    「記録したくなるわくわくするゲーム要素は徹底的に盛り込んで」）
 *  ★人と人は並べません（ご指示・2026/11/16
 *    「ランキングは、ストレスの発端となるため除外」）。
 *  ★数は、自分の記録から その場で数えています。作り物ではありません。
 * ================================================================ */
/* ------------------------------------------------------------
 *  区切りのよいアンロックを、ふきだしに出す（ご指示・2026/11/25）
 *    「区切りの良いアンロックが達成した人は 全体ページの、
 *      ふきだしの部分に ○○がアンロック数○○を達成しました
 *      と入れてください」
 *
 *  ★区切りは 10・25・50・75・100 の5つです。
 *  ★数は、自分の記録から その場で数えています（作り物の数は使いません）。
 *  ★いまは **ご自分の画面にだけ** 出ます。
 *    みんなの画面に出すには、台帳に棚が1つ要ります。
 * ---------------------------------------------------------- */
const TRO_MARKS = [10, 25, 50, 75, 100];
/* みんなのぶん（台帳から読みます。棚が無ければ、自分のぶんだけ出ます） */
let troMarks = [];
let troMarkPut = false;

/** 台帳から、みんなの区切りを読みます */
async function troMarksLoad(){
  try {
    const { data, error } = await db.from('tro_marks')
      .select('user_id,mark,who,created_at')
      .order('created_at', { ascending: false }).limit(12);
    if (error || !data) return;          /* 棚がまだ無くても、黙って元のまま */
    troMarks = data;
    troNewsPush();
  } catch (e) {}
}

/** 自分が越えた区切りを、1度だけ台帳に入れます（消せません。記録なので） */
async function troMarkSave(m, nm){
  if (troMarkPut) return;
  troMarkPut = true;
  try {
    await db.from('tro_marks').insert({ user_id: ME.user.id, mark: m, who: nm });
    await troMarksLoad();
  } catch (e) {}
}

/* 自分が いま取ったぶん（ふきだしに、みんなのぶんより先に出します） */
let troOwn_ = [];
function troNewsPush(){
  try {
    if (typeof sayNewsSet !== 'function') return;
    const got = troGot_();
    const hit = TRO_MARKS.filter(function (m){ return got >= m; });
    const nm = String((ME.profile && (ME.profile.display_name || ME.profile.title)) || 'あなた');
    /* ★みんなのぶんを、新しい順に出します（ご指示・2026/11/25）。
         台帳の棚がまだ無いときは、自分のぶんだけ出ます。 */
    /*
     * ★自分のぶんは、自分の画面には出しません（ご指示・2026/11/30
     *   「マークのアンロック情報だけは通知しなくて大丈夫です
     *     それ以外のメンバーがアンロック解除したら、通知出てくる形に」）。
     *   自分が取ったことは、取ったときに その場で分かるためです。
     * ★誰のお知らせかに合わせて、その人の顔を付けます。
     */
    const me = String((ME.user && ME.user.id) || '');
    const lines = (troMarks || []).filter(function (x){
      return String(x.user_id || '') !== me;
    }).map(function (x){
      const who = String(x.who || '');
      return { t: who + 'がアンロック数' + x.mark + 'を達成しました',
               k: crewFace_(who) };
    }).filter(function (o){ return o.t.indexOf('が') > 0; });
    if (hit.length) {
      const m = hit[hit.length - 1];
      /* まだ台帳に入れていなければ、1度だけ入れます */
      const had = (troMarks || []).some(function (x){
        return String(x.user_id) === String(ME.user && ME.user.id) && Number(x.mark) === m;
      });
      if (!had && ME.user && ME.user.id) troMarkSave(m, nm);
    }
    sayNewsSet(troOwn_.concat(lines));
  } catch (e) {}
}

function troLv(got){
  const lv = Math.floor(got / 3) + 1;            /* 3つで1つ上がります */
  const inLv = got % 3;
  return { lv: lv, inLv: inLv, next: 3 - inLv, pct: Math.round(inLv / 3 * 100) };
}

/* 並べ替えの3つ（ご指示・2026/12/07） */
const TRO_SORTS = [
  { k:'g', n:'まとまり順' },
  { k:'r', n:'レア順' },
  { k:'o', n:'そろった順' }
];
let troSort = 'g';

function paneTro(){
  const all = troAll();
  const got = all.filter(function (x){ return x.on; });
  const pct = all.length ? Math.round(got.length / all.length * 100) : 0;
  const lv  = troLv(got.length);
  const title = troRank(got.length, all.length);
  const st  = troStat(troMine());
  /* 次に届きそうなもの（あと少しの順に3つ） */
  const near = all.filter(function (x){ return !x.on && x.raw > 0; })
    .sort(function (a, b){ return (b.raw / b.need) - (a.raw / a.need); }).slice(0, 3);

  /* ---- 一番上：段と、そろった数 ---- */
  let out = '<div class="card trohero">' +
    '<div class="trolv"><span class="trolvn">Lv.' + lv.lv + '</span>' +
      '<button class="trolvr" type="button" data-tro-titles aria-haspopup="dialog" aria-label="称号一覧を開く。現在の称号は' + esc(title.n) + '">' +
      troCrest(title.t, title.engraving, TRO_TITLES.indexOf(title) + 1) + esc(title.n) + ' <span aria-hidden="true">›</span></button></div>' +
    '<div class="trobar lvbar"><span style="width:' + lv.pct + '%"></span></div>' +
    '<div class="trolvsub">つぎの段まで あと <b>' + lv.next + '</b> つ</div>' +
    '<div class="trostats">' +
      '<span><i>そろった</i><b>' + got.length + '<em>/' + all.length + '</em></b></span>' +
      '<span><i>営業日</i><b>' + (st.dayN || 0) + '<em>日</em></b></span>' +
      '<span><i>記録</i><b>' + (st.n || 0) + '<em>本</em></b></span>' +
    '</div>' +
    '<div class="trobar"><span style="width:' + pct + '%"></span></div>' +
    '<div class="trolvsub">ぜんぶで ' + pct + '%</div>' +
    '</div>';

  /* ---- つぎの1つ ---- */
  if (near.length) {
    out += '<div class="card"><h2>もう少しで届くもの</h2>' +
      near.map(function (x){
        return '<button class="tronrow2 ' + x.t + '" data-tro="' + esc(x.k) + '">' +
          '<span class="trobadge">' + troIcon(x) + '</span>' +
          '<span class="tronn"><b>' + esc(x.n) + '</b>' +
          '<span class="trobar sm"><span style="width:' +
          Math.round(x.raw / x.need * 100) + '%"></span></span></span>' +
          '<i>あと ' + troNum(x, Math.max(0, x.need - x.raw)) + '</i></button>';
      }).join('') + '</div>';
  }

  /* ----------------------------------------------------------
   *  並べ替え（ご指示・2026/12/07「レア順や、取得順などの
   *  並び替えができるようにしてください」）
   *
   *  ★**取った時刻は、どこにも残していません。** だから
   *    「取った順」とは書かず、「そろった順」（アンロック済みが先）に
   *    しています。無い数字から順番を作ると、嘘になります。
   * ---------------------------------------------------------- */
  const tile = function (x){
    const p = Math.round(x.raw / x.need * 100);
    return '<button class="trotile ' + x.t + (x.on ? ' on' : '') + '" data-tro="' + esc(x.k) + '">' +
      '<span class="trobadge">' + troIcon(x) + '</span>' +
      '<b>' + esc(x.n) + '</b><small class="tro-tier">' + esc(TRO_TIERS[x.t].n) + '</small>' +
      (x.on
        ? '<i class="trook">アンロック済み</i>'
        : '<span class="trobar sm"><span style="width:' + Math.min(100, p) + '%"></span></span>' +
          '<i>' + troNum(x, x.raw) + ' / ' + troNum(x, x.need) + '</i>') +
      '</button>';
  };
  out += '<div class="card"><h2>トロフィー一覧</h2>' +
    gMenu(TRO_SORTS, troSort, 'data-tsort') + '</div>';
  if (troSort !== 'g') {
    const rank = { rainbow: 4, gold: 3, silver: 2, bronze: 1 };
    const L = all.slice().sort(function (a2, b2){
      if (troSort === 'r') {
        /* レア順 … 段が上のものから。同じ段なら、条件の重いほうが先 */
        return (rank[b2.t] || 0) - (rank[a2.t] || 0) || b2.need - a2.need;
      }
      /* そろった順 … アンロック済みが先。あとは進み具合の多い順 */
      return (b2.on ? 1 : 0) - (a2.on ? 1 : 0) ||
             (b2.raw / b2.need) - (a2.raw / a2.need);
    });
    out += '<div class="card"><div class="trogrid">' +
      L.map(tile).join('') + '</div></div>';
    return out;
  }

  /* ---- まとまりごと ---- */
  const gs = [];
  all.forEach(function (x){ if (gs.indexOf(x.g) === -1) gs.push(x.g); });
  /* ★2つめからは、たたんだ状態で出します（ご指示・2026/12/08
       「できる限りスクロールせず、1画面でまとまった情報を」）。
     13のまとまりを ぜんぶ開いて並べると、6,000pxを超えていました。
     いちど開けば、その機械は開いたままを覚えます。 */
  gs.forEach(function (g, gi){
    const rows = all.filter(function (x){ return x.g === g; });
    const n = rows.filter(function (x){ return x.on; }).length;
    out += '<div class="card"' + (gi ? '' : '') + '><h2>' + esc(g) +
      '<span class="trogn">' + n + '/' + rows.length + '</span>' +
      '<button class="trogi" data-trog="' + esc(g) + '" type="button">?</button></h2>' +
      '<div class="trogrid">' + rows.map(tile).join('') + '</div></div>';
  });
  return out;
}
/* ================================================================
 *  設定の画面（ご指示・2026/11/24）
 *    「設定画面から、切り替えができる、という形にしてください」
 *  ★≡ の中から開きます。下の帯には置きません（行き先が増えすぎるため）。
 *  ★ここで切り替えたものは、この機械の中だけに残ります。
 * ================================================================ */
/* ================================================================
 *  背景を 選ぶ（ご指示・2026/12/07）
 *
 *  まーく様のご指示：「ヘッダー背景と背景画像も 季節によって
 *  切り替えができるように 様々なパターンのおしゃれ背景を
 *  作成してください 自分で画像取り込みも可能とします」
 *
 *  ★お金は1円もかかりません。絵は1枚も読みにいかず、色だけで作ります。
 *  ★自分の写真は、**その機械の中だけ**に残ります（台帳にもドライブにも
 *    送りません）。小さくしてから入れるので、場所も食いません。
 *  ★暗い車内で読めるよう、背景は うすく敷くだけにします。
 *    字は これまでどおり 真っ白のままです。
 * ================================================================ */
const BG_KEY = 'tn_bg', BG_IMG_KEY = 'tn_bg_img';
/* ================================================================
 *  メニューの並べ替え（ご指示・2026/12/08）
 *    「上部メニューと、メニュー内にある7つの項目ですが
 *      タップ長押しで入れ替え可能にして欲しいのと
 *      設定からも、上部メニューの入れ替えが
 *      それぞれが好きにカスタムできるようになるようにしてください」
 *
 *  ★指でつまんで動かす形には しませんでした。
 *    走りながら片手で使うものなので、少しでも指がずれると
 *    別の所へ落ちます。押すたびに1つずつ動く形のほうが、
 *    やり直しがききます。
 *  ★入れ替えたものは、**その機械の中だけ**に残ります。
 *    ほかの方の画面は変わりません。
 * ================================================================ */
const NAV_ORD_KEY = 'tn_navord_15';
const NAV_TOP_MAX = 5;          /* 下部メニューに並べられる数 */
let navCat_ = null;

/** 画面にある行き先を、1回だけ覚えます（名前・そえ字・元の居場所） */
function navCatInit_(){
  if (navCat_) return navCat_;
  navCat_ = [];
  try {
    const add = function (b, home){
      if (!b || !b.dataset || !b.dataset.t) return;
      navCat_.push({ k: b.dataset.t, el: b, home: home,
        n: ((b.querySelector('b') || {}).textContent || '').replace(/^＊/, '').trim() });
    };
    [].forEach.call(document.querySelectorAll('#tabs button[data-t]'), function (b){ add(b, 'top'); });
    [].forEach.call(document.querySelectorAll('#more button[data-t]'), function (b){ add(b, 'more'); });
  } catch (e) {}
  return navCat_;
}

/** いまの並び。覚えていないもの・知らないものは、ここで直します */
function navOrd_(){
  const cat = navCatInit_();
  const def = { top: [], more: [] };
  cat.forEach(function (x){ def[x.home === 'top' ? 'top' : 'more'].push(x.k); });
  let st = null;
  try { st = JSON.parse(localStorage.getItem(NAV_ORD_KEY) || 'null'); } catch (e) { st = null; }
  if (!st || !Array.isArray(st.top) || !Array.isArray(st.more)) return def;
  const known = Object.create(null); cat.forEach(function (x){ known[x.k] = 1; });
  const seen = Object.create(null);
  const keep = function (a){
    return a.filter(function (k){
      if (!known[k] || seen[k]) return false;
      seen[k] = 1; return true;
    });
  };
  const ordered = keep(st.top);
  const top = ordered.slice(0, NAV_TOP_MAX);
  const more = ordered.slice(NAV_TOP_MAX).concat(keep(st.more));
  /* 覚えていないものは、落とさずに それぞれの元の居場所へ戻します */
  cat.forEach(function (x){
    if (seen[x.k]) return;
    (x.home === 'top' && top.length < NAV_TOP_MAX ? top : more).push(x.k);
  });
  if (!top.length) return def;              /* 空にはしません（押す所が無くなります） */
  return { top: top, more: more };
}

function navOrdSet_(st){
  try { localStorage.setItem(NAV_ORD_KEY, JSON.stringify(st)); } catch (e) {}
  navApply_();
}

/** 覚えている並びのとおりに、ボタンを置き直します */
function navApply_(){
  const cat = navCatInit_();
  if (!cat.length) return;
  const tabs = document.getElementById('tabs');
  const more = document.getElementById('more');
  const fab  = document.getElementById('fabMenu');
  if (!tabs || !more) return;
  const st = navOrd_(), byK = {};
  cat.forEach(function (x){ byK[x.k] = x.el; });
  st.top.forEach(function (k){ if (byK[k]) tabs.insertBefore(byK[k], fab || null); });
  st.more.forEach(function (k){ if (byK[k]) more.appendChild(byK[k]); });
  try { navLit_(); } catch (e) {}
}

/** いま開いているページに、色を付け直します（置き直すと外れるため） */
function navLit_(){
  const litTab = (tab === 'best') ? 'ratio' : tab;
  document.querySelectorAll('#tabs [data-t], #more [data-t], #fabSheet [data-t]').forEach(function (button){
    if (button.dataset.t === litTab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const inTop = document.querySelector('#tabs [data-t="' + litTab + '"]');
  const src = document.querySelector('#more [data-t="' + litTab + '"] b');
  const pageName = (inTop?.querySelector('b') || src)?.textContent.trim() || '';
  const label = document.getElementById('nowPg');
  const menu = document.getElementById('fabMenu');
  if (label) label.textContent = (!inTop && src) ? pageName : '';
  if (menu) menu.classList.toggle('hasPage', !!(!inTop && src));
  if (menu) menu.setAttribute('aria-label', (!inTop && src) ? 'メニュー。現在のページは' + pageName : 'メニュー');
  if (pageName) document.title = pageName + ' | TA卍I NOTE';
}

/** 並べ替えの箱（長押しからも、【設定】からも、ここへ来ます） */
function navEditPop_(){
  const cat = navCatInit_(), st = navOrd_();
  const nameOf = function (k){
    for (let i = 0; i < cat.length; i++) if (cat[i].k === k) return cat[i].n || k;
    return k;
  };
  /* まーく様だけに出る行は、ほかの方の箱には出しません */
  const vis = function (k){
    for (let i = 0; i < cat.length; i++) if (cat[i].k === k) return !cat[i].el.hidden;
    return true;
  };
  const rows = function (list, where){
    const a = list.filter(vis);
    if (!a.length) return '<p class="note">ここには、いま1つもありません。</p>';
    return a.map(function (k, i){
      return '<div class="nvrow"><b>' + esc(nameOf(k)) + '</b>' +
        '<button class="mini" type="button" data-nvmv="' + esc(k) + '|-1"' +
          ' aria-label="' + esc(nameOf(k)) + 'を1つ上へ"' + (i === 0 ? ' disabled' : '') + '>▲</button>' +
        '<button class="mini" type="button" data-nvmv="' + esc(k) + '|1"' +
          ' aria-label="' + esc(nameOf(k)) + 'を1つ下へ"' + (i === a.length - 1 ? ' disabled' : '') + '>▼</button>' +
        '<button class="mini set" type="button" data-nvsw="' + esc(k) + '">' +
          (where === 'top' ? 'その他へ' : '下部へ') + '</button></div>';
    }).join('');
  };
  popBox_('メニューの並べ替え',
    '<p class="note">▲▼で順番を変更できます。「下部へ」「その他へ」で表示する場所を切り替えます。' +
    'この端末に保存されます。</p>' +
    '<p class="mdef">下部メニュー（' + NAV_TOP_MAX + 'つまで）</p>' +
    rows(st.top, 'top') +
    '<p class="mdef">その他のメニュー</p>' +
    rows(st.more, 'more') +
    '<div class="actions"><button class="btn sub" type="button" data-nvrst="1">' +
    '元の並びに戻す</button></div>');
}

/** ▲▼ で1つ動かす */
function navMove_(k, d){
  const st = navOrd_();
  const key = st.top.indexOf(k) !== -1 ? 'top' : 'more';
  const a = st[key], i = a.indexOf(k), j = i + d;
  if (i < 0 || j < 0 || j >= a.length) return;
  a[i] = a[j]; a[j] = k;
  navOrdSet_(st); navEditReopen_();
}

/** 下部メニュー ⇄ ≡ の中 を入れ替える */
function navSwap_(k){
  const st = navOrd_();
  if (st.top.indexOf(k) !== -1) {
    if (st.top.length <= 1) return;            /* 上を空にはしません */
    st.top = st.top.filter(function (x){ return x !== k; });
    st.more.unshift(k);
  } else {
    st.more = st.more.filter(function (x){ return x !== k; });
    if (st.top.length >= NAV_TOP_MAX) st.more.unshift(st.top.pop());
    st.top.push(k);
  }
  navOrdSet_(st); navEditReopen_();
}

function navEditReopen_(){
  try {
    document.querySelectorAll('.modal').forEach(function (m){ m.remove(); });
    document.body.classList.remove('modalon');
  } catch (e) {}
  navEditPop_();
}

/* 長押し（0.5秒）で、並べ替えの箱をひらきます */
let navLongT_ = null, navLongGo_ = false;
function navLongWire_(){
  if (navLongWire_.done || typeof document === 'undefined') return;
  navLongWire_.done = true;
  const hit = function (t){
    return t && t.closest && (t.closest('#tabs button[data-t]') ||
      t.closest('#fabSheet .msrow') || t.closest('#more button[data-t]'));
  };
  const stop = function (){ if (navLongT_) { clearTimeout(navLongT_); navLongT_ = null; } };
  document.addEventListener('pointerdown', function (e){
    if (!hit(e.target)) return;
    stop();
    navLongT_ = setTimeout(function (){
      navLongT_ = null; navLongGo_ = true;
      navEditPop_();
    }, 500);
  }, true);
  ['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(function (n){
    document.addEventListener(n, stop, true);
  });
  /* 長押しで箱を出したときは、そのあとの「押した」を無かったことにします */
  document.addEventListener('click', function (e){
    if (!navLongGo_) return;
    navLongGo_ = false;
    if (!hit(e.target)) return;
    e.stopPropagation(); e.preventDefault();
  }, true);
}

const BG_THEMES = [
  { k:'auto',   n:'季節で自動' },
  { k:'sakura', n:'春 さくら',
    a:'linear-gradient(165deg,#3A2140 0%,#6E3550 46%,#2A1B33 100%)' },
  { k:'umi',    n:'夏 夜の海',
    a:'linear-gradient(165deg,#0E2B3A 0%,#13506B 46%,#09202B 100%)' },
  { k:'momiji', n:'秋 紅葉',
    a:'linear-gradient(165deg,#3A1E12 0%,#7A3A17 46%,#241208 100%)' },
  { k:'yuki',   n:'冬 雪あかり',
    a:'linear-gradient(165deg,#16243A 0%,#2E4D73 46%,#101A2B 100%)' },
  { k:'neon',   n:'ミナミのネオン',
    a:'linear-gradient(165deg,#2A0E2B 0%,#7A1246 46%,#1A0A20 100%)' },
  { k:'kin',    n:'金の夜',
    a:'linear-gradient(165deg,#2A2210 0%,#6B5118 46%,#1A1508 100%)' },
  { k:'ame',    n:'雨の夜',
    a:'linear-gradient(165deg,#111C28 0%,#24405A 46%,#0C1420 100%)' },
  { k:'photo',  n:'自分の写真' }
];
function bgGet(){
  try { return localStorage.getItem(BG_KEY) || 'auto'; } catch (e) { return 'auto'; }
}
function bgSet(k){
  try { localStorage.setItem(BG_KEY, k); } catch (e) {}
  bgApply_();
}
/** いまの季節（3〜5=春／6〜8=夏／9〜11=秋／12〜2=冬） */
function bgSeason_(){
  const m = new Date().getMonth() + 1;
  if (m >= 3 && m <= 5)  return 'sakura';
  if (m >= 6 && m <= 8)  return 'umi';
  if (m >= 9 && m <= 11) return 'momiji';
  return 'yuki';
}
function bgImgGet(){
  try { return localStorage.getItem(BG_IMG_KEY) || ''; } catch (e) { return ''; }
}
function bgApply_(){
  try {
    let k = bgGet();
    const b = document.body, r = document.documentElement;
    b.classList.remove('bgon', 'bgphoto');
    if (k === 'photo') {
      const u = bgImgGet();
      if (!u) { k = 'auto'; }                 /* 写真が無ければ、季節に戻します */
      else {
        r.style.setProperty('--bgImg', 'url("' + u + '")');
        b.classList.add('bgon', 'bgphoto');
        return;
      }
    }
    if (k === 'auto') k = bgSeason_();
    const th = BG_THEMES.filter(function (x){ return x.k === k; })[0];
    if (!th || !th.a) return;                 /* 分からない名前なら、これまでの地のまま */
    r.style.setProperty('--bgA', th.a);
    b.classList.add('bgon');
  } catch (e) {}
}
/**
 * 写真を取り込みます。
 *  ★小さくしてから入れます（そのままだと、機械の置き場に入りきりません）。
 *  ★入りきらなかったときは、黙らずに そう出します。
 */
function bgPhotoPick_(file, done){
  try {
    const fr = new FileReader();
    fr.onload = function (){
      const im = new Image();
      im.onload = function (){
        try {
          const max = 1024;
          const sc = Math.min(1, max / Math.max(im.width, im.height));
          const cv = document.createElement('canvas');
          cv.width  = Math.max(1, Math.round(im.width  * sc));
          cv.height = Math.max(1, Math.round(im.height * sc));
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          const u = cv.toDataURL('image/jpeg', 0.72);
          localStorage.setItem(BG_IMG_KEY, u);
          bgSet('photo');
          done(true, '');
        } catch (e) {
          done(false, '画像が大きすぎるため、この端末に保存できませんでした。');
        }
      };
      im.onerror = function (){ done(false, '写真を読めませんでした。'); };
      im.src = String(fr.result || '');
    };
    fr.onerror = function (){ done(false, '写真を読めませんでした。'); };
    fr.readAsDataURL(file);
  } catch (e) { done(false, '写真を読めませんでした。'); }
}

function paneSet(){
  const offTro = troPopOff();
  const hid    = tocHidden();
  return '<div class="card"><h2>設定</h2>' +
    '<label class="setrow"><input type="checkbox" id="setTro"' +
      (offTro ? ' checked' : '') + '>' +
      '<span><b>トロフィーの獲得通知を非表示</b>' +
      '<i>通知を非表示にしても、獲得したトロフィーは記録されます。</i></span></label>' +
    '<label class="setrow"><input type="checkbox" id="setSnow"' +
      (window.TNSnow?.enabled ? ' checked' : '') + '>' +
      '<span><b>雪のエフェクト</b><i>現在の天気が雪のときだけ小雪が舞います。</i></span></label>' +
    '<label class="setrow"><input type="checkbox" id="setToc"' +
      (hid ? ' checked' : '') + '>' +
      '<span><b>目次を非表示</b><i>ページ右上の目次ボタンを隠します。</i></span></label>' +
    /* ★走っている最中に うるさいときのために、まるごと切れるようにします
         （ご指示・2026/11/30 のおふざけ演出）。 */
    '<label class="setrow"><input type="checkbox" id="setFun"' +
      (funOff() ? '' : ' checked') + '>' +
      '<span><b>走行中のハプニング</b>' +
      '<i>走行シーンに隕石や落雷など、架空の出来事が時々起こります。</i></span></label>' +
    '<div class="setrow btns">' +
      '<span><b>ボタン位置</b><i>固定ボタンを画面の左端または右端に配置します。</i></span>' +
      '<span class="setb"><button class="chip" data-hand="l">左利き</button>' +
      '<button class="chip" data-hand="r">右利き</button></span></div>' +
    '<div class="setrow btns">' +
      '<span><b>はじめての案内</b><i>初回に表示する操作ガイドをもう一度開けます。</i></span>' +
      '<span class="setb"><button class="btn ghost" id="setTut">見る</button></span></div>' +
    /* ★メニューの並べ替え（ご指示・2026/12/08）。
         下部メニューのボタンを長押ししても、同じ箱が出ます。 */
    '<div class="setrow btns">' +
      '<span><b>メニューの並べ替え</b>' +
      '<i>下部メニューに出すページと、その順番を変えられます。</i></span>' +
      '<span class="setb"><button class="btn ghost" id="setNav">開く</button></span></div>' +
    /* ★背景を選べます（ご指示・2026/12/07）。
         「季節で自動」にしておくと、月が変わると ひとりでに替わります。
         自分の写真は、その機械の中だけに残ります。 */
    '<div class="setrow btns bgrow">' +
      '<span><b>背景</b><i>画面上部とページの背景を選べます。</i></span>' +
      '<span class="setb bgpick">' + BG_THEMES.map(function (x){
        return '<button class="chip' + (bgGet() === x.k ? ' on' : '') +
          '" data-bg="' + esc(x.k) + '">' + esc(x.n) + '</button>';
      }).join('') + '</span></div>' +
    '<div class="setrow btns">' +
      '<span><b>写真を使う</b><i>この端末の写真を背景に設定します。</i></span>' +
      '<span class="setb"><label class="btn ghost" for="bgFile">写真を選ぶ</label>' +
      '<input type="file" id="bgFile" accept="image/*" hidden>' +
      (bgImgGet() ? '<button class="btn ghost" id="bgClr">写真を消す</button>' : '') +
      '</span></div>' +
    '<p class="note" id="bgMsg"></p>' +
    '</div>';
}

/* ================================================================
 *  はじめての方への案内（ご指示・2026/11/24）
 *    「まず初めのユーザーには、ゲームでよくある、
 *      チュートリアル機能を追加してください スキップ機能も」
 *  ★1回 見たら、もう出しません。設定から、いつでも見直せます。
 *  ★とばしても、見たことにします（毎回 出されるのが一番うるさいため）。
 * ================================================================ */
const TUT_KEY = 'tn_tutorial_done';

/*
 * ★案内役は「シロタク」です（ご指示・2026/11/24）。
 *     「俺、白越拓也。略してシロタク。へへ･･･」という出だしで、
 *      チュートリアルキャラ名を入れてください
 *     「もっとゲームにあるように ここが、この画面みたいな感じで
 *      移動しながら丁寧な説明が必要です」
 *
 * ★だから、**実際にその画面へ移って**から話します。
 *   読んで終わりではなく、押す所が目の前にある形にします。
 */
/* ★案内の中身は、いまの画面に合わせてあります（ご指示・2026/11/25
     「ちゃんと全て綺麗に直せたら、シロタクのチュートリアルも、
       それにきちんと合わせてください」）。
   画面を直したら、ここも必ず直します。合っていないと、
   はじめての方が「書いてある所が無い」と迷います。 */
const TUT_STEPS = [
  { t:'in',   h:'はじめまして',
    b:'俺、白越拓也。略してシロタク。へへ･･･。\nこの台帳の使い方、ざっと案内するわ。' },
  { t:'in',   h:'ここが【記録】',
    b:'いま開いてるのが【記録】や。\n乗り場・時刻・金額を入れて、保存する所。\n書きかけは閉じても消えへんから、安心してええ。' },
  /*
   * ★★★ 画面の「開き方」を、必ず案内します（ご指示・2026/12/08
   *   「各自の折りたたまれてるところの説明はしてくれないと、
   *     表示方法が分かりません。ページの使い方に対する、
   *     抑えるべきところは必ず載せてください」）。
   *   どの画面も、中身は たたんであります。
   *   開き方を知らないと、**ほとんどの中身にたどり着けません**。
   */
  { t:'in',   h:'見出しを押すと開きます',
    b:'右端に矢印がある見出しは、行のどこを押しても開けるで。もう一度押すと閉じる。' },
  { t:'in',   h:'集計する記録を絞り込む',
    b:'「絞り込み」を押すと、営業曜日や期間を選べるで。閉じたあとも、選んだ条件は見出しで確かめられる。' },
  { t:'in',   h:'一番上は、きょうの空と出番',
    b:'天気マークと気温、それに「何時から雨か」。\n走ってる車の数は、きょう出てる人数と同じや。\n絵の中は、日替わりで変わる。たまに変なもんも出る。' },
  { t:'g',    h:'ここが【グラフ】',
    b:'何時に いくら稼げてるかを、絵にした所や。\n点の色は人ごとに分けてある。下に「色の見方」も出てる。' },
  { t:'ratio',h:'ここが【パーセント】',
    b:'ロング（¥10,000以上）が出やすい乗り場と時間帯や。\n下の時間帯を押したら、上の順位が その時間だけになる。' },
  { t:'map',  h:'ここが【乗り場一覧】',
    b:'乗り場にピンが立つ。とがった先が その場所や。\nピンの中の数字が件数、塗りは金額の内訳。\nオレンジとピンクが多い所ほど、高いのが出てる。' },
  /* ★トロフィーは、実際に出して見せます（ご指示・2026/12/07
       「実際にトロフィーアンロックのデモも出してください」
       「トロフィーの説明はもっと 記録が楽しくなるような言い回しで」）。
     この1枚に来たときだけ、見本のお知らせが上から すべり出ます。 */
  { t:'tro',  h:'記録すると、しるしが増える',
    b:'1本 入れるたびに、しるしが増えていく。\nほら、こんなふうに出るんや。\n気に入ったやつは、きょうの絵の所に3つ飾れるで。', demo:1 },
  { t:'in',   h:'表や棒は、押したら中身が出る',
    b:'棒グラフの棒、順位の行、ピン。押したら\n「どこの乗り場で、いくらやったか」が1件ずつ出る。\n数字だけ見て終わらんでええ。' },
  { t:'in',   h:'ほな、いこか',
    b:'困ったら、上の【?】を押したらええ。\nその画面の数え方まで、ちゃんと書いたる。\n【メニュー】の中に、残りの画面も ぜんぶ入ってる。へへ･･･。' }
];

function tutDone(){
  try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return false; }
}
let tutWait_ = 0;
function tutOpen(force){
  if (!force && tutDone()) return;
  if (document.querySelector('.modal')) {
    if (force || tutWait_++ > 20) return;
    setTimeout(function (){ tutOpen(false); }, 1500);
    return;
  }
  tutWait_ = 0;
  let i = 0;
  const back = tab;
  const box = document.createElement('div');
  box.className = 'modal tutwin';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {}
    box.remove();
    try { document.body.classList.remove('modalon'); } catch (e) {}
    /* 案内のために動かした画面は、元に戻します */
    try { grab(); tab = back; tabSave(); render(); window.scrollTo(0, 0); } catch (e) {}
  };
  const go = function (k){
    try {
      if (tab === k) return;
      grab(); tab = k; tabSave(); render(); window.scrollTo(0, 0);
    } catch (e) {}
  };
  const draw = function (){
    const st = TUT_STEPS[i];
    go(st.t);                                  /* ★実際に、その画面へ移ります */
    box.innerHTML =
      '<div class="modalbox tutbox">' +
        '<div class="tutdots">' + TUT_STEPS.map(function (x, j){
          return '<span class="' + (j === i ? 'on' : (j < i ? 'past' : '')) + '"></span>';
        }).join('') + '</div>' +
        '<div class="tutwho">' +
          '<img src="img/shirotaku.png" alt="">' +
          '<span><b>シロタク</b><i>白越拓也</i></span>' +
          '<em>' + (i + 1) + ' / ' + TUT_STEPS.length + '</em>' +
        '</div>' +
        '<h2>' + esc(st.h) + '</h2>' +
        '<p class="tutb">' + esc(st.b).replace(/\n/g, '<br>') + '</p>' +
        '<div class="modalfoot">' +
          '<button class="btn ghost" id="tutSkip">とばす</button>' +
          (i > 0 ? '<button class="btn ghost" id="tutPrev">戻る</button>' : '') +
          '<button class="btn" id="tutNext">' +
            (i === TUT_STEPS.length - 1 ? 'はじめる' : 'つぎへ') + '</button>' +
        '</div>' +
      '</div>';
    /* ★トロフィーの1枚では、見本のお知らせを 実際に出します
         （ご指示・2026/12/07「実際にトロフィーアンロックのデモも出して」）。
       見本なので、しるしは1つも付きません。 */
    if (st.demo) {
      setTimeout(function (){
        try {
          troPopup([{ k:'demo', n:'はじめの1本', t:'bronze',
                      d:'乗車を1本 入れた', i:'🚕' }], true);
        } catch (e) {}
      }, 420);
    }
    box.querySelector('#tutSkip').onclick = close;
    const pv = box.querySelector('#tutPrev');
    if (pv) pv.onclick = function (){ i--; draw(); };
    box.querySelector('#tutNext').onclick = function (){
      if (i === TUT_STEPS.length - 1) { close(); return; }
      i++; draw();
    };
  };
  draw();
}

function troNum(x, v){
  return x.yen ? yen(v) : String(v);
}

/* ================================================================
 *  一番上の絵（ご指示・2026/11/23）
 *
 *    「記録ページの1番上に、…ずっと自動で動いてる形にしてほしいです
 *      リアルタイムに、開いた場所、時間によって…周辺地域の特徴を描いた背景、
 *      時間帯の空に合わせてもらえないでしょうか
 *      また、天気がわかるように 雨予報や気温や湿度を追加して
 *      前日比も出してどれくらい違うか、傘が必要か
 *      防寒に気をつけるべきかなどのアドバイスもほしいです」
 *
 *  ★ずっと動きます。動かしているのは CSS だけなので、
 *    電池も通信も食いません（絵を描き直していません）。
 *  ★空の色は、開いた時刻で変わります（夜明け・朝・昼・夕方・夜・深夜）。
 *  ★街なみは、開いた場所の 一番近い所に合わせます
 *    （梅田は観覧車、天王寺はハルカス、ベイは海と橋…）。
 *  ★場所は、すでに許してくださっているときだけ 黙って読みます。
 *    まだのときは聞かずに大阪の真ん中で出し、
 *    「いまいる所に合わせる」を押していただいたときだけ 聞きます
 *    （開いた瞬間に許可の窓が出ると、びっくりされるためです）。
 *  ★天気は Open-Meteo（無料・鍵なし・課金の設定なし）。
 *    読めなければ、絵だけ出します（止まりません）。
 * ================================================================ */
const BN_POS_KEY = 'tn_bn_pos';
const BN_OSAKA = { la: 34.7025, lo: 135.4959 };

/* 街なみの型。一番近いものを使います */
/*
 * ★点が8つしか無く、どこで開いても一番近い所が遠すぎました
 *   （ご指摘・2026/12/04「今里なのに、梅田と表示されてるのはおかしい」）。
 *   走る所を細かく足して、開いた場所に近い名前が出るようにします。
 * ★`k` は街なみの型です。新しい所も、近い街なみの型を使い回します
 *   （型を増やすと絵を描き足すことになり、重くなるためです）。
 */
const BN_AREAS = [
  { k:'umeda',    n:'梅田・北',    la:34.7025, lo:135.4959 },
  { k:'umeda',    n:'十三',        la:34.7210, lo:135.4830 },
  { k:'shinchi',  n:'北新地',      la:34.6950, lo:135.4960 },
  { k:'shinchi',  n:'本町・淀屋橋',la:34.6840, lo:135.5010 },
  { k:'minami',   n:'ミナミ',      la:34.6657, lo:135.5012 },
  { k:'minami',   n:'日本橋・道頓堀', la:34.6660, lo:135.5060 },
  { k:'tenno',    n:'天王寺・阿倍野', la:34.6460, lo:135.5140 },
  { k:'kyobashi', n:'鶴橋・生野',  la:34.6657, lo:135.5316 },
  { k:'kyobashi', n:'今里・東成',  la:34.6700, lo:135.5460 },
  { k:'kyobashi', n:'京橋・大阪城',la:34.6966, lo:135.5340 },
  { k:'shinosaka',n:'新大阪',      la:34.7332, lo:135.5003 },
  { k:'bay',      n:'ベイ・港',    la:34.6550, lo:135.4290 },
  { k:'bay',      n:'大正・大正区',la:34.6690, lo:135.4790 },
  { k:'bay',      n:'住之江・南港',la:34.6190, lo:135.4430 },
  { k:'kyobashi', n:'東大阪',      la:34.6790, lo:135.6010 },
  { k:'tenno',    n:'堺',          la:34.5730, lo:135.4830 },
  { k:'kix',      n:'関空・南',    la:34.4320, lo:135.2304 }
];
// 地名の代表点と、絵で見分けられる名所の座標・範囲は別に扱います（半径はメートル）。
const BN_LANDMARKS = [
  { art:'castle', n:'大阪城天守閣', la:34.6873, lo:135.5262, r:940 },
  { art:'tsutenkaku', n:'通天閣', la:34.6525, lo:135.5063, r:510 },
  { art:'ebisu', n:'道頓堀・戎橋', la:34.6687, lo:135.5012, r:530 },
  { art:'imazato', n:'今里交差点', la:34.6688, lo:135.5458, r:550 },
  { art:'skybuilding', n:'梅田スカイビル', la:34.7053, lo:135.4905, r:720 },
  { art:'tempozan', n:'天保山大観覧車', la:34.6562, lo:135.4310, r:660 },
  { art:'nakanoshima', n:'大阪市中央公会堂', la:34.6935, lo:135.5049, r:500 },
  { art:'harukas', n:'あべのハルカス', la:34.6461, lo:135.5135, r:700 }
];
function bnDistance_(la, lo, ref){
  const rad = Math.PI / 180;
  return Math.hypot((lo - ref.lo) * Math.cos((la + ref.la) * rad / 2), la - ref.la) * 111195;
}
const BN_FAR = 3000;
function bnArea(la, lo, accuracy = 0){
  if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 85 || Math.abs(lo) > 180)
    return { k:'street', n:'場所は未設定', far:true };
  const nearest = BN_AREAS.reduce((a,b) => bnDistance_(la,lo,a) <= bnDistance_(la,lo,b) ? a : b);
  let landmark = null, best = Infinity;
  for (const p of BN_LANDMARKS){
    const d = bnDistance_(la, lo, p);
    if (d + accuracy <= p.r && d < best) { landmark = p; best = d; }
  }
  const far = bnDistance_(la, lo, nearest) + accuracy > BN_FAR;
  return { k:nearest.k, n:landmark ? landmark.n + '周辺' : (far ? '現在地付近' : nearest.n + '付近'),
    far, landmark, la, lo, accuracy };
}

// 現在地以外の地図は作らず、近くの名所がなければ測位した点を中央に置きます。
function bnMapFrame_(area){
  if (!Number.isFinite(area.la) || !Number.isFinite(area.lo) || area.landmark) return null;
  const z = area.accuracy > 110 ? 14 : 16, side = 256 * 2 ** z;
  const x = (area.lo + 180) / 360 * side;
  const y = (1 - Math.asinh(Math.tan(area.la * Math.PI / 180)) / Math.PI) / 2 * side;
  // 約50画素ごとの更新。現在位置の印には実際の測位座標を使います。
  // 営業圏の近畿は地理院標準地図、それ以外の地点は世界をカバーする地図を使います。
  const japan = area.la >= 33.4 && area.la <= 35.85 && area.lo >= 134.3 && area.lo <= 136.6;
  return { x, y, z, japan, key:[japan,z,Math.floor(x/48),Math.floor(y/48)].join('-') };
}
function driveCaption_(area){
  if (area.landmark) return '風景イラスト · ' + area.landmark.n;
  return '標準の街並み';
}

/*
 * ★★★ 雨の強さ（ご指示・2026/12/08「雨の時は雨量に応じた背景に」）。
 *   気象庁の言い方に合わせます（1時間あたりのミリ）。
 *     0      … 降っていない
 *     〜1mm  … 弱い雨        雨つぶ 少なめ・細い
 *     〜3mm  … 雨            普通
 *     〜10mm … 強い雨        多め・太い。空を暗く、もやを足す
 *     10mm〜 … 激しい雨      一番 多い。空をもっと暗く、道に はねる
 *   雨量が読めないときは「雨」として描きます（止めてしまわない）。
 * ★増やしているのは 線の数と太さ、空の色だけです。
 *   絵を読みにいかないので、通信も電池も これまでと同じです。
 */
const BN_RAIN_LV = [
  { lv:0, n:'',       drops:0,  w:0,   op:0,   dim:0,   mist:0   },
  { lv:1, n:'弱い雨', drops:10, w:0.8, op:.45, dim:.10, mist:0   },
  { lv:2, n:'雨',     drops:14, w:1,   op:.70, dim:.20, mist:.05 },
  { lv:3, n:'強い雨', drops:22, w:1.4, op:.82, dim:.34, mist:.12 },
  { lv:4, n:'激しい雨', drops:30, w:1.8, op:.92, dim:.46, mist:.20 }
];
function bnRainLv_(wx){
  if (!wx || !wx.rainNow) return BN_RAIN_LV[0];
  const mm = (wx.mmNow == null) ? 2 : wx.mmNow;   /* 読めなければ「雨」 */
  if (mm <  1) return BN_RAIN_LV[1];
  if (mm <  3) return BN_RAIN_LV[2];
  if (mm < 10) return BN_RAIN_LV[3];
  return BN_RAIN_LV[4];
}
// 雨量の段階と、雨の予報で変わる演出だけを描き直しの判定に使います。
function bnSceneWeather_(wx){
  return bnRainLv_(wx).lv + '-' + Number(!!wx && wx.rain3 >= 30);
}
/* 色を、雨雲の灰色へ k のぶんだけ寄せます（0〜1）。空を暗くするのに使います */
function bnDim_(hex, k){
  const to = [58, 68, 86];                        /* 雨雲の灰色 */
  const v = [1, 3, 5].map(function (i){ return parseInt(String(hex).substr(i, 2), 16); });
  const o = v.map(function (c, i){
    return Math.max(0, Math.min(255, Math.round(c * (1 - k) + to[i] * k - k * 26)));
  });
  return '#' + o.map(function (c){ return ('0' + c.toString(16)).slice(-2); }).join('').toUpperCase();
}

/* 空（開いた時刻で変わります）。s は「星を出すか」の濃さ */
function bnSky(h){
  if (h >= 4  && h < 6)  return { k:'dawn', n:'夜明け前', a:'#141B36', b:'#7A4A5E', s:.55 };
  if (h >= 6  && h < 9)  return { k:'morn', n:'朝',       a:'#2E5E9E', b:'#D9A87A', s:0   };
  if (h >= 9  && h < 16) return { k:'day',  n:'昼',       a:'#2F6FB4', b:'#A7CFEA', s:0   };
  if (h >= 16 && h < 18) return { k:'eve',  n:'夕方',     a:'#1E2448', b:'#CC6A39', s:.35 };
  if (h >= 18 && h < 23) return { k:'night',n:'夜',       a:'#0B1130', b:'#1E2A54', s:1   };
  return { k:'deep', n:'深夜', a:'#06091A', b:'#101737', s:1 };
}

/* 昼夜・地域に対応する街並みは演出用のイラスト。現在地を撮った画像ではありません。 */
const DRIVE_AREAS = ['umeda', 'shinchi', 'minami', 'tenno', 'bay', 'shinosaka', 'kyobashi', 'kix'];
// 本番・下見・試しは同じ画像と集計データを読み込みます。
function webAssetPath(file){
  const nested = typeof location !== 'undefined' && /\/(?:preview|try)\/[^/]*$/.test(location.pathname);
  return (nested ? '../' : '') + file;
}
function driveAsset_(file){
  return webAssetPath('img/drive/' + file + '.webp');
}

// 夜明け前には夜景を、夕方にはまだ明るい街並みを使い、時間帯の光を重ねます。
function driveScene_(area, sky){
  const district = area.landmark ? 'land-' + area.landmark.art : 'street';
  const night = ['dawn', 'night', 'deep'].includes(sky.k);
  const tint = { dawn:.33, morn:.12, day:0, eve:.34, night:0, deep:.26 }[sky.k] || 0;
  return { src:driveAsset_(district + (night ? '-night' : '-day')), tint:tint };
}

/** 絵の中身（SVG）。もとの大きさは 320×130 で、画面に合わせて伸ばします */
/* ------------------------------------------------------------
 *  走る車のグレード（ご指示・2026/11/25）
 *    「走る車は、トロフィー数に応じて
 *      グレードが高い車に変更していってください」
 *
 *  ★そろえたしるしの数だけで決めます。作り物の数は1つも使いません。
 *  ★車の名前は、どこかの会社のものにしません（言い切れないため）。
 * ---------------------------------------------------------- */
// 車ごとの寸法と窓の位置。窓・行灯・顔を、各車の写真に描かれた位置に合わせます。
const CAR_GRADES = [
  { need:0,  n:'軽タクシー',   art:'kei',       w:36, h:22.5, win:[.46,.63,.73,.18,.40], lamp:.48, deco:'' },
  { need:5,  n:'セダン',       art:'sedan',     w:51, h:18.9, win:[.49,.60,.68,.15,.37], lamp:.48, deco:'' },
  { need:12, n:'上級セダン',   art:'premium',   w:54, h:19.5, win:[.50,.58,.65,.14,.37], lamp:.49, deco:'line' },
  { need:20, n:'ハイヤー',     art:'executive', w:56, h:19.7, win:[.50,.58,.65,.14,.37], lamp:.47, deco:'line' },
  { need:30, n:'リムジン',     art:'stretch',   w:64, h:18.2, win:[.57,.63,.70,.16,.37], lamp:.52, deco:'long' },
  { need:40, n:'金のリムジン', art:'gold',      w:64, h:18.1, win:[.58,.65,.71,.16,.37], lamp:.51, deco:'gold' }
];

/** いまの車（そろえたしるしの数から） */
const CREW_CARS = {
  crownGo:   { art:'crown-kankyo-go', w:54, h:54*222/600, win:[.502,.580,.683,.218,.440,.483,.447] },
  crown:     { art:'crown-milights',  w:54, h:54*226/600, win:[.491,.571,.679,.267,.473,.475,.483] },
  japanTaxi: { art:'jpn-milights',    w:52, h:52*295/600, win:[.531,.589,.707,.273,.491,.515,.498] },
  taxi625:   { art:'625-osaka', w:54, h:54*979/1831, win:[.522,.594,.702,.407,.565,.509,.577], panel625:true }
};
function carGrade(got){
  const n = (got == null) ? troGot_() : got;
  let g = CAR_GRADES[0];
  CAR_GRADES.forEach(function (x){ if (n >= x.need) g = x; });
  return g;
}
/** つぎの車（まだあるときだけ） */
function carNext(got){
  const n = (got == null) ? troGot_() : got;
  return CAR_GRADES.filter(function (x){ return n < x.need; })[0] || null;
}
/** そろえたしるしの数（数えられないときは0） */
function troGot_(){
  try {
    return troAll().filter(function (x){ return x.on; }).length;
  } catch (e) { return 0; }
}

/** 拡大してもタイヤの接地点は同じ。写真の上に、動かせる窓と行灯だけを重ねます。 */
// 625 — the body, door lettering, and front-facing light share one local coordinate system.
// The signage is vector artwork.
function taxiBody_(g,top,src,repaint){
  if (!g.panel625) return `<image y="${top}" width="${g.w}" height="${g.h}" href="${src}" xlink:href="${src}" preserveAspectRatio="none"/>`;
  // Crop the original lamp, then fit one round roof light in front of the driver's seat.
  const marks=`<g transform="translate(1094,543)">
    <rect width="176" height="95" fill="#141516"/>
    <circle cx="88" cy="33" r="22" fill="#ff8015" stroke="#0f0e0e" stroke-width="3"/>
    <text x="88" y="40" text-anchor="middle" font-family="sans-serif" font-size="21" font-weight="900" fill="#121212">625</text>
    <text x="88" y="79" text-anchor="middle" font-family="sans-serif" font-size="27" font-weight="900" font-style="italic" fill="#fff">625TAXI</text>
    <rect x="288" y="31" width="50" height="32" fill="#17191b"/>
    <text x="313" y="56" text-anchor="middle" font-size="20" fill="#ff8015">生野</text>
  </g>`;
  const beacon=`<g class="taxi625-sign">
    <path d="M892 176L916 148H1123L1158 183V214H895Z" fill="#17191c" stroke="#555e69" stroke-width="4"/>
    <path d="M901 180L925 159H1115L1149 182Z" fill="#69727d"/>
    <defs><radialGradient id="cab625-orange" cx="33%" cy="15%" r="90%"><stop stop-color="#ffcc8f"/><stop offset=".65" stop-color="#ff8f21"/><stop offset="1" stop-color="#ef5107"/></radialGradient></defs>
    <circle cx="1021" cy="40" r="147" fill="url(#cab625-orange)" stroke="#151514" stroke-width="6"/>
    <circle cx="1021" cy="40" r="132" fill="none" stroke="#271e20" stroke-width="4"/>
    <g fill="#1a181a" font-family="sans-serif" text-anchor="middle" font-weight="900" font-size="21"><text x="1021" y="-42">MUJIKO</text><text x="1021" y="-17">TAXI</text></g>
    <g fill="none" stroke="#181619" stroke-width="20"><path d="M972 -19L933 39A31 31 0 1 0 988 63"/>
    <path d="M1130 -13H1086L1072 28A31 31 0 1 1 1063 69"/>
    <path d="M990 68A32 32 0 1 1 1040 80L992 121H1057"/></g></g>`;
  return `<svg class="taxi625-body" x="0" y="${top}" width="${g.w}" height="${g.h}" viewBox="0 -120 1831 979" preserveAspectRatio="none" overflow="hidden">
    <svg x="0" y="168" width="1831" height="691" viewBox="0 168 1831 691" overflow="hidden"><image width="1831" height="859" href="${src}" xlink:href="${src}"/></svg>${marks}${repaint?'':beacon}</svg>`;
}
function carSvg_(g, y, fk, nm, ride){
  const SC = 1.72;
  const top = 16 - g.h;
  const glass = g.win;
  const sill = top + glass[4] * g.h;
  const src = driveAsset_('car-' + g.art);
  let o = '<g transform="translate(0,' + (y + 16 - 16 * SC) + ') scale(' + SC + ')">';
  o += '<ellipse cx="' + g.w / 2 + '" cy="15.9" rx="' + g.w * .48 + '" ry="1.1" fill="#05070B" opacity=".6"/>';
  o += taxiBody_(g,top,src,false);
  if (ride) o += '<g transform="translate(' + (glass[0] - .10) * g.w + ',' + (sill - .65) +
    ')" fill="#121820"><path d="M-2.1 0Q-2 -1.2 -.8 -1.4A1.05 1.05 0 1 1 .8 -1.4Q2 -1.1 2.1 0Z"/></g>';
  o += carDrv_(g, fk, top, sill, nm);
  if (g.lamp != null) o += '<ellipse class="bnandon" cx="' + g.lamp * g.w + '" cy="' + (top + .8) +
       '" rx="1.1" ry=".55" fill="#FFEAC0"/>';
  return o + '</g>';
}

/** 運転席に肩まで乗せ、手前のドアで下半身を覆います。寸法は各車の窓から求めます。 */
function carDrv_(g, fk, top, sill, nm){
  const [left,right,front,high,low,back=left,slant=low]=g.win;
  const x0=left*g.w, x1=front*g.w, y0=top+high*g.h, lip=sill+(slant-low)*g.h*.44;
  const win=g.panel625 ? `M${x0} ${sill}L${back*g.w} ${y0}H${right*g.w}Q${.613*g.w} ${y0} ${.633*g.w} ${y0+.92}L${.699*g.w} ${lip-1.05}L${x1} ${top+slant*g.h}Z` : `M${x0} ${sill}L${back*g.w} ${y0}H${right*g.w}L${x1} ${top+slant*g.h}Z`;
  const center=x0+(x1-x0)*.47;
  let o=`<path class="bninterior" d="${win}" fill="#0e1620" opacity=".75"/>`;
  if (!fk) {
    // Leave unassigned seats empty. For drivers without a portrait use a generic silhouette.
    if (nm) {
      const h=(lip-y0)*.97;
      o+=`<svg class="bnsilhouette" x="${center-h*.42}" y="${lip-h}" width="${h*.84}" height="${h}" viewBox="0 0 32 38">${DRIVER_SHADOW}</svg>`;
    }
    return o;
  }
  const w=Math.min(g.w*.665,35.5), h=w*1.14, face=sayFaceSrc(fk,false);
  const src=driveAsset_('car-'+g.art), door=16-lip;
  const key='window-'+fk+'-'+g.art, edge=(x1-x0)*.53;
  // The foreground door masks the shoulders and anchors the oversized portrait to the window.
  return o+`<g class="bnface">
    <defs><clipPath id="${key}"><path d="M-23 -47H23V-11Q${edge} -7 ${edge} 0H${-edge}Q${-edge} -7 -23 -11Z"/></clipPath></defs>
    <g class="bndrv" transform="translate(${center},${lip})" clip-path="url(#${key})"><g class="bnzoom">
      <ellipse rx="${w*.39}" ry="1.7" fill="#04080d" opacity=".83"/>
      <g class="bnhead"><image class="bnportrait" x="${-w/2}" y="${-h*.88}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet" href="${face}" xlink:href="${face}"/></g>
    </g></g>
    <svg x="0" y="${lip}" width="${g.w}" height="${door}" viewBox="0 ${lip} ${g.w} ${door}" overflow="hidden">${taxiBody_(g,top,src,true)}</svg>
    <path d="M${x0-.5} ${sill}L${x1+.5} ${top+slant*g.h}" stroke="#c8d4df" stroke-width=".25" opacity=".72"/>
  </g><g class="bnglass"><path d="${win}" fill="#a6c6d9" opacity=".18"/></g>`;
}

const DRIVER_SHADOW = '<path fill="currentColor" d="M8 12c0-6 3-10 8-10s8 4 8 10c0 5-3 9-5 10v3c7 1 12 5 13 13H0c1-8 6-12 13-13v-3c-3-1-5-5-5-10Z"/>';

const CREW_FACE = {
  'ダイスケ': 'dai',
  'シュン':   'shun',
  'ジンキチ': 'jin',
  'アナル':   'ana'
};
function crewFace_(nm){
  const name = crewKey_(nm);
  return Object.prototype.hasOwnProperty.call(CREW_FACE, name) ? CREW_FACE[name] : '';
}

/* ------------------------------------------------------------
 *  車のグレードは、その人のしるしの数で決める（2026/11/30・しくじり）
 *
 *  ★まーく様のご指摘：「僕が金のリムジンになったのはいいですが
 *    どうして全ての車が金色になってしまっているのでしょうか」
 *  ★走っている車ぜんぶに、**自分のしるしの数**を当てはめていました。
 *    ご自分が金のリムジンになると、ほかの方の車まで金になります。
 *    車は「その人」を出しているので、これでは嘘になります。
 *  ★いまは、1台ずつ その人の記録から数えます。
 *    誰の記録か分からない車は、一番下の車にします（決めつけない）。
 * ---------------------------------------------------------- */
function crewKey_(s){
  const name = String(s == null ? '' : s).normalize('NFKC').replace(/[\s・]/g, '');
  return Object.prototype.hasOwnProperty.call(CREW_ALIAS, name) ? CREW_ALIAS[name] : name;
}
/** その名前の人（台帳の名前と突き合わせます） */
function crewUid_(nm){
  const k = crewKey_(nm);
  if (!k) return '';
  for (const id in names) { if (crewKey_(names[id]) === k) return id; }
  return '';
}
function crewCar_(nm){
  const name = crewKey_(nm);
  const crew = CREW.find(person => person.n === name);
  if (crew && crew.car) return CREW_CARS[crew.car];
  const uid = crewUid_(nm);
  return carGrade(uid ? troGotOf_(uid) : 0);
}
/** その人が そろえたしるしの数（その人の記録から、その場で数えます） */
let troGotCache_ = {};
function troGotClear_(){ troGotCache_ = {}; }
function troGotOf_(uid){
  const key = String(uid || '');
  if (!key) return 0;
  if (troGotCache_[key] != null) return troGotCache_[key];
  let n = 0;
  try {
    const st = troStat(records.filter(function (r){
      return String(r.user_id || '') === key;
    }));
    n = TRO_LIST.filter(function (x){
      try { return (Number(x.v(st)) || 0) >= x.need; } catch (e2) { return false; }
    }).length;
  } catch (e) { n = 0; }
  troGotCache_[key] = n;
  return n;
}

/** その顔の「ふわっと出る字」（台帳で各自が変えた字が入っています） */
const FUN_OFF_KEY = 'tn_fun_off';
function funOff(){
  try { return localStorage.getItem(FUN_OFF_KEY)==='1'; } catch { return false; }
}
function funOffSet(off){
  try {
    if (off) localStorage.setItem(FUN_OFF_KEY,'1');
    else localStorage.removeItem(FUN_OFF_KEY);
  } catch {}
  if (off) bnHapStop_();
  else if (document.querySelector('.bncard')) bnHapStart_();
}
function bnHapStart_(){ if (!funOff()) window.TaxiRoad?.start(); }
function bnHapStop_(){ window.TaxiRoad?.stop(); }
function carHold_(el){
  window.TaxiRoad?.peek(el);
  const m=document.getElementById('hFace');
  const speaker=FACES.find(f=>f.k===el.dataset.cf);
  if (!speaker || !m || m.querySelector('.bubble.news')) return;
  m.classList.remove('fade');
  paintSpeech_(m,speaker,{t:speaker.fx||sayCommonLine_(),good:true});
  m.dataset.driverSpeechUntil=Date.now()+4600;
  clearTimeout(carHold_.timer);
  carHold_.timer=setTimeout(()=>{
    delete m.dataset.driverSpeechUntil;
    if (m.isConnected && !m.querySelector('.bubble.news')) sayPut_(m);
  },4600);
}

function bannerSvg(area, sky, wx){
  const W = 320, H = 130, GND = 112;
  /*
   * ★★★ 絵を「上へ」広げます（ご指示・2026/12/03
   *   「今の大きさより3倍くらい大きくしてください」）。
   *   顔を3倍にすると、いまの高さ（130）では 頭が切れます。
   *   地面（GND）は動かさず、**空のほうだけ上へ伸ばす**ので、
   *   ビルも車も、これまでと同じ所に立ったままです。
   */
  const TOP = -20, VH = H - TOP;
  const rn = bnRainLv_(wx);
  const skyA = rn.dim ? bnDim_(sky.a, rn.dim) : sky.a;
  const skyB = rn.dim ? bnDim_(sky.b, rn.dim) : sky.b;
  const scene = driveScene_(area, sky);
  const map = bnMapFrame_(area);
  const geoKey = area.landmark ? area.landmark.art : (map ? map.key : 'street');
  let s = '<svg class="bnsvg" data-sky="' + sky.k + '" data-geokey="' + geoKey + '" data-weather="' + bnSceneWeather_(wx) + '" viewBox="0 ' + TOP + ' ' + W + ' ' + VH + '" preserveAspectRatio="none" aria-hidden="true">';
  s += '<defs><linearGradient id="bnsky" x2="0" y2="1"><stop stop-color="' + skyA +
       '"/><stop offset="1" stop-color="' + skyB + '"/></linearGradient>' +
       '<linearGradient id="bnshade" x2="0" y2="1"><stop stop-color="#07101A" stop-opacity=".38"/>' +
       '<stop offset=".58" stop-color="#07101A" stop-opacity="0"/>' +
       '<stop offset="1" stop-color="#04070D" stop-opacity=".16"/></linearGradient></defs>';
  const frame = ' x="0" y="' + TOP + '" width="' + W + '" height="' + VH + '"';
  s += '<rect class="bnphotosvg"' + frame + ' fill="url(#bnsky)"/><image class="bnphotosvg"' + frame + ' preserveAspectRatio="xMidYMid slice" href="' +
       scene.src + '" xlink:href="' + scene.src + '"/>';
  if (map) s += '<g class="bnlocalmap" data-zone="' + map.key + '"></g>';
  // 朝焼けと夕焼けは時間帯の色を残し、雨雲は雨量に従って濃くします。
  if (scene.tint) s += '<rect' + frame + ' fill="url(#bnsky)" opacity="' + scene.tint + '"/>';
  if (rn.dim) s += '<rect' + frame + ' fill="#344456" opacity="' + rn.dim + '"/>';
  s += '<rect' + frame + ' fill="url(#bnshade)"/>';


  /* ★タクシーは、きょう出ている人数だけ走らせます（ご指示・2026/11/24）。
       少しずつ ずらして出すので、団子になりません。 */
  {
    const who = crewToday();
    const n = Math.max(1, who.length);
    /* ★車の形は、そろえたしるしの数で変わります（ご指示・2026/11/25）。
         ★1台ずつ **その人の** 数で決めます（ご指摘・2026/11/30）。
           自分の数を ぜんぶに当てはめていたので、ご自分が金になると
           みんなの車まで金になっていました。 */
    /* ★1台ずつ 速さを変えます（ご指示・2026/11/29「飽きのこない作りに」）。
         ぜんぶ同じ速さだと、並んだまま流れて 見ていてつまらないためです。 */
    // Keep the spacing constant even when six drivers are on duty.
    const distance=Math.max(448,n*122);
    const seconds=distance/41;
    /* きょうの日付。お客さまの乗っている車を、日ごとに変えるために使います */
    const dayN = (function (){ const d = new Date();
      return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); })();
    for (let i = 0; i < n; i++) {
      const nm = who[i] || '';
      const fk = crewFace_(nm);
      const g = crewCar_(nm);
      /* ★押せるように、名前と顔を 札に書いておきます（ご指示・2026/11/29）。
           押したときに、その人の顔とひとことを出すためです。 */
      s += '<g class="bncar' + (g.deco === 'gold' ? ' gold' : '') + '" data-car="' + i +
           '" data-cn="' + esc(nm) + '" data-cf="' + esc(fk) + '"' +
           ' style="animation-delay:' + (-5.2-i*seconds/n).toFixed(3) + 's;--park:' + (4 + i * 105) + 'px;' +
           'animation-duration:' + seconds + 's;--road-end:' + (distance-118) + 'px">' +
           /* 指で押せる広さを、車のまわりに足します（車だけでは細すぎます） */
           /* ★つかんで動かす箱（ご指示・2026/11/30）。
                動かすのは この中だけにします。外の g は走る動きに
                使っているので、両方を同じところで動かすと けんかします。 */
           '<g class="bndrag"><g class="bnvehicle">' +
           /* 指で押せる広さを、車のまわりに足します（車だけでは細すぎます） */
           '<rect x="-8" y="' + (GND - 66) + '" width="' + (g.w * 1.72 + 12) +
           '" height="72" fill="#000000" opacity="0" pointer-events="all"/>' +
           carSvg_(g, GND - 12, fk, nm, ((dayN + i * 3) % 5) < 2) +

           '</g></g></g>';
    }
  }
  /*
   * 雨（降っているときだけ）。**雨量に合わせて**、数・太さ・濃さを変えます。
   *   ★強い雨・激しい雨では、もやを1枚かぶせ、道に はねを出します。
   *   ★動かしているのは CSS だけ。絵を読みにいきません。
   */
  if (rn.lv) {
    if (rn.mist) {
      s += '<rect x="0" y="' + TOP + '" width="' + W + '" height="' + VH +
           '" fill="#6E7A90" opacity="' + rn.mist + '"/>';
    }
    let dr = '';
    for (let i = 0; i < rn.drops; i++) {
      const x = 4 + (i * (W - 8) / rn.drops) + ((i % 3) * 5);
      const len = 8 + rn.lv * 2.4;
      dr += '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + (x - 3 - rn.lv).toFixed(1) +
            '" y2="' + len.toFixed(1) + '" stroke="#9FC6F0" stroke-width="' + rn.w +
            '" opacity="' + rn.op + '" style="animation-delay:' + ((i * 0.11) % 1.1).toFixed(2) + 's"/>';
    }
    s += '<g class="bnrain lv' + rn.lv + '">' + dr + '</g>';
    /* 強い雨からは、道に はねを出します（弱い雨では出しません） */
    if (rn.lv >= 3) {
      let sp = '';
      for (let i = 0; i < 9; i++) {
        const x = 14 + i * 34;
        sp += '<ellipse class="bnsplash" cx="' + x + '" cy="' + (GND + 10) +
              '" rx="4" ry="1.3" fill="#9FC6F0" opacity=".5" ' +
              'style="animation-delay:' + (i * 0.13).toFixed(2) + 's"/>';
      }
      s += '<g>' + sp + '</g>';
    }
  }
  s += '</svg>';
  return s;
}

/* ------------------------------------------------------------
 *  天気（Open-Meteo・無料・鍵なし）。開いた場所の いまの様子。
 *  ★前の日と比べられるよう、past_days=1 も 同時に取ります。
 *  ★読めなければ null。絵だけ出して、天気の行は出しません。
 * ---------------------------------------------------------- */
let bnWx = null, bnWxAt = 0, bnPos = null;
let bnWxKey = '', bnWxState = 'loading', bnWxRequest = 0, bnWxPending = '';
function weatherNumber(value){
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function weatherTime(value){
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return NaN;
  return Date.parse(/[Z+-]\d{2}:?\d{2}$|Z$/i.test(value) ? value : value + '+09:00');
}
function recentWeather(time){
  const age = Date.now() - time;
  return Number.isFinite(age) && age >= -15 * 60000 && age <= 90 * 60000;
}
async function fetchPublicData(url, headers){
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { cache: 'no-store', headers, signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return url.endsWith('.txt') ? await response.text() : await response.json();
  } finally { clearTimeout(timer); }
}
/* 場所を、いつ読んだか。そのときの様子（読み中・読めた・読めない） */
let bnPosAt = 0, bnPosState = 'none', bnPosAcc = 0;
/* 場所は10分で古いものとみなし、読み直します（走っているため） */
const BN_POS_FRESH = 10 * 60000;
/* ★1時間より古い場所は、**いまの場所として出しません**（ご指摘・2026/12/06
     「現在について、私が今見てるのは今里なのに、どうして梅田になってるのですか？」）。
   前に読んだ場所を、どれだけ古くても「いまここ」として出していたので、
   梅田で開いた日の場所が、今里で開いた日にも そのまま出ていました。 */
const BN_POS_OLD = 60 * 60000;
/* ★ざっくりしすぎた場所も、地名にしません。
     インターネットの出口から当てた場所は、数十kmずれて
     **たいてい街のまん中（梅田）**に出ます。これを「いまここ」と
     書くと、今里にいるのに梅田と出ます。3kmより粗ければ書きません。 */
const BN_ACC_MAX = 450;
const BN_ASK_KEY = 'tn_bn_asked';

/** 絵の中に出す「いまいる所」。読めていなければ、地名を書きません */
function bnWhere_(area){
  if (!bnPos || bnPosRough_()) {
    return (bnPosState === 'asking') ? '確かめています…' : '場所は未設定';
  }
  return area.n;
}
/** 場所が ざっくりしすぎているか（粗い・古い）。粗ければ地名を書きません */
function bnPosRough_(){
  return bnPosState !== 'ok' || !(bnPosAcc > 0 && bnPosAcc <= BN_ACC_MAX) ||
    !bnPosAt || Date.now() - bnPosAt > BN_POS_FRESH;
}
function bnDriveArea_(){
  if (!bnPos || bnPosRough_()) return { k:'street', n:'場所は未設定' };
  return bnArea(bnPos.la, bnPos.lo, bnPosAcc);
}
// The decorative view receives only a district theme and a public place label.
// Do not start another position watch or retain coordinates in the game.
function tnTownDistrict_(){
  const area = bnDriveArea_();
  if (area.far || area.k === 'street' || !(bnPosAt <= Date.now())) return null;
  const landmark = area.landmark?.art;
  const theme = {castle:'castle',tsutenkaku:'tennoji',harukas:'tennoji',
    skybuilding:'umeda',tempozan:'bay',ebisu:'namba',nakanoshima:'umeda'}[landmark];
  const district = theme || (area.k === 'kyobashi' && area.n.startsWith('京橋') ? 'castle'
    : area.k === 'tenno' && area.n.startsWith('天王寺') ? 'tennoji'
    : ({umeda:'umeda',shinchi:'umeda',minami:'namba',bay:'bay',kix:'bay'})[area.k] || 'city');
  return {district, label:area.n};
}
/** 絵の中の時計（秒まで）。1秒ごとに書きかえます */
function bnClockTxt_(){
  const d = new Date(), z = function (n){ return ('0' + n).slice(-2); };
  return z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds());
}
/** 「3分前」のような言い方（場所をいつ読んだか） */
function bnAgo_(t){
  const m = Math.floor((Date.now() - t) / 60000);
  if (m <= 0) return 'いま';
  if (m < 60) return m + '分前';
  return Math.floor(m / 60) + '時間前';
}
function bnWxUrl(la, lo){
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + la.toFixed(4) +
    '&longitude=' + lo.toFixed(4) +
    '&current=temperature_2m,relative_humidity_2m,precipitation,weather_code' +
    '&hourly=temperature_2m,precipitation,precipitation_probability,relative_humidity_2m' +
    '&daily=temperature_2m_max,temperature_2m_min' +
    '&timezone=Asia%2FTokyo&past_days=1&forecast_days=2';
}
async function bnLoadWx(la, lo){
  try {
    const j = await fetchPublicData(bnWxUrl(la, lo));
    const cur = j.current || {};
    const H = j.hourly || {};
    const times = H.time || [];
    const now = new Date();
    /* いまの時刻に一番近い行をさがします */
    let i0 = -1;
    for (let i = 0; i < times.length; i++) {
      if (weatherTime(times[i]) <= now.getTime()) i0 = i; else break;
    }
    /* これからの3時間で、一番高い雨の見込み */
    let rain3 = null, rainWhen = '';
    for (let i = i0 + 1; i <= i0 + 3 && i < times.length; i++) {
      const p = weatherNumber((H.precipitation_probability || [])[i]);
      if (p == null) continue;
      if (rain3 == null || p > rain3) {
        rain3 = p;
        rainWhen = String(times[i]).slice(11, 13) + '時';
      }
    }
    /*
     * ★雨は「何時〜何時まで」で出します（ご指示・2026/12/07
     *   「いま雨とかではなく 何時～何時まで雨予定 という感じで」）。
     *   これから12時間を見て、**雨の見込みが50パーセント以上つづく所**を
     *   1かたまりとして取ります。走る前に「いつ降るか」が分かるように。
     * ★見込みが足りなければ 何も出しません（あて推量は出しません）。
     */
    let rainFrom = '', rainTo = '', rainMax = null;
    /* 弱い見込み（30〜49パーセント）の かたまりも、別に取ります。
       「ひと雨かも」のような あいまいな言い方をやめ、
       **何時から何時までか**を必ず書くためです（ご指示・2026/12/07）。 */
    let weakFrom = '', weakTo = '', weakMax = null;
    /* 【詳しく見る】で出す、1時間ごとの見込み（12時間ぶん） */
    const rainHours = [];
    for (let i = i0 + 1; i <= i0 + 12 && i < times.length; i++) {
      const p = weatherNumber((H.precipitation_probability || [])[i]);
      const mm = weatherNumber((H.precipitation || [])[i]);
      const hh = String(times[i]).slice(11, 13);
      if (p != null) rainHours.push({ h: hh, p: p, mm: mm });
      if (p == null) continue;
      if (p >= 50) {
        if (!rainFrom) rainFrom = hh;
        rainTo = hh;
        if (rainMax == null || p > rainMax) rainMax = p;
      } else if (rainFrom) {
        break;                       /* ひとかたまり目が終わったら、そこまで */
      }
      if (p >= 30) {
        if (!weakFrom) weakFrom = hh;
        weakTo = hh;
        if (weakMax == null || p > weakMax) weakMax = p;
      } else if (weakFrom && !rainFrom) {
        /* 弱いほうも、ひとかたまり目で切ります */
        if (weakTo) weakMax = weakMax;
      }
    }
    /* 前の日の同じ時刻の気温（24時間前の行） */
    let yTemp = null;
    if (i0 - 24 >= 0) {
      yTemp = weatherNumber((H.temperature_2m || [])[i0 - 24]);
    }
    const observedAt = weatherTime(cur.time);
    if (!recentWeather(observedAt)) return null;
    const temp = weatherNumber(cur.temperature_2m);
    return {
      temp: temp, observedAt: observedAt, code: weatherNumber(cur.weather_code),
      hum: weatherNumber(cur.relative_humidity_2m),
      rainNow: Number(cur.precipitation) > 0,
      /* ★いまの雨量（1時間あたりのミリ）。絵の空を、これに合わせます
           （ご指示・2026/12/08「雨の時は雨量に応じた背景に」）。
         読めなければ null。そのときは「弱い雨」として描きます。 */
      mmNow: weatherNumber(cur.precipitation),
      rain3: rain3,
      rainWhen: rainWhen,
      rainFrom: rainFrom,
      rainTo: rainTo,
      rainMax: rainMax,
      weakFrom: weakFrom,
      weakTo: weakTo,
      weakMax: weakMax,
      rainHours: rainHours,
      yTemp: yTemp,
      dTemp: (temp != null && yTemp != null) ? (temp - yTemp) : null,
      max: weatherNumber((j.daily && j.daily.temperature_2m_max || [])[1]),
      min: weatherNumber((j.daily && j.daily.temperature_2m_min || [])[1])
    };
  } catch (e) { return null; }
}

/** 走る前のひとこと（傘・防寒）。確かなことだけを書きます */
/* ★bnAdvice（ひとこと助言）は、絵の中では出さなくなりました
     （ご指示・2026/11/25「必要最低限だけを端的に」）。
   消してはいません。戻したくなったら、呼ぶだけです。 */
/** 天気マーク（取れないときは空にします。嘘のマークは出しません） */
function bnIcon_(){
  try {
    const o = (typeof hotOm !== 'undefined' && hotOm && hotOm.ok) ? hotOm : null;
    const w = (typeof hotWx !== 'undefined' && hotWx && hotWx.ok) ? hotWx : null;
    if (o && o.icon) return o.icon;
    if (w && w.text) return jpIcon(w.text);
  } catch (e) {}
  return '';
}

/**
 * 「いつ雨か」を1行で。
 * ★時刻が分からないときは、時刻を書きません（あてずっぽうを出さない）。
 */
function bnRainLine_(wx){
  if (!wx) return '';
  /*
   * ★「何時〜何時まで」で出します（ご指示・2026/12/07）。
   *   「いま雨」だけでは、いつ止むのか・いつ降り出すのかが分かりません。
   * ★終わりの時刻は「その時間の終わり」なので、1つ進めて書きます
   *   （20時台まで降るなら「20時〜21時」）。
   */
  /* ★終わりは「その時間の終わり」なので、1つ進めて書きます。
       24をこえても そのまま（夜の続きは24〜30時と書く決まりに合わせます）。 */
  const span = function (a, b){ return Number(a) + '時〜' + (Number(b) + 1) + '時'; };
  if (wx.rainFrom) {
    const t = span(wx.rainFrom, wx.rainTo);
    return wx.rainNow ? ('いま雨　' + t + ' 雨の予定') : (t + ' 雨の予定');
  }
  /*
   * ★「ひと雨かも」という言い方は、やめました（ご指示・2026/12/07
   *   「ひと雨かも、って適当な言い回しは絶対やめてください
   *     具体的に何時〜何時まで雨予定なのかをしっかり記載してください」）。
   *   見込みが弱いときも、**何時から何時まで**を書き、
   *   そのかわり **見込みの割合**を添えます（言い切らないため）。
   */
  if (wx.weakFrom) {
    const t = span(wx.weakFrom, wx.weakTo);
    const pc = (wx.weakMax != null) ? ('（見込み ' + wx.weakMax + '%）') : '';
    return wx.rainNow ? ('いま雨　' + t + ' 雨の予報' + pc) : (t + ' 雨の予報' + pc);
  }
  if (wx.rainNow) return 'いま雨';
  if (wx.rain3 != null) return '直近の予報では降水確率30%未満';
  return '';
}

function bnAdvice(wx){
  if (!wx) return '';
  const a = [];
  /* ★短くします（ご指示・2026/11/24）。走りながら読むものなので、
       1行で読み切れる長さに収めます。 */
  /* ★ここも「ひと雨かも」をやめ、**何時から何時まで**を書きます
       （ご指示・2026/12/07）。上の雨の札と、同じ言い方にそろえます。 */
  const sp = function (f2, t2){ return Number(f2) + '時〜' + (Number(t2) + 1) + '時'; };
  if (wx.rainNow) a.push('雨。傘を積んで');
  else if (wx.rainFrom) a.push(sp(wx.rainFrom, wx.rainTo) + ' 雨。傘を積んで');
  else if (wx.weakFrom) a.push(sp(wx.weakFrom, wx.weakTo) + ' 雨の予報');
  if (wx.dTemp != null) {
    if (wx.dTemp <= -4) a.push('前日比 −' + Math.abs(Math.round(wx.dTemp)) + '℃。防寒を');
    else if (wx.dTemp >= 4) a.push('前日比 ＋' + Math.round(wx.dTemp) + '℃。薄着で');
  }
  if (wx.temp != null && wx.temp <= 5) a.push('5℃以下。冷えます');
  if (!a.length && wx.hum != null && wx.hum >= 85) a.push('湿気あり。窓が曇ります');
  if (!a.length) a.push('穏やかです。いってらっしゃいませ');
  return a.slice(0, 2).join('／');
}

/* ================================================================
 *  きょう、何人が出ているか（ご指示・2026/11/24）
 *    「現在の開いてる人数に合わせて、人を増やして欲しいです」
 *    「出勤日は、その台数だけ車を表示させて
 *      本日の出勤者名の表示と
 *      注釈として、基本スケジュールのため、休みの場合があります」
 *
 *  ★班と人（まーく様に教えていただいた）
 *      2班 … しゅんくん・じんきちくん・まーく様
 *      3班 … しろこしくん・かいとくん
 *      だいすけくん … 日曜が休み（ときどき月曜も）
 *  ★出番表（昼夜勤 出番表）の「公」が公休です。
 *    昼夜1〜6は、同じ形を **1日ずつ ずらした** ものでした。
 *    だから、昼夜1の公休の日を覚えておけば、ほかの班も出せます。
 *  ★月度は毎月16日はじまり。その中の何日目かで決まります。
 *  ★**写真から読んだ表**なので、1日ずれていることがあります。
 *    だから画面にも「実際はお休みの場合があります」と
 *    必ず添えます。直すときは、下の KYU1 の数字だけを直せば足ります。
 * ================================================================ */
/* ★名前は、台帳の呼び名にそろえます（ご指示・2026/11/25
     「だいすけくん＝ダイスケ／しゅんくん＝シュン／かいとくん＝カイト／
       しろこしくん＝アナル／まーく＝マーク に直してください」）。 */
/* ★並び順と名札は、まーく様がお決めになったもの（ご指示・2026/12/08
     「ダイスケ、シュン、カイト、アナル、ジンキチ、ポンコツ の順に」
     「マーク表記は全て ポンコツに変えてください」）。
   ここの並びが、そのまま画面の並びになります。 */
const CREW = [
  { n: 'ダイスケ', han: 0, car: 'crownGo' },    /* 0 … 班に入らず、日曜が休み */
  { n: 'シュン', han: 2, car: 'crown' },
  { n: 'カイト', han: 3, car: 'crown' },
  { n: 'アナル', han: 3, car: 'taxi625' },
  { n: 'ジンキチ', han: 2, car: 'japanTaxi' },
  { n: 'ポンコツ', han: 2, car: 'japanTaxi' }
];
/* 台帳に、前の名札（マーク）で入っている行も拾うための言いかえ表。
   これが無いと、名札を変えた日から、直した出勤が消えて見えます。 */
const CREW_ALIAS = { 'マーク': 'ポンコツ', 'まーく': 'ポンコツ' };
/* 昼夜1班の公休（月度のはじめ＝16日から数えて何日目か） */
const KYU1 = [3, 4, 9, 16, 22, 27];

/** その日が「月度のはじめから何日目か」 */
function crewIdx_(d){
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  /* 16日より前なら、前の月の16日はじまりの月度です */
  const st = (day >= 16) ? new Date(y, m, 16) : new Date(y, m - 1, 16);
  return Math.round((new Date(y, m, day) - st) / 86400000);
}

/** その班が、その日 公休か */
function crewOff_(han, d){
  if (!han) return d.getDay() === 0;          /* だいすけくん＝日曜休み */
  const i = crewIdx_(d) - (han - 1);
  return KYU1.indexOf(i) !== -1;
}

/* ================================================================
 *  きょうの出勤を、その場で直す（ご指示・2026/11/30）
 *    「本日の出庫者は すぐ下かどっかに編集ボタンを添えて
 *      すぐ人数の修正、誰が休みか出勤かを すぐ切り替えられるように」
 *
 *  ★出番表は**写真から読んだもの**なので、1日ずれることがあります。
 *    ずれたままでは、走っている車の数も 名前も 合いません。
 *    だから、画面でその場で直せる形にします。
 *  ★直したものは台帳（shifts）に入り、**みんなの画面が同じになります**。
 *    棚がまだ無いときは、その機械の中だけに残します（止めません）。
 *    そのときは、画面に「この機械の中だけ」と出します（黙らないため）。
 * ================================================================ */
let shiftRows = [];        /* 台帳から読んだ、きょうのぶん */
let shiftOpen = false;     /* 直す欄を、開いているか */
let shiftLocalOnly = false; /* 台帳に入らず、この機械の中だけになったか */

/** その日を「2026-11-30」の形にします（台帳の日付と そろえるため） */
function shiftDay_(d){
  const dt = d || new Date();
  return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) +
         '-' + ('0' + dt.getDate()).slice(-2);
}
function shiftLocKey_(day){ return 'tn_shift_' + day; }
/** その機械の中に残したぶん（台帳が重いときでも、すぐ画面に出すため） */
function shiftLoc_(day){
  try {
    const v = localStorage.getItem(shiftLocKey_(day));
    const o = v ? JSON.parse(v) : null;
    return (o && typeof o === 'object') ? o : {};
  } catch (e) { return {}; }
}
function shiftLocSet_(day, map){
  try { localStorage.setItem(shiftLocKey_(day), JSON.stringify(map)); } catch (e) {}
}
/** 名前 → 出勤かどうか（直されたぶんだけ）。台帳のほうを後に重ねます */
function shiftMap_(d){
  const day = shiftDay_(d || new Date());
  const m = shiftLoc_(day);
  shiftRows.forEach(function (r){
    if (String(r.d) !== day) return;
    const nm = CREW_ALIAS[r.n] || r.n;      /* 前の名札（マーク）も拾います */
    m[nm] = !!r.onduty;
  });
  return m;
}

/** きょう出ている人（名前の並び）。直されていれば、そちらが勝ちます */
function crewToday(d){
  const dt = d || new Date();
  const fix = shiftMap_(dt);
  return CREW.filter(function (c){
    if (fix[c.n] != null) return !!fix[c.n];
    return !crewOff_(c.han, dt);
  }).map(function (c){ return c.n; });
}

/** きょうのぶんを、台帳から読みます（棚が無くても、黙って元のまま） */
async function loadShifts(){
  try {
    const { data, error } = await db.from('shifts')
      .select('d,n,onduty').eq('d', shiftDay_(new Date())).limit(40);
    if (error || !data) return;
    shiftRows = data;
    render();
  } catch (e) {}
}

/** 名前を押したとき。出勤と休みを入れ替えます */
async function shiftToggle_(n){
  if (!CREW.some(function (c){ return c.n === n; })) return;
  const dt = new Date(), day = shiftDay_(dt);
  const next = crewToday(dt).indexOf(n) === -1;   /* いま休みなら、出勤にします */
  /* ★先に、その機械の中へ。画面を待たせません */
  const m = shiftLoc_(day); m[n] = next; shiftLocSet_(day, m);
  const i = shiftRows.findIndex(function (r){ return r.n === n && String(r.d) === day; });
  if (i >= 0) shiftRows[i].onduty = next; else shiftRows.push({ d: day, n: n, onduty: next });
  render();
  /* つぎに台帳へ。入らなければ、この機械の中だけに残ります */
  try {
    const { error } = await db.from('shifts').upsert(
      { d: day, n: n, onduty: next,
        user_id: (ME.user && ME.user.id) || null,
        updated_at: new Date().toISOString() },
      { onConflict: 'd,n' });
    shiftLocalOnly = !!error;
  } catch (e) { shiftLocalOnly = true; }
  render();
}

/** 【勤務表どおりに戻す】。きょう直したぶんを、ぜんぶ取り消します */
async function shiftReset_(){
  const day = shiftDay_(new Date());
  try { localStorage.removeItem(shiftLocKey_(day)); } catch (e) {}
  shiftRows = shiftRows.filter(function (r){ return String(r.d) !== day; });
  shiftLocalOnly = false;
  render();
  try { await db.from('shifts').delete().eq('d', day); } catch (e) {}
}

// 名所の全景は縦横比を保ち、横長の画面では同じ写真の端で街並みをつなぎます。
function bnPlate_(area, sky){
  const src = driveScene_(area, sky).src;
  if (!area.landmark) return '<div class="bnplate plain" aria-hidden="true"><img src="' + esc(src) + '" alt=""></div>';
  return '<div class="bnplate" aria-hidden="true" style="--view:url(&quot;' + esc(src) +
    '&quot;)"><i></i><picture><source media="(min-width:600px)" srcset="' +
    esc(src.replace(/\.webp$/, '-wide.webp')) + '"><img src="' + esc(src) + '" alt=""></picture><i></i></div>';
}

// 時間帯の境目だけ絵を更新し、入力中のフォームと毎秒の時計をそのまま保ちます。
function refreshDriveSky_(){
  const svg = document.querySelector('.bncard .bnsvg');
  if (!svg) return;
  const sky = bnSky(new Date().getHours()), area = bnDriveArea_();
  const map = bnMapFrame_(area);
  const geoKey = area.landmark ? area.landmark.art : (map ? map.key : 'street');
  const where = document.getElementById('bnWhereName');
  if (where) where.textContent = bnWhere_(area);
  const foot = document.querySelector('.bnfoot');
  const state = bnPosState + (bnPosRough_() ? '-rough' : '-located');
  if (foot && foot.dataset.geo !== state) { foot.innerHTML = bnGeoControl_(); foot.dataset.geo = state; }
  if (svg.dataset.sky === sky.k && svg.dataset.geokey === geoKey && svg.dataset.weather === bnSceneWeather_(bnWx)) return;
  const oldPlate = svg.parentElement.querySelector('.bnplate');
  if (oldPlate) oldPlate.remove();
  svg.outerHTML = bnPlate_(area, sky) + bannerSvg(area, sky, bnWx);
  const caption = document.getElementById('bnSceneCaption');
  if (caption) caption.textContent = driveCaption_(area);
  const label = document.getElementById('bnSkyName');
  if (label) label.textContent = sky.n;
  bnDrawMap_(area);
}

// すべてのタイルがそろったときだけ地図に切り替え、失敗時は街並みを残します。
function bnDrawMap_(area){
  const layer = document.querySelector('.bnlocalmap');
  if (!layer) return;
  const m = bnMapFrame_(area || bnDriveArea_());
  if (!m || m.key !== layer.dataset.zone) return;
  const box = layer.ownerSVGElement.getBoundingClientRect();
  const w = Math.max(1, Math.ceil(box.width)), h = Math.max(1, Math.ceil(box.height));
  const frame = w + 'x' + h;
  if (layer.dataset.started === frame) return;
  layer.dataset.started = frame;
  const size = 256, tiles = [], left = m.x - w / 2, top = m.y - h / 2;
  const count = 2 ** m.z;
  for (let y = Math.floor(top / size); y <= Math.floor((top+h-1) / size); y++){
    for (let x = Math.floor(left / size); x <= Math.floor((left+w-1) / size); x++){
      const url = (m.japan ? 'https://cyberjapandata.gsi.go.jp/xyz/std/' : 'https://tile.openstreetmap.org/') +
        m.z + '/' + ((x % count + count) % count) + '/' + Math.max(0, Math.min(count - 1, y)) + '.png';
      const img = new Image();
      const loaded = new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; });
      img.src = url;
      tiles.push({ x:x * size - left, y:y * size - top, url, loaded });
    }
  }
  Promise.all(tiles.map(t => t.loaded)).then(function (){
    if (!layer.isConnected || layer.dataset.started !== frame) return;
    layer.innerHTML = '<g transform="translate(0,-20) scale(' + (320/w) + ',' + (150/h) + ')">' +
      tiles.map(t => '<image x="' + t.x + '" y="' + t.y + '" width="256" height="256" href="' +
      t.url + '" xlink:href="' + t.url + '"/>').join('') +
      '<circle cx="' + w/2 + '" cy="' + h/2 + '" r="6" fill="#145DCF" stroke="#fff" stroke-width="2"/></g>' +
      '<path d="M0 101H320V130H0Z" fill="#414852"/><path d="M0 102H320" stroke="#9E9C96" stroke-width="2"/>';
    const caption = document.getElementById('bnSceneCaption');
    if (caption) caption.innerHTML = '現在地付近の地図 · ' + (m.japan
      ? '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">出典：国土地理院</a>'
      : '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>');
  }).catch(function (){
    if (!layer.isConnected || layer.dataset.started !== frame) return;
    layer.replaceChildren();
    delete layer.dataset.started;
    const caption = document.getElementById('bnSceneCaption');
    if (caption) caption.textContent = '標準の街並み · 地図を読み込めません';
  });
}

if (typeof window !== 'undefined' && window.addEventListener) {
  let mapResizeTimer;
  window.addEventListener('online', function (){ bnDrawMap_(); });
  window.addEventListener('resize', function (){
    clearTimeout(mapResizeTimer);
    mapResizeTimer = setTimeout(function (){ bnDrawMap_(); }, 240);
  });
}
function bnGeoControl_(){
  return (bnPos && !bnPosRough_()
        ? ''
        : (bnPosState === 'asking'
            ? '<span class="bnnote">いまいる所を確かめています…</span>'
            : '<button class="mini" id="bnHere">いまいる所に合わせる</button>' +
              /* ★断られたまま黙ると「壊れている」と思わせます。
                   iPhone の Safari は、いちど断ると二度と聞いてこないので、
                   どこで戻せるかを、1行だけ添えます。 */
              (bnPosState === 'retry'
        ? '<span class="bnnote">現在地を取得できません。少し待って自動で再試行します。</span>'
        : bnPosState === 'ng'
                ? '<span class="bnnote">Safariの「ぁあ」→サイトの設定→位置情報 で許可できます</span>'
                : '')));
}

/** 一番上の絵（【記録】の先頭） */
function bannerCard(){
  const area = bnDriveArea_();
  const now = new Date();
  const sky = bnSky(now.getHours());
  const wx = bnWx;
  return '<div class="bncard">' +
    (window.TNCarSlot ? '<div id="tnRace"></div><div id="tnReward" class="tnEarned" role="status" hidden></div>' : bnPlate_(area, sky) + bannerSvg(area, sky, wx)) +
    /* ★車を押したときの ふきだしの置き場（ご指示・2026/11/29）。
         字は絵（SVG）の中に書くと 横に伸びて読みにくいので、
         普通の字として 絵の上に重ねます。 */

    /* ★場所と時刻は左、ふきだしは その右（ご指示・2026/12/04
         「赤で囲ってる、場所と時間には被らず、その右側にふきだしを」）。
       ★時刻は秒まで出し、1秒ごとに書きかえます（同じご指示）。 */
    '<div class="bnover">' +
      '<span class="bnwho">' +
        /* ★いつでも読み直せるようにします（ご指摘・2026/12/07
             「今里で見てるのに、しっかり正確な位置に合わせられてないまま」）。
           前は、場所が読めているときに 読み直す手が どこにもありませんでした。 */
        '<button class="bnwhere" id="bnHere2" type="button">' +
          '<span id="bnWhereName">' + esc(bnWhere_(area)) + '</span><i>🔄</i></button>' +
        '<span class="bnwhen"><span id="bnSkyName">' + esc(sky.n) + '</span>　<i id="bnClock">' +
          bnClockTxt_() + '</i></span>' +
      '</span>' +
      /* ★下に固定していた ふきだしを、ここへ移しました（同じご指示）。
           中身を作る係は そのままなので、出るものは変わりません。 */

    '</div>' +
    /* ★天気は、絵の中に最低限だけ（ご指示・2026/11/25
         「天気情報は、車のページと一緒にして 天気マークや、
           何分後に雨予報などの必要最低限だけを端的に表示させてください」）。
       出すのは「天気マーク・気温・いつ雨か」の3つだけです。
       最高／最低・湿度・前日比は、ここでは出しません。 */
    '<div class="bncaption" id="bnSceneCaption">' + esc(driveCaption_(area)) + '</div>' +
    '<div class="bnwx" aria-live="polite">' + bannerWeatherHTML() + '</div>' +
    /* ★きょうの出勤（ご指示・2026/11/24）。
         走っている車の数は、この人数と同じです。 */
    (function (){
      const w = crewToday();
      /* ★【設定】は、見出しの**右はし**に置きます（ご指示・2026/12/07
             「設定ボタンは、下ではなく、右側に移せないのですか？」）。
           下に置くと、そのぶん1行ぶん 高さを食っていました。
         ★字を【設定】にしたのは 2026/12/07 のご指示です。
           押せば、これまでどおり 出勤と休みを入れ替えられます。 */
      let o = '<div class="bncrew">' +
        '<div class="bncrewh">' +
          '<b>' + (w.length ? ('今日の出勤予定 ' + w.length + '人') : '今日の出勤予定はありません') + '</b>' +
          '<button class="bncrewb" id="crewEdit" type="button">' +
            (shiftOpen ? '閉じる' : '設定') + '</button>' +
        '</div>';
      /* ★名前は、その人の色で出します（ご指示・2026/12/07）。
           どの画面でも、同じ人は同じ色です（色の出どころは UCOL 1つ）。 */
      if (w.length) o += '<span>' + w.map(function (n){
        return '<b style="color:' + ucol(n) + '">' + esc(n) + '</b>';
      }).join('・') + '</span>';
      o += '<i>勤務表に基づく予定です。実際の勤務と異なる場合があります。</i>';
      if (shiftOpen) {
        o += '<div class="bncrewe">' +
          '<p>名前を押すと、出勤と休みが入れ替わります。</p>' +
          CREW.map(function (c){
            const on = w.indexOf(c.n) !== -1;
            return '<button class="crewt' + (on ? ' on' : '') + '" type="button" ' +
              'data-crewt="' + esc(c.n) + '"><b style="color:' + ucol(c.n) + '">' +
              esc(c.n) + '</b>' +
              '<i>' + (on ? '出勤' : '休み') + '</i></button>';
          }).join('') +
          '<p class="crewnt">' + (shiftLocalOnly
            ? 'この端末にのみ保存されています'
            : '変更は全員の画面に反映されます') + '</p>' +
          '<button class="bncrewr" id="crewReset" type="button">勤務表どおりに戻す</button>' +
          '</div>';
      }
      return o + '</div>';
    })() +
    /* ★いまの車（ご指示・2026/11/25「走る車は、トロフィー数に応じて
         グレードが高い車に変更していってください」）。
       つぎの車まで あと何個かも出します。 */
    /* ★「きょうの出来事：○○」の字は、出しません（ご指示・2026/11/30）。
         絵の中に出ているので、名前を書く必要がありませんでした。
         絵のほうは、これまでどおり出ます。 */
    /* ★「いまの車」の札は、やめました（ご指示・2026/12/07「いまの車とかはいらないです」）。
         段（Lv）は、上の帯に出ています。押せば【トロフィー】へ行けます。
       ★車そのものは、これまでどおり しるしの数で変わります（carGrade）。 */
    '<div class="bnfoot">' +
      /*
       * ★いまいる所が分からないときに、**地名を言い切らない**
       *   （ご指摘・2026/12/04「今里なのに、梅田と表示されてるのはおかしい」）。
       *   場所を読めていないのに、一番上の area（梅田）を出していました。
       */
      /* ★ざっくりしすぎた場所も「合わせています」と書きません（2026/12/06）。
             そのときは、もう一度 読み直せるボタンを出します。 */
      /* ★読めているときは、何も書きません（ご指示・2026/12/07
             「ひとつひとつの高さ幅を少なくして」）。
           場所の札そのものに名前が出ていて、🔄 で読み直せるので、
           「合わせています」の1行は、同じことを2度 言っていました。 */
      bnGeoControl_() +
      /* ★押せることが分からないと、だれも気づけません（1行だけ） */
      /* ★「※車はタップ長押しで摘めます」の注意書きは出しません
             （ご指示・2026/12/07）。つかめること自体は、そのままです。 */
      /* ★雨雲レーダーへのボタンも、外しました（ご指示・2026/11/25） */
    '</div>' +
  '</div>';
}

/* ================================================================
 *  上の帯の顔と、顔から出る字（ご指示・2026/12/07）
 *
 *  ★4人のうち1人を、でたらめに出します。10秒ごとに入れ替わります。
 *  ★字は、各自が決めた「顔から出る字」です（faces で変えられます）。
 *  ★動きを切っておられる方の画面では、入れ替えません（1人のまま）。
 *  ★時計と同じで、**1つの時計だけ**を動かします（画面を作り直しても
 *    立て直しません）。立て直すと、どんどん速くなります。
 * ================================================================ */
function hFaceStart_(){
  const m=document.getElementById("hFace");
  if(!m)return;
  if(!m.querySelector('.bubble'))sayPut_(m);
  const h=document.getElementById('hdr');
  if(h && !h._sizeWatch && typeof ResizeObserver==='function'){
    h._sizeWatch=new ResizeObserver(barPad_);
    h._sizeWatch.observe(h);
  }
}

function bnPosLoad(){
  try {
    const raw = localStorage.getItem(BN_POS_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      /* ★古い場所は、いまの場所として出しません（2026/12/06）。
             天気は大阪で変わらないので、位置だけは残します。 */
      if (o && Number.isFinite(o.la) && Number.isFinite(o.lo) && (Date.now() - (+o.at || 0)) < BN_POS_OLD) {
        bnPos = { la: o.la, lo: o.lo };
        bnPosAt = +o.at || 0;
        bnPosAcc = +o.acc || 0;
        bnPosState = 'cached';
      }
    }
  } catch (e) {}
}
function bnPosSave(){
  try { localStorage.setItem(BN_POS_KEY, JSON.stringify({ la: bnPos.la, lo: bnPos.lo, at: bnPosAt, acc: bnPosAcc })); } catch (e) {}
}
let bnWatchId = null, bnPermissionOK = false;
let bnRetryAt = 0, bnRetryDelay = 30000;
function bnResetRetry_(){
  bnRetryAt = 0;
  bnRetryDelay = 30000;
}
function bnWaitForFix_(){
  bnPosState = 'retry';
  bnRetryAt = Date.now() + bnRetryDelay;
  bnRetryDelay = Math.min(bnRetryDelay * 2, 300000);
}
function bnAcceptPos_(p){
  const old = bnPos, wasRough = bnPosRough_();
  const la = p.coords.latitude, lo = p.coords.longitude;
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
  bnPos = { la, lo };
  bnPosAt = Number(p.timestamp) || Date.now();
  bnPosAcc = +p.coords.accuracy || 0;
  bnResetRetry_(); bnPosState = 'ok';
  bnPermissionOK = true;
  const moved = !old || bnDistance_(la, lo, old) >= 100;
  if (moved || wasRough) bnPosSave();
  if (tab === 'in') refreshDriveSky_();
}
function bnSyncWatch_(){
  const geo = typeof navigator !== 'undefined' && navigator.geolocation;
  const active = geo && tab === 'in' && !document.hidden && bnPermissionOK;
  if (!active && bnWatchId != null) { geo?.clearWatch(bnWatchId); bnWatchId = null; }
  if (!active || bnWatchId != null || typeof geo.watchPosition !== 'function') return;
  bnWatchId = geo.watchPosition(bnAcceptPos_, function (error){
    if (error.code !== 1) return;
    bnResetRetry_(); bnPermissionOK = false; bnPosState = 'ng'; bnPos = null;
    try { localStorage.removeItem(BN_POS_KEY); } catch (e) {}
    bnSyncWatch_(); refreshDriveSky_();
  }, { enableHighAccuracy:true, maximumAge:10000, timeout:20000 });
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', bnSyncWatch_);
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', function (){
  if (bnWatchId != null) navigator.geolocation.clearWatch(bnWatchId);
  bnWatchId = null;
});
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pageshow', bnSyncWatch_);

/*
 * ★開いた場所に、自動で合わせます（ご指示・2026/12/04
 *   「きちんと、各自が開いた場所に連動した地点での情報に
 *     自動で合わせるようにしてください」）。
 *
 *   これまでは「すでに許してくださっているときだけ黙って読む」形でした。
 *   そのため、許す前は ずっと大阪のまん中（梅田）のままで、
 *   今里で開いても「梅田」と出ていました。
 * ★断られたときは、**地名を言い切りません**。
 *   近くの名前を勝手に出すほうが、何も出さないより ずっと悪いためです。
 * ★10分たったら読み直します（走っているあいだに場所が変わるため）。
 */
function bnAsk(force){
  try {
    if (!navigator.geolocation) { bnPosState = 'ng'; return; }
    if (bnPosState === 'asking' || (!force && bnPosState === 'ng')) return;
    const retry = !force && bnPosState === 'retry';
    if (retry) {
      if (document.hidden || tab !== 'in' || Date.now() < bnRetryAt) return;
      // 二重の権限確認を防ぐ。許可状態の取得待ちにも間隔を置く。
      bnRetryAt = Date.now() + bnRetryDelay;
    }
    const go = function (){
      if (bnPosState === 'asking' || (!force && bnPosState === 'ng')) return;
      if (retry && (document.hidden || tab !== 'in' || bnPosState !== 'retry')) return;
      bnPosState = 'asking';
      if (tab === 'in') refreshDriveSky_();
      navigator.geolocation.getCurrentPosition(function (p){
        bnAcceptPos_(p);
        bnSyncWatch_();
        if (tab === 'in') bnDrawMap_();
        bnTick(true);
      }, function (error){
        if (bnPosState === 'ng') return;
        if (error.code === 2 || error.code === 3) {
          // 初回の測位不能・時間切れだけを再試行。拒否後は手動操作を待つ。
          bnWaitForFix_();
        } else {
          bnResetRetry_();
          bnPosState = 'ng';
        }
        if (error.code === 1) {
          bnPermissionOK = false; bnPos = null;
          try { localStorage.removeItem(BN_POS_KEY); } catch (e) {}
          bnSyncWatch_();
        }
        if (tab === 'in') refreshDriveSky_();
      /* ★ちゃんと読みます（2026/12/06）。
             粗い読み方だと、インターネットの出口から当てた場所
             （梅田あたり）が返ってきて、今里にいるのに梅田と出ます。
             前に読んだものを使いまわすのも、1分までにします。 */
      }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
    };
    if (force) { go(); return; }
    /* すでに許してくださっていれば、黙って読みます */
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (st){
        if (st && st.state === 'granted') { go(); return; }
        if (st && st.state === 'denied') {
          bnResetRetry_(); bnPosState = 'ng'; bnPermissionOK = false; bnPos = null;
          bnSyncWatch_(); if (tab === 'in') refreshDriveSky_(); return;
        }
        // 権限を再度求める状態なら自動で問い直さない。
        if (retry) {
          if (bnPosState === 'retry') {
            bnResetRetry_(); bnPosState = 'ng';
            if (tab === 'in') refreshDriveSky_();
          }
          return;
        }
        bnAskOnce_(go);
      }).catch(function (){ if (retry) go(); else bnAskOnce_(go); });
      return;
    }
    if (retry) go(); else bnAskOnce_(go);
  } catch (e) {}
}
/* ★聞くのは「1回の開きにつき1回」まで（2026/12/06）。
     前は「その機械で1回だけ」でした。はじめに出た問いを
     うっかり閉じてしまうと、**二度と聞かないまま**になり、
     場所がずっと読めませんでした。
     それでも、1回の開きで何度も問わないことは変わりません。 */
function bnAskOnce_(go){
  try {
    if (sessionStorage.getItem(BN_ASK_KEY) === '1') return;
    sessionStorage.setItem(BN_ASK_KEY, '1');
  } catch (e) {}
  go();
}
/* 古くなっていたら、読み直します（10分ごと） */
function bnPosFresh_(){
  if (document.hidden || tab !== 'in' || bnPosState === 'ng') return;
  if (bnPosState === 'asking') return;
  if (bnPosState === 'retry') { if (Date.now() >= bnRetryAt) bnAsk(false); return; }
  if (bnPosAt && (Date.now() - bnPosAt) < BN_POS_FRESH) return;
  bnAsk(false);
}

function bannerWeatherHTML(){
  const wx = bnWx;
  const available = wx && wx.temp != null && recentWeather(wx.observedAt);
  const time = available ? new Date(wx.observedAt + 9 * 3600000).toISOString().slice(11, 16) : '';
  const status = bnWxState === 'loading' ? '気温を取得中…' : '気温を取得できません';
  const label = available ? (wx.source + ' · ' + time + (bnWxState === 'error' ? '（前回）' : '')) : status;
  const icon = wx && wx.code != null ? wcIcon(wx.code).e : '';
  const rain = wx && bnRainLine_(wx).replace('直近の予報では降水確率30%未満','降水確率 30%未満');
  const more = rain && wx.rainHours && wx.rainHours.length;
  return '<div class="wxNow">' + (icon ? '<span class="bnic" aria-hidden="true">' + icon + '</span>' : '') +
    (available ? '<strong class="bnbig">' + Math.round(wx.temp) + '℃</strong>' : '') +
    '<small>' + esc(label) + '</small></div>' +
    (rain ? '<span class="wxForecast">' + esc(rain) + '</span>' : '') +
    (more ? '<button class="wxMore" type="button" data-rain="1">詳しく<span aria-hidden="true"> ›</span></button>' : '') +
    (bnWxState === 'error' ? '<button class="mini" type="button" data-wx-retry>再取得</button>' : '');
}
function refreshBannerWeather(){
  window.TNSnow?.weather(bnWx, bnWxState);
  const row = document.querySelector('.bncard .bnwx');
  if (row) row.innerHTML = bannerWeatherHTML();
}
async function bnTick(force){
  const local = bnPos && !bnPosRough_();
  const pos = local ? bnPos : BN_OSAKA;
  const key = pos.la.toFixed(2) + ',' + pos.lo.toFixed(2);
  if (bnWxPending === key) return;
  if (!force && key === bnWxKey && Date.now() - bnWxAt < (bnWxState === 'error' ? 60000 : 15 * 60000)) return;
  if (key !== bnWxKey) bnWx = null;
  const id = ++bnWxRequest;
  bnWxPending = bnWxKey = key;
  bnWxState = 'loading';
  refreshBannerWeather();
  let result = await bnLoadWx(pos.la, pos.lo);
  if (id !== bnWxRequest) return;
  if (result && result.temp != null) {
    result.source = local ? '現在地周辺の推定気温' : '大阪市の推定気温';
  } else if (Math.hypot((pos.la - 34.6817) * 111, (pos.lo - 135.5183) * 91) <= 35) {
    const station = await loadAmd();
    if (id !== bnWxRequest) return;
    if (station && station.ok) result = Object.assign({}, result || {}, station, {source:'大阪・気象台の観測値'});
  }
  bnWxPending = '';
  bnWxAt = Date.now();
  bnWxState = result && result.temp != null ? 'ready' : 'error';
  if (bnWxState === 'ready' || !bnWx || !recentWeather(bnWx.observedAt)) bnWx = result;
  refreshBannerWeather();
  if (tab === 'in') refreshDriveSky_();
}

/* 一覧の取得件数や共有フィルターにかかわらず、選択した本人の営業日だけを集計。 */
let shiftFareRequest = null;
async function readShiftFare_(owner, date){
  // Use the same fully loaded ledger as the list and charts, including records outside the current filters.
  if(!lastRideLoad)throw new Error('乗務記録を取得できません');
  const result={sum:0,known:0,missing:0};
  for(const ride of records){
    if(ride.user_id!==owner || ride.date!==date || isLeave_(ride))continue;
    if(isUnk(ride.fare)||!Number.isFinite(Number(ride.fare))){result.missing++;continue;}
    result.known++;
    result.sum+=Number(ride.fare);
  }
  return result;
}
function shiftFareParts_({sum, known, missing}){
  if (!known && !missing) return ['乗車記録なし'];
  if (!known) return ['合計未確定', '（運賃未入力 ' + missing + '本）'];
  return [yen(sum), '（運賃入力済み ' + known + '本' + (missing ? '・' : '）'),
    ...(missing ? ['未入力 ' + missing + '本）'] : [])];
}
function showShiftFare_(out, date, parts){
  const chunks = [fmtD(date) + '営業分・', '自分の記録済み運賃　', ...parts];
  out.replaceChildren(...chunks.map(function (text){
    const phrase = document.createElement('span');
    phrase.className = 'wrap-unit';
    phrase.textContent = text;
    return phrase;
  }));
}
async function refreshShiftFare_(){
  const out = document.getElementById('shiftFareSummary');
  const date = document.getElementById('f_date')?.value;
  const owner = ME?.user?.id;
  if (!out || !owner) return;
  if (!date){ shiftFareRequest = null; out.textContent = '自分の記録済み運賃　営業日を選んでください。'; return; }
  if (shiftFareRequest?.owner === owner && shiftFareRequest.date === date && shiftFareRequest.source === records){
    showShiftFare_(out, date, shiftFareRequest.parts);
    return;
  }
  const request = {owner, date, source:records, parts:['集計中…']};
  shiftFareRequest = request;
  showShiftFare_(out, date, request.parts);
  try {
    request.parts = shiftFareParts_(await readShiftFare_(owner, date));
  } catch (error) {
    request.parts = ['取得できませんでした'];
  }
  if (request !== shiftFareRequest) return;
  const current = document.getElementById('shiftFareSummary');
  if (current) showShiftFare_(current, date, request.parts);
  if (request.parts[0] === '取得できませんでした') shiftFareRequest = null;
}

function placeSuggestionHTML_(place){
  const sug = placeAskOk[place] ? '' : placeSuggest(place);
  return sug ? `<div class="psug">登録名が近い乗り場があります。<b>${esc(sug)}</b> と同じ場所ですか？
    <button class="chip on" type="button" data-psug="${esc(sug)}">${esc(sug)} にする</button>
    <button class="chip" type="button" data-pkeep="1">入力した名前を使う</button></div>` : '';
}

function wireRideDraft_(){
  const place = document.getElementById('f_place');
  if (!place) return;
  const field = place.closest('.f');
  const hint = field.querySelector('#placeSuggestion');
  let lastPlace = place.value.trim();
  const updatePlace = function (){
    const current = place.value.trim();
    if (current === lastPlace) return;
    lastPlace = current;
    hint.innerHTML = placeSuggestionHTML_(current);
    const link = field.querySelector('#f_map'), newPlace = field.querySelector('#newPlaceInfo');
    link.href = current ? mapUrl(current) : '#';
    link.hidden = !current;
    link.textContent = current ? '📍' + current : '';
    newPlace.hidden = !(current && !placeKnown(current));
    field.querySelectorAll('[data-set="place"]').forEach(chip => chip.classList.toggle('on', chip.dataset.val === current));
  };
  for (const key of ['date','place','dep','fare','wait','method','note']) {
    const input = document.getElementById('f_' + key);
    if (!input) continue;
    input.addEventListener('input', e => { if (!e.isComposing) grab(); });
    input.addEventListener('compositionend', grab);
    input.addEventListener('change', grab);
  }
  place.addEventListener('change', updatePlace);
  place.addEventListener('blur', updatePlace);
  hint.onclick = function (event){
    const choice = event.target.closest('[data-psug],[data-pkeep]');
    if (!choice) return;
    if (choice.dataset.psug) place.value = choice.dataset.psug;
    else placeAskOk[place.value.trim()] = true;
    grab();
    lastPlace = null;
    updatePlace();
    place.focus({preventScroll:true});
  };
}
function paneInNew(){
  const f = form, pl = myPlaces();
  const chip = (v,cur,fld,suf='') => `<button class="chip ${String(cur)===String(v)?'on':''}" data-set="${fld}" data-val="${v}">${v}${suf}</button>`;
  return `
  <div class="card">
    <!-- ★見出しは「乗車データ」（ご指示・2026/11/12）。
         前は所要時間を出していましたが、消すようご指示をいただきました。 -->
    <h2>新規の記録</h2>
    <p class="note">乗車場所と発車時間を入力してください。運賃や待ち時間が不明な場合は、空欄で保存できます。</p>
    <div class="grid">
      <div class="f w2 fdate"><label for="f_date">営業日</label>
        <input type="date" id="f_date" value="${esc(f.date || today())}"></div>
      <div class="f w2"><label for="f_place">乗車場所<em class="req">＊必須</em></label>
        <input class="ja" id="f_place" list="pls" placeholder="新地7" value="${esc(f.place || '')}">
        <datalist id="pls">${pl.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
        <div id="placeSuggestion">${placeSuggestionHTML_(f.place)}</div>
        <div class="chips">${pl.map(p => `<button class="chip ${f.place===p?'on':''}" data-set="place" data-val="${esc(p)}">${esc(p)}</button>`).join('')}</div>
        <div class="chips">
          <a class="chip" id="f_map"${f.place ? '' : ' hidden'}
             href="${f.place ? esc(mapUrl(f.place)) : '#'}" target="_blank" rel="noopener noreferrer">📍${esc(f.place || '')}</a>
          <button class="chip rst" data-clr="place">リセット</button>
        </div>
        <div class="pnew" id="newPlaceInfo"${f.place && !placeKnown(f.place) ? '' : ' hidden'}>
          はじめての乗り場です。📍の付いた乗り場名を押して、位置をご確認ください。</div>
      </div>
      <div class="f w2"><label for="f_dep">発車時間<em class="req">＊必須</em></label>
        <input id="f_dep" inputmode="numeric" placeholder="0330" value="${esc(f.dep || '')}">
        <!-- ★時と分を、押すだけで入れられるようにします（ご指示・2026/11/12）。
               走りながら打つので、字を打たせない形にします。 -->
        <div class="chips deps">${DEP_H.map(h =>
          `<button class="chip ${depPart(f.dep).h===h?'on':''}" data-dh="${h}">${h}</button>`).join('')}</div>
        <div class="chips deps">${DEP_M.map(m =>
          `<button class="chip ${depPart(f.dep).m===m?'on':''}" data-dm="${m}">${m}</button>`).join('')}</div>
        <div class="chips"><button class="chip rst" data-clr="dep">リセット</button></div>
        <div class="hint" id="depHint"></div></div>
      <div class="f w2"><label for="f_fare">乗車金額（円）</label>
        <input id="f_fare" inputmode="numeric" placeholder="1500" value="${esc(f.fare ?? '')}">
        <!-- ★よく出る金額は、押すだけで入れられるようにします
               （ご指示・2026/11/12）。これより大きい額は、打ち込みます。 -->
        <!-- ★数字を足していく形にします（ご指示・2026/11/13）
               「1、2、3、4、5、6、7、8、9／0、00、000、0000、00000
                 という形で、数値追加できる形にしてください」
               押すたびに、うしろに足されます。打ち込むより速いためです。 -->
        <!-- ★「0」1つだけは、1段目のおしりに入れます（ご指示・2026/11/16
               「乗車金額タブも 0がら1個だけのやつは1行目にしてください」）。
             待ち時間の並びと同じ 1〜9＋0 になり、押す場所を覚え直さずに済みます。
             2段目は 00・000・0000 の3つだけです。 -->
        <div class="chips fares w10">${FARE_KEYS.map(v =>
          `<button class="chip" data-fa="${v}">${v}</button>`).join('')}<button
          class="chip" data-fa="0">0</button></div>
        <div class="chips fares z0">${FARE_ZEROS.slice(1).map(v =>
          `<button class="chip" data-fa="${v}">${v}</button>`).join('')}</div>
        <div class="chips fares z">
          <button class="chip" data-fa="BS">←1つ消す</button>
          <button class="chip rst" data-clr="fare">リセット</button></div></div>

      <!-- ★欄の名前は、記録用スプレッドシートと同じ言い方にそろえます
             （ご指示・2026/11/12）。書き方がゆれると、同じものを
             別のものだと思わせてしまいます。
             営業曜日／乗車場所／発車時間／乗車金額／待ち時間／
             乗車種類／そのほか
             （LINEに書く順と同じ・ご指示 2026/11/12） -->
      <!-- ★乗車時間の欄は、なくしました（ご指示・2026/11/12）
             「乗車時間は入力として不要ですし、その後の記録としての
               待ち時間－発車時間で、自動で割り出せるじゃないですか」
             次の1本の「つけ待ちを始めた時刻」までが、この1本にかけた
             時間になるので、こちらで自動で出します。
             その夜の最後の1本だけは、次が無いので「不明」です。 -->
      <datalist id="mins">${MIN_ALL.map(v => `<option value="${v}">`).join('')}</datalist>
      <div class="f w2"><label for="f_wait">待ち時間（分）</label>
        <input id="f_wait" inputmode="numeric" list="mins" placeholder="15" value="${esc(f.wait ?? '')}">
        <!-- ★待ち時間も、数字を足していく形にします（ご指示・2026/11/13）
               「待ち時間のタブも 1、2、3、4、5、6、7、8、9、0 にしてください」 -->
        <!-- ★「0」は1段目の おしりに入れます（ご指示・2026/11/14
               「待ち時間の0のタブは1列目に収められませんか？」）。
             1、2、…、9、0 の並びで、1段に10個。
             2段目は【←1つ消す】と【リセット】の2つだけになります。 -->
        <div class="chips fares w10">${FARE_KEYS.map(v =>
          `<button class="chip" data-wa="${v}">${v}</button>`).join('')}<button
          class="chip" data-wa="0">0</button></div>
        <div class="chips fares z">
          <button class="chip" data-wa="BS">←1つ消す</button>
          <button class="chip rst" data-clr="wait">リセット</button></div></div>

      <!-- ★記録用スプレッドシートの「種」と「他」に合わせた欄（2026/10/26 追加） -->
      <div class="f w2"><label for="f_method">乗車種類</label>
        <input class="ja" id="f_method" list="mts" placeholder="GO" value="${esc(f.method || '')}">
        <datalist id="mts">${METHODS.map(m => `<option value="${esc(m)}">`).join('')}</datalist>
        <div class="chips">${METHOD_CHIPS.map(m => chip(m, f.method, 'method')).join('')}
          <button class="chip rst" data-clr="method">リセット</button></div>
      </div>
      <div class="f w2"><label for="f_note">そのほか</label>
        <input class="ja" id="f_note" placeholder="行先：新金岡駅（堺市）" value="${esc(f.note || '')}">
        <div class="chips">${NOTE_CHIPS.map(n => chip(n, f.note, 'note')).join('')}
          <button class="chip rst" data-clr="note">リセット</button></div></div>
    </div>
    <div class="actions">
      <!-- ★右下の固定ボタンと、同じ言い方にそろえます（ご指示・2026/11/16
             「記録するも きろく／粛清完了 に合わせてください」） -->
      <button class="btn" id="add" aria-label="${editId ? '変更を保存' : '乗務記録を保存'}">${editId ? '変更を保存'
        : '<span class="lab"><span class="k">粛清<i>きろく</i></span>完了</span>'}</button>
      ${editId ? `<button class="btn ghost" id="cancel">編集を取り消す</button>` : ''}
      ${msgHTML('msg')}
    </div>
  </div>

  `;
}

/* ------------------------------------------------------------
 *  記録の表（ご指示・2026/11/16「直近の記録は非表示にしてください」）
 *
 *  ★前は「直近の記録」という別の欄にしていました。
 *    その欄の中に、乗り場選び・探す欄・絞り込みが もう一組あり、
 *    すぐ上の「過去の記録」と まったく同じものが2つ並んでいました。
 *  ★欄をなくして、表だけを「過去の記録」の中に置きます。
 *    操作は1か所になり、記録を直す・消すは そのまま使えます。
 * ---------------------------------------------------------- */
function paneInRecent(){
  const L = tableSort(tblFilter(visible()));
  if (!visible().length) return '<div class="empty">' + (records.length
    ? '現在の表示条件に該当する乗務記録はありません。期間や乗り場を変えて確認できます。'
    : '表示できる乗務記録はまだありません。新規の記録から登録できます。') + '</div>';
  if (!L.length) return tableHTML([]) + '<div class="empty">表の検索条件に一致する記録はありません。検索条件を変更してください。</div>';
  return tableHTML(L.slice(0, 10));
}
/* ------------------------------------------------------------
 *  しぼり込みの操作（まーく様のご指示・2026/11/12）
 *    「各乗り場だけをピンポイントで絞る機能」
 *    「1ヶ月おきのレポート機能(期間設定も自由変更可能)」
 *
 *  ★走りながら片手で触るので、**押す回数を増やしません**。
 *    乗り場も期間も、1回タップで選べる形（プルダウン）にします。
 *  ★絞っているときは、赤い「絞り込みを解除」を必ず出します。
 *    絞ったまま忘れると、数字をまるごと読みちがえます。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  乗り場の大きな分け方（記録用スプレッドシートのタブと同じ）
 *    関空／ﾊﾞﾗｼ／北7／北4／北他／ﾐﾅﾐ／ほか
 *  （まーく様のご指示・2026/11/12）
 *
 *  ★名前の書き方がゆれていると、同じ所が2つに分かれて、
 *    どちらの数字も当てになりません。
 *    いちど決めた書き方（最初に入れたもの）に、そろえて出します。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  乗り場を、記録用スプレッドシートのタブと同じに振り分ける
 *
 *  ★まーく様のご指摘（2026/11/13）
 *    「え、他エリア、めちゃくちゃ過ぎますよ。
 *      北と南とで、まったく振り分けできてません」
 *    「もっとスプシのタブを参照してください」
 *
 *  ★これまでは、こちらで思いついた言葉だけで分けていました。
 *    スプレッドシート側（001-Code.gs の categoryOf_）が持っている
 *    本物の表を、そのまま写しました。これで タブと同じ中身になります。
 *  ★表を直すときは、スプレッドシート側と ここの両方を直します。
 *    片方だけ直すと、スプシと台帳で 中身が食い違います。
 * ---------------------------------------------------------- */
/* 北の乗り場のことば（スプシの NORTH_WORDS と同じ） */
const NORTH_WORDS = ["堂山","東通り","阪急東","神山町","中崎町","茶屋町","角田町","小松原",
"大深町","芝田","西天満","老松通り","兎野町","兎我野町","マネプラ","ガチマネプラ","乗場マネプラ",
"西中","お初","江坂","梅田","大阪駅","東梅田","西梅田","北新地","中津","豊崎","福島","野田",
"中之島","淀屋橋","肥後橋","渡辺橋","大江橋","南森町","大阪天満宮","天満","扇町","天神橋筋",
"堂島","曽根崎","太融寺","桜橋","堂島大橋","水晶橋","鉾流橋","堀川","ライオン橋","難波橋",
"キタ","スエヒロ","アナクラ","ANAクラ","リッツカールトン","コンラッド","ヒルトン","インターコンチネンタル",
"マルビル","グランヴィア","広芝町","天六","天神橋筋六丁目","中崎","梅田","茶屋町","古川橋","菅原町","樋之口町"];
/* 南の乗り場のことば（スプシの SOUTH_WORDS と同じ） */
const SOUTH_WORDS = ["千日前","裏なんば","座裏","アメ村","アメリカ村","心斎橋筋","御堂筋",
"西心斎橋","東心斎橋","南船場","黒門","千代崎","大正","心斎橋","難波","なんば","道頓堀",
"日本橋","近鉄日本橋","長堀橋","四ツ橋","大国町","桜川","恵美須町","今宮戎","湊町","芦原橋",
"宗右衛門","周防","ヨーロッパ","久左衛門","九郎右衛門","八幡筋","三津寺","三ツ寺","戎橋",
"ひっかけ橋","日本一","相合橋","太左衛門橋","大黒橋","高島屋","マルイ","なんばパークス",
"スイスホテル","センタラグランド","クロスホテル","鰻谷","清水","三休橋","長堀","汐見橋",
"ミナミ","ﾐﾅﾐ","みなみ","センタラ","夕陽丘","八幡","新橋","大丸","宗右衛門町","三津寺町","三津寺筋","笠屋町","玉屋町","畳屋町","島之内","東心斎橋","西賑町","元町","難波中","難波千日前","湊町リバープレイス","OCAT","なんばCITY"];
/** 全角を半角に、全角の空白を 普通の空白に（スプシの toHalf_ と同じ） */
function toHalfW(s){
  return String(s == null ? '' : s)
    .replace(/[Ａ-Ｚａ-ｚ０-９！-～]/g, function (c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/　/g, ' ')
    .trim();
}
/** 「〜通」で終わる言い方も、同じ所として見ます（スプシの matchWord_ と同じ） */
function matchWord(p, list){
  const t = String(p).replace(/(通|とおり|どおり|とうり|どうり)$/, '');
  for (let i = 0; i < list.length; i++) if (t.indexOf(list[i]) !== -1) return true;
  return false;
}

/* 大きな分け方の並び（記録用スプレッドシートのタブと同じ順） */
/* 中カテゴリー（これまでの大カテゴリー）。エリアが近い順に並べます */
const CAT_ORDER = ['北7', '北4', '北他', 'ﾐﾅﾐ', '関空', 'ﾊﾞﾗｼ', 'ほか'];

/* ★大カテゴリー（ご指示・2026/11/12）
     「大カテゴリーが 北、南、他 として
       今まで大カテゴリーを中カテゴリーとしてください
       関空やバラシも、他扱いとします」 */
const BIG_CATS = [
  { k: '北', subs: ['北7', '北4', '北他'] },
  { k: '南', subs: ['ﾐﾅﾐ'] },
  { k: '他', subs: ['関空', 'ﾊﾞﾗｼ', 'ほか'] }
];
const BIG_ORDER = BIG_CATS.map(b => b.k);
/** 中カテゴリーから、大カテゴリーを引きます */
function bigOf(sub){
  for (let i = 0; i < BIG_CATS.length; i++) if (BIG_CATS[i].subs.indexOf(sub) !== -1) return BIG_CATS[i].k;
  return '他';
}
/** その記録の大カテゴリー */
function recBig(r){ return bigOf(recCat(r)); }

/*
 * ★「関空」と「ﾊﾞﾗｼ」は、乗り場の名前ではなく
 *   「他」の欄に そう書いてあるかどうかで決めます
 *   （まーく様のご指示・2026/11/12
 * 実績の区分は全画面で統一。インテックスは乗車地点だけを見てバラシに含める。
 */
function isCrewPickup_(r){
  return typeof window.TNCalendar?.category === 'function'
    ? window.TNCalendar.category(r) === 'barashi'
    : /バラシ|ばらし|インテックス|intex/i.test(String(r?.place || '').normalize('NFKC')) ||
      /バラシ|ばらし/.test(String(r?.note || '').normalize('NFKC'));
}
function normalDemand_(rows){ return window.TNCalendar?.regular?.(rows) || []; }
function recCat(r){
  if (isCrewPickup_(r)) return 'ﾊﾞﾗｼ';
  const no = String((r && r.note) || '');
  if (/関空|関西空港/.test(no)) return '関空';
  return placeCat((r && r.place) || '');
}
/**
 * 乗り場の名前だけで決まる分け方。
 * ★スプレッドシートの categoryOf_ と、1行ずつ同じにしてあります。
 */
function placeCat(p){
  const v = toHalfW(p);
  if (/新地\s*7(?!\d)/.test(v) || /北\s*7(?!\d)/.test(v) || /^7$/.test(v)) return '北7';
  if (/新地\s*4(?!\d)/.test(v) || /北\s*4(?!\d)/.test(v) || /^4$/.test(v)) return '北4';
  if (v.indexOf('ドン') !== -1 || v.indexOf('ドンキ') !== -1) return 'ﾐﾅﾐ';
  if (matchWord(v, SOUTH_WORDS)) return 'ﾐﾅﾐ';
  if (v.indexOf('新地') !== -1 || matchWord(v, NORTH_WORDS)) return '北他';
  return 'ほか';
}

/* ------------------------------------------------------------
 *  乗り場の「だいたいの場所」（地図にピンを打つため）
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「マップに対して、ピンを打って 時間帯、金額別に
 *      例えば、20時台の￥3,000以上 という形で該当する場所にピンを打って、
 *      視覚化しやすい形のページを作って欲しいです」
 *
 *  ★ここに書いてあるのは「そのあたり」の緯度・経度です。
 *    1件ごとの正確な場所ではありません。画面にも、そう書いています。
 *    分からない名前には、ピンを**打ちません**。
 *    あてずっぽうの場所に打つほうが、何も出さないより ずっと悪いためです。
 *  ★お金はかかりません。住所を調べにいく先（有料の地図）は使っていません。
 *    地図そのものは OpenStreetMap（無料・鍵なし）です。
 * ---------------------------------------------------------- */
const PLACE_GEO = [
  /* 北（キタ） */
  ['北新地',[34.6966,135.4958]], ['新地',[34.6966,135.4958]],
  ['梅田',[34.7025,135.4959]], ['大阪駅',[34.7025,135.4959]],
  ['西梅田',[34.7008,135.4930]], ['東梅田',[34.7017,135.5005]],
  ['茶屋町',[34.7078,135.4995]], ['堂山',[34.7045,135.5010]],
  ['中崎町',[34.7090,135.5050]], ['中崎',[34.7090,135.5050]],
  ['曽根崎',[34.7008,135.5008]], ['太融寺',[34.7055,135.5035]],
  ['兎我野町',[34.7036,135.5055]], ['兎野町',[34.7036,135.5055]],
  ['東通り',[34.7042,135.5040]], ['角田町',[34.7035,135.4995]],
  ['堂島',[34.6950,135.4935]], ['桜橋',[34.6975,135.4955]],
  ['マルビル',[34.7000,135.4945]], ['グランヴィア',[34.7020,135.4985]],
  ['ヒルトン',[34.7005,135.4938]], ['リッツカールトン',[34.6995,135.4915]],
  ['インターコンチネンタル',[34.7060,135.4930]], ['コンラッド',[34.6928,135.4930]],
  ['阪急東',[34.7055,135.5000]], ['芝田',[34.7060,135.4975]],
  ['中津',[34.7125,135.4940]], ['豊崎',[34.7085,135.4985]],
  ['福島',[34.6950,135.4855]], ['野田',[34.6930,135.4700]],
  ['中之島',[34.6930,135.4950]], ['淀屋橋',[34.6925,135.5012]],
  ['肥後橋',[34.6907,135.4950]], ['渡辺橋',[34.6935,135.4960]],
  ['大江橋',[34.6945,135.5000]], ['水晶橋',[34.6940,135.5020]],
  ['南森町',[34.6980,135.5105]], ['大阪天満宮',[34.6968,135.5120]],
  ['天神橋筋六丁目',[34.7117,135.5118]], ['天六',[34.7117,135.5118]],
  ['天満',[34.7050,135.5125]], ['扇町',[34.7060,135.5095]],
  ['天神橋筋',[34.7000,135.5115]], ['西天満',[34.6975,135.5050]],
  ['老松通り',[34.6975,135.5035]], ['西中',[34.6985,135.4985]],
  ['お初',[34.6998,135.4990]], ['大深町',[34.7050,135.4930]],
  ['キタ',[34.7010,135.4980]],
  /* 南（ミナミ） */
  ['難波',[34.6657,135.5010]], ['なんば',[34.6657,135.5010]],
  ['道頓堀',[34.6687,135.5013]], ['戎橋',[34.6687,135.5010]],
  ['ひっかけ橋',[34.6687,135.5010]], ['宗右衛門',[34.6692,135.5025]],
  ['心斎橋',[34.6745,135.5010]], ['西心斎橋',[34.6730,135.4990]],
  ['東心斎橋',[34.6735,135.5035]], ['アメリカ村',[34.6723,135.4983]],
  ['アメ村',[34.6723,135.4983]], ['三津寺',[34.6700,135.5005]],
  ['千日前',[34.6660,135.5035]], ['黒門',[34.6650,135.5065]],
  ['日本橋',[34.6630,135.5063]], ['長堀橋',[34.6755,135.5070]],
  ['四ツ橋',[34.6730,135.4960]], ['南船場',[34.6780,135.5020]],
  ['島之内',[34.6710,135.5040]], ['鰻谷',[34.6730,135.5020]],
  ['大国町',[34.6520,135.4960]], ['桜川',[34.6660,135.4880]],
  ['恵美須町',[34.6520,135.5060]], ['今宮戎',[34.6540,135.5020]],
  ['湊町',[34.6665,135.4950]], ['OCAT',[34.6665,135.4950]],
  ['高島屋',[34.6650,135.5010]], ['なんばパークス',[34.6610,135.5020]],
  ['なんばCITY',[34.6640,135.5020]], ['大丸',[34.6735,135.5005]],
  ['スイスホテル',[34.6640,135.5020]], ['センタラ',[34.6650,135.5045]],
  ['クロスホテル',[34.6710,135.5015]], ['大正',[34.6690,135.4800]],
  ['芦原橋',[34.6600,135.4830]], ['汐見橋',[34.6700,135.4900]],
  ['夕陽丘',[34.6560,135.5130]], ['ミナミ',[34.6680,135.5020]],
  /* そのほか、よく出る所 */
  ['京橋',[34.6966,135.5340]], ['本町',[34.6823,135.5003]],
  ['新大阪',[34.7338,135.5000]], ['天王寺',[34.6455,135.5140]],
  ['鶴橋',[34.6650,135.5330]], ['上本町',[34.6690,135.5180]],
  ['弁天町',[34.6690,135.4610]], ['江坂',[34.7580,135.4980]],
  ['関西空港',[34.4347,135.2329]], ['関空',[34.4347,135.2329]],
  ['古川橋',[34.7355,135.5790]], ['菅原町',[34.6960,135.5090]]
];
/**
 * 乗り場の名前から、だいたいの場所を引きます。
 * 名前の中に入っていれば拾います。長い名前から先に見ます
 * （「天神橋筋六丁目」を「天満」より先に当てるため）。
 * 分からなければ null を返し、ピンは打ちません。
 */
/*
 * ★まーく様や乗務員の方が、自分で決めた場所（ご指示・2026/11/23
 *     「地図のピンの位置を設定できる機能も追加してください」）。
 *   台帳の places に入っています。名前が ぴったり同じものだけを見ます
 *   （「〜が名前に入っていれば」で当てると、別の乗り場に飛ぶためです）。
 *   決めた場所は、下の表より **先** に使います。
 */
let placeFix = {};
async function loadPlaces(){
  try {
    const { data, error } = await db.from('places').select('name,lat,lng').limit(500);
    if (error || !data) return;
    const m = {};
    data.forEach(function (r){
      if (!r || !r.name) return;
      const la = Number(r.lat), ln = Number(r.lng);
      if (!isFinite(la) || !isFinite(ln)) return;
      m[pkey(r.name)] = { key: String(r.name), lat: la, lon: ln };
    });
    placeFix = m;
  } catch (e) {}
}

function placeGeo(p){
  const v = toHalfW(p);
  if (!v) return null;
  /* 自分で決めた場所があれば、そちらを先に使います。
       （検査では この係だけを取り出して動かすので、
         無いときに止まらないよう try で囲ってあります） */
  let fx = null;
  try { fx = placeFix[pkey(p)]; } catch (e) { fx = null; }
  if (fx) return { key: fx.key, lat: fx.lat, lon: fx.lon };
  let hit = null, len = -1;
  for (let i = 0; i < PLACE_GEO.length; i++) {
    const k = PLACE_GEO[i][0];
    if (v.indexOf(k) !== -1 && k.length > len) { hit = PLACE_GEO[i]; len = k.length; }
  }
  if (!hit) return null;
  /* ★同じ場所を指す別の言い方（新地／北新地、梅田／大阪駅…）は、
       1つのピンにまとめます。別々にすると、同じ所に丸が重なって読めません。
       名前は、上の表で先に書いてあるほう（代表の言い方）を使います。 */
  for (let j = 0; j < PLACE_GEO.length; j++) {
    if (PLACE_GEO[j][1][0] === hit[1][0] && PLACE_GEO[j][1][1] === hit[1][1]) { hit = PLACE_GEO[j]; break; }
  }
  return { key: hit[0], lat: hit[1][0], lon: hit[1][1] };
}

/* 選んだものは「分け方＋乗り場」で覚えます */
const CATSEP = '\u0001';
/* 大きなまとまり（北・南・他）を選んだ印。乗り場の名前と見分けるため */
const BIGSEL = '\u0002';
const splitSel = v => {
  const t = String(v || '');
  const i = t.indexOf(CATSEP);
  return i === -1 ? { cat: '', place: t } : { cat: t.slice(0, i), place: t.slice(i + 1) };
};
function placeCanonMap(){
  const first = {};
  [...records].sort((a,b) => (a.date < b.date ? -1 : 1)).forEach(function (r) {
    if (!r.place) return;
    const k = pkey(r.place);
    if (!first[k]) first[k] = r.place;
  });
  return first;
}
function canonPlace(p){
  const m = placeCanonMap();
  return m[pkey(p)] || String(p || '');
}
/*
 * その人が よく使う乗り場（まーく様のご指示・2026/11/12
 *   「各人にあわせた、これまででの入力が多いもののタブを入れてください」）
 *
 * ★人によって、つける所はまるで違います。
 *   全員ぶんから出すと、自分が使わない所ばかり並びます。
 * ★まだ自分の記録が無い人には、全員ぶんから出します。
 */
function myPlaces(n){
  const max = n || 8;
  const canon = placeCanonMap();
  const mine = {}, all = {};
  records.forEach(function (r) {
    if (!r.place) return;
    const name = canon[pkey(r.place)] || r.place;
    all[name] = (all[name] || 0) + 1;
    if (ME && ME.user && r.user_id === ME.user.id) mine[name] = (mine[name] || 0) + 1;
  });
  const pick = Object.keys(mine).length ? mine : all;
  return Object.keys(pick)
    .sort((a, b) => pick[b] - pick[a] || (a < b ? -1 : 1))
    .slice(0, max);
}

/*
 * ★乗り場のプルダウンに、中身を入れます（2026/11/14）。
 *
 * ★まーく様のご指摘
 *     「このオプションなしとはどういうことでしょうか」
 *   【直近の記録】の中のプルダウンが、からっぽでした。
 *   iPhone は、中身が1つも無いプルダウンを押すと
 *   「オプションなし」という画面を出します。
 *   中身を入れたあとに、その場所を作り直していたため、
 *   せっかく入れたものが 毎回 消えていました。
 *   だから、作り直したあとに もう一度 入れます。
 */
/*
 * ★「横にスクロールできます」は、ほんとうに動かせるときだけ出します
 *   （ご指示・2026/11/14「横スクロール不要なものは、
 *     横スクロールしてという説明などは無しにしてください」）。
 *   画面に収まっているのに案内が出ていると、
 *   「動かせるのかな」と探させてしまいます。
 */
function snoteFit(){
  document.querySelectorAll('.snote').forEach(function (n) {
    const box = n.nextElementSibling;
    if (!box || box.className.indexOf('scroll') === -1) return;
    n.hidden = (box.scrollWidth <= box.clientWidth + 1);
  });
}

function placeSelFill_(){
  [$('#ktPlace'), $('#ktPlace2')].forEach(function (kpl) {
    if (!kpl) return;
    kpl.innerHTML = placeOptions();
    kpl.classList.toggle('on', !!onlyPlace);
  });
}

function placeOptions(){
  const canon = placeCanonMap(), n = {};
  records.forEach(function (r) {
    if (!r.place) return;
    const name = canon[pkey(r.place)] || r.place;
    const key = recCat(r) + CATSEP + name;
    n[key] = (n[key] || 0) + 1;
  });
  const sel = String(onlyPlace || '');
  let out = '<option value="">乗り場：すべて</option>';
  /* ★大きなまとまり（北・南・他）でも 選べるようにします
       （ご指摘・2026/11/13「中カテゴリーの 北、南、他の選択が出来ませんが」）。
     タグを押さなくても、このプルダウン1つで切り替えられます。 */
  const bn = {};
  records.forEach(function (r){ if (r.place) bn[recBig(r)] = (bn[recBig(r)] || 0) + 1; });
  const bl = BIG_ORDER.filter(k => bn[k]);
  if (bl.length) {
    out += '<optgroup label="エリア">';
    bl.forEach(function (k) {
      out += '<option value="' + BIGSEL + esc(k) + '"' +
             (onlyBig === k && !onlyPlace ? ' selected' : '') + '>' +
             esc(k) + 'エリア（' + bn[k] + '件）</option>';
    });
    out += '</optgroup>';
  }
  CAT_ORDER.forEach(function (g) {
    const list = Object.keys(n).filter(k => splitSel(k).cat === g)
      .sort((a,b) => n[b] - n[a] || (a < b ? -1 : 1));
    if (!list.length) return;
    out += '<optgroup label="' + esc(g) + '">';
    list.forEach(function (k) {
      out += '<option value="' + esc(k) + '"' + (k === sel ? ' selected' : '') + '>' +
             esc(splitSel(k).place) + '（' + n[k] + '件）</option>';
    });
    out += '</optgroup>';
  });
  return out;
}

/**
 * 期間の選び。
 * ★「今期」「前期」のような言い方はやめ、日付だけを出します
 *   （ご指示・2026/11/13「今期、前期～とかいりません 日付だけを載せる形にして」）。
 * ★いま進んでいる期の終わりは、期の最後の日ではなく
 *   **記録のある 一番新しい営業日** にします
 *   （ご指示・2026/11/13「10/16(金)〜〇/〇(曜)←最新の営業曜日」）。
 *   まだ来ていない日まで書くと、いつの分か分からなくなるためです。
 */
function periodOptions(){
  const cycle = autoCycle_();
  const o = ['<option value="auto"' + (period.mode === PERIOD_DEF ? ' selected' : '') +
    '>自動 ' + shortPeriodDay_(cycle.from) + '〜' + shortPeriodDay_(cycle.to) + '</option>',
    '<option value="all"' + (period.mode === 'all' ? ' selected' : '') + '>全期間</option>'];
  /* 記録のある 一番新しい営業日 */
  const ds = records.map(r => r.date).filter(Boolean).sort();
  const last = ds[ds.length - 1] || today();
  cycleList().forEach(function (c, i) {
    /* いま進んでいる期だけ、おしりを「最新の営業日」にします */
    const to = (c.from <= last && last <= c.to) ? last : c.to;
    o.push('<option value="c' + i + '"' + (period.mode === 'c' + i ? ' selected' : '') +
           '>' + fmtD(c.from) + '〜' + fmtD(to) + '</option>');
  });
  o.push('<option value="free"' + (period.mode === 'free' ? ' selected' : '') +
         '>自分で決める…</option>');
  return o.join('');
}
/* 営業曜日の区分（ご指示・2026/11/13）。
 *   「平日を1番左にしてください」
 *   「金・祝前日だけにして」… 金曜ひとつぶんの区分は、これ1つだけにします。
 *   「全曜日」のタグはやめ、右端の【リセット】で すべてに戻します。 */
const DAY_CHIPS = [{ k:'d-wd', n:'平日' }, { k:'d-fri', n:'金・祝前日' },
  { k:'d-sat', n:'土曜' }, { k:'d-sun', n:'日・祝日' }].concat(
    [1, 2, 3, 4, 5, 6, 0].map(i => ({ k: 'weekday-' + i, n: '日月火水木金土'[i] + '曜日' })));

/* 期間の切り替え（上の区切りの中に出します・ご指示・2026/11/12） */
const periodSel = () =>
  `<select class="fsel ${period.mode!=='all'?'on':''}" aria-label="期間" data-filt="period">${periodOptions()}</select>`;
const prangeBox = () => (period.mode === 'free' ? `<div class="filt2 prange">
    <label><span>はじめの日</span>
      <input type="date" data-filt="from" value="${esc(period.from)}"></label>
    <label><span>おわりの日</span>
      <input type="date" data-filt="to" value="${esc(period.to)}"></label>
  </div>` : '');
const periodBox = () => periodSel() + prangeBox() + autoPeriodNote_();

/* 大カテゴリーのタグ（ご指示・2026/11/12）。'' は「すべて」 */
const CAT_CHIPS = [''].concat(CAT_ORDER);

/**
 * 絞り込みのタグ。
 *   full を true にすると、大カテゴリーと期間も出します。
 *   ★グラフの画面では、上まで戻らずに切り替えられることが大事です。
 */
/*
 * 絞り込み。
 *   full を true にすると、エリア・中分類・期間も出します。
 *
 * ★ご指示・2026/11/17
 *   「選択する内容は、タブ形式ではなく、
 *     全て1行ずつのプルダウン形式にしてください」
 *
 *   タグを横に並べていたので、画面の広さで折り返し方が変わり、
 *   どれが同じ仲間なのか分かりませんでした。
 *   1行に「名前」と「プルダウン」を1つずつ置くと、
 *   上から順に読むだけで、いま何で絞っているかが分かります。
 */
const fOpt = (v, now, label) =>
  '<option value="' + esc(v) + '"' + (String(now) === String(v) ? ' selected' : '') +
  '>' + esc(label) + '</option>';

/*
 * ★絞り込みは、はじめは たたんでおきます（2026/11/22）。
 *
 *   プルダウンが6本 縦に並ぶので、グラフや表が画面のずっと下へ
 *   押しやられていました。開いた瞬間に見たいのは、絞り込みの欄ではなく
 *   中身のほうです。
 * ★いま何で絞っているかは、たたんだままでも頭の行に出します。
 *   絞ったまま忘れると、数字を読み違えるためです。
 * ★「絞り込みを解除」も、たたんだままで押せる所に置きます。
 * ★開いたか閉じたかは、その端末が覚えます。
 */
/*
 * ★たたんだ見出しに出す「期間」は、短い形にします
 *   （ご指摘・2026/12/08「どのぱたーんであっても、
 *     最後まで文字が見える形にしてください」）。
 *   「10/16(金) 〜 11/15(日)」は長く、細い機種で切れていました。
 *   曜日と空白を落として「10/16〜11/15」にします。
 *   詳しい形は、開いた中の【期間】にそのまま出ています。
 */
function periodShort_(){
  const t = periodLabel();
  return t.replace(/\([月火水木金土日]\)/g, '').replace(/\s*〜\s*/, '〜');
}

const filtNowText = () => [
  onlyMine ? '自分の記録' : '',
  onlyBig ? onlyBig : '', onlyCat ? onlyCat : '',
  onlyPlace ? (splitSel(onlyPlace).place || onlyPlace) : '',
  onlyWay ? onlyWay : '', onlySp ? onlySp : '',
  (DAY_CHIPS.filter(d => d.k === onlyDay)[0] || {}).n || '',
  periodShort_()].filter(Boolean).join('／');

/* ★絞り込みは、開いたときは 必ず たたんだ状態から始めます
     （ご指示・2026/12/06「三か何か適切な方法にして折りたたんで、
       必要情報だけがまとめて限定して見れる形に」）。
   ★前は「開いたまま」を機械に覚えさせていたので、いちど開くと
     次に開いたときも5つのプルダウンが並んだままでした。
     覚えさせるのをやめたので、どの機械でも たたんだ状態で出ます。
     開いている間（そのまま触っている間）は、開いたままです。 */
function filterChanged_(graph = false){
  return onlyMine || !!onlyPlace || !!onlyCat || !!onlyBig || !!onlyWay || !!onlySp ||
    onlyDay !== dayCls(filterNight || filterNightDate_()) || period.mode !== PERIOD_DEF ||
    (graph && scPicks.length > 0);
}
let filtOpen = true;
function filtOpenSet(v){ filtOpen = !!v; }

/* ★extra … この画面だけの絞り（グラフの「乗り場」「探す」）を、
     同じ ≡ の中に入れます（ご指示・2026/12/07
     「これも三か何か適切な形で折りたたんでください」）。
     別の箱で外に出していたので、たたんでも5つのうち2つが残っていました。 */
const filterChips = (full, extra) => `<div class="filt${filtOpen ? '' : ' shut'}">
  <div class="fhrow">
    <button class="fhead" id="fHead" type="button" aria-controls="filterFields" aria-expanded="${filtOpen}">
      <b>絞り込み</b><i>${[...(extra ? scPicks : []), ...filtNowText().split('／')]
        .map((part, i, parts) => '<span class="wrap-unit">' + esc(part) + (i < parts.length - 1 ? '／' : '') + '</span>').join('')}</i>
      <span class="fmark" aria-hidden="true">▼</span></button>
    ${filterChanged_(!!extra) ? '<button class="chip rst" id="fClear2" type="button">標準に戻す</button>' : ''}
  </div>
  <div class="fbody" id="filterFields">
  ${extra || ''}
  <div class="frow"><label for="filter-mine">誰の記録</label>
    <select id="filter-mine" class="fsel ${onlyMine?'on':''}" data-fs="mine">
      ${fOpt('0', onlyMine?'1':'0', '全員')}${fOpt('1', onlyMine?'1':'0', '自分だけ')}
    </select></div>
  <!-- ★営業曜日でも絞れます（ご指示・2026/11/12）。
       平日と土日祝では、売上の出方がまるで違うためです。 -->
  <div class="frow"><label for="filter-day">営業曜日</label>
    <select id="filter-day" class="fsel ${onlyDay?'on':''}" data-fs="day">
      ${fOpt('', onlyDay, 'すべて')}
      ${DAY_CHIPS.map(d => fOpt(d.k, onlyDay, d.n)).join('')}
    </select></div>
  ${full ? `<div class="frow"><label for="filter-big">エリア</label>
    <select id="filter-big" class="fsel ${onlyBig?'on':''}" data-fs="big">
      ${fOpt('', onlyBig, 'すべて')}
      ${BIG_ORDER.map(k => fOpt(k, onlyBig, k)).join('')}
    </select></div>
  <div class="frow"><label for="filter-cat">中分類</label>
    <select id="filter-cat" class="fsel ${onlyCat?'on':''}" data-fs="cat">
      ${fOpt('', onlyCat, onlyBig ? onlyBig + '：すべて' : 'すべて')}
      ${(onlyBig ? (BIG_CATS.filter(b => b.k === onlyBig)[0] || {subs:[]}).subs : CAT_ORDER)
        .map(k => fOpt(k, onlyCat, k)).join('')}
    </select></div>
  <div class="frow"><label>期間</label>${periodSel()}</div>
  ${prangeBox()}${autoPeriodNote_()}
  <!-- ★★★【特定】のページは、やめました（ご指摘・2026/12/08
         「『特定』という入口を覚えさせるより、乗り場比較の中で
           『Uber × 関空』のように選べるほうが、実際の疑問に答えられます」）。
       絞り込みの中に入れたので、どの画面でも そのまま効きます。
       ページを作る係（paneTok）は、消していません。 -->
  <div class="frow"><label for="filter-way">取り方</label>
    <select id="filter-way" class="fsel ${onlyWay?'on':''}" data-fs="way">
      ${fOpt('', onlyWay, 'すべて')}
      ${WAY_NAMES.map(k => fOpt(k, onlyWay, k)).join('')}
    </select></div>
  <div class="frow"><label for="filter-sp">特定</label>
    <select id="filter-sp" class="fsel ${onlySp?'on':''}" data-fs="sp">
      ${fOpt('', onlySp, 'すべて')}
      ${SP_NAMES.map(k => fOpt(k, onlySp, k)).join('')}
    </select></div>` : ''}
  <!-- ★ここには「いま：〜」と【絞り込みを解除】を もう一度 出していました。
         どちらも見出しの行に 同じものが出ているので、やめました
         （ご指示・2026/12/06「被ってる情報はひとつにまとめる」
           「いろんなボタンが多すぎてごちゃごちゃし過ぎ」）。
       ★いま何で絞っているかは、見出しの行に出ます（たたんでも見えます）。
         【絞り込みを解除】も、そこに1つだけ置いてあります。 -->
  </div>
</div>`;

/** Keep the stand name and its pin in a single target, separate from details. */
function placeLink(p){
  const q = String(p || '').trim();
  if (!q) return '';
  return ledgerMap_(q) + '<button class="pmore tnBreakdown" type="button" data-midp="' + esc(q) +
    '" aria-label="' + esc(q) + 'の内訳を見る">内訳<i aria-hidden="true">›</i></button>';
}

/* ------------------------------------------------------------
 *  記録の表（まーく様のご指示・2026/11/12）
 *
 *  ★並びは、記録用スプレッドシートと同じにします。
 *      名 ／ 付 ／ 待 ／ 発 ／ 金 ／ 乗 ／ 種・他 ／ 修正・削除
 *  ★日付は、変わったときだけ 見出しの行で出します。
 *    同じ日が何行も続くと、横幅を食うだけだからです。
 *  ★人ごとに、行の背景色を変えます（スプレッドシートのタブ色と同じ）。
 *  ★金額は、大きさで字の色を変えます（スプレッドシートと同じ）。
 *  ★1つ1つの幅を、できるだけ狭くします。横に動かす回数を減らすためです。
 * ---------------------------------------------------------- */
/** 付け時間（乗せた時刻 − 待ち時間）。どちらかが不明なら不明 */
function tsuke(r){
  if (isUnk(r.dep) || isUnk(r.wait)) return null;
  const v = (+r.dep) - (+r.wait) / 60;
  return v < 0 ? v + 24 : v;
}
/* 表の欄（見出しの字・並べるときの名前・幅のしるし） */
const TBL_COLS = [
  /* ★「日」の欄を足しました（2026/11/16）。
       並びの既定が「新しく入れた順」になったので、
       日づけの見出し行が出なくなり、いつの記録か分からなくなるためです。
       ここに出しておけば、並べ替えても絞り込んでも、必ず見えます。 */
  { k:'date',   n:'日',  c:'c-date' },
  { k:'who',    n:'名',  c:'c-who'  },
  { k:'tsuke',  n:'付',  c:'n'      },
  { k:'wait',   n:'待',  c:'n'      },
  { k:'dep',    n:'発',  c:'n'      },
  { k:'fare',   n:'金',  c:'n c-fare' },
  { k:'place',  n:'乗',  c:'c-place' },
  /* ★種と他は、やっぱり分けます（ご指示・2026/11/16
       「他の文章が長くなる可能性があるため 種と他は、やっぱりわけてください」） */
  { k:'method', n:'種',  c:'c-meth' },
  { k:'note',   n:'他',  c:'c-note' }
];

function tableHTML(rows){
  let last = '', lastCat = '';
  const fresh = newestId();
  /* ★エリアの区切りは、日づけの順に並べているときだけ入れます。
       ほかの欄で並べ直したときに入れると、区切りがバラバラに出て読めません。 */
  const byDate = (tblSort.k === 'date');
  const body = rows.map(function (r) {
    let head = '';
    if (byDate && r.date !== last) {
      /* ★日が変わるところに、1行ぶんの空きを入れます（ご指示・2026/11/16
           「日付をまたぐさい、日付の境目の高さ空白を、ほかと同じくらいの
             高さ分あけて、区切りがわかるようにしてください」）。
         表のつめっぷりが同じだと、どこで日が変わったのか分かりませんでした。
         一番上の日には入れません（見出しのすぐ下なので、要りません）。 */
      if (last) head += '<tr class="dgap"><td colspan="10"></td></tr>';
      last = r.date; lastCat = '';
      head += '<tr class="dhead ' + dayCls(r.date) + '"><td colspan="10">' +
             esc(fmtD(r.date)) + '　<small>' + esc(dayName(r.date)) + '</small></td></tr>';
      const cat = recCat(r);
      lastCat = cat;
      head += '<tr class="ahead"><td colspan="10">' + esc(cat) + '</td></tr>';
    } else if (byDate) {
      const cat = recCat(r);
      if (cat !== lastCat) {
        lastCat = cat;
        head += '<tr class="ahead"><td colspan="10">' + esc(cat) + '</td></tr>';
      }
    }
    return head + '<tr' + (r.id === fresh ? ' class="fresh"' : '') + '>' +
      /* ★かっこは外して「11/15日」の形にします。欄を一番 細くするためです */
      '<td class="c-date ' + dayCls(r.date) + '">' +
        esc(String(fmtD(r.date || '')).replace(/\((.)\)/, '$1')) + '</td>' +
      '<td class="c-who ' + whoCls(r.user_id) + '">' +
        (r.id === fresh ? '<i class="nw">新</i>' : '') + esc(kana(r.who)) + '</td>' +
      '<td class="n">' + showT(tsuke(r)) + '</td>' +
      '<td class="n ' + waitCls(r.wait) + '">' + (isUnk(r.wait) ? UNK : r.wait) + '</td>' +
      '<td class="n">' + showT(r.dep) + '</td>' +
      /* ★金額は右にそろえます（ご指示・2026/11/16「金額は右揃えにしてください」）。
           桁がそろうので、高い・安いが一目で分かります。 */
      '<td class="n c-fare ' + fareCls(r.fare) + '">' + showYen(r.fare) + '</td>' +
      '<td class="c-place">' + (r.place ? placeLink(canonPlace(r.place)) : UNK) + '</td>' +
      /* ★種（乗せ方） */
      '<td class="c-meth">' + (r.method
        ? '<span class="mtag ' + mcls(r.method) + '">' + esc(normMethod(r.method)) + '</span>'
        : '<span class="dim">—</span>') + '</td>' +
      /* ★他（書きそえ）。長くなることがあるので、別の欄にしています */
      '<td class="ja c-note">' + (r.note
        ? '<span class="ntxt">' + esc(r.note) + '</span>'
        : '<span class="ntxt dim">—</span>') + '</td>' +
      /* ★修正・削除は、表の右端に置きます（ご指示・2026/11/12） */
      '<td class="ops">' + (canEdit(r)
        ? '<button class="mini" data-edit="' + r.id + '">修正</button>' +
          '<button class="mini del" data-del="' + r.id + '">削除</button>' : '') + '</td></tr>';
  }).join('');

  /* 見出し（押すと、その欄で並べ直します） */
  const arrow = function (k){
    if (tblSort.k !== k) return '';
    return '<i class="sar">' + (tblSort.d > 0 ? '▲' : '▼') + '</i>';
  };
  const ths = TBL_COLS.map(function (c){
    return '<th class="' + (c.c.indexOf('n') === 0 ? 'n' : '') + '">' +
      '<button class="thb" data-sort="' + c.k + '">' + c.n + arrow(c.k) + '</button></th>';
  }).join('');
  /* 絞り込みの欄（スプシのフィルタと同じ考え方。字がふくまれていれば残ります） */
  const fils = TBL_COLS.map(function (c){
    return '<th class="fil"><input class="tfi" data-fil="' + c.k + '" ' +
      'value="' + esc(String(tblFil[c.k] || '')) + '" ' +
      'aria-label="' + c.n + 'で絞り込む"></th>';
  }).join('');

  return '<div class="tbar">' +
      '<button class="chip' + (tblFilOpen ? ' on' : '') + '" id="tblFilBtn">絞り込み' +
        (tblFilOn() ? '<span class="cnt">' + Object.keys(tblFil).length + '</span>' : '') +
      '</button>' +
      (tblFilOn() ? '<button class="chip rst" id="tblFilClr">絞り込みを解除</button>' : '') +
      '<button class="chip' + (tblSort.k === 'made' && tblSort.d === -1 ? ' on' : '') +
        '" id="tblSortNew">新しい登録が上</button>' +
    '</div>' +
    /* ★横に流れることは、必ず先に書きます（ご指示・2026/11/16
         「スクロールできることや、横画面推奨を載せてください」） */
    '<div class="snote">← 横にスクロールできます（横画面推奨）。' +
      '見出しを押すと、その欄で並べ替えます。</div>' +
    /* ★枠の角で ぴたりと切れるように、1枚 くるみます（2026/11/17）。
         右のはしの影も、この入れものが出します。 */
    '<div class="tblwrap"><div class="scroll tbl"><table><thead><tr>' + ths +
    '<th class="ops">修正<br>削除</th></tr>' +
    (tblFilOpen ? '<tr class="filrow">' + fils + '<th class="ops"></th></tr>' : '') +
    '</thead><tbody>' + body + '</tbody></table></div></div>' +
    /* ★色の見方を、端的に1行で（ご指示・2026/11/13
         「表の色変えの説明も端的に(長文にならないように)載せてください」）。 */
    '<div class="clegend">' +
    '<span><b class="nw">新</b>最後に入れた記録</span>' +
    '<span>名＝人ごとの色</span>' +
    '<span><i class="lw1"></i>待ち10分以内</span>' +
    '<span><i class="lw2"></i>30分以内</span>' +
    '<span><i class="lf3"></i>¥5千〜</span>' +
    '<span><i class="lf4"></i>¥1万〜</span>' +
    '<span><i class="lf5"></i>¥2万〜</span>' +
    '</div>';
}

/* ★名前は半角カタカナで短く出します（スプレッドシートのタブと同じ形） */
const KANA_SHORT = { 'ダイスケ':'ﾀﾞｲｽｹ', 'だいすけ':'ﾀﾞｲｽｹ',
  'シュン':'ｼｭﾝ', 'しゅん':'ｼｭﾝ',
  'カイト':'ｶｲﾄ', 'かいと':'ｶｲﾄ',
  'アナル':'ｱﾅﾙ',
  /* ★名札は「ﾎﾟﾝｺﾂ」です（ご指示・2026/12/08
       「マーク、ﾏｰｸはポンコツ、ﾎﾟﾝｺﾂにしろといいましたよね？」）。
     記録のもと（スプシのタブ）は ﾏｰｸ のままですが、
     **画面に出す名札は、どこでも ﾎﾟﾝｺﾂ** にそろえます。 */
  'マーク':'ﾎﾟﾝｺﾂ', 'まーく':'ﾎﾟﾝｺﾂ', 'ポンコツ':'ﾎﾟﾝｺﾂ',
  'ﾏｰｸ':'ﾎﾟﾝｺﾂ', 'ﾎﾟﾝｺﾂ':'ﾎﾟﾝｺﾂ',
  'ジンキチ':'ｼﾞﾝｷﾁ', 'ジン':'ｼﾞﾝ', 'じん':'ｼﾞﾝ' };
function kana(v){
  return hanName_(v);
}

/* ------------------------------------------------------------
 *  題の下の一文は、やめました（ご指示・2026/11/24）
 *
 *  ★乗り場と人を並べていた一文を
 *    取り除きました。かわりに、上の帯で 日付・曜日・時刻・秒を
 *    動かして出しています（clockTick_）。
 *    一番上の行に出すのは、いま出ている警報・注意報だけです。
 * ---------------------------------------------------------- */
const MANSHU = 10000;        /* 万収（1万円以上）。ほかの画面で使っています */


/* 字が枠からはみ出しているか（小数のまま測ります） */
function subOver(el){
  try {
    const rg = document.createRange();
    rg.selectNodeContents(el);
    return rg.getBoundingClientRect().width > el.getBoundingClientRect().width - 0.6;
  } catch (e) { return el.scrollWidth > el.clientWidth; }
}

/**
 * 題の下の一文を入れます。
 * ★乗り場の名前が長いときは、ここだけ「…」で短くしてよい、とのご指示です。
 */
/* ================================================================
 *  いま出ている 警報・注意報（ご指示・2026/11/23）
 *    「v1.0の右横のひとこと …リアルタイムの交通状況
 *      （通行止めや、事故情報、雨や台風情報など）
 *      緊急性の高いものを、必ず当日に該当する情報として
 *      間違いないか確認した上で載せてください」
 *
 *  ★出どころは 気象庁だけです（無料・鍵なし・課金の設定なし）。
 *    https://www.jma.go.jp/bosai/warning/data/warning/270000.json
 *  ★通行止めや事故は、**無料で確かに読める出どころがありません**。
 *    あて推量で出すと、空振りや 間違った案内になります。
 *    だから出しません（迷ったら出さない）。
 *  ★大阪市に出ているものだけを見ます。
 *  ★「いつの知らせか」を必ず確かめます。
 *    1日より古い知らせは、きょうの話ではないので出しません。
 *  ★読めなければ、これまでどおりの一文に戻ります（止まりません）。
 * ================================================================ */
const WARN_URL = 'https://www.jma.go.jp/bosai/warning/data/r8/270000.json';
const FLOOD_WARN_URL = 'https://www.jma.go.jp/bosai/flood/data/r8/flood_xml.json';
const WARN_CITY = '2710000';          /* 大阪市 */
/* 気象庁の番号と、その名前（出すのは、ここに名前があるものだけ） */
const WARN_NAME = {
  '02':[3,'暴風雪警報'], '03':[3,'レベル３大雨警報'], '05':[3,'暴風警報'],
  '06':[3,'大雪警報'], '08':[3,'レベル３高潮警報'], '09':[3,'レベル３土砂災害警報'],
  '10':[2,'レベル２大雨注意報'], '14':[2,'雷注意報'], '15':[2,'強風注意報'],
  '19':[2,'レベル２高潮注意報'], '20':[2,'濃霧注意報'], '29':[2,'レベル２土砂災害注意報'],
  '32':[5,'暴風雪特別警報'], '33':[5,'レベル５大雨特別警報'], '35':[5,'暴風特別警報'],
  '36':[5,'大雪特別警報'], '38':[5,'レベル５高潮特別警報'], '39':[5,'レベル５土砂災害特別警報'],
  '43':[4,'レベル４大雨危険警報'], '48':[4,'レベル４高潮危険警報'], '49':[4,'レベル４土砂災害危険警報']
};
/* 走っている人に関わるものだけ。乾燥・霜・なだれなどは出しません */
const FLOOD_WARN_LEVEL = {20:2,21:2,22:2,30:3,31:3,40:4,41:4,51:5,53:5};
const FLOOD_WARN_NAME = {2:'レベル２氾濫注意報',3:'レベル３氾濫警報',4:'レベル４氾濫危険警報',5:'レベル５氾濫特別警報'};
let warnNow = [];

function osakaWarnings(reports, rivers, now){
  const entries = [];
  function add(at, rank, name){
    const age = now - at;
    if (Number.isFinite(age) && age >= 0 && age <= 24 * 3600000) entries.push({at, rank, name});
  }
  for (const report of Array.isArray(reports) ? reports : []) {
    if (report?.infoType === '取消') continue;
    const areas = report?.warning?.class20Items;
    if (!Array.isArray(areas)) continue;
    const area = areas.find(a => a?.areaCode === WARN_CITY);
    for (const kind of Array.isArray(area?.kinds) ? area.kinds : []) {
      if (!kind) continue;
      const info = WARN_NAME[kind.code];
      if (info && kind.status && !/解除|なし|取消/.test(kind.status)) {
        add(Date.parse(report.reportDatetime), info[0], info[1]);
      }
    }
  }
  for (const river of Array.isArray(rivers) ? rivers : []) {
    const level = FLOOD_WARN_LEVEL[river?.item?.code];
    if (level && Array.isArray(river.class20Codes) && river.class20Codes.includes(WARN_CITY) &&
        river.infoType !== '取消' && !/解除|なし|取消/.test(river.item.status || '')) {
      add(Date.parse(river.reportDatetime), level, FLOOD_WARN_NAME[level]);
    }
  }
  return entries.sort((a, b) => b.rank - a.rank || b.at - a.at);
}

async function loadWarn(){
  const [reports, rivers] = await Promise.all([
    fetchPublicData(WARN_URL).catch(() => []),
    fetchPublicData(FLOOD_WARN_URL).catch(() => [])
  ]);
  warnNow = osakaWarnings(reports, rivers, Date.now());
}

/** 一番上の一文に出す、いま出ている警報・注意報（無ければ空） */
function warnLine(){
  const now = Date.now();
  const names = [...new Set(warnNow.filter(w => now - w.at <= 24 * 3600000).map(w => w.name))];
  if (!names.length) return '';
  return '⚠ ' + names[0] + '（大阪市）' + (names.length > 1 ? ' ほか' + (names.length - 1) + '件' : '');
}

function subSet(el){
  /* ★いま警報・注意報が出ているときは、そちらを先に出します
       （ご指示・2026/11/23）。走る前に一番先に知りたいことです。 */
  const wl = warnLine();
  if (wl) {
    el.classList.add('warn');
    el.style.fontSize = '';
    el.textContent = wl;
    subFit(el);
    return;
  }
  el.classList.remove('warn');
  /*
   * ★題の下にあった、乗り場と人の名前の一文は、
   *   やめました（ご指示・2026/11/24）。
   *   日付と時刻は、上の帯の時計が ずっと出しています。
   *   ここに出すのは、いま警報・注意報が出ているときだけです。
   *   何も無いときは、1行も出しません（読む字を増やさないため）。
   */
  el.textContent = '';
  el.style.fontSize = '';
}

function subFit(el){
  try {
    const row = el.parentElement;
    if (row) row.classList.remove('wide');
    /*
     * ★はみ出しているか。枠より中身が広ければ、おしりが「…」になります。
     *
     * ★ここは scrollWidth で見てはいけません（2026/11/13・実機で確認）。
     *   scrollWidth は整数に丸められるので、中身 215.6px・枠 215.2px の
     *   ように 0.4px だけはみ出しているときも「215 と 215」で同じに見えます。
     *   それで「入っている」と思い込み、実際の画面では
     *   「…がキラで…」と切れていました。
     *   字そのものの幅（Range）を、小数のまま測ります。
     */
    const over = function (){
      try {
        const rg = document.createRange();
        rg.selectNodeContents(el);
        return rg.getBoundingClientRect().width > el.getBoundingClientRect().width - 0.6;
      } catch (e) { return el.scrollWidth > el.clientWidth; }
    };
    el.style.fontSize = '';
    if (!over()) return;                       // そのままで入る
    let px = parseFloat(getComputedStyle(el).fontSize) || 13;
    for (let i = 0; i < 24 && px > 9 && over(); i++) {
      px -= 0.25;
      el.style.fontSize = px + 'px';
    }
    if (!over()) {
      /* ★ぴったりだと、機種によっては おしりが「…」になります。
           もう1段だけ小さくして、余りを作ります。 */
      if (px > 9) { px -= 0.25; el.style.fontSize = px + 'px'; }
      return;
    }
    /* ★9px より小さくすると読めないので、そこで字を小さくするのはやめ、
         一文を「版の札の下」の1行まるごとに移します。
         万収をほめる一文（名前が2人ぶん並ぶ日）は、どうしても長いためです。
         題より下なので、題の位置は動きません。
       ★移したら、字の大きさは元に戻します（広いので小さくする必要がありません）。 */
    if (row) { row.classList.add('wide'); el.style.fontSize = ''; }
  } catch (e) {}
}

/* ------------------------------------------------------------
 *  グラフの色は「人ごと」にそろえます（ご指示・2026/11/25）
 *    「グラフの丸の色ですが 日付別に色変えするのではなく
 *      ユーザー別に統一した色変えにしてください」
 *
 *  ★日付ごとに色を変えていたので、同じ人でも日によって色が変わり、
 *    「誰の点か」をたどれませんでした。
 *  ★表の色（td.w-◯◯）と同じ人に、同じ色あいを当てます。
 *    表は地の色なので暗く、グラフは点なので明るくしてあります。
 * ---------------------------------------------------------- */
const UCOL = {
  'w-dai':  '#5CC8E8',   /* ダイスケさん … 水色 */
  'w-shun': '#5FD39B',   /* シュンくん … 緑 */
  'w-kaito':'#F07FB4',   /* カイトくん … 桃 */
  'w-ana':  '#F0A33B',   /* アナルくん … 橙 */
  'w-jin':  '#B18BE8',   /* ジンキチくん … 紫 */
  'w-mark': '#C6CEDC'    /* まーく様 … 白ねずみ */
};
const UCOL_ETC = ['#E8D06A', '#7FA9F0', '#E4573D', '#5FBFC4'];
/* ★名前そのものを、その人の色で出します（ご指示・2026/12/07
     「名前の色変えも統一しろと伝えてましたよね？
       ﾀﾞｲｽｹ＝水色／ｼｭﾝ＝緑色／ｶｲﾄ＝ピンク／ｱﾅﾙ＝オレンジ／
       ｼﾞﾝｷﾁ＝紫色／ﾏｰｸ＝グレー」）。
   色を決める所は UCOL **ひとつだけ**です。グラフの点も、表の地の色も、
   名前の字も、ぜんぶ ここから来ます。黒い地でも読める明るさです。 */
/** その人の色。表に無い方も、いつも同じ色になります */
function ucol(uid){
  const c = UCOL[whoCls(uid)];
  if (c) return c;
  /* 並び順で決めると、記録が増えるたびに色が入れ替わってしまいます。
     名札そのものから決めるので、いつ見ても同じ色です。 */
  const t = String(uid || '');
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return UCOL_ETC[h % UCOL_ETC.length];
}

/* ★人ごとの色（記録用スプレッドシートのタブ色と同じ考え方・ご指示 2026/11/12） */
function whoCls(uid){
  /* ★名札（ダイスケ…）を そのまま渡されても、同じ色にします。
       記録の一覧は 名札を持っていて、IDを持っていないため。
       ここを見落とすと、**同じ人が 画面ごとに違う色**になります。 */
  const n = String(names[uid] || uid || '').normalize('NFKC').trim();
  if (/ダイスケ|だいすけ/.test(n)) return 'w-dai';
  if (/シュン|しゅん/.test(n))               return 'w-shun';
  if (/カイト|かいと/.test(n))           return 'w-kaito';
  if (/アナル/.test(n))                      return 'w-ana';
  if (/ジン|じん/.test(n))                   return 'w-jin';
  if (/マーク|まーく|ポンコツ|ﾏｰｸ|ﾎﾟﾝｺﾂ/.test(n))   return 'w-mark';
  return '';
}

/* ★待ち時間の色（記録用スプレッドシートと同じ分け方・ご指示 2026/11/12）
     10分以内 … 薄い青（すぐ乗れた）
     30分以内 … 薄い灰
     それより長い … そのままの白 */
function waitCls(v){
  if (isUnk(v)) return '';
  const n = +v;
  if (n <= 10) return 'wt1';
  if (n <= 30) return 'wt2';
  return '';
}

/* ★金額の色（記録用スプレッドシートと同じ分け方・ご指示 2026/11/12） */
function fareCls(v){
  if (isUnk(v)) return '';
  const n = +v;
  if (n < 1000)  return 'f1';     /* 999円以下 … グレー */
  if (n < 5000)  return 'f2';     /* 1000〜4999 … 白 */
  if (n < 10000) return 'f3';     /* 5000〜9999 … 青 */
  if (n < 20000) return 'f4';     /* 10000〜19999 … 黄 */
  return 'f5';                    /* 20000〜 … 赤 */
}

/* ---- つけ待ち一覧（時間帯 × つけ待ち場所の表）----
 *  ★名前を「アツい」でそろえました（まーく様のご指示・2026/11/10）。
 *      「熱いところがアツじゃなくて、表記ゆれになってます」
 *      「アツい時間帯、アツいで表記は必ず統一して下さい」
 *  ★これは、人の多さを買ってくるもの（人口マップ）ではありません。
 *    **自分たちの記録だけ**から作っている地図です。 */
/* ---- 表グラフ（時間帯 × 乗り場） ---- */
/**
 * ★「まとめすぎて雑すぎる」とのご指摘（2026/11/12）。直したところ：
 *   ・上位10か所で切っていたのをやめ、乗り場は ぜんぶ出します
 *   ・大カテゴリー（関空・ﾊﾞﾗｼ・北7…）ごとに、表を分けます
 *   ・並びは CAT_ORDER のまま。エリアの近い順に上から並びます
 *   ・期間と大カテゴリーは、この画面のタグで切り替えられます
 */
/**
 * 乗り場の名前を、左の欄に収まる行に折り返します。
 *
 * ★まーく様のご指摘（2026/11/13）「見切れてます、直してください」
 *   長い名前（天満モスバーガー前 など）が、左にはみ出して切れていました。
 * ★「…」で切ることはしません（ご指示・2026/11/12）。
 *   どこの乗り場か分からなくなるためです。折り返して、ぜんぶ出します。
 *
 *   幅の見当：全角は字の大きさぶん、半角はその約55%で数えます。
 */
function wrapLabel(txt, maxW, fs){
  const t = String(txt || '');
  const wOf = c => (/[\x00-\xff\uff61-\uff9f]/.test(c) ? fs * 0.55 : fs);
  const lines = []; let cur = '', cw2 = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], cwid = wOf(c);
    if (cur && cw2 + cwid > maxW) { lines.push(cur); cur = c; cw2 = cwid; }
    else { cur += c; cw2 += cwid; }
  }
  if (cur) lines.push(cur);
  return lines;
}
/** 3行に収まる字の大きさを選びます（収まらなければ、小さくしていきます） */
function fitLabel(txt, maxW){
  for (const fs of [12, 11, 10, 9, 8]) {
    const L = wrapLabel(txt, maxW, fs);
    if (L.length <= 3) return { fs: fs, lines: L };
  }
  const L = wrapLabel(txt, maxW, 8);
  return { fs: 8, lines: L.slice(0, 3) };
}

/**
 * グラフの「1時間ぶんの幅」を決めます。どのグラフも、ここ1か所で決めます。
 *
 * ★縦画面のときは、グラフぜんたいが1画面に収まる幅にします
 *   （ご指示・2026/11/24「グラフ 縦画面の場合は、
 *     表は1画面に収まるようにしてください」）。
 *   走りながら片手で見るものなので、横に動かさせません。
 *   そのぶん細くなるので、入りきらない字は出しません。
 * ★横画面のときは、これまでどおり マスの大きさを優先します
 *   （ご指示・2026/11/13「22時まではしっかり1画面で見れるように」）。
 *
 *  span     … ぜんぶで何時間ぶんあるか
 *  needYoko … 横画面で「ここまでは収めたい」本数（22時まで）
 *  pad      … 左右に取ってある幅（名前の欄・右の余白）
 *  loTate   … 縦画面での下限／loYoko … 横画面での下限／hi … 上限
 */
function gCellW_(span, needYoko, pad, loTate, loYoko, hi){
  const W = (typeof window !== 'undefined') ? window : { innerWidth: 390, innerHeight: 844 };
  const vw   = Math.max(260, (W.innerWidth || 390) - 56);
  const n    = Math.max(1, span);
  const room = Math.max(60, vw - pad);
  const tate = (W.innerHeight || 844) >= (W.innerWidth || 390);
  const cw   = tate
    ? Math.max(loTate, Math.min(hi, Math.floor(room / n)))
    : Math.max(loYoko, Math.min(hi, Math.floor(room / Math.max(1, needYoko))));
  return { vw: vw, cw: cw, fits: (pad + cw * n) <= vw + 1 };
}

/** 表グラフの幅（左の名前の欄ぶんも、ここで決めます） */
function heatFit_(hrs){
  const vw0 = Math.max(260,
    ((typeof window !== 'undefined' ? window.innerWidth : 390) || 390) - 56);
  const lw  = vw0 < 300 ? 56 : vw0 < 340 ? 64 : 76;   /* 左の名前の欄 */
  /* 下限18。これより細いと、色の帯すら見えません。
     横画面の下限は36（これより細いと「¥11,200」が切れます）。 */
  const f = gCellW_(Math.max(1, hrs.length),
    Math.max(1, Math.min(hrs.length, 22 - hrs[0] + 1)), lw + 8, 18, 36, 64);
  return { vw: f.vw, lw: lw, cw: f.cw, fits: f.fits };
}

function heatSvg(rows, pls, hrs, mx, sumLabel){
  const fit0 = heatFit_(hrs);
  const vw = fit0.vw, lw = fit0.lw, cw = fit0.cw;
  /* ★マスの中は「¥13,200」のように、そのまま出します
       （ご指示・2026/11/13「〇〇Kって書き方は全然馴染みがないので ￥〇〇としてください」）。
       一番大きい金額の字数に合わせて、はみ出さない大きさにします。 */
  const dig = Math.max(4, String(yen(mx)).length);
  const fz1 = Math.min(11.5, Math.max(7, (cw - 5) / dig / 0.72));
  const fz2 = Math.max(6.5, fz1 - 2.5);
  /* ★細いマスでは、入らない字は出しません（出すと切れて読めません）。
       36以上なら金額、26以上なら件数だけ、それより細ければ色だけ。
     どの太さでも、マスを押せば 件数と金額が そのまま出ます。 */
  const mode = cw >= 36 ? 'yen' : cw >= 26 ? 'n' : '';
  const ch = 42;
  const w = lw + hrs.length * cw + 8, hgt = 34 + (pls.length + 1) * ch + 8;
  const cell = (p, h) => {
    const t = rows.filter(r => (p === null || r.place === p) && Math.floor(r.dep) === h);
    return { n: t.length, avg: t.filter(hasFare).length
        ? t.filter(hasFare).reduce((a,r)=>a+(+r.fare||0),0)/t.filter(hasFare).length : 0,
             fare: t.length ? t.reduce((a,r)=>a+(+r.fare||0),0)/t.length : 0 };
  };
  let s = `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}">`;
  hrs.forEach((h,i) => s += `<text class="axis" x="${lw+i*cw+cw/2}" y="22" text-anchor="middle">${h}時</text>`);
  const row = (label, p, y) => {
    /* ★名前は、左の欄に収まるよう折り返します。切りません。 */
    const fit = fitLabel(label, lw - 10);
    const top = y + ch/2 + 4 - (fit.lines.length - 1) * (fit.fs + 1) / 2;
    let o = `<text class="axis" x="${lw-6}" text-anchor="end"
      style="font-family:var(--body);font-size:${fit.fs}px">${
      fit.lines.map((ln,k) => `<tspan x="${lw-6}" y="${top + k*(fit.fs+1)}">${esc(ln)}</tspan>`).join('')
    }</text>`;
    hrs.forEach((h,i) => { const c = cell(p,h), x = lw+i*cw, t = c.n ? Math.min(1, c.avg/mx) : 0;
      o += `<g data-tip="${esc(label)} ${h}時台&#10;件数 ${c.n}件&#10;1本の平均金額 ${c.n?yen(c.avg):'—'}&#10;平均 待ち ${c.n?Math.round(c.wait)+'分':'—'}">
        <rect x="${x+2}" y="${y+2}" width="${cw-4}" height="${ch-4}" rx="4" fill="${c.n?`rgba(240,163,59,${.10+t*.82})`:'rgba(255,255,255,.03)'}" stroke="#243350"/>
        ${(c.n && mode === 'yen') ? `<text class="glab" x="${x+cw/2}" y="${y+ch/2-1}" text-anchor="middle" style="font-size:${fz1}px;fill:${t>.55?BAND_TXT:'#FFFFFF'}">${yen(c.avg)}</text>
        <text class="glab" x="${x+cw/2}" y="${y+ch/2+12}" text-anchor="middle" style="font-size:${fz2}px;fill:${t>.55?BAND_TXT:'#FFFFFF'}">${cw >= 44 ? '平均・' + c.n + '件' : c.n + '件'}</text>` : ''}
        ${(c.n && mode === 'n') ? `<text class="glab" x="${x+cw/2}" y="${y+ch/2+4}" text-anchor="middle" style="font-size:${Math.max(7, Math.min(10, cw/2.6))}px;fill:${t>.55?BAND_TXT:'#FFFFFF'}">${c.n}</text>` : ''}
      </g>`; });
    return o; };
  pls.forEach((p,i) => s += row(p, p, 34+i*ch));
  s += `<line x1="${lw}" x2="${w-8}" y1="${34+pls.length*ch+1}" y2="${34+pls.length*ch+1}" class="grid-l"/>`;
  s += row(sumLabel || 'エリア計', null, 34+pls.length*ch+2) + '</svg>';
  return s;
}

/* ------------------------------------------------------------
 *  グラフ（3つを1ページにまとめたもの）
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「よく考えたら、比較表が沢山あっても訳が分からなくなるので
 *      棒グラフ 横グラフ 表グラフ これらは、同じページにまとめて
 *      表はそれぞれ1つだけ表示して
 *      好きにカスタムできる検索欄的なものを設けて出す形にしてください」
 *
 *  前は、形ごとに1ページあり、その中で エリアごとに何枚も表を出していました。
 *  同じような表が並ぶと、どれを見ればよいのか分からなくなります。
 *  いまは「形を選ぶ」「絞り込む」で、**1枚だけ**を出します。
 * ---------------------------------------------------------- */
/* ★名前と並びは、まーく様のご指示のとおりです（2026/11/15）。
     「線グラフ 棒グラフ 表グラフ という表記にして
       各サブタイトル(わかりやすい説明)も端的にだしてください」 */
/* ★そえる字は、1行に収まる長さにします（ご指摘・2026/11/16
     「それぞれの高さの幅めちゃくちゃ過ぎます」）。
     長いと「ちらば／り」のように おしりだけ 次の行へ落ちて、
     ます目の高さが そろわなくなります。 */
const G_KINDS = [
  { k:'sc',   n:'線グラフ', s:'時刻と金額' },
  { k:'tl',   n:'棒グラフ', s:'1本ずつの流れ' },
  { k:'heat', n:'表グラフ', s:'時間帯×乗り場' }
];
/*
 * ★いまは「棒グラフ」だけを出します（ご指示・2026/11/17
 *     「グラフ、何が参考になるのかまったくわからなくなってきたので
 *       一旦棒グラフだけにして、ほかは非表示にしてください」）。
 *   ★2026/11/17 のご指示で「折れ線グラフだけ」にしました。
 *   棒グラフ・表グラフは、消さずに残してあります。
 *   ここに 'tl' や 'heat' を書き足せば、そのまま戻ります。
 */
const G_SHOW = ['sc'];
const G_KINDS_ON = G_KINDS.filter(x => G_SHOW.indexOf(x.k) !== -1);
const G_KEY = 'tsukemachi.gkind';
let gKind = (function (){
  try { const v = localStorage.getItem(G_KEY);
    return G_SHOW.indexOf(v) !== -1 ? v : G_SHOW[0]; } catch (e) { return G_SHOW[0]; }
})();
function gKindSet(k){
  /* 出していない形がえらばれたら、出している形に戻します */
  gKind = (G_SHOW.indexOf(k) !== -1) ? k : G_SHOW[0];
  try { localStorage.setItem(G_KEY, gKind); } catch (e) {}
}

const G_NOTE = {
  heat: '時間帯ごとに、どの乗り場が強いかを並べた表です。マスの数字は1本の平均金額、下は件数です。',
  tl:   '1件ずつを、時刻の線の上に並べた図です。細い線が待ち時間、太い帯が乗せていた時間です。',
  sc:   '横軸は乗車時刻（25時＝翌1時）、縦軸は運賃です。点の色で乗務員を区別します。' };
/* 選ぶところ（メニューの形）。押すと、その形の1枚に切り替わります */
const gMenu = (list, now, attr) => '<div class="gmenu">' + list.map(x =>
  '<button class="gm' + (now === x.k ? ' on' : '') + '" ' + attr + '="' + x.k + '">' +
  '<b>' + esc(x.n) + '</b><i>' + esc(x.s) + '</i></button>').join('') + '</div>';

function paneG(){
  const kind = gKind;
  /* 図に置けない記録は外します（折線グラフは、金額も要ります） */
  let R = visible().filter(kind === 'sc' ? (r => hasDep(r) && hasFare(r)) : hasDep);
  /* 乗り場の選びは、絞る前の中身から作ります（選ぶと消えてしまうため） */
  const pls0 = sortPlaces([...new Set(R.map(r => r.place).filter(Boolean))]
    .map(p => ({ p: p, n: R.filter(r => r.place === p).length })));
  if (scPicks.length) R = R.filter(r => scPicks.indexOf(r.place) !== -1);

  const gk = G_KINDS.filter(x => x.k === kind)[0] || G_KINDS[1];
  const head = leadCard('g') + `<div class="card"><h2>${esc(gk.n)}　${esc(gk.s)}</h2>
    <p class="note">${G_NOTE[kind]}</p>
    ${G_KINDS_ON.length > 1 ? gMenu(G_KINDS_ON, gKind, 'data-gk') : ''}
    ${kind === 'sc' ? `<div class="toolbar">
      <button class="chip ${scOpt.line ? 'on' : ''}" data-opt="line">線でつなぐ</button>
      <button class="chip ${scOpt.label ? 'on' : ''}" data-opt="label">金額を出す</button>
    </div>` : ''}
    <!-- ★乗り場・探すも、同じ ≡ の中に入れます（ご指示・2026/12/07）。
           外に出したままだと、たたんでも2つ残って見えていました。 -->
    ${filterChips(true, `<div class="frow"><label for="scpSel">乗り場</label>
        <select class="fsel ${scPicks.length ? 'on' : ''}" id="scpSel">
          <option value=""${scPicks.length ? '' : ' selected'}>すべて</option>
          ${pls0.map(x => `<option value="${esc(x.p)}"${scPicks.indexOf(x.p) !== -1 ? ' selected' : ''}>${esc(x.p)}（${x.n}件）</option>`).join('')}
        </select></div>
      <div class="frow"><label for="graph-place-search">探す</label>
        <input id="graph-place-search" class="ja" data-filt-sel="scpSel" placeholder="例：梅田"></div>`)}
    </div>`;
  if (!R.length) return head + emptyCard('該当データがありません');

  const title = scPicks.length ? scPicks.join('／') : (onlyCat || onlyBig || '乗り場：すべて');
  const sub = `<p class="note">${esc(title)}　${R.length}件・乗り場 ${
    new Set(R.map(r => r.place).filter(Boolean)).size}か所。</p>`;
  /* ★「立ち回り」は、この【グラフ】の画面へ移しました
       （ご指示・2026/12/07「立ち回りは グラフのところに移動させて」）。 */
  return head + '<div class="card">' + sub + gChart(kind, R) + '</div>' +
    mnMove_(visible());
}

/** 選んだ形で、1枚だけ描きます */
function gChart(kind, R){
  if (kind === 'tl') return tlChart(R);
  if (kind === 'sc') return scChart(R);
  const hs = R.map(r => Math.floor(r.dep));
  const hrs = []; for (let h = Math.min.apply(null, hs); h <= Math.max.apply(null, hs); h++) hrs.push(h);
  const names = [...new Set(R.map(r => r.place).filter(Boolean))];
  /* 並びは 大カテゴリー → 中カテゴリー → 件数の多い順（エリアが近い順） */
  const pls = [];
  BIG_CATS.forEach(function (bg){
    bg.subs.forEach(function (sub){
      const s2 = names.filter(function (p){
        const r0 = R.filter(r => r.place === p)[0];
        return r0 && recBig(r0) === bg.k && recCat(r0) === sub;
      }).map(p => ({ p: p, n: R.filter(r => r.place === p).length }));
      sortPlaces(s2).forEach(function (x){ if (pls.indexOf(x.p) === -1) pls.push(x.p); });
    });
  });
  names.forEach(function (p){ if (pls.indexOf(p) === -1) pls.push(p); });
  /* 色の濃さの基準は、1枚ぜんたいで共通にします */
  let mx = 1;
  pls.forEach(p => hrs.forEach(function (h){
    const tf = R.filter(r => r.place === p && Math.floor(r.dep) === h && hasFare(r));
    if (tf.length) mx = Math.max(mx, tf.reduce((a, r) => a + (+r.fare || 0), 0) / tf.length);
  }));
  /* ★収まっているときに「横にスクロールできます」とは書きません
       （ご指示・2026/11/24。動かないものを動かせと書くと、
         何かが足りないように見えます）。 */
  const fit = heatFit_(hrs);
  return (fit.fits ? '' : '<div class="snote">← 横にスクロールできます（横画面推奨）</div>') +
    '<div class="scroll fb">' + heatSvg(R, pls, hrs, mx, '合計') + '</div>' +
    (fit.cw < 36
      ? '<p class="note">マスを押すと、件数と金額が出ます。</p>' : '') +
    `<div class="legend">
      <span><i style="background:rgba(240,163,59,.15)"></i>薄い＝1本が小さい</span>
      <span><i style="background:rgba(240,163,59,.92)"></i>濃い＝1本が大きい</span>
      <span>一番濃いマスの平均 ${yen(mx)}</span></div>`;
}

/* ------------------------------------------------------------
 *  有名な観光地・高級ホテル（地図のピン）
 *
 *  ★まーく様のご指示（2026/11/16）
 *    「有名観光サイトや、高級レストランを…
 *      チケット利用の可能性、Uber利用の可能性を…導き出して欲しいです」
 *
 *  ★場所は、こちらで1つずつ入れています（お金も、AIも使いません）。
 *  ★乗り場のピンとは、色を分けます。乗り場は「記録のある所」、
 *    こちらは「人が集まる所」で、意味がまったく違うためです。
 *  ★wj / we は、話題の伸びを調べるときの見出し語です
 *    （日本語版・海外版。分からないものは空にしてあります）。
 * ---------------------------------------------------------- */
const SPOT_GEO = [
  /* 観光 */
  ['大阪城',            34.6873, 135.5262, '観光', '大阪城', 'Osaka_Castle'],
  ['通天閣',            34.6525, 135.5063, '観光', '通天閣', 'Tsutenkaku'],
  ['道頓堀',            34.6687, 135.5013, '観光', '道頓堀', 'Dōtonbori'],
  ['心斎橋',            34.6745, 135.5010, '観光', '心斎橋', 'Shinsaibashi'],
  ['黒門市場',          34.6652, 135.5063, '観光', '黒門市場', 'Kuromon_Market'],
  ['海遊館',            34.6545, 135.4289, '観光', '海遊館', 'Osaka_Aquarium_Kaiyukan'],
  ['USJ',               34.6654, 135.4323, '観光', 'ユニバーサル・スタジオ・ジャパン', 'Universal_Studios_Japan'],
  ['梅田スカイビル',    34.7054, 135.4902, '観光', '梅田スカイビル', 'Umeda_Sky_Building'],
  ['あべのハルカス',    34.6457, 135.5133, '観光', 'あべのハルカス', 'Abeno_Harukas'],
  ['四天王寺',          34.6543, 135.5165, '観光', '四天王寺', 'Shitennō-ji'],
  ['なんばパークス',    34.6610, 135.5020, '観光', 'なんばパークス', 'Namba_Parks'],
  ['万博記念公園',      34.8073, 135.5302, '観光', '万博記念公園', ''],
  ['天保山',            34.6550, 135.4320, '観光', '天保山', ''],
  ['アメリカ村',        34.6723, 135.4983, '観光', 'アメリカ村', 'Amerikamura'],
  ['大阪市中央公会堂',  34.6936, 135.5020, '観光', '大阪市中央公会堂', ''],
  ['中之島',            34.6926, 135.5020, '観光', '中之島 (大阪府)', ''],
  ['法善寺横丁',        34.6680, 135.5020, '観光', '法善寺横丁', ''],
  ['住吉大社',          34.6126, 135.4931, '観光', '住吉大社', 'Sumiyoshi-taisha'],
  /* 高級ホテル（送迎・チケットの乗車が出やすい所） */
  ['リッツ・カールトン大阪',   34.6995, 135.4915, 'ホテル', '', ''],
  ['コンラッド大阪',           34.6928, 135.4930, 'ホテル', '', ''],
  ['セントレジス大阪',         34.6798, 135.5008, 'ホテル', '', ''],
  ['インターコンチネンタル大阪', 34.7060, 135.4930, 'ホテル', '', ''],
  ['帝国ホテル大阪',           34.7033, 135.5147, 'ホテル', '', ''],
  ['リーガロイヤルホテル',     34.6900, 135.4882, 'ホテル', '', ''],
  ['ウェスティンホテル大阪',   34.7055, 135.4895, 'ホテル', '', ''],
  ['スイスホテル南海大阪',     34.6640, 135.5020, 'ホテル', '', ''],
  ['ヒルトン大阪',             34.7005, 135.4938, 'ホテル', '', '']
];

/* 観光地・ホテルのピンを出すかどうか（その端末に覚えます） */
const SPOT_KEY = 'tsukemachi.spot';
let spotOn = (function (){
  try { return localStorage.getItem(SPOT_KEY) === '1'; } catch (e) { return false; }
})();
function spotSet(v){ spotOn = !!v; try { localStorage.setItem(SPOT_KEY, v ? '1' : '0'); } catch (e) {} }

/*
 * ★「話題の伸び」（ご指示・2026/11/16 の代わりの案）
 *
 *   SNSや記事をずっと追うには、お金のかかる窓口が要ります。
 *   そこで、**ウィキペディアが公開している「調べられた回数」**を使います。
 *   無料・鍵なし・課金の設定なしで、日本語版と海外版（英語）を
 *   別々に数えられるので、「日本の人が調べている所」と
 *   「海外の人が調べている所」を 分けて見られます。
 *
 *   ★これは「調べられた回数」です。**人出ではありません。**
 *     何人いるか、とは書きません（数字が嘘になります）。
 *   ★数字は きのうまでの分です（出てくるのが1日おくれるためです）。
 */
let buzzData = null;
async function buzzLoad(){
  try {
    const r = await fetch(webAssetPath('data/buzz.json'), { cache: 'no-store' });
    buzzData = r.ok ? await r.json() : null;
  } catch (e) { buzzData = null; }
}
/** 伸び（直近7日 ÷ その前7日）。片方でも0なら null */
function buzzUp(o){
  if (!o || !o.now || !o.prev) return null;
  if (!(o.prev > 0)) return null;
  return o.now / o.prev;
}
function buzzPct(o){
  const u = buzzUp(o);
  if (u === null) return '—';
  const v = Math.round((u - 1) * 100);
  return (v > 0 ? '+' : '') + v + '%';
}

/* ------------------------------------------------------------
 *  いま、調べられている場所
 *
 *  ★まーく様のご依頼（2026/11/15）
 *    「有名観光サイトや、高級レストランを日本国内版と、各海外版とで
 *      照らし合わせて チケット利用の可能性、Uber利用の可能性を…
 *      人気度や話題性が高いものを、リアルタイムに更新して導き出して欲しいです」
 *
 *  ★SNSや記事の本文を追う窓口は、どれもお金がかかります。
 *    お金のかからない代わりに、**ウィキペディアのページが
 *    何回ひらかれたか**を使っています（無料・鍵なし・課金の設定なし）。
 *  ★これは「いま何人いるか」ではありません。
 *    調べている人の多さです。画面にも、そう書きます。
 *  ★紙が無い日は、この欄ごと出しません
 *    （ご指示・2026/11/16「不要なものは極力非表示に」）。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  「富裕層のお客が多い所」の欄は、なくしました（ご指示・2026/11/17）
 *
 *  ★まーく様のご指示
 *    「こんな、情報は既に周知です
 *      私たちが知りたいのは 今後に向けての、注目度が高まってる、
 *      新しいレストランだったり、エンタメ施設(夜)のことです
 *      …こんな一般的な情報は、タクシードライバーの侮辱なので
 *      消してください」
 *
 *  ★おっしゃるとおりでした。リッツ・カールトンやミシュランの星は、
 *    乗務の方なら みなさんご存じです。知らせる値打ちがありません。
 *    出すべきは「まだ知られていない、これから人が集まる所」でした。
 *
 *  ★いま出せるものが無いので、**何も出しません**。
 *    見当で並べるくらいなら、出さないほうがよいためです。
 *    どうやって集めるかの策は、IDEAS.md に書いてあります。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  新しく人が集まり出した乗り場
 *
 *  ★自分たちの記録だけで出します。よそから買うものは一つもありません。
 *  ★見つけ方：**これまで1件も無かった乗り場に、記録が付きはじめた**。
 *    ・はじめての記録が、この60日のうち
 *    ・いまは3件以上たまっている
 *  ★3件に届かない所は出しません（1件は、たまたまの1本）。
 *  ★当てはまる所が無ければ、見出しごと出しません。
 * ---------------------------------------------------------- */
const NEWP_DAYS = 60;       /* 「新しい」と見るのは、この日数のうち */
function newPlaces(){
  const by = {};
  normalDemand_(records).filter(r=>!isLeave_(r) && hasFare(r)).forEach(function (r){
    const p = canonPlace(r.place); if (!p || !r.date) return;
    const o = by[p] = by[p] || { p: p, first: r.date, n: 0, rows: [] };
    if (r.date < o.first) o.first = r.date;
    o.n++; o.rows.push(r);
  });
  const lim = (function (){
    const d = new Date(); d.setDate(d.getDate() - NEWP_DAYS);
    return ymd(d);
  })();
  return Object.keys(by).map(function (k){ return by[k]; })
    .filter(function (o){ return o.first >= lim && o.n >= HOT_MIN_N && new Set(o.rows.map(r=>r.date)).size >= 2; })
    .sort(function (a, b){ return (b.first < a.first ? -1 : b.first > a.first ? 1 : b.n - a.n); });
}

function buzzCard(){
  const L = newPlaces();
  if (!L.length) return '';
  return '<div class="card"><h2>最近初めて通常の乗車を記録した乗り場</h2>' +
    '<p class="note">この' + NEWP_DAYS + '日のうちに <b>はじめて記録がつき</b>、' +
    '2営業日以上・合計' + HOT_MIN_N + '件以上の記録がある乗り場です。人数や需要の増減は集計していません。</p>' +
    /* ★4つの欄しかないので、横に動かさずに ぜんぶ入ります
         （ご指摘・2026/12/07「表の枠が、外枠よりはみ出すな、言いましたよね？」）。
       fit を付けた表は、細い機種でも 画面の幅に収まります。 */
    '<div class="tblwrap"><div class="scroll tbl fit"><table><thead><tr>' +
    /* ★📍の位置を、列の左にそろえます（ご指摘・2026/12/08
           「📍の列位置は左位置に統一してください」）。
         まん中そろえだと、名前の長さで 📍 の場所がずれていました。 */
    '<th class="pcol">乗り場</th><th>はじめて</th><th class="n">件</th>' +
    '<th class="n">通常日平均</th></tr></thead><tbody>' +
    L.slice(0, 12).map(function (o){
      const a = normalMean_(o.rows);
      return '<tr><td class="pcol">' + placeLink(o.p) + '</td>' +
        '<td>' + esc(fmtD(o.first)) + '</td>' +
        '<td class="n">' + o.n + '</td>' +
        '<td class="n">' + a.cell + '</td></tr>';
    }).join('') + '</tbody></table></div></div>' +
    '<p class="note">お客様の人数ではありません。付けた本数です。</p></div>';
}

/* ------------------------------------------------------------
 *  地図（ピンで見る）
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「マップに対して、ピンを打って 時間帯、金額別に
 *      例えば、20時台の￥3,000以上 という形で該当する場所にピンを打って、
 *      視覚化しやすい形のページを作って欲しいです」
 *
 *  ★ピンは「そのあたり」を指します。1件ごとの正確な場所ではありません。
 *  ★場所が分からない乗り場には、ピンを打ちません。
 *    そのかわり、下に名前を並べて、地図へのつながりを出します。
 *    黙って落とすと、あるはずのものが無いことに気づけません。
 *  ★お金はかかりません（OpenStreetMap・無料・鍵なし）。
 * ---------------------------------------------------------- */
const MAP_FARES = [{ v:0, n:'すべて' }, { v:3000, n:'¥3,000以上' },
  { v:5000, n:'¥5,000以上' }, { v:10000, n:'¥10,000以上' }];
let mapHour = '';     /* '' は すべての時間帯 */
let mapMin  = 0;      /* いくら以上を出すか */
let pinMap  = null;

/** いま地図に出す記録（時間帯と金額で絞ったもの） */
function mapRows(){
  let R = visible();
  if (mapHour !== '') R = R.filter(r => hasDep(r) && Math.floor(r.dep) === +mapHour);
  if (mapMin > 0)     R = R.filter(r => hasFare(r) && (+r.fare) >= mapMin);
  return R;
}
/** 乗り場ごとにまとめ、場所の分かるものと 分からないものに分けます */
function mapGroups(R){
  const byKey = Object.create(null), miss = Object.create(null);
  R.forEach(function (r){
    const p = String(r.place || ''); if (!p) return;
    const g = placeGeo(p);
    if (!g) { (miss[p] = miss[p] || []).push(r); return; }
    const o = byKey[g.key] = byKey[g.key] || { key:g.key, lat:g.lat, lon:g.lon, rows:[], pls:Object.create(null) };
    o.rows.push(r); o.pls[p] = (o.pls[p] || 0) + 1;
  });
  return { hit: Object.keys(byKey).map(k => byKey[k]), miss: miss };
}

/* ------------------------------------------------------------
 *  「この乗り場のあと、次に拾えた場所」
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「僕が言う以外に、もっとタクシー業務として参考になりそうな
 *      システムがあれば取り入れて欲しいです」
 *
 *  1本 降ろしたあと、**次の1本をどこで拾えているか**は、
 *  記録から そのまま出せて、しかも すぐ動きに使える数字です。
 *  同じ人の同じ営業日の中で、時刻の順に並べて、となり合う2本を見ます。
 *
 *  ★3件に届かない組み合わせは出しません（1件は、たまたまの1本）。
 *  ★「何分後」は、乗せた時刻どうしの差です。
 * ---------------------------------------------------------- */
function nextChains(R){
  /* 人ごと・営業日ごとに、時刻の順へ */
  const by = {};
  R.filter(hasDep).forEach(function (r){
    if (!r.place) return;
    const k = String(r.user_id || '') + '\u0001' + String(r.date || '');
    (by[k] = by[k] || []).push(r);
  });
  const pair = {};
  Object.keys(by).forEach(function (k){
    const L = by[k].slice().sort(function (a, b){ return a.dep - b.dep; });
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1];
      if (normalDemand_([a,b]).length !== 2) continue;
      const from = canonPlace(a.place), to = canonPlace(b.place);
      if (!from || !to) continue;
      const min = Math.round((b.dep - a.dep) * 60);
      /* 日をまたいだ飛びや、ありえない間は外します */
      if (min <= 0 || min > 180) continue;
      const kk = from + '\u0001' + to;
      const o = pair[kk] = pair[kk] || { from: from, to: to, n: 0, min: 0, fare: 0, nf: 0 };
      o.n++; o.min += min;
      if (hasFare(b)) { o.fare += (+b.fare || 0); o.nf++; }
    }
  });
  return Object.keys(pair).map(function (k){ return pair[k]; })
    .filter(function (o){ return o.n >= HOT_MIN_N; })
    .map(function (o){
      return { from: o.from, to: o.to, n: o.n,
               min: o.min / o.n, fare: o.nf ? o.fare / o.nf : 0 };
    })
    .sort(function (a, b){ return b.n - a.n; });
}

function nextCard(R){
  const L = nextChains(R);
  /* ★そろっていないときは、見出しごと出しません（ご指示・2026/11/16
       「たまってないのなら、この見出し自体は非表示にしてください
         不要なもの(データ参考にならないもの)は極力非表示にして、
         必要最低限だけがパッと可視化できることを全ページで徹底してください」）。
       空っぽの枠が並ぶと、見るところが分からなくなります。 */
  if (!L.length) return '';
  return '<div class="card"><h2>1本のあと、次に拾えた乗り場</h2>' +
    '<p class="note">次の1本を、どこで・何分後に拾えているか（' +
    HOT_MIN_N + '件以上）。📍か乗り場名で位置を、「内訳」で明細を確認できます。</p>' +
    '<div class="scroll"><table><thead><tr><th>この乗り場のあと</th><th>次に拾えた所</th>' +
    '<th class="n">件</th><th class="n">何分後</th><th class="n">次の1本</th></tr></thead><tbody>' +
    L.slice(0, 12).map(function (o){
      return '<tr><td>' + ledgerMap_(o.from) + '</td><td>' + placeLink(o.to) + '</td>' +
        '<td class="n">' + o.n + '</td>' +
        '<td class="n">' + Math.round(o.min) + '分</td>' +
        '<td class="n">' + (o.fare ? yen(o.fare) : UNK) + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
}

/* ------------------------------------------------------------
 *  地図の はじめの絞り込み（ご指示・2026/11/16）
 *
 *  ★まーく様のご指示
 *    「地図のデフォルトは、各メンバーにあわせて 各メンバー記録で、
 *      一番のりばにつけているもので 当月期間としてください」
 *    「16日のリセット時には、なんのデータもありませんので
 *      今日～15日まで、前月分の記録を表示
 *      16日なったら、次の記録、を繰り返してください」
 *
 *  ★営業月は 16日〜翌15日 の区切りです。16日になった日は
 *    新しい月に1件も記録がないので、**終わったばかりの月**を出します。
 *    16日が来たら、ひとりでに次の月へ移ります（c1＝1つ前の営業月）。
 *  ★記録は「自分だけ」から始めます。自分がどこに付けているかが、
 *    一番すぐ使える形だからです。上の切り替えで、全員にも戻せます。
 *  ★開いたときに1回だけ入れます。そのあとに触られた絞り込みは、
 *    上書きしません（せっかく変えたものが戻ると困るためです）。
 * ---------------------------------------------------------- */
let mapDefDone = false;
function mapDefault_(){
  if (mapDefDone) return;
  mapDefDone = true;
  /* すでに絞り込みを触っておられるときは、何も上書きしません */
  if (filtOn()) return;
  /*
   * ★地図の はじめは、**何も絞りません**（ご指示・2026/11/17
   *     「地図に関しては 範囲は乗り場の指定がない状態がデフォルトで良いです」）。
   *   期間だけは、ぜんぶの画面と同じ「終わったばかりの営業月」です。
   */
}

/** 自分が一番 付けている乗り場（いまの絞り込みの中で） */
function myTopPlace_(R){
  const by = {};
  R.forEach(function (r){
    if (String(r.user_id || '') !== String((ME.user && ME.user.id) || '')) return;
    const p = canonPlace(r.place); if (!p) return;
    by[p] = (by[p] || 0) + 1;
  });
  const ks = Object.keys(by).sort(function (a, b){ return by[b] - by[a]; });
  return ks.length ? { p: ks[0], n: by[ks[0]] } : null;
}

/**
 * ショート・ミドル・ロングの割合を、そのまま円に塗り分けます。
 * ★「不明」は外します（0円として数えると、ショートが増えて嘘になります）。
 * ★遠目でも分かるよう、透けさせません。
 */
/** 1行だけの知らせ（数秒で消えます）。押した手ごたえを返すために使います */
function toast_(msg){
  try {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = String(msg || '');
    document.body.appendChild(el);
    setTimeout(function (){ try { el.remove(); } catch (e) {} }, 3200);
  } catch (e) {}
}

/**
 * その乗り場で「一番多い金額帯」の色（ご指示・2026/12/06
 *   「地図に関してはもっと、ピンを指すような形で、
 *     もっと分類して見分けがつく形にしてください」）。
 * ★ピンのふちに使います。遠目でも、ロングの多い所が見分けられます。
 * ★同じ数で並んだときは、**高いほうの帯**にします。
 * ★金額が1件も入っていなければ、灰色です（0円として数えません）。
 */
function bandDom_(o){
  let best = null;
  BANDS.forEach(function (bd){
    const n = o[bd.k] || 0;
    if (!n) return;
    if (!best || n >= best.n) best = { n: n, c: bd.c, k: bd.k };
  });
  return best ? best.c : '#8A8F98';
}
function bandPie_(o){
  const ps = BANDS.map(function (bd){ return { c: bd.c, p: bandPct(o, bd.k) }; })
    .filter(function (x){ return x.p > 0; });
  if (!ps.length) return '#8A8F98';                 /* 金額が1件も入っていない */
  if (ps.length === 1) return ps[0].c;
  let a = 0;
  const stops = ps.map(function (x){
    const b = a + x.p * 3.6;
    const t = x.c + ' ' + a.toFixed(1) + 'deg ' + b.toFixed(1) + 'deg';
    a = b;
    return t;
  });
  return 'conic-gradient(' + stops.join(',') + ')';
}

function mapHourLabel_(hour){
  const h = Number(hour);
  return (h >= 24 ? '翌' : '') + (h % 24) + '時台';
}
// Only recorded queue times and fares contribute to the respective averages.
// 営業日は集計済みの date / work_date を使う。実績件数・明細・割合は元の行を保持する。
function normalMean_(rows, field = 'fare', crew = false){
  const calendar = window.TNCalendar;
  const ready = typeof calendar?.regular === 'function';
  const sample = ready ? (crew ? rows.filter(isCrewPickup_) : calendar.regular(rows)).filter(r => {
    const v = r[field];
    return !isLeave_(r) && String(r.method || '').trim() !== '離脱' &&
      !isUnk(v) && (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) &&
      Number.isFinite(+v) && +v >= 0;
  }) : [];
  const n = sample.length;
  const value = n ? sample.reduce((a,r) => a + Number(r[field]), 0) / n : null;
  const label = !ready ? '暦を確認できません' : !n ? '対象なし' :
    field === 'fare' ? yen(value) : Math.round(value) + '分';
  const count = ready ? n + '件' : '未集計';
  return { rows:sample, n, value, label, count,
    text: ready ? label + '（' + count + '）' : label,
    cell: (ready ? label : '—') + '<br><small>' + count + '</small>' };
}
function normalRank_(rows){
  const mean = normalMean_(rows);
  return {avg:mean.value, avgN:mean.count, avgLabel:mean.label, avgText:mean.text, avgCell:mean.cell};
}
function pinStats_(o){
  const f = normalMean_(o.rows), w = normalMean_(o.rows, 'wait');
  return {fare:f.text, wait:w.text, fareCell:f.cell, waitCell:w.cell};
}
function paneMap(){
  mapDefault_();
  const hrs=Array.from(new Set(visible().filter(hasDep).map(r=>Math.floor(r.dep)))).sort((a,b)=>a-b);
  if (mapHour!==''&&!hrs.includes(+mapHour)) mapHour='';
  const R=mapRows(), G=mapGroups(R), missNames=Object.keys(G.miss);
  const hit=G.hit.slice().sort((a,b)=>b.rows.length-a.rows.length);
  const count=hit.reduce((n,o)=>n+o.rows.length,0);
  const dates=R.map(r=>r.date).filter(Boolean).sort();
  const span=dates.length?[...new Set([dates[0],dates[dates.length-1]])].map(d=>d.replaceAll('-','/')).join('〜'):'';
  const weekday=(DAY_CHIPS.find(d=>d.k===onlyDay)||{}).n||'全曜日';
  const best=ME?.user?myTopPlace_(R):null;
  const items=hit.map(o=>{
    const a=pinStats_(o), aliases=Object.keys(o.pls).filter(n=>n!==o.key);
    return '<tr><td><a class="tnPin" data-stand="'+esc(o.key)+'" href="'+esc(mapUrl(o.key))+
      '" target="_blank" rel="noopener noreferrer" aria-label="'+esc(o.key)+'の位置を見る"><span aria-hidden="true">📍</span><span>'+esc(o.key)+'</span></a>'+
      (aliases.length?'<small>'+aliases.map(p=>ledgerMap_(p)).join('、')+'</small>':'')+'</td>'+
      '<td>'+o.rows.length+'</td><td>'+a.waitCell+'</td><td>'+a.fareCell+'</td>'+
      '<td><button type="button" class="pmore" data-standinfo="'+esc(o.key)+'" aria-label="'+esc(o.key)+'の内訳を見る">詳細</button>'+
      '<button type="button" class="mini set" data-standedit="'+esc(o.key)+'" aria-label="'+esc(o.key)+'のピンを修正">修正</button></td></tr>';
  }).join('');
  const head=leadCard('map')+`<div class="card standmap"><h2>乗り場一覧</h2>
    <div class="standline">
      <label>時間帯<select id="mapHourSelect" class="fsel ${mapHour===''?'':'on'}" data-mhsel="1">
        <option value="">すべて</option>
        ${hrs.map(h=>'<option value="'+h+'"'+(String(mapHour)===String(h)?' selected':'')+'>'+mapHourLabel_(h)+'</option>').join('')}
      </select></label>
      <label>運賃<select id="mapFareSelect" class="fsel ${mapMin?'on':''}" data-mfsel="1">
        ${MAP_FARES.map(f=>'<option value="'+f.v+'"'+(mapMin===f.v?' selected':'')+'>'+esc(f.n)+'</option>').join('')}
      </select></label>
      <label class="standpoi"><input type="checkbox" id="spotBtn"${spotOn?' checked':''}>名所・ホテル</label>
    </div>
    <div class="standlocate">
      <input type="search" id="standFind" aria-label="乗り場・駅・施設を検索" placeholder="乗り場・駅・施設を検索" autocomplete="off" enterkeyhint="search">
      <button id="standReset" type="button">全体表示</button>
      <div id="standMatches" aria-live="polite" hidden></div>
    </div>
    <div id="pinMap" class="radarmap pinmap" role="region" aria-label="乗り場の地図"></div>
    <div class="map-state"><span id="pinMapState" role="status">地図を準備しています</span>
      <button id="pinMapRetry" class="mini" type="button" hidden>再読込</button>
      ${hit.length?'<button id="pinMapList" class="mini" type="button">一覧へ ↓</button>':''}</div>
    <div class="standmeta"><b>地図上の記録　${hit.length}地点・${count}件</b>
      ${R.length>count?'<span>位置未登録 '+(R.length-count)+'件</span>':''}</div>
    ${!R.length?'<p class="note">該当する記録がありません。時間帯・運賃・期間を変更してください。</p>':''}
    <div class="pinleg">
      <div class="standbands">${BANDS.map(b=>'<span><i style="background:'+b.c+'"></i>'+esc(b.d)+'</span>').join('')}</div>
      <div class="pl1">数字は件数、円の色は運賃の内訳、枠は最多の運賃帯です。<button class="howbtn" type="button" data-how="map">計算方法</button></div>
      <div class="pl1">ピンはおおよその位置です。タップで明細を確認できます。</div>
      <div class="pl1" id="mapLandmarkLegend"${spotOn?'':' hidden'}>白いひし形は名所・ホテルです。集計には含めません。</div>
    </div>
    <div class="standperiod">${esc(periodLabel())} ・ ${esc(weekday)} ・ ${onlyMine?'自分のみ':'全員'}
      ${span?'<br>記録の範囲　'+esc(span):''}
      ${best?'<br>自分の記録が最も多い乗り場　'+ledgerMap_(best.p)+'（'+best.n+'件）':''}</div>
    ${filterChips(true)}</div>`;
  const list=items?'<div class="card standlist"><h2>乗り場別の実績</h2><div class="standtable">'+
    '<table><thead><tr><th>乗り場</th><th>件数</th><th>平均待ち</th><th>平均運賃</th><th>操作</th></tr></thead>'+
    '<tbody>'+items+'</tbody></table></div><p class="note">件数は全記録。平均は特別日・催事・バラシを除外。離脱と項目ごとの不明分を除き、数値の下に対象件数を表示します。</p></div>':'';
  const missing=missNames.length?'<div class="card"><h2>位置が未登録の乗り場</h2><div class="misslist">'+
    missNames.map(p=>'<div class="missrow"><b>'+ledgerMap_(p)+'</b><i>'+G.miss[p].length+'件</i>'+
      '<button class="mini set" data-pinset="'+esc(p)+'">位置を登録</button></div>').join('')+'</div></div>':'';
  return head+list+missing+buzzCard();
}

function fixCard_(){
  const ks = Object.keys(placeFix);
  if (!ks.length) return '';
  return '<div class="card"><h2>自分で決めたピン</h2>' +
    '<div class="misslist">' + ks.slice(0, 60).map(function (k){
      const o = placeFix[k];
      /* ★出すのは 名前と【修正】だけです（ご指示・2026/12/07
             「これも同様です、編集ボタンがあるだけで良いです」）。
           緯度・経度の数字は、走りながら読むものではありません。
           場所を直したいときは【修正】から、地図を押して決め直せます。 */
      return '<div class="missrow"><b>' + esc(o.key) + '</b>' +
        '<button class="mini set" data-pinset="' + esc(o.key) + '">修正</button></div>';
    }).join('') + '</div></div>';
}

let pinSetMap = null, pinSetAt = null, pinSetName = '';
/*
 * ★地名で近くへ移動する（ご指示・2026/12/07）。
 *   読み先は OpenStreetMap の検索（Nominatim）。
 *   **無料・鍵なし・課金の設定なし**。1回につき1つだけ聞きます。
 * ★読めなければ、黙らずに そう書きます（指でなぞる手は残ります）。
 * ★人の名前や記録は、1文字も渡しません（渡すのは、打った地名だけ）。
 * ★押しすぎを止めます（窓口に迷惑をかけないため・2秒に1回まで）。
 */
let psFindAt_ = 0;
function psFindWire_(box){
  const q = box.querySelector('#psQ'), go = box.querySelector('#psGo');
  const msg = box.querySelector('#psMsg'), sug = box.querySelector('#psSug');
  if (!q || !go) return;
  const show = function (t){ if (msg) msg.textContent = t || ''; };
  let request = 0;
  const run = async function (){
    const w = String(q.value || '').trim();
    if (!w) { show('探す言葉を入れてください'); return; }
    const local=standIndex_()(w);
    if(sug && (window.TAXI_REVIEW_BASEMAP || !navigator.onLine || local.some(x=>x.name===w))){
      ++request;
      sug.innerHTML='';
      local.forEach(x=>{
        const b=document.createElement('button');b.type='button';b.className='fsg';b.textContent=x.name+'（'+x.kind+'）';
        b.onclick=()=>{pinSetMap?.setView([x.lat,x.lon],16);sug.innerHTML='';show('地図をタップして位置を指定してください');};
        sug.appendChild(b);
      });
      show(local.length?'':'内蔵の地点に該当がありません。地図上で位置を指定してください。');return;
    }
    if (Date.now() - psFindAt_ < 2000) { show('少し待ってから、もう一度 押してください'); return; }
    psFindAt_ = Date.now();
    const id = ++request;
    show('検索しています…');
    if (sug) sug.innerHTML = '';
    try {
      /* 大阪のあたりを先に出します（同じ名前が全国にあるため） */
      const u = 'https://nominatim.openstreetmap.org/search?format=json&limit=5' +
                '&accept-language=ja&countrycodes=jp&q=' + encodeURIComponent(w);
      const js = await fetchPublicData(u, {Accept:'application/json'});
      if (id !== request) return;
      if (!Array.isArray(js) || !js.length) { show('見つかりませんでした。別の言い方でお試しください'); return; }
      show('');
      if (sug) {
        sug.innerHTML = js.slice(0, 5).map(function (x){
          return '<button type="button" class="fsg" data-la="' + esc(x.lat) +
            '" data-lo="' + esc(x.lon) + '">' + esc(String(x.display_name || '').slice(0, 40)) +
            '</button>';
        }).join('');
        sug.querySelectorAll('.fsg').forEach(function (b){
          b.onclick = function (){
            const la = Number(b.dataset.la), lo = Number(b.dataset.lo);
            if (!isFinite(la) || !isFinite(lo)) return;
            try { if (pinSetMap) pinSetMap.setView([la, lo], 16); } catch (e) {}
            sug.innerHTML = '';
            show('ここでよければ、地図を1回 押してピンを立ててください');
          };
        });
      }
    } catch (e) {
      if (id === request) show('検索できません。地図を動かして位置を指定してください');
    }
  };
  go.onclick = run;
  q.onkeydown = function (e){ if (e.key === 'Enter') { e.preventDefault(); run(); } };
}
function pinSetOpen(name){
  pinSetName = String(name || '');
  const cur = placeFix[pkey(pinSetName)] ||
              (function (){ const g = placeGeo(pinSetName); return g || null; })();
  pinSetAt = cur ? { lat: cur.lat, lon: cur.lon } : null;
  const box = document.createElement('div');
  box.className = 'modal pinset';
  box.innerHTML =
    '<div class="modalbox"><h2>' + esc(pinSetName) + ' の場所</h2>' +
    /* ★「設定方法がわけがわかりません」とのご指摘（2026/11/25）。
         何をすればよいのかを、番号で1つずつ書きます。 */
    '<div class="howto">' +
      '<div class="hw"><em>①</em>地図を<b>指でなぞって動かし</b>、乗り場の所をさがします。</div>' +
      '<div class="hw"><em>②</em>その場所を<b>1回 押します</b>。赤いピンが立ちます。</div>' +
      '<div class="hw"><em>③</em>下の<b>【この場所にする】</b>を押せば、できあがりです。</div>' +
    '</div>' +
    /* ★地名で近くへ移動できます（ご指示・2026/12/07
         「Googleマップかなにかみたく、検索して近くに移動できるように」）。
       指でなぞって探すのは、遠い場所だと いつまでも着きません。
       ★使うのは OpenStreetMap の検索（無料・鍵なし・課金の設定なし）。 */
    '<div class="psfind">' +
      '<input class="ja" id="psQ" placeholder="場所を探す（例：新大阪駅）" ' +
        'autocomplete="off" enterkeyhint="search">' +
      '<button class="mini" id="psGo" type="button">探す</button>' +
      '<div class="psmsg" id="psMsg"></div>' +
      '<div class="fsug" id="psSug"></div>' +
    '</div>' +
    '<div class="psmap" id="psMap"></div>' +
    '<div class="psat" id="psAt"></div>' +
    '<div class="modalfoot">' +
      '<button class="btn ghost" id="psCancel">やめる</button>' +
      '<button class="btn" id="psOk" disabled>この場所にする</button>' +
    '</div></div>';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    try { if (pinSetMap) pinSetMap.remove(); } catch (e) {}
    pinSetMap = null;
    box.remove();
    try { document.body.classList.remove('modalon'); } catch (e) {}
  };
  box.querySelector('#psCancel').onclick = close;
  /* ★探す（地名 → 地図を動かす）。押しても、Enterでも動きます。 */
  try { psFindWire_(box); } catch (e) {}
  box.querySelector('#psOk').onclick = function (){ pinSetSave(close); };
  const at = box.querySelector('#psAt');
  const okb = box.querySelector('#psOk');
  const show = function (){
    /* ★数字（緯度・経度）だけでは、合っているのか分かりません。
         「決まった／まだ」が、一目で分かる形にします。 */
    if (pinSetAt) {
      at.className = 'psat ok';
      at.innerHTML = '<b>✓ ピンが立ちました</b>' +
        '<i>ずれていたら、もう一度 地図を押せば 立て直せます</i>';
    } else {
      at.className = 'psat';
      at.innerHTML = '<b>地図を1回 押してください</b>' +
        '<i>押した所に、赤いピンが立ちます</i>';
    }
    if (okb) okb.disabled = !pinSetAt;
  };
  show();
  /* 地図は、出てから作ります（箱の大きさが決まる前だと、灰色のままになります） */
  const surface = box.querySelector('#psMap');
  const notice = box.querySelector('#psMsg');
  const openEditor = function (){
    if (!box.isConnected) return;
    try {
      const c = pinSetAt || { lat: 34.7025, lon: 135.4959 };     /* 大阪駅のあたり */
      const m = L.map(surface,
        { attributionControl: true, zoomControl: true }).setView([c.lat, c.lon], pinSetAt ? 16 : 13);
      mapResize(m);
      mapBase(m, 19, function (message){ notice.textContent = message; });
      /* ★普通の青いピンだと、地図の印と見分けがつきませんでした。
           赤い丸にして、どこに立ったのかが すぐ分かるようにします。 */
      const redIc = L.divIcon({ className: 'pinpick', iconSize: [22, 22],
        iconAnchor: [11, 11], html: '<span></span>' });
      let mk = pinSetAt ? L.marker([pinSetAt.lat, pinSetAt.lon], { icon: redIc }).addTo(m) : null;
      m.on('click', function (ev){
        pinSetAt = { lat: ev.latlng.lat, lon: ev.latlng.lng };
        if (mk) mk.setLatLng(ev.latlng);
        else mk = L.marker(ev.latlng, { icon: redIc }).addTo(m);
        show();
      });
      pinSetMap = m;
      setTimeout(function (){ try { m.invalidateSize(); } catch (e) {} }, 120);
    } catch (e) { surface.textContent = '地図を開けません。閉じてから再度お試しください。'; okb.disabled = true; }
  };
  leafletReady().then(openEditor, function (){
    if (box.isConnected) { surface.textContent = '地図を開けません。閉じてから再度お試しください。'; okb.disabled = true; }
  });
}

async function pinSetSave(close){
  if (!pinSetAt) { alert('地図を押して、場所を決めてください。'); return; }
  try {
    const { error } = await db.from('places').upsert({
      name: pinSetName,
      lat: pinSetAt.lat,
      lng: pinSetAt.lon,
      user_id: ME.user.id,
      updated_at: new Date().toISOString()
    }, { onConflict: 'name' });
    if (error) { alert(jaError(error)); return; }
    await loadPlaces();
    if (close) close();
    render();
    /* ★決まったことを、その場で1行 出します。
         黙って閉じると、反映されたのかが分かりません。 */
    try { toast_(pinSetName + ' の場所を決めました。地図に出ます。'); } catch (e) {}
  } catch (e) { alert(jaError(e)); }
}

async function pinSetDel(name){
  if (!confirm(name + ' のピンを消しますか。')) return;
  try {
    const { error } = await db.from('places').delete().eq('name', name);
    if (error) { alert(jaError(error)); return; }
    await loadPlaces();
    render();
  } catch (e) { alert(jaError(e)); }
}

/* All three maps share the same local Leaflet build. Retry failed assets only. */
const mapAssetLoads = new Map();
const mapAppURL = document.currentScript && document.currentScript.src;
function mapAsset(path, css){
  if (mapAssetLoads.has(path)) return mapAssetLoads.get(path);
  const asset = document.createElement(css ? 'link' : 'script');
  const ready = new Promise(function (resolve, reject){
    const fail = function (){
      clearTimeout(timer);
      asset.onload = asset.onerror = null;
      asset.remove();
      mapAssetLoads.delete(path);
      reject(new Error('地図の部品を読み込めませんでした'));
    };
    const timer = setTimeout(fail, 10000);
    asset.onload = function (){ clearTimeout(timer); resolve(); };
    asset.onerror = fail;
    const source = new URL(mapAppURL || location.href);
    const vendor = /\/(?:try|preview)\/app\.js$/.test(source.pathname) ? '../vendor/' : 'vendor/';
    const url = new URL(vendor + path, source).href;
    if (css) { asset.rel = 'stylesheet'; asset.href = url; }
    else asset.src = url;
    document.head.appendChild(asset);
  });
  mapAssetLoads.set(path, ready);
  return ready;
}
function leafletReady(){
  return Promise.all([mapAsset('leaflet/leaflet.css', true),
    window.L ? Promise.resolve() : mapAsset('leaflet/leaflet.js')]);
}
function osakaReferenceMap(map){
  const draw = function (){
    const pane = map.getPane('mapPane');
    if (pane && pane.isConnected) return window.addOsakaReferenceMap(map);
  };
  if (window.addOsakaReferenceMap) return Promise.resolve().then(draw);
  return mapAsset('osaka/osaka-base-data.js').then(() => mapAsset('osaka/osaka-base.js')).then(draw);
}
// Load street map tiles only for the viewport; keep the built-in reference map for network failures.
function mapBase(map, maxZoom, status){
  const container = map.getContainer();
  let timer, stopped = false, current, attempt = 0, offlineLayer;
  const active = () => !stopped && container.isConnected && !!map.getPane('mapPane')?.isConnected;
  const report = (message, retry=false) => { if (status && active()) status(message, retry); };
  const sources = [
    { url:'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png', name:'標準地図',
      link:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>', z:18 },
    { url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png', name:'道路地図',
      link:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors', z:19 }
  ];
  function clear(){
    clearTimeout(timer);
    if (current){ current.off('loading tileerror tileload load'); map.removeLayer(current); current = null; }
    if (offlineLayer){ map.removeLayer(offlineLayer); offlineLayer=null; }
    delete container.dataset.street;
  }
  function load(i){
    if (!active()) return;
    const id=++attempt;
    clear();
    if(i>=sources.length){
      container.dataset.street='local';
      report('大阪の地域図を準備しています');
      osakaReferenceMap(map).then(base=>{
        if (!base || !active()) return;
        if (attempt!==id){ map.removeLayer(base); return; }
        offlineLayer=base;
        report('地域図を表示中（駅・鉄道・区界のみ）',true);
      },()=>{ if(attempt===id) report('地図を読み込めません。乗り場一覧をご利用ください。',true); });
      return;
    }
    const src=sources[i];
    let loaded=0,failed=0,batch=0;
    const roads=L.tileLayer(src.url,{
      minZoom:2,maxZoom,maxNativeZoom:Math.min(src.z,maxZoom),attribution:src.link,
      referrerPolicy:'strict-origin-when-cross-origin',updateWhenIdle:true,keepBuffer:1
    });
    current=roads;
    const next=()=>{ if (active() && attempt===id) load(i+1); };
    const check=()=>{
      if (!active() || attempt!==id) return;
      clearTimeout(timer);
      if (!loaded || failed>loaded) return next();
      container.dataset.street=i?'osm':'gsi';
      report(failed?'一部の地図を読み込めませんでした。':src.name+'を表示中', !!failed);
    };
    roads.on('loading',()=>{
      ++batch;loaded=failed=0;
      if (!container.dataset.street) report(src.name+'を読み込んでいます');
      clearTimeout(timer);
      timer=setTimeout(()=>{ if (!loaded) next(); else check(); },5000);
    });
    roads.on('tileload',()=>loaded++);
    roads.on('tileerror',()=>failed++);
    roads.on('load',()=>{const version=batch;setTimeout(()=>{if(batch===version)check();},0);});
    roads.addTo(map);
  }
  function restore(){if(active()&&container.dataset.street==='local') load(0);}
  map._retryRoads=()=>load(0);
  window.addEventListener('online',restore);
  map.on('unload',()=>{ stopped=true; clearTimeout(timer); window.removeEventListener('online',restore); });
  load(navigator.onLine===false?sources.length:0);
}

function standIndex_(groups=[]){
  const places=[],seen=new Set();
  const key=v=>String(v||'').normalize('NFKC').replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s・]/g,'').toLowerCase();
  function add(name,lat,lon,kind,o){
    const label=key(name);
    if(!label || seen.has(label) || !Number.isFinite(lat)||!Number.isFinite(lon)) return;
    places.push({name,lat,lon,kind,o,label}); seen.add(label);
  }
  groups.forEach(o=>[o.key,...Object.keys(o.pls)].forEach(n=>add(n,o.lat,o.lon,'乗り場',o)));
  Object.values(placeFix).forEach(f=>add(f.key,f.lat,f.lon,'登録地点'));
  (window.TAXI_OSAKA_MAP?.stations||[]).forEach(([la,lo,n])=>add(n+'駅',la,lo,'駅'));
  SPOT_GEO.forEach(([n,la,lo,kind])=>add(n,la,lo,kind));
  PLACE_GEO.forEach(([n,pt])=>add(n,pt[0],pt[1],'周辺'));
  return value=>{
    const q=key(value);
    if(!q) return [];
    const rank=p=>p.label===q?0:p.label.startsWith(q)?1:2;
    return places.filter(p=>p.label.includes(q)).sort((a,b)=>rank(a)-rank(b)).slice(0,12);
  };
}
function standDetail_(o){
  const stats=pinStats_(o);
  const rows=o.rows.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||b.dep-a.dep);
  const body=document.createElement('div');
  body.className='standpop';
  body.innerHTML='<strong>'+esc(o.key)+'周辺　'+rows.length+'件</strong>'+
    '<div class="standavg">通常日平均 '+stats.fare+'　待ち '+stats.wait+'</div>';
  const list=document.createElement('div');
  list.className='standrecords';list.tabIndex=0;
  const more=document.createElement('button');more.type='button';more.textContent='次の20件を見る';
  function fill(){
    const start=list.children.length;
    rows.slice(start,start+20).forEach(r=>{
      const t=document.createElement('div');
      const info=[r.who?kana(r.who):'',wayOf(r),spotOf(r)].filter(Boolean).join('・');
      t.innerHTML='<b>'+ledgerMap_(r.place||o.key)+'</b>　'+(r.date?esc(fmtD(r.date)):'日付不明')+' '+showT(r.dep)+
        '<br>'+showYen(r.fare)+'　待ち '+esc(showMin(r.wait))+(info?'<small>'+esc(info)+'</small>':'');
      list.appendChild(t);
    });
    more.hidden=list.children.length>=rows.length;
  }
  more.onclick=()=>{const prev=list.scrollHeight;fill();list.scrollTop=prev;list.focus({preventScroll:true});};
  fill();body.append(list,more);return body;
}
function standWire_(m, box, hit){
  const query=document.getElementById('standFind'), matches=document.getElementById('standMatches');
  const popupOpts={maxWidth:Math.max(150,Math.min(255,box.clientWidth-75)),autoPanPadding:[14,18],closeButton:true};
  const layer=L.layerGroup().addTo(m);
  const byName=new Map(hit.map(o=>[o.key,o]));
  const mxn=Math.max(1,...hit.map(o=>o.rows.length));
  const reset=()=>{
    m.closePopup();
    const points=hit.map(o=>[o.lat,o.lon]);
    if(points.length>1)m.fitBounds(points,{paddingTopLeft:[52,65],paddingBottomRight:[35,36],maxZoom:15,animate:false});
    else m.setView(points[0]||[34.687,135.506],points.length?15:12,{animate:false});
  };
  function focus(o,content){
    const point=[o.lat,o.lon];
    m.setView(point,16,{animate:false});
    L.popup(popupOpts).setLatLng(point).setContent(content||standDetail_(o)).openOn(m);
  }
  function clustered(items){
    if(items.length===1) return standDetail_(items[0]);
    const body=document.createElement('div');body.className='standpop';
    body.innerHTML='<strong>周辺の乗り場　'+items.length+'地点</strong>';
    const links=document.createElement('div');links.className='standrecords';
    items.forEach(o=>{
      const b=document.createElement('button');b.type='button';
      b.textContent=o.key+'　'+o.rows.length+'件　通常日平均 '+pinStats_(o).fare;
      b.onclick=()=>focus(o);links.appendChild(b);
    });
    body.appendChild(links);return body;
  }
  function draw(){
    layer.clearLayers();
    // Nearby pins are combined on screen, never scattered into fictional streets.
    const groups=[];
    for(const o of hit){
      const pt=m.project([o.lat,o.lon],m.getZoom()), near=groups.find(g=>g.pt.distanceTo(pt)<45);
      if(near) near.items.push(o);else groups.push({pt,items:[o]});
    }
    for(const {items} of groups){
      const o=items[0],rows=items.flatMap(r=>r.rows);
      const d=Math.min(46,31+Math.round(14*Math.sqrt(rows.length/mxn)));
      const bands=bandCount(rows), dom=bandDom_(bands), pie=bandPie_(bands);
      const label=(items.length===1?o.key:o.key+'ほか'+(items.length-1)+'地点')+' '+rows.length+'件';
      const icon=L.divIcon({className:'pinpin',iconSize:[d,d+10],iconAnchor:[d/2,d+10],popupAnchor:[0,-d-8],
        html:'<span class="ph" style="width:'+d+'px;height:'+d+'px;background:'+pie+';border-color:'+dom+'">'+
          '<b>'+rows.length+'</b></span><i class="pt" style="border-top-color:'+dom+'"></i>'});
      const marker=L.marker([o.lat,o.lon],{icon,zIndexOffset:240,title:label,alt:label}).addTo(layer);
      marker.getElement()?.setAttribute('aria-label',label);
      marker.bindPopup(()=>clustered(items),popupOpts);
    }
  }
  reset();draw();m.on('zoomend',draw);
  const landmarks=L.layerGroup();
  SPOT_GEO.forEach(x=>{
    const icon=L.divIcon({className:'pinspot',iconSize:[28,28],iconAnchor:[14,14],html:'<span></span>'});
    L.marker([x[1],x[2]],{icon,zIndexOffset:10,title:x[0],alt:x[0]})
      .bindPopup('<b>'+esc(x[0])+'</b><br>'+esc(x[3])+'（集計対象外）',popupOpts).addTo(landmarks);
  });
  m._landmarks=landmarks;if(spotOn) landmarks.addTo(m);
  function hide(){matches.hidden=true;}
  function pick(x){
    query.value=x.name;hide();query.blur();
    if(x.o) focus(x.o);else focus(x,'<b>'+esc(x.name)+'</b><br>'+esc(x.kind)+'の位置（目安）');
  }
  let index=standIndex_(hit);
  function suggest(){
    matches.textContent='';
    matches.hidden=!query.value.trim();
    if(matches.hidden) return;
    const results=index(query.value);
    if(!results.length) matches.textContent='一致する地点はありません';
    results.forEach(x=>{
      const b=document.createElement('button');b.type='button';
      b.innerHTML='<span>'+esc(x.name)+'</span><small>'+esc(x.o?x.kind+'・'+x.o.rows.length+'件':x.kind)+'</small>';
      b.onclick=()=>pick(x);matches.appendChild(b);
    });
    matches.scrollTop=0;
  }
  query.oninput=suggest;query.onfocus=suggest;
  query.onkeydown=e=>{ if(e.isComposing)return;
    if(e.key==='Enter'){ e.preventDefault();matches.querySelector('button')?.click(); }
    if(e.key==='Escape') hide();
    if(e.key==='ArrowDown'){e.preventDefault();matches.querySelector('button')?.focus();}
  };
  mapAsset('osaka/osaka-base-data.js').then(()=>{
    if(!box.isConnected||m!==pinMap)return;
    index=standIndex_(hit); if(document.activeElement===query)suggest();
  }).catch(()=>{});
  m.on('click dragstart zoomstart',hide);
  const outside=e=>{if(!query.parentElement.contains(e.target)) hide();};
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('focusin',outside,true);
  m.on('unload',()=>{
    document.removeEventListener('pointerdown',outside,true);
    document.removeEventListener('focusin',outside,true);
  });
  document.getElementById('standReset').onclick=()=>{hide();query.value='';reset();};
  document.querySelectorAll('.standlist button[data-standinfo]').forEach(b=>b.onclick=()=>{
    const o=byName.get(b.dataset.standinfo);if(!o)return;
    const bands=bandCount(o.rows),a=pinStats_(o);
    const html='<p>記録 '+o.rows.length+'件　通常日平均運賃 '+a.fare+'　平均待ち '+a.wait+'</p>'+
      '<div class="mpband">'+bandBar(bands,true)+bandPctLine(bands)+'</div>'+
      '<p class="note">運賃不明 '+bands.unk+'件・離脱 '+bands.lv+'件は割合の計算から除外</p>'+
      Object.entries(o.pls).map(([name,n])=>'<div class="mprow"><b>'+ledgerMap_(name)+'</b><span>'+n+'件</span></div>').join('');
    popBox_(o.key+'周辺',html);
  });
  document.querySelectorAll('.standlist button[data-standedit]').forEach(b=>b.onclick=()=>{
    const o=byName.get(b.dataset.standedit);if(!o)return;
    const names=Object.keys(o.pls);
    if(names.length===1){pinSetOpen(names[0]);return;}
    popBox_('位置を修正する乗り場を選択',names.map(n=>'<button class="btn sub" type="button" data-standchoose="'+esc(n)+'">'+esc(n)+'</button>').join(''));
    document.querySelectorAll('button[data-standchoose]').forEach(choice=>choice.onclick=()=>{
      choice.closest('.modal')?.querySelector('#pbClose')?.click();
      pinSetOpen(choice.dataset.standchoose);
    });
  });
  document.querySelectorAll('.standlist a[data-stand]').forEach(b=>b.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const o=byName.get(b.dataset.stand);if(!o)return;
    e.preventDefault();query.value='';box.scrollIntoView({block:'center'});focus(o);
  });
}

function mapResize(map){
  if (!window.ResizeObserver) return;
  const resize = new ResizeObserver(function (){
    const box = map.getContainer();
    if (box.isConnected && box.clientWidth && box.clientHeight) map.invalidateSize();
  });
  resize.observe(map.getContainer());
  map.on('unload', () => resize.disconnect());
}
/** 地図とピンを組み立てます（1枚の画面に1回だけ） */
function mapStop(){ try { if (pinMap) pinMap.remove(); } catch (e) {} pinMap = null; }
function mapBoot(){
  const box = document.getElementById('pinMap');
  if (!box) { mapStop(); return; }
  if ((pinMap && pinMap._box === box) || box.dataset.loading) return;
  mapStop();
  box.dataset.loading = '1';
  const state = document.getElementById('pinMapState');
  const retry = document.getElementById('pinMapRetry');
  const report = function (message, canRetry){
    if (!box.isConnected) return;
    state.textContent = message;
    retry.hidden = !canRetry;
  };
  const list = document.getElementById('pinMapList');
  if (list) list.onclick = function (){
    const card = document.querySelector('.standlist');
    if (!card) return;
    const heading = card.querySelector('h2');
    if (card.classList.contains('fold') && heading) heading.click();
    const first = card.querySelector('a[data-stand]');
    if (first) first.focus({ preventScroll: true });
    card.scrollIntoView({block:'start'});
  };
  retry.onclick = function (){
    if(pinMap?._retryRoads){pinMap._retryRoads();return;}
    mapStop(); delete box.dataset.loading;
    report('地図を準備しています…', false); mapBoot();
  };
  const go = function (){
    if (!box.isConnected) return;
    try {
      if (typeof L === 'undefined') { box.textContent = '地図が読めませんでした。下の表でご覧ください。'; return; }
      box.textContent = '';
      const m = L.map(box, { attributionControl: true, zoomControl: true, minZoom: 3, maxZoom: 19 })
        .setView([34.6900, 135.5000], 12);
      m._box = box; pinMap = m;
      mapResize(m);
      standWire_(m,box,mapGroups(mapRows()).hit.sort((a,b)=>b.rows.length-a.rows.length));
      mapBase(m,19,report);
      setTimeout(function (){ try { m.invalidateSize(); } catch (e) {} }, 200);
    } catch (e) { mapStop(); report('地図を表示できません。乗り場は一覧でも確認できます。', true); }
  };
  leafletReady().then(go, function (){ report('地図の部品を読み込めません。再読込するか、乗り場の一覧をご覧ください。', true); });
}


/* =============================================================
 *  いまアツい（ここから）
 *
 *  ★まーく様のご指示（2026/10/27）
 *    「大阪タクシー狙い目エリアで リアルタイムでの人の集中してる
 *      ところを割り出して 今はここがアツいポイントを、
 *      手軽にわかりやすく可視化できるようにしてください」
 *
 *  ★ここに出るのは「いま何人いるか」ではありません。
 *    自分たちの記録から出した
 *    「この曜日・この時間に、強かった場所」です。
 *    この2つを混ぜると、数字が嘘になります
 *    （CLAUDE.md「数字を出すときの決まり」）。だから言葉を分けます。
 *
 *  ★お金のかからないものだけで組んでいます。
 *    ・自分たちの乗車記録（Supabase・無料のまま）
 *    ・気象庁の天気（無料・登録なし・そのまま読める）
 *    どちらが読めなくても、残りはそのまま出ます。
 * ============================================================= */

/** これ未満の件数は「平均」と呼ばない（1件は、たまたまの1本） */
const HOT_MIN_N = 3;
let hotOrder = 'fare';
/** いまの時刻から、前後どれだけを「いま」とみなすか（時間） */
const HOT_WIN = 1;

/**
 * その夜が、どの種類の夜か。
 *   金土 … 週末の夜（終電後の動きがまるで違う）
 *   日   … 日曜の夜
 *   平日 … それ以外
 * ★営業日（夜のはじまりの日）で見ます。
 */
function dayKind(dateStr){
  return dayName(dateStr);
}

/*
 * 夜の見当を出しはじめる時刻。
 * ★17時にしました（ご指示・2026/12/06
 *   「6時をすぎた時点(AM06:30)で もうその後はしばらく営業終了になるので
 *     同じ日付の17:00からの、おすすめの時間帯に切り替わるように」）。
 *   17:00に出庫して、着くのが17:20〜17:40。朝6時をすぎたら、
 *   その日の17時からの見当に切り替わります（営業日も その日になります）。
 */
const HOT_FROM = 17;

/**
 * いまが、どの夜の何時か。
 *   h     … 記録と同じ数え方（0〜6時は 24時以降）
 *   ah    … 見当を引くときに使う時刻
 *   early … まだ乗務の時間ではない（昼・朝）
 *   clock … 画面に出す、普通の時計の字
 *
 * ★昼や朝に開いたときに「記録が足りません」だけが出ると、
 *   見ても何の役にも立ちません。
 *   その時間は、きょうの夜（18時台）の見当にそろえて出します。
 */
function hotNow(now){
  const instant = now || new Date();
  const osaka = new Date(instant.getTime() + 9 * 3600000);
  const hour = osaka.getUTCHours(), minute = osaka.getUTCMinutes();
  const h = (hour < 7 ? hour + 24 : hour) + minute / 60;
  const date = filterNightDate_(instant);
  const early = h < HOT_FROM;
  return { h, ah: early ? HOT_FROM : h, early,
    clock: pad(hour) + ':' + pad(minute), date, kind: dayKind(date), wd: WD[new Date(date + 'T00:00:00Z').getUTCDay()] };
}

/**
 * 時計は回るので、23時と翌1時は「2時間違い」。
 * 引き算だけだと 22時間違いになってしまうので、短いほうを取ります。
 */
function hotDist(a, b){
  let d = Math.abs(a - b) % 24;
  if (d > 12) d = 24 - d;
  return d;
}

/**
 * 並んだけれど、乗せずに離れた記録か（ご指摘・2026/12/08）。
 *  ★「そのほか」の欄に「離脱」と書いてあれば、それです。
 *    バラシ・関空・チケットと同じ見分け方なので、
 *    スプレッドシートにも台帳にも、新しい棚は要りません。
 */
function isLeave_(r){ return /離脱/.test(String((r && r.note) || '')); }

/*
 * ★★★ 並び始めた時刻（ご指摘・2026/12/08）
 *
 *   付け待ちで知りたいのは「何時に **並べば** よかったか」です。
 *   新地7番で 23:50 から40分 待って 0:30 に乗せた記録は、
 *   これまで「0:30ごろの実績」として数えていました。
 *   でも、同じ乗車をしたい人が行くべき時刻は **23:50** です。
 *   いま持っている「乗せた時刻」と「待ち分数」だけで直せます。
 *
 * ★待ち分数が「不明」のときは、乗せた時刻のまま使います
 *   （勝手に0分とみなすと、並び始めが遅いほうへ ずれます）。
 * ★0〜6時は その夜の続き（24〜30時）として数えます。
 *   引いた結果が 16時より前になることは、まずありません。
 */
function hotQueueAt_(r){
  if (isUnk(r.dep)) return null;
  const dep = +r.dep;
  if (!isFinite(dep)) return null;
  if (isUnk(r.wait)) return dep;             /* 待ちが不明なら、乗せた時刻のまま */
  const w = +r.wait;
  if (!isFinite(w) || w <= 0) return dep;
  let q = dep - (w / 60);
  if (q < 0) q += 24;                        /* 0時台から前へ戻ったとき */
  return q;
}

/** まん中の値（中央値）。平均より、たまたまの1本に振り回されません */
function medOf_(xs){
  if (!xs.length) return 0;
  const a = xs.slice().sort(function (x, y){ return x - y; });
  const m = Math.floor(a.length / 2);
  return (a.length % 2) ? a[m] : (a[m - 1] + a[m]) / 2;
}

/** 場所ごとにまとめる。返すのは割のいい順 */
function hotGroup(rs){
  rs = normalDemand_(rs);
  const m = Object.create(null);
  rs.forEach(function (r){
    const p = (r.place || '').trim();
    if (!p) return;
    (m[p] = m[p] || []).push(r);
  });
  /* ================================================================
   *  ★「不明」は、数に入れません（2026/11/17 に直しました）。
   *    ここだけ、金額が「不明」の記録を **0円**、
   *    待ちが「不明」の記録を **0分** として割っていました。
   *    金額の分からない記録が1本あるだけで、その乗り場の平均が
   *    実際より安く出ます。待ちも同じで、短く出ます。
   *    決まり（0円と「不明」は別もの）に反していました。
   *  ★avg と fare は、同じ「1本の平均金額」です。
   *    前は中身が違うのに、画面では どちらも「平均」と書いていて、
   *    同じ乗り場に 違う平均が2つ並んでいました。
   * ================================================================ */
  const mean = function (xs){
    return xs.length ? xs.reduce(function (x,y){ return x+y; }, 0) / xs.length : 0;
  };
  return Object.keys(m).map(function (p){
    const all = m[p];
    /* ★「乗せずに離脱」は、乗車ではありません（ご指摘・2026/12/08）。
         乗車の数・平均からは外し、**待機回数**のほうに数えます。
       ★待ち分数は、離脱のぶんも使います（並んだ時間は同じだからです）。 */
    const lv = all.filter(isLeave_);
    const a  = all.filter(function (r){ return !isLeave_(r); });
    const paid = a.filter(hasFare);
    const rt = paid.map(function (r){ return +r.fare || 0; });
    const wt = all.filter(function (r){ return !isUnk(r.wait); })
                .map(function (r){ return +r.wait || 0; });
    return { p: p, n: a.length, nights:new Set(paid.map(r=>r.date)).size, fareMedian:medOf_(rt),
      lvn: lv.length,         /* 乗せずに離れた回数 */
      wait_n: all.length,     /* 待機回数（乗せた＋離脱） */
      /* 乗せられた割合。離脱の記録が1件も無ければ、数えません（嘘になるため） */
      got: lv.length ? Math.round(a.length / all.length * 1000) / 10 : null,
      fn: rt.length,          /* 金額の分かっている本数（これが根拠の数） */
      wn: wt.length,          /* 待ちの分かっている本数 */
      avg:  mean(rt),
      fare: mean(rt),
      wait: mean(wt),
      /* ★待ちは **中央値** を出します（ご指摘・2026/12/08）。
           平均だと、1本の長い待ちに引っぱられて、実際より長く見えます。 */
      wmed: medOf_(wt) };
  }).filter(x=>x.fn >= HOT_MIN_N && x.nights >= 2)
    .sort((x,y)=>y.fareMedian - x.fareMedian || y.nights - x.nights || y.fn - x.fn);
}

/**
 * 「いま」に近い記録だけを拾って、場所ごとにまとめる。
 *   win      … 前後何時間までを「いま」とみなすか
 *   sameKind … 同じ種類の夜（金土／日／平日）だけに絞るか
 */
function hotPick(c, win, sameKind, rows){
  const R = (window.TNCalendar?.forecast?.(rows || visible(), c.date) || []).filter(function (r){
    if (!r.place || !r.date || (c.date && r.date > c.date)) return false;
    if (sameKind && dayKind(r.date) !== c.kind) return false;
    if (isUnk(r.dep)) return false;      // 時刻が不明なものは、見当に使えない
    /* ★「乗せた時刻」ではなく「並び始めた時刻」で数えます
         （ご指摘・2026/12/08）。行くべき時刻は、並び始めのほうです。 */
    const q = hotQueueAt_(r);
    if (q == null) return false;
    return hotDist(q, c.h) <= win;
  });
  return hotGroup(R);
}

/**
 * 出せるものを探す。きびしい条件から順に ゆるめていきます。
 * 返すのは { rows, basis, loose }
 *   rows  … 件数が足りている場所（信じていい並び）
 *   thin  … 件数が足りない場所（参考まで）
 *   basis … 何を根拠にしたかの一言。これを必ず画面に出します
 */
function hotBest(c, rows){
  const plan = [
    { win: HOT_WIN,     kind: true,  basis: c.kind + 'の夜・' + fmtT(c.h % 24) + 'の前後1時間' },
    { win: HOT_WIN + 1, kind: true,  basis: c.kind + 'の夜・前後2時間の記録' },
    { win: HOT_WIN + 1, kind: false, basis: '曜日を問わず・前後2時間の記録' }
  ];
  let last = { rows: [], thin: [], basis: plan[0].basis, loose: true };
  for (let i = 0; i < plan.length; i++) {
    const g = hotPick(c, plan[i].win, plan[i].kind, rows);
    /* ★★★ 数えるのは「金額の分かっている本数」です（ご指摘・2026/12/08）。
         前は記録の総数で見ていたので、3件のうち金額が分かるのが1件でも
         並びに出てしまい、**その1本が順位を決めて**いました。 */
    const okRows = g.filter(function (x){ return x.fn >= HOT_MIN_N; });
    const thin   = g.filter(function (x){ return x.fn <  HOT_MIN_N; });
    last = { rows: okRows, thin: thin, basis: plan[i].basis, loose: i > 0 };
    if (okRows.length) return last;
  }
  return last;
}

/** 夜の終わり（翌4時）。記録と同じ数え方です */
const HOT_TO = 28;

/**
 * いまから「翌4時」までの、1時間ごとの一番強かった場所。
 * ★3時間だけでは、夜のうしろ半分が見えません（ご指示・2026/11/12）。
 *   横に流して見る形にして、4時台まで出します。
 */
/*
 * ★「いまから翌4時まで」ではなく、**出せる時間を ぜんぶ** 出します
 *   （ご指示・2026/11/17「天気ですが、翌4時までとか別にいらないので
 *     (出勤前に、早めに予定確認したいばあいもあるので)
 *     表示できる分はすべて表示してください」）。
 *
 *   前は「いまの時刻」から先しか出していませんでした。
 *   出勤の前に見たときに、夜ぜんたいの流れが分かりませんでした。
 *   いまは 16時台から 翌5時台まで ひととおり見て、
 *   記録のそろった時間だけを並べます。
 */
const HOT_PLAN_FROM = 16;     /* 夕方の早い時間から */
const HOT_PLAN_TO   = 29;     /* 翌5時台まで */
function hotPlan(c, rows){
  const out = [];
  for (let h = HOT_PLAN_FROM; h <= HOT_PLAN_TO; h++) {
    const cc = { h: h, date: c.date, kind: c.kind };
    const g = hotPick(cc, HOT_WIN, true, rows).filter(function (x){ return x.fn >= HOT_MIN_N; });
    out.push({ h: Math.floor(h % 24), hh: h, top: g[0] || null });
  }
  return out;
}

/**
 * 近ごろの記録だけを拾う（ご指示・2026/11/12）。
 *   ・直近45営業日（当日を含む45日間）
 *   ・去年の同じ月
 * ★月が変われば、人の出方も変わります。
 *   1年ぶんを平らにならすと、いまの夜には当てはまりません。
 * ★足りなければ、呼んだ側で選択期間の全体に広げます（広げたことは画面に書きます）。
 */
function hotSeason(now){
  if (period.mode === PERIOD_DEF) return visible();
  const end = hotNow(now).date;
  const [year, month, day] = end.split('-').map(Number);
  const from = new Date(year, month - 1, day - 44);
  const start = from.getFullYear() + '-' + pad(from.getMonth() + 1) + '-' + pad(from.getDate());
  const lastYearMonth = (year - 1) + '-' + pad(month) + '-';
  return visible().filter(function (r){
    const date = String(r.date || '');
    return (date >= start && date <= end) || date.startsWith(lastYearMonth);
  });
}

/**
 * 天気の読み取り（気象庁の公開データ）。
 * ★読めなかったときは、黙って消えるのではなく「取れなかった」と出します。
 */
function jmaForecastNumber(value){
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function wxRead(j, now){
  try {
    const t0 = j[0].timeSeries[0].areas[0];
    const text = String(t0.weathers[0] || '').replace(/　+/g, ' ').trim();
    /*
     * ★どこの天気かを、必ず持ち歩きます（まーく様のご指摘・2026/11/10）。
     *     「降水確率とかは、どこを指してるのですか？
     *       具体的な場所が無いと分からないですし」
     *   気象庁が出しているのは「大阪府」一まとまりの予報で、
     *   市ごとの細かい差は、そもそも出ていません。
     *   それを書かずに数字だけ出すのは、不親切でした。
     */
    const area = (t0.area && t0.area.name) ? String(t0.area.name) : '大阪府';
    let pop = null, span = '';
    // ★降水確率は、timeSeries[1] の areas[0].pops に入っています
    //   （areas をはさむのを忘れると、いつまでも取れません）
    const ps = j[0].timeSeries[1];
    const pa = ps && ps.areas && ps.areas[0];
    if (pa && pa.pops && ps.timeDefines) {
      const nowMs = (now || new Date()).getTime();
      let at = -1;
      for (let i = ps.timeDefines.length - 1; i >= 0; i--) {
        if (new Date(ps.timeDefines[i]).getTime() <= nowMs) { at = i; break; }
      }
      if (at < 0) at = 0;
      pop = jmaForecastNumber(pa.pops[at]);
      /*
       * ★「いつの確率か」も書きます。
       *   気象庁の降水確率は6時間ごとです（0〜6／6〜12／12〜18／18〜24）。
       *   いま入っている枠を、そのまま書き出します。
       */
      const h = new Date(ps.timeDefines[at]).getHours();
      span = h + '〜' + ((h + 6) % 24 === 0 ? 24 : (h + 6)) + '時';
    }
    /*
     * ★このあと崩れる時刻も出します（まーく様のご指示・2026/11/10）。
     *     「この後に雨や台風など、天気が悪くなる予想時間も
     *       載せてもらえるととても便利だと思います」
     *   気象庁の降水確率は6時間ごとなので、
     *   これから先の枠をならべ、はじめて50%以上になる枠を知らせます。
     *   ★「何時何分から降る」は、気象庁からも出ていません。
     *     出せないものを出すと、空振りのもとになります。
     */
    const next = [];
    if (pa && pa.pops && ps.timeDefines) {
      const nowMs2 = (now || new Date()).getTime();
      for (let i = 0; i < ps.timeDefines.length; i++) {
        const st = new Date(ps.timeDefines[i]);
        if (st.getTime() + 6 * 3600000 <= nowMs2) continue;   // もう終わった枠
        const v = jmaForecastNumber(pa.pops[i]);
        if (v === null) continue;
        const h = st.getHours();
        const tomorrow = st.getDate() !== new Date(nowMs2).getDate();
        next.push({ h: h, pop: v,
          label: (tomorrow ? 'あす ' : '') + h + '〜' + ((h + 6) % 24 === 0 ? 24 : (h + 6)) + '時' });
        if (next.length >= 4) break;
      }
    }
    const worse = next.filter(function (x) { return x.pop >= 50; })[0] || null;
    const rain = /雨|雷|雪|みぞれ/.test(text) || (pop !== null && pop >= 50);
    /*
     * ★最高・最低の気温も取ります（ご指示・2026/11/12）。
     *   気象庁は、その日の分が終わると out してしまい、
     *   夕方には「あす」の分しか残りません。
     *   だから「本日」か「あす」かを、必ず一緒に持ち歩きます。
     *   黙って あすの気温を「本日」として出すのは、嘘になります。
     */
    let tmax = null, tmin = null, tday = '';
    const tsx = j[0].timeSeries[2];
    const ta  = tsx && tsx.areas && tsx.areas[0];
    if (ta && ta.temps && tsx.timeDefines) {
      const d0 = now || new Date();
      const td = d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate());
      const vs = [];
      for (let i = 0; i < tsx.timeDefines.length; i++) {
        const v = jmaForecastNumber(ta.temps[i]);
        if (v === null) continue;
        vs.push({ day: String(tsx.timeDefines[i]).slice(0, 10), v: v });
      }
      let pick = vs.filter(function (x){ return x.day === td; });
      tday = '本日';
      if (!pick.length) { pick = vs; tday = 'あす'; }
      if (pick.length) {
        const nums = pick.map(function (x){ return x.v; });
        tmax = Math.max.apply(null, nums);
        tmin = (nums.length > 1) ? Math.min.apply(null, nums) : null;
      }
    }
    return { ok: true, text: text, pop: pop, rain: rain, area: area, span: span,
             next: next, worse: worse, tmax: tmax, tmin: tmin, tday: tday };
  } catch (e) {
    return { ok: false };
  }
}

/** 天気のひとこと（短く。長い説明は読まれません） */
function wxLine(wx){
  if (!wx) return '気象庁の予報を読み込んでいます…';
  if (!wx.ok) return '気象庁の予報を取得できませんでした。';
  /*
   * ★「どこの」「いつの」を必ず付けます（ご指摘・2026/11/10）。
   *   数字だけ出すと、どこの話か分からず、当てにできません。
   */
  const area = wx.area ? wx.area + '　' : '';
  const pop = wx.pop == null ? '' : '（' + (wx.span ? wx.span + 'の' : '') +
    '降水確率 ' + wx.pop + '%）';
  return (wx.rain ? '☔ ' : '') + area + wx.text + pop;
}

/** 場所の名前で地図を探す（番地まで当てないので「探す」と書きます） */
function hotMap(place){
  return mapUrl(place);
}

/* ---- 画面 ---- */

/** 天気の記号と呼び名（Open-Meteo の番号から） */
function wcIcon(c){
  const n = typeof c === 'number' ? c : NaN;
  if (n === 0) return { e: '☀️', n: '快晴' };
  if (n === 1) return { e: '🌤', n: '晴れ' };
  if (n === 2) return { e: '⛅', n: '晴れ時々くもり' };
  if (n === 3) return { e: '☁️', n: 'くもり' };
  if (n === 45 || n === 48) return { e: '🌫', n: '霧' };
  if (n >= 51 && n <= 57) return { e: '🌦', n: '霧雨' };
  if (n >= 61 && n <= 67) return { e: '🌧', n: '雨' };
  if (n >= 71 && n <= 77) return { e: '🌨', n: '雪' };
  if (n >= 80 && n <= 82) return { e: '🌦', n: 'にわか雨' };
  if (n >= 85 && n <= 86) return { e: '🌨', n: 'にわか雪' };
  if (n >= 95) return { e: '⛈', n: '雷雨' };
  return { e: '🌡', n: '不明' };
}

/** 気象庁の日本語の天気から、記号を選ぶ（Open-Meteo が読めないとき用） */
function jpIcon(t){
  const v = String(t || '');
  if (/雷/.test(v)) return '⛈';
  if (/雪|みぞれ/.test(v)) return '🌨';
  if (/雨/.test(v)) return '🌧';
  if (/くもり|曇/.test(v)) return /晴/.test(v) ? '⛅' : '☁️';
  if (/晴/.test(v)) return '☀️';
  return '🌡';
}

/** 気温の字。取れないときは「—」（0度と不明は、別ものです） */
function tmp(v){ return (v === null || v === undefined || isNaN(v)) ? '—' : (Math.round(v) + '°'); }

/**
 * 1時間ごとの天気を読む（Open-Meteo・無料・鍵なし・課金の設定なし）。
 * ★気象庁は6時間ごとまでしか出していないので、
 *   乗務の時間を1時間ごとに見るには足りませんでした。
 * ★読めなくても止まりません。気象庁の予報に落とします。
 */
function omRead(j, now){
  try {
    const d  = now || new Date();
    const hy = j.hourly || {};
    const ts = hy.time || [];
    /* ★中身が無いときは「読めなかった」と返します。
         空っぽのまま出すと、気象庁ぶんにも落ちません。 */
    if (!ts.length) throw new Error('中身なし');
    const nowH = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()).getTime();
    /* 営業日（朝6時までは前の日の夜） */
    const biz  = (d.getHours() < 6) ? new Date(d.getTime() - 864e5) : d;
    /* ★17時〜翌4時で切るのを やめました（ご指示・2026/11/17
         「天気ですが、翌4時までとか別にいらないので
           (出勤前に、早めに予定確認したいばあいもあるので)
           表示できる分はすべて表示してください」）。
       いまの時間から先を、取れるだけ出します。 */
    const from = nowH;
    const end  = nowH + 30 * 3600 * 1000;
    const hours = [];
    for (let i = 0; i < ts.length; i++) {
      const q = String(ts[i]).split(/[-T:]/).map(Number);
      const t = new Date(q[0], q[1] - 1, q[2], q[3]).getTime();
      if (t < from || t > end) continue;
      const ic = wcIcon(hy.weather_code?.[i]);
      const pp = hy.precipitation_probability ? hy.precipitation_probability[i] : null;
      hours.push({ h: q[3], icon: ic.e, name: ic.n,
                   temp: hy.temperature_2m ? hy.temperature_2m[i] : null,
                   pop: (pp === null || pp === undefined) ? null : Math.round(pp),
                   now: t === nowH });
      if (hours.length >= 30) break;
    }
    /* 15分ごと（これから先の分だけ） */
    const q = [];
    const mq = j.minutely_15 || {};
    const mt = mq.time || [];
    for (let i = 0; i < mt.length; i++) {
      const w = String(mt[i]).split(/[-T:]/).map(Number);
      const tt = new Date(w[0], w[1] - 1, w[2], w[3], w[4] || 0).getTime();
      if (tt < d.getTime() - 15 * 60000) continue;
      const ic2 = wcIcon(mq.weather_code?.[i]);
      q.push({ lb: pad(w[3]) + ':' + pad(w[4] || 0), icon: ic2.e,
               temp: mq.temperature_2m ? mq.temperature_2m[i] : null,
               mm: mq.precipitation ? mq.precipitation[i] : null });
      if (q.length >= 24) break;
    }
    /* 日ごと（2週間ぶん） */
    const dys = [];
    const dd = j.daily || {};
    const dt = dd.time || [];
    for (let i = 0; i < dt.length; i++) {
      const ic3 = wcIcon(dd.weather_code?.[i]);
      dys.push({ d: String(dt[i]), icon: ic3.e,
                 max: (dd.temperature_2m_max || [])[i], min: (dd.temperature_2m_min || [])[i],
                 pop: (dd.precipitation_probability_max || [])[i] });
    }
    const cur = j.current || {};
    const ci  = wcIcon(cur.weather_code);
    const dl  = j.daily || {};
    const h0  = hours[0] || null;
    return { ok: true, icon: ci.e, name: ci.n, temp: cur.temperature_2m, q: q, days: dys,
             max: (dl.temperature_2m_max || [])[0], min: (dl.temperature_2m_min || [])[0],
             pop: h0 ? h0.pop : null, span: h0 ? (h0.h + '時台') : '',
             rain: /雨|雪|雷/.test(ci.n) || (h0 && h0.pop !== null && h0.pop >= 50),
             hours: hours };
  } catch (e) { return { ok: false }; }
}

/**
 * いまの天気（一番上。天気アプリと同じ並べ方）。
 * ★読み先を3つ持ち、取れたものだけで組み立てます。
 *   1つ落ちても、残りはそのまま出ます（全部が消えない形）。
 *   ・いまの気温 … 気象庁アメダス（大阪）
 *   ・最高／最低 … Open-Meteo、だめなら気象庁（その場合は「あす」と書く）
 *   ・天気と降水 … 気象庁の予報、だめなら Open-Meteo
 */
function wxNowHTML(){
  const o = (hotOm && hotOm.ok) ? hotOm : null;
  const w = (hotWx && hotWx.ok) ? hotWx : null;
  const a = (hotAmd && hotAmd.ok) ? hotAmd : null;
  if (!o && !w && !a) {
    return '<div class="wx">' + esc(wxLine(hotWx)) + '</div>' + radarBtn();
  }
  const icon = o ? o.icon : jpIcon(w && w.text);
  const name = w ? w.text : (o ? o.name : '天気を取得できませんでした');
  const temp = a ? a.temp : (o ? o.temp : null);
  const tday = o ? '本日' : (w && w.tday ? w.tday : '');
  const tmax = o ? o.max : (w ? w.tmax : null);
  const tmin = o ? o.min : (w ? w.tmin : null);
  const pop  = w && w.pop !== null && w.pop !== undefined ? w.pop : (o ? o.pop : null);
  const span = w && w.span ? w.span : (o ? o.span : '');
  const rain = w ? w.rain : (o ? o.rain : false);
  return '<div class="wxnow">' +
    '<div class="wxic">' + icon + '</div>' +
    '<div class="wxmain"><b>' + tmp(temp) + '</b><span>' + esc(name) + '</span></div>' +
    '<div class="wxside">' +
      '<div>' + esc(tday) + ' 最高 <b class="hi">' + tmp(tmax) + '</b>' +
      '　最低 <b class="lo">' + tmp(tmin) + '</b></div>' +
      '<div>降水 <b>' + (pop === null || pop === undefined ? '—' : pop + '%') + '</b>' +
      (span ? '（' + esc(span) + '）' : '') + '</div>' +
    '</div></div>' +
    '<div class="wxtip">' + (rain ? '☔ 雨です。乗り場とビルの前が強くなります。'
                                  : '傘は要りません。足で稼ぐ夜になります。') + '</div>' +
    radarBtn();
}

/* ★天気の細かさ（ご指示・2026/11/12）
     「できれば、5分ごと、1時間ごと、今日明日、2週間 で切り替えできませんか？」
   ★15分ごとが、無料で取れる一番細かい刻みです。5分ごとは出ていないので、
     出せないものを「5分」と書かず、正直に「15分」と書きます。 */
const WX_SPANS = [
  { k: 'm15', n: '15分' }, { k: 'h1', n: '1時間' },
  { k: 'd2',  n: '当日と過去7日間' }, { k: 'd14', n: '2週間' }
];
let wxSpan = 'h1';

/** 15分ごと（これから6時間ぶん） */
function omQuarter(o){
  const q = o.q || [];
  return q.slice(0, 24);
}
/** 日ごと（今日から n 日ぶん） */
function omDays(o, n){
  return (o.days || []).slice(0, n);
}

/** 1時間ごとの天気（いまから先を、取れるだけ）。横に流して見ます */
function wxHoursHTML(){
  const o = hotOm;
  if (!o || !o.ok) return wxNextHTML(hotWx);
  const tabs = '<div class="chips wxsp">' + WX_SPANS.map(function (x){
    return '<button class="chip ' + (wxSpan === x.k ? 'on' : '') + '" data-wxsp="' + x.k + '">' +
      x.n + '</button>';
  }).join('') + '</div>';

  let cells = '', note = '';
  if (wxSpan === 'm15') {
    const q = omQuarter(o);
    if (!q.length) return tabs + '<p class="note">15分ごとの分が、いま取れていません。</p>';
    cells = q.map(function (x){
      const rain = (x.mm !== null && x.mm !== undefined && x.mm > 0);
      return '<div class="wxh">' +
        '<small>' + esc(x.lb) + '</small><div class="wi">' + x.icon + '</div>' +
        '<b>' + tmp(x.temp) + '</b>' +
        '<span class="' + (rain ? 'rain' : '') + '">' +
        (x.mm === null || x.mm === undefined ? '—' : (Math.round(x.mm * 10) / 10) + 'mm') +
        '</span></div>';
    }).join('');
    note = 'これから6時間を15分ごとに。数字は雨の量（mm）です。';
  } else if (wxSpan === 'd2' || wxSpan === 'd14') {
    const n = (wxSpan === 'd2') ? 2 : 14;
    const ds = omDays(o, n);
    if (!ds.length) return tabs + '<p class="note">日ごとの分が、いま取れていません。</p>';
    cells = ds.map(function (x){
      const hot = (x.pop !== null && x.pop !== undefined && x.pop >= 50);
      return '<div class="wxh wide ' + dayCls(x.d) + '">' +
        '<small>' + esc(fmtD(x.d)) + '</small><div class="wi">' + x.icon + '</div>' +
        '<b>' + tmp(x.max) + '<i>' + tmp(x.min) + '</i></b>' +
        '<span class="' + (hot ? 'rain' : '') + '">' +
        (x.pop === null || x.pop === undefined ? '—' : x.pop + '%') + '</span></div>';
    }).join('');
    note = (n === 2 ? '今日と明日。' : 'これから2週間。') + '上が最高、下が最低の気温です。';
  } else {
    if (!o.hours.length) return tabs + '<p class="note">1時間ごとの分が、いま取れていません。</p>';
    cells = o.hours.map(function (x){
      const pop = (x.pop === null) ? '—' : (x.pop + '%');
      return '<div class="wxh' + (x.now ? ' now' : '') + '">' +
        '<small>' + x.h + '時</small><div class="wi">' + x.icon + '</div>' +
        '<b>' + tmp(x.temp) + '</b>' +
        '<span class="' + (x.pop !== null && x.pop >= 50 ? 'rain' : '') + '">' + pop + '</span>' +
        '</div>';
    }).join('');
    note = 'いまから先を、取れるだけ出しています。';
  }
  /* ★ここも、横に流すのをやめて折り返します（ご指示・2026/12/04）。
       動かないものに「横にスクロールできます」と書かないよう、
       注意書きからも その一文を外しました。 */
  return tabs + '<div class="wxhs">' + cells + '</div>' +
         '<p class="note">' + note + '</p>';
}

/**
 * 雨雲レーダー（いまの雨）を、画面の中に出します。
 *
 * ★まーく様のご指示（2026/11/12）
 *   「リアルタイムの雨雲レーダーも、webサイト上に載せられるのなら
 *     大変ありがたいです」
 *
 * ★地図は OpenStreetMap、雨雲は 気象庁のナウキャスト。どちらも無料・鍵なしです。
 *   読めなくても、下の「気象庁で見る」ボタンは残ります（止まらない形）。
 */
function radarCard(){
  /*
   * ★まーく様のご指示（2026/11/15）
   *   「現在～3時間後のリアルタイムを映すようにしてください」
   *   「もっと、地図ではなく、雨雲マップっぽいものはないのでしょうか」
   *
   * ★出しているもの（どれも気象庁・無料・鍵なし・課金の設定なし）
   *   ・いま 〜 1時間後 … 高解像度降水ナウキャスト（5分きざみ）
   *   ・1時間後 〜 3時間後 … 降水15時間予報（1時間きざみ）
   * ★下じきの地図は、色を落として暗くしています。
   *   道や店の名前が目立つと、雨雲が見えにくいためです。
   */
  return '<div class="card"><h2>雨雲レーダー</h2>' +
    /* ★ここに「3時間後まで」と決め打ちで書いていたため、
         実際には1時間ぶんしか出ていないのに、3時間と書いていました
         （ご指摘・2026/11/16「本当に3時間進んでますか？
           1時間程度しか進んでいるように見えませんが？
           矛盾したことは全ページ通して絶対に書かないでください」）。
       いまは、出せた こま を数えてから、ここに書き直します。 */
    '<p class="note" id="radarRange">読み込んでいます…</p>' +
    /* ★雨が無いときに何も映らないと「壊れている」と思わせます。1行だけ残します。 */
    '<p class="note">雨が降っていないときは、地図だけが映ります。</p>' +
    '<div id="radarMap" class="radarmap wxmap">読み込んでいます…</div>' +
    '<div class="rdrbar"><b id="radarTime">読み込んでいます…</b>' +
    '<span id="radarWhen"></span></div>' +
    '<div class="rdrleg">' + RADAR_LEG.map(function (x){
      return '<span><i style="background:' + x[1] + '"></i>' + x[0] + '</span>';
    }).join('') + '<small>mm/h</small></div>' +
    '<div class="actions rdr">' +
    '<button class="mini" id="radarPlay">とめる</button>' +
    '<button class="mini" id="radar">気象庁で見る</button></div></div>';
}
/* 気象庁の雨の強さの色（降水強度 mm/h）。本家と同じ並びです */
const RADAR_LEG = [['1','#A0D2FF'], ['5','#218CFF'], ['10','#0041FF'],
  ['20','#FAF500'], ['30','#FFB900'], ['50','#FF5000'], ['80','#B40068']];

/* 地図を出す係。1枚の画面に1回だけ組み立てます */
let radarMap = null;
/* ★ほかの画面に移ったら、こま送りを止めます。
     止めないと、見ていないのに ずっと動き続けて、電池を食います。 */
function radarStop(){
  try { if (radarMap && radarMap._radarTimer) clearInterval(radarMap._radarTimer); } catch (e) {}
  if (radarMap) { try { radarMap.remove(); } catch (e) {} }
  radarMap = null;
}
/* 気象庁の時刻の字（20261113070500＝世界の時刻）を、日本の時刻に直します */
function jmaDate(v){
  const t = String(v || '');
  if (t.length < 12) return null;
  return new Date(Date.UTC(+t.slice(0,4), +t.slice(4,6) - 1, +t.slice(6,8),
                           +t.slice(8,10), +t.slice(10,12)));
}
function jmaHM(v){
  const d = jmaDate(v);
  return d ? (pad(d.getHours()) + ':' + pad(d.getMinutes())) : '';
}
/** 「いま」「30分後」「2時間後」のような言い方にします */
function radarWhen(v, base){
  const d = jmaDate(v); if (!d) return '';
  const m = Math.round((d.getTime() - base.getTime()) / 60000);
  if (m <= 2 && m >= -7) return 'いま';
  if (m < 0) return (-m) + '分前';
  if (m < 60) return m + '分後';
  const h = Math.round(m / 60);
  return (m % 60 === 0 ? h + '時間後' : (Math.floor(m / 60) + '時間' + (m % 60) + '分後'));
}

/* 日本時刻の Date を、気象庁の字（20261116013000＝世界の時刻）に直します */
function jmaStamp(d){
  const u = new Date(d.getTime());
  return String(u.getUTCFullYear()) + pad(u.getUTCMonth() + 1) + pad(u.getUTCDate()) +
         pad(u.getUTCHours()) + pad(u.getUTCMinutes()) + '00';
}

function radarBoot(){
  const box = document.getElementById('radarMap');
  if (!box) { radarStop(); return; }
  if ((radarMap && radarMap._box === box) || box.dataset.loading) return;
  radarStop();
  box.dataset.loading = '1';

  const go = function (){
    if (!box.isConnected) return;
    try {
      if (typeof L === 'undefined') { box.textContent = '地図が読めませんでした。下のボタンから見られます。'; return; }
      box.textContent = '';
      /* ★ひらき（拡大率）は 10 にします（ご指示・2026/11/17
           「雨雲レーダーの拡大率、これくらいを、デフォルトにしてください」）。
         9 だと広すぎて、大阪市のあたりが小さくしか映りませんでした。 */
      const m = L.map(box, { attributionControl: true, zoomControl: true }).setView([34.7025, 135.4959], 10);
      /* ★下じきは、色を落として暗くします（className で見た目を変えます）。
           道や店の名前が目立つと、雨雲のほうが見えなくなります。 */
      /* ★雨雲は、別の「層」に置きます。
           下じきの地図だけを暗くしたいのですが、絵の1枚ずつに色づけをすると、
           絵と絵のつぎ目に 細い線が出てしまいます
           （ご指摘・2026/11/16「この白い線はなんですか？」）。
           層ごと まとめて暗くすれば、つぎ目は出ません。 */
      m.createPane('rain');
      m.getPane('rain').style.zIndex = 450;
      mapResize(m);
      mapBase(m, 15);
      /*
       * ★下じきの地図は、上から「幕」をかけて暗くします。
       *   前は 地図そのものに色づけ（filter）をしていましたが、
       *   絵と絵のつぎ目に 細い線が出ていました
       *   （ご指摘・2026/11/16「この白い線はなんですか？」）。
       *   幕は1枚の板なので、つぎ目ができません。
       *   雨雲は幕より上の層に置くので、暗くなりません。
       */
      try {
        const mp = m.getPane('mapPane');
        const v1 = document.createElement('div'); v1.className = 'mapveil v1';
        const v2 = document.createElement('div'); v2.className = 'mapveil v2';
        mp.appendChild(v1); mp.appendChild(v2);
      } catch (e) {}
      m._box = box; radarMap = m;

      const J = 'https://www.jma.go.jp/bosai/jmatile/data/';
      const get = function (u){
        return fetch(u, { cache: 'no-store' }).then(function (r){ return r.json(); })
          .catch(function (){ return []; });
      };
      /*
       * ★「いま」から「3時間後」までを、1本につなげます。
       *   1つ落ちても、残りは出します（止まらない形）。
       */
      /* その こま の絵が、ほんとうに置いてあるかを1枚だけ確かめます。
           気象庁は、表に出てから少しのあいだ 絵が無いことがあります。
           確かめずに使うと、その時間ぶんが まるごと白くなります。 */
      const tileOK = function (b, v){
        return fetch(J + 'rasrf/' + b + '/none/' + v + '/surf/rasrf/8/223/101.png',
                     { cache: 'no-store' })
          .then(function (r){ return !!r.ok; }).catch(function (){ return false; });
      };
      Promise.all([
        get(J + 'nowc/targetTimes_N1.json'),     /* いま（実測） */
        get(J + 'nowc/targetTimes_N2.json'),     /* 〜1時間後（5分きざみ） */
        get(J + 'rasrf/targetTimes.json')        /* 1時間後から先（1時間きざみ） */
      ]).then(async function (res){
        const n1 = res[0] || [], n2 = res[1] || [], rs = res[2] || [];
        if (!n1.length && !n2.length) throw new Error('時刻が取れない');
        const now = jmaDate((n1[0] || n2[0] || {}).validtime) || new Date();
        const fr = [];
        /* ① いま */
        if (n1[0]) fr.push({ b: n1[0].basetime, v: n1[0].validtime, k: 'nowc' });
        /* ② 〜1時間後。10分きざみにして、こまを増やしすぎません */
        const bt2 = (n2[0] || {}).basetime;
        n2.filter(function (x){ return x.basetime === bt2; })
          .map(function (x){ return x.validtime; })
          .sort()
          .forEach(function (v){
            const d = jmaDate(v); if (!d) return;
            const mi = Math.round((d.getTime() - now.getTime()) / 60000);
            if (mi > 0 && mi <= 60 && mi % 10 === 0) fr.push({ b: bt2, v: v, k: 'nowc' });
          });
        /*
         * ③ 1時間後から 3時間ほど先まで（降水短時間予報）
         *
         * ★ここが、ずっと空っぽでした（ご指摘・2026/11/16
         *     「本当に3時間進んでますか？1時間程度しか進んでいるように見えませんが？」）。
         *   気象庁の表には、**ちょうどの時刻**と**30分の時刻**の2つの出し元が
         *   混じっています。ちょうどの時刻のほうは、
         *   いまから7時間より先の絵しか持っていません。
         *   前は、ならびの1番目（＝ちょうどの時刻）をそのまま使っていたため、
         *   1〜3時間後の こま が1枚も作れず、1時間ぶんで止まっていました。
         * ★いまは「30分の時刻」の出し元を使います。
         *   1時間後から6時間後まで、1時間ごとに持っています。
         * ★表に出たばかりの出し元は、まだ絵が置かれていないことがあるので、
         *   1枚 試してから使います。だめなら30分前の出し元に下がります。
         */
        const base30 = (function (){
          const L = {};
          rs.forEach(function (x){ (L[x.basetime] = L[x.basetime] || []).push(x.validtime); });
          const ks = Object.keys(L).filter(function (b){
            return /3000$/.test(b) && L[b].length > 1;
          }).sort();
          return ks.length ? ks[ks.length - 1] : '';
        })();
        if (base30) {
          const b0 = jmaDate(base30);
          /* 新しいほうから順に、絵が置いてある出し元をさがします（3つまで） */
          for (let back = 0; back < 3; back++) {
            const bd = new Date(b0.getTime() - back * 30 * 60000);
            const bs = jmaStamp(bd);
            const vs = [];
            for (let h = 1; h <= 6; h++) {
              const vd = new Date(bd.getTime() + h * 60 * 60000);
              const mi = Math.round((vd.getTime() - now.getTime()) / 60000);
              /* いま〜1時間後は ナウキャストで出しているので、その先だけ。
                 3時間後を必ず越えるところまで入れます（215分） */
              if (mi > 60 && mi <= 215) vs.push(jmaStamp(vd));
            }
            if (!vs.length) continue;
            /* eslint-disable no-await-in-loop */
            const okTile = await tileOK(bs, vs[0]);
            if (!okTile) continue;
            vs.forEach(function (v){ fr.push({ b: bs, v: v, k: 'rasrf' }); });
            break;
          }
        }
        if (radarMap !== m || !box.isConnected) return;
        if (!fr.length) throw new Error('こまが作れない');

        /* ★出せた所までを、そのまま書きます（決め打ちで「3時間」と書かない） */
        {
          const rg = document.getElementById('radarRange');
          const lastv = jmaDate(fr[fr.length - 1].v);
          if (rg && lastv) {
            rg.textContent = 'いまから ' + radarWhen(fr[fr.length - 1].v, now) +
              ' までの雨雲です（' + fr.length + 'こま）。指で動かせます。';
          }
        }

        /* こまは先にぜんぶ地図へ置いて、見せる1枚だけ濃くします */
        const lay = fr.map(function (o){
          const u = (o.k === 'rasrf')
            ? J + 'rasrf/' + o.b + '/none/' + o.v + '/surf/rasrf/{z}/{x}/{y}.png'
            : J + 'nowc/'  + o.b + '/none/' + o.v + '/surf/hrpns/{z}/{x}/{y}.png';
          return L.tileLayer(u, { opacity: 0, maxZoom: 15, maxNativeZoom: 10,
            pane: 'rain', className: 'rainlay', attribution: '気象庁' }).addTo(m);
        });
        let i = 0;
        const show = function (){
          lay.forEach(function (t, k){ try { t.setOpacity(k === i ? .85 : 0); } catch (e) {} });
          const el = document.getElementById('radarTime');
          const wh = document.getElementById('radarWhen');
          if (el) el.textContent = jmaHM(fr[i].v);
          if (wh) wh.textContent = radarWhen(fr[i].v, now) +
            (fr[i].k === 'rasrf' ? '（予想）' : (i === 0 ? '（実測）' : '（予想）'));
        };
        show();
        const tick = function (){ i = (i + 1) % fr.length; show(); };
        /* いまの絵は、少し長めに見せます（そこが知りたい所なので） */
        m._radarTimer = setInterval(function (){
          if (i === 0) { m._radarHold = (m._radarHold || 0) + 1;
            if (m._radarHold < 3) return; m._radarHold = 0; }
          tick();
        }, 600);
        const pb = document.getElementById('radarPlay');
        if (pb) pb.onclick = function (){
          if (m._radarTimer) { clearInterval(m._radarTimer); m._radarTimer = null;
            pb.textContent = 'うごかす'; i = 0; show(); }
          else { m._radarTimer = setInterval(tick, 600); pb.textContent = 'とめる'; }
        };
      }).catch(function (){
        if (radarMap !== m || !box.isConnected) return;
        const el = document.getElementById('radarTime');
        if (el) el.textContent = '雨雲が読めませんでした';
      });

      setTimeout(function (){ try { m.invalidateSize(); } catch (e) {} }, 200);
    } catch (e) { box.textContent = '地図が読めませんでした。下のボタンから見られます。'; }
  };
  leafletReady().then(go, function (){
    if (box.isConnected) box.textContent = '地図が読めませんでした。下のボタンから見られます。';
  });
}

/* 今夜の残りを30分刻みで調べる。各候補の運賃・待ち・本数は、
   表示した時間帯に実際に並び始めた同じ記録だけで計算する。 */
function hotUpcoming_(c, rows){
  const start = Math.round(c.ah * 60), end = 31 * 60;
  const timed = [];
  for (const r of window.TNCalendar?.forecast?.(rows, c.date) || []){
    if (!r.place || !r.date || r.date >= c.date || isUnk(r.wait) ||
        !Number.isFinite(+r.wait) || +r.wait < 0) continue;
    const q = hotQueueAt_(r);
    if (q == null) continue;
    let minute = Math.round(q * 60);
    if (minute < 7 * 60) minute += 24 * 60;
    if (minute >= start && minute < end) timed.push({ minute, r });
  }
  if (!timed.length) return [];
  const slots = [];
  let from = start;
  while (from < end && slots.length < 2){
    const to = Math.min(from + 60, end);
    const observed = timed.filter(x => x.minute >= from && x.minute < to);
    const group = hotGroup(observed.map(x => x.r)).filter(x => x.fn >= HOT_MIN_N);
    if (group.length) {
      for (const x of group){
        const starts = observed.filter(({r}) => r.place.trim() === x.p && !isLeave_(r) && hasFare(r));
        x.startMinute = Math.round(medOf_(starts.map(item => item.minute)));
        x.pickupMinute = Math.round(medOf_(starts.map(item => item.minute + Number(item.r.wait))));
        x.fareMedian = medOf_(starts.map(item => Number(item.r.fare)));
        const dates = new Set(starts.map(item => item.r.date));
        x.nights = dates.size;
        x.latest = [...dates].sort().pop();
      }
      slots.push({ from, to, rows: group });
      from = to;
    } else {
      from = (Math.floor(from / 30) + 1) * 30;
    }
  }
  return slots;
}
function hotWindowLabel_({ from, to }){
  return hotClock_(from) + '〜' + hotClock_(to);
}
function hotClock_(minute){
  return (minute >= 1440 ? '翌' : '') + fmtT((minute % 1440) / 60);
}

function hotRankRows_(rows, waitFirst){
  if (!waitFirst) return rows;
  return rows.filter(x => x.wn >= HOT_MIN_N)
    .sort((a, b) => a.wmed - b.wmed || b.wn - a.wn || b.avg - a.avg);
}

function hotStandSources_(){
  return '<p class="note">乗り場の現在の待機台数は取得していません。大阪タクシーセンターの公式案内で乗場の位置を確認できます。</p><div class="actions">' +
    '<a class="mini" href="https://www.osaka-tc.or.jp/take_place.html" target="_blank" rel="noopener">北新地・南地の乗場規制図</a>' +
    '<a class="mini" href="https://www.osaka-tc.or.jp/chief_stand.html" target="_blank" rel="noopener">主要ターミナルの乗場案内</a></div>';
}

/* 記録の先頭に、これから並べる時間帯と上位3か所を出す。 */
function hotNowCard_(now, detailed = false){
  /* ★now は、検査のときだけ渡します（ふだんは「いま」） */
  try {
    const c = hotNow(now);
    let slots = hotUpcoming_(c, hotSeason(now));
    const near = slots.length > 0;
    if (!near) slots = hotUpcoming_(c, visible());
    const day = (DAY_CHIPS.find(d => d.k === onlyDay) || {}).n || '全曜日';
    if (!slots.length){
      if (!detailed) return '';
      return '<div class="card"><h2>これから並ぶと良い所</h2><p>' +
        esc(day) + '・' + esc(periodLabel()) + 'には、今夜の残り時間帯で候補を出せる実績がありません。</p>' +
        '<p class="note">乗り場ごとに、特別日や催事・バラシを除く同じ1時間帯で、過去2営業日以上・乗車3件以上必要です。' +
        '運賃・乗車時刻・待ち時間が分かる記録を使います。上の絞り込みで曜日や期間を変えて確認できます。</p>' +
        hotStandSources_() + '</div>';
    }
    const got = slots[0];
    const when = near && period.mode !== PERIOD_DEF ? periodLabel() + 'のうち直近45日・前年同月' : periodLabel();
    const waitRows = got.rows.filter(x => x.wn >= HOT_MIN_N);
    const canCompare = waitRows.some(x => x.wmed !== waitRows[0].wmed);
    const waitFirst = canCompare && hotOrder === 'wait';
    const ranked = hotRankRows_(got.rows, waitFirst);
    const order = canCompare
      ? '<div class="chips hotorder" role="group" aria-label="候補の並び順">' +
        [['fare', '運賃中央値順'], ['wait', '待ちが短い順']].map(([key, label]) =>
          '<button type="button" class="chip' + (hotOrder === key ? ' on' : '') +
          '" data-hotorder="' + key + '" aria-pressed="' + (hotOrder === key) + '">' +
          label + '</button>').join('') + '</div>'
      : '';
    const unit = text => '<span class="wrap-unit">' + esc(text) + '</span>';
    const cards = ranked.slice(0, 3).map(function (x, i){
      const fare = yen(x.fareMedian);
      const wait = x.wn ? Math.round(x.wmed) + '分' : UNK;
      const detail = waitFirst
        ? unit('待ちあり ' + x.wn + '件・') + unit('中央値 ' + fare) + unit('（金額あり' + x.fn + '件）')
        : unit('金額あり ' + x.fn + '件／' + x.n + '件・') + unit('待ち ' + wait) + (x.wn ? unit('（' + x.wn + '件）') : '');
      return '<a class="hotc' + (i === 0 ? ' top' : '') + '" href="' + hotMap(x.p) +
        '" target="_blank" rel="noopener">' +
        '<small>' + (i + 1) + '位</small><b>📍' + esc(x.p) + '</b>' +
        '<div class="hv"><i>' + (waitFirst ? '待ち中央値' : '運賃中央値') + '</i>' +
          (waitFirst ? wait : fare) + '</div><div class="hs"><strong class="wrap-unit">並び始め ' +
          hotClock_(x.startMinute) + 'ごろ</strong> ' + unit('→ 乗車 ' + hotClock_(x.pickupMinute) + 'ごろ') + '<br>' + detail +
          '<br>' + unit('平均運賃 ' + yen(x.avg) + '・') + unit(x.nights + '営業日の実績') +
          (detailed ? unit('（最終 ' + x.latest.replace(/-/g, '/') + '）') : '') +
          (x.got == null ? '' : '<br>並んで乗せられた ' + unit(x.got + '%') + unit('（' +
              x.n + '／' + x.wait_n + '回）')) + '</div>' +
        '</a>';
    }).join('');
    const later = slots[1];
    const next = later && hotRankRows_(later.rows, waitFirst)[0];
    return '<div class="card"><h2>これから並ぶと良い所</h2>' +
      '<p><b>並び始め ' + hotWindowLabel_(got) + '</b></p>' +
      order + '<div class="hot">' + cards + '</div>' +
      (next ? '<p class="note">次の候補　<b><span class="wrap-unit">' + hotWindowLabel_(later) + '</span> ' +
        '<a class="wrap-unit" href="' + esc(hotMap(next.p)) + '" target="_blank" rel="noopener">📍' + esc(next.p) + '</a></b>' +
        '<span class="wrap-unit">（' + (waitFirst ? '待ち中央値 ' + Math.round(next.wmed) + '分' : '平均 ' + yen(next.avg)) +
        '／</span><span class="wrap-unit">' + (waitFirst ? next.wn + '件' : '金額あり' + next.fn + '件') + '）</span></p>' : '') +
      '<p class="note">' + esc(fmtD(c.date)) + '営業分。' + esc(day) + '・' + esc(when) +
      '。並び始め・乗車の目安は、同じ過去の乗車3件以上から求めた各時刻の中央値です。' +
      '待ち不明は除外。待ちは離脱も含む中央値です。</p>' +
      (detailed ? hotStandSources_() : '') + '</div>';
  } catch (e) { return ''; }
}

function paneHot(now){
  // ★now は、検査のときだけ渡します（ふだんは「いま」）
  const c = hotNow(now);
  // ★見当を引くときは ah（乗務の時間でなければ18時台）を使います
  const cc = { h: c.ah, date: c.date, kind: c.kind };

  /* ★まず「直近45日・前年同月」の記録で見ます（ご指示・2026/11/12）。
       足りなければ選択期間内で広げ、広げたことを画面に書きます。 */
  const sel = hotSeason(now);
  let got = hotBest(cc, sel), near = true;
  if (!got.rows.length) { got = hotBest(cc); near = false; }
  const plan = hotPlan(cc, near ? sel : null);
  const mx = Math.max.apply(null, got.rows.map(function (x){ return x.fareMedian; }).concat([1]));
  const when = near && period.mode !== PERIOD_DEF ? periodLabel() + 'のうち直近45日・前年同月' : periodLabel();

  /*
   * ★並びは、まーく様のご指示のとおりです（2026/11/13）。
   *     「11/13(金) 05:27 金土の夜 は ページの中で1番上にして出してみてください
   *       その下に 翌4時までの予想
   *       その下に この時間に強い場所(今の時間帯に強い場所に直してください)」
   *   天気は、その下に回します。
   */
  /* ★雨雲レーダーも、やめました（ご指示・2026/11/25
       「雨雲レーダーはいらないので、除外してください」）。
     天気は【記録】の一番上の絵に、必要最低限だけ出ています。
     radarCard の中身は消していません（戻したくなったら呼ぶだけです）。 */
  const head = '';

  /*
   * ★一番上は「いま、どこへ行くか」です（ご指摘・2026/11/24
   *     「とにかくタクシードライバーであれば知りたい要素について、
   *       どう操作したら良いのか全く分かりません」）。
   *
   *   天気を一番上に置いていたので、この画面を開いても
   *   肝心の「どこへ行くか」が ずっと下にありました。
   *   天気は、いまは【記録】の一番上の絵にも出ています。
   *   ここでは、行き先のあとに回します。
   */
  const clock = '<div class="card"><h2>' + esc(fmtD(c.date)) + ' ' + esc(c.clock) +
    '<span class="nowk">' + esc(c.kind) + 'の夜</span></h2>' +
    '<p class="note">いまの時刻に合わせた、並び始めの実績です。催事・バラシ・特別日を除く2営業日以上、計3件以上の運賃中央値順です。待ちは中央値です。' +
    (c.early ? '（乗務前なので ' + HOT_FROM + '時台から）' : '') +
    '記録からの傾向です。</p>' +
    filterChips();

  /*
   * ★記録がたまっていないときは、**何も並べません**（ご指示・2026/11/16
   *     「だから、データとして溜まってない状態なら非表示にしてください」）。
   *
   *   前は、大きな空の箱と「参考（件数が足りません）：○○ 1件・…」まで
   *   出していました。1件は たまたまの1本なので、出してはいけない数です。
   *   「読むときの注意」も、読むものが無いのに出していました。
   *
   * ★残すのは、しぼり込みの操作だけです。
   *   これまで消すと、曜日や期間を変えて 出し直すことができなくなります。
   *   （この画面の絵は「日・祝」でしぼったまま、月曜に見ておられました）
   */
  if (!got.rows.length) {
    /* ★見出しごと出しません（ご指示・2026/11/16
         「記録が足りないなら、見出し含めて非表示にしてください」）。
       日づけと時刻の見出しを出すと、中身があるように見えてしまいます。
       絞り込みの操作だけは残します（曜日や期間を変えて出し直せるように）。 */
    return '<div class="card">' +
      '<p class="note">' +
      (filtOn() ? 'この絞り込みでは、まだ記録が足りません。'
                : 'この時間は、まだ記録が足りません。') + '</p>' +
      filterChips() + '</div>' +
      hotPlanCard(plan, c.early, c.early ? -1 : Math.floor(c.h)) + head;
  }

  /* ★カードごと押すと、地図が開きます（ご指示・2026/11/12） */
  const cards = got.rows.slice(0, 3).map(function (x, i){
    return '<a class="hotc' + (i === 0 ? ' top' : '') + '" href="' + hotMap(x.p) +
      '" target="_blank" rel="noopener">' +
      '<small>' + (i + 1) + '位' + '</small>' +
      '<b>📍' + esc(x.p) + '</b>' +
      '<div class="hv"><i>運賃中央値</i>' + (x.fn ? yen(x.fareMedian) : UNK) + '</div>' +
      /* ★同じ「平均」を2つ並べないようにしました（2026/11/17）。
           上の数と下の数が 違っていて、どちらを見ればよいのか
           分からない形になっていました。 */
      '<div class="hs">金額あり ' + x.fn + '件／' + x.n + '件・待ち ' +
        (x.wn ? Math.round(x.wmed) + '分（' + x.wn + '件）' : UNK) + '</div>' +
      '</a>';
  }).join('');

  const bars = got.rows.slice(0, 8).map(function (x){
    return '<tr><td>' + placeLink(x.p) + '</td><td class="n">' + x.fn + '</td>' +
      '<td class="n" style="color:var(--meter)">' + (x.fn ? yen(x.fareMedian) : UNK) + '</td>' +
      '<td><div class="bar" style="width:' + Math.max(3, x.fareMedian / mx * 100) + '%"></div></td>' +
      '<td class="n">' + (x.wn ? Math.round(x.wmed) + '分' : UNK) + '</td></tr>';
  }).join('');

  return clock +
    '<div class="hot">' + cards + '</div>' +
    '<div class="note" style="margin:12px 0 0">根拠：' + esc(got.basis) + '（' + esc(when) + '）' +
    (got.loose ? '／この時間ぴったりの記録が足りないので、少し広げました' : '') + '</div>' +
    '</div>' +
    hotPlanCard(plan, c.early, c.early ? -1 : Math.floor(c.h)) +
    '<div class="card"><h2>いまの時間帯に強い乗り場</h2>' +
    '<div class="scroll"><table><thead><tr><th>場所</th><th class="n">金額あり</th>' +
    '<th class="n">運賃中央値</th><th style="width:15%"></th><th class="n">待ち中央値</th>' +
    '</tr></thead><tbody>' + bars + '</tbody></table></div></div>' +
    /* ★天気と雨雲は、行き先のあとに回します（ご指摘・2026/11/24）。
         開いてすぐ見たいのは「どこへ行くか」です。 */
    head;
}

/*
 * ★「翌4時までの予想」は、中身が固まるまで 見出しごと出しません
 *   （ご指示・2026/11/13「翌4時までの予想はデータが固まるまでは、
 *     見出し含めて非表示にしてください」）。
 *   ほとんどが「記録が足りない」の表は、見ても役に立たないためです。
 *   固まった、の目安は「半分以上の時間に場所が出ていて、3つ以上あること」。
 */
/* ★「出せる時間が3つ以上あるか」だけを見ます。
     範囲を広げたので、割合でしぼると かえって出なくなります。 */
function hotPlanReady_(plan){
  return (plan || []).filter(function (s){ return s && s.top; }).length >= 3;
}

/*
 * 夜ぜんたいの、時間帯ごとの狙い目
 *
 * ★横に流すのを、やめました（ご指示・2026/12/04
 *   「横スクロールしなければいけない形にするのは極力やめてください」）。
 *   走りながら片手で見るものなので、横に動かすと 端のほうが読まれません。
 *   いまは、画面の幅に合わせて **折り返して** 並びます。
 */
function hotPlanCard(plan, early, nowH){
  if (!hotPlanReady_(plan)) return '';
  /* ★記録の足りない時間は、まるごと出しません（ご指示・2026/11/16）。
       「記録が足りない」ばかりが並ぶと、見るところが分からなくなります。 */
  const nh = (nowH == null) ? -1 : Math.floor(nowH);
  return '<div class="card"><h2><span>時間帯ごとの狙い目<span class="wrap-unit">（夜ぜんたい）</span></span></h2>' +
    '<div class="plan">' + plan.map(function (s){
      if (!s.top) return '';
      /* いまの時間だけ「いま」と出して、目で追えるようにします */
      const isNow = (s.hh === nh);
      const head = '<small>' + (isNow ? 'いま' : s.h + '時台') + '</small>';
      return '<a class="pl' + (isNow ? ' now' : '') + '" href="' + hotMap(s.top.p) +
        '" target="_blank" rel="noopener">' + head +
        '<b>📍' + esc(s.top.p) + '</b><span>中央値 ' + yen(s.top.fareMedian) + '・金額あり' + s.top.fn + '件</span></a>';
    }).join('') + '</div></div>';
}

/** 注意書き（短く。長い説明は読まれません） */
/* ★「読むときの注意」の欄は やめました（ご指示・2026/11/16）。
     中身は、上の「このページを見てわかること」にまとめてあります。 */

/**
 * このあとの見通し（6時間ごと）。
 * ★「何時何分から降る」は、気象庁からも出ていません。
 *   出せないものを出すと、空振りのもとになるので書きません。
 */
function wxNextHTML(wx){
  if (!wx || !wx.ok || !wx.next || !wx.next.length) return '';
  const chips = wx.next.map(function (x) {
    const hot = x.pop >= 50;
    return '<span class="chip' + (hot ? ' on' : '') + '" style="cursor:default">' +
      esc(x.label) + '　' + x.pop + '%</span>';
  }).join('');
  const head = wx.worse
    ? '<b style="color:var(--kusha)">☔ ' + esc(wx.worse.label) + ' ごろから崩れる見込み（' +
      wx.worse.pop + '%）</b>'
    : '<b style="color:var(--meter)">このあと、大きく崩れる見込みはありません</b>';
  return '<div class="card" style="margin-top:12px"><h2>このあとの天気</h2>' +
    '<p class="note">' + head + '<br>' +
    '気象庁の「' + esc(wx.area || '大阪府') + '」の予報。6時間ごとの降水確率です。' +
    '何時何分から降るかは、気象庁からも出ていません。</p>' +
    '<div class="chips">' + chips + '</div></div>';
}

/**
 * 雨雲レーダー（気象庁のナウキャスト）を、いまいる場所で開く。
 * ★場所は、押したときに1回だけ聞きます。
 *   断られても、大阪のまん中で開きます（止まらない）。
 * ★こちらで場所を覚えることはありません。棚にも入れません。
 */
const RADAR_BASE = 'https://www.jma.go.jp/bosai/nowc/#zoom:10/lat:LAT/lon:LON/colordepth:normal/elements:hrpns';
/**
 * 天気の下に出す押しボタン。
 *
 * ★まーく様のご質問（2026/11/13）
 *   「この画像にある、雨雲レーダーというタブは更新タブで合ってますか？
 *     それであれば、更新という文字の方が適切だと思うのですが」
 *
 * ★違いました。あれは「気象庁の雨雲レーダーのページを開く」ボタンでした。
 *   すぐ下に 雨雲の地図と【気象庁で見る】があるので、同じものが2つ
 *   並んでいた形です。まぎらわしいので、こちらは【更新】にしました。
 * ★【更新】は、天気・雨雲の時刻・記録・イベントを取り直します。
 *   画面を開きっぱなしでも、いまの数字になります。
 */
function radarBtn(){
  return '<div class="actions rdr"><button class="mini" id="wxRefresh">↻ 更新</button>' +
    '<span class="msg" id="radarMsg"></span></div>';
}
/* 前の名前でも動くようにしておきます（どこかに残っていても落ちないため） */
function radarHTML(){ return radarBtn(); }
function radarOpen(){
  const msg = document.getElementById('radarMsg');
  const go = function (lat, lon) {
    const u = RADAR_BASE.replace('LAT', lat.toFixed(4)).replace('LON', lon.toFixed(4));
    window.open(u, '_blank', 'noopener');
  };
  // 大阪市のまん中（梅田あたり）。場所が分からないときは、ここで開きます
  const OSAKA = [34.7025, 135.4959];
  if (!navigator.geolocation) { if (msg) msg.textContent = '大阪のまん中で開きます。'; return go(OSAKA[0], OSAKA[1]); }
  if (msg) msg.textContent = '場所をさがしています…';
  navigator.geolocation.getCurrentPosition(
    function (p) { if (msg) msg.textContent = ''; go(p.coords.latitude, p.coords.longitude); },
    function () { if (msg) msg.textContent = '場所が取れないので、大阪のまん中で開きます。'; go(OSAKA[0], OSAKA[1]); },
    { timeout: 8000, maximumAge: 300000 }
  );
}
/* ★画面の無いところ（検査など）でも落ちないようにします。
   1つの飾りのために、ほかが止まってはいけません。 */
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', function (e) {
    const b = (e.target && e.target.closest) ? e.target.closest('#radar') : null;
    if (b) radarOpen();
    /* ★【更新】… 天気・雨雲・記録・イベントを取り直します（ご指示・2026/11/13） */
    const r = (e.target && e.target.closest) ? e.target.closest('#wxRefresh') : null;
    if (r) wxRefresh(r);
  });
}

/**
 * 【更新】を押したとき。
 *   天気・雨雲の時刻・記録・イベントを、ぜんぶ取り直します。
 *   ★1つ こけても、ほかは取り直します（止まらない形）。
 */
async function wxRefresh(btn){
  const msg = document.getElementById('radarMsg');
  if (btn) btn.disabled = true;
  if (msg) msg.textContent = '取り直しています…';
  let ng = 0;
  try { await loadWx(); } catch (e) { ng++; }
  try { await loadAmd(); } catch (e) { ng++; }
  try { await loadEv(true); } catch (e) { ng++; }   /* 箱は出さない */
  try { await reload(); } catch (e) { ng++; }
  radarStop();                           /* 雨雲の地図も、作り直します */
  render();
  const m2 = document.getElementById('radarMsg');
  if (m2) {
    const d = new Date();
    m2.textContent = (ng ? '一部は取れませんでした。' : '') +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' に取り直しました';
  }
}

/* ---- 天気を読む（どちらも無料・鍵なし・課金の設定なし） ---- */
let hotWx = null;   // 気象庁（府ぜんたい・6時間ごと）
let hotOm = null;   // Open-Meteo（1時間ごと・気温つき）
const WX_URL = 'https://www.jma.go.jp/bosai/forecast/data/forecast/270000.json';
/* 大阪市のまん中（梅田あたり）の天気を見ます */
const OM_URL = 'https://api.open-meteo.com/v1/forecast?latitude=34.7025&longitude=135.4959' +
  '&current=temperature_2m,weather_code' +
  '&minutely_15=temperature_2m,precipitation,weather_code' +
  '&hourly=temperature_2m,precipitation_probability,weather_code' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
  '&timezone=Asia%2FTokyo&forecast_days=14';
/* いまの気温は、気象庁のアメダス（大阪・62078）から。10分ごとに出ています */
let hotAmd = null;
const AMD_T = 'https://www.jma.go.jp/bosai/amedas/data/latest_time.txt';
const AMD_M = 'https://www.jma.go.jp/bosai/amedas/data/map/';
const AMD_PT = '62078';   // 大阪
let amdRequest = null;
function loadAmd(){
  if (hotAmd && hotAmd.ok && recentWeather(hotAmd.observedAt) && Date.now() - hotAmd.fetchedAt < 5 * 60000) return Promise.resolve(hotAmd);
  if (amdRequest) return amdRequest;
  amdRequest = (async function (){
    try {
      const timestamp = String(await fetchPublicData(AMD_T)).trim();
      const observedAt = weatherTime(timestamp);
      if (!recentWeather(observedAt)) throw new Error('Observation unavailable');
      const stamp = timestamp.slice(0, 19).replace(/[-:T]/g, '');
      const j = await fetchPublicData(AMD_M + stamp + '.json');
      const entry = j && j[AMD_PT] && j[AMD_PT].temp;
      if (!Array.isArray(entry) || entry[1] !== 0 || weatherNumber(entry[0]) == null) throw new Error('Observation missing');
      hotAmd = {ok:true, temp:entry[0], observedAt:observedAt, fetchedAt:Date.now()};
    } catch (e) {
      if (!hotAmd || !recentWeather(hotAmd.observedAt)) hotAmd = {ok:false};
    } finally { amdRequest = null; }
    return hotAmd;
  })();
  return amdRequest;
}

let forecastRequest = null;
async function loadWx(){
  if (forecastRequest) return forecastRequest;

  forecastRequest = Promise.all([
    fetchPublicData(WX_URL).then(wxRead).catch(() => ({ok:false})),
    fetchPublicData(OM_URL).then(omRead).catch(() => ({ok:false})),
    loadAmd()
  ]).then(([jma, om]) => {
    hotWx = jma;
    hotOm = om;
  if (tab === 'hot') render();
  }).finally(() => { forecastRequest = null; });
  return forecastRequest;
}
/* =============================================================
 *  いまアツい（ここまで）
 * ============================================================= */

/* ---- 一夜の流れ ---- */
/** 1枚ぶんの横棒グラフを作ります（選んだ記録だけで描きます） */
function tlChart(R){
  /*
   * ★夜の数を 14 に戻しました（ご指示・2026/11/17）。
   *   ふるくんの引き継ぎのときは 14夜ならべてありました。
   *   7夜に減らしていたので、**縦に見たときの「重なり」**が
   *   分かりにくくなっていました。
   * ★夜が多いときは、1行を細くします（画面に収めるため）。
   */
  const ds = [...new Set(R.map(r => r.date))].sort().reverse().slice(0,14);
  /* ★19時より前の記録が、左端に積み上がって見えていました（2026/11/12）。
       最も早い記録に合わせて、横じくの始まりを決めます。 */
  const st = R.map(r => r.dep - (+r.wait || 0) / 60);
  const x0 = Math.min(19, Math.floor(Math.min.apply(null, st)));
  const x1 = Math.max(29, Math.ceil(Math.max(...R.map(r => r.dep + r.ride/60))));
  /* ★「パッと見、よく分からない」とのご指摘（2026/11/13）。
       次の4つを変えました。
       ① 帯の色を、金額の5段階（ワンメーター〜超ロング）で塗り分け。
          前は明るさの濃淡だけで、見分けがつきませんでした。
       ② 1日ごとに、薄い帯の下じきを敷いて、行の区切りを見えるように。
       ③ 乗り場の名前を、帯の中に入れる（入る広さがあるときだけ）。
       ④ 時刻の数字を、上と下の両方に。下の線も引きます。 */
  /* ★左をもっと詰めました（ご指示・2026/11/13「もっと左をスマートに詰められませんか」）。
       日付を10pxにしたので、52pxで「10/30 金」まで入ります。
       48pxにしたら「10/30」の1が切れました（2026/11/13・実際に測って直し）。 */
  /* 夜が8つ以上ならんだら、1行を細くします（引き継ぎのときと同じ高さ） */
  const L = 52, Rp = 12, rowH = (ds.length > 7 ? 38 : 54), TOPH = 30;
  const slim = (rowH < 54);
  /* 「重なり」の帯の高さ（一番下、時刻の線の上に出します） */
  const DENS = 52;
  /* ★1時間ぶんの幅は、表グラフと同じ考え方で決めます。
       22時までは、横にスクロールせずに見られる大きさにします。 */
  /* ★縦画面では、ぜんぶが1画面に収まる幅にします（ご指示・2026/11/24）。 */
  const fT   = gCellW_(Math.max(1, x1 - x0),
    Math.max(1, Math.min(x1 - x0, 22 - x0)), L + Rp, 14, 30, 52);
  const cwT  = fT.cw;
  const W = L + Rp + Math.max(1, (x1 - x0)) * cwT;
  const H = TOPH + ds.length*rowH + DENS + 26;
  /* ★19時より前の記録が、日付の字に重なっていました（2026/11/12）。
       左の端より外には、はみ出させません。 */
  const sx = v => Math.max(L, Math.min(W - Rp, L + (v-x0)/(x1-x0)*(W-L-Rp)));
  /* ★金額の5段階。どの画面でも bandOf で同じ色にそろえます。 */
  /* ★色は、パーセントの画面と同じにそろえます（ご指摘・2026/11/13
       「パッと見、よく分からない」）。同じ「ロング」が画面ごとに
       別の色だと、見るたびに覚え直すことになります。 */
  /* ★色と名前は bandOf 1か所で決めます（ご指示・2026/12/07で5段階に）。
       ここで別に書くと、1か所 直し忘れて 画面ごとに色が違ってきます。 */
  const band = r => !hasFare(r) ? ['#5A6273', '不明']
    : [bandColor(r.fare), bandName(r.fare)];
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
  /* ② 行の下じき（1日ぶん）。これがあると、どこからどこまでが同じ日か分かります */
  ds.forEach((d,i) => { s += `<rect class="trow" x="${L}" y="${TOPH + i*rowH + 3}"
    width="${W-L-Rp}" height="${rowH-6}" rx="5"/>`; });
  for (let h = x0; h <= x1; h++) s += `<line class="grid-l" x1="${sx(h)}" x2="${sx(h)}" y1="${TOPH-4}" y2="${H-22}" ${h%2?'stroke-dasharray="2 4"':''}/>
    <text class="axis" x="${sx(h)}" y="20" text-anchor="middle" style="font-size:11px">${h}</text>`;
  ds.forEach((d,i) => {
    const y = TOPH + i*rowH;
    const rows = R.filter(r => r.date === d);
    const sum  = rows.filter(hasFare).reduce((t,r) => t + (+r.fare||0), 0);
    /* 「11/11(水)」は長いので、かっこを外して「11/11 水」にします */
    s += `<text class="axis" x="${L-6}" y="${y+23}" text-anchor="end" fill="#C9D3E6"
      style="font-size:10px">${esc(fmtD(d).replace('(', ' ').replace(')', ''))}</text>
      ` + (slim
        ? `<text class="axis" x="${L-6}" y="${y+33}" text-anchor="end"
             style="font-size:8.5px">${rows.length}件</text>`
        : `<text class="axis" x="${L-6}" y="${y+36}" text-anchor="end"
             style="font-size:9px">${rows.length}件</text>
           <text class="axis" x="${L-6}" y="${y+46}" text-anchor="end"
             style="font-size:9px">${yen(sum)}</text>`);
    rows.forEach(r => {
      const a = sx(r.dep - (+r.wait||0)/60), b = sx(r.dep), c = sx(r.dep + (+r.ride||0)/60);
      const bd = band(r), bw = Math.max(3, c-b);
      /* ★名札は、言いかえの表を通します（ﾏｰｸ → ﾎﾟﾝｺﾂ） */
      const tip = `${fmtD(d)} ${esc(r.place||'')}・${esc(kana(r.who))}&#10;つけ ${showT(isUnk(r.dep)?null:r.dep-(r.wait||0)/60)} → 出 ${showT(r.dep)}（待ち${showMin(r.wait)}）&#10;乗車 ${showMin(r.ride)}・${showYen(r.fare)}・${bd[1]}`;
      s += `<g data-tip="${tip}">
        <rect class="gwait" x="${a}" y="${y+(slim?15:19)}" width="${Math.max(1,b-a)}" height="${slim?5:7}" rx="3.5" fill="#8FA3C4"/>
        <rect class="gride" x="${b}" y="${y+(slim?9:11)}" width="${bw}" height="${slim?17:23}" rx="5" fill="${bd[0]}"/>`;
      /* ③ 乗り場の名前は、帯の中に。入りきらないときは出しません */
      const nm = String(r.place || '');
      if (nm && bw >= nm.length*10 + 10)
        s += `<text class="tlin" x="${b+5}" y="${y+(slim?22:27)}" style="font-size:9.5px">${esc(nm)}</text>`;
      /* ★名前が入らない細い帯でも、金額だけは出します（ご指摘・2026/11/13
           「パッと見、よく分からない」）。いくらの1本かが、一番知りたい所です。 */
      else if (hasFare(r) && bw >= String(yen(r.fare)).length * 5.6 + 6)
        s += `<text class="tlin" x="${b+4}" y="${y+(slim?22:27)}" style="font-size:8.5px">${yen(r.fare)}</text>`;
      s += `<rect x="${a-1}" y="${y+6}" width="${Math.max(6,c-a+2)}" height="32" fill="transparent"/></g>`;
    });
  });
  /* ------------------------------------------------------------
   *  ★「重なり」の帯（ご指示・2026/11/17）
   *
   *    まーく様のご指示：
   *      「恐らく横グラフ？で、アツい部分の重なりみたいなものを
   *        可視化できるようなシステム構築がされてたと思いますが…
   *        あれを上手く復活させて欲しいのですが」
   *
   *    夜を14こ ならべると、同じ時間に帯がそろう所が「濃く」見えます。
   *    それが「重なり」です。目で数えるのは大変なので、
   *    **1時間ごとに、その時間に動いていた本数**を帯にして出します。
   *
   *    ★数えるのは「付け待ちを始めてから、降ろすまで」です。
   *      その時間に、実際に手がふさがっていた本数です。
   *    ★本数です。お客様の人数ではありません。
   * ---------------------------------------------------------- */
  const dens = [];
  for (let h = x0; h < x1; h++) {
    let n = 0;
    ds.forEach(function (d){
      R.filter(function (r){ return r.date === d; }).forEach(function (r){
        const a2 = r.dep - (+r.wait || 0) / 60;
        const c2 = r.dep + (+r.ride || 0) / 60;
        if (a2 < h + 1 && c2 > h) n++;
      });
    });
    dens.push(n);
  }
  const dmx = Math.max.apply(null, dens.concat([1]));
  const dy0 = TOPH + ds.length * rowH + 6;          /* 帯のてっぺん */
  const dh  = DENS - 18;                             /* 帯の高さ */
  s += `<text class="axis" x="${L-6}" y="${dy0+dh/2+4}" text-anchor="end"
    style="font-size:9.5px">重なり</text>`;
  dens.forEach(function (n, i){
    const h = x0 + i;
    const xa = sx(h), xb = sx(h + 1);
    const bw2 = Math.max(2, xb - xa - 2);
    const hh2 = Math.max(1, Math.round(dh * n / dmx));
    /* 一番 重なっている時間だけ、色を変えて目立たせます */
    const top = (n === dmx && n > 0);
    s += `<g data-tip="${h}時台&#10;この時間に動いていた ${n}本（${ds.length}夜分）">
      <rect x="${xa+1}" y="${dy0 + dh - hh2}" width="${bw2}" height="${hh2}" rx="2"
        fill="${top ? bandCol_('L') : '#8FA3C4'}" opacity="${top ? 1 : .75}"/>
      ${n ? `<text class="axis" x="${xa + bw2/2 + 1}" y="${dy0 + dh + 11}"
        text-anchor="middle" style="font-size:8.5px">${n}</text>` : ''}
    </g>`;
  });

  /* ④ 一番下にも、時刻の数字と線を出します（上まで戻らせないため） */
  s += `<line class="axis-l" x1="${L}" x2="${W-Rp}" y1="${H-22}" y2="${H-22}"/>`;
  for (let h = x0; h <= x1; h++) s += `<line class="axis-l" x1="${sx(h)}" x2="${sx(h)}" y1="${H-22}" y2="${H-18}"/>
    <text class="axis" x="${sx(h)}" y="${H-6}" text-anchor="middle" style="font-size:11px">${h}</text>`;
  s += '</svg>';
  /* ★収まっているときに「横にスクロールできます」とは書きません（2026/11/24） */
  return `${fT.fits ? '' : '<div class="snote">← 横にスクロールできます（横画面推奨）</div>'}
    <div class="scroll fb">${s}</div>
    <div class="legend"><span><i style="background:#8FA3C4"></i>待ち時間</span>${BANDS.map(b => `<span><i style="background:${b.c}"></i>${b.n}</span>`).join('')}<span><i style="background:#5A6273"></i>不明</span><span>横軸は時。25＝翌1時</span></div>
    ${userLegend(R)}
    <p class="note">一番下の「重なり」は、その時間に動いていた本数です
      （${ds.length}夜分）。お客様の人数ではありません。</p>`;
}

/* ------------------------------------------------------------
 *  横棒グラフ（夜の流れ）
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「横棒グラフも、スプシに合わせて 北7、北4…と
 *      スプシに作られてるタブ通りのカテゴリーごとで作ってください。
 *      自分ですきにカスタムできるようにする機能も残してください」
 * ---------------------------------------------------------- */
/* ---- 時間×金額 ---- */
/* ------------------------------------------------------------
 *  折線グラフ（時刻 × 金額）
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「この棒グラフは、スプシでいう
 *      北7、北4、北他、ﾐﾅﾐ、ほか、関空、ﾊﾞﾗｼ 別に作ってください。
 *      その他にも好きに乗り場をカスタムできる選択肢も追加してください」
 *
 *  ★1枚に全部の乗り場を重ねていたので、点と字が重なって読めませんでした。
 *    中分類（北7・北4…）ごとに、1枚ずつ分けて出します。
 *    さらに、乗り場を自分で選んで1枚にすることもできます。
 * ---------------------------------------------------------- */

/** 1枚ぶんの図を作ります（選んだ記録だけで描きます） */
/* ------------------------------------------------------------
 *  グラフの下の「色の見方」（ご指示・2026/11/25）
 *    「表のした部分、名前しか書かれてませんが 色＝名前
 *      具体的な日数や営業曜日なども、記載してもらわないと、
 *      わけがわかりません」
 *
 *  ★名前だけでは、その線が「いつの・何日ぶんの」ものか分かりません。
 *    人ごとに「色・名前・本数・日数・いつからいつまで・営業曜日」を
 *    1行で並べます。
 *  ★営業曜日は、その人の記録に出てくるものだけを書きます
 *    （出ていない曜日を書くと、嘘になります）。
 * ---------------------------------------------------------- */
const DCLS_N = { 'd-wd':'平日', 'd-fri':'金・祝前', 'd-sat':'土', 'd-sun':'日・祝' };
function userLegend(R){
  const us = [...new Set(R.map(r => r.user_id))];
  if (!us.length) return '';
  /* 名前の分からない方が2人以上いると「不明」が並ぶので、番号をそえます */
  let k = 0;
  const unk = us.filter(u => !names[u]).length;
  const rows = us.map(function (u){
    const rs = R.filter(r => r.user_id === u);
    const ds = [...new Set(rs.map(r => r.date).filter(Boolean))].sort();
    const cls = [...new Set(rs.map(r => dayCls(r.date)).filter(Boolean))];
    const nm = names[u] ? hanName_(names[u]) : ('不明' + (unk > 1 ? (++k) : ''));
    return { u: u, nm: nm, n: rs.length, dn: ds.length,
             from: ds[0] || '', to: ds[ds.length - 1] || '',
             wd: cls.map(function (c){ return DCLS_N[c] || ''; }).filter(Boolean) };
  }).sort(function (a, b){ return b.n - a.n; });
  return '<div class="ulegend"><div class="ulh">色の見方（色＝人）</div>' +
    rows.map(function (x){
      /* ★1人を**1行**に収めます（ご指摘・2026/12/07
             「ここ、幅を取りすぎなので、もっとスマートに高さ短縮して」）。
           前は 名前／期間／営業曜日 で3行ぶん使っていました。
           日付は「10/19〜11/11」とだけ書きます（曜日は右に1つ出ます）。 */
      const md = function (d){
        const p2 = String(d || '').split('-');
        return p2.length === 3 ? (Number(p2[1]) + '/' + Number(p2[2])) : '';
      };
      const span = x.from
        ? (md(x.from) + (x.to && x.to !== x.from ? '〜' + md(x.to) : ''))
        : '';
      const sub = [span, x.wd.join('・')].filter(Boolean).join('　');
      return '<div class="ulrow">' +
        '<i style="background:' + ucol(x.u) + '"></i>' +
        '<b style="color:' + ucol(x.u) + '">' + esc(x.nm) + '</b>' +
        '<span class="uln">' + x.n + '件・' + x.dn + '日</span>' +
        '<span class="ulw">' + esc(sub) + '</span>' +
        '</div>';
    }).join('') + '</div>';
}

function scChart(R){
  const ds = [...new Set(R.map(r => r.date))].sort();
  /* ★左の数字の場所は、ギリギリまで詰めます（ご指示・2026/11/13）。
       前は 70px もとっていて、肝心の中身が狭くなっていました。 */
  /* ★さらに詰めました（ご指示・2026/11/13「もっと左をスマートに詰められませんか」）。
       縦の数字を9pxにしたので、40pxで「¥10,000」まで入ります。 */
  /* ★金額の数字を、線の「上」に重ねました（ご指示・2026/11/17
       「左側の金額表記をもっとうまいことキュッとさせて、幅を詰めて
         できるだけ、折れ線グラフがよく見えるように工夫してください」）。
     左に40pxの帯を空けていたのを 8pxにしたので、
     そのぶん 折れ線そのものが広く見えます。
     金額は「¥10,000」のまま。短く書きかえてはいません。 */
  const L = 8, Rp = 12, T = 16, B = 30;
  const xs = R.map(r => r.dep);
  const x0 = Math.floor(Math.min(...xs) - .5), x1 = Math.ceil(Math.max(...xs) + .5);
  /* ★1時間ぶんの幅は、画面の広さに合わせます。
       22時までは、横にスクロールせずに見られる大きさにします。 */
  /* ★縦画面では、ぜんぶが1画面に収まる幅にします（ご指示・2026/11/24）。
       線グラフは 14pxでも形が読めるので、そこまで詰めます。 */
  const fS   = gCellW_(Math.max(1, x1 - x0),
    Math.max(1, Math.min(x1 - x0, 22 - x0)), L + Rp, 14, 30, 52);
  const cwS  = fS.cw;
  /* ★縦も1画面に収めます（ご指示・2026/11/13）。前は 360px あって、
       説明・ボタン・色の一覧を足すと、1画面に入りませんでした。 */
  const W = Math.max(280, L + Rp + Math.max(1, (x1 - x0)) * cwS), H = 236;
  const top = Math.max(...R.map(r => r.fare)) || 1000;
  /* ★目盛りは4〜5本に。本数が多いと、線だらけで何も読めません。 */
  /* ★上の空きを減らしました（2026/11/22）。
       4で割ると、一番高い点が ¥20,500 のとき 目盛りが
       0／1万／2万／3万 の4本だけになり、
       ¥3万の近くが まるまる空いて、肝心の線が下に潰れていました。
       5で割ると 5千きざみになり、線そのものが大きく見えます。 */
  const raw = top / 5;
  const step = [500,1000,2000,2500,5000,10000,20000].find(v => v >= raw) || 50000;
  const y1 = Math.ceil(top / step) * step + step * .10;
  const sx = v => L + (v-x0)/(x1-x0)*(W-L-Rp), sy = v => H-B - (v/y1)*(H-T-B);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
  /* ★縦じくは「¥5,000」のように、そのまま出します（ご指示・2026/11/13）。
       「¥5k」という書き方はやめました。 */
  for (let v = 0; v <= y1; v += step) s += `<line class="grid-l" x1="${L}" x2="${W-Rp}" y1="${sy(v)}" y2="${sy(v)}"/>
    <text class="axis ylab" x="${L+3}" y="${sy(v)-3}" text-anchor="start" style="font-size:9px">${v ? yen(v) : '0'}</text>`;
  for (let h = x0; h <= x1; h++) s += `<line class="grid-l" x1="${sx(h)}" x2="${sx(h)}" y1="${T}" y2="${H-B}" stroke-dasharray="2 4"/>`;
  /* ★ロングの線（¥10,000）を1本だけ引きます（2026/11/22）。
       この線より上がロング、下がそれ以外。
       どの点がロングだったかが、数字を読まなくても分かります。 */
  /* 「ロング」の字は、左の金額のすぐ右に置きます。
     右はしに置くと、横にスクロールしないと読めませんでした。 */
  if (y1 > 11000) s += `<line class="longline" x1="${L}" x2="${W-Rp}" y1="${sy(10000)}" y2="${sy(10000)}"/>
    <text class="axis llab" x="${L+52}" y="${sy(10000)-3}" text-anchor="start" style="font-size:9px">ロング</text>`;
  /* ★一番下の線と、時刻の数字は、必ず見えるようにします
       （ご指摘・2026/11/13「下のメモリもなにもみえなくなってしまってる」）。
       点より先に引くと点の下に隠れるので、点のあとに引き直します。 */
  const axisBottom = () => {
    let t = `<line class="axis-l" x1="${L}" x2="${W-Rp}" y1="${H-B}" y2="${H-B}"/>
      <line class="axis-l" x1="${L}" x2="${L}" y1="${T}" y2="${H-B}"/>`;
    for (let h = x0; h <= x1; h++) t += `<line class="axis-l" x1="${sx(h)}" x2="${sx(h)}" y1="${H-B}" y2="${H-B+4}"/>
      <text class="axis" x="${sx(h)}" y="${H-B+17}" text-anchor="middle" style="font-size:11px">${h}</text>`;
    return t;
  };
  const placed = [];
  const fits = (x,y,w) => {
    /* ★下は、時刻の数字の上までにします（2026/11/22）。
         前は一番下の線をまたいで、「20」などの数字に
         金額が重なって出ていました。 */
    if (x < L || x + w > W - 2 || y < T + 2 || y > H - B - 11) return false;
    for (const p of placed) if (x < p.x+p.w+2 && x+w+2 > p.x && y < p.y+10 && y+10 > p.y) return false;
    return true;
  };
  /* ★色は人ごと。線は「その人の、その夜」をつなぎます（ご指示・2026/11/25）。
       人ごとに色を分けたまま、夜をまたいで線を引くと、
       朝から夜へ線が飛んで、形が読めなくなるためです。 */
  const uds = [];
  ds.forEach(function (d){
    [...new Set(R.filter(r => r.date === d).map(r => r.user_id))]
      .forEach(function (u){ uds.push({ d: d, u: u }); });
  });
  uds.forEach(du => {
    const d = du.d;
    const c = ucol(du.u);
    const pts = R.filter(r => r.date === d && r.user_id === du.u).sort((a,b) => a.dep - b.dep);
    if (scOpt.line && pts.length > 1)
      /* ★pathLength="1" にすると、線の長さが どれでも1になります。
           こうしておくと、長さの違う線でも 同じ速さで引かれます（CSSの gdraw）。 */
      s += `<polyline class="gline" pathLength="1" fill="none" stroke="${c}" stroke-width="1.2" opacity=".5" points="${pts.map(r => sx(r.dep)+','+sy(r.fare)).join(' ')}"/>`;
    pts.forEach(r => {
      const x = sx(r.dep), y = sy(r.fare);
      /* ★丸は小さく（ご指示・2026/11/13）。押せる広さは透明の丸で別にとります */
      s += `<g data-tip="${fmtD(d)} ${esc(r.place||'')}・${esc(kana(r.who))}&#10;${showT(r.dep)}・${showYen(r.fare)}&#10;待ち${showMin(r.wait)}">
        <circle class="gdot" cx="${x}" cy="${y}" r="2.2" fill="${c}"/><circle cx="${x}" cy="${y}" r="11" fill="transparent"/></g>`;
      if (scOpt.label) {
        const txt = yen(r.fare), w = txt.length*5.2;
        /* ★数字が重ならないように、右・左・上・下と置き場所をさがします。
             どこにも置けないときは、出しません（重ねるより読めます）。 */
        let put = null;
        for (const o of [[5,-4],[5,-13],[5,5],[-5-w,-4],[-5-w,-13],[-5-w,5],
                         [5,-22],[-5-w,-22],[5,14],[-5-w,14]]) {
          if (fits(x+o[0], y+o[1], w)) { put = [x+o[0], y+o[1]]; break; }
        }
        if (put) { placed.push({x:put[0], y:put[1], w}); s += `<text class="glab" x="${put[0]}" y="${put[1]+8}" style="font-size:8px" fill="${c}">${txt}</text>`; }
      }
    });
  });
  s += axisBottom() + '</svg>';
  /* ★収まっているときに「横にスクロールできます」とは書きません（2026/11/24） */
  return `${fS.fits ? '' : '<div class="snote">← 横にスクロールできます（横画面推奨）</div>'}
    <div class="scroll fb">${s}</div>
    ${userLegend(R)}`;
}

/* ---- 集計 ---- */
/* ★「不明」は数に入れません（0として数えると、平均が下がります）。
     件数（n）だけは、不明もふくめた本数です。 */
function agg(rs){
  const F = rs.filter(hasFare), W = rs.filter(r => !isUnk(r.wait));
  const sum = F.reduce((a,r)=>a+r.fare,0);
  /* ★avg は「1本の平均金額」です（ご指示・2026/11/13）。
       前は時間単価（1時間に伸ばした数）でしたが、
       同じ場所を1時間ずっと回れる前提になっていて、嘘になりました。 */
  return { n: rs.length, fareCount: F.length,
    avg:  F.length ? sum/F.length : 0,
    fare: F.length ? sum/F.length : 0,
    sum:  sum,
    wait: W.length ? W.reduce((a,r)=>a+(+r.wait||0),0)/W.length : 0 }; }
function hourAgg(){ const m = {}; visible().filter(hasDep).forEach(r => { const h = Math.floor(r.dep); (m[h] = m[h] || []).push(r); });
  return Object.entries(m).map(([h,rs]) => ({ h:+h, ...agg(rs) })).sort((a,b) => a.h - b.h); }
function placeAgg(){ const m = {}; visible().forEach(r => { const p = r.place || '（無記入）'; (m[p] = m[p] || []).push(r); });
  return Object.entries(m).map(([p,rs]) => ({ p, ...agg(rs) })).sort((a,b) => b.avg - a.avg); }
function bars(rows, label, fmt){
  const mx = Math.max(...rows.map(r => r.avg), 1);
  return `<div class="scroll"><table><thead><tr><th>${label}</th><th class="n">件</th><th class="n">1本の平均</th>
    <th style="width:34%"></th><th class="n">平均 待ち</th><th class="n">売上</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(fmt(r))}</td><td class="n">${r.n}</td>
      <td class="n" style="color:var(--meter)">${yen(r.avg)}</td>
      <td><div class="bar" style="width:${Math.max(3, r.avg/mx*100)}%;opacity:${r.n>=3?1:.4}"></div></td>
      <td class="n">${Math.round(r.wait)}分</td>
      <td class="n">${yen(r.sum)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
/* ------------------------------------------------------------
 *  この期間のまとめ（まーく様のご指示・2026/11/12）
 *    「1ヶ月おきのレポート機能(期間設定も自由変更可能)」
 *
 *  ★「不明」は、1つも数に入れません。
 *    0円・0分として数えると、平均も時間単価も下がって嘘になります。
 *    数えたぶんと、外したぶんを、はっきり書きます。
 *  ★1件しかないものを「平均」と呼びません。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  前の期間と比べる（ご指示・2026/11/12）
 *
 *  ★「今期 ¥○○」だけでは、良いのか悪いのかが分かりません。
 *    1つ前と同じ長さの期間と比べて、差を出します。
 *  ★比べる相手が無い（記録が無い）ときは、何も出しません。
 *    ごまかした数を出すより、黙るほうがましです。
 * ---------------------------------------------------------- */
/** 日をまたいだ数（from〜to）を、いまの人・乗り場の絞り込みのままで数える */
function sumIn(from, to){
  const rs = records.filter(r =>
    (!onlyMine  || r.user_id === ME.user.id) &&
    (!onlyPlace || hitPlace(r)) &&
    (!from || r.date >= from) && (!to || r.date <= to));
  const f = rs.filter(hasFare);
  const days = new Set(rs.map(r => r.date)).size;

  return { n: rs.length, days: days,
           sum: f.reduce((a,r) => a + (+r.fare || 0), 0),
           /* ★1本の平均金額。時間単価はやめました（ご指示・2026/11/13） */
           avg: f.length ? f.reduce((a,r) => a + (+r.fare || 0), 0) / f.length : 0 };
}
/** 1つ前の、同じ長さの期間 */
function prevRange(){
  /* ★「前は」ではなく「前月は」「前日は」と、何と比べているかを
       はっきり書きます（ご指示・2026/11/12）。 */
  const m = /^c(\d+)$/.exec(period.mode);
  if (m) { const c = cycleOf(Number(m[1]) + 1); return { from:c.from, to:c.to, name:'前月' }; }
  if (period.mode === 'free' && period.from && period.to) {
    const a = new Date(period.from), b = new Date(period.to);
    const len = Math.round((b - a) / 86400000) + 1;
    const pb = new Date(a); pb.setDate(pb.getDate() - 1);
    const pa = new Date(pb); pa.setDate(pa.getDate() - len + 1);
    const name = len === 1 ? '前日' : (len === 7 ? '前週' : ('前の' + len + '日間'));
    return { from: ymd(pa), to: ymd(pb), name: name };
  }
  return null;                       /* 全期間のときは、比べる相手がいません */
}
/** 差を「＋¥1,200（＋8%）」の形に */
function diffText(now, before){
  if (!before) return '';
  const d = now - before;
  const pc = before ? Math.round(d / before * 100) : 0;
  const sign = d > 0 ? '＋' : (d < 0 ? '−' : '±');
  const cls  = d > 0 ? 'up' : (d < 0 ? 'down' : '');
  /* ★細い機種では、金額と割合が1行に入りません（2026/11/17 に直しました）。
       1つながりの字にしていたので、画面の外へ はみ出していました。
       2つに分けて、入らないときだけ下の行へ落とします。 */
  return '<span class="cmp ' + cls + '"><b>' + sign + yen(Math.abs(d)) + '</b>' +
         '<i>（' + sign + Math.abs(pc) + '%）</i></span>';
}
function compareCard(){
  const pr = prevRange();
  if (!pr) return '';
  const now = sumIn(periodRange().from, periodRange().to);
  const bef = sumIn(pr.from, pr.to);
  if (!now.n || !bef.n) return '';
  /* ★4つの列を横に並べると、スマホでは「差」が切れて見えません。
       1件ずつ、名前・いま・差 の3つにして、前の数は小さく下に置きます。 */
  const pn = pr.name;                       /* 前月・前日・前週… */
  const row = (name, a2, b2, fmt) =>
    '<div class="cmprow"><div class="cl">' + name + '</div>' +
    '<div class="cn">' + fmt(a2) + '<i>' + pn + 'は ' + fmt(b2) + '</i></div>' +
    '<div class="cd">' + diffText(a2, b2) + '</div></div>';
  const nd = now.n - bef.n;
  return '<div class="card"><h2>前の期間と比べる</h2>' +
    '<p class="note"><b>' + esc(pr.name) + '</b>（' + esc(fmtD(pr.from)) + ' 〜 ' +
    esc(fmtD(pr.to)) + '）と比べています。' +
    (onlyPlace ? esc(onlyPlace) + ' だけ。' : '') + '</p>' +
    row('売上の合計', now.sum, bef.sum, yen) +
    row('1日当たり', now.days ? now.sum/now.days : 0,
                     bef.days ? bef.sum/bef.days : 0, yen) +
    row('1本の平均', now.avg, bef.avg, yen) +

    '<div class="cmprow"><div class="cl">記録の数</div>' +
    '<div class="cn">' + now.n + '件<i>' + pn + 'は ' + bef.n + '件</i></div>' +
    '<div class="cd"><span class="cmp ' + (nd > 0 ? 'up' : (nd < 0 ? 'down' : '')) + '">' +
    (nd > 0 ? '＋' : (nd < 0 ? '−' : '±')) + Math.abs(nd) + '件</span></div></div>' +
    '</div>';
}

/* =============================================================
 *  割合（ショート・ミドル・ロング）
 *
 *  ★まーく様のご指示（2026/11/12）
 *    「集計タブは、初めの記録で見られるので、不要です
 *      代わりに、スプシでも導入していた
 *      パーセンテージ（ショート何パーセント、ミドル何パーセント、
 *      ロング何パーセント）をわかりやすい形にまとめてください」
 *
 *  ★分け方は、記録用スプレッドシートと同じです。
 *    ショート … ￥4,999以下
 *    ミドル　 … ￥5,000〜￥9,999
 *    ロング　 … ￥10,000以上
 *  ★金額が「不明」の記録は、この割合から外します。
 *    0円として数えると、ショートが増えて嘘になります。
 * ============================================================= */
/*
 * ★金額の分け方は、この5つに そろえます（ご指示・2026/12/07）。
 *     ワンメーター … ¥1,000 未満    … グレー（初乗り600円なので、700〜900円も入ります）
 *     ショート     … ¥1,000〜4,999  … 普通の字（真っ白）
 *     ミドル       … ¥5,000〜9,999  … 青
 *     ロング       … ¥10,000〜19,999 … オレンジ
 *     超ロング     … ¥20,000 以上   … ピンク
 *   どのページでも、この色のまま出します。画面ごとに色が変わると、
 *   見るたびに覚え直すことになります。
 * ★「ロング率」は、これまでどおり **¥10,000 以上**です
 *   （ロング＋超ロング）。分け方を増やしても、数え方は変えません。
 */
const FARE_ONE_MAX   = 999;     // これ以下がワンメーター
const FARE_SHORT_MAX = 4999;    // これ以下がショート
const FARE_LONG_MIN  = 10000;   // これ以上がロング
const FARE_XL_MIN    = 20000;   // これ以上が超ロング
const BANDS = [
  /* ★ワンメーターは、ショート（薄いグレー）より暗くします
         （ご指示・2026/12/07「ダークグレーか、グレーより目立たないかつ、
           黒背景への視認性を良くした色に」）。
       暗い地との差は 5.6倍（4.5倍が下限）あり、読めます。 */
  /* ★表記は「¥1,000 未満」にします（ご指摘・2026/12/08）。
         大阪市域の普通車は 初乗り600円・以後100円 加算なので、
         700〜900円の乗車も この区分に入ります。
         「ワンメーター」は呼び名として残し、**金額の幅を正しく書きます**。 */
  { k:'W',  n:'ワンメーター', d:'¥1,000 未満',      c:'#8A94A1' },
  /* ★ショートは、真っ白をやめて 明るいグレーにしました
         （ご指摘・2026/12/07「グラフが白だとまったくパーセンテージが
           見えません。視認性の良いグレーにしてください」）。
       帯の中の字が 白と白で、まったく読めませんでした。
       ワンメーターの濃いグレーとは、はっきり差を付けてあります。 */
  { k:'S',  n:'ショート',     d:'¥1,000〜4,999',    c:'#D5DCE5' },
  { k:'M',  n:'ミドル',       d:'¥5,000〜9,999',    c:'#6BA8FF' },
  { k:'L',  n:'ロング',       d:'¥10,000〜19,999',  c:'#F0A33B' },
  { k:'LL', n:'超ロング',     d:'¥20,000 以上',     c:'#FF8ACB' }
];
function fareBand(v){
  if (isUnk(v)) return '';
  const n = +v;
  if (n >= FARE_XL_MIN)    return 'LL';
  if (n >= FARE_LONG_MIN)  return 'L';
  if (n >  FARE_SHORT_MAX) return 'M';
  if (n >  FARE_ONE_MAX)   return 'S';
  return 'W';
}
/*
 * ★★★ 帯の中に乗せる字の色（ご指摘・2026/12/07
 *   「薄グレーに白文字は見づらいです。視認性を意識しろと何度言ったら」）。
 *   5段階の色は どれも明るいので、**白い字は読めません**
 *   （ショートの上では 1.38倍しかありません。読める下限は4.5倍）。
 *   この濃い色なら、5色ぜんぶで 5.6倍以上あります（下限は4.5倍）。
 * ★帯に字を乗せる所は、**必ず この色**を使います。
 *   絵（SVG）の中では、style で書きます。class（.glab）が白を
 *   上書きしてしまうためです。**実際に3か所、白くなっていました。**
 */
const BAND_TXT = '#121A28';

/** ロングかどうか（¥10,000 以上。超ロングも ふくみます） */
function isLong(v){ return !isUnk(v) && (+v) >= FARE_LONG_MIN; }
/** 金額から、その段（名前と色）を返します。どの画面でも ここを通します */
function bandOf(v){
  const k = fareBand(v);
  return BANDS.filter(function (b){ return b.k === k; })[0] || null;
}
/** 金額の色（「不明」は灰色） */
function bandColor(v){ const b = bandOf(v); return b ? b.c : '#5A6273'; }
/** 金額の段の名前（「不明」は 不明） */
function bandName(v){ const b = bandOf(v); return b ? b.n : '不明'; }
/** 段のしるし（'W'/'S'/'M'/'L'/'LL'）から、色を引きます */
function bandCol_(k){
  const b = BANDS.filter(function (x){ return x.k === k; })[0];
  return b ? b.c : '#8A8F98';
}
function bandCount(rs){
  const o = { W:0, S:0, M:0, L:0, LL:0, n:0, unk:0, lv:0 };
  rs.forEach(function (r){
    /* ★「乗せずに離脱」は、乗車ではありません。
         金額が「不明」の乗車と混ぜると、乗せた本数が水増しされます。 */
    if (isLeave_(r)) { o.lv++; return; }
    const b = fareBand(r.fare);
    if (!b) { o.unk++; return; }
    o[b]++; o.n++;
  });
  return o;
}
/**
 * 並んで、お客さまを乗せられた割合（ご指摘・2026/12/08）。
 *   乗せた本数 ÷ 待機回数（乗せた本数 ＋ 離脱の本数）
 * ★「離脱」の記録が1件も無い乗り場では、数えません（null を返します）。
 *   離脱を書いていないだけなのに「100パーセント」と出すのは、嘘になります。
 */
function gotPct(o){
  if (!o || !o.lv) return null;
  const got = (o.n || 0) + (o.unk || 0);
  const all = got + o.lv;
  return all ? Math.round(got / all * 1000) / 10 : null;
}
const bandPct = (o, k) => o.n ? Math.round(o[k] / o.n * 1000) / 10 : 0;
/** ロング率（¥10,000 以上。ロング＋超ロング） */
const bandPctL = (o) => o && o.n
  ? Math.round(((o.L || 0) + (o.LL || 0)) / o.n * 1000) / 10 : 0;

/** 1本の帯（ショート／ミドル／ロングを、割合どおりに積みます） */
/*
 * ★帯の下に、パーセントを字でも並べます（ご指示・2026/11/13
 *   「グラフ内のパーセンテージが見づらいです、もっと見やすく作り直してください」）。
 *   帯の中の数字は、細い所に入らないと消えてしまいます。
 *   下に色つきで並べれば、どんな画面でも ぜんぶ読めます。
 */
function bandPctLine(o){
  if (!o || !o.n) return '';
  const t = BANDS.map(function (b){
    const p = bandPct(o, b.k);
    return p ? '<span style="color:' + b.c + '"><i style="background:' + b.c + '"></i>' +
               b.n + ' ' + p + '%</span>' : '';
  }).filter(Boolean).join('');
  return t ? '<div class="bpct">' + t + '</div>' : '';
}

function bandBar(o, big){
  if (!o.n) return '<div class="bandbar empty"></div>';
  return '<div class="bandbar' + (big ? ' big' : '') + '">' +
    BANDS.map(function (b){
      const p = bandPct(o, b.k);
      if (!p) return '';
      return '<span style="width:' + p + '%;background:' + b.c + '"><i>' +
             p + '%</i></span>';
    }).join('') + '</div>';
}

/**
 * 乗り場ごと・エリアごとの1行。
 * ★乗り場の名前を「…」で切らないこと（ご指摘・2026/11/12
 *   「乗り場名が…でなってしまうと、具体的な場所が分かりません」）。
 *   折り返して、ぜんぶ出します。
 * ★割合だけでは動けないので、平均金額と件数も必ず付けます。
 */
function bandRow(label, o, avg){
  return '<div class="brow"><div class="bl">' + esc(label) + '</div>' +
    '<div class="bb">' + bandBar(o) + bandPctLine(o) +
      '<div class="bmeta">' + (avg ? '平均 ' + yen(avg) : '平均 —') + '　' + o.n + '件</div></div></div>';
}

/* その組の平均金額（不明は外す） */
function bandAvg(rs){ return normalMean_(rs).value; }

/**
 * パーセントの画面。
 *
 * ★まーく様のご指摘（2026/11/12）
 *   「これで載せて、果たして何がわかるのですか？
 *     パーセンテージにすることで、タクシー情報として、
 *     どういうメリットがあるのか…徹底的に考えて見返して作り直して」
 *
 * ★考え直したこと
 *   割合そのものは、見ても動けません。動けるのは
 *   「どこへ行けば、ロング（¥10,000以上）が出やすいか」です。
 *   だから、この画面の軸は **ロングの出やすさ** にしました。
 *     ① ロングが出やすい乗り場（3件以上・多い順）
 *     ② ロングが出やすい時間帯
 *     ③ ぜんぶの内訳と、エリアごとの表
 *   どの行にも「平均金額」と「件数」を付けます。
 *   割合だけだと、1件で100%の乗り場が一番上に来てしまうためです。
 */
/* ★選んだ時間帯（ご指示・2026/11/12）
     「ロングが出やすい乗り場と時間帯はリンクさせてほしいです」
     棒を押すと、その時間帯の乗り場だけになります。空なら全時間です。 */
let hourPick = '';
/* ★「この乗り場は、何時に着けるのがよいか」を見るための選び（ご指示・2026/11/12）。
     空なら、記録の一番多い乗り場を出します。 */
let bestPlace = '';

/** その集まりを、乗り場ごとの並びにします（3件以上・ロング率の高い順） */
function longRank(rs){
  rs = normalDemand_(rs);
  const m = {};
  rs.forEach(function (r){ const p = r.place; if (p) (m[p] = m[p] || []).push(r); });
  return Object.keys(m).map(function (p){
    const o = bandCount(m[p]);
    return { p: p, o: o, L: bandPctL(o), ...normalRank_(m[p]), cat: recCat(m[p][0]) };
  }).filter(x=>x.o.n >= HOT_MIN_N && new Set(m[x.p].filter(r=>!isLeave_(r)&&hasFare(r)).map(r=>r.date)).size>=2)
    .sort((a, b) => b.L - a.L || b.avg - a.avg || b.o.n - a.o.n);
}

/**
 * 時間順の狙い目（ご指示・2026/11/12）
 *
 * ★まーく様のご指示
 *   「どこを、何時に というよりも 何時は、どこ という形にしてください」
 *   「まず、リアルタイムで 近い時間にどこを走るべきなのかが
 *     すぐ分からないといけません
 *     なので、時間帯順にして おすすめの乗り場を出す形にしてください」
 *
 * ★だから、強い順ではなく **時刻の順** に並べます。
 *   一番上がいまの枠。走り出す前に、そこだけ見れば足ります。
 * ★3時間ずつにまとめます（1時間ずつだと、並びすぎて選べません）。
 * ★枠の名前（いま・次…）は付けません。時刻だけで分かります。
 * ★1つの枠に出すのは3か所だけ。枠は4つまで。
 */
/**
 * 乗り場ごとの「何時に着けるのがよいか」（ご指示・2026/11/12）
 *   「乗り場ごとに、何時に着けるのがベストなのかというのも
 *     導き出せるようにしてください」
 *
 * ★乗り場を1つ選んで、その乗り場の時間帯だけを並べます。
 *   前に全部の乗り場を並べたら「どれを攻めれば良いのか分かりません」
 *   とご指摘をいただいたので、1つずつ見る形にしました。
 * ★乗り場ごとでは件数が少ないので、前後1時間をふくめて数えます。
 *   どこまで広げたかは、必ず画面に書きます。
 * ★並べる順は「時刻の順」です。強い順ではありません
 *   （何時に着けるかを決めるための表なので）。
 *   一番よい時間だけ、一言で言い切ります。
 */
/*
 * ★3件以上そろった時間帯が1つでもある乗り場を、数えて返します（2026/11/22）。
 *   選んだ乗り場に出すものが無いとき、行き止まりにしないためです。
 *   「ここなら出せます」と、そのまま押せる形で並べます。
 */
function bestHourRows_(rs){
  rs = normalDemand_(rs);
  const byHour = new Map();
  for (const r of rs) {
    const start = hotQueueAt_(r);
    if (start == null) continue;
    const hour = Math.floor(start <= 6 ? start + 24 : start);
    if (!byHour.has(hour)) byHour.set(hour, []);
    byHour.get(hour).push(r);
  }
  return [...byHour.keys()].sort((a, b) => a - b).map(function (h){
    const rows = [h - 1, h, h + 1].flatMap(hour => byHour.get(hour) || []);
    const o = bandCount(rows);
    return { h, o, L: bandPctL(o), ...normalRank_(rows) };
  }).filter(row => row.o.n >= HOT_MIN_N);
}

function bestReady_(D, cnt){
  const groups = new Map();
  for (const r of D) {
    if (!r.place || cnt[r.place] < HOT_MIN_N) continue;
    if (!groups.has(r.place)) groups.set(r.place, []);
    groups.get(r.place).push(r);
  }
  const ready = [];
  for (const [p, records] of groups) {
    const rows = bestHourRows_(records);
    if (rows.length) ready.push({ p, n: cnt[p], rows });
  }
  return ready.sort((a, b) => b.n - a.n);
}

function bestTimeCard(D, noFilt){
  if (!D || !D.length) return '';
  D = normalDemand_(D);
  if (!D.length) return '<div class="card"><h2>乗り場別の過去実績</h2>' +
    (noFilt ? '' : filterChips(true)) + '<p class="note">この条件で通常日の記録はありません。催事・バラシ・特別日は除いています。</p></div>';
  /* ★【記録】の画面では、しぼり込みの行を出しません（2026/11/24）。
       すぐ下の「過去の記録」に、同じ4つのプルダウンが並んでいるので、
       2か所に同じものが出ると、どちらを触ったのか分からなくなります。 */
  const fch = noFilt ? '' : filterChips(true);
  /* 乗り場ごとの件数。多い順に選べるようにします */
  const cnt = {};
  D.forEach(function (r){ const p = r.place; if (p) cnt[p] = (cnt[p] || 0) + 1; });
  const list = Object.keys(cnt).sort((a2, b2) => cnt[b2] - cnt[a2] || (a2 < b2 ? -1 : 1));
  if (!list.length) return '';
  /* ★はじめに出す乗り場は「中身が出せる所」にします（2026/11/22）。
       ただ件数の多い所を選ぶと、その乗り場に3件そろった時間帯が
       無いときに、開いた瞬間が空っぽになっていました。
       ご自分でえらばれた乗り場は、空でもそのまま出します
       （勝手に別の乗り場へ移ると、何を見ているのか分からなくなるため）。 */
  const ready = bestReady_(D, cnt);
  const pick = (bestPlace && cnt[bestPlace]) ? bestPlace
             : (ready.length ? ready[0].p : list[0]);

  const selected = ready.find(item => item.p === pick);
  const rows = selected ? selected.rows : [];

  /* ★プルダウンのほかに、字でも探せるようにします（ご指示・2026/11/13
       「この乗り場は何時が良いか、も検索候補機能を追加してください」）。 */
  const sel = '<select class="fsel" id="bestPlaceSel">' +
    list.map(p => '<option value="' + esc(p) + '"' + (p === pick ? ' selected' : '') + '>' +
      esc(p) + '（' + cnt[p] + '件）</option>').join('') + '</select>' +
    '<div class="ktfind"><input class="ja" id="bestFind" data-pick="bestSug"' +
    /* ★字数を切り詰めます（ご指摘・2026/12/06）。
         「乗り場を探す（例：梅田）」では、細い機種で
         「乗り場をさが」までしか出ず、言葉が途中で切れていました。
         すぐ左のプルダウンが乗り場なので、「探す」だけで通じます。 */
    ' placeholder="探す">' +
    '<div class="fsug" id="bestSug"></div></div>';

  if (!rows.length) {
    /* ★行き止まりにしません（2026/11/22）。
         3件以上そろっている乗り場を、そのまま押せる形で並べます。 */
    const ok = ready.slice(0, 6);
    const go = ok.length
      ? '<p class="note">いま出せるのは、この乗り場です。</p><div class="chips">' +
        ok.map(function (x){
          return '<button class="chip" data-bestgo="' + esc(x.p) + '">' +
                 esc(x.p) + '（' + x.n + '件）</button>'; }).join('') + '</div>'
      /* ★どの乗り場も出せないときは、何が効いているのかを書きます。
           絞り込みのせいなのか、記録そのものが足りないのかで、
           次にすることが変わるためです。 */
      : '';
    /* ★同じことを二度書きません（2026/11/22）。
         前は「どの乗り場も3件そろいません」と
         「◯◯は、3件以上そろった時間帯がありません」が
         並んで出ていて、読む手間が二重になっていました。 */
    const msg = ok.length
      ? esc(pick) + ' は、3件以上そろった時間帯が、まだありません。'
      : (filtOn()
          ? '記録が3件以上ある乗り場はありません。絞り込みで期間や曜日を変更できます。'
          : esc(pick) + ' は、3件以上そろった時間帯が、まだありません。');
    return '<div class="card"><h2>乗り場別の過去実績</h2>' +
      '<div class="bsel">' + sel + '</div>' + fch + go +
      '<div class="empty">' + msg + '</div></div>';
  }

  /* 一番よい時間（ロング率が高い順。同じなら、1本の平均金額が高いほう）
       ★【計算方法】の箱（HOW_TXT.best）にも、同じことを書いています。
         どちらか片方だけを直すと、画面が嘘になります。 */
  const top = rows.slice().sort((a2, b2) => b2.L - a2.L || b2.avg - a2.avg)[0];
  const body = rows.map(function (x){
    const on = (x === top);
    return '<div class="btrow' + (on ? ' top' : '') + '">' +
      '<span class="bth">' + x.h + '時台</span>' +
      '<span class="btb">' + bandBar(x.o) + bandPctLine(x.o) + '</span>' +
      '<span class="btv">' + x.L + '%</span>' +
      '<span class="btm">平均 ' + x.avgLabel + '<i>' + x.avgN + '</i></span></div>';
  }).join('');

  return '<div class="card"><h2>乗り場別の過去実績</h2>' +
    '<div class="bsel">' + sel +
    ledgerMap_(pick) + '</div>' +
    /* ★曜日や期間でも、この場で絞り込めます（2026/11/22）。
         平日と金土では、同じ乗り場でも狙う時間が違うためです。
         はじめは たたんであるので、表がすぐ見えます。 */
    fch +
    /*
     * ★おすすめの乗り場を、一番大きく出します（ご指摘・2026/12/06
     *   「これだと、どこの乗り場が良いのか、パッと見で分かりません
     *     おすすめの乗り場名がしっかり目立つ形にしてください」）。
     *   前は、ほかの注意書きと同じ小さな字で1行に混ぜていたので、
     *   肝心の乗り場名が埋もれていました。
     */
    '<div class="bestbig">' +
      /* ★「おすすめの乗り場」とは書きません（ご指示・2026/12/07）。
             ここは、選んでいる乗り場の中身を出す所です。 */
      '<b class="bbp">' + esc(pick) + '</b>' +
      '<span class="bbt">' + top.h + '時台</span>' +
      '<span class="bbm">ロング ' + top.L + '%／通常日平均 ' + top.avgText +
        '／全' + top.o.n + '件</span>' +
    '</div>' +
    '<div class="btlist">' + body + '</div>' +
    '<p class="note">並び始めた時間帯の順。待ち不明は乗車時刻で集計。催事・バラシ・特別日を除いた過去の集計です。現在の営業状況は示しません。平均の横は対象件数です。' +
      '<span class="wrap-unit">前後1時間をふくめて数え、</span><span class="wrap-unit">3件未満は出しません。</span>' +
      '<button class="howbtn" type="button" data-how="best">計算方法</button></p>' +
    '<div class="legend">' + BANDS.map(bd => '<span><i style="background:' + bd.c + '"></i>' + bd.n + '</span>').join('') + '</div></div>';
}

function hourPlanCard(D){
  if (!D || !D.length) return '';
  const c = hotNow();
  D = window.TNCalendar?.forecast?.(D, c.date) || [];
  if (!D.length) return '';
  const blocks = [];
  let st = Math.floor(c.early ? HOT_FROM : c.h);
  while (st <= HOT_TO && blocks.length < 4) {
    blocks.push({ a: st, b: Math.min(st + 2, HOT_TO) });
    st += 3;
  }
  let bb = '';
  blocks.forEach(function (bk, i){
    const t = D.filter(function (r){
      const h = Math.floor(r.dep);
      return h >= bk.a && h <= bk.b;
    });
    const rk = longRank(t);
    const o = bandCount(t);
    /* ★3件そろっていない時間の枠は、まるごと出しません（ご指示・2026/11/16
         「不要なもの(データ参考にならないもの)は極力非表示にして、
           必要最低限だけがパッと可視化できることを全ページで徹底してください」）。
         「記録なし」の枠が並ぶと、見るところが分からなくなります。 */
    if (!rk.length) return;
    bb += '<div class="blk3' + (i === 0 ? ' now' : '') + '">' +
      /* ★「いま／次／そのあと」の札は、出しません（ご指示・2026/11/12）。
           時刻だけで分かります。いまの枠は、赤い枠で見分けます。 */
      '<div class="b3h"><b>' + bk.a + '〜' + bk.b + '時</b>' +
      '<span>' + (o.n ? ('ロング ' + bandPctL(o) + '%・' + o.n + '件・通常日平均 ' + normalMean_(t).text) : '記録なし') + '</span>' +
      '</div>' +
      longRows(rk, 3) +
      '</div>';
  });
  if (!bb) return '';
  return '<div class="card plan3"><h2>時間帯ごとの おすすめ乗り場</h2>' +
    '<p class="note">いま ' + esc(fmtD(c.date)) + ' ' + esc(c.clock) + '。' +
    (c.early ? 'まだ乗務の時間ではないので、' + HOT_FROM + '時からの枠で出しています。' : '') +
    '<b>時間の順</b>に並べています。一番上が、いま走る枠です。押すと地図が開きます。</p>' +
    bb + '</div>';
}

/** 並びの1行（押すと地図が開きます） */
/** ロングが1本も出ていないか（0％の行を並べないための見分け） */
function longNoL(rank){
  return !!(rank && rank.length) && rank.every(function (x){ return !x.L; });
}
/** そのときに、表の「上」に出す一言 */
function longNote(rank){
  return longNoL(rank)
    ? '<div class="note">この範囲では、ロング（¥10,000以上）が<b>1本も出ていません</b>。' +
      'かわりに、1本の平均金額が高い順に並べています。</div>'
    : '';
}
/* ================================================================
 *  乗り場ランキング（ミドル以上が出る割合）
 *  ご指示・2026/12/03「乗り場ランキングを出して、乗り場別に
 *  ミドル以上が出る確率をパーセンテージで出して見やすくしてください」
 *
 *  ★ミドル以上＝**¥5,000以上**（ミドルとロングを合わせたもの）。
 *  ★数えるのは、**金額の入った記録だけ**。
 *    「不明」を0円として数えると、割合が低く出て 嘘になります。
 *  ★**3件より少ない乗り場は出しません。** 1件は たまたまの1本で、
 *    それを「100パーセント」と並べると、走る先を間違えます。
 * ================================================================ */
/*
 * 乗り場を押したときの、詳しい中身（ご指摘・2026/12/08）。
 *  ★一覧から外したものは、ぜんぶ ここに入れてあります。
 *    5段階の内訳／ロング率／1本の平均／先輩データ／乗せられた割合。
 *  ★一覧に出す数と、ここで出す数は **同じ係**で出します。
 *    別々に数えると、押す前と後で数字が食い違います。
 */
/*
 * 時間帯の棒を押したときの、詳しい中身（ご指示・2026/12/08
 *   「これも同じく、タップしたら各データが具体的な詳細が分かる
 *     ポップアップが出るようにしてください」）。
 * ★一覧（棒）に出している数と、ここで出す数は **同じ係**で出します。
 *   別々に数えると、押す前と後で数字が食い違います。
 * ★押すと その時間だけに絞る動きは、箱の中のボタンに残してあります
 *   （押しただけで絞ると、何の数字だったのかが分からないままでした）。
 */
let hourRows_ = {};
function hourPop_(h){
  const rows = hourRows_[h];
  if (!rows || !rows.length) return;
  const o = bandCount(rows), g = gotPct(o);
  const mid = (o.M || 0) + (o.L || 0) + (o.LL || 0);
  const H = [];
  H.push('<div class="mprow"><b>記録</b><span>' + (rows.length) + '件（金額の入ったもの ' +
    o.n + '件' + (o.unk ? '・不明 ' + o.unk + '件' : '') + '）</span></div>');
  if (o.n) {
    H.push('<div class="mprow"><b>通常日平均</b><span>' + normalMean_(rows).text + '</span></div>');
    H.push('<div class="mprow"><b>ミドル以上</b><span>' +
      (mid * 100 / o.n).toFixed(1) + '%・¥5,000以上（' +
      mid + '／' + o.n + '件）</span></div>');
    H.push('<div class="mprow"><b>ロング</b><span>' + bandPctL(o) +
      '%・¥10,000以上（' + ((o.L || 0) + (o.LL || 0)) + '／' + o.n + '件）</span></div>');
  } else {
    H.push('<p class="note">金額が分かる乗車は0件です。</p>');
  }
  {
    const w = rows.filter(function (r){ return !isUnk(r.wait); }).map(function (r){ return +r.wait; });
    H.push('<div class="mprow"><b>待ち（中央の値）</b><span>' +
      (w.length ? Math.round(medOf_(w)) + '分（' + w.length + '件）' : '不明') + '</span></div>');
  }
  if (g != null) {
    H.push('<div class="mprow"><b>並んで乗せられた</b><span>' + g + '%</span></div>');
  }
  H.push('<div class="mpband">' + bandBar(o, true) + bandPctLine(o) + '</div>');
  /* その時間に、どの乗り場だったか（多い順に3つまで） */
  {
    const cnt = {};
    rows.forEach(function (r){
      const k = r.place || '（乗り場なし）';
      if (!cnt[k]) cnt[k] = [];
      cnt[k].push(r);
    });
    const ks = Object.keys(cnt).sort(function (a, b){ return cnt[b].length - cnt[a].length; });
    H.push('<p class="mdef">この時間の乗り場</p>');
    ks.slice(0, 3).forEach(function (k){

      H.push('<div class="mprow"><b>' + esc(k) + '</b><span>' + cnt[k].length +
        '件・通常日平均 ' + normalMean_(cnt[k]).text + '</span></div>');
    });
    if (ks.length > 3) H.push('<p class="note">ほかに ' + (ks.length - 3) + 'か所あります。</p>');
  }
  /* ★★★ いつの記録かを、1件ずつ出します（ご指摘・2026/12/08
       「具体的な日時が分かりませんが？」）。
     件数と平均だけでは、いつ・どこの話なのか分かりませんでした。 */
  {
    const L = rows.slice().sort(function (a, b){
      return String(b.date || '').localeCompare(String(a.date || '')) ||
             ((+b.dep || 0) - (+a.dep || 0));
    });
    H.push('<p class="mdef">この時間の記録（' + L.length + '件）</p>');
    H.push('<div class="mndet">' + L.slice(0, 40).map(mnDetRow_).join('') + '</div>');
    if (L.length > 40) H.push('<p class="note">古いほうの ' + (L.length - 40) +
      '件は、ここには出していません。</p>');
  }
  H.push('<p class="note">0〜6時は、その夜の続きとして数えています。</p>');
  H.push('<div class="actions">' +
    (String(hourPick) === String(h)
      ? '<button class="btn" data-hrpick="">全時間に戻す</button>'
      : '<button class="btn" data-hrpick="' + h + '">この時間だけで並べる</button>') +
    '</div>');
  popBox_(rankHourLabel_(h), H.join(''));
}

let midPop_ = {};
/*
 * 乗り場1つぶんの数を、その場で数えます（ご指示・2026/12/08
 *   「全ページ見直して、データ系は対象をタップしたら
 *     具体的な詳細データが出るようになってるのか見返してください」）。
 * ★【パーセント】のランキング以外のページ（地図・記録など）から
 *   押されたときは、覚えていないので、ここで数えます。
 * ★数え方は、ランキングと1つも変えません（同じ係を通します）。
 */
function midCalc_(p){
  const rows = normalDemand_(visible()).filter(function (r){ return String(r.place || '') === String(p); });
  if (!rows.length) return null;
  const ob = bandCount(rows);
  const w = rows.filter(function (r){ return !isUnk(r.wait); }).map(function (r){ return +r.wait; });
  const mid = (ob.M || 0) + (ob.L || 0) + (ob.LL || 0);
  return { p: p, o: ob, ...normalRank_(rows),
    pct: ob.n ? (mid * 100 / ob.n) : 0,
    wn: w.length, wmed: w.length ? medOf_(w) : 0 };
}
function midPlacePop_(p){
  const x = midPop_[p] || midCalc_(p);
  if (!x) return;
  const g = gotPct(x.o);
  const H = [];
  H.push('<p class="mdef">ミドル以上＝¥5,000以上（ミドル＋ロング）</p>');
  if (x.o.n) {
    H.push('<div class="mprow"><b>ミドル以上</b><span>' + x.pct.toFixed(1) +
      '%（' + ((x.o.M || 0) + (x.o.L || 0) + (x.o.LL || 0)) + '／' + x.o.n + '件）</span></div>');
    H.push('<div class="mprow"><b>ロング</b><span>' + bandPctL(x.o) +
      '%・¥10,000以上（' + ((x.o.L || 0) + (x.o.LL || 0)) + '／' + x.o.n + '件）</span></div>');
    H.push('<div class="mprow"><b>通常日平均</b><span>' + x.avgText + '</span></div>');
  } else {
    H.push('<p class="note">金額が分かる乗車は0件です。</p>');
  }
  H.push('<div class="mprow"><b>待ち（中央の値）</b><span>' +
    (x.wn ? Math.round(x.wmed) + '分（' + x.wn + '件）' : '不明') + '</span></div>');
  if (g != null) {
    H.push('<div class="mprow"><b>並んで乗せられた</b><span>' + g + '%（' +
      ((x.o.n || 0) + (x.o.unk || 0)) + '／' +
      ((x.o.n || 0) + (x.o.unk || 0) + x.o.lv) + '回）</span></div>');
  }
  H.push('<div class="mpband">' + bandBar(x.o, true) + bandPctLine(x.o) + '</div>');
  const sp = senpaiNote_(p);
  if (sp) H.push('<p class="note">' + sp + '</p>');
  H.push('<div class="actions">' + ledgerMap_(p) + '</div>');
  if (x.o.unk) H.push('<p class="note">金額が「不明」の記録 ' + x.o.unk +
    '件は、ロング率と平均運賃から除いています。</p>');
  popBox_(p, H.join(''));
}

function midRank(rs){
  rs = normalDemand_(rs);
  const m = Object.create(null);
  rs.forEach(function (r){ const p = r.place; if (p) (m[p] = m[p] || []).push(r); });
  return Object.keys(m).map(function (p){
    const o = bandCount(m[p]);
    /* ★待ち時間の中央値（ご指摘・2026/12/08）。
         付け待ちで一番 知りたいのは「どれくらい待つか」です。
         平均だと、1本の長い待ちに引っぱられます。
       ★離脱のぶんも入れます（並んだ時間は同じだからです）。 */
    const wt = m[p].filter(function (r){ return !isUnk(r.wait); })
                   .map(function (r){ return +r.wait || 0; });
    return { p: p, o: o, rows: m[p], wn: wt.length, wmed: medOf_(wt),
             /* ★ミドル以上 ＝ ¥5,000以上（ミドル＋ロング＋超ロング）。
                    5段階になっても、数え方は変えません。 */
             pct: o.n ? Math.round(((o.M || 0) + (o.L || 0) + (o.LL || 0)) / o.n * 1000) / 10 : 0,
             ...normalRank_(m[p]), cat: recCat(m[p][0]) };
  }).filter(x=>x.o.n >= HOT_MIN_N && new Set(x.rows.filter(r=>!isLeave_(r)&&hasFare(r)).map(r=>r.date)).size>=2)
    .sort(function (a, b){ return b.pct - a.pct || b.o.n - a.o.n || b.avg - a.avg; });
}

/* ----------------------------------------------------------------
 *  この表は「どういうデータなのか」を、頭に出します
 *  （ご指示・2026/12/03「確実な根拠（曜日別、時間帯、データ数）は
 *    しっかり分かるようにして、どういうデータなのか分かるように」）。
 *
 *  ★走る前に見るものなので、長い1文にしません。
 *    「いつの」「どの曜日の」「何時の」「誰の」「何件」を、分けて並べます。
 *  ★数えた件数は、**金額の入った記録のぶん**です。
 *    「不明」が何件あって、数えていないのかも、その場に書きます。
 * ---------------------------------------------------------------- */
function dataWhat_(rs, hr, shown){
  const ds = rs.map(function (r){ return r.date; }).filter(Boolean).sort();
  const o = bandCount(rs);
  const pl = {};
  rs.forEach(function (r){ if (r.place) pl[r.place] = 1; });
  const unk = o.unk;
  const day = (DAY_CHIPS.filter(function (d){ return d.k === onlyDay; })[0] || {}).n || 'すべて';
  const li = function (k, v){
    return '<li><b>' + esc(k) + '</b><span>' + esc(v) + '</span></li>';
  };
  /* ★長いので、たたんでおきます（ご指示・2026/12/07
         「もっと短縮するか、三などで、折りたたむなどして、
           メインをしっかり情報量を限定させて出して」）。
       押したときだけ開きます（何で数えたかは、必ず読めるように残します）。 */
  let o2 = '<ul class="dwhat">';
  /* ★「期間」と「ほんとうに記録のあった日」は、分けて書きます。
       1行にまとめると、日付が2組 並んで、どちらのことか分かりません。 */
  o2 += li('期間', periodLabel());
  if (ds.length) o2 += li('記録のある日', fmtD(ds[0]) + '〜' + fmtD(ds[ds.length - 1]));
  o2 += li('営業曜日', day);
  o2 += li('時間帯', (hr === '' || hr == null) ? 'すべての時間' : (hr + '時台'));
  o2 += li('誰の記録', onlyMine ? '自分だけ' : '全員');
  if (onlyPlace) o2 += li('乗り場', splitSel(onlyPlace).place || onlyPlace);
  if (onlyBig || onlyCat) o2 += li('エリア', [onlyBig, onlyCat].filter(Boolean).join('／'));
  /* ★「乗り場 17か所」とだけ書くと、並んでいるのが5行のときに
       どこへ消えたのか分かりません。3件以上の数も、その場に書きます。
     ★字は、できるだけ短くします（ご指示・2026/12/06
       「必要最低限に文字数を極限まで減らして」）。中身は落としません。 */
  o2 += li('数えた記録', o.n + '件（乗り場' + Object.keys(pl).length +
    (shown == null ? '' : '・3件以上' + shown) + (unk > 0 ? '・不明' + unk + '除く' : '') +
    (o.lv ? '・離脱' + o.lv + '除く' : '') + '）');
  /* 見出しの行に、一番 大事な2つ（期間・件数）だけ出しておきます */
  const head = periodLabel() + '／' + o.n + '件';
  return '<details class="dwrap"><summary>集計条件' +
    '<i>' + esc(head) + '</i></summary>' + o2 + '</ul></details>';
}

/*
 * 先輩からいただいたデータを、同じ乗り場の行に 参考として出します
 * （ご指示・2026/12/07「データは過去データとしての記録として、
 *   データ分析用に組み込んでください」）。
 *
 * ★**名前が ぴたりと同じときだけ**出します。
 *   新地1・2・4・5・7・17・21番、東向き／西向きのように、
 *   似ていても 別の乗り場なので、あいまいに結びつけません。
 * ★**数え方が違います**（先輩＝取り分5,000円以上（仮）・迎車と高速を除く／
 *   この台帳＝10,000円以上）。だから、その場に必ず そう書きます。
 * ★記録そのものには、1件も混ぜません。
 */
function senpaiOf_(p){
  const q = String(p || '');
  if (!q) return null;
  return SENPAI.filter(function (x){ return x.p === q; })[0] || null;
}
function senpaiNote_(p){
  const x = senpaiOf_(p);
  if (!x) return '';
  /* ★★★ 基準額を、数値のすぐ横に書きます（ご指摘・2026/12/08
         「同じ行に二つの率を出すなら、数値のすぐ横に基準額が必要です」）。
       先輩＝取り分5,000円以上（仮）／この台帳＝乗車金額1万円以上。
       注意書きだけでは、並んだ2つの数字を そのまま比べてしまいます。 */
  return '<i class="spref">先輩データ ロング ' + x.L + '%' +
         '<b>（取り分5,000円以上・この台帳は乗車1万円以上）</b></i>';
}

function rankPercentage(label, percent, hits, total, few){
  const value = Math.min(100, Math.max(0, Number(percent) || 0));
  return '<span class="mv"><span class="rateName">' + esc(label) + '</span>' +
    '<b>' + Number(value.toFixed(1)) + '<small>%</small></b>' +
    '<em>' + total + '件中' + hits + '件' + (few ? '<span class="mks">※</span>' : '') + '</em>' +
    '<span class="rateRail" aria-hidden="true"><i style="width:' + value + '%"></i></span></span>';
}
/* Show the denominator, count and distribution for each stand, grouped by area. */
function rankBands_(counts){
  if (!counts.n) return '';
  const colors = BANDS.filter(b => counts[b.k]);
  return '<div class="rrBar" aria-hidden="true">' +
    colors.map(b => '<span style="background:' + b.c + ';flex:' + counts[b.k] + '"></span>').join('') +
    '</div><ul class="rrKey" aria-label="運賃帯別の内訳">' +
    colors.map(b => '<li title="' + esc(b.d) + '"><i style="background:' + b.c + '"></i>' +
      esc(b.n) + ' <b>' + bandPct(counts,b.k) + '%</b></li>').join('') + '</ul>';
}

function rankEntry_(x,i){
  const hits = x.o.M + x.o.L + x.o.LL;
  const wait = x.wn ? Math.round(x.wmed) + '分' : '不明';
  return '<li class="rrItem">' +
    '<div class="rrTop"><span class="rrNo">' + (i+1) + '<small>位</small></span>' +
    ledgerMap_(x.p) + '<button type="button" class="rrName" data-midp="' + esc(x.p) + '" aria-label="' + esc(x.p) +
    'の内訳を見る">内訳<span aria-hidden="true">›</span></button></div>' +
    '<div class="rrMetrics">' +
    '<div class="rrPrimary"><span>5,000円以上</span><strong>' + x.pct + '<small>%</small></strong>' +
    '<span>' + x.o.n + '件中' + hits + '件' + (x.o.n < MID_FEW_N ? ' ※' : '') + '</span></div>' +
    '<div><span>通常日平均 ' + x.avgN + '</span><strong>' + x.avgLabel + '</strong>' +
    '<span>1万円以上 <b>' + bandPctL(x.o) + '%</b></span></div>' +
    '<div><span>待ち時間</span><strong>' + wait + '</strong>' +
    '<span>' + (x.wn ? x.wn + '件の中央値' : '記録なし') + '</span></div>' +
    '</div>' + rankBands_(x.o) + '</li>';
}

function midRankCard(rs, n, filt, hourNote){
  const counts = bandCount(rs);
  const places = new Map();
  for (const r of rs) {
    const area = recBig(r);
    if (!places.has(area)) places.set(area, []);
    places.get(area).push(r);
  }
  midPop_ = Object.create(null);
  const items = [];
  const blocks = BIG_ORDER.map(area => {
    const ranked = midRank(places.get(area) || []);
    if (!ranked.length) return '';
    const top = n ? ranked.slice(0,n) : ranked;
    for (const x of top) { midPop_[x.p] = x; items.push(x); }
    return '<section class="rrArea"><h3>' + esc(area) + '<small>' + top.length +
      'か所</small></h3><ol class="rrList">' + top.map(rankEntry_).join('') + '</ol></section>';
  });
  midRankCard.last = items;
  const caption = '<div class="rrContext"><span>対象 ' + counts.n + '件</span>' +
    '<span>運賃の記録が' + HOT_MIN_N + '件以上の乗り場</span>' +
    (counts.unk ? '<span>運賃不明の' + counts.unk + '件を除外</span>' : '') +
    (counts.lv ? '<span>離脱' + counts.lv + '件を除外</span>' : '') + '</div>';
  const helper = '<div class="rrHelp"><span>※ ' + MID_FEW_N + '件未満は参考値です。</span>' +
    '<button type="button" data-mhelp="1">運賃帯と集計方法</button></div>';
  return '<section class="card rrPanel"><h2>乗り場別｜5,000円以上の割合</h2>' +
    (filt ? filterChips(true) : '') + (hourNote || '') + caption +
    (items.length ? helper + blocks.join('') :
      '<p class="note">この条件に合う乗り場がありません。期間や曜日を広げると、比較できる場合があります。</p>') +
    '</section>';
}

const MID_FEW_N = 10;

function midHelpPop_(){
  calcPopup('運賃帯と集計方法', [
    '各乗り場で運賃が5,000円以上だった件数を、運賃が分かる件数で割った割合です。',
    '運賃不明と離脱は割合と平均運賃から除きます。待ち時間は、待ち時間が記録された分の中央値です。',
    '運賃の記録が' + HOT_MIN_N + '件以上の乗り場をエリアごとに順位付けしています。',
    '※は運賃の記録が' + MID_FEW_N + '件未満の参考値です。1件の影響が大きいため件数も確認してください。',
    '実績の割合から、次の乗車の運賃を保証することはできません。',
    ...BANDS.map(b => b.n + '　' + b.d),
    '割合は小数第1位までの四捨五入で、合計が100%にならないことがあります。'
  ], '　パーセント');
}

function longRows(rank, n){
  if (!rank.length) return '<div class="note">3件以上 記録のある乗り場が、まだありません。</div>';
  /* ★ロングが1本も出ていないときは、0％の行を並べません（2026/11/22）。
       「ロングが出やすい乗り場」という題の下に 0％ が並ぶと、
       どこも同じに見えて、走る前に何も決められません。
       かわりに、1本の平均金額が高い順に並べ直します。
       （数字をごまかすのではなく、ロング率は「—」と書いて外します） */
  const noL = longNoL(rank);
  const rows = noL
    ? rank.slice().sort(function (a, b){ return b.avg - a.avg || b.o.n - a.o.n; })
    : rank;
  return rows.slice(0, n || 8).map(function (x, i){
    /* ★ここも、行ぜんぶを地図のリンクにしません（同じご指摘） */
    return '<div class="lrow">' +
      '<span class="li">' + (i + 1) + '</span>' +
      '<span class="lp">' + ledgerMap_(x.p) +
        '<i>' + esc(x.cat) + '</i></span>' +
      '<span class="lv' + (noL ? ' nov' : '') + '">' + (noL ? '—' : x.L + '%') + '</span>' +
      '<span class="ln">通常日 ' + x.avgLabel + '<i>' + x.avgN + '</i></span></div>';
  }).join('');
}
const longHead = '<div class="lhead"><span class="li"></span><span class="lp">乗り場</span>' +
  '<span class="lv">ロング率</span><span class="ln">1本の平均金額</span></div>';

/**
 * パーセントの画面。
 *
 * ★まーく様のご指摘（2026/11/12）
 *   「これで載せて、果たして何がわかるのですか？」
 *   → 割合そのものでは動けません。動けるのは
 *     「どこへ行けば、ロング（¥10,000以上）が出やすいか」です。
 *
 * ★さらにご指示（2026/11/12）
 *   「ロングが出やすい乗り場と時間帯はリンクさせてほしいです
 *     時間帯別に、どこの乗り場がアツいのかをランキング形式に」
 *   → 時間帯の棒を押すと、その時間の乗り場だけになります。
 *     下に「時間帯べつの乗り場ランキング」も、まるごと並べます。
 */
/* ================================================================
 *  ★【％】は、2つの見方に分けました（ご指示・2026/11/22）
 *    「ダイスケさん案：折れ線グラフ／カイトくん案：パーセント／
 *      シュンくん案：乗り場別、何時がアツいか
 *      この3つを一先ず主軸にしたサイトにしたい」
 *
 *    「乗り場別」は、これまで【％】の一番上に置いていました。
 *    主軸の1つなので、1ページ立てにして、1回押せば行ける所に出します。
 *  ★押しどころ（タブ）は10こで変えていません。
 *    11こにすると、5列2段からはみ出して3段になるためです。
 * ================================================================ */
const R_KINDS = [
  { k: 'ratio', n: 'ロング率', s: 'どこが・何時に出るか' },
  { k: 'best',  n: '乗り場別', s: 'この乗り場は何時' }
];
const rMenu = (now) => '<div class="gmenu">' + R_KINDS.map(x =>
  '<button class="gm' + (now === x.k ? ' on' : '') + '" data-rk="' + esc(x.k) + '">' +
  '<b>' + esc(x.n) + '</b><i>' + esc(x.s) + '</i></button>').join('') + '</div>';

/** 乗り場別、何時がアツいか（1ページ立て・2026/11/22） */
/* ★【乗り場別】は【パーセント】にまとめました（ご指示・2026/11/25）。
     前の押しどころを覚えておられる方のために、同じ中身を出します。 */
function paneBest(){ return paneRatio(); }

function rankHourLabel_(h) {
  return String(+h % 24) + '時台';
}
function paneRatio(){
  const records = normalDemand_(visible());
  const grouped = new Map();
  hourRows_ = Object.create(null);
  for (const r of records.filter(hasDep)) {
    const h = Math.floor(+r.dep);
    if (!grouped.has(h)) grouped.set(h, []);
    grouped.get(h).push(r);
  }
  const hours = [...grouped.keys()].sort((a,b)=>a-b).map(h => {
    const rows = grouped.get(h);
    hourRows_[h] = rows;
    return { h, o: bandCount(rows), ...normalRank_(rows) };
  }).filter(x => x.o.n);
  if (hourPick !== '' && !hours.some(x => x.h === +hourPick)) hourPick = '';
  const picked = hourPick !== '';
  const reset = picked ? '<p class="hrnow"><span>発車時刻が<b>' + rankHourLabel_(hourPick) +
    '</b>の記録を表示中</span><button type="button" class="chip warn rst" data-hr="">全時間帯に戻す</button></p>' : '';
  const rank = midRankCard(picked ? grouped.get(+hourPick) : records, null, true, reset);
  if (!hours.length) return rank;
  const order = hours.filter(x => x.o.n >= HOT_MIN_N).sort((a,b) => bandPctL(b.o) - bandPctL(a.o) || b.o.n - a.o.n);
  const best = order[0];
  const primary = best && bandPctL(best.o) > 0
    ? '<p class="rrSummary">1万円以上の割合が最も高いのは <b>' + rankHourLabel_(best.h) +
      '</b>（' + bandPctL(best.o) + '%・' + best.o.n + '件）。' + HOT_MIN_N + '件以上の時間帯で比較しています。</p>'
    : '';
  const lines = hours.map(x => {
    const long = x.o.L + x.o.LL;
    const pct = bandPctL(x.o);
    const on = picked && +hourPick === x.h;
    return '<button class="rrHour' + (on ? ' selected' : '') + '" type="button" data-hr="' + x.h +
      '" aria-label="' + rankHourLabel_(x.h) + 'の詳細。' + x.o.n + '件中' + long + '件が1万円以上">' +
      '<span>' + rankHourLabel_(x.h) + '</span>' +
      '<span class="rrHourTrack"><i style="width:' + pct + '%"></i><b>' + pct + '%</b></span>' +
      '<span>' + long + ' / ' + x.o.n + '</span><span>' + x.avgCell + '</span></button>';
  }).join('');
  return rank + '<section class="card rrPanel rrHourChart"><h2>時間帯別｜1万円以上の割合</h2>' +
    primary + '<p class="rrInstruction">時間帯を押すと、運賃の内訳と乗り場を確認できます。</p>' +
    '<div class="rrHour rrHourHead"><span>発車</span><span>1万円以上</span><span>件数 / 全体</span><span>通常日平均</span></div>' +
    lines + '</section>';
}


/* ============================================================
 *  仕掛けを、ここから起こす（ご指示・2026/11/13）
 *
 *  ★まーく様のご指示
 *    「止まってしまった際や、あらゆるエラーにおいて
 *      基本的に僕が行わずに、クロちゃんに依頼したら
 *      クロちゃん側で全て直せる仕組みづくりにして欲しい」
 *    「毎回、スプシにおいても色々やらないといけないの面倒なので」
 *
 *  ★一番 面倒だったのは、止まったときに
 *    スプレッドシートを開いて【拡張機能】→【Apps Script】…と
 *    たどらせていたことです。それをやめます。
 *
 *  ★ここ（TAXI NOTE）に【仕掛けを起こす】のボタンを置きます。
 *    押すと、GASの受け口が開きます。開いた時点で、GAS側は
 *      ① 自分を診て直す（見張りの立て直し・受け口の公開し直し）
 *      ② 新しい中身を取り込む
 *      ③ 頼まれごと（errand.json）を走らせる
 *    を、ぜんぶ自分でやります。指は1回だけです。
 *
 *  ★止まっていることにも、こちらから気づけるようにします。
 *    イベントの紙が20時間より古ければ、一番上に赤い帯を出します。
 * ========================================================== */
let gasInfo = null;
let gasStat = null;
let gasStatusRead = false;
async function gasLoad(){
  try {
    const r = await fetch(webAssetPath('data/gas.json'), { cache: 'no-store' });
    gasInfo = r.ok ? await r.json() : null;
  } catch (e) { gasInfo = null; }
  /* ★仕組みの様子（ご質問・2026/11/15
       「Googleスクリプトのページを、webサイトの方にも表示させることは
         できないのでしょうか」）。無くても、ほかは動きます。 */
  try {
    const r2 = await fetch(webAssetPath('data/status.json'), { cache: 'no-store' });
    gasStat = r2.ok ? await r2.json() : null;
  } catch (e) { gasStat = null; }
  gasStatusRead = true;
  gasPoke();
  if (tab === 'sys' && ME) render();
}

/* ------------------------------------------------------------
 *  台帳を開いた人が、そのまま 仕掛けを起こす（ご指示・2026/11/16）
 *
 *  ★まーく様のご指示
 *    「それと、スプシはまた止まってたりしてませんか？
 *      これ、何回止まれば気が済むんですか？
 *      二度と止まらない仕組みづくりにしてください」
 *
 *  ★これまでの弱点は、はっきりしていました。
 *    Googleの見張り（決まった時刻にひとりでに動くしかけ）が
 *    全部 消えると、中からは誰も動かせません。
 *    外から受け口を叩けば起き上がるのですが、
 *    **叩く人が まーく様しかいませんでした**。
 *    だから、止まったことに気づくまで 止まったままでした。
 *
 *  ★ここからは、**台帳を開いた人みんな**が、黙って叩きます。
 *    乗務員の方は、ひと晩に何度も この画面を開かれます。
 *    開くたびに受け口が叩かれるので、見張りが消えても すぐ戻ります。
 *
 *  ★押していただくことは、何もありません。画面も変わりません。
 *  ★お金はかかりません（受け口は無料のまま。LINEの通数にも入りません）。
 *  ★その端末から叩くのは 30分に1回までです。
 *    受け口の側でも、診るのは1時間に1回・取り込みは3分に1回までに
 *    しぼってあるので、何人が開いても重くなりません。
 * ---------------------------------------------------------- */
const GAS_POKE_KEY = 'tn_poke_at';
function gasPoke(){
  try {
    const u = (gasInfo && gasInfo.exec) ? String(gasInfo.exec) : '';
    if (!u || !/^https:\/\/script\.google\.com\//.test(u)) return;
    let last = 0;
    try { last = Number(localStorage.getItem(GAS_POKE_KEY) || 0); } catch (e) {}
    if (last && Date.now() - last < 30 * 60 * 1000) return;
    try { localStorage.setItem(GAS_POKE_KEY, String(Date.now())); } catch (e) {}
    /*
     * ★返事は読みません（読もうとすると、よその住所なので断られます）。
     *   こちらは「叩く」だけで用が足ります。
     *   しくじっても、画面には何も出しません（ふだんは1通も出さない決まり）。
     */
    fetch(u, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' })
      .catch(function (){});
  } catch (e) {}
}

/*
 * 仕組みの様子（まーく様だけ）。
 * ★スクリプトの画面そのものは、ここには出せません。
 *   Googleのログインが要るうえ、よそのページの中には
 *   出せない決まりになっているためです。
 *   そのかわり「いまの様子」と、押しどころを出します。
 */
function gasStatusTime_(value, snapshot){
  let label = typeof value === 'string' ? value : '';
  if (/^\d{2}-\d{2} \d{2}:\d{2}$/.test(label) && /^\d{4}-\d{2}-/.test(snapshot || '')) {
    const year = Number(snapshot.slice(0,4)) - (label.slice(0,2) > snapshot.slice(5,7) ? 1 : 0);
    label = year + '-' + label;
  }
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(label)) return NaN;
  const time = Date.parse(label.replace(' ','T') + ':00+09:00');
  if (!Number.isFinite(time)) return NaN;
  return new Date(time + 9*3600000).toISOString().slice(0,16).replace('T',' ') === label ? time : NaN;
}
function gasAgo_(minutes){
  if (!Number.isFinite(minutes) || minutes < 0) return '時刻不明';
  if (minutes < 1) return '1分以内';
  if (minutes < 60) return Math.floor(minutes) + '分前';
  if (minutes < 1440) return Math.floor(minutes / 60) + '時間前';
  return Math.floor(minutes / 1440) + '日前';
}
function gasStatusHead_(status, now){
  const source = gasStatusTime_(status.at);
  const age = (now - source) / 60000;
  const hasAge = Number.isFinite(age) && age >= 0;
  const beat = gasStatusTime_(status.beat, status.at);
  const elapsed = (now - beat) / 60000;
  const fresh = hasAge && age < 60;
  let title = gasStatusRead ? '稼働状況を確認できません' : '稼働状況を読み込んでいます…';
  let cls = '';
  if (hasAge && !fresh) { title = '状態情報が古いため、現在の稼働は未確認です'; }
  else if (fresh && Number.isFinite(elapsed) && elapsed >= 0 && beat <= source) {
    if (elapsed <= 25) { cls='ok'; title='直近の実行を確認しました'; }
    else if (status.stop === true) { cls='ng'; title='報告時点で実行の間隔が空いていました'; }
    else title='報告後の実行は未確認です';
  }
  return '<div data-gas-status class="sysnow ' + cls + '"><b>' + title + '</b>' +
    (hasAge ? '<span>状態情報の更新　' + esc(status.at) + '（' + gasAgo_(age) + '）</span>' : '') +
    (Number.isFinite(elapsed) && elapsed >= 0 && beat <= source ? '<span>最終実行　' + esc(status.beat) +
      '（' + gasAgo_(elapsed) + '）</span>' : '') + '</div>';
}
function gasSyncHTML_(sync){
  if (!sync || !sync.at) return '結果を確認できません';
  const count = n => Number.isSafeInteger(n) && n >= 0;
  let label = '結果不明' + (count(sync.n) ? '（旧形式・反映 ' + sync.n + '件）' : '');
  if (sync.state === 'ok' && count(sync.n)) label = '正常終了・反映 ' + sync.n + '件';
  if (sync.state === 'review' && count(sync.review) && count(sync.n)) {
    label = '反映 ' + sync.n + '件／要照合 ' + sync.review + '件。「おつかいの控え.txt」で要照合の行を確認してください。';
  }
  if (sync.state === 'error') label = '同期未完了。「おつかいの控え.txt」で同期未完了の理由を確認してください。';
  if (sync.state === 'running') label = '実行開始。完了結果は未確認です。';
  return esc(String(sync.at)) + '　' + label +
    (sync.lastSuccessAt ? '<br>最終正常終了　' + esc(String(sync.lastSuccessAt)) : '');
}
function gasStatCard(){
  if (!(ME.profile && ME.profile.is_admin)) return '';
  const u = (gasInfo && gasInfo.exec) ? String(gasInfo.exec) : '';
  const s2 = gasStat || {};
  const ok = function (b){ return b ? '<b class="gsok">○</b>' : '<b class="gsng">×</b>'; };
  const un = function (v){ return (v == null || v === '') ? '不明' : v; };

  /* ★スクリプトの画面で見ていたものを、ここに並べています。
       スクリプトの画面そのものは、ここには出せません（Googleのログインが要るため）。 */
  /* ① 一番 知りたいこと＝動いているか */
  const head = gasStatusHead_(s2, Date.now());

  /* ② 見張りの顔ぶれ */
  const jobs = (s2.jobs || []);
  const jobHTML = jobs.length
    ? '<div class="sysjob">' + jobs.map(function (j){
        return '<span><b>' + esc(String(j.n || '')) + '</b>' +
          (j.c > 1 ? '<i>×' + j.c + '</i>' : '') + '</span>';
      }).join('') + '</div>'
    : '<p class="note">' + (gasStatusRead ? '定期処理の一覧を確認できません。' : '定期処理の一覧を読み込んでいます…') + '</p>';

  /* ③ 数の表 */
  /* ★スプシから台帳へ、ひとりでに移せているか（ご指示・2026/11/16で
       手で取り込む欄を画面から外したので、ここで必ず見えるようにします） */
  const sy = s2.sync || null;
  const tbl = '<table class="systbl"><tbody>' +
    '<tr><td>スプシから台帳へ</td><td>' + gasSyncHTML_(sy) + '</td></tr>' +
    '<tr><td>LINE送信取消の未照合<br>（報告日までの16日間）</td><td>' +
      (Number.isSafeInteger(s2.lineUnmatchedUnsend) && s2.lineUnmatchedUnsend >= 0
        ? s2.lineUnmatchedUnsend + '件' + (s2.lineUnmatchedUnsend > 0 ? '。取消の控えと旧記録を管理者が照合してください。' : '')
        : '件数不明') + '</td></tr>' +
    '<tr><td>登録済みの定期処理</td><td>' + un(s2.trig) + '</td></tr>' +
    /* ★きょう、ひとりでに動いたしかけが 何分 使ったか（2026/11/23）。
         1日90分を使い切ると、その日は ぜんぶ止まります。
         止まった理由が分からないままだったので、ここに出します。 */
    (s2.budMin == null ? '' :
      '<tr><td>報告日の実行時間</td><td class="' +
      (s2.budStop && s2.budMin >= s2.budStop ? 'budhot' : '') + '">' +
      s2.budMin + '分' + (s2.budMax ? '／' + s2.budMax + '分' : '') +
      (s2.budStop && s2.budMin >= s2.budStop
        ? '　負荷の高い処理は本日停止中です' : '') + '</td></tr>') +
    '<tr><td>WebアプリURLの設定</td><td>' + (s2.web == null ? '不明' : ok(s2.web)) + '</td></tr>' +
    '<tr><td>保存済みバージョン（上限200）</td><td>' + un(s2.verNo) + '</td></tr>' +
    '<tr><td>デプロイ数（上限' + un(s2.depMax) + '）</td><td>' + un(s2.depN) + '</td></tr>' +
    '<tr><td>直近のエラー</td><td>' + (s2.errN == null ? '不明' : (s2.errN + '件')) + '</td></tr>' +
    '<tr><td>稼働中のバージョン</td><td>' + esc(String(un(s2.ver))) + '</td></tr>' +
    '</tbody></table>';

  /* ④ しくじりは「いつ・どのあたり」だけ（中身は書いていません） */
  const errs = (s2.errs || []);
  const errHTML = errs.length
    ? '<div class="scroll"><table class="systbl"><thead><tr><th>いつ</th><th>どのあたり</th>' +
      '</tr></thead><tbody>' + errs.map(function (e){
        return '<tr><td>' + esc(String(e.at || '')) + '</td><td>' +
               esc(String(e.w || 'そのほか')) + '</td></tr>';
      }).join('') + '</tbody></table></div>'
    : '';

  /* ★読む字は、ここまで減らします（ご指摘・2026/11/24
       「不要なもの（その情報がなくても成り立つもの）はもっともっと取り除いて」）。
     表の見出しだけで分かるものに、説明は付けません。 */
  /*
   * ★★★ まーく様だけに出るものには、＊を付けます（ご指示・2026/12/03
   *   「僕にしか見えないものは ＊か何かで、僕にしか表示してないと分かるように」）。
   *   ほかの方の画面には、そもそも出ていません。
   */
  return '<div class="card"><h2><span class="onlyme" title="まーく様だけに出ています">＊</span>仕組みの様子</h2>' +
    '<p class="note onlynote">＊は、まーく様だけに出ています。' +
    'ほかの方の画面には出ません。</p>' +
    head +
    '<h3 class="syshd">定期処理一覧</h3>' + jobHTML +
    '<h3 class="syshd">処理状況</h3>' + tbl +
    (errHTML ? '<h3 class="syshd">直近のエラー</h3>' + errHTML : '') +
    (u ? '<div class="actions">' +
      '<a class="btn" href="' + esc(u) + '" target="_blank" rel="noopener">仕掛けを起こす</a>' +
      '</div>'
      : '<p class="note">' + (gasStatusRead ? '手動実行のURLを確認できません。' : '手動実行のURLを確認しています…') + '</p>') +
    '</div>';
}
const WAKE_KEY = 'tn_wake_fold';
/** 仕掛けが止まっていそうか（イベントの紙の古さで見ます） */
function gasStaleH(){
  const at = (evData && evData.at) ? String(evData.at) : '';
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(at);
  if (!m) return 0;
  const t = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime();
  return (Date.now() - t) / 3600000;               /* 止まってからの時間 */
}
function gasStale(){
  return gasStaleH() > 20;                          /* 20時間より古い */
}
/** 「2日と13時間」のように書きます（日付だけでは、長さが分かりません） */
function gasStaleText(h){
  const d = Math.floor(h / 24), r = Math.floor(h % 24);
  return d ? (d + '日と' + r + '時間') : (Math.floor(h) + '時間');
}
/* ================================================================
 *  止まっていたら、開いた時点で ひとりでに起こします
 *    （ご指示・2026/11/23「常に自動で動くように徹底的に見直してください
 *      何回も止まるの面倒くさすぎです」）
 *
 *  ★これまでは【仕掛けを起こす】を押していただく形でした。
 *    押すまで止まったままなので、気づかない日が続いていました。
 *  ★受け口は Googleのログインが要ります。まーく様はログインしておられるので、
 *    画面の裏で1回 読みにいけば、それだけで起きます。指は要りません。
 *  ★ほかの方の画面では やりません。ログインしていないので、
 *    断られるだけで、何の役にも立たないためです。
 *  ★30分に1回までです。開くたびに叩くと、持ち時間を食います。
 *  ★しくじっても、画面は何も変わりません（黙って見送ります）。
 * ================================================================ */
const WAKE_AUTO_KEY = 'tn_wake_auto';
const WAKE_AUTO_MIN = 30;
function gasWakeAuto(){
  try {
    if (!(ME.profile && ME.profile.is_admin)) return;
    if (!gasStale() || !gasInfo || !gasInfo.exec) return;
    let at = 0;
    try { at = Number(localStorage.getItem(WAKE_AUTO_KEY) || 0); } catch (e) {}
    if (at && (Date.now() - at) < WAKE_AUTO_MIN * 60000) return;
    try { localStorage.setItem(WAKE_AUTO_KEY, String(Date.now())); } catch (e) {}
    /* 画面には出しません。1回 読みにいくだけです */
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;' +
                      'pointer-events:none;border:0;left:-9999px;top:0';
    f.src = gasInfo.exec;
    document.body.appendChild(f);
    /* 1分たったら片づけます（置きっぱなしにしない） */
    setTimeout(function (){ try { f.remove(); } catch (e) {} }, 60000);
  } catch (e) {}
}

/** 一番上に出す、起こすための帯 */
function gasWakeBar(){
  /*
   * ★【仕掛けを起こす】は、まーく様だけに出します（ご質問・2026/11/14
   *     「仕掛けを起こすというのは、僕だけのアカウントの表示になってますか？」）。
   *   これは仕組みの手当てで、乗務員の方々には関わりのない話です。
   *   ほかの方の画面に出すと「何これ」になりますし、
   *   押すと見慣れない画面が開いて、不安にさせます。
   */
  if (!(ME.profile && ME.profile.is_admin)) return '';
  /*
   * ★止まっているかどうかを、**どのページでも** 一目で分かるようにします
   *   （ご指示・2026/12/07「具体的に止まってるかどうか、こちらで判断できないので
   *     止まってる時は しっかり、どのページにも 止まってるお知らせを
   *     僕だけに分かるように載せてください」）。
   *   前は「止まっていそうなとき」だけ赤い帯を出し、ふだんは1行も
   *   出していませんでした。それだと「出ていない＝動いている」のか
   *   「出ていない＝見ていない」のかが、見分けられません。
   *   いまは、動いているときも 細い1行を出します（緑の1行だけ）。
   */
  if (!gasStale()) {
    const at = (evData && evData.at) ? String(evData.at) : '';
    return '<div class="okbar"><b><span class="onlyme" ' +
      'title="まーく様だけに出ています">＊</span>連携サービスは正常に稼働しています</b>' +
      (at ? '<span>イベントの紙 ' + esc(at) + '</span>' : '') + '</div>';
  }
  if (!gasInfo || !gasInfo.exec) {
    /* 住所が読めないときも、黙りません（止まっているのに何も出ないのが一番こわい） */
    return '<div class="wakebar"><b><span class="onlyme" ' +
      'title="まーく様だけに出ています">＊</span>仕掛けが止まっているかもしれません。</b>' +
      '<span>起こす受け口の住所が、まだ読めていません。' +
      '記録用スプシを開くと、なおすボタンが出ます。</span></div>';
  }
  /*
   * ★「きょうのぶんの持ち時間を使い切って、わざと休んでいる」ときは、
   *   赤い帯を出しません（2026/11/23）。
   *
   *   Googleの決まりで、ひとりでに動くしかけは1日90分まで。
   *   60分を超えたら、会場を見にいく仕事だけ こちらから止めています。
   *   そのあいだイベントの紙は古いままになりますが、**壊れていません**。
   *   ここで赤い帯を出すと「また止まった」と思わせてしまいます。
   *   押しても、持ち時間を食うだけで何も直りません。
   */
  const todayJst = new Date(Date.now() + 9*3600000).toISOString().slice(0,10);
  const st = String(gasStat?.at || '').slice(0,10) === todayJst ? gasStat : {};
  if (st.budMin != null && st.budStop && st.budMin >= st.budStop) {
    /* ★読む字は、ここまで減らします（ご指示・2026/11/24）。
         詳しい話は【お知らせ】にあります。 */
    return '<div class="restbar">' +
      '<b><span class="onlyme" title="まーく様だけに出ています">＊</span>イベントだけ お休み中（夕方5時すぎに戻ります）</b>' +
      '<span>きょう ' + st.budMin + '分／90分。記録は ふだんどおり入ります。</span>' +
      '</div>';
  }
  const hrs = gasStaleH();
  /* ★押しても直らないときの道を、ここに書いておきます（2026/11/22）。
       押せば直るのが ほとんどですが、Googleの許可が切れていると
       この受け口も動きません。そのときだけ、スプシを開く形になります。
       2日たっても止まったままなら、それが起きていると見ます。 */
  /* ★2日たっても消えないときの道は、押しても直らなかった方にだけ
       出します。ふだんは1行も出しません（ご指示・2026/11/24）。 */
  const deep = (hrs > 40)
    ? '<span class="wdeep">消えないときは、記録用スプシを開くと ' +
      'なおすボタンが出ます。</span>'
    : '';
  /* ★この帯も、小さく たためます（ご指示・2026/11/23
       「小さく畳む機能も追加してください」）。
     止まっているあいだ ずっと画面の3分の1を占めるので、
     いちど読んだら しまえる形にしました。
     たたんでも、赤い1行は残します（止まっていることを忘れないため）。 */
  let wcl = false;
  try { wcl = (localStorage.getItem(WAKE_KEY) === '1'); } catch (e) {}
  return '<div class="wakebar' + (wcl ? ' cl' : '') + '">' +
    '<button class="wfold" id="wFold" type="button" aria-label="たたむ・広げる">' +
    '<i class="fmark">▼</i></button>' +
    '<b><span class="onlyme" title="まーく様だけに出ています">＊</span>仕掛けが止まっているかもしれません。</b>' +
    '<span>イベントの紙が ' + esc(String(evData.at)) + ' のままです' +
    '（' + gasStaleText(hrs) + '）。</span>' +
    '<a class="btn" href="' + esc(gasInfo.exec) + '" target="_blank" rel="noopener">' +
    '仕掛けを起こす</a>' + deep + '</div>';
}

/* ============================================================
 *  バラシ・関空の 詳しい表（ご指示・2026/11/13）
 *
 *  ★まーく様のご指示
 *    「バラシと、関空についての詳細データページが作られていません。
 *      バラシは、会場ごとに、何時帯に呼ばれる可能性が高いのか。
 *      関空は、どのホテルが何時帯に呼ばれる可能性が高いのか。
 *      スプシ情報と照らし合わせて、
 *      データが増える事に精度を上げていくシステムにしたいです」
 *
 *  ★出すのは、自分たちの記録だけです。買ってきた数字は1つも使いません。
 *  ★3件に届かない所は、割合を出しません。件数だけを出します。
 *    1件を「この時間」と言い切ると、それを見て走った方の売上が変わります。
 *  ★記録がたまるほど、当たるようになります。
 *    いま何件から出しているかを、必ず画面に書きます。
 * ========================================================== */

/** その組を「場所 × 時間帯」に数えます */
function whenAgg(rows, crew = false){
  const m = {};
  rows.forEach(function (r){
    const p = r.place || '（無記入）';
    (m[p] = m[p] || []).push(r);
  });
  const out0 = Object.keys(m).map(function (p){
    const rs = m[p].filter(hasDep);
    const hm = {};
    rs.forEach(function (r){ const h = Math.floor(r.dep); hm[h] = (hm[h] || 0) + 1; });
    const hrs = Object.keys(hm).map(Number).sort(function (a, b){ return hm[b] - hm[a] || a - b; });
    /* ★曜日の区分も数えます（ご指示・2026/11/16
         「もっと、それぞれ曜日と時間帯が目立つようにしてください」）。
       前は、この欄に曜日が1文字も出ていませんでした。 */
    const dm = {};
    m[p].forEach(function (r){
      if (!r.date) return;
      const c = dayCls(r.date); dm[c] = (dm[c] || 0) + 1;
    });
    const dys = Object.keys(dm).sort(function (a, b){ return dm[b] - dm[a]; });
    const f = normalMean_(m[p], 'fare', crew), w = normalMean_(m[p], 'wait', crew);
    return { p:p, n:m[p].length, nd:rs.length, hm, hrs, dm, dys,
      avg:f.value, nf:f.n, wait:w.value, average:f.text, averageCell:f.cell, waitText:w.text };
  });
  return sortPlaces(out0);
}

/** 時間帯の帯（どの時間に多いかを、横に並べます） */
function whenBar(o, hrs){
  const mx = Math.max.apply(null, hrs.map(function (h){ return o.hm[h] || 0; }).concat([1]));
  return '<div class="wbar">' + hrs.map(function (h){
    const n = o.hm[h] || 0;
    const t = n ? (0.18 + (n / mx) * 0.82) : 0;
    return '<span class="wcell' + (n ? ' on' : '') + '" title="' + h + '時台 ' + n + '件">' +
      '<i style="background:rgba(240,163,59,' + t.toFixed(2) + ')"></i>' +
      '<b>' + (h % 24) + '</b></span>';
  }).join('') + '</div>';
}

/**
 * バラシ・関空の表を1枚作ります。
 *   cat   … 'ﾊﾞﾗｼ' か '関空'
 *   label … 画面に出す言い方（会場／ホテル）
 */
function whenPane(cat, title, label, lead, test, noLead){
  /* test が渡されていれば、そちらで選びます（チケットなど） */
  const R = visible().filter(test ? test
    : function (r){ return recCat(r) === cat; });
  /* ★ここだけは「3件そろってから」の決まりを外します
       （ご指示・2026/11/13「バラシタブ、関空タブにおいては
         3件ルールは除いてください（圧倒的に情報が少ないので）」）。
     ★そのかわり、出す数字は「件数」です。割合は出しません。
       件数は、たまたまでも たしかにあった事実なので、嘘になりません。
     ★1件・2件のところには「まだ○件」と、はっきり添えます。 */
  const head = (noLead ? '' : leadCard('tok')) +
    '<div class="card"><h2>' + esc(title) + '</h2>' +
    '<p class="note">' + lead + 'いまは ' + R.length + '件 から出しています。</p>' +
    filterChips(true) + '</div>';
  if (!R.length) return head + emptyCard('該当データがありません');

  const D = R.filter(hasDep);
  const hs = D.map(function (r){ return Math.floor(r.dep); });
  const hrs = [];
  if (hs.length) for (let h = Math.min.apply(null, hs); h <= Math.max.apply(null, hs); h++) hrs.push(h);

  const rows = whenAgg(R, cat === 'ﾊﾞﾗｼ');
  /* 時刻の分かっている記録が1件でもあれば、出します */
  const fat  = rows.filter(function (o){ return o.nd >= 1; });
  const thin = rows.filter(function (o){ return o.nd <  1; });

  /* 曜日の区分の言い方（色は、表の見出しと同じ分け方です） */
  const DCLS = [['d-wd', '平日'], ['d-fri', '金・祝前日'], ['d-sat', '土'], ['d-sun', '日・祝']];

  let body = '';
  fat.forEach(function (o){
    /*
     * ★時間帯と曜日を、はっきり大きく出します（ご指示・2026/11/16
     *     「もっと、それぞれ曜日と時間帯が目立つようにしてください」）。
     *   前は「呼ばれやすい時間　3時台 1件」と、普通の字で1行 書くだけで、
     *   曜日にいたっては 1文字も出していませんでした。
     */
    const hTop = o.hrs.slice(0, 3).map(function (h, i){
      return '<span class="wk wkh' + (i === 0 ? ' top' : '') + '">' +
        (h % 24) + '<i>時台</i><em>' + o.hm[h] + '件</em></span>';
    }).join('');
    const dTop = DCLS.filter(function (x){ return o.dm[x[0]]; })
      .sort(function (a, b){ return o.dm[b[0]] - o.dm[a[0]]; })
      .map(function (x, i){
        return '<span class="wk wkd ' + x[0] + (i === 0 ? ' top' : '') + '">' +
          esc(x[1]) + '<em>' + o.dm[x[0]] + '件</em></span>';
      }).join('');
    body += '<div class="wrow">' +
      '<div class="wh"><b>' + ledgerMap_(o.p) + '</b>' +
      (o.nd < HOT_MIN_N ? '<i class="wfew">まだ ' + o.nd + '件</i>' : '') + '</div>' +
      /* ★【時間】と【曜日】は、横に並べます（ご指摘・2026/12/07
             「右側の空白／時間と曜日を横並びにしても良いのでは」）。
           縦に積んでいたので、右半分が ずっと空いたままでした。 */
      '<div class="wkeys">' +
        '<div class="wkey"><span class="wkl">時間</span>' + hTop + '</div>' +
        (dTop ? '<div class="wkey"><span class="wkl">曜日</span>' + dTop + '</div>' : '') +
      '</div>' +
      /* ★記録が1件しかない／時間が1つしかないときは、図を出しません
           （ご指摘・2026/11/23「これ、みづらいので、もっといい感じにしてください」）。
         1本の帯が横いっぱいに伸びるだけで、何も読み取れないためです。
         上の【時間】【曜日】の札だけで足ります。 */
      ((o.nd >= 2 && hrs.length >= 2) ? whenBar(o, hrs) : '') +
      '<div class="wmeta">' + o.n + '件' +
      '／通常日平均 ' + o.average + '／通常日平均待ち ' + o.waitText + '</div></div>';
  });
  if (!body) body = '<div class="empty">時刻の入った記録が、まだありません</div>';

  /* ★日付・曜日・時刻を、そのまま並べます（ご指示・2026/11/13
       「関空やバラシ情報は 具体的な日付土曜日と時間帯がマストなので
         これは分かりやすく表示してください」）。
     ★件数が少ないので、平均や割合より「いつ・何時・いくら」が役に立ちます。
       新しい順に、そのまま出します。 */
  /*
   * ★ここは「並べただけ」の形をやめ、**表**にしました（ご指摘・2026/11/16
   *     「各位置がバラバラです(日付の文字数が違った際に、一気にズレてしまってます)
   *       表と同じように構成見直ししてください」）。
   *   字を横に流して置いていたので、日付が「11/15(日)」と「8/30(日)」で
   *   1字 違うだけで、そのあとの 時刻・乗り場・金額が ぜんぶ ずれていました。
   *   欄の幅を決めた表にすれば、どの行も たてにそろいます。
   */
  let plain = '<div class="card"><h2>' + esc(title) + 'の記録（新しい順）</h2>' +
    '<p class="note">日付・時刻・' + esc(label) + '・金額を、そのまま並べています。</p>' +
    '<div class="snote">← 横にスクロールできます（横画面推奨）</div>' +
    '<div class="tblwrap"><div class="scroll tbl wtbl"><table><thead><tr>' +
    '<th>日</th><th class="n">時刻</th><th>' + esc(label) + '</th>' +
    '<th class="n">金</th><th class="n">待</th></tr></thead><tbody>' +
    R.slice().sort(function (a2, b2){
      if (a2.date !== b2.date) return (a2.date < b2.date ? 1 : -1);
      return (+b2.dep || 0) - (+a2.dep || 0);
    }).map(function (r){
      return '<tr>' +
        '<td class="c-date ' + dayCls(r.date) + '">' +
          esc(String(fmtD(r.date)).replace(/\((.)\)/, '$1')) + '</td>' +
        '<td class="n">' + showT(r.dep) + '</td>' +
        '<td class="c-place">' + (ledgerMap_(r.place) || '（無記入）') + '</td>' +
        '<td class="n c-fare ' + fareCls(r.fare) + '">' + showYen(r.fare) + '</td>' +
        '<td class="n ' + waitCls(r.wait) + '">' + (isUnk(r.wait) ? UNK : r.wait) + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table></div></div></div>';

  /*
   * ★「分かりづらい／データ化するにはどうするのが最適か」とのご指摘
   *   （2026/11/25）。並べ方を変えました。
   *     ① 結論を1行（一番 多いのは、いつ・どこ・いくら）
   *     ② まとめの表（◯◯ごとに 件数・よく出る時間・平均・曜日 を1行）
   *     ③ 細かい内わけ（これまでの形）
   *     ④ そのままの記録（新しい順）
   *   走る前に見るのは ①と② だけで足ります。
   */
  const topCard = (function (){
    if (!fat.length) return '';
    const b = fat.slice().sort(function (a2, b2){ return b2.n - a2.n; })[0];
    const h = b.hrs.length ? (b.hrs[0] % 24) : null;
    return '<div class="card tokhit"><h2>一番 多いのは</h2>' +
      '<div class="throw">' +
      '<span class="thp">' + ledgerMap_(b.p) + '</span>' +
      (h === null ? '<span class="thh">時刻 不明</span>'
                  : '<span class="thh">' + h + '<i>時台</i></span>') +
      '</div>' +
      '<div class="thmeta">' + b.n + '件' +
    '／通常日平均 ' + b.average +
      (b.dys.length ? '／よく出るのは ' + esc((DCLS.filter(function (x){ return x[0] === b.dys[0]; })[0] || ['',''])[1]) : '') +
      '</div>' +
      (b.n < HOT_MIN_N ? '<p class="note">まだ ' + b.n + '件です。たまたまの可能性があります。</p>' : '') +
      '</div>';
  })();

  const tbl2 = (function (){
    if (!fat.length) return '';
    const rows2 = fat.slice().sort(function (a2, b2){ return b2.n - a2.n; });
    return '<div class="card"><h2>' + esc(label) + 'べつの まとめ</h2>' +
      '<p class="note">件数の多い順。時間は、一番よく出る時間帯です。</p>' +
      '<div class="tblwrap"><div class="scroll tbl fit"><table><thead><tr>' +
      '<th>' + esc(label) + '</th><th class="n">件</th><th class="n">時間</th>' +
      '<th class="n">通常日平均</th><th>曜日</th></tr></thead><tbody>' +
      rows2.map(function (o){
        const h = o.hrs.length ? ((o.hrs[0] % 24) + '時') : UNK;
        const d = o.dys.length
          ? (DCLS.filter(function (x){ return x[0] === o.dys[0]; })[0] || ['', ''])[1] : '';
        return '<tr>' +
          '<td class="c-place">' + ledgerMap_(o.p) + '</td>' +
          '<td class="n">' + o.n + '</td>' +
          '<td class="n">' + h + '</td>' +
          '<td class="n">' + o.averageCell + '</td>' +
          '<td class="' + (o.dys[0] || '') + '">' + esc(d) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div></div></div>';
  })();

  let out = head + topCard + tbl2 + '<div class="card"><h2>' + esc(label) + 'ごとの 呼ばれやすい時間</h2>' +
    body +
    ((hrs.length >= 2) ? '<div class="wlegend">左から ' + (hrs[0] % 24) + '時台 〜 ' +
      (hrs[hrs.length - 1] % 24) + '時台（25＝翌1時）</div>' : '') +
    '</div>' + plain;

  if (thin.length) {
    out += '<div class="card"><h2>集計対象外（' + HOT_MIN_N + '件未満）　' + esc(label) + '</h2>' +
      '<p class="note">' + HOT_MIN_N + '件以上の記録がある場所を上の表に表示します。</p>' +
      '<div class="wthin">' + thin.map(function (o){
        return '<span>' + esc(o.p) + ' <i>' + o.n + '件</i></span>';
      }).join('') + '</div></div>';
  }

  /* 時間帯ぜんたいの山（どの時間に、この種類が多いか） */
  if (hrs.length) {
    const hm = {};
    D.forEach(function (r){ const h = Math.floor(r.dep); hm[h] = (hm[h] || 0) + 1; });
    const o = { hm: hm };
    const best = hrs.slice().sort(function (a, b){ return (hm[b] || 0) - (hm[a] || 0) || a - b; })[0];
    out += '<div class="card"><h2>' + esc(title) + 'ぜんたいの 時間帯</h2>' +
      '<p class="note">最も多いのは <b>' + (best % 24) + '時台</b>（' +
        hm[best] + '件）です。' +
        ((hm[best] || 0) < HOT_MIN_N ? 'まだ数が少ないので、目安です。' : '') + '</p>' +
      /* ★時間が1つしかないときは、図も「左から〜」も出しません。
           「左から 20時台 〜 20時台」は、読む人を困らせるだけです。 */
      ((hrs.length >= 2)
        ? whenBar(o, hrs) +
          '<div class="wlegend">左から ' + (hrs[0] % 24) + '時台 〜 ' +
          (hrs[hrs.length - 1] % 24) + '時台（25＝翌1時）</div>'
        : '') + '</div>';
  }
  return cat === 'ﾊﾞﾗｼ' ? out.replaceAll('通常日平均','バラシ平均').replaceAll('呼ばれやすい時間','過去の乗車時間') : out;
}

/* ------------------------------------------------------------
 *  バラシ・関空・チケット（1つのメニューにまとめました）
 *
 *  ★まーく様のご指示（2026/11/15）
 *    「バラシと関空は、メニューをひとまとめにして良いです」
 *    「手書きで『チケ』と書いてるものは、チケット扱いです。
 *      チケット乗車のデータも、バラシや関空と同様に
 *      まとめてわかるようにしたいので」
 *
 *  ★チケットは、乗り場の名前ではなく「他」の欄で見分けます
 *    （バラシ・関空と同じ考え方。会場の名前で決めると、
 *      ただの流しの1本まで入ってしまうためです）。
 * ---------------------------------------------------------- */
/* ★並びは GO → Uber → バラシ → 関空 → チケット（ご指示・2026/11/16
     「Uberを1番左にしてください」「GOが1番左に来るようにしてください」）。
   ★5つになったので、ます目は3つずつ（2段）にします。
     5つ横に並べると、一番細い機種で名前が切れます。 */
const TOK_KINDS = [
  { k:'go',    n:'GO',       s:'何時台に多いか' },
  /* ★Uber・GOが出やすい乗り場・時間帯（ご指示・2026/11/16）。
       よその情報は使いません。自分たちの記録の「種類」から出します。 */
  { k:'uber',  n:'Uber',     s:'何時台に多いか' },
  { k:'bara',  n:'バラシ',   s:'公演のあと' },
  { k:'kix',   n:'関空',     s:'ホテルと時間' },
  { k:'ticket',n:'チケット', s:'何時台に多いか' },
  /* ★「再現」も、ここの1つにまとめました（ご指示・2026/11/23
       「再現も、特定のGOとかの中に、一緒に入れて、ひとまとめにしてください」
       「カテゴリーのひとつ（Go、Uber…）として、入れて欲しい」）。
     押しどころが1つ減り、同じ「選んで見る」形にそろいます。 */
  { k:'rep',   n:'再現',     s:'くり返しの印' }
];
const TOK_KEY = 'tsukemachi.tok';
let tokKind = (function (){
  try { const v = localStorage.getItem(TOK_KEY);
    return TOK_KINDS.some(x => x.k === v) ? v : 'go'; } catch (e) { return 'go'; }
})();
function tokKindSet(k){ tokKind = k; try { localStorage.setItem(TOK_KEY, k); } catch (e) {} }

/* 「他」の欄に「チケ」と書いてあるものが、チケット乗車です */
function isTicket(r){
  return /チケ/.test(String((r && r.note) || ''));
}
/* 種類が Uber の乗車（書き方のゆれは normMethod がそろえます） */
function isUber(r){
  return normMethod(String((r && r.method) || '')) === 'Uber';
}
/* 種類が GO の乗車（ご指示・2026/11/16「GOも追加して欲しい」）。
   「ゴー」「ｺﾞｰ」などの書き方のゆれは、normMethod がそろえます。 */
function isGo(r){
  return normMethod(String((r && r.method) || '')) === 'GO';
}

/* ================================================================
 *  先輩からいただいた「乗り場別のロング率」（ご指示・2026/12/07）
 *
 *  ★まーく様が、実際に先輩からいただいたデータです。参考ではありません。
 *  ★08/31〜12/01・グループの付け待ち乗車 2,653件
 *    （18〜5時台に待ち始めた分）。
 *
 *  ★★★ ここが一番 大事です。**記録には混ぜません。**
 *    ① これは「まとめた数字」で、1件ずつの記録ではありません。
 *       乗車記録に混ぜると、売上も平均も ぜんぶ狂います。
 *    ② **ロングの決まりが違います。**
 *       先輩 … 取り分5,000円以上（仮）・迎車料金と高速代を除く税込
 *       台帳 … 10,000円以上
 *       同じ「ロング」という字でも、別のものです。並べて比べません。
 *    ③ **似た名前に気をつけます**（新地1・2・4・5・7・17・21番、
 *       京橋東／太融寺西の 東向き・西向き）。
 *       **向きが違えば、別の乗り場**です。
 * ================================================================ */
const SENPAI_AT  = '08/31〜12/01';
const SENPAI_N   = 2653;
const SENPAI_DEF = 'ロング＝取り分5,000円以上（仮）・迎車料金と高速代を除く税込';
/* w＝待った回数（空振りを含む）／got＝乗れた率／L＝ロング率／
   a・b＝ロングの件数 ÷ 金額ありの件数／per＝待ち始め1回当たり */
const SENPAI = [
  { p:'新地4番', w:57, got:96, L:40, a:21, b:53, per:38 },
  { p:'新地21番', w:64, got:80, L:28, a:13, b:47, per:22 },
  { p:'新地2番', w:374, got:94, L:27, a:91, b:338, per:25 },
  { p:'新地5番', w:36, got:86, L:27, a:8, b:30, per:23 },
  { p:'JR福島駅 北向き', w:29, got:83, L:26, a:6, b:23, per:22 },
  { p:'新地17番', w:215, got:94, L:25, a:47, b:188, per:23 },
  { p:'太融寺西 東向き', w:30, got:73, L:23, a:5, b:22, per:17 },
  { p:'新地1番', w:239, got:89, L:22, a:46, b:208, per:20 },
  { p:'道頓堀5番つるとんたん', w:114, got:92, L:22, a:22, b:100, per:20 },
  { p:'京橋東 東向き', w:106, got:91, L:22, a:21, b:96, per:20 },
  { p:'太融寺西 西向き', w:84, got:82, L:21, a:14, b:68, per:17 },
  { p:'新大阪駅3F', w:53, got:98, L:19, a:6, b:31, per:19 },
  { p:'京橋東 西向き', w:37, got:70, L:19, a:5, b:26, per:14 },
  { p:'帝国ホテル大阪', w:59, got:80, L:18, a:8, b:45, per:14 },
  { p:'阪急梅田バスタ', w:63, got:56, L:17, a:6, b:35, per:10 },
  { p:'御堂筋東通り 南向き', w:47, got:51, L:17, a:4, b:24, per:9 },
  { p:'千日前アムザ前', w:63, got:94, L:15, a:9, b:59, per:14 },
  { p:'お初天神 西向き', w:49, got:61, L:14, a:4, b:29, per:8 },
  { p:'道頓堀2番', w:60, got:100, L:13, a:8, b:60, per:13 },
  { p:'JR大阪駅 桜橋口乗場', w:46, got:96, L:12, a:5, b:43, per:11 },
  { p:'グラングリーン', w:35, got:77, L:11, a:3, b:27, per:9 },
  { p:'南海なんば駅前', w:28, got:96, L:11, a:3, b:27, per:11 },
  { p:'十三西口 梅田向き', w:104, got:91, L:10, a:9, b:92, per:9 },
  { p:'新地7番', w:37, got:89, L:10, a:2, b:21, per:8 },
  { p:'道頓堀15番ドンキ前', w:37, got:86, L:6, a:2, b:32, per:5 },
  { p:'ダイワロイネット北浜', w:40, got:95, L:5, a:2, b:38, per:5 },
  { p:'大阪駅御堂筋南口 南向き', w:95, got:88, L:2, a:2, b:82, per:2 }
];
/** 件数が少なくて、数字が動きやすい行（先輩の資料と同じ 40件未満） */
const SENPAI_FEW = 40;

function paneSenpai(){
  const rows = SENPAI.map(function (x, i){
    const few = x.b < SENPAI_FEW;
    return '<div class="mrow">' +
      '<span class="mp">' + ledgerMap_(x.p) + '<i>待った ' + x.w + '回・乗れた ' + x.got + '%</i></span>' +
      '<span class="mi">' + (i + 1) + '</span>' +
      rankPercentage('ロング率', x.L, x.a, x.b, few) +
      /* ★先輩のデータは、ロング率ひとつしか無いので、1本の帯のままです
             （5段階の内わけが無いため。数え方も違うので、並べて比べません）。
           乗車記録のほうの帯（bandbar）とは、別の見た目にしてあります。 */
      '<span class="sbar"><i style="width:' + x.L + '%;background:' +
        bandCol_('L') + '"></i></span>' +
      '<span class="mn">待ち始め1回当たり ' + x.per + '%</span></div>';
  }).join('');
  return '<div class="card"><h2>先輩のデータ（乗り場別のロング率）</h2>' +
    '<p class="mdef">' + esc(SENPAI_DEF) + '</p>' +
    '<ul class="dwhat">' +
      '<li><b>期間</b><span>' + SENPAI_AT + '</span></li>' +
      '<li><b>数えたもと</b><span>グループの付け待ち乗車 ' + SENPAI_N +
        '件（18〜5時台に待ち始めた分）</span></li>' +
      '<li><b>出している乗り場</b><span>金額ありが20件以上・3人以上の ' +
        SENPAI.length + 'か所。※は40件未満</span></li>' +
    '</ul>' +
    '<p class="note">この台帳の数字とは、<b>ロングの決まりが違います</b>' +
      '（台帳は 10,000円以上）。並べて比べないでください。' +
      '<button class="howbtn" type="button" data-how="senpai">詳しく</button></p>' +
    '<div class="mrank">' + rows + '</div>' +
    '<p class="note">向きの違う乗り場（東向き／西向き）は、別の乗り場として数えています。</p>' +
    '</div>';
}

function paneTok(){
  const k = tokKind;
  const head = leadCard('tok') + '<div class="card"><h2>種類別（GO・Uber・バラシ・関空・チケット・再現）</h2>' +
    gMenu(TOK_KINDS, tokKind, 'data-tk') + '</div>';
  if (k === 'kix')    return head + whenPane('関空', '関空', 'ホテル',
    'どのホテルから、何時台に呼ばれているかです。', null, true);
  if (k === 'ticket') return head + whenPane('', 'チケット', '乗り場',
    'チケットが、どこで・何時台に多いかです。', isTicket, true);
  if (k === 'uber')   return head + whenPane('', 'Uber', '乗り場',
    'Uberが、どこで・何時台に多いかです。', isUber, true);
  if (k === 'go')     return head + whenPane('', 'GO', '乗り場',
    'GOが、どこで・何時台に多いかです。', isGo, true);
  if (k === 'rep')    return head + repBody();
  return head + whenPane('ﾊﾞﾗｼ', 'バラシ', '会場',
    'バラシの記載やインテックスでの乗車を集計。時間は過去の乗車時刻で、搬出終了や配車を保証しません。', null, true);
}
/* 前の押しどころを覚えている方のために、残してあります */
function paneBara(){ tokKind = 'bara'; return paneTok(); }
function paneKix(){  tokKind = 'kix';  return paneTok(); }

/* ================================================================
 *  みんなの記録（ご指示・2026/11/30）
 *
 *  まーく様のご指示：「みんなの記録を、Googleスクリプトとしてではなく
 *  webページ上に、同じように出すことはできないのですか？
 *  UI的にはGoogleスクリプトに似せた形がとても使いやすく、見やすいです」
 *
 *  ★これまでは、別の紙（Googleスクリプトのページ）を 窓の中に
 *    はめこんで出していました。あちらは Google のログインが要るので、
 *    窓の中には出ず、白いままになることがありました。
 *  ★いまは、この画面が自分で描きます。台帳の記録から その場で数えます。
 *    ログインも、別のページへの行き来も要りません。
 *  ★見た目は、あちらの形（数のます目・色の帯・縦棒）に合わせています。
 *  ★中身は【記録】【グラフ】と同じ記録です。数え方も同じにそろえます
 *    （合計と平均は 金額の入った記録だけ。「不明」は数えません）。
 * ================================================================ */
const MINA_KINDS = [
  { k:'a', n:'立ち回り', s:'時間・曜日・乗り場' },
  { k:'b', n:'記録',     s:'1件ずつ 日別' },
  { k:'c', n:'付け待ち', s:'回数と時間帯' }
];
let minaKind = 'a';
function minaKindSet(k){ if (MINA_KINDS.some(x => x.k === k)) minaKind = k; }

/** 数のます目（件数・平均・ロング率）。u＝単位、sub＝言葉の意味 */
function mnKpi_(l, v, u, sub){
  return '<div class="mnkpi"><i>' + esc(l) + '</i><b>' + v +
         (u ? '<small>' + esc(u) + '</small>' : '') + '</b>' +
         (sub ? '<em>' + esc(sub) + '</em>' : '') + '</div>';
}

/**
 * 「いま、何を数えているか」を1行で。
 *
 * ★ご指摘・2026/12/04「この表示がよく分からないので、もっと分かりやすく
 *   なんのデータなのか、端的にわかりやすく表示してください」
 *   数字だけが3つ並んでいて、いつの・誰の・どこの記録なのかが
 *   どこにも書いてありませんでした。
 */
/*
 * 何で絞っているかを、札にして並べます（ご指摘・2026/12/08）。
 *  ★1本の長い文にすると、走りながらでは読み飛ばされます。
 *    「いつの」「誰の」「どの曜日」「どの乗り場」を、分けて並べます。
 *  ★字は真っ白。図より先に目に入る大きさにします。
 */
function condChips_(){
  const day = (DAY_CHIPS.filter(function (d){ return d.k === onlyDay; })[0] || {}).n || 'すべての曜日';
  const pl  = onlyPlace ? (splitSel(onlyPlace).place || onlyPlace) : 'すべての乗り場';
  return [['期間', periodShort_()], ['誰の', onlyMine ? '自分だけ' : '全員'],
          ['営業曜日', day], ['乗り場', pl]]
    .concat(onlyWay ? [['取り方', onlyWay]] : [])
    .concat(onlySp  ? [['特定', onlySp]]   : [])
    .map(function (x){
      return '<span class="cch"><i>' + esc(x[0]) + '</i>' + esc(x[1]) + '</span>';
    }).join('');
}

function mnCond_(){
  const day = (DAY_CHIPS.filter(function (d){ return d.k === onlyDay; })[0] || {}).n || 'すべての曜日';
  const pl  = onlyPlace ? (splitSel(onlyPlace).place || onlyPlace) : 'すべての乗り場';
  return [periodLabel(), onlyMine ? '自分だけ' : '全員', day, pl].join('／');
}

/**
 * 縦棒の欄。
 *  ★棒の高さは「1本の平均金額」です。件数ではありません。
 *    件数で高さを決めると、たまたま多い時間が一番よく見えてしまいます。
 *  ★一番高いところには、白い棒と「最高」の札を出します。
 */
/*
 * 棒・行を押すと、**その中身の1件ずつ**が出ます（ご指摘・2026/12/07
 *   「具体的にどこの乗り場で何円だったのかなどの詳しいデータが
 *     分からない」）。
 * ★平均の棒だけでは、どの乗り場の、いくらの乗車で そうなったのかが
 *   分かりません。走る前に効くのは、そちらです。
 * ★中身は、その場で持っておきます（台帳に聞きにいきません）。
 */
let mnDet_ = {};
let mnDetN_ = 0;
function mnDetPut_(title, rows){
  const id = 'd' + (++mnDetN_);
  mnDet_[id] = { t: title, rows: (rows || []).slice() };
  return id;
}
function mnDetPop_(id){
  const o = mnDet_[id];
  if (!o || !o.rows.length) return;
  /* 金額の高い順。金額の無いものは、そのあとに並べます */
  const L = o.rows.slice().sort(function (a, b){
    const fa = hasFare(a) ? (+a.fare || 0) : -1;
    const fb = hasFare(b) ? (+b.fare || 0) : -1;
    return fb - fa;
  });
  const body = '<div class="mndet">' + L.map(mnDetRow_).join('') + '</div>';
  popBox_(o.t + '（' + L.length + '件）', body);
}

/* 記録1件ぶんの行（日付・時刻・乗り場・だれ・金額・取り方） */
function mnDetRow_(r){
    return '<div class="mndrow">' +
      '<span class="d">' + esc(fmtD(r.date)) + '</span>' +
      '<span class="t">' + esc(showT(r.dep)) + '</span>' +
      '<span class="p">' + (ledgerMap_(r.place) || '不明') + '</span>' +
      '<span class="w" style="color:' + ucol(r.who) + '">' +
        esc(hanName_(r.who)) + '</span>' +
      '<span class="m">' + (hasFare(r) ? yen(r.fare) : '不明') + '</span>' +
      /* ★取り方と、場所・状況を分けて出します（ご指摘・2026/12/08）。
           「ホテル前でUber配車」と「ホテルの列から乗車」は、別の営業です。 */
      ((wayOf(r) || spotOf(r) || isLeave_(r))
        ? '<span class="x">' + [isLeave_(r) ? '離脱' : '', wayOf(r), spotOf(r)]
            .filter(Boolean).map(esc).join('・') + '</span>' : '') +
      '</div>';
}
/** 中身を出す小さな箱（題と中身だけ。押せば閉じます） */
function popBox_(title, html){
  const box = document.createElement('div');
  box.className = 'modal';
  box.innerHTML = '<div class="modalbox popbox" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
    '<h2>' + esc(title) + '</h2><div class="modalbody">' + html + '</div>' +
    '<div class="modalfoot"><button class="btn" type="button" id="pbClose">閉じる</button></div></div>';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    try { box.remove(); } catch (e) {}
    try { document.body.classList.remove('modalon'); } catch (e) {}
  };
  box.querySelector('#pbClose').addEventListener('click', close);
  box.addEventListener('click', function (e){ if (e.target === box) close(); });
}

function mnBar_(title, sub, items, {orange = false, hourly = false, minutes = false, extra = ''} = {}){
  // 棒の高さ、件数、タップした時の内訳はすべて同じ通常日標本から作る。
  title += '（通常日）';
  if (typeof window.TNCalendar?.regular !== 'function') {
    return '<div class="card mncard"><h2>' + esc(title) + '</h2><p class="note">暦を確認できないため未集計です。</p></div>';
  }
  items = items.map(i => {
    const m = normalMean_(i.rows, minutes ? 'wait_min' : 'fare');
    return {...i, rows:m.rows, n:m.n, v:m.value};
  });
  const positive = items.filter(i => i.n > 0);
  if (!positive.length) return '<div class="card mncard"><h2>' + esc(title) +
    '</h2><p class="note">対象なし（0件）。特別日と離脱、値が不明な記録は平均から除きます。</p></div>';
  const best = positive.reduce((a, b) => (b.v > a.v ? b : a));
  const unit = minutes ? '分' : '千円';
  const number = v => minutes ? Math.round(v * 10) / 10 : Math.round(v / 100) / 10;
  const full = v => minutes ? number(v) + '分' : yen(v);
  const bar = i => {
    const id = i.n > 0 && i.rows?.length ? mnDetPut_(title + '　' + i.k, i.rows) : '';
    return '<' + (id ? 'button' : 'div') + ' class="mnbar' + (orange ? ' o' : '') +
      (i === best ? ' top' : '') + '"' +
      (id ? ' type="button" data-mnd="' + id + '" aria-label="' + esc(i.k + '、' + full(i.v) + '、' + i.n + '件') + '"' : '') + '>' +
      (i.n > 0 ? '<span class="n">' + number(i.v) + '</span>' : '<span class="n">—</span>') +
      '<span class="fill" style="height:' + (best.v > 0 ? Math.round(i.v / best.v * 100) : 0) + '%"></span>' +
      '</' + (id ? 'button' : 'div') + '>';
  };

  const groups = hourly ? [items.filter(i => i.hour < 24), items.filter(i => i.hour >= 24)] : [items];
  const plot = groups.filter(part => part.length).map(part =>
    '<div class="mnsegment" style="--slots:' + part.length + '">' +
    '<div class="mnbars">' + part.map(bar).join('') + '</div>' +
    '<div class="mnx">' + part.map(i => '<span>' + esc(i.k) + '<br><small>' + i.n + '件</small></span>').join('') + '</div></div>'
  ).join('');
  return '<div class="card mncard' + (orange ? ' o' : '') + '">' +
    '<div class="mnhead"><b>' + esc(title) + '</b><span class="sub">' + esc(sub) + '（' + unit + '）</span>' +
    '<span class="mnbadge">' + (minutes ? '最長：' : '最高：') + esc(best.k) + '<br><i>' + full(best.v) + '</i></span></div>' +
    /* ★★★ 何のデータかを、題のすぐ下に はっきり出します
           （ご指摘・2026/12/08「もっと、具体的に、なんの乗り場や
             日常などのなんのデータなのかが一目でわかるような形に」）。
         前は、図の**下**に薄い字で1行あるだけでした。
         走りながら見るものなので、図より先に目に入る所へ置きます。 */
    '<div class="mncond">' + condChips_() + '</div>' +
    '<div class="mnplot' + (hourly ? ' hourly' : '') + '">' + plot + '</div>' +
    '<p class="note"><span class="wrap-unit">' +
    (minutes ? '棒＝1回当たりの待ち時間（分）・' : '棒＝1本の平均金額（千円）・') + '</span>' +
    '<span class="wrap-unit">' + items.reduce((a, b) => a + b.n, 0) + '件。特別日・離脱・値が不明な記録を除外。</span><br>' +
    '<b><span class="wrap-unit">棒を押すと、</span><span class="wrap-unit">その中身（乗り場と金額）が出ます。</span></b>' +
    (extra ? '<br>' + esc(extra) : '') + '</p></div>';
}

/*
 * 名前を、半角カタカナに直します（ご指示・2026/12/07
 *   「名前は1番左で、半角ｶﾀｶﾅで、ギリギリまで幅を詰めて」）。
 * ★半角にすると、全角の半分の幅で収まります。
 *   記録の1行は、時刻・乗り場・金額で いっぱいなので、
 *   名前に全角を使うと、乗り場の名前が切れていきます。
 * ★直せない字（漢字など）は、そのまま出します（消しません）。
 */
const HAN_KANA = {
  'ア':'ｱ','イ':'ｲ','ウ':'ｳ','エ':'ｴ','オ':'ｵ','カ':'ｶ','キ':'ｷ','ク':'ｸ','ケ':'ｹ','コ':'ｺ',
  'サ':'ｻ','シ':'ｼ','ス':'ｽ','セ':'ｾ','ソ':'ｿ','タ':'ﾀ','チ':'ﾁ','ツ':'ﾂ','テ':'ﾃ','ト':'ﾄ',
  'ナ':'ﾅ','ニ':'ﾆ','ヌ':'ﾇ','ネ':'ﾈ','ノ':'ﾉ','ハ':'ﾊ','ヒ':'ﾋ','フ':'ﾌ','ヘ':'ﾍ','ホ':'ﾎ',
  'マ':'ﾏ','ミ':'ﾐ','ム':'ﾑ','メ':'ﾒ','モ':'ﾓ','ヤ':'ﾔ','ユ':'ﾕ','ヨ':'ﾖ',
  'ラ':'ﾗ','リ':'ﾘ','ル':'ﾙ','レ':'ﾚ','ロ':'ﾛ','ワ':'ﾜ','ヲ':'ｦ','ン':'ﾝ',
  'ガ':'ｶﾞ','ギ':'ｷﾞ','グ':'ｸﾞ','ゲ':'ｹﾞ','ゴ':'ｺﾞ','ザ':'ｻﾞ','ジ':'ｼﾞ','ズ':'ｽﾞ','ゼ':'ｾﾞ','ゾ':'ｿﾞ',
  'ダ':'ﾀﾞ','ヂ':'ﾁﾞ','ヅ':'ﾂﾞ','デ':'ﾃﾞ','ド':'ﾄﾞ','バ':'ﾊﾞ','ビ':'ﾋﾞ','ブ':'ﾌﾞ','ベ':'ﾍﾞ','ボ':'ﾎﾞ',
  'パ':'ﾊﾟ','ピ':'ﾋﾟ','プ':'ﾌﾟ','ペ':'ﾍﾟ','ポ':'ﾎﾟ',
  'ァ':'ｧ','ィ':'ｨ','ゥ':'ｩ','ェ':'ｪ','ォ':'ｫ','ッ':'ｯ','ャ':'ｬ','ュ':'ｭ','ョ':'ｮ',
  'ー':'ｰ','・':'･','゛':'ﾞ','゜':'ﾟ'
};
function hanName_(v){
  const t = String(v || '').trim();
  /* ★★★まず「名札の言いかえ表」を通します（ご指摘・2026/12/08
         「ここ全て、ﾏｰｸをﾎﾟﾝｺﾂにしろといったのに、なぜ直ってないのですか？」）。
       ここを通さず、1文字ずつ半角にするだけだったので、
       **記録の一覧だけ「ﾏｰｸ」のまま**でした。
       名札を出す所は、どこでも同じ1か所（KANA_SHORT）から取ります。 */
  if (t) {
    if (KANA_SHORT[t]) return KANA_SHORT[t];
    for (const k in KANA_SHORT) if (t.indexOf(k) !== -1) return KANA_SHORT[k];
  }
  let o = '';
  for (let i = 0; i < t.length; i++) o += (HAN_KANA[t[i]] || t[i]);
  return o;
}

/** 営業日の見出し（11/30(月) の形） */
function mnDay_(d){
  const p = String(d).split('-').map(Number);
  const t = new Date(p[0], p[1] - 1, p[2]);
  return p[1] + '/' + p[2] + '(' + WD[t.getDay()] + ')　' + dayName(d);
}

/** 17時から翌5時までの並び（0〜6時は、その夜の続きとして数えます） */
function mnSlots_(){
  const a = [];
  for (let x = 17; x <= 29; x++) a.push(x);
  return a;
}
function mnSlotName_(x){ return (x >= 24 ? x - 24 : x) + '時'; }

/** ① 立ち回り */
function mnMove_(R){
  const F = R.filter(hasFare);
  const H = [];
  /* ★「この絞り込みの まとめ」の欄は、やめました（ご指示・2026/12/07
         「これも入りません」）。
       件数・平均・ロング率は、すぐ下の図と【過去の記録】に出ているので、
       同じ数字を3通りの形で並べていただけでした。 */

  const D = R.filter(r => hasDep(r) && hasFare(r));
  H.push(mnBar_('時間帯別 平均金額', '1時間ごと', mnSlots_().map(x => {
    const g = D.filter(r => Math.floor(r.dep) === x);
    return { hour:x, k: mnSlotName_(x), n: g.length, rows: g,
             v: g.length ? g.reduce((a, r) => a + (+r.fare || 0), 0) / g.length : 0 };
  }), {hourly:true}));

  /* ★ここだけ、営業曜日の絞りを外します（区分どうしを比べる図のため）。
         絞ったままだと、棒が1本しか立たず、比べる意味がありません。
         外したことは、下の一文に必ず書きます（黙って変えない）。 */
  const AD = visibleAllDay().filter(hasFare);
  H.push(mnBar_('営業曜日別 平均金額', '1本当たり',
    ['平日', '金・祝前日', '土', '日・祝'].map(t => {
      const g = AD.filter(r => dayName(r.date) === t);
      return { k: t, n: g.length, rows: g,
               v: g.length ? g.reduce((a, r) => a + (+r.fare || 0), 0) / g.length : 0 };
    }), {orange:true, extra:'区分どうしを比べる図なので、ここだけ 曜日の絞り込みは掛けていません。'}));

  H.push(mnPlace_(R, 'ロングが出た乗り場', r => isLong(r.fare)));
  return H.join('');
}

/** 乗り場の並び（多い順）。3件より少ない乗り場は出しません */
function mnPlace_(R, title, pick){
  const use = pick ? R.filter(pick) : R;
  const by = {};
  use.forEach(r => { const p = r.place || ''; if (!p) return;
    (by[p] = by[p] || []).push(r); });
  const list = Object.keys(by).map(p => {
    const g = by[p], f = g.filter(hasFare);
    return { p: p, n: g.length,
             v: f.length ? f.reduce((a, r) => a + (+r.fare || 0), 0) / f.length : 0 };
  }).filter(x => x.n >= (pick ? 1 : 3)).sort((a, b) => b.n - a.n);
  if (!list.length) return '<div class="card mncard"><div class="mnhead"><b>' + esc(title) +
    '</b></div><p class="note">該当データがありません</p></div>';
  const mx = list[0].n;
  return '<div class="card mncard"><div class="mnhead"><b>' + esc(title) + '</b>' +
    '<span class="sub">' + (pick ? '多い順' : '3件以上・多い順') + '</span></div>' +
    /* ★何のデータかを、題のすぐ下に出します（ご指摘・2026/12/08） */
    '<div class="mncond">' + condChips_() + '</div>' +
    list.map(function (x){
      const id = mnDetPut_(title + '　' + x.p, by[x.p]);
      return '<div class="mnrow"><span class="p">' + ledgerMap_(x.p) + '</span>' +
        '<button class="tnGraphDetail" type="button" data-mnd="' + id + '" aria-label="' + esc(x.p) + 'の内訳を見る">' +
        '<span class="g"><i style="width:' + Math.round(x.n / mx * 100) + '%"></i></span>' +
        '<span class="r"><b>' + x.n + '回</b>' +
        (x.v ? '<em>' + yen(x.v) + '</em>' : '') + '</span></button></div>';
    }).join('') +
    '</div>';
}

/** ② 記録（日ごとに区切って、1件ずつ） */
/* The operating day comes from the stored record. Only the two clocks wrap at midnight. */
const ledgerFields_ = [
  ['who','名','名前'], ['date','営','営業日'], ['start','付','付け時刻'], ['wait','待','待ち時間'],
  ['depart','発','発車時刻'], ['fare','金','運賃'], ['place','乗','乗車場所'], ['method','種','種類'], ['memo','他','メモ']
];

function ledgerMap_(p){
  p = String(p || '').trim();
  if (!p) return '';
  if (['—','不明','（無記入）','乗り場不明','乗り場未入力'].includes(p)) return '<span>' + esc(p) + '</span>';
  return '<a class="ledgerMap" data-stand-map="' + esc(p) + '" href="' + esc(mapUrl(p)) +
    '" aria-label="' + esc(p) + 'の地図を開く" target="_blank" rel="noopener noreferrer">' +
    '<span aria-hidden="true">📍</span><span>' + esc(p) + '</span></a>';
}

function ledgerClock_(hour, offset){
  if (isUnk(hour) || !Number.isFinite(+hour) || !Number.isFinite(offset)) return UNK;
  const min = ((Math.round(+hour * 60) - offset) % 1440 + 1440) % 1440;
  return pad(Math.floor(min / 60)) + ':' + pad(min % 60);
}

function ledgerLabels_(){
  return '<div class="ledgerLine ledgerLabels" role="row">' +
    ledgerFields_.map(([key, code, label]) => '<span class="lr-' + key +
      '" role="columnheader" aria-label="' + label + '" title="' + label + '">' + code + '</span>').join('') + '</div>';
}

// Ledger dates are ISO business days. Keep the weekday local to that date.
function ledgerDate_(day){
  return day.slice(5, 7) + '/' + day.slice(8, 10) + ' ' + WD[wdayOf(day)];
}

// Display aliases apply only to the ledger. Never change the stored name or sort key.
const ledgerAliases_ = new Map([
  ['d', 'ダイスケ'], ['dai', 'ダイスケ'], ['daisuke', 'ダイスケ'],
  ['s', 'シュン'], ['shun', 'シュン'], ['syun', 'シュン'],
  ['k', 'カイト'], ['kaito', 'カイト'],
  ['a', 'アナル'], ['ana', 'アナル'], ['anaru', 'アナル'],
  ['j', 'ジンキチ'], ['jin', 'ジンキチ'], ['jinkichi', 'ジンキチ'],
  ['p', 'ポンコツ'], ['pon', 'ポンコツ'], ['ponkotsu', 'ポンコツ'],
  ['m', 'マーク'], ['mark', 'マーク']
]);

function ledgerRide_(r, columns){
  const day = r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : '';
  const place = String(r.rawPlace || r.place || '').trim();
  const amount = hasFare(r) ? yen(+r.fare) : UNK;
  const band = fareBand(r.fare);
  const raw = String(r.who || '').normalize('NFKC').trim();
  const label = ledgerAliases_.get(raw.toLowerCase()) || raw;
  const color = ucol(label);
  // Compose sound marks first, then narrow the whole initial (ダ → ﾀﾞ, not ﾀ).
  const kanaName = hanName_(label);
  const name = (typeof kanaName === 'string' && kanaName || label || '—').normalize('NFKC');
  const first = Array.from(name)[0].replace(/[ぁ-ゖ]/, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const initial = HAN_KANA[first] || first;
  const wait = isUnk(r.wait) || !Number.isFinite(+r.wait) ? null : +r.wait;
  const data = [
    '<b style="color:' + color + '" title="' + esc(name) + '">' + esc(initial) + '</b>',
    day ? '<time datetime="' + day + '" class="lr-day ' + dayCls(day) + '">' +
        esc(ledgerDate_(day)) + '</time>' : UNK,
    wait == null ? UNK : ledgerClock_(r.dep, wait),
    wait == null ? UNK : '<span class="' + (wait <= 10 ? 'lr-quick' : wait >= 30 ? 'lr-long' : '') +
      '">' + wait + '<small>分</small></span>',
    ledgerClock_(r.dep, 0),
    '<b class="lr-' + band + (amount.length > 7 ? ' lr-wide' : '') + '">' + esc(amount) + '</b>',
    ledgerMap_(place) || '<span>' + esc(UNK) + '</span>',
    esc(r.method || '—'),
    esc(r.note || '—')
  ];
  return '<div class="ledgerLine ledgerRide" data-ride-anchor="' + esc(r.id) + '" role="row">' +
    ledgerFields_.map(([key,code],i) => Array.isArray(columns) && !columns.includes(key) ? '' :
      '<span class="lr-' + key + '" role="cell"' +
      (key === 'who' ? ' aria-label="' + esc(name) + '"' : '') + '>' +
      (i >= 6 ? '<span class="lr-key" aria-hidden="true">' + code + '</span>' : '') +
      (i >= 7 ? '<span>' + data[i] + '</span>' : data[i]) + '</span>').join('') + '</div>';
}

function ledgerEarlier_(r) {
  if (!hasDep(r) || !Number.isFinite(+r.dep)) return -1;
  const m = Math.round(+r.dep * 60) % 1440;
  return m < 960 ? m + 1440 : m;
}

function mnRides_(R){
  const days = new Map();
  for (const r of R) {
    const d = r.date || '';
    if (!days.has(d)) days.set(d, []);
    days.get(d).push(r);
  }
  const H = [];
  for (const d of [...days.keys()].sort().reverse()) {
    const rows = days.get(d).sort((a,b) => ledgerEarlier_(b) - ledgerEarlier_(a));
    const fares = rows.filter(hasFare);
    const sum = fares.reduce((n,r) => n + Number(r.fare), 0);
    const missing = rows.length - fares.length;
    const day = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(0,4) + '年' + ledgerDate_(d) : '営業日不明';
    H.push('<section class="ledgerDay" role="rowgroup" aria-label="' + esc(day) + '">' +
      '<div class="lr-total" role="row"><div role="cell" aria-colspan="9"><b>' + esc(day) + '</b>' +
      '<span>' + rows.length + '件' + (missing ? '（運賃不明' + missing + '件）' : '') + '</span>' +
      '<strong>' + (fares.length ? yen(sum) : '運賃不明') + '</strong></div></div>' +
      rows.map(ledgerRide_).join('') + '</section>');
  }
  return '<section class="card ledgerCard"><h2>乗務記録一覧</h2>' +
    '<p class="ledgerKey"><span>営＝営業日</span><span>付＝付け時刻</span><span>待＝待ち時間</span><span>発＝発車時刻</span></p>' +
    '<div role="table" aria-label="営業日ごとの乗務記録" class="ledgerTable">' + ledgerLabels_() + H.join('') + '</div></section>';
}


/** ③ 付け待ち（回数と、時間帯べつの待ち時間） */
function mnWait_(R){
  const H = [];
  H.push(mnPlace_(R, '付け待ち回数', null));
  const W = R.filter(r => hasDep(r) && !isUnk(r.wait_min));
  if (W.length) {
    H.push(mnBar_('時間帯別 待ち時間', '1回当たり', mnSlots_().map(x => {
      const g = W.filter(r => Math.floor(r.dep) === x);
      return { hour:x, k: mnSlotName_(x), n: g.length, rows: g,
               v: g.length ? g.reduce((a, r) => a + (+r.wait_min || 0), 0) / g.length : 0 };
    }), {orange:true, hourly:true, minutes:true}));
  }
  return H.join('');
}

function paneMina(){
  /*
   * ★絞り込みも、この画面に出します（ご指示・2026/12/03
   *   「UIもほぼ同じにしてください」）。
   *   Googleスクリプトの画面には 期間・誰の・営業曜日が 並んでいました。
   *   こちらには それが無く、変えるには ほかの画面へ戻る必要がありました。
   *   出すのは、どの画面でも同じ4つ（乗り場／営業曜日／期間／誰の）です。
   */
  const head = leadCard('mina') +
    '<div class="card"><h2>みんなの記録</h2>' +
    gMenu(MINA_KINDS, minaKind, 'data-mk') +
    filterChips(true) + '</div>';
  const R = visible();
  if (!R.length) return head +
    '<div class="card"><p class="note">この条件に該当する乗務記録はありません。上の絞り込みを変更できます。</p></div>';
  if (minaKind === 'b') return head + mnRides_(R);
  if (minaKind === 'c') return head + mnWait_(R);
  return head + mnMove_(R);
}

/* ------------------------------------------------------------
 *  再現性あるかも（くり返しのお客様）
 *
 *  ★まーく様のご指示（2026/11/15）
 *    「定期的な乗車が見受けられるお客様データも載せているため
 *      〇回目、や、再現性あり、や、細かい指示内容があるお客様は
 *      別で、再現性あるかも、というメニューを作って
 *      各乗車や時間など、おそらくのパターンを出せるような形で
 *      わかりやすくまとめたページを追加してください」
 *
 *  ★名前は「再現性あるかも」です。言い切りません。
 *    2回そろっただけで「必ず来ます」と言うと、空振りを生みます。
 *  ★1回しかないものは出しません（たまたまの1本です）。
 * ---------------------------------------------------------- */
/* 「他」の欄に、くり返しの印があるもの */
const REP_RE = /[0-9０-９]+\s*回目|再現性|毎週|毎月|定期|いつもの|常連|指名/;
function repMarked(R){
  return (R || []).filter(function (r){ return REP_RE.test(String((r && r.note) || '')); });
}
/** その日の曜日（0=日） */
function wdayOf(d){
  const a = String(d || '').split('-').map(Number);
  if (a.length < 3) return -1;
  return new Date(a[0], a[1] - 1, a[2]).getDay();
}
/** 日付の差（日数） */
function dayGap(a, b){
  const x = String(a).split('-').map(Number), y = String(b).split('-').map(Number);
  if (x.length < 3 || y.length < 3) return 0;
  return Math.round((new Date(y[0], y[1] - 1, y[2]) - new Date(x[0], x[1] - 1, x[2])) / 86400000);
}
/** 日付に日数を足す */
function addDays(d, n){
  const a = String(d).split('-').map(Number);
  const t = new Date(a[0], a[1] - 1, a[2] + n);
  return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
}

/**
 * 同じ枠（乗り場 × 曜日 × 時間帯）に、何度 付けたか。
 * ★2026/11/17 から、画面には出していません（ご指示）。消してはいません。
 * ★2回以上そろったものだけ出します。1回は、たまたまです。
 */
function repPatterns(R){
  const by = {};
  (R || []).filter(hasDep).forEach(function (r){
    const p = canonPlace(String((r && r.place) || '').trim());
    if (!p || !r.date) return;
    const w = wdayOf(r.date); if (w < 0) return;
    const h = Math.floor(r.dep);
    const k = p + '\u0001' + w + '\u0001' + h;
    by[k] = by[k] || { p: p, w: w, h: h, rows: [] };
    by[k].rows.push(r);
  });
  const out = [];
  Object.keys(by).forEach(function (k){
    const o = by[k];
    if (o.rows.length < 2) return;
    const ds = [...new Set(o.rows.map(function (r){ return r.date; }))].sort();
    if (ds.length < 2) return;                 /* 同じ日の2本は、くり返しではありません */
    const gaps = [];
    for (let i = 1; i < ds.length; i++) gaps.push(dayGap(ds[i - 1], ds[i]));
    const mean = gaps.reduce(function (a, b){ return a + b; }, 0) / gaps.length;
    /*
     * ★「次は」を出せる のは、次の3つが そろったときだけです
     *   （ご指摘・2026/11/16
     *     「これ、ただ単に乗り場と金額が合致してるものだけで追加してませんか？
     *       似た金額のものはあるとしても、それは同じお客様とはかぎらないので
     *       そこはきちんと再精査してください」）。
     *
     *   ① 間かくが2つ以上あること（日が3つ以上）
     *      ★ここが抜けていました。日が2つしかないと 間かくは1つだけで、
     *        「そろっている」は 必ず true になります。
     *        つまり、2回あっただけで いつも日付を出していました。
     *   ② その間かくが、おたがい2日のうちに収まっていること
     *   ③ 間かくが35日いない（3か月先の日付は、当てになりません）
     */
    const even = gaps.length >= 2 &&
      gaps.every(function (g){ return Math.abs(g - mean) <= 2; }) &&
      mean <= 35;
    const F = o.rows.filter(hasFare);
    out.push({ p: o.p, w: o.w, h: o.h, n: o.rows.length, days: ds.length,
      last: ds[ds.length - 1],
      gap: even ? Math.round(mean) : 0,
      next: even ? addDays(ds[ds.length - 1], Math.round(mean)) : '',
      lo: F.length ? Math.min.apply(null, F.map(function (r){ return +r.fare; })) : 0,
      hi: F.length ? Math.max.apply(null, F.map(function (r){ return +r.fare; })) : 0,
      avg: F.length ? F.reduce(function (a, r){ return a + (+r.fare || 0); }, 0) / F.length : 0,
      note: (o.rows.map(function (r){ return String(r.note || '').trim(); })
        .filter(Boolean)[0] || '') });
  });
  return out.sort(function (a, b){ return b.n - a.n || b.days - a.days; });
}

/* 前の押しどころ（【再現】）を覚えている方のために、残してあります */
function paneRep(){ tokKind = 'rep'; return paneTok(); }
function repBody(){
  const R = visible();
  /*
   * ★見出しの下の説明も、言い方を直しました（ご指摘・2026/11/16）。
   *   前は「同じ乗り場・同じ曜日・同じ時間帯で2回以上あったもの」を
   *   「再現性あるかも」と呼んでいました。それは走り方の話であって、
   *   お客様がくり返して来ている、という話ではありません。
   */
  /*
   * ★このページに出すのは「同じお客様」の話だけです
   *   （ご指示・2026/11/17「同じ人のみを再現性ありと言ってるので
   *     この部分は不要なので消してください」）。
   *   「他」の欄に ご自身で印を付けた乗車だけを出します。
   */
  const head = '<div class="card"><h2>くり返しの印がある乗車</h2>' +
    '<p class="note">「他」の欄に「2回目」「再現性」などの印が' +
    '書いてある記録です。</p>' +
    filterChips(true) + '</div>';

  const mk = repMarked(R);
  if (!mk.length) return head + emptyCard('この条件に該当する再現性の記録はありません。期間や備考の内容を確認してください。');

  let out = head;

  /*
   * ★並びを入れ替えました（ご指摘・2026/11/16）。
   *   まーく様がお求めだったのは「印のある乗車」のほうです。
   *   下の「同じ枠に、何度も付けている」は、お客様の話ではありません。
   */
  if (mk.length) {
    const rows = mk.slice().sort(function (a, b){
      return (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
    });
    out += '<div class="card"><h2>印のある乗車（〇回目・再現性 など）</h2>' +
      '<p class="note">「他」の欄に、くり返しの印が書いてある記録です。</p>' +
      '<div class="scroll"><table><thead><tr><th>日付</th><th class="n">時刻</th>' +
      '<th>乗り場</th><th class="n">金額</th><th>他</th></tr></thead><tbody>' +
      rows.slice(0, 40).map(function (r){
        return '<tr><td>' + esc(fmtD(r.date)) + '</td>' +
          '<td class="n">' + showT(r.dep) + '</td>' +
          '<td>' + (r.place ? ledgerMap_(canonPlace(r.place)) : UNK) + '</td>' +
          '<td class="n">' + showYen(r.fare) + '</td>' +
          '<td class="ja">' + esc(String(r.note || '')) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="snote">← 横にスクロールできます（横画面推奨）</div></div>';
  }

  /*
   * ★「同じ枠に、何度も付けている」の欄は、なくしました
   *   （ご指示・2026/11/17「同じ人のみを再現性ありと言ってるので
   *     この部分は不要なので消してください」）。
   *
   *   おっしゃるとおりでした。あの欄は、同じ乗り場・曜日・時間帯に
   *   **こちらが何度も付けた**という記録で、お客様の話ではありません。
   *   その断り書きを添えていたこと自体が、
   *   このページに置くものではなかった、という証でした。
   *   このページに残すのは「印のある乗車」だけです。
   *
   *   ★repPatterns は消していません。消すと、あとで戻せなくなります。
   */
  return out;
}

/* ------------------------------------------------------------
 *  日報（紙）の写真を読む
 *
 *  ★まーく様のご指示（2026/11/15）
 *    「紙の日報データが毎日作られていて、写真を撮って記録している」
 *    「写真をアップロードして、反映する機能を追加して欲しいです」
 *
 *  ★読んだものを、そのまま記録に入れることは **しません**。
 *    手書きの字は、どうしても読みちがえます。
 *    間違った金額が売上に入ると、あとから分からなくなります。
 *    必ず、この画面で見てから【足す】を押していただきます。
 *  ★写真は、小さくしてから置きます（そのままだと重いためです）。
 *  ★見られるのは、置いた本人と まーく様だけです（台帳の側でも止めています）。
 * ---------------------------------------------------------- */
let nippos = [];          /* 置いた写真の一覧（写真そのものは持ちません） */
let nippoPick = {};       /* 画面で選んだ行 */
let nippoBusy = '';
/*
 * ★選んだ写真は、ここに控えます（ご指摘・2026/11/16
 *     「写真選択したのに、読み込みできてないですし、複数選択ができません」）。
 *   画面を作り直すと <input type="file"> も作り直されるので、
 *   選んだ写真が ひとりでに消えていました。
 *   控えておけば、画面が作り直されても消えません。
 */
let nippoFiles = [];
/* ★「もう読んだか」の札。これが無いと、写真が0枚のときに
     読み直しが止まらず、画面が ちかちかします（2026/11/25）。 */
let nippoRead = false;
let nippoPoll_ = null;
let nippoEpoch = 0, nippoOwner = '', nippoState = 'idle', nippoProblem = '';

/* Supabase and image decoding can stall independently. Late replies are ignored. */
async function nippoWait(task, ms, onTimeout){
  let timer;
  try {
    return await Promise.race([task, new Promise(function (_, reject){
      timer = setTimeout(function (){
        if (onTimeout) onTimeout();
        reject(new Error('通信に時間がかかっています。接続を確認してもう一度お試しください。'));
      }, ms);
    })]);
  } finally { clearTimeout(timer); }
}
function nippoLoadMessage(error){
  const code = String(error && error.code || '');
  if (code === '42P01' || code === 'PGRST205') return '日報の保存先がまだ設定されていません。管理者にお知らせください。';
  if (code === '42501' || code === 'PGRST301') return '日報を表示する権限を確認できません。ログイン状態を確認してください。';
  return '日報の履歴を取得できません。通信環境を確認して、再読込してください。';
}
async function nippoLoad(){
  if (tab !== 'nippo') return;
  const epoch = ++nippoEpoch;
  nippoState = 'loading';
  nippoProblem = '';
  const ctrl = new AbortController();
  try {
    let query = db.from('nippo_scan').select('id,work_date,state,note,rows_json,created_at,user_id')
      .order('created_at', { ascending: false }).limit(20);
    if (typeof query.abortSignal === 'function') query = query.abortSignal(ctrl.signal);
    const { data, error } = await nippoWait(query, 12000, () => ctrl.abort());
    if (epoch !== nippoEpoch || tab !== 'nippo') return;
    if (error || !Array.isArray(data)) throw error || new Error('日報の履歴を取得できません');
    nippos = data;
    nippoState = 'ready';
  } catch (error) {
    if (epoch !== nippoEpoch || tab !== 'nippo') return;
    nippoState = 'error';
    nippoProblem = nippoLoadMessage(error);
  }
}
function nippoRefresh(){
  if (nippoState === 'loading' || nippoBusy) return;
  const done = nippoLoad();
  const epoch = nippoEpoch;
  render();
  done.then(function (){ if (tab === 'nippo' && nippoEpoch === epoch) render(); });
}
function nippoWireLoad(){
  if (tab !== 'nippo') nippoRead = false;
  if (tab !== 'nippo') {
    if (nippoState !== 'idle') { nippoEpoch++; nippoState = 'idle'; }
    clearTimeout(nippoPoll_); nippoPoll_ = null;
    return;
  }
  const owner = ME && ME.user && ME.user.id;
  if (owner !== nippoOwner) {
    nippos = []; nippoFiles = []; nippoPick = {};
    nippoOwner = owner; nippoRead = false; nippoState = 'idle'; nippoEpoch++;
  }
  if (tab === 'nippo' && !nippoBusy && !nippoRead) {
    nippoRead = true;
    const read = nippoLoad(), epoch = nippoEpoch;
    read.then(function (){ if (tab === 'nippo' && nippoEpoch === epoch) render(); });
  }
  const waiting = nippoState === 'ready' && !nippoBusy && nippos.some(x => x.state === 'new');
  if (!waiting) { clearTimeout(nippoPoll_); nippoPoll_ = null; }
  else if (!nippoPoll_) nippoPoll_ = setTimeout(function (){
    nippoPoll_ = null;
    if (tab === 'nippo') nippoRefresh();
  }, 45000);
  const refresh = document.getElementById('nipRefresh');
  if (refresh) refresh.onclick = nippoRefresh;
  document.querySelectorAll('[data-nipretry]').forEach(button => {
    button.onclick = function (){ nippoRetryScan(button.dataset.nipretry); };
  });
}
function nippoParsedRows(x){
  try {
    const rows = Array.isArray(x.rows_json) ? x.rows_json : JSON.parse(x.rows_json || '[]');
    return Array.isArray(rows) ? rows.filter(r => r && typeof r === 'object') : [];
  } catch (e) { return []; }
}
function nippoCanImport(x){
  return x.state === 'read' && ME && ME.user &&
    (x.user_id === ME.user.id || (ME.profile && ME.profile.is_admin));
}
async function nippoRetryScan(id){
  const scan = nippos.find(x => x.id === id);
  if (nippoBusy || !scan || !nippoCanImport(scan) || scan.rows_json || !scan.note) return;
  nippoBusy = '読み取りを再依頼しています…';
  render();
  try {
    const result = await nippoWait(db.from('nippo_scan').update({ state: 'new', note: '' })
      .eq('id', id).eq('state', 'read'), 15000);
    if (result.error) throw result.error;
    await nippoLoad();
  } catch (e) { bad('再依頼を確認できません。履歴を再読込してください。'); }
  finally { nippoBusy = ''; if (tab === 'nippo') render(); }
}
/* Deterministic UUID v8 per OCR row so a lost response/retry cannot double sales. */
async function uuidFromText_(key){
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  bytes[6] = (bytes[6] & 15) | 128;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes.slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}


function nippoRideId(scan, row){
  return uuidFromText_('taxi-note:nippo:' + scan + ':' + row);
}
async function nippoPhotoId_(file, userId){
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  const fingerprint = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
  return uuidFromText_('taxi-note:nippo-photo:' + userId + ':' + fingerprint);
}

/** 写真を小さくして、文字（データURL）にします */
function nippoShrink(file){
  return new Promise(function (ok, ng){
    try {
      const fr = new FileReader();
      fr.onerror = function (){ ng(new Error('写真を読めませんでした')); };
      fr.onload = function (){
        const im = new Image();
        im.onerror = function (){ ng(new Error('写真を開けませんでした')); };
        im.onload = function (){
          try {
            const MAX = 1400;
            let w = im.width, h = im.height;
            if (w > MAX || h > MAX) {
              const k = MAX / Math.max(w, h);
              w = Math.round(w * k); h = Math.round(h * k);
            }
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(im, 0, 0, w, h);
            ok(cv.toDataURL('image/jpeg', 0.75));
          } catch (e) { ng(e); }
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    } catch (e) { ng(e); }
  });
}

/**
 * 選んだ写真を、まとめて置きます（ご指摘・2026/11/16「複数選択ができません」）。
 * ★1枚ずつ置きます。1枚しくじっても、残りは置きます。
 * ★どこまで進んだかを出します（写真は小さくするのに時間がかかります）。
 */
async function nippoSend(files, date){
  const L = (files || []).filter(Boolean);
  if (nippoBusy) return;
  if (!L.length) { bad('写真を選んでください'); return; }
  let done = 0, already = 0; const ng = [], remaining = [];
  for (let i = 0; i < L.length; i++) {
    nippoBusy = (L.length > 1 ? (i + 1) + '枚目／' + L.length + '枚　' : '') +
                '写真を送信用に変換しています…';
    render();
    try {
      const img = await nippoWait(nippoShrink(L[i]), 25000);
      nippoBusy = (L.length > 1 ? (i + 1) + '枚目／' + L.length + '枚　' : '') + '写真を送信しています…';
      render();
      const id = await nippoWait(nippoPhotoId_(L[i], ME.user.id), 25000);
      const { error } = await nippoWait(db.from('nippo_scan')
        .insert({ id, user_id: ME.user.id, work_date: date || today(), img: img, state: 'new' }), 30000);
      if (error && error.code === '23505') {
        already++;
      } else if (error) {
        remaining.push(L[i]);
        const m = String(error.message || '');
        ng.push(/relation|does not exist|schema cache/i.test(m)
          ? '日報の保存先が設定されていません。管理者にご連絡ください。'
          : jaError(error));
      } else done++;
    } catch (e) { remaining.push(L[i]); ng.push(jaError(e)); }
  }
  nippoBusy = '';
  nippoFiles = remaining;
  const el = $('#nipFile'); if (el) { try { el.value = ''; } catch (e) {} }
  try { await nippoLoad(); } catch (e) {}
  const received = [done ? done + '枚を受け付けました。' : '', already ? already + '枚は受付済みです。' : ''].join('');
  if (ng.length) bad(received + '残り' + remaining.length + '枚の受付を確認できません。同じ写真で再試行できます。' + ng[0]);
  else ok(received + '読み取り結果は下の履歴で確認できます。');
  render();
}

/** 選んだ行を、記録に足します */
async function nippoAdd(id){
  const x = nippos.filter(function (y){ return y.id === id; })[0];
  if (!x || !nippoCanImport(x) || nippoBusy) return;
  const rows = nippoParsedRows(x), indices = [];
  const put = [];
  rows.forEach(function (r, i){
    if (r.dup || !nippoPick[id + ':' + i]) return;
    if (r.dep == null || r.fare == null) return;
    indices.push(i);
    put.push({ user_id: x.user_id, work_date: x.work_date,
      place: String(r.place || '').trim(),
      dep: +Number(r.dep).toFixed(2), wait_min: null, ride_min: null,
      fare: Number(r.fare),
      method: '', note: r.ticket ? 'チケット' : '' });
  });
  if (!put.length) { bad('乗務記録に追加する行を選択してください。'); return; }
  nippoBusy = '選んだ行を記録に追加しています…';
  render();
  try {
    await Promise.all(put.map(async function (ride, n){ ride.id = await nippoRideId(id, indices[n]); }));
    const writes = await nippoWait(db.from('rides').upsert(put, { onConflict: 'id', ignoreDuplicates: true }), 25000);
    if (writes.error) throw writes.error;
    const marked = await nippoWait(db.from('nippo_scan').update({ state: 'done' }).eq('id', id), 15000);
    if (marked.error) throw marked.error;
    nippoPick = {};
    await nippoLoad();
    await reload();
    ok(put.length + '件を記録に反映しました');
  } catch (e) { bad('反映を確認できませんでした。同じ行を選んで再度お試しください。'); }
  finally { nippoBusy = ''; if (tab === 'nippo') render(); }
}

function nippoRowsHTML(x){
  const rows = nippoParsedRows(x);
  if (!rows.length) return '<div class="empty">読み取れた行がありませんでした。</div>';
  const can = nippoCanImport(x);
  const eligible = rows.filter(r => !r.dup && r.dep != null && r.fare != null);
  const selected = rows.filter((r, i) => !r.dup && r.dep != null && r.fare != null && nippoPick[x.id + ':' + i]).length;
  return '<div class="scroll niprows"><table><thead><tr>' +
    (can ? '<th class="n">選択</th>' : '') +
    '<th class="n">時刻</th><th>乗り場</th><th class="n">金額</th>' +
    '<th>' + (x.state === 'done' ? '取込前の照合' : '照合結果') + '</th></tr></thead><tbody>' +
    rows.map(function (r, i){
      const k = x.id + ':' + i;
      const bad2 = (r.dep == null || r.fare == null);
      return '<tr>' +
        (can ? ('<td class="n">' + (r.dup || bad2 ? '—' :
          '<input type="checkbox" aria-label="' + esc((r.time || '') + ' ' + (r.place || '') + 'を選択') + '" data-nip="' + esc(k) + '"' +
          (nippoPick[k] ? ' checked' : '') + '>') + '</td>') : '') +
        '<td class="n">' + esc(String(r.time || '')) + '</td>' +
        '<td>' + (r.place ? ledgerMap_(r.place) : UNK) + '</td>' +
        '<td class="n">' + (r.fare == null ? UNK : yen(r.fare)) + '</td>' +
        '<td>' + (r.dup
          ? '<span class="nipdup">' + '登録済み' +
            (r.dup.place ? '（' + ledgerMap_(r.dup.place) + '）' : '') + '</span>'
          : (bad2 ? '<span class="nipng">時刻・金額を確認できません</span>'
                  : '<span class="nipnew">' + (x.state === 'done' ? '取込前は未登録' : '追加できます') + '</span>')) +
        '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    (can && eligible.length ? '<div class="actions">' +
      '<button type="button" class="btn" data-nipadd="' + esc(x.id) + '"' + (!selected || nippoBusy ? ' disabled' : '') + '>' +
      (selected ? '選んだ' + selected + '件を記録に追加' : '行を選んで記録に追加') + '</button></div>' : '');
}

function paneNippo(){
  const head = leadCard('nippo') + `<div class="card"><h2>日報の写真を読み込む</h2>
    <p class="note"><span class="wrap-unit">写真から乗車時刻・乗り場・金額を</span><span class="wrap-unit">読み取り、</span><span class="wrap-unit">登録済みの記録と照合します。</span>
      <span class="wrap-unit">読み取り後に内容を確認し、</span><span class="wrap-unit"><b>追加したい行をすべて</b>選びます。</span><span class="wrap-unit">記録に追加すると、この日報の取り込みは完了します。</span></p>
    <!-- ★営業日の欄は、まるごと なくしました（ご指摘・2026/11/17
           「だから、営業日の選択が残ってるのは何故ですか？」）。
         おっしゃるとおりでした。写真から読む形にしたのに、
         選ぶ欄だけ残っていては、何を入れればよいのか分かりません。
         写真に日付が無いときは、置いた日を受け皿にします（中で持ちます）。 -->
    <p class="note"><span class="wrap-unit">営業日は写真の日付を使用します。</span><br><span class="wrap-unit">日付を読み取れない場合は</span><span class="wrap-unit">取込時の営業日を使用します。</span></p>
    <!-- ★複数選べます。選んだ写真は控えてあるので、
           画面が作り直されても消えません（ご指摘・2026/11/16）。 -->
    <div class="nippick">
      <label class="btn nipbtn" for="nipFile">写真選択（複数枚可）</label>
      <input type="file" id="nipFile" accept="image/*" multiple${nippoBusy ? ' disabled' : ''}>
      <div class="nipsel">${nippoFiles.length
        ? esc(nippoFiles.length + '枚 選びました：' +
            nippoFiles.map(f => f.name || '写真').join('、').slice(0, 60))
        : '写真は未選択です'}</div>
    </div>
    <div class="actions"><button class="btn" id="nipSend"${nippoBusy || !nippoFiles.length ? ' disabled' : ''}>取込開始</button>
      ${nippoFiles.length && !nippoBusy ? '<button class="btn sub" id="nipClear" type="button">写真の選択を解除</button>' : ''}
      ${nippoBusy ? '<span class="msg">' + esc(nippoBusy) + '</span>' : ''}</div>
    <!-- ★読み終わるまでの時間を、実際に合わせました（ご指摘・2026/12/08）。
           仕組みが見にいくのは10分おきです。「3分ほど」と書いてあると、
           3分で出ないだけで「動いていない」と思えてしまいます。
         ★読んでいる間は、このページが自分で見に行きます（開き直し不要）。 -->
    <p class="note"><span class="wrap-unit">読み取りは順番に行います。</span><span class="wrap-unit">受付後はこのページが</span><span class="wrap-unit">45秒ごとに</span><span class="wrap-unit">履歴を確認します。</span></p>
    ${msgHTML('msgnip')}</div>`;
  const loading = nippoState === 'loading' || nippoState === 'idle';
  const history = '<div class="card niphistory"><h2>取込履歴</h2><div class="map-state">' +
    '<span role="status">' + (loading ? '履歴を確認しています…' : nippoState === 'error'
      ? esc(nippoProblem) + (nippos.length ? ' 前回取得した履歴を表示しています。' : '')
      : nippos.length ? '直近の' + nippos.length + '件' : 'まだ、取り込んだ写真はありません。') + '</span>' +
    '<button class="mini" id="nipRefresh" type="button"' + (loading || nippoBusy ? ' disabled' : '') +
    '>履歴を再読込</button></div></div>';
  return head + history + nippos.map(function (x){
    const waiting = x.state === 'new';
    const delayed = waiting && Date.now() - Date.parse(x.created_at) > 20 * 60000;
    const st = waiting ? (delayed ? '読み取りを待っています（受付から20分以上）' : '読み取り待ち')
      : x.state === 'done' ? '記録に反映済み' : x.state === 'read'
      ? (nippoParsedRows(x).length ? '読み取り完了' : '読み取れた行がありません') : '状態を確認できません';
    return '<div class="card"><h2>' + esc(fmtD(x.work_date || '')) + '　' + st + '</h2>' +
      (delayed ? '<p class="note">写真は受け付け済みです。履歴を再読込できます。長く変わらない場合は管理者にご連絡ください。</p>' : '') +
      (x.note ? '<p class="note">' + esc(String(x.note)) + '</p>' : '') +
      (nippoCanImport(x) && !x.rows_json && x.note && !String(x.note).includes('写真が入っていません')
        ? '<button class="mini" type="button" data-nipretry="' + esc(x.id) + '"' + (nippoBusy ? ' disabled' : '') + '>同じ写真の読み取りを再依頼</button>' : '') +
      ((x.state === 'read' || x.state === 'done') && nippoParsedRows(x).length ? nippoRowsHTML(x) : '') + '</div>';
  }).join('');
}

/* ------------------------------------------------------------
 *  ふきだしに足す（ご指示・2026/11/14）
 *    「吹き出しに追加したい一言 みたいな検索枠も付けて
 *      自由にふやせるようにしてください」
 *
 *  ★足したものは、みんなの画面に出ます（台帳に入れています）。
 *  ★消せるのは、足した本人と まーく様だけです。
 *    画面のボタンだけでなく、台帳の側でも止めています。
 *  ★「ぼやき」と「ほめ」に分けて持ちます。
 *    交互に出す決まりを、こわさないためです。
 * ---------------------------------------------------------- */
let says = [];          /* 台帳から読んだ、足されたひとこと */
let sayText = '';       /* 入れかけの字（画面を作り直しても消えないように） */
let sayEdit = '';       /* 直している行（空なら、新しく足すところ） */

async function loadSays(){
  try {
    const { data, error } = await db.from('says')
      .select('id,text,good,user_id').order('created_at', { ascending: false }).limit(300);
    if (error || !data) return;          /* 棚がまだ無くても、黙って元のまま */
    /* 念のため、字の入っていない行は外します（混ざると空のふきだしが出ます） */
    says = data.filter(function (x){ return x && String(x.text || '').trim(); });
    /*
     * ★台帳が空のときは、はじめから入っているひとことを写します
     *   （ご指示・2026/11/14「既にある吹き出し内容の修正もできるように」）。
     *   写しておくと、はじめの分も あとから直せます。
     *   写すのは まーく様の画面だけです（何人も同時に写すと、二重に入ります）。
     */
    if (!says.length && ME.profile && ME.profile.is_admin
        && typeof SAY_BAD !== 'undefined') {
      const seed = SAY_BAD.map(function (t){ return { text: t, good: false, user_id: ME.id }; })
        .concat(SAY_GOOD.map(function (t){ return { text: t, good: true, user_id: ME.id }; }));
      try {
        const r2 = await db.from('says').insert(seed);
        if (!r2.error) {
          const again = await db.from('says')
            .select('id,text,good,user_id').order('created_at', { ascending: false }).limit(300);
          if (!again.error && again.data) says = again.data;
        }
      } catch (e2) {}
    }
    sayPush();
  } catch (e) {}
}
/*
 * 顔から出る字を、台帳から読みます（ご指示・2026/11/22）。
 * ★棚がまだ無くても、黙って元のままにします（止めません）。
 */
let faceRows = [];
async function loadFaces(){
  try {
    const { data, error } = await db.from('faces').select('k,fx,user_id').limit(20);
    if (error || !data) return;
    faceRows = data;
    if (typeof faceFxSet === 'function') faceFxSet(data);
  } catch (e) {}
}

/* 読んだものを、ふきだしの係に渡します */
function sayPush(){
  try {
    if (typeof sayAddSet !== 'function') return;
    sayAddSet(says.filter(x => !x.good).map(x => x.text),
              says.filter(x =>  x.good).map(x => x.text));
  } catch (e) {}
}

function paneSays(){
  const max = (typeof SAY_MAX !== 'undefined') ? SAY_MAX : 14;
  const now = [...sayText].length;
  return `<div class="card" id="sayCard"><h2>吹き出しの一言を追加</h2>
    <p class="note">ロゴの横に表示されます。吹き出しをタップすると、この画面が開きます。</p>
    <p class="note">登録済みの一言を変更するには、
      下の一覧から「編集」を選びます。</p>
    <div class="ktfind">
      <input class="ja" id="sayNew" maxlength="${max}"
        placeholder="吹き出しに追加したい一言" value="${esc(sayText)}">
    </div>
    <div class="chips">
      <button class="btn mini" id="sayAdd">${sayEdit ? '直す' : '足す'}</button>
      ${sayEdit ? '<button class="chip rst" id="sayCancel">やめる</button>' : ''}
    </div>
    <p class="note"><b id="sayLeft">${max - now}</b> 文字入力できます（上限${max}文字）。</p>
    ${says.length ? `<div class="wlist">` + says.map(x =>
      `<div class="wli${sayEdit === x.id ? ' on' : ''}">` +
      `<span class="wp">${esc(x.text)}</span>` +
      (canDelSay(x)
        ? `<button class="mini" data-sayedit="${esc(x.id)}">編集</button>` +
          `<button class="mini del" data-saydel="${esc(x.id)}">消す</button>` : '') +
      `</div>`).join('') + `</div>`
      : '<div class="empty">追加されたひとことはまだありません。</div>'}
    ${msgHTML('msgsay')}
  </div>` + paneFaceFx();
}

/* ================================================================
 *  顔から出る字を、各自で変える（ご指示・2026/11/22）
 *
 *  ★「ははは（顔アイコンから出る文字）の部分も
 *      各自で変えたい人もいるかもなので 変える用の欄も
 *      ふきだしの欄の下に入れてください
 *      各自で変更申請したら、全体が統一して変わる仕組みに」
 *
 *  ★だれかが変えたら、みんなの画面がその字になります。
 *  ★顔は増やしません。字を変えるだけです。
 * ================================================================ */
let faceEdit = '';          /* いま直している人（dai / shun / jin / ana） */
let faceText = '';
function paneFaceFx(){
  const F = (typeof FACES !== 'undefined') ? FACES : [];
  if (!F.length) return '';
  const max = (typeof FACE_MAX !== 'undefined') ? FACE_MAX : 20;
  const now = [...faceText].length;
  const who = faceEdit || F[0].k;
  return `<div class="card" id="faceCard"><h2>顔から出る字を変える</h2>
    <p class="note">顔のまわりに、ふわっと出る字です。
      変えると、みんなの画面も同じ字になります。</p>
    <div class="frow"><label>誰の</label>
      <select class="fsel" id="faceWho">
        ${F.map(x => '<option value="' + esc(x.k) + '"' +
          (x.k === who ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('')}
      </select></div>
    <div class="ktfind">
      <input class="ja" id="faceNew" maxlength="${max}"
        placeholder="顔から出る字" value="${esc(faceText)}">
    </div>
    <div class="chips">
      <button class="btn mini" id="faceSave">変える</button>
    </div>
    <p class="note"><b id="faceLeft">${max - now}</b> 文字 入ります（${max}文字まで）。</p>
    <div class="wlist">${F.map(x =>
      '<div class="wli">' +
        '<span class="wp"><b>' + esc(x.n) + '</b>　' + esc(x.fx) + '</span>' +
        '<button class="mini" data-facego="' + esc(x.k) + '">編集</button>' +
      '</div>').join('')}</div>
    ${msgHTML('msgface')}
  </div>`;
}

/** 顔から出る字を、台帳に入れます（1人1行。あれば書きかえます） */
async function faceSave(){
  const max = (typeof FACE_MAX !== 'undefined') ? FACE_MAX : 20;
  const k = String(($('#faceWho') || {}).value || '').trim();
  const t = String(($('#faceNew') || {}).value || '').trim();
  const F = (typeof FACES !== 'undefined') ? FACES : [];
  if (!k || !F.some(x => x.k === k)) { bad('変更するキャラクターを選んでください。', 'msgface'); return; }
  if (!t) { bad('表示する文字を入力してください。', 'msgface'); return; }
  if ([...t].length > max) { bad(max + '文字までです', 'msgface'); return; }
  try {
    const { error } = await db.from('faces')
      .upsert({ k: k, fx: t, user_id: ME.user.id, updated_at: new Date().toISOString() },
              { onConflict: 'k' });
    if (error) {
      const m = String(error.message || '');
      bad(/relation|does not exist|schema cache/i.test(m)
        ? '文字の保存先が設定されていません。管理者にご連絡ください。'
        : jaError(error), 'msgface');
      return;
    }
    faceEdit = ''; faceText = '';
    await loadFaces();
    ok('変えました', 'msgface');
    render();
  } catch (e) { bad(jaError(e), 'msgface'); }
}

/* 消せるのは、足した本人と まーく様だけ */
function canDelSay(x){
  return !!(x && (x.user_id === ME.id || (ME.profile && ME.profile.is_admin)));
}

/*
 * ★「ほめ」か「ぼやき」かは、まーく様に選ばせません（ご指示・2026/11/13
 *     「ほめ、ぼやきとかはいりません」）。
 *   ただし、ふきだしは この2つを**交互に**出しています
 *   （「ネガティブばかりだと、嫌な気分になる」）。
 *   なので、いま少ないほうに入れて、釣り合いを保ちます。
 */
function sayAutoGood_(){
  const g = says.filter(x =>  x.good).length;
  const b = says.filter(x => !x.good).length;
  return g <= b;                         /* ほめが少なければ ほめに入れる */
}

async function sayAddNew(){
  const max = (typeof SAY_MAX !== 'undefined') ? SAY_MAX : 14;
  const t = String($('#sayNew') ? $('#sayNew').value : '').trim();
  if (!t) { bad('追加するひとことを入力してください。'); return; }
  /* ★字数は、実際に測って決めた数です（細い画面で切れない最大）。 */
  if ([...t].length > max) { bad('ひとことは' + max + '文字以内で入力してください。'); return; }
  if (says.some(x => x.text === t && x.id !== sayEdit)) {
    bad('このひとことは登録済みです。'); return;
  }
  /* 直しているときは、入れ替えます（ご指示・2026/11/14） */
  if (sayEdit) { await sayUpdate(sayEdit, t); return; }
  try {
    const { error } = await db.from('says')
      .insert({ text: t, good: sayAutoGood_(), user_id: ME.id });
    if (error) {
      const m = String(error.message || '');
      bad(/relation|does not exist|schema cache/i.test(m)
          ? '一言の保存先を利用できません。しばらくしてから再試行してください。'
          : jaError(error));
      return;
    }
    sayText = '';
    await loadSays();
    ok('足しました');
    render();
  } catch (e) { bad(jaError(e)); }
}

/* ★すでにあるひとことを、直します（ご指示・2026/11/14
     「既にある吹き出し内容の修正もできるようにしてください」）。 */
async function sayUpdate(id, t){
  try {
    const { error } = await db.from('says')
      .update({ text: t }).eq('id', id);   /* 区分は そのまま残す */
    if (error) { bad(jaError(error)); return; }
    sayEdit = ''; sayText = '';
    await loadSays();
    ok('直しました');
    render();
  } catch (e) { bad(jaError(e)); }
}

async function sayDel(id){
  try {
    const { error } = await db.from('says').delete().eq('id', id);
    if (error) { bad(jaError(error)); return; }
    await loadSays();
    ok('消しました');
    render();
  } catch (e) { bad(jaError(e)); }
}

/* ---- 書き出し・取り込み（「記録」の下に出します） ---- */
function paneOut(){
  return `<div class="card"><h2>記録を書き出す（CSV）</h2>
    <p class="note">いま出している${onlyMine?'自分の':'全員の'}記録を、CSVに書き出します。スプレッドシートで数えたいときや、控えを残したいときに使ってください。</p>
    <div class="actions">
      <button class="btn ghost" id="csvout">CSVを書き出す</button>
      <button class="btn ghost" id="copy">クリップボードにコピー</button>
      ${msgHTML('msg2')}
    </div>
  </div>`;
  /*
   * ★「スプレッドシートから取り込む」は、画面から外しました
   *   （ご指示・2026/11/16
   *     「スプシは、URLから自動読み込み問題なくできてるなら、
   *       スプシから読み込むという見出しや内容は非表示にしてください」）。
   *
   *   毎朝7時台に、GASが ひとりでに移しています。
   *   ドライブの「おつかいの控え.txt」で、そのたびの結果が残っています
   *   （11/14・11/15・11/16 とも「読めない 0件」でした）。
   *   同じことを手でもできる形にしておくと、二重に入る元になります。
   *
   * ★係（paneImport）は消していません。
   *   自動が止まったときに、1行 呼び出すだけで戻せます。
   *   いまの様子は【仕組みの様子】の「スプシから台帳へ」で見られます。
   */
}

/* ---- 取り込み（スプレッドシートから一括）
       ★いまは画面に出していません（上の paneOut のコメント） ---- */
function paneImport(){
  if (!ME.profile.is_admin) return '';
  return `<details class="card" ${importText || impMsg ? 'open' : ''}><summary>乗務記録の手動復旧（CSV・TSV）</summary>
    <p class="note">シートの表を貼り付け、「取込内容を確認」で対象行を確認してください。見出しがない場合の列順は、日付・場所・発車時刻・待ち時間・乗車時間・金額です。
    記録者列のない表は${esc(ME.profile.display_name || 'ご自身')}の記録になります。記録者列がある場合は、登録済みの名前または記録者IDが必要です。</p>
    <div class="f">
      <label for="csvin">取り込む表（タブ区切り・カンマ区切り）</label>
      <textarea id="csvin" rows="6" ${impBusy ? 'disabled' : ''} placeholder="日付	場所	時刻	待ち	乗車	金額
5/21	新地7	22:24	25	42	10,350">${esc(importText)}</textarea>
    </div>
    <div class="actions">
      <span style="font-size:11px;color:var(--muted)">年を省略した日付に使う年：</span>
      <input id="impYear" inputmode="numeric" ${impBusy ? 'disabled' : ''} style="width:92px" value="${esc(impYear)}">
      <button class="btn" id="prev" ${impBusy ? 'disabled' : ''}>取込内容を確認</button>
      <button class="btn ghost" id="impClear" ${impBusy ? 'disabled' : ''}>入力をクリア</button>
      ${impMsgHTML('msg3')}
    </div>
    ${importPreview()}
  </details>`;
}

function importPreview(){
  if (!impDone) return '';
  const total = impOk.length + impDup.length + impNg.length;
  if (!total) return `<div class="empty">取り込める行がありません。見出しと一緒に乗務記録の行を貼り付けてください。</div>`;
  return `<div style="margin-top:18px;border-top:1px solid var(--line);padding-top:16px">
    <div style="font-size:13px;line-height:1.9;margin-bottom:12px">
      取込対象 <b style="color:var(--meter);font-family:var(--mono)">${impOk.length}</b> 件
      ${impDup.length ? `／ 重複のため対象外 <b style="color:var(--andon);font-family:var(--mono)">${impDup.length}</b> 件` : ''}
      ${impNg.length ? `／ 形式を確認 <b style="color:var(--kusha);font-family:var(--mono)">${impNg.length}</b> 件` : ''}
    </div>
    ${impOk.length ? `<div class="scroll"><table><thead><tr>
      <th>行</th><th>記録者</th><th>日付</th><th>場所</th><th>乗せた</th><th class="n">待ち</th><th class="n">乗車</th>
      <th class="n">金額</th></tr></thead><tbody>
      ${impOk.slice(0,25).map(r => `<tr><td style="color:var(--muted)">${r._ln}</td>
        <td>${esc(names[r.user_id] || r.user_id)}</td><td>${fmtD(r.work_date)}</td><td>${ledgerMap_(r.place)}</td><td class="n">${showT(r.dep)}</td>
        <td class="n">${showMin(r.wait_min)}</td><td class="n">${showMin(r.ride_min)}</td><td class="n">${showYen(r.fare)}</td>
        </tr>`).join('')}
    </tbody></table></div>${impOk.length > 25 ? `<p class="note" style="margin:8px 0 0">ほか ${impOk.length-25} 件（省略）</p>` : ''}` : ''}

    ${impNg.length ? `<div class="warn" style="margin-top:14px">以下の行は取込対象外です。追加するには、該当する項目を修正して貼り直してください。<br>
      ${impNg.slice(0,8).map(b => `<span style="font-family:var(--mono)">${b.ln}行目</span>：${esc(b.why)}　<span>${esc(b.raw.slice(0,60))}</span>`).join('<br>')}
      ${impNg.length > 8 ? `<br>ほか ${impNg.length-8} 行` : ''}</div>` : ''}

    <div class="actions">
      <button class="btn" id="impGo" ${impOk.length && !impBusy && !importPreviewOnly_() ? '' : 'disabled'}>${importPreviewOnly_() ? '下見は照合のみ' : ('この ' + impOk.length + ' 件を取り込む')}</button>
      ${impMsgHTML('msg4')}
    </div>
  </div>`;
}

/* ---------- 操作 ---------- */
/* ================================================================
 *  固定ボタン（ご指示・2026/11/12）
 *   ・右上の ≡ … どこからでもメニューへ
 *   ・右下の「粛清完了」… 記録の画面だけ。1回で保存できる
 *   ・左利きの方は、一番上の切り替えで 左側に寄せられます
 * ================================================================ */
function fabWire(){
  const m = document.getElementById('fabMenu');
  const sheet = document.getElementById('fabSheet');
  /* ★開いている間は、【もっと】を赤いままにします（ご指摘・2026/11/24）。
       どこを押したのか分からないまま、ほかのページが隠れていました。 */
  const mOpen = function (on){
    if (m) {
      m.classList.toggle('open', !!on);
      m.setAttribute('aria-expanded', String(!!on));
    }
    if (sheet) sheet.hidden = !on;
    document.body.classList.toggle('dockOpen', !!on);
  };
  if (m && sheet) {
    /* 外を押したら閉じます（閉じ方が分からないと、焦らせます） */
    if (!document.body.dataset.msWired) {
      document.body.dataset.msWired = '1';
      document.addEventListener('keydown', function (e){
        if (e.key === 'Escape' && !sheet.hidden) { mOpen(false); m.focus(); }
      });
      document.addEventListener('focusin', function (e){
        if (!sheet.hidden && e.target !== m && !sheet.contains(e.target)) mOpen(false);
      });
      document.addEventListener('click', function (e){
        if (sheet.hidden) return;
        if (e.target.closest && (e.target.closest('#fabSheet') ||
            e.target.closest('#fabMenu'))) return;
        mOpen(false);
      });
    }
    m.onclick = function () {
      if (!sheet.hidden) { mOpen(false); return; }
      /* ================================================================
       *  ≡ の中身は「アカウントのこと」です（ご指示・2026/11/17）。
       *    ページの行き先は、▼ のほうに移しました。
       *  ★称号・ボタン位置・管理・ログアウトの箱は、画面の上に
       *    すでに作ってあるので、ここへ そのまま移してきます。
       *    作り直すと、名前の出し方を2か所 直すことになります。
       * ================================================================ */
      /* ★中身は #more から作ります（元を1つにしておくためです）。
           ★大きな行で並べます（機械が苦手な方にも、押す所が分かるように）。 */
      const box = document.getElementById('acctBox');
      sheet.innerHTML = '';
      const src = document.getElementById('more');
      if (src) {
        sheet.insertAdjacentHTML('beforeend',
          '<div class="msgrid">' +
          /*
           * ★★★ 隠してある行は、作り直さないこと（2026/12/03・しくじり）。
           *   【仕組み】は まーく様だけに出す行なのに、ここで元から
           *   作り直すときに hidden を見ていなかったため、
           *   **ほかの乗務員の方の画面にも出ていました**。
           *   元の側で隠していても、作り直す側で見ていなければ意味がありません。
           */
          [].map.call(src.querySelectorAll('[data-t]'), function (b){
            if (b.hidden) return '';
            const nm = (b.querySelector('b') || {}).textContent || '';
            const sb = (b.querySelector('i') || {}).textContent || '';
            const dt = b.querySelector('.dot');
            const nd = (dt && !dt.hidden) ? '<span class="dot"></span>' : '';
            /* いま開いているページに、色を付けます（2026/12/06） */
            const litT = (tab === 'best') ? 'ratio' : tab;
            return '<button class="msrow" data-t="' + esc(b.dataset.t) + '"' +
              (b.dataset.t === litT ? ' aria-current="page"' : '') + '>' +
              '<b>' + nd + esc(nm) + '</b><i>' + esc(sb) + '</i></button>';
          }).join('') + '</div>');
      }
      if (box) { box.hidden = false; sheet.appendChild(box); }
      /* ★【もっと】は、全画面に出します（ご指示・2026/11/25
           「もっとを開いた時 スクロールするような形ではなく
             全画面を映した状態にしてください」）。
         下の行も、2列のます目に入れて 高さを食わないようにします。 */
      sheet.insertAdjacentHTML('beforeend', '<div class="msgrid ms2">' +
        /* ★【みんなの記録】は、下部メニューに出しました（ご指示・2026/12/03）。
             ここに置くと、ここからは同じものが2つ出てしまいます。 */
        /* ★仕組みの様子は、まーく様だけ。ここから開きます
             （ご指摘・2026/11/24「Googleスクリプトに載ってる情報も
               webページに載せてほしいと何度も言ってます」）。
           【記録】の一番下に埋めていたので、見つけられませんでした。 */
        /* ★【仕組み】は、上のます目（#more から作るほう）に もう出ています。
             同じものを2つ出すと、どちらを押したのか分からなくなります。 */
        ((ME.profile && ME.profile.is_admin && gasInfo && gasInfo.exec)
          ? '<a class="msrow wake" href="' + esc(gasInfo.exec) + '" target="_blank" rel="noopener">' +
            '<b><span class="onlyme" title="まーく様だけに出ています">＊</span>仕掛けを起こす</b><i>止まったときに押す</i></a>'
          : '') +
        (tocHidden()
          ? '<button class="msrow" id="tocBack" type="button">' +
            '<b>目次を出す</b><i>目次を、もう一度 出します</i></button>'
          : '') +
        '</div>' +
        /* ★閉じ方を、はっきり出します（開けっぱなしだと焦らせます） */
        '<div class="msclose"><b>その他のメニュー</b><button type="button" id="msX">閉じる</button></div>');
      const mx = sheet.querySelector('#msX');
      const closeLine = sheet.querySelector('.msclose');
      const content = document.createElement('div');
      content.className = 'dockContent';
      for (const node of Array.from(sheet.children)) {
        if (node !== closeLine) content.appendChild(node);
      }
      sheet.appendChild(content);
      if (mx) mx.onclick = function (){ mOpen(false); m.focus(); };
      /* 移してきた箱の中のボタンを、もう一度つなぎ直します */
      sheet.querySelectorAll('[data-hand]').forEach(function (b2) {
        b2.onclick = function () {
          hand = b2.dataset.hand;
          try { localStorage.setItem(HAND_KEY, hand); } catch (e) {}
          handApply();
        };
      });
      const so = sheet.querySelector('#out');
      if (so && !so.dataset.wired) { so.dataset.wired = '1'; so.addEventListener('click', signOut); }
      /* ★【みんなの記録】は、普通のページになりました（ご指示・2026/11/30）。
           data-t で開くので、ここで受けるものはありません。 */
      const tb2 = sheet.querySelector('#tocBack');
      if (tb2) tb2.onclick = function (){
        try { localStorage.removeItem(TOC_HIDE); } catch (e) {}
        mOpen(false); tocBuild();
      };
      mOpen(true);
      mx?.focus({ preventScroll:true });
      sheet.querySelectorAll('[data-t]').forEach(function (b) {
        b.addEventListener('click', function (){ mOpen(false); m.focus({ preventScroll:true }); });
      });
      sheet.querySelectorAll('[data-go]').forEach(function (b) {
        b.onclick = function () {
          grab(); tab = b.dataset.go; tabSave(); mOpen(false); msg = '';
          render(); window.scrollTo(0, 0);
        };
      });
    };
  }
  const a = document.getElementById('fabAdd');
  if (a) {
    /* ★右下の固定ボタンは、いったん出しません（ご指示・2026/11/16
         「また、右下の固定ボタンは一旦取り除いてください」）。
       data-off を外せば、そのまま戻ります。 */
    a.hidden = a.hasAttribute('data-off') || (tab !== 'in');
    a.onclick = function () { const b = document.getElementById('add'); if (b) b.click(); };
  }
  document.querySelectorAll('.hrow [data-hand]').forEach(function (b) {
    b.onclick = function () {
      hand = b.dataset.hand;
      try { localStorage.setItem(HAND_KEY, hand); } catch (e) {}
      handApply();
    };
  });
  handApply();
  hsubWire();
  placeChipsFit();
  snoteFit();
  /* ★横にしたとき・画面の広さが変わったときも、はみ出さないように
       もう一度 合わせ直します（1回だけ付けます）。 */
  if (!window.__fitWired) {
    window.__fitWired = true;
    window.addEventListener('resize', function (){
      try { const e = $('#sub'); if (e) subFit(e); placeChipsFit(); snoteFit(); } catch (e2) {}
    });
    /* ★字の形（フォント）は、あとから届きます。
         届く前に測ると、幅を小さく見あやまって、
         届いたとたんに おしりが「…」で切れます。
         実際に 320px の機種で切れていました（2026/11/13）。 */
    try {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function (){
          try { const e = $('#sub'); if (e) subFit(e); placeChipsFit(); snoteFit(); } catch (e2) {}
        });
      }
    } catch (e3) {}
  }
  tocBuild();
  foldWire();
}

/* ------------------------------------------------------------
 *  乗車場所の候補タグは、2行まで
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「乗車場所の候補タグは、毎回、2行までに収まるように絞ってください」
 *
 *  ★名前の長さで、折り返しの数が変わります。
 *    画面に置いたあとで measurement（高さ）を見て、
 *    3行目に回ったものを外します。
 * ---------------------------------------------------------- */
function placeChipsFit(){
  const inp = document.getElementById('f_place');
  if (!inp) return;
  const box = inp.parentElement.querySelector('.chips');
  if (!box) return;
  const bs = [...box.querySelectorAll('.chip')];
  bs.forEach(function (b) { b.hidden = false; });
  const tops = [];
  bs.forEach(function (b) {
    const t = Math.round(b.offsetTop);
    if (tops.indexOf(t) === -1) tops.push(t);
    if (tops.length > 2) b.hidden = true;
  });
}

/* ------------------------------------------------------------
 *  見出しだけで、折りたたむ・広げる（ご指示・2026/11/13）
 *    「各見出し(全ページ含む)は 右に▼みたいなの作って
 *      見出しのみに折りたたみや、展開できる形にしてください」
 *
 *  ★見出しを押すと、その区切りの中身だけが閉じます。
 *    もう一度 押すと開きます。▼が向きで教えます。
 *  ★どの区切りを閉じたかは覚えておき、画面を作り直しても そのままです。
 *    （タグを押すたびに ぜんぶ開き直すと、使いものになりません）
 * ---------------------------------------------------------- */
const FOLD_KEY = 'tn_folds15';
/* はじめから たたんでおく欄（ご指示・2026/11/16）。見出しの字で見分けます */
/* ★はじめから たたんでおく欄（ご指示・2026/11/16、2026/11/17）。
     開けば、その端末は開いたままを覚えます。 */
/* ★はじめから たたんでおく見出し。
     「エリア別のロング割合」は、北・南・他の3つぶんが縦に並んで
     画面の半分以上を占め、上の3つの表が流れて見えなくなっていました。
     見たい方は見出しを押せば開きます（2026/11/22）。 */
const FOLD_SHUT = [];
const FOLD_OPEN_KEY = 'tn_fold_open15';
let foldOpen = (function (){
  try { return JSON.parse(localStorage.getItem(FOLD_OPEN_KEY) || '[]') || []; }
  catch (e) { return []; }
})();
/* 目次そのものを たたんでいるか（高さを食わせないため） */
const TOC_KEY = 'tn_toc_fold';
/*
 * ★目次は、はじめから たたんでおきます（ご指示・2026/11/16
 *     「目次とこのページを見てわかることは、デフォルトは折りたたんでください」）。
 *   いちど開けば、その端末は開いたままを覚えます（'0' が入ります）。
 */
function tocFolded(){
  try { return localStorage.getItem(TOC_KEY) !== '0'; } catch (e) { return true; }
}
/* ★目次そのものを隠したか（ご指示・2026/11/23「非表示ボタン
     （設定から、再び出せるようにする）も追加してください」）。
   出し直すところは ≡ の中にあります。 */
const TOC_HIDE = 'tn_toc_hide';
function tocHidden(){
  try { return localStorage.getItem(TOC_HIDE) === '1'; } catch (e) { return false; }
}
/* 右上の目次は、上の行のすぐ下に置きます（行の高さは変わるので、そのつど測ります） */
function tocTop_(){
  const n = document.getElementById('toc');
  if (!n) return;
  /* ★目次は、画面の右下（下の帯のすぐ上）に置きます
       （ご指摘・2026/11/24「右上の目次がメニューと被って押しづらいです」）。
     右上は、上の帯の ≡ と【?】がある所です。そこへ重ねると、
     どちらを押したのか分からなくなります。
     右下なら、片手の親指が 一番 届く所でもあります。 */
  /* ★下の帯は やめました（ご指示・2026/11/24）。
       画面の下から少し浮かせるだけにします。 */
  try {
    n.style.top = 'auto';
    n.style.bottom = '18px';
  } catch (e) {}
}
let foldSet = (function (){
  try { return JSON.parse(localStorage.getItem(FOLD_KEY) || '[]') || []; }
  catch (e) { return []; }
})();
function foldSave(){
  try { localStorage.setItem(FOLD_KEY, JSON.stringify(foldSet.slice(0, 80))); } catch (e) {}
}
/** 見出しの字から、覚えておくための名前を作ります */
/*
 * 見出しの字だけを取り出します。
 * ★あとから足した【説明】と ▼ は、入れません。
 *   入れてしまうと、2回目から名前が変わって、
 *   たたんだ覚えが外れ、目次にも「…説明」と出ます。
 */
function headText(h){
  let out = '';
  [].forEach.call((h && h.childNodes) || [], function (n){
    if (n.nodeType === 1 && n.classList &&
        (n.classList.contains('fmark') || n.classList.contains('hhelp'))) return;
    out += (n.textContent || '');
  });
  return out;
}
function foldKey(h){ return headText(h).replace(/[▼▲\s]/g, '').slice(0, 24); }

/* ================================================================
 *  見出しの右の【説明】（ご指示・2026/11/17）
 *    「計算して出しているものは 各見出しの右側
 *      （折りたたみの▼の左横くらいに）説明 というタブをつけて、
 *      タップしたらポップアップで 詳細の計算方法を記載してください」
 *
 *  ★中身は、実際のコードと突き合わせて書いています。
 *    ここと計算が食い違うと、説明のほうが嘘になります。
 *    計算を直したら、必ずここも直します。
 *  ★「不明」の扱いは、どこでも同じです。
 *    金額・待ちが「不明」の記録は、平均にも合計にも入れません。
 *    0円・0分として数えると、数字がまるごと嘘になります。
 * ================================================================ */
const CALC_UNK = '金額や待ちが「不明」の記録は、平均にも合計にも入れていません。' +
  '0円・0分として数えると、数字が実際より低く出てしまうためです。';
const CALC_MIN = '1つの乗り場で3件そろわないものは出していません。' +
  '1件は、たまたまの1本だからです。';

const CALC_HELP = {
  'これから並ぶと良い所':
    ['今夜の候補を翌7時まで調べ、並び始めの時間帯を表示します。乗務前は17時から調べます。',
     '自動では選択中の期間全体を使います。手動で期間を選ぶと、直近45日と前年同月の実績を優先します。該当がなければ、選択中の期間全体を使います。',
     '並び始めは乗車時刻から待ち時間を引いて求めます。運賃と並び始めが分かる乗車が、同じ乗り場・時間帯に3件以上ある場合に表示します。',
     '時刻の目安は、同じ乗車を対象に並び始めと乗車の時刻をそれぞれ集計した中央値です。表示した営業日数と最終日は、その乗り場の運賃が分かる乗車の実績です。',
     '運賃中央値は運賃を安い順に並べた中央の値です。待ち時間の中央値には、乗せずに離脱した記録も含みます。'],
  'いまの時間帯に強い乗り場':
    ['数えているもの … 並び始めがいまの前後1時間の記録です。待ち不明のときは乗車時刻を使います。',
     '営業曜日は平日、金・祝前日、土曜、日・祝日の4区分です。',
     '同じ曜日で足りないときは前後2時間、それでも足りないときは',
     '曜日を問わずに広げます。広げたときは、表の下に書いています。',
     '1本の平均 … 金額の分かっている記録の合計 ÷ その本数です。',
     '待ち … 待ち時間が分かる記録（離脱を含む）の中央値です。',
     '並び … 1本の平均が高い順です。',
     CALC_MIN, CALC_UNK],
  '時間帯ごとの狙い目（夜ぜんたい）':
    ['16時台から翌5時台まで、1時間ずつ見ています。',
     'その時間に一番 強かった乗り場を1つだけ出しています。',
     '数え方は「いまの時間帯に強い乗り場」と同じです。',
     CALC_MIN, CALC_UNK],
  '新しく人が集まり出した乗り場':
    ['この60日のうちに、はじめて記録がついた乗り場です。',
     'それより前に1件でもあれば、新しいとは見ません。',
     CALC_MIN],
  '乗り場別の過去実績':
    ['選んだ乗り場に並び始めた時間帯で集計。待ち不明は乗車時刻を使います。',
     '乗り場ごとでは件数が少ないので、前後1時間をふくめて数えます。',
     'ロング率 … ロング（¥10,000以上）の本数 ÷ 金額の分かった本数。',
     '平均 … 金額の分かっている記録の平均です。',
     '並び … 時刻の順です。強い順ではありません。',
     '一番よい時間 … ロング率の高い順、同じなら1本の平均運賃が高いほう。',
     CALC_MIN, CALC_UNK],
  'ロングが出やすい所と時間':
    ['ワンメーター … ¥999以下　ショート … ¥1,000〜4,999',
     'ミドル … ¥5,000〜9,999　ロング … ¥10,000〜19,999　超ロング … ¥20,000以上',
     'ロング率 … ¥10,000以上（ロング＋超ロング）の割合です。',
     '割合 … それぞれの本数 ÷ 金額の分かった本数です。',
     CALC_MIN, CALC_UNK],
  'ロングが出やすい時間帯':
    ['出発の時刻で、1時間ずつに分けています（前後は広げていません）。',
     '棒の高さは、その時間のショート・ミドル・ロングの割合です。',
     '下の数字は、その時間の件数です。',
     CALC_MIN, CALC_UNK],
  '時間帯別乗り場ランキング':
    ['その時間に、ロングが出やすかった乗り場の上位3か所です。',
     '乗り場ごとでは件数が少ないので、前後1時間をふくめて数えます。',
     '何時から何時までの記録かは、それぞれの行の下に書いています。',
     CALC_MIN, CALC_UNK],
  'エリア別のロング割合':
    ['北・南・他のまとまりごとに、割合を出しています。',
     '合計は、エリア内の全記録を集計した値です。',
     CALC_MIN, CALC_UNK],
  '前の期間と比べる':
    ['給与月を選んだ場合は前の給与月、日付を指定した場合は直前の同じ日数と比較します。',
     '売上の合計 … 金額の分かっている記録の合計です。',
     '1日当たり … 合計 ÷ 記録のある日数です。',
     '　（記録のある日だけを数えます。走っていない日は入れません）',
     '1本の平均 … 合計 ÷ 金額の判明した件数です。',
     '記録の数 … 金額が「不明」のものもふくめた、記録そのものの数です。',
     CALC_UNK],
  '1本のあと、次に拾えた乗り場':
    ['同じ人の、同じ夜の記録を、時刻の順に並べて見ています。',
     'ある乗り場で乗せた すぐあとに、次に乗せた乗り場を数えています。',
     '夜をまたぐもの（朝6時より後）は、つなげていません。',
     CALC_MIN],
  'くり返しの印がある乗車':
    ['同じ乗り場・同じ曜日・同じ時間帯に、2回以上あったものです。',
     '間かくがそろっているときだけ「次は〇／〇ごろ」と添えています。',
     'くり返すとは限りません。言い切ってはいません。'],
  '乗り場の地図':
    ['場所の分かっている乗り場にだけ、ピンを立てています。',
     'ピンは、乗り場のあるあたりを指しています。',
     '丸の中の数は件数、色は運賃帯の内訳です。近いピンは一つにまとめています。',
     'ピンを押すと、乗り場別に明細が表示されます。',
     '場所の分からない乗り場は、地図の下に名前を並べています。',
     CALC_UNK],
  '過去の記録':
    ['期間は画面上部で変更できます。「自動」は16日〜月末は前月分、1〜15日は当月分と過去年の同じ締め月（各月15日締め）が対象です。',
     '合計 … 金額の分かっている記録の合計です。',
     '1日当たりの数ではありません。',
     CALC_UNK]
};

/* 見出しの字から、説明をさがします。グラフは題が変わるので、頭の字で見ます */
function calcHelp(k){
  if (CALC_HELP[k]) return CALC_HELP[k];
  if (k.indexOf('表グラフ') === 0)
    return ['乗り場ごとに、時間帯別の件数を並べた表です。',
            '数えているのは、絞り込みに合う記録だけです。',
            '並び … エリア → 中分類 → 件数の多い順です。',
            CALC_UNK];
  if (k.indexOf('横棒グラフ') === 0 || k.indexOf('棒グラフ') === 0)
    return ['1つの夜を1本にして、乗せた時刻を横に並べたものです。',
            '重なりの帯は、その時刻に何件そろっていたかの濃さです。',
            CALC_UNK];
  if (k.indexOf('線グラフ') === 0)
    return ['横は乗せた時刻（25＝翌1時）、縦は金額です。',
            '色は、人ごとに分けています。1つの点が1件です。',
            '金額が「不明」の記録は、点を打っていません。'];
  return null;
}

/** 【説明】の箱を出します */
/* ================================================================
 *  📱 みんなの記録は、この画面が自分で描きます（ご指示・2026/11/30）
 *
 *  ★前は、別の紙（Googleスクリプトのページ）を 窓の中にはめこんで
 *    いました。あちらは Google のログインが要るので、窓の中には出ず、
 *    白いままになることがありました。
 *  ★いまは paneMina が、台帳の記録から その場で描きます。
 *    行き来も、ログインも要りません。
 * ================================================================ */

function calcPopup(title, lines, suffix){
  const box = document.createElement('div');
  box.className = 'modal';
  box.innerHTML = '<div class="modalbox"><h2>' + esc(title) +
    (suffix == null ? '　の数え方' : esc(suffix)) + '</h2>' +
    '<div class="modalbody">' +
    lines.map(function (x){ return '<p class="note">' + esc(x) + '</p>'; }).join('') +
    '</div><div class="modalfoot">' +
    '<button class="btn" id="calcClose">閉じる</button></div></div>';
  document.body.appendChild(box);
  try { document.body.classList.add('modalon'); } catch (e) {}
  const close = function (){
    box.remove();
    try { document.body.classList.remove('modalon'); } catch (e) {}
  };
  box.querySelector('#calcClose').addEventListener('click', close);
  box.addEventListener('click', function (e){ if (e.target === box) close(); });
}

function foldWire(scope = document){
  scope.querySelectorAll('#panesTop .card > h2, #ktop > h2, #panes .card > h2')
    .forEach(function (h){
      const card = h.parentElement;
      if (!card) return;
      const k = foldKey(h);
      /* ★計算して出しているものには、▼ の左に【説明】を付けます
           （ご指示・2026/11/17）。押すと、数え方の箱が出ます。 */
      const help = calcHelp(k);
      if (help && !h.querySelector('.hhelp')) {
        const hb = document.createElement('button');
        hb.className = 'hhelp'; hb.type = 'button'; hb.textContent = '説明';
        hb.onclick = function (e){
          e.stopPropagation();                /* 見出しのたたみ込みは動かしません */
          calcPopup(k, help);
        };
        h.appendChild(hb);
      }
      if (!h.querySelector('.fmark')) {
        const i = document.createElement('button');
        i.type = 'button'; i.className = 'fmark'; i.textContent = '▼';
        i.setAttribute('aria-label', headText(h) + 'の開閉');
        h.appendChild(i);
      }
      /*
       * ★「このページを見てわかること」は、はじめから たたんでおきます
       *   （ご指示・2026/11/16
       *     「目次とこのページを見てわかることは、デフォルトは折りたたんでください」）。
       *   いちど開けば、その端末は開いたままを覚えます
       *   （開いた印を FOLD_OPEN に入れます）。
       */
      /* ★はじめから たたんでおく欄（ご指示・2026/12/08）。
           名前で決めるほかに、作った側が を付けても たたみます
           （トロフィーのまとまりのように、名前が増えていくもののため）。 */
      const shut = (FOLD_SHUT.indexOf(k) !== -1) || card.dataset.shut === '1';
      const def = shut && foldOpen.indexOf(k) === -1;
      card.classList.toggle('fold', def || foldSet.indexOf(k) !== -1);
      const toggle = h.querySelector('.fmark');
      toggle.setAttribute('aria-expanded', String(!card.classList.contains('fold')));
      h.style.cursor = 'pointer';
      h.onclick = function (event) {
        const action = event.target.closest('a, button, input, select, label');
        if (action && action !== toggle) return;
        const on = !card.classList.contains('fold');
        card.classList.toggle('fold', on);
        toggle.setAttribute('aria-expanded', String(!on));
        const i2 = foldSet.indexOf(k);
        if (on && i2 === -1) foldSet.push(k);
        if (!on && i2 !== -1) foldSet.splice(i2, 1);
        /* はじめから たたんである欄は、開いたことも覚えます */
        if (shut) {
          const i3 = foldOpen.indexOf(k);
          if (!on && i3 === -1) foldOpen.push(k);
          if (on && i3 !== -1) foldOpen.splice(i3, 1);
          try { localStorage.setItem(FOLD_OPEN_KEY, JSON.stringify(foldOpen)); } catch (e) {}
        }
        foldSave();
      };
    });
}

/* ------------------------------------------------------------
 *  目次（ご指示・2026/11/13）
 *    「全てのページの各見出しの目次を付けて、
 *      目次から、すぐにページへスクロールできるようにしてください」
 *
 *  ★その画面に出ている見出しを、そのまま並べます。
 *    押すと、その見出しまで すっと動きます。
 *    一番上の行（貼り付いている行）のぶんだけ、下げて止めます。
 * ---------------------------------------------------------- */
function tocBuild(){
  const old = document.getElementById('toc');
  if (old) old.remove();
  /* ★隠している場所の見出しは、目次にも出しません（ご指摘・2026/11/13
       「過去の記録は記録ページのみで良いと言いましたよね？
         なんで他のページにも残ったままなのでしょうか」）。
       画面からは消えていましたが、目次にだけ名前が残っていました。 */
  const hs = [...document.querySelectorAll('#panesTop .card > h2, #ktop > h2, #panes .card > h2')]
    .filter(function (h) { return !h.closest('[hidden]'); });

  /* 見出しが1つしかない画面では、目次は出しません（かえって邪魔になります） */
  if (hs.length < 2) return;
  hs.forEach(function (h, i) { if (!h.id) h.id = 'sec' + i; });
  /* ★目次は、ページの中から外して、右上に貼り付けました
       （ご指示・2026/11/23「目次も除外してください」
         「ページを開いた時に 右上に目次の固定スクロールを出して
           ボタン操作 123／456／789 みたいな感じで、見出し名も追加して
           すぐ移動できる形にしてください」）。
     ページの中に置くと、どの画面でも同じ欄が上を占めて、
     肝心の中身が下へ押し下げられていました。 */
  if (tocHidden()) return;                 /* 「隠す」を押したときは、出しません */
  const nav = document.createElement('div');
  nav.className = 'tocfab' + (tocFolded() ? ' fold' : '');
  nav.id = 'toc';
  nav.innerHTML =
    '<button class="toch" id="tocH">目次<i class="fmark" aria-hidden="true">▼</i></button>' +
    '<div class="tocg">' + hs.map(function (h, i) {
      return '<button class="tocit" data-toc="' + h.id + '">' +
        '<em>' + (i + 1) + '</em>' +
        '<span>' + esc(headText(h).replace(/[▼▲]/g, '').trim()) + '</span></button>';
    }).join('') + '</div>' +
    '<div class="tocfoot">' +
      '<button class="mini" id="tocHide">隠す</button>' +
    '</div>';
  document.body.appendChild(nav);
  tocTop_();
  /* 目次そのものも、たたんでおけます（高さを食わないように） */
  const hd = nav.querySelector('#tocH');
  hd.setAttribute('aria-expanded', String(!nav.classList.contains('fold')));
  const fold = function (on){
    nav.classList.toggle('fold', on);
    hd.setAttribute('aria-expanded', String(!on));
    try { localStorage.setItem(TOC_KEY, on ? '1' : '0'); } catch (e) {}
  };
  if (hd) hd.onclick = function () { fold(!nav.classList.contains('fold')); };
  /* ★「隠す」を押すと、目次そのものが消えます。
       消しっぱなしにはしません。≡ の中から、いつでも出し直せます。 */
  const hb = nav.querySelector('#tocHide');
  if (hb) hb.onclick = function (e){
    e.stopPropagation();
    try { localStorage.setItem(TOC_HIDE, '1'); } catch (er) {}
    nav.remove();
  };
  nav.querySelectorAll('[data-toc]').forEach(function (b) {
    b.onclick = function () {
      const el = document.getElementById(b.dataset.toc);
      if (!el) return;
      fold(true);
      /* 閉じてある区切りは、開いてから動きます（押しても何も見えないと困るため） */
      const card = el.parentElement;
      if (card && card.classList.contains('fold')) el.click();
      const hdr = document.querySelector('header');
      const off = (hdr ? hdr.getBoundingClientRect().height : 0) + 8;
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - off,
                        behavior: 'smooth' });
    };
  });
}

/* ------------------------------------------------------------
 *  一番上の灰色のブロックを、しまったり 広げたりする
 *
 *  ★まーく様のご指示（2026/11/13）
 *    「この灰背景全てをしまったり、広げたりしたい」
 *    「固定スクロールとドッキングさせる形
 *      （スクロール後も、タップすると、下が開く）」
 *    「▼か、なにかわかりませんが 押すと下に開くとわかりやすい作りに」
 *    「1番初めは、開いたままの状態で」
 *    「下にスクロールすると自動で閉じる形にしてください」
 *
 *  ★貼り付く行の中に入れてあるので、下まで進んでも
 *    ▼を押せば その場で開きます。
 *  ★自動で閉じるのは、1回だけ。行ったり来たりすると、画面がガタつくためです。
 * ---------------------------------------------------------- */
/* ================================================================
 *  ▼ を押したときの行き先（5列2段）。ご指示・2026/11/17
 *    下へスクロールしても、ここからどのページへでも行けます。
 *  ★中身は、ページの中のメニュー（#tabs）から作ります。
 *    元を1つにしておかないと、増やすたびに2か所 直すことになり、
 *    いつか片方が古いまま残ります。
 *  ★id は写しません。同じ id が2つあると、赤い丸の出し入れが
 *    どちらか片方にしか効かなくなります。
 * ================================================================ */
function htabsFill(){
  const src = document.getElementById('tabs');
  const box = document.getElementById('htabs');
  /* ★ページの行き先は、画面の下の帯ひとつにしました（ご指示・2026/11/24）。
       上の帯に同じ一覧を持たせると、同じものが2つ出ます。 */
  if (!src || !box) return;
  box.innerHTML = [...src.querySelectorAll('[data-t]')].map(function (b){
    const nm = (b.querySelector('b') || {}).textContent || (b.textContent || '').trim();
    const sb = (b.querySelector('i') || {}).textContent || '';
    const dt = b.querySelector('.dot');
    const nd = (dt && !dt.hidden) ? '<span class="dot"></span>' : '';
    return '<button data-t="' + esc(b.dataset.t) + '" aria-selected="' +
      (b.dataset.t === tab ? 'true' : 'false') + '">' +
      '<b>' + nd + esc(nm) + '</b><i>' + esc(sb) + '</i></button>';
  }).join('');
}

/* ================================================================
 *  ページの中のメニューが見えている間は、▼のメニューを出しません
 *    （ご指示・2026/11/23「ページ上に見えてる時は、
 *      ▼のメニューは写さないように工夫してください」）
 *
 *  ★境目で ちらつかないように、出す線と消す線を16pxずらしてあります。
 *    ちょうど境目で指を止めても、同じ所で何度も入れ替わりません。
 *  ★上の行の高さが変わっても、この見分けは ずれません。
 *    ▼のメニューをしまうと、下の中身も同じだけ上がるので、
 *    「ます目の下 − 上の行の下」の差は変わらないためです。
 * ================================================================ */
/*
 * 題の2行（TAXI と NOTE）の幅をそろえます（ご指摘・2026/11/23）。
 *  ★「TAXI」は I が細いぶん短く、右だけ空いて見えていました。
 *  ★字の形は機種で変わるので、決め打ちにせず、そのつど測ります。
 *  ★字間は最後の字のうしろにも付くので、同じだけ右へ戻します。
 */
/*
 * ★「← 横にスクロールできます」は、**ほんとうに動くときだけ**出します
 *   （ご指示・2026/12/04「横スクロールしなければいけない形にするのは
 *     極力やめてください」／2026/11/24 の決まりも同じ）。
 *   表は、記録の多さで幅が変わるので、組み立てるときには分かりません。
 *   画面ができてから測って、収まっていれば その1行を消します。
 */
function snoteFit_(){
  if (typeof document === 'undefined') return;
  document.querySelectorAll('#wrap .snote').forEach(function (n){
    try {
      /* すぐ下の、横に動く入れものを探します */
      let box = n.nextElementSibling;
      if (box && !box.classList.contains('scroll')) box = box.querySelector('.scroll');
      if (!box) return;
      n.hidden = (box.scrollWidth <= box.clientWidth + 2);
    } catch (e) {}
  });
}

/* ★ページの中のメニューは、画面の下の帯に移りました（ご指示・2026/11/24）。
     いつも見えているので、「見えているか」を見張る必要がなくなりました。
     印だけは外しておきます（前の形の名残で、字が消えないように）。 */
function hdrDupe_(){
  try { document.body.classList.remove('tabson'); } catch (e) {}
}
let hdrTick_ = false;
function hdrDupeWire_(){
  if (typeof window === 'undefined' || !window.addEventListener) return;
  const run = function (){
    if (hdrTick_) return;
    hdrTick_ = true;
    requestAnimationFrame(function (){
      hdrTick_ = false; hdrDupe_();
      try { tocTop_(); } catch (e) {}
    });
  };
  window.addEventListener('scroll', run, { passive: true });
  window.addEventListener('resize', run, { passive: true });
  hdrDupe_();
}

/* ★版（v1.0）は、ページの一番下の © の下へ移しました（ご指示・2026/11/24）。
     上にあった「版とひとこと」の帯そのものが無くなったので、
     たたむ係は要らなくなりました。呼び出し元が残っていても
     落ちないように、名前だけ置いておきます。 */
function hverSet_(){}
function hverWire_(){}

/* ================================================================
 *  上の帯と、下の帯の たたみ・広げ（ご指示・2026/11/24）
 *    「固定の上メニュー、下メニューは折りたたみや展開ができるように」
 *
 *  ★たたんでも、つまみだけは必ず残します。
 *    残さないと、二度と広げられません。
 *  ★たたんだかどうかは覚えておきます（毎回たたみ直させないため）。
 * ================================================================ */
/* ================================================================
 *  上の帯（ご指示・2026/11/24）
 *    「スクロール時に、ロゴが消えたら、上がメニューに切り替わる」
 *
 *  ★1段目（題と時計）は、下へ進むと消えます。
 *    メニューは いつでも画面の上に残るので、
 *    どこを見ていても 1回 押せば移れます。
 * ================================================================ */
/** 帯の高さぶん、中身をずらし直します */
function barPad_(){
  try {
    const hd = document.getElementById('hdr');
    const th = hd ? Math.round(hd.getBoundingClientRect().height) : 94;
    document.documentElement.style.setProperty('--topH', th + 'px');
  } catch (e) {}
}

/** 下へ進んだかどうか（題の行を消すか） */
let scOn_ = false;
/*
 * 上に戻るボタン（ご指示・2026/12/08）。
 *  ★目次（右下）と重ねません。目次の高さを**測って**、その上に置きます。
 *    決め打ちにすると、目次をたたんだ・隠したときに ずれます。
 *  ★下へ進んだときだけ出します（一番上では要りません）。
 */
function topFab_(){
  try {
    const b = document.getElementById('topFab');
    if (!b) return;
    /* ★貼り付けたもの（position:fixed）は offsetParent が null になるので、
         それで「出ていない」と見なしてはいけません。
         高さそのものを測って、出ているかを決めます。 */
    const toc = document.querySelector('.tocfab');
    let h = 0;
    if (toc && !toc.hidden) {
      const tb = toc.getBoundingClientRect();
      if (tb.height > 1 && getComputedStyle(toc).display !== 'none') h = Math.round(tb.height) + 10;
    }
    document.documentElement.style.setProperty('--tocH', h + 'px');
    b.hidden = (window.scrollY || 0) < 400;
  } catch (e) {}
}
function scWatch_(){
  try { topFab_(); } catch (e) {}
  /* ★下へ進んでも、題・時計・【?】は消しません（ご指示・2026/11/25
       「ロゴ、時間、？の部分も含めて、固定で出せるようにしてください」）。
     しるし（body.sc）だけは残します。見た目を変えたくなったときに、
     どこを直せばよいかが分かるようにするためです。 */
  try {
    const on = (window.scrollY || 0) > 48;
    if (on === scOn_) return;
    scOn_ = on;
    document.body.classList.toggle('sc', on);
    setTimeout(barPad_, 180);
  } catch (e) {}
}

/* ---- 日付・曜日・時刻・秒（ご指示・2026/11/24） ---- */
const CLK_W = ['日', '月', '火', '水', '木', '金', '土'];
function clockTick_(now = Date.now()){
  try {
    const el = document.getElementById('hclock');
    if (!el) return;
    const d = new Date(now + 9 * 3600000);
    const z = n => String(n).padStart(2, '0');
    const second = d.getUTCSeconds();
    const mm = z(d.getUTCMinutes()), ss = z(second);
    // 55〜59秒は秒の数字だけ。毎分00秒は分と秒の間のコロンも含める。
    const accent = digits => '<span class="clock-accent">' + digits + '</span>';
    const tail = second === 0 ? accent(mm + ':' + ss) :
      mm + ':' + (second >= 55 ? accent(ss) : ss);
    el.innerHTML = '<b>' + (d.getUTCMonth() + 1) + '/' + d.getUTCDate() +
      '(' + CLK_W[d.getUTCDay()] + ')</b><i>' + z(d.getUTCHours()) + ':' + tail + '</i>';
  } catch (e) {}
  /* ★絵の中の時刻も、秒まで動かします（ご指示・2026/12/04）。
       画面ぜんぶを描き直さず、字だけを書きかえます（軽いため）。 */
  try {
    const bc = document.getElementById('bnClock');
    if (bc) bc.textContent = bnClockTxt_();
  } catch (e) {}
  /* 場所が古くなっていたら、ここで読み直します（10分ごと） */
  try { if (typeof bnPosFresh_ === 'function') bnPosFresh_(); } catch (e) {}
}

function barWire_(){
  if (typeof window !== 'undefined' && window.addEventListener && !barWire_.done) {
    barWire_.done = true;
    foldLoad_();
    /* 背景（選んだもの・季節）を、開いたときに当てます */
    try { bgApply_(); } catch (e) {}
    window.addEventListener('scroll', scWatch_, { passive: true });
    window.addEventListener('resize', function (){
      barPad_();
      try { clockTick_(); } catch (e) {}
    }, { passive: true });
    // 起動時のミリ秒や復帰時の遅れを次の秒に持ち越さない。
    let clockTimer;
    function syncClock(){
      clearTimeout(clockTimer);
      const now = Date.now();
      clockTimer = setTimeout(syncClock, 1000 - now % 1000);
      clockTick_(now);
    }
    window.addEventListener('pageshow', syncClock);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncClock(); });
    syncClock();
  }
  scWatch_();
  barPad_();
  hdrDupeWire_();
}
/* 前の名前のままでも動くようにしておきます（呼び出し元を1か所にするため） */
function hsubWire(){ barWire_(); }

/* ★書きかけのまま閉じようとしたら、1度だけ確かめます（ご指示・2026/11/12）
     「なにか入力情報があるままの場合、更新したら、入力途中のため、
       情報が消えてしまうという、再確認のポップアップ表示」 */
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('beforeunload', function (e) {
    try {
      if (!formDirty()) return;
      e.preventDefault();
      e.returnValue = '入力の途中です。このまま閉じると、書きかけが消えることがあります。';
      return e.returnValue;
    } catch (err) {}
  });
}

function wire(){
  /* ★ふきだしが無くなっているのに、印だけ残ると
       固定ボタンが二度と出なくなります。毎回そろえ直します。 */
  try {
    document.body.classList.toggle('modalon', !!document.querySelector('.modal'));
  } catch (e) {}
  fabWire();
  /* 「乗り場別 オススメ時間帯」の乗り場選び */
  const bps = document.getElementById('bestPlaceSel');
  if (bps) bps.onchange = function () { bestPlace = bps.value; render(); };
  /* ★時間帯の棒を押すと、まず 詳しい中身が出ます（ご指示・2026/12/08）。
       「その時間だけで並べる」は、その箱の中のボタンです。 */
  document.querySelectorAll('[data-hr]').forEach(function (b) {
    b.onclick = function () {
      const v = b.dataset.hr;
      /* 【全時間に戻す】の札は、そのまま絞り込みを外します */
      if (v === '') { hourPick = ''; render(); window.scrollTo(0, 0); return; }
      hourPop_(+v);
    };
  });
  /* 天気の細かさ（15分／1時間／今日明日／2週間） */
  document.querySelectorAll('[data-wxsp]').forEach(function (b) {
    b.onclick = function () { wxSpan = b.dataset.wxsp; render(); };
  });
  /* 雨雲レーダーの地図は、その画面にいるときだけ組み立てます */
  if (tab === 'hot') radarBoot(); else radarStop();
  /* ピンの地図も、その画面にいるときだけ組み立てます */
  if (tab === 'map') mapBoot(); else mapStop();
  nippoWireLoad();
  const dateInput = document.getElementById('f_date');
  if (dateInput){
    dateInput.addEventListener('change', function (){
      form.date = dateInput.value;
      refreshShiftFare_();
    });
    refreshShiftFare_();
  }
  const dep = $('#f_dep');
  const upd = () => {
    const d = parseT(dep ? dep.value : '');
    if ($('#depHint')) $('#depHint').textContent = d !== null ? fmtT(d) + ' に出発' : (dep && dep.value ? '読めない時刻' : '');
    const w = +(($('#f_wait')||{}).value) || 0, r = 0, f = +(($('#f_fare')||{}).value) || 0;
    /* ★「時間単価」の案内はやめました（ご指示・2026/11/13）。
         1本を1時間に伸ばした数で、現実と合わないためです。 */
  };
  ['f_dep','f_wait','f_fare'].forEach(id => { const e = document.getElementById(id); if (e) e.addEventListener('input', upd); });
  /* ★乗り場の名前から手を離したところで、似た名前がないかを見ます
       （ご指示・2026/11/12）。打っている途中で聞くと、うるさいだけです。 */
  /* 発車時間の、時と分のタグ（ご指示・2026/11/12） */
  document.querySelectorAll('[data-dh]').forEach(function (b) {
    b.onclick = function () { grab(); form.dep = depSet(form.dep, b.dataset.dh, null); render(); };
  });
  document.querySelectorAll('[data-dm]').forEach(function (b) {
    b.onclick = function () { grab(); form.dep = depSet(form.dep, null, b.dataset.dm); render(); };
  });
  wireRideDraft_();
  upd();

  document.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    grab();
    const fld = b.dataset.set, val = b.dataset.val;
    /* ★「行先：」のように「：」で終わるタグは“書き出し”です。
         入れ替えるのではなく、前に付けて、続きを打てるようにします。 */
    if (/：$/.test(val)) {
      const now = String(form[fld] || '');
      form[fld] = now.indexOf(val) === 0 ? now : (val + now);
      render();
      const el = $('#f_' + fld);
      if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
      return;
    }
    form[fld] = val;
    render();
  });
  document.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { scOpt[b.dataset.opt] = !scOpt[b.dataset.opt]; render(); });
  /* ★折線グラフで、乗り場を自分で選ぶ（ご指示・2026/11/13） */
  /* 地図の 時間帯と金額の選び */
  document.querySelectorAll('[data-mh]').forEach(function (b) {
    b.onclick = function () { mapHour = b.dataset.mh; mapStop(); render(); };
  });
  document.querySelectorAll('[data-mf]').forEach(function (b) {
    b.onclick = function () { mapMin = +b.dataset.mf; mapStop(); render(); };
  });
  /* ★選ぶものは プルダウンにしました（ご指示・2026/11/23） */
  document.querySelectorAll('[data-mhsel]').forEach(function (b) {
    b.onchange = function () { mapHour = b.value; mapStop(); render(); };
  });
  document.querySelectorAll('[data-mfsel]').forEach(function (b) {
    b.onchange = function () { mapMin = +b.value; mapStop(); render(); };
  });
  /* グラフの形の選び（表／横棒／折線）。1ページにまとめたので、ここで切り替えます */
  if ($('#spotBtn')) $('#spotBtn').onchange = function (){
    spotSet(this.checked);
    const legend = $('#mapLandmarkLegend');
    if (legend) legend.hidden = !spotOn;
    if (pinMap && pinMap._landmarks) {
      if (spotOn) pinMap.addLayer(pinMap._landmarks);
      else pinMap.removeLayer(pinMap._landmarks);
    }
  };
  document.querySelectorAll('[data-gk]').forEach(function (b) {
    b.onclick = function () { gKindSet(b.dataset.gk); render(); };
  });
  /* ★選んだ写真を、すぐ控えます。
       画面が作り直されても、選んだものが消えないようにするためです。 */
  /* ★表の見出しを押すと、その欄で並べ直します（ご指示・2026/11/16） */
  document.querySelectorAll('[data-sort]').forEach(function (b){
    b.onclick = function (){ tblSortSet(b.dataset.sort); render(); };
  });
  if ($('#tblFilBtn')) $('#tblFilBtn').onclick = function (){
    tblFilOpen = !tblFilOpen; render();
  };
  if ($('#tblFilClr')) $('#tblFilClr').onclick = function (){
    tblFil = {};
    try { localStorage.setItem(TBL_FIL_KEY, '{}'); } catch (e) {}
    render();
  };
  if ($('#tblSortNew')) $('#tblSortNew').onclick = function (){
    tblSort = { k: 'made', d: -1 };
    try { localStorage.setItem(TBL_SORT_KEY, JSON.stringify(tblSort)); } catch (e) {}
    render();
  };
  /* ★絞り込みの欄。打つたびに作り直すと字が消えるので、
       打ち終わり（change）と、間を置いてから（input）動かします。 */
  document.querySelectorAll('[data-fil]').forEach(function (el){
    el.oninput = function (){
      clearTimeout(el._t);
      el._t = setTimeout(function (){
        const k = el.dataset.fil, v = el.value;
        tblFilSet(k, v);
        render();
        /* 作り直したあとも、打っていた欄にカーソルを戻します */
        const again = document.querySelector('[data-fil="' + k + '"]');
        if (again) { try { again.focus();
          again.setSelectionRange(again.value.length, again.value.length); } catch (e) {} }
      }, 450);
    };
  });
  if ($('#nipFile')) $('#nipFile').onchange = function (){
    nippoFiles = [...(this.files || [])];
    render();
  };
  if ($('#nipClear')) $('#nipClear').onclick = function (){
    nippoFiles = [];
    const el = $('#nipFile'); if (el) { try { el.value = ''; } catch (e) {} }
    render();
  };
  if ($('#nipSend')) $('#nipSend').onclick = function (){
    /* 控えが空でも、選んだ直後なら input から拾えます（取りこぼしを防ぎます） */
    const el = $('#nipFile');
    const L = nippoFiles.length ? nippoFiles : [...((el && el.files) || [])];
    /* ★営業日は写真から読みます。読めなかったときの受け皿として、
         置いた日だけを渡します（画面ではえらばせません）。 */
    nippoSend(L, today());
  };
  document.querySelectorAll('[data-nip]').forEach(function (b) {
    b.onchange = function (){
      nippoPick[b.dataset.nip] = b.checked;
      const card = b.closest('.card');
      const add = card.querySelector('[data-nipadd]');
      if (!add) return;
      const count = card.querySelectorAll('[data-nip]:checked').length;
      add.disabled = !count || !!nippoBusy;
      add.textContent = count ? '選んだ' + count + '件を記録に追加' : '行を選んで記録に追加';
    };
  });
  document.querySelectorAll('[data-nipadd]').forEach(function (b) {
    b.onclick = function (){ nippoAdd(b.dataset.nipadd); };
  });
  document.querySelectorAll('[data-tk]').forEach(function (b) {
    b.onclick = function () { tokKindSet(b.dataset.tk); render(); };
  });
  /* 【みんなの記録】の中の3つ（ご指示・2026/11/30） */
  document.querySelectorAll('[data-mk]').forEach(function (b) {
    b.onclick = function () { minaKindSet(b.dataset.mk); render(); };
  });
  document.querySelectorAll('[data-scp]').forEach(function (b) {
    b.onclick = function () {
      const p = b.dataset.scp, i = scPicks.indexOf(p);
      if (i === -1) scPicks.push(p); else scPicks.splice(i, 1);
      scPicksSave(); render();
    };
  });
  document.querySelectorAll('[data-scp-clear]').forEach(function (b) {
    b.onclick = function () { scPicks = []; scPicksSave(); render(); };
  });
  document.querySelectorAll('[data-mine]').forEach(b => b.onclick = () => {
    grab(); onlyMine = b.dataset.mine === '1'; filtSave(); render(); });
  /*
   * ★絞り込みは、ぜんぶプルダウンになりました（ご指示・2026/11/17）。
   *   選んだ瞬間に、画面ぜんたいが そのぶんだけになります。
   * ★エリアを選んだら、中分類と乗り場の指定は外します。
   *   どちらも効かせると、どちらで絞ったのか分からなくなるためです。
   */
  document.querySelectorAll('[data-fs]').forEach(function (el) {
    el.onchange = function () {
      grab();
      const k = el.dataset.fs, v = String(el.value || '');
      if (k === 'mine') onlyMine = (v === '1');
      if (k === 'day')  onlyDay  = v;
      if (k === 'cat')  { onlyCat = v; onlyPlace = ''; }
      if (k === 'big')  { onlyBig = v; onlyCat = ''; onlyPlace = ''; }
      /* ★取り方と特定（ご指摘・2026/12/08）。【特定】のページのかわりです */
      if (k === 'way')  onlyWay = v;
      if (k === 'sp')   onlySp  = v;
      filtSave(); render();
      document.querySelector('[data-fs="' + k + '"]')?.focus({preventScroll:true});
    };
  });
  /*
   * ★しぼり込み（乗り場・期間）。ご指示・2026/11/12
   *   選んだら、その場で画面ぜんぶが そのぶんだけになります。
   */
  document.querySelectorAll('[data-filt]').forEach(function (el) {
    el.onchange = function () {
      grab();
      const k = el.dataset.filt, v = el.value;
      if (k === 'place')  onlyPlace = v;
      if (k === 'period') {
        period.mode = v;
        if (v === 'free' && !period.from && !period.to) {
          /* はじめて「自分で決める」を選んだときは、今期を入れておきます。
             空のままだと、何も絞られず「ぜんぶ」と同じに見えてしまいます。 */
          const c = cycleOf(0); period.from = c.from; period.to = c.to;
        }
      }
      if (k === 'from') period.from = v;
      if (k === 'to')   period.to   = v;
      filtSave(); render();
      document.querySelector('[data-filt="' + k + '"]')?.focus({preventScroll:true});
    };
  });
  ['ktPlace', 'ktPlace2'].forEach(function (id) {
    const kpl = document.getElementById(id);
    if (kpl) kpl.onchange = function () {
      grab();
      const v = String(kpl.value || '');
      if (v.indexOf(BIGSEL) === 0) {
        /* 「北エリア」などを選んだとき */
        onlyBig = v.slice(1); onlyPlace = ''; onlyCat = '';
      } else {
        onlyPlace = v; onlyBig = ''; onlyCat = '';
      }
      filtSave(); render(); };
  });
  /* ★大カテゴリーを押したら、乗り場の指定は外します。
       どちらも効かせると、どちらで絞ったのか分からなくなります。 */
  document.querySelectorAll('[data-cat]').forEach(function (b) {
    b.onclick = function () { grab(); onlyCat = b.dataset.cat; onlyPlace = ''; filtSave(); render(); };
  });
  /* 大カテゴリーを押したら、中カテゴリーと乗り場の指定は外します */
  document.querySelectorAll('[data-big]').forEach(function (b) {
    b.onclick = function () { grab(); onlyBig = b.dataset.big; onlyCat = ''; onlyPlace = ''; filtSave(); render(); };
  });
  document.querySelectorAll('[data-day]').forEach(function (b) {
    b.onclick = function () { grab(); onlyDay = b.dataset.day; filtSave(); render(); };
  });
  /* ★乗り場を、字で探せるようにします（ご指示・2026/11/13）
       「乗り場の選択は、プルダウン以外に検索で。
         検索の該当文字が含んでいたら、候補を表示する形にしてください」
     ★画面ぜんたいを作り直すと、打っている途中で指が離れてしまうので、
       候補の欄だけを書きかえます。 */
  document.querySelectorAll('[data-find]').forEach(function (inp) {
    const box = document.getElementById(inp.dataset.find);
    if (!box) return;
    const show = function () {
      const q = pkey(inp.value);
      if (!q) { box.innerHTML = ''; return; }
      const names = [...new Set(records.map(r => r.place).filter(Boolean))];
      const hit = names.filter(n => pkey(n).indexOf(q) !== -1)
        .map(n => ({ n: n, c: records.filter(r => r.place === n).length }))
        .sort((a, b) => b.c - a.c || (a.n < b.n ? -1 : 1))
        .slice(0, 10);
      box.innerHTML = hit.length
        ? hit.map(o => '<button class="chip" data-fp="' + esc(o.n) + '">' +
            esc(o.n) + '<span class="cnt">' + o.c + '</span></button>').join('')
        : '<span class="note">見つかりません</span>';
      box.querySelectorAll('[data-fp]').forEach(function (b) {
        b.onclick = function () {
          grab();
          onlyPlace = b.dataset.fp; onlyBig = ''; onlyCat = '';
          filtSave(); render();
        };
      });
    };
    inp.addEventListener('input', show);
  });
  /* ★「乗り場別 オススメ時間帯」の字で探す欄（ご指示・2026/11/13） */
  document.querySelectorAll('[data-pick]').forEach(function (inp) {
    const box = document.getElementById(inp.dataset.pick);
    if (!box) return;
    inp.addEventListener('input', function () {
      const q = pkey(inp.value);
      if (!q) { box.innerHTML = ''; return; }
      const names = [...new Set(records.map(r => r.place).filter(Boolean))];
      const hit = names.filter(n => pkey(n).indexOf(q) !== -1)
        .map(n => ({ n: n, c: records.filter(r => r.place === n).length }))
        .sort((a, b) => b.c - a.c).slice(0, 10);
      box.innerHTML = hit.length
        ? hit.map(o => '<button class="chip" data-bp="' + esc(o.n) + '">' +
            esc(o.n) + '<span class="cnt">' + o.c + '</span></button>').join('')
        : '<span class="note">見つかりません</span>';
      box.querySelectorAll('[data-bp]').forEach(function (b) {
        b.onclick = function () { bestPlace = b.dataset.bp; render(); };
      });
    });
  });
  /* ★「乗り場を選ぶ」のタグを、字でしぼります（ご指示・2026/11/13）。
       画面を作り直すと打っている途中で指が離れるので、
       タグを隠したり出したりするだけにします。 */
  /*
   * ★探す欄は、プルダウンの中身をしぼります（ご指示・2026/11/17）。
   *   タグを隠していたころと同じ考え方です。打った字が入っている
   *   乗り場だけが、プルダウンに残ります。
   *   ★いま選んでいるものは、字に合わなくても残します
   *     （消えると、何でしぼっているのか分からなくなるため）。
   */
  document.querySelectorAll('[data-filt-sel]').forEach(function (inp) {
    const sel = document.getElementById(inp.dataset.filtSel);
    if (!sel) return;
    inp.addEventListener('input', function () {
      const q = pkey(inp.value);
      [...sel.options].forEach(function (o) {
        if (!o.value) return;                       /* 「すべて」は いつも出す */
        const nm = String(o.textContent || '').replace(/（\d+件）$/, '');
        o.hidden = !!q && !o.selected && pkey(nm).indexOf(q) === -1;
      });
    });
  });
  const scs = document.getElementById('scpSel');
  if (scs) scs.onchange = function () {
    grab();
    const v = String(scs.value || '');
    scPicks = v ? [v] : [];
    scPicksSave(); render();
  };
  document.querySelectorAll('[data-filt-chip]').forEach(function (inp) {
    const box = document.getElementById(inp.dataset.filtChip);
    if (!box) return;
    inp.addEventListener('input', function () {
      const q = pkey(inp.value);
      box.querySelectorAll('.chip').forEach(function (b) {
        if (b.classList.contains('rst')) return;
        const nm = String(b.textContent || '').replace(/\d+$/, '');
        b.hidden = !!q && pkey(nm).indexOf(q) === -1;
      });
    });
  });
  /* ★「いま出せるのは、この乗り場です」を押したとき（2026/11/22） */
  document.querySelectorAll('[data-bestgo]').forEach(function (b){
    b.onclick = function (){ grab(); bestPlace = b.dataset.bestgo; render(); };
  });
  /* ★【ロング率】と【乗り場別】の切り替え（2026/11/22） */
  document.querySelectorAll('[data-rk]').forEach(function (b){
    b.onclick = function (){
      grab(); tab = b.dataset.rk; tabSave(); msg = ''; render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  /* ★営業曜日と「誰の」を、ここでも切り替えられるようにします
       （ご指摘・2026/11/24「選択できなければいけない部分が抜けていたり」）。 */
  {
    const kdy = document.getElementById('ktDay');
    if (kdy) kdy.onchange = function (){
      onlyDay = kdy.value; filtSave(); render();
    };
    const kmn = document.getElementById('ktMine');
    if (kmn) kmn.onchange = function (){
      onlyMine = (kmn.value === '1'); filtSave(); render();
    };
  }
  const kcl = document.getElementById('ktClear');
  /* ★「絞り込みを解除」は、ぜんぶ元に戻します（乗り場だけでは、
       曜日や期間が残ったままになり、数字を読み違えます）。 */
  if (kcl) kcl.onclick = function () { grab(); filtClear(); render(); };
  /* ★「絞り込みを解除」は、見出しの行の1つだけです（2026/12/06）。
       中にもう1つ置いていましたが、同じものなのでやめました。 */
  const fc2 = document.getElementById('fClear2');
  if (fc2) fc2.onclick = function () {
    grab();
    if (document.getElementById('scpSel')) { scPicks = []; scPicksSave(); }
    filtClear(); render();
    document.getElementById('fHead')?.focus({preventScroll:true});
  };
  /* ★絞り込みを 開く・たたむ（2026/11/22）。
       はじめは たたんでおいて、グラフや表を先に見せます。 */
  const fh = document.getElementById('fHead');
  if (fh) fh.onclick = function () {
    const box = fh.closest('.filt');
    const on = box && box.classList.contains('shut');
    if (box) box.classList.toggle('shut', !on);
    fh.setAttribute('aria-expanded', String(!!on));
    filtOpenSet(on);
  };
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => delRec(b.dataset.del));
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
    const r = records.find(x => x.id === b.dataset.edit); if (!r) return;
    form = { date:r.date, place:r.place,
             dep: isUnk(r.dep) ? '' : fmtT(r.dep),
             wait: isUnk(r.wait) ? '' : r.wait,
             ride: isUnk(r.ride) ? '' : r.ride,
             fare: isUnk(r.fare) ? '' : r.fare,
             method: r.method || '', note: r.note || '' };
    editId = r.id; tab = 'in'; tabSave(); msg = ''; render(); window.scrollTo({ top:0, behavior:'smooth' });
  });
  /* きょうのイベントを、まん中にもう一度 出す（オフにした人も見られるように） */
  document.querySelectorAll('[data-evday]').forEach(b => {
    b.onclick = () => {
      if (!eventDates_().includes(b.dataset.evday)) return;
      selectedEventDate_ = b.dataset.evday;
      render();
      document.querySelector('[data-evday][aria-pressed="true"]')?.focus({preventScroll:true});
    };
  });
  if ($('#evAgain')) $('#evAgain').onclick = e => {
    const d = evToday();
    if (d && d.list && d.list.length) evPopup(d, e.currentTarget);
    else bad('今日のイベント情報は未取得です');
  };
  /* ★地図を開いたら、その乗り場は「分かった」ものとして、
       次からは聞きません（ご指示・2026/11/13）。 */
  ['#f_map'].forEach(function (sel) {
    const a = $(sel); if (!a) return;
    a.addEventListener('click', function () {
      grab(); placeOkAdd(form.place);
      /* 地図は別のタブで開くので、こちらの画面は作り直して、
         誘いの1行を消します（2回目からは出しません）。 */
      setTimeout(function (){ msg = ''; render(); }, 0);
    });
  });
  /* ★選んだものを、その欄だけ 空に戻します
       （ご指示・2026/11/13「各選択項目で、リセットボタンも追加してください」）。 */
  /* ★乗車金額は、押すたびに うしろへ足していきます（ご指示・2026/11/13） */
  const padWire = function (attr, fld, max, inpId) {
    document.querySelectorAll('[' + attr + ']').forEach(function (b) {
      b.onclick = function () {
        grab();
        const cur = String(form[fld] == null ? '' : form[fld]);
        const k = b.getAttribute(attr);
        if (k === 'BS') form[fld] = cur.slice(0, -1);
        else if (cur.length < max) form[fld] = cur + k;
        msg = ''; render();
        const i = document.getElementById(inpId); if (i) i.focus();
      };
    });
  };
  padWire('data-fa', 'fare', 7, 'f_fare');
  padWire('data-wa', 'wait', 3, 'f_wait');
  document.querySelectorAll('[data-clr]').forEach(function (b) {
    b.onclick = function () {
      grab();
      const k = b.dataset.clr;
      form[k] = '';
      if (k === 'dep') { form.dep = ''; }
      msg = ''; render();
    };
  });
  if ($('#fb'))     $('#fb').addEventListener('input', e => { fbText = e.target.value; });
  if ($('#fbSend')) $('#fbSend').onclick = fbSend;
  /*
   * ★ふきだしを押すと、足す所へ来られます（ご質問・2026/11/14
   *     「ふきだし追加したい時のやつ、どこにあるんですか？」）。
   *   【記録】の一番下にあって、探さないと見つかりませんでした。
   *   ふきだしそのものが入口なら、迷いようがありません。
   */
  const sn = $('#sayNew');
  if (sn) {
    sn.oninput = function (){
      sayText = sn.value;
      /* 残りの字数を、そのたびに出します（押してから怒られないように） */
      const max = (typeof SAY_MAX !== 'undefined') ? SAY_MAX : 14;
      const el = $('#sayLeft');
      if (el) el.textContent = String(max - [...sayText].length);
    };
  }
  if ($('#sayAdd')) $('#sayAdd').onclick = sayAddNew;
  /* ★顔から出る字（ご指示・2026/11/22） */
  const fn2 = $('#faceNew');
  if (fn2) {
    fn2.oninput = function (){
      faceText = fn2.value;
      const mx = (typeof FACE_MAX !== 'undefined') ? FACE_MAX : 20;
      const el = $('#faceLeft');
      if (el) el.textContent = String(mx - [...faceText].length);
    };
  }
  const fw = $('#faceWho');
  if (fw) fw.onchange = function (){ faceEdit = fw.value; };
  if ($('#faceSave')) $('#faceSave').onclick = faceSave;
  document.querySelectorAll('[data-facego]').forEach(function (b){
    b.onclick = function (){
      const F = (typeof FACES !== 'undefined') ? FACES : [];
      const x = F.filter(function (y){ return y.k === b.dataset.facego; })[0];
      if (!x) return;
      faceEdit = x.k; faceText = x.fx;
      render();
      const i = $('#faceNew'); if (i) { i.focus(); i.select(); }
    };
  });
  document.querySelectorAll('[data-saydel]').forEach(function (b){
    b.onclick = function (){ sayDel(b.dataset.saydel); };
  });
  /* 直す（ご指示・2026/11/14）。押すと、その字が枠に入ります */
  document.querySelectorAll('[data-sayedit]').forEach(function (b){
    b.onclick = function (){
      const x = says.filter(function (y){ return y.id === b.dataset.sayedit; })[0];
      if (!x) return;
      sayEdit = x.id; sayText = x.text;
      render();
      const i = $('#sayNew'); if (i) { i.focus(); i.select(); }
    };
  });
  if ($('#sayCancel')) $('#sayCancel').onclick = function (){
    sayEdit = ''; sayText = ''; render();
  };
  if ($('#add'))    $('#add').onclick = addRec;
  if ($('#cancel')) $('#cancel').onclick = () => { editId = null; form = {}; formSave(); msg = ''; render(); };
  if ($('#csvout')) $('#csvout').onclick = () => dl(csv());
  if ($('#copy'))   $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(csv()); ok('CSVをコピーしました。'); } catch(e) { bad('コピーできませんでした。「CSVを書き出す」から保存できます。'); } };
  const ta = $('#csvin');
  if (ta) ta.addEventListener('input', () => { importText = ta.value; if ($('#impGo')) $('#impGo').disabled=true; });
  const yr = $('#impYear');
  if (yr) yr.addEventListener('input', () => { impYear = yr.value.trim(); if ($('#impGo')) $('#impGo').disabled=true; });
  if ($('#prev')) $('#prev').onclick = () => {
    if (ta) importText = ta.value;
    if (yr) impYear = yr.value.trim();
    parseImport();
  };
  if ($('#impClear')) $('#impClear').onclick = () => {
    importText = ''; impOk = []; impNg = []; impDup = []; impDone = false; impMsg = ''; render();
  };
  if ($('#impGo')) $('#impGo').onclick = commitImport;

  document.querySelectorAll('[data-tip]').forEach(g => {
    g.addEventListener('mouseenter', e => showTip(e, g.dataset.tip, g));
    g.addEventListener('mouseleave', hideTip);
    g.addEventListener('click', e => { showTip(e, g.dataset.tip, g); setTimeout(hideTip, 3200); });
  });
}
function grab(){
  const g = id => { const e = document.getElementById(id); return e ? e.value : undefined; };
  form = { pendingId:form.pendingId, editRecordId:editId, date:g('f_date') ?? form.date, place:g('f_place') ?? form.place, dep:g('f_dep') ?? form.dep,
           wait:g('f_wait') ?? form.wait, ride:'', fare:g('f_fare') ?? form.fare,
           method:g('f_method') ?? form.method, note:g('f_note') ?? form.note };
  /* ★書きかけを、その場で覚えます。
       アプリを閉じても・切り替えても、戻ってきたら続きから書けます。 */
  formSave();
}
const ok  = t => {
  msg = t; msgBad = false;
  /* 保存できたので、書きかけの控えは消します（次の1本を、空から書けるように） */
  try { localStorage.removeItem(accountKey_(FORM_KEY)); } catch (e) {}
  render();
};
const bad = t => { msg = t; msgBad = true;  render(); };

/* ★数の欄：空っぽなら「不明」（null）。0 と混ぜません
     （まーく様のご指示・2026/11/11「空白部分は「不明」扱いに」） */
function numOrUnk(v, max){
  const t = String(v ?? '').normalize('NFKC').trim();
  if (!t) return null;
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(t)) return NaN;
  const n = Number(t.replace(/,/g, ''));
  return Number.isSafeInteger(n) && n <= max ? n : NaN;
}

/**
 * 入れ忘れた欄まで、画面を動かして知らせます（ご指示・2026/11/12）。
 * ★ただ「入れてください」と出すだけでは、どこの欄か分かりません。
 */
function needField(id, text){
  msg = text; msgBad = true; render();
  try {
    const e = document.getElementById(id);
    if (e) {
      e.scrollIntoView({ behavior: 'smooth', block: 'center' });
      e.classList.add('need');
      setTimeout(function (){ e.classList.remove('need'); }, 2600);
      e.focus({ preventScroll: true });
    }
  } catch (err) {}
  return;
}

let savingRide = false;
async function addRec(){
  if (savingRide) return;
  grab();
  const dRaw = String(form.dep || '').trim();
  const d = dRaw === '' ? null : parseT(dRaw);
  const fare = numOrUnk(form.fare, 1000000);
  const wait = numOrUnk(form.wait, 1440);
  if (Number.isNaN(fare)) return needField('f_fare', '運賃は0〜1,000,000円の整数で入力してください。');
  if (Number.isNaN(wait)) return needField('f_wait', '待ち時間は0〜1,440分の整数で入力してください。');
  const day = new Date(form.date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || !Number.isFinite(+day) || day.toISOString().slice(0,10) !== form.date) return needField('f_date', '記録する営業日を選んでください。');
  /* ★乗車場所と発車時間は必ず要ります（ご指示・2026/11/12）。
       抜けていたら、その欄まで画面を動かして、赤く知らせます。 */
  if (!String(form.place || '').trim()) return needField('f_place', '乗車場所を入力してください。');
  if (dRaw === '') return needField('f_dep', '発車時間を入力してください。');
  /* ★似た名前の乗り場があれば、保存の前に1度だけ聞きます（ご指示・2026/11/12）。
       同じ場所が2つの名前で入ると、どちらの数字も当てになりません。 */
  const pSug = placeAskOk[form.place] ? '' : placeSuggest(form.place);
  if (pSug) { render(); return bad('乗車場所の候補「' + pSug + '」を確認し、使う名前を選んでください。'); }
  /* ★時刻は「書いてあるのに読めない」ときだけ はじきます。
       書いていないのは「不明」として通します（ご指示・2026/11/11）。 */
  if (dRaw !== '' && d === null) return needField('f_dep', '発車時間は「25:30」または「2530」の形式で入力してください。');

  const row = {
    user_id: ME.user.id, work_date: form.date, place: (form.place || '').trim(),
    dep: (d === null ? null : +d.toFixed(2)),
    wait_min: wait,
    ride_min: null, fare: fare,
    method: normMethod(form.method || ''), note: (form.note || '').trim()
  };
  const btn = $('#add');
  savingRide = true;
  if (btn) btn.disabled = true;
  try {
    if (editId) {

      const {user_id, ride_min, ...changes} = row;
      const {data, error} = await db.from('rides').update(changes).eq('id', editId).select('id').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('この乗務記録を変更できません。最新の記録をご確認ください。');
    } else {
      if (!form.pendingId) { form.pendingId = crypto.randomUUID(); formSave(); }
      const id = form.pendingId;
      const {error} = await db.from('rides').upsert({...row,id}, {onConflict:'id',ignoreDuplicates:true});
      if (error) throw error;
      const check = await readWithTimeout_(db.from('rides').select('user_id,work_date,place,dep,wait_min,fare,method,note').eq('id', id).maybeSingle());
      if (check.error) throw check.error;
      if (!check.data) throw new Error('受付結果を確認できませんでした。同じ内容で再試行できます。');
      const saved = check.data;
      if (Object.keys(saved).some(k => (saved[k] ?? null) !== (row[k] ?? null))) {
        editId = id; form.editRecordId = id; formSave();
        return bad('同じ下書きの受付を確認しました。入力内容を確認して「変更を保存」を押してください。');
  }
    }
  } catch (error) {
    return bad(/not.null|null value/i.test(String(error?.message)) ?
      '台帳が未入力の項目を保存できない設定です。下書きを保持しました。' : jaError(error));
  } finally {
    savingRide = false;
    if (btn) btn.disabled = false;
  }
  msg = editId ? '変更を保存しました。' : '乗務記録を保存しました。';
  msgBad = false; editId = null;
  form = { date: row.work_date, place: row.place, dep:'', wait:'', ride:'', fare:'', method:'', note:'' };
  try { localStorage.removeItem(accountKey_(FORM_KEY)); } catch (e) {}
  await reload();
}
async function delRec(id){
  /*
   * ★2回たずねます（ご指示・2026/11/12）
   *     「削除の場合は、再確認のメッセージも出して、
   *       1回で誤って消えるような形にならないように」
   *   走りながら押すので、1回だと指が当たっただけで消えます。
   *   消した記録は戻せません。
   */
  const r = records.filter(function (x){ return x.id === id; })[0];
  const what = r ? (fmtD(r.date) + '　' + (r.place || '乗り場 不明') + '　' +
                    showT(r.dep) + '　' + showYen(r.fare)) : 'この1件';
  if (!confirm('この記録を削除します。\n\n' + what + '\n\n戻せません。よろしいですか？')) return;
  if (!confirm('もう一度おたずねします。\n本当に削除してよろしいですか？')) return;
  const { error } = await db.from('rides').delete().eq('id', id);
  if (error) return bad(jaError(error));
  msg = '乗務記録を削除しました。'; msgBad = false;
  await reload();
}

/* ---- CSV ---- */
function csv(){
  const q = v => `"${String(v == null ? '' : v).replace(/"/g,'""')}"`;
  return ['日付,場所,乗せた時刻,待ち時間(分),乗車時間(分),金額,種類,他,記録者,記録ID,記録者ID,元行ID',
    ...sorted().map(r => [r.date, q(Object.prototype.hasOwnProperty.call(r, 'rawPlace') ? r.rawPlace : r.place), showT(r.dep),
      showMin(r.wait), showMin(Object.prototype.hasOwnProperty.call(r, 'rawRide') ? r.rawRide : r.ride), isUnk(r.fare) ? UNK : r.fare,
      q(r.method), q(r.note), q(r.who),q(r.id),q(r.user_id),q(r.source_key)].join(','))].join('\n');
}
function dl(text){
  const b = new Blob(['\ufeff' + text], { type:'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'tsukemachi_' + today() + '.csv'; a.click();
  URL.revokeObjectURL(a.href); ok('CSVを書き出しました。');
}
/* ===== 取り込み ===== */
let importText = '', impYear = String(new Date().getFullYear());
let impOk = [], impNg = [], impDup = [], impDone = false;

/* 日付：2026-05-21 / 2026/5/21 / 5/21 / 5/21(木) / 2026.5.21 */
let impBusy = false, impCheckedText = '', impCheckedYear = '';

function importPreviewOnly_(){
  return /\/(?:preview|try)(?:\/|$)|\/demo\.html$/.test(location.pathname) || !!window.TAXI_REVIEW_BASEMAP;
}
function parseDate(s, year){
  const value = String(s || '').normalize('NFKC').trim().replace(/\([日月火水木金土](?:曜日)?\)$/, '')
    .replace(/[年月.]/g, '/').replace(/日$/, '').trim();
  const m = /^(?:(\d{4})[-/])?(\d{1,2})[-/](\d{1,2})$/.exec(value);
  if (!m) return null;
  const y = Number(m[1] || year), mo = Number(m[2]), d = Number(m[3]);
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 9999 || date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return y + '-' + pad(mo) + '-' + pad(d);
  }
function importNumber_(raw, max, unit){
  let t = String(raw ?? '').normalize('NFKC').trim();
  if (!t || t === '不明') return null;
  if (unit === '円') t = t.replace(/^[¥￥]/, '').replace(/円$/, '');
  else t = t.replace(/分$/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(t)) throw Error(unit + 'の欄は整数で入力してください。');
  const n = Number(t.replace(/,/g, ''));
  if (n > max) throw Error(unit + 'の範囲は0〜' + max + 'です。');
  return n;
}

/* 時刻：25:30 / 2530 / 1:30 / 22.4（小数の時）*/
function parseTimeCell(s){
  const t = String(s ?? '').normalize('NFKC').trim();
  if (!t || t === '不明') return null;
  let v;
  if (/^\d{1,2}\.\d+$/.test(t)) {                 // 22.4 → 22時24分
    v = Number(t);
    if (v <= 6) v += 24;
  } else {
    if (!/^(?:\d{1,2}:\d{2}|\d{3,4})$/.test(t)) throw Error('発車時刻は22:24などの形式で入力してください。');
    v = parseT(t);
  }
  if (v == null || v < 0 || v >= 33 || +v.toFixed(2) >= 33) throw Error('発車時刻または分が範囲外です。');
  return +v.toFixed(2);
}
function importCells_(text){
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let delim = ',', quote = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"') { if (quote && src[i+1] === '"') i++; else quote = !quote; }
    if (!quote && ch === '\t') { delim = '\t'; break; }
    if (!quote && ch === '\n' && src.slice(0,i).trim()) break;
  }
  const rows = []; let cells = [], cell = '', line = 1, start = 1, closed = false;
  quote = false;
  for (let i = 0; i <= src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === undefined) throw Error(start + '行目からの引用符が閉じていません。');
      if (ch === '"') {
        if (src[i+1] === '"') { cell += '"'; i++; }
        else { quote = false; closed = true; }
      } else { cell += ch; if (ch === '\n') line++; }
    } else if (ch === delim || ch === '\n' || ch === undefined) {
      cells.push(cell); cell = ''; closed = false;
      if (ch !== delim) {
        if (cells.some(v => v.trim())) rows.push({ln:start, cells});
        cells = []; line++; start = line;
      }
    } else if (ch === '"' && !cell && !closed) quote = true;
    else if (closed || ch === '"') throw Error(line + '行目の引用符と区切りを確認してください。');
    else cell += ch;
  }
  return rows;
}

const importCols_ = {
  date:/^(?:日付|営業日|日|work_date|date)$/, place:/^(?:つけ待ち場所|付け待ち場所|場所|乗り?場|地点|place)$/,
  dep:/^(?:発車(?:時刻|時間)?|乗車時刻|乗せた(?:時刻)?|出発時刻|時刻|時間|出|dep|time)$/,
  wait:/^(?:待ち?(?:時間)?|wait(?:_min)?)$/, ride:/^(?:乗車(?:時間)?|実車(?:時間)?|乗|ride(?:_min)?)$/,
  fare:/^(?:金額|売上|運賃|料金|fare|amount)$/, method:/^(?:種|種類|取り方|method)$/,
  note:/^(?:他|備考|メモ|note)$/, who:/^(?:営|担当|記録者|名前|who)$/,
  user_id:/^(?:記録者id|乗務員id|user_id)$/, id:/^(?:記録id|ride_id|id)$/,
  source_key:/^(?:元行id|ソースid|source_key|source_id|行id|j列id)$/
};

/* 見出し行から列の位置を割り出す。見つからなければ null */
function importFields_(row){
  return [row.user_id,row.work_date,row.place,row.dep,row.wait_min,row.ride_min,row.fare,row.method,row.note];
    }
const importUuid_ = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function importRows_(text, year){
  if (!/^(?:19\d{2}|[2-9]\d{3})$/.test(year)) throw Error('年は西暦4桁で入力してください。');
  const lines = importCells_(text), parsed = [], rejected = [];
  if (!lines.length) throw Error('取り込む表を貼り付けてください。');
  const cols = {}; const first = lines[0];
  for (const [i,v] of first.cells.entries()) {
    const n = v.normalize('NFKC').toLowerCase().replace(/(?:\((?:分|円)\)|\s)/g,'');
    const field = Object.keys(importCols_).find(k=>importCols_[k].test(n));
    if (field) {
      if (field in cols) throw Error('見出し「' + v + '」に対応する列が重複しています。');
      cols[field]=i;
}

  }
  const header = 'date' in cols || 'dep' in cols || 'fare' in cols;
  if (header) {
    if (!('date' in cols) || !('dep' in cols) || !('fare' in cols)) throw Error('日付・発車時刻・金額の見出しを確認してください。');
    lines.shift();
  } else Object.assign(cols,{date:0,place:1,dep:2,wait:3,ride:4,fare:5});
  const width = header ? first.cells.length : 6;
  for (const {ln,cells} of lines) {
    const get = k => String(cells[cols[k]] ?? '').trim();
    try {
      if (cells.length !== width) throw Error('列数が見出しと一致しません。カンマを含む値は二重引用符で囲んでください。');
      const date = parseDate(get('date'),year); if (!date) throw Error('存在する営業日を入力してください。');
      const id = get('id').toLowerCase(), ownerId = get('user_id').toLowerCase(), who = get('who'), source = get('source_key');
      if (id && !importUuid_.test(id)) throw Error('記録IDのUUIDを確認してください。');
      const matches = who ? Object.keys(names).filter(k => nkey(names[k]) === nkey(who)) : [];
      if (ownerId && !Object.prototype.hasOwnProperty.call(names,ownerId)) throw Error('記録者IDを確認できません。');
      if (who && (ownerId ? !matches.includes(ownerId) : matches.length !== 1)) throw Error('記録者名を一意に特定できません。');
      if (!who && !ownerId && ('who' in cols || 'user_id' in cols)) throw Error('記録者が未入力です。');
      const row = {user_id:ownerId || matches[0] || ME.user.id,work_date:date,place:get('place') === '不明' ? '' : get('place'),
        dep:parseTimeCell(get('dep')),wait_min:importNumber_(get('wait'),1440,'分'),ride_min:importNumber_(get('ride'),1440,'分'),
        fare:importNumber_(get('fare'),1000000,'円'),method:get('method'),note:get('note')};
      if (!row.place && row.dep == null && row.fare == null && row.wait_min == null && row.ride_min == null && !row.method && !row.note) throw Error('営業日以外の乗務内容がありません。');
      if (source) {
        row.source_key = source;
        if (['date','dep','wait','fare','place','method','note'].every(k=>k in cols)) {
          row.source_snapshot = Object.fromEntries(['work_date','dep','wait_min','fare','place','method','note'].map(k=>[k,row[k]]));
}

  }
      parsed.push({ln, raw:cells.join(' / '), row, id, explicitId:!!id, key:JSON.stringify(importFields_(row))});
    } catch(e) { rejected.push({ln,raw:cells.join(' / '),why:e.message}); }
  }
  return {parsed,rejected,cols};
}


async function importExisting_(entries){
  if (importPreviewOnly_()) return records.map(r=>({id:r.id,user_id:r.user_id,work_date:r.date,place:Object.prototype.hasOwnProperty.call(r,'rawPlace') ? r.rawPlace : r.place,dep:r.dep,
    wait_min:r.wait,ride_min:Object.prototype.hasOwnProperty.call(r,'rawRide') ? r.rawRide : r.ride,fare:r.fare,method:r.method,note:r.note,source_key:r.source_key}));
  const found = new Map();
  for (const [col, vals] of [['work_date',entries.map(e=>e.row.work_date)],['id',entries.map(e=>e.id)],['source_key',entries.map(e=>e.row.source_key)]]) {
    const keys = [...new Set(vals.filter(Boolean))];
    for (let i=0; i<keys.length; i+=25) {
      let after = '';
      while (true) {
        let query = db.from('rides').select('*').in(col,keys.slice(i,i+25)).order('id').limit(500);
        if (after) query = query.gt('id',after);
        const {data,error} = await nippoWait(query,15000);
        if (error || !Array.isArray(data)) throw Error(col === 'source_key' && (error?.code === '42703' || error?.code === 'PGRST204') ?
          '元行IDを保存する列が未設定です。管理者が同期設定を確認してください。' : '既存記録の照合を完了できません。通信環境を確認してください。');
        data.forEach(r => found.set(r.id,r));
        if (data.length < 500) break;
        after = data[data.length-1].id;
      }
    }
  }
  return [...found.values()];
}

async function classifyImport_(text,year){
  const {parsed,rejected,cols}=importRows_(text,year);
  for (const e of parsed) if (!e.id) e.id = await uuidFromText_('taxi-note:csv:' +
    (e.row.source_key ? JSON.stringify([e.row.user_id,'source',e.row.source_key]) : e.key));
  const existing=await importExisting_(parsed), ok=[], dup=[];
  const byId=new Map(),bySource=new Map(),byContent=new Map(),byAvailable=new Map();
  const fields={date:'work_date',place:'place',dep:'dep',wait:'wait_min',ride:'ride_min',fare:'fare',method:'method',note:'note'};
  const availableKey=r=>JSON.stringify([r.user_id,...Object.keys(fields).filter(k=>k in cols).map(k=>r[fields[k]])]);
  const sourceKey=r=>JSON.stringify([r.user_id,r.source_key]);
  const addTo=(map,key,r)=>{if (!map.has(key)) map.set(key,[]);map.get(key).push(r);};
  for(const r of existing){
    byId.set(r.id,r); addTo(byContent,JSON.stringify(importFields_(r)),r); addTo(byAvailable,availableKey(r),r);
    if(r.source_key) addTo(bySource,sourceKey(r),r);
  }
  const inputIds=new Map(),inputSources=new Map(),inputContent=new Map();
  for(const e of parsed){addTo(inputIds,e.id,e);addTo(inputContent,e.key,e);if(e.row.source_key)addTo(inputSources,sourceKey(e.row),e);}
  for (const e of parsed) {
    const matchedId=byId.get(e.id), src=e.row.source_key ? bySource.get(sourceKey(e.row))||[] : [];
    const explicit=e.explicitId || e.row.source_key, same=byContent.get(e.key)||[];
    const idRows=inputIds.get(e.id), sourceRows=e.row.source_key ? inputSources.get(sourceKey(e.row)) : [];
    let why='';
    if (idRows.length>1 || sourceRows.length>1 || (!explicit && inputContent.get(e.key).length>1)) why='貼り付けた表の行を区別できません。別の乗車には個別の記録IDを指定してください。';
    else if(src.length>1 || (matchedId && src.length && src[0].id!==matchedId.id)) why='元行IDと記録IDの対応が一致しません。';
    else if(matchedId || src.length){
      const r=matchedId || src[0];
      if(JSON.stringify(importFields_(r))!==e.key || (e.explicitId && r.id!==e.id) || (e.row.source_key && r.source_key && e.row.source_key!==r.source_key)) why='同じIDの既存記録と内容が異なります。';
      else {dup.push(e);continue;}
    } else if(!explicit && same.length>1) why='同じ内容の乗務記録が複数あります。元の記録IDを確認してください。';
    else if(!explicit && same.length===1) {dup.push(e);continue;}
    else if (!explicit && byAvailable.has(availableKey(e.row))) why='貼り付けた列だけでは既存の乗車と区別できません。記録IDを確認してください。';
    else if (e.row.source_key && !e.explicitId && same.some(r=>!r.source_key)) why='元行IDが付いていない同内容の記録があります。元の記録IDを確認してください。';
    if(why) rejected.push({ln:e.ln,raw:e.raw,why});
    else ok.push({...e.row,id:e.id,_ln:e.ln});
  }
  return {ok,dup,rejected};
}

async function parseImport(){
  if (impBusy || !ME.profile.is_admin) return;
  impBusy=true;impDone=false;impMsg='既存の乗務記録と照合しています…';impMsgBad=false;render();
  try{
    const check=await classifyImport_(importText,impYear);
    impOk=check.ok;impDup=check.dup;impNg=check.rejected;impDone=true;
    impCheckedText=importText;impCheckedYear=impYear;impMsg='';
  }catch(e){impMsg=e.message;impMsgBad=true;}
  finally{impBusy=false;render();}
}

async function commitImport(){
  if (importPreviewOnly_() || !ME.profile.is_admin || impBusy || !impDone || !impOk.length) return;
  if (importText!==impCheckedText || impYear!==impCheckedYear) return ibad('入力が変わりました。取込内容をもう一度確認してください。');
  impBusy=true;impMsg='既存記録を再照合しています…';impMsgBad=false;render();
  const authorized = new Set(impOk.map(r=>r.id));
  try {
    const {ok,dup,rejected}=await classifyImport_(importText,impYear);
    impOk=ok.filter(r=>authorized.has(r.id));impDup=dup;impNg=rejected;
    let inserted=0;
    for(let i=0;i<impOk.length;i+=100){
      const batch=impOk.slice(i,i+100).map(({_ln,...row})=>row);
      const {data,error}=await nippoWait(db.from('rides').upsert(batch,{onConflict:'id',ignoreDuplicates:true}).select('id'),25000);
      if(error || !Array.isArray(data)) throw Error('受付を確認できません。');
      inserted+=data.length;
  }
    const final=await classifyImport_(importText,impYear);
    impOk=final.ok;impDup=final.dup;impNg=final.rejected;
    impMsg=inserted+'件を新規登録しました。登録済み '+impDup.length+'件、要確認 '+impNg.length+'件。';
  await reload();
  } catch(e){
    impMsg=(e.message || '取り込みを確認できません。')+' 同じ表のまま「取込内容を確認」から再試行できます。';
    impMsgBad=true;impDone=false;
  } finally{impBusy=false;render();}
}

/* ---- tooltip ---- */
/*
 * ★ふきだしは、押したものの「真上」に出します（ご指示・2026/11/12）。
 *   指の位置ではなく、押した帯やマスそのものの上に置きます。
 *   そうしないと、見たいものが ふきだしで隠れてしまいます。
 *   上に入らないときだけ、下に出します。
 */
const tip = $('#tip');
function placeTip(el){
  if (!el || !el.getBoundingClientRect) return;
  const r = el.getBoundingClientRect();
  const w = tip.offsetWidth || 220, h = tip.offsetHeight || 60;
  let x = r.left + r.width / 2 - w / 2;
  x = Math.max(8, Math.min(x, innerWidth - w - 8));
  let y = r.top - h - 12;                       /* 押したものの真上 */
  if (y < 8) y = r.bottom + 12;                 /* 上に入らなければ、下に */
  tip.style.left = x + 'px';
  tip.style.top  = y + 'px';
}
function showTip(e, t, el){
  tip.innerHTML = String(t).replace(/&#10;/g,'<br>').split('\n').join('<br>');
  tip.classList.add('on');
  placeTip(el || (e && e.currentTarget));
}
function hideTip(){ tip.classList.remove('on'); }


/* ============================================================
 *  📣 お知らせ（直したところの控え）
 *
 *  ★まーく様のご指示（2026/11/10）
 *      「アップデート情報のお知らせ欄も追加してください、
 *        アップデート内容は、乗務員に必要な、わかりやすい情報に
 *        だけまとめるかたちで載せて下さい」
 *
 *  ★中身は news.js に書いてあります。
 *    まだ読んでいないものがあるときだけ、タブに赤い点を出します。
 *    「読んだかどうか」は、その人の機械にだけ残します
 *    （ほかの人には関わらない話なので、棚には入れません）。
 * ============================================================ */
const NEWS_KEY = 'tsukemachi.news.seen';

function newsLatest(){
  try { return (typeof APP_NEWS !== 'undefined' && APP_NEWS[0]) ? APP_NEWS[0].v : ''; }
  catch (e) { return ''; }
}

/** まだ読んでいないお知らせがあるか */
function newsUnread(){
  const v = newsLatest();
  if (!v) return false;
  try { return localStorage.getItem(NEWS_KEY) !== v; }
  catch (e) { return false; }   // 使えない機械でも、落とさない
}

/** 「読んだ」と覚えて、赤い点を消す */
function newsSeen(){
  try { localStorage.setItem(NEWS_KEY, newsLatest()); } catch (e) {}
  const d = document.getElementById('newsDot');
  if (d) d.hidden = true;
  menuDot();
}

/**
 * ≡ に赤い丸を付ける／消す。
 *
 * ★まーく様のご指示（2026/11/13）
 *   「イベントとお知らせは画面では非表示で、三の方には追加したままで。
 *     未読の場合は 三に赤丸を付けて、開いたのが確認できたら、赤丸は消してください」
 *
 * ★【イベント】と【お知らせ】を、画面のメニューから外したので、
 *   そこに付いていた赤い点が見えなくなりました。
 *   代わりに ≡ そのものに付けます。どちらかが未読なら、赤い丸が出ます。
 */
function menuDot(){
  const ev = document.getElementById('evDot');
  const nw = document.getElementById('newsDot');
  const on = (ev && !ev.hidden) || (nw && !nw.hidden);
  /* ★【もっと】の中に未読があるときは、【もっと】にも点を付けます
       （中に入っていると、開くまで気づけないためです）。 */
  const m = document.getElementById('fabMenu');
  if (m) {
    let inMore = false;
    try {
      inMore = [].some.call(document.querySelectorAll('#more .dot'),
        function (d){ return !d.hidden; });
    } catch (e) {}
    m.classList.toggle('dotted', !!inMore);
  }
  /* 赤い丸は あとから付くので、▼ の中身も そのときに作り直します */
  htabsFill();
}

/** 題のとなりの版の番号と、タブの赤い点をととのえる */
function newsBoot(){
  try {
    const v = document.getElementById('ver');
    if (v && typeof APP_VERSION !== 'undefined') v.textContent = APP_VERSION;
    const d = document.getElementById('newsDot');
    if (d) d.hidden = !newsUnread();
    menuDot();
  } catch (e) {}
}

function paneNews(){
  let gd = [], list = [];
  try { gd = (typeof APP_GUIDE !== 'undefined' && APP_GUIDE) ? APP_GUIDE : []; } catch (e) { gd = []; }
  try { list = (typeof APP_NEWS !== 'undefined' && APP_NEWS) ? APP_NEWS : []; } catch (e) { list = []; }

  /* ★長い文の並びをやめ、カードにしました（ご指摘・2026/11/12）。
       走る前に、知りたい所だけを拾って読めることが大事です。 */
  const cards = gd.map(function (g){
    return '<div class="gcard"><div class="gh"><span class="gi">' + g.i + '</span>' +
      esc(g.h) + '</div><ul class="gl">' +
      (g.l || []).map(function (x){ return '<li>' + esc(x) + '</li>'; }).join('') +
      '</ul></div>';
  }).join('');

  const news = list.map(function (n){
    return '<div class="newsv"><b>' + esc(n.v) + '</b><small>' + esc(n.d) + '</small></div>' +
      '<ul class="newsl">' + (n.items || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  }).join('');

  /*
   * ★並びを入れ替えました（ご指示・2026/11/25
   *     「順序がめちゃくちゃです まず、お知らせが1番上にくるはずです
   *       それ以外の設定方法など、順番は最適な形に整えてください」）。
   *   ページの名前が【お知らせ】なので、お知らせを一番上に置きます。
   *   そのあとは「はじめての人が読む順」に並べます。
   *     ① お知らせ（新しく変わったところ）
   *     ② 使い方（はじめての人が読むところ）
   *     ③ ふきだしのひとこと（足す・直す）
   *     ④ 顔から出る字（変える）
   */
  return '<div class="card"><h2>お知らせ</h2>' +
    '<p class="note">現在のバージョンは <b>' +
    esc(typeof APP_VERSION !== 'undefined' ? APP_VERSION : '') + '</b> です。</p>' +
    (news || '<div class="note">まだありません。</div>') + '</div>' +
    '<div class="card"><h2>使い方</h2>' +
    '<div class="gwrap">' + cards + '</div>' +
    '<div class="actions">' +
    '<a class="btn ghost" href="/say" style="text-decoration:none">' +
    'ひとこと一覧を開く</a></div></div>';
}

/* ★ここも、画面の無いところで落ちないようにします */
if (typeof document !== 'undefined' && document.addEventListener) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', newsBoot);
  else newsBoot();
}


/* ============================================================
 *  🎤 きょう・あすのイベント（TAXI NOTE）
 *
 *  ★まーく様のご指示（2026/11/10）
 *      「このwebサイトでも、毎日のイベント情報を見せられるように
 *        してほしいのと、ポップアップ表示（今日はもう表示しない
 *        という選択肢も含める）で出せる形にしてください」
 *
 *  ★中身は、GASが1日1回 置いていく小さな紙（data/events.json）です。
 *    受け口の住所は、どこにも出していません。
 *  ★出すのは「何時に着けるか」が先。開演はその下。
 *    乗務員が知りたいのは、客が出てくる時刻だからです。
 * ============================================================ */
let evData = null;
let evReadFailed = false, evFetchedAt = 0, evRevision = 0;
const eventCacheKey = () => 'tsukemachi.ev.feed.v1:' + location.pathname + (globalThis.TaxiPreviewEvents ? ':public' : '');
function usableEventFeed(feed){
  return Array.isArray(feed?.days) && feed.days.every(day =>
    /^\d{4}-\d{2}-\d{2}$/.test(day?.d) && Array.isArray(day.list) &&
    day.list.every(event => event !== null && typeof event === 'object' && !Array.isArray(event)));
}
function previousEventFeed(){
  const mins = Math.max(0, Math.floor((Date.now() - evFetchedAt) / 60000));
  const age = mins < 1 ? '1分以内' : mins < 60 ? mins + '分前' :
    mins < 1440 ? Math.floor(mins / 60) + '時間前' : Math.floor(mins / 1440) + '日前';
  return '更新できませんでした。' + age + 'に取得した情報を表示しています。';
}
const EV_KEY = 'tsukemachi.ev.hide';     // 「今日はもう表示しない」を覚える所

// 各日配信の予定表。実際の開催・終演を確認した実績ではない。
// 本番の当日・翌日への転用は禁止。下見でも日付をずらさず、配信後48時間まで。
const eventSeedWeek_ = [{"d":"2026-12-08","at":"2026-12-08 15:08","list":[{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"20:30","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"フェスティバルホール","t":"松任谷由実 THE WORMHOLE TOUR 2025-26","k":"event","s":"18:30","e":"21:00","g":true,"sk":"開演","ek":"","r":"📅 2日中の初日","u":"https://www.festivalhall.jp/events/list/2026/12/"},{"v":"BIGCAT","t":"全国ふぁぼツアー2026","k":"event","s":"18:30","e":"21:00","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"}]},{"d":"2026-12-09","at":"2026-12-09 15:08","list":[{"v":"パナソニックスタジアム","t":"天皇杯 JFA 第106回全日本サッカー選手権大会 ラウンド16 ガンバ大阪 ＶＳ 浦和レッズ","k":"event","s":"18:00","e":"20:00","g":true,"sk":"","ek":"","r":"","u":"https://suitacityfootballstadium.jp/schedule/"},{"v":"フェスティバルホール","t":"松任谷由実 THE WORMHOLE TOUR 2025-26","k":"event","s":"18:30","e":"21:00","g":true,"sk":"開演","ek":"","r":"📅 2日中の最終日","u":"https://www.festivalhall.jp/events/list/2026/12/"},{"v":"京セラドーム大阪","t":"藤井風（搬入（初日））　📅 公演は 12/10 から4日間［コンサート］","k":"hanyu","s":"","e":"","g":false,"sk":"","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"SkyシアターMBS","t":"ミュージカル『RENT』（搬入（初日））　📅 公演は 12/11 から4日間［舞台］","k":"hanyu","s":"","e":"","g":false,"sk":"","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"21:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"BIGCAT","t":"昔の曲限定ワンマン 青春のすべて","k":"event","s":"19:00","e":"21:00","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"}]},{"d":"2026-12-10","at":"2026-12-10 15:08","list":[{"v":"大阪城ホール","t":"ミュージカル『刀剣乱舞』 ～真剣乱舞祭2026～","k":"event","s":"18:00","e":"20:45","g":true,"sk":"開演","ek":"","r":"","u":"https://www.osaka-johall.com/event/"},{"v":"京セラドーム","t":"Fujii Kaze Prema World Tour","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"📅 3日中の初日","u":"https://www.kyoceradome-osaka.jp/schedule/"},{"v":"SkyシアターMBS","t":"ミュージカル『RENT』（搬入（初日））　📅 公演は 12/11 から4日間［舞台］","k":"hanyu","s":"","e":"","g":false,"sk":"","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"21:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"フェスティバルホール","t":"大阪新音フロイデ合唱団 ベートーヴェン「第九」","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"","u":"https://www.festivalhall.jp/events/list/2026/12/"},{"v":"Zepp Osaka Bayside","t":"Yoohei Kawakami TOUR #room665","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"📅 2日中の初日","u":"https://www.zepp.co.jp/hall/osakabayside/schedule/"},{"v":"BIGCAT","t":"スペシャルアコースティックライブ＆ポッドキャスト公開収録","k":"event","s":"20:00","e":"22:30","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"},{"v":"GORILLA HALL OSAKA","t":"カラフルスクリーム かれん生誕祭 『カレン猫の恩返し』 カラフルスクリーム","k":"event","s":"19:00","e":"21:00","g":true,"sk":"開演","ek":"","r":"","u":"https://gorillahall.jp/"}]},{"d":"2026-12-11","at":"2026-12-11 15:08","list":[{"v":"大阪城ホール","t":"刀剣乱舞（公演日）　📅 2日中の最終日［コンサート］","k":"barasi","s":"13:00","e":"15:45","g":true,"sk":"開演","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"19:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"Zepp Namba","t":"VELLE.J ONE-MAN LIVE 2026 VICTORUM @ Zepp Namba","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"https://www.zepp.co.jp/hall/namba/schedule/"},{"v":"Zepp Osaka Bayside","t":"Yoohei Kawakami TOUR #room665","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"📅 2日中の最終日","u":"https://www.zepp.co.jp/hall/osakabayside/schedule/"},{"v":"BIGCAT","t":"NICE TO MEET YOU tour 2026","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"}]},{"d":"2026-12-12","at":"2026-12-12 15:08","list":[{"v":"京セラドーム","t":"Fujii Kaze Prema World Tour","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"📅 3日中の2日目","u":"https://www.kyoceradome-osaka.jp/schedule/"},{"v":"パナソニックスタジアム","t":"2026/27シーズン明治安田J1リーグ ガンバ大阪 VS 東京ヴェルディ","k":"event","s":"16:00","e":"18:00","g":true,"sk":"","ek":"","r":"","u":"https://suitacityfootballstadium.jp/schedule/"},{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"08:00","e":"22:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"フェスティバルホール","t":"清水ミチコ 40th BEST～ 「SHOW MUST GOING MY WAY」","k":"event","s":"17:00","e":"19:30","g":true,"sk":"開演","ek":"","r":"","u":"https://www.festivalhall.jp/events/list/2026/12/"},{"v":"Zepp Namba","t":"STGR METROPOLIS -OSAKA","k":"event","s":"18:30","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"https://www.zepp.co.jp/hall/namba/schedule/"},{"v":"BIGCAT","t":"OddRe: JAPAN TOUR 2026 “UNDERGROUND MIRRORBALL”","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"},{"v":"GORILLA HALL OSAKA","t":"浪漫派マシュマロ 浪漫派マシュマロ“ 運命も神様も邪魔すんなよ、じゃあまた明日ねツアー”","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"https://gorillahall.jp/"},{"v":"オリックス劇場","t":"菊地 真・萩原 雪歩 twin live “はんげつであえたら”","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"","u":""}]},{"d":"2026-12-13","at":"2026-12-13 15:08","list":[{"v":"大阪城ホール","t":"-真天地開闢集団-ジグザグ","k":"event","s":"18:30","e":"21:00","g":true,"sk":"開演","ek":"","r":"","u":"https://www.osaka-johall.com/event/"},{"v":"京セラドーム","t":"Fujii Kaze Prema World Tour","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"📅 3日中の最終日","u":"https://www.kyoceradome-osaka.jp/schedule/"},{"v":"京セラドーム大阪","t":"藤井風（公演日）　📅 4日中の最終日［コンサート］","k":"barasi","s":"","e":"","g":false,"sk":"","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"22:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"フェスティバルホール","t":"スガ シカオ 30th ANNIVERSARY TOUR 2027 “ACOUSTIC SUPERNOVA”","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"https://www.festivalhall.jp/events/list/2026/12/"},{"v":"Zepp Osaka Bayside","t":"TAGRIGHT ZEPP TOUR 2026-2027","k":"event","s":"20:00","e":"22:30","g":true,"sk":"開演","ek":"","r":"","u":"https://www.zepp.co.jp/hall/osakabayside/schedule/"},{"v":"BIGCAT","t":"#FLiNR ONE-MAN TOUR “W.O.R.K.S.”","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"},{"v":"GORILLA HALL OSAKA","t":"きいやま商店 きいやま商店ツアー 〜かりゆし50祭","k":"event","s":"18:00","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"https://gorillahall.jp/"},{"v":"オリックス劇場","t":"Pop’n ToyBox!! もういっかい！","k":"event","s":"16:00","e":"18:30","g":true,"sk":"開演","ek":"","r":"","u":""}]},{"d":"2026-12-14","at":"2026-12-14 15:08","list":[{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"21:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"フェスティバルホール","t":"KID FRESINO still water tour","k":"event","s":"19:30","e":"22:00","g":true,"sk":"開演","ek":"","r":"","u":"https://www.festivalhall.jp/events/list/2026/12/"},{"v":"BIGCAT","t":"SHADOWS x ENTH Presents. -EAZY- WINTER 2026","k":"event","s":"18:30","e":"20:30","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"},{"v":"オリックス劇場","t":"","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"","u":""}]},{"d":"2026-12-15","at":"2026-12-14 15:08","list":[{"v":"インテックス大阪 5号館","t":"にじさんじ（搬入（初日））　📅 公演は 12/19 から2日間［コンサート］","k":"hanyu","s":"","e":"","g":false,"sk":"","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"Zepp Namba (OSAKA)","t":"iLIVE!（公演日）［コンサート］","k":"barasi","s":"","e":"","g":false,"sk":"","ek":"","r":"","u":"https://onetoone-jp.com/schedule.php"},{"v":"ユニバーサル・スタジオ・ジャパン","t":"","k":"event","s":"09:00","e":"21:00","g":false,"sk":"開園","ek":"閉園","r":"","u":"https://www.usj.co.jp/web/ja/jp"},{"v":"Zepp Osaka Bayside","t":"CHOI集会 〜ごちそうさま〜 全国!? Zeppツアー in クリスマス 2026","k":"event","s":"19:00","e":"21:30","g":true,"sk":"開演","ek":"","r":"📅 2日中の初日","u":"https://www.zepp.co.jp/hall/osakabayside/schedule/"},{"v":"BIGCAT","t":"おためしカラスクちゃん","k":"event","s":"19:15","e":"21:15","g":true,"sk":"開演","ek":"","r":"","u":"http://bigcat-live.com/schedule/"}]}];
function scheduledAt_(at) {
  const jp = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/.exec(String(at || ''));
  return jp ? Date.parse(jp[1] + 'T' + jp[2] + ':00+09:00') : NaN;
}
function previewEventSnapshot_(){
  const today = evNight();
  const next = nextYmd(today);
  const days = eventSeedWeek_.filter(x => {
    const age = Date.now() - scheduledAt_(x.at);
    return age >= 0 && age <= 48 * 3600000 && (x.d === today || x.d === next);
  });
  return {snapshot:true,at:days[0]?.at || '',days};
}
function pastEventEntry_(date){
  const today = evNight();
  if (!eventDates_().includes(date) || date >= today) return null;
  const available = [];
  const live = evForDate(date);
  if (live) available.push({day:live,source:evData.at,local:evReadFailed});
  const cached = eventArchive_[date];
  if (cached) available.push({...cached,local:true});
  const saved = eventSeedWeek_.find(x => x.d === date && scheduledAt_(x.at) <= Date.now());
  if (saved) available.push({day:saved,source:saved.at,archive:true});
  // 翌0時以降の「前夜」抜粋より、当日に配信した予定表を優先する。
  const rank = x => x.day.last ? 0 : String(x.source).slice(0,10) === date ? 2 : 1;
  available.sort((a,b) => rank(b) - rank(a) || (scheduledAt_(b.source) || 0) - (scheduledAt_(a.source) || 0));
  return available[0] || null;
}

// 一日一件の受信スナップショット。取得できなかった日は 0 件と扱わない。
let eventArchive_ = {};
function eventDates_(){
  const days = [evNight()];
  while (days.length < 8) days.push(prevYmd(days[days.length - 1]));
  return days;
}
function retainEventDays_(feed, at){
  const allowed = new Set(eventDates_().concat(nextYmd(evNight())));
  const key = eventCacheKey() + ':week';
  const kept = {};
  const keep = (day, source, fetched) => {
    if (!allowed.has(day?.d) || !usableEventFeed({days:[day]}) ||
        !Number.isFinite(fetched) || fetched > Date.now() ||
        (kept[day.d] && kept[day.d].fetched > fetched)) return;
    if (day.last && kept[day.d] && !kept[day.d].day.last &&
        String(kept[day.d].source).slice(0,10) === day.d) return;
    kept[day.d] = {day, source:String(source || ''), fetched};
  };
  const restore = entries => {
    for (const d of allowed) {
      const hit = entries?.[d];
      if (hit?.day?.d === d) keep(hit.day, hit.source, hit.fetched);
    }
  };
  try { restore(JSON.parse(localStorage.getItem(key))); } catch (e) {}
  restore(eventArchive_);
  try {
    const prior = JSON.parse(localStorage.getItem(eventCacheKey()));
    if (usableEventFeed(prior?.feed)) prior.feed.days.forEach(day => keep(day, prior.feed.at, prior.at));
  } catch (e) {}
  if (usableEventFeed(feed)) feed.days.forEach(day => keep(day, feed.at, at));
  eventArchive_ = kept;
  try { localStorage.setItem(key, JSON.stringify(kept)); } catch (e) {}
}
function pastEventDay_(date){
  return pastEventEntry_(date)?.day || null;
}
function eventDayButtons_(active){
  const days = eventDates_();
  return '<nav class="tn-event-week" aria-label="イベントの営業日を選ぶ">' +
    '<div class="tn-event-head"><b>今後の予定と過去7日間</b><span>朝7時に切り替え</span></div>' +
    '<div class="tn-event-days">' + days.map((date, i) => {
      const day = i ? pastEventDay_(date) : evToday();
      const state = day ? evSplit(day).show.length + '件' : (evData || evReadFailed ? '未取得' : '読込中');
      return '<button type="button" data-evday="' + date + '" aria-pressed="' + (date === active) + '">' +
        '<span>' + fmtD(date) + '</span><small>' + (i ? '' : '今日 ') + state + '</small></button>';
    }).join('') + '</div></nav>';
}
function pastEventCard_(date){
  const entry = pastEventEntry_(date);
  const day = entry?.day, at = entry?.source;
  if (!day) {
    const waiting = !evData && !evReadFailed;
    return '<div class="card"><h2>' + fmtD(date) + ' のイベント</h2><p class="note">' +
      (waiting ? 'イベント情報を読み込んでいます。' : 'この日の情報は未取得です。配信データと、この端末に保存された履歴を表示します。') +
      '</p></div>';
  }
  return '<div class="card"><h2>' + evTitleHTML(day) + '</h2><p class="note">' +
    (entry.local ? 'この端末で保存した予定' : '配信時点の予定') +
    (at ? ' ・ ' + esc(at) : '') + '</p>' + evRows(day) + '</div>';
}

async function loadEv(quiet){
  const revision = ++evRevision;
  try {
    const feed = await fetchPublicData(webAssetPath('data/events.json'));
    if (revision !== evRevision) return;
    if (!usableEventFeed(feed)) throw new Error('イベントの日別情報がありません');
    evData = feed;
    evFetchedAt = Date.now();
    evReadFailed = false;
    retainEventDays_(feed, evFetchedAt);
    try { localStorage.setItem(eventCacheKey(), JSON.stringify({feed, at:evFetchedAt})); } catch (e) {}
  } catch (e) {
    if (revision !== evRevision) return;
    evReadFailed = true;
    if (!evData) {
      try {
        const saved = JSON.parse(localStorage.getItem(eventCacheKey()));
        const age = Date.now() - saved?.at;
        if (Number.isFinite(saved?.at) && age >= 0 && age <= 48 * 3600000 && usableEventFeed(saved.feed)) {
          evData = saved.feed;
          evFetchedAt = saved.at;
        }
      } catch (e) {}
    }
  }
  /* ★【更新】から呼ばれたときは、まん中の箱を出しません（ご指示・2026/11/13
       「天気の更新の時にポップアップのイベント表示が出るのはおかしいので、
         天気の更新の際にポップアップを出すのはやめてください」）。
       押したのは天気の取り直しなので、イベントの箱が出ると邪魔になります。 */
  if (evReadFailed) retainEventDays_(evData, evFetchedAt);
  if (!quiet) evBoot(); else evDotOnly_();
  if (tab === 'ev') render();
  if (tab === 'in') refreshShiftOutlook();
}

/** 受け取った日付をそのまま使い、古い夜の催しを今夜の候補に混ぜない。 */
function evForDate(date){
  let day = evData?.days?.find(day => day?.d === date && Array.isArray(day.list)) || null;
  if (date >= evNight() && !evData?.snapshot && window.TNProgramme) {
    day = window.TNProgramme.merge(date, day, evReadFailed ? '' : evData?.at);
  }
  if (!day || !evData?.snapshot) return day;
  const age = Date.now() - scheduledAt_(day.at);
  return age >= 0 && age <= 48 * 3600000 ? day : null;
}

function evToday(){
  const t = evNight();
  return evForDate(t);
}

/*
 * 何日のぶんかを、必ず題に出す（まーく様のご指示・2026/11/12）
 *   「これ、毎回日付を入れてもらえないと、
 *     いつのイベントか分かりません」
 *
 * ★ここは「きょう」とだけ書いていました。
 *   ところが、夜中の0時をまわると、スプシの営業日（朝6時まわり）と
 *   カレンダーの日付がずれます。そのため、出しているのが
 *   どの日のぶんなのか、まったく分からない形になっていました。
 * ★日付（曜日つき）は、どんなときも必ず出します。
 *   「きょう」と足すのは、営業日とぴったり同じときだけ。
 *   違う日のぶんを出しているのに「きょう」と書くのは、嘘になります。
 */
function evTitle(day){
  const n = evSplit(day).show.length;
  if (!day || !day.d) return 'イベント（' + n + '件）';
  const kyo = (day.d === evNight()) ? 'きょう ' : '';
  return kyo + fmtD(day.d) + ' のイベント（' + n + '件）';
}

/* ★日付は、一番目立たせます（ご指示・2026/11/12
     「〇〇のイベントの日付部分は、もっと目立たせてください」）。
     どの日のぶんかを取り違えると、空振りになるためです。 */
/**
 * 時刻が1つも分かっていないものは、出しません。
 *
 * ★まーく様のご指示（2026/11/13）
 *   「イベントですが、開演不明のものは、もう表示させないでください。
 *     見ても意味がありません」
 *
 * ★搬入（設営）は、もともと時刻を出しません。
 *   「公演は 11/14 から」のような、次の日の手がかりになるので残します。
 * ★消したものは、一番下に1行だけ名前を出します。
 *   黙って消すと、載っていないことに気づけません。
 */
/*
 * ★★★ このあと終わる催し（ご指摘・2026/12/08
 *   「iPhoneの最初の1画面に置くなら、私なら ①今いるエリアの候補2〜3件、
 *     ②『乗せた／乗せずに離脱』の記録、
 *     ③その時間に関係する乗り場規制・終演情報 の順です」）。
 *
 *   【記録】を開いたときに、いまから3時間のうちに終わる催しだけを
 *   1行ずつ出します。終演は、車を着ける時刻を決める材料です。
 *   いちいち【メニュー】→【イベント】を開かずに済みます。
 * ★終わった催しは出しません。無ければ、見出しごと出しません。
 * ★終演の分かっていない催しは、ここには出しません
 *   （時刻を決められないので、1画面目では じゃまになるだけです）。
 *   【イベント】の画面には、これまでどおり ぜんぶ出ています。
 */
const EV_SOON_H = 3;            /* いまから何時間先までを見るか */
function evSoonCard_(now){
  try {
    const d = evToday();
    if (window.TNProgramme) return window.TNProgramme.home(d, now);
    if (!d) return '';
    const t = new Date((now || new Date()).getTime() + 9 * 3600000);
    const mm = t.getUTCHours() * 60 + t.getUTCMinutes();
    const L = evSplit(d).show.filter(x=>x.k !== 'barasi' && x.k !== 'hanyu' && !x.g).map(function (x){
      const m = String(x.e || '').match(/(\d{1,2}):(\d{2})/);
      if (!m) return null;
      let e = Number(m[1]) * 60 + Number(m[2]);
      if (e < 7 * 60) e += 24 * 60;              /* 0〜6時は、その夜の続き */
      let c = mm; if (c < 7 * 60) c += 24 * 60;
      const left = e - c;
      if (left < 0 || left > EV_SOON_H * 60) return null;
      return { x: x, e: x.e, left: left };
    }).filter(Boolean).sort(function (a, b){ return a.left - b.left; });
    if (!L.length) return '';
    return '<div class="card"><h2>このあと終わる催し' +
      '<span class="nowk">' + EV_SOON_H + '時間以内</span></h2>' +
      '<p class="note">' + (evReadFailed ? esc(previousEventFeed()) + '<br>' : '') +
      '終演の時刻です。着ける時刻は、ご自分でお決めください。' +
      '（発表）＝会場が出していた時刻／（予定）＝こちらで見積もった時刻。</p>' +
      L.map(function (o){
        return '<div class="evsoon"><b>' + esc(o.e) +
          (o.x.g ? '（予定）' : '（発表）') + '</b>' +
          '<span class="vn">' + esc(o.x.v || '') + '</span>' +
          '<span class="nm">' + esc(o.x.t || '') + '</span>' +
          '<i>あと' + Math.round(o.left) + '分</i></div>';
      }).join('') + '</div>';
  } catch (e) { return ''; }
}

function evSplit(day){
  // 日付しか載っていない催事も、時間が未確認と分かる形で残す。
  return {show:Array.isArray(day?.list) ? day.list.filter(x=>x && x.v) : [], hid:[]};
}

function evTitleHTML(day){
  const n = evSplit(day).show.length;
  if (!day || !day.d) return 'イベント（' + n + '件）';
  /* ★当日と過去7日間は、赤い札で はっきり出します（ご指示・2026/11/12） */
  let kyo = '';
  if (day.d === evNight())              kyo = '<span class="evkyo">今日</span> ';
  else if (day.d === nextYmd(evNight())) kyo = '<span class="evkyo">明日</span> ';
  /* ★いま走っている夜のぶんは、そう分かるようにします（ご指摘・2026/12/08）。
       0時をまわると紙が「きょう・あす」に入れ替わり、走っている最中に
       その夜の公演が消えていました。朝7時までは、前の夜も残します。 */
  else if (day.d < evNight()) kyo = '<span class="evkyo pre">履歴</span> ';
  return kyo + '<span class="evday">' + esc(fmtD(day.d)) + '</span>' +
         '<span class="evcnt">のイベント（' + n + '件）</span>';
}

/*
 * 古いまま止まっていたら、黙らずに そう書く。
 * （日付を出すようにしたので、止まっていることにも気づけます）
 */
function evStale(day){
  if (!day || !day.d) return '';
  return (day.d < evNight()) ? '※最新の情報を取得できていません' : '';
}

/*
 * 催しの「時刻の行」を作る（ご指示・2026/11/12）
 *
 *  ★一番大きく出すのは 開演。着ける時刻は、下に小さく。
 *  ★バラシ（搬出）は、公演のあとの話なので「終演」を出します。
 *    「開演が分かりません」と書いても、意味がありません。
 *  ★搬入（設営）は、その日に公演がありません。
 *    時刻を1つも出しません（公演の時刻をくっつけない決まり）。
 *  ★分からないときは、時刻を1つも書きません。
 *    怪しい時刻は、空振りを生みます。
 */
function evTimeLine(x){
  if (x.k === 'hanyu') return '';
  /* ★開演は、分かっているかぎり必ず出します（ご指示・2026/11/12）。
     終演は、分かっていればその時刻。計算したものは「（予定）」。
     分からないときは「終演 不明」とだけ書きます。 */
  /* ★言い方は、会場に合わせます（2026/11/17）。
       USJは「開演・終演」ではなく「開園・閉園」です。
       ホールの言い方をそのまま当てると、別のものに見えます。 */
  const sw = esc(String(x.sk || '開演'));
  const ew = esc(String(x.ek || '終演'));
  const st  = x.s ? (esc(x.s) + ' ' + sw) : (sw + ' 不明');
  /*
   * ★★★ 終演は、3つに分けて書きます（ご指摘・2026/12/08
   *   「終演を『主催者発表』『サイトの推定』『不明』に分けること」）。
   *     ・会場が出していた時刻 … 「（発表）」
   *     ・こちらで見積もった時刻 … 「（予定）」（まーく様がお決めになった言い方）
   *     ・分からない … 「終演 不明」
   *   前は、発表された時刻に何も付いていなかったので、
   *   見積もりとの見分けが付きませんでした。
   */
  const end = x.e
    ? (ew + ' ' + esc(x.e) + (x.g ? '（予定）' : '（発表）'))
    : (ew + ' 不明');
  const dim = (!x.s && !x.e) ? ' evnone' : '';
  /* ★細い機種（320px）で「終演 21:00（予」「定）」と割れていました
       （2026/11/17）。ひとかたまりずつ、途中で折れないようにします。
     折り返すのは「開演」と「終演」のあいだだけになります。 */
  return '<div class="evgo' + dim + '">🎬 <span class="evgo1">' + st +
         '</span>　／　<span class="evgo1">' + end + '</span></div>';
}

/**
 * アーティストの公式リンク（ご指摘・2026/11/12）。
 * ★出すのは「公式」と言い切れるものだけです。
 *   調べられなかった催しには、1つも出しません（黙って消えるのではなく、
 *   そもそも書かないだけです。あて推量を並べないため）。
 */
function evArtHTML(x){
  const al = (x && x.al) ? x.al : [];
  if (!al.length) return '';
  const who = (al[0] && al[0].l === 'name') ? al[0].n : '';
  const links = al.filter(y => y && y.u);
  if (!links.length) return '';
  /* ★行を分けず、下の【詳しく見る】と同じ1行に並べます
       （ご指摘・2026/11/14「高さの隙間が広すぎる」）。
       1件につき1行 減るので、1画面に入る件数が増えます。 */
  return (who ? '<span class="evwho">🎤 ' + esc(who) + '</span>' : '') +
    links.map(y => '<a class="mini" href="' + esc(y.u) + '" target="_blank" rel="noopener">' +
      esc(y.l) + '</a>').join('');
}

/*
 * @param {boolean} slim  ふきだし（開いた瞬間に出る箱）で呼ぶときは true。
 *   ★ご指示・2026/11/17
 *     「ポップアップでの表示では、イベント数が見たいのがマストなので
 *       詳細は省き　詳細はページ内だけにしてください」
 *   箱は「何件あるか・どこで・何時か」を一目で見るためのものです。
 *   客層・話のタネ・席数・リンクまで入れると、
 *   1件で画面が埋まって、肝心の件数が見えなくなります。
 */
function evRows(day, slim){
  const sp = evSplit(day);
  if (!sp.show.length && !sp.hid.length) return '<div class="empty">該当データがありません</div>';
  if (!sp.show.length) return '<div class="empty">該当データがありません</div>' + evHidNote(sp.hid);
  /*
   * ★一番上に出すのは「開演の時刻」です
   *   （まーく様のご指示・2026/11/12）。
   *     「何時に車を着けるのかはこちらで判断するので、
   *       開演時間が一番重要なので、
   *       そこを履き違えないでください」
   *   ★前は「何時に車を着けるか」を大きく出していました。
   *     着ける時刻は、まーく様ご自身がお決めになるものなので、
   *     開演・終演を先に、大きく出します。
   *   ★着ける時刻の目安は、消さずに下に残します。
   *     判断の材料として、あったほうがよいからです。
   */
  /* ★種類ごとに大きな見出しを付け、その中は時間の早い順に並べます
       （ご指示・2026/11/13）
         「搬入なら、搬入と大きく見出しをつけて
           イベントなら、イベントと大きく見出しをつけて
           その他(バラシ)も合わせて
           カテゴリーごとの順番、かつ、時間が早い順に、毎回並び替えて」
     ★搬入は一番下に置きます。その日は公演が無く、お客は1人も来ないためです
       （記録用スプレッドシートの決まりと同じ）。 */
  const EV_ORDER = [
    { k: 'event',  n: '🎤 イベント' },
    { k: 'barasi', n: '🔧 バラシ（搬出）' },
    { k: 'hotel',  n: '🍽 ホテル宴会' },
    { k: 'hanyu',  n: '🚚 搬入（設営）' }
  ];
  const tmin = x => {
    const t = String(x.s || x.e || '');
    const m = /^(\d{1,2}):(\d{2})/.exec(t);
    return m ? (+m[1] * 60 + +m[2]) : 9999;     /* 時刻が無いものは、後ろへ */
  };
  let out = '';
  EV_ORDER.forEach(function (g){
    const rows = sp.show.filter(x => (x.k || 'event') === g.k)
      .slice().sort((a, b) => tmin(a) - tmin(b));
    if (!rows.length) return;
    out += '<div class="evgrp"><h3>' + esc(g.n) +
      '<span>' + rows.length + '件</span></h3>' +
      (g.k === 'hanyu'
        ? '<p class="note">搬入の予定です。公演日とは異なる場合があります。</p>' : '') +
      evCards(rows, slim) + '</div>';
  });
  return out + evHidNote(sp.hid);
}

/*
 * 催しの題。何も分かることが増えない題は、出しません
 * （ご指摘・2026/12/08「USJの、この営業時間、とだけ書かれてるのなんですか？」）。
 * ★会場の名前と、すぐ上の時刻で言い切っているものを、もう一度 書かない。
 * ★仕組みの側でも出さないように直しましたが、すでに置かれた
 *   イベントの紙には残っているので、画面の側でも落とします。
 */
const EV_T_NG = ['営業時間', '営業', '開園時間', '開館時間'];
function evTitleTxt_(x){
  const t = String((x && x.t) || '').trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t) || EV_T_NG.indexOf(t) !== -1) return '';
  return t;
}

/** 1件ずつの札（slim のときは、詳しいこととリンクを出しません） */
function evCards(list, slim){
  return list.map(x => `<div class="evrow">
    <!-- ★種類は、上の大きな見出しに出しています（ご指示・2026/11/13）。
           ここでくり返すと、字が増えるだけです。 -->
    <div class="evhead">${ledgerMap_(x.v)}</div>
    ${evTimeLine(x)}
    <!-- ★題の無い催し（USJなど）では、空の行を出しません
           （ご指摘・2026/12/08）。空の行でも、その分の余白は空きます。 -->
    ${evTitleTxt_(x) ? `<div class="evt">${esc(evTitleTxt_(x))}</div>` : ''}
    ${x.r ? `<div class="evsub">${esc(x.r)}</div>` : ''}
    ${slim ? '' : evDetail(x) + `<div class="evlinks evart">
      ${evArtHTML(x)}
      ${x.u ? `<a class="mini" href="${esc(x.u)}" target="_blank" rel="noopener">詳しく見る</a>` : ''}
    </div>`}
  </div>`).join('');
}

/* ------------------------------------------------------------
 *  1件ずつの 詳しいこと（ご依頼・2026/11/16）
 *
 *  ★まーく様のご依頼
 *    「イベント情報ですが、ポップアップではなく、ページ内であれば
 *      アーティスト情報や、客層、客数など
 *      もっとタクシーに必要となる詳細データを、載せて分かりやすく
 *      してもらえませんか？」
 *
 *  ★出すのは4つ。どれも「何をもとにした数か」が言えるものだけです。
 *    ・満席なら … 会場が公表している席数。**その日 何人来るかではありません**
 *    ・客層 … 見当です。そう書きます
 *    ・話のタネ … 車内での話の種
 *    ・ひかえる … 触れない方がよいこと
 *  ★台数の目安は出しません（ご判断・2026/10/16）。
 *  ★無いものは、その行ごと出しません。
 * ---------------------------------------------------------- */
/*
 * 言いかけで終わっている一言を、文の切れ目まで戻します。
 *
 *  ★ご指摘（2026/12/08）「話のタネが中途半端なのなぜですか？」
 *    Googleスクリプトの側で切らないように直しましたが、
 *    **前に作った控え**（言いかけのまま）が、しばらく残ります。
 *    その間も言いかけを出さないよう、画面の側でも戻します。
 *  ★短い一言（30字より短いもの）は、そのまま出します。
 */
function talkTrim_(v){
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (/[。！？!?…」』）)]$/.test(s)) return s;   /* ちゃんと終わっている */
  if (s.length < 30) return s;                    /* 短い一言は そのまま */
  const m = s.match(/^[\s\S]*[。！？!?]/);        /* ①句点まで戻す */
  if (m && m[0].length >= 20) return m[0];
  const i = s.lastIndexOf('、');                  /* ②読点まで戻して「…」 */
  if (i >= 20) return s.slice(0, i) + '…';
  return s + '…';                                 /* ③どちらも無ければ「…」 */
}

function evDetail(x){
  const rows = [];
  if (x.cap > 0) {
    rows.push(['満席なら', Number(x.cap).toLocaleString('ja-JP') + '人' +
      '<i class="evnote">会場の席数です。その日の人数ではありません</i>', 'cap']);
  }
  /* ★どれも、言いかけで終わらせません（talkTrim_） */
  const au = talkTrim_(x.au), kn = talkTrim_(x.kn), av = talkTrim_(x.av);
  if (au) rows.push(['客層', esc(au) + '<i class="evnote">見当です</i>', 'au']);
  if (kn) rows.push(['話のタネ', esc(kn), 'kn']);
  if (av) rows.push(['ひかえる', esc(av), 'av']);
  if (!rows.length) return '';
  return '<div class="evdet">' + rows.map(function (r){
    return '<div class="evdr ' + r[2] + '"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
  }).join('') + '</div>';
}

/** 時刻が分からず、出さなかったもの（名前だけ1行） */
function evHidNote(hid){
  if (!hid || !hid.length) return '';
  return '<div class="evhid">時刻が分からないため、出していないもの：' +
    hid.map(x => esc(x.v || '') + (x.k === 'barasi' ? '（バラシ）' : '')).join('・') +
    '</div>';
}

/*
 * 📱 LINEに送る（ご指示・2026/11/23）
 *   「イベント情報ですが、lineに送る、という機能も追加して
 *     自分のlineメッセージへ、公式lineから、自分宛のメッセージへ
 *     送れるようにしてほしいです」
 *
 * ★届くのは、まーく様の個人LINEです。グループへは1文字も出ません。
 * ★だから、出すのも まーく様の画面だけです。
 *   ほかの方の送り先（LINEのID）は、こちらでは分からないためです。
 * ★押すと別のページが一瞬ひらいて、「送りました」とだけ出ます。
 *   受け口は Google のログインが要るので、この形になります。
 */
function evLineBtn(which){
  if (!(ME.profile && ME.profile.is_admin)) return '';
  if (!gasInfo || !gasInfo.exec) return '';
  const u = gasInfo.exec + (gasInfo.exec.indexOf('?') === -1 ? '?' : '&') +
            'line=1&d=' + encodeURIComponent(which);
  /* ★開けないときの逃げ道を、その場に書きます（ご指摘・2026/12/08
       「lineに送るを試しても上手く動作しませんでした」）。
     この札は Google の受け口をブラウザで開くので、
     ログインでつまずくと 何も起きなかったように見えます。
     公式LINEに 🎪 と送れば、ログインは1つも要りません。 */
  /*
   * ★★★新しいページを開く形を、やめました（2026/12/08）。
   *   iPhone では その新しいページが開かないことがあり、
   *   押しても GAS まで届かず、**何も起きなかった**ようにしか
   *   見えませんでした（実際に、届いていませんでした）。
   *   受け口は ログイン無しで開けるので、この画面から直に呼んで、
   *   結果を すぐ下に出します。
   */
  return '<button class="btn ghost evline" type="button" data-evline="' +
         esc(which) + '">📱 ＊LINEに送る</button>' +
         '<span class="evlinen" id="evlineMsg-' + esc(which) + '">' +
         'LINEは従来の配信分のみです。追加の公式予定はこの画面で確認してください' +
         '<a class="mini" href="' + esc(u) + '" target="_blank" rel="noopener">' +
         '別の画面で開く</a></span>';
}

/* 送る中身（押したときに動きます） */
let evLineBusy_ = false;
function evLineGo_(which){
  if (evLineBusy_) return;
  const box = document.getElementById('evlineMsg-' + which);
  const say = function (t){ if (box) box.textContent = t; };
  if (!gasInfo || !gasInfo.exec) { say('受け口が分かりません。公式LINEに 🎪 と送ってください'); return; }
  evLineBusy_ = true;
  say('送っています…');
  const u = gasInfo.exec + (gasInfo.exec.indexOf('?') === -1 ? '?' : '&') +
            'line=1&r=1&d=' + encodeURIComponent(which);
  /* ★こけても黙らせません。理由を そのまま出します。 */
  fetch(u, { cache: 'no-store' })
    .then(function (r){ return r.text(); })
    .then(function (t){
      const a = String(t || '').split('\n');
      say((a[0] === 'OK' ? '📱 ' : '⚠️ ') +
          (a.slice(1).join(' ').trim() || '返事がありませんでした'));
    })
    .catch(function (e){
      say('⚠️ 届きませんでした（' + ((e && e.message) || e) +
          '）。公式LINEに 🎪 と送ってください');
    })
    .then(function (){ evLineBusy_ = false; });
}

function paneEv(){
  const active = eventDates_().includes(selectedEventDate_) ? selectedEventDate_ : evNight();
  const intro = leadCard('ev') + eventDayButtons_(active) +
    (evData?.snapshot ? '<p class="note">下見用の配信記録です。予定は変更される場合があります。</p>' : '');
  if (active !== evNight()) return intro + pastEventCard_(active);
  if (window.TNProgramme && !evData?.snapshot) return intro + window.TNProgramme.board();
  const d = evToday();
  const at = d?.at || evData?.at || '';
  /* ★「今日はもう表示しない」を押した人も、ここから出し直せます
       （ご指示・2026/11/11「今日のお知らせをオフにした人も
         再度見れる形にしてください」）。 */
  const hid = evHiddenToday();
  if (!d) {
    const reason = evData?.snapshot ? 'この日の配信記録はありません。' : evReadFailed ? (evData ? '前回のデータにこの営業日の情報はありません。' : 'イベント情報を取得できませんでした。') :
      (evData ? 'この営業日のイベント情報はまだ届いていません。' : 'イベント情報を読み込んでいます。');
    return intro + `<div class="card"><h2>${esc(fmtD(evNight()))} のイベント</h2>
      <p class="note">${reason}${evReadFailed && evData ? ' ' + esc(previousEventFeed()) : ''}${at ? ' データ更新 ' + esc(at) : ''}</p></div>` + evNextCard();
  }
  return intro + `<div class="card"><h2>${evTitleHTML(d)}</h2>
    <p class="note">${evReadFailed ? '<b class="evold">' + esc(previousEventFeed()) + '</b><br>' : ''}
      <b>開演・終演時刻</b>と、会場に着く目安を表示します。
      ${at ? 'データ更新 ' + esc(at) : ''}</p>
    <div class="actions">
      <button class="btn ghost" id="evAgain">イベント通知を再表示</button>
      ${evLineBtn('today')}
      ${hid ? '<span class="note">今日の自動通知はオフです。手動で再表示できます。</span>' : ''}
    </div>
    ${evRows(d)}</div>` + evNextCard();
}

/**
 * 次の日のぶん。
 *
 * ★ご指摘（2026/11/13）
 *   「なんで、イベントページ開いたら同じ日付が2つあるのですか？」
 *   2枚目を days[1] に決め打ちしていました。
 *   1枚目が days[1] だった日は、同じ日が2回出ていました。
 *   日付で翌日を選ぶので、未着の日や順不同の一覧でも取り違えません。
 */
function evNextCard(){
  const nx = evForDate(nextYmd(evNight()));
  if (!nx) return '';
  /* ★あすのぶんは、たたんだ状態で出します（ご指示・2026/12/08
       「できる限りスクロールせず、1画面でまとまった情報を」）。
     きょうのぶんと2枚そろうと、3,000pxを超えていました。 */
  return '<div class="card"><h2>' + evTitleHTML(nx) + '</h2>' +
    '<div class="actions">' + evLineBtn('tomorrow') + '</div>' +
    evRows(nx) + '</div>';
}

/* ============================================================
 *  フィードバック（自由に書いて送れる所）
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「フィードバックページも導入して(自由形式)
 *        そのフィードバックを読み取ったら、自動で改良し、
 *        変更前に、僕に最終確認をとる形にして、
 *        プレビュー用ページの作成も作るようにしてください」
 *
 *  ★書いたものは台帳の棚（feedback）にたまります。
 *    まーく様は【管理】の画面で、ぜんぶ読めます。
 *  ★棚がまだ無いときは、そうと出します。黙って消しません。
 * ========================================================== */
let fbText = '';

function paneFb(){
  return leadCard('fb') + `<div class="card"><h2>フィードバック</h2>
    <p class="note">使いにくい操作や、追加してほしい機能をお知らせください。</p>
    <div class="grid">
      <div class="f w6"><label>ご意見・ご要望（2,000字以内）</label>
        <textarea class="ja" id="fb" rows="5"
          placeholder="例）乗り場ごとに、待ち時間を10分単位で見たい">${esc(fbText)}</textarea></div>
    </div>
    <div class="actions">
      <button class="btn" id="fbSend">送る</button>
      ${msgHTML('msg')}
    </div>
    <p class="note">表示名と内容が管理者に共有されます。</p>
  </div>`;
}

async function fbSend(){
  const t = String($('#fb') ? $('#fb').value : '').trim();
  if (!t) { bad('内容を入力してください。'); return; }
  if (t.length > 2000) { bad('2,000字以内で入力してください。'); return; }
  try {
    const { error } = await db.from('feedback').insert({
      user_id: ME.user.id, who: (ME.profile && ME.profile.display_name) || '', body: t
    });
    if (error) {
      /* 棚がまだ無いときは、そうと伝えます。黙って捨てません */
      const m = String(error.message || '');
      bad(/relation|does not exist|schema cache/i.test(m)
          ? 'フィードバックの保存先が未設定です。管理者にお知らせください。'
          : jaError(error));
      return;
    }
    fbText = '';
    ok('フィードバックを送信しました。');
  } catch (e) { bad(jaError(e)); }
}

/* ---- ポップアップ ---- */
function evHiddenToday(){
  try { return localStorage.getItem(EV_KEY) === evNight(); } catch (e) { return false; }
}
function evHideToday(){
  try { localStorage.setItem(EV_KEY, evNight()); } catch (e) {}
  /* ★「もう表示しない」にしたら、赤い丸も消します（ご指示・2026/11/16
       「もう表示しないにチェックした場合は、赤丸も消してください」）。
     出さないと決めたものに印が付いたままだと、見落としたように見えます。 */
  evSeeToday();
}

/* ------------------------------------------------------------
 *  イベントの「見た」を、その夜のぶんだけ覚えます
 *  （ご指示・2026/11/16「新着の赤丸は、その日に1回確認(既読)したら、
 *    もう赤丸は付けないでください」）
 *
 *  ★前は、催しが1件でもあれば いつでも赤い丸が出ていました。
 *    開き直すたびに付き直すので、見たのかどうか分かりませんでした。
 *  ★日が変わると（夜のくくりが変わると）、また出ます。
 * ---------------------------------------------------------- */
const EV_SEEN_KEY = 'tsukemachi.ev.seen';
function evSeenToday(){
  try { return localStorage.getItem(EV_SEEN_KEY) === evNight(); } catch (e) { return false; }
}
function evSeeToday(){
  try { localStorage.setItem(EV_SEEN_KEY, evNight()); } catch (e) {}
  const d = document.getElementById('evDot');
  if (d) d.hidden = true;
  menuDot();
}
/* 箱は出さず、赤い点だけを付け直します（【更新】のとき） */
function evDotOnly_(){
  try {
    const d = evToday();
    const n = (d && d.list) ? d.list.length : 0;
    const dot = document.getElementById('evDot');
    if (dot) dot.hidden = !n || evSeenToday();
    menuDot();
  } catch (e) {}
}
function evBoot(){
  try {
    const d = evToday();
    const n = (d && d.list) ? d.list.length : 0;
    const dot = document.getElementById('evDot');
    if (dot) dot.hidden = !n || evSeenToday();
    menuDot();
    if (!ME || !n || evHiddenToday()) return;
    const live=d.list.filter(x=>!x.old&&(!evReadFailed||x.official));
    if(live.length)evPopup({...d,list:live});
  } catch (e) {}
}
function evPopup(d, opener = document.activeElement){
  if (document.getElementById('eventNotice')) return;
  const box = document.createElement('dialog');
  box.id = 'eventNotice';
  box.className = 'modal event-notice';
  box.setAttribute('aria-labelledby', 'eventNoticeTitle');
  box.setAttribute('aria-modal', 'true');
  const stale = evReadFailed ? previousEventFeed() :
    evData?.snapshot ? '下見用 ・ ' + d.at + ' 時点の配信予定' : evStale(d);
  box.innerHTML = `<div class="modalbox">
    <div class="event-notice-head">
      <h2 id="eventNoticeTitle">${evTitleHTML(d)}</h2>
      <button type="button" class="btn" id="evClose" autofocus>閉じる</button>
    </div>
    <div class="modalbody" tabindex="0" role="region" aria-label="イベントの概要">
      ${stale ? `<p class="note evold">${esc(stale)}</p>` : ''}
      ${evRows(d, true)}
    </div>
    <div class="modalfoot">
      <label class="mchk"><input type="checkbox" id="evHide"> 今日はもう表示しない</label>
      <button class="mini" type="button" id="evListLink" data-t="ev">イベント一覧を見る</button>
    </div>
  </div>`;
  const closeBtn = box.querySelector('#evClose');
  const listBtn = box.querySelector('#evListLink');
  const hideToday = box.querySelector('#evHide');
  hideToday.defaultChecked = evHiddenToday();
  function dismiss(followList = false){
    if (!box.isConnected) return;
    if (hideToday.checked !== hideToday.defaultChecked) {
      if (hideToday.checked) evHideToday();
      else if (evHiddenToday()) { try { localStorage.removeItem(EV_KEY); } catch (e) {} }
    }
    if (typeof box.close === 'function') box.close();
    box.remove();
    document.body.classList.toggle('modalon', !!document.querySelector('.modal'));
    if (followList) {

      requestAnimationFrame(() => document.getElementById('evAgain')?.focus({preventScroll:true}));
    } else {
      const previous = opener?.isConnected ? opener : document.getElementById(opener?.id);
      const target = previous && previous !== document.body ? previous :
        document.querySelector('#tabs [aria-current="page"]');
      target?.focus({preventScroll:true});
    }
  }
  closeBtn.onclick = () => dismiss();
  listBtn.onclick = () => dismiss(true);
  box.addEventListener('click', e => { if (e.target === box) dismiss(); });
  box.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dismiss(); }
    if (e.key === 'Tab' && ((e.shiftKey && e.target === closeBtn) || (!e.shiftKey && e.target === listBtn))) {
      e.preventDefault();
      (e.shiftKey ? listBtn : closeBtn).focus();
    }
  });
  document.body.appendChild(box);
  /* ★ふきだし（この箱）が出ているあいだは、固定ボタンを出しません
       （ご指示・2026/11/12「ポップアップの時は表示しないでください」）。
       箱の上に重なって、読むのも押すのも邪魔になるためです。 */
  document.body.classList.add('modalon');
  if (typeof box.showModal === 'function') box.showModal();
  else box.setAttribute('open', '');
  closeBtn.focus({preventScroll:true});
}

/* ★イベントの紙と、受け口の住所を 読みます。
     住所は【仕掛けを起こす】のボタンに使います（ご指示・2026/11/13）。 */
async function bootLoad(){
  await gasLoad();
  await loadEv();
}
if (typeof document !== 'undefined' && document.addEventListener) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootLoad);
  else bootLoad();
}
