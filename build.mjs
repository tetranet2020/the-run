// Bundles code, libraries and textures into a single HTML file that plays offline.
// npm run build -> dist/the-run.html (add --readable to skip minification)
import fs from 'node:fs';
import { build } from 'esbuild';
const r = (f) => fs.readFileSync(f, 'utf8'),
  b64 = (f) =>
    'data:image/' + (f.endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const t = (n) => b64('assets/textures/' + n + '.jpg'),
  ez = 'node_modules/@dgreenheck/ez-tree/src/lib/assets/',
  S = [
    'marble_cliff_01',
    'aerial_grass_rock',
    'withered_grass',
    'leaves_forest_ground',
    'snow_02',
    'rock_face_03',
    'clean_asphalt',
  ],
  F = ['Facade018A', 'Facade019A', 'Facade020A'];
const TEX = {
  col: S.map((s) => t(s + '_albedo')),
  nor: S.map((s) => t(s + '_normal')),
  fac: F.map((s) => t(s + '_Color')),
  facN: F.map((s) => t(s + '_NormalGL')),
  stone: t('old_stone_wall_albedo'),
  stoneN: t('old_stone_wall_normal'),
  plaster: t('yellow_plaster_albedo'),
  plasterN: t('yellow_plaster_normal'),
  roof: t('clay_roof_tiles_02_albedo'),
  roofN: t('clay_roof_tiles_02_normal'),
  water: t('waternormals'),
  leaf: Object.fromEntries(['pine', 'ash', 'aspen', 'oak'].map((k) => [k, b64(ez + 'leaves/' + k + '_color.png')])),
  bark: Object.fromEntries(['pine', 'oak', 'birch'].map((k) => [k, b64(ez + 'bark/' + k + '_color_1k.jpg')])),
  barkN: Object.fromEntries(['pine', 'oak', 'birch'].map((k) => [k, b64(ez + 'bark/' + k + '_normal_1k.jpg')])),
};
const pa = 'assets/people/',
  pj = (n) =>
    'data:image/' + (n.endsWith('webp') ? 'webp' : 'jpeg') + ';base64,' + fs.readFileSync(pa + n).toString('base64');
TEX.pass = {
  def: JSON.parse(r(pa + 'people.json')),
  bin: fs.readFileSync(pa + 'people.bin').toString('base64'),
  img: Object.fromEntries(
    fs
      .readdirSync(pa)
      .filter((n) => /\.(jpg|webp)$/.test(n))
      .map((n) => [n.split('.')[0], pj(n)]),
  ),
};
const rg = 'assets/regions/',
  w64 = (n) => 'data:image/webp;base64,' + fs.readFileSync(rg + n + '.webp').toString('base64');
TEX.monde = {
  meta: JSON.parse(r(rg + 'world.json')),
  bin: fs.readFileSync(rg + 'world.bin').toString('base64'),
  route: fs.readFileSync(rg + 'route.bin').toString('base64'),
  photo: ['azur', 'normandie', 'alpes', 'canada'].map((k) => [w64(k), w64(k + '_loin')]),
};
const src =
  `import * as THREE from 'three';import * as PP from 'postprocessing';import {N8AOPostPass} from 'n8ao';import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';import {Tree} from './node_modules/@dgreenheck/ez-tree/src/lib/tree.js';import {TreePreset} from './node_modules/@dgreenheck/ez-tree/src/lib/presets/index.js';
const TX={},TEX=window.__TEX;delete window.__TEX;\n` +
  [
    'i18n',
    'world',
    'render',
    'scenery',
    'regions',
    'weather',
    'cars',
    'people',
    'sound',
    'traffic',
    'physics',
    'offroad',
    'game',
  ]
    .map((f) => r('src/' + f + '.js'))
    .join('\n');
const o = await build({
  stdin: { contents: src, resolveDir: process.cwd(), sourcefile: 'game.js' },
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  minify: !process.argv.includes('--readable'),
  legalComments: 'inline',
  logLevel: 'warning',
  plugins: [
    {
      name: 'ez',
      setup(b) {
        b.onResolve({ filter: /\.\/textures$/ }, () => ({ path: 'empty', namespace: 'ez' }));
        b.onLoad({ filter: /.*/, namespace: 'ez' }, () => ({
          contents: 'export const getBarkTexture=()=>null,getLeafTexture=()=>null;',
        }));
      },
    },
  ],
});
// The single HTML file carries the licence texts of everything bundled in it.
const licences = [
  r('LICENSE'),
  r('THIRD_PARTY_NOTICES.md'),
  ...['three/LICENSE', 'postprocessing/LICENSE.md', 'n8ao/LICENSE', '@dgreenheck/ez-tree/LICENSE'].map(
    (f) => '===== ' + f + ' =====\n' + r('node_modules/' + f),
  ),
].join('\n\n');
const js = o.outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(
  'dist/the-run.html',
  r('src/index.html')
    .replace('/*GAME*/', () => 'window.__TEX=' + JSON.stringify(TEX) + ';\n' + js)
    .replace('</body>', () => '<script type="text/plain" id="licences">\n' + licences + '\n</script></body>'),
);
console.log('dist/the-run.html', (fs.statSync('dist/the-run.html').size / 1e6).toFixed(1) + ' MB');
