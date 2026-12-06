// Sound: every effect is synthesised with WebAudio — no audio files, no network. A tiny
// wind ambience (filtered noise) starts after the first gesture, and each action answers
// at once: a click blip, a pickup chime, an unlock clunk, a talk blip, a success arpeggio,
// an error thud and a win fanfare.

export function createAudio() {
  let context = null;
  let wind = null;
  let muted = false;

  /** Create the context on the first user gesture (browsers forbid it before then). */
  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
      startWind();
    } catch {
      context = null;
    }
    return context;
  }

  /** A low, slow wind: looped noise through a low-pass filter, barely there. */
  function startWind() {
    if (!context || wind) return;
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.value = 0.035;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    wind = { source, gain };
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  return {
    /** Call from any user gesture so the context may start. */
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
      if (wind) wind.gain.gain.value = value ? 0 : 0.035;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.06, 'sine', 0.12);
    },
    step() {
      tone(190, 0.05, 'triangle', 0.04);
    },
    pickup() {
      tone(523, 0.12, 'sine', 0.14);
      tone(784, 0.18, 'sine', 0.14, 0.09);
    },
    unlockSound() {
      tone(180, 0.1, 'square', 0.08);
      tone(320, 0.14, 'square', 0.08, 0.1);
    },
    talk() {
      tone(880, 0.05, 'sine', 0.07);
    },
    success() {
      tone(523, 0.12, 'sine', 0.14);
      tone(659, 0.12, 'sine', 0.14, 0.1);
      tone(784, 0.22, 'sine', 0.16, 0.2);
    },
    error() {
      tone(160, 0.16, 'triangle', 0.12, 0, 110);
    },
    win() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((freq, i) => tone(freq, 0.28, 'sine', 0.16, i * 0.16));
    },
  };
}
