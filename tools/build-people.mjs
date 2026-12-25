// Builds the driver and the passenger: node tools/build-people.mjs <data folder of HumanGenWeb>. Needs ffmpeg.
// Bodies, skins, clothes: MakeHuman (CC0). Shape blending method: HumanGenWeb (MIT).
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
const D = process.argv[2],
  OUT = 'assets/people/',
  J = (f) => JSON.parse(fs.readFileSync(D + '/' + f)),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion();
const info = J('mesh.json'),
  mb = fs.readFileSync(D + '/mesh.bin'),
  ab = mb.buffer.slice(mb.byteOffset, mb.byteOffset + mb.length);
let off = 0;
const take = (T, n) => {
  const a = new T(ab, off, n);
  off += n * T.BYTES_PER_ELEMENT;
  return a;
};
const base = take(Float32Array, info.vertexCount * 3),
  rv = take(Uint32Array, info.renderCount),
  ruv = take(Float32Array, info.renderCount * 2),
  quads = take(Uint32Array, info.quadCornerCount),
  meta = J('targets.json'),
  RACES = ['african', 'asian', 'caucasian'];
const rig = J('rigs/default.json').bones,
  rb = fs.readFileSync(D + '/rigs/default.bin'),
  BI = Object.fromEntries(rig.map((b, i) => [b.name, i]));
