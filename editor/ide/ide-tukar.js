/* ═══ editor/ide/ide-tukar.js — Tukar teks di editor: salin sebagian sebagai teks, tempel kembali, ringkasan, dan impor yang aman ═══
   Tugas: dialog Salin bagian sebagai teks (bagian, skrip, Kumpulan), Tempel bagian dari teks (diperiksa dulu, tidak diterapkan bila membuat galat),
          "Ringkasan cerita", dan imporDlg (JSON bersih dari pagar kode, laporan masalah bahasa biasa, opsi menimpa cerita dengan CADANGAN otomatis).
   Larangan: tidak mengubah cerita sebelum pemeriksaan lolos; impor tidak pernah menimpa tanpa cadangan. Logika murni ada di tukar-teks.js.
   Dipanggil oleh: aksi-ide.js (ttAksi), aksi-cerita.js (case imp → imporDlg). Memakai: tukar-teks.js, dlg/btns/warn/toast/uid/migrasi/db. */

function ttSalinDlg(jenis,id,judul){
  const s=S();let teks;
  try{teks=ttSalin(s,jenis,id)}catch(e){toast('Tidak bisa menyiapkan teks: '+e.message);return}
  dlg(`<h2>Salin bagian sebagai teks</h2><p class="sub">${esc(judul)}. Teks ini bisa disimpan, dibagikan, atau diedit di aplikasi lain. Setelah diedit, tempel kembali lewat File › Tempel bagian dari teks.</p><textarea id="tt-teks" rows="12" readonly spellcheck="false" style="font-size:12px"></textarea><div class="row" style="justify-content:flex-end"><button data-a="dx">Tutup</button><button class="pr" data-a="ide-tt-klip">Salin</button></div>`,null);
  const t=document.getElementById('tt-teks');if(t)t.value=teks;
}
function ttTempelDlg(jenis,id,judul){
  dlg(`<h2>Tempel bagian dari teks</h2><p class="sub">${esc(judul)}. Tempel teks hasil salinan yang sudah diedit (boleh ada tulisan lain di sekitarnya; yang dipakai hanya blok berpagar \`\`\`). Teks diperiksa dulu dan tidak diterapkan bila membuat ceritamu bermasalah.</p><div class="row"><button class="sm" data-a="clip">Tempel dari papan klip</button></div><textarea id="f1" rows="10" spellcheck="false"></textarea>${btns('Terapkan')}`,()=>{
    const s=S(),teks=$('f1').value;if(!teks.trim())return false;
    const r=ttTerapkan(s,jenis,id,teks,uid);
    if(r.galat){warn(r.galat);return false}
    if(jenis==='kumpulan')s.awal=r.s2.awal;else if(jenis==='skrip')s.files=r.s2.files;else s.passages=r.s2.passages;
    const w=r.baru.peringatan;
    setTimeout(()=>toast(r.ringkas+(w.length?` Ada ${w.length} peringatan baru, lihat tab Periksa.`:'')),50);
  });
}
function ttRingkasDlg(){
  const s=S();dlg(`<h2>Ringkasan cerita sebagai teks</h2><p class="sub">Daftar bagian, skrip, kumpulan, dan aturan dalam satu teks pendek.</p><textarea id="tt-teks" rows="12" readonly spellcheck="false" style="font-size:12px"></textarea><div class="row" style="justify-content:flex-end"><button data-a="dx">Tutup</button><button class="pr" data-a="ide-tt-klip">Salin</button></div>`,null);
  const t=document.getElementById('tt-teks');if(t)t.value=ttRingkasan(s);
}
function ttKlip(){
  const t=document.getElementById('tt-teks');if(!t)return;
  try{navigator.clipboard.writeText(t.value);toast('Disalin')}catch(_){t.select();try{document.execCommand('copy');toast('Disalin')}catch(e){toast('Pilih teksnya lalu salin manual')}}
}
/* Dari menu File: yang dimaksud adalah berkas yang sedang dibuka (bagian, skrip, atau kumpulan). */
function ttAktif(s){
  const A=typeof ideValidasi==='function'?ideValidasi(s):null;if(!A)return null;
  if(A.t==='p')return{j:'bagian',id:A.id,judul:`Bagian "${(P(s,A.id)||{}).title}"`};
  if(A.t==='f')return{j:'skrip',id:A.id,judul:`Skrip "${((s.files||[]).find(f=>f.id===A.id)||{}).name}"`};
  if(A.t==='k'){const t=kmTop(A.id);return{j:'kumpulan',id:t,judul:`Kumpulan "${t}"`}}
  return null;
}
function ttAksi(a,id,el,s){
  if(a==='ide-tt-klip'){ttKlip();return false}
  if(a==='ide-tt-ringkas'){ttRingkasDlg();return false}
  if(a==='ide-tt-salin'||a==='ide-tt-tempel'){
    const t=ttAktif(s);if(!t){toast('Buka dulu sebuah bagian, skrip, atau kumpulan.');return false}
    (a==='ide-tt-salin'?ttSalinDlg:ttTempelDlg)(t.j,t.id,t.judul);return false;
  }
  return undefined;
}

