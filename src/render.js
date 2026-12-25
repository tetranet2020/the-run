// ---------- Three.js renderer, physical sky and volumetric clouds ----------
const V3 = THREE.Vector3,
  cv = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(60, 1, 0.4, MONDE ? 21000 : 6000);
camera.layers.enable(1);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -88, right: 88, top: 88, bottom: -88, near: 1, far: 620 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);
const col3 = () => ({ value: new THREE.Color() }),
  v3 = () => ({ value: new V3() }),
  fl = (x = 0) => ({ value: x });
const UN = {
  uTime: fl(),
  uSun: v3(),
  uSunC: col3(),
  uFogA: col3(),
  uFogS: col3(),
  uFogD: fl(0.0003),
  uFogH: fl(300),
  uWet: fl(),
  uRain: fl(),
  uSnow: fl(),
  uNight: fl(),
  uWind: { value: new THREE.Vector2(1, 0.3) },
  uGust: fl(0.3),
  uFlash: fl(),
  uCol: { value: null },
  uNor: { value: null },
  uRefl: { value: null },
  uReflM: { value: new THREE.Matrix4() },
  uReflOn: fl(),
  uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
  uWat: { value: null },
  uStorm: fl(),
  uHead: v3(),
  uHeadD: v3(),
  uEnv: { value: null },
};
const NOISE = `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb2(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}`;
const FOGF = `uniform vec3 uFogA,uFogS,uSun;uniform float uFogD,uFogH,uFlash;
vec3 fogC(vec3 d){float s=max(dot(d,uSun),0.);return mix(uFogA,uFogS,.35*pow(s,3.)+.65*pow(s,14.))*(1.+uFlash*1.5);}
vec3 fogIt(vec3 c,vec3 w,vec3 cam){vec3 d=w-cam;float D=length(d);d/=D;float h=exp(-max(w.y-cam.y,0.)/uFogH);return mix(fogC(d),c,exp(-pow(D*uFogD,1.15)*h));}`;
// Adds fog, snow, rain, street lamps and headlights to a standard material
function patch(mat, o = {}) {
  mat.fog = false;
  const key = o.key || 'base';
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, UN, o.u || {});
    sh.vertexShader =
      'varying vec3 vWP;varying vec3 vLP;uniform float uTime,uGust,uStorm;uniform vec2 uWind;\n' +
      (o.vp || '') +
      '\n' +
      sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vn || ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vb || ''))
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvec4 wq_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq_=instanceMatrix*wq_;\n#endif\nvWP=(modelMatrix*wq_).xyz;vLP=position;',
        );
    let f = sh.fragmentShader;
    f =
      `varying vec3 vWP;varying vec3 vLP;uniform float uTime,uWet,uRain,uSnow,uNight,uReflOn;uniform vec3 uSunC,uHead,uHeadD;uniform vec4 uLamp[8];uniform sampler2D uRefl;uniform mat4 uReflM;uniform highp sampler2DArray uCol,uNor;
${NOISE}${FOGF}${o.fp || ''}\n` + f;
    f = f
      .replace('#include <map_fragment>', o.map ?? '#include <map_fragment>')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
   vec3 wN=inverseTransformDirection(normal,viewMatrix);float snowK=0.;
   ${o.end || ''}
   ${
     o.noWet
       ? ''
       : `{float up=${o.upK || 'wN.y'};float w=uWet*smoothstep(-.4,.5,up)*${o.wetK ?? '.8'};diffuseColor.rgb*=1.-.42*w;roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.34),w);
   float s=max(uSnow,${o.snowS || '0.'});snowK=smoothstep(.55-.45*s,1.02-.45*s,up+.35*(ns(vWP.xz*2.7+vWP.y)-.5))*smoothstep(0.,.25,s)*${o.snowK ?? '1.'};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90)*(.86+.2*ns(vWP.xz*5.)),snowK);roughnessFactor=mix(roughnessFactor,.78,snowK);metalnessFactor*=1.-snowK;}`
   }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
   ${o.emi || ''}
   if(uNight>.01){for(int i=0;i<8;i++){vec3 L=uLamp[i].xyz-vWP;float d2=dot(L,L);if(d2>2500.||uLamp[i].w<=0.)continue;L*=inversesqrt(d2);float cone=smoothstep(.05,.75,L.y);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*uNight*(46./(d2+14.))*(max(dot(wN,L),0.)*.85+.15)*cone*2.;}
    vec3 L=vWP-uHead;float d=length(L);L/=d;float sp=smoothstep(.86,.985,dot(L,uHeadD));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.86)*sp*max(dot(wN,-L),.10)*9.*uNight*exp(-d*.020);}`,
      )
      .replace('#include <opaque_fragment>', (o.out || '') + '\n#include <opaque_fragment>')
      .replace(
        '#include <fog_fragment>',
        o.noFog ? '' : 'gl_FragColor.rgb=fogIt(gl_FragColor.rgb,vWP,cameraPosition);',
      );
    if (o.pre) f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + o.pre);
    sh.fragmentShader = f;
  };
  return mat;
}

// Atmosphere: single Rayleigh and Mie scattering, same maths in JS and GLSL
const BR = [5.8e-6, 13.5e-6, 33.1e-6],
  BM = 4e-6,
  RE = 6.36e6,
  RA = 6.42e6;
const sph = (o, d, r) => {
  const b = dot(o, d),
    c = dot(o, o) - r * r,
    h = b * b - c;
  return h < 0 ? -1 : -b + sqrt(h);
};
function trans(o, d, tb, n = 8) {
  const T = sph(o, d, RA),
    dt = T / n;
  let r = 0,
    m = 0;
  for (let i = 0; i < n; i++) {
    const p = o.map((x, k) => x + d[k] * dt * (i + 0.5)),
      h = max(0, hypot(...p) - RE);
    r += exp(-h / 8000) * dt;
    m += exp(-h / 1200) * dt;
  }
  return BR.map((b) => exp(-(b * r + BM * tb * 1.1 * m)));
}
const hitsGround = (o, d) => {
  const b = dot(o, d);
  return b < 0 && dot(o, o) - b * b < RE * RE;
};
function atmo(d, s, tb) {
  const o = [0, RE + 60, 0],
    T = min(sph(o, d, RA), 4e5),
    n = 10,
    dt = T / n;
  let R = [0, 0, 0],
    r = 0,
    m = 0;
  const mu = dot(d, s),
    pr = 0.0597 * (1 + mu * mu),
    g = 0.76,
    pm = (0.1194 * ((1 - g * g) * (1 + mu * mu))) / ((2 + g * g) * (1 + g * g - 2 * g * mu) ** 1.5);
  for (let i = 0; i < n; i++) {
    const p = o.map((x, k) => x + d[k] * dt * (i + 0.5)),
      h = max(0, hypot(...p) - RE),
      a = exp(-h / 8000) * dt,
      b = exp(-h / 1200) * dt;
    r += a;
    m += b;
    const L = hitsGround(p, s) ? [0, 0, 0] : trans(p, s, tb, 4);
    for (let k = 0; k < 3; k++) {
      const A = exp(-(BR[k] * r + BM * tb * 1.1 * m));
      R[k] +=
        A *
        (L[k] * (a * BR[k] * pr + b * BM * tb * pm) +
          (a * BR[k] + b * BM * tb) * 0.012 * (s[1] > -0.05 ? max(0.0, s[1] + 0.12) : 0));
    }
  }
  return R.map((x) => x * 22);
}
const n3 = (() => {
  const N = 64,
    d = new Uint8Array(N ** 3 * 2),
    R = rng(8),
    mk = (f) => {
      const g = new Float32Array(f ** 3).map(() => R());
      return (x, y, z) => {
        x *= f;
        y *= f;
        z *= f;
        const i = x | 0,
          j = y | 0,
          k = z | 0,
          s = (t) => t * t * (3 - 2 * t),
          u = s(x - i),
          v = s(y - j),
          w = s(z - k),
          q = (a, b, c) => g[(a % f) * f * f + (b % f) * f + (c % f)];
        return mix(
          mix(mix(q(i, j, k), q(i + 1, j, k), u), mix(q(i, j + 1, k), q(i + 1, j + 1, k), u), v),
          mix(mix(q(i, j, k + 1), q(i + 1, j, k + 1), u), mix(q(i, j + 1, k + 1), q(i + 1, j + 1, k + 1), u), v),
          w,
        );
      };
    },
    A = [4, 8, 16].map(mk),
    B = [8, 16, 32].map(mk);
  for (let z = 0, i = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const a = x / N,
          b = y / N,
          c = z / N;
        d[i++] = 255 * (A[0](a, b, c) * 0.56 + A[1](a, b, c) * 0.29 + A[2](a, b, c) * 0.15);
        d[i++] = 255 * (B[0](a, b, c) * 0.55 + B[1](a, b, c) * 0.3 + B[2](a, b, c) * 0.15);
      }
  const t = new THREE.Data3DTexture(d, N, N, N);
  t.format = THREE.RGFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
})();
const skyU = {
  uX: v3(),
  uY: v3(),
  uZ: v3(),
  uS: v3(),
  uSL: col3(),
  uTb: fl(1),
  uCov: fl(0.4),
  uDk: fl(0),
  uOff: v3(),
  uN: { value: n3 },
  uNight: UN.uNight,
  uSteps: { value: 30 },
  uMoon: v3(),
};
const skyMat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  depthTest: false,
  depthWrite: false,
  uniforms: skyU,
  vertexShader: `out vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `precision highp float;precision highp sampler3D;in vec2 q;out vec4 o;uniform vec3 uX,uY,uZ,uS,uSL,uOff,uMoon;uniform float uTb,uCov,uDk,uNight;uniform int uSteps;uniform sampler3D uN;
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);const float BM=4e-6,RE=6.36e6,RA=6.42e6;
float sph(vec3 o,vec3 d,float r){float b=dot(o,d),h=b*b-dot(o,o)+r*r;return h<0.?-1.:-b+sqrt(h);}
vec3 atmo(vec3 d){vec3 o=vec3(0,RE+60.,0);float T=min(sph(o,d,RA),4e5),dt=T/14.;vec2 a=vec2(0);vec3 R=vec3(0);float mu=dot(d,uS),pr=.0597*(1.+mu*mu),g=.76,pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 for(int i=0;i<14;i++){vec3 p=o+d*dt*(float(i)+.5);float h=max(length(p)-RE,0.);vec2 e=vec2(exp(-h/8000.),exp(-h/1200.))*dt;a+=e;float b=dot(p,uS);bool hit=b<0.&&dot(p,p)-b*b<RE*RE;vec3 L=vec3(0);
  if(!hit){float t=sph(p,uS,RA)/4.;vec2 l=vec2(0);for(int j=0;j<4;j++){float k=max(length(p+uS*t*(float(j)+.5))-RE,0.);l+=vec2(exp(-k/8000.),exp(-k/1200.))*t;}L=exp(-(BR*l.x+BM*uTb*1.1*l.y));}
  R+=exp(-(BR*a.x+BM*uTb*1.1*a.y))*(L*(e.x*BR*pr+e.y*BM*uTb*pm)+(e.x*BR+e.y*BM*uTb)*.012*max(0.,uS.y+.12));}return R*22.;}
float dens(vec3 p,bool hi){float h=clamp((p.y-1100.)/1700.,0.,1.);vec3 q=(p+uOff)/9000.;float n=texture(uN,q).r*.72+texture(uN,q*3.1).r*.28;float sh=smoothstep(0.,.12,h)*smoothstep(1.,mix(.45,.8,uCov),h);float d=n*sh-(1.-uCov)*.62-.10;if(d<=0.)return 0.;if(hi)d-=texture(uN,q*9.).g*.17*(1.-d);return clamp(d*3.6,0.,1.);}
float hg(float m,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
float jit(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}
void main(){vec3 d=normalize(uX*q.x+uY*q.y+uZ);vec3 c;float Tr=1.;vec3 up=vec3(d.x,max(d.y,.004),d.z);c=atmo(normalize(up));
 vec3 zen=atmo(vec3(0,1,0));c+=uNight*(vec3(.010,.014,.032)+vec3(.05,.028,.018)*exp(-max(d.y,0.)*5.)+vec3(.03,.035,.05)*pow(max(dot(d,uMoon),0.),24.));
 float ov_=smoothstep(.62,.90,uCov);vec3 gz=vec3(dot(zen,vec3(.3,.5,.2))*1.15+dot(uSL,vec3(.3,.5,.2))*.10)*vec3(.95,.99,1.04)*(1.-.62*uDk)+uNight*vec3(.034,.030,.044);c=mix(c,gz,ov_);
 if(d.y>.012){float t0=1100./d.y,t1=min(2800./d.y,42000.);if(t0<t1){int N=uSteps;float dt=(t1-t0)/float(N),t=t0+dt*jit(gl_FragCoord.xy);vec3 A=vec3(0);vec3 L=uNight>.5?uMoon:uS;float mu=dot(d,L),ph=mix(hg(mu,.62),hg(mu,-.2),.35)*9.;vec3 lc=uSL+uNight*vec3(.05,.065,.10);
  vec3 amb=(zen*.9+vec3(dot(uSL,vec3(.3))*.055))*(1.-.72*uDk)+uNight*vec3(.022,.018,.024);
  for(int i=0;i<N;i++){vec3 p=d*t;float D=dens(p,true);if(D>.003){float s=0.;for(int j=1;j<=4;j++)s+=dens(p+L*float(j*j)*42.,false)*float(2*j-1)*42.;float sg=.0052*(1.+uDk);float be=exp(-s*sg)*.75+exp(-s*sg*.22)*.25;float h=clamp((p.y-1100.)/1700.,0.,1.);
    vec3 S=lc*be*(1.-exp(-D*2.+-.35))*ph*(1.-.75*uDk)+amb*(.45+.75*h);float a=exp(-D*sg*dt);A+=Tr*(1.-a)*S;Tr*=a;if(Tr<.02)break;}t+=dt;}
  A=mix(A,vec3(dot(A,vec3(.3,.5,.2)))*vec3(.96,1.,1.05),ov_*.8);float hz=1.-exp(-t0/16000.);c=c*Tr+mix(A,c*(1.-Tr),hz);}}
 if(d.y<0.)c*=mix(1.,.35,smoothstep(0.,-.25,d.y));
 o=vec4(c,Tr);}`,
});
const quadS = new THREE.Scene(),
  quadC = new THREE.Camera(),
  quadM = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    ),
    skyMat,
  );
