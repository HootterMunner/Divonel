/* ═══ player/mesin-akhir.js — membentuk objek publik Mesin dari bagian-bagian mesin-*.js (HARUS dimuat setelah mesin-teks.js) ═══ */
const Mesin=(()=>{
const {buatInti,buatStatus,acakBenih,teksDasar,hitung,evaluasiSyarat,terapkanEfek,cekBerbobot,ringkas,periksaEfek,periksaSyarat}=MesinD;
return {buatInti,buatStatus,acakBenih,teksDasar,hitung,evaluasiSyarat,terapkanEfek,cekBerbobot,ringkas,periksaEfek,periksaSyarat};
})();