/* ── Impor yang aman ── */
function imporDlg(){
  const aktif=S();
  dlg(`<h2>Impor cerita</h2><label>Pilih berkas .json atau proyek .zip dari penyimpanan</label><input type="file" id="ff" accept=".json,.zip,application/json,application/zip,text/plain"><label>Atau tempel isi JSON (teks yang dibungkus pagar kode juga boleh)</label><button class="sm" data-a="clip" style="margin:4px 0 8px">Tempel dari papan klip</button><textarea id="f1"></textarea>`+
    (aktif?`<label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px"><input type="checkbox" id="f-timpa" style="margin-top:3px"><span>Timpa cerita yang sedang dibuka ("${esc(aktif.title)}")<br><small class="sub">Salinan cerita lama dibuat otomatis lebih dulu sebagai cadangan.</small></span></label>`:'')+btns('Impor'),()=>{
    let x;
    try{
      let t=$('f1').value.trim();const m=t.match(/```(?:json)?\s*\n([\s\S]*?)\n?```/);if(m)t=m[1];
      const j=JSON.parse(t);x=j.story||j;if(!x.passages||!x.title)throw 0;
    }catch(_){warn('JSON tidak valid. Pastikan isinya hasil ekspor dari aplikasi ini.');return false}
    if(!window.demoOk&&(x.passages.some(p=>(p.js||'').trim())||(x.files||[]).some(f=>/^[ \t]*js[ \t]*$/m.test(f.code||'')))&&!window.jsOk){window.jsOk=true;warn('Cerita ini berisi JavaScript yang akan dijalankan di halaman ini. Tekan Impor sekali lagi hanya jika kamu percaya sumbernya.');return false}
    window.jsOk=false;
    const m2={};x.passages.forEach(p=>m2[p.id]=uid());const cm={};(x.chapters||[]).forEach(c=>cm[c.id]=uid());
    x.id=uid();x.chapters=(x.chapters||[]).map(c=>({id:cm[c.id],title:c.title,parent:c.parent?cm[c.parent]||null:null,...(c.mode?{mode:c.mode}:{}),...(c.orientasi?{orientasi:c.orientasi}:{})}));
    x.passages=x.passages.map(p=>({...p,id:m2[p.id],chapter:cm[p.chapter]||null,choices:(p.choices||[]).map(c=>({id:uid(),text:c.text,to:m2[c.to]||null,syarat:c.syarat||'',efek:c.efek||''}))}));
    x.description=x.description||'';if(x.files)x.files=x.files.map(f=>f.milik?{...f,milik:m2[f.milik]||null}:f);migrasi(x);x.author=x.author||'';
    /* laporan masalah dalam bahasa biasa; galat menahan impor sampai pemilik menekan Impor sekali lagi */
    let lap=null;try{lap=ttLaporanImpor(x)}catch(e){lap={galat:['Ceritanya belum bisa diperiksa: '+e.message],peringatan:[],ringkas:''}}
    if(lap.galat.length&&!window.imporLanjut){
      window.imporLanjut=true;
      warn(`Cerita ini punya ${lap.galat.length} galat:\n- ${lap.galat.slice(0,5).join('\n- ')}\nTekan Impor sekali lagi hanya jika tetap ingin mengimpornya.`);return false;
    }
    window.imporLanjut=false;
    const timpa=aktif&&$('f-timpa')&&$('f-timpa').checked;
    if(timpa){
      const jam=new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
      const cad=JSON.parse(JSON.stringify(aktif));cad.id=uid();cad.title=aktif.title+' (cadangan sebelum impor '+jam+')';db.stories.push(cad);
      const i=db.stories.findIndex(z=>z.id===aktif.id);x.id=aktif.id;db.stories[i]=x;db.active=x.id;
    }else{db.stories.push(x);db.active=x.id}
    setTimeout(()=>toast((timpa?'Cerita ditimpa (cadangan dibuat). ':'Cerita diimpor. ')+lap.ringkas+(lap.peringatan.length?` Ada ${lap.peringatan.length} peringatan, lihat tab Periksa.`:'')),50);
  });
}
