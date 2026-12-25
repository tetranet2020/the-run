// ---------- Real regions ----------
// French Riviera, Normandy, Alps (IGN data) and the Canadian Rockies: real relief, real aerial photos, real houses (houses in France only).
const RM = [],
  XK = [],
  ZK = [],
  TUN = 120;
let regCour = 0;
const LIEUX = [
  {
    sp: 'azur',
    roc: [0.5, 0.205, 0.125],
    loin: 0.75,
    den: 0.4,
    ver: [0.2, 0.155, 0.07],
    gain: [1.42, 1.08, 0.62],
    mer: 0x04384f,
    w: [1, 0, 0, 0, 0],
    sab: [0.46, 0.27, 0.18],
    roche: [1.25, 0.6, 0.42],
    herbe: [1.02, 0.92, 0.5],
  },
  {
    sp: 'normandie',
    roc: [0.74, 0.72, 0.65],
    loin: 1,
    den: 1,
    ver: [0.1, 0.165, 0.035],
    gain: [1.12, 1.12, 0.74],
    mer: 0x0b4644,
    w: [1, 0, 0, 0, 0],
    sab: [0.6, 0.57, 0.5],
    roche: [1.3, 1.28, 1.2],
    herbe: [0.72, 1.0, 0.46],
  },
  {
    sp: 'alpes',
    roc: [0.33, 0.32, 0.31],
    loin: 0.4,
    den: 0.8,
    ver: [0.105, 0.155, 0.04],
    gain: [1.08, 1.06, 0.74],
    mer: 0,
    w: [1, 0, 0, 0, 0],
    sab: [-1, 0, 0],
    roche: [0.8, 0.82, 0.85],
    herbe: [0.78, 1.0, 0.48],
  },
  {
    sp: 'canada',
    roc: [0.36, 0.33, 0.3],
    loin: 0.55,
    den: 0.6,
    ver: [0.17, 0.155, 0.07],
    gain: [0.92, 0.86, 0.7],
    mer: 0x1cb4b8,
    w: [0.6, 0, 0.4, 0, 0],
    sab: [0.42, 0.39, 0.34],
    roche: [0.78, 0.78, 0.8],
    herbe: [1.0, 0.92, 0.48],
  },
];
const DETUN = (s) => {
  if (!MONDE) return 1e9;
  const k = clamp(round_(s / SL), 1, NS - 1);
  return abs(s - k * SL);
};
const round_ = Math.round;
if (MONDE) {
  Object.assign(SPEC, {
    epicea: { ...SPEC.sapin, h: 19, tint: [0.36, 0.52, 0.3], snow: 0 },
    hetre: { ...SPEC.rouge, tint: [0.58, 0.78, 0.28] },
    hetre2: { ...SPEC.chene, tint: [0.5, 0.66, 0.26] },
  });
  for (const k of ['rouge', 'chene', 'sapin']) delete SPEC[k];
}
const enPierre = (s) => (MONDE ? s < SL * 2 : s < SL * 3);
async function chargerMonde() {
  const T = TEX.monde,
    b = Uint8Array.from(atob(T.bin), (c) => c.charCodeAt(0)),
    buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  const dl = ([o, n], w) => {
    const q = new Uint8Array(buf, o, n),
      m = n / 2,
      A = new Int16Array(m);
    for (let i = 0; i < m; i++) {
      const v = q[i] | (q[m + i] << 8),
        d = (v >>> 1) ^ -(v & 1),
        x = i % w,
        y = i >= w;
      A[i] = d + (x ? (y ? A[i - 1] + A[i - w] - A[i - w - 1] : A[i - 1]) : y ? A[i - w] : 0);
    }
    return A;
  };
  for (let k = 0; k < NS; k++) {
    const r = T.meta.R[k],
      p = path(k * SL);
    XK[k] = p.x;
    ZK[k] = p.z;
    RM.push({
      ...r,
      ...LIEUX[k],
      Z: dl(r.Z, r.W),
      L: dl(r.L, r.NL),
      C: new Uint8Array(buf, ...r.C),
      B: new Int16Array(buf, ...r.B),
      ph: await loadT(T.photo[k][0], 1),
      pl: await loadT(T.photo[k][1], 1),
    });
    for (const t of [RM[k].ph, RM[k].pl]) {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
  }
}
const bil2 = (A, w, x, y) => {
  const i = x | 0,
    j = y | 0,
    f = x - i,
    g = y - j,
    o = j * w + i;
  return (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + w] * (1 - f) + A[o + w + 1] * f) * g;
};
function altK(k, x, z) {
  const r = RM[k],
    u = x - XK[k],
    f = ZK[k] - z,
    a = (u - r.u0) / r.pas,
    b = (f - r.f0) / r.pas;
  if (a >= 0 && b >= 0 && a < r.W - 1.01 && b < r.H - 1.01) return bil2(r.Z, r.W, a, b) / 10;
  return bil2(r.L, r.NL, clamp((u - r.lu) / r.pasl, 0, r.NL - 1.01), clamp((f - r.lf) / r.pasl, 0, r.NL - 1.01)) / 4;
}
function canopee(k, x, z) {
  const r = RM[k],
    a = round_((x - XK[k] - r.u0) / r.pas),
    b = round_((ZK[k] - z - r.f0) / r.pas);
  return a >= 0 && b >= 0 && a < r.W && b < r.H ? r.C[b * r.W + a] / 5 : 0;
}
function groundM(x, z, kf) {
  const i0 = clamp(idxZ(z), 0, NP - 2),
    u = x - PX[i0];
  let s = i0 * DS - OFF,
    d = u * cos(PH[i0]);
  const au = abs(u),
    k = kf ?? clamp(floor(s / SL), 0, NS - 1);
  const hors =
    kf === undefined ? 0 : max(k * SL - (k ? TUN : OFF) - s, s - (k + 1) * SL - (k < NS - 1 ? TUN : 1000), 0);
  if (hors > 150) return { y: altK(k, x, z), d: 1e3, s, k0: k, k1: k, t: 0 };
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
  const a = abs(d);
  let y = altK(k, x, z);
  if (a < 240) {
    const ry = path(s).y,
      dt = DETUN(s);
    if (dt < 180) {
      const m = ry - 2 + 14 * sm(177, TUN - 1, dt) * sm(240, 60, a) * sm(12.4, 18, a);
      y = max(y, m);
    }
    const W = clamp(15 + abs(y - ry) * 1.15, 20, 64),
      yr = ry - 0.7 + 0.55 * sm(10.5, 14, a);
    y = mix(yr, y, dt < TUN + 2 ? sm(12.4, 18, a) : sm(11.6, W, a) ** 1.25);
    if (hors > 0) y = mix(y, altK(k, x, z), sm(0, 150, hors));
  }
  return { y, d, s, k0: k, k1: k, t: 0 };
}

