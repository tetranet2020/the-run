// ---------- Sound: engine and music, everything is synthesised ----------
const Snd = (() => {
  let A,
    master,
    mus,
    fx,
    eng,
    noiseB,
    on = true,
    next = 0,
    step = 0,
    stg = 0,
    mel = [],
    echo;
  const S = [
    // chords (MIDI notes) and tempo of each stage
    {
      b: 116,
      c: [
        [43, 59, 62, 66, 69],
        [45, 57, 61, 64, 71],
        [42, 57, 61, 64, 66],
        [47, 57, 62, 66, 69],
      ],
      l: [74, 76, 78, 81, 83, 86],
    },
    {
      b: 104,
      c: [
        [48, 59, 62, 64, 67],
        [40, 55, 59, 62, 66],
        [41, 57, 60, 64, 67],
        [38, 57, 60, 65, 69],
      ],
      l: [72, 74, 76, 79, 81, 84],
    },
    {
      b: 112,
      c: [
        [45, 55, 59, 60, 64],
        [41, 57, 60, 64, 67],
        [38, 53, 57, 60, 64],
        [40, 55, 59, 62, 66],
      ],
      l: [69, 72, 74, 76, 79, 81],
    },
    {
      b: 122,
      c: [
        [41, 56, 60, 63, 67],
        [37, 56, 60, 61, 65],
        [44, 55, 58, 60, 63],
        [39, 55, 58, 61, 65],
      ],
      l: [72, 75, 77, 80, 82, 84],
    },
    {
      b: 126,
      c: [
        [40, 55, 59, 62, 66],
        [36, 55, 59, 60, 64],
        [45, 55, 60, 64, 67],
        [47, 54, 57, 62, 64],
      ],
      l: [71, 74, 76, 78, 79, 83],
    },
  ];
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function init() {
    if (A) return A.resume();
    const X = window.AudioContext || window.webkitAudioContext;
    if (!X) return;
    A = new X();
    master = A.createGain();
    master.gain.value = 0.8;
    const cp = A.createDynamicsCompressor();
    master.connect(cp).connect(A.destination);
    mus = A.createGain();
    mus.gain.value = 0.42;
    mus.connect(master);
    fx = A.createGain();
    fx.gain.value = 0.5;
    fx.connect(master);
    echo = A.createDelay(1);
    echo.delayTime.value = 0.38;
    const fg = A.createGain();
    fg.gain.value = 0.34;
    echo.connect(fg).connect(echo);
    echo.connect(mus);
    noiseB = A.createBuffer(1, A.sampleRate, A.sampleRate);
    const d = noiseB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const f = A.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 2;
    const g = A.createGain();
    g.gain.value = 0;
    const o = [1, 0.5, 1.503].map((k, i) => {
      const o = A.createOscillator();
      o.type = i == 1 ? 'square' : 'sawtooth';
      const q = A.createGain();
      q.gain.value = [0.3, 0.26, 0.12][i];
      o.connect(q).connect(f);
      o.start();
      return [o, k];
    });
    f.connect(g).connect(fx);
    const loop = (type, fr, q) => {
      const s = A.createBufferSource();
      s.buffer = noiseB;
      s.loop = true;
      const b = A.createBiquadFilter();
      b.type = type;
      b.frequency.value = fr;
      b.Q.value = q;
      const v = A.createGain();
      v.gain.value = 0;
      s.connect(b).connect(v).connect(fx);
      s.start();
      return { b, v };
    };
    eng = {
      f,
      g,
      o,
      wind: loop('bandpass', 700, 0.6),
      skid: loop('bandpass', 1500, 5),
      boost: loop('highpass', 2200, 0.7),
      rain: loop('highpass', 1800, 0.4),
      storm: loop('bandpass', 320, 0.9),
    };
    const eo = A.createOscillator(),
      eg = A.createGain();
    eo.type = 'sine';
    eg.gain.value = 0;
    eo.connect(eg).connect(fx);
    eo.start();
    eng.ev = { o: eo, g: eg };
    next = A.currentTime + 0.1;
    setInterval(tick, 40);
  }
  const env = (g, t, a, p, d) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  function note(t, m, ty, vol, d, cut, wet, det = 0) {
    const o = A.createOscillator(),
      f = A.createBiquadFilter(),
      g = A.createGain();
    o.type = ty;
    o.frequency.value = hz(m);
    o.detune.value = det;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(max(120, cut * 0.3), t + d);
    env(g, t, 0.008, vol, d);
    o.connect(f).connect(g).connect(mus);
    if (wet) {
      const w = A.createGain();
      w.gain.value = wet;
      g.connect(w).connect(echo);
    }
    o.start(t);
    o.stop(t + d + 0.05);
  }
  function nz(t, ty, fr, vol, d, dst = mus) {
    const s = A.createBufferSource(),
      f = A.createBiquadFilter(),
      g = A.createGain();
    s.buffer = noiseB;
    f.type = ty;
    f.frequency.value = fr;
    env(g, t, 0.002, vol, d);
    s.connect(f).connect(g).connect(dst);
    s.start(t, Math.random() * 0.5);
    s.stop(t + d + 0.05);
  }
  function kick(t) {
    const o = A.createOscillator(),
      g = A.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    env(g, t, 0.002, 0.95, 0.26);
    o.connect(g).connect(mus);
    o.start(t);
    o.stop(t + 0.35);
  }
  // melody: a random 2-bar motif, then varied, specific to each stage
  function compose(k) {
    const R = rng(300 + k * 17),
      l = S[k].l;
    let i = 2;
    const mot = Array.from({ length: 32 }, (_, j) => {
      const p = j % 4 == 0 ? 0.62 : j % 2 == 0 ? 0.42 : 0.13;
      if (R() > p) return null;
      i = clamp(i + floor(R() * 5) - 2, 0, 5);
      return l[i];
    });
    mel = Array.from({ length: 4 }, (_, v) =>
      mot.map((n, j) => (n == null ? null : v % 2 && j > 20 ? l[floor(R() * 6)] : n)),
    );
  }
  function tick() {
    if (!A || A.state != 'running') return;
    const T = S[stg],
      d = 60 / T.b / 4;
    if (next < A.currentTime) next = A.currentTime + 0.05;
    while (next < A.currentTime + 0.16) {
      if (on) play(step, next + (step % 2 ? d * 0.1 : 0), T, d);
      next += d;
      step++;
    }
  }
  function play(n, t, T, d) {
    const q = n % 16,
      bar = n >> 4,
      ch = T.c[bar % 4],
      sec = (bar >> 3) % 4;
    if (q % 4 == 0) kick(t);
    if (q == 4 || q == 12) {
      nz(t, 'bandpass', 1900, 0.42, 0.16);
      nz(t, 'highpass', 5000, 0.16, 0.1);
    }
    nz(t, 'highpass', 8500, q % 4 == 2 ? 0.16 : 0.06, q % 4 == 2 ? 0.09 : 0.035);
    if ([0, 3, 6, 8, 11, 14].includes(q))
      note(t, ch[0] + (q == 6 || q == 14 ? 12 : 0), 'sawtooth', 0.36, d * 1.7, 620, 0);
    if (q == 0)
      for (const m of ch.slice(1)) for (const e of [-8, 8]) note(t, m, 'sawtooth', 0.045, d * 15, 1300, 0.12, e);
    if (q == 3 || q == 6 || q == 10) for (const m of ch.slice(1)) note(t, m + 12, 'square', 0.032, d * 1.1, 2400, 0.2);
    if (sec != 1 && q % 2 == 0) note(t, ch[1 + (((q / 2) * 3 + bar) % 4)] + 12, 'triangle', 0.085, d * 1.4, 3000, 0.25);
    if (sec > 0) {
      const m = mel[(bar >> 1) % 4][(bar % 2) * 16 + q];
      if (m) {
        note(t, m, 'sawtooth', 0.105, d * 3.2, 3400, 0.4, 5);
        note(t, m, 'square', 0.045, d * 3.2, 2600, 0.3, -6);
      }
    }
  }
  compose(0);
  return {
    init,
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      return on;
    },
    stage(k) {
      if (k != stg) {
        stg = k;
        step = 0;
        compose(k);
      }
    },
    pause(p) {
      A && (p ? A.suspend() : A.resume());
    },
    thunder(d, p) {
      if (!A) return;
      const t = A.currentTime + d;
      for (const [o, f, v, l] of [
        [0, 900, 0.8, 0.5],
        [0.12, 260, 1.4, 2.2],
        [0.7, 120, 1.2, 3.6],
      ])
        nz(t + o, 'lowpass', f, v * p, l, fx);
    },
    meteo(rain, wind, live) {
      if (!eng) return;
      const t = A.currentTime;
      eng.rain.v.gain.setTargetAtTime(rain * 0.2 * live, t, 0.3);
      eng.storm.v.gain.setTargetAtTime(wind * 0.34 * live, t, 0.3);
      eng.storm.b.frequency.setTargetAtTime(240 + wind * 260, t, 0.3);
    },
    siren(v, n) {
      if (!eng) return;
      const t = A.currentTime;
      if (!eng.si) {
        const o = A.createOscillator(),
          l = A.createOscillator(),
          lg = A.createGain(),
          f = A.createBiquadFilter(),
          g = A.createGain();
        o.type = 'square';
        o.frequency.value = 760;
        l.type = 'triangle';
        l.frequency.value = 0.42;
        lg.gain.value = 250;
        l.connect(lg).connect(o.frequency);
        f.type = 'bandpass';
        f.frequency.value = 950;
        f.Q.value = 0.9;
        g.gain.value = 0;
        o.connect(f).connect(g).connect(fx);
        o.start();
        l.start();
        eng.si = { l, g };
      }
      eng.si.g.gain.setTargetAtTime(v * 0.13, t, 0.08);
      eng.si.l.frequency.setTargetAtTime(n > 2 ? 1.6 : 0.42, t, 0.1);
    },
    horn(v) {
      if (!A) return;
      const t = A.currentTime;
      for (const h of [392, 494]) {
        const o = A.createOscillator(),
          g = A.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(h, t);
        o.frequency.linearRampToValueAtTime(h * 0.93, t + 0.8);
        env(g, t, 0.02, 0.12 * v, 0.75);
        o.connect(g).connect(fx);
        o.start(t);
        o.stop(t + 0.9);
      }
    },
    shutter() {
      if (A) {
        nz(A.currentTime, 'highpass', 4000, 0.6, 0.05, fx);
        nz(A.currentTime + 0.09, 'highpass', 3000, 0.4, 0.06, fx);
      }
    },
    engine(rpm, load, v, skid, boost, live, ev) {
      if (!eng) return;
      const t = A.currentTime,
        s = (p, x) => p.setTargetAtTime(x, t, 0.04);
      for (const [o, k] of eng.o) s(o.frequency, (38 + rpm * 118) * k);
      s(eng.f.frequency, 260 + rpm * 900 + load * 1500);
      s(eng.g.gain, ev ? 0 : live * (0.16 + 0.16 * load));
      s(eng.ev.g.gain, ev ? live * (0.02 + 0.05 * load) * min(1, v / 12) : 0);
      s(eng.ev.o.frequency, 180 + v * 17);
      s(eng.wind.v.gain, live * 0.32 * (v / 90) ** 2);
      s(eng.wind.b.frequency, 400 + v * 9);
      s(eng.skid.v.gain, live * skid * 0.4);
      s(eng.boost.v.gain, live * boost * 0.16);
    },
    hit(p) {
      if (A) {
        nz(A.currentTime, 'lowpass', 500, p, 0.3, fx);
        nz(A.currentTime, 'bandpass', 2600, p * 0.6, 0.16, fx);
        nz(A.currentTime + 0.02, 'bandpass', 900, p * 0.8, 0.35, fx);
        if (p > 0.5)
          for (let i = 0; i < 7; i++)
            nz(A.currentTime + 0.05 + Math.random() * 0.5, 'highpass', 5200, p * 0.18, 0.07, fx);
      }
    },
    whoosh() {
      if (A) nz(A.currentTime, 'bandpass', 900, 0.7, 0.3, fx);
    },
    beep(m, d = 0.18) {
      if (A) note(A.currentTime, m, 'square', 0.22, d, 5000, 0.2);
    },
    gate() {
      if (A) [76, 81, 85, 88].forEach((m, i) => note(A.currentTime + i * 0.08, m, 'square', 0.16, 0.35, 5000, 0.3));
    },
  };
})();
