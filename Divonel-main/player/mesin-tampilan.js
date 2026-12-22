/* ═══ player/mesin-tampilan.js — Templat teks, tema (daftar putih), skema elemen tampilan. ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: KUNCI_TERLARANG, biasa, primitif (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {KUNCI_TERLARANG, biasa, primitif} = MesinD;
function isiTemplat(teks, status, ini) {
  return String(teks).replace(/\{([^{}\n]{1,64})\}/g, (_, k) => {
    try {
      k = k.trim();
      if (k === "@nama" || k === "@kunci") { if (ini === undefined) return ""; return k === "@kunci" ? ini : ini.split(".").pop(); }
      if (k === "@" || k.startsWith("@.")) { if (ini === undefined) return ""; k = ini + k.slice(1); } // "@" = anggota yang sedang diproses (pilihan dinamis)
      const v = status.baca(k);
      if (v === undefined || v === null) return "";
      if (biasa(v)) return "";
      return Array.isArray(v) ? v.join(", ") : String(v);
    } catch {
      return "";
    }
  });
}

// ───────────────────────── Tema (daftar putih) ─────────────────────────

// Hanya #rgb atau #rrggbb. Tanpa kanal alfa, agar teks tidak bisa dibuat transparan/tak terlihat.
const WARNA = (v) => typeof v === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v);
const dalam = (a, b) => (v) => typeof v === "number" && Number.isFinite(v) && v >= a && v <= b;

const TOKEN_TEMA = {
  warnaLatar: WARNA,
  warnaTeks: WARNA,
  warnaAksen: WARNA,
  font: (v) => ["serif", "sans-serif", "monospace"].includes(v),
  ukuranTeks: dalam(12, 32),
  jarakBaris: dalam(1, 2.5),
  lebarKolom: dalam(280, 900),
  radius: dalam(0, 24),
};

function luminans(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Rasio kontras WCAG antara dua warna hex (1 sampai 21). */
function kontras(a, b) {
  const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Hanya token dikenal bernilai valid yang lolos. Alasan penolakan ditambahkan ke `laporan`. */
function bersihkanTema(tema, laporan = []) {
  const hasil = {};
  if (tema === undefined || tema === null) return hasil;
  if (!biasa(tema)) {
    laporan.push("tema harus objek");
    return hasil;
  }
  for (const token of Object.keys(tema)) {
    if (!Object.hasOwn(TOKEN_TEMA, token)) laporan.push(`token tema tidak dikenal: ${token}`);
    else if (!TOKEN_TEMA[token](tema[token])) laporan.push(`nilai token "${token}" tidak valid`);
    else hasil[token] = tema[token];
  }
  return hasil;
}

// ───────────────────── Elemen tampilan (skema) ─────────────────────

const PERAN = ["biasa", "penting", "peringatan", "bisik"];
const str = (n) => (v) => typeof v === "string" && v.length <= n;
const idOk = (v) => (typeof v === "string" && v.length > 0 && v.length <= 64) || Number.isInteger(v);
const nilaiOk = (v) => typeof v === "number" && Number.isFinite(v);

function dariSkema({ wajib = {}, opsional = {} }) {
  return (e) => {
    for (const k of Object.keys(e)) {
      if (k !== "jenis" && !Object.hasOwn(wajib, k) && !Object.hasOwn(opsional, k)) return `bidang tak dikenal "${k}"`;
    }
    for (const [k, cek] of Object.entries(wajib)) if (!Object.hasOwn(e, k) || !cek(e[k])) return `bidang "${k}" wajib dan harus valid`;
    for (const [k, cek] of Object.entries(opsional)) if (Object.hasOwn(e, k) && !cek(e[k])) return `bidang "${k}" tidak valid`;
    return null;
  };
}

function dataBiasa(v, d = 0) {
  if (primitif(v)) return true;
  if (d > 4) return false;
  if (Array.isArray(v)) return v.length <= 200 && v.every((x) => dataBiasa(x, d + 1));
  if (biasa(v)) {
    const k = Object.keys(v);
    return k.length <= 50 && k.every((n) => !KUNCI_TERLARANG.has(n) && dataBiasa(v[n], d + 1));
  }
  return false;
}
const cekBebas = (e) => (dataBiasa(e) ? null : "isi elemen harus data biasa (tanpa fungsi/objek aneh)");

const ELEMEN_DASAR = {
  judul: dariSkema({ wajib: { isi: str(500) }, opsional: { peran: (v) => PERAN.includes(v) } }),
  teks: dariSkema({ wajib: { isi: str(20000) }, opsional: { peran: (v) => PERAN.includes(v) } }),
  pilihan: dariSkema({ wajib: { id: idOk, label: str(500) }, opsional: { nonaktif: (v) => typeof v === "boolean", lapis: str(20), alasan: str(300) } }),
  bar: dariSkema({ wajib: { label: str(100), nilai: (v) => nilaiOk(v) && v >= 0, maks: (v) => nilaiOk(v) && v > 0 } }),
  log: dariSkema({ wajib: { baris: (v) => Array.isArray(v) && v.length <= 50 && v.every(str(500)) } }),
};


Object.assign(MesinD, {isiTemplat, WARNA, dalam, TOKEN_TEMA, luminans, kontras, bersihkanTema, PERAN, str, idOk, nilaiOk, dariSkema, dataBiasa, cekBebas, ELEMEN_DASAR});
})();
