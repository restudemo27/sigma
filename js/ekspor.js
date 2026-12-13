/* =====================================================================
 * SIGMA — ekspor & impor berkas langsung di peramban (tanpa server, tanpa pustaka):
 *   XLSX (Excel) dan DOCX (Word) asli dalam bentuk ZIP, PDF lewat dialog cetak,
 *   pembaca XLSX & CSV untuk impor data siswa.
 * ===================================================================== */
(function (W) {
  'use strict';
  var enc = new TextEncoder();

  /* ---------- ZIP (metode simpan) + CRC32 ---------- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var d = new Date(), waktu = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), tgl = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var bagian = [], pusat = [], off = 0;
    files.forEach(function (f) {
      var nama = enc.encode(f.nama), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, waktu, true); lh.setUint16(12, tgl, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, nama.length, true); lh.setUint16(28, 0, true);
      bagian.push(new Uint8Array(lh.buffer), nama, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, waktu, true); ch.setUint16(14, tgl, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, nama.length, true); ch.setUint32(42, off, true);
      pusat.push(new Uint8Array(ch.buffer), nama);
      off += 30 + nama.length + data.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, off, true);
    return new Blob(bagian.concat(pusat, [new Uint8Array(e.buffer)]));
  }
  function x(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function unduh(blob, nama) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function namaBerkas(s) { return String(s).replace(/[^\w\s.\-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'dokumen'; }

  /* ---------- XLSX ---------- */
  function kol(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  var GAYA_XLSX = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F2A4D"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFC9D6"/></left><right style="thin"><color rgb="FFBFC9D6"/></right><top style="thin"><color rgb="FFBFC9D6"/></top><bottom style="thin"><color rgb="FFBFC9D6"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyNumberFormat="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  /* sheets: [{ nama, judul:[baris teks], kolom:[{label, lebar, tengah, teks}], baris:[[nilai]] }] */
  function xlsx(sheets) {
    var files = [], ct = '', rel = '', wb = '';
    sheets.forEach(function (sh, si) {
      var n = si + 1, rows = [], r = 1, merges = [], nk = sh.kolom.length;
      (sh.judul || []).forEach(function (j, ji) {
        rows.push('<row r="' + r + '"><c r="A' + r + '" t="inlineStr" s="' + (ji === 0 ? 5 : 1) + '"><is><t xml:space="preserve">' + x(j) + '</t></is></c></row>');
        if (nk > 1) merges.push('A' + r + ':' + kol(nk - 1) + r); r++;
      });
      if (sh.judul && sh.judul.length) r++;
      var hr = r;
      rows.push('<row r="' + r + '" ht="22" customHeight="1">' + sh.kolom.map(function (c, i) { return '<c r="' + kol(i) + r + '" t="inlineStr" s="2"><is><t xml:space="preserve">' + x(c.label) + '</t></is></c>'; }).join('') + '</row>'); r++;
      sh.baris.forEach(function (b) {
        rows.push('<row r="' + r + '">' + b.map(function (v, i) {
          var c = sh.kolom[i] || {}, ref = kol(i) + r;
          if (typeof v === 'number' && isFinite(v) && !c.teks) return '<c r="' + ref + '" s="' + (c.tengah ? 4 : 3) + '"><v>' + v + '</v></c>';
          return '<c r="' + ref + '" t="inlineStr" s="' + (c.teks ? 6 : c.tengah ? 4 : 3) + '"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
        }).join('') + '</row>'); r++;
      });
      (sh.kaki || []).forEach(function (k) { r++; rows.push('<row r="' + r + '"><c r="A' + r + '" t="inlineStr" s="1"><is><t xml:space="preserve">' + x(k) + '</t></is></c></row>'); });
      var cols = '<cols>' + sh.kolom.map(function (c, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.lebar || 14) + '" customWidth="1"/>'; }).join('') + '</cols>';
      var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + hr + '" topLeftCell="A' + (hr + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
        cols + '<sheetData>' + rows.join('') + '</sheetData>' + (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
        '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (nk > 8 ? 'landscape' : 'portrait') + '"/></worksheet>';
      files.push({ nama: 'xl/worksheets/sheet' + n + '.xml', data: xml });
      ct += '<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      rel += '<Relationship Id="rId' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/>';
      wb += '<sheet name="' + x(String(sh.nama || 'Sheet' + n).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + n + '" r:id="rId' + n + '"/>';
    });
    files.unshift(
      { nama: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct + '</Types>' },
      { nama: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + wb + '</sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel + '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', data: GAYA_XLSX }
    );
    var b = zip(files);
    return new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ---------- DOCX ---------- */
  function run(t, o) {
    o = o || {};
    var rpr = (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.u ? '<w:u w:val="single"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz * 2 + '"/>' : '');
    return String(t === null || t === undefined ? '' : t).split('\n').map(function (baris, i) { return '<w:r>' + (rpr ? '<w:rPr>' + rpr + '</w:rPr>' : '') + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + x(baris) + '</w:t></w:r>'; }).join('');
  }
  function para(isi, o) {
    o = o || {};
    var ppr = (o.gaya ? '<w:pStyle w:val="' + o.gaya + '"/>' : '') + (o.garis ? '<w:pBdr><w:bottom w:val="double" w:sz="6" w:space="1" w:color="000000"/></w:pBdr>' : '') +
      '<w:spacing w:before="' + (o.sebelum || 0) + '" w:after="' + (o.sesudah === undefined ? 120 : o.sesudah) + '"/>' + (o.rata ? '<w:jc w:val="' + o.rata + '"/>' : '') + (o.ind ? '<w:ind w:left="' + o.ind + '" w:hanging="' + (o.gantung || 0) + '"/>' : '');
    return '<w:p><w:pPr>' + ppr + '</w:pPr>' + isi + '</w:p>';
  }
  function tabelDocx(kepala, baris, o) {
    o = o || {};
    var n = (kepala || baris[0] || []).length, total = o.lanskap ? 13900 : 9000;
    var lebar = (o.lebar || []).length ? o.lebar.map(function (p) { return Math.round(total * p / 100); }) : Array(n).fill(Math.round(total / n));
    var batas = o.tanpaGaris ? '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>'
      : '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="808080"/><w:left w:val="single" w:sz="4" w:color="808080"/><w:bottom w:val="single" w:sz="4" w:color="808080"/><w:right w:val="single" w:sz="4" w:color="808080"/><w:insideH w:val="single" w:sz="4" w:color="808080"/><w:insideV w:val="single" w:sz="4" w:color="808080"/></w:tblBorders>';
    var sel = function (t, i, hdr) {
      return '<w:tc><w:tcPr><w:tcW w:w="' + lebar[i] + '" w:type="dxa"/>' + (hdr ? '<w:shd w:val="clear" w:color="auto" w:fill="DCE6F1"/>' : '') + '</w:tcPr>' +
        para(run(t, { b: hdr, sz: o.sz }), { sesudah: 0, rata: hdr || (o.tengah && o.tengah.indexOf(i) > -1) ? 'center' : null }) + '</w:tc>';
    };
    var tr = function (r, hdr) { return '<w:tr>' + (hdr ? '<w:trPr><w:tblHeader/></w:trPr>' : '') + r.map(function (t, i) { return sel(t, i, hdr); }).join('') + '</w:tr>'; };
    return '<w:tbl><w:tblPr><w:tblW w:w="' + total + '" w:type="dxa"/>' + batas + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      lebar.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + (kepala ? tr(kepala, true) : '') + baris.map(function (r) { return tr(r, false); }).join('') + '</w:tbl>' + para('', { sesudah: 60 });
  }
  /* blok: {t:'kop'|'judul'|'h'|'p'|'daftar'|'tabel'|'identitas'|'ttd'|'jarak', ...} */
  function docx(blok, o) {
    o = o || {};
    var body = blok.map(function (b) {
      if (b.t === 'kop') return para(run(b.sekolah || '', { b: true, sz: 15 }), { rata: 'center', sesudah: 0 }) + (b.alamat ? para(run(b.alamat, { sz: 10 }), { rata: 'center', sesudah: 0 }) : '') + para('', { garis: true, sesudah: 200 });
      if (b.t === 'judul') return para(run(b.teks, { b: true, sz: 14 }), { rata: 'center', sesudah: b.sub ? 0 : 200 }) + (b.sub ? para(run(b.sub, { sz: 12 }), { rata: 'center', sesudah: 200 }) : '');
      if (b.t === 'h') return para(run(b.teks, { b: true, sz: b.lv === 1 ? 13 : 12 }), { sebelum: 160, sesudah: 80 });
      if (b.t === 'p') return para(run(b.teks, { b: b.b, i: b.i }), { rata: b.rata || 'both' });
      if (b.t === 'daftar') return b.items.map(function (it, i) { return para(run((b.angka ? (i + 1) + '. ' : '• ') + it), { ind: 426, gantung: 284, sesudah: 40 }); }).join('');
      if (b.t === 'tabel') return tabelDocx(b.kepala, b.baris, { lebar: b.lebar, lanskap: o.lanskap, tengah: b.tengah, sz: b.sz });
      if (b.t === 'identitas') return tabelDocx(null, b.pasangan.map(function (p) { return [p[0], ':', p[1]]; }), { lebar: [30, 3, 67], tanpaGaris: true });
      if (b.t === 'ttd') {
        var kolom = function (k) { return k ? (k.atas ? k.atas + '\n' : '') + k.jabatan + '\n\n\n\n' + k.nama + (k.nip ? '\nNIP. ' + k.nip : '') : ''; };
        return para('', { sesudah: 120 }) + tabelDocx(null, [[kolom(b.kiri), kolom(b.kanan)]], { lebar: [50, 50], tanpaGaris: true, tengah: [0, 1] });
      }
      if (b.t === 'jarak') return para('', { sesudah: 120 });
      if (b.t === 'pisahHalaman') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (b.t === 'teks') return String(b.teks || '').split(/\n{2,}/).map(function (blok) {
        var t = blok.trim(); if (!t) return '';
        if (/^#{1,3}\s/.test(t)) return para(run(t.replace(/^#+\s*/, ''), { b: true, sz: 12 }), { sebelum: 120, sesudah: 60 });
        if (/^(-|\*|\d+\.)\s/m.test(t) && t.split('\n').every(function (l) { return /^(-|\*|\d+\.)\s/.test(l.trim()) || !l.trim(); })) return t.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { var num = /^\d+\./.test(l.trim()); return para(run((num ? l.trim().match(/^\d+\./)[0] + ' ' : '• ') + l.trim().replace(/^(-|\*|\d+\.)\s*/, '')), { ind: 426, gantung: 284, sesudah: 40 }); }).join('');
        return para(run(t), { rata: 'both' });
      }).join('');
      return '';
    }).join('');
    var lan = o.lanskap, sect = '<w:sectPr><w:pgSz w:w="' + (lan ? 16838 : 11906) + '" w:h="' + (lan ? 11906 : 16838) + '"' + (lan ? ' w:orient="landscape"' : '') + '/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + sect + '</w:body></w:document>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
    var b = zip([
      { nama: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
      { nama: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { nama: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'word/document.xml', data: doc },
      { nama: 'word/styles.xml', data: styles }
    ]);
    return new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---------- Cetak / simpan PDF ---------- */
  var CSS_CETAK = '@page{size:A4 PORT;margin:16mm 14mm}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;font-size:11.5pt;color:#000;line-height:1.4;margin:0}' +
    'table{width:100%;border-collapse:collapse;page-break-inside:auto}tr{page-break-inside:avoid}th,td{border:1px solid #777;padding:4px 6px;vertical-align:top;font-size:10.5pt}th{background:#DCE6F1;text-align:center}' +
    '.c{text-align:center}.r{text-align:right}.kop{display:flex;align-items:center;gap:14px;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:14px}.kop img{width:64px;height:64px;object-fit:contain}.kop div{flex:1;text-align:center}.kop b{font-size:15pt;display:block}' +
    'h1{font-size:13.5pt;text-align:center;margin:6px 0 2px;text-transform:uppercase}h2{font-size:12pt;margin:12px 0 6px}.sub{text-align:center;margin-bottom:12px}.id td{border:0;padding:1px 4px}.ttd{display:flex;justify-content:space-between;margin-top:28px;page-break-inside:avoid}.ttd div{width:45%;text-align:center}.ttd .n{margin-top:64px;font-weight:bold;text-decoration:underline}' +
    '.kecil td,.kecil th{font-size:9pt;padding:2px 3px}.isi p{margin:0 0 8px;text-align:justify}.st-A{color:#B42318;font-weight:bold}.rendah{color:#B42318;font-weight:bold}';
  function cetak(htmlIsi, o) {
    o = o || {};
    var fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(fr);
    var d = fr.contentDocument;
    d.open(); d.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + x(o.judul || 'Dokumen SIGMA') + '</title><style>' + CSS_CETAK.replace('PORT', o.lanskap ? 'landscape' : 'portrait') + '</style></head><body>' + htmlIsi + '</body></html>'); d.close();
    var jalan = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { Toast.galat(new Error('Pencetakan diblokir peramban.')); } setTimeout(function () { fr.remove(); }, 60000); };
    var imgs = d.images, sisa = imgs.length;
    if (!sisa) setTimeout(jalan, 150); else Array.prototype.forEach.call(imgs, function (im) { if (im.complete) { if (!--sisa) setTimeout(jalan, 150); } else im.onload = im.onerror = function () { if (!--sisa) setTimeout(jalan, 150); }; });
  }

  /* ---------- Impor: CSV & XLSX ---------- */
  function csv(teks) {
    teks = String(teks || '').replace(/^﻿/, '');
    var baris1 = teks.split(/\r?\n/)[0] || '', pemisah = ['\t', ';', ','].map(function (p) { return [p, baris1.split(p).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
    var out = [], row = [], sel = '', kutip = false;
    for (var i = 0; i < teks.length; i++) {
      var c = teks[i];
      if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c; }
      else if (c === '"') kutip = true;
      else if (c === pemisah) { row.push(sel); sel = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); out.push(row); row = []; sel = ''; }
      else sel += c;
    }
    if (sel !== '' || row.length) { row.push(sel); out.push(row); }
    return out.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); });
  }
  function bacaZip(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), eocd = -1;
    for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Berkas bukan Excel (.xlsx) yang valid.');
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), dec = new TextDecoder(), ent = {};
    for (var k = 0; k < n; k++) {
      var metode = dv.getUint16(p + 10, true), uk = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var nama = dec.decode(u8.subarray(p + 46, p + 46 + ln));
      ent[nama] = { metode: metode, uk: uk, off: off };
      p += 46 + ln + le + lc;
    }
    return { ada: function (nm) { return !!ent[nm]; }, nama: Object.keys(ent), baca: function (nm) {
      var e = ent[nm]; if (!e) return Promise.resolve(null);
      var lnm = dv.getUint16(e.off + 26, true), lex = dv.getUint16(e.off + 28, true), mulai = e.off + 30 + lnm + lex, data = u8.slice(mulai, mulai + e.uk);
      if (e.metode === 0) return Promise.resolve(dec.decode(data));
      if (!W.DecompressionStream) return Promise.reject(new Error('Peramban ini belum bisa membaca .xlsx. Simpan sebagai CSV lalu impor.'));
      var ds = new DecompressionStream('deflate-raw');
      return new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer().then(function (b) { return dec.decode(b); });
    } };
  }
  function xlsxBaca(file) {
    return file.arrayBuffer().then(function (buf) {
      var z = bacaZip(buf), lembar = z.ada('xl/worksheets/sheet1.xml') ? 'xl/worksheets/sheet1.xml' : z.nama.filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort()[0];
      if (!lembar) throw new Error('Lembar kerja tidak ditemukan.');
      return Promise.all([z.baca('xl/sharedStrings.xml'), z.baca(lembar)]).then(function (h) {
        var dp = new DOMParser(), ss = [];
        if (h[0]) Array.prototype.forEach.call(dp.parseFromString(h[0], 'application/xml').getElementsByTagName('si'), function (si) { ss.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
        var doc = dp.parseFromString(h[1], 'application/xml'), out = [];
        Array.prototype.forEach.call(doc.getElementsByTagName('row'), function (row) {
          var r = [];
          Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
            var ref = c.getAttribute('r') || '', huruf = ref.replace(/\d+/g, ''), idx = 0;
            for (var i = 0; i < huruf.length; i++) idx = idx * 26 + (huruf.charCodeAt(i) - 64); idx--;
            var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
            if (t === 's') val = ss[+(v && v.textContent)] || '';
            else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
            else val = v ? v.textContent : '';
            r[idx >= 0 ? idx : r.length] = val;
          });
          for (var j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = '';
          if (r.some(function (v) { return String(v).trim() !== ''; })) out.push(r);
        });
        return out;
      });
    });
  }
  function serialKeTgl(v) {                                  // angka tanggal Excel → yyyy-mm-dd
    var n = Number(v); if (!isFinite(n) || n < 10000 || n > 80000) return v;
    var d = new Date(Math.round((n - 25569) * 86400000)); return d.toISOString().slice(0, 10);
  }

  /* ---------- Kop & tanda tangan HTML (pratinjau/cetak) ---------- */
  function kopHTML() {
    var p = R().pengaturan || {};
    return '<div class="kop">' + (p.logo ? '<img src="' + esc(p.logo) + '" alt="">' : '') + '<div><b>' + esc(p.sekolah || '') + '</b>' + (p.alamat ? '<span>' + esc(p.alamat) + '</span>' : '') + '</div>' + (p.logo ? '<span style="width:64px"></span>' : '') + '</div>';
  }
  function ttdHTML(kiri, kanan, tgl) {
    var tempat = tempatTanggal(tgl);
    var blok = function (k, atas) { return k ? '<div>' + (atas ? esc(atas) + '<br>' : '<br>') + esc(k.jabatan) + '<div class="n">' + esc(k.nama || '........................') + '</div>' + (k.nip ? 'NIP. ' + esc(k.nip) : '') + '</div>' : '<div></div>'; };
    return '<div class="ttd">' + blok(kiri, kiri ? 'Mengetahui,' : '') + blok(kanan, tempat) + '</div>';
  }
  function tempatTanggal(tgl) { var p = R().pengaturan || {}, d = keTgl(tgl || iso()); return (p.kota ? p.kota + ', ' : '') + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }

  W.Ekspor = { zip: zip, xlsx: xlsx, docx: docx, unduh: unduh, cetak: cetak, csv: csv, xlsxBaca: xlsxBaca, serialKeTgl: serialKeTgl, kopHTML: kopHTML, ttdHTML: ttdHTML, tempatTanggal: tempatTanggal, namaBerkas: namaBerkas, crc32: crc32 };
})(window);
