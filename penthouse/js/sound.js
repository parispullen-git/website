// All sound is made here, nothing is downloaded. Off until asked for.
let A, out, fire;
export let on = false;
const noise = s => { const b = A.createBuffer(1, A.sampleRate * s, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
export function toggle() {
  on = !on;
  if (on && !A) {
    A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = 0; out.connect(A.destination);
    const n = A.createBufferSource(); n.buffer = noise(4); n.loop = true; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; const g = A.createGain(); g.gain.value = .22; n.connect(f).connect(g).connect(out); n.start();
    const crackle = () => { if (on) for (let i = 0; i < 3; i++) tick(1800 + Math.random() * 3500, .012 + Math.random() * .02, Math.random() * .4); fire = setTimeout(crackle, 180 + Math.random() * 500); }; crackle();
  }
  if (A) { A.resume(); out.gain.linearRampToValueAtTime(on ? .5 : 0, A.currentTime + .6); }
  return on;
}
function tick(fr, v, at = 0) { const n = A.createBufferSource(); n.buffer = noise(.02); const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = 4; const g = A.createGain(), t = A.currentTime + at; g.gain.setValueAtTime(v * 4, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03); n.connect(f).connect(g).connect(out); n.start(t); }
export function whoosh() { if (!on) return; const n = A.createBufferSource(), t = A.currentTime; n.buffer = noise(1.4); const f = A.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1600, t + .6); f.frequency.exponentialRampToValueAtTime(140, t + 1.3); const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + 1.35); n.connect(f).connect(g).connect(out); n.start(); }
export function note(fr = 520, v = .07, len = .25) { if (!on) return; const o = A.createOscillator(), g = A.createGain(), t = A.currentTime; o.type = 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(); o.stop(t + len); }
export function clunk() { if (!on) return; note(70, .5, .5); tick(900, .1); tick(400, .1, .08); }
