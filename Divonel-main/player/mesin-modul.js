/* ═══ player/mesin-modul.js — Pemeriksaan murni untuk inti: input pemain, pemasangan modul, validasi cerita. ═══
   Dipecah dari mesin-inti.js. Fungsi di sini TIDAK menyimpan keadaan: semua yang dibutuhkan masuk lewat argumen.
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {KUNCI_TERLARANG, ringkas, biasa, bersihkanTema, dariSkema, dataBiasa, cekBebas, periksaSyarat, periksaEfek} = MesinD;

function bersihkanInput(i) {
  if (!biasa(i) || typeof i.aksi !== "string" || !/^[\p{L}_-]{1,32}$/u.test(i.aksi)) return null;
  const hasil = {};
  const kunci = Object.keys(i);
  if (kunci.length > 8) return null;
  for (const k of kunci) {
    if (KUNCI_TERLARANG.has(k) || k.length > 32) return null;
    const v = i[k];
    if ((typeof v === "string" && v.length <= 64) || typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v))) hasil[k] = v;
    else return null; // objek, fungsi, atau teks terlalu panjang: tolak seluruh input
  }
  return hasil;
}

/** Memeriksa modul sebelum dipasang (tanpa mengubah apa pun). Mengembalikan Map komponen baru (nama -> pemeriksa) atau melempar galat.
 *  d = { jenisScene: Map, tabelDasar: Map, komponen: Map } milik inti. */
function periksaModul(m, d) {
    for (const [jenis, def] of Object.entries(m.jenisScene ?? {})) {
    if (!/^[\p{L}][\p{L}\p{N}_-]{0,31}$/u.test(jenis) || KUNCI_TERLARANG.has(jenis)) throw new Error(`Nama jenis scene tidak valid: ${ringkas(jenis)}`);
    if (d.jenisScene.has(jenis)) throw new Error(`Jenis scene "${jenis}" sudah dipakai modul "${d.jenisScene.get(jenis).modul}"`);
    for (const fn of ["muat", "gambar", "tangani"]) {
      if (typeof def?.[fn] !== "function") throw new Error(`Jenis "${jenis}" di modul "${m.nama}" kurang fungsi '${fn}'`);
    }
    for (const fn of ["validasi", "keluar", "perbarui", "simpan", "pulihkan"]) {
      if (def[fn] !== undefined && typeof def[fn] !== "function") throw new Error(`Jenis "${jenis}": '${fn}' harus fungsi`);
    }
    if (def.perintah !== undefined && !(Array.isArray(def.perintah) && def.perintah.every((p) => typeof p === "string"))) {
      throw new Error(`Jenis "${jenis}": 'perintah' harus daftar teks`);
    }
  }
  for (const [nama, isi] of Object.entries(m.tabel ?? {})) {
    if (d.tabelDasar.has(nama)) throw new Error(`Tabel "${nama}" sudah didaftarkan modul lain`);
    if (!biasa(isi) || !Object.values(isi).every((r) => biasa(r) && dataBiasa(r))) throw new Error(`Tabel "${nama}" harus berisi baris data biasa`);
  }
  const baruKomponen = new Map();
  const daftarKomp = Array.isArray(m.komponen) ? m.komponen.map((n) => [n, cekBebas]) : Object.entries(m.komponen ?? {}).map(([n, s]) => [n, dariSkema(s)]);
  for (const [n, cek] of daftarKomp) {
    if (typeof n !== "string" || !n || KUNCI_TERLARANG.has(n)) throw new Error(`Nama komponen tidak valid: ${ringkas(n)}`);
    if (d.komponen.has(n) || baruKomponen.has(n)) throw new Error(`Komponen "${n}" sudah ada`);
    baruKomponen.set(n, cek);
  }
  return baruKomponen;
}

/** Memeriksa seluruh cerita tanpa menjalankannya. { galat: [...], peringatan: [...] }
 *  d = { cerita, jenisScene, adaScene, ctx } */
function periksaCerita({ cerita, jenisScene, adaScene, ctx }) {
  const galat = [];
  const peringatan = [];
  const lapor = (m) => galat.length < 200 && galat.push(m);
  if (!adaScene(cerita.mulai)) lapor(`'mulai' menunjuk scene yang tidak ada: ${ringkas(cerita.mulai)}`);
  const tinjauTema = (t, asal) => {
    const l = [];
    bersihkanTema(t, l);
    l.forEach((m) => peringatan.push(`${asal}: ${m} (diabaikan)`));
  };
  tinjauTema(cerita.tema, "Tema cerita");
  if (cerita.tabel !== undefined && !biasa(cerita.tabel)) lapor("'tabel' harus objek");
  if (cerita.aturan !== undefined) {
    if (!Array.isArray(cerita.aturan) || cerita.aturan.length > 200) lapor("'aturan' harus daftar (maksimal 200)");
    else {
      cerita.aturan.forEach((r, i) => {
        const l = (m) => lapor(`Aturan #${i + 1}: ${m}`);
        if (!biasa(r) || typeof r.saat !== "string" || !r.saat.trim() || r.saat.length > 100) return l("butuh 'saat' berupa nama peristiwa (teks)");
        periksaSyarat(r.jika, (m) => l(`jika, ${m}`));
        if (!Array.isArray(r.efek)) return l("'efek' harus berupa daftar");
        periksaEfek(r.efek, (m) => l(m), adaScene);
      });
    }
  }
  for (const nama of Object.keys(cerita.scene)) {
    const l = (m) => lapor(`Scene "${nama}": ${m}`);
    const sc = cerita.scene[nama];
    if (KUNCI_TERLARANG.has(nama)) l("nama scene dilarang");
    if (!biasa(sc)) {
      l("bukan objek");
      continue;
    }
    const j = jenisScene.get(sc.jenis);
    if (!j) {
      l(`jenis "${ringkas(sc.jenis)}" belum dipasang`);
      continue;
    }
    periksaEfek(sc.saatMasuk, (m) => l(`saatMasuk, ${m}`), adaScene);
    tinjauTema(sc.tema, `Tema scene "${nama}"`);
    try {
      j.def.validasi?.({ scene: sc, nama, adaScene, lapor: l, ctx });
    } catch (e) {
      l(`validasi modul gagal: ${e.message}`);
    }
  }
  return { galat, peringatan };
}

Object.assign(MesinD, {bersihkanInput, periksaModul, periksaCerita});
})();
