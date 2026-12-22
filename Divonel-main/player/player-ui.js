/* ═══ player/player-ui.js — pembantu antarmuka umum ═══
   Dialog, toast, peringatan, konfirmasi, tampilan kosong, judul. Memakai DOM (#dlg).
   Bagian dari pecahan player.js (Tahap 2). Urutan muat: player-data, player-ui, player-tampilan, player-aksi. Ikut ke HTML ekspor. */
const $=id=>document.getElementById(id);
const D=$('dlg');
const dlg=(h,fn)=>{D.innerHTML=h;onSave=fn;if(!D.open)D.showModal()};
function toast(m){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{t.hidden=true},3500)}
function warn(m){if(D.open){let e=D.querySelector('#derr');if(!e){e=document.createElement('p');e.id='derr';e.className='err';D.prepend(e)}e.textContent=m}else toast(m)}
function ask(m,f){askFn=f;dlg(`<h2 style="font-size:15px">${esc(m)}</h2><div class="row" style="justify-content:flex-end;margin-top:12px"><button data-a="dx">Batal</button><button class="pr" data-a="askyes">Ya, lanjutkan</button></div>`,null)}
const empty=(t,s,x='')=>`<div class="empty"><b>${t}</b>${s}<div class="row" style="justify-content:center;margin-top:14px">${x}</div></div>`;
const head=(t,s)=>`<h1>${t}</h1><p class="sub">${s}</p>`;
/* Tempat layar yang bukan dialog (penuh | terbagi | berlapis): satu elemen #ly-host di <body>, di luar #app, sehingga adegan di bawahnya tidak tergambar ulang. */
function layarPasang(tata,html){
  let h=document.getElementById('ly-host');
  if(!h){h=document.createElement('div');h.id='ly-host';document.body.appendChild(h)}
  h.className='ly-host ly-'+tata;h.innerHTML=`<div class="ly-panel">${html}</div>`;
  document.body.classList.toggle('ly-ada-terbagi',tata==='terbagi');
}
function layarLepas(){const h=document.getElementById('ly-host');if(h)h.remove();document.body.classList.remove('ly-ada-terbagi')}

/* Pemain meninggalkan layar Play (mis. pindah tab di editor): buang lapisan layar yang tertinggal. */
try{setInterval(()=>{if(document.getElementById('ly-host')&&!document.querySelector('#app .stage')){layarLepas();if(typeof eng!=='undefined'&&eng&&eng.layar)eng.layar.tumpukan.length=0}},600)}catch(e){}
