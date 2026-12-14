/* SIGMA — Pengaturan: identitas, tema, pengguna & hak akses, akun, keamanan, kapasitas, backup, impor/migrasi, log, pasang aplikasi. */
(function () {
  'use strict';
  var TAB = [
    ['identitas', 'Identitas Aplikasi', 'kelas', true], ['tema', 'Tema & Tampilan', 'tema', false], ['pengguna', 'Pengguna & Hak Akses', 'siswa', true],
    ['akun', 'Akun Saya', 'kunci', false], ['keamanan', 'Keamanan & Login', 'perisai', true], ['kapasitas', 'Kapasitas Penyimpanan', 'database', true],
    ['backup', 'Backup & Pemulihan', 'awan', true], ['migrasi', 'Impor & Migrasi Data', 'pindah', true], ['log', 'Log Aktivitas', 'riwayat', true], ['pasang', 'Pasang Aplikasi', 'ponsel', false]
  ];
  var AKSEN = [['navy', '#0F2A4D', 'Biru Navy'], ['laut', '#00506E', 'Biru Laut'], ['hijau', '#155E46', 'Hijau Hutan'], ['cokelat', '#6B3E1E', 'Cokelat']];
  var tabSaya = function () { return TAB.filter(function (t) { return !t[3] || adm(); }); };

  /* Foto Kartu Guru: potong tengah rasio 4:5, perkecil ke 240×300, JPEG ≤ ±30 KB (muat di satu sel Sheets) */
  function kompresFoto(file) {
    return new Promise(function (ok, gagal) {
      if (!/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (JPG/PNG).'));
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var W0 = 240, H0 = 300, r = W0 / H0, sw = im.width, sh = im.height, sx = 0, sy = 0;
        if (sw / sh > r) { sx = (sw - sh * r) / 2; sw = sh * r; } else { sy = (sh - sw / r) / 2; sh = sw / r; }
        var c = document.createElement('canvas'); c.width = W0; c.height = H0;
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W0, H0); g.imageSmoothingQuality = 'high';
        g.drawImage(im, sx, sy, sw, sh, 0, 0, W0, H0); URL.revokeObjectURL(url);
        var q = .86, d = c.toDataURL('image/jpeg', q);
        while (d.length > 42000 && q > .4) { q -= .08; d = c.toDataURL('image/jpeg', q); }
        if (d.length > 44000) return gagal(new Error('Foto terlalu rumit untuk dikecilkan. Coba foto lain.'));
        ok(d);
      };
      im.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
      im.src = url;
    });
  }
  function kecilkanLogo(file) {
    return new Promise(function (ok, gagal) {
      if (!/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (PNG, JPG, WebP, atau SVG).'));
      var r = new FileReader();
      r.onload = function () {
        if (file.type === 'image/svg+xml' && r.result.length < 60000) return ok(r.result);
        var img = new Image();
        img.onload = function () {
          var s = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          var g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
          var hasil = c.toDataURL('image/png');
          if (hasil.length > 60000) { var wp = c.toDataURL('image/webp', 0.86); if (wp.indexOf('data:image/webp') === 0) hasil = wp; }
          if (hasil.length > 60000) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); hasil = c.toDataURL('image/jpeg', 0.82); }
          if (hasil.length > 68000) return gagal(new Error('Gambar terlalu rumit. Gunakan logo yang lebih sederhana.'));
          ok(hasil);
        };
        img.onerror = function () { gagal(new Error('Gambar tidak bisa dibaca.')); };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  var PANEL = {
    identitas: function (ctx, w) {
      var p = R().pengaturan, logo = p.logo || '';
      w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Identitas Aplikasi</h2><p>Tampil di menu samping, halaman masuk, dan kop semua dokumen yang dibuat.</p></div></div><form class="fg" id="f-id" onsubmit="return false">' +
        f('Nama aplikasi', '<input class="in" name="appName" value="' + esc(p.appName) + '" maxlength="40">', 'Mis. "SIGMA" atau "SIGMA — SMA Contoh".') +
        f('Nama sekolah', '<input class="in" name="sekolah" value="' + esc(p.sekolah) + '">') +
        f('Alamat sekolah', '<input class="in" name="alamat" value="' + esc(p.alamat) + '">', 'Muncul di bawah nama sekolah pada kop dokumen.', 'penuh') +
        f('Kota (untuk tanggal tanda tangan)', '<input class="in" name="kota" value="' + esc(p.kota) + '" placeholder="mis. Tasikmalaya">') +
        f('KKTP bawaan', '<input class="in mono" type="number" min="1" max="100" name="kktpBawaan" value="' + esc(p.kktpBawaan) + '">', 'Dipakai bila mapel tidak punya KKTP sendiri.') +
        f('Nama kepala sekolah', '<input class="in" name="kepsek" value="' + esc(p.kepsek) + '">') +
        f('NIP kepala sekolah', '<input class="in mono" name="nipKepsek" value="' + esc(p.nipKepsek) + '">') +
        '<div class="f penuh"><label>Logo aplikasi / sekolah</label><div class="item" style="align-items:center;flex-wrap:wrap"><div class="logo-prev" id="logo-prev">' + (logo ? '<img src="' + esc(logo) + '" alt="Logo">' : ik('gambar', 'lg')) + '</div>' +
        '<div class="isi-item"><div style="display:flex;gap:8px;flex-wrap:wrap">' + tombol('Unggah logo baru', 'unggah', '', 'data-pilih-logo') + '<button type="button" class="btn hantu" style="color:var(--bad)" data-hapus-logo' + (logo ? '' : ' hidden') + '>Hapus</button></div><small>PNG, JPG, WebP, atau SVG. Diperkecil otomatis ke 256 px (rasio 1:1 disarankan).</small><input type="file" accept="image/*" id="in-logo" hidden></div></div></div>' +
        '<div class="penuh" style="display:flex;justify-content:flex-end;gap:8px">' + tombol('Simpan perubahan', 'simpan', 'utama', 'data-simpan-id') + '</div></form></div>';
      var inp = $('#in-logo', w), prev = $('#logo-prev', w);
      ctx.on('click', '[data-pilih-logo]', function () { inp.click(); });
      inp.onchange = function () { if (!inp.files[0]) return; kecilkanLogo(inp.files[0]).then(function (d) { logo = d; prev.innerHTML = '<img src="' + d + '" alt="Logo">'; $('[data-hapus-logo]', w).hidden = false; Toast.tampil('Logo siap — klik Simpan perubahan.', 'info'); }, Toast.galat); };
      ctx.on('click', '[data-hapus-logo]', function (e, b) { logo = ''; prev.innerHTML = ik('gambar', 'lg'); b.hidden = true; });
      ctx.on('click', '[data-simpan-id]', function (e, b) {
        var d = bacaForm($('#f-id', w)); d.logo = logo;
        sibuk(b, simpanRef('sistem.pengaturan', { nilai: d })).then(function () { Toast.tampil('Identitas aplikasi disimpan.'); Router.muatUlang(); }, Toast.galat);
      });
    },
    tema: function (ctx, w) {
      var mode = Tema.mode(), aksen = R().pengaturan.aksen || 'navy';
      w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Mode tampilan</h2><p>Berlaku di perangkat ini saja.</p></div></div>' + pil('mode', [['terang', 'Terang'], ['gelap', 'Gelap'], ['auto', 'Ikuti perangkat']], mode) + '</div>' +
        '<div class="kartu"><div class="kartu-h"><div><h2>Warna aksen</h2><p>' + (adm() ? 'Berlaku untuk semua pengguna sekolah.' : 'Diatur oleh admin untuk seluruh sekolah.') + '</p></div></div><div style="display:flex;gap:18px;flex-wrap:wrap">' +
        AKSEN.map(function (a) { return '<div style="display:grid;justify-items:center;gap:6px"><button type="button" class="swatch' + (a[0] === aksen ? ' on' : '') + '" data-aksen="' + a[0] + '" style="background:' + a[1] + '" aria-label="' + a[2] + '"' + (adm() ? '' : ' disabled') + '></button><small class="bantu">' + a[2] + '</small></div>'; }).join('') + '</div>' +
        '<div class="kartu" style="margin-top:16px;background:var(--surface-2)"><b>Pratinjau</b><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' + tombol('Tombol utama', 'centang', 'utama') + tombol('Tombol biasa', 'edit') + chip('Hadir', 'ok') + chip('Izin', 'info') + chip('Alpa', 'bad') + '</div>' + '<div style="margin-top:12px">' + progres(64) + '</div></div></div>';
      ctx.on('click', '[data-pil="mode"] button', function (e, b) { Tema.atur(b.getAttribute('data-v')); Shell.ikonTema(); $$('[data-pil="mode"] button', w).forEach(function (x) { x.classList.toggle('on', x === b); }); });
      ctx.on('click', '[data-aksen]', function (e, b) {
        var a = b.getAttribute('data-aksen'); Tema.aksen(a); $$('.swatch', w).forEach(function (x) { x.classList.toggle('on', x === b); });
        simpanRef('sistem.pengaturan', { nilai: { aksen: a } }).then(function () { Toast.tampil('Warna aksen disimpan.'); }, Toast.galat);
      });
    },
    pengguna: function (ctx, w) {
      return Q('pengguna.list', {}).then(function (list) {
        if (ctx.basi()) return;
        var tbl = new Tabel({ st: ctx.st, data: list.sort(urutNama), satuan: 'pengguna', kartuHp: true, cari: function (u) { return u.nama + ' ' + u.email + ' ' + u.nip; },
          kolom: [{ k: 'nama', label: 'Nama', utamaHp: true, render: function (u) { return '<div style="display:flex;gap:10px;align-items:center"><span class="ava">' + esc(inisial(u.nama)) + '</span><span><b>' + esc(u.nama) + '</b>' + (u.id === me().id ? ' <small class="chip info" style="height:20px">Anda</small>' : '') + '<br><small class="bantu">' + esc(u.email) + '</small></span></div>'; } },
            { k: 'peran', label: 'Peran', labelHp: 'Peran', sort: false, render: function (u) { return '<div class="chips">' + u.peran.map(function (r) { return chip(R().pilihan.peran[r] || r, r === 'admin' ? 'navy' : r === 'wali' ? 'info' : ''); }).join('') + '</div>'; } },
            { k: 'aktif', label: 'Status', render: function (u) { return u.aktif ? chip('Aktif', 'ok', true) : chip('Nonaktif', '', true); } },
            { k: 'sandi', label: 'Login', sort: false, labelHp: 'Login', render: function (u) { return u.harusGanti ? chip('Sandi sementara', 'warn') : u.punyaSandi ? chip('Sandi + Google') : chip('Google saja'); } },
            { k: 'terakhirMasuk', label: 'Terakhir masuk', labelHp: 'Masuk', render: function (u) { return u.terakhirMasuk ? '<span class="mono" style="font-size:12px">' + esc(fmtWaktu(u.terakhirMasuk)) + '</span>' : '<span class="bantu">Belum pernah</span>'; } },
            { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (u) { var saya = u.id === me().id; return aksiBaris([
              { label: 'Ubah', ikon: 'edit', attr: 'data-ubah-u="' + u.id + '"', utama: true },
              saya ? null : { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-u="' + u.id + '"', utama: true, bahaya: true },
              { label: 'Reset sandi', ikon: 'kunci', attr: 'data-reset-u="' + u.id + '"' },
              saya ? null : { label: u.aktif ? 'Nonaktifkan akun' : 'Aktifkan akun', ikon: u.aktif ? 'tutup' : 'centang', attr: 'data-aktif-u="' + u.id + '"' }]); } }] });
        w.innerHTML = '<div class="kartu p0"><div class="kartu-h"><div><h2>Pengguna & Hak Akses</h2><p>Satu akun boleh punya beberapa peran. Wali kelas & guru mapel juga bisa diatur dari Kelas & Mapel.</p></div>' + tombol('Tambah Pengguna', 'tambah', 'utama', 'data-tambah-u') + '</div>' +
          '<div class="filter" style="padding:12px 16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-u" placeholder="Cari nama, email, NIP…"></div></div></div>' +
          '<div class="kartu"><h3 style="margin-bottom:10px">Hak akses per peran</h3><div class="tbl-wrap"><table class="tbl padat"><thead><tr><th>Fitur</th><th>Admin/Owner</th><th>Guru Mapel</th><th>Wali Kelas</th><th>Kepala Sekolah</th></tr></thead><tbody>' +
          [['Data induk, akun, pengaturan, backup', 'Kelola', '–', '–', 'Lihat'], ['Data siswa', 'Kelola', 'Lihat (kelas diajar)', 'Kelola (kelasnya)', 'Lihat'], ['Absensi, jurnal, nilai', 'Kelola', 'Kelola (mapel diampu)', 'Pantau kelasnya', 'Lihat'], ['Perangkat ajar', 'Kelola', 'Kelola miliknya', 'Lihat', 'Lihat'], ['Catatan siswa & rapor', 'Kelola', 'Lihat', 'Kelola', 'Lihat'], ['Laporan & dokumen', 'Semua', 'Miliknya', 'Kelasnya', 'Semua']]
            .map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + esc(c) + '</td>' : '<td><b>' + esc(c) + '</b></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
        $('.kartu', w).appendChild(tbl.el);
        $('#cari-u', w).oninput = debounce(function () { tbl.cari(this.value); }, 150);
        ctx.on('click', '[data-tambah-u]', function () { formPengguna({}); });
        ctx.on('click', '[data-ubah-u]', function (e, b) { formPengguna(tbl.cariId(b.getAttribute('data-ubah-u'))); });
        ctx.on('click', '[data-hapus-u]', function (e, b) { hapusPengguna(tbl.cariId(b.getAttribute('data-hapus-u'))).catch(Toast.galat); });
        ctx.on('click', '[data-reset-u]', function (e, b) { resetSandi(tbl.cariId(b.getAttribute('data-reset-u'))).catch(Toast.galat); });
        ctx.on('click', '[data-aktif-u]', function (e, b) { aktifPengguna(tbl.cariId(b.getAttribute('data-aktif-u'))).catch(Toast.galat); });
      });
    },
    akun: function (ctx, w) {
      var u = me();
      w.innerHTML = (u.darurat ? '<div class="catatan warn">' + ik('peringatan') + '<span>Anda masuk dengan akses darurat. Ganti sandi darurat di bawah, atau pulihkan akun admin di Pengguna & Hak Akses.</span></div>' : '<div class="kartu"><div class="kartu-h"><div><h2>Profil</h2><p>Nama dan NIP dipakai di tanda tangan dokumen.</p></div></div><form class="fg" id="f-profil" onsubmit="return false">' +
        f('Nama lengkap (dengan gelar)', '<input class="in" name="nama" value="' + esc(u.nama) + '">') + f('Email', '<input class="in" value="' + esc(u.email) + '" disabled>', 'Email diubah oleh admin.') +
        f('NIP', '<input class="in mono" name="nip" value="' + esc(u.nip) + '">') + f('No. HP', '<input class="in mono" name="hp" value="' + esc(u.hp || '') + '">') +
        '<div class="penuh" style="display:flex;justify-content:flex-end">' + tombol('Simpan profil', 'simpan', 'utama', 'data-simpan-profil') + '</div></form></div>') +
        (u.darurat ? '' : '<div class="kartu"><div class="kartu-h"><div><h2>Foto Kartu Guru</h2><p>Tampil di Kartu Guru pada Beranda dan di menu akun. Gambar otomatis dipotong dan dikecilkan.</p></div></div>' +
          '<div class="foto-profil"><span class="kg-foto kecil" id="foto-prev">' + avatar(u) + '</span><div class="fp-aksi">' +
          '<label class="btn utama">' + ik('unggah') + (u.foto ? 'Ganti foto' : 'Pilih foto') + '<input type="file" accept="image/*" id="in-foto" hidden></label>' +
          (u.foto ? tombol('Hapus foto', 'hapus', 'bahaya', 'data-hapus-foto') : '') + '<small class="bantu">JPG atau PNG. Pakai foto setengah badan dengan latar polos agar rapi.</small></div></div></div>') +
        '<div class="kartu"><div class="kartu-h"><div><h2>Tampilan</h2><p>Berlaku di perangkat ini.</p></div></div><div class="seg-tema" data-pil="mode-akun">' +
          [['auto', 'monitor', 'Sistem'], ['terang', 'matahari', 'Terang'], ['gelap', 'bulan', 'Gelap']].map(function (x) { return '<button type="button" data-v="' + x[0] + '"' + (Tema.mode() === x[0] ? ' class="on"' : '') + '>' + ik(x[1]) + '<span>' + x[2] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="kartu"><div class="kartu-h"><div><h2>Kata sandi</h2><p>' + (u.harusGanti ? 'Anda masih memakai sandi sementara.' : 'Gunakan minimal 8 karakter berisi huruf dan angka.') + '</p></div>' + tombol('Ganti kata sandi', 'kunci', u.harusGanti ? 'utama' : '', 'data-ganti') + '</div></div>' +
        '<div class="kartu"><div class="kartu-h"><div><h2>Sesi di perangkat lain</h2><p>Keluarkan akun Anda dari semua perangkat lain (mis. komputer sekolah yang lupa keluar).</p></div>' + tombol('Keluar dari semua perangkat', 'keluar', 'bahaya', 'data-keluar-semua') + '</div></div>';
      ctx.on('click', '[data-simpan-profil]', function (e, b) { sibuk(b, simpanRef('profil.simpan', bacaForm($('#f-profil', w)))).then(function () { Toast.tampil('Profil disimpan.'); Router.muatUlang(); }, Toast.galat); });
      ctx.on('click', '[data-ganti]', function () { gantiSandi(false); });
      var simpanFoto = function (foto, el) {
        var d = Object.assign(bacaForm($('#f-profil', w)) || {}, { foto: foto });
        if (!d.nama) d.nama = u.nama;
        return sibuk(el, simpanRef('profil.simpan', d)).then(function () { Toast.tampil(foto ? 'Foto disimpan.' : 'Foto dihapus.'); Shell.perbarui(); Router.muatUlang(); }, Toast.galat);
      };
      var inF = $('#in-foto', w);
      if (inF) inF.onchange = function () {
        var fl = inF.files[0]; if (!fl) return;
        kompresFoto(fl).then(function (dURL) { $('#foto-prev', w).innerHTML = '<img src="' + dURL + '" alt="">'; return simpanFoto(dURL, inF.parentNode); }, Toast.galat);
      };
      ctx.on('click', '[data-hapus-foto]', function (e, b) { konfirm('Hapus foto Kartu Guru?', { label: 'Hapus', bahaya: true }).then(function (y) { if (y) simpanFoto('', b); }); });
      ctx.on('click', '[data-pil="mode-akun"] button', function (e, b) { Tema.atur(b.getAttribute('data-v')); Shell.ikonTema(); $$('[data-pil="mode-akun"] button', w).forEach(function (x) { x.classList.toggle('on', x === b); }); });
      ctx.on('click', '[data-keluar-semua]', function () { konfirm('Keluarkan akun dari semua perangkat, termasuk perangkat ini?', { label: 'Keluarkan', bahaya: true }).then(function (y) { if (y) T('auth.keluarSemua', {}).then(function () { Sesi.keluar(); }, Toast.galat); }); });
    },
    keamanan: function (ctx, w) {
      return Q('rahasia.status', {}, { paksa: true }).then(function (r) {
        if (ctx.basi()) return;
        w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Login dengan Google</h2><p>Pengguna masuk memakai akun Google yang emailnya terdaftar di SIGMA.</p></div>' + (r.googleClientId.ada ? chip('Aktif', 'ok', true) : chip('Belum aktif', 'warn', true)) + '</div>' +
          '<ol class="bantu" style="margin:0 0 14px;padding-left:20px;line-height:1.7"><li>Buka <a href="https://console.cloud.google.com/auth/clients/create" target="_blank" rel="noopener">Google Cloud Console → Clients</a>, buat <b>Web application</b>.</li><li>Di <b>Authorized JavaScript origins</b>, tambahkan alamat ini: <code>' + esc(location.origin) + '</code> <button type="button" class="btn hantu kecil" data-salin-origin>' + ik('salin', 'sm') + 'Salin</button></li><li>Salin <b>Client ID</b> dan tempel di bawah.</li></ol>' +
          '<form class="g" id="f-cid" onsubmit="return false">' + f('Client ID', '<input class="in mono" name="cid" value="' + esc(r.googleClientId.nilai) + '" placeholder="1234567890-abc….apps.googleusercontent.com" autocomplete="off" spellcheck="false">', 'Client ID bukan rahasia, tetapi disimpan di Script Properties agar bisa diganti tanpa mengubah kode.') +
          '<div style="display:flex;gap:8px;justify-content:flex-end">' + (r.googleClientId.ada ? tombol('Nonaktifkan', 'tutup', 'bahaya', 'data-hapus-cid') : '') + tombol('Simpan Client ID', 'simpan', 'utama', 'data-simpan-cid') + '</div></form></div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Akses darurat</h2><p>Cadangan bila akun admin terkunci. Nama pengguna: <code>' + esc(r.darurat.user || 'darurat') + '</code>. Halaman masuknya: <code>' + esc(location.origin + location.pathname) + '#darurat</code></p></div></div>' +
          '<form class="fg" id="f-dar" onsubmit="return false">' + f('Sandi darurat baru', '<input class="in" type="password" name="baru" autocomplete="new-password">', 'Minimal 12 karakter, huruf dan angka. Simpan di tempat aman.') + f('Ulangi', '<input class="in" type="password" name="ulang" autocomplete="new-password">') +
          '<div class="penuh" style="display:flex;justify-content:flex-end">' + tombol('Ganti sandi darurat', 'kunci', '', 'data-ganti-dar') + '</div></form>' +
          '<div class="catatan info" style="margin-top:12px">' + ik('info') + '<span>Semua rahasia (kunci sesi, sandi darurat, hash kata sandi) tersimpan di <b>Script Properties</b> proyek Apps Script — tidak di kode, spreadsheet, atau browser.</span></div></div>';
        ctx.on('click', '[data-salin-origin]', function () { navigator.clipboard && navigator.clipboard.writeText(location.origin).then(function () { Toast.tampil('Alamat disalin.'); }); });
        ctx.on('click', '[data-simpan-cid]', function (e, b) { var v = bacaForm($('#f-cid', w)).cid; if (!v) return Toast.tampil('Tempel Client ID dulu.', 'bad'); sibuk(b, T('rahasia.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: v }, { sesudah: [['auth.boot', {}]] })).then(function () { try { var c = JSON.parse(localStorage.getItem('sigma_cfg') || '{}'); c.googleClientId = v; localStorage.setItem('sigma_cfg', JSON.stringify(c)); } catch (er) { } Toast.tampil('Login Google aktif.'); Router.muatUlang(); }, Toast.galat); });
        ctx.on('click', '[data-hapus-cid]', function (e, b) { konfirm('Nonaktifkan login Google?', { bahaya: true, label: 'Nonaktifkan', detail: 'Pengguna tanpa kata sandi tidak bisa masuk sampai diaktifkan lagi.' }).then(function (y) { if (y) sibuk(b, T('rahasia.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: '__HAPUS__' })).then(function () { Toast.tampil('Login Google dinonaktifkan.'); Router.muatUlang(); }, Toast.galat); }); });
        ctx.on('click', '[data-ganti-dar]', function (e, b) { var d = bacaForm($('#f-dar', w)); if (d.baru !== d.ulang) return tandaiSalah($('#f-dar', w), { ulang: 'Tidak sama.' }); sibuk(b, T('rahasia.gantiDarurat', { baru: d.baru })).then(function (r2) { $('#f-dar', w).reset(); Toast.tampil(r2.pesan); }, function (er) { if (er.fields) tandaiSalah($('#f-dar', w), er.fields); Toast.galat(er); }); });
      });
    },
    kapasitas: function (ctx, w) {
      return Q('sistem.kapasitas', {}).then(function (k) {
        if (ctx.basi()) return;
        var warna = function (p) { return p >= k.ambang.kritis ? 'bad' : p >= k.ambang.peringatan ? 'warn' : ''; };
        var sisa = k.drive.batas ? Math.max(0, k.drive.batas - k.drive.terpakai) : 0;
        w.innerHTML = (k.status !== 'aman' ? '<div class="catatan ' + (k.status === 'kritis' ? 'bad' : 'warn') + '">' + ik('peringatan') + '<span>Penggunaan penyimpanan ' + (k.status === 'kritis' ? 'sudah kritis' : 'mendekati batas') + ' (' + k.persen + '%). Hapus berkas besar yang tidak diperlukan atau arsipkan data lama.</span></div>' : '') +
          '<div class="g g3 kpi-biru">' + kpi('Total kapasitas Drive', k.drive.batas ? ukuran(k.drive.batas) : '∞', 'awan', 'Kuota akun Google pemilik', true) + kpi('Terpakai', ukuran(k.drive.terpakai), 'database', k.drive.persen + '% dari kuota', true) + kpi('Sisa ruang', k.drive.batas ? ukuran(sisa) : '∞', 'arsip', k.berkas.jumlah + ' berkas aplikasi (' + ukuran(k.berkas.ukuran) + ')', true) + '</div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Penggunaan</h2><p>Dihitung ' + esc(fmtWaktu(k.dihitung)) + (k.cached ? ' (dari cache)' : '') + '</p></div>' + tombol('Hitung ulang', 'segarkan', 'kecil', 'data-hitung') + '</div><div class="g" style="gap:18px">' +
          '<div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>Database Google Sheets</b><span class="mono">' + angka(k.database.sel, 0) + ' / ' + angka(k.database.batas, 0) + ' sel · ' + k.database.persen + '%</span></div>' + progres(k.database.persen, warna(k.database.persen), [{ p: k.ambang.peringatan }, { p: k.ambang.kritis, k: 1 }]) + '</div>' +
          '<div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>Google Drive (akun)</b><span class="mono">' + k.drive.persen + '%</span></div>' + progres(k.drive.persen, warna(k.drive.persen), [{ p: k.ambang.peringatan }, { p: k.ambang.kritis, k: 1 }]) + '</div>' +
          '<form class="fg" id="f-ambang" onsubmit="return false">' + f('Ambang peringatan (%)', '<input class="in mono" type="number" min="1" max="99" name="ambangPeringatan" value="' + k.ambang.peringatan + '">') + f('Ambang kritis (%)', '<input class="in mono" type="number" min="2" max="100" name="ambangKritis" value="' + k.ambang.kritis + '">') +
          '<div class="penuh" style="display:flex;justify-content:flex-end">' + tombol('Simpan ambang', 'simpan', 'kecil', 'data-ambang') + '</div></form></div></div>' +
          '<div class="g g2"><div class="kartu p0"><div class="kartu-h"><div><h2>Berkas terbesar</h2></div></div><div class="tbl-wrap" style="margin-top:10px"><table class="tbl padat"><thead><tr><th>Berkas</th><th>Jenis</th><th class="r">Ukuran</th><th></th></tr></thead><tbody>' +
          (k.berkas.terbesar.length ? k.berkas.terbesar.map(function (x) { return '<tr><td>' + esc(x.nama) + '<br><small class="bantu">' + esc(x.kategori || '') + '</small></td><td>' + esc(x.jenis) + '</td><td class="r mono">' + ukuran(x.ukuran) + '</td><td class="aksi-sel"><button class="btn hantu kecil ikon" data-unduh="' + esc(x.fileId) + '" aria-label="Unduh">' + ik('unduh', 'sm') + '</button></td></tr>'; }).join('') : '<tr><td colspan="4" class="bantu">Belum ada berkas.</td></tr>') + '</tbody></table></div></div>' +
          '<div class="kartu p0"><div class="kartu-h"><div><h2>Tab database</h2><p>Data transaksi dipisah per tahun ajaran agar tetap ringan.</p></div></div><div class="tbl-wrap" style="margin-top:10px"><table class="tbl padat"><thead><tr><th>Tab</th><th class="r">Baris data</th><th class="r">Sel</th></tr></thead><tbody>' +
          k.database.tabs.slice(0, 15).map(function (t) { return '<tr><td class="mono">' + esc(t.nama) + '</td><td class="r mono">' + angka(t.baris, 0) + '</td><td class="r mono">' + angka(t.sel, 0) + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>';
        ctx.on('click', '[data-hitung]', function (e, b) { sibuk(b, Q('sistem.kapasitas', {}, { paksa: true })).then(function () { Router.tampilkan(true); }, Toast.galat); });
        ctx.on('click', '[data-ambang]', function (e, b) { sibuk(b, simpanRef('sistem.pengaturan', { nilai: bacaForm($('#f-ambang', w)) })).then(function () { Toast.tampil('Ambang disimpan.'); Router.muatUlang(); }, Toast.galat); });
        ctx.on('click', '[data-unduh]', function (e, b) { HAL.unduhBerkas(b.getAttribute('data-unduh'), ''); });
      });
    },
    backup: function (ctx, w) {
      return Q('sistem.backupList', {}).then(function (b) {
        if (ctx.basi()) return;
        w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Backup database</h2><p>Salinan lengkap spreadsheet disimpan di folder Backup Google Drive. Berkas lampiran sudah aman di Drive.</p></div>' + tombol('Backup sekarang', 'awan', 'utama', 'data-backup') + '</div>' +
          '<div class="fg"><div class="f"><label>Backup otomatis</label><select class="in" id="jadwal-bkp">' + opsi([{ id: 'mati', nama: 'Mati' }, { id: 'harian', nama: 'Setiap hari (pukul 01.00)' }, { id: 'mingguan', nama: 'Setiap Minggu (pukul 01.00)' }], b.jadwal) + '</select><small>14 backup otomatis terakhir disimpan; yang lebih lama dibuang.</small></div>' +
          '<div class="f"><label>Database aktif</label><a class="btn" href="' + esc(b.dbUrl) + '" target="_blank" rel="noopener">' + ik('database') + 'Buka spreadsheet</a><small>Setelah mengedit langsung di Sheets, klik "Segarkan cache server" di tab Impor & Migrasi.</small></div></div></div>' +
          '<div class="kartu p0"><div class="kartu-h"><div><h2>Daftar backup</h2><p>' + b.daftar.length + ' berkas</p></div>' + tombol('Muat ulang', 'segarkan', 'kecil', 'data-muat-bkp') + '</div><div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Nama</th><th>Waktu</th><th></th></tr></thead><tbody>' +
          (b.daftar.length ? b.daftar.map(function (x) { return '<tr><td><b>' + esc(x.nama) + '</b></td><td class="mono">' + esc(fmtWaktu(x.waktu)) + '</td><td class="aksi-sel"><a class="btn hantu kecil" href="' + esc(x.url) + '" target="_blank" rel="noopener">Buka</a><button class="btn kecil" data-pulihkan="' + esc(x.fileId) + '" data-nama="' + esc(x.nama) + '">' + ik('riwayat', 'sm') + 'Pulihkan</button></td></tr>'; }).join('') : '<tr><td colspan="3">' + kosong('awan', 'Belum ada backup', 'Klik "Backup sekarang" untuk membuat yang pertama.') + '</td></tr>') + '</tbody></table></div></div>' +
          '<div class="catatan info">' + ik('info') + '<span><b>Cara kerja pemulihan:</b> salinan backup dijadikan database aktif yang baru. Database sebelumnya tidak dihapus — otomatis disimpan sebagai backup "sebelum pemulihan".</span></div>';
        ctx.on('click', '[data-backup]', function (e, btn) { sibuk(btn, T('sistem.backup', {}, { batasMs: 120000, sesudah: [['sistem.backupList', { _fresh: true }]] })).then(function (r) { Toast.tampil('Backup dibuat: ' + r.nama); Router.tampilkan(true); }, Toast.galat); });
        ctx.on('change', '#jadwal-bkp', function (e, s) { T('sistem.backupJadwal', { jadwal: s.value }).then(function () { Toast.tampil('Jadwal backup disimpan.'); }, Toast.galat); });
        ctx.on('click', '[data-muat-bkp]', function (e, btn) { sibuk(btn, Q('sistem.backupList', {}, { paksa: true })).then(function () { Router.tampilkan(true); }); });
        ctx.on('click', '[data-pulihkan]', function (e, btn) {
          var nama = btn.getAttribute('data-nama');
          konfirm('Pulihkan data dari "' + nama + '"?', { bahaya: true, label: 'Pulihkan', detail: 'Semua perubahan setelah backup ini tidak akan tampil di aplikasi. Database saat ini disimpan sebagai backup lebih dulu.' }).then(function (y) {
            if (y) sibuk(btn, T('sistem.pulihkan', { fileId: btn.getAttribute('data-pulihkan') }, { batasMs: 180000 })).then(function (r) { Data.hapusSemua(); Sesi.muatBoot().then(function () { infoSekali('Pemulihan selesai', '<p>' + esc(r.pesan) + '</p>'); Router.tampilkan(); }); }, Toast.galat);
          });
        });
      });
    },
    migrasi: function (ctx, w) {
      w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Impor & migrasi dari spreadsheet SIGMA lain</h2><p>Untuk memindahkan data dari database lama, backup, atau salinan SIGMA lain di akun Google yang sama. Sumber hanya dibaca — tidak diubah.</p></div></div>' +
        '<form class="g" id="f-mig" onsubmit="return false">' + f('URL atau ID spreadsheet sumber', '<input class="in mono" name="sumber" placeholder="https://docs.google.com/spreadsheets/d/…/edit" spellcheck="false">') +
        '<div class="f"><span class="lbl-f">Data yang diimpor</span><div class="chips" style="gap:14px">' + [['induk', 'Data induk (TA, guru, mapel, kelas, penugasan, jadwal)', true], ['siswa', 'Siswa & anggota kelas', true], ['transaksi', 'Jurnal, absensi, nilai, catatan', true], ['perangkat', 'Perangkat ajar & arsip berkas', false], ['pengaturan', 'Pengaturan identitas', false]]
          .map(function (g) { return '<label class="cek"><input type="checkbox" name="grup" value="' + g[0] + '" data-multi' + (g[2] ? ' checked' : '') + '> ' + g[1] + '</label>'; }).join('') + '</div></div>' +
        '<label class="cek"><input type="checkbox" name="timpa"> Timpa data yang sudah ada di SIGMA ini (bila tidak, hanya kolom kosong yang diisi)</label>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">' + tombol('Pindai dulu', 'cari', '', 'data-pindai') + tombol('Jalankan impor', 'unggah', 'utama', 'data-jalan') + '</div></form><div id="hasil-mig" style="margin-top:14px"></div></div>' +
        '<div class="kartu"><div class="kartu-h"><div><h2>Segarkan cache server</h2><p>Server menyimpan data di cache agar cepat. Jalankan ini setelah Anda mengedit langsung di Google Sheets.</p></div>' + tombol('Segarkan cache server', 'segarkan', '', 'data-segar') + '</div>' +
        '<div class="catatan info">' + ik('info') + '<span>Impor siswa dari Excel/CSV ada di menu <a href="#/siswa">Data Siswa</a> → Impor.</span></div></div>';
      var jalan = function (dry, b) {
        var d = bacaForm($('#f-mig', w));
        if (!d.sumber) return tandaiSalah($('#f-mig', w), { sumber: 'Tempel URL atau ID spreadsheet sumber.' });
        if (!d.grup.length) return Toast.tampil('Pilih minimal satu jenis data.', 'bad');
        var lanjut = function () {
          return sibuk(b, (dry ? API.panggil('migrasi.pindai', d, { batasMs: 300000 }) : T('migrasi.jalankan', d, { batasMs: 300000, sesudah: [['auth.boot', {}]] }))).then(function (r) {
            var baris = Object.keys(r.laporan).map(function (t) { var x = r.laporan[t]; return '<tr><td class="mono">' + esc(t) + '</td><td class="r mono">' + x.sumber + '</td><td class="r mono st-H">' + x.ditambah + '</td><td class="r mono st-I">' + x.diperbarui + '</td><td class="r mono">' + x.dilewati + '</td></tr>'; }).join('');
            $('#hasil-mig', w).innerHTML = '<div class="catatan ' + (dry ? 'info' : 'ok') + '">' + ik(dry ? 'cari' : 'centang') + '<span><b>' + (dry ? 'Hasil pindai — belum ada yang disimpan' : 'Impor selesai') + '</b> dari "' + esc(r.sumber.nama) + '"</span></div>' +
              '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl padat"><thead><tr><th>Data</th><th class="r">Di sumber</th><th class="r">Ditambah</th><th class="r">Diperbarui</th><th class="r">Dilewati</th></tr></thead><tbody>' + (baris || '<tr><td colspan="5" class="bantu">Tidak ada data yang cocok.</td></tr>') + '</tbody></table></div>' +
              (r.peringatan.length ? '<div class="catatan warn" style="margin-top:10px">' + ik('peringatan') + '<span>' + r.peringatan.map(esc).join('<br>') + '</span></div>' : '');
            if (!dry) { Data.hapusSemua(); Toast.tampil('Impor selesai.'); }
          }, Toast.galat);
        };
        if (dry) return lanjut();
        konfirm('Jalankan impor sekarang?', { detail: 'Aman diulang: data yang sudah ada tidak digandakan.', label: 'Jalankan' }).then(function (y) { if (y) lanjut(); });
      };
      ctx.on('click', '[data-pindai]', function (e, b) { jalan(true, b); });
      ctx.on('click', '[data-jalan]', function (e, b) { jalan(false, b); });
      ctx.on('click', '[data-segar]', function (e, b) { sibuk(b, T('sistem.segarkan', {})).then(function () { Data.hapusSemua(); Sesi.muatBoot().then(function () { Toast.tampil('Cache dibersihkan. Data dibaca ulang dari Sheets.'); }); }, Toast.galat); });
    },
    log: function (ctx, w) {
      var st = ctx.st; st.halLog = st.halLog || 1;
      return Q('sistem.log', { halaman: st.halLog, cari: st.cariLog || '', aksi: st.aksiLog || '' }).then(function (r) {
        if (ctx.basi()) return;
        var jml = Math.max(1, Math.ceil(r.total / r.per));
        w.innerHTML = '<div class="kartu p0"><div class="kartu-h"><div><h2>Log aktivitas</h2><p>' + angka(r.total, 0) + ' catatan · 5.000 terbaru disimpan</p></div></div><div class="filter" style="padding:12px 16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-log" placeholder="Cari nama, aksi, data…" value="' + esc(st.cariLog || '') + '"></div>' +
          '<select class="in" id="aksi-log" style="width:auto">' + opsi([['', 'Semua aksi'], ['auth', 'Login & keamanan'], ['siswa', 'Siswa'], ['absensi', 'Absensi'], ['nilai', 'Nilai'], ['jurnal', 'Jurnal'], ['perangkat', 'Perangkat'], ['berkas', 'Berkas'], ['sistem', 'Sistem'], ['pengguna', 'Pengguna']].map(function (x) { return { id: x[0], nama: x[1] }; }), st.aksiLog) + '</select></div>' +
          '<div class="tbl-wrap"><table class="tbl padat"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data</th></tr></thead><tbody>' + (r.data.length ? r.data.map(function (l) { return '<tr><td class="mono" style="white-space:nowrap;font-size:12px">' + esc(fmtWaktu(l.waktu)) + '</td><td>' + esc(l.nama) + '</td><td><code>' + esc(l.aksi) + '</code></td><td>' + esc(l.entitas) + (l.detail && l.detail !== '{}' ? '<br><small class="bantu mono" style="word-break:break-all">' + esc(l.detail) + '</small>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="bantu">Tidak ada catatan.</td></tr>') + '</tbody></table></div>' +
          '<div class="tbl-foot"><span>Halaman ' + r.halaman + ' dari ' + jml + '</span><div class="hal-nav"><button data-hl="' + (r.halaman - 1) + '"' + (r.halaman <= 1 ? ' disabled' : '') + '>‹</button><button data-hl="' + (r.halaman + 1) + '"' + (r.halaman >= jml ? ' disabled' : '') + '>›</button></div></div></div>';
        $('#cari-log', w).onchange = function () { st.cariLog = this.value; st.halLog = 1; Router.tampilkan(true); };
        $('#aksi-log', w).onchange = function () { st.aksiLog = this.value; st.halLog = 1; Router.tampilkan(true); };
        ctx.on('click', '[data-hl]', function (e, b) { st.halLog = +b.getAttribute('data-hl'); Router.tampilkan(true); });
      });
    },
    pasang: function (ctx, w) {
      var terpasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Pasang SIGMA di perangkat</h2><p>Buka seperti aplikasi biasa dari layar utama HP atau desktop — tanpa Play Store.</p></div>' + (terpasang ? chip('Sudah terpasang', 'ok', true) : tombol('Pasang sekarang', 'ponsel', 'utama', 'data-pasang')) + '</div>' +
        '<div class="g g2"><div class="item"><div class="ikon-kotak">' + ik('ponsel') + '</div><div class="isi-item"><b>Android (Chrome)</b><small>Menu ⋮ → <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</small></div></div>' +
        '<div class="item"><div class="ikon-kotak">' + ik('ponsel') + '</div><div class="isi-item"><b>iPhone / iPad (Safari)</b><small>Tombol Bagikan ⬆ → <b>Tambahkan ke Layar Utama</b>.</small></div></div>' +
        '<div class="item"><div class="ikon-kotak">' + ik('laporan') + '</div><div class="isi-item"><b>Laptop (Chrome / Edge)</b><small>Ikon pasang di kanan bilah alamat, atau menu → <b>Instal SIGMA</b>.</small></div></div>' +
        '<div class="item"><div class="ikon-kotak">' + ik('info') + '</div><div class="isi-item"><b>Versi</b><small>Aplikasi v' + esc(VERSI) + ' · server v' + esc(API.versiServer || R().versi || '-') + ' · respons terakhir ' + (API.lastMs || 0) + ' ms</small></div></div></div></div>';
      ctx.on('click', '[data-pasang]', function () { App.pasang(); });
    }
  };

  function hapusPengguna(u) {
    if (!u) return Promise.resolve(false);
    if (u.id === me().id) { Toast.tampil('Anda tidak bisa menghapus akun sendiri.', 'bad'); return Promise.resolve(false); }
    return konfirm('Hapus akun ' + u.nama + '?', { bahaya: true, label: 'Hapus', detail: 'Penugasan mengajar & status wali kelas akun ini ikut dilepas. Data yang pernah diisi tetap tersimpan. Untuk menahan akses sementara, pilih Nonaktifkan.' })
      .then(function (y) { if (!y) return false; return simpanRef('pengguna.hapus', { id: u.id }, [['pengguna.list', {}]]).then(function () { Toast.tampil('Akun dihapus.'); Router.muatUlang(); }); });
  }
  function resetSandi(u) {
    if (!u) return Promise.resolve(false);
    return konfirm('Buat sandi sementara baru untuk ' + u.nama + '?', { detail: 'Sesi lama akun ini akan dikeluarkan.' }).then(function (y) {
      if (!y) return false;
      return T('pengguna.resetSandi', { id: u.id }, { sesudah: [['pengguna.list', {}]] }).then(function (r) { infoSekali('Sandi sementara', '<p>Berikan sandi ini kepada <b>' + esc(u.nama) + '</b>. Hanya tampil sekali.</p><p class="mono" style="font-size:20px;background:var(--surface-2);padding:12px;border-radius:8px;text-align:center;user-select:all">' + esc(r.sandiSementara) + '</p>'); Router.muatUlang(); });
    });
  }
  function aktifPengguna(u) {
    if (!u) return Promise.resolve(false);
    if (u.id === me().id) { Toast.tampil('Anda tidak bisa menonaktifkan akun sendiri.', 'bad'); return Promise.resolve(false); }
    var jadi = !u.aktif;
    return konfirm((jadi ? 'Aktifkan' : 'Nonaktifkan') + ' akun ' + u.nama + '?', { detail: jadi ? 'Pengguna bisa masuk lagi dengan sandi yang sama.' : 'Pengguna tidak bisa masuk sampai diaktifkan lagi. Data tetap utuh.' }).then(function (y) {
      if (!y) return false;
      return simpanRef('pengguna.simpan', { id: u.id, nama: u.nama, email: u.email, nip: u.nip, hp: u.hp, catatan: u.catatan, peran: u.peran, aktif: jadi }, [['pengguna.list', {}]]).then(function () { Toast.tampil(jadi ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.'); Router.muatUlang(); });
    });
  }
  function formPengguna(u) {
    var baru = !u.id, peran = u.peran || ['guru'];
    Modal.buka({ judul: baru ? 'Tambah pengguna' : 'Ubah pengguna', sub: baru ? 'Sandi sementara dibuat otomatis dan ditampilkan sekali. Pengguna wajib menggantinya saat masuk pertama.' : '', isi: '<form class="fg" onsubmit="return false">' +
      f('Nama lengkap *', '<input class="in" name="nama" value="' + esc(u.nama) + '" autofocus>') + f('Email *', '<input class="in" type="email" name="email" value="' + esc(u.email) + '" autocapitalize="none">', 'Dipakai untuk login (email Google untuk login Google).') +
      f('NIP', '<input class="in mono" name="nip" value="' + esc(u.nip) + '">') + f('No. HP', '<input class="in mono" name="hp" value="' + esc(u.hp) + '">') +
      '<div class="f penuh"><span class="lbl-f">Peran (boleh lebih dari satu)</span><div class="chips" style="gap:16px">' + Object.keys(R().pilihan.peran).map(function (r) { return '<label class="cek"><input type="checkbox" name="peran" value="' + r + '" data-multi' + (peran.indexOf(r) > -1 ? ' checked' : '') + '> ' + esc(R().pilihan.peran[r]) + '</label>'; }).join('') + '</div></div>' +
      (baru ? '' : '<label class="cek penuh"><span class="saklar"><input type="checkbox" name="aktif"' + (u.aktif ? ' checked' : '') + '><span></span></span> Akun aktif</label>') +
      f('Catatan', '<input class="in" name="catatan" value="' + esc(u.catatan) + '">', '', 'penuh') + '</form>',
      tombol: (baru ? [] : [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusPengguna(u); } }, { label: 'Reset sandi', ikon: 'kunci', aksi: function () { return resetSandi(u); } }]).concat([{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
        var d = bacaForm(h.badan); if (baru) d.aktif = true;
        if (!d.peran.length) { Toast.tampil('Pilih minimal satu peran.', 'bad'); return false; }
        return simpanRef('pengguna.simpan', Object.assign(d, { id: u.id }), [['pengguna.list', {}]]).then(function (r) {
          if (r.sandiSementara) infoSekali('Akun dibuat', '<p>Login <b>' + esc(d.email) + '</b> dengan sandi sementara berikut (hanya tampil sekali):</p><p class="mono" style="font-size:20px;background:var(--surface-2);padding:12px;border-radius:8px;text-align:center;user-select:all">' + esc(r.sandiSementara) + '</p><p class="bantu">Pengguna juga bisa masuk dengan Google bila login Google aktif.</p>');
          else Toast.tampil('Pengguna disimpan.');
          Router.muatUlang();
        });
      } }]) });
  }

  Router.daftar('pengaturan', {
    judul: 'Pengaturan', muat: function () { return adm() ? [['pengguna.list', {}]] : []; },
    render: function (ctx) {
      var daftar = tabSaya(), tab = ctx.args[0] && daftar.some(function (t) { return t[0] === ctx.args[0]; }) ? ctx.args[0] : (adm() ? 'identitas' : 'akun');
      ctx.el.innerHTML = kepala('Pengaturan', adm() ? 'Identitas sekolah, tampilan, pengguna & hak akses, keamanan, kapasitas, dan backup' : 'Akun, tampilan, dan pemasangan aplikasi') +
        '<div class="g g-side"><div class="tab-v">' + daftar.map(function (t) { return '<button data-tab-p="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + ik(t[2], 'sm') + '<span>' + t[1] + '</span></button>'; }).join('') + '</div><div class="g" id="panel-p"></div></div>';
      ctx.on('click', '[data-tab-p]', function (e, b) { Router.ke('#/pengaturan/' + b.getAttribute('data-tab-p')); });
      return PANEL[tab](ctx, $('#panel-p', ctx.el));
    }
  });
})();
