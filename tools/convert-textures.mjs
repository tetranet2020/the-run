// Converts KTX2 (Basis) textures to 1024 px JPEG: node tools/convert-textures.mjs <ktx2 folder>. Needs ffmpeg.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
const lib = 'node_modules/three/examples/jsm/libs/basis/';
const mod = { exports: {} };
const f = vm.runInThisContext(
  '(function(module,exports,require,__dirname,__filename){' +
    fs.readFileSync(lib + 'basis_transcoder.js', 'utf8') +
    '\n;return BASIS})',
);
const BASIS = f(mod, mod.exports, createRequire(import.meta.url), process.cwd() + '/' + lib, lib);
const b = await BASIS({ wasmBinary: fs.readFileSync(lib + 'basis_transcoder.wasm') });
b.initializeBasis();
const dir = process.argv[2];
for (const n of fs.readdirSync(dir)) {
  const k = new b.KTX2File(new Uint8Array(fs.readFileSync(dir + '/' + n)));
  if (!k.isValid()) {
    console.log('invalid', n);
    continue;
  }
  k.startTranscoding();
  const w = k.getWidth(),
    h = k.getHeight(),
    out = new Uint8Array(k.getImageTranscodedSizeInBytes(0, 0, 0, 13));
  const ok = k.transcodeImage(out, 0, 0, 0, 13, 0, -1, -1);
  k.close();
  const q = /ormal/.test(n) ? 4 : 5;
  const r = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      w + 'x' + h,
      '-i',
      '-',
      '-vf',
      'scale=1024:1024',
      '-q:v',
      q,
      'assets/textures/' + n.replace('.ktx2', '.jpg'),
    ],
    { input: out },
  );
  console.log(n, w, h, ok, r.stderr.toString());
}
