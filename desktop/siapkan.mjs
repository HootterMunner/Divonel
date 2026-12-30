/* Menyalin aplikasi web (index.html, editor/, player/) ke desktop/dist. Kode yang sama dengan versi web;
   hanya dua hal dibuang karena aplikasi harus jalan tanpa internet: huruf Google Fonts dan pustaka Cloud Sync. */
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const sini = dirname(fileURLToPath(import.meta.url)), akar = join(sini, '..'), dist = join(sini, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
for (const nama of ['editor', 'player']) cpSync(join(akar, nama), join(dist, nama), { recursive: true });

let html = readFileSync(join(akar, 'index.html'), 'utf8');
const buang = (pola, apa) => {
  const sebelum = html;
  html = html.replace(pola, '');
  if (html === sebelum) throw new Error('siapkan: tidak menemukan ' + apa + ' di index.html');
};
buang(/^.*fonts\.(googleapis|gstatic)\.com.*\r?\n/gm, 'huruf Google Fonts');
buang(/^.*cdn\.jsdelivr\.net\/npm\/@supabase.*\r?\n/gm, 'pustaka Cloud Sync');
writeFileSync(join(dist, 'index.html'), html);
console.log('desktop/dist siap');
