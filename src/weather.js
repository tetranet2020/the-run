// ---------- Weather ----------
// cov: clouds, dk: darkness, fog: density, rain, snow, wind, light: remaining sunlight, bolt: lightning
const METEO = {
  soleil: { n: tr('Clear'), cov: 0.34, dk: 0, fog: 0.00016, rain: 0, snow: 0, wind: 0.25, light: 1, bolt: 0, k: 0 },
  nuages: {
    n: tr('Cloudy'),
    cov: 0.6,
    dk: 0.25,
    fog: 0.0003,
    rain: 0,
    snow: 0,
    wind: 0.45,
    light: 0.55,
    bolt: 0,
    k: 0.12,
  },
  brume: {
    n: tr('Fog'),
    cov: 0.55,
    dk: 0.15,
    fog: 0.0115,
    rain: 0,
    snow: 0,
    wind: 0.08,
    light: 0.35,
    bolt: 0,
    k: 0.96,
  },
  pluie: {
    n: tr('Rain'),
    cov: 0.82,
    dk: 0.8,
    fog: 0.0018,
    rain: 0.62,
    snow: 0,
    wind: 0.5,
    light: 0.1,
    bolt: 0,
    k: 0.55,
  },
  tempete: { n: tr('Storm'), cov: 0.94, dk: 1, fog: 0.003, rain: 1, snow: 0, wind: 1.25, light: 0.02, bolt: 1, k: 0.7 },
  neige: {
    n: tr('Snow'),
    cov: 0.8,
    dk: 0.14,
    fog: 0.0034,
    rain: 0,
    snow: 0.75,
    wind: 0.4,
    light: 0.14,
    bolt: 0,
    k: 0.72,
  },
  blizzard: {
    n: tr('Blizzard'),
    cov: 0.92,
    dk: 0.16,
    fog: 0.0125,
    rain: 0,
    snow: 1,
    wind: 1.2,
    light: 0.05,
    bolt: 0,
    k: 0.97,
  },
};
const MKEYS = ['auto', ...Object.keys(METEO)];
let choix = 'auto';
const N_ = { ...METEO.soleil },
  Wx = { wet: 0, snow: 0, gust: 0.3, flash: 0, next: 6, bolt: null, off: [0, 0, 0], name: '', till: 0, cur: 'soleil' };
const PROB = MONDE
  ? [
      ['soleil', 'soleil', 'nuages', 'soleil', 'tempete'],
      ['nuages', 'pluie', 'soleil', 'brume', 'tempete'],
      ['soleil', 'neige', 'nuages', 'soleil', 'blizzard'],
      ['soleil', 'nuages', 'neige', 'soleil', 'pluie'],
    ]
  : [
      ['soleil', 'soleil', 'nuages', 'pluie', 'tempete'],
      ['soleil', 'nuages', 'soleil', 'tempete', 'pluie'],
      ['brume', 'pluie', 'nuages', 'soleil', 'tempete'],
      ['neige', 'blizzard', 'soleil', 'neige', 'nuages'],
      ['pluie', 'tempete', 'nuages', 'brume', 'pluie'],
    ];
function wantMeteo(s, t) {
  if (choix != 'auto') return choix;
  if (t > Wx.till) {
    const k = clamp(floor((s + 300) / SL), 0, NS - 1);
    let n;
    do n = PROB[k][(Math.random() * 5) | 0];
    while (n == Wx.cur && Math.random() < 0.7);
    Wx.cur = t < 1 ? 'soleil' : n;
    Wx.till = t + (t < 1 ? 22 : 26 + Math.random() * 16);
  }
  return Wx.cur;
}
function precip(kind, n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4).map(() => Math.random());
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = 0;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uOff: v3(), uRel: v3(), uC: v3(), uCol: col3(), uA: fl(1), uTime: UN.uTime },
      vertexShader: `attribute vec4 aR;uniform vec3 uOff,uRel,uC;uniform float uTime;varying vec2 q;varying float vA;
  void main(){vec3 B=${kind ? 'vec3(46.,24.,46.)' : 'vec3(40.,24.,40.)'};vec3 p=mod(aR.xyz*B+uOff*(.85+.3*aR.w)-uC,B)-.5*B+uC;${kind ? 'p+=.5*vec3(sin(uTime*1.7+aR.w*40.),sin(uTime*1.1+aR.x*30.),cos(uTime*1.4+aR.y*40.));' : ''}
  vec3 st=uRel*${kind ? '.0075' : '.013'}*(.7+.6*aR.w);vec3 toC=normalize(uC-p);float w=${kind ? '.012+.020*aR.w' : '.0032+.0028*aR.w'};float L=length(st);vec3 ax=L>.001?st/L:vec3(0,1,0);vec3 sd=normalize(cross(ax,toC)+1e-5);vec3 P=p+sd*w*position.x+ax*(L*.5+w)*position.y;float D=length(uC-p);vA=smoothstep(.8,3.,D)*smoothstep(21.,13.,D)*${kind ? 'min(1.,.35+.045/(L+.03))' : '(.55+.45*aR.x)'};q=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  float px=w*projectionMatrix[1][1]*420./gl_Position.w;vA*=clamp(px*1.6,.25,1.);}`,
      fragmentShader: `uniform vec3 uCol;uniform float uA;varying vec2 q;varying float vA;void main(){float a=${kind ? 'smoothstep(1.,.15,abs(q.x))*smoothstep(1.,.3,abs(q.y))' : '(1.-abs(q.x)*.7)*(1.-q.y*q.y)'};gl_FragColor=vec4(uCol,a*vA*uA);}`,
    }),
  );
  m.frustumCulled = false;
  m.layers.set(1);
  m.renderOrder = 5;
  scene.add(m);
  return m;
}
const rainM = precip(0, 15000),
  snowM = precip(1, 17000);
