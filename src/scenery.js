// ---------- Scenery ----------
const C = (h) => lin(h),
  BLK = [0.012, 0.012, 0.014],
  DRK = [0.035, 0.036, 0.04];
let MAT = {};
// Turns our own Mesh into one Three.js geometry per material; UVs projected in metres
function parts(M) {
  const by = {};
  for (let i = 0; i < M.i.length; i += 3) {
    let a = M.i[i] * 12,
      b = M.i[i + 1] * 12,
      c = M.i[i + 2] * 12;
    const V = M.v,
      id = V[a + 9],
      g = (k) => [V[k], V[k + 1], V[k + 2]],
      n = cross(sub(g(b), g(a)), sub(g(c), g(a)));
    if (
      n[0] * (V[a + 3] + V[b + 3] + V[c + 3]) +
        n[1] * (V[a + 4] + V[b + 4] + V[c + 4]) +
        n[2] * (V[a + 5] + V[b + 5] + V[c + 5]) <
      0
    )
      [b, c] = [c, b];
    (by[id] ??= []).push(a / 12, b / 12, c / 12);
  }
  return Object.entries(by).map(([id, ix]) => {
    const mp = new Map(),
      p = [],
      n = [],
      c = [],
      u = [],
      idx = ix.map((k) => {
        if (!mp.has(k)) {
          mp.set(k, mp.size);
          const v = M.v.slice(k * 12, k * 12 + 12);
          p.push(v[0], v[1], v[2]);
          n.push(v[3], v[4], v[5]);
          c.push(v[6], v[7], v[8]);
          const a = v.slice(3, 6).map(abs);
          if (v[10] || v[11]) u.push(v[10], v[11]);
          else if (a[1] > a[0] && a[1] > a[2]) u.push(v[0], v[2]);
          else if (a[0] > a[2]) u.push(v[2], v[1]);
          else u.push(v[0], v[1]);
        }
        return mp.get(k);
      });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(idx);
    return { id: +id, g };
  });
}
// Grass blades and lavender: real geometry
function blades(R, n, h, w, spread, lo, hi, lav) {
  const p = [],
    c = [],
    nn = [],
    ix = [];
  for (let i = 0; i < n; i++) {
    const a = R() * 6.3,
      r = sqrt(R()) * spread,
      x = cos(a) * r,
      z = sin(a) * r,
      f = R() * 6.3,
      H = h * (0.55 + R() * 0.6),
      b = lav ? 0.1 + R() * 0.12 : 0.15 + R() * 0.45,
      k = 0.75 + R() * 0.5,
      S = lav ? 4 : 3;
    const o = p.length / 3;
    for (let j = 0; j <= S; j++) {
      const t = j / S,
        ww = lav ? (t < 0.6 ? w * 0.35 : w * 1.5 * (1.1 - t) * 2) : w * (1 - t * t * 0.95),
        bx = cos(f) * b * H * t * t,
        bz = sin(f) * b * H * t * t;
      for (const s of [-1, 1]) {
        p.push(x + bx - sin(f) * ww * s, H * t * (1 - b * 0.25 * t), z + bz + cos(f) * ww * s);
        const q = lav ? (t < 0.55 ? lo : hi) : mix3(lo, hi, t);
        c.push(...q.map((v) => v * k * (0.45 + 0.55 * t)));
        nn.push(...norm([cos(f) * 0.35, 1, sin(f) * 0.35]));
      }
      if (j) {
        const q = o + j * 2;
        ix.push(q - 2, q - 1, q, q - 1, q + 1, q);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
}
function boulder(sd) {
  let g = new THREE.IcosahedronGeometry(1, 14);
  g = mergeVertices(g.deleteAttribute('normal') && (g.deleteAttribute('uv'), g));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const n = norm([p.getX(i), p.getY(i), p.getZ(i)]),
      q = (f, o) => fb(n[0] * f + o + sd, n[2] * f + n[1] * f * 1.3 + o);
    let r = 0.72 + 0.55 * q(1.3, 9) + 0.22 * ridge(n[0] * 2.2 + sd, n[1] * 2.4 + n[2] * 2) + 0.07 * q(7, 3);
    for (let k = 0; k < 5; k++) {
      const a = sd * 9 + k * 2.4,
        d = [cos(a), 0.5 * sin(a * 2.3), sin(a)],
        l = dot(n, norm(d));
      if (l > 0.55) r = min(r, (0.66 + 0.05 * q(6, k)) / l);
    }
    p.setXYZ(i, n[0] * r * 1.15, n[1] * r * 0.85, n[2] * r);
  }
  g.computeVertexNormals();
  return g;
}
// Trees generated with ez-tree, plus a baked image version for the distance
const SPEC = {
  pin: {
    o: {
      seed: 11,
      type: 'deciduous',
      branch: {
        levels: 3,
        angle: { 1: 52, 2: 58, 3: 55 },
        children: { 0: 8, 1: 5, 2: 4 },
        force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.012 },
        gnarliness: { 0: 0.05, 1: 0.14, 2: 0.18, 3: 0.05 },
        length: { 0: 36, 1: 15, 2: 7, 3: 3.2 },
        radius: { 0: 1.25, 1: 0.55, 2: 0.6, 3: 0.6 },
        sections: { 0: 8, 1: 5, 2: 3, 3: 2 },
        segments: { 0: 7, 1: 5, 2: 3, 3: 3 },
        start: { 1: 0.84, 2: 0.35, 3: 0.2 },
        taper: { 0: 0.35, 1: 0.6, 2: 0.7, 3: 0.7 },
        twist: { 0: 0, 1: 0, 2: 0, 3: 0 },
      },
      leaves: { type: 'pine', billboard: 'double', angle: 50, count: 7, start: 0.15, size: 4.3, sizeVariance: 0.4 },
    },
    bark: 'pine',
    leaf: 'pine',
    h: 11,
    flat: 0.62,
    tint: [0.62, 0.8, 0.42],
  },
  rouge: {
    p: 'Ash Medium',
    c: { 0: 6, 1: 4, 2: 3 },
    n: 9,
    sz: 3.9,
    bark: 'oak',
    leaf: 'ash',
    h: 12,
    tint: [1.75, 0.5, 0.16],
  },
  dore: { p: 'Aspen Medium', n: 8, sz: 3.6, bark: 'birch', leaf: 'aspen', h: 13, tint: [1.75, 0.98, 0.2] },
  chene: {
    p: 'Oak Medium',
    c: { 0: 6, 1: 4, 2: 3 },
    n: 8,
    sz: 4.2,
    bark: 'oak',
    leaf: 'oak',
    h: 12,
    tint: [1.15, 0.62, 0.24],
  },
  olive: { p: 'Oak Small', n: 10, sz: 3.2, bark: 'oak', leaf: 'ash', h: 5, tint: [0.86, 0.92, 0.66] },
  sapin: {
    p: 'Pine Medium',
    c: { 0: 64 },
    n: 9,
    sz: 3.6,
    bark: 'pine',
    leaf: 'pine',
    h: 15,
    tint: [0.42, 0.56, 0.44],
    snow: 1,
  },
  cypres: {
    p: 'Pine Small',
    c: { 0: 110 },
    n: 9,
    sz: 3.0,
    len: 0.24,
    bark: 'pine',
    leaf: 'pine',
    h: 10,
    tint: [0.4, 0.52, 0.28],
  },
  buisson: { p: 'Bush 1', n: 6, sz: 2.6, bark: 'oak', leaf: 'oak', h: 1.7, tint: [0.62, 0.74, 0.36] },
};
function buildTree(k) {
  const s = SPEC[k],
    t = new Tree();
  const j = structuredClone(s.o || TreePreset[s.p]);
  j.bark = { type: 'oak', tint: 0xffffff, flatShading: false, textured: true, textureScale: { x: 1, y: 1 } };
  j.trellis = { enabled: false };
  if (!s.o) {
    if (s.c) Object.assign(j.branch.children, s.c);
    j.leaves.count = s.n;
    j.leaves.size = s.sz;
    for (const q in j.branch.segments) j.branch.segments[q] = min(j.branch.segments[q], [8, 5, 3, 3][q]);
    for (const q in j.branch.sections) j.branch.sections[q] = min(j.branch.sections[q], [9, 5, 3, 2][q]);
    if (s.len) j.branch.length[1] *= s.len;
  }
  j.leaves.tint = 0xffffff;
  j.leaves.alphaTest = 0.4;
  t.loadFromJson(j);
  const b = t.branchesMesh.geometry,
    l = t.leavesMesh.geometry,
    bx = new THREE.Box3()
      .setFromBufferAttribute(l.attributes.position)
      .union(new THREE.Box3().setFromBufferAttribute(b.attributes.position));
  const sc = s.h / bx.max.y,
    m = new THREE.Matrix4().makeScale(sc, sc * 1, sc);
  for (const g of [b, l]) {
    g.applyMatrix4(m);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
  }
  l.computeBoundingBox();
  const c = l.boundingBox.getCenter(new V3()),
    e = l.boundingBox.getSize(new V3()).multiplyScalar(0.5);
  const p = l.attributes.position,
    n = l.attributes.normal,
    cl = new Float32Array(p.count * 3);
  if (s.flat) for (let i = 0; i < p.count; i++) p.setY(i, c.y + (p.getY(i) - c.y) * s.flat);
  for (let i = 0; i < p.count; i++) {
    const d = [(p.getX(i) - c.x) / e.x, ((p.getY(i) - c.y) / e.y) * (s.flat ? 1.6 : 1), (p.getZ(i) - c.z) / e.z],
      r = hypot(...d),
      q = norm([d[0], d[1] * 0.8 + 0.35, d[2]]);
    n.setXYZ(i, ...q);
    const ao = clamp(0.28 + 0.62 * r + 0.22 * d[1], 0.25, 1.1);
    cl.set([ao, ao, ao], i * 3);
  }
  l.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  if (s.flat) b.computeBoundingBox();
  l.computeBoundingBox();
  const R = max(e.x, e.z, 1) * 1.04;
  return { b, l, R, H: l.boundingBox.max.y * 1.03 };
}
const SWAY = `{float hh_=max(position.y,0.);vec3 ip_=vec3(0.);
#ifdef USE_INSTANCING
ip_=instanceMatrix[3].xyz;
#endif
float f_=sin(uTime*(1.6+uGust*1.6)+ip_.x*.11+ip_.z*.13)+.5*sin(uTime*4.1+ip_.x+position.x*1.7);float a_=SWK*hh_*(.25+uGust*2.2)*(1.+.6*f_);transformed.x+=uWind.x*a_+sin(uTime*9.+position.z*5.+ip_.x)*.02*uGust*step(.6,SWK*50.);transformed.z+=uWind.y*a_;}`;
const TRANSL = `totalEmissiveRadiance+=diffuseColor.rgb*uSunC*(1.-uNight)*pow(max(dot(normalize(vWP-cameraPosition),uSun),0.),4.)*.16;`;
async function buildTrees() {
  const im = {};
  await Promise.all(
    ['pine', 'ash', 'aspen', 'oak'].map(async (k) => {
      const t = await loadT(TEX.leaf[k], 1);
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      im[k] = t;
    }),
  );
  const bk = {};
  await Promise.all(
    ['pine', 'oak', 'birch'].map(async (k) => {
      bk[k] = [await loadT(TEX.bark[k], 1), await loadT(TEX.barkN[k])];
    }),
  );
  const out = {};
  for (const k in SPEC) {
    const s = SPEC[k],
      t = buildTree(k),
      tint = new THREE.Color(...s.tint);
    const leaf = patch(
        new THREE.MeshStandardMaterial({
          map: im[s.leaf],
          color: tint,
          vertexColors: true,
          alphaTest: 0.38,
          side: THREE.DoubleSide,
          roughness: 0.82,
          envMapIntensity: 0.7,
        }),
        {
          upK: 'mix(wN.y,.50,.6)+.8*(ns(vWP.xz*1.3+vWP.y*1.9)-.5)',
          key: 'leaf' + (s.snow || 0),
          vb: SWAY.replaceAll('SWK', '.010'),
          emi: TRANSL,
          end: 'normal=normalize(vNormal);wN=inverseTransformDirection(normal,viewMatrix);',
          snowS: s.snow ? '.62' : '0.',
        },
      ),
      bark = patch(new THREE.MeshStandardMaterial({ map: bk[s.bark][0], normalMap: bk[s.bark][1], roughness: 0.95 }), {
        key: 'bark',
        vb: SWAY.replaceAll('SWK', '.010'),
      });
    // bake the distant image
    const rt = new THREE.WebGLRenderTarget(512, 512, {
        type: THREE.HalfFloatType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        samples: 4,
        anisotropy: 4,
      }),
      S = new THREE.Scene();
    S.add(
      new THREE.Mesh(
        t.l,
        new THREE.MeshBasicMaterial({
          map: im[s.leaf],
          color: tint,
          vertexColors: true,
          alphaTest: 0.4,
          side: THREE.DoubleSide,
        }),
      ),
      new THREE.Mesh(t.b, new THREE.MeshBasicMaterial({ map: bk[s.bark][0] })),
    );
    const cam = new THREE.OrthographicCamera(-t.R, t.R, t.H, 0, -60, 60);
    cam.position.z = 0;
    const cc = new THREE.Color();
    renderer.getClearColor(cc);
    renderer.setClearColor(new THREE.Color(...s.tint).multiplyScalar(0.1), 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(S, cam);
    renderer.setRenderTarget(null);
    renderer.setClearColor(cc, 1);
    const g = new THREE.PlaneGeometry(2 * t.R, t.H);
    g.translate(0, t.H / 2, 0);
    const imp = patch(
      new THREE.MeshStandardMaterial({
        map: rt.texture,
        alphaTest: 0.33,
        roughness: 0.9,
        envMapIntensity: 0.7,
        side: THREE.DoubleSide,
      }),
      {
        upK: 'mix(wN.y,.50,.6)+.8*(ns(vWP.xz*1.3+vWP.y*1.9)-.5)',
        key: 'imp' + (s.snow || 0),
        vn: `vec2 fd_=normalize(cameraPosition.xz-instanceMatrix[3].xz);vec3 rt_=vec3(fd_.y,0.,-fd_.x);objectNormal=normalize(rt_*position.x*${(1.3 / t.R).toFixed(3)}+vec3(fd_.x,0.,fd_.y)*.75+vec3(0.,(uv.y-.45)*1.3+.2,0.));`,
        vb: 'transformed=rt_*position.x+vec3(0.,position.y,0.);',
        emi: TRANSL,
        end: 'normal=normalize(vNormal);wN=inverseTransformDirection(normal,viewMatrix);',
        snowS: s.snow ? '.62' : '0.',
      },
    );
    out[k] = {
      near: [
        { g: t.b, m: bark, sh: 1 },
        { g: t.l, m: leaf, sh: 1, tint: 1 },
      ],
      far: [{ g, m: imp, tint: 1, bill: 1 }],
    };
  }
  return out;
}

// Terrain materials
const ARR = `vec3 aC(int l,vec2 u){return texture(uCol,vec3(u,float(l))).rgb;}vec2 aN(int l,vec2 u){return texture(uNor,vec3(u,float(l))).xy*2.-1.;}
vec3 vary(int l,vec2 p,float s,float D){vec3 a=aC(l,p/s),b=aC(l,mat2(.8,.6,-.6,.8)*p/(s*5.7));float k=smoothstep(10.,140.,D);return mix(a,b,.28+.5*k)*(.72+.56*fb2(p*.045));}`;
// Real aerial photo: it gives the colour, the textures give the close-up grain
const PHOTO = `{vec2 pu=vec2((vWP.x-uPo.x)*uPo.z,(-vWP.z-uPo.y)*uPo.w);vec3 ph=texture2D(uPh,pu).rgb;float lu=dot(ph,vec3(.3,.59,.11)),cl_=smoothstep(.28,.62,lu);ph=max(mix(vec3(lu),ph,mix(1.35,.35,cl_)),0.)*mix(uGa,vec3(.86,.90,.96)*(uGa.y*.5+.45),cl_);ph*=mix(1.,.42+1.15*fb2(vec2((p.x+p.y)*.008,vWP.y*.03))*(.6+.8*fb2(p*.035)),smoothstep(.90,.66,gN.y)*smoothstep(60.,300.,D0));float mo=dot(textureLod(uCol,vec3(p/4.2,1.),7.).rgb*.5+textureLod(uCol,vec3(p/3.,2.),7.).rgb*.45,vec3(.31))+.002;
 float dt=clamp(dot(vary(1,p,4.2,D0)*.55+vary(2,p,3.,D0)*.43,vec3(.31))/mo,.35,2.);dt=mix(dt,1.,smoothstep(120.,900.,D0)*.7);vec3 sol=mix(ph,uVer*(.55+.9*fb2(p*.09)),vX.x*.62)*mix(1.,dt,.85);sol*=.85+.3*fb2(p*.31);
 vec3 rc=uRoc*clamp(dot(g,vec3(.33))/.16,.35,1.9)*(.8+.4*fb2(vec2(q.x*.03,q.y*.16)))*(.75+.5*fb2(vec2(q.x*.006+q.y*.002,q.y*.035)));if(uRk>.99){float n=fb2(p*.35+vWP.y*.12);rc=vec3(.80,.78,.71)*(.70+.5*fb2(vec2(q.x*.45,vWP.y*.27)))*(.82+.3*fb2(q*.06));rc*=1.-.40*(smoothstep(.55,.9,ns(vec2(vWP.y*1.35+n*1.4,3.)))*.5+.35*smoothstep(.86,.98,sin(vWP.y*2.6+n*3.)));}float kr=rk*mix(1.,uRk,smoothstep(90.,520.,D0));g=mix(sol,rc,kr);}`;
function terrainMat(rock, M) {
  return patch(new THREE.MeshStandardMaterial({ roughness: 0.95 }), {
    key: M ? 'terreM' : 'terre' + (rock ? 1 : 0),
    u: M?.u,
    vp: rock ? '' : 'attribute vec4 aW;attribute vec3 aX;varying vec4 vWt;varying vec3 vX;',
    vb: rock ? '' : 'vWt=aW;vX=aX;',
    fp:
      (rock ? '' : 'varying vec4 vWt;varying vec3 vX;') +
      (M
        ? 'uniform sampler2D uPh;uniform vec4 uPo;uniform vec3 uRoc,uSab;uniform vec3 uGa,uVer;uniform float uRk;'
        : '') +
      ARR,
    map: `vec3 gN=normalize(cross(dFdx(vWP),dFdy(vWP)));if(dot(gN,cameraPosition-vWP)<0.)gN=-gN;gN=normalize(mix(gN,inverseTransformDirection(normalize(vNormal),viewMatrix),${rock ? '1.' : 'smoothstep(5.,30.,length(vWP-cameraPosition))*.55+.45'}));
 float D0=length(vWP-cameraPosition);vec2 p=vWP.xz;vec2 nX=vec2(0);vec3 g=vec3(0);float rkK=${rock ? '.0' : 'vX.x'};
 ${
   rock
     ? 'float rk=1.;'
     : `g+=vWt.x*mix(vary(1,p,4.2,D0),vary(2,p,3.,D0)*.95,.45)*vec3(.92,.98,.78);g+=vWt.y*vary(2,p,3.2,D0)*vec3(.92,.80,.52);g+=vWt.z*vary(3,p,3.,D0)*vec3(1.1,.86,.68);g+=vWt.w*vary(6,p,3.4,D0)*1.3;float w4=max(0.,1.-dot(vWt,vec4(1.)));g+=w4*vary(5,p,6.,D0)*.8;
 nX=vWt.x*aN(1,p/4.2)+vWt.y*aN(2,p/3.2)+vWt.z*aN(3,p/3.)*1.3+w4*aN(4,p/5.);
 float lv=vX.y;if(lv>.01){float st=sin(p.x*1.9+p.y*.25);lv*=smoothstep(-.15,.4,st);g=mix(g,mix(vec3(.10,.05,.17),vec3(.30,.17,.50),ns(p*7.)),lv*.85);}
 float rk=1.-smoothstep(.60,.80,gN.y+.16*(fb2(p*.12)-.5));`
 }
 vec3 aa=abs(gN);bool xz=aa.x>aa.z;vec2 q=vec2(xz?vWP.z:vWP.x,vWP.y);
 if(rk>.01){vec3 r0=vary(0,q,${rock ? '3.5' : '10.'},D0)*vec3(1.05,1.12,1.18),r1=vary(5,q,${rock ? '3.' : '8.'},D0)*vec3(.72,.78,.86);vec3 r=mix(r0,r1,rkK);r*=.62+.6*fb2(vec2(q.x*.08,q.y*.35));g=mix(g,r,rk);vec2 rn=mix(aN(0,q/${rock ? '3.5' : '10.'}),aN(5,q/${rock ? '3.' : '8.'}),rkK)*1.5;nX=mix(nX,rn,rk);}
 ${M ? PHOTO : ''}${rock ? '' : `if(vWP.y<1.4${M ? '&&uSab.x>0.' : ''}){vec3 sd=${M ? 'uSab' : 'vec3(.55,.47,.34)'}*(.8+.4*ns(p*3.));g=mix(g,sd,smoothstep(1.4,.3,vWP.y)*(1.-rk*.6));g*=mix(1.,.45,smoothstep(.45,.05,vWP.y));if(vWP.y<0.)g=mix(vec3(.12,.50,.46),vec3(.01,.12,.20),clamp(-vWP.y/8.,0.,1.));}`}
 diffuseColor.rgb=g;`,
    end: `{vec3 T=rk>.5?(xz?vec3(0,0,1):vec3(1,0,0)):vec3(1,0,0),B=rk>.5?vec3(0,1,0):vec3(0,0,1);float fd=1.-smoothstep(60.,420.,D0)*.6;wN=normalize(gN+(T*nX.x+B*nX.y)*1.0*fd);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`,
    snowS: rock ? '0.' : 'vX.z',
  });
}
function roadMat() {
  return patch(new THREE.MeshStandardMaterial({ roughness: 0.86 }), {
    key: 'route',
    vp: 'attribute vec2 aU;attribute vec4 aW;varying vec2 vRU;varying vec4 vWt;',
    vb: 'vRU=aU;vWt=aW;',
    fp:
      'varying vec2 vRU;varying vec4 vWt;float pud=0.,shd=0.;float ln(float u,float c,float w){float a=fwidth(u)+.004;return 1.-smoothstep(w-a,w+a,abs(u-c));}' +
      ARR +
      `
 vec2 rip(vec2 p,float s){p*=s;vec2 i=floor(p),f=fract(p)-.5;float h=h21(i),t=fract(uTime*1.7+h);vec2 o=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.5,d=f-o;float l=length(d),w=sin((l-t*.45)*55.)*smoothstep(.07,.0,abs(l-t*.45))*(1.-t);return d/max(l,.01)*w;}`,
    map: `float u=vRU.x,s=vRU.y,D0=length(vWP-cameraPosition);vec2 p=vec2(u,s);float near=1.-smoothstep(25.,110.,D0);
 vec3 a=mix(aC(6,p/2.1),aC(6,p/9.7+.3),.4)*.90;a*=.70+.60*fb2(vec2(u*.9,s*.05))*1.1;float gr=ns(p*46.)*.6+ns(p*21.)*.4;a*=mix(1.,.72+.56*gr,near);
 float tr=0.;for(int i=0;i<2;i++){float c=1.72+3.41*float(i);tr+=ln(abs(u)+.10*sin(s*.013),c-.76,.27)+ln(abs(u)+.10*sin(s*.013),c+.76,.27);}a*=1.-.20*tr*(.6+.6*ns(vec2(u,s*.02)));
 float ck=abs(fb2(p*vec2(.55,.22)+7.)-.5);a*=1.-.55*smoothstep(.012,.002,ck)*smoothstep(.45,.62,ns(p*.04))*near;float pt=smoothstep(.70,.72,ns(floor(vec2(u/3.1,s/9.))+.5));a*=1.-.16*pt;
 float da=smoothstep(.0,.02,fract(s/12.))*(1.-smoothstep(.36,.38,fract(s/12.)));float w=ln(abs(u),3.42,.065)*da+ln(abs(u),6.85,.095)+ln(abs(u),.15,.065);w*=smoothstep(.18,.5,ns(p*vec2(9.,5.))*.7+.42);
 vec2 q=vWP.xz;vec3 sh=vWt.x*mix(aC(1,q/4.),aC(2,q/3.),.6)+vWt.y*aC(2,q/3.)*vec3(.95,.82,.56)+vWt.z*aC(3,q/2.6)*vec3(1.1,.86,.68)+vWt.w*aC(6,q/2.)*.9+max(0.,1.-dot(vWt,vec4(1.)))*aC(5,q/3.)*.8;sh=mix(sh,vec3(.33,.30,.26)*(.6+.8*gr),.4*(1.-smoothstep(7.3,8.6,abs(u))));
 sh*=.62;shd=smoothstep(-.10,.10,abs(u)-7.35+.7*(fb2(p*1.1)-.5));a=mix(a,vec3(.72,.71,.67),clamp(w,0.,1.)*.92);diffuseColor.rgb=mix(a,sh,shd);
 pud=smoothstep(.50,.62,fb2(p*vec2(.33,.13)+3.)+.30*uWet-.10+.05*tr)*smoothstep(.35,.9,uWet)*(1.-shd);`,
    noWet: 1,
    end: `{float n0=ns(p*31.)-.5,n1=ns(p*31.+9.)-.5;vec2 b=vec2(n0,n1)*.5*(1.-smoothstep(4.,55.,D0));vec2 am=aN(6,p/2.1)*.7*near;b=(b+am)*(1.-pud)*(1.-.55*uWet);if(shd>.4)b+=aN(2,vWP.xz/3.)*shd;
  if(uRain>.02&&D0<45.){vec2 r=(rip(p,2.3)+rip(p+.37,3.1)+rip(p+1.9,4.3))*(1.-D0/45.)*uRain;b+=r*(.10+.30*pud);}
  wN=normalize(wN+vec3(b.x,0.,b.y)*.55);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
  float wt=uWet*(1.-shd*.6);diffuseColor.rgb*=1.-.50*wt;roughnessFactor=mix(mix(.86,.97,shd),mix(.40,.05,pud),wt);
  float sn=max(uSnow,0.);float cov=sn*1.5-.55+.55*fb2(p*vec2(.8,.10))-.62*tr*(1.-shd)-.10*(1.-shd)+.45*shd;snowK=smoothstep(.05,.42,cov)*smoothstep(0.,.12,sn);snowK=max(snowK,shd*smoothstep(.55,1.,1.-dot(vWt,vec4(1.)))*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.80,.87)*(.82+.26*ns(p*vec2(6.,2.))),snowK*mix(.86,1.,shd));roughnessFactor=mix(roughnessFactor,.72,snowK);}`,
    out: `if(uReflOn>.5){vec4 rc=uReflM*vec4(vWP,1.);vec2 ru=rc.xy/rc.w+wN.xz*vec2(.35,.9)*(.25+.35*pud);vec3 VV=normalize(cameraPosition-vWP);float F=.03+.97*pow(1.-max(dot(normalize(mix(vec3(0,1,0),wN,.35)),VV),0.),4.2);float k=uWet*(1.-snowK)*(1.-shd)*mix(.62,1.,pud);vec3 rr=vec3(0);float lod=mix(4.2,1.0,pud);for(int i=-1;i<=1;i++)rr+=textureLod(uRefl,clamp(ru+vec2(0.,float(i)*mix(.022,.004,pud)),.002,.998),lod).rgb;outgoingLight=mix(outgoingLight,rr/3.,clamp(F*k*1.05,0.,.74));}`,
  });
}
const TURQ = { uTur: { value: new THREE.Vector4(0.04, 0.56, 0.6, 0) } };
function waterMat() {
  return patch(new THREE.MeshStandardMaterial({ color: 0x04303a, roughness: 0.07, transparent: true }), {
    key: 'mer',
    noWet: 1,
    u: TURQ,
    out: 'outgoingLight=mix(outgoingLight,uTur.rgb*(.10+.15*dot(uSunC,vec3(.33)))*(.8+.4*fb2(vWP.xz*.012)),uTur.a*(1.-uNight));',
    vb: `{vec2 w=(modelMatrix*vec4(position,1.)).xz;float a=.10+uStorm*1.0,f=1.-smoothstep(200.,1100.,length(position.xz));transformed.y+=a*f*(sin(dot(w,vec2(.12,.05))+uTime*1.1)+.7*sin(dot(w,vec2(-.07,.17))+uTime*1.4)+.4*sin(dot(w,vec2(.31,.22))-uTime*2.));}`,
    fp: 'uniform vec4 uTur;uniform sampler2D uWat;uniform float uStorm;uniform samplerCube uEnv;',
    end: `{vec2 p=vWP.xz;float D=length(vWP-cameraPosition),t=uTime;vec3 n=texture2D(uWat,p*.011+t*vec2(.008,.004)).xyz+texture2D(uWat,p*.037-t*vec2(.013,.009)).xyz+texture2D(uWat,p*.10+t*vec2(.02,-.03)).xyz+texture2D(uWat,p*.0031+t*.002).xyz-2.;wN=normalize(vec3(n.x,1.5+D*.0045,n.y)*vec3(1.+uStorm,1.,1.+uStorm));normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
 float cr=smoothstep(1.02-.34*uStorm,1.22-.30*uStorm,n.x*.7+n.y*.5+fb2(p*.05+t*.1))*(1.-smoothstep(300.,1200.,D)*.6);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.6*uStorm),vec3(.75),cr*.8);roughnessFactor=mix(.09+min(D*.00012,.14),.8,cr);float F=pow(1.-max(dot(wN,normalize(cameraPosition-vWP)),0.),3.);diffuseColor.a=clamp(.60+F+cr+smoothstep(60.,300.,D),0.,1.);}`,
  });
}

// Terrain and road ribbon
const weights = (s) => {
  const [a, b, t] = stageF(s),
    w = [0, 0, 0, 0, 0];
  if (MONDE) return LIEUX[a].w.map((v, i) => mix(v, LIEUX[b].w[i], t));
  w[a] += 1 - t;
  w[b] += t;
  return w;
};
function geo(p, n, ix, at) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  for (const k in at) g.setAttribute(k, new THREE.Float32BufferAttribute(at[k][0], at[k][1]));
  g.setIndex(ix);
  return g;
}
const chunks = [];
function addChunk(o, a, b, near = -60, far = 2600) {
  o.matrixAutoUpdate = false;
  o.updateMatrix();
  o.updateMatrixWorld(true);
  scene.add(o);
  chunks.push({ o, a, b, near, far });
  return o;
}
const pause_ = () => new Promise((r) => setTimeout(r));
async function buildLand(prog) {
  const COL = [
      0, 4, 8, 11, 14, 17, 20, 24, 28, 33, 39, 46, 54, 64, 76, 90, 108, 130, 158, 195, 245, 310, 400, 520, 680, 900,
      1200, 1600,
    ],
    U = [
      ...COL.slice(1)
        .reverse()
        .map((x) => -x),
      ...COL,
    ],
    w = U.length,
    DZ = 4,
    rows = MONDE ? 0 : floor((PMAX - 20) / DZ),
    H = [];
  if (MONDE) {
    await chargerMonde();
    await buildMonde(prog);
    await maisons(prog);
    etretat();
  } else
    for (let r = 0; r <= rows; r++) {
      const z = -r * DZ,
        X = PX[idxZ(z)];
      H.push(
        U.map((u) => {
          const g = ground(X + u, z);
          return [X + u, g.y, z, g];
        }),
      );
      if (r % 500 == 0) {
        prog(0.05 + (0.35 * r) / rows);
        await pause_();
      }
    }
  const tm = terrainMat(0),
    CH = 50;
  for (let r0 = 0; r0 < rows; r0 += CH) {
    const p = [],
      n = [],
      ix = [],
      aW = [],
      aX = [],
      r1 = min(rows, r0 + CH);
    for (let r = r0; r <= r1; r++)
      for (let j = 0; j < w; j++) {
        const h = H[r][j],
          a = H[min(rows, r + 1)][j],
          b = H[max(0, r - 1)][j],
          c = H[r][min(w - 1, j + 1)],
          d = H[r][max(0, j - 1)];
        let q = norm(cross(sub(c, d), sub(a, b)));
        if (q[1] < 0) q = q.map((x) => -x);
        p.push(h[0], h[1], h[2]);
        n.push(...q);
        const W5 = weights(h[3].s),
          ad = abs(h[3].d);
        aW.push(W5[0], W5[1], W5[2], W5[4]);
        aX.push(
          W5[2] * 0.8 + W5[3] + W5[4],
          W5[1] * sm(12, 18, ad) * (1 - sm(330, 520, ad)) * sm(0.4, 0.46, vn(h[3].s / 140, 3)),
          W5[3] * 0.95,
        );
      }
    for (let r = 0; r < r1 - r0; r++)
      for (let j = 0; j < w - 1; j++) {
        const a = r * w + j;
        ix.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
      }
    const m = new THREE.Mesh(geo(p, n, ix, { aW: [aW, 4], aX: [aX, 3] }), tm);
    m.receiveShadow = true;
    addChunk(m, r0 * DZ, r1 * DZ);
  }
  const X = [-11.4, -10.6, -7, -2.4, 2.4, 7, 10.6, 11.4],
    Y = [-1.6, -0.05, 0, 0.05, 0.05, 0, -0.05, -1.6],
    rm = roadMat(),
    wall = patch(
      new THREE.MeshStandardMaterial({ map: TX.stone, normalMap: TX.stoneN, vertexColors: true, roughness: 0.95 }),
      { key: 'mur' },
    ),
    steel = patch(
      new THREE.MeshStandardMaterial({ color: 0x9aa1a8, metalness: 0.45, roughness: 0.5, side: THREE.DoubleSide }),
      { key: 'rail' },
    );
  for (let s0 = -OFF; s0 < TOTAL + APR - 100; s0 += 200) {
    const p = [],
      n = [],
      ix = [],
      aU = [],
      aW = [],
      q = [],
      qn = [],
      qc = [],
      qu = [],
      qi = [],
      st = enPierre(s0 + 100);
    for (let s = s0, r = 0; s <= s0 + 200; s += 4, r++) {
      const c = path(s),
        W5 = weights(s),
        R = [cos(c.h), 0, sin(c.h)],
        up = norm([-c.sl * sin(c.h), 1, c.sl * cos(c.h)]);
      for (let j = 0; j < 8; j++) {
        p.push(c.x + R[0] * X[j], c.y + Y[j], c.z + R[2] * X[j]);
        n.push(...up);
        aU.push(X[j], s);
        aW.push(W5[0], W5[1], W5[2], W5[4]);
      }
      if (s < s0 + 200)
        for (let j = 0; j < 7; j++) {
          const a = r * 8 + j;
          ix.push(a, a + 1, a + 9, a, a + 9, a + 8);
        }
      const pr = st
        ? [
            [9.3, -0.1, -1, 0, 0],
            [9.3, 0.72, -1, 0, 0.82],
            [9.27, 0.72, 0, 1, 0.82],
            [9.72, 0.75, 0, 1, 1.27],
            [9.7, 0.72, 1, 0, 1.3],
            [9.75, -1, 1, 0, 3],
          ]
        : [
            [9.36, 0.42, -1, -0.3, 0],
            [9.3, 0.5, -1, 0.3, 0.1],
            [9.37, 0.57, -1, -0.3, 0.2],
            [9.3, 0.65, -1, -0.3, 0.3],
            [9.36, 0.74, -1, 0.4, 0.4],
            [9.4, 0.75, 0, 1, 0.5],
          ];
      for (const g of [-1, 1])
        for (const [d, y, nx, ny, v] of pr) {
          q.push(c.x + R[0] * d * g, c.y + y, c.z + R[2] * d * g);
          qn.push(...norm([R[0] * nx * g, ny, R[2] * nx * g]));
          qc.push(...(ny == 1 ? [1.05, 1.02, 0.96] : [0.95, 0.92, 0.86]));
          qu.push(s / 2.2, v / 1.6);
        }
      if (s < s0 + 200)
        for (let g = 0; g < 2; g++)
          for (const e of st ? [0, 2, 4] : [0, 1, 2, 3, 4]) {
            const a = r * 12 + g * 6 + e;
            g ? qi.push(a, a + 12, a + 13, a, a + 13, a + 1) : qi.push(a, a + 13, a + 12, a, a + 1, a + 13);
          }
    }
    const m = new THREE.Mesh(geo(p, n, ix, { aU: [aU, 2], aW: [aW, 4] }), rm);
    m.receiveShadow = true;
    m.layers.set(1);
    const a = -path(s0).z,
      b = -path(s0 + 200).z;
    addChunk(m, a, b);
    const k = new THREE.Mesh(geo(q, qn, qi, { color: [qc, 3], uv: [qu, 2] }), st ? wall : steel);
    k.receiveShadow = true;
    k.castShadow = true;
    addChunk(k, a, b, -60, 1500);
    BARR.push({ m: k, s0, st });
  }
}

// Built objects
function props() {
  const o = {},
    mk = (n, f) => {
      const M = new Mesh();
      f(M);
      o[n] = M;
    };
  mk('eolienne', (M) => {
    const w = [0.85, 0.86, 0.88];
    M.tube([0, -1, -0.6], [0, 38, -0.6], 1.1, 0.6, w, 0, 20);
    M.box(0, 37.2, -0.9, 1.3, 1.5, 3.4, w);
  });
  mk('mas', (M) => {
    const s = [1, 0.93, 0.8],
      t = [1, 1, 1],
      b = C('#6d8ea3');
    const h = (x, z, w, d, H) => {
      M.box(x, -2, z, w, H + 2, d, s, 20);
      const r = 1.5,
        e = 0.45,
        Q = (P, c, m) => M.quad(P, c, m);
      const n1 = norm([0, d / 2 + e, r]),
        n2 = norm([0, d / 2 + e, -r]);
      const L = hypot(d / 2 + e, r),
        uv = [
          [0, 0],
          [(w + 2 * e) / 2.4, 0],
          [(w + 2 * e) / 2.4, L / 2.4],
          [0.001, L / 2.4],
        ];
      M.quad(
        [
          [x - w / 2 - e, H - 0.1, z + d / 2 + e],
          [x + w / 2 + e, H - 0.1, z + d / 2 + e],
          [x + w / 2 + e, H + r, z],
          [x - w / 2 - e, H + r, z],
        ],
        t,
        21,
        uv,
        n1,
      );
      M.quad(
        [
          [x + w / 2 + e, H - 0.1, z - d / 2 - e],
          [x - w / 2 - e, H - 0.1, z - d / 2 - e],
          [x - w / 2 - e, H + r, z],
          [x + w / 2 + e, H + r, z],
        ],
        t,
        21,
        uv,
        n2,
      );
      M.box(x, H - 0.25, z + d / 2 + e * 0.7, w + 2 * e, 0.12, e, [0.25, 0.17, 0.1]);
      M.box(x, H - 0.25, z - d / 2 - e * 0.7, w + 2 * e, 0.12, e, [0.25, 0.17, 0.1]);
      for (const q of [-1, 1]) {
        const a = M.n;
        for (const v of [
          [x + (q * w) / 2, H - 0.2, z - d / 2],
          [x + (q * w) / 2, H - 0.2, z + d / 2],
          [x + (q * w) / 2, H + r, z],
        ])
          M.p(v, [q, 0, 0], s, 20);
        q > 0 ? M.tri(a, a + 2, a + 1) : M.tri(a, a + 1, a + 2);
      }
      for (let k = 0; k < 3; k++)
        for (const y of [1.1, 3.6])
          if (y + 1.3 < H)
            for (const q of [-1, 1]) {
              const X = x - w * 0.32 + k * w * 0.32;
              M.box(X, y, z + q * (d / 2 - 0.02), 0.8, 1.25, 0.1, [0.03, 0.04, 0.05], 3);
              M.box(X, y - 0.1, z + q * (d / 2 + 0.04), 1, 0.1, 0.2, [0.6, 0.55, 0.48]);
              for (const g of [-1, 1]) M.box(X + g * 0.62, y, z + q * (d / 2 + 0.04), 0.4, 1.25, 0.05, b);
            }
    };
    h(0, 0, 11, 7, 5.6);
    h(8, 1, 6, 5.5, 3.4);
    M.box(-3, 5.5, -1, 0.9, 2.2, 0.9, s, 20);
  });
  mk('voilier', (M) => {
    const w = [0.9, 0.9, 0.88];
    M.loft(
      [
        [-4, 0.1, 0.9, 0.3],
        [-2.5, 0.9, 0.8, -0.2],
        [0, 1.3, 0.75, -0.3],
        [3, 1.1, 0.8, -0.2],
      ],
      bodyRing,
      () => [w, 0],
    );
    M.tube([0, 0.6, -0.4], [0, 11, -0.4], 0.08, 0.05, [0.4, 0.4, 0.42]);
    M.quad(
      [
        [0, 1.4, -0.2],
        [0, 1.4, 3.2],
        [0.5, 6, 1.5],
        [0, 10.6, -0.2],
      ],
      [0.95, 0.93, 0.88],
    );
    M.quad(
      [
        [0, 1, -3.8],
        [0, 1.3, -0.8],
        [-0.35, 5, -0.9],
        [0, 9.6, -0.5],
      ],
      [0.9, 0.38, 0.26],
    );
  });
  mk('phare', (M) => {
    const w = [0.85, 0.83, 0.78],
      r = C('#b83a2a');
    for (let k = 0; k < 5; k++)
      M.tube([0, k * 4 - 2, 0], [0, k * 4 + 2, 0], 2.3 - k * 0.22, 2.08 - k * 0.22, k % 2 ? r : w, 20, 24);
    M.tube([0, 18, 0], [0, 18.4, 0], 2.1, 2.1, DRK, 0, 24, true);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 6.283;
      M.tube([cos(a) * 2, 18.4, sin(a) * 2], [cos(a) * 2, 19.4, sin(a) * 2], 0.03, 0.03, DRK);
    }
    M.tube([0, 18.5, 0], [0, 20.6, 0], 1, 1, [8, 7, 4.5], 4, 16);
    M.tube([0, 20.6, 0], [0, 22, 0], 1.4, 0.1, r, 0, 18);
  });
  for (let k = 0; k < 3; k++)
    mk('tour' + k, (M) => {
      M.box(0, 0, 0, 1, 1, 1, [1, 1, 1], 30 + k);
      for (let i = 0; i < M.n; i++) {
        const v = i * 12,
          nx = abs(M.v[v + 3]);
        if (abs(M.v[v + 4]) > 0.5) M.v[v + 9] = 0;
        M.v[v + 10] = (nx > 0.5 ? M.v[v + 2] : M.v[v]) + 0.501;
        M.v[v + 11] = M.v[v + 1] + 0.001;
      }
    });
  mk('toit', (M) => {
    const g = [0.3, 0.31, 0.33];
    M.box(0, 0, 0, 1, 0.05, 1, g);
    M.box(0.2, 0.04, 0.1, 0.22, 0.16, 0.3, g);
    M.box(-0.25, 0.04, -0.2, 0.3, 0.1, 0.2, [0.5, 0.5, 0.5]);
    M.tube([-0.3, 0.04, 0.3], [-0.3, 0.6, 0.3], 0.008, 0.004, DRK, 0, 5);
    M.box(-0.3, 0.6, 0.3, 0.02, 0.02, 0.02, [9, 0.5, 0.3], 13);
  });
  mk('vitrine', (M) => {
    for (let k = -3; k <= 3; k++) {
      M.box(k * 0.14, 0.12, 0.5, 0.125, 0.62, 0.012, [1, 1, 1], 13);
    }
    M.box(0, 0.8, 0.53, 1, 0.09, 0.07, [0.16, 0.16, 0.18]);
  });
  mk('neon', (M) => {
    M.tube([0, 0, 0], [0, 1, 0], 0.1, 0.1, [1, 1, 1], 13, 8, true);
  });
  mk('lampadaire', (M) => {
    const g = [0.1, 0.11, 0.13];
    M.tube([0, -1, 0], [0, 7.6, 0], 0.12, 0.07, g, 8, 10);
    let q = [0, 7.6, 0];
    for (let k = 1; k <= 6; k++) {
      const t = k / 6,
        p = [-3.2 * t, 7.6 + 0.55 * sin(t * 1.6), 0];
      M.tube(q, p, 0.06, 0.05, g, 8, 8);
      q = p;
    }
    M.box(-3.5, 8.05, 0, 0.95, 0.09, 0.32, g);
    M.box(-3.5, 8.0, 0, 0.8, 0.04, 0.26, [16, 10.2, 5.4], 4);
  });
  mk('grue', (M) => {
    const y = C('#c26f22');
    for (const x of [-5, 5]) for (const z of [-4, 4]) M.box(x, -2, z, 0.8, 24, 0.8, y);
    for (const z of [-4, 4])
      for (let k = 0; k < 2; k++) {
        M.tube([-5, k * 11, z], [5, k * 11 + 10, z], 0.16, 0.16, y);
        M.tube([5, k * 11, z], [-5, k * 11 + 10, z], 0.16, 0.16, y);
      }
    M.box(0, 21, 0, 12, 1.2, 9, y);
    for (const z of [-1, 1]) {
      M.box(-14, 22, z, 46, 0.5, 0.4, y);
      M.box(-14, 24, z, 46, 0.3, 0.3, y);
      for (let k = 0; k < 15; k++) M.tube([-36 + k * 3, 22.3, z], [-34.5 + k * 3, 24.1, z], 0.08, 0.08, y, 0, 5);
    }
    M.tube([0, 23, 0], [0, 34, 0], 0.5, 0.4, y);
    M.tube([0, 33.5, 0], [-34, 24, 0], 0.1, 0.1, y);
    M.tube([0, 33.5, 0], [8, 24, 0], 0.1, 0.1, y);
    M.box(-37, 22, 0, 0.5, 0.5, 0.5, [20, 1, 0.6], 4);
  });
  mk('conteneur', (M) => {
    M.box(0, 0, 0, 2.5, 2.6, 6, [1, 1, 1]);
    for (let k = -11; k < 12; k++)
      for (const s of [-1, 1]) M.box(s * 1.26, 0.12, k * 0.255, 0.05, 2.36, 0.12, [0.85, 0.85, 0.85]);
  });
  mk('chevron', (M) => {
    M.tube([-0.7, -1, 0], [-0.7, 1, 0], 0.05, 0.05, DRK, 8);
    M.tube([0.7, -1, 0], [0.7, 1, 0], 0.05, 0.05, DRK, 8);
    const e = 0.002;
    M.quad(
      [
        [-0.95, 0.7, 0.06],
        [0.95, 0.7, 0.06],
        [0.95, 1.75, 0.06],
        [-0.95, 1.75, 0.06],
      ],
      [1, 1, 1],
      11,
      [
        [e, 7 / 8 + e],
        [0.25, 7 / 8 + e],
        [0.25, 1 - e],
        [e, 1 - e],
      ],
      [0, 0, 1],
    );
  });
  mk('poteau', (M) => M.box(9.48, -1, 0, 0.1, 1.72, 0.14, [0.5, 0.52, 0.55], 8));
  const disque = (M, x, y, z, r, uv, n) => {
    const c = [uv[0] + 0.0625, uv[1] + 0.0625],
      o = M.p([x, y, z], [0, 0, n], [1, 1, 1], 11, ...c);
    let l = -1;
    for (let k = 0; k <= 28; k++) {
      const a = (k / 28) * 2 * PI,
        e = M.p(
          [x + cos(a) * r * n, y + sin(a) * r, z],
          [0, 0, n],
          [1, 1, 1],
          11,
          c[0] + cos(a) * 0.06,
          c[1] + sin(a) * 0.06,
        );
      if (l >= 0) M.tri(o, l, e);
      l = e;
    }
  };
  [
    [70, 512],
    [80, 768],
    [90, 1024],
    [110, 1280],
  ].forEach(([v, x]) =>
    mk('limite' + v, (M) => {
      M.tube([0, -1, 0], [0, 2.9, 0], 0.045, 0.045, [0.5, 0.51, 0.53], 8, 10);
      disque(M, 0, 2.45, 0.06, 0.46, [x / 2048, 7 / 8], 1);
      M.tube([0, 2.45, 0.0], [0, 2.45, 0.05], 0.47, 0.47, [0.4, 0.4, 0.42], 8, 28, true);
      M.quad(
        [
          [-0.42, 1.12, 0.06],
          [0.42, 1.12, 0.06],
          [0.42, 1.9, 0.06],
          [-0.42, 1.9, 0.06],
        ],
        [1, 1, 1],
        11,
        [
          [1536 / 2048 + 0.002, 7 / 8 + 0.003],
          [1792 / 2048 - 0.002, 7 / 8 + 0.003],
          [1792 / 2048 - 0.002, 1 - 0.003],
          [1536 / 2048 + 0.002, 1 - 0.003],
        ],
        [0, 0, 1],
      );
    }),
  );
  mk('radar', (M) => {
    const g = [0.42, 0.44, 0.46];
    M.box(0, -1, 0, 0.34, 2.1, 0.3, [0.3, 0.31, 0.33]);
    M.box(0, 1.1, 0, 0.62, 0.95, 0.46, g);
    M.box(0, 2.05, 0, 0.7, 0.05, 0.54, [0.25, 0.26, 0.28]);
    M.box(0, 1.62, 0.235, 0.44, 0.3, 0.02, BLK, 3);
    M.box(0, 1.24, 0.235, 0.44, 0.24, 0.02, [0.03, 0.04, 0.05], 3);
    M.tube([0.1, 1.77, 0.23], [0.1, 1.77, 0.27], 0.075, 0.075, [0.1, 0.1, 0.12], 3, 14, true);
    for (const y of [1.12, 1.98])
      for (let k = 0; k < 6; k++) M.box(-0.26 + k * 0.104, y, 0.236, 0.052, 0.05, 0.01, [0.8, 0.55, 0.05]);
    M.box(0, 1.62, -0.235, 0.44, 0.3, 0.02, BLK, 3);
  });
  for (let k = 0; k <= NS; k++)
    mk('porte' + k, (M) => {
      const a = C('#0f5f66'),
        w = [0.8, 0.79, 0.75];
      for (const s of [-1, 1]) {
        M.box(s * 10.9, -2, 0, 0.9, 3, 1.4, w, 20);
        M.tube([s * 10.9, 0.8, 0], [s * 9.8, 7.4, 0], 0.34, 0.24, a, 2, 18);
        M.tube([s * 11.6, 0.8, 0.3], [s * 9.6, 8.9, 0], 0.12, 0.08, [0.7, 0.7, 0.72], 8, 10);
      }
      const v0 = k / 8,
        e = 0.003,
        uv = [
          [e, v0 + e],
          [1, v0 + e],
          [1, v0 + 1 / 8 - e],
          [e, v0 + 1 / 8 - e],
        ];
      M.box(0, 6.55, 0, 20, 2.5, 0.5, [0.6, 0.6, 0.6]);
      M.quad(
        [
          [-9.8, 6.7, 0.27],
          [9.8, 6.7, 0.27],
          [9.8, 8.9, 0.27],
          [-9.8, 8.9, 0.27],
        ],
        [1, 1, 1],
        11,
        uv,
        [0, 0, 1],
      );
      M.quad(
        [
          [9.8, 6.7, -0.27],
          [-9.8, 6.7, -0.27],
          [-9.8, 8.9, -0.27],
          [9.8, 8.9, -0.27],
        ],
        [1, 1, 1],
        11,
        uv,
        [0, 0, -1],
      );
      for (let j = -4; j <= 4; j++) M.box(j * 2.2, 6.4, 0.1, 0.4, 0.1, 0.3, [7, 6.4, 5.4], 4);
    });
  if (MONDE) propsMonde(mk);
  return o;
}

