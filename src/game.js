// ---------- Game ----------
const $ = (i) => document.getElementById(i),
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let VMAX = 80,
  VBOOST = 98;
const EX = MONDE ? [100, 102, 102, 0] : [125, 125, 128, 132, 0],
  T0 = 135; // seconds earned at each gate
let cam = null,
  mode = 'titre',
  chrono = true,
  camMode = 0,
  T = 0,
  bouffees = [],
  amb = [],
  shake = 0,
  flash = 0,
  camX = 0,
  camS = 0,
  msgT = 0,
  last = 0,
  slow = 0;
let best = {};
try {
  best = JSON.parse(localStorage.getItem(MONDE ? 'therun-tour' : 'therun') || '{}');
} catch {}
// Driving is slower on snow, so the timer allows for it
const tNeige = () => (/neige|blizzard/.test(choix) ? 1.28 : 1);
const G = { hero: 1 };
function reset(s = 20) {
  const P = PHY[auto_];
  Object.assign(G, {
    psi: 0,
    w: 0,
    vs: 0,
    vl: 0,
    de: 0,
    y: 0,
    vy: 0,
    rl: 0,
    pp: 0,
    wr: 0,
    wp: 0,
    m: P.m,
    I: P.I,
    hl: P.hl,
    hw: P.hw,
    pv: 0,
    arrets: 0,
    hs: 0,
    imm: 0,
    gl: 0,
    revOk: 0,
    ax: 0,
    ay: 0,
    psc: 0,
    slip: 0,
    s,
    x: VOIES[0],
    v: 0,
    vx: 0,
    st: 0,
    yaw: 0,
    roll: 0,
    pitch: 0,
    drift: 0,
    boost: 0,
    wind: 0.35,
    score: 0,
    time: T0 * DIFF[diff].t * tNeige(),
    run: 0,
    stage: 0,
    passed: 0,
    near: 0,
    spin: 0,
    cd: 3.6,
    brake: 0,
    combo: 0,
    off: 0,
    rail: 0,
    times: [],
    dsc: 0,
  });
  finRalenti();
  Ral.cd = 0;
  Ral.k = 1;
  DEBRIS.length = 0;
  G.hors = null;
  reparerBarrieres();
  reparer();
  cam = null;
  camX = G.x;
  bouffees = [];
  spawnAll();
}
const key = {};
let touch = {},
  pad = null;
