// Downloads the real 3D surveys: IGN (Licence Ouverte 2.0), Terrain Tiles (AWS), Sentinel-2 cloudless 2016 (EOX, CC BY 4.0)
// usage: node tools/download-regions.mjs <folder> (about 220 MB, keep it outside the repository)
import fs from 'node:fs';
const D = process.argv[2];
if (!D) {
  console.error('usage: node tools/download-regions.mjs <folder>');
  process.exit(1);
}
fs.mkdirSync(D, { recursive: true });
export const REG = {
  azur: { lat: 43.452, lon: 6.908, w: 5600, f: 24000 },
  normandie: { lat: 49.708, lon: 0.206, w: 5600, f: 20000 },
  alpes: { lat: 45.924, lon: 6.868, w: 6000, f: 30000 },
  canada: { lat: 51.672, lon: -116.452, w: 6400, f: 30000 },
};
const R = 6378137,
  rad = Math.PI / 180,
  mx = (l) => R * l * rad,
  my = (l) => R * Math.log(Math.tan(Math.PI / 4 + (l * rad) / 2));
const get = async (u, f, min = 2000) => {
  if (fs.existsSync(D + '/' + f)) return;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(90000) });
      const b = Buffer.from(await r.arrayBuffer());
      if (!r.ok || b.length < min) throw r.status + ' ' + b.slice(0, 300);
      fs.writeFileSync(D + '/' + f, b);
      console.log(f, b.length);
      return;
    } catch (e) {
      if (i == 3) console.log('FAILED', f, String(e).slice(0, 300));
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
};
const wms = (l, fmt, b, n, st = '') =>
  `https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=${st}&CRS=EPSG:3857&BBOX=${b.join(',')}&WIDTH=${n}&HEIGHT=${n}&FORMAT=${encodeURIComponent(fmt)}`;
const jobs = [];
for (const [k, r] of Object.entries(REG)) {
  const c = Math.cos(r.lat * rad),
    X = mx(r.lon),
    Y = my(r.lat),
    bb = (w) => [X - w / 2 / c, Y - w / 2 / c, X + w / 2 / c, Y + w / 2 / c],
    N = bb(r.w),
    F = bb(r.f);
  if (k != 'canada') {
    const bil = 'image/x-bil;bits=32';
    jobs.push(
      () =>
        get(wms('IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', bil, N, 2048, 'normal'), k + '_mnt.bil'),
      () =>
        get(wms('IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', bil, N, 2048, 'normal'), k + '_mns.bil'),
      () => get(wms('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES', bil, N, 2048, 'normal'), k + '_rge.bil'),
      () => get(wms('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES', bil, F, 1024, 'normal'), k + '_loin.bil'),
      () => get(wms('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg', N, 4096), k + '_photo.jpg'),
      () => get(wms('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg', F, 2048), k + '_photoloin.jpg'),
    );
    for (const [t, a] of [
      ['BDTOPO_V3:batiment', 'bat'],
      ['BDTOPO_V3:troncon_de_route', 'route'],
    ])
      for (let p = 0; p < (a == 'bat' ? 3 : 2); p++)
        jobs.push(() =>
          get(
            `https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${t}&SRSNAME=EPSG:3857&OUTPUTFORMAT=application/json&COUNT=5000&STARTINDEX=${p * 5000}&BBOX=${N.join(',')},EPSG:3857`,
            k + '_' + a + p + '.json',
            50,
          ),
        );
  } else {
    const s2 = (b) =>
      `https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless_3857&styles=&srs=EPSG:3857&bbox=${b.join(',')}&width=2048&height=2048&format=image/jpeg`;
    jobs.push(
      () => get(s2(N), k + '_photo.jpg'),
      () => get(s2(F), k + '_photoloin.jpg'),
    );
    const W = 2 * Math.PI * R;
    for (const [z, b, n] of [
      [14, N, 'p'],
      [12, F, 'l'],
    ]) {
      const s = W / 2 ** z,
        x0 = Math.floor((b[0] + W / 2) / s),
        x1 = Math.floor((b[2] + W / 2) / s),
        y0 = Math.floor((W / 2 - b[3]) / s),
        y1 = Math.floor((W / 2 - b[1]) / s);
      for (let x = x0; x <= x1; x++)
        for (let y = y0; y <= y1; y++)
          jobs.push(() =>
            get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, `ca_${z}_${x}_${y}.png`),
          );
    }
  }
}
let i = 0;
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (i < jobs.length) await jobs[i++]();
  }),
);
