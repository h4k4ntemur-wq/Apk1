/* Belge blokları -> .docx (Word) dosyası. Harici kütüphane yok. */
(function () {
  'use strict';

  // ---- ZIP (sıkıştırmasız) ----
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zip(files) {
    var enc = new TextEncoder();
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      var crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true);
      lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true);
      lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true);
      lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);

      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true);
      ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, data.length, true);
      ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (s, a) { return s + a.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);
    var all = parts.concat(central, [new Uint8Array(end.buffer)]);
    var total = all.reduce(function (s, a) { return s + a.length; }, 0);
    var out = new Uint8Array(total), pos = 0;
    all.forEach(function (a) { out.set(a, pos); pos += a.length; });
    return out;
  }

  // ---- WordprocessingML ----
  var TOPLAM = 9638;
  function x(s) {
    // XML'de geçersiz denetim karakterleri (planlarda ya da yapıştırılan metinde) Word dosyasını bozar: atılır
    return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function run(text, o) {
    o = o || {};
    var rpr = '';
    if (o.b) rpr += '<w:b/>';
    if (o.sz) rpr += '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>';
    if (rpr) rpr = '<w:rPr>' + rpr + '</w:rPr>';
    return '<w:r>' + rpr + '<w:t xml:space="preserve">' + x(text) + '</w:t></w:r>';
  }

  function para(text, o) {
    o = o || {};
    var jc = { c: 'center', r: 'right', j: 'both', l: 'left' }[o.h || 'l'];
    var ppr = '<w:pPr><w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 80 : o.after) + '"/>' +
      (o.ind ? '<w:ind w:firstLine="709"/>' : '') + '<w:jc w:val="' + jc + '"/></w:pPr>';
    var lines = String(text == null ? '' : text).split('\n');
    var runs = lines.map(function (l, i) { return (i ? '<w:r><w:br/></w:r>' : '') + run(l, o); }).join('');
    return '<w:p>' + ppr + runs + '</w:p>';
  }

  function table(rows, o) {
    o = o || {};
    var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    var widths = o.g || [];
    var total = TOPLAM; // A4 kullanılabilir genişlik (twip)
    var w = [];
    for (var i = 0; i < cols; i++) w.push(Math.round(total * (widths[i] || (100 / cols)) / 100));
    var border = o.cizgisiz ? 'nil' : 'single';
    var b = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) {
      return '<w:' + s + ' w:val="' + border + '" w:sz="4" w:space="0" w:color="000000"/>';
    }).join('') + '</w:tblBorders>';
    var xml = '<w:tbl><w:tblPr><w:tblW w:w="' + total + '" w:type="dxa"/>' + b +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      w.map(function (v) { return '<w:gridCol w:w="' + v + '"/>'; }).join('') + '</w:tblGrid>';
    rows.forEach(function (r, ri) {
      var head = (o.bas && ri === 0) || (o.solBaslik && false);
      var bosS = !head && window.App && App.bosSatir && App.bosSatir(r);
      xml += '<w:tr>' + (head ? '<w:trPr><w:tblHeader/></w:trPr>' : bosS ? '<w:trPr><w:trHeight w:val="454" w:hRule="atLeast"/></w:trPr>' : '');
      for (var ci = 0; ci < cols; ci++) {
        var cell = r[ci] == null ? '' : r[ci];
        var bold = head || (o.solBaslik && ci === 0);
        var shade = head ? '<w:shd w:val="clear" w:color="auto" w:fill="E7EDF5"/>' : '';
        var h = o.ortala ? 'c' : (head ? 'c' : 'l');
        xml += '<w:tc><w:tcPr><w:tcW w:w="' + w[ci] + '" w:type="dxa"/>' + shade + '</w:tcPr>' +
          para(cell, { b: bold, h: h, after: 40, sz: o.sz }) + '</w:tc>';
      }
      xml += '</w:tr>';
    });
    return xml + '</w:tbl>' + para('', { after: 60 });
  }

  function blocksToXml(blocks) {
    return blocks.map(function (bl) {
      switch (bl.t) {
        case 'baslik': return para(bl.m, { b: true, h: 'c', after: 200, sz: 24 });
        case 'bas2': return para(bl.m, { b: true, before: 160, after: 80 });
        case 'p': return para(bl.m, { b: bl.b, h: bl.h || 'j', ind: bl.ind });
        case 'liste': return (bl.m || []).map(function (s, i) {
          return para((bl.numara === false ? '- ' : (i + 1) + '. ') + s, { h: 'j' });
        }).join('');
        case 'tablo': return table(bl.s, bl);
        case 'imza': return imzaXml(bl);
        case 'bosluk': return para('', { after: bl.n ? bl.n * 120 : 200 });
        case 'sayfa': return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        default: return '';
      }
    }).join('');
  }

  function imzaXml(bl) {
    var k = bl.k || [], n = bl.kolon || 3, rows = [];
    for (var i = 0; i < k.length; i += n) {
      var r = [];
      for (var j = 0; j < n; j++) {
        var p = k[i + j];
        r.push(p ? ('\n' + (p.ad || '') + '\n' + (p.unvan || '') + (bl.imzaYazisi === false ? '' : '\nİmza')) : '');
      }
      rows.push(r);
    }
    return table(rows, { cizgisiz: true, ortala: true });
  }

  var ALTBILGI = '';
  function sectPr(yatay) {
    return yatay ? '<w:sectPr>' + ALTBILGI + '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="425" w:footer="425" w:gutter="0"/></w:sectPr>'
      : '<w:sectPr>' + ALTBILGI + '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
  }
  function yatayMi(blocks) { return blocks.some(function (b) { return b.t === 'ayar' && b.yatay; }); }
  // Tek belge: makeDocx(blocks). Birden çok belge tek dosyada: makeDocx([blocks1, blocks2, ...], true)
  // Her belge yeni sayfadan ve kendi sayfa yönüyle (dikey/yatay) başlar.
  // opt.sayfaNo: her sayfanın altına ortalı sayfa numarası (PAGE alanı)
  function makeDocx(blocks, coklu, opt) {
    var parcalar = coklu ? blocks : [blocks], body = '', no = !!(opt && opt.sayfaNo);
    ALTBILGI = no ? '<w:footerReference w:type="default" r:id="rId2"/>' : '';
    parcalar.forEach(function (bl, i) {
      var yatay = yatayMi(bl);
      TOPLAM = yatay ? 15138 : 9638;
      body += blocksToXml(bl);
      body += i < parcalar.length - 1 ? '<w:p><w:pPr>' + sectPr(yatay) + '</w:pPr></w:p>' : sectPr(yatay);
    });
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<w:body>' + body + '</w:body></w:document>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>' +
      '<w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
      '</w:styles>';
    ALTBILGI = '';
    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        (no ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') +
        '</Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        '</Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        (no ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : '') +
        '</Relationships>' },
      { name: 'word/document.xml', data: doc },
      { name: 'word/styles.xml', data: styles }
    ];
    if (no) files.push({ name: 'word/footer1.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>' });
    return zip(files);
  }

  function toBase64(bytes) {
    var s = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(s);
  }

  window.Docx = { make: makeDocx, toBase64: toBase64, zip: zip, crc32: crc32 };
})();
