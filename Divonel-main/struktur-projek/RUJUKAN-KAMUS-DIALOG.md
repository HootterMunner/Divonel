Berikut rangkuman bagian kamus & dialog yang sudah kita bahas, dikumpulkan jadi satu, tanpa contoh spesifik seperti topi/kipas.

Sistem Kamus & Dialog — Rangkuman

A. Tujuan

· Membuat dialog yang terasa seperti AI/LLM, padahal murni code + kamus.
· Tidak linear, tidak kaku — respons bervariasi berdasarkan kondisi.
· Keluwesan tinggi tanpa kokpit — pemain tidak disodori puluhan pilihan.
· Tidak bergantung model berbayar — kamus harus bisa dibangun/diisi tanpa biaya token besar.

B. Kenapa "template" bukan jawaban

· Template = kalimat jadi dengan slot → kaku, output per situasi sedikit.
· Yang dibutuhkan bukan template, tapi generative grammar + lexicon: aturan yang mengekspansi pilihan berdasarkan konteks.
· Unit lexicon harus kecil (kata/frasa pendek). Kalimat panjang lahir dari ekspansi, bukan dari entri siap pakai. Kalau tidak, kembali ke template dan ilusi LLM hilang.

C. Lima lapis sistem dialog

Lapis Isi Fungsi
Lexicon Kata/frasa kecil ber-tag (register, mood, topik) Bahan dasar ekspresi
Grammar rules Pola ekspansi rekursif (gaya CFG/Tracery) Merangkai lexicon jadi kalimat
State Mood, relasi, topik terakhir, memori percakapan, apa yang sudah dikatakan Menentukan pilihan ekspresi
Personality profile Pilihan lexicon & aturan berdasarkan sifat NPC Membuat NPC terasa berbeda
Anti-repetition Pool "sudah dipakai" Mencegah output berulang

· Ilusi LLM datang dari kombinasi kelima lapis, bukan dari besarnya kamus.
· Lexicon besar boleh, tapi tiap entri kecil. Yang penting: kombinasi, bukan kalimat jadi.

D. Pemisahan intent vs ekspresi (kunci anti-kokpit)

· Pemain memilih intent (tujuan abstrak: membujuk, mengancam, bertanya, bercanda, diam, mengingatkan, dst).
· Sistem mengekspresikan intent lewat grammar + lexicon, berdasarkan state NPC, relasi, topik, sifat, memori.
· Kalimat yang keluar tidak pernah sama persis walau intent sama.
· NPC membalas dengan grammar yang sama, dipilih berdasarkan state-nya.
· Hasil: dialog terasa hidup, UI tetap 3–5 tombol intent.

E. UI dialog (anti-kokpit)

· Intent menu, bukan kalimat menu — tombol berisi aksi, bukan kalimat jadi. Ini mencegah pilihan "membocorkan" hasil.
· Progressive disclosure — 3–5 intent utama, sisanya di "lainnya".
· Filter by context — intent yang tidak relevan tidak ditampilkan sama sekali.
· Verb + target (2 langkah) untuk kasus tertentu — lebih ramah daripada 1 layar 30 pilihan.
· Dua mode presentasi:
  · Scene VN penting → pilihan lebih banyak & terkurasi (scene sedikit).
  · NPC umum → intent menu kecil + grammar expansion (interaksi banyak).
· Topik sebagai objek, bukan tombol — topik yang sudah diketahui pemain (dari memori/quest) muncul sebagai tag yang bisa "ditempel" ke intent. Mengurangi tombol tanpa mengurangi keluwesan.

F. Intent inti & situasional

· Intent inti (selalu ada): tanya, bicara, tawarkan, ajak.
· Intent situasional (muncul sesuai state): deal/negosiasi, tunjukkan, ancam, curi.
· Cabang ditentukan state & profil NPC, bukan niat pemain semata.
· "Bicara" bukan "ngobrol banyak" — fungsinya menemukan apa yang NPC pedulikan. Trust dibangun lewat tindakan yang selaras dengan nilai NPC (tawarkan, deal, bantu), bukan dari volume obrolan.
· Makna intent berubah tergantung siapa NPC-nya — ini yang membuat sistem terasa hidup, bukan template.

