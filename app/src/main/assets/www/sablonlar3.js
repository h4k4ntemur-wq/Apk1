/* Sınav, okul öncesi, karne görüşü ve diğer evraklar (4. paket) */
(function () {
  'use strict';
  var Y = Sablonlar.yardimci, bos = Y.bos, tarih = Y.tarih, bugun = Y.bugun, satirlar = Y.satirlar;
  var ekle = Sablonlar.ekle;
  var NOKTA = '..............................';
  var sinifV = function (p) { return p.rehberSinif || Y.siniflar(p)[0] || ''; };
  var dersEs = function (p) { if (/^sınıf/i.test(String(p.brans || '').trim()) && Y.kademeKucuk(p)) return 'Türkçe'; return window.App && App.dersEslestir && p.brans ? (App.bransDersi ? App.bransDersi(p) : App.dersEslestir(p.brans)) : (p.brans || ''); };
  var imza = function (p, unvan) { return { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: unvan || (bos(p.brans, '') + ' Öğretmeni') }], kolon: 1 }; };
  var onayli = function (p, unvan, t) { return { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: unvan }, { ad: 'UYGUNDUR\n' + tarih(t) + '\n\n' + bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 2 }; };
  var bilgi = function (s) { return { t: 'tablo', solBaslik: true, g: [35, 65], s: s }; };
  var ogrListesi = function (v) { return Y.ogrenciSatirlari(v.sinif, true); };
  var AYLAR = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
  var AY_NO = { 'Eylül': 9, 'Ekim': 10, 'Kasım': 11, 'Aralık': 12, 'Ocak': 1, 'Şubat': 2, 'Mart': 3, 'Nisan': 4, 'Mayıs': 5, 'Haziran': 6 };
  function buAy() { var m = new Date().getMonth() + 1; for (var k in AY_NO) if (AY_NO[k] === m) return k; return 'Eylül'; }
  var IKINCI_DONEM = Y.IKINCI_DONEM;
  function rehberMi(p) { return Y.kademeTur(p) == 'rehberlik' || /rehber|psikolojik/i.test(p.brans || ''); }
  // Kod okuma kuralı tek yerde (sablonlar2.js ciktiKodu); o yüklenmemişse eski dar kural
  function ciktiKodu(l) { if (window.ciktiKoduBul) return window.ciktiKoduBul(l); var m = String(l || '').trim().match(/^([A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*[A-Z]{0,2}\d+|\d{1,2}\.\d+\.\d+(?:\.\d+)?)\.?\s/); return m ? m[1] : ''; } // lise planlarında kod harfsiz: 9.1.1.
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
  // Seçilen sınavın dönemi bugünü kapsıyorsa bugün, değilse o sınavın olağan haftası
  function sinavTarihi(p, v) {
    var i = SINAVLAR.indexOf(v && v.sinav);
    // Bugün tatildeyse (yarıyıl, ara tatil) en yakın okul günü
    return i < 0 || SINAVLAR[i] === sinavV() ? (Y.kapaliGun(bugun()) ? Y.okulGunu(bugun(), 1) : bugun()) : ['2026-11-02', '2027-01-04', '2027-03-29', '2027-05-31'][i];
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
  var KOD_BAS = /^(?:[A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*\d+|\d{1,2}\.\d+\.\d+(?:\.\d+)?)\.?\s*/;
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
    id: 'yazili-sinav', sinifDuzey: true, kt: ['ortaokul', 'lise', 'ozel'], ozelIlkokulDegil: true, ortaSinifAcar: true, sinifAraligi: function (p) { if (Y.kademeTur(p) !== 'ilkokul') return null; var g = Y.siniflar(p).map(function (x) { return +((String(x).match(/\d+/) || [0])[0]); }).filter(function (n) { return n >= 5; }); return g.length ? g : [5, 6, 7, 8]; }, kat: 'Sınav Evrakları', ad: 'Yazılı Sınav Kâğıdı ve Cevap Anahtarı', planli: true,
    acik: 'Soruları yaz; sınav kâğıdı, cevap anahtarı ve konu soru dağılım tablosu birlikte hazırlanır. Puan yazmazsan 100 puan sorulara eşit dağıtılır.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'sinav', l: 'Sınav', tip: 'secim', se: SINAVLAR, v: sinavV, sor: true },
      { k: 'tarih', l: 'Sınav tarihi', tip: 'tarih', bagli: ['sinav'], v: sinavTarihi, sor: true, soru: 'Sınav hangi gün?' },
      { k: 'sure', l: 'Sınav süresi', tip: 'yazi', v: '40 dakika', sorma: true },
      { k: 'sorular', l: 'Sorular (başlık: soru, açıklama: cevabı; puan için sonuna “10 puan” yaz, dağılım tablosu için başına çıktı kodunu yazabilirsin)', tip: 'maddeler', baslikEtiketi: 'Soru',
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
      var q = sorular(v), baslik = bos(v.sinif, '') + (/sınıf[ıi]?$/.test(String(v.sinif || '').trim().toLocaleLowerCase('tr-TR')) ? ' ' : ' SINIFI ') + bos(v.ders, 'DERS') + ' DERSİ ' + bos(v.sinav, '') + ' SINAVI';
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
      out.push({ t: 'p', m: 'Öğrenme çıktıları MEB çerçeve planından alınmıştır. Ortak yazılı sınavlarda Bakanlığın yayımladığı konu soru dağılım tablosu esas alınır; Bakanlığın yayımlamadığı derslerde il zümresinin tablosu kullanılır. Bu tabloyu resmî tabloyla karşılaştır.' });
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
        onayli(p, 'Okul Öncesi Öğretmeni', Y.ayBasiTarihi(v.ay || buAy()))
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
        bilgi([['Okul adı', bos(p.okul)], ['Sınıf / şube', bos(v.sinif)], ['Yaş grubu (ay)', bos(v.yas)], ['Öğretmenin adı', bos(p.ogretmen)], ['Tarih', tarih(v.gunu)]]),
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
        { t: 'tablo', bas: true, g: [62, 20, 18], s: rows },
        bilgi([['Güçlü yönleri', bos(v.guclu)], ['Desteklenmesi gereken yönleri', bos(v.destek)], ['Genel değerlendirme', bos(v.genel)]]),
        { t: 'p', m: 'Not: Resmî rapor dönem sonunda e-Okul üzerinden doldurulur. Bu taslak gözlem kayıtları ve portfolyo çalışmalarına dayanarak hazırlanmıştır.' },
        imza(p, 'Okul Öncesi Öğretmeni')
      ];
    }
  });

  // ---------------- Karne görüşü ----------------
  var DUZEY = ['Çok iyi', 'İyi', 'Gelişmekte', 'Desteklenmeli'];
  var DEGERLER = ['Adalet', 'Aile bütünlüğü', 'Bağımsızlık', 'Çalışkanlık', 'Duyarlılık', 'Dürüstlük', 'Estetik', 'Mahremiyet', 'Merhamet', 'Sabır', 'Sağlıklı yaşam', 'Saygı', 'Sevgi', 'Sorumluluk', 'Tasarruf', 'Vatanseverlik', 'Yardımseverlik'];
  // "Yazma" (yazma becerisi) gelişim alanlarından biri olduğu için boş seçeneğin adı ayrı
  var YAZMA = 'Görüşe eklenmesin';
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
    s.push(duzey === 'Desteklenmeli' ? 'Düzenli çalışmayla yeni dönemde başaracağına inanıyorum.' : duzey === 'Gelişmekte' ? 'Yeni dönemde bu çabasını sürdürmesini dilerim.' : 'Yeni dönemde başarılarının devamını dilerim.');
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
      { k: 'gelis', l: 'Geliştirilecek yönü', tip: 'secim', se: [YAZMA].concat(GELISIM), v: YAZMA, sorma: true },
      { k: 'metin', l: 'Görüş (düzenleyebilirsin)', tip: 'metin', bagli: ['ogrenci', 'duzey', 'guclu', 'gelis'], v: function (p, v) { return karneCumle(v.ogrenci, v.duzey, v.guclu, (v.gelis === YAZMA ? '' : v.gelis)); }, sorma: true },
      { k: 'toplu', l: 'Bütün sınıf için de hazırla', tip: 'secim', se: ['Hayır', 'Evet, kayıtlı listemdeki herkes için'], v: 'Hayır', sorma: true }
    ],
    olustur: function (v, p) {
      var out = [{ t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı karne görüşleri') }];
      out.push(bilgi([['Öğrenci', bos(v.ogrenci)], ['Görüş', bos(v.metin)]]));
      if (/^Evet/.test(v.toplu || '')) {
        var s = Y.kayitliSinif(v.sinif), rows = [['No', 'Adı Soyadı', 'Görüş']];
        (s ? s.ogrenciler : []).forEach(function (o) { rows.push([o.no || '', o.ad, karneCumle(o.ad, v.duzey, v.guclu, (v.gelis === YAZMA ? '' : v.gelis))]); });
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
      var o = satirlar(v.ogrenciler), bosPlan = !o.length; if (bosPlan) o = new Array(sut * kisi * 5).join('.').split('.').map(function () { return ''; });
      var sira = [], i = 0;
      // Öğrenci girilmemişse elle yazmak için yerler: ikili sırada iki, tekli sırada bir boşluk
      while (i < o.length) { var r = []; for (var c = 0; c < sut; c++) { r.push(bosPlan ? (kisi === 2 ? '1) ...................\n2) ...................' : '...................') : o.slice(i, i + kisi).join('\n')); i += kisi; } sira.push(r); }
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
      { k: 'olay', l: 'Nöbet süresince gözlemler', tip: 'metin', v: '', oneri: ['Olağan dışı bir durum yaşanmamıştır.'], ipucu: 'Olay olmadıysa “Olağan dışı bir durum yaşanmamıştır.” yazabilirsin.', sor: true, soru: 'Nöbette bir olay oldu mu? Olmadıysa boş geç.' },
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
      if (bd.length) out.push({ t: 'tablo', bas: true, g: [40, 60], s: rows }); else out.push({ t: 'p', m: bos('') });
      var k = [{ ad: bos(p.ogretmen, ''), unvan: 'Nöbetçi Öğretmen' }];
      satirlar(v.diger).forEach(function (s) { k.push({ ad: s, unvan: 'Nöbetçi Öğretmen' }); });
      out.push({ t: 'imza', k: k, kolon: Math.min(3, k.length) });
      out.push({ t: 'imza', k: [{ ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 1 });
      return out;
    }
  });

  // ---------------- Toplum hizmeti ----------------
  ekle({
    id: 'toplum-hizmeti', kt: ['ilkokul', 'ortaokul', 'lise', 'ozel', 'rehberlik'], kat: 'Diğer Evraklar', ad: 'Toplum Hizmeti Çalışmaları Çizelgesi',
    acik: 'Toplum hizmeti çalışmalarına katılan öğrencileri not etmek için yardımcı çizelge. Resmî kayıt e-Okul Sosyal Etkinlik Modülü’ne işlenir. Öğrencinin katılımı gönüllüdür ve veli iznine bağlıdır.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'calisma', l: 'Toplum hizmeti çalışması', tip: 'secim', serbest: true, se: ['Okul bahçesine fidan dikimi ve bakımı', 'Huzurevi ziyareti', 'Kütüphane düzenleme', 'Atık pil ve kâğıt toplama', 'Sokak hayvanları için mama ve su kabı', 'Okul öncesi sınıflarına kitap okuma', 'Çevre temizliği'], v: '', sor: true },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      { k: 'sure', l: 'Süre (saat, isteğe bağlı)', tip: 'sayi', v: '', sorma: true },
      { k: 'ogrenciler', l: 'Katılan öğrenciler (her satıra bir)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return ogrListesi(v); }, sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Öğrencinin Adı Soyadı', 'Çalışma', 'Tarih', 'Süre', 'İmza']];
      var o = satirlar(v.ogrenciler); if (!o.length) o = ['', '', '', '', '', '', '', ''];
      o.forEach(function (s, i) { rows.push([String(i + 1), s, s ? bos(v.calisma, '') : '', s ? tarih(v.tarih) : '', s && v.sure ? v.sure + ' saat' : '', '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı toplum hizmeti çalışmaları çizelgesi') },
        { t: 'tablo', bas: true, g: [7, 30, 28, 13, 10, 12], s: rows },
        { t: 'p', m: 'Not: Bu çizelge yardımcı kayıttır; çalışmalar e-Okul Sosyal Etkinlik Modülü’ne işlenir.' },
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
      { k: 'sinif', l: 'Katılacak sınıflar', tip: 'metin', sinifDugme: true, ipucu: 'Sınıfa dokun ya da her satıra bir sınıf yaz', v: sinifV, sor: true },
      { k: 'saat', l: 'Çıkış ve dönüş saati', tip: 'yazi', v: '09.00 - 15.00', sorma: true },
      { k: 'amac', l: 'Gezinin amacı ve ilgili öğrenme çıktıları', tip: 'metin', bagli: ['yer'], v: function (p, v) { return (v.yer ? v.yer + ' gezisi ile öğrencilerin' : 'Öğrencilerin') + ' derste öğrendiklerini yerinde gözlemlemesi, merak ve araştırma becerilerinin gelişmesi amaçlanmaktadır.'; }, sorma: true },
      { k: 'sayi', l: 'Öğrenci sayısı', tip: 'sayi', v: '', sorma: true },
      { k: 'ulasim', l: 'Ulaşım', tip: 'yazi', v: 'Okul servis aracı (gerekli belgeleri tam)', sorma: true },
      { k: 'sorumlu', l: 'Sorumlu öğretmenler (her satıra bir)', tip: 'metin', v: function (p) { return bos(p.ogretmen, ''); }, sorma: true },
      { k: 'guvenlik', l: 'Güvenlik önlemleri', tip: 'metin', v: 'Gezi öncesinde veli izin belgeleri alınır.\nÖğrenci listesi ve veli telefonları sorumlu öğretmenlerde bulunur.\nİlk yardım çantası yanında bulundurulur.\nÖğrenciler gruplara ayrılır, her grubun sorumlu öğretmeni vardır.\nGeziden önce öğrencilere uyacakları kurallar anlatılır.', sorma: true },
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
    id: 'koordinator-ziyaret', kat: 'Diğer Evraklar', ad: 'Koordinatör Öğretmen İşletme Ziyaret Raporu', kt: ['lise'], meslek: true,
    acik: 'İşletmelerde mesleki eğitim gören öğrencileri ziyaret eden koordinatör öğretmenin raporu: devam, iş güvenliği, eğitim planına uygunluk ve öneriler.',
    alanlar: [
      { k: 'isletme', l: 'İşletmenin adı', tip: 'yazi', v: '', sor: true, soru: 'Hangi işletmeyi ziyaret ettin?' },
      { k: 'tarih', l: 'Ziyaret tarihi', tip: 'tarih', v: bugun, sor: true },
      { k: 'alan', l: 'Alan / dal', tip: 'yazi', v: function (p) { return p.brans || ''; }, sor: true },
      { k: 'usta', l: 'Usta öğretici / eğitici personel', tip: 'yazi', v: '', sorma: true },
      { k: 'ogrenciler', l: 'İşletmedeki öğrenciler (her satıra bir)', tip: 'metin', v: '', sorma: true },
      { k: 'kontrol', l: 'Kontrol edilenler (başlık: konu, açıklama: durum)', tip: 'maddeler', baslikEtiketi: 'Konu', v: [
        { b: 'Öğrencilerin devam durumu', m: '' }, { b: 'İş sağlığı ve güvenliği önlemleri', m: '' },
        { b: 'Eğitimin çerçeve öğretim programına uygunluğu', m: '' }, { b: 'Öğrenci iş dosyası / beceri eğitimi defteri', m: '' },
        { b: 'Usta öğretici ile görüşme', m: '' }], sorma: true, ipucu: 'Durumu ziyarette gördüğüne göre yaz (ör. Uygun, Uygun değil, Yapıldı).' },
      { k: 'oneri', l: 'Tespit ve öneriler', tip: 'metin', v: '', sorma: true, ipucu: 'Ziyarette gördüklerini yaz.' }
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
    'Kasım': 'Sınıf risk haritalarının toplanması ve okul risk haritasının hazırlanması\nİhmal ve istismardan korunma bilgilendirmesi',
    'Aralık': 'Verimli ders çalışma ve zaman yönetimi\nBireysel görüşmeler\nAkran zorbalığını önleme çalışmaları',
    'Ocak': '1. dönem rehberlik faaliyet raporlarının toplanması\nYarıyıl tatili öncesi aile bilgilendirmesi',
    'Şubat': '2. dönem planlaması ve yürütme komisyonu toplantısı\nDevamsızlık takibi ve aile görüşmeleri',
    'Mart': 'Eğitsel ve mesleki rehberlik çalışmaları\nMeslek tanıtımları\nBağımlılıkla mücadele bilgilendirmesi',
    'Nisan': 'Tercih ve yönlendirme bilgilendirmesi\nVeli toplantısı',
    'Mayıs': 'Yıl sonu değerlendirme çalışmaları\nRehberlik ihtiyacı belirleme anketi (RİBA) uygulaması\nÖğrenci ve veli memnuniyet çalışmaları',
    'Haziran': 'Yıl sonu rehberlik faaliyet raporunun hazırlanması\nYaz tatili önerileri'
  };
  ekle({
    id: 'okul-rehberlik-programi', kat: 'Rehberlik Araçları', ad: 'Okul Rehberlik ve Psikolojik Danışma Programı', rehber: true,
    acik: 'Okul rehberlik hizmetlerinin aylara göre yıllık çalışma programı. Aylık çalışmaları okulunun ihtiyacına göre düzenle.',
    alanlar: [
      { k: 'komisyon', l: 'Yürütme komisyonu (her satıra "Ad Soyad - Görev")', tip: 'metin', v: function (p) { return (p.mudur || '') + ' - Okul Müdürü (Başkan)\n' + (p.mudurYrd || '') + ' - Müdür Yardımcısı\n' + (rehberMi(p) ? p.ogretmen || '' : '') + ' - Rehber Öğretmen\n - Sınıf Rehber Öğretmeni\n - Okul Aile Birliği Temsilcisi'; }, sor: true, soru: 'Yürütme komisyonunda kimler var? Bilmiyorsan boş geç.' },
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
    id: 'okul-risk-haritasi', kat: 'Rehberlik Araçları', ad: 'Okul Risk Haritası', rehber: true,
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
  // ---------------- 4. paket ek: birleştirilmiş sınıf, staj, deney, laboratuvar, destek odası, ezber, cami, aday kapağı ----------------
  var SINIF_NO = ['1. sınıf', '2. sınıf', '3. sınıf', '4. sınıf'];
  function haftaOf(ders, sinif, gunu) { return window.App && App.haftaSatiri ? App.haftaSatiri({ ders: ders, sinif: sinif, gunu: gunu }) : null; }
  function birlesikCikti(v, sn) {
    var r = haftaOf(v.ders, sn, v.gunu); if (!r) return '';
    return satirlar(r.icerik).filter(function (l) { return ciktiKodu(l); }).join('\n') || satirlar(r.icerik).slice(0, 3).join('\n');
  }
  // Profildeki sınıflardan iki farklı düzey (yoksa 1 ve 3)
  function birlesikSinif(p) {
    var g = []; Y.siniflar(p).forEach(function (x) { var m = String(x).match(/\d/); if (m && +m[0] >= 1 && +m[0] <= 4 && g.indexOf(+m[0]) < 0) g.push(+m[0]); });
    g.sort(); if (!g.length) g = [1, 3]; if (g.length === 1) g.push(g[0] === 4 ? 3 : g[0] + (g[0] <= 2 ? 2 : 1));
    return [g[0] + '. sınıf', g[1] + '. sınıf'];
  }
  function birlesikDers(p) {
    var ad = [p.brans].concat(p.dersler || []).filter(Boolean).map(function (d) { return window.App && App.dersEslestir ? App.dersEslestir(d) : d; });
    var plan = ad.filter(function (d) { return window.App && App.planAnahtar && App.planAnahtar(d, '1'); })[0];
    return plan || 'Türkçe';
  }
  ekle({
    id: 'birlesik-gunluk', kat: 'Planlar', ad: 'Birleştirilmiş Sınıf Günlük Planı', kt: ['ilkokul'], planli: true, planAlanlari: ['sinif2', 'gunu'],
    planlar: function (v) { return [[v.ders, v.sinif], [v.ders, v.sinif2]]; },
    acik: 'İki sınıfın aynı derste birlikte işlendiği birleştirilmiş sınıflar için günlük plan. Her sınıfın o haftaki öğrenme çıktıları MEB planından gelir; doğrudan ve bağımsız çalışma sırası hazırlanır.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: birlesikDers },
      { k: 'sinif', l: '1. grup (sınıf)', tip: 'secim', se: function () { return SINIF_NO; }, v: function (p) { return birlesikSinif(p)[0]; }, sor: true },
      { k: 'sinif2', l: '2. grup (sınıf)', tip: 'secim', bagli: ['sinif'], se: function (p, v) { return SINIF_NO.filter(function (x) { return !v || x !== v.sinif; }); }, v: function (p, v) { var b = birlesikSinif(p)[1]; return v && b === v.sinif ? SINIF_NO.filter(function (x) { return x !== v.sinif; })[0] : b; }, sor: true },
      { k: 'gunu', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      { k: 'sure', l: 'Süre', tip: 'yazi', v: '40 dk', sorma: true },
      { k: 'c1', l: '1. grubun öğrenme çıktıları (MEB planından)', tip: 'metin', bagli: ['ders', 'sinif', 'gunu', '_plan'], v: function (p, v) { return birlesikCikti(v, v.sinif); }, sorma: true },
      { k: 'c2', l: '2. grubun öğrenme çıktıları (MEB planından)', tip: 'metin', bagli: ['ders', 'sinif2', 'gunu', '_plan'], v: function (p, v) { return birlesikCikti(v, v.sinif2); }, sorma: true },
      { k: 'akis', l: 'Ders akışı (başlık: süre, açıklama: her satırda bir grubun çalışması)', tip: 'maddeler', baslikEtiketi: 'Süre', bagli: ['sinif', 'sinif2'], v: function (p, v) {
        var a = bos(v.sinif, '1. grup'), b = bos(v.sinif2, '2. grup');
        return [
          { b: '0-15 dk', m: a + ': Öğretmenle doğrudan öğretim (giriş, kavramların açıklanması)\n' + b + ': Bağımsız çalışma (önceki dersin pekiştirme etkinliği)' },
          { b: '15-30 dk', m: a + ': Bağımsız çalışma (çalışma kâğıdı / uygulama)\n' + b + ': Öğretmenle doğrudan öğretim' },
          { b: '30-40 dk', m: a + ' ve ' + b + ': Birlikte değerlendirme, kontrol ve ödevlendirme' }];
      }, sorma: true },
      { k: 'materyal', l: 'Araç-gereç', tip: 'metin', v: 'Ders kitapları, çalışma kâğıtları, etkileşimli tahta', sorma: true },
      { k: 'olcme', l: 'Ölçme ve değerlendirme', tip: 'metin', v: 'Gözlem, soru-cevap ve çalışma kâğıtlarının kontrolü', sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['Süre', 'Çalışmalar']];
      (v.akis || []).forEach(function (m) { rows.push([m.b || '', satirlar(m.m).join('\n')]); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'birleştirilmiş sınıf günlük planı') },
        bilgi([['Ders', bos(v.ders)], ['Gruplar', bos(v.sinif, '') + ' - ' + bos(v.sinif2, '')], ['Tarih', tarih(v.gunu)], ['Süre', bos(v.sure)]]),
        bilgi([[bos(v.sinif, '1. grup') + ' öğrenme çıktıları', bos(v.c1)], [bos(v.sinif2, '2. grup') + ' öğrenme çıktıları', bos(v.c2)]]),
        { t: 'bas2', m: 'DERS AKIŞI' }, { t: 'tablo', bas: true, g: [18, 82], s: rows },
        bilgi([['Araç-gereç', bos(v.materyal)], ['Ölçme ve değerlendirme', bos(v.olcme)]]),
        onayli(p, 'Sınıf Öğretmeni', v.gunu)
      ];
    }
  });

  var GUNLER5 = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
  ekle({
    id: 'staj-devam', kat: 'Diğer Evraklar', ad: 'İşletmede Mesleki Eğitim (Staj) Devam Çizelgesi', kt: ['lise'], meslek: true,
    acik: 'İşletmelerde mesleki eğitim gören öğrencilerin haftalık devam durumunu koordinatör öğretmen ve işletme yetkilisinin imzasıyla kaydetmek için.',
    alanlar: [
      { k: 'isletme', l: 'İşletmenin adı', tip: 'yazi', v: '', sor: true, soru: 'Hangi işletme?' },
      { k: 'hafta', l: 'Haftanın ilk günü', tip: 'tarih', v: bugun, sor: true, oneri: ['Bu hafta', 'Geçen hafta', 'Gelecek hafta'], soru: 'Hangi hafta?' },
      { k: 'gunler', l: 'İşletmeye gidilen günler', tip: 'secim', se: ['Pazartesi-Çarşamba (3 gün)', 'Pazartesi-Perşembe (4 gün)', 'Salı-Perşembe (3 gün)', 'Çarşamba-Cuma (3 gün)', 'Bütün hafta (5 gün)'], v: 'Pazartesi-Çarşamba (3 gün)', sor: true },
      { k: 'ogrenciler', l: 'Öğrenciler (her satıra "No Ad Soyad")', tip: 'metin', v: '', sorma: true }
    ],
    olustur: function (v, p) {
      var g = v.gunler || '', bas = GUNLER5.indexOf((g.match(/^(\S+)-/) || [])[1]), son = GUNLER5.indexOf((g.match(/-(\S+)/) || [])[1]);
      var gl = /Bütün/.test(g) || bas < 0 ? GUNLER5 : GUNLER5.slice(bas, son + 1);
      var d0 = new Date((v.hafta || bugun()) + 'T00:00:00'), iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
      var pzt = new Date(d0.getTime() - ((d0.getDay() + 6) % 7) * 86400000);
      var bas2 = gl.map(function (x) { return x + '\n' + tarih(iso(new Date(pzt.getTime() + GUNLER5.indexOf(x) * 86400000))); });
      var rows = [['S.No', 'Öğrenci'].concat(bas2).concat(['Açıklama'])];
      var o = satirlar(v.ogrenciler); if (!o.length) o = ['', '', '', '', '', ''];
      o.forEach(function (s, i) { rows.push([String(i + 1), s].concat(gl.map(function () { return ''; })).concat([''])); });
      var gw = [7, 33].concat(gl.map(function () { return Math.floor(45 / gl.length); })).concat([15]);
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'işletmede mesleki eğitim devam çizelgesi') },
        bilgi([['İşletme', bos(v.isletme)], ['Hafta', tarih(iso(pzt)) + ' haftası'], ['Koordinatör öğretmen', bos(p.ogretmen)]]),
        { t: 'tablo', bas: true, g: gw, s: rows },
        { t: 'p', m: 'Gelen öğrenci için “+”, gelmeyen için “-” yazılır; izinli ve raporlu öğrenciler açıklamada belirtilir.' },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Koordinatör Öğretmen' }, { ad: '', unvan: 'İşletme Yetkilisi / Usta Öğretici' }], kolon: 2 }
      ];
    }
  });

  ekle({
    id: 'deney-foyu', kat: 'Diğer Evraklar', ad: 'Deney Föyü', kt: ['ortaokul', 'lise', 'ozel'], brans: /fen|fizik|kimya|biyoloji|bilim|teknoloji ve tasarım|laboratuvar|sınıf/, planli: true,
    acik: 'Öğrencilere dağıtılan deney föyü: amaç, malzemeler, güvenlik uyarıları, işlem basamakları, gözlem tablosu ve sonuç soruları. İlgili öğrenme çıktısı MEB planından seçilir.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'gunu', l: 'Tarih', tip: 'tarih', v: bugun, sorma: true },
      { k: 'deney', l: 'Deneyin adı', tip: 'yazi', v: '', sor: true, soru: 'Deneyin adı ne?' },
      { k: 'cikti', l: 'İlgili öğrenme çıktısı (o haftanın MEB planından)', tip: 'metin', bagli: ['ders', 'sinif', 'gunu', '_plan'], v: function (p, v) { var r = haftaOf(v.ders, v.sinif, v.gunu); return r ? satirlar(r.icerik).filter(function (l) { return ciktiKodu(l); }).join('\n') : ''; }, sorma: true },
      { k: 'amac', l: 'Deneyin amacı', tip: 'metin', v: '', sorma: true },
      { k: 'malzeme', l: 'Araç-gereç ve malzemeler (her satıra bir)', tip: 'metin', v: '', sorma: true },
      { k: 'guvenlik', l: 'Güvenlik uyarıları', tip: 'metin', v: 'Deneyi öğretmenin gözetiminde yapınız.\nGerekli koruyucu ekipmanı (önlük, gözlük, eldiven) kullanınız.\nMalzemeleri tatmayınız, koklarken elinizle yelpaze yapınız.\nDeneyden sonra masanızı temizleyip ellerinizi yıkayınız.', sorma: true },
      { k: 'adimlar', l: 'İşlem basamakları (her satıra bir)', tip: 'metin', v: '', sorma: true },
      { k: 'sorular', l: 'Sonuç ve değerlendirme soruları (her satıra bir)', tip: 'metin', v: 'Deneyde ne gözlemlediniz?\nGözlemlerinizi nasıl açıklarsınız?\nDeneyin sonucu günlük hayatta nerede karşımıza çıkar?', sorma: true }
    ],
    olustur: function (v, p) {
      var sat = function (x, n) { var l = satirlar(x); while (l.length < n) l.push(NOKTA + NOKTA); return l; };
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.ders, '') + ' dersi deney föyü') },
        { t: 'tablo', g: [18, 42, 18, 22], s: [['Adı Soyadı', '', 'Sınıfı / No', bos(v.sinif, '')], ['Deneyin adı', bos(v.deney), 'Tarih', tarih(v.gunu)]] },
        bilgi([['Öğrenme çıktısı', bos(v.cikti)], ['Amaç', bos(v.amac)]]),
        { t: 'bas2', m: 'ARAÇ-GEREÇ VE MALZEMELER' }, { t: 'liste', m: sat(v.malzeme, 3), numara: false },
        { t: 'bas2', m: 'GÜVENLİK UYARILARI' }, { t: 'liste', m: satirlar(v.guvenlik), numara: false },
        { t: 'bas2', m: 'İŞLEM BASAMAKLARI' }, { t: 'liste', m: sat(v.adimlar, 4) },
        { t: 'bas2', m: 'GÖZLEM VE VERİLER' }, { t: 'tablo', bas: true, g: [10, 45, 45], s: [['No', 'Gözlem / ölçüm', 'Açıklama'], ['1', '', ''], ['2', '', ''], ['3', '', ''], ['4', '', '']] },
        { t: 'bas2', m: 'SONUÇ VE DEĞERLENDİRME' }
      ].concat(satirlar(v.sorular).reduce(function (o, q, i) { return o.concat([{ t: 'p', b: true, h: 'l', m: (i + 1) + '. ' + q }, { t: 'bosluk', n: 3 }]); }, []))
        .concat([imza(p)]);
    }
  });

  var LAB_KURAL = ['Laboratuvara öğretmen olmadan girilmez.', 'Laboratuvarda önlük giyilir; gerektiğinde koruyucu gözlük ve eldiven kullanılır.', 'Laboratuvarda yiyecek ve içecek tüketilmez.',
    'Kimyasal maddeler tadılmaz, doğrudan koklanmaz; etiketsiz madde kullanılmaz.', 'Deneyler öğretmenin anlattığı sırayla ve izin verilen miktarlarla yapılır.', 'Isıtılan tüp başkasına doğru tutulmaz.',
    'Kırılan cam malzeme ve her türlü kaza hemen öğretmene bildirilir.', 'Elektrikli araçlar ıslak elle kullanılmaz.', 'Atıklar lavaboya dökülmez, öğretmenin gösterdiği atık kabına konur.',
    'Deney bitince malzemeler temizlenip yerine konur, eller yıkanır.', 'Yangın tüpü, ilk yardım dolabı ve acil çıkışın yeri bilinir.'];
  ekle({
    id: 'lab-talimat', kat: 'Diğer Evraklar', ad: 'Laboratuvar Kullanım Talimatı', kt: ['ortaokul', 'lise', 'ozel'], brans: /fen|fizik|kimya|biyoloji|bilim|teknoloji ve tasarım|laboratuvar|sınıf|bilişim/,
    acik: 'Fen, kimya, fizik, biyoloji veya bilişim laboratuvarına asılan kullanım ve güvenlik talimatı.',
    alanlar: [
      { k: 'lab', l: 'Laboratuvar', tip: 'secim', serbest: true, se: ['Fen Bilimleri Laboratuvarı', 'Kimya Laboratuvarı', 'Fizik Laboratuvarı', 'Biyoloji Laboratuvarı', 'Bilişim Teknolojileri Sınıfı'], v: function (p) { return /bilişim/i.test(p.brans || '') ? 'Bilişim Teknolojileri Sınıfı' : /kimya/i.test(p.brans || '') ? 'Kimya Laboratuvarı' : /fizik/i.test(p.brans || '') ? 'Fizik Laboratuvarı' : /biyoloji/i.test(p.brans || '') ? 'Biyoloji Laboratuvarı' : 'Fen Bilimleri Laboratuvarı'; }, sor: true },
      { k: 'kurallar', l: 'Kurallar (her satıra bir)', tip: 'metin', bagli: ['lab'], v: function (p, v) {
        if (/bilişim/i.test(v.lab || '')) return ['Bilgisayarlar öğretmenin izniyle açılır ve kapatılır.', 'Sınıfta yiyecek ve içecek tüketilmez.', 'Kişisel bilgiler ve şifreler kimseyle paylaşılmaz.', 'İzin verilmeyen program kurulmaz, ayarlar değiştirilmez.', 'Arızalar hemen öğretmene bildirilir.', 'Kablolar ve prizlerle oynanmaz.', 'İnternette yalnızca derse ilişkin güvenli sitelere girilir.', 'Ders bitince bilgisayar kapatılır, masa ve sandalye düzenlenir.'].join('\n');
        if (/fizik/i.test(v.lab || '')) return ['Deneylere öğretmen gelmeden ve izin verilmeden başlanmaz.', 'Laboratuvarda yiyecek ve içecek tüketilmez.', 'Elektrik devreleri öğretmen kontrol etmeden güç kaynağına bağlanmaz.', 'Islak elle elektrikli araçlara dokunulmaz.', 'Ölçü aletleri uygun ölçme aralığında kullanılır.', 'Isıtıcılar ve sıcak cisimler korumasız elle tutulmaz; lazer ışığına doğrudan bakılmaz.', 'Ağır, hareketli ve gergin (yay, ip) düzeneklerden güvenli uzaklıkta durulur.', 'Arızalı ya da kırılan araçlar hemen öğretmene bildirilir.', 'Deney bitince güç kaynağı kapatılır, malzemeler yerine konur.', 'Yangın tüpü, ilk yardım dolabı ve acil çıkışın yeri bilinir.'].join('\n');
        if (/biyoloji/i.test(v.lab || '')) return ['Deneylere öğretmen gelmeden ve izin verilmeden başlanmaz.', 'Laboratuvarda yiyecek ve içecek tüketilmez.', 'Önlük ve eldiven giyilir, uzun saçlar toplanır.', 'Mikroskop iki elle taşınır, mercekler yalnızca mercek kâğıdıyla silinir.', 'Lam ve lameller dikkatle tutulur; kırılan cam elle toplanmaz.', 'Bisturi ve diğer kesici araçlar yalnızca öğretmen gözetiminde kullanılır.', 'Canlı örneklere özenle davranılır; kan ve vücut sıvılarıyla deney yapılmaz.', 'Biyolojik atıklar ayrılan kaba atılır.', 'Deney bitince tezgâh temizlenir, eller sabunla yıkanır.', 'Yangın tüpü, ilk yardım dolabı ve acil çıkışın yeri bilinir.'].join('\n');
        return LAB_KURAL.join('\n');
      }, sorma: true },
      { k: 'sorumlu', l: 'Laboratuvar sorumlusu', tip: 'yazi', v: function (p) { return p.ogretmen || ''; }, sorma: true }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.lab, 'laboratuvar') + ' kullanım talimatı') },
        { t: 'liste', m: satirlar(v.kurallar) },
        { t: 'imza', k: [{ ad: bos(v.sorumlu, ''), unvan: 'Laboratuvar Sorumlusu' }, { ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 2 }
      ];
    }
  });

  ekle({
    id: 'destek-odasi', kat: 'Planlar', ad: 'Destek Eğitim Odası Haftalık Çizelgesi', kt: ['ilkokul', 'ortaokul', 'lise', 'ozel', 'rehberlik'],
    acik: 'Destek eğitim odasından yararlanan öğrencilerin haftalık ders, gün, saat ve öğretmen dağılımı (Özel Eğitim Hizmetleri Yönetmeliği).',
    alanlar: [
      { k: 'donem', l: 'Dönem', tip: 'secim', se: ['1. dönem', '2. dönem'], v: function () { return bugun() < IKINCI_DONEM ? '1. dönem' : '2. dönem'; }, sor: true },
      { k: 'satirlar', l: 'Dersler (başlık: öğrenci ve sınıfı, açıklama: her satıra "Gün saat - Ders - Öğretmen")', tip: 'maddeler', baslikEtiketi: 'Öğrenci', v: function (p) { return [{ b: '', m: 'Pazartesi 6. ders - ' + bos(dersEs(p), 'Ders') + ' - ' + bos(p.ogretmen, '') }]; }, sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['Öğrenci / Sınıf', 'Gün ve Saat', 'Ders', 'Öğretmen']];
      (v.satirlar || []).forEach(function (m) {
        var l = satirlar(m.m); if (!l.length) l = [''];
        l.forEach(function (s, i) { var x = s.split(/\s+-\s+/); rows.push([i ? '' : (m.b || ''), x[0] || '', x[1] || '', x[2] || '']); });
      });
      for (var i = rows.length; i < 8; i++) rows.push(['', '', '', '']);
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.donem, '') + ' destek eğitim odası haftalık ders çizelgesi') },
        { t: 'tablo', bas: true, g: [28, 22, 25, 25], s: rows },
        { t: 'p', m: 'Destek eğitim odasında öğrenci başına haftalık ders saati, BEP geliştirme biriminin kararı ve Özel Eğitim Hizmetleri Yönetmeliği hükümlerine göre belirlenir.' },
        onayli(p, 'BEP Geliştirme Birimi adına', v.donem === '2. dönem' ? Y.donemIciTarih(Y.IKINCI_DONEM, '2027-06-25') : Y.donemIciTarih('2026-09-01', '2027-01-22'))
      ];
    }
  });

  function ezberListesi(v) {
    var out = [], gor = {};
    mebHaftalar({ ders: 'Kur’an-ı Kerim', sinif: v.sinif }).forEach(function (w) {
      satirlar(w.icerik).forEach(function (l) {
        if (!/ezber/i.test(l) || !ciktiKodu(l)) return;
        var t = l.replace(/^\S+\s+/, '').replace(/\s*(ezbere|ezberden)\s+okuyabilme.*$/i, '').replace(/([aeıioöuü])(nı|ni|nu|nü)$/, '$1').trim();
        if (t && !gor[t]) { gor[t] = 1; out.push(t); }
      });
    });
    return out;
  }
  ekle({
    id: 'ezber-takip', kat: 'Diğer Evraklar', ad: 'Kur’an-ı Kerim Ezber Takip Çizelgesi', kt: ['ortaokul', 'lise'], brans: /kur|din kültürü|meslek dersleri|arapça|siyer|peygamber/, bransIho: true, planli: true,
    planlar: function (v) { return [['Kur’an-ı Kerim', v.sinif]]; },
    acik: 'Kur’an-ı Kerim dersinde ezberlenecek sure ve duaların öğrenci bazında takibi. Liste MEB planındaki “ezbere okuyabilme” çıktılarından gelir.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'ezberler', l: 'Ezberlenecek sure ve dualar (her satıra bir)', tip: 'metin', bagli: ['sinif', '_plan'], v: function (p, v) { return ezberListesi(v).join('\n'); }, sorma: true },
      { k: 'ogrenciler', l: 'Öğrenciler (her satıra bir)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return ogrListesi(v); }, sorma: true }
    ],
    olustur: function (v, p) {
      var ez = satirlar(v.ezberler); if (!ez.length) ez = ['', '', '', ''];
      var o = satirlar(v.ogrenciler); if (!o.length) o = ['', '', '', '', '', '', '', ''];
      var rows = [['No', 'Öğrenci'].concat(ez)];
      o.forEach(function (s, i) { rows.push([String(i + 1), s].concat(ez.map(function () { return ''; }))); });
      var w = Math.max(6, Math.floor(62 / ez.length));
      return [
        { t: 'ayar', yatay: ez.length > 5 },
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı Kur’an-ı Kerim ezber takip çizelgesi') },
        { t: 'tablo', bas: true, g: [6, 32].concat(ez.map(function () { return w; })), s: rows },
        { t: 'p', m: 'Ezberini tamamlayan öğrenci için tarih yazılır.' },
        imza(p, 'Kur’an-ı Kerim Öğretmeni')
      ];
    }
  });

  ekle({
    id: 'cami-uygulama', kat: 'Diğer Evraklar', ad: 'Cami Uygulaması Takip Formu', iho: true,
    acik: 'İmam hatip okullarında öğrencilerin cami uygulamalarını (ezan, kamet, kıraat, hutbe dinleme vb.) görevli imzasıyla kaydetmek için.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV, sor: true },
      { k: 'cami', l: 'Cami', tip: 'yazi', v: '', sor: true, soru: 'Hangi camide?' },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun, sor: true },
      { k: 'uygulama', l: 'Uygulama', tip: 'secim', serbest: true, se: ['Ezan okuma', 'Kamet getirme', 'Kur’an-ı Kerim kıraati', 'Cemaatle namaz', 'Cuma hutbesi dinleme', 'Mukabele', 'Vaaz / sohbet dinleme'], v: 'Ezan okuma', sorma: true },
      { k: 'ogrenciler', l: 'Öğrenciler (her satıra bir)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return ogrListesi(v); }, sorma: true }
    ],
    olustur: function (v, p) {
      var rows = [['No', 'Öğrenci', 'Uygulama', 'Tarih', 'Değerlendirme', 'Görevli İmzası']];
      var o = satirlar(v.ogrenciler); if (!o.length) o = ['', '', '', '', '', ''];
      o.forEach(function (s, i) { rows.push([String(i + 1), s, s ? bos(v.uygulama, '') : '', s ? tarih(v.tarih) : '', '', '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı cami uygulaması takip formu') },
        bilgi([['Cami', bos(v.cami)], ['Tarih', tarih(v.tarih)]]),
        { t: 'tablo', bas: true, g: [6, 28, 20, 13, 15, 18], s: rows },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Sorumlu Öğretmen' }, { ad: '', unvan: 'Cami Görevlisi' }], kolon: 2 }
      ];
    }
  });

  ekle({
    id: 'aday-kapak', kat: 'Aday Öğretmenlik', ad: 'Aday Öğretmen Dosyası Kapağı',
    acik: 'Aday öğretmen performans dosyasının kapak sayfası ve içindekiler listesi.',
    alanlar: [
      { k: 'danisman', l: 'Danışman (rehber) öğretmen', tip: 'yazi', v: '', sor: true, soru: 'Danışman öğretmenin kim?' },
      { k: 'baslama', l: 'Göreve başlama tarihi', tip: 'tarih', v: '', sorma: true },
      { k: 'icerik', l: 'Dosya içeriği (her satıra bir)', tip: 'metin', v: 'Aday öğretmen bilgi formu\nYetiştirme programı yıllık planı\nDers gözlem formları\nOkul içi ve okul dışı etkinlik formları\nDanışman öğretmen değerlendirmeleri\nAday öğretmen performans değerlendirme formları', sorma: true }
    ],
    olustur: function (v, p) {
      return [
        { t: 'bosluk', n: 6 },
        { t: 'baslik', m: Y.ustBaslik(p, 'aday öğretmen dosyası') },
        { t: 'bosluk', n: 3 },
        bilgi([['Aday öğretmen', bos(p.ogretmen)], ['Branşı', bos(p.brans)], ['Okulu', bos(p.okul)], ['Danışman öğretmen', bos(v.danisman)], ['Göreve başlama tarihi', tarih(v.baslama)], ['Okul müdürü', bos(p.mudur)]]),
        { t: 'sayfa' },
        { t: 'baslik', m: 'İÇİNDEKİLER' },
        { t: 'liste', m: satirlar(v.icerik) }
      ];
    }
  });
})();
