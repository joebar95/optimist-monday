/** Contrôles après construction : chemins GitHub Pages, manifest, Service Worker, pré-cache exhaustif. */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const BASE = '/optimist-monday/';
const dist = 'dist';
const errors = [];
const ok = (c, m) => { if (!c) errors.push(m); };
const files = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));

const html = readFileSync(join(dist, 'index.html'), 'utf8');
ok(html.includes(`href="${BASE}manifest.webmanifest"`), 'index.html : lien manifest incorrect');
ok(html.includes(`${BASE}icons/apple-touch-icon.png`), 'index.html : apple-touch-icon manquant');
ok(html.includes('apple-mobile-web-app-capable'), 'index.html : méta iOS manquante');
ok(!/(src|href)="\/(?!optimist-monday\/)/.test(html), 'index.html : ressource hors du sous-chemin /optimist-monday/');
for (const m of html.matchAll(/(?:src|href)="\/optimist-monday\/([^"]+)"/g)) ok(existsSync(join(dist, m[1])), `ressource référencée absente : ${m[1]}`);

const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
ok(manifest.start_url.startsWith(BASE) && manifest.scope === BASE, 'manifest : start_url/scope incorrects');
ok(manifest.display === 'standalone', 'manifest : display doit être standalone');
for (const i of manifest.icons) ok(existsSync(join(dist, i.src)), `manifest : icône absente ${i.src}`);

const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
ok(!sw.includes('__SW_VERSION__') && !sw.includes('__PRECACHE_URLS__'), 'sw.js : gabarit non remplacé');
const precache = JSON.parse(sw.match(/const PRECACHE = (\[.*?\]);/s)[1]);
const all = files(dist).map((f) => './' + relative(dist, f).split('\\').join('/')).filter((f) => !['./sw.js', './404.html', './version.json'].includes(f));
for (const f of all) ok(precache.includes(f), `sw.js : fichier non pré-caché ${f}`);
for (const f of precache) ok(f === './' || existsSync(join(dist, f.slice(2))), `sw.js : entrée de pré-cache inexistante ${f}`);
ok(existsSync(join(dist, '404.html')), '404.html absent');
const js = files(join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n');
ok(js.includes('Make Mondays Matter') || js.includes('OptiMIST Monday'), 'bundle : contenu applicatif introuvable');
ok(js.includes('Collection OptiMIST') && js.includes('SURPRISE'), 'bundle : bibliothèques/écrans manquants');
ok(!/ghp_[A-Za-z0-9]{20,}|github_pat_/.test(js + html + sw), 'secret potentiel détecté dans le build');

if (errors.length) { console.error('✗ Vérification du build :\n - ' + errors.join('\n - ')); process.exit(1); }
console.log(`✓ Build vérifié : ${all.length} fichiers, ${precache.length} entrées pré-cachées, base ${BASE}`);
