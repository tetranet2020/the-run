// ---------- Maths ----------
const { sin, cos, abs, min, max, floor, PI, sqrt, exp, hypot } = Math;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  mix = (a, b, t) => a + (b - a) * t,
  sm = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt));
function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lin = (h) => [16, 8, 0].map((k) => Math.pow(((parseInt(h.slice(1), 16) >> k) & 255) / 255, 2.2));
const mul3 = (c, k) => c.map((x) => x * k),
  mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const norm = (v) => {
    const l = hypot(...v) || 1;
    return v.map((x) => x / l);
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function mmul(a, b) {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let i = 0; i < 4; i++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + i] * b[c * 4 + k];
      r[c * 4 + i] = s;
    }
  return r;
}
function look(e, t, up) {
  const z = norm(sub(e, t)),
    x = norm(cross(up, z)),
    y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
}
function persp(f, a, n, r) {
  const t = 1 / Math.tan(f / 2);
  return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0];
}
const hs = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vn(x, y) {
  const i = floor(x),
    j = floor(y);
  let f = x - i,
    g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return mix(mix(hs(i, j), hs(i + 1, j), f), mix(hs(i, j + 1), hs(i + 1, j + 1), f), g);
}
const fb = (x, y) =>
  0.5 * vn(x, y) + 0.27 * vn(x * 2.1 + 7, y * 2.1) + 0.15 * vn(x * 4.3, y * 4.3 + 3) + 0.08 * vn(x * 8.9 + 1, y * 8.9);
const ridge = (x, y) => {
  const a = 1 - abs(2 * fb(x, y) - 1);
  return a * a;
};

// ---------- Stages ----------
// el/az: sun height and direction (degrees), turb: haze, snow: permanent snow, k: max road curvature, ex: exposure
// Two routes to choose from: the Grand Tour (four real regions) or the original route (five imaginary stages)
const MONDE = (() => {
  try {
    return localStorage.getItem('therun-route') != 'origine';
  } catch {
    return true;
  }
})();
const SL = 3200,
  NS = MONDE ? 4 : 5,
  TOTAL = SL * NS,
  APR = MONDE ? 1000 : 2800;
const STAGES = MONDE
  ? [
      {
        name: tr('French Riviera'),
        sub: tr('The Estérel coast road'),
        k: 0.004,
        el: 44,
        az: -38,
        turb: 1,
        snow: 0,
        night: 0,
        ex: 1,
        dens: 0.8,
      },
      {
        name: tr('Normandy'),
        sub: tr('The cliffs of Étretat'),
        k: 0.004,
        el: 30,
        az: 62,
        turb: 1.5,
        snow: 0,
        night: 0,
        ex: 1.08,
        dens: 0.9,
      },
      {
        name: tr('The Alps'),
        sub: tr('Chamonix, at the foot of Mont Blanc'),
        k: 0.004,
        el: 38,
        az: 118,
        turb: 0.8,
        snow: 0,
        night: 0,
        ex: 1.02,
        dens: 1,
      },
      {
        name: 'Canada',
        sub: tr('Bow Lake, in the Rockies'),
        k: 0.004,
        el: 21,
        az: 108,
        turb: 0.9,
        snow: 0,
        night: 0,
        ex: 1.12,
        dens: 0.8,
      },
    ]
  : [
      {
        name: tr('The Calanques'),
        sub: tr('Full sun on the sea'),
        k: 0.0042,
        el: 46,
        az: -34,
        turb: 1,
        snow: 0,
        night: 0,
        ex: 1,
        dens: 0.8,
      },
      {
        name: tr('Lavender Plateau'),
        sub: tr('The wind is rising'),
        k: 0.0046,
        el: 17,
        az: -40,
        turb: 1.8,
        snow: 0,
        night: 0,
        ex: 1.1,
        dens: 1,
      },
      {
        name: tr('Russet Forest'),
        sub: tr('Bends under the trees'),
        k: 0.006,
        el: 24,
        az: 32,
        turb: 2.4,
        snow: 0,
        night: 0,
        ex: 1.15,
        dens: 1,
      },
      {
        name: tr('Snow Pass'),
        sub: tr('A narrow road between the peaks'),
        k: 0.0072,
        el: 9,
        az: -30,
        turb: 1.1,
        snow: 1,
        night: 0,
        ex: 1.35,
        dens: 1.05,
      },
      {
        name: 'Port-Lumière',
        sub: tr('Last stretch before the quay'),
        k: 0.0054,
        el: -9,
        az: 30,
        turb: 1.5,
        snow: 0,
        night: 1,
        ex: 1.5,
        dens: 1.3,
      },
    ];
