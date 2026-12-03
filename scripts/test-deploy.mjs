// Dependency-free structural verification of the independent Netlify backend.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const file=async f=>readFile(new URL(`../${f}`,import.meta.url),'utf8');
const [packageJSON, vite, config, handler, api, context, booking, worker, docs] = await Promise.all([
  file('package.json'),file('vite.config.ts'),file('netlify.toml'),
  file('netlify/functions/lib/handler.mjs'),file('netlify/functions/api.mjs'),
  file('src/context/AuthContext.tsx'),file('src/components/public/BookingModal.tsx'),
  file('scripts/service-worker.template.js'),file('README.md')
]);
const pkg=JSON.parse(packageJSON);
assert.equal(pkg.dependencies['@supabase/supabase-js'],undefined);
assert.match(pkg.dependencies['@netlify/blobs'],/^\^11\./);
assert.doesNotMatch(vite,/VITE_SUPABASE|loadEnv/);
assert.match(config,/publish = "dist"/);
assert.match(handler,/onlyIfNew:true/);
assert.match(handler,/HttpOnly; Secure; SameSite=Strict/);
assert.match(handler,/service_id:null/);
assert.doesNotMatch(handler,/ACLINIC_ONLINE_REQUESTS|ACLINIC_BOOKING_PAUSED|ACLINIC_DEMO_REQUESTS/);
assert.doesNotMatch(handler,/client_name|client_phone/);
assert.match(config,/from = "\/admin\.html"/);
assert.match(api,/getStore/);
assert.match(context,/appApi\.login/);
assert.match(booking,/appApi\.slots/);
assert.match(booking,/appApi\.book/);
assert.match(worker,/\.netlify\/functions/);
assert.match(docs,/sem Neon e sem Supabase/);
console.log('OK: aplicação desacoplada do Supabase, Netlify Functions, Blobs, PWA e credenciais no servidor.');
