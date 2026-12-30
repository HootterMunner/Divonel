/* ═══ player/mesin-periksa.js — Pemeriksa statis: memeriksa BENTUK data tanpa menjalankannya. ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: BATAS, biasa, ringkas, salin, primitif, OP_BANDING, angka, OP_HITUNG, OP_EFEK, OP_KUMPUL, cekBerbobot, hitung (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {BATAS, biasa, ringkas, salin, primitif, OP_BANDING, angka, OP_HITUNG, OP_EFEK, OP_KUMPUL, cekBerbobot, hitung} = MesinD;
// ── Pemeriksa statis: memeriksa BENTUK data tanpa menjalankannya (dipakai validasi cerita) ──

/** Kunci yang sah: teks, atau daftar bagian (teks | ekspresi). */
function periksaJalur(v, nama, lapor, d) {
  if (typeof v === "string") return;
  if (!Array.isArray(v) || v.length === 0 || v.length > BATAS.tingkat) return lapor(`${nama} harus nama variabel (teks) atau daftar bagian`);
  v.forEach((b) => {
    if (typeof b !== "string") periksaEkspresi(b, lapor, d + 1);
  });
}

function periksaEkspresi(x, lapor, d = 0) {
  if (d > BATAS.kedalaman) return lapor("ekspresi terlalu dalam");
  if (x === null || typeof x === "boolean" || typeof x === "string") return;
  if (typeof x === "number") return Number.isFinite(x) ? undefined : lapor("angka tidak valid");
  if (!biasa(x)) return lapor(`ekspresi tidak dikenal: ${ringkas(x)}`);
  const kunci = Object.keys(x);
  if (kunci.length !== 1) return lapor(`ekspresi harus punya tepat satu kunci: ${ringkas(x)}`);
  const [n] = kunci;
  const v = x[n];
  if (n === "dari" || n === "panjang") {
    periksaJalur(v, `'${n}'`, lapor, d);
  } else if (n === "kumpul" || n === "pilih") {
    if (!biasa(v) || (typeof v.pola !== "string" && !Array.isArray(v.pola)) || !v.pola.length) return lapor(`'${n}' butuh 'pola' (teks)`);
    periksaJalur(v.pola, "'pola'", lapor, d);
    if (n === "kumpul" && !OP_KUMPUL.has(v.op)) lapor(`kumpul: operator tidak dikenal: ${ringkas(v.op)}`);
    if (n === "pilih") {
      if (v.skor === undefined) lapor("pilih butuh 'skor'");
      if (v.cara !== undefined && v.cara !== "terbaik" && v.cara !== "acakSkor") lapor("pilih: 'cara' harus terbaik atau acakSkor");
    }
    if (v.skor !== undefined) periksaEkspresi(v.skor, lapor, d + 1);
    if (v.syarat !== undefined) periksaSyarat(v.syarat, lapor, d + 1);
  } else if (n === "anggota") {
    if (v !== "nama" && v !== "kunci") lapor("'anggota' harus \"nama\" atau \"kunci\"");
  } else if (n === "rakit") {
    if (!biasa(v) || v.teks === undefined || typeof v.akar !== "string" || !v.akar) return lapor("'rakit' butuh 'teks' dan 'akar' (teks)");
    periksaJalur(v.akar, "'akar'", lapor, d);
    if (v.cara !== undefined && v.cara !== "terbaik" && v.cara !== "acakSkor") lapor("rakit: 'cara' harus terbaik atau acakSkor");
    periksaEkspresi(v.teks, lapor, d + 1);
    if (v.skor !== undefined) periksaEkspresi(v.skor, lapor, d + 1);
    if (v.syarat !== undefined) periksaSyarat(v.syarat, lapor, d + 1);
    if (v.tandai !== undefined) {
      if (!biasa(v.tandai) || typeof v.tandai.bidang !== "string" || !v.tandai.bidang || v.tandai.nilai === undefined) lapor("rakit: 'tandai' butuh {bidang, nilai}");
      else periksaEkspresi(v.tandai.nilai, lapor, d + 1);
    }
  } else if (n === "acak") {
    if (!Array.isArray(v) || v.length !== 2 || !v.every(Number.isInteger) || v[0] > v[1]) lapor("'acak' harus [bawah, atas] bilangan bulat");
  } else if (n === "acakBerbobot") {
    const g = cekBerbobot(v);
    if (g) lapor(g);
  } else if (n === "jepit") {
    if (!Array.isArray(v) || v.length !== 3) lapor("'jepit' harus [nilai, bawah, atas]");
    else v.forEach((y) => periksaEkspresi(y, lapor, d + 1));
  } else if (n === "terbaik" || n === "acakSkor") {
    if (!Array.isArray(v) || v.length === 0 || v.length > BATAS.daftar) lapor(`'${n}' butuh daftar [nilai, skor] yang tidak kosong`);
    else v.forEach((o) => {
      if (!Array.isArray(o) || o.length !== 2) return lapor(`'${n}': tiap opsi harus [nilai, skor]`);
      periksaEkspresi(o[0], lapor, d + 1);
      periksaEkspresi(o[1], lapor, d + 1);
    });
  } else if (n === "hitung") {
    if (!Array.isArray(v) || !OP_HITUNG.has(v[0])) lapor(`operator hitung tidak dikenal: ${ringkas(v?.[0])}`);
    else v.slice(1).forEach((y) => periksaEkspresi(y, lapor, d + 1));
  } else {
    lapor(`ekspresi tidak dikenal: ${ringkas(x)}`);
  }
}

