/* ═══ editor/ide/ide-layar-visual.js — penyunting layar visual ═══
   Pohon komponen + isian yang relevan saja + pratinjau langsung tiga ukuran. Pratinjau digambar oleh layarHTML yang sama dengan game,
   di dalam iframe (agar aturan ukuran layar berlaku sungguhan) yang tidak boleh menjalankan skrip.
   Perubahan langsung disimpan ke cerita.layar / cerita.tema; "↶" mengembalikannya. Editor JSON tetap ada (ide-layar.js).
   Templat bawaan tidak pernah diubah: layar bawaan disalin dulu ke cerita saat pertama kali disunting.
   Aksi: ide-layar (membuka), ide-lv-* (aksi-ide.js). Memakai: layar-data.js, layar-tampilan.js, layar-awal.js, dlg, save, render. */

const LV_UKURAN=[['HP tegak',390,780],['HP miring',844,390],['Lebar',1280,720]];
const LV_NAMA={jendela:'Jendela',kolom:'Kolom',baris:'Baris',teks:'Teks',tombol:'Tombol',gambar:'Gambar',daftar:'Daftar',bar:'Bar',kartu:'Kartu'};
const LV_IKON={jendela:'🪟',kolom:'☰',baris:'⇆',teks:'T',tombol:'⏺',gambar:'🖼',daftar:'≣',bar:'▰',kartu:'▢'};
const LV_TAMBAH=['teks','tombol','gambar','bar','daftar','kartu','baris','kolom'];
const LV_AKSI=[['tutupLayar','Tutup layar ini'],['bukaLayar','Buka layar lain'],['pindahKe','Pindah ke bagian'],['ubahNilai','Ubah nilai'],['simpan','Simpan ke slot'],['muat','Muat slot'],['simpanCepat','Simpan cepat'],['mundur','Mundur satu langkah'],['riwayat','Lihat riwayat'],['pengaturan','Buka pengaturan'],['lewati','Lewati teks'],['otomatis','Baca otomatis'],['halamanSlot','Ganti halaman daftar'],['bisu','Suara nyala/mati'],['atur','Atur preferensi pemain']];
const LV_TATA=[['dialog','Kotak di tengah'],['penuh','Layar penuh (seperti menu utama)'],['terbagi','Panel samping, adegan tetap terlihat'],['berlapis','Jendela melayang']];
const LV_ATUR=[['huruf','Ukuran huruf'],['baca','Cara baca (halaman/gulir)'],['kecepatan','Kecepatan teks'],['jeda','Jeda otomatis'],['volume','Volume musik'],['volume-efek','Volume efek'],['volume-suara','Volume suara']];
const LV_FONT=[['','Bawaan'],['sistem','Huruf perangkat'],['serif','Berkait (serif)'],['mono','Mesin ketik']];
const LV_SUDUT=[['','Bawaan'],['0','Siku'],['6','Sedikit bulat'],['14','Bulat'],['24','Sangat bulat']];
const LV_BAYANG=[['','Bawaan'],['tanpa','Tanpa'],['halus','Halus'],['tebal','Tebal']];
const LV_WARNA_NAMA={latar:'Warna latar',teks:'Warna teks',aksen:'Warna aksen'};
let LV=null; /* keadaan penyunting selama dialog terbuka */

const lvSemua=()=>layarSemua(LV.s);
const lvLayar=()=>lvSemua()[LV.id];
const lvAnak=(j,i)=>j===''?String(i):j+'.'+i;
const lvInduk=j=>j.includes('.')?j.slice(0,j.lastIndexOf('.')):'';
const lvUrut=j=>+j.slice(j.lastIndexOf('.')+1);
function lvSimpul(akar,j){return j===''?akar:j.split('.').reduce((n,i)=>n&&Array.isArray(n.isi)?n.isi[+i]:undefined,akar)}
const lvBawaan=id=>_ada(LAYAR_AWAL,id);

/* ── perubahan: dicatat untuk Urungkan, ditolak bila membuat layar tidak sah, lalu disimpan ── */
const lvFoto=()=>({layar:JSON.stringify(LV.s.layar||null),tema:JSON.stringify(LV.s.tema||null),id:LV.id,jalur:LV.jalur});
function lvPulihkan(f){const L=JSON.parse(f.layar),T=JSON.parse(f.tema);if(L)LV.s.layar=L;else delete LV.s.layar;if(T)LV.s.tema=T;else delete LV.s.tema}
function lvRapikan(){const s=LV.s;if(s.layar&&!Object.keys(s.layar).length)delete s.layar;if(s.tema&&!Object.keys(s.tema).length)delete s.tema}
/* kunci: ketikan beruntun pada isian yang sama dihitung satu langkah urungkan. */
function lvUbah(fn,kunci){
  const f=lvFoto(),sebelum=layarPeriksa(lvSemua());
  fn();lvRapikan();
  const baru=layarPeriksa(lvSemua()).filter(g=>!sebelum.includes(g));
  if(baru.length){lvPulihkan(f);lvPesan('Tidak bisa: '+baru[0]);return false}
  if(JSON.stringify(LV.s.layar||null)===f.layar&&JSON.stringify(LV.s.tema||null)===f.tema)return false;
  if(!kunci||kunci!==LV.kunci){LV.urung.push(f);if(LV.urung.length>60)LV.urung.shift()}
  LV.kunci=kunci||'';lvPesan('');save();return true;
}
/* Layar yang boleh diubah: layar bawaan disalin dulu ke cerita. */
function lvMilik(){
  const s=LV.s;if(!s.layar)s.layar={};
  if(!_ada(s.layar,LV.id))s.layar[LV.id]=JSON.parse(JSON.stringify(layarSemua(s)[LV.id]));
  return s.layar[LV.id];
}
function lvUrung(){
  const f=LV.urung.pop();if(!f){lvPesan('Belum ada yang bisa diurungkan.');return}
  lvPulihkan(f);LV.id=f.id;LV.jalur=f.jalur;LV.kunci='';LV.tambah=false;save();lvPesan('');lvGambar();
}
function lvPesan(m,baik){const p=D.querySelector('#lv-pesan');if(p){p.textContent=m;p.hidden=!m;p.classList.toggle('lv-baik',!!baik)}}/* baik: kabar berhasil, bukan galat */

