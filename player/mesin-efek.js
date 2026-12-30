/* ═══ player/mesin-efek.js — Efek (terapkanEfek). ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: BATAS, biasa, ringkas, salin, angka, OP_EFEK, jaga, kunciDari, hitung, evaluasiSyarat (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {BATAS, biasa, ringkas, salin, angka, OP_EFEK, jaga, kunciDari, hitung, evaluasiSyarat, kandidatIndeks} = MesinD;
function terapkanEfek(daftar, status, opsi = {}, d = 0, h = { n: 0 }) {
  const acak = opsi.acak || Math.random;
  if (daftar === undefined || daftar === null) return { pergi: null };
  if (!Array.isArray(daftar)) throw new Error("Efek harus berupa daftar");
  if (opsi.ini !== undefined && h.ini === undefined) h.ini = opsi.ini;
  const akar = h.akar || h; // penghitung bersama untuk semua loop dalam satu panggilan
  const baru = () => ({ n: 0, ini: opsi.ini });
  for (const e of daftar) {
    jaga(d, h);
    if (!biasa(e)) throw new Error(`Efek tidak valid: ${ringkas(e)}`);
    if (e.jenis === "selama" || e.jenis === "ulang") {
      // Tiap putaran memakai penghitung simpul baru, supaya loop 100 kali tidak habis jatah ekspresi.
      const putar = () => {
        if (++akar.putar > BATAS.putaranTotal) throw new Error("Terlalu banyak putaran perulangan secara keseluruhan");
        return terapkanEfek(e.maka, status, opsi, d + 1, { n: 0, akar, ini: opsi.ini });
      };
      akar.putar = akar.putar || 0;
      if (e.jenis === "selama") {
        if (e.syarat === undefined) throw new Error("selama butuh syarat");
        let n = 0;
        while (evaluasiSyarat(e.syarat, status, acak, d + 1, { n: 0, akar, ini: opsi.ini })) {
          if (++n > BATAS.putaran) throw new Error("selama: terlalu banyak iterasi (mungkin tak berujung)");
          const hasil = putar();
          if (hasil.pergi) return hasil;
        }
      } else {
        const k = angka(hitung(e.kali, status, acak, d + 1, { n: 0, akar, ini: opsi.ini }));
        if (k < 0) throw new Error("ulang: jumlah tidak boleh negatif");
        const jumlah = Math.floor(k);
        if (jumlah > BATAS.putaran) throw new Error(`ulang maksimal ${BATAS.putaran}`);
        for (let i = 0; i < jumlah; i++) {
          const hasil = putar();
          if (hasil.pergi) return hasil;
        }
      }
    } else if (e.jika !== undefined) {
      const ok = evaluasiSyarat(e.jika, status, acak, d + 1, h);
      const hasil = terapkanEfek(ok ? e.maka : e.lain, status, opsi, d + 1, h);
      if (hasil.pergi) return hasil;
    } else if (e.pergi !== undefined) {
      if (typeof e.pergi !== "string") throw new Error("'pergi' harus teks");
      return { pergi: e.pergi };
    } else if (e.item !== undefined) {
      status.tambahItem(hitung(e.item, status, acak, 0, baru()), e.di);
    } else if (e.buang !== undefined) {
      status.hapusItem(hitung(e.buang, status, acak, 0, baru()), e.di);
    } else if (e.kabar !== undefined) {
      // Pemberitahuan untuk pemain: hanya tampilan, tidak mengubah status. {nama} di teks diisi saat efek dijalankan.
      if (typeof e.kabar !== "string" || (e.judul !== undefined && typeof e.judul !== "string")) throw new Error("'kabar' dan 'judul' harus teks");
      if (opsi.kabar) {
        const isi = (t) => MesinD.isiTemplat(t, status, opsi.ini).slice(0, 400);
        opsi.kabar(isi(e.kabar), e.judul === undefined ? "" : isi(e.judul));
      }
    } else if (e.pancar !== undefined) {
      if (typeof e.pancar !== "string" || !opsi.pancar) throw new Error("'pancar' harus teks dan hanya berlaku di dalam cerita yang berjalan");
      const hasil = opsi.pancar(e.pancar);
      if (hasil && hasil.pergi) return { pergi: hasil.pergi };
    } else if (e.tunggu !== undefined) {
      if (!opsi.tunggu) throw new Error("'tunggu' hanya berlaku di dalam cerita yang berjalan");
      const hasil = opsi.tunggu(Math.floor(angka(hitung(e.tunggu, status, acak, 0, baru()))));
      if (hasil && hasil.pergi) return { pergi: hasil.pergi };
    } else if (e.untukSetiap !== undefined) {
      // Satu aturan untuk seluruh kumpulan: tiap anggota diproses sendiri, "@" = anggota itu.
      const u = e.untukSetiap;
      if (!biasa(u) || (typeof u.pola !== "string" && !Array.isArray(u.pola))) throw new Error("untukSetiap butuh 'pola' (teks), mis. \"daftar.*\"");
      akar.putar = akar.putar || 0;
      const polaU = kunciDari(u.pola, status, acak, d + 1, baru());
      for (const m of (u.syarat !== undefined && kandidatIndeks(polaU, u.syarat, status)) || status.cocok(polaU)) {
        if (++akar.putar > BATAS.putaranTotal) throw new Error("Terlalu banyak putaran perulangan secara keseluruhan");
        if (u.syarat !== undefined && !evaluasiSyarat(u.syarat, status, acak, d + 1, { n: 0, ini: m.kunci })) continue;
        const hasil = terapkanEfek(u.maka, status, { ...opsi, ini: m.kunci }, d + 1, { n: 0, akar, ini: m.kunci });
        if (hasil.pergi) return hasil;
      }
    } else if (e.salin !== undefined) {
      // Cetakan: menyalin satu nilai atau seluruh kelompok ke alamat lain (alamat tujuan boleh dirakit).
      const sl = e.salin;
      if (!biasa(sl) || sl.dari === undefined || sl.ke === undefined) throw new Error("'salin' butuh 'dari' dan 'ke'");
      const dari = kunciDari(sl.dari, status, acak, d + 1, baru()), ke = kunciDari(sl.ke, status, acak, d + 1, baru());
      if (!status.ada(dari)) throw new Error(`salin: \"${dari}\" tidak ada`);
      if (ke === dari || ke.startsWith(dari + ".") || dari.startsWith(ke + ".")) throw new Error("salin: sumber dan tujuan tidak boleh sama atau saling berada di dalam");
      status.tulis(ke, status.baca(dari));
    } else if (e.hapus !== undefined) {
      if (typeof e.hapus !== "string" && !Array.isArray(e.hapus)) throw new Error("'hapus' harus nama variabel (teks)");
      status.hapus(kunciDari(e.hapus, status, acak, d + 1, baru()));
    } else if (typeof e.kunci === "string" || Array.isArray(e.kunci)) {
      const op = e.op ?? "set";
      if (!OP_EFEK.has(op)) throw new Error(`Efek tidak dikenal: ${ringkas(e)}`);
      const kunci = kunciDari(e.kunci, status, acak, d + 1, baru());
      const nilai = hitung(e.nilai, status, acak, 0, baru());
      if (op === "set") {
        status.tulis(kunci, nilai);
      } else {
        const a = angka(status.baca(kunci));
        const b = angka(nilai);
        if (op === "bagi" && b === 0) throw new Error("Dibagi nol");
        const hasil = op === "tambah" ? a + b : op === "kurang" ? a - b : op === "kali" ? a * b : a / b;
        if (!Number.isFinite(hasil)) throw new Error("Hasil hitung tidak valid");
        status.tulis(kunci, hasil);
      }
    } else {
      throw new Error(`Efek tidak dikenal: ${ringkas(e)}`);
    }
  }
  return { pergi: null };
}


Object.assign(MesinD, {terapkanEfek});
})();
