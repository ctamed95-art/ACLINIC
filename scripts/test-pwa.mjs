// Dependency-free checks for Netlify/PWA distribution and SW safety.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const load = (name) => readFile(join(root, name), 'utf8');
const manifest = JSON.parse(await load('public/manifest.webmanifest'));
const netlify = await load('netlify.toml');
const html = await load('index.html');
const entry = await load('src/main.tsx');
const component = await load('src/components/InstallApp.tsx');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.scope, '/');
assert.equal(manifest.start_url, '/');
assert.equal(manifest.lang, 'es-BO');
assert.equal(manifest.name, 'ACLINIC | Medicina Estética');
assert.equal(manifest.short_name, 'ACLINIC');
assert.match(html, /ACLINIC/);
assert.match(netlify, /publish\s*=\s*"dist"/);
assert.match(netlify, /command\s*=\s*"npm run build"/);
assert.match(netlify, /from\s*=\s*"\/\*"/);
assert.match(html, /rel="manifest"/);
assert.match(html, /rel="apple-touch-icon"/);
for (const asset of ['icons/icon-192.png','icons/icon-512.png','brand/logo.jpg']) {
  const file = await readFile(join(root, 'public', asset));
  assert(file.length > 1024, `${asset} ausente ou vazio`);
}

assert.match(entry, /navigator\.serviceWorker\.register\('\/service-worker\.js'/);
assert.match(component, /beforeinstallprompt/);
assert.match(component, /appinstalled/);
assert.match(component, /popstate/);

for (const icon of manifest.icons) {
  const image = await readFile(join(root, 'public', icon.src.replace(/^\//, '')));
  assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a', `${icon.src} PNG inválido`);
  const [w, h] = icon.sizes.split('x').map(Number);
  assert.equal(image.readUInt32BE(16), w);
  assert.equal(image.readUInt32BE(20), h);
}

const source = await load('scripts/service-worker.template.js');
assert.match(source, /request\.method !== 'GET'/);
assert.match(source, /url\.origin !== self\.location\.origin/);
assert.match(source, /url\.pathname\.startsWith/);
assert.doesNotMatch(source, /\.put\(request, /);

let generated;
try {
  await access(join(root, 'dist/service-worker.js'));
  generated = await load('dist/service-worker.js');
} catch { /* Source-only distribution: compiled build is created by Netlify. */ }

if (generated) {
  assert(!generated.includes('__APP_SHELL__'));
  assert(generated.includes('/index.html'));
  const listeners = {};
  const entries = new Map();
  const cache = {
    async addAll(paths) { for (const path of paths) entries.set(path, { url: path, ok: true }); },
    async match(path) { return entries.get(path); },
    async put(path, response) { entries.set(path, response); },
  };
  const context = {
    URL,
    Promise,
    Response: { error: () => ({ ok: false }) },
    self: {
      location: { origin: 'https://example.invalid' },
      addEventListener: (name, fn) => { listeners[name] = fn; },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
    caches: {
      open: async () => cache,
      match: (path) => cache.match(path),
      keys: async () => [],
      delete: async () => {},
    },
    fetch: async (req) => {
      if (req.url.endsWith('offline-test')) throw new Error('offline');
      return { ok: true, type: 'basic', clone() { return this; } };
    },
  };
  vm.runInNewContext(generated, context);
  await new Promise((resolve, reject) => listeners.install({ waitUntil: (p) => p.then(resolve, reject) }));
  assert(entries.has('/index.html'));
  let invoked = false;
  listeners.fetch({ request: { url: 'https://example.net/rest/v1/appointments', method: 'GET', mode: 'cors' }, respondWith: () => { invoked = true; } });
  assert(!invoked, 'API externa não pode ser cacheada');
  listeners.fetch({ request: { url: 'https://example.invalid/', method: 'POST', mode: 'navigate' }, respondWith: () => { invoked = true; } });
  assert(!invoked, 'POST não pode ser cacheado');
  for(const path of ['/admin.html','/.netlify/functions/api?op=appointments','/api/v4?action=config']){listeners.fetch({request:{url:'https://example.invalid'+path,method:'GET',mode:'navigate'},respondWith:()=>{invoked=true}});assert(!invoked,'Admin e API nunca devem ser cacheados');}
  let fallback;
  listeners.fetch({ request: { url: 'https://example.invalid/offline-test', method: 'GET', mode: 'navigate' }, respondWith: (p) => { fallback = p; }, waitUntil: () => {} });
  assert.equal((await fallback).url, '/index.html');
}
console.log(`OK: configuração Netlify, PWA, ${manifest.icons.length} ícones, instalação e segurança de cache${generated ? ', SW compilado' : ' (build pendente)'}.`);
