// Uses the weather card's current observation only. No additional location requests.
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'tn.snow.off';
  let enabled = true, observation, expiry;
  function restore(){
    try { enabled = localStorage.getItem(key) !== '1'; } catch {}
    const box = document.getElementById('setSnow');
    if (box) box.checked = enabled;
    render();
  }
  function render(){
    clearTimeout(expiry);
    root.toggleAttribute('data-snow-off', !enabled);
    const age = Date.now() - observation?.time;
    const active = enabled && !document.hidden && age >= -900000 && age < 1800000 &&
      [71,73,75,77,85,86].includes(observation?.code);
    root.toggleAttribute('data-snowfall', active);
    if (active) expiry = setTimeout(render, 1800000 - age);
  }
  window.TNSnow = {
    get enabled(){return enabled},
    change(value){
      enabled = value;
      try { localStorage.setItem(key, value ? '0' : '1'); } catch {}
      render();
    },
    weather(wx, state){
      observation = state === 'ready' && wx ? {code:wx.code,time:wx.observedAt} : null;
      render();
    }
  };
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) restore(); });
  window.addEventListener('pageshow', restore);
  document.addEventListener('visibilitychange', render);
  restore();
})();
