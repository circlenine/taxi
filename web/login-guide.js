/* ログインや通信に関係なく本文を読めます。拡大画面には同じ六箇条を使います。 */
(() => {
  const open = document.getElementById('guideOpen');
  const dialog = document.getElementById('guideDialog');
  if (typeof dialog.showModal !== 'function') return;

  const expanded = document.getElementById('expandedRules');
  const list = document.querySelector('#guideScroll ol');
  expanded.append(list.cloneNode(true));
  open.hidden = false;
  open.addEventListener('click', () => {
    dialog.showModal();
    expanded.scrollTop = 0;
  });
  dialog.addEventListener('close', () => open.focus({preventScroll:true}));
})();
