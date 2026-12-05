# PETA.md — Editor Cerita Interaktif (peta konteks untuk AI)

Dokumen ini menggambarkan **kondisi kode SAAT INI**: struktur, urutan muat, aturan, dan "mau ubah apa → buka apa". Hanya itu. Arah pengembangan, saran, riwayat, dan cara uji ada di dokumen terpisah (lihat tabel di bawah). Jangan mencampur rencana masa depan ke sini; perbarui PETA.md hanya saat struktur kode benar-benar berubah.

Situs statis murni: tanpa bundler, tanpa build. Deploy ke Vercel = unggah folder ini apa adanya.

Kirim ke AI cukup PETA.md + berkas yang relevan (lihat tabel "Mau ubah apa" di bagian 3). Jangan kirim `editor/demo.js`, `player/mesin.js`, `player/dsl.js`, dan `editor/css/*` kecuali memang itu yang diubah.

## Dokumen pendamping (independen, baca hanya bila relevan)

Semua berkas di bawah berada satu folder dengan PETA.md, yaitu `struktur-projek/`.

| Berkas | Isi | Kapan dibaca AI |
|---|---|---|
| `TAHAP-UI.md` | Urutan kerja yang berlaku: UI-1 s/d UI-4 (Kode, Peta graf, Renderer, Aset), lalu fondasi F-1 s/d F-4; larangan; catatan verifikasi | Sebelum memulai tahap pengembangan apa pun |
| `TUJUAN.md` | Peta tujuan: platform game naratif-RPG yang dituju, prinsip arsitektur, struktur target, model data, pemetaan roadmap | Saat mengerjakan fitur baru atau menata ulang struktur |
| `KEPUTUSAN.md` | Keputusan terbuka yang menunggu jawaban pemilik proyek + "kontrak kemampuan" game | Sebelum menulis kode untuk tahap roadmap |
| `SARAN.md` | Daftar perbaikan/bug kecil pada kode sekarang (belum dikerjakan) | Saat diminta merapikan atau memperbaiki bug |
| `UJI-DEPLOY.md` | Checklist deploy, cara tes ekspor, cara menjalankan | Sebelum deploy atau setelah mengubah ekspor |
| `RIWAYAT.md` | Catatan perubahan struktur yang sudah terjadi | Hanya untuk memahami "kenapa berkas ini terpecah begini" |

Aturan untuk AI: kalau tugas hanya memperbaiki sesuatu di kode sekarang, PETA.md + berkas terkait sudah cukup. Jangan menerapkan isi `TAHAP-UI.md` atau `TUJUAN.md` kecuali pemilik proyek meminta tahap tertentu.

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

## 1. Struktur folder

