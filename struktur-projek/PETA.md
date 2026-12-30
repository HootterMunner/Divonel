# PETA.md — Divonel (peta konteks + arah pengembangan)

Satu-satunya dokumen panduan proyek. Bagian 1–10 menggambarkan **kode SAAT INI**; bagian 11 berisi **keinginan pengembangan lanjutan** (belum dikerjakan). Perbarui bagian 1–9 hanya saat struktur kode berubah. Dokumen lain (TAHAP-UI, KEPUTUSAN, SARAN, RIWAYAT, UJI-DEPLOY, TUJUAN) sudah dihapus dan isinya yang penting digabung di sini. Aturan di dokumen ini boleh diubah bila pemilik proyek menyuruh atau bila perubahan struktur menuntutnya.

Situs statis murni: tanpa bundler, tanpa build. Deploy (mis. Vercel) = unggah folder apa adanya. Jalankan lokal: buka `index.html`, atau `python3 -m http.server`. Lisensi MIT © 2026 Helmy Hidayat.

---

## Aturan Nomor 0 — Prinsip Debugging (WAJIB DIBACA AI & MANUSIA)

Jangan menyentuh database/backend dan hal rumit lainnya sebelum hal-hal kecil terbukti beres. Urutan debug:

1. **Jalur klik.** Apakah `console.log` di fungsi tujuan muncul saat diklik? Kalau tidak, masalahnya di frontend: event, CSS, `data-a`, `data-id`, atribut hilang.
2. **Fungsi.** Kalau log muncul, apakah fungsi mengirim request yang benar? Lihat Network tab.
3. **Database.** Hanya kalau request terkirim tapi gagal, baru periksa RLS, policy, grant, tipe kolom.

Kapan boleh lanjut ke langkah berikutnya (ukuran konkret):

- Dari 1 ke 2: log fungsi muncul **setiap kali** tombol diklik, dan Console tidak menampilkan error merah.
- Dari 2 ke 3: request muncul di Network tab dengan URL, method, dan payload yang benar, tapi responsnya error (4xx/5xx) atau datanya tidak berubah.

Aturan emas: kalau Console browser bisa melakukan operasi yang gagal dilakukan tombol, bug-nya ada di tombol — bukan di database.

Contoh penerapan: tombol Hapus di `cloudListDlg` dipisahkan dari kartu (diletakkan di `<div class="row">` terpisah dengan `data-a="cloud-del-item"`), bukan di dalam elemen ber-`data-a` induk, dan tidak memakai `event.stopPropagation()` — supaya klik tidak "dimakan" event bubbling. Lihat `editor/tampilan/cari-cloud.js` (`cloudListDlg`) dan `editor/aksi/aksi-akun.js` (case `'cloud-del-item'`).

---

---

## 1. Antarmuka (mengikuti blueprint "Web Game Builder")

Layout seperti IDE desktop, satu halaman tanpa scroll (`html,body` 100dvh; hanya Pustaka yang scroll di `main#app`):

```
Topbar:   [logo + nama proyek]   File · Edit · Format · Pengaturan   [Main|Peta] [▶ Play] [▣ panel] [Login]
Sidebar:  + Baru ▾ · cari · Filter ▾ · pohon (Bab → passage cerita; "Sistem (Kode)" → folder/skrip; "Aset") · ⚠ belum tersambung
Main:     header berkas (ikon, judul, status tersambung) + sub-tab  Teks/Cerita | Kode | Properti   (Aset: unggah/pratinjau)
Peta:     docView='map' menggantikan Main; geser/zoom, tarik garis untuk menyambung, klik 2x membuka Editor. TIDAK ada tombol Center/Fit/target.
Panel:    kanan, opsional: Info (tag, warna, masuk/keluar, skrip dipanggil) | Play (iframe player.html)
HP (<768px): topbar ☰ | judul | ⋮ (menu Opsi); sidebar = drawer (+ #ide-scrim); panel = sheet penuh; Peta: lembar bawah.
```

- **Teks**: editor WYSIWYG contenteditable (`ide-teks.js`) → `p.content` (string: teks + `\n` + tag inline b/i/u/a/img/ul/ol/li/h2/h3/blockquote). Pilihan diedit inline sebagai kartu (teks + tujuan via `pemilihBagian` + "+ Bagian" untuk membuat tujuan baru + Syarat dan efek).
- **Kode (Dual-Layer)**: kode khusus tiap bagian disimpan sebagai skrip tersembunyi `f.milik = idBagian`, terhubung lewat `p.refs`; tersembunyi dari pohon/Peta/daftar. Format: baris DSL, lalu baris `css` (memulai gaya CSS, disaring `cssBagian`), lalu baris `js` (JavaScript). `pisah()` di `player/player.js` mengembalikan `{kode,css,js}`. Passage Kode biasa (folder Sistem) bisa dipanggil banyak bagian ("Panggil Passage Kode").
- **Properti**: bab, ★ awal, favorit, gambar latar (aset), tag (`p.tags`/`f.tags`), warna node (`p.warna`/`f.warna`, dipakai Peta), hapus.
- **Aset**: seret & lepas, validasi codec (`validasiAset`), pratinjau, ID, daftar bagian pemakai, hapus. Aset tidak tampil di Peta.
- **Status ⚠**: `ideTersambungP/F/A` (ide-data.js) menandai bagian/skrip/aset yang belum tersambung; tampil di pohon, header, ringkasan sidebar.
- Data model cerita TIDAK berubah selain field opsional di atas (`tags`, `warna`, `fav`, `milik`) — cerita lama tetap valid.

## 2. Struktur folder

```
index.html                 pemuat: semua <link>/<script> (urutan di bagian 3)
player/   mesin.js (wadah MesinD) + mesin-dasar/-status/-ekspresi/-efek/-periksa/-tampilan/-modul/-inti/-teks.js + dsl-ekspresi.js + player-simpan.js + player-riwayat.js + mesin-akhir.js (membentuk objek `Mesin`; dipecah dari satu berkas 1.407 baris pada 2026-12-18), dsl.js (penerjemah), player.js (pemain, simpan/muat, css/js bagian), player.css, player.html (host iframe)
lab/      rpg-dasar.js (modul contoh Mesin.rpgDasar)
berkas/   uji-semua.mjs (jalankan semua/sebagian tes), uji-mesin & uji-gempur (Node), uji-ide/-ekspor/-media/-tata/-layar/-paket/-adegan (Playwright), LICENSE, README.md
struktur-projek/PETA.md    dokumen ini
editor/
  css/        editor.css (dasar), editor-peta*.css, editor-akhir.css, filter.css, ide.css (layout IDE; dimuat TERAKHIR)
  penyimpanan.js  db/IndexedDB/localStorage, simpanUI/muatUI ({diPustaka,docView,aktif,tab,panel,panelTab})
  supabase.js, aset.js (blob/IndexedDB aset), aset-ui.js (helper kecil), ekspor.js, demo.js, demo-kumpulan.js (cerita contoh Kumpulan; tombol "Muat contoh Kumpulan" di Pustaka)
  tampilan/   menu.js (dropdown File/Edit/Format/Pengaturan/Opsi), tampilan.js (render() + recent), pustaka.js, panduan.js (Panduan menulis skrip), bantuan.js (tombol ? : bantuan bahasa awam), cari-cloud.js
  ide/        ide-data.js (state, tag/warna, status ⚠, skrip milik, bagian baru/hapus)
              ide-topbar.js (topbar + dropdown), ide-sidebar.js (pohon, cari, filter), ide-editor.js (header/tab/segar/live),
              ide-teks.js (WYSIWYG + pilihan), ide-kode.js (editor kode berwarna + dropdown skrip), ide-properti.js, ide-aset.js, hubungan-jelajah.js + hubungan.js (indeks hubungan, di folder editor/, murni), ide-kumpulan-data.js (baca/tulis Nilai awal sebagai tabel, tanpa DOM), ide-kumpulan.js (tabel isi Kumpulan + aksi `ide-km-*`), ide-simulasi-data.js (logika simulasi, tanpa DOM), ide-simulasi.js (panel Simulasi + aksi `ide-sim-*`), ide-panel.js (panel + ideRender)
  peta/       peta.js (vMap/drawMap), peta-interaksi.js, peta-alat.js (cari/teleport), peta-sambung.js (node skrip, tarik garis)
  dialog/     filter-menu.js, pemilih-bagian.js, pilihan-opsi.js, sambung.js, dialog-bagian.js (hanya one()), dialog-luar.js
  aksi/       aksi.js (dispatcher), aksi-ide/-nav/-peta/-bagian/-skrip/-cerita/-akun.js, aksi-tambahan.js, mulai.js (terakhir)
```

Dihapus dalam upgrade IDE: topbar.js, kartu.js, editor-crumb/-sidebar/-isi/-utama.js, kode.js, dialog-pilihan.js, dialog-skrip.js, CSS editor-nav/-kode/-split/-sidebar-lipat, topbar, topbar-mobile, editor-sidebar. Dialog bagian/skrip (pDlg/sDlg/rc) digantikan editor inline.

## 3. Urutan muat (KRITIS, tanpa modul; urutan `<script>` menentukan)

CSS: player.css → editor.css → editor-peta-node.css → editor-peta.css → editor-akhir.css → filter.css → **ide.css**.
JS: supabase (CDN) → player/mesin → dsl → player → editor/demo → penyimpanan → supabase → aset → aset-ui → ekspor → tampilan/menu → tampilan/tampilan → **ide/ide-data → ide-topbar → ide-sidebar → ide-teks → ide-kode → ide-properti → ide-aset → ide-editor → ide-panel** → pustaka → panduan → bantuan → peta/peta → peta-interaksi → peta-alat → peta-sambung → cari-cloud → dialog/filter-menu → pemilih-bagian → pilihan-opsi → sambung → dialog-bagian → **aksi/aksi-ide** → aksi-akun → aksi-bagian → aksi-cerita → aksi-nav → aksi-peta → aksi-skrip → aksi → aksi-tambahan → dialog-luar → mulai.
Sumber kebenaran: `index.html`. `menu.js` harus sebelum `ide-topbar.js`; `mulai.js` terakhir (memanggil `inisialisasi()`).

## 4. Mau ubah apa → buka apa

| Mau ubah | Buka |
|---|---|
| Topbar / menu File-Edit-Format-Pengaturan | `ide/ide-topbar.js`, `tampilan/menu.js` |
| Pohon sidebar, cari, filter, ⚠ | `ide/ide-sidebar.js`, `ide/ide-data.js` |
| Editor teks & pilihan | `ide/ide-teks.js` |
| Editor kode, panggil skrip, css/js | `ide/ide-kode.js`, `player/player-data.js` dan `player/player-aksi.js` |
| Properti (tag, warna, gambar latar) | `ide/ide-properti.js` |
| Unggah/pratinjau aset | `ide/ide-aset.js`, `aset.js` |
| Isi Kumpulan sebagai tabel (Nilai awal) | `ide/ide-kumpulan.js`, `ide/ide-kumpulan-data.js` |
| Simulasi (jalankan peristiwa berkali-kali) | `ide/ide-simulasi.js`, `ide/ide-simulasi-data.js` |
| Hubungan (lencana, lembar, chip) | `hubungan.js`, `hubungan-jelajah.js`, `ide/ide-hubungan.js` |
| Kumpulan di Peta | `peta/peta-kumpulan.js` |
| Templat Kumpulan dan "Pakai kumpulan" | `ide/ide-kumpulan-pakai.js` |
| Pemeriksa cerdas (tab Periksa) | `pemeriksa.js`, `ide/ide-periksa.js` |
| Tukar teks (salin/tempel bagian, ringkasan), impor aman | `tukar-teks.js`, `ide/ide-tukar.js` (menu File › Tukar teks) |
| Panduan "Cara membuat game" + cerita kecil | `tampilan/cara-membuat.js` |
| Panel kanan Info/Play, kerangka | `ide/ide-panel.js`, `ide/ide-editor.js` |
| Aksi tombol IDE | `aksi/aksi-ide.js` |
| Peta (tampilan, tarik garis, warna node) | `peta/*.js`, `css/editor-peta*.css` |
| Tampilan Play/pemain | `player/player-tampilan.js`, `player-aksi.js`, `player-ui.js`, `renderer*.js`, `player.css` |
| Layout/CSS IDE & HP | `css/ide.css` |
| Ekspor | `ekspor.js`, `ekspor-paket.js`, `proyek.js` (proyek lengkap .zip) |
| Aplikasi Windows: folder proyek, GitHub | `editor/desktop/*.js`, `desktop/` (bagian Rust) |
| Alur menulis: tanda di Peta, `[[…]]` | `alur.js` (analisis), `ide/ide-teks.js` (saat mengetik), `tampilan/cari-cloud.js` (daftar) |
| Formulir syarat/efek, contoh sisip | `ide/ide-formulir.js` |
| Penyunting layar visual, tema cerita | `ide/ide-layar-visual.js` (JSON: `ide/ide-layar.js`; tema: `player/layar-data.js`) |
| Pesan galat (di mana, apa, cara, lompat) | `galat.js`; kartu di panel Play: `ide/ide-panel.js`; laporan saat bermain: `player/player.html` |

