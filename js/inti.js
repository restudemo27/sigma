/* =====================================================================
 * SIGMA — inti frontend: utilitas, klien API, lapisan data (SWR + batch +
 * prefetch), sesi, router instan, kerangka aplikasi, modal & toast.
 * Pola gas-scale-turbo2: 1 klik ≤ 1 perjalanan jaringan, kembali ke menu = 0.
 * ===================================================================== */
(function (W) {
  'use strict';
  var CFG = W.CONFIG || {};
  var VERSI = '1.2.0';                                   // versi aplikasi (tidak lagi dibaca dari config.js)

  /* ---------- Utilitas ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return s === null || s === undefined ? '' : String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function keTgl(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function fmtTgl(s, panjang) {
    var d = keTgl(s); if (!d) return s || '';
    var b = BULAN[d.getMonth()];
    return panjang ? HARI[d.getDay() || 7] + ', ' + d.getDate() + ' ' + b + ' ' + d.getFullYear() : d.getDate() + ' ' + b.slice(0, 3) + ' ' + d.getFullYear();
  }
  function fmtBulan(ym) { var p = String(ym).split('-'); return p.length >= 2 ? BULAN[+p[1] - 1] + ' ' + p[0] : ym; }
  function fmtWaktu(s) { if (!s) return ''; var t = String(s); return fmtTgl(t.slice(0, 10)) + (t.length > 10 ? ' ' + t.slice(11, 16) : ''); }
  function hariKe(d) { var n = (d || new Date()).getDay(); return n === 0 ? 7 : n; }
  function ukuran(b) { b = +b || 0; return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(1) + ' GB'; }
  function inisial(n) { return String(n || '?').replace(/[^A-Za-z\s]/g, '').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase() || '?'; }
  function angka(n, d) { return n === null || n === undefined || n === '' ? '–' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 1 : d }); }
  /* Avatar: foto profil bila ada, selain itu inisial */
  function avatar(u) { u = u || {}; return u.foto ? '<img src="' + esc(u.foto) + '" alt="">' : esc(inisial(u.nama)); }
  function sapa() { var h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }
  function urutNama(a, b) { return String(a.nama || '').localeCompare(String(b.nama || ''), 'id', { numeric: true }); }

  /* ---------- Status & data referensi dari boot ---------- */
  var S = { boot: null, ta: '', sem: '1' };
  function R() { return S.boot || { kelas: [], mapel: [], pengguna: [], pengampu: [], ta: [], me: { peran: [] }, pengaturan: {}, pilihan: {} }; }
  function peta(arr) { var m = {}; (arr || []).forEach(function (x) { m[x.id] = x; }); return m; }
  var _pk = null, _pm = null, _pg = null, _pv = null;
  function segarPeta() { _pk = peta(R().kelas); _pm = peta(R().mapel); _pg = peta(R().pengguna); _pv = hashData([R().kelas.length, R().mapel.length, R().pengguna.length]); }
  function kelas(id) { if (!_pk) segarPeta(); return _pk[id]; }
  function mapel(id) { if (!_pm) segarPeta(); return _pm[id]; }
  function guru(id) { if (!_pg) segarPeta(); return _pg[id]; }
  function namaKelas(id) { var k = kelas(id); return k ? k.nama : (id ? '—' : ''); }
  function namaMapel(id) { var m = mapel(id); return m ? m.nama : (id ? '—' : 'Harian (wali kelas)'); }
  function namaGuru(id) { if (id === 'darurat') return 'Akses Darurat'; var g = guru(id); return g ? g.nama : (id ? '—' : ''); }
  function me() { return R().me || { peran: [] }; }
  function punya(p) { return me().peran.indexOf(p) > -1; }
  function adm() { return punya('admin'); }
  function lihatSemua() { return adm() || punya('kepsek'); }
  function taDipilih() { return R().ta.filter(function (t) { return t.id === S.ta; })[0] || null; }
  function modeArsip() { return S.ta && S.ta !== R().taAktif; }
  function kelasTA(taId) { return R().kelas.filter(function (k) { return k.taId === (taId || S.ta); }).sort(urutNama); }
  function pengampuSaya(taId) { var id = me().id; return R().pengampu.filter(function (p) { return p.taId === (taId || S.ta) && p.guruId === id; }); }
  function kelasWaliSaya(taId) { var id = me().id; return kelasTA(taId).filter(function (k) { return k.waliId === id; }); }
  /* Kelas yang bisa dipakai pengguna untuk input (mengajar / wali / admin). */
  function kelasSaya(taId) {
    if (adm()) return kelasTA(taId);
    var ids = {}; pengampuSaya(taId).forEach(function (p) { ids[p.kelasId] = 1; }); kelasWaliSaya(taId).forEach(function (k) { ids[k.id] = 1; });
    return kelasTA(taId).filter(function (k) { return ids[k.id] || (punya('kepsek')); });
  }
  function mapelDiKelas(kelasId, taId) {
    var semua = adm() || kelasWaliSaya(taId).some(function (k) { return k.id === kelasId; }) || punya('kepsek');
    var ids = {};
    R().pengampu.forEach(function (p) { if (p.taId === (taId || S.ta) && p.kelasId === kelasId && (semua || p.guruId === me().id)) ids[p.mapelId] = 1; });
    var daftar = R().mapel.filter(function (m) { return ids[m.id]; });
    if (!daftar.length && adm()) daftar = R().mapel.filter(function (m) { return m.aktif; });
    var milik = {}; pengampuSaya(taId).forEach(function (p) { if (p.kelasId === kelasId) milik[p.mapelId] = 1; });
    return daftar.sort(function (a, b) { return (milik[b.id] ? 1 : 0) - (milik[a.id] ? 1 : 0) || (+a.urut || 99) - (+b.urut || 99) || urutNama(a, b); });
  }
  function opsi(daftar, nilai, kosong, label) {
    var h = kosong ? '<option value="">' + esc(kosong) + '</option>' : '';
    return h + (daftar || []).map(function (x) {
      var v = typeof x === 'object' ? x.id : x, t = typeof x === 'object' ? (label ? label(x) : x.nama) : x;
      return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }
  function ctxTA() { return { taId: S.ta, semester: S.sem }; }

  /* ---------- Bilah progres ---------- */
  var Muat = { n: 0, el: null, t: null,
    mulai: function () { this.el = this.el || $('#muat'); if (!this.el) return; this.n++; clearTimeout(this.t); this.el.classList.add('on'); this.el.style.width = Math.min(85, 20 + this.n * 15) + '%'; },
    selesai: function () { if (!this.el) return; this.n = Math.max(0, this.n - 1); if (!this.n) { var e = this.el; e.style.width = '100%'; this.t = setTimeout(function () { e.classList.remove('on'); e.style.width = '0'; }, 250); } }
  };

  /* ---------- Klien API ---------- */
  var BACA = {};
  function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  var TANPA_INVALIDASI = { 'auth.keluarSemua': 1, 'sistem.backup': 1, 'sistem.backupJadwal': 1, 'rahasia.gantiDarurat': 1 };
  aksiBaca('auth.config auth.boot dash.data siswa.list jadwal.list jurnal.list absensi.get absensi.rekap nilai.list nilai.rekap catatan.list wali.ringkasan perangkat.list perangkat.versi berkas.list berkas.unduh laporan.data pengguna.list rahasia.status sistem.kapasitas sistem.log sistem.backupList migrasi.pindai');
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);

  var API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    siap: function () { return CFG.GAS_API_URL && !/GANTI|XXXX/.test(CFG.GAS_API_URL); },
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && !TANPA_INVALIDASI[action]) Data.setelahTulis(o.sesudah, res.sesudah);
        else if (TANPA_INVALIDASI[action] && res.sesudah) Data.isiSesudah(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = W.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 60000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },          // simple request: tanpa preflight CORS
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          if (self.putus) { self.putus = false; Shell.statusJaringan(); }
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true; Shell.statusJaringan();
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (navigator.onLine === false ? 'Anda sedang offline. Periksa koneksi internet.' : 'Tidak dapat terhubung ke server.'));
        });
    },
    hangatkan: function (lingkup) {
      if (!this.siap()) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  /* ---------- Lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------- */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, segarServer) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var payload = segarServer ? Object.assign({ _fresh: true }, p) : p;
      var pr = this._antre(a, payload, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      this.isiSesudah(minta, hasil);
    },
    isiSesudah: function (minta, hasil) {
      var self = this;
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) {
          var p = Object.assign({}, q[1] || {}); delete p._fresh;
          self.c[self.kunci(q[0], p)] = { d: r.data, t: Date.now(), h: hashData(r.data) };
          if (q[0] === 'auth.boot') Sesi.terapkanBoot(r.data);
        }
      });
      this.simpanSesi();
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (W.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('berkas.unduh') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ---------- Sesi ---------- */
  var Sesi = {
    uid: '',
    muat: function () { try { API.token = localStorage.getItem('sigma_tok') || ''; this.uid = localStorage.getItem('sigma_uid') || ''; } catch (e) { } return !!API.token; },
    simpanToken: function (t) { API.token = t; try { localStorage.setItem('sigma_tok', t); } catch (e) { } },
    simpan: function (token, me) { this.simpanToken(token); this.uid = me.id; try { localStorage.setItem('sigma_uid', me.id); } catch (e) { } },
    hapus: function () {
      Data.hapusSemua();
      try { sessionStorage.removeItem('boot_' + this.uid); localStorage.removeItem('sigma_tok'); localStorage.removeItem('sigma_uid'); } catch (e) { }
      API.token = ''; this.uid = ''; S.boot = null; _pk = _pm = _pg = null; HST = {};
    },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
    terapkanBoot: function (b) {
      if (!b) return;
      var taLama = S.ta;
      S.boot = b; _pk = _pm = _pg = null;
      if (!S.ta || !b.ta.some(function (t) { return t.id === S.ta; })) { S.ta = b.taAktif; S.sem = b.semesterAktif || '1'; }
      else if (S.ta === b.taAktif && taLama !== S.ta) S.sem = b.semesterAktif || '1';
      try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); localStorage.setItem('sigma_cfg', JSON.stringify({ appName: b.pengaturan.appName, sekolah: b.pengaturan.sekolah, logo: b.pengaturan.logo, aksen: b.pengaturan.aksen, googleClientId: (JSON.parse(localStorage.getItem('sigma_cfg') || '{}').googleClientId) || '' })); } catch (e) { }
      Tema.aksen(b.pengaturan.aksen);
      if (Shell.ada) Shell.perbarui();
    },
    muatBoot: function () { return T('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
    berakhir: function (pesan) {
      if (!API.token) return;
      this.hapus();
      Toast.tampil(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'bad');
      App.keLogin();
    },
    keluar: function () { this.hapus(); App.keLogin(); }
  };

  /* ---------- Tema ---------- */
  var Tema = {
    mode: function () { try { return localStorage.getItem('sigma_tema') || 'auto'; } catch (e) { return 'auto'; } },
    gelap: function () { var m = this.mode(); return m === 'gelap' || (m === 'auto' && W.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); },
    terapkan: function () {
      document.documentElement.setAttribute('data-tema', this.gelap() ? 'gelap' : 'terang');
      var m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', this.gelap() ? '#080C26' : getComputedStyle(document.documentElement).getPropertyValue('--bar-a').trim() || '#1D3FE0');
    },
    atur: function (m) { try { localStorage.setItem('sigma_tema', m); } catch (e) { } this.terapkan(); },
    ganti: function () { this.atur(this.gelap() ? 'terang' : 'gelap'); },
    aksen: function (a) { document.documentElement.setAttribute('data-aksen', a || 'navy'); this.terapkan(); }
  };

  /* ---------- Toast, modal, konfirmasi, menu ---------- */
  var Toast = {
    tampil: function (pesan, jenis, ms) {
      var w = $('.toast-w'); if (!w) { w = document.createElement('div'); w.className = 'toast-w'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
      var t = document.createElement('div'); t.className = 'toast ' + (jenis || 'ok');
      t.innerHTML = ik(jenis === 'bad' ? 'peringatan' : jenis === 'info' ? 'info' : 'centang') + '<span>' + esc(pesan) + '</span>';
      w.appendChild(t);
      setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, ms || (jenis === 'bad' ? 6000 : 3500));
    },
    galat: function (e) { Toast.tampil((e && e.message) || 'Terjadi kesalahan.', 'bad'); }
  };

  var Modal = {
    buka: function (o) {
      var lapis = document.createElement('div'); lapis.className = 'lapis';
      lapis.innerHTML = '<div class="modal ' + (o.ukuran || '') + '" role="dialog" aria-modal="true" aria-labelledby="mjudul"><div class="modal-h"><div><h2 id="mjudul">' + esc(o.judul) + '</h2>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') +
        '</div><button class="btn hantu ikon" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div><div class="modal-b"></div>' + (o.tanpaKaki ? '' : '<div class="modal-f"></div>') + '</div>';
      var badan = $('.modal-b', lapis), kaki = $('.modal-f', lapis), fokusLama = document.activeElement;
      if (typeof o.isi === 'string') badan.innerHTML = o.isi; else if (o.isi) badan.appendChild(o.isi);
      var h = { el: lapis, badan: badan, kaki: kaki, tutup: function (v) { lapis.remove(); document.removeEventListener('keydown', esc_); if (fokusLama && fokusLama.focus) fokusLama.focus(); if (o.saatTutup) o.saatTutup(v); } };
      (o.tombol || []).forEach(function (t) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (t.kelas || ''); b.innerHTML = (t.ikon ? ik(t.ikon) : '') + esc(t.label);
        b.onclick = function () {
          if (!t.aksi) return h.tutup();
          var r = t.aksi(h, b);
          if (r && r.then) { b.classList.add('sibuk'); r.then(function (v) { b.classList.remove('sibuk'); if (v !== false) h.tutup(v); }, function (e) { b.classList.remove('sibuk'); if (e && e.fields) tandaiSalah(badan, e.fields); Toast.galat(e); }); }
          else if (r !== false) h.tutup(r);
        };
        kaki.appendChild(b);
      });
      function esc_(e) { if (e.key === 'Escape' && !o.wajib) h.tutup(); }
      document.addEventListener('keydown', esc_);
      lapis.addEventListener('mousedown', function (e) { if (e.target === lapis && !o.wajib) h.tutup(); });
      $('[data-tutup]', lapis).onclick = function () { h.tutup(); };
      document.body.appendChild(lapis);
      if (o.siap) o.siap(h);
      setTimeout(function () { var f = $('[autofocus]', badan) || $('input:not([type=hidden]):not([type=checkbox]),select,textarea', badan); if (f && W.innerWidth > 767) f.focus(); }, 30);
      return h;
    }
  };
  function konfirm(pesan, o) {
    o = o || {};
    return new Promise(function (ok) {
      Modal.buka({ judul: o.judul || 'Konfirmasi', ukuran: 'sempit', isi: '<p>' + esc(pesan) + '</p>' + (o.detail ? '<p class="bantu" style="margin-top:6px">' + esc(o.detail) + '</p>' : ''),
        saatTutup: function (v) { ok(v === true); },
        tombol: [{ label: 'Batal' }, { label: o.label || 'Ya, lanjutkan', kelas: o.bahaya ? 'bahaya isi' : 'utama', aksi: function () { return true; } }] });
    });
  }
  function infoSekali(judul, html) { Modal.buka({ judul: judul, ukuran: 'sempit', isi: html, tombol: [{ label: 'Saya sudah mencatat', kelas: 'utama' }], wajib: true }); }
  var _menu = null;
  function menuPop(anchor, isiHtml, onKlik) {
    tutupMenu();
    var m = document.createElement('div'); m.className = 'menu-pop'; m.innerHTML = isiHtml; document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    var left = Math.min(W.innerWidth - w - 12, Math.max(12, r.right - w)), top = r.bottom + 6;
    if (top + h > W.innerHeight - 12) top = Math.max(12, r.top - h - 6);
    m.style.left = left + 'px'; m.style.top = top + 'px';
    m.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) { tutupMenu(); onKlik && onKlik(b.getAttribute('data-m'), b); } });
    setTimeout(function () { document.addEventListener('mousedown', luar); document.addEventListener('keydown', escM); }, 0);
    function luar(e) { if (!m.contains(e.target)) tutupMenu(); }
    function escM(e) { if (e.key === 'Escape') tutupMenu(); }
    _menu = { el: m, lepas: function () { document.removeEventListener('mousedown', luar); document.removeEventListener('keydown', escM); } };
    return m;
  }
  function tutupMenu() { if (_menu) { _menu.el.remove(); _menu.lepas(); _menu = null; } }

  /* ---------- Formulir ---------- */
  function bacaForm(el) {
    var o = {};
    $$('[name]', el).forEach(function (i) {
      if (i.type === 'checkbox') { if (i.hasAttribute('data-multi')) { o[i.name] = o[i.name] || []; if (i.checked) o[i.name].push(i.value); } else o[i.name] = i.checked; }
      else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; }
      else o[i.name] = i.value.trim ? i.value.trim() : i.value;
    });
    return o;
  }
  function tandaiSalah(el, fields) {
    $$('.salah', el).forEach(function (x) { x.remove(); }); $$('.in.err', el).forEach(function (x) { x.classList.remove('err'); });
    Object.keys(fields || {}).forEach(function (k) {
      var i = $('[name="' + k + '"]', el); if (!i) return;
      i.classList.add('err'); var s = document.createElement('span'); s.className = 'salah'; s.textContent = fields[k];
      (i.closest('.f') || i.parentNode).appendChild(s); i.focus();
    });
  }
  /* Kredit pembuat (logo diberi latar putih kecil agar terbaca di latar gelap) */
  function kreditRM() { return '<span class="kredit-rm">Dibuat oleh <span class="by-rm"><img src="./icons/rm-digital-studio.png" alt="" width="26" height="16"><b>RM Digital Studio</b></span></span>'; }
  function f(label, input, bantu, kls) { return '<div class="f ' + (kls || '') + '"><label>' + esc(label) + '</label>' + input + (bantu ? '<small>' + bantu + '</small>' : '') + '</div>'; }
  function sibuk(btn, pr) { btn.classList.add('sibuk'); return pr.then(function (v) { btn.classList.remove('sibuk'); return v; }, function (e) { btn.classList.remove('sibuk'); throw e; }); }
  function keB64(file) { return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = function () { gagal(new Error('Berkas tidak bisa dibaca.')); }; r.readAsDataURL(file); }); }
  var MIME_EXT = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', txt: 'text/plain', csv: 'text/csv', zip: 'application/zip' };
  function mimeDari(file) { var ext = String(file.name).split('.').pop().toLowerCase(); return MIME_EXT[ext] || file.type || 'application/octet-stream'; }
  function siapkanBerkas(file) {
    var batas = (R().pilihan.batasBerkasMB || 10) * 1048576;
    if (file.size > batas) return Promise.reject(new Error('Ukuran berkas maksimal ' + (batas / 1048576) + ' MB.'));
    return keB64(file).then(function (b64) { return { nama: file.name, mime: mimeDari(file), b64: b64 }; });
  }
  function jenisFile(nama, mime) {
    var e = String(nama || '').split('.').pop().toLowerCase();
    if (/pdf/.test(e)) return ['PDF', 'pdf']; if (/docx?/.test(e)) return ['DOC', 'doc']; if (/xlsx?|csv/.test(e)) return ['XLS', 'xls'];
    if (/pptx?/.test(e)) return ['PPT', 'doc']; if (/png|jpe?g|webp|gif/.test(e)) return ['IMG', '']; if (/zip/.test(e)) return ['ZIP', '']; return [e.toUpperCase().slice(0, 4) || 'FILE', ''];
  }

  /* ---------- Router instan ---------- */
  var H = {}, HST = {};
  var Router = {
    seq: 0, sekarang: null, penjaga: null,
    daftar: function (id, def) { def.id = id; H[id] = def; },
    titip: function (id, o) { HST[id] = Object.assign(HST[id] || {}, o); },
    parse: function () {
      var h = (location.hash || '#/beranda').slice(2), q = {}, i = h.indexOf('?');
      if (i > -1) { h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, i); }
      var bagian = h.split('/').filter(Boolean);
      return { id: bagian[0] || 'beranda', args: bagian.slice(1), q: q };
    },
    ke: function (hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
    boleh: function (def) { return !def.peran || def.peran.some(punya) || (def.boleh && def.boleh()); },
    tampilkan: function (diam) {
      var r = this.parse(), def = H[r.id];
      if (!def || !this.boleh(def)) { location.replace('#/beranda'); return; }
      var self = this, seq = ++this.seq, isi = $('#isi'), el = document.createElement('div'), nanti = [], pend = {};
      el.className = 'isi-hal'; el.setAttribute('data-halaman', r.id);
      var ctx = {
        el: el, q: r.q, args: r.args, id: r.id, st: HST[r.id] = HST[r.id] || {},
        basi: function () { return seq !== self.seq; },
        on: function (tipe, sel, fn) {
          if (!pend[tipe]) { pend[tipe] = []; el.addEventListener(tipe, function (e) { pend[tipe].forEach(function (h) { var t = e.target.closest && e.target.closest(h.s); if (t && el.contains(t)) h.fn(e, t); }); }); }
          pend[tipe].push({ s: sel, fn: fn });
        },
        nanti: function (fn) { nanti.push(fn); },
        muatUlang: function () { self.muatUlang(); }
      };
      this.sekarang = { r: r, def: def, ctx: ctx };
      Shell.tandaiMenu(r.id, def);
      var kerangka = null;
      if (!diam) kerangka = setTimeout(function () { if (seq === self.seq) isi.innerHTML = '<div class="isi-hal"><div class="kerangka"><i style="width:40%;height:28px"></i><i class="b"></i><i class="b"></i></div></div>'; }, 90);
      var gulir = W.scrollY;
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(kerangka);
        if (seq !== self.seq) return;
        isi.classList.remove('memuat-ulang');
        isi.innerHTML = ''; isi.appendChild(el);
        if (diam) W.scrollTo(0, gulir); else if (!self._kembali) W.scrollTo(0, 0);
        self._kembali = false;
        document.title = (def.judul ? def.judul + ' · ' : '') + (R().pengaturan.appName || 'SIGMA');
        nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      }).catch(function (e) {
        clearTimeout(kerangka);
        if (seq !== self.seq) return;
        isi.classList.remove('memuat-ulang');
        console.error(e);
        isi.innerHTML = '<div class="isi-hal"><div class="kosong">' + ik('peringatan') + '<b>Halaman gagal dimuat</b><span>' + esc(e && e.message) + '</span><button class="btn utama" onclick="Router.muatUlang()">' + ik('segarkan') + 'Coba lagi</button></div></div>';
      });
    },
    segarkanDiam: debounce(function () { if (Router.sekarang && !document.querySelector('.lapis') && !(Router.penjaga && Router.penjaga())) Router.tampilkan(true); }, 120),
    muatUlang: function () { var isi = $('#isi'); if (isi) isi.classList.add('memuat-ulang'); this.tampilkan(true); }
  };
  W.addEventListener('hashchange', function (e) {
    if (!S.boot) return;
    if (Router.penjaga) {
      var pesan = Router.penjaga();
      if (pesan && !confirm(pesan)) { history.replaceState(null, '', e.oldURL.slice(e.oldURL.indexOf('#'))); return; }
    }
    Router.penjaga = null;
    Shell.tutupLaci();
    Router.tampilkan();
  });
  W.addEventListener('popstate', function () { Router._kembali = true; });

  /* Prefetch berdasarkan niat: kursor/jari mendekati tautan menu. */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (!S.boot) return;
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = H[id];
      if (!d || !d.muat || !Router.boleh(d) || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });

  /* ---------- Kerangka aplikasi (shell) ---------- */
  var MENU = [
    { id: 'beranda', label: 'Beranda', ikon: 'beranda' },
    { id: 'siswa', label: 'Data Siswa', ikon: 'siswa' },
    { id: 'kelas', label: 'Kelas & Mapel', ikon: 'kelas' },
    { id: 'jadwal', label: 'Tahun Ajaran & Jadwal', ikon: 'kalender' },
    { id: 'jurnal', label: 'Jurnal Mengajar', ikon: 'jurnal', bdg: 'jurnal' },
    { id: 'absensi', label: 'Absensi', ikon: 'absensi', bdg: 'absensi' },
    { id: 'nilai', label: 'Nilai', ikon: 'nilai' },
    { id: 'perangkat', label: 'Perangkat Ajar', ikon: 'perangkat' },
    { id: 'wali', label: 'Wali Kelas', ikon: 'wali' },
    { id: 'arsip', label: 'Dokumen & Arsip', ikon: 'arsip' },
    { id: 'laporan', label: 'Laporan', ikon: 'laporan' },
    { id: 'generator', label: 'Generator Dokumen', ikon: 'generator' },
    { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan' }
  ];
  var Shell = {
    ada: false, badge: {},
    gambar: function () {
      var app = $('#app');
      app.innerHTML =
        '<div class="shell">' +
        '<aside class="side" aria-label="Navigasi utama"><div class="brand"><div class="logo" id="sb-logo"></div><div><b id="sb-nama"></b><small id="sb-sekolah"></small></div></div>' +
        '<a class="laci-profil" id="laci-profil" href="#/pengaturan/akun"></a>' +
        '<nav class="nav" id="nav"></nav><div class="side-foot"><div class="kartu-hari" id="sb-hari"></div><div class="mode" id="sb-mode"><i></i><span></span></div><div class="side-kredit">' + kreditRM() + '</div></div></aside>' +
        '<div class="lapis-laci" id="lapis-laci"></div>' +
        '<div class="main"><header class="top">' +
        '<button class="btn-ikon menu-btn" id="btn-menu" aria-label="Buka menu">' + ik('menu') + '</button>' +
        '<div class="judul-top"><small id="sapa-top"></small><b id="judul-top"></b></div>' +
        '<div class="sel-ctx"><select class="in kecil" id="sel-ta" aria-label="Tahun ajaran"></select><select class="in kecil" id="sel-sem" aria-label="Semester"><option value="1">Semester Ganjil</option><option value="2">Semester Genap</option></select></div>' +
        '<div class="sp"></div>' +
        '<button class="btn-ikon" id="btn-tema" aria-label="Ganti tema terang/gelap"></button>' +
        '<button class="btn-ikon" id="btn-notif" aria-label="Pengingat">' + ik('lonceng') + '<span class="titik" hidden></span></button>' +
        '<button class="akun" id="btn-akun" aria-label="Menu akun"><span class="ava" id="ava"></span><span><b id="akun-nama"></b><small id="akun-peran"></small></span></button>' +
        '</header>' +
        '<div class="ctx-hp"><select class="in kecil" id="sel-ta-hp" aria-label="Tahun ajaran"></select><select class="in kecil" id="sel-sem-hp" aria-label="Semester"><option value="1">Ganjil</option><option value="2">Genap</option></select></div>' +
        '<main id="isi" tabindex="-1"></main>' +
        '<footer class="foot"><span id="foot-status"></span><span class="foot-kanan"><span>SIGMA v' + esc(VERSI) + ' · Sistem Informasi Guru dan Manajemen Administrasi</span>' + kreditRM() + '</span></footer></div>' +
        '<nav class="navbawah" id="navbawah" aria-label="Navigasi cepat"></nav></div>';
      this.ada = true;
      var self = this;
      $('#btn-menu').onclick = function () { $('.shell').classList.add('laci-on'); };
      $('#lapis-laci').onclick = function () { self.tutupLaci(); };
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('.shell.laci-on')) self.tutupLaci(); });
      $('#btn-tema').onclick = function () { Tema.ganti(); self.ikonTema(); };
      $('#btn-akun').onclick = function (e) { self.menuAkun(e.currentTarget); };
      $('#btn-notif').onclick = function (e) { self.menuNotif(e.currentTarget); };
      ['sel-ta', 'sel-ta-hp'].forEach(function (id) { $('#' + id).onchange = function () { self.gantiTA(this.value); }; });
      ['sel-sem', 'sel-sem-hp'].forEach(function (id) { $('#' + id).onchange = function () { S.sem = this.value; self.isiKonteks(); Router.tampilkan(); }; });
      W.addEventListener('online', function () { self.statusJaringan(); });
      W.addEventListener('offline', function () { self.statusJaringan(); });
      this.perbarui();
    },
    gantiTA: function (id) {
      S.ta = id; var t = taDipilih(); S.sem = t ? (t.id === R().taAktif ? (t.semesterAktif || '1') : S.sem) : '1';
      this.isiKonteks(); Router.tampilkan();
      if (modeArsip()) Toast.tampil('Mode arsip: menampilkan data tahun ajaran ' + (t ? t.nama : ''), 'info');
    },
    perbarui: function () {
      var p = R().pengaturan || {}, u = me();
      $('#sb-nama').textContent = p.appName || 'SIGMA';
      $('#sb-sekolah').textContent = p.sekolah || 'Sistem Informasi Guru';
      $('#sb-logo').innerHTML = p.logo ? '<img src="' + esc(p.logo) + '" alt="">' : ik('topi', 'lg');
      $('#ava').innerHTML = avatar(u);
      var lp = $('#laci-profil'); if (lp) lp.innerHTML = '<span class="ava besar">' + avatar(u) + '</span><span><b>' + esc(u.nama || '') + '</b><small>' + (u.nip ? 'NIP ' + esc(u.nip) : esc((u.peran || []).map(function (r) { return (R().pilihan.peran || {})[r] || r; }).join(' · '))) + '</small></span>';
      var sp = $('#sapa-top'); if (sp) sp.textContent = sapa() + ', ' + String(u.nama || '').split(/[\s,]+/)[0];
      $('#akun-nama').textContent = u.nama || '';
      $('#akun-peran').textContent = (u.peran || []).map(function (r) { return (R().pilihan.peran || {})[r] || r; }).join(' · ');
      this.gambarMenu(); this.isiKonteks(); this.ikonTema(); this.statusJaringan();
    },
    isiKonteks: function () {
      var html = R().ta.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === S.ta ? ' selected' : '') + '>TA ' + esc(t.nama) + (t.aktif ? '' : ' (arsip)') + '</option>'; }).join('') || '<option value="">Belum ada TA</option>';
      ['sel-ta', 'sel-ta-hp'].forEach(function (id) { var e = $('#' + id); if (e) e.innerHTML = html; });
      ['sel-sem', 'sel-sem-hp'].forEach(function (id) { var e = $('#' + id); if (e) e.value = S.sem; });
      var t = taDipilih(), fs = $('#foot-status');
      if (fs) fs.textContent = (API.putus ? 'Terputus' : 'Terhubung') + ' · Tahun Ajaran ' + (t ? t.nama : '–') + ' Semester ' + (S.sem === '2' ? 'Genap' : 'Ganjil');
      var sh = $('#sb-hari'); if (sh) sh.innerHTML = '<small>Hari ini</small><b>' + esc(fmtTgl(iso(), true)) + '</b>';
    },
    menuTerlihat: function () {
      return MENU.filter(function (m) { var d = H[m.id]; return d && Router.boleh(d); });
    },
    gambarMenu: function () {
      var self = this, nav = $('#nav'); if (!nav) return;
      nav.innerHTML = this.menuTerlihat().map(function (m) {
        var b = m.bdg && self.badge[m.bdg] ? '<span class="bdg">' + self.badge[m.bdg] + '</span>' : '';
        return '<a href="#/' + m.id + '" data-id="' + m.id + '">' + ik(m.ikon) + '<span>' + m.label + '</span>' + b + '</a>';
      }).join('');
      /* Navigasi bawah gaya aplikasi: 2 menu · tombol Input cepat menonjol · 2 menu */
      var bolehId = function (id) { return H[id] && Router.boleh(H[id]); };
      var slot = [['beranda', 'beranda', 'Beranda'], [bolehId('jadwal') ? 'jadwal' : 'absensi', 'kalender', bolehId('jadwal') ? 'Jadwal' : 'Absensi'], null,
        [bolehId('laporan') ? 'laporan' : 'arsip', bolehId('laporan') ? 'laporan' : 'arsip', bolehId('laporan') ? 'Laporan' : 'Arsip'], ['pengaturan', 'siswa', 'Akun', '#/pengaturan/akun']];
      $('#navbawah').innerHTML = slot.map(function (x) {
        if (!x) return '<button type="button" class="nb-fab" id="nb-input" aria-label="Input cepat" aria-haspopup="dialog"><span class="fab">' + ik('tambah') + '</span><span>Input</span></button>';
        return '<a href="' + (x[3] || '#/' + x[0]) + '" data-id="' + x[0] + '">' + ik(x[1]) + '<span>' + x[2] + '</span></a>';
      }).join('');
      $('#nb-input').onclick = function () { self.inputCepat(); };
      var md = $('#sb-mode span'); if (md) md.textContent = me().darurat ? 'Mode: Akses Darurat' : adm() ? 'Mode: Admin / Owner' : punya('kepsek') ? 'Mode: Kepala Sekolah' : punya('wali') ? 'Mode: Guru & Wali Kelas' : 'Mode: Guru';
      if (this.sekarang) this.tandaiMenu(this.sekarang, this.sekarangDef);
    },
    tandaiMenu: function (id, def) {
      this.sekarang = id; this.sekarangDef = def;
      $$('#nav a, #navbawah a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-id') === id); });
      var jt = $('#judul-top'); if (jt) jt.textContent = def ? def.judul : '';
    },
    tutupLaci: function () { var s = $('.shell'); if (s) s.classList.remove('laci-on'); },
    inputCepat: function () {
      var wali = adm() || punya('wali');
      var item = [['#/absensi', 'absensi', 'Absensi', 'Catat kehadiran hari ini'], ['#/jurnal?baru=1', 'jurnal', 'Jurnal', 'Tulis jurnal mengajar'],
        ['#/nilai', 'nilai', 'Nilai', 'Input nilai penilaian'], wali ? ['#/wali/catatan', 'catatan', 'Catatan siswa', 'Catatan perkembangan'] : ['#/perangkat?baru=1', 'perangkat', 'Perangkat ajar', 'Unggah atau tulis']];
      var lapis = document.createElement('div'); lapis.className = 'lembar-lapis';
      lapis.innerHTML = '<div class="lembar" role="dialog" aria-modal="true" aria-label="Input cepat"><span class="pegangan"></span><div class="lembar-h"><b>Input cepat</b><small>' + esc(fmtTgl(iso(), true)) + '</small></div>' +
        '<div class="lembar-isi">' + item.map(function (x) { return '<a href="' + x[0] + '"><span class="ik">' + ik(x[1]) + '</span><b>' + x[2] + '</b><small>' + x[3] + '</small></a>'; }).join('') + '</div>' +
        '<button type="button" class="btn lembar-tutup">Tutup</button></div>';
      var tutup = function () { lapis.classList.add('keluar'); setTimeout(function () { lapis.remove(); }, 180); document.removeEventListener('keydown', esc1); };
      var esc1 = function (e) { if (e.key === 'Escape') tutup(); };
      lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('a, .lembar-tutup')) tutup(); });
      document.addEventListener('keydown', esc1);
      document.body.appendChild(lapis);
      var a0 = lapis.querySelector('.lembar-isi a'); if (a0) a0.focus();
    },
    ikonTema: function () { var b = $('#btn-tema'); if (b) b.innerHTML = ik(Tema.gelap() ? 'matahari' : 'bulan'); },
    statusJaringan: function () {
      var m = $('#sb-mode'); if (!m) return;
      var putus = API.putus || navigator.onLine === false;
      m.classList.toggle('putus', putus);
      this.isiKonteks();
    },
    aturBadge: function (b) { this.badge = b || {}; this.gambarMenu(); },
    aturPengingat: function (daftar) { this.pengingat = daftar || []; var t = $('#btn-notif .titik'); if (t) t.hidden = !this.pengingat.length; },
    menuNotif: function (el) {
      var d = this.pengingat || [];
      menuPop(el, '<div class="kepala-menu"><b>Pengingat administrasi</b></div>' + (d.length ? d.map(function (p, i) {
        return '<button data-m="' + i + '">' + ik(p.jenis === 'absensi' ? 'absensi' : p.jenis.indexOf('jurnal') === 0 ? 'jurnal' : p.jenis === 'perangkat' ? 'perangkat' : 'peringatan') + '<span><b style="display:block">' + esc(p.judul) + '</b><small style="color:var(--text-2)">' + esc(p.detail || '') + '</small></span></button>';
      }).join('') : '<div class="kepala-menu">Tidak ada pengingat. Semua beres.</div>'), function (i) { Beranda.bukaPengingat(d[+i]); });
    },
    menuAkun: function (el) {
      var u = me();
      menuPop(el, '<div class="kepala-menu"><b style="display:block;color:var(--text);font-size:14px">' + esc(u.nama) + '</b>' + esc(u.email || '') + '</div><div class="sep"></div>' +
        '<button data-m="profil">' + ik('siswa') + 'Akun & kata sandi</button>' +
        '<button data-m="tema">' + ik('tema') + 'Tema & tampilan</button>' +
        (App.bisaPasang() ? '<button data-m="pasang">' + ik('ponsel') + 'Pasang aplikasi</button>' : '') +
        '<button data-m="segar">' + ik('segarkan') + 'Muat ulang data</button>' +
        '<div class="sep"></div><button data-m="keluar">' + ik('keluar') + 'Keluar</button>', function (m) {
        if (m === 'profil') Router.ke('#/pengaturan/akun');
        if (m === 'tema') Router.ke('#/pengaturan/tema');
        if (m === 'pasang') App.pasang();
        if (m === 'segar') { Data.hapusSemua(); Sesi.muatBoot().then(function () { Router.tampilkan(); Toast.tampil('Data dimuat ulang dari server.'); }, Toast.galat); }
        if (m === 'keluar') konfirm('Keluar dari SIGMA di perangkat ini?', { label: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); });
      });
    }
  };

  /* Simpan data induk lalu terapkan boot baru dalam 1 panggilan. */
  function simpanRef(aksi, payload, tambahan) {
    var sesudah = [['auth.boot', {}]].concat(tambahan || []);
    return T(aksi, payload, { sesudah: sesudah, lengkap: true }).then(function (res) { return res.data; });
  }

  var HAL = {};    // modul halaman mendaftarkan helper di sini bila perlu dibagi
  var Beranda = { bukaPengingat: function (p) { if (!p) return; if (p.jenis === 'absensi') Router.ke('#/absensi?kelas=' + p.kelasId + '&mapel=' + p.mapelId); else if (p.jenis === 'jurnal') Router.ke('#/jurnal?baru=1&jadwal=' + p.jadwalId); else if (p.jenis === 'jurnal-lalu') Router.ke('#/jurnal'); else if (p.jenis === 'perangkat') Router.ke('#/perangkat'); else if (p.jenis === 'sandi') Router.ke('#/pengaturan/akun'); else Router.ke('#/beranda'); } };

  Object.assign(W, {
    $: $, $$: $$, esc: esc, debounce: debounce, jeda: jeda, hashData: hashData, iso: iso, keTgl: keTgl, fmtTgl: fmtTgl, fmtBulan: fmtBulan, fmtWaktu: fmtWaktu, hariKe: hariKe,
    HARI: HARI, BULAN: BULAN, ukuran: ukuran, inisial: inisial, angka: angka, sapa: sapa, urutNama: urutNama,
    S: S, R: R, kelas: kelas, mapel: mapel, guru: guru, namaKelas: namaKelas, namaMapel: namaMapel, namaGuru: namaGuru, me: me, punya: punya, adm: adm, lihatSemua: lihatSemua,
    taDipilih: taDipilih, modeArsip: modeArsip, kelasTA: kelasTA, pengampuSaya: pengampuSaya, kelasWaliSaya: kelasWaliSaya, kelasSaya: kelasSaya, mapelDiKelas: mapelDiKelas, opsi: opsi, ctxTA: ctxTA,
    API: API, ApiError: ApiError, Data: Data, Q: Q, T: T, Sesi: Sesi, Tema: Tema, Toast: Toast, Modal: Modal, konfirm: konfirm, infoSekali: infoSekali, menuPop: menuPop, tutupMenu: tutupMenu,
    bacaForm: bacaForm, tandaiSalah: tandaiSalah, f: f, kreditRM: kreditRM, avatar: avatar, sibuk: sibuk, keB64: keB64, siapkanBerkas: siapkanBerkas, mimeDari: mimeDari, jenisFile: jenisFile,
    Router: Router, HALAMAN: H, Shell: Shell, Muat: Muat, simpanRef: simpanRef, HAL: HAL, Beranda: Beranda, VERSI: VERSI, HST_reset: function () { HST = {}; }
  });
})(window);
