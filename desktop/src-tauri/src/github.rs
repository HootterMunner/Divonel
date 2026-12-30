// GitHub. Token fine-grained disimpan di Windows Credential Manager (satu entri per repo), dipakai hanya di sini,
// dan tidak pernah dikirim kembali ke halaman editor.
use keyring::Entry;
use serde::Serialize;
use std::time::Duration;
use ureq::tls::{RootCerts, TlsConfig, TlsProvider};

const MAKS: u64 = 256 * 1024 * 1024;

fn repo_sah(r: &str) -> bool {
    let bagian: Vec<&str> = r.split('/').collect();
    bagian.len() == 2
        && bagian.iter().all(|b| !b.is_empty() && b.len() <= 100 && *b != "." && *b != ".." && b.bytes().all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'.' | b'-')))
}

/// Hanya info repo dan jalur data git milik repo itu; tidak bisa dipakai untuk pengaturan akun atau repo lain.
fn jalur_sah(j: &str) -> bool {
    j.is_empty()
        || ((j.starts_with("/git/") || j.starts_with("/contents/"))
            && !j.contains("..")
            && j.bytes().all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'.' | b'-' | b'/' | b'?' | b'=')))
}

fn entri(repo: &str) -> Result<Entry, String> {
    if !repo_sah(repo) {
        return Err("Nama repo tidak sah".into());
    }
    Entry::new("Divonel", &repo.to_ascii_lowercase()).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn gh_token_simpan(repo: String, token: String) -> Result<(), String> {
    if token.len() < 20 || token.len() > 255 || !token.bytes().all(|c| c.is_ascii_graphic()) {
        return Err("Token tidak terlihat seperti token GitHub".into());
    }
    entri(&repo)?.set_password(&token).map_err(|e| format!("Token tidak bisa disimpan di Windows: {e}"))
}

#[tauri::command]
pub async fn gh_token_ada(repo: String) -> Result<bool, String> {
    match entri(&repo)?.get_password() {
        Ok(_) => Ok(true),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub async fn gh_keluar(repo: String) -> Result<(), String> {
    match entri(&repo)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

#[derive(Serialize)]
pub struct Jawaban {
    status: u16,
    badan: String,
}

fn panggil(token: &str, metode: &str, url: &str, badan: Option<String>) -> Result<Jawaban, String> {
    let agen: ureq::Agent = ureq::Agent::config_builder()
        .tls_config(TlsConfig::builder().provider(TlsProvider::NativeTls).root_certs(RootCerts::PlatformVerifier).build())
        .http_status_as_error(false)
        .https_only(true)
        .timeout_global(Some(Duration::from_secs(180)))
        .build()
        .into();
    let minta = ureq::http::Request::builder()
        .method(metode)
        .uri(url)
        .header("Authorization", format!("Bearer {token}"))
        .header("Accept", "application/vnd.github+json")
        .header("User-Agent", "Divonel")
        .header("X-GitHub-Api-Version", "2022-11-28")
        .header("Content-Type", "application/json");
    let gagal = |e: ureq::Error| format!("Tidak bisa menghubungi GitHub: {e}");
    let mut r = match badan {
        Some(b) => agen.run(minta.body(b).map_err(|e| e.to_string())?).map_err(gagal)?,
        None => agen.run(minta.body(()).map_err(|e| e.to_string())?).map_err(gagal)?,
    };
    let status = r.status().as_u16();
    let badan = r.body_mut().with_config().limit(MAKS).read_to_string().map_err(gagal)?;
    Ok(Jawaban { status, badan })
}

#[tauri::command]
pub async fn gh_api(repo: String, metode: String, jalur: String, badan: Option<String>) -> Result<Jawaban, String> {
    if !matches!(metode.as_str(), "GET" | "POST" | "PUT" | "PATCH") || !jalur_sah(&jalur) {
        return Err("Permintaan tidak diizinkan".into());
    }
    let token = match entri(&repo)?.get_password() {
        Ok(t) => t,
        Err(keyring::Error::NoEntry) => return Err("Belum masuk ke GitHub untuk repo ini.".into()),
        Err(e) => return Err(e.to_string()),
    };
    let url = format!("https://api.github.com/repos/{repo}{jalur}");
    tauri::async_runtime::spawn_blocking(move || panggil(&token, &metode, &url, badan)).await.map_err(|e| e.to_string())?
}

#[cfg(test)]
mod uji {
    use super::*;

    #[test]
    fn repo_dan_jalur() {
        assert!(repo_sah("budi/cerita-saya"));
        for t in ["budi", "a/b/c", "../x", "a/..", "a b/c", "a/", "/b", "a?x/b"] {
            assert!(!repo_sah(t), "{t}");
        }
        for ok in ["", "/git/ref/heads/main", "/git/trees/abc?recursive=1", "/contents/proyek.json"] {
            assert!(jalur_sah(ok), "{ok}");
        }
        for t in ["/collaborators/x", "/git/../x", "/git/x y", "/git/x#y", "@evil.com", "/actions/secrets"] {
            assert!(!jalur_sah(t), "{t}");
        }
    }

    #[cfg(windows)]
    #[test]
    fn token_tersimpan_di_windows() {
        use tauri::async_runtime::block_on;
        let repo = "divonel-uji/kredensial".to_string();
        block_on(gh_token_simpan(repo.clone(), "github_pat_uji_0123456789abcdef".into())).unwrap();
        assert!(block_on(gh_token_ada(repo.clone())).unwrap());
        block_on(gh_keluar(repo.clone())).unwrap();
        assert!(!block_on(gh_token_ada(repo.clone())).unwrap());
        block_on(gh_keluar(repo)).unwrap();
    }

    #[test]
    #[ignore = "butuh internet"]
    fn https_ke_github() {
        let r = panggil("github_pat_tidak_sah_000000000000", "GET", "https://api.github.com/repos/octocat/Hello-World", None).unwrap();
        assert_eq!(r.status, 401, "{}", r.badan);
    }
}
