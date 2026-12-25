// ---------- Driver and passenger of the convertible ----------
// Bodies and skins: MakeHuman (CC0), prepared by tools/build-people.mjs. Hair is simulated strand by strand.
const PASS = { pers: {}, g: null },
  COUL_CHEVEUX = [0.37, 0.185, 0.085];
function imagePass(n, lin_) {
  const t = new THREE.Texture(),
    i = new Image();
  i.onload = () => {
    t.needsUpdate = true;
  };
  i.src = TEX.pass.img[n];
  t.image = i;
  if (!lin_) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = true;
  PASS.att.push(i.decode().catch(() => {}));
  return t;
}
const BOUGE = {
  vp: `attribute vec2 aW;uniform vec3 uTe,uTo,uCo,uBa;mat3 rP(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x)*mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);}`,
  vn: 'objectNormal=rP(uTo*aW.y)*(rP(uTe*aW.x)*objectNormal);',
  vb: 'transformed=uCo+rP(uTe*aW.x)*(transformed-uCo);transformed=uBa+rP(uTo*aW.y)*(transformed-uBa);',
};
// Strand texture: thin fibres, lighter in the middle, tapered at the tips
function textureMeche() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const x = c.getContext('2d');
  let g = 11;
  const R = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 230; i++) {
    const u = R(),
      a = 128 + (u * 2 - 1) * 112 * (0.55 + 0.45 * R()),
      l = 512 * (0.62 + 0.38 * R()),
      k = 0.55 + R() * 0.75,
      w = 0.8 + R() * 2.2,
      d = (R() - 0.5) * 26;
    x.strokeStyle = `rgba(${(255 * min(1, k)) | 0},${(250 * min(1, k)) | 0},${(240 * min(1, k)) | 0},${0.75 + R() * 0.25})`;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(a, 0);
    x.bezierCurveTo(a + d * 0.3, l * 0.35, a - d * 0.4, l * 0.7, 128 + (a - 128) * (1 - 0.35 * (l / 512)) + d, l);
    x.stroke();
  }
  const d = document.createElement('canvas');
  d.width = 256;
  d.height = 512;
  const y = d.getContext('2d');
  y.fillStyle = '#000';
  y.fillRect(0, 0, 256, 512);
  y.drawImage(c, 0, 0);
  {
    const q = y.getImageData(0, 0, 256, 512),
      o = x.getImageData(0, 0, 256, 512);
    for (let i = 0; i < q.data.length; i += 4) q.data[i] = q.data[i + 1] = q.data[i + 2] = o.data[i + 3];
    y.putImageData(q, 0, 0);
  }
  const al = new THREE.CanvasTexture(d);
  al.anisotropy = 8;
  al.flipY = false;
  textureMeche.a = al;
  x.globalCompositeOperation = 'destination-over';
  x.fillStyle = '#b8b2a8';
  x.fillRect(0, 0, 256, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}
