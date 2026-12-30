/* Menjalankan tes Divonel sekaligus atau per bagian, lengkap dengan lama tiap bagian.
     node berkas/uji-semua.mjs                 semua bagian
     node berkas/uji-semua.mjs mesin tata      hanya bagian yang disebut
     node berkas/uji-semua.mjs --cepat         hanya yang tanpa browser (hitungan detik)
     node berkas/uji-semua.mjs --satu ...      jalankan bergantian, bukan berbarengan
   Server di port 8765 dinyalakan sendiri bila belum ada. */
import { spawn } from 'node:child_process';
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TANPA_BROWSER = ['mesin', 'gempur'];
const SEMUA = [...TANPA_BROWSER, 'ekspor', 'media', 'adegan', 'paket', 'tata', 'layar', 'layarsistem', 'tulis', 'alur', 'formulir', 'visual', 'desktop', 'tutup', 'ide'];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.md': 'text/plain; charset=utf-8' };

const arg = process.argv.slice(2), bendera = arg.filter(a => a.startsWith('--')), pilih = arg.filter(a => !a.startsWith('--'));
const ada = SEMUA.filter(n => existsSync(path.join(AKAR, 'berkas', 'uji-' + n + '.mjs')));
let daftar = bendera.includes('--cepat') ? ada.filter(n => TANPA_BROWSER.includes(n)) : ada;
if (pilih.length) {
  const asing = pilih.filter(n => !ada.includes(n));
  if (asing.length) { console.log('Bagian tidak dikenal: ' + asing.join(', ') + '\nYang ada: ' + ada.join(' ')); process.exit(2); }
  daftar = ada.filter(n => pilih.includes(n));
}

function cekServer() {
  return new Promise(res => { const r = http.get('http://localhost:8765/index.html', x => { x.resume(); res(x.statusCode === 200); }); r.on('error', () => res(false)); r.setTimeout(1500, () => { r.destroy(); res(false); }); });
}
let server = null;
if (daftar.some(n => !TANPA_BROWSER.includes(n)) && !(await cekServer())) {
  server = http.createServer(async (q, s) => {
    try {
      let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(AKAR, path.normalize(p));
      if (!f.startsWith(AKAR)) throw 0;
      const isi = await readFile(f);
      s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      s.end(isi);
    } catch (_) { s.writeHead(404); s.end('tidak ada'); }
  });
  await new Promise((res, rej) => { server.on('error', rej); server.listen(8765, res); });
}

function jalankan(nama) {
  return new Promise(res => {
    const t0 = Date.now(); let keluar = '';
    const p = spawn(process.execPath, [path.join(AKAR, 'berkas', 'uji-' + nama + '.mjs')], { cwd: AKAR });
    const tampung = d => { keluar += d; };
    p.stdout.on('data', tampung); p.stderr.on('data', tampung);
    const batas = setTimeout(() => p.kill('SIGKILL'), 900000);
    p.on('close', kode => {
      clearTimeout(batas);
      const baris = keluar.split('\n');
      const lulus = baris.filter(b => b.startsWith('LULUS')).length, gagal = baris.filter(b => b.startsWith('GAGAL')).length;
      const rusak = kode !== 0 || gagal > 0 || (lulus === 0 && !TANPA_BROWSER.includes(nama));
      res({ nama, kode, lulus, gagal, rusak, detik: (Date.now() - t0) / 1000, keluar });
    });
  });
}

const t0 = Date.now(), antre = [...daftar], hasil = [];
const jalur = bendera.includes('--satu') ? 1 : 2;
async function pekerja(dariBelakang) {
  while (antre.length) {
    const nama = dariBelakang ? antre.pop() : antre.shift();
    const h = await jalankan(nama); hasil.push(h);
    console.log(`${h.rusak ? 'GAGAL' : 'ok   '} ${h.nama.padEnd(12)} lulus ${String(h.lulus).padStart(4)}  gagal ${String(h.gagal).padStart(3)}  ${h.detik.toFixed(1)} dtk`);
    if (h.rusak) console.log(h.keluar.split('\n').filter(b => b && !b.startsWith('LULUS') && !b.includes('agent-proxy')).slice(0, 25).map(b => '      ' + b.slice(0, 300)).join('\n'));
    await writeFile(path.join('/tmp', 'uji-' + nama + '.log'), h.keluar).catch(() => {});
  }
}
// jalur kedua mengambil dari belakang supaya uji antarmuka (paling lama) berjalan berbarengan dengan yang lain
await Promise.all(jalur === 1 ? [pekerja(false)] : [pekerja(false), pekerja(true)]);
const total = hasil.reduce((a, h) => a + h.lulus, 0), rusak = hasil.filter(h => h.rusak);
console.log(`\n${rusak.length ? 'ADA YANG GAGAL: ' + rusak.map(h => h.nama).join(', ') : 'Semua lulus'} (${total} pemeriksaan, ${((Date.now() - t0) / 1000).toFixed(0)} detik)`);
if (server) server.close();
process.exit(rusak.length ? 1 : 0);
