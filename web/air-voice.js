// Speech stays on this device. Never fall back to an unspecified system voice.
(function (w) {
  'use strict';
  // pitch, rate for the seven navigators in TNAirRadio.members order
  const profiles = [[.93, 1], [1.04, .96], [.86, .93], [1.09, 1.02],
                    [.97, .92], [.89, 1.04], [1, .98]];
  const localJapanese = v => v?.localService === true && /^ja(?:[-_]|$)/i.test(v.lang);
  const styled = s => s === 'male' || s === 'female';
  // Web Speech has no standard voice gender field. Use explicit labels and
  // familiar Japanese system voices. Numbered Siri voices remain unclassified.
  function category(v) {
    const gender = String(v.gender || '').toLowerCase();
    if (styled(gender)) return gender;
    const s = (String(v.name || '') + ' ' + String(v.voiceURI || ''))
      .normalize('NFKC').toLowerCase().replace(/[^a-zぁ-ゖァ-ヶ一-龯]+/g, ' ');
    const female = /(?:^| )(?:female|kyoko|kyouko|o ?ren|haruka|ayumi|nanami)(?: |$)|女性|きょうこ|キョウコ|おれん|オレン/.test(s);
    const male = /(?:^| )(?:male|otoya|hattori|ichiro|keita)(?: |$)|男性|おとや|オトヤ|はっとり|ハットリ/.test(s);
    return female === male ? '' : female ? 'female' : 'male';
  }
  const profileIndex = index => Number.isInteger(index) && index >= 0 && index < profiles.length ? index : 0;
  function pick(list, style, preferred, index) {
    const voice = list.find(v => v.voiceURI === preferred) || list[profileIndex(index) % list.length];
    return {voice, adjusted:styled(style) && category(voice) !== style};
  }
  function pitchFor(prefs, pitch, adjusted) {
    if (!adjusted) return prefs.tone === 'low' ? .81 : prefs.tone === 'bright' ? 1.14 :
      prefs.tone === 'standard' ? 1 : pitch;
    const base = prefs.style === 'male' ? .81 : 1.18;
    const trim = prefs.tone === 'low' ? -.08 : prefs.tone === 'bright' ? .08 :
      prefs.tone === 'standard' ? 0 : (pitch - 1) / 2;
    return base + trim;
  }
  // Bound each individual utterance without truncating the bulletin. Prefer
  // sentence endings and avoid splitting a Japanese date, price or clock.
  function phrases(text) {
    const chars = Array.from(text), parts = [];
    for (let start = 0; start < chars.length;) {
      const stop = Math.min(start + 84, chars.length);
      let end = stop;
      if (stop < chars.length) {
        for (const mark of [/[。！？!?\n]/, /[、，,）)」\s]/]) {
          let i = stop;
          while (i > start + 30 && !mark.test(chars[i-1])) i--;
          if (i > start + 30) { end = i; break; }
        }
        if (end === stop) {
          const numeric = c => /[0-9０-９:：.,年月日時分円万〜～]/.test(c);
          while (end > start + 56 && numeric(chars[end-1]) && numeric(chars[end])) end--;
        }
      }
      const chunk = chars.slice(start,end).join('');
      if (chunk.trim()) parts.push(chunk);
      start = end;
    }
    return parts;
  }
  function create(callbacks = {}) {
    let synth, active = null, dead = false, supported = false, cancelledAt = -Infinity;
    try {
      synth = w.speechSynthesis;
      supported = typeof synth?.getVoices === 'function' &&
        typeof synth.speak === 'function' && typeof synth.cancel === 'function' &&
        typeof w.SpeechSynthesisUtterance === 'function';
    } catch {}
    function voices(style, strict = false) {
      if (dead || !supported) return [];
      try {
        const all = Array.from(synth.getVoices()).filter(localJapanese)
          .sort((a, b) => String(a.voiceURI).localeCompare(String(b.voiceURI)));
        if (!styled(style)) return all;
        const matched = all.filter(v => category(v) === style);
        // Enumeration can arrive in batches. In strict mode, keep waiting for
        // an exact match instead of committing to an adjusted voice.
        if (matched.length || strict) return matched;
        const unknown = all.filter(v => !category(v));
        return unknown.length ? unknown : all;
      } catch { return []; }
    }
    function describe(style, preferred, index = 0) {
      const list = voices(style);
      if (!list.length) return null;
      const {voice, adjusted} = pick(list, style, preferred, index);
      return {name:voice.name || '日本語', adjusted};
    }
    // One live request includes waiting for enumeration or cancellation to drain.
    // Ignore callbacks already queued by a previous timer, even for the same request.
    function later(job, ms, fn) {
      clearTimeout(job.timer);
      const timer = job.timer = setTimeout(() => {
        if (active === job && job.timer === timer) fn();
      }, ms);
    }
    function detach() {
      const {timer, utterance:u} = active;
      active.timer = active.utterance = null;
      clearTimeout(timer);
      if (u) u.onstart = u.onend = u.onerror = u.onboundary = null;
    }
    function release() {
      detach();
      active = null;
    }
    function stop() {
      if (!active) return;
      const sent = !!active.utterance;
      // cancel() can synchronously raise an error for the old utterance.
      release();
      if (sent) try { cancelledAt = Date.now(); synth.cancel(); } catch {}
    }
    function fail(job, reason) {
      if (active !== job) return;
      release();
      callbacks.fail?.(reason);
    }
    function play(job, list, replacing = false) {
      if (active !== job) return;
      const {parts, index, prefs} = job;
      const text = parts[job.part], i = profileIndex(index);
      const {voice, adjusted} = pick(list, prefs.style, prefs.voice, i);
      const [pitch, rate] = profiles[i];
      const speed = prefs.speed === 'slow' ? .83 : prefs.speed === 'fast' ? 1.16 : 1;
      let started = false, startedAt, progressed = false, u;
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
        u = new w.SpeechSynthesisUtterance(text);
        const current = () => active === job && job.utterance === u;
        u.lang = voice.lang.replaceAll('_', '-');
        u.voice = voice;
        if (!localJapanese(u.voice) || (voice.voiceURI && u.voice.voiceURI !== voice.voiceURI))
          return fail(job, 'missing');
        u.volume = 1;
        u.pitch = pitchFor(prefs, pitch, adjusted);
        u.rate = rate * speed;
        u.onstart = () => {
          if (!current() || started) return;
          started = true;
          startedAt = Date.now();
          later(job, 45000, timeout);
          if (job.part) callbacks.boundary?.();
          else callbacks.start?.();
        };
        u.onboundary = () => {
          if (!current()) return;
          progressed = true;
          callbacks.boundary?.();
        };
        u.onend = () => {
          if (!current()) return;
          // Some failed sessions emit an immediate start/end pair for a full sentence.
          if (!started || (!progressed && text.length >= 12 && Date.now() - startedAt < 120)) {
            return fail(job, 'blocked');
          }
          if (++job.part < parts.length) {
            detach();
            // Some engines only clear 'speaking' after returning from onend.
            return play(job, list, true);
          }
          release();
          callbacks.end?.();
        };
        u.onerror = e => {
          if (current()) fail(job, ['voice-unavailable', 'language-unavailable'].includes(e?.error)
            ? 'missing' : 'blocked');
        };
        job.utterance = u;
        later(job, 4000, timeout);
        // Ready voices must stay in the sound button's user-gesture call stack.
        cancelledAt = -Infinity;
        synth.speak(u);
        // A paused engine may only honour resume once it has an utterance.
        if (current() && synth.paused) synth.resume();
      } catch {
        if (active !== job || (job.utterance && job.utterance !== u)) return;
        if (active === job && job.utterance) timeout();
        else fail(job, 'blocked');
      }
    }
    function tryVoices(job, expired) {
      if (!job?.waiting || active !== job) return;
      const list = voices(job.prefs.style, job.prefs.strict);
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
      // Closing the settings sheet may stop a preview and immediately ask
      // for narration in separate calls, before Safari drains cancel().
      const replacing = !!active?.utterance || Date.now() - cancelledAt < 250;
      stop();
      if (!supported) return callbacks.fail?.('unsupported');
      if (typeof text !== 'string' || !text.trim()) return callbacks.fail?.('blocked');
      const job = active = {parts:phrases(text), part:0, index, prefs:{...prefs}};
      const list = voices(job.prefs.style, job.prefs.strict);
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
    return {voices, describe, say, stop, destroy, get busy() { return !!active; }};
  }
  w.TNAirVoice = Object.freeze({create});
})(window);