const MAP = {
  ArrowLeft: 'l',
  KeyA: 'l',
  KeyQ: 'l',
  ArrowRight: 'r',
  KeyD: 'r',
  ArrowUp: 'u',
  KeyW: 'u',
  KeyZ: 'u',
  ArrowDown: 'd',
  KeyS: 'd',
  Space: 'b',
  ShiftLeft: 'h',
  ShiftRight: 'h',
  KeyX: 'h',
};
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) return;
  const k = MAP[e.code];
  if (k) {
    key[k] = 1;
    e.preventDefault();
  }
  if (e.repeat) return;
  if (Ral.t > 0 && Ral.t < 2.7 && (e.code == 'Space' || e.code == 'Enter')) {
    finRalenti();
    return;
  }
  if (e.code == 'Enter') {
    e.preventDefault();
    if (mode == 'titre' || mode == 'fin') start();
    else if (mode == 'pause') pause();
  }
  if (e.code == 'Escape' || e.key.toLowerCase() == 'p') pause();
  if (e.key.toLowerCase() == 'm') music();
  if (e.key.toLowerCase() == 'c') camMode ^= 1;
  if (e.key.toLowerCase() == 'v') nextMeteo();
  if (e.key.toLowerCase() == 't' && mode == 'jeu' && G.cd <= 0 && !G.hs) remettre();
  if (e.key.toLowerCase() == 'f') full();
  if (e.key.toLowerCase() == 'r' && (mode == 'jeu' || mode == 'pause')) start();
});
addEventListener('keyup', (e) => {
  const k = MAP[e.code];
  if (k) key[k] = 0;
});
addEventListener('blur', () => {
  for (const k in key) key[k] = 0;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode == 'jeu') pause();
});
const full = () => {
  const d = document;
  (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen?.())?.catch?.(() => {});
};
function music() {
  Snd.init();
  $('bm').textContent = Snd.toggle() ? tr('Music: on') : tr('Music: off');
}
function show(m) {
  mode = m;
  document.body.dataset.m = m;
}
function nextMeteo(k) {
  choix = k || MKEYS[(MKEYS.indexOf(choix) + 1) % MKEYS.length];
  Wx.till = 0;
  const n = choix == 'auto' ? tr('Changing weather') : METEO[choix].n;
  document.querySelectorAll('[data-m0]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m0 == choix));
  if (mode == 'jeu') {
    $('pop').textContent = n;
    $('pop').className = '';
    void $('pop').offsetWidth;
    $('pop').className = 'on';
  }
}
function start() {
  Snd.init();
  Snd.stage(0);
  reset();
  show('jeu');
  $('msg').textContent = '';
  document.activeElement?.blur?.();
}
function pause() {
  if (mode == 'jeu') {
    show('pause');
    Snd.pause(true);
  } else if (mode == 'pause') {
    show('jeu');
    Snd.pause(false);
  }
}
function say(a, b = '') {
  $('msg').innerHTML = '';
  const h = document.createElement('b'),
    p = document.createElement('span');
  h.textContent = a;
  p.textContent = b;
  $('msg').append(h, p);
  $('msg').className = '';
  void $('msg').offsetWidth;
  $('msg').className = 'on';
  msgT = 2.4;
}
function pop(t, n) {
  G.score += n;
  const e = $('pop');
  e.textContent = n ? t + '  +' + n : t;
  e.className = '';
  void e.offsetWidth;
  e.className = 'on';
}
const fmt = (t) => floor(t / 60) + ':' + String(floor(t % 60)).padStart(2, '0') + '.' + floor((t * 10) % 10),
  num = (n) => Math.round(n).toLocaleString(LANG);
function end(win) {
  show('fin');
  G.win = win;
  if (win && chrono) G.score += Math.round(G.time) * 1000;
  const rec = chrono && G.score > (best.score || 0);
  if (rec) {
    best.score = Math.round(G.score);
    if (win) best.time = G.run;
    try {
      localStorage.setItem(MONDE ? 'therun-tour' : 'therun', JSON.stringify(best));
    } catch {}
  }
  $('ft').textContent = win
    ? MONDE
      ? tr('From the sun to the far North')
      : tr('The lighthouse is yours')
    : tr('Time’s up');
  $('fs').textContent = win
    ? tr('You linked all ') + (MONDE ? tr('four regions') : tr('five stages')) + tr(' in ') + fmt(G.run) + '.'
    : tr('You stopped at “') +
      STAGES[G.stage].name +
      tr('”, ') +
      num(((TOTAL - G.s) / 1000) * 10) / 10 +
      tr(' km from the finish.');
  $('fp').textContent = num(G.score);
  $('fr').textContent = rec ? tr('New record!') : best.score ? tr('Record: ') + num(best.score) : '';
  titleRec();
}
const titleRec = () => ($('rec').textContent = best.score ? tr('Record to beat: ') + num(best.score) : '');
function input() {
  let l = 0,
    r = 0,
    u = 0,
    d = 0,
    b = 0,
    ax = 0,
    h = key.h | touch.h;
  l = key.l | touch.l;
  r = key.r | touch.r;
  u = key.u | touch.on;
  d = key.d | touch.d;
  b = key.b | touch.b;
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (g) {
    ax = abs(g.axes[0]) > 0.12 ? g.axes[0] : 0;
    const p = (i) => g.buttons[i]?.value || 0;
    if (p(14)) l = 1;
    if (p(15)) r = 1;
    u = max(u || 0, p(7), p(0));
    d = max(d || 0, p(6), p(2));
    b = b || p(1) || p(5);
    h = h || p(3) || p(4);
    const s = p(9) > 0;
    if (s && !pad) {
      mode == 'titre' || mode == 'fin' ? start() : pause();
    }
    pad = s;
  }
  return { t: clamp(ax + (r ? 1 : 0) - (l ? 1 : 0), -1, 1), u: u || 0, d: d || 0, b: !!b, h: !!h };
}
function robot() {
  // autopilot (title screen and tests)
  if ((G.bq || 0) > 9) remettre();
  const P = PHY[auto_],
    mu = adherence(P),
    u = max(G.v, 1),
    L = P.a + P.b;
  let bx = VOIES[1],
    bs = -1e9;
  for (const X of [1.72, 5.13, -1.72]) {
    let sc = -abs(X - G.x) * 3 - (X < 0 ? 60 : 0);
    for (const c of cars_) {
      const g = c.s - G.s - c.hl - G.hl;
      if (abs(c.x - X) < c.hw + 1.5 && g > -9 && g < (c.vs < 0 || X < 0 ? 230 : 75))
        sc -= (c.vs < 0 || X < 0 ? 230 - g : 75 - g) * 1.4;
    }
    if (sc > bs) {
      bs = sc;
      bx = X;
    }
  }
  let vm = mode == 'jeu' ? P.vm * 0.93 : 24;
  if (auto === 2) {
    vm = min(vm, 36);
    for (const r of RADARS) {
      const d = r.s - G.s;
      if (d > -15 && d < 240) vm = min(vm, sqrt(((r.l / 3.6) * 0.98) ** 2 + 2 * 3.2 * max(0, d - 20)));
    }
  }
  for (let d = 0; d < 170; d += 7) vm = min(vm, sqrt(lim(path(G.s + d).k, mu * 0.62) ** 2 + 2 * mu * GRV * 0.48 * d));
  for (const c of cars_) {
    const g = c.s - G.s - c.hl - G.hl;
    if (abs(c.x - G.x) < c.hw + 1.35 && g > -1 && g < 120)
      vm = min(vm, sqrt(max(0, max(0, c.vs) ** 2 + 2 * mu * GRV * (c.vs < 0 ? 0.2 : 0.6) * max(0, g - 3))));
  }
  const D = 8 + u * 0.85,
    e =
      clamp(Math.atan2(bx - G.x, D), -0.04 - 1.6 / u, 0.04 + 1.6 / u) -
      G.psi -
      (u > 4 ? clamp(Math.atan2(G.vq || 0, u), -0.12, 0.12) * 0.8 : 0),
    de = Math.atan((2 * L * sin(e)) / D) + Math.atan(L * path(G.s + u * 0.18).k);
  G.co = max(0, (G.co || 0) - 1);
  if (abs(G.v) < 0.7 && T > 2 && G.cd <= 0 && !G.hs) {
    if ((G.nb = (G.nb || 0) + 1) > 120) {
      G.nb = 0;
      G.co = 260;
    }
  } else if (!G.co) G.nb = 0;
  if (G.co) return { t: 0, de: clamp(G.psi * 1.2 + (G.x - bx) * -0.04, -0.5, 0.5), u: 0, d: 1, b: false, h: false };
  return {
    t: clamp(de / (G.dm || 0.3), -1, 1),
    de,
    u: G.v < vm ? 1 : 0,
    d: G.v > vm + 1.2 ? clamp((G.v - vm) * 0.2, 0.2, 1) : 0,
    b: false,
    h: false,
  };
}
let auto = false;
function remettre() {
  if (G.hors) return depanner();
  cars_ = cars_.filter((c) => abs(c.s - G.s) > 26);
  Object.assign(G, { x: VOIES[1], psi: 0, w: 0, vs: 0, vl: 0, de: 0, y: 0, vy: 0, rl: 0, pp: 0, wr: 0, wp: 0, bq: 0 });
  camX = G.x;
  finRalenti();
  if (chrono && mode == 'jeu') G.time = max(1, G.time - 5);
  if (mode == 'jeu') pop(tr('Back on the road'), 0);
}

function smoke(n, col, a, sz) {
  const h = path(G.s).h;
  for (const q of [-1, 1]) {
    const p = path(G.s - 1.6, G.x + q * 0.85);
    for (let i = 0; i < n; i++)
      bouffees.push({
        p: [p.x + (Math.random() - 0.5) * 0.5, p.y + 0.2, p.z + (Math.random() - 0.5) * 0.5],
        v: [
          sin(h) * G.v * 0.35 + (Math.random() - 0.5) * 2,
          0.8 + Math.random(),
          -cos(h) * G.v * 0.35 + (Math.random() - 0.5) * 2,
        ],
        c: col,
        a,
        sz,
        g: 2.6,
        l: 0,
        m: 0.7 + Math.random() * 0.4,
        h: 0,
      });
  }
}
function spark(q, n) {
  for (let i = 0; i < n; i++) {
    const p = path(G.s - 1 + Math.random() * 3, q * 9.25),
      h = p.h;
    bouffees.push({
      p: [p.x, p.y + 0.35 + Math.random() * 0.3, p.z],
      v: [
        sin(h) * G.v * 0.7 - q * cos(h) * Math.random() * 7,
        Math.random() * 5,
        -cos(h) * G.v * 0.7 - q * sin(h) * Math.random() * 7,
      ],
      c: [7, 3.4, 1],
      a: 1,
      sz: 0.06,
      g: 0,
      l: 0,
      m: 0.25 + Math.random() * 0.3,
      h: 1,
      gr: 12,
    });
  }
}
function step(dt) {
  T += dt;
  const AU = AUTOS[auto_],
    P = PHY[auto_];
  VMAX = P.vm;
  VBOOST = VMAX * 1.15;
  const play = mode == 'jeu',
    I = play && !auto ? input() : robot(),
    E = stageF(G.s),
    p0 = path(G.s);
  if (play && G.cd > 0) {
    const a = Math.ceil(G.cd - 0.6);
    G.cd -= dt;
    const b = Math.ceil(G.cd - 0.6);
    if (a != b && b >= 0) {
      Snd.beep(b ? 69 : 81, b ? 0.15 : 0.5);
      $('cd').textContent = b || tr('Go!');
      $('cd').className = '';
      void $('cd').offsetWidth;
      $('cd').className = 'on';
    }
    if (G.cd > 0.6) {
      I.d = 0;
      I.u = 0;
      I.t = 0;
      I.b = I.h = false;
      if (I.de != null) I.de = 0;
      G.vs = G.vl = G.w = 0;
    }
  }
  const live = !play || G.cd <= 0.6,
    etaitB = G.boost;
  G.imm = max(0, G.imm - dt);
  if (G.hs > 0) {
    I.u = 0;
    I.b = false;
  }
  G.boost = I.b && G.wind > 0.01 && G.v > 12 && live && (etaitB || G.wind > 0.12) ? 1 : 0;
  if (G.boost) {
    G.wind = max(0, G.wind - dt * 0.22);
    if (!etaitB) {
      Snd.whoosh();
      shake = max(shake, 0.2);
    }
  }
  if (G.hors) horsPas(dt);
  else {
    if (G.y <= 0) {
      conduire(G, P, I, dt, p0, G.hp);
      const vent = UN.uWind.value.x * max(0, Wx.gust - 0.5) * (auto_ == 'embrun' ? 1.15 : 0.75);
      G.vl += vent * dt * min(1, abs(G.v) / 15);
    }
    avancer(G, dt, p0.k);
    G.psi -= Math.round(G.psi / (2 * PI)) * 2 * PI;
    vol(G, dt);
    const im = G.y < 1 ? murs(G, dt) : 0;
    if (!G.hors) {
      if (im) {
        G.rail = 0.12;
        if (abs(G.v) > 8 && Math.random() < dt * 70) spark(Math.sign(G.x), 3);
        G.fro = (G.fro || 0) - dt;
        if (G.fro < 0 && abs(G.v) > 6) {
          G.fro = 0.14;
          const q = Math.sign(G.x);
          froisser(q * G.hw, -1 + Math.random() * 2, -q, 0, 1.1);
          G.hp = min(1, G.hp + 0.0025);
        }
      }
      G.rail = max(0, G.rail - dt);
      G.x = clamp(G.x, -9, 9);
      const off = abs(G.x) > 6.95;
      G.off = off ? 1 : 0;
      if (off && G.v > 12) {
        shake = max(shake, 0.05 + G.v * 0.001);
        if (Math.random() < dt * 30) {
          const g = mix3([0.3, 0.25, 0.17], [0.8, 0.85, 0.95], max(Wx.snow, E[0] == 3 ? 1 : 0));
          smoke(1, mul3(g, 1.2), 0.3, 0.5);
        }
      }
    }
  }
  G.brake = damp(G.brake, I.d && G.v > -0.5 ? 1 : 0, 16, dt);
  G.st = damp(G.st, G.de / 0.3, 12, dt);
  // sliding: tyre smoke and drift points
  const beta = abs(Math.atan2(G.vq || 0, max(abs(G.v), 1))),
    gli = G.v > 11 && beta > 0.13;
  G.drift = G.gl > 0.03 || G.patine || (I.h && G.v > 6) ? 1 : 0;
  if (G.drift && Wx.wet < 0.5 && Wx.snow < 0.3 && Math.random() < dt * (30 + G.gl * 160))
    smoke(1, [0.74, 0.75, 0.76], 0.3, 0.5);
  if (gli) {
    G.dsc += dt * G.v * beta * 3;
    G.wind = min(1, G.wind + dt * 0.1);
  } else if (G.dsc) {
    if (G.dsc > 22 && G.imp != 1) pop(tr('Drift'), Math.round(G.dsc) * 20);
    G.dsc = 0;
  }
  G.roll = damp(G.roll, clamp(G.ay * 0.0052, -0.075, 0.075), 7, dt);
  G.pitch = damp(G.pitch, clamp(G.ax * 0.003, -0.045, 0.028), 7, dt);
  G.spin -= (G.v * dt) / 0.35;
  trafic(dt, live);
  Pol.pas(dt, play && live);
  // smoking engine, breakdown and repair
  if (G.hp > 0.5 && Math.random() < dt * (G.hp - 0.42) * 70) {
    const f = auMonde(G.s + cos(G.psi) * 1.5, G.x + sin(G.psi) * 1.5, 0.95 + G.y);
    bouffees.push({
      p: f,
      v: [Math.random() - 0.5, 1.5 + Math.random(), Math.random() - 0.5],
      c: mix3([0.72, 0.73, 0.75], [0.05, 0.05, 0.055], sm(0.6, 0.95, G.hp)),
      a: 0.34,
      sz: 0.35,
      g: 1.6,
      l: 0,
      m: 1.5,
      h: 0,
    });
  }
  if (G.hp >= 1 && !G.hs) {
    G.hs = 5.5;
    if (play) say(tr('Car out of action'), tr('The tow truck is coming'));
  }
  if (G.hs > 0) {
    G.hs -= dt;
    if (G.hs <= 0) {
      G.hs = 0;
      reparer();
      const x = VOIES[1];
      cars_ = cars_.filter((c) => abs(c.s - G.s) > 28);
      Object.assign(G, { x, psi: 0, w: 0, vs: 0, vl: 0, y: 0, rl: 0, pp: 0 });
      camX = x;
      if (play) {
        if (chrono) G.time = max(1, G.time - 10);
        say(tr('Car repaired'), chrono ? tr('10 seconds lost') : tr('Have a good drive'));
      }
    }
  }
  // near misses and slipstream
  let slip = 0;
  for (const c of cars_) {
    const ds = c.s - G.s,
      ad = abs(G.x - c.x);
    if (c.dir > 0 && c.mode == 'd' && ds > 5 && ds < 30 && ad < 1.4 && G.v > 28) slip = 1;
    if (!c.near && ds < 0 && ds > -9 && G.v > 18 && G.v - c.vs > 9 && c.mode == 'd') {
      c.near = 1;
      if (ad < c.hw + G.hw + 0.75 && play && live && G.y <= 0) {
        G.combo++;
        Snd.whoosh();
        G.wind = min(1, G.wind + 0.12);
        pop(
          (c.dir < 0 ? tr('Head-on') : tr('Near miss')) + (G.combo > 1 ? ' ×' + G.combo : ''),
          (c.dir < 0 ? 500 : 250) * min(8, G.combo),
        );
      }
    }
  }
  G.slip = damp(G.slip || 0, slip, 5, dt);
  if (slip) {
    G.wind = min(1, G.wind + dt * 0.2);
    G.vs += dt * 1.2;
  }
  G.wind = min(1, G.wind + dt * 0.008);
  G.bq = play && live && abs(G.v) < 1.2 && !G.hors && !G.hs && !Pol.arr ? (G.bq || 0) + dt : 0;
  if (G.bq > 5 && G.bq - dt <= 5) say(tr('Stuck?'), tr('Reverse with ↓ or press T'));
  // stages
  if (play && live) {
    G.run += dt;
    if (chrono) G.time -= dt;
    G.score += max(0, G.v) * dt * (2 + (G.boost ? 2 : 0));
    const k = floor(G.s / SL);
    if (k > G.stage && k <= NS) {
      const t = Math.round(EX[G.stage] * DIFF[diff].t * tNeige());
      flash = 0.35;
      Snd.gate();
      if (k >= NS) {
        G.stage = NS - 1;
        end(true);
      } else {
        G.stage = k;
        G.time += t;
        Snd.stage(k);
        say(STAGES[k].name, chrono ? '+' + t + tr(' seconds') : STAGES[k].sub);
      }
    }
    if (chrono) {
      if (G.time <= 0) {
        G.time = 0;
        end(false);
      }
      const c = Math.ceil(G.time);
      if (c <= 5 && c != G.lb && c > 0) {
        Snd.beep(76, 0.08);
      }
      G.lb = c;
    }
  }
  if (mode != 'jeu' && G.s > TOTAL + (mode == 'fin' ? APR * 0.6 : -300)) {
    reset(400);
    G.vs = G.v = 24;
  }
  // particles
  for (const p of bouffees) {
    p.l += dt;
    for (let i = 0; i < 3; i++) p.p[i] += p.v[i] * dt;
    if (p.gr) p.v[1] -= p.gr * dt;
    else p.v = p.v.map((v) => v * (1 - 1.6 * dt));
    p.sz += p.g * dt;
  }
  bouffees = bouffees.filter((p) => p.l < p.m);
  if (bouffees.length > 500) bouffees.splice(0, bouffees.length - 500);
  shake = max(0, shake - dt * 1.5);
  flash = max(0, flash - dt * 0.9);
  const av_ = abs(G.v),
    RP = [0, 11, 21, 32, 44, 58, 200],
    gr = RP.findIndex((x, i) => av_ < RP[i + 1]),
    rpm = clamp(
      ((av_ - RP[gr]) / (min(RP[gr + 1], VBOOST + 4) - RP[gr])) * 0.58 + 0.36 + (av_ < 3 ? -0.2 : 0),
      0.12,
      1,
    );
  G.gear = G.v < -0.6 ? 'R' : gr + 1;
  G.rpm = damp(G.rpm || 0, rpm, 9, dt);
  const lv = mode == 'jeu' ? 1 : mode == 'titre' ? 0.25 : 0.4;
  Snd.engine(
    G.rpm,
    I.u ? 1 : 0.2,
    G.v,
    clamp(G.gl * 5 + (G.patine ? 0.4 : 0) + (I.h && G.v > 6 ? 0.6 : 0), 0, 1) *
      (1 - Wx.wet * 0.7) *
      (1 - Wx.snow * 0.9) +
      (G.rail > 0 ? 0.5 : 0),
    G.boost,
    lv * (G.hs > 0 ? 0.15 : 1) * (Ral.t > 0 ? 0.5 : 1),
    AU.e,
  );
  Snd.siren(play && mode != 'pause' ? (Pol.sir || 0) * lv : 0, Pol.niv);
  Snd.meteo(N_.rain, Wx.gust, lv);
}
let eyeN = [0, 0, 0];
function view(dt) {
  const AU = AUTOS[auto_],
    c = path(G.s, G.x),
    yaw = c.h + G.psi,
    pt = Math.atan(c.sl),
    by = c.y + 0.05 + G.y + 0.6 * (1 - cos(G.rl)) + abs(sin(G.rl)) * 0.35,
    hood = camMode == 1 && mode != 'titre' && Ral.t <= 0 && !G.hors;
  meteoStep(dt, G.s, T);
  hero.position.set(c.x, by, c.z);
  hero.rotation.set(pt * cos(G.psi) + G.pitch + G.pp, -yaw, G.roll - G.rl);
  const shk = G.v > 5 ? (Math.random() - 0.5) * 0.004 * (1 + G.off * 5) : 0;
  hero.position.y += shk;
  hero.visible = !hood;
  hero.updateMatrixWorld();
  for (let i = 0; i < 4; i++) {
    const f = i < 2,
      q = i % 2 ? 1 : -1,
      w = wheels[i],
      p = new V3(q * (f ? AU.fw : AU.rw), 0.345, f ? -AU.wb : AU.wb).applyEuler(
        new THREE.Euler(pt * cos(G.psi) + G.pp, -yaw, -G.rl, 'YXZ'),
      );
    w.position.set(c.x + p.x, by + p.y, c.z + p.z);
    w.rotation.set(
      -G.spin * -1,
      -(yaw + (f ? G.de : 0)),
      -G.rl + (G.hp > 0.3 ? (i % 2 ? 1 : -1) * sm(0.3, 1, f ? G.av : G.hp * 0.6) * 0.16 : 0),
    );
    w.visible = !hood;
  }
  debrisVue(dt * 1);
  AU.phare.value = G.av > 0.35 ? (G.av > 0.75 ? 0.12 : 0.4 + 0.6 * step_(sin(T * 31) * sin(T * 7.3) + 0.4)) : 1;
  AU.fis.value = G.fis;
  AU.brake.value = 0.55 + UN.uNight.value * 0.4 + max(0, N_.k - 0.3) * 0.6 + G.brake * 2.4;
  traficVue();
  cielVue(dt);
  passagersVue(dt);
  const sv = max(0, G.v) / 80;
  camX = damp(camX, G.x, 7, dt);
  camP_ = damp(camP_, clamp(G.psi, -1.1, 1.1) * 0.62, 3.2, dt);
  let eye,
    at,
    fov = 57 + 17 * sv ** 1.5 + (G.boost ? 7 : 0);
  const j = calm ? 0 : shake + max(0, Wx.gust - 0.6) * 0.05 * sv,
    J = () => (Math.random() - 0.5) * j * 0.35;
  if (mode == 'titre') {
    const a = 2.45 + 0.55 * sin(T * 0.13),
      r = 5.6 + 0.7 * sin(T * 0.17),
      X = sin(a) * r,
      Z = cos(a) * r,
      q = path(G.s - Z, G.x + X);
    eye = [q.x, max(q.y, c.y) + 1.0 + 0.35 * sin(T * 0.11), q.z];
    const d = norm([c.x - eye[0], 0, c.z - eye[2]]),
      o = W / Hh > 1.2 ? 1.35 : 0;
    at = [c.x + d[2] * o, c.y + 0.62 - (o ? 0 : 0.5), c.z - d[0] * o];
    fov = 46;
  } else if (G.hors) {
    const q = camHors(dt, c, by);
    eye = q.eye;
    at = q.at;
    fov = q.fov;
  } else if (Ral.t > 0 && Ral.cam) {
    const k = 1 - Ral.t / 3.1,
      q = path(Ral.cam[0] + k * 1.6, Ral.cam[1] * (1 - k * 0.12));
    const cs = Ral.cam[0] + k * 1.6,
      cx = Ral.cam[1] * (1 - k * 0.12);
    let hl = 0;
    for (const o of [G, ...cars_]) {
      const g = max(abs(o.s - cs) - o.hl, abs(o.x - cx) - o.hw - 0.4);
      hl = max(hl, sm(4.5, 1.2, g) * ((o.k > 3 && o.k < 7 ? 4.6 : 2.6) + (o.y || 0)));
    }
    Ral.h = Ral.h == null ? hl : max(hl, Ral.h - dt * 1.5);
    eye = [q.x, q.y + max(Ral.cam[2] + k * 0.7, Ral.h), q.z];
    at = [c.x, by + 0.65, c.z];
    fov = 46 - 6 * k;
  } else if (hood) {
    const q = path(G.s + 0.5, G.x);
    eye = [q.x + J(), q.y + 1.15 + AU.cam + J(), q.z];
    const t = path(G.s + 26 * cos(G.psi), G.x + 26 * sin(G.psi));
    at = [t.x, t.y + 0.9, t.z];
    fov += 4;
  } else {
    const back = 6.1 - 0.7 * sv + (G.boost ? 0.7 : 0) + AU.cam,
      q = path(G.s - back * cos(camP_), camX * 0.95 - back * sin(camP_));
    eye = [q.x + J(), q.y + 2.0 + AU.cam + J(), q.z + J()];
    const f = path(G.s + 13 * cos(camP_), camX * 0.88 + 13 * sin(camP_));
    at = [f.x, f.y + 1.0, f.z];
  }
  if (window.__cam) {
    const f = window.__cam,
      q = path(G.s + f[1], G.x + f[0]);
    eye = [q.x, c.y + f[2], q.z];
    const v_ = f[5] != null ? path(G.s + f[5], f[6] || 0) : c;
    at = [v_.x, v_.y + (f[3] ?? 0.6), v_.z];
    if (f[5] != null) {
      const e_ = path(G.s + f[1], f[0]);
      eye = [e_.x, e_.y + f[2], e_.z];
    }
    fov = f[4] || 40;
  }
  if (W / Hh < 1) fov += 16;
  if (!cam) cam = { fov };
  cam.fov = damp(cam.fov, fov, 5, dt);
  resize();
  camera.fov = cam.fov;
  camera.position.set(...eye);
  const rl = mode == 'titre' ? 0 : clamp(G.ay, -10, 10) * 0.0022 * (Ral.t > 0 ? 0 : 1) * (calm ? 0 : 1);
  camera.up.set(-cos(c.h) * sin(-rl), cos(rl), -sin(c.h) * sin(-rl));
  camera.lookAt(...at);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const fw = [sin(yaw), 0, -cos(yaw)];
  UN.uTime.value = T % 3600;
  UN.uHead.value.set(c.x + fw[0] * 2, c.y + 0.7, c.z + fw[2] * 2);
  UN.uHeadD.value.set(...norm([fw[0], c.sl - 0.05, fw[2]]));
  light(G.s, [c.x + fw[0] * 58, c.y, c.z + fw[2] * 58], dt);
  let li = 0;
  for (const l of UN.uLamp.value) l.w = 0;
  for (const l of lampL) if (l[0] > G.s - 25 && li < 8) UN.uLamp.value[li++].set(l[1], l[2], l[3], 1);
  // spray and powder snow thrown up by the wheels
  const wet = Wx.wet * (1 - Wx.snow),
    sn = Wx.snow;
  if ((wet > 0.35 || sn > 0.3) && mode != 'pause') {
    const amb = UN.uFogA.value,
      co = sn > 0.3 ? [0.78, 0.82, 0.9] : [amb.r * 1.2 + 0.04, amb.g * 1.2 + 0.04, amb.b * 1.2 + 0.045];
    const jet = (s, x, v, w, n) => {
      if (v < 14) return;
      for (const q of [-1, 1])
        if (Math.random() < n) {
          const p = path(s, x + q * w),
            h = p.h;
          bouffees.push({
            p: [p.x + (Math.random() - 0.5) * 0.3, p.y + 0.18, p.z + (Math.random() - 0.5) * 0.3],
            v: [
              sin(h) * v * 0.45 + (Math.random() - 0.5) * 2.4,
              1.1 + Math.random() * 1.7,
              -cos(h) * v * 0.45 + (Math.random() - 0.5) * 2.4,
            ],
            c: co,
            a: 0.16 * max(wet, sn),
            sz: 0.35,
            g: 3.4,
            l: 0,
            m: 0.5 + Math.random() * 0.4,
            h: 0,
          });
        }
    };
    jet(G.s - 1.7, G.x, G.v, 0.85, dt * 46 * Ral.k);
    for (const k of cars_)
      if (k.dir > 0 && abs(k.s - G.s - 45) < 65) jet(k.s - k.hl, k.x, k.v, k.hw * 0.85, dt * 26 * Ral.k);
  }
  const list = bouffees.map((p) => ({
    p: p.p,
    c: p.c,
    a: p.a * (1 - p.l / p.m) * min(1, p.l * 14 + 0.2),
    sz: p.sz,
    h: p.h,
  })); // dead leaves
  const lf = MONDE ? 0 : max(0, 1 - abs(G.s - SL * 2.5) / (SL * 0.62));
  if (lf > 0) {
    while (amb_.length < 130) amb_.push([Math.random() * 44, Math.random() * 15, Math.random() * 44, Math.random()]);
    const w = (v, o, m) => ((((v - o) % m) + m) % m) + o;
    for (let i = 0; i < 130 * min(1, lf * 3); i++) {
      const a = amb_[i];
      a[1] -= dt * (0.8 + a[3] * 0.8);
      a[0] += dt * (1 + Wx.gust * 8 + sin(T * 2 + i));
      const x = w(a[0], eye[0] - 22, 44),
        y = w(a[1], eye[1] - 4, 15),
        z = w(a[2], eye[2] - 22, 44);
      if (hypot(x - eye[0], y - eye[1], z - eye[2]) > 4)
        list.push({ p: [x, y, z], c: mul3([0.75, 0.22 + 0.22 * a[3], 0.04], 0.35), a: 0.9, sz: 0.035, h: 1 });
    }
  }
  setParts(list);
  precipView(dt);
  spinRotors(T, Wx.gust);
  sea.position.set(eye[0], 0, eye[2]);
  sea.updateMatrixWorld();
  vueMonde(-eye[2], G.s);
  cull(-eye[2]);
  skyTick(dt, skyAll);
  skyAll = false;
  renderer.info.reset();
  renderer.shadowMap.needsUpdate = true;
  UN.uReflOn.value = Wx.wet > 0.18 && Wx.snow < 0.9 ? 1 : 0;
  if (UN.uReflOn.value) {
    UN.uReflOn.value = 0;
    const rp = path(G.s + 22);
    const sl = rp.sl;
    reflect([rp.x, rp.y + 0.03, rp.z], norm([-sl * sin(rp.h), 1, sl * cos(rp.h)]));
    UN.uReflOn.value = 1;
  }
  const lu = lens.uniforms;
  lu.get('bl').value = calm ? 0 : clamp((sv - 0.65) * 0.6, 0, 0.24) + (G.boost ? 0.45 : 0);
  lu.get('fl_').value = flash * 0.4;
  lu.get('tt').value = T % 600;
  lu.get('dr').value = mode == 'titre' ? 0 : max(N_.rain - 0.12, 0) * (0.5 + 0.3 * sv);
  composer.render(dt);
}
let skyAll = true,
  camP_ = 0;
const step_ = (x) => (x > 0 ? 1 : 0);
const amb_ = [];
function hud2(k) {
  const l = LIMITE[G.stage];
  $('li').textContent = l;
  $('li').classList.toggle('ex', k > l * 1.05);
  $('ca').style.transform = 'scaleX(' + (1 - G.hp).toFixed(3) + ')';
  $('cw').classList.toggle('bas', G.hp > 0.6);
  const r = RADARS.find((r) => !r.vu && r.s > G.s && r.s - G.s < 420);
  $('ra').textContent = r && mode == 'jeu' ? tr('Speed camera in ') + Math.round((r.s - G.s) / 10) * 10 + ' m' : '';
  document.body.classList.toggle('pol', Pol.niv > 0);
  $('po').textContent = Pol.niv
    ? Pol.arr > 0.3
      ? tr('Police: they’re stopping you!')
      : Pol.loin > 1
        ? tr('Police: you’re losing them')
        : tr('Police on your tail') + (Pol.niv > 1 ? tr(', level ') + Pol.niv : '')
    : '';
}
let hudT = 0;
function hud(dt) {
  hudT -= dt;
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').className = '';
  if (hudT > 0) return;
  hudT = 0.05;
  const k = Math.round(abs(G.v) * 3.6);
  hud2(k);
  $('sp').textContent = k;
  $('ge').textContent = G.gear;
  $('ti').textContent = chrono ? Math.ceil(G.time) : fmt(G.run);
  $('tl').textContent = chrono ? tr('seconds') : tr('free drive');
  $('ti').classList.toggle('hot', chrono && G.time < 10 && mode == 'jeu');
  $('sc').textContent = num(G.score);
  $('wi').style.transform = 'scaleX(' + G.wind.toFixed(3) + ')';
  $('w').classList.toggle('full', G.wind > 0.95);
  $('w').classList.toggle('slip', !!(G.slip > 0.5));
  $('st').textContent = STAGES[G.stage].name;
  $('pr').style.transform = 'scaleX(' + clamp(G.s / TOTAL, 0, 1) + ')';
}
function frame(t) {
  requestAnimationFrame(frame);
  let dt = min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  if (mode == 'pause') return;
  slow = mix(slow, dt, 0.03);
  if (T > 5 && slow > 0.0215 && resScale > 0.5 && !document.hidden) {
    resScale *= 0.88;
    slow = 0.015;
  }
  const rd = dt;
  dt *= tempsRalenti(rd);
  const n = Math.ceil(dt / 0.0085) || 1;
  for (let i = 0; i < n; i++) step(dt / n);
  view(dt);
  hud(rd);
}
$('go').onclick = start;
$('again').onclick = start;
$('res').onclick = pause;
$('menu').onclick = $('menu2').onclick = () => {
  Snd.pause(false);
  reset(700);
  G.vs = G.v = 22;
  skyAll = true;
  show('titre');
};
$('bm').onclick = music;
$('bf').onclick = full;
$('pz').onclick = pause;
for (const b of document.querySelectorAll('[data-c]'))
  b.onclick = () => {
    chrono = b.dataset.c == '1';
    document.querySelectorAll('[data-c]').forEach((q) => q.setAttribute('aria-pressed', q == b));
  };
if (matchMedia('(pointer:coarse)').matches) {
  document.body.classList.add('touch');
  touch.on = 1;
  for (const b of document.querySelectorAll('[data-t]')) {
    const k = b.dataset.t,
      f = (v) => (e) => {
        e.preventDefault();
        touch[k] = v;
        if (k == 'd') touch.on = v ? 0 : 1;
      };
    b.addEventListener('pointerdown', f(1));
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, f(0));
  }
}
setTimeout(async () => {
  try {
    await boot((p) => ($('lb').style.transform = 'scaleX(' + p + ')'));
    titleRec();
    reset(700);
    G.vs = G.v = 22;
    show('titre');
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    $('load').textContent = tr('The game could not start: ') + e.message;
    throw e;
  }
}, 30);
async function boot(prog) {
  const L = (k, s) => loadT(TEX[k], s);
  [TX.stone, TX.stoneN, TX.plaster, TX.plasterN, TX.roof, TX.roofN, UN.uWat.value] = await Promise.all([
    L('stone', 1),
    L('stoneN'),
    L('plaster', 1),
    L('plasterN'),
    L('roof', 1),
    L('roofN'),
    L('water'),
  ]);
  TX.fac = await Promise.all(TEX.fac.map((u) => loadT(u, 1)));
  TX.facN = await Promise.all(TEX.facN.map((u) => loadT(u)));
  UN.uCol.value = await arrayTex(TEX.col, 1);
  UN.uNor.value = await arrayTex(TEX.nor);
  signT = signTexture();
  materials();
  prog(0.05);
  await buildLand(prog);
  await buildScene(prog);
  prog(0.85);
  await pause_();
  buildCars();
  await Promise.all(PASS.att);
  prog(0.95);
  await pause_();
}
// Choice of car, paint and weather
function menuAuto() {
  $('au').replaceChildren(
    ...Object.keys(AUTOS).map((k) => {
      const b = document.createElement('button');
      b.textContent = AUTOS[k].n;
      b.setAttribute('aria-pressed', k == auto_);
      b.onclick = () => {
        auto_ = k;
        setAuto();
        reset(G.s);
        G.vs = G.v = 20;
        menuAuto();
        save();
      };
      return b;
    }),
  );
  $('ad').textContent = AUTOS[auto_].d;
  $('te').replaceChildren(
    ...TEINTES.map(([n, c], i) => {
      const b = document.createElement('button');
      b.className = 'pt';
      b.style.background = c;
      b.title = n;
      b.setAttribute('aria-label', tr('Paint: ') + n);
      b.setAttribute('aria-pressed', teinte[auto_] == i);
      b.onclick = () => {
        teinte[auto_] = i;
        setAuto();
        menuAuto();
        save();
      };
      return b;
    }),
  );
}
function save() {
  try {
    localStorage.setItem('therun-auto', JSON.stringify({ auto_, teinte, diff }));
  } catch {}
}
try {
  const o = JSON.parse(localStorage.getItem('therun-auto') || '{}');
  if (AUTOS[o.auto_]) {
    auto_ = o.auto_;
    Object.assign(teinte, o.teinte);
  }
  if (DIFF[o.diff]) diff = o.diff;
} catch {}
menuAuto();
function menuRoute() {
  $('ro').replaceChildren(
    ...[
      [1, tr('Grand Tour: Riviera, Normandy, Alps, Canada')],
      [0, tr('Original route')],
    ].map(([v, n]) => {
      const b = document.createElement('button');
      b.textContent = n;
      b.setAttribute('aria-pressed', !!v == MONDE);
      b.onclick = () => {
        if (!!v == MONDE) return;
        save();
        try {
          localStorage.setItem('therun-route', v ? 'tour' : 'origine');
        } catch {}
        b.textContent = tr('Loading…');
        setTimeout(() => (b.textContent = tr('Reload the page to switch')), 2500);
        location.reload();
      };
      return b;
    }),
  );
}
menuRoute();
$('la').replaceChildren(
  ...Object.entries(LANGS).map(([k, n]) => {
    const b = document.createElement('button');
    b.textContent = n;
    b.lang = k;
    b.setAttribute('aria-pressed', k == LANG);
    b.onclick = () => {
      if (k == LANG) return;
      save();
      try {
        localStorage.setItem('therun-lang', k);
      } catch {}
      b.textContent = '…';
      setTimeout(() => (b.textContent = n), 2500);
      location.reload();
    };
    return b;
  }),
);
if (!MONDE)
  $('intro').textContent = tr(
    'Five stages, one road, the wind at your back. Reach the lighthouse before time runs out, and watch out for speed cameras.',
  );
