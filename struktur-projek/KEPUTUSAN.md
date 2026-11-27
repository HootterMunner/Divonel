# KEPUTUSAN.md — Keputusan terbuka dan kontrak kemampuan

Dokumen mandiri. Berisi hal yang **menunggu jawaban pemilik proyek**. Setelah dijawab, tulis jawabannya di kolom "Keputusan" dan jangan ubah pertanyaannya. Urutan kerja ada di `TAHAP-UI.md`; arah akhir di `TUJUAN.md`.

Aturan untuk AI: jangan memulai tahap yang keputusan pemicunya masih berstatus "belum".

---

## Keputusan terbuka

| # | Dibutuhkan sebelum | Pertanyaan | Opsi | Rekomendasi | Keputusan |
|---|---|---|---|---|---|
| 0 | Semua tahap | Setuju dengan urutan "UI dulu, fondasi belakangan" (`TAHAP-UI.md`)? | Setuju · Ubah urutan | Setuju (rancangan terbaru) | belum |
| 5 | UI-1 | Bagaimana CodeMirror 6 dimuat di situs statis tanpa bundler? | Impor ESM dari CDN · Satu berkas hasil bundel yang dikomit ke repo · Editor lebih ringan tanpa CodeMirror | Belum ada rekomendasi; perlu diperiksa dulu terhadap aturan "satu lingkup global, tanpa modul" di `PETA.md` bagian 4 | belum |
| 2 | UI-3 | Renderer pertama yang dibutuhkan? | Teks · VN (portrait + kotak dialog) · RPG (grid + party + stats) · 3D (three.js) | VN dulu: paling dekat ke "game teks imersif". RPG menyusul setelah NPC/ekonomi siap | belum |
| 1 | F-2 | Mesin: memperluas `mesin.js` lama atau menulis mesin baru? | **A** perluas bertahap (aman, lambat, jaga kompatibilitas) · **B** tulis `mesin/inti.js` dari nol, `mesin.js` lama jadi arsip (cepat, berisiko, minggu tanpa editor yang jalan) | A, karena editor masih dipakai menulis cerita | belum |
| 3 | F-3 | NPC: generator, manual, atau hibrida? | Generator terbatas (seed + template + variasi) · NPC unik manual · Hibrida | Hibrida: NPC utama (5–10) manual; NPC latar (50–100) di-generate, 10–20 aktif bersamaan | belum |
| 4 | F-4 | GitHub: commit langsung atau branch + PR? | Commit langsung (sederhana, berisiko menimpa) · Branch + PR (aman, butuh UI tambahan) | Branch + PR, agar ada riwayat yang bisa di-rollback | belum |

Catatan: kolom rekomendasi adalah saran dari rancangan, bukan keputusan. Nomor 1–4 mengikuti penomoran awal; 0 dan 5 ditambahkan setelah rancangan UI-dulu.

## Kontrak kemampuan game (isi oleh pemilik proyek, 1 halaman)

Angka di bawah adalah usulan awal dari rancangan; ganti dengan yang sebenarnya Anda mau. Tujuannya memberi AI batas yang jelas supaya struktur tidak dirancang untuk game yang berbeda dari yang Anda bayangkan. Paling penting diisi sebelum F-1.

| Aspek | Usulan awal | Final |
|---|---|---|
| Babak | 3 | |
| Jumlah passage | ~200 | |
| Ending | 5 | |
| NPC utama | 5–10 | |
| NPC latar | 50–100 (10–20 aktif bersamaan) | |
| Audio | musik per babak + ~20 SFX | |
| Efek | typewriter, fade, shake | |
| Save | 5 slot + thumbnail | |
| Ekonomi | ~10 item | |
| Relationship | 5 NPC utama | |
| Renderer pertama | VN (lihat keputusan 2) | |

## Langkah berikutnya

1. Jawab keputusan 0 dan 5 (cukup ini untuk memulai UI-1).
2. Minta AI menulis spesifikasi teknis UI-1 dari `TAHAP-UI.md` bagian 3, setelah mengerjakan butir verifikasi di bagian 9 dokumen itu.
3. Kerjakan satu tahap per sesi, lalu perbarui `PETA.md` dan `RIWAYAT.md`.