// Terrain of a region: fine grid near the road, then the real horizon up to 15 km
function photoMat(k) {
  const r = RM[k];
  return terrainMat(0, {
    k,
    r,
    u: {
      uPh: { value: r.ph },
      uPo: { value: new THREE.Vector4(XK[k] + r.u0, -ZK[k] + r.f0, 1 / ((r.W - 1) * r.pas), 1 / ((r.H - 1) * r.pas)) },
      uRoc: { value: new V3(...r.roc) },
      uGa: { value: new V3(...r.gain) },
      uVer: { value: new V3(...r.ver) },
      uRk: fl(r.loin),
      uSab: { value: new V3(...r.sab) },
    },
  });
}
const marque = (o, k) => {
  chunks[chunks.length - 1].r = k;
  return o;
};
async function buildMonde(prog) {
  const C = [];
  for (const [a, b] of [
    [14, 10],
    [30, 4],
    [78, 6],
    [300, 9],
    [700, 17],
    [1660, 34],
  ]) {
    let x = C.length ? C[C.length - 1] : 0;
    if (!C.length) C.push(0, 4, 8, 11, 12.4, 14);
    else
      while (x + b <= a + 0.1) {
        x += b;
        C.push(x);
      }
  }
  const U = [
      ...C.slice(1)
        .reverse()
        .map((x) => -x),
      ...C,
    ],
    w = U.length,
    DZ = 5;
  for (let k = 0; k < NS; k++) {
    const r = RM[k],
      tm = photoMat(k),
      f0 = r.f0 + 10,
      f1 = (r.H - 1) * r.pas + r.f0 - 10,
      rows = floor((f1 - f0) / DZ),
      W5 = r.w,
      H = new Float32Array((rows + 1) * w * 3),
      D = new Float32Array((rows + 1) * w),
      i0 = idxZ(ZK[k]),
      i1 = min(NP - 1, idxZ(path((k + 1) * SL).z) + (k == NS - 1 ? 450 : 0)),
      axe = (z) => PX[clamp(idxZ(z), k ? i0 : 0, i1)];
    r.axe = axe;
    for (let q = 0; q <= rows; q++) {
      const z = ZK[k] - f0 - q * DZ,
        X = axe(z);
      for (let j = 0; j < w; j++) {
        const x = X + U[j],
          g = groundM(x, z, k),
          o = q * w + j;
        H[o * 3] = x;
        H[o * 3 + 1] = g.y;
        H[o * 3 + 2] = z;
        D[o] = g.d;
      }
      if (q % 60 == 0) {
        prog(0.05 + (0.35 * (k + q / rows)) / NS);
        await pause_();
      }
    }
    const N = new Float32Array(H.length);
    for (let q = 0; q <= rows; q++)
      for (let j = 0; j < w; j++) {
        const o = q * w + j,
          a = min(rows, q + 1) * w + j,
          b = max(0, q - 1) * w + j,
          c = q * w + min(w - 1, j + 1),
          d = q * w + max(0, j - 1);
        const ax = H[c * 3] - H[d * 3],
          ay = H[c * 3 + 1] - H[d * 3 + 1],
          bx = H[a * 3] - H[b * 3],
          by = H[a * 3 + 1] - H[b * 3 + 1],
          bz = H[a * 3 + 2] - H[b * 3 + 2];
        let nx = ay * bz,
          ny = -ax * bz,
          nz = ax * by - ay * bx;
        const l = hypot(nx, ny, nz) || 1;
        N[o * 3] = nx / l;
        N[o * 3 + 1] = ny / l;
        N[o * 3 + 2] = nz / l;
      }
    const CH = 44;
    for (let r0 = 0; r0 < rows; r0 += CH) {
      const r1 = min(rows, r0 + CH),
        n = (r1 - r0 + 1) * w,
        ix = new Uint32Array((r1 - r0) * (w - 1) * 6),
        aW = new Float32Array(n * 4),
        aX = new Float32Array(n * 3);
      let t = 0;
      for (let i = 0; i < n; i++) aX[i * 3] = 1 - sm(18, 85, abs(D[r0 * w + i]));
      for (let q = 0; q < r1 - r0; q++)
        for (let j = 0; j < w - 1; j++) {
          const a = q * w + j;
          ix[t++] = a;
          ix[t++] = a + 1;
          ix[t++] = a + w + 1;
          ix[t++] = a;
          ix[t++] = a + w + 1;
          ix[t++] = a + w;
        }
      for (let i = 0; i < n; i++) {
        aW[i * 4] = W5[0];
        aW[i * 4 + 1] = W5[1];
        aW[i * 4 + 2] = W5[2];
        aW[i * 4 + 3] = W5[4];
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(H.slice(r0 * w * 3, (r1 + 1) * w * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N.slice(r0 * w * 3, (r1 + 1) * w * 3), 3));
      g.setAttribute('aW', new THREE.BufferAttribute(aW, 4));
      g.setAttribute('aX', new THREE.BufferAttribute(aX, 3));
      g.setIndex(new THREE.BufferAttribute(ix, 1));
      const m = new THREE.Mesh(g, tm);
      m.receiveShadow = true;
      marque(addChunk(m, -ZK[k] + f0 + r0 * DZ, -ZK[k] + f0 + r1 * DZ, -120, 9000), k);
    }
    // horizon
    const n = r.NL,
      p = new Float32Array(n * n * 3),
      uv = new Float32Array(n * n * 2),
      ix = [],
      px = (i) => XK[k] + r.lu + i * r.pasl,
      pz = (j) => ZK[k] - r.lf - j * r.pasl,
      ded = (i, j) => {
        const x = px(i),
          z = pz(j),
          f = ZK[k] - z;
        return f > f0 + 70 && f < f1 - 70 && abs(x - axe(z)) < 1570;
      };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const o = j * n + i,
          h = r.L[o] / 4;
        p[o * 3] = px(i);
        p[o * 3 + 1] = k != 2 && h < -5 ? -70 : h - (ded(i, j) ? 25 : 0);
        p[o * 3 + 2] = pz(j);
        uv[o * 2] = (i + 0.5) / n;
        uv[o * 2 + 1] = (j + 0.5) / n;
        if (i < n - 1 && j < n - 1 && !(ded(i, j) && ded(i + 1, j) && ded(i, j + 1) && ded(i + 1, j + 1)))
          ix.push(o, o + 1, o + n + 1, o, o + n + 1, o + n);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      patch(
        new THREE.MeshStandardMaterial({
          map: r.pl,
          roughness: 0.97,
          color: new THREE.Color(...r.gain),
          envMapIntensity: 0.9,
        }),
        {
          key: 'loin',
          map: `#include <map_fragment>
{float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11)),cl_=smoothstep(.28,.62,lu);diffuseColor.rgb=max(mix(vec3(lu)*mix(vec3(1.),vec3(.90,.95,1.02),cl_),diffuseColor.rgb,mix(1.3,.25,cl_)),0.);vec2 p=vWP.xz;float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y;float e=1.-smoothstep(.62,.86,up);float a=fb2(p*.011),b=fb2(vec2((p.x+p.y)*.006,vWP.y*.024));diffuseColor.rgb*=mix(.78+.44*a,.48+1.02*b*(.6+.8*a),e);}`,
        },
      ),
    );
    marque(addChunk(m, -1e6, 1e6, -1e9, 1e9), k);
    await pause_();
  }
  tunnels();
}

