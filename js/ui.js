/* =====================================================================
 * SIGMA — komponen antarmuka: tabel (cari, urut, halaman, pilih),
 * grafik SVG buatan sendiri (batang, garis, donat), dan potongan UI umum.
 * ===================================================================== */
(function (W) {
  'use strict';

  /* ---------- Potongan kecil ---------- */
  function kosong(ikon, judul, teks, tombol) {
    return '<div class="kosong">' + ik(ikon || 'info') + '<b>' + esc(judul) + '</b>' + (teks ? '<span>' + teks + '</span>' : '') + (tombol || '') + '</div>';
  }
  function kepala(judul, sub, aksi) {
    return '<div class="kepala"><div class="t"><h1>' + esc(judul) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="aksi">' + aksi + '</div>' : '') + '</div>' +
      (modeArsip() ? '<div class="arsip-bar">' + ik('riwayat') + '<span>Mode arsip — Anda melihat data Tahun Ajaran ' + esc((taDipilih() || {}).nama || '') + '. Data tahun aktif tidak tercampur.</span></div>' : '');
  }
  function kpi(label, nilai, ikon, sub, subNetral) {
    return '<div class="kartu"><div class="kpi"><div><div class="lbl">' + esc(label) + '</div><div class="val">' + nilai + '</div>' +
      (sub ? '<div class="sub' + (subNetral ? ' n' : '') + '">' + (subNetral ? '' : ik('tren', 'sm')) + '<span>' + sub + '</span></div>' : '') + '</div><div class="ikon-bulat">' + ik(ikon) + '</div></div></div>';
  }
  function chip(teks, jenis, titik) { return '<span class="chip ' + (jenis || '') + '">' + (titik ? '<i class="dot"></i>' : '') + esc(teks) + '</span>'; }
  function tombol(label, ikon, kls, attr) { return '<button type="button" class="btn ' + (kls || '') + '" ' + (attr || '') + '>' + (ikon ? ik(ikon) : '') + (label ? '<span>' + esc(label) + '</span>' : '') + '</button>'; }
  function pil(nama, daftar, nilai) {
    return '<div class="pil" role="tablist" data-pil="' + esc(nama) + '">' + daftar.map(function (d) {
      return '<button type="button" role="tab" data-v="' + esc(d[0]) + '" class="' + (String(d[0]) === String(nilai) ? 'on' : '') + '" aria-selected="' + (String(d[0]) === String(nilai)) + '">' + esc(d[1]) + '</button>';
    }).join('') + '</div>';
  }
  function tabs(daftar, nilai, attr) {
    return '<div class="tab" role="tablist" ' + (attr || '') + '>' + daftar.map(function (d) {
      return '<button type="button" role="tab" data-tab="' + esc(d[0]) + '" class="' + (d[0] === nilai ? 'on' : '') + '">' + (d[2] ? ik(d[2], 'sm') : '') + esc(d[1]) + '</button>';
    }).join('') + '</div>';
  }
  function progres(persen, jenis, tanda) {
    var t = (tanda || []).map(function (x) { return '<span class="tanda ' + (x.k ? 'k' : '') + '" style="left:' + x.p + '%"></span>'; }).join('');
    return '<div class="progres ' + (jenis || '') + '"><i style="width:' + Math.max(0, Math.min(100, persen || 0)) + '%"></i>' + t + '</div>';
  }
  /* ---------- Aksi per baris: tombol utama (Ubah/Hapus) + menu "Lainnya" ----------
     item: { label, ikon, attr: 'data-x="id"', utama: true|false, bahaya: true|false }
     Tombol di menu "Lainnya" memicu tombol tersembunyi di sel yang sama, sehingga
     penangan klik halaman (ctx.on) tetap bekerja tanpa kode tambahan. */
  function aksiBaris(items) {
    items = (items || []).filter(Boolean);
    if (!items.length) return '';
    var utama = items.filter(function (x) { return x.utama; }), lain = items.filter(function (x) { return !x.utama; });
    var h = utama.map(function (x) {
      return '<button type="button" class="btn-aksi' + (x.bahaya ? ' bahaya' : '') + '" ' + x.attr + ' title="' + esc(x.label) + '" aria-label="' + esc(x.label) + '">' + ik(x.ikon, 'sm') + '<span>' + esc(x.label) + '</span></button>';
    }).join('');
    if (lain.length) h += '<button type="button" class="btn-aksi ikon" data-menu-baris title="Aksi lainnya" aria-label="Aksi lainnya" aria-haspopup="menu">' + ik('lainnya', 'sm') + '</button>' +
      '<span class="aksi-lain" hidden>' + lain.map(function (x) { return '<button type="button" ' + x.attr + ' data-ikon="' + esc(x.ikon || '') + '"' + (x.bahaya ? ' data-bahaya' : '') + '>' + esc(x.label) + '</button>'; }).join('') + '</span>';
    return '<div class="aksi-baris">' + h + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-menu-baris]'); if (!b) return;
    var wadah = b.nextElementSibling; if (!wadah) return;
    var asli = Array.prototype.slice.call(wadah.querySelectorAll('button'));
    menuPop(b, asli.map(function (x, i) {
      return '<button type="button" data-m="' + i + '" class="' + (x.hasAttribute('data-bahaya') ? 'bahaya' : '') + '">' + (x.getAttribute('data-ikon') ? ik(x.getAttribute('data-ikon'), 'sm') : '') + '<span>' + esc(x.textContent) + '</span></button>';
    }).join(''), function (i) { var t = asli[+i]; if (t) t.click(); });
  });

  /* Cincin persentase: v = 0–100 (null → '–') */
  function cincin(v, o) {
    o = o || {}; var uk = o.ukuran || 64, tb = o.tebal || 7, r = (uk - tb) / 2, c = 2 * Math.PI * r;
    var ada = v !== null && v !== undefined && !isNaN(v), p = ada ? Math.max(0, Math.min(100, +v)) : 0;
    return '<span class="cincin" style="width:' + uk + 'px;height:' + uk + 'px" role="img" aria-label="' + esc((o.label || '') + ' ' + (ada ? Math.round(p) + '%' : 'belum ada data')) + '">' +
      '<svg width="' + uk + '" height="' + uk + '" viewBox="0 0 ' + uk + ' ' + uk + '"><circle class="trek" cx="' + uk / 2 + '" cy="' + uk / 2 + '" r="' + r + '" fill="none" stroke-width="' + tb + '"/>' +
      (ada ? '<circle class="isi" cx="' + uk / 2 + '" cy="' + uk / 2 + '" r="' + r + '" fill="none" stroke-width="' + tb + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - p / 100)).toFixed(2) + '"/>' : '') + '</svg>' +
      '<b style="font-size:' + Math.round(uk * (o.besar ? .3 : .25)) + 'px">' + (ada ? Math.round(p) + (o.tanpaPersen ? '' : '<span style="font-size:.6em">%</span>') : '–') + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</b></span>';
  }

  function statusChip(s) { var m = { H: 'ok', S: 'warn', I: 'info', A: 'bad' }; return '<span class="chip mono ' + (m[s] || '') + '">' + esc(s || '–') + '</span>'; }

  /* ---------- Tabel ---------- */
  function o0(v, d) { v = +v; return v > 0 ? v : d; }
  function Tabel(o) {
    this.o = o; this.st = o.st || {}; this.st.hal = this.st.hal || 1; this.st.per = this.st.per || o.perHal || 25;
    this.pilih = {}; this.el = document.createElement('div'); this.data = o.data || [];
    var self = this;
    this.el.addEventListener('click', function (e) {
      var th = e.target.closest('th[data-k]');
      if (th) { var k = th.getAttribute('data-k'); if (self.st.sort === k) self.st.dir = self.st.dir === 'asc' ? 'desc' : 'asc'; else { self.st.sort = k; self.st.dir = 'asc'; } self.render(); return; }
      /* hanya tombol halaman milik tabel ini (wadah halaman juga punya atribut data-hal) */
      var hb = e.target.closest('.hal-nav button[data-hal]');
      if (hb && self.el.contains(hb)) { var nh = parseInt(hb.getAttribute('data-hal'), 10); if (nh >= 1) { self.st.hal = nh; self.render(); self.el.scrollIntoView({ block: 'nearest' }); } return; }
      if (e.target.matches('input[data-semua]')) { var on = e.target.checked; self.halaman().forEach(function (r) { if (on) self.pilih[r.id] = 1; else delete self.pilih[r.id]; }); self.render(); return; }
      if (e.target.matches('input[data-pilih]')) { var id = e.target.getAttribute('data-pilih'); if (e.target.checked) self.pilih[id] = 1; else delete self.pilih[id]; self.render(); return; }
      var tr = e.target.closest('tr[data-id]');
      if (tr && o.klikBaris && !e.target.closest('button,a,input,select,label')) o.klikBaris(self.cariId(tr.getAttribute('data-id')));
    });
    this.el.addEventListener('change', function (e) { if (e.target.matches('select[data-per]')) { self.st.per = o0(e.target.value, 25); self.st.hal = 1; self.render(); } });
    this.render();
  }
  Tabel.prototype = {
    cariId: function (id) { for (var i = 0; i < this.data.length; i++) if (String(this.data[i].id) === String(id)) return this.data[i]; return null; },
    atur: function (data) { this.data = data; var ids = {}; data.forEach(function (r) { ids[r.id] = 1; }); var p = this.pilih; Object.keys(p).forEach(function (k) { if (!ids[k]) delete p[k]; }); this.render(); },
    cari: function (q) { this.st.q = q; this.st.hal = 1; this.render(); },
    terpilih: function () { var p = this.pilih; return this.data.filter(function (r) { return p[r.id]; }); },
    kosongkanPilihan: function () { this.pilih = {}; this.render(); },
    tersaring: function () {
      var o = this.o, q = (this.st.q || '').toLowerCase().trim(), d = this.data;
      if (q && o.cari) d = d.filter(function (r) { return o.cari(r).toLowerCase().indexOf(q) > -1; });
      if (this.st.sort) {
        var kol = o.kolom.filter(function (c) { return c.k === this.st.sort; }, this)[0], dir = this.st.dir === 'desc' ? -1 : 1;
        if (kol) {
          var nilai = typeof kol.sort === 'function' ? kol.sort : function (r) { return r[kol.k]; };
          d = d.slice().sort(function (a, b) {
            var x = nilai(a), y = nilai(b);
            if (x === null || x === undefined || x === '') return 1; if (y === null || y === undefined || y === '') return -1;
            if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
            return String(x).localeCompare(String(y), 'id', { numeric: true }) * dir;
          });
        }
      }
      return d;
    },
    halaman: function () { var d = this.tersaring(), per = this.st.per > 0 ? this.st.per : 25, h = this.st.hal >= 1 ? this.st.hal : 1; return d.slice((h - 1) * per, h * per); },
    render: function () {
      if (!(this.st.per > 0)) this.st.per = o0(this.o.perHal, 25);
      if (!(this.st.hal >= 1)) this.st.hal = 1;
      var o = this.o, d = this.tersaring(), per = this.st.per, n = d.length, jml = Math.max(1, Math.ceil(n / per));
      if (this.st.hal > jml) this.st.hal = jml;
      var hal = d.slice((this.st.hal - 1) * per, this.st.hal * per), self = this, sel = Object.keys(this.pilih).length;
      var bulk = o.pilih && sel && o.aksiMassal ? '<div class="bulk"><span>' + sel + ' dipilih</span>' + o.aksiMassal(sel) + '<button type="button" class="btn hantu kecil" data-batal-pilih>Batal</button></div>' : '';
      var semuaOn = hal.length && hal.every(function (r) { return self.pilih[r.id]; });
      var th = (o.pilih ? '<th class="w1"><input type="checkbox" data-semua aria-label="Pilih semua di halaman ini"' + (semuaOn ? ' checked' : '') + '></th>' : '') + o.kolom.map(function (c) {
        var urut = c.sort !== false && c.label;
        var cls = (urut ? 'urut ' : '') + (self.st.sort === c.k ? self.st.dir : '') + ' ' + (c.kelas || '');
        return '<th' + (urut ? ' data-k="' + c.k + '"' : '') + ' class="' + cls + '"' + (c.lebar ? ' style="width:' + c.lebar + '"' : '') + '>' + esc(c.label || '') + (urut ? '<span class="pa">' + (self.st.sort === c.k ? (self.st.dir === 'desc' ? '▼' : '▲') : '↕') + '</span>' : '') + '</th>';
      }).join('');
      var mulai = (this.st.hal - 1) * per;
      var tb = hal.map(function (r, i) {
        return '<tr data-id="' + esc(r.id) + '" class="' + (self.pilih[r.id] ? 'pilih' : '') + (o.kelasBaris ? ' ' + o.kelasBaris(r) : '') + '"' + (o.klikBaris ? ' style="cursor:pointer"' : '') + '>' +
          (o.pilih ? '<td><input type="checkbox" data-pilih="' + esc(r.id) + '" aria-label="Pilih"' + (self.pilih[r.id] ? ' checked' : '') + '></td>' : '') +
          o.kolom.map(function (c) {
            var v = c.render ? c.render(r, mulai + i) : esc(r[c.k] === undefined || r[c.k] === null || r[c.k] === '' ? '–' : r[c.k]);
            return '<td class="' + (c.mono ? 'mono ' : '') + (c.kelas || '') + (c.utamaHp ? ' utama-hp' : '') + '"' + (c.labelHp ? ' data-l="' + esc(c.labelHp) + '"' : '') + '>' + v + '</td>';
          }).join('') + '</tr>';
      }).join('');
      var isi = n ? '<div class="tbl-wrap"><table class="tbl ' + (o.padat ? 'padat ' : '') + (o.kartuHp ? 'tbl-kartu' : '') + '"><thead><tr>' + th + '</tr></thead><tbody>' + tb + '</tbody></table></div>'
        : '<div style="padding:16px">' + (o.kosong || kosong('cari', 'Tidak ada data', this.st.q ? 'Coba kata kunci lain.' : '')) + '</div>';
      var nav = '';
      if (jml > 1) {
        var hs = [], c = this.st.hal;
        for (var p = 1; p <= jml; p++) if (p === 1 || p === jml || Math.abs(p - c) <= 1) hs.push(p); else if (hs[hs.length - 1] !== '…') hs.push('…');
        nav = '<div class="hal-nav"><button data-hal="' + (c - 1) + '"' + (c <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">‹</button>' + hs.map(function (p) { return p === '…' ? '<span>…</span>' : '<button data-hal="' + p + '" class="' + (p === c ? 'on' : '') + '">' + p + '</button>'; }).join('') +
          '<button data-hal="' + (c + 1) + '"' + (c >= jml ? ' disabled' : '') + ' aria-label="Berikutnya">›</button></div>';
      }
      var kaki = n && !o.tanpaKaki ? '<div class="tbl-foot"><span>Menampilkan ' + (mulai + 1) + '–' + Math.min(n, mulai + per) + ' dari ' + n + (o.satuan ? ' ' + o.satuan : '') + '</span>' +
        '<span style="display:flex;gap:10px;align-items:center"><select class="in kecil" data-per style="width:auto">' + [10, 25, 50, 100].map(function (x) { return '<option' + (x === per ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' + nav + '</span></div>' : '';
      this.el.innerHTML = bulk + isi + kaki;
      var bp = this.el.querySelector('[data-batal-pilih]'); if (bp) bp.onclick = function () { self.kosongkanPilihan(); };
      if (o.setelahRender) o.setelahRender(this.el);
    }
  };

  /* ---------- Tooltip grafik ---------- */
  var tip = null;
  document.addEventListener('mousemove', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); }
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
    var x = e.clientX + 12, y = e.clientY - 34; if (x + tip.offsetWidth > innerWidth - 8) x = e.clientX - tip.offsetWidth - 12;
    tip.style.left = x + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }, { passive: true });

  /* ---------- Grafik ---------- */
  /* Palet v1.2: keluarga biru (biru elektrik → biru langit), selaras dengan seluruh antarmuka */
  var WARNA = ['#1D3FE0', '#4F74FF', '#22B8F0', '#8FA6FF', '#0B2A9E', '#5BD0F7'];
  function warnaSeri(i) { return getComputedStyle(document.documentElement).getPropertyValue('--tema') === 'gelap' ? WARNA[i % WARNA.length] : WARNA[i % WARNA.length]; }
  function batang(data, o) {
    o = o || {};
    if (!data.length) return kosong('laporan', 'Belum ada data', o.kosong || '');
    var W0 = innerWidth < 600 ? 360 : (o.lebar || 560), H0 = o.tinggi || (innerWidth < 600 ? 200 : 220), kiri = 34, bawah = 34, atas = 18, lebarArea = W0 - kiri - 8, tinggiArea = H0 - bawah - atas;
    var maks = o.maks || Math.max.apply(null, data.map(function (d) { return d.nilai || 0; }).concat([1]));
    if (!o.maks && maks < 20) maks = Math.max(4, Math.ceil(maks / 4) * 4);
    var lb = lebarArea / data.length, bw = Math.min(46, lb * .6), garis = '';
    for (var g = 0; g <= 4; g++) { var y = atas + tinggiArea - tinggiArea * g / 4; garis += '<line class="grid" x1="' + kiri + '" x2="' + (W0 - 8) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (kiri - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(maks * g / 4) + '</text>'; }
    var bars = data.map(function (d, i) {
      var v = d.nilai || 0, h = tinggiArea * v / maks, x = kiri + lb * i + (lb - bw) / 2, y = atas + tinggiArea - h;
      var lbl = String(d.label); if (lbl.length > 12 && data.length > 5) lbl = lbl.slice(0, 11) + '…';
      var wr = d.warna || (o.warnaWarni ? WARNA[i % WARNA.length] : '');
      return '<rect class="bar' + (d.alt ? ' alt' : '') + (wr ? ' w' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="6"' + (wr ? ' style="--wb:' + wr + '"' : '') + ' data-tip="' + esc(d.tip || (d.label + ': ' + angka(v) + (o.satuan || ''))) + '"/>' +
        (o.label !== false ? '<text class="nilai" x="' + (x + bw / 2) + '" y="' + (y - 5) + '" text-anchor="middle">' + angka(v) + (o.satuan || '') + '</text>' : '') +
        '<text x="' + (x + bw / 2) + '" y="' + (H0 - bawah + 16) + '" text-anchor="middle">' + esc(lbl) + '</text>';
    }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + W0 + ' ' + H0 + '" role="img" aria-label="' + esc(o.judul || 'Grafik batang') + '">' + garis + bars + '</svg>';
  }
  function garis(data, o) {
    o = o || {};
    if (!data.length) return kosong('tren', 'Belum ada data', o.kosong || '');
    var W0 = innerWidth < 600 ? 360 : (o.lebar || 560), H0 = o.tinggi || (innerWidth < 600 ? 200 : 220), kiri = 34, bawah = 34, atas = 18, la = W0 - kiri - 20, ta = H0 - bawah - atas;
    var vals = data.map(function (d) { return d.nilai || 0; });
    var mn = o.min !== undefined ? o.min : Math.max(0, Math.floor(Math.min.apply(null, vals) / 10) * 10 - 10), mx = o.maks || Math.max(mn + 10, Math.ceil(Math.max.apply(null, vals) / 10) * 10);
    var xs = function (i) { return kiri + 10 + (data.length === 1 ? la / 2 : la * i / (data.length - 1)); }, ys = function (v) { return atas + ta - ta * (v - mn) / (mx - mn); };
    var gr = '';
    for (var g = 0; g <= 4; g++) { var v = mn + (mx - mn) * g / 4, y = ys(v); gr += '<line class="grid" x1="' + kiri + '" x2="' + (W0 - 8) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (kiri - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(v) + '</text>'; }
    var pts = data.map(function (d, i) { return xs(i).toFixed(1) + ',' + ys(d.nilai || 0).toFixed(1); });
    var area = 'M' + xs(0) + ',' + (atas + ta) + ' L' + pts.join(' L') + ' L' + xs(data.length - 1) + ',' + (atas + ta) + ' Z';
    var tit = data.map(function (d, i) { return '<circle class="titik" cx="' + xs(i) + '" cy="' + ys(d.nilai || 0) + '" r="4.5" data-tip="' + esc(d.label + ': ' + angka(d.nilai) + (o.satuan || '')) + '"/>' +
      '<text x="' + xs(i) + '" y="' + (H0 - bawah + 16) + '" text-anchor="middle">' + esc(d.label) + '</text>'; }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + W0 + ' ' + H0 + '" role="img" aria-label="' + esc(o.judul || 'Grafik garis') + '">' + gr + '<path class="area" d="' + area + '"/><polyline class="garis" points="' + pts.join(' ') + '"/>' + tit + '</svg>';
  }
  function donat(seg, tengah, o) {
    o = o || {};
    var total = seg.reduce(function (a, s) { return a + (s.nilai || 0); }, 0);
    var r = 60, c = 2 * Math.PI * r, off = 0;
    var lingkar = total ? seg.map(function (s, i) {
      var p = (s.nilai || 0) / total, len = p * c, jeda = len > 4 && p < 1 ? 2 : 0;          // celah tipis antar-ruas
      var h = !len ? '' : '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + (s.warna || WARNA[i % WARNA.length]) + '" stroke-width="26" stroke-dasharray="' + (len - jeda).toFixed(2) + ' ' + (c - len + jeda).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 80 80)" data-tip="' + esc(s.label + ': ' + s.nilai + ' (' + Math.round(p * 100) + '%)') + '"/>';
      off += len; return h;
    }).join('') : '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--border)" stroke-width="26"/>';
    var leg = seg.map(function (s, i) { return '<div><i style="background:' + (s.warna || WARNA[i % WARNA.length]) + '"></i><span>' + esc(s.label) + '</span><span>' + s.nilai + (total ? ' · ' + Math.round((s.nilai || 0) / total * 100) + '%' : '') + '</span></div>'; }).join('');
    return '<div class="donat-wrap"><svg viewBox="0 0 160 160" role="img" aria-label="' + esc(o.judul || 'Diagram donat') + '">' + lingkar +
      '<text x="80" y="78" text-anchor="middle" style="font:700 26px var(--fd);fill:var(--text)">' + esc(tengah ? tengah.angka : total) + '</text><text x="80" y="98" text-anchor="middle" style="font:500 11px var(--f);fill:var(--text-2)">' + esc(tengah ? tengah.label : 'Total') + '</text></svg><div class="legenda">' + leg + '</div></div>';
  }

  Object.assign(W, { kosong: kosong, kepala: kepala, kpi: kpi, chip: chip, tombol: tombol, aksiBaris: aksiBaris, cincin: cincin, pil: pil, tabs: tabs, progres: progres, statusChip: statusChip, Tabel: Tabel, Grafik: { batang: batang, garis: garis, donat: donat, WARNA: WARNA } });
})(window);