```
index.html              shell: <main>, <nav>, <dialog>, urutan <script> & <link>
demo-ekspor.html        contoh hasil ekspor HTML mandiri (referensi)

berkas/                 berkas pendukung proyek (bukan bagian aplikasi)
  README.md             ringkasan proyek
  LICENSE               lisensi MIT
  uji-gambar-latar.mjs  skrip uji Playwright untuk fitur gambar latar
  uji-filter.mjs        skrip uji Playwright sistem filter (A: halaman stub, B: aplikasi asli 360×740)
  uji-filter.html       halaman stub untuk bagian A (memuat filter-menu.js asli)

struktur-projek/        dokumen peta & perencanaan untuk AI/manusia (bukan bagian aplikasi)
  PETA.md               dokumen ini (peta konteks AI, kondisi sekarang)
  TAHAP-UI.md           urutan kerja berlaku (UI dulu, fondasi belakangan)
  TUJUAN.md             peta tujuan pengembangan (target, prinsip, struktur target)
  KEPUTUSAN.md          keputusan terbuka + kontrak kemampuan game
  SARAN.md              saran perbaikan kode sekarang (belum dikerjakan)
  UJI-DEPLOY.md         checklist deploy, cara tes ekspor, cara menjalankan
  RIWAYAT.md            riwayat perubahan struktur

player/                 SEMUA berkas di sini ikut ke HTML ekspor, kecuali player.html
  mesin.js              mesin cerita (inti, ekspresi/syarat/efek, pemeriksa, tema, modul teks-dasar)
  dsl.js                penerjemah DSL: parser, bangun(), mulaiMain(); deklarasi eng & kaitScene
  player.js             pemain (Play): pembantu bersama, sanitizeHTML, latarGambar, vPlay, jalankanJs,
                        pustaka/komposisi/migrasi, aksiPlay, putarCeritaDariEditor (jembatan editor→player)
  player.css            gaya Play (termasuk .bgi, .stage.gb, @keyframes fin)
  player.html           HOST IFRAME player (dipakai tab Main), TIDAK ikut ekspor: muat mesin/dsl/player
                        + jembatan klik data-a → aksiPlay → render, dan postMessage LOAD_STORY
                        → putarCeritaDariEditor

editor/                 hanya editor, TIDAK ikut ekspor
  demo.js               cerita contoh (JSON string besar, jarang diubah)
  penyimpanan.js        IndexedDB "cerita-aset" (cerita + aset), migrasi dari localStorage,
                        persistensi (pastikanPersist/cekPersist), save(), persistensi UI (bacaUI/simpanUI/muatUI)
  supabase.js           auth + cloud sync (OAuth GitHub/Google, email, signInAnonymously, save/load/hapus)
  aset.js               lapisan data aset: manifest, resolveAset (online→cache→IndexedDB→placeholder),
                        urlAset/genAset/sceneAset/revokeAset, kaitScene, applyAset, unduhAset,
                        validasiAset (validator codec magic bytes), tambahAset/hapusAset
  aset-ui.js            UI aset: dialog Aset (asetDlg/asetRender/segarkanAdd/asetTambah) +
                        gambar latar bagian (pgbVal, pasangGambar, pgbRender, pgbDaftar)
  ekspor.js             ekspor HTML/JSON: inlineSiap/denganInline (data URI gambar), BERKAS_PLAYER,
                        bacaBerkas/sumberPlayer/pilihSumber, enxuti, bangunGame, unduh, fallback
  dialog/               semua dialog editor (dulu satu berkas editor/dialog.js, sudah dihapus).
                        Hanya deklarasi function (kecuali const KA), urutan antar-berkas tidak kritis.
    pilihan-opsi.js     pembantu <option>: cOpts, chapterParentOpts, tOpts, jalur, fOpts
    sambung.js          sambungan otomatis antar bagian dalam bab: link, joinChain, chain
    filter-menu.js      SISTEM FILTER TERPADU (mesin + tampilan). Mesin: turunanFolder, filterKosong/Ada/Aktif/Bersih,
                        cocokFilter(state,dimensi,item) (murni), ingatan filterBaca/filterTulis/filterIngatAktif.
                        Tampilan: filterMenu(host,{dimensi,awal,kunci,onUbah,ringkasan}) → {get,set,tutup,hitungan,cocok}:
                        tombol Filter + chip + popover DUA tingkat (dimensi → nilai). Jenis dimensi: satu (radio),
                        banyak (kotak centang, ATAU), pohon (folder/bab, dibuka di tempat). Antar-dimensi = DAN.
                        Dimensi baru (Warna/Tag/Status node) cukup menambah definisi dimensi. CSS: css/filter.css.
    pemilih-bagian.js   pemilihBagian (cari + Filter + daftar): dimensi Status (Semua/★ Favorit/Terakhir dibuka) + Bab (pohon);
                        kunci ingatan 'pilih-bagian' (dibagi Pilihan cerita & Ubah skrip)
    dialog-pilihan.js   rc (dialog pilihan cerita), grab (baca isian ke tmp)
    dialog-skrip.js     KA (atribut textarea kode), sDlg (dialog skrip), setupSambung (cari bagian + filter bab)
    dialog-bagian.js    pDlg (dialog bagian + gambar latar #pgb + skrip tersambung dengan cari skrip + Filter:
                        Status Semua/Tercentang/Belum dicentang/★ Favorit + Folder pohon; kunci ingatan 'skrip-bagian',
                        hanya Semua/★ Favorit yang diingat), one() (dialog satu input).
                        Sambungan otomatis (nama skrip = judul bagian) bisa dimatikan per bagian: p.noAuto
                        (daftar id skrip; dibaca player.js, ditulis pDlg, dibersihkan sDlg saat disambung manual).
    dialog-luar.js      Preferensi: prefBaca/prefTulis (localStorage 'editor.pref.*'), prefDlg, simpanDlg,
                        tanyaKeluarDlg, penangan ketuk di luar pop-up (tanya / langsung simpan / abaikan).
                        Juga preferensi 'ingatFilter' (ya|tidak; select #pf2 di prefDlg).
                        Hanya editor. Butuh D/onSave (player.js), save, render. Dimuat sebelum mulai.js.

  tampilan/
    menu.js             MENU topbar: MENU_DAFTAR (File/Editor/Format/Setting), menuItems, menuDlg,
                        loginInfo/loginBtnHTML. Login: desktop = ribbon, mobile = menu Setting.
                        Dimuat sebelum topbar.js. Hanya editor (tidak masuk BERKAS_PLAYER).
                        Menu Setting punya tombol ⚙ Preferensi (id mpref, TANPA data-a; memanggil prefDlg).
    tampilan.js         INTI state UI (diPustaka, docView, splitMode, sidebarBuka, panduanAktif,
                        edPath, laci, sel, hist, tmp, cur, editMode, more, recentCache),
                        render() (Pustaka / Main split / Peta / Kode),
                        split resizer, live update editor→play (postMessage debounce 500 ms),
                        recentLoad/recentSave/recentClean/recentPush
    kartu.js            komponen kartu: pCard (kartu bagian, tombol ★ data-a="fav"), folderCard(s,c,n?) (kartu bab; n = jumlah tersaring)
    editor-crumb.js     chapterPath (jalur bab) + edBreadcrumb
    editor-sidebar.js   sidebarHTML (pohon bab di sidebar Editor; ikut tersaring oleh bar Editor)
    editor-isi.js       edRoot (isi "Semua bab") + edInside (isi dalam satu bab), edPs/edAdaIsi (penyaringan bagian/bab)
    editor-utama.js     vEd — perakit: sidebar + breadcrumb + bar cari/Filter + isi (hanya boleh SATU vEd).
                        Juga state & fungsi bar Editor: edFilter, edFm, ED_DIMENSI, edAktif, edCocok, edDaftar,
                        edSegarkan (gambar ulang isi + sidebar di tempat), edBarPasang (dipanggil render())
    pustaka.js          vLib (daftar cerita / Pustaka)
    kode.js             vKode — tab Kode (daftar skrip/folder, status sambungan, tombol Panduan/Aset)
    panduan.js          vGuide — Panduan menulis skrip (4 tingkat + lanjutan + JS + Otomatis)
    topbar.js           ribbonHTML() — topbar desktop (rb-d) & mobile (rb-m), logo mask, menu,
                        view switcher Main/Peta/Kode, indikator login, tombol Peta (fit/reset/cari/mnp/ncs)
    cari-cloud.js       dialogCari (riwayat), loginDlg, emailLoginDlg, cloudDlg, cloudListDlg

  peta/
    peta.js             inti Peta: state (view, drag, conn, pend, lastTap, pinch, mapPath,
                        selectMode, selectIds, hapusLanjut, viewPerLevel), vMap, containersAt,
                        containerOf, petaCrumb, masukFolder, findFreeSpot, clipBox, edgesHTML,
                        applyView, drawMap (#mtb kini hanya berisi tombol Ubah untuk bagian terpilih; Fit/Reset/Cari/+Bagian/+Sub-bab ada di topbar.js)
    peta-interaksi.js   zoom, pointerdown/move/up (seleksi kotak, drag node, klik ganda → pDlg),
                        wheel, pinch (touchstart/move/end/cancel), popstate (Back browser)
    peta-sambung.js     sambung bagian: sambungKe, bagianPertamaFolder, garisSementara/akhiriTarik (tarik garis),
                        lembar bawah HP (lembarMenuBagian, lembarSambung). Hanya a.choices.push, skema tidak berubah.
    peta-alat.js        vDbg (panel debug), hapusTerpilih (konfirmasi 2 tahap), resetView, fitView,
                        teleportKe (pindah scene + recentPush('s',…); berhenti bila bagian sudah dihapus)

  aset/
    logo-divonel.png    logo buku terbuka "Divonel", dipakai topbar.js (LOGO_SRC) via mask-image

  css/                  gaya editor (urutan <link> di index.html = urutan cascade)
    editor.css          DASAR lintas fitur: --nav-h, .card.on, .cnt, .sec, form (input/textarea/select/label),
                        .dots, .kd, details/summary, .ck, .chip, .ln, .footer-license, padding body
    editor-nav.css      dasar <nav> (display/gap/border; sisanya ditimpa topbar.css) + penukar legacy
                        .nav-desktop/.nav-mobile/.nav-mobile-only
    editor-peta-node.css  kotak Peta & node SVG (.mapw, #msv, .nd*)
    editor-kode.css     daftar skrip/folder tab Kode (.fr, .dt, .fd, .tr, .fa)
    editor-split.css    layout Split View (.split-*, .mode-editor/play/split)
    editor-sidebar-lipat.css  lipat/buka sidebar desktop (.ed-hamb, .sidebar-closed)
    topbar.css          topbar DESKTOP (≥768px) — .rb-d, --rb-h:100px
    topbar-mobile.css   topbar MOBILE (<768px) — .rb-m, rb-m1/rb-m2/rb-m-play
    editor-sidebar.css  sidebar Editor (.ed-wrap/.ed-side/.sb-*/.ed-main/.crumb/.folder-card),
                        mode mobile drawer & desktop fixed
    editor-peta.css     Peta fullscreen (app-map), breadcrumb, seleksi, ramah jari, hasil cari (.cres)
    editor-akhir.css    map-lock (touch-action), .cres-head, #app.edit-mode [data-edit]
    filter.css          sistem filter (kelas fm-*: tombol, chip, popover, pohon), .ed-fbar (bar Editor), .ed-fav (★ kartu).
                        Dimuat SETELAH editor-akhir.css. Tidak memakai .cres/.cres-item.

  aksi/                 dispatcher & modul aksi (SATU pengendali klik)
    aksi.js             dispatcher: aksiPlay dulu → aksiNav, aksiPeta, aksiBagian, aksiSkrip,
                        aksiCerita, aksiAkun → fallback save()+render(). Juga change untuk #ff.
    aksi-nav.js         view, viewmenu, pustaka, guide-toggle, edtoggle, splitmode, menu, guide,
                        undo/redo, open, edpath, laci (desktop: sidebarBuka; mobile: laci+.open)
    aksi-peta.js        mapnav, selmode, selall, seldel, passtep, fit, resetview, cari, teleport,
                        nc, ncs (findFreeSpot), rc (chapterParentOpts), dc, mz, mconn, mlay
    aksi-bagian.js      np, mnp (findFreeSpot dari tengah viewport), ep, st, chn, dp, fav (★ kartu: toggle p.fav),
                        ch (dialog pilihan + validasi), addc, rmc, ds, cpg, sel, dbg,
                        pgb/pgp/pgx (gambar latar)
    aksi-skrip.js       nf, rf, df, ns, es, mks, dfl, awal (parseAwal), aset, aadd, adel
    aksi-cerita.js      news, dels, exp (dialog ekspor), dlh/dl j, more, demo, clip, cp,
                        fbh/fbj, fbo, pilihsumber, imp (konfirmasi JS + remap ID)
    aksi-akun.js        login, login-refresh, cloud, auth-* (github/google/in-view/out/do-in/upgrade),
                        cloud-save, cloud-list, cloud-load-item, cloud-del-item
    aksi-tambahan.js    tutup laci (klik luar), _syncLokalKeCloud, autosave in-place (_editTimer,
                        _simpanKeDB, _rebuildScene), listener input/blur untuk [data-edit]
    mulai.js            startup: inisialisasi() → migrasi → muatUI() → save() → render() →
                        toast mode terbatas → auto sync cloud (setTimeout 2000, non-anonymous).
                        DIMUAT TERAKHIR.

lab/
  rpg-dasar.js          modul contoh RPG bergiliran (Mesin.rpgDasar). TIDAK dimuat; cara mengaktifkan:
                        tambahkan <script src="lab/rpg-dasar.js"></script> tepat setelah player/mesin.js
```

