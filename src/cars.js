// ---------- Original cars ----------
const bodyRing = ([z, w, t, b]) => [
  [0, t + 0.02],
  [w * 0.55, t + 0.012],
  [w * 0.84, t - 0.02],
  [w * 0.965, t - 0.08],
  [w, mix(t, b, 0.36)],
  [w * 0.985, mix(t, b, 0.62)],
  [w * 0.93, b + 0.05],
  [w * 0.8, b],
];
const topRing = ([z, w, t, b]) => [
  [0, t + 0.015],
  [w * 0.5, t + 0.008],
  [w * 0.76, t - 0.035],
  [w * 0.88, t - 0.1],
  [mix(w * 0.88, w * 1.16, 0.55), mix(t - 0.1, b, 0.55)],
  [w * 1.18, b],
];
const thinRing = ([z, w, t, b]) => [
  [0, t],
  [w * 0.5, t - 0.002],
  [w * 0.9, t - 0.006],
  [w * 0.97, t - 0.012],
  [w, (t + b) / 2],
  [w * 0.97, b + 0.002],
  [w * 0.9, b],
  [w * 0.8, b],
];
const wingRing = (st) => {
  const z = abs(st[0]),
    e = 0.125 * exp(-(((z - 1.3) / 0.44) ** 2)),
    r = bodyRing(st);
  [0.0, 0.02, 1, 0.92, 0.25, 0, 0, 0].forEach((k, i) => (r[i][1] += e * k));
  return r;
};
function wheel(style) {
  const M = new Mesh(),
    r = 0.35;
  M.lathe(
    0,
    0,
    0,
    [
      [-0.115, 0.25],
      [-0.128, 0.29],
      [-0.122, 0.33],
      [-0.1, 0.348],
      [0, 0.351],
      [0.1, 0.348],
      [0.122, 0.33],
      [0.128, 0.29],
      [0.115, 0.25],
    ],
    [0.035, 0.035, 0.037],
    0,
    44,
  );
  for (const s of [-1, 1]) {
    M.lathe(
      0,
      0,
      0,
      [
        [s * 0.112, 0.256],
        [s * 0.118, 0.25],
        [s * 0.1, 0.238],
        [s * 0.02, 0.232],
      ],
      [0.62, 0.62, 0.64],
      8,
      40,
    );
    M.lathe(
      0,
      0,
      0,
      [
        [s * 0.03, 0.0],
        [s * 0.03, 0.175],
        [s * 0.018, 0.178],
      ],
      [0.3, 0.29, 0.28],
      8,
      30,
    );
    const n = style ? 5 : 10;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * PI,
        A = (q, o) => [s * (0.1 + 0.012 * (1 - q)), cos(a + o) * q * 0.243, sin(a + o) * q * 0.243];
      if (style) {
        for (const e of [-0.2, 0.2]) M.tube(A(0.2, e * 0.6), A(1, e), 0.03, 0.022, [0.12, 0.13, 0.14], 8, 6);
        M.quad([A(0.35, -0.12), A(0.35, 0.12), A(0.98, 0.17), A(0.98, -0.17)], [0.55, 0.57, 0.6], 8);
      } else M.tube(A(0.18, 0), A(1, 0.1), 0.02, 0.014, [0.72, 0.7, 0.66], 8, 6);
    }
    M.lathe(
      0,
      0,
      0,
      [
        [s * 0.095, 0.06],
        [s * 0.118, 0.052],
        [s * 0.121, 0.0],
      ],
      [0.5, 0.5, 0.52],
      8,
      18,
    );
  }
  return M;
}
const arches = (M, w, wb, r, t, c) => {
  for (const s of [-1, 1]) for (const z of [-wb, wb]) M.arc(s * w(z), 0.35, z, r, t, c, 0, -0.12, PI + 0.12);
};
// Tramontane: open roadster, wide and low
function tramontane() {
  const M = new Mesh(),
    P = [1, 1, 1],
    K = [0.02, 0.021, 0.023],
    LE = [0.23, 0.12, 0.06];
  const st = [
    [-2.17, 0.52, 0.52, 0.27],
    [-2.1, 0.74, 0.56, 0.21],
    [-1.92, 0.88, 0.625, 0.17],
    [-1.55, 0.955, 0.7, 0.155],
    [-1.1, 0.955, 0.745, 0.15],
    [-0.6, 0.93, 0.785, 0.15],
    [0, 0.925, 0.8, 0.15],
    [0.6, 0.95, 0.83, 0.15],
    [1.05, 0.985, 0.875, 0.155],
    [1.5, 0.995, 0.9, 0.17],
    [1.88, 0.95, 0.885, 0.22],
    [2.08, 0.86, 0.85, 0.25],
    [2.14, 0.74, 0.8, 0.29],
  ];
  M.loft(st, wingRing, (i, j) => (j >= 6 ? [K, 0] : [P, 2]), 6, 4);
  // cockpit
  M.box(0, 0.28, 0.18, 1.22, 0.06, 1.35, [0.03, 0.03, 0.032]);
  for (const s of [-1, 1]) {
    M.box(s * 0.62, 0.3, 0.18, 0.05, 0.46, 1.35, LE, 15);
    M.box(s * 0.33, 0.34, 0.16, 0.46, 0.08, 0.56, LE, 15);
    M.ball(s * 0.33, 0.74, 0.61, 0.225, 0.33, 0.085, LE, 15, 0, 0, 28, 18);
    M.ball(s * 0.33, 1.035, 0.645, 0.115, 0.08, 0.045, LE, 15, 0, 0, 24, 14);
    M.ball(s * 0.33, 0.845, 1.1, 0.2, 0.095, 0.5, P, 2, 0, 0, 32, 18);
    M.arc(s * 0.33, 0, 0, 0, 0, K, 8, 0, 0, 1);
    M.tuyau(
      Array.from({ length: 25 }, (_, k) => {
        const a = (k / 24) * PI;
        return [s * 0.33 + cos(a) * 0.175, 0.8 + sin(a) * 0.215, 0.76];
      }),
      0.022,
      [0.75, 0.75, 0.77],
      8,
      14,
    );
  }
  M.box(0, 0.34, 0.25, 0.18, 0.24, 1.0, [0.05, 0.05, 0.055]);
  M.loft(
    [
      [-0.62, 0.6, 0.82, 0.55],
      [-0.46, 0.61, 0.83, 0.52],
      [-0.34, 0.6, 0.76, 0.5],
    ],
    bodyRing,
    () => [[0.035, 0.035, 0.038], 15],
  );
  M.ball(-0.33, 0.8, -0.36, 0.17, 0.06, 0.05, K);
  // steering wheel
  {
    M.tuyau(
      Array.from({ length: 40 }, (_, k) => {
        const a = (k / 40) * 2 * PI;
        return [-0.33 + cos(a) * 0.17, 0.79 + sin(a) * 0.16, -0.05 + sin(a) * 0.055];
      }),
      0.0145,
      K,
      15,
      10,
      1,
    );
    M.tube([-0.33, 0.79, -0.05], [-0.33, 0.74, -0.4], 0.028, 0.034, K);
    M.ball(-0.33, 0.79, -0.052, 0.058, 0.056, 0.022, K, 15);
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [0, -1],
    ])
      M.tube(
        [-0.33, 0.79, -0.05],
        [-0.33 + x * 0.165, 0.79 + y * 0.155, -0.05 + y * 0.05],
        0.012,
        0.01,
        [0.3, 0.3, 0.31],
        8,
        6,
      );
  }
  // curved windscreen
  {
    const n = 14,
      a = [],
      b = [];
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * 2 - 1;
      a.push([t * 0.8, 0.765 + 0.02 * (1 - t * t), -0.74 + 0.4 * t * t]);
      b.push([t * 0.665, 1.135 + 0.02 * (1 - t * t), -0.24 + 0.22 * t * t]);
    }
    for (let k = 0; k < n; k++) {
      M.quad([a[k], a[k + 1], b[k + 1], b[k]], [1, 1, 1], 5);
    }
    M.tuyau(
      [a[0], ...b, a[n]].flatMap((p, i, A) =>
        i == 0 || i == A.length - 1
          ? [p]
          : i == 1
            ? [mix3(a[0], p, 0.94), p]
            : i == A.length - 2
              ? [p, mix3(p, a[n], 0.06)]
              : [p],
      ),
      0.0175,
      K,
      8,
      12,
    );
    M.tuyau(a, 0.013, K, 0, 8);
  }
  for (const s of [-1, 1]) {
    // slim lights, air intakes, mirrors, exhausts
    for (let k = 0; k < 7; k++)
      M.box(
        s * (0.36 + k * 0.062),
        0.525 + 0.003 * k,
        -2.165 + 0.0052 * max(0, k - 2) ** 2,
        0.05,
        0.026,
        0.05,
        [9, 8.8, 8.2],
        4,
      );
    M.ball(s * 0.58, 0.38, -2.1, 0.13, 0.045, 0.07, K);
    M.ball(s * 0.945, 0.5, 0.74, 0.03, 0.055, 0.13, K);
    M.tube([s * 0.88, 0.8, -0.42], [s * 1.02, 0.92, -0.4], 0.018, 0.018, K, 0, 6);
    M.ball(s * 1.05, 0.94, -0.38, 0.085, 0.055, 0.05, P, 2, 0, 0, 24, 14);
    for (const e of [0.4, 0.53]) M.lathe(0, 0, 0, [], K);
    for (const e of [0.42, 0.56])
      M.tube([s * e, 0.255, 1.98], [s * e, 0.255, 2.165], 0.044, 0.047, [0.85, 0.82, 0.78], 8, 16);
    M.box(s * 0.945, 0.165, 0.05, 0.05, 0.05, 1.75, K);
    M.box(s * 0.62, 0.765, 0.18, 0.012, 0.012, 0.95, [0.6, 0.6, 0.6], 8);
  }
  M.ball(0, 0.375, -2.15, 0.34, 0.07, 0.05, K);
  M.box(0, 0.185, -2.02, 1.16, 0.022, 0.18, K);
  {
    let q = null;
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * 2 - 1,
        p = [t * 0.8, 0.725 - 0.02 * t * t, 2.158 - 0.055 * t * t * t * t];
      if (q) M.tube(q, p, 0.017, 0.017, [5, 0.1, 0.06], 14, 6);
      q = p;
    }
  }
  M.ball(0, 0.54, 2.125, 0.62, 0.1, 0.045, K);
  M.box(0, 0.485, 2.172, 0.44, 0.11, 0.012, [0.8, 0.77, 0.68]);
  M.box(0, 0.17, 1.99, 1.34, 0.14, 0.28, K);
  for (let k = -3; k <= 3; k++) M.box(k * 0.17, 0.155, 2.06, 0.014, 0.12, 0.18, K);
  M.loft(
    [
      [1.66, 0.8, 0.905, 0.88],
      [1.92, 0.8, 0.925, 0.89],
      [2.13, 0.77, 0.965, 0.935],
    ],
    thinRing,
    () => [P, 2],
  );
  arches(M, (z) => (z < 0 ? 0.945 : 0.985), 1.3, 0.392, 0.014, K);
  M.wb = [1.3, 0.35, 0.388];
  M.tub = 1;
  return M;
}
// Embrun: compact electric SUV
function embrun() {
  const M = new Mesh(),
    P = [1, 1, 1],
    K = [0.022, 0.023, 0.025],
    S = [0.55, 0.57, 0.6];
  const st = [
    [-2.22, 0.46, 0.74, 0.42],
    [-2.18, 0.68, 0.83, 0.33],
    [-2.08, 0.83, 0.905, 0.27],
    [-1.85, 0.9, 0.975, 0.22],
    [-1.4, 0.925, 1.03, 0.2],
    [-0.8, 0.925, 1.065, 0.19],
    [0, 0.925, 1.08, 0.19],
    [0.8, 0.93, 1.09, 0.19],
    [1.4, 0.93, 1.1, 0.2],
    [1.85, 0.9, 1.09, 0.24],
    [2.08, 0.84, 1.06, 0.3],
    [2.15, 0.74, 1.0, 0.38],
  ];
  M.loft(st, bodyRing, (i, j) => (j >= 5 ? [K, 0] : [P, 2]), 6, 4);
  const g = [
    [-1.12, 0.77, 1.06, 1.03],
    [-0.62, 0.745, 1.38, 1.05],
    [-0.15, 0.735, 1.545, 1.06],
    [0.5, 0.73, 1.585, 1.07],
    [1.2, 0.715, 1.55, 1.08],
    [1.75, 0.69, 1.44, 1.08],
    [2.04, 0.66, 1.13, 1.07],
  ];
  M.loft(
    g,
    topRing,
    (i, j) =>
      i >= 2 && i < 5 && j < 3
        ? [j < 2 && i < 4 ? K : P, j < 2 && i < 4 ? 3 : 2]
        : j == 3 && i > 1 && i < 5
          ? [S, 8]
          : [K, 3],
    6,
    4,
  );
  for (const s of [-1, 1]) {
    M.tube([s * 0.66, 1.57, -0.1], [s * 0.63, 1.575, 1.35], 0.018, 0.018, S, 8, 8);
    for (let k = 0; k < 9; k++) {
      const x = 0.26 + k * 0.062;
      M.box(s * x, 0.735, -2.215 + max(0, x - 0.44) ** 2 * 0.62, 0.054, 0.024, 0.06, [9, 8.9, 8.6], 4);
    }
    M.box(s * 0.62, 0.52, -2.165, 0.18, 0.07, 0.08, K);
    M.box(s * 0.62, 0.538, -2.2, 0.12, 0.034, 0.04, [5, 4.9, 4.6], 4);
    M.tube([s * 0.87, 1.08, -0.72], [s * 0.97, 1.12, -0.7], 0.02, 0.02, K, 0, 6);
    M.ball(s * 1.02, 1.14, -0.68, 0.1, 0.07, 0.06, P, 2);
    M.box(s * 0.915, 0.3, 0, 0.05, 0.12, 1.9, K);
    M.box(s * 0.935, 0.385, 0, 0.03, 0.016, 1.8, S, 8);
    for (const z of [-0.35, 0.55]) M.box(s * 0.925, 0.86, z, 0.02, 0.024, 0.18, S, 8);
  }
  M.box(0, 0.45, -2.215, 0.86, 0.09, 0.06, K);
  M.box(0, 0.31, -2.14, 1.1, 0.04, 0.12, S, 8);
  for (let k = -9; k <= 9; k++) {
    const t = k / 9;
    M.box(t * 0.72, 0.925, 2.155 - 0.05 * t * t * t * t, 0.058, 0.04, 0.06, [5, 0.09, 0.05], 14);
  }
  M.box(0, 0.875, 2.14, 1.4, 0.028, 0.05, K);
  M.box(0, 0.64, 2.155, 0.46, 0.115, 0.012, [0.8, 0.77, 0.68]);
  M.box(0, 0.33, 2.08, 1.3, 0.16, 0.16, K);
  M.box(0, 0.34, 2.12, 0.9, 0.03, 0.12, S, 8);
  M.loft(
    [
      [1.4, 0.66, 1.565, 1.53],
      [1.8, 0.65, 1.545, 1.515],
      [2.1, 0.61, 1.515, 1.49],
    ],
    thinRing,
    () => [P, 2],
  );
  M.box(0, 1.485, 2.1, 0.42, 0.018, 0.03, [5, 0.09, 0.05], 14);
  arches(M, () => 0.918, 1.34, 0.425, 0.04, K);
  M.wb = [1.34, 0.365, 0.41];
  return M;
}
const paint = (o) => {
  const u = {
    uWB: { value: new V3() },
    uTub: fl(o.tub || 0),
    uJo: { value: new THREE.Vector4(...(o.jo || [99, 99, 99, 99])) },
    uJy: { value: new V3(...(o.jy || [0, 1, 0.8])) },
  };
  return {
    u,
    m: patch(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        vertexColors: true,
        metalness: o.metal ?? 0.2,
        roughness: 0.42,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 0.85,
      }),
      {
        key: 'peinture',
        u,
        vp: 'attribute float aD;varying float vD_;',
        vb: 'vD_=aD;',
        fp: 'uniform vec3 uWB,uJy;uniform vec4 uJo;uniform float uTub;varying float vD_;float dgG=0.;',
        end: 'roughnessFactor=mix(roughnessFactor,.88,dgG);',
        snowK: '.35',
        wetK: '.25',
        pre: `{if(uWB.z>0.&&abs(vLP.x)>.55&&length(vec2(abs(vLP.z)-uWB.x,vLP.y-uWB.y))<uWB.z)discard;if(uTub>.5&&vLP.y>.66){vec2 e=vec2(abs(vLP.x)/.645,abs(vLP.z-.12)/.70);if(pow(e.x,5.)+pow(e.y,5.)<1.&&vLP.y<.90)discard;}}`,
        map: 'diffuseColor.rgb*=.93+.14*h21(floor(vLP.xy*420.)+floor(vLP.z*420.));' + JOINTS + USURE,
      },
    ),
  };
};
const glow = (k, n) => {
  const m = new THREE.MeshStandardMaterial({ color: 0, vertexColors: false, roughness: 0.4 });
  const u = { uK: fl(k) };
  m.vertexColors = true;
  return {
    u,
    m: patch(m, {
      key: 'lueur' + (n ? 1 : 0),
      u,
      fp: 'uniform float uK;',
      noWet: 1,
      emi: n ? 'totalEmissiveRadiance+=vColor*uK*(.35+uNight*.9);' : 'totalEmissiveRadiance+=vColor*uK;',
    }),
  };
};
const vitreH = (t) => {
  const u = { uFi: fl(0) },
    F = `uniform float uFi;float cr_(vec2 p){vec2 c=vec2(-.18,.02),d=p-c;float a=atan(d.y,d.x),r=length(d);float k=1.-smoothstep(.0,.035,abs(fract(a*2.55+ns(vec2(a*3.,r*5.))*.5)-.5)*r*1.6+.004);float o=1.-smoothstep(.0,.05,abs(fract(r*5.+ns(d*9.)*.9)-.5)*.5);return clamp((k+o*.7*step(.3,ns(d*6.)))*smoothstep(uFi*1.25,uFi*.35,r)+exp(-r*26.)*step(.05,uFi),0.,1.);}`;
  return {
    u,
    m: t
      ? patch(
          new THREE.MeshPhysicalMaterial({
            color: 0x8fa6a8,
            roughness: 0.03,
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            envMapIntensity: 1.6,
            depthWrite: false,
          }),
          {
            key: 'vitreH',
            noWet: 1,
            u,
            fp: F,
            map: 'if(uFi>.02){float c=cr_(vec2(vLP.x,vLP.z+.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),c);diffuseColor.a=mix(diffuseColor.a,.85,c);}',
          },
        )
      : patch(
          new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.13,
            envMapIntensity: 1.5,
            color: 0x9aa8b0,
          }),
          {
            key: 'verreH',
            noWet: 1,
            u,
            fp: F,
            map: 'diffuseColor.rgb*=vColor;if(uFi>.02){float c=max(cr_(vec2(vLP.x,vLP.y-1.3)*.9)*step(vLP.z,-.1),cr_(vec2(vLP.x+.3,vLP.y-1.25))*step(1.3,vLP.z)*step(.5,uFi));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.74,.76),c);}',
          },
        ),
  };
};
const AUTOS = {
  tramontane: {
    n: 'Tramontane',
    d: tr('Rear-wheel-drive open roadster, 280 km/h. Fast, but the tail slides if you push it.'),
    f: tramontane,
    w: 0,
    vm: 84,
    ac: 23,
    gr: 1,
    mouille: 0.72,
    fw: 0.835,
    rw: 0.865,
    e: 0,
    cam: 0,
  },
  embrun: {
    n: 'Embrun',
    d: tr('Four-wheel-drive electric SUV, 200 km/h. Strong off the line, safer in rain and snow.'),
    f: embrun,
    w: 1,
    vm: 78,
    ac: 28,
    gr: 1.03,
    mouille: 0.9,
    fw: 0.82,
    rw: 0.82,
    e: 1,
    cam: 0.35,
  },
};
const TEINTES = [
  [tr('Amber'), '#cf8a10'],
  [tr('Lagoon'), '#0b7f86'],
  [tr('Ivory'), '#d9d2bf'],
  [tr('Night'), '#14263f'],
  ['Pin', '#1d4a34'],
];
let auto_ = 'tramontane',
  teinte = { tramontane: 0, embrun: 1 };
