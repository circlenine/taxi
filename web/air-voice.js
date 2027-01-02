// Speech stays on this device. Never fall back to an unspecified system voice.
(function (w) {
  'use strict';
  // pitch, rate for the seven navigators in TNAirRadio.members order
  const profiles = [[.93, 1], [1.04, .96], [.86, .93], [1.09, 1.02],
                    [.97, .92], [.89, 1.04], [1, .98]];
  const localJapanese = v => v?.localService === true && /^ja(?:[-_]|$)/i.test(v.lang);
  function create(callbacks = {}) {
    let synth, active = null, dead = false, supported = false;
    try {
      synth = w.speechSynthesis;
      supported = typeof synth?.getVoices === 'function' &&
        typeof synth.speak === 'function' && typeof synth.cancel === 'function' &&
        typeof w.SpeechSynthesisUtterance === 'function';
    } catch {}
    function voices() {
      if (dead || !supported) return [];
      try {
        return Array.from(synth.getVoices()).filter(localJapanese)
          .sort((a, b) => String(a.voiceURI).localeCompare(String(b.voiceURI)));
      } catch { return []; }
    }
    // One live request includes waiting for enumeration or cancellation to drain.
    // Ignore callbacks already queued by a previous timer, even for the same request.
    function later(job, ms, fn) {
      clearTimeout(job.timer);
      const timer = job.timer = setTimeout(() => {
        if (active === job && job.timer === timer) fn();
      }, ms);
    }
    function release() {
      const {timer, utterance:u} = active;
      active = null;
      clearTimeout(timer);
      if (u) u.onstart = u.onend = u.onerror = u.onboundary = null;
    }
    function stop() {
      if (!active) return;
      const sent = !!active.utterance;
      // cancel() can synchronously raise an error for the old utterance.
      release();
      if (sent) try { synth.cancel(); } catch {}
    }
    function fail(job, reason) {
      if (active !== job) return;
      release();
      callbacks.fail?.(reason);
    }
    function play(job, list, replacing = false) {
      if (active !== job) return;
      const {text, index, prefs} = job;
      const i = Number.isInteger(index) && index >= 0 && index < profiles.length ? index : 0;
      const voice = list.find(v => v.voiceURI === prefs.voice) || list[i % list.length];
      const [pitch, rate] = profiles[i];
      const speed = prefs.speed === 'slow' ? .83 : prefs.speed === 'fast' ? 1.16 : 1;
      let started = false, startedAt, progressed = false;
      function timeout() {
        stop();
        callbacks.fail?.('blocked');
      }
      try {
        if (synth.speaking || synth.pending) {
          // Some engines report the old utterance briefly after our cancel().
          // Wait only once. Never cancel or resume someone else's queue.
          if (replacing) return later(job, 80, () => play(job, list));
          return fail(job, 'blocked');
        }
        if (synth.paused) synth.resume();
        const u = new w.SpeechSynthesisUtterance(text);
        u.lang = voice.lang.replaceAll('_', '-');
        u.voice = voice;
        if (!localJapanese(u.voice)) return fail(job, 'missing');
        u.volume = 1;
        u.pitch = prefs.tone === 'low' ? .81 : prefs.tone === 'bright' ? 1.14 :
          prefs.tone === 'standard' ? 1 : pitch;
        u.rate = rate * speed;
        u.onstart = () => {
          if (active !== job || started) return;
          started = true;
          startedAt = Date.now();
          later(job, 45000, timeout);
          callbacks.start?.();
        };
        u.onboundary = () => {
          if (active !== job) return;
          progressed = true;
          callbacks.boundary?.();
        };
        u.onend = () => {
          if (active !== job) return;
          // Some failed sessions emit an immediate start/end pair for a full sentence.
          if (!started || (!progressed && text.length >= 12 && Date.now() - startedAt < 120)) {
            return fail(job, 'blocked');
          }
          release();
          callbacks.end?.();
        };
        u.onerror = e => fail(job, ['voice-unavailable', 'language-unavailable'].includes(e?.error)
          ? 'missing' : 'blocked');
        job.utterance = u;
        later(job, 4000, timeout);
        // Ready voices must stay in the sound button's user-gesture call stack.
        synth.speak(u);
        // A paused engine may only honour resume once it has an utterance.
        if (active === job && synth.paused) synth.resume();
      } catch {
        if (active === job && job.utterance) timeout();
        else fail(job, 'blocked');
      }
    }
    function tryVoices(job, expired) {
      if (!job?.waiting || active !== job) return;
      const list = voices();
      if (!list.length && !expired) return;
      job.waiting = false;
      clearTimeout(job.timer);
      if (!list.length) return fail(job, 'missing');
      play(job, list);
    }
    function changed() {
      if (dead) return;
      const job = active;
      callbacks.changed?.();
      tryVoices(job, false);
    }
    if (supported) try { synth.addEventListener?.('voiceschanged', changed); } catch {}
    function say(text, index, prefs = {}) {
      if (dead) return;
      const replacing = !!active?.utterance;
      stop();
      if (!supported) return callbacks.fail?.('unsupported');
      if (typeof text !== 'string' || !text.trim()) return callbacks.fail?.('blocked');
      const job = active = {text, index, prefs};
      const list = voices();
      if (list.length) return play(job, list, replacing);
      // Safari can enumerate local voices after login or a foreground return.
      // Recheck once at the deadline even if the browser emits no event.
      job.waiting = true;
      later(job, 1200, () => tryVoices(job, true));
    }
    function destroy() {
      dead = true;
      stop();
      try { synth?.removeEventListener?.('voiceschanged', changed); } catch {}
    }
    return {voices, say, stop, destroy, get busy() { return !!active; }};
  }
  w.TNAirVoice = Object.freeze({create});
})(window);
