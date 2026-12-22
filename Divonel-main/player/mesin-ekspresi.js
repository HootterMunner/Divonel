/* ═══ player/mesin-ekspresi.js — Ekspresi, syarat, kumpulan (hitung/evaluasiSyarat). ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: BATAS, biasa, ringkas, primitif (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {BATAS, biasa, ringkas, primitif} = MesinD;
// ───────────────── Ekspresi, syarat, efek (data, bukan kode) ─────────────────

const urut = (f) => (a, b) => typeof a === typeof b && (typeof a === "number" || typeof a === "string") ? f(a, b) : false;
const OP_BANDING = new Map([
  ["==", (a, b) => (a ?? null) === (b ?? null)],
  ["!=", (a, b) => (a ?? null) !== (b ?? null)],
  [">", urut((a, b) => a > b)],
  [">=", urut((a, b) => a >= b)],
  ["<", urut((a, b) => a < b)],
  ["<=", urut((a, b) => a <= b)],
]);

const angka = (v) => {
  if (v === undefined || v === null) return 0;
  if (typeof v === "number") return v;
  throw new Error(`Bukan angka: ${ringkas(v)}`);
};
const OP_HITUNG = new Map([
  ["+", (a, b) => (typeof a === "string" || typeof b === "string" ? String(a ?? "") + String(b ?? "") : angka(a) + angka(b))],
  ["-", (a, b) => angka(a) - angka(b)],
  ["*", (a, b) => angka(a) * angka(b)],
  ["/", (a, b) => {
    if (angka(b) === 0) throw new Error("Dibagi nol");
    return angka(a) / angka(b);
  }],
  ["%", (a, b) => {
    if (angka(b) === 0) throw new Error("Dibagi nol");
    return angka(a) % angka(b);
  }],
  ["min", (a, b) => Math.min(angka(a), angka(b))],
  ["maks", (a, b) => Math.max(angka(a), angka(b))],
  ["bulat", (a) => Math.round(angka(a))],
  ["abs", (a) => Math.abs(angka(a))],
]);
const OP_EFEK = new Set(["set", "tambah", "kurang", "kali", "bagi"]);

function jaga(d, h) {
  if (++h.n > BATAS.simpul || d > BATAS.kedalaman) throw new Error("Ekspresi atau syarat terlalu rumit");
}

/** Kunci: teks ("@" di awal = anggota kumpulan yang sedang diproses) atau daftar bagian [teks | ekspresi, ...] yang digabung dengan titik. */
function kunciDari(k, status, acak, d, h) {
  let hasil;
  if (typeof k === "string") hasil = k;
  else if (Array.isArray(k) && k.length > 0 && k.length <= BATAS.tingkat) {
    hasil = k
      .map((b) => {
        const v = typeof b === "string" ? b : hitung(b, status, acak, d + 1, { n: 0, ini: h.ini });
        if (typeof v !== "string" && typeof v !== "number") throw new Error(`Bagian kunci harus teks atau angka: ${ringkas(v)}`);
        return String(v);
      })
      .join(".");
  } else throw new Error(`Kunci tidak valid: ${ringkas(k)}`);
  if (hasil === "@" || hasil.startsWith("@.")) {
    if (h.ini === undefined) throw new Error('"@" hanya berlaku di dalam kumpulan (pilih, kumpul, untukSetiap)');
    hasil = h.ini + hasil.slice(1);
  }
  return hasil;
}

const OP_KUMPUL = new Set(["jumlah", "rata", "maks", "min", "hitung", "selisih"]);
/** Anggota kumpulan yang lolos `syarat`, masing-masing dengan `skor` (ekspresi per anggota; "@" = anggota itu, atau nilainya sendiri bila tanpa 'skor'). */
/** Bila syarat memuat perbandingan "@.bidang == nilai-tetap" (langsung atau di dalam dan), kembalikan anggota yang lolos
 *  perbandingan itu lewat indeks nilai (jauh lebih cepat untuk kumpulan besar); null bila tidak berlaku. Syarat tetap dievaluasi
 *  penuh pada kandidat, jadi hasil identik dengan menyaring semua anggota. */
