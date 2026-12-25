// ---------- Physics: road frame (s: forward, x: right), yaw psi positive to the right ----------
// Difficulty: grip, barrier strength, police, seconds earned
const DIFF = {
  facile: { n: tr('Easy'), mu: 1.1, bar: 1.6, pol: 1, t: 1.3 },
  normal: { n: 'Normal', mu: 1, bar: 1, pol: 3, t: 1 },
  difficile: { n: tr('Hard'), mu: 0.96, bar: 0.85, pol: 3, t: 0.85 },
};
let diff = 'normal';
const GRV = 9.81,
  WALL = 9.25,
  VOIES = [1.72, 5.13];
const PHY = {
  tramontane: {
    m: 1350,
    I: 2000,
    P: 330e3,
    vm: 78,
    a: 1.22,
    b: 1.3,
    h: 0.44,
    av: 0,
    hl: 2.17,
    hw: 0.97,
    mu: 1.14,
    wet: 0.74,
    neige: 0.448,
    tq: 9,
  },
  embrun: {
    m: 1760,
    I: 2700,
    P: 200e3,
    vm: 56,
    a: 1.34,
    b: 1.34,
    h: 0.55,
    av: 0.5,
    hl: 2.22,
    hw: 0.93,
    mu: 1.04,
    wet: 0.82,
    neige: 0.52,
    tq: 7.6,
  },
};
const pac = (a) => sin(1.42 * Math.atan(18 * a));
const adherence = (P) => P.mu * mix(mix(1, P.wet, Wx.wet), P.neige, Wx.snow);
// One car step: "bicycle" model with saturating tyres, load transfer and friction circle
function conduire(G, P, I, dt, pt, ab) {
  const c = cos(G.psi),
    n = sin(G.psi);
  let u = G.vs * c + G.vl * n,
    q = -G.vs * n + G.vl * c;
  const L = P.a + P.b,
    bord = abs(G.x) > 6.95,
    mu = adherence(P) * DIFF[diff].mu * (bord ? 0.8 : 1),
    W = P.m * GRV,
    au = abs(u),
    beta = au > 3 ? Math.atan2(q, au) : 0;
  const dm = min(0.56, Math.atan((L * mu * GRV * 1.1) / max(u * u, 12)) + 0.03);
  G.dm = dm;
  const sg = u < -0.5 ? -1 : 1;
  let cible = I.de ?? I.t * dm + (au > 8 && !I.h ? Math.atan(L * pt.k) * 0.45 : 0);
  if (au > 7) cible += Math.sign(beta) * clamp(abs(beta) - 0.115, 0, 0.5) * (I.h ? 0.35 : 0.95);
  G.de = damp(G.de, clamp(cible, -0.6, 0.6), I.de != null ? 16 : 9, dt);
  let Fm = 0,
    Fb = 0;
  const pw = P.P * (G.boost ? 1.55 : 1) * (1 - 0.45 * sm(0.45, 1, ab)),
    sec = ab >= 1;
  if (I.d && !I.u && u < 1.2 && !I.b && G.revOk) {
    Fm = u > -8 ? -P.m * 3.2 * I.d : 0;
  } else if (I.d) Fb = I.d * mu * W * 0.97;
  if (!sec && (I.u || G.boost) && !I.d) Fm = max(I.u, G.boost) * min(pw / max(au, 7), P.m * P.tq) * (u < -1 ? 1.3 : 1);
  G.revOk = !I.d || (u < 1.2 && G.revOk) || au < 0.3;
  const chg = 0.56 + 0.1 * (1 - P.av),
    lim = mu * W * (P.av ? 0.97 : chg);
  const patine = Fm > lim;
  Fm = clamp(Fm, -lim, lim);
  if (au > 6 && !I.h) {
    const la = min(1, abs(G.w * u) / (mu * GRV)),
      k = sqrt(max(0.1, 1 - la * la)),
      lm = lim * k * (P.av ? 0.95 : 0.94 - 0.16 * min(1, la * 3)) * (1 - clamp((abs(beta) - 0.09) * 5, 0, 0.8));
    Fb *= max(k, 0.35);
    Fm = clamp(Fm, -lm, lm);
  }
  const cd = P.P / P.vm ** 3,
    res =
      cd * u * au + Math.sign(u) * min(1, au) * P.m * (0.16 + (I.u ? 0 : 0.55) + (sec ? 1.6 : 0) + (bord ? 0.7 : 0));
  let ax = (Fm - Fb * Math.sign(u) * min(1, au * 2) - res) / P.m - GRV * pt.sl * c;
  const lt = clamp(((P.h / L) * ax) / GRV, -0.25, 0.25),
    zf = W * (P.b / L - lt),
    zr = W * (P.a / L + lt);
  const tf = min(1, (abs(Fm) * P.av + Fb * 0.7) / (mu * zf)),
    tr = min(1, (abs(Fm) * (1 - P.av) + Fb * 0.3) / (mu * zr));
  const kf = sqrt(1 - 0.8 * tf * tf);
  let kr = sqrt(1 - 0.8 * tr * tr);
  if (I.h) {
    kr = 0.3;
    ax -= Math.sign(u) * min(1, au) * mu * 0.32 * GRV;
  }
  let gl = 0;
  if (au > 4) {
    const af = G.de * sg - Math.atan2(q + P.a * G.w, au),
      ar = -Math.atan2(q - P.b * G.w, au);
    const Ff = mu * zf * pac(af) * kf,
      Fr = mu * zr * (I.h ? 1 : 1.1) * pac(ar) * kr;
    gl = max(abs(ar) - 0.085, (abs(af) - 0.11) * 0.7, 0);
    u += (ax + q * G.w - (Ff * sin(G.de)) / P.m) * dt;
    q += ((Ff * cos(G.de) + Fr) / P.m - u * G.w) * dt;
    G.w += ((P.a * Ff * cos(G.de) - P.b * Fr) / P.I) * dt;
    const wr = clamp((u * G.de) / (L * (1 + (u * u) / 5200)), (-mu * GRV) / au, (mu * GRV) / au);
    G.w += (wr - G.w) * (I.h ? 0.2 : 3.4) * dt;
    q -= q * (I.h ? 0.1 : 0.55) * dt;
  } else {
    const u0 = u;
    u += ax * dt;
    if (I.d && Fb && u0 * u < 0) u = 0;
    if (!I.u && !I.d && abs(u) < 0.25 && abs(pt.sl) < 0.2) u *= 1 - 6 * dt;
    G.w = damp(G.w, (u * Math.tan(G.de)) / L, 10, dt);
    q = damp(q, G.w * P.b, 10, dt);
  }
  const c2 = cos(G.psi),
    n2 = sin(G.psi);
  G.vs = u * c2 - q * n2;
  G.vl = u * n2 + q * c2;
  G.v = u;
  G.vq = q;
  G.gl = gl;
  G.ax = damp(G.ax || 0, ax, 9, dt);
  G.ay = damp(G.ay || 0, G.w * u, 9, dt);
  G.patine = patine && au < 16;
}
function avancer(o, dt, k) {
  const sd = o.vs / (1 - o.x * k);
  o.s += sd * dt;
  o.x += o.vl * dt;
  o.psi += (o.w - (o.hero ? k * sd : 0)) * dt;
}
// Collisions between oriented boxes
const axes = (o) => [
  [cos(o.psi), sin(o.psi)],
  [-sin(o.psi), cos(o.psi)],
];
const coins = (o, e = 0) => {
  const [f, r] = axes(o),
    p = [];
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      p.push([
        o.s + f[0] * (o.hl + e) * a + r[0] * (o.hw + e) * b,
        o.x + f[1] * (o.hl + e) * a + r[1] * (o.hw + e) * b,
      ]);
  return p;
};
const dedans = (p, o, e) => {
  const [f, r] = axes(o),
    d = [p[0] - o.s, p[1] - o.x];
  return abs(d[0] * f[0] + d[1] * f[1]) < o.hl + e && abs(d[0] * r[0] + d[1] * r[1]) < o.hw + e;
};
function impulsion(A, B, n, P, e, mu) {
  const ra = [P[0] - A.s, P[1] - A.x],
    rb = B ? [P[0] - B.s, P[1] - B.x] : [0, 0],
    X = (d, F) => d[0] * F[1] - d[1] * F[0];
  const vr = () => [
    A.vs - A.w * ra[1] - (B ? B.vs - B.w * rb[1] : 0),
    A.vl + A.w * ra[0] - (B ? B.vl + B.w * rb[0] : 0),
  ];
  const inv = (d) => 1 / A.m + X(ra, d) ** 2 / A.I + (B ? 1 / B.m + X(rb, d) ** 2 / B.I : 0),
    app = (d, j) => {
      A.vs += (d[0] * j) / A.m;
      A.vl += (d[1] * j) / A.m;
      A.w += (X(ra, d) * j) / A.I;
      if (B) {
        B.vs -= (d[0] * j) / B.m;
        B.vl -= (d[1] * j) / B.m;
        B.w -= (X(rb, d) * j) / B.I;
      }
    };
  let v = vr(),
    vn = v[0] * n[0] + v[1] * n[1];
  if (vn >= 0) return 0;
  const j = (-(1 + e) * vn) / inv(n);
  app(n, j);
  v = vr();
  const t = [-n[1], n[0]],
    vt = v[0] * t[0] + v[1] * t[1];
  app(t, clamp(-vt / inv(t), -mu * j, mu * j));
  A.w = clamp(A.w, -7, 7);
  if (B) B.w = clamp(B.w, -7, 7);
  return j;
}
function choc(A, B) {
  const D = [A.s - B.s, A.x - B.x];
  if (hypot(...D) > A.hl + B.hl + 1.5) return 0;
  const aa = axes(A),
    bb = axes(B);
  let best = 1e9,
    n = null;
  for (const d of [...aa, ...bb]) {
    const pr = (o, ax) => o.hl * abs(ax[0][0] * d[0] + ax[0][1] * d[1]) + o.hw * abs(ax[1][0] * d[0] + ax[1][1] * d[1]);
    const c = D[0] * d[0] + D[1] * d[1],
      o = pr(A, aa) + pr(B, bb) - abs(c);
    if (o <= 0) return 0;
    if (o < best) {
      best = o;
      n = c >= 0 ? d : [-d[0], -d[1]];
    }
  }
  const pts = [...coins(A).filter((p) => dedans(p, B, 0.12)), ...coins(B).filter((p) => dedans(p, A, 0.12))];
  const P = pts.length
    ? [0, 1].map((i) => pts.reduce((a, p) => a + p[i], 0) / pts.length)
    : [(A.s + B.s) / 2, (A.x + B.x) / 2];
  const k = B.m / (A.m + B.m);
  A.s += n[0] * best * k;
  A.x += n[1] * best * k;
  B.s -= n[0] * best * (1 - k);
  B.x -= n[1] * best * (1 - k);
  const j = impulsion(A, B, n, P, 0.16, 0.38);
  if (j > 0) {
    abimer(A, P, n, j / A.m, B);
    abimer(B, P, [-n[0], -n[1]], j / B.m, A);
  }
  return j;
}
function murs(o, dt) {
  let r = 0;
  for (const p of coins(o)) {
    const q = Math.sign(p[1]),
      d = abs(p[1]) - WALL;
    if (d > 0) {
      o.x -= q * d;
      const vn = max(0, (o.vl + o.w * (p[0] - o.s)) * q);
      if (o.hero && mode == 'jeu' && !o.hs && vn > SEUIL() && abs(o.vl) > SEUIL() * 0.62) {
        sortir(q, vn, [p[0], q * WALL]);
        return 0;
      }
      const j = impulsion(o, null, [0, -q], [p[0], q * WALL], 0.1, 0.24);
      r = max(r, 0.001);
      if (j > 0) {
        abimer(o, [p[0], q * WALL], [0, -q], j / o.m, null);
        r = max(r, vn);
      }
    }
  }
  return r;
}
// Take-off and rolling in big crashes
function envol(o, dv, cote) {
  if (dv < 12 || o.m > 6000 || o.y > 0.05) return;
  o.vy = min(5.2, 1.4 + (dv - 12) * 0.24);
  o.y = 0.02;
  const t = (2 * o.vy) / GRV;
  o.wr = dv > 19 ? (cote * 2 * PI) / t : cote * 1.3;
  o.wp = -0.5 * min(1, dv / 25);
}
function vol(o, dt) {
  if (o.y > 0 || o.vy > 0) {
    o.vy -= GRV * dt;
    o.y += o.vy * dt;
    o.rl += o.wr * dt;
    o.pp += o.wp * dt;
    if (o.y <= 0 && o.vy < 0) {
      const h = -o.vy;
      o.y = 0;
      o.vy = h > 2.4 ? h * 0.24 : 0;
      if (h > 2) {
        o.hero ? (Snd.hit(min(1, h * 0.2)), (shake = max(shake, h * 0.1))) : 0;
      }
      o.rl -= Math.round(o.rl / (2 * PI)) * 2 * PI;
      o.wr = o.vy > 0 ? -o.rl * 3 : 0;
      o.wp = o.vy > 0 ? -o.pp * 3 : 0;
    }
  } else if (o.rl || o.pp) {
    o.rl = damp(o.rl, 0, 9, dt);
    o.pp = damp(o.pp, 0, 9, dt);
  }
}

