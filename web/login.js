const $ = s => document.querySelector(s);

const loginForm = $('#signin');
loginForm.addEventListener('submit', event => event.preventDefault());

if (typeof db === 'undefined' || !db) {
  $('#msg').textContent = 'ログイン機能を読み込めませんでした。通信状況をご確認ください。';
  $('#msg').className = 'msg bad';
  $('#email').disabled = true;
  $('#pw').disabled = true;
  $('#go').textContent = '再読み込み';
  $('#go').addEventListener('click', () => location.reload());
} else {
  initLogin();
}

function initLogin() {
  const restore = new AbortController();
  const notice = $('#msg');
  const waiting = '通信の回復後にログイン状態を再確認します。';
  function stopRestore() {
    restore.abort();
    if (notice.textContent === waiting) notice.textContent = '';
  }
  // 入力中に回線が戻っても、前のアカウントに勝手に切り替えない。
  loginForm.addEventListener('input', stopRestore);
  loginForm.addEventListener('submit', stopRestore);
  if (rejectedAuthLink) {
    $('#msg').textContent = 'メールのリンクからはログインできません。登録済みのメールアドレスとパスワードを入力してください。';
  } else {
    let running=false;
    const resume=async()=>{
      if(running || restore.signal.aborted)return;
      running=true;
      try{
        const result=await resumeSession_(()=>{notice.textContent=waiting;}, restore.signal);
        if(restore.signal.aborted)return;
        if(notice.textContent===waiting)notice.textContent='';
        if(result?.data?.session?.user?.id){
          stopRestore();
          location.replace('/');
        }
      }catch(_){
        if(!restore.signal.aborted)notice.textContent='ログイン状態を確認できませんでした。通信環境をご確認ください。';
      }finally{running=false;}
    };
    resume();
    window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
    db.auth.onAuthStateChange?.((event, current) => {
      if (!restore.signal.aborted && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && current?.user?.id) {
        stopRestore();
        location.replace('/');
      }
      if (event === 'SIGNED_OUT') {sessionHint_(false);stopRestore();}
    });
  }

  async function submit(button, message, progress, request) {
    if (button.disabled) return false;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = progress;
    try {
      const { error } = await request();
      if (error) throw error;
      return true;
    } catch (error) {
      message.className = 'msg bad';
      message.textContent = jaError(error);
      return false;
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  /* ---- ログイン ---- */
  async function signIn(){
    const email = $('#email').value.trim(), pw = $('#pw').value;
    const m = $('#msg'); m.className = 'msg'; m.textContent = '';
    if (!email || !pw) { m.className = 'msg bad'; m.textContent = 'メールアドレスとパスワードを入れてください。'; return; }
    // Avoid the sign-in / redirect loop when storage is completely blocked.
    try {
      localStorage.setItem('tn.storage.test','1');
      if(localStorage.getItem('tn.storage.test')!=='1') throw Error();
      localStorage.removeItem('tn.storage.test');
    }catch(_){
      m.className='msg bad';
      m.textContent='ログイン状態を保存できません。通常のブラウザでサイトデータの保存を許可してください。';
      return;
    }
    if (!await submit($('#go'), m, 'ログイン中…',
      () => db.auth.signInWithPassword({ email, password: pw }))) return;
    sessionHint_(true);preferPersistentStorage_();
    location.replace('/');
  }
  loginForm.addEventListener('submit', signIn);
  $('#email').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#pw').focus(); } });
}
