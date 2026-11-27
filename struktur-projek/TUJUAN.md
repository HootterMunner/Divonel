# TUJUAN.md — Peta tujuan pengembangan

Dokumen mandiri. Menjawab satu pertanyaan: **ke mana proyek ini dikembangkan?** Kondisi kode sekarang ada di `PETA.md`. Keputusan yang belum diambil ada di `KEPUTUSAN.md`. Perbaikan kecil di `SARAN.md`.

**Urutan kerja yang berlaku ada di `TAHAP-UI.md`: antarmuka dulu (UI-1 s/d UI-4), fondasi v3 belakangan (F-1 s/d F-4).** Dokumen ini menjelaskan tujuan akhir dan isi fondasi; bagian 7 memetakan tahap lama ke urutan baru.

Status dokumen: **rancangan target, belum diterapkan.** Semua yang tertulis di sini adalah arah, bukan kode yang sudah ada. AI yang mengerjakan proyek tidak boleh menganggap struktur di bawah sudah ada, dan tidak boleh mengerjakan satu tahap pun tanpa diminta pemilik proyek.

---

## 1. Tujuan akhir

Dari **editor cerita bercabang** menjadi **platform game naratif-RPG** yang bisa dibuat pemiliknya tanpa menulis kode sendiri (bergantung pada AI). Kemampuan yang dituju:

1. Kode global reaktif (event/kondisi) yang bisa dipecah-pecah seperti folder di VS Code.
2. Kode lokal per-passage atau per-grup passage; duplikasi kode pintar (mis. passage 1 → passage 25).
3. Kontrol penuh tampilan Play: teks, visual novel, RPG, bahkan 3D, tanpa mengubah mesin.
4. Impor aset lengkap: gambar, sprite, portrait, audio (musik/SFX), video, 3D.
5. Simpan ke GitHub (selain Supabase) agar proyek bisa dipindah-pindah.
6. Cabang cerita sungguhan (graf), bukan hanya pilihan linear.
7. Editor kode sungguhan (cari, warna kode, validasi) di dalam situs.
8. NPC bervariasi, mendalam, dan bisa berkembang; ekonomi, survival, dan relationship.

## 2. Jarak dari kondisi sekarang

| Kebutuhan | Status di kode sekarang | Jurang |
|---|---|---|
| Kode global reaktif | Ada `mode:'tiap'` dan `mode:'bersama'`, tapi satu daftar datar (`files`), tanpa hirarki, tanpa import | Besar |
| Kode lokal / grup passage | Ada `p.refs` (satu passage → banyak skrip), tapi grup bukan entitas | Sedang |
| Duplikasi kode pintar | Bisa lewat `refs`, manual, tanpa pewarisan | Kecil |
| Kontrol tampilan Play | `vPlay0` hard-coded; `stageCss` hanya token tema; `g.tema()` hanya 8 token | Sangat besar |
| Impor aset | `asetDlg` ada (gambar/audio/video), tapi audio belum diputar di player; belum ada sprite/portrait/3D | Besar |
| Simpan ke GitHub | Hanya Supabase | Sedang |
| Cabang sungguhan | Hanya `choices` linear, tanpa graf state | Besar |
| Editor kode | `vKode` hanya daftar skrip | Besar |
| NPC | Tidak ada konsep NPC | Sangat besar |
| Ekonomi, survival, relationship | Tidak ada | Sangat besar |

Kesimpulan: bukan perbaikan struktur, melainkan **lapisan baru di atas mesin yang ada**, penggantian lapisan presentasi (`player/`), dan model data yang lebih kaya. Fondasi yang dipertahankan: `mesin.js` yang data-driven, DSL, aset, ekspor, cloud.

---

## 3. Lima prinsip arsitektur (tidak boleh dilanggar)

**P1. Pisahkan data, logika, presentasi secara kaku.**
```
DATA (cerita, NPC, item, ekonomi) → LOGIKA (mesin, aturan) → PRESENTASI (renderer)
      JSON                              JS murni, deterministik     JS + CSS, bisa diganti
```
Data tidak berisi kode. Logika tidak tahu DOM/CSS. Presentasi tidak tahu aturan game; ia hanya menerima "state + event" lalu menggambar. Pelanggaran sekarang: `player/player.js` mencampur `stageCss`, `vPlay0`, `latarGambar`, dan aturan `aksiPlay`.

**P2. Renderer adalah plugin, bukan bagian mesin.** Mesin memancarkan `emit(state, events)`; renderer (`teks`, `vn`, `rpg`, `3d`) dipilih per cerita atau per passage. `vPlay0` menjadi `renderer/teks.js` (default).

**P3. Modul kode itu first-class, berhirarki, bisa di-import.** Folder `kode/` berisi modul `global/`, `lokal/`, `bersama/`. Tiap modul punya `modul.json` (id, nama, versi, jenis, target, dengar, prioritas, import, ekspor, butuh) dan `kode.js`. Resolver menelusuri `import` (deteksi hilang/siklik). Menggantikan `mode:'tiap'/'biasa'/'bersama'` yang rapuh.

