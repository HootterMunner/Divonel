/* Uji .exe sungguhan di Windows (dipakai GitHub Actions): jendela dibuka, disambungi lewat port debug WebView2,
   lalu folder proyek, penolakan akses, penyimpanan token Windows, dan HTTPS ke GitHub dicoba.
     node uji-exe.mjs jalur\ke\Divonel.exe
   PERHATIAN: menimpa daftar folder aplikasi; jangan dijalankan di komputer yang sudah memakai Divonel. */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

if (!process.env.CI) { console.log('Hanya untuk GitHub Actions (set CI=1 bila sengaja).'); process.exit(2); }
const exe = path.resolve(process.argv[2]), hasil = path.resolve('hasil-uji'), folder = path.join(os.tmpdir(), 'divonel-proyek-uji');
let gagal = 0;
const ok = (n, c, d = '') => { if (!c) gagal++; console.log((c ? 'LULUS ' : 'GAGAL ') + n + (c ? '' : ' :: ' + d)); };
const tunggu = ms => new Promise(r => setTimeout(r, ms));
/* polling sendiri: isi aplikasi melarang eval, jadi waitForFunction tidak diandalkan */
const sampai = async (p, f, batas = 30000) => { for (const t = Date.now(); Date.now() - t < batas; await tunggu(250)) if (await p.evaluate(f).catch(() => false)) return true; throw new Error('habis waktu menunggu: ' + f); };

fs.mkdirSync(hasil, { recursive: true });
fs.rmSync(folder, { recursive: true, force: true });
fs.mkdirSync(folder, { recursive: true });
const konfig = path.join(process.env.APPDATA, 'io.github.hoottermunner.divonel');
fs.mkdirSync(konfig, { recursive: true });
fs.writeFileSync(path.join(konfig, 'folder.txt'), folder); // pengganti dialog "Pilih folder"

const app = spawn(exe, [], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9222' }, stdio: 'ignore' });
let br;
try {
  for (let i = 0; i < 60 && !br; i++) { await tunggu(1000); br = await chromium.connectOverCDP('http://127.0.0.1:9222').catch(() => null); }
  if (!br) throw new Error('aplikasi tidak bisa disambungi dalam 60 detik (hidup: ' + (app.exitCode === null) + ')');
  const p = br.contexts()[0].pages()[0] || await br.contexts()[0].waitForEvent('page');
  const galat = [];
  p.on('pageerror', e => galat.push(e.message));
  await sampai(p, () => typeof db !== 'undefined' && typeof desktop !== 'undefined' && !!document.querySelector('[data-a="demo"]'));
  ok('Jendela terbuka tanpa galat', await p.evaluate(() => desktop && window.__galat.length === 0), await p.evaluate(() => JSON.stringify(window.__galat)));
  await p.screenshot({ path: path.join(hasil, '1-pustaka.png') });
  await p.click('[data-a="demo"][data-id="tulis"]');
  await sampai(p, async () => { const s = S(); if (!s) return false; const v = Object.values((await buatManifest(s.id)).aset); return v.length === 5 && v.every(a => a.ukuran > 0); });
  const simpan = await p.evaluate(async f => { const id = db.active; dkSetTautan(id, { folder: f, hash: '', galat: '' }); return [await dkSimpan(id), dkTautan(id).galat]; }, folder);
  ok('Contoh disimpan ke folder', simpan[0] === 'tersimpan' && fs.existsSync(path.join(folder, 'proyek.json')) && fs.readdirSync(path.join(folder, 'aset')).length === 5, JSON.stringify(simpan));
  await p.evaluate(() => { S().title = 'Diubah di Windows'; save(); render(); });
  await tunggu(2500);
  ok('Simpan otomatis dengan cadangan', JSON.parse(fs.readFileSync(path.join(folder, 'proyek.json'), 'utf8')).cerita.title === 'Diubah di Windows' && fs.readdirSync(path.join(folder, '.cadangan')).length >= 1);
  const tolak = await p.evaluate(async f => {
    const coba = async (c, a) => { try { await dkPanggil(c, a); return 'LOLOS'; } catch (e) { return 'ditolak'; } };
    return [await coba('baca', { folder: 'C:\\Windows', nama: 'proyek.json' }), await coba('tulis', { folder: f, nama: '..\\x', isi: '' }), await coba('tulis', { folder: f, nama: 'aset/CON', isi: '' }),
      await coba('gh_api', { repo: 'a/b', metode: 'DELETE', jalur: '', badan: null })];
  }, folder);
  ok('Akses di luar proyek ditolak', tolak.every(x => x === 'ditolak'), JSON.stringify(tolak));
  // diperiksa dari dalam setTimeout: perintah dari alat uji sendiri boleh melewati larangan eval
  ok('JavaScript cerita tidak bisa dijalankan', await p.evaluate(() => new Promise(r => setTimeout(() => { try { new Function('return 1')(); r(false); } catch (e) { r(e.name === 'EvalError'); } }, 0))));
  const gh = await p.evaluate(async () => {
    const repo = 'divonel-uji/dari-exe';
    await dkPanggil('gh_token_simpan', { repo, token: 'github_pat_uji_tidak_sah_000000000000' });
    const ada = await dkPanggil('gh_token_ada', { repo });
    const jawab = await dkPanggil('gh_api', { repo, metode: 'GET', jalur: '', badan: null });
    await dkPanggil('gh_keluar', { repo });
    return { ada, status: jawab.status, sesudah: await dkPanggil('gh_token_ada', { repo }) };
  });
  ok('Token disimpan di Windows, HTTPS ke GitHub jalan, Keluar menghapusnya', gh.ada && gh.status === 401 && !gh.sesudah, JSON.stringify(gh));
  await p.evaluate(() => { diPustaka = true; render(); });
  await p.click('[data-a="dk-proyek"]');
  await tunggu(1000);
  await p.screenshot({ path: path.join(hasil, '2-proyek-github.png') });
  ok('Tidak ada galat halaman', galat.length === 0 && await p.evaluate(() => window.__galat.length === 0), galat.join(' | '));
} catch (e) {
  ok('Uji berjalan sampai selesai', false, e.message);
} finally {
  await br?.close().catch(() => {});
  app.kill();
}
process.exit(gagal ? 1 : 0);
