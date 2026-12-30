// Berkas proyek. Halaman editor HANYA bisa menyentuh folder yang dipilih pengguna lewat dialog sistem,
// dan hanya nama berkas yang memang milik proyek (proyek.json, aset/…, .cadangan/…).
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use std::{
    collections::BTreeSet,
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicUsize, Ordering},
        Mutex,
    },
};

const MAKS: u64 = 256 * 1024 * 1024;

/// Folder yang pernah dipilih pengguna; dicatat di folder konfigurasi aplikasi.
pub struct Izin {
    catatan: PathBuf,
    folder: Mutex<BTreeSet<String>>,
}
impl Izin {
    pub fn muat(konfigurasi: PathBuf) -> Self {
        let catatan = konfigurasi.join("folder.txt");
        let folder = fs::read_to_string(&catatan).unwrap_or_default().lines().filter(|l| !l.is_empty()).map(String::from).collect();
        Izin { catatan, folder: Mutex::new(folder) }
    }
    fn tambah(&self, f: &str) -> Result<(), String> {
        let mut semua = self.folder.lock().map_err(|e| e.to_string())?;
        semua.insert(f.to_string());
        if let Some(d) = self.catatan.parent() {
            fs::create_dir_all(d).map_err(|e| e.to_string())?;
        }
        fs::write(&self.catatan, semua.iter().cloned().collect::<Vec<_>>().join("\n")).map_err(|e| e.to_string())
    }
    fn sah(&self, f: &str) -> Result<PathBuf, String> {
        if !self.folder.lock().map_err(|e| e.to_string())?.contains(f) {
            return Err("Folder ini belum dipilih lewat tombol \"Pilih folder\".".into());
        }
        let p = PathBuf::from(f);
        if !p.is_dir() {
            return Err(format!("Folder tidak ditemukan: {f}"));
        }
        Ok(p)
    }
}

fn segmen_sah(s: &str) -> bool {
    let b = s.as_bytes();
    if b.is_empty() || b.len() > 128 || !b[0].is_ascii_alphanumeric() || s.ends_with('.') {
        return false;
    }
    if !b.iter().all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'.' | b'-')) {
        return false;
    }
    let akar = s.split('.').next().unwrap_or("").to_ascii_uppercase();
    let cadangan_windows = akar.len() == 4 && (akar.starts_with("COM") || akar.starts_with("LPT")) && akar.as_bytes()[3].is_ascii_digit();
    !matches!(akar.as_str(), "CON" | "PRN" | "AUX" | "NUL") && !cadangan_windows
}

fn nama_sah(n: &str) -> bool {
    n == "proyek.json" || n == ".divonel-sinkron.json" || ["aset/", ".cadangan/aset/", ".cadangan/"].iter().any(|p| n.strip_prefix(p).is_some_and(segmen_sah))
}

fn jalur(folder: &Path, nama: &str) -> Result<PathBuf, String> {
    if !nama_sah(nama) {
        return Err(format!("Nama berkas tidak diizinkan: {nama}"));
    }
    let mut p = folder.to_path_buf();
    for seg in nama.split('/') {
        p.push(seg);
        // tautan (symlink/junction) di dalam folder proyek bisa menunjuk ke luar folder
        if fs::symlink_metadata(&p).is_ok_and(|m| m.file_type().is_symlink()) {
            return Err(format!("Ditolak: {nama} berupa tautan ke tempat lain."));
        }
    }
    Ok(p)
}

fn baca_isi(folder: &Path, nama: &str) -> Result<Option<Vec<u8>>, String> {
    let p = jalur(folder, nama)?;
    match fs::metadata(&p) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
        Ok(m) if m.len() > MAKS => Err(format!("Berkas terlalu besar: {nama}")),
        Ok(_) => fs::read(&p).map(Some).map_err(|e| e.to_string()),
    }
}

/// Tulis lewat berkas sementara lalu ganti nama: berkas lama tidak pernah setengah tertulis.
fn tulis_atomik(tujuan: &Path, isi: &[u8]) -> Result<(), String> {
    static URUT: AtomicUsize = AtomicUsize::new(0);
    let induk = tujuan.parent().ok_or("jalur tidak sah")?;
    fs::create_dir_all(induk).map_err(|e| e.to_string())?;
    let sementara = induk.join(format!(".divonel-tmp-{}-{}", std::process::id(), URUT.fetch_add(1, Ordering::Relaxed)));
    let hasil = (|| {
        let mut f = fs::File::create(&sementara)?;
        f.write_all(isi)?;
        f.sync_all()?;
        drop(f);
        fs::rename(&sementara, tujuan)
    })();
    hasil.map_err(|e: std::io::Error| {
        let _ = fs::remove_file(&sementara);
        e.to_string()
    })
}

#[tauri::command]
pub async fn pilih_folder(window: tauri::WebviewWindow, izin: tauri::State<'_, Izin>) -> Result<Option<String>, String> {
    let Some(h) = rfd::AsyncFileDialog::new().set_title("Pilih folder proyek").set_parent(&window).pick_folder().await else {
        return Ok(None);
    };
    let f = h.path().to_str().ok_or("Nama folder memakai karakter yang tidak didukung.")?.to_string();
    izin.tambah(&f)?;
    Ok(Some(f))
}

#[tauri::command]
pub async fn baca(folder: String, nama: String, izin: tauri::State<'_, Izin>) -> Result<Option<String>, String> {
    Ok(baca_isi(&izin.sah(&folder)?, &nama)?.map(|u| B64.encode(u)))
}

#[tauri::command]
pub async fn tulis(folder: String, nama: String, isi: String, izin: tauri::State<'_, Izin>) -> Result<(), String> {
    let p = jalur(&izin.sah(&folder)?, &nama)?;
    tulis_atomik(&p, &B64.decode(isi).map_err(|e| e.to_string())?)
}

