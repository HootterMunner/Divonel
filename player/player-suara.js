/* ═══ player/player-suara.js — suara latar per bagian (passage.suara = id aset audio) ═══
   Satu pemutar tunggal di luar tampilan, jadi musik TIDAK mulai ulang tiap klik: hanya berganti bila bagian berikutnya
   memakai suara lain, dan berhenti bila bagian berikutnya tanpa suara. Browser menahan suara sebelum pemain mengklik
   sesuatu, jadi pemutaran dicoba lagi pada klik/tombol pertama. Tombol 🔊/🔇 (disimpan di browser) membisukan.
   Sumber: ekspor = data URI di s.aset[id].data; editor = kaitSuara (diisi editor, mengembalikan URL blob).
   Memakai global player-data/ui/tampilan (eng, P, S) saat dijalankan. Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
let kaitSuara=null; /* editor mengisi: async (idCerita, idAset) => url atau null */
const DATA_SUARA=/^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/i;
const suara={id:null,el:null,tok:0};
let bisuMem=null; /* cadangan bila penyimpanan browser diblokir */
const suaraBisu=()=>{if(bisuMem!==null)return bisuMem;try{return gudang.baca('divonel-bisu')==='1'}catch(e){return false}};
function suaraAtur(bisu){bisuMem=!!bisu;try{gudang.tulis('divonel-bisu',bisu?'1':'0')}catch(e){} suaraTerapkan()}
const adaSuara=s=>!!(s&&s.passages&&s.passages.some(p=>typeof p.suara==='string'&&p.suara));
function suaraIdAktif(s){
  try{const sc=eng&&eng.inti&&!eng.banner&&eng.inti.tampilan().scene,p=sc&&P(s,sc);return p&&typeof p.suara==='string'?p.suara:''}catch(e){return ''}
}
async function suaraSumber(s,id){
  if(kaitSuara)return kaitSuara(s.id,id);
  const a=s.aset&&Object.prototype.hasOwnProperty.call(s.aset,id)?s.aset[id]:null,d=a&&typeof a.data==='string'?a.data:'';
  return DATA_SUARA.test(d)?d:null;
}
function suaraHenti(){
  suara.tok++;
  if(suara.el){try{suara.el.pause();const u=suara.el.src;suara.el.removeAttribute('src');suara.el.load();if(u&&u.startsWith('blob:'))URL.revokeObjectURL(u)}catch(e){}}
  suara.el=null;suara.id=null;
}
function suaraTerapkan(){
  const e=suara.el;if(!e)return;
  if(suaraBisu()){e.pause();return}
  if(e.paused){const p=e.play();if(p&&p.catch)p.catch(()=>{})} /* ditolak browser sebelum ada klik: dicoba lagi pada klik berikutnya */
}
async function suaraSinkron(s){
  if(!s||!document.querySelector('#app .stage')){suaraHenti();return}
  const id=suaraIdAktif(s);
  if(!id){if(suara.id!==null)suaraHenti();return}
  if(id===suara.id&&suara.el){suaraTerapkan();return}
  const tok=++suara.tok;
  let src=null;try{src=await suaraSumber(s,id)}catch(e){}
  if(tok!==suara.tok)return; /* sudah ada permintaan yang lebih baru */
  const lama=suara.el;
  if(lama){try{lama.pause();const u=lama.src;lama.removeAttribute('src');if(u&&u.startsWith('blob:'))URL.revokeObjectURL(u)}catch(e){}}
  suara.el=null;suara.id=null;
  if(!src)return;
  const a=new Audio();a.loop=true;a.volume=Math.max(0,Math.min(1,(+aturBaca('volume','60')||0)/100));a.preload='auto';a.src=src;
  suara.el=a;suara.id=id;suaraTerapkan();
}
try{
  const coba=()=>{if(suara.el&&suara.el.paused&&!suaraBisu())suaraTerapkan()};
  document.addEventListener('click',coba,true);document.addEventListener('keydown',coba,true);
  setInterval(()=>{if(suara.el&&!document.querySelector('#app .stage'))suaraHenti()},1500); /* pemain meninggalkan layar Play */
}catch(e){}
