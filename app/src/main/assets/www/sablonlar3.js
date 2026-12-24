/* Sınav, okul öncesi, karne görüşü ve diğer evraklar (4. paket) */
(function () {
  'use strict';
  var Y = Sablonlar.yardimci, bos = Y.bos, tarih = Y.tarih, bugun = Y.bugun, satirlar = Y.satirlar;
  var ekle = Sablonlar.ekle;
  var NOKTA = '..............................';
  var sinifV = function (p) { return p.rehberSinif || Y.siniflar(p)[0] || ''; };
  var dersEs = function (p) { return window.App && App.dersEslestir && p.brans ? App.dersEslestir(p.brans) : (p.brans || ''); };
  var imza = function (p, unvan) { return { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: unvan || (bos(p.brans, '') + ' Öğretmeni') }], kolon: 1 }; };
  var onayli = function (p, unvan, t) { return { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: unvan }, { ad: bos(p.mudur, '') + '\n' + tarih(t), unvan: 'UYGUNDUR\nOkul Müdürü' }], kolon: 2 }; };
  var bilgi = function (s) { return { t: 'tablo', solBaslik: true, g: [35, 65], s: s }; };
  var ogrListesi = function (v) { return Y.ogrenciSatirlari(v.sinif, true); };
  var AYLAR = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
  var AY_NO = { 'Eylül': 9, 'Ekim': 10, 'Kasım': 11, 'Aralık': 12, 'Ocak': 1, 'Şubat': 2, 'Mart': 3, 'Nisan': 4, 'Mayıs': 5, 'Haziran': 6 };
  function buAy() { var m = new Date().getMonth() + 1; for (var k in AY_NO) if (AY_NO[k] === m) return k; return 'Eylül'; }
  var IKINCI_DONEM = '2027-01-25';
  function rehberMi(p) { return Y.kademeTur(p) == 'rehberlik' || /rehber|psikolojik/i.test(p.brans || ''); }
  function ciktiKodu(l) { var m = String(l || '').trim().match(/^([A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*\d+)\.?\s/); return m ? m[1] : ''; }
  function mebHaftalar(v) {
    if (!window.App || !App.planSatirlari || !App.planAnahtar) return [];
    var key = App.planAnahtar(v.ders, v.sinif);
    if (!key || !window.MEB_PLAN || !window.MEB_PLAN[key]) return [];
    return App.planSatirlari({ ders: v.ders, sinif: v.sinif, kaynak: 'MEB çerçeve planı' }).filter(function (r) { return !r.tatil && r.meb; });
  }

  // ---------------- Yazılı sınav ----------------
  var SINAVLAR = ['1. dönem 1. yazılı', '1. dönem 2. yazılı', '2. dönem 1. yazılı', '2. dönem 2. yazılı'];
  function sinavV() {
    var d = bugun();
    if (d < '2026-11-20') return SINAVLAR[0];
    if (d < IKINCI_DONEM) return SINAVLAR[1];
    if (d < '2027-04-15') return SINAVLAR[2];
    return SINAVLAR[3];
  }
  // Sınav tarihine kadar o dönemde işlenen öğrenme çıktıları
  function sinavCiktilari(v) {
    var t = v.tarih || bugun(), ikinci = /^2\./.test(v.sinav || '');
    var gor = {}, out = [];
    mebHaftalar(v).forEach(function (w) {
      if (!w.h || w.h.bas > t) return;
      if (ikinci ? w.h.bas < IKINCI_DONEM : w.h.bas >= IKINCI_DONEM) return;
      satirlar(w.icerik).forEach(function (l) { var k = ciktiKodu(l); if (k && !gor[k]) { gor[k] = 1; out.push(l); } });
    });
    return out;
  }
  var KOD_BAS = /^[A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*\d+\.?\s*/;
  var PUAN_RE = /\s*\((\d+)\s*puan\)\s*$/i;
  function sorular(v) {
    var list = (v.sorular || []).filter(function (m) { return String(m.b || '').trim() || String(m.m || '').trim(); });
    var acik = 0, bosSay = 0;
    list = list.map(function (m) {
      var b = String(m.b || '').trim(), x = b.match(PUAN_RE), pu = x ? +x[1] : null;
      if (pu === null) bosSay++; else acik += pu;
      return { soru: b.replace(PUAN_RE, ''), cevap: String(m.m || '').trim(), puan: pu };
    });
    var kalan = Math.max(0, 100 - acik), esit = bosSay ? Math.floor(kalan / bosSay) : 0, artik = bosSay ? kalan - esit * bosSay : 0;
    list.forEach(function (q) { if (q.puan === null) { q.puan = esit + (artik > 0 ? 1 : 0); if (artik > 0) artik--; } });
    return list;
  }
  ekle({
    id: 'yazili-sinav', kt: ['ilkokul', 'ortaokul', 'lise', 'ozel'], kat: 'Sınav Evrakları', ad: 'Yazılı Sınav Kâğıdı ve Cevap Anahtarı', planli: true,
    acik: 'Soruları yaz; sınav kâğıdı, cevap anahtarı ve konu soru dağılım tablosu birlikte hazırlanır. Puan yazmazsan 100 puan sorulara eşit dağıtılır.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'sinav', l: 'Sınav', tip: 'secim', se: SINAVLAR, v: sinavV, sor: true },
      { k: 'tarih', l: 'Sınav tarihi', tip: 'tarih', v: bugun, sor: true, soru: 'Sınav hangi gün?' },
      { k: 'sure', l: 'Sınav süresi', tip: 'yazi', v: '40 dakika', sorma: true },
      { k: 'sorular', l: 'Sorular (başlık: soru, açıklama: cevabı). Puan için sonuna “(10 puan)”, dağılım tablosu için başına çıktı kodunu (ör. MAT.7.1.1) yazabilirsin.', tip: 'maddeler', baslikEtiketi: 'Soru',
        v: [{ b: '', m: '' }, { b: '', m: '' }, { b: '', m: '' }, { b: '', m: '' }, { b: '', m: '' }], sorma: true },
      { k: 'ciktilar', l: 'Sınava kadar işlenen öğrenme çıktıları (MEB planından; sınavda olmayanları sil)', tip: 'metin', bagli: ['ders', 'sinif', 'sinav', 'tarih', '_plan'], v: function (p, v) { return sinavCiktilari(v).join('\n'); }, sorma: true },
      { k: 'aciklama', l: 'Kâğıttaki açıklama', tip: 'metin', bagli: ['sure', 'sorular'], v: function (p, v) {
        var q = sorular(v), es = q.length && q.every(function (x) { return x.puan === q[0].puan; });
        return 'Sınav süresi ' + bos(v.sure, '40 dakika') + 'dır. ' + (es ? 'Her soru ' + q[0].puan + ' puandır. ' : 'Soruların puanları yanlarında yazılıdır. ') + 'Cevaplarınızı tükenmez kalemle, okunaklı yazınız. Başarılar dilerim.';
      }, sorma: true }
    ],
    uyari: function (v) {
      var acik = 0;
      (v.sorular || []).forEach(function (m) { var x = String(m.b || '').match(PUAN_RE); if (x) acik += +x[1]; });
      if (acik > 100) return 'Sorulara yazdığın puanların toplamı ' + acik + '. Toplam 100 olmalı.';
      return '';
    },
    olustur: function (v, p) {
      var q = sorular(v), baslik = bos(v.sinif, '') + ' SINIFI ' + bos(v.ders, 'DERS') + ' DERSİ ' + bos(v.sinav, '') + ' SINAVI';
      var out = [
        { t: 'baslik', m: Y.ustBaslik(p, baslik) },
        { t: 'tablo', g: [18, 42, 18, 22], s: [['Adı Soyadı', '', 'Numarası', ''], ['Sınıfı', bos(v.sinif, ''), 'Puanı', '']] },
        { t: 'p', m: bos(v.aciklama) }
      ];
      if (!q.length) q = [1, 2, 3, 4, 5].map(function () { return { soru: '', cevap: '', puan: 20 }; });
      q.forEach(function (x, i) {
        out.push({ t: 'p', b: true, h: 'l', m: (i + 1) + '. ' + (x.soru.replace(KOD_BAS, '') || NOKTA + NOKTA) + ' (' + x.puan + ' puan)' });
        out.push({ t: 'bosluk', n: 5 });
      });
      out.push(imza(p));
      out.push({ t: 'sayfa' });
      out.push({ t: 'baslik', m: Y.U(baslik) + '\nCEVAP ANAHTARI' });
      var ca = [['Soru', 'Cevap', 'Puan']];
      q.forEach(function (x, i) { ca.push([String(i + 1), x.cevap || '', String(x.puan)]); });
      ca.push(['', 'TOPLAM', String(q.reduce(function (t, x) { return t + x.puan; }, 0))]);
      out.push({ t: 'tablo', bas: true, g: [10, 75, 15], s: ca });
      out.push({ t: 'sayfa' });
      out.push({ t: 'baslik', m: Y.U(baslik) + '\nKONU SORU DAĞILIM TABLOSU' });
      var cs = satirlar(v.ciktilar), kt = [['S.No', 'Öğrenme Çıktısı', 'Soru No', 'Soru Sayısı']], top = 0;
      if (!cs.length) cs = ['', '', '', ''];
      cs.forEach(function (c, i) {
        var k = ciktiKodu(c), nolar = [];
        if (k) q.forEach(function (x, j) { if (x.soru.indexOf(k) >= 0) nolar.push(j + 1); });
        top += nolar.length;
        kt.push([String(i + 1), c, nolar.join(', '), nolar.length ? String(nolar.length) : '']);
      });
      kt.push(['', 'TOPLAM', '', String(top || q.length)]);
      out.push({ t: 'tablo', bas: true, g: [8, 62, 15, 15], s: kt });
      out.push({ t: 'p', m: 'Öğrenme çıktıları MEB çerçeve planından alınmıştır. Ortak yazılı sınavlarda Bakanlığın yayımladığı konu soru dağılım tablosu esas alınır.' });
      out.push({ t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: bos(v.ders, '') + ' Öğretmeni' }, { ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 2 });
      return out;
    }
  });

  // ---------------- Okul öncesi ----------------
  var YAS = ['36-48 ay', '48-60 ay', '60-72 ay'];
  function ooListe() { return (window.OO_ALANLAR || []).map(function (b) { return { g: b.alan + ' - ' + b.beceri, l: b.c }; }); }
  function ooBeceri(ciktilar) {
    var out = [];
    satirlar(ciktilar).forEach(function (c) {
      var k = ciktiKodu(c); if (!k) return;
      (window.OO_ALANLAR || []).forEach(function (b) { if (b.c.some(function (x) { return ciktiKodu(x) === k; }) && out.indexOf(b.beceri) < 0) out.push(b.beceri); });
    });
    return out;
  }
  function ooBelirliGunler(ay) {
    var n = AY_NO[ay]; if (!n || !window.BELIRLI_GUNLER) return '';
    return window.BELIRLI_GUNLER.filter(function (g) { return g.d && +g.d.slice(5, 7) === n; }).map(function (g) { return g.ad; }).join('\n');
  }
  var OO_EGILIM = 'E1.1. Merak\nE1.3. Azim ve Kararlılık\nE3.2. Odaklanma';
  var OO_SDB = 'SDB1.2. Kendini Düzenleme (Öz Düzenleme)\nSDB2.1. İletişim\nSDB2.2. İş Birliği';
  var OO_DEGER = 'D3. Çalışkanlık\nD14. Saygı\nD16. Sorumluluk';
  var OO_OKUR = 'OB1. Bilgi Okuryazarlığı\nOB4. Görsel Okuryazarlık';
  var ooOrtak = [
    { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: sinifV, sorma: true },
    { k: 'yas', l: 'Yaş grubu', tip: 'secim', se: YAS, v: '60-72 ay', sor: true, soru: 'Çocuklar hangi yaş grubunda?' }
  ];
  function ooAlan(k, l, v, ek) { var a = { k: k, l: l, tip: 'metin', v: v, sorma: true }; for (var x in ek || {}) a[x] = ek[x]; return a; }
  ekle({
    id: 'oo-aylik-plan', kt: ['okuloncesi'], kat: 'Okul Öncesi', ad: 'Okul Öncesi Aylık Eğitim Planı',
    acik: 'MEB Okul Öncesi Eğitim Programı (EK-5) biçiminde aylık plan. Öğrenme çıktılarını listeden seç; ayın belirli gün ve haftaları kendiliğinden gelir.',
    alanlar: ooOrtak.concat([
      { k: 'ay', l: 'Ay', tip: 'secim', se: AYLAR, v: buAy, sor: true },
      ooAlan('ciktilar', 'Alan becerileri, öğrenme çıktıları ve süreç bileşenleri (listeden ekle)', '', { ekleListe: ooListe, ekleEtiket: 'Programdan öğrenme çıktısı ekle' }),
      ooAlan('egilim', 'Eğilimler', OO_EGILIM),
      ooAlan('sdb', 'Sosyal-duygusal öğrenme becerileri', OO_SDB),
      ooAlan('deger', 'Değerler', OO_DEGER),
      ooAlan('okur', 'Okuryazarlık becerileri', OO_OKUR),
      ooAlan('kavram', 'Kavramlar', ''),
      ooAlan('gunler', 'Belirli gün ve haftalar', function (p, v) { return ooBelirliGunler(v.ay); }, { bagli: ['ay'] }),
      ooAlan('uygulama', 'Öğrenme-öğretme uygulamaları', ''),
      ooAlan('zengin', 'Farklılaştırma: zenginleştirme', ''),
      ooAlan('destek', 'Farklılaştırma: destekleme', ''),
      ooAlan('aile', 'Aile ve toplum katılımı', ''),
      ooAlan('degerlendirme', 'Öğrenme kanıtları (değerlendirme)', 'Çocuk açısından: \nProgram açısından: \nÖğretmen açısından: '),
      ooAlan('yansitma', 'Öğretmen yansıtmaları', '')
    ]),
    olustur: function (v, p) {
      var bec = ooBeceri(v.ciktilar), cik = satirlar(v.ciktilar);
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.yas, '') + ' ' + bos(v.ay, '') + ' ayı aylık eğitim planı') },
        bilgi([['Okul', bos(p.okul)], ['Sınıf / yaş grubu', bos(v.sinif, '') + ' - ' + bos(v.yas)], ['Öğretmen', bos(p.ogretmen)]]),
        bilgi([
          ['Alan becerileri, öğrenme çıktıları ve süreç bileşenleri', (bec.length ? bec.join('\n') + '\n\n' : '') + (cik.length ? cik.join('\n') : NOKTA)],
          ['Eğilimler', bos(v.egilim)],
          ['Programlar arası bileşenler', 'Sosyal-duygusal öğrenme becerileri:\n' + bos(v.sdb) + '\n\nDeğerler:\n' + bos(v.deger) + '\n\nOkuryazarlık becerileri:\n' + bos(v.okur)],
          ['Kavramlar', bos(v.kavram)],
          ['Belirli gün ve haftalar', bos(v.gunler)],
          ['Öğrenme-öğretme uygulamaları', bos(v.uygulama)],
          ['Farklılaştırma', 'Zenginleştirme:\n' + bos(v.zengin) + '\n\nDestekleme:\n' + bos(v.destek)],
          ['Aile ve toplum katılımı', bos(v.aile)],
          ['Öğrenme kanıtları (değerlendirme)', bos(v.degerlendirme)],
          ['Öğretmen yansıtmaları', bos(v.yansitma)]
        ]),
        onayli(p, 'Okul Öncesi Öğretmeni', bugun())
      ];
    }
  });
  ekle({
    id: 'oo-gunluk-plan', kt: ['okuloncesi'], kat: 'Okul Öncesi', ad: 'Okul Öncesi Günlük Plan ve Akış',
    acik: 'MEB Okul Öncesi Eğitim Programı (EK-6) biçiminde günlük plan: güne başlama, öğrenme merkezlerinde oyun, etkinlikler ve günü değerlendirme.',
    alanlar: ooOrtak.concat([
      { k: 'gunu', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      ooAlan('ciktilar', 'Alan becerileri, öğrenme çıktıları ve süreç bileşenleri (listeden ekle)', '', { ekleListe: ooListe, ekleEtiket: 'Programdan öğrenme çıktısı ekle' }),
      ooAlan('egilim', 'Eğilimler', OO_EGILIM),
      ooAlan('sdb', 'Sosyal-duygusal öğrenme becerileri', OO_SDB),
      ooAlan('deger', 'Değerler', OO_DEGER),
      ooAlan('okur', 'Okuryazarlık becerileri', OO_OKUR),
      ooAlan('kavram', 'Kavramlar ve sözcükler', ''),
      ooAlan('materyal', 'Materyaller', ''),
      ooAlan('ortam', 'Eğitim / öğrenme ortamları', 'Sınıf, öğrenme merkezleri'),
      ooAlan('basla', 'Güne başlama zamanı', 'Çocuklar selamlaşma ile karşılanır, yoklama görsel materyallerle yapılır. Gün, hava durumu ve çocukların okula gelmeden önceki deneyimleri üzerine sohbet edilir; çocukların duygu ve düşüncelerini paylaşmasına fırsat verilir.'),
      ooAlan('merkez', 'Öğrenme merkezlerinde oyun', 'Çocuklar oynamak istedikleri öğrenme merkezini ve orada ne yapacaklarını planlayıp anlatır. Öğretmen oyunları gözlemler, gerektiğinde sorular sorarak ve yeni materyal sunarak oyunu zenginleştirir.'),
      ooAlan('beslenme', 'Beslenme, toplanma ve temizlik', 'Toplanma, temizlik ve beslenme rutinleri çocukların sorumluluk almasını destekleyecek şekilde yapılır.'),
      ooAlan('etkinlik', 'Etkinlikler', ''),
      ooAlan('zengin', 'Farklılaştırma: zenginleştirme', ''),
      ooAlan('destek', 'Farklılaştırma: destekleme', ''),
      ooAlan('degerlendir', 'Günü değerlendirme', 'Çocuklarla gün boyunca yapılanlar, en çok sevdikleri ve zorlandıkları anlar üzerine konuşulur.'),
      ooAlan('aile', 'Aile ve toplum katılımı', '')
    ]),
    olustur: function (v, p) {
      var bec = ooBeceri(v.ciktilar);
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'günlük plan') },
        bilgi([['Okul adı', bos(p.okul)], ['Yaş grubu (ay)', bos(v.yas)], ['Öğretmenin adı', bos(p.ogretmen)], ['Tarih', tarih(v.gunu)]]),
        bilgi([
          ['Alan becerileri, öğrenme çıktıları ve süreç bileşenleri', (bec.length ? bec.join('\n') + '\n\n' : '') + bos(v.ciktilar)],
          ['Eğilimler', bos(v.egilim)],
          ['Programlar arası bileşenler', 'Sosyal-duygusal öğrenme becerileri:\n' + bos(v.sdb) + '\n\nDeğerler:\n' + bos(v.deger) + '\n\nOkuryazarlık becerileri:\n' + bos(v.okur)],
          ['Kavramlar ve sözcükler', bos(v.kavram)],
          ['Materyaller', bos(v.materyal)],
          ['Eğitim / öğrenme ortamları', bos(v.ortam)]
        ]),
        { t: 'bas2', m: 'ÖĞRENME-ÖĞRETME UYGULAMALARI' },
        bilgi([
          ['Güne başlama zamanı', bos(v.basla)],
          ['Öğrenme merkezlerinde oyun', bos(v.merkez)],
          ['Beslenme, toplanma ve temizlik', bos(v.beslenme)],
          ['Etkinlikler', bos(v.etkinlik)],
          ['Farklılaştırma', 'Zenginleştirme:\n' + bos(v.zengin) + '\n\nDestekleme:\n' + bos(v.destek)],
          ['Günü değerlendirme', bos(v.degerlendir)],
          ['Aile ve toplum katılımı', bos(v.aile)]
        ]),
        imza(p, 'Okul Öncesi Öğretmeni')
      ];
    }
  });
  ekle({
    id: 'oo-beceri-raporu', kt: ['okuloncesi'], kat: 'Okul Öncesi', ad: 'Beceri Edinim Raporu Taslağı',
    acik: 'Dönem sonunda e-Okul’daki Beceri Edinim Raporu’nu doldurmadan önce her çocuk için taslak. Dönemde ele aldığın öğrenme çıktılarını seç, durumunu işaretle.',
    alanlar: ooOrtak.concat([
      { k: 'ogrenci', l: 'Çocuğun adı soyadı', tip: 'yazi', v: '', sor: true },
      { k: 'donem', l: 'Dönem', tip: 'secim', se: ['1. dönem', '2. dönem'], v: function () { return bugun() < IKINCI_DONEM ? '1. dönem' : '2. dönem'; } },
      ooAlan('ciktilar', 'Dönemde ele alınan öğrenme çıktıları (listeden ekle)', '', { ekleListe: ooListe, ekleEtiket: 'Programdan öğrenme çıktısı ekle' }),
      ooAlan('guclu', 'Güçlü yönleri', ''),
      ooAlan('destek', 'Desteklenmesi gereken yönleri', ''),
      ooAlan('genel', 'Öğretmenin genel değerlendirmesi', '')
    ]),
    olustur: function (v, p) {
      var rows = [['Öğrenme Çıktısı', 'Gerçekleştirdi', 'Desteklenmeli']];
      var c = satirlar(v.ciktilar); if (!c.length) c = ['', '', '', '', ''];
      c.forEach(function (x) { rows.push([x, '', '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.donem, '') + ' beceri edinim raporu taslağı') },
        bilgi([['Çocuğun adı soyadı', bos(v.ogrenci)], ['Sınıf / yaş grubu', bos(v.sinif, '') + ' - ' + bos(v.yas)], ['Öğretmen', bos(p.ogretmen)]]),
        { t: 'tablo', bas: true, g: [70, 15, 15], s: rows },
        bilgi([['Güçlü yönleri', bos(v.guclu)], ['Desteklenmesi gereken yönleri', bos(v.destek)], ['Genel değerlendirme', bos(v.genel)]]),
        { t: 'p', m: 'Not: Resmî rapor dönem sonunda e-Okul üzerinden doldurulur. Bu taslak gözlem kayıtları ve portfolyo çalışmalarına dayanarak hazırlanmıştır.' },
        imza(p, 'Okul Öncesi Öğretmeni')
      ];
    }
  });

  // ---------------- Karne görüşü ----------------
  var DUZEY = ['Çok iyi', 'İyi', 'Gelişmekte', 'Desteklenmeli'];
  var DEGERLER = ['Adalet', 'Aile bütünlüğü', 'Bağımsızlık', 'Çalışkanlık', 'Duyarlılık', 'Dürüstlük', 'Estetik', 'Mahremiyet', 'Merhamet', 'Sabır', 'Sağlıklı yaşam', 'Saygı', 'Sevgi', 'Sorumluluk', 'Tasarruf', 'Vatanseverlik', 'Yardımseverlik'];
  var GELISIM = ['Okuma ve anlama', 'Yazma', 'Matematiksel düşünme', 'Kendini ifade etme', 'Ödevlerini düzenli yapma', 'Derse katılım', 'Arkadaşlarıyla iş birliği', 'Dikkatini sürdürme', 'Kurallara uyma'];
  function adIlk(ad) { var a = String(ad || '').trim().split(/\s+/); return a.length > 1 ? a.slice(0, -1).join(' ') : a[0] || ''; }
  function karneCumle(ad, duzey, guclu, gelis) {
    var n = adIlk(ad) || 'Öğrencimiz';
    var bas = {
      'Çok iyi': n + ', bu dönem derslerinde çok başarılı bir çalışma ortaya koydu.',
      'İyi': n + ', bu dönem derslerinde başarılı ve istekli bir çalışma sergiledi.',
      'Gelişmekte': n + ', bu dönem derslerinde gelişme gösterdi ve çabasını artırdı.',
      'Desteklenmeli': n + ', bu dönem bazı derslerinde desteğe ihtiyaç duydu.'
    }[duzey] || n + ' bu dönem derslerine devam etti.';
    var s = [bas];
    if (guclu) s.push(String(guclu).toLocaleLowerCase('tr-TR').replace(/^./, function (c) { return c.toLocaleUpperCase('tr-TR'); }) + ' değeriyle arkadaşlarına örnek oluyor.');
    if (gelis) s.push(String(gelis).replace(/^./, function (c) { return c.toLocaleUpperCase('tr-TR'); }) + ' konusunda ' + (duzey === 'Desteklenmeli' || duzey === 'Gelişmekte' ? 'evde ve okulda birlikte destekleyerek gelişimini sürdürebiliriz.' : 'çalışmalarını sürdürmesi onu daha da ileriye taşıyacaktır.'));
    s.push('Yeni dönemde başarılarının devamını dilerim.');
    return s.join(' ');
  }
  ekle({
    id: 'karne-gorusu', kt: ['ilkokul', 'ortaokul', 'lise', 'ozel'], kat: 'Sınav Evrakları', ad: 'Karne Görüşü Cümleleri',
    acik: 'e-Okul karne öğretmen görüşü için kısa cümleler. Öğrenciyi, genel durumu ve bir değeri seç; cümle hazır gelir, istersen düzenle.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sorma: true },
      { k: 'ogrenci', l: 'Öğrenci', tip: 'yazi', v: '', sor: true },
      { k: 'duzey', l: 'Genel durumu', tip: 'secim', se: DUZEY, v: 'İyi', sor: true },
      { k: 'guclu', l: 'Öne çıkan değeri', tip: 'secim', se: DEGERLER, v: 'Sorumluluk', sor: true },
      { k: 'gelis', l: 'Geliştirilecek yönü', tip: 'secim', se: [''].concat(GELISIM), v: '', sorma: true },
      { k: 'metin', l: 'Görüş (düzenleyebilirsin)', tip: 'metin', bagli: ['ogrenci', 'duzey', 'guclu', 'gelis'], v: function (p, v) { return karneCumle(v.ogrenci, v.duzey, v.guclu, v.gelis); }, sorma: true },
      { k: 'toplu', l: 'Bütün sınıf için de hazırla', tip: 'secim', se: ['Hayır', 'Evet, kayıtlı listemdeki herkes için'], v: 'Hayır', sorma: true }
    ],
    olustur: function (v, p) {
      var out = [{ t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı karne görüşleri') }];
      out.push(bilgi([['Öğrenci', bos(v.ogrenci)], ['Görüş', bos(v.metin)]]));
      if (/^Evet/.test(v.toplu || '')) {
        var s = Y.kayitliSinif(v.sinif), rows = [['No', 'Adı Soyadı', 'Görüş']];
        (s ? s.ogrenciler : []).forEach(function (o) { rows.push([o.no || '', o.ad, karneCumle(o.ad, v.duzey, v.guclu, v.gelis)]); });
        if (rows.length > 1) out.push({ t: 'bas2', m: 'SINIF LİSTESİ (her öğrenci için düzenleyin)' }, { t: 'tablo', bas: true, g: [8, 27, 65], s: rows });
      }
      out.push({ t: 'p', m: 'Değerler, Türkiye Yüzyılı Maarif Modeli değerler çerçevesinden alınmıştır.' });
      out.push(imza(p, Y.kademeTur(p) === 'ilkokul' ? 'Sınıf Öğretmeni' : 'Sınıf Rehber Öğretmeni'));
      return out;
    }
  });

  // ---------------- Oturma planı ----------------
  var DUZEN = ['3 sıra sütunu, ikişerli', '2 sıra sütunu, ikişerli', '4 sıra sütunu, ikişerli', 'Tekli sıralar, 4 sütun'];
  ekle({
    id: 'oturma-plani', kat: 'Diğer Evraklar', ad: 'Sınıf Oturma Planı',
    acik: 'Sınıf listeni seç; öğrenciler sıralara yerleşir. Sırayı değiştirmek için listede yerlerini değiştir.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'duzen', l: 'Sıra düzeni', tip: 'secim', se: DUZEN, v: DUZEN[0], sor: true },
      { k: 'ogrenciler', l: 'Öğrenciler (her satıra bir, öğretmen masasına yakın olandan başlayarak)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return Y.ogrenciSatirlari(v.sinif, true); }, sorma: true },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sorma: true }
    ],
    olustur: function (v, p) {
      var d = v.duzen || DUZEN[0], sut = +(d.match(/(\d)/) || [0, 3])[1], ikili = !/Tekli/.test(d), kisi = ikili ? 2 : 1;
      var o = satirlar(v.ogrenciler); if (!o.length) o = new Array(sut * kisi * 5).join('.').split('.').map(function () { return ''; });
      var sira = [], i = 0;
      while (i < o.length) { var r = []; for (var c = 0; c < sut; c++) { r.push(o.slice(i, i + kisi).join('\n')); i += kisi; } sira.push(r); }
      var g = []; for (var c2 = 0; c2 < sut; c2++) g.push(Math.floor(100 / sut));
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı oturma planı') },
        { t: 'tablo', cizgisiz: true, ortala: true, g: [100], s: [['TAHTA / ÖĞRETMEN MASASI']] },
        { t: 'tablo', ortala: true, g: g, s: sira },
        { t: 'p', m: 'Tarih: ' + tarih(v.tarih) },
        imza(p, Y.kademeTur(p) === 'ilkokul' ? 'Sınıf Öğretmeni' : 'Sınıf Rehber Öğretmeni')
      ];
    }
  });

  // ---------------- Nöbet raporu ----------------
  ekle({
    id: 'nobet-raporu', kat: 'Diğer Evraklar', ad: 'Nöbetçi Öğretmen Günlük Raporu',
    acik: 'Nöbet günü sonunda okul müdürüne verilen rapor: nöbet yeri, gözlemler ve gelmeyen öğretmenlerin derslerinde yapılanlar.',
    alanlar: [
      { k: 'tarih', l: 'Nöbet tarihi', tip: 'tarih', v: bugun, sor: true, soru: 'Nöbet hangi gündü?' },
      { k: 'yer', l: 'Nöbet yeri', tip: 'yazi', v: 'Bahçe ve koridorlar', sor: true },
      { k: 'saat', l: 'Nöbet saatleri', tip: 'yazi', v: 'İlk dersten 30 dakika önce başlar, son dersten 30 dakika sonra biter.', sorma: true },
      { k: 'olay', l: 'Nöbet süresince gözlemler', tip: 'metin', v: 'Nöbet süresince öğrencilerin teneffüslerde güvenliği sağlanmış, temizlik ve düzen kontrol edilmiştir. Olağan dışı bir durum yaşanmamıştır.', sor: true, soru: 'Nöbette bir olay oldu mu? Olmadıysa boş geç.' },
      { k: 'bosDers', l: 'Gelmeyen öğretmen ve boş geçen dersler (ör. 7/A 3. ders - Matematik)', tip: 'metin', v: '', sorma: true },
      { k: 'diger', l: 'Diğer nöbetçi öğretmenler', tip: 'metin', v: '', sorma: true }
    ],
    olustur: function (v, p) {
      var bd = satirlar(v.bosDers), rows = [['Sınıf / Ders saati / Ders', 'Yapılan çalışma']];
      bd.forEach(function (s) { rows.push([s, 'Nöbetçi öğretmen tarafından derse girilmiş, etüt çalışması yaptırılmıştır.']); });
      var out = [
        { t: 'baslik', m: Y.ustBaslik(p, 'nöbetçi öğretmen günlük raporu') },
        bilgi([['Tarih', tarih(v.tarih)], ['Nöbet yeri', bos(v.yer)], ['Nöbet saatleri', bos(v.saat)], ['Nöbetçi öğretmen', bos(p.ogretmen)]]),
        { t: 'bas2', m: 'GÖZLEMLER' }, { t: 'p', m: bos(v.olay) }
      ];
      out.push({ t: 'bas2', m: 'GELMEYEN ÖĞRETMENLERİN DERSLERİ' });
      if (bd.length) out.push({ t: 'tablo', bas: true, g: [40, 60], s: rows }); else out.push({ t: 'p', m: 'Bütün dersler yapılmıştır.' });
      var k = [{ ad: bos(p.ogretmen, ''), unvan: 'Nöbetçi Öğretmen' }];
      satirlar(v.diger).forEach(function (s) { k.push({ ad: s, unvan: 'Nöbetçi Öğretmen' }); });
      out.push({ t: 'imza', k: k, kolon: Math.min(3, k.length) });
      out.push({ t: 'imza', k: [{ ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 1 });
      return out;
    }
  });

  // ---------------- Toplum hizmeti ----------------
  ekle({
    id: 'toplum-hizmeti', kt: ['ortaokul', 'lise', 'ozel', 'rehberlik'], kat: 'Diğer Evraklar', ad: 'Toplum Hizmeti Çalışmaları Çizelgesi',
    acik: 'Sosyal etkinlikler kapsamındaki toplum hizmeti çalışmalarında öğrencilerin katıldığı çalışmaları ve süreleri kaydetmek için.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'calisma', l: 'Toplum hizmeti çalışması', tip: 'secim', serbest: true, se: ['Okul bahçesine fidan dikimi ve bakımı', 'Huzurevi ziyareti', 'Kütüphane düzenleme', 'Atık pil ve kâğıt toplama', 'Sokak hayvanları için mama ve su kabı', 'Okul öncesi sınıflarına kitap okuma', 'Çevre temizliği'], v: 'Okul bahçesine fidan dikimi ve bakımı', sor: true },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      { k: 'sure', l: 'Süre (saat)', tip: 'sayi', v: '2', sorma: true },
      { k: 'ogrenciler', l: 'Katılan öğrenciler (her satıra bir)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return ogrListesi(v); }, sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Öğrencinin Adı Soyadı', 'Çalışma', 'Tarih', 'Süre', 'İmza']];
      var o = satirlar(v.ogrenciler); if (!o.length) o = ['', '', '', '', '', '', '', ''];
      o.forEach(function (s, i) { rows.push([String(i + 1), s, s ? bos(v.calisma, '') : '', s ? tarih(v.tarih) : '', s ? bos(v.sure, '') + ' saat' : '', '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı toplum hizmeti çalışmaları çizelgesi') },
        { t: 'tablo', bas: true, g: [7, 30, 28, 13, 10, 12], s: rows },
        onayli(p, 'Danışman Öğretmen', v.tarih)
      ];
    }
  });

  // ---------------- Gezi planı ----------------
  ekle({
    id: 'gezi-plani', kat: 'Diğer Evraklar', ad: 'Okul Dışı Öğrenme (Gezi) Planı',
    acik: 'Gezi öncesi okul müdürünün onayına sunulan plan: amaç, yer, tarih, ulaşım, sorumlular ve güvenlik önlemleri. Veli izin belgesini ayrıca hazırlayabilirsin.',
    alanlar: [
      { k: 'yer', l: 'Gezi yeri', tip: 'yazi', v: '', sor: true },
      { k: 'tarih', l: 'Gezi tarihi', tip: 'tarih', v: function () { return Y.okulGunu ? Y.okulGunu(bugun(), 1) : bugun(); }, sor: true },
      { k: 'sinif', l: 'Katılacak sınıflar', tip: 'yazi', v: sinifV, sor: true },
      { k: 'saat', l: 'Çıkış ve dönüş saati', tip: 'yazi', v: '09.00 - 15.00', sorma: true },
      { k: 'amac', l: 'Gezinin amacı ve ilgili öğrenme çıktıları', tip: 'metin', bagli: ['yer'], v: function (p, v) { return (v.yer ? v.yer + ' gezisi ile öğrencilerin' : 'Öğrencilerin') + ' derste öğrendiklerini yerinde gözlemlemesi, merak ve araştırma becerilerinin gelişmesi amaçlanmaktadır.'; }, sorma: true },
      { k: 'sayi', l: 'Öğrenci sayısı', tip: 'sayi', v: '', sorma: true },
      { k: 'ulasim', l: 'Ulaşım', tip: 'yazi', v: 'Okul servis aracı (gerekli belgeleri tam)', sorma: true },
      { k: 'sorumlu', l: 'Sorumlu öğretmenler (her satıra bir)', tip: 'metin', v: function (p) { return bos(p.ogretmen, ''); }, sorma: true },
      { k: 'guvenlik', l: 'Güvenlik önlemleri', tip: 'metin', v: 'Veli izin belgeleri alınmıştır.\nÖğrenci listesi ve veli telefonları sorumlu öğretmenlerde bulunur.\nİlk yardım çantası yanında bulundurulur.\nÖğrenciler gruplara ayrılır, her grubun sorumlu öğretmeni vardır.\nGeziden önce öğrencilere uyacakları kurallar anlatılır.', sorma: true },
      { k: 'degerlendirme', l: 'Gezi sonrası değerlendirme', tip: 'metin', v: 'Geziden sonra öğrencilerle gözlemleri üzerine sohbet edilir; öğrenciler kısa bir rapor ya da resim hazırlar.', sorma: true }
    ],
    olustur: function (v, p) {
      var k = satirlar(v.sorumlu).map(function (s) { return { ad: s, unvan: 'Sorumlu Öğretmen' }; });
      if (!k.length) k = [{ ad: '', unvan: 'Sorumlu Öğretmen' }];
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'okul dışı öğrenme etkinliği (gezi) planı') },
        bilgi([['Gezi yeri', bos(v.yer)], ['Tarihi', tarih(v.tarih)], ['Çıkış - dönüş saati', bos(v.saat)], ['Katılan sınıflar', bos(v.sinif)], ['Öğrenci sayısı', bos(v.sayi)], ['Ulaşım', bos(v.ulasim)], ['Sorumlu öğretmenler', satirlar(v.sorumlu).join('\n') || NOKTA]]),
        { t: 'bas2', m: 'AMACI' }, { t: 'p', m: bos(v.amac) },
        { t: 'bas2', m: 'GÜVENLİK ÖNLEMLERİ' }, { t: 'liste', m: satirlar(v.guvenlik), numara: false },
        { t: 'bas2', m: 'DEĞERLENDİRME' }, { t: 'p', m: bos(v.degerlendirme) },
        { t: 'imza', k: k, kolon: Math.min(3, k.length) },
        Y.onay(p, bugun())
      ];
    }
  });

  // ---------------- Rehberlik: koordinatör ziyareti, okul programı, RİBA, okul risk haritası ----------------
  ekle({
    id: 'koordinator-ziyaret', kat: 'Diğer Evraklar', ad: 'Koordinatör Öğretmen İşletme Ziyaret Raporu', kt: ['lise'],
    acik: 'İşletmelerde mesleki eğitim gören öğrencileri ziyaret eden koordinatör öğretmenin raporu: devam, iş güvenliği, eğitim planına uygunluk ve öneriler.',
    alanlar: [
      { k: 'isletme', l: 'İşletmenin adı', tip: 'yazi', v: '', sor: true, soru: 'Hangi işletmeyi ziyaret ettin?' },
      { k: 'tarih', l: 'Ziyaret tarihi', tip: 'tarih', v: bugun, sor: true },
      { k: 'alan', l: 'Alan / dal', tip: 'yazi', v: function (p) { return p.brans || ''; }, sor: true },
      { k: 'usta', l: 'Usta öğretici / eğitici personel', tip: 'yazi', v: '', sorma: true },
      { k: 'ogrenciler', l: 'İşletmedeki öğrenciler (her satıra bir)', tip: 'metin', v: '', sorma: true },
      { k: 'kontrol', l: 'Kontrol edilenler (başlık: konu, açıklama: durum)', tip: 'maddeler', baslikEtiketi: 'Konu', v: [
        { b: 'Öğrencilerin devam durumu', m: 'Uygun' }, { b: 'İş sağlığı ve güvenliği önlemleri', m: 'Uygun' },
        { b: 'Eğitimin çerçeve öğretim programına uygunluğu', m: 'Uygun' }, { b: 'Öğrenci iş dosyası / beceri eğitimi defteri', m: 'Uygun' },
        { b: 'Usta öğretici ile görüşme', m: 'Yapıldı' }], sorma: true },
      { k: 'oneri', l: 'Tespit ve öneriler', tip: 'metin', v: 'Öğrencilerin işletmedeki çalışmaları eğitim planına uygun yürümektedir.', sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['Konu', 'Durum']];
      (v.kontrol || []).forEach(function (m) { rows.push([m.b || '', m.m || '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'koordinatör öğretmen işletme ziyaret raporu') },
        bilgi([['İşletme', bos(v.isletme)], ['Ziyaret tarihi', tarih(v.tarih)], ['Alan / dal', bos(v.alan)], ['Usta öğretici', bos(v.usta)], ['Öğrenciler', satirlar(v.ogrenciler).join('\n') || NOKTA]]),
        { t: 'tablo', bas: true, g: [55, 45], s: rows },
        { t: 'bas2', m: 'TESPİT VE ÖNERİLER' }, { t: 'p', m: bos(v.oneri) },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Koordinatör Öğretmen' }, { ad: bos(v.usta, ''), unvan: 'Usta Öğretici' }, { ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 3 }
      ];
    }
  });

  var REH_AY = {
    'Eylül': 'Okula uyum ve oryantasyon çalışmaları\nSınıf rehberlik planlarının hazırlanması\nÖğrenci bilgi formlarının toplanması',
    'Ekim': 'Okul Rehberlik ve Psikolojik Danışma Hizmetleri Yürütme Komisyonu toplantısı\nVeli toplantıları ve aile bilgilendirmesi\nÖğrenci tanıma çalışmaları',
    'Kasım': 'Sınıf risk haritalarının toplanması ve okul risk haritasının hazırlanması\nRİBA uygulaması (bakanlık takvimine göre)\nİhmal ve istismardan korunma bilgilendirmesi',
    'Aralık': 'Verimli ders çalışma ve zaman yönetimi\nBireysel görüşmeler\nAkran zorbalığını önleme çalışmaları',
    'Ocak': '1. dönem rehberlik faaliyet raporlarının toplanması\nYarıyıl tatili öncesi aile bilgilendirmesi',
    'Şubat': '2. dönem planlaması ve yürütme komisyonu toplantısı\nDevamsızlık takibi ve aile görüşmeleri',
    'Mart': 'Eğitsel ve mesleki rehberlik çalışmaları\nMeslek tanıtımları\nBağımlılıkla mücadele bilgilendirmesi',
    'Nisan': 'Tercih ve yönlendirme bilgilendirmesi\nVeli toplantısı',
    'Mayıs': 'Yıl sonu değerlendirme çalışmaları\nÖğrenci ve veli memnuniyet çalışmaları',
    'Haziran': 'Yıl sonu rehberlik faaliyet raporunun hazırlanması\nYaz tatili önerileri'
  };
  ekle({
    id: 'okul-rehberlik-programi', kat: 'Rehberlik Araçları', ad: 'Okul Rehberlik ve Psikolojik Danışma Programı',
    acik: 'Okul rehberlik hizmetlerinin aylara göre yıllık çalışma programı. Aylık çalışmaları okulunun ihtiyacına göre düzenle.',
    alanlar: [
      { k: 'komisyon', l: 'Yürütme komisyonu (her satıra "Ad Soyad - Görev")', tip: 'metin', v: function (p) { return bos(p.mudur, NOKTA) + ' - Okul Müdürü (Başkan)\n' + NOKTA + ' - Müdür Yardımcısı\n' + (rehberMi(p) ? bos(p.ogretmen, NOKTA) : NOKTA) + ' - Rehber Öğretmen\n' + NOKTA + ' - Sınıf Rehber Öğretmeni\n' + NOKTA + ' - Okul Aile Birliği Temsilcisi'; }, sor: true, soru: 'Yürütme komisyonunda kimler var? Bilmiyorsan boş geç.' },
      { k: 'aylar', l: 'Aylara göre çalışmalar (başlık: ay, açıklama: çalışmalar)', tip: 'maddeler', baslikEtiketi: 'Ay', v: AYLAR.map(function (a) { return { b: a, m: REH_AY[a] }; }), sorma: true },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['Ay', 'Çalışmalar']];
      (v.aylar || []).forEach(function (m) { rows.push([m.b, satirlar(m.m).map(function (s) { return '- ' + s; }).join('\n')]); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'okul rehberlik ve psikolojik danışma programı') },
        { t: 'tablo', bas: true, g: [18, 82], s: rows },
        { t: 'bas2', m: 'YÜRÜTME KOMİSYONU' },
        { t: 'imza', k: Y.kisiler(v.komisyon), kolon: 3 },
        Y.onay(p, v.tarih)
      ];
    }
  });

  ekle({
    id: 'riba-rapor', kat: 'Rehberlik Araçları', ad: 'RİBA Uygulama Raporu',
    acik: 'Rehberlik İhtiyacı Belirleme Anketi (RİBA) uygulamasından sonra sınıf ya da okul için öne çıkan ihtiyaçları ve planlanan çalışmaları raporlamak için.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf / okul', tip: 'sinif', v: sinifV, sor: true },
      { k: 'tarih', l: 'Uygulama tarihi', tip: 'tarih', v: bugun, sor: true },
      { k: 'katilim', l: 'Uygulama (ör. 28 öğrenci, 20 veli, 6 öğretmen)', tip: 'yazi', v: '', sorma: true },
      { k: 'alanlar', l: 'Öne çıkan ihtiyaçlar (başlık: ihtiyaç, açıklama: planlanan çalışmalar)', tip: 'maddeler', baslikEtiketi: 'İhtiyaç', v: [
        { b: 'Akademik gelişim (ders çalışma, sınav)', m: '' },
        { b: 'Sosyal-duygusal gelişim (arkadaşlık, duygular)', m: '' },
        { b: 'Kariyer gelişimi (meslekler, ilgi ve yetenek)', m: '' }
      ], sorma: true },
      { k: 'sonuc', l: 'Genel değerlendirme', tip: 'metin', v: 'RİBA sonuçları sınıf rehberlik planına yansıtılacak, ihtiyaç duyan öğrenciler rehberlik servisine yönlendirilecektir.', sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['Öne Çıkan İhtiyaç', 'Planlanan Çalışmalar']];
      (v.alanlar || []).forEach(function (m) { rows.push([m.b || '', satirlar(m.m).join('\n')]); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' rehberlik ihtiyacı belirleme anketi (RİBA) raporu') },
        bilgi([['Sınıf / okul', bos(v.sinif)], ['Uygulama tarihi', tarih(v.tarih)], ['Uygulama', bos(v.katilim)]]),
        { t: 'tablo', bas: true, g: [40, 60], s: rows },
        { t: 'bas2', m: 'GENEL DEĞERLENDİRME' }, { t: 'p', m: bos(v.sonuc) },
        imza(p, rehberMi(p) ? 'Rehber Öğretmen' : 'Sınıf Rehber Öğretmeni')
      ];
    }
  });

  var RISK_ALAN = ['Akademik başarısızlık', 'Devamsızlık', 'Parçalanmış aile / ebeveyn kaybı', 'Ekonomik yetersizlik', 'Sürekli hastalık / engel', 'Uyum ve davranış sorunları', 'Akran zorbalığı', 'Madde kullanımı şüphesi', 'Dijital bağımlılık', 'İhmal ve istismar şüphesi', 'Diğer'];
  ekle({
    id: 'okul-risk-haritasi', kat: 'Rehberlik Araçları', ad: 'Okul Risk Haritası',
    acik: 'Sınıf risk haritalarından okul geneli toplam tablosu. Her satıra "sınıf sayı" yaz (ör. 7/A 3). Gizlidir.',
    alanlar: [
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      { k: 'alanlar', l: 'Risk alanları (başlık: alan, açıklama: her satıra "sınıf sayı")', tip: 'maddeler', baslikEtiketi: 'Risk alanı', v: RISK_ALAN.map(function (b) { return { b: b, m: '' }; }), sorma: true },
      { k: 'oneri', l: 'Planlanan çalışmalar', tip: 'metin', v: '', sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['Risk Alanı', 'Sınıflara Göre', 'Toplam']], genel = 0;
      (v.alanlar || []).forEach(function (m) {
        var t = 0, s = satirlar(m.m);
        s.forEach(function (l) { var x = l.match(/(\d+)\s*$/); if (x) t += +x[1]; });
        genel += t;
        rows.push([m.b, s.join('\n'), t ? String(t) : '']);
      });
      rows.push(['TOPLAM', '', genel ? String(genel) : '']);
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'okul risk haritası (gizlidir)') },
        { t: 'p', m: 'Tarih: ' + tarih(v.tarih) },
        { t: 'tablo', bas: true, g: [35, 50, 15], s: rows },
        { t: 'bas2', m: 'PLANLANAN ÇALIŞMALAR' }, { t: 'p', m: bos(v.oneri) },
        { t: 'imza', k: [{ ad: rehberMi(p) ? bos(p.ogretmen, '') : '', unvan: 'Rehber Öğretmen' }, { ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 2 }
      ];
    }
  });

  // ---------------- Programlar: Okuma Bayramı, Mevlid-i Nebi, Bilişim Haftası ----------------
  var PROGRAM = {
    'Okuma Bayramı (1. sınıflar)': ['Saygı duruşu ve İstiklal Marşı', 'Açılış konuşması (sınıf öğretmeni)', 'Öğrencilerin okuduğu şiirler ve kısa metinler', 'Okuma ile ilgili drama veya skeç', 'Öğrencilere ilk okuma kitaplarının ve okuma belgelerinin verilmesi', 'Velilerle birlikte okuma etkinliği', 'Kapanış ve hatıra fotoğrafı'],
    'Mevlid-i Nebi Haftası': ['Saygı duruşu ve İstiklal Marşı', 'Haftanın anlam ve önemini belirten konuşma', 'Kur’an-ı Kerim tilaveti', 'Peygamber Efendimizin hayatından örnekler (öğrenci sunumu)', 'Na’t ve ilahiler', 'Şiir dinletisi', 'Kapanış ve dua'],
    'Bilişim Haftası': ['Saygı duruşu ve İstiklal Marşı', 'Haftanın anlam ve önemini belirten konuşma', 'Güvenli internet ve dijital vatandaşlık sunumu', 'Öğrencilerin hazırladığı kodlama ve robotik projelerinin sergilenmesi', 'Bilgisayar biliminin öncüleri ile ilgili pano', 'Bilişim temalı bilgi yarışması', 'Kapanış']
  };
  var PROG_ADLAR = Object.keys(PROGRAM);
  ekle({
    id: 'toren-programi', kat: 'Diğer Evraklar', ad: 'Okuma Bayramı, Mevlid-i Nebi ve Bilişim Haftası Programı',
    acik: 'Okuma Bayramı, Mevlid-i Nebi Haftası ve Bilişim Haftası için program akışı ve görev dağılımı.',
    alanlar: [
      { k: 'tur', l: 'Program', tip: 'secim', se: PROG_ADLAR, v: function (p) { var kt = Y.kademeTur(p); return kt === 'ilkokul' ? PROG_ADLAR[0] : /bilişim|bilgisayar/i.test(p.brans || '') ? PROG_ADLAR[2] : PROG_ADLAR[1]; }, sor: true },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      { k: 'saat', l: 'Saat ve yer', tip: 'yazi', v: 'Okul konferans salonu', sorma: true },
      { k: 'akis', l: 'Program akışı (başlık: bölüm, açıklama: görevli öğrenci/öğretmen)', tip: 'maddeler', baslikEtiketi: 'Bölüm', bagli: ['tur'], v: function (p, v) { return (PROGRAM[v.tur] || PROGRAM[PROG_ADLAR[0]]).map(function (b) { return { b: b, m: '' }; }); }, sorma: true },
      { k: 'sorumlu', l: 'Sorumlu öğretmenler (her satıra bir)', tip: 'metin', v: function (p) { return bos(p.ogretmen, ''); }, sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Program', 'Görevli']];
      (v.akis || []).forEach(function (m, i) { rows.push([String(i + 1), m.b || '', satirlar(m.m).join('\n')]); });
      var k = satirlar(v.sorumlu).map(function (s) { return { ad: s, unvan: 'Sorumlu Öğretmen' }; });
      if (!k.length) k = [{ ad: '', unvan: 'Sorumlu Öğretmen' }];
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.tur, '') + ' programı') },
        bilgi([['Tarih', tarih(v.tarih)], ['Saat ve yer', bos(v.saat)]]),
        { t: 'tablo', bas: true, g: [8, 57, 35], s: rows },
        { t: 'imza', k: k, kolon: Math.min(3, k.length) },
        Y.onay(p, bugun())
      ];
    }
  });
})();