## 5. Aturan

1. **Satu lingkup global.** Dua berkas tidak boleh mendeklarasikan nama tingkat atas yang sama (`const`/`let` ganda = galat; `function` ganda = yang terakhir menang).
2. **`player/` tidak memakai apa pun dari `editor/`** (game ekspor tak punya editor). Sambungan sengaja: `kaitScene`, `save`.
3. **Berkas player baru = 3 tempat:** buat di `player/`, `<script>` di index.html, tambah ke `BERKAS_PLAYER` di `editor/ekspor.js`. `player.html` TIDAK masuk `BERKAS_PLAYER`.
4. **Format ekspor JSON dibekukan** (`{version:'1.2', story}`, path aset saja). Ekspor HTML menyisipkan gambar latar sebagai data URI (`inlineSiap`/`denganInline`).
5. **Dispatcher aksi.** Satu listener klik (`aksi.js`) memakai `data-a`/`data-id`/`data-k`, memanggil modul berurutan [aksiIde, aksiNav, aksiPeta, aksiBagian, aksiSkrip, aksiCerita, aksiAkun]. Nilai kembali: `undefined` = bukan milik modul; `true` = save()+render(); `false` = selesai tanpa render; `'stop'` = render ditangani sendiri; `'render'` = render saja.
6. **Jangan menyarangkan elemen `data-a`** (Aturan Nomor 0): tombol ⋯ di baris pohon adalah saudara, bukan anak.
7. **Jangan `render()` penuh untuk aksi kecil** (ketik, ubah properti). Pakai `ideSegar()`, `ideTreeRender()`, `ideEditorRender()`, `idePanelInfoRender()`, `ideLive()` (kirim `LOAD_STORY` ke iframe, debounce). Kerangka (#ide-side | #ide-main | #ide-panel) persisten supaya iframe `#play-iframe` tidak dimuat ulang. Elemen input yang tak boleh memicu live-update diberi `data-tanpa-live`.
8. **State UI global:** `ideAktif {t:'p'|'f'|'a'|'g',id}`, `ideTab`, `idePanel`, `idePanelTab`, `ideFokus`, `ideBuka` (Set), `diPustaka`, `docView` ('main'|'map'), `sidebarBuka`, `laci` (drawer HP), `mapPath`, `view`, `sel`, `selectMode`, `selectIds`, `hist`. Dipersistkan: `diPustaka, docView, aktif, tab, panel, panelTab` (`simpanUI`).
9. **Tanpa pustaka editor eksternal** (situs statis/offline): editor kode berwarna dan WYSIWYG ditulis sendiri.
10. Modal: `dlg(html,onSave)`, `ask`, `warn`, `toast`, `one(judul,nilai,fn)`; tombol Simpan = `data-a="ds"`, Batal = `dx`.

## 6. Peta

- `vMap`/`drawMap` di `peta.js`: header `.peta-top` (crumb + `#mtb` + tombol +Bagian/+Sub-bab/Cari/Pilih/⚠ Alur; di HP `#mtb` jadi bilah bawah); tanda masalah dari `alur.js`; node bagian memakai `ideWarna(p)`; node skrip (`peta-sambung.js`: `kodeDiLevel` melewati skrip `f.milik`) berkotak putus-putus.
- Klik 2x node = `ideBukaBerkas` (Editor); layar sentuh membuka lembar bawah. Ketuk 2x + tahan & geser = tarik garis menyambung (`drag.link`); dilepas di folder → ke bagian pertamanya.
- `drawMap` memutasi `x/y` (auto-layout `findFreeSpot`); `edgesHTML` bergantung `sel`.
- Riwayat passage: localStorage `cerita.recent.<idCerita>` (maks 12; `recentPush` oleh `teleportKe`, dialog cari).
- Filter: `filter-menu.js` (`filterMenu`, `cocokFilter`, `filterBaca/Tulis/Bersih`); ingatan di `editor.filter.<idCerita>.<host>`; hanya memengaruhi tampilan.

## 7. Player (Play) — arsitektur

### 7.1 Tiga lapisan

1. **`player/mesin*.js`** (10 berkas; urutan muat: mesin, mesin-dasar, -status, -ekspresi, -efek, -periksa, -tampilan, -inti, -teks, mesin-akhir; bagian saling berbagi lewat `MesinD`, objek `Mesin` publik dibentuk terakhir oleh `mesin-akhir.js`; tiga tempat daftar: index.html, player.html, `BERKAS_PLAYER`) — inti murni: `Mesin.buatInti({cerita, status, acak, log})`, `Mesin.buatStatus`, `Mesin.teksDasar`, `Mesin.hitung`, `Mesin.cekBerbobot`, `Mesin.ringkas`, `Mesin.periksaEfek`. Modul mendaftar lewat `Mesin.<nama>` (contoh: `Mesin.rpgDasar` di `lab/rpg-dasar.js`).
2. **`player/dsl.js`** — penerjemah: parseNilai/parseSyarat/parseEfek/parseKode/parseAwal, `bangun(s)` (susun cerita.scene + awal + masalah), `mulaiMain(s)` (bangun → Mesin.buatInti → .pasang(Mesin.teksDasar) → validasi() → mulai()), pre/preT (dot → underscore). Mendeklarasikan `eng` & `kaitScene`.
3. **`player/player.js`** — pemain: sanitizeHTML, stageCss, simpan/muat (AUTO_MAX, saveKey, bacaRec, saveGame, loadGame, slotDlg), `latarGambar(s)` (p.gambar → s.aset[id].data di ekspor; kaitScene + pasangGambar di editor), vPlay/vPlay0, jalankanJs (loop 20 scene, reset extra/tema/fx tiap scene, g = API JS), `aksiPlay` (go/bk/rs/sv/ld/sv-go/ld-go/lanjut/baru/askyes/dx + fade `__fo`), `window.putarCeritaDariEditor` (jembatan editor→player), serta `mode`/`nm`/`terhubung`/`pustaka`/`komposisi` (skrip biasa/bersama/tiap; terhubung = refs manual ATAU nama sama, kecuali dimatikan lewat `p.noAuto`) dan `migrasi`.

### 7.2 Dua host

- **`player/player.html`** — host iframe (dipakai `tampilan.js` di `docView==='main'`): memuat player.css + override tema terang, `<div id="app">`, `<dialog id="dlg">`, mesin.js, dsl.js, player.js, lalu dua jembatan:
  - klik `data-a` → `aksiPlay(a, id, el)` → `render()` (render ulang vPlay).
  - `window.addEventListener('message')` → `LOAD_STORY` → `putarCeritaDariEditor(event.data.data)`.
- **Ekspor HTML** (`editor/ekspor.js` `bangunGame`) — satu berkas mandiri: `<style>` + `<script>` inline (mesin.js + dsl.js + player.js, di-enxuti) + boot (`STORY=…; db=…; render(); aksiPlay`). Tidak memuat player.html.


Tambahan: `pisah()` menghasilkan `{kode,css,js}`; `komposisi()` juga mengembalikan `css`; `vPlay` menyuntik `<style>` dari `cssBagian()` (disaring). Skrip: `mode(f)` = 'biasa' | 'bersama' | 'tiap'; terhubung = `p.refs` ATAU nama sama dengan judul (kecuali `p.noAuto`). Gambar latar: `p.gambar` = id aset; di editor lewat `kaitScene` + `pasangGambar` (`applyAset`), di ekspor lewat data URI.

### 7.3 Fondasi mesin (Tahap 1)

Diakses lewat kolom **Syarat dan Efek**, kode Passage, atau JS (`g.*`). Tambahan murni di `mesin.js`/`dsl.js` (perilaku lama tidak berubah; format simpanan v2 tetap).

- **Status bersarang:** kunci bertitik (`npc.rani.hubungan`) disimpan datar tetapi `baca("npc")` mengembalikan pohon; `ada`, `hapus` (nilai atau kelompok), `anak`. Maksimal 8 tingkat, tiap ruas divalidasi (anti `__proto__`). `tulis(k, objek)` meratakan objek. Simpanan lama yang memakai `a_b` untuk `a.b` tetap terbaca (fallback di `baca`). DSL tidak lagi mengubah `x.y` menjadi `x_y` (`pre`/`preT` kini identitas).
- **Acak berbenih:** `Mesin.acakBenih(benih)` (mulberry32; `keadaan()`/`pulihkan()`). Cerita dengan `benih` (dari `benih = 42` di Nilai awal) memakai pembangkit ini; keadaan ikut `simpanGame/muatGame` dan dikembalikan saat aksi dibatalkan (`aman`). `g.acak` di JS memakai `inti.acak`.
- **Hitungan di DSL:** `parseEkspresi` (dsl.js) mengubah `emas * 2 + nyawa`, `min/maks/bulat/abs/jepit/panjang/acak`, `terbaik(...)`, `acakSkor(...)` menjadi pohon untuk `Mesin.hitung`. Teks tanpa kutip yang bukan hitungan valid tetap teks (perilaku lama). Syarat boleh berhitungan di kiri (`{kiri,op,kanan}`) dan `peluang N%`.
- **Skor:** `{terbaik:[[nilai,skor]..]}` memilih skor tertinggi (seri dipecah acak), `{acakSkor:[...]}` memilih acak berbobot dinamis, `{jepit:[x,lo,hi]}`, syarat `{peluang:persen}`.
- **Event bus:** `cerita.aturan = [{saat, jika?, efek}]` (dari baris `saat <peristiwa> [jika ...] { ... }` di kode; hanya tingkat atas; diduplikasi per isi; berlaku global dari kode mana pun yang tersusun, paling mudah di passage kode bertipe Otomatis). Peristiwa bawaan: `mulai`, `masuk`, `tick`, `berubah <variabel>`; lainnya lewat efek `{pancar}` (`pancar nama`). Aturan pertama yang menghasilkan `pergi` menang. Batas beruntun `BATAS.pancar` (100) mencegah siklus.
- **Tick:** `inti.tick(n)`/efek `tunggu n` menambah `_tick` dan memancarkan `tick`; bila ada aturan `saat tick`, tiap pilihan = 1 tick otomatis.
- **Efek DSL baru:** `pancar`, `tunggu`, `hapus`, `ambil/buang X di daftar`, syarat `punya X di daftar` (daftar harus dikenal, mis. `tas = daftar` di Nilai awal).
- Diuji di `berkas/uji-mesin.mjs` (Node, tanpa browser).

### 7.4 Kumpulan, jejak alasan, dan cetakan (Tahap 1b, 2026-12-13)

Lima potongan dasar yang membuat mesin umum (bukan khusus game): nilai berjalur, **kumpulan**, aturan, pilihan berskor, **jejak alasan**. Konsep seperti NPC, emosi, toko, atau kuis hanyalah susunan dari potongan ini; mesin tidak boleh tahu nama konkretnya. Semua tambahan bersifat aditif dan seluruhnya data biasa (bisa disimpan, diulang dengan benih sama, diuji).

- **Kumpulan** (`mesin.js`): `status.cocok(pola)` mengembalikan anggota yang cocok dengan pola ber-`*` (`toko.*`, `toko.*.harga`), terurut menurut nama. Tiap anggota `{kunci, bagian, nama, nilai}`. `*` bukan nama kunci yang sah (`cekKunci`). Maksimal `BATAS.anggota` (5000) anggota per pola.
- **Batas ukuran (2026-12-14):** total nilai di seluruh cerita `BATAS.variabel` = **10.000** (sebelumnya 1.000); jumlah kolom per anggota TIDAK dibatasi selain itu. Agar besar tetap cepat, `buatStatus` memakai **indeks awalan** (`induk`, Map awalan → jumlah nilai di bawahnya) sehingga cek "apakah ini kelompok" tidak memindai semua kunci: membuat 10.000 nilai turun dari ±8 detik ke ±40 md. Titik yang mengubah data (`tulisDaun`, `hapusKunci`, `pulihkan`) wajib memelihara indeks ini.
- **Ekspresi baru:** `{kumpul:{op, pola, skor?, syarat?}}` dengan op `jumlah|rata|maks|min|hitung|selisih`; `{pilih:{pola, skor, cara:'terbaik'|'acakSkor', syarat?, hasil?:'nama'|'kunci'}}` (tanpa kandidat = `null`). Di dalam `skor`/`syarat`, `"@"` atau `"@.x"` = anggota yang sedang diproses (`h.ini`).
- **Alamat dirakit:** di mana pun kunci dipakai (`dari`, `panjang`, `kunci`, `hapus`, `salin`), boleh berupa daftar bagian `["toko", {dari:"i"}, "harga"]` yang digabung dengan titik (`kunciDari`).
- **Efek baru:** `{untukSetiap:{pola, syarat?, maka:[...]}}` (satu aturan untuk seluruh kumpulan, bersama batas `putaranTotal`), `{salin:{dari, ke}}` (cetakan: menyalin nilai atau kelompok; sumber dan tujuan tidak boleh saling berada di dalam).
- **Jejak alasan:** `status.jejak` (juga `inti.jejak`): `daftar()` (maks `BATAS.jejak` = 500 catatan terakhir: `pilih`, `terbaik`, `acakSkor` dengan kandidat, skor, terpilih, `selisih`; `aturan` yang terpicu), `aturan()` (hitungan terpicu/dilewati per aturan `nama#nomor`), `bersihkan()`. Hanya pengamatan: tidak ikut simpanan game.
- **Pemeriksa statis** (`periksaEkspresi/Efek/Syarat`) mengenali semua bentuk baru dan menolak yang salah.
- **DSL** (`dsl.js`): pola ber-`*` dan `@` di ekspresi; fungsi `jumlah rata terbesar terkecil banyak selisihTeratas(pola)` atau `(pola : ekspresi)`, `pilihTerbaik pilihAcak(pola : skor)`; alamat rakitan `toko[nama].harga`; efek `salin A ke B`, `hapus toko[nama]`; blok `untuk setiap pola [jika syarat] { ... }` (boleh di dalam `saat`). Penyaring `syarat` baru tersedia di bentuk data; di DSL gunakan skor (skor 0 atau kurang tidak terpilih oleh `pilihAcak`).
- **JavaScript:** `g.cocok(pola)` dan `g.jejak()`.
- **Pola dinamis:** `pola` di `kumpul`, `pilih`, dan `untukSetiap` boleh dirakit seperti alamat (`frasa[jenis].*` di DSL), sehingga satu aturan bisa memilih dari kumpulan yang ditentukan nilai lain.
- Tes: bagian 8 sampai 12 di `berkas/uji-mesin.mjs`. Bagian 10 = tiga contoh di luar game (toko, kuis, cuaca). Bagian 12 = **bukti konsep**: satu Kamus contoh (reaksi dan kalimat berskor, anti-ulang, keraguan terbaca di jejak, emosi mereda lewat satu aturan) dijalankan mesin yang sama, ditambah tes bahwa kode mesin/DSL tidak memuat kata isi game.
- **Penampil jejak (2026-12-13):** panel "Alasan di balik pilihan" di bawah layar Play (`vJejak()` di `player.js`), hanya tampil di editor (`kaitScene` terisi, atau `window.PRATINJAU` yang dipasang `player/player.html`). TIDAK ada di game ekspor. Tombol `data-a="jejak"` (buka/tutup) dan `jejak-hapus` ditangani `aksiPlay`. Menampilkan 30 catatan terakhir, terbaru di atas; tanda "ragu-ragu" bila jarak dua skor teratas ≤10% skor tertinggi.
- **Cerita contoh Kumpulan** (`editor/demo-kumpulan.js`, string JSON `DEMO_KUMPULAN`): Kamus contoh (mode skrip Otomatis `tiap`) di atas mesin umum. Dimuat lewat `aksiCerita` case `demo` dengan `data-id="kumpulan"`. Dites di `uji-mesin.mjs` bagian 13 dan `uji-ide.mjs` (blok akhir).
- **Tampilan Kumpulan di editor (2026-12-13):** bagian "Kumpulan" di pohon kiri (grup tingkat atas di Nilai awal, mis. `warga`) membuka tab **Isi** (`ideAktif={t:'k', id:alamat}`): tabel anggota x isian dengan sel yang bisa diketik, breadcrumb untuk masuk ke kelompok bersarang (`frasa` > `bentak`), tombol + Anggota (disalin dari anggota terakhir), + Isian (untuk semua anggota), menu ⋯ (ganti nama, salin, hapus), hapus kolom. **Sumber kebenaran tetap teks `s.awal`**: `ide-kumpulan-data.js` mengurainya jadi baris `{n,v}` dan menulis ulang satu `nama = nilai` per baris; tiap perubahan diperiksa `parseAwal` dan dibatalkan bila tidak sah. Teks yang diketik otomatis diberi kutip; angka, `ya/tidak`, `daftar ...`, dan `acak(...)` apa adanya. Kumpulan baru lewat + Baru > Kumpulan. Bagian ini tidak mengenal isi game.
  **Tabel besar:** kotak tabel (`.km-besar`) berukuran tetap (maks ±60% tinggi layar), bisa digeser dua arah, judul kolom dan kolom nama menempel (sticky); baris dimuat bertahap (±2500 sel per halaman, tombol "Tampilkan ... berikutnya", `ide-km-lagi`); `kmTabel` dan pencarian sel linear (`kmIndeks`). Dites untuk 40 kolom × 400 baris di `uji-ide.mjs` dan 60 kolom / 3000 anggota di `uji-mesin.mjs` bagian 16.
- **Simulasi (2026-12-13):** tab 🎲 di panel kanan (tombol 🎲 di topbar). Menjalankan SATU peristiwa (`saat X`, atau `tick`) N kali (maks 2000 kejadian atau 4 detik) di mesin yang dibangun dengan jalur yang sama dengan game (`bangun()` + `Mesin.buatInti`), tanpa mengubah cerita. Dua cara: *terpisah* (tiap kali mesin baru dengan benih `benih+i`, untuk melihat peluang) dan *berurutan* (satu mesin, untuk melihat perubahan dari waktu ke waktu, mis. anti-ulang). Isian "Siapkan" (perubahan sebelum tiap kejadian) dijalankan lewat aturan sementara `siapkan_simulasi`. Hasil: sebaran tiap nilai yang diamati (batang persen; bila angka dan >12 nilai berbeda: terkecil/rata-rata/tengah/terbesar) dan ringkasan keputusan berskor dari jejak (berapa kali, berapa persen ragu-ragu, berapa kali tanpa pilihan). Logika murni di `ide-simulasi-data.js` (`simulasi(s,o)`, `simPeristiwa(s)`); formulir dan hasil di `ide-simulasi.js`. Dites di `uji-mesin.mjs` bagian 15 dan `uji-ide.mjs`.
- **Belum ada** (calon pekerjaan berikutnya): pemeriksa kelengkapan isian antaranggota, "buat banyak dari cetakan dengan sebaran acak" sebagai perintah tersendiri (sekarang lewat `ulang` + `salin` + acak), syarat penyaring di sintaks DSL.

### 7.8 Fase 2 sampai 7 dari dokumen desain hubungan (2026-12-15, semua SELESAI)

Rujukan: `struktur-projek/DESAIN-KUMPULAN-HUBUNGAN.md`. Semua hubungan DIHITUNG dari isi cerita (`hubungan.js`), tidak ada yang ditulis tangan.
- **Fase 2, lencana dan lembar Hubungan** (`ide/ide-hubungan.js`): `hbIndeks(s)` (cache memakai hash isi: bagian, pilihan, skrip; Nilai awal tidak ikut), `hbJumlah`, lencana angka di kolom nama tiap baris tabel Kumpulan, ringkasan "Dipakai di N tempat", lembar bawah (memakai `lembarBuka` Peta, kelas `.lembar.hb`) berisi Diubah oleh / Dibaca oleh / Coba ubah; tiap sumber bisa diketuk (`hbKe`: membuka bagian/skrip, menyorot pilihan `.pil.hb-sorot`) dengan chip "← Kembali" mengambang (`hbAsal`). Chip "Nilai yang disentuh di sini" di editor teks dan kode (`hbChipsHTML`). Tanda `perkiraan` dan `luas` dijelaskan di lembar; bila ada JavaScript tak terlacak, lembar dan label "belum dipanggil" memberi catatan, tidak menyimpulkan kosong.
- **Fase 3, Kumpulan di Peta** (`peta/peta-kumpulan.js`): grup tingkat atas di Nilai awal tampil sebagai simpul berpojok (🗂/🔒) dengan garis putus-putus titik dari pemanggilnya (bagian, folder, skrip; skrip yang tak tampil di tingkat itu diwakili wadah bagian pemakainya, maks 8). Tanpa pemanggil: redup, "belum dipanggil", hanya di tingkat paling atas. Geser menyimpan posisi opsional `s.kmPos[nama]={x,y}`; tanpa geser cerita tidak diubah. Ketuk = pilih (tombol "Buka Kumpulan"), ketuk dua kali = buka tabel; mode pilih mengabaikan simpul ini.
- **Fase 4, buat dan pakai** (`ide/ide-kumpulan-pakai.js`): tombol "+ Kumpulan" di Peta dan + Baru > Kumpulan dengan dialog nama + kerangka isian (`KM_TEMPLAT`, nama netral); pemilih "Pakai kumpulan" (kumpulan → anggota → isian → bentuk: alamat/pola, jumlah/rata/terbesar/terkecil/banyak, untuk setiap) menyisipkan teks yang benar ke kolom yang terakhir difokuskan (`kmFokus`: `.pil-s/.pil-e/.pil-t/#ide-masuk/textarea.ke-t`), satu baris untuk kolom input dan berbaris untuk editor kode; tanpa fokus teks disalin ke papan klip.
- **Fase 5, pemeriksa cerdas** (`pemeriksa.js` murni + `ide/ide-periksa.js` tab 🔎 Periksa): `periksa(s)` → temuan galat/peringatan/info: nilai dibaca tapi tidak ada (dengan saran salah ketik, jarak ≤2), diubah tapi tak pernah dibaca (bacaan dari operasi `tambah` dst. tidak dihitung: `sendiri`), anggota kurang isian, Kumpulan belum dipanggil, aturan `saat X` tak pernah dipancarkan, menulis ke data tetap (info), JavaScript tak terlacak (satu catatan; pemeriksaan "tidak dibaca/tidak dipanggil/tak terpicu" dilewati), cerita tak terbaca (galat). Satu jenis temuan maks 12 + ringkasan. Panel menyegar otomatis (700 md) saat cerita berubah; tombol Buka, Salin, Salin semua.
- **Fase 6, hidup di Play** (`player/player.js` + `player.html` + editor): `pantauPerubahan` (hanya editor/pratinjau) mencatat nilai yang berubah per aksi (dari → ke, aturan yang berjalan) → panel "Perubahan terakhir"; dikabarkan ke editor lewat `postMessage {tipe:'divonel-ubah'}` sehingga sel tabel Kumpulan berkedip (`km-kedip`) dan memberi petunjuk "Di Play sekarang: …" (`kmKedipTambah`). "Coba ubah" di lembar Hubungan (nilai tunggal): pesan `DIVONEL_SET` ke iframe Play → `cobaUbahDariEditor` (tanpa mengubah cerita atau Nilai awal).
- **Fase 7, tukar teks** (`tukar-teks.js` murni + `ide/ide-tukar.js`; dulu bernama "kerja bareng AI", diganti netral, lihat 7.9): Salin bagian sebagai teks (bagian, skrip, Kumpulan) memuat cara menempel kembali, ringkasan seluruh cerita, blok yang diedit (`nilai-awal`/`kode`/`bagian`; bagian: judul, saat dibuka, isi, pilihan dengan tujuan berupa judul), dan hubungan; Tempel bagian dari teks memeriksa dulu (`ttTerapkan` bekerja pada salinan; teks yang menambah GALAT ditolak dengan pesan, peringatan baru hanya dilaporkan, id pilihan dipertahankan lewat teks); Ringkasan cerita sebagai teks; impor (`imporDlg`) menerima JSON dalam pagar kode, menahan cerita yang punya galat sampai Impor ditekan lagi, dan opsi "Timpa cerita yang sedang dibuka" selalu membuat cadangan `(cadangan sebelum impor HH:MM)` lebih dulu (id cerita dipertahankan).
- **Cerita contoh:** menambah variabel `pembicara` supaya terlihat siapa yang terakhir bicara.
- **Belum / catatan:** tempel balik hanya untuk bagian, skrip, dan Kumpulan (bukan Peta/tampilan); pemeriksa tidak menangkap kesalahan yang oleh DSL dianggap teks biasa (mis. `x = (((` menjadi teks); lencana per baris tidak dibedakan per isian.

### 7.10 Fase 0 dan 1 rencana Kamus umum (2026-12-18)

- **Fase 0:** `mesin.js` (1.407 baris) dipecah mekanis menjadi 10 berkas kecil tanpa mengubah perilaku (tes mesin tetap lulus). Bagian saling berbagi lewat `MesinD`; `mesin-inti.js` (±410 baris) masih satu fungsi besar, calon pecah berikutnya.
- **Fase 1, percobaan:** pola **kartu berkriteria** (tiap kartu membawa syarat sendiri `{kunci,min,max}`, lolos bila semua cocok, menang yang paling spesifik) ternyata SUDAH bisa disusun dari potongan yang ada (`pilih` + `kumpul` bersarang + alamat dirakit + `@`), tanpa mesin baru. Tes: `uji-mesin.mjs` bagian 23. 4.000 kartu × 4 syarat ±65 sampai 210 md per pencarian: cukup untuk sesekali, belum untuk tiap detak (butuh penyaring tanda/indeks).
- **Celah yang nyata:** (1) **perakit teks bersarang** (`#slot#` yang memanggil slot lain, kedalaman maks 4, penjaga siklus) belum ada; susunan datar bisa dengan `+`. (2) penyaring tanda/indeks agar pencarian kartu cepat. (3) sintaks DSL untuk kartu berkriteria (sekarang hanya bentuk data). (4) alat: deteksi kartu bayangan, peta lubang.
- **Arah (disetujui pemilik 2026-12-18):** Kamus = katalog unsur bertanda untuk apa saja yang dikombinasikan (dialog karakter, fusi skill, evolusi bercabang); hasil kombinasi dihitung saat dibutuhkan dengan benih tetap, tidak disimpan.

- **Fase 2 (2026-12-19) selesai:** (a) **Perakit teks bersarang** `rakit`: `{rakit:{teks,akar,skor?,syarat?,cara?,bidang?,kedalaman?}}`; DSL `rakit("#sapa#, #inti#.", kamus)` / `rakitTerbaik(...)` / `rakit(teks, kamus : skor)`. Slot `#x#` diisi satu anggota dari `kamus.x.*` (bidang `teks`), boleh bersarang sampai `BATAS.rakit`=4 (lebih = galat, biasanya siklus), pengubah `|kapital|besar|kecil`, slot tanpa kandidat jadi kosong dan tercatat di jejak (`jenis:"rakit"`, `lubang:true`). Kode di `mesin-ekspresi.js` (`rakitTeks`, `indeksPilih` dipakai bersama `pilih`). Pemeriksa statis, penjelajah hubungan, dan Bantuan sudah mengenalnya. (b) **Penyaring tanda = indeks penunjuk** (tanpa mesin baru): kelompok data `indeks.<tanda>.<id> = "alamat kartu"`, lalu `pilih` atas `indeks.<tanda>.*` dengan pola dirakit `[{dari:"@"},"k","*"]`; 20 kandidat dari 4.000 kartu ±0 md. Pembuatan indeks otomatis dari tanda kartu = pekerjaan alat editor (Fase berikut). (c) Tes ganda: dialog dan nama gabungan memakai `rakit` yang sama (`uji-mesin` bagian 24 dan 25).
- **Keputusan 2026-12-19:** tingkat kesulitan = seberapa kuat tindakan merambat (pengali, kekacauan), bukan fitur yang dikunci; cukup satu nilai yang dibaca aturan.

- **Fase 3 (2026-12-19) selesai: pilihan dinamis ("affordance dari data").** Kode bagian: `tawarkan <pola> [jika syarat] [utamakan hitungan] [maks N] "Label {@.isian}" [lalu ke Judul] [{ efek }]`. Mesin: `scene.pilihanDari=[{pola,syarat,utamakan,maks,label,ke,efek}]` (`mesin-teks.js`, `daftarDinamis`). Tiap anggota yang lolos syarat = satu pilihan; urut skor `utamakan` tertinggi dulu; setelah `maks` masuk lapis "lainnya" (elemen pilihan bertanda `lapis`; pemain menampilkannya dalam "Lainnya (n)"); `@nama`/`@kunci` = anggota yang diproses (juga `{@nama}` di templat dan ekspresi `{anggota:"nama"}`); efek berjalan dengan `@` = anggota itu. Id pilihan mengikuti IDENTITAS anggota (`d<n>|<alamat>`), bukan urutan, sehingga klik pada tampilan basi tidak pernah mengenai anggota lain (ditolak bila anggota sudah tak lolos). Deterministik (tanpa acak), maks 200 pilihan per scene; 3.000 anggota ±50 md. Tes: `uji-mesin` bagian 26. **Batas diketahui:** abu-abu (tampil nonaktif) belum ada; tujuan berpindah bagian hanya bagian tetap (`lalu ke`), dunia berseed memakai satu bagian umum yang membaca status.

- **Irisan vertikal pertama (2026-12-19): cerita contoh "Dunia kecil"** (`editor/demo-dunia.js`, dibangun dari `berkas/bangun-demo-dunia.mjs`; tombol "Muat contoh Dunia kecil" di Pustaka). Isinya: dunia berbeda per benih (tempat terbuka/tertutup, sifat dan lokasi tokoh dari `acak` + `pilihAcak`), menu tempat dan tokoh dari `tawarkan`, menu NIAT (bukan kalimat) dengan syarat kepercayaan dari data, reaksi dipilih berskor (`pilihAcak` atas `reaksi.*`, bobot sifat, perasaan, niat; kolom bobot per niat dibaca lewat `@[niatDipilih]`), kalimat dirakit `rakit(..., kamus : @[jawab])` dari potongan bertanda per reaksi, tumbang maksimal 3 lalu mati permanen, ambang permusuhan (`jumlah/banyak`) yang memunculkan sesuatu, tiga tingkat kesulitan = pengali dampak + ambang (0.6/0.7, 1/0.5, 1.6/0.3). Tes: `uji-mesin` bagian 27. Mesin tidak berubah untuk contoh ini kecuali yang tercatat di 7.10. Penjelajah hubungan dan pemeriksa kini membaca `tawarkan`; aturan `saat mulai` tidak lagi dianggap "tak pernah dipicu". **Belum ada di contoh:** kartu aksi berkriteria untuk menu, pemuatan boss dari 15, jadwal waktu nyata.
- **Anti-ulang kalimat (2026-12-19): `rakit ... tandai`.** Spesifikasi `{rakit:{..., tandai:{bidang,nilai}}}`; DSL `rakit("#sapa# #inti#.", kamus : skor tandai terakhir = waktu)`. Setelah anggota terpilih, mesin menulis `nilai` ke `bidang` anggota itu, sehingga `skor` bisa menurunkan skor potongan yang baru dipakai (mis. `jepit((waktu - @.terakhir - 1) / 3, 0.001, 1)`). Hanya boleh di efek (menulis data); di teks/tampilan ditolak dengan pesan jelas. Pemeriksa memvalidasi `tandai`; penjelajah hubungan mencatatnya sebagai tulisan perkiraan. Tokenizer DSL kini mengenal `=` di dalam ekspresi. Dunia kecil memakainya (`terakhir=-99` di tiap potongan kamus, `waktu + 1` tiap jawaban). Tes: `uji-mesin` bagian 28. **Ingatan (2026-12-19):** tiap tokoh punya `dendam` yang naik oleh niat (nilai `niat.*.dd`); potongan kamus slot `kenang` punya `ambang`, dan skor dikalikan `jepit(dendam - @.ambang + 1, 0, 1)` sehingga kenangan baru muncul bila dendam cukup, tanpa kode khusus (`uji-mesin` bagian 29). **Belum:** kartu aksi berkriteria untuk menu, alat formulir untuk `tawarkan`/`rakit`.
- **Pengerasan mesin (2026-12-19): `berkas/uji-gempur.mjs [putaran] [benih]`** (tanpa browser, acak berbenih sehingga kegagalan bisa diulang). Isi: A) ribuan ekspresi acak (nilai ekstrem, NaN, teks), galat harus berupa Error berpesan; B) ribuan kode rusak acak ke `parseKode`, tak boleh ada TypeError mentah atau lambat; C) pemain monyet (klik acak) di Dunia kecil di banyak benih: tanpa galat, NaN, HP aneh; D) simpan, pulihkan, lanjut harus identik dengan permainan tanpa henti; E) beban 2000 anggota; F) cerita utuh dengan kode diacak. **Bug nyata yang ditemukan dan diperbaiki:** pernyataan rusak (tanda kutip nyasar di dalam blok `untuk setiap`) membuat `parseEfek` memanggil `parseKode` terus-menerus sampai tumpukan penuh; kini `parseEfek` punya penjaga `dalam`.
- **Aksi terkunci (2026-12-19):** `tawarkan <pola> [jika syarat] [buka syarat] [utamakan ..] [maks N] "Label" [terkunci "Alasan {@.x}"] ...`. Anggota yang gagal `jika` disembunyikan; yang lolos `jika` tetapi gagal `buka` tetap tampil sebagai pilihan `nonaktif:true` + `alasan`, diurutkan setelah yang terbuka, dan klik padanya ditolak mesin. Pemutar menggambar tombol abu-abu berikon gembok. Dunia kecil memakainya untuk niat (Membujuk: "Butuh percaya 2"). Tes: `uji-mesin` bagian 30, `uji-ekspor`. Skema elemen `pilihan` punya isian `alasan` (maks 300 huruf). **Belum:** pilihan statis (bukan dari data) belum punya mode terkunci; formulir editor.
- **Pembangun tanpa kode (2026-12-19): `editor/ide/ide-pembangun.js`.** Dua dialog berformulir di editor (chip di samping "Pakai kumpulan", aksi `ide-pb-menu` dan `ide-pb-kalimat` di `aksi-ide.js`): "Buat menu dari data" menyusun `tawarkan` (kumpulan, label, jika, buka, alasan terkunci, urutan, maks, efek) dan "Buat kalimat dari potongan" menyusun `rakit` (kumpulan, kerangka `#slot#`, skor, anti-ulang `tandai`, nilai tujuan; memperingatkan slot yang belum punya kelompok). Kode disisipkan ke kolom yang terakhir diketuk (`kmFokus`) atau disalin. Fungsi murni `pbSusunMenu`/`pbSusunKalimat`/`pbSlot` diuji di `uji-mesin` bagian 31 (kodenya benar-benar dijalankan); dialognya diuji di `uji-ide`. Catatan: nama aksi `ide-km-menu` sudah dipakai menu anggota kumpulan, jadi pembangun memakai awalan `ide-pb-`. **Belum:** mode terkunci untuk pilihan statis; formulir untuk menyunting (bukan hanya membuat) `tawarkan`/`rakit` yang sudah ada.
- **Waktu nyata + pola konsep game (2026-12-19).** `inti.sinkronWaktu({epoch(detik), jam(0-23.99), hari(0-6)})` menulis nilai bawaan `_epoch`, `_jam`, `_hari`, `_lalu` (detik sejak sinkron sebelumnya; 0 pada yang pertama; tetap benar setelah memuat simpanan) lalu memancarkan peristiwa `sinkron`. Mesin tidak pernah membaca jam sendiri (uji dan simpanan tetap deterministik); `player.js` (`sinkronNyata`) mengisinya dari perangkat tiap aksi, saat memuat simpanan, dan saat mulai. Nilai itu dikenal DSL tanpa perlu dideklarasikan. Pola konsep yang dibuktikan cukup dengan primitif umum (tanpa fitur khusus), `uji-mesin` bagian 32: sampel unik berbenih (`ulang 3 kali { pilihAcak(boss.* : 1 - @.aktif) }` = 3 boss dari 15), pohon role bercabang (`tawarkan role.* jika @.induk == sekarang buka @.tingkat*2 <= lv`), muatan fisik (`buka jumlah(barang.* : @.dibawa * @.ukuran) + @.ukuran <= kapasitas`), jadwal dan pemulihan saat ditinggal (`saat sinkron`). Nilai bawaan berawalan `_` tidak ikut pola akar `*` (penjaga di `mesin-status.js`, ditemukan oleh `uji-ekspor`). **Belum:** slot pemain permanen sebagai contoh utuh, kondisi mental, mode realita, media.
- **Indeks status (2026-12-20):** `mesin-status.js` kini menyimpan indeks `kelompok -> kunci di bawahnya` (dirawat di `hitungInduk`, dibangun ulang saat pulihkan). `cocok(pola)` dengan awalan literal, `turunan` (hapus kelompok), `pohon` dan `anak` tidak lagi menyisir seluruh status. Pencarian satu anggota di 10.000 nilai turun dari ±2,5 md menjadi ±0,005 md dan tidak bertambah lambat saat game membesar; agregat (`jumlah(w.*.a)`) tetap sebanding dengan jumlah anggota (6 md untuk 4.900 anggota). Pola berawalan `*` masih menyisir semua. Tes: `uji-mesin` bagian 33. **Keputusan pemilik (2026-12-20):** cerita contoh dikerjakan paling belakang; fokus pengembangan engine. Contoh boleh spesifik; keumuman hanya untuk engine.
- **Pelajaran dari riset teknis engine lain (2026-12-20, `Masalah_Teknis_Pengembangan_Game_Engine.pdf`).** Yang relevan dan sudah diterapkan: (1) *SugarCube/Twine menggandakan seluruh variabel tiap transisi dan menyimpan riwayat tak terbatas* → engine kita punya masalah sama: tiap aksi memotret seluruh status (±1,6 md pada 6.000 nilai, O(jumlah nilai)) dan riwayat mundur menyimpan satu potret penuh per klik (300 klik pada 9.000 nilai = ±140 MB). Diganti **jurnal perubahan**: `aman()` (transaksi atomik) memakai jurnal `[kunci, nilai lama]` dan `balikEntri/balikSelesai` di `mesin-status.js` alih-alih `potret()`; riwayat mundur pemain memakai `inti.mulaiCatat/selesaiCatat/urungkan` (hanya kunci yang berubah) dengan batas 500 langkah (`BATAS_RIWAYAT` di `player.js`). Hasil: per aksi 1,579 md → 0,006 md (±260x), 300 langkah mundur ±140 MB → ±0,06 MB. Mirip *incremental rollback* (Easel). Tes: `uji-mesin` bagian 34, `uji-gempur` G (mundur lalu lanjut harus sama persis dengan permainan murni). (2) *Data statis dipisah dari variabel yang disimpan* → sudah ada: data tetap (tidak ikut simpanan). (3) *Determinisme* → sudah (benih, tes D). (4) *Ukur di build nyata, satu perubahan satu pengukuran* → kebiasaan kerja: ukur dulu (angka di atas), baru ubah. Belum diterapkan, dicatat: *sleep/wake ala Factorio* (aturan `saat tick` + `untuk setiap` masih menyisir semua anggota tiap detak; perlu pelompatan anggota yang tidak berubah bila game dengan ribuan tokoh terasa berat), autosave menulis seluruh status tiap klik (±5 md + ukuran simpanan; bisa ditunda saat idle), audio terblokir autoplay browser (untuk fase media: mulai setelah klik pertama), batas localStorage 5 MB (2 MB di sebagian HP; simpanan 9.000 nilai ±177 KB). Tidak relevan: GC/draw call/shader/PSO/Lumen (kita teks dan DOM).
- **Gelombang efisiensi besar (2026-12-20), semua di `player/mesin-status.js` kecuali dicatat.** Diukur di 3.000-4.000 anggota: (1) **indeks anak** (`anakData`, `tAnak`) + **cache daftar pola** (`cacheDaftar`, dibatalkan oleh `versiStruktur`): `cocok("w.*")` tidak lagi memecah ribuan kunci; jumlah/pilih 9,4 md → 2,8 md; (2) **indeks nilai** (`cocokDengan(A, f, v)`, dibuat malas, dirawat oleh `indeksUbah` di semua jalur tulis/hapus/jurnal-balik/urungkan/pulihkan): `untuk setiap A.* jika @.f == nilai-tetap [dan ...]` dan kumpulan berfilter (`kandidatIndeks` di `mesin-ekspresi.js`, dipakai `anggotaKumpulan` dan `untukSetiap` di `mesin-efek.js`) hanya menyentuh anggota yang cocok; syarat tetap dievaluasi penuh pada kandidat sehingga hasil identik; bila ada anggota tanpa bidang itu, otomatis mundur ke penyaringan penuh; ini mekanisme umum "sleep/wake" (anggota diam = bidang aktif bukan nilai yang dicari): detak 3.000 anggota (5% aktif) 17 md → ±1,2 md; (3) memo `cekKunci` (`mesin-dasar.js`) dan `tulisDaun` tanpa alokasi; (4) **autosave ditunda** 600 md setelah klik terakhir dan langsung ditulis saat halaman disembunyikan/ditutup/sebelum memuat (`player.js`). Tes: `uji-mesin` bagian 35, `uji-gempur` G (mundur) dan **H (indeks nilai = penyaringan penuh di 16.000 pertanyaan acak)**. H dan G menangkap satu bug nyata selama pengerjaan: jalur urungkan lupa memperbarui indeks. **Catatan:** syarat harus berbentuk `@.bidang == angka/teks/benar-salah`; perbandingan lain (`<`, `>`) tetap menyisir seluruh anggota.
- **Perapian tiga berkas inti (2026-12-20), tanpa mengubah perilaku.** `mesin-inti.js` (485→±400 baris): bagian murni dipindah ke `player/mesin-modul.js` (`bersihkanInput`, `periksaModul` = pemeriksaan pemasangan modul, `periksaCerita` = validasi cerita); inti tinggal memanggilnya. `player.js` (257→±160 baris): simpan/muat dan autosave pindah ke `player/player-simpan.js`, riwayat perubahan dan jejak alasan ke `player/player-riwayat.js` (berkas klasik berbagi global, jadi urutan muat tidak penting). `dsl.js` (279→±170 baris): ekspresi dan nilai (`tokEkspresi`, `parseEkspresi`, `parseNilai`, `parseJalur`, `parseItem`) pindah ke `player/dsl-ekspresi.js`. Daftar muat diperbarui di 4 tempat: `index.html`, `player/player.html`, `BERKAS_PLAYER` di `editor/ekspor.js`, dan `uji-mesin.mjs`/`uji-gempur.mjs`. Berkas baru ini wajib ikut ke ekspor.
- **Media dan slot simpan (2026-12-21).** (1) **Suara latar:** `passage.suara` = id aset audio (dipilih di Properti bagian, bagian "Suara latar"; aksi `ide-sua`, `ideSuaraPasang` di `ide-properti.js`). `player/player-suara.js` menjalankan SATU pemutar di luar tampilan: musik tidak mulai ulang saat pindah ke bagian bersuara sama, berganti bila suara lain, berhenti bila bagian tanpa suara; dicoba lagi pada klik pertama karena browser menahan suara; tombol 🔊/🔇 (disimpan di browser, cadangan memori) hanya tampil bila cerita memakai suara. Editor mengisi `kaitSuara` (`aset-ui.js`, URL blob milik pemutar sendiri); ekspor membawa audio sebagai data URI (`inlineSiap` kini mencakup `suara`). Aset audio terhitung "dipakai" (`ideAsetDipakai`). (2) **Slot simpan:** `slot = N` di Nilai awal (1 sampai 30, bawaan 3), dibaca `jumlahSlot(s)` di `player-simpan.js`; pesan khusus saat penyimpanan browser penuh (`eng.simpanGalat`). Tes: `berkas/uji-media.mjs` (16 pemeriksaan, butuh server 8765). Berkas baru `player-suara.js` terdaftar di 5 tempat daftar muat.
- **Pembangun bisa MENGUBAH (2026-12-21).** `editor/ide/ide-pembangun.js`: `pbCariBlok(teks,pos)` menemukan pernyataan `tawarkan ...` (termasuk blok `{ }` banyak baris) atau `x = rakit(...)` yang memuat kursor; `pbUraiMenu` dan `pbUraiKalimat` membaca kode kembali menjadi isian formulir (kebalikan `pbSusunMenu`/`pbSusunKalimat`; murni, diuji bolak-balik 4.000 kombinasi acak di uji-mesin sec. 36). Bentuk yang tak dikenal formulir (mis. `lalu ke`, skor + `tandai` buatan tangan) dikembalikan null: kode ditolak diubah lewat formulir, bukan dirusak. Dialog yang sama kini otomatis jadi mode "Ubah ..." bila kursor (kolom yang terakhir diketuk, `kmFokus`) ada di dalam pernyataan sejenis; tombol **Ganti** menimpa rentangnya (`pbGanti`). Pernyataan baru kini selalu di barisnya sendiri (`pbBarisSendiri`; sebelumnya bisa menempel di ujung baris lain). Tes browser: uji-ide (174).
- **Tahap 2 selesai: `player.js` dipecah (2026-12-21).** `player.js` dihapus dan diganti empat berkas klasik berurutan: `player-data.js` (db, S, P, esc, sanitizeHTML, uid, komposisi skrip: gabung/pisah/mode/terhubung/pustaka/komposisi, migrasi; tanpa DOM, plus `gudang`), `player-ui.js` (dlg, toast, warn, ask, empty, head), `player-tampilan.js` (stageCss, latarGambar, cssBagian, vPlay, vPlay0: hanya menghasilkan HTML/CSS), `player-aksi.js` (jalankanJs, aksiPlay, kait Coba ubah). Bersama `player-simpan.js`, `player-riwayat.js`, `player-suara.js`. **Lapisan penyimpanan yang bisa diganti:** objek global `gudang {baca, tulis, hapus}` (bawaan localStorage); simpan/muat/autosave dan pilihan bisu lewat sini, jadi penyimpanan bisa dialihkan tanpa menyentuh logika (tes: uji-media). Daftar muat berkas player (urutan penting untuk `player-ui.js` karena `D=$('dlg')` jalan saat dimuat; `layar-data/-tampilan/-awal.js` dimuat sebelum `player-aksi.js`): `index.html`, `player/player.html`, `BERKAS_PLAYER` di `editor/ekspor.js`, `uji-mesin.mjs`, `uji-gempur.mjs`. Catatan: komentar lama di berkas editor yang menyebut "player.js" kini berarti pecahan-pecahan ini.
- **Layar sebagai data (langkah 2 di KEPUTUSAN-TAHAP-2-4.md, 2026-12-21).** Menu, simpan, muat, pengaturan dan layar buatan cerita kini pohon komponen DATA (`cerita.layar = { id: { judul?, param?, akar | pakai } }`, aditif; skema v2 tidak berubah). Berkas: `player/layar-data.js` (murni tanpa DOM: `layarPeriksa` skema, `layarUraikan` pakai+param, `layarNilai/layarTeks` ikatan nilai tanpa ekspresi dan tidak bisa menembus prototipe, `layarAksi` menguraikan aksi menjadi PERMINTAAN, `layarHalaman` penomoran dari data halaman aktif, tumpukan layar `layarBaru/Buka/Tutup/Atas/Geser`), `player/layar-tampilan.js` (`layarHTML(semua,atas,k)` → `{html, meja, halaman}`; hanya menghasilkan HTML; tombol/kartu tidak memuat aksi, hanya nomor ke `meja` lewat `data-a="ly" data-id`; tidak ada `data-a` bersarang), `player/layar-awal.js` (`LAYAR_AWAL`: menu, slot berparameter, simpan dan muat memakai satu layar `slot`, pengaturan; `layarSemua(s)` = templat ditimpa per id oleh `cerita.layar`). Komponen: jendela, kolom, baris, teks, tombol, gambar, daftar, bar, kartu (batas 8 tingkat, 400 komponen, teks 400 huruf, 20 per halaman). Daftar bersumber `slot` atau alamat Kumpulan berbintang (`dari:"daftar.*"`, isian anggota `{@.isian}`, kunci `{@.kunci}`). Aksi: mundur, riwayat, lewati, otomatis, simpan, muat, halamanSlot, simpanCepat, pengaturan, bukaLayar, tutupLayar, pindahKe, ubahNilai, bisu (nama aksi boleh templat `{param.aksi}`). Eksekutor ada di `player-aksi.js` (`layarJalankan`, `layarTampil`, `layarKonteks`, `layarLangkah` = langkah tercatat di riwayat jadi bisa dimundurkan); layar tampil di `#dlg`; keadaan layar (`eng.layar`) bukan state game: tidak ikut simpan/undo. Header Play punya tombol **Menu**; Simpan dan Muat kini membuka layar dari data (`slotDlg` dihapus). Muat menampilkan Otomatis dan Simpan cepat lebih dulu, slot 6 per halaman. Kartu punya `tanda` (→ `data-tanda`) untuk otomasi tes. **Belum (sengaja, menunggu Tahap 4):** `lewati`/`otomatis` hanya menyalakan penanda `eng.ui` untuk renderer VN; komponen gambar di editor belum memuat aset async; belum ada penyunting visual layar (ditulis sebagai data/JSON dulu); jendela yang bisa digeser, tata letak berlapis dan terbagi sebagai kontainer khusus menyusul. Tes: uji-mesin sec. 37 (28 pemeriksaan) dan uji-media (8 pemeriksaan layar di browser).

