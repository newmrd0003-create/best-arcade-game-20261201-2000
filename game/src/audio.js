// Sound, synthesised live with WebAudio: no audio files, nothing to load. Each effect
// is a short oscillator or filtered-noise burst. Silent until the player first
// interacts, because browsers block audio before a gesture.
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function noise(dur, freq) {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.9, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    shoot() {
      tone(880, 0.08, 'square', 440);
    },
    boom() {
      noise(0.28, 900);
      tone(160, 0.25, 'sawtooth', 40);
    },
    pickup() {
      tone(660, 0.09, 'sine', 990);
      setTimeout(() => tone(990, 0.12, 'sine', 1320), 70);
    },
    waveClear() {
      [523, 659, 784].forEach((freq, i) => setTimeout(() => tone(freq, 0.14, 'triangle'), i * 90));
    },
    gameOver() {
      [392, 311, 233, 175].forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'sawtooth'), i * 130));
    },
  };
}