// Placement
const FAR = {
  buisson: 520,
  herbe: 95,
  lavande: 240,
  rocher0: 900,
  rocher1: 900,
  eolienne: 2500,
  mas: 1700,
  voilier: 2200,
  phare: 2600,
  neon: 1700,
  lampadaire: 1300,
  grue: 2200,
  conteneur: 1000,
  chevron: 450,
  vitrine: 900,
  poteau: 220,
  limite70: 500,
  limite80: 500,
  limite90: 500,
  limite110: 500,
  radar: 600,
  toit: 1500,
  cabane: 1500,
  drapeau: 900,
};
function placeAll() {
  if (MONDE) return placeMonde();
  const R = rng(991),
    P = {};
  const add = (n, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, t = [1, 1, 1], pi = 0) =>
    (P[n] ??= []).push([x, y, z, ry, sx, sy, sz, t, pi]);
  const at = (n, s, d, sc, t, dy = -0.15, ry = R() * 6.3, sy = sc) => {
      const p = path(s, d),
        g = ground(p.x, p.z);
      if (abs(g.d) < 11.2 || g.y < 0.4) return null;
      add(n, p.x, g.y + dy, p.z, ry, sc, sy, sc, t);
      return [p, g];
    },
    v = (a = 0.8, b = 1.2) => {
      const k = a + R() * (b - a);
      return [k * (0.92 + R() * 0.16), k, k * (0.92 + R() * 0.16)];
    },
    side = () => (R() < 0.5 ? -1 : 1);
  for (let s = -250; s < TOTAL + 2300; s += 4) {
    const [k0, k1, t] = stageF(s),
      k = R() < t ? k1 : k0;
    const c = (p, f) => {
      while (p > 0) {
        if (R() < p) f();
        p--;
      }
    };
    const herbe = (n, col, far = 9) =>
      c(n, () => at('herbe', s + R() * 4, side() * (11.3 + R() * R() * far), 0.75 + R() * 0.8, col(), -0.04));
    if (k == 0) {
      c(1.0, () => at('pin', s + R() * 4, 13.5 + R() * R() * 230, 0.65 + R() * 0.6, v()));
      c(0.06, () => at('pin', s, -(13 + R() * 9), 0.45 + R() * 0.3, v()));
      c(1.7, () => at('buisson', s, side() * (12 + R() * R() * 60), 0.6 + R() * 0.9, v()));
      c(1.1, () =>
        at('rocher' + ((R() * 2) | 0), s, side() * (12.4 + R() * 48), 0.25 + R() * R() * 2.4, [1, 1, 1], -0.2),
      );
      herbe(26, () => [0.85 + R() * 0.3, 0.9 + R() * 0.25, 0.55]);
      if (R() < 0.03) {
        const p = path(s, -(130 + R() * 520));
        if (ground(p.x, p.z).y < -3) add('voilier', p.x, 0, p.z, R() * 6.3, 1 + R() * 0.6);
      }
    }
    if (k == 1) {
      const f = vn(s / 140, 3) > 0.43;
      for (const q of [-1, 1])
        if (f)
          for (let j = 0; j < 9; j++)
            for (let i = 0; i < 3; i++)
              at('lavande', s + i * 1.35 + R() * 0.3, q * (13.4 + j * 2.1), 0.95 + R() * 0.35, v(0.85, 1.2), -0.05);
      herbe(f ? 9 : 26, () => [1.25, 1.02, 0.42], f ? 2.2 : 16);
      c(0.12, () => at('cypres', s, side() * (36 + R() * 100), 0.8 + R() * 0.5, v()));
      c(0.22, () => at('olive', s, side() * (36 + R() * 150), 0.9 + R() * 0.6, v()));
      c(0.3, () => at('rocher1', s, side() * (12.3 + R() * 40), 0.2 + R() * 0.5, [1, 1, 1], -0.1));
      c(0.35, () => at('buisson', s, side() * (34 + R() * 90), 0.7 + R() * 0.6, [1.1, 1, 0.7]));
      if (R() < 0.022) {
        const q = side(),
          d = q * (50 + R() * 70);
        if (at('mas', s, d, 1, [1, 1, 1], 0, path(s).h + (q > 0 ? -1.57 : 1.57) + R() * 0.5))
          for (let j = 0; j < 4; j++) at('cypres', s + 15 + j * 3.4, d, 0.8 + R() * 0.4, v());
      }
      if (R() < 0.03) {
        const p = path(s, side() * (190 + R() * 600)),
          g = ground(p.x, p.z),
          r = -0.5 + R();
        add('eolienne', p.x, g.y, p.z, r);
        ROT.push([p.x, g.y + 38, p.z, r, R() * 6]);
      }
    }
    if (k == 2) {
      c(7.5, () => {
        const n = ['rouge', 'dore', 'chene', 'rouge', 'dore'][(R() * 5) | 0];
        at(n, s + R() * 4, side() * (13 + R() * R() * 230), 0.75 + R() * 0.75, v(0.75, 1.25));
      });
      c(1.4, () => at('buisson', s, side() * (11.9 + R() * 26), 0.6 + R() * 0.8, [1.5, 0.72, 0.35]));
      herbe(17, () => [1.1, 0.72, 0.36], 12);
      c(0.55, () => at('rocher0', s, side() * (12.2 + R() * 40), 0.3 + R() * 1.2, [0.7, 0.7, 0.66], -0.2));
    }
    if (k == 3) {
      c(4.2, () => at('sapin', s + R() * 4, side() * (13 + R() * R() * 260), 0.55 + R() * 0.8, v(0.85, 1.15)));
      c(0.8, () =>
        at('rocher' + ((R() * 2) | 0), s, side() * (12.5 + R() * 50), 0.3 + R() * R() * 2.6, [0.62, 0.66, 0.72], -0.2),
      );
      if (
        R() < 0.05 &&
        ((q) => {
          const h = [-7, 0, 7].map((e) => ground(q.x + e, q.z + e).y);
          return Math.max(...h) - Math.min(...h) < 3;
        })(path(s, 40))
      )
        at('mas', s, 40, 0.9, [0.8, 0.72, 0.66], 0, path(s).h - 1.57);
    }
    if (k == 4) {
      const mk = (d, w, h) => {
        const p = path(s, d),
          g = ground(p.x, p.z);
        if (abs(g.d) < 13 + w * 0.72 || g.d < 0) return;
        const n = (R() * 3) | 0,
          y = g.y - 0.6;
        w = round(w / 6) * 6;
        h = max(12, round(h / 6) * 6);
        add('tour' + n, p.x, y, p.z, p.h, w, h, w, v(0.75, 1.1));
        add('toit', p.x, y + h, p.z, p.h, w, 6, w);
        if (abs(g.d) < 44)
          add(
            'vitrine',
            p.x,
            y + 0.3,
            p.z,
            p.h - 1.5708,
            w,
            4.6,
            w + 0.2,
            R() < 0.6 ? [2.6, 1.8, 1.0] : [1.2, 2.0, 2.4],
          );
        if (R() < 0.45) {
          const q = [
            [7, 0.9, 2],
            [0.5, 5, 5.5],
            [7, 3, 0.6],
            [2.6, 1.4, 7],
            [1, 6, 3],
          ][(R() * 5) | 0];
          add(
            'neon',
            p.x - cos(p.h) * (w * 0.5 + 0.5) + sin(p.h) * w * 0.35,
            y + 6 + R() * 4,
            p.z - sin(p.h) * (w * 0.5 + 0.5) - cos(p.h) * w * 0.35,
            p.h,
            1,
            min(h * 0.5, 5 + R() * 12),
            1,
            q,
          );
        }
      };
      const i = (s / 4) | 0;
      if (i % 6 == 0) {
        mk(26 + R() * 5, 18, 14 + R() * 26);
        mk(56 + R() * 14, 18 + R() * 8, 24 + R() * 50);
      }
      if (i % 11 == 0) mk(120 + R() * 300, 24 + R() * 14, 40 + R() * 110);
      if (R() < 0.1)
        for (let j = 0; j < 1 + R() * 3; j++)
          add(
            'conteneur',
            ...((p) => [p.x, ground(p.x, p.z).y + j * 2.6, p.z])(path(s, -(17 + R() * 13))),
            path(s).h,
            1,
            1,
            1,
            mul3([C('#a83c28'), C('#1f5f78'), C('#b98227'), C('#3f6b45'), [0.5, 0.5, 0.5]][(R() * 5) | 0], 0.9),
          );
      if (R() < 0.02) at('grue', s, -34, 1, [1, 1, 1], 0, path(s).h);
      if (R() < 0.02) {
        const p = path(s, -(110 + R() * 250));
        add('voilier', p.x, 0, p.z, R() * 6.3, 1.2);
      }
    }
    if (s > SL * 3 + 100 - -0 && s % 4 == 0)
      for (const q of [0, PI]) {
        const p = path(s);
        add('poteau', p.x, p.y, p.z, p.h + q);
      }
  }
  for (const [s, d] of [
    [1050, -170],
    [2350, -230],
    [13900, -190],
    [15700, -170],
  ]) {
    const p = path(s, d);
    add('rocher0', p.x, -3, p.z, 1, 17, 7, 17, [1, 1, 1]);
    add('phare', p.x, 2.4, p.z);
  }
  const lamps = [];
  for (let s = SL * 4 + 40, q = 1; s < TOTAL + 900; s += 34, q = -q) {
    const p = path(s, q * 10.4);
    add('lampadaire', p.x, p.y, p.z, p.h + (q > 0 ? 0 : PI));
    const l = path(s, q * 6.9);
    lamps.push([s, l.x, l.y + 7.9, l.z]);
  }
  for (let s = 100; s < TOTAL; s += 22) {
    const p = path(s + 20);
    if (abs(p.k) > 0.0031) {
      const q = p.k > 0 ? 1 : -1,
        a = path(s, -q * 9.95);
      add('chevron', a.x, a.y, a.z, a.h, q, 1, 1);
    }
  }
  for (let k = 0; k < NS; k++) {
    const l = [90, 110, 80, 70, 90][k];
    for (const d of [120, 800, 2100]) {
      const p = path(k * SL + d, 8.75);
      add('limite' + l, p.x, p.y, p.z, p.h);
    }
    for (const d of [1050, 2350]) {
      const p = path(k * SL + d, 8.85);
      add('radar', p.x, p.y, p.z, p.h);
    }
  }
  for (let k = 0; k <= NS; k++) {
    const p = path(k * SL + (k ? 0 : 14));
    add('porte' + k, p.x, p.y, p.z, p.h);
  }
  return { P, lamps };
}
const round = Math.round,
  ROT = [];
