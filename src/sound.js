// Little sounds, made on the fly with Web Audio, no files. Off when localStorage "sound" is "off" (Einstellungen).
// On an iPhone the silent switch mutes them too.
import { get, set } from "./store.js";
let ctx;
export const soundOn = () => get("sound") !== "off";
export const setSound = on => set("sound", on ? "on" : "off");

export function ac() {
  ctx ||= new AudioContext();
  if (ctx.state === "suspended") ctx.resume(); // iOS starts it suspended until a tap
  return ctx;
}

function tone(f, at, len, type = "sine", vol = .25) {
  const c = ac(), o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, s);
  g.gain.linearRampToValueAtTime(vol, s + .01);
  g.gain.exponentialRampToValueAtTime(.001, s + len);
  o.connect(g).connect(c.destination);
  o.start(s); o.stop(s + len);
  return o;
}

const SOUNDS = {
  right() { tone(659, 0, .25, "triangle"); tone(880, .09, .4, "triangle"); },
  wrong() { tone(220, 0, .35, "sine", .3).frequency.exponentialRampToValueAtTime(150, ac().currentTime + .3); },
  done() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, i === 3 ? .8 : .3, "triangle")); tone(1319, .44, .8, "sine", .08); },
  crackle() {
    const c = ac(), n = c.sampleRate * 1.2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (Math.random() < .004 ? 1 : .03); // hiss with pops
    const s = c.createBufferSource(), f = c.createBiquadFilter();
    f.type = "highpass"; f.frequency.value = 800; s.buffer = b;
    s.connect(f).connect(c.destination); s.start();
  },
  // the unlock screen (Mosaic.jsx): the tile turning over, the glaze going on, and the reveal
  whoosh() {
    const c = ac(), n = c.sampleRate * .9, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), t = c.currentTime;
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + .8);
    g.gain.value = .5; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start();
  },
  // the train pulling into the halfway stop (Trip.jsx Halt): an old steam whistle, short then long, the wheels over the
  // rail joints, slower and slower, and the hiss of the air when it stands
  train() {
    const c = ac(), out = c.createGain();
    out.gain.value = .9; out.connect(c.destination);
    // the whistle: three notes at once, triangle waves with the breath of the steam in them, a little echo
    const echo = c.createConvolver(), ir = c.createBuffer(2, c.sampleRate * 2, c.sampleRate), wet = c.createGain();
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    echo.buffer = ir; wet.gain.value = .25; echo.connect(wet).connect(c.destination);
    const whistle = (at, len) => {
      const s = c.currentTime + at, g = c.createGain(), lp = c.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 3200;
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.035, s + .05); g.gain.setValueAtTime(.035, s + len - .12); g.gain.linearRampToValueAtTime(0, s + len + .08);
      lp.connect(g); g.connect(c.destination); g.connect(echo);
      for (const f of [523.3, 659.3, 784]) for (const det of [-4, 4]) {
        const o = c.createOscillator(); o.type = "triangle"; o.detune.value = det;
        o.frequency.setValueAtTime(f * .97, s); o.frequency.linearRampToValueAtTime(f, s + .07);
        o.connect(lp); o.start(s); o.stop(s + len + .1);
      }
      const n = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(), b = c.createBuffer(1, Math.ceil(c.sampleRate * (len + .1)), c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = b; bf.type = "bandpass"; bf.frequency.value = 1400; bf.Q.value = .8;
      bg.gain.setValueAtTime(0, s); bg.gain.linearRampToValueAtTime(.03, s + .04); bg.gain.linearRampToValueAtTime(0, s + len + .08);
      n.connect(bf).connect(bg); bg.connect(c.destination); bg.connect(echo); n.start(s);
    };
    whistle(0, .35); whistle(.5, 1.1);
    const t = c.currentTime + .6; // the wheels come in under the long whistle
    const noise = len => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    // filtered noise from at for len seconds; env(gain, start) shapes its loudness
    const burst = (at, len, freq, q, type, env) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise(len); f.type = type; f.frequency.value = freq; f.Q.value = q;
      env(g.gain, t + at); s.connect(f).connect(g).connect(out); s.start(t + at);
    };
    const knock = v => (g, s) => { g.setValueAtTime(v, s); g.exponentialRampToValueAtTime(.0005, s + .07); };
    // the bogies over the joints: clack-clack, each pair further apart, quieter as it rolls in
    let at = 0, gap = .1;
    for (let i = 0; i < 8; i++) {
      const v = .5 * (1 - i / 11);
      burst(at, .08, 900, 2.5, "bandpass", knock(v)); burst(at + .08, .08, 760, 2.5, "bandpass", knock(v * .8));
      at += .08 + gap; gap *= 1.15;
    }
    // under it, the rumble of the carriages, dying away
    burst(0, at + .3, 120, .7, "lowpass", (g, s) => { g.setValueAtTime(.35, s); g.linearRampToValueAtTime(0, s + at + .3); });
    // standing: the air let out of the brakes
    burst(at + .25, 1.1, 3200, .6, "highpass", (g, s) => { g.setValueAtTime(.0005, s); g.linearRampToValueAtTime(.12, s + .1); g.exponentialRampToValueAtTime(.0005, s + 1.1); });
  },
  tinkle() { [0, .07, .15].forEach(at => tone(1800 + Math.random() * 1400, at, .35, "sine", .05)); },
  // after the reveal: a shower of high chimes that thins out over three seconds
  shimmer() { for (let i = 0; i < 26; i++) { const at = 3 * (i / 26) ** 1.6; tone(1700 + Math.random() * 2600, at, .7, "sine", .05 * (1 - at / 3.4)); } },
  sparkle() { for (let i = 0; i < 9; i++) tone(2000 + Math.random() * 2200, i * .05, .5, "sine", .045); },
  ding() { tone(1047, 0, .9, "sine", .12); tone(1568, .05, .9, "sine", .08); },
  // the rubber stamp hitting the passport (Passport.jsx): a dull knock of wood on paper
  stamp() {
    const c = ac(), n = c.sampleRate * .25, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), t = c.currentTime;
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "lowpass"; f.frequency.value = 700; g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
    s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start();
    tone(140, 0, .2, "sine", .8).frequency.exponentialRampToValueAtTime(52, t + .16);
  },
};

