/* SIGMA — Perangkat Ajar (dengan versi & kerangka siap isi) dan Dokumen & Arsip (Google Drive). */
(function () {
  'use strict';
  var TINGKAT = ['X', 'XI', 'XII', 'Fase E', 'Fase F'];
  var KERANGKA = {
    'CP': '# Capaian Pembelajaran\nFase …\n\n# Rasional\n…\n\n# Elemen dan capaian\n- Elemen 1: …\n- Elemen 2: …',
    'TP': '# Tujuan Pembelajaran\nCP yang dirujuk: …\n\n1. Peserta didik mampu …\n2. Peserta didik mampu …\n3. Peserta didik mampu …',
    'ATP': '# Alur Tujuan Pembelajaran\nCapaian Pembelajaran (CP): …\n\n# Urutan tujuan pembelajaran\n1. TP 1 — … (… JP)\n2. TP 2 — … (… JP)\n3. TP 3 — … (… JP)\n\n# Catatan\nUrutan disusun dari konkret ke abstrak.',
    'Silabus': '# Silabus\n- Kompetensi: …\n- Materi pokok: …\n- Kegiatan pembelajaran: …\n- Penilaian: …\n- Alokasi waktu: …\n- Sumber belajar: …',
    'Modul Ajar': '# A. Informasi Umum\n- Penyusun: …\n- Fase / kelas: …\n- Alokasi waktu: … JP\n- Kompetensi awal: …\n- Dimensi profil lulusan: …\n- Sarana dan prasarana: …\n- Target peserta didik: reguler\n- Model pembelajaran: …\n\n# B. Komponen Inti\n- Tujuan pembelajaran: …\n- Pemahaman bermakna: …\n- Pertanyaan pemantik: …\n\n# C. Kegiatan Pembelajaran\n1. Pendahuluan (… menit): …\n2. Kegiatan inti (… menit): …\n3. Penutup (… menit): …\n\n# D. Asesmen\n- Diagnostik: …\n- Formatif: …\n- Sumatif: …\n\n# E. Pengayaan dan Remedial\n…\n\n# F. Refleksi Guru dan Peserta Didik\n…\n\n# G. Lampiran\n- LKPD\n- Bahan bacaan\n- Glosarium dan daftar pustaka',
    'RPP': '# Identitas\n- Mata pelajaran: …\n- Kelas / semester: …\n- Alokasi waktu: …\n\n# Tujuan Pembelajaran\n…\n\n# Langkah Pembelajaran\n1. Pendahuluan: …\n2. Inti: …\n3. Penutup: …\n\n# Penilaian\n…',
    'LKPD': '# Lembar Kerja Peserta Didik\nNama: …          Kelas: …\n\n# Tujuan\n…\n\n# Petunjuk\n1. …\n2. …\n\n# Kegiatan\n1. …\n\n# Pertanyaan\n1. …\n2. …\n\n# Kesimpulan\n…',
    'KKTP': '# Kriteria Ketercapaian Tujuan Pembelajaran\nTujuan pembelajaran: …\n\n# Interval nilai\n- 0–60: Belum mencapai, remedial di seluruh bagian\n- 61–70: Belum mencapai, remedial di bagian yang diperlukan\n- 71–85: Sudah mencapai, tidak perlu remedial\n- 86–100: Sudah mencapai, perlu pengayaan',
    'PROTA': '# Program Tahunan\n\n# Semester 1\n1. … (… JP)\n2. … (… JP)\n\n# Semester 2\n1. … (… JP)\n2. … (… JP)',
    'PROMES': '# Program Semester\n\n# Juli\n- Minggu 3–4: …\n\n# Agustus\n- Minggu 1–4: …\n\n# September\n- …',
    'Bahan Ajar': '# Bahan Ajar\n\n# Ringkasan materi\n…\n\n# Contoh soal\n1. …'
  };
  function teksKeHTML(t) {
    return String(t || '').split(/\n{2,}/).map(function (b) {
      b = b.trim(); if (!b) return '';
      if (/^#{1,3}\s/.test(b)) { var bar = b.split('\n'); return '<h3 style="margin:12px 0 4px">' + esc(bar[0].replace(/^#+\s*/, '')) + '</h3>' + (bar.length > 1 ? teksKeHTML(bar.slice(1).join('\n')) : ''); }
      var lines = b.split('\n');
      if (lines.every(function (l) { return /^(-|\*|\d+\.)\s/.test(l.trim()); })) { var num = /^\d+\./.test(lines[0].trim()); return (num ? '<ol>' : '<ul>') + lines.map(function (l) { return '<li>' + esc(l.trim().replace(/^(-|\*|\d+\.)\s*/, '')) + '</li>'; }).join('') + (num ? '</ol>' : '</ul>'); }
      return '<p>' + esc(b).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function unduhBerkas(fileId, nama, pratinjau) {
    Toast.tampil('Mengambil berkas…', 'info', 1500);
    return API.panggil('berkas.unduh', { fileId: fileId }).then(function (r) {
      var bin = atob(r.b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      var blob = new Blob([u], { type: r.mime });
      if (pratinjau && /^(image\/|application\/pdf)/.test(r.mime)) {
        var url = URL.createObjectURL(blob);
        Modal.buka({ judul: r.nama, ukuran: 'lebar', isi: /^image/.test(r.mime) ? '<img src="' + url + '" alt="" style="max-width:100%;border-radius:8px">' : '<iframe src="' + url + '" style="width:100%;height:70vh;border:0;border-radius:8px" title="Pratinjau"></iframe>',
          saatTutup: function () { setTimeout(function () { URL.revokeObjectURL(url); }, 1000); },
          tombol: [{ label: 'Buka di Google Drive', kelas: 'kiri', aksi: function () { window.open(r.url, '_blank', 'noopener'); return false; } }, { label: 'Unduh', ikon: 'unduh', aksi: function () { Ekspor.unduh(blob, r.nama); return false; } }, { label: 'Tutup', kelas: 'utama' }] });
      } else Ekspor.unduh(blob, r.nama || nama);
    }, Toast.galat);
  }
  function zonaUnggah(id, teks) { return '<div class="unggah" id="' + id + '" tabindex="0">' + ik('unggah', 'lg') + '<b>' + esc(teks || 'Seret berkas ke sini atau klik untuk memilih') + '</b><span>PDF, Word, Excel, PowerPoint, gambar, ZIP · maks ' + (R().pilihan.batasBerkasMB || 10) + ' MB</span><input type="file" hidden></div>'; }
  function ikatZona(zona, saatPilih, banyak) {
    var inp = $('input[type=file]', zona); if (banyak) inp.multiple = true;
    zona.onclick = function () { inp.click(); };
    zona.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
    ['dragover', 'dragenter'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('seret'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function () { zona.classList.remove('seret'); }); });
    zona.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files.length) saatPilih(Array.prototype.slice.call(e.dataTransfer.files)); });
    inp.onchange = function () { if (inp.files.length) saatPilih(Array.prototype.slice.call(inp.files)); };
  }

  /* =================== PERANGKAT AJAR =================== */
  function muatPerangkat() { return [['perangkat.list', { taId: S.ta }]]; }
  function mapelPilihan() {
    var diampu = {}; pengampuSaya().forEach(function (p) { diampu[p.mapelId] = 1; });
    return R().mapel.filter(function (m) { return m.aktif; }).sort(function (a, b) { return (diampu[b.id] ? 1 : 0) - (diampu[a.id] ? 1 : 0) || urutNama(a, b); });
  }
  function formPerangkat(p) {
    p = p || {};
    var berkas = null, jenisAwal = p.jenis || 'Modul Ajar';
    var h = Modal.buka({ judul: p.id ? 'Ubah perangkat ajar' : 'Tambah perangkat ajar', sub: p.id ? 'Versi ' + p.versi + ' · perubahan isi/berkas otomatis menyimpan versi lama' : 'Tulis langsung, unggah berkas, atau keduanya.', ukuran: 'lebar',
      isi: '<form class="fg" onsubmit="return false">' +
        f('Jenis *', '<select class="in" name="jenis">' + opsi(R().pilihan.jenisPerangkat, jenisAwal) + '</select>') +
        f('Mata pelajaran', '<select class="in" name="mapelId">' + opsi(mapelPilihan(), p.mapelId || (pengampuSaya()[0] || {}).mapelId, '— umum —') + '</select>') +
        f('Judul *', '<input class="in" name="judul" value="' + esc(p.judul) + '" placeholder="mis. Modul Ajar Hukum Newton" autofocus>', '', 'penuh') +
        f('Tingkat / fase', '<select class="in" name="tingkat">' + opsi(TINGKAT, p.tingkat, '—') + '</select>') +
        f('Semester', '<select class="in" name="semester">' + opsi([{ id: '1', nama: 'Ganjil' }, { id: '2', nama: 'Genap' }], p.semester || S.sem) + '</select>') +
        f('Status', '<select class="in" name="status">' + opsi(['Final', 'Draf'], p.status || 'Final') + '</select>') +
        f('Tautan (video / Google Drive / web)', '<input class="in" name="url" type="url" value="' + esc(p.url) + '" placeholder="https://…">') +
        '<div class="f penuh"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><label>Isi dokumen</label><button type="button" class="btn kecil hantu" id="isi-kerangka">' + ik('generator', 'sm') + 'Isi kerangka ' + esc(jenisAwal) + '</button></div><textarea class="in" name="isi" rows="12" placeholder="Tulis isi di sini. Gunakan # untuk judul bagian dan - untuk butir.">' + esc(p.isi) + '</textarea><small>Isi ini bisa dijadikan dokumen Word/PDF lengkap dengan kop sekolah dari Generator Dokumen.</small></div>' +
        '<div class="f penuh"><label>Berkas lampiran</label>' + (p.fileNama ? '<div class="catatan info">' + ik('berkas') + '<span>Berkas saat ini: <b>' + esc(p.fileNama) + '</b> (' + ukuran(p.fileUkuran) + '). Unggah berkas baru untuk menggantinya.</span></div>' : '') + zonaUnggah('zona-p') + '<div id="info-berkas"></div></div></form>',
      siap: function (hh) {
        var b = hh.badan, jenis = $('[name=jenis]', b), tombolK = $('#isi-kerangka', b);
        var segarTombol = function () { var ada = !!KERANGKA[jenis.value]; tombolK.hidden = !ada; tombolK.lastChild.textContent = 'Isi kerangka ' + jenis.value; };
        jenis.onchange = segarTombol; segarTombol();
        tombolK.onclick = function () { var ta = $('[name=isi]', b); if (ta.value.trim() && !confirm('Ganti isi dengan kerangka ' + jenis.value + '?')) return; ta.value = KERANGKA[jenis.value] || ''; ta.focus(); };
        ikatZona($('#zona-p', b), function (fs) { berkas = fs[0]; $('#info-berkas', b).innerHTML = '<div class="catatan ok">' + ik('centang') + '<span>' + esc(berkas.name) + ' (' + ukuran(berkas.size) + ') siap diunggah.</span></div>'; });
      },
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', ikon: 'simpan', aksi: function (hh) {
        var d = bacaForm(hh.badan);
        if (!d.judul) { tandaiSalah(hh.badan, { judul: 'Judul wajib diisi.' }); return false; }
        var siap = berkas ? siapkanBerkas(berkas) : Promise.resolve(null);
        return siap.then(function (file) {
          return T('perangkat.simpan', Object.assign(d, { id: p.id, taId: S.ta, file: file }), { sesudah: muatPerangkat(), batasMs: 180000 });
        }).then(function (r) { Toast.tampil(p.id ? 'Perangkat diperbarui (versi ' + r.versi + ').' : 'Perangkat ajar disimpan.'); Router.muatUlang(); });
      } }] });
    return h;
  }
  function detailPerangkat(p) {
    var milik = adm() || p.pemilikId === me().id;
    var lapis = document.createElement('div'); lapis.className = 'lapis-laci'; lapis.style.cssText = 'display:block;position:fixed;inset:0;background:rgba(10,22,40,.4);z-index:205';
    var laci = document.createElement('aside'); laci.className = 'laci'; laci.setAttribute('role', 'dialog'); laci.setAttribute('aria-label', p.judul);
    laci.innerHTML = '<div class="modal-h"><div><span class="chip info">' + esc(p.jenis) + '</span><h2 style="margin-top:8px">' + esc(p.judul) + '</h2><p>' + esc([namaMapel(p.mapelId) === 'Harian (wali kelas)' ? '' : namaMapel(p.mapelId), p.tingkat, 'Semester ' + (p.semester === '2' ? 'Genap' : 'Ganjil'), 'Versi ' + p.versi].filter(Boolean).join(' · ')) + '</p></div><button class="btn hantu ikon" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<div class="modal-b"><div style="display:flex;gap:8px;flex-wrap:wrap">' + (p.fileId ? tombol('Pratinjau', 'lihat', 'kecil', 'data-prev') + tombol('Unduh berkas', 'unduh', 'kecil', 'data-unduh') : '') + (p.url ? '<a class="btn kecil" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + ik(p.jenis === 'Video Pembelajaran' ? 'video' : 'tautan', 'sm') + 'Buka tautan</a>' : '') +
      (p.isi ? tombol('Jadikan Word', 'generator', 'kecil', 'data-word') : '') + (milik ? tombol('Ubah', 'edit', 'kecil', 'data-ubah') : '') + '</div>' +
      (p.fileNama ? '<div class="item"><span class="ft ' + jenisFile(p.fileNama)[1] + '">' + jenisFile(p.fileNama)[0] + '</span><div class="isi-item"><b>' + esc(p.fileNama) + '</b><small>' + ukuran(p.fileUkuran) + '</small></div></div>' : '') +
      (p.isi ? '<div class="kartu" style="line-height:1.6">' + teksKeHTML(p.isi) + '</div>' : '<p class="bantu">Belum ada isi tertulis.</p>') +
      '<div><h3 style="margin-bottom:8px">Riwayat versi</h3><div id="versi-p" class="daftar"><div class="kerangka"><i></i><i></i></div></div></div>' +
      '<p class="bantu">Dibuat oleh ' + esc(namaGuru(p.pemilikId)) + ' · diubah ' + esc(fmtWaktu(p.diubah)) + '</p></div>' +
      (milik ? '<div class="modal-f">' + tombol('Hapus', 'hapus', 'bahaya kiri', 'data-hapus') + '</div>' : '');
    var tutup = function () { lapis.remove(); laci.remove(); document.removeEventListener('keydown', esc_); };
    var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esc_); lapis.onclick = tutup;
    document.body.appendChild(lapis); document.body.appendChild(laci);
    laci.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-tutup')) tutup();
      if (b.hasAttribute('data-prev')) unduhBerkas(p.fileId, p.fileNama, true);
      if (b.hasAttribute('data-unduh')) unduhBerkas(p.fileId, p.fileNama);
      if (b.hasAttribute('data-ubah')) { tutup(); formPerangkat(p); }
      if (b.hasAttribute('data-word')) { tutup(); Router.titip('generator', { templat: 'perangkat', perangkatId: p.id, langkah: 2 }); Router.ke('#/generator'); }
      if (b.hasAttribute('data-hapus')) hapusPerangkat(p).then(function (r) { if (r !== false) tutup(); }, Toast.galat);
      if (b.hasAttribute('data-vfile')) unduhBerkas(b.getAttribute('data-vfile'), '');
    });
    Q('perangkat.versi', { id: p.id }).then(function (v) {
      var el = $('#versi-p', laci); if (!el) return;
      el.innerHTML = '<div class="item"><div class="ikon-kotak">' + ik('centang') + '</div><div class="isi-item"><b>Versi ' + p.versi + ' (sekarang)</b><small>' + esc(fmtWaktu(p.diubah)) + '</small></div></div>' + v.map(function (x) {
        return '<div class="item"><div class="ikon-kotak">' + ik('riwayat') + '</div><div class="isi-item"><b>Versi ' + x.versi + '</b><small>' + esc(fmtWaktu(x.waktu)) + (x.fileNama ? ' · ' + esc(x.fileNama) : '') + '</small></div>' + (x.fileId ? '<button class="btn hantu kecil" data-vfile="' + esc(x.fileId) + '">' + ik('unduh', 'sm') + '</button>' : '') + '</div>';
      }).join('');
    }).catch(function () { });
  }

  Router.daftar('perangkat', {
    judul: 'Perangkat Ajar', peran: ['admin', 'guru', 'wali', 'kepsek'], muat: muatPerangkat,
    render: function (ctx) {
      return Q('perangkat.list', { taId: S.ta }).then(function (daftar) {
        if (ctx.basi()) return;
        var st = ctx.st, tulis = (adm() || punya('guru')) && (!modeArsip() || adm());
        var hitung = {}; daftar.forEach(function (p) { hitung[p.jenis] = (hitung[p.jenis] || 0) + 1; });
        var saring = daftar.filter(function (p) { return (!st.jenis || p.jenis === st.jenis) && (!st.mapel || p.mapelId === st.mapel) && (!st.saya || p.pemilikId === me().id) && (!st.q || (p.judul + ' ' + p.isi).toLowerCase().indexOf(st.q.toLowerCase()) > -1); });
        var tugas = pengampuSaya(), punyaP = {}; daftar.forEach(function (p) { punyaP[p.mapelId + '|' + p.jenis] = 1; });
        var mapelSaya = {}; tugas.forEach(function (t) { mapelSaya[t.mapelId] = 1; });
        var keleng = Object.keys(mapelSaya).map(function (mid) { return '<div style="display:grid;gap:6px"><b style="font-size:13px">' + esc(namaMapel(mid)) + '</b><div class="chips">' + R().pilihan.perangkatWajib.map(function (j) { var ada = punyaP[mid + '|' + j]; return '<button type="button" class="chip ' + (ada ? 'ok' : '') + '" data-buat-jenis="' + esc(j) + '" data-mapel="' + mid + '" style="cursor:pointer">' + (ada ? '✓ ' : '+ ') + esc(j) + '</button>'; }).join('') + '</div></div>'; }).join('');
        var kartu = saring.map(function (p) {
          var jf = p.fileNama ? jenisFile(p.fileNama) : p.jenis === 'Video Pembelajaran' ? ['VID', 'vid'] : p.url ? ['URL', ''] : ['TEKS', ''];
          return '<div class="bk"><div class="atas"><span class="ft ' + jf[1] + '">' + jf[0] + '</span><span class="chips">' + chip(p.jenis, 'info') + (p.status === 'Draf' ? chip('Draf', 'warn') : '') + '</span></div><b>' + esc(p.judul) + '</b>' +
            '<div class="meta">' + esc(p.mapelId ? namaMapel(p.mapelId) : 'Umum') + (p.tingkat ? ' · ' + esc(p.tingkat) : '') + ' · Smt ' + (p.semester === '2' ? '2' : '1') + ' · <span class="chip mono" style="height:20px">v' + p.versi + '</span></div>' +
            '<div class="meta">' + ik('jam', 'sm') + esc(fmtTgl(p.diubah)) + (lihatSemua() && p.pemilikId !== me().id ? ' · ' + esc(namaGuru(p.pemilikId)) : '') + '</div>' +
            '<div class="bawah">' + (function () {
              var milik = (adm() || p.pemilikId === me().id) && tulis;
              return aksiBaris([
                { label: 'Lihat', ikon: 'lihat', attr: 'data-lihat="' + p.id + '"', utama: true },
                milik ? { label: 'Ubah', ikon: 'edit', attr: 'data-ubah="' + p.id + '"', utama: true } : null,
                milik ? { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-p="' + p.id + '"', bahaya: true } : null,
                p.fileId ? { label: 'Unduh berkas', ikon: 'unduh', attr: 'data-unduh="' + p.id + '"' } : null,
                p.isi ? { label: 'Buat dokumen Word', ikon: 'generator', attr: 'data-word-p="' + p.id + '"' } : null,
                tulis ? { label: 'Duplikat', ikon: 'salin', attr: 'data-dup-p="' + p.id + '"' } : null]);
            })() + '</div></div>';
        }).join('');
        ctx.el.innerHTML = kepala('Perangkat Ajar', 'CP, TP, ATP, Silabus, Modul Ajar, RPP, LKPD, KKTP, PROTA, PROMES, dan video pembelajaran · TA ' + esc((taDipilih() || {}).nama || ''), tulis ? tombol('Tambah Perangkat', 'tambah', 'utama', 'data-baru') : '') +
          '<div class="g g-side"><div class="tab-v" style="max-height:calc(100vh - 120px);overflow:auto"><button data-jenis="" class="' + (!st.jenis ? 'on' : '') + '">' + ik('perangkat', 'sm') + '<span style="flex:1">Semua</span><span class="mono bantu">' + daftar.length + '</span></button>' +
          R().pilihan.jenisPerangkat.map(function (j) { return '<button data-jenis="' + esc(j) + '" class="' + (st.jenis === j ? 'on' : '') + '"><span style="flex:1">' + esc(j) + '</span><span class="mono bantu">' + (hitung[j] || 0) + '</span></button>'; }).join('') + '</div>' +
          '<div class="g">' + (keleng && tulis ? '<div class="kartu"><div class="kartu-h"><div><h2>Kelengkapan perangkat wajib</h2><p>Klik jenis yang belum ada untuk langsung membuatnya dengan kerangka siap isi.</p></div></div><div class="g g2">' + keleng + '</div></div>' : '') +
          '<div class="filter"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-p" placeholder="Cari judul atau isi…" value="' + esc(st.q || '') + '"></div><select class="in" id="f-mapel-p" style="width:auto">' + opsi(R().mapel.filter(function (m) { return daftar.some(function (p) { return p.mapelId === m.id; }); }), st.mapel, 'Semua mapel') + '</select>' +
          (lihatSemua() || punya('wali') ? '<label class="cek"><input type="checkbox" id="f-saya"' + (st.saya ? ' checked' : '') + '> Milik saya</label>' : '') + '</div>' +
          (saring.length ? '<div class="berkas-kartu">' + kartu + '</div>' : kosong('perangkat', daftar.length ? 'Tidak ada yang cocok' : 'Belum ada perangkat ajar', tulis ? 'Mulai dengan Modul Ajar atau ATP — tersedia kerangka siap isi.' : '', tulis && !daftar.length ? tombol('Tambah perangkat', 'tambah', 'utama kecil', 'data-baru') : '')) + '</div></div>';
        var cari = $('#cari-p', ctx.el); cari.oninput = debounce(function () { st.q = cari.value; Router.tampilkan(true); setTimeout(function () { var c = $('#cari-p'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 0); }, 250);
        $('#f-mapel-p', ctx.el).onchange = function () { st.mapel = this.value; Router.tampilkan(true); };
        var fs = $('#f-saya', ctx.el); if (fs) fs.onchange = function () { st.saya = this.checked; Router.tampilkan(true); };
        var cariId = function (id) { return daftar.filter(function (p) { return p.id === id; })[0]; };
        ctx.on('click', '[data-jenis]', function (e, b) { st.jenis = b.getAttribute('data-jenis'); Router.tampilkan(true); });
        ctx.on('click', '[data-baru]', function () { formPerangkat({ jenis: st.jenis || 'Modul Ajar' }); });
        ctx.on('click', '[data-buat-jenis]', function (e, b) { var j = b.getAttribute('data-buat-jenis'), mid = b.getAttribute('data-mapel'); var ada = daftar.filter(function (p) { return p.jenis === j && p.mapelId === mid; })[0]; if (ada) detailPerangkat(ada); else formPerangkat({ jenis: j, mapelId: mid, judul: j + ' ' + namaMapel(mid), isi: KERANGKA[j] || '' }); });
        ctx.on('click', '[data-lihat]', function (e, b) { detailPerangkat(cariId(b.getAttribute('data-lihat'))); });
        ctx.on('click', '[data-ubah]', function (e, b) { formPerangkat(cariId(b.getAttribute('data-ubah'))); });
        ctx.on('click', '[data-unduh]', function (e, b) { var p = cariId(b.getAttribute('data-unduh')); unduhBerkas(p.fileId, p.fileNama); });
        ctx.on('click', '[data-hapus-p]', function (e, b) { hapusPerangkat(cariId(b.getAttribute('data-hapus-p'))).catch(Toast.galat); });
        ctx.on('click', '[data-word-p]', function (e, b) { Router.titip('generator', { templat: 'perangkat', perangkatId: b.getAttribute('data-word-p'), langkah: 2 }); Router.ke('#/generator'); });
        ctx.on('click', '[data-dup-p]', function (e, b) {
          var p = cariId(b.getAttribute('data-dup-p')); if (!p) return;
          formPerangkat({ jenis: p.jenis, mapelId: p.mapelId, tingkat: p.tingkat, semester: p.semester, judul: p.judul + ' (salinan)', isi: p.isi, url: p.url, status: 'Draf' });
        });
        if (ctx.q.baru && tulis) ctx.nanti(function () { history.replaceState(null, '', '#/perangkat'); formPerangkat({}); });
      });
    }
  });

  /* =================== DOKUMEN & ARSIP =================== */
  function muatArsip() { return [['berkas.list', { taId: 'semua' }]].concat(adm() ? [['sistem.kapasitas', {}]] : []); }
  function formUnggah(st) {
    var files = [];
    Modal.buka({ judul: 'Unggah ke arsip', sub: 'Disimpan di Google Drive Anda, dikelompokkan per tahun ajaran, semester, dan kategori.', ukuran: 'lebar',
      isi: zonaUnggah('zona-a', 'Seret satu atau beberapa berkas ke sini') + '<div id="daftar-a"></div><form class="fg" onsubmit="return false">' +
        f('Kategori *', '<select class="in" name="kategori">' + opsi(R().pilihan.kategoriBerkas, st.kategori || 'Administrasi Guru') + '</select>') +
        f('Semester', '<select class="in" name="semester">' + opsi([{ id: '1', nama: 'Ganjil' }, { id: '2', nama: 'Genap' }], S.sem) + '</select>') +
        f('Judul', '<input class="in" name="judul" placeholder="Kosongkan untuk memakai nama berkas">', 'Untuk unggahan lebih dari satu berkas, judul memakai nama berkas.', 'penuh') +
        f('Kelas (opsional)', '<select class="in" name="kelasId">' + opsi(kelasSaya(), '', '—') + '</select>') +
        f('Mapel (opsional)', '<select class="in" name="mapelId">' + opsi(R().mapel.filter(function (m) { return m.aktif; }), '', '—') + '</select>') +
        f('Catatan', '<input class="in" name="catatan">', '', 'penuh') + '</form>',
      siap: function (h) { ikatZona($('#zona-a', h.badan), function (fs) { files = fs; $('#daftar-a', h.badan).innerHTML = '<div class="daftar">' + fs.map(function (x) { var j = jenisFile(x.name); return '<div class="item" style="padding:10px"><span class="ft ' + j[1] + '">' + j[0] + '</span><div class="isi-item"><b>' + esc(x.name) + '</b><small>' + ukuran(x.size) + '</small></div></div>'; }).join('') + '</div>'; }, true); },
      tombol: [{ label: 'Batal' }, { label: 'Unggah', kelas: 'utama', ikon: 'unggah', aksi: function (h) {
        if (!files.length) { Toast.tampil('Pilih berkas dulu.', 'bad'); return false; }
        var d = bacaForm(h.badan), ok = 0;
        var seri = files.reduce(function (pr, file, i) {
          return pr.then(function () {
            return siapkanBerkas(file).then(function (fl) {
              var akhir = i === files.length - 1;
              return T('berkas.unggah', Object.assign({}, d, { taId: S.ta, judul: files.length > 1 ? '' : d.judul, file: fl }), akhir ? { sesudah: muatArsip(), batasMs: 180000 } : { batasMs: 180000 });
            }).then(function () { ok++; });
          });
        }, Promise.resolve());
        return seri.then(function () { Toast.tampil(ok + ' berkas diunggah ke arsip.'); Router.muatUlang(); });
      } }] });
  }
  function hapusBerkas(b) {
    if (!b) return Promise.resolve(false);
    return konfirm('Hapus berkas "' + (b.judul || b.nama) + '"?', { bahaya: true, label: 'Hapus', detail: 'Berkas dipindah ke Sampah Google Drive (bisa dipulihkan 30 hari).' })
      .then(function (y) { if (!y) return false; return T('berkas.hapus', { id: b.id }, { sesudah: muatArsip() }).then(function () { Toast.tampil('Berkas dihapus.'); Router.muatUlang(); }); });
  }
  function hapusPerangkat(p) {
    if (!p) return Promise.resolve(false);
    return konfirm('Hapus "' + p.judul + '" beserta semua versinya?', { bahaya: true, label: 'Hapus', detail: 'Berkas lampiran dipindah ke Sampah Google Drive (bisa dipulihkan 30 hari).' })
      .then(function (y) { if (!y) return false; return T('perangkat.hapus', { id: p.id }, { sesudah: muatPerangkat() }).then(function () { Toast.tampil('Perangkat dihapus.'); Router.muatUlang(); }); });
  }
  function ubahBerkas(b) {
    Modal.buka({ judul: 'Ubah keterangan berkas', isi: '<form class="fg" onsubmit="return false">' + f('Judul', '<input class="in" name="judul" value="' + esc(b.judul) + '">', '', 'penuh') +
      f('Kategori', '<select class="in" name="kategori">' + opsi(R().pilihan.kategoriBerkas, b.kategori) + '</select>') + f('Semester', '<select class="in" name="semester">' + opsi([{ id: '1', nama: 'Ganjil' }, { id: '2', nama: 'Genap' }], b.semester) + '</select>') +
      f('Kelas', '<select class="in" name="kelasId">' + opsi(kelasTA(b.taId), b.kelasId, '—') + '</select>') + f('Mapel', '<select class="in" name="mapelId">' + opsi(R().mapel, b.mapelId, '—') + '</select>') +
      f('Catatan', '<input class="in" name="catatan" value="' + esc(b.catatan) + '">', '', 'penuh') + '</form>',
      tombol: [{ label: 'Hapus', kelas: 'bahaya kiri', ikon: 'hapus', aksi: function () { return hapusBerkas(b); } },
        { label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (h) { return T('berkas.ubah', Object.assign(bacaForm(h.badan), { id: b.id }), { sesudah: muatArsip() }).then(function () { Toast.tampil('Keterangan disimpan.'); Router.muatUlang(); }); } }] });
  }

  Router.daftar('arsip', {
    judul: 'Dokumen & Arsip', muat: muatArsip,
    render: function (ctx) {
      var tugas = [Q('berkas.list', { taId: 'semua' })]; if (adm()) tugas.push(Q('sistem.kapasitas', {}).catch(function () { return null; }));
      return Promise.all(tugas).then(function (h) {
        if (ctx.basi()) return;
        var semua = h[0], kap = h[1], st = ctx.st;
        if (st.ta === undefined) st.ta = S.ta;
        var pohon = {}; semua.forEach(function (b) { var t = pohon[b.taId] = pohon[b.taId] || { n: 0, sem: {} }; t.n++; var s = t.sem[b.semester] = t.sem[b.semester] || { n: 0, kat: {} }; s.n++; s.kat[b.kategori] = (s.kat[b.kategori] || 0) + 1; });
        var tas = R().ta.slice();
        var pohonHTML = '<button data-f="||" class="' + (!st.ta ? 'on' : '') + '">' + ik('arsip', 'sm') + '<span>Semua arsip</span><span class="n">' + semua.length + '</span></button>' + tas.map(function (t) {
          var p = pohon[t.id] || { n: 0, sem: {} }, buka = st.ta === t.id;
          return '<button data-f="' + t.id + '||" class="' + (buka && !st.sem && !st.kategori ? 'on' : '') + '">' + ik(buka ? 'bawah' : 'kanan', 'sm') + '<span>TA ' + esc(t.nama) + (t.aktif ? '' : ' <small class="bantu">(arsip)</small>') + '</span><span class="n">' + p.n + '</span></button>' +
            (buka ? ['1', '2'].map(function (s) {
              var ps = p.sem[s] || { n: 0, kat: {} };
              return '<button class="l2 ' + (st.sem === s && !st.kategori ? 'on' : '') + '" data-f="' + t.id + '|' + s + '|">' + ik('perangkat', 'sm') + '<span>Semester ' + (s === '2' ? 'Genap' : 'Ganjil') + '</span><span class="n">' + ps.n + '</span></button>' +
                (st.sem === s ? Object.keys(ps.kat).sort().map(function (k) { return '<button class="l3 ' + (st.kategori === k ? 'on' : '') + '" data-f="' + t.id + '|' + s + '|' + esc(k) + '"><span>' + esc(k) + '</span><span class="n">' + ps.kat[k] + '</span></button>'; }).join('') : '');
            }).join('') : '');
        }).join('');
        var saring = function () { return semua.filter(function (b) { return (!st.ta || b.taId === st.ta) && (!st.sem || b.semester === st.sem) && (!st.kategori || b.kategori === st.kategori) && (!st.fk || b.kategori === st.fk); }); };
        var namaTA = function (id) { return ((R().ta.filter(function (t) { return t.id === id; })[0]) || {}).nama || ''; };
        ctx.el.innerHTML = kepala('Dokumen & Arsip', 'Berkas administrasi, dokumentasi, sertifikat, dan bukti kegiatan — tersimpan di Google Drive per tahun ajaran', tombol('Unggah Berkas', 'unggah', 'utama', 'data-unggah')) +
          '<div class="g g-side"><div class="kartu" style="padding:10px"><div class="pohon">' + pohonHTML + '</div></div><div class="g"><div class="kartu p0"><div class="filter" style="padding:16px"><div class="in-ikon tumbuh">' + ik('cari') + '<input class="in" id="cari-a" placeholder="Cari nama berkas, judul, catatan…" value="' + esc(st.q || '') + '"></div>' +
          '<select class="in" id="f-kat" style="width:auto">' + opsi(R().pilihan.kategoriBerkas, st.fk, 'Semua kategori') + '</select></div><div id="tbl-a"></div></div>' +
          (kap ? '<div class="kartu" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div class="ikon-bulat">' + ik('awan') + '</div><div style="flex:1;min-width:200px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>Google Drive</b><span class="mono">' + ukuran(kap.drive.terpakai) + ' / ' + (kap.drive.batas ? ukuran(kap.drive.batas) : '∞') + '</span></div>' + progres(kap.drive.persen, kap.drive.persen >= kap.ambang.kritis ? 'bad' : kap.drive.persen >= kap.ambang.peringatan ? 'warn' : '', [{ p: kap.ambang.peringatan }, { p: kap.ambang.kritis, k: 1 }]) + '<small class="bantu">' + kap.berkas.jumlah + ' berkas aplikasi · ' + ukuran(kap.berkas.ukuran) + '</small></div><a class="btn kecil" href="#/pengaturan/kapasitas">Detail</a></div>' : '') + '</div></div>';
        var tbl = new Tabel({ st: st, data: saring(), satuan: 'berkas', kartuHp: true, cari: function (b) { return [b.judul, b.nama, b.catatan, b.kategori].join(' '); },
          kolom: [{ k: 'judul', label: 'Nama', utamaHp: true, render: function (b) { var j = jenisFile(b.nama); return '<div style="display:flex;gap:10px;align-items:center"><span class="ft ' + j[1] + '">' + j[0] + '</span><span><b>' + esc(b.judul || b.nama) + '</b><br><small class="bantu">' + esc(b.nama) + '</small></span></div>'; } },
            { k: 'kategori', label: 'Kategori', labelHp: 'Kategori' },
            { k: 'kelasId', label: 'Kelas / Mapel', labelHp: 'Kelas', sort: function (b) { return namaKelas(b.kelasId); }, render: function (b) { return esc([b.kelasId ? namaKelas(b.kelasId) : '', b.mapelId ? namaMapel(b.mapelId) : ''].filter(Boolean).join(' · ') || '–'); } },
            { k: 'ukuran', label: 'Ukuran', kelas: 'r', labelHp: 'Ukuran', render: function (b) { return '<span class="mono">' + ukuran(b.ukuran) + '</span>'; } },
            { k: 'dibuat', label: 'Diunggah', labelHp: 'Tanggal', render: function (b) { return esc(fmtTgl(b.dibuat)) + (!st.ta ? '<br><small class="bantu">TA ' + esc(namaTA(b.taId)) + '</small>' : ''); } },
            { k: 'a', label: '', sort: false, kelas: 'aksi-sel', render: function (b) {
              var milik = adm() || b.pemilikId === me().id;
              return aksiBaris([
                milik ? { label: 'Ubah', ikon: 'edit', attr: 'data-ubah="' + b.id + '"', utama: true } : { label: 'Lihat', ikon: 'lihat', attr: 'data-prev="' + b.id + '"', utama: true },
                milik ? { label: 'Hapus', ikon: 'hapus', attr: 'data-hapus-b="' + b.id + '"', utama: true, bahaya: true } : null,
                milik ? { label: 'Pratinjau', ikon: 'lihat', attr: 'data-prev="' + b.id + '"' } : null,
                { label: 'Unduh', ikon: 'unduh', attr: 'data-unduh="' + b.id + '"' }]);
            } }],
          kosong: kosong('arsip', semua.length ? 'Tidak ada berkas di folder ini' : 'Arsip masih kosong', 'Unggah dokumen administrasi, foto kegiatan, scan sertifikat, atau bukti kinerja.', tombol('Unggah berkas', 'unggah', 'utama kecil', 'data-unggah')) });
        $('#tbl-a', ctx.el).appendChild(tbl.el);
        if (st.q) tbl.cari(st.q);
        $('#cari-a', ctx.el).oninput = debounce(function () { st.q = this.value; tbl.cari(this.value); }, 150);
        $('#f-kat', ctx.el).onchange = function () { st.fk = this.value; st.hal = 1; tbl.atur(saring()); };
        ctx.on('click', '[data-f]', function (e, b) { var p = b.getAttribute('data-f').split('|'); st.ta = p[0]; st.sem = p[1]; st.kategori = p[2]; st.hal = 1; Router.tampilkan(true); });
        ctx.on('click', '[data-unggah]', function () { formUnggah(st); });
        ctx.on('click', '[data-prev]', function (e, b) { var x = tbl.cariId(b.getAttribute('data-prev')); unduhBerkas(x.fileId, x.nama, true); });
        ctx.on('click', '[data-unduh]', function (e, b) { var x = tbl.cariId(b.getAttribute('data-unduh')); unduhBerkas(x.fileId, x.nama); });
        ctx.on('click', '[data-ubah]', function (e, b) { ubahBerkas(tbl.cariId(b.getAttribute('data-ubah'))); });
        ctx.on('click', '[data-hapus-b]', function (e, b) { hapusBerkas(tbl.cariId(b.getAttribute('data-hapus-b'))).catch(Toast.galat); });
      });
    }
  });

  window.HAL.teksKeHTML = teksKeHTML; window.HAL.unduhBerkas = unduhBerkas; window.HAL.KERANGKA = KERANGKA;
})();
