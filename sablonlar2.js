/* Maarif evrakları, planlar, aday öğretmen, rehberlik araçları ve diğer şablonlar */
(function () {
  'use strict';
  var Y = Sablonlar.yardimci, bos = Y.bos, tarih = Y.tarih, bugun = Y.bugun, satirlar = Y.satirlar;
  var ekle = Sablonlar.ekle;
  var sinifV = function (p) { return p.rehberSinif || Y.siniflar(p)[0] || ''; };
  var dersV = function (p) { return p.brans || ''; };
  var ogretmenImza = function (p, unvan) { return { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: unvan || (bos(p.brans, '') + ' Öğretmeni') }], kolon: 1 }; };
  var bilgiTablosu = function (satir) { return { t: 'tablo', solBaslik: true, g: [35, 65], s: satir }; };
  var maddeTablosu = function (bas, list) {
    var rows = [bas];
    (list || []).forEach(function (m) { rows.push([m.b, satirlar(m.m).map(function (s) { return '- ' + s; }).join('\n')]); });
    return { t: 'tablo', bas: true, g: [22, 78], s: rows };
  };
  var AYLAR = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
  // MEB çerçeve planından haftalık satırlar (plan yüklüyse); yoksa boş dizi
  function mebHaftalar(v) {
    if (!window.App || !App.planSatirlari || !App.planAnahtar) return [];
    var key = App.planAnahtar(v.ders, v.sinif);
    if (!key || !window.MEB_PLAN || !window.MEB_PLAN[key]) return [];
    return App.planSatirlari({ ders: v.ders, sinif: v.sinif, kaynak: 'MEB çerçeve planı' }).filter(function (r) { return !r.tatil && r.meb; });
  }
  function tekil(list) { var o = []; list.forEach(function (x) { x = String(x || '').trim(); if (x && o.indexOf(x) < 0) o.push(x); }); return o; }
  // "D5. Duyarlılık D14.Saygı" gibi birleşik satırları kodlara ayırır, tekrarları atar, koda göre sıralar
  function kodluTopla(ws, k) {
    var harita = {}, serbest = [];
    ws.forEach(function (w) {
      String(w[k] || '').replace(/\n/g, ' ').split(/(?=\b(?:SDB|OB|D|E)\d+(?:\.\d+)?\.)/).forEach(function (par) {
        var t = par.replace(/\s+/g, ' ').trim(); if (!t) return;
        var m = t.match(/^((?:SDB|OB|D|E)\d+(?:\.\d+)?)\.\s*(.*)$/);
        if (m) { if (!harita[m[1]]) harita[m[1]] = m[1] + '. ' + m[2]; } else if (serbest.indexOf(t) < 0) serbest.push(t);
      });
    });
    var anahtar = function (c) { var m = c.match(/^([A-Z]+)(\d+)(?:\.(\d+))?/); return [m[1], +m[2], +(m[3] || 0)]; };
    return Object.keys(harita).sort(function (a, b) { var x = anahtar(a), y = anahtar(b); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1] || x[2] - y[2]; })
      .map(function (c) { return harita[c]; }).concat(serbest);
  }
  function satirTopla(ws, k) { var o = []; ws.forEach(function (w) { satirlar(w[k]).forEach(function (l) { o.push(l); }); }); return tekil(o); }
  function ciktiSatirlari(ws) {
    return tekil([].concat.apply([], ws.map(function (w) { return satirlar(window.App && App.ciktiKisa ? App.ciktiKisa(w.icerik) : w.icerik); })));
  }
  function sinifDuzeyleri(p) {
    var g = tekil(Y.siniflar(p).map(function (s) { var m = s.match(/\d+/); return m ? m[0] : ''; })).sort(function (a, b) { return a - b; });
    return g.length ? g.join(', ') + '. sınıflar' : '';
  }
  var PB = ['ders', 'sinif', '_plan'];
  var OTP_VARS = [
    { b: '1. okul temelli planlama haftası', m: 'Yerel ve kültürel unsurlarla ilişkilendirilmiş proje çalışması\nOkul dışı öğrenme ortamı ziyareti' },
    { b: '2. okul temelli planlama haftası', m: 'Öğrenme çıktılarının pekiştirilmesine yönelik etkinlikler\nÖğrenci ürünlerinin sergilenmesi' }];
  var AB = ['ay', 'ders', 'sinif', '_plan'];
  // Sınıf öğretmeninin "Sınıf" diye bir dersi yok: ilk gerçek dersi (Türkçe) gelir
  // Başlıktaki ders adı: okul öncesinde ders yoktur ("okul öncesi eğitim"), sınıf öğretmenliği ders adı değildir
  function dersBaslik(d) { d = String(d || '').trim(); return /^okul öncesi/i.test(d) ? 'okul öncesi eğitim' : /^sınıf( öğret)?/i.test(d) ? '' : d ? d + ' dersi' : ''; }
  function dersEs(p) { if (/^sınıf/i.test(String(p.brans || '').trim()) && Y.kademeKucuk(p)) return 'Türkçe'; return window.App && App.dersEslestir && p.brans ? (App.bransDersi ? App.bransDersi(p) : App.dersEslestir(p.brans)) : (p.brans || ''); }
  function ayHaftalari(v) { return mebHaftalar(v).filter(function (w) { return w.h.ay === v.ay; }); }
  // Aylık raporda "5A, 6A" gibi birden çok sınıf düzeyi: her düzeyin planı ayrı okunur
  function ayDuzeyleri(v) { return tekil(String(v.sinif || '').split(/[,;]+/).filter(function (x) { return !/yaş|anasınıf/i.test(x); }).map(function (x) { var m = x.match(/\d+/); return m ? m[0] : ''; }).filter(Boolean)).sort(function (a, b) { return a - b; }); }
  function ayGruplari(v) { var d = ayDuzeyleri(v); return (d.length ? d : ['']).map(function (g) { return { g: g, ws: ayHaftalari({ ders: v.ders, sinif: g ? g + '. sınıf' : v.sinif, ay: v.ay }) }; }).filter(function (x) { return x.ws.length; }); }
  function ayTumHaftalar(v) { return [].concat.apply([], ayGruplari(v).map(function (x) { return x.ws; })); }
  function ayGrupMetni(v, f) { var gr = ayGruplari(v); if (gr.length < 2) return gr.length ? f(gr[0].ws).join('\n') : ''; return gr.map(function (x) { return x.g + '. sınıf:\n' + f(x.ws).join('\n'); }).join('\n'); }

  // ================= MAARİF EVRAKLARI =================
  ekle({
    id: 'aylik-rapor', kat: 'Maarif Evrakları', ad: 'Aylık Maarif Raporu',
    acik: 'Ay, ders ve sınıfı seçince o ay işlenen tema, öğrenme çıktıları, beceriler ve değerler MEB çerçeve planından otomatik dolar.',
    planli: true, sinifSerbest: true,
    planlar: function (v) { var d = ayDuzeyleri(v); return d.length ? d.map(function (g) { return [v.ders, g + '. sınıf']; }) : [[v.ders, v.sinif]]; },
    alanlar: [
      { k: 'ay', l: 'Ay', tip: 'secim', se: AYLAR, v: function () { var m = new Date().getMonth(); return AYLAR[(m + 4) % 12] || 'Eylül'; } },
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'sinif', l: 'Sınıf / şubeler', tip: 'yazi', coklu: true, v: function (p) { return p.siniflar || ''; } },
      { k: 'tarih', l: 'Rapor tarihi', tip: 'tarih', bagli: ['ay'], v: function (p, v) { return Y.ayRaporTarihi(v.ay); } },
      { k: 'tema', l: 'İşlenen tema / ünite', tip: 'metin', bagli: AB, v: function (p, v) { return ayGrupMetni(v, function (w) { return satirTopla(w, 'tema'); }); } },
      { k: 'ciktilar', l: 'Ele alınan öğrenme çıktıları', tip: 'metin', bagli: AB, v: function (p, v) { return ayGrupMetni(v, ciktiSatirlari); } },
      { k: 'beceriler', l: 'Kazandırılan beceriler (alan becerileri, kavramsal beceriler)', tip: 'metin', bagli: AB, v: function (p, v) { return ayTumHaftalar(v).length ? alanBecerisi(v.ders) + '\n' + kavramsal(v.ders) : ''; } },
      { k: 'egilimler', l: 'Eğilimler ve sosyal-duygusal öğrenme becerileri', tip: 'metin', bagli: AB, v: function (p, v) { var w = ayTumHaftalar(v); return w.length ? ['E1.1. Merak', 'E1.3. Azim ve Kararlılık'].concat(kodluTopla(w, 'sdb')).join('\n') : ''; } },
      { k: 'degerler', l: 'Değerler ve okuryazarlık becerileri', tip: 'metin', bagli: AB, v: function (p, v) { var w = ayTumHaftalar(v); return kodluTopla(w, 'deger').concat(kodluTopla(w, 'okur')).join('\n'); } },
      { k: 'farklilastirma', l: 'Farklılaştırma çalışmaları (zenginleştirme / destekleme)', tip: 'metin', v: 'Öğrenme çıktılarına ulaşan öğrencilere zenginleştirme, ulaşmakta zorlanan öğrencilere destekleme etkinlikleri uygulandı.' },
      { k: 'olcme', l: 'Ölçme ve değerlendirme çalışmaları', tip: 'metin', v: 'Süreç değerlendirme kapsamında gözlem, kontrol listesi ve dereceli puanlama anahtarları kullanıldı.' },
      { k: 'sorunlar', l: 'Karşılaşılan sorunlar ve çözüm önerileri', tip: 'metin', v: '', ipucu: 'Bu ay karşılaştığın sorunları ve çözüm önerilerini yaz.' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, dersBaslik(v.ders) + ' ' + bos(v.ay, '') + ' ayı maarif modeli uygulama raporu') },
        bilgiTablosu([['Ders', bos(v.ders)], ['Sınıf / şubeler', bos(v.sinif)], ['Ay', bos(v.ay)], ['Öğretmen', bos(p.ogretmen)]]),
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [
          ['Tema / ünite', bos(v.tema)], ['Öğrenme çıktıları', bos(v.ciktilar)], ['Beceriler', bos(v.beceriler)],
          ['Eğilimler ve SDÖ becerileri', bos(v.egilimler)], ['Değerler ve okuryazarlık', bos(v.degerler)],
          ['Farklılaştırma', bos(v.farklilastirma)], ['Ölçme ve değerlendirme', bos(v.olcme)], ['Sorunlar ve öneriler', bos(v.sorunlar)]
        ] },
        ogretmenImza(p), Y.onay(p, v.tarih)
      ];
    }
  });

  ekle({
    id: 'okul-temelli', kat: 'Maarif Evrakları', ad: 'Okul Temelli Planlama', planli: true, sinifDuzey: true,
    acik: 'Çerçeve yıllık planda okula bırakılan haftalarda yapılacak çalışmaların planı (okul, çevre ve öğrenci ihtiyaçlarına göre).',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'sinif', l: 'Sınıf düzeyi', tip: 'yazi', v: function (p) { return Y.siniflar(p)[0] || ''; } },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun },
      { k: 'haftalar', l: 'Haftalar ve çalışmalar (başlık: hafta/tarih, açıklama: çalışmalar)', tip: 'maddeler', baslikEtiketi: 'Hafta / tarih', bagli: PB, v: function (p, v) {
        var ws = mebHaftalar(v).filter(function (w) { return w.otp; });
        if (ws.length) return ws.map(function (w) { return { b: tarih(w.h.bas).slice(0, 5) + ' - ' + tarih(w.h.bit).slice(0, 5) + ' haftası', m: 'Yerel ve kültürel unsurlarla ilişkilendirilmiş proje / araştırma çalışması\nÖğrenme çıktılarının pekiştirilmesine yönelik etkinlikler\nÖğrenci ürünlerinin sergilenmesi' }; });
        return OTP_VARS;
      }, _x: [
        { b: '1. okul temelli planlama haftası', m: 'Yerel ve kültürel unsurlarla ilişkilendirilmiş proje çalışması\nOkul dışı öğrenme ortamı ziyareti' },
        { b: '2. okul temelli planlama haftası', m: 'Öğrenme çıktılarının pekiştirilmesine yönelik etkinlikler\nÖğrenci ürünlerinin sergilenmesi' }
      ] },
      { k: 'gerekce', l: 'Planlamanın gerekçesi (okulun ve öğrencilerin ihtiyaçları)', tip: 'metin', v: 'Okulun bulunduğu çevrenin özellikleri ve öğrencilerin ilgi, ihtiyaç ve hazırbulunuşlukları dikkate alınmıştır.' },
      { k: 'zumre', l: 'Zümre öğretmenleri (her satıra "Ad Soyad - Görev")', tip: 'metin', v: function (p) { return Y.zumreListesi(p); } }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, dersBaslik(v.ders) + ' ' + bos(v.sinif, '') + ' okul temelli planlama') },
        { t: 'p', m: bos(v.gerekce), ind: true },
        maddeTablosu(['Hafta', 'Planlanan Çalışmalar'], v.haftalar),
        { t: 'imza', k: Y.kisiler(v.zumre), kolon: 3 }, Y.onay(p, v.tarih)
      ];
    }
  });

  ekle({
    id: 'sosyal-etkinlik', kat: 'Maarif Evrakları', ad: 'Sosyal Etkinlik Planı / Raporu',
    acik: 'Sosyal etkinlikler kapsamında yapılacak veya yapılan etkinliğin planı ve sonuç raporu.',
    uyari: function (v) { return /rapor/i.test(v.tur || '') && v.gunu && v.gunu > bugun() ? 'Etkinlik henüz yapılmadı (' + tarih(v.gunu) + '). Sonuç raporu etkinlikten sonra hazırlanır.' : null; },
    alanlar: [
      { k: 'tur', l: 'Belge türü', tip: 'secim', se: ['Etkinlik planı', 'Etkinlik sonuç raporu'], v: 'Etkinlik planı' },
      { k: 'etkinlik', l: 'Etkinliğin adı', tip: 'yazi', v: '' },
      { k: 'alan', l: 'Etkinlik alanı', tip: 'secim', serbest: true, se: ['Bilim, kültür ve sanat', 'Spor', 'Toplum hizmeti', 'Gezi', 'Belirli gün ve hafta', 'Yarışma', 'Sergi', 'Tiyatro / gösteri'], v: 'Bilim, kültür ve sanat' },
      { k: 'gunu', l: 'Etkinlik tarihi', tip: 'tarih', v: bugun },
      { k: 'yer', l: 'Yeri', tip: 'yazi', v: '' },
      { k: 'katilimci', l: 'Katılacak sınıflar / öğrenci sayısı', tip: 'metin', sinifDugme: true, kisiSay: true, ipucu: 'Sınıfa dokun ya da her satıra bir sınıf yaz, ör. 5A 25 kişi', v: '' },
      { k: 'sorumlu', l: 'Sorumlu öğretmenler', tip: 'metin', v: function (p) { return bos(p.ogretmen, 'Ad Soyad') + ' - ' + bos(p.brans, '') + ' Öğretmeni'; } },
      { k: 'amac', l: 'Amaç ve hedeflenen beceriler / değerler', tip: 'metin', bagli: ['alan', 'etkinlik'], v: function (p, v) {
        var a = { 'Spor': 'sağlıklı yaşam bilinci, takım ruhu ve fair play anlayışı', 'Toplum hizmeti': 'yardımseverlik, sorumluluk ve toplumsal duyarlılık', 'Gezi': 'okul dışı öğrenme ortamlarında gözlem ve kültürel farkındalık', 'Belirli gün ve hafta': 'millî ve manevi değerlere bağlılık, vatanseverlik', 'Yarışma': 'özgüven, azim ve kararlılık', 'Sergi': 'estetik duyarlılık ve üretkenlik', 'Tiyatro / gösteri': 'iletişim, kendini ifade etme ve iş birliği' }[v.alan] || 'merak, yaratıcılık ve iş birliği';
        return (v.etkinlik ? v.etkinlik + ' etkinliği ile öğrencilerin ' : 'Etkinlik ile öğrencilerin ') + a + ' becerilerini geliştirmeleri amaçlanmaktadır.\nHedeflenen değerler: Sorumluluk, saygı, dayanışma\nSosyal-duygusal beceriler: İletişim, iş birliği';
      } },
      { k: 'akis', l: 'Etkinliğin akışı / yapılanlar', tip: 'metin', v: '1. Etkinlik hazırlık toplantısı ve görev dağılımı\n2. Gerekli izin ve araç-gereçlerin temin edilmesi\n3. Etkinliğin uygulanması\n4. Fotoğraf ve öğrenci ürünleriyle belgelendirme\n5. Etkinliğin değerlendirilmesi' },
      { k: 'sonuc', l: 'Sonuç ve değerlendirme (rapor için)', tip: 'metin', v: 'Etkinlik planlandığı şekilde gerçekleştirilmiş, öğrencilerin istekli katılımıyla hedeflenen amaçlara ulaşılmıştır.' },
      { k: 'tarih', l: 'Belge tarihi', tip: 'tarih', bagli: ['tur', 'gunu'], v: function (p, v) { var b = bugun(); return /rapor/i.test(v.tur || '') && v.gunu && v.gunu > b ? v.gunu : b; } }
    ],
    olustur: function (v, p) {
      var r = v.tur === 'Etkinlik sonuç raporu';
      var bl = [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.etkinlik, 'sosyal etkinlik') + (r ? ' sonuç raporu' : ' planı')) },
        bilgiTablosu([['Etkinlik', bos(v.etkinlik)], ['Alanı', bos(v.alan)], ['Tarihi', tarih(v.gunu)], ['Yeri', bos(v.yer)], ['Katılımcılar', bos(v.katilimci)]]),
        { t: 'bas2', m: 'AMAÇ' }, { t: 'p', m: bos(v.amac) },
        { t: 'bas2', m: r ? 'YAPILAN ÇALIŞMALAR' : 'ETKİNLİĞİN AKIŞI' }, { t: 'p', m: bos(v.akis) }
      ];
      if (r) bl.push({ t: 'bas2', m: 'SONUÇ VE DEĞERLENDİRME' }, { t: 'p', m: bos(v.sonuc) });
      bl.push({ t: 'imza', k: Y.kisiler(v.sorumlu), kolon: 3 }, Y.onay(p, v.tarih));
      return bl;
    }
  });

  // ================= PLANLAR =================
  // Günlük plan: ders + sınıf + tarihe göre MEB çerçeve planından otomatik doldurma
  var GB = ['ders', 'sinif', 'gunu', '_plan'];
  function H(v) { return window.App && App.haftaSatiri ? App.haftaSatiri(v) : null; }
  function hs(v, k) { var r = H(v); return r ? (r[k] || '') : ''; }
  function konuKisa(v) { return String(hs(v, 'konu') || '').split('\n').map(function (x) { return x.replace(/[,;\s]+$/, ''); }).filter(Boolean).join(', ') || String(hs(v, 'tema') || '').split('\n')[0]; }
  var ALAN_BEC = [
    [/matematik/i, 'Matematiksel muhakeme\nMatematiksel problem çözme\nMatematiksel temsil\nVeri ile çalışma ve veriye dayalı karar verme\nMatematiksel araç ve teknoloji ile çalışma'],
    [/fen|fizik|kimya|biyoloji/i, 'Bilimsel gözlem\nSınıflandırma\nTahmin\nDeney yapma\nBilimsel çıkarım\nBilimsel model oluşturma'],
    [/türk|edebiyat/i, 'Dinleme / izleme\nKonuşma\nOkuma\nYazma'],
    [/ingilizce|almanca|arapça|fransızca/i, 'Dinleme\nOkuma\nSözlü iletişim\nYazma'],
    [/sosyal|tarih|inkılap|hayat bilgisi/i, 'Zamanı algılama ve kronolojik düşünme\nKanıta dayalı sorgulama ve araştırma\nDeğişim ve sürekliliği algılama\nSosyal katılım\nMekânsal düşünme'],
    [/coğrafya/i, 'Coğrafi gözlem\nCoğrafi sorgulama\nHarita okuryazarlığı\nMekânsal düşünme\nArazi çalışması'],
    [/beden|spor|oyun/i, 'Hareket yetkinliği\nAktif ve sağlıklı yaşam\nOyun ve sporda iş birliği'],
    [/müzik/i, 'Müziksel dinleme\nMüziksel söyleme ve çalma\nMüziksel yaratıcılık\nMüzik kültürü'],
    [/görsel|sanat/i, 'Sanatsal gözlem\nSanatsal üretim\nSanat eleştirisi ve estetik\nKültürel miras'],
    [/bilişim|teknoloji|tasarım|yazılım/i, 'Bilgi işlemsel düşünme\nAlgoritma tasarlama\nTasarım odaklı düşünme\nDijital ürün geliştirme'],
    [/felsefe|sosyoloji|psikoloji(?!k)|mantık/i, 'Felsefi sorgulama\nKavramsal analiz\nArgüman oluşturma ve değerlendirme'],
    [/din|ahlak|kur/i, 'Dinî ve ahlaki sorgulama\nDeğerlendirme\nDinî kavramları yorumlama']
  ];
  function alanBecerisi(d) { for (var i = 0; i < ALAN_BEC.length; i++) if (ALAN_BEC[i][0].test(d || '')) return ALAN_BEC[i][1]; return 'Sorgulama\nProblem çözme\nİletişim'; }
  function kavramsal(d) {
    if (/matematik/i.test(d || '')) return 'Çözümleme\nGenelleme\nSorgulama\nGerekçelendirme';
    if (/türk|edebiyat|ingilizce|almanca|arapça/i.test(d || '')) return 'Bilgi toplama\nÖzetleme\nYorumlama\nÇıkarım yapma';
    return 'Bilgi toplama\nKarşılaştırma\nSınıflandırma\nÇıkarım yapma\nYorumlama';
  }

  var TUM_CIKTI = 'Haftanın bütün çıktıları';
  // Öğrenme çıktısı kodu: "BTY.5.2.6 …", "ENG.9.2.L1." (tek başına), "SB.5.2.3.Yaşadığı" (boşluksuz), "MÜZ. 5.1.6." (boşluklu), "9.2.2. …" (yalnız sayı)
  function ciktiKodu(l) {
    var s = String(l || '').trim().replace(/^["“”']+/, '');
    // Lise edebiyatında "A.2. 1." gibi harf + iki numara: alt numara da koda girer (A.2.1)
    var e = s.match(/^([A-ZÇĞİÖŞÜ]\.\s?\d+\.\s?\d+)\.(?:\s|$)/); if (e) return e[1].replace(/\s+/g, '');
    var m = s.match(/^([A-ZÇĞİÖŞÜ][A-Za-zÇĞİÖŞÜçğıöşü]{0,5}\d*(?:\.\s?|\s)(?:[\dA-Z]+\.)*[A-Z]{0,2}\d+)(?:\.{0,2}(?:\s|$)|\.(?=[A-ZÇĞİÖŞÜ])|\.?(?=[a-zçğ]\)))/) ||
      s.match(/^(\d{1,2}\.(?:[A-Z]\.)?\d+(?:\.\d+){0,2})(?:\.{0,2}(?:\s|$)|\.(?=[A-ZÇĞİÖŞÜ]))/);
    return m ? m[1].replace(/\s+/g, '') : '';
  }
  window.ciktiKoduBul = ciktiKodu;
  // O haftanın ana öğrenme çıktıları (kod ve ad)
  function haftaCiktilari(v) {
    var r = H(v); if (!r) return [];
    var g = {};
    return String(r.icerik || '').split('\n').map(function (l) { return l.trim(); }).filter(function (l) { var k = ciktiKodu(l); if (!k || g[k]) return false; g[k] = 1; return true; })
      .map(function (l) { return l.length > 110 ? l.slice(0, 107) + '…' : l; });
  }
  // Günlük planın öğrenme çıktısı metni: seçilen çıktı ve onun süreç bileşenleri
  function ciktiMetni(r, v) {
    var metin = r.icerik;
    var cl = String(r.icerik || '').split('\n').map(function (l) { return l.trim(); }).filter(function (l, i, a) { return ciktiKodu(l) && a.map(ciktiKodu).indexOf(ciktiKodu(l)) === i; });
    var sKod = String(r.surec || '').split('\n').some(function (l) { return ciktiKodu(l.trim()); });
    var sec0 = v.secCikti && v.secCikti !== TUM_CIKTI ? ciktiKodu(v.secCikti) : '';
    // Süreç bileşenleri kodsuzsa (yalnız "a) b) c)"): her "a)" yeni çıktının grubu sayılır; çıktı satırı her zaman başa yazılır
    if (r.surec && !sKod && cl.length) {
      var gr = [];
      String(r.surec).split('\n').forEach(function (l) { l = l.trim(); if (!l) return; if (/^a\)/.test(l) || !gr.length) gr.push([]); gr[gr.length - 1].push(l); });
      var eslesir = gr.length === cl.length;
      var out2 = [];
      cl.forEach(function (c, i) {
        if (sec0 && ciktiKodu(c) !== sec0) return;
        out2.push(c);
        if (eslesir) out2 = out2.concat(gr[i]);
      });
      if (!out2.length) out2 = cl.slice();
      // Bileşenler çıktılarla eşleştirilemiyorsa yanlış çıktının altına yazılmaz, ayrı başlıkla verilir
      // Tek çıktı seçiliyse yalnız çıktı satırı kalır; bütün çıktılar isteniyorsa bileşenler ayrı başlıkla verilir
      if (!eslesir && !sec0) out2 = out2.concat(['Haftanın süreç bileşenleri:'], [].concat.apply([], gr));
      return out2.join('\n');
    }
    if (r.surec) {
      var tam = {};
      String(r.icerik || '').split('\n').forEach(function (l) { var k = ciktiKodu(l); if (k && !tam[k]) tam[k] = l.trim(); });
      // Tek başına kod satırı tam çıktı satırıyla değişir; art arda aynı satır bir kez yazılır
      metin = r.surec.split('\n').map(function (l) { var t = l.trim(), k = ciktiKodu(t); return k && t.replace(/^["“”']+|["“”']+$/g, '').replace(/\.$/, '').replace(/\s+/g, '') === k && tam[k] ? tam[k] : l; })
        .filter(function (l, i, a) { return !i || l.trim() !== a[i - 1].trim(); }).join('\n');
    }
    // Tek çıktı seçildiyse yalnızca o çıktı ve süreç bileşenleri gelir
    var sec = v.secCikti && v.secCikti !== TUM_CIKTI ? ciktiKodu(v.secCikti) : '';
    if (!sec) return metin;
    var out = [], al = false, gruplu = false;
    String(metin || '').split('\n').forEach(function (l) { var k = ciktiKodu(l); if (k) { gruplu = true; al = k === sec; } if (al) out.push(l); });
    return gruplu && out.length ? out.join('\n') : metin;
  }
  ekle({
    id: 'gunluk-plan', kat: 'Planlar', ad: 'Günlük Plan (Maarif Modeli)',
    acik: 'Ders, sınıf ve tarihi seçince o haftanın tema, konu, öğrenme çıktıları, değerler ve ölçme bilgileri MEB çerçeve planından otomatik dolar. Diğer bölümler için hazır öneri metni gelir; istediğin gibi düzenleyebilirsin.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: function (p) { if (/^sınıf/i.test(String(p.brans || '').trim()) && Y.kademeKucuk(p)) return 'Türkçe'; return window.App && App.dersEslestir && p.brans ? (App.bransDersi ? App.bransDersi(p) : App.dersEslestir(p.brans)) : (p.brans || ''); } },
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV },
      { k: 'gunu', l: 'Tarih', tip: 'tarih', v: bugun },
      { k: 'sure', l: 'Süre', tip: 'yazi', v: '40 dk' },
      { k: 'tema', l: 'Tema / ünite', tip: 'metin', bagli: GB, v: function (p, v) { return hs(v, 'tema'); } },
      { k: 'konu', l: 'Konu / içerik çerçevesi', tip: 'metin', bagli: GB, v: function (p, v) { return hs(v, 'konu') || String(hs(v, 'tema') || '').split('\n')[0]; } },
      { k: 'secCikti', l: 'Bu derste işlenecek öğrenme çıktısı', tip: 'secim', bagli: GB, se: function (p, v) { var c = haftaCiktilari(v); return c.length > 1 ? c.concat([TUM_CIKTI]) : c.length ? c : [TUM_CIKTI]; },
        goster: function (v) { return haftaCiktilari(v).length > 1; }, v: function (p, v) { return haftaCiktilari(v)[0] || TUM_CIKTI; } },
      { k: 'cikti', l: 'Öğrenme çıktıları ve süreç bileşenleri', tip: 'metin', bagli: GB.concat(['secCikti']), v: function (p, v) {
        var r = H(v); if (!r) return '';
        // Kod hiç tanınmazsa satır boş kalmasın: içeriğin ilk satırı başa yazılır
        var ilk = String(r.icerik || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean)[0] || '';
        var sonuc = ciktiMetni(r, v);
        if (ilk && !String(sonuc).split('\n').some(function (l) { return ciktiKodu(l); }) && String(sonuc).indexOf(ilk) < 0) sonuc = ilk + (sonuc ? '\n' + sonuc : '');
        return sonuc;
      } },
      { k: 'alanBec', l: 'Alan becerileri', tip: 'metin', bagli: GB, v: function (p, v) { return alanBecerisi(v.ders); } },
      { k: 'kavBec', l: 'Kavramsal beceriler', tip: 'metin', bagli: GB, v: function (p, v) { return kavramsal(v.ders); } },
      { k: 'egilim', l: 'Eğilimler', tip: 'metin', bagli: GB, v: function () { return 'E1.1. Merak\nE1.3. Azim ve Kararlılık\nE3.2. Odaklanma'; } },
      { k: 'sdo', l: 'Sosyal-duygusal öğrenme becerileri', tip: 'metin', bagli: GB, v: function (p, v) { var r = H(v); return r ? kodluTopla([r], 'sdb').join('\n') : 'SDB1.2. Kendini Düzenleme (Öz Düzenleme)\nSDB2.1. İletişim\nSDB2.2. İş Birliği'; } },
      { k: 'deger', l: 'Değerler', tip: 'metin', bagli: GB, v: function (p, v) { var r = H(v); return r ? kodluTopla([r], 'deger').join('\n') : 'D3. Çalışkanlık\nD14. Saygı\nD16. Sorumluluk'; } },
      { k: 'okur', l: 'Okuryazarlık becerileri', tip: 'metin', bagli: GB, v: function (p, v) { var r = H(v); return r ? kodluTopla([r], 'okur').join('\n') : 'OB1. Bilgi Okuryazarlığı'; } },
      { k: 'materyal', l: 'Araç-gereç ve öğrenme kaynakları', tip: 'metin', bagli: GB, v: function (p, v) {
        return bos(v.ders, 'Ders') + ' ders kitabı\nEtkileşimli tahta ve EBA / OGM Materyal içerikleri\nÇalışma kâğıdı' + (hs(v, 'konu') ? ' (' + konuKisa(v) + ')' : '');
      } },
      { k: 'hazirlik', l: 'Ön hazırlık', tip: 'metin', bagli: GB, v: function (p, v) {
        var k = konuKisa(v);
        return k ? 'Öğrencilerden “' + k + '” konusuyla ilgili günlük hayattan bir örnek düşünmeleri ve önceki derste öğrendiklerini hatırlamaları istenir.' : '';
      } },
      { k: 'uygulama', l: 'Öğrenme-öğretme uygulamaları', tip: 'maddeler', baslikEtiketi: 'Aşama', bagli: GB, v: function (p, v) {
        var k = konuKisa(v) || 'konu';
        var c = String(hs(v, 'icerik') || '').split('\n')[0].replace(/^[A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*[A-Z]{0,2}\d+\.?\s*/, '');
        return [
          { b: 'Giriş', m: 'Dikkat çekmek için “' + k + '” ile ilgili günlük hayattan bir durum / soru sunulur. Öğrencilerin ön bilgileri soru-cevapla harekete geçirilir ve dersin öğrenme çıktısı paylaşılır.' },
          { b: 'Keşfetme', m: 'Öğrenciler küçük gruplarda ' + k + ' üzerine verilen etkinlik / çalışma kâğıdı ile çalışır; gözlem yapar, örnekleri karşılaştırır ve buldukları sonuçları tartışır.' },
          { b: 'Uygulama', m: 'Öğrenciler öğrendiklerini yeni örnekler ve problem durumları üzerinde uygular' + (c ? ' (' + c + ')' : '') + '. Öğretmen gruplar arasında dolaşarak rehberlik eder ve geri bildirim verir.' },
          { b: 'Değerlendirme ve kapanış', m: 'Çıkış kartı / kısa sorularla öğrenme çıktısına ulaşma düzeyi kontrol edilir; ders birlikte özetlenir ve bir sonraki derse köprü kurulur.' }
        ];
      } },
      { k: 'farkZen', l: 'Farklılaştırma: zenginleştirme', tip: 'metin', bagli: GB, v: function (p, v) {
        var k = konuKisa(v); return k ? 'Öğrenme çıktısına ulaşan öğrencilerden ' + k + ' ile ilgili kendi problem / örnek durumlarını oluşturup sınıfa sunmaları veya konuyu farklı bir disiplinle ilişkilendiren kısa bir araştırma yapmaları istenir.' : '';
      } },
      { k: 'farkDes', l: 'Farklılaştırma: destekleme', tip: 'metin', bagli: GB, v: function (p, v) {
        var k = konuKisa(v); return k ? 'Desteğe ihtiyaç duyan öğrencilerle ' + k + ' konusu somut materyal ve basamaklandırılmış örneklerle tekrar edilir; akran eşleştirmesiyle birlikte çalışmaları sağlanır.' : '';
      } },
      { k: 'olcme', l: 'Ölçme ve değerlendirme', tip: 'metin', bagli: GB, v: function (p, v) { return hs(v, 'olcme') || 'Gözlem formu\nÇıkış kartı\nSoru-cevap'; } },
      { k: 'yansitma', l: 'Öğretmen yansıtmaları (ders sonrası)', tip: 'metin', v: 'Öğrenme çıktısına ulaşma düzeyi: \nPlanlandığı gibi gitmeyen / değiştirilmesi gereken kısımlar: \nBir sonraki derste dikkat edilecekler: ' }
    ],
    planli: true,
    olustur: function (v, p) {
      var rows = [['Aşama', 'Öğrenme-Öğretme Uygulamaları']];
      (v.uygulama || []).forEach(function (m) { rows.push([m.b, m.m || '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, dersBaslik(v.ders) + ' günlük planı') },
        bilgiTablosu([['Ders / sınıf', bos(v.ders) + ' / ' + bos(v.sinif)], ['Tarih / süre', tarih(v.gunu) + ' / ' + bos(v.sure)], ['Tema / ünite', bos(v.tema)], ['Konu', bos(v.konu)]]),
        bilgiTablosu([['Öğrenme çıktıları ve süreç bileşenleri', bos(v.cikti)], ['Alan becerileri', bos(v.alanBec)], ['Kavramsal beceriler', bos(v.kavBec)],
          ['Eğilimler', bos(v.egilim)], ['Sosyal-duygusal öğrenme becerileri', bos(v.sdo)], ['Değerler', bos(v.deger)], ['Okuryazarlık becerileri', bos(v.okur)],
          ['Araç-gereç ve kaynaklar', bos(v.materyal)], ['Ön hazırlık', bos(v.hazirlik)]]),
        { t: 'tablo', bas: true, g: [22, 78], s: rows },
        bilgiTablosu([['Farklılaştırma: zenginleştirme', bos(v.farkZen)], ['Farklılaştırma: destekleme', bos(v.farkDes)], ['Ölçme ve değerlendirme', bos(v.olcme)], ['Öğretmen yansıtmaları', bos(v.yansitma)]]),
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: bos(p.brans, '') + ' Öğretmeni' }, { ad: bos(p.mudur, ''), unvan: 'Okul Müdürü' }], kolon: 2 }
      ];
    }
  });

  // MEB Destekleme ve Yetiştirme Kursları: kurs açılabilen dersler (kademeye göre)
  var DYK_ORTA = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi'];
  var DYK_IHO = ['Arapça', 'Kur’an-ı Kerim'];
  var DYK_LISE = ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Coğrafya', 'Felsefe', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Almanca'];
  // DYK haftasında kursun yapıldığı günler ("Cumartesi 09:00" → o haftanın cumartesi tarihi)
  // Haftanın seçilen kurs günleri; başlangıçtan önceki, bitişten sonraki ve resmî tatile düşen günler çıkmaz
  function kursGunleri(gunSaat, pzt, bas, bit) {
    var t = String(gunSaat || '').toLocaleLowerCase('tr-TR'), out = [];
    ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'].forEach(function (g, i) {
      if (new RegExp('(^|[^a-zçğıöşü])' + g + '(?![a-zçğıöşü])').test(t)) { var d = new Date(new Date(pzt + 'T00:00:00').getTime() + i * 86400000), iso = isoG(d);
        if ((bas && iso < bas) || (bit && iso > bit) || (IYEP_RESMI.indexOf(iso) >= 0 || /bayram/i.test(Y.kapaliGun(iso) || ''))) return; out.push(String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + g.charAt(0).toLocaleUpperCase('tr-TR') + g.slice(1)); }
    });
    return out;
  }
  function dykTum(p) {
    var iho = /imam/.test((String(p.kademe || '') + ' ' + (p.okul || '')).toLocaleLowerCase('tr-TR')), l;
    if (Y.kademeLise(p)) l = DYK_LISE.concat(iho ? DYK_IHO : []);
    else l = DYK_ORTA.concat(iho ? DYK_IHO : []);
    return l;
  }
  function dykDersleri(p) {
    var tum = dykTum(p), es = window.App && App.dersEslestir ? App.dersEslestir : function (d) { return d; };
    var benim = (window.App && App.benimDerslerim ? App.benimDerslerim() : []).map(es).filter(function (d, i, a) { return tum.indexOf(d) >= 0 && a.indexOf(d) === i; });
    if (!benim.length) return tum;
    var diger = tum.filter(function (d) { return benim.indexOf(d) < 0; });
    return diger.length ? [{ g: 'Derslerim', l: benim }, { g: 'Diğer DYK dersleri', l: diger }] : benim;
  }
  // Öğretmenin kendi dersi DYK listesinde yoksa (Bilişim) başka ders seçilmez: alan boş kalır, öğretmen kurs dersini kendisi seçer
  function dykIlk(p) { var l = dykDersleri(p); var tum = dykTum(p); if (l[0] && l[0].g) return l[0].l[0]; return l.length && l.length < tum.length ? l[0] : ''; }

  ekle({
    id: 'dyk-plan', kat: 'Planlar', kt: ['ortaokul', 'lise', 'ozel'], sinifDuzey: true, sinifAraligi: function (p) { return Y.kademeLise(p) ? [9, 10, 11, 12] : [5, 6, 7, 8]; }, ad: 'DYK (Destekleme ve Yetiştirme Kursu) Planı',
    acik: 'Ders, sınıf ve kurs tarihlerine göre haftalık konular ve öğrenme çıktıları MEB çerçeve planından otomatik dolar.',
    planli: true,
    alanlar: [
      { k: 'ders', l: 'Kurs dersi', tip: 'yazi', dersListe: dykDersleri, v: function (p) { return dykIlk(p); } },
      { k: 'sinif', l: 'Sınıf düzeyi / kurs grubu', tip: 'yazi', v: function (p) { var m = String(Y.siniflar(p)[0] || p.rehberSinif || '').match(/\d+/); return m ? m[0] + '. sınıf' : ''; } },
      { k: 'gunSaat', l: 'Kurs günleri ve saatleri', tip: 'gunsaat', v: 'Cumartesi 09:00-11:40', hatirla: 'dyk_gun' },
      { k: 'baslangic', l: 'Kurs başlangıç tarihi', tip: 'tarih', v: bugun },
      { k: 'bitis', l: 'Kurs bitiş tarihi', tip: 'tarih', v: '2027-06-18', hatirla: 'dyk_bitis' },
      { k: 'haftalar', l: 'Haftalara göre konular (MEB çerçeve planından otomatik)', tip: 'maddeler', baslikEtiketi: 'Hafta', bagli: ['ders', 'sinif', 'baslangic', 'bitis', 'gunSaat', '_plan'], v: function (p, v) {
        var bas = v.baslangic || Y.bugun(), bit = v.bitis || '2027-06-25';
        // Hafta sonu kursu için haftanın pazarına kadar bakılır
        var ws = mebHaftalar(v).filter(function (w) { var paz = isoG(new Date(new Date(w.h.bas + 'T00:00:00').getTime() + 6 * 86400000)); return paz >= bas && w.h.bas <= bit; });
        if (!ws.length) { var a = []; for (var i = 1; i <= 8; i++) a.push({ b: i + '. hafta', m: '' }); return a; }
        // Seçilen günlerden hiçbiri o haftaya düşmüyorsa (başlangıçtan önce, bitişten sonra, tatil) hafta atlanır, numara kaymaz
        var gunVar = /pazar|salı|çarşamba|perşembe|cuma/i.test(v.gunSaat || '');
        if (gunVar) ws = ws.filter(function (w) { return kursGunleri(v.gunSaat, w.h.bas, bas, bit).length; });
        return ws.map(function (w, i) {
          var c = window.App && App.ciktiKisa ? App.ciktiKisa(w.icerik) : w.icerik;
          var kg = kursGunleri(v.gunSaat, w.h.bas, bas, bit);
          return { b: (i + 1) + '. hafta (' + (kg.length ? kg.join(', ') : tarih(w.h.bas).slice(0, 5) + '-' + tarih(w.h.bit).slice(0, 5)) + ')',
            m: [String(w.tema || '').split('\n').join(' / '), String(w.konu || '').split('\n').map(function (x) { return x.replace(/[,;\s]+$/, ''); }).filter(Boolean).join(', '), c].filter(Boolean).join('\n') + '\nKonu tekrarı, soru çözümü ve eksik öğrenmelerin giderilmesine yönelik çalışmalar' };
        });
      } },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.ders, '') + ' destekleme ve yetiştirme kursu planı') },
        bilgiTablosu([['Ders', bos(v.ders)], ['Sınıf / grup', bos(v.sinif)], ['Kurs günleri ve saatleri', bos(v.gunSaat)], ['Kurs dönemi', tarih(v.baslangic) + ' - ' + tarih(v.bitis)], ['Kurs öğretmeni', bos(p.ogretmen)]]),
        maddeTablosu(['Hafta', 'Konular / Öğrenme Çıktıları'], v.haftalar),
        ogretmenImza(p, 'Kurs Öğretmeni'), Y.onay(p, v.tarih)
      ];
    }
  });

  // ---------------- İYEP tema ve günlük planı (MEB İYEP öğretim programından) ----------------
  var IYEP_RESMI = ['2026-10-29', '2027-01-01', '2027-04-23', '2027-05-01', '2027-05-15', '2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19'];
  var GUN_ADLARI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var AY_ADLARI = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];
  function isoG(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var DERS_YILI_SONU = '2027-06-25';
  // İYEP (Yönerge 16.11.2026): 2. sınıfta Türkçe; 3. sınıfta Türkçe ve Matematik. Program verisi ders başına dizi ya da
  // sınıf düzeyine göre { 2: [...], 3: [...] } olabilir. 2026-2027'de 3. sınıflara 2. ve 3. sınıf Türkçe programı birlikte uygulanır (Geçici md. 1)
  function iyepDuzey(v) { var m = /^\s*([23])\b/.exec(String((v && v.sinif) || '')); return m ? +m[1] : 3; }
  function iyepProg(v) {
    var d = (window.IYEP_PROGRAM || {})[(v && v.ders) || 'Türkçe'];
    if (!d) return [];
    if (Array.isArray(d)) return d;
    var z = iyepDuzey(v), l = z === 3 && (v.ders || 'Türkçe') === 'Türkçe' ? (d[2] || []).concat(d[3] || []) : (d[z] || []);
    return l.map(function (t, i) { return Object.assign({}, t, { no: i + 1 }); });
  }
  function iyepToplamSaat(v) { var prog = iyepProg(v), n = 0; prog.forEach(function (t) { if (!v.kapsam || v.kapsam === 'Tüm temalar' || v.kapsam.indexOf(t.no + '. tema') === 0) n += t.saat; }); return n; }
  function iyepTarihleri(v, adet) {
    var gunler = String(v.gunler || '').split(/[,;\s]+/).map(function (g) { return g.toLocaleLowerCase('tr-TR'); }).filter(Boolean);
    // Gün adı tam eşleşir ("pazar" Pazartesi'yi, "cuma" Cumartesi'yi getirmez); kısaltma yalnız tek güne uyuyorsa sayılır
    var kucukG = GUN_ADLARI.map(function (g) { return g.toLocaleLowerCase('tr-TR'); }), idx = [];
    gunler.forEach(function (x) { var i = kucukG.indexOf(x); if (i < 0) { var on = kucukG.filter(function (g) { return g.indexOf(x) === 0; }); if (on.length === 1) i = kucukG.indexOf(on[0]); } if (i >= 0 && idx.indexOf(i) < 0) idx.push(i); });
    idx.sort();
    if (!idx.length) idx = [5, 6];
    // Yönerge md. 13/6: hafta içi günde en çok 2, hafta sonu günde en çok 6, haftada toplam en çok 10 ders saati
    var saat = Math.max(1, +v.gunlukSaat || 1), haftaSay = {};
    var tatilHaftalari = (window.App && App.okulHaftalari ? App.okulHaftalari() : []).filter(function (h) { return h.tatil; }).map(function (h) { return h.bas; });
    var d = new Date((v.baslangic || Y.bugun()) + 'T00:00:00'), out = [], guvenlik = 0;
    while (out.length < adet && guvenlik++ < 800) {
      var s = isoG(d), pzt = new Date(d.getTime() - ((d.getDay() + 6) % 7) * 86400000), hafta = isoG(pzt);
      if (s > DERS_YILI_SONU) break;
      if (idx.indexOf(d.getDay()) >= 0 && IYEP_RESMI.indexOf(s) < 0 && tatilHaftalari.indexOf(hafta) < 0) {
        var gs = Math.min(saat, d.getDay() === 0 || d.getDay() === 6 ? 6 : 2);
        for (var k = 0; k < gs && out.length < adet && (haftaSay[hafta] || 0) < 10; k++) { out.push(d); haftaSay[hafta] = (haftaSay[hafta] || 0) + 1; }
      }
      d = new Date(d.getTime() + 86400000);
    }
    return out;
  }
  function iyepCiktilar(metin) {
    var list = [], cur = null;
    String(metin || '').split('\n').forEach(function (l) {
      var t = l.trim(); if (!t) return;
      if (/^(İ\.[A-ZÇĞİÖŞÜ]+(\.[A-ZÇĞİÖŞÜ]+)?|T\.[DKOY])\.\d/.test(t)) { cur = { c: t, b: [] }; list.push(cur); }
      else if (cur) cur.b.push(t);
    });
    var adim = [];
    list.forEach(function (o) { (o.b.length ? o.b : [null]).forEach(function (b) { adim.push({ c: o.c, b: b }); }); });
    return adim;
  }
  function olcmeAraclari(k) {
    var a = ['çalışma yaprağı', 'kontrol listesi', 'gözlem formu', 'izleme testi', 'performans görevi', 'dereceli puanlama anahtarı', 'eşleştirme', 'boşluk doldurma', 'öz değerlendirme', 'akran değerlendirme'];
    var var_ = a.filter(function (x) { return String(k || '').toLocaleLowerCase('tr-TR').indexOf(x) >= 0; });
    return var_.length ? var_.map(function (x) { return x.charAt(0).toLocaleUpperCase('tr-TR') + x.slice(1); }) : ['Gözlem formu', 'Çalışma yaprağı'];
  }
  // Programdaki "...yapılabilir." gibi öneri cümlelerini plan diline çevir ("...yapılır.")
  function genisZaman(c) {
    return c.replace(/(\S+?)([ae])bilir\b/g, function (m, kok) {
      var sesli = (kok.match(/[aeıioöuü](?=[^aeıioöuü]*$)/i) || ['e'])[0].toLowerCase();
      var ek = { a: 'ır', ı: 'ır', e: 'ir', i: 'ir', o: 'ur', u: 'ur', ö: 'ür', ü: 'ür' }[sesli];
      return /[aeıioöuü]$/i.test(kok) ? kok + 'r' : kok + ek;
    });
  }
  function etkinlikCumleleri(tema) {
    var metin = [String(tema.fark || '').replace(/^(Zenginleştirme|Destekleme):\s*/gm, ''), tema.kanit || ''].join(' ');
    return metin.split(/(?<=\.)\s+/).map(function (c) { return c.trim(); })
      .filter(function (c) { return c.length > 40 && /(etkinlik|oyun|materyal|çalışma|grup|istenebilir|yapılabilir|verilebilir|sağlanabilir|kullanılabilir)/i.test(c) && !/değerlendirilebilir\.$/.test(c); })
      .map(genisZaman);
  }
  function iyepOturumlari(tema, v) {
    var adim = iyepCiktilar(tema.cikti), H = Math.max(1, tema.saat || adim.length), n = adim.length || 1;
    // Matematikte içerik çerçevesinin ilk satırı konu listesidir; Türkçede düz cümledir, konu çıktının beceri alanından gelir
    var ilkSatir = String(tema.icerik || '').split('\n')[0], cumle = /\.\s*$/.test(ilkSatir);
    var konular = cumle ? [] : ilkSatir.split(/,\s*/).filter(Boolean);
    var BECERI = { D: 'Dinleme / İzleme', K: 'Konuşma', O: 'Okuma', Y: 'Yazma' };
    var olc = olcmeAraclari(tema.kanit);
    var mat = v.materyal || 'İYEP çalışma kitabı, somut materyaller, çalışma yaprağı';
    var ekc = etkinlikCumleleri(tema);
    var out = [];
    for (var i = 0; i < H; i++) {
      var a = Math.floor(i * n / H), b = Math.max(a + 1, Math.floor((i + 1) * n / H));
      var parca = adim.slice(a, b), son = i === H - 1, ilk = i === 0;
      var cikti = [];
      parca.forEach(function (p) { if (cikti.indexOf(p.c) < 0) cikti.push(p.c); if (p.b) cikti.push(p.b); });
      var odak = parca.map(function (p) { return (p.b || p.c).replace(/^[a-zçğıöşü]\)\s*/i, '').replace(/^(İ\.[A-ZÇĞİÖŞÜ]+(\.[A-ZÇĞİÖŞÜ]+)?|T\.[DKOY])\.[\d.]+\s*/, ''); }).join(' ');
      var bm = /^İ\.T\.([DKOY])\./.exec((parca[0] || {}).c || '');
      var konu = konular.length ? konular[Math.min(konular.length - 1, Math.floor(i * konular.length / H))] : bm ? BECERI[bm[1]] : tema.ad;
      var uyg;
      if (ilk) uyg = 'Ön değerlendirme: ' + (tema.onDeg || '') + ' Köprü kurma: ' + (tema.kopru || '') + ' Ardından etkinlik odağına geçilir: ' + odak;
      else if (son) uyg = 'Tema değerlendirmesi: ' + odak + ' Öğrenme kanıtları toplanır; öğrenme çıktısına ulaşamayan öğrencilerle destekleme etkinlikleri, ulaşanlarla zenginleştirme etkinlikleri yapılır. ' + genisZaman(String(tema.fark || '').split('\n')[0]);
      else uyg = 'Etkinlik odağı: ' + odak + ' Öğretmen somut materyal ve görsellerle modelleme yapar; öğrenciler ikili ve küçük gruplar hâlinde uygular, yaptıklarını sözlü olarak açıklar.' +
        (ekc.length ? ' ' + ekc[(i - 1) % ekc.length] : ' Somuttan soyuta, basitten karmaşığa ilerlenir; her öğrenciye bireysel geri bildirim verilir.');
      out.push({ cikti: cikti.join('\n'), konu: konu, uyg: uyg, olcme: ilk ? 'Ön değerlendirme: gözlem formu' : son ? olc.join(', ') : olc[i % olc.length], mat: mat });
    }
    return out;
  }
  // İYEP yalnızca Türkçe ve Matematik derslerinde uygulanır
  var IYEP_DERS = ['Türkçe', 'Matematik'];
  function iyepDersV(p) { var b = (window.App && App.benimDerslerim ? App.benimDerslerim() : []); return b.indexOf('Matematik') >= 0 && b.indexOf('Türkçe') < 0 ? 'Matematik' : 'Türkçe'; }
  function iyepSinifV(p) {
    var s = Y.siniflar(p).concat(p.rehberSinif ? [p.rehberSinif] : []).filter(function (x) { return /^\s*[23]\b/.test(x); })[0];
    return (s || '3. sınıf') + ' İYEP grubu';
  }
  ekle({
    id: 'iyep-ders-plan', kat: 'Planlar', kt: ['ilkokul'], sinifSerbest: true, ad: 'İYEP Tema ve Günlük Ders Planı',
    acik: 'İYEP 2. sınıfta Türkçe, 3. sınıfta Türkçe ve Matematik dersinde uygulanır. Her tema için program bilgileri (beceriler, öğrenme çıktıları, içerik, ölçme, farklılaştırma) ve ders günlerine göre tarihli günlük plan otomatik hazırlanır.',
    uyari: function (v) {
      if (iyepDuzey(v) === 2 && v.ders === 'Matematik') return '2. sınıflarda İYEP yalnız Türkçe dersinde uygulanır. Matematik 3. sınıf içindir.';
      var n = iyepToplamSaat(v); if (!n) return null;
      var t = iyepTarihleri(v, n), son = t[t.length - 1];
      return t.length < n ? 'Seçtiğin günlerle ' + n + ' saatin ' + t.length + '’i ders yılı bitmeden (' + tarih(DERS_YILI_SONU) + ') yapılabiliyor. Ders günü ya da günlük saat sayısını artır.' : null;
    },
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'secim', se: IYEP_DERS, v: iyepDersV, hatirla: 'iyep_ders' },
      { k: 'sinif', l: 'İYEP sınıfı / grubu', tip: 'yazi', v: iyepSinifV },
      // 2026-2027 takvimi: 3. sınıfta 21.12.2026, 2. sınıfta 08.02.2027 (ÖBA 4-8 Ocak 2027)
      { k: 'baslangic', l: 'Programa başlama tarihi', tip: 'tarih', bagli: ['sinif'], v: function (p, v) { return iyepDuzey(v) === 2 ? '2027-02-08' : '2026-12-21'; } },
      { k: 'gunler', l: 'İYEP ders günleri ve saatleri', tip: 'gunsaat', v: 'Cuma 09:00-09:40, Cumartesi 09:00-09:40', hatirla: 'iyep_gunler', sor: true, oneri: ['Cuma 09:00-09:40, Cumartesi 09:00-09:40', 'Cumartesi 09:00-10:20, Pazar 09:00-10:20', 'Pazartesi 15:00-15:40, Çarşamba 15:00-15:40'] },
      { k: 'gunlukSaat', l: 'Bir günde kaç ders saati', tip: 'sayi', bagli: ['ders', 'sinif', 'gunler', 'baslangic', '_plan'], hatirla: 'iyep_saat', ipucu: 'Hafta içi günde en çok 2, hafta sonu günde en çok 6, haftada en çok 10 ders saati yapılabilir.',
        // Varsayılan, seçilen günlerde programın ders yılı bitmeden tamamlanacağı en az saat sayısıdır (kendi uyarısını tetiklemez)
        v: function (p, v) { var n = window.IYEP_PROGRAM ? iyepToplamSaat(v) : 66; /* program dosyası yüklenmeden: Türkçe ve Matematik 66 saat */ for (var x = 1; x <= 6; x++) if (!n || iyepTarihleri(Object.assign({}, v, { gunlukSaat: x }), n).length >= n) return String(x); return '6'; } },
      { k: 'kapsam', l: 'Temalar', tip: 'secim', sorma: true, bagli: ['ders', 'sinif'], se: function (p, v) { var t = iyepProg(v || {}); return ['Tüm temalar'].concat(t.map(function (x) { return x.no + '. tema: ' + x.ad; })); }, v: 'Tüm temalar' },
      { k: 'ayrinti', l: 'İçerik', tip: 'secim', sorma: true, se: ['Tema planı ve günlük plan', 'Yalnızca tema planı', 'Yalnızca günlük plan'], v: 'Tema planı ve günlük plan' },
      { k: 'materyal', l: 'Kullanılacak materyaller', tip: 'yazi', bagli: ['ders'], v: function (p, v) { return v.ders === 'Matematik' ? 'İYEP Matematik kitabı, sayma nesneleri, nokta ve sayı kartları, çalışma yaprağı' : 'İYEP Türkçe kitabı, harf ve hece kartları, resimli hikâye kartları, okuma metinleri, çalışma yaprağı'; } },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun }
    ],
    hazirla: function (v, cb) {
      if (window.IYEP_PROGRAM) return cb();
      var s = document.createElement('script'); s.src = 'planlar/iyep.js'; s.onload = s.onerror = function () { cb(); }; document.head.appendChild(s);
    },
    olustur: function (v, p) {
      var prog = iyepProg(v);
      var temalar = prog.filter(function (t) { return !v.kapsam || v.kapsam === 'Tüm temalar' || v.kapsam.indexOf(t.no + '. tema') === 0; });
      var toplam = 0; prog.forEach(function (t) { if (temalar.indexOf(t) >= 0) toplam += t.saat; });
      var tarihler = iyepTarihleri(v, toplam), ti = 0;
      var bl = [{ t: 'ayar', yatay: true }, { t: 'baslik', m: Y.ustBaslik(p, 'İlkokullarda Yetiştirme Programı (İYEP) ' + dersBaslik(v.ders) + ' planı') },
        { t: 'p', m: 'Ders günleri ve saatleri: ' + bos(v.gunler) + (tarihler.length ? ' · Program ' + Y.tarih(isoG(tarihler[0])) + ' - ' + Y.tarih(isoG(tarihler[tarihler.length - 1])) + ' tarihleri arasında uygulanır.' : '') }];
      if (!temalar.length) bl.push({ t: 'p', m: 'İYEP programı yüklenemedi.' });
      temalar.forEach(function (t) {
        bl.push({ t: 'bas2', m: t.no + '. TEMA: ' + t.ad + (v.sinif ? ' (' + v.sinif + ')' : '') });
        if (v.ayrinti !== 'Yalnızca günlük plan') {
          bl.push({ t: 'tablo', solBaslik: true, g: [20, 80], sz: 16, s: [
            ['Açıklama', t.aciklama], ['Ders saati', String(t.saat)], ['Alan becerileri', t.alanBec], ['Kavramsal beceriler', t.kavBec], ['Eğilimler', t.egilim],
            ['Programlar arası bileşenler', t.pab], ['Disiplinler arası ilişkiler', t.disiplin], ['Beceriler arası ilişkiler', t.beceriArasi],
            ['Öğrenme çıktıları ve süreç bileşenleri', t.cikti], ['İçerik çerçevesi', t.icerik], ['Öğrenme kanıtları (ölçme ve değerlendirme)', t.kanit],
            ['Temel kabuller', t.kabul], ['Ön değerlendirme süreci', t.onDeg], ['Köprü kurma', t.kopru], ['Farklılaştırma', t.fark], ['Öğretmen yansıtmaları', '']
          ].filter(function (r) { return r[1] !== undefined; }) });
        }
        var ot = iyepOturumlari(t, v);
        if (v.ayrinti !== 'Yalnızca tema planı') {
          var rows = [['Ay', 'Tarih', 'Saat', 'Öğrenme Çıktıları ve Süreç Bileşenleri', 'İçerik Çerçevesi (Konu)', 'Öğrenme-Öğretme Uygulamaları', 'Öğrenme Kanıtları', 'Materyal']], sonAy = '';
          ot.forEach(function (o) {
            var d = tarihler[ti++], ay = d ? AY_ADLARI[d.getMonth()] : '';
            rows.push([ay !== sonAy ? ay : '', d ? Y.tarih(isoG(d)) + '\n' + GUN_ADLARI[d.getDay()] : '', '1', o.cikti, o.konu, o.uyg, o.olcme, o.mat]);
            sonAy = ay;
          });
          bl.push({ t: 'p', m: t.no + '. TEMA · Günlük Plan', b: true });
          bl.push({ t: 'tablo', bas: true, sz: 14, g: [7, 9, 4, 22, 12, 26, 10, 10], s: rows });
        } else ti += ot.length;
      });
      bl.push({ t: 'p', m: (v.ders === 'Matematik' ? 'Bu plan MEB İlkokullarda Yetiştirme Programı (İYEP) Matematik öğretim programı esas alınarak hazırlanmıştır.' : 'Bu plan MEB İlkokullarda Yetiştirme Programı (İYEP) Türkçe öğretim programı esas alınarak hazırlanmıştır.' + (iyepDuzey(v) === 3 ? ' 2026-2027 eğitim öğretim yılında 3. sınıflara 2. ve 3. sınıf İYEP Türkçe programı birlikte uygulanır (İYEP Yönergesi Geçici md. 1).' : '')) + ' Toplam ' + toplam + ' ders saati.' });
      bl.push({ t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: bos(p.brans, 'Sınıf') + ' Öğretmeni' }], kolon: 1 }, Y.onay(p, v.tarih));
      return bl;
    }
  });

  ekle({
    id: 'iyep-plan', kat: 'Planlar', kt: ['ilkokul'], sinifSerbest: true, ad: 'İYEP Öğrenci Takip Formu',
    acik: 'İsteğe bağlı öğretmen formudur, yönergede resmî bir form değildir. Devam ve ilerleme e-Okul İYEP İşlemleri Modülü’ne işlenir. İYEP 2. sınıfta Türkçe, 3. sınıfta Türkçe ve Matematik dersinde uygulanır.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', duzeyler: [2, 3], v: function (p) { return iyepSinifV(p).replace(/ İYEP.*$/, ''); } },
      { k: 'ders', l: 'Ders', tip: 'secim', se: IYEP_DERS.concat(['Türkçe ve Matematik']), v: iyepDersV, hatirla: 'iyep_ders' },
      { k: 'baslangic', l: 'Programa başlama tarihi', tip: 'tarih', v: bugun },
      { k: 'tespit', l: 'Tespit edilen eksik öğrenmeler (ÖBA sonucu)', tip: 'metin', v: '', ipucu: 'Öğrenci belirleme aracında (ÖBA) öğrencinin gerçekleştiremediği çıktıları yaz.' },
      { k: 'moduller', l: 'Çalışılacak temalar / hedefler', tip: 'maddeler', baslikEtiketi: 'Tema', v: [{ b: '1. tema', m: '' }, { b: '2. tema', m: '' }] },
      { k: 'ilerleme', l: 'İlerleme notları', tip: 'metin', v: '' },
      { k: 'sonuc', l: 'Sonuç', tip: 'secim', se: ['Devam ediyor', 'Programı tamamladı', 'Programdan çıkarıldı'], v: 'Devam ediyor' },
      { k: 'tarih', l: 'Form tarihi', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'İYEP öğrenci planı ve takip formu') },
        bilgiTablosu([['Öğrenci', bos(v.ogrenci)], ['Sınıfı', bos(v.sinif)], ['Ders', bos(v.ders)], ['Başlama tarihi', tarih(v.baslangic)], ['Sonuç', bos(v.sonuc)]]),
        { t: 'bas2', m: 'TESPİT EDİLEN EKSİK ÖĞRENMELER' }, { t: 'p', m: bos(v.tespit) },
        maddeTablosu(['Tema', 'Hedefler / Çalışmalar'], v.moduller),
        { t: 'bas2', m: 'İLERLEME NOTLARI' }, { t: 'p', m: bos(v.ilerleme) },
        { t: 'p', m: 'Not: Bu form öğretmenin kendi takibi içindir. Öğrencinin devam ve ilerleme bilgileri e-Okul İYEP İşlemleri Modülü’ne işlenir.' },
        ogretmenImza(p, 'Sınıf Öğretmeni'), Y.onay(p, v.tarih)
      ];
    }
  });

  // Özel adın ilgi eki (Ali’nin, Mert’in, Deniz’in, Ayşe’nin, Ufuk’un)
  function ilgiEki(ad) {
    var a = String(ad || '').trim(), son = (a.toLocaleLowerCase('tr-TR').match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['e'])[0];
    var u = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[son];
    return a + '’' + (/[aeıioöuü]$/i.test(a) ? 'n' : '') + u + 'n';
  }
  // İYEP Yönergesi Ek-1: Veli İzin Belgesi (metin yönergeden aynen; program başlamadan önce alınır, md. 14/11)
  ekle({
    id: 'iyep-veli-izin', kat: 'Planlar', kt: ['ilkokul'], sinifSerbest: true, ad: 'İYEP Veli İzin Belgesi',
    acik: 'İYEP Yönergesi Ek-1. İYEP’e alınacak her öğrencinin velisinden program başlamadan önce alınır. Öğrenci adını boş bırakırsan veli eliyle doldurur.',
    alanlar: [
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', duzeyler: [2, 3], v: function (p) { return iyepSinifV(p).replace(/ İYEP.*$/, ''); } },
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı (boş bırakılabilir)', tip: 'yazi', v: '' },
      { k: 'no', l: 'Öğrencinin numarası (boş bırakılabilir)', tip: 'yazi', v: '' },
      { k: 'adet', l: 'Sayfada kaç belge olsun', tip: 'secim', se: ['1', '2'], v: '1' }
    ],
    olustur: function (v, p) {
      var tek = [
        { t: 'p', m: 'İLKOKULLARDA YETİŞTİRME PROGRAMI\nVELİ İZİN BELGESİ', b: true, h: 'c' },
        { t: 'p', m: 'Sayın Veli, öğrencinizin İlkokullarda Yetiştirme Programına katılmasını istiyorsanız “izin veriyorum” kutucuğunu, istemiyorsanız “izin vermiyorum” kutucuğunu işaretleyiniz. Okul tarafından İlkokullarda Yetiştirme Programı hakkında tarafınıza bilgi verildiyse “bilgilendirildim” kutucuğunu, bilgi verilmediyse “bilgilendirilmedim” kutucuğunu işaretleyiniz.' },
        { t: 'p', m: '... / ... / 20...', h: 'r' },
        { t: 'p', m: (String(p.okul || '').trim() ? String(p.okul).trim().toLocaleUpperCase('tr-TR') : '………………………….. İLKOKULU') + ' MÜDÜRLÜĞÜNE', b: true, h: 'c' },
        { t: 'p', ind: true, m: 'Okulunuz ' + (v.sinif ? String(v.sinif).trim() : '……') + ' sınıfında okuyan ' + (String(v.no || '').trim() || '……') + ' numaralı ' + (String(v.ogrenci || '').trim() ? ilgiEki(v.ogrenci) : '………………………………..’nin') + ' okulunuzda açılacak olan İlkokullarda Yetiştirme Programına (İYEP) katılmasına,' },
        { t: 'p', m: '☐ izin veriyorum.', h: 'l', ind: true }, { t: 'p', m: '☐ izin vermiyorum.', h: 'l', ind: true },
        { t: 'p', m: 'Gereğini arz ederim.', ind: true },
        { t: 'p', m: 'İmza\n\nVelinin Adı ve Soyadı', h: 'r' },
        { t: 'p', ind: true, m: 'Okul yönetimi tarafından İlkokullarda Yetiştirme Programı (İYEP) hakkında,' },
        { t: 'p', m: '☐ bilgilendirildim.', h: 'l', ind: true }, { t: 'p', m: '☐ bilgilendirilmedim.', h: 'l', ind: true },
        { t: 'p', m: 'Veli İletişim Bilgileri:', h: 'l' }
      ];
      var bl = tek.slice();
      if (v.adet === '2') bl = bl.concat([{ t: 'p', m: '- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', h: 'c' }]).concat(tek);
      return bl;
    }
  });

  // BEP: seçilen dersin MEB planından uzun dönemli amaç (öğrenme çıktısı) ve kısa dönemli amaçlar (süreç bileşenleri)
  var BEP_KAPSAM = ['1. dönem', '2. dönem', 'Bütün yıl'];
  // Okul öncesinde ders planı yok: amaç ve çıktılar MEB Okul Öncesi Eğitim Programı'nın alan becerilerinden gelir
  function ooDersi(v) { return /okul öncesi|anasınıf/i.test(String(v.ders || '')); }
  function bepAmaclari(v) {
    if (ooDersi(v)) return (window.OO_ALANLAR || []).map(function (b) { return { b: b.alan + ': ' + b.beceri, m: b.c.join('\n') }; });
    var ws = mebHaftalar(v);
    if (v.kapsam === BEP_KAPSAM[0]) ws = ws.filter(function (w) { return w.h && w.h.bas < Y.IKINCI_DONEM; });
    else if (v.kapsam === BEP_KAPSAM[1]) ws = ws.filter(function (w) { return w.h && w.h.bas >= Y.IKINCI_DONEM; });
    var sira = [], ad = {}, kda = {};
    ws.forEach(function (w) {
      var ic = satirlar(w.icerik), sc = satirlar(w.surec), kodlar = [];
      ic.forEach(function (l) { var k = ciktiKodu(l); if (!k) return; kodlar.push(k); if (!ad[k]) { ad[k] = l; sira.push(k); kda[k] = []; } });
      if (!kodlar.length) return;
      var hedef = kodlar.length === 1 ? kodlar[0] : null;
      sc.forEach(function (l) {
        var k = ciktiKodu(l) || (/^[A-ZÇĞİÖŞÜ]{1,6}[\w]*\.(?:[\dA-Z]+\.)*\d+\.?$/.test(l) ? l.replace(/\.$/, '') : '');
        if (k && kda[k]) { hedef = k; return; }
        if (!hedef) return;
        var t = l.replace(/^[a-zçğıöşü]\)\s*/, '').trim();
        if (t && kda[hedef].indexOf(t) < 0) kda[hedef].push(t);
      });
    });
    return sira.map(function (k) { return { b: ad[k], m: kda[k].join('\n') }; });
  }
  ekle({
    id: 'bep-plan', kat: 'Planlar', ad: 'BEP (Bireyselleştirilmiş Eğitim Programı)', planli: true,
    acik: 'Özel eğitim gereksinimli öğrenci için BEP: performans düzeyi, uzun ve kısa dönemli amaçlar, yöntem ve değerlendirme.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '', sor: true },
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', v: sinifV },
      { k: 'dogum', l: 'Doğum tarihi', tip: 'tarih', v: '' },
      { k: 'tani', l: 'Eğitsel tanı (RAM raporu)', tip: 'secim', serbest: true, se: ['Hafif düzeyde zihinsel yetersizlik', 'Özel öğrenme güçlüğü', 'Dikkat eksikliği ve hiperaktivite bozukluğu', 'Otizm spektrum bozukluğu', 'Dil ve konuşma güçlüğü', 'İşitme yetersizliği', 'Görme yetersizliği', 'Ortopedik yetersizlik', 'Süreğen hastalık', 'Özel yetenek'], v: '' },
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'kapsam', l: 'Amaçların dönemi', tip: 'secim', se: BEP_KAPSAM, v: function () { var m = new Date().getMonth() + 1; return m >= 2 && m <= 6 ? BEP_KAPSAM[1] : BEP_KAPSAM[0]; } },
      { k: 'yerlesim', l: 'Eğitim ortamı', tip: 'secim', se: ['Kaynaştırma / bütünleştirme (tam zamanlı)', 'Kaynaştırma + destek eğitim odası', 'Özel eğitim sınıfı'], v: 'Kaynaştırma / bütünleştirme (tam zamanlı)' },
      { k: 'performans', l: 'Eğitsel performans düzeyi (yapabildikleri / yapamadıkları)', tip: 'metin', v: '' },
      { k: 'amaclar', l: 'Uzun ve kısa dönemli amaçlar (MEB planından gelir; öğrenciye uymayanları sil)', tip: 'maddeler', baslikEtiketi: 'Uzun dönemli amaç', bagli: PB.concat(['kapsam']), v: function (p, v) { var a = bepAmaclari(v); return a.length ? a : [{ b: '', m: '' }]; } },
      { k: 'yontem', l: 'Öğretim yöntem ve teknikleri', tip: 'metin', v: 'Doğrudan öğretim, model olma, ipucuyla öğretim, akran desteği' },
      { k: 'materyal', l: 'Materyaller', tip: 'metin', v: 'Ders kitabı ve BEP hedeflerine uygun uyarlanmış çalışma yaprakları\nSomut materyaller ve görseller\nEğitsel oyunlar ve dijital içerikler' },
      { k: 'degerlendirme', l: 'Değerlendirme (yöntem, ölçüt, tarih)', tip: 'metin', v: 'Kaba değerlendirme formu, gözlem ve öğrenci ürünleri ile dönem sonunda değerlendirilecektir.' },
      { k: 'birim', l: 'BEP geliştirme birimi üyeleri (her satıra "Ad Soyad - Görev")', tip: 'metin', v: function (p) { return bos(p.mudur, '..............................') + ' - Okul Müdürü (Birim Başkanı)\n' + bos(p.ogretmen, '..............................') + ' - ' + bos(p.brans, '') + ' Öğretmeni\n.............................. - Rehber Öğretmen / Psikolojik Danışman\n.............................. - Sınıf Rehber Öğretmeni\n.............................. - Özel Eğitim Öğretmeni\n.............................. - Veli'; } },
      { k: 'tarih', l: 'BEP tarihi', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var rows = [['Uzun Dönemli Amaç', 'Kısa Dönemli Amaçlar', 'Başlama-Bitiş', 'Değerlendirme']];
      (v.amaclar || []).forEach(function (m) { rows.push([m.b || '', satirlar(m.m).map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n'), '', '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'bireyselleştirilmiş eğitim programı (BEP)') },
        bilgiTablosu([['Öğrencinin adı soyadı', bos(v.ogrenci)], ['Sınıfı', bos(v.sinif)], ['Doğum tarihi', tarih(v.dogum)], ['Eğitsel tanı', bos(v.tani)], ['Ders', bos(v.ders)], ['Eğitim ortamı', bos(v.yerlesim)]]),
        { t: 'bas2', m: 'EĞİTSEL PERFORMANS DÜZEYİ' }, { t: 'p', m: bos(v.performans) },
        { t: 'tablo', bas: true, g: [26, 40, 15, 19], s: rows },
        bilgiTablosu([['Yöntem ve teknikler', bos(v.yontem)], ['Materyaller', bos(v.materyal)], ['Değerlendirme', bos(v.degerlendirme)]]),
        { t: 'bas2', m: 'BEP GELİŞTİRME BİRİMİ' },
        { t: 'imza', k: Y.kisiler(v.birim), kolon: 3 }
      ];
    }
  });

  ekle({
    id: 'kaba-degerlendirme', kat: 'Planlar', ad: 'Kaba Değerlendirme Formu (BEP)', planli: true,
    acik: 'BEP öncesinde öğrencinin derste hangi öğrenme çıktılarını gerçekleştirebildiğini belirlemek için.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', v: sinifV },
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'ciktilar', l: 'Öğrenme çıktıları (her satıra bir; MEB planından gelir, gereksizleri sil)', tip: 'metin', bagli: PB, v: function (p, v) { if (ooDersi(v)) return (window.OO_ALANLAR || []).reduce(function (a, b) { return a.concat(b.c); }, []).join('\n'); var l = ciktiSatirlari(mebHaftalar(v)).filter(function (x) { return !/\bbkz\.|\bEK\s*\d/i.test(x); }), k = l.filter(function (x) { return ciktiKodu(x); }); /* harfli (Mü.3.A.4.) ve boşluklu kodlar da tanınır; "bkz. EK 6" notu çıktı değildir; kodsuz planda (TKMT.) satırlar olduğu gibi */ return (k.length ? k : l.filter(function (x) { return x.length > 15; })).join('\n'); } },
      { k: 'tarih', l: 'Değerlendirme tarihi', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Öğrenme Çıktısı', 'Gerçekleştirdi', 'Gerçekleştiremedi', 'Açıklama']];
      var c = satirlar(v.ciktilar); if (!c.length) c = ['', '', '', '', ''];
      c.forEach(function (s, i) { rows.push([String(i + 1), s, '', '', '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, dersBaslik(v.ders) + ' kaba değerlendirme formu') },
        bilgiTablosu([['Öğrenci', bos(v.ogrenci)], ['Sınıfı', bos(v.sinif)], ['Tarih', tarih(v.tarih)]]),
        { t: 'tablo', bas: true, g: [7, 39, 18, 21, 15], s: rows }, ogretmenImza(p)
      ];
    }
  });

  // ZEP: hedefler dersin önümüzdeki dört haftasındaki MEB öğrenme çıktılarından, etkinlikler yetenek alanına göre
  var ZEP_GUCLU = {
    'Genel zihinsel yetenek': 'Konuları hızlı kavrar, soyut düşünme ve problem çözme becerisi yüksektir. Merak eder, araştırmayı ve yeni sorular sormayı sever.',
    'Resim': 'Görsel algısı ve renk-biçim duyarlılığı yüksektir. Özgün ve yaratıcı çizimler yapar, farklı malzemeleri denemeyi sever.',
    'Müzik': 'Ritim ve ezgi algısı güçlüdür, duyduğunu kolayca tekrar eder. Çalgı çalmaya ve şarkı söylemeye isteklidir.'
  };
  var ZEP_ETK = {
    'Genel zihinsel yetenek': 'Konuyu günlük yaşamla ilişkilendiren araştırma sorusu hazırlama ve sonuçlarını sınıfa sunma\nÜst düzey düşünme gerektiren problem ve proje çalışması',
    'Resim': 'Konuyu anlatan özgün görsel tasarım (afiş, çizim ya da kolaj)\nFarklı teknik ve malzemelerle deneme çalışması',
    'Müzik': 'Konuyla ilgili ritim ya da ezgi çalışması hazırlama\nTopluluk önünde kısa icra'
  };
  function zepHedefler(p, v) {
    var t = v.tarih || bugun(), ws = mebHaftalar(v).filter(function (w) { return w.h && w.h.bit >= t; }).slice(0, 4);
    var c = ciktiSatirlari(ws).slice(0, 4), e = ZEP_ETK[v.alan] || ZEP_ETK['Genel zihinsel yetenek'];
    return c.length ? c.map(function (x) { return { b: x, m: e }; }) : [{ b: '', m: e }];
  }
  ekle({
    id: 'zep-plan', kat: 'Planlar', ad: 'ZEP (Zenginleştirilmiş Eğitim Planı)', planli: true,
    acik: 'Özel yetenekli öğrenciler için zenginleştirme planı. Hedefler dersin önümüzdeki haftalardaki MEB öğrenme çıktılarından hazır gelir; öğrenciye göre düzenle.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', v: sinifV },
      { k: 'alan', l: 'Yetenek alanı', tip: 'secim', se: ['Genel zihinsel yetenek', 'Resim', 'Müzik'], v: 'Genel zihinsel yetenek' },
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun },
      // Öğrenciyi tanımadan hazır cümle yazılmaz; yetenek alanına göre örnek yalnız alanın altında gösterilir
      { k: 'guclu', l: 'Güçlü yönleri ve ilgi alanları', tip: 'metin', v: '', ipucu: 'Öğrenciyi gözlemine göre yaz. Örnek: ' + ZEP_GUCLU['Genel zihinsel yetenek'] },
      { k: 'hedefler', l: 'Zenginleştirme hedefleri ve etkinlikleri', tip: 'maddeler', baslikEtiketi: 'Hedef', bagli: ['ders', 'sinif', 'alan', 'tarih', '_plan'], v: zepHedefler },
      { k: 'urun', l: 'Beklenen ürün / proje', tip: 'metin', bagli: ['alan', 'ders'], v: function (p, v) { return v.alan === 'Resim' ? 'Konuyla ilgili özgün resim çalışması ve kısa sergi sunumu' : v.alan === 'Müzik' ? 'Konuyla ilgili beste, düzenleme ya da topluluk önünde icra' : bos(v.ders, 'Ders') + ' konularıyla ilgili araştırma projesi, poster ve sınıf sunumu'; } },
      { k: 'degerlendirme', l: 'Değerlendirme', tip: 'metin', v: 'Ürün dosyası ve dereceli puanlama anahtarı ile değerlendirilecektir.' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'zenginleştirilmiş eğitim planı') },
        bilgiTablosu([['Öğrenci', bos(v.ogrenci)], ['Sınıfı', bos(v.sinif)], ['Yetenek alanı', bos(v.alan)], ['Ders', bos(v.ders)]]),
        { t: 'bas2', m: 'GÜÇLÜ YÖNLERİ VE İLGİ ALANLARI' }, { t: 'p', m: bos(v.guclu) },
        maddeTablosu(['Hedef', 'Etkinlikler'], v.hedefler),
        bilgiTablosu([['Beklenen ürün / proje', bos(v.urun)], ['Değerlendirme', bos(v.degerlendirme)]]),
        ogretmenImza(p), Y.onay(p, v.tarih)
      ];
    }
  });

  // Ders dışı egzersiz çalışmaları: spor, sanat, kültür ve bilim alanları
  var EGZ = {
    'Spor': { dal: ['Futbol', 'Voleybol', 'Basketbol', 'Hentbol', 'Atletizm', 'Masa tenisi', 'Güreş', 'Badminton', 'Taekwondo', 'Bocce', 'Dart', 'Okçuluk'],
      amac: 'Öğrencilerin fiziksel uygunluk düzeylerini geliştirmek, spor dalının temel teknik ve taktiklerini kazandırmak, takım ruhu ve centilmenlik değerlerini pekiştirmek, okul sporları müsabakalarına hazırlamak.',
      ay: ['Öğrenci seçmeleri, sağlık durumu bilgilerinin alınması, genel kondisyon', 'Temel teknik çalışmalar, dayanıklılık', 'Teknik-taktik çalışmalar, hazırlık maçları',
        'Takım oyunu, il/ilçe müsabakalarına hazırlık', 'Dönem değerlendirmesi, esneklik ve kuvvet', 'Kondisyon tazeleme, teknik tekrar',
        'Müsabaka hazırlığı', 'Okul sporları müsabakaları', 'Müsabakalar ve değerlendirme', 'Yıl sonu değerlendirmesi'] },
    'Müzik': { dal: ['Koro', 'Bağlama', 'Gitar', 'Blok flüt', 'Keman', 'Ritim / Orff', 'Türk halk müziği', 'Türk sanat müziği', 'Mehter / bando'],
      amac: 'Öğrencilerin müzikal işitme, ses ve çalgı becerilerini geliştirmek, millî ve kültürel müzik mirasımızı tanıtmak, belirli gün ve haftalarda sahne almalarını sağlamak.',
      ay: ['Öğrenci seçmeleri, ses ve kulak tespiti, çalgı tanıtımı', 'Doğru duruş, nefes ve ses açma çalışmaları; İstiklal Marşı ve okul marşı', '24 Kasım Öğretmenler Günü programına hazırlık; basit ezgiler',
        'İki sesli çalışmalar; temel ritim kalıpları', 'Repertuvar çalışmaları; dönem sonu küçük konser', 'Ses ve çalgı tekniği tekrarı; yeni eserler',
        '18 Mart Çanakkale programına hazırlık', '23 Nisan programına hazırlık; toplu icra', '19 Mayıs ve yıl sonu konserine hazırlık', 'Yıl sonu konseri ve değerlendirme'] },
    'Görsel sanatlar': { dal: ['Resim', 'Ebru', 'Hat', 'Tezhip', 'Seramik', 'El sanatları', 'Karikatür', 'Fotoğraf'],
      amac: 'Öğrencilerin estetik algı ve yaratıcılıklarını geliştirmek, farklı teknik ve malzemeleri tanıyıp kullanmalarını sağlamak, geleneksel sanatlarımızı tanıtmak ve okulda sergi düzenlemek.',
      ay: ['Öğrenci seçmeleri, malzeme tanıtımı ve atölye kuralları', 'Çizgi, nokta, doku çalışmaları', 'Renk bilgisi; 24 Kasım Öğretmenler Günü panosu',
        'Boyama teknikleri ve kompozisyon', 'Dönem sonu küçük sergi', 'Geleneksel sanatlarla tanışma (ebru, hat, tezhip)',
        'Doğadan çizim ve gözlem; perspektif', 'Yarışmalara eser hazırlığı; 23 Nisan panosu', 'Yıl sonu sergisi için eser tamamlama', 'Yıl sonu sergisi ve değerlendirme'] },
    'Halk oyunları': { dal: ['Halay', 'Zeybek', 'Horon', 'Bar', 'Kaşık oyunları', 'Teke'],
      amac: 'Öğrencilere yöresel halk oyunlarımızı öğretmek, ritim ve koordinasyon becerilerini geliştirmek, kültürel mirasımıza sahip çıkma bilincini kazandırmak.',
      ay: ['Öğrenci seçmeleri, yöre ve oyun tanıtımı', 'Temel adımlar, ritim ve figür çalışmaları', 'Birinci oyunun figürleri; 24 Kasım Öğretmenler Günü gösterisi',
        'Birinci oyunun bütünü ve sahne düzeni', 'Dönem değerlendirmesi, kostüm ve müzik tanıtımı', 'İkinci oyunun figürleri',
        'Sahne düzeni ve geçişler', '23 Nisan gösterisine hazırlık; il/ilçe yarışmaları', '19 Mayıs gösterisi', 'Yıl sonu gösterisi ve değerlendirme'] },
    'Satranç ve akıl oyunları': { dal: ['Satranç', 'Mangala', 'Go', 'Zekâ oyunları'],
      amac: 'Öğrencilerin analitik düşünme, problem çözme, planlama ve odaklanma becerilerini geliştirmek; sabır ve kurallara uyma değerlerini pekiştirmek, turnuvalara hazırlamak.',
      ay: ['Öğrenci seçmeleri, tahta ve taşların tanıtımı, kurallar', 'Taşların hareketleri, şah-mat kavramı', 'Temel matlar ve taktik motifler',
        'Açılış prensipleri; okul içi turnuva', 'Dönem değerlendirmesi, oyun analizi', 'Oyun sonları ve kombinasyonlar',
        'Orta oyun planlaması', 'İl/ilçe turnuvalarına hazırlık', 'Turnuvalar ve oyun analizi', 'Yıl sonu turnuvası ve değerlendirme'] },
    'Bilim ve teknoloji': { dal: ['Kodlama', 'Robotik', 'Bilim deneyleri', 'Matematik', 'Maket ve tasarım', 'TÜBİTAK proje hazırlığı'],
      amac: 'Öğrencilerin bilimsel düşünme, algoritmik düşünme, tasarım ve problem çözme becerilerini geliştirmek; proje ve yarışmalara ürünle katılmalarını sağlamak.',
      ay: ['Öğrenci seçmeleri, çalışma kuralları ve güvenlik', 'Temel kavramlar, basit uygulamalar', 'Algoritma / deney tasarımı çalışmaları',
        'Takım hâlinde küçük projeler', 'Dönem sonu ürün paylaşımı', 'Proje fikri belirleme ve araştırma',
        'Proje geliştirme ve test', 'Yarışmalara / bilim fuarına hazırlık', 'Bilim fuarı ve sunumlar', 'Yıl sonu değerlendirmesi'] },
    'Drama ve tiyatro': { dal: ['Yaratıcı drama', 'Tiyatro', 'Kukla', 'Diksiyon ve sunuculuk', 'Şiir dinletisi'],
      amac: 'Öğrencilerin kendini ifade etme, doğru ve etkili konuşma, empati ve iş birliği becerilerini geliştirmek; okul etkinliklerinde sahne almalarını sağlamak.',
      ay: ['Öğrenci seçmeleri, ısınma ve tanışma oyunları', 'Beden dili, ses ve nefes çalışmaları', '24 Kasım Öğretmenler Günü için kısa skeç',
        'Doğaçlama ve canlandırma', 'Dönem değerlendirmesi, metin seçimi', 'Rol dağılımı ve okuma provaları',
        'Sahne çalışmaları; 18 Mart programı', '23 Nisan gösterisine hazırlık', 'Yıl sonu oyununun provaları', 'Yıl sonu gösterisi ve değerlendirme'] },
    'Kültür ve değerler': { dal: ['Kur’an-ı Kerim', 'Hafızlık hazırlık', 'Siyer', 'Okuma kültürü', 'Yabancı dil konuşma', 'Münazara'],
      amac: 'Öğrencilerin ilgi alanlarına göre bilgi ve becerilerini derinleştirmek, okuma ve konuşma kültürünü geliştirmek, millî ve manevi değerlerimizi pekiştirmek.',
      ay: ['Öğrenci tespiti ve seviye belirleme', 'Temel bilgi ve beceriler', 'Konu ve metin çalışmaları',
        'Uygulama ve tekrar', 'Dönem değerlendirmesi', 'Yeni konu ve metinler',
        'Uygulama ve sunumlar', 'Yarışmalara / programlara hazırlık', 'Program ve yarışmalar', 'Yıl sonu değerlendirmesi'] }
  };
  // Günlük ders saati: seçilen saat aralığından (40 dakikalık ders + 10 dakika teneffüs)
  function egzGunSaat(gs) {
    var m = String(gs || '').match(/(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/); if (!m) return 2;
    var dk = (+m[3] * 60 + +m[4]) - (+m[1] * 60 + +m[2]); return dk > 0 ? Math.max(1, Math.round((dk + 10) / 50)) : 2;
  }
  // Çalışma takvimi: başlangıçtan bitişe seçilen her gün; o ayın çalışmaları sırayla dağıtılır. Okulun kapalı olduğu hafta içi günler (tatil, bayram) atlanır
  function egzTakvim(p, v) {
    var gunAd = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], t = String(v.gunSaat || '').toLocaleLowerCase('tr-TR');
    var sec = gunAd.map(function (g, i) { return new RegExp('(^|[^a-zçğıöşü])' + g.toLocaleLowerCase('tr-TR') + '(?![a-zçğıöşü])').test(t) ? i : -1; }).filter(function (i) { return i >= 0; });
    if (!sec.length || !v.baslangic || !v.bitis || v.bitis < v.baslangic) return [{ b: '', m: '' }];
    var aylar = v.aylar && v.aylar.length ? v.aylar : (EGZ[v.alan] || EGZ.Spor).ay.map(function (m, i) { return { b: AYLAR[i], m: m }; });
    var sayac = {}, out = [], d = new Date(v.baslangic + 'T00:00:00'), saat = Math.max(1, +v.gunlukSaat || 1);
    for (var n = 0; n < 400 && isoG(d) <= v.bitis; n++, d = new Date(d.getTime() + 86400000)) {
      var iso = isoG(d), w = d.getDay();
      if (sec.indexOf(w) < 0) continue;
      if (w !== 0 && w !== 6 && Y.kapaliGun(iso)) continue;
      if (IYEP_RESMI.indexOf(iso) >= 0) continue;
      var mi = d.getMonth() >= 8 ? d.getMonth() - 8 : d.getMonth() + 4; if (mi > 9) continue;
      var ay = aylar[mi] || {}, parca = String(ay.m || '').split(/[;,]\s*|\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!parca.length) parca = [String(ay.m || 'Çalışma')];
      var k = sayac[mi] = (sayac[mi] || 0) + 1;
      var tur = Math.floor((k - 1) / parca.length), ek = ['', ' (uygulama)', ' (tekrar ve pekiştirme)', ' (grup çalışması)', ' (değerlendirme)'];
      var c = parca[(k - 1) % parca.length]; c = c.charAt(0).toLocaleUpperCase('tr-TR') + c.slice(1);
      out.push({ b: tarih(iso) + ' ' + gunAd[w] + ' (' + saat + ' ders saati)', m: c + (tur ? ek[Math.min(tur, 4)] : '') });
    }
    return out.length ? out : [{ b: '', m: '' }];
  }
  function egzAlanV(p) {
    var b = String(p.brans || '') + ' ' + (p.dersler || []).join(' ');
    if (/beden|spor/i.test(b)) return 'Spor'; if (/müzik/i.test(b)) return 'Müzik'; if (/görsel|resim/i.test(b)) return 'Görsel sanatlar';
    if (/bilişim|fen|matematik|teknoloji/i.test(b)) return 'Bilim ve teknoloji'; if (/din|kur|arap|siyer/i.test(b)) return 'Kültür ve değerler';
    if (/türkçe|edebiyat|drama/i.test(b)) return 'Drama ve tiyatro';
    return 'Spor';
  }
  ekle({
    id: 'egzersiz-plan', kat: 'Planlar', ad: 'Egzersiz Çalışma Planı',
    acik: 'Ders dışı egzersiz çalışmaları için yıllık plan ve çalışma takvimi: başlangıç-bitiş tarihi, günler ve saatlere göre hangi gün ne yapılacağı hazır gelir.',
    alanlar: [
      { k: 'alan', l: 'Egzersiz alanı', tip: 'secim', se: Object.keys(EGZ), v: egzAlanV, hatirla: 'egz_alan' },
      { k: 'brans', l: 'Dalı / çalışma adı', tip: 'secim', serbest: true, bagli: ['alan'], se: function (p, v) { return (EGZ[(v && v.alan) || 'Spor'] || EGZ.Spor).dal; }, v: function (p, v) { return (EGZ[v.alan] || EGZ.Spor).dal[0]; }, hatirla: 'egz_dal' },
      { k: 'grup', l: 'Öğrenci grubu (ör. 5-6. sınıflar, küçük erkek)', tip: 'yazi', v: function (p) { var g = []; Y.siniflar(p).forEach(function (x) { var m = x.match(/\d+/); if (m && g.indexOf(m[0]) < 0) g.push(m[0]); }); g.sort(function (a, b) { return a - b; }); return g.length ? (Y.kademeTur(p) === 'okuloncesi' ? g.join(', ') + ' yaş grubu' : g.join(', ') + '. sınıflar') : ''; }, hatirla: 'egz_grup' },
      { k: 'gunSaat', l: 'Çalışma günleri ve saatleri', tip: 'gunsaat', v: 'Salı 15:00-16:20, Perşembe 15:00-16:20', hatirla: 'egz_gun', sor: true, oneri: ['Salı 15:00-16:20, Perşembe 15:00-16:20', 'Cumartesi 10:00-11:20', 'Çarşamba 15:00-16:20'] },
      { k: 'gunlukSaat', l: 'Bir günde kaç ders saati', tip: 'sayi', bagli: ['gunSaat'], v: function (p, v) { return egzGunSaat(v.gunSaat); }, sorma: true },
      { k: 'baslangic', l: 'Çalışma başlangıç tarihi', tip: 'tarih', v: function () { var b = bugun(); return b < '2026-10-01' ? '2026-10-01' : b; } },
      { k: 'bitis', l: 'Çalışma bitiş tarihi', tip: 'tarih', v: '2027-06-11' },
      { k: 'yer', l: 'Çalışma yeri', tip: 'yazi', bagli: ['alan'], v: function (p, v) { return { 'Spor': 'Okul spor salonu / bahçesi', 'Müzik': 'Müzik sınıfı', 'Görsel sanatlar': 'Görsel sanatlar atölyesi', 'Bilim ve teknoloji': 'Bilişim teknolojileri sınıfı / fen laboratuvarı' }[v.alan] || 'Okul çok amaçlı salonu'; } },
      { k: 'amac', l: 'Amaç', tip: 'metin', bagli: ['alan'], v: function (p, v) { return (EGZ[v.alan] || EGZ.Spor).amac; } },
      { k: 'aylar', l: 'Aylara göre çalışmalar', tip: 'maddeler', baslikEtiketi: 'Ay', bagli: ['alan'], v: function (p, v) {
        var m = (EGZ[v.alan] || EGZ.Spor).ay; return AYLAR.map(function (a, i) { return { b: a, m: m[i] || '' }; });
      } },
      { k: 'takvim', l: 'Çalışma takvimi (hangi gün ne yapılacak; günler ve tarihlerden hazır gelir)', tip: 'maddeler', baslikEtiketi: 'Tarih', bagli: ['alan', 'aylar', 'gunSaat', 'gunlukSaat', 'baslangic', 'bitis'], v: egzTakvim, sorma: true },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.brans, '') + ' egzersiz çalışma planı') },
        bilgiTablosu([['Egzersiz alanı', bos(v.alan)], ['Dalı', bos(v.brans)], ['Öğrenci grubu', bos(v.grup)], ['Çalışma günleri / saatleri', bos(v.gunSaat)], ['Çalışma yeri', bos(v.yer)], ['Sorumlu öğretmen', bos(p.ogretmen)]]),
        { t: 'bas2', m: 'AMAÇ' }, { t: 'p', m: bos(v.amac) },
        maddeTablosu(['Ay', 'Çalışmalar'], v.aylar),
        { t: 'bas2', m: 'ÇALIŞMA TAKVİMİ (' + tarih(v.baslangic) + ' - ' + tarih(v.bitis) + ')' },
        maddeTablosu(['Tarih', 'Yapılacak çalışma'], v.takvim),
        ogretmenImza(p), Y.onay(p, v.tarih)
      ];
    }
  });

  // ================= BELİRLİ GÜN VE HAFTALAR =================
  function BG() { return window.BELIRLI_GUNLER || []; }
  function bgBul(ad) { return BG().filter(function (g) { return g.ad === ad; })[0] || BG()[0] || { ad: '', t: 'gun', a: '' }; }
  function bgSiradaki() {
    var b = Y.bugun(), l = BG().filter(function (g) { return (g.s || g.d) >= b; });
    return (l[0] || BG()[0] || {}).ad || '';
  }
  function bgProgram(g, tur) {
    if (/rapor|tutanak/i.test(tur) && g.t !== 'bayram' && g.t !== 'anma') return [
      g.ad + ' kapsamında okulumuzda planlanan etkinlikler gerçekleştirildi.',
      'Okul ve sınıf panoları hazırlandı.',
      'Günün anlam ve önemi hakkında öğrencilere bilgi verildi.',
      'Sınıflarda konuyla ilgili etkinlik ve tartışmalar yapıldı.',
      'Afiş, resim, şiir ve kompozisyon çalışmaları sergilendi.',
      'Etkinliklere öğrencilerin istekli katılımı sağlandı.'].join('\n');
    if (/rapor|tutanak/i.test(tur)) return [
      g.ad + ' kapsamında okulumuzda planlanan etkinlikler gerçekleştirildi.',
      'Program saygı duruşu ve İstiklâl Marşı ile başladı.',
      'Günün anlam ve önemini belirten konuşma yapıldı.',
      'Öğrencilerin hazırladığı şiir, kompozisyon ve gösteriler sunuldu.',
      'Sınıflarda konuyla ilgili etkinlikler yapıldı; okul panosu hazırlandı.',
      'Etkinliklere öğrencilerin istekli katılımı sağlandı.'].join('\n');
    if (g.t === 'bayram') return ['Saygı duruşu ve İstiklâl Marşı', 'Günün anlam ve önemini belirten konuşma', 'Öğrencilerin hazırladığı şiirlerin okunması', 'Koro, halk oyunları ve öğrenci gösterileri', 'Resim, şiir ve kompozisyon çalışmalarında dereceye giren öğrencilerin ödüllendirilmesi', 'Kapanış'].join('\n');
    if (g.t === 'anma') return [/Atatürk Haftası/.test(g.ad) ? 'Saat 09.05’te saygı duruşu ve İstiklâl Marşı (bayrak yarıya indirilir)' : 'Saygı duruşu ve İstiklâl Marşı', 'Günün anlam ve önemini belirten konuşma', 'Şiirlerin okunması', 'Konuyla ilgili kısa film veya sunum gösterimi', 'Okul panosunun hazırlanması', 'Kapanış'].join('\n');
    return ['Okul ve sınıf panolarının hazırlanması', 'Haftanın / günün anlam ve önemini belirten konuşma veya sunum', 'Sınıflarda konuyla ilgili etkinlik ve tartışma', 'Afiş, resim, şiir ve kompozisyon çalışmaları', 'Öğrenci ürünlerinin sergilenmesi'].join('\n');
  }
  ekle({
    id: 'belirli-gun', kat: 'Belirli Gün ve Haftalar', ad: 'Belirli Gün ve Hafta Evrakı',
    acik: 'Belirli gün veya haftayı seç: kutlama/anma programı, etkinlik planı ya da etkinlik raporu; anlam ve önemi, amaç ve program akışı dolu gelir.',
    uyari: function (v) { return /rapor/i.test(v.tur || '') && v.gunu && v.gunu > bugun() ? 'Etkinlik henüz yapılmadı (' + tarih(v.gunu) + '). Rapor etkinlikten sonra hazırlanır; belge tarihi etkinlik günü olarak ayarlandı.' : null; },
    alanlar: [
      { k: 'gun', l: 'Belirli gün / hafta', tip: 'secim', se: function () { return BG().map(function (g) { return g.ad; }); }, v: bgSiradaki },
      { k: 'tur', l: 'Belge türü', tip: 'secim', se: ['Kutlama / anma programı', 'Etkinlik planı', 'Etkinlik raporu (tutanak)'], v: 'Kutlama / anma programı' },
      { k: 'gunu', l: 'Etkinlik tarihi', tip: 'tarih', bagli: ['gun'], v: function (p, v) { var g = bgBul(v.gun), d = g.d; return d ? Y.okulGunu(d, g.t === 'bayram' || g.t === 'anma' ? -1 : 1) : bugun(); } },
      { k: 'yer', l: 'Yeri', tip: 'yazi', bagli: ['gun'], v: function (p, v) { var t = bgBul(v.gun).t; return t === 'bayram' || t === 'anma' ? 'Okul bahçesi / çok amaçlı salon' : 'Sınıflar ve okul panosu'; } },
      { k: 'katilim', l: 'Katılan sınıflar', tip: 'metin', sinifDugme: true, ipucu: 'Sınıfa dokun ya da her satıra bir sınıf yaz', v: function (p) { return Y.siniflar(p).join('\n') || 'Tüm sınıflar'; } },
      { k: 'sorumlu', l: 'Sorumlu öğretmenler (her satıra "Ad Soyad - Branş")', tip: 'metin', v: function (p) { return bos(p.ogretmen, '..............................') + ' - ' + bos(p.brans, '') + ' Öğretmeni'; } },
      { k: 'anlam', l: 'Anlam ve önemi', tip: 'metin', bagli: ['gun'], v: function (p, v) { return bgBul(v.gun).a; } },
      { k: 'amac', l: 'Amaç', tip: 'metin', bagli: ['gun'], v: function (p, v) {
        var t = bgBul(v.gun).t;
        return t === 'bayram' ? 'Öğrencilerde millî bilinç, Atatürk sevgisi ve vatanseverlik duygularını geliştirmek; bayram coşkusunu birlikte yaşamak.'
          : t === 'anma' ? 'Öğrencilerin tarihî olayların anlam ve önemini kavramalarını, millî ve manevi değerlere bağlılıklarını güçlendirmek.'
            : 'Öğrencilerde ' + bgBul(v.gun).ad.replace(/\s*\(.*\)/, '') + ' konusunda farkındalık oluşturmak, bilgi ve duyarlılık kazandırmak.';
      } },
      { k: 'akis', l: 'Program akışı / yapılanlar (her satıra bir)', tip: 'metin', bagli: ['gun', 'tur'], v: function (p, v) { return bgProgram(bgBul(v.gun), v.tur || ''); } },
      { k: 'degerler', l: 'İlişkili değerler', tip: 'yazi', bagli: ['gun'], v: function (p, v) { var t = bgBul(v.gun).t; return t === 'bayram' || t === 'anma' ? 'D19. Vatanseverlik, D14. Saygı, D16. Sorumluluk' : 'D16. Sorumluluk, D5. Duyarlılık, D20. Yardımseverlik'; } },
      { k: 'ogrSayi', l: 'Katılan öğrenci sayısı', tip: 'sayi', v: '', goster: function (v) { return /rapor/i.test(v.tur || ''); } },
      { k: 'sonuc', l: 'Değerlendirme', tip: 'metin', bagli: ['gun', 'tur'], goster: function (v) { return /rapor/i.test(v.tur || ''); }, v: function (p, v) {
        var g = bgBul(v.gun);
        return g.t === 'anma' ? 'Anma programı saygı duruşu ve İstiklal Marşı ile başlamış, plana uygun şekilde tamamlanmıştır. Öğrenciler programa saygı ve duyarlılıkla katılmış, günün anlam ve önemini kavramışlardır.'
          : g.t === 'bayram' ? 'Kutlama programı İstiklal Marşı ile başlamış, plana uygun şekilde coşkuyla tamamlanmıştır. Öğrenciler şiir, gösteri ve etkinliklere istekle katılmıştır.'
            : g.ad.replace(/\s*\(.*\)/, '') + ' kapsamında sınıflarda bilgilendirme yapılmış, pano ve etkinlikler hazırlanmıştır. Öğrencilerin konuya ilişkin farkındalığının arttığı gözlenmiştir.';
      } },
      { k: 'tarih', l: 'Belge tarihi', tip: 'tarih', bagli: ['tur', 'gunu'], v: function (p, v) { var b = bugun(); return /rapor/i.test(v.tur || '') && v.gunu && v.gunu > b ? v.gunu : b; } }
    ],
    olustur: function (v, p) {
      var g = bgBul(v.gun), rapor = /rapor/i.test(v.tur || ''), prog = /program/i.test(v.tur || '');
      var baslik = g.ad + (rapor ? (g.t === 'anma' ? ' anma töreni tutanağı' : g.t === 'bayram' ? ' kutlama töreni tutanağı' : ' etkinlik raporu') : prog ? (g.t === 'anma' ? ' anma programı' : g.t === 'bayram' ? ' kutlama programı' : ' etkinlik programı') : ' etkinlik planı');
      var akis = satirlar(v.akis);
      var bl = [
        { t: 'baslik', m: Y.ustBaslik(p, baslik) },
        bilgiTablosu([['Belirli gün / hafta', g.ad + (g.kural ? ' (' + g.kural + ')' : '')], ['Tarih', tarih(v.gunu)], ['Yeri', bos(v.yer)], ['Katılan sınıflar', bos(v.katilim)]].concat(rapor && v.ogrSayi ? [['Katılan öğrenci sayısı', v.ogrSayi]] : []).concat([['İlişkili değerler', bos(v.degerler)]])),
        { t: 'bas2', m: 'ANLAM VE ÖNEMİ' }, { t: 'p', m: bos(v.anlam) },
        { t: 'bas2', m: 'AMAÇ' }, { t: 'p', m: bos(v.amac) },
        { t: 'bas2', m: rapor ? 'YAPILAN ÇALIŞMALAR' : 'PROGRAM AKIŞI' }
      ];
      if (rapor) bl.push({ t: 'liste', m: akis }, { t: 'bas2', m: 'DEĞERLENDİRME' }, { t: 'p', m: bos(v.sonuc) });
      else { var rows = [['Sıra', 'Etkinlik']]; akis.forEach(function (a, i) { rows.push([String(i + 1), a]); }); bl.push({ t: 'tablo', bas: true, g: [10, 90], s: rows }); }
      bl.push({ t: 'imza', k: Y.kisiler(v.sorumlu, 'Öğretmen'), kolon: 3 }, Y.onay(p, v.tarih));
      return bl;
    }
  });

  // ================= ADAY ÖĞRETMEN =================
  ekle({
    id: 'aday-gozlem', kat: 'Aday Öğretmenlik', ad: 'Ders Gözlem Formu',
    acik: 'Aday öğretmenin danışman öğretmeni / başka öğretmenleri gözlemlediği veya gözlendiği dersler için.',
    alanlar: [
      { k: 'gozlenen', l: 'Gözlenen öğretmen', tip: 'yazi', v: '' },
      { k: 'gozlemci', l: 'Gözlemci', tip: 'yazi', v: function (p) { return p.ogretmen || ''; } },
      { k: 'ders', l: 'Ders / sınıf', tip: 'yazi', v: '' },
      { k: 'gunu', l: 'Gözlem tarihi', tip: 'tarih', v: bugun },
      { k: 'konu', l: 'Konu / öğrenme çıktısı', tip: 'yazi', v: '' },
      { k: 'olcutler', l: 'Gözlem ölçütleri (başlık: ölçüt, açıklama: gözlem notu)', tip: 'maddeler', baslikEtiketi: 'Ölçüt', v: [
        'Derse giriş ve dikkat çekme', 'Öğrenme çıktılarının paylaşılması', 'Öğrencilerin aktif katılımı', 'Yöntem-teknik ve materyal kullanımı',
        'Beceri ve değerlerle ilişkilendirme', 'Farklılaştırma', 'Sınıf yönetimi ve iletişim', 'Zaman yönetimi', 'Ölçme-değerlendirme ve dönüt', 'Dersin kapanışı'
      ].map(function (b) { return { b: b, m: '' }; }) },
      { k: 'genel', l: 'Genel değerlendirme ve öneriler', tip: 'metin', v: '', ipucu: 'Gözlemden sonra kendi değerlendirmeni yaz.' }
    ],
    olustur: function (v, p) {
      var rows = [['Ölçüt', 'Gözlem Notu']];
      (v.olcutler || []).forEach(function (m) { rows.push([m.b, m.m || '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'aday öğretmen ders gözlem formu') },
        bilgiTablosu([['Gözlenen öğretmen', bos(v.gozlenen)], ['Gözlemci', bos(v.gozlemci)], ['Ders / sınıf', bos(v.ders)], ['Tarih', tarih(v.gunu)], ['Konu', bos(v.konu)]]),
        { t: 'tablo', bas: true, g: [40, 60], s: rows },
        { t: 'bas2', m: 'GENEL DEĞERLENDİRME' }, { t: 'p', m: bos(v.genel) },
        { t: 'imza', k: [{ ad: bos(v.gozlemci, ''), unvan: 'Gözlemci' }, { ad: bos(v.gozlenen, ''), unvan: 'Gözlenen Öğretmen' }], kolon: 2 }
      ];
    }
  });

  ekle({
    id: 'aday-etkinlik', kat: 'Aday Öğretmenlik', ad: 'Aday Öğretmen Etkinlik Raporu',
    acik: 'Aday öğretmen yetiştirme programındaki okul içi / okul dışı etkinliklerin raporu.',
    alanlar: [
      { k: 'etkinlik', l: 'Etkinliğin adı', tip: 'yazi', v: '' },
      { k: 'tur', l: 'Etkinlik türü', tip: 'secim', se: ['Okul içi etkinlik', 'Okul dışı etkinlik', 'Ders dışı etkinlik', 'Hizmet içi eğitim'], v: 'Okul içi etkinlik' },
      { k: 'gunu', l: 'Etkinlik tarihi', tip: 'tarih', v: bugun },
      { k: 'danisman', l: 'Danışman öğretmen', tip: 'yazi', v: '' },
      { k: 'amac', l: 'Etkinliğin amacı', tip: 'metin', bagli: ['tur'], v: function (p, v) { return { 'Okul içi etkinlik': 'Okulun işleyişini, yönetim süreçlerini ve okul içi iş birliğini yakından tanımak.', 'Okul dışı etkinlik': 'Okul dışı öğrenme ortamlarını ve kurumları tanıyarak öğretim süreçlerinde kullanma becerisi kazanmak.', 'Ders dışı etkinlik': 'Sosyal etkinlikler ve öğrenci kulüpleri aracılığıyla öğrencilerle ders dışında etkili iletişim kurmak.', 'Hizmet içi eğitim': 'Mesleki bilgi ve becerileri güncel gelişmeler doğrultusunda geliştirmek.' }[v.tur] || ''; } },
      { k: 'yapilan', l: 'Yapılanlar', tip: 'metin', v: 'Danışman öğretmen rehberliğinde etkinlik planlandı ve uygulandı.\nEtkinlik süreci gözlemlenerek notlar alındı.\nEtkinlik sonunda danışman öğretmenle değerlendirme görüşmesi yapıldı.' },
      { k: 'kazanim', l: 'Mesleki gelişime katkısı', tip: 'metin', v: 'Etkinlik, öğretmenlik mesleğinin uygulama boyutunu tanımama, planlama ve iletişim becerilerimi geliştirmeme katkı sağlamıştır.' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'aday öğretmen etkinlik raporu') },
        bilgiTablosu([['Aday öğretmen', bos(p.ogretmen)], ['Branşı', bos(p.brans)], ['Etkinlik', bos(v.etkinlik)], ['Türü', bos(v.tur)], ['Tarih', tarih(v.gunu)], ['Danışman öğretmen', bos(v.danisman)]]),
        { t: 'bas2', m: 'AMAÇ' }, { t: 'p', m: bos(v.amac) },
        { t: 'bas2', m: 'YAPILANLAR' }, { t: 'p', m: bos(v.yapilan) },
        { t: 'bas2', m: 'MESLEKİ GELİŞİME KATKISI' }, { t: 'p', m: bos(v.kazanim) },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Aday Öğretmen' }, { ad: bos(v.danisman, ''), unvan: 'Danışman Öğretmen' }], kolon: 2 }
      ];
    }
  });

  // ================= REHBERLİK ARAÇLARI =================
  ekle({
    id: 'ogrenci-bilgi', kat: 'Rehberlik Araçları', ad: 'Öğrenci Bilgi Formu',
    acik: 'Sene başında öğrenciyi tanımak için doldurulan form. Boş çıktı alıp öğrenciye/veliye de doldurtabilirsin.',
    alanlar: [
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', v: sinifV },
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı (boş bırakırsan boş form çıkar)', tip: 'yazi', v: '' },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var s = function (a) { return [a, '']; };
      return [
        { t: 'baslik', m: Y.ustBaslik(p, 'öğrenci bilgi formu') },
        { t: 'tablo', solBaslik: true, g: [40, 60], s: [['Adı soyadı', v.ogrenci || ''], ['Sınıfı / numarası', bos(v.sinif, '')], s('Doğum yeri ve tarihi'), s('Adres'),
          s('Anne adı, mesleği, telefonu'), s('Baba adı, mesleği, telefonu'), s('Anne-baba birlikte mi?'), s('Kardeş sayısı / kaçıncı çocuk'),
          s('Kendine ait odası var mı?'), s('Sürekli bir hastalığı / kullandığı ilaç'), s('Sevdiği dersler'), s('Zorlandığı dersler'),
          s('Hobileri ve ilgi alanları'), s('Gelecekte yapmak istediği meslek'), s('Okul dışında katıldığı kurslar / etkinlikler'), s('Eklemek istedikleri')] },
        { t: 'imza', k: [{ ad: v.ogrenci || '', unvan: 'Öğrenci' }, { ad: '', unvan: 'Veli' }, { ad: bos(p.ogretmen, ''), unvan: Y.kademeTur(p) === 'ilkokul' ? 'Sınıf Öğretmeni' : 'Sınıf Rehber Öğretmeni' }], kolon: 3 }
      ];
    }
  });

  ekle({
    id: 'risk-haritasi', kat: 'Rehberlik Araçları', ad: 'Sınıf Risk Haritası',
    acik: 'Sınıf rehber öğretmeninin Kasım ayında rehberlik servisine verdiği risk haritası. Gizlidir, yalnızca rehberlik servisiyle paylaşın.',
    alanlar: [
      { k: 'sinif', l: 'Sınıfı', tip: 'sinif', v: sinifV },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun },
      { k: 'alanlar', l: 'Risk alanları (başlık: alan, açıklama: öğrenci no/ad, her satıra bir)', tip: 'maddeler', baslikEtiketi: 'Risk alanı', v: [
        'Akademik başarısızlık', 'Devamsızlık', 'Parçalanmış aile / ebeveyn kaybı', 'Ekonomik yetersizlik', 'Sürekli hastalık / engel',
        'Uyum ve davranış sorunları', 'Akran zorbalığı (mağdur / uygulayan)', 'Madde kullanımı şüphesi', 'Dijital bağımlılık', 'İhmal ve istismar şüphesi', 'Diğer'
      ].map(function (b) { return { b: b, m: '' }; }) }
    ],
    olustur: function (v, p) {
      var rows = [['Risk Alanı', 'Öğrenciler', 'Sayı']];
      (v.alanlar || []).forEach(function (m) { var o = satirlar(m.m); rows.push([m.b, o.join('\n'), o.length ? String(o.length) : '']); });
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.sinif, '') + ' sınıfı risk haritası (gizlidir)') },
        { t: 'tablo', bas: true, g: [32, 56, 12], s: rows }, ogretmenImza(p, 'Sınıf Rehber Öğretmeni')
      ];
    }
  });

  // Derse göre dereceli puanlama ölçütleri (toplam 100)
  var OLCUT = [
    [/matematik/i, [['Problemi anlama ve strateji seçme', 25], ['İşlemlerin doğruluğu', 25], ['Matematiksel dil, sembol ve gösterim', 20], ['Çözümü gerekçelendirme ve kontrol etme', 15], ['Düzen ve zamanında teslim', 15]]],
    [/türk dili|türkçe|edebiyat/i, [['İçeriğin konuya uygunluğu ve zenginliği', 25], ['Giriş, gelişme ve sonuç düzeni', 20], ['Yazım ve noktalama', 20], ['Söz varlığı ve anlatım', 20], ['Düzen ve zamanında teslim', 15]]],
    [/fen|fizik|kimya|biyoloji/i, [['Araştırma sorusu ve hipotez', 20], ['Deney düzeneği ve güvenlik kuralları', 20], ['Gözlem ve veri kaydı', 20], ['Verileri yorumlama ve sonuç çıkarma', 25], ['Sunum ve zamanında teslim', 15]]],
    [/sosyal|tarih|inkılap|coğrafya|hayat bilgisi/i, [['Konuyu doğru ve eksiksiz ele alma', 25], ['Kaynak ve kanıt kullanımı', 20], ['Zaman ve mekân ilişkisi kurma', 20], ['Kendi yorumunu gerekçelendirme', 20], ['Sunum ve zamanında teslim', 15]]],
    [/ingilizce|almanca|arapça|fransızca|rusça|ispanyolca|italyanca|japonca|çince/i, [['Kelime bilgisi', 20], ['Dil yapılarının doğru kullanımı', 25], ['Anlaşılırlık ve akıcılık', 25], ['Telaffuz ve yazım', 15], ['Görev talimatına uyma ve teslim', 15]]],
    [/beden|spor|oyun/i, [['Hareket tekniğinin doğruluğu', 30], ['Kurallara ve güvenliğe uyma', 20], ['Takım çalışması ve fair play', 20], ['Kondisyon ve süreklilik', 15], ['Derse hazırlık ve katılım', 15]]],
    [/görsel|resim|sanat/i, [['Konuya uygunluk', 20], ['Teknik ve malzeme kullanımı', 25], ['Kompozisyon ve renk', 20], ['Özgünlük ve yaratıcılık', 20], ['Temizlik ve teslim', 15]]],
    [/müzik/i, [['Ritim ve tempo', 25], ['Ses / çalgı tekniği', 25], ['Eseri doğru seslendirme', 20], ['Toplulukla uyum', 15], ['Derse hazırlık ve katılım', 15]]],
    [/bilişim|kodlama|yazılım|teknoloji|robotik|yapay/i, [['Problemi çözümleme ve algoritma', 25], ['Kod / ürünün çalışması', 25], ['Verimli ve düzenli çözüm', 20], ['Dijital etik ve güvenlik', 15], ['Sunum ve zamanında teslim', 15]]],
    [/din|ahlak|kur.an|siyer|peygamber/i, [['Konuyu doğru ve eksiksiz ele alma', 25], ['Ayet, hadis ve kaynaklara doğru başvurma', 20], ['Değerlerle ilişkilendirme', 20], ['Kendi yorumunu gerekçelendirme', 20], ['Sunum ve zamanında teslim', 15]]]
  ];
  function olcutlerDers(d) {
    for (var i = 0; i < OLCUT.length; i++) if (OLCUT[i][0].test(d || '')) return OLCUT[i][1].map(function (x) { return { b: x[0], m: String(x[1]) }; });
    return [{ b: 'Konuyu doğru ve eksiksiz ele alma', m: '25' }, { b: 'Araştırma ve kaynak kullanımı', m: '20' }, { b: 'Yaratıcılık ve özgünlük', m: '20' }, { b: 'Sunum / görsel düzen', m: '15' }, { b: 'Zamanında teslim ve sorumluluk', m: '20' }];
  }
  ekle({
    id: 'surec-olcek', kat: 'Sınıf İşlemleri', ad: 'Süreç Değerlendirme Ölçeği (Dereceli Puanlama Anahtarı)',
    acik: 'Performans görevi, proje veya süreç değerlendirmesi için ölçütlü dereceli puanlama anahtarı.',
    alanlar: [
      { k: 'ders', l: 'Ders', tip: 'yazi', v: dersEs },
      { k: 'sinif', l: 'Sınıf', tip: 'sinif', v: sinifV },
      { k: 'gorev', l: 'Görevin / etkinliğin adı', tip: 'yazi', v: '' },
      { k: 'olcutler', l: 'Ölçütler (başlık: ölçüt, açıklama: puan)', tip: 'maddeler', baslikEtiketi: 'Ölçüt', bagli: ['ders'], v: function (p, v) { return olcutlerDers(v.ders); } },
      { k: 'ogrenciler', l: 'Öğrenciler (her satıra bir, isteğe bağlı)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return Y.ogrenciSatirlari(v.sinif); } },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var o = v.olcutler || [], ogr = satirlar(v.ogrenciler);
      var bl = [{ t: 'baslik', m: Y.ustBaslik(p, dersBaslik(v.ders) + ' ' + bos(v.gorev, '') + ' değerlendirme ölçeği') },
        bilgiTablosu([['Ders', bos(v.ders)], ['Sınıf', bos(v.sinif)], ['Görev / etkinlik', bos(v.gorev)], ['Tarih', tarih(v.tarih)]])];
      var t = 0, rows = [['Ölçüt', 'Puan', 'Çok iyi', 'İyi', 'Orta', 'Geliştirilmeli']];
      o.forEach(function (m) { t += parseFloat(m.m) || 0; rows.push([m.b, m.m || '', '', '', '', '']); });
      rows.push(['TOPLAM', String(t), '', '', '', '']);
      bl.push({ t: 'tablo', bas: true, g: [33, 9, 13, 13, 13, 19], s: rows }); // "Geliştirilmeli" sütunu dar kalıp kelime bölünmesin
      if (ogr.length) {
        var h = ['Öğrenci'].concat(o.map(function (m, i) { return 'Ö' + (i + 1); })).concat(['Toplam']);
        var r2 = [h]; ogr.forEach(function (s) { var r = [s]; for (var i = 0; i <= o.length; i++) r.push(''); r2.push(r); });
        bl.push({ t: 'bas2', m: 'ÖĞRENCİ PUAN ÇİZELGESİ (Ö = ölçüt)' }, { t: 'tablo', bas: true, s: r2, sz: 18 });
      }
      bl.push(ogretmenImza(p));
      return bl;
    }
  });

  // ================= TAKVİM VE DİĞER =================
  ekle({
    id: 'mufettis', kat: 'Takvim ve Diğer', ad: 'Müfettiş Geliyor: Evrak Kontrol Listesi',
    acik: 'Denetim öncesi öğretmen dosyasında bulunması gereken evrakların kontrol listesi.',
    alanlar: [
      { k: 'liste', l: 'Evraklar (başlık: evrak, açıklama: durum / not)', tip: 'maddeler', baslikEtiketi: 'Evrak', v: function (p) {
        // Durum, Evraklarım'daki gerçek kayıtlardan hesaplanır; hazırlanmamış evrak "Hazır" görünmez
        var B = (window.App && App.belgeler) ? App.belgeler() : [];
        var say = function (ids) { return B.filter(function (b) { return ids.indexOf(b.sablon) >= 0; }).length; };
        var durum = function (ids, yoksa) { var n = say(ids); return n ? 'Hazır (' + n + ' belge)' : (yoksa || 'Eksik'); };
        var kucuk = Y.kademeKucuk(p), oo = Y.kademeTur(p) === 'okuloncesi';
        var yp = (function () {
          var gerek = [], var_ = {};
          B.filter(function (b) { return b.sablon === 'yillik-plan'; }).forEach(function (b) { var_[(App.dersEslestir(b.degerler.ders) || '') + '|' + ((String(b.degerler.sinif).match(/\d+/) || [''])[0])] = 1; });
          var dersler = App.benimDerslerim ? App.benimDerslerim() : [], pg = Y.siniflar(p).map(function (x) { return (x.match(/\d+/) || [''])[0]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
          dersler.forEach(function (d) { var ds = App.dersSiniflari ? App.dersSiniflari(d).map(String) : pg, gs = pg.filter(function (g) { return ds.indexOf(g) >= 0; }); (gs.length ? gs : pg).forEach(function (g) { gerek.push(App.dersEslestir(d) + '|' + g); }); });
          gerek = gerek.filter(function (k, i, a) { return a.indexOf(k) === i; }); // aynı ders iki kez yazılmaz
          var eks = gerek.filter(function (k) { return !var_[k]; });
          if (!gerek.length) return durum(['yillik-plan']);
          return eks.length ? 'Eksik: ' + eks.map(function (k) { var x = k.split('|'); return x[0] + ' ' + x[1] + '. sınıf'; }).join(', ') : 'Hazır (' + gerek.length + ' plan)';
        })();
        // Zümre: her toplantı ayrı sayılır; yalnız biri varken hepsi "Hazır" görünmez
        var zDon = Y.kademeLise(p) ? ['Sene başı', '1. dönem (Kasım)', '2. dönem başı', '2. dönem (Nisan)', 'Sene sonu'] : ['Sene başı', '2. dönem başı', 'Sene sonu'];
        var zVar = B.filter(function (b) { return b.sablon === 'zumre'; }).map(function (b) { return String((b.degerler || {}).donem || ''); });
        var zH = zDon.filter(function (d) { return zVar.indexOf(d) >= 0; }), zE = zDon.filter(function (d) { return zVar.indexOf(d) < 0; });
        var zumreDurum = !zH.length ? 'Eksik' : !zE.length ? 'Hazır (' + zH.length + ' tutanak)' : 'Hazır: ' + zH.join(', ') + ' · Eksik: ' + zE.join(', ');
        var prog = App.oku ? App.oku('oe_program', null) : null, progVar = prog && prog.hucre && Object.keys(prog.hucre).some(function (k) { return String(prog.hucre[k] || '').trim(); });
        var a = [
          oo ? ['Aylık eğitim planları (okul öncesi)', durum(['oo-aylik-plan'])] : ['Yıllık planlar (tüm dersler/sınıflar)', yp],
          ['Zümre toplantı tutanakları (' + zDon.join(', ').toLocaleLowerCase('tr-TR') + ')', zumreDurum],
          kucuk ? null : ['Şube öğretmenler kurulu tutanakları', durum(['sok'])],
          ['Veli toplantısı tutanakları ve katılım listeleri', durum(['veli-toplanti', 'veli-katilim'])],
          ['Veli ve öğrenci görüşme formları', durum(['veli-gorusme', 'ogrenci-gorusme'], 'Görüşme yapıldıysa ekle')],
          ['Sınıf rehberlik planı ve yıl sonu raporu', p.rehberSinif || kucuk ? durum(['rehberlik-plan', 'rehberlik-rapor']) : 'Rehber sınıfı yok'],
          ['Kulüp yıllık planı, tutanaklar ve yıl sonu raporu', durum(['kulup-plan', 'kulup-liste', 'kulup-toplanti', 'kulup-aylik', 'kulup-rapor'])],
          kucuk ? null : ['Ortak sınav analizleri', (App.oku && (App.oku('oe_sinav', []) || []).length) ? 'Hazır' : 'Eksik'],
          oo ? null : ['Performans görevi / proje ölçekleri ve puanları', durum(['surec-olcek'], 'Kontrol et')],
          ['Süreç değerlendirme ölçekleri', durum(['surec-olcek'])],
          ['BEP dosyaları (kaynaştırma öğrencisi varsa)', durum(['bep-plan'], 'Kaynaştırma öğrencisi varsa hazırla')],
          kucuk ? null : ['DYK planı ve yoklamaları (kurs varsa)', durum(['dyk-plan'], 'Kurs varsa hazırla')],
          ['e-Okul ders defteri işlemleri güncel', 'e-Okul’dan kontrol et'],
          ['Belirli gün ve haftalar etkinlik kayıtları', durum(['belirli-gun'])],
          ['Nöbet çizelgesi ve ders programı', progVar || say(['nobet-cizelgesi']) ? 'Hazır' : 'Eksik']
        ].filter(Boolean);
        if (Y.kademeKucuk(p)) a.push(['Okuma-yazma takip / İYEP evrakları', durum(['iyep-plan', 'iyep-ders-plan', 'iyep-veli-izin'], 'İYEP sınıfı varsa hazırla')]);
        if (Y.kademeTur(p) === 'okuloncesi') a.push(['Gelişim / beceri edinim raporları (okul öncesi)', durum(['oo-beceri-raporu'])]);
        return a.map(function (x) { return { b: x[0], m: x[1] }; });
      } },
      { k: 'tarih', l: 'Tarih', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Evrak', 'Durum / Not']];
      (v.liste || []).forEach(function (m, i) { rows.push([String(i + 1), m.b, m.m || '']); });
      return [{ t: 'baslik', m: Y.ustBaslik(p, 'öğretmen evrak kontrol listesi') }, { t: 'tablo', bas: true, g: [8, 62, 30], s: rows }, ogretmenImza(p)];
    }
  });

  ekle({
    id: 'proje-asistani', kat: 'Takvim ve Diğer', ad: 'Proje Asistanı (TÜBİTAK / eTwinning Proje Taslağı)',
    acik: 'TÜBİTAK 4006 bilim fuarı, 2204 araştırma projesi veya eTwinning için proje önerisi taslağı.',
    alanlar: [
      { k: 'tur', l: 'Proje türü', tip: 'secim', serbest: true, se: ['TÜBİTAK 4006 Bilim Fuarı', 'TÜBİTAK 2204 Araştırma Projesi', 'eTwinning Projesi', 'Okul projesi'], v: 'TÜBİTAK 4006 Bilim Fuarı' },
      { k: 'ad', l: 'Projenin adı', tip: 'yazi', v: '' },
      { k: 'alan', l: 'Proje alanı / konusu', tip: 'yazi', v: '' },
      { k: 'ogrenciler', l: 'Proje öğrencileri', tip: 'metin', v: '' },
      { k: 'problem', l: 'Problem / araştırma sorusu', tip: 'metin', v: '' },
      { k: 'amac', l: 'Amaç', tip: 'metin', v: '' },
      { k: 'yontem', l: 'Yöntem (yapılacak çalışmalar)', tip: 'metin', v: '' },
      { k: 'takvim', l: 'Çalışma takvimi', tip: 'maddeler', baslikEtiketi: 'Tarih / ay', v: [{ b: 'Ay 1', m: 'Literatür taraması, planlama' }, { b: 'Ay 2', m: 'Veri toplama / deney' }, { b: 'Ay 3', m: 'Analiz, rapor ve sunum' }] },
      { k: 'beklenen', l: 'Beklenen sonuçlar', tip: 'metin', v: '' },
      { k: 'kaynaklar', l: 'Kaynaklar', tip: 'metin', v: '' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: Y.ustBaslik(p, bos(v.tur, '').replace('eTwinning', 'ETWINNING').replace(/ projesi$/i, '') + ' proje taslağı') },
        bilgiTablosu([['Projenin adı', bos(v.ad)], ['Alan / konu', bos(v.alan)], ['Danışman öğretmen', bos(p.ogretmen)], ['Öğrenciler', bos(v.ogrenciler)]]),
        { t: 'bas2', m: 'PROBLEM' }, { t: 'p', m: bos(v.problem) }, { t: 'bas2', m: 'AMAÇ' }, { t: 'p', m: bos(v.amac) },
        { t: 'bas2', m: 'YÖNTEM' }, { t: 'p', m: bos(v.yontem) },
        maddeTablosu(['Zaman', 'Çalışmalar'], v.takvim),
        { t: 'bas2', m: 'BEKLENEN SONUÇLAR' }, { t: 'p', m: bos(v.beklenen) }, { t: 'bas2', m: 'KAYNAKLAR' }, { t: 'p', m: bos(v.kaynaklar) }
      ];
    }
  });

  ekle({
    id: 'nobet-cizelgesi', kat: 'Diğer Evraklar', ad: 'Nöbet Çizelgesi',
    acik: 'Haftalık öğretmen nöbet çizelgesi (nöbetçi müdür yardımcısı / idare için).',
    alanlar: [
      { k: 'yerler', l: 'Nöbet yerleri (virgülle)', tip: 'yazi', v: 'Bahçe, 1. kat, 2. kat, Kantin' },
      { k: 'gunum', l: 'Benim nöbet günüm', tip: 'secim', se: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'], v: 'Pazartesi', sor: true, soru: 'Senin nöbet günün hangisi?' },
      { k: 'gunler', l: 'Günlere göre nöbetçiler (başlık: gün, açıklama: her satıra "Yer: Öğretmen")', tip: 'maddeler', baslikEtiketi: 'Gün', bagli: ['gunum', 'yerler'], v: function (p, v) {
        var y = String(v.yerler || 'Bahçe').split(',')[0].trim();
        return ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'].map(function (g) { return { b: g, m: g === (v.gunum || 'Pazartesi') && p.ogretmen ? y + ': ' + p.ogretmen : '' }; });
      } },
      { k: 'baslangic', l: 'Geçerlilik başlangıcı', tip: 'tarih', v: bugun }
    ],
    olustur: function (v, p) {
      var yer = String(v.yerler || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var rows = [['Gün'].concat(yer)];
      (v.gunler || []).forEach(function (m) {
        var esle = {}; satirlar(m.m).forEach(function (l) { var i = l.indexOf(':'); if (i > 0) esle[l.slice(0, i).trim().toLocaleLowerCase('tr-TR')] = l.slice(i + 1).trim(); });
        rows.push([m.b].concat(yer.map(function (y) { return esle[y.toLocaleLowerCase('tr-TR')] || ''; })));
      });
      return [{ t: 'baslik', m: Y.ustBaslik(p, 'öğretmen nöbet çizelgesi') }, { t: 'p', m: 'Geçerlilik tarihi: ' + tarih(v.baslangic), h: 'l' },
        { t: 'tablo', bas: true, s: rows }, Y.onay(p, v.baslangic)];
    }
  });

  ekle({
    id: 'gezi-izin', kat: 'Diğer Evraklar', ad: 'Gezi Veli İzin Belgesi',
    acik: 'Öğrenci gezileri için veliden alınacak izin belgesi (öğrenci sayısı kadar çıktı alın).',
    alanlar: [
      { k: 'yer', l: 'Gezi yeri', tip: 'yazi', v: '' },
      { k: 'gunu', l: 'Gezi tarihi', tip: 'tarih', v: '' },
      { k: 'saat', l: 'Çıkış-dönüş saatleri', tip: 'yazi', v: '09:00 - 15:00' },
      { k: 'ulasim', l: 'Ulaşım', tip: 'yazi', v: 'Okul servis aracı' },
      { k: 'ucret', l: 'Ücret (varsa)', tip: 'yazi', v: 'Ücretsiz' },
      { k: 'adet', l: 'Sayfada kaç izin belgesi olsun', tip: 'secim', se: ['1', '2'], v: '2' }
    ],
    olustur: function (v, p) {
      var tek = [
        { t: 'p', m: 'VELİ İZİN BELGESİ', b: true, h: 'c' },
        { t: 'p', m: bos(p.okul) + ' tarafından ' + tarih(v.gunu) + ' tarihinde ' + bos(v.yer) + ' yerine düzenlenecek geziye (saat: ' + bos(v.saat) + ', ulaşım: ' + bos(v.ulasim) + ', ücret: ' + bos(v.ucret) + ') velisi bulunduğum ................................................ adlı öğrencinin katılmasına izin veriyorum.', ind: true },
        { t: 'tablo', cizgisiz: true, g: [50, 50], ortala: true, s: [['Öğrenci sınıfı / no: ...........', 'Veli adı soyadı: ...................\nTelefon: ...................\nİmza']] }
      ];
      var bl = [{ t: 'baslik', m: Y.ustBaslik(p, 'gezi veli izin belgesi') }].concat(tek);
      if (v.adet === '2') bl = bl.concat([{ t: 'p', m: '- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', h: 'c' }]).concat(tek);
      return bl;
    }
  });
})();
