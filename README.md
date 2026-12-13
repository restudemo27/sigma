# SIGMA — Sistem Informasi Guru dan Manajemen Administrasi

Aplikasi web administrasi guru SMA: data siswa, kelas & mapel, jadwal, jurnal mengajar, absensi, nilai & leger, perangkat ajar (CP, TP, ATP, Modul Ajar, RPP, LKPD, KKTP, PROTA, PROMES, video), wali kelas, arsip berkas, laporan, dan generator dokumen PDF / Word / Excel.

- **Frontend**: folder ini (HTML/CSS/JS murni, PWA) → GitHub Pages.
- **Backend**: Google Apps Script sebagai REST API + Google Sheets (database) + Google Drive (berkas). Berkas `.gs` diberikan terpisah, tidak ada di repository ini.

Satu-satunya yang perlu diubah di folder ini: `js/config.js` → isi `GAS_API_URL` dengan URL `/exec` Apps Script Anda.

Panduan lengkap: [PANDUAN-INSTALASI.md](PANDUAN-INSTALASI.md).

## Struktur

```
index.html          kerangka aplikasi
manifest.json       identitas PWA (bisa dipasang di HP & laptop)
sw.js               service worker (aset offline; API tidak pernah di-cache)
css/style.css       tampilan terang & gelap
js/config.js        URL backend (/exec)
js/inti.js          klien API, cache SWR + batch, sesi, router, kerangka
js/ui.js            tabel, grafik SVG, komponen
js/ekspor.js        XLSX & DOCX asli, cetak PDF, pembaca XLSX/CSV
js/hal-*.js         halaman aplikasi
icons/              ikon aplikasi
```

## Memperbarui situs

```
git add .
git commit -m "Pembaruan"
git push
```

Setiap rilis baru, naikkan `VERSI` di `sw.js` dan `js/inti.js` serta `?v=` di `index.html` agar HP pengguna mengambil versi terbaru. `js/config.js` tidak perlu diganti saat memperbarui.

## Catatan rilis

**v1.1.0**
- Perbaikan: klik baris tabel membuat daftar kosong ("Menampilkan NaN–NaN").
- Tombol aksi di setiap baris: Ubah, Hapus, dan menu Lainnya (lihat detail, pindah kelas, ubah status, duplikat, salin jurnal, reset sandi, nonaktifkan akun, dll.).
- Jadwal punya tampilan Daftar; jurnal & jadwal bisa diduplikat; catatan wali bisa diubah; profil siswa baru.
- Tampilan baru: kartu KPI berwarna, grafik warna-warni, header tabel navy, sidebar gradien, halaman masuk baru.
- Beranda: rata-rata per mapel, siswa teratas, ringkasan per kelas.
- Kredit pembuat RM Digital Studio.
- Backend tidak berubah (tidak perlu deploy ulang).