### 7.11 Tata layar, mode bagian, dan kontrak renderer (Tahap 4, awal; 2026-12-22)

- **Tata layar:** `cerita.layar.<id>.tata` = dialog | penuh | terbagi | berlapis (bawaan dialog). Dialog bisa digulir. Menu utama (`utama`, tata penuh) tampil bila `cerita.menuUtama === true` (opt-in).
- **Bagian:** `mode` (teks|vn|komik|rpg) dan `orientasi` (bebas|miring|tegak); bab memberi nilai bawaan. Komik/rpg sementara digambar sebagai teks.
- **Kontrak renderer** (`player/renderer.js`): state + peristiwa masuk, tampilan + permintaan aksi keluar; renderer tidak menulis state. `renderer-teks.js`, `renderer-vn.js`. Gambar panggung VN: nilai `panggung.kiri/tengah/kanan` = id aset.
- **Penyunting layar:** `editor/ide/ide-layar.js` (JSON + pratinjau langsung + pesan salah).
- Play di editor menerima gambar aset sebagai data URI (`ideKirimPlay`).
- Uji: `berkas/uji-tata.mjs` (844x390 dan 390x780 pada game ekspor).

### 7.12 Tampilan HP, komik, aset, paket (2026-12-22)

- **Game ekspor** (`body.gim`): VN dan mode miring pendek memenuhi layar (`.stage.penuh`), bilah atas overlay, tombol layar penuh; huruf ≥16px, tombol ≥44px; "kurangi gerak" dihormati.
- **Kelas ukuran** (`kelasLayar`): tegak | pendek (miring, tinggi <500px) | lebar. Diteruskan ke renderer sebagai `keadaan.kelas`.
- **`player/player-halaman.js`:** halaman berkolom, cara baca halaman/gulir, posisi baca (paragraf, offset) di gudang `divonel-baca-<id>`.
- **Transisi VN:** dissolve (bawaan), fade, tanpa (`panggung.transisi`); mati saat Lewati.
- **`player/renderer-komik.js`:** blok = panel, `[panel: id_aset]`, "Nama: ucapan" = balon. Miring per panel, tegak bergulir.
- **Aset:** bidang opsional jenis, tag, gaya, prompt, lisensi, ukuran (tanpa migrasi). Rujukan hilang dilaporkan Periksa; placeholder hanya di editor/pratinjau.
- **`editor/ekspor-paket.js`:** ZIP (index.html, manifest, ikon 192/512, README). Pengaturan: `cerita.paket = {layarPenuh, orientasi, warna}`.
- **Uji:** `uji-layar.mjs`, `uji-paket.mjs` (server 8765 di folder proyek).

