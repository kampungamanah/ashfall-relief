// ASHFALL RELIEF — synthesized sound: twin-engine drone that follows the throttle, wind
// that follows airspeed, ring chimes, drop thumps and UI clicks. No audio files; WebAudio
// oscillators and filtered noise only. Starts on first user gesture; M mutes.

export function createAudio() {
  let ctx = null;
  let engineOsc = null, engineGain = null, engineOsc2 = null;
  let windGain = null, windFilter = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 62;
      engineOsc2 = ctx.createOscillator(); engineOsc2.type = 'square'; engineOsc2.frequency.value = 93;
      const g2 = ctx.createGain(); g2.gain.value = 0.4;
      engineOsc.connect(engineFilter); engineOsc2.connect(g2); g2.connect(engineFilter);
      engineFilter.connect(engineGain); engineGain.connect(ctx.destination);
      engineOsc.start(); engineOsc2.start();
      // Wind: looping noise buffer through a bandpass.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 600; windFilter.Q.value = 0.7;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      src.connect(windFilter); windFilter.connect(windGain); windGain.connect(ctx.destination);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  function setFlight(throttle, speed, flying) {
    if (!ctx || muted) {
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return;
    }
    const t = ctx.currentTime;
    const rpm = flying ? 46 + throttle * 68 : 0;
    engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    engineOsc2.frequency.setTargetAtTime(rpm * 1.5, t, 0.08);
    engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.1);
    windGain.gain.setTargetAtTime(flying ? Math.min(0.06, speed / 3200) : 0, t, 0.15);
    windFilter.frequency.setTargetAtTime(380 + speed * 3.4, t, 0.2);
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    setFlight,
    chime() { blip(880, 0.22, 'sine', 0.14); setTimeout(() => blip(1318, 0.3, 'sine', 0.1), 70); },
    thump() { blip(120, 0.3, 'sine', 0.2, 48); },
    click() { blip(520, 0.07, 'triangle', 0.08); },
    warn() { blip(220, 0.16, 'square', 0.05); },
    fanfare() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.32, 'triangle', 0.12), i * 110)); },
    crash() { blip(90, 0.7, 'sawtooth', 0.22, 30); },
    toggleMute() {
      muted = !muted;
      if (muted) setFlight(0, 0, false);
      return muted;
    },
    isMuted() { return muted; },
  };
}
