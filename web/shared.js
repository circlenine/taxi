if (typeof Element!=='undefined' && !Element.prototype.replaceChildren) {
  Object.defineProperty(Element.prototype,'replaceChildren',{writable:true,configurable:true,value:function(...nodes){
    const frag=document.createDocumentFragment();
    frag.append(...nodes);
    this.textContent='';
    this.appendChild(frag);
  }});
}
/* 共通処理：Supabase接続・ログイン確認・書式 */

// この台帳はパスワードでログインする。以前のメールから届いた認証情報を履歴に残さない。
const rejectedAuthLink = (() => {
  if (typeof location === 'undefined' || !location.href) return false;
  const url = new URL(location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const fields = ['access_token', 'refresh_token', 'token_hash', 'code', 'error_code', 'error_description'];
  const authTypes = ['recovery', 'signup', 'invite', 'magiclink', 'email', 'email_change'];
  function isAuth(params) {
    return fields.some(key => params.has(key)) || authTypes.includes(params.get('type'));
  }
  const inQuery = isAuth(url.searchParams);
  const inHash = isAuth(fragment);
  if (!inQuery && !inHash) return false;
  if (inQuery) {
    for (const key of [...fields, 'type', 'token', 'token_type', 'expires_at', 'expires_in', 'error']) {
      url.searchParams.delete(key);
    }
  }
  if (inHash) url.hash = '';
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  return true;
})();

const db = (() => {
  try {
    return window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
  } catch (error) {
    // 通信が切れた状態で認証ライブラリを取得できなかった場合。
    // A cellular handoff can fail the script request before the offline event.
    window.addEventListener('online', () => location.reload(), { once: true });
    if (document.getElementById('loginGuide')) return null;
    document.body.innerHTML = '<div class="boot">台帳を読み込めませんでした。通信状況を確認してから、もう一度お試しください。<br><button type="button" class="mini" id="retryLoad">再読み込み</button></div>';
    document.getElementById('retryLoad').addEventListener('click', () => location.reload());
    throw error;
  }
})();

/* ログインしていなければログイン画面へ。戻り値は { session, profile } */
async function readWithTimeout_(request, ms = 15000){
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  if (controller && typeof request.abortSignal === 'function') request = request.abortSignal(controller.signal);
  let timer;
  try {
    return await Promise.race([request, new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller?.abort();
        const error = new Error('読み込みがタイムアウトしました。');
        error.name = 'TimeoutError';
        reject(error);
      }, ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

// 自動でやり直すのはセッションとプロフィールの読み取りだけ。
// 保存・認証情報の送信や、権限が拒否された操作は再送しない。
function temporaryAccountError_(error) {
  const status = Number(error?.status);
  if (status >= 400) return status === 408 || status === 429 || (status >= 500 && status < 600);
  return status === 0 || error?.isAcquireTimeout === true ||
    error?.name === 'NavigatorLockAcquireTimeoutError' ||
    ['TimeoutError','AuthRetryableFetchError','NetworkError','AbortError'].includes(error?.name) ||
    /failed to fetch|load failed|network ?error|network request failed|fetch failed|timed? ?out/i.test(error?.message || '');
}

function accountDenied_(error) {
  return [401,403].includes(Number(error?.status)) ||
    ['session_not_found','session_expired','refresh_token_not_found','refresh_token_already_used',
     'user_banned','user_not_found','bad_jwt','PGRST301','PGRST303'].includes(error?.code);
}

function waitForConnection_(ms, signal) {
  return new Promise(resolve => {
    let timer;
    const finish = () => {
      clearTimeout(timer);
      window.removeEventListener('online', wake);
      window.removeEventListener('pageshow', wake);
      window.removeEventListener('focus', wake);
      document.removeEventListener('visibilitychange', wake);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const wake = () => {
      if (!document.hidden && navigator.onLine !== false) return finish();
      // Safari may miss "online" while suspended. Check only the local flag
      // until connectivity returns. Do not poll a server while offline.
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(wake, 30000);
    };
    if (signal?.aborted) return finish();
    window.addEventListener('online', wake);
    window.addEventListener('pageshow', wake);
    window.addEventListener('focus', wake);
    document.addEventListener('visibilitychange', wake);
    signal?.addEventListener('abort', finish, {once:true});
    if (ms != null) timer = setTimeout(wake, ms);
  });
}

async function readAccount_(request, pending, signal) {
  const delays = [1200, 3500, 10000, 30000, 120000];
  let attempt = 0;
  while (!signal?.aborted) {
    try {
      const result = await readWithTimeout_(request());
      if (!result.error) return result;
      if (result.status != null && result.error.status == null) {
        const problem = new Error(result.error.message);
        problem.status = result.status;
        problem.code = result.error.code;
        throw problem;
      }
      throw result.error;
    } catch (error) {
      if (signal?.aborted) return null;
      if (typeof window === 'undefined' || accountDenied_(error) || !temporaryAccountError_(error)) throw error;
      pending();
      // 通信断・非表示時は復帰を待つ。長時間の障害時は最短でも2分おき。
      const ms = delays[Math.min(attempt++, delays.length - 1)];
      await waitForConnection_(ms, signal);
    }
  }
  return null;
}

// Supabase owns the only copy of the session. This marker contains no user
// identifier or credential. It only allows a short settling period on resume.
const sessionHintKey_='tn.session.seen.v1';
const sessionChangeKey_='tn.session.change.v1';
function hadSession_(){
  try{return localStorage.getItem(sessionHintKey_)==='1'}catch(_){return false}
}
function sessionHint_(active,interactive=false){
  try{
    if(active)localStorage.setItem(sessionHintKey_,'1');
    else localStorage.removeItem(sessionHintKey_);
    // Signal an explicit change even if the previous account was signed in.
    // No ID or credential is copied and no permanent change history is kept.
    if(interactive){
      localStorage.setItem(sessionChangeKey_,'changed');
      localStorage.removeItem(sessionChangeKey_);
    }
  }catch(_){}
}
function preferPersistentStorage_(){
  if(typeof navigator==='undefined' || !navigator.storage?.persist || !navigator.storage.persisted)return;
  // Skip browsers that can add a separate permission prompt to every login.
  if(/Firefox\//.test(navigator.userAgent||''))return;
  try{
    const key='tn.storage.attempt.v1';
    if(localStorage.getItem(key))return;
    localStorage.setItem(key,'1');
    Promise.resolve(navigator.storage.persisted())
      .then(already=>already || navigator.storage.persist()).catch(()=>{});
  }catch(_){}
}
async function resumeSession_(pending,signal){
  let result=await readAccount_(()=>db.auth.getSession(),pending,signal);
  for(const ms of [250,950]){
    if(signal?.aborted || result?.data?.session || !hadSession_())break;
    if(navigator.onLine===false)pending();
    await waitForConnection_(ms,signal);
    if(signal?.aborted)return null;
    if(!hadSession_())return result;
    result=await readAccount_(()=>db.auth.getSession(),pending,signal);
  }
  if(result && !result.data?.session && !signal?.aborted)sessionHint_(false);
  return result;
}
function watchAccount_(id) {
  const guard = new AbortController();
  if (typeof window === 'undefined') return guard;
  function leave(signedOut) {
    if (guard.signal.aborted) return;
    guard.abort();
    document.documentElement.style.visibility = 'hidden';
    if (signedOut) { sessionHint_(false);location.replace('/login'); }
    else location.reload();
  }
  window.addEventListener('storage',event=>{
    // Fallback for browsers without BroadcastChannel or a suspended SDK.
    if(event.key===null || (event.key===sessionChangeKey_ && event.newValue==='changed')) leave(false);
  });
  // iOS may suspend the page for hours. Ask the SDK to resume once; do not
  // perform a competing token rotation or replay a password from the page.
  let activeCheck=false, scheduled=null;
  const resume=async()=>{
    if(!guard.profile || activeCheck || guard.signal.aborted || document.hidden || navigator.onLine===false)return;
    activeCheck=true;
    try{
      const current=await resumeSession_(()=>{},guard.signal);
      if(guard.signal.aborted)return;
      const next=current?.data?.session?.user;
      if(!next)return leave(true);
      if(next.id!==id || !next.email || next.is_anonymous)return leave(false);
      // Recheck membership on foreground, including a changed or removed profile.
      const profile=await readAccount_(
        ()=>db.from('profiles').select('id,is_admin').eq('id',id).maybeSingle(),()=>{},guard.signal);
      if(guard.signal.aborted)return;
      if(profile?.data?.id!==id || !!profile.data.is_admin!==!!guard.profile.is_admin)return leave(false);
      // The profile read may have waited for a connection while another tab
      // changed accounts. Check the SDK again without rotating tokens ourselves.
      const final=await resumeSession_(()=>{},guard.signal);
      if(guard.signal.aborted)return;
      const user=final?.data?.session?.user;
      if(!user)return leave(true);
      if(user.id!==id || !user.email || user.is_anonymous)leave(false);
    }catch(e){
      // A denial must hide the old view. A transient read error is not a logout.
      if(accountDenied_(e))leave(false);
    }finally{activeCheck=false;}
  };
  db.auth.onAuthStateChange?.((event, current) => {
    if (event === 'SIGNED_OUT') return leave(true);
    if (current?.user && (current.user.id !== id || current.user.is_anonymous)) return leave(false);
    // Keep the SDK callback synchronous. Refreshing an active tab also checks
    // membership when there was no background/foreground transition.
    if(!guard.profile || guard.signal.aborted || activeCheck || scheduled!==null)return;
    if(event==='TOKEN_REFRESHED' || event==='USER_UPDATED'){
      scheduled=setTimeout(()=>{scheduled=null;resume();},0);
    }
  });
  guard.signal.addEventListener('abort',()=>clearTimeout(scheduled),{once:true});
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',resume);
  // 戻る操作で別の利用者の古い画面を表示しない。
  window.addEventListener('pagehide', e => {
    if (e.persisted) document.documentElement.style.visibility = 'hidden';
  });
  window.addEventListener('pageshow', e => { if (e.persisted) leave(false); });
  return guard;
}

async function requireLogin() {
  let guard;
  function pending() {
    const boot = document.getElementById('boot');
    if (!boot || boot.querySelector('[data-reconnect]')) return;
    const msg = document.createElement('p');
    msg.dataset.reconnect = 'true';
    msg.setAttribute('role', 'status');
    msg.textContent = '通信の回復を待っています。接続後に自動で再開します。';
    const retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'btn'; retry.textContent = '再読み込み';
    retry.addEventListener('click', () => location.reload());
    boot.replaceChildren(msg, retry);
  }
  try {
    const data = (await resumeSession_(pending))?.data;
    const session = data && data.session;
    if (!session) { location.replace('/login'); return null; }
    if (!session.user?.id) throw new Error('Missing profile identifier');
    guard = watchAccount_(session.user.id);
    const profileResult = await readAccount_(
      () => db.from('profiles').select('id,display_name,title,is_admin').eq('id', session.user.id).maybeSingle(),
      pending, guard.signal);
    if (guard.signal.aborted || !profileResult) return null;
    // 再接続までに別タブでログアウトや利用者変更があった場合も再確認。
    const current = await resumeSession_(pending, guard.signal);
    if (guard.signal.aborted || !current) return null;
    const active = current.data?.session;
    if (!active) { location.replace('/login'); return null; }
    if (active.user?.id !== session.user.id) { location.reload(); return null; }
    // Never render business records for an account missing its registered profile.
    // A network or read error is handled separately and does not revoke a valid session.
    if (!profileResult.data || profileResult.data.id !== session.user.id || !active.user.email || active.user.is_anonymous) {
      const host = document.getElementById('boot') || document.body;
      host.replaceChildren();
      const msg = document.createElement('p');
      msg.textContent = '登録情報を確認できませんでした。管理者にご確認ください。';
      const retry = document.createElement('button');
      retry.type = 'button'; retry.className = 'btn'; retry.textContent = '再読み込み';
      retry.addEventListener('click', () => location.reload());
      const exit = document.createElement('button');
      exit.type = 'button'; exit.className = 'btn'; exit.textContent = 'ログイン画面へ戻る';
      exit.addEventListener('click', async () => {
        try {
          const {error}=await db.auth.signOut({scope:'local'});
          if(error) throw error;
          sessionHint_(false,true);
          if(!guard.signal.aborted)location.replace('/login');
        } catch (_) { msg.textContent='ログアウトできませんでした。通信環境をご確認ください。'; }
      });
      host.append(msg,retry,exit);
      return null;
    }
    guard.profile=profileResult.data;
    sessionHint_(true);preferPersistentStorage_();
    return { session:active, user:active.user, profile:profileResult.data, accountSignal:guard.signal };
  } catch (error) {
    if (guard?.signal.aborted) return null;
    const boot = document.getElementById('boot');
    if (boot) {
      boot.replaceChildren();
      const message = document.createElement('p');
      const denied=accountDenied_(error);
      message.textContent = denied
        ? 'ログインの有効期限または利用権限を確認できませんでした。再読み込みしても解決しない場合は、ログインし直してください。'
        : 'アカウントを確認できませんでした。通信が戻ったら再読み込みしてください。';
      const retry = document.createElement('button');
      retry.className = 'btn'; retry.type = 'button'; retry.textContent = '再読み込み';
      retry.addEventListener('click', () => location.reload());
      boot.append(message, retry);
      if(denied){
        const exit=document.createElement('button');
        exit.type='button';exit.className='btn';exit.textContent='ログアウトしてログイン画面へ';
        exit.addEventListener('click',event=>signOut(event));
        boot.append(exit);
      }
    }
    return null;
  }
}

async function signOut(event) {
  // 失敗時は有効なセッションが残り得るため、ログイン画面に遷移させない。
  if (signOut.pending) return;
  const button = event?.currentTarget;
  signOut.pending = true;
  if (button) button.disabled = true;
  try {
    const { error } = await db.auth.signOut({scope:'local'});
    if (error) throw error;
    if (typeof sessionHint_==='function')sessionHint_(false,true);
    if (document.documentElement.style.visibility !== 'hidden') location.replace('/login');
  } catch (_) {
    window.alert('ログアウトが完了していません。通信状況を確認して、もう一度ログアウトしてください。');
  } finally {
    if (button) button.disabled = false;
    signOut.pending = false;
  }
}

/* ---- 書式・計算 ---- */
const pad  = n => String(n).padStart(2, '0');
const yen  = n => '¥' + Math.round(n).toLocaleString('ja-JP');
const fmtT = d => { const h = Math.floor(d + 1e-9); let m = Math.round((d - h) * 60); return pad(m === 60 ? h + 1 : h) + ':' + pad(m === 60 ? 0 : m); };
const WD   = ['日','月','火','水','木','金','土'];
function fmtD(s){ const [y,m,d] = s.split('-').map(Number); return `${m}/${d}(${WD[new Date(y,m-1,d).getDay()]})`; }

/* 「2530」「25:30」「1:30」「1330」どれでも読む。0〜6時は翌日(24時以降)扱い */
function parseT(str){
  if (str === null || str === undefined) return null;
  const s = String(str).normalize('NFKC').trim().replace(/[：.]/g, ':');
  const parts = /^(\d{1,2}):(\d{1,2})$/.exec(s);
  let h, m;
  if (parts) { h = Number(parts[1]); m = Number(parts[2]); }
  else if (/^\d{3,4}$/.test(s)) { h = Number(s.slice(0,-2)); m = Number(s.slice(-2)); }
  else if (/^\d{1,2}$/.test(s)) { h = Number(s); m = 0; }
  else return null;
  if (m > 59) return null;
  /* ★0時〜6時に入れた時刻は、その夜の続き（24時以降）として数えます。
       まーく様のご指示（2026/11/11）
         「0時～11時ではなく、0時～06時に入力した時刻としてください」
     乗務の終わりは朝6時なので、6時すぎは そのまま朝の時刻にします。
     6時をまわって上がった日は「3020」のように、24時すぎの書き方で
     そのまま入れられます（32時まで入ります）。 */
  if (h + m / 60 <= 6) h += 24;
  if (h > 32) return null;
  return h + m / 60;
}

/* ------------------------------------------------------------
 *  空いている欄は「不明」としてあつかう
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「また、不明点は抜かしてもよい。」
 *      「空白部分は「不明」扱いにしてください」
 *
 *  ★0分・0円と「不明」は、まったく別ものです。
 *    「待ち0分（即乗せ）」は立派な記録。
 *    「不明」を0として数えると、平均も時間単価も狂います。
 *    だから、数えるときは「不明」を外します。
 * ---------------------------------------------------------- */
const UNK = '不明';
const isUnk  = v => (v === null || v === undefined || v === '');
const showT   = v => isUnk(v) ? UNK : fmtT(v);
const showMin = v => isUnk(v) ? UNK : (v + '分');
const showYen = v => isUnk(v) ? UNK : yen(v);
const showTxt = v => (v === null || v === undefined || String(v).trim() === '') ? UNK : String(v);
/* 数えるときに使えるか（不明なものは外す） */
const hasDep  = r => !isUnk(r.dep);
const hasFare = r => !isUnk(r.fare);
const hasMin  = r => !isUnk(r.wait) && !isUnk(r.ride);

/* 時間単価：待ち時間まで込みの1時間あたりの実入り。
   ★金額か分数が「不明」なら、出しません（0ではなく「—」になります） */
const rate = r => {
  if (!hasFare(r) || !hasMin(r)) return 0;
  const t = (+r.wait || 0) + (+r.ride || 0);
  return t > 0 ? r.fare / t * 60 : 0;
};

/*
 * その日の営業曜日（まーく様のご指示・2026/11/12「16:00に変えてください」）
 *
 *   16:00〜翌15:59 を、同じ1日として数えます。
 *   15:59 までは「前の日」のあつかいです。
 *   ★スプシ（記録用）と、同じ数え方にそろえてあります。
 *     ずれていると、帰ってから入れた記録が
 *     スプシと台帳で ちがう日に入ってしまいます。
 */
function bizToday(now = new Date()){
  return new Date(now.getTime() + (9 - 16) * 3600000).toISOString().slice(0, 10);
}
const today = bizToday;

/* ------------------------------------------------------------
 *  営業曜日の区分（記録用スプレッドシートと同じ分け方・ご指示 2026/11/12）
 *    平日 ／ 金＋祝前日 ／ 土曜 ／ 日＋祝日
 *
 *  ★色を分けるのは、売上の出方がまるで違うからです。
 *    曜日を混ぜて平均すると、どの数字も当てになりません。
 * ---------------------------------------------------------- */
const JP_HOLIDAYS = [
  /* 2026年 */
  '2026-01-01','2026-01-12','2026-02-11','2026-02-23','2026-03-20',
  '2026-04-29','2026-05-03','2026-05-04','2026-05-05','2026-05-06',
  '2026-07-20','2026-08-11','2026-09-21','2026-09-22','2026-09-23',
  '2026-10-12','2026-11-03','2026-11-23',
  /* 2027年 */
  '2027-01-01','2027-01-11','2027-02-11','2027-02-23','2027-03-21','2027-03-22',
  '2027-04-29','2027-05-03','2027-05-04','2027-05-05',
  '2027-07-19','2027-08-11','2027-09-20','2027-09-23',
  '2027-10-11','2027-11-03','2027-11-23'
];
// 公表済みの日付を優先。未公表年は現行の祝日ルールで推定する。
// https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
const jpCalendar_ = new Set(JP_HOLIDAYS);
const jpYears_ = new Set(JP_HOLIDAYS.map(d => Number(d.slice(0, 4))));
function addHolidayYear_(y){
  if (!Number.isInteger(y) || y < 2007 || y > 2099 || jpYears_.has(y)) return;
  jpYears_.add(y);
  const fmt = t => new Date(t).toISOString().slice(0, 10);
  const day = 86400000;
  const fixed = new Set();
  const add = (m,d) => fixed.add(Date.UTC(y, m - 1, d));
  const monday = (m,n) => 1 + (8 - new Date(Date.UTC(y,m-1,1)).getUTCDay()) % 7 + 7 * (n - 1);
  const equinox = base => Math.floor(base + .242194 * (y - 1980) - Math.floor((y - 1980) / 4));
  add(1,1); add(1,monday(1,2)); add(2,11);
  if (y <= 2018) add(12,23);
  if (y >= 2020) add(2,23);
  add(3,equinox(20.8431)); add(4,29); add(5,3); add(5,4); add(5,5);
  if (y === 2019) { add(5,1); add(10,22); }
  if (y === 2020) { add(7,23); add(7,24); add(8,10); }
  else if (y === 2021) { add(7,22); add(7,23); add(8,8); }
  else { add(7,monday(7,3)); if (y >= 2016) add(8,11); add(10,monday(10,2)); }
  add(9,monday(9,3)); add(9,equinox(23.2488)); add(11,3); add(11,23);
  fixed.forEach(t => {
    jpCalendar_.add(fmt(t));
    if (fixed.has(t + 2 * day)) jpCalendar_.add(fmt(t + day));
    if (new Date(t).getUTCDay() === 0) {
      let next = t + day;
      while (fixed.has(next)) next += day;
      jpCalendar_.add(fmt(next));
    }
  });
}
function isHoli(d){
  const key = String(d);
  addHolidayYear_(Number(key.slice(0, 4)));
  return jpCalendar_.has(key);
}

/** 前の日（営業日の文字列で返す） */
function prevYmd(d){
  const [y,m,dd] = String(d).split('-').map(Number);
  const n = new Date(y, m-1, dd-1);
  return n.getFullYear() + '-' + pad(n.getMonth()+1) + '-' + pad(n.getDate());
}
/** 次の日（営業日の文字列で返す） */
function nextYmd(d){
  const [y,m,dd] = String(d).split('-').map(Number);
  const n = new Date(y, m-1, dd+1);
  return n.getFullYear() + '-' + pad(n.getMonth()+1) + '-' + pad(n.getDate());
}
/** 区分の名札（色を決めるのに使います） */
function dayCls(d){
  const [y,m,dd] = String(d).split('-').map(Number);
  const w = new Date(y, m-1, dd).getDay();
  if (w === 0 || isHoli(d)) return 'd-sun';              /* 日＋祝日 */
  if (w === 6)              return 'd-sat';              /* 土曜 */
  if (w === 5 || isHoli(nextYmd(d))) return 'd-fri';     /* 金＋祝前日 */
  return 'd-wd';                                         /* 平日 */
}
/** 区分の言い方（画面に出します） */
function dayName(d){
  const c = dayCls(d);
  return c === 'd-sun' ? '日・祝'
       : c === 'd-sat' ? '土'
       : c === 'd-fri' ? '金・祝前日' : '平日';
}

/*
 * いま「どの夜」のことを言っているか（イベントの知らせ用）
 *
 *   ★こちらは、営業曜日とは分けてあります。
 *     昼の2時に見ているときに知りたいのは「今夜」のことです。
 *     営業曜日で数えると、昼の2時はまだ「前の日」なので、
 *     今夜のイベントが「きょう」と出なくなってしまいます。
 *   朝7時までは、まだ前の晩の続きとして数えます。
 */
function evNight(now = new Date()){
  return new Date(now.getTime() + (9 - 7) * 3600000).toISOString().slice(0, 10);
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* エラーを日本語に */
function jaError(e){
  const m = (e && (e.message || e.error_description) || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'ログインできませんでした。メールアドレスとパスワードをご確認ください。';
  if (m.includes('email not confirmed'))       return 'このアカウントはまだ有効化されていません。管理者に連絡してください。';
  if (m.includes('rate limit') || m.includes('too many')) return 'しばらく時間をおいてから、もう一度お試しください。';
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return '新規登録は受け付けていません。管理者にアカウントを作ってもらってください。';
  if (m.includes('password should be'))        return 'パスワードは6文字以上にしてください。';
  if (m.includes('failed to fetch') || m.includes('networkerror')) return '通信できませんでした。通信状況を確認してから、もう一度お試しください。';
  if (m.includes('new row violates row-level security')) return '保存できませんでした。一度ログインし直してください。';
  return '処理を完了できませんでした。もう一度お試しください。';
}


/* ------------------------------------------------------------
 *  😈 変顔と、嫌なお客さんのひとこと
 *
 *  ★まーく様のご指示（2026/11/10）
 *      「毎回ランダムに デスノート風の変顔(ランダム)と
 *        嫌な客の短文セリフ吹き出し(ランダム)を
 *        載せることは出来ないでしょうか」
 *
 *  ★顔は、まーく様からいただいた絵（img/）を小さくして出しています
 *    （ご指示・2026/11/14）。
 *  ★セリフは、どれも「あるある」で止めています。
 *    だれかを下げる言い方は入れません。
 * ---------------------------------------------------------- */
/*
 * ★描いていた顔（目×口の100通り）は、まるごと やめました
 *   （ご指摘・2026/11/16「顔はもう使ってないのに、どうして載せてるのですか？」）。
 *
 *   2026/11/14 に、顔は まーく様からいただいた絵（img/）に変わりました。
 *   それなのに、描く仕掛けと「顔とひとことの一覧」の画面に、
 *   もう使っていない100通りが残ったままでした。
 *   使っていないものを置いておくと、見た方が「これは何？」となります。
 */

/* ------------------------------------------------------------
 *  ひとこと（ふきだし）
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「ネガティブばかりだと、嫌な気分になるので
 *        ポジティブワード(乗車して良かった言葉)も
 *        ランダムで100通り作ってください
 *        ネガティブ→ポジティブ→ネガティブ→ポジティブ…と、
 *        連続するようにしてください」
 *  ★なので2つに分け、かならず交互に出します。
 *    ぼやきだけが続かないようにするためです。
 *  ★どちらも100通り。ぼやきの方だけ18通りのままだと、
 *    すぐ同じものが戻ってきて、新しさが無くなります。
 *  ★どれも「あるある」で止めています。
 *    だれかを下げる言い方は入れません。
 * ---------------------------------------------------------- */
/*
 * ★ひとことは、まーく様がお決めになったものに入れ替えました
 *   （ご指示・2026/11/14「ふきだしのセリフを以下にしてください」）。
 * ★交互に出す形は、そのまま残します
 *   （ぼやきだけが続くと、嫌な気分になるため）。
 * ★【記録】の画面から、いくつでも足せます。足したものは、
 *   みんなの画面に出ます（台帳に入ります）。
 */
const SAY_BAD = [
  'ぃやぁ～！',
  '良い人生でした',
  'ﾌｩｰﾝ、そうだねｪｰ',
  'おぅ、しばくぞぉ？',
  'ドパらせてくれぇ！',
  'おいィー！誰を乗せてるゥー！',
  'ロングゥー？ふざけるなァ！',
  /* ここから下は、まーく様が後から足されたものです（2026/11/15） */
  'おらァ！教習所からやり直せ！',
  'もう、帰りたいよォ！',
  '敗北者じゃけェ…',
  /* ここから下は、まーく様が後から足されたものです（2026/11/22） */
  'ﾜﾝﾒｰﾀｰ…?ｿｳｶｧ…ｿｳﾀﾞﾅｧ…ｿｳｶﾓﾅｧ!!??',
  'せぇ～かいはぁ～ざんこぉ～くだぁ～♬',
  '600円…？な゛ん゛て゛た゛よ゛ぉ゛！！！',
  '新地の霊圧が…消えた…だ…と…',
  '千日前を右…？だから、どういうことだってばよ…',
  'バラシのにおいがする…!!??においが…消えた…????',
  'タクシー蹴散らし、暴走族は放置、この世界は…間違っている!!!!',
  '帰りたぁ～い♬帰りたぁ～い♬あったかい我が家は待ってない～♬',
  '客なんて…な゛に゛も゛な゛か゛っ゛た゛ァ゛…',
  '付け待ちの流れが止まった、おぉ～怖いねェ～',
  'すぐそこですよ？！タクシー代がも゛っ゛た゛い゛た゛い゛！！',
  '早く行け･･･？黙れ小僧ッッッ！！！'
];

/* 乗せてよかった、と思えるひとこと */
const SAY_GOOD = [
  'やってんねぇ！',
  'ドリーマーやな！',
  'ええやん！',
  'やるんだな…！ライナー…！今…！ここで…ッ！',
  'ええとこ行っとるやん！',
  '新世界(大阪)の神だァ！',
  '出た！合わせてロングマァン！',
  /* ここから下は、まーく様が後から足されたものです（2026/11/15） */
  'ジャストポイント？オーケー？',
  'もうちょっと頑張ろ？あと６時間！',
  '今から車を動かす！･･･何度で～もっ♬',
  'ガァチィ？！',
  /* ここから下は、まーく様が後から足されたものです（2026/11/22） */
  'いいから黙って!!!!全部オレにロング投資しろ!!!!',
  '女性客ですね、みなさん、後は頼みます',
  '戦え…!!!!戦え…!!!!戦え…!!!!(放出へと走りながら)',
  'ロング、よろしくお願いしまぁぁあああす！！！',
  '関空？？！！どんだけェ～？？！！',
  'このタイミングに付ければいいんだな、信じてるぞ！リュージ！'
];

/*
 * ★あとから足したひとこと（台帳に入っているもの）。
 *   【記録】の画面の「ふきだしに足す」から、いくつでも増やせます
 *   （ご指示・2026/11/14「自由にふやせるようにしてください」）。
 * ★「続けて同じものを出さない」は、並び（配列）ごとに覚えています。
 *   毎回 concat すると別の並びになって覚えられないので、
 *   足したときに1回だけ作り直します。
 */
let _sayB = SAY_BAD, _sayG = SAY_GOOD;
/*
 * ★台帳に入っているものがあれば、そちらだけを出します（2026/11/14）。
 *   上の SAY_BAD / SAY_GOOD は「台帳が読めないときの控え」です。
 *   足すだけにすると、台帳にも同じものが入ったときに
 *   二重に出てしまい、直しても古いほうが残ります。
 */
function sayAddSet(bad, good){
  const b = bad || [], g = good || [];
  _sayB = b.length ? b : SAY_BAD;
  _sayG = g.length ? g : SAY_GOOD;
  _sayWidest = '';                  // いちばん幅を食うものを、測り直す
}

/*
 * ★ふきだしに入る、いちばん長い字数（2026/11/14・実際に測って決めました）。
 *   いちばん細い機種（320px）で、全角14文字までは切れません。
 *   15文字にすると切れます。だから14で止めます。
 */
/*
 * ★ひとことは、ふきだしに入りきらなければ 字を小さくします。
 *   ただし、ここより小さくはしません（2026/11/15）。
 *   暗い車内で、走りながら読むものです。7px では読めません。
 *   小さくしても入らないときは、下の「ふきだしだけ1行ぶん下へおろす」
 *   （wide）で、幅を広げて読める大きさに戻します。
 */
const SAY_MIN_PX = 9;
/*
 * ★入れる欄で打てる字数（2026/11/15 に 14 → 20、2026/11/22 に 20 → 34 へ）。
 *   まーく様が足されたひとことに、30字を超えるものが出てきたためです。
 *   長いものは、ふきだしが2行になって、幅いっぱいで出ます。
 *   9px より小さくはしません（暗い車内で読めなくなるため）。
 */
const SAY_MAX = 34;

/*
 * ★区切りのよいアンロックを取ったら、そのお知らせを ふきだしに混ぜます
 *   （ご指示・2026/11/25「区切りの良いアンロックが達成した人は
 *     全体ページの、ふきだしの部分に
 *     ○○がアンロック数○○を達成しました と入れてください」）。
 * ★お知らせがあるときは、まずそれを出し、そのあと ふだんの交互に戻ります。
 */
let _sayNews = [];
/*
 * ★お知らせは、字だけでも、{ t:字, k:顔のしるし } でも入れられます
 *   （ご指示・2026/11/30「各メンバーのアンロック解除時は
 *     きちんと、メンバーにあったイラストで統一してほしい」）。
 *   顔のしるしが入っていれば、その人の顔を出します。
 */
function sayNewsSet(list){
  _sayNews = (list || []).slice(0, 6).map(function (x){
    return (x && typeof x === 'object') ? x : { t: String(x == null ? '' : x), k: '' };
  });
}

/*
 * ★1回かぎりのひとこと（ご指摘・2026/12/07
 *   「ふきだしと顔の位置がめちゃくちゃ」）。
 *   「○○アンロックしてねぇヤツ」は、別の顔と別のふきだしを
 *   絵のまん中に作っていたので、ふだんのふきだしと**同時に2つ**出て、
 *   大きさも場所も ばらばらでした。
 *   いまは、ふだんと**同じ顔・同じふきだし**で1回だけ出します。
 */
let _sayOnce = null;
function sayOnceSet(o){ _sayOnce = (o && o.t) ? o : null; }

/* 必ず交互に出します（ぼやき → ありがとう → ぼやき → …） */
let _sayTurn = 0;
let _sayNewsAt = 0;
function sayNext(){
  /* 1回かぎりのひとことが待っていれば、それを先に出します */
  if (_sayOnce) {
    const o = _sayOnce; _sayOnce = null;
    return { t: o.t, good: !!o.good, news: false, face: o.k || '' };
  }
  /* 3回に1回は、お知らせを出します（毎回だと、ひとことが出なくなります） */
  if (_sayNews.length && (_sayTurn % 3 === 2)) {
    _sayTurn++;
    const x = _sayNews[(_sayNewsAt++) % _sayNews.length];
    return { t: x.t, good: true, news: true, face: x.k || '' };
  }
  const arr = (_sayTurn++ % 2 === 0) ? _sayB : _sayG;
  return { t: pick(arr), good: arr === _sayG };
}

/* ★前の書き方（SAY_LINES）も残しておきます。
     ほかの場所から呼ばれていても、止まらないようにするためです。 */
const SAY_LINES = SAY_BAD.concat(SAY_GOOD);
/* ------------------------------------------------------------
 *  でたらめに1つ選ぶ（ただし、続けて同じものは出さない）
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「ランダム表示ですが、顔、セリフ両方とも、
 *        続けて同じものが出てこないようにしてください」
 *  ★ひとつ前に出したものを覚えておき、同じが出たら引き直します。
 *    「引き直しを繰り返す」作りにすると、運が悪いと止まるので、
 *    残りの中から選び直す形にしてあります（必ず1回で決まる）。
 *  ★覚えるのは「どの並びか」ごとです。目と口は別に覚えます。
 * ---------------------------------------------------------- */
const _pickLast = (typeof Map !== 'undefined') ? new Map() : null;
function pick(a){
  if (!a || !a.length) return undefined;
  if (a.length === 1) return a[0];
  const prev = _pickLast ? _pickLast.get(a) : undefined;
  let v = a[Math.floor(Math.random() * a.length)];
  if (v === prev) {
    const i = a.indexOf(prev);
    v = a[(i + 1 + Math.floor(Math.random() * (a.length - 1))) % a.length];
  }
  if (_pickLast) _pickLast.set(a, v);
  return v;
}

/* ------------------------------------------------------------
 *  題の下の一文（開くたびに、人の名前が変わります）
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「近日中、誰かがワンメータを乗せたら、○○さんがキラです」
 *    ○○は、開き直すたびに下の中からでたらめに1人。
 *  ★「くん」が名前に入っているので、「さん」は重ねていません。
 * ---------------------------------------------------------- */
const KIRA_NAMES = ['ダイスケくん', 'シュンくん', 'カイトくん', 'アナルくん', 'ジンキチくん', 'ポンコツくん'];
const KIRA_KEY = 'tsukemachi.kira';

/* ★名前が変わるのは、1日に1回だけ（ご指示・2026/11/11）。
     開き直すたびに変わると、落ち着いて読めません。
     その日いちど決めた名前を、端末に覚えておきます。 */
function kiraToday(){
  const d = today();
  try {
    const j = JSON.parse(localStorage.getItem(KIRA_KEY) || '{}');
    if (j && j.d === d && KIRA_NAMES.indexOf(j.n) !== -1) return j.n;
  } catch (e) {}
  const n = pick(KIRA_NAMES);
  try { localStorage.setItem(KIRA_KEY, JSON.stringify({ d: d, n: n })); } catch (e) {}
  return n;
}
function subRoll(){
  if (typeof document === 'undefined' || !document.getElementById) return;
  const el = document.getElementById('sub');
  if (!el) return;
  /* 〝 〞で名前をはさみます（ご指示・2026/11/11） */
  /* ★「ベルトルト」→「キラ」に戻しました（ご指示・2026/11/13） */
  el.textContent = '近日中、誰かがワンメータを乗せたら、〝' + kiraToday() + '〟がキラです';
}

/* ------------------------------------------------------------
 *  顔とひとことを、6秒ごとに入れ替える
 *
 *  ★行灯（空車・賃走…）は外しました（まーく様のご指示・2026/11/10）
 *      「賃走～とかのロゴもあると目が痛くなるので、
 *        これは除外してください」
 *    動くものが2つあると、目が休まりません。顔だけにします。
 *  ★入れ替えは6秒ごと（ご指示）。2.4秒は早すぎました。
 * ---------------------------------------------------------- */
const SAY_WAIT = 6000;   // 1つを出しておく長さ（ミリ秒）
const SAY_FADE = 450;    // 消えるのにかかる長さ（ミリ秒）

/* ------------------------------------------------------------
 *  ふきだしの字の大きさを、入る大きさに合わせる
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「右上のふきだしの枠の高さ幅ですが
 *        TAXI NOTEのフォントの高さに合わせられませんか」
 *    高さを題にそろえたので、中身は1行になりました。
 *    ふきだしの横幅は画面ごとに変わるので、
 *    「いちばん長いひとことが、ちょうど入る大きさ」を
 *    ここで決めます。
 *
 *  ★ひとことごとに変えると、入れ替わるたびに字の大きさが
 *    変わって、目がちらつきます。
 *    だから「いちばん長いもの」で1回だけ決めて、
 *    ぜんぶ同じ大きさにします。
 *  ★画面の向きを変えたときは、測り直します。
 * ---------------------------------------------------------- */
let _sayWidest = '';
/*
 * ★いまの字が、ふきだしから はみ出していたら、入る大きさに直します。
 *   いる幅（字の幅）と ある幅（ふきだしの幅）の比で決めるので、1回で決まります。
 */
function sayShrink(t, size){
  if(t?.closest?.("#hFace, .head #saymount"))return;
  try {
    /* ★2行で出しているときは、ここは何もしません（2026/11/22）。
         ここは「1行に入るか」を幅で測る係です。
         2行のときは折り返したあとの幅で測ることになり、
         入っているのに小さくしてしまいます。 */
    const bu0 = t.parentElement;
    if (bu0 && bu0.classList && bu0.classList.contains('two')) return;
    const box = t.getBoundingClientRect().width;
    if (!(box > 0)) return;
    const rg = document.createRange();
    rg.selectNodeContents(t);
    const need = rg.getBoundingClientRect().width;
    if (!(need > box - 0.6)) return;             // 入っている
    const v = Math.max(SAY_MIN_PX, Math.floor((size * (box - 1) / need) * 10) / 10);
    t.style.fontSize = v + 'px';
  } catch (e) {}
}

function sayFit(mount){
  if(mount?.matches?.("#hFace, .head #saymount"))return;
  try {
    const bu = mount.querySelector('.bubble');
    const t  = bu && bu.querySelector('.t');
    if (!t) return;
    const keep = t.textContent;
    t.style.fontSize = '';                      // いったん、きまりどおりの大きさへ
    bu.classList.remove('two');                 // まずは1行のつもりで測ります
    let size = parseFloat(getComputedStyle(bu).fontSize) || 12;
    /*
     * ★大きさは、**いま出すひとことだけ**で決めます（2026/11/15）。
     *   前は「ぜんぶの中で いちばん幅を食うもの」に合わせていました。
     *   そろって見えるのは良いのですが、長いひとことが1つ増えるたびに
     *   **短いひとことまで小さく**なり、どれも読みにくくなります。
     *   長いものだけが小さくなる形にして、短いものは大きいまま出します。
     */
    /*
     * ★はみ出しは、小数のまま測ります（2026/11/14）。
     *   scrollWidth は整数に丸められるので、中身 98.4px・枠 97.8px の
     *   ように 0.6px だけはみ出していても、同じ数に見えます。
     *   それで「入っている」と思い込み、実際の画面では
     *   「ちょっと待っとい…」と切れていました。
     */
    const over = function () {
      try {
        const rg = document.createRange();
        rg.selectNodeContents(t);
        return rg.getBoundingClientRect().width > t.getBoundingClientRect().width - 0.6;
      } catch (e) { return t.scrollWidth > t.clientWidth + 1; }
    };
    let guard = 0;
    while (over() && size > SAY_MIN_PX && guard++ < 48) {
      size -= 0.5;
      t.style.fontSize = size + 'px';
    }
    /*
     * ★最後に、**いま出す字そのもの**でも、もう一度 確かめます（2026/11/14）。
     *   「いちばん幅を食うもの」を覚えておく形だけだと、
     *   覚えたときと今とで条件が変わっていたときに、取りこぼします。
     *   実際に「おいィー！誰を乗せてるゥ…」と切れていました。
     *   覚えたほうは「大きさをそろえる」ため、こちらは「切らない」ためです。
     */
    t.textContent = keep;
    guard = 0;
    while (over() && size > SAY_MIN_PX && guard++ < 48) {
      size -= 0.5;
      t.style.fontSize = size + 'px';
    }
    /*
     * ★それでも はみ出していたら、計算で一発で合わせます（2026/11/14）。
     *   少しずつ小さくするやり方は、測るときの作りが整っていないと
     *   「入っている」と思い込んで、そのまま終わってしまいます。
     *   実際に「おいィー！誰を乗せてるゥ…」と切れる回がありました。
     *   いる幅と ある幅の比で、必要な大きさを直に出します。
     */
    /* ================================================================
     *  ★1行で読める大きさに入らなければ、2行にします（2026/11/22）。
     *
     *    まーく様が足されたひとことに、30字を超えるものが出てきました。
     *    9px より小さくしない決まりがあるので、1行のままだと
     *    おしりが「…」で切れて、何と書いてあるか分かりません。
     *    ふきだしは題の下の段にあるので、2行にしても題は動きません。
     *  ★2行でも入らないときだけ、これまでどおり おしりを「…」にします。
     * ================================================================ */
    if (over() && size <= SAY_MIN_PX) {
      bu.classList.add('two');
      t.style.fontSize = '';
      size = parseFloat(getComputedStyle(bu).fontSize) || 12;
      const tall = function (){
        try { return t.scrollHeight > t.clientHeight + 1; } catch (e) { return false; }
      };
      let g3 = 0;
      while (tall() && size > SAY_MIN_PX && g3++ < 48) {
        size -= 0.5;
        t.style.fontSize = size + 'px';
      }
      return;                                   // 幅で測り直すと、また小さくなります
    }
    sayShrink(t, size);
    /*
     * ★画面の組み立てが終わってから、もう一度だけ確かめます。
     *   作っている途中は、ふきだしの幅がまだ決まっていないことがあり、
     *   そのときに測ると、広いつもりで大きいままになります。
     */
    /*
     * ★それでも読める大きさに入らなければ、ふきだしだけを
     *   **1行ぶん下へおろして、幅いっぱい**にします（2026/11/15）。
     *   題のとなりに並べたままだと、19字のひとことは 7px まで
     *   小さくなって、走りながらでは読めませんでした。
     *   短いひとことは、これまでどおり題のとなりに並びます。
     */
    const need2 = function () {
      try {
        const rg = document.createRange(); rg.selectNodeContents(t);
        return rg.getBoundingClientRect().width;
      } catch (e) { return 0; }
    };
    /*
     * ★ふきだしの置き場所は、**いつも同じ**にしました（2026/11/16・ご指摘
     *     「ふきだし、バグって表示が画像のように色々ズレてしまってます」）。
     *
     *   前は「入りきらなかったら下の行へおろす」を、画面を測って
     *   その場で決めていました。字の太さが決まる前に測ってしまう回があり、
     *   開くたびに 1行だったり 2行だったり 3行だったりしました。
     *   いまは **題と≡が1行目、顔とふきだしが2行目** と決め打ちです。
     *   測って決めるのをやめたので、ズレません。
     */
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        try { sayShrink(t, parseFloat(t.style.fontSize) || size); } catch (e) {}
      });
    }
  } catch (e) {}
}

/* ================================================================
 *  顔は4人。出るたびに、でたらめに1人選びます（ご指示・2026/11/22）
 *
 *  ★「ローディングや、吹き出し横のアイコンですが
 *      添付画像に、ランダムで変える形にしてください」
 *  ★だれなのか分かるように、名前も出します。
 *  ★ふきだしの上に ふわっと出る字（もとは「ははは」）も、
 *    その人の言い方に変えます。
 * ================================================================ */
const FACES = [
  { k: 'dai',  n: 'ダイスケ', fx: 'あっとございまぁーす！' },
  { k: 'shun', n: 'シュン',   fx: 'いい人生でした･･･！' },
  { k: 'jin',  n: 'ジンキチ', fx: 'やんね？やんね？' },
  { k: 'pon',  n: 'ポンコツ', fx: 'よっしゃ！' },
  /* ★アナルさん（アナル）は「理解不能な記号文字」とのご指示です。
       どの機種にも入っている記号だけを並べます。
       珍しい字を使うと、豆腐（□）になって出ません。 */
  { k: 'ana',  n: 'アナル',   fx: '※◆§▲＠◇＃' }
];
/* ログイン前に表示する既定のひとこと。台帳内の個人設定は FACES に反映します。 */
const LOGIN_FACES = FACES.map(face => ({ ...face }));


/*
 * ★顔の絵の置き場。
 *   本番は /img/、下見は /preview/img/ です。
 *   いま開いているページの場所から組み立てるので、どちらでも出ます。
 * ★small を true にすると、小さい絵（ふきだしの横）を返します。
 *   3.5KB しかないので、読み込みで待たせません。
 */
function faceDir_(){
  try {
    const p = String(location.pathname || '/');
    return p.slice(0, p.lastIndexOf('/') + 1);
  } catch (e) { return ''; }
}
function sayFaceSrc(k, small){
  const key = k || 'dai';
  if(key==='pon' && small)return faceDir_() + 'img/pon_s.png';
  return faceDir_() + 'img/' + key + '.png';
}
/*
 * ★顔から出る字は、各自で変えられます（ご指示・2026/11/22）。
 *   台帳（faces）に入っていれば、そちらを使います。
 *   入っていなければ、上の FACES の字のままです。
 *   だれかが変えたら、みんなの画面がその字になります。
 */
const FACE_MAX = 20;          /* 打てる字数。長いと、顔の横からはみ出します */
function faceFxSet(rows){
  try {
    (rows || []).forEach(function (r){
      if (!r || !r.k) return;
      const t = String(r.fx == null ? '' : r.fx).trim();
      if (!t) return;
      for (let i = 0; i < FACES.length; i++) {
        if (FACES[i].k === r.k) { FACES[i].fx = t; return; }
      }
    });
  } catch (e) {}
}

/* でたらめに1人（続けて同じ人は出しません） */
/*
 * 顔の大きい絵を、まん中に出します（ご指示・2026/11/23）。
 *  ★小さい絵（_s）ではなく、大きいほうを読みます。
 *  ★顔から出る字も、同じように ふわっと出します。
 *    押すたびに出し直せるよう、animation を入れ直しています。
 */
function faceBig(fc){
  try {
    if (!fc) return;
    const box = document.createElement('div');
    box.className = 'modal facebig';
    box.innerHTML =
      '<div class="modalbox">' +
        '<div class="fbwrap">' +
          '<img class="fbimg" alt="" decoding="async">' +
          '<span class="hahafx big" aria-hidden="true"><i></i></span>' +
        '</div>' +
        '<b class="fbname"></b>' +
        '<div class="modalfoot"><button class="btn" data-fbclose="1">閉じる</button></div>' +
      '</div>';
    box.querySelector('.fbimg').src = window.TNTrack?.portrait?.(fc.k) || sayFaceSrc(fc.k, false);
    box.querySelector('.fbname').textContent = fc.n;
    box.querySelector('.hahafx.big i').textContent = fc.fx;
    document.body.appendChild(box);
    try { document.body.classList.add('modalon'); } catch (e) {}
    const close = function (){
      box.remove();
      try { document.body.classList.remove('modalon'); } catch (e) {}
    };
    box.querySelector('[data-fbclose]').addEventListener('click', close);
    box.addEventListener('click', function (e){ if (e.target === box) close(); });
    /* 絵を押すと、ひとことだけ もう一度 ふわっと出ます */
    box.querySelector('.fbimg').addEventListener('click', function (){
      const i = box.querySelector('.hahafx.big i');
      if (!i) return;
      i.style.animation = 'none';
      void i.offsetWidth;
      i.style.animation = '';
    });
  } catch (e) {}
}
function facePick(){
  const f = pick(FACES);
  return f || FACES[0];
}

/*
 * ★読み込み中の絵も、でたらめに1人にします（ご指示・2026/11/22）。
 *   名前とひとことも、その人のものに入れ替えます。
 *   読み込みの画面は一瞬なので、ここは小さい絵ではなく大きい絵です。
 */
function bootFace(){
  try {
    if (typeof document === 'undefined') return;
    const img = document.getElementById('bootFace');
    if (!img) return;
    const f = pick(FACES) || FACES[0];
    img.src = sayFaceSrc(f.k, false);
    const nm = document.getElementById('bootName');
    if (nm) nm.textContent = f.n;
    const sy = document.getElementById('bootSay');
    if (sy) sy.textContent = f.fx;
  } catch (e) {}
}
try { bootFace(); } catch (e) {}

/*
 * ★ふきだしの置き場は、絵の中へ移しました（ご指示・2026/12/04
 *   「下の固定ふきだしはやめて、車のイラスト部分でふきだしをいれて」）。
 *   絵は 選び直すたびに作り直されるので、**ひとつの箱を覚えこむと
 *   作り直したとたんに止まります**。毎回、いまの箱を見つけ直します。
 */
let _sayEl = null;
function sayMount_(){
  try { return (document.getElementById('hFace') || document.getElementById('saymount')); } catch (e) { return null; }
}
function sayRoll() {
  /* ★画面の無いところ（検査など）でも落ちないようにします */
  if (typeof document === 'undefined' || !document.getElementById) return;
  if (sayRoll.done) return;
  sayRoll.done = true;
  const mount0 = sayMount_();
  sayWire_(mount0);

  /*
   * ★字の形（フォント）は、あとから届きます（2026/11/14）。
   *   届く前に「いちばん幅を食うひとこと」を決めてしまうと、
   *   届いたあとの本当の幅と合わず、おしりが切れます。
   *   届いたら、覚えたものを捨てて、もう一度 測り直します。
   */
  sayRollGo_();
}

/** 箱ごとに1回だけ、測り直しの受け付けを付けます */
function sayWire_(mount){
  if (!mount) return;
  if (!mount._fontWired) {
    mount._fontWired = true;
    try {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          try { _sayWidest = ''; sayFit(mount); } catch (e) {}
        });
      }
    } catch (e) {}
    window.addEventListener('resize', function () {
      try { _sayWidest = ''; sayFit(mount); } catch (e) {}
    });
    /*
     * ★ふきだしの幅が決まった「そのとき」に、合わせ直します（2026/11/14）。
     *   画面を組み立てている途中に測ると、まだ幅が決まっておらず、
     *   「広いから そのままでよい」と思い込んで、大きいまま残ります。
     *   実際に「おいィー！誰を乗せてるゥ…」と切れる回がありました。
     *   幅が変わったことを教えてもらう形にすれば、取りこぼしません。
     */
    try {
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(function () {
          try {
            const bu2 = mount.querySelector('.bubble');
            const t2  = bu2 && bu2.querySelector('.t');
            if (t2) sayShrink(t2, parseFloat(t2.style.fontSize) ||
              parseFloat(getComputedStyle(bu2).fontSize) || 12);
          } catch (e) {}
        });
        ro.observe(mount);
      }
    } catch (e) {}
  }
}

/* ログイン前後で同じ顔・名前・効果文字を使います。 */
function faceMarkup_(fc) {
  return '<span class="facebox">' +
    '<img class="face kiraface" src="' + (window.TNTrack?.portrait?.(fc.k, true) || sayFaceSrc(fc.k, true)) + '" alt="" decoding="async">' +
    '<b class="facen"></b></span>' +
    '<span class="hahafx" aria-hidden="true"><i></i></span>';
}

function bindFace_(mount, fc) {
  mount.querySelector('.facen').textContent = fc.n;
  mount.querySelector('.hahafx i').textContent = fc.fx;
  const fimg = mount.querySelector('.facebox .face');
  fimg.style.cursor = 'pointer';
  fimg.setAttribute('role', 'button');
  fimg.tabIndex = 0;
  fimg.setAttribute('aria-label', fc.n + 'の顔とひとことを開く');
  fimg.onclick = function (e){ e.stopPropagation(); faceBig(fc); };
  fimg.onkeydown = function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      faceBig(fc);
    }
  };
}

