/* ═══ player/mesin-teks.js — Modul 1: teks dasar. ═══
   Bagian dari mesin (dipecah dari mesin.js). Memakai: biasa, ringkas, periksaSyarat, periksaEfek, isiTemplat, PERAN, anggotaKumpulan, hitung (dari bagian sebelumnya lewat MesinD).
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
(()=>{
const {biasa, ringkas, periksaSyarat, periksaEfek, isiTemplat, PERAN, anggotaKumpulan, hitung} = MesinD;
// ───────────────────────── Modul 1: teks dasar ─────────────────────────


/* Pilihan dinamis: scene.pilihanDari = [{pola, syarat?, utamakan?, maks?, label, efek?, ke?}]. Tiap anggota kumpulan `pola` yang lolos
   `syarat` menjadi satu pilihan (label memakai {@.isian}; efek berjalan dengan "@" = anggota itu). Urutan: skor `utamakan` tertinggi
   dulu (seri: urutan data). Hanya `maks` pertama tampil biasa; sisanya berlapis "lainnya". Deterministik (tanpa acak) agar tampilan
   dan penanganan klik selalu sepakat. id = "d<nomor pembangkit>|<alamat anggota>": mengikuti IDENTITAS anggota, bukan urutan, jadi
   klik pada tampilan basi tidak pernah mengenai anggota lain. */
const BATAS_DINAMIS = 200;
const tanpaAcak = () => { throw new Error("acak tidak boleh dipakai di pilihanDari (urutan harus tetap)"); };
function daftarDinamis(scene, status) {
  const hasil = [];
  (scene.pilihanDari ?? []).forEach((g, gi) => {
    const skorG = g.utamakan === undefined ? 1 : g.utamakan;
    // "buka": anggota yang lolos `syarat` tetapi tidak lolos `buka` tetap ditawarkan, namun nonaktif dengan alasan (terkunci).
    const bukaSet = g.buka === undefined ? null : new Set(anggotaKumpulan({ pola: g.pola, syarat: g.buka, skor: 1 }, status, tanpaAcak, 0, { n: 0 }).map((m) => m.kunci));
    const a = anggotaKumpulan({ pola: g.pola, syarat: g.syarat, skor: skorG }, status, tanpaAcak, 0, { n: 0 })
      .map((m, k) => ({ ...m, k, kunci_: bukaSet !== null && !bukaSet.has(m.kunci) })).sort((x, y) => (x.kunci_ - y.kunci_) || y.skor - x.skor || x.k - y.k);
    for (let i = 0; i < a.length && hasil.length < BATAS_DINAMIS; i++) {
      const kunci = a[i].kunci;
      const label = typeof g.label === "string" ? isiTemplat(g.label, status, kunci) : String(hitung(g.label, status, tanpaAcak, 0, { n: 0, ini: kunci }));
      if (`d${gi}|${kunci}`.length > 64) throw new Error(`pilihanDari: alamat "${kunci}" terlalu panjang untuk dijadikan pilihan (maks 64 huruf)`);
      const terkunci = a[i].kunci_;
      const alasan = terkunci && g.alasan !== undefined ? (typeof g.alasan === "string" ? isiTemplat(g.alasan, status, kunci) : String(hitung(g.alasan, status, tanpaAcak, 0, { n: 0, ini: kunci }))) : undefined;
      hasil.push({ id: `d${gi}|${kunci}`, g, gi, kunci, label, terkunci, alasan, lapis: g.maks !== undefined && i >= g.maks ? "lainnya" : undefined });
    }
  });
  return hasil;
}