**P4. State bersarang + event bus + tick global + seed RNG.**
- State bersarang (`pemain.inventaris.besi`, `npc[7].hubungan`) dengan batas kedalaman (usulan 6) dan skema validasi.
- Event bus (`emit` / `dengar`) yang bisa didengar modul global.
- Tick global yang jalan di semua scene (sekarang `perbarui(dt)` hanya per-scene).
- Seed RNG supaya pembangkitan NPC deterministik dan bisa di-save/load.
- `mesin.js` **diperluas, bukan diganti**. Ini perubahan paling berisiko: wajib disertai tes.

**P5. Cerita sebagai graf.** Passage = node dengan `keluar` (`ke`, `syarat`, `efek`, `label`, `bobot`), `masuk` (dihitung otomatis, untuk deteksi dead end/unreachable), `grup`, `renderer` (opsional), `meta`. `passage.choices` digantikan `passage.keluar`; `edgesHTML` di Peta membaca `keluar`.

---

## 4. Struktur berkas target

Target akhir, bukan yang dibuat sekarang. `player/` tetap tidak boleh tahu `editor/`; `editor/` boleh memakai API publik `player/` untuk pratinjau.

```
index.html                      shell editor (tetap)
player/
  mesin/        inti.js (state bersarang, event bus, tick, seed) · ekspresi.js · periksa.js · tema.js · modul.js
  dsl/          parser.js · bangun.js · mulai.js
  renderer/     kontrak.js · teks.js (dari vPlay0) · vn.js · rpg.js · 3d.js (opsional)
  runtime/      player.js (orkestrasi) · audio.js · typewriter.js · transisi.js · simpan.js
  player.css    (dipecah per renderer)
editor/
  data/         skema.js · migrasi.js · contoh/
  modul/        resolver.js · editor-modul.js · validasi.js
  kode/         editor-kode.js (CodeMirror 6) · bahasa-dsl.js
  passage/      editor-passage.js · editor-graf.js
  npc/          editor-npc.js · generator.js
  ekonomi/      editor-ekonomi.js
  aset/         editor-aset.js (diperluas: sprite, portrait, audio, 3D)
  ekspor/       ekspor-html.js · ekspor-git.js
  cloud/        supabase.js (tetap) · github.js
  ui/ , css/    (dipecah per fitur)
```

## 5. Model data target (cerita versi 3, sketsa)

```json
{
  "versi": 3,
  "judul": "...",
  "mulai": "gerbang",
  "renderer": "teks",
  "state": {
    "awal": { "pemain": { "nyawa": 100, "emas": 0, "inventaris": [] } },
    "skema": {
      "pemain.nyawa": { "tipe": "angka", "min": 0, "maks": 100 },
      "npc.*.hubungan": { "tipe": "angka", "min": -100, "maks": 100 }
    }
  },
  "passage": {
    "gerbang": {
      "judul": "Gerbang", "grup": null, "renderer": null,
      "isi": ["Teks...", { "teks": "Teks bersyarat", "jika": {} }],
      "keluar": [
        { "label": "Masuk", "ke": "aula", "syarat": {}, "efek": [] },
        { "label": "Kabur", "ke": "hutan", "bobot": 3 }
      ],
      "meta": { "tag": ["luar"], "catatan": "..." }
    }
  },
  "grup": { "aula": { "judul": "Aula", "modul": ["grup-aula"] } },
  "modul": { "global": ["latar-waktu"], "lokal": { "gerbang": ["gerbang"], "grup:aula": ["grup-aula"] }, "bersama": ["util"] },
  "npc": { "template": { "pedagang": {} }, "instance": { "npc-1": { "template": "pedagang", "nama": "Rani", "hubungan": 10 } } },
  "ekonomi": { "item": { "roti": { "harga": 5, "kategori": "makanan" } }, "pasar": { "desa-a": { "roti": { "stok": 10, "harga": 5 } } } }
}
```

Contoh `modul.json` (modul global siklus siang-malam):

```json
{ "id": "latar-waktu", "nama": "Siklus Siang-Malam", "versi": "1.0", "jenis": "global",
  "dengar": ["tick", "masuk-scene"], "prioritas": 10,
  "butuh": ["dunia.jam"], "import": ["util"], "ekspor": ["jamSekarang", "isMalam"] }
```

`kode.js` mengekspor fungsi bernama sesuai event (`tick(dt, ctx)`, `masukScene(scene, ctx)`) dan fungsi utilitas; dijalankan di sandbox `new Function` dengan resolver modul. Mesin hanya memakai `ctx.state.baca/tulis`, `ctx.emit`, `ctx.tema`.

Kontrak renderer (JSDoc, `renderer/kontrak.js`): `nama`, `renderLayar(state, ctx)`, `tanganiEvent(event, state, ctx)`, opsional `perbarui(dt)`, `muat`, `simpan`, `pulihkan`.