function tunnels() {
  const inter = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
    mur = patch(
      new THREE.MeshStandardMaterial({ map: TX.stone, normalMap: TX.stoneN, roughness: 0.95, side: THREE.DoubleSide }),
      { key: 'portail' },
    ),
    jour = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.5, 3.6), side: THREE.DoubleSide, fog: false });
  for (let b = 1; b < NS; b++) {
    const S = b * SL,
      p = [],
      n = [],
      c = [],
      ix = [],
      A = 18,
      anneau = (j) => {
        const t = (j / A) * PI;
        return [-11.3 * Math.sign(cos(t)) * abs(cos(t)) ** 0.55, -0.4 + 8.9 * sin(t) ** 0.62];
      },
      nb = 60;
    for (let i = 0; i <= nb; i++) {
      const q = path(S - TUN + (i * TUN * 2) / nb),
        R = [cos(q.h), sin(q.h)];
      for (let j = 0; j <= A; j++) {
        const [x, y] = anneau(j),
          t = (j / A) * PI;
        p.push(q.x + R[0] * x, q.y + y, q.z + R[1] * x);
        n.push(R[0] * cos(t), -sin(t), R[1] * cos(t));
        const v = y < 3.2 ? [0.17, 0.155, 0.125] : [0.085, 0.072, 0.055],
          e =
            (0.72 + 0.42 * (0.5 + 0.5 * cos((((i * TUN * 2) / nb - 6) / 12) * 2 * PI))) *
            (1 + 2.2 * sm(5, 0, min(i, nb - i)) * sm(9, 2, y));
        c.push(...v.map((q_) => q_ * e));
      }
      if (i < nb)
        for (let j = 0; j < A; j++) {
          const a = i * (A + 1) + j;
          ix.push(a, a + 1, a + A + 2, a, a + A + 2, a + A + 1);
        }
    }
    const m = new THREE.Mesh(geo(p, n, ix, { color: [c, 3] }), inter),
      a = -path(S - TUN).z,
      z = -path(S + TUN).z;
    m.castShadow = m.receiveShadow = true;
    addChunk(m, a, z, -60, 900);
    const M = new Mesh();
    for (let s = S - TUN + 6; s < S + TUN; s += 12) {
      for (const q of [-1, 1]) {
        const l = path(s, q * 6.2),
          l2 = path(s + 3.2, q * 6.2);
        M.tube([l.x, l.y + 7.55, l.z], [l2.x, l2.y + 7.55, l2.z], 0.13, 0.13, [15, 11, 6.5], 4, 6);
      }
    }
    for (const { id, g } of parts(M)) {
      const o = new THREE.Mesh(g, MAT[id] || MAT[0]);
      addChunk(o, a, z, -60, 900);
    }
    for (const q of [-1, 1]) {
      const s = S + q * TUN,
        o = path(s),
        R = [cos(o.h), sin(o.h)],
        F = [sin(o.h) * q, -cos(o.h) * q],
        P = (x, y, e) => [o.x + R[0] * x + F[0] * e, o.y + y, o.z + R[1] * x + F[1] * e],
        pp = [],
        pn = [],
        pu = [],
        pi = [];
      for (let j = 0; j <= A; j++) {
        const [x, y] = anneau(j),
          t = j / A,
          X = t < 0.2 ? -22 : t > 0.8 ? 22 : mix(-22, 22, (t - 0.2) / 0.6),
          Y =
            t < 0.2
              ? mix(-1.5, 13.4, t / 0.2)
              : t > 0.8
                ? mix(13.4, -1.5, (t - 0.8) / 0.2)
                : 13.4 + 0.7 * sin(((t - 0.2) / 0.6) * PI);
        for (const [u, v] of [
          [x, y],
          [X, Y],
        ]) {
          pp.push(...P(u, v, 0.35));
          pn.push(F[0], 0, F[1]);
          pu.push(u / 3, v / 3);
        }
        if (j) {
          const e = j * 2;
          pi.push(e - 2, e - 1, e + 1, e - 2, e + 1, e);
        }
      }
      // inner arch
      for (let j = 0; j <= A; j++) {
        const [x, y] = anneau(j),
          t = (j / A) * PI;
        pp.push(...P(x, y, 0.35), ...P(x, y, -1));
        pn.push(R[0] * cos(t), -sin(t), R[1] * cos(t), R[0] * cos(t), -sin(t), R[1] * cos(t));
        pu.push(j / 2, 0, j / 2, 0.45);
        if (j) {
          const e = (A + 1) * 2 + j * 2;
          pi.push(e - 2, e - 1, e + 1, e - 2, e + 1, e);
        }
      }
      const w = new THREE.Mesh(geo(pp, pn, pi, { uv: [pu, 2] }), mur);
      w.castShadow = w.receiveShadow = true;
      addChunk(w, -o.z - 2, -o.z + 2, -60, 2600);
      marque(w, q < 0 ? b - 1 : b);
      // earth cap on top
      const cp = [],
        cn = [],
        ci = [],
        cw = [],
        k = q < 0 ? b - 1 : b,
        W5 = LIEUX[k].w;
      for (let i = 0; i <= 20; i++) {
        const e = path(S + q * TUN * (1 - i / 20)),
          r_ = [cos(e.h), sin(e.h)];
        for (let j = 0; j <= 12; j++) {
          const x = -24 + j * 4;
          cp.push(
            e.x + r_[0] * x,
            e.y + (abs(x) > 21 ? 10.5 : 12.7 + 1.2 * cos(((x / 21) * PI) / 2) + 0.5 * vn(e.x + x, i)),
            e.z + r_[1] * x,
          );
          cn.push(0, 1, 0);
          cw.push(W5[0], W5[1], W5[2], W5[4]);
          if (i < 20 && j < 12) {
            const a_ = i * 13 + j;
            ci.push(a_, a_ + 1, a_ + 14, a_, a_ + 14, a_ + 13);
          }
        }
      }
      const cg = geo(cp, cn, ci, { aW: [cw, 4], aX: [new Array(cp.length).fill(0), 3] }),
        cm = photoMat(k);
      cm.side = THREE.DoubleSide;
      const cap = new THREE.Mesh(cg, cm);
      cap.castShadow = cap.receiveShadow = true;
      marque(addChunk(cap, -1e6, 1e6, -1e9, 1e9), k);
      // daylight at the end of the tunnel (the next region only appears halfway through)
      const jp = [],
        jn = [],
        ji = [];
      jp.push(...P(0, 2, 1.2));
      jn.push(0, 0, 1);
      for (let j = 0; j <= A; j++) {
        const [x, y] = anneau(j);
        jp.push(...P(x * 1.02, y * 1.02, 1.2));
        jn.push(0, 0, 1);
        if (j) ji.push(0, j, j + 1);
      }
      const jm = new THREE.Mesh(geo(jp, jn, ji, {}), jour);
      marque(addChunk(jm, -1e6, 1e6, -1e9, 1e9), q > 0 ? b - 1 : b);
    }
  }
}

