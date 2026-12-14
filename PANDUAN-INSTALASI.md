# Panduan Instalasi SIGMA v1.2.0

SIGMA terdiri dari dua bagian:

| Bagian | Isi | Tempat |
|---|---|---|
| **Backend** | 12 berkas (`appsscript.json` + 11 berkas `.gs`) | Google Apps Script di akun Google Anda |
| **Frontend** | Isi ZIP `sigma-frontend-v1.2.0.zip` (`index.html`, `css/`, `js/`, `icons/`, …) | GitHub Pages (gratis) |

Data tersimpan di **Google Sheets** dan **Google Drive** milik akun Anda sendiri. Waktu pemasangan ±45–60 menit. Kerjakan di laptop.

---

## A. Backend (Google Apps Script)

### A1. Buat proyek
1. Masuk ke browser dengan **akun Google yang akan menjadi pemilik aplikasi** (spreadsheet & folder Drive akan dibuat di akun ini).
2. Buka <https://script.google.com/home/projects/create>.
3. Ganti judul **Proyek tanpa judul** menjadi `SIGMA Backend`.

### A2. Tampilkan `appsscript.json`
⚙ **Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor** → kembali ke **Editor**.

### A3. Tempel 12 berkas
Urutan yang disarankan (urutan sebenarnya bebas — kode sudah aman untuk urutan apa pun):

| No | Berkas | Isi |
|---|---|---|
| 1 | `appsscript.json` | Sudah ada — ganti isinya saja |
| 2 | `Config.gs` | Ganti nama `Kode.gs` bawaan menjadi `Config` |
| 3 | `Core.gs` | Pintu masuk API, batch, cache 2 lapis |
| 4 | `Db.gs` | Mesin database Sheets (baca sekali, tulis per blok) |
| 5 | `Auth.gs` | Login sandi / Google / darurat, token sesi |
| 6 | `Akses.gs` | Aturan hak akses multi-peran |
| 7 | `Master.gs` | Tahun ajaran, kelas, mapel, pengguna, siswa, impor |
| 8 | `Pembelajaran.gs` | Jadwal, jurnal, absensi, nilai, catatan siswa |
| 9 | `Berkas.gs` | Perangkat ajar (versi) & arsip Google Drive |
| 10 | `Laporan.gs` | Beranda, wali kelas, analitik |
| 11 | `Sistem.gs` | Setup, pengaturan, kapasitas, backup, pemicu |
| 12 | `Migrasi.gs` | Impor/sinkronisasi dari spreadsheet SIGMA lain |

Untuk tiap berkas `.gs`: klik **+** di samping **Berkas** → **Skrip** → ketik nama (tanpa `.gs`) → tempel isi → **Ctrl+S**.

### A4. Jalankan `setupAppEnvironment` sekali
1. Buka `Sistem.gs`, pilih fungsi **setupAppEnvironment** di toolbar, klik **▷ Jalankan**.
2. **Tinjau izin** → pilih akun → **Lanjutan** → **Buka SIGMA Backend (tidak aman)** → **Izinkan**. (Peringatan ini wajar untuk aplikasi buatan sendiri.)
3. Tunggu sampai log menulis **✅ Setup selesai.**

Setup otomatis membuat folder **📁 SIGMA — Administrasi Guru** (berisi Berkas, Backup, Ekspor), spreadsheet **🗃️ Database — SIGMA**, 15 mata pelajaran awal, tahun ajaran berjalan, akun admin Anda, dan pemicu berkala (penghangat cache tiap 10 menit, tugas harian pukul 01.00).

### A5. Catat kata sandi dari log (hanya tampil sekali)
```
👤 AKUN ADMIN ANDA
   Email      : email-anda@gmail.com
   Kata sandi : (acak, 12 karakter)

🔐 AKSES DARURAT (cadangan bila akun admin terkunci)
   Nama pengguna : darurat
   Kata sandi    : (acak, 16 karakter)
```
- Sandi admin bersifat **sementara**: Anda wajib membuat sandi baru saat masuk pertama.
- Simpan sandi darurat di tempat aman. Halaman masuknya: `ALAMAT-SITUS/#darurat`.
- Lupa sandi admin? Jalankan fungsi `resetSandiAdmin`. Lupa sandi darurat? Jalankan `resetAksesDarurat`. Sandi baru muncul di log.

> Menjalankan `setupAppEnvironment` lagi **aman**: rahasia & data yang sudah ada tidak ditimpa.

