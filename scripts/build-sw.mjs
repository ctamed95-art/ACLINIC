import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const template = new URL('./service-worker.template.js', import.meta.url);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const paths = await Promise.all(entries.map(async (entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  }));
  return paths.flat();
}

const paths = (await walk(dist)).filter((path) =>
  /\.(html|js|css|json|webmanifest|svg|png|jpe?g|webp|ico|woff2?)$/i.test(path) &&
  !path.endsWith(`${sep}service-worker.js`) &&
  !path.endsWith(`${sep}_redirects`)
).sort();
if (!paths.some((path) => path.endsWith(`${sep}index.html`))) {
  throw new Error('dist/index.html ausente. Execute vite build antes de gerar o service worker.');
}

const hasher = createHash('sha256');
const assets = [];
for (const path of paths) {
  const name = '/' + relative(dist, path).split(sep).map(encodeURIComponent).join('/');
  assets.push(name);
  hasher.update(name);
  hasher.update(await readFile(path));
}
const version = `aclinic-shell-v9-${hasher.digest('hex').slice(0, 16)}`;
const source = (await readFile(template, 'utf8'))
  .replace('__CACHE_NAME__', version)
  .replace('__APP_SHELL__', JSON.stringify(assets));
await writeFile(join(dist, 'service-worker.js'), source);
console.log(`PWA: ${assets.length} arquivos incluídos no cache (${version}).`);
