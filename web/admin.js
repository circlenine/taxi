const $ = s => document.querySelector(s);
let ME = null;

(async () => {
  const s = await requireLogin();
  if (!s) return;
  ME = s;
  /* ★右上は「称号」、ほかの場所は「短い名前」（ご指示・2026/11/10） */
  $('#me').textContent = s.profile.title || s.profile.display_name || s.user.email;
  $('#dname').value  = s.profile.display_name || '';
  $('#dtitle').value = s.profile.title || '';
  $('#email').value = s.user.email || '';
  $('#out').addEventListener('click', signOut);
  if (s.profile.is_admin) {
    $('#meBadge').hidden = false; $('#adminOnly').hidden = false;
    await loadMembers();
    await loadFb();
  }
  /* ★版の番号を、題のとなりに小さく出す（ご指示・2026/11/10） */
  try { if (typeof APP_VERSION !== 'undefined') $('#ver').textContent = APP_VERSION; } catch (e) {}
  $('#boot').hidden = true; $('#app').hidden = false;
})();

const say = (el, text, bad) => { const e = $(el); e.className = 'msg' + (bad ? ' bad' : ''); e.textContent = text; };

/* 名前（短い名前と称号）。どちらも本人が自由に変えられる */
$('#saveName').addEventListener('click', async () => {
  const name  = $('#dname').value.trim();
  const title = $('#dtitle').value.trim();
  if (!name) return say('#m1', '短い名前を入れてください。', true);
  if (name.length  > 20) return say('#m1', '短い名前は20文字までにしてください。', true);
  if (title.length > 20) return say('#m1', '称号は20文字までにしてください。', true);
  const { error } = await db.from('profiles')
    .update({ display_name: name, title: title }).eq('id', ME.user.id);
  if (error) return say('#m1', jaError(error), true);
  ME.profile.display_name = name;
  ME.profile.title = title;
  $('#me').textContent = title || name;
  say('#m1', '保存しました。');
});

/* パスワード */
$('#savePw').addEventListener('click', async () => {
  const a = $('#pw1').value, b = $('#pw2').value;
  if (a.length < 6)  return say('#m2', 'パスワードは6文字以上にしてください。', true);
  if (a !== b)       return say('#m2', '2つの欄が一致していません。', true);
  const { error } = await db.auth.updateUser({ password: a });
  if (error) return say('#m2', jaError(error), true);
  $('#pw1').value = $('#pw2').value = '';
  say('#m2', '変更しました。次のログインから新しいパスワードです。');
});

