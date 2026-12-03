// Preflight verifies actual installed modules, no cloud calls and no Netlify credits.
import assert from 'node:assert/strict';
import { getStore } from '@netlify/blobs';
import api from '../netlify/functions/api.mjs';
import {sanitizeImage} from '../netlify/functions/lib/image.mjs';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
assert.equal(typeof getStore,'function');assert.equal(typeof api,'function');
const original=await readFile(new URL('../public/icons/icon-192.png',import.meta.url));
const input=await sharp(original).withMetadata().png().toBuffer();const output=await sanitizeImage(input);const metadata=await sharp(output).metadata();
assert.equal(metadata.format,'webp');assert.ok(!metadata.exif);assert.ok(output.length<=300000);assert.ok(metadata.width<=1200);
console.log('OK: módulos reais Netlify Blobs e Sharp, import da Function e sanitização de imagem local. Nenhuma chamada cloud.');