### 7.13 Menu utama, fokus latar, ekspor sebagian, suara, properti adegan (2026-12-23)

- **Menu utama** bawaan aktif di game ekspor (`menuUtama:false` mematikan; pratinjau editor hanya bila `true`). ☰ semi-transparan di kanan atas semua mode (`ikonMenu` untuk layar yang bilahnya terlihat).
- **Latar:** per aset `fokus {x,y}` (persen) dan `bingkai` (gambar utuh, hitam); `gayaLatar` di player-tampilan. Diatur di Mode Aset (ketuk pratinjau).
- **Paket:** ikon `maskable` 192/512; aset sebagai berkas `aset/…`, gambar bagian tujuan dimuat lebih dulu (`muatBerikut`). Game .html satu berkas tetap membawa semuanya.
- **Anggaran aset** per bagian: `cerita.anggaranAdegan` (KB, bawaan 2048), temuan `anggaran-aset` di pemeriksa.
- **Ekspor sebagian** (`editor/ekspor-pilih.js`): pilih bab dan skrip global; pilihan ke bab yang dibuang, skrip milik bagiannya, dan asetnya tidak ikut. Nilai awal dan layar ikut secara bawaan dan bisa dicabut; baris yang menyebut judul/id bagian, judul bab, atau aset yang tidak ikut diperingatkan (dialog Ekspor dan Periksa, `ekRujukan`). Anggaran total `cerita.anggaranTotal` (MB, bawaan 40): peringatan di dialog dan Periksa. Keterangan prompt/gaya/tag aset tidak pernah ikut ekspor.
- **Suara:** musik `passage.suara`, efek `passage.bunyi`, ucapan `passage.ucapan`; volume terpisah.
- **Properti adegan** (`editor/ide/ide-adegan.js`): membaca/menulis baris `panggung.*`; baris bersyarat tidak disentuh.
- **Uji:** tambah `uji-adegan.mjs`.

