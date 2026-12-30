/* ═══ editor/ide/ide-layar.js — penyunting layar versi teks JSON (pratinjau langsung + pesan kesalahan) ═══
   Menyunting cerita.layar; dibuka dari penyunting visual (ide-layar-visual.js) lewat tombol JSON. Belum ada seret-letak (sengaja). Pratinjau digambar oleh layarHTML yang sama dengan game, dengan data contoh;
   tombol di pratinjau dimatikan. Simpan ditolak selama JSON atau skema salah. Aksi: ide-lv-json, ide-layar-salin, ide-layar-baris. */
/* Pesan JSON dari peramban (bahasa Inggris, beda-beda) menjadi penjelasan sehari-hari. */
const LY_JSON=[[/unterminated string/i,'ada tanda kutip yang belum ditutup'],
  [/property name/i,'nama isian harus diapit kutip "…", atau ada koma berlebih sebelum }'],
  [/',' or '\]'|after array element/i,'kurang koma di dalam daftar [ ], atau ] belum ditulis'],
  [/',' or '\}'|after property value|expected '\}'/i,'kurang koma di antara dua isian, atau } belum ditulis'],
  [/expected ':'|after property name/i,'sesudah nama isian harus ada titik dua :'],
  [/non-whitespace/i,'ada tambahan sesudah } penutup'],
  [/unexpected end|end of data/i,'teksnya terpotong: ada { [ atau " yang belum ditutup']];