// ---------- Visible damage ----------
const bruit = (a, b) => vn(a * 7 + 31, b * 7 + 17) * 2 - 1,
  DEBRIS = [];
function memoriser(g) {
  for (const m of g.children) {
    const a = m.geometry.attributes;
    if (!m.userData.o) {
      m.userData.o = a.position.array.slice();
      m.userData.n = a.normal.array.slice();
      if (!a.aD) m.geometry.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(a.position.count), 1));
    }
  }
}
function reparer() {
  for (const k in AUTOS)
    for (const m of AUTOS[k].g.children)
      if (m.userData.o) {
        const a = m.geometry.attributes;
        a.position.array.set(m.userData.o);
        a.normal.array.set(m.userData.n);
        a.aD.array.fill(0);
        for (const n of ['position', 'normal', 'aD']) a[n].needsUpdate = true;
      }
  Object.assign(G, { hp: 0, av: 0, fis: 0 });
}
function froisser(px, pz, dx, dz, dv) {
  const py = 0.62,
    R = 0.55 + min(0.85, dv * 0.045),
    dep = min(0.34, 0.012 + dv * 0.019);
  for (const m of AUTOS[auto_].g.children) {
    if (m.userData.fixe || !m.userData.o) continue;
    const a = m.geometry.attributes,
      p = a.position.array,
      o = m.userData.o,
      n = a.normal.array,
      D = a.aD.array;
    let t = 0;
    for (let i = 0, k = 0; i < p.length; i += 3, k++) {
      const X = o[i] - px,
        Y = (o[i + 1] - py) * 0.62,
        Z = o[i + 2] - pz,
        r2 = (X * X + Y * Y + Z * Z) / (R * R);
      if (r2 >= 1) continue;
      t = 1;
      const f = (1 - r2) ** 2,
        b = bruit(o[i] * 0.8 + o[i + 2] * 0.6, o[i + 1] * 1.1 + o[i + 2] * 0.4),
        b2 = bruit(o[i + 2] * 1.1, o[i] * 1.1 + o[i + 1] * 0.6),
        d = dep * f * (0.72 + 0.6 * b);
      p[i] += dx * d + b2 * dep * f * 0.16;
      p[i + 1] += b * dep * f * 0.24;
      p[i + 2] += dz * d + b * dep * f * 0.12;
      const ex = p[i] - o[i],
        ey = p[i + 1] - o[i + 1],
        ez = p[i + 2] - o[i + 2],
        l = hypot(ex, ey, ez);
      const lm = 0.3 + 0.06 * b;
      if (l > lm) {
        const q = lm / l;
        p[i] = o[i] + ex * q;
        p[i + 1] = o[i + 1] + ey * q;
        p[i + 2] = o[i + 2] + ez * q;
      }
      const w = min(1, f * dv * 0.07);
      n[i] += b * w;
      n[i + 1] += b2 * w * 0.7;
      n[i + 2] += bruit(o[i + 1] * 3, o[i + 2] * 2) * w;
      const L = hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= L;
      n[i + 1] /= L;
      n[i + 2] /= L;
      D[k] = min(1, D[k] + f * min(0.9, 0.1 + dv * 0.05));
    }
    if (t) for (const q of ['position', 'normal', 'aD']) a[q].needsUpdate = true;
  }
}
const auMonde = (s, x, y = 0) => {
  const p = path(s, x);
  return [p.x, p.y + y, p.z];
};
function eclats(P, n, dv, col) {
  const w = auMonde(...P, 0.6),
    h = path(P[0]).h,
    vs = G.vs * 0.5,
    dir = (a, b) => [sin(h) * a + cos(h) * b, -cos(h) * a + sin(h) * b];
  for (let i = 0; i < min(16, dv * 0.9); i++) {
    const [a, b] = dir(
      vs + n[0] * dv * 0.3 + (Math.random() - 0.5) * dv * 0.7,
      n[1] * dv * 0.4 + (Math.random() - 0.5) * dv * 0.7,
    );
    DEBRIS.push({
      p: w.slice(),
      v: [a, 1.5 + Math.random() * min(6, dv * 0.4), b],
      r: [Math.random() * 6, Math.random() * 6],
      w: [(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16],
      z: [0.05 + Math.random() * 0.2, 0.012 + Math.random() * 0.02, 0.05 + Math.random() * 0.28],
      c: Math.random() < 0.5 ? col : [0.03, 0.03, 0.035],
      g: path(P[0]).y + 0.04,
      l: 0,
    });
  }
  if (DEBRIS.length > 120) DEBRIS.splice(0, DEBRIS.length - 120);
  for (let i = 0; i < min(70, dv * 4); i++) {
    const [a, b] = dir(vs + (Math.random() - 0.5) * dv, n[1] * dv * 0.4 + (Math.random() - 0.5) * dv * 0.9);
    const f = Math.random() < 0.5;
    bouffees.push({
      p: w.slice(),
      v: [a, Math.random() * 5 + 1, b],
      c: f ? [7, 3.4, 1] : [0.9, 1.1, 1.2],
      a: 1,
      sz: f ? 0.05 : 0.035,
      g: 0,
      l: 0,
      m: f ? 0.4 : 1.1,
      h: 1,
      gr: 10,
    });
  }
}
// o received a velocity change dv at point P, pushed along n
function abimer(o, P, n, dv, autre) {
  if (dv < 0.9) return;
  const [f, r] = axes(o),
    d = [P[0] - o.s, P[1] - o.x],
    lf = clamp(d[0] * f[0] + d[1] * f[1], -o.hl, o.hl),
    lr = clamp(d[0] * r[0] + d[1] * r[1], -o.hw, o.hw),
    nf = n[0] * f[0] + n[1] * f[1],
    nr = n[0] * r[0] + n[1] * r[1];
  if (o.hero) {
    froisser(lr, -lf, nr, -nf, dv);
    const g = max(0, dv - 1.6) * (autre ? 0.021 : 0.017);
    G.hp = min(1, G.hp + g);
    if (lf > 0.6) G.av = min(1, G.av + g * 1.4);
    if (dv > 7) G.fis = min(1, G.fis + dv * 0.022);
    if (dv > 2.5) {
      Snd.hit(min(1, 0.2 + dv * 0.05));
      shake = max(shake, min(0.9, dv * 0.05));
      G.combo = 0;
    }
    if (dv > 3) eclats(P, n, dv, lin(TEINTES[teinte[auto_]][1]));
    envol(o, dv, Math.sign(lr) || 1);
    if (dv > 9) ralenti(dv, P);
    if (autre?.pol && dv > 2) alerte(1, tr('You hit the police'));
  } else {
    const q = min(0.5, dv * 0.028);
    o.dm ??= [0, 0, 0, 0];
    const z = abs(nf) > abs(nr) ? (lf > 0 ? 0 : 1) : lr < 0 ? 2 : 3;
    o.dm[z] = min(0.55, o.dm[z] + q);
    if (dv > 2.6) {
      o.mode = 'w';
      o.tw = 0;
      envol(o, dv, Math.sign(lr) || 1);
    }
    if (!autre?.hero && dv > 4 && abs(o.s - G.s) < 150) eclats(P, n, dv * 0.6, o.col);
  }
}
// Slow motion
const Ral = { t: 0, k: 1, cd: 0, cam: null };
function ralenti(dv, P) {
  if (mode != 'jeu' || calm || Ral.t > 0 || Ral.cd > 0) return;
  Ral.t = 3.1;
  Ral.cd = 9;
  Ral.h = null;
  const q = G.x > 0 ? -1 : 1;
  Ral.cam = [G.s + clamp(G.vs * 0.22, -9, 9) + 3, clamp(G.x + q * 6.2, -8.3, 8.3), 1.15];
  document.body.classList.add('ral');
}
function finRalenti() {
  Ral.t = 0;
  Ral.long = 0;
  document.body.classList.remove('ral');
}
function tempsRalenti(dt) {
  Ral.cd = max(0, Ral.cd - dt);
  if (Ral.t > 0) {
    Ral.t -= dt;
    if (Ral.t <= 0) finRalenti();
  }
  Ral.k =
    Ral.long && Ral.t > 0.5
      ? Ral.t > 3.1
        ? 0.17
        : 0.42
      : Ral.t > 0.5
        ? 0.15
        : Ral.t > 0
          ? mix(1, 0.15, Ral.t / 0.5)
          : damp(Ral.k, 1, 8, dt);
  return Ral.k;
}

// ---------- Traffic ----------
const GENRE = [
  { n: 'citadine', hl: 1.95, hw: 0.87, m: 1100 },
  { n: 'berline', hl: 2.33, hw: 0.92, m: 1500 },
  { n: 'break', hl: 2.3, hw: 0.94, m: 1800 },
  { n: 'fourgon', hl: 2.72, hw: 1.0, m: 2700 },
  { n: 'porteur', hl: 4.25, hw: 1.22, m: 13000 },
  { n: 'semi', hl: 7.7, hw: 1.26, m: 32000 },
  { n: 'car', hl: 5.9, hw: 1.25, m: 14000 },
  { n: 'police', hl: 2.33, hw: 0.92, m: 1650 },
];
const TCOL = [
    '#c9ccce',
    '#2b2f35',
    '#7d868c',
    '#e9e8e3',
    '#24456b',
    '#7c1f22',
    '#3e5a4c',
    '#a89a82',
    '#53636d',
    '#b5632f',
  ].map(lin),
  PCOL = ['#e8e6df', '#1f4f73', '#8c2f2a', '#d8d6cf', '#2f5d4c', '#c4822b'].map(lin);
let cars_ = [];
const lib = (s, x, o, g = 16) => !cars_.some((c) => c !== o && abs(c.s - s) < g + c.hl && abs(c.x - x) < 2.3);
function newCar(c, s, dir) {
  const k = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6][(Math.random() * 16) | 0],
    g = GENRE[k],
    gros = k > 3,
    li = gros || Math.random() < 0.5 ? 1 : 0;
  for (const q in c) delete c[q];
  Object.assign(c, {
    k,
    dir,
    s,
    x: dir * VOIES[li],
    tx: dir * VOIES[li],
    li,
    hl: g.hl,
    hw: g.hw,
    m: g.m,
    I: g.m * (g.hl ** 2 + g.hw ** 2) * 0.36,
    psi: dir > 0 ? 0 : PI,
    w: 0,
    vl: 0,
    y: 0,
    vy: 0,
    rl: 0,
    pp: 0,
    wr: 0,
    wp: 0,
    mode: 'd',
    dm: [0, 0, 0, 0],
    near: 0,
    fr: 0,
    sp: 0,
    al: Math.random(),
    col: (gros ? PCOL : TCOL)[(Math.random() * (gros ? PCOL : TCOL).length) | 0],
  });
  c.v0 = (gros ? 20 : 23) + Math.random() * (gros ? 4 : 8) + (li ? 0 : 2.5);
  c.v = c.v0;
  c.vs = dir * c.v;
  return c;
}
const NA = 11,
  NB = 13;
