/* ═══ editor/desktop/tampil.js — tombol dan dialog "Proyek & GitHub" (aplikasi Windows) ═══
   Semua tombol berawalan data-a="dk-"; diteruskan aksi.js ke aksiDesktop. Di web tidak ada tombol yang muncul. */
let dkDialogId=null,dkSibuk=false;

const dkPustaka=()=>desktop?'<button data-a="dk-buka">📂 Buka folder proyek</button><button data-a="dk-baru-gh">📥 Ambil dari GitHub</button>':'';
function dkKartu(id){
  if(!desktop)return'';
  const L=dkTautan(id);
  const teks=!L?'⚠ Belum disimpan ke folder':dkTahan.has(id)?'⚠ Folder berbeda dengan aplikasi':L.galat?'⚠ Folder tidak bisa ditulis':'📁 '+L.folder;
  return `<div class="row sp" style="margin-top:8px;gap:8px"><small class="sub" style="overflow-wrap:anywhere;min-width:0">${esc(teks)}</small><button class="sm" data-a="dk-proyek" data-id="${id}">Proyek &amp; GitHub</button></div>`;
}
const dkMenu=id=>desktop&&id?[{label:'📁 Proyek & GitHub…',a:'dk-proyek',id}]:[];
function dkSesudahBaru(id){
  if(desktop)setTimeout(()=>ask('Simpan cerita baru ini ke sebuah folder di komputer? (disarankan)',()=>{dkPilihUntuk(id).catch(e=>warn(e.message))}),50);
}

const dkIsian=(repo,cabang)=>`<label>Repo (pemilik/nama)</label><input id="dk-repo" autocomplete="off" spellcheck="false" placeholder="nama-anda/cerita-saya" value="${esc(repo||'')}"><label>Cabang</label><input id="dk-cabang" autocomplete="off" value="${esc(cabang||'main')}"><label>Token fine-grained</label><input id="dk-token" type="password" autocomplete="off" placeholder="github_pat_…"><p class="sub">Buat di github.com › Settings › Developer settings › Fine-grained tokens. Pilih <b>Only select repositories</b> (satu repo ini), izin <b>Contents: Read and write</b>. Token disimpan di Windows, tidak di folder proyek.</p>`;

async function dkIsiDialog(id,pesan,salah){
  const h=document.getElementById('dk-isi');if(!h||dkDialogId!==id)return;
  const L=dkTautan(id);
  let isi=`<h3>Folder</h3><p class="sub" style="overflow-wrap:anywhere">${L?esc(L.folder):'Belum ada folder. Cerita hanya tersimpan di dalam aplikasi.'}</p>`+
    (L&&L.galat?`<p class="ide-err">⚠ ${esc(L.galat)}</p>`:'')+
    (dkTahan.has(id)?`<p class="ide-err">⚠ Isi folder berbeda dengan aplikasi. Simpan otomatis dihentikan.</p><div class="row" style="flex-wrap:wrap"><button data-a="dk-pakai-folder" data-id="${id}">Pakai versi folder</button><button data-a="dk-pakai-app" data-id="${id}">Pakai versi aplikasi</button></div>`:'')+
    `<div class="row"><button data-a="dk-folder" data-id="${id}">${L?'Ganti folder':'Pilih folder'}</button></div>`;
  if(L){
    const set=await ghSetelan(L.folder).catch(()=>null),ada=set?await dkPanggil('gh_token_ada',{repo:set.repo}):false;
    isi+=`<h3 style="margin-top:14px">GitHub</h3>`+(ada
      ?`<p class="sub" style="overflow-wrap:anywhere">${esc(set.repo)} · cabang ${esc(set.cabang)}</p><div class="row" style="flex-wrap:wrap"><button class="pr" data-a="dk-gh-simpan" data-id="${id}">Simpan ke GitHub</button><button data-a="dk-gh-ambil" data-id="${id}">Ambil dari GitHub</button><button data-a="dk-gh-keluar" data-id="${id}">Keluar</button></div>`
      :dkIsian(set&&set.repo,set&&set.cabang)+`<div class="row"><button class="pr" data-a="dk-gh-masuk" data-id="${id}">Masuk</button></div>`);
  }
  const data=await dkPanggil('lokasi_data').catch(()=>null);
  if(data)isi+=`<p class="sub" style="margin-top:14px;overflow-wrap:anywhere">Data aplikasi: ${esc(data.folder)}</p>`+(data.portabel?'':'<p class="ide-err">⚠ Folder tempat Divonel.exe tidak bisa ditulis, jadi data masuk ke drive C:. Pindahkan Divonel.exe ke folder biasa, mis. D:\\Divonel.</p>');
  if(pesan)isi+=`<p class="${salah?'ide-err':'ide-ok'}" id="dk-pesan">${esc(pesan)}</p>`;
  if(document.getElementById('dk-isi')===h&&dkDialogId===id)h.innerHTML=isi;
}
function dkDialog(id,pesan,salah){
  const s=cariCerita(id);if(!s)return;
  dkDialogId=id;
  dlg(`<h2>Proyek &amp; GitHub</h2><p class="sub">${esc(s.title)}</p><div id="dk-isi"><p class="sub">Memuat…</p></div><div class="row" style="justify-content:flex-end;margin-top:12px"><button data-a="dx">Tutup</button></div>`,null);
  return dkIsiDialog(id,pesan,salah);
}
function dkBentrok(id){
  if(!desktop||db.active!==id)return;
  if(D.open&&dkDialogId!==id){toast('Folder proyek berbeda dengan aplikasi. Buka "Proyek & GitHub".');return}
  setTimeout(()=>dkDialog(id),0);
}
function dkBentrokGitHub(id,arah){
  dkDialogId=id;
  dlg(`<h2>Ada perubahan di dua sisi</h2><p class="sub">Komputer ini <b>dan</b> GitHub sama-sama berubah sejak terakhir disamakan. Belum ada yang ditimpa. Pilih versi yang dipakai:</p><div class="row" style="flex-wrap:wrap"><button data-a="dk-gh-pakai-sini" data-id="${id}">Pakai versi komputer</button><button data-a="dk-gh-pakai-gh" data-id="${id}">Pakai versi GitHub</button></div><p class="sub">Versi komputer: versi GitHub tetap ada di riwayat repo. Versi GitHub: versi komputer disalin ke folder .cadangan.</p><div class="row" style="justify-content:flex-end;margin-top:12px"><button data-a="dx">Batal</button></div>`,null);
}