function kandidatIndeks(pola, syarat, status) {
  if (globalThis.__tanpaIndeks || typeof status.cocokDengan !== "function" || !biasa(syarat) || typeof pola !== "string" || !pola.endsWith(".*")) return null;
  const A = pola.slice(0, -2);
  if (A === "" || A.includes("*")) return null;
  const sel = Array.isArray(syarat.dan) ? syarat.dan : [syarat];
  for (const c of sel) {
    if (!biasa(c) || c.op !== "==" || !biasa(c.kiri) || typeof c.kiri.dari !== "string" || !c.kiri.dari.startsWith("@.")) continue;
    const kn = c.kanan;
    if (!(typeof kn === "number" || typeof kn === "string" || typeof kn === "boolean")) continue;
    const r = status.cocokDengan(A, c.kiri.dari.slice(2), kn);
    if (r !== null) return r;
  }
  return null;
}
function anggotaKumpulan(spek, status, acak, d, h) {
  if (!biasa(spek) || (typeof spek.pola !== "string" && !Array.isArray(spek.pola))) throw new Error("kumpulan butuh 'pola' (teks), mis. \"daftar.*\"");
  const pola = kunciDari(spek.pola, status, acak, d + 1, h); // pola boleh dirakit: [\"frasa\", {dari:\"jenis\"}, \"*\"]
  const hasil = [];
  hasil.pola = pola;
  for (const m of (spek.syarat !== undefined && kandidatIndeks(pola, spek.syarat, status)) || status.cocok(pola)) {
    if (spek.syarat !== undefined && !evaluasiSyarat(spek.syarat, status, acak, d + 1, { n: 0, ini: m.kunci })) continue;
    const skor = spek.skor !== undefined ? angka(hitung(spek.skor, status, acak, d + 1, { n: 0, ini: m.kunci })) : m.nilai;
    hasil.push({ ...m, skor });
  }
  return hasil;
}
const selisihTeratas = (v) => {
  const u = [...v].sort((a, b) => b - a);
  return u.length ? u[0] - (u.length > 1 ? u[1] : 0) : 0;
};
/** Pilih satu indeks dari daftar skor: 'terbaik' (seri dipecah acak) atau 'acakSkor' (acak berbobot, skor <= 0 tidak pernah). -1 bila tak ada. */
function indeksPilih(skor, cara, acak) {
  if (!skor.length) return -1;
  if (cara === "terbaik") {
    const maks = Math.max(...skor);
    const seri = skor.map((v, j) => (v === maks ? j : -1)).filter((j) => j >= 0);
    return seri.length === 1 ? seri[0] : seri[Math.floor(acak() * seri.length)];
  }
  const bobot = skor.map((v) => (v > 0 ? v : 0)), total = bobot.reduce((q, w) => q + w, 0);
  if (!(total > 0)) return -1;
  let s = acak() * total;
  for (let j = 0; j < skor.length; j++) {
    if (s < bobot[j]) return j;
    s -= bobot[j];
  }
  return skor.length - 1;
}

/**
 * Perakit teks bersarang: {rakit:{teks, akar, skor?, syarat?, cara?, bidang?, kedalaman?}}.
 * Di dalam `teks` (ekspresi teks), tiap `#slot#` (atau `#slot|kapital#`) diganti satu anggota dari `akar.slot.*` yang dipilih
 * berskor (cara bawaan acakSkor; "@" = anggota itu), diambil dari bidang `bidang` (bawaan "teks"); teks itu sendiri boleh memuat
 * #slot# lagi, sedalam-dalamnya BATAS.rakit tingkat (lebih dari itu = galat, biasanya siklus). Slot tanpa kandidat jadi kosong dan
 * dicatat di jejak sebagai "lubang". Pengubah: kapital, besar, kecil. `tandai:{bidang,nilai}` (opsional, hanya di efek) menulis `nilai`
 * ke `bidang` anggota yang terpilih, sehingga `skor` bisa menurunkan skor anggota yang baru dipakai (anti-ulang). Hanya mengenal pola data, bukan isi apa pun.
 */