let rotor;
const OBJ = new THREE.Object3D(),
  setM = (m, i, e, flat) => {
    OBJ.position.set(e[0], e[1], e[2]);
    OBJ.rotation.set(0, flat ? 0 : -e[3], 0);
    OBJ.scale.set(e[4], e[5], e[6]);
    OBJ.updateMatrix();
    m.setMatrixAt(i, OBJ.matrix);
  };
let lampL = [];
const lod = [];
const NEAR = 96;
async function buildScene(prog) {
  const T = await buildTrees();
  prog(0.45);
  await pause_();
  const { P, lamps } = placeAll();
  noterObstacles(P);
  lampL = lamps;
  prog(0.6);
  await pause_();
  const pr = props(),
    R = rng(3),
    lib = {};
  for (const n in pr)
    lib[n] = parts(pr[n]).map(({ id, g }) => ({ g, m: MAT[id] || MAT[0], sh: id != 4 && id != 13, tint: id != 8 }));
  const gm = patch(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.9,
      envMapIntensity: 0.8,
    }),
    {
      key: 'herbe',
      vb: SWAY.replaceAll('SWK', '.09'),
      emi: TRANSL,
      end: 'normal=normalize(vNormal);wN=inverseTransformDirection(normal,viewMatrix);',
      snowK: '.8',
    },
  );
  lib.herbe = [{ g: blades(R, 26, 0.55, 0.011, 0.42, C('#3a3f1a'), C('#a3a45a')), m: gm, tint: 1, gr: 1 }];
  lib.lavande = [{ g: blades(R, 46, 0.72, 0.017, 0.52, C('#46573a'), C('#7a56b8'), 1), m: gm, tint: 1, sh: 1, gr: 1 }];
  const rk = terrainMat(1);
  for (let k = 0; k < 2; k++) lib['rocher' + k] = [{ g: boulder(3 + k * 5), m: rk, sh: 1, tint: 1 }];
  for (const n in P) {
    const loin = n.endsWith('~'),
      t0 = T[loin ? n.slice(0, -1) : n],
      near = loin ? t0.far : t0?.near || lib[n],
      far = loin ? 0 : t0?.far,
      sz = n == 'herbe' || n == 'lavande' || far ? 48 : loin ? 240 : 160,
      by = new Map();
    for (const e of P[n]) {
      const k = floor(-e[2] / sz) + (e[9] === undefined ? 0 : (e[9] + 1) * 1e5);
      by.has(k) ? by.get(k).push(e) : by.set(k, [e]);
    }
    for (const [k, L] of by) {
      const rg_ = k > 5e4 ? floor(k / 1e5 + 0.5) - 1 : undefined,
        kz = rg_ === undefined ? k : k - (rg_ + 1) * 1e5,
        mk = (a, flat) =>
          a.map((d) => {
            const m = new THREE.InstancedMesh(d.g, d.m, L.length);
            L.forEach((e, i) => {
              setM(m, i, e, flat);
              if (d.tint) m.setColorAt(i, new THREE.Color(...e[7]));
            });
            m.castShadow = !!d.sh;
            m.receiveShadow = true;
            m.computeBoundingSphere();
            if (d.gr) m.layers.set(1);
            m.visible = false;
            m.matrixAutoUpdate = false;
            scene.add(m);
            return m;
          });
      const A = mk(near, loin),
        B = far ? mk(far, true) : null;
      lod.push({ A, B, a: kz * sz, b: kz * sz + sz, r: rg_, far: loin ? 3800 : FAR[n] || (T[n] ? 1900 : 1300) });
    }
  }
  const M = new Mesh(),
    w = [0.9, 0.9, 0.92];
  M.lathe(
    0,
    0,
    0,
    [
      [-0.4, 0.5],
      [0.2, 0.75],
      [0.7, 0.6],
      [1.1, 0.02],
    ],
    w,
    0,
    14,
  );
  const b = M.n;
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * PI) / 3,
      d = [sin(a), cos(a)],
      e = [cos(a), -sin(a)];
    M.quad(
      [
        [0.5, e[0] * 0.9, e[1] * 0.9],
        [0.2, -e[0] * 0.5, -e[1] * 0.5],
        [0.3, d[0] * 20 - e[0] * 0.1, d[1] * 20 - e[1] * 0.1],
        [0.4, d[0] * 20 + e[0] * 0.2, d[1] * 20 + e[1] * 0.2],
      ],
      w,
      0,
    );
  }
  const rg = parts(M)[0].g;
  rg.rotateY(-PI / 2);
  rotor = new THREE.InstancedMesh(rg, MAT[0], ROT.length);
  rotor.frustumCulled = false;
  scene.add(rotor);
  const wg = new THREE.PlaneGeometry(2, 2, 150, 150);
  wg.rotateX(-PI / 2);
  const wp = wg.attributes.position;
  for (let i = 0; i < wp.count; i++) {
    const f = (x) => Math.sign(x) * (abs(x) * 90 + abs(x) ** 4 * (MONDE ? 17000 : 4800));
    wp.setXYZ(i, f(wp.getX(i)), 0, f(wp.getZ(i)));
  }
  sea = new THREE.Mesh(wg, waterMat());
  sea.frustumCulled = false;
  sea.receiveShadow = false;
  sea.renderOrder = 2;
  scene.add(sea);
}
let sea;
function cull(pc) {
  for (const c of chunks) c.o.visible = c.b > pc + c.near && c.a < pc + c.far && (c.r === undefined || c.r == regCour);
  for (const l of lod) {
    const v = l.b > pc - 50 && l.a < pc + l.far && (l.r === undefined || l.r == regCour),
      n = !l.B || l.a < pc + NEAR;
    for (const m of l.A) m.visible = v && n;
    if (l.B) for (const m of l.B) m.visible = v && !n;
  }
}
function spinRotors(t, wind) {
  for (let i = 0; i < ROT.length; i++) {
    const r = ROT[i];
    OBJ.position.set(r[0], r[1], r[2]);
    OBJ.rotation.set(0, -r[3], t * (0.7 + wind) + r[4], 'YXZ');
    OBJ.scale.setScalar(1);
    OBJ.updateMatrix();
    rotor.setMatrixAt(i, OBJ.matrix);
  }
  rotor.instanceMatrix.needsUpdate = true;
}