### 7.14 Kumpulan bertingkat dan tempel massal (2026-12-23)

- Editor bisa membuat kelompok di dalam kelompok (batas mesin 8 ruas): `ide-km-dalam`, `ide-km-isian-sini`.
- `ide-km-tempel`: `kmKeTabel` / `kmUraiTempel` / `kmTerapkanTempel` di ide-kumpulan-data.js. Kolom bertitik = tingkat lebih dalam; sel kosong dilewati; nama sama ditimpa; galat = tidak ada yang berubah.

### 7.15 Tingkat kesulitan di ekspor sebagian (2026-12-25)

- Tingkat = kelompok di dalam Kumpulan `tingkat` (`ekTingkat`); kerangka `KM_TEMPLAT` id `tingkat`. `potongCerita(..., opsi.tingkat)` membuang barisnya dan pilihan yang memilihnya (`ekPilihanTingkat`, pemilih = nilai yang dipakai `tingkat[...]`). `ekRujukan` memperingatkan sisa rujukan di Nilai awal, layar, teks, kode, dan skrip; pemeriksa menambah `ekspor-galat`.
- Teks `{...}` hanya membaca alamat tetap (tidak `tingkat[x]`); salin dulu ke satu nilai.

### 7.16 Alur menulis (Tahap C, 2026-12-26)