---

## 6. Alur kerja AI-friendly (aturan untuk struktur baru)

1. **Satu berkas = satu tanggung jawab.** Setiap berkas baru wajib berheader 3 baris: tanggung jawab, yang tidak boleh dilakukan, siapa memanggil/dipanggil.
   ```js
   /* ═══ player/renderer/vn.js — Renderer Visual Novel ═══
      Tanggung jawab: menggambar layar VN (portrait + dialogue + pilihan).
      Tidak boleh: mengubah state, memanggil mesin, tahu editor/.
      Dipanggil oleh: runtime/player.js. Memanggil: audio.js, typewriter.js. */
   ```
2. **PETA.md versi 3 memuat peta ketergantungan eksplisit** (butuh / dipanggil / mengubah per berkas), bukan hanya tabel "mau ubah apa".
3. **Fitur baru = satu folder + satu entri PETA.** Jangan menyisipkan puluhan baris ke berkas besar. Buat folder fitur, `modul.json` + `kode.js` + `ui.js`, lalu tambah entri di PETA.md.
4. **Kontrak antar-lapisan** (ditulis di PETA.md saat UI-3 mulai): mesin hanya memanggil `ctx.*` (tidak `document.*`); renderer hanya memanggil `ctx.render/audio/transisi` (tidak `state.tulis` langsung); editor hanya memakai API publik `player/`.
5. **Aturan yang tetap berlaku dari PETA.md sekarang:** `player/` tidak memakai `editor/`; menambah berkas player = 3 tempat (berkas, `<script>`, `BERKAS_PLAYER`); format ekspor JSON dibekukan sampai ada migrasi resmi.

---

## 7. Roadmap bertahap (sudah diurutkan ulang: UI dulu)

Urutan awal rancangan (tahap 0–8, fondasi dulu) dibalik: antarmuka yang belum nyaman membuat sistem belum bisa dipakai, dan cerita yang sudah banyak ditulis memberi umpan balik untuk desain fondasi. Rincian tahap UI ada di `TAHAP-UI.md`. Estimasi waktu adalah perkiraan awal, bukan komitmen. Setiap tahap harus menghasilkan sesuatu yang bisa dipakai dan tidak mematahkan tahap sebelumnya.

| Urutan | Tahap | Isi utama | Pengganti tahap awal |
|---|---|---|---|
| 1 | UI-1 Editor Kode | CodeMirror 6, bahasa DSL, pohon modul, panel validasi, adapter files | Tahap 6 (dan sebagian tahap 2: pohon modul) |
| 2 | UI-2 Peta graf | Garis edge per-passage, analisis dead-end/unreachable, toolbar terpusat, editor graf, adapter choices → graf | (baru; menyiapkan graf P5) |
| 3 | UI-3 Renderer | Kontrak renderer, `teks.js`, `vn.js`, `runtime/player.js`, audio, typewriter, pilihan renderer per passage | Tahap 3 + 4 + sebagian 8 (VN) |
| 4 | UI-4 Aset | Preview audio/video, sprite/portrait, ekspor membawa audio + renderer | Sebagian tahap 4 dan 7 (ekspor) |
| 5 | F-1 Skema v3 | `skema.js` + `migrasi.js`; ganti adapter di UI | Tahap 0 |
| 6 | F-2 Mesin v3 | State bersarang, event bus, tick global, seed RNG, modul import/ekspor, parser DSL v3 | Tahap 1 + 2 |
| 7 | F-3 NPC & ekonomi | Generator NPC deterministik, template/instance/hubungan, item/harga/stok | Tahap 5 |
| 8 | F-4 Git | `ekspor-git.js`, `github.js`, branch + PR | Bagian Git dari tahap 7 |
| 9 | Renderer lanjutan (opsional) | `rpg.js`, `3d.js`, `transisi.js` | Sisa tahap 8 |

Ketergantungan: UI-1 → UI-2 → UI-3 sebaiknya berurutan (hasil menulis di Kode memberi umpan balik untuk Peta). UI-4 butuh UI-3 agar ekspor membawa renderer. F-1 → F-2 wajib berurutan; F-3 butuh F-2; F-4 independen setelah UI-4. Selama tahap UI, skema cerita v2 (`choices`, `files` datar) tidak diubah; perbedaan ke v3 diserap adapter.

## 8. Cara memakai dokumen ini

- Mulai dari `TAHAP-UI.md` dan baca bagian "Catatan verifikasi" sebelum tahap pertama.
- `KEPUTUSAN.md`: UI-1 butuh keputusan cara memuat CodeMirror; UI-3 butuh keputusan renderer pertama; keputusan mesin/NPC/Git baru dibutuhkan saat F-2 sampai F-4.
- Setelah sebuah tahap selesai: perbarui `PETA.md` (struktur baru), tandai tahap di tabel bagian 7, dan catat perubahan di `RIWAYAT.md`.
