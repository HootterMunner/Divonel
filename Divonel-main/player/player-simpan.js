/* ═══ player/player-simpan.js — simpan/muat pemain: slot manual (jumlahnya diatur cerita) + autosave (lewat `gudang`, bawaan localStorage) ═══
   Dipecah dari player.js lama. Memakai global dari player.js lama (db, S, dlg, esc, eng) saat dijalankan, bukan saat dimuat.
   Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
const AUTO_MAX=100*1024;
const saveKey=(id,slot)=>slot==='auto'?`cerita-autosave-${id}`:`cerita-save-${id}-${slot}`;
const fmtT=t=>{try{return new Date(t).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}catch(e){return ''}};
function bacaRec(id,slot){try{const r=JSON.parse(gudang.baca(saveKey(id,slot)));return r&&r.v===1&&r.game&&typeof r.scene==='string'?r:null}catch(e){return null}}
function hapusAuto(id){clearTimeout(autoTimer);autoCerita=null;try{gudang.hapus(saveKey(id,'auto'))}catch(e){}}
/* Jumlah slot manual diatur cerita lewat "slot = 5" di Nilai awal (1 sampai 30; bawaan 3). */
const SLOT_MAKS=30;
function jumlahSlot(s){let n=3;try{const v=parseAwal(s.awal).slot;if(typeof v==='number'&&Number.isFinite(v))n=Math.floor(v)}catch(e){}return Math.max(1,Math.min(SLOT_MAKS,n))}
function listSlots(s){return Array.from({length:jumlahSlot(s)},(_,i)=>({slot:i+1,rec:bacaRec(s.id,i+1)}))}
function saveGame(s,slot){
  const g=eng.inti.simpanGame();
  const rec={v:1,t:Date.now(),scene:g.scene,judul:(P(s,g.scene)||{}).title||g.scene,n:eng.hist.length+1+(eng.base||0),game:g,extra:eng.extra||[],tema:eng.tema||null,fx:eng.fx||null};
  const raw=JSON.stringify(rec),kb=new TextEncoder().encode(raw).length;
  if(slot==='auto'){eng.autoKB=kb;
    if(kb>AUTO_MAX){eng.autoWarn=`Autosave dilewati: ${(kb/1024).toFixed(1)} KB melebihi batas ${AUTO_MAX/1024} KB. Simpanan otomatis terakhir tidak diperbarui.`;return false}
    eng.autoWarn=null}
  try{gudang.tulis(saveKey(s.id,slot),raw);eng.simpanGalat=null;return true}
  catch(e){
    const penuh=e&&(e.name==='QuotaExceededError'||e.code===22||e.code===1014);
    eng.simpanGalat=penuh?`Penyimpanan browser penuh (simpanan ini ${(kb/1024).toFixed(1)} KB). Timpa slot lama atau kosongkan data situs lain, lalu coba lagi.`:'Penyimpanan browser diblokir (mode pribadi atau izin dimatikan).';
    if(slot==='auto')eng.autoWarn='Autosave gagal ditulis: '+eng.simpanGalat;
    return false}
}
/* Waktu nyata untuk aturan berjadwal (nilai bawaan _epoch, _jam, _hari, _lalu; peristiwa "sinkron"). Gagal diam-diam: tidak boleh merusak permainan. */
/* Simpanan otomatis ditunda sampai pemain berhenti sejenak (menulis seluruh status ke penyimpanan tiap klik mahal di game besar);
   langsung ditulis saat halaman disembunyikan/ditutup atau sebelum memuat simpanan. */
let autoTimer=null,autoCerita=null;
function tulisAutoSekarang(){clearTimeout(autoTimer);autoTimer=null;const s=autoCerita;autoCerita=null;if(s&&eng&&eng.inti&&!eng.err.length){try{saveGame(s,'auto')}catch(e){eng.autoWarn='Autosave gagal: '+e.message}}}
function jadwalAuto(s){autoCerita=s;clearTimeout(autoTimer);autoTimer=setTimeout(tulisAutoSekarang,600)}
try{addEventListener('pagehide',tulisAutoSekarang);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')tulisAutoSekarang()})}catch(e){}
const BATAS_RIWAYAT=500; // jumlah langkah yang bisa diurungkan (tiap langkah hanya menyimpan perubahan, jadi murah)
function sinkronNyata(){try{if(eng&&eng.inti&&eng.inti.sinkronWaktu){const d=new Date();eng.inti.sinkronWaktu({epoch:d.getTime()/1000,jam:d.getHours()+d.getMinutes()/60,hari:d.getDay()})}}catch(e){}}
function loadGame(s,slot){tulisAutoSekarang();
  const r=bacaRec(s.id,slot);if(!r)throw new Error('Simpanan kosong atau rusak');
  eng.inti.muatGame(r.game);sinkronNyata();
  eng.hist=[];eng.extra=Array.isArray(r.extra)?r.extra.map(String):[];eng.tema=r.tema||null;eng.fx=r.fx||null;
  eng.lastScene=eng.inti.tampilan().scene;eng.base=Math.max(0,(+r.n||1)-1);eng.banner=null;if(slot!=='auto')eng.dirty=true;
}
/* Data untuk layar slot (layar simpan dan muat dirakit dari data: lihat layar-awal.js). Daftar slot berasal dari penyimpanan, bukan angka tetap. */
function layarSlot(s,param){
  const ket=r=>r?`${(P(s,r.scene)||{}).title||r.judul} · Bagian ke-${r.n} · ${fmtT(r.t)}`:'';
  const sv=!!(param&&param.aksi==='simpan'),o=[];
  if(param&&param.auto){
    const a=bacaRec(s.id,'auto');o.push({nomor:'auto',nama:'Otomatis',status:a?'':'Kosong',keterangan:ket(a),bisa:!!a});
    const c=bacaRec(s.id,'cepat');if(c)o.push({nomor:'cepat',nama:'Simpan cepat',status:'',keterangan:ket(c),bisa:true});
  }
  listSlots(s).forEach(x=>o.push({nomor:x.slot,nama:'Slot '+x.slot,status:x.rec?'':'Kosong',keterangan:ket(x.rec),bisa:sv||!!x.rec}));
  return o;
}
