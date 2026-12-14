/* SIGMA — Beranda: ringkasan, jadwal hari ini, pengingat, nilai, aktivitas, kapasitas. */
(function () {
  'use strict';
  /* Predikat: skala biru (tua → muda) dan merah untuk yang perlu bimbingan */
  var WARNA_NILAI = ['#1D3FE0', '#4F74FF', '#9DB2FF', '#E5484D'];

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


  /* ================= Komponen gaya v1.2 (mengikuti video referensi) ================= */
  function labelPeran(u) { return (u.peran || []).map(function (r) { return (R().pilihan.peran || {})[r] || r; }).join(' · '); }
  /* Kartu Guru digital: kartu gelap bergaya kartu pegawai, foto/inisial, data dari profil & penugasan */
  function kartuGuru() {
    var u = me(), p = R().pengaturan || {}, t = taDipilih();
    var mp = {}; (R().pengampu || []).forEach(function (x) { if (x.guruId === u.id && x.taId === S.ta) mp[x.mapelId] = 1; });
    var mapelN = Object.keys(mp).map(namaMapel), wali = kelasWaliSaya(S.ta).map(function (k) { return k.nama; });
    var logo = p.logo ? '<img src="' + esc(p.logo) + '" alt="">' : ik('topi');
    var bidang = [['NIP', u.nip || '–', 1], ['Tahun ajaran', (t ? t.nama : '–') + ' · ' + (S.sem === '2' ? 'Genap' : 'Ganjil')],
      ['Mata pelajaran', mapelN.length ? mapelN.slice(0, 2).join(', ') + (mapelN.length > 2 ? ' +' + (mapelN.length - 2) : '') : '–'], ['Wali kelas', wali.length ? wali.join(', ') : '–']];
    return '<div class="kartu-guru" aria-label="Kartu guru digital">' +
      '<div class="kg-atas"><span class="kg-logo">' + logo + '</span><span class="kg-sek"><b>' + esc(p.sekolah || 'Nama Sekolah') + '</b><small>' + esc(p.appName || 'SIGMA') + '</small></span><span class="kg-label">Kartu Guru</span></div>' +
      '<div class="kg-isi"><a class="kg-foto" href="#/pengaturan/akun" title="' + (u.foto ? 'Ganti foto' : 'Tambah foto') + '">' + avatar(u) + (u.foto ? '' : '<span class="kg-kamera">' + ik('unggah', 'sm') + '</span>') + '</a>' +
        '<div class="kg-data"><b class="kg-nama">' + esc(u.nama || '') + '</b><small class="kg-peran">' + esc(labelPeran(u)) + '</small>' +
        '<dl>' + bidang.map(function (b) { return '<div><dt>' + b[0] + '</dt><dd' + (b[2] ? ' class="mono"' : '') + '>' + esc(b[1]) + '</dd></div>'; }).join('') + '</dl></div></div>' +
      '<div class="kg-bawah"><span>' + esc([p.alamat, p.kota].filter(Boolean).join(', ') || 'Sistem Informasi Guru dan Manajemen Administrasi') + '</span><span class="kg-qr">' + ik('perisai', 'sm') + '</span></div></div>';
  }
  /* Ringkasan hari ini: dipakai pada tab "Hari ini" di samping Kartu Guru */
  function kartuHariIni(d) {
    var j = d.jadwal || [], abs = j.filter(function (x) { return x.absensiId; }).length, jur = j.filter(function (x) { return x.jurnalId; }).length;
    var baris = [['kalender', 'Jadwal mengajar', j.length + ' sesi'], ['absensi', 'Absensi terisi', j.length ? abs + ' dari ' + j.length : '–'], ['jurnal', 'Jurnal ditulis', j.length ? jur + ' dari ' + j.length : '–'], ['lonceng', 'Perlu tindak lanjut', (d.pengingat || []).length + ' hal']];
    return '<div class="kartu-guru hari"><div class="kg-atas"><span class="kg-sek"><b>Hari ini</b><small>' + esc(fmtTgl(d.tanggal, true)) + '</small></span><span class="kg-label">Ringkasan</span></div>' +
      '<div class="kh-baris">' + baris.map(function (b) { return '<div><span>' + ik(b[0], 'sm') + '</span><small>' + b[1] + '</small><b>' + esc(b[2]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="kg-bawah"><a class="btn kecil kh-btn" href="#/absensi">' + ik('absensi', 'sm') + 'Mulai absensi</a><a class="btn kecil kh-btn hantu" href="#/jurnal?baru=1">' + ik('jurnal', 'sm') + 'Tulis jurnal</a></div></div>';
  }
  function panelKartu(d, st) {
    var tab = st.kartu === 'hari' ? 'hari' : 'kartu';
    return '<div class="panel-kartu"><div class="pk-kepala">' + pil('kartu-ber', [['kartu', 'Kartu Guru'], ['hari', 'Hari ini']], tab) +
      '<span class="pil-tgl">' + ik('kalender', 'sm') + '<span>' + esc(fmtTgl(d.tanggal).replace(/ \d{4}$/, '')) + '<small>Hari ini</small></span></span></div>' +
      (tab === 'hari' ? kartuHariIni(d) : kartuGuru()) + '</div>';
  }
  /* "Semua Menu": deretan ikon yang bisa digeser, dengan tombol panah */
  function semuaMenu() {
    var m = Shell.menuTerlihat().filter(function (x) { return x.id !== 'beranda'; });
    return '<div class="kartu semua-menu"><div class="kartu-h"><h2>' + ik('menu', 'sm') + ' Semua Menu</h2><span class="sm-panah"><button type="button" class="btn-bulat" data-geser="-1" aria-label="Geser kiri">' + ik('kiri', 'sm') + '</button><button type="button" class="btn-bulat" data-geser="1" aria-label="Geser kanan">' + ik('kanan', 'sm') + '</button></span></div>' +
      '<div class="sm-trek" id="sm-trek">' + m.map(function (x) { return '<a href="#/' + x.id + '"><span class="sm-ik">' + ik(x.ikon) + '</span><span>' + esc(x.label.replace('Tahun Ajaran & ', '').replace(' Mengajar', '').replace(' Dokumen', '')) + '</span></a>'; }).join('') + '</div></div>';
  }
  /* Banner geser dari data nyata (tanpa konten karangan) */
  function banner(d) {
    var p = R().pengaturan || {}, t = taDipilih(), slide = [];
    slide.push({ k: 'sambut', judul: 'Selamat datang di ' + (p.appName || 'SIGMA'), isi: (p.sekolah || 'Sekolah Anda') + ' · TA ' + (t ? t.nama : '–') + ' semester ' + (S.sem === '2' ? 'genap' : 'ganjil'), btn: ['#/generator', 'Buat dokumen'] });
    if ((d.pengingat || []).length) slide.push({ k: 'ingat', judul: d.pengingat.length + ' hal perlu tindak lanjut', isi: d.pengingat[0].judul, btn: ['', 'Lihat pengingat'], ingat: 1 });
    if (d.kelengkapan && d.kelengkapan.total) { var pk = Math.round(d.kelengkapan.ada / d.kelengkapan.total * 100); slide.push({ k: 'perangkat', judul: pk + '% perangkat ajar wajib lengkap', isi: d.kelengkapan.ada + ' dari ' + d.kelengkapan.total + ' dokumen (CP, TP, ATP, Modul Ajar, KKTP, PROTA, PROMES)', btn: ['#/perangkat', 'Lengkapi'] }); }
    return '<div class="banner"><div class="bn-trek" id="bn-trek">' + slide.map(function (x, i) {
      return '<div class="bn-slide bn-' + x.k + '"><div class="bn-teks"><b>' + esc(x.judul) + '</b><small>' + esc(x.isi) + '</small>' +
        (x.ingat ? '<button type="button" class="btn kecil bn-btn" data-pengingat="0">' + esc(x.btn[1]) + '</button>' : '<a class="btn kecil bn-btn" href="' + x.btn[0] + '">' + esc(x.btn[1]) + '</a>') + '</div>' + ilustrasi(x.k) + '</div>';
    }).join('') + '</div>' + (slide.length > 1 ? '<div class="bn-titik">' + slide.map(function (x, i) { return '<button type="button" data-bn="' + i + '" aria-label="Banner ' + (i + 1) + '"' + (i ? '' : ' class="on"') + '></button>'; }).join('') + '</div>' : '') + '</div>';
  }
  /* Ilustrasi banner: gambar SVG sederhana bertema sekolah (topi wisuda, buku, papan centang) */
  function ilustrasi(k) {
    var g = {
      sambut: '<path d="M20 52 60 32l40 20-40 20z" fill="#fff"/><path d="M36 58v16l24 10 24-10V58L60 70z" fill="#9FC0FF"/><path d="M96 54v22" stroke="#FFD24A" stroke-width="4" stroke-linecap="round"/><circle cx="96" cy="78" r="4" fill="#FFD24A"/>',
      ingat: '<rect x="30" y="24" width="60" height="72" rx="10" fill="#fff"/><path d="M42 46h36M42 60h36M42 74h22" stroke="#9FC0FF" stroke-width="5" stroke-linecap="round"/><circle cx="88" cy="30" r="12" fill="#FFD24A"/><path d="M88 24v7M88 35v1" stroke="#1D3FE0" stroke-width="3" stroke-linecap="round"/>',
      perangkat: '<path d="M24 34h30a8 8 0 0 1 8 8v52a6 6 0 0 0-6-6H24z" fill="#fff"/><path d="M100 34H70a8 8 0 0 0-8 8v52a6 6 0 0 1 6-6h32z" fill="#DCE6FF"/><path d="M74 60l7 7 13-14" stroke="#1D3FE0" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    };
    return '<svg class="bn-gbr" viewBox="0 0 120 120" aria-hidden="true">' + (g[k] || g.sambut) + '</svg>';
  }
  /* Kehadiran: cincin besar + per kelas + tren mingguan kecil (seperti "Kehadiran Desember" di video) */
  function kartuKehadiran(d, lap) {
    var r = ringkasLap(lap), pk = ((lap && lap.perKelas) || []).filter(function (k) { return k.hadir !== null && k.hadir !== undefined; }).slice(0, 4);
    var tren = (d.tren || []).slice(-6), maks = 100;
    return '<div class="kartu"><div class="kartu-h"><div><h2>' + ik('absensi', 'sm') + ' Kehadiran semester ini</h2><p>' + (r.pertemuan ? r.pertemuan + ' pertemuan tercatat' : 'Belum ada absensi') + '</p></div><a class="btn hantu kecil" href="#/absensi">Rekap</a></div>' +
      '<div class="kh-utama">' + cincin(r.hadir, { ukuran: 92, tebal: 9, besar: true, label: 'Kehadiran', sub: 'hadir' }) +
        '<div class="kh-kelas">' + (pk.length ? pk.map(function (k) { return '<a href="#/absensi" class="kh-k">' + cincin(k.hadir, { ukuran: 40, tebal: 5, label: namaKelas(k.kelasId) }) + '<span><b>' + esc(namaKelas(k.kelasId)) + '</b><small>' + k.pertemuan + ' pertemuan · ' + k.siswa + ' siswa</small></span>' + ik('kanan', 'sm') + '</a>'; }).join('') : '<p class="bantu">Persentase per kelas muncul setelah absensi diisi.</p>') + '</div></div>' +
      (tren.length > 1 ? '<div class="tren-mini"><small>Tren ' + tren.length + ' minggu terakhir</small><div class="tm-bar">' + tren.map(function (t, i) {
        return '<span title="' + esc(fmtTgl(t.minggu) + ': ' + t.persen + '%') + '"><i style="height:' + Math.max(6, t.persen / maks * 100) + '%"' + (i === tren.length - 1 ? ' class="on"' : '') + '></i><em>' + esc(fmtTgl(t.minggu).replace(/ \d{4}$/, '').replace(/^(\d+) (\w{3}).*/, '$1 $2')) + '</em></span>';
      }).join('') + '</div></div>' : '') + '</div>';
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
    return '<div class="g g4 kpi-hp kpi-biru">' +
      kpi('Total siswa', angka(k.siswa, 0), 'siswa', k.kelas + ' kelas · ' + k.mapel + ' mapel', true) +
      kpi('Rata-rata nilai', d.nilai.rata === null ? '–' : angka(d.nilai.rata), 'nilai', d.nilai.siswaDinilai ? d.nilai.siswaDinilai + ' siswa dinilai' : 'Belum ada nilai', true) +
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
        ctx.el.innerHTML = '<div class="kepala beranda-kepala"><div class="t"><h1>Beranda</h1><p>' + sapa() + ', <b>' + esc(u.nama) + '</b></p></div><div class="aksi"><a class="btn" href="#/generator">' + ik('unduh') + 'Ekspor dokumen</a></div></div>' +
          (u.darurat ? '<div class="catatan bad">' + ik('peringatan') + '<span>Anda masuk dengan <b>akses darurat</b>. Gunakan hanya untuk memulihkan akun admin, lalu keluar.</span></div>' : '') +
          kartuLangkah(d.langkah) +
          '<div class="g beranda-atas">' + panelKartu(d, ctx.st) + '<div class="g ba-kanan">' + semuaMenu() + banner(d) + '</div></div>' +
          kpiBaris(d, lap) +
          '<div class="g g-5-7">' + kartuKehadiran(d, lap) + jadwalHariIni(d) + '</div>' +
          '<div class="g g3">' + ringkasNilai(d) + rataMapel(lap) + siswaTeratas(lap) + '</div>' +
          baris(rk ? [rk, pengingat(d)] : [pengingat(d), aktivitas(d)]) + baris(rk ? [aktivitas(d), kartuKap] : [kartuKap]);
        ctx.on('click', '[data-pil="kartu-ber"] [data-v]', function (e, b) { ctx.st.kartu = b.getAttribute('data-v'); Router.tampilkan(true); });
        ctx.on('click', '[data-geser]', function (e, b) { var tr = $('#sm-trek', ctx.el); if (tr) tr.scrollBy({ left: +b.getAttribute('data-geser') * Math.max(200, tr.clientWidth * .7), behavior: 'smooth' }); });
        var bt = $('#bn-trek', ctx.el);
        if (bt) {
          bt.addEventListener('scroll', function () { var i = Math.round(bt.scrollLeft / Math.max(1, bt.clientWidth)); $$('.bn-titik button', ctx.el).forEach(function (x, n) { x.classList.toggle('on', n === i); }); }, { passive: true });
          ctx.on('click', '[data-bn]', function (e, b) { bt.scrollTo({ left: +b.getAttribute('data-bn') * bt.clientWidth, behavior: 'smooth' }); });
        }
        ctx.on('click', '[data-pengingat]', function (e, b) { Beranda.bukaPengingat(d.pengingat[+b.getAttribute('data-pengingat')]); });
        ctx.on('click', '[data-tutup-langkah]', function () { localStorage.setItem('sigma_langkah_tutup', '1'); Router.muatUlang(); });
      });
    }
  });
})();
