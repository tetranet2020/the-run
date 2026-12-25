// ---------- Traffic vehicles (original designs) ----------
const NT = 16,
  NOIR = [0.018, 0.019, 0.021],
  GRIS = [0.42, 0.43, 0.45],
  PLQ = [0.8, 0.79, 0.74],
  BL = [1, 1, 1];
const uvR = (x0, x1, row) => {
  const a = x0 / 2048 + 0.002,
    b = x1 / 2048 - 0.002,
    v = row / 8 + 0.003,
    w = (row + 1) / 8 - 0.003;
  return [
    [a, v],
    [b, v],
    [b, w],
    [a, w],
  ];
};
function roueT(M, x, z, r, l, j) {
  // tyre, rim, disc
  const s = Math.sign(x);
  M.lathe(
    x,
    r,
    z,
    [
      [-l * 0.5, r * 0.62],
      [-l * 0.52, r * 0.8],
      [-l * 0.46, r * 0.96],
      [-l * 0.3, r],
      [l * 0.3, r],
      [l * 0.46, r * 0.96],
      [l * 0.52, r * 0.8],
      [l * 0.5, r * 0.62],
    ],
    [0.026, 0.026, 0.028],
    0,
    30,
  );
  const e = x + s * l * 0.4;
  M.lathe(
    0,
    r,
    z,
    [
      [e + s * 0.02, r * 0.66],
      [e + s * 0.03, r * 0.63],
      [e - s * 0.02, r * 0.6],
    ],
    [0.55, 0.56, 0.58],
    8,
    30,
  );
  M.lathe(
    0,
    r,
    z,
    [
      [e - s * 0.03, r * 0.61],
      [e - s * 0.035, 0],
    ],
    [0.05, 0.05, 0.055],
    0,
    24,
  );
  for (let k = 0; k < j; k++) {
    const a = (k / j) * 2 * PI,
      p = (q) => [e + s * 0.012, r + cos(a) * q * r, z + sin(a) * q * r];
    M.tube(p(0.1), p(0.61), (0.026 * r) / 0.34, (0.02 * r) / 0.34, [0.52, 0.53, 0.55], 8, 6);
  }
  M.lathe(
    0,
    r,
    z,
    [
      [e + s * 0.01, r * 0.16],
      [e + s * 0.03, r * 0.13],
      [e + s * 0.032, 0],
    ],
    [0.4, 0.4, 0.42],
    8,
    14,
  );
}
function voiture(M, o) {
  const { hl, hw, ht, hood, cb, toit, wb } = o,
    K = NOIR; // body
  M.loft(
    [
      [-hl, hw * 0.7, hood - 0.16, 0.3],
      [-hl + 0.07, hw * 0.88, hood - 0.08, 0.24],
      [-hl + 0.3, hw * 0.97, hood - 0.02, 0.2],
      [-hl * 0.55, hw, hood + 0.05, 0.19],
      [-0.55, hw, cb - 0.02, 0.19],
      [0.6, hw, cb, 0.19],
      [hl * 0.62, hw, cb + 0.01, 0.2],
      [hl - 0.26, hw * 0.975, cb - 0.01, 0.22],
      [hl - 0.06, hw * 0.9, o.ar ?? cb - 0.06, 0.27],
      [hl, hw * 0.76, (o.ar ?? cb - 0.06) - 0.08, 0.33],
    ],
    bodyRing,
    (i, j) => (j >= 6 ? [K, 0] : [BL, 2]),
    4,
    3,
  );
  const [t0, t1, t2, t3] = toit,
    w = hw * 0.8;
  M.loft(
    [
      [t0, w, cb + 0.0, cb - 0.04],
      [mix(t0, t1, 0.55), w * 0.985, mix(cb, ht, 0.62), cb - 0.04],
      [t1, w * 0.96, ht - 0.035, cb - 0.03],
      [mix(t1, t2, 0.5), w * 0.95, ht, cb - 0.03],
      [t2, w * 0.94, ht - 0.03, cb - 0.02],
      [mix(t2, t3, 0.6), w * 0.93, mix(ht, cb, o.vert ? 0.18 : 0.52), cb - 0.02],
      [t3, w * 0.9, o.vert ? cb + 0.18 : cb + 0.02, cb - 0.03],
    ],
    topRing,
    (i, j) =>
      (i > 0 && i < 5 && j < 2) || (i == 1 && j < 3) || (i == 4 && j < 3 && !o.vert)
        ? i == 1 && j < 2
          ? [K, 3]
          : [BL, 2]
        : i > 1 && i < 4 && j < 3
          ? [BL, 2]
          : [K, 3],
    4,
    3,
  );
  // pillars, sills, seams
  for (const s of [-1, 1]) {
    const zz = o.mont;
    for (const z of zz) {
      if (z > t2 - 0.05) continue;
      const f = clamp((z - t1) / (t2 - t1), 0, 1),
        h = ht - 0.1;
      M.tube([s * w * 1.13, cb - 0.03, z], [s * w * 0.865, h - 0.01, z + 0.02], 0.024, 0.02, K, 0, 6);
    }
    M.tube([s * w * 0.87, ht - 0.075, t1 + 0.05], [s * w * 0.86, ht - 0.07, t2], 0.012, 0.012, GRIS, 8, 5);
    M.tube(
      [s * w * 1.17, cb - 0.025, t0 + 0.35],
      [s * w * 1.14, cb - 0.015, t3 - 0.25],
      0.01,
      0.01,
      [0.3, 0.3, 0.31],
      8,
      5,
    );
    M.box(s * (hw - 0.012), 0.22, 0, 0.04, 0.09, wb * 2 - 0.85, K); // mirror
    M.tube([s * w * 1.1, cb + 0.02, t0 + 0.52], [s * (hw + 0.07), cb + 0.09, t0 + 0.5], 0.022, 0.022, K, 0, 6);
    M.ball(s * (hw + 0.1), cb + 0.12, t0 + 0.5, 0.085, 0.062, 0.055, BL, 2, 0, 0, 12, 8);
    M.ball(s * (hw + 0.1), cb + 0.12, t0 + 0.525, 0.072, 0.05, 0.045, [0.5, 0.52, 0.55], 8, 0, 0, 10, 6);
    for (const z of o.poig) {
      M.box(s * (hw + 0.004), cb - 0.17, z, 0.022, 0.024, 0.15, BL, 2);
    }
    // headlights: dark housing, two lenses and a daytime light
    const zx = -hl + 0.075,
      xf = s * hw * 0.68;
    M.ball(xf, hood - 0.155, zx + 0.01, hw * 0.25, 0.078, 0.1, K, 3, 0, 0, 16, 8);
    M.ball(xf + s * 0.06, hood - 0.155, zx - 0.072, 0.045, 0.036, 0.035, [7, 6.9, 6.4], 4);
    M.ball(xf - s * 0.07, hood - 0.155, zx - 0.08, 0.038, 0.032, 0.03, [7, 6.9, 6.4], 4);
    M.box(xf, hood - 0.208, zx - 0.045, hw * 0.3, 0.012, 0.03, [4, 4, 3.9], 4);
    M.ball(s * hw * 0.7, 0.36, -hl + 0.085, 0.05, 0.035, 0.04, [1.2, 1.15, 1], 4);
    // tail lights
    const yr = (o.ar ?? cb - 0.06) - 0.18,
      zr = hl - 0.055;
    if (o.vert) {
      M.ball(s * hw * 0.7, yr - 0.03, zr - 0.005, 0.115, 0.135, 0.1, [1.6, 0.05, 0.03], 14, 0, 0, 14, 10);
      M.ball(s * hw * 0.7, yr - 0.03, zr + 0.065, 0.055, 0.03, 0.045, [0.75, 0.7, 0.62], 0, 0, 0, 10, 6);
    } else {
      M.ball(s * hw * 0.6, yr + 0.03, zr + 0.0, hw * 0.25, 0.066, 0.085, [1.6, 0.05, 0.03], 14, 0, 0, 16, 8);
      M.ball(s * hw * 0.44, yr + 0.03, zr + 0.06, 0.055, 0.028, 0.035, [0.75, 0.7, 0.62], 0, 0, 0, 10, 6);
    }
    M.box(s * hw * 0.45, 0.345, hl - 0.015, 0.16, 0.025, 0.03, [0.8, 0.03, 0.02], 14);
    arches(M, () => hw - 0.015, wb, o.r + 0.05, 0.014, K);
  }
  // grille, bumper, plates, wipers, exhaust, aerial
  M.ball(0, hood - 0.215, -hl + 0.012, hw * 0.42, 0.075, 0.045, K, 0, 0, 0, 20, 10);
  for (let k = -1; k < 2; k++)
    M.box(0, hood - 0.215 + k * 0.034, -hl - 0.026, hw * (k ? 0.62 : 0.74), 0.007, 0.02, GRIS, 8);
  M.ball(0, 0.275, -hl + 0.07, hw * 0.8, 0.075, 0.11, K, 0, 0, 0, 20, 8);
  M.box(0, 0.42, -hl - 0.008, 0.46, 0.1, 0.012, PLQ);
  M.box(0, (o.ar ?? cb) - 0.4, hl + 0.004, 0.46, 0.1, 0.012, PLQ);
  for (const e of [-hl - 0.016, hl + 0.012])
    for (const s of [-1, 1])
      M.box(s * 0.215, e < 0 ? 0.42 : (o.ar ?? cb) - 0.4, e, 0.032, 0.1, 0.006, [0.03, 0.1, 0.42]);
  M.ball(0, 0.275, hl - 0.07, hw * 0.86, 0.09, 0.11, K, 0, 0, 0, 20, 8);
  M.tube([hw * 0.5, 0.27, hl - 0.2], [hw * 0.5, 0.27, hl + 0.02], 0.034, 0.036, GRIS, 8, 10);
  for (const x of [-0.32, 0.22])
    M.tube([x, cb + 0.03, t0 + 0.06], [x + 0.42, cb + 0.1, t0 + 0.22], 0.008, 0.006, K, 0, 4);
  M.tube([0, ht - 0.02, t2 - 0.1], [0, ht + 0.1, t2 + 0.06], 0.014, 0.006, K, 0, 5);
  for (const z of [-wb, wb]) for (const s of [-1, 1]) roueT(M, s * (hw - 0.115), z, o.r, 0.215, o.j || 5);
  M.wb = [wb, o.r + 0.01, o.r + 0.045];
  M.jo = o.joints;
  M.jy = [0.3, cb - 0.05];
  M.rd = 1;
}
function vehicule(k) {
  const M = new Mesh(),
    K = NOIR;
  M.wb = [0, 0, 0];
  M.jo = [99, 99, 99, 99];
  M.jy = [0, 1];
  if (k == 0)
    voiture(M, {
      hl: 1.95,
      hw: 0.87,
      ht: 1.46,
      hood: 0.86,
      cb: 0.95,
      toit: [-1.02, -0.28, 1.15, 1.78],
      vert: 1,
      wb: 1.24,
      r: 0.315,
      j: 7,
      mont: [0.42, 1.32],
      poig: [0.18],
      joints: [-0.72, 0.5, 99, 99],
      ar: 0.98,
    });
  if (k == 1)
    voiture(M, {
      hl: 2.33,
      hw: 0.92,
      ht: 1.42,
      hood: 0.83,
      cb: 0.93,
      toit: [-1.05, -0.22, 0.92, 1.72],
      wb: 1.42,
      r: 0.335,
      j: 5,
      mont: [0.36, 1.2],
      poig: [0.1, 1.02],
      joints: [-0.78, 0.36, 1.18, 99],
      ar: 0.98,
    });
  if (k == 2)
    voiture(M, {
      hl: 2.3,
      hw: 0.94,
      ht: 1.66,
      hood: 0.98,
      cb: 1.05,
      toit: [-1.12, -0.36, 1.55, 2.12],
      vert: 1,
      wb: 1.38,
      r: 0.365,
      j: 5,
      mont: [0.34, 1.18, 1.72],
      poig: [0.1, 1.0],
      joints: [-0.8, 0.34, 1.18, 99],
      ar: 1.06,
    });
  if (k == 7) {
    voiture(M, {
      hl: 2.33,
      hw: 0.92,
      ht: 1.44,
      hood: 0.85,
      cb: 0.94,
      toit: [-1.05, -0.24, 1.3, 1.98],
      vert: 1,
      wb: 1.42,
      r: 0.345,
      j: 5,
      mont: [0.36, 1.2, 1.55],
      poig: [0.1, 1.02],
      joints: [-0.78, 0.36, 1.18, 99],
      ar: 0.97,
    });
    const B = [0.02, 0.07, 0.22];
    M.box(0, 1.45, 0.12, 1.12, 0.035, 0.3, K);
    for (const s of [-1, 1]) {
      M.box(s * 0.34, 1.485, 0.12, 0.4, 0.085, 0.24, s < 0 ? [0.2, 0.9, 9] : [9, 0.25, 0.15], 16);
      M.box(s * 0.3, 0.6, -2.345, 0.13, 0.05, 0.03, s < 0 ? [0.2, 0.9, 9] : [9, 0.25, 0.15], 16);
    }
    M.box(0, 1.485, 0.12, 0.2, 0.07, 0.2, [0.6, 0.6, 0.62], 8);
    for (const s of [-1, 1]) {
      const x = s * 0.932,
        P = [
          [x, 0.52, -s * -1.3],
          [x, 0.52, s * -1.3],
        ];
      M.quad(
        s > 0
          ? [
              [x, 0.5, 0.95],
              [x, 0.5, -0.65],
              [x, 0.74, -0.65],
              [x, 0.74, 0.95],
            ]
          : [
              [x, 0.5, -0.65],
              [x, 0.5, 0.95],
              [x, 0.74, 0.95],
              [x, 0.74, -0.65],
            ],
        BL,
        11,
        uvR(0, 1024, 6),
        [s, 0, 0],
      );
      M.quad(
        [
          [x, 0.76, 1.6],
          [x, 0.76, -1.7],
          [x, 0.8, -1.7],
          [x, 0.8, 1.6],
        ],
        B,
        0,
        null,
        [s, 0, 0],
      );
      M.quad(
        [
          [x, 0.44, 0.98],
          [x, 0.44, -0.9],
          [x, 0.48, -0.9],
          [x, 0.48, 0.98],
        ],
        [0.75, 0.12, 0.03],
        0,
        null,
        [s, 0, 0],
      );
    }
  }
  if (k == 3) {
    const hw = 1.0,
      hl = 2.72;
    M.loft(
      [
        [-hl, 0.74, 0.86, 0.34],
        [-hl + 0.08, 0.92, 1.02, 0.26],
        [-hl + 0.42, 0.985, 1.16, 0.22],
        [-1.72, 1, 1.3, 0.21],
        [-1.42, 1, 1.62, 0.21],
        [-1.02, 1, 2.1, 0.21],
        [-0.72, 1, 2.26, 0.21],
        [1.5, 1, 2.3, 0.21],
        [hl - 0.12, 0.985, 2.27, 0.23],
        [hl, 0.94, 2.2, 0.3],
      ],
      ([z, w, t, b]) => [
        [0, t + 0.02],
        [w * 0.6, t + 0.01],
        [w * 0.86, t - 0.03],
        [w * 0.95, t - 0.1],
        [w * 0.985, mix(t, b, 0.35)],
        [w, mix(t, b, 0.65)],
        [w * 0.97, b + 0.05],
        [w * 0.85, b],
      ],
      (i, j) => (j >= 6 ? [K, 0] : (i == 3 || i == 4) && j < 3 ? [K, 3] : [BL, 2]),
      4,
      3,
    );
    for (const s of [-1, 1]) {
      const x = s * 1.003;
      M.quad(
        [
          [x * 0.985, 1.28, -1.5],
          [x * 0.985, 1.28, -0.62],
          [x * 0.965, 1.86, -0.66],
          [x * 0.965, 1.86, -1.12],
        ],
        K,
        3,
        null,
        [s, 0, 0],
      );
      M.box(s * 1.14, 1.32, -1.42, 0.1, 0.3, 0.14, K);
      M.tube([s * 0.98, 1.38, -1.38], [s * 1.12, 1.42, -1.4], 0.02, 0.02, K);
      M.box(s * 1.0, 0.62, 0.35, 0.025, 0.05, 3.2, K);
      M.box(s * 0.93, 1.0, hl - 0.03, 0.1, 0.55, 0.08, [1.6, 0.05, 0.03], 14);
      M.ball(s * 0.72, 0.8, -hl + 0.1, 0.17, 0.1, 0.1, K, 3);
      M.ball(s * 0.72, 0.8, -hl + 0.03, 0.07, 0.06, 0.05, [7, 6.9, 6.4], 4);
      M.box(s * 0.46, 1.25, hl - 0.005, 0.6, 0.7, 0.012, K, 3);
      M.box(s * 1.003, 1.02, -0.75, 0.02, 0.03, 0.16, K);
      arches(M, () => 0.99, 1.72, 0.4, 0.016, K);
    }
    M.box(0, 0.44, hl + 0.002, 0.012, 1.75, 0.012, K);
    M.box(0, 0.28, -hl + 0.04, 1.7, 0.2, 0.12, K);
    M.box(0, 0.28, hl, 1.85, 0.12, 0.14, K);
    M.ball(0, 0.66, -hl + 0.03, 0.44, 0.07, 0.05, K);
    M.box(0, 0.5, -hl - 0.02, 0.46, 0.1, 0.012, PLQ);
    M.box(0.5, 0.55, hl + 0.012, 0.46, 0.1, 0.012, PLQ);
    for (const z of [-1.72, 1.72]) for (const s of [-1, 1]) roueT(M, s * 0.87, z, 0.35, 0.225, 6);
    M.wb = [1.72, 0.36, 0.4];
    M.jo = [-1.58, -0.55, 0.62, 99];
    M.jy = [0.42, 1.95];
  }
  // truck cab: tall front, sloped windscreen, steps
  const cabine = (z0, l, h, hw) => {
    const zf = z0,
      zb = z0 + l;
    M.loft(
      [
        [zf, hw * 0.86, h * 0.52, 0.55],
        [zf + 0.05, hw * 0.95, h * 0.56, 0.46],
        [zf + 0.1, hw, h * 0.57, 0.42],
        [zf + 0.36, hw, h * 0.9, 0.42],
        [zf + 0.55, hw, h * 0.985, 0.42],
        [zf + l * 0.6, hw, h, 0.42],
        [zb - 0.05, hw, h, 0.42],
        [zb, hw * 0.97, h - 0.04, 0.46],
      ],
      ([z, w, t, b]) => [
        [0, t + 0.02],
        [w * 0.7, t + 0.01],
        [w * 0.92, t - 0.03],
        [w * 0.985, t - 0.1],
        [w, mix(t, b, 0.35)],
        [w, mix(t, b, 0.65)],
        [w, b + 0.05],
        [w * 0.95, b],
      ],
      (i, j) => (i == 2 && j < 3 ? [K, 3] : [BL, 2]),
      4,
      3,
    );
    for (const s of [-1, 1]) {
      const x = s * (hw + 0.004);
      M.quad(
        [
          [x, h * 0.56, zf + 0.24],
          [x, h * 0.56, zf + 1.22],
          [x, h * 0.84, zf + 1.22],
          [x, h * 0.84, zf + 0.44],
        ],
        K,
        3,
        null,
        [s, 0, 0],
      );
      M.tube([s * hw, h * 0.8, zf + 0.16], [s * (hw + 0.2), h * 0.78, zf + 0.08], 0.022, 0.022, K);
      M.box(s * (hw + 0.2), h * 0.55, zf + 0.06, 0.09, h * 0.23, 0.2, K);
      M.box(s * (hw - 0.05), 0.5, zf + 0.75, 0.14, 0.05, 0.55, GRIS, 8);
      M.box(s * (hw - 0.05), 0.8, zf + 0.75, 0.12, 0.04, 0.5, GRIS, 8);
      M.box(s * (hw + 0.012), h * 0.5, zf + 1.05, 0.03, 0.04, 0.2, K);
      M.ball(s * hw * 0.74, 0.8, zf + 0.02, 0.23, 0.13, 0.09, K, 3);
      for (const e of [-0.07, 0.07]) M.ball(s * hw * 0.74 + e, 0.8, zf - 0.05, 0.055, 0.055, 0.04, [7, 6.9, 6.4], 4);
      M.box(s * hw * 0.74, 0.64, zf - 0.04, 0.34, 0.02, 0.03, [4, 4, 3.8], 4);
      M.box(s * hw * 0.6, h + 0.0, zf + 0.52, 0.12, 0.05, 0.05, [5, 2.4, 0.4], 4);
    }
    for (let k = 0; k < 5; k++)
      M.box(0, 0.92 + k * 0.105, zf - 0.012, hw * 1.28, 0.055, 0.05, k % 2 ? K : [0.1, 0.1, 0.11], 0);
    M.box(0, 0.42, zf - 0.01, hw * 1.9, 0.26, 0.16, K);
    M.box(0, 0.52, zf - 0.1, 0.5, 0.11, 0.012, PLQ);
    for (const x of [-0.55, 0.35]) M.tube([x, h * 0.565, zf + 0.09], [x + 0.55, h * 0.66, zf + 0.16], 0.012, 0.008, K);
    M.box(0, h * 0.9, zf + 0.26, hw * 1.7, 0.07, 0.2, K);
  };
  const aile = (x, z, r) => {
    for (const s of [-1, 1]) M.arc(s * x, r, z, r + 0.1, 0.045, K, 0, 0.1, PI - 0.1, 16);
  };
  if (k == 4) {
    const hl = 4.25,
      hw = 1.22;
    cabine(-hl, 1.85, 2.72, hw);
    M.box(0, 0.98, 1.3, 2.44, 2.55, 5.85, [0.8, 0.8, 0.79]);
    M.box(0, 0.62, 0.7, 0.95, 0.34, 6.9, K);
    for (const s of [-1, 1]) {
      const x = s * 1.226;
      M.quad(
        s > 0
          ? [
              [x, 1.45, 3.9],
              [x, 1.45, -1.3],
              [x, 2.85, -1.3],
              [x, 2.85, 3.9],
            ]
          : [
              [x, 1.45, -1.3],
              [x, 1.45, 3.9],
              [x, 2.85, 3.9],
              [x, 2.85, -1.3],
            ],
        BL,
        11,
        uvR(1024, 2048, 6),
        [s, 0, 0],
      );
      for (const y of [0.98, 3.45]) M.box(s * 1.22, y, 1.3, 0.05, 0.08, 5.87, GRIS, 8);
      M.box(s * 1.17, 0.48, 0.55, 0.05, 0.4, 2.6, [0.55, 0.55, 0.56]);
      M.box(s * 0.62, 1.02, hl - 0.02, 0.02, 2.4, 0.03, GRIS, 8);
      M.box(s * 0.98, 0.62, hl - 0.02, 0.36, 0.16, 0.08, [1.8, 0.05, 0.03], 14);
      M.box(s * 1.12, 1.0, hl - 0.02, 0.05, 2.3, 0.02, [0.5, 0.08, 0.05], 14);
      M.tube([s * 0.72, 0.62, -1.9], [s * 0.72, 0.62, -0.9], 0.26, 0.26, GRIS, 8, 14, true);
      aile(1.05, -hl + 1.05, 0.48);
      aile(1.02, 2.5, 0.48);
    }
    M.box(0, 1.0, hl - 0.018, 0.02, 2.45, 0.03, K);
    M.box(0, 0.4, hl - 0.03, 2.3, 0.12, 0.08, [0.7, 0.12, 0.06]);
    M.box(0.4, 0.72, hl + 0.03, 0.46, 0.1, 0.012, PLQ);
    for (const s of [-1, 1]) {
      roueT(M, s * 1.05, -hl + 1.05, 0.48, 0.28, 8);
      roueT(M, s * 1.02, 2.5, 0.48, 0.46, 8);
    }
    M.wb = [3.2, 0.5, 0.6];
  }
  if (k == 5) {
    const hl = 7.7,
      hw = 1.25;
    cabine(-hl, 2.25, 3.35, hw);
    M.box(0, 1.1, 1.35, 2.52, 2.72, 12.7, [0.84, 0.84, 0.83]);
    M.box(0, 0.72, 0.9, 0.95, 0.36, 12.8, K);
    M.quad(
      [
        [-1.1, 3.36, -hl + 1.0],
        [1.1, 3.36, -hl + 1.0],
        [1.05, 3.86, -hl + 2.2],
        [-1.05, 3.86, -hl + 2.2],
      ],
      BL,
      2,
      null,
      norm([0, 1, -0.5]),
    );
    for (const s of [-1, 1]) {
      const x = s * 1.266;
      M.quad(
        s > 0
          ? [
              [x, 1.55, 5.6],
              [x, 1.55, -3.2],
              [x, 3.3, -3.2],
              [x, 3.3, 5.6],
            ]
          : [
              [x, 1.55, -3.2],
              [x, 1.55, 5.6],
              [x, 3.3, 5.6],
              [x, 3.3, -3.2],
            ],
        BL,
        11,
        uvR(1024, 2048, 6),
        [s, 0, 0],
      );
      for (const y of [1.08, 3.76]) M.box(s * 1.255, y, 1.35, 0.05, 0.08, 12.72, GRIS, 8);
      M.box(s * 1.2, 0.5, -0.2, 0.05, 0.52, 5.0, [0.58, 0.58, 0.59]);
      M.tube([s * 0.95, 0.68, -4.95], [s * 0.95, 0.68, -3.75], 0.3, 0.3, GRIS, 8, 16, true);
      M.box(s * 0.62, 1.12, hl - 0.01, 0.02, 2.6, 0.03, GRIS, 8);
      M.box(s * 1.0, 0.7, hl - 0.02, 0.4, 0.17, 0.08, [1.8, 0.05, 0.03], 14);
      M.box(s * 1.2, 1.15, hl - 0.01, 0.05, 2.5, 0.02, [0.5, 0.08, 0.05], 14);
      M.box(s * 0.7, 2.9, -hl + 2.35, 0.1, 0.9, 0.35, BL, 2);
      aile(1.07, -hl + 1.1, 0.5);
      for (const z of [-3.05, 3.6, 4.9, 6.2]) aile(1.05, z, 0.5);
      for (let q = 0; q < 9; q++) M.box(s * 1.262, 1.16, -4.2 + q * 1.35, 0.012, 0.05, 0.1, [1.6, 0.8, 0.1], 14);
    }
    M.box(0, 1.14, hl - 0.008, 0.02, 2.62, 0.03, K);
    M.box(0, 0.42, hl - 0.03, 2.35, 0.12, 0.08, [0.7, 0.12, 0.06]);
    M.box(0, 0.8, hl + 0.03, 0.5, 0.11, 0.012, PLQ);
    for (const s of [-1, 1]) {
      roueT(M, s * 1.07, -hl + 1.1, 0.5, 0.3, 8);
      for (const z of [-3.05, 3.6, 4.9, 6.2]) roueT(M, s * 1.05, z, 0.5, 0.44, 8);
    }
    M.wb = [6.6, 0.52, 0.63];
  }
  if (k == 6) {
    const hl = 5.9,
      hw = 1.25,
      h = 3.3;
    M.loft(
      [
        [-hl, 1.0, 1.35, 0.5],
        [-hl + 0.06, 1.17, 1.45, 0.4],
        [-hl + 0.1, 1.23, 1.5, 0.36],
        [-hl + 0.42, 1.25, 3.05, 0.34],
        [-hl + 0.72, 1.25, h, 0.34],
        [0, 1.25, h + 0.03, 0.34],
        [hl - 0.2, 1.25, h, 0.36],
        [hl, 1.18, h - 0.12, 0.46],
      ],
      ([z, w, t, b]) => [
        [0, t + 0.03],
        [w * 0.7, t + 0.01],
        [w * 0.92, t - 0.05],
        [w * 0.985, t - 0.16],
        [w, mix(t, b, 0.35)],
        [w, mix(t, b, 0.65)],
        [w, b + 0.05],
        [w * 0.95, b],
      ],
      (i, j) => (i == 2 && j < 3 ? [K, 3] : [BL, 2]),
      4,
      3,
    );
    for (const s of [-1, 1]) {
      const x = s * 1.256;
      M.quad(
        [
          [x, 1.55, -hl + 0.55],
          [x, 1.55, hl - 0.55],
          [x, 2.78, hl - 0.55],
          [x, 2.78, -hl + 0.62],
        ],
        K,
        3,
        null,
        [s, 0, 0],
      );
      for (let q = 0; q < 7; q++) M.box(s * 1.255, 1.55, -hl + 1.9 + q * 1.45, 0.02, 1.23, 0.05, [0.05, 0.05, 0.055]);
      M.box(s * 1.26, 1.1, 0, 0.015, 0.12, hl * 1.9, [0.75, 0.4, 0.1]);
      for (const z of [-1.6, 0, 1.6]) M.box(s * 1.255, 0.55, z, 0.02, 0.45, 1.45, [0.5, 0.5, 0.51]);
      M.ball(s * 0.9, 0.85, -hl + 0.03, 0.22, 0.12, 0.08, K, 3);
      for (const e of [-0.07, 0.07]) M.ball(s * 0.9 + e, 0.85, -hl - 0.04, 0.055, 0.055, 0.04, [7, 6.9, 6.4], 4);
      M.tube([s * 1.15, 2.95, -hl + 0.3], [s * 1.4, 2.85, -hl - 0.12], 0.03, 0.03, K);
      M.box(s * 1.42, 2.25, -hl - 0.12, 0.12, 0.55, 0.18, K);
      M.box(s * 1.04, 1.0, hl + 0.0, 0.2, 0.75, 0.06, [1.7, 0.05, 0.03], 14);
      arches(M, () => 1.24, 3.55, 0.56, 0.02, K);
    }
    M.box(0, 0.4, -hl - 0.01, 2.3, 0.28, 0.14, K);
    M.box(0, 0.62, -hl - 0.03, 0.5, 0.11, 0.012, PLQ);
    M.box(0, 1.9, hl - 0.02, 1.9, 0.95, 0.03, K, 3);
    M.box(0, 0.8, hl + 0.0, 1.7, 0.5, 0.03, K);
    M.box(0, 0.4, hl, 2.3, 0.18, 0.1, K);
    M.box(0, h, 1.5, 1.7, 0.18, 2.2, [0.7, 0.7, 0.7]);
    for (const z of [-3.55, 3.55]) for (const s of [-1, 1]) roueT(M, s * 1.08, z, 0.49, 0.32, 8);
    M.wb = [3.55, 0.5, 0.56];
  }
  return M;
}
// Instanced materials that crumple: iD = dent front, rear, left, right; iE = beacon, brake, damage
const FROI = (l, w) =>
  `{float n_=sin(position.x*6.+position.y*7.+iD.x*20.)*sin(position.y*5.+position.z*7.);float f_=smoothstep(${(l - 1.15).toFixed(2)},${l.toFixed(2)},-position.z),r_=smoothstep(${(l - 1.15).toFixed(2)},${l.toFixed(2)},position.z),l_=smoothstep(${(w * 0.5).toFixed(2)},${w.toFixed(2)},-position.x)*smoothstep(${l.toFixed(2)},${(l * 0.4).toFixed(2)},abs(position.z)),t_=smoothstep(${(w * 0.5).toFixed(2)},${w.toFixed(2)},position.x)*smoothstep(${l.toFixed(2)},${(l * 0.4).toFixed(2)},abs(position.z));float a_=f_*iD.x+r_*iD.y+l_*iD.z+t_*iD.w;transformed.z+=(f_*iD.x-r_*iD.y)*(.85+.24*n_);transformed.x+=(l_*iD.z-t_*iD.w)*(.5+.2*n_);transformed.y+=n_*.12*a_*step(.35,position.y);vD_=clamp(2.4*a_,0.,1.);}vE=iE;`;