function periksaSyarat(s, lapor, d = 0) {
  if (s === undefined || s === null) return;
  if (d > BATAS.kedalaman || !biasa(s)) return lapor(`syarat tidak valid: ${ringkas(s)}`);
  if (s.dan !== undefined || s.atau !== undefined) {
    const l = s.dan ?? s.atau;
    if (!Array.isArray(l)) return lapor("'dan'/'atau' harus berupa daftar");
    return l.forEach((x) => periksaSyarat(x, lapor, d + 1));
  }
  if (s.bukan !== undefined) return periksaSyarat(s.bukan, lapor, d + 1);
  if (s.punya !== undefined) {
    if (!primitif(s.punya) || s.punya === null) lapor("'punya' harus angka atau teks");
    if (s.di !== undefined && typeof s.di !== "string") lapor("'di' harus nama daftar (teks)");
    return;
  }
  if (s.benar !== undefined) return periksaEkspresi(s.benar, lapor);
  if (s.peluang !== undefined) return periksaEkspresi(s.peluang, lapor);
  if (!OP_BANDING.has(s.op)) return lapor(`operator tidak dikenal: ${ringkas(s.op)}`);
  if (s.kiri === undefined && typeof s.kunci !== "string" && !Array.isArray(s.kunci)) lapor("syarat butuh 'kunci' atau 'kiri'");
  else if (Array.isArray(s.kunci)) periksaJalur(s.kunci, "'kunci'", lapor, 0);
  if (s.kiri !== undefined) periksaEkspresi(s.kiri, lapor);
  const kanan = s.kanan !== undefined ? s.kanan : s.nilai;
  if (kanan === undefined) lapor("syarat butuh 'nilai' atau 'kanan'");
  else periksaEkspresi(kanan, lapor);
}

function periksaEfek(daftar, lapor, adaScene = null, d = 0) {
  if (daftar === undefined || daftar === null) return;
  if (!Array.isArray(daftar) || d > BATAS.kedalaman) return lapor("efek harus berupa daftar");
  daftar.forEach((e, i) => {
    const l = (m) => lapor(`efek #${i + 1}: ${m}`);
    if (!biasa(e)) return l("bukan objek");
    if (e.jenis !== undefined) {
      if (e.jenis === "selama") {
        if (e.syarat === undefined) l("'selama' butuh 'syarat'");
        else periksaSyarat(e.syarat, l);
      } else if (e.jenis === "ulang") {
        if (e.kali === undefined) l("'ulang' butuh 'kali'");
        else periksaEkspresi(e.kali, l);
      } else {
        return l(`jenis efek tidak dikenal: ${ringkas(e.jenis)}`);
      }
      periksaEfek(e.maka, l, adaScene, d + 1);
    } else if (e.jika !== undefined) {
      periksaSyarat(e.jika, l);
      periksaEfek(e.maka, l, adaScene, d + 1);
      periksaEfek(e.lain, l, adaScene, d + 1);
    } else if (e.pergi !== undefined) {
      if (typeof e.pergi !== "string") l("'pergi' harus teks");
      else if (adaScene && !adaScene(e.pergi)) l(`scene tujuan "${e.pergi}" tidak ada`);
    } else if (e.item !== undefined || e.buang !== undefined) {
      periksaEkspresi(e.item !== undefined ? e.item : e.buang, l);
    } else if (e.kabar !== undefined) {
      if (typeof e.kabar !== "string" || !e.kabar.trim()) l("'kabar' harus teks pemberitahuan");
      if (e.judul !== undefined && typeof e.judul !== "string") l("'judul' pemberitahuan harus teks");
    } else if (e.pancar !== undefined) {
      if (typeof e.pancar !== "string" || !e.pancar.trim()) l("'pancar' harus nama peristiwa (teks)");
    } else if (e.tunggu !== undefined) {
      periksaEkspresi(e.tunggu, l);
    } else if (e.untukSetiap !== undefined) {
      const u = e.untukSetiap;
      if (!biasa(u) || (typeof u.pola !== "string" && !Array.isArray(u.pola)) || !u.pola.length) return l("'untukSetiap' butuh 'pola' (teks)");
      periksaJalur(u.pola, "'pola'", l, 0);
      if (u.syarat !== undefined) periksaSyarat(u.syarat, l);
      periksaEfek(u.maka, l, adaScene, d + 1);
    } else if (e.salin !== undefined) {
      if (!biasa(e.salin) || e.salin.dari === undefined || e.salin.ke === undefined) return l("'salin' butuh 'dari' dan 'ke'");
      periksaJalur(e.salin.dari, "'dari'", l, 0);
      periksaJalur(e.salin.ke, "'ke'", l, 0);
    } else if (e.hapus !== undefined) {
      if (typeof e.hapus === "string" ? !e.hapus : !Array.isArray(e.hapus)) l("'hapus' harus nama variabel (teks)");
      else periksaJalur(e.hapus, "'hapus'", l, 0);
    } else if (typeof e.kunci === "string" || Array.isArray(e.kunci)) {
      if (!OP_EFEK.has(e.op ?? "set")) l(`op tidak dikenal: ${ringkas(e.op)}`);
      periksaJalur(e.kunci, "'kunci'", l, 0);
      periksaEkspresi(e.nilai, l);
    } else {
      l(`tidak dikenal: ${ringkas(e)}`);
    }
  });
}

/** Mengisi {nama variabel} di teks. Hasilnya TEKS BIASA: host wajib memakai textContent, bukan innerHTML. */

Object.assign(MesinD, {periksaJalur, periksaEkspresi, periksaSyarat, periksaEfek});
})();
