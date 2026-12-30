// Tempat data aplikasi (cerita yang sedang dikerjakan, pengaturan, daftar folder): "DivonelData" di sebelah .exe.
// Jadi kalau Divonel.exe ditaruh di D:, datanya juga di D: dan drive C: tidak ikut terisi.
use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
};

pub fn folder_portabel(exe: &Path) -> Option<PathBuf> {
    let d = exe.parent()?.join("DivonelData");
    fs::create_dir_all(&d).ok()?;
    let coba = d.join(".uji-tulis");
    fs::write(&coba, b"").ok()?; // mis. di Program Files tidak boleh menulis
    let _ = fs::remove_file(coba);
    Some(d)
}

#[derive(Serialize, Clone)]
pub struct Lokasi {
    folder: String,
    portabel: bool,
}
impl Lokasi {
    pub fn baru(folder: &Path, portabel: bool) -> Self {
        Lokasi { folder: folder.display().to_string(), portabel }
    }
}

#[tauri::command]
pub fn lokasi_data(lokasi: tauri::State<'_, Lokasi>) -> Lokasi {
    lokasi.inner().clone()
}

#[cfg(test)]
mod uji {
    use super::*;

    #[test]
    fn data_di_sebelah_exe() {
        let d = std::env::temp_dir().join(format!("divonel-uji-{}-lokasi", std::process::id()));
        fs::create_dir_all(&d).unwrap();
        assert_eq!(folder_portabel(&d.join("Divonel.exe")), Some(d.join("DivonelData")));
        assert_eq!(fs::read_dir(d.join("DivonelData")).unwrap().count(), 0, "berkas coba dibersihkan");
        fs::remove_dir_all(&d).unwrap();
        // "folder" induk yang ternyata berkas: tidak bisa dipakai
        fs::write(&d, b"x").unwrap();
        assert_eq!(folder_portabel(&d.join("Divonel.exe")), None);
        fs::remove_file(d).unwrap();
    }
}