function menuDiff() {
  $('df').replaceChildren(
    ...Object.keys(DIFF).map((k) => {
      const b = document.createElement('button');
      b.textContent = DIFF[k].n;
      b.setAttribute('aria-pressed', k == diff);
      b.onclick = () => {
        diff = k;
        menuDiff();
        save();
      };
      return b;
    }),
  );
}
menuDiff();
$('mt').replaceChildren(
  ...MKEYS.map((k) => {
    const b = document.createElement('button');
    b.textContent = k == 'auto' ? tr('Changing') : METEO[k].n;
    b.dataset.m0 = k;
    b.setAttribute('aria-pressed', k == choix);
    b.onclick = () => nextMeteo(k);
    return b;
  }),
);
// Debug API, used by the automated checks (see docs/ARCHITECTURE.md)
window.theRun = {
  G,
  sortir,
  PASS,
  OBST,
  Pol,
  Ral,
  RADARS,
  DEBRIS,
  Ciel,
  lancerAvion,
  choc,
  newCar,
  abimer,
  reparer,
  ajoute: (k, ds, x, dir, v = 0) => {
    const c = newCar({}, G.s + ds, dir);
    const g = GENRE[k];
    Object.assign(c, {
      k,
      hl: g.hl,
      hw: g.hw,
      m: g.m,
      I: g.m * g.hl ** 2 * 0.36,
      x,
      tx: x,
      li: abs(x) > 3.4 ? 1 : 0,
      v,
      v0: v,
      vs: dir * v,
    });
    cars_.push(c);
    return c;
  },
  vide: () => {
    cars_ = [];
  },
  Wx,
  N_,
  renderer,
  scene,
  AUTOS,
  go: (s, v = 70) => {
    G.s = s;
    G.v = G.vs = v;
    G.vl = G.w = G.psi = 0;
    G.x = VOIES[0];
    G.cd = 0;
    G.stage = clamp(floor(s / SL), 0, NS - 1);
    skyAll = true;
    spawnAll();
  },
  auto: (v) => (auto = v),
  sim: (sec, f = 60) => {
    for (let i = 0; i < sec * f; i++) {
      if (Ral.t > 0) finRalenti();
      step(1 / f);
      meteoStep(1 / f, G.s, T);
    }
  },
  meteo: (k, now) => {
    nextMeteo(k);
    if (now) {
      Object.assign(N_, METEO[k]);
      Wx.wet = METEO[k].rain ? 1 : 0;
      Wx.snow = METEO[k].snow ? 1 : 0;
      Wx.gust = METEO[k].wind * 0.6;
      skyAll = true;
    }
  },
  voiture: (k) => {
    auto_ = k;
    setAuto();
    menuAuto();
  },
  cam: (f) => {
    window.__cam = f;
  },
  cars: () => cars_,
  get res() {
    return resScale;
  },
};
