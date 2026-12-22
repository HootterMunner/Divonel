Rangkuman Sistem Interaksi — versi prinsip

A. Diagnosis masalah

· Menu yang datar/penuh bukan karena kurang aksi, tapi karena tiga hal tercampur: state transition, flavor, dan aksi yang tidak relevan secara konteks.
· Tujuan sistem: kedalaman tinggi, kelebaran rendah — banyak konsekuensi dari sedikit pilihan.
· "Detail" berasal dari respons & konsekuensi, bukan dari jumlah tombol.

B. Model affordance

· Aksi tidak di-author per objek. Aksi diturunkan dari:
  · properti objek (intrinsik),
  · relasi objek ↔ aktor/NPC (first-class data, bukan turunan),
  · state objek, aktor, NPC, dan dunia,
  · konteks (lokasi, saksi, jarak, situasi).
· Properti kecil, kombinasi besar. Author sedikit properti + primitif → sistem turunkan banyak affordance.
· Primitif inti jadi kosakata dasar (mis. ambil, gunakan, periksa, rusak/serang, lempar/taruh, bicara). Aksi lain turunan, bukan primitif baru.
· Modifier lebih baik daripada primitif baru (mis. aksi dasar + modifier stealth / paksa / halus).
· Target bisa lebih dari satu — sebagian aksi butuh dua target (objek + objek, objek + NPC). Skema harus mendukung target-tuple.
· Chaining otomatis opsional: satu aksi boleh me-resolve beberapa langkah kecil sekaligus, supaya tombol berkurang tanpa detail hilang.

C. Tiga lapis tampilan (anti-kokpit)

Lapis Isi Fungsi
Default 3–4 aksi paling relevan (properti × state × konteks) anti-bingung
Perluas semua aksi turunan yang tersedia detail tetap reachable
Coba-coba (opsional) input bebas / "aksi lain", dipetakan ke primitif + properti flavor, sesuai pilar discovery

· Menu = affordance konteks ini, bukan daftar semua yang mungkin.
· State gating menentukan aksi mana yang muncul/di-hidden/di-gray-out.
· Progressive disclosure: 3–4 utama, sisanya di balik "lainnya".

D. Sumber "kedalaman" sebenarnya

1. State space objek (beberapa state, tiap primitif berperilaku beda per state).
2. Chaining (menyembunyikan langkah, bukan menghilangkannya).
3. Konsekuensi (efek ke dunia, NPC, memori, reputasi, teks/animasi kaya).
4. Interaksi antar-properti (properti tertentu + kondisi tertentu = efek emergent, bukan kasus khusus).

E. Sumber konteks untuk menu

· Bukan dari sisi pemain (quest/relasi pemain), tapi dari sisi NPC/objek (profil, role, lokasi, trait, mood, pengetahuan lokal).
· Sistem tidak perlu tahu tujuan pemain — pemain menyatakannya lewat pilihan.
· Discovery, bukan context-filtering. Untuk aktor yang tidak terkait apa pun, interaksi = menemukan apa yang dia tawarkan/tahu/pedulikan.
· Menu = affordance aktor, bukan daftar verb universal. Aktor acak → menu sedikit. Aktor penting → menu lebih kaya.

F. Dialog / interaksi verbal

· Pemain memilih intent (tujuan abstrak), sistem mengekspresikan lewat grammar + lexicon sesuai state NPC.
· Ilusi LLM datang dari grammar + lexicon + state + personality + anti-repetition — bukan dari besarnya kamus.
· Unit lexicon harus kecil (kata/frasa pendek). Kalimat panjang lahir dari ekspansi, bukan dari entri siap pakai. Kalau tidak, kembali ke template.
· Intent menu, bukan kalimat menu — tombol berisi aksi, bukan kalimat jadi. Ini mencegah pilihan "membocorkan" hasil.
· Intent inti (selalu ada): tanya, bicara, tawarkan, ajak.
· Intent situasional (muncul sesuai state): deal/negosiasi, tunjukkan, ancam, curi.
· Cabang ditentukan oleh state & profil, bukan oleh niat pemain semata.
· Anti-spam: topik habis, obrolan berulang menurunkan kesan, deal/tawaran berulang merusak relasi.
· Dua mode presentasi: scene VN (kurasi ketat) vs NPC umum (intent menu kecil + grammar expansion).

