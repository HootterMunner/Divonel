/* ═══ editor/ide/ide-layar.js — penyunting layar (tahap 1: teks JSON + pratinjau langsung + pesan kesalahan) ═══
   Menyunting cerita.layar. Belum ada seret-letak (sengaja). Pratinjau digambar oleh layarHTML yang sama dengan game, dengan data contoh;
   tombol di pratinjau dimatikan. Simpan ditolak selama JSON atau skema salah. Aksi: ide-layar (aksi-ide.js), ide-layar-salin. */
function ideLayarUrai(teks){
  if(!teks.trim())return{data:{},galat:[]};
  let d;try{d=JSON.parse(teks)}catch(e){
    const m=/position (\d+)/.exec(e.message),l=/line (\d+)/.exec(e.message);
    const baris=m?teks.slice(0,+m[1]).split('\n').length:l?+l[1]:null;
    return{data:null,galat:['JSON salah'+(baris?' di baris '+baris:'')+': periksa koma, tanda kutip, dan kurung. ('+e.message+')']};
  }
  const galat=layarPeriksa(d);
  return{data:galat.length?null:d,galat};
}
function ideLayarKonteks(s){
  let awal={};try{awal=parseAwal(s.awal)}catch(e){}
  const slot=[1,2,3].map(n=>({nomor:n,nama:'Slot '+n,status:n===1?'':'Kosong',keterangan:n===1?'Contoh simpanan':'',bisa:true}));
  return{baca:p=>p==='cerita.judul'?s.title:p.startsWith('simpanan.')?false:awal[p],
    anggota:pola=>{const rgx=new RegExp('^'+pola.replace(/[.\[\]]/g,'\\$&').replace(/\*/g,'([^.]+)')+'(?:\\.(.+))?$'),o=new Map();
      Object.keys(awal).forEach(k=>{const m=rgx.exec(k);if(!m)return;const id=m[1];if(!o.has(id))o.set(id,{nama:id,id,kunci:k.split('.').slice(0,pola.split('.').length).join('.')});if(m[2])o.get(id)[m[2]]=awal[k];else o.get(id).nilai=awal[k]});return[...o.values()]},
    slot:()=>slot,riwayat:()=>[{nomor:1,nama:'Contoh',teks:'Baris riwayat contoh'}],aset:()=>''};
}
function ideLayarPratinjau(s,teks,pilih){
  const r=ideLayarUrai(teks),kotak=document.getElementById('ly-ed-pra'),pesan=document.getElementById('ly-ed-galat'),sel=document.getElementById('ly-ed-pilih');
  if(!kotak||!pesan||!sel)return r;
  pesan.textContent=r.galat.length?r.galat.slice(0,6).join('\n'):'✓ Sah';
  pesan.className=r.galat.length?'err':'sub';
  if(!r.data)return r; /* pratinjau terakhir yang sah tetap tampil */
  const semua=layarSemua({layar:r.data}),ids=Object.keys(semua),mau=pilih||sel.value;
  sel.innerHTML=ids.map(i=>`<option value="${esc(i)}">${esc(i)}${Object.prototype.hasOwnProperty.call(r.data,i)?' (diubah)':''}</option>`).join('');
  sel.value=ids.includes(mau)?mau:(Object.keys(r.data)[0]||'menu');
  try{const h=layarHTML(semua,{id:sel.value,param:{},halaman:1},ideLayarKonteks(s));
    kotak.dataset.tata=h.tata;document.getElementById('ly-ed-tata').textContent='tata: '+h.tata;
    kotak.innerHTML=h.html.replace(/ data-a="[^"]*"/g,''); /* pratinjau: tombol tidak menjalankan apa pun */
  }catch(e){pesan.textContent='Gagal menggambar: '+e.message;pesan.className='err'}
  return r;
}
function ideLayar(s){
  const awal=s.layar&&Object.keys(s.layar).length?JSON.stringify(s.layar,null,2):'';
  dlg(`<h2>Layar (menu, simpan, pengaturan, dan lainnya)</h2><p class="sub">Kosong = pakai templat bawaan. Tulis hanya layar yang ingin diubah atau ditambah. "Salin templat" menaruh layar terpilih ke kotak teks untuk dirombak.</p>`+
    `<div class="row sp"><select id="ly-ed-pilih" style="margin:0;flex:1"></select><button type="button" class="sm" data-a="ide-layar-salin">Salin templat</button></div>`+
    `<textarea id="ly-ed-teks" rows="10" spellcheck="false" style="font-family:monospace;font-size:13px" placeholder='{ "menu": { "tata": "dialog", "akar": { "tipe": "jendela", "judul": "Menu", "isi": [] } } }'>${esc(awal)}</textarea>`+
    `<p id="ly-ed-galat" class="sub" style="white-space:pre-wrap;margin:4px 0"></p><p id="ly-ed-tata" class="sub" style="margin:0"></p>`+
    `<div id="ly-ed-pra" class="card" style="max-height:240px;overflow:auto"></div>`+btns('Simpan layar'),
    ()=>{const r=ideLayarPratinjau(s,document.getElementById('ly-ed-teks').value);if(!r.data){warn('Belum bisa disimpan: perbaiki dulu pesan kesalahannya.');return false}
      if(Object.keys(r.data).length)s.layar=r.data;else delete s.layar;toast('Layar disimpan')});
  const t=document.getElementById('ly-ed-teks'),sel=document.getElementById('ly-ed-pilih');
  t.addEventListener('input',()=>ideLayarPratinjau(s,t.value));
  sel.addEventListener('change',()=>ideLayarPratinjau(s,t.value,sel.value));
  ideLayarPratinjau(s,t.value,'menu');
}
function ideLayarSalin(){
  const t=document.getElementById('ly-ed-teks'),sel=document.getElementById('ly-ed-pilih');if(!t||!sel)return;
  const r=ideLayarUrai(t.value);if(!r.data){warn('Perbaiki dulu kesalahan JSON sebelum menyalin templat.');return}
  const id=sel.value,u=layarSemua({layar:r.data})[id];if(!u)return;
  if(Object.prototype.hasOwnProperty.call(r.data,id)){toast('Layar "'+id+'" sudah ada di kotak teks');return}
  t.value=JSON.stringify({...r.data,[id]:u},null,2);ideLayarPratinjau(S(),t.value,id);
}
