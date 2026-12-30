/* ═══ player/player-ui.js — pembantu antarmuka umum ═══
   Dialog, toast, peringatan, konfirmasi, tampilan kosong, judul. Memakai DOM (#dlg).
   Bagian dari pecahan player.js (Tahap 2). Urutan muat: player-data, player-ui, player-tampilan, player-aksi. Ikut ke HTML ekspor. */
const $=id=>document.getElementById(id);
const D=$('dlg');
const dlg=(h,fn)=>{D.innerHTML=h;onSave=fn;D.className='';D.removeAttribute('style');if(!D.open)D.showModal()};
function toast(m){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{t.hidden=true},3500)}
function warn(m){if(D.open){let e=D.querySelector('#derr');if(!e){e=document.createElement('p');e.id='derr';e.className='err';D.prepend(e)}e.textContent=m}else toast(m)}
function ask(m,f){askFn=f;dlg(`<h2 style="font-size:15px">${esc(m)}</h2><div class="row" style="justify-content:flex-end;margin-top:12px"><button data-a="dx">Batal</button><button class="pr" data-a="askyes">Ya, lanjutkan</button></div>`,null)}
const empty=(t,s,x='')=>`<div class="empty"><b>${t}</b>${s}<div class="row" style="justify-content:center;margin-top:14px">${x}</div></div>`;
const head=(t,s)=>`<h1>${t}</h1><p class="sub">${s}</p>`;
/* Tempat layar yang bukan dialog (penuh | terbagi | berlapis): satu elemen #ly-host di <body>, di luar #app, sehingga adegan di bawahnya tidak tergambar ulang. */
function layarPasang(tata,html,gaya,kelas){
  let h=document.getElementById('ly-host');
  if(!h){h=document.createElement('div');h.id='ly-host';document.body.appendChild(h)}
  h.className='ly-host ly-'+tata+(kelas?' '+kelas:'');h.style.cssText=gaya||'';h.innerHTML=`<div class="ly-panel">${html}</div>`;
  document.body.classList.toggle('ly-ada-terbagi',tata==='terbagi');
}
function layarLepas(){const h=document.getElementById('ly-host');if(h)h.remove();document.body.classList.remove('ly-ada-terbagi')}

/* ── Pemberitahuan: paling banyak 3 tampil, sisanya antre. Hilang sendiri atau diketuk; tidak menghalangi permainan. ── */
const KABAR_TAMPIL=3;
let kabarAntre=[];
function kabarTaruh(html,gaya,kelas){kabarAntre.push({html,gaya,kelas});kabarIsi()}
function kabarIsi(){
  let h=document.getElementById('kabar-host');
  if(!h){if(!kabarAntre.length)return;h=document.createElement('div');h.id='kabar-host';h.setAttribute('role','status');h.setAttribute('aria-live','polite');document.body.appendChild(h)}
  while(kabarAntre.length&&h.children.length<KABAR_TAMPIL){
    const x=kabarAntre.shift(),d=document.createElement('div');
    d.className='ly-kabar'+(x.kelas?' '+x.kelas:'');d.style.cssText=x.gaya||'';d.innerHTML=x.html;
    const tutup=()=>{if(!d.isConnected)return;d.remove();kabarIsi()};
    d.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();tutup()});
    h.appendChild(d);setTimeout(tutup,Math.min(9000,3500+d.textContent.length*50));
  }
  if(!h.children.length)h.remove();
}
function kabarBersih(){kabarAntre=[];const h=document.getElementById('kabar-host');if(h)h.remove()}

/* ── Game hasil ekspor (body.gim): panggung penuh layar, bilah atas tersembunyi, layar penuh. ── */
const diGim=()=>!!(document.body&&document.body.classList.contains('gim'));
const bisaLayarPenuh=()=>{const e=document.documentElement;return !!((e.requestFullscreen&&document.fullscreenEnabled!==false)||e.webkitRequestFullscreen)};
function layarPenuhTogel(){
  try{const e=document.documentElement,ada=document.fullscreenElement||document.webkitFullscreenElement;
    const j=ada?(document.exitFullscreen||document.webkitExitFullscreen).call(document):(e.requestFullscreen||e.webkitRequestFullscreen).call(e);
    if(j&&j.catch)j.catch(()=>toast('Layar penuh ditolak browser'))}catch(_){toast('Layar penuh tidak didukung')}
}
/* Jalur ketuk di tepi atas: menampilkan bilah (judul, Simpan, Muat, Menu, Mulai ulang), lalu sembunyi sendiri. */
const zonaBilah=()=>'<button type="button" class="bilah-zona" data-a="bilah" aria-label="Tampilkan bilah atas"><span>☰</span></button>';
/* Game ekspor yang bilah atasnya selalu terlihat (tegak/lebar): ☰ melayang di pojok kanan atas membuka menu. */
const ikonMenu=()=>'<button type="button" class="bilah-zona melayang" data-a="ly-buka" data-id="menu" aria-label="Menu"><span>☰</span></button>';
let bilahWaktu=null;
function bilahTogel(){
  const s=document.querySelector('#app .stage.penuh');if(!s)return;
  const t=s.classList.toggle('bilah-tampil');clearTimeout(bilahWaktu);
  if(t)bilahWaktu=setTimeout(()=>s.classList.remove('bilah-tampil'),6000);
}

/* Tiga kelas tata letak bersama untuk renderer: tegak | pendek (miring, tinggi < 500px) | lebar. Hanya di game ekspor. */
const kelasLayar=()=>!diGim()?'lebar':innerHeight>innerWidth?'tegak':innerHeight<500?'pendek':'lebar';
/* Ukuran/orientasi berubah: gambar ulang agar tata letak mengikuti kelasnya. */
let ukuranWaktu=null,ukuranLama='';
try{window.addEventListener('resize',()=>{clearTimeout(ukuranWaktu);ukuranWaktu=setTimeout(()=>{
  const u=kelasLayar()+':'+innerWidth+'x'+innerHeight;if(u===ukuranLama)return;ukuranLama=u;
  if(diGim()&&typeof eng!=='undefined'&&eng&&typeof render==='function'&&document.querySelector('#app .stage'))render()},120)})}catch(e){}

/* Pemain meninggalkan layar Play (mis. pindah tab di editor): buang lapisan layar yang tertinggal. */
try{setInterval(()=>{if(document.getElementById('kabar-host')&&!document.querySelector('#app .stage'))kabarBersih();if(document.getElementById('ly-host')&&!document.querySelector('#app .stage')){layarLepas();if(typeof eng!=='undefined'&&eng&&eng.layar)eng.layar.tumpukan.length=0}},600)}catch(e){}