G. Sumber konteks

· Bukan dari sisi pemain (quest/relasi pemain), tapi dari sisi NPC/objek (profil, role, lokasi, trait, mood, pengetahuan lokal).
· Sistem tidak perlu tahu tujuan pemain — pemain menyatakannya lewat pilihan.
· Discovery, bukan context-filtering. Untuk NPC yang tidak terkait apa pun, interaksi = menemukan apa yang dia tawarkan/tahu/pedulikan.
· Menu = affordance NPC, bukan daftar verb universal. NPC acak → menu sedikit. NPC penting → menu lebih kaya.

H. Yang sulit sebenarnya (bukan kamusnya)

· Kamus justru paling mudah — entrinya kecil, bisa diisi bertahap.
· Yang benar-benar sulit adalah lapisan koherensi:
  · respons nyambung dengan yang baru dikatakan pemain,
  · tidak mengulang pola yang sama dalam waktu dekat,
  · konsisten dengan kepribadian & memori NPC,
  · tidak menghasilkan kombinasi aneh (gramatikal tapi tidak masuk akal).
· Ini masalah state management & constraint, bukan besar-kecilnya kamus.
· Ini juga bagian yang paling butuh keputusan terstruktur, bukan diserahkan ke AI eksekusi.

I. Cara mengisi kamus tanpa model berbayar

· Komposisi, bukan penulisan. Kamus dibangun dari atom kecil (kata benda, kata sifat, pola nama) yang dikombinasikan. Ratusan atom → ribuan nama.
· Deskripsi dari template + tag, bukan prosa unik. Satu template per kombinasi tag, bukan satu deskripsi per node.
· Kamus = database tag + relasi + template render, bukan database kalimat.
· Model gratis cukup untuk mengisi atom/tag/template (batch kecil, mudah dikurasi) — bukan untuk menghasilkan kamus jadi.
· Ekspansi kombinasi = tugas script, bukan tugas model.
· Model lokal kecil (opsional) untuk bulk pengisian tag/relasi — tanpa biaya per token.
· Jangan biarkan AI mengarang kamus langsung — hasilnya generik dan tidak konsisten.

J. Anti-pattern yang harus dihindari

· Menyimpan frasa panjang sebagai entri lexicon → kembali ke template.
· Grammar memilih dari kalimat panjang siap pakai → ilusi LLM hilang.
· Mencampur intent menu dengan grammar yang memilih kalimat jadi → kaku.
· Mengandalkan context-filtering dari sisi pemain → gagal untuk NPC acak tanpa konteks.
· Menampilkan semua intent sekaligus → kokpit.
· Menggabungkan "curi barang fisik" dengan "curi informasi/kemampuan" → menu meledak, makna kabur. Pisahkan berdasarkan jenis sumber daya, masing-masing filter persepsi sendiri.
· Mengandalkan model berbayar untuk menulis kamus → mahal, tidak konsisten, tetap butuh edit manual.

K. Yang belum diputuskan (sengaja ditunda)

· Unit pilihan pemain: intent saja, topik saja, atau gabungan intent+topik?
· Berapa pilihan maksimum per layar?
· Apakah pemain bisa mengetik bebas di titik tertentu (teka-teki, nama, kata sandi)? Kalau ya, itu jalur terpisah dari menu.
· Intent yang tidak tersedia: disembunyikan, atau ditampilkan abu-abu (memperlihatkan ada opsi yang belum terbuka)?
· NPC memilih intent lalu mengekspresikan, atau langsung output dari state? (Konsisten dengan sisi pemain lebih mudah di-debug.)
· Skema 5 lapis (lexicon, grammar, state, personality, anti-repetition) — bentuk datanya belum dirancang.
· Validator untuk mengecek semua node/entri punya tag valid — belum ada.

L. Catatan penutup

· Sistem ini belum perlu diimplementasikan sekarang — yang penting skemanya diputuskan dulu sebelum kamus diisi, supaya konten tidak rusak saat skema berubah.
· Vertical slice dulu: 1 world, beberapa NPC, 1 sistem dialog bertemplate/grammar minimal. Buktikan loop-nya terasa hidup sebelum menambah ribuan entri.