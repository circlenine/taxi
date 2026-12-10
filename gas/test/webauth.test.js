const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const read = name => readFileSync(path.join(__dirname, '../../web', name), 'utf8');
const shared = read('shared.js');
const login = read('login.js');
const tick = () => new Promise(resolve => setImmediate(resolve));

function page(route, {user = null, verifyPassword} = {}) {
  const fields = {};
  for (const id of ['email', 'pw', 'go', 'msg', 'loginGuide']) {
    fields[id] = Object.assign(new EventTarget(), {value:'', textContent:'', disabled:false});
  }
  fields.go.textContent = 'ログイン';
  const location = new URL(route, 'https://fixture.invalid/');
  const redirects = [];
  location.replace = target => redirects.push(target);
  const history = {
    state:{screen:'login'},
    replaceState(state, _, target) {
      assert.equal(state, this.state);
      location.href = new URL(target, location).href;
    }
  };
  const sessions = [];
  const initializations = [];
  const attempts = [];
  let signedOut = 0;
  const auth = {
    async getSession() { sessions.push(user); return {data:{session:user && {user}}}; },
    signInWithPassword(credentials) {
      attempts.push(credentials);
      return verifyPassword ? verifyPassword(credentials) : Promise.resolve({error:null});
    },
    async signOut() { signedOut++; }
  };
  const sdk = {createClient(_, __, config) {
    initializations.push({options:config.auth, href:location.href});
    return {auth, from() { return {select() { return this; }, eq() { return this; },
      async maybeSingle() { return {data:{id:user.id, display_name:'見本', is_admin:false}}; }}; }};
  }};
  const context = vm.createContext({
    URL, URLSearchParams, location, history, window:{supabase:sdk},
    document:{getElementById:id => fields[id], querySelector:s => fields[s.slice(1)]}
  });
  vm.runInContext(shared, context);
  return {
    fields, location, redirects, sessions, initializations, attempts,
    startLogin() { vm.runInContext(login, context); },
    requireLogin() { return vm.runInContext('requireLogin()', context); },
    signOut() { return vm.runInContext('signOut()', context); },
    get signedOut() { return signedOut; }
  };
}

test('以前のメールのリンクは認証に使わず、通常のログインフォームから始められる', async () => {
  for (const [route, ordinaryHash] of [
    ['/login?view=night#type=recovery&access_token=example&refresh_token=sample', ''],
    ['/login?view=night&code=example#guide', '#guide'],
    ['/login?type=recovery&token_hash=sample&view=night', ''],
    ['/login?view=night#error_code=otp_expired&error_description=expired', '']
  ]) {
    const p = page(route);
    p.startLogin();
    await tick();
    assert.equal(p.location.search, '?view=night');
    assert.equal(p.location.hash, ordinaryHash);
    assert.equal(p.initializations.length, 1);
    assert.equal(p.initializations[0].options.detectSessionInUrl, false);
    assert.equal(p.initializations[0].href, p.location.href);
    assert.deepEqual(p.redirects, []);
    assert.deepEqual(p.attempts, []);
    assert.equal(p.signedOut, 0);
    assert.match(p.fields.msg.textContent, /メールのリンクからはログインできません/);
    assert.equal(p.fields.email.disabled || p.fields.pw.disabled || p.fields.go.disabled, false);
    p.fields.email.value = 'sample@example.invalid';
    p.fields.pw.value = 'synthetic-password';
    p.fields.go.dispatchEvent(new Event('click'));
    await tick();
    assert.equal(p.attempts.length, 1);
    assert.deepEqual(p.redirects, ['/']);
  }
});

test('有効なセッションは保ち、未ログインの保護ページはログインへ戻す', async () => {
  const user = {id:'example-user'};
  const p = page('/login?theme=dark#guide', {user});
  p.startLogin();
  await tick();
  assert.equal(p.location.hash, '#guide');
  assert.equal(p.location.search, '?theme=dark');
  assert.deepEqual(p.redirects, ['/']);
  const saved = await p.requireLogin();
  assert.equal(saved.user.id, user.id);
  const oldLink = page('/login#type=recovery', {user});
  oldLink.startLogin();
  await tick();
  assert.equal(oldLink.signedOut, 0);
  const signedOut = page('/admin?code=sample');
  assert.equal(await signedOut.requireLogin(), null);
  assert.deepEqual(signedOut.redirects, ['/login']);
  assert.equal(signedOut.initializations[0].options.detectSessionInUrl, false);
  await p.signOut();
  assert.equal(p.signedOut, 1);
  assert.equal(p.redirects.at(-1), '/login');
});

test('登録済みパスワードの検証は二重送信せず、失敗後に入力し直せる', async () => {
  let finish;
  const p = page('/login', {verifyPassword:() => new Promise(resolve => { finish = resolve; })});
  p.startLogin(); await tick();
  p.fields.go.dispatchEvent(new Event('click'));
  assert.equal(p.attempts.length, 0);
  p.fields.email.value = ' sample@example.invalid '; p.fields.pw.value = 'synthetic-wrong';
  p.fields.go.dispatchEvent(new Event('click')); p.fields.go.dispatchEvent(new Event('click'));
  assert.equal(p.fields.go.disabled, true);
  assert.equal(p.attempts.length, 1);
  assert.equal(p.attempts[0].email, 'sample@example.invalid');
  finish({error:{message:'Invalid login credentials'}});
  await tick();
  assert.equal(p.fields.go.disabled, false);
  assert.ok(p.fields.msg.textContent);
  assert.deepEqual(p.redirects, []);
  p.fields.pw.value = 'synthetic-valid';
  p.fields.go.dispatchEvent(new Event('click'));
  finish({error:null});
  await tick();
  assert.deepEqual(p.redirects, ['/']);
  assert.equal(p.attempts.length, 2);
});

test('本人・管理者ともブラウザー内に登録・変更・再設定フォームを持たない', () => {
  const pre = read('login.html');
  assert.match(pre, /autocomplete="current-password"/);
  assert.doesNotMatch(pre, /autocomplete="new-password"|id="(?:toForgot|forgot|reset|send)"/);
  assert.doesNotMatch(read('admin.html'), /type="password"|id="(?:pw1|pw2|savePw)"/);
  for (const name of ['shared.js','login.js','admin.js','app.js']) {
    assert.doesNotMatch(read(name), /\.auth\.(?:resetPasswordForEmail|updateUser|signUp|signInWithOtp)\s*\(/, name);
  }
});
