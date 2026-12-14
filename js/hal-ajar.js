/* SIGMA — administrasi pembelajaran: Jurnal Mengajar, Absensi (input & rekap), Nilai (input, rekap, leger). */
(function () {
  'use strict';
  function roster(siswa, kelasId) {
    return siswa.filter(function (s) { return s.kelasId === kelasId; }).sort(function (a, b) { return (+a.noAbsen || 999) - (+b.noAbsen || 999) || urutNama(a, b); });
  }
  function bolehInput() { return !modeArsip() || adm(); }
  function mapelInput(kelasId) {                              // mapel yang boleh DIISI (mengajar) di kelas ini
    if (adm()) return mapelDiKelas(kelasId);
    var ids = {}; pengampuSaya().forEach(function (p) { if (p.kelasId === kelasId) ids[p.mapelId] = 1; });
    return R().mapel.filter(function (m) { return ids[m.id]; }).sort(urutNama);
  }
  function waliDi(kelasId) { return adm() || kelasWaliSaya().some(function (k) { return k.id === kelasId; }); }
  function pemilihKelas(st, kelasDaftar, mapelDaftar, o) {
    o = o || {};
    return '<div class="kartu"><div class="fg ' + (o.tanggal || o.bulan ? 'fg3' : '') + '">' +
      f('Kelas', '<select class="in" id="p-kelas">' + opsi(kelasDaftar, st.kelas, kelasDaftar.length ? '' : '— belum ada kelas —') + '</select>') +
      f('Mata pelajaran', '<select class="in" id="p-mapel">' + (o.semua ? '<option value=""' + (!st.mapel ? ' selected' : '') + '>Semua mapel</option>' : '') + (o.harian ? '<option value="harian"' + (st.mapel === 'harian' ? ' selected' : '') + '>Harian (wali kelas)</option>' : '') + opsi(mapelDaftar, st.mapel) + '</select>') +
      (o.tanggal ? f('Tanggal', '<input class="in" type="date" id="p-tgl" value="' + esc(st.tgl) + '" max="' + iso() + '">') : '') +
      (o.bulan ? f('Bulan', '<input class="in" type="month" id="p-bulan" value="' + esc(st.bulan) + '">') : '') +
      '</div>' + (o.tanggal ? pitaTanggal(st.tgl) : '') + (o.ekstra || '') + '</div>';
  }
  /* Pita tanggal mingguan (Sen–Min) seperti di video: ketuk hari untuk berpindah tanggal; panah = minggu lain */
  function tglObj(s) { var p = String(s || iso()).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function tglIso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pitaTanggal(tgl) {
    var d = tglObj(tgl), hariIni = iso(), senin = new Date(d); senin.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var NAMA = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'], hari = [];
    for (var i = 0; i < 7; i++) { var x = new Date(senin); x.setDate(senin.getDate() + i); hari.push(x); }
    var depan = new Date(senin); depan.setDate(senin.getDate() + 7);
    return '<div class="pita-tgl" id="pita-tgl" style="margin-top:14px"><button type="button" class="btn-bulat" data-minggu="-7" aria-label="Minggu sebelumnya">' + ik('kiri', 'sm') + '</button><div class="hari7">' +
      hari.map(function (x, i) { var v = tglIso(x), nanti = v > hariIni; return '<button type="button" data-tgl="' + v + '"' + (nanti ? ' disabled' : '') + ' class="' + [v === tgl ? 'on' : '', v === hariIni ? 'ini' : '', i === 6 ? 'libur' : ''].join(' ') + '" aria-label="' + esc(fmtTgl(v, true)) + '"' + (nanti ? ' style="opacity:.4;cursor:not-allowed"' : '') + '><small>' + NAMA[i] + '</small><b>' + x.getDate() + '</b></button>'; }).join('') +
      '</div><button type="button" class="btn-bulat" data-minggu="7" aria-label="Minggu berikutnya"' + (tglIso(depan) > hariIni ? ' disabled style="opacity:.4"' : '') + '>' + ik('kanan', 'sm') + '</button></div>';
  }
  function ikatPemilih(ctx, ulang0) {
    var st = ctx.st, simpanan = JSON.stringify(st);
    var ulang = function () {
      var pesan = Router.penjaga && Router.penjaga();
      if (pesan && !confirm(pesan)) { Object.assign(st, JSON.parse(simpanan)); Router.tampilkan(true); return; }
      Router.penjaga = null; ulang0();
    };
    var k = $('#p-kelas', ctx.el), m = $('#p-mapel', ctx.el), t = $('#p-tgl', ctx.el), b = $('#p-bulan', ctx.el);
    if (k) k.onchange = function () { st.kelas = this.value; st.mapel = ''; st.pilih = ''; ulang(); };
    if (m) m.onchange = function () { st.mapel = this.value; st.pilih = ''; ulang(); };
    if (t) t.onchange = function () { st.tgl = this.value || iso(); ulang(); };
    if (b) b.onchange = function () { st.bulan = this.value; ulang(); };
    var pt = $('#pita-tgl', ctx.el);
    if (pt) pt.onclick = function (e) {
      var x = e.target.closest('button'); if (!x || x.disabled) return;
      if (x.hasAttribute('data-tgl')) { st.tgl = x.getAttribute('data-tgl'); ulang(); return; }
      if (x.hasAttribute('data-minggu')) { var d = tglObj(st.tgl); d.setDate(d.getDate() + +x.getAttribute('data-minggu')); var v = tglIso(d); st.tgl = v > iso() ? iso() : v; ulang(); }
    };
  }
  function tanpaKelas(judul) { return kepala(judul) + kosong('kelas', 'Belum ada kelas untuk Anda', adm() ? 'Buat kelas dan penugasan mengajar terlebih dulu.' : 'Minta admin menambahkan penugasan mengajar atau wali kelas untuk akun Anda.', adm() ? '<a class="btn utama kecil" href="#/kelas">Buka Kelas & Mapel</a>' : ''); }

  /* =================== JURNAL MENGAJAR =================== */
  function muatJurnal() { return [['jurnal.list', { taId: S.ta, semester: S.sem }], ['jadwal.list', { taId: S.ta, semester: S.sem }]]; }
  function hapusJurnal(j) {
    if (!j) return Promise.resolve(false);
    return konfirm('Hapus jurnal ' + namaMapel(j.mapelId) + ' · ' + namaKelas(j.kelasId) + ' tanggal ' + fmtTgl(j.tanggal) + '?', { bahaya: true, label: 'Hapus', detail: 'Data absensi pertemuan itu tidak ikut terhapus.' })
      .then(function (y) { if (!y) return false; return T('jurnal.hapus', { id: j.id, taId: S.ta }, { sesudah: muatJurnal() }).then(function () { Toast.tampil('Jurnal dihapus.'); Router.muatUlang(); }); });
  }
  /* Salin isi jurnal (tujuan, materi, kegiatan) ke jurnal baru, mis. untuk kelas paralel */
  function salinJurnal(j) { return { kelasId: j.kelasId, mapelId: j.mapelId, tujuan: j.tujuan, materi: j.materi, kegiatan: j.kegiatan, status: 'Final', salinan: true }; }
  function formJurnal(j, jadwal, jurnalAda) {
    j = j || {};
    var tgl = j.tanggal || iso(), saya = jadwal.filter(function (x) { return x.guruId === me().id || adm(); });
    var kelasD = adm() ? kelasTA() : kelasSaya().filter(function (k) { return mapelInput(k.id).length; });
    var sesiHari = function (t) { var h = hariKe(keTgl(t)); return saya.filter(function (x) { return +x.hari === h; }); };
    var milik = !j.id || j.guruId === me().id || adm();
    var html = '<form class="fg" onsubmit="return false">' +
      f('Tanggal *', '<input class="in" type="date" name="tanggal" value="' + esc(tgl) + '" max="' + iso() + '">') +
      f('Jadwal pada hari itu', '<select class="in" name="jadwalId" id="j-sesi"></select>', 'Memilih jadwal mengisi kelas, mapel, dan jam otomatis.') +
      f('Kelas *', '<select class="in" name="kelasId" id="j-kelas">' + opsi(kelasD, j.kelasId, '— pilih —') + '</select>') +
      f('Mata pelajaran *', '<select class="in" name="mapelId" id="j-mapel"></select>') +
      f('Jam ke / waktu', '<input class="in mono" name="jamKe" value="' + esc(j.jamKe) + '" placeholder="mis. 1–2 atau 07:00–08:30">') +
      f('Status', '<select class="in" name="status">' + opsi(['Final', 'Draf'], j.status || 'Final') + '</select>') +
      f('Tujuan pembelajaran', '<textarea class="in" name="tujuan" rows="2" placeholder="Peserta didik mampu …">' + esc(j.tujuan) + '</textarea>', '', 'penuh') +
      f('Materi / topik *', '<textarea class="in" name="materi" rows="2">' + esc(j.materi) + '</textarea>', '', 'penuh') +
      f('Kegiatan pembelajaran', '<textarea class="in" name="kegiatan" rows="3" placeholder="Pendahuluan, inti, penutup; metode/model yang dipakai">' + esc(j.kegiatan) + '</textarea>', '', 'penuh') +
      f('Catatan / kendala / tindak lanjut', '<textarea class="in" name="catatan" rows="2">' + esc(j.catatan) + '</textarea>', '', 'penuh') +
      '<div class="catatan info penuh">' + ik('absensi') + '<span>Angka kehadiran (H/S/I/A) terisi otomatis dari absensi pertemuan yang sama' + (j.id ? ': <b class="mono">H ' + (j.h || 0) + ' · S ' + (j.s || 0) + ' · I ' + (j.i || 0) + ' · A ' + (j.a || 0) + '</b>' : '') + '.</span></div></form>';
    Modal.buka({ judul: j.id ? (milik ? 'Ubah jurnal mengajar' : 'Jurnal mengajar') : j.salinan ? 'Salin jurnal' : 'Jurnal mengajar baru', sub: j.salinan ? 'Isi materi disalin. Pilih tanggal, kelas, dan jadwal yang baru.' : '', ukuran: 'lebar', isi: html,
      siap: function (h) {
        var b = h.badan, iT = $('[name=tanggal]', b), iS = $('#j-sesi', b), iK = $('#j-kelas', b), iM = $('#j-mapel', b), iJ = $('[name=jamKe]', b);
        var isiMapel = function (pilih) { iM.innerHTML = opsi(iK.value ? mapelInput(iK.value) : [], pilih, '— pilih —'); };
        var isiSesi = function (pilih) { var s = sesiHari(iT.value); iS.innerHTML = '<option value="">— tanpa jadwal —</option>' + s.map(function (x) { return '<option value="' + x.id + '"' + (x.id === pilih ? ' selected' : '') + '>' + x.mulai + '–' + x.selesai + ' · ' + esc(namaKelas(x.kelasId)) + ' · ' + esc(namaMapel(x.mapelId)) + '</option>'; }).join(''); };
        isiSesi(j.jadwalId); isiMapel(j.mapelId);
        iT.onchange = function () { isiSesi(''); };
        iK.onchange = function () { isiMapel(''); };
        iS.onchange = function () { var x = saya.filter(function (z) { return z.id === iS.value; })[0]; if (!x) return; iK.value = x.kelasId; isiMapel(x.mapelId); if (!iJ.value) iJ.value = x.mulai + '–' + x.selesai; };
        if (!j.id && j.jadwalId) iS.onchange();
        if (!milik) $$('input,select,textarea', b).forEach(function (e) { e.disabled = true; });
      },
      tombol: !milik ? [{ label: 'Tutup' }] : (j.id ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusJurnal(j); } }] : [])
        .concat([{ label: 'Batal' }, { label: 'Simpan jurnal', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
          var d = bacaForm(h.badan);
          if (!d.kelasId) { tandaiSalah(h.badan, { kelasId: 'Pilih kelas.' }); return false; }
          if (!d.mapelId) { tandaiSalah(h.badan, { mapelId: 'Pilih mata pelajaran.' }); return false; }
          if (!d.materi && !d.tujuan) { tandaiSalah(h.badan, { materi: 'Isi materi atau tujuan pembelajaran.' }); return false; }
          return T('jurnal.simpan', Object.assign(d, { id: j.id, taId: S.ta, semester: S.sem }), { sesudah: muatJurnal() }).then(function () { Toast.tampil('Jurnal tersimpan.'); Router.muatUlang(); });
        } }]) });
  }
  function eksporJurnal(daftar, format) {
    var t = taDipilih() || {}, judul = 'JURNAL MENGAJAR GURU', sub = 'Semester ' + (S.sem === '2' ? 'Genap' : 'Ganjil') + ' Tahun Ajaran ' + (t.nama || '');
    var baris = daftar.slice().reverse().map(function (j, i) { return [i + 1, fmtTgl(j.tanggal), j.jamKe || '', namaKelas(j.kelasId), namaMapel(j.mapelId), j.tujuan || '', j.materi || '', j.kegiatan || '', 'H' + (j.h || 0) + ' S' + (j.s || 0) + ' I' + (j.i || 0) + ' A' + (j.a || 0), j.catatan || '']; });
    var kepalaK = ['No', 'Tanggal', 'Jam', 'Kelas', 'Mapel', 'Tujuan Pembelajaran', 'Materi', 'Kegiatan', 'Kehadiran', 'Catatan'];
    if (format === 'xlsx') return Ekspor.unduh(Ekspor.xlsx([{ nama: 'Jurnal', judul: [judul, sub, 'Guru: ' + me().nama], kolom: [5, 12, 10, 9, 18, 30, 26, 34, 16, 24].map(function (w, i) { return { label: kepalaK[i], lebar: w, tengah: i === 0 }; }), baris: baris }]), Ekspor.namaBerkas('Jurnal Mengajar ' + (t.nama || '')) + '.xlsx');
    Ekspor.cetak(Ekspor.kopHTML() + '<h1>' + judul + '</h1><div class="sub">' + esc(sub) + '<br>Guru: ' + esc(me().nama) + '</div><table class="kecil"><thead><tr>' + kepalaK.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead><tbody>' +
      baris.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (i === 0 ? ' class="c"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
      Ekspor.ttdHTML({ jabatan: 'Kepala Sekolah', nama: R().pengaturan.kepsek, nip: R().pengaturan.nipKepsek }, { jabatan: 'Guru Mata Pelajaran', nama: me().nama, nip: me().nip }), { judul: 'Jurnal Mengajar', lanskap: true });
  }

  Router.daftar('jurnal', {
    judul: 'Jurnal Mengajar', peran: ['admin', 'guru', 'wali', 'kepsek'], muat: muatJurnal,
    render: function (ctx) {
      return Promise.all(muatJurnal().map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
        if (ctx.basi()) return;
        var jurnal = h[0], jadwal = h[1], st = ctx.st, tulis = (adm() || punya('guru')) && bolehInput();
        var hariIni = iso(), hk = hariKe(), sudah = {};
        jurnal.forEach(function (j) { if (j.tanggal === hariIni) { sudah[j.jadwalId || ''] = 1; sudah[j.kelasId + '|' + j.mapelId] = 1; } });
        var tertunda = S.ta === R().taAktif ? jadwal.filter(function (x) { return +x.hari === hk && x.guruId === me().id && !sudah[x.id] && !sudah[x.kelasId + '|' + x.mapelId]; }) : [];
        var bulanAda = {}; jurnal.forEach(function (j) { bulanAda[j.tanggal.slice(0, 7)] = 1; });
        var saring = function () { return jurnal.filter(function (j) { return (!st.bulan || j.tanggal.slice(0, 7) === st.bulan) && (!st.kelas || j.kelasId === st.kelas) && (!st.mapel || j.mapelId === st.mapel); }); };
        ctx.el.innerHTML = kepala('Jurnal Mengajar', 'Catatan kegiatan pembelajaran semester ' + (S.sem === '2' ? 'genap' : 'ganjil') + ' · ' + jurnal.length + ' jurnal', tombol('Cetak / PDF', 'cetak', '', 'data-pdf') + tombol('Excel', 'unduh', '', 'data-xlsx') + (tulis ? tombol('Jurnal Baru', 'tambah', 'utama', 'data-baru') : '')) +
          (tertunda.length ? '<div class="kartu"><div class="kartu-h"><div><h2>Belum diisi hari ini</h2><p>Jadwal Anda hari ini yang belum punya jurnal</p></div></div><div class="g g3">' + tertunda.map(function (x) {
            return '<div class="item warn"><div class="ikon-kotak">' + ik('jurnal') + '</div><div class="isi-item"><b>' + esc(namaKelas(x.kelasId)) + ' · ' + esc(namaMapel(x.mapelId)) + '</b><small class="mono">' + x.mulai + '–' + x.selesai + '</small></div><button class="btn kecil utama" data-isi-jadwal="' + x.id + '">Isi jurnal ' + ik('kanan', 'sm') + '</button></div>';
          }).join('') + '</div></div>' : '') +
          '<div class="kartu p0"><div class="filter" style="padding:16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-j" placeholder="Cari materi, tujuan, catatan…" value="' + esc(st.q || '') + '"></div>' +
          '<select class="in" id="f-bulan" style="width:auto">' + opsi(Object.keys(bulanAda).sort().reverse().map(function (b) { return { id: b, nama: fmtBulan(b) }; }), st.bulan, 'Semua bulan') + '</select>' +
          '<select class="in" id="f-kelas" style="width:auto">' + opsi(kelasSaya(), st.kelas, 'Semua kelas') + '</select>' +
          '<select class="in" id="f-mapel" style="width:auto">' + opsi(R().mapel.filter(function (m) { return jurnal.some(function (j) { return j.mapelId === m.id; }); }), st.mapel, 'Semua mapel') + '</select></div><div id="tbl-j"></div></div>';
        var tbl = new Tabel({ st: st, data: saring(), satuan: 'jurnal', kartuHp: true, cari: function (j) { return [j.materi, j.tujuan, j.kegiatan, j.catatan, namaKelas(j.kelasId), namaMapel(j.mapelId)].join(' '); },
          kolom: [{ k: 'tanggal', label: 'Tanggal', utamaHp: true, render: function (j) { return '<b>' + esc(fmtTgl(j.tanggal)) + '</b><br><small class="bantu mono">' + esc(j.jamKe || '') + '</small>'; } },
            { k: 'kelasId', label: 'Kelas', labelHp: 'Kelas', sort: function (j) { return namaKelas(j.kelasId); }, render: function (j) { return esc(namaKelas(j.kelasId)); } },
            { k: 'mapelId', label: 'Mapel', labelHp: 'Mapel', sort: function (j) { return namaMapel(j.mapelId); }, render: function (j) { return esc(namaMapel(j.mapelId)); } },
            { k: 'materi', label: 'Materi / Tujuan', labelHp: 'Materi', render: function (j) { var t = j.materi || j.tujuan || ''; return esc(t.length > 90 ? t.slice(0, 88) + '…' : t); } },
            { k: 'h', label: 'Kehadiran', sort: false, render: function (j) { return j.h === '' && j.s === '' ? '<span class="bantu">belum absen</span>' : '<span class="mono" style="font-size:12px"><b class="st-H">H' + (j.h || 0) + '</b> <b class="st-S">S' + (j.s || 0) + '</b> <b class="st-I">I' + (j.i || 0) + '</b> <b class="st-A">A' + (j.a || 0) + '</b></span>'; } },
            { k: 'status', label: 'Status', render: function (j) { return chip(j.status || 'Final', j.status === 'Draf' ? 'warn' : 'ok'); } }]
            .concat(lihatSemua() ? [{ k: 'guruId', label: 'Guru', labelHp: 'Guru', sort: function (j) { return namaGuru(j.guruId); }, render: function (j) { return esc(namaGuru(j.guruId)); } }] : [])
            .concat([{ k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (j) {
              var milik = j.guruId === me().id || adm(), id = esc(j.id);
              return aksiBaris([
                { label: milik ? 'Ubah' : 'Lihat', ikon: milik ? 'edit' : 'lihat', attr: 'data-buka-j="' + id + '"', utama: true },
                milik ? { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-j="' + id + '"', utama: true, bahaya: true } : null,
                tulis ? { label: 'Salin ke jurnal baru', ikon: 'salin', attr: 'data-salin-j="' + id + '"' } : null,
                { label: 'Buka absensi pertemuan', ikon: 'absensi', attr: 'data-abs-j="' + id + '"' }]);
            } }]),
          klikBaris: function (j) { formJurnal(j, jadwal, jurnal); },
          kosong: kosong('jurnal', jurnal.length ? 'Tidak ada jurnal yang cocok' : 'Belum ada jurnal semester ini', tulis ? 'Isi jurnal setelah mengajar; angka kehadiran diambil dari absensi.' : '', tulis && !jurnal.length ? tombol('Jurnal baru', 'tambah', 'utama kecil', 'data-baru') : '') });
        $('#tbl-j', ctx.el).appendChild(tbl.el);
        $('#cari-j', ctx.el).oninput = debounce(function () { tbl.cari(this.value); }, 150);
        ['bulan', 'kelas', 'mapel'].forEach(function (k) { $('#f-' + k, ctx.el).onchange = function () { st[k] = this.value; st.hal = 1; tbl.atur(saring()); }; });
        ctx.on('click', '[data-baru]', function () { formJurnal({}, jadwal, jurnal); });
        ctx.on('click', '[data-buka-j]', function (e, b) { formJurnal(tbl.cariId(b.getAttribute('data-buka-j')), jadwal, jurnal); });
        ctx.on('click', '[data-hapus-j]', function (e, b) { hapusJurnal(tbl.cariId(b.getAttribute('data-hapus-j'))).catch(Toast.galat); });
        ctx.on('click', '[data-salin-j]', function (e, b) { var j = tbl.cariId(b.getAttribute('data-salin-j')); if (j) formJurnal(salinJurnal(j), jadwal, jurnal); });
        ctx.on('click', '[data-abs-j]', function (e, b) { var j = tbl.cariId(b.getAttribute('data-abs-j')); if (!j) return; Router.titip('absensi', { kelas: j.kelasId, mapel: j.mapelId, tgl: j.tanggal, jadwal: j.jadwalId || '' }); Router.ke('#/absensi'); });
        ctx.on('click', '[data-isi-jadwal]', function (e, b) { formJurnal({ jadwalId: b.getAttribute('data-isi-jadwal') }, jadwal, jurnal); });
        ctx.on('click', '[data-pdf]', function () { eksporJurnal(tbl.tersaring(), 'pdf'); });
        ctx.on('click', '[data-xlsx]', function () { eksporJurnal(tbl.tersaring(), 'xlsx'); });
        if (ctx.q.baru && tulis) ctx.nanti(function () { history.replaceState(null, '', '#/jurnal'); formJurnal({ jadwalId: ctx.q.jadwal || '' }, jadwal, jurnal); });
      });
    }
  });

  /* =================== ABSENSI =================== */
  function stAbsensi(ctx) {
    var st = ctx.st, kd = kelasSaya();
    if (ctx.q.kelas) { st.kelas = ctx.q.kelas; st.mapel = ctx.q.mapel || ''; st.jadwal = ctx.q.jadwal || ''; st.tgl = iso(); history.replaceState(null, '', '#/absensi' + (ctx.args[0] ? '/' + ctx.args[0] : '')); ctx.q = {}; }
    if (!st.kelas || !kd.some(function (k) { return k.id === st.kelas; })) st.kelas = (kd[0] || {}).id || '';
    var md = mapelInput(st.kelas), wali = waliDi(st.kelas);
    if (st.mapel === 'harian' && !wali) st.mapel = '';
    if (st.mapel !== 'harian' && !md.some(function (m) { return m.id === st.mapel; })) st.mapel = md.length ? md[0].id : (wali ? 'harian' : '');
    st.tgl = st.tgl || iso();
    st.bulan = st.bulan || iso().slice(0, 7);
    return st;
  }
  function payloadAbs(st) { return { taId: S.ta, tanggal: st.tgl, kelasId: st.kelas, mapelId: st.mapel === 'harian' ? '' : st.mapel }; }
  function muatAbsensi(q) {
    var st = { kelas: (kelasSaya()[0] || {}).id, tgl: iso() }; var md = st.kelas ? mapelInput(st.kelas) : []; st.mapel = md[0] ? md[0].id : 'harian';
    return st.kelas ? [['siswa.list', { taId: S.ta }], ['absensi.get', payloadAbs(st)]] : [['siswa.list', { taId: S.ta }]];
  }

  function renderInputAbsensi(ctx, siswa, rec) {
    var st = ctx.st, daftar = roster(siswa, st.kelas), tulis = bolehInput() && st.mapel !== '' && (st.mapel === 'harian' ? waliDi(st.kelas) : (mapelInput(st.kelas).some(function (m) { return m.id === st.mapel; }) || waliDi(st.kelas)));
    var status = {}, ket = {}, kotor = false, diubah = false;
    daftar.forEach(function (s) { status[s.id] = rec ? (rec.data[s.id] || '') : 'H'; ket[s.id] = rec ? (rec.ket[s.id] || '') : ''; });
    if (!rec && daftar.length) kotor = true;
    var bar = function () {
      var n = { H: 0, S: 0, I: 0, A: 0, '': 0 }; daftar.forEach(function (s) { n[status[s.id]]++; });
      $('#ringkas', ctx.el).innerHTML = '<span class="chip ok mono">H (Hadir): ' + n.H + '</span><span class="chip warn mono">S (Sakit): ' + n.S + '</span><span class="chip info mono">I (Izin): ' + n.I + '</span><span class="chip bad mono">A (Alpa): ' + n.A + '</span>' + (n[''] ? '<span class="chip mono">Belum: ' + n[''] + '</span>' : '');
      var k = $('#ket-simpan', ctx.el); if (k) { k.className = 'ket' + (kotor ? ' kotor' : ''); k.textContent = kotor ? (rec ? 'Ada perubahan yang belum disimpan' : 'Belum disimpan — semua ditandai Hadir') : 'Tersimpan · ' + (rec ? fmtWaktu(rec.diubah) : ''); }
    };
    var baris = daftar.map(function (s, i) {
      return '<tr data-sid="' + s.id + '"><td class="mono w1">' + (i + 1) + '</td><td class="mono hp-sembunyi">' + esc(s.nis || '') + '</td><td><b>' + esc(s.nama) + '</b><div class="ket-baris"' + (ket[s.id] ? '' : ' hidden') + '><input class="in kecil" data-ket placeholder="Keterangan (mis. surat dokter)" value="' + esc(ket[s.id]) + '" style="margin-top:6px;max-width:320px"' + (tulis ? '' : ' disabled') + '></div></td>' +
        '<td class="r" style="white-space:nowrap"><div class="hsia" role="radiogroup" aria-label="Status ' + esc(s.nama) + '">' + ['H', 'S', 'I', 'A'].map(function (x) { return '<button type="button" data-s="' + x + '" class="' + (status[s.id] === x ? 'on' : '') + '" role="radio" aria-checked="' + (status[s.id] === x) + '"' + (tulis ? '' : ' disabled') + '>' + x + '</button>'; }).join('') + '</div> ' +
        '<button type="button" class="btn hantu kecil ikon" data-buka-ket aria-label="Keterangan">' + ik('catatan', 'sm') + '</button></td></tr>';
    }).join('');
    var isi = daftar.length ? '<div class="kartu p0"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th class="hp-sembunyi">NIS</th><th>Nama Siswa</th><th class="r">Status Kehadiran</th></tr></thead><tbody>' + baris + '</tbody></table></div></div>' +
      (tulis ? '<div class="bar-simpan"><span id="ket-simpan" class="ket"></span><div style="display:flex;gap:8px;flex-wrap:wrap">' + (rec ? tombol('Hapus', 'hapus', 'bahaya', 'data-hapus-abs') : '') + tombol('Simpan Absensi', 'simpan', 'utama', 'data-simpan') + '</div></div>' : '')
      : kosong('siswa', 'Kelas ini belum memiliki siswa', 'Tambahkan siswa di menu Data Siswa.', adm() || waliDi(st.kelas) ? '<a class="btn kecil" href="#/siswa">Buka Data Siswa</a>' : '');
    $('#area-abs', ctx.el).innerHTML = isi;
    bar();
    Router.penjaga = function () { return diubah && $('#area-abs') ? 'Absensi belum disimpan. Tinggalkan halaman ini?' : null; };
    ctx.on('click', '.hsia button', function (e, b) {
      var sid = b.closest('tr').getAttribute('data-sid'); status[sid] = b.getAttribute('data-s'); kotor = true; diubah = true;
      $$('button', b.parentNode).forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      if (status[sid] !== 'H') { var kb = $('.ket-baris', b.closest('tr')); if (kb.hidden) kb.hidden = false; }
      bar();
    });
    ctx.on('click', '[data-buka-ket]', function (e, b) { var kb = $('.ket-baris', b.closest('tr')); kb.hidden = !kb.hidden; if (!kb.hidden) $('input', kb).focus(); });
    ctx.on('input', '[data-ket]', function (e, i) { ket[i.closest('tr').getAttribute('data-sid')] = i.value; kotor = true; diubah = true; bar(); });
    ctx.on('click', '[data-semua-hadir]', function () { daftar.forEach(function (s) { status[s.id] = 'H'; }); $$('.hsia button', ctx.el).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-s') === 'H'); }); kotor = true; diubah = true; bar(); });
    ctx.on('click', '[data-simpan]', function (e, b) {
      var data = {}; daftar.forEach(function (s) { if (status[s.id]) data[s.id] = status[s.id]; });
      if (!Object.keys(data).length) return Toast.tampil('Belum ada siswa yang diabsen.', 'bad');
      var p = Object.assign(payloadAbs(st), { semester: S.sem, jadwalId: st.jadwal || '', data: data, ket: ket });
      sibuk(b, T('absensi.simpan', p, { sesudah: [['siswa.list', { taId: S.ta }], ['absensi.get', payloadAbs(st)]] })).then(function (r) { kotor = false; diubah = false; Router.penjaga = null; Toast.tampil('Absensi tersimpan: ' + r.h + ' hadir, ' + (r.s + r.i + r.a) + ' tidak hadir.'); Router.muatUlang(); }, Toast.galat);
    });
    ctx.on('click', '[data-hapus-abs]', function () { konfirm('Hapus data absensi pertemuan ini?', { bahaya: true, label: 'Hapus' }).then(function (y) { if (y) T('absensi.hapus', { taId: S.ta, id: rec.id }, { sesudah: [['siswa.list', { taId: S.ta }], ['absensi.get', payloadAbs(st)]] }).then(function () { kotor = false; Toast.tampil('Absensi dihapus.'); Router.muatUlang(); }, Toast.galat); }); });
  }

  function renderRekapAbsensi(ctx, siswa, rk) {
    var st = ctx.st, daftar = roster(siswa, st.kelas), p = rk.pertemuan;
    var kolTgl = p.map(function (x) { var d = keTgl(x.tanggal); return '<th title="' + esc(fmtTgl(x.tanggal) + ' · ' + namaMapel(x.mapelId)) + '">' + d.getDate() + '<br><small style="font-weight:500">' + esc((mapel(x.mapelId) || {}).kode || (x.mapelId ? '' : 'H')) + '</small></th>'; }).join('');
    var baris = daftar.map(function (s, i) {
      var m = (rk.matriks || {})[s.id] || [], r = rk.siswa[s.id] || { H: 0, S: 0, I: 0, A: 0, persen: null };
      return '<tr><td>' + (i + 1) + '</td><td class="mono">' + esc(s.nis || '') + '</td><td style="white-space:nowrap"><b>' + esc(s.nama) + '</b></td>' + p.map(function (x, k) { var v = m[k] || ''; return '<td class="st-' + v + '"><b>' + (v === 'H' ? '•' : v) + '</b></td>'; }).join('') +
        '<td class="st-H">' + r.H + '</td><td class="st-S">' + r.S + '</td><td class="st-I">' + r.I + '</td><td class="st-A">' + r.A + '</td><td><b>' + (r.persen === null || r.persen === undefined ? '–' : r.persen + '%') + '</b></td></tr>';
    }).join('');
    $('#area-abs', ctx.el).innerHTML = daftar.length ? '<div class="kartu p0"><div class="kartu-h"><div><h2>Rekap ' + esc(fmtBulan(st.bulan)) + '</h2><p>' + p.length + ' pertemuan · • = hadir</p></div><div class="aksi" style="display:flex;gap:8px">' + tombol('Cetak / PDF', 'cetak', 'kecil', 'data-rk-pdf') + tombol('Excel', 'unduh', 'kecil', 'data-rk-xlsx') + '</div></div>' +
      '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl padat matriks"><thead><tr><th>No</th><th>NIS</th><th>Nama</th>' + kolTgl + '<th>H</th><th>S</th><th>I</th><th>A</th><th>%</th></tr></thead><tbody>' + baris + '</tbody></table></div></div>'
      : kosong('siswa', 'Kelas ini belum memiliki siswa');
    var judul = 'REKAP ABSENSI SISWA', sub = 'Kelas ' + namaKelas(st.kelas) + ' · ' + (st.mapel === 'harian' ? 'Absensi harian' : st.mapel ? namaMapel(st.mapel) : 'Semua mapel') + ' · ' + fmtBulan(st.bulan);
    var dataBaris = daftar.map(function (s, i) { var m = (rk.matriks || {})[s.id] || [], r = rk.siswa[s.id] || { H: 0, S: 0, I: 0, A: 0 }; return [i + 1, s.nis || '', s.nama].concat(p.map(function (x, k) { return m[k] || ''; })).concat([r.H, r.S, r.I, r.A, r.persen === undefined ? '' : r.persen]); });
    var kepalaK = ['No', 'NIS', 'Nama'].concat(p.map(function (x) { return String(keTgl(x.tanggal).getDate()); })).concat(['H', 'S', 'I', 'A', '%']);
    ctx.on('click', '[data-rk-xlsx]', function () { Ekspor.unduh(Ekspor.xlsx([{ nama: 'Rekap Absensi', judul: [judul, sub, R().pengaturan.sekolah || ''], kolom: kepalaK.map(function (k, i) { return { label: k, lebar: i === 2 ? 28 : i === 1 ? 12 : 5, tengah: i !== 2, teks: i === 1 }; }), baris: dataBaris }]), Ekspor.namaBerkas('Rekap Absensi ' + namaKelas(st.kelas) + ' ' + st.bulan) + '.xlsx'); });
    ctx.on('click', '[data-rk-pdf]', function () {
      Ekspor.cetak(Ekspor.kopHTML() + '<h1>' + judul + '</h1><div class="sub">' + esc(sub) + '</div><table class="kecil"><thead><tr>' + kepalaK.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead><tbody>' +
        dataBaris.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td class="' + (i === 2 ? '' : 'c') + (v === 'A' ? ' st-A' : '') + '">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
        Ekspor.ttdHTML({ jabatan: 'Kepala Sekolah', nama: R().pengaturan.kepsek, nip: R().pengaturan.nipKepsek }, { jabatan: st.mapel === 'harian' ? 'Wali Kelas' : 'Guru Mata Pelajaran', nama: me().nama, nip: me().nip }), { judul: 'Rekap Absensi', lanskap: p.length > 12 });
    });
  }

  Router.daftar('absensi', {
    judul: 'Absensi', peran: ['admin', 'guru', 'wali'], muat: muatAbsensi,
    render: function (ctx) {
      var kd = kelasSaya();
      if (!kd.length) { ctx.el.innerHTML = tanpaKelas('Absensi Siswa'); return; }
      var st = stAbsensi(ctx), tab = ctx.args[0] === 'rekap' ? 'rekap' : 'input';
      var tugas = [Q('siswa.list', { taId: S.ta })];
      if (tab === 'input' && st.mapel) tugas.push(Q('absensi.get', payloadAbs(st)));
      if (tab === 'rekap') tugas.push(Q('absensi.rekap', { taId: S.ta, semester: S.sem, kelasId: st.kelas, mapelId: st.mapel, bulan: st.bulan }));
      return Promise.all(tugas).then(function (h) {
        if (ctx.basi()) return;
        var md = mapelInput(st.kelas), wali = waliDi(st.kelas);
        var mdRekap = waliDi(st.kelas) || lihatSemua() ? mapelDiKelas(st.kelas) : md;
        ctx.el.innerHTML = kepala('Absensi Siswa', tab === 'input' ? 'Catat kehadiran per kelas dan mata pelajaran' : 'Rekap kehadiran per bulan', pil('tab', [['input', 'Input Absensi'], ['rekap', 'Rekap Bulanan']], tab)) +
          (tab === 'input' ? pemilihKelas(st, kd, md, { harian: wali, tanggal: true, ekstra: '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid var(--border);margin-top:16px;padding-top:14px"><div class="chips" id="ringkas"></div>' + (bolehInput() ? tombol('Tandai Semua Hadir', 'centang2', 'kecil', 'data-semua-hadir') : '') + '</div>' })
            : pemilihKelas(st, kd, mdRekap, { harian: wali || adm(), semua: true, bulan: true })) +
          (tab === 'input' && !md.length && !wali ? '<div class="catatan warn">' + ik('info') + '<span>Anda tidak tercatat mengajar di kelas ini. Pilih kelas lain atau minta admin menambah penugasan.</span></div>' : '') +
          '<div id="area-abs"></div>';
        ikatPemilih(ctx, function () { Router.tampilkan(true); });
        ctx.on('click', '[data-pil] button', function (e, b) { Router.penjaga = null; Router.ke('#/absensi' + (b.getAttribute('data-v') === 'rekap' ? '/rekap' : '')); });
        if (tab === 'input') { if (st.mapel) renderInputAbsensi(ctx, h[0], h[1]); else $('#area-abs', ctx.el).innerHTML = kosong('absensi', 'Pilih mata pelajaran'); }
        else renderRekapAbsensi(ctx, h[0], h[1]);
      });
    }
  });

  /* =================== NILAI =================== */
  function stNilai(ctx, tab) {
    var st = ctx.st, kd = tab === 'input' ? kelasSaya().filter(function (k) { return mapelInput(k.id).length; }) : kelasSaya();
    if (!st.kelas || !kd.some(function (k) { return k.id === st.kelas; })) st.kelas = (kd[0] || {}).id || '';
    var md = tab === 'input' ? mapelInput(st.kelas) : (waliDi(st.kelas) || lihatSemua() ? mapelDiKelas(st.kelas) : mapelInput(st.kelas));
    if (tab !== 'leger' && !md.some(function (m) { return m.id === st.mapel; })) st.mapel = (md[0] || {}).id || '';
    return { kd: kd, md: md };
  }
  function pNilai(st) { return { taId: S.ta, semester: S.sem, kelasId: st.kelas, mapelId: st.mapel }; }
  function muatNilai() {
    var k = kelasSaya().filter(function (x) { return mapelInput(x.id).length; })[0]; if (!k) return [];
    var m = mapelInput(k.id)[0]; return [['siswa.list', { taId: S.ta }], ['nilai.list', { taId: S.ta, semester: S.sem, kelasId: k.id, mapelId: m.id }]];
  }
  function kktpBawaan(mid) { var m = mapel(mid); return +(m && m.kktp ? m.kktp : R().pengaturan.kktpBawaan || 75); }

  function renderInputNilai(ctx, siswa, daftarNilai) {
    var st = ctx.st, daftar = roster(siswa, st.kelas), tulis = bolehInput() && mapelInput(st.kelas).some(function (m) { return m.id === st.mapel; });
    if (st.pilih && st.pilih !== 'baru' && !daftarNilai.some(function (n) { return n.id === st.pilih; })) st.pilih = '';
    if (!st.pilih) st.pilih = daftarNilai.length ? daftarNilai[daftarNilai.length - 1].id : 'baru';
    var n = st.pilih === 'baru' ? { jenis: R().pilihan.jenisNilai[0], tanggal: iso(), kktp: kktpBawaan(st.mapel), bobot: 1, data: {} } : daftarNilai.filter(function (x) { return x.id === st.pilih; })[0];
    var kotor = false;
    var rataDari = function (d) { var v = Object.keys(d).map(function (k) { return +d[k]; }).filter(function (x) { return !isNaN(x); }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : null; };
    var kiri = '<div class="kartu" style="padding:12px"><div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px 10px"><b>Penilaian</b>' + (tulis ? '<button class="btn kecil" data-pilih-n="baru">' + ik('tambah', 'sm') + 'Baru</button>' : '') + '</div><div class="pohon">' +
      (daftarNilai.length ? daftarNilai.slice().reverse().map(function (x) { var r = rataDari(x.data); return '<button data-pilih-n="' + x.id + '" class="' + (x.id === st.pilih ? 'on' : '') + '"><span style="display:grid;gap:1px;text-align:left"><b style="font-size:13.5px">' + esc(x.nama) + '</b><small class="bantu">' + esc(x.jenis) + ' · ' + esc(fmtTgl(x.tanggal)) + '</small></span><span class="n">' + (r === null ? '–' : r) + '</span></button>'; }).join('') : '<p class="bantu" style="padding:6px">Belum ada penilaian.</p>') +
      (st.pilih === 'baru' ? '<button class="on"><span><b>Penilaian baru</b></span></button>' : '') + '</div></div>';
    var kanan = !daftar.length ? kosong('siswa', 'Kelas ini belum memiliki siswa') : '<div class="kartu"><form class="fg fg3" id="f-nilai" onsubmit="return false">' +
      f('Nama penilaian *', '<input class="in" name="nama" value="' + esc(n.nama || '') + '" placeholder="mis. UH Bab 1"' + (tulis ? '' : ' disabled') + '>') +
      f('Jenis', '<select class="in" name="jenis"' + (tulis ? '' : ' disabled') + '>' + opsi(R().pilihan.jenisNilai.indexOf(n.jenis) > -1 ? R().pilihan.jenisNilai : R().pilihan.jenisNilai.concat([n.jenis]), n.jenis) + '</select>') +
      f('Tanggal', '<input class="in" type="date" name="tanggal" value="' + esc(n.tanggal) + '"' + (tulis ? '' : ' disabled') + '>') +
      f('KKTP', '<input class="in mono" type="number" name="kktp" min="0" max="100" value="' + esc(n.kktp) + '"' + (tulis ? '' : ' disabled') + '>') +
      f('Bobot', '<input class="in mono" type="number" name="bobot" min="0.1" max="10" step="0.1" value="' + esc(n.bobot) + '"' + (tulis ? '' : ' disabled') + '>', 'Untuk rata-rata tertimbang (mis. SAS = 2).') +
      '<div class="f"><span class="lbl-f">Ringkasan</span><div id="ringkas-n" class="chips" style="min-height:40px;align-items:center"></div></div></form></div>' +
      '<div class="kartu p0"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th class="hp-sembunyi">NIS</th><th>Nama Siswa</th><th class="c">Nilai</th><th class="hp-sembunyi">Keterangan</th></tr></thead><tbody>' +
      daftar.map(function (s, i) { var v = n.data[s.id]; return '<tr data-sid="' + s.id + '"><td class="mono w1">' + (i + 1) + '</td><td class="mono hp-sembunyi">' + esc(s.nis || '') + '</td><td><b>' + esc(s.nama) + '</b></td><td class="c"><input class="in nilai-in" data-nilai inputmode="decimal" value="' + (v === undefined ? '' : v) + '" aria-label="Nilai ' + esc(s.nama) + '"' + (tulis ? '' : ' disabled') + '></td><td class="bantu hp-sembunyi" data-pred></td></tr>'; }).join('') +
      '</tbody></table></div></div>' + (tulis ? '<div class="bar-simpan"><span class="ket" id="ket-n">' + (n.id ? 'Tersimpan · ' + esc(fmtWaktu(n.diubah)) : 'Penilaian baru — belum disimpan') + '</span><div style="display:flex;gap:8px;flex-wrap:wrap">' + (n.id ? tombol('Hapus', 'hapus', 'bahaya', 'data-hapus-n') : '') + tombol('Simpan Nilai', 'simpan', 'utama', 'data-simpan-n') + '</div></div>' : '');
    $('#area-n', ctx.el).innerHTML = '<div class="g g-side">' + kiri + '<div class="g">' + kanan + '</div></div>';
    var hitung = function () {
      var kk = +($('[name=kktp]', ctx.el) || {}).value || 75, vals = [], tuntas = 0;
      $$('tr[data-sid]', ctx.el).forEach(function (tr) {
        var inp = $('[data-nilai]', tr), raw = inp.value.replace(',', '.'), v = raw === '' ? null : Number(raw), salah = raw !== '' && (isNaN(v) || v < 0 || v > 100);
        inp.classList.toggle('err', salah); inp.classList.toggle('nilai-rendah', !salah && v !== null && v < kk);
        $('[data-pred]', tr).textContent = salah ? 'Harus 0–100' : v === null ? '' : (v >= kk ? 'Tuntas' : 'Belum tuntas');
        if (!salah && v !== null) { vals.push(v); if (v >= kk) tuntas++; }
      });
      var rr = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length * 10) / 10 : null;
      var el = $('#ringkas-n', ctx.el); if (el) el.innerHTML = chip('Rata ' + (rr === null ? '–' : angka(rr)), 'info') + chip('Maks ' + (vals.length ? Math.max.apply(null, vals) : '–')) + chip('Min ' + (vals.length ? Math.min.apply(null, vals) : '–')) + chip(tuntas + '/' + vals.length + ' tuntas', 'ok');
    };
    hitung();
    Router.penjaga = function () { return kotor && $('#f-nilai') ? 'Nilai belum disimpan. Tinggalkan halaman ini?' : null; };
    ctx.on('input', '[data-nilai], #f-nilai input', function () { kotor = true; var k = $('#ket-n', ctx.el); if (k) { k.className = 'ket kotor'; k.textContent = 'Ada perubahan yang belum disimpan'; } hitung(); });
    ctx.on('keydown', '[data-nilai]', function (e, i) { if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var semua = $$('[data-nilai]', ctx.el), k = semua.indexOf(i) + (e.key === 'ArrowUp' ? -1 : 1); if (semua[k]) { semua[k].focus(); semua[k].select(); } } });
    ctx.on('click', '[data-pilih-n]', function (e, b) {
      var v = b.getAttribute('data-pilih-n'); if (v === st.pilih) return;
      var lanjut = function () { kotor = false; Router.penjaga = null; st.pilih = v; Router.tampilkan(true); };
      if (kotor) konfirm('Perubahan nilai belum disimpan. Buang perubahan?', { label: 'Buang', bahaya: true }).then(function (y) { if (y) lanjut(); }); else lanjut();
    });
    ctx.on('click', '[data-simpan-n]', function (e, b) {
      var d = bacaForm($('#f-nilai', ctx.el)), data = {}, salah = false;
      if (!d.nama) { tandaiSalah($('#f-nilai', ctx.el), { nama: 'Isi nama penilaian.' }); return; }
      $$('tr[data-sid]', ctx.el).forEach(function (tr) { var raw = $('[data-nilai]', tr).value.replace(',', '.').trim(); if (raw === '') return; var v = Number(raw); if (isNaN(v) || v < 0 || v > 100) salah = true; else data[tr.getAttribute('data-sid')] = v; });
      if (salah) return Toast.tampil('Ada nilai di luar 0–100. Periksa isian bertanda merah.', 'bad');
      sibuk(b, T('nilai.simpan', Object.assign(d, pNilai(st), { id: n.id, data: data }), { sesudah: [['siswa.list', { taId: S.ta }], ['nilai.list', pNilai(st)]] })).then(function (r) { kotor = false; Router.penjaga = null; st.pilih = r.id; Toast.tampil('Nilai tersimpan (' + Object.keys(data).length + ' siswa).'); Router.muatUlang(); }, Toast.galat);
    });
    ctx.on('click', '[data-hapus-n]', function () { konfirm('Hapus penilaian "' + n.nama + '" beserta semua nilainya?', { bahaya: true, label: 'Hapus' }).then(function (y) { if (y) T('nilai.hapus', { taId: S.ta, id: n.id }, { sesudah: [['siswa.list', { taId: S.ta }], ['nilai.list', pNilai(st)]] }).then(function () { kotor = false; st.pilih = ''; Toast.tampil('Penilaian dihapus.'); Router.muatUlang(); }, Toast.galat); }); });
  }

  function tabelRekapMapel(st, siswa, rk) {
    var daftar = roster(siswa, st.kelas), pen = rk.penilaian || [], kk = rk.kktp[st.mapel] || kktpBawaan(st.mapel);
    var kepalaK = ['No', 'NIS', 'Nama'].concat(pen.map(function (p) { return p.nama; })).concat(['Rata-rata', 'Ketuntasan', 'Predikat']);
    var pred = function (v) { return v === null || v === undefined ? '' : v >= 86 ? 'Sangat Baik' : v >= 75 ? 'Baik' : v >= 65 ? 'Cukup' : 'Perlu Bimbingan'; };
    var baris = daftar.map(function (s, i) { var r = (rk.siswa[s.id] || {}).perMapel || {}, v = r[st.mapel]; return [i + 1, s.nis || '', s.nama].concat(pen.map(function (p) { return p.data[s.id] === undefined ? '' : p.data[s.id]; })).concat([v === undefined ? '' : v, v === undefined ? '' : v >= kk ? 'Tuntas' : 'Belum', pred(v)]); });
    return { kepala: kepalaK, baris: baris, kktp: kk, pen: pen };
  }
  function tabelLeger(st, siswa, rk) {
    var daftar = roster(siswa, st.kelas), mp = rk.mapel.map(mapel).filter(Boolean).sort(function (a, b) { return (+a.urut || 99) - (+b.urut || 99); });
    var kepalaK = ['No', 'NIS', 'Nama'].concat(mp.map(function (m) { return m.kode || m.nama; })).concat(['Rata-rata', 'Peringkat']);
    var baris = daftar.map(function (s, i) { var r = rk.siswa[s.id] || {}; return [i + 1, s.nis || '', s.nama].concat(mp.map(function (m) { var v = (r.perMapel || {})[m.id]; return v === undefined ? '' : v; })).concat([r.rata === null || r.rata === undefined ? '' : r.rata, r.peringkat || '']); });
    return { kepala: kepalaK, baris: baris, mapel: mp };
  }
  function tabelHTML(t, rendah) {
    return '<div class="tbl-wrap"><table class="tbl padat"><thead><tr>' + t.kepala.map(function (k, i) { return '<th class="' + (i > 2 ? 'c' : '') + '">' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.baris.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td class="' + (i === 1 ? 'mono' : i > 2 ? 'c mono' : '') + (rendah && typeof v === 'number' && i > 2 && v < rendah ? ' nilai-rendah' : '') + '">' + (i === 2 ? '<b>' + esc(v) + '</b>' : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function eksporTabel(t, judul, sub, nama, format, ttdKanan) {
    if (format === 'xlsx') return Ekspor.unduh(Ekspor.xlsx([{ nama: judul.slice(0, 30), judul: [judul, sub, R().pengaturan.sekolah || ''], kolom: t.kepala.map(function (k, i) { return { label: k, lebar: i === 2 ? 28 : i === 1 ? 12 : i === 0 ? 5 : Math.max(8, Math.min(16, k.length + 2)), tengah: i !== 2, teks: i === 1 }; }), baris: t.baris }]), Ekspor.namaBerkas(nama) + '.xlsx');
    Ekspor.cetak(Ekspor.kopHTML() + '<h1>' + esc(judul) + '</h1><div class="sub">' + esc(sub) + '</div><table class="' + (t.kepala.length > 10 ? 'kecil' : '') + '"><thead><tr>' + t.kepala.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.baris.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td class="' + (i === 2 ? '' : 'c') + '">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
      Ekspor.ttdHTML({ jabatan: 'Kepala Sekolah', nama: R().pengaturan.kepsek, nip: R().pengaturan.nipKepsek }, ttdKanan), { judul: judul, lanskap: t.kepala.length > 9 });
  }

  Router.daftar('nilai', {
    judul: 'Nilai', peran: ['admin', 'guru', 'wali', 'kepsek'], muat: muatNilai,
    render: function (ctx) {
      var tab = ['rekap', 'leger'].indexOf(ctx.args[0]) > -1 ? ctx.args[0] : (lihatSemua() && !pengampuSaya().length && !adm() ? 'rekap' : 'input');
      if (tab === 'input' && !adm() && !pengampuSaya().length) tab = 'rekap';
      var st = ctx.st, o = stNilai(ctx, tab);
      if (!o.kd.length) { ctx.el.innerHTML = tanpaKelas('Nilai'); return; }
      var tugas = [Q('siswa.list', { taId: S.ta })];
      if (tab === 'input' && st.mapel) tugas.push(Q('nilai.list', pNilai(st)));
      if (tab === 'rekap' && st.mapel) tugas.push(Q('nilai.rekap', pNilai(st)));
      if (tab === 'leger') tugas.push(Q('nilai.rekap', { taId: S.ta, semester: S.sem, kelasId: st.kelas }));
      return Promise.all(tugas).then(function (h) {
        if (ctx.basi()) return;
        var bisaInput = adm() || pengampuSaya().length > 0;
        var tabDaftar = (bisaInput ? [['input', 'Input Nilai']] : []).concat([['rekap', 'Rekap per Mapel'], ['leger', 'Leger Kelas']]);
        ctx.el.innerHTML = kepala('Nilai & Rekapitulasi', 'Semester ' + (S.sem === '2' ? 'genap' : 'ganjil') + ' · rata-rata tertimbang otomatis', pil('tab', tabDaftar, tab)) +
          pemilihKelas(st, o.kd, tab === 'leger' ? [] : o.md, tab === 'leger' ? { ekstra: '' } : {}) + '<div id="area-n"></div>';
        if (tab === 'leger') { var pm = $('#p-mapel', ctx.el); if (pm) pm.closest('.f').hidden = true; }
        ikatPemilih(ctx, function () { Router.tampilkan(true); });
        ctx.on('click', '[data-pil] button', function (e, b) { Router.penjaga = null; var v = b.getAttribute('data-v'); Router.ke('#/nilai' + (v === 'input' ? '' : '/' + v)); });
        var area = $('#area-n', ctx.el), ta = (taDipilih() || {}).nama || '', sem = S.sem === '2' ? 'Genap' : 'Ganjil';
        if (tab === 'input') { if (st.mapel) renderInputNilai(ctx, h[0], h[1]); else area.innerHTML = kosong('nilai', 'Tidak ada mapel yang Anda ampu di kelas ini'); return; }
        if (tab === 'rekap') {
          if (!st.mapel) { area.innerHTML = kosong('nilai', 'Pilih mata pelajaran'); return; }
          var t = tabelRekapMapel(st, h[0], h[1]);
          area.innerHTML = '<div class="kartu p0"><div class="kartu-h"><div><h2>Rekap ' + esc(namaMapel(st.mapel)) + ' · ' + esc(namaKelas(st.kelas)) + '</h2><p>' + t.pen.length + ' penilaian · KKTP ' + t.kktp + '</p></div><div style="display:flex;gap:8px">' + tombol('Cetak / PDF', 'cetak', 'kecil', 'data-e="pdf"') + tombol('Excel', 'unduh', 'kecil', 'data-e="xlsx"') + '</div></div><div style="margin-top:12px">' +
            (t.pen.length ? tabelHTML(t, t.kktp) : kosong('nilai', 'Belum ada penilaian untuk mapel ini')) + '</div></div>';
          ctx.on('click', '[data-e]', function (e, b) { eksporTabel(t, 'REKAP NILAI ' + namaMapel(st.mapel).toUpperCase(), 'Kelas ' + namaKelas(st.kelas) + ' · Semester ' + sem + ' · TA ' + ta + ' · KKTP ' + t.kktp, 'Rekap Nilai ' + namaMapel(st.mapel) + ' ' + namaKelas(st.kelas), b.getAttribute('data-e'), { jabatan: 'Guru Mata Pelajaran', nama: me().nama, nip: me().nip }); });
          return;
        }
        var lg = tabelLeger(st, h[0], h[1]);
        area.innerHTML = '<div class="kartu p0"><div class="kartu-h"><div><h2>Leger Nilai ' + esc(namaKelas(st.kelas)) + '</h2><p>Rata-rata tertimbang per mapel · peringkat berdasarkan rata-rata seluruh mapel' + (waliDi(st.kelas) || lihatSemua() ? '' : ' (hanya mapel yang Anda ampu)') + '</p></div><div style="display:flex;gap:8px">' + tombol('Cetak / PDF', 'cetak', 'kecil', 'data-e="pdf"') + tombol('Excel', 'unduh', 'kecil', 'data-e="xlsx"') + '</div></div><div style="margin-top:12px">' +
          (lg.mapel.length ? tabelHTML(lg, +R().pengaturan.kktpBawaan || 75) : kosong('nilai', 'Belum ada nilai di kelas ini')) + '</div></div>';
        ctx.on('click', '[data-e]', function (e, b) { var k = kelas(st.kelas) || {}; eksporTabel(lg, 'LEGER NILAI SISWA', 'Kelas ' + namaKelas(st.kelas) + ' · Semester ' + sem + ' · TA ' + ta, 'Leger ' + namaKelas(st.kelas), b.getAttribute('data-e'), { jabatan: 'Wali Kelas', nama: namaGuru(k.waliId), nip: (guru(k.waliId) || {}).nip }); });
      });
    }
  });

  window.HAL.roster = roster; window.HAL.tabelLeger = tabelLeger; window.HAL.tabelRekapMapel = tabelRekapMapel; window.HAL.mapelInput = mapelInput;
})();
