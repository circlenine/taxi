(() => {
  'use strict';
  const dock = document.getElementById('taxiDock');
  const fold = document.getElementById('hFold');
  const menu = document.getElementById('fabMenu');
  const sheet = document.getElementById('fabSheet');
  if (!dock || !fold || !menu || !sheet) return;
  const root = document.documentElement;
  const vv = window.visualViewport;
  let frame = 0;
  function update() {
    frame = 0;
    const closed = document.body.classList.contains('hdrcl');
    if (closed && !sheet.hidden) menu.click();
    const arrow = fold.querySelector('i');
    const glyph = closed ? '▲' : '▼';
    if (arrow && arrow.textContent !== glyph) arrow.textContent = glyph;
    fold.setAttribute('aria-expanded', String(!closed));
    fold.setAttribute('aria-label', closed ? '下部メニューを開く' : '下部メニューをたたむ');
    const height = Math.ceil(dock.getBoundingClientRect().height);
    if (height > 0) root.style.setProperty('--dockH', height + 'px');
    const input = document.activeElement;
    const editing = input?.matches('textarea, input:not([type="radio"]):not([type="checkbox"]), [contenteditable="true"]');
    const gap = vv && vv.scale === 1 ? Math.max(0,Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
    // Safari keeps the layout viewport tall while the software keyboard covers part of it.
    const cover = editing && gap > 96 ? gap : 0;
    root.style.setProperty('--dockCover', cover + 'px');
    if (cover && !input.closest('.modal, #fabSheet') && height) {
      const delta = input.getBoundingClientRect().bottom - (vv.height + vv.offsetTop - height - 10);
      if (delta > 0 && input.getBoundingClientRect().top > vv.offsetTop + 4) window.scrollBy(0, Math.ceil(delta));
    }
  }
  function schedule(){ if (!frame) frame = requestAnimationFrame(update); }
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(dock);
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize', schedule, {passive:true});
  window.addEventListener('pageshow', schedule);
  document.addEventListener('focusin',schedule);
  document.addEventListener('focusout',schedule);
  vv?.addEventListener('resize',schedule,{passive:true});
  vv?.addEventListener('scroll',schedule,{passive:true});
  update();
})();
