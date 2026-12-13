/* =====================================================================
 * SIGMA — urutan mulai aplikasi: konfigurasi, sesi tersimpan (F5 tanpa menunggu),
 * login 1 panggilan, PWA (service worker & tombol pasang), polling ringan.
 * ===================================================================== */
(function (W) {
  'use strict';
  var promptPasang = null;

  function dashPayload() { return !S.boot || (S.ta === R().taAktif && S.sem === (R().semesterAktif || '1')) ? {} : { taId: S.ta, semester: S.sem }; }

  var App = {
    dashPayload: dashPayload,
    mulai: function () {
      Tema.terapkan();
      if (W.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { Tema.terapkan(); if (Shell.ada) Shell.ikonTema(); });
      if (!API.siap()) return this.layarKonfigurasi();
      if (!Sesi.muat()) return this.keLogin();
      var bootLama = Sesi.bootTersimpan();
      if (bootLama) {                                                       // F5: gambar langsung dari boot tersimpan, segarkan diam-diam
        Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); this.pasangShell();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Router.segarkanDiam(); }
        }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
        return;
      }
      $('#app').innerHTML = '<div style="min-height:100vh;display:grid;place-items:center"><div class="kerangka" style="width:min(420px,90vw)"><i style="height:28px;width:60%"></i><i class="b"></i></div></div>';
      API.hangatkan('admin');
      var self = this;
      T('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); self.pasangShell(); }).catch(function (er) {
        if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); self.keLogin(); }
        else self.layarGalat(er);
      });
    },
    pasangShell: function () {
      Shell.gambar();
      if (!location.hash || location.hash === '#darurat' || location.hash === '#/') history.replaceState(null, '', '#/beranda');
      Router.tampilkan();
      var u = me();
      if (u.harusGanti) setTimeout(function () { gantiSandi(true); }, 400);
      this.prefetchPeran();
      this.mulaiPolling();
    },
    prefetchPeran: function () {
      var daftar = [];
      Shell.menuTerlihat().slice(0, 7).forEach(function (m) { var d = W.HALAMAN && W.HALAMAN[m.id]; if (d && d.muat) daftar = daftar.concat(d.muat({})); });
      Data.prefetch(daftar);
    },
    mulaiPolling: function () {
      if (this._poll) return;
      var terakhir = Date.now(), aktif = Date.now();
      ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { aktif = Date.now(); }, { passive: true }); });
      this._poll = setInterval(function () {
        if (!S.boot || document.hidden) return;
        var jeda = Date.now() - aktif > 120000 ? 300000 : 120000;
        if (Date.now() - terakhir < jeda) return;
        terakhir = Date.now();
        Q('dash.data', dashPayload(), { ttl: 60000 }).then(function (d) { if (d) { Shell.aturPengingat(d.pengingat); } }).catch(function () { });
      }, 30000);
    },
    /* Login apa pun (sandi/Google/darurat) → token + boot + beranda dalam SATU panggilan. */
    masuk: function (aksi, payload) {
      Data.hapusSemua();
      var sesudah = [['auth.boot', {}], ['dash.data', {}], ['sistem.kapasitas', {}], ['laporan.data', {}]];   // kapasitas: ditolak diam-diam bila bukan admin
      return T(aksi, payload, { lengkap: true, sesudah: sesudah }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var boot = res.sesudah && res.sesudah[0];
        if (!boot || !boot.ok) return Sesi.muatBoot().then(function () { App.pasangShell(); });
        S.ta = ''; Sesi.terapkanBoot(boot.data);
        var dash = res.sesudah[1];
        if (dash && dash.ok) Data.c[Data.kunci('dash.data', {})] = { d: dash.data, t: Date.now(), h: hashData(dash.data) };
        history.replaceState(null, '', location.pathname + '#/beranda');
        App.pasangShell();
        Toast.tampil(sapa() + ', ' + (res.data.me.nama || '') + '.');
      });
    },
    keLogin: function () {
      Shell.ada = false; S.boot = null;
      if (location.hash && location.hash !== '#darurat') history.replaceState(null, '', location.pathname + location.search);
      Masuk.tampil();
    },
    layarKonfigurasi: function () {
      $('#app').innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;padding:20px"><div class="kartu" style="max-width:560px;display:grid;gap:14px">' +
        '<div class="ikon-bulat">' + ik('pengaturan') + '</div><h2>Konfigurasi belum lengkap</h2>' +
        '<p>Berkas <code>js/config.js</code> masih berisi alamat contoh. Isi <b>GAS_API_URL</b> dengan URL Aplikasi Web Apps Script (berakhiran <code>/exec</code>), lalu kirim ulang ke GitHub.</p>' +
        '<pre class="mono" style="background:var(--surface-2);padding:12px;border-radius:8px;overflow:auto;margin:0">window.CONFIG = {\n  GAS_API_URL: \'https://script.google.com/macros/s/…/exec\'\n};</pre>' +
        '<p class="bantu">Langkah lengkap ada di PANDUAN-INSTALASI.md.</p></div></div>';
    },
    layarGalat: function (er) {
      $('#app').innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;padding:20px"><div class="kosong" style="max-width:520px;background:var(--surface)">' + ik('wifi') +
        '<b>Tidak bisa terhubung ke server</b><span>' + esc(er.message) + '</span><div style="display:flex;gap:8px"><button class="btn utama" onclick="location.reload()">' + ik('segarkan') + 'Coba lagi</button><button class="btn" onclick="Sesi.keluar()">Masuk ulang</button></div></div></div>';
    },
    bisaPasang: function () { return !!promptPasang; },
    pasang: function () {
      if (!promptPasang) { Toast.tampil('Di iPhone: Safari → Bagikan → Tambahkan ke Layar Utama. Di Android: menu ⋮ → Instal aplikasi.', 'info', 7000); return; }
      promptPasang.prompt(); promptPasang.userChoice.then(function () { promptPasang = null; });
    }
  };

  W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptPasang = e; });
  W.addEventListener('appinstalled', function () { promptPasang = null; Toast.tampil('SIGMA terpasang di perangkat ini.'); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    W.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing; if (!nw) return;
          nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) Toast.tampil('Versi baru SIGMA siap. Muat ulang halaman untuk memakainya.', 'info', 8000); });
        });
      }).catch(function () { });
    });
  }

  W.App = App;
  document.addEventListener('DOMContentLoaded', function () { App.mulai(); });
})(window);