- `editor/alur.js` (hanya editor): `alurCerita(s)` → `{putus (Map id→pesan), buntu, lepas, ragu}`, dihitung dari `bangun()` dan disimpan sampai isi yang memengaruhi alur berubah. Jalan masuk selain pilihan: aturan `saat`, id bagian di layar, teks di `g.pergi`. Tag `#akhir` = bukan buntu.
- `[[Nama]]`/`[[teks->Nama]]`: `ideTautCek` (saat "]" diketik), tempel, dan tombol "Jadikan pilihan"; data lewat `alurTautkan` (choices biasa, `ideBagianBaru(..., {tanpaSambung:true})`).
- Peta: lencana per bagian dan folder, "+ Tersambung", "✓ Memang akhir", "▶ Uji dari sini"; dialog Cari (`dialogCari(s,{jenis})`) bisa disaring per bab dan jenis masalah.
- "Uji dari sini": `ideUji` di `ide-panel.js`; salinan ke iframe berisi `mulaiUji` (dibaca `bangun`) dan id `<id>~uji`. Tombol ▶ Play biasa selalu dari awal.
- Uji: `berkas/uji-alur.mjs`.

### 7.17 Formulir dan pesan galat (Tahap D, 2026-12-27)

- `ide/ide-formulir.js`: tombol "🧩 Formulir" pada Syarat, Efek, dan "Saat bagian ini dibuka". Teks dipecah per baris (sadar kutip); hanya baris yang diubah yang ditulis ulang, sisanya persis aslinya. Baris yang tidak dikenali tampil utuh. Sebelum disimpan, hasilnya diurai lagi dengan parser mesin. Contoh sekali ketuk di dialog dan "Sisip contoh" di tab Kode.
- `galat.js`: satu sumber pesan galat bahasa sehari-hari: `galatSemua(s)` → `[{di, tempat, apa, cara}]`, `galatSingkat`, `galatKartu` (tombol "Lompat ke sana" = aksi `ide-lompat`), `galatDariPemain`, `galatAwan` (login cloud). `bangun()` kini juga mengembalikan `galat:[{di,pesan}]`.
- Saat bermain di pratinjau, `player/player.html` mengirim `{tipe:'divonel-galat'}` ke editor (tidak ikut di hasil ekspor).
- Jenis galat baru: tambahkan aturan di `GALAT_CARA`.
- Uji: `berkas/uji-formulir.mjs`.

