/* SIGMA — data induk: Data Siswa (+ impor), Kelas & Mapel & Penugasan, Tahun Ajaran & Jadwal. */
(function () {
  'use strict';
  var AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];
  var STATUS = ['Aktif', 'Lulus', 'Pindah', 'Keluar'];
  var TINGKAT = ['X', 'XI', 'XII'];
  function kelasTerlihat() { return lihatSemua() ? kelasTA() : kelasSaya(); }
  function bolehUbahSiswa(s) { return adm() || (punya('wali') && kelasWaliSaya().some(function (k) { return k.id === (s ? s.kelasId : ''); })); }

  /* =================== DATA SISWA =================== */
  function muatSiswa() { return [['siswa.list', { taId: S.ta }]]; }

  function formSiswa(s, siswaSemua) {
    s = s || {};
    var kelasOpsi = adm() ? kelasTA() : kelasWaliSaya();
    var html = '<form class="fg" onsubmit="return false">' +
      '<div class="seksi-f">Identitas</div>' +
      f('NIS', '<input class="in mono" name="nis" value="' + esc(s.nis) + '" inputmode="numeric">') +
      f('NISN', '<input class="in mono" name="nisn" value="' + esc(s.nisn) + '" inputmode="numeric">') +
      f('Nama lengkap *', '<input class="in" name="nama" value="' + esc(s.nama) + '" required autofocus>', '', 'penuh') +
      '<div class="f"><span class="lbl-f">Jenis kelamin</span><div style="display:flex;gap:16px;min-height:40px;align-items:center"><label class="cek"><input type="radio" name="jk" value="L"' + (s.jk === 'L' ? ' checked' : '') + '> Laki-laki</label><label class="cek"><input type="radio" name="jk" value="P"' + (s.jk === 'P' ? ' checked' : '') + '> Perempuan</label></div></div>' +
      f('Agama', '<select class="in" name="agama">' + opsi(AGAMA, s.agama, '— pilih —') + '</select>') +
      f('Tempat lahir', '<input class="in" name="tempatLahir" value="' + esc(s.tempatLahir) + '">') +
      f('Tanggal lahir', '<input class="in" type="date" name="tglLahir" value="' + esc(s.tglLahir) + '">') +
      '<div class="seksi-f">Kelas tahun ajaran ' + esc((taDipilih() || {}).nama || '') + '</div>' +
      f('Kelas', '<select class="in" name="kelasId">' + opsi(kelasOpsi, s.kelasId || (kelasOpsi.length === 1 ? kelasOpsi[0].id : ''), adm() ? '— belum ada kelas —' : '') + '</select>') +
      f('Status', '<select class="in" name="status">' + opsi(STATUS, s.status || 'Aktif') + '</select>') +
      '<div class="seksi-f">Kontak orang tua / wali</div>' +
      f('Nama orang tua / wali', '<input class="in" name="namaWali" value="' + esc(s.namaWali) + '">') +
      f('No. HP orang tua', '<input class="in mono" name="hpWali" value="' + esc(s.hpWali) + '" inputmode="tel">') +
      f('Alamat', '<textarea class="in" name="alamat" rows="2">' + esc(s.alamat) + '</textarea>', '', 'penuh') +
      f('Catatan', '<input class="in" name="catatan" value="' + esc(s.catatan) + '">', '', 'penuh') + '</form>';
    Modal.buka({
      judul: s.id ? 'Ubah data siswa' : 'Tambah siswa', ukuran: 'lebar', isi: html,
      tombol: (s.id && adm() ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusSiswa(s, true); } }] : []).concat([{ label: 'Batal' }, { label: s.id ? 'Simpan perubahan' : 'Simpan siswa', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
        var d = bacaForm(h.badan);
        if (!d.nama) { tandaiSalah(h.badan, { nama: 'Nama wajib diisi.' }); return false; }
        if (d.nis && siswaSemua.some(function (x) { return x.nis === d.nis && x.id !== s.id; })) { tandaiSalah(h.badan, { nis: 'NIS sudah dipakai siswa lain.' }); return false; }
        return T('siswa.simpan', Object.assign(d, { id: s.id, taId: S.ta }), { sesudah: muatSiswa() }).then(function () { Toast.tampil(s.id ? 'Data siswa diperbarui.' : 'Siswa ditambahkan.'); Router.muatUlang(); });
      } }])
    });
  }

  function hapusSiswa(s, dariForm) {
    if (!s) return false;
    var p = konfirm('Hapus ' + s.nama + ' dari database?', { bahaya: true, label: 'Hapus', detail: 'Nilai dan absensi lama tetap tersimpan, tetapi tidak lagi terhubung ke siswa ini. Untuk siswa lulus/pindah, ubah statusnya saja.' })
      .then(function (y) { if (!y) return false; return T('siswa.hapus', { ids: [s.id] }, { sesudah: muatSiswa() }).then(function () { Toast.tampil('Siswa dihapus.'); Router.muatUlang(); }); });
    return dariForm ? p : p.catch(Toast.galat);
  }

  /* ---------- Impor siswa ---------- */
  var SINONIM = {
    nis: /^(nis|no\.?\s*induk|nomor induk|nipd)$/, nisn: /^nisn$/, nama: /^(nama|nama lengkap|nama siswa|nama peserta didik|nama murid)$/,
    jk: /^(jk|l\/p|jenis kelamin|gender|kelamin)$/, tempatLahir: /^(tempat lahir|tmp lahir|tempat)$/, tglLahir: /^(tanggal lahir|tgl lahir|tgl\.? lahir|tanggal_lahir)$/,
    agama: /^agama$/, alamat: /^(alamat|alamat lengkap)$/, namaWali: /^(nama wali|nama orang tua|nama ortu|orang tua|nama ayah|nama ibu|wali)$/,
    hpWali: /^(hp|no\.? hp|no hp|telepon|telp|no\.? telp|whatsapp|wa|hp wali|hp orang tua|no\.? hp orang tua)$/, kelas: /^(kelas|rombel|rombongan belajar)$/, status: /^status$/
  };
  var LABEL_KOL = { nis: 'NIS', nisn: 'NISN', nama: 'Nama', jk: 'L/P', tempatLahir: 'Tempat lahir', tglLahir: 'Tgl lahir', agama: 'Agama', alamat: 'Alamat', namaWali: 'Nama wali', hpWali: 'HP wali', kelas: 'Kelas', status: 'Status' };
  function petaKolom(head) {
    var m = {};
    head.forEach(function (h, i) { var t = String(h).toLowerCase().replace(/[_*]/g, ' ').replace(/\s+/g, ' ').trim(); Object.keys(SINONIM).forEach(function (k) { if (m[k] === undefined && SINONIM[k].test(t)) m[k] = i; }); });
    return m;
  }
  function keBaris(tabel) {
    if (tabel.length < 2) throw new Error('Data minimal berisi baris judul kolom dan satu baris siswa.');
    var hi = 0; for (var i = 0; i < Math.min(8, tabel.length); i++) { if (Object.keys(petaKolom(tabel[i])).indexOf('nama') > -1) { hi = i; break; } }
    var peta = petaKolom(tabel[hi]);
    if (peta.nama === undefined) throw new Error('Kolom "Nama" tidak ditemukan. Pastikan baris pertama berisi judul kolom (NIS, Nama, L/P, …).');
    var rows = tabel.slice(hi + 1).map(function (r) { var o = {}; Object.keys(peta).forEach(function (k) { o[k] = String(r[peta[k]] === undefined ? '' : r[peta[k]]).trim(); }); if (o.tglLahir) o.tglLahir = normTgl(o.tglLahir); return o; }).filter(function (o) { return o.nama || o.nis; });
    return { rows: rows, kolom: Object.keys(peta) };
  }
  function normTgl(v) {
    v = Ekspor.serialKeTgl(v);
    var m = String(v).match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return String(v).slice(0, 10);
  }
  function unduhTemplatSiswa() {
    Ekspor.unduh(Ekspor.xlsx([{ nama: 'Data Siswa', kolom: [{ label: 'NIS', lebar: 12, teks: true }, { label: 'NISN', lebar: 14, teks: true }, { label: 'Nama', lebar: 30 }, { label: 'L/P', lebar: 6, tengah: true }, { label: 'Tempat Lahir', lebar: 16 }, { label: 'Tanggal Lahir', lebar: 14 }, { label: 'Agama', lebar: 10 }, { label: 'Kelas', lebar: 10 }, { label: 'Nama Wali', lebar: 22 }, { label: 'HP Wali', lebar: 15, teks: true }, { label: 'Alamat', lebar: 34 }],
      baris: [['0012026001', '0101234567', 'Contoh Nama Siswa', 'L', 'Tasikmalaya', '2010-05-17', 'Islam', (kelasTA()[0] || {}).nama || 'X-1', 'Nama Orang Tua', '081234567890', 'Jl. Contoh No. 1']] }]), 'Template impor siswa SIGMA.xlsx');
  }
  function imporSiswa() {
    var kelasOpsi = adm() ? kelasTA() : kelasWaliSaya(), data = null;
    var h = Modal.buka({
      judul: 'Impor data siswa', sub: 'Dari Excel (.xlsx), CSV, atau salin-tempel dari spreadsheet. Aman diulang: siswa dengan NIS sama diperbarui, bukan digandakan.', ukuran: 'lebar',
      isi: '<div class="unggah" id="zona-impor" tabindex="0">' + ik('unggah', 'lg') + '<b>Seret berkas ke sini atau klik untuk memilih</b><span>Format .xlsx atau .csv · baris pertama berisi judul kolom</span><input type="file" id="file-impor" accept=".xlsx,.csv,.txt" hidden></div>' +
        '<details><summary class="bantu" style="cursor:pointer">Atau tempel langsung dari Excel / Google Sheets</summary><textarea class="in mono" id="tempel-impor" rows="5" placeholder="Salin sel (termasuk baris judul) lalu tempel di sini" style="margin-top:8px"></textarea><button class="btn kecil" id="baca-tempel" style="margin-top:8px">Baca data tempelan</button></details>' +
        '<div class="fg">' + f('Masukkan ke kelas', '<select class="in" id="kelas-impor">' + opsi(kelasOpsi, kelasOpsi.length === 1 ? kelasOpsi[0].id : '', adm() ? '— sesuai kolom "Kelas" di berkas —' : '') + '</select>', 'Bila berkas punya kolom Kelas, nama kelas harus sama dengan di SIGMA.') +
        '<div class="f"><span class="lbl-f">Pilihan</span><label class="cek"><input type="checkbox" id="timpa-impor"> Timpa data yang sudah ada</label><small>Bila tidak dicentang, hanya kolom kosong yang diisi.</small></div></div>' +
        '<div id="pratinjau-impor"></div><button class="btn kecil hantu" id="templat-impor" style="justify-self:start">' + ik('unduh') + 'Unduh template Excel</button>',
      tombol: [{ label: 'Tutup' }, { label: 'Pindai dulu', ikon: 'cari', aksi: function () { return jalan(true); } }, { label: 'Jalankan impor', kelas: 'utama', ikon: 'unggah', aksi: function () { return jalan(false); } }]
    });
    var b = h.badan, zona = $('#zona-impor', b), inp = $('#file-impor', b);
    $('#templat-impor', b).onclick = unduhTemplatSiswa;
    zona.onclick = function () { inp.click(); };
    zona.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
    ['dragover', 'dragenter'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('seret'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function () { zona.classList.remove('seret'); }); });
    zona.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) baca(e.dataTransfer.files[0]); });
    inp.onchange = function () { if (inp.files[0]) baca(inp.files[0]); };
    $('#baca-tempel', b).onclick = function () { try { tampil(keBaris(Ekspor.csv($('#tempel-impor', b).value)), 'Data tempelan'); } catch (e) { Toast.galat(e); } };
    function baca(file) {
      var p = /\.xlsx$/i.test(file.name) ? Ekspor.xlsxBaca(file) : file.text().then(Ekspor.csv);
      p.then(function (t) { tampil(keBaris(t), file.name); }).catch(Toast.galat);
    }
    function tampil(hasil, sumber) {
      data = hasil;
      var cols = hasil.kolom;
      $('#pratinjau-impor', b).innerHTML = '<div class="catatan info">' + ik('info') + '<span><b>' + hasil.rows.length + ' baris</b> terbaca dari ' + esc(sumber) + '. Kolom dikenali: ' + cols.map(function (c) { return LABEL_KOL[c]; }).join(', ') + '.</span></div>' +
        '<div class="tbl-wrap" style="max-height:220px;border:1px solid var(--border)"><table class="tbl padat"><thead><tr>' + cols.map(function (c) { return '<th>' + LABEL_KOL[c] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        hasil.rows.slice(0, 6).map(function (r) { return '<tr>' + cols.map(function (c) { return '<td>' + esc(r[c]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    function jalan(dry) {
      if (!data) { Toast.tampil('Pilih berkas atau tempel data dulu.', 'bad'); return false; }
      var kelasId = $('#kelas-impor', b).value;
      if (!adm() && !kelasId) { Toast.tampil('Pilih kelas tujuan.', 'bad'); return false; }
      return T('siswa.impor', { taId: S.ta, kelasId: kelasId, rows: data.rows, dryRun: dry, timpa: $('#timpa-impor', b).checked }, dry ? {} : { sesudah: muatSiswa() }).then(function (r) {
        $('#pratinjau-impor', b).insertAdjacentHTML('afterbegin', '<div class="catatan ' + (dry ? 'info' : 'ok') + '">' + ik(dry ? 'cari' : 'centang') + '<span><b>' + (dry ? 'Hasil pindai (belum disimpan)' : 'Impor selesai') + ':</b> ' + r.ditambah + ' ditambah · ' + r.diperbarui + ' diperbarui · ' + r.dilewati + ' dilewati' +
          (r.peringatan.length ? '<br>' + r.peringatan.slice(0, 8).map(esc).join('<br>') : '') + '</span></div>');
        if (!dry) { Toast.tampil('Impor selesai: ' + r.ditambah + ' siswa baru.'); Router.muatUlang(); }
        return false;
      });
    }
  }

  Router.daftar('siswa', {
    judul: 'Data Siswa', muat: muatSiswa,
    render: function (ctx) {
      return Q('siswa.list', { taId: S.ta }).then(function (siswa) {
        if (ctx.basi()) return;
        var st = ctx.st, ubah = adm() || punya('wali'), kelasOp = kelasTerlihat();
        siswa = siswa.slice().sort(function (a, b) { return namaKelas(a.kelasId).localeCompare(namaKelas(b.kelasId), 'id', { numeric: true }) || urutNama(a, b); });
        ctx.el.innerHTML = kepala('Data Siswa', 'Tahun ajaran ' + esc((taDipilih() || {}).nama || '') + ' · ' + siswa.length + ' siswa' + (lihatSemua() ? '' : ' di kelas Anda'),
          (ubah ? tombol('Impor', 'unggah', '', 'data-impor') : '') + tombol('Ekspor Excel', 'unduh', '', 'data-ekspor') + (ubah ? tombol('Tambah Siswa', 'tambah', 'utama', 'data-tambah') : '')) +
          '<div class="kartu p0"><div class="filter" style="padding:16px">' +
          '<div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-siswa" placeholder="Cari nama, NIS, atau NISN…" value="' + esc(st.q || '') + '"></div>' +
          '<select class="in" id="f-kelas" style="width:auto;min-width:150px">' + opsi(kelasOp, st.kelas, 'Semua kelas') + (adm() ? '<option value="-"' + (st.kelas === '-' ? ' selected' : '') + '>Belum punya kelas</option>' : '') + '</select>' +
          '<select class="in" id="f-status" style="width:auto">' + opsi(STATUS, st.status, 'Semua status') + '</select>' +
          '<select class="in" id="f-jk" style="width:auto">' + opsi([{ id: 'L', nama: 'Laki-laki' }, { id: 'P', nama: 'Perempuan' }], st.jk, 'L/P') + '</select></div><div id="tbl-siswa"></div></div>';
        var saring = function () { return siswa.filter(function (s) { return (!st.kelas || (st.kelas === '-' ? !s.kelasId : s.kelasId === st.kelas)) && (!st.status || s.status === st.status) && (!st.jk || s.jk === st.jk); }); };
        var tbl = new Tabel({
          st: st, data: saring(), pilih: adm(), satuan: 'siswa', kartuHp: true,
          cari: function (s) { return s.nama + ' ' + s.nis + ' ' + s.nisn; },
          kolom: [
            { k: 'no', label: 'No', sort: false, kelas: 'w1', render: function (s, i) { return '<span class="mono">' + (i + 1) + '</span>'; } },
            { k: 'nis', label: 'NIS', mono: true, labelHp: 'NIS' },
            { k: 'nama', label: 'Nama Siswa', utamaHp: true, render: function (s) { return '<b>' + esc(s.nama) + '</b>' + (s.nisn ? '<br><small class="bantu mono">NISN ' + esc(s.nisn) + '</small>' : ''); } },
            { k: 'jk', label: 'L/P', kelas: 'c', labelHp: 'L/P' },
            { k: 'kelasId', label: 'Kelas', labelHp: 'Kelas', sort: function (s) { return namaKelas(s.kelasId); }, render: function (s) { return s.kelasId ? esc(namaKelas(s.kelasId)) : '<span class="bantu">—</span>'; } },
            { k: 'status', label: 'Status', render: function (s) { return chip(s.status || 'Aktif', s.status === 'Aktif' || !s.status ? 'ok' : s.status === 'Lulus' ? 'info' : 'warn'); } },
            { k: 'aksi', label: '', sort: false, kelas: 'aksi-sel', render: function (s) {
              var id = esc(s.id), boleh = bolehUbahSiswa(s);
              return aksiBaris([
                boleh ? { label: 'Ubah', ikon: 'edit', attr: 'data-ubah="' + id + '"', utama: true } : { label: 'Lihat', ikon: 'lihat', attr: 'data-lihat-s="' + id + '"', utama: true },
                adm() ? { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-s="' + id + '"', utama: true, bahaya: true } : null,
                boleh ? { label: 'Lihat detail', ikon: 'lihat', attr: 'data-lihat-s="' + id + '"' } : null,
                boleh ? { label: 'Pindah kelas', ikon: 'pindah', attr: 'data-satu="pindah" data-id="' + id + '"' } : null,
                boleh ? { label: 'Ubah status', ikon: 'centang', attr: 'data-satu="status" data-id="' + id + '"' } : null,
                { label: 'Ekspor ke Excel', ikon: 'unduh', attr: 'data-satu="ekspor" data-id="' + id + '"' }
              ]);
            } }
          ],
          klikBaris: function (s) { lihatSiswa(s, siswa); },
          aksiMassal: function () { return tombol('Pindah kelas', 'pindah', 'kecil', 'data-m="pindah"') + tombol('Ubah status', 'edit', 'kecil', 'data-m="status"') + tombol('Ekspor', 'unduh', 'kecil', 'data-m="ekspor"') + tombol('Hapus', 'hapus', 'kecil bahaya', 'data-m="hapus"'); },
          kosong: kosong('siswa', siswa.length ? 'Tidak ada siswa yang cocok' : 'Belum ada siswa', siswa.length ? 'Ubah filter atau kata kunci.' : (ubah ? 'Tambah satu per satu atau impor dari Excel.' : 'Data siswa diisi oleh admin atau wali kelas.'), ubah && !siswa.length ? '<div style="display:flex;gap:8px">' + tombol('Impor Excel', 'unggah', 'kecil', 'data-impor') + tombol('Tambah siswa', 'tambah', 'utama kecil', 'data-tambah') + '</div>' : '')
        });
        $('#tbl-siswa', ctx.el).appendChild(tbl.el);
        $('#cari-siswa', ctx.el).addEventListener('input', debounce(function (e) { tbl.cari(e.target.value); }, 150));
        ['kelas', 'status', 'jk'].forEach(function (k) { $('#f-' + k, ctx.el).onchange = function () { st[k] = this.value; st.hal = 1; tbl.atur(saring()); }; });
        ctx.on('click', '[data-tambah]', function () { formSiswa({ kelasId: st.kelas && st.kelas !== '-' ? st.kelas : '' }, siswa); });
        ctx.on('click', '[data-impor]', imporSiswa);
        ctx.on('click', '[data-ubah]', function (e, b) { formSiswa(tbl.cariId(b.getAttribute('data-ubah')), siswa); });
        ctx.on('click', '[data-lihat-s]', function (e, b) { lihatSiswa(tbl.cariId(b.getAttribute('data-lihat-s')), siswa); });
        ctx.on('click', '[data-hapus-s]', function (e, b) { hapusSiswa(tbl.cariId(b.getAttribute('data-hapus-s'))); });
        ctx.on('click', '[data-satu]', function (e, b) { var s1 = tbl.cariId(b.getAttribute('data-id')); if (s1) aksiMassal(b.getAttribute('data-satu'), [s1], tbl); });
        ctx.on('click', '[data-ekspor]', function () { eksporSiswa(tbl.tersaring()); });
        ctx.on('click', '[data-m]', function (e, b) { aksiMassal(b.getAttribute('data-m'), tbl.terpilih(), tbl); });
        if (ctx.q.baru && ubah) ctx.nanti(function () { history.replaceState(null, '', '#/siswa'); formSiswa({}, siswa); });
      });
    }
  });
  function lihatSiswa(s, siswaSemua) {
    if (!s) return;
    var baris = [['NIS', s.nis, 1], ['NISN', s.nisn, 1], ['Jenis kelamin', s.jk === 'L' ? 'Laki-laki' : s.jk === 'P' ? 'Perempuan' : ''], ['Agama', s.agama],
      ['Tempat, tgl lahir', [s.tempatLahir, s.tglLahir ? fmtTgl(s.tglLahir) : ''].filter(Boolean).join(', ')], ['Status', s.status || 'Aktif'],
      ['Orang tua / wali', s.namaWali], ['HP orang tua', s.hpWali, 1], ['Alamat', s.alamat], ['Catatan', s.catatan]];
    var inisial = String(s.nama || '?').split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
    var boleh = bolehUbahSiswa(s);
    Modal.buka({ judul: 'Profil siswa', ukuran: 'sempit',
      isi: '<div class="profil-kepala"><div class="avatar-besar ' + (s.jk === 'P' ? 'p' : 'l') + '">' + esc(inisial) + '</div><div><b>' + esc(s.nama) + '</b><small>' + esc(namaKelas(s.kelasId) || 'Belum punya kelas') + ' · TA ' + esc((taDipilih() || {}).nama || '') + '</small></div></div>' +
        '<dl class="detail-grid">' + baris.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd' + (r[2] ? ' class="mono"' : '') + '>' + esc(r[1] || '–') + '</dd></div>'; }).join('') + '</dl>',
      tombol: (adm() ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusSiswa(s, true); } }] : [])
        .concat([{ label: 'Tutup' }], boleh ? [{ label: 'Ubah data', kelas: 'utama', ikon: 'edit', aksi: function () { setTimeout(function () { formSiswa(s, siswaSemua || []); }, 0); return true; } }] : []) });
  }
  function eksporSiswa(daftar) {
    var ta = (taDipilih() || {}).nama || '';
    Ekspor.unduh(Ekspor.xlsx([{ nama: 'Data Siswa', judul: ['DATA SISWA ' + (R().pengaturan.sekolah || '').toUpperCase(), 'Tahun Ajaran ' + ta],
      kolom: [{ label: 'No', lebar: 5, tengah: true }, { label: 'NIS', lebar: 12, teks: true }, { label: 'NISN', lebar: 14, teks: true }, { label: 'Nama', lebar: 30 }, { label: 'L/P', lebar: 5, tengah: true }, { label: 'Kelas', lebar: 10 }, { label: 'Tempat Lahir', lebar: 15 }, { label: 'Tanggal Lahir', lebar: 13 }, { label: 'Agama', lebar: 10 }, { label: 'Nama Wali', lebar: 22 }, { label: 'HP Wali', lebar: 15, teks: true }, { label: 'Alamat', lebar: 32 }, { label: 'Status', lebar: 9 }],
      baris: daftar.map(function (s, i) { return [i + 1, s.nis, s.nisn, s.nama, s.jk, namaKelas(s.kelasId), s.tempatLahir, s.tglLahir, s.agama, s.namaWali, s.hpWali, s.alamat, s.status]; }) }]), Ekspor.namaBerkas('Data Siswa ' + ta) + '.xlsx');
  }
  function aksiMassal(m, pilihan, tbl) {
    if (!pilihan.length) return;
    var ids = pilihan.map(function (s) { return s.id; });
    if (m === 'ekspor') return eksporSiswa(pilihan);
    if (m === 'hapus') return konfirm('Hapus ' + ids.length + ' siswa terpilih?', { bahaya: true, label: 'Hapus', detail: 'Tindakan ini menghapus data identitas siswa dari database.' }).then(function (y) {
      if (y) T('siswa.hapus', { ids: ids }, { sesudah: muatSiswa() }).then(function () { Toast.tampil(ids.length + ' siswa dihapus.'); Router.muatUlang(); }, Toast.galat);
    });
    if (m === 'pindah') Modal.buka({ judul: 'Pindah ' + ids.length + ' siswa', ukuran: 'sempit', isi: f('Kelas tujuan', '<select class="in" name="kelasId">' + opsi(kelasTA(), '', '— keluarkan dari kelas —') + '</select>'),
      tombol: [{ label: 'Batal' }, { label: 'Pindahkan', kelas: 'utama', aksi: function (h) { return T('rombel.pindah', { taId: S.ta, siswaIds: ids, kelasId: bacaForm(h.badan).kelasId }, { sesudah: muatSiswa() }).then(function () { Toast.tampil('Siswa dipindahkan.'); Router.muatUlang(); }); } }] });
    if (m === 'status') Modal.buka({ judul: 'Ubah status ' + ids.length + ' siswa', ukuran: 'sempit', isi: f('Status', '<select class="in" name="status">' + opsi(STATUS, 'Lulus') + '</select>', 'Siswa berstatus Lulus/Pindah/Keluar tetap tersimpan sebagai arsip.'),
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (h) { return T('rombel.status', { siswaIds: ids, status: bacaForm(h.badan).status }, { sesudah: muatSiswa() }).then(function () { Toast.tampil('Status diperbarui.'); Router.muatUlang(); }); } }] });
  }

  /* =================== KELAS, MAPEL, PENUGASAN =================== */
  function muatKelas() { return [['siswa.list', { taId: S.ta }]]; }
  function formKelas(k) {
    k = k || {};
    var guru = R().pengguna.slice().sort(urutNama);
    Modal.buka({ judul: k.id ? 'Ubah kelas' : 'Tambah kelas', isi: '<form class="fg" onsubmit="return false">' +
      f('Nama kelas *', '<input class="in" name="nama" value="' + esc(k.nama) + '" placeholder="mis. X-1 atau XI IPA 2" autofocus>') +
      f('Tingkat', '<select class="in" name="tingkat">' + opsi(TINGKAT, k.tingkat || 'X', '—') + '</select>') +
      f('Jurusan / fase', '<input class="in" name="jurusan" value="' + esc(k.jurusan) + '" placeholder="mis. Fase E, IPA, IPS">') +
      f('Ruang', '<input class="in" name="ruang" value="' + esc(k.ruang) + '">') +
      f('Wali kelas', '<select class="in" name="waliId">' + opsi(guru, k.waliId, '— belum ditentukan —') + '</select>', 'Wali kelas otomatis mendapat akses menu Wali Kelas.', 'penuh') + '</form>',
      siap: function (h) {
        /* tingkat mengikuti awalan nama kelas (X-1 → X, XI IPA 2 → XI) selama belum dipilih manual */
        var nm = $('[name=nama]', h.badan), tk = $('[name=tingkat]', h.badan), manual = !!k.id;
        tk.addEventListener('change', function () { manual = true; });
        nm.addEventListener('input', function () { if (manual) return; var m = /^\s*(XII|XI|X)(?![A-Z])/i.exec(nm.value); if (m) tk.value = m[1].toUpperCase(); });
      },
      tombol: (k.id ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusKelas(k); } }] : []).concat([{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
        var d = bacaForm(h.badan); if (!d.nama) { tandaiSalah(h.badan, { nama: 'Nama kelas wajib diisi.' }); return false; }
        return simpanRef('kelas.simpan', Object.assign(d, { id: k.id, taId: S.ta }), muatKelas()).then(function () { Toast.tampil('Kelas disimpan.'); Router.muatUlang(); });
      } }]) });
  }
  function formMapel(m) {
    m = m || {};
    Modal.buka({ judul: m.id ? 'Ubah mata pelajaran' : 'Tambah mata pelajaran', isi: '<form class="fg" onsubmit="return false">' +
      f('Nama mata pelajaran *', '<input class="in" name="nama" value="' + esc(m.nama) + '" autofocus>', '', 'penuh') +
      f('Kode', '<input class="in mono" name="kode" value="' + esc(m.kode) + '" placeholder="mis. FIS">') +
      f('Kelompok', '<select class="in" name="kelompok">' + opsi(['Umum', 'Pilihan', 'Muatan Lokal', 'Kokurikuler'], m.kelompok || 'Umum') + '</select>') +
      f('KKTP', '<input class="in mono" name="kktp" type="number" min="0" max="100" value="' + esc(m.kktp) + '" placeholder="' + esc(R().pengaturan.kktpBawaan || 75) + '">', 'Kosongkan untuk memakai KKTP bawaan sekolah.') +
      f('Urutan', '<input class="in mono" name="urut" type="number" value="' + esc(m.urut) + '">') +
      '<label class="cek"><input type="checkbox" name="aktif"' + (m.aktif === false ? '' : ' checked') + '> Mapel aktif</label></form>',
      tombol: (m.id ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusMapel(m); } }] : [])
        .concat([{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
          var d = bacaForm(h.badan); d.aktif = d.aktif ? '1' : '0';
          return simpanRef('mapel.simpan', Object.assign(d, { id: m.id })).then(function () { Toast.tampil('Mapel disimpan.'); Router.muatUlang(); });
        } }]) });
  }
  function formPengampu(p) {
    p = p || {};
    var guru = R().pengguna.slice().sort(urutNama);
    Modal.buka({ judul: p.id ? 'Ubah penugasan' : 'Tambah penugasan mengajar', sub: 'Menentukan guru yang boleh mengisi absensi, jurnal, dan nilai di sebuah kelas.', isi: '<form class="fg" onsubmit="return false">' +
      f('Guru *', '<select class="in" name="guruId">' + opsi(guru, p.guruId || me().id) + '</select>', '', 'penuh') +
      f('Kelas *', '<select class="in" name="kelasId">' + opsi(kelasTA(), p.kelasId, '— pilih —') + '</select>') +
      f('Mata pelajaran *', '<select class="in" name="mapelId">' + opsi(R().mapel.filter(function (m) { return m.aktif || m.id === p.mapelId; }), p.mapelId, '— pilih —') + '</select>') +
      f('JP per minggu', '<input class="in mono" name="jp" type="number" min="0" max="40" value="' + esc(p.jp) + '">') + '</form>',
      tombol: (p.id ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusPengampu(p); } }] : [])
        .concat([{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
          var d = bacaForm(h.badan);
          if (!d.kelasId || !d.mapelId) { tandaiSalah(h.badan, !d.kelasId ? { kelasId: 'Pilih kelas.' } : { mapelId: 'Pilih mapel.' }); return false; }
          return simpanRef('pengampu.simpan', Object.assign(d, { id: p.id, taId: S.ta })).then(function () { Toast.tampil('Penugasan disimpan.'); Router.muatUlang(); });
        } }]) });
  }
  function hapusKelas(k) {
    if (!k) return Promise.resolve(false);
    return konfirm('Hapus kelas ' + k.nama + '?', { bahaya: true, label: 'Hapus', detail: 'Penugasan dan jadwal kelas ini ikut dihapus. Kelas yang masih berisi siswa harus dikosongkan dulu.' })
      .then(function (y) { if (!y) return false; return simpanRef('kelas.hapus', { id: k.id }, muatKelas()).then(function () { Toast.tampil('Kelas dihapus.'); Router.muatUlang(); }); });
  }
  function hapusMapel(m) {
    if (!m) return Promise.resolve(false);
    return konfirm('Hapus mapel ' + m.nama + '?', { bahaya: true, label: 'Hapus', detail: 'Bila mapel sudah punya nilai atau jadwal, pilih Nonaktifkan agar arsip tetap utuh.' })
      .then(function (y) { if (!y) return false; return simpanRef('mapel.hapus', { id: m.id }).then(function () { Toast.tampil('Mapel dihapus.'); Router.muatUlang(); }); });
  }
  function hapusPengampu(p) {
    if (!p) return Promise.resolve(false);
    return konfirm('Hapus penugasan ' + namaGuru(p.guruId) + ' · ' + namaMapel(p.mapelId) + ' di ' + namaKelas(p.kelasId) + '?', { bahaya: true, label: 'Hapus', detail: 'Guru ini tidak lagi bisa mengisi absensi, jurnal, dan nilai untuk kelas & mapel tersebut.' })
      .then(function (y) { if (!y) return false; return simpanRef('pengampu.hapus', { id: p.id }).then(function () { Toast.tampil('Penugasan dihapus.'); Router.muatUlang(); }); });
  }
  function salinStruktur() {
    var lain = R().ta.filter(function (t) { return t.id !== S.ta; });
    if (!lain.length) return Toast.tampil('Belum ada tahun ajaran lain untuk disalin.', 'info');
    Modal.buka({ judul: 'Salin struktur kelas', sub: 'Membuat kelas dengan nama yang sama di TA ' + ((taDipilih() || {}).nama || '') + '. Siswa tidak ikut disalin (gunakan "Naik kelas").', ukuran: 'sempit',
      isi: f('Salin dari', '<select class="in" name="dariTaId">' + opsi(lain, lain[0].id, '', function (t) { return 'TA ' + t.nama; }) + '</select>') + '<label class="cek"><input type="checkbox" name="salinWali"> Salin juga wali kelas</label>',
      tombol: [{ label: 'Batal' }, { label: 'Salin', kelas: 'utama', aksi: function (h) { var d = bacaForm(h.badan); return simpanRef('kelas.salinStruktur', { dariTaId: d.dariTaId, keTaId: S.ta, salinWali: d.salinWali }, muatKelas()).then(function (r) { Toast.tampil(r.ditambah + ' kelas dibuat.'); Router.muatUlang(); }); } }] });
  }
  function naikKelas(k) {
    var tujuan = R().kelas.filter(function (x) { return x.id !== k.id; }).sort(function (a, b) { var ta = function (id) { return (R().ta.filter(function (t) { return t.id === id; })[0] || {}).nama || ''; }; return ta(b.taId).localeCompare(ta(a.taId)) || urutNama(a, b); });
    var namaTA = function (id) { return ((R().ta.filter(function (t) { return t.id === id; })[0]) || {}).nama || ''; };
    Modal.buka({ judul: 'Naik kelas / salin anggota ' + k.nama, sub: 'Siswa aktif di kelas ini ditambahkan ke kelas tujuan (biasanya di tahun ajaran baru). Data kelas lama tetap utuh sebagai arsip.', ukuran: 'sempit',
      isi: f('Kelas tujuan', '<select class="in" name="keKelasId">' + opsi(tujuan, '', '— pilih —', function (x) { return x.nama + ' · TA ' + namaTA(x.taId); }) + '</select>'),
      tombol: [{ label: 'Batal' }, { label: 'Salin anggota', kelas: 'utama', aksi: function (h) { var d = bacaForm(h.badan); if (!d.keKelasId) return false; return T('rombel.salin', { dariKelasId: k.id, keKelasId: d.keKelasId }, { sesudah: muatKelas() }).then(function (r) { Toast.tampil(r.jumlah + ' siswa disalin ke kelas tujuan.'); Router.muatUlang(); }); } }] });
  }

  Router.daftar('kelas', {
    judul: 'Kelas & Mapel', peran: ['admin', 'kepsek'], muat: muatKelas,
    render: function (ctx) {
      return Q('siswa.list', { taId: S.ta }).then(function (siswa) {
        if (ctx.basi()) return;
        var tab = ctx.args[0] || ctx.st.tab || 'kelas', boleh = adm(); ctx.st.tab = tab;
        var jml = {}; siswa.forEach(function (s) { if (s.kelasId) jml[s.kelasId] = (jml[s.kelasId] || 0) + 1; });
        var aksi = !boleh ? '' : tab === 'kelas' ? tombol('Salin dari TA lain', 'salin', '', 'data-salin') + tombol('Tambah Kelas', 'tambah', 'utama', 'data-tambah-kelas') : tab === 'mapel' ? tombol('Tambah Mapel', 'tambah', 'utama', 'data-tambah-mapel') : tombol('Kelola akun guru', 'siswa', '', 'data-ke-pengguna') + tombol('Tambah Penugasan', 'tambah', 'utama', 'data-tambah-pengampu');
        ctx.el.innerHTML = kepala('Kelas & Mapel', 'Rombongan belajar, mata pelajaran, dan penugasan mengajar tahun ajaran ' + esc((taDipilih() || {}).nama || ''), aksi) +
          tabs([['kelas', 'Kelas', 'kelas'], ['mapel', 'Mata Pelajaran', 'buku'], ['penugasan', 'Penugasan Guru', 'siswa']], tab) + '<div class="kartu p0" id="isi-tab"></div>';
        var wadah = $('#isi-tab', ctx.el), tbl;
        if (tab === 'kelas') {
          tbl = new Tabel({ st: ctx.st, data: kelasTA().map(function (k) { return Object.assign({ jumlah: jml[k.id] || 0 }, k); }), satuan: 'kelas', kartuHp: true,
            kolom: [{ k: 'nama', label: 'Kelas', utamaHp: true, render: function (k) { return '<b>' + esc(k.nama) + '</b>'; } }, { k: 'tingkat', label: 'Tingkat', labelHp: 'Tingkat' }, { k: 'jurusan', label: 'Jurusan / Fase', labelHp: 'Jurusan' },
              { k: 'waliId', label: 'Wali Kelas', labelHp: 'Wali', sort: function (k) { return namaGuru(k.waliId); }, render: function (k) { return k.waliId ? esc(namaGuru(k.waliId)) : '<span class="bantu">Belum ada</span>'; } },
              { k: 'jumlah', label: 'Siswa', kelas: 'c', labelHp: 'Siswa', render: function (k) { return '<a href="#/siswa" data-lihat-kelas="' + k.id + '" class="mono">' + k.jumlah + '</a>'; } }, { k: 'ruang', label: 'Ruang', labelHp: 'Ruang' },
              { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (k) { return aksiBaris([
                boleh ? { label: 'Ubah', ikon: 'edit', attr: 'data-ubah-kelas="' + k.id + '"', utama: true } : null,
                boleh ? { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-kelas="' + k.id + '"', utama: true, bahaya: true } : null,
                { label: 'Lihat siswa', ikon: 'siswa', attr: 'data-lihat-kelas="' + k.id + '"' },
                boleh ? { label: 'Tambah siswa ke kelas ini', ikon: 'tambah', attr: 'data-siswa-kelas="' + k.id + '"' } : null,
                boleh ? { label: 'Naik kelas / salin anggota', ikon: 'pindah', attr: 'data-naik="' + k.id + '"' } : null]); } }],
            kosong: kosong('kelas', 'Belum ada kelas di tahun ajaran ini', 'Buat kelas baru atau salin struktur dari tahun ajaran lalu.', boleh ? tombol('Tambah kelas', 'tambah', 'utama kecil', 'data-tambah-kelas') : '') });
        } else if (tab === 'mapel') {
          tbl = new Tabel({ st: ctx.st, data: R().mapel.slice().sort(function (a, b) { return (+a.urut || 99) - (+b.urut || 99) || urutNama(a, b); }), satuan: 'mapel', kartuHp: true,
            kolom: [{ k: 'kode', label: 'Kode', mono: true, labelHp: 'Kode' }, { k: 'nama', label: 'Mata Pelajaran', utamaHp: true, render: function (m) { return '<b>' + esc(m.nama) + '</b>'; } }, { k: 'kelompok', label: 'Kelompok', labelHp: 'Kelompok' },
              { k: 'kktp', label: 'KKTP', kelas: 'c', labelHp: 'KKTP', render: function (m) { return '<span class="mono">' + esc(m.kktp || R().pengaturan.kktpBawaan || 75) + '</span>' + (m.kktp ? '' : ' <small class="bantu">bawaan</small>'); } },
              { k: 'aktif', label: 'Status', render: function (m) { return m.aktif ? chip('Aktif', 'ok') : chip('Nonaktif'); } },
              { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (m) { return boleh ? aksiBaris([
                { label: 'Ubah', ikon: 'edit', attr: 'data-ubah-mapel="' + m.id + '"', utama: true },
                { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-mapel="' + m.id + '"', utama: true, bahaya: true },
                { label: m.aktif ? 'Nonaktifkan' : 'Aktifkan', ikon: m.aktif ? 'tutup' : 'centang', attr: 'data-aktif-mapel="' + m.id + '"' }]) : ''; } }] });
        } else {
          var data = R().pengampu.filter(function (p) { return p.taId === S.ta; });
          tbl = new Tabel({ st: ctx.st, data: data, satuan: 'penugasan', kartuHp: true, cari: function (p) { return namaGuru(p.guruId) + ' ' + namaKelas(p.kelasId) + ' ' + namaMapel(p.mapelId); },
            kolom: [{ k: 'guruId', label: 'Guru', utamaHp: true, sort: function (p) { return namaGuru(p.guruId); }, render: function (p) { return '<b>' + esc(namaGuru(p.guruId)) + '</b>'; } },
              { k: 'kelasId', label: 'Kelas', labelHp: 'Kelas', sort: function (p) { return namaKelas(p.kelasId); }, render: function (p) { return esc(namaKelas(p.kelasId)); } },
              { k: 'mapelId', label: 'Mata Pelajaran', labelHp: 'Mapel', sort: function (p) { return namaMapel(p.mapelId); }, render: function (p) { return esc(namaMapel(p.mapelId)); } },
              { k: 'jp', label: 'JP/minggu', kelas: 'c', labelHp: 'JP' },
              { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (p) { return boleh ? aksiBaris([
                { label: 'Ubah', ikon: 'edit', attr: 'data-ubah-pengampu="' + p.id + '"', utama: true },
                { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-pengampu="' + p.id + '"', utama: true, bahaya: true },
                { label: 'Lihat jadwal kelas', ikon: 'kalender', attr: 'data-jadwal-kelas="' + p.kelasId + '"' }]) : ''; } }],
            kosong: kosong('siswa', 'Belum ada penugasan mengajar', 'Penugasan juga dibuat otomatis saat Anda menambah jadwal.', boleh ? tombol('Tambah penugasan', 'tambah', 'utama kecil', 'data-tambah-pengampu') : '') });
          wadah.insertAdjacentHTML('beforeend', '<div class="filter" style="padding:16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-pg" placeholder="Cari guru, kelas, atau mapel…"></div></div>');
          setTimeout(function () { var c = $('#cari-pg', ctx.el); if (c) c.oninput = debounce(function () { tbl.cari(c.value); }, 150); });
        }
        wadah.appendChild(tbl.el);
        ctx.on('click', '[data-tab]', function (e, b) { ctx.st.tab = b.getAttribute('data-tab'); ctx.st.hal = 1; ctx.st.sort = ''; Router.ke('#/kelas/' + ctx.st.tab); });
        ctx.on('click', '[data-tambah-kelas]', function () { formKelas(); });
        ctx.on('click', '[data-ubah-kelas]', function (e, b) { formKelas(kelas(b.getAttribute('data-ubah-kelas'))); });
        ctx.on('click', '[data-naik]', function (e, b) { naikKelas(kelas(b.getAttribute('data-naik'))); });
        ctx.on('click', '[data-salin]', salinStruktur);
        ctx.on('click', '[data-tambah-mapel]', function () { formMapel(); });
        ctx.on('click', '[data-ubah-mapel]', function (e, b) { formMapel(mapel(b.getAttribute('data-ubah-mapel'))); });
        ctx.on('click', '[data-tambah-pengampu]', function () { formPengampu(); });
        ctx.on('click', '[data-ubah-pengampu]', function (e, b) { formPengampu(R().pengampu.filter(function (p) { return p.id === b.getAttribute('data-ubah-pengampu'); })[0]); });
        ctx.on('click', '[data-ke-pengguna]', function () { Router.ke('#/pengaturan/pengguna'); });
        ctx.on('click', '[data-hapus-kelas]', function (e, b) { hapusKelas(kelas(b.getAttribute('data-hapus-kelas'))).catch(Toast.galat); });
        ctx.on('click', '[data-siswa-kelas]', function (e, b) { formSiswa({ kelasId: b.getAttribute('data-siswa-kelas') }, siswa); });
        ctx.on('click', '[data-hapus-mapel]', function (e, b) { hapusMapel(mapel(b.getAttribute('data-hapus-mapel'))).catch(Toast.galat); });
        ctx.on('click', '[data-aktif-mapel]', function (e, b) {
          var m = mapel(b.getAttribute('data-aktif-mapel')); if (!m) return;
          simpanRef('mapel.simpan', Object.assign({}, m, { aktif: m.aktif ? '0' : '1' })).then(function () { Toast.tampil(m.aktif ? 'Mapel dinonaktifkan.' : 'Mapel diaktifkan.'); Router.muatUlang(); }, Toast.galat);
        });
        ctx.on('click', '[data-hapus-pengampu]', function (e, b) { hapusPengampu(R().pengampu.filter(function (p) { return p.id === b.getAttribute('data-hapus-pengampu'); })[0]).catch(Toast.galat); });
        ctx.on('click', '[data-jadwal-kelas]', function (e, b) { Router.titip('jadwal', { kelas: b.getAttribute('data-jadwal-kelas') }); Router.ke('#/jadwal'); });
        ctx.on('click', '[data-lihat-kelas]', function (e, b) { e.preventDefault(); Router.titip('siswa', { kelas: b.getAttribute('data-lihat-kelas'), hal: 1 }); Router.ke('#/siswa'); });
      });
    }
  });

  /* =================== TAHUN AJARAN & JADWAL =================== */
  function muatJadwal() { return [['jadwal.list', { taId: S.ta, semester: S.sem }]]; }
  function formTA(t) {
    t = t || {};
    var y = new Date().getFullYear(), saran = t.nama || ((new Date().getMonth() >= 6 ? y : y - 1) + 1) + '/' + ((new Date().getMonth() >= 6 ? y : y - 1) + 2);
    if (!t.id && R().ta.some(function (x) { return x.nama === saran; })) saran = '';
    Modal.buka({ judul: t.id ? 'Ubah tahun ajaran' : 'Tahun ajaran baru', ukuran: 'sempit', isi: '<form class="g" onsubmit="return false">' +
      f('Tahun ajaran *', '<input class="in mono" name="nama" value="' + esc(saran) + '" placeholder="2027/2028" autofocus>') +
      '<div class="fg">' + f('Mulai', '<input class="in" type="date" name="mulai" value="' + esc(t.mulai || (saran ? saran.slice(0, 4) + '-07-01' : '')) + '">') + f('Selesai', '<input class="in" type="date" name="selesai" value="' + esc(t.selesai || (saran ? saran.slice(5) + '-06-30' : '')) + '">') + '</div>' +
      f('Semester aktif', '<select class="in" name="semesterAktif">' + opsi([{ id: '1', nama: 'Ganjil' }, { id: '2', nama: 'Genap' }], t.semesterAktif || '1') + '</select>') + '</form>',
      tombol: (t.id && !t.aktif ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusTA(t); } }] : [])
        .concat([{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (h) {
          var d = bacaForm(h.badan); if (!/^\d{4}\/\d{4}$/.test(d.nama)) { tandaiSalah(h.badan, { nama: 'Format: 2027/2028' }); return false; }
          return simpanRef('ta.simpan', Object.assign(d, { id: t.id })).then(function () { Toast.tampil('Tahun ajaran disimpan.'); Router.muatUlang(); });
        } }]) });
  }
  function hapusTA(t) {
    if (!t) return Promise.resolve(false);
    return konfirm('Hapus tahun ajaran ' + t.nama + '?', { bahaya: true, label: 'Hapus', detail: 'Hanya tahun ajaran yang tidak aktif yang bisa dihapus. Pastikan sudah dibackup bila berisi data.' })
      .then(function (y) { if (!y) return false; return simpanRef('ta.hapus', { id: t.id }).then(function () { Toast.tampil('Tahun ajaran dihapus.'); Router.muatUlang(); }); });
  }
  function hapusJadwal(j) {
    if (!j) return Promise.resolve(false);
    return konfirm('Hapus jadwal ' + namaMapel(j.mapelId) + ' · ' + namaKelas(j.kelasId) + ' (' + HARI[+j.hari] + ' ' + j.mulai + ')?', { bahaya: true, label: 'Hapus', detail: 'Jurnal dan absensi yang sudah diisi tetap tersimpan.' })
      .then(function (y) { if (!y) return false; return T('jadwal.hapus', { id: j.id }, { sesudah: muatJadwal() }).then(function () { Toast.tampil('Jadwal dihapus.'); Router.muatUlang(); }); });
  }
  function formJadwal(j, semua) {
    j = j || {};
    var guru = R().pengguna.slice().sort(urutNama), hariIni = hariKe();
    Modal.buka({ judul: j.id ? 'Ubah jadwal' : j.salinan ? 'Duplikat jadwal' : 'Tambah jadwal mengajar', sub: j.salinan ? 'Ubah hari, jam, atau kelas lalu simpan sebagai jadwal baru.' : '', isi: '<form class="fg" onsubmit="return false">' +
      f('Hari *', '<select class="in" name="hari">' + opsi([1, 2, 3, 4, 5, 6, 7].map(function (h) { return { id: h, nama: HARI[h] }; }), j.hari || (hariIni <= 6 ? hariIni : 1)) + '</select>') +
      '<div class="fg" style="grid-template-columns:1fr 1fr">' + f('Mulai *', '<input class="in mono" type="time" name="mulai" value="' + esc(j.mulai || '07:00') + '">') + f('Selesai *', '<input class="in mono" type="time" name="selesai" value="' + esc(j.selesai || '08:30') + '">') + '</div>' +
      f('Kelas *', '<select class="in" name="kelasId">' + opsi(kelasTA(), j.kelasId, '— pilih —') + '</select>') +
      f('Mata pelajaran *', '<select class="in" name="mapelId">' + opsi(R().mapel.filter(function (m) { return m.aktif || m.id === j.mapelId; }), j.mapelId, '— pilih —') + '</select>') +
      f('Guru', '<select class="in" name="guruId">' + opsi(guru, j.guruId || me().id) + '</select>', 'Penugasan mengajar dibuat otomatis.') +
      f('Ruang', '<input class="in" name="ruang" value="' + esc(j.ruang) + '">') + '</form>',
      tombol: (j.id ? [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusJadwal(j); } }, { label: 'Duplikat', kelas: 'kiri', ikon: 'salin', aksi: function () { setTimeout(function () { formJadwal(duplikatJadwal(j)); }, 0); return true; } }] : [])
        .concat([{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', ikon: 'simpan', aksi: function (h) {
          var d = Object.assign(bacaForm(h.badan), { id: j.id, taId: S.ta, semester: S.sem });
          if (!d.kelasId || !d.mapelId) { tandaiSalah(h.badan, !d.kelasId ? { kelasId: 'Pilih kelas.' } : { mapelId: 'Pilih mapel.' }); return false; }
          var kirim = function (abaikan) { return simpanRef('jadwal.simpan', Object.assign(d, { abaikanBentrok: abaikan }), muatJadwal()); };
          return kirim(false).catch(function (e) {
            if (e.code !== 'BENTROK') throw e;
            return konfirm(e.message, { judul: 'Jadwal bentrok', label: 'Simpan tetap', detail: 'Simpan bila memang disengaja (mis. team teaching).' }).then(function (y) { if (!y) return false; return kirim(true); });
          }).then(function (r) { if (r === false) return false; Toast.tampil('Jadwal disimpan.'); Router.muatUlang(); });
        } }]) });
  }
  function duplikatJadwal(j) { return { hari: j.hari, mulai: j.mulai, selesai: j.selesai, kelasId: j.kelasId, mapelId: j.mapelId, guruId: j.guruId, ruang: j.ruang, salinan: true }; }
  function tandaBentrok(daftar) {
    var b = {};
    daftar.forEach(function (x, i) { daftar.forEach(function (y, k) { if (k > i && x.hari === y.hari && x.mulai < y.selesai && y.mulai < x.selesai && (x.kelasId === y.kelasId || (x.guruId && x.guruId === y.guruId))) { b[x.id] = 1; b[y.id] = 1; } }); });
    return b;
  }

  Router.daftar('jadwal', {
    judul: 'Tahun Ajaran & Jadwal', muat: muatJadwal,
    render: function (ctx) {
      return Q('jadwal.list', { taId: S.ta, semester: S.sem }).then(function (jadwal) {
        if (ctx.basi()) return;
        var boleh = adm(), st = ctx.st, t = taDipilih() || {};
        var data = jadwal.filter(function (j) { return (!st.guru || j.guruId === st.guru) && (!st.kelas || j.kelasId === st.kelas); });
        var bentrok = tandaBentrok(jadwal), adaMinggu = data.some(function (j) { return +j.hari === 7; }), hariIni = hariKe();
        var kartuTA = R().ta.map(function (x) {
          return '<div class="item"><div class="ikon-kotak">' + ik('kalender') + '</div><div class="isi-item"><b class="mono">TA ' + esc(x.nama) + '</b><small>' + (x.mulai ? esc(fmtTgl(x.mulai)) + ' – ' + esc(fmtTgl(x.selesai)) : 'Tanggal belum diisi') + '</small><div class="chips" style="margin-top:4px">' +
            (x.aktif ? chip('Aktif · Semester ' + (x.semesterAktif === '2' ? 'Genap' : 'Ganjil'), 'ok', true) : chip('Arsip')) + '</div></div>' +
            (boleh ? '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + (x.aktif ? '<button class="btn kecil" data-ganti-sem="' + x.id + '">Jadikan ' + (x.semesterAktif === '2' ? 'Ganjil' : 'Genap') + '</button>' : '<button class="btn kecil" data-aktifkan="' + x.id + '">Aktifkan</button>') + aksiBaris([{ label: 'Ubah', ikon: 'edit', attr: 'data-ubah-ta="' + x.id + '"', utama: true }, x.aktif ? null : { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-ta="' + x.id + '"', utama: true, bahaya: true }]) + '</div>' : '') + '</div>';
        }).join('');
        var hariTampil = [1, 2, 3, 4, 5, 6].concat(adaMinggu ? [7] : []);
        var grid = '<div class="jadwal-grid" style="grid-template-columns:repeat(' + hariTampil.length + ',minmax(150px,1fr))">' + hariTampil.map(function (h) {
          var sesi = data.filter(function (j) { return +j.hari === h; });
          return '<div class="hari' + (h === hariIni ? ' ini' : '') + '"><b>' + HARI[h] + (h === hariIni ? ' · hari ini' : '') + '</b>' + (sesi.length ? sesi.map(function (j) {
            return '<button class="sesi' + (bentrok[j.id] ? ' bentrok' : '') + '" data-sesi="' + j.id + '"' + (boleh ? '' : ' tabindex="-1"') + '><span class="jam">' + esc(j.mulai) + '–' + esc(j.selesai) + (j.ruang ? ' · ' + esc(j.ruang) : '') + '</span><b>' + esc(namaMapel(j.mapelId)) + '</b><small>' + esc(namaKelas(j.kelasId)) + (lihatSemua() ? ' · ' + esc(namaGuru(j.guruId)) : '') + '</small>' + (bentrok[j.id] ? '<small style="color:var(--bad);font-weight:600">' + ik('peringatan', 'sm') + ' Bentrok</small>' : '') + '</button>';
          }).join('') : '<span class="bantu" style="padding:6px 2px">—</span>') + '</div>';
        }).join('') + '</div>';
        ctx.el.innerHTML = kepala('Tahun Ajaran & Jadwal', 'Jadwal mengajar semester ' + (S.sem === '2' ? 'genap' : 'ganjil') + ' TA ' + esc(t.nama || '') + (boleh ? '' : ' · jadwal Anda'), boleh ? tombol('Tahun Ajaran Baru', 'kalender', '', 'data-ta-baru') + tombol('Tambah Jadwal', 'tambah', 'utama', 'data-tambah-jadwal') : '') +
          (boleh ? '<div class="kartu"><div class="kartu-h"><div><h2>Tahun Ajaran</h2><p>Hanya satu yang aktif. Tahun lain tetap bisa dibuka sebagai arsip lewat pilihan di bagian atas.</p></div></div><div class="g g2">' + kartuTA + '</div></div>' : '') +
          '<div class="kartu"><div class="kartu-h"><div><h2>Jadwal Mingguan</h2><p>' + data.length + ' sesi' + (Object.keys(bentrok).length ? ' · <b style="color:var(--bad)">' + Object.keys(bentrok).length + ' bentrok</b>' : '') + '</p></div><div class="filter">' +
          (lihatSemua() ? '<select class="in kecil" id="f-guru" style="width:auto">' + opsi(R().pengguna.slice().sort(urutNama), st.guru, 'Semua guru') + '</select>' : '') +
          '<select class="in kecil" id="f-kelas-j" style="width:auto">' + opsi(kelasTA(), st.kelas, 'Semua kelas') + '</select>' + pil('tampil-j', [['grid', 'Mingguan'], ['daftar', 'Daftar']], st.tampil || 'grid') + '</div></div>' +
          (jadwal.length ? (st.tampil === 'daftar' ? '<div id="tbl-jadwal"></div>' : grid) : kosong('kalender', 'Belum ada jadwal semester ini', boleh ? 'Tambahkan jadwal; penugasan mengajar ikut dibuat otomatis.' : 'Jadwal diatur oleh admin.', boleh ? tombol('Tambah jadwal', 'tambah', 'utama kecil', 'data-tambah-jadwal') : '')) + '</div>';
        if (st.tampil === 'daftar' && jadwal.length) {
          var urutJ = data.slice().sort(function (a, b) { return (+a.hari - +b.hari) || (a.mulai < b.mulai ? -1 : a.mulai > b.mulai ? 1 : 0); });
          var tj = new Tabel({ st: st, data: urutJ, satuan: 'sesi', kartuHp: true, cari: function (j) { return [HARI[+j.hari], namaKelas(j.kelasId), namaMapel(j.mapelId), namaGuru(j.guruId), j.ruang].join(' '); },
            kelasBaris: function (j) { return bentrok[j.id] ? 'baris-bentrok' : ''; },
            kolom: [{ k: 'hari', label: 'Hari', utamaHp: true, sort: function (j) { return +j.hari * 10000 + parseInt(String(j.mulai).replace(':', ''), 10); }, render: function (j) { return '<b>' + esc(HARI[+j.hari]) + '</b>' + (bentrok[j.id] ? ' ' + chip('Bentrok', 'bad') : ''); } },
              { k: 'mulai', label: 'Jam', mono: true, labelHp: 'Jam', render: function (j) { return esc(j.mulai) + '–' + esc(j.selesai); } },
              { k: 'kelasId', label: 'Kelas', labelHp: 'Kelas', sort: function (j) { return namaKelas(j.kelasId); }, render: function (j) { return esc(namaKelas(j.kelasId)); } },
              { k: 'mapelId', label: 'Mata Pelajaran', labelHp: 'Mapel', sort: function (j) { return namaMapel(j.mapelId); }, render: function (j) { return '<b>' + esc(namaMapel(j.mapelId)) + '</b>'; } },
              { k: 'guruId', label: 'Guru', labelHp: 'Guru', sort: function (j) { return namaGuru(j.guruId); }, render: function (j) { return esc(namaGuru(j.guruId)); } },
              { k: 'ruang', label: 'Ruang', labelHp: 'Ruang' },
              { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (j) { return aksiBaris([
                boleh ? { label: 'Ubah', ikon: 'edit', attr: 'data-sesi="' + j.id + '"', utama: true } : null,
                boleh ? { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-jadwal="' + j.id + '"', utama: true, bahaya: true } : null,
                boleh ? { label: 'Duplikat', ikon: 'salin', attr: 'data-dup-jadwal="' + j.id + '"' } : null,
                { label: 'Isi absensi', ikon: 'absensi', attr: 'data-abs-jadwal="' + j.id + '"' },
                { label: 'Isi jurnal', ikon: 'jurnal', attr: 'data-jur-jadwal="' + j.id + '"' }]); } }] });
          $('#tbl-jadwal', ctx.el).appendChild(tj.el);
        }
        var cariJ = function (id) { return jadwal.filter(function (x) { return x.id === id; })[0]; };
        ctx.on('click', '[data-pil="tampil-j"] [data-v]', function (e, b) { st.tampil = b.getAttribute('data-v'); st.hal = 1; Router.tampilkan(true); });
        ctx.on('click', '[data-hapus-jadwal]', function (e, b) { hapusJadwal(cariJ(b.getAttribute('data-hapus-jadwal'))).catch(Toast.galat); });
        ctx.on('click', '[data-dup-jadwal]', function (e, b) { var j = cariJ(b.getAttribute('data-dup-jadwal')); if (j) formJadwal(duplikatJadwal(j)); });
        ctx.on('click', '[data-abs-jadwal]', function (e, b) { var j = cariJ(b.getAttribute('data-abs-jadwal')); if (j) Router.ke('#/absensi?kelas=' + j.kelasId + '&mapel=' + j.mapelId + '&jadwal=' + j.id); });
        ctx.on('click', '[data-jur-jadwal]', function (e, b) { var j = cariJ(b.getAttribute('data-jur-jadwal')); if (j) Router.ke('#/jurnal?baru=1&jadwal=' + j.id); });
        var fg = $('#f-guru', ctx.el); if (fg) fg.onchange = function () { st.guru = this.value; Router.tampilkan(true); };
        $('#f-kelas-j', ctx.el).onchange = function () { st.kelas = this.value; Router.tampilkan(true); };
        ctx.on('click', '[data-tambah-jadwal]', function () { formJadwal({ kelasId: st.kelas }); });
        ctx.on('click', '[data-sesi]', function (e, b) { var j = jadwal.filter(function (x) { return x.id === b.getAttribute('data-sesi'); })[0]; if (boleh) formJadwal(j); else Router.ke('#/absensi?kelas=' + j.kelasId + '&mapel=' + j.mapelId); });
        ctx.on('click', '[data-ta-baru]', function () { formTA(); });
        ctx.on('click', '[data-ubah-ta]', function (e, b) { formTA(R().ta.filter(function (x) { return x.id === b.getAttribute('data-ubah-ta'); })[0]); });
        ctx.on('click', '[data-aktifkan]', function (e, b) {
          var x = R().ta.filter(function (t) { return t.id === b.getAttribute('data-aktifkan'); })[0];
          konfirm('Jadikan TA ' + x.nama + ' sebagai tahun ajaran aktif?', { detail: 'Beranda, absensi, dan nilai akan memakai tahun ini. Data tahun lain tetap tersimpan sebagai arsip.' }).then(function (y) {
            if (y) sibuk(b, simpanRef('ta.aktifkan', { id: x.id, semester: x.semesterAktif })).then(function () { S.ta = x.id; S.sem = x.semesterAktif || '1'; Shell.isiKonteks(); Toast.tampil('TA ' + x.nama + ' aktif.'); Router.muatUlang(); }, Toast.galat);
          });
        });
        ctx.on('click', '[data-ganti-sem]', function (e, b) {
          var x = R().ta.filter(function (t) { return t.id === b.getAttribute('data-ganti-sem'); })[0], baru = x.semesterAktif === '2' ? '1' : '2';
          konfirm('Ubah semester aktif menjadi ' + (baru === '2' ? 'Genap' : 'Ganjil') + '?', { detail: 'Absensi, jurnal, dan nilai baru akan tercatat di semester ini.' }).then(function (y) {
            if (y) sibuk(b, simpanRef('ta.aktifkan', { id: x.id, semester: baru })).then(function () { if (S.ta === x.id) S.sem = baru; Shell.isiKonteks(); Toast.tampil('Semester aktif diganti.'); Router.muatUlang(); }, Toast.galat);
          });
        });
      });
    }
  });
})();