### A6. Terbitkan sebagai Aplikasi Web
**Deploy** → **Deployment baru** → ⚙ **Aplikasi web** → Deskripsi `v1.0.0`, **Jalankan sebagai: Saya**, **Yang memiliki akses: Siapa saja** → **Deploy** → salin **URL Aplikasi web** (berakhiran `/exec`).

> Harus **Siapa saja** (bukan "Siapa saja yang memiliki Akun Google"). Data tetap aman: setiap permintaan diperiksa token login dan hak akses di server.

### A7. Uji
Buka URL `/exec` di tab baru. Berhasil bila tampil teks diawali `{"ok":true`.

### Rahasia & Script Properties
Semua disimpan di **⚙ Setelan proyek → Script Properties**, tidak pernah di kode, spreadsheet, atau browser:

| Kunci | Diisi oleh | Keterangan |
|---|---|---|
| `SPREADSHEET_ID`, `ROOT_FOLDER_ID`, `FOLDER_BERKAS`, `FOLDER_BACKUP`, `FOLDER_EKSPOR` | Otomatis (setup) | Lokasi database & folder |
| `SESSION_SECRET` | Otomatis | Kunci tanda tangan token login |
| `EMERGENCY_USER`, `EMERGENCY_SALT`, `EMERGENCY_PASS_HASH` | Otomatis | Akses darurat (hanya hash) |
| `PW_<id>`, `PWX_<id>` | Otomatis | Hash kata sandi tiap pengguna, penanda sandi sementara |
| `GOOGLE_CLIENT_ID` | Anda, lewat aplikasi (Pengaturan → Keamanan) | Login Google |
| `BACKUP_JADWAL`, `FMAP`, `REV_*`, `LAST_*` | Otomatis | Status operasional |

⚠️ Siapa pun yang punya akses **edit** proyek Apps Script bisa melihat Script Properties. Jangan menambah editor sembarangan, dan **jangan bagikan spreadsheet database**.

---

## B. Frontend (GitHub Pages)

### B1. Ekstrak ZIP
Klik kanan `sigma-frontend-v1.2.0.zip` → **Extract All / Ekstrak Semua**. Folder hasil ekstrak (`sigma-frontend-v1.2.0`) **itulah folder proyek** — di dalamnya langsung ada `index.html`, `css`, `js`, `icons`. Folder inilah yang nanti di-`git init`.

### B2. Isi alamat server
Buka `js/config.js` dengan Notepad, ganti seluruh isinya, simpan:
```js
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/ID-ANDA/exec'
};
```

### B3. Siapkan Git & GitHub (sekali seumur komputer)
1. Akun GitHub: <https://github.com/signup>. Username menjadi bagian alamat situs (`username.github.io`).
2. Pasang Git: <https://git-scm.com/download/win> (Next sampai selesai). Mac: ketik `git --version` di Terminal.
3. Buka PowerShell, jalankan (ganti dengan data Anda):
```
git config --global user.name "Nama Anda"
git config --global user.email "email-github@contoh.com"
```

### B4. Buat repository
<https://github.com/new> → nama mis. `sigma` → **Public** (wajib untuk Pages gratis) → **jangan** centang README → **Create repository**.

### B5. Kirim folder ke GitHub
1. Buka folder proyek di File Explorer → klik kolom alamat → ketik `powershell` → Enter.
2. Pastikan foldernya benar:
```
dir
```
Harus terlihat `index.html`, `css`, `js`, `icons` di baris teratas. Bila yang terlihat folder lain, masuk dulu ke folder yang benar.
3. Jalankan satu per satu:
```
git init
git add .
git commit -m "SIGMA v1.2.0"
git branch -M main
git remote add origin https://github.com/USERNAME/sigma.git
git push -u origin main
```
- `git add .` — perhatikan titik di akhir.
- Saat diminta **Password**, GitHub tidak menerima sandi akun. Buat **Personal Access Token** di <https://github.com/settings/tokens/new?scopes=repo> (centang **repo**), salin `ghp_…`, tempel sebagai password. Layar memang tidak menampilkan apa pun saat token ditempel — tekan Enter saja.
- Berhasil bila muncul `Writing objects: 100%` dan `* [new branch] main -> main`.

### B6. Aktifkan GitHub Pages
Repository → **Settings** → **Pages** → Source **Deploy from a branch** → Branch **main** / **(root)** → **Save** → centang **Enforce HTTPS**. Tunggu 1–2 menit sampai muncul *Your site is live at* `https://USERNAME.github.io/sigma/`.

### Memperbarui situs
```
git add .
git commit -m "Pembaruan"
git push
```
Tampilan masih versi lama? Tekan **Ctrl+Shift+R**, atau tutup penuh aplikasi di HP lalu buka lagi.

