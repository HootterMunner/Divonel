/* ═══ editor/ide/ide-kumpulan-pakai.js — Templat Kumpulan baru + pemilih "Pakai kumpulan" (menyisipkan alamat yang benar) ═══
   Tugas: KM_TEMPLAT (kerangka isian awal, generik), kmBaru (dialog nama + templat, dari editor atau Peta),
          kmPakai (pilih kumpulan, anggota, isian, bentuk → sisipkan teks yang benar ke kolom yang terakhir difokuskan).
   Larangan: tidak mengenal isi game (templat memakai nama netral); tidak mengubah cerita selain teks yang disisipkan atau Nilai awal Kumpulan baru.
   Dipanggil oleh: aksi-ide.js (ide-baru kumpulan), ide-kumpulan.js (kmAksi 'ide-km-pakai'), peta.js (tombol + Kumpulan). Memakai: ide-kumpulan-data.js, dlg/btns/warn/toast. */

const KM_TEMPLAT=[
  {id:'kosong',label:'Satu isian angka (nilai)',isi:{nilai:'0'}},
  {id:'teks',label:'Satu isian teks (teks)',isi:{teks:'""'}},
  {id:'angka-ket',label:'Angka dan keterangan',isi:{angka:'0',keterangan:'""'}},
  {id:'tiga',label:'Tiga angka (a, b, c)',isi:{a:'0',b:'0',c:'0'}},
  /* anggota tetap: nama kumpulan "tingkat" dibaca dialog Ekspor (ekspor sebagian per tingkat) */
  {id:'tingkat',label:'Tingkat kesulitan (mudah, sedang, sulit)',nama:'tingkat',isi:{label:'""',pengali:'1'},anggota:{mudah:{label:'"Mudah"',pengali:'0.7'},sedang:{label:'"Sedang"'},sulit:{label:'"Sulit"',pengali:'1.5'}}},
];

function kmBaru(s){
  const dariPeta=typeof docView!=='undefined'&&docView==='map';
  dlg(`<h2>Kumpulan baru</h2><label>Nama kumpulan (contoh: daftar, item, soal)</label><input id="f1" autocomplete="off" spellcheck="false"><label>Kerangka isian awal</label><select id="f2">${KM_TEMPLAT.map(t=>`<option value="${t.id}">${esc(t.label)}</option>`).join('')}</select><p class="ide-hint">Bisa diubah kapan saja di tabel: tambah anggota dan isian sesukamu.</p>${btns('Buat')}`,()=>{
    const v=$('f1').value.trim();if(!v)return false;
    const e=kmNamaBaru(v);if(e)return kmGagal(e);
    const rows=kmRows(s);if(kmAda(rows,v))return kmGagal('Nama "'+v+'" sudah dipakai di Nilai awal.');
    const t=KM_TEMPLAT.find(x=>x.id===$('f2').value)||KM_TEMPLAT[0];
    Object.entries(t.anggota||{a:{}}).forEach(([nm,beda])=>Object.entries(t.isi).forEach(([k,val])=>kmSet(rows,v+'.'+nm+'.'+k,beda[k]??val)));
    const g=kmCommit(s,rows,false);if(g)return kmGagal(g);
    if(t.id==='tingkat'&&v==='tingkat'&&!kmAda(rows,'kesulitan')){kmSet(rows,'kesulitan','"sedang"');kmSimpan(s,rows)}
    ideBuka.add(IDE_ROOT_KM);ideBukaSimpan();
    if(dariPeta){sel='km:'+v;docView='map'}else ideBukaBerkas('k',v,'isi');
  });
  const pilihT=$('f2');if(pilihT)pilihT.addEventListener('change',()=>{const t=KM_TEMPLAT.find(x=>x.id===pilihT.value),f=$('f1');if(t&&t.nama&&f&&!f.value.trim())f.value=t.nama});
}

/* ── Kolom yang terakhir difokuskan (tujuan sisipan) ── */
let kmFokus=null;
document.addEventListener('focusin',e=>{
  const t=e.target;
  if(t&&t.matches&&t.matches('input.pil-s,input.pil-e,input.pil-t,#ide-masuk,textarea.ke-t'))kmFokus=t;
});
function kmSisip(el,teks){
  const a=el.selectionStart==null?el.value.length:el.selectionStart,b=el.selectionEnd==null?a:el.selectionEnd;
  el.value=el.value.slice(0,a)+teks+el.value.slice(b);
  const pos=a+teks.length;try{el.setSelectionRange(pos,pos)}catch(_){}
  el.focus();el.dispatchEvent(new Event('input',{bubbles:true}));
}

