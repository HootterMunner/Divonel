/* ═══ player/mesin-dasar.js — Batas, pembantu kecil, dan acak berbenih. ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: (tidak ada) (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
// ───────────────────────── Dasar dan batas ─────────────────────────

const KUNCI_TERLARANG = new Set(["__proto__", "constructor", "prototype"]);
const BATAS = { kunci: 64, teks: 10000, daftar: 1000, anggota: 5000, tetap: 200000, kedalaman: 16, simpul: 500, lompat: 50, variabel: 10000, putaran: 100, putaranTotal: 10000, jalur: 200, tingkat: 8, pancar: 100, jejak: 500, rakit: 4 };

const biasa = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const ringkas = (v) => {
  try {
    return String(JSON.stringify(v)).slice(0, 80);
  } catch {
    return String(v).slice(0, 80);
  }
};
const salin = (v) => JSON.parse(JSON.stringify(v));
const primitif = (v) =>
  v === null ||
  typeof v === "boolean" ||
  (typeof v === "number" && Number.isFinite(v)) ||
  (typeof v === "string" && v.length <= BATAS.teks);

const kunciSah = new Set(); // memo: cekKunci murni, hasil sah tidak perlu dihitung ulang
function cekKunci(k) {
  if (kunciSah.has(k)) return k;
  if (typeof k !== "string" || k === "" || k.length > BATAS.jalur || k !== k.trim() || /[\u0000-\u001f{}]/.test(k)) {
    throw new Error(`Kunci status tidak valid: ${ringkas(k)}`);
  }
  // Jalur bertitik ("grup.a.nilai") = status bersarang. Tiap ruas diperiksa sendiri.
  const ruas = k.split(".");
  if (ruas.length > BATAS.tingkat) throw new Error(`Kunci status terlalu bersarang (maksimal ${BATAS.tingkat} tingkat): ${ringkas(k)}`);
  for (const r of ruas) {
    if (r === "" || r.length > BATAS.kunci || r !== r.trim() || r.includes("*") || KUNCI_TERLARANG.has(r)) throw new Error(`Kunci status tidak valid: ${ringkas(k)}`);
  }
  if (kunciSah.size >= 100000) kunciSah.clear();
  kunciSah.add(k);
  return k;
}

function validasiNilai(v, k) {
  if (primitif(v)) return v;
  if (Array.isArray(v) && v.length <= BATAS.daftar && v.every(primitif)) return [...v];
  throw new Error(`Nilai status "${k}" tidak valid (hanya angka, teks, benar/salah, atau daftar sederhana)`);
}


// ───────────────────────── Acak berbenih ─────────────────────────

/** Pembangkit acak yang bisa diulang (mulberry32). Benih angka atau teks. keadaan()/pulihkan(n) agar ikut tersimpan. */
function acakBenih(benih) {
  let a;
  if (typeof benih === "number" && Number.isFinite(benih)) a = Math.floor(benih) >>> 0;
  else if (typeof benih === "string") {
    a = 2166136261; // FNV-1a
    for (let i = 0; i < benih.length; i++) a = Math.imul(a ^ benih.charCodeAt(i), 16777619) >>> 0;
  } else throw new Error("Benih acak harus angka atau teks");
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.keadaan = () => a | 0;
  f.pulihkan = (n) => {
    a = n | 0;
  };
  return f;
}


Object.assign(MesinD, {KUNCI_TERLARANG, BATAS, biasa, ringkas, salin, primitif, cekKunci, validasiNilai, acakBenih});
})();