### Memasang versi baru (mis. dari v1.1.0 ke v1.2.0)
1. Ekstrak paket pembaruan (`sigma-update-v1.2.0.zip`, sengaja **tanpa** `js/config.js`).
2. Salin seluruh isinya ke folder proyek Anda (folder yang berisi `index.html`), pilih **Ganti berkas di tujuan / Replace**. Berkas `js/config.js` milik Anda tidak tersentuh.
3. Kirim ke GitHub: `git add .` → `git commit -m "SIGMA v1.2.0"` → `git push`.
4. Backend: tempel ulang hanya berkas `.gs` yang disebut di catatan rilis, simpan, lalu **Deploy → Kelola deployment → ✏️ → Versi: Versi baru → Deploy**. URL `/exec` tetap sama, jadi `js/config.js` tidak perlu diubah.
   - **v1.2.0**: `Config.gs`, `Auth.gs`, `Master.gs`. Tidak perlu menjalankan `setupAppEnvironment` lagi; kolom `foto` di tab Pengguna dibuat otomatis saat foto pertama disimpan. Data lama tetap utuh.
   - v1.1.0: tidak ada perubahan backend.

---

## C. Login Google (opsional, disarankan)

1. <https://console.cloud.google.com/projectcreate> → buat proyek `SIGMA`.
2. **Google Auth Platform → Branding** → Get started → isi nama aplikasi & email → Audience **External** → Create. Lalu **Audience → Publish app**.
3. **Clients → Create client** → **Web application** → **Authorized JavaScript origins**: `https://USERNAME.github.io` (tanpa `/sigma`, tanpa garis miring di akhir) → Create → salin **Client ID**.
4. Di SIGMA: **Pengaturan → Keamanan & Login** → tempel Client ID → **Simpan Client ID**.

Pengguna masuk dengan Google bila email Google-nya terdaftar di **Pengaturan → Pengguna & Hak Akses**.

---

## D. Masuk pertama & setelan awal

1. Buka `https://USERNAME.github.io/sigma/`, masuk dengan email & sandi dari A5, lalu buat sandi baru.
2. **Pengaturan → Identitas Aplikasi**: nama sekolah, alamat, kota, kepala sekolah + NIP, logo. Dipakai di kop semua dokumen.
3. **Pengaturan → Akun Saya**: lengkapi nama bergelar & NIP (untuk tanda tangan dokumen).
4. **Tahun Ajaran & Jadwal**: periksa tahun ajaran & semester aktif.
5. **Kelas & Mapel**: buat kelas, tentukan wali kelas, periksa daftar mapel & KKTP.
6. **Data Siswa → Impor**: unggah Excel/CSV (unduh template di jendela impor) atau tempel dari spreadsheet. Klik **Pindai dulu**, lalu **Jalankan impor**.
7. **Tahun Ajaran & Jadwal → Tambah Jadwal**: penugasan mengajar dibuat otomatis.
8. (Opsional) **Pengaturan → Pengguna & Hak Akses**: tambah akun guru/wali/kepala sekolah. Sandi sementara tampil sekali.
9. **Pengaturan → Backup & Pemulihan**: pilih jadwal backup otomatis (bawaan: mingguan).

Beranda menampilkan kartu **Mulai menggunakan SIGMA** sampai langkah-langkah ini selesai.

---

## E. Pasang di HP (PWA)

- **Android (Chrome)**: menu ⋮ → **Instal aplikasi** / **Tambahkan ke layar utama**.
- **iPhone (Safari)**: tombol Bagikan ⬆ → **Tambahkan ke Layar Utama**.
- **Laptop (Chrome/Edge)**: ikon pasang di bilah alamat.

---

## F. Fitur penting & cara kerjanya

