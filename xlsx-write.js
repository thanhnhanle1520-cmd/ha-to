/* xlsx-write.js — tạo file .xlsx (zip kiểu "stored", không cần thư viện ngoài). Dùng cho file mẫu / xuất Bảng giá. */
var XlsxWrite = (function () {
  'use strict';
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function u16(n) { return [n & 255, (n >> 8) & 255]; }
  function u32(n) { return [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255]; }
  function zip(files) {                       // files: [{name, data(Uint8Array)}]
    var out = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = utf8(f.name), crc = crc32(f.data), size = f.data.length;
      var head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(size), u32(size), u16(name.length), u16(0));
      out.push(new Uint8Array(head), name, f.data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(size), u32(size), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += head.length + name.length + size;
    });
    var csize = 0; central.forEach(function (c) { csize += c.length; });
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(csize), u32(offset), u16(0)));
    return new Blob(out.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  /* sheets: [{name, rows:[[...]], widths:[...], boldRows:[0]}] */
  function build(sheets) {
    var fs = [], ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
    sheets.forEach(function (s, i) { ct += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; });
    ct += '</Types>';
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + esc(s.name).slice(0, 31) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
    var rel = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    /* Bản 67: kiểu ô theo nhu cầu — số tiền / số lượng / % lưu dạng SỐ kèm định dạng (Excel tự hiện dấu nghìn theo máy: 1.350.000 hoặc 1,350,000).
       Ô = giá trị hoặc { v, z: 'm' tiền | 'q' số lượng | 'p' tỷ lệ (0,275 = 27,5%), s: 'h' tiêu đề cột | 'b' đậm | 't' tên bảng | 'n' ghi chú, w: 1 xuống dòng }.
       Sheet: colFmt ['', 'm', 'q'…] cho cả cột; wrap [chỉ số cột]; freeze = số dòng đứng yên; merges ['A1:F1']. */
    var FONT = { '': 0, h: 1, b: 1, n: 2, t: 3 }, XF = [], XK = {};
    function fmtId(z, v) { if (z === 'm') return 3; if (z === 'q') return Number.isInteger(v) ? 3 : 164; if (z === 'p') return Number.isInteger(Math.round(v * 1e6) / 1e4) ? 9 : 165; return 0; }
    function xf(s, n, w) { var k = s + '|' + n + '|' + (w ? 1 : 0); if (XK[k] == null) { XK[k] = XF.length; XF.push({ f: FONT[s] || 0, fill: s === 'h' ? 2 : 0, n: n, w: w }); } return XK[k]; }
    xf('', 0, 0);       // kiểu 0 = mặc định
    var sheetXml = sheets.map(function (s) {
      var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + (s.fit ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : '') +
        (s.freeze ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + s.freeze + '" topLeftCell="A' + (s.freeze + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
        (s.widths ? '<cols>' + s.widths.map(function (w, k) { return '<col min="' + (k + 1) + '" max="' + (k + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '') + '<sheetData>';
      (s.rows || []).forEach(function (row, r) {
        x += '<row r="' + (r + 1) + '">';
        row.forEach(function (c0, c) {
          var o = c0 !== null && typeof c0 === 'object' ? c0 : { v: c0 }, v = o.v;
          if (v === null || v === undefined || v === '') return;
          var ref = colName(c) + (r + 1), rs = (s.boldRows || []).indexOf(r) >= 0 ? 'h' : (s.noteRows || []).indexOf(r) >= 0 ? 'n' : '';
          var sty = o.s != null ? o.s : rs, wr = o.w || (s.wrap || []).indexOf(c) >= 0;
          if (typeof v === 'number' && isFinite(v)) {
            var z = o.z != null ? o.z : (s.colFmt || [])[c] || '', k = xf(sty, fmtId(z, v), 0);
            x += '<c r="' + ref + '"' + (k ? ' s="' + k + '"' : '') + '><v>' + v + '</v></c>';
          } else { var k2 = xf(sty, 0, wr); x += '<c r="' + ref + '" t="inlineStr"' + (k2 ? ' s="' + k2 + '"' : '') + '><is><t xml:space="preserve">' + esc(v) + '</t></is></c>'; }
        });
        x += '</row>';
      });
      x += '</sheetData>' + (s.merges && s.merges.length ? '<mergeCells count="' + s.merges.length + '">' + s.merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
        '<pageMargins left="1.181" right="0.591" top="0.787" bottom="0.787" header="0.3" footer="0.3"/><pageSetup paperSize="9"' + (s.landscape ? ' orientation="landscape"' : '') + (s.fit ? ' fitToWidth="1" fitToHeight="0"' : '') + '/></worksheet>';      // fit: in vừa 1 trang ngang; lề A4 theo mẫu công văn: trái 3cm, phải 1,5cm, trên/dưới 2cm
      return x;
    });
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.0##"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts>' +
      '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF6B7280"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + XF.length + '">' + XF.map(function (q) { return '<xf numFmtId="' + q.n + '" fontId="' + q.f + '" fillId="' + q.fill + '" borderId="0" xfId="0"' + (q.n ? ' applyNumberFormat="1"' : '') + (q.f ? ' applyFont="1"' : '') + (q.fill ? ' applyFill="1"' : '') + (q.w ? ' applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' : '/>'); }).join('') + '</cellXfs></styleSheet>';
    fs.push({ name: '[Content_Types].xml', data: utf8(ct) }, { name: '_rels/.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
      { name: 'xl/workbook.xml', data: utf8(wb) }, { name: 'xl/_rels/workbook.xml.rels', data: utf8(rel) }, { name: 'xl/styles.xml', data: utf8(styles) });
    sheetXml.forEach(function (x, i) { fs.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: utf8(x) }); });
    return zip(fs);
  }
  function download(name, sheets) { var b = build(sheets), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 800); }
  return { build: build, download: download, zip: zip };
})();
