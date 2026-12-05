# PETA.md — Divonel (peta konteks + arah pengembangan)

Satu-satunya dokumen panduan proyek. Bagian 1–9 menggambarkan **kode SAAT INI**; bagian 10 berisi **keinginan pengembangan lanjutan** (belum dikerjakan). Perbarui bagian 1–9 hanya saat struktur kode berubah. Dokumen lain (TAHAP-UI, KEPUTUSAN, SARAN, RIWAYAT, UJI-DEPLOY, TUJUAN) sudah dihapus dan isinya yang penting digabung di sini. Aturan di dokumen ini boleh diubah bila pemilik proyek menyuruh atau bila perubahan struktur menuntutnya.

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
player/   mesin.js (inti), dsl.js (penerjemah), player.js (pemain, simpan/muat, css/js bagian), player.css, player.html (host iframe)
lab/      rpg-dasar.js (modul contoh Mesin.rpgDasar)
berkas/   uji-ide.mjs (uji Playwright), LICENSE, README.md
struktur-projek/PETA.md    dokumen ini
editor/
  css/        editor.css (dasar), editor-peta*.css, editor-akhir.css, filter.css, ide.css (layout IDE; dimuat TERAKHIR)
  penyimpanan.js  db/IndexedDB/localStorage, simpanUI/muatUI ({diPustaka,docView,aktif,tab,panel,panelTab})
  supabase.js, aset.js (blob/IndexedDB aset), aset-ui.js (helper kecil), ekspor.js, demo.js
  tampilan/   menu.js (dropdown File/Edit/Format/Pengaturan/Opsi), tampilan.js (render() + recent), pustaka.js, panduan.js, cari-cloud.js
  ide/        ide-data.js (state, tag/warna, status ⚠, skrip milik, bagian baru/hapus)
              ide-topbar.js (topbar + dropdown), ide-sidebar.js (pohon, cari, filter), ide-editor.js (header/tab/segar/live),
              ide-teks.js (WYSIWYG + pilihan), ide-kode.js (editor kode berwarna + dropdown skrip), ide-properti.js, ide-aset.js, ide-panel.js (panel + ideRender)
  peta/       peta.js (vMap/drawMap), peta-interaksi.js, peta-alat.js (cari/teleport), peta-sambung.js (node skrip, tarik garis)
  dialog/     filter-menu.js, pemilih-bagian.js, pilihan-opsi.js, sambung.js, dialog-bagian.js (hanya one()), dialog-luar.js
  aksi/       aksi.js (dispatcher), aksi-ide/-nav/-peta/-bagian/-skrip/-cerita/-akun.js, aksi-tambahan.js, mulai.js (terakhir)
