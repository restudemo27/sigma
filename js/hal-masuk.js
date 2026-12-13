/* SIGMA — halaman masuk (email & kata sandi, Google, akses darurat) dan ganti kata sandi. */
(function (W) {
  'use strict';
  function cfgLokal() { try { return JSON.parse(localStorage.getItem('sigma_cfg') || '{}'); } catch (e) { return {}; } }

  var Masuk = {
    tampil: function () {
      var c = cfgLokal(), darurat = location.hash === '#darurat';
      /* Bila tampilan digambar ulang (identitas sekolah baru tiba dari server), isian yang sedang diketik tidak boleh hilang. */
      var fmLama = $('#fmasuk'), isianLama = fmLama ? bacaForm(fmLama) : null, fokusLama = document.activeElement && document.activeElement.name;
      Tema.aksen(c.aksen); Tema.terapkan();
      document.title = 'Masuk · ' + (c.appName || 'SIGMA');
      var logo = c.logo ? '<img src="' + esc(c.logo) + '" alt="">' : ik('topi', 'lg');
      var fitur = [['absensi', 'Absensi & jurnal mengajar harian', 'k1'], ['nilai', 'Rekap nilai dan leger otomatis', 'k3'], ['generator', 'Dokumen PDF, Word, Excel dari template', 'k4'], ['perisai', 'Data tersimpan di Google Drive sekolah', 'k2']];
      $('#app').innerHTML =
        '<div class="masuk">' +
        '<section class="kiri"><div class="kiri-isi">' +
          '<div class="masuk-identitas"><div class="brand masuk-brand"><div class="logo">' + logo + '</div><div><b>' + esc(c.appName || 'SIGMA') + '</b><small>' + esc(c.sekolah || 'Sistem Informasi Guru') + '</small></div></div>' + kreditRM() + '</div>' +
          '<div class="masuk-teks"><h1>Administrasi guru, cukup sekali input.</h1><p>Data siswa, absensi, jurnal, nilai, perangkat ajar, dan arsip dalam satu tempat. Rekap dan dokumen dibuat otomatis.</p></div>' +
          /* Pratinjau produk: menunjukkan apa yang didapat setelah masuk (angka di sini contoh) */
          '<div class="pratinjau-app" aria-hidden="true"><div class="pa-kpi"><span class="k1"><i>' + ik('siswa', 'sm') + '</i><b>36</b><small>Siswa</small></span><span class="k2"><i>' + ik('absensi', 'sm') + '</i><b>94%</b><small>Hadir</small></span><span class="k3"><i>' + ik('nilai', 'sm') + '</i><b>82,4</b><small>Rata-rata</small></span></div>' +
            '<div class="pa-bar">' + [72, 88, 64, 93, 79, 85].map(function (v, i) { return '<i style="height:' + v + '%" class="b' + (i % 5 + 1) + '"></i>'; }).join('') + '</div><small class="pa-ket">Contoh tampilan beranda</small></div>' +
          '<div class="fitur">' + fitur.map(function (x) { return '<div><span class="fi ' + x[2] + '">' + ik(x[0], 'sm') + '</span>' + x[1] + '</div>'; }).join('') + '</div>' +
          '<div class="kiri-kaki"><span>Sistem Informasi Guru dan Manajemen Administrasi · v' + esc(VERSI) + '</span></div>' +
        '</div></section>' +
        '<section class="kanan"><div class="masuk-hp-kepala" aria-hidden="true"><b>' + esc(c.appName || 'SIGMA') + '</b><span>Administrasi guru, cukup sekali input.</span></div><div class="kotak">' +
          '<div class="kotak-kepala"><div class="logo-kotak">' + logo + '</div><div><h2>' + (darurat ? 'Akses darurat' : 'Masuk ke ' + esc(c.appName || 'SIGMA')) + '</h2><p class="bantu">' + esc(c.sekolah || 'Sistem Informasi Guru dan Manajemen Administrasi') + '</p></div></div>' +
          (darurat ? '<div class="catatan warn">' + ik('peringatan') + '<span>Hanya untuk admin saat akun utama terkunci. Setiap pemakaian tercatat di log.</span></div>' :
            '<div id="gwrap" hidden><div id="gbtn"></div><div class="pemisah" style="margin-top:14px">atau masuk dengan email</div></div>') +
          '<form id="fmasuk" class="g" novalidate>' +
          (darurat ? f('Nama pengguna', '<div class="in-ikon">' + ik('siswa') + '<input class="in" name="username" autocomplete="username" required autocapitalize="none"></div>')
            : f('Email', '<div class="in-ikon">' + ik('siswa') + '<input class="in" name="email" type="email" autocomplete="username" required placeholder="nama@sekolah.sch.id" autocapitalize="none"></div>')) +
          f('Kata sandi', '<div class="in-ikon">' + ik('kunci') + '<input class="in" name="sandi" type="password" autocomplete="current-password" required style="padding-right:46px"><button type="button" class="btn hantu kecil ikon" id="lihat-sandi" aria-label="Tampilkan kata sandi">' + ik('lihat') + '</button></div>') +
          '<div id="pesan-masuk" role="alert"></div>' +
          '<button class="btn utama btn-masuk" type="submit"><span>Masuk</span>' + ik('kanan') + '</button></form>' +
          (darurat ? '<a href="#" id="ke-normal" class="bantu">← Kembali ke halaman masuk biasa</a>' : '<p class="bantu">Lupa kata sandi? Minta admin mengatur ulang dari menu Pengaturan → Pengguna.</p>') +
          '<div class="kotak-kaki">' + kreditRM() + '</div>' +
        '</div></section></div>';
      var fm = $('#fmasuk'), pesan = $('#pesan-masuk');
      if (isianLama) Object.keys(isianLama).forEach(function (k) { var el = $('[name="' + k + '"]', fm); if (el && isianLama[k]) el.value = isianLama[k]; });
      if (fokusLama) { var fe = $('[name="' + fokusLama + '"]', fm); if (fe) fe.focus(); }
      $('#lihat-sandi').onclick = function () { var i = $('input[name=sandi]', fm), lihat = i.type === 'password'; i.type = lihat ? 'text' : 'password'; this.setAttribute('aria-label', lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); };
      var kn = $('#ke-normal'); if (kn) kn.onclick = function (e) { e.preventDefault(); history.replaceState(null, '', location.pathname); Masuk.tampil(); };
      fm.addEventListener('submit', function (e) {
        e.preventDefault();
        var d = bacaForm(fm), btn = $('button[type=submit]', fm);
        pesan.innerHTML = '';
        if ((!darurat && !d.email) || (darurat && !d.username) || !d.sandi) { pesan.innerHTML = '<div class="catatan bad">' + ik('peringatan') + '<span>Isi ' + (darurat ? 'nama pengguna' : 'email') + ' dan kata sandi.</span></div>'; return; }
        sibuk(btn, darurat ? App.masuk('auth.darurat', { username: d.username, sandi: d.sandi }) : App.masuk('auth.login', { email: d.email, sandi: d.sandi }))
          .catch(function (er) { pesan.innerHTML = '<div class="catatan bad">' + ik('peringatan') + '<span>' + esc(er.message) + '</span></div>'; });
      });
      if (!darurat) this.siapkanGoogle(c.googleClientId);
      API.hangatkan('masuk');
      if (API.siap()) API.panggil('auth.config', {}, { diam: true }).then(function (k) {         // segarkan identitas & Client ID
        var lama = cfgLokal(); try { localStorage.setItem('sigma_cfg', JSON.stringify(k)); } catch (e) { }
        if (!S.boot && (lama.googleClientId !== k.googleClientId || lama.logo !== k.logo || lama.appName !== k.appName || lama.sekolah !== k.sekolah || lama.aksen !== k.aksen)) Masuk.tampil();
      }).catch(function (e) { if (e.code === 'BELUM_SETUP' || e.code === 'JARINGAN') pesan.innerHTML = '<div class="catatan warn">' + ik('wifi') + '<span>' + esc(e.message) + '</span></div>'; });
    },
    siapkanGoogle: function (cid) {
      if (!cid) return;
      var mulai = function () {
        try {
          google.accounts.id.initialize({ client_id: cid, callback: function (r) {
            var p = $('#pesan-masuk'); if (p) p.innerHTML = '<div class="catatan info">' + ik('jam') + '<span>Memverifikasi akun Google…</span></div>';
            App.masuk('auth.google', { credential: r.credential }).catch(function (er) { if (p) p.innerHTML = '<div class="catatan bad">' + ik('peringatan') + '<span>' + esc(er.message) + '</span></div>'; });
          }, ux_mode: 'popup' });
          var w = $('#gwrap'), b = $('#gbtn'); if (!w || !b) return;
          w.hidden = false;
          google.accounts.id.renderButton(b, { theme: Tema.gelap() ? 'filled_black' : 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: Math.min(400, b.offsetWidth || 360), locale: 'id' });
        } catch (e) { console.warn(e); }
      };
      if (W.google && google.accounts) return mulai();
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = mulai; document.head.appendChild(s);
    }
  };

  /* Ganti kata sandi — wajib saat masih memakai sandi sementara. */
  function gantiSandi(wajib) {
    var m = me(), perluLama = !wajib || m.darurat;
    Modal.buka({
      judul: wajib ? 'Buat kata sandi baru' : 'Ganti kata sandi', wajib: !!wajib, ukuran: 'sempit',
      sub: wajib ? 'Akun Anda masih memakai sandi sementara. Buat sandi pribadi sebelum melanjutkan.' : '',
      isi: '<form class="g" onsubmit="return false">' + (perluLama ? f('Kata sandi saat ini', '<input class="in" type="password" name="lama" autocomplete="current-password">') : '') +
        f('Kata sandi baru', '<input class="in" type="password" name="baru" autocomplete="new-password">', 'Minimal 8 karakter, memuat huruf dan angka.') +
        f('Ulangi kata sandi baru', '<input class="in" type="password" name="ulang" autocomplete="new-password">') + '</form>',
      tombol: (wajib ? [] : [{ label: 'Batal' }]).concat([{ label: 'Simpan kata sandi', kelas: 'utama', aksi: function (h) {
        var d = bacaForm(h.badan);
        if (d.baru !== d.ulang) { tandaiSalah(h.badan, { ulang: 'Kata sandi tidak sama.' }); return false; }
        return T('auth.gantiSandi', { lama: d.lama, baru: d.baru }, { sesudah: [['auth.boot', {}]] }).then(function () { Toast.tampil('Kata sandi berhasil diganti.'); if (S.boot) Router.muatUlang(); });
      } }])
    });
  }

  W.Masuk = Masuk; W.gantiSandi = gantiSandi;
})(window);
