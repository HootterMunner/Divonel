/* ═══ editor/ide/ide-simulasi.js — Panel "Simulasi": formulir + hasil (jalankan satu peristiwa berkali-kali) ═══
   Tugas: formulir (peristiwa, jumlah, cara, siapkan, amati, benih), tombol Jalankan, hasil berupa batang persentase
          dan keputusan berskor (seberapa sering ragu-ragu). Logika ada di ide-simulasi-data.js.
   Larangan: tidak mengubah cerita; tidak memuat game ke Play (simulasi berjalan sendiri).
   Dipanggil oleh: ide-panel.js (idePanelTerapkan), aksi-ide.js (simAksi). Memakai: ide-simulasi-data.js, S(), esc. */

let simForm=null,simHasil=null;
const simEsc=esc;

function simAwal(s){const ev=simPeristiwa(s).filter(x=>x!=='tick');return{peristiwa:ev[0]||'tick',kali:200,cara:'terpisah',siapkan:'',amati:'',benih:1}}
const simPersen=v=>(Math.round(v*10)/10).toString().replace('.',',');
const simAngka=v=>typeof v==='number'?(Math.round(v*100)/100).toString().replace('.',','):simEsc(v);

function simHasilHTML(r){
  if(!r)return '';
  if(r.galat)return `<div class="pn-h">Hasil</div>`+(r.daftar&&r.daftar.length?galatKartu(r.daftar,'Cerita belum bisa dijalankan'):`<p class="sim-galat">${simEsc(r.galat)}</p>`);
  let h=`<div class="pn-h">Hasil: ${r.jumlah} kejadian · ${r.ms} md</div>`;
  if(r.sebagian)h+=`<p class="ide-hint">Dibatasi supaya tetap cepat (maksimal ${SIM_MAKS_KALI} kejadian atau ${SIM_MAKS_MS/1000} detik).</p>`;
  r.ringkas.forEach(x=>{
    h+=`<div class="sim-blok"><b>${simEsc(x.nama)}</b>`;
    if(x.jenis==='angka')h+=`<div class="pn-kv"><span>Terkecil</span><span>${simAngka(x.min)}</span><span>Rata-rata</span><span>${simAngka(x.rata)}</span><span>Tengah</span><span>${simAngka(x.tengah)}</span><span>Terbesar</span><span>${simAngka(x.maks)}</span></div>`;
    else{
      h+=x.baris.map(b=>`<div class="sim-baris"><span class="sim-nm" title="${simEsc(b.nilai)}">${simEsc(b.nilai)}</span><span class="sim-bar"><i style="width:${Math.max(1,b.persen)}%"></i></span><span class="sim-pr">${simPersen(b.persen)}% <small>(${b.jumlah})</small></span></div>`).join('');
      if(x.lainnya)h+=`<p class="ide-hint">+ ${x.lainnya} nilai lain yang lebih jarang.</p>`;
    }
    h+=`</div>`;
  });
  if(!r.ringkas.length)h+=`<p class="ide-hint">Tidak ada nilai yang diamati. Isi kolom "Yang diamati" untuk melihat sebarannya.</p>`;
  if(r.keputusan.length){
    h+=`<div class="pn-h">Keputusan berskor</div>`+r.keputusan.map(d=>`<div class="sim-blok"><b>${simEsc(d.pola)}</b><div class="ide-hint">${d.jumlah} kali dipilih · ragu-ragu ${simPersen(d.ragu)}%${d.kosong?` · tanpa pilihan ${d.kosong} kali`:''}</div></div>`).join('')+
      `<p class="ide-hint">Ragu-ragu = dua skor teratas hampir sama, jadi hasilnya sering berganti-ganti.</p>`;
  }
  return h;
}

function ideSimulasiRender(){
  const h=document.getElementById('ide-psim'),s=S();if(!h||!s)return;
  if(!simForm)simForm=simAwal(s);
  const f=simForm,ev=[...new Set([...simPeristiwa(s),'tick'])];
  const fld=(id,lbl,hint,inp)=>`<label for="${id}">${lbl}</label>${inp}<div class="ide-hint">${hint}</div>`;
  h.innerHTML=`<p class="ide-hint">Menjalankan satu peristiwa berkali-kali untuk melihat seberapa sering tiap hasil muncul. Tidak mengubah ceritamu.</p>`+
    fld('sim-p','Peristiwa yang dijalankan','Nama setelah "saat" di kode, misalnya sapa. "tick" = satu detak waktu.',`<input id="sim-p" list="sim-pl" data-sim="peristiwa" data-tanpa-live autocomplete="off" spellcheck="false" value="${simEsc(f.peristiwa)}"><datalist id="sim-pl">${ev.map(x=>`<option value="${simEsc(x)}">`).join('')}</datalist>`)+
    fld('sim-k','Berapa kali','Makin banyak makin akurat (maksimal 2000).',`<input id="sim-k" type="number" min="1" max="${SIM_MAKS_KALI}" data-sim="kali" data-tanpa-live value="${simEsc(f.kali)}">`)+
    fld('sim-c','Cara menjalankan','"Mulai dari awal" untuk melihat peluang. "Berlanjut" untuk melihat perubahan dari waktu ke waktu di game yang sama.',`<select id="sim-c" data-sim="cara" data-tanpa-live><option value="terpisah"${f.cara==='terpisah'?' selected':''}>Tiap kali mulai dari awal</option><option value="berurutan"${f.cara==='berurutan'?' selected':''}>Berlanjut di game yang sama</option></select>`)+
    fld('sim-s','Siapkan dulu (boleh kosong)','Perubahan yang dijalankan sebelum tiap kejadian, misalnya: pilihan = "a"',`<textarea id="sim-s" rows="2" data-sim="siapkan" data-tanpa-live spellcheck="false">${simEsc(f.siapkan)}</textarea>`)+
    fld('sim-a','Yang diamati','Nama nilai yang ingin dilihat sebarannya, dipisah koma. Contoh: hasil, skor',`<input id="sim-a" data-sim="amati" data-tanpa-live autocomplete="off" spellcheck="false" value="${simEsc(f.amati)}">`)+
    fld('sim-b','Benih acak','Angka yang sama menghasilkan hasil yang sama persis.',`<input id="sim-b" type="number" data-sim="benih" data-tanpa-live value="${simEsc(f.benih)}">`)+
    `<div class="ide-row" style="margin:12px 0"><button type="button" class="pr" data-a="ide-sim-jalan">▶ Jalankan simulasi</button></div>`+simHasilHTML(simHasil);
}

function simAksi(a,id,el,s){
  if(a==='ide-sim-jalan'){
    const f=simForm||(simForm=simAwal(s));
    simHasil=simulasi(s,{peristiwa:f.peristiwa,kali:f.kali,cara:f.cara,siapkan:f.siapkan,amati:String(f.amati).split(','),benih:f.benih});
    ideSimulasiRender();return false;
  }
  return undefined;
}

/* Isi formulir disimpan saat diketik (tanpa menggambar ulang, supaya kursor tidak lompat). */
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.dataset||t.dataset.sim===undefined||!simForm)return;
  simForm[t.dataset.sim]=t.value;
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.dataset||t.dataset.sim===undefined||!simForm)return;
  simForm[t.dataset.sim]=t.value;
});