```

Dihapus dalam upgrade IDE: topbar.js, kartu.js, editor-crumb/-sidebar/-isi/-utama.js, kode.js, dialog-pilihan.js, dialog-skrip.js, CSS editor-nav/-kode/-split/-sidebar-lipat, topbar, topbar-mobile, editor-sidebar. Dialog bagian/skrip (pDlg/sDlg/rc) digantikan editor inline.

## 3. Urutan muat (KRITIS, tanpa modul; urutan `<script>` menentukan)

CSS: player.css → editor.css → editor-peta-node.css → editor-peta.css → editor-akhir.css → filter.css → **ide.css**.
JS: supabase (CDN) → player/mesin → dsl → player → editor/demo → penyimpanan → supabase → aset → aset-ui → ekspor → tampilan/menu → tampilan/tampilan → **ide/ide-data → ide-topbar → ide-sidebar → ide-teks → ide-kode → ide-properti → ide-aset → ide-editor → ide-panel** → pustaka → panduan → peta/peta → peta-interaksi → peta-alat → peta-sambung → cari-cloud → dialog/filter-menu → pemilih-bagian → pilihan-opsi → sambung → dialog-bagian → **aksi/aksi-ide** → aksi-akun → aksi-bagian → aksi-cerita → aksi-nav → aksi-peta → aksi-skrip → aksi → aksi-tambahan → dialog-luar → mulai.
Sumber kebenaran: `index.html`. `menu.js` harus sebelum `ide-topbar.js`; `mulai.js` terakhir (memanggil `inisialisasi()`).

## 4. Mau ubah apa → buka apa

| Mau ubah | Buka |
|---|---|
| Topbar / menu File-Edit-Format-Pengaturan | `ide/ide-topbar.js`, `tampilan/menu.js` |
| Pohon sidebar, cari, filter, ⚠ | `ide/ide-sidebar.js`, `ide/ide-data.js` |
| Editor teks & pilihan | `ide/ide-teks.js` |
| Editor kode, panggil skrip, css/js | `ide/ide-kode.js`, `player/player.js` (`pisah`,`komposisi`,`cssBagian`) |
| Properti (tag, warna, gambar latar) | `ide/ide-properti.js` |
| Unggah/pratinjau aset | `ide/ide-aset.js`, `aset.js` |
| Panel kanan Info/Play, kerangka | `ide/ide-panel.js`, `ide/ide-editor.js` |
| Aksi tombol IDE | `aksi/aksi-ide.js` |
| Peta (tampilan, tarik garis, warna node) | `peta/*.js`, `css/editor-peta*.css` |
| Tampilan Play/pemain | `player/player.js`, `player.css` |
| Layout/CSS IDE & HP | `css/ide.css` |
| Ekspor | `ekspor.js` |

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

- `vMap`/`drawMap` di `peta.js`: header `.peta-top` (crumb + `#mtb` + tombol +Bagian/+Sub-bab/Cari/Pilih); node bagian memakai `ideWarna(p)`; node skrip (`peta-sambung.js`: `kodeDiLevel` melewati skrip `f.milik`) berkotak putus-putus.
- Klik 2x node = `ideBukaBerkas` (Editor); layar sentuh membuka lembar bawah. Ketuk 2x + tahan & geser = tarik garis menyambung (`drag.link`); dilepas di folder → ke bagian pertamanya.
- `drawMap` memutasi `x/y` (auto-layout `findFreeSpot`); `edgesHTML` bergantung `sel`.
- Riwayat passage: localStorage `cerita.recent.<idCerita>` (maks 12; `recentPush` oleh `teleportKe`, dialog cari).
- Filter: `filter-menu.js` (`filterMenu`, `cocokFilter`, `filterBaca/Tulis/Bersih`); ingatan di `editor.filter.<idCerita>.<host>`; hanya memengaruhi tampilan.

## 7. Player

## 6. Player (Play) — arsitektur

### 6.1 Tiga lapisan

1. **`player/mesin.js`** — inti murni: `Mesin.buatInti({cerita, status, acak, log})`, `Mesin.buatStatus`, `Mesin.teksDasar`, `Mesin.hitung`, `Mesin.cekBerbobot`, `Mesin.ringkas`, `Mesin.periksaEfek`. Modul mendaftar lewat `Mesin.<nama>` (contoh: `Mesin.rpgDasar` di `lab/rpg-dasar.js`).
2. **`player/dsl.js`** — penerjemah: parseNilai/parseSyarat/parseEfek/parseKode/parseAwal, `bangun(s)` (susun cerita.scene + awal + masalah), `mulaiMain(s)` (bangun → Mesin.buatInti → .pasang(Mesin.teksDasar) → validasi() → mulai()), pre/preT (dot → underscore). Mendeklarasikan `eng` & `kaitScene`.
3. **`player/player.js`** — pemain: sanitizeHTML, stageCss, simpan/muat (AUTO_MAX, saveKey, bacaRec, saveGame, loadGame, slotDlg), `latarGambar(s)` (p.gambar → s.aset[id].data di ekspor; kaitScene + pasangGambar di editor), vPlay/vPlay0, jalankanJs (loop 20 scene, reset extra/tema/fx tiap scene, g = API JS), `aksiPlay` (go/bk/rs/sv/ld/sv-go/ld-go/lanjut/baru/askyes/dx + fade `__fo`), `window.putarCeritaDariEditor` (jembatan editor→player), serta `mode`/`nm`/`terhubung`/`pustaka`/`komposisi` (skrip biasa/bersama/tiap; terhubung = refs manual ATAU nama sama, kecuali dimatikan lewat `p.noAuto`) dan `migrasi`.

### 6.2 Dua host

- **`player/player.html`** — host iframe (dipakai `tampilan.js` di `docView==='main'`): memuat player.css + override tema terang, `<div id="app">`, `<dialog id="dlg">`, mesin.js, dsl.js, player.js, lalu dua jembatan:
  - klik `data-a` → `aksiPlay(a, id, el)` → `render()` (render ulang vPlay).
  - `window.addEventListener('message')` → `LOAD_STORY` → `putarCeritaDariEditor(event.data.data)`.
- **Ekspor HTML** (`editor/ekspor.js` `bangunGame`) — satu berkas mandiri: `<style>` + `<script>` inline (mesin.js + dsl.js + player.js, di-enxuti) + boot (`STORY=…; db=…; render(); aksiPlay`). Tidak memuat player.html.


Tambahan: `pisah()` menghasilkan `{kode,css,js}`; `komposisi()` juga mengembalikan `css`; `vPlay` menyuntik `<style>` dari `cssBagian()` (disaring). Skrip: `mode(f)` = 'biasa' | 'bersama' | 'tiap'; terhubung = `p.refs` ATAU nama sama dengan judul (kecuali `p.noAuto`). Gambar latar: `p.gambar` = id aset; di editor lewat `kaitScene` + `pasangGambar` (`applyAset`), di ekspor lewat data URI.

## 8. Ekspor, login, cloud

## 7. Ekspor HTML

`bangunGame(x)`:

1. `sumberPlayer()` membaca `BERKAS_PLAYER` (player/player.css, mesin.js, dsl.js, player.js) lewat fetch. Di `file://`, fetch diblokir → `SumberGagal` → `pilihSumber()` (pemilih berkas manual, `sumberManual`).
2. `inlineSiap(id)` mengumpulkan gambar latar yang dipakai → data URI (`inlineCache`).
3. `denganInline(x)` menyalin cerita + `aset[id].data`.
4. `enxuti(js)` membuang komentar/baris kosong (asumsi: kode player tidak punya template literal multibaris yang peka spasi).
5. HTML akhir: `<style>` (CSS player) + `<script>` (JS player + `const STORY=…` + boot `db=…; render(); aksiPlay`).
6. `unduh()` → Blob + `<a download>`. Gagal → `fallback()` (dialog salin / buka tab baru).

JSON (`siapkan(id,'json')`): `{version:'1.2', story:x}` — tanpa data URI. Format dibekukan.

---

## 8. Login & cloud sync (Supabase)

- `editor/supabase.js`: SB_URL, SB_KEY, `sb` (klien), `sbUser`, `sbInit` (getSession → signInAnonymously → onAuthStateChange), `sbLoginOAuth`, `sbUpgradeEmail`, `sbSignInEmail`, `sbSignOut` (signOut → signInAnonymously lagi — mode Tamu otomatis), `sbSaveStory` (insert → update on 23505; sinkron sbUser), `sbDeleteStory` (delete + verifikasi maybeSingle), `sbListStories`.
- Dialog: `loginDlg` (3 kondisi: belum login / anonymous / sudah login), `emailLoginDlg`, `cloudDlg`, `cloudListDlg` (tombol Hapus dipisah dari kartu).
- Aksi: `aksi-akun.js` (login, login-refresh, cloud, auth-github/google/in-view/out/do-in/upgrade, cloud-save/list/load-item/del-item).
- Auto sync: `mulai.js` `setTimeout(2000)` → `_syncLokalKeCloud()` hanya bila `!sbUser.is_anonymous`. `_syncLokalKeCloud` (di aksi-tambahan.js) loop `db.stories` → `sbSaveStory`.
- Mode Tamu (`is_anonymous`): peringatan agar hubungkan email/GitHub sebelum logout (`auth-out` menolak logout bila masih anonymous).
- Jika Supabase gagal dimuat (CDN diblokir), `sb` undefined — editor tetap jalan tanpa cloud; jangan memanggil fungsi `sb*` tanpa cek.

---

## 9. Uji dan deploy

- Uji: `python3 -m http.server 8765` di folder proyek, lalu `node berkas/uji-ide.mjs` (Playwright; mencakup ketik, format, pilihan, tag/warna, kode, bagian baru, menu, Play, Peta, HP tanpa scroll).
- Checklist deploy: (1) semua `<link>`/`<script>` di index.html tertutup dan Console bersih; (2) `editor/aset/logo-divonel.png` ikut ter-deploy; (3) tes ekspor: Pustaka → Ekspor → Game (.html) lalu buka berkasnya (harus jalan tanpa editor); (4) tak ada galat "Identifier has already been declared".
- Lewat `file://` fetch diblokir: pilih manual **empat** berkas player (`player.css`, `mesin.js`, `dsl.js`, `player.js`; bukan `player.html`) di pemilih, atau jalankan server statis. Cadangan (.json) tidak butuh ini.

---

## 10. Keinginan pengembangan lanjutan (BELUM dikerjakan)

**Tujuan akhir:** dari editor cerita bercabang menjadi platform game naratif-RPG yang bisa dibuat tanpa menulis kode sendiri (dibantu AI): kode global reaktif yang bisa dipecah seperti folder VS Code; kode lokal per passage/grup; kontrol penuh tampilan Play (teks, visual novel, RPG, 3D) tanpa mengubah mesin; impor aset lengkap (gambar, sprite, portrait, audio, video, 3D); simpan ke GitHub selain Supabase; cabang cerita sungguhan (graf); editor kode sungguhan (cari, warna, validasi); NPC bervariasi, ekonomi, survival, relationship.

**Prinsip arsitektur:** (P1) pisahkan data → logika → presentasi (data tanpa kode; logika tanpa DOM; renderer hanya menerima state+event; sekarang `player.js` masih mencampur `stageCss`, `vPlay0`, `latarGambar`, `aksiPlay`). (P2) renderer = plugin (`teks`, `vn`, `rpg`, `3d`) per cerita/passage; `vPlay0` jadi `renderer/teks.js`. (P3) modul kode first-class dan berhirarki (`global/`, `lokal/`, `bersama/`, `modul.json` + `kode.js`, import dengan deteksi hilang/siklik) menggantikan `mode:'tiap'/'biasa'/'bersama'`. (P4) state bersarang (maks kedalaman ±6) + event bus + tick global + seed RNG; `mesin.js` diperluas, bukan diganti, wajib disertai tes. (P5) cerita sebagai graf: `passage.keluar` (`ke`, `syarat`, `efek`, `label`, `bobot`), `masuk` dihitung otomatis untuk deteksi dead-end/unreachable.

**Roadmap:**

| # | Tahap | Isi |
|---|---|---|
| 1 | Editor Kode lanjutan | cari-ganti, autocomplete DSL, panel validasi, pohon modul (dasar sudah ada di `ide-kode.js`) |
| 2 | Peta graf | analisis dead-end/unreachable, editor graf, edge per passage |
| 3 | Renderer | kontrak renderer, `teks.js`, `vn.js`, audio, typewriter, renderer per passage |
| 4 | Aset | audio/video/sprite/portrait; ekspor membawa audio + renderer |
| 5 | F-1 Skema v3 | `skema.js` + `migrasi.js` |
| 6 | F-2 Mesin v3 | state bersarang, event bus, tick global, seed RNG, modul import/ekspor |
| 7 | F-3 NPC & ekonomi | generator NPC deterministik, item/harga/stok |
| 8 | F-4 Git | `ekspor-git.js`, `github.js`, branch + PR |
| 9 | Renderer lanjutan | `rpg.js`, `3d.js`, `transisi.js` |

Urutan: 1 → 2 → 3 berurutan; 4 butuh 3; F-1 → F-2 wajib berurutan; F-3 butuh F-2; F-4 independen setelah 4. Selama tahap UI, skema v2 (`choices`, `files` datar) tidak diubah.

**Keputusan terbuka (jangan mulai tahap pemicunya sebelum dijawab):** renderer pertama (rekomendasi: VN); mesin (rekomendasi: perluas `mesin.js` bertahap); NPC (rekomendasi: hibrida, 5–10 manual + 50–100 generate, 10–20 aktif); GitHub (rekomendasi: branch + PR). Kontrak kemampuan usulan: 3 babak, ±200 passage, 5 ending, musik per babak + ±20 SFX, efek typewriter/fade/shake, 5 slot save, ±10 item ekonomi, 5 NPC relationship.

**Saran perbaikan kecil:** `console.warn` untuk aksi tak dikenal di `aksi.js`; pisahkan auto-layout `drawMap` ke `pastikanPosisi(s)`; `edgesHTML` terima `sel` sebagai parameter; `@media(pointer:coarse)` global di CSS sebaiknya dibatasi; buang penanda tahap lama di komentar (`grep -rnE "\[(T3|FIX TOTAL|Tahap|Langkah)" editor player`); pertahankan konfirmasi JS (`window.jsOk`) + remap ID saat impor cerita (`aksi-cerita.js`).
