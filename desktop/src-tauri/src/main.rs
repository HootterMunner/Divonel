// Aplikasi Windows Divonel: jendela WebView berisi editor web yang sama, ditambah akses folder proyek dan GitHub.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod berkas;
mod github;

use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            app.manage(berkas::Izin::muat(app.path().app_config_dir()?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            berkas::pilih_folder,
            berkas::baca,
            berkas::tulis,
            berkas::daftar,
            berkas::pindah,
            berkas::hapus_cadangan,
            berkas::simpan_berkas,
            github::gh_token_simpan,
            github::gh_token_ada,
            github::gh_keluar,
            github::gh_api
        ])
        .run(tauri::generate_context!())
        .expect("Divonel gagal dijalankan");
}