// Distant curtains of rain or snow
const veil = new THREE.Mesh(
  new THREE.CylinderGeometry(34, 34, 60, 40, 1, true),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: { uTime: UN.uTime, uA: fl(0), uS: fl(0), uCol: col3(), uWind: UN.uWind },
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;uniform float uTime,uA,uS;uniform vec3 uCol;${NOISE}void main(){vec2 p=q*vec2(260.,mix(5.,60.,uS));p.x+=p.y*mix(.6,.8,uS)*.6;float a=ns(p+vec2(0.,uTime*mix(16.,14.,uS)))*ns(p*vec2(1.7,1.4)+vec2(5.,uTime*mix(22.,19.,uS)));a=smoothstep(.36,.80,a);float g=.5+.8*ns(vec2(q.x*14.+uTime*.7,q.y*2.));gl_FragColor=vec4(uCol,a*g*uA*smoothstep(.0,.25,q.y)*smoothstep(1.,.7,q.y));}`,
  }),
);
veil.frustumCulled = false;
veil.layers.set(1);
veil.renderOrder = 4;
scene.add(veil);
// Soft particles: smoke, spray, powder snow, sparks
const NPt = 1400,
  ptG = new THREE.BufferGeometry();
ptG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPt * 3), 3).setUsage(THREE.DynamicDrawUsage));
ptG.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(NPt * 4), 4).setUsage(THREE.DynamicDrawUsage));
ptG.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(NPt * 2), 2).setUsage(THREE.DynamicDrawUsage));
const ptM = new THREE.Points(
  ptG,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uH: fl(800) },
    vertexShader:
      'attribute vec4 aC;attribute vec2 aS;uniform float uH;varying vec4 vC;varying float k;void main(){vC=aC;k=aS.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=clamp(aS.x*uH*projectionMatrix[1][1]/max(gl_Position.w,.1),1.,420.);}',
    fragmentShader: `varying vec4 vC;varying float k;${NOISE}void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float a=k>.5?1.:pow(1.-r,1.6)*(.45+.9*ns(d*2.6+vC.a*31.+k*50.));gl_FragColor=vec4(vC.rgb,vC.a*a);}`,
  }),
);
ptM.frustumCulled = false;
ptM.layers.set(1);
ptM.renderOrder = 6;
scene.add(ptM);
function setParts(list) {
  const n = min(NPt, list.length),
    p = ptG.attributes.position,
    c = ptG.attributes.aC,
    s = ptG.attributes.aS;
  for (let i = 0; i < n; i++) {
    const e = list[i];
    p.array.set(e.p, i * 3);
    c.array.set([e.c[0], e.c[1], e.c[2], e.a], i * 4);
    s.array[i * 2] = e.sz;
    s.array[i * 2 + 1] = e.h;
  }
  p.needsUpdate = c.needsUpdate = s.needsUpdate = true;
  ptG.setDrawRange(0, n);
  ptM.material.uniforms.uH.value = renderer.domElement.height / 2;
}
// Lightning: a jagged branching line
const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 34, 48), fog: false, transparent: true });
let boltMesh = null;
function strike(s) {
  const p = path(s + 500 + Math.random() * 900, (Math.random() - 0.5) * 1300),
    M = new Mesh(),
    go = (a, n, w, sp) => {
      for (let i = 0; i < n; i++) {
        const b = [
          a[0] + (Math.random() - 0.5) * sp,
          a[1] - (900 / 26) * (0.7 + Math.random() * 0.6),
          a[2] + (Math.random() - 0.5) * sp,
        ];
        M.tube(a, b, w, w * 0.94, [1, 1, 1], 0, 4);
        if (Math.random() < 0.16 && w > 1) go(b, (n * 0.35) | 0, w * 0.45, sp * 1.7);
        a = b;
        w *= 0.965;
        if (b[1] < p.y - 60) break;
      }
    };
  go([p.x, p.y + 900, p.z], 40, 2.6, 46);
  if (boltMesh) {
    scene.remove(boltMesh);
    boltMesh.geometry.dispose();
  }
  boltMesh = new THREE.Mesh(parts(M)[0].g, boltMat);
  boltMesh.frustumCulled = false;
  scene.add(boltMesh);
  const d = hypot(p.x - camera.position.x, p.z - camera.position.z);
  Wx.bolt = 0;
  Snd.thunder(d / 340, clamp(1.2 - d / 1700, 0.3, 1));
}
const camV = new V3(),
  camP = new V3();
function meteoStep(dt, s, t) {
  const w = METEO[wantMeteo(s, t)],
    k = 1 - exp(-dt * (t < 0.5 ? 1e3 : 0.26));
  for (const q in N_) if (typeof N_[q] == 'number') N_[q] = mix(N_[q], w[q], k);
  if (Wx.name != w.n) {
    Wx.name = w.n;
    $('me').textContent = w.n;
  }
  const night = UN.uNight.value;
  Wx.wet = clamp(
    Wx.wet + dt * (N_.rain > 0.05 ? N_.rain * 0.16 : -0.022) + (N_.snow > 0.1 ? -dt * 0.03 : 0),
    night * 0.35,
    1,
  );
  Wx.snow = clamp(Wx.snow + dt * (N_.snow > 0.05 ? N_.snow * 0.07 : -0.03 - (N_.rain > 0.1 ? 0.08 : 0)), 0, 1);
  const g = 0.5 + 0.5 * sin(t * 0.31) * sin(t * 0.83 + 1) + 0.25 * sin(t * 2.1);
  Wx.gust = damp(Wx.gust, N_.wind * (0.45 + 0.9 * max(0, g)), 2.5, dt);
  if (N_.bolt > 0.5) {
    Wx.next -= dt;
    if (Wx.next < 0) {
      Wx.next = 3.5 + Math.random() * 8;
      strike(s);
    }
  }
  if (Wx.bolt != null) {
    Wx.bolt += dt;
    const b = Wx.bolt;
    Wx.flash = b < 0.06 ? 1 : b < 0.12 ? 0.25 : b < 0.2 ? 0.85 : max(0, 0.55 - (b - 0.2) * 1.5);
    boltMat.opacity = b < 0.45 ? 1 : 0;
    if (boltMesh) boltMesh.visible = b < 0.45 && !(b > 0.07 && b < 0.12);
    if (b > 0.7) {
      Wx.bolt = null;
      Wx.flash = 0;
    }
  }
}
const SKC = 0.055; // scale between sky and sunlight
function light(s, focus, dt) {
  const [a, b, t] = stageF(s),
    A = STAGES[a],
    B = STAGES[b],
    m = (k) => mix(A[k], B[k], t),
    e0 = m('el'),
    el = ((e0 > 2 ? mix(e0, max(e0, 32), (1 - N_.light) * 0.85) : e0) * PI) / 180,
    az = (m('az') * PI) / 180,
    tb = m('turb') * (1 + N_.k * 1.5),
    S = [sin(az) * cos(el), sin(el), -cos(az) * cos(el)],
    night = sm(2, -7, m('el'));
  const o = [0, RE + 60, 0],
    T = S[1] > -0.02 ? trans(o, S, tb) : [0, 0, 0],
    cl = N_.light;
  const moon = norm([0.45, 0.55, -0.7]);
  let sc = T.map((x) => x * 4.6 * cl);
  const mo = [0.17, 0.22, 0.34].map((x) => x * (0.25 + 0.75 * cl));
  sc = mix3(sc, mo, night);
  const L = night > 0.5 ? moon : S;
  UN.uSun.value.set(...L);
  UN.uSunC.value.setRGB(...sc);
  sun.color.setRGB(...sc);
  sun.intensity = 1 + Wx.flash * 0;
  skyU.uS.value.set(...S);
  skyU.uMoon.value.set(...moon);
  skyU.uSL.value.setRGB(...T.map((x) => x * 3.6));
  skyU.uTb.value = tb;
  skyU.uCov.value = N_.cov;
  skyU.uDk.value = N_.dk;
  UN.uNight.value = night;
  const off = skyU.uOff.value;
  off.x -= UN.uWind.value.x * dt * (12 + N_.wind * 60);
  off.z -= UN.uWind.value.y * dt * (12 + N_.wind * 60);
  const hd = norm([S[0] + 0.001, 0.05, S[2]]),
    h1 = atmo(norm([-S[0] * 0.4 + 0.5, 0.06, -abs(S[2]) - 0.4]), S, tb),
    h2 = atmo(hd, S, tb),
    z = atmo([0, 1, 0], S, tb);
  const gl = dot(z, [0.3, 0.5, 0.2]) * 0.75 + dot(T, [0.3, 0.5, 0.2]) * 0.3,
    gr = [0.92, 0.98, 1.05].map((x) => x * gl * (1 - 0.6 * N_.dk) * 0.95);
  const o1 = 1 - cl,
    nt = [0.04, 0.036, 0.058].map((x) => x * (1 + N_.cov * 0.6));
  UN.uFogA.value.setRGB(...mix3(mix3(h1, gr, sm(0.0, 0.85, o1)), nt, night));
  UN.uFogS.value.setRGB(
    ...mix3(
      mix3(
        h2.map((x) => min(x, 2.2)),
        gr,
        sm(0, 0.75, o1),
      ),
      nt,
      night,
    ),
  );
  UN.uFogD.value = MONDE
    ? N_.fog * mix(0.22, 1, sm(0.0002, 0.0016, N_.fog))
    : N_.fog * (a == 2 ? 1.6 : 1) +
      (a == 2 || b == 2 ? 0.0006 * (1 - abs(clamp((s - SL * 2.5) / (SL * 0.6), -1, 1))) : 0);
  UN.uFogH.value = mix(420, 150, N_.k);
  dome.material.uniforms.uFogK.value = N_.k * 0.96;
  UN.uWet.value = Wx.wet;
  UN.uRain.value = N_.rain;
  UN.uSnow.value = Wx.snow;
  UN.uGust.value = Wx.gust;
  UN.uFlash.value = Wx.flash * (night > 0.5 ? 0.9 : 0.6);
  UN.uStorm.value = sm(0.4, 1.2, N_.wind);
  scene.environmentIntensity = 1 + Wx.flash * 3;
  renderer.setClearColor(UN.uFogA.value, 1);
  const st = (176 / 4096) * 4,
    q = new V3(...L),
    lx = norm(cross([0, 1, 0], L)),
    ly = cross(L, lx),
    fx = round(dot(focus, lx) / st) * st,
    fy = round(dot(focus, ly) / st) * st,
    fz = dot(focus, L);
  const c = [0, 1, 2].map((i) => lx[i] * fx + ly[i] * fy + L[i] * fz);
  sun.target.position.set(...c);
  sun.position.set(...c).addScaledVector(q, 330);
  sun.target.updateMatrixWorld();
  sun.updateMatrixWorld();
  expo.uniforms.get('ex').value = m('ex') * mix(1, 1.45, N_.dk * (1 - night)) * mix(1, 1.1, 1 - cl) * 0.88;
}
function precipView(dt) {
  camV.copy(camera.position).sub(camP).divideScalar(max(dt, 0.004));
  camP.copy(camera.position);
  if (camV.length() > 200) camV.set(0, 0, 0);
  const wd = UN.uWind.value,
    amb = UN.uFogA.value.clone().lerp(UN.uFogS.value, 0.3);
  for (const [m, a, fall, n, wk] of [
    [rainM, N_.rain, -9.5, 15000, 7],
    [snowM, N_.snow, -1.7, 17000, 9],
  ]) {
    const u = m.material.uniforms,
      v = new V3(wd.x * Wx.gust * wk, fall, wd.y * Wx.gust * wk);
    u.uOff.value.addScaledVector(v, dt);
    u.uRel.value.copy(v).sub(camV);
    u.uC.value.copy(camera.position);
    u.uCol.value
      .copy(amb)
      .multiplyScalar(m === rainM ? 1.7 : 1.25)
      .addScalar(m === rainM ? 0.05 : 0.1)
      .multiplyScalar(1 + Wx.flash);
    u.uA.value = m === rainM ? 0.62 : 0.95;
    m.geometry.instanceCount = a < 0.02 ? 0 : (n * min(1, a * 1.1)) | 0;
    m.visible = a >= 0.02;
  }
  veil.position.copy(camera.position);
  veil.position.y -= 6;
  const r = max(N_.rain, N_.snow);
  veil.visible = r > 0.05;
  veil.material.uniforms.uA.value = r * 0.2;
  veil.material.uniforms.uS.value = N_.snow > N_.rain ? 1 : 0;
  veil.material.uniforms.uCol.value.copy(amb).multiplyScalar(1.5).addScalar(0.02);
}