G. Persepsi sebagai pengganti "aiming" (khusus text-based)

· Di 3D, arah kamera = filter. Di text, persepsi = filter.
· Terlihat vs tersembunyi — item yang tidak terlihat tidak muncul di menu default.
· "Tersembunyi" bukan status permanen — bisa berubah karena informasi (inspect, percakapan, skill).
· Jalur untuk item tersembunyi: blind steal, inspect dulu, skill-based, discovery dari percakapan.
· Stealth = state/intent, bukan sekadar aksi. Menu curi muncul saat masuk state, bukan mengotori menu default.
· Jenis "bisa diambil" dipisah: fisik (curi), informasi (tanya/baca), kemampuan (serap/tiru) — jangan satu verb gabungan, masing-masing filter persepsi sendiri.

H. Realtime (kalau nanti dipakai)

· Realtime ≠ mode dialog. Dua UI berbeda untuk dua konteks berbeda.
· Prinsip: pindahkan keputusan ke sebelum realtime, atau ke satu tombol saat realtime.
· Solusi yang saling melengkapi:
  · Stance (sosial/stealth/combat) diganti 1 hotkey → 1 tombol eksekusi aksi primer.
  · Pre-commit target sebelum masuk realtime.
  · Contextual default — hotkey = aksi paling salient untuk state saat ini.
  · Telegraph bertahap — kecurigaan naik bertahap, tiap tahap memberi window reaksi.
  · Reaction prompt — pause singkat + 3 opsi cepat saat momen kritis.
  · Soft pause — timer berhenti saat menu terbuka (cocok untuk text-based).
  · Hotkey angka untuk menu 3–5 opsi (1 keypress).
· Realtime yang dipakai di mana (combat, stealth, chase) menentukan hotkey masing-masing mode.

I. Prinsip desain yang menyeimbangkan "detail" vs "kebebasan"

· Detail ada di balik layar, bukan di layar.
· Pilihan di permukaan sedikit, tapi state di belakang kaya.
· Aksi yang tidak relevan tidak ditampilkan, bukan ditampilkan lalu di-disable (kecuali sengaja di-gray-out untuk memberi tahu ada jalan yang belum terbuka).
· Flavor bukan sampah — hanya beda lapis. Tetap reachable, tapi tidak mengotori default.
· Efek emergent dari kombinasi properti, bukan dari kasus khusus per objek.
· Relasi first-class — jangan dihitung ulang dari equipment/inventory.

J. Yang belum diputuskan (sengaja ditunda)

· Berapa primitif inti.
· Freeform ada atau tidak (lapis ketiga).
· Chaining otomatis sejauh apa.
· Aksi 2-target didukung atau tidak.
· State objek per instance atau per tipe.
· Curi = primitif sendiri atau modifier.
· Relasi disimpan first-class atau dihitung.
· Reaksi NPC instan atau tertunda (memori).
· Saksi dihitung atau tidak.
· Stealth = toggle eksplisit atau kondisional.
· Item tersembunyi diakses lewat jalur mana (blind / inspect / skill / kombinasi).
· Barang fisik vs informasi vs kemampuan: satu verb atau terpisah.
· NPC waspada mengubah filter persepsi atau tidak.
· Realtime: soft atau hard; stance ada atau tidak; target dipilih sistem atau pre-commit; kecurigaan bertahap atau langsung; mode realtime dipakai di mana saja.

K. Catatan penutup

· Semua di atas cukup untuk membangun satu mode dulu (dialog menu, turn-based) — cocok dengan text-based.
· Realtime, stealth, curi, saksi adalah lapisan tambahan yang bisa ditunda sampai benar-benar dibutuhkan.
· Yang penting: jangan mendesain semua kemungkinan di atas kertas sebelum vertical slice pertama jalan.