### 7.9 Kenetralan, tukar teks di menu, dan panduan pemula (2026-12-17, umpan balik pemilik)

Umpan balik pemilik: (1) ada hal yang terasa seperti sisa uji coba; (2) salin/tempel terasa tidak netral dan menjadi fitur dasar; (3) masih bingung cara membuat game dengan engine ini.
- **Kenetralan:** tampilan dan pesan tidak boleh memuat contoh khusus game. Semua contoh sintaks memakai nama netral (`daftar.a.nilai`, `@.jumlah`, `pilihan = "a"`, `hasil, skor`, `nama = "Pemain"`); anggota awal Kumpulan baru bernama `a` (bukan `contoh`); contoh isi game hanya boleh ada di berkas contoh (`editor/demo*.js`). Dijaga oleh `uji-mesin.mjs` bagian 22 (memindai semua `player/` dan `editor/` selain `demo*.js` untuk kata khusus game dan merek "AI"). Tombol contoh lanjutan di Pustaka kini berlabel "Muat contoh lanjutan (Kumpulan dan aturan)".
- **Tukar teks:** bukan fitur dasar dan tidak bermerek: berkas `tukar-teks.js` / `ide/ide-tukar.js`, fungsi `tt*`, aksi `ide-tt-*`. Tombol mencolok di editor, chip, tabel Kumpulan, dan tab Periksa DIHAPUS; satu-satunya jalan masuk adalah menu **File › Tukar teks** (Salin bagian ini sebagai teks, Tempel bagian dari teks, Ringkasan cerita sebagai teks), bekerja pada berkas yang sedang dibuka (`ttAktif`). Teksnya netral ("teks biasa, boleh diedit di tempat lain"). Bisa dipakai dengan editor teks apa pun atau alat lain.
- **Panduan pemula** (`tampilan/cara-membuat.js`): "🚀 Cara membuat game" (dialog 8 langkah dalam bahasa sehari-hari: bagian, pilihan, nilai, efek dan syarat, Kumpulan, aturan, coba dan periksa, bagikan) dan tombol **Buat cerita kecil untuk dicoba** yang membuat cerita BARU 'Game pertamaku' (satu nilai `koin`, efek, syarat, `{koin}` di teks, dan cara mengulang) langsung terbuka dengan Play. Titik masuk: tombol di Pustaka, menu Pengaturan, dan layar kosong editor (aksi `ide-mulai`, `ide-mulai-buat`). Tes: `uji-ide.mjs` blok "Cara membuat game".

### 7.7 Data tetap: katalog besar hanya-baca (2026-12-15)

Keputusan desain (pemilik menyerahkan sepenuhnya ke Claude) untuk target skala besar: sekitar 100 role × skill bercabang × evolusi × kombinasi (±32.000 nilai atau lebih). Masalahnya: katalog tidak pernah berubah saat bermain, tetapi dulu ikut disalin tiap klik (potret untuk undo) dan ikut tersimpan di tiap save, serta kena batas 10.000.
- **Mesin** (`buatStatus(awal, tetap)` di `mesin.js`): `tetap` = peta datar `alamat → nilai` yang dibangun SEKALI dan dibekukan: terurut (`tKunci`) untuk pencarian biner per awalan (`tAwal/tRentang`), indeks kelompok (`tInduk`). Dibaca lewat alamat yang sama (`baca`, `ada`, `anak`, `cocok`, `pohon`); kumpulan/pilih/untukSetiap/agregat bekerja atas data tetap + timpaan. **Tidak ikut `potret()` / simpanan game**, tidak dihitung ke `BATAS.variabel` (10.000), batasnya sendiri `BATAS.tetap` = **200.000**. `status.ukuran()` → `{berubah, tetap}`.
- **Copy-on-write:** menulis ke alamat data tetap (`skill.a.harga + 5`) membuat NILAI TIMPAAN di status biasa (ikut potret dan simpanan; hanya yang berubah). `hapus` pada nilai yang ditimpa mengembalikan nilai asli. Data tetap TIDAK bisa dihapus dan kelompoknya tidak bisa ditimpa utuh (galat dengan pesan jelas); `salin` dari katalog ke status membuat salinan yang bisa diubah (pola cetakan). Titik yang menyentuh `data` harus tetap konsisten dengan `T` (lihat `tulisDaun`, `tulis`, `hapus`, `cocokPola`, `pohon`).
- **Cerita:** field opsional `s.tetapKelompok` (daftar nama kelompok TINGKAT ATAS di Nilai awal, mis. `["skill","reaksi"]`). `bangun()` memisahkan `awal` (berubah) dan `tetap` (hanya-baca) dari satu teks Nilai awal yang sama, jadi tabel Kumpulan, `collectKnown`, hubungan, dan DSL tidak berubah. `mulaiMain` dan simulasi memakai `buatStatus(b.awal, b.tetap)`. Format 1.2 tetap kompatibel (bidang opsional).
- **Editor:** tombol "🔓/🔒 Data tetap" di tabel Kumpulan tingkat atas (`ide-km-tetap`), ikon 🔒 di pohon kiri; ganti nama/salin/hapus kelompok tingkat atas membawa penanda; validasi sel kini hanya memeriksa baris yang diubah (`kmCommit(s,rows,cek)`), operasi struktur tanpa parse ulang.
- **Diukur:** katalog 32.000 nilai: parse Nilai awal ±150 md, `buatStatus` ±90 md, hubungan ±50 md, cari satu skill (awalan) < 50 md, cari seluruh 4.000 skill < 0,8 detik; simpanan game ±puluhan byte per timpaan. Kombinasi dua skill lewat satu `pilih` atas 4.000 skill < 1,5 detik tanpa daftar pasangan.
- **Pola skala besar (dibuktikan di tes `uji-mesin.mjs` bagian 18):** role/skill/evolusi = kumpulan bersarang di data tetap; evolusi = isian berisi id skill berikutnya (`skill[skill[x].evolusi].nama`); kombinasi = `pilih` atas katalog dengan skor jarak terhadap rata-rata vektor kedua skill (aturan, bukan daftar pasangan); level/terbuka = timpaan di status.
- **Belum:** pemuatan malas per bagian (perlu bila katalog melewati ±200.000 nilai), editor visual untuk aturan kombinasi, pemeriksa "ditulis padahal tetap" (Fase 5 desain hubungan).

### 7.6 Hubungan: siapa mengubah dan siapa membaca (Fase 1, 2026-12-14)

Rujukan desain dari pemilik: `struktur-projek/DESAIN-KUMPULAN-HUBUNGAN.md` (7 fase; baru Fase 1 selesai). Masalah yang dijawab: tabel Kumpulan hanya menunjukkan isi, bukan hubungannya.
- **Berkas (murni, tanpa DOM, tidak mengubah mesin; belum dimuat di `index.html`, mulai Fase 2):** `editor/hubungan-jelajah.js` (penyusur `hjEkspresi/hjSyarat/hjEfek/hjTeks/hjJalur`: mengumpulkan alamat yang DIBACA dan DITULIS; bentuknya mencerminkan `periksaEkspresi/Syarat/Efek` di mesin, jadi bila mesin menambah bentuk baru, tambahkan juga di sini dan di tes) dan `editor/hubungan.js` (`hubungan(s)` membangun indeks; `hubunganDi(indeks, alamat)` menjawab untuk satu alamat atau kelompok).
- **Sumber yang dipindai:** teks bagian (dan judul, label pilihan) dengan `{alamat}`, efek "saat dibuka", syarat dan efek pilihan, skrip aktif (mode `tiap`, atau `biasa` yang tersambung ke bagian): efek, teks bersyarat, aturan `saat ...`. Nilai awal bukan pemanggil. Skrip yang belum tersambung dicatat di `catatan`, tidak dihitung. Skrip/kode yang gagal dibaca masuk `masalah` (tidak membuat galat).
- **Kepastian:** `pasti` (alamat tertulis, atau pola ber-`*`), `perkiraan` (alamat dirakit seperti `warga[subjek].amarah`, dilacak sebagai pola `warga.*.amarah`). Operasi `tambah/kurang/kali/bagi` = membaca dan menulis; `set` = menulis saja. `"@"` diganti pola anggota yang sedang diproses (`untuk setiap warga.*` + `@.amarah` → `warga.*.amarah`). `item/buang/punya` memakai daftar `inventaris` (atau `di`).
- **Tak terlacak:** JavaScript bebas (bagian `p.js` atau bagian `js` di skrip) dicatat di `takTerlacak`, tidak ditebak. UI Fase berikutnya WAJIB memakai ini: jangan menulis "belum dipanggil" bila ada sumber tak terlacak.
- **Keluaran:** `{sumber:[{id,jenis,label,bagian|berkas,...}], rujukan:[{aksi,alamat,seg,perkiraan,kelompok,sumber}], memicu:[{peristiwa,sumber}], aturan, takTerlacak, masalah, catatan}`. `hubunganDi` → `{diubah:[{sumber,kepastian,luas}], dibaca:[...], takTerlacak:[...]}`; `luas` = rujukan menyentuh kelompok yang lebih besar (mis. `hapus warga`).
- **Kecepatan (diukur):** cerita 10.000 nilai, 200 bagian × 3 pilihan, 60 aturan: hitung ±30 md, ±0,5 md per pertanyaan (indeks per ruas pertama). Untuk Fase 2 (lencana banyak baris) simpan hasil per alamat selama cerita tidak berubah.
- **Tes:** `uji-mesin.mjs` bagian 17 (cerita contoh Kamus: `warga.rani.amarah` diubah pilihan "Bikin semua orang kesal" dan aturan waktu, dibaca teks Balai Desa dan aturan sapa (perkiraan); JavaScript tak terlacak; skrip rusak; cerita lama; kecepatan; cerita tidak berubah).

### 7.5 Tab Kode dan Bantuan

- **Tab Kode selalu terbuka** (sejak 2026-12-13). Sakelar "Kode Tingkat Lanjut" (`ideKodeLanjutAktif`, pref `kodeLanjut`) dan layar terkunci sudah dihapus. Pohon "Sistem (Kode)", item menu Passage kode, dan node skrip di Peta selalu tampil. Alasannya: "bekerja di latar belakang" berarti mesin yang menerjemahkan tindakan pemain, bukan menyembunyikan kode dari pemilik.
- Menu Format di topbar hanya dirender di tab Teks/Cerita (`ideTopbarHTML`).
- Enter di kolom isian dialog = Simpan (`dialog-luar.js`). Efek "Saat bagian ini dibuka" (`p.masuk`) diedit di bawah pilihan (tab Teks).
- Tombol `?` di topbar membuka `bantuanDlg()` (`editor/tampilan/bantuan.js`); contoh di sana harus selalu sesuai `dsl.js`.

### 7.18 Penyunting layar visual dan tema (Tahap E, 2026-12-28)

- `ide/ide-layar-visual.js`: dialog berisi pohon komponen, isian per jenis, tema, dan pratinjau tiga ukuran. Dibuka dari "+ Baru › Layar"; tombol JSON membuka penyunting teks lama. Semua perubahan lewat `lvUbah` (dicatat untuk urungkan, ditolak bila `layarPeriksa` menemukan galat baru, lalu `save()`).
- Pratinjau = `layarHTML` yang sama dengan game, di dalam iframe (aturan ukuran layar berlaku sungguhan) dengan CSP tanpa skrip. `k.tandai(komponen)` memberi tanda pada tiap elemen untuk memilih lewat ketukan.
- Tema: `cerita.tema = {latar, kartu, teks, aksen, font, sudut, bayangan}` dan `komponen.tema` (tanpa `kartu`); semuanya opsional. `layarGayaTema` / `layarGayaSimpul` hanya meloloskan nilai daftar putih. `layarHTML` mengembalikan `gaya` dan `kelas` untuk wadah (`#ly-host` atau dialog); `dlg()` membersihkannya lagi.
- Menambah properti komponen baru: skema (`layar-data.js`), gambar (`layar-tampilan.js`), isian (`lvAtur`).