/* Teks yang disisipkan menurut pilihan. banyak = tanpa anggota tertentu (pola ber-*). */
function kmRakit(k,a,i,bentuk,satuBaris){
  const pola=a?k+'.'+a+(i?'.'+i:''):k+'.*'+(i?'.'+i:'');
  const adaIsian=!!i;
  switch(bentuk){
    case 'jumlah':case 'rata':case 'terbesar':case 'terkecil':return adaIsian?`${bentuk}(${pola})`:`banyak(${pola})`;
    case 'banyak':return `banyak(${a?k+'.'+a:k+'.*'})`;
    case 'untuk':return satuBaris?`untuk setiap ${k}.* { @.${i||'isian'} + 1 }`:`untuk setiap ${k}.* {\n  @.${i||'isian'} + 1\n}`;
    default:return pola;
  }
}

function kmPakai(s){
  const rows=kmRows(s),top=kmAnak(rows,'').filter(g=>g.grup);
  if(!top.length){toast('Belum ada Kumpulan. Buat dulu lewat + Baru lalu Kumpulan.');return}
  const tujuan=kmFokus&&document.contains(kmFokus)?kmFokus:null;
  const satuBaris=!tujuan||tujuan.tagName!=='TEXTAREA';
  const st={k:top[0].nama,a:'',i:'',bentuk:'alamat'};
  const opsi=()=>{
    const t=kmTabel(rows,st.k),ang=t.anggota.length?t.anggota:[],kol=ang.length?t.kol:t.isian.map(x=>x.nama);
    return{ang,kol};
  };
  const pilihHTML=()=>{
    const {ang,kol}=opsi();
    return `<label>Anggota</label><select id="pk-a"><option value="">Semua anggota (pola dengan *)</option>${ang.slice(0,300).map(x=>`<option value="${esc(x.nama)}"${st.a===x.nama?' selected':''}>${esc(x.nama)}</option>`).join('')}</select>`+
      `<label>Isian</label><select id="pk-i"><option value="">(tidak memilih isian)</option>${kol.map(x=>`<option value="${esc(x)}"${st.i===x?' selected':''}>${esc(x)}</option>`).join('')}</select>`;
  };
  const pratinjau=()=>{const e=document.getElementById('pk-p');if(e)e.value=kmRakit(st.k,st.a,st.i,st.bentuk,satuBaris)};
  dlg(`<h2>Pakai kumpulan</h2><label>Kumpulan</label><select id="pk-k">${top.map(g=>`<option value="${esc(g.nama)}">${esc(g.nama)}</option>`).join('')}</select><div id="pk-ai">${pilihHTML()}</div>`+
    `<label>Bentuk</label><select id="pk-b"><option value="alamat">Alamat atau pola saja</option><option value="jumlah">jumlah(...)</option><option value="rata">rata(...)</option><option value="terbesar">terbesar(...)</option><option value="terkecil">terkecil(...)</option><option value="banyak">banyak(...)</option><option value="untuk">untuk setiap ... { ... }</option></select>`+
    `<label>Yang akan disisipkan</label><textarea id="pk-p" rows="3" readonly spellcheck="false"></textarea><p class="ide-hint">${tujuan?'Disisipkan ke kolom yang terakhir kamu ketuk.':'Belum ada kolom yang diketuk, jadi teksnya disalin ke papan klip.'}</p>${btns('Sisipkan')}`,()=>{
    const teks=kmRakit(st.k,st.a,st.i,st.bentuk,satuBaris);
    if(tujuan)kmSisip(tujuan,teks);
    else{try{navigator.clipboard.writeText(teks)}catch(_){}toast('Disalin: '+teks)}
  });
  pratinjau();
  const dlgEl=document.getElementById('pk-k');if(!dlgEl)return;
  const root=dlgEl.closest('.dlg,dialog,#dlg,.modal')||dlgEl.parentElement;
  root.addEventListener('change',e=>{
    const t=e.target;
    if(t.id==='pk-k'){st.k=t.value;st.a='';st.i='';document.getElementById('pk-ai').innerHTML=pilihHTML()}
    else if(t.id==='pk-a')st.a=t.value;
    else if(t.id==='pk-i')st.i=t.value;
    else if(t.id==='pk-b')st.bentuk=t.value;
    pratinjau();
  });
}