function pile(m) {
  const I = (k, v) => {
      const o = [];
      for (const p of meta.macro[k].parts)
        if (v > p.lowest && v < p.highest) {
          const t = (v - p.lowest) / (p.highest - p.lowest);
          if (p.low) o.push([p.low, 1 - t]);
          if (p.high) o.push([p.high, t]);
        }
      return o;
    },
    c = {},
    o = [],
    P = (n, w) => {
      if (w > 0.01) o.push([n, w]);
    };
  for (const k in meta.macro) c[k] = I(k, m[k] ?? 0.5);
  for (const r of RACES)
    for (const [a, aw] of c.age)
      for (const [g, gw] of c.gender) P(`macrodetails/${r}-${g}-${a}`, (m[r] || 0) * gw * aw);
  for (const [g, gw] of c.gender)
    for (const [a, aw] of c.age)
      for (const [u, uw] of c.muscle)
        for (const [w, ww] of c.weight) {
          const b = `${g}-${a}-${u}-${w}`,
            k = gw * aw * uw * ww;
          P('macrodetails/universal-' + b, k);
          for (const [h, hw] of c.height) P(`macrodetails/height/${b}-${h}`, k * hw);
          for (const [p, pw] of c.proportions) P(`macrodetails/proportions/${b}-${p}`, k * pw);
        }
  for (const e in m.expr) for (const r of RACES) P(`expression/units/${r}/${e}`, m.expr[e] * (m[r] || 0));
  for (const d in m.det || {}) P(d, m.det[d]);
  return o;
}
const manque = [];
function forme(m) {
  const p = base.slice();
  for (const [n, w] of pile(m)) {
    const f = D + '/targets/' + n + '.bin';
    if (!fs.existsSync(f)) {
      manque.push(n);
      continue;
    }
    const b = fs.readFileSync(f),
      q = b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
      N = new Uint32Array(q, 0, 1)[0],
      ix = new Uint16Array(q, 4, N),
      d = new Int16Array(q, 4 + 2 * N, N * 3);
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) p[ix[i] * 3 + k] += d[i * 3 + k] * w * 0.001;
  }
  return p;
}
const aim = (rest, want, pre) => {
  const r = rest.clone().normalize().applyQuaternion(pre);
  return Q().setFromUnitVectors(r, want.clone().normalize()).multiply(pre);
};
function perso(o) {
  const M = forme(o.m),
    S = 0.1 * o.taille,
    P = (i) => V(M[i * 3], M[i * 3 + 1], M[i * 3 + 2]).multiplyScalar(S),
    rest = {};
  for (const b of rig) {
    const h = V();
    if (b.head.length) for (const v of b.head) h.add(P(v).divideScalar(b.head.length));
    else h.copy(rest[b.parent] || V());
    rest[b.name] = h;
  }
  // pose: "world" rotations per bone, in the frame of the car (front is -z)
  const W = {},
    pos = {},
    rx = (a) => Q().setFromAxisAngle(V(1, 0, 0), a),
    ry = (a) => Q().setFromAxisAngle(V(0, 1, 0), a),
    rz = (a) => Q().setFromAxisAngle(V(0, 0, 1), a),
    R0 = ry(Math.PI);
  const place = (b) => {
      const p = b.parent;
      if (!p) {
        pos[b.name] = V(...o.bassin);
        return;
      }
      pos[b.name] = pos[p].clone().add(rest[b.name].clone().sub(rest[p]).applyQuaternion(W[p]));
    },
    seg = (a, b) => rest[b].clone().sub(rest[a]);
  const cible = {};
  const incl = (k) => rx(k).multiply(R0); // k>0: backrest tilted backwards
  Object.assign(cible, {
    root: incl(o.dos * 0.9),
    spine05: incl(o.dos),
    spine04: incl(o.dos),
    spine03: incl(o.dos * 0.95),
    spine02: incl(o.dos * 0.85),
    spine01: incl(o.dos * 0.7),
    neck01: incl(o.dos * 0.25),
    neck02: incl(o.dos * 0.05),
    neck03: incl(-0.02),
    head: ry(o.tete[1]).multiply(rx(o.tete[0])).multiply(rz(o.tete[2])).multiply(R0),
  });
  const doigts = {};
  for (const s of ['L', 'R'])
    for (let f = 1; f <= 5; f++) for (let k = 1; k <= 3; k++) doigts[`finger${f}-${k}.${s}`] = [s, f, k];
  const deux = (a, b, l1, l2, pole) => {
    const d = b.clone().sub(a);
    let L = d.length();
    const mx = (l1 + l2) * 0.995;
    if (L > mx) {
      console.log('  limb too short by', ((L - mx) * 100).toFixed(1), 'cm');
      L = mx;
    }
    d.normalize();
    const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L),
      h = l1 * Math.sqrt(Math.max(0, 1 - c * c)),
      q = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    return a
      .clone()
      .addScaledVector(d, l1 * c)
      .addScaledVector(q, h);
  };
  for (const b of rig) {
    place(b);
    const n = b.name,
      s = n.slice(-1),
      pw = b.parent ? W[b.parent] : R0;
    let w = cible[n] || pw;
    if (n.startsWith('upperleg01')) {
      const g = o['pied' + s],
        l1 = seg(n, 'lowerleg01.' + s).length(),
        l2 = seg('lowerleg01.' + s, 'foot.' + s).length(),
        k = deux(pos[n], V(...g), l1, l2, V(o['genou' + s] || 0, 1, -0.2));
      o['_k' + s] = k;
      w = aim(seg(n, 'lowerleg01.' + s), k.clone().sub(pos[n]), R0);
    } else if (n.startsWith('lowerleg01')) w = aim(seg(n, 'foot.' + s), V(...o['pied' + s]).sub(pos[n]), R0);
    else if (n.startsWith('foot')) w = rx(0.45).multiply(R0);
    else if (n.startsWith('upperarm01')) {
      const g = V(...o['main' + s]),
        l1 = seg(n, 'lowerarm01.' + s).length(),
        l2 = seg('lowerarm01.' + s, 'wrist.' + s).length(),
        k = deux(pos[n], g, l1, l2, V(...o['coude' + s]));
      w = aim(seg(n, 'lowerarm01.' + s), k.clone().sub(pos[n]), W.spine01);
    } else if (n.startsWith('lowerarm01')) w = aim(seg(n, 'wrist.' + s), V(...o['main' + s]).sub(pos[n]), pw);
    else if (n.startsWith('wrist')) {
      // palm orientation: fingers towards "dir", back of the hand towards "dos"
      const f = seg(n, 'finger3-1.' + s).normalize(),
        t = seg(n, 'finger2-1.' + s).sub(seg(n, 'finger5-1.' + s)),
        nn = f.clone().cross(t).normalize();
      if (nn.y < 0) nn.negate();
      const B = (a, b) => {
          const c = a.clone().cross(b).normalize(),
            b2 = c.clone().cross(a).normalize();
          return new THREE.Matrix4().makeBasis(a, b2, c);
        },
        [d, up] = o['paume' + s].map((v) => V(...v).normalize());
      w = Q().setFromRotationMatrix(B(d, up).multiply(B(f, nn).transpose()));
      o['_n' + s] = nn;
      o['_f' + s] = f;
    } else if (doigts[n]) {
      const [, f, k] = doigts[n],
        a = f == 1 ? o['pouce' + s] * (k == 1 ? 0.5 : 0.8) : o['plie' + s] * (k == 1 ? 0.8 : k == 2 ? 1.15 : 0.75),
        ax =
          f == 1
            ? V(...(o['axeP' + s] || [0, 0, 0]))
            : o['_n' + s]
                .clone()
                .cross(o['_f' + s])
                .normalize();
      if (a && ax.length() > 0.1) w = pw.clone().multiply(Q().setFromAxisAngle(ax.normalize(), f == 1 ? a : a));
    }
    W[n] = w;
  }
  const peau = (p, bones) => {
    const r = V();
    for (const [b, w] of bones) {
      const n = rig[b].name;
      r.addScaledVector(p.clone().sub(rest[n]).applyQuaternion(W[n]).add(pos[n]), w);
    }
    return r;
  };
  const poids = (i) => {
    const o = [];
    let s = 0;
    for (let k = 0; k < 4; k++) {
      const w = rb[i * 8 + 4 + k];
      if (w) {
        o.push([rb[i * 8 + k], w]);
        s += w;
      }
    }
    return s ? o.map(([b, w]) => [b, w / s]) : [[BI.root, 1]];
  };
  const tete = new Set(),
    cou = new Set(),
    bras = new Set();
  {
    const enf = (r, S) => {
      S.add(BI[r]);
      for (const b of rig) if (b.parent && S.has(BI[b.parent])) S.add(BI[b.name]);
    };
    enf('head', tete);
    for (const n of ['neck02', 'neck03']) cou.add(BI[n]);
    for (const s of ['L', 'R']) {
      enf('lowerarm01.' + s, bras);
    }
  }
  const pos0 = pos.spine05,
    pc = pos.spine01,
    wt = (b, p) => {
      let h = 0,
        a = 0,
        u = 0;
      for (const [k, w] of b) {
        if (tete.has(k)) h += w;
        else if (cou.has(k)) h += w * (k == BI.neck03 ? 0.6 : 0.3);
        if (bras.has(k)) a += w;
        if (/upperarm/.test(rig[k].name)) u += w;
      }
      const t = Math.min(1, Math.max(0, (p.y - pos0.y) / (pc.y - pos0.y)));
      return [h, t * (1 - a) * (1 - u * 0.5)];
    };
  const cache = new Uint8Array(info.vertexCount),
    parts = [];
  const ajoute = (mat, sp, sw, map, uv, q4) => {
    // normals smoothed on the original vertices, then split
    const nr = sp.map(() => V()),
      A = V(),
      B = V();
    for (let q = 0; q < q4.length; q += 4) {
      const [a, b, c, d] = [0, 1, 2, 3].map((k) => map[q4[q + k]]);
      A.copy(sp[c]).sub(sp[a]);
      B.copy(sp[d]).sub(sp[b]);
      A.cross(B);
      for (const k of [a, b, c, d]) nr[k].add(A);
    }
    nr.forEach((n) => n.normalize());
    const re = new Map(),
      v = [],
      ix = [];
    const id = (i) => {
      if (!re.has(i)) {
        re.set(i, v.length);
        const s = map[i];
        v.push([sp[s], nr[s], [uv[i * 2], uv[i * 2 + 1]], sw[s]]);
      }
      return re.get(i);
    };
    for (let q = 0; q < q4.length; q += 4) {
      const [a, b, c, d] = [0, 1, 2, 3].map((k) => id(q4[q + k]));
      ix.push(a, b, c, a, c, d);
    }
    const r = { mat, v, ix };
    parts.push(r);
    return r;
  };
  const proxy = (f, mat, filtre) => {
    const d = J(f),
      s = [1, 1, 1];
    for (const [ax, [a, b, ref]] of Object.entries(d.scale)) {
      const k = 'xyz'.indexOf(ax);
      s[k] = Math.abs(M[a * 3 + k] - M[b * 3 + k]) / ref;
    }
    const sp = [],
      sw = [];
    for (const [a, b, c, x, y, z, dx, dy, dz] of d.fit) {
      const p = V();
      [
        [a, x],
        [b, y],
        [c, z],
      ].forEach(([i, w]) => p.addScaledVector(P(i), w));
      p.add(V(dx * s[0], dy * s[1], dz * s[2]).multiplyScalar(S));
      const mm = new Map();
      for (const [i, w] of [
        [a, x],
        [b, y],
        [c, z],
      ])
        for (const [k, q] of poids(i)) mm.set(k, (mm.get(k) || 0) + q * Math.max(0, w));
      let t = 0;
      for (const w of mm.values()) t += w;
      const bw = [...mm].map(([k, w]) => [k, w / t]),
        r = peau(p, bw);
      sp.push(r);
      sw.push(wt(bw, r));
    }
    const h = d.hide || [];
    for (let i = 0; i < h.length; i += 2) cache.fill(1, h[i], h[i + 1] + 1);
    return ajoute(mat, sp, sw, d.map, d.uv, d.quads);
  };
  for (const [f, m] of o.proxies) proxy(f, m);
  const sp = [],
    sw = [],
    bw = [];
  for (let i = 0; i < info.vertexCount; i++) {
    const b = poids(i),
      r = peau(P(i), b);
    bw.push(b);
    sp.push(r);
    sw.push(wt(b, r));
  }
  const bas = new Set(rig.map((b, i) => (/root|spine0[2-5]|leg|foot|toe|pelvis|breast/.test(b.name) ? i : -1))),
    garde = [];
  for (let q = 0; q < quads.length; q += 4) {
    const k = [0, 1, 2, 3].map((j) => rv[quads[q + j]]);
    if (k.every((i) => cache[i])) continue;
    if (k.every((i) => bw[i].reduce((s, [b, w]) => s + (bas.has(b) ? w : 0), 0) > 0.5)) continue;
    garde.push(...quads.slice(q, q + 4));
  }
  ajoute('peau', sp, sw, rv, ruv, garde);
  // hair strands (their physics is in the game)
  let meches = null;
  if (o.longs) {
    const eye = rest['eye.L'].clone().add(rest['eye.R']).multiplyScalar(0.5),
      hd = [];
    for (let i = 0; i < 13380; i++) {
      if (bw[i].reduce((s, [b, w]) => s + (tete.has(b) ? w : 0), 0) > 0.6) hd.push(i);
    }
    const c = V(0, eye.y + 0.03 * o.taille, eye.z - 0.095 * o.taille),
      Hl = [
        [0, 0.056],
        [0.55, 0.05],
        [0.95, 0.022],
        [1.25, -0.004],
        [1.55, 0.006],
        [1.8, 0.024],
        [2.15, -0.018],
        [2.6, -0.07],
        [3.15, -0.088],
      ],
      lig = (p) => {
        const a = Math.atan2(Math.abs(p.x - c.x), p.z - c.z);
        let i = 0;
        while (i < Hl.length - 2 && Hl[i + 1][0] < a) i++;
        const t = Math.min(1, (a - Hl[i][0]) / (Hl[i + 1][0] - Hl[i][0]));
        return p.y - eye.y - (Hl[i][1] * (1 - t) + Hl[i + 1][1] * t) * o.taille;
      };
    const RP = (i) => P(i),
      nrm = new Map(),
      qs = [];
    const acc = (i, n) => {
      if (!nrm.has(i)) nrm.set(i, V());
      nrm.get(i).add(n);
    };
    const hs = new Set(hd);
    for (let q = 0; q < quads.length; q += 4) {
      const k = [0, 1, 2, 3].map((j) => rv[quads[q + j]]);
      if (!k.every((i) => hs.has(i))) continue;
      const n = RP(k[2])
        .sub(RP(k[0]))
        .cross(RP(k[3]).sub(RP(k[1])));
      k.forEach((i) => acc(i, n));
      qs.push(k);
    }
    for (const n of nrm.values()) n.normalize();
    const crane = qs.filter((k) => k.every((i) => lig(RP(i)) > -0.012) && nrm.get(k[0]).dot(RP(k[0]).sub(c)) > 0),
      cs = [...new Set(crane.flat())];
    console.log('  skull', crane.length, 'faces');
    const HM = (p) => p.clone().sub(rest.head).applyQuaternion(W.head).add(pos.head);
    {
      const re = new Map(cs.map((i, k) => [i, k])),
        pp = cs.map((i) => HM(RP(i).addScaledVector(nrm.get(i), 0.0045))),
        uv = cs.flatMap((i) => [Math.min(1, Math.max(0, (lig(RP(i)) + 0.006) / 0.022)), 0]);
      ajoute(
        'calotte',
        pp,
        cs.map(() => [1, 1]),
        cs.map((_, k) => k),
        uv,
        crane.flatMap((k) => k.map((i) => re.get(i))),
      );
    }
    const tous = [...nrm.keys()].filter((i) => nrm.get(i).dot(RP(i).sub(c)) > -0.03).map((i) => [RP(i), nrm.get(i)]);
    const surf = (p) => {
      const near = [];
      for (const [q, n] of tous) {
        const d = q.distanceToSquared(p);
        if (near.length < 5 || d < near[near.length - 1][0]) {
          near.push([d, q, n]);
          near.sort((a, b) => a[0] - b[0]);
          if (near.length > 5) near.pop();
        }
      }
      const P_ = V(),
        N_ = V();
      let s = 0;
      for (const [d, q, n] of near) {
        const w = 1 / (d + 2e-5);
        P_.addScaledVector(q, w);
        N_.addScaledVector(n, w);
        s += w;
      }
      return [P_.divideScalar(s), N_.normalize()];
    };
    let g = o.graine || 7;
    const R = () => (g = (g * 16807) % 2147483647) / 2147483647;
    const air = crane.map((k) =>
        RP(k[0])
          .sub(RP(k[2]))
          .cross(RP(k[1]).sub(RP(k[3])))
          .length(),
      ),
      tot = air.reduce((a, b) => a + b, 0),
      X0 = 0.012,
      NN = 13,
      SEG = 0.0345 * o.taille,
      noeuds = [],
      norms = [];
    for (let s = 0; s < o.longs; s++) {
      let r = R() * tot,
        i = 0;
      while ((r -= air[i]) > 0 && i < air.length - 1) i++;
      const k = crane[i],
        u = R(),
        v = R();
      let p = V()
        .addScaledVector(RP(k[0]), (1 - u) * (1 - v))
        .addScaledVector(RP(k[1]), u * (1 - v))
        .addScaledVector(RP(k[2]), u * v)
        .addScaledVector(RP(k[3]), (1 - u) * v);
      if (lig(p) < 0.002) {
        s--;
        continue;
      }
      const cote = p.x > X0 ? 1 : -1,
        ep = 0.004 + R() * 0.012,
        L = [],
        N = [];
      let vu = false,
        dirP = V(cote * 0.5, 0.1, -0.6);
      for (let n = 0; n < NN; n++) {
        const [q, nn] = surf(p),
          d = p.clone().sub(q).dot(nn);
        const bas_ = q.y < eye.y - 0.055 * o.taille || vu;
        if (!bas_ || d < ep) {
          if (d < ep + 0.01 || n < 2) p = q.clone().addScaledVector(nn, ep + Math.min(0.008, n * 0.002));
        }
        if (q.y < eye.y - 0.04 * o.taille) vu = true;
        L.push(p.clone());
        N.push(nn.clone());
        const h = Math.max(0, (c.y + 0.07 * o.taille - p.y) / 0.11),
          D_ = V(
            cote * (0.62 - 0.45 * Math.min(1, h)) + (R() - 0.5) * 0.1,
            -0.12 - 1.1 * h,
            -0.62 * (1 - 0.55 * Math.min(1, h)) - 0.1,
          );
        if (!vu) {
          D_.addScaledVector(nn, -D_.dot(nn) * (D_.dot(nn) < 0 ? 1 : 0.0));
        } else D_.set(cote * 0.1 + (R() - 0.5) * 0.15, -1, -0.25 + (R() - 0.5) * 0.12);
        D_.normalize().lerp(dirP.normalize(), 0.45).normalize();
        dirP = D_;
        p = p.clone().addScaledVector(D_, SEG);
      }
      noeuds.push(...L.map(HM));
      norms.push(...N.map((n) => n.applyQuaternion(W.head)));
    }
    meches = { n: o.longs, k: NN, seg: SEG, noeuds, norms };
  }
  const tr = (n, p) => p.clone().sub(rest[n]).applyQuaternion(W[n]).add(pos[n]);
  const rep = {
    bassin: pos.spine05,
    cou: pos.neck02,
    tete: pos.head,
    oeilG: pos['eye.L'],
    oeilD: pos['eye.R'],
    epG: pos['upperarm01.L'],
    epD: pos['upperarm01.R'],
    coudeG: pos['lowerarm01.L'],
    coudeD: pos['lowerarm01.R'],
    mainG: pos['wrist.L'],
    mainD: pos['wrist.R'],
    genouG: pos['lowerleg01.L'],
    piedG: pos['foot.L'],
    spine1: pos.spine01,
  };
  const f = [0, 1, 0].map(() => 0);
  const Qh = W.head;
  return {
    parts,
    rep,
    meches,
    avant: V(0, 0, 1).applyQuaternion(Qh),
    haut: V(0, 1, 0).applyQuaternion(Qh),
    droite: V(1, 0, 0).applyQuaternion(Qh),
    sommets: sp,
  };
}
// seat belt: band pressed onto the clothes
function ceinture(r, a, b) {
  const vet = r.parts
      .filter((p) => p.mat == 'habit')
      .flatMap((p) => p.v)
      .filter((v) => v[3][1] > 0.0 && v[0].z > 0.12 && Math.abs(v[0].x - r.rep.bassin.x) < 0.19),
    n = 22,
    L = [],
    v = [],
    ix = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t;
    let z = 9;
    for (const [p] of vet) if (Math.abs(p.x - x) < 0.028 && Math.abs(p.y - y) < 0.028 && p.z < z) z = p.z;
    L.push(V(x, y, z < 9 ? z - 0.007 : NaN));
  }
  for (let i = 0; i <= n; i++)
    if (isNaN(L[i].z))
      L[i].z = (
        L.slice(i).find((p) => !isNaN(p.z)) ||
        L.slice(0, i)
          .reverse()
          .find((p) => !isNaN(p.z)) ||
        V(0, 0, a[2])
      ).z;
  L[0].z = Math.min(a[2], L[0].z);
  for (let k = 0; k < 6; k++)
    for (let i = 1; i < n; i++) L[i].z = Math.min(L[i].z, (L[i - 1].z + L[i + 1].z) / 2 + 0.001);
  L.forEach((p, i) => {
    const d = L[Math.min(n, i + 1)]
        .clone()
        .sub(L[Math.max(0, i - 1)])
        .normalize(),
      nn = V(0, 0, -1).addScaledVector(d, d.z).normalize(),
      w = d.clone().cross(nn).multiplyScalar(0.023),
      t = 1 - i / n;
    for (const s of [-1, 1])
      v.push([p.clone().addScaledVector(w, s), nn, [s * 0.5 + 0.5, (i / n) * 6], [0, Math.min(1, t * 1.1)]]);
    if (i < n) {
      const q = i * 2;
      ix.push(q, q + 1, q + 3, q, q + 3, q + 2);
    }
  });
  r.parts.push({ mat: 'sangle', v, ix });
}
// glasses: two curved lenses, frame and temples
function lunettes(r, mat) {
  const e = 0.0,
    X = r.droite,
    Y = r.haut,
    Z = r.avant,
    mid = r.rep.oeilG.clone().add(r.rep.oeilD).multiplyScalar(0.5),
    di = r.rep.oeilG.distanceTo(r.rep.oeilD) / 2,
    face = r.parts.find((p) => p.mat == 'peau').v.map((v) => v[0]),
    loc = (p) => {
      const q = p.clone().sub(mid);
      return [q.dot(X), q.dot(Y), q.dot(Z)];
    },
    F = face.map(loc);
  const nez = Math.max(...F.filter((p) => Math.abs(p[0]) < 0.012 && Math.abs(p[1] + 0.004) < 0.01).map((p) => p[2])),
    za = nez + 0.004,
    G = (x, y, z) => mid.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z),
    surf = (x, y) => za - 0.0 - 2.6 * x * x - 1.2 * y * y;
  const V1 = [],
    I1 = [],
    V2 = [],
    I2 = [];
  for (const s of [-1, 1]) {
    const cx = s * (di + 0.001),
      K = 26,
      forme = (a) => {
        const c = Math.cos(a),
          q = Math.sin(a);
        return [
          0.0275 * Math.sign(c) * Math.abs(c) ** 0.8,
          (q > 0 ? 0.0195 : 0.0225) * Math.sign(q) * Math.abs(q) ** 0.85 - 0.004,
        ];
      };
    const b = V1.length;
    V1.push([G(cx, -0.004, surf(cx, -0.004) + 0.002), Z.clone(), [0.5, 0.5], [1, 1]]);
    for (let i = 0; i <= K; i++) {
      const [x, y] = forme((i / K) * 2 * Math.PI),
        n = Z.clone()
          .addScaledVector(X, (cx + x) * 5.5)
          .addScaledVector(Y, y * 4)
          .normalize();
      V1.push([G(cx + x, y, surf(cx + x, y)), n, [0.5 + x / 0.055, 0.5 + y / 0.045], [1, 1]]);
      if (i) I1.push(b, b + i, b + i + 1);
    }
    for (let i = 0; i <= K; i++) {
      const [x, y] = forme((i / K) * 2 * Math.PI),
        l = Math.hypot(x, y),
        o = V2.length;
      const N = X.clone()
        .multiplyScalar(x / l)
        .addScaledVector(Y, y / l);
      for (const [k, z, nz] of [
        [1, 0.0015, 0.6],
        [1.09, 0.0005, 0.3],
        [1.07, -0.003, -0.6],
      ])
        V2.push([
          G(cx + x * k, y * k, surf(cx + x * k, y * k) + z),
          N.clone()
            .addScaledVector(Z, nz * 2)
            .normalize(),
          [0, 0],
          [1, 1],
        ]);
      if (i) for (let j = 0; j < 2; j++) I2.push(o - 3 + j, o + j, o + j + 1, o - 3 + j, o + j + 1, o - 2 + j);
    }
    const or = Math.max(
        ...F.filter((p) => p[2] < nez - 0.07 && p[2] > nez - 0.1 && Math.abs(p[1]) < 0.02).map((p) => Math.abs(p[0])),
      ),
      pts = [
        [cx + s * 0.028, 0.006, surf(cx + s * 0.028, 0)],
        [s * (or + 0.003), 0.006, za - 0.045],
        [s * (or + 0.004), 0.004, za - 0.1],
      ];
    for (let j = 0; j < 2; j++) {
      const A = pts[j],
        B = pts[j + 1];
      const o = V2.length;
      for (const p of [A, B])
        for (const [y, w] of [
          [0.0022, 0.0012],
          [-0.0022, 0.0012],
          [-0.0022, -0.0012],
          [0.0022, -0.0012],
        ])
          V2.push([G(p[0] + s * w, p[1] + y, p[2]), X.clone().multiplyScalar(s), [0, 0], [1, 1]]);
      for (let k = 0; k < 4; k++) {
        const a = o + k,
          b2 = o + ((k + 1) % 4);
        I2.push(a, b2, b2 + 4, a, b2 + 4, a + 4);
      }
    }
  }
  {
    const o = V2.length;
    for (const x of [-0.011, 0, 0.011])
      for (const y of [0.007, 0.003])
        V2.push([G(x, y, surf(0, 0) + 0.003 - Math.abs(x) * 0.15), Z.clone(), [0, 0], [1, 1]]);
    for (let j = 0; j < 2; j++)
      I2.push(o + j * 2, o + j * 2 + 1, o + j * 2 + 3, o + j * 2, o + j * 2 + 3, o + j * 2 + 2);
  }
  r.parts.push({ mat: mat, v: V1, ix: I1 }, { mat: 'monture', v: V2, ix: I2 });
}
const cfg = JSON.parse(fs.readFileSync(OUT + 'settings.json'));
const bufs = [],
  sortie = {};
