/* ═══ editor/tampilan/pustaka.js — Pustaka (vLib): daftar cerita — pecahan tampilan-editor.js ═══
   Tugas: menyusun HTML halaman Pustaka (daftar cerita + tombol buat/impor/demo/cloud/ekspor/hapus).
   Larangan: jangan mendefinisikan pCard/folderCard/vEd di sini (ada di kartu.js dan editor-utama.js).
   Dipanggil oleh: render() di tampilan.js. Memanggil: head, empty, esc (tampilan.js / penyimpanan.js), db. */

function vLib(){
  const l=db.stories.map(s=>`<div class="card ${s.id===db.active?'on':''}"><div class="row sp"><div style="flex:1;cursor:pointer" data-a="open" data-id="${s.id}"><h3>${esc(s.title)}</h3><p>${esc(s.description)||'Tanpa deskripsi'}${s.author?' — '+esc(s.author):''}</p></div><div class="row"><button class="sm" data-a="exp" data-id="${s.id}">Ekspor</button><button class="sm del" data-a="dels" data-id="${s.id}">Hapus</button></div></div>${dkKartu(s.id)}</div>`).join('');
  return head('Pustaka',db.stories.length+' cerita')+(l||empty('Belum ada cerita','Buat cerita pertama atau impor dari berkas JSON.'))+`<div class="row"><button class="pr" data-a="news">Buat cerita baru</button><button data-a="ide-mulai">🚀 Cara membuat game</button><button data-a="imp">Impor</button><button data-a="demo">Muat cerita contoh</button><button data-a="demo" data-id="tulis">Muat contoh Akademi Angin (adegan, komik, status)</button><button data-a="demo" data-id="kumpulan">Muat contoh lanjutan (Kumpulan dan aturan)</button><button data-a="demo" data-id="dunia">Muat contoh Dunia kecil (menu dan dialog dari data)</button>${desktop?dkPustaka():'<button data-a="cloud">☁ Cloud Sync</button>'}</div><p class="footer-license">© 2026 Helmy Hidayat · <a href="LICENSE" target="_blank" rel="noopener">MIT License</a></p>`;
}
