/* Uji .exe sungguhan di Windows (dipakai GitHub Actions). .exe disalin ke folder di drive D: lalu dijalankan dari sana.
     node uji-exe.mjs jalur\ke\Divonel.exe            → .exe uji (dibangun dengan --features uji): disambungi lewat port debug,
                                                       lalu folder proyek, penolakan akses, token Windows, dan HTTPS dicoba.
     node uji-exe.mjs jalur\ke\Divonel.exe --polos    → .exe yang dibagikan: jalan, data di sebelah .exe, tidak ada port debug.
   Di keduanya dipastikan tidak ada folder aplikasi yang dibuat di drive C:. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

if (!process.env.CI) { console.log('Hanya untuk GitHub Actions (set CI=1 bila sengaja).'); process.exit(2); }
const polos = process.argv.includes('--polos');
const akar = 'D:\\divonel-' + (polos ? 'polos' : 'uji'), exe = path.join(akar, 'Divonel.exe'), data = path.join(akar, 'DivonelData');
const folder = path.join(akar, 'proyek'), hasil = path.resolve('hasil-uji');
const diC = [process.env.APPDATA, process.env.LOCALAPPDATA].map(d => path.join(d, 'io.github.hoottermunner.divonel'));
let gagal = 0;
const ok = (n, c, d = '') => { if (!c) gagal++; console.log((c ? 'LULUS ' : 'GAGAL ') + n + (c ? '' : ' :: ' + d)); };
const tunggu = ms => new Promise(r => setTimeout(r, ms));
/* polling sendiri: isi aplikasi melarang eval, jadi waitForFunction tidak diandalkan */
const sampai = async (p, f, batas = 30000) => { for (const t = Date.now(); Date.now() - t < batas; await tunggu(250)) if (await p.evaluate(f).catch(() => false)) return true; throw new Error('habis waktu menunggu: ' + f); };

fs.mkdirSync(hasil, { recursive: true });
fs.rmSync(akar, { recursive: true, force: true });
fs.mkdirSync(folder, { recursive: true });
fs.copyFileSync(path.resolve(process.argv[2]), exe);
fs.mkdirSync(data, { recursive: true });
fs.writeFileSync(path.join(data, 'folder.txt'), folder); // pengganti dialog "Pilih folder"

const app = spawn(exe, [], { env: { ...process.env, DIVONEL_UJI_PORT: '9222' }, stdio: 'ignore' });
const tersambung = () => fetch('http://127.0.0.1:9222/json/version').then(r => r.ok, () => false);
let br;
try {
  if (polos) {
    await tunggu(20000);
    ok('.exe yang dibagikan tetap berjalan', app.exitCode === null, 'keluar dengan ' + app.exitCode);
    ok('.exe yang dibagikan tidak membuka port debug', !(await tersambung()));
  } else {
    const { chromium } = await import('playwright-core');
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
    ok('Contoh disimpan ke folder di D:', simpan[0] === 'tersimpan' && fs.existsSync(path.join(folder, 'proyek.json')) && fs.readdirSync(path.join(folder, 'aset')).length === 5, JSON.stringify(simpan));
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
    await sampai(p, () => D.textContent.includes('Data aplikasi:'));
    ok('Data aplikasi di sebelah .exe (drive D:)', await p.evaluate(d => D.textContent.includes(d) && !D.textContent.includes('drive C:'), data));
    await p.screenshot({ path: path.join(hasil, '2-proyek-github.png') });
    ok('Tidak ada galat halaman', galat.length === 0 && await p.evaluate(() => window.__galat.length === 0), galat.join(' | '));
  }
  ok('Data WebView (cerita, pengaturan) tertulis di D:', fs.existsSync(path.join(data, 'webview')) && fs.readdirSync(path.join(data, 'webview')).length > 0);
  ok('Tidak ada folder Divonel yang dibuat di C:', diC.every(d => !fs.existsSync(d)), diC.filter(d => fs.existsSync(d)).join(', '));
} catch (e) {
  ok('Uji berjalan sampai selesai', false, e.message);
} finally {
  await br?.close().catch(() => {});
  app.kill();
}
process.exit(gagal ? 1 : 0);