const VPT = 'attribute vec4 iD;attribute vec3 iE;varying float vD_;varying vec3 vE;';
const USURE = `float dg=smoothstep(.22,.85,vD_*(.55+.95*ns(vLP.zy*8.+vLP.x*5.)));float ry=smoothstep(.70,.80,ns(vec2(vLP.z*1.7+vLP.x,vLP.y*52.)))*smoothstep(.04,.35,vD_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.50,.51),ry*.65);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.09),dg*.85);dgG=max(dg,ry*.5);`;
const JOINTS = `if(uJo.x<90.&&abs(vLP.x)>uJy.z&&vLP.y>uJy.x&&vLP.y<uJy.y){float w=max(fwidth(vLP.z),.003);vec4 e=abs(vec4(vLP.z)-uJo);float m=min(min(e.x,e.y),min(e.z,e.w));diffuseColor.rgb*=mix(1.,.10,(1.-smoothstep(.005,.005+w*1.5,m))*min(1.,.012/w+.15));}`;
function matT(id, k, M) {
  const g = GENRE[k],
    vb = FROI(g.hl, g.hw),
    std = (o, p) =>
      patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), {
        vp: VPT,
        vb,
        ...p,
        key: 't' + k + p.key,
        fp: 'varying float vD_;varying vec3 vE;' + (p.fp || ''),
      });
  if (id == 2) {
    const u = {
      uWB: { value: new V3(...M.wb) },
      uTub: fl(0),
      uJo: { value: new THREE.Vector4(...M.jo) },
      uJy: { value: new V3(M.jy[0], M.jy[1], g.hw * 0.8) },
    };
    return patch(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        metalness: 0.25,
        roughness: 0.4,
        clearcoat: 0.7,
        clearcoatRoughness: 0.08,
        envMapIntensity: 0.55,
        side: THREE.DoubleSide,
      }),
      {
        key: 't' + k + 'peint',
        u,
        vp: VPT,
        vb,
        fp: 'varying float vD_;varying vec3 vE;uniform vec3 uWB,uJy;uniform vec4 uJo;float dgG=0.;',
        snowK: '.35',
        wetK: '.25',
        pre: 'if(uWB.z>0.&&abs(vLP.x)>uJy.z*.72&&length(vec2(abs(vLP.z)-uWB.x,vLP.y-uWB.y))<uWB.z)discard;',
        map:
          JOINTS +
          `float bo=(1.-smoothstep(.2,.75,vLP.y))*(.25+.5*ns(vLP.zy*vec2(3.,9.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.18,.15),bo*.30);` +
          USURE,
        end: 'roughnessFactor=mix(roughnessFactor,.85,dgG);',
      },
    );
  }
  if (id == 3)
    return std(
      { roughness: 0.1, envMapIntensity: 0.95, color: 0x9aa8b0 },
      {
        key: 'v',
        noWet: 1,
        map: '{float c=smoothstep(.25,.7,vD_);vec2 q=vLP.xy*9.+vLP.z*7.;float l=min(abs(ns(q)-.5),abs(ns(q*2.3+4.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.6,.62),c*(1.-smoothstep(.01,.05,l)));}',
      },
    );
  if (id == 4)
    return std(
      { color: 0, roughness: 0.4 },
      { key: 'l', noWet: 1, emi: 'totalEmissiveRadiance+=vColor*(1.-smoothstep(.25,.5,vD_)*.96)*(.55+.45*uNight);' },
    );
  if (id == 14)
    return std(
      { color: 0, roughness: 0.3 },
      {
        key: 'r',
        noWet: 1,
        emi: 'totalEmissiveRadiance+=vColor*(.35+uNight*.8+vE.y*3.2)*(1.-smoothstep(.3,.6,vD_)*.9);',
      },
    );
  if (id == 16)
    return std(
      { color: 0, roughness: 0.3 },
      {
        key: 'g',
        noWet: 1,
        emi: '{float c=vLP.x<0.?0.:3.14159;float f=step(.15,sin(uTime*13.+c))*step(-.2,sin(uTime*41.));totalEmissiveRadiance+=vColor*(.03+vE.x*f*1.7);}',
      },
    );
  if (id == 8) return std({ roughness: 0.28, metalness: 0.95 }, { key: 'm' });
  if (id == 11)
    return patch(new THREE.MeshStandardMaterial({ map: signT, roughness: 0.5 }), {
      key: 't' + k + 'p',
      vp: VPT,
      vb,
      fp: 'varying float vD_;varying vec3 vE;',
    });
  return std({ roughness: 0.72, side: THREE.DoubleSide }, { key: 'n' });
}
const DGK = Array.from({ length: 8 }, () => new Float32Array(NT * 4)),
  DEK = Array.from({ length: 8 }, () => new Float32Array(NT * 3));
