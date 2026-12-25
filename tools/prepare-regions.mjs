// Fits the game road onto the real relief and compresses everything.
// usage: node tools/prepare-regions.mjs <folder used by download-regions.mjs> [map]
// Needs ffmpeg and cwebp. Writes into assets/regions/.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';
if (!process.argv[2]) {
  console.error('usage: node tools/prepare-regions.mjs <folder>');
  process.exit(1);
}
const D = process.argv[2] + '/',
  OUT = 'assets/regions/',
  rad = Math.PI / 180,
  RT = 6378137,
  SL = 3200,
  DS = 2,
  OFF = 300,
  APRES = 1000,
  PAS = 5,
  PASL = 60;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  sm = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const REG = [
  {
    k: 'azur',
    lat: 43.452,
    lon: 6.908,
    w: 5600,
    f: 24000,
    a: [0.695, 0.13],
    b: [0.335, 0.7],
    img: 'eq=gamma=1.45:saturation=1.25:contrast=1.05',
    mer: [0.012, 0.055, 0.085],
  },
  {
    k: 'normandie',
    lat: 49.708,
    lon: 0.206,
    w: 5600,
    f: 20000,
    a: [0.68, 0.3],
    b: [0.2, 0.7],
    cote: 75,
    img: 'eq=gamma=1.10:saturation=1.15',
    mer: [0.03, 0.1, 0.1],
  },
  {
    k: 'alpes',
    lat: 45.924,
    lon: 6.868,
    w: 6000,
    f: 30000,
    a: [0.8, 0.16],
    b: [0.32, 0.68],
    img: 'eq=gamma=1.35:saturation=1.2',
  },
  {
    k: 'canada',
    lat: 51.672,
    lon: -116.452,
    w: 6400,
    f: 30000,
    a: [0.67, 0.705],
    b: [0.33, 0.265],
    img: 'eq=gamma=1.30:saturation=1.15',
    route: [
      [1800, 1610],
      [1700, 1582],
      [1590, 1560],
      [1500, 1505],
      [1420, 1430],
      [1385, 1370],
      [1370, 1330],
      [1320, 1265],
      [1270, 1210],
      [1230, 1165],
      [1205, 1110],
      [1185, 1040],
      [1160, 980],
      [1140, 905],
    ].map(([x, y]) => [(x - 900) / 900, (y - 900) / 900]),
  },
];
const f32 = (f) => {
  const b = fs.readFileSync(D + f);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const rgb = (f, n, vf = 'null') =>
  execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', D + f, '-vf', `scale=${n}:${n}:flags=area,${vf}`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
    { maxBuffer: 4e8 },
  );