const stageF = (s) => {
  const k = clamp(floor(s / SL), 0, NS - 1),
    b = (k + 1) * SL;
  let t = k < NS - 1 ? sm(b - 160, b + 160, s) * 1 : 0;
  if (k > 0 && s < k * SL + 160) return [k - 1, k, sm(k * SL - 160, k * SL + 160, s)];
  return [k, min(k + 1, NS - 1), t];
};

// ---------- Road path ----------
const DS = 2,
  OFF = 300,
  NP = ((OFF + TOTAL + APR) / DS) | 0;
const PX = new Float32Array(NP),
  PY = new Float32Array(NP),
  PZ = new Float32Array(NP),
  PH = new Float32Array(NP),
  PK = new Float32Array(NP);
if (MONDE) {
  const b = atob(TEX.monde.route),
    u = Uint8Array.from(b, (c) => c.charCodeAt(0)),
    a = new Int16Array(u.buffer),
    n = a.length / 2;
  let x = 0,
    z = 0;
  for (let i = 0; i < NP; i++) {
    const j = min(i, n - 1);
    PH[i] = a[j] / 2e4;
    PY[i] = a[n + j] / 60;
    PX[i] = x;
    PZ[i] = z;
    x += sin(PH[i]) * DS;
    z -= cos(PH[i]) * DS;
  }
  for (let i = 1; i < NP - 1; i++) PK[i] = (PH[i + 1] - PH[i - 1]) / (2 * DS);
} else {
  const R = rng(4207);
  let i = 0,
    h = 0;
  const put = (len, h1) => {
    const n = max(1, (len / DS) | 0),
      h0 = h;
    for (let j = 0; j < n && i < NP; j++) PH[i++] = mix(h0, h1, sm(0, 1, j / n));
    h = h1;
  };
  put(OFF + 260, 0);
  while (i < NP) {
    const s = i * DS - OFF,
      st = STAGES[clamp(floor(s / SL), 0, NS - 1)];
    if (s > TOTAL - 120) {
      put(60, h);
      continue;
    }
    put(30 + R() * 150, h);
    let dir = h > 0.35 ? -1 : h < -0.35 ? 1 : R() < 0.5 ? 1 : -1;
    const t = clamp(h + dir * (0.45 + R() * 1.15), -0.95, 0.95),
      k = st.k * (0.55 + 0.45 * R());
    put((1.5 * abs(t - h)) / k, t);
  }
  const Y = [
    [-300, 16],
    [900, 20],
    [2400, 30],
    [3600, 52],
    [5200, 64],
    [6400, 78],
    [8000, 92],
    [9600, 112],
    [11400, 150],
    [12400, 95],
    [13100, 34],
    [13900, 9],
    [19000, 8],
  ];
  let x = 0,
    z = 0;
  for (i = 0; i < NP; i++) {
    const s = i * DS - OFF;
    let j = 0;
    while (j < Y.length - 2 && s > Y[j + 1][0]) j++;
    const roll = sm(150, 500, s) * (1 - sm(12700, 13500, s) * 0.75);
    PY[i] =
      mix(Y[j][1], Y[j + 1][1], sm(Y[j][0], Y[j + 1][0], s)) +
      roll * (4.2 * sin(s / 47 + 1) * (0.5 + 0.5 * sin(s / 310)) + 3 * sin(s / 83));
    PX[i] = x;
    PZ[i] = z;
    x += sin(PH[i]) * DS;
    z -= cos(PH[i]) * DS;
  }
  for (i = 1; i < NP - 1; i++) PK[i] = (PH[i + 1] - PH[i - 1]) / (2 * DS);
}
const PMAX = -PZ[NP - 1];
function path(s, d = 0) {
  let f = clamp((s + OFF) / DS, 0, NP - 2);
  const i = f | 0;
  f -= i;
  const h = mix(PH[i], PH[i + 1], f);
  return {
    x: mix(PX[i], PX[i + 1], f) + cos(h) * d,
    y: mix(PY[i], PY[i + 1], f),
    z: mix(PZ[i], PZ[i + 1], f) + sin(h) * d,
    h,
    k: mix(PK[i], PK[i + 1], f),
    sl: (PY[i + 1] - PY[i]) / DS,
  };
}
function idxZ(z) {
  let a = 0,
    b = NP - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    PZ[m] > z ? (a = m) : (b = m);
  }
  return a;
}