/* Satu pekerjaan pada satu waktu; hasil dan galat tampil di dialog. */
async function dkKerja(id,pesanJalan,kerja){
  if(dkSibuk){toast('Tunggu, masih bekerja…');return}
  dkSibuk=true;
  try{
    await dkDialog(id,pesanJalan);
    const hasil=await kerja();
    if(D.open&&dkDialogId===id)await dkIsiDialog(id,hasil||'');
    else if(hasil)toast(hasil);
  }catch(e){
    if(e instanceof GhBentrok)dkBentrokGitHub(id);
    else{const m=String((e&&e.message)||e);if(D.open&&dkDialogId===id)await dkIsiDialog(id,m,true);else warn(m)}
  }finally{dkSibuk=false}
}
const dkGagal=e=>warn(String((e&&e.message)||e));

function aksiDesktop(a,id){
  if(!a.startsWith('dk-'))return undefined;
  if(!desktop)return false;
  const isi=n=>{const e=document.getElementById(n);return e?e.value:''};
  switch(a){
    case 'dk-proyek':dkDialog(id);break;
    case 'dk-buka':dkBuka().catch(dkGagal);break;
    case 'dk-folder':dkPilihUntuk(id).then(ok=>{if(ok)dkDialog(id,'Folder tersambung.')}).catch(dkGagal);break;
    case 'dk-pakai-folder':dkKerja(id,'Memuat versi folder…',async()=>{const f=dkTautan(id).folder;await dkCadangAplikasi(id,f);await dkMuatFolder(f);return'Versi folder dipakai. Versi aplikasi ada di .cadangan.'});break;
    case 'dk-pakai-app':dkKerja(id,'Menulis versi aplikasi…',async()=>{dkTahan.delete(id);const h=await dkSimpan(id,true);if(h!=='tersimpan')throw new Error('Folder tidak bisa ditulis.');render();return'Versi aplikasi dipakai. Versi folder sebelumnya ada di .cadangan.'});break;
    case 'dk-gh-masuk':{const repo=isi('dk-repo'),cabang=isi('dk-cabang'),token=isi('dk-token');dkKerja(id,'Memeriksa token…',async()=>{await ghMasuk(dkTautan(id).folder,repo,cabang,token);return'Sudah masuk.'});break}
    case 'dk-gh-keluar':dkKerja(id,'Keluar…',async()=>{await ghKeluar(dkTautan(id).folder);return'Sudah keluar. Token dihapus dari Windows.'});break;
    case 'dk-gh-simpan':dkKerja(id,'Menyimpan ke GitHub…',()=>ghSimpan(id));break;
    case 'dk-gh-ambil':dkKerja(id,'Mengambil dari GitHub…',()=>ghAmbil(id));break;
    case 'dk-gh-pakai-sini':dkKerja(id,'Menyimpan versi komputer…',()=>ghSimpan(id,true));break;
    case 'dk-gh-pakai-gh':dkKerja(id,'Mengambil versi GitHub…',()=>ghAmbil(id,true));break;
    case 'dk-baru-gh':dkDialogId=null;dlg(`<h2>Ambil dari GitHub</h2><p class="sub">Untuk komputer yang belum punya proyeknya. Setelah menekan tombol, pilih folder kosong.</p>${dkIsian('','main')}<p id="dk-pesan" class="ide-err"></p><div class="row" style="justify-content:flex-end"><button data-a="dx">Batal</button><button class="pr" data-a="dk-ambil-baru">Pilih folder dan ambil</button></div>`,null);break;
    case 'dk-ambil-baru':{
      if(dkSibuk)break;dkSibuk=true;
      const p=document.getElementById('dk-pesan');if(p)p.textContent='Mengambil…';
      ghAmbilBaru(isi('dk-repo'),isi('dk-cabang'),isi('dk-token')).then(s=>{if(s){D.close();diPustaka=false;docView='main';render();toast('Proyek diambil dari GitHub.')}else if(p)p.textContent=''}).catch(e=>{const m=String((e&&e.message)||e);if(p&&D.open)p.textContent=m;else warn(m)}).finally(()=>{dkSibuk=false});
      break;
    }
  }
  return false;
}
