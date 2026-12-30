// Aplikasi Windows Divonel: jendela WebView berisi editor web yang sama, ditambah akses folder proyek dan GitHub.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod berkas;
mod github;
mod lokasi;

use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // data aplikasi ikut tempat .exe (mis. drive D:); hanya kalau tidak bisa ditulis, pakai tempat bawaan Windows
            let portabel = std::env::current_exe().ok().and_then(|e| lokasi::folder_portabel(&e));
            let data = match &portabel {
                Some(d) => d.clone(),
                None => app.path().app_local_data_dir()?,
            };
            app.manage(berkas::Izin::muat(data.clone()));
            app.manage(lokasi::Lokasi::baru(&data, portabel.is_some()));
            let konfig = app.config().app.windows[0].clone();
            #[allow(unused_mut)]
            let mut jendela = tauri::WebviewWindowBuilder::from_config(app.handle(), &konfig)?.data_directory(data.join("webview"));
            #[cfg(feature = "uji")]
            if let Ok(port) = std::env::var("DIVONEL_UJI_PORT") {
                jendela = jendela.additional_browser_args(&format!("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --remote-debugging-port={port}"));
            }
            jendela.build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            lokasi::lokasi_data,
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