// ---------- Terrain relief (original route) ----------
function relief(k, a, L, x, z, ry) {
  if (k == 0)
    return L
      ? -(ry + 9) * sm(13, 58, a) * (0.8 + 0.4 * vn(x / 14, z / 14)) +
          sm(170, 300, a) * max(0, fb(x / 170, z / 170) - 0.6) * 420
      : sm(14, 85, a) * (16 + 58 * ridge(x / 110, z / 110)) +
          sm(100, 500, a) * 70 * fb(x / 200, z / 200) +
          sm(15, 34, a) * (ridge(x / 17, z / 17) - 0.35) * 9;
  if (k == 1)
    return (fb(x / 170, z / 170) - 0.52) * 26 * sm(18, 110, a) + sm(350, 1200, a) * 110 * fb(x / 300, z / 300);
  if (k == 2) return sm(12, 70, a) * (4 + 26 * fb(x / 80, z / 80)) + sm(100, 600, a) * 80 * fb(x / 210, z / 210);
  if (k == 3)
    return L
      ? -sm(13, 120, a) * 46 + sm(260, 1000, a) * 330 * ridge(x / 420, z / 420)
      : sm(13, 150, a) * (38 + 60 * ridge(x / 90, z / 90)) +
          sm(90, 700, a) * 260 * ridge(x / 330, z / 330) +
          sm(15, 40, a) * (ridge(x / 21, z / 21) - 0.4) * 9;
  return L ? -(ry + 7) * sm(34, 52, a) : sm(500, 1200, a) * 120 * fb(x / 260, z / 260);
}
function ground(x, z) {
  if (MONDE) return groundM(x, z);
  const i0 = clamp(idxZ(z), 0, NP - 2),
    u = x - PX[i0];
  let s = i0 * DS - OFF,
    d = u * cos(PH[i0]),
    au = abs(u);
  if (au < 130) {
    const w = min(60, ((au / DS) * 0.9) | 0) + 2;
    let bi = i0,
      bd = 1e9;
    for (let i = max(0, i0 - w); i <= min(NP - 1, i0 + w); i++) {
      const e = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2;
      if (e < bd) {
        bd = e;
        bi = i;
      }
    }
    const t = sm(70, 130, au);
    d = mix(sqrt(bd) * (u < 0 ? -1 : 1), d, t);
    s = mix(bi * DS - OFF, s, t);
  }
  const ry = path(s).y,
    a = abs(d),
    [k0, k1, t] = stageF(s);
  let e = relief(k0, a, d < 0, x, z, ry);
  if (t > 0) e = mix(e, relief(k1, a, d < 0, x, z, ry), t);
  return { y: ry - 0.7 + 0.55 * sm(10.5, 14, a) + e * sm(11.5, 16, a), d, s, k0, k1, t };
}

