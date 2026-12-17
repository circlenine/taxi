/* ログインや通信に関係なく本文を読めます。拡大画面には同じ説明と送信例を使います。 */
(() => {
  const open = document.getElementById('guideOpen');
  const dialog = document.getElementById('guideDialog');
  if (!open || typeof dialog?.showModal !== 'function') return;

  const expanded = document.getElementById('expandedRules');
  const list = document.querySelector('#guideScroll ol');
  expanded.append(list.cloneNode(true));
  open.hidden = false;
  open.addEventListener('click', () => {
    dialog.showModal();
    expanded.scrollTop = 0;
  });
  // Close inside the document even if the browser blocks form submission.
  document.getElementById('guideClose')?.addEventListener('click', event => {
    event.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('close', () => open.focus({preventScroll:true}));
})();

// まず幅に応じたCSSのまま測り、実際の台詞や認証エラーで高さが足りない場合だけ詰める。
(() => {
  const page = document.querySelector('.login-page');
  if (!page) return;
  const layout = page.querySelector('.login');
  let pending = 0;
  function fit() {
    pending = 0;
    delete page.dataset.fit;
    delete page.dataset.basic;
    const height = document.documentElement.clientHeight;
    const fits = () => layout.getBoundingClientRect().height <= height + .25 &&
      document.documentElement.scrollHeight <= height;
    if (fits()) return;
    // Keep comfortable type and full-width fields before trying smaller layouts.
    page.dataset.basic = '';
    if (fits()) return;
    page.dataset.fit = 'compact';
    if (!fits()) page.dataset.fit = 'short';
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(fit);
  }
  const copyChanges = new MutationObserver(schedule);
  for (const id of ['saymount', 'msg']) {
    const area = document.getElementById(id);
    if (area) copyChanges.observe(area, {subtree:true, childList:true, characterData:true});
  }
  window.addEventListener('resize', schedule);
  document.fonts?.ready.then(schedule);
  schedule();
})();

// キーボードがページの手前に重なる端末では、入力欄まで移動できる範囲を確保する。
(() => {
  const form = document.querySelector('form#signin');
  if (!form || !window.visualViewport) return;
  const viewport = window.visualViewport;
  const page = document.body;
  let frame = 0;
  function update() {
    frame = 0;
    const input = document.activeElement;
    const editing = form.contains(input) && input.tagName === 'INPUT';
    const inset = Math.round(document.documentElement.clientHeight - viewport.height);
    if (!editing || viewport.scale !== 1 || inset < 70) {
      delete page.dataset.keyboard;
      page.style.removeProperty('--keyboard-inset');
      return;
    }
    page.dataset.keyboard = 'open';
    page.style.setProperty('--keyboard-inset', inset + 'px');
    const whole = form.getBoundingClientRect();
    const target = whole.height + 16 < viewport.height ? whole : input.getBoundingClientRect();
    const top = viewport.offsetTop + 8, bottom = top + viewport.height - 16;
    const delta = target.bottom > bottom ? target.bottom - bottom : Math.min(0, target.top - top);
    if (delta) window.scrollBy(0, delta);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  viewport.addEventListener('resize', schedule);
  form.addEventListener('focusin', schedule);
  form.addEventListener('focusout', schedule);
})();
