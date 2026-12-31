// A one-second koto-like flourish, made with Web Audio so there is no file to
// load or license.
const NOTES = [
  [659.25, 0],
  [880, 0.09],
  [987.77, 0.18],
  [1318.5, 0.34],
  [880, 0.34],
];

function pluck(ctx, out, frequency, at) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.5, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
  gain.connect(out);
  for (const [type, ratio, level] of [
    ["triangle", 1, 1],
    ["sine", 2, 0.35],
    ["sine", 3.01, 0.12],
  ]) {
    const osc = ctx.createOscillator();
    const mix = ctx.createGain();
    osc.type = type;
    // The pitch settles after the pluck, like a real string.
    osc.frequency.setValueAtTime(frequency * ratio * 1.012, at);
    osc.frequency.exponentialRampToValueAtTime(frequency * ratio, at + 0.05);
    mix.gain.value = level;
    osc.connect(mix).connect(gain);
    osc.start(at);
    osc.stop(at + 1.2);
  }
}

export function playJingle() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  const start = ctx.currentTime + 0.25;
  for (const [frequency, delay] of NOTES) {
    pluck(ctx, master, frequency, start + delay);
  }
  setTimeout(() => ctx.close(), 2500);
}
