// 飾りは日本の暦日で切り替える。営業日・背景の選択はそのまま。
(() => {
  'use strict';
  const day = 86400000;
  let timer;

  function season(date) {
    const month = date.getUTCMonth() + 1;
    // 2026年だけ、ご指定の12月26日いっぱいまで延長。
    const lastDay = date.getUTCFullYear() === 2026 ? 26 : 25;
    if (month === 12 && date.getUTCDate() <= lastDay) return 'christmas';
    if (month >= 3 && month <= 5) return 'spring';
    if (month >= 6 && month <= 8) return 'summer';
    if (month >= 9 && month <= 11) return 'autumn';
    return 'winter';
  }

  function refresh() {
    const japan = Date.now() + 9 * 3600000;
    const next = season(new Date(japan));
    const root = document.documentElement;
    if (root.dataset.tnSeason !== next) root.dataset.tnSeason = next;
    clearTimeout(timer);
    timer = setTimeout(refresh, day - japan % day);
  }

  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  refresh();
})();
