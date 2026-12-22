Berikut ringkasan revisi. Perubahan dari versi sebelumnya saya tandai.

---

## Ringkasan Desain (Revisi 2)

### 1. Bentuk & presentasi
- **Text-based dengan gambar**, animasi pada scene tertentu, backsound.
- **Hybrid**: bisa bergabung dengan **visual novel** dan **RPG** untuk scene khusus.

### 2. Karakter playable — **diperjelas**
- **5 slot playable**, bersifat **permanen**: begitu 5 slot pernah terisi, tidak bisa memasukkan karakter baru.
- **2 kakak-beradik pasti mengisi 2 slot** — didesain pemain di awal game: hubungan, role, anatomi/tampilan, dsb.
- **3 slot sisanya** bebas dipilih pemain dari NPC/karakter mana pun; pemain menanggung risiko memilih karakter lemah/tua.
- Karakter yang dipilih bisa mati permanen sesuai sistem kematian.

### 3. NPC
- Punya **emosi/suasana hati, sifat, kecenderungan**, dsb. yang memengaruhi dialog.
- Dialog **rule-based / kondisional / adaptif**, tidak linear/kaku.

### 4. Prosedural generation & seed — **diperjelas**
- Seed menentukan kira-kira (logika ala Minecraft): struktur dunia, boss dunia, material, jumlah wilayah, kerajaan, desa, bioma, kepadatan dunia, dan hal lain.
- **Jumlah world tidak dibatasi** — diambil dari kombinasi seluruh parameter seed.
- **Boss di-generate seperti NPC**, tapi **15 boss world sudah ditentukan dari awal**; tiap world mengambil **3 dari 15**, kombinasinya berbeda per seed.
- Boss **bisa muncul di world lain juga** (tidak eksklusif satu world).

### 5. "Mesin game" & threshold — **diperjelas**
- Hanya bisa dihadapi **dengan mengikuti cerita**.
- "Mesin game" **menampakkan wujudnya** bila NPC dunia memusuhinya sampai **batas threshold**.
- Threshold dibagi 3 tingkat kesulitan:
  - **Mudah**: 20–30% NPC.
  - **Medium**: 50%.
  - **Hard**: 90%+.
- **Mode hard** = mode **paling hidup dan kompleks**; semua fitur terbuka; hubungan karakter–NPC lebih dinamis.
- Jika "mesin game" dikalahkan → **sistem game sirna**, digantikan **unsur realita**.

### 6. Unsur realita — **diperluas (saran Anda disetujui)**
- Karakter **mati pada kematian pertamanya**.
- Dunia **full open-world tanpa batas wilayah**.
- **Inventaris mengikuti ukuran fisik objek penyimpanan**.
- **Waktu berjalan nyata** (NPC punya jadwal, musim, usia).
- **Luka & kelelahan persisten** (tidak reset per scene).
- **Konsekuensi permanen**: reputasi, utang, permusuhan tidak bisa di-reset.
- **Dialog tidak bisa diulang** — NPC ingat percakapan.
- **Save terbatas** (mis. hanya di titik tertentu / sekali).
- **Kebutuhan dasar**: lapar, haus, tidur.
- **Kematian NPC permanen**.

### 7. Pertarungan & kematian
- Karakter (playable & NPC) **tumbang maksimal 3 kali** → ke-3 **mati permanen**, hilang dari dunia itu.
- Kasus khusus: hanya **1 playable tersisa** dan tumbang ke-3 → pilih:
  1. **Biarkan mati → game over**, atau
  2. **Bangkitkan untuk selamanya**, dengan konsekuensi:
     - hampir semua hal **jauh lebih sulit**,
     - **NPC langsung mati di kematian pertama**,
     - **mental karakter tersisa terdegradasi tiap kematian** → makin sulit dikendalikan.

### 8. Mental karakter — **diperjelas**
- Setiap karakter punya **mental sendiri**.
- **Depresi**:
  - masih bisa dikendalikan,
  - **lebih banyak menolak perintah**,
  - **sulit berinteraksi** dengan karakter lain,
  - **bisa menyakiti diri sendiri** bila dibiarkan/lengah.
- **Gila**: pergerakan **sepenuhnya dijalankan oleh code** sebagai karakter gila (perilaku tidak dapat diprediksi pemain).
- Pencegahan: **membangun hubungan** dengan NPC, **mencarikan teman**, atau **tabib**.

### 9. Role / evolusi — **diperjelas**
- **Total role: 30–100**, tiap role punya **pohon keterampilan 10×10 cabang**.
- Cabang **terbuka/tertutup** tergantung evolusi role yang dipilih.
- Panjang evolusi **bisa panjang atau pendek** tergantung jalur.
- **Pemicu evolusi**: memenuhi **syarat level** + **kondisi** (status karakter, keahlian, skill yang dimiliki, dsb.).
  - Contoh: pemanah membunuh naga → **pemanah langit**.
- **Kondisi bisa abstrak** — pemain **mengetahui lewat coba-coba** melakukan hal tertentu.

### 10. Perubahan pasca "mesin game" dikalahkan
- **Tidak total**, tetapi **kontrol pemain berubah cukup banyak**.

### 11. Referensi tone/arahan
- Sword Art Online, Tensura, Pick Me Up, Kumo desu ga nanika, Solo Leveling, Terlahir Kembali Menjadi Ksatria Kelas Berat.

---

## Catatan terbuka

1. **Detail mekanik "gila"**: Anda sendiri belum tahu — akan ditentukan saat implementasi.
2. **Daftar kondisi evolusi formal**: sengaja dibiarkan abstrak; pemain coba-coba.
3. **Bentuk konkret perubahan kontrol** pasca mesin game dikalahkan: "cukup banyak berubah" — rincian belum.
4. **Apakah boss bisa muncul di lebih dari satu world per seed** sudah dijawab ya (bisa); sisa: apakah boss world yang sama bisa "dimiliki" lebih dari satu world sekaligus dalam satu seed — ini implikasi dari "bisa masuk ke world lainnya", tapi belum eksplisit.
5. **Peran mode kesulitan** di luar threshold: apakah mudah/medium/hard juga memengaruhi fitur lain selain threshold (mis. mode mudah tidak membuka semua fitur) — tersirat ya dari jawaban "hard semua fitur terbuka", tapi detail fitur yang dikunci di easy/medium belum disebut.

---

Kalau ada yang salah tangkap atau mau ditambah, koreksi saja.