function paintSpeech_(mount, fc, say) {
  sayWire_(mount);
  mount.innerHTML = faceMarkup_(fc) +
    /*
     * ★アンロックのお知らせは、黄色の字にして、
     *   「アンロック解禁」の札を付けます（ご指示・2026/12/04）。
     *   ふだんのひとことと まぎれて、気づけませんでした。
     */
    '<div class="bubble' + (say.good ? ' good' : '') + (say.news ? ' news' : '') + '">' +
      (say.news ? '<b class="unl">アンロック解禁</b>' : '') +
      '<span class="t"></span></div>';
  bindFace_(mount, fc);
  mount.querySelector('.bubble .t').textContent = say.t;
  sayFit(mount);
}

/** いまの箱に、顔とひとことを入れます */
function sayCommonLine_(){ return pick(Math.random() < .5 ? _sayB : _sayG); }
function sayPut_(mount) {
    if (!mount || Number(mount.dataset?.driverSpeechUntil) > Date.now()) return;
    try {
      /* ★中の字は <span> に入れます。
           ふきだしの高さを2行ぶんに決め打ちするため、
           字のほうを「2行まで」で止める必要があります。 */
      const say = sayNext();
      /*
       * ★顔は、まーく様からいただいた絵にしました（ご指示・2026/11/14）
       *     「ふきだしの顔は、さっきお渡しした画像を小さくして載せてください」
       *   気分（ぼやき／ほめ）は、まわりの光の色で分けます。
       * ★ひとことが変わるたびに「ははは」が ふわっと出ます
       *     「できれば、はははのトランジションもあると嬉しいです」
       *   中身を作り直すたびに、動きは自然に最初から始まります。
       */
      /* ★お知らせに「誰の」が付いていれば、その人の顔にそろえます
           （ご指示・2026/11/30）。付いていなければ、これまでどおり
           でたらめに1人です。 */
      let fc = null;
      if (say.face) {
        for (let i = 0; i < FACES.length; i++) if (FACES[i].k === say.face) fc = FACES[i];
      }
      // Preserve attributed messages. Unattributed lines can show the driver's equipped face.
      if (!fc && mount.id==='hFace' && !say.news && !say.face) fc = window.TNTrack?.speaker?.();
      if (!fc) fc = facePick();
      paintSpeech_(mount, fc, say);
    } catch (e) {}
}

function sayRollGo_(){
  /* 絵が描き直されたら、新しい箱に すぐ入れ直します */
  setInterval(function (){
    const m = sayMount_();
    if (m && m !== _sayEl) { _sayEl = m; sayPut_(m); }
  }, 400);
  const m0 = sayMount_();
  if (m0) { _sayEl = m0; sayPut_(m0); }

  /*
   * ★すうっと消えて、すうっと出てきます（まーく様のご指示・2026/11/10）
   *     「吹き出しと顔の表示の仕方はフェードインフェードアウトに
   *       してください」
   *   消えきってから中身を入れ替えます。
   *   入れ替えてから消すと、次の顔が一瞬 見えてしまいます。
   */
  setInterval(function () {
    const m = sayMount_();
    if (!m || Number(m.dataset?.driverSpeechUntil) > Date.now()) return;
    try {
      m.classList.add('fade');                 // 消える
      setTimeout(function () {
        const m2 = sayMount_();
        if (!m2) return;
        _sayEl = m2;
        sayPut_(m2);                           // 消えたあとで入れ替える
        m2.classList.remove('fade');           // 出てくる
      }, SAY_FADE);
    } catch (e) { sayPut_(sayMount_()); }
  }, SAY_WAIT);
}

/*
 * 題の「X」を、たまに光らせる（まーく様のご指示・2026/11/11）
 *   「TAXINOTEのXは、たまに、ランダムに光を入れることはできますか」
 *
 * ★「たまに」なので、決まった間かくでは光らせません。
 *   7〜25秒のあいだで、毎回ちがう待ち時間をくじ引きします。
 * ★動きが苦手な方の設定のときは、1回も光らせません。
 * ★光っても、字の大きさも位置も変わりません（光の輪だけ）。
 *   動かすと、となりの顔とふきだしの段がずれてしまいます。
 */
