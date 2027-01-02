// Speech stays on this device. Never fall back to an unspecified system voice.
(function (w) {
  'use strict';
  // pitch, rate for the seven navigators in TNAirRadio.members order
  const profiles = [[.93, 1], [1.04, .96], [.86, .93], [1.09, 1.02],
                    [.97, .92], [.89, 1.04], [1, .98]];
  function create(callbacks = {}) {
    let synth, active = null, timer, dead = false;
    try { synth = w.speechSynthesis; } catch {}
    const supported = typeof synth?.getVoices === 'function' &&
      typeof synth.speak === 'function' && typeof synth.cancel === 'function' &&
      typeof w.SpeechSynthesisUtterance === 'function';
    function voices() {
      if (dead || !supported) return [];
      try {
        return synth.getVoices()
          .filter(v => v.localService === true && /^ja(?:[-_]|$)/i.test(v.lang))
          .sort((a, b) => String(a.voiceURI).localeCompare(String(b.voiceURI)));
      } catch { return []; }
    }
    function changed() { if (!dead) callbacks.changed?.(); }
    if (supported) synth.addEventListener?.('voiceschanged', changed);
    function release() {
      clearTimeout(timer);
      const u = active;
      active = null;
      u.onstart = u.onend = u.onerror = u.onboundary = null;
    }
    function stop() {
      if (!active) return;
      // cancel() can synchronously raise an error for the old utterance.
      release();
      try { synth.cancel(); } catch {}
    }
    function say(text, index, prefs = {}) {
      if (dead) return;
      const replacing = !!active;
      stop();
      if (!supported) return callbacks.fail?.('unsupported');
      const list = voices();
      if (!list.length) return callbacks.fail?.('missing');
      if (!replacing && (synth.speaking || synth.pending)) return callbacks.fail?.('blocked');
      const i = Number.isInteger(index) && index >= 0 && index < profiles.length ? index : 0;
      const voice = list.find(v => v.voiceURI === prefs.voice) || list[i % list.length];
      const [pitch, rate] = profiles[i];
      const speed = prefs.speed === 'slow' ? .83 : prefs.speed === 'fast' ? 1.16 : 1;
      let u, started = false;
      function timeout() {
        if (active !== u) return;
        stop();
        callbacks.fail?.('blocked');
      }
      try {
        u = new w.SpeechSynthesisUtterance(text);
        u.lang = voice.lang;
        u.voice = voice;
        if (u.voice?.localService !== true) return callbacks.fail?.('missing');
        u.pitch = prefs.tone === 'low' ? .81 : prefs.tone === 'bright' ? 1.14 :
          prefs.tone === 'standard' ? 1 : pitch;
        u.rate = rate * speed;
        u.onstart = () => {
          if (active !== u || started) return;
          started = true;
          clearTimeout(timer);
          timer = setTimeout(timeout, 45000);
          callbacks.start?.();
        };
        u.onboundary = () => { if (active === u) callbacks.boundary?.(); };
        u.onend = () => {
          if (active !== u) return;
          release();
          if (started) callbacks.end?.();
          else callbacks.fail?.('blocked');
        };
        u.onerror = () => {
          if (active !== u) return;
          release();
          callbacks.fail?.('blocked');
        };
        active = u;
        timer = setTimeout(timeout, 4000);
        // Keep speak() in the same call stack as the sound button on iOS.
        synth.speak(u);
      } catch {
        if (active) release();
        callbacks.fail?.('blocked');
      }
    }
    function destroy() {
      dead = true;
      stop();
      synth?.removeEventListener?.('voiceschanged', changed);
    }
    return {voices, say, stop, destroy, get busy() { return !!active; }};
  }
  w.TNAirVoice = Object.freeze({create});
})(window);
