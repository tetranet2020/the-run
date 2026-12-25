// ---------- Going off the road ----------
// Above a certain impact the barrier gives way: the car leaves the road and follows the real relief until it stops.
const OBST = new Map(),
  BARR = [],
  CASSE = [],
  RAYON = {
    pin: 0.42,
    cypres: 0.45,
    olive: 0.5,
    rouge: 0.38,
    dore: 0.38,
    chene: 0.5,
    sapin: 0.42,
    rocher0: 1.05,
    rocher1: 1.05,
    mas: 5.5,
    conteneur: 1.9,
    lampadaire: 0.2,
    grue: 4,
    epicea: 0.45,
    hetre: 0.45,
    hetre2: 0.5,
    cabane: 4.4,
    drapeau: 0.2,
  };
function noterObstacles(P) {
  for (const n in P) {
    const t = n.startsWith('tour'),
      r = RAYON[n];
    if (!r && !t) continue;
    for (const e of P[n]) {
      const R_ = t ? e[4] * 0.55 : r * max(e[4], n.startsWith('rocher') ? e[6] : 0);
      if (R_ < 0.16) continue;
      const k = floor(-e[2] / 24);
      (OBST.get(k) || OBST.set(k, []).get(k)).push([e[0], e[2], R_, e[1], n]);
    }
  }
}
function casserBarriere(s, q) {
  const b = BARR.find((b) => s >= b.s0 && s < b.s0 + 200);
  if (!b) return;
  const ix = b.m.geometry.index,
    par = b.st ? 18 : 30,
    r = floor((s - b.s0) / 4),
    o = (r * 2 + (q > 0 ? 1 : 0)) * par;
  if (ix.array[o] == 0 && ix.array[o + 1] == 0) return;
  CASSE.push([ix, o, ix.array.slice(o, o + par)]);
  ix.array.fill(0, o, o + par);
  ix.needsUpdate = true;
}
function reparerBarrieres() {
  while (CASSE.length) {
    const [ix, o, a] = CASSE.pop();
    ix.array.set(a, o);
    ix.needsUpdate = true;
  }
}
const solAbs = (s, x) => {
  const p = path(s, x),
    a = abs(x);
  if (a < 10.4) return p.y;
  const g = ground(p.x, p.z).y;
  return a < 11.6 ? mix(p.y - 0.05, g, (a - 10.4) / 1.2) : g;
};
const terreC = () => (Wx.snow > 0.35 || (!MONDE && stageF(G.s)[0] == 3) ? [0.8, 0.85, 0.92] : [0.42, 0.35, 0.25]);
function poussiere(n, f = 1) {
  const p = auMonde(G.s, G.x, G.y + 0.25),
    c = terreC();
  for (let i = 0; i < n; i++)
    bouffees.push({
      p: [p[0] + (Math.random() - 0.5) * 2.4, p[1] + Math.random() * 0.3, p[2] + (Math.random() - 0.5) * 2.4],
      v: [(Math.random() - 0.5) * 6 * f, 1 + Math.random() * 3 * f, (Math.random() - 0.5) * 6 * f],
      c,
      a: 0.42,
      sz: 0.4,
      g: 2.4,
      l: 0,
      m: 0.9 + Math.random() * 0.8,
      h: 0,
    });
  for (let i = 0; i < n * 0.7; i++)
    bouffees.push({
      p: p.slice(),
      v: [(Math.random() - 0.5) * 9 * f, 2 + Math.random() * 5 * f, (Math.random() - 0.5) * 9 * f],
      c: mul3(c, 0.7),
      a: 1,
      sz: 0.05,
      g: 0,
      l: 0,
      m: 1.1,
      h: 1,
      gr: 10,
    });
}
const SEUIL = () => (DETUN(G.s) < TUN + 10 ? 1e3 : enPierre(G.s) ? 6.0 : 5.2) * DIFF[diff].bar; // stone wall, then steel rail
function sortir(q, vn, P) {
  const st = enPierre(G.s),
    h = path(P[0]).h;
  G.hors = { t: 0, q, fin: 0, Y: path(G.s).y + max(0, G.y), eau: 0, choc: 0, tour: 0, E: null };
  for (const d of [-3.5, 0, 3.5]) casserBarriere(P[0] + d, q);
  abimer(G, P, [0, -q], min(8, vn * 0.75), null);
  const w = auMonde(P[0], q * 9.4, 0.4);
  for (let i = 0; i < (st ? 34 : 18); i++) {
    const a = G.vs * (0.25 + Math.random() * 0.55),
      b = q * (1 + Math.random() * vn * 0.9),
      z = st ? 0.07 + Math.random() ** 2 * 0.3 : 0.06 + Math.random() * 0.1;
    DEBRIS.push({
      p: [w[0] + (Math.random() - 0.5) * 2, w[1] + (Math.random() - 0.4) * 0.6, w[2] + (Math.random() - 0.5) * 3],
      v: [sin(h) * a + cos(h) * b, 1 + Math.random() * 5, -cos(h) * a + sin(h) * b],
      r: [Math.random() * 6, Math.random() * 6],
      w: [(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12],
      z: st ? [z, z * 0.7, z * 1.2] : [0.05, 0.1 + Math.random() * 0.1, 0.4 + Math.random() * 1.2],
      c: st ? mul3([0.4, 0.35, 0.28], 0.6 + Math.random() * 0.6) : [0.55, 0.58, 0.6],
      g: solAbs(G.s + 4, q * 13) + 0.05,
      l: 0,
    });
  }
  if (DEBRIS.length > 120) DEBRIS.splice(0, DEBRIS.length - 120);
  poussiere(st ? 26 : 12);
  G.vs *= 0.88;
  G.vl = q * max(abs(G.vl) * 0.86, vn * 0.7);
  G.vy = max(G.vy || 0, 1.5 + vn * 0.16);
  G.w *= 0.6;
  G.wr = q * 0.5;
  G.wp = -0.25;
  G.x = q * max(abs(G.x), 9.3);
  G.combo = 0;
  Snd.hit(1);
  shake = 1;
  for (const c of cars_) if (c.pol && c.mode != 'park') c.mode = 'fin';
  Object.assign(Pol, { niv: 0, arr: 0, t: 0 });
  if (!calm) {
    Ral.t = 6;
    Ral.cd = 9;
    Ral.long = 1;
    Ral.h = null;
    const L = clamp(G.vs * 0.55, 7, 20);
    Ral.cam = [G.s + L, q * 7.2, 1.9];
    document.body.classList.add('ral');
  }
  say(tr('Off the road!'), '');
}
function choqueHors(n, dv, sol) {
  // n: push received, in the road frame [s,x]
  if (dv < 1.4) return;
  const c = cos(G.psi),
    s_ = sin(G.psi),
    nf = n[0] * c + n[1] * s_,
    nr = -n[0] * s_ + n[1] * c,
    l = hypot(nf, nr) || 1;
  let lf = (-nf / l) * G.hl * 0.95,
    lr = (-nr / l) * G.hw * 0.95;
  if (sol) {
    lf = (Math.random() - 0.5) * G.hl * 1.7;
    lr = (Math.sign(G.wr) || 1) * G.hw * (0.75 + Math.random() * 0.2);
  }
  froisser(lr, -lf, sol ? -Math.sign(lr) : nr / l, sol ? 0 : -nf / l, min(15, dv * 1.15));
  const g = max(0, dv - 1.2) * (sol ? 0.016 : 0.024);
  G.hp = min(0.99, G.hp + g);
  if (lf > 0.5) G.av = min(1, G.av + g * 1.3);
  if (dv > 5) G.fis = min(1, G.fis + dv * 0.03);
  Snd.hit(min(1, 0.25 + dv * 0.06));
  shake = max(shake, min(1, dv * 0.07));
  poussiere(min(24, 4 + dv * 2));
  if (dv > 4) eclats([G.s, G.x], n, dv * 0.7, lin(TEINTES[teinte[auto_]][1]));
}
function horsPas(dt) {
  const H = G.hors;
  H.t += dt;
  H.choc = max(0, H.choc - dt);
  let p = path(G.s);
  const sd = clamp(G.vs / max(0.35, 1 - G.x * p.k), -95, 95),
    a = p.k * sd * dt,
    ca = cos(a),
    sa = sin(a),
    v0 = G.vs,
    l0 = G.vl;
  G.vs = v0 * ca + l0 * sa;
  G.vl = l0 * ca - v0 * sa;
  G.s += sd * dt;
  G.x = clamp(G.x + G.vl * dt, -150, 150);
  G.psi += G.w * dt - a;
  G.vy -= GRV * dt;
  H.Y += G.vy * dt;
  p = path(G.s);
  const e = 1.3,
    h0 = solAbs(G.s, G.x),
    hs1 = solAbs(G.s + e, G.x),
    hs0 = solAbs(G.s - e, G.x),
    hx1 = solAbs(G.s, G.x + e),
    hx0 = solAbs(G.s, G.x - e),
    h = max(h0, (hs1 + hs0 + hx1 + hx0) / 4),
    gs = clamp((hs1 - hs0) / (2 * e), -3, 3),
    gx = clamp((hx1 - hx0) / (2 * e), -3, 3),
    c = cos(G.psi),
    s = sin(G.psi),
    u = -G.vs * s + G.vl * c;
  if (H.Y < 0 && h < -0.3) {
    if (!H.eau) {
      H.eau = 0.01;
      Snd.splash?.();
      const q = auMonde(G.s, G.x, 0);
      q[1] = 0.1;
      for (let i = 0; i < 120; i++)
        bouffees.push({
          p: [q[0] + (Math.random() - 0.5) * 3, 0.1, q[2] + (Math.random() - 0.5) * 3],
          v: [(Math.random() - 0.5) * 8, 2 + Math.random() * 9, (Math.random() - 0.5) * 8],
          c: [0.85, 0.93, 0.97],
          a: 0.7,
          sz: 0.1 + Math.random() * 0.2,
          g: 0.8,
          l: 0,
          m: 1.6,
          h: 0,
          gr: 9,
        });
      Snd.hit(0.8);
      shake = 1;
      say(tr('In the water!'), '');
    }
    H.eau += dt;
    const f = Math.exp(-2.4 * dt);
    G.rl = damp(G.rl, Math.round(G.rl / (2 * PI)) * 2 * PI, 2.2, dt);
    G.vs *= f;
    G.vl *= f;
    G.w *= f;
    G.wr *= f;
    G.vy = G.vy * Math.exp(-4 * dt) - 0.0 * dt + (H.Y < -0.55 - H.eau * 0.25 ? GRV * 1.35 * dt : GRV * 0.75 * dt);
  }
  G.sol = H.Y <= h + 0.02;
  if (G.sol) {
    const N = norm([-gs, -gx, 1]),
      vn = G.vs * N[0] + G.vl * N[1] + G.vy * N[2];
    if (vn < 0) {
      const i = -vn,
        r = i > 3 ? 1.24 : 1;
      G.vs += N[0] * i * r;
      G.vl += N[1] * i * r;
      G.vy += N[2] * i * r;
      const sp = hypot(G.vs, G.vl, G.vy),
        mu = abs(cos(G.rl)) > 0.8 ? 0.62 : 0.5,
        k = sp > 0.01 ? max(0, 1 - (mu * (i * 0.35 + GRV * N[2] * dt)) / sp) : 0;
      G.vs *= k;
      G.vl *= k;
      G.vy *= k;
      if (i > 3.2 && H.choc <= 0) {
        H.choc = 0.18;
        choqueHors([N[0], N[1]], i * (N[2] < 0.7 ? 1 : 0.62), N[2] >= 0.7);
      }
    }
    H.Y = max(H.Y, h);
    // side grip: the car tips over and starts rolling
    if (abs(u) > 6.5 && abs(G.wr) < 1.5 && H.t > 0.25) G.wr = Math.sign(u) * (1.6 + abs(u) * 0.16);
    if (abs(G.wr) > 0.9 && (abs(u) > 2.6 || abs(sin(G.rl)) > 0.55)) {
      G.wr = damp(G.wr, clamp(u / 0.95, -6.5, 6.5) + Math.sign(G.wr) * 0.5, 2.2, dt);
      const t = floor((G.rl + PI / 4) / (PI / 2));
      if (t != H.tour) {
        H.tour = t;
        if (H.choc <= 0) {
          H.choc = 0.12;
          choqueHors([-gs, -gx], 1.6 + abs(G.wr) * 0.95, 1);
        }
        G.vy = max(G.vy, min(3.4, abs(G.wr) * 0.42));
        G.vs *= 0.93;
        G.vl *= 0.93;
      }
    } else {
      const R_ = Math.round(G.rl / PI) * PI,
        al = clamp(gs * c + gx * s, -1.2, 1.2),
        la = clamp(-gs * s + gx * c, -1.2, 1.2),
        toit = Math.round(G.rl / PI) % 2 ? -1 : 1;
      if (toit < 0) {
        G.wr = (Math.sign(G.wr) || H.q) * 2.6;
        G.vy = max(G.vy, 1.1);
        H.fin = 0;
      } else {
        G.wr = 0;
        G.rl = damp(G.rl, R_ - Math.atan(la), 7, dt);
      }
      G.pp = damp(G.pp, Math.atan(al) - Math.atan(p.sl) * c, 8, dt);
      G.wp = 0;
      if (toit > 0) G.w = damp(G.w, 0, 1.2, dt);
    }
    G.w *= Math.exp(-1.3 * dt);
    const v = hypot(G.vs, G.vl);
    if (v > 4 && Math.random() < dt * v * 2.2) poussiere(1, 0.5);
  }
  G.rl += G.wr * dt;
  G.pp = clamp(G.pp + G.wp * dt, -1.25, 1.25);
  // trees, rocks, houses
  const q = path(G.s, G.x),
    k = floor(-q.z / 24);
  for (let j = k - 1; j <= k + 1; j++)
    for (const o of OBST.get(j) || []) {
      const dx = q.x - o[0],
        dz = q.z - o[1],
        R_ = o[2] + 1.05;
      if (abs(dx) > R_ || abs(dz) > R_) continue;
      const d = hypot(dx, dz);
      if (d >= R_ || d < 1e-3 || H.Y > o[3] + (o[4].startsWith('rocher') ? o[2] * 1.1 : 7)) continue;
      const nx = dx / d,
        nz = dz / d,
        n = [nx * sin(p.h) - nz * cos(p.h), nx * cos(p.h) + nz * sin(p.h)],
        vn = G.vs * n[0] + G.vl * n[1];
      G.s += n[0] * (R_ - d);
      G.x += n[1] * (R_ - d);
      if (vn < 0) {
        const dv = -vn;
        G.vs += n[0] * dv * 1.18;
        G.vl += n[1] * dv * 1.18;
        G.vs *= 0.8;
        G.vl *= 0.8;
        G.w += (Math.random() - 0.5) * min(4, dv * 0.3);
        if (dv > 2) {
          choqueHors(n, dv * 1.1);
          H.arbre = (H.arbre || 0) + 1;
          if (dv > 8 && !calm && Ral.t < 1.5) {
            Ral.t = 2.4;
            Ral.long = 1;
            document.body.classList.add('ral');
          }
        }
      }
    }
  G.y = H.Y - path(G.s).y;
  const v = hypot(G.vs, G.vl, G.sol ? 0 : G.vy);
  G.v = v;
  G.st = damp(G.st, 0, 3, dt);
  G.off = 0;
  G.drift = 0;
  G.gl = 0;
  H.fin = v < 0.9 ? H.fin + dt : max(0, H.fin - dt);
  if ((H.fin > 1.1 || H.t > 11 || H.eau > 2.4) && Ral.t <= 0) depanner();
}
function depanner() {
  const cassee = G.hp >= 0.9;
  G.hors = null;
  cars_ = cars_.filter((c) => abs(c.s - G.s) > 34);
  if (cassee) reparer();
  Object.assign(G, {
    x: VOIES[1],
    psi: 0,
    w: 0,
    vs: 0,
    vl: 0,
    v: 0,
    de: 0,
    y: 0,
    vy: 0,
    rl: 0,
    pp: 0,
    wr: 0,
    wp: 0,
    bq: 0,
    roll: 0,
    pitch: 0,
    imm: 2,
  });
  camX = G.x;
  camP_ = 0;
  finRalenti();
  flash = 0.35;
  if (mode == 'jeu') {
    if (chrono) G.time = max(1, G.time - 8);
    say(
      cassee ? tr('Car repaired') : tr('Back on the road'),
      chrono ? tr('8 seconds lost') : tr('The tow truck pulled you back up'),
    );
  }
}
// Camera: first planted at the roadside, then it follows the fall
function camHors(dt, c, by) {
  const H = G.hors,
    sol = (x, z, y) => max(y, ground(x, z).y + 1.3, 1.0);
  if (Ral.t > 3.1 && Ral.cam) {
    const q = path(Ral.cam[0], Ral.cam[1]);
    H.E = null;
    return { eye: [q.x, q.y + Ral.cam[2], q.z], at: [c.x, by + 0.7, c.z], fov: 44 };
  }
  const a = c.h + Math.atan2(G.vl, max(2, abs(G.vs))) * 0.55,
    D = [c.x - sin(a) * 8.2 - cos(a) * H.q * 2.5, by + 3.1, c.z + cos(a) * 8.2 - sin(a) * H.q * 2.5];
  {
    let m = 1;
    for (const f of [1, 0.8, 0.62, 0.48]) {
      m = f;
      const X = c.x + (D[0] - c.x) * f,
        Z = c.z + (D[2] - c.z) * f;
      let ok = 1;
      for (let j = floor(-Z / 24) - 1; j <= floor(-Z / 24) + 1; j++)
        for (const o of OBST.get(j) || [])
          if (hypot(X - o[0], Z - o[1]) < o[2] + (/roch|mas|tour|cont/.test(o[4]) ? 1 : 3.4)) ok = 0;
      if (ok) break;
    }
    for (const i of [0, 1, 2]) {
      const b = [c.x, by + 0.6, c.z][i];
      D[i] = b + (D[i] - b) * m;
    }
  }
  D[1] = sol(D[0], D[2], D[1]);
  H.E = H.E ? H.E.map((v, i) => damp(v, D[i], 3.2, dt)) : D;
  H.E[1] = sol(H.E[0], H.E[2], H.E[1]);
  return { eye: H.E.slice(), at: [c.x, by + 0.6, c.z], fov: 50 };
}