// Facades drawn in the style of each region (4 bays x 4 floors)
function toile(w, h, f, s = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (s) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function facades() {
  const R = rng(77),
    grain = (x, w, h, n, a) => {
      for (let i = 0; i < n; i++) {
        x.fillStyle = R() < 0.5 ? `rgba(0,0,0,${a * R()})` : `rgba(255,255,255,${a * R()})`;
        const q = 2 + R() * 14;
        x.fillRect(R() * w, R() * h, q, q * (0.4 + R()));
      }
    };
  const fen = (x, X, Y, w, h, cadre, nx = 2, ny = 3) => {
    x.fillStyle = 'rgba(0,0,0,.35)';
    x.fillRect(X - 5, Y - 5, w + 13, h + 15);
    x.fillStyle = cadre;
    x.fillRect(X - 4, Y - 4, w + 8, h + 8);
    const g = x.createLinearGradient(X, Y, X + w * 0.6, Y + h);
    g.addColorStop(0, '#5a7486');
    g.addColorStop(0.45, '#26343e');
    g.addColorStop(1, '#10181e');
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    x.fillStyle = cadre;
    for (let i = 1; i < nx; i++) x.fillRect(X + (w * i) / nx - 2, Y, 4, h);
    for (let i = 1; i < ny; i++) x.fillRect(X, Y + (h * i) / ny - 1.5, w, 3);
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.fillRect(X - 9, Y + h + 4, w + 18, 6);
  };
  return [
    toile(1024, 1024, (x, w, h) => {
      x.fillStyle = '#efe6d8';
      x.fillRect(0, 0, w, h);
      grain(x, w, h, 2600, 0.05);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const X = i * 256 + 90,
            Y = j * 256 + 60,
            o = j == 3 && i % 2;
          fen(x, X, Y, 76, o ? 190 : 130, '#f4f1ea', 2, o ? 4 : 3);
          const v = ['#6f93a0', '#7d9b84', '#b9c6c0', '#5c7f92'][i];
          for (const q of [-1, 1]) {
            const sx = X + (q < 0 ? -48 : 84);
            x.fillStyle = 'rgba(0,0,0,.3)';
            x.fillRect(sx + 3, Y + 3, 40, o ? 190 : 130);
            x.fillStyle = v;
            x.fillRect(sx, Y - 2, 40, (o ? 190 : 130) + 4);
            x.fillStyle = 'rgba(0,0,0,.16)';
            for (let k = 6; k < (o ? 190 : 130); k += 9) x.fillRect(sx + 4, Y + k, 32, 3);
          }
        }
    }),
    toile(1024, 1024, (x, w, h) => {
      x.fillStyle = '#e9dfc9';
      x.fillRect(0, 0, w, h);
      grain(x, w, h, 2600, 0.06);
      const bois = () => ['#4a3323', '#553b28', '#3f2b1e'][(R() * 3) | 0],
        po = (a, b, c, d, e) => {
          x.strokeStyle = 'rgba(0,0,0,.28)';
          x.lineWidth = e + 5;
          x.beginPath();
          x.moveTo(a + 2, b + 2);
          x.lineTo(c + 2, d + 2);
          x.stroke();
          x.strokeStyle = bois();
          x.lineWidth = e;
          x.beginPath();
          x.moveTo(a, b);
          x.lineTo(c, d);
          x.stroke();
        };
      for (let j = 0; j < 4; j++) {
        const Y = j * 256;
        for (let i = 0; i < 4; i++) {
          const X = i * 256;
          if (j == 3) {
            x.fillStyle = '#8d5a44';
            x.fillRect(X, Y + 186, 256, 70);
            for (let k = 0; k < 6; k++) {
              x.fillStyle = 'rgba(235,225,205,.35)';
              x.fillRect(X, Y + 186 + k * 12, 256, 2);
            }
          }
          for (let k = 0; k < 5; k++) po(X + 8 + k * 51, Y + 16, X + 8 + k * 51, Y + (j == 3 ? 186 : 250), 13);
          if (i % 2) (po(X + 8, Y + 246, X + 58, Y + 20, 12), po(X + 212, Y + 20, X + 256, Y + 246, 12));
          else
            for (const k of [0, 204])
              (po(X + k, Y + 140, X + k + 51, Y + 20, 10), po(X + k, Y + 140, X + k + 51, Y + 246, 10));
          fen(x, X + 74, Y + 62, 108, 112, '#efe9da', 4, 3);
        }
        po(0, Y + 10, w, Y + 10, 22);
        po(0, Y + 250 - (j == 3 ? 64 : 0), w, Y + 250 - (j == 3 ? 64 : 0), 15);
      }
    }),
    toile(1024, 1024, (x, w, h) => {
      for (let j = 0; j < 4; j++) {
        const Y = j * 256,
          pi = j == 3;
        x.fillStyle = pi ? '#e6e1d6' : '#7a4f2e';
        x.fillRect(0, Y, w, 256);
        if (!pi)
          for (let k = 0; k < 13; k++) {
            x.fillStyle = ['#7d5230', '#6b4427', '#87592f', '#5f3c22'][(R() * 4) | 0];
            x.fillRect(0, Y + k * 20, w, 18);
            x.fillStyle = 'rgba(0,0,0,.4)';
            x.fillRect(0, Y + k * 20 + 18, w, 2);
          }
        for (let i = 0; i < 4; i++) {
          const X = i * 256;
          fen(x, X + 82, Y + 64, 92, pi ? 120 : 118, '#f1ede2', 2, 2);
          const v = pi ? '#6e4629' : '#4d6b3f';
          for (const q of [-1, 1]) {
            const s = X + 82 + (q < 0 ? -50 : 100);
            x.fillStyle = v;
            x.fillRect(s, Y + 60, 42, 128);
            x.fillStyle = 'rgba(0,0,0,.25)';
            x.fillRect(s + 4, Y + 90, 34, 4);
            x.fillRect(s + 4, Y + 150, 34, 4);
          }
          if (!pi && j % 2 == 0) {
            x.fillStyle = '#4f321d';
            x.fillRect(X, Y + 206, 256, 9);
            for (let k = 0; k < 10; k++) x.fillRect(X + k * 26 + 6, Y + 206, 12, 50);
            x.fillStyle = '#c33a35';
            for (let k = 0; k < 26; k++) x.fillRect(X + 60 + R() * 130, Y + 196 + R() * 12, 6, 6);
            x.fillStyle = '#3f6d33';
            for (let k = 0; k < 20; k++) x.fillRect(X + 60 + R() * 130, Y + 202 + R() * 10, 7, 5);
          }
        }
      }
      grain(x, w, h, 2000, 0.05);
    }),
    toile(512, 512, (x, w, h) => {
      x.fillStyle = '#4a4e55';
      x.fillRect(0, 0, w, h);
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 13; i++) {
          const X = i * 40 - (j % 2) * 20,
            Y = j * 32,
            v = (70 + R() * 40) | 0;
          x.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
          x.fillRect(X + 1, Y + 1, 38, 30);
          x.fillStyle = 'rgba(0,0,0,.5)';
          x.fillRect(X, Y + 29, 40, 3);
        }
    }),
  ];
}
async function maisons(prog) {
  const T = facades(),
    std = (m, k, o = {}) =>
      patch(
        new THREE.MeshStandardMaterial({ map: m, vertexColors: true, roughness: 0.86, side: THREE.DoubleSide, ...o }),
        {
          key: k,
          emi:
            k == 'facM'
              ? 'totalEmissiveRadiance+=vec3(1.,.62,.28)*uNight*step(.6,h21(floor(vMapUv*4.)))*.5*step(diffuseColor.r,.25);'
              : '',
        },
      ),
    mt = [std(TX.roof, 'toitA', { normalMap: TX.roofN }), std(T[3], 'toitB'), std(T[3], 'toitB')],
    mf = [0, 1, 2].map((i) => std(T[i], 'facM'));
  for (let k = 0; k < 3; k++) {
    const r = RM[k],
      R = rng(50 + k),
      by = new Map();
    for (let i = 0; i < r.B.length; i += 7) {
      const b = r.B,
        x = XK[k] + b[i] / 5,
        z = ZK[k] - b[i + 1] / 5,
        q = floor(-z / 220);
      let g = by.get(q);
      if (!g) by.set(q, (g = [mk_(), mk_(), mk_()]));
      let w = b[i + 2] / 50,
        d = b[i + 3] / 50,
        a = -b[i + 4] / 1e4,
        h = max(2.8, b[i + 5] / 50),
        u = b[i + 6];
      if (d > w) {
        [w, d] = [d, w];
        a += PI / 2;
      }
      // the angle is measured in the terrain frame; the z axis of the game is flipped
      const ca = cos(a),
        sa = sin(a),
        C = (X, Z) => [x + X * ca - Z * sa, z + X * sa + Z * ca];
      let lo = 1e9,
        hi = -1e9,
        near = 0;
      for (const [X, Z] of [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
        [0, 0],
      ]) {
        const c = C(X, Z),
          e = groundM(c[0], c[1], k);
        lo = min(lo, e.y);
        hi = max(hi, e.y);
        if (abs(e.d) < 14) near = 1;
      }
      if (near || lo < 0.6) continue;
      const top = min(lo + h + 3, hi * 0.5 + lo * 0.5 + h),
        y0 = lo - 0.6,
        gros = w * d > 520 || h > 15,
        pente = u == 2 ? 1.2 : gros ? 0.16 : [0.36, 1.0, 0.46][k],
        ov = [0.45, 0.35, 1.15][k] * (gros ? 0.5 : 1),
        rise = (d / 2) * pente;
      let t =
        k == 0
          ? [
              [1, 0.86, 0.66],
              [1, 0.78, 0.62],
              [0.98, 0.93, 0.84],
              [1, 0.7, 0.52],
              [0.95, 0.88, 0.72],
            ][(R() * 5) | 0]
          : k == 1
            ? gros || u == 1 || R() < 0.35
              ? [0.86, 0.66, 0.55]
              : [1, 1, 1]
            : [1, 0.97, 0.92].map((v) => v * (0.7 + R() * 0.4));
      const et = 2.85,
        na = max(1, round_(w / 3.2)),
        nb = max(1, round_(d / 3.2)),
        u0 = ((R() * 4) | 0) / 4,
        V = (y) => (y - lo) / et / 4;
      const crepi = k == 1 ? gros || R() < 0.25 : k == 2 && R() < 0.35;
      if (crepi)
        t =
          k == 1
            ? [
                [1, 0.95, 0.86],
                [0.93, 0.8, 0.68],
                [0.96, 0.93, 0.9],
              ][(R() * 3) | 0]
            : [1, 0.96, 0.88];
      const F = crepi ? g[2] : g[0],
        To = g[1],
        M4 = [C(-w / 2, -d / 2), C(w / 2, -d / 2), C(w / 2, d / 2), C(-w / 2, d / 2)];
      const mur_ = (A, B, n) => {
        const nx = B[1] - A[1],
          nz = -(B[0] - A[0]),
          l = hypot(nx, nz) || 1;
        qd(
          F,
          [
            [A[0], y0, A[1]],
            [B[0], y0, B[1]],
            [B[0], top, B[1]],
            [A[0], top, A[1]],
          ],
          [nx / l, 0, nz / l],
          t,
          [
            [u0, V(y0)],
            [u0 + n / 4, V(y0)],
            [u0 + n / 4, V(top)],
            [u0, V(top)],
          ],
        );
      };
      mur_(M4[0], M4[1], na);
      mur_(M4[1], M4[2], nb);
      mur_(M4[2], M4[3], na);
      mur_(M4[3], M4[0], nb);
      const ra = C(-w / 2, 0),
        rb = C(w / 2, 0);
      for (const [A, B, m, s] of [
        [M4[1], M4[2], rb, 1],
        [M4[3], M4[0], ra, -1],
      ]) {
        const n = [ca * s, 0, sa * s];
        qd(
          F,
          [
            [A[0], top, A[1]],
            [B[0], top, B[1]],
            [m[0], top + rise, m[1]],
            [m[0], top + rise, m[1]],
          ],
          n,
          t,
          [
            [u0, V(top)],
            [u0 + nb / 4, V(top)],
            [u0 + nb / 8, V(top + rise)],
            [u0 + nb / 8, V(top + rise)],
          ],
        );
      }
      const tc =
          k == 0
            ? [1, 1, 1].map((v) => v * (0.85 + R() * 0.3))
            : k == 1
              ? [0.9, 0.92, 1].map((v) => v * (1.1 + R() * 0.6))
              : [
                  [0.85, 0.62, 0.45],
                  [0.75, 0.72, 0.7],
                  [0.62, 0.45, 0.36],
                ][(R() * 3) | 0],
        E1 = C(-w / 2 - ov, -d / 2 - ov),
        E2 = C(w / 2 + ov, -d / 2 - ov),
        E3 = C(w / 2 + ov, d / 2 + ov),
        E4 = C(-w / 2 - ov, d / 2 + ov),
        r1 = C(-w / 2 - ov, 0),
        r2 = C(w / 2 + ov, 0),
        ye = top - ov * pente,
        yr = top + rise,
        L = hypot(d / 2 + ov, yr - ye) / 2.4,
        Wt = (w + 2 * ov) / 2.4;
      for (const [A, B, s] of [
        [E1, E2, -1],
        [E3, E4, 1],
      ]) {
        const nl = hypot(1, pente),
          n = [(-sa * s * pente) / nl, 1 / nl, (ca * s * pente) / nl],
          e = 0.16;
        const P = [
          [A[0], ye, A[1]],
          [B[0], ye, B[1]],
          s < 0 ? [r2[0], yr, r2[1]] : [r1[0], yr, r1[1]],
          s < 0 ? [r1[0], yr, r1[1]] : [r2[0], yr, r2[1]],
        ];
        qd(
          To,
          P.map((p) => [p[0], p[1] + e, p[2]]),
          n,
          tc,
          [
            [0, 0],
            [Wt, 0],
            [Wt, L],
            [0, L],
          ],
        );
        qd(
          To,
          P,
          n.map((v) => -v),
          tc.map((v) => v * 0.35),
          [
            [0, 0],
            [Wt, 0],
            [Wt, L],
            [0, L],
          ],
        );
        qd(
          To,
          [P[0], P[1], [P[1][0], ye + e, P[1][2]], [P[0][0], ye + e, P[0][2]]],
          [sa * -s, 0, ca * s],
          tc.map((v) => v * 0.5),
          [
            [0, 0],
            [Wt, 0],
            [Wt, 0.06],
            [0, 0.06],
          ],
        );
      }
      if (!gros && R() < 0.75) {
        const c = C(w * (0.18 + R() * 0.2) * (R() < 0.5 ? -1 : 1), d * 0.12),
          s = 0.42,
          y = yr - rise * 0.35;
        for (let q_ = 0; q_ < 4; q_++) {
          const a1 = (q_ * PI) / 2 + a + PI / 4,
            a2 = a1 + PI / 2;
          qd(
            F,
            [
              [c[0] + cos(a1) * s, y, c[1] + sin(a1) * s],
              [c[0] + cos(a2) * s, y, c[1] + sin(a2) * s],
              [c[0] + cos(a2) * s, yr + 0.9, c[1] + sin(a2) * s],
              [c[0] + cos(a1) * s, yr + 0.9, c[1] + sin(a1) * s],
            ],
            [cos((a1 + a2) / 2), 0, sin((a1 + a2) / 2)],
            [0.62, 0.42, 0.34],
            [
              [0.02, 0.02],
              [0.03, 0.02],
              [0.03, 0.03],
              [0.02, 0.03],
            ],
          );
        }
      }
      if (u == 2) {
        const c = C(-w / 2 - 2.2, 0),
          s = 3.3,
          yt = top + 13;
        for (let q_ = 0; q_ < 4; q_++) {
          const a1 = (q_ * PI) / 2 + a + PI / 4,
            a2 = a1 + PI / 2,
            n = [cos((a1 + a2) / 2), 0, sin((a1 + a2) / 2)];
          const A = [c[0] + cos(a1) * s, c[1] + sin(a1) * s],
            B = [c[0] + cos(a2) * s, c[1] + sin(a2) * s];
          qd(
            F,
            [
              [A[0], y0, A[1]],
              [B[0], y0, B[1]],
              [B[0], yt, B[1]],
              [A[0], yt, A[1]],
            ],
            n,
            [0.8, 0.77, 0.7],
            [
              [0.02, 0.9],
              [0.06, 0.9],
              [0.06, 0.96],
              [0.02, 0.96],
            ],
          );
          qd(
            To,
            [
              [A[0] * 1.0, yt, A[1]],
              [B[0], yt, B[1]],
              [c[0], yt + 14, c[1]],
              [c[0], yt + 14, c[1]],
            ],
            [n[0] * 0.95, 0.3, n[2] * 0.95],
            [0.8, 0.84, 0.95],
            [
              [0, 0],
              [1.5, 0],
              [0.75, 5],
              [0.75, 5],
            ],
          );
        }
      }
      if (b[i] !== undefined && hypot(0, 0) == 0) {
        const kz = floor(-z / 24);
        (OBST.get(kz) || OBST.set(kz, []).get(kz)).push([x, z, min(w, d) * 0.55, lo, 'mas']);
      }
    }
    for (const [q, [F, To, Cr]] of by)
      for (const [g, m] of [
        [F, mf[k]],
        [To, mt[k]],
        [Cr, mf[0]],
      ]) {
        if (!g.i.length) continue;
        const o = new THREE.Mesh(geo(g.p, g.n, g.i, { color: [g.c, 3], uv: [g.u, 2] }), m);
        o.castShadow = o.receiveShadow = true;
        marque(addChunk(o, q * 220 - 40, q * 220 + 260, -80, 5000), k);
      }
    await pause_();
  }
}
const mk_ = () => ({ p: [], n: [], c: [], u: [], i: [] }),
  qd = (g, P, n, c, u) => {
    const o = g.p.length / 3;
    for (let i = 0; i < 4; i++) {
      g.p.push(...P[i]);
      g.n.push(...n);
      g.c.push(...c);
      g.u.push(...u[i]);
    }
    g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };

// Planting: each tree stands where the laser scan (or the satellite photo) saw one
function placeMonde() {
  const R = rng(991),
    P = {};
  const add = (n, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, t = [1, 1, 1], pi = 0, k) =>
      (P[n] ??= []).push([x, y, z, ry, sx, sy, sz, t, pi, k]),
    v = (a, b) => {
      const k = a + R() * (b - a);
      return [k * (0.92 + R() * 0.16), k, k * (0.92 + R() * 0.16)];
    };
  for (let k = 0; k < NS; k++) {
    const r = RM[k],
      L = LIEUX[k];
    for (let j = 1; j < r.H - 1; j++)
      for (let i = 1; i < r.W - 1; i++) {
        const c = r.C[j * r.W + i] / 5;
        if (!c) continue;
        const z = ZK[k] - r.f0 - j * r.pas - (R() - 0.5) * 4.6,
          x = XK[k] + r.u0 + i * r.pas + (R() - 0.5) * 4.6,
          a = abs(x - r.axe(z));
        if (R() > (a < 130 ? L.den : 1) * (a < 45 ? 0.42 : a < 130 ? 0.26 : a < 420 ? 0.085 : a < 900 ? 0.035 : 0.014))
          continue;
        const g = groundM(x, z, k);
        if (abs(g.d) < 12.4 || g.y < 0.5) continue;
        const f = a > 78 ? '~' : '';
        let n,
          h = c,
          t = v(0.8, 1.2);
        if (k == 0) {
          if (c < 3.4) {
            if (f && R() < 0.6) continue;
            n = 'buisson';
            h = c * 0.75;
            t = v(0.6, 1.0);
          } else n = R() < 0.86 ? 'pin' : R() < 0.5 ? 'olive' : 'cypres';
        } else if (k == 1) {
          n = c < 3 ? 'buisson' : R() < 0.72 ? 'hetre' : 'hetre2';
        } else if (k == 2) {
          n = c < 3 ? 'buisson' : g.y > 90 || R() < 0.72 ? 'epicea' : 'hetre';
        } else {
          n = R() < 0.93 ? 'epicea' : 'dore';
          h = c * (0.8 + R() * 0.5);
        }
        if (n == 'buisson' && f) continue;
        const e_ = r.W,
          o_ = j * e_ + i,
          pe = hypot(r.Z[o_ + 1] - r.Z[o_ - 1], r.Z[o_ + e_] - r.Z[o_ - e_]) / 100;
        if (pe > (k > 1 ? 1.35 : 0.95)) continue;
        const H = SPEC[n].h,
          s = clamp(h / H, 0.25, 2.4) * (f ? 1.12 : 1);
        add(n + f, x, g.y - 0.15, z, R() * 6.3, s, s * (0.92 + R() * 0.16), s, t, 0, k);
      }
    for (let s = k * SL - (k ? -TUN - 8 : OFF - 20); s < (k + 1) * SL + (k < NS - 1 ? -TUN - 8 : 900); s += 4) {
      const at = (n, d, sc, t, dy) => {
        const p = path(s + R() * 4, d),
          g = groundM(p.x, p.z);
        if (abs(g.d) < 11.2 || g.y < 0.5) return;
        add(n, p.x, g.y + dy, p.z, R() * 6.3, sc, sc, sc, t, 0, k);
      };
      for (let i = 0; i < 24; i++)
        at(
          'herbe',
          (R() < 0.5 ? -1 : 1) * (11.3 + R() * R() * 13),
          0.7 + R() * (k == 1 ? 0.5 : 0.8),
          L.herbe.map((q) => q * (0.85 + R() * 0.3)),
          -0.04,
        );
      if (R() < (k == 0 ? 0.55 : k == 1 ? 0.05 : 0.3))
        at(
          'rocher' + ((R() * 2) | 0),
          (R() < 0.5 ? -1 : 1) * (12.6 + R() * R() * 70),
          0.2 + R() * R() * (k == 0 ? 2.4 : 1.6),
          L.roche,
          -0.2,
        );
      if (k != 1 && R() < 0.4)
        at('buisson', (R() < 0.5 ? -1 : 1) * (12.5 + R() * 24), 0.4 + R() * 0.7, v(0.7, 1.1), -0.1);
    }
    // boats
    if (k < 2)
      for (let i = 0; i < 26; i++) {
        const p = path(k * SL + 200 + R() * 2900, -(200 + R() * 1100));
        if (altK(k, p.x, p.z) < -5) add('voilier', p.x, 0, p.z, R() * 6.3, 1 + R() * 0.6, 1, 1, [1, 1, 1], 0, k);
      }
  }
  // log cabins by the lake
  {
    let n = 0;
    for (let s = SL * 3 + 300; s < TOTAL - 150 && n < 11; s += 90 + R() * 170) {
      const q = R() < 0.6 ? 1 : -1,
        d = q * (24 + R() * 22),
        p = path(s, d),
        g = groundM(p.x, p.z);
      if (g.y < 1.6 || abs(groundM(path(s, d + q * 6).x, path(s, d + q * 6).z).y - g.y) > 3) continue;
      add('cabane', p.x, g.y - 0.2, p.z, path(s).h + (q > 0 ? -1.57 : 1.57), 1, 1, 1, [1, 1, 1], 0, 3);
      n++;
    }
  }
  {
    const p = path(SL * 3 + 260, -10.6);
    for (let i = 0; i < 2; i++) {
      const q = path(SL * 3 + 200, i ? 11 : -11);
      add('drapeau', q.x, q.y - 0.3, q.z, q.h, 1, 1, 1, [1, 1, 1], 0, 3);
    }
  }
  for (let s = 100; s < TOTAL; s += 22) {
    const p = path(s + 20);
    if (abs(p.k) > 0.0031 && DETUN(s) > TUN + 12) {
      const q = p.k > 0 ? 1 : -1,
        a = path(s, -q * 9.95);
      add('chevron', a.x, a.y, a.z, a.h, q, 1, 1);
    }
  }
  for (let s = SL * 2; s < TOTAL + 900; s += 4)
    for (const q of [0, PI]) {
      const p = path(s);
      add('poteau', p.x, p.y, p.z, p.h + q);
    }
  for (let k = 0; k < NS; k++) {
    const l = LIMITE[k];
    for (const d of [k ? 170 : 120, 800, 2100]) {
      const p = path(k * SL + d, 8.75);
      add('limite' + l, p.x, p.y, p.z, p.h);
    }
    for (const d of [1050, 2350]) {
      const p = path(k * SL + d, 8.85);
      add('radar', p.x, p.y, p.z, p.h);
    }
  }
  for (let k = 0; k <= NS; k++) {
    const p = path(k == 0 ? 14 : k == NS ? TOTAL : k * SL + TUN + 60);
    add('porte' + k, p.x, p.y, p.z, p.h);
  }
  return { P, lamps: [] };
}
function propsMonde(mk) {
  mk('cabane', (M) => {
    const b = [0.34, 0.19, 0.095],
      c = [0.26, 0.14, 0.07],
      W = 7,
      D = 5.4;
    for (let j = 0; j < 8; j++) {
      const y = 0.25 + j * 0.36;
      for (const z of [-D / 2, D / 2])
        M.tube([-W / 2 - 0.35, y, z], [W / 2 + 0.35, y, z], 0.19, 0.19, j % 2 ? b : c, 0, 8, true);
      for (const x of [-W / 2, W / 2])
        M.tube([x, y + 0.18, -D / 2 - 0.35], [x, y + 0.18, D / 2 + 0.35], 0.19, 0.19, j % 2 ? c : b, 0, 8, true);
    }
    M.box(0, -1.2, 0, W - 0.1, 1.35, D - 0.1, [0.35, 0.34, 0.33]);
    M.box(0, 0.1, 0, W - 0.2, 2.9, D - 0.2, [0.12, 0.07, 0.04]);
    const r = 2.3,
      e = 0.8,
      t = [0.42, 0.1, 0.07];
    for (const s of [-1, 1]) {
      const n = norm([0, D / 2 + e, s * r]);
      M.quad(
        [
          [-W / 2 - e, 2.95 - 0.3, s * (D / 2 + e)],
          [W / 2 + e, 2.95 - 0.3, s * (D / 2 + e)],
          [W / 2 + e, 3 + r, 0],
          [-W / 2 - e, 3 + r, 0],
        ],
        t,
        8,
        undefined,
        n,
      );
      const q = M.n;
      for (const v of [
        [s * (W / 2), 3, -D / 2],
        [s * (W / 2), 3, D / 2],
        [s * (W / 2), 2.9 + r, 0],
      ])
        M.p(v, [s, 0, 0], b);
      M.tri(q, q + 1, q + 2);
    }
    M.box(0, 0.35, D / 2 + 0.12, 1, 2.05, 0.12, [0.2, 0.1, 0.05]);
    for (const x of [-2.2, 2.2]) {
      M.box(x, 1.1, D / 2 + 0.14, 1.15, 1, 0.1, [0.75, 0.72, 0.65]);
      M.box(x, 1.18, D / 2 + 0.17, 0.95, 0.84, 0.1, [2.2, 1.3, 0.55], 4);
    }
    M.box(0, -0.1, D / 2 + 1.2, W, 0.16, 2.2, [0.38, 0.24, 0.14]);
    for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) M.tube([x, -0.6, D / 2 + 2.2], [x, 2.9, D / 2 + 2.2], 0.11, 0.11, c);
    M.tube([-W / 2 - 0.6, 2.8, D / 2 + 2.2], [W / 2 + 0.6, 2.8, D / 2 + 2.2], 0.12, 0.12, c);
    M.quad(
      [
        [-W / 2 - 0.7, 2.72, D / 2 + 2.6],
        [W / 2 + 0.7, 2.72, D / 2 + 2.6],
        [W / 2 + 0.7, 3.35, D / 2 - 0.1],
        [-W / 2 - 0.7, 3.35, D / 2 - 0.1],
      ],
      t,
      8,
      undefined,
      norm([0, 1, 0.25]),
    );
    M.box(2.1, 2.4, -0.9, 0.9, 3.6, 0.9, [0.4, 0.38, 0.36]);
    for (let k = 0; k < 5; k++)
      for (let j = 0; j < 4 - k * 0.6; j++)
        M.tube(
          [-W / 2 - 1.6 + j * 0.27, 0.1 + k * 0.24, -1.2],
          [-W / 2 - 1.6 + j * 0.27, 0.1 + k * 0.24, -0.2],
          0.12,
          0.12,
          [0.55, 0.38, 0.22],
          0,
          7,
          true,
        );
  });
  mk('drapeau', (M) => {
    M.tube([0, -1, 0], [0, 9, 0], 0.07, 0.045, [0.8, 0.8, 0.82], 8, 10);
    const ro = [0.62, 0.02, 0.03],
      bl = [0.86, 0.86, 0.86],
      Z = (x) => (0.16 * sin(x * 2.4) * x) / 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 3.2,
        b = ((i + 1) / 12) * 3.2;
      M.quad(
        [
          [a, 7.2, Z(a)],
          [b, 7.2, Z(b)],
          [b, 8.8, Z(b)],
          [a, 8.8, Z(a)],
        ],
        i < 3 || i > 8 ? ro : bl,
      );
    }
    const f = [
        [0, -0.62],
        [0.05, -0.28],
        [0.36, -0.33],
        [0.3, -0.2],
        [0.6, 0.06],
        [0.5, 0.11],
        [0.56, 0.32],
        [0.34, 0.28],
        [0.3, 0.36],
        [0.12, 0.16],
        [0.19, 0.52],
        [0.09, 0.46],
        [0, 0.66],
      ],
      P = [
        ...f,
        ...f
          .slice(1, -1)
          .reverse()
          .map(([x, y]) => [-x, y]),
      ];
    for (const s of [-1, 1]) {
      const c = M.p([1.6, 8, Z(1.6) + s * 0.035], [0, 0, s], ro);
      let l = -1,
        p0 = -1;
      for (const [x, y] of P) {
        const X = 1.6 + x * 0.92,
          e = M.p([X, 8 + y * 0.92, Z(X) + s * 0.035], [0, 0, s], ro);
        if (l >= 0) M.tri(c, l, e);
        else p0 = e;
        l = e;
      }
      M.tri(c, l, p0);
    }
  });
}