/* ── susunan: tambah, gandakan, geser, hapus ── */
function lvKomponen(tipe){
  const s=LV.s,gbr=Object.keys(s.aset||{}).find(k=>String((s.aset[k]||{}).tipe||'').startsWith('image'));
  return{
    teks:{tipe:'teks',teks:'Teks baru'},
    tombol:{tipe:'tombol',label:'Tombol',aksi:{aksi:'tutupLayar'}},
    gambar:{tipe:'gambar',aset:gbr||'gambar1'},
    bar:{tipe:'bar',nilai:'50',maks:'100'},
    daftar:{tipe:'daftar',dari:lvSumber()[0],kosong:'Belum ada isi.',isi:[{tipe:'teks',teks:'{@.nama}'}]},
    kartu:{tipe:'kartu',isi:[{tipe:'teks',teks:'Isi kartu'}]},
    baris:{tipe:'baris',isi:[]},
    kolom:{tipe:'kolom',isi:[]}
  }[tipe];
}
function lvTambah(tipe){
  let j=null;
  const ok=lvUbah(()=>{const L=lvMilik(),n=lvSimpul(L.akar,LV.jalur);
    if(LAYAR_WADAH.includes(n.tipe)){n.isi=n.isi||[];n.isi.push(lvKomponen(tipe));j=lvAnak(LV.jalur,n.isi.length-1)}
    else{const i=lvUrut(LV.jalur),p=lvInduk(LV.jalur);lvSimpul(L.akar,p).isi.splice(i+1,0,lvKomponen(tipe));j=lvAnak(p,i+1)}});
  if(ok){LV.jalur=j;LV.tambah=false}
  lvGambar();
}
function lvSusun(cara){
  if(!LV.jalur)return;
  const i=lvUrut(LV.jalur),p=lvInduk(LV.jalur);let j=LV.jalur;
  const ok=lvUbah(()=>{const a=lvSimpul(lvMilik().akar,p).isi;
    if(cara==='ganda'){a.splice(i+1,0,JSON.parse(JSON.stringify(a[i])));j=lvAnak(p,i+1)}
    else if(cara==='hapus'){a.splice(i,1);j=a.length?lvAnak(p,Math.min(i,a.length-1)):p}
    else{const t=i+(cara==='naik'?-1:1);if(t<0||t>=a.length)return;[a[i],a[t]]=[a[t],a[i]];j=lvAnak(p,t)}});
  if(ok)LV.jalur=j;
  lvGambar();
}

