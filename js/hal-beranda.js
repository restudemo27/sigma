/* SIGMA — Beranda: ringkasan, jadwal hari ini, pengingat, nilai, aktivitas, kapasitas. */
(function () {
  'use strict';
  /* Predikat: hijau = sangat baik, biru = baik, oranye = cukup, merah = perlu bimbingan */
  var WARNA_NILAI = ['#16A34A', '#2563EB', '#EA580C', '#DC2626'];

  function muat() {
    var p = App.dashPayload();                                   // {} untuk TA & semester aktif (kunci cache sama dengan saat login)
    var d = [['dash.data', p], ['laporan.data', p]];
    if (adm()) d.push(['sistem.kapasitas', {}]);
    return d;
  }

  function kartuLangkah(l) {
    if (!l || localStorage.getItem('sigma_langkah_tutup') === '1') return '';
    var daftar = [
      [l.identitas, 'Lengkapi identitas sekolah', 'Nama sekolah, alamat, kepala sekolah, logo', '#/pengaturan/identitas'],
      [l.ta, 'Tahun ajaran aktif', 'Tahun ajaran & semester berjalan', '#/jadwal'],
      [l.kelas > 0, 'Buat kelas', l.kelas ? l.kelas + ' kelas' : 'Rombongan belajar tahun ini', '#/kelas'],
      [l.siswa > 0, 'Masukkan data siswa', l.siswa ? l.siswa + ' siswa' : 'Tambah satu per satu atau impor Excel', '#/siswa'],
      [l.pengampu > 0 || l.jadwal > 0, 'Atur penugasan & jadwal mengajar', 'Siapa mengajar apa, kapan', '#/jadwal'],
      [l.googleLogin, 'Aktifkan login Google (opsional)', 'Masuk tanpa mengetik sandi', '#/pengaturan/keamanan']
    ];
    var selesai = daftar.filter(function (x) { return x[0]; }).length;
    if (selesai === daftar.length) return '';
    return '<div class="kartu"><div class="kartu-h"><div><h2>Mulai menggunakan SIGMA</h2><p>' + selesai + ' dari ' + daftar.length + ' langkah selesai. Data yang diisi sekali akan dipakai di semua menu.</p></div>' +
      '<button class="btn hantu kecil" data-tutup-langkah>Sembunyikan</button></div>' + progres(selesai / daftar.length * 100, 'ok') +
      '<div class="langkah" style="margin-top:14px">' + daftar.map(function (x) {
        return '<a href="' + x[3] + '" class="' + (x[0] ? 'selesai' : '') + '"><span class="ck">' + (x[0] ? ik('centang', 'sm') : '') + '</span><span style="flex:1"><b>' + esc(x[1]) + '</b><br><small class="bantu">' + esc(x[2]) + '</small></span>' + ik('kanan', 'sm') + '</a>';
      }).join('') + '</div></div>';
  }

  function aksiCepat() {
    var a = [];
    if (adm() || punya('wali')) a.push(['#/siswa?baru=1', 'tambahSiswa', 'Tambah Siswa']);
    if (adm() || punya('guru') || punya('wali')) a.push(['#/absensi', 'absensi', 'Isi Absensi']);
    if (adm() || punya('guru')) a.push(['#/jurnal?baru=1', 'buatJurnal', 'Buat Jurnal'], ['#/nilai', 'nilai', 'Input Nilai'], ['#/perangkat?baru=1', 'unggah', 'Unggah Perangkat']);
    a.push(['#/generator', 'laporan', 'Buat Laporan']);
    var warna = [['--k1a', '--k1b'], ['--k2a', '--k2b'], ['--k3a', '--k3b'], ['--k4a', '--k4b'], ['--k5a', '--k5b'], ['--pil-a', '--pil-b']];
    return '<div class="kartu"><div class="kartu-h"><h2>Aksi Cepat</h2><small>Pintasan administrasi</small></div><div class="aksi-cepat">' +
      a.map(function (x, i) { var w = warna[i % warna.length]; return '<a href="' + x[0] + '" style="--ca:var(' + w[0] + ');--cb:var(' + w[1] + ')"><span class="ik-w">' + ik(x[1]) + '</span><span>' + x[2] + '</span></a>'; }).join('') + '</div></div>';
  }

  function jadwalHariIni(d) {
    var semua = adm() || lihatSemua();
    var isi = d.jadwal.length ? '<div class="tbl-wrap rapat"><table class="tbl tbl-kartu"><thead><tr><th>Waktu</th><th>Kelas</th><th>Mata Pelajaran</th>' + (semua ? '<th>Guru</th>' : '') + '<th>Absensi</th><th>Jurnal</th><th></th></tr></thead><tbody>' +
      d.jadwal.map(function (j) {
        var milik = j.guruId === me().id || adm();
        return '<tr><td class="mono utama-hp">' + esc(j.mulai) + ' – ' + esc(j.selesai) + '</td><td data-l="Kelas"><b>' + esc(namaKelas(j.kelasId)) + '</b></td><td data-l="Mapel">' + esc(namaMapel(j.mapelId)) + '</td>' +
          (semua ? '<td data-l="Guru">' + esc(namaGuru(j.guruId)) + '</td>' : '') +
          '<td data-l="Absensi">' + (j.absensiId ? chip('Terisi', 'ok') : chip('Belum', 'warn')) + '</td><td data-l="Jurnal">' + (j.jurnalId ? chip('Terisi', 'ok') : chip('Belum', 'warn')) + '</td>' +
          '<td class="aksi-sel">' + (milik ? '<a class="btn kecil" href="#/absensi?kelas=' + j.kelasId + '&mapel=' + j.mapelId + '&jadwal=' + j.id + '">' + ik('absensi') + '</a> <a class="btn kecil" href="#/jurnal?baru=1&jadwal=' + j.id + '">' + ik('jurnal') + '</a>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      : kosong('kalender', 'Tidak ada jadwal mengajar hari ini', R().kelas.length ? 'Jadwal diatur di menu Tahun Ajaran & Jadwal.' : 'Buat kelas dan jadwal terlebih dulu.', adm() ? '<a class="btn kecil" href="#/jadwal">' + ik('tambah') + 'Atur jadwal</a>' : '');
    return '<div class="kartu"><div class="kartu-h"><div><h2>Jadwal Mengajar Hari Ini</h2><p>' + esc(fmtTgl(d.tanggal, true)) + ' · Pemantauan absensi & jurnal</p></div><a href="#/jadwal" class="btn hantu kecil">Lihat semua</a></div>' + isi + '</div>';
  }

  function pengingat(d) {
    var p = d.pengingat || [];
    return '<div class="kartu"><div class="kartu-h"><h2>Pengingat Administrasi</h2>' + (p.length ? chip(p.length + ' perlu tindak lanjut', 'warn', true) : chip('Semua beres', 'ok', true)) + '</div>' +
      (p.length ? '<div class="daftar">' + p.map(function (x, i) {
        var ikon = x.jenis === 'absensi' ? 'absensi' : x.jenis.indexOf('jurnal') === 0 ? 'jurnal' : x.jenis === 'perangkat' ? 'perangkat' : x.jenis === 'sandi' ? 'kunci' : 'peringatan';
        var label = x.jenis === 'absensi' ? 'Isi' : x.jenis.indexOf('jurnal') === 0 ? 'Tulis' : x.jenis === 'sandi' ? 'Ganti' : 'Buka';
        var detail = x.kelasId ? namaKelas(x.kelasId) + ' · ' + namaMapel(x.mapelId) + ' — ' + x.detail : x.detail;
        return '<div class="item ' + (x.tingkat || 'info') + '"><div class="ikon-kotak">' + ik(ikon) + '</div><div class="isi-item"><b>' + esc(x.judul) + '</b><small>' + esc(detail) + '</small></div><button class="btn hantu kecil" data-pengingat="' + i + '">' + label + '</button></div>';
      }).join('') + '</div>' : kosong('centang2', 'Tidak ada yang tertunda', 'Absensi dan jurnal hari ini sudah lengkap.')) + '</div>';
  }

  function ringkasNilai(d) {
    var dist = d.nilai.distribusi, seg = [['Sangat Baik (86–100)', dist['Sangat Baik']], ['Baik (75–85)', dist.Baik], ['Cukup (65–74)', dist.Cukup], ['Perlu Bimbingan (<65)', dist['Perlu Bimbingan']]]
      .map(function (s, i) { return { label: s[0], nilai: s[1], warna: WARNA_NILAI[i] }; });
    return '<div class="kartu"><div class="kartu-h"><div><h2>Ringkasan Nilai</h2><p>Predikat rata-rata siswa semester ' + (d.semester === '2' ? 'genap' : 'ganjil') + '</p></div></div>' +
      (d.nilai.siswaDinilai ? Grafik.donat(seg, { angka: d.nilai.siswaDinilai, label: 'Siswa dinilai' }) : kosong('nilai', 'Belum ada nilai', 'Input nilai di menu Nilai.')) + '</div>';
  }

  /* ---- Angka gabungan dari laporan.data (sudah ada di backend, tidak perlu deploy ulang) ---- */
  function ringkasLap(lap) {
    var r = { hadir: null, pertemuan: 0, tuntasP: null, tuntas: 0, dinilai: 0 };
    if (!lap) return r;
    var jh = 0, jp = 0;
    (lap.perKelas || []).forEach(function (k) { if (k.hadir !== null && k.hadir !== undefined && k.pertemuan) { jh += k.hadir * k.pertemuan; jp += k.pertemuan; } });
    if (jp) { r.hadir = Math.round(jh / jp * 10) / 10; r.pertemuan = jp; }
    var t = lap.ketuntasan || { tuntas: 0, belum: 0 }; r.tuntas = t.tuntas; r.dinilai = t.tuntas + t.belum;
    if (r.dinilai) r.tuntasP = Math.round(t.tuntas / r.dinilai * 100);
    return r;
  }
  function kpiBaris(d, lap) {
    var k = d.kpi, r = ringkasLap(lap);
    return '<div class="g g5 kpi-hp kpi-warna">' +
      kpi('Total Siswa', angka(k.siswa, 0), 'siswa', k.kelas + ' kelas · ' + k.mapel + ' mapel', true) +
      kpi('Kehadiran', r.hadir === null ? '–' : angka(r.hadir) + '%', 'absensi', r.pertemuan ? r.pertemuan + ' pertemuan tercatat' : 'Belum ada absensi', true) +
      kpi('Rata-rata Nilai', d.nilai.rata === null ? '–' : angka(d.nilai.rata), 'nilai', d.nilai.siswaDinilai ? d.nilai.siswaDinilai + ' siswa dinilai' : 'Belum ada nilai', true) +
      kpi('Ketuntasan', r.tuntasP === null ? '–' : r.tuntasP + '%', 'piala', r.dinilai ? r.tuntas + ' dari ' + r.dinilai + ' siswa ≥ KKTP' : 'Menunggu nilai masuk', true) +
      kpi('Dokumen', angka(k.dokumen, 0), 'arsip', k.jurnalMinggu ? k.jurnalMinggu + ' jurnal minggu ini' : 'Perangkat ajar & arsip', true) + '</div>';
  }
  function rataMapel(lap) {
    var data = ((lap && lap.perMapel) || []).filter(function (m) { return m.rata !== null; }).sort(function (a, b) { return b.rata - a.rata; }).slice(0, 7)
      .map(function (m) { var mp = mapel(m.mapelId) || {}; return { label: mp.kode || mp.nama || '?', nilai: m.rata, tip: (mp.nama || '?') + ': ' + angka(m.rata) + ' (' + m.n + ' nilai)' }; });
    return '<div class="kartu"><div class="kartu-h"><div><h2>Rata-rata per Mapel</h2><p>Semua penilaian semester ini</p></div></div>' +
      (data.length ? Grafik.batang(data, { maks: 100, warnaWarni: true, lebar: 380, tinggi: 250 }) : kosong('laporan', 'Belum ada nilai', 'Grafik muncul setelah nilai diinput.')) + '</div>';
  }
  function siswaTeratas(lap) {
    var top = ((lap && lap.tabel) || []).filter(function (t) { return t.rata !== null; }).sort(function (a, b) { return b.rata - a.rata; }).slice(0, 5);
    return '<div class="kartu"><div class="kartu-h"><div><h2>' + ik('piala', 'sm') + ' Siswa Teratas</h2><p>Rata-rata nilai tertinggi</p></div>' + (lihatSemua() || punya('wali') ? '<a class="btn hantu kecil" href="#/laporan">Semua</a>' : '') + '</div>' +
      (top.length ? '<div class="teratas">' + top.map(function (t, i) {
        return '<div class="t"><span class="no">' + (i + 1) + '</span><span style="min-width:0"><b>' + esc(t.nama) + '</b><small>' + esc(namaKelas(t.kelasId)) + (t.hadir !== null ? ' · hadir ' + t.hadir + '%' : '') + '</small></span><span class="v">' + angka(t.rata) + '</span></div>';
      }).join('') + '</div>' : kosong('piala', 'Belum ada peringkat', 'Muncul setelah nilai diinput.')) + '</div>';
  }
  function miniBar(v, jenis) {
    if (v === null || v === undefined) return '<span class="bantu">–</span>';
    return '<div class="mini-bar ' + (jenis || '') + '"><span class="trek"><i style="width:' + Math.max(0, Math.min(100, v)) + '%"></i></span><b>' + angka(v) + '%</b></div>';
  }
  function ringkasKelas(lap) {
    var pk = (lap && lap.perKelas) || [];
    if (!pk.length) return '';
    var kktp = +R().pengaturan.kktpBawaan || 75;
    return '<div class="kartu"><div class="kartu-h"><div><h2>Ringkasan per Kelas</h2><p>Nilai, ketuntasan, dan kehadiran semester ini</p></div>' + (lihatSemua() ? '<a class="btn hantu kecil" href="#/laporan">Analitik lengkap</a>' : '') + '</div>' +
      '<div class="tbl-wrap rapat"><table class="tbl tbl-kartu"><thead><tr><th>Kelas</th><th class="c">Siswa</th><th class="c">Rata-rata</th><th>Ketuntasan</th><th>Kehadiran</th><th>Wali kelas</th></tr></thead><tbody>' +
      pk.map(function (k) {
        var kl = kelas(k.kelasId) || {};
        return '<tr><td class="utama-hp"><b>' + esc(kl.nama || '?') + '</b></td><td class="c mono" data-l="Siswa">' + k.siswa + '</td>' +
          '<td class="c" data-l="Rata-rata">' + (k.rata === null ? '<span class="bantu">–</span>' : '<b class="mono' + (k.rata < kktp ? ' nilai-rendah' : '') + '">' + angka(k.rata) + '</b>') + '</td>' +
          '<td data-l="Tuntas">' + miniBar(k.tuntas, k.tuntas !== null && k.tuntas < 60 ? 'oranye' : '') + '</td>' +
          '<td data-l="Hadir">' + miniBar(k.hadir, k.hadir !== null && k.hadir < 75 ? 'merah' : k.hadir !== null && k.hadir < 90 ? 'oranye' : 'hijau') + '</td>' +
          '<td data-l="Wali">' + (kl.waliId ? esc(namaGuru(kl.waliId)) : '<span class="bantu">Belum ada</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  var LABEL_AKSI = { 'siswa.simpan': 'menyimpan data siswa', 'siswa.impor': 'mengimpor siswa', 'siswa.hapus': 'menghapus siswa', 'absensi.simpan': 'mengisi absensi', 'jurnal.simpan': 'mengisi jurnal', 'nilai.simpan': 'menginput nilai',
    'perangkat.simpan': 'menyimpan perangkat ajar', 'berkas.unggah': 'mengunggah berkas', 'kelas.simpan': 'menyimpan kelas', 'jadwal.simpan': 'mengatur jadwal', 'catatan.simpan': 'menulis catatan siswa', 'sistem.backup': 'membuat backup',
    'pengguna.simpan': 'mengelola pengguna', 'sistem.pengaturan': 'mengubah pengaturan', 'mapel.simpan': 'menyimpan mapel', 'pengampu.simpan': 'mengatur penugasan', 'auth.gantiSandi': 'mengganti kata sandi', 'migrasi.jalankan': 'mengimpor data' };
  function aktivitas(d) {
    return '<div class="kartu"><div class="kartu-h"><h2>Aktivitas Terbaru</h2>' + (adm() ? '<a href="#/pengaturan/log" class="btn hantu kecil">Log</a>' : '') + '</div>' +
      (d.aktivitas.length ? '<div class="aktivitas">' + d.aktivitas.map(function (a) {
        return '<div class="a"><i></i><div><b>' + esc(a.nama) + '</b> ' + esc(LABEL_AKSI[a.aksi] || a.aksi) + (a.entitas ? ' — ' + esc(a.entitas) : '') + '<small>' + esc(fmtWaktu(a.waktu)) + '</small></div></div>';
      }).join('') + '</div>' : kosong('riwayat', 'Belum ada aktivitas')) + '</div>';
  }

  function kartuKapasitas(k) {
    if (!k) return '';
    var st = k.status, jenis = st === 'kritis' ? 'bad' : st === 'peringatan' ? 'warn' : '';
    return '<div class="kartu"><div class="kartu-h"><div><h2>Kapasitas Penyimpanan</h2><p>Database & berkas di Google Drive</p></div>' + (st !== 'aman' ? chip(st === 'kritis' ? 'Kritis' : 'Peringatan', jenis === 'bad' ? 'bad' : 'warn', true) : '') + '</div>' +
      '<div class="g" style="gap:14px"><div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>Database (sel spreadsheet)</span><b class="mono">' + angka(k.database.persen) + '%</b></div>' + progres(k.database.persen, k.database.persen >= k.ambang.kritis ? 'bad' : k.database.persen >= k.ambang.peringatan ? 'warn' : '', [{ p: k.ambang.peringatan }, { p: k.ambang.kritis, k: 1 }]) + '</div>' +
      '<div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>Google Drive (akun)</span><b class="mono">' + ukuran(k.drive.terpakai) + ' / ' + (k.drive.batas ? ukuran(k.drive.batas) : '∞') + '</b></div>' + progres(k.drive.persen, k.drive.persen >= k.ambang.kritis ? 'bad' : k.drive.persen >= k.ambang.peringatan ? 'warn' : '', [{ p: k.ambang.peringatan }, { p: k.ambang.kritis, k: 1 }]) + '</div>' +
      '<div class="bantu">' + k.berkas.jumlah + ' berkas aplikasi · ' + ukuran(k.berkas.ukuran) + '</div>' +
      '<a class="btn" href="#/pengaturan/kapasitas">Kelola penyimpanan</a></div></div>';
  }
  function kartuKelengkapan(d) {
    var k = d.kelengkapan;
    if (!k || !k.total) return '<div class="kartu"><div class="kartu-h"><h2>Kelengkapan Perangkat Ajar</h2></div>' + kosong('perangkat', 'Belum ada mapel diampu', 'Penugasan mengajar diatur admin.') + '</div>';
    return '<div class="kartu"><div class="kartu-h"><div><h2>Kelengkapan Perangkat Ajar</h2><p>' + k.ada + ' dari ' + k.total + ' dokumen wajib</p></div>' + chip(k.persen + '%', k.persen >= 100 ? 'ok' : k.persen >= 50 ? 'info' : 'warn') + '</div>' + progres(k.persen, k.persen >= 100 ? 'ok' : '') +
      '<div class="daftar" style="margin-top:14px">' + k.perMapel.slice(0, 4).map(function (m) {
        return '<div><b style="font-size:13px">' + esc(namaMapel(m.mapelId)) + '</b><div class="chips" style="margin-top:6px">' + k.wajib.map(function (j) { return chip(j, m.ada.indexOf(j) > -1 ? 'ok' : '', false); }).join('') + '</div></div>';
      }).join('') + '</div><a class="btn" style="margin-top:14px;width:100%" href="#/perangkat">Buka perangkat ajar</a></div>';
  }

  Router.daftar('beranda', {
    judul: 'Beranda', muat: muat,
    render: function (ctx) {
      var tugas = muat().map(function (x) { return Q(x[0], x[1]).catch(function (e) { return x[0] === 'dash.data' ? Promise.reject(e) : null; }); });
      return Promise.all(tugas).then(function (h) {
        if (ctx.basi()) return;
        var d = h[0], lap = h[1] || null, kap = h[2] || null, u = me();
        Shell.aturPengingat(d.pengingat || []);
        Shell.aturBadge({ absensi: (d.pengingat || []).filter(function (p) { return p.jenis === 'absensi'; }).length, jurnal: (d.pengingat || []).filter(function (p) { return p.jenis === 'jurnal'; }).length });
        if (d.kosong) { ctx.el.innerHTML = kepala('Beranda', sapa() + ', ' + esc(u.nama)) + kartuLangkah(d.langkah); return; }
        var rk = ringkasKelas(lap), kartuKap = kap ? kartuKapasitas(kap) : kartuKelengkapan(d);
        var baris = function (isi) { isi = isi.filter(Boolean); return !isi.length ? '' : '<div class="g' + (isi.length === 2 ? ' g-7-5' : '') + '">' + isi.join('') + '</div>'; };
        var tren = d.tren && d.tren.length > 1 ? '<div class="kartu"><div class="kartu-h"><div><h2>Tren Kehadiran</h2><p>Persentase hadir per minggu (8 minggu terakhir)</p></div></div>' +
          Grafik.garis(d.tren.map(function (t) { return { label: fmtTgl(t.minggu).replace(/ \d{4}$/, ''), nilai: t.persen }; }), { satuan: '%', maks: 100, lebar: 760, tinggi: 240 }) + '</div>' : '';
        ctx.el.innerHTML = kepala('Beranda', sapa() + ', <b>' + esc(u.nama) + '</b> · ' + esc(fmtTgl(d.tanggal, true)), '<a class="btn" href="#/generator">' + ik('unduh') + 'Ekspor dokumen</a>') +
          (u.darurat ? '<div class="catatan bad">' + ik('peringatan') + '<span>Anda masuk dengan <b>akses darurat</b>. Gunakan hanya untuk memulihkan akun admin, lalu keluar.</span></div>' : '') +
          kartuLangkah(d.langkah) +
          kpiBaris(d, lap) +
          '<div class="g g3">' + ringkasNilai(d) + rataMapel(lap) + siswaTeratas(lap) + '</div>' +
          '<div class="g g-7-5">' + jadwalHariIni(d) + pengingat(d) + '</div>' +
          aksiCepat() + baris(rk ? [rk, aktivitas(d)] : [aktivitas(d), kartuKap]) + baris(rk ? [tren, kartuKap] : [tren]);
        ctx.on('click', '[data-pengingat]', function (e, b) { Beranda.bukaPengingat(d.pengingat[+b.getAttribute('data-pengingat')]); });
        ctx.on('click', '[data-tutup-langkah]', function () { localStorage.setItem('sigma_langkah_tutup', '1'); Router.muatUlang(); });
      });
    }
  });
})();