const PENGUBAH_RAKIT = { kapital: (s) => s.charAt(0).toUpperCase() + s.slice(1), besar: (s) => s.toUpperCase(), kecil: (s) => s.toLowerCase() };
function rakitTeks(r, status, acak, d, h) {
  if (!biasa(r) || r.teks === undefined || typeof r.akar !== "string") throw new Error("rakit butuh 'teks' dan 'akar' (teks), mis. rakit(\"#a#\", kamus)");
  const bidang = r.bidang ?? "teks", cara = r.cara ?? "acakSkor";
  const maks = Math.min(r.kedalaman === undefined ? BATAS.rakit : r.kedalaman, BATAS.rakit);
  if (cara !== "terbaik" && cara !== "acakSkor") throw new Error("rakit: 'cara' harus terbaik atau acakSkor");
  const buka = (teks, dalam) => String(teks).replace(/#(\w{1,64})(?:\|(\w+))?#/g, (_, slot, mod) => {
    if (dalam >= maks) throw new Error(`rakit: kedalaman melebihi ${maks} di slot "${slot}" (kemungkinan siklus)`);
    if (mod !== undefined && !PENGUBAH_RAKIT[mod]) throw new Error(`rakit: pengubah tidak dikenal "${mod}". Yang ada: ${Object.keys(PENGUBAH_RAKIT).join(", ")}`);
    const a = anggotaKumpulan({ pola: `${r.akar}.${slot}.*`, syarat: r.syarat, skor: r.skor === undefined ? 1 : r.skor }, status, acak, d + 1, h);
    const i = indeksPilih(a.map((m) => m.skor), cara, acak);
    if (status.jejak) status.jejak.catat({ jenis: "rakit", slot, jumlah: a.length, terpilih: i < 0 ? null : a[i].nama, lubang: i < 0 });
    if (i < 0) return "";
    if (r.tandai !== undefined) { // anti-ulang: catat "kapan terakhir dipakai" di anggota terpilih (nilai tetap: pembaca skor bisa menurunkan skornya)
      if (typeof status.tulis !== "function") throw new Error("rakit dengan 'tandai' hanya boleh dipakai di efek (menulis data), bukan di teks atau tampilan");
      status.tulis(`${a[i].kunci}.${r.tandai.bidang}`, hitung(r.tandai.nilai, status, acak, d + 1, h));
    }
    const isi = status.baca(`${a[i].kunci}.${bidang}`);
    const hasil = buka(isi === undefined || isi === null ? "" : isi, dalam + 1);
    return mod ? PENGUBAH_RAKIT[mod](hasil) : hasil;
  });
  const hasil = buka(hitung(r.teks, status, acak, d + 1, h), 0);
  if (hasil.length > BATAS.teks) throw new Error("rakit: hasil terlalu panjang");
  return hasil;
}
function kumpulan(x, status, acak, d, h) {
  if (x.kumpul !== undefined) {
    const k = x.kumpul;
    if (!biasa(k) || !OP_KUMPUL.has(k.op)) throw new Error(`kumpul: operator tidak dikenal: ${ringkas(k?.op)}. Yang ada: ${[...OP_KUMPUL].join(", ")}`);
    const a = anggotaKumpulan(k, status, acak, d, h);
    if (k.op === "hitung") return a.length;
    const v = a.map((m) => m.skor).filter((n) => n !== undefined).map(angka);
    if (k.op === "selisih") return selisihTeratas(v);
    if (!v.length) return 0;
    if (k.op === "jumlah") return v.reduce((p, q) => p + q, 0);
    if (k.op === "rata") return v.reduce((p, q) => p + q, 0) / v.length;
    return k.op === "maks" ? Math.max(...v) : Math.min(...v);
  }
  const p = x.pilih, cara = biasa(p) ? p.cara ?? "terbaik" : null;
  if (!biasa(p) || p.skor === undefined || (cara !== "terbaik" && cara !== "acakSkor")) throw new Error("pilih butuh 'pola', 'skor', dan cara 'terbaik' atau 'acakSkor'");
  const semua = anggotaKumpulan(p, status, acak, d, h);
  const a = semua.filter((m) => m.skor !== undefined);
  const skor = a.map((m) => m.skor);
  const i = indeksPilih(skor, cara, acak);
  if (status.jejak) {
    const atas = a.map((m) => ({ id: m.nama, skor: m.skor })).sort((q, w) => w.skor - q.skor).slice(0, 10);
    status.jejak.catat({ jenis: "pilih", pola: semua.pola, cara, jumlah: a.length, kandidat: atas, terpilih: i < 0 ? null : a[i].nama, selisih: selisihTeratas(skor) });
  }
  return i < 0 ? null : p.hasil === "kunci" ? a[i].kunci : a[i].nama;
}