function ideLayarUrai(teks){
  if(!teks.trim())return{data:{},galat:[]};
  let d;try{d=JSON.parse(teks)}catch(e){
    const m=/position (\d+)/.exec(e.message),l=/line (\d+)/.exec(e.message);
    const baris=m?teks.slice(0,+m[1]).split('\n').length:l?+l[1]:null;
    const apa=(LY_JSON.find(([r])=>r.test(e.message))||[,'periksa koma, tanda kutip, dan kurung'])[1];
    return{data:null,baris,galat:['JSON salah'+(baris?' di baris '+baris:'')+': '+apa+'.']};
  }
  /* diperiksa bersama templat bawaan, sama seperti di game: tombol boleh membuka layar bawaan dan "pakai":"slot" sah */
  const biasa=d!==null&&typeof d==='object'&&!Array.isArray(d),galat=layarPeriksa(biasa?layarSemua({layar:d}):d);
  return{data:galat.length?null:d,galat};
}
function ideLayarKonteks(s){
  let awal={};try{awal=parseAwal(s.awal)}catch(e){}
  const slot=[1,2,3].map(n=>({nomor:n,nama:'Slot '+n,status:n===1?'':'Kosong',keterangan:n===1?'Contoh simpanan':'',bisa:true}));
  return{tema:s.tema,baca:p=>p==='cerita.judul'?s.title:p.startsWith('simpanan.')?false:awal[p],
    anggota:pola=>{const ruas=pola.split('.'),satu=!pola.includes('*'),esc2=x=>x.replace(/[.\[\]]/g,'\\$&');
      /* tanpa "*" = satu anggota itu sendiri (seperti mesin): ruas terakhirnya yang jadi namanya */
      const rgx=new RegExp('^'+(satu?esc2(ruas.slice(0,-1).map(r=>r+'.').join(''))+'('+esc2(ruas.at(-1))+')':esc2(pola).replace(/\*/g,'([^.]+)'))+'(?:\\.(.+))?$'),o=new Map();
      Object.keys(awal).forEach(k=>{const m=rgx.exec(k);if(!m)return;const id=m[1];if(!o.has(id))o.set(id,{nama:id,id,kunci:k.split('.').slice(0,pola.split('.').length).join('.')});if(m[2])o.get(id)[m[2]]=awal[k];else o.get(id).nilai=awal[k]});return[...o.values()]},
    slot:()=>slot,riwayat:()=>[{nomor:1,nama:'Contoh',teks:'Baris riwayat contoh'}],aset:()=>''};
}
function ideLayarPratinjau(s,teks,pilih){
  const r=ideLayarUrai(teks),kotak=document.getElementById('ly-ed-pra'),pesan=document.getElementById('ly-ed-galat'),sel=document.getElementById('ly-ed-pilih');
  if(!kotak||!pesan||!sel)return r;
  pesan.textContent=r.galat.length?r.galat.slice(0,6).join('\n'):'✓ Sah';
  pesan.className=r.galat.length?'err':'sub';
  const baris=r.baris||(r.galat.length?ideLayarBarisGalat(teks,r.galat[0]):null);
  if(baris)pesan.insertAdjacentHTML('beforeend',`<br><button type="button" class="sm" data-a="ide-layar-baris" data-id="${baris}">Lompat ke baris ${baris}</button>`);
  if(!r.data)return r; /* pratinjau terakhir yang sah tetap tampil */
  const semua=layarSemua({layar:r.data}),ids=Object.keys(semua),mau=pilih||sel.value;
  sel.innerHTML=ids.map(i=>`<option value="${esc(i)}">${esc(i)}${Object.prototype.hasOwnProperty.call(r.data,i)?' (diubah)':''}</option>`).join('');
  sel.value=ids.includes(mau)?mau:(Object.keys(r.data)[0]||'menu');
  try{const h=layarHTML(semua,{id:sel.value,param:{},halaman:1},ideLayarKonteks(s));
    kotak.dataset.tata=h.tata;document.getElementById('ly-ed-tata').textContent='tata: '+h.tata;
    kotak.innerHTML=h.html.replace(/ data-a="[^"]*"/g,''); /* pratinjau: tombol tidak menjalankan apa pun */
    kotak.className='card '+h.kelas;kotak.style.cssText='max-height:240px;overflow:auto;'+h.gaya;
  }catch(e){pesan.textContent='Gagal menggambar: '+e.message;pesan.className='err'}
  return r;
}
/* Kesalahan skema: cari baris yang disebut pesan (nilai yang salah), atau baris layarnya. */
function ideLayarBarisGalat(teks,g){
  const m=/^(?:id )?layar "([^"]+)"/.exec(g);if(!m)return null;
  const b=teks.split('\n'),awal=b.findIndex(x=>x.includes('"'+m[1]+'"'));if(awal<0)return null;
  for(const k of [...g.slice(m[0].length).matchAll(/"([^"]+)"/g)].map(x=>x[1])){
    if(['akar','pakai','isi','dari','param','nilai','aset','tema','aksi','perHalaman','tata'].includes(k))continue;
    const i=b.findIndex((x,n)=>n>=awal&&x.includes('"'+k+'"'));if(i>=0)return i+1;
  }
  return awal+1;
}
function ideLayar(s,kembali){
  const awal=s.layar&&Object.keys(s.layar).length?JSON.stringify(s.layar,null,2):'';
  dlg(`<h2>Layar (menu, simpan, pengaturan, dan lainnya)</h2><p class="sub">Kosong = pakai templat bawaan. Tulis hanya layar yang ingin diubah atau ditambah. "Salin templat" menaruh layar terpilih ke kotak teks untuk dirombak.</p>`+
    `<div class="row sp"><select id="ly-ed-pilih" style="margin:0;flex:1"></select><button type="button" class="sm" data-a="ide-layar-salin">Salin templat</button></div>`+
    `<textarea id="ly-ed-teks" rows="10" spellcheck="false" style="font-family:monospace;font-size:13px" placeholder='{ "menu": { "tata": "dialog", "akar": { "tipe": "jendela", "judul": "Menu", "isi": [] } } }'>${esc(awal)}</textarea>`+
    `<p id="ly-ed-galat" class="sub" style="white-space:pre-wrap;margin:4px 0"></p><p id="ly-ed-tata" class="sub" style="margin:0"></p>`+
    `<div id="ly-ed-pra" class="card" style="max-height:240px;overflow:auto"></div>`+btns('Simpan layar'),
    ()=>{const r=ideLayarPratinjau(s,document.getElementById('ly-ed-teks').value);if(!r.data){warn('Belum bisa disimpan: perbaiki dulu pesan kesalahannya.');return false}
      if(Object.keys(r.data).length)s.layar=r.data;else delete s.layar;toast('Layar disimpan');
      if(kembali){const id=document.getElementById('ly-ed-pilih').value;setTimeout(()=>lvBuka(s,id),0)}});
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