### 7.19 Pemberitahuan dan layar status (Tahap F, 2026-12-29)

- Efek `{kabar, judul?}` (bahasa: `kabari "judul", "pesan"`): validasi di `mesin-periksa.js`, jalan di `mesin-efek.js` (`{nama}` diisi saat itu), antre di `mesin-inti.js` (`inti.ambilKabar()`; ikut batal bila aksi gagal, dikosongkan saat mulai/muat/mundur).
- Tampil: `kabarTampil` (`player-aksi.js`) menggambar layar `kabar` (`layar-awal.js`) dengan `diam:true` ke `#kabar-host` (`kabarTaruh` di `player-ui.js`).
- Layar status: `lvBuatStatus` (`ide-layar-visual.js`) menulis dua layar biasa (`status`, `rincian-status`) ke `cerita.layar`. Rincian = `daftar` dengan `dari:'{param.anggota}'`; kartu mengirim `param:{anggota:'{@.kunci}'}`.

### 7.20 Uji tulis (Tahap G, 2026-12-30)
- Contoh "Akademi Angin": `editor/demo-tulis.js` (`DEMO_TULIS` = cerita, `DEMO_TULIS_ASET` = gambar data URL, ditanam ke penyimpanan aset oleh `demoTanamAset`).
- Pemakaian aset di editor memakai `rujukanAset` (`editor/aset.js`), bukan hitungan sendiri.
- `hubungan.js` membaca layar buatan pengguna (`{alamat}` dan `dari`), jadi Pemeriksa dan lembar Hubungan ikut menghitungnya.
- Game hasil ekspor tidak memuat apa pun dari internet. Tes: `berkas/uji-tulis.mjs`.

### 7.21 Aplikasi Windows, folder proyek, dan GitHub (2026-12-31)
- **Satu kode.** `desktop/siapkan.mjs` menyalin `index.html`, `editor/`, `player/` ke `desktop/dist` (Google Fonts dan pustaka Cloud Sync dibuang). Modul `editor/desktop/*.js` hanya aktif bila `window.__TAURI__` ada.
- **Folder proyek:** `proyek.json` + `aset/` + `.cadangan/` + `.divonel-sinkron.json`. Salinan kerja tetap di IndexedDB; folder ditulis sesudahnya. Perubahan di dua sisi → simpan otomatis berhenti dan bertanya.
- **Data aplikasi** ada di `DivonelData/` di sebelah .exe (`src/lokasi.rs`); baru ke C: bila folder itu tidak bisa ditulis.
- **Keamanan:** halaman hanya bisa menyentuh folder yang dipilih lewat dialog dan nama berkas proyek (`src/berkas.rs`); CSP tanpa `eval` dan tanpa skrip sebaris (jadi **JavaScript cerita tidak jalan di aplikasi**, tetap jalan di game ekspor); token GitHub disimpan di Windows Credential Manager dan hanya dipakai `src/github.rs`.
- **Bangun:** `.github/workflows/windows.yml` (cabang `v1.0` dan tag `v*`). `.exe` uji dibangun dengan fitur `uji` (port debug), yang dibagikan tanpa fitur itu.
- **Tes:** `berkas/uji-desktop.mjs` (tiruan bagian Rust dan GitHub), `cargo test`, `desktop/uji-exe.mjs` (di Windows), `berkas/uji-tutup.mjs` (penutupan).

## Aturan beku sesudah v1.0
- **Bug** = perbaiki + tes yang menangkapnya, rilis sebagai 1.0.x.
- **Mentok** (tidak bisa dibuat dengan alat yang ada) = tulis permintaan **3 baris** (mau apa, sudah coba apa, mentok di mana), lalu masuk 1.1.
- **Keinginan** = masuk daftar tunggu di `KEMAJUAN.md`, tidak dikerjakan di 1.0.x.

## 8. Ekspor HTML

`bangunGame(x)`:

1. `sumberPlayer()` membaca `BERKAS_PLAYER` (player/player.css, mesin*.js, dsl.js, player.js) lewat fetch. Di `file://`, fetch diblokir → `SumberGagal` → `pilihSumber()` (pemilih berkas manual, `sumberManual`).
2. `inlineSiap(id)` mengumpulkan gambar latar yang dipakai → data URI (`inlineCache`).
3. `denganInline(x)` menyalin cerita + `aset[id].data`.
4. `enxuti(js)` membuang komentar/baris kosong (asumsi: kode player tidak punya template literal multibaris yang peka spasi).
5. HTML akhir: `<style>` (CSS player) + `<script>` (JS player + `const STORY=…` + boot `db=…; render(); aksiPlay`).
6. `unduh()` → Blob + `<a download>`. Gagal → `fallback()` (dialog salin / buka tab baru).

JSON (`siapkan(id,'json')`): `{version:'1.2', story:x}` — tanpa data URI. Format dibekukan.

---

## 9. Login & cloud sync (Supabase)

- `editor/supabase.js`: SB_URL, SB_KEY, `sb` (klien), `sbUser`, `sbInit` (getSession → signInAnonymously → onAuthStateChange), `sbLoginOAuth`, `sbUpgradeEmail`, `sbSignInEmail`, `sbSignOut` (signOut → signInAnonymously lagi — mode Tamu otomatis), `sbSaveStory` (insert → update on 23505; sinkron sbUser), `sbDeleteStory` (delete + verifikasi maybeSingle), `sbListStories`.
- Dialog: `loginDlg` (3 kondisi: belum login / anonymous / sudah login), `emailLoginDlg`, `cloudDlg`, `cloudListDlg` (tombol Hapus dipisah dari kartu).
- Aksi: `aksi-akun.js` (login, login-refresh, cloud, auth-github/google/in-view/out/do-in/upgrade, cloud-save/list/load-item/del-item).
- Auto sync: `mulai.js` `setTimeout(2000)` → `_syncLokalKeCloud()` hanya bila `!sbUser.is_anonymous`. `_syncLokalKeCloud` (di aksi-tambahan.js) loop `db.stories` → `sbSaveStory`.
- Mode Tamu (`is_anonymous`): peringatan agar hubungkan email/GitHub sebelum logout (`auth-out` menolak logout bila masih anonymous).
- Jika Supabase gagal dimuat (CDN diblokir), `sb` undefined — editor tetap jalan tanpa cloud; jangan memanggil fungsi `sb*` tanpa cek.

---

## 10. Uji dan deploy

- Uji: `node berkas/uji-semua.mjs` (semua; ±5 menit) atau `node berkas/uji-semua.mjs mesin tata` (sebagian) atau `--cepat` (tanpa browser). Server 8765 dinyalakan sendiri.
- Checklist deploy: (1) semua `<link>`/`<script>` di index.html tertutup dan Console bersih; (2) `editor/aset/logo-divonel.png` ikut ter-deploy; (3) tes ekspor: Pustaka → Ekspor → Game (.html) lalu buka berkasnya (harus jalan tanpa editor); (4) tak ada galat "Identifier has already been declared".
- Lewat `file://` fetch diblokir: pilih manual SEMUA berkas di folder player (semua `.js` dan `player.css`; bukan `player.html`) di pemilih, atau jalankan server statis. Cadangan (.json) tidak butuh ini.

---

## 11. Keinginan pengembangan lanjutan (BELUM dikerjakan)

**Tujuan akhir:** dari editor cerita bercabang menjadi platform game naratif-RPG yang bisa dibuat tanpa menulis kode sendiri (dibantu AI): kode global reaktif yang bisa dipecah seperti folder VS Code; kode lokal per passage/grup; kontrol penuh tampilan Play (teks, visual novel, RPG, 3D) tanpa mengubah mesin; impor aset lengkap (gambar, sprite, portrait, audio, video, 3D); simpan ke GitHub selain Supabase; cabang cerita sungguhan (graf); editor kode sungguhan (cari, warna, validasi); NPC bervariasi, ekonomi, survival, relationship.

**Prinsip arsitektur:** (P1) pisahkan data → logika → presentasi (data tanpa kode; logika tanpa DOM; renderer hanya menerima state+event; sekarang `player.js` masih mencampur `stageCss`, `vPlay0`, `latarGambar`, `aksiPlay`). (P2) renderer = plugin (`teks`, `vn`, `rpg`, `3d`) per cerita/passage; `vPlay0` jadi `renderer/teks.js`. (P3) modul kode first-class dan berhirarki (`global/`, `lokal/`, `bersama/`, `modul.json` + `kode.js`, import dengan deteksi hilang/siklik) menggantikan `mode:'tiap'/'biasa'/'bersama'`. (P4) state bersarang (maks kedalaman ±6) + event bus + tick global + seed RNG; `mesin.js` diperluas, bukan diganti, wajib disertai tes. (P5) cerita sebagai graf: `passage.keluar` (`ke`, `syarat`, `efek`, `label`, `bobot`), `masuk` dihitung otomatis untuk deteksi dead-end/unreachable.

**Roadmap (diperbarui 2026-12-25).** Rencana aktif menuju v1.0 = Tahap A sampai H di `KEMAJUAN.md`. Tabel lama di bawah hanya status tahap arsitektur:

| # | Tahap | Status |
|---|---|---|
| 0 | Tes dan perapian | SELESAI |
| 1, 1b | Fondasi mesin; Kumpulan, jejak alasan, cetakan | SELESAI (7.3, 7.4) |
| 2 | Pecah `player.js`, penyimpanan bisa diganti | SELESAI (2026-12-21, 7.10) |
| 3 | Skema v3 (graf) + migrasi | di luar v1.0; skema v2 dipakai |
| 4 | Renderer: kontrak, teks, VN, komik, audio, efek ketik, transisi | SELESAI (7.11, 7.12, 7.13) |
| 5 | Editor kode lanjutan | sebagian (tab Periksa = panel validasi); cari-ganti, autocomplete, pohon modul di daftar tunggu |
| 6 | Peta graf: jalan buntu dan tak terjangkau | dikerjakan di Tahap C (tetap skema v2) |
| 7 | Aset lanjutan | gambar dan audio di ekspor SELESAI; video di daftar tunggu |
| 8 | Simpan ke GitHub | di luar v1.0 |
| 9 | Renderer lanjutan: RPG, 3D | di luar v1.0 |

**Keputusan pemilik 2026-12-21:** lihat `KEPUTUSAN-TAHAP-2-4.md` (demo 30–45 menit di browser, renderer pertama = teks lalu VN lalu komik, layar sebagai pohon komponen data, aksi sebagai data, aset ber-anggaran, ekspor sebagian). Kontrak lama di bawah ditunda.

**Keputusan terbuka (jangan mulai tahap pemicunya sebelum dijawab):** ~~renderer pertama (rekomendasi: VN)~~ (dijawab); mesin (rekomendasi: perluas `mesin.js` bertahap); NPC (rekomendasi: hibrida, 5–10 manual + 50–100 generate, 10–20 aktif); GitHub (rekomendasi: branch + PR). Kontrak kemampuan usulan: 3 babak, ±200 passage, 5 ending, musik per babak + ±20 SFX, efek typewriter/fade/shake, 5 slot save, ±10 item ekonomi, 5 NPC relationship.

**Saran perbaikan kecil:** `console.warn` untuk aksi tak dikenal di `aksi.js`; pisahkan auto-layout `drawMap` ke `pastikanPosisi(s)`; `edgesHTML` terima `sel` sebagai parameter; `@media(pointer:coarse)` global di CSS sebaiknya dibatasi; buang penanda tahap lama di komentar (`grep -rnE "\[(T3|FIX TOTAL|Tahap|Langkah)" editor player`); pertahankan konfirmasi JS (`window.jsOk`) + remap ID saat impor cerita (`aksi-cerita.js`).