- **Satu kali input**: siswa yang dimasukkan ke kelas otomatis muncul di absensi, nilai, wali kelas, laporan, dan dokumen.
- **Arsip per tahun ajaran**: jurnal, absensi, nilai, dan catatan disimpan di tab terpisah per tahun (`Absensi_2026_2027`, dst.). Pilih tahun lama di bagian atas untuk melihat arsip tanpa tercampur.
- **Dokumen otomatis** (Generator Dokumen): daftar hadir, rekap absensi, rekap nilai, leger, jurnal, laporan perkembangan siswa, data siswa, perangkat ajar ke Word, template modul ajar, jadwal. Format **PDF** (lewat dialog cetak → Simpan sebagai PDF), **Word (.docx)**, dan **Excel (.xlsx)** dibuat langsung di browser.
- **Perangkat ajar**: tulis langsung (tersedia kerangka siap isi) dan/atau unggah berkas. Setiap perubahan menyimpan versi lama.
- **Kapasitas**: Pengaturan → Kapasitas Penyimpanan menampilkan sel database & kuota Drive, dengan peringatan di beranda pada 80% dan 90% (bisa diubah).
- **Backup & pemulihan**: pemulihan menjadikan salinan backup sebagai database baru; database lama tidak dihapus.
- **Impor & migrasi**: Pengaturan → Impor & Migrasi Data menyalin data dari spreadsheet SIGMA lain (lama/backup). Aman diulang, ada Pindai (tanpa menulis), relasi kelas/siswa/guru dipetakan ulang otomatis. Kata sandi tidak ikut pindah.

### Kecepatan
Aplikasi memakai pola cache berlapis: kembali ke menu yang sudah dibuka tampil seketika tanpa menghubungi server, membuka menu baru cukup satu panggilan, dan menyimpan data langsung memperbarui layar dalam satu panggilan. Panggilan pertama setelah lama tidak dipakai bisa 2–5 detik karena server Google "bangun" — pemicu penghangat 10 menit membantu mengurangi ini.

---

## G. Jika ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| "Konfigurasi belum lengkap" | `js/config.js` masih alamat contoh. Ulangi B2, lalu `git add .` → `git commit` → `git push`. |
| "Server membalas tidak valid" / tidak terhubung | URL harus berakhiran `/exec`, akses deployment **Siapa saja**. Uji URL di tab baru (A7). |
| "Backend belum disiapkan" | `setupAppEnvironment` belum dijalankan atau gagal. Jalankan lagi (aman). |
| Error "…is not defined" saat Jalankan | Ada berkas yang belum ditempel/disimpan. Periksa 12 berkas di A3. |
| "Email atau kata sandi salah" | Periksa email. Lupa: admin lain bisa **Reset sandi**, atau jalankan `resetSandiAdmin` di editor. 5× salah = dikunci 15 menit. |
| Tombol Google tidak muncul / error origin | Client ID belum disimpan, atau origin di C3 salah (harus `https://USERNAME.github.io`). |
| Login Google: "email belum terdaftar" | Tambahkan email itu di Pengaturan → Pengguna & Hak Akses. |
| Mengedit langsung di Google Sheets tapi aplikasi tidak berubah | Pengaturan → Impor & Migrasi → **Segarkan cache server**, atau jalankan `bersihkanCache` di editor. Tanpa itu, perubahan terlihat dalam ≤ 1 jam. |
| Kode backend diubah tapi aplikasi tidak berubah | Deploy → **Kelola deployment** → ✏️ → Versi: **Versi baru** → Deploy. URL tetap sama. |
| Situs GitHub Pages 404 | `index.html` tidak berada di root repository. Pastikan `git init` dijalankan di folder yang berisi `index.html` (B5 langkah 2). |
| Tampilan tanpa warna/gaya | Folder `css`/`js` tidak ikut terunggah. Jangan unggah lewat web GitHub; pakai `git push`. |
| `git push` ditolak "Password authentication is not supported" | Pakai Personal Access Token (B5). |
| Foto Kartu Guru sudah dipilih tetapi tidak muncul | Backend belum diperbarui ke v1.2.0. Tempel ulang `Config.gs`, `Auth.gs`, `Master.gs`, lalu buat **Versi baru** di Kelola deployment. |
| Unggah berkas gagal | Maksimal 10 MB per berkas; jenis yang diizinkan: PDF, Word, Excel, PowerPoint, gambar, ZIP, TXT/CSV. |

## H. Batasan yang perlu diketahui

- **Google Sheets**: maksimal 10 juta sel per spreadsheet. Data transaksi dipisah per tahun ajaran; pantau di Kapasitas Penyimpanan.
- **Apps Script**: satu proses maksimal ±6 menit (impor sangat besar dipecah per tahap). Akun Gmail biasa punya kuota pemicu ±90 menit/hari; penghangat cache bisa dimatikan dengan mengubah pengaturan `keepWarm` menjadi `off` di sheet Pengaturan.
- **Google Drive**: kapasitas mengikuti kuota akun pemilik.
- Angka batas di atas ditetapkan Google dan bisa berubah — periksa dokumentasi resmi Google bila perlu.
- Kata sandi tidak bisa dilihat siapa pun (hanya hash), sehingga lupa sandi = reset, bukan dipulihkan.
