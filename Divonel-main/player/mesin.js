/* ═══ player/mesin.js — mesin cerita ═══
   Dipecah menjadi mesin-*.js; berkas ini dimuat PERTAMA dan hanya menyediakan wadah MesinD. Urutan muat: mesin, mesin-dasar, -status, -ekspresi, -efek, -periksa, -tampilan, -inti, -teks, mesin-akhir (membentuk objek Mesin).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. Jangan ubah tanpa alasan kuat. */
/**
 * modul-scene.mjs  —  v0.2
 *
 * Kernel "scene bertipe" + dua modul contoh (teks dasar dan RPG bergiliran).
 * Satu file, tanpa dependensi. Uji dan demo: node modul-scene.mjs --demo
 *
 * PERUBAHAN DARI v0.1
 *   Keamanan dan ketahanan
 *   - Validasi cerita sebelum dimainkan (inti.validasi()): tujuan hilang, jenis belum dipasang,
 *     struktur syarat/efek salah, tema tertolak. mulai() menolak cerita yang punya galat.
 *   - kirim() bersifat atomik: bila ada galat atau input ditolak, status dan `lokal` dipulihkan.
 *   - Nilai status dibatasi (angka, teks, benar/salah, daftar sederhana) agar selalu bisa disimpan.
 *   - Input pemain dibersihkan (bidang primitif saja). Batas kedalaman/ukuran ekspresi,
 *     batas lompatan beruntun (anti-siklus), batas jumlah variabel.
 *   - Elemen tampilan divalidasi isinya (skema), bukan hanya namanya. gambar() menerima ctx hanya-baca.
 *   - Tema: warna hanya #rgb/#rrggbb, ada pemeriksaan kontras, token tambahan (jarak, lebar, radius).
 *   - pasang() menerima kait `verifikasi` dari host (hash/tanda tangan). NB: inti BUKAN sandbox;
 *     isolasi nyata (Worker/iframe/runtime terpisah) tugas host.
 *   Kemampuan
 *   - Ekspresi: angka tetap atau {dari}, {hitung:[op,a,b]}, {panjang}, {acak:[a,b]}, {acakBerbobot:[[nilai,bobot],..]}. Syarat bisa
 *     membandingkan dua variabel. Efek: set/tambah/kurang/kali/bagi, jika/maka/lain, pergi, daftar apa pun,
 *     perulangan {jenis:"ulang",kali,maka} dan {jenis:"selama",syarat,maka} (maks 100 putaran per loop).
 *   - Efek saat masuk scene (`saatMasuk`), pilihan tanpa `ke` (efek saja), templat {nama variabel}.
 *   - Siklus hidup modul: validasi, keluar, perbarui(dt), simpan/pulihkan. Simpan/muat game lengkap.
 *   - Notifikasi digabung: satu kabar per aksi, bukan satu per penulisan status.
 *
 * KONTRAK MODUL
 *   {
 *     nama, versi?,
 *     jenisScene: { <jenis>: { perintah?, validasi?, muat, gambar, tangani, keluar?, perbarui?, simpan?, pulihkan? } },
 *     tabel?:     { <namaTabel>: { <kunci>: {..data..} } },
 *     komponen?:  [nama..]  atau  { nama: { wajib:{bidang:cek}, opsional:{bidang:cek} } },
 *   }
 *   validasi({ scene, nama, adaScene, lapor, ctx })
 *   muat({ scene, ctx })                      -> lokal (HARUS data JSON biasa)
 *   gambar({ scene, lokal, ctx })             -> [elemen]   (murni; ctx hanya-baca)
 *   tangani({ input, scene, lokal, ctx })     -> false jika ditolak
 *   keluar({ scene, lokal, ctx })             -> bersihkan sumber daya (sebaiknya idempoten)
 *   perbarui({ dt, scene, lokal, ctx })       -> untuk waktu nyata; dt dalam detik
 *   simpan({ lokal }) / pulihkan({ data, scene, ctx }) -> opsional; bawaan: salinan JSON
 *   ctx: status{baca,tulis,punya,tambahItem,hapusItem}, tabel, acak, adaScene, pindahKe, syarat, efek, lapor
 *
 * TINGKAT KEPERCAYAAN
 *   Data cerita = tidak dipercaya, tidak pernah dieksekusi. Modul = kode, dipercaya hanya setelah
 *   diperiksa dan (idealnya) dijalankan terisolasi.
 */

const MesinD={};
