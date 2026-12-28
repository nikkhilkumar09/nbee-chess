let audioCtx = null;

const getCtx = () => {
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx?.state === 'suspended') audioCtx.resume();
  return audioCtx;
};

const playTone = (freq, duration, type = 'sine', gainVal = 0.12) => {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio errors
  }
};

export const playMoveSound = () => playTone(220, 0.07, 'triangle', 0.14);
export const playCaptureSound = () => playTone(140, 0.1, 'sawtooth', 0.15);
export const playCheckSound = () => {
  playTone(660, 0.1, 'sawtooth', 0.18);
  setTimeout(() => playTone(880, 0.16, 'sawtooth', 0.2), 95);
};
export const playGameOverSound = () => {
  playTone(440, 0.15, 'sine', 0.14);
  setTimeout(() => playTone(330, 0.25, 'sine', 0.14), 140);
};
