/* ═══ player/mesin-status.js — Status bersarang (buatStatus): kunci bertitik, data tetap, indeks, potret. ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: KUNCI_TERLARANG, BATAS, biasa, ringkas, primitif, cekKunci, validasiNilai (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {KUNCI_TERLARANG, BATAS, biasa, ringkas, primitif, cekKunci, validasiNilai} = MesinD;
// ───────────────────────── Status bersama ─────────────────────────

function buatStatus(awal = {}, tetap = null) {
  // Penyimpanan datar dengan kunci berjalur ("grup.a.nilai"): format simpanan lama tetap berlaku,
  // sedangkan baca("grup") mengembalikan pohon bersarang.
  let data = Object.create(null); // tanpa prototipe: kebal polusi prototipe
  let jumlah = 0;
  // Indeks awalan: berapa nilai di bawah tiap kelompok (mis. "daftar" -> 12). Supaya cek "apakah ini kelompok" tidak memindai
  // semua kunci tiap kali menulis (tanpa ini, membuat 10.000 nilai butuh puluhan detik).
  const induk = new Map();
  // INDEKS: kelompok -> himpunan semua kunci nilai (di status biasa) di bawahnya. Dengan ini mencari anggota, menghapus kelompok,
  // dan membaca anak tidak menyisir seluruh status: waktunya mengikuti jumlah yang dicari, bukan jumlah semua nilai.
  const idx = new Map();
  // ANAK: kelompok ("" = akar) -> himpunan nama anak langsung (nilai maupun subkelompok) di status biasa. Dipakai pola "*" agar
  // mencari anggota tidak perlu memecah/menyisir kunci. `versiStruktur` naik tiap ada nama anak yang muncul/hilang.
  const anakData = new Map();
  let versiStruktur = 0;
  const hitungInduk = (k, d) => {
    for (let i = k.indexOf("."); i >= 0; i = k.indexOf(".", i + 1)) {
      const a = k.slice(0, i), n = (induk.get(a) || 0) + d;
      if (n > 0) induk.set(a, n);
      else induk.delete(a);
      let s = idx.get(a);
      if (d > 0) { if (!s) idx.set(a, (s = new Set())); s.add(k); }
      else if (s) { s.delete(k); if (!s.size) idx.delete(a); }
    }
    let induknya = "", mulai = 0;
    for (let i = k.indexOf(".");; i = k.indexOf(".", i + 1)) {
      const akhir = i < 0 ? k.length : i, nama = k.slice(mulai, akhir), jalur = k.slice(0, akhir);
      let s = anakData.get(induknya);
      if (d > 0) {
        if (!s) anakData.set(induknya, (s = new Set()));
        if (!s.has(nama)) { s.add(nama); versiStruktur++; }
      } else if (s && s.has(nama) && !(jalur in data) && !induk.has(jalur)) {
        s.delete(nama); versiStruktur++;
        if (!s.size) anakData.delete(induknya);
      }
      if (i < 0) break;
      induknya = jalur; mulai = i + 1;
    }
  };
  // DATA TETAP: katalog yang tidak berubah saat bermain (mis. daftar role/skill ribuan baris). Hanya-baca, dibaca lewat alamat
  // yang sama, TIDAK ikut potret/simpanan dan tidak dihitung ke batas `variabel`. Menulis ke alamat data tetap membuat NILAI
  // TIMPAAN di status biasa (copy-on-write); kelompok data tetap tidak bisa dihapus/ditimpa utuh.
  const T = Object.create(null);
  const tInduk = new Map();
  const tAnak = new Map(); // kelompok data tetap -> nama anak langsung
  let tKunci = [];
  const tAda = (k) => k in T || tInduk.has(k);
  const tAwal = (awalan) => {          // indeks pertama di tKunci yang >= awalan (pencarian biner)
    let lo = 0, hi = tKunci.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (tKunci[m] < awalan) lo = m + 1;
      else hi = m;
    }
    return lo;
  };
  const tRentang = (awalan, f) => {    // semua kunci data tetap berawalan `awalan`
    for (let i = tAwal(awalan); i < tKunci.length && tKunci[i].startsWith(awalan); i++) f(tKunci[i]);
  };
  const pendengar = new Set();
  const kabar = (k, v, l) => {
    for (const f of [...pendengar]) f(k, v, l);
  };
  const sama = (a, b) =>
    a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]));
  const turunan = (k) => {
    const awalan = k + ".";
    return [...(idx.get(k) || [])];
  };
  const pohon = (k) => {
    const awalan = k + ".";
    let akar;
    const taruh = (n, v) => {
      akar = akar || Object.create(null);
      const ruas = n.slice(awalan.length).split(".");
      let o = akar;
      for (let i = 0; i < ruas.length - 1; i++) o = o[ruas[i]] = o[ruas[i]] || Object.create(null);
      o[ruas[ruas.length - 1]] = Array.isArray(v) ? [...v] : v;
    };
    tRentang(awalan, (n) => taruh(n, n in data ? data[n] : T[n]));   // data tetap (dengan timpaan)
    for (const n of idx.get(k) || []) if (!(n in T)) taruh(n, data[n]); // nilai baru di status
    return akar;
  };
  const ratakan = (k, v, keluar, d) => {
    if (d > BATAS.tingkat) throw new Error(`Objek status terlalu bersarang: "${k}"`);
    if (biasa(v)) {
      for (const [n, x] of Object.entries(v)) ratakan(`${k}.${n}`, x, keluar, d + 1);
    } else keluar.push([cekKunci(k), validasiNilai(v, k)]);
  };
  // INDEKS NILAI: untuk pertanyaan "anggota mana dari A.* yang bidang-f-nya bernilai v" (mis. yang aktif) tanpa menyisir semua anggota.
  // Dibuat malas saat pertama ditanya, lalu dirawat di setiap perubahan nilai. Hasil identik dengan menyaring seluruh anggota.
  const indeksNilai = new Map(); // "A|f" -> { A, f, ujung, peta: Map(kunciNilai -> Set(nama)), balik: Map(nama -> kunciNilai), jumlah }
  const kunciNilai = (v) => (typeof v === "string" ? "s:" + v : typeof v === "number" ? "n:" + v : v === null ? "z" : typeof v === "boolean" ? "b:" + v : null);
  const nilaiEfektif = (k) => (k in data ? data[k] : T[k]);
  const indeksPasang = (ix, nama) => {
    const v = nilaiEfektif(ix.A + "." + nama + ix.ujung), kn = v === undefined ? null : kunciNilai(v);
    const lamaKn = ix.balik.get(nama);
    if (lamaKn === kn || (lamaKn === undefined && kn === null)) return;
    if (lamaKn !== undefined) {
      const s = ix.peta.get(lamaKn);
      if (s) { s.delete(nama); if (!s.size) ix.peta.delete(lamaKn); }
      ix.balik.delete(nama);
    }
    if (kn !== null) {
      let s = ix.peta.get(kn);
      if (!s) ix.peta.set(kn, (s = new Set()));
      s.add(nama);
      ix.balik.set(nama, kn);
    }
  };
  const indeksUbah = (k) => {
    if (!indeksNilai.size) return;
    for (const ix of indeksNilai.values()) {
      if (!k.endsWith(ix.ujung) || !k.startsWith(ix.A + ".")) continue;
      const nama = k.slice(ix.A.length + 1, k.length - ix.ujung.length);
      if (nama !== "" && !nama.includes(".")) indeksPasang(ix, nama);
    }
  };
  /** Anggota A.* dengan bidang f == v, dalam bentuk yang sama dengan cocok("A.*"); null bila tak bisa dijawab lewat indeks
   *  (nilai bukan primitif, atau ada anggota yang tak punya bidang itu: biarkan penyaringan penuh yang melaporkannya). */
  const cocokDengan = (A, f, v) => {
    const kn = kunciNilai(v);
    if (kn === null || typeof A !== "string" || A === "" || A.includes("*") || typeof f !== "string" || f === "" || f.includes(".") || f.includes("*")) return null;
    const kk = A + "|" + f;
    let ix = indeksNilai.get(kk);
    if (!ix) {
      if (indeksNilai.size >= 16) indeksNilai.clear();
      ix = { A, f, ujung: "." + f, peta: new Map(), balik: new Map() };
      for (const nama of anakNama(A) || []) indeksPasang(ix, nama);
      indeksNilai.set(kk, ix);
    }
    const semua = anakNama(A);
    if (!semua) return []; // tak ada anggota sama sekali
    if (ix.balik.size !== semua.size) return null; // ada anggota tanpa bidang itu (atau bukan kelompok)
    const s = ix.peta.get(kn);
    if (!s) return [];
    return [...s].sort().map((nama) => ({ kunci: A + "." + nama, bagian: [nama], nama, nilai: nilaiEfektif(A + "." + nama) }));
  };
  const hapusKunci = (n) => {
    const lama = data[n];
    delete data[n];
    jumlah--;
    hitungInduk(n, -1);
    indeksUbah(n);
    kabar(n, undefined, lama);
  };
  const tulisDaun = (k, v) => {
    v = validasiNilai(v, k);
    for (let i = k.indexOf("."); i >= 0; i = k.indexOf(".", i + 1)) {
      const induk = k.slice(0, i);
      if (induk in data || induk in T) throw new Error(`"${induk}" sudah berisi nilai, bukan kelompok, jadi "${k}" tidak bisa dibuat`);
    }
    if (tInduk.has(k)) throw new Error(`"${k}" adalah kelompok data tetap: tidak bisa ditimpa utuh, tulis ke nilai di dalamnya satu per satu`);
    if (induk.has(k)) for (const n of turunan(k)) hapusKunci(n); // menimpa kelompok dengan satu nilai
    if (!(k in data)) {
      if (jumlah >= BATAS.variabel) throw new Error(`Terlalu banyak nilai (maksimal ${BATAS.variabel} di seluruh cerita)`);
      jumlah++;
      hitungInduk(k, 1);
    }
    const lama = data[k];
    data[k] = v;
    indeksUbah(k);
    if (!sama(lama, v)) kabar(k, v, lama);
  };

  // Membangun data tetap (setelah ratakan tersedia).
  if (tetap) {
    const daun = [];
    for (const [k, v] of Object.entries(tetap)) ratakan(k, v, daun, 0);
    if (daun.length > BATAS.tetap) throw new Error(`Terlalu banyak data tetap (maksimal ${BATAS.tetap})`);
    for (const [k, v] of daun) {
      T[k] = v;
      for (let i = k.indexOf("."); i >= 0; i = k.indexOf(".", i + 1)) {
        const a = k.slice(0, i);
        tInduk.set(a, (tInduk.get(a) || 0) + 1);
      }
    }
    for (const a of tInduk.keys()) if (a in T) throw new Error(`Data tetap: "${a}" tidak bisa jadi nilai sekaligus kelompok`);
    tKunci = Object.keys(T).sort();
    tAnak.clear();
    for (const k of tKunci) {
      let induknya = "", mulai = 0;
      for (let i = k.indexOf(".");; i = k.indexOf(".", i + 1)) {
        const akhir = i < 0 ? k.length : i;
        let s = tAnak.get(induknya);
        if (!s) tAnak.set(induknya, (s = new Set()));
        s.add(k.slice(mulai, akhir));
        if (i < 0) break;
        induknya = k.slice(0, akhir); mulai = i + 1;
      }
    }
    versiStruktur++;
  }

  // Kumpulan: pola dengan "*" (mis. "daftar.*" atau "daftar.*.nilai"); tiap "*" cocok dengan satu ruas.
  // Hasil terurut menurut nama (deterministik). `nama` = ruas yang cocok dengan "*" terakhir.
  // Nama anak langsung sebuah kelompok, gabungan status biasa dan data tetap (tanpa duplikat).
  const anakNama = (jalur) => {
    const a = anakData.get(jalur), b = tAnak.get(jalur);
    if (!b) return a;
    if (!a) return b;
    return new Set([...a, ...b]);
  };
  const cacheDaftar = new Map(); // pola -> { v: versiStruktur, daftar } (hanya kunci dan bagian; nilai selalu dibaca segar)
  const susunDaftar = (pola, p) => {
    const hasil = [];
    const bag = [];
    const jalan = (i, jalur) => {
      if (i === p.length) {
        if (jalur in data || jalur in T || induk.has(jalur) || tInduk.has(jalur)) {
          hasil.push({ kunci: jalur, bagian: [...bag], nama: bag.length ? bag[bag.length - 1] : jalur.slice(jalur.lastIndexOf(".") + 1) });
          if (hasil.length > BATAS.anggota) throw new Error(`Pola "${pola}" cocok dengan terlalu banyak anggota (maksimal ${BATAS.anggota})`);
        }
        return;
      }
      const seg = p[i];
      if (seg === "*") {
        const ns = anakNama(jalur);
        if (!ns) return;
        for (const n of ns) {
          if (i === 0 && n[0] === "_") continue; // nilai bawaan mesin (_tick, _jam, ...) bukan anggota kumpulan akar
          bag.push(n);
          jalan(i + 1, jalur === "" ? n : jalur + "." + n);
          bag.pop();
        }
      } else jalan(i + 1, jalur === "" ? seg : jalur + "." + seg);
    };
    jalan(0, "");
    return hasil.sort((x, y) => (x.kunci < y.kunci ? -1 : x.kunci > y.kunci ? 1 : 0));
  };
  const cocokPola = (pola) => {
    if (typeof pola !== "string" || pola === "" || pola.length > BATAS.jalur) throw new Error(`Pola tidak valid: ${ringkas(pola)}`);
    let c = cacheDaftar.get(pola);
    if (!c || c.v !== versiStruktur) {
      const p = pola.split(".");
      if (p.length > BATAS.tingkat) throw new Error(`Pola terlalu bersarang: ${ringkas(pola)}`);
      for (const x of p) {
        if (x === "" || x.length > BATAS.kunci || x !== x.trim() || KUNCI_TERLARANG.has(x) || (x.includes("*") && x !== "*")) throw new Error(`Pola tidak valid: ${ringkas(pola)}`);
      }
      c = { v: versiStruktur, daftar: susunDaftar(pola, p) };
      if (cacheDaftar.size >= 500) cacheDaftar.clear();
      cacheDaftar.set(pola, c);
    }
    return c.daftar.map((m) => {
      const v = m.kunci in data ? data[m.kunci] : T[m.kunci];
      return { kunci: m.kunci, bagian: [...m.bagian], nama: m.nama, nilai: Array.isArray(v) ? [...v] : v };
    });
  };
  // Jejak alasan: catatan keputusan (pilihan berskor, aturan yang jalan). Hanya pengamatan, tidak ikut simpanan.
  const jejakData = [];
  const aturanHitung = Object.create(null);
  const jejak = {
    catat(e) {
      const t = data["_tick"];
      jejakData.push({ tick: typeof t === "number" ? t : 0, ...e });
      if (jejakData.length > BATAS.jejak) jejakData.shift();
    },
    hitungAturan(nama, terpicu) {
      const a = (aturanHitung[nama] = aturanHitung[nama] || { terpicu: 0, dilewati: 0 });
      if (terpicu) a.terpicu++;
      else a.dilewati++;
    },
    daftar: () => JSON.parse(JSON.stringify(jejakData)),
    aturan: () => JSON.parse(JSON.stringify(aturanHitung)),
    bersihkan() {
      jejakData.length = 0;
      for (const k of Object.keys(aturanHitung)) delete aturanHitung[k];
    },
  };

  const status = {
    cocok: cocokPola,
    cocokDengan,
    jejak,
    /** Jumlah nilai: berubah (status, kena batas, ikut simpanan) dan tetap (katalog hanya-baca). */
    ukuran: () => ({ berubah: jumlah, tetap: tKunci.length }),
    baca(k) {
      cekKunci(k);
      let v = data[k];
      if (v === undefined) v = T[k];
      if (v === undefined) {
        const p = pohon(k);
        if (p !== undefined) return p;
        // simpanan lama menyimpan "a.b" sebagai "a_b"
        if (k.includes(".")) v = data[k.replace(/\./g, "_")];
      }
      return Array.isArray(v) ? [...v] : v;
    },
    tulis(k, v) {
      cekKunci(k);
      if (biasa(v)) {
        if (tAda(k)) throw new Error(`"${k}" adalah data tetap: tidak bisa ditimpa utuh, tulis ke nilai di dalamnya satu per satu`);
        const daun = [];
        ratakan(k, v, daun, 0);
        if (k in data || induk.has(k)) status.hapus(k);
        for (const [n, x] of daun) tulisDaun(n, x);
      } else tulisDaun(k, v);
    },
    ada(k) {
      cekKunci(k);
      return k in data || induk.has(k) || tAda(k);
    },
    /** Menghapus satu nilai atau seluruh kelompok. true bila ada yang terhapus. */
    hapus(k) {
      cekKunci(k);
      const semua = [...(k in data ? [k] : []), ...(induk.has(k) ? turunan(k) : [])];
      if (!semua.length && tAda(k)) throw new Error(`"${k}" adalah data tetap: tidak bisa dihapus (hanya nilai yang sudah ditimpa yang bisa dikembalikan)`);
      for (const n of semua) hapusKunci(n); // pada data tetap ini hanya membuang timpaan: nilai asli muncul lagi
      return semua.length > 0;
    },
    /** Nama anak langsung dari sebuah kelompok ("" = tingkat paling atas). */
    anak(k = "") {
      if (k !== "") cekKunci(k);
      const awalan = k === "" ? "" : k + ".";
      const nama = new Set();
      for (const n of anakNama(k) || []) nama.add(n);
      return [...nama].sort();
    },
    daftar(nama) {
      const v = status.baca(nama);
      if (v === undefined || v === null) return [];
      if (!Array.isArray(v)) throw new Error(`"${nama}" bukan daftar`);
      return v;
    },
    punya(item, daftar = "inventaris") {
      const v = status.baca(daftar);
      return Array.isArray(v) && v.includes(item);
    },
    tambahItem(item, daftar = "inventaris") {
      if (!primitif(item) || item === null) throw new Error(`Item tidak valid: ${ringkas(item)}`);
      status.tulis(daftar, [...status.daftar(daftar), item]);
    },
    hapusItem(item, daftar = "inventaris") {
      const l = status.daftar(daftar);
      const i = l.indexOf(item);
      if (i < 0) return false;
      l.splice(i, 1);
      status.tulis(daftar, l);
      return true;
    },
    dengar(f) {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    potret() {
      return JSON.parse(JSON.stringify(data));
    },
    /** Atomik: semua divalidasi dulu; bila ada yang salah, status lama tidak berubah. */
    pulihkan(p) {
      if (!biasa(p)) throw new Error("Potret status harus objek");
      const baru = Object.create(null);
      let n = 0;
      for (const [k, v] of Object.entries(p)) {
        cekKunci(k);
        baru[k] = validasiNilai(v, k);
        n++;
      }
      if (n > BATAS.variabel) throw new Error(`Terlalu banyak nilai (maksimal ${BATAS.variabel} di seluruh cerita)`);
      const lamaData = data; // tidak disalin: objek lama dibuang dari status, jadi aman dipegang jurnal untuk pembatalan
      data = baru;
      jumlah = n;
      induk.clear();
      idx.clear();
      anakData.clear();
      indeksNilai.clear();
      for (const k of Object.keys(baru)) hitungInduk(k, 1);
      kabar("*", undefined, lamaData);
    },
    /** Membatalkan SATU perubahan dari jurnal (dipanggil berurutan dari yang terbaru), tanpa kabar. k "*" = pemulihan penuh. */
    balikEntri(k, lama) {
      if (k === "*") {
        data = lama;
        jumlah = Object.keys(lama).length;
        induk.clear();
        idx.clear();
        anakData.clear();
        indeksNilai.clear();
        for (const n of Object.keys(lama)) hitungInduk(n, 1);
      } else if (lama === undefined) {
        if (k in data) { delete data[k]; jumlah--; hitungInduk(k, -1); indeksUbah(k); }
      } else {
        if (!(k in data)) { jumlah++; hitungInduk(k, 1); }
        data[k] = Array.isArray(lama) ? [...lama] : lama;
        indeksUbah(k);
      }
    },
    /** Memberi tahu pendengar sekali setelah rangkaian balikEntri. */
    balikSelesai() { kabar("*", undefined, undefined); },
    /** Mengembalikan nilai ke keadaan sebelum sebuah aksi, hanya untuk kunci yang berubah (undo bertahap, tanpa potret penuh).
     *  `ubah`: Map kunci -> nilai lama (undefined = dulu tidak ada). Tidak memicu "berubah ..." (hanya satu kabar "*"). */
    pulihkanSelisih(ubah) {
      if (!(ubah instanceof Map)) throw new Error("pulihkanSelisih butuh Map kunci -> nilai lama");
      for (const [k] of ubah) if (ubah.get(k) === undefined && k in data) { delete data[k]; jumlah--; hitungInduk(k, -1); indeksUbah(k); } // buang yang dulu tak ada dulu
      for (const [k, lama] of ubah) {
        if (lama === undefined) continue;
        if (!(k in data)) { jumlah++; hitungInduk(k, 1); }
        data[k] = Array.isArray(lama) ? [...lama] : lama;
        indeksUbah(k);
      }
      kabar("*", undefined, undefined);
    },
  };
  for (const [k, v] of Object.entries(awal)) status.tulis(k, v);
  return status;
}


Object.assign(MesinD, {buatStatus});
})();
