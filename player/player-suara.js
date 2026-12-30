/* ═══ player/player-suara.js — musik per bagian (passage.suara = id aset audio), efek (passage.bunyi) dan suara ucapan (passage.ucapan) ═══
   Satu pemutar tunggal di luar tampilan, jadi musik TIDAK mulai ulang tiap klik: hanya berganti bila bagian berikutnya
   memakai suara lain, dan berhenti bila bagian berikutnya tanpa suara. Browser menahan suara sebelum pemain mengklik
   sesuatu, jadi pemutaran dicoba lagi pada klik/tombol pertama. Tombol 🔊/🔇 (disimpan di browser) membisukan.
   Sumber: ekspor = data URI di s.aset[id].data; editor = kaitSuara (diisi editor, mengembalikan URL blob).
   Memakai global player-data/ui/tampilan (eng, P, S) saat dijalankan. Ikut ke HTML ekspor. Tidak boleh memakai apa pun dari editor/. */
let kaitSuara=null; /* editor mengisi: async (idCerita, idAset) => url atau null */
const DATA_SUARA=/^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/i;
const BERKAS_SUARA=/^aset\/[A-Za-z0-9][\w.-]{0,80}\.(?:mp3|ogg|wav|m4a|aac)$/;
const suara={id:null,el:null,tok:0};
let bisuMem=null; /* cadangan bila penyimpanan browser diblokir */
const suaraBisu=()=>{if(bisuMem!==null)return bisuMem;try{return gudang.baca('divonel-bisu')==='1'}catch(e){return false}};
function suaraAtur(bisu){bisuMem=!!bisu;try{gudang.tulis('divonel-bisu',bisu?'1':'0')}catch(e){} suaraTerapkan()}
const adaSuara=s=>!!(s&&s.passages&&s.passages.some(p=>['suara','bunyi','ucapan'].some(k=>typeof p[k]==='string'&&p[k])));
/* Tiga saluran dengan volume sendiri: musik (passage.suara, berulang), efek (passage.bunyi) dan suara ucapan (passage.ucapan), keduanya diputar sekali tiap bagian dikunjungi. */
const SALURAN={musik:{atur:'volume',bawaan:'60'},efek:{atur:'volume-efek',bawaan:'80',bidang:'bunyi'},ucapan:{atur:'volume-suara',bawaan:'100',bidang:'ucapan'}};
const volumeSaluran=n=>Math.max(0,Math.min(1,(+aturBaca(SALURAN[n].atur,SALURAN[n].bawaan)||0)/100));
const sekali={kunci:null,efek:null,ucapan:null,tok:0};
function sekaliHenti(){sekali.tok++;for(const n of ['efek','ucapan']){const e=sekali[n];if(e){try{e.pause()}catch(x){}}sekali[n]=null}}
/* Terapkan volume yang baru dipilih ke bunyi yang sedang berjalan. */
function suaraVolume(){if(suara.el)suara.el.volume=volumeSaluran('musik');for(const n of ['efek','ucapan'])if(sekali[n])sekali[n].volume=volumeSaluran(n)}
function sekaliMain(e){const p=e.play();if(p&&p.then)p.then(()=>{e.sudah=true}).catch(()=>{})}
async function sekaliSinkron(s){
  if(!s||!document.querySelector('#app .stage')){sekaliHenti();sekali.kunci=null;return}
  if(!eng||eng.banner||!eng.rdKunci||sekali.kunci===eng.rdKunci)return;
  sekali.kunci=eng.rdKunci;sekaliHenti();
  const tok=sekali.tok;let p=null;try{p=P(s,eng.inti.tampilan().scene)}catch(e){}
  if(!p)return;
  for(const n of ['efek','ucapan']){
    const id=p[SALURAN[n].bidang];if(typeof id!=='string'||!id)continue;
    let src=null;try{src=await suaraSumber(s,id)}catch(e){}
    if(tok!==sekali.tok)return;if(!src)continue;
    const a=new Audio();a.volume=volumeSaluran(n);a.preload='auto';a.src=src;sekali[n]=a;
    if(!suaraBisu())sekaliMain(a);
  }
}
function suaraIdAktif(s){
  try{const sc=eng&&eng.inti&&!eng.banner&&eng.inti.tampilan().scene,p=sc&&P(s,sc);return p&&typeof p.suara==='string'?p.suara:''}catch(e){return ''}
}
async function suaraSumber(s,id){
  if(kaitSuara)return kaitSuara(s.id,id);
  const a=s.aset&&Object.prototype.hasOwnProperty.call(s.aset,id)?s.aset[id]:null,d=a&&typeof a.data==='string'?a.data:'';
  return DATA_SUARA.test(d)||BERKAS_SUARA.test(d)?d:null;
}
function suaraHenti(){
  suara.tok++;
  if(suara.el){try{suara.el.pause();const u=suara.el.src;suara.el.removeAttribute('src');suara.el.load();if(u&&u.startsWith('blob:'))URL.revokeObjectURL(u)}catch(e){}}
  suara.el=null;suara.id=null;
}
function suaraTerapkan(){
  if(suaraBisu())for(const n of ['efek','ucapan'])if(sekali[n])sekali[n].pause();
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
  const a=new Audio();a.loop=true;a.volume=volumeSaluran('musik');a.preload='auto';a.src=src;
  suara.el=a;suara.id=id;suaraTerapkan();
}
try{
  const coba=()=>{if(suara.el&&suara.el.paused&&!suaraBisu())suaraTerapkan();
    for(const n of ['efek','ucapan']){const e=sekali[n];if(e&&!e.sudah&&!suaraBisu())sekaliMain(e)}}; /* bunyi yang ditahan browser sebelum klik pertama */
  document.addEventListener('click',coba,true);document.addEventListener('keydown',coba,true);
  setInterval(()=>{if(!document.querySelector('#app .stage')){if(suara.el)suaraHenti();sekaliHenti();sekali.kunci=null}},1500); /* pemain meninggalkan layar Play */
}catch(e){}