---

## 2. Urutan `<script>` dan `<link>` (KRITIS)

Urutan `<script>` di index.html — satu lingkup global, urutan = urutan muat:

```
[CDN]  https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2
player/mesin.js
player/dsl.js          ← mendeklarasikan `eng` & `kaitScene`
player/player.js       ← memakai eng/kaitScene, mendefinisikan vPlay, latarGambar, aksiPlay
editor/demo.js
editor/penyimpanan.js  ← idb, save, inisialisasi, muatUI
editor/supabase.js     ← sb, sbUser
editor/aset.js         ← mengisi kaitScene, urlAset, resolveAset
editor/aset-ui.js
editor/ekspor.js
editor/tampilan/menu.js       ← MENU_DAFTAR, menuDlg, loginBtnHTML (WAJIB sebelum topbar.js)
editor/tampilan/topbar.js     ← ribbonHTML()
editor/tampilan/tampilan.js   ← render(), state UI
editor/tampilan/kartu.js          ← pCard, folderCard
editor/tampilan/editor-crumb.js   ← chapterPath, edBreadcrumb
editor/tampilan/editor-sidebar.js ← sidebarHTML
editor/tampilan/editor-isi.js     ← edRoot, edInside (memakai kartu.js saat dipanggil)
editor/tampilan/editor-utama.js   ← vEd (merakit empat berkas di atas)
editor/tampilan/pustaka.js        ← vLib
editor/tampilan/kode.js           ← vKode
editor/tampilan/panduan.js        ← vGuide
editor/peta/peta.js
editor/peta/peta-interaksi.js
editor/peta/peta-alat.js
editor/peta/peta-sambung.js   ← dipanggil peta-interaksi.js saat berjalan (urutan tidak kritis)
editor/tampilan/cari-cloud.js
editor/dialog/pilihan-opsi.js ← cOpts, chapterParentOpts, tOpts, jalur, fOpts
editor/dialog/sambung.js      ← link, joinChain, chain
editor/dialog/dialog-pilihan.js ← rc, grab
editor/dialog/dialog-skrip.js ← KA, sDlg, setupSambung
editor/dialog/dialog-bagian.js ← pDlg, one
editor/aksi/aksi-akun.js
editor/aksi/aksi-bagian.js
editor/aksi/aksi-cerita.js
editor/aksi/aksi-nav.js
editor/aksi/aksi-peta.js
editor/aksi/aksi-skrip.js
editor/aksi/aksi.js           ← dispatcher (butuh semua aksi-*.js di atas)
editor/aksi/aksi-tambahan.js  ← _syncLokalKeCloud, listener global
editor/dialog/dialog-luar.js ← prefDlg, ketuk di luar pop-up (sebelum mulai.js; butuh D/onSave/save/render)
editor/aksi/mulai.js          ← DIMUAT TERAKHIR (memanggil inisialisasi())
```

