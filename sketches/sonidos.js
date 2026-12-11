// Samples for the halfway stop: three train horns, and two lighter tunes for the bar's radio. All made with Web Audio,
// like src/sound.js, so whichever is chosen moves there as it is.
let ctx;
const ac = () => { ctx ||= new AudioContext(); if (ctx.state === "suspended") ctx.resume(); return ctx; };
let roomIR;
function room(c) {
  if (!roomIR) {
    roomIR = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = roomIR.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  }
  const r = c.createConvolver(); r.buffer = roomIR; return r;
}
const noise = (c, len) => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };

// ---------- horns ----------
// one blast of a two-tone (or three-tone) horn: saw waves through a brassy band, a little sag in pitch as it starts
function blast(c, dest, at, len, freqs, { wave = "sawtooth", cut = 1900, breath = 0, vol = .045 } = {}) {
  const g = c.createGain(), lp = c.createBiquadFilter(), body = c.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = cut; body.type = "peaking"; body.frequency.value = 900; body.gain.value = 6; body.Q.value = 1;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .05); g.gain.setValueAtTime(vol, at + len - .12); g.gain.linearRampToValueAtTime(0, at + len + .08);
  lp.connect(body).connect(g).connect(dest);
  for (const f of freqs) for (const det of [-4, 4]) {
    const o = c.createOscillator(); o.type = wave; o.detune.value = det;
    o.frequency.setValueAtTime(f * .97, at); o.frequency.linearRampToValueAtTime(f, at + .07);
    o.connect(lp); o.start(at); o.stop(at + len + .1);
  }
  if (breath) { // the air through a steam whistle
    const s = c.createBufferSource(), f = c.createBiquadFilter(), bg = c.createGain();
    s.buffer = noise(c, len + .1); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = .8;
    bg.gain.setValueAtTime(0, at); bg.gain.linearRampToValueAtTime(breath, at + .04); bg.gain.linearRampToValueAtTime(0, at + len + .08);
    s.connect(f).connect(bg).connect(dest); s.start(at);
  }
}
function hornOut(c, far) {
  const out = c.createGain(), wet = c.createGain(), r = room(c);
  out.connect(c.destination); out.connect(r).connect(wet).connect(c.destination);
  wet.gain.value = far ? .5 : .25;
  return out;
}
export const HORNS = {
  // a diesel's two-tone horn, as you'd hear it from the platform: a short one, then a long one
  diesel(at = 0) {
    const c = ac(), t = c.currentTime + at, out = hornOut(c);
    blast(c, out, t, .28, [311.1, 370]); blast(c, out, t + .42, 1.0, [311.1, 370]);
  },
  // the same horn from further off, rounder and with the valley's echo: the train still coming in
  lejana(at = 0) {
    const c = ac(), t = c.currentTime + at, out = hornOut(c, true);
    blast(c, out, t, 1.3, [277.2, 349.2], { cut: 1100, vol: .04 });
  },
  // an old steam whistle, three notes at once with the breath in it: the nostalgic one
  vapor(at = 0) {
    const c = ac(), t = c.currentTime + at, out = hornOut(c);
    blast(c, out, t, .35, [523.3, 659.3, 784], { wave: "triangle", cut: 3200, breath: .03, vol: .035 });
    blast(c, out, t + .5, 1.1, [523.3, 659.3, 784], { wave: "triangle", cut: 3200, breath: .03, vol: .035 });
  },
};

// ---------- the bar's radio, lighter ----------
const strings = new Map();
function pluck(c, f, bright = .5) {
  const k = f + ":" + bright;
  if (strings.has(k)) return strings.get(k);
  const sr = c.sampleRate, n = Math.floor(sr * 2.5), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr / f);
  let last = 0;
  for (let i = 0; i < N; i++) { last = (1 - bright) * last + bright * (Math.random() * 2 - 1); d[i] = last * .5; }
  d[N] = .997 * d[0];
  for (let i = N + 1; i < n; i++) d[i] = .4985 * (d[i - N] + d[i - N - 1]);
  strings.set(k, b);
  return b;
}
// a tune: each step(i, at, note, chk, clap) schedules one quaver
function radio(beat, steps, vol) {
  const c = ac(), out = c.createGain(), tone = c.createBiquadFilter(), wet = c.createGain(), r = room(c);
  out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(vol, c.currentTime + 2.5);
  tone.type = "lowpass"; tone.frequency.value = 3400;
  tone.connect(out); tone.connect(r).connect(wet).connect(out); wet.gain.value = .2; out.connect(c.destination);
  const note = (f, at, v, len = 0, bright) => {
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = pluck(c, f, bright); g.gain.setValueAtTime(v, at);
    if (len) g.gain.exponentialRampToValueAtTime(.0005, at + len); // a damped string
    s.connect(g).connect(tone); s.start(at); if (len) s.stop(at + len + .02);
  };
  const clap = (at, v) => {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise(c, .12); f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 1.1;
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0005, at + .1);
    s.connect(f).connect(g).connect(tone); s.start(at);
  };
  let next = c.currentTime + .2, i = 0;
  const ahead = () => { while (next < c.currentTime + 1.2) { steps(i, next + (Math.random() - .5) * .012, note, clap); next += beat; i++; } };
  ahead(); const timer = setInterval(ahead, 200);
  return { stop() { clearInterval(timer); const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 1); setTimeout(() => out.disconnect(), 1200); } };
}
const strum = (note, chord, at, v, up, damp) => {
  const order = up ? [...chord.slice(2)].reverse() : chord;
  order.forEach((f, k) => note(f, at + k * .012, v * (k ? .8 : 1), damp, .6));
};
export const TUNES = {
  // a little rumba from the radio behind the bar: strummed, with a muted "chk" and soft palmas, in D major
  rumbita() {
    const CH = [[146.8, 220, 293.7, 370, 440], [123.5, 185, 246.9, 293.7, 370], [98, 196, 246.9, 293.7, 392], [110, 164.8, 220, 277.2, 329.6]]; // D Bm G A
    return radio(60 / 104 / 2, (i, at, note, clap) => {
      const ch = CH[Math.floor(i / 8) % 4], s = i % 8;
      if (s === 0 || s === 4) { note(ch[0], at, .5); strum(note, ch.slice(1), at + .01, .22, false); }
      else if (s === 2 || s === 6) strum(note, ch, at, .2, false, .07); // chk: the hand stops the strings
      else strum(note, ch, at, .14, true);
      if (s === 2 || s === 6) clap(at, .05);
    }, .2);
  },
  // a slow waltz on a terrace: picked chords and a simple tune on top, in C major
  vals() {
    const CH = [[130.8, 196, 261.6, 329.6, 392], [110, 164.8, 220, 261.6, 329.6], [87.3, 174.6, 220, 261.6, 349.2], [98, 146.8, 196, 246.9, 293.7]]; // C Am F G
    const TUNE = [[659.3, 587.3, 523.3], [523.3, 493.9, 440], [440, 523.3, 587.3], [587.3, 493.9, 392]]; // one note a beat
    return radio(60 / 92 / 2, (i, at, note) => {
      const bar = Math.floor(i / 6), ch = CH[bar % 4], s = i % 6;
      if (s === 0) note(ch[0], at, .5);
      if (s === 2 || s === 4) [ch[2], ch[3], ch[4]].forEach((f, k) => note(f, at + k * .008, .16));
      if (s % 2 === 0 && bar % 8 >= 4) note(TUNE[bar % 4][s / 2], at + .02, .2, 0, .7); // the tune comes in on the second time round
    }, .2);
  },
};