/** Memeriksa daftar [[nilai, bobot], ...]. Mengembalikan teks galat, atau null bila sah. */
function cekBerbobot(d) {
  if (!Array.isArray(d) || d.length === 0) return "acakBerbobot butuh daftar [[nilai, bobot], ...] yang tidak kosong";
  if (d.length > BATAS.daftar) return `acakBerbobot terlalu panjang (maksimal ${BATAS.daftar} pilihan)`;
  let total = 0;
  for (let i = 0; i < d.length; i++) {
    const p = d[i];
    if (!Array.isArray(p) || p.length !== 2) return `acakBerbobot: pilihan #${i + 1} harus berbentuk [nilai, bobot]`;
    if (p[0] === null || !primitif(p[0])) return `acakBerbobot: nilai pilihan #${i + 1} harus angka, teks, atau benar/salah`;
    if (typeof p[1] !== "number" || !Number.isFinite(p[1]) || p[1] < 0) return `acakBerbobot: bobot pilihan #${i + 1} harus angka 0 atau lebih`;
    total += p[1];
  }
  if (!(total > 0)) return "acakBerbobot: total bobot harus lebih dari 0";
  return null;
}
function pilihBerbobot(d, acak) {
  const galat = cekBerbobot(d);
  if (galat) throw new Error(galat);
  const total = d.reduce((a, p) => a + p[1], 0);
  let r = acak() * total, terakhir = null;
  for (const [v, b] of d) {
    if (b <= 0) continue;
    terakhir = v;
    if (r < b) return v;
    r -= b;
  }
  return terakhir; // jaga-jaga pembulatan desimal
}

/** Ekspresi: nilai tetap | {dari:"var"} | {panjang:"daftar"} | {acak:[a,b]} | {acakBerbobot:[[nilai,bobot],..]} | {hitung:[op,a,b]} */
function hitung(x, status, acak = Math.random, d = 0, h = { n: 0 }) {
  jaga(d, h);
  if (x === null || typeof x === "boolean" || typeof x === "string") return x;
  if (typeof x === "number") {
    if (!Number.isFinite(x)) throw new Error("Angka tidak valid");
    return x;
  }
  if (!biasa(x)) throw new Error(`Ekspresi tidak dikenal: ${ringkas(x)}`);
  const r = (y) => hitung(y, status, acak, d + 1, h);
  if (x.dari !== undefined) return status.baca(kunciDari(x.dari, status, acak, d, h));
  if (x.kumpul !== undefined || x.pilih !== undefined) return kumpulan(x, status, acak, d, h);
  if (x.anggota !== undefined) { // nama / alamat penuh anggota kumpulan yang sedang diproses ("@nama", "@kunci")
    if (h.ini === undefined) throw new Error('"@nama" dan "@kunci" hanya boleh dipakai di dalam kumpulan, untuk setiap, atau pilihan dinamis');
    return x.anggota === "kunci" ? h.ini : h.ini.split(".").pop();
  }
  if (x.rakit !== undefined) return rakitTeks(x.rakit, status, acak, d, h);
  if (x.panjang !== undefined) {
    const v = status.baca(kunciDari(x.panjang, status, acak, d, h));
    return Array.isArray(v) || typeof v === "string" ? v.length : 0;
  }
  if (x.acak !== undefined) {
    const [a, b] = Array.isArray(x.acak) ? x.acak : [];
    if (!Number.isInteger(a) || !Number.isInteger(b) || a > b || b - a > 1e6) throw new Error(`Rentang acak tidak valid: ${ringkas(x.acak)}`);
    return a + Math.floor(acak() * (b - a + 1));
  }
  if (x.acakBerbobot !== undefined) return pilihBerbobot(x.acakBerbobot, acak);
  if (x.jepit !== undefined) {
    if (!Array.isArray(x.jepit) || x.jepit.length !== 3) throw new Error("'jepit' harus [nilai, bawah, atas]");
    const [v, lo, hi] = x.jepit.map((y) => angka(r(y)));
    if (lo > hi) throw new Error("jepit: batas bawah lebih besar dari batas atas");
    return Math.min(Math.max(v, lo), hi);
  }
  if (x.terbaik !== undefined || x.acakSkor !== undefined) {
    // Sistem skor: tiap opsi [nilai, skor]; skor dihitung dari status saat ini.
    const nama = x.terbaik !== undefined ? "terbaik" : "acakSkor";
    const opsi = x[nama];
    if (!Array.isArray(opsi) || opsi.length === 0 || opsi.length > BATAS.daftar) throw new Error(`${nama} butuh daftar [nilai, skor] yang tidak kosong`);
    const skor = opsi.map((o) => {
      if (!Array.isArray(o) || o.length !== 2) throw new Error(`${nama}: tiap opsi harus [nilai, skor]`);
      return angka(r(o[1]));
    });
    if (nama === "terbaik") {
      const maks = Math.max(...skor);
      const seri = skor.map((v, i) => (v === maks ? i : -1)).filter((i) => i >= 0);
      const i = seri.length === 1 ? seri[0] : seri[Math.floor(acak() * seri.length)]; // seri dipecah dengan acak
      const hasil = r(opsi[i][0]);
      if (status.jejak) status.jejak.catat({ jenis: "terbaik", kandidat: opsi.slice(0, 10).map((o, j) => ({ id: ringkas(o[0]), skor: skor[j] })), terpilih: ringkas(hasil), selisih: selisihTeratas(skor) });
      return hasil;
    }
    const bobot = skor.map((v) => (v > 0 ? v : 0));
    const total = bobot.reduce((a, b) => a + b, 0);
    if (!(total > 0)) throw new Error("acakSkor: semua skor 0 atau negatif, tidak ada yang bisa dipilih");
    let t = acak() * total, pilih = opsi.length - 1;
    for (let i = 0; i < opsi.length; i++) {
      if (t < bobot[i]) { pilih = i; break; }
      t -= bobot[i];
    }
    const hasil = r(opsi[pilih][0]);
    if (status.jejak) status.jejak.catat({ jenis: "acakSkor", kandidat: opsi.slice(0, 10).map((o, j) => ({ id: ringkas(o[0]), skor: skor[j] })), terpilih: ringkas(hasil), selisih: selisihTeratas(skor) });
    return hasil;
  }
  if (x.hitung !== undefined) {
    if (!Array.isArray(x.hitung)) throw new Error("'hitung' harus berupa daftar [op, a, b]");
    const [op, a, b] = x.hitung;
    const f = OP_HITUNG.get(op);
    if (!f) throw new Error(`Operator hitung tidak dikenal: ${ringkas(op)}`);
    const hasil = f(r(a), b === undefined ? undefined : r(b));
    if (typeof hasil === "number" && !Number.isFinite(hasil)) throw new Error("Hasil hitung tidak valid");
    return hasil;
  }
  throw new Error(`Ekspresi tidak dikenal: ${ringkas(x)}`);
}