const blur = (a, n, r) => {
  for (let q = 0; q < 2; q++) {
    const b = new Float32Array(a.length);
    for (let y = 0; y < n; y++) {
      let s = 0,
        c = 0;
      for (let x = -r; x < n; x++) {
        if (x + r < n) {
          s += a[y * n + x + r];
          c++;
        }
        if (x - r - 1 >= 0) {
          s -= a[y * n + x - r - 1];
          c--;
        }
        if (x >= 0) b[x * n + y] = s / c;
      }
    }
    a = b;
  }
  return a;
};
// (chamfer) distance to the marked cells, in cells
const dist = (m, n) => {
  const d = new Float32Array(n * n).fill(1e6);
  for (let i = 0; i < n * n; i++) if (m[i]) d[i] = 0;
  const g = (i, j, w) => {
    if (d[j] + w < d[i]) d[i] = d[j] + w;
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (x) g(i, i - 1, 1);
      if (y) {
        g(i, i - n, 1);
        if (x) g(i, i - n - 1, 1.414);
        if (x < n - 1) g(i, i - n + 1, 1.414);
      }
    }
  for (let y = n - 1; y >= 0; y--)
    for (let x = n - 1; x >= 0; x--) {
      const i = y * n + x;
      if (x < n - 1) g(i, i + 1, 1);
      if (y < n - 1) {
        g(i, i + n, 1);
        if (x < n - 1) g(i, i + n + 1, 1.414);
        if (x) g(i, i + n - 1, 1.414);
      }
    }
  return d;
};
const segs = (m, n, P, r = 0) => {
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = [P[i], P[i + 1]],
      L = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) + 1;
    for (let t = 0; t <= L; t++) {
      const x = Math.round(a[0] + ((b[0] - a[0]) * t) / L),
        y = Math.round(a[1] + ((b[1] - a[1]) * t) / L);
      for (let j = -r; j <= r; j++)
        for (let k = -r; k <= r; k++)
          if (x + k >= 0 && y + j >= 0 && x + k < n && y + j < n) m[(y + j) * n + x + k] = 1;
    }
  }
};
function charger(R) {
  const n = 2048,
    nl = 1024;
  let H, S, L;
  const c = Math.cos(R.lat * rad),
    X = RT * R.lon * rad,
    Y = RT * Math.log(Math.tan(Math.PI / 4 + (R.lat * rad) / 2));
  R.c = c;
  R.X = X;
  R.Y = Y;
  if (R.k != 'canada') {
    H = f32(R.k + '_mnt.bil');
    S = f32(R.k + '_mns.bil');
    L = f32(R.k + '_loin.bil');
    const G = f32(R.k + '_rge.bil');
    for (let i = 0; i < H.length; i++) {
      let h = H[i];
      if (!(h > -60 && h < 9e3)) h = G[i];
      if (!(h > -60 && h < 9e3)) h = -99;
      H[i] = h;
      if (!(S[i] > -60 && S[i] < 9e3)) S[i] = h;
    }
    for (let i = 0; i < L.length; i++) if (!(L[i] > -60 && L[i] < 9e3)) L[i] = -99;
  } else {
    const W = 2 * Math.PI * RT,
      mos = (z, w, N) => {
        const s = W / 2 ** z,
          T = {},
          o = new Float32Array(N * N),
          px = (gx, gy) => {
            const x = Math.floor(gx / 256),
              y = Math.floor(gy / 256),
              k = x + '_' + y;
            const b = (T[k] ??= execFileSync(
              'ffmpeg',
              ['-v', 'error', '-i', D + `ca_${z}_${k}.png`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
              { maxBuffer: 1e7 },
            ));
            const i = ((gy - y * 256) * 256 + gx - x * 256) * 3;
            return b[i] * 256 + b[i + 1] + b[i + 2] / 256 - 32768;
          };
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const mx = X + (((i + 0.5) / N - 0.5) * w) / c,
              my = Y + ((0.5 - (j + 0.5) / N) * w) / c,
              gx = ((mx + W / 2) / s) * 256 - 0.5,
              gy = ((W / 2 - my) / s) * 256 - 0.5,
              x = Math.floor(gx),
              y = Math.floor(gy),
              f = gx - x,
              g = gy - y;
            const q = (a, b) => {
              try {
                return px(a, b);
              } catch {
                return 2000;
              }
            };
            o[j * N + i] =
              (q(x, y) * (1 - f) + q(x + 1, y) * f) * (1 - g) + (q(x, y + 1) * (1 - f) + q(x + 1, y + 1) * f) * g;
          }
        return o;
      };
    H = blur(mos(14, R.w, n), n, 2);
    L = mos(12, R.f, nl);
    S = null;
  }
  R.H = H;
  R.S = S;
  R.L = L;
  R.n = n;
  R.nl = nl;
  // water: the sea, or the lake spotted on the photo
  const ph = rgb(R.k + '_photo.jpg', n);
  R.ph = ph;
  const eau = new Uint8Array(n * n);
  if (R.k == 'azur' || R.k == 'normandie') {
    for (let i = 0; i < n * n; i++) eau[i] = H[i] < 0.25 ? 1 : 0;
  }
  if (R.k == 'canada') {
    // flood fill from the middle of the lake
    const h0 = H[Math.round(0.5 * n) * n + Math.round(0.33 * n)];
    R.lac = h0;
    const st = [Math.round(0.5 * n) * n + Math.round(0.33 * n)];
    eau[st[0]] = 1;
    while (st.length) {
      const i = st.pop();
      for (const d of [-1, 1, -n, n]) {
        const j = i + d;
        if (j < 0 || j >= n * n || eau[j]) continue;
        const r = ph[j * 3],
          g = ph[j * 3 + 1],
          b = ph[j * 3 + 2];
        if (Math.abs(H[j] - h0) < 4 && b > r * 1.35 && b >= g * 0.98) {
          eau[j] = 1;
          st.push(j);
        }
      }
    }
    let c_ = 0;
    for (const v of eau) c_ += v;
    console.log('lake', h0.toFixed(1), ((c_ / n / n) * 41).toFixed(2) + ' km2');
  }
  R.eau = eau;
  R.dE = dist(eau, n);
  const terre = eau.map((v) => 1 - v);
  const dT = dist(terre, n),
    pm = R.w / n;
  R.pm = pm;
  R.dT = dT;
  const niv = R.lac || 0;
  for (let i = 0; i < n * n; i++) {
    if (eau[i]) H[i] = niv - 0.6 - Math.min(14, dT[i] * pm * 0.11);
    else if (R.k != 'alpes') H[i] = Math.max(H[i], niv + 0.5 + Math.min(R.lac ? 2 : 0.4, R.dE[i] * pm * 0.04));
  }
  for (let i = 0; i < nl * nl; i++)
    if (R.k != 'alpes' && L[i] < niv + 0.3) L[i] = R.lac ? Math.max(L[i], niv + 1) : -14;
  const e2 = (e, N, w) => (e / w + 0.5) * N - 0.5;
  R.h = (e, nn) => {
    const x = e2(e, n, R.w),
      y = e2(-nn, n, R.w);
    if (x >= 0 && y >= 0 && x < n - 1 && y < n - 1) return bil(H, n, x, y);
    return R.hl(e, nn);
  };
  R.hl = (e, nn) => bil(L, nl, clamp(e2(e, nl, R.f), 0, nl - 1.01), clamp(e2(-nn, nl, R.f), 0, nl - 1.01));
  R.at = (A, e, nn) => {
    const x = Math.round(e2(e, n, R.w)),
      y = Math.round(e2(-nn, n, R.w));
    return x >= 0 && y >= 0 && x < n && y < n ? A[y * n + x] : undefined;
  };
}
const bil = (A, n, x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j;
  return (
    (A[j * n + i] * (1 - f) + A[j * n + i + 1] * f) * (1 - g) +
    (A[(j + 1) * n + i] * (1 - f) + A[(j + 1) * n + i + 1] * f) * g
  );
};
function batiments(R) {
  R.bat = [];
  const n = R.n,
    m = new Uint8Array(n * n);
  if (R.k != 'canada')
    for (let p = 0; p < 3; p++) {
      const j = JSON.parse(fs.readFileSync(D + R.k + '_bat' + p + '.json'));
      for (const f of j.features || []) {
        const q = f.properties,
          g = f.geometry;
        if (!g || q.construction_legere) continue;
        const o = (g.type == 'MultiPolygon' ? g.coordinates[0] : g.coordinates)[0].map((v) => [
          (v[0] - R.X) * R.c,
          (v[1] - R.Y) * R.c,
        ]);
        let A = 0;
        for (let i = 0; i < o.length - 1; i++) A += o[i][0] * o[i + 1][1] - o[i + 1][0] * o[i][1];
        A = Math.abs(A / 2);
        if (A < 22) continue;
        let best = null;
        for (let i = 0; i < o.length - 1; i++) {
          const t = Math.atan2(o[i + 1][1] - o[i][1], o[i + 1][0] - o[i][0]),
            c = Math.cos(t),
            s = Math.sin(t);
          let a = 1e9,
            b = -1e9,
            d = 1e9,
            e = -1e9;
          for (const v of o) {
            const x = v[0] * c + v[1] * s,
              y = -v[0] * s + v[1] * c;
            a = Math.min(a, x);
            b = Math.max(b, x);
            d = Math.min(d, y);
            e = Math.max(e, y);
          }
          const S = (b - a) * (e - d);
          if (!best || S < best.S)
            best = {
              S,
              t,
              w: b - a,
              d: e - d,
              x: ((a + b) / 2) * c - ((d + e) / 2) * s,
              y: ((a + b) / 2) * s + ((d + e) / 2) * c,
            };
        }
        const k = Math.sqrt(clamp(A / best.S, 0.4, 1));
        R.bat.push({
          e: best.x,
          n: best.y,
          w: best.w * k,
          d: best.d * k,
          t: best.t,
          h: clamp(q.hauteur || 5, 2.6, 40),
          u: /glise|Chapelle/.test(q.nature) ? 2 : /Industriel|agricole/.test(q.nature) ? 1 : 0,
        });
        segs(
          m,
          n,
          o.map((v) => [(v[0] / R.w + 0.5) * n, (0.5 - v[1] / R.w) * n]),
          2,
        );
      }
    }
  R.dB = dist(m, n);
}
function guide(R) {
  const n = R.n,
    m = new Uint8Array(n * n);
  if (R.route)
    segs(
      m,
      n,
      R.route.map((p) => [p[0] * n, p[1] * n]),
    );
  else if (!R.cote) {
    for (let p = 0; p < 1; p++)
      for (const f of JSON.parse(fs.readFileSync(D + R.k + '_route' + p + '.json')).features) {
        const q = f.properties;
        if (
          !/^(1|2|3)$/.test(q.importance) ||
          /tunnel/i.test(q.franchissement || '') ||
          +q.position_par_rapport_au_sol < 0
        )
          continue;
        const g = f.geometry;
        segs(
          m,
          n,
          (g.type == 'LineString' ? g.coordinates : g.coordinates[0]).map((v) => [
            (((v[0] - R.X) * R.c) / R.w + 0.5) * n,
            (0.5 - ((v[1] - R.Y) * R.c) / R.w) * n,
          ]),
        );
      }
  }
  return dist(m, n);
}
function tracer(R, avant, apres) {
  const P = (q) => [(q[0] - 0.5) * R.w, (0.5 - q[1]) * R.w],
    A = P(R.a),
    B = P(R.b),
    th = Math.atan2(B[0] - A[0], B[1] - A[1]);
  R.th = th;
  const ct = Math.cos(th),
    st = Math.sin(th),
    G = guide(R),
    pm = R.pm;
  R.geo = (u, f) => [A[0] + u * ct + f * st, A[1] - u * st + f * ct];
  const dF = 20,
    dU = 2.5,
    NU = 640,
    NS_ = 17,
    h = (u, f) => R.h(...R.geo(u, f));
  let Lf = SL * 0.97,
    path;
  for (let it = 0; it < 4; it++) {
    const F0 = -avant,
      N = Math.round((Lf + avant + apres) / dF) + 1,
      cost = new Float32Array(N * NU);
    for (let r = 0; r < N; r++)
      for (let j = 0; j < NU; j++) {
        const u = (j - NU / 2) * dU,
          f = F0 + r * dF,
          g = R.geo(u, f),
          y = R.h(...g),
          yl = h(u - 11, f),
          yr = h(u + 11, f),
          de = (R.at(R.dE, ...g) ?? 50) * pm,
          niv = R.lac || 0;
        let c = Math.abs(yr - yl) * 0.1 + Math.max(0, Math.abs(yr - yl) - 8) * 0.35;
        if (de < 17 || y < niv + 2) c += 60;
        else if (de < 26) c += 2;
        if (R.cote) {
          c += Math.min(6, Math.abs(de - R.cote) * 0.035);
        } else {
          const dg = (R.at(G, ...g) ?? 100) * pm;
          c += Math.min(dg, 90) * 0.07;
        }
        const db = (R.at(R.dB, ...g) ?? 99) * pm;
        if (db < 9) c += 1.6;
        cost[r * NU + j] = c + Math.abs(u) * 0.0008;
      }
    let v = new Float32Array(NU * NS_).fill(1e9);
    const bk = new Int8Array(N * NU * NS_),
      alt = new Float32Array(N * NU);
    for (let r = 0; r < N; r++) for (let j = 0; j < NU; j++) alt[r * NU + j] = h((j - NU / 2) * dU, F0 + r * dF);
    for (let j = 0; j < NU; j++) v[j * NS_ + 8] = cost[j];
    const r0 = Math.round(avant / dF),
      r1 = r0 + Math.round(Lf / dF);
    for (let r = 1; r < N; r++) {
      const w = new Float32Array(NU * NS_).fill(1e9),
        lib = !((r <= r0 + 6 && (avant == 0 || r >= r0 - 6)) || (r >= r1 - 6 && r <= r1 + 6));
      for (let j = 0; j < NU; j++)
        for (let s = 0; s < NS_; s++) {
          const p = j - (s - 8);
          if (p < 0 || p >= NU) continue;
          if (!lib && s != 8) continue;
          let b = 1e9,
            bi = 0;
          for (const q of [-1, 0, 1]) {
            const o = s + q;
            if (o < 0 || o >= NS_) continue;
            const x = v[p * NS_ + o] + Math.abs(q) * 0.55;
            if (x < b) {
              b = x;
              bi = q;
            }
          }
          const gr = Math.abs(alt[r * NU + j] - alt[(r - 1) * NU + p]) / dF;
          w[j * NS_ + s] = b + cost[r * NU + j] + gr * 5 + Math.max(0, gr - 0.08) * 45 + Math.abs(s - 8) * 0.02;
          bk[(r * NU + j) * NS_ + s] = bi;
        }
      v = w;
    }
    let bj = 0,
      bs = 8,
      bb = 1e9;
    for (let j = 0; j < NU; j++)
      for (let s = 0; s < NS_; s++)
        if (v[j * NS_ + s] < bb) {
          bb = v[j * NS_ + s];
          bj = j;
          bs = s;
        }
    let U = new Float64Array(N);
    for (let r = N - 1; r >= 0; r--) {
      U[r] = (bj - NU / 2) * dU;
      const o = bs + bk[(r * NU + bj) * NS_ + bs];
      bj -= bs - 8;
      bs = o;
    }
    // smoothed curve, then 2 m steps
    const fin = [];
    for (let r = 0; r < (N - 1) * 20; r++) {
      const t = r / 20,
        i = Math.floor(t);
      fin.push(U[i] + (U[i + 1] - U[i]) * (t - i));
    }
    let S = Float64Array.from(fin);
    for (let q = 0; q < 3; q++) {
      const T = S.slice(),
        r = 16;
      for (let i = 0; i < S.length; i++) {
        let a = 0,
          c = 0;
        for (let k = -r; k <= r; k++) {
          const j = clamp(i + k, 0, S.length - 1);
          a += S[j];
          c++;
        }
        T[i] = a / c;
      }
      S = T;
    }
    const pts = [];
    let s0 = null,
      s = 0;
    for (let i = 0; i < S.length; i++) {
      if (i) s += Math.hypot(1, S[i] - S[i - 1]);
      if (s0 === null && i >= avant) s0 = s;
      pts.push([S[i], F0 + i, s]);
    }
    for (const p of pts) p[2] -= s0;
    path = pts;
    const fe = pts.findIndex((p) => p[1] >= Lf);
    const La = pts[Math.min(fe < 0 ? pts.length - 1 : fe, pts.length - 1)][2];
    if (it == 3) console.log(R.k, 'heading', (th / rad).toFixed(0), 'length', La.toFixed(0), 'cost', bb.toFixed(0));
    Lf *= SL / La;
  }
  // heading every 2 m
  const at = (s) => {
    let a = 0,
      b = path.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      path[m][2] < s ? (a = m) : (b = m);
    }
    const p = path[a],
      q = path[b],
      t = (s - p[2]) / (q[2] - p[2] || 1);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  const H = [],
    n0 = -avant / DS,
    n1 = (SL + apres) / DS;
  for (let i = n0; i < n1; i++) {
    const a = at(i * DS),
      b = at(i * DS + DS);
    let q = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const e = Math.min(i * DS >= 0 || !avant ? Math.abs(i * DS) : 1e9, Math.abs(i * DS - SL));
    H.push(q * sm(20, 110, e));
  }
  R.PH = H;
  const p0 = at(0);
  R.u0 = p0[0];
  R.f0 = p0[1];
  // positions actually followed by the game
  const pos = new Array(H.length);
  let x = R.u0,
    z = R.f0;
  for (let i = -n0; i < H.length; i++) {
    pos[i] = [x, z];
    x += Math.sin(H[i]) * DS;
    z += Math.cos(H[i]) * DS;
  }
  x = R.u0;
  z = R.f0;
  for (let i = -n0 - 1; i >= 0; i--) {
    x -= Math.sin(H[i]) * DS;
    z -= Math.cos(H[i]) * DS;
    pos[i] = [x, z];
  }
  R.pos = pos;
  R.py = pos.map((p) => {
    let a = 0;
    for (const d of [-6, 0, 6]) a += h(p[0] + d, p[1]);
    return a / 3;
  });
}
for (const R of REG) {
  charger(R);
  batiments(R);
  tracer(R, R === REG[0] ? OFF : 0, R === REG[3] ? APRES : 0);
}
// elevation profile of the whole trip
let base = [0, 0, 0, REG[3].lac];
{
  const n = REG[1],
    a = REG[2];
  base[2] = a.py[60] - n.py[n.py.length - 60];
  console.log(
    'alps road',
    Math.min(...a.py).toFixed(0),
    Math.max(...a.py).toFixed(0),
    'start',
    a.py[0].toFixed(0),
    'end',
    a.py.at(-1).toFixed(0),
  );
}
let Y = [],
  PH = [];
