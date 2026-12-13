// Kilnfall Banner — tiny synthesized sounds, no audio files.
let ctx = null;
export function beep(kind, muted) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const notes = { move: [330, 0.06], hit: [140, 0.14], miss: [520, 0.08], heal: [660, 0.16], nova: [90, 0.3], win: [523, 0.35], select: [440, 0.05] };
    const [freq, dur] = notes[kind] || notes.select;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = kind === 'hit' || kind === 'nova' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * (kind === 'heal' || kind === 'win' ? 1.5 : 0.6)), t + dur);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* sound is decoration; never break the battle */ }
}
