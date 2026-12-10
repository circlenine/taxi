const $ = s => document.querySelector(s);

if (typeof db === 'undefined' || !db) {
  $('#msg').textContent = 'ログイン機能を読み込めませんでした。通信状況をご確認ください。';
  $('#msg').className = 'msg bad';
  $('#email').disabled = true;
  $('#pw').disabled = true;
  $('#toForgot').hidden = true;
  $('#go').textContent = '再読み込み';
  $('#go').addEventListener('click', () => location.reload());
} else {
  initLogin();
}

function initLogin() {
  let recovering = false;

  /* メールの再設定リンクから来た場合 */
  db.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
      recovering = true;
      $('#signin').hidden = true; $('#forgot').hidden = true; $('#foot').hidden = true;
      $('#reset').hidden = false;
    }
  });

  /* すでにログイン済みなら台帳へ */
  (async () => {
    await new Promise(r => setTimeout(r, 150));   // recovery 判定を待つ
    if (recovering) return;
    const { data: { session } } = await db.auth.getSession();
    if (session) location.replace('/');
  })();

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
    if (!await submit($('#go'), m, 'ログイン中…',
      () => db.auth.signInWithPassword({ email, password: pw }))) return;
    location.replace('/');
  }
  $('#go').addEventListener('click', signIn);
  $('#pw').addEventListener('keydown', e => { if (e.key === 'Enter') signIn(); });
  $('#email').addEventListener('keydown', e => { if (e.key === 'Enter') $('#pw').focus(); });

  /* ---- 再設定リンクを送る ---- */
  $('#toForgot').addEventListener('click', e => {
    e.preventDefault();
    $('#signin').hidden = true; $('#forgot').hidden = false;
    $('#toForgot').hidden = true; $('#toSignIn').hidden = false;
    $('#remail').value = $('#email').value;
    $('#remail').focus();
  });

  $('#toSignIn').addEventListener('click', e => {
    e.preventDefault();
    $('#forgot').hidden = true; $('#signin').hidden = false;
    $('#toSignIn').hidden = true; $('#toForgot').hidden = false;
    $('#email').focus();
  });

  $('#send').addEventListener('click', async () => {
    const email = $('#remail').value.trim(), m = $('#msg2');
    m.className = 'msg'; m.textContent = '';
    if (!email) { m.className = 'msg bad'; m.textContent = 'メールアドレスを入れてください。'; return; }
    if (!await submit($('#send'), m, '送信中…', () =>
      db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }))) return;
    m.textContent = 'メールを送りました。届いたリンクをこの端末で開いてください。';
  });

  /* ---- 新しいパスワードを保存 ---- */
  $('#save').addEventListener('click', async () => {
    const pw = $('#np').value, m = $('#msg3');
    m.className = 'msg'; m.textContent = '';
    if (pw.length < 6) { m.className = 'msg bad'; m.textContent = 'パスワードは6文字以上にしてください。'; return; }
    if (!await submit($('#save'), m, '変更中…', () => db.auth.updateUser({ password: pw }))) return;
    m.textContent = '変更しました。台帳を開きます…';
    setTimeout(() => location.replace('/'), 900);
  });
}