#[tauri::command]
pub async fn daftar(folder: String, sub: String, izin: tauri::State<'_, Izin>) -> Result<Vec<String>, String> {
    let mut p = izin.sah(&folder)?;
    if !matches!(sub.as_str(), "" | "aset" | ".cadangan" | ".cadangan/aset") {
        return Err("Folder tidak diizinkan".into());
    }
    p.extend(sub.split('/').filter(|s| !s.is_empty()));
    let isi = match fs::read_dir(&p) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(vec![]),
        Err(e) => return Err(e.to_string()),
        Ok(d) => d,
    };
    Ok(isi.flatten().filter(|e| e.file_type().is_ok_and(|t| t.is_file())).filter_map(|e| e.file_name().into_string().ok()).collect())
}

/// Memindahkan hanya ke .cadangan/ (dipakai untuk aset yang dibuang dari cerita).
#[tauri::command]
pub async fn pindah(folder: String, dari: String, ke: String, izin: tauri::State<'_, Izin>) -> Result<(), String> {
    let f = izin.sah(&folder)?;
    if !ke.starts_with(".cadangan/") {
        return Err("Tujuan harus di .cadangan".into());
    }
    let (a, b) = (jalur(&f, &dari)?, jalur(&f, &ke)?);
    if let Some(d) = b.parent() {
        fs::create_dir_all(d).map_err(|e| e.to_string())?;
    }
    fs::rename(a, b).map_err(|e| e.to_string())
}

/// Satu-satunya penghapusan: cadangan lama.
#[tauri::command]
pub async fn hapus_cadangan(folder: String, nama: String, izin: tauri::State<'_, Izin>) -> Result<(), String> {
    let f = izin.sah(&folder)?;
    if !nama.starts_with(".cadangan/") {
        return Err("Hanya cadangan yang boleh dihapus".into());
    }
    fs::remove_file(jalur(&f, &nama)?).map_err(|e| e.to_string())
}

fn nama_unduhan(n: &str) -> String {
    let bersih: String = n.chars().map(|c| if c.is_alphanumeric() || " ._-()".contains(c) { c } else { '_' }).take(120).collect();
    let bersih = bersih.trim_matches(|c| c == ' ' || c == '.');
    if bersih.is_empty() { "unduhan".into() } else { bersih.to_string() }
}

/// Pengganti "unduh" browser: dialog "Simpan sebagai".
#[tauri::command]
pub async fn simpan_berkas(window: tauri::WebviewWindow, nama: String, isi: String) -> Result<bool, String> {
    let data = B64.decode(isi).map_err(|e| e.to_string())?;
    let Some(h) = rfd::AsyncFileDialog::new().set_file_name(nama_unduhan(&nama)).set_parent(&window).save_file().await else {
        return Ok(false);
    };
    tulis_atomik(h.path(), &data)?;
    Ok(true)
}

#[cfg(test)]
mod uji {
    use super::*;

    fn sementara(nama: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("divonel-uji-{}-{nama}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        fs::create_dir_all(&p).unwrap();
        p
    }

    #[test]
    fn nama_berkas_proyek_saja() {
        for ok in ["proyek.json", ".divonel-sinkron.json", "aset/latar.png", "aset/a-1_b.ogg", ".cadangan/proyek-20260101-000000000.json", ".cadangan/aset/20260101-000000000-latar.png"] {
            assert!(nama_sah(ok), "{ok}");
        }
        for tidak in ["", "lain.txt", "aset/", "aset/../x", "../proyek.json", "aset/a/b", "aset\\x", "aset/.tersembunyi", "aset/CON", "aset/nul.png", "aset/com1.txt", "aset/x.", "aset/a b", "C:/x", "/etc/passwd", ".cadangan/../proyek.json", ".git/config"] {
            assert!(!nama_sah(tidak), "{tidak}");
        }
    }

    #[test]
    fn tulis_lalu_baca_dan_ganti() {
        let d = sementara("tulis");
        let p = jalur(&d, "aset/a.bin").unwrap();
        tulis_atomik(&p, b"satu").unwrap();
        tulis_atomik(&p, b"dua").unwrap();
        assert_eq!(baca_isi(&d, "aset/a.bin").unwrap().unwrap(), b"dua");
        assert_eq!(baca_isi(&d, "aset/tidak-ada").unwrap(), None);
        assert_eq!(fs::read_dir(d.join("aset")).unwrap().count(), 1, "tidak ada berkas sementara tertinggal");
        fs::remove_dir_all(d).unwrap();
    }

    #[test]
    fn folder_harus_dipilih_dulu() {
        let d = sementara("izin");
        let izin = Izin::muat(d.join("konfig"));
        let f = d.to_str().unwrap();
        assert!(izin.sah(f).is_err());
        izin.tambah(f).unwrap();
        assert!(izin.sah(f).is_ok());
        assert!(Izin::muat(d.join("konfig")).sah(f).is_ok(), "diingat setelah aplikasi ditutup");
        fs::remove_dir_all(d).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn tautan_ke_luar_folder_ditolak() {
        let d = sementara("tautan");
        let luar = sementara("tautan-luar");
        std::os::unix::fs::symlink(&luar, d.join("aset")).unwrap();
        assert!(jalur(&d, "aset/a.png").is_err());
        fs::remove_dir_all(d).unwrap();
        fs::remove_dir_all(luar).unwrap();
    }

    #[test]
    fn nama_unduhan_dibersihkan() {
        assert_eq!(nama_unduhan("Akademi Angin.html"), "Akademi Angin.html");
        assert_eq!(nama_unduhan("../a:b?.zip"), "_a_b_.zip");
        assert_eq!(nama_unduhan("..."), "unduhan");
    }
}