let o_ = 0;
const put = (a) => {
  const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    p = (4 - (b.length % 4)) % 4;
  const r = [o_, a.length];
  bufs.push(b, Buffer.alloc(p));
  o_ += b.length + p;
  return r;
};
for (const k in cfg) {
  const c = cfg[k];
  console.log(k);
  const r = perso(c);
  if (c.ceinture) ceinture(r, ...c.ceinture);
  if (c.lunettes) lunettes(r, c.lunettes);
  const A = (p) => p.toArray().map((x) => +x.toFixed(4));
  console.log(
    '  landmarks',
    Object.entries(r.rep)
      .map(
        ([n, p]) =>
          n +
          ' ' +
          A(p)
            .map((x) => x.toFixed(2))
            .join(','),
      )
      .join(' | '),
  );
  const ps = [];
  const g = {};
  for (const p of r.parts) (g[p.mat] ??= []).push(p);
  for (const m in g) {
    const v = [],
      ix = [];
    for (const p of g[m]) {
      const b = v.length;
      v.push(...p.v);
      ix.push(...p.ix.map((i) => i + b));
    }
    const N = v.length;
    if (N > 65535) throw 'trop';
    const P = new Int16Array(N * 3),
      Nn = new Int8Array(N * 3),
      U = new Uint16Array(N * 2),
      W = new Uint8Array(N * 2);
    v.forEach(([p, n, u, w], i) => {
      P.set(
        p.toArray().map((x) => Math.round(x * 16000)),
        i * 3,
      );
      Nn.set(
        n.toArray().map((x) => Math.round((x || 0) * 127)),
        i * 3,
      );
      U.set(
        (m == 'sangle' ? [u[0], u[1] / 6] : u).map((x) => Math.round(Math.min(1, Math.max(0, x)) * 65535)),
        i * 2,
      );
      W.set(
        w.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)),
        i * 2,
      );
    });
    ps.push({ mat: m, p: put(P), n: put(Nn), u: put(U), w: put(W), i: put(Uint16Array.from(ix)) });
    console.log('  ', m, N, 'vertices', ix.length / 3, 'triangles');
  }
  const s = {
    parts: ps,
    rep: Object.fromEntries(Object.entries(r.rep).map(([a, b]) => [a, A(b)])),
    avant: A(r.avant),
    haut: A(r.haut),
  };
  if (r.meches) {
    const m = r.meches,
      a = new Int16Array(m.noeuds.length * 3),
      b = new Int8Array(m.norms.length * 3);
    m.noeuds.forEach((p, i) =>
      a.set(
        p.toArray().map((x) => Math.round(x * 16000)),
        i * 3,
      ),
    );
    m.norms.forEach((p, i) =>
      b.set(
        p.toArray().map((x) => Math.round(x * 127)),
        i * 3,
      ),
    );
    s.meches = { n: m.n, k: m.k, seg: +m.seg.toFixed(5), p: put(a), q: put(b) };
  }
  sortie[k] = s;
  // skin: only the visible areas are kept, the rest becomes plain
  const T = 2048,
    raw = spawnSync(
      'ffmpeg',
      ['-v', 'error', '-i', D + '/skins/' + c.peau + '.jpg', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
      { maxBuffer: 1e8 },
    ).stdout,
    mk = new Uint8Array(T * T),
    pe = r.parts.find((p) => p.mat == 'peau');
  for (let t = 0; t < pe.ix.length; t += 3) {
    const [a, b, d] = [0, 1, 2].map((j) => {
      const u = pe.v[pe.ix[t + j]][2];
      return [u[0] * T, (1 - u[1]) * T];
    });
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0])) - 6),
      x1 = Math.min(T - 1, Math.ceil(Math.max(a[0], b[0], d[0])) + 6),
      y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1])) - 6),
      y1 = Math.min(T - 1, Math.ceil(Math.max(a[1], b[1], d[1])) + 6);
    if ((x1 - x0) * (y1 - y0) > 4e4) continue;
    for (let y = y0; y <= y1; y++) mk.fill(1, y * T + x0, y * T + x1 + 1);
  }
  const uni = c.teint || [205, 160, 130];
  for (let i = 0; i < T * T; i++) if (!mk[i]) raw.set(uni, i * 3);
  spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-s',
      T + 'x' + T,
      '-i',
      '-',
      '-q:v',
      '5',
      OUT + k + '_peau.jpg',
    ],
    { input: raw },
  );
  for (const [f, m] of c.images) {
    const [n, flt] = m.split('|');
    const w = n.endsWith('.webp'),
      t = w ? OUT + 'tmp.png' : OUT + k + '_' + n,
      r = spawnSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        D + '/' + f,
        '-vf',
        flt || 'null',
        ...(w ? ['-pix_fmt', 'rgba'] : ['-q:v', '5']),
        t,
      ]);
    if (w) {
      spawnSync('cwebp', ['-quiet', '-q', '82', '-alpha_q', '85', t, '-o', OUT + k + '_' + n]);
      fs.rmSync(t, { force: true });
    }
    if (r.status) console.log(String(r.stderr));
  }
}
if (manque.length) console.log('missing shapes', [...new Set(manque)].join(' '));
fs.writeFileSync(OUT + 'people.bin', Buffer.concat(bufs));
fs.writeFileSync(OUT + 'people.json', JSON.stringify(sortie));
for (const f of fs.readdirSync(OUT)) console.log(f, ((fs.statSync(OUT + f).size / 1024) | 0) + 'k');
