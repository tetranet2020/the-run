// Checks that every text shown by the game exists in every language, and that no translation is unused.
// usage: npm run check:translations
import fs from 'node:fs';
const src = fs
  .readdirSync('src')
  .filter((f) => f.endsWith('.js') && f != 'i18n.js')
  .map((f) => fs.readFileSync('src/' + f, 'utf8'))
  .join('\n');
const i18n = fs.readFileSync('src/i18n.js', 'utf8');
const TEXTS = new Function(i18n.slice(i18n.indexOf('const LANGS'), i18n.indexOf('const LANG =')) + ';return TEXTS')();
const used = new Set();
for (const m of src.matchAll(/\btr\(\s*('(?:[^'\\\n]|\\.)*')\s*,?\s*\)/g)) used.add(new Function('return ' + m[1])());
const page = fs
  .readFileSync('src/index.html', 'utf8')
  .split('<body>')[1]
  .replace(/<script>[\s\S]*?<\/script>/g, '')
  .replaceAll('&amp;', '&');
const same = /^([\d\W]*|[A-Z](, [A-Z])*|The|Run|Pause|points|The Run)$/; // identical in every language, or filled in by the game
const add = (s) => (s = s.trim().replace(/\s+/g, ' ')) && !same.test(s) && used.add(s);
for (const m of page.matchAll(/>([^<]+)</g)) add(m[1]);
for (const m of page.matchAll(/aria-label="([^"]+)"/g)) add(m[1]);
let bad = 0;
for (const [lang, t] of Object.entries(TEXTS)) {
  for (const s of used) if (!(s in t)) (bad++, console.error(lang + ': missing', JSON.stringify(s)));
  for (const s in t) if (!used.has(s)) (bad++, console.error(lang + ': unused', JSON.stringify(s)));
}
console.log(used.size + ' texts, ' + Object.keys(TEXTS).length + ' translation(s), ' + bad + ' problem(s)');
process.exit(bad ? 1 : 0);
