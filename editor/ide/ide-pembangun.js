/* ═══ editor/ide/ide-pembangun.js — Pembangun tanpa kode: "Buat menu dari data" (tawarkan) dan "Buat kalimat dari potongan" (rakit) ═══
   Tugas: dua dialog berformulir yang menyusun KODE yang benar lalu menyisipkannya ke kolom yang terakhir diketuk (kmFokus) atau menyalinnya.
   Larangan: tidak mengenal isi game (nama kumpulan dan isian dipilih dari Nilai awal); tidak mengubah cerita selain teks yang disisipkan.
   Kini juga MENGUBAH menu/kalimat yang sudah ada (pbCariBlok + pbUraiMenu/pbUraiKalimat + tombol Ganti). Dipanggil oleh: ide-kumpulan.js (kmAksi 'ide-km-menu' dan 'ide-km-kalimat'). Memakai: kmRows/kmAnak/kmTabel (ide-kumpulan-data.js), kmFokus/kmSisip (ide-kumpulan-pakai.js), dlg/btns/toast. */

/* Susun kode menu. f = {k, label, jika, buka, alasan, urut, maks, efek} → teks `tawarkan ...` (murni, bisa diuji). */
function pbSusunMenu(f){
  const q=t=>String(t||'').replace(/"/g,"'").replace(/[\r\n]+/g,' ').trim();
  let o=`tawarkan ${f.k}.*`;
  if(f.jika&&f.jika.trim())o+=` jika ${f.jika.trim()}`;
  if(f.buka&&f.buka.trim())o+=` buka ${f.buka.trim()}`;
  if(f.urut&&f.urut.trim())o+=` utamakan ${f.urut.trim()}`;
  if(+f.maks>0)o+=` maks ${Math.floor(+f.maks)}`;
  o+=` "${q(f.label)||'{@nama}'}"`;
  if(f.buka&&f.buka.trim()&&f.alasan&&f.alasan.trim())o+=` terkunci "${q(f.alasan)}"`;
  const ef=String(f.efek||'').split('\n').map(x=>x.trim()).filter(Boolean);
  if(ef.length)o+=` {\n${ef.map(x=>'  '+x).join('\n')}\n}`;
  return o;
}
/* Susun kode kalimat. f = {hasil, teks, akar, skor, ulang, penanda, hitung} → teks `hasil = rakit(...)`. */
function pbSusunKalimat(f){
  const q=t=>String(t||'').replace(/"/g,"'").replace(/[\r\n]+/g,' ').trim();
  const skor=(f.skor||'').trim();let s=skor;
  if(f.ulang){const p=(f.penanda||'terakhir').trim(),w=(f.hitung||'waktu').trim();
    const turun=`jepit((${w} - @.${p} - 1) / 3, 0.001, 1)`;s=skor?`${skor} * ${turun}`:turun}
  const tanda=f.ulang?` tandai ${(f.penanda||'terakhir').trim()} = ${(f.hitung||'waktu').trim()}`:'';
  return `${(f.hasil||'ucapan').trim()} = rakit("${q(f.teks)||'#a#'}", ${f.akar}${s?' : '+s:''}${tanda})`;
}
/* Nama slot (#nama#) yang dipakai kerangka, dibandingkan dengan anggota kumpulan akar (peringatan bila kosong). */
function pbSlot(teks){const m=[...String(teks||'').matchAll(/#([\p{L}_][\p{L}\p{N}_]*)(?:\|[a-z]+)?#/gu)].map(x=>x[1]);return [...new Set(m)]}

/* ── Arah sebaliknya: membaca kode yang sudah ada kembali menjadi isian formulir (agar bisa DIUBAH, bukan hanya dibuat baru) ──
   Semua murni (tanpa DOM) dan bisa diuji. Bila bentuk kode tidak sepenuhnya dikenali formulir, hasilnya null dan kode tidak disentuh,
   supaya tidak ada bagian yang hilang diam-diam. */

/** Mencari pernyataan `tawarkan ...` atau `x = rakit(...)` yang memuat posisi `pos`. → {jenis:'menu'|'kalimat', awal, akhir, isi} atau null. */
function pbCariBlok(teks,pos){
  teks=String(teks||'');const baris=[];let o=0;
  for(const b of teks.split('\n')){baris.push({a:o,b:o+b.length,t:b});o+=b.length+1}
  for(let i=0;i<baris.length;i++){
    const t=baris[i].t;
    const menu=/^\s*tawarkan\s/i.test(t),kal=/^\s*[^\s=()"]+\s*=\s*rakit\(/.test(t);
    if(!menu&&!kal)continue;
    let j=i;
    if(menu){ // blok { ... } boleh memanjang beberapa baris
      let d=0,mulai=false;
      for(let k=i;k<baris.length;k++){
        let q=false;
        for(const c of baris[k].t){if(c==='"')q=!q;else if(!q){if(c==='{'){d++;mulai=true}else if(c==='}')d--}}
        j=k;if(!mulai||d<=0)break;
      }
    }
    const awal=baris[i].a+(t.length-t.trimStart().length),akhir=baris[j].b;
    if(pos>=baris[i].a&&pos<=akhir)return{jenis:menu?'menu':'kalimat',awal,akhir,isi:teks.slice(awal,akhir)};
    i=j;
  }
  return null;
}
/* Memecah teks pada kata kunci tingkat atas (di luar tanda kutip). */
function pbPecahKunci(s,kunci){
  const out=[];let q=false,mulai=0,cur=null;
  const re=new RegExp('^('+kunci.join('|')+')(?=\\s|$)');
  for(let i=0;i<=s.length;i++){
    const c=s[i];
    if(c==='"'){q=!q;continue}
    if(q&&i<s.length)continue;
    const atBatas=i===s.length||(i===0||/\s/.test(s[i-1]));
    if(i===s.length||(atBatas&&re.test(s.slice(i)))){
      if(cur!==null||i>mulai)out.push([cur,s.slice(mulai,i).trim()]);
      if(i===s.length)break;
      const m=s.slice(i).match(re);cur=m[1];mulai=i+m[1].length;i=mulai-1;
    }
  }
  return out;
}
/** Kebalikan pbSusunMenu. Mengembalikan {k,label,jika,buka,alasan,urut,maks,efek} atau null bila ada bagian yang tak dikenal (mis. "lalu ke"). */
function pbUraiMenu(isi){
  let s=String(isi||'').trim();
  const m=s.match(/^tawarkan\s+([^\s]+?)\.\*\s*([\s\S]*)$/i);if(!m)return null;
  const f={k:m[1],label:'',jika:'',buka:'',alasan:'',urut:'',maks:'',efek:''};
  let r=m[2];
  // blok efek: dari "{" tingkat atas pertama sampai "}" penutup terakhir
  let q=false,b=-1;for(let i=0;i<r.length;i++){const c=r[i];if(c==='"')q=!q;else if(!q&&c==='{'){b=i;break}}
  if(b>=0){
    const e=r.lastIndexOf('}');if(e<b||r.slice(e+1).trim())return null;
    f.efek=r.slice(b+1,e).split('\n').map(x=>x.trim()).filter(Boolean).join('\n');
    r=r.slice(0,b);
  }
  // label = teks bertanda kutip tingkat atas yang tidak didahului operator (itu bagian ekspresi)
  const bagian=[];let mulai=0;q=false;let labelAwal=-1,labelAkhir=-1;
  for(let i=0;i<r.length;i++){
    if(r[i]!=='"')continue;
    if(!q){
      const sebelum=r.slice(0,i).trimEnd();
      const sesudahOp=/(==|!=|<=|>=|[<>+\-*\/%(,=])$/.test(sebelum);
      if(!sesudahOp&&labelAwal<0){labelAwal=i}
      q=true;continue;
    }
    q=false;if(labelAwal>=0&&labelAkhir<0&&r.slice(labelAwal,i+1).length>=2)labelAkhir=i;
    if(labelAkhir>=0)break;
  }
  if(labelAwal<0||labelAkhir<0)return null;
  f.label=r.slice(labelAwal+1,labelAkhir);
  const sebelum=r.slice(0,labelAwal).trim(),sesudah=r.slice(labelAkhir+1).trim();
  for(const [kata,isiK] of pbPecahKunci(sebelum,['jika','buka','utamakan','maks'])){
    if(kata===null){if(isiK)return null;continue}
    if(kata==='jika')f.jika=isiK;else if(kata==='buka')f.buka=isiK;else if(kata==='utamakan')f.urut=isiK;else if(kata==='maks'){if(!/^\d+$/.test(isiK))return null;f.maks=isiK}
  }
  if(sesudah){const a=sesudah.match(/^terkunci\s+"([^"]*)"$/i);if(!a)return null;f.alasan=a[1]}
  if(!f.jika&&/(^|\s)jika(\s|$)/.test(sebelum))return null;
  return f;
}
/** Kebalikan pbSusunKalimat. Mengembalikan {hasil,teks,akar,skor,ulang,penanda,hitung} atau null bila bentuknya tak dikenal. */
function pbUraiKalimat(isi){
  const s=String(isi||'').trim();
  const m=s.match(/^([^\s=()"]+)\s*=\s*rakit\("([^"]*)",\s*([^\s:()]+)\s*(?::\s*([\s\S]*?))?\s*(?:tandai\s+([^\s=]+)\s*=\s*([^\s)]+)\s*)?\)$/);
  if(!m)return null;
  const f={hasil:m[1],teks:m[2],akar:m[3],skor:(m[4]||'').trim(),ulang:false,penanda:'terakhir',hitung:'waktu'};
  if(m[5]){
    f.ulang=true;f.penanda=m[5];f.hitung=m[6];
    const turun=`jepit((${f.hitung} - @.${f.penanda} - 1) / 3, 0.001, 1)`;
    if(f.skor===turun)f.skor='';
    else if(f.skor.endsWith(' * '+turun))f.skor=f.skor.slice(0,f.skor.length-turun.length-3).trim();
    else return null; // skor lain yang tak dikenal: jangan dirakit ulang
  }else if(/tandai/.test(f.skor))return null;
  return f;
}

function pbKumpulan(s){const rows=kmRows(s);return {rows,top:kmAnak(rows,'').filter(g=>g.grup)}}
function pbIsian(rows,k){const t=kmTabel(rows,k);return t.anggota.length?t.kol:t.isian.map(x=>x.nama)}
function pbTujuan(){const t=typeof kmFokus!=='undefined'&&kmFokus&&document.contains(kmFokus)?kmFokus:null;return t}
/* Di kolom kode banyak baris, pernyataan baru selalu menempati barisnya sendiri (tidak menempel di ujung baris lain). */
function pbBarisSendiri(t,teks){
  if(t.tagName!=='TEXTAREA')return teks;
  const a=t.selectionStart==null?t.value.length:t.selectionStart,b=t.selectionEnd==null?a:t.selectionEnd;
  if(a>0&&t.value[a-1]!=='\n')teks='\n'+teks;
  if(b<t.value.length&&t.value[b]!=='\n')teks+='\n';
  return teks;
}
function pbKeluar(teks){const t=pbTujuan();if(t)kmSisip(t,pbBarisSendiri(t,teks));else{try{navigator.clipboard.writeText(teks)}catch(_){}toast('Disalin ke papan klip')}}
function pbPilih(id,daftar,sel,kosong){return `<select id="${id}">${kosong?`<option value="">${esc(kosong)}</option>`:''}${daftar.map(x=>`<option value="${esc(x)}"${x===sel?' selected':''}>${esc(x)}</option>`).join('')}</select>`}

/* Mengganti rentang teks di kolom tujuan (mode ubah). */
function pbGanti(t,awal,akhir,teks){
  t.value=t.value.slice(0,awal)+teks+t.value.slice(akhir);
  const pos=awal+teks.length;try{t.setSelectionRange(pos,pos)}catch(_){}
  t.focus();t.dispatchEvent(new Event('input',{bubbles:true}));
}
/* Bila kursor (kolom yang terakhir diketuk) berada di dalam pernyataan sejenis, kembalikan {t,b,u} untuk mode ubah.
   {galat:true} bila pernyataannya ada tetapi bentuknya belum dikenali formulir. */
function pbEdit(jenis,urai){
  const t=pbTujuan();if(!t||typeof t.value!=='string')return null;
  const b=pbCariBlok(t.value,t.selectionStart==null?0:t.selectionStart);
  if(!b||b.jenis!==jenis)return null;
  const u=urai(b.isi);return u?{t,b,u}:{galat:true};
}

function pbMenu(s){
  const {rows,top}=pbKumpulan(s);
  if(!top.length){toast('Belum ada Kumpulan. Buat dulu lewat + Baru lalu Kumpulan.');return}
  const ed=pbEdit('menu',pbUraiMenu);
  if(ed&&ed.galat){toast('Menu di kursor memakai bentuk yang belum dikenali formulir (mis. "lalu ke"). Ubah langsung di kode.');return}
  const nama=top.map(g=>g.nama);if(ed&&!nama.includes(ed.u.k))nama.unshift(ed.u.k);
  const st={k:ed?ed.u.k:top[0].nama};
  let nilai=ed?{...ed.u}:null; // isian yang sedang tampil (dipertahankan saat berganti kumpulan)
  const awal=()=>{const is=pbIsian(rows,st.k);return {label:'{@.'+(is.includes('nama')?'nama':is[0]||'nama')+'}'}};
  const v=(k)=>esc(nilai&&nilai[k]!==undefined?nilai[k]:'');
  const form=()=>{const is=pbIsian(rows,st.k);return `<label>Isian untuk memilih tampilan label</label>`+
    `<input id="pb-l" value="${nilai?esc(nilai.label):esc(awal().label)}" autocomplete="off" spellcheck="false"><p class="ide-hint">Tulis teks tombol. Isian anggota ditulis {@.nama_isian}. Isian tersedia: ${esc(is.join(', ')||'(belum ada)')}.</p>`+
    `<label>Tampilkan hanya jika (boleh kosong)</label><input id="pb-j" value="${v('jika')}" placeholder="contoh: @.aktif == 1" autocomplete="off" spellcheck="false">`+
    `<label>Terbuka (bisa diklik) hanya jika (boleh kosong; bila tidak terpenuhi tombol tampil terkunci)</label><input id="pb-b" value="${v('buka')}" placeholder="contoh: @.syarat <= nilaiKu" autocomplete="off" spellcheck="false">`+
    `<label>Alasan terkunci (boleh kosong)</label><input id="pb-a" value="${v('alasan')}" placeholder="contoh: Butuh {@.syarat}" autocomplete="off" spellcheck="false">`+
    `<label>Urutkan dengan (angka lebih besar tampil lebih dulu; boleh kosong)</label><input id="pb-u" value="${v('urut')}" placeholder="contoh: @.urut" autocomplete="off" spellcheck="false">`+
    `<label>Tampil biasa paling banyak (sisanya masuk "Lainnya"; boleh kosong)</label><input id="pb-m" value="${v('maks')}" type="number" min="1" autocomplete="off">`+
    `<label>Saat dipilih, jalankan (satu perintah per baris; "@" = anggota yang diklik; boleh kosong)</label><textarea id="pb-e" rows="3" spellcheck="false" placeholder="contoh:\npilihan = @nama\npancar mulai">${v('efek')}</textarea>`};
  const val=id=>{const e=document.getElementById(id);return e?e.value:''};
  const ambil=()=>({k:st.k,label:val('pb-l'),jika:val('pb-j'),buka:val('pb-b'),alasan:val('pb-a'),urut:val('pb-u'),maks:val('pb-m'),efek:val('pb-e')});
  const pratinjau=()=>{const e=document.getElementById('pb-p');if(e)e.value=pbSusunMenu(ambil())};
  const petunjuk=ed?'Mengubah menu yang kursornya ada di dalamnya. Tekan Ganti untuk menimpa kode lama dengan hasil di bawah.':pbTujuan()?'Disisipkan ke kolom kode yang terakhir kamu ketuk. Untuk MENGUBAH menu yang sudah ada, letakkan kursor di dalamnya lalu buka dialog ini lagi.':'Belum ada kolom yang diketuk, jadi kode disalin ke papan klip.';
  dlg(`<h2>${ed?'Ubah menu dari data':'Buat menu dari data'}</h2><p class="ide-hint">Setiap anggota kumpulan menjadi satu tombol. Tidak perlu menulis kode: isi kolom lalu lihat hasilnya di bawah.</p><label>Kumpulan</label>${pbPilih('pb-k',nama,st.k)}<div id="pb-f">${form()}</div>`+
    `<label>Kode yang akan ${ed?'menggantikan yang lama':'disisipkan'}</label><textarea id="pb-p" rows="4" readonly spellcheck="false"></textarea><p class="ide-hint">${petunjuk}</p>${btns(ed?'Ganti':'Sisipkan')}`,
    ()=>{const kode=pbSusunMenu(ambil());if(ed&&document.contains(ed.t))pbGanti(ed.t,ed.b.awal,ed.b.akhir,kode);else pbKeluar(kode)});
  pratinjau();
  const k=document.getElementById('pb-k');if(!k)return;
  const root=k.closest('.dlg,dialog,#dlg,.modal')||k.parentElement;
  root.addEventListener('change',e=>{if(e.target.id==='pb-k'){const a=ambil();st.k=e.target.value;nilai=ed||nilai?{...a,k:st.k}:null;document.getElementById('pb-f').innerHTML=form()}pratinjau()});
  root.addEventListener('input',pratinjau);
}

function pbKalimat(s){
  const {rows,top}=pbKumpulan(s);
  if(!top.length){toast('Belum ada Kumpulan. Buat dulu lewat + Baru lalu Kumpulan.');return}
  const ed=pbEdit('kalimat',pbUraiKalimat);
  if(ed&&ed.galat){toast('Kalimat di kursor memakai bentuk yang belum dikenali formulir. Ubah langsung di kode.');return}
  const nama=top.map(g=>g.nama);if(ed&&!nama.includes(ed.u.akar))nama.unshift(ed.u.akar);
  const st={k:ed?ed.u.akar:top[0].nama};
  const u=ed?ed.u:{teks:'#a# #b#.',hasil:'ucapan',skor:'',ulang:true,penanda:'terakhir',hitung:'waktu'};
  const val=id=>{const e=document.getElementById(id);return e?e.checked!==undefined&&e.type==='checkbox'?e.checked:e.value:''};
  const ambil=()=>({hasil:val('pk2-h'),teks:val('pk2-t'),akar:st.k,skor:val('pk2-s'),ulang:val('pk2-u'),penanda:val('pk2-p'),hitung:val('pk2-w')});
  const pratinjau=()=>{const e=document.getElementById('pk2-o');if(!e)return;const f=ambil();e.value=pbSusunKalimat(f);
    const w=document.getElementById('pk2-w2');if(!w)return;const slot=pbSlot(f.teks),ang=new Set(kmAnak(rows,st.k).filter(g=>g.grup).map(g=>g.nama));
    const hilang=slot.filter(x=>!ang.has(x));w.textContent=!slot.length?'Tulis kerangka dengan slot seperti #sapa# (tiap slot = satu kelompok di dalam kumpulan).':hilang.length?'Perhatian: kumpulan "'+st.k+'" belum punya kelompok: '+hilang.join(', ')+' (slot itu akan kosong).':'Slot terisi dari: '+slot.join(', ')+'.'};
  dlg(`<h2>${ed?'Ubah kalimat dari potongan':'Buat kalimat dari potongan'}</h2><p class="ide-hint">Kalimat dirakit dari potongan kecil di kumpulan, jadi kombinasinya bisa sangat banyak tanpa menulis satu per satu.${ed?' Tekan Ganti untuk menimpa kode lama.':' Untuk MENGUBAH kalimat yang sudah ada, letakkan kursor di dalamnya lalu buka dialog ini lagi.'}</p>`+
    `<label>Kumpulan potongan</label>${pbPilih('pb-k2',nama,st.k)}`+
    `<label>Kerangka kalimat (slot diapit #, mis. #sapa# #isi#.)</label><input id="pk2-t" value="${esc(u.teks)}" autocomplete="off" spellcheck="false"><p class="ide-hint" id="pk2-w2"></p>`+
    `<label>Simpan hasilnya ke nilai bernama</label><input id="pk2-h" value="${esc(u.hasil)}" autocomplete="off" spellcheck="false">`+
    `<label>Skor pemilihan potongan (boleh kosong, "@" = potongan itu)</label><input id="pk2-s" value="${esc(u.skor)}" placeholder="contoh: @.cocok" autocomplete="off" spellcheck="false">`+
    `<label class="row" style="gap:8px"><input type="checkbox" id="pk2-u"${u.ulang?' checked':''}> Hindari mengulang potongan yang baru dipakai</label>`+
    `<label>Isian penanda "terakhir dipakai" di tiap potongan</label><input id="pk2-p" value="${esc(u.penanda)}" autocomplete="off" spellcheck="false">`+
    `<label>Nilai penghitung waktu</label><input id="pk2-w" value="${esc(u.hitung)}" autocomplete="off" spellcheck="false"><p class="ide-hint">Tiap potongan butuh isian penanda berawal -99 dan penghitung waktu yang kamu naikkan sendiri (mis. waktu + 1).</p>`+
    `<label>Kode yang akan ${ed?'menggantikan yang lama':'disisipkan'}</label><textarea id="pk2-o" rows="3" readonly spellcheck="false"></textarea>${btns(ed?'Ganti':'Sisipkan')}`,
    ()=>{const kode=pbSusunKalimat(ambil());if(ed&&document.contains(ed.t))pbGanti(ed.t,ed.b.awal,ed.b.akhir,kode);else pbKeluar(kode)});
  pratinjau();
  const k=document.getElementById('pb-k2');if(!k)return;
  const root=k.closest('.dlg,dialog,#dlg,.modal')||k.parentElement;
  root.addEventListener('change',e=>{if(e.target.id==='pb-k2')st.k=e.target.value;pratinjau()});
  root.addEventListener('input',pratinjau);
}