/** Contoh: { dan:[ {kunci:"emas",op:">=",nilai:5}, {punya:"surat"} ] }; {kiri:{dari:"a"},op:"<",kanan:{dari:"b"}} */
function evaluasiSyarat(s, status, acak = Math.random, d = 0, h = { n: 0 }) {
  if (s === undefined || s === null) return true;
  jaga(d, h);
  if (!biasa(s)) throw new Error(`Syarat tidak valid: ${ringkas(s)}`);
  const re = (y) => evaluasiSyarat(y, status, acak, d + 1, h);
  if (Array.isArray(s.dan)) return s.dan.every(re);
  if (Array.isArray(s.atau)) return s.atau.some(re);
  if (s.bukan !== undefined) return !re(s.bukan);
  if (s.punya !== undefined) return status.punya(s.punya, s.di);
  if (s.benar !== undefined) return Boolean(hitung(s.benar, status, acak, d + 1, h));
  if (s.peluang !== undefined) return acak() * 100 < angka(hitung(s.peluang, status, acak, d + 1, h)); // peluang dalam persen
  const banding = OP_BANDING.get(s.op);
  if (!banding) throw new Error(`Syarat tidak dikenal: ${ringkas(s)}`);
  const kiri = s.kiri !== undefined ? s.kiri : { dari: s.kunci };
  const kanan = s.kanan !== undefined ? s.kanan : s.nilai;
  return banding(hitung(kiri, status, acak, d + 1, h), hitung(kanan, status, acak, d + 1, h));
}

/**
 * Efek: {kunci,op,nilai} | {item,di?} | {buang,di?} | {jika,maka?,lain?} | {pergi}
 * Mengembalikan { pergi } bila ada perintah pindah scene (efek sesudahnya dilewati).
 */

Object.assign(MesinD, {kandidatIndeks, urut, OP_BANDING, angka, OP_HITUNG, OP_EFEK, jaga, kunciDari, OP_KUMPUL, anggotaKumpulan, selisihTeratas, indeksPilih, rakitTeks, kumpulan, cekBerbobot, pilihBerbobot, hitung, evaluasiSyarat});
})();