// Étretat: the great arch and the needle, at their real location
function etretat() {
  const r = RM[1],
    A = (r.cap * PI) / 180;
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), {
    key: 'craie',
    map: '{float y=vWP.y;float n=fb2(vWP.xz*.35+y*.12);float st=smoothstep(.55,.9,ns(vec2(y*1.35+n*1.4,3.)))*.5+.35*smoothstep(.86,.98,sin(y*2.6+n*3.));diffuseColor.rgb*=vec3(.80,.77,.69)*(.72+.5*fb2(vec2(vWP.x+vWP.z,y*.6)*.45))*(1.-.42*st);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.21,.13),smoothstep(5.,1.,y+2.*n)*.8);}',
  });
  const g = [],
    ajoute = (geoms) => {
      for (const q of geoms) {
        const m = new THREE.Mesh(q, mat);
        m.castShadow = m.receiveShadow = true;
        marque(addChunk(m, -1e6, 1e6, -1e9, 1e9), 1);
      }
    };
  for (const e of TEX.monde.meta.etretat || []) {
    const x = XK[1] + e[0],
      z = ZK[1] - e[1];
    if (e[3] == 'aiguille') {
      const S = 48,
        V = 60,
        p = [],
        c = [],
        ix = [];
      for (let j = 0; j <= V; j++)
        for (let i = 0; i <= S; i++) {
          const t = j / V,
            a = (i / S) * 2 * PI,
            cx = cos(a),
            sz = sin(a),
            ro =
              (e[4] * (1 - t) ** 0.72 * (0.62 + 0.38 * (1 - t)) + 0.5 * (1 - t)) *
                (1 + 0.3 * (fb(cx * 1.6 + 7 + t * 2, sz * 1.6 + t * 5) - 0.5) * 2) +
              0.5 * sin(t * 70) * (1 - t);
          p.push(x + cx * ro, -6 + t * (e[2] + 6), z + sz * ro);
          c.push(1, 1, 1);
          if (j < V && i < S) {
            const o = j * (S + 1) + i;
            ix.push(o, o + S + 1, o + 1, o + 1, o + S + 1, o + S + 2);
          }
        }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      q.setIndex(ix);
      q.computeVertexNormals();
      ajoute([q]);
    } else {
      // arch: a pierced slab of cliff, from the coast out to sea
      const [bx, bz] = [XK[1] + e[4], ZK[1] - e[5]],
        D = [x - bx, z - bz],
        L = hypot(...D),
        d = [D[0] / L, D[1] / L],
        n = [-d[1], d[0]],
        NS2 = 70,
        NY = 26,
        p = [],
        c = [],
        ix = [],
        haut = (t) => e[2] * (1 - 0.18 * t - 0.25 * sm(0.8, 1, t)),
        trou = (t) => {
          const q = (t - 0.6) / 0.24;
          return abs(q) < 1 ? e[2] * 0.6 * sqrt(1 - q * q) : -9;
        };
      for (const s of [-1, 1])
        for (let j = 0; j <= NY; j++)
          for (let i = 0; i <= NS2; i++) {
            const t = i / NS2,
              lo = trou(t),
              y = mix(max(-6, lo), haut(t), j / NY),
              ep = (11 - 5 * t) * (1 + 0.5 * (1 - y / e[2])) * (0.75 + 0.6 * fb(t * 9 + s * 3, y * 0.13)),
              o = [bx + d[0] * t * L + n[0] * s * ep, bz + d[1] * t * L + n[1] * s * ep];
            p.push(o[0], y, o[1]);
            c.push(1, 1, 1);
          }
      const W = NS2 + 1,
        Q = W * (NY + 1);
      for (let s = 0; s < 2; s++)
        for (let j = 0; j < NY; j++)
          for (let i = 0; i < NS2; i++) {
            const o = s * Q + j * W + i;
            s ? ix.push(o, o + 1, o + W + 1, o, o + W + 1, o + W) : ix.push(o, o + W + 1, o + 1, o, o + W, o + W + 1);
          }
      for (const j of [0, NY])
        for (let i = 0; i < NS2; i++) {
          const o = j * W + i;
          ix.push(o, o + 1, Q + o + 1, o, Q + o + 1, Q + o);
        }
      for (let j = 0; j < NY; j++) {
        const o = j * W + NS2;
        ix.push(o, o + W, Q + o + W, o, Q + o + W, Q + o);
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      q.setIndex(ix);
      q.computeVertexNormals();
      ajoute([q]);
    }
  }
}
function vueMonde(pc, s) {
  if (!MONDE) return;
  let k = 0;
  while (k < NS - 1 && pc > -ZK[k + 1]) k++;
  regCour = k;
  sea.visible = k != 2;
  if (sea.visible) {
    sea.material.color.setHex(LIEUX[k].mer);
    TURQ.uTur.value.w = k == 3 ? 0.62 : k == 0 ? 0.16 : 0;
  }
  const t = sm(TUN + 6, TUN - 34, DETUN(s));
  if (t > 0) {
    scene.environmentIntensity *= mix(1, 0.36, t);
    expo.uniforms.get('ex').value *= mix(1, 1.5, t);
    if (t > 0.4) rainM.visible = snowM.visible = veil.visible = false;
  }
}