const teksDasar = {
  nama: "teks-dasar",
  versi: "0.2",
  jenisScene: {
    teks: {
      perintah: ["pilihan"],
      validasi({ scene, adaScene, lapor }) {
        if (scene.judul !== undefined && typeof scene.judul !== "string") lapor("'judul' harus teks");
        const isi = scene.isi ?? [];
        if (!Array.isArray(isi)) lapor("'isi' harus daftar");
        else {
          isi.forEach((p, i) => {
            if (typeof p === "string") return;
            if (!biasa(p) || typeof p.isi !== "string") return lapor(`isi #${i + 1}: harus teks atau {isi, jika}`);
            periksaSyarat(p.jika, (m) => lapor(`isi #${i + 1}: ${m}`));
          });
        }
        const dn = scene.pilihanDari ?? [];
        if (!Array.isArray(dn)) lapor("'pilihanDari' harus daftar");
        else dn.forEach((g, i) => {
          const l = (m) => lapor(`pilihanDari #${i + 1}: ${m}`);
          if (!biasa(g) || typeof g.pola !== "string" || !g.pola) return l("butuh 'pola' (teks), mis. \"daftar.*\"");
          if (typeof g.label !== "string" && !biasa(g.label)) return l("butuh 'label' (teks atau ekspresi)");
          if (g.maks !== undefined && !(Number.isInteger(g.maks) && g.maks >= 1)) l("'maks' harus bilangan bulat ≥ 1");
          if (g.ke !== undefined && !adaScene(g.ke)) l(`scene tujuan ${ringkas(g.ke)} tidak ada`);
          periksaSyarat(g.syarat, l);
          periksaSyarat(g.buka, l);
          if (g.alasan !== undefined && typeof g.alasan !== "string" && !biasa(g.alasan)) l("'alasan' harus teks atau ekspresi");
          periksaEfek(g.efek, l, adaScene);
        });
        const pil = scene.pilihan ?? [];
        if (!Array.isArray(pil)) lapor("'pilihan' harus daftar");
        else {
          pil.forEach((p, i) => {
            const l = (m) => lapor(`pilihan #${i + 1}: ${m}`);
            if (!biasa(p) || typeof p.label !== "string") return l("butuh 'label' berupa teks");
            if (p.ke !== undefined && !adaScene(p.ke)) l(`scene tujuan ${ringkas(p.ke)} tidak ada`);
            periksaSyarat(p.syarat, l);
            periksaEfek(p.efek, l, adaScene);
          });
        }
      },
      muat: () => ({}),
      gambar({ scene, ctx }) {
        const el = [];
        const peran = (p) => (PERAN.includes(p) ? { peran: p } : {});
        if (scene.judul) el.push({ jenis: "judul", isi: isiTemplat(scene.judul, ctx.status) });
        for (const p of scene.isi ?? []) {
          if (typeof p === "string") el.push({ jenis: "teks", isi: isiTemplat(p, ctx.status) });
          else if (ctx.syarat(p.jika)) el.push({ jenis: "teks", isi: isiTemplat(p.isi, ctx.status), ...peran(p.peran) });
        }
        (scene.pilihan ?? []).forEach((p, i) => {
          // id = indeks asli di cerita, bukan urutan tampil
          if (ctx.syarat(p.syarat)) el.push({ jenis: "pilihan", id: i, label: isiTemplat(p.label, ctx.status) });
        });
        for (const d of daftarDinamis(scene, ctx.status)) el.push({ jenis: "pilihan", id: d.id, label: d.label, ...(d.lapis ? { lapis: d.lapis } : {}), ...(d.terkunci ? { nonaktif: true, ...(d.alasan ? { alasan: d.alasan } : {}) } : {}) });
        return el;
      },
      tangani({ input, scene, ctx }) {
        if (input.aksi !== "pilih") return false;
        if (typeof input.id === "string" && /^d\d+\|/.test(input.id)) {
          const d = daftarDinamis(scene, ctx.status).find((x) => x.id === input.id);
          if (!d || d.terkunci) return false; // sudah tidak tersedia, atau masih terkunci
          const { pergi } = ctx.efek(d.g.efek, d.kunci);
          const tujuan = pergi ?? d.g.ke;
          if (tujuan !== undefined && tujuan !== null) ctx.pindahKe(tujuan);
          return;
        }
        if (!Number.isInteger(input.id)) return false;
        const p = (scene.pilihan ?? [])[input.id];
        if (!p || !ctx.syarat(p.syarat)) return false; // jangan percaya UI
        const { pergi } = ctx.efek(p.efek);
        const tujuan = pergi ?? p.ke; // tanpa tujuan: tetap di scene ini (efek saja)
        if (tujuan !== undefined && tujuan !== null) ctx.pindahKe(tujuan);
      },
    },
  },
};


Object.assign(MesinD, {teksDasar});
})();