quadM.frustumCulled = false;
quadS.add(quadM);
const cubeRT = (n) => {
    const r = new THREE.WebGLCubeRenderTarget(n, {
      type: THREE.HalfFloatType,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    return r;
  },
  skyA = cubeRT(704),
  skyS = cubeRT(96),
  pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
UN.uEnv.value = skyA.texture;
const FACE = [
  [
    [0, 0, -1],
    [0, -1, 0],
    [1, 0, 0],
  ],
  [
    [0, 0, 1],
    [0, -1, 0],
    [-1, 0, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, -1, 0],
  ],
  [
    [1, 0, 0],
    [0, -1, 0],
    [0, 0, 1],
  ],
  [
    [-1, 0, 0],
    [0, -1, 0],
    [0, 0, -1],
  ],
];
function skyFace(rt, i, st) {
  const [x, y, z] = FACE[i];
  skyU.uX.value.set(...x);
  skyU.uY.value.set(...y);
  skyU.uZ.value.set(...z);
  skyU.uSteps.value = st;
  renderer.setRenderTarget(rt, i);
  renderer.render(quadS, quadC);
  renderer.setRenderTarget(null);
}
let skyF = 0,
  envT = 0;
function skyTick(dt, all) {
  if (all) for (let i = 0; i < 6; i++) skyFace(skyA, i, 34);
  else skyFace(skyA, (skyF = (skyF + 1) % 6), 34);
  envT -= dt;
  if (all || envT < 0) {
    envT = 1.2;
    for (let i = 0; i < 6; i++) skyFace(skyS, i, 10);
    envRT = pmrem.fromCubemap(skyS.texture, envRT);
    scene.environment = envRT.texture;
  }
}
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(5000, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { ...UN, uFogK: fl(0), uStars: fl(1), uComK: fl(0), uMA: v3(), uMB: v3(), uMT: fl(9) },
    vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 vD;uniform samplerCube uEnv;uniform vec3 uSunC;uniform float uNight,uTime,uFogK,uComK,uMT;uniform vec3 uMA,uMB;${NOISE}${FOGF}
 vec3 comete(vec3 d,vec3 h,vec3 t,float k){if(dot(d,h)<.5)return vec3(0);t=normalize(t-h*dot(t,h));vec3 b=cross(h,t);float x=dot(d,t)*k,y=dot(d,b)*k,r=length(vec2(x,y));vec3 c=vec3(1.,.97,.9)*(exp(-r*420.)*9.+exp(-r*95.)*1.3);if(x>-.004){float X=max(x,0.),yc=y-X*X*1.5,w=.0035+.17*X;float f=.72+.5*ns(vec2(yc/w*4.,X*9.));c+=vec3(1.,.86,.66)*exp(-yc*yc/(w*w))*exp(-X*8.5)*1.15*f*smoothstep(-.004,.004,x);float w2=.0022+.030*X,ra=.6+.6*ns(vec2(y/w2*3.,X*26.-uTime*.15));c+=vec3(.38,.66,1.)*exp(-y*y/(w2*w2))*exp(-X*5.5)*.85*ra*smoothstep(-.004,.004,x);}return c;}
 void main(){vec3 d=normalize(vD);vec4 s=textureCube(uEnv,d);vec3 c=s.rgb;if(uNight>.02&&d.y>0.){vec2 g=d.xz/(d.y+.35)*130.,i=floor(g);float h=h21(i);c+=vec3(.8,.9,1.)*step(.982,h)*smoothstep(.32,.0,length(fract(g)-.5+.3*(vec2(h21(i+3.),h21(i+7.))-.5)))*uNight*s.a*(h-.98)*45.*smoothstep(.02,.3,d.y);}
 if(d.y>0.){float vis=s.a*smoothstep(.02,.12,d.y);c+=(comete(d,normalize(vec3(.30,.25,-1.)),vec3(.42,.62,-.2),1.)+comete(d,normalize(vec3(-.62,.33,-1.)),vec3(-.25,.8,.0),1.9)*.6)*uComK*vis;if(uMT<1.){vec3 a=normalize(mix(uMA,uMB,uMT)),e=normalize(mix(uMA,uMB,max(uMT-.45,0.)));vec3 ab=a-e;float h=clamp(dot(d-e,ab)/max(dot(ab,ab),1e-6),0.,1.);float q=length(d-e-ab*h);c+=vec3(.85,.95,1.)*exp(-q*q*900000.*.35)*h*h*3.2*(1.-uMT*uMT)*vis*(.25+uNight);}}
 float m=dot(d,uSun);c+=uSunC*s.a*smoothstep(.99982,.99992,m)*30.;c*=1.+uFlash*(1.2+2.*ns(d.xz*4.+uTime));
 c=mix(c,fogC(d),clamp(uFogK*exp(-max(d.y,0.)*mix(9.,1.1,uFogK)),0.,1.));gl_FragColor=vec4(min(c,vec3(60.)),1.);}`,
  }),
);
dome.frustumCulled = false;
dome.renderOrder = -1;
scene.add(dome);

// Photo textures
const TL = new THREE.TextureLoader(),
  loadT = (u, srgb) =>
    TL.loadAsync(u).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
async function arrayTex(urls, srgb) {
  const N = 512,
    d = new Uint8Array(N * N * 4 * urls.length),
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  const im = await Promise.all(
    urls.map(async (u) => {
      const i = new Image();
      i.src = u;
      await i.decode();
      return i;
    }),
  );
  im.forEach((i, k) => {
    x.drawImage(i, 0, 0, N, N);
    d.set(x.getImageData(0, 0, N, N).data, k * N * N * 4);
  });
  const t = new THREE.DataArrayTexture(d, N, N, urls.length);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

// Wet road reflection
const reflRT = new THREE.WebGLRenderTarget(960, 540, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  }),
  rcam = new THREE.PerspectiveCamera();
UN.uRefl.value = reflRT.texture;
function reflect(p0, n) {
  const N = new V3(...n),
    P = new V3(...p0),
    mir = (v) => v.clone().sub(P).reflect(N).add(P),
    e = camera.position.clone(),
    t = camera.getWorldDirection(new V3()).add(e);
  rcam.position.copy(mir(e));
  rcam.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(N);
  rcam.lookAt(mir(t));
  rcam.near = camera.near;
  rcam.far = camera.far;
  rcam.updateMatrixWorld();
  rcam.projectionMatrix.copy(camera.projectionMatrix);
  UN.uReflM.value
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(rcam.projectionMatrix)
    .multiply(rcam.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(N, P).applyMatrix4(rcam.matrixWorldInverse),
    c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant + 0.05),
    m = rcam.projectionMatrix.elements,
    q = new THREE.Vector4((Math.sign(c.x) + m[8]) / m[0], (Math.sign(c.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
  c.multiplyScalar(2 / c.dot(q));
  m[2] = c.x;
  m[6] = c.y;
  m[10] = c.z + 1;
  m[14] = c.w;
  rcam.projectionMatrixInverse.copy(rcam.projectionMatrix).invert();
  renderer.setRenderTarget(reflRT);
  renderer.clear();
  renderer.render(scene, rcam);
  renderer.setRenderTarget(null);
}

// Image effects
class Expo extends PP.Effect {
  constructor() {
    super(
      'Expo',
      'uniform float ex;void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){o=vec4(min(i.rgb,vec3(80.))*ex,i.a);}',
      { uniforms: new Map([['ex', new THREE.Uniform(1)]]) },
    );
  }
}
class Lens extends PP.Effect {
  constructor() {
    super(
      'Lens',
      `uniform float bl,fl_,dr,tt,sn;
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 drops(vec2 uv,float sc,float am){vec2 g=uv*vec2(aspect,1.)*sc;vec2 i=floor(g);float h=hh(i),ph=tt*(.22+.2*h)+h*9.;float k=floor(ph),l=fract(ph);vec2 r=vec2(hh(i+k*1.7),hh(i+k*2.9+4.));vec2 c=.25+.5*r;c.y-=l*l*.12;vec2 d=(fract(g)-c);float R=(.05+.13*hh(i+k+8.))*smoothstep(1.,.5,l);float on=step(1.-am,hh(i+k*3.3+2.));float a=smoothstep(R,R*.55,length(d))*on;return vec3(d/max(R,.01)*a,a);}
void mainImage(const in vec4 i,const in vec2 uv0,out vec4 o){vec2 uv=uv0;float w=0.;if(dr>.01){vec3 a=drops(uv,7.,dr*.45)+drops(uv+3.3,15.,dr*.38);uv-=a.xy*.028;w=a.z;}
 vec2 d=uv-vec2(.5,.5);float r=length(d),k=bl*smoothstep(.20,.80,r);vec3 c=vec3(0);if(k>.002){float j=hh(uv0*917.+tt);for(int n=0;n<9;n++)c+=texture2D(inputBuffer,uv-d*k*(float(n)+j)*.012).rgb;c/=9.;}else c=texture2D(inputBuffer,uv).rgb;
 c*=1.+w*.10;c*=1.-.30*smoothstep(.45,1.,r);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c+=fl_;c+=(hh(uv0*731.+tt)-.5)*.010;o=vec4(c,1.);}`,
      {
        attributes: PP.EffectAttribute.CONVOLUTION,
        uniforms: new Map([
          ['bl', new THREE.Uniform(0)],
          ['fl_', new THREE.Uniform(0)],
          ['dr', new THREE.Uniform(0)],
          ['tt', new THREE.Uniform(0)],
          ['sn', new THREE.Uniform(0)],
        ]),
      },
    );
  }
}
const composer = new PP.EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 }),
  expo = new Expo(),
  lens = new Lens(),
  bloom = new PP.BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: 1.5,
    luminanceSmoothing: 0.6,
    intensity: 0.75,
    radius: 0.78,
  });
composer.addPass(new PP.RenderPass(scene, camera));
const ao = new N8AOPostPass(scene, camera, 100, 100);
Object.assign(ao.configuration, {
  aoRadius: 2.2,
  distanceFalloff: 1.2,
  intensity: 2.6,
  halfRes: true,
  gammaCorrection: false,
});
ao.setQualityMode('Low');
composer.addPass(ao);
composer.addPass(
  new PP.EffectPass(camera, bloom, expo, new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.ACES_FILMIC })),
);
composer.addPass(new PP.EffectPass(camera, lens));
let W = 0,
  Hh = 0,
  resScale = 1,
  lastR = '';
function resize() {
  const w = cv.clientWidth || 2,
    h = cv.clientHeight || 2,
    d = min(devicePixelRatio || 1, 1.6) * resScale,
    k = w + '/' + h + '/' + d;
  if (k == lastR) return;
  lastR = k;
  W = w;
  Hh = h;
  renderer.setPixelRatio(d);
  composer.setSize(w, h, false);
  reflRT.setSize(max(2, (w * d * 0.5) | 0), max(2, (h * d * 0.5) | 0));
  camera.aspect = w / h;
}
