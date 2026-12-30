/* ═══ player/mesin-inti.js — Inti (buatInti): scene, pilihan, aturan, peristiwa, tick, simpan/pulihkan. ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai bagian sebelumnya lewat MesinD (termasuk pemeriksaan murni dari mesin-modul.js).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {KUNCI_TERLARANG, BATAS, biasa, ringkas, salin, acakBenih, buatStatus, angka, evaluasiSyarat, terapkanEfek, kontras, bersihkanTema, ELEMEN_DASAR, bersihkanInput, periksaModul, periksaCerita} = MesinD;
// ───────────────────────────── Inti ─────────────────────────────

function buatInti({ cerita, status = buatStatus(), acak: acakLuar, log = () => {} }) {
  if (!biasa(cerita) || typeof cerita.mulai !== "string" || !biasa(cerita.scene)) {
    throw new Error("Cerita harus punya 'mulai' dan 'scene'");
  }

  if (cerita.benih !== undefined && !(typeof cerita.benih === "string" || (typeof cerita.benih === "number" && Number.isFinite(cerita.benih)))) {
    throw new Error("'benih' harus angka atau teks");
  }
  // Acak: bawaan Math.random; bila cerita punya `benih`, hasil acak bisa diulang persis (untuk uji dan simpanan).
  const acak = acakLuar ?? (cerita.benih !== undefined ? acakBenih(cerita.benih) : Math.random);
  const aturan = Array.isArray(cerita.aturan) ? cerita.aturan : [];
  const kunciDiawasi = new Set(aturan.filter((r) => biasa(r) && typeof r.saat === "string" && r.saat.startsWith("berubah ")).map((r) => r.saat.slice(8)));
  for (const n of ["_jam", "_hari", "_lalu"]) if (!status.ada(n)) status.tulis(n, 0); // nilai waktu nyata bawaan sebelum sinkron pertama
  const tickOtomatis = aturan.some((r) => biasa(r) && r.saat === "tick");
  let rantai = 0; // peristiwa beruntun dalam satu aksi (anti-siklus)

  const modul = new Map();
  const jenisScene = new Map(); // jenis -> { modul, def }
  const tabelDasar = new Map();
  const komponen = new Map(Object.entries(ELEMEN_DASAR));
  const pendengar = new Set();
  let aktif = null; // { nama, scene, jenis, lokal }
  let kedalaman = 0; // transaksi bersarang
  let kotor = false;
  let lompatan = 0;

  const adaScene = (n) => typeof n === "string" && !KUNCI_TERLARANG.has(n) && Object.hasOwn(cerita.scene, n) && biasa(cerita.scene[n]);

  // ── notifikasi digabung: satu kabar per aksi ──
  const beri = () => {
    if (kedalaman > 0) {
      kotor = true;
      return;
    }
    kotor = false;
    for (const f of [...pendengar]) {
      try {
        f();
      } catch (e) {
        log(`pendengar galat: ${e.message}`);
      }
    }
  };
  status.dengar(beri);

  // Jurnal perubahan status selama satu aksi (dipakai membatalkan aksi yang gagal). Kosong saat tidak ada aksi berjalan.
  const jurnal = [];
  let sedangBalik = false;
  status.dengar((k, v, l) => {
    if (kedalaman > 0 && !sedangBalik) jurnal.push([k, k === "*" || !Array.isArray(l) ? l : [...l]]);
  });
  function balikJurnal(tanda) {
    sedangBalik = true;
    try {
      for (let i = jurnal.length - 1; i >= tanda; i--) status.balikEntri(jurnal[i][0], jurnal[i][1]);
      jurnal.length = tanda;
      status.balikSelesai();
    } finally {
      sedangBalik = false;
    }
  }
  /** Menjalankan fn secara atomik: galat (atau hasil false bila balikJikaFalse) memulihkan status dan lokal. */
  function aman(fn, balikJikaFalse = false) {
    if (kedalaman === 0) {
      lompatan = 0;
      rantai = 0;
    }
    // Atomik lewat JURNAL perubahan (bukan potret seluruh status): biaya per aksi mengikuti jumlah nilai yang berubah.
    const tanda = jurnal.length;
    const cad = { a: aktif, l: aktif ? salin(aktif.lokal) : null, r: acak.keadaan ? acak.keadaan() : null, k: kabar.slice() };
    const pulihkan = () => {
      aktif = cad.a;
      if (aktif) aktif.lokal = cad.l;
      if (cad.r !== null) acak.pulihkan(cad.r);
      kabar = cad.k;
      balikJurnal(tanda);
    };
    kedalaman++;
    try {
      const hasil = fn();
      if (balikJikaFalse && hasil === false) {
        pulihkan();
        kotor = false;
      }
      return hasil;
    } catch (e) {
      pulihkan();
      throw e;
    } finally {
      kedalaman--;
      if (kedalaman === 0) jurnal.length = 0;
      if (kedalaman === 0 && kotor) beri();
    }
  }

  const acakLarang = () => {
    throw new Error("acak tidak boleh dipakai saat menggambar tampilan");
  };

  const ctxStatus = Object.freeze({
    baca: status.baca, tulis: status.tulis, punya: status.punya, tambahItem: status.tambahItem, hapusItem: status.hapusItem,
    ada: status.ada, hapus: status.hapus, anak: status.anak, cocok: status.cocok, cocokDengan: status.cocokDengan,
  });
  const tabel = (nama) => {
    if (!tabelDasar.has(nama)) throw new Error(`Tabel "${nama}" tidak ada`);
    const dasar = tabelDasar.get(nama);
    const tim = cerita.tabel && Object.hasOwn(cerita.tabel, nama) && biasa(cerita.tabel[nama]) ? cerita.tabel[nama] : {};
    const hasil = Object.create(null);
    for (const k of new Set([...Object.keys(dasar), ...Object.keys(tim)])) {
      if (KUNCI_TERLARANG.has(k)) continue;
      hasil[k] = Object.freeze({ ...(dasar[k] ?? {}), ...(biasa(tim[k]) ? tim[k] : {}) }); // timpa per kolom
    }
    return Object.freeze(hasil);
  };

  // ── Peristiwa (event bus) dan waktu (tick) ──
  // Aturan cerita: [{ saat: "nama", jika?, efek: [...] }]. Peristiwa bawaan: "mulai", "masuk", "tick", "berubah <variabel>".
  // Peristiwa lain dipancarkan oleh efek {pancar:"nama"}. Aturan pertama yang menghasilkan 'pergi' menang.
  // Pemberitahuan yang menunggu ditampilkan (bukan bagian status: tidak disimpan). Dibatalkan bila aksinya gagal.
  let kabar = [];
  const taruhKabar = (teks, judul) => {
    if (kabar.length >= 12) kabar.shift();
    kabar.push({ teks, judul });
  };
  const opsiEfek = { acak, pancar: (n) => pancar(n), tunggu: (n) => tick(n), kabar: taruhKabar };
  function pancar(nama) {
    if (typeof nama !== "string" || !nama.trim()) throw new Error("Nama peristiwa harus teks");
    if (++rantai > BATAS.pancar) throw new Error("Terlalu banyak peristiwa beruntun (mungkin saling memicu tanpa henti)");
    let pergi = null;
    for (let i = 0; i < aturan.length; i++) {
      const r = aturan[i];
      if (r.saat !== nama) continue;
      const lolos = r.jika === undefined || evaluasiSyarat(r.jika, status, acak);
      status.jejak?.hitungAturan(`${nama}#${i + 1}`, lolos);
      if (!lolos) continue;
      status.jejak?.catat({ jenis: "aturan", saat: nama, nomor: i + 1 });
      const h = terapkanEfek(r.efek, status, opsiEfek);
      if (h.pergi) {
        pergi = h.pergi;
        break;
      }
    }
    return { pergi };
  }
  function tick(n = 1) {
    if (!Number.isInteger(n) || n < 0 || n > BATAS.putaran) throw new Error(`tunggu: jumlah harus bilangan bulat 0 sampai ${BATAS.putaran}`);
    for (let i = 0; i < n; i++) {
      status.tulis("_tick", angka(status.baca("_tick")) + 1);
      const h = pancar("tick");
      if (h.pergi) return h;
    }
    return { pergi: null };
  }
  // "berubah <variabel>": bereaksi pada perubahan nilai. Perintah 'pergi' di sini diabaikan (tidak ada jalur kembalinya).
  status.dengar((k) => {
    if (k === "*" || !kunciDiawasi.has(k)) return;
    const h = pancar("berubah " + k);
    if (h.pergi) log(`aturan "berubah ${k}": 'pergi' diabaikan`);
  });

  // Pintu modul ke dunia luar. Sempit dan dibekukan. NB: ini bukan sandbox.
  const ctx = Object.freeze({
    status: ctxStatus,
    tabel,
    acak,
    adaScene,
    pindahKe: (nama) => pindahKe(nama),
    syarat: (s) => evaluasiSyarat(s, status, acak),
    efek: (daftar, ini) => terapkanEfek(daftar, status, ini === undefined ? opsiEfek : { ...opsiEfek, ini }),
    pancar: (nama) => pancar(nama),
    lapor: (pesan) => log(String(pesan)),
  });
  // Versi hanya-baca untuk gambar(): tidak bisa menulis status, memindah scene, atau mengacak.
  const ctxBaca = Object.freeze({
    status: Object.freeze({ baca: status.baca, punya: status.punya, cocok: status.cocok, cocokDengan: status.cocokDengan }),
    tabel,
    adaScene,
    syarat: (s) => evaluasiSyarat(s, status, acakLarang),
    lapor: ctx.lapor,
  });

  function pasang(m, { verifikasi } = {}) {
    if (!biasa(m) || typeof m.nama !== "string" || !m.nama) throw new Error("Modul harus punya 'nama'");
    if (m.versi !== undefined && typeof m.versi !== "string") throw new Error(`Modul "${m.nama}": 'versi' harus teks`);
    if (verifikasi && verifikasi(m) !== true) throw new Error(`Modul "${m.nama}" ditolak oleh verifikasi host`);
    if (modul.has(m.nama)) throw new Error(`Modul "${m.nama}" sudah terpasang`);
    // Validasi semuanya dulu, baru daftarkan: pemasangan bersifat atomik.
    const baruKomponen = periksaModul(m, { jenisScene, tabelDasar, komponen });
    for (const [jenis, def] of Object.entries(m.jenisScene ?? {})) jenisScene.set(jenis, { modul: m.nama, def });
    for (const [nama, isi] of Object.entries(m.tabel ?? {})) tabelDasar.set(nama, Object.freeze({ ...isi }));
    for (const [n, cek] of baruKomponen) komponen.set(n, cek);
    modul.set(m.nama, m);
    return inti;
  }

  function pindahKe(nama) {
    if (++lompatan > BATAS.lompat) throw new Error("Terlalu banyak perpindahan beruntun (mungkin siklus tak berujung)");
    if (!adaScene(nama)) throw new Error(`Scene "${ringkas(nama)}" tidak ada`);
    const scene = cerita.scene[nama];
    const j = jenisScene.get(scene.jenis);
    if (!j) throw new Error(`Scene "${nama}" bertipe "${scene.jenis}" tetapi modulnya belum dipasang`);
    const lokal = j.def.muat({ scene, ctx });
    salin(lokal === undefined ? {} : lokal); // lokal wajib data JSON biasa (agar bisa disimpan)
    let { pergi } = terapkanEfek(scene.saatMasuk, status, opsiEfek);
    if (pergi !== null && !adaScene(pergi)) throw new Error(`Scene "${nama}": 'pergi' menunjuk scene yang tidak ada: ${ringkas(pergi)}`);
    const lama = aktif;
    if (lama) {
      try {
        jenisScene.get(lama.jenis).def.keluar?.({ scene: lama.scene, lokal: lama.lokal, ctx });
      } catch (e) {
        log(`keluar() galat: ${e.message}`);
      }
    }
    aktif = { nama, scene, jenis: scene.jenis, lokal: lokal === undefined ? {} : lokal };
    if (pergi === null) pergi = pancar("masuk").pergi; // peristiwa bawaan: masuk scene
    if (pergi !== null && !adaScene(pergi)) throw new Error(`Aturan "masuk": 'pergi' menunjuk scene yang tidak ada: ${ringkas(pergi)}`);
    if (pergi !== null) pindahKe(pergi);
    beri();
  }

  /** Memeriksa seluruh cerita tanpa menjalankannya. { galat: [...], peringatan: [...] } */
  const validasi = () => periksaCerita({ cerita, jenisScene, adaScene, ctx });

  function tampilan() {
    if (!aktif) throw new Error("Panggil mulai() dulu");
    const { def } = jenisScene.get(aktif.jenis);
    const elemen = def.gambar({ scene: aktif.scene, lokal: aktif.lokal, ctx: ctxBaca });
    if (!Array.isArray(elemen) || elemen.length > 500) throw new Error("gambar() harus mengembalikan array elemen (maks 500)");
    for (const e of elemen) {
      const cek = biasa(e) ? komponen.get(e.jenis) : null;
      if (!cek) throw new Error(`Elemen tampilan tidak diizinkan: ${ringkas(e?.jenis)}`);
      const alasan = cek(e);
      if (alasan) throw new Error(`Elemen "${e.jenis}" tidak valid: ${alasan}`);
    }
    const tema = { ...bersihkanTema(cerita.tema), ...bersihkanTema(aktif.scene.tema) };
    if (tema.warnaLatar && tema.warnaTeks && kontras(tema.warnaLatar, tema.warnaTeks) < 3) delete tema.warnaTeks; // tak terbaca
    return { scene: aktif.nama, jenis: aktif.jenis, elemen, tema };
  }

  /** Input dari pemain, mis. { aksi: "pilih", id }. Mengembalikan false jika ditolak. */
  function kirim(input) {
    if (!aktif) throw new Error("Panggil mulai() dulu");
    const bersih = bersihkanInput(input);
    if (!bersih) return false;
    const hasil = aman(() => {
      const { def } = jenisScene.get(aktif.jenis);
      const h = def.tangani({ input: bersih, scene: aktif.scene, lokal: aktif.lokal, ctx });
      if (h !== false && tickOtomatis && bersih.aksi === "pilih") {
        const t = tick(1); // tiap pilihan = satu detak waktu bila ada aturan "saat tick"
        if (t.pergi) pindahKe(t.pergi);
      }
      beri();
      return h;
    }, true);
    return hasil !== false;
  }

  /** Untuk waktu nyata. Tanpa pemulihan per detak (mahal); galat dilaporkan lalu dilempar. */
  function perbarui(dt) {
    if (!aktif) return;
    const { def } = jenisScene.get(aktif.jenis);
    if (!def.perbarui) return;
    const d = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.25) : 0;
    kedalaman++;
    try {
      def.perbarui({ dt: d, scene: aktif.scene, lokal: aktif.lokal, ctx });
    } catch (e) {
      log(`perbarui() galat: ${e.message}`);
      throw e;
    } finally {
      kedalaman--;
      if (kedalaman === 0 && kotor) beri();
    }
  }

  function simpanGame() {
    if (!aktif) throw new Error("Panggil mulai() dulu");
    const { def } = jenisScene.get(aktif.jenis);
    const lokal = def.simpan ? def.simpan({ lokal: aktif.lokal }) : aktif.lokal;
    return salin({ versi: 2, status: status.potret(), scene: aktif.nama, jenis: aktif.jenis, lokal, ...(acak.keadaan ? { acak: acak.keadaan() } : {}) });
  }

  // ── Undo bertahap: hanya kunci yang berubah selama satu aksi yang dicatat (bukan potret seluruh status tiap klik) ──
  // Memori dan waktu per aksi mengikuti jumlah perubahan, bukan ukuran seluruh game. Catatan: riwayat pemain sebelumnya
  // menyimpan satu potret penuh per klik (±5 ms dan ±0,5 MB pada 9.000 nilai, tak terbatas jumlahnya).
  let catat = null;
  status.dengar((k, v, l) => {
    if (!catat) return;
    if (sedangBalik) return;
    if (k === "*") { catat.penuh = true; return; }
    if (!catat.ubah.has(k)) catat.ubah.set(k, Array.isArray(l) ? [...l] : l);
  });
  const potretLokal = () => {
    const { def } = jenisScene.get(aktif.jenis);
    return salin(def.simpan ? def.simpan({ lokal: aktif.lokal }) : aktif.lokal);
  };
  function pulihLokal(nama, dataLokal) {
    const scene = cerita.scene[nama];
    const j = jenisScene.get(scene.jenis);
    const lokal = j.def.pulihkan ? j.def.pulihkan({ data: dataLokal, scene, ctx }) : salin(dataLokal ?? {});
    aktif = { nama, scene, jenis: scene.jenis, lokal };
  }
  function mulaiCatat() {
    if (!aktif) throw new Error("Panggil mulai() dulu");
    catat = { ubah: new Map(), penuh: false, scene: aktif.nama, lokal: potretLokal(), ...(acak.keadaan ? { acak: acak.keadaan() } : {}) };
  }
  /** Menutup pencatatan; mengembalikan catatan untuk urungkan(), atau null bila aksi tak bisa diurungkan bertahap (mis. memuat simpanan). */
  function selesaiCatat() {
    const r = catat;
    catat = null;
    return r && !r.penuh ? r : null;
  }
  function urungkan(r) {
    if (!r || !(r.ubah instanceof Map) || !adaScene(r.scene)) throw new Error("Catatan urungkan tidak sah");
    kabar = [];
    aman(() => {
      status.pulihkanSelisih(r.ubah);
      pulihLokal(r.scene, r.lokal);
      if (acak.pulihkan && Number.isInteger(r.acak)) acak.pulihkan(r.acak);
      beri();
    });
  }

  function muatGame(data) {
    if (!biasa(data) || data.versi !== 2) throw new Error("Berkas simpanan tidak dikenal");
    if (!adaScene(data.scene)) throw new Error(`Simpanan menunjuk scene yang sudah tidak ada: ${ringkas(data.scene)}`);
    const scene = cerita.scene[data.scene];
    const j = jenisScene.get(scene.jenis);
    if (!j || scene.jenis !== data.jenis) throw new Error("Jenis scene pada simpanan tidak cocok dengan cerita saat ini");
    kabar = [];
    aman(() => {
      status.pulihkan(data.status);
      const lokal = j.def.pulihkan ? j.def.pulihkan({ data: data.lokal, scene, ctx }) : salin(data.lokal ?? {});
      aktif = { nama: data.scene, scene, jenis: scene.jenis, lokal };
      if (acak.pulihkan && Number.isInteger(data.acak)) acak.pulihkan(data.acak);
      beri();
    });
  }

  function mulai() {
    const v = validasi();
    if (v.galat.length) throw new Error(`Cerita tidak valid:\n- ${v.galat.slice(0, 10).join("\n- ")}`);
    kabar = [];
    aman(() => {
      pindahKe(cerita.mulai);
      const h = pancar("mulai");
      if (h.pergi) pindahKe(h.pergi);
    });
  }

  const inti = {
    pasang,
    validasi,
    mulai,
    tampilan,
    kirim,
    perbarui,
    simpanGame,
    muatGame,
    mulaiCatat,
    selesaiCatat,
    urungkan,
    status,
    /** Mengambil (sekaligus mengosongkan) pemberitahuan yang menunggu: [{ teks, judul }]. */
    ambilKabar: () => kabar.splice(0),
    /** Jejak alasan: daftar() keputusan terakhir, aturan() hitungan aturan, bersihkan(). */
    jejak: status.jejak,
    pindahKe: (n) => aman(() => pindahKe(n)),
    acak,
    /** Memancarkan peristiwa dari luar (mis. dari host atau modul). */
    pancar: (n) => aman(() => {
      const h = pancar(n);
      if (h.pergi) pindahKe(h.pergi);
      beri();
    }),
    /** Menjalankan n detak waktu global; tiap detak memicu peristiwa "tick". */
    tick: (n = 1) => aman(() => {
      const h = tick(n);
      if (h.pergi) pindahKe(h.pergi);
      beri();
    }),
    /** Waktu nyata dari host: w = {epoch (detik), jam (0-23.99), hari (0-6)}. Menulis nilai bawaan _epoch, _jam, _hari, _lalu
     *  (detik sejak sinkron sebelumnya, 0 pada yang pertama) lalu memancarkan peristiwa "sinkron". Mesin tidak membaca jam sendiri,
     *  jadi uji dan simpanan tetap bisa diulang persis; aturan cerita bebas memakai nilai itu (jadwal, pulih saat ditinggal, dll). */
    sinkronWaktu: (w) => aman(() => {
      if (!biasa(w) || !["epoch", "jam", "hari"].every((k) => typeof w[k] === "number" && Number.isFinite(w[k]))) throw new Error("sinkronWaktu butuh {epoch, jam, hari} berupa angka");
      const lalu = status.ada("_epoch") ? Math.max(0, w.epoch - angka(status.baca("_epoch"))) : 0;
      status.tulis("_epoch", Math.floor(w.epoch)); status.tulis("_jam", w.jam); status.tulis("_hari", w.hari); status.tulis("_lalu", lalu);
      const h = pancar("sinkron");
      if (h.pergi) pindahKe(h.pergi);
      beri();
    }),
    dengar(f) {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    /** Perintah bahasa yang hanya aktif di jenis scene tertentu (untuk parser dan autocomplete). */
    perintahUntuk(jenis) {
      return [...(jenisScene.get(jenis)?.def.perintah ?? [])];
    },
  };
  return inti;
}


Object.assign(MesinD, {buatInti});
})();
