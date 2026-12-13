/* SIGMA — Wali Kelas, Laporan & Analitik, dan Generator Dokumen (PDF · Word · Excel dari template). */
(function () {
  'use strict';
  var semLabel = function (s) { return (s || S.sem) === '2' ? 'Genap' : 'Ganjil'; };
  var namaTA = function () { return (taDipilih() || {}).nama || ''; };
  var predikat = function (v) { return v === null || v === undefined || v === '' ? '' : v >= 86 ? 'Sangat Baik' : v >= 75 ? 'Baik' : v >= 65 ? 'Cukup' : 'Perlu Bimbingan'; };
  var ttdKepsek = function () { return { jabatan: 'Kepala Sekolah', nama: R().pengaturan.kepsek, nip: R().pengaturan.nipKepsek }; };
  var ttdSaya = function (jab) { return { jabatan: jab || 'Guru Mata Pelajaran', nama: me().nama, nip: me().nip }; };
  var ttdWali = function (kelasId) { var k = kelas(kelasId) || {}, g = guru(k.waliId) || {}; return { jabatan: 'Wali Kelas ' + (k.nama || ''), nama: g.nama || (k.waliId === me().id ? me().nama : ''), nip: g.nip || '' }; };
  function kelasWaliTerlihat() { return lihatSemua() ? kelasTA() : kelasWaliSaya(); }

  /* =================== WALI KELAS =================== */
  function pWali(st) { return { taId: S.ta, semester: S.sem, kelasId: st.kelas }; }
  function muatWali() { var k = kelasWaliTerlihat()[0]; return k ? [['wali.ringkasan', { taId: S.ta, semester: S.sem, kelasId: k.id }], ['siswa.list', { taId: S.ta }], ['catatan.list', { taId: S.ta, semester: S.sem, kelasId: k.id }]] : []; }

  Router.daftar('wali', {
    judul: 'Wali Kelas', peran: ['admin', 'wali', 'kepsek'], boleh: function () { return kelasWaliSaya().length > 0; }, muat: muatWali,
    render: function (ctx) {
      var st = ctx.st, kd = kelasWaliTerlihat();
      if (!kd.length) { ctx.el.innerHTML = kepala('Administrasi Wali Kelas') + kosong('wali', 'Anda belum menjadi wali kelas di tahun ajaran ini', adm() ? 'Tentukan wali kelas di menu Kelas & Mapel.' : 'Admin menentukan wali kelas di menu Kelas & Mapel.'); return; }
      if (!st.kelas || !kd.some(function (k) { return k.id === st.kelas; })) st.kelas = kd[0].id;
      var tab = ctx.args[0] || 'siswa', tulis = (adm() || kelasWaliSaya().some(function (k) { return k.id === st.kelas; })) && (!modeArsip() || adm());
      return Promise.all([Q('wali.ringkasan', pWali(st)), Q('siswa.list', { taId: S.ta }), Q('catatan.list', pWali(st))]).then(function (h) {
        if (ctx.basi()) return;
        var rk = h[0], daftar = HAL.roster(h[1], st.kelas), catatan = h[2], k = kelas(st.kelas) || {};
        var rataKelas = (function () { var v = daftar.map(function (s) { return (rk.siswa[s.id] || {}).rata; }).filter(function (x) { return x !== null && x !== undefined; }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : null; })();
        var hadirKelas = (function () { var h0 = 0, t = 0; daftar.forEach(function (s) { var x = (rk.siswa[s.id] || {}).hadir || {}; h0 += x.H || 0; t += x.total || 0; }); return t ? Math.round(h0 / t * 1000) / 10 : null; })();
        ctx.el.innerHTML = kepala('Wali Kelas ' + esc(k.nama || ''), 'Semester ' + semLabel() + ' · TA ' + esc(namaTA()) + ' · ' + daftar.length + ' siswa',
          (kd.length > 1 ? '<select class="in" id="w-kelas" style="width:auto">' + opsi(kd, st.kelas) + '</select>' : '') + (tulis ? '<a class="btn" href="#/absensi?kelas=' + st.kelas + '&mapel=harian">' + ik('absensi') + 'Absensi harian</a>' : '')) +
          '<div class="g g4 kpi-hp kpi-warna">' + kpi('Jumlah Siswa', daftar.length, 'siswa', (daftar.filter(function (s) { return s.jk === 'L'; }).length) + ' L · ' + daftar.filter(function (s) { return s.jk === 'P'; }).length + ' P', true) +
          kpi('Rata-rata Kelas', angka(rataKelas), 'nilai', rk.mapel.length + ' mapel dinilai', true) + kpi('Kehadiran', hadirKelas === null ? '–' : angka(hadirKelas) + '%', 'absensi', rk.pertemuan + ' pertemuan tercatat', true) + kpi('Catatan Siswa', catatan.length, 'catatan', 'Semester ini', true) + '</div>' +
          tabs([['siswa', 'Ringkasan Siswa', 'siswa'], ['kehadiran', 'Kehadiran', 'absensi'], ['leger', 'Leger Nilai', 'nilai'], ['catatan', 'Catatan Siswa', 'catatan'], ['rapor', 'Rapor & Laporan', 'generator']], tab) + '<div id="isi-w"></div>';
        var w = $('#isi-w', ctx.el), ks = $('#w-kelas', ctx.el);
        if (ks) ks.onchange = function () { st.kelas = this.value; st.siswa = ''; Router.tampilkan(true); };
        ctx.on('click', '[data-tab]', function (e, b) { Router.ke('#/wali/' + b.getAttribute('data-tab')); });
        if (tab === 'siswa') {
          var data = daftar.map(function (s) { var x = rk.siswa[s.id] || {}; return Object.assign({ hadirP: x.hadir ? x.hadir.persen : null, hadir: x.hadir || {}, rata: x.rata, peringkat: x.peringkat || null, catatanN: x.catatan || 0 }, s); });
          var tbl = new Tabel({ st: st, data: data, satuan: 'siswa', kartuHp: true, cari: function (s) { return s.nama + ' ' + s.nis; },
            kolom: [{ k: 'noAbsen', label: 'No', kelas: 'w1', sort: false, render: function (s, i) { return '<span class="mono">' + (i + 1) + '</span>'; } }, { k: 'nis', label: 'NIS', mono: true, labelHp: 'NIS' },
              { k: 'nama', label: 'Nama Siswa', utamaHp: true, render: function (s) { return '<b>' + esc(s.nama) + '</b>'; } }, { k: 'jk', label: 'L/P', kelas: 'c', labelHp: 'L/P' },
              { k: 'hadirP', label: 'Kehadiran', labelHp: 'Hadir', render: function (s) { return s.hadirP === null || s.hadirP === undefined ? '<span class="bantu">–</span>' : '<div style="min-width:120px"><div style="display:flex;justify-content:space-between;font-size:12px"><b class="mono">' + s.hadirP + '%</b><span class="mono bantu">S' + (s.hadir.S || 0) + ' I' + (s.hadir.I || 0) + ' A' + (s.hadir.A || 0) + '</span></div>' + progres(s.hadirP, s.hadirP < 75 ? 'bad' : s.hadirP < 90 ? 'warn' : 'ok') + '</div>'; } },
              { k: 'rata', label: 'Rata-rata', kelas: 'c', labelHp: 'Rata', render: function (s) { return s.rata === null || s.rata === undefined ? '–' : '<b class="mono ' + (s.rata < (+R().pengaturan.kktpBawaan || 75) ? 'nilai-rendah' : '') + '">' + angka(s.rata) + '</b>'; } },
              { k: 'peringkat', label: 'Peringkat', kelas: 'c', labelHp: 'Peringkat', render: function (s) { return s.peringkat ? '<span class="mono">' + s.peringkat + '</span>' : '–'; } },
              { k: 'catatanN', label: 'Catatan', kelas: 'c', labelHp: 'Catatan' },
              { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (s) { return aksiBaris([
                tulis ? { label: 'Catatan', ikon: 'catatan', attr: 'data-catat="' + s.id + '"', utama: true } : null,
                { label: 'Laporan', ikon: 'generator', attr: 'data-lap="' + s.id + '"', utama: true }]); } }],
            kosong: kosong('siswa', 'Belum ada siswa di kelas ini', '', '<a class="btn kecil" href="#/siswa">Data Siswa</a>') });
          w.innerHTML = '<div class="kartu p0"><div class="filter" style="padding:16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-w" placeholder="Cari siswa…"></div></div></div>';
          $('.kartu', w).appendChild(tbl.el);
          $('#cari-w', w).oninput = debounce(function () { tbl.cari(this.value); }, 150);
        } else if (tab === 'kehadiran') {
          var bln = rk.kehadiranBulan.map(function (b) { return { label: fmtBulan(b.bulan).slice(0, 3), nilai: b.persen, tip: fmtBulan(b.bulan) + ': ' + b.persen + '% hadir' }; });
          w.innerHTML = '<div class="g g-7-5"><div class="kartu"><div class="kartu-h"><div><h2>Kehadiran per bulan</h2><p>Gabungan absensi harian & semua mapel</p></div></div>' + Grafik.batang(bln, { satuan: '%', maks: 100 }) + '</div>' +
            '<div class="kartu"><div class="kartu-h"><h2>Perlu perhatian</h2><small>Kehadiran &lt; 90% atau alpa ≥ 3</small></div><div class="daftar">' + (function () {
              var p = daftar.map(function (s) { return { s: s, h: (rk.siswa[s.id] || {}).hadir || {} }; }).filter(function (x) { return x.h.total && (x.h.persen < 90 || x.h.A >= 3); }).sort(function (a, b) { return a.h.persen - b.h.persen; });
              return p.length ? p.slice(0, 8).map(function (x) { return '<div class="item ' + (x.h.persen < 75 ? 'bad' : 'warn') + '"><div class="ikon-kotak">' + ik('peringatan') + '</div><div class="isi-item"><b>' + esc(x.s.nama) + '</b><small class="mono">' + x.h.persen + '% hadir · S' + x.h.S + ' I' + x.h.I + ' A' + x.h.A + '</small></div></div>'; }).join('') : kosong('centang2', 'Semua siswa hadir dengan baik');
            })() + '</div></div></div>' +
            '<div class="kartu p0"><div class="tbl-wrap"><table class="tbl padat"><thead><tr><th>No</th><th>Nama</th><th class="c">H</th><th class="c">S</th><th class="c">I</th><th class="c">A</th><th class="c">Total</th><th class="c">%</th></tr></thead><tbody>' +
            daftar.map(function (s, i) { var x = (rk.siswa[s.id] || {}).hadir || {}; return '<tr><td class="mono">' + (i + 1) + '</td><td><b>' + esc(s.nama) + '</b></td><td class="c mono st-H">' + (x.H || 0) + '</td><td class="c mono st-S">' + (x.S || 0) + '</td><td class="c mono st-I">' + (x.I || 0) + '</td><td class="c mono st-A">' + (x.A || 0) + '</td><td class="c mono">' + (x.total || 0) + '</td><td class="c mono"><b>' + (x.total ? x.persen + '%' : '–') + '</b></td></tr>'; }).join('') + '</tbody></table></div></div>';
        } else if (tab === 'leger') {
          var lg = HAL.tabelLeger(st, h[1], { mapel: rk.mapel, siswa: rk.siswa });
          w.innerHTML = '<div class="kartu p0"><div class="kartu-h"><div><h2>Leger nilai ' + esc(k.nama || '') + '</h2><p>Rata-rata tertimbang per mapel, peringkat dari rata-rata seluruh mapel</p></div><div style="display:flex;gap:8px">' + tombol('Cetak / PDF', 'cetak', 'kecil', 'data-gen="leger"') + tombol('Excel', 'unduh', 'kecil', 'data-gen="leger"') + '</div></div><div style="margin-top:12px">' +
            (lg.mapel.length ? '<div class="tbl-wrap"><table class="tbl padat"><thead><tr>' + lg.kepala.map(function (x, i) { return '<th class="' + (i > 2 ? 'c' : '') + '">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + lg.baris.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td class="' + (i > 2 || i === 1 ? 'c mono' : '') + (typeof v === 'number' && i > 2 && i < r.length - 1 && v < (+R().pengaturan.kktpBawaan || 75) ? ' nilai-rendah' : '') + '">' + (i === 2 ? '<b>' + esc(v) + '</b>' : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : kosong('nilai', 'Belum ada nilai di kelas ini')) + '</div></div>';
        } else if (tab === 'catatan') {
          if (!st.siswa || !daftar.some(function (s) { return s.id === st.siswa; })) st.siswa = (daftar[0] || {}).id || '';
          var milik = catatan.filter(function (c) { return c.siswaId === st.siswa; }), jml = {}; catatan.forEach(function (c) { jml[c.siswaId] = (jml[c.siswaId] || 0) + 1; });
          var s0 = daftar.filter(function (s) { return s.id === st.siswa; })[0];
          w.innerHTML = !daftar.length ? kosong('siswa', 'Belum ada siswa') : '<div class="g g-side"><div class="kartu" style="padding:10px;max-height:70vh;overflow:auto"><div class="pohon">' + daftar.map(function (s) { return '<button data-pilih-s="' + s.id + '" class="' + (s.id === st.siswa ? 'on' : '') + '"><span>' + esc(s.nama) + '</span><span class="n">' + (jml[s.id] || '') + '</span></button>'; }).join('') + '</div></div>' +
            '<div class="g">' + (tulis ? '<div class="kartu"><div class="kartu-h"><div><h2>Catatan untuk ' + esc(s0 ? s0.nama : '') + '</h2><p>Prestasi, perkembangan, perilaku, atau catatan rapor</p></div></div><form class="fg" id="f-cat" onsubmit="return false">' +
            f('Jenis', '<select class="in" name="jenis">' + opsi(R().pilihan.jenisCatatan, 'Perkembangan') + '</select>') + f('Tanggal', '<input class="in" type="date" name="tanggal" value="' + iso() + '">') +
            f('Isi catatan', '<textarea class="in" name="isi" rows="3" placeholder="mis. Aktif bertanya saat diskusi; perlu pendampingan di matematika."></textarea>', '', 'penuh') + '<div class="penuh" style="display:flex;justify-content:flex-end">' + tombol('Simpan catatan', 'simpan', 'utama', 'data-simpan-cat') + '</div></form></div>' : '') +
            '<div class="kartu"><div class="kartu-h"><h2>Riwayat catatan</h2><small>' + milik.length + ' catatan semester ini</small></div>' + (milik.length ? '<div class="daftar">' + milik.map(function (c) {
              var ikon = c.jenis === 'Prestasi' ? 'piala' : c.jenis === 'Perilaku' ? 'perisai' : c.jenis === 'Catatan Rapor' ? 'generator' : 'catatan';
              return '<div class="item"><div class="ikon-kotak">' + ik(ikon) + '</div><div class="isi-item"><b>' + esc(c.jenis) + ' <small class="bantu">· ' + esc(fmtTgl(c.tanggal)) + ' · ' + esc(namaGuru(c.olehId)) + '</small></b><span style="white-space:pre-wrap">' + esc(c.isi) + '</span></div>' + (tulis ? aksiBaris([{ label: 'Ubah', ikon: 'edit', attr: 'data-ubah-cat="' + c.id + '"', utama: true }, { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-cat="' + c.id + '"', utama: true, bahaya: true }]) : '') + '</div>';
            }).join('') + '</div>' : kosong('catatan', 'Belum ada catatan untuk siswa ini')) + '</div></div></div>';
          ctx.on('click', '[data-pilih-s]', function (e, b) { st.siswa = b.getAttribute('data-pilih-s'); Router.tampilkan(true); });
          ctx.on('click', '[data-simpan-cat]', function (e, b) {
            var d = bacaForm($('#f-cat', ctx.el)); if (!d.isi) { tandaiSalah($('#f-cat', ctx.el), { isi: 'Catatan tidak boleh kosong.' }); return; }
            sibuk(b, T('catatan.simpan', Object.assign(d, pWali(st), { siswaId: st.siswa }), { sesudah: [['wali.ringkasan', pWali(st)], ['siswa.list', { taId: S.ta }], ['catatan.list', pWali(st)]] })).then(function () { Toast.tampil('Catatan tersimpan.'); Router.muatUlang(); }, Toast.galat);
          });
          ctx.on('click', '[data-ubah-cat]', function (e, b) {
            var c = catatan.filter(function (x) { return x.id === b.getAttribute('data-ubah-cat'); })[0]; if (!c) return;
            Modal.buka({ judul: 'Ubah catatan', sub: (s0 ? s0.nama : ''), isi: '<form class="fg" onsubmit="return false">' + f('Jenis', '<select class="in" name="jenis">' + opsi(R().pilihan.jenisCatatan, c.jenis) + '</select>') + f('Tanggal', '<input class="in" type="date" name="tanggal" value="' + esc(c.tanggal) + '">') +
              f('Isi catatan', '<textarea class="in" name="isi" rows="4">' + esc(c.isi) + '</textarea>', '', 'penuh') + '</form>',
              tombol: [{ label: 'Batal' }, { label: 'Simpan perubahan', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
                var d = bacaForm(h.badan); if (!d.isi) { tandaiSalah(h.badan, { isi: 'Catatan tidak boleh kosong.' }); return false; }
                return T('catatan.simpan', Object.assign(d, pWali(st), { id: c.id, siswaId: c.siswaId }), { sesudah: [['wali.ringkasan', pWali(st)], ['siswa.list', { taId: S.ta }], ['catatan.list', pWali(st)]] }).then(function () { Toast.tampil('Catatan diperbarui.'); Router.muatUlang(); });
              } }] });
          });
          ctx.on('click', '[data-hapus-cat]', function (e, b) { konfirm('Hapus catatan ini?', { bahaya: true, label: 'Hapus' }).then(function (y) { if (y) T('catatan.hapus', { taId: S.ta, id: b.getAttribute('data-hapus-cat') }, { sesudah: [['wali.ringkasan', pWali(st)], ['siswa.list', { taId: S.ta }], ['catatan.list', pWali(st)]] }).then(function () { Toast.tampil('Catatan dihapus.'); Router.muatUlang(); }, Toast.galat); }); });
        } else {
          var item = [['perkembangan', 'Laporan Perkembangan Siswa', 'Nilai per mapel, predikat, kehadiran, dan catatan wali — per siswa atau satu kelas sekaligus', 'generator'], ['leger', 'Leger Nilai Kelas', 'Seluruh mapel dalam satu tabel beserta peringkat', 'nilai'],
            ['rekap-absensi', 'Rekap Absensi Kelas', 'Hadir, sakit, izin, alpa per siswa selama semester', 'absensi'], ['daftar-hadir', 'Daftar Hadir Bulanan', 'Format kosong untuk diisi atau terisi dari absensi', 'kalender'], ['data-siswa', 'Data Siswa Kelas', 'Identitas & kontak orang tua', 'siswa']];
          w.innerHTML = '<div class="kartu"><div class="kartu-h"><div><h2>Dokumen wali kelas</h2><p>Dibuat otomatis dari data yang sudah diinput, lengkap dengan kop sekolah dan tanda tangan.</p></div></div><div class="templat">' + item.map(function (x) { return '<button data-gen="' + x[0] + '"><span class="ikon-kotak">' + ik(x[3]) + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></button>'; }).join('') + '</div></div>';
        }
        ctx.on('click', '[data-catat]', function (e, b) { st.siswa = b.getAttribute('data-catat'); Router.ke('#/wali/catatan'); });
        ctx.on('click', '[data-lap]', function (e, b) { Router.titip('generator', { templat: 'perkembangan', langkah: 2, p: { kelas: st.kelas, siswa: b.getAttribute('data-lap') } }); Router.ke('#/generator'); });
        ctx.on('click', '[data-gen]', function (e, b) { Router.titip('generator', { templat: b.getAttribute('data-gen'), langkah: 2, p: { kelas: st.kelas } }); Router.ke('#/generator'); });
      });
    }
  });

  /* =================== LAPORAN & ANALITIK =================== */
  function pLap(st) { return { taId: S.ta, semester: st.semua ? 'semua' : S.sem, kelasId: st.kelas || '', mapelId: st.mapel || '', jenis: st.jenis || '' }; }
  Router.daftar('laporan', {
    judul: 'Laporan', muat: function () { return [['laporan.data', pLap({})]]; },
    render: function (ctx) {
      var st = ctx.st;
      return Q('laporan.data', pLap(st)).then(function (d) {
        if (ctx.basi()) return;
        var kelasOp = lihatSemua() ? kelasTA() : kelasSaya();
        var mapelOp = R().mapel.filter(function (m) { return d.perMapel.some(function (x) { return x.mapelId === m.id; }) || m.id === st.mapel; });
        var tuntasN = d.ketuntasan.tuntas + d.ketuntasan.belum;
        ctx.el.innerHTML = kepala('Laporan & Analitik', 'TA ' + esc(namaTA()) + ' · ' + (st.semua ? 'semua semester' : 'semester ' + semLabel().toLowerCase()) + (lihatSemua() ? '' : ' · kelas & mapel Anda'), tombol('Generator Dokumen', 'generator', '', 'data-ke-gen')) +
          '<div class="kartu"><div class="filter">' +
          '<select class="in" id="l-sem" style="width:auto"><option value="">Semester ' + semLabel() + '</option><option value="semua"' + (st.semua ? ' selected' : '') + '>Semua semester</option></select>' +
          '<select class="in" id="l-kelas" style="width:auto">' + opsi(kelasOp, st.kelas, 'Semua kelas') + '</select>' +
          '<select class="in" id="l-mapel" style="width:auto">' + opsi(mapelOp, st.mapel, 'Semua mapel') + '</select>' +
          '<select class="in" id="l-jenis" style="width:auto">' + opsi(R().pilihan.jenisNilai, st.jenis, 'Semua jenis penilaian') + '</select>' +
          (st.kelas || st.mapel || st.jenis || st.semua ? '<button class="btn hantu kecil" data-reset>Atur ulang</button>' : '') + '</div></div>' +
          '<div class="g g2">' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Perkembangan nilai</h2><p>Rata-rata nilai per bulan</p></div></div>' + Grafik.garis(d.perkembangan.map(function (x) { return { label: fmtBulan(x.bulan).slice(0, 3), nilai: x.rata }; }), { min: 0, maks: 100, kosong: 'Belum ada nilai pada filter ini.' }) + '</div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Perbandingan hasil belajar</h2><p>' + (d.perKelas.length > 1 ? 'Rata-rata per kelas' : 'Rata-rata per mapel') + '</p></div></div>' +
          (d.perKelas.length > 1 ? Grafik.batang(d.perKelas.filter(function (k) { return k.rata !== null; }).map(function (k) { return { label: namaKelas(k.kelasId), nilai: k.rata }; }), { maks: 100, kosong: 'Belum ada nilai.' }) : Grafik.batang(d.perMapel.map(function (m) { var mp = mapel(m.mapelId) || {}; return { label: mp.kode || mp.nama || '', nilai: m.rata, tip: (mp.nama || '') + ': ' + m.rata }; }), { maks: 100, kosong: 'Belum ada nilai.' })) + '</div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Persentase kehadiran</h2><p>Per kelas</p></div></div>' + Grafik.batang(d.perKelas.filter(function (k) { return k.hadir !== null; }).map(function (k) { return { label: namaKelas(k.kelasId), nilai: k.hadir, alt: true }; }), { maks: 100, satuan: '%', kosong: 'Belum ada absensi.' }) + '</div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Statistik ketuntasan</h2><p>Rata-rata siswa terhadap KKTP</p></div></div>' + (tuntasN ? Grafik.donat([{ label: 'Tuntas', nilai: d.ketuntasan.tuntas, warna: '#1E7F5C' }, { label: 'Belum tuntas', nilai: d.ketuntasan.belum, warna: '#B42318' }], { angka: Math.round(d.ketuntasan.tuntas / tuntasN * 100) + '%', label: 'Tuntas' }) : kosong('nilai', 'Belum ada nilai')) + '</div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Aktivitas pembelajaran</h2><p>Jurnal mengajar per bulan</p></div></div>' + Grafik.batang(d.jurnalBulan.map(function (x) { return { label: fmtBulan(x.bulan).slice(0, 3), nilai: x.jumlah }; }), { kosong: 'Belum ada jurnal.' }) + '</div>' +
          '<div class="kartu"><div class="kartu-h"><div><h2>Kelengkapan administrasi guru</h2><p>Perangkat ajar wajib per mapel diampu</p></div></div>' + (d.kelengkapan.length && d.kelengkapan.some(function (x) { return x.total; }) ? '<div class="daftar">' + d.kelengkapan.filter(function (x) { return x.total; }).map(function (x) {
            return '<div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>' + esc(namaGuru(x.guruId)) + '</b><span class="mono">' + x.ada + '/' + x.total + ' · ' + x.persen + '%</span></div>' + progres(x.persen, x.persen >= 100 ? 'ok' : x.persen < 50 ? 'warn' : '') + '</div>';
          }).join('') + '</div>' : kosong('perangkat', 'Belum ada penugasan mengajar')) + '</div></div>' +
          '<div class="kartu p0"><div class="kartu-h"><div><h2>Rekap per siswa</h2><p>Rata-rata nilai, ketuntasan, dan kehadiran</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">' + tombol('PDF', 'cetak', 'kecil', 'data-ekspor="pdf"') + tombol('Word', 'berkas', 'kecil', 'data-ekspor="docx"') + tombol('Excel', 'unduh', 'kecil', 'data-ekspor="xlsx"') + '</div></div>' +
          '<div class="filter" style="padding:12px 16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-l" placeholder="Cari siswa…"></div></div><div id="tbl-l"></div></div>';
        var tbl = new Tabel({ st: st, data: d.tabel.map(function (r) { return Object.assign({ id: r.siswaId + r.kelasId }, r); }), satuan: 'siswa', kartuHp: true, cari: function (r) { return r.nama + ' ' + r.nis + ' ' + namaKelas(r.kelasId); },
          kolom: [{ k: 'nis', label: 'NIS', mono: true, labelHp: 'NIS' }, { k: 'nama', label: 'Nama', utamaHp: true, render: function (r) { return '<b>' + esc(r.nama) + '</b>'; } },
            { k: 'kelasId', label: 'Kelas', labelHp: 'Kelas', sort: function (r) { return namaKelas(r.kelasId); }, render: function (r) { return esc(namaKelas(r.kelasId)); } },
            { k: 'rata', label: 'Rata-rata', kelas: 'c', labelHp: 'Rata', render: function (r) { return r.rata === null ? '–' : '<b class="mono' + (r.tuntas === false ? ' nilai-rendah' : '') + '">' + angka(r.rata) + '</b>'; } },
            { k: 'tuntas', label: 'Ketuntasan', labelHp: 'Status', sort: function (r) { return r.tuntas === null ? '' : r.tuntas ? 1 : 0; }, render: function (r) { return r.tuntas === null ? '<span class="bantu">–</span>' : r.tuntas ? chip('Tuntas', 'ok') : chip('Belum', 'bad'); } },
            { k: 'hadir', label: 'Kehadiran', kelas: 'c', labelHp: 'Hadir', render: function (r) { return r.hadir === null ? '–' : '<span class="mono">' + r.hadir + '%</span>'; } }] });
        $('#tbl-l', ctx.el).appendChild(tbl.el);
        $('#cari-l', ctx.el).oninput = debounce(function () { tbl.cari(this.value); }, 150);
        $('#l-sem', ctx.el).onchange = function () { st.semua = this.value === 'semua'; Router.tampilkan(true); };
        ['kelas', 'mapel', 'jenis'].forEach(function (k) { $('#l-' + k, ctx.el).onchange = function () { st[k] = this.value; st.hal = 1; Router.tampilkan(true); }; });
        ctx.on('click', '[data-reset]', function () { st.kelas = st.mapel = st.jenis = ''; st.semua = false; Router.tampilkan(true); });
        ctx.on('click', '[data-ke-gen]', function () { Router.ke('#/generator'); });
        ctx.on('click', '[data-ekspor]', function (e, b) {
          var rows = tbl.tersaring(), filt = [st.kelas ? 'Kelas ' + namaKelas(st.kelas) : 'Semua kelas', st.mapel ? namaMapel(st.mapel) : 'Semua mapel', st.jenis || ''].filter(Boolean).join(' · ');
          var dok = buatDok({ judul: 'REKAP HASIL BELAJAR SISWA', sub: filt + ' · ' + (st.semua ? 'Semua semester' : 'Semester ' + semLabel()) + ' · TA ' + namaTA(),
            tabel: { kepala: ['No', 'NIS', 'Nama', 'Kelas', 'Rata-rata', 'Ketuntasan', 'Kehadiran'], baris: rows.map(function (r, i) { return [i + 1, r.nis, r.nama, namaKelas(r.kelasId), r.rata === null ? '' : r.rata, r.tuntas === null ? '' : r.tuntas ? 'Tuntas' : 'Belum', r.hadir === null ? '' : r.hadir + '%']; }), lebar: [6, 14, 34, 12, 11, 12, 11], tengah: [0, 4, 5, 6] },
            ttd: { kiri: ttdKepsek(), kanan: ttdSaya(lihatSemua() ? 'Penyusun' : 'Guru') } });
          keluarkan(dok, b.getAttribute('data-ekspor'), 'Rekap Hasil Belajar');
        });
      });
    }
  });

  /* =================== GENERATOR DOKUMEN =================== */
  /* Deskripsi dokumen → HTML (pratinjau/cetak PDF), blok DOCX, dan lembar XLSX dari sumber yang sama. */
  function buatDok(o) {
    var p = R().pengaturan;
    var tabelHTML = function (t) { return '<table class="' + (t.kepala.length > 9 ? 'kecil' : '') + '"><thead><tr>' + t.kepala.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.baris.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td class="' + ((t.tengah || []).indexOf(i) > -1 ? 'c' : '') + (t.rendah && typeof v === 'number' && v < t.rendah && i >= (t.mulaiNilai || 99) ? ' rendah' : '') + '">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; };
    var idHTML = function (pas) { return '<table class="id">' + pas.map(function (x) { return '<tr><td style="width:30%">' + esc(x[0]) + '</td><td style="width:2%">:</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>'; };
    var bagian = (o.bagian || []).concat(o.tabel ? [{ tabel: o.tabel }] : []);
    var html = '', blok = [];
    (o.halaman || [o]).forEach(function (hal, hi) {
      var bg = hal === o ? bagian : (hal.bagian || []);
      html += (hi ? '<div style="page-break-before:always"></div>' : '') + Ekspor.kopHTML() + '<h1>' + esc(hal.judul || o.judul) + '</h1>' + (hal.sub || o.sub ? '<div class="sub">' + esc(hal.sub || o.sub) + '</div>' : '') + (hal.identitas ? idHTML(hal.identitas) : '') +
        bg.map(function (b) { return (b.h ? '<h2>' + esc(b.h) + '</h2>' : '') + (b.tabel ? tabelHTML(b.tabel) : '') + (b.identitas ? idHTML(b.identitas) : '') + (b.teks ? '<div class="isi">' + HAL.teksKeHTML(b.teks) + '</div>' : ''); }).join('') +
        ((hal.ttd || o.ttd) ? Ekspor.ttdHTML((hal.ttd || o.ttd).kiri, (hal.ttd || o.ttd).kanan) : '');
      if (hi) blok.push({ t: 'pisahHalaman' });
      blok.push({ t: 'kop', sekolah: p.sekolah, alamat: p.alamat }, { t: 'judul', teks: hal.judul || o.judul, sub: hal.sub || o.sub });
      if (hal.identitas) blok.push({ t: 'identitas', pasangan: hal.identitas });
      bg.forEach(function (b) {
        if (b.h) blok.push({ t: 'h', teks: b.h });
        if (b.tabel) blok.push({ t: 'tabel', kepala: b.tabel.kepala, baris: b.tabel.baris.map(function (r) { return r.map(function (v) { return v === null || v === undefined ? '' : String(v); }); }), lebar: b.tabel.lebar, tengah: b.tabel.tengah, sz: b.tabel.kepala.length > 9 ? 9 : 0 });
        if (b.identitas) blok.push({ t: 'identitas', pasangan: b.identitas });
        if (b.teks) blok.push({ t: 'teks', teks: b.teks });
      });
      var tt = hal.ttd || o.ttd;
      if (tt) blok.push({ t: 'ttd', kiri: tt.kiri ? Object.assign({ atas: 'Mengetahui,' }, tt.kiri) : null, kanan: Object.assign({ atas: Ekspor.tempatTanggal() }, tt.kanan) });
    });
    var sheets = (o.lembar || (o.tabel ? [{ nama: o.namaLembar || 'Data', tabel: o.tabel }] : [])).map(function (l) {
      return { nama: l.nama, judul: [o.judul, o.sub || '', p.sekolah || ''], kolom: l.tabel.kepala.map(function (k, i) { var lb = (l.tabel.lebar || [])[i]; return { label: k, lebar: lb ? Math.max(5, Math.round(lb * 1.1)) : 14, tengah: (l.tabel.tengah || []).indexOf(i) > -1, teks: /^(NIS|NISN|NIP|HP)/.test(k) }; }), baris: l.tabel.baris };
    });
    return { judul: o.judul, html: html, blok: blok, sheets: sheets, lanskap: !!o.lanskap };
  }
  function keluarkan(dok, format, nama, arsip) {
    var berkas = Ekspor.namaBerkas(nama + ' ' + namaTA().replace('/', '-'));
    if (format === 'pdf') { Ekspor.cetak(dok.html, { judul: nama, lanskap: dok.lanskap }); return Promise.resolve(); }
    var blob = format === 'xlsx' ? Ekspor.xlsx(dok.sheets) : Ekspor.docx(dok.blok, { lanskap: dok.lanskap });
    var namaF = berkas + '.' + format;
    Ekspor.unduh(blob, namaF);
    if (!arsip) return Promise.resolve();
    return keB64(blob).then(function (b64) {
      return T('berkas.unggah', { taId: S.ta, semester: S.sem, kategori: arsip, judul: nama, file: { nama: namaF, mime: blob.type, b64: b64 } }, { batasMs: 180000 });
    }).then(function () { Toast.tampil('Salinan disimpan ke Dokumen & Arsip.'); });
  }

  var KELAS_F = function (st, semua) { return f('Kelas', '<select class="in" name="kelas">' + opsi(semua ? kelasSaya() : kelasWaliTerlihat(), st.kelas) + '</select>'); };
  var TEMPLAT = [
    { id: 'daftar-hadir', judul: 'Daftar Hadir Siswa', ikon: 'kalender', format: ['pdf', 'xlsx'], desk: 'Bulanan per kelas — kosong untuk diisi manual atau terisi dari absensi.',
      form: function (st) { return KELAS_F(st, true) + f('Bulan', '<input class="in" type="month" name="bulan" value="' + esc(st.bulan || iso().slice(0, 7)) + '">') + f('Isi', '<select class="in" name="mode">' + opsi([{ id: 'kosong', nama: 'Kosong (untuk paraf/isi manual)' }, { id: 'terisi', nama: 'Terisi dari data absensi' }], st.mode || 'kosong') + '</select>') + f('Mapel (untuk mode terisi)', '<select class="in" name="mapel"><option value="">Semua mapel</option><option value="harian"' + (st.mapel === 'harian' ? ' selected' : '') + '>Harian (wali kelas)</option>' + opsi(mapelDiKelas(st.kelas), st.mapel) + '</select>'); },
      data: function (st) { return Promise.all([Q('siswa.list', { taId: S.ta }), st.mode === 'terisi' ? Q('absensi.rekap', { taId: S.ta, semester: 'semua', kelasId: st.kelas, mapelId: st.mapel, bulan: st.bulan }) : null]); },
      susun: function (st, h) {
        var dft = HAL.roster(h[0], st.kelas), rk = h[1], bl = keTgl(st.bulan + '-01'), hariN = new Date(bl.getFullYear(), bl.getMonth() + 1, 0).getDate();
        var kolom = rk ? rk.pertemuan.map(function (p) { return String(keTgl(p.tanggal).getDate()); }) : Array.from({ length: hariN }, function (_, i) { return String(i + 1); });
        var baris = dft.map(function (s, i) { var m = rk ? ((rk.matriks || {})[s.id] || []) : []; return [i + 1, s.nis || '', s.nama, s.jk || ''].concat(kolom.map(function (_, k) { return rk ? (m[k] || '') : ''; })).concat(rk ? [(rk.siswa[s.id] || {}).H || 0, (rk.siswa[s.id] || {}).S || 0, (rk.siswa[s.id] || {}).I || 0, (rk.siswa[s.id] || {}).A || 0] : ['', '', '', '']); });
        return buatDok({ judul: 'DAFTAR HADIR SISWA', sub: 'Kelas ' + namaKelas(st.kelas) + ' · ' + fmtBulan(st.bulan) + (rk && st.mapel ? ' · ' + (st.mapel === 'harian' ? 'Harian' : namaMapel(st.mapel)) : '') + ' · TA ' + namaTA(), lanskap: true, namaLembar: 'Daftar Hadir',
          tabel: { kepala: ['No', 'NIS', 'Nama', 'L/P'].concat(kolom).concat(['H', 'S', 'I', 'A']), baris: baris, tengah: Array.from({ length: kolom.length + 8 }, function (_, i) { return i; }).filter(function (i) { return i !== 2; }), lebar: [3, 7, 18, 3].concat(kolom.map(function () { return 2.2; })).concat([2.5, 2.5, 2.5, 2.5]) },
          ttd: { kiri: ttdKepsek(), kanan: st.mapel && st.mapel !== 'harian' ? ttdSaya() : ttdWali(st.kelas) } });
      } },
    { id: 'rekap-absensi', judul: 'Rekap Absensi Semester', ikon: 'absensi', format: ['pdf', 'xlsx', 'docx'], desk: 'Jumlah hadir, sakit, izin, alpa, dan persentase per siswa.',
      form: function (st) { return KELAS_F(st, true) + f('Mapel', '<select class="in" name="mapel"><option value="">Semua mapel</option><option value="harian"' + (st.mapel === 'harian' ? ' selected' : '') + '>Harian (wali kelas)</option>' + opsi(mapelDiKelas(st.kelas), st.mapel) + '</select>'); },
      data: function (st) { return Promise.all([Q('siswa.list', { taId: S.ta }), Q('absensi.rekap', { taId: S.ta, semester: S.sem, kelasId: st.kelas, mapelId: st.mapel })]); },
      susun: function (st, h) {
        var dft = HAL.roster(h[0], st.kelas), rk = h[1];
        return buatDok({ judul: 'REKAP ABSENSI SISWA', sub: 'Kelas ' + namaKelas(st.kelas) + ' · ' + (st.mapel === 'harian' ? 'Absensi harian' : st.mapel ? namaMapel(st.mapel) : 'Semua mapel') + ' · Semester ' + semLabel() + ' · TA ' + namaTA(), namaLembar: 'Rekap Absensi',
          tabel: { kepala: ['No', 'NIS', 'Nama', 'L/P', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Total', '% Hadir'], baris: dft.map(function (s, i) { var r = rk.siswa[s.id] || { H: 0, S: 0, I: 0, A: 0, total: 0 }; return [i + 1, s.nis || '', s.nama, s.jk || '', r.H, r.S, r.I, r.A, r.total, r.total ? r.persen + '%' : '']; }), lebar: [5, 12, 30, 5, 8, 8, 8, 8, 8, 9], tengah: [0, 3, 4, 5, 6, 7, 8, 9] },
          bagian: [{ identitas: [['Jumlah pertemuan', String(rk.pertemuan.length)]] }], ttd: { kiri: ttdKepsek(), kanan: st.mapel && st.mapel !== 'harian' ? ttdSaya() : ttdWali(st.kelas) } });
      } },
    { id: 'rekap-nilai', judul: 'Rekap Nilai Mapel', ikon: 'nilai', format: ['xlsx', 'pdf', 'docx'], desk: 'Semua penilaian satu mapel, rata-rata tertimbang, ketuntasan, predikat.',
      form: function (st) { return KELAS_F(st, true) + f('Mata pelajaran', '<select class="in" name="mapel">' + opsi(lihatSemua() || kelasWaliSaya().some(function (k) { return k.id === st.kelas; }) ? mapelDiKelas(st.kelas) : HAL.mapelInput(st.kelas), st.mapel) + '</select>'); },
      data: function (st) { return Promise.all([Q('siswa.list', { taId: S.ta }), Q('nilai.rekap', { taId: S.ta, semester: S.sem, kelasId: st.kelas, mapelId: st.mapel })]); },
      susun: function (st, h) {
        var t = HAL.tabelRekapMapel(st, h[0], h[1]);
        return buatDok({ judul: 'REKAP NILAI ' + namaMapel(st.mapel).toUpperCase(), sub: 'Kelas ' + namaKelas(st.kelas) + ' · Semester ' + semLabel() + ' · TA ' + namaTA() + ' · KKTP ' + t.kktp, lanskap: t.kepala.length > 9, namaLembar: 'Rekap Nilai',
          tabel: { kepala: t.kepala, baris: t.baris, tengah: t.kepala.map(function (_, i) { return i; }).filter(function (i) { return i !== 2; }), lebar: [5, 11, 26].concat(t.pen.map(function () { return 8; })).concat([9, 10, 12]), rendah: t.kktp, mulaiNilai: 3 },
          ttd: { kiri: ttdKepsek(), kanan: ttdSaya() } });
      } },
    { id: 'leger', judul: 'Leger Nilai Kelas', ikon: 'laporan', format: ['xlsx', 'pdf'], desk: 'Rata-rata semua mapel per siswa beserta peringkat kelas.', wali: true,
      form: function (st) { return KELAS_F(st, true); },
      data: function (st) { return Promise.all([Q('siswa.list', { taId: S.ta }), Q('nilai.rekap', { taId: S.ta, semester: S.sem, kelasId: st.kelas })]); },
      susun: function (st, h) {
        var t = HAL.tabelLeger(st, h[0], h[1]);
        return buatDok({ judul: 'LEGER NILAI SISWA', sub: 'Kelas ' + namaKelas(st.kelas) + ' · Semester ' + semLabel() + ' · TA ' + namaTA(), lanskap: t.kepala.length > 8, namaLembar: 'Leger',
          tabel: { kepala: t.kepala, baris: t.baris, tengah: t.kepala.map(function (_, i) { return i; }).filter(function (i) { return i !== 2; }), lebar: [4, 10, 22].concat(t.mapel.map(function () { return 6; })).concat([8, 8]) },
          bagian: [{ identitas: t.mapel.map(function (m) { return [m.kode || m.nama, m.nama]; }) }], ttd: { kiri: ttdKepsek(), kanan: ttdWali(st.kelas) } });
      } },
    { id: 'jurnal', judul: 'Jurnal Mengajar', ikon: 'jurnal', format: ['pdf', 'docx', 'xlsx'], desk: 'Rekap jurnal dalam rentang tanggal, lengkap dengan kehadiran.', guru: true, butuhKelas: false,
      form: function (st) { var awal = st.dari || iso().slice(0, 8) + '01'; return f('Dari tanggal', '<input class="in" type="date" name="dari" value="' + esc(awal) + '">') + f('Sampai tanggal', '<input class="in" type="date" name="sampai" value="' + esc(st.sampai || iso()) + '">') + f('Kelas', '<select class="in" name="kelas">' + opsi(kelasSaya(), st.kelas, 'Semua kelas') + '</select>'); },
      data: function (st) { return Promise.all([Q('jurnal.list', { taId: S.ta, dari: st.dari, sampai: st.sampai, kelasId: st.kelas || '' })]); },
      susun: function (st, h) {
        var j = h[0].filter(function (x) { return lihatSemua() ? true : x.guruId === me().id; }).slice().reverse();
        return buatDok({ judul: 'JURNAL MENGAJAR GURU', sub: fmtTgl(st.dari) + ' s.d. ' + fmtTgl(st.sampai) + (st.kelas ? ' · Kelas ' + namaKelas(st.kelas) : '') + ' · TA ' + namaTA(), lanskap: true, namaLembar: 'Jurnal',
          bagian: [{ identitas: [['Nama guru', me().nama], ['NIP', me().nip || '-'], ['Jumlah pertemuan', String(j.length)]] }],
          tabel: { kepala: ['No', 'Tanggal', 'Kelas', 'Mapel', 'Tujuan Pembelajaran', 'Materi', 'Kegiatan', 'Hadir', 'Catatan'], baris: j.map(function (x, i) { return [i + 1, fmtTgl(x.tanggal), namaKelas(x.kelasId), namaMapel(x.mapelId), x.tujuan || '', x.materi || '', x.kegiatan || '', 'H' + (x.h || 0) + ' S' + (x.s || 0) + ' I' + (x.i || 0) + ' A' + (x.a || 0), x.catatan || '']; }), lebar: [4, 10, 7, 11, 18, 16, 18, 8, 12], tengah: [0, 2] },
          ttd: { kiri: ttdKepsek(), kanan: ttdSaya() } });
      } },
    { id: 'perkembangan', judul: 'Laporan Perkembangan Siswa', ikon: 'siswa', format: ['pdf', 'docx'], desk: 'Per siswa: nilai tiap mapel + predikat, kehadiran, dan catatan wali kelas.', wali: true,
      form: function (st) { return KELAS_F(st, false) + f('Siswa', '<select class="in" name="siswa" id="g-siswa"><option value="">Semua siswa di kelas (satu berkas)</option></select>'); },
      siapForm: function (el, st) { Q('siswa.list', { taId: S.ta }).then(function (s) { var sel = $('#g-siswa', el); if (sel) sel.innerHTML = '<option value="">Semua siswa di kelas (satu berkas)</option>' + opsi(HAL.roster(s, st.kelas), st.siswa); }); },
      data: function (st) { return Promise.all([Q('siswa.list', { taId: S.ta }), Q('wali.ringkasan', { taId: S.ta, semester: S.sem, kelasId: st.kelas }), Q('catatan.list', { taId: S.ta, semester: S.sem, kelasId: st.kelas })]); },
      susun: function (st, h) {
        var dft = HAL.roster(h[0], st.kelas).filter(function (s) { return !st.siswa || s.id === st.siswa; }), rk = h[1], cat = h[2];
        var mp = rk.mapel.map(mapel).filter(Boolean).sort(function (a, b) { return (+a.urut || 99) - (+b.urut || 99); });
        var halaman = dft.map(function (s) {
          var x = rk.siswa[s.id] || {}, hd = x.hadir || {}, c = cat.filter(function (z) { return z.siswaId === s.id; });
          return { judul: 'LAPORAN PERKEMBANGAN PESERTA DIDIK', sub: 'Semester ' + semLabel() + ' · Tahun Ajaran ' + namaTA(),
            identitas: [['Nama peserta didik', s.nama], ['NIS / NISN', (s.nis || '-') + ' / ' + (s.nisn || '-')], ['Kelas', namaKelas(st.kelas)], ['Wali kelas', ttdWali(st.kelas).nama || '-']],
            bagian: [{ h: 'A. Capaian Nilai', tabel: { kepala: ['No', 'Mata Pelajaran', 'KKTP', 'Nilai', 'Predikat'], baris: mp.map(function (m, i) { var v = (x.perMapel || {})[m.id]; return [i + 1, m.nama, rk.kktp[m.id] || '', v === undefined ? '' : v, predikat(v)]; }).concat([['', 'Rata-rata', '', x.rata === null || x.rata === undefined ? '' : x.rata, x.peringkat ? 'Peringkat ' + x.peringkat + ' dari ' + Object.keys(rk.siswa).filter(function (k) { return rk.siswa[k].rata !== null; }).length : '']]), lebar: [6, 46, 12, 12, 24], tengah: [0, 2, 3] } },
              { h: 'B. Kehadiran', tabel: { kepala: ['Hadir', 'Sakit', 'Izin', 'Tanpa Keterangan', 'Persentase'], baris: [[hd.H || 0, hd.S || 0, hd.I || 0, hd.A || 0, hd.total ? hd.persen + '%' : '-']], tengah: [0, 1, 2, 3, 4] } },
              { h: 'C. Catatan Wali Kelas', teks: c.length ? c.map(function (z) { return '- ' + z.jenis + ' (' + fmtTgl(z.tanggal) + '): ' + z.isi.replace(/\n/g, ' '); }).join('\n') : 'Belum ada catatan.' }],
            ttd: { kiri: ttdKepsek(), kanan: ttdWali(st.kelas) } };
        });
        if (!halaman.length) throw new Error('Tidak ada siswa di kelas ini.');
        return buatDok({ judul: halaman[0].judul, halaman: halaman });
      } },
    { id: 'data-siswa', judul: 'Data Siswa Kelas', ikon: 'siswa', format: ['xlsx', 'pdf'], desk: 'Identitas siswa dan kontak orang tua per kelas.',
      form: function (st) { return KELAS_F(st, true); },
      data: function () { return Promise.all([Q('siswa.list', { taId: S.ta })]); },
      susun: function (st, h) {
        var dft = HAL.roster(h[0], st.kelas);
        return buatDok({ judul: 'DATA PESERTA DIDIK', sub: 'Kelas ' + namaKelas(st.kelas) + ' · TA ' + namaTA(), lanskap: true, namaLembar: 'Data Siswa',
          tabel: { kepala: ['No', 'NIS', 'NISN', 'Nama', 'L/P', 'Tempat, Tgl Lahir', 'Agama', 'Nama Wali', 'HP Wali', 'Alamat'], baris: dft.map(function (s, i) { return [i + 1, s.nis || '', s.nisn || '', s.nama, s.jk || '', [s.tempatLahir, s.tglLahir ? fmtTgl(s.tglLahir) : ''].filter(Boolean).join(', '), s.agama || '', s.namaWali || '', s.hpWali || '', s.alamat || '']; }), lebar: [4, 9, 10, 20, 4, 15, 7, 14, 11, 20], tengah: [0, 4] },
          ttd: { kiri: ttdKepsek(), kanan: ttdWali(st.kelas) } });
      } },
    { id: 'perangkat', judul: 'Perangkat Ajar ke Word', ikon: 'perangkat', format: ['docx', 'pdf'], desk: 'Ubah isi perangkat ajar (modul, ATP, RPP, LKPD, …) menjadi dokumen berkop.', guru: true,
      form: function (st) { return f('Perangkat ajar', '<select class="in" name="perangkatId" id="g-pa"><option value="">Memuat…</option></select>', 'Hanya perangkat yang memiliki isi tertulis.', 'penuh'); },
      siapForm: function (el, st) { Q('perangkat.list', { taId: S.ta }).then(function (d) { var sel = $('#g-pa', el); if (sel) sel.innerHTML = opsi(d.filter(function (p) { return p.isi; }), st.perangkatId, d.some(function (p) { return p.isi; }) ? '— pilih —' : 'Belum ada perangkat berisi teks', function (p) { return p.jenis + ' · ' + p.judul; }); }); },
      data: function () { return Promise.all([Q('perangkat.list', { taId: S.ta })]); },
      susun: function (st, h) {
        var p = h[0].filter(function (x) { return x.id === st.perangkatId; })[0]; if (!p) throw new Error('Pilih perangkat ajar.');
        return buatDok({ judul: p.jenis.toUpperCase(), sub: p.judul, identitas: null,
          bagian: [{ identitas: [['Satuan pendidikan', R().pengaturan.sekolah || ''], ['Mata pelajaran', p.mapelId ? namaMapel(p.mapelId) : '-'], ['Kelas / fase', p.tingkat || '-'], ['Semester', semLabel(p.semester)], ['Tahun ajaran', namaTA()], ['Penyusun', namaGuru(p.pemilikId)]] }, { teks: p.isi }],
          ttd: { kiri: ttdKepsek(), kanan: { jabatan: 'Guru Mata Pelajaran', nama: namaGuru(p.pemilikId), nip: (guru(p.pemilikId) || {}).nip || (p.pemilikId === me().id ? me().nip : '') } } });
      } },
    { id: 'modul-ajar', judul: 'Template Modul Ajar', ikon: 'generator', format: ['docx', 'pdf'], desk: 'Kerangka modul ajar Kurikulum Merdeka dengan identitas terisi otomatis.', guru: true,
      form: function (st) { return f('Mata pelajaran', '<select class="in" name="mapel">' + opsi(R().mapel.filter(function (m) { return m.aktif; }), st.mapel || (pengampuSaya()[0] || {}).mapelId) + '</select>') + f('Kelas / fase', '<input class="in" name="fase" value="' + esc(st.fase || 'X / Fase E') + '">') + f('Topik / materi', '<input class="in" name="topik" value="' + esc(st.topik || '') + '" placeholder="mis. Hukum Newton">', '', 'penuh') + f('Alokasi waktu', '<input class="in" name="alokasi" value="' + esc(st.alokasi || '2 × 45 menit') + '">'); },
      data: function () { return Promise.resolve([]); },
      susun: function (st) {
        return buatDok({ judul: 'MODUL AJAR', sub: (st.topik || 'Topik') + ' · ' + namaMapel(st.mapel),
          bagian: [{ h: 'A. Informasi Umum', identitas: [['Penyusun', me().nama], ['Satuan pendidikan', R().pengaturan.sekolah || ''], ['Tahun ajaran', namaTA()], ['Mata pelajaran', namaMapel(st.mapel)], ['Kelas / fase', st.fase || ''], ['Alokasi waktu', st.alokasi || '']] },
            { teks: HAL.KERANGKA['Modul Ajar'].replace(/^# A\. Informasi Umum[\s\S]*?(?=# B\.)/, '') }],
          ttd: { kiri: ttdKepsek(), kanan: ttdSaya() } });
      } },
    { id: 'jadwal', judul: 'Jadwal Mengajar', ikon: 'kalender', format: ['pdf', 'xlsx'], desk: 'Jadwal mingguan semester berjalan.',
      form: function () { return '<p class="bantu penuh">Jadwal ' + (lihatSemua() ? 'seluruh guru' : 'Anda') + ' untuk semester ' + semLabel().toLowerCase() + ' TA ' + esc(namaTA()) + '.</p>'; },
      data: function () { return Promise.all([Q('jadwal.list', { taId: S.ta, semester: S.sem })]); },
      susun: function (st, h) {
        var j = h[0];
        return buatDok({ judul: 'JADWAL MENGAJAR', sub: 'Semester ' + semLabel() + ' · TA ' + namaTA(), namaLembar: 'Jadwal',
          tabel: { kepala: ['Hari', 'Waktu', 'Kelas', 'Mata Pelajaran', 'Guru', 'Ruang'], baris: j.map(function (x) { return [HARI[+x.hari], x.mulai + '–' + x.selesai, namaKelas(x.kelasId), namaMapel(x.mapelId), namaGuru(x.guruId), x.ruang || '']; }), lebar: [12, 16, 12, 28, 22, 10], tengah: [1] },
          ttd: { kiri: null, kanan: ttdKepsek() } });
      } }
  ];
  var LABEL_F = { pdf: ['PDF', 'cetak', 'Buka dialog cetak → Simpan sebagai PDF'], docx: ['Word', 'berkas', 'Dokumen .docx yang masih bisa diedit'], xlsx: ['Excel', 'unduh', 'Tabel .xlsx untuk diolah'] };
  function templatTerlihat() {
    return TEMPLAT.filter(function (t) {
      if (t.wali && !(lihatSemua() || kelasWaliSaya().length)) return false;
      if (t.guru && !(adm() || punya('guru'))) return false;
      return true;
    });
  }

  Router.daftar('generator', {
    judul: 'Generator Dokumen',
    render: function (ctx) {
      var st = ctx.st; st.p = st.p || {}; st.langkah = st.langkah || 1;
      var daftar = templatTerlihat(), t = daftar.filter(function (x) { return x.id === st.templat; })[0];
      if (!t) st.langkah = 1;
      var p = st.p;
      if (t && !p.kelas && t.butuhKelas !== false) p.kelas = ((t.wali ? kelasWaliTerlihat() : kelasSaya())[0] || {}).id || '';
      var wiz = '<div class="wizard">' + [['1', 'Pilih template'], ['2', 'Pilih data'], ['3', 'Pratinjau & ekspor']].map(function (x, i) { var n = i + 1; return '<span class="' + (n === st.langkah ? 'on' : n < st.langkah ? 'ok' : '') + '"><i>' + (n < st.langkah ? '✓' : n) + '</i>' + x[1] + '</span>'; }).join('') + '</div>';
      var head = kepala('Generator Dokumen', 'Dokumen dibuat dari data yang sudah tersimpan — tanpa mengetik ulang.') + wiz;
      if (st.langkah === 1) {
        ctx.el.innerHTML = head + '<div class="templat">' + daftar.map(function (x) {
          return '<button data-templat="' + x.id + '" class="' + (x.id === st.templat ? 'on' : '') + '"><span style="display:flex;justify-content:space-between;align-items:center"><span class="ikon-kotak">' + ik(x.ikon) + '</span><span class="chips">' + x.format.map(function (fm) { return '<span class="ft ' + (fm === 'pdf' ? 'pdf' : fm === 'docx' ? 'doc' : 'xls') + '">' + LABEL_F[fm][0].toUpperCase() + '</span>'; }).join('') + '</span></span><b>' + esc(x.judul) + '</b><small>' + esc(x.desk) + '</small></button>';
        }).join('') + '</div>';
        ctx.on('click', '[data-templat]', function (e, b) { st.templat = b.getAttribute('data-templat'); st.langkah = 2; st.p = Object.assign({}, st.p, { siswa: '' }); Router.tampilkan(true); });
        return;
      }
      if (st.langkah === 2) {
        ctx.el.innerHTML = head + '<div class="kartu"><div class="kartu-h"><div><h2>' + esc(t.judul) + '</h2><p>' + esc(t.desk) + '</p></div></div><form class="fg" id="g-form" onsubmit="return false">' + t.form(p) + '</form>' +
          '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:18px;flex-wrap:wrap">' + tombol('Kembali', 'kiri', '', 'data-kembali') + tombol('Lihat pratinjau', 'lihat', 'utama', 'data-lanjut') + '</div></div>';
        var fm = $('#g-form', ctx.el);
        if (t.siapForm) t.siapForm(fm, p);
        var kSel = $('[name=kelas]', fm); if (kSel) kSel.onchange = function () { Object.assign(p, bacaForm(fm)); p.siswa = ''; p.mapel = ''; Router.tampilkan(true); };
        ctx.on('click', '[data-kembali]', function () { st.langkah = 1; Router.tampilkan(true); });
        ctx.on('click', '[data-lanjut]', function () { Object.assign(p, bacaForm(fm)); if (t.butuhKelas !== false && $('[name=kelas]', fm) && !p.kelas) { tandaiSalah(fm, { kelas: 'Pilih kelas.' }); return; } st.langkah = 3; Router.tampilkan(true); });
        return;
      }
      return t.data(p).then(function (h) {
        if (ctx.basi()) return;
        var dok;
        try { dok = t.susun(p, h); } catch (e) { ctx.el.innerHTML = head + '<div class="kartu">' + kosong('peringatan', 'Dokumen belum bisa dibuat', esc(e.message), tombol('Kembali', 'kiri', '', 'data-kembali')) + '</div>'; ctx.on('click', '[data-kembali]', function () { st.langkah = 2; Router.tampilkan(true); }); return; }
        st.format = t.format.indexOf(st.format) > -1 ? st.format : t.format[0];
        ctx.el.innerHTML = head + '<div class="g g-7-5"><div class="kartu p0"><div class="kartu-h" style="padding-bottom:12px"><div><h2>Pratinjau</h2><p>' + esc(t.judul) + '</p></div></div><div class="pratinjau"><div class="kertas' + (dok.lanskap ? ' lanskap' : '') + '"><style>.kertas table{width:100%;border-collapse:collapse}.kertas th,.kertas td{border:1px solid #888;padding:3px 5px;font-size:10pt;vertical-align:top}.kertas th{background:#DCE6F1}.kertas .c{text-align:center}.kertas .kop{display:flex;align-items:center;gap:12px;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:12px}.kertas .kop img{width:60px;height:60px;object-fit:contain}.kertas .kop div{flex:1;text-align:center}.kertas .kop b{font-size:15pt;display:block}.kertas h1{font-size:13pt;text-align:center;margin:4px 0}.kertas h2{font-size:12pt;margin:12px 0 6px}.kertas .sub{text-align:center;margin-bottom:10px}.kertas .id td{border:0;padding:1px 4px}.kertas .ttd{display:flex;justify-content:space-between;margin-top:24px}.kertas .ttd div{width:45%;text-align:center}.kertas .ttd .n{margin-top:56px;font-weight:bold;text-decoration:underline}.kertas .rendah{color:#B42318;font-weight:bold}.kertas .kecil td,.kertas .kecil th{font-size:8.5pt;padding:2px}</style>' + dok.html + '</div></div></div>' +
          '<div class="kartu" style="align-self:start;position:sticky;top:calc(var(--top-h) + 16px)"><h2 style="margin-bottom:12px">Format</h2><div class="daftar">' + t.format.map(function (fm) {
            return '<label class="item" style="cursor:pointer' + (st.format === fm ? ';border-color:var(--primary)' : '') + '"><input type="radio" name="fmt" value="' + fm + '"' + (st.format === fm ? ' checked' : '') + ' style="margin-top:3px;accent-color:var(--primary)"><div class="isi-item"><b>' + LABEL_F[fm][0] + '</b><small>' + LABEL_F[fm][2] + '</small></div>' + ik(LABEL_F[fm][1]) + '</label>';
          }).join('') + '</div>' +
          '<label class="cek" style="margin-top:12px"' + (st.format === 'pdf' ? ' hidden' : '') + ' id="lbl-arsip"><input type="checkbox" id="g-arsip"' + (st.arsip ? ' checked' : '') + '> Simpan salinan ke Dokumen & Arsip</label>' +
          '<div style="display:grid;gap:8px;margin-top:16px">' + tombol('Buat dokumen', 'unduh', 'utama', 'data-buat') + tombol('Ubah data', 'kiri', '', 'data-kembali') + tombol('Template lain', 'generator', 'hantu', 'data-awal') + '</div></div></div>';
        ctx.on('change', 'input[name=fmt]', function (e, i) { st.format = i.value; $$('label.item', ctx.el).forEach(function (l) { l.style.borderColor = $('input', l).checked ? 'var(--primary)' : ''; }); $('#lbl-arsip', ctx.el).hidden = st.format === 'pdf'; });
        ctx.on('change', '#g-arsip', function (e, i) { st.arsip = i.checked; });
        ctx.on('click', '[data-kembali]', function () { st.langkah = 2; Router.tampilkan(true); });
        ctx.on('click', '[data-awal]', function () { st.langkah = 1; Router.tampilkan(true); });
        ctx.on('click', '[data-buat]', function (e, b) {
          var kategori = st.arsip && st.format !== 'pdf' ? (t.wali ? 'Administrasi Wali Kelas' : 'Administrasi Guru') : null;
          sibuk(b, keluarkan(dok, st.format, t.judul + (p.kelas && kelas(p.kelas) ? ' ' + namaKelas(p.kelas) : ''), kategori)).then(function () { if (st.format !== 'pdf') Toast.tampil(LABEL_F[st.format][0] + ' berhasil dibuat.'); }, Toast.galat);
        });
      });
    }
  });
  window.HAL.buatDok = buatDok; window.HAL.keluarkan = keluarkan;
})();
