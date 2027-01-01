// Synthesised rink sounds with WebAudio: stone rumble, granite clack, broom swish,
// and a little clubhouse chime for scoring. No audio files, nothing loaded.
let ctx = null;
let master = null;
let muted = false;
let rumbleNodes = null;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Looping low rumble while a stone slides; level follows its speed. */
export function setRumble(level) {
  if (!ctx || muted) return;
  if (level <= 0.01) {
    if (rumbleNodes) {
      rumbleNodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
      const nodes = rumbleNodes;
      setTimeout(() => { try { nodes.source.stop(); } catch { /* already stopped */ } }, 250);
      rumbleNodes = null;
    }
    return;
  }
  if (!rumbleNodes) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(2);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    rumbleNodes = { source, gain, filter };
  }
  rumbleNodes.gain.gain.linearRampToValueAtTime(Math.min(0.5, level * 0.14), ctx.currentTime + 0.1);
  rumbleNodes.filter.frequency.value = 240 + level * 160;
}

export function clack(strength) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.25 + strength * 0.5, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.14);
}

export function swish() {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.35);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.linearRampToValueAtTime(1700, t + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  source.connect(filter).connect(gain).connect(master);
  source.start(t);
}

export function chime(win) {
  if (!ctx || muted) return;
  const notes = win ? [523.25, 659.25, 783.99, 1046.5] : [392, 329.63, 261.63];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}