function construireTrafic() {
  for (let k = 0; k < 8; k++) {
    const M = vehicule(k),
      iD = new THREE.InstancedBufferAttribute(DGK[k], 4),
      iE = new THREE.InstancedBufferAttribute(DEK[k], 3);
    iD.setUsage(THREE.DynamicDrawUsage);
    iE.setUsage(THREE.DynamicDrawUsage);
    const t = parts(M).map(({ id, g }) => {
      g.setAttribute('iD', iD);
      g.setAttribute('iE', iE);
      const m = new THREE.InstancedMesh(g, matT(id, k, M), NT);
      m.frustumCulled = false;
      m.castShadow = ![4, 14, 16].includes(id);
      m.receiveShadow = true;
      m.userData.p = id == 2;
      if (id == 2) for (let i = 0; i < NT; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
      m.count = 0;
      scene.add(m);
      return m;
    });
    t.iD = iD;
    t.iE = iE;
    traf.push(t);
  }
  const g = new THREE.IcosahedronGeometry(0.6, 1).toNonIndexed();
  {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i),
        k = 0.78 + 0.44 * vn(x * 5 + 9, y * 5 + z * 4 + 9);
      a.setXYZ(i, clamp(x * k * 1.25, -0.5, 0.5), clamp(y * k * 1.25, -0.5, 0.5), clamp(z * k * 1.25, -0.5, 0.5));
    }
    g.computeVertexNormals();
  }
  debM = new THREE.InstancedMesh(
    g,
    patch(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.1 }), { key: 'debris' }),
    120,
  );
  for (let i = 0; i < 120; i++) debM.setColorAt(i, new THREE.Color(1, 1, 1));
  debM.frustumCulled = false;
  debM.castShadow = true;
  debM.count = 0;
  scene.add(debM);
}
let debM;
const TCO = new THREE.Color();
function traficVue() {
  for (const t of traf) for (const m of t) m.count = 0;
  for (const c of cars_) {
    const d = c.s - G.s;
    if (d < -70 || d > 1350) continue;
    const t = traf[c.k],
      i = t[0].count;
    if (i >= NT) continue;
    const p = path(c.s, c.x),
      yaw = p.h + c.psi,
      cp = cos(c.psi);
    OBJ.position.set(p.x, p.y + 0.05 + c.y + 0.6 * (1 - cos(c.rl)) + abs(sin(c.rl)) * 0.35, p.z);
    OBJ.rotation.set(Math.atan(p.sl) * cp + c.pp, -yaw, -c.rl, 'YXZ');
    OBJ.scale.setScalar(1);
    OBJ.updateMatrix();
    DGK[c.k].set(c.dm, i * 4);
    DEK[c.k].set([c.gy || 0, c.fr || 0, 0], i * 3);
    for (const m of t) {
      m.setMatrixAt(i, OBJ.matrix);
      if (m.userData.p) {
        m.setColorAt(i, TCO.setRGB(...c.col));
        m.instanceColor.needsUpdate = true;
      }
      m.count = i + 1;
      m.instanceMatrix.needsUpdate = true;
    }
    t.iD.needsUpdate = t.iE.needsUpdate = true;
  }
  OBJ.rotation.order = 'XYZ';
}
function debrisVue(dt) {
  let n = 0;
  for (const d of DEBRIS) {
    d.l += dt;
    if (d.p[1] > d.g || d.v[1] > 0) {
      d.v[1] -= 9.8 * dt;
      for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * dt;
      d.r[0] += d.w[0] * dt;
      d.r[1] += d.w[1] * dt;
      if (d.p[1] < d.g) {
        d.p[1] = d.g;
        if (d.v[1] < -1.5) {
          d.v[1] *= -0.3;
          d.w = d.w.map((x) => x * 0.5);
        } else {
          d.v[1] = 0;
          d.r[0] = 0;
        }
        d.v[0] *= 0.62;
        d.v[2] *= 0.62;
      }
    }
    OBJ.position.set(...d.p);
    OBJ.rotation.set(d.r[0], d.r[1], 0, 'XYZ');
    OBJ.scale.set(...d.z);
    OBJ.updateMatrix();
    debM.setMatrixAt(n, OBJ.matrix);
    debM.setColorAt(n, TCO.setRGB(...d.c));
    n++;
  }
  debM.count = n;
  if (n) {
    debM.instanceMatrix.needsUpdate = debM.instanceColor.needsUpdate = true;
  }
  for (let i = DEBRIS.length; i--;) if (DEBRIS[i].l > 14) DEBRIS.splice(i, 1);
}