function spawnAll() {
  cars_ = [];
  Pol.reset();
  for (let i = 0; i < NA; i++) cars_.push(newCar({}, G.s + 90 + i * 85 + Math.random() * 40, 1));
  for (let i = 0; i < NB; i++) cars_.push(newCar({}, G.s + 120 + i * 82 + Math.random() * 40, -1));
}
const lim = (k, mu) => sqrt((mu * GRV) / max(abs(k), 1e-4));
function devant(c, v, dt) {
  // free space ahead and speed not to exceed
  let vt = 1e3,
    ob = null,
    gm = 1e3;
  for (const o of [G, ...cars_]) {
    if (o === c) continue;
    const g = (o.s - c.s) * c.dir - c.hl - o.hl;
    if (g < -1 || g > 95 || g > v * 3.2 + 14) continue;
    const wx = c.hw + (abs(sin(o.psi)) * o.hl + abs(cos(o.psi)) * o.hw) + 0.3;
    if (abs(o.x - c.x) > wx && abs(o.x - c.tx) > wx) continue;
    const vo = o.vs * c.dir,
      t = sqrt(max(0, max(0, vo) ** 2 + 2 * (vo < -1 ? 3 : 4.6) * (g - 3.2)));
    if (t < vt) {
      vt = t;
      ob = o;
      gm = g;
    }
  }
  return { vt, ob, g: gm };
}
function rouler(c, dt) {
  if (abs(c.s - G.s) > 1500) {
    c.s += c.vs * dt;
    return;
  }
  const p = path(c.s);
  vol(c, dt);
  if (c.mode == 'w') {
    c.tw += dt;
    const mu = 0.62 * mix(mix(1, 0.7, Wx.wet), 0.4, Wx.snow),
      l = hypot(c.vs, c.vl),
      d = c.y > 0 ? 0 : mu * GRV * dt;
    const q = l > d ? (l - d) / l : 0;
    c.vs *= q;
    c.vl *= q;
    c.vl -= p.k * c.vs * abs(c.vs) * dt * 0.8;
    c.w *= 1 - (l < 0.3 ? 6 : 1.1) * dt;
    avancer(c, dt, p.k);
    murs(c, dt);
    c.v = c.vs * c.dir;
    c.fr = 1;
    return;
  }
  if (c.pol && c.mode != 'd') {
    Pol.piloter(c, p, dt);
    return;
  }
  const f = devant(c, c.v, dt);
  let vt = min(c.v0, lim(p.k, 0.42), lim(path(c.s + c.dir * c.v * 1.6).k, 0.42), f.vt);
  // lane blocked: change lane; oncoming vehicle: pull over to the edge
  c.ev = max(0, (c.ev || 0) - dt);
  if (f.ob && f.g < 60 && f.ob.vs * c.dir < -3) {
    c.ev = 1.3;
    if (!c.kl && f.ob.hero) {
      c.kl = 1;
      Snd.horn(clamp(1 - f.g / 90, 0.2, 1));
    }
  }
  if (c.ev > 0) c.tx = c.dir * min(7.4, VOIES[1] + 1.3);
  else {
    c.tx = c.dir * VOIES[c.li];
    if (f.ob && f.vt < c.v0 * 0.75 && !c.tl) {
      const n = 1 - c.li;
      if (
        !(c.k > 3 && n == 0 && f.ob.vs * c.dir > 8) &&
        lib(c.s + c.dir * 4, c.dir * VOIES[n], c, 20) &&
        (abs(G.x - c.dir * VOIES[n]) > 2.5 || abs(G.s - c.s) > 30)
      ) {
        c.li = n;
        c.tl = 4;
      }
    }
  }
  c.tl = max(0, (c.tl || 0) - dt);
  const a = clamp((vt - c.v) * 2.2, -7.8 * mix(1, 0.5, Wx.snow), c.k > 3 ? 1.1 : 2.4);
  c.fr = damp(c.fr, a < -0.8 ? 1 : 0, 10, dt);
  c.v = max(0, c.v + a * dt);
  const px = c.x;
  c.x += clamp((c.tx - c.x) * 1.5, -2.3, 2.3) * min(1, c.v / 6) * dt;
  const lx = (c.x - px) / max(dt, 0.001);
  c.vs = c.dir * c.v;
  c.vl = lx;
  c.s += (c.vs / (1 - c.x * p.k)) * dt;
  c.w = 0;
  const b = c.dir > 0 ? 0 : PI,
    e = Math.atan2(lx * c.dir, max(c.v, 4));
  c.psi = damp(c.psi, b + e, 8, dt);
}