/* メンバー一覧 */
async function loadMembers(){
  const [{ data: ps }, { data: rs }] = await Promise.all([
    db.from('profiles').select('id,display_name,title,is_admin,created_at'),
    db.from('rides').select('user_id,fare,work_date,wait_min,ride_min').limit(5000)
  ]);
  const by = {};
  (rs || []).forEach(r => {
    const o = by[r.user_id] = by[r.user_id] || { n:0, sum:0, last:'', mins:0 };
    o.n++; o.sum += r.fare; o.mins += (r.wait_min + r.ride_min);
    if (r.work_date > o.last) o.last = r.work_date;
  });
  const rows = (ps || []).map(p => ({ ...p, ...(by[p.id] || { n:0, sum:0, last:'', mins:0 }) }))
    .sort((a,b) => b.n - a.n);
  $('#members').innerHTML = `<div class="scroll"><table><thead><tr>
      <th>名前</th><th>称号</th><th class="n">記録</th><th class="n">売上</th><th class="n">1本の平均</th><th>最後の記録</th><th></th>
    </tr></thead><tbody>${rows.map(r => `<tr>
      <td>${esc(r.display_name || '（未設定）')}${r.id === ME.user.id ? '<span class="badge">自分</span>' : ''}</td>
      <td>${esc(r.title || '—')}</td>
      <td class="n">${r.n}</td>
      <td class="n">${yen(r.sum)}</td>
      <!-- ★時間単価（¥○○/h）はやめました（ご指示・2026/11/13）。
             1本を1時間に伸ばした数で、同じ場所をずっと回れる前提でした。 -->
      <td class="n" style="color:var(--meter)">${r.n ? yen(r.sum / r.n) : '—'}</td>
      <td>${r.last ? fmtD(r.last) : '—'}</td>
      <td>${r.is_admin ? '<span class="badge adm">管理者</span>' : ''}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

/* 全データ書き出し */
$('#dump').addEventListener('click', async () => {
  say('#m3', '集めています…');
  const [{ data: ps }, { data: rs, error }] = await Promise.all([
    db.from('profiles').select('id,display_name'),
    db.from('rides').select('*').order('work_date', { ascending:false }).order('dep', { ascending:false }).limit(20000)
  ]);
  if (error) return say('#m3', jaError(error), true);
  const nm = {}; (ps || []).forEach(p => nm[p.id] = p.display_name);
  const lines = ['日付,場所,乗せた時刻,待ち時間(分),乗車時間(分),金額,記録者'];
  (rs || []).forEach(r => {
    lines.push([r.work_date, `"${(r.place||'').replace(/"/g,'""')}"`, fmtT(+r.dep), r.wait_min, r.ride_min, r.fare,
      `"${nm[r.user_id] || ''}"`].join(','));
  });
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type:'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'tsukemachi_all_' + today() + '.csv'; a.click();
  URL.revokeObjectURL(a.href);
  say('#m3', `${(rs||[]).length}件を書き出しました。`);
});


/* ------------------------------------------------------------
 *  フィードバック（乗務員の方から届いたもの）
 *
 *  ★まーく様のご指示（2026/11/11）
 *      「フィードバックページも導入して(自由形式)」
 *  ★置き場（feedback）がまだ台帳に無いときは、
 *    黙って消さずに「まだ無い」と出します。
 *    作り方は web/supabase/schema.sql の「7.」です。
 * ---------------------------------------------------------- */
async function loadFb(){
  const box = $('#fbList');
  if (!box) return;
  let data = null, error = null;
  try {
    ({ data, error } = await db.from('feedback')
      .select('id,who,body,created_at,done')
      .order('done', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(200));
  } catch (e) { error = e; }
  if (error) {
    const m = String((error && error.message) || error);
    box.innerHTML = /relation|does not exist|schema cache/i.test(m)
      ? '<p class="note">フィードバックの保存先が設定されていません。' +
        '<br>作り方は <b>web/supabase/schema.sql</b> の「7.」です（1回だけ）。</p>'
      : '<p class="note">読み込めませんでした：' + esc(m) + '</p>';
    return;
  }
  if (!data || !data.length) { box.innerHTML = '<p class="note">まだ届いていません。</p>'; return; }
  box.innerHTML = '<div class="scroll"><table><thead><tr>' +
    '<th>投稿日時</th><th>投稿者</th><th>内容</th><th></th></tr></thead><tbody>' +
    data.map(function (r) {
      return '<tr' + (r.done ? ' style="opacity:.5"' : '') + '>' +
        '<td>' + esc(String(r.created_at || '').slice(0, 16).replace('T', ' ')) + '</td>' +
        '<td>' + esc(r.who || '—') + '</td>' +
        '<td class="ja" style="white-space:pre-wrap">' + esc(r.body || '') + '</td>' +
        '<td>' + (r.done ? '<span class="badge">済み</span>'
                         : '<button class="mini" data-fbdone="' + esc(r.id) + '">済み</button>') + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table></div>';
  document.querySelectorAll('[data-fbdone]').forEach(function (b) {
    b.onclick = async function () {
      const { error } = await db.from('feedback').update({ done: true }).eq('id', b.dataset.fbdone);
      if (error) { alert(jaError(error)); return; }
      await loadFb();
    };
  });
}