const cars = {},
  hero = new THREE.Group(),
  wheels = [];
const traf = [];
function buildCars() {
  const hs = (o, key) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), { key, snowK: '.15' }),
    HM = {
      0: hs({ roughness: 0.78 }, 'matH'),
      2: hs({ roughness: 0.45, metalness: 0.2 }, 'matH'),
      8: hs({ roughness: 0.24, metalness: 1 }, 'metalH'),
      15: hs({ roughness: 0.62 }, 'cuirH'),
    };
  HM[0].userData.h = 1;
  const mk = (M, o) => {
    const p = paint({
      tub: M.tub,
      metal: o,
      jo: M.tub ? [-0.5, 0.62, 99, 99] : [-0.72, 0.42, 1.22, 99],
      jy: M.tub ? [0.24, 0.76, 0.7] : [0.4, 1.04, 0.74],
    });
    p.u.uWB.value.set(...M.wb);
    return p;
  };
  for (const k in AUTOS) {
    const A = AUTOS[k],
      M = A.f(),
      p = mk(M, 0.25),
      g = new THREE.Group(),
      b = glow(1),
      ph = glow(1),
      vg = vitreH(M.tub);
    A.phare = ph.u.uK;
    A.fis = vg.u.uFi;
    A.paint = p.m;
    A.brake = b.u.uK;
    for (const { id, g: q } of parts(M)) {
      const m = new THREE.Mesh(
        q,
        id == 2 ? p.m : id == 14 ? b.m : id == 4 ? ph.m : id == (M.tub ? 5 : 3) ? vg.m : HM[id] || MAT[id] || HM[0],
      );
      if (id == 15) m.userData.fixe = 1;
      m.castShadow = id != 5 && id != 4;
      m.receiveShadow = true;
      m.frustumCulled = false;
      g.add(m);
    }
    memoriser(g);
    const well = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 3.3), new THREE.MeshBasicMaterial({ color: 0x020202 }));
    well.position.set(0, M.tub ? 0.27 : 0.55, 0);
    if (M.tub) well.scale.y = 0.4;
    g.add(well);
    {
      const y = M.tub ? 0.155 : 0.2,
        dm = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.7, metalness: 0.4 }),
        em = new THREE.MeshStandardMaterial({ color: 0x7d7a74, roughness: 0.45, metalness: 0.9 }),
        bx = (w_, h_, l_, x_, y_, z_, m_) => {
          const q = new THREE.Mesh(new THREE.BoxGeometry(w_, h_, l_), m_);
          q.position.set(x_, y_, z_);
          q.castShadow = true;
          g.add(q);
        };
      bx(1.34, 0.03, 3.5, 0, y, 0, dm);
      bx(0.34, 0.05, 2.2, 0, y - 0.03, -0.1, dm);
      for (const sx of [-1, 1]) {
        bx(0.1, 0.05, 2.4, sx * 0.42, y - 0.03, 0.4, em);
        bx(1.1, 0.05, 0.09, 0, y - 0.03, sx * M.wb[0], em);
      }
      bx(0.7, 0.08, 0.4, 0, y - 0.03, 1.45, em);
    }
    A.g = g;
    A.wb = M.wb[0];
    hero.add(g);
    A.wh = parts(wheel(A.w));
    if (M.tub) construirePassagers(g);
  }
  scene.add(hero);
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Group();
    w.rotation.order = 'YXZ';
    for (const k in AUTOS) {
      const g = new THREE.Group();
      g.name = k;
      for (const { id, g: q } of AUTOS[k].wh) {
        const m = new THREE.Mesh(q, HM[id] || MAT[id] || HM[0]);
        m.castShadow = true;
        g.add(m);
      }
      w.add(g);
    }
    scene.add(w);
    wheels.push(w);
  }
  hero.rotation.order = 'YXZ';
  construireTrafic();
  construireCiel();
  setAuto();
}
function setAuto() {
  for (const k in AUTOS) {
    AUTOS[k].g.visible = k == auto_;
    const [r, g, b] = lin(TEINTES[teinte[k]][1]);
    AUTOS[k].paint.color.setRGB(r, g, b);
    for (const w of wheels) for (const c of w.children) c.visible = c.name == auto_;
  }
}
function materials() {
  const std = (o, p) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), p);
  MAT = {
    0: std({ roughness: 0.78 }, { key: 'mat' }),
    2: std({ roughness: 0.45, metalness: 0.2 }, { key: 'mat' }),
    3: std({ roughness: 0.13, metalness: 0.0, envMapIntensity: 1.5, color: 0x9aa8b0 }, { key: 'verre', noWet: 1 }),
    4: glow(1).m,
    5: patch(
      new THREE.MeshPhysicalMaterial({
        color: 0x8fa6a8,
        roughness: 0.03,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        envMapIntensity: 1.6,
        depthWrite: false,
      }),
      { key: 'vitre', noWet: 1 },
    ),
    8: std({ roughness: 0.24, metalness: 1 }, { key: 'metal' }),
    11: patch(new THREE.MeshStandardMaterial({ map: signT, roughness: 0.5 }), {
      key: 'panneau',
      emi: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.7*uNight);',
    }),
    13: glow(1, 1).m,
    15: std({ roughness: 0.62 }, { key: 'cuir' }),
    20: std(
      { map: TX.plaster, normalMap: TX.plasterN, roughness: 0.95 },
      { key: 'enduit', map: '#include <map_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb,vec3(.55));' },
    ),
    21: std({ map: TX.roof, normalMap: TX.roofN, roughness: 0.9 }, { key: 'tuile' }),
  };
  for (let k = 0; k < 3; k++)
    MAT[30 + k] = patch(
      new THREE.MeshStandardMaterial({ vertexColors: true, map: TX.fac[k], normalMap: TX.facN[k], roughness: 0.55 }),
      {
        key: 'facade',
        vb: `{vec3 sc_=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec2 k_=vec2(sc_.x,sc_.y)/18.;vMapUv=uv*k_;vNormalMapUv=uv*k_;vFh=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);}`,
        vp: 'varying float vFh;',
        fp: 'varying float vFh;float lit=0.;',
        map: '#include <map_fragment>\nfloat blu=diffuseColor.b-diffuseColor.r*1.02;lit=smoothstep(.004,.03,blu);',
        end: 'roughnessFactor=mix(roughnessFactor,.10,lit);',
        emi: `{vec2 c=floor(vMapUv*vec2(6.,6.));float r=h21(c+vFh*91.);vec3 lc=mix(vec3(1.,.60,.26),vec3(.62,.80,1.),step(.76,h21(c.yx+vFh*17.)));totalEmissiveRadiance+=lc*lit*step(.60,r)*uNight*(.25+1.25*r*r)*(.6+.6*ns(vMapUv*40.));}`,
      },
    );
}
const signTexture = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 2048;
  const x = c.getContext('2d'),
    h = 256;
  [tr('START'), ...STAGES.slice(1).map((s) => s.name.toUpperCase()), tr('FINISH')].forEach((n, k) => {
    const y = 2048 - (k + 1) * h;
    x.fillStyle = k == NS ? '#b8451f' : '#0c5960';
    x.fillRect(0, y, 2048, h);
    x.fillStyle = '#ece6d6';
    x.font = 'italic 900 168px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(n, 1024, y + h / 2 + 8, 1800);
  });
  x.fillStyle = '#ece6d6';
  x.fillRect(0, 0, 512, h);
  x.fillStyle = '#b8451f';
  x.beginPath();
  for (const [X, Y] of [
    [130, 30],
    [250, 30],
    [400, 128],
    [250, 226],
    [130, 226],
    [280, 128],
  ])
    x.lineTo(X, Y);
  x.fill();
  const F2 = '900 150px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
  x.fillStyle = '#143a78';
  x.fillRect(0, h, 1024, h);
  x.fillStyle = '#f2f2ee';
  x.font = '900 210px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
  x.fillText('POLICE', 512, h * 1.5 + 10, 900);
  x.fillStyle = '#e9e8e2';
  x.fillRect(1024, h, 1024, h);
  x.fillStyle = '#1c5d63';
  x.font = 'italic ' + F2;
  x.fillText('WINDWARD FREIGHT', 1536, h * 1.5 - 6, 900);
  x.fillStyle = '#c98a1c';
  x.fillRect(1090, h * 2 - 44, 892, 14);
  [70, 80, 90, 110].forEach((v, i) => {
    const X = 512 + i * 256 + 128;
    x.fillStyle = '#f4f3ee';
    x.fillRect(X - 128, 0, 256, h);
    x.beginPath();
    x.arc(X, 128, 104, 0, 7);
    x.lineWidth = 36;
    x.strokeStyle = '#b5201c';
    x.stroke();
    x.fillStyle = '#17191c';
    x.font = (v > 99 ? '900 104px' : '900 124px') + ' "Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
    x.fillText(v, X, 136, 150);
  });
  x.fillStyle = '#1b4f8f';
  x.fillRect(1536, 0, 256, h);
  x.fillStyle = '#f4f3ee';
  x.font = '900 62px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
  x.fillText('RADAR', 1664, 60, 220);
  x.fillRect(1600, 120, 128, 84);
  x.fillStyle = '#1b4f8f';
  x.beginPath();
  x.arc(1664, 162, 28, 0, 7);
  x.fill();
  x.strokeStyle = '#f4f3ee';
  x.lineWidth = 10;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
let signT;