REG.forEach((R, k) => {
  R.base = base[k];
  Y.push(...R.py.map((v) => (k == 2 ? v - base[k] : Math.max(v - base[k], 3.4))));
  PH.push(...R.PH);
});
const liss = (A, r, q) => {
  for (; q--;) {
    const B = A.slice();
    let s = 0,
      c = 0;
    for (let i = -r; i < A.length; i++) {
      if (i + r < A.length) {
        s += A[i + r];
        c++;
      }
      if (i - r - 1 >= 0) {
        s -= A[i - r - 1];
        c--;
      }
      if (i >= 0) B[i] = s / c;
    }
    A = B;
  }
  return A;
};
Y = liss(Y, 16, 2);
{
  const g = 0.088 * DS,
    U = Y.slice(),
    L = Y.slice();
  for (let i = 1; i < U.length; i++) {
    U[i] = Math.max(U[i], U[i - 1] - g);
    L[i] = Math.min(L[i], L[i - 1] + g);
  }
  for (let i = U.length - 2; i >= 0; i--) {
    U[i] = Math.max(U[i], U[i + 1] - g);
    L[i] = Math.min(L[i], L[i + 1] + g);
  }
  Y = Y.map((_, i) => (U[i] + L[i]) / 2);
}
Y = liss(Y, 14, 2);
{
  let mg = 0,
    mk = 0;
  for (let i = 1; i < Y.length; i++) {
    mg = Math.max(mg, Math.abs(Y[i] - Y[i - 1]) / DS);
    mk = Math.max(mk, Math.abs(PH[i] - PH[i - 1]) / DS);
  }
  console.log(
    'max grade',
    mg.toFixed(3),
    'max curvature',
    mk.toFixed(4),
    'max heading',
    Math.max(...PH.map(Math.abs)).toFixed(2),
  );
  let o = 'profile ';
  for (let i = 0; i < Y.length; i += 100) o += Y[i].toFixed(0) + ' ';
  console.log(o);
}
// ---- outputs
const morceaux = [];
let pos = 0;
const put = (a) => {
  const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    o = pos;
  while (b.length % 4) break;
  morceaux.push(b);
  pos += b.length;
  if (pos % 4) {
    const p = Buffer.alloc(4 - (pos % 4));
    morceaux.push(p);
    pos += p.length;
  }
  return [o, a.length];
};
const delta = (A, w) => {
    const o = new Int16Array(A.length);
    for (let i = 0; i < A.length; i++) {
      const x = i % w,
        y = (i - x) / w,
        a = x ? A[i - 1] : 0,
        b = y ? A[i - w] : 0,
        c = x && y ? A[i - w - 1] : 0;
      o[i] = A[i] - (x && y ? a + b - c : x ? a : b);
    }
    return o;
  },
  octets = (a) => {
    const n = a.length,
      b = new Uint8Array(n * 2);
    for (let i = 0; i < n; i++) {
      const v = (a[i] << 1) ^ (a[i] >> 15);
      b[i] = v & 255;
      b[n + i] = (v >> 8) & 255;
    }
    return b;
  };
{
  const a = new Int16Array(PH.length * 2);
  PH.forEach((v, i) => {
    a[i] = Math.round(v * 2e4);
    a[PH.length + i] = Math.round(Y[i] * 60);
  });
  fs.writeFileSync(OUT + 'route.bin', Buffer.from(a.buffer));
}
const meta = { R: [] };
let i0 = 0;
REG.forEach((R, k) => {
  const us = R.pos.map((p) => p[0]),
    mid = (Math.min(...us) + Math.max(...us)) / 2,
    U0 = Math.round(mid - 1700),
    F0 = R.f0 - 700,
    W = 681,
    Hh = k == 3 ? 1041 : 921;
  const Z = new Int16Array(W * Hh),
    C = new Uint8Array(W * Hh);
  let nc = 0;
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      const g = R.geo(U0 + i * PAS, F0 + j * PAS),
        y = R.h(...g);
      Z[j * W + i] = Math.round((y - R.base) * 10);
      let c = 0;
      const ix = R.at(R.H, ...g);
      if (ix !== undefined && !R.at(R.eau, ...g)) {
        if (R.S) {
          const db = (R.at(R.dB, ...g) ?? 99) * R.pm;
          let q = 0;
          for (const [a, b] of [
            [0, 0],
            [2, 1],
            [-1, 2],
            [1, -2],
          ]) {
            const s = R.at(R.S, g[0] + a, g[1] + b),
              t = R.at(R.H, g[0] + a, g[1] + b);
            q = Math.max(q, (s ?? 0) - (t ?? 0));
          }
          if (db > 3.5 && q > 1.2 && q < 42) c = q;
        } else {
          const x = Math.round((g[0] / R.w + 0.5) * R.n),
            yy = Math.round((0.5 - g[1] / R.w) * R.n),
            q = (yy * R.n + x) * 3,
            r = R.ph[q],
            v = R.ph[q + 1],
            b = R.ph[q + 2],
            sl = Math.hypot(R.h(g[0] + 8, g[1]) - R.h(g[0] - 8, g[1]), R.h(g[0], g[1] + 8) - R.h(g[0], g[1] - 8)) / 16;
          if (r + v + b < 190 && v >= r * 0.92 && sl < 0.95 && y < 2250) c = 9 + ((x * 7 + yy * 13) % 9);
        }
      }
      if (c) nc++;
      C[j * W + i] = Math.min(255, Math.round(c * 5));
    }
  // distant relief
  const E = R.f / 2 - 600,
    NL = Math.round((2 * E) / 1.45 / PASL),
    cU = mid,
    cF = 1600,
    LZ = new Int16Array(NL * NL);
  for (let j = 0; j < NL; j++)
    for (let i = 0; i < NL; i++) {
      const g = R.geo(cU + (i - NL / 2) * PASL, cF + (j - NL / 2) * PASL);
      LZ[j * NL + i] = Math.round((R.hl(...g) - R.base) * 4);
    }
  // buildings near the road (game frame)
  const ct = Math.cos(R.th),
    st = Math.sin(R.th),
    A = R.geo(0, 0),
    B = [];
  for (const b of R.bat) {
    const dx = b.e - A[0],
      dy = b.n - A[1],
      u = dx * ct - dy * st,
      f = dx * st + dy * ct;
    let m = 1e9;
    for (let i = 0; i < R.pos.length; i += 5) m = Math.min(m, Math.hypot(R.pos[i][0] - u, R.pos[i][1] - f));
    if (m < 13 + Math.max(b.w, b.d) * 0.5 || m > (k == 2 ? 420 : 750)) continue;
    B.push([u - R.u0, f - R.f0, b.w, b.d, b.t + R.th, b.h, b.u, m]);
  }
  const bb = new Int16Array(B.length * 7);
  B.forEach((b, i) =>
    bb.set(
      [b[0] * 5, b[1] * 5, b[2] * 50, b[3] * 50, Math.atan2(Math.sin(b[4]), Math.cos(b[4])) * 1e4, b[5] * 50, b[6]].map(
        Math.round,
      ),
      i * 7,
    ),
  );
  // aerial photos rotated to match the road axis
  const crop = (src, n, w, uc, fc, wu, wf, pw, ph, out, q, vf) => {
    const im = rgb(src, n, vf),
      o = Buffer.alloc(pw * ph * 3);
    for (let j = 0; j < ph; j++)
      for (let i = 0; i < pw; i++) {
        const u = uc + ((i + 0.5) / pw - 0.5) * wu,
          f = fc + (0.5 - (j + 0.5) / ph) * wf,
          g = R.geo(u, f),
          x = clamp((g[0] / w + 0.5) * n - 0.5, 0, n - 1.01),
          y = clamp((0.5 - g[1] / w) * n - 0.5, 0, n - 1.01),
          a = Math.floor(x),
          b = Math.floor(y),
          fx = x - a,
          fy = y - b;
        const e = R.mer && (w == R.w ? R.h(...g) < -0.4 : R.hl(...g) < -1);
        for (let c = 0; c < 3; c++) {
          const z = (p, r) => im[(r * n + p) * 3 + c];
          o[(j * pw + i) * 3 + c] = e
            ? R.mer[c] * 600
            : (z(a, b) * (1 - fx) + z(a + 1, b) * fx) * (1 - fy) + (z(a, b + 1) * (1 - fx) + z(a + 1, b + 1) * fx) * fy;
        }
      }
    fs.writeFileSync(D + 't.ppm', Buffer.concat([Buffer.from(`P6\n${pw} ${ph}\n255\n`), o]));
    execFileSync('cwebp', ['-quiet', '-q', '' + q, D + 't.ppm', '-o', out]);
  };
  const wf = (Hh - 1) * PAS,
    wu = 3400,
    ps = [1792, Math.round((1792 * wf) / wu / 4) * 4];
  crop(R.k + '_photo.jpg', 4096, R.w, U0 + 1700, F0 + wf / 2, wu, wf, ...ps, OUT + R.k + '.webp', 68, R.img);
  crop(
    R.k + '_photoloin.jpg',
    2048,
    R.f,
    cU,
    cF,
    NL * PASL,
    NL * PASL,
    1024,
    1024,
    OUT + R.k + '_loin.webp',
    72,
    R.img,
  );
  meta.R.push({
    k: R.k,
    i0,
    W,
    H: Hh,
    u0: +(U0 - R.u0).toFixed(2),
    f0: -700,
    pas: PAS,
    Z: put(octets(delta(Z, W))),
    C: put(C),
    NL,
    pasl: PASL,
    lu: +(cU - R.u0 - (NL / 2) * PASL).toFixed(1),
    lf: +(cF - R.f0 - (NL / 2) * PASL).toFixed(1),
    L: put(octets(delta(LZ, NL))),
    B: put(bb),
    cap: +(R.th / rad).toFixed(1),
  });
  i0 += R.PH.length;
  console.log(
    R.k,
    'trees',
    nc,
    'houses',
    B.length,
    'photo',
    fs.statSync(OUT + R.k + '.webp').size >> 10,
    'KB + ',
    fs.statSync(OUT + R.k + '_loin.webp').size >> 10,
    'far',
    NL,
  );
});
{
  // arch and needle of Étretat, located on the aerial photo (pixels out of 4096)
  const R = REG[1],
    A = R.geo(0, 0),
    ct = Math.cos(R.th),
    st = Math.sin(R.th),
    q = (x, y) => {
      const dx = (x / 4096 - 0.5) * R.w - A[0],
        dy = (0.5 - y / 4096) * R.w - A[1];
      return [dx * ct - dy * st - R.u0, dx * st + dy * ct - R.f0].map((v) => +v.toFixed(1));
    };
  meta.etretat = [
    [...q(1345, 2124), 52, 'aiguille', 13],
    [...q(1392, 2106), 62, 'arche', ...q(1428, 2150)],
  ];
  console.log('etretat', JSON.stringify(meta.etretat));
}
const tout = Buffer.concat(morceaux),
  z = zlib.deflateSync(tout, { level: 9 });
fs.writeFileSync(OUT + 'world.bin', z);
fs.writeFileSync(OUT + 'world.json', JSON.stringify(meta));
console.log('world.bin', tout.length >> 10, '->', z.length >> 10, 'KB');
// control map
if (process.argv[3])
  REG.forEach((R) => {
    const n = 1024,
      im = rgb(R.k + '_photo.jpg', n, R.img);
    R.pos.forEach((p, i) => {
      const g = R.geo(...p),
        x = Math.round((g[0] / R.w + 0.5) * n),
        y = Math.round((0.5 - g[1] / R.w) * n);
      for (let a = -2; a < 3; a++)
        for (let b = -2; b < 3; b++) {
          const q = ((y + a) * n + x + b) * 3;
          if (q >= 0 && q < im.length - 3) {
            im[q] = 255;
            im[q + 1] = i < 30 ? 255 : 30;
            im[q + 2] = 30;
          }
        }
    });
    fs.writeFileSync(D + 'c_' + R.k + '.ppm', Buffer.concat([Buffer.from(`P6 ${n} ${n} 255\n`), im]));
  });