// ---------- Sky: planes, contrails, comets, shooting stars ----------
const Ciel = { av: [], nx: 1, met: 4 };
function construireCiel() {
  const slab = (M, P, e, c, m = 0) => {
    const up = P.map((p) => [p[0], p[1] + e, p[2]]),
      dn = P.map((p) => [p[0], p[1] - e, p[2]]);
    M.quad(up, c, m, null, [0, 1, 0]);
    M.quad(dn, c, m, null, [0, -1, 0]);
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length,
        o = norm(cross(sub(P[j], P[i]), [0, 1, 0])),
        q = [(P[i][0] + P[j][0]) / 2 - (P[0][0] + P[2][0]) / 2, 0, (P[i][2] + P[j][2]) / 2 - (P[0][2] + P[2][2]) / 2];
      M.quad([dn[i], dn[j], up[j], up[i]], c, m, null, dot(o, q) < 0 ? o.map((x) => -x) : o);
    }
  };
  const vert = (M, P, e, c) => {
    for (const s of [-1, 1])
      M.quad(
        P.map((p) => [p[0] + s * e, p[1], p[2]]),
        c,
        0,
        null,
        [s, 0, 0],
      );
  };
  const corps = (M, pr, c, ec = 1) => {
    for (let i = 0; i < pr.length - 1; i++)
      M.tube(
        [0, pr[i][2] || 0, pr[i][0]],
        [0, pr[i + 1][2] || 0, pr[i + 1][0]],
        pr[i][1],
        pr[i + 1][1],
        Array.isArray(c[0]) ? c[i] : c,
        0,
        24,
      );
  };
  // long-haul jet
  const A = new Mesh(),
    b = [0.86, 0.87, 0.88],
    t = [0.05, 0.3, 0.34],
    g = [0.55, 0.56, 0.58];
  corps(
    A,
    [
      [-19, 0.15, -0.3],
      [-18.4, 0.9, -0.2],
      [-17, 1.6, -0.05],
      [-14.5, 2.05],
      [9, 2.05],
      [14, 1.4, 0.5],
      [19, 0.25, 1.1],
    ],
    b,
  );
  for (const s of [-1, 1]) {
    slab(
      A,
      [
        [s * 1.8, -0.9, -4.5],
        [s * 17.5, 0.6, 5.2],
        [s * 17.5, 0.6, 6.9],
        [s * 1.8, -0.9, 3.2],
      ],
      0.14,
      g,
    );
    slab(
      A,
      [
        [s * 0.6, 0.9, 14.2],
        [s * 6.4, 1.2, 17.4],
        [s * 6.4, 1.2, 18.6],
        [s * 0.6, 0.9, 17.6],
      ],
      0.09,
      b,
    );
    A.tube([s * 6.2, -1.9, -3.6], [s * 6.2, -1.9, 0.4], 1.12, 0.85, b, 0, 18, true);
    A.tube([s * 6.2, -1.9, -3.7], [s * 6.2, -1.9, -3.55], 0.95, 0.95, [0.04, 0.04, 0.05], 0, 16, true);
    vert(
      A,
      [
        [s * 17.5, 0.6, 5.4],
        [s * 17.5, 0.6, 6.9],
        [s * 17.9, 2.4, 7.6],
        [s * 17.9, 2.4, 6.8],
      ],
      0.06,
      t,
    );
    for (let k = 0; k < 26; k++) A.box(s * 2.03, 0.42, -13 + k * 0.92, 0.06, 0.34, 0.26, [0.06, 0.07, 0.09], 3);
  }
  vert(
    A,
    [
      [0, 1.6, 12.2],
      [0, 1.0, 18.4],
      [0, 7.8, 19.6],
      [0, 7.8, 17.2],
    ],
    0.16,
    t,
  );
  A.box(0, 0.55, -17.4, 1.7, 0.45, 0.7, [0.04, 0.05, 0.06], 3);
  // small high-wing propeller plane
  const B = new Mesh(),
    j = [0.86, 0.83, 0.74],
    r = [0.62, 0.16, 0.07];
  corps(
    B,
    [
      [-3.4, 0.18],
      [-3.2, 0.48],
      [-2.2, 0.62],
      [-0.4, 0.72, 0.1],
      [0.8, 0.66, 0.1],
      [4.2, 0.14, 0.35],
    ],
    [r, r, j, j, j],
  );
  B.ball(0, 0.62, -0.5, 0.52, 0.42, 1.0, [0.06, 0.08, 0.1], 3);
  slab(
    B,
    [
      [-5.6, 1.12, -0.9],
      [5.6, 1.12, -0.9],
      [5.6, 1.12, 0.55],
      [-5.6, 1.12, 0.55],
    ],
    0.09,
    j,
  );
  slab(
    B,
    [
      [-1.9, 0.42, 3.4],
      [1.9, 0.42, 3.4],
      [1.9, 0.42, 4.2],
      [-1.9, 0.42, 4.2],
    ],
    0.05,
    j,
  );
  vert(
    B,
    [
      [0, 0.4, 3.2],
      [0, 0.4, 4.4],
      [0, 1.75, 4.6],
      [0, 1.75, 4.0],
    ],
    0.05,
    r,
  );
  for (const s of [-1, 1]) {
    B.tube([s * 0.6, -0.1, -0.4], [s * 3, 1.05, -0.3], 0.05, 0.05, g);
    B.tube([s * 0.4, -0.4, -0.6], [s * 1.1, -1.25, -0.6], 0.06, 0.05, g);
    B.lathe(
      s * 1.15,
      -1.3,
      -0.6,
      [
        [-0.08, 0.1],
        [-0.09, 0.24],
        [0, 0.27],
        [0.09, 0.24],
        [0.08, 0.1],
      ],
      NOIR,
      0,
      16,
    );
  }
  const mt = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }), {
      key: 'avion',
      noWet: 1,
      emi: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.02*uNight);',
    }),
    lm = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: UN.uTime, uNight: UN.uNight },
      vertexShader:
        'attribute vec4 aL;varying vec4 q;void main(){q=aL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=7.;}',
      fragmentShader:
        'varying vec4 q;uniform float uTime,uNight;void main(){float r=length(gl_PointCoord-.5)*2.;float b=q.a>.5?step(.93,fract(uTime*.9)):1.;gl_FragColor=vec4(q.rgb*b*(1.+uNight*3.)*exp(-r*r*5.),1.);}',
    });
  const lum = (L) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        L.flatMap((l) => l[0]),
        3,
      ),
    );
    g.setAttribute(
      'aL',
      new THREE.Float32BufferAttribute(
        L.flatMap((l) => [...l[1], l[2]]),
        4,
      ),
    );
    const p = new THREE.Points(g, lm);
    p.frustumCulled = false;
    p.layers.set(1);
    return p;
  };
  const tr = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: UN.uTime, uC: col3(), uA: fl(1) },
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;uniform vec3 uC;uniform float uA;${NOISE}void main(){float t=clamp(q.y,.0001,.9999),w=mix(.18,1.,sqrt(t));float a=0.;for(int i=-1;i<2;i+=2){float d=(q.x-.5-float(i)*.11)/(w*.22);a+=exp(-d*d);}a*=(.55+.7*fb2(vec2(q.x*5.,t*60.)))*smoothstep(0.,.012,t)*pow(1.-t,1.3);gl_FragColor=vec4(uC*1.15,min(1.,a*uA*1.1));}`,
  });
  const mk = (M, L, type) => {
    const o = new THREE.Group();
    o.rotation.order = 'YXZ';
    for (const { id, g } of parts(M)) {
      const m = new THREE.Mesh(g, id == 3 ? mt : mt);
      m.frustumCulled = false;
      o.add(m);
    }
    o.add(lum(L));
    o.visible = false;
    scene.add(o);
    const a = { o, type, on: 0 };
    if (type == 0) {
      const g = new THREE.PlaneGeometry(1, 1);
      g.rotateX(-PI / 2);
      const m = new THREE.Mesh(g, tr);
      m.frustumCulled = false;
      m.layers.set(1);
      m.renderOrder = 1;
      m.position.set(0, 0, 820);
      m.scale.set(60, 1, 1600);
      o.add(m);
      a.tr = m;
    }
    if (type == 2) {
      const h = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 28),
        new THREE.MeshBasicMaterial({
          color: 0x333333,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      h.position.z = -3.45;
      o.add(h);
    }
    Ciel.av.push(a);
    return a;
  };
  const LA = [
      [[-17.7, 0.8, 6.5], [9, 0.3, 0.2], 0],
      [[17.7, 0.8, 6.5], [0.3, 8, 0.6], 0],
      [[0, 1.2, 19.6], [7, 7, 7], 1],
      [[0, -2.2, 0], [10, 0.5, 0.3], 1],
      [[-17.7, 0.8, 6.6], [9, 9, 9], 1],
      [[17.7, 0.8, 6.6], [9, 9, 9], 1],
    ],
    LB = [
      [[-5.6, 1.1, -0.8], [5, 0.2, 0.1], 0],
      [[5.6, 1.1, -0.8], [0.2, 5, 0.4], 0],
      [[0, 1.9, 4.4], [7, 1, 0.7], 1],
    ];
  mk(A, LA, 0);
  mk(A, [...LA, [[-2.2, -1, -9], [12, 11, 9], 0], [[2.2, -1, -9], [12, 11, 9], 0]], 1);
  mk(B, LB, 2);
  Ciel.tr = tr;
}
// 0: high altitude with contrail, 1: airliner on approach, 2: small plane skimming the hills
function lancerAvion(t) {
  const a = Ciel.av[t];
  if (a.on) return;
  const mt_ = G.stage == 3 ? 120 : G.stage == 0 ? 35 : G.stage == 4 ? 45 : 0;
  const e = camera.position,
    h = path(G.s + 300).h,
    q = Math.random() < 0.5 ? -1 : 1,
    f = [sin(h), -cos(h)],
    r = [cos(h), sin(h)],
    P = (d, l, y) => [e.x + f[0] * d + r[0] * l, e.y + y, e.z + f[1] * d + r[1] * l];
  let v;
  if (t == 0) {
    a.p = P(1500, -q * 620, 430);
    a.cap = h + q * (1.2 + Math.random() * 0.4);
    v = 95;
    a.ech = 2;
  } else if (t == 1) {
    a.p = P(680, -q * 430, 125 + mt_);
    a.cap = h + q * 1.25 + PI * 0;
    v = 80;
    a.ech = 1.3;
  } else {
    a.p = P(300, -q * 190, 44 + mt_);
    a.cap = h + q * 1.15;
    v = 46;
    a.ech = 1.25;
  }
  a.v = v;
  a.q = q;
  a.t = 0;
  a.on = 1;
  a.dur = t == 0 ? 34 : t == 1 ? 26 : 19;
}
function cielVue(dt) {
  Ciel.nx -= dt;
  const couvert = N_.cov > 0.75 || N_.fog > 0.006;
  if (Ciel.nx < 0) {
    Ciel.nx = 9 + Math.random() * 12;
    const n = STAGES[G.stage]?.night;
    lancerAvion(couvert ? (Math.random() < 0.5 ? 1 : 2) : n ? 1 : (Math.random() * 3) | 0);
  }
  for (const a of Ciel.av) {
    a.o.visible = !!a.on;
    if (!a.on) continue;
    a.t += dt;
    if (a.t > a.dur) {
      a.on = 0;
      continue;
    }
    if (a.type == 2) a.cap += a.q * 0.05 * dt * -1;
    const f = [sin(a.cap), -cos(a.cap)];
    a.p[0] += f[0] * a.v * dt;
    a.p[2] += f[1] * a.v * dt;
    const avance = G.v * dt * (a.type == 0 ? 0.92 : a.type == 1 ? 0.6 : 0.35),
      h = path(G.s + 200).h;
    a.p[0] += sin(h) * avance;
    a.p[2] -= cos(h) * avance;
    a.o.position.set(...a.p);
    a.o.rotation.set(a.type == 1 ? 0.03 : 0, -a.cap, a.type == 2 ? a.q * 0.18 + 0.05 * sin(a.t * 1.3) : 0);
    a.o.scale.setScalar(a.ech);
    if (a.tr) a.tr.visible = !couvert;
  }
  Ciel.tr.uniforms.uC.value.copy(UN.uSunC.value).multiplyScalar(0.3).add(TCO.copy(UN.uFogA.value).multiplyScalar(0.7));
  const D = dome.material.uniforms,
    e0 = STAGES.map((x) => x.el),
    [i, j, t] = stageF(G.s),
    el = mix(e0[i], e0[j], t);
  D.uComK.value = max(UN.uNight.value * 1.25, mix(0.55, 0.22, sm(8, 40, el)));
  Ciel.met -= dt;
  if (Ciel.met < 0) {
    Ciel.met = (UN.uNight.value > 0.5 ? 2.2 : 8) + Math.random() * 4;
    const a = (Math.random() - 0.5) * 1.5,
      y = 0.22 + Math.random() * 0.25;
    D.uMA.value.set(sin(a), y, -cos(a)).normalize();
    const b = a + (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.22);
    D.uMB.value.set(sin(b), y - 0.1 - Math.random() * 0.08, -cos(b)).normalize();
    D.uMT.value = 0;
  }
  D.uMT.value += dt * 1.5;
}