/* ── layar: baru, hapus/kembalikan templat ── */
function lvLayarBaru(nama){
  nama=String(nama||'').trim().replace(/\s+/g,'-');
  if(!/^[\p{L}_][\p{L}\p{N}_-]{0,40}$/u.test(nama)){lvPesan('Nama layar: awali dengan huruf; boleh huruf, angka, _ dan -.');return}
  if(_ada(lvSemua(),nama)){lvPesan('Layar "'+nama+'" sudah ada.');return}
  if(lvUbah(()=>{(LV.s.layar||(LV.s.layar={}))[nama]={akar:{tipe:'jendela',judul:nama,isi:[{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}}})){
    LV.id=nama;LV.jalur='';LV.baru=false;LV.tab='susunan';lvGambar();
    lvPesan('Layar dibuat. Agar bisa dibuka saat bermain, tambahkan tombol "Buka layar lain" di layar lain (mis. menu).',true);
  }
}
function lvLayarHapus(){
  const id=LV.id;if(!(LV.s.layar&&_ada(LV.s.layar,id)))return;
  if(lvUbah(()=>{delete LV.s.layar[id]})){if(!lvBawaan(id))LV.id='menu';LV.jalur='';lvGambar()}
}

/* ── layar status: disusun dari Nilai awal cerita ini (kumpulan apa pun + angka apa pun), hasilnya layar biasa yang bisa disunting. ── */
function lvBahanStatus(){
  let awal={};try{awal=parseAwal(LV.s.awal)}catch(e){}
  const rows=kmRows(LV.s),kum=new Set(),angka=[];
  Object.keys(awal).forEach(x=>{const b=x.split('.');for(let i=1;i<b.length-1;i++)kum.add(b.slice(0,i).join('.'))});
  rows.forEach(r=>{if(r.n&&!r.n.startsWith('_')&&/^-?\d+(\.\d+)?$/.test(r.v)&&!angka.some(a=>a[0]===r.n))angka.push([r.n,+r.v])});
  return{rows,kumpulan:[...kum].filter(p=>kmTabel(rows,p).anggota.length),angka:angka.filter(([n])=>![...kum].some(p=>n.startsWith(p+'.'))).slice(0,40)};
}
const lvLabel=n=>{const t=String(n).split('.').pop().replace(/_/g,' ');return t.charAt(0).toUpperCase()+t.slice(1)};
function lvBuatStatus(kumpulan,nilai,diMenu){
  const s=LV.s,B=lvBahanStatus(),semua=lvSemua();
  if(!kumpulan&&!nilai.length){lvPesan('Pilih satu kumpulan atau minimal satu angka.');return}
  let id='status',i=2;while(_ada(semua,id)||_ada(semua,'rincian-'+id))id='status'+i++;
  const nama=new Set(B.angka.map(a=>a[0])),isi=[],rinci='rincian-'+id;
  nilai.forEach(n=>{const awal=(B.angka.find(a=>a[0]===n)||[n,0])[1],m=[n+'_maks','maks_'+n,'m'+n].find(x=>nama.has(x)&&x!==n);
    isi.push({tipe:'teks',teks:lvLabel(n)+': {'+n+'}'},{tipe:'bar',nilai:'{'+n+'}',maks:m?'{'+m+'}':String(Math.max(100,awal))})});
  let detail=null;
  if(kumpulan){
    const t=kmTabel(B.rows,kumpulan);
    isi.push({tipe:'teks',gaya:'sub',teks:lvLabel(kumpulan)},
      {tipe:'daftar',dari:kumpulan+'.*',perHalaman:8,kosong:'Belum ada.',isi:[{tipe:'kartu',aksi:{aksi:'bukaLayar',id:rinci,param:{anggota:'{@.kunci}'}},isi:[{tipe:'teks',teks:'{@.nama} ›'}]}]},
      {tipe:'baris',isi:[{tipe:'tombol',label:'‹',aksi:{aksi:'halamanSlot',arah:-1}},{tipe:'teks',gaya:'sub',teks:'Halaman {halaman} dari {jumlahHalaman}'},{tipe:'tombol',label:'›',aksi:{aksi:'halamanSlot',arah:1}}]});
    detail={param:{anggota:kumpulan+'.'+t.anggota[0].nama},akar:{tipe:'jendela',judul:'Rincian',isi:[
      {tipe:'daftar',dari:'{param.anggota}',kosong:'Sudah tidak ada.',isi:[{tipe:'teks',teks:'{@.nama}'},
        ...t.kol.filter(k=>k!=='nama'&&kmNamaOk(k)).slice(0,20).map(k=>({tipe:'teks',gaya:'sub',teks:lvLabel(k)+': {@.'+k+'}'}))]},
      {tipe:'tombol',label:'‹ Kembali',aksi:{aksi:'tutupLayar'}}]}};
  }
  isi.push({tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}});
  const ok=lvUbah(()=>{
    const L=s.layar||(s.layar={});
    L[id]={akar:{tipe:'jendela',judul:'Status',isi}};if(detail)L[rinci]=detail;
    if(diMenu){const sekarang=lvSemua().menu;
      if(sekarang&&sekarang.akar){const menu=L.menu||(L.menu=JSON.parse(JSON.stringify(sekarang)));
        /* wadah pertama yang berisi tombol; tombol baru ditaruh sebelum "Tutup" */
        const cari=n=>Array.isArray(n.isi)?(n.isi.some(x=>x.tipe==='tombol')?n:n.isi.map(cari).find(Boolean)):null;
        const w=cari(menu.akar)||(LAYAR_WADAH.includes(menu.akar.tipe)?menu.akar:null);
        if(w){w.isi=w.isi||[];const t=w.isi.findIndex(x=>x.aksi&&x.aksi.aksi==='tutupLayar');w.isi.splice(t<0?w.isi.length:t,0,{tipe:'tombol',label:'Status',aksi:{aksi:'bukaLayar',id}})}}}
  });
  if(!ok)return;
  LV.id=id;LV.jalur='';LV.baru=LV.status=false;LV.tab='susunan';lvGambar();
  lvPesan(diMenu?'Layar status dibuat. Saat bermain: ketuk ☰ → Menu → Status.':'Layar status dibuat. Agar bisa dibuka, tambahkan tombol "Buka layar lain".',true);
}
function lvStatusHTML(){
  const B=lvBahanStatus();
  if(!B.kumpulan.length&&!B.angka.length)return '<p class="sub">Belum ada bahan. Isi dulu Nilai awal / Kumpulan (mis. daftar kemampuan atau angka nyawa).</p>';
  return `<div class="lv-status"><p class="lv-apa"><b>Layar status</b></p>`+
    (B.kumpulan.length?`<label>Daftar dari kumpulan<select id="lv-st-kum"><option value="">(tidak pakai)</option>${B.kumpulan.map((p,i)=>`<option value="${esc(p)}"${i?'':' selected'}>${esc(p)}</option>`).join('')}</select></label>`:'<p class="sub">Belum ada daftar: kumpulan baru ditawarkan setelah punya anggota di Nilai awal (contoh: skill.napas.nama = "Napas").</p>')+
    (B.angka.length?`<p class="sub">Angka yang ditampilkan sebagai bar:</p><div class="lv-centang">${B.angka.map(([n])=>`<label><input type="checkbox" data-st="${esc(n)}"> ${esc(n)}</label>`).join('')}</div>`:'')+
    `<label class="lv-c"><input type="checkbox" id="lv-st-menu" checked> Tambahkan tombol Status di menu</label><button type="button" class="pr" data-a="ide-lv-statusbuat">Buat layar status</button></div>`;
}

/* ── isian ── */
function lvAksiBawaan(a){
  const s=LV.s;let awal={};try{awal=parseAwal(s.awal)}catch(e){}
  if(a==='bukaLayar')return{id:LV.id==='menu'?'pengaturan':'menu'};
  if(a==='pindahKe')return{id:(s.passages[0]||{}).id||''};
  if(a==='ubahNilai')return{kunci:Object.keys(awal)[0]||'koin',nilai:'1'};
  if(a==='simpan')return{slot:'1'};
  if(a==='muat')return{slot:'auto'};
  if(a==='halamanSlot')return{arah:1};
  if(a==='atur')return{kunci:'huruf',nilai:'18'};
  return{};
}
function lvSet(p,v){
  lvUbah(()=>{
    if(p.startsWith('@tema.')){const k=p.slice(6),t={...(LV.s.tema||{})};if(v==='')delete t[k];else t[k]=k==='sudut'?+v:v;LV.s.tema=t;return}
    const L=lvMilik();
    if(p==='@tata'){L.tata=v;return}
    if(p.startsWith('@param.')){const k=p.slice(7);L.param={...(L.param||{})};if(v==='')delete L.param[k];else L.param[k]=v;return}
    const n=lvSimpul(L.akar,LV.jalur);
    if(p==='aksi.aksi'){if(v==='')delete n.aksi;else n.aksi={aksi:v,...lvAksiBawaan(v)};return}
    if(p.startsWith('aksi.')){const k=p.slice(5);n.aksi={...n.aksi,[k]:k==='arah'?+v:v};return}
    if(p.startsWith('tema.')){const k=p.slice(5),t={...(n.tema||{})};if(v==='')delete t[k];else t[k]=k==='sudut'?+v:v;if(Object.keys(t).length)n.tema=t;else delete n.tema;return}
    if(p==='perHalaman'){n.perHalaman=+v;return}
    if(v===''&&['gaya','ikon','aktif','maks','kosong','judul','tanda'].includes(p))delete n[p];else n[p]=v;
  },LV.id+'|'+LV.jalur+'|'+p);
}
/* Sumber untuk daftar: riwayat, slot, dan kumpulan yang ada di Nilai awal (nama.anggota.isian → nama.*). */
function lvSumber(){
  let awal={};try{awal=parseAwal(LV.s.awal)}catch(e){}
  const k=new Set();Object.keys(awal).forEach(x=>{const b=x.split('.');for(let i=1;i<b.length;i++)k.add(b.slice(0,i).join('.')+'.*')});
  return[...k,'riwayat','slot'];
}
const lvNilaiAda=()=>{try{return Object.keys(parseAwal(LV.s.awal))}catch(e){return[]}};
const lvIsian=(label,p,v,extra='')=>`<label>${label}<input type="text" data-p="${p}" value="${esc(v==null?'':v)}" maxlength="400" ${extra}></label>`;
function lvPilih(label,p,v,opsi){
  v=v==null?'':String(v);if(!opsi.some(o=>String(o[0])===v))opsi=[[v,v+' (sekarang)'],...opsi];
  return `<label>${label}<select data-p="${p}">${opsi.map(([o,t])=>`<option value="${esc(o)}"${String(o)===v?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
}
const lvHex6=v=>layarWarna(v)?(v.length===4?'#'+[...v.slice(1)].map(c=>c+c).join(''):v):'';
function lvWarna(label,p,v){
  return `<div class="lv-warna"><label>${label}${v?'':' <small>(bawaan)</small>'}<input type="color" data-p="${p}"${v?'':' class="lv-belum"'} value="${lvHex6(v)||'#888888'}"></label>`+
    (v?`<button type="button" class="sm" data-a="ide-lv-kosong" data-id="${p}">Bawaan</button>`:'')+`</div>`;
}
const lvDatalist=(id,a)=>`<datalist id="${id}">${a.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`;

function lvAksiHTML(a,boleh){
  const nama=a?a.aksi:'',opsi=boleh?[['','(tidak ada)'],...LV_AKSI]:LV_AKSI;
  let h=lvPilih('Saat diketuk','aksi.aksi',nama,opsi);
  if(nama==='bukaLayar')h+=lvPilih('Layar yang dibuka','aksi.id',a.id,Object.keys(lvSemua()).map(i=>[i,i]));
  else if(nama==='pindahKe')h+=lvPilih('Bagian tujuan','aksi.id',a.id,LV.s.passages.map(p=>[p.id,p.title]));
  else if(nama==='ubahNilai')h+=lvIsian('Nama nilai','aksi.kunci',a.kunci,'list="lv-nilai"')+lvIsian('Menjadi','aksi.nilai',a.nilai)+lvDatalist('lv-nilai',lvNilaiAda());
  else if(nama==='simpan'||nama==='muat')h+=lvIsian(nama==='muat'?'Slot (angka, auto, atau cepat)':'Slot (angka)','aksi.slot',a.slot);
  else if(nama==='halamanSlot')h+=lvPilih('Arah','aksi.arah',a.arah,[[1,'Halaman berikutnya'],[-1,'Halaman sebelumnya']]);
  else if(nama==='atur')h+=lvPilih('Yang diatur','aksi.kunci',a.kunci,LV_ATUR)+lvIsian('Nilainya','aksi.nilai',a.nilai);
  return h;
}
function lvTampilan(n){
  const t=n.tema||{},k=n.tipe;
  const kunci=k==='gambar'?['sudut','bayangan']:k==='bar'?['aksen','sudut']:k==='teks'?['teks','latar','font','sudut','bayangan']:['latar','teks','aksen','font','sudut','bayangan'];
  const satu=x=>x==='font'?lvPilih('Huruf','tema.font',t.font,LV_FONT):x==='sudut'?lvPilih('Sudut','tema.sudut',t.sudut,LV_SUDUT):x==='bayangan'?lvPilih('Bayangan','tema.bayangan',t.bayangan,LV_BAYANG)
    :lvWarna(x==='aksen'&&k==='bar'?'Warna bar':LV_WARNA_NAMA[x],'tema.'+x,t[x]);
  return `<details data-buka="tampilan"${LV.buka.tampilan?' open':''}><summary>Tampilan khusus komponen ini${n.tema?' ●':''}</summary>${kunci.map(satu).join('')}</details>`;
}
function lvAtur(){
  const L=lvLayar();
  if(!L.akar){
    const u=layarUraikan(lvSemua(),LV.id,{}),p=u?u.param:{};
    return `<p class="sub">Layar ini memakai dasar "${esc(L.pakai)}".</p>`+lvIsian('Judul','@param.judul',p.judul)+lvIsian('Petunjuk','@param.petunjuk',p.petunjuk);
  }
  const n=lvSimpul(L.akar,LV.jalur),akar=LV.jalur==='';
  let h=`<p class="lv-apa">${LV_IKON[n.tipe]} <b>${LV_NAMA[n.tipe]}</b>${akar?' (wadah utama)':''}</p>`,lanjut='';
  if(akar)h+=lvPilih('Tata layar','@tata',(layarUraikan(lvSemua(),LV.id,{})||{}).tata,LV_TATA);
  switch(n.tipe){
    case 'jendela':h+=lvIsian('Judul','judul',n.judul);break;
    case 'teks':h+=`<label>Isi teks<textarea data-p="teks" rows="3" maxlength="400">${esc(n.teks==null?'':n.teks)}</textarea></label><p class="sub">Nilai bisa disisipkan, mis. Koin: {koin}</p>`+lvPilih('Gaya','gaya',n.gaya,[['','Biasa'],['judul','Judul besar'],['sub','Keterangan'],['mt','Kecil']]);break;
    case 'tombol':h+=lvIsian('Tulisan tombol','label',n.label)+lvAksiHTML(n.aksi,false);
      lanjut=lvIsian('Ikon di depan tulisan','ikon',n.ikon)+lvIsian('Hanya bisa dipakai bila nilai ini benar','aktif',n.aktif,'placeholder="{punya_kunci}"');break;
    case 'gambar':{const g=Object.keys(LV.s.aset||{}).filter(k=>String((LV.s.aset[k]||{}).tipe||'').startsWith('image'));
      h+=lvIsian('Nama aset gambar','aset',n.aset,'list="lv-aset"')+lvDatalist('lv-aset',g)+(g.length?'':'<p class="sub">Belum ada gambar. Tambahkan lewat ＋ Baru › Aset.</p>');break}
    case 'bar':h+=lvIsian('Nilai sekarang','nilai',n.nilai,'list="lv-nilai" placeholder="{hp} atau 50"')+lvIsian('Nilai penuh','maks',n.maks,'placeholder="100"')+lvDatalist('lv-nilai',lvNilaiAda().map(x=>'{'+x+'}'));break;
    case 'daftar':h+=lvPilih('Mengulang isi untuk tiap','dari',n.dari,[...lvSumber().map(x=>[x,x==='riwayat'?'baris riwayat':x==='slot'?'slot simpanan':'anggota '+x.slice(0,-2)]),...(String(n.dari).includes('{param.')?[[n.dari,'anggota yang diketuk (rincian)']]:[])])+
        lvIsian('Teks bila kosong','kosong',n.kosong)+lvPilih('Banyaknya per halaman','perHalaman',n.perHalaman||5,[1,2,3,4,5,6,8,10,15,20].map(x=>[x,x]))+
        `<p class="sub">Komponen di dalam daftar diulang. {@.nama} dan {@.nilai} menunjuk anggota yang sedang digambar.</p>`;break;
    case 'kartu':h+=lvAksiHTML(n.aksi,true);lanjut=lvIsian('Hanya bisa dipakai bila nilai ini benar','aktif',n.aktif);break;
    default:h+='<p class="sub">Wadah untuk menyusun komponen lain. Tambahkan isinya dari tab Susunan.</p>';
  }
  if(lanjut)h+=`<details data-buka="lanjutan"${LV.buka.lanjutan?' open':''}><summary>Lanjutan</summary>${lanjut}</details>`;
  return h+lvTampilan(n);
}
function lvTemaHTML(){
  const t=LV.s.tema||{},pakai=layarSaring(t),kartu=pakai.kartu||pakai.latar,latar=pakai.latar||pakai.kartu,awas=[];
  if(pakai.teks&&kartu&&layarKontras(pakai.teks,kartu)<4.5)awas.push('Teks sulit dibaca di atas latar kotak.');
  if(pakai.teks&&latar&&latar!==kartu&&layarKontras(pakai.teks,latar)<4.5)awas.push('Teks sulit dibaca di atas latar layar penuh.');
  if(pakai.aksen&&kartu&&layarKontras(pakai.aksen,kartu)<3)awas.push('Warna aksen (tombol) kurang terlihat di atas latar.');
  return `<p class="sub">Berlaku untuk semua layar cerita ini (menu, simpan, pengaturan, dan buatanmu). Adegan cerita tidak ikut berubah.</p>`+
    awas.map(a=>`<p class="err">${a}</p>`).join('')+
    lvWarna('Latar layar penuh','@tema.latar',t.latar)+lvWarna('Latar kotak','@tema.kartu',t.kartu)+lvWarna('Warna teks','@tema.teks',t.teks)+lvWarna('Warna aksen (tombol)','@tema.aksen',t.aksen)+
    lvPilih('Huruf','@tema.font',t.font,LV_FONT)+lvPilih('Sudut','@tema.sudut',t.sudut,LV_SUDUT)+lvPilih('Bayangan','@tema.bayangan',t.bayangan,LV_BAYANG)+
    (LV.s.tema?`<p><button type="button" data-a="ide-lv-tema-hapus">Kembalikan tema bawaan</button></p>`:'');
}
function lvSusunan(){
  const L=lvLayar(),milik=!!(LV.s.layar&&_ada(LV.s.layar,LV.id));
  if(LV.status)return lvStatusHTML();
  let h=LV.baru?`<div class="lv-baru"><label>Nama layar baru<input type="text" id="lv-nama" maxlength="41" placeholder="inventaris"></label><button type="button" class="pr" data-a="ide-lv-buat">Buat</button></div><p><button type="button" data-a="ide-lv-status">Buat layar status (bar + daftar) ›</button></p>`:'';
  if(!L.akar)h+=`<p class="sub">Layar ini memakai dasar "${esc(L.pakai)}". Di sini hanya judul dan petunjuknya yang berbeda (tab Atur).</p><p><button type="button" data-a="ide-lv-layar" data-id="${esc(L.pakai)}">Sunting dasar "${esc(L.pakai)}"</button></p>`;
  else{
    const ringkas=n=>n.tipe==='teks'?n.teks:n.tipe==='tombol'?n.label:n.tipe==='jendela'?n.judul:n.tipe==='bar'?n.nilai:n.tipe==='daftar'?n.dari:n.tipe==='gambar'?n.aset:(n.isi||[]).length+' isi';
    const baris=(n,j,d)=>`<button type="button" class="lv-simpul${j===LV.jalur?' on':''}" style="padding-left:${6+d*14}px" data-a="ide-lv-pilih" data-id="${j||'akar'}" aria-pressed="${j===LV.jalur}"><i>${LV_IKON[n.tipe]||'?'}</i><b>${LV_NAMA[n.tipe]||esc(n.tipe)}</b><small>${esc(ringkas(n)==null?'':ringkas(n))}</small></button>`+(n.isi||[]).map((x,i)=>baris(x,lvAnak(j,i),d+1)).join('');
    h+=`<div class="lv-pohon">${baris(L.akar,'',0)}</div>`;
    const n=lvSimpul(L.akar,LV.jalur),akar=LV.jalur==='';
    const i=akar?0:lvUrut(LV.jalur),jml=akar?0:lvSimpul(L.akar,lvInduk(LV.jalur)).isi.length;
    const ke=LAYAR_WADAH.includes(n.tipe)?'ke dalam':'sesudah';
    h+=`<div class="lv-alat">`+(LV.tambah
      ?`<div class="lv-judul-pilih"><span class="sub">Tambah ${ke} ${LV_NAMA[n.tipe]}:</span><button type="button" class="sm" data-a="ide-lv-tambahbuka">Batal</button></div><div class="lv-pilihan">${LV_TAMBAH.map(t=>`<button type="button" data-a="ide-lv-tambah" data-id="${t}">${LV_IKON[t]} ${LV_NAMA[t]}</button>`).join('')}</div>`
      :`<button type="button" class="pr" data-a="ide-lv-tambahbuka">＋ Tambah</button><button type="button" data-a="ide-lv-tab" data-id="atur">Atur ›</button>`+
        (akar?'':`<button type="button" data-a="ide-lv-ganda">Gandakan</button><button type="button" data-a="ide-lv-naik" aria-label="Naikkan" title="Naikkan"${i<=0?' disabled':''}>↑</button><button type="button" data-a="ide-lv-turun" aria-label="Turunkan" title="Turunkan"${i>=jml-1?' disabled':''}>↓</button><button type="button" data-a="ide-lv-hapus">Hapus</button>`))+`</div>`;
  }
  if(milik)h+=`<p><button type="button" data-a="ide-lv-hapuslayar">${lvBawaan(LV.id)?'Kembalikan ke templat bawaan':'Hapus layar ini'}</button></p>`;
  return h;
}
function lvPanel(){
  const kotak=D.querySelector('#lv-isi');if(!kotak)return;
  const y=kotak.scrollTop;
  D.querySelectorAll('.lv-tabs button').forEach(b=>{const on=b.dataset.id===LV.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  kotak.innerHTML=LV.tab==='tema'?lvTemaHTML():LV.tab==='atur'?lvAtur():lvSusunan();
  kotak.scrollTop=y;
}
function lvGambar(){
  if(!LV||!D.querySelector('.lv'))return;
  const semua=lvSemua();if(!_ada(semua,LV.id)){LV.id='menu';LV.jalur=''}
  const L=semua[LV.id];
  if(!L.akar||!lvSimpul(L.akar,LV.jalur))LV.jalur='';
  const sel=D.querySelector('#lv-layar');
  sel.innerHTML=Object.keys(semua).map(i=>`<option value="${esc(i)}">${esc(i)}${LV.s.layar&&_ada(LV.s.layar,i)?(lvBawaan(i)?' (diubah)':' (buatan)'):''}</option>`).join('');
  sel.value=LV.id;
  D.querySelectorAll('.lv-ukur button').forEach(b=>b.classList.toggle('on',+b.dataset.id===LV.ukuran));
  lvPanel();lvSkala();lvPratinjau();
}

/* ── pratinjau ── */
const lvDok=()=>`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="player/player.css"><style>body{padding-bottom:0!important}[data-sorot]{outline:3px dashed #F59E0B!important;outline-offset:1px}.lv-adegan{position:fixed;inset:0;padding:12px;color:#fff;opacity:.9;background:linear-gradient(#4a6fa5,#2b3f5e)}dialog.lv-d{position:fixed;inset:0;margin:auto;height:fit-content;z-index:60}.lv-tirai{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:55}</style></head><body class="gim"></body></html>`;
function lvUrlAset(id){
  if(_ada(LV.url,id))return LV.url[id];
  const s=LV.s,a=s.aset&&_ada(s.aset,id)?s.aset[id]:null,ini=LV;
  ini.url[id]='';
  if(!a)return '';
  if(typeof a.data==='string'&&gambarSah(a.data))return ini.url[id]=a.data;
  (async()=>{let u='';try{const r=await asetGet(s.id,id);if(r&&r.blob)u=URL.createObjectURL(r.blob)}catch(e){}
    if(!u&&typeof a.path==='string')u=new URL(a.path,location.href).href;
    if(LV!==ini){if(u.startsWith('blob:'))URL.revokeObjectURL(u);return}
    if(u){ini.url[id]=u;lvPratinjau()}})();
  return '';
}
function lvPratinjau(){
  const f=D.querySelector('#lv-if'),d=f&&f.contentDocument;if(!LV||!d||!d.body||!d.querySelector('link'))return;
  const u=layarUraikan(lvSemua(),LV.id,{}),jal=new Map();
  (function jalan(c,j){if(!c||typeof c!=='object')return;jal.set(c,j);(c.isi||[]).forEach((x,i)=>jalan(x,lvAnak(j,i)))})(u&&u.akar,'');
  const L=lvLayar(),pilih=L.akar&&LV.tab!=='tema'?lvSimpul(L.akar,LV.jalur):null;
  const kon={...ideLayarKonteks(LV.s),aset:lvUrlAset,tandai:c=>jal.has(c)?` data-simpul="${jal.get(c)||'akar'}"${c===pilih?' data-sorot="1"':''}`:''};
  let h;try{h=layarHTML(lvSemua(),{id:LV.id,param:{},halaman:1},kon)}catch(e){lvPesan('Gagal menggambar: '+e.message);return}
  const lama=d.querySelector('dialog,#ly-host'),y=lama?lama.scrollTop:0;
  const html=h.html.replace(/ data-a="[^"]*"/g,''),adegan='<div class="lv-adegan">(adegan cerita)</div>';
  d.body.className='gim'+(h.tata==='terbagi'?' ly-ada-terbagi':'');
  let w;
  if(h.tata==='dialog'){d.body.innerHTML=adegan+'<div class="lv-tirai"></div><dialog class="lv-d" open></dialog>';w=d.querySelector('dialog');if(h.kelas)w.className='lv-d '+h.kelas;w.style.cssText=h.gaya;w.innerHTML=html}
  else{d.body.innerHTML=(h.tata==='penuh'?'':adegan)+'<div id="ly-host"><div class="ly-panel"></div></div>';w=d.getElementById('ly-host');w.className=`ly-host ly-${h.tata} ${h.kelas}`;w.style.cssText=h.gaya;w.firstChild.innerHTML=html}
  w.scrollTop=y;
  const s=d.querySelector('[data-sorot]');
  if(s){const a=s.getBoundingClientRect(),b=w.getBoundingClientRect();if(a.top<b.top||a.top>b.bottom-20)w.scrollTop+=a.top-b.top-20}
}
function lvSkala(){
  const k=D.querySelector('.lv-kanvas'),b=D.querySelector('.lv-bingkai'),f=D.querySelector('#lv-if');if(!k||!LV)return;
  const[,w,h]=LV_UKURAN[LV.ukuran],z=Math.min(1,k.clientWidth/w,k.clientHeight/h);
  f.style.width=w+'px';f.style.height=h+'px';f.style.transform=`scale(${z})`;b.style.width=w*z+'px';b.style.height=h*z+'px';
}

/* ── buka, tutup, aksi ── */
function lvKerangka(){
  return `<div class="lv"><div class="lv-atas"><select id="lv-layar" aria-label="Layar yang disunting"></select><button type="button" data-a="ide-lv-urung" aria-label="Urungkan" title="Urungkan">↶</button><button type="button" data-a="ide-lv-baru">＋ Layar</button><button type="button" data-a="ide-lv-json" title="Sunting sebagai teks JSON">JSON</button><button type="button" class="pr" data-a="ide-lv-tutup">Selesai</button></div>`+
    `<p id="lv-pesan" class="err" role="status" hidden></p><div class="lv-badan"><div class="lv-kerja"><div class="lv-tabs" role="tablist">${[['susunan','Susunan'],['atur','Atur'],['tema','Tema']].map(([i,t])=>`<button type="button" role="tab" data-a="ide-lv-tab" data-id="${i}">${t}</button>`).join('')}</div><div id="lv-isi"></div></div>`+
    `<div class="lv-pra"><div class="lv-ukur">${LV_UKURAN.map(([t],i)=>`<button type="button" class="sm" data-a="ide-lv-ukuran" data-id="${i}">${t}</button>`).join('')}</div><div class="lv-kanvas"><div class="lv-bingkai"><iframe id="lv-if" title="Pratinjau layar" tabindex="-1"></iframe></div></div></div></div></div>`;
}
function lvBuka(s,id){
  if(typeof ideDdTutup==='function')ideDdTutup();
  if(LV)lvSelesai(true);
  LV={s,id:id||'menu',jalur:'',tab:'susunan',ukuran:innerWidth>=1000?2:innerWidth>innerHeight?1:0,urung:[],kunci:'',tambah:false,baru:false,buka:{},url:{}};
  dlg(lvKerangka(),null);D.className='lv-dlg';
  const akar=D.querySelector('.lv'),f=D.querySelector('#lv-if');
  akar.addEventListener('input',e=>{const t=e.target,p=t.dataset&&t.dataset.p;if(!p||t.tagName==='SELECT')return;lvSet(p,t.value);lvPratinjau()});
  akar.addEventListener('change',e=>{const t=e.target;
    if(t.id==='lv-layar'){LV.id=t.value;LV.jalur='';LV.kunci='';LV.tambah=false;LV.status=false;lvPesan('');lvGambar();return}
    const p=t.dataset&&t.dataset.p;if(!p)return;
    if(t.tagName==='SELECT'){lvSet(p,t.value);LV.kunci='';lvGambar()}
    else if(t.type==='color'){lvSet(p,t.value);LV.kunci='';lvGambar()}
    else LV.kunci=''; /* jangan gambar ulang: fokus sedang pindah ke isian berikutnya */});
  akar.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='lv-nama'){e.preventDefault();lvLayarBaru(e.target.value)}});
  /* dicatat saat diketuk (bukan lewat peristiwa toggle yang datang belakangan), supaya panel tetap terbuka sesudah digambar ulang */
  akar.addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('summary')&&e.target.closest('details');if(d&&d.dataset.buka&&LV)LV.buka[d.dataset.buka]=!d.open});
  f.addEventListener('load',()=>{if(!LV||!f.contentDocument)return;
    f.contentDocument.addEventListener('click',e=>{e.preventDefault();const t=e.target.closest&&e.target.closest('[data-simpul]');if(!t||!LV||!lvLayar().akar)return;
      LV.jalur=t.dataset.simpul==='akar'?'':t.dataset.simpul;LV.tab='atur';LV.kunci='';lvGambar()});
    lvSkala();lvPratinjau()});
  f.srcdoc=lvDok();
  if(typeof ResizeObserver==='function'){LV.ukur=new ResizeObserver(()=>lvSkala());LV.ukur.observe(D.querySelector('.lv-kanvas'))}
  D.addEventListener('close',lvSelesai);
  lvGambar();
}
/* Dialog ditutup (Selesai atau Esc): lepaskan sumber daya, gambar ulang editor. */
function lvSelesai(tanpaGambar){
  if(!LV||(tanpaGambar!==true&&D.open))return; /* peristiwa 'close' datang belakangan: abaikan bila dialog sudah dibuka lagi */
  if(LV.ukur)LV.ukur.disconnect();
  Object.values(LV.url).forEach(u=>{if(u.startsWith('blob:'))URL.revokeObjectURL(u)});
  LV=null;
  if(tanpaGambar!==true)render();
}
function lvAksi(a,id){
  if(!LV)return;
  if(a==='pilih'){const j=id==='akar'?'':id;if(j===LV.jalur&&!LV.tambah)LV.tab='atur';LV.jalur=j;LV.kunci=''}
  else if(a==='tab'){LV.tab=id;LV.kunci='';LV.tambah=false;LV.status=false}
  else if(a==='ukuran')LV.ukuran=+id;
  else if(a==='tambahbuka')LV.tambah=!LV.tambah;
  else if(a==='tambah')return lvTambah(id);
  else if(a==='ganda'||a==='naik'||a==='turun'||a==='hapus')return lvSusun(a);
  else if(a==='urung')return lvUrung();
  else if(a==='status'){LV.status=true;LV.baru=false;LV.tab='susunan'}
  else if(a==='statusbuat'){const k=D.querySelector('#lv-st-kum'),m=D.querySelector('#lv-st-menu');return lvBuatStatus(k?k.value:'',[...D.querySelectorAll('#lv-isi [data-st]:checked')].map(x=>x.dataset.st),!!(m&&m.checked))}
  else if(a==='baru'){LV.baru=!LV.baru&&!LV.status;LV.status=false;LV.tab='susunan';lvGambar();const n=D.querySelector('#lv-nama');if(n)n.focus();return}
  else if(a==='buat'){const n=D.querySelector('#lv-nama');return lvLayarBaru(n&&n.value)}
  else if(a==='hapuslayar')return lvLayarHapus();
  else if(a==='layar'){LV.id=id;LV.jalur='';LV.kunci=''}
  else if(a==='kosong'){lvSet(id,'');LV.kunci=''}
  else if(a==='tema-hapus'){lvUbah(()=>{delete LV.s.tema})}
  else if(a==='json'){const s=LV.s;lvSelesai(true);ideLayar(s,true);return}
  else if(a==='tutup'){D.close();return}
  lvPesan('');lvGambar();
}