// ---------- Speed cameras and police ----------
const LIMITE = MONDE ? [90, 80, 70, 90] : [90, 110, 80, 70, 90],
  RADARS = [];
for (let k = 0; k < NS; k++) for (const d of [1050, 2350]) RADARS.push({ s: k * SL + d, l: LIMITE[k], vu: 0 });
const Pol = {
  niv: 0,
  t: 0,
  loin: 0,
  arr: 0,
  bar: 0,
  sig: 0,
  pv: 0,
  reset() {
    Object.assign(Pol, { niv: 0, t: 0, loin: 0, arr: 0, bar: 14, sig: 0, pv: 0 });
    for (const r of RADARS) {
      r.vu = r.s < G.s ? 1 : 0;
      r.pol = 0;
    }
  },
  nouvelle(s, x, mode, psi = 0) {
    const c = newCar({}, s, 1);
    Object.assign(c, {
      k: 7,
      pol: 1,
      mode,
      x,
      tx: x,
      psi,
      hl: 2.33,
      hw: 0.92,
      m: 1650,
      I: 3200,
      v: 0,
      vs: 0,
      col: [0.8, 0.81, 0.83],
      gy: mode == 'park' ? 0 : 1,
      role: cars_.filter((o) => o.pol && o.mode == 'c').length % 2,
    });
    cars_.push(c);
    return c;
  },
  piloter(c, p, dt) {
    c.w = 0;
    if (c.mode == 'park' || c.mode == 'bar') {
      c.v = 0;
      c.vs = c.vl = 0;
      c.gy = c.mode == 'bar' ? 1 : c.gy;
      return;
    }
    const g = G.s - c.s,
      dx = G.x - c.x;
    c.age = (c.age || 0) + dt;
    let vt,
      tx,
      mu = 1.05 * mix(mix(1, 0.78, Wx.wet), 0.46, Wx.snow);
    if (c.mode == 'fin') {
      vt = 20;
      tx = VOIES[1];
      c.gy = 0;
    } else if (c.role == 0 && c.age > 5 && g < 26) {
      // overtake, then block the road
      const cote = G.x > 0 ? -1 : 1;
      if (g > -9) {
        vt = G.v + 9;
        tx = clamp(G.x + cote * 3.0, -7.6, 7.6);
      } else {
        tx = G.x;
        vt = max(0, min(G.v - 3.5, G.v * 0.86 + (-g - 10) * 0.35));
        if (-g > 34) vt = G.v * 0.6;
      }
    } else {
      vt = G.v + clamp((g - 9) * 0.45, -9, 18);
      tx = G.x + (c.role ? 1.6 : -0.6);
      if (Pol.niv > 2 && g < 7 && g > -3 && abs(dx) < 4) tx = G.x;
    }
    const f = devant(c, c.v, dt);
    if (f.ob && !f.ob.hero && f.g < c.v * 1.7 + 8) {
      const o = f.ob,
        q = [o.x - 3.1, o.x + 3.1].filter((x) => abs(x) < 7.9).sort((a, b) => abs(a - c.x) - abs(b - c.x))[0];
      if (q != null) tx = q;
      if (f.g < 14 && abs(o.x - c.x) < 2) vt = min(vt, f.vt + 3);
    } else if (f.ob?.hero && c.role && Pol.niv < 3) vt = min(vt, f.vt + 2);
    vt = min(vt, 70, lim(p.k, mu), lim(path(c.s + c.v * 1.1).k, mu) * 1.12);
    const a = clamp((vt - c.v) * 3, -9.5 * mu, 7.5 * mu * (1 - c.v / 85));
    c.fr = a < -1.5 ? 1 : 0;
    c.v = max(0, c.v + a * dt);
    const px = c.x;
    c.vl = damp(c.vl, clamp((tx - c.x) * 1.7, -4.8, 4.8) * min(1, c.v / 8), 4, dt);
    c.x += c.vl * dt;
    c.vs = c.v;
    c.s += (c.v / (1 - c.x * p.k)) * dt;
    c.psi = damp(c.psi, Math.atan2(c.vl, max(c.v, 5)), 7, dt);
    c.dir = 1;
    murs(c, dt);
  },
  pas(dt, live) {
    if (!live) return;
    const kmh = G.v * 3.6;
    for (const r of RADARS) {
      const d = r.s - G.s;
      if (!r.pol && !r.vu && d < 900 && d > 300) {
        r.pol = 1;
        Pol.nouvelle(r.s + 70, 8.05, 'park').rad = r;
      }
      if (!r.vu && d <= 0 && d > -40) {
        r.vu = 1;
        if (kmh > r.l * 1.05) {
          flash = 0.9;
          Snd.shutter();
          G.pv++;
          G.score = max(0, G.score - 1000);
          say(tr('Flashed at ') + Math.round(kmh) + ' km/h', tr('Limit ') + r.l + tr(', the police are after you'));
          Pol.demarre(r);
        } else pop(tr('Camera respected'), 1500);
      } else if (d <= -40) r.vu = 1;
    }
    const ch = cars_.filter((c) => c.pol && c.mode == 'c');
    if (Pol.niv) {
      Pol.t += dt;
      if ((Pol.t > 24 && Pol.niv < 2) || (Pol.t > 55 && Pol.niv < 3)) {
        Pol.niv++;
        say(tr('Police backup'), tr('Level ') + Pol.niv);
      }
      const vifs = ch.length,
        dm = min(1e4, ...ch.map((c) => abs(c.s - G.s)));
      if (vifs < min(3, Pol.niv) && (Pol.nx = (Pol.nx || 0) - dt) < 0 && Pol.t > 3) {
        Pol.nx = 9;
        const s = G.s - 95;
        if (lib(s, VOIES[0], null, 12)) Object.assign(Pol.nouvelle(s, VOIES[0], 'c'), { v: G.v, vs: G.v });
      }
      Pol.bar -= dt;
      if (Pol.niv > 1 && Pol.bar < 0 && G.v > 20) {
        Pol.bar = 30;
        const s = G.s + max(420, G.v * 9);
        if (!RADARS.some((r) => abs(r.s - s) < 120) && s < TOTAL - 300) {
          for (const x of [1.4, 6.1]) if (lib(s, x, null, 9)) Pol.nouvelle(s, x, 'bar', 1.35);
          say(tr('Roadblock'), tr('Pass on the left or brake'));
        }
      }
      Pol.loin = dm > 230 ? Pol.loin + dt : max(0, Pol.loin - dt * 2);
      if (Pol.loin > 7) {
        Pol.finir();
        pop(tr('Police lost'), 5000);
      }
      const pres = cars_.some((c) => c.pol && hypot(c.s - G.s, c.x - G.x) < 13);
      Pol.arr = abs(G.v) < 2.5 && pres ? Pol.arr + dt : max(0, Pol.arr - dt);
      if (Pol.arr > 2.4) {
        Pol.finir();
        G.arrets++;
        G.score = max(0, G.score - 5000);
        if (chrono) G.time = max(1, G.time - 12);
        say(tr('Pulled over'), chrono ? tr('Fine and 12 seconds lost') : tr('5,000 point fine'));
        G.imm = 6;
      }
    }
    Pol.niv = min(Pol.niv, DIFF[diff].pol);
    const pr = min(1e3, ...cars_.filter((c) => c.pol && c.gy).map((c) => abs(c.s - G.s)));
    Pol.sir = clamp(1 - pr / 190, 0, 1);
  },
  demarre(r) {
    if (Pol.niv == 0) Object.assign(Pol, { niv: 1, t: 0, loin: 0, arr: 0, nx: 6, bar: 16 });
    const c = cars_.find((c) => c.rad === r && c.mode == 'park');
    if (c) Object.assign(c, { mode: 'c', gy: 1, v: G.v * 0.35, age: 0 });
  },
  finir() {
    Object.assign(Pol, { niv: 0, t: 0, loin: 0, arr: 0 });
    for (const c of cars_)
      if (c.pol && c.mode != 'w' && c.mode != 'park') {
        c.mode = 'fin';
        c.gy = 0;
      }
  },
};
function alerte(n, t) {
  if (mode != 'jeu' || G.imm > 0) return;
  if (!Pol.niv) {
    Object.assign(Pol, { niv: 1, t: 0, loin: 0, arr: 0, nx: 2, bar: 16 });
    say(t, tr('They are after you'));
  } else if (Pol.t > 4) Pol.niv = min(3, Pol.niv + n);
  for (const c of cars_) if (c.pol && c.mode == 'park') Object.assign(c, { mode: 'c', gy: 1, age: 0 });
}
function trafic(dt, live) {
  const AI = path(G.s);
  for (const c of cars_) {
    rouler(c, dt);
    const d = c.s - G.s;
    if (c.pol) {
      if (
        d < -420 ||
        (c.mode == 'fin' && abs(d) > 160) ||
        (c.mode == 'bar' && d < -60) ||
        (c.mode == 'w' && (d < -60 || (c.tw > 25 && abs(d) > 60)))
      )
        c.mort = 1;
      continue;
    }
    c.bl = c.v < 0.6 ? (c.bl || 0) + dt : 0;
    if (d < -110 || d > 1450 || ((c.mode == 'w' ? c.tw > 16 : c.bl > 14) && (d < -30 || d > 140))) {
      const av = c.dir;
      let s = av > 0 ? G.s + 620 + Math.random() * 420 : G.s + 760 + Math.random() * 620;
      for (let t = 0; t < 8 && !lib(s, av * VOIES[1], c, 30); t++) s += 60;
      if (s < TOTAL + APR - 500) newCar(c, s, av);
    }
  }
  cars_ = cars_.filter((c) => !c.mort);
  for (let i = 0; i < cars_.length; i++) {
    const a = cars_[i];
    if (abs(a.s - G.s) < a.hl + G.hl + 1 && G.y < 1.1 && a.y < 1.1) choc(G, a);
    if (abs(a.s - G.s) < 260)
      for (let j = i + 1; j < cars_.length; j++) {
        const b = cars_[j];
        if (
          (a.mode == 'w' || b.mode == 'w' || a.pol || b.pol) &&
          abs(a.s - b.s) < a.hl + b.hl + 0.5 &&
          abs(a.x - b.x) < 4 + (a.hl + b.hl) * 0.5
        )
          choc(a, b);
      }
  }
}