function construirePassagers(parent) {
  const Dd = TEX.pass.def,
    s = atob(TEX.pass.bin),
    b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const A = (T, [o, n]) => new T(b.buffer, o, n);
  PASS.att = [];
  const g = (PASS.g = new THREE.Group());
  parent.add(g);
  for (const k in Dd) {
    const d = Dd[k],
      r = d.rep,
      u = {
        uTe: { value: new V3() },
        uTo: { value: new V3() },
        uCo: { value: new V3(...r.cou) },
        uBa: { value: new V3(...r.bassin) },
      },
      P = (PASS.pers[k] = { u, r, k, te: [0, 0, 0], vt: [0, 0, 0], to: [0, 0], vo: [0, 0] }),
      f = k == 'conducteur';
    const M = (cls, o, p = {}) => patch(new cls(o), { key: 'pass' + (p.key || ''), u, snowK: '.10', ...BOUGE, ...p }),
      St = THREE.MeshStandardMaterial;
    const mats = {
      peau: () =>
        M(
          THREE.MeshPhysicalMaterial,
          {
            map: imagePass(k + '_peau'),
            color: 0xfff0e4,
            roughness: 0.5,
            sheen: 0.35,
            sheenRoughness: 0.55,
            sheenColor: new THREE.Color(0.55, 0.18, 0.1),
          },
          {
            key: 'peau',
            map: `#include <map_fragment>
    diffuseColor.rgb*=.94+.10*ns(vMapUv*900.);`,
            emi: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.055,.016,.008)*(1.-uNight);',
          },
        ),
      habit: () => {
        const top = f ? 'vec3(.80,.79,.76)' : 'vec3(.62,.045,.050)',
          z = f ? 'step(.60,vMapUv.y)' : 'max(step(.60,vMapUv.y),step(.725,vMapUv.x))';
        return M(
          St,
          {
            map: imagePass(k + '_habit'),
            normalMap: imagePass(k + '_habitN', 1),
            roughness: 0.9,
            side: THREE.DoubleSide,
          },
          {
            key: 'habit' + k,
            map: `#include <map_fragment>
    {float h_=${z};diffuseColor.rgb=mix(diffuseColor.rgb,${top}*(.93+.09*ns(vMapUv*700.)),h_);}`,
          },
        );
      },
      cheveux: () =>
        M(
          St,
          { map: imagePass(k + '_cheveux'), color: 0x9a8274, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.62 },
          { key: 'chev' },
        ),
      sourcils: () =>
        M(
          St,
          {
            map: imagePass(k + '_sourcils'),
            color: f ? 0x8a7a70 : 0xa08070,
            transparent: true,
            depthWrite: false,
            roughness: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          },
          { key: 'poil' },
        ),
      cils: () =>
        M(
          St,
          {
            map: imagePass(k + '_cils'),
            color: 0x201812,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            roughness: 0.8,
          },
          { key: 'poil' },
        ),
      yeux: () =>
        M(St, { map: imagePass(k + '_yeux'), alphaTest: 0.5, roughness: 0.08, envMapIntensity: 0.8 }, { key: 'oeil' }),
      calotte: () =>
        M(
          St,
          {
            color: new THREE.Color(...COUL_CHEVEUX.map((x) => x * 0.55)),
            transparent: true,
            roughness: 0.55,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            defines: { USE_UV: '' },
          },
          {
            key: 'calotte',
            map: 'float st_=ns(vec2(vLP.x*900.+vLP.y*500.,vLP.z*40.));diffuseColor.rgb*=.55+.9*st_;diffuseColor.a=smoothstep(.05,.9,vUv.x+(st_-.5)*.5);',
          },
        ),
      sangle: () =>
        M(
          St,
          { color: 0x15161a, roughness: 0.75, side: THREE.DoubleSide, defines: { USE_UV: '' } },
          { key: 'sangle', map: 'diffuseColor.rgb*=.75+.5*step(.5,fract(vUv.x*9.));' },
        ),
      verres: () =>
        M(
          THREE.MeshPhysicalMaterial,
          { color: 0x0a0b0d, roughness: 0.05, envMapIntensity: 1.8, side: THREE.DoubleSide, clearcoat: 1 },
          { key: 'verres' },
        ),
      monture: () => M(St, { color: 0x1a120d, roughness: 0.25, side: THREE.DoubleSide }, { key: 'monture' }),
    };
    for (const p of d.parts) {
      const G_ = new THREE.BufferGeometry(),
        ps = A(Int16Array, p.p),
        q = new Float32Array(ps.length);
      for (let i = 0; i < q.length; i++) q[i] = ps[i] / 16000;
      G_.setAttribute('position', new THREE.BufferAttribute(q, 3));
      G_.setAttribute(
        'normal',
        new THREE.BufferAttribute(
          Float32Array.from(A(Int8Array, p.n), (x) => x / 127),
          3,
        ),
      );
      G_.setAttribute('uv', new THREE.BufferAttribute(A(Uint16Array, p.u), 2, true));
      G_.setAttribute('aW', new THREE.BufferAttribute(A(Uint8Array, p.w), 2, true));
      G_.setIndex(new THREE.BufferAttribute(A(Uint16Array, p.i), 1));
      const m = new THREE.Mesh(G_, mats[p.mat]());
      m.name = k + '-' + p.mat;
      m.castShadow = !/cils|sourcils|sangle/.test(p.mat);
      m.receiveShadow = true;
      m.frustumCulled = false;
      if (p.mat == 'sourcils' || p.mat == 'cils') m.renderOrder = 3;
      g.add(m);
    }
    if (d.meches) P.h = chevelure(d, P, g, A);
  }
  delete TEX.pass;
}
// Hair simulation: air, gravity, corners and impacts, in the frame of the car
function chevelure(d, P, g, A) {
  const m = d.meches,
    N = m.n,
    K = m.k,
    ps = A(Int16Array, m.p),
    qs = A(Int8Array, m.q),
    R0 = Float32Array.from(ps, (x) => x / 16000),
    X = R0.slice(),
    nr = Float32Array.from(qs, (x) => x / 127),
    nv = N * K * 2,
    pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    uv = new Float32Array(nv * 2),
    col = new Float32Array(nv * 3),
    ix = [],
    L = [],
    W = [];
  let g_ = 5;
  const R = () => (g_ = (g_ * 16807) % 2147483647) / 2147483647;
  for (let s = 0; s < N; s++) {
    const w = 0.005 + R() * 0.005,
      t = 0.72 + R() * 0.62,
      ro = R();
    L.push(0.8 + R() * 0.36);
    W.push(w);
    for (let k = 0; k < K; k++)
      for (let e = 0; e < 2; e++) {
        const i = (s * K + k) * 2 + e;
        uv[i * 2] = e * 0.96 + 0.02;
        uv[i * 2 + 1] = k / (K - 1);
        const f = t * (0.72 + (0.5 * k) / K);
        col[i * 3] = COUL_CHEVEUX[0] * f * (1 + 0.12 * ro);
        col[i * 3 + 1] = COUL_CHEVEUX[1] * f * (1 + 0.05 * ro);
        col[i * 3 + 2] = COUL_CHEVEUX[2] * f;
        if (k < K - 1 && e == 0) {
          const a = i;
          ix.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
      }
  }
  const G_ = new THREE.BufferGeometry();
  G_.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  G_.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  G_.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  G_.setAttribute('color', new THREE.BufferAttribute(col, 3));
  G_.setIndex(ix);
  const mat = patch(
      new THREE.MeshStandardMaterial({
        map: textureMeche(),
        vertexColors: true,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.46,
        envMapIntensity: 0.8,
        alphaMap: textureMeche.a,
      }),
      { key: 'meche', snowK: '.10' },
    ),
    ob = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    ob(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(vNormal);',
    );
  };
  const me = new THREE.Mesh(G_, mat);
  me.name = 'chevelure';
  me.castShadow = me.receiveShadow = true;
  me.frustumCulled = false;
  g.add(me);
  // 1 strand in 10 is simulated; the others follow their three nearest guides
  const GU = [];
  for (let i = 0; i < N; i += 10) GU.push(i);
  const lien = [];
  for (let i = 0; i < N; i++) {
    const D_ = GU.map((q, j) => [
        hypot(
          R0[i * K * 3] - R0[q * K * 3],
          R0[i * K * 3 + 1] - R0[q * K * 3 + 1],
          R0[i * K * 3 + 2] - R0[q * K * 3 + 2],
        ) + (R0[i * K * 3] * R0[q * K * 3] ? abs(R0[(i * K + 5) * 3] - R0[(q * K + 5) * 3]) * 0.8 : 0),
        j,
      ])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 3),
      w = D_.map((d) => 1 / (d[0] * d[0] + 3e-5)),
      t = w[0] + w[1] + w[2];
    lien.push(D_.map((d, j) => [d[1], w[j] / t]));
  }
  const t = d.rep.tete,
    h = d.haut,
    v = d.avant,
    ct = [0, 1, 2].map((i) => (d.rep.oeilG[i] + d.rep.oeilD[i]) / 2 - v[i] * 0.09 + h[i] * 0.03),
    GX = new Float32Array(GU.length * K * 3);
  GU.forEach((q, j) => GX.set(R0.subarray(q * K * 3, (q + 1) * K * 3), j * K * 3));
  return { N, K, seg: m.seg, R0, GU, lien, X: GX, Xf: X, nr, L, W, G_, pos, nor, ct, me, t: 0 };
}
function cheveuxPas(P, dt, vit, acc, roulis) {
  const H = P.h,
    { N, K, R0, X, L, GU } = H,
    c = P.r.cou,
    b = P.r.bassin,
    a = P.u.uTe.value,
    o = P.u.uTo.value,
    E = new THREE.Matrix4(),
    Ma = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a.x, a.y, a.z, 'YXZ')),
    Mo = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.x, o.y, o.z, 'YXZ')),
    T_ = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  E.copy(T_(b[0], b[1], b[2]))
    .multiply(Mo)
    .multiply(T_(c[0] - b[0], c[1] - b[1], c[2] - b[2]))
    .multiply(Ma)
    .multiply(T_(-c[0], -c[1], -c[2]));
  const e = E.elements,
    ct = new V3(...H.ct).applyMatrix4(E),
    n = dt > 0 ? min(6, Math.ceil(dt / 0.007)) : 0,
    h = n ? min(dt, 0.036) / n : 0,
    gx = -9.81 * sin(roulis),
    gy = -9.81 * cos(roulis);
  const TE = [
      [ct.x, ct.y, ct.z, 0.083, 0.112, 0.101],
      [0.33, 1.035, 0.645, 0.14, 0.105, 0.07],
      [0.33, 0.76, 0.625, 0.235, 0.36, 0.1],
      [0.33, 0.8, 0.42, 0.185, 0.175, 0.115],
    ],
    vv = min(34, vit);
  // each segment points somewhere between "hanging" and "streaming back" depending on speed, with inertia and waves
  const D = H.D || (H.D = new Float32Array(X.length)),
    V = H.V || (H.V = new Float32Array(X.length)),
    neuf = !H.pret,
    u0 = (vv * vv) / (vv * vv + 17 * 17),
    fq = 2.2 + vv * 0.3,
    am = 0.05 + 0.36 * u0;
  H.pret = 1;
  const ex = clamp((gx + acc[0]) / 9.81, -2, 2),
    ey = clamp((gy + acc[1]) / 9.81, -2, 2) + 1,
    ez = clamp(acc[2] / 9.81, -1.6, 1.6);
  H.t += dt;
  H.ph = (H.ph || 0) + dt * fq;
  const ph = H.ph;
  for (let s = 0; s < GU.length; s++) {
    const r0 = GU[s] * K * 3,
      cx = R0[r0] - H.ct[0],
      cy = R0[r0 + 1] - H.ct[1],
      p0 = cx * 16 + cy * 9 + (s % 5) * 0.25;
    for (let k = 0; k < K; k++) {
      const i = (s * K + k) * 3,
        r = r0 + k * 3;
      if (k < 2) {
        const x = R0[r],
          y = R0[r + 1],
          z = R0[r + 2];
        X[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
        X[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        X[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        continue;
      }
      const rx = (R0[r] - R0[r - 3]) / H.seg,
        ry = (R0[r + 1] - R0[r - 2]) / H.seg,
        rz = (R0[r + 2] - R0[r - 1]) / H.seg,
        f = k / (K - 1),
        li = sm(0.08, 0.62, f),
        bl = u0 * li,
        o1 = sin(ph - k * 0.62 + p0),
        o2 = sin(ph * 1.63 - k * 0.95 + p0 * 1.7 + s),
        o3 = sin(ph * 0.41 + cx * 6);
      let dx = e[0] * rx + e[4] * ry + e[8] * rz + ex * 0.55 * li,
        dy = e[1] * rx + e[5] * ry + e[9] * rz + ey * 0.55 * li,
        dz = e[2] * rx + e[6] * ry + e[10] * rz + ez * 0.55 * li;
      const wx = cx * 2.2 + am * (0.65 * o1 + 0.35 * o2),
        wy = 0.02 + cy * 1.4 + am * (0.8 * sin(ph * 0.9 - k * 0.55 + p0 * 0.8 + 1.3) + 0.4 * o2 + 0.35 * o3);
      dx += (wx - dx) * bl;
      dy += (wy - dy) * bl;
      dz += (1 - dz) * bl;
      if (neuf) {
        D[i] = dx;
        D[i + 1] = dy;
        D[i + 2] = dz;
      } else {
        const w = 26 - 15 * f,
          k2 = w * w,
          c2 = 2 * 0.42 * w;
        for (let q = 0; q < n; q++)
          for (let c_ = 0; c_ < 3; c_++) {
            const g = c_ ? (c_ > 1 ? dz : dy) : dx;
            V[i + c_] += ((g - D[i + c_]) * k2 - V[i + c_] * c2) * h;
            D[i + c_] += V[i + c_] * h;
          }
      }
      const l = (Math.sqrt(D[i] * D[i] + D[i + 1] * D[i + 1] + D[i + 2] * D[i + 2]) || 1) / H.seg;
      let nx = X[i - 3] + D[i] / l,
        ny = X[i - 2] + D[i + 1] / l,
        nz = X[i - 1] + D[i + 2] / l;
      for (let c_ = 3; c_ >= 0; c_--) {
        const B = TE[c_],
          m_ = 0.004 + (s % 7) * 0.0012,
          px = (nx - B[0]) / (B[3] + m_),
          py = (ny - B[1]) / (B[4] + m_),
          pz = (nz - B[2]) / (B[5] + m_),
          l = px * px + py * py + pz * pz;
        if (l < 1 && l > 1e-6 && (c_ || k > 2)) {
          const u = 1 / Math.sqrt(l);
          nx = B[0] + px * u * (B[3] + m_);
          ny = B[1] + py * u * (B[4] + m_);
          nz = B[2] + pz * u * (B[5] + m_);
        }
      }
      X[i] = nx;
      X[i + 1] = ny;
      X[i + 2] = nz;
    }
  }
  // ribbons
  const { pos, nor, nr, W, Xf, lien } = H,
    ra = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  // strand/guide offsets and weights, computed once
  if (!H.O) {
    H.O = new Float32Array(N * K * 3);
    H.li = new Int32Array(N * 3);
    H.lw = new Float32Array(N * 3);
    for (let s = 0; s < N; s++)
      for (let j = 0; j < 3; j++) {
        const g = lien[s][j];
        H.li[s * 3 + j] = g[0] * K * 3;
        H.lw[s * 3 + j] = g[1];
        const o0 = GU[g[0]] * K * 3,
          q0 = s * K * 3;
        for (let k = 0; k < K; k++) {
          const se = 1 - (0.55 * k) / (K - 1);
          for (let c_ = 0; c_ < 3; c_++)
            H.O[q0 + k * 3 + c_] += g[1] * (R0[q0 + k * 3 + c_] - R0[o0 + k * 3 + c_]) * se;
        }
      }
  }
  const { O, li, lw } = H,
    e0 = e[0],
    e1 = e[1],
    e2 = e[2],
    e4 = e[4],
    e5 = e[5],
    e6 = e[6],
    e8 = e[8],
    e9 = e[9],
    e10 = e[10];
  for (let s = 0; s < N; s++) {
    const q0 = s * K * 3,
      g0 = li[s * 3],
      g1 = li[s * 3 + 1],
      g2 = li[s * 3 + 2],
      w0 = lw[s * 3],
      w1 = lw[s * 3 + 1],
      w2 = lw[s * 3 + 2];
    for (let k = 0; k < K; k++) {
      const k3 = k * 3,
        i = q0 + k3,
        f = k / (K - 1),
        ox = O[i],
        oy = O[i + 1],
        oz = O[i + 2];
      let x = w0 * X[g0 + k3] + w1 * X[g1 + k3] + w2 * X[g2 + k3] + e0 * ox + e4 * oy + e8 * oz,
        y = w0 * X[g0 + k3 + 1] + w1 * X[g1 + k3 + 1] + w2 * X[g2 + k3 + 1] + e1 * ox + e5 * oy + e9 * oz,
        z = w0 * X[g0 + k3 + 2] + w1 * X[g1 + k3 + 2] + w2 * X[g2 + k3 + 2] + e2 * ox + e6 * oy + e10 * oz;
      if (k > 3) {
        const al = 1 + (L[s] - 1) * f,
          b_ = q0 + 9;
        x = Xf[b_] + (x - Xf[b_]) * al;
        y = Xf[b_ + 1] + (y - Xf[b_ + 1]) * al;
        z = Xf[b_ + 2] + (z - Xf[b_ + 2]) * al;
        const u = sin(s * 1.7 + k * 0.55 + H.t * 2) * 0.002 * f;
        x += u;
        y += u * 0.6;
      }
      Xf[i] = x;
      Xf[i + 1] = y;
      Xf[i + 2] = z;
    }
    // smooths the curve of each strand
    for (let q = 0; q < 2; q++)
      for (let c_ = 0; c_ < 3; c_++) {
        let a = Xf[q0 + 3 + c_];
        for (let k = 2; k < K - 1; k++) {
          const i = q0 + k * 3 + c_,
            b = Xf[i];
          Xf[i] = 0.25 * a + 0.5 * b + 0.25 * Xf[i + 3];
          a = b;
        }
        const i = q0 + (K - 1) * 3 + c_;
        Xf[i] = 0.35 * Xf[i] + 0.65 * (2 * Xf[i - 3] - Xf[i - 6]);
      }
  }
  let lx = 0,
    ly = 0,
    lz = 0;
  for (let s = 0; s < N; s++)
    for (let k = 0; k < K; k++) {
      const i = (s * K + k) * 3,
        a_ = k ? i - 3 : i,
        b_ = k < K - 1 ? i + 3 : i;
      let tx = Xf[b_] - Xf[a_],
        ty = Xf[b_ + 1] - Xf[a_ + 1],
        tz = Xf[b_ + 2] - Xf[a_ + 2],
        l = ra(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      const f = k / (K - 1);
      let nx = (Xf[i] - ct.x) * 7 * f + nr[i] * (1 - f),
        ny = (Xf[i + 1] - ct.y + 0.05) * 4 * f + nr[i + 1] * (1 - f) + 0.12,
        nz = (Xf[i + 2] - ct.z) * 5 * f + nr[i + 2] * (1 - f);
      const d = nx * tx + ny * ty + nz * tz;
      nx -= d * tx;
      ny -= d * ty;
      nz -= d * tz;
      l = ra(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const w = W[s] * (k == 0 ? 0.75 : 1 - 0.7 * f * f),
        o_ = (s * K + k) * 6;
      let ux = ty * nz - tz * ny,
        uy = tz * nx - tx * nz,
        uz = tx * ny - ty * nx;
      if (k) {
        const q = lx * tx + ly * ty + lz * tz,
          a = 0.8;
        ux = ux * (1 - a) * (ux * lx + uy * ly + uz * lz < 0 ? -1 : 1) + (lx - q * tx) * a;
        uy = uy * (1 - a) + (ly - q * ty) * a;
        uz = uz * (1 - a) + (lz - q * tz) * a;
        const r = ra(ux, uy, uz) || 1;
        ux /= r;
        uy /= r;
        uz /= r;
      }
      lx = ux;
      ly = uy;
      lz = uz;
      const bx = ux * w,
        by = uy * w,
        bz = uz * w;
      pos[o_] = Xf[i] - bx;
      pos[o_ + 1] = Xf[i + 1] - by;
      pos[o_ + 2] = Xf[i + 2] - bz;
      pos[o_ + 3] = Xf[i] + bx;
      pos[o_ + 4] = Xf[i + 1] + by;
      pos[o_ + 5] = Xf[i + 2] + bz;
      for (let e_ = 0; e_ < 2; e_++) {
        const c_ = o_ + e_ * 3,
          q = ((e_ * 2 - 1) * 0.45) / W[s];
        nor[c_] = nx + bx * q;
        nor[c_ + 1] = ny + by * q;
        nor[c_ + 2] = nz + bz * q;
      }
    }
  H.G_.attributes.position.needsUpdate = H.G_.attributes.normal.needsUpdate = true;
}
// Body motion: the head follows the road, the accelerations and the impacts
let passV = [0, 0, 0];
function passagersVue(dt) {
  if (!PASS.g || auto_ != 'tramontane') return;
  const d = min(dt, 0.05) * (mode == 'pause' ? 0 : 1),
    h = max(d, 1e-4),
    al = d ? clamp((G.vl != null && (G.v - passV[0]) / h) || 0, -90, 90) : 0,
    at = clamp(G.ay || 0, -14, 14),
    ch = d ? clamp((G.y || 0) > 0 ? -6 : 0, -20, 20) : 0;
  passV[0] = G.v;
  PASS.al = damp(PASS.al || 0, al, 18, d);
  const A_ = PASS.al;
  for (const k in PASS.pers) {
    const P = PASS.pers[k],
      f = k == 'conducteur',
      re = (i, v, c, K_, D_) => {
        const n = max(1, Math.ceil(d / 0.012));
        for (let q = 0; q < n; q++) {
          v[i] += (((c - v === 0 ? 0 : (c - (v === P.vt ? P.te : P.to)[i]) * K_) - v[i] * D_) * d) / n;
          const r = v === P.vt ? P.te : P.to;
          r[i] = clamp(r[i] + (v[i] * d) / n, -0.62, 0.62);
        }
      };
    const reg = f ? -(G.st || 0) * 0.3 : 0.1 * sin(T * 0.31) + 0.16 * sm(0.35, 0.8, sin(T * 0.23)) - (G.st || 0) * 0.12;
    re(0, P.vt, clamp(-A_ * 0.012, -0.5, 0.55) + (f ? 0 : 0.02 * sin(T * 0.7)), 90, 11);
    re(1, P.vt, reg, 26, 9);
    re(2, P.vt, clamp(-at * 0.017, -0.3, 0.3) + (G.rl ? clamp(G.rl * 0.1, -0.3, 0.3) : 0), 70, 10);
    re(0, P.vo, clamp(-A_ * 0.0045, -0.1, 0.3), 70, 12);
    re(1, P.vo, clamp(-at * 0.0065, -0.12, 0.12), 60, 12);
    P.u.uTe.value.set(P.te[0], P.te[1], P.te[2]);
    P.u.uTo.value.set(P.to[0], 0, P.to[1]);
    if (P.h)
      cheveuxPas(
        P,
        d,
        abs(G.v) + max(0, Wx.gust - 0.3) * 6,
        [clamp(-at, -14, 14), ch, clamp(A_, -50, 50)],
        G.roll - G.rl,
      );
  }
}
