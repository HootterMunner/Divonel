/* ═══ editor/tampilan/dialog-luar.js — ketuk di luar pop-up ubah + dialog Preferensi ═══
   Isi: prefBaca/prefTulis (disimpan di localStorage), prefDlg (dialog Preferensi, dibuka dari
   menu Setting), simpanDlg, tanyaKeluarDlg, dan penangan ketuk-di-luar. Hanya editor.
   Dimuat setelah player.js (butuh D, onSave, save, render); taruh sebelum mulai.js. */

const PREF_KEY = 'editor.pref.';
function prefBaca(k, d){ try{ return localStorage.getItem(PREF_KEY + k) || d; }catch(_){ return d; } }
function prefTulis(k, v){ try{ localStorage.setItem(PREF_KEY + k, v); }catch(_){} }

/* Dialog Preferensi: pilihan perilaku saat mengetuk di luar pop-up ubah. */
function prefDlg(){
  dlg(`<h2>Preferensi</h2><label>Saat mengetuk di luar pop-up ubah</label>` +
      `<select id="pf1"><option value="tanya">Tanya dulu: simpan atau tidak</option>` +
      `<option value="simpan">Langsung simpan</option>` +
      `<option value="abaikan">Tidak melakukan apa-apa</option></select>` +
      `<label>Ingat filter pencarian (per cerita dan per tempat)</label>` +
      `<select id="pf2"><option value="ya">Ya, ingat filter terakhir</option>` +
      `<option value="tidak">Tidak, mulai tanpa filter</option></select>` +
      `<div class="row" style="justify-content:flex-end;margin-top:12px"><button data-a="dx">Batal</button><button class="pr" data-a="ds">Simpan</button></div>`,
      () => { prefTulis('luarDialog', $('pf1').value); prefTulis('ingatFilter', $('pf2').value); });
  $('pf1').value = prefBaca('luarDialog', 'tanya');
  $('pf2').value = prefBaca('ingatFilter', 'ya');
}

/* Simpan isi pop-up yang sedang terbuka (sama seperti tombol Simpan). false = gagal/tidak valid. */
function simpanDlg(){
  if(typeof onSave === 'function' && onSave() === false) return false;
  D.close(); save(); render();
  return true;
}

/* Pop-up kecil di atas pop-up ubah: Simpan / Buang / Kembali (+ pilihan selalu simpan). */
function tanyaKeluarDlg(){
  let k = document.getElementById('dlgKeluar');
  if(!k){ k = document.createElement('dialog'); k.id = 'dlgKeluar'; document.body.appendChild(k); }
  k.innerHTML = `<h2 style="font-size:15px;margin-top:0">Simpan perubahan?</h2>` +
    `<label class="ck"><input type="checkbox" id="kIngat"> Selalu simpan otomatis saat mengetuk di luar</label>` +
    `<div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px">` +
    `<button type="button" id="kKembali">Kembali</button>` +
    `<button type="button" class="del" id="kBuang">Buang</button>` +
    `<button type="button" class="pr" id="kSimpan">Simpan</button></div>`;
  document.getElementById('kKembali').onclick = () => k.close();
  document.getElementById('kBuang').onclick = () => { k.close(); D.close(); };
  document.getElementById('kSimpan').onclick = () => {
    const ingat = document.getElementById('kIngat').checked;
    k.close();
    if(simpanDlg() && ingat) prefTulis('luarDialog', 'simpan');
  };
  k.showModal();
}

/* Ketuk di luar kotak pop-up (area gelap). Hanya untuk pop-up yang punya tombol Simpan.
   Ketukan dihitung "di luar" bila ditekan DAN dilepas di luar kotak, supaya menyeleksi teks
   di dalam kolom lalu melepas jari di luar tidak ikut terhitung. */
(function(){
  let turunDiLuar = false;
  const diLuar = e => {
    const r = D.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  /* Enter di kolom isian dialog = tombol Simpan (data-a="ds"). Tidak berlaku di textarea, tombol, atau saat mengetik dengan IME. */
  document.addEventListener('keydown', e => {
    if(e.key !== 'Enter' || e.shiftKey || e.isComposing || !D.open) return;
    const t = e.target;
    if(!t || t.tagName !== 'INPUT' || !D.contains(t) || /^(button|checkbox|radio|file|submit)$/i.test(t.type)) return;
    const b = D.querySelector('[data-a="ds"]');
    if(!b) return;
    e.preventDefault();
    b.click();
  }, true);
  document.addEventListener('pointerdown', e => { turunDiLuar = D.open && e.target === D && diLuar(e); }, true);
  document.addEventListener('click', e => {
    if(!turunDiLuar || e.target !== D || !diLuar(e)) return;
    turunDiLuar = false;
    if(!D.open || !D.querySelector('[data-a="ds"]')) return;
    const p = prefBaca('luarDialog', 'tanya');
    if(p === 'simpan') simpanDlg();
    else if(p === 'tanya') tanyaKeluarDlg();
  }, true);
})();
