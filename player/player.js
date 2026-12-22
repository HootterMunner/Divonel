/* ═══ player/player.js — pemain (Play) ═══
   Pembantu bersama (db, S, esc, dlg, toast, warn), simpan/muat pemain, renderer Play (vPlay, latarGambar),
   jalankanJs, pustaka skrip, migrasi, aksiPlay. Ikut ke HTML ekspor; editor memakainya juga di tab Main. */
/* ── Pembantu bersama (editor & ekspor) ── */
console.log("Player script loaded!");
let db={stories:[],active:null},onSave=null,askFn=null;
let save=()=>{};
const uid=()=>Math.random().toString(36).slice(2,10);
const S=()=>db.stories.find(s=>s.id===db.active);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ╔═══ AWAL FUNGSI sanitizeHTML ═══╗ */
const sanitizeHTML = (html) => {
  if(!html) return '';
  let clean = String(html).replace(/<(script|iframe|object|embed|style)[^>]*>[\s\S]*?<\/\1>/gi, '');
  clean = clean.replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '');
  clean = clean.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, '');
  return clean;
};
/* ╚═══ AKHIR FUNGSI sanitizeHTML ═══╝ */
const P=(s,id)=>s.passages.find(p=>p.id===id);
const $=id=>document.getElementById(id);
const D=$('dlg');
const dlg=(h,fn)=>{D.innerHTML=h;onSave=fn;if(!D.open)D.showModal()};
function toast(m){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{t.hidden=true},3500)}
function warn(m){if(D.open){let e=D.querySelector('#derr');if(!e){e=document.createElement('p');e.id='derr';e.className='err';D.prepend(e)}e.textContent=m}else toast(m)}
function ask(m,f){askFn=f;dlg(`<h2 style="font-size:15px">${esc(m)}</h2><div class="row" style="justify-content:flex-end;margin-top:12px"><button data-a="dx">Batal</button><button class="pr" data-a="askyes">Ya, lanjutkan</button></div>`,null)}
const empty=(t,s,x='')=>`<div class="empty"><b>${t}</b>${s}<div class="row" style="justify-content:center;margin-top:14px">${x}</div></div>`;
const head=(t,s)=>`<h1>${t}</h1><p class="sub">${s}</p>`;
function stageCss(){
  const t=(eng&&eng.tema)||{},z=v=>String(v).replace(/[^\w#(),.% \-]/g,''),c=[];
  if(t.latar)c.push(`--bg:${z(t.latar)};background:${z(t.latar)}`);
  if(t.kartu)c.push(`--card:${z(t.kartu)}`);
  if(t.teks)c.push(`--t:${z(t.teks)};--t2:${z(t.teks)};color:${z(t.teks)}`);
  if(t.aksen)c.push(`--p:${z(t.aksen)}`);
  if(t.font)c.push(`font-family:${({serif:'Georgia,serif',mono:'ui-monospace,monospace',sans:'inherit'})[t.font]||z(t.font)}`);
  if(t.ukuran)c.push(`font-size:${Math.max(12,Math.min(24,+t.ukuran||14))}px`);
  const f=eng&&eng.fx&&eng.fx.masuk;if(f)c.push(`animation:fin ${f}ms ease both`);
  return c.join(';');
}
/* Simpan/muat pemain: lihat player-simpan.js. Riwayat perubahan dan jejak alasan: lihat player-riwayat.js. */
/* Gambar latar bagian aktif (passage.gambar = id aset). Dibaca SETELAH vPlay0 (jalankanJs bisa memindah scene).
   Editor (kaitScene terisi): src diisi sesudah render oleh pasangGambar lewat resolveAset. Ekspor: src dari s.aset[id].data (data URI gambar). */
const DATA_GAMBAR=/^data:image\/(?:png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+\/=]+$/;
function latarGambar(s){
  try{
    if(!eng||!eng.inti||eng.err.length||eng.banner)return '';
    const p=P(s,eng.inti.tampilan().scene),g=p&&typeof p.gambar==='string'?p.gambar:'';
    if(!g)return '';
    let src='';
    if(!kaitScene){const a=s.aset&&Object.prototype.hasOwnProperty.call(s.aset,g)?s.aset[g]:null,d=a&&typeof a.data==='string'?a.data:'';if(!DATA_GAMBAR.test(d))return '';src=` src="${d}"`}
    return `<img class="bgi" alt="" data-gambar="${esc(g)}"${src}>`;
  }catch(e){return ''}
}
function cssBagian(s){try{const sc=eng&&eng.inti&&eng.inti.tampilan().scene,p=sc&&P(s,sc);if(!p)return '';return komposisi(s,p).css.replace(/<\/?style[^>]*>/gi,'').replace(/@import[^;]*;?/gi,'').replace(/expression\s*\(/gi,'x(').replace(/url\(\s*(?!['"]?data:image)[^)]*\)/gi,'none')}catch(_){return ''}}
function vPlay(s){if(kaitScene)kaitScene(eng);const o=vPlay0(s),g=latarGambar(s),css=cssBagian(s);const hasil=`<div class="stage${g?' gb':''}" style="${stageCss()}">${css.trim()?`<style>${css}</style>`:''}${g}${o}</div>`;return hasil+((kaitScene||window.PRATINJAU)?vJejak()+vRiwayat():'')}
function vPlay0(s){
  const h0=ok=>`<div class="row sp">${head('Main',esc(s.title))}<div class="row">${ok?'<button data-a="sv">Simpan</button><button data-a="ld">Muat</button>':''}<button data-a="rs">Mulai ulang</button></div></div>`,h=h0(false);
  if(!s.passages.length)return h+empty('Cerita masih kosong','Tulis bagian di tab Editor.');
  if(!s.passages.some(p=>p.start))return h+empty('Tidak ada bagian awal','Tandai satu bagian sebagai awal di Editor.');
  if(!eng){mulaiMain(s);if(!eng.err.length){sinkronNyata();const r=bacaRec(s.id,'auto');if(r)eng.banner=r}}
  jalankanJs(s);
  if(eng.err.length)return h+`<div class="card"><h3>Ada yang perlu diperbaiki</h3>${eng.err.map(m=>`<p>• ${esc(m)}</p>`).join('')}</div>`;
  if(eng.dirty){eng.dirty=false;jadwalAuto(s)}
  if(eng.banner){const r=eng.banner;return h+`<div class="card"><h3>Lanjutkan dari “${esc((P(s,r.scene)||{}).title||r.judul)}”?</h3><p>Disimpan ${esc(fmtT(r.t))} · Bagian ke-${r.n}</p><div class="row" style="margin-top:10px"><button class="pr" data-a="lanjut">Lanjutkan</button><button data-a="baru">Mulai baru</button></div></div>`}
  let v;try{v=eng.inti.tampilan()}catch(e){return h+`<div class="card"><h3>Terjadi kesalahan</h3><p>${esc(e.message)}</p></div>`}
  const mulai=(s.passages.find(p=>p.id===v.scene)||{}).start,pil=v.elemen.filter(e=>e.jenis==='pilihan');
  let o=h0(true)+`<div class="row sp" style="margin-bottom:8px"><span class="sub" style="margin:0">Bagian ${eng.hist.length+1+(eng.base||0)}</span>${eng.hist.length?'<button class="sm" data-a="bk">← Kembali</button>':''}</div><div class="card">`;
  v.elemen.forEach(e=>{if(e.jenis==='judul')o+=`<div class="row sp"><h2 style="margin:0">${esc(e.isi)}</h2>${mulai?'<span class="badge">Awal</span>':''}</div>`;else if(e.jenis==='teks')o+=`<p class="pc" style="color:var(--t);font-size:15px;margin-top:10px">${sanitizeHTML(e.isi)}</p>`});
  if(!v.elemen.some(e=>e.jenis==='teks')&&!(eng.extra||[]).length)o+='<p class="sub" style="margin-top:10px"><i>Bagian ini belum memiliki teks.</i></p>';(eng.extra||[]).forEach(t=>o+=`<p class="pc" style="color:var(--t);font-size:15px;margin-top:10px">${sanitizeHTML(t)}</p>`);
  o+='</div>';
  if(!pil.length)return o+empty('Cerita berakhir di sini','Tidak ada pilihan lagi untuk dilanjutkan.',`<button class="pr" data-a="rs">Mulai ulang</button>`+(eng.hist.length?'<button data-a="bk">Kembali ke bagian sebelumnya</button>':''));
  const tombol=(c,i)=>c.nonaktif?`<button class="ch terkunci" disabled aria-disabled="true"><i>${i+1}</i><span style="flex:1">${esc(c.label)}${c.alasan?`<small class="sub" style="display:block">🔒 ${esc(c.alasan)}</small>`:''}</span></button>`:`<button class="ch" data-a="go" data-id="${c.id}"><i>${i+1}</i><span style="flex:1">${esc(c.label)}</span></button>`;
  const utama=pil.filter(c=>c.lapis!=='lainnya'),lain=pil.filter(c=>c.lapis==='lainnya');
  return o+`<p class="sub">Pilihan:</p>`+utama.map((c,i)=>tombol(c,i)).join('')+(lain.length?`<details class="lainnya"><summary class="sub">Lainnya (${lain.length})</summary>`+lain.map((c,i)=>tombol(c,utama.length+i)).join('')+'</details>':'');
}
function jalankanJs(s){
  if(!eng||!eng.inti||eng.err.length)return;
  const st=eng.inti.status,N=k=>pre(String(k));
  for(let n=0;n<20;n++){
    const sc=eng.inti.tampilan().scene;
    if(eng.lastScene===sc)return;
    eng.lastScene=sc;eng.extra=[];eng.tema=null;eng.fx=null;
const p=P(s,sc);if(!p)return;const kp=komposisi(s,p);if(!kp.js.trim())return;const jsKode=pustaka(s).js+'\n'+kp.js;
    let ke=null;
    const g={baca:k=>st.baca(N(k)),tulis:(k,v)=>st.tulis(N(k),v),tambah:(k,a)=>st.tulis(N(k),(Number(st.baca(N(k)))||0)+Number(a)),punya:i=>st.punya(i),ambil:i=>st.tambahItem(i),buang:i=>st.hapusItem(i),acak:(a,b)=>a+Math.floor(eng.inti.acak()*(b-a+1)),acakBerbobot:d=>Mesin.hitung({acakBerbobot:d},st,eng.inti.acak),ada:k=>st.ada(N(k)),hapus:k=>st.hapus(N(k)),anak:k=>st.anak(k===undefined?'':N(k)),cocok:pola=>st.cocok(N(pola)).map(m=>({kunci:m.kunci,nama:m.nama,nilai:m.nilai})),jejak:()=>eng.inti.jejak.daftar(),pancar:n=>eng.inti.pancar(String(n)),tunggu:(n=1)=>eng.inti.tick(Math.floor(+n||0)),teks:t=>eng.extra.push(String(t)),pergi:t=>{ke=t},tema:o=>{eng.tema=o?Object.assign({},eng.tema,o):null},fade:(a,b)=>{eng.fx={masuk:Math.max(0,Math.min(3000,+a||0)),keluar:Math.max(0,Math.min(3000,+b||0))}}};
    try{new Function('g',jsKode)(g)}catch(e){eng.err=[`Bagian "${p.title}" (JavaScript): ${e.message}`];return}
    if(ke===null)return;
    const id=titleIds(s).get(String(ke).trim().toLowerCase());
    if(!id){eng.err=[`g.pergi: bagian "${ke}" tidak ditemukan`];return}
    try{eng.inti.pindahKe(id)}catch(e){eng.err=[e.message];return}
  }
}
const gabung=p=>[(p.masuk||'').trim(),(p.kode||'').trim(),(p.js||'').trim()?'js\n'+p.js:''].filter(Boolean).join('\n');
const pisah=t=>{t=String(t||'');const m=t.match(/^[ \t]*js[ \t]*$/m),a=m?t.slice(0,m.index):t,js=m?t.slice(m.index+m[0].length).replace(/^\r?\n/,''):'',c=a.match(/^[ \t]*css[ \t]*$/m);return c?{kode:a.slice(0,c.index),css:a.slice(c.index+c[0].length).replace(/^\r?\n/,''),js}:{kode:a,css:'',js}};
const mode=f=>f.mode||(f.lib?'bersama':'biasa');
const nm=t=>String(t||'').trim().toLowerCase().replace(/\s+/g,' ');
const terhubung=(f,p)=>mode(f)==='biasa'&&((p.refs||[]).includes(f.id)||(nm(f.name)===nm(p.title)&&!(p.noAuto||[]).includes(f.id)));
function pustaka(s){const fn={};let js='';(s.files||[]).filter(f=>mode(f)==='bersama').forEach(f=>{const k=pisah(f.code);ekspansi(tokKode(k.kode),fn,0);js+=k.js+'\n'});return{fn,js}}
function komposisi(s,p){const k=[],j=[],c=[];(s.files||[]).forEach(f=>{const m=mode(f);if(m==='bersama'||(m==='biasa'&&!terhubung(f,p)))return;const x=pisah(f.code);k.push(x.kode);j.push(x.js);c.push(x.css)});return{kode:k.join('\n'),js:j.join('\n'),css:c.join('\n')}}
function migrasi(s){
  s.files=s.files||[];s.folders=s.folders||[];
  s.passages.forEach(p=>{const kode=gabung(p);if(!kode.trim())return;
    let fo=s.folders.find(x=>x.name==='Bagian'&&!x.parent);if(!fo){fo={id:uid(),name:'Bagian',parent:null};s.folders.push(fo)}
    const f={id:uid(),name:p.title,folder:fo.id,code:kode,lib:false};s.files.push(f);
    p.refs=[...(p.refs||[]),f.id];p.masuk='';p.kode='';p.js=''});
}
/* ── Aksi klik pemain (dipakai editor di tab Main dan oleh ekspor).
   Hasil: undefined = bukan aksi pemain; true = gambar ulang; false = sudah ditangani. ── */
function aksiPlay(a,id,el){
  const s=S();
  if(a==='go'&&eng&&eng.fx&&eng.fx.keluar&&window.__fo!==2){if(window.__fo!==1){window.__fo=1;const sg=$('app').querySelector('.stage');if(sg)sg.style.cssText+=`;transition:opacity ${eng.fx.keluar}ms;opacity:0`;setTimeout(()=>{window.__fo=2;el.click()},eng.fx.keluar)}return false}
  if(window.__fo===2)window.__fo=0;
  switch(a){
    case 'go':if(eng&&eng.inti){let lb='Pilihan';try{const el=eng.inti.tampilan().elemen.find(x=>x.jenis==='pilihan'&&x.id===(/^\d+$/.test(id)?+id:id));if(el)lb='Setelah “'+el.label+'”'}catch(e){}riwayatMulai(lb);sinkronNyata();try{eng.inti.mulaiCatat();let oke=false;try{oke=eng.inti.kirim({aksi:'pilih',id:/^\d+$/.test(id)?+id:id})}finally{var u=eng.inti.selesaiCatat()}if(oke){if(u){eng.hist.push(u);if(eng.hist.length>BATAS_RIWAYAT){eng.hist.shift();eng.base=(eng.base||0)+1}}else{eng.base=(eng.base||0)+eng.hist.length;eng.hist=[]}eng.dirty=true}}catch(e){warn('Tidak bisa dilanjutkan: '+e.message)}riwayatSelesai()}return true;
    case 'bk':if(eng&&eng.hist.length){eng.inti.urungkan(eng.hist.pop());eng.extra=[];eng.lastScene=eng.inti.tampilan().scene;eng.dirty=true}return true;
    case 'rs':if(s)hapusAuto(s.id);eng=null;return true;
    case 'jejak':if(eng)eng.jejakBuka=!eng.jejakBuka;return true;
    case 'riwayat':if(eng)eng.riwayatBuka=!eng.riwayatBuka;return true;
    case 'jejak-hapus':if(eng&&eng.inti&&eng.inti.jejak)eng.inti.jejak.bersihkan();return true;
    case 'sv':case 'ld':if(s&&eng&&eng.inti&&!eng.err.length)slotDlg(s,a);return false;
    case 'sv-go':{const n=+id,tulis=()=>{toast(saveGame(s,n)?`Tersimpan di slot ${n}`:'Gagal menyimpan: penyimpanan browser penuh atau diblokir');render()};if(bacaRec(s.id,n))ask(`Timpa simpanan slot ${n}?`,tulis);else{D.close();tulis()}return false}
    case 'ld-go':{try{loadGame(s,id==='auto'?'auto':+id)}catch(e){warn('Tidak bisa memuat: '+e.message);return false}D.close();toast('Permainan dimuat');render();return false}
    case 'lanjut':if(eng){try{loadGame(s,'auto')}catch(e){hapusAuto(s.id);eng.banner=null;toast('Simpanan otomatis tidak cocok lagi dengan cerita ini. Dimulai dari awal.')}}return true;
    case 'baru':if(eng){hapusAuto(s.id);eng.banner=null}return true;
    case 'askyes':{D.close();const f=askFn;askFn=null;if(f)f();save();return true}
    case 'dx':D.close();return false;
  }
}

// Jembatan untuk Editor
// Jembatan untuk Editor (VERSI FINAL)
window.putarCeritaDariEditor = function(dataCerita) {
  console.log("Menerima perintah putar:", dataCerita.title);
  
  // 1. Masukkan ke DB
  db.stories = db.stories.filter(s => s.id !== dataCerita.id);
  db.stories.push(dataCerita);
  db.active = dataCerita.id;

  // 2. Panggil mulaiMain DENGAN PARAMETER dataCerita!
  if (typeof mulaiMain === 'function') {
    mulaiMain(dataCerita); 
  }

  // 3. Gambar layarnya! (Ini fungsi asli dari player.js Anda)
  if (typeof vPlay === 'function') {
    const app = document.getElementById('app');
    if (app) app.innerHTML = vPlay(dataCerita);
  }
};
/* "Coba ubah": editor meminta satu nilai di game yang sedang jalan diubah (tanpa mengubah cerita). */
window.cobaUbahDariEditor=function(k,raw){
  const balas=(ok,pesan)=>{try{window.parent.postMessage({tipe:'divonel-coba',ok,pesan},'*')}catch(e){}};
  if(!eng||!eng.inti)return balas(false,'Play belum berjalan. Perbaiki dulu masalah di cerita.');
  let v;try{const o=parseAwal(k+' = '+raw);v=o[k];if(v===undefined)throw new Error('Nilai tidak dimengerti')}catch(e){return balas(false,'Nilai tidak sah: '+e.message)}
  try{
    riwayatMulai('Kamu mengubah '+k);
    eng.inti.status.tulis(k,v);
    riwayatSelesai();eng.dirty=true;
    const s=S();if(s&&typeof vPlay==='function')document.getElementById('app').innerHTML=vPlay(s);
    balas(true,'Nilai diubah di Play');
  }catch(e){eng.sedang=null;balas(false,e.message)}
};