// ---------- Shape builder ----------
class Mesh {
  constructor() {
    this.v = [];
    this.i = [];
    this.n = 0;
  }
  p(p, n, c, m = 0, u = 0, v = 0) {
    this.v.push(...p, ...n, ...c, m, u, v);
    return this.n++;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  quad(P, c, m = 0, uv, N) {
    const n = N || norm(cross(sub(P[1], P[0]), sub(P[3], P[0])));
    const q = P.map((p, j) => this.p(p, n, Array.isArray(c[0]) ? c[j] : c, m, ...(uv ? uv[j] : [0, 0])));
    this.tri(q[0], q[1], q[2]);
    this.tri(q[0], q[2], q[3]);
  }
  box(x, y, z, w, h, d, c, m = 0, uvf) {
    const X = [x - w / 2, x + w / 2],
      Y = [y, y + h],
      Z = [z - d / 2, z + d / 2],
      q = (a, b, cc, dd, n, uv) => this.quad([a, b, cc, dd], c, m, uv, n);
    const U = (w) =>
      uvf
        ? [
            [0, 0],
            [w, 0],
            [w, h],
            [0, h],
          ]
        : null;
    q([X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], [0, 0, 1], U(w));
    q([X[1], Y[0], Z[0]], [X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]], [0, 0, -1], U(w));
    q([X[1], Y[0], Z[1]], [X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [1, 0, 0], U(d));
    q([X[0], Y[0], Z[0]], [X[0], Y[0], Z[1]], [X[0], Y[1], Z[1]], [X[0], Y[1], Z[0]], [-1, 0, 0], U(d));
    q([X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]], [0, 1, 0]);
    q([X[0], Y[0], Z[0]], [X[1], Y[0], Z[0]], [X[1], Y[0], Z[1]], [X[0], Y[0], Z[1]], [0, -1, 0]);
    return this;
  }
  tube(a, b, r0, r1, c, m = 0, n = 8, cap) {
    const d = norm(sub(b, a)),
      t = norm(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      w = cross(d, t),
      R = [];
    for (let j = 0; j <= n; j++) {
      const A = (j / n) * 2 * PI,
        N = t.map((x, i) => x * cos(A) + w[i] * sin(A));
      R.push([
        this.p(
          a.map((x, i) => x + N[i] * r0),
          N,
          c,
          m,
        ),
        this.p(
          b.map((x, i) => x + N[i] * r1),
          N,
          c,
          m,
        ),
      ]);
    }
    for (let j = 0; j < n; j++) {
      this.tri(R[j][0], R[j + 1][0], R[j + 1][1]);
      this.tri(R[j][0], R[j + 1][1], R[j][1]);
    }
    if (cap)
      for (const [o, r, s] of [
        [a, r0, -1],
        [b, r1, 1],
      ]) {
        const N = d.map((x) => x * s),
          q = this.p(o, N, c, m);
        let l = -1;
        for (let j = 0; j <= n; j++) {
          const A = (j / n) * 2 * PI,
            e = this.p(
              o.map((x, i) => x + (t[i] * cos(A) + w[i] * sin(A)) * r),
              N,
              c,
              m,
            );
          if (l >= 0) this.tri(q, l, e);
          l = e;
        }
      }
    return this;
  }
  // continuous pipe along a list of points
  tuyau(P, r, c, m = 0, n = 10, boucle) {
    const H = P.length,
      g = [];
    let u = null;
    for (let i = 0; i < H; i++) {
      const a = P[boucle ? (i + H - 1) % H : max(0, i - 1)],
        b = P[boucle ? (i + 1) % H : min(H - 1, i + 1)],
        d = norm(sub(b, a));
      if (!u) u = norm(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const k = dot(u, d);
      u = norm(u.map((x, j) => x - d[j] * k));
      const w = cross(d, u);
      g.push(
        Array.from({ length: n + 1 }, (_, j) => {
          const A = (j / n) * 2 * PI,
            N = u.map((x, q) => x * cos(A) + w[q] * sin(A));
          return this.p(
            P[i].map((x, q) => x + N[q] * r),
            N,
            c,
            m,
          );
        }),
      );
    }
    for (let i = 0; i < (boucle ? H : H - 1); i++) {
      const A = g[i],
        B = g[(i + 1) % H];
      for (let j = 0; j < n; j++) {
        this.tri(A[j], A[j + 1], B[j + 1]);
        this.tri(A[j], B[j + 1], B[j]);
      }
    }
    return this;
  }
  ball(x, y, z, rx, ry, rz, c, m = 0, bump = 0, sd = 0, A = 12, B = 8) {
    const g = [];
    for (let j = 0; j <= B; j++) {
      g.push([]);
      for (let i = 0; i <= A; i++) {
        const t = (j / B) * PI,
          f = ((i % A) / A) * 2 * PI,
          n = [sin(t) * cos(f), cos(t), sin(t) * sin(f)],
          k = 1 + bump * (fb(n[0] * 2 + sd + 9, n[2] * 2 + n[1] * 3 + 9) - 0.5) * 2;
        g[j].push([[x + n[0] * rx * k, y + n[1] * ry * k, z + n[2] * rz * k], n]);
      }
    }
    const id = g.map((r, j) =>
      r.map(([p, n], i) => {
        let N = n;
        if (bump && j > 0 && j < B) {
          const a = sub(g[j][(i + 1) % A][0], g[j][(i + A - 1) % A][0]),
            b = sub(g[j + 1][i][0], g[j - 1][i][0]);
          N = norm(cross(a, b));
          if (dot(N, n) < 0) N = N.map((q) => -q);
        }
        return this.p(p, N, c, m);
      }),
    );
    for (let j = 0; j < B; j++)
      for (let i = 0; i < A; i++) {
        this.tri(id[j][i], id[j + 1][i], id[j + 1][i + 1]);
        this.tri(id[j][i], id[j + 1][i + 1], id[j][i + 1]);
      }
    return this;
  }
  // leaf clumps: textured cards spread over an ellipsoid
  leaves(R, x, y, z, rx, ry, rz, n, size, cell, lo, hi, tilt = 0.6) {
    for (let q = 0; q < n; q++) {
      const u = R() * 2 - 1,
        f = R() * 2 * PI,
        s = sqrt(1 - u * u),
        d = [s * cos(f), u, s * sin(f)],
        k = 0.72 + R() * 0.34,
        c = [x + d[0] * rx * k, y + d[1] * ry * k, z + d[2] * rz * k];
      const D = norm([
        d[0] + (R() - 0.5) * tilt * 2,
        d[1] + (R() - 0.5) * tilt * 2 + 0.15,
        d[2] + (R() - 0.5) * tilt * 2,
      ]);
      let t = norm(cross(D, abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        b = cross(D, t);
      const a = R() * 6.3,
        sz = size * (0.7 + R() * 0.6);
      const T = t.map((v, i) => (v * cos(a) + b[i] * sin(a)) * sz),
        B = t.map((v, i) => (-v * sin(a) + b[i] * cos(a)) * sz),
        col = mul3(mix3(lo, hi, clamp(u * 0.5 + 0.5 + (R() - 0.5) * 0.4, 0, 1)), 0.85 + R() * 0.3),
        N = norm([d[0], d[1] * 0.8 + 0.35, d[2]]);
      const cu = (cell % 2) * 0.5,
        cv = (cell >> 1) * 0.5,
        e = 0.004;
      this.quad(
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => c.map((v, w) => v + T[w] * i + B[w] * j)),
        col,
        5,
        [
          [cu + e, cv + e],
          [cu + 0.5 - e, cv + e],
          [cu + 0.5 - e, cv + 0.5 - e],
          [cu + e, cv + 0.5 - e],
        ],
        N,
      );
    }
    return this;
  }
  tuft(w, h, cell, lo, hi) {
    const cu = (cell % 2) * 0.5,
      cv = (cell >> 1) * 0.5,
      e = 0.004;
    for (let k = 0; k < 3; k++) {
      const a = (k * PI) / 3 + 0.3,
        c = cos(a) * w,
        s = sin(a) * w;
      this.quad(
        [
          [-c, 0, -s],
          [c, 0, s],
          [c, h, s],
          [-c, h, -s],
        ],
        [lo, lo, hi, hi],
        5,
        [
          [cu + e, cv + e],
          [cu + 0.5 - e, cv + e],
          [cu + 0.5 - e, cv + 0.5 - e],
          [cu + e, cv + 0.5 - e],
        ],
        [0, 1, 0],
      );
    }
    return this;
  }
  // car body: sections [z, half-width, top, bottom] smoothed (Catmull-Rom) both ways
  loft(st, ring, mat, nz = 5, nr = 3) {
    const cr = (A, n) => {
      const o = [];
      for (let i = 0; i < A.length - 1; i++) {
        const p = A[max(0, i - 1)],
          q = A[i],
          r = A[i + 1],
          s = A[min(A.length - 1, i + 2)];
        for (let k = 0; k < n; k++) {
          const t = k / n;
          o.push(
            q.map(
              (v, c) =>
                0.5 *
                (2 * v +
                  (r[c] - p[c]) * t +
                  (2 * p[c] - 5 * v + 4 * r[c] - s[c]) * t * t +
                  (3 * v - p[c] - 3 * r[c] + s[c]) * t * t * t),
            ),
          );
        }
      }
      o.push(A[A.length - 1]);
      return o;
    };
    const S = cr(st, nz),
      G = S.map((s) => {
        const r = cr(ring(s), nr);
        return [
          ...r
            .slice()
            .reverse()
            .map((p) => [-p[0], p[1], s[0]]),
          ...r.slice(1).map((p) => [p[0], p[1], s[0]]),
        ];
      }),
      W = G[0].length,
      H = G.length;
    const N = G.map((r, i) =>
      r.map((_, j) =>
        norm(cross(sub(G[min(H - 1, i + 1)][j], G[max(0, i - 1)][j]), sub(r[min(W - 1, j + 1)], r[max(0, j - 1)]))),
      ),
    );
    for (let i = 0; i < H - 1; i++)
      for (let j = 0; j < W - 1; j++) {
        const jj = floor(abs(j + 0.5 - (W - 1) / 2) / nr),
          [c, m] = mat(floor(i / nz), jj);
        const I = [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
        ].map(([a, b]) => this.p(G[a][b], N[a][b], c, m));
        this.tri(I[0], I[2], I[1]);
        this.tri(I[0], I[3], I[2]);
      }
    for (const i of [0, H - 1]) {
      const o = [0, (G[i][0][1] + G[i][W >> 1][1]) / 2, S[i][0]],
        n = [0, 0, i ? 1 : -1],
        [c, m] = mat(i ? st.length - 2 : 0, 1);
      const q = this.p(o, n, c, m);
      let l = -1;
      for (let j = 0; j <= W; j++) {
        const e = this.p(G[i][j % W], n, c, m);
        if (l >= 0) i ? this.tri(q, e, l) : this.tri(q, l, e);
        l = e;
      }
    }
    return this;
  }
  // solid of revolution around the x axis: profile [[x,radius],...]
  lathe(cx, cy, cz, pr, c, m = 0, n = 36) {
    const g = pr.map(([x, r], i) => {
      const a = pr[max(0, i - 1)],
        b = pr[min(pr.length - 1, i + 1)],
        dx = b[0] - a[0],
        dr = b[1] - a[1],
        l = hypot(dx, dr) || 1;
      return Array.from({ length: n + 1 }, (_, k) => {
        const t = (k / n) * 2 * PI,
          s = sin(t),
          q = cos(t);
        return this.p([cx + x, cy + q * r, cz + s * r], [-dr / l, (q * dx) / l, (s * dx) / l], c, m);
      });
    });
    for (let i = 0; i < g.length - 1; i++)
      for (let k = 0; k < n; k++) {
        this.tri(g[i][k], g[i + 1][k], g[i + 1][k + 1]);
        this.tri(g[i][k], g[i + 1][k + 1], g[i][k + 1]);
      }
    return this;
  }
  arc(x, cy, cz, r, t, c, m, a0 = -0.15, a1 = PI + 0.15, n = 22) {
    let q = null;
    for (let k = 0; k <= n; k++) {
      const a = mix(a0, a1, k / n),
        p = [x, cy + sin(a) * r, cz + cos(a) * r];
      if (q) this.tube(q, p, t, t, c, m, 8);
      q = p;
    }
    return this;
  }
}