const XG_MIN_MS = 7000;      /* いちばん短い待ち時間 */
const XG_MAX_MS = 25000;     /* いちばん長い待ち時間 */
const XG_ON_MS  = 1250;      /* 光っている長さ（CSSの 1.15秒より少し長く） */

function xGleam() {
  try {
    if (typeof document === 'undefined') return;
    const x = document.querySelector('h1.dn .xg');
    if (!x) return;                       /* 題が無いページでは何もしない */
    /* 「視差効果を減らす」を入れている方には、光らせません */
    if (window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wait = XG_MIN_MS + Math.random() * (XG_MAX_MS - XG_MIN_MS);
    setTimeout(function () {
      try {
        x.classList.add('on');
        setTimeout(function () {
          try { x.classList.remove('on'); } catch (e) {}
          xGleam();                        /* また、次のくじを引く */
        }, XG_ON_MS);
      } catch (e) {}
    }, wait);
  } catch (e) {}
}

if (typeof document !== 'undefined' && document.addEventListener) {
  /* 画面の向きが変わったら、ふきだしの字を測り直します */
  let _fitTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(_fitTimer);
    _fitTimer = setTimeout(function () {
      const m = (document.getElementById('hFace') || document.getElementById('saymount'));
      if (m) sayFit(m);
    }, 200);
  });
  /*
   * ★字（フォント）が届いてから、measure し直します（2026/11/11）。
   *
   *   しくじりの中身：本番では、字をインターネットから取り寄せます。
   *   届く前に測ると、間に合わせの字で測ってしまい、
   *   あとから本物の字に変わったときに、はみ出しました。
   *   実際に、320pxの画面で25通りが切れていました。
   */
  const refit = function () {
    _sayWidest = '';                     // 字が変わったので、測り直す
    const m = (document.getElementById('hFace') || document.getElementById('saymount'));
    if (m) sayFit(m);
  };
  try {
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(refit);
    }
  } catch (e) {}
  /* 取り寄せに失敗したときの用心に、少し待ってからも1回 */
  setTimeout(refit, 1500);

  const boot = function(){ sayRoll(); subRoll(); xGleam(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