Urutan `<link>` di index.html (cascade CSS):

```
https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700
player/player.css
editor/css/editor.css              ← dasar (WAJIB pertama; mendefinisikan --nav-h)
editor/css/editor-nav.css
editor/css/editor-peta-node.css    ← sebelum editor-peta.css
editor/css/editor-kode.css
editor/css/editor-split.css
editor/css/editor-sidebar-lipat.css ← sebelum editor-sidebar.css
editor/css/topbar.css
editor/css/topbar-mobile.css
editor/css/editor-sidebar.css
editor/css/editor-peta.css
editor/css/editor-akhir.css
editor/css/filter.css              ← setelah editor-akhir.css
```

Aturan urutan:

- Enam berkas `editor*.css` hasil pecahan `editor.css` menggantikan satu `<link>` lama di posisi yang sama, jadi urutan relatif terhadap `topbar*.css`, `editor-sidebar.css`, `editor-peta.css`, `editor-akhir.css` tidak berubah. Jangan memindahkan `editor-sidebar-lipat.css` ke setelah `editor-sidebar.css` dan `editor-peta-node.css` ke setelah `editor-peta.css`.
- `player/` tidak boleh memakai apa pun dari `editor/`. Dua sambungan sengaja: `kaitScene` (kosong di ekspor, diisi `editor/aset.js`) dan `save` (kosong di `player.js`, diisi `editor/penyimpanan.js`).
- `player/dsl.js` mendeklarasikan `let eng=null, kaitScene=null` — dipakai lintas `player/player.js` dan `editor/aset.js`. Jangan deklarasikan ulang.
- `aksi.js` harus dimuat setelah semua `aksi-*.js` (memanggilnya lewat array). `aksi-tambahan.js` harus sebelum `mulai.js` (mendefinisikan `_syncLokalKeCloud` yang dipanggil `mulai.js`).
- `ribbonHTML()` didefinisikan di `editor/tampilan/topbar.js`; `tampilan.js` hanya memanggilnya.
- Enam berkas pecahan `tampilan-editor.js` hanya berisi deklarasi `function` yang dipanggil saat `render()` berjalan, jadi urutan antar-mereka tidak kritis; tetapi semuanya harus dimuat setelah `tampilan.js` dan sebelum `mulai.js`. Urutan di atas dipilih agar pemanggil (`vEd`) berada setelah yang dipanggil.
- `menu.js` harus dimuat sebelum `topbar.js` (topbar memakai `MENU_DAFTAR` dan `loginBtnHTML`). `menuDlg` hanya boleh didefinisikan di `menu.js`; aksi `menu` di `aksi-nav.js` memanggilnya.
- Lima berkas `editor/dialog/dialog-*.js` + `pilihan-opsi.js` + `sambung.js` hanya berisi deklarasi `function` (satu-satunya `const` tingkat atas: `KA` di `dialog-skrip.js`), jadi urutan antar-mereka tidak kritis; semuanya dimuat setelah `cari-cloud.js` dan sebelum `aksi-akun.js`. `dialog-luar.js` terpisah: harus setelah `aksi-tambahan.js` dan sebelum `mulai.js`.
- `kode.js` (vKode) dan `panduan.js` (vGuide) dipanggil `render()`, jadi cukup dimuat setelah `tampilan.js` dan sebelum `mulai.js`.