// The radio in the station bar (Trip.jsx Halt): a little rumba, a guitar strummed in D major with the hand stopping the
// strings now and then (the "chk") and soft palmas, the hum of the bar under it and now and then a cup on a saucer. The
// strings are Karplus-Strong: a burst of noise fed back through a short delay, which rings like a plucked string. Quiet,
// and it fades in and out. Returns stop().
const BAR_CHORDS = [ // bass and four strings above it, Hz: D, Bm, G, A
  [146.8, 220, 293.7, 370, 440], [123.5, 185, 246.9, 293.7, 370], [98, 196, 246.9, 293.7, 392], [110, 164.8, 220, 277.2, 329.6],
];
const strings = new Map();
function pluck(c, f) {
  if (strings.has(f)) return strings.get(f);
  const sr = c.sampleRate, n = Math.floor(sr * 2.5), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr / f);
  let last = 0;
  for (let i = 0; i < N; i++) { last = .4 * last + .6 * (Math.random() * 2 - 1); d[i] = last * .5; } // a bright, strummed attack
  d[N] = .997 * d[0];
  for (let i = N + 1; i < n; i++) d[i] = .4985 * (d[i - N] + d[i - N - 1]);
  strings.set(f, b);
  return b;
}
export function barMusic() {
  if (!soundOn() || !window.AudioContext) return { stop() {} };
  try {
    const c = ac(), out = c.createGain(), tone = c.createBiquadFilter(), dry = c.createGain(), wet = c.createGain(), room = c.createConvolver();
    out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(.2, c.currentTime + 2.5);
    tone.type = "lowpass"; tone.frequency.value = 3400;
    // a small room: two seconds of noise dying away
    const ir = c.createBuffer(2, c.sampleRate * 2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    room.buffer = ir; dry.gain.value = .8; wet.gain.value = .22;
    tone.connect(dry).connect(out); tone.connect(room).connect(wet).connect(out); out.connect(c.destination);
    // the bar: brown noise, low and far away
    const hum = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), h = hum.getChannelData(0);
    for (let i = 0, v = 0; i < h.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; h[i] = v * 3; }
    const murmur = c.createBufferSource(), mf = c.createBiquadFilter(), mg = c.createGain();
    murmur.buffer = hum; murmur.loop = true; mf.type = "lowpass"; mf.frequency.value = 500; mg.gain.value = .18;
    murmur.connect(mf).connect(mg).connect(out); murmur.start();

    const beat = 60 / 104 / 2; // quavers at 104 a minute
    let next = c.currentTime + .3, step = 0, clink = c.currentTime + 4 + Math.random() * 6;
    // a string; damp: the hand stops it after that long
    const note = (f, t, vol, damp) => {
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = pluck(c, f); g.gain.setValueAtTime(vol, t);
      s.connect(g).connect(tone); s.start(t);
      if (damp) { g.gain.exponentialRampToValueAtTime(.0005, t + damp); s.stop(t + damp + .02); }
    };
    // the strings one after the other, low to high, or the top three high to low on the way up
    const strum = (chord, t, vol, up, damp) => (up ? chord.slice(2).reverse() : chord).forEach((f, k) => note(f, t + k * .012, vol * (k ? .8 : 1), damp));
    const palmas = (t, vol) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), b = c.createBuffer(1, c.sampleRate * .12, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      s.buffer = b; f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 1.1;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + .1);
      s.connect(f).connect(g).connect(tone); s.start(t);
    };
    const ahead = () => {
      while (next < c.currentTime + 1.5) {
        const chord = BAR_CHORDS[Math.floor(step / 8) % 4], i = step % 8, t = next + (Math.random() - .5) * .012;
        if (i === 0 || i === 4) { note(chord[0], t, .5); strum(chord.slice(1), t + .01, .22); } // the thumb on the bass, then down
        else if (i === 2 || i === 6) { strum(chord, t, .2, false, .07); palmas(t, .05); }   // chk, and a clap
        else strum(chord, t, .14, true);                                                   // up
        next += beat; step++;
      }
      if (clink < c.currentTime + 1.5) { // a cup set down on its saucer, somewhere along the bar
        const t = clink, f = 2300 + Math.random() * 900;
        for (const [m, v] of [[1, .02], [2.7, .008]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g).connect(room); o.connect(g).connect(out); o.start(t); o.stop(t + .4); }
        clink += 6 + Math.random() * 10;
      }
    };
    ahead();
    const timer = setInterval(ahead, 250);
    return {
      stop() {
        clearInterval(timer);
        const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 1.2);
        setTimeout(() => { murmur.stop(); out.disconnect(); }, 1400);
      },
    };
  } catch { return { stop() {} }; }
}

export function play(name) {
  if (!soundOn() || !window.AudioContext) return;
  try { SOUNDS[name](); } catch { /* no audio: stay quiet */ }
}
