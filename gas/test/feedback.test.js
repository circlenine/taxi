// 実際のセッション構造を使い、送信先への通信をローカルの記録で置き換える。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname, '../../web/app.js'), 'utf8');
const body = app.slice(app.indexOf('async function fbSend()'), app.indexOf('/* ---- ポップアップ ---- */', app.indexOf('async function fbSend()')));
const saved = [], errors = [], messages = [];
const input = {value:'  待ち時間を確認したい  '};
const ctx = vm.createContext({
  ME: {user:{id:'signed-in-user'}, profile:{display_name:'表示名'}},
  fbText:input.value, $:() => input, bad:s => errors.push(s), ok:s => messages.push(s),
  db:{from(table){ assert.equal(table,'feedback'); return {async insert(row){ saved.push({...row}); return {error:null}; }}; }}
});
vm.runInContext(body, ctx);
(async () => {
  await ctx.fbSend();
  assert.deepEqual(saved, [{user_id:'signed-in-user', who:'表示名', body:'待ち時間を確認したい'}]);
  assert.equal(messages.length, 1);
  assert.equal(ctx.fbText, '');
  input.value = ' ';
  await ctx.fbSend();
  input.value = 'あ'.repeat(2001);
  await ctx.fbSend();
  assert.equal(saved.length, 1);
  assert.equal(errors.length, 2);
  console.log('✓ フィードバックはログイン中の利用者として保存し、空入力と字数超過では送信しない');
})().catch(e => { console.error(e); process.exitCode = 1; });