---

## 3. Mau ubah apa → buka apa

| Mau ubah | Berkas |
|---|---|
| Aturan, syarat, efek, pemeriksaan, tema, modul teks-dasar | `player/mesin.js` (hati-hati) |
| Sintaks DSL / parser / bangun() / mulaiMain() | `player/dsl.js` (hati-hati) |
| Tampilan pemain, slot simpan, gambar latar di Play (latarGambar, kaitScene) | `player/player.js` + `player/player.css` |
| Shell player iframe (host tab Main), jembatan postMessage LOAD_STORY | `player/player.html` |
| Kerangka halaman editor: render(), split view, live update editor→play, split resizer, state UI | `editor/tampilan/tampilan.js` |
| Topbar (desktop & mobile): logo, view switcher, tombol Peta, posisi tombol login | `editor/tampilan/topbar.js` + `editor/css/topbar.css` + `editor/css/topbar-mobile.css` |
| Isi menu File/Editor/Format/Setting, dialog menu, teks tombol login | `editor/tampilan/menu.js` (MENU_DAFTAR, menuItems, menuDlg, loginBtnHTML) |
| Pustaka (daftar cerita, buat/impor/demo/cloud, ekspor) | `editor/tampilan/pustaka.js` (vLib) |
| Kartu bagian / kartu bab (tampilan kartu di Editor) | `editor/tampilan/kartu.js` (pCard, folderCard) |
| Sidebar Editor (pohon bab) | `editor/tampilan/editor-sidebar.js` (sidebarHTML) + `editor/css/editor-sidebar.css` |
| Breadcrumb Editor, jalur bab | `editor/tampilan/editor-crumb.js` (edBreadcrumb, chapterPath) |
| Isi Editor: daftar bab/bagian di root dan di dalam bab | `editor/tampilan/editor-isi.js` (edRoot, edInside) |
| Susunan umum Editor (sidebar + crumb + isi) | `editor/tampilan/editor-utama.js` (vEd) |
| Peta — tampilan (node/folder, garis, breadcrumb, findFreeSpot, clipBox, containersAt, containerOf) | `editor/peta/peta.js` (vMap, drawMap, edgesHTML, petaCrumb, masukFolder) + `editor/css/editor-peta.css` |
| Peta — interaksi (drag, zoom, wheel, pinch, kotak seleksi, tombol Back, klik ganda → pDlg) | `editor/peta/peta-interaksi.js` |
| Peta — sambung bagian (tarik garis, sambung ke folder, lembar "Sambungkan ke…" di HP) | `editor/peta/peta-sambung.js` (+ pointerdown/move/up di `peta-interaksi.js`; gaya `.lembar*`, `.nd.tujuan` di `editor-peta.css`) |
| Peta — alat (Fit, Reset, Teleport, hapus terpilih 2 tahap) dan panel debug | `editor/peta/peta-alat.js` |
| Cari bagian, dialog login dan cloud | `editor/tampilan/cari-cloud.js` (dialogCari, loginDlg, emailLoginDlg, cloudDlg, cloudListDlg) |
| Dialog bagian (pDlg) + gambar latar bagian (#pgb), one() | `editor/dialog/dialog-bagian.js` (+ `editor/aset-ui.js` untuk pgbRender) |
| Sistem filter (dimensi, chip, popover, ingatan) / menambah dimensi baru | `editor/dialog/filter-menu.js` + `editor/css/filter.css` |
| Pemilih bagian (Pilihan cerita, Ubah skrip) | `editor/dialog/pemilih-bagian.js` |
| Bar cari + Filter Editor, penyaringan kartu & sidebar | `editor/tampilan/editor-utama.js` (+ `editor-isi.js`, `editor-sidebar.js`) |
| ★ favorit di kartu bagian | `editor/tampilan/kartu.js` (pCard) + `editor/aksi/aksi-bagian.js` (case `fav`) |
| Dialog skrip (sDlg, setupSambung) | `editor/dialog/dialog-skrip.js` |
| Dialog pilihan cerita (rc, grab) | `editor/dialog/dialog-pilihan.js` |
| Isi dropdown bab/induk bab/tujuan/folder (cOpts, chapterParentOpts, tOpts, fOpts, jalur) | `editor/dialog/pilihan-opsi.js` |
| Sambungan otomatis antar bagian dalam satu bab (link, joinChain, chain) | `editor/dialog/sambung.js` |
| Dialog Ubah bab | `editor/aksi/aksi-peta.js` (case `rc`, memakai chapterParentOpts) |
| Tab Kode (daftar skrip/folder, status sambungan, tombol Aset) | `editor/tampilan/kode.js` (vKode) + `editor/css/editor-kode.css` |
| Panduan (4 tingkat + lanjutan + JS + Otomatis) | `editor/tampilan/panduan.js` (vGuide) |
| Sambungan skrip ke bagian (otomatis nama sama, centang manual, `noAuto`) | `player/player.js` (terhubung) + `editor/dialog/dialog-bagian.js` (pDlg) + `editor/dialog/dialog-skrip.js` (sDlg, setupSambung) |
| Preferensi (menu Setting): ketuk di luar pop-up, Ingat filter | `editor/dialog/dialog-luar.js` + `editor/tampilan/menu.js` |
| Dispatcher klik (urutan modul aksi, kontrak nilai kembali) | `editor/aksi/aksi.js` + `editor/aksi/aksi-*.js` |
| Autosave in-place, tutup laci, sync lokal→cloud | `editor/aksi/aksi-tambahan.js` |
| Startup aplikasi (inisialisasi(), muatUI(), auto sync cloud) | `editor/aksi/mulai.js` |
| Login & cloud sync (OAuth, email, anonymous, save/load/hapus, _syncLokalKeCloud) | `editor/supabase.js` + `editor/tampilan/cari-cloud.js` (dialog) + `editor/aksi/aksi-akun.js` (case) + `editor/aksi/aksi-tambahan.js` |
| Impor, validasi, resolver aset, validator codec | `editor/aset.js` |
| Dialog Aset, pilih gambar, pgbRender/pgbDaftar | `editor/aset-ui.js` |
| Simpan ke IndexedDB, migrasi cerita, persistensi UI | `editor/penyimpanan.js` |
| Ekspor / unduh (.html, .json), fallback, inline data URI gambar | `editor/ekspor.js` |
| Riwayat passage (recentPush, recentCache, 12 terakhir) | `editor/tampilan/tampilan.js` (bagian atas) |
| CSS dasar (form, kartu aktif, details, chip, footer, `--nav-h`) | `editor/css/editor.css` |
| CSS `<nav>` atas / penukar desktop-mobile | `editor/css/editor-nav.css` |
| CSS Split View (Editor \| Play, resizer, mode) | `editor/css/editor-split.css` |
| CSS sidebar: gaya utama / lipat desktop | `editor-sidebar.css` / `editor-sidebar-lipat.css` |
| CSS Peta: node SVG / fullscreen, seleksi, cari | `editor-peta-node.css` / `editor-peta.css` |
| CSS tab Kode (daftar skrip) | `editor/css/editor-kode.css` |
| CSS map-lock, `.cres-head` | `editor/css/editor-akhir.css` |
| CSS topbar | `topbar.css` (desktop) / `topbar-mobile.css` (mobile) |

---

## 4. Aturan

1. **Satu lingkup global.** Tidak ada modul; urutan `<script>` menentukan. Dua berkas tidak boleh mendeklarasikan nama tingkat atas yang sama (`const`/`let` sama = galat; `function` sama = yang terakhir diam-diam menang). Contoh: `vEd` hanya boleh ada satu (ada di `editor/tampilan/editor-utama.js`).
2. **`player/` tidak boleh memakai apa pun dari `editor/`.** Game hasil ekspor tidak punya editor. Dua sambungan sengaja: `kaitScene` dan `save` (lihat bagian 2).
3. **Menambah berkas player baru = 3 tempat:** buat di `player/`, tambah `<script>` di index.html, tambah ke `BERKAS_PLAYER` di `editor/ekspor.js` (`{css:['player/player.css'], js:['player/mesin.js','player/dsl.js','player/player.js']}`). Lupa yang ketiga → game ekspor tidak membawa berkasnya. `player.html` sengaja TIDAK masuk `BERKAS_PLAYER`.
4. **Format ekspor JSON dibekukan** (path aset saja, tanpa data gambar). Ekspor HTML menyisipkan gambar latar yang dipakai sebagai data URI lewat `inlineSiap`/`denganInline` (hanya untuk .html; .json dan `bangunGame` tidak berubah).
5. **State UI global lintas berkas (jangan deklarasikan ulang):**
   - `tampilan.js`: diPustaka, docView, splitMode, sidebarBuka, panduanAktif, editMode, edPath, laci, sel, hist, tmp, cur, more, recentCache.
   - `editor-utama.js`: edFilter (`{_sid,cari,st}`, state bar cari/Filter Editor), edFm (instans filterMenu bar Editor), ED_DIMENSI.
   - `filter-menu.js`: tanpa state global (hanya fungsi + `_fmIngat`, `_fmKunci`).
   - `peta.js`: view, drag, conn, pend, lastTap, pinch, mapPath, selectMode, selectIds, hapusLanjut, viewPerLevel.
   - `aksi-tambahan.js`: _editTimer.
   - `aset-ui.js`: pgbVal.
   - `aset.js`: urlAset, genAset, sceneAset, inlineJanji, inlineCache, sumberManual, janjiSumber.
   - `penyimpanan.js`: idb, modeTerbatas, statusPersist, alasanPersist, persistSesi.
   - `dsl.js`: eng, kaitScene.
   - `player.js`: db, onSave, askFn, save (fungsi, diisi editor).
6. **Pola modul aksi.** Setiap `aksi-*.js` mengekspor satu fungsi (aksiNav, aksiPeta, aksiBagian, aksiSkrip, aksiCerita, aksiAkun) dengan kontrak nilai kembali:
   - `undefined` = bukan aksi modul ini (lanjut ke modul berikutnya).
   - `true` = save() + render().
   - `false` = selesai tanpa render.
   - `'stop'` = selesai, render ditangani sendiri.
   - `'render'` = render saja (tanpa save).

   `aksi.js` adalah dispatcher tunggal yang mencoba `aksiPlay` dulu, lalu modul-modul di atas.

---

## 5. Alur tab & tampilan (state UI)

Yang **dipersistkan** lewat `simpanUI()`/`muatUI()` (di `penyimpanan.js`): `diPustaka` (KM.ui.diPustaka), `docView`, `edPath`. State lain di bawah ini tidak tercantum sebagai dipersistkan; kalau perlu memastikan (mis. `splitMode`), baca `simpanUI()`.

- `diPustaka`: true (Pustaka) / false (dalam cerita). Dipersistkan.
- `docView`: `'main'` (Main split: Editor + iframe Play), `'map'` (Peta), `'kd'` (Kode). Dipersistkan.
- `splitMode`: `'editor'` (hanya Editor), `'split'` (Editor + Play), `'play'` (hanya Play). Hanya berlaku di `docView==='main'`.
- `sidebarBuka`: toggle sidebar di desktop (`.sidebar-closed`). Di mobile pakai `laci`.
- `laci`: drawer sidebar di mobile (`.ed-side.open` + `.ed-scrim`).
- `panduanAktif`: tampilkan `vGuide()` di `docView==='kd'`.
- `edPath`: ID bab yang sedang dibuka di sidebar Editor (null = "Semua bab"). Dipersistkan.
- `mapPath`: ID bab yang sedang dibuka di Peta (null = root). Dipakai containersAt/masukFolder/popstate.
- `sel`: ID node (bagian) yang dipilih di Peta (untuk sambung/hapus/ubah). Juga dipakai `edgesHTML` untuk highlight (jadi `edgesHTML` tidak murni).
- `selectMode` + `selectIds`: mode seleksi massal di Peta (kotak seleksi, selall, seldel, hapusLanjut).
- `view`: `{x,y,k}` transform Peta. Per-level disimpan di `viewPerLevel`.
- `pend`: posisi node baru dari Peta saat `mnp` (dipakai pDlg).
- `pgbVal`: ID aset gambar latar yang sedang dipilih di pDlg (state di aset-ui.js, dipakai dialog-bagian.js).
- `urlAset`: Set URL blob aktif. `genAset`/`sceneAset`: generasi & scene terakhir (untuk revoke aman).
- `recentCache`: `{_sid, interacted:[], searched:[]}` — riwayat per cerita di localStorage (`cerita.recent.<storyId>`), maks 12, tampil 4+4 di dialogCari.
- `_editTimer`: timer debounce autosave in-place (aksi-tambahan.js).

---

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

### 6.3 Gambar latar (diuji `berkas/uji-gambar-latar.mjs`)

- **Data:** `passage.gambar` = id aset (opsional; bagian lama tanpa field tetap valid).
- **Editor (pDlg):** `<label>Gambar latar</label><div id="pgb"></div>`. `pgbRender()` menampilkan thumbnail + tombol Pilih gambar (`pgb`) / Lepas gambar (`pgx`). `pgbDaftar()` menampilkan daftar thumbnail `[data-a=pgp]`. Pilih → `pgbVal=id`. Simpan pDlg → `p.gambar=pgbVal` atau `delete p.gambar`.
- **Play (editor):** `vPlay(s)` memanggil `kaitScene(eng)` dulu; `latarGambar(s)` mengembalikan `<img class="bgi" data-gambar="…">` tanpa src (karena kaitScene terisi). Setelah render, `pasangGambar()` (di aset-ui.js) memanggil `applyAset(el, s.id, el.dataset.gambar, 'img')` → `resolveAset` (online → cache → IndexedDB → placeholder) → isi `el.src` + `el.dataset.sumber`.
- **Ekspor:** `latarGambar(s)` mengisi src dari `s.aset[id].data` (data URI) bila lolos regex `DATA_GAMBAR`. `inlineSiap(id)` (di ekspor.js) menyalin blob gambar yang dipakai ke `inlineCache`, lalu `denganInline(x)` menyisipkan data ke salinan cerita.
- **Revoke URL:** `kaitScene=e=>{…revokeAset()…}` di aset.js — setiap pindah scene, `genAset++` dan semua URL blob lama dicabut. `pasangGambar()` juga memanggil `revokeAset()` sebelum render ulang (agar re-render di scene sama tidak menumpuk URL).

---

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

## 9. Riwayat passage (recentPush)

Disimpan per cerita di localStorage (`cerita.recent.<storyId>`), maks 12 ID, dua kategori:

- `interacted` (dipanggil pDlg saat buka bagian, case `'ch'` di aksi-bagian.js).
- `searched` (dipanggil `teleportKe` di peta-alat.js).

`dialogCari` menampilkan 4 terakhir dibuka + 4 terakhir dicari (`recentClean` menyaring ID yang sudah tidak ada). `recentLoad`/`recentSave`/`recentClean` ada di tampilan.js.

---

## 10. Catatan teknis singkat

- `aksi.js` + `aksi-tambahan.js` mendaftarkan listener global (urutan pendaftaran listener click dijaga: klik utama dulu, lalu penutup laci). `mulai.js` dimuat terakhir karena memanggil `inisialisasi()`.
- case `'ds'` = tombol Simpan di dialog (memanggil `onSave`, `save()`, `render()`, return `'stop'`); case `'dx'` = Batal/Tutup.
- `more[id]` = toggle "tampilkan semua" di daftar (dipakai beberapa tampilan).
- Modal dialog = `#dlg`; helper `dlg(html, onSave)`, `ask(msg, fn)`, `warn(msg)`, `toast(msg)`, `catat(msg)`.
- (semua di `editor/dialog/`) `pDlg(id, cid)` = dialog bagian; `sDlg(id, fid, nama)` = dialog skrip; `rc(s, pid)` = dialog pilihan; `one(t, v, fn)` = dialog satu input.
- Split view (`docView==='main'`): `render()` menyuntikkan `<iframe src="player/player.html">` + `postMessage({type:'LOAD_STORY',data:s})`. Live update editor→play: listener `input` global (debounce 500 ms) mengirim ulang `LOAD_STORY`. Split resizer: pointerdown/pointermove/pointerup global, min 250 px.
- Toolbar Peta: Fit/Reset/Cari/+Bagian/+Sub-bab ada di `ribbonHTML()` (topbar.js). `drawMap()` mengisi `#mtb` hanya dengan tombol Ubah saat sebuah bagian dipilih (baris disembunyikan bila kosong). Tombol Pilih/zoom/Rapikan/Sambungkan/Hapus sengaja dihapus; aksinya (`selmode`, `mz`, `mlay`, `mconn`, `dp`) masih ada di aksi-peta.js/aksi-bagian.js, hanya tanpa tombol.
- Ketuk di luar pop-up (`dialog-luar.js`): hanya untuk pop-up yang punya tombol `data-a="ds"`; dihitung bila ditekan DAN dilepas di luar kotak `#dlg`. Preferensi di localStorage `editor.pref.luarDialog` = `tanya` (bawaan) | `simpan` | `abaikan`. Tombol "Buang" tidak bisa diingat.
- Data bagian (p) yang terkait skrip: `refs` = id skrip yang disambung manual (centang); `noAuto` = id skrip yang sambungan otomatisnya (nama sama dengan judul) dimatikan. Keduanya opsional, bagian lama tetap valid.
- Listener Peta didaftarkan global: `$('app')` untuk pointerdown/pointermove/pointerup/wheel; `document` untuk touchstart/touchmove/touchend/touchcancel/popstate. Semua memfilter lewat `e.target.closest('#msv')`.
- `edgesHTML` tidak murni (bergantung `sel` untuk highlight). `drawMap` memutasi state (c.x/c.y/p.x/p.y diisi `findFreeSpot` bila null).
- Variabel CSS lintas berkas: `--nav-h` (44 px mobile / 40 px desktop, didefinisikan editor.css, dipakai editor-peta.css); `--rb-h: 100px` (didefinisikan topbar.css, dipakai editor-sidebar.css).
- `.cres`/`.cres-item` (di editor-peta.css) dipakai lintas fitur: dialogCari, cloudListDlg, dan DAFTAR hasil di pemilihBagian. Popover filter TIDAK memakainya (kelas `fm-*` di filter.css).
- **Sistem filter** (`filter-menu.js`): state `{[idDimensi]: nilai}` (satu → string, pohon → null | `'__root'` | id, banyak → array). `item` untuk `cocokFilter` boleh berisi string/array/Set per dimensi (mis. `status:new Set(['fav','rec'])`). Ingatan di localStorage `editor.filter.<idCerita>.<idTuanRumah>` (tuan rumah: `skrip-bagian`, `pilih-bagian`, `sidebar`), hanya dimensi `ingat:true` (atau fungsi), nilai tak valid dibuang saat dimuat; preferensi `editor.pref.ingatFilter` = `ya` (bawaan) | `tidak` (tidak membaca/menulis). Filter hanya memengaruhi tampilan, tidak mengubah data (mis. skrip tersembunyi tetap ikut tersimpan di pDlg). Esc saat popover terbuka hanya menutup popover (listener `keydown` fase capture + `preventDefault`, bukan stopPropagation).
- **Bar Editor**: `vEd` menaruh `#edfbar` + `#edbody`; `render()` memanggil `edBarPasang()` setelah `app.innerHTML` terpasang. Perubahan bar memanggil `edSegarkan()` (isi + sidebar diganti di tempat, iframe Play TIDAK dimuat ulang). Kolom cari/filter memakai atribut `data-tanpa-live` agar listener live-update editor→play di `tampilan.js` mengabaikannya.
- Tombol ★ kartu: `data-a="fav"` (case `fav` di aksi-bagian.js, toggle `p.fav` + `save()` + `edSegarkan()`), diletakkan di kartu tanpa `data-a` induk (Aturan Nomor 0).
- `@media(pointer:coarse)` di editor-sidebar.css menaikkan `button{min-height:44px}` secara global (memengaruhi semua tombol editor).
- `:has()` dipakai di editor-sidebar.css (`#app:has(.ed-side)`) — butuh browser modern.
- **Penanda tahap** di komentar kode (`[T3-FINAL]`, `[T3.5]`, `[FIX TOTAL]`, `[Tahap 5b]`, `[Langkah 3a]`…`[Langkah 3f]`) adalah sisa catatan dari tahap pengembangan sebelumnya. Tidak punya arti fungsional dan aman diabaikan atau dihapus. Untuk menemukannya: `grep -rnE "\[(T3|FIX TOTAL|Tahap|Langkah)" editor player`.
- **Node skrip di Peta** (`peta-sambung.js`): skrip (`s.files`, mode biasa) yang tersambung ke bagian di level Peta yang sedang dibuka tampil sebagai kotak putus-putus berikon `</>`, dengan garis putus-putus abu-abu ke bagian yang memakainya (`kodeDiLevel`, `kodeNodesHTML`, `edgesKodeHTML`, dipanggil `drawMap`/`edgesHTML` di peta.js). Posisinya disimpan opsional di `f.x`/`f.y` (skema lain tidak berubah). Ketuk 2x node skrip → `sDlg`. Tarik garis dari bagian ke node skrip → `sambungKode` (menambah `p.refs`, menghapus `p.noAuto` untuk skrip itu).
- **Toolbar Peta (`#mtb`)**: hanya tombol Ubah untuk yang dipilih (bagian → `ep`, skrip → `es`), melayang di kanan atas peta (CSS akhir `editor-peta.css`) supaya peta tidak bergeser saat memilih. Tombol Pilih/zoom/Rapikan/Sambungkan/Hapus tidak ada lagi di `drawMap` (aksinya masih ada di aksi-peta.js; Hapus bagian lewat dialog Ubah).
- **Sambung di Peta**: ketuk 2x node lalu tahan & geser (jeda <350 ms) = tarik garis ke node/folder lain (`drag.link` di `peta-interaksi.js`). Dilepas di folder → tersambung ke bagian pertama folder itu (★ awal dulu). Ketuk 2x tanpa geser: desktop buka `pDlg`, layar sentuh buka lembar bawah (Ubah isi / Sambungkan ke…). Tombol 🎯 (resetview) dihapus dari topbar; case `resetview` di aksi-peta.js masih ada tanpa tombol. Tombol `mconn` (Sambungkan lalu ketuk tujuan) masih ada di `drawMap`.
