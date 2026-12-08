// Synthesised sound effects with WebAudio — no audio files are loaded.
// The context is created on the first user gesture (browsers require it);
// every effect is a short oscillator or filtered-noise burst, so there is
// nothing to download and nothing to license.
export function createAudio() {
  return { ctx: null, muted: false };
}

function context(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, gain, when = 0, slideTo = null) {
  const ctx = context(audio);
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(audio, dur, gain, freq, when = 0) {
  const ctx = context(audio);
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  kick(audio) {
    tone(audio, 150, 0.09, 'triangle', 0.22, 0, 60);
    noise(audio, 0.05, 0.1, 900);
  },
  pass(audio) {
    tone(audio, 320, 0.07, 'sine', 0.12, 0, 520);
  },
  bounce(audio) {
    tone(audio, 110, 0.06, 'triangle', 0.1, 0, 70);
  },
  whistle(audio, long = false) {
    tone(audio, 2350, long ? 0.5 : 0.16, 'square', 0.06);
    tone(audio, 2350, long ? 0.5 : 0.16, 'square', 0.06, long ? 0.55 : 0.2);
    if (long) tone(audio, 2350, 0.7, 'square', 0.06, 1.1);
  },
  cheer(audio) {
    noise(audio, 1.6, 0.22, 1100);
    noise(audio, 1.2, 0.14, 2400, 0.1);
  },
  groan(audio) {
    noise(audio, 0.9, 0.1, 500);
  },
  click(audio) {
    tone(audio, 660, 0.05, 'sine', 0.08);
  },
};
