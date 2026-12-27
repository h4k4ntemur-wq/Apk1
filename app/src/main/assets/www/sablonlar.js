/* Evrak şablonları. Her şablon: alanlar (form) + olustur(değerler, profil) -> bloklar */
(function () {
  'use strict';

  var U = function (s) { return String(s || '').toLocaleUpperCase('tr-TR'); };
  var bos = function (s, yer) { return (s && String(s).trim()) ? String(s).trim() : (yer || '..............................'); };

  function tarih(t) {
    if (!t) return '..../..../........';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    return m ? (m[3] + '.' + m[2] + '.' + m[1]) : t;
  }
  // 2026-2027 okulların kapalı olduğu günler (MEB çalışma takvimi) ve resmî tatiller
  var KAPALI = [['2026-10-29', '2026-10-29', '29 Ekim Cumhuriyet Bayramı'], ['2026-11-16', '2026-11-20', '1. dönem ara tatili'], ['2027-01-01', '2027-01-01', 'Yılbaşı'],
    ['2027-01-25', '2027-02-05', 'yarıyıl tatili'], ['2027-03-08', '2027-03-12', '2. dönem ara tatili ve Ramazan Bayramı'], ['2027-04-23', '2027-04-23', '23 Nisan'],
    ['2027-05-01', '2027-05-01', '1 Mayıs'], ['2027-05-15', '2027-05-19', 'Kurban Bayramı ve 19 Mayıs'], ['2027-06-26', '2027-09-12', 'yaz tatili']];
  function isoT(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // Öğrenciler tatildeyken öğretmenlerin okulda olduğu mesleki çalışma haftaları (zümre bu günlerde yapılır)
  // MEB 2026-2027 çalışma takvimi: Eylül ve Haziran sonu mesleki çalışma (Şubat'ta yok; 25 Ocak-5 Şubat yarıyıl tatili). 2. dönem 8 Şubat'ta başlar
  var MESLEKI = [['2026-09-01', '2026-09-11'], ['2027-06-28', '2027-06-30']];
  var IKINCI_DONEM = '2027-02-08';
  function meslekiGun(t) { var w = new Date(t + 'T00:00:00').getDay(); return w > 0 && w < 6 && MESLEKI.some(function (m) { return t >= m[0] && t <= m[1]; }); }
  // Tarih okulun kapalı olduğu bir güne düşüyorsa sebebi, değilse null
  function kapaliGun(t, mesleki) {
    if (mesleki && meslekiGun(t)) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t || '')) return null;
    var w = new Date(t + 'T00:00:00').getDay();
    if (w === 0 || w === 6) return w === 6 ? 'Cumartesi' : 'Pazar';
    for (var i = 0; i < KAPALI.length; i++) if (t >= KAPALI[i][0] && t <= KAPALI[i][1]) return KAPALI[i][2];
    return null;
  }
  // En yakın okul günü (yon: 1 sonraki, -1 önceki)
  function okulGunu(t, yon, mesleki) {
    if (!kapaliGun(t, mesleki)) return t;
    var d = new Date(t + 'T00:00:00');
    for (var i = 0; i < 120; i++) { d = new Date(d.getTime() + (yon || 1) * 86400000); var x = isoT(d); if (!kapaliGun(x, mesleki)) return x; }
    return t;
  }
  // Sınıflarım'da kayıtlı öğrenci listeleri ("7a", "7-A", "7/A" aynı sınıf sayılır)
  function sinifNorm(s) { return String(s || '').toLocaleUpperCase('tr-TR').replace(/ŞUBES[İI]|SINIFI?/g, '').replace(/[^0-9A-ZÇĞİÖŞÜ]/g, ''); }
  // Serbest yazılan sınıfı düzgün yazar: "7a", "7-a", "7 a", "yedi a", "7/A sınıfı" → "7/A"
  var SAYI_AD = { bir: 1, iki: 2, uc: 3, 'üç': 3, dort: 4, 'dört': 4, bes: 5, 'beş': 5, alti: 6, 'altı': 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, onbir: 11, oniki: 12 };
  function sinifDuzelt(s) {
    var t = String(s || '').trim(), k = t.toLocaleLowerCase('tr-TR').replace(/\s*(sınıfı|sınıf|sinifi|sinif|şubesi|şube)\s*$/, '').replace(/^on (bir|iki)\b/, 'on$1').trim();
    k = k.replace(/^([a-zçğıöşü]+)\b/, function (w) { return SAYI_AD[w] ? String(SAYI_AD[w]) : w; });
    var m = /^(\d{1,2})\s*[\/\-\.\s]?\s*([a-zçğıöşü])$/.exec(k);
    if (m && +m[1] >= 1 && +m[1] <= 12) return m[1] + '/' + m[2].toLocaleUpperCase('tr-TR');
    return t;
  }
  function kayitliSiniflar() { try { return JSON.parse(localStorage.getItem('oe_siniflar') || '[]') || []; } catch (e) { return []; } }
  function kayitliSinif(ad) { var n = sinifNorm(ad); return n ? kayitliSiniflar().filter(function (s) { return sinifNorm(s.ad) === n; })[0] || null : null; }
  function ogrenciSatirlari(ad, noIle) { var s = kayitliSinif(ad); return s ? s.ogrenciler.map(function (o) { return (noIle && o.no ? o.no + ' ' : '') + o.ad; }).join('\n') : ''; }
  function bugun() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function satirlar(s) {
    return String(s || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  }
  // "Ad Soyad - Görev" satırlarını imza kişilerine çevirir
  function kisiler(s, varsayilanUnvan) {
    return satirlar(s).map(function (l) {
      var i = l.indexOf(' - ');
      if (i < 0) i = l.indexOf('-');
      if (i < 0) return { ad: l, unvan: varsayilanUnvan || 'Öğretmen' };
      return { ad: l.slice(0, i).trim(), unvan: l.slice(i + 1).replace(/^[-\s]+/, '').trim() };
    });
  }
  function siniflar(p) {
    return String(p.siniflar || '').split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  // Ad karşılaştırması: büyük/küçük harf ve boşluk farkı sayılmaz, "Ad Soyad - Görev" satırında yalnız ad
  function kisiAdi(l) { return String(l || '').split(/\s+[-–]\s+|,/)[0].toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim(); }
  function listedeVar(liste, ad) { var a = kisiAdi(ad); return !!a && liste.some(function (l) { return kisiAdi(l) === a; }); }
  // Zümre listesi: öğretmen kendini yazmasa da sona eklenir (ilk satır zümre başkanı)
  function zumreListesi(p) {
    var l = satirlar(p.zumre), ben = bos(p.ogretmen, 'Ad Soyad') + ' - ' + bos(p.brans, 'Branş') + ' Öğretmeni';
    if (!l.length) return ben;
    if (p.ogretmen && !listedeVar(l, p.ogretmen)) l.push(ben);
    return l.join('\n');
  }
  // Kademe türü: okuloncesi, ilkokul, ortaokul, lise, ozel, rehberlik. İmam Hatip'te okul adı ya da sınıflar ortaokul/lise ayrımını verir.
  // (Türkçe "İ" büyük harfi /i bayrağıyla "i" ile eşleşmediği için önce tr-TR küçük harfe çevrilir.)
  function kademeTur(p) {
    p = p || {}; var k = String(p.kademe || '').toLocaleLowerCase('tr-TR'), o = String(p.okul || '').toLocaleLowerCase('tr-TR');
    if (/okul öncesi|anaokul/.test(k)) return 'okuloncesi';
    if (/ilkokul/.test(k)) return 'ilkokul';
    if (/özel eğitim/.test(k)) return 'ozel';
    if (/rehberlik/.test(k)) return 'rehberlik';
    if (/lise|meslek/.test(k)) return 'lise';
    if (/imam/.test(k)) {
      if (/lise/.test(o)) return 'lise';
      if (/ortaokul/.test(o)) return 'ortaokul';
      var g = siniflar(p).concat([p.rehberSinif || '']).map(function (s) { return +((String(s).match(/\d+/) || [0])[0]); }).filter(Boolean);
      return g.length && Math.min.apply(null, g) >= 9 ? 'lise' : 'ortaokul';
    }
    return 'ortaokul';
  }
  // Evrak bu öğretmene uygun mu: kademe (kt/ktDegil), imam hatip (iho), meslek lisesi (meslek), branş (brans: düzenli ifade)
  // İlkokul kadrolu olup 5. sınıf ve üstüne de giren öğretmen (ör. İngilizce 2-6)
  function ustSinifVar(p) { return siniflar(p || {}).some(function (x) { return !/yaş|anasınıf/i.test(x) && +((String(x).match(/\d+/) || [0])[0]) >= 5; }); }
  function sablonUygun(s, p) {
    p = p || {}; var kt = kademeTur(p), okul = ((p.kademe || '') + ' ' + (p.okul || '')).toLocaleLowerCase('tr-TR');
    // ortaSinifAcar: ortaokul evrakı (sınav), ilkokul kadrolu öğretmenin 5. sınıf ve üstü sınıfları varsa açılır
    if (s.kt && s.kt.indexOf(kt) < 0 && !(s.ortaSinifAcar && kt === 'ilkokul' && ustSinifVar(p))) return false;
    if (s.ktDegil && s.ktDegil.indexOf(kt) >= 0) return false;
    if (s.iho && !/imam hatip/.test(okul)) return false;
    // Özel eğitim okulunun ilkokul kademesinde (sınıf düzeyleri 1-4 ya da branşı Sınıf) sınav yapılmaz (RG 14.11.2026)
    if (s.ozelIlkokulDegil && kt === 'ozel') {
      var oz = siniflar(p).concat([p.rehberSinif || '']).map(function (x) { return +((String(x).match(/\d+/) || [0])[0]); }).filter(Boolean);
      if (/^sınıf/i.test(String(p.brans || '').trim()) || (oz.length && Math.max.apply(null, oz) <= 4)) return false;
    }
    // Okulun rehberlik programı ve risk haritası rehber öğretmenin (psikolojik danışmanın) işidir
    if (s.rehber && kt !== 'rehberlik' && !/rehberlik|psikolojik/.test([p.brans || ''].concat(p.dersler || []).join(' ').toLocaleLowerCase('tr-TR'))) return false;
    if (s.meslek && !/meslek|teknik|çok programlı|mtal/.test(okul)) return false;
    if (s.brans && !s.brans.test([p.brans || ''].concat(p.dersler || []).join(' ').toLocaleLowerCase('tr-TR')) && !(s.bransIho && /imam hatip/.test(okul))) return false;
    return true;
  }
  function kademeLise(p) { return kademeTur(p) === 'lise'; }
  function kademeKucuk(p) { var t = kademeTur(p); return t === 'okuloncesi' || t === 'ilkokul'; }
  // İlkokulda "Sınıf Öğretmeni", ortaokul ve lisede "Sınıf Rehber Öğretmeni"
  function sinifUnvan(p) { return kademeTur(p) === 'okuloncesi' ? 'Okul Öncesi Öğretmeni' : kademeKucuk(p) ? 'Sınıf Öğretmeni' : 'Sınıf Rehber Öğretmeni'; }
  function ayNo() { return new Date().getMonth() + 1; }
  // Eğitim Kurulları ve Zümreleri Yönergesi: ŞÖK ortaokulda Ekim, Şubat, Haziran; ortaöğretimde Kasım ve Nisan
  function sokDonemleri(p) { return kademeLise(p) ? ['1. dönem (Kasım)', '2. dönem (Nisan)'] : ['1. dönem (Ekim)', '2. dönem (Şubat)', 'Ders yılı sonu (Haziran)']; }
  // Toplantı tarihi seçilen döneme göre önerilir: bugün o toplantının zamanına yakınsa bugün, değilse takvimdeki tarih
  var TOPLANTI_TARIHI = {
    'Sene başı': '2026-09-03', '2. dönem başı': '2027-02-09', 'Sene sonu': '2027-06-29',
    '1. dönem (Ekim)': '2026-10-16', '2. dönem (Şubat)': '2027-02-19', 'Ders yılı sonu (Haziran)': '2027-06-11',
    '1. dönem (Kasım)': '2026-11-13', '2. dönem (Nisan)': '2027-04-16',
    '1. dönem': '2026-10-23', '2. dönem': '2027-02-26',
    'İlk toplantı (temsilci ve yönetim kurulu seçimi)': '2026-10-02', '1. dönem sonu değerlendirme toplantısı': '2027-01-15', 'Yıl sonu değerlendirme toplantısı': '2027-06-11'
  };
  function donemTarihi(p, v) {
    var d = TOPLANTI_TARIHI[(v && (v.donem || v.tur)) || ''], b = bugun();
    if (!d) return b;
    var fark = (new Date(b) - new Date(d)) / 86400000;
    // Bugün tatilse (yarıyıl tatili) toplantının olağan günü önerilir
    return fark >= -10 && fark <= 20 && !kapaliGun(b) ? b : d;
  }
  // Rapor tarihi, raporun anlattığı döneme uyar: bugün o dönemin içindeyse bugün, değilse dönemin son okul günü
  function donemIciTarih(bas, son) { var b = bugun(); return b >= bas && b <= son ? b : okulGunu(son, -1); }
  function ayRaporTarihi(ay) {
    var i = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'].indexOf(ay);
    if (i < 0) return bugun();
    var n = (i + 8) % 12 + 1, a = (n >= 9 ? 2026 : 2027) + '-' + String(n).padStart(2, '0');
    return donemIciTarih(a + '-01', a + '-' + new Date(+a.slice(0, 4), n, 0).getDate());
  }
  // O ay için hazırlanan plan ve mektuplar: bugün o aydaysa bugün, değilse ayın ilk okul günü
  function ayBasiTarihi(ay) {
    var s = ayRaporTarihi(ay), b = bugun(), ilk = s.slice(0, 7) + '-01';
    return s === b ? b : okulGunu(ay === 'Eylül' ? '2026-09-14' : ilk, 1);
  }
  function yilSonuTarihi() { return donemIciTarih('2027-06-01', '2027-06-25'); }
  // ŞÖK katılımcıları: profilde şubenin öğretmenleri yazılıysa onlar, yoksa o sınıf düzeyinin zorunlu dersleri adları boş bırakılarak
  function subeOgretmenleri(p, v) {
    var ilk = bos(p.ogretmen, 'Ad Soyad') + ' - Sınıf Rehber Öğretmeni' + (p.brans ? ', ' + p.brans : '');
    var yazili = satirlar(p.subeOgretmenleri);
    if (yazili.length) return (listedeVar(yazili, p.ogretmen) ? yazili : [ilk].concat(yazili)).join('\n');
    var g = +((String((v && v.sinif) || p.rehberSinif || '').match(/\d+/) || [0])[0]), K = window.DERS_KATALOG || [];
    var kendi = String(p.brans || '').toLocaleLowerCase('tr-TR');
    var dersler = K.filter(function (d) { return d.t === 'Z' && /^(İlkokul|Ortaokul|Lise)$/.test(d.g) && d.s.indexOf(g) >= 0 && d.ad.toLocaleLowerCase('tr-TR').indexOf(kendi) < 0 && (!kendi || kendi.indexOf(d.ad.toLocaleLowerCase('tr-TR')) < 0); })
      .map(function (d) { return d.ad + ' Öğretmeni'; });
    if (g >= 5) dersler.push('Rehber Öğretmen (Psikolojik Danışman)');
    return [ilk].concat(dersler).join('\n');
  }
  function sokDonemV(p) { var d = sokDonemleri(p), m = ayNo(); if (kademeLise(p)) return m >= 9 || m <= 1 ? d[0] : d[1]; return m >= 9 || m <= 1 ? d[0] : m <= 4 ? d[1] : d[2]; }

  function ustBaslik(p, yazi) {
    return bos(p.egitimYili, '20...-20...') + ' EĞİTİM-ÖĞRETİM YILI\n' + U(bos(p.okul, 'OKUL ADI')) + '\n' + U(yazi);
  }
  function onay(p, t) {
    return {
      t: 'tablo', cizgisiz: true, ortala: true, g: [50, 50],
      s: [['', 'UYGUNDUR\n' + tarih(t) + '\n\n' + bos(p.mudur, '..............................') + '\nOkul Müdürü']]
    };
  }
  function maddeBloklari(maddeler) {
    var out = [];
    (maddeler || []).forEach(function (m, i) {
      out.push({ t: 'bas2', m: (i + 1) + '. ' + (m.b || '') });
      if (m.m) out.push({ t: 'p', m: m.m, ind: true });
    });
    return out;
  }
  function gundemListesi(maddeler) {
    return { t: 'liste', m: (maddeler || []).map(function (m) { return m.b; }) };
  }

  // ---------------- ZÜMRE ----------------
  function zumreGundem(p, v) {
    var br = bos(v.ders || p.brans, 'branş');
    var k = kademeKucuk(p), oo = kademeTur(p) === 'okuloncesi';
    // Rehber öğretmen ve özel eğitimde ortak sınav yapılmaz: ölçme gözlem ve süreç değerlendirmesiyle anlatılır
    var ks = k || /^(rehberlik|ozel)$/.test(kademeTur(p)) || /rehberlik|psikolojik/i.test(p.brans || '');
    var donem = v.donem || 'Sene başı';
    var baskan = (kisiler(v.katilimcilar)[0] || {}).ad || 'Zümre başkanı';
    var tek = kisiler(v.katilimcilar).length <= 1, idr = (kisiler(v.idareci)[0] || {});
    var ac = tek
      ? { b: 'Açılış ve yoklama', m: (k ? 'Okulda tek ' + sinifUnvan(p).toLocaleLowerCase('tr-TR') + ' bulunduğundan' : 'Okulda ' + br + ' dersini okutan tek öğretmen olduğundan') + ' zümre toplantısı ' + (idr.ad ? (idr.unvan || 'okul idarecisi') + ' ' + idr.ad : 'okul idarecisi') + ' ile birlikte yapıldı. Gündem maddeleri okunarak görüşmelere geçildi.' }
      : { b: 'Açılış ve yoklama', m: 'Toplantı zümre başkanı ' + baskan + ' tarafından açıldı. Yoklama yapıldı, tüm zümre öğretmenlerinin toplantıda hazır bulunduğu görüldü. Gündem maddeleri okunarak görüşmelere geçildi.' };
    var son = { b: 'Dilek ve temenniler, kapanış', m: 'Zümre öğretmenleri eğitim-öğretim yılının başarılı geçmesi dileklerini ilettiler. Başka görüşülecek konu olmadığından toplantı zümre başkanı tarafından kapatıldı.' };
    if (donem === '2. dönem başı') {
      return [ac,
        { b: 'Birinci dönem zümre kararlarının değerlendirilmesi', m: 'Sene başında alınan kararların büyük ölçüde uygulandığı görüldü. Uygulanamayan kararların nedenleri görüşüldü ve ikinci dönemde tamamlanmasına karar verildi.' },
        { b: 'Birinci dönem başarı durumunun analizi', m: br + (ks ? ' alanında birinci dönem gözlem ve süreç değerlendirme sonuçları sınıf bazında incelendi.' : ' dersinde birinci dönem ortak sınav ve performans sonuçları şube bazında incelendi.') + ' Öğrenme çıktılarına ulaşılamayan konular belirlendi.' },
        { b: 'Öğretim programının uygulanması ve yıllık planlar', m: 'İkinci dönem yıllık plan konuları gözden geçirildi. Türkiye Yüzyılı Maarif Modeli öğretim programındaki beceri ve değerlerin derslerde etkin kullanılması kararlaştırıldı.' },
        { b: 'Ölçme ve değerlendirme', m: ks ? 'Öğrencilerin gelişiminin gözlem formu, kontrol listesi ve ürün dosyası ile izlenmesine devam edilecektir.' : 'İkinci dönem ortak sınav, performans görevi ve proje ödevi takvimi görüşüldü. Süreç değerlendirme araçlarının (gözlem formu, kontrol listesi, dereceli puanlama anahtarı) kullanılmasına devam edilecektir.' },
        oo ? { b: 'Desteğe ihtiyaç duyan çocuklar', m: 'Gelişimi desteklenmesi gereken çocuklar için bireysel etkinlikler ve aile iş birliği planlandı.' } : k ? { b: 'Eksik öğrenmelerin telafisi', m: 'Okuma-yazma ve temel matematik becerilerinde desteğe ihtiyaç duyan öğrenciler için sınıf içi telafi çalışmaları ve gerekirse İYEP planlandı.' } : { b: 'Eksik öğrenmelerin telafisi ve destekleme kursları', m: 'Başarısı düşük öğrenciler için telafi çalışmaları ve destekleme ve yetiştirme kursları planlandı.' },
        { b: 'Özel eğitim gereksinimli öğrenciler', m: 'Kaynaştırma öğrencilerinin BEP hedefleri ve birinci dönem gelişimleri değerlendirildi.' },
        son];
    }
    if (/Kasım|Nisan/.test(donem)) {
      var bir = /Kasım/.test(donem);
      return [ac,
        { b: 'Önceki zümre kararlarının uygulanması', m: (bir ? 'Sene başı' : 'İkinci dönem başı') + ' zümre toplantısında alınan kararların uygulanma durumu görüşüldü.' },
        { b: 'Yıllık planın uygulanma durumu', m: br + ' dersinde yıllık plana göre konuların işlenme durumu şube bazında karşılaştırıldı; geride kalan konular için önlemler görüşüldü.' },
        { b: 'Sınav ve performans sonuçlarının değerlendirilmesi', m: (bir ? 'Birinci' : 'İkinci') + ' dönem birinci ortak sınav ve performans görevi sonuçları değerlendirildi. Ulaşılamayan öğrenme çıktıları belirlendi.' },
        { b: 'Destekleme ve yetiştirme kursları', m: 'Desteğe ihtiyaç duyan öğrenciler için destekleme ve yetiştirme kursu ile telafi çalışmaları görüşüldü.' },
        { b: 'Ortaöğretime ve yükseköğretime hazırlık', m: bir ? 'Öğrencilerin ders seçimi ve sınav hazırlıklarına ilişkin rehberlik iş birliği görüşüldü.' : 'Yükseköğretim kurumları sınavına hazırlık ve tercih süreçlerinde iş birliği görüşüldü.' },
        son];
    }
    if (donem === 'Sene sonu') {
      return [ac,
        { b: 'Yıl boyunca alınan zümre kararlarının değerlendirilmesi', m: 'Sene başı ve ikinci dönem başında alınan kararların uygulanma durumu görüşüldü.' },
        { b: 'Yıl sonu başarı durumunun değerlendirilmesi', m: oo ? 'Çocukların yıl sonundaki gelişim durumu gelişim alanlarına göre değerlendirildi. Gelişimi etkileyen etkenler görüşüldü.' : (k ? 'Yıl sonu başarı durumu dersler ve şubeler bazında incelendi.' : br + ' dersinde yıl sonu başarı durumu şube bazında incelendi.') + ' Başarıyı etkileyen etkenler görüşüldü.' },
        { b: 'Öğretim programının uygulanmasında karşılaşılan sorunlar', m: 'Programın uygulanmasında süre, materyal ve öğrenci hazırbulunuşluğu açısından karşılaşılan sorunlar ve çözüm önerileri görüşüldü.' },
        { b: 'Gelecek eğitim-öğretim yılına yönelik öneriler', m: (oo ? 'Etkinlik kitapları, oyun ve öğrenme merkezi materyalleri ile araç-gereç ihtiyaçları belirlendi.' : k ? 'Ders kitapları, yardımcı kaynaklar ve araç-gereç ihtiyaçları belirlendi.' : 'Ders kitapları, yardımcı kaynaklar, araç-gereç ve laboratuvar/atölye ihtiyaçları belirlendi.') + ' Gelecek yıl uygulanacak ortak çalışmalar önerildi.' },
        { b: 'Sosyal etkinlikler ve belirli gün ve haftalar', m: 'Yıl içinde yapılan etkinlikler değerlendirildi.' },
        son];
    }
    return [ac,
      { b: 'Geçen yılın zümre kararlarının ve başarı durumunun değerlendirilmesi', m: 'Geçen eğitim-öğretim yılı sene sonu zümre kararları okundu. ' + (oo ? 'Çocukların gelişim durumu değerlendirildi.' : k ? 'Sınıfların başarı durumu değerlendirildi.' : br + ' dersindeki başarı durumu değerlendirildi.') },
      { b: 'Öğretim programının incelenmesi', m: 'Türkiye Yüzyılı Maarif Modeli kapsamında ' + (oo ? 'okul öncesi eğitim programı' : k ? 'ilkokul dersleri öğretim programları' : br + ' dersi öğretim programı') + '; öğrenme çıktıları, beceriler, eğilimler, değerler ve okuryazarlık becerileri açısından incelendi.' },
      { b: 'Yıllık planların hazırlanması', m: 'Yıllık planların Bakanlık çerçeve planına, okulun çalışma takvimine ve belirli gün ve haftalara uygun olarak hazırlanmasına karar verildi.' },
      oo ? { b: 'Etkinlik kitapları, materyaller ve dijital içerikler', m: 'Bakanlığın okul öncesi etkinlik kitaplarının ve öğrenme merkezi materyallerinin kullanılmasına; Bakanlığın dijital platformlarındaki içeriklerden yararlanılmasına karar verildi.' }
        : { b: 'Ders kitapları, kaynaklar ve dijital içerikler', m: 'Bakanlıkça belirlenen ders kitaplarının kullanılmasına; ek kaynak olarak Bakanlığın dijital platformlarındaki içeriklerden yararlanılmasına karar verildi.' },
      { b: 'Ölçme ve değerlendirme', m: ks
        ? 'Öğrencilerin gelişimi gözlem, kontrol listesi, öz değerlendirme ve ürün dosyası ile süreç içinde izlenecektir.'
        : 'Ortak sınavların sayısı ve uygulanma esasları, performans görevi ve proje ödevlerinin verilmesi ile dereceli puanlama anahtarlarının ortak hazırlanması görüşüldü. Süreç değerlendirme araçlarının etkin kullanılmasına karar verildi.' },
      { b: 'Okul temelli planlama, belirli gün ve haftalar, sosyal etkinlikler', m: 'Belirli gün ve haftalara ilişkin etkinlikler ile okul temelli planlama kapsamındaki çalışmalar görüşüldü.' },
      { b: 'Özel eğitim gereksinimli öğrenciler ve BEP', m: 'Kaynaştırma/bütünleştirme yoluyla eğitim alan öğrenciler için BEP geliştirme birimi ile iş birliği yapılmasına ve ders BEP’lerinin hazırlanmasına karar verildi.' },
      oo ? { b: 'Destek ihtiyacı olan çocuklar ve aile iş birliği', m: 'Gelişimi desteklenmesi gereken çocukların gözlemle belirlenmesine, aile katılım çalışmalarının planlanmasına ve rehberlik servisiyle iş birliği yapılmasına karar verildi.' }
        : k ? { b: 'Destek ihtiyacı olan öğrenciler ve diğer zümrelerle iş birliği', m: 'Okuma-yazma ve temel becerilerde desteğe ihtiyaç duyan öğrencilerin belirlenmesine, gerekirse İYEP kapsamına alınmasına ve diğer zümrelerle ortak çalışmalar yapılmasına karar verildi.' }
        : { b: 'Destekleme ve yetiştirme kursları ile diğer zümrelerle iş birliği', m: 'İhtiyaç duyulması hâlinde destekleme ve yetiştirme kursu açılmasına, diğer zümrelerle ortak çalışmalar yapılmasına karar verildi.' },
      son];
  }
  function zumreKararlar(p, v) {
    var donem = v.donem || 'Sene başı', k = kademeKucuk(p) || /^(rehberlik|ozel)$/.test(kademeTur(p)) || /rehberlik|psikolojik/i.test(p.brans || ''), oo = kademeTur(p) === 'okuloncesi';
    if (/Kasım|Nisan/.test(donem)) return [
      'Yıllık plana göre geride kalan konular için şubeler arasında ortak telafi planı uygulanacaktır.',
      'Ortak sınav sonuçlarına göre ulaşılamayan öğrenme çıktıları için tekrar çalışmaları yapılacaktır.',
      'Desteğe ihtiyaç duyan öğrenciler destekleme ve yetiştirme kurslarına yönlendirilecektir.',
      'Rehberlik servisiyle iş birliği içinde öğrencilerin sınav ve tercih hazırlıkları desteklenecektir.'].join('\n');
    if (donem === '2. dönem başı') return [
      'Birinci dönemde ulaşılamayan öğrenme çıktıları ikinci dönemin ilk haftalarında tekrar edilecektir.',
      k ? 'Öğrencilerin gelişimi gözlem formu ve ürün dosyası ile izlenmeye devam edilecektir.' : 'İkinci dönem ortak sınav ve performans görevi tarihleri okul takvimine göre belirlenip öğrencilere duyurulacaktır.',
      k ? 'Desteğe ihtiyaç duyan öğrenciler için sınıf içi telafi çalışmaları yapılacaktır.' : 'Başarısı düşük öğrenciler için telafi çalışmaları ve destekleme kursları planlanacaktır.',
      'Kaynaştırma öğrencilerinin BEP’leri gözden geçirilecektir.'].join('\n');
    if (donem === 'Sene sonu') return [
      oo ? 'Gelecek yıl için etkinlik kitabı ve materyal önerileri idareye bildirilecektir.' : 'Gelecek yıl için ders kitabı ve kaynak önerileri idareye bildirilecektir.',
      'Araç-gereç ve materyal ihtiyaçları listelenerek okul idaresine iletilecektir.',
      'Gelecek yıl sene başı zümre toplantısında bu yılki öneriler dikkate alınacaktır.'].join('\n');
    if (k) return [
      'Yıllık planlar Bakanlık çerçeve planına uygun hazırlanarak okul idaresine teslim edilecektir.',
      'Öğrencilerin gelişimi gözlem formu, kontrol listesi ve ürün dosyası ile izlenecektir.',
      'Belirli gün ve haftalarda zümre olarak ortak etkinlik yapılacaktır.',
      oo ? 'Gelişimi desteklenmesi gereken çocuklar için aile iş birliğiyle bireysel etkinlikler planlanacaktır.' : 'Desteğe ihtiyaç duyan öğrenciler erken belirlenerek sınıf içi destek ve gerekirse İYEP planlanacaktır.',
      'Kaynaştırma öğrencileri için ders BEP’leri hazırlanacaktır.'].join('\n');
    return [
      'Yıllık planlar Bakanlık çerçeve planına uygun hazırlanarak okul idaresine teslim edilecektir.',
      'Ölçme ve değerlendirmede ortak dereceli puanlama anahtarları kullanılacaktır.',
      'Performans görevi ve proje ödevleri öğrencilere dönem başında duyurulacaktır.',
      'Belirli gün ve haftalarda zümre olarak ortak etkinlik yapılacaktır.',
      'Kaynaştırma öğrencileri için ders BEP’leri hazırlanacaktır.'].join('\n');
  }

  // ---------------- ŞÖK ----------------
  function sokTur(v) { var d = String(v.donem || ''); return /sonu|Haziran/i.test(d) ? 'son' : /^2\./.test(d) ? 'iki' : 'bir'; }
  function sokGundem(p, v) {
    var t = sokTur(v), sb = v.sinif || 'Şube', bk = (kisiler(v.baskan)[0] || {}).ad;
    var ac = { b: 'Açılış ve yoklama', m: 'Kurul, ' + (bk ? bk + ' başkanlığında' : 'okul müdürü başkanlığında') + ' toplandı. Şubede ders okutan öğretmenler ile sınıf rehber öğretmeninin hazır bulunduğu görüldü.' };
    var once = { b: 'Bir önceki kurul kararlarının değerlendirilmesi', m: 'Bir önceki şube öğretmenler kurulunda alınan kararlar okundu ve uygulanma durumları değerlendirildi.' };
    var son = { b: 'Dilek ve temenniler', m: 'Başka görüşülecek konu olmadığından toplantı kurul başkanı tarafından kapatıldı.' };
    if (t === 'bir') return [ac,
      { b: 'Şubenin genel durumu ve öğrencilerin okula uyumu', m: (v.sinif ? sb + ' şubesindeki' : 'Şubedeki') + ' öğrencilerin okula ve sınıfa uyumu, öğrenci bilgi formlarından elde edilen bilgiler ve hazırbulunuşlukları görüşüldü.' },
      { b: 'Eğitim-öğretim yılı hedefleri ve ortak tutum', m: 'Şubede ders okutan öğretmenlerin sınıf kuralları, ödev, ölçme-değerlendirme ve davranış konularında ortak tutum sergilemesi kararlaştırıldı.' },
      { b: 'Devam-devamsızlık durumu', m: 'Ders yılı başından bu yana devamsızlık yapan öğrenciler belirlendi; velileriyle iletişime geçilmesine karar verildi.' },
      { b: 'Özel eğitim gereksinimli ve desteğe ihtiyaç duyan öğrenciler', m: 'Kaynaştırma/bütünleştirme öğrencileri için BEP hazırlanması ve öğrenme eksikliği olan öğrencilerin destekleme ve yetiştirme kurslarına yönlendirilmesi görüşüldü.' },
      { b: 'Rehberlik ihtiyacı ve sınıf risk haritası', m: 'Rehberlik ihtiyacı olan öğrenciler ile sınıf risk haritası çalışmaları görüşüldü.' },
      { b: 'Öğrencilerin güvenliği ve okul ortamı', m: 'Öğrencilerin okul içi ve çevresindeki güvenliği ile sınıf ortamına ilişkin konular görüşüldü.' }, son];
    if (t === 'iki') return [ac, once,
      { b: 'Birinci dönem başarı durumunun değerlendirilmesi', m: (v.sinif ? sb + ' şubesinin' : 'Şubenin') + ' birinci dönem derslere göre başarı durumu, ortak sınav ve performans sonuçları incelendi. Başarıyı olumsuz etkileyen nedenler görüşüldü.' },
      { b: 'Başarısı düşük öğrenciler ve alınacak önlemler', m: 'Birinci dönemde birden fazla dersten başarısız olan öğrenciler belirlendi. Bu öğrenciler için bireysel destek, ödev takibi ve destekleme ve yetiştirme kursuna yönlendirme kararlaştırıldı.' },
      { b: 'Devam-devamsızlık ve davranış durumu', m: 'Birinci dönem devamsızlık ve davranış durumları değerlendirildi; özürsüz devamsızlığı fazla olan öğrencilerin velileriyle görüşülmesine karar verildi.' },
      { b: 'Özel eğitim gereksinimli öğrencilerin gelişimi', m: 'Kaynaştırma öğrencilerinin BEP hedeflerine ulaşma durumları değerlendirildi; ikinci dönem hedefleri gözden geçirildi.' },
      { b: 'Öğrencilerin güvenliği ve rehberlik ihtiyacı', m: 'Rehberlik servisine yönlendirilmesi gereken öğrenciler ve okul güvenliğine ilişkin konular görüşüldü.' }, son];
    return [ac, once,
      { b: 'Ders yılı sonu başarı durumunun değerlendirilmesi', m: (v.sinif ? sb + ' şubesinin' : 'Şubenin') + ' ders yılı sonu başarı durumu derslere göre incelendi; birinci döneme göre değişim değerlendirildi.' },
      { b: 'Sınıf geçme ve sorumluluk durumları', m: 'Yıl sonu puanlarına göre doğrudan sınıf geçen, sorumlu olarak geçen ve devamsızlık ya da başarısızlık nedeniyle sınıf tekrarı durumunda olan öğrenciler görüşüldü.' },
      { b: 'Teşekkür ve takdir belgeleri', m: 'Yıl sonu ortalamalarına ve davranış durumlarına göre teşekkür ve takdir belgesi alacak öğrenciler belirlendi.' },
      { b: 'Devam-devamsızlık ve davranış durumunun genel değerlendirmesi', m: 'Yıl boyunca devam ve davranış durumları değerlendirildi; gelecek yıl için alınacak önlemler görüşüldü.' },
      { b: 'Yaz tatili ve gelecek yıla yönelik öneriler', m: 'Öğrencilere yaz tatilinde kitap okuma ve eksik öğrenmelerini tamamlamaya yönelik önerilerde bulunulmasına karar verildi.' }, son];
  }
  function sokKararlar(p, v) {
    var t = sokTur(v);
    if (t === 'bir') return ['Şubede ders okutan öğretmenler sınıf kuralları ve ödev konusunda ortak tutum sergileyecektir.',
      'Devamsızlık yapan öğrencilerin velileriyle iletişime geçilecektir.',
      'Öğrenme eksikliği olan öğrenciler destekleme ve yetiştirme kurslarına yönlendirilecektir.',
      'Kaynaştırma öğrencileri için BEP’ler hazırlanacaktır.',
      'Rehberlik ihtiyacı olan öğrenciler okul rehberlik servisine bildirilecektir.'].join('\n');
    if (t === 'iki') return ['Birinci dönemde başarısı düşük olan öğrenciler için bireysel destek verilecek ve velileriyle görüşülecektir.',
      'Bu öğrenciler destekleme ve yetiştirme kurslarına yönlendirilecektir.',
      'Özürsüz devamsızlığı fazla olan öğrencilerin velileri okula davet edilecektir.',
      'Kaynaştırma öğrencilerinin BEP hedefleri ikinci dönem için güncellenecektir.'].join('\n');
    return ['Teşekkür ve takdir belgesi alacak öğrenciler belirlenerek okul idaresine bildirilecektir.',
      'Sorumlu geçen öğrencilerin velilerine sorumluluk sınavları hakkında bilgi verilecektir.',
      'Öğrencilere yaz tatili için okuma listesi ve tekrar çalışmaları önerilecektir.',
      'Gelecek yıl için alınacak önlemler sene başı kurulunda değerlendirilecektir.'].join('\n');
  }

  // ---------------- VELİ TOPLANTISI ----------------
  function veliGundem(p, v) {
    var ilk = (v.donem || '1. dönem') === '1. dönem';
    var g = [
      ilk ? { b: 'Açılış ve tanışma', m: 'Toplantı ' + bos(p.ogretmen, 'sınıf öğretmeni') + ' tarafından açıldı. Velilerle tanışıldı ve toplantının amacı açıklandı.' }
        : { b: 'Açılış ve birinci dönem kararlarının değerlendirilmesi', m: 'Toplantı ' + bos(p.ogretmen, 'sınıf öğretmeni') + ' tarafından açıldı. Birinci dönem veli toplantısında alınan kararlar okundu ve uygulanma durumu değerlendirildi.' },
      { b: 'Okul ve sınıf kuralları, devam-devamsızlık', m: ilk ? 'Okulun işleyişi, giriş-çıkış saatleri, kılık kıyafet ve devam-devamsızlık kuralları hakkında bilgi verildi.' : 'Birinci dönemin devam-devamsızlık durumu paylaşıldı, okul ve sınıf kuralları hatırlatıldı.' },
      { b: 'Öğrencilerin başarı durumu', m: ilk ? 'Öğretim programı, dönem içinde yapılacak çalışmalar ve ölçme-değerlendirme uygulamaları tanıtıldı; öğrencilerin uyum ve gelişim durumları hakkında genel bilgi verildi.' : 'Birinci dönem başarı durumu genel olarak değerlendirildi; ikinci dönem hedefleri paylaşıldı.' },
      { b: 'Ders çalışma alışkanlıkları ve ev ortamı', m: 'Evde düzenli çalışma ortamı, uyku ve beslenmenin önemi anlatıldı.' },
      { b: 'Dijital bağımlılık ve güvenli internet kullanımı', m: 'Ekran süresinin sınırlandırılması ve çocukların internet kullanımının takibi konusunda velilere önerilerde bulunuldu.' },
      { b: 'Veli-okul iletişimi', m: 'Veli görüşmelerinin önceden randevu alınarak öğretmenlerin veli görüşme saatlerinde yapılacağı, öğrencilerin devam ve başarı durumunun e-Okul Veli Bilgilendirme Sistemi üzerinden izlenebileceği bildirildi.' }
    ];
    if (ilk) g.push({ b: 'Sınıf veli temsilcisinin seçimi', m: 'Okul-Aile Birliği Yönetmeliği gereğince sınıf veli temsilcisi seçimi yapıldı.' });
    g.push({ b: 'Dilek ve temenniler', m: 'Velilerin soruları cevaplandı. Toplantı iyi dileklerle sona erdi.' });
    return g;
  }

  // ---------------- REHBERLİK ----------------
  // Sınıf rehberlik planı: MEB sınıf rehberlik programının akademik, sosyal-duygusal ve kariyer alanları, kademeye göre
  var REHBERLIK = {
    okuloncesi: [['Eylül', 'Okula uyum ve ayrılık kaygısı\nSınıf kurallarını resimlerle tanıma\nAile bilgi formu'], ['Ekim', 'Duyguları tanıma (mutlu, üzgün, kızgın)\nArkadaşlarla paylaşma'], ['Kasım', 'Bedenini tanıma ve özel alan\nYardım isteme'], ['Aralık', 'Sıra bekleme ve kurallara uyma\nTemizlik alışkanlıkları'], ['Ocak', 'Dönemin değerlendirilmesi, aile görüşmeleri'], ['Şubat', 'Duygularını sözcüklerle ifade etme\nOyunda iş birliği'], ['Mart', 'Kendini tanıma: sevdiklerim, yapabildiklerim'], ['Nisan', 'Meslekleri oyunla tanıma\nGüvenli ve güvensiz durumlar'], ['Mayıs', 'İlkokula hazırlık\nAile katılım etkinliği'], ['Haziran', 'Yılın değerlendirilmesi\nSınıf rehberlik yıl sonu raporu']],
    ilkokul: [['Eylül', 'Okula ve sınıfa uyum, tanışma etkinlikleri\nSınıf kurallarının birlikte belirlenmesi\nÖğrenci bilgi formunun doldurulması'], ['Ekim', 'Düzenli çalışma alışkanlığı ve ödev sorumluluğu\nSınıf risk haritası için gözlem'], ['Kasım', 'Duyguları tanıma ve ifade etme\nArkadaşlık ve akran zorbalığından korunma\nSınıf risk haritasının rehberlik servisine teslimi'], ['Aralık', 'Güvenli teknoloji kullanımı ve ekran süresi\nPaylaşma ve yardımlaşma'], ['Ocak', 'Birinci dönemin değerlendirilmesi\nYarıyıl tatili için öneriler'], ['Şubat', 'Hedef koyma ve sorumluluk\nÖz bakım becerileri'], ['Mart', 'İlgi ve yeteneklerini fark etme\nKitap okuma alışkanlığı'], ['Nisan', 'Çevremizdeki meslekler\nKendini koruma ve güvenli yaşam'], ['Mayıs', 'Bir üst sınıfa hazırlık\nRehberlik ihtiyaçlarını belirleme anketi (RİBA)'], ['Haziran', 'Yılın değerlendirilmesi\nYaz tatilini verimli geçirme önerileri\nSınıf rehberlik yıl sonu raporunun hazırlanması']],
    ortaokul: [['Eylül', 'Okula uyum ve tanışma etkinlikleri\nSınıf kurallarının belirlenmesi, sınıf başkanı seçimi\nÖğrenci bilgi formu'], ['Ekim', 'Etkili ders çalışma yöntemleri\nZaman yönetimi\nSınıf risk haritası için gözlem'], ['Kasım', 'Ergenlik dönemi değişimleri\nAkran zorbalığını önleme\nSınıf risk haritasının rehberlik servisine teslimi'], ['Aralık', 'Dijital bağımlılık ve güvenli internet kullanımı\nİletişim becerileri ve çatışma çözme'], ['Ocak', 'Birinci dönemin değerlendirilmesi\nYarıyıl tatili için öneriler'], ['Şubat', 'İkinci dönem için hedef belirleme\nSorumluluk ve öz disiplin'], ['Mart', 'Sınav kaygısıyla baş etme\nİlgi, yetenek ve değerleri tanıma'], ['Nisan', 'Meslekleri ve ortaöğretim kurumlarını tanıma (8. sınıf: LGS ve tercih)\nKendini koruma ve güvenli yaşam'], ['Mayıs', 'Bir üst sınıfa/öğretim kademesine hazırlık\nRehberlik ihtiyaçlarını belirleme anketi (RİBA)'], ['Haziran', 'Yılın değerlendirilmesi\nYaz tatilini verimli geçirme önerileri\nSınıf rehberlik yıl sonu raporunun hazırlanması']],
    lise: [['Eylül', 'Okula uyum, okulun yönetmelik ve kurallarının tanıtımı\nSınıf başkanı seçimi\nÖğrenci bilgi formu'], ['Ekim', 'Verimli ders çalışma ve zaman planlama\nDevamsızlık ve sınıf geçme kuralları\nSınıf risk haritası için gözlem'], ['Kasım', 'Sağlıklı ilişkiler ve akran baskısı\nBağımlılıktan korunma\nSınıf risk haritasının rehberlik servisine teslimi'], ['Aralık', 'Dijital ayak izi ve güvenli internet kullanımı\nStresle baş etme'], ['Ocak', 'Birinci dönemin değerlendirilmesi\nYarıyıl tatili için öneriler'], ['Şubat', 'İkinci dönem hedefleri\nDers seçimi ve alan/dal tercihleri'], ['Mart', 'Sınav kaygısıyla baş etme\nÜniversite ve meslek alanlarını tanıma'], ['Nisan', 'Kariyer planlama, meslek tanıtımları\nKendini koruma ve güvenli yaşam'], ['Mayıs', 'Üst öğrenim ve tercih süreçleri (YKS)\nRehberlik ihtiyaçlarını belirleme anketi (RİBA)'], ['Haziran', 'Yılın değerlendirilmesi\nYaz tatilini verimli geçirme önerileri\nSınıf rehberlik yıl sonu raporunun hazırlanması']]
  };
  function rehberlikPlani(p, v) {
    var t = kademeTur(p), l = REHBERLIK[t === 'okuloncesi' ? 'okuloncesi' : t === 'ilkokul' ? 'ilkokul' : t === 'lise' ? 'lise' : 'ortaokul'];
    // "(8. sınıf: LGS ve tercih)" notu yalnız 8. sınıfın planında kalır
    var g = +((String((v && v.sinif) || '').match(/\d+/) || [0])[0]);
    return l.map(function (x) { return { b: x[0], m: g && g !== 8 ? x[1].replace(/ \(8\. sınıf: LGS ve tercih\)/, '') : g === 8 ? x[1].replace(/ \(8\. sınıf: LGS ve tercih\)/, ' (LGS ve tercih)') : x[1] }; });
  }

  // ---------------- KULÜP ----------------
  var KULUPLER = ['Kültür ve Edebiyat Kulübü', 'Bilim, Fen ve Teknoloji Kulübü', 'Çevre Koruma Kulübü', 'Kütüphanecilik Kulübü',
    'Spor Kulübü', 'Satranç Kulübü', 'Sağlık, Temizlik ve Beslenme Kulübü', 'Kızılay ve Kan Bağışı Kulübü',
    'Trafik Güvenliği ve İlk Yardım Kulübü', 'Tiyatro Kulübü', 'Müzik Kulübü', 'Resim Kulübü', 'Fotoğrafçılık Kulübü',
    'Gezi, Tanıtma ve Turizm Kulübü', 'Sivil Savunma Kulübü', 'Değerler Eğitimi Kulübü', 'Yeşilay Kulübü',
    'Hayvanları Sevme ve Koruma Kulübü', 'Halk Oyunları Kulübü', 'Kodlama ve Robotik Kulübü', 'Felsefe ve Düşünce Kulübü',
    'Bilinçli Tüketici Kulübü', 'Engellilerle Dayanışma Kulübü', 'Okul Güvenliği Kulübü', 'İzcilik Kulübü', 'Münazara Kulübü',
    'Bilişim ve İnternet Kulübü', 'SİBERAY Kulübü'];
  // Kulübe özel aylık çalışmalar (ay: yapılacak çalışma); genel plan iskeletine eklenir
  var KULUP_ICERIK = {
    'Kültür ve Edebiyat': { Ekim: 'Okuma saati ve kitap tanıtımı', Kasım: 'Atatürk konulu şiir ve kompozisyon çalışması', Aralık: 'Okul gazetesi veya duvar dergisinin hazırlanması', Şubat: 'Sınıflar arası bilgi yarışması', Mart: '21 Mart Dünya Şiir Günü şiir dinletisi', Nisan: 'Kütüphane Haftası söyleşisi (yazar veya şair ile)', Mayıs: 'Öykü ve şiir yarışması ile ödül töreni' },
    'Bilim, Fen ve Teknoloji': { Ekim: 'Bilim insanlarının hayatları üzerine pano', Kasım: 'Basit deney gösterileri', Aralık: 'Enerji tasarrufu üzerine araştırma', Şubat: 'Bilim fuarı için proje konularının belirlenmesi', Mart: 'Bilim ve Teknoloji Haftası etkinlikleri', Nisan: 'TÜBİTAK proje başvurularının hazırlanması', Mayıs: 'Okul bilim fuarı' },
    'Çevre Koruma': { Ekim: 'Okul bahçesi ve çevre temizliği', Kasım: 'Atık kâğıt ve pil toplama kampanyası', Aralık: 'Enerji ve su tasarrufu afişleri', Şubat: 'Sıfır atık uygulamalarının tanıtımı', Mart: 'Orman Haftası fidan dikimi', Nisan: 'Okul bahçesinde çiçek ve sebze yetiştirme', Haziran: 'Dünya Çevre Günü ve Çevre Koruma Haftası etkinlikleri' },
    'Kütüphanecilik': { Ekim: 'Okul kütüphanesinin düzenlenmesi ve kayıt sistemi', Kasım: 'Kitap ödünç verme nöbet çizelgesi', Aralık: 'Kitap bağışı kampanyası', Şubat: 'Ayın kitabı panosu', Mart: 'Kütüphane Haftası etkinlikleri', Nisan: 'Okuma yarışması', Mayıs: 'Yıl sonu kitap sayımı ve onarımı' },
    'Spor': { Ekim: 'Sınıflar arası futbol ve voleybol turnuvası', Kasım: 'Sağlıklı yaşam ve hareket bilgilendirmesi', Aralık: 'Masa tenisi turnuvası', Şubat: 'Okul takımlarının seçimi ve antrenmanları', Mart: 'İlçe okul sporları müsabakalarına katılım', Nisan: 'Atletizm yarışları', Mayıs: '19 Mayıs gösteri hazırlığı ve spor şenliği' },
    'Satranç': { Ekim: 'Satranç taşlarının hareketleri ve temel kurallar', Kasım: 'Açılış ilkeleri ve basit taktikler', Aralık: 'Sınıflar arası satranç turnuvası', Şubat: 'Mat kombinasyonları ve oyun sonları', Mart: 'Simültane gösteri maçı', Nisan: 'İlçe satranç turnuvasına hazırlık', Mayıs: 'Okul satranç şampiyonası ve ödül töreni' },
    'Sağlık, Temizlik ve Beslenme': { Ekim: 'El yıkama ve kişisel temizlik eğitimi', Kasım: 'Sağlıklı beslenme ve kantin denetimi', Aralık: 'Ağız ve diş sağlığı bilgilendirmesi', Şubat: 'Bulaşıcı hastalıklardan korunma panosu', Mart: 'Su içme alışkanlığı kampanyası', Nisan: '7 Nisan Dünya Sağlık Günü etkinliği', Mayıs: 'Sağlıklı beslenme ve hareket haftası' },
    'Kızılay ve Kan Bağışı': { Ekim: 'Kızılay Haftası hazırlıkları', Kasım: 'Kızılay Haftası etkinlikleri ve yardım kampanyası', Aralık: 'İhtiyaç sahibi öğrenciler için kışlık yardım', Şubat: 'Afetlerde Kızılay’ın görevleri sunumu', Mart: 'Kan bağışının önemi bilgilendirmesi', Nisan: 'Kitap ve kırtasiye yardım kampanyası', Mayıs: 'Gönüllülük çalışmalarının değerlendirilmesi' },
    'Trafik Güvenliği ve İlk Yardım': { Ekim: 'Okul çevresinde trafik işaretleri gezisi', Kasım: 'Temel ilk yardım bilgilendirmesi', Aralık: 'Okul servis kurallarının tanıtımı', Şubat: 'Yaya geçidi ve güvenli yol kullanımı panosu', Mart: 'İlk yardım uygulamalı tatbikatı', Nisan: 'Bisiklet ve kask kullanımı semineri', Mayıs: 'Karayolu Trafik Güvenliği Haftası etkinlikleri' },
    'Tiyatro': { Ekim: 'Drama ve doğaçlama çalışmaları', Kasım: 'Atatürk konulu kısa skeç hazırlığı', Aralık: 'Oyun metninin seçimi ve rol dağılımı', Şubat: 'Prova çalışmaları', Mart: '27 Mart Dünya Tiyatro Günü gösterisi', Nisan: '23 Nisan gösterisi hazırlığı', Mayıs: 'Yıl sonu tiyatro gösterisi' },
    'Müzik': { Ekim: 'Okul korosunun kurulması ve ses çalışmaları', Kasım: '10 Kasım için ağıt ve marş çalışması', Aralık: 'Çalgı tanıtımı ve dinleti', Şubat: 'Türk halk müziği ve sanat müziği eserleri', Mart: 'İstiklal Marşı’nın doğru söylenmesi çalışması', Nisan: '23 Nisan şarkı ve marş hazırlığı', Mayıs: 'Yıl sonu konseri' },
    'Resim': { Ekim: 'Resim tekniklerinin tanıtımı', Kasım: 'Atatürk portresi ve afiş çalışması', Aralık: 'Okul panolarının süslenmesi', Şubat: 'Doğadan gözlem çizimleri', Mart: 'Belirli gün ve haftalar afiş yarışması', Nisan: '15 Nisan Dünya Sanat Günü etkinliği', Haziran: 'Yıl sonu resim sergisi' },
    'Fotoğrafçılık': { Ekim: 'Fotoğraf makinesi ve telefonla çekim teknikleri', Kasım: 'Işık ve kompozisyon çalışması', Aralık: 'Okul etkinliklerinin fotoğraflanması', Şubat: 'Doğa ve şehir fotoğrafı gezisi', Mart: 'Fotoğraf seçimi ve düzenleme', Nisan: 'Okulum konulu fotoğraf yarışması', Mayıs: 'Fotoğraf sergisi' },
    'Gezi, Tanıtma ve Turizm': { Ekim: 'İlimizin tarihî ve turistik yerlerinin araştırılması', Kasım: 'Müze gezisi planlaması', Aralık: 'Yöresel yemek ve el sanatları tanıtım panosu', Şubat: 'Tanıtım broşürü hazırlığı', Mart: 'Tarihî mekân gezisi', Nisan: 'Turizm Haftası etkinlikleri', Mayıs: 'Gezi izlenimlerinin sergilenmesi' },
    'Sivil Savunma': { Ekim: 'Okul acil durum planı ve tahliye yollarının tanıtımı', Kasım: '12 Kasım Afet Eğitimi Hazırlık Günü deprem tatbikatı', Aralık: 'Yangın söndürme tüpü kullanımı', Şubat: '28 Şubat Sivil Savunma Günü etkinliği', Mart: 'Afet çantası hazırlama', Nisan: 'Tahliye tatbikatı', Mayıs: 'Afet bilinci panosu' },
    'Değerler Eğitimi': { Ekim: 'Ayın değeri panosu', Kasım: 'Saygı ve sevgi konulu hikâye okuma', Aralık: 'Yardımlaşma kampanyası', Şubat: 'Dostluk ve arkadaşlık etkinliği', Mart: 'Merhamet konulu drama', Nisan: 'Sorumluluk projesi', Mayıs: 'Aile bütünlüğü konulu mektup çalışması' },
    'Yeşilay': { Ekim: 'Bağımlılık türleri hakkında bilgilendirme', Kasım: 'Sağlıklı yaşam ve spor etkinliği', Aralık: 'Teknoloji bağımlılığı semineri', Şubat: 'Yeşilay Haftası hazırlığı', Mart: '1-7 Mart Yeşilay Haftası etkinlikleri', Nisan: 'Sigara ve zararlı alışkanlıklar afiş yarışması', Mayıs: 'Bağımlılıkla mücadele farkındalık yürüyüşü' },
    'Hayvanları Sevme ve Koruma': { Ekim: '4 Ekim Hayvanları Koruma Günü etkinliği', Kasım: 'Sokak hayvanları için mama ve su kabı yerleştirme', Aralık: 'Kışın hayvanlara yardım kampanyası', Şubat: 'Hayvan hakları konulu pano', Mart: 'Kuş yuvası yapımı', Nisan: 'Veteriner hekimle söyleşi', Mayıs: 'Doğal yaşam alanları gezisi' },
    'Halk Oyunları': { Ekim: 'Yöresel oyunların tanıtımı', Kasım: 'Temel figür çalışmaları', Aralık: 'Yöresel kıyafetlerin araştırılması', Şubat: 'Ekip çalışması ve prova', Mart: 'Bölgesel halk oyunları gösterisi hazırlığı', Nisan: '23 Nisan gösterisi', Mayıs: '19 Mayıs gösterisi ve yarışmalara katılım' },
    'Kodlama ve Robotik': { Ekim: 'Avrupa Kod Haftası blok tabanlı kodlama etkinliği', Kasım: 'Algoritma ve akış şeması çalışmaları', Aralık: 'Basit robot devreleri', Şubat: 'Sensörlerle proje tasarımı', Mart: 'Robot yarışması hazırlığı', Nisan: 'Proje sunumu', Mayıs: 'Okul robotik şenliği' },
    'Felsefe ve Düşünce': { Ekim: 'Soru sorma ve tartışma kuralları', Kasım: 'Dünya Felsefe Günü etkinliği', Aralık: 'Düşünce deneyleri', Şubat: 'Eleştirel düşünme atölyesi', Mart: 'Felsefi metin okumaları', Nisan: 'Panel ve tartışma', Mayıs: 'Deneme yazma yarışması' },
    'Bilinçli Tüketici': { Ekim: 'Tüketici hakları ve fatura okuma', Kasım: 'Etiket okuma ve son kullanma tarihi', Aralık: 'Tutum, Yatırım ve Türk Malları Haftası etkinliği', Şubat: 'Bütçe yapma ve tasarruf', Mart: '15 Mart Dünya Tüketici Hakları Günü', Nisan: 'Reklamların etkisi tartışması', Mayıs: 'İsrafı önleme kampanyası' },
    'Engellilerle Dayanışma': { Ekim: 'Engel türlerinin tanıtımı', Kasım: 'Okulda erişilebilirlik incelemesi', Aralık: '3 Aralık Dünya Engelliler Günü etkinliği', Şubat: 'Türk işaret dili temel ifadeler', Mart: 'Kaynaştırma öğrencileriyle ortak etkinlik', Nisan: 'Özel eğitim kurumu ziyareti', Mayıs: 'Engelliler Haftası etkinlikleri' },
    'Okul Güvenliği': { Ekim: 'Okul güvenliği kurallarının tanıtımı', Kasım: 'Akran zorbalığını önleme', Aralık: 'Okul çevresi güvenlik incelemesi', Şubat: 'Güvenli internet kullanımı', Mart: 'Acil durum tatbikatı', Nisan: 'Okul kurallarına uyum panosu', Mayıs: 'Güvenli okul anketi ve değerlendirme' },
    'İzcilik': { Ekim: 'İzci andı ve kuralları', Kasım: 'Düğüm ve bağ çalışmaları', Aralık: 'Pusula ve harita okuma', Şubat: '22 Şubat Dünya İzcilik Günü', Mart: 'Doğa yürüyüşü', Nisan: 'Kamp hazırlığı', Mayıs: 'Günübirlik kamp etkinliği' },
    'Münazara': { Ekim: 'Münazara kurallarının öğretilmesi', Kasım: 'Konuşma ve diksiyon çalışmaları', Aralık: 'Sınıf içi deneme münazarası', Şubat: 'Kanıt toplama ve argüman kurma', Mart: 'Okul münazara turnuvası', Nisan: 'İlçe münazara yarışmasına hazırlık', Mayıs: 'Final münazarası' },
    'Bilişim ve İnternet': { Ekim: 'Güvenli internet ve dijital vatandaşlık', Kasım: 'Ofis yazılımlarıyla belge hazırlama', Aralık: 'Okul web sayfası veya dijital pano içeriği', Şubat: 'Güvenli İnternet Günü etkinliği', Mart: 'Bilgi kirliliği ve doğru bilgiye ulaşma', Nisan: 'Kodlama ile basit oyun tasarımı', Mayıs: 'Dijital proje sergisi' },
    'SİBERAY': { Ekim: 'Siber güvenlik kavramları ve güçlü şifre oluşturma', Kasım: 'Sosyal medyada mahremiyet ve kişisel verilerin korunması', Aralık: 'Siber zorbalık ve bildirme yolları', Şubat: 'Güvenli İnternet Günü etkinliği', Mart: 'Dolandırıcılık ve sahte bağlantıları tanıma', Nisan: 'Ailelere yönelik bilinçli internet broşürü', Mayıs: 'Siber güvenlik farkındalık sunumu' }
  };
  function kulupIcerik(k) { k = String(k || '').replace(/\s*Kulübü\s*$/i, ''); return KULUP_ICERIK[k] || null; }

  // Ortaokulda "toplum hizmeti çalışmaları", ortaöğretimde "sosyal sorumluluk programı" (MEB 2024 Uygulama Kılavuzu)
  function thAd(p) { return kademeLise(p) && !/ortaokul/i.test(p.okul || '') ? 'sosyal sorumluluk programı' : 'toplum hizmeti çalışmaları'; }
  function kulupPlani(p, v) {
    var ki = kulupIcerik(v.kulup);
    return kulupPlaniGenel(p, v).map(function (x) { return ki && ki[x.b] ? { b: x.b, a: x.a, m: x.m + '\n' + ki[x.b] } : x; });
  }
  // Kulübe özel çalışmalar tek cümlede (aylar verilirse yalnız o aylar)
  function kulupBaslica(v, aylar) {
    var ki = kulupIcerik(v.kulup) || {};
    return (aylar || Object.keys(ki)).filter(function (a) { return ki[a]; }).map(function (a) { return ki[a]; }).join('; ');
  }
  // Yıl sonu raporu: o ayın kayıtlı aylık raporu varsa oradaki çalışmalar, yoksa yıllık plandakiler
  function kulupYapilanlar(p, v) {
    var kayit = {};
    if (window.App && App.belgeler) App.belgeler().forEach(function (b) { var g = b.degerler || {}; if (b.sablon === 'kulup-aylik' && g.kulup === v.kulup && !kayit[g.ay] && (g.calismalar || []).length) kayit[g.ay] = g.calismalar.map(function (m) { return m.b; }).filter(Boolean).join('\n'); });
    return kulupPlani(p, v).map(function (x) { return { b: x.b, m: kayit[x.b] || x.m }; });
  }
  function kulupPlaniGenel(p, v) {
    var k = v.kulup || 'Kulüp', th = thAd(p);
    return [
      { b: 'Eylül', a: 'Kulübü örgütlemek ve yıllık çalışmaları planlamak', m: 'Öğrencilerin kulübe kaydı\nKulüp ilk toplantısı, öğrenci kulübü temsilcisi ve yönetim kurulunun seçimi\nYıllık çalışma planının hazırlanması' },
      { b: 'Ekim', a: 'Kulübün amaç ve çalışma alanlarını tanıtmak; millî bilinci güçlendirmek', m: k + ' amaç ve çalışma alanlarının üyelere tanıtılması\n29 Ekim Cumhuriyet Bayramı etkinliklerine katılım' },
      { b: 'Kasım', a: 'Atatürk sevgisini pekiştirmek; kulüp çalışmalarını görünür kılmak', m: '10 Kasım Atatürk’ü Anma etkinliklerine katılım\nKulüp panosunun hazırlanması' },
      { b: 'Aralık', a: 'Üyeleri ' + th + ' konusunda bilgilendirmek', m: 'Bakanlığın öğrenci eğitim sunumu ile üyelere ' + th + ' eğitiminin verilmesi\nKulüp konusuyla ilgili araştırma ve sunum' },
      { b: 'Ocak', a: 'Birinci dönemi değerlendirmek; çalışma gruplarını oluşturmak', m: 'Kulüp üyelerinin küçük gruplara ayrılması\nBirinci dönem çalışmalarının değerlendirilmesi' },
      { b: 'Şubat', a: 'Grupların etkinlik ve proje fikirlerini geliştirmek', m: 'Grupların ' + th + ' kapsamında etkinlik/proje fikirlerini belirlemesi\nÇalışma planının okul koordinatörüne sunulması' },
      { b: 'Mart', a: 'Planlanan etkinlikleri uygulamak; millî değerleri yaşatmak', m: 'İstiklal Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü etkinliklerine katılım\n' + th.charAt(0).toUpperCase() + th.slice(1) + ' etkinliklerinin uygulanması' },
      { b: 'Nisan', a: 'Etkinlikleri sürdürmek ve kayıt altına almak', m: '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı etkinliklerine katılım\nYapılan etkinliklerin e-Okul Sosyal Etkinlik Modülüne işlenmesi' },
      { b: 'Mayıs', a: 'Çalışmaların sonuçlarını değerlendirmek ve paylaşmak', m: '19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramı etkinliklerine katılım\nEtkinlik sonuçlarının değerlendirilmesi ve okul sitesi/panoda paylaşılması' },
      { b: 'Haziran', a: 'Yılı değerlendirmek ve ürünleri sergilemek', m: 'Yıl sonu etkinlik haftasında kulüp çalışmalarının sergilenmesi\nYıl içi çalışmaların değerlendirilmesi, yıl sonu raporunun hazırlanması' }
    ];
  }
  function olur(p, t) {
    return { t: 'tablo', cizgisiz: true, ortala: true, g: [50, 50], s: [['', 'OLUR\n' + tarih(t) + '\n\n' + bos(p.mudur, '..............................') + '\nOkul Müdürü']] };
  }

  // ---------------- DİLEKÇE ----------------
  function dilekce(p, v, govde, ekler, il, makam) {
    // il: dilekçe il millî eğitim müdürlüğüne yazılır (askerdeyken atananlar); makam: başka bir makam (disiplin kurulu)
    var bl = [
      { t: 'bosluk', n: 2 },
      makam ? { t: 'p', m: U(makam), b: true, h: 'c' } : il ? { t: 'p', m: U(bos(v.il || p.il, '..........')) + ' İL MİLLÎ EĞİTİM MÜDÜRLÜĞÜNE', b: true, h: 'c' } : { t: 'p', m: U(bos(p.okul, 'OKUL')) + ' MÜDÜRLÜĞÜNE', b: true, h: 'c' },
      { t: 'p', m: il || makam ? '' : U(bos(p.ilce, 'İLÇE')), b: true, h: 'r' },
      { t: 'bosluk', n: 2 },
      { t: 'p', m: String(govde || '').replace(/(^|[^\d.])([.!?]\s+)([a-zçğıöşü])/g, function (m, o, a, b) { return o + a + b.toLocaleUpperCase('tr-TR'); }), ind: true },
      { t: 'p', m: 'Gereğini bilgilerinize arz ederim.', ind: true },
      { t: 'bosluk' },
      { t: 'tablo', cizgisiz: true, g: [50, 50], s: [['', tarih(v.tarih) + '\n\n' + bos(p.ogretmen, 'Ad Soyad') + '\n' + bos(p.brans, '') + ' ' + bos(p.unvan, 'Öğretmeni') + '\nİmza']], ortala: true },
      { t: 'bosluk' },
      { t: 'p', m: 'Adres: ' + bos(v.yeniAdres || v.adres || p.adres, '') + '\nTelefon: ' + bos(v.telefon || p.telefon, ''), h: 'l' }
    ];
    var e = satirlar(ekler);
    if (e.length) {
      bl.push({ t: 'p', m: 'EKLER:', b: true, h: 'l' });
      bl.push({ t: 'liste', m: e });
    }
    return bl;
  }
  var dilekceAlanlari = function (extra, ekV) {
    return [{ k: 'tarih', l: 'Dilekçe tarihi', tip: 'tarih', v: bugun }].concat(extra || []).concat([
      { k: 'adres', l: 'Adres', tip: 'metin', v: function (p) { return p.adres || ''; } },
      { k: 'telefon', l: 'Telefon', tip: 'yazi', v: function (p) { return p.telefon || ''; } },
      { k: 'ekler', l: 'Ekler (her satıra bir)', tip: 'metin', v: (ekV || '') }
    ]);
  };

  var S = [];
  // Öğrenci seçilen evraklarda önce sınıf sorulur, öğrenci listesi o sınıftan gelir
  function sinifOnce(x) {
    var al = x.alanlar || [], oi = -1, si = -1;
    al.forEach(function (a, i) { if (a.k === 'ogrenci' && oi < 0) oi = i; if (a.k === 'sinif' && si < 0) si = i; });
    if (oi >= 0 && si > oi) { var sa = al.splice(si, 1)[0]; al.splice(oi, 0, sa); }
  }

  // ===== TOPLANTI =====
  // Toplantıya katılan/başkanlık eden idareci: müdür yardımcısı (profilde varsa) veya okul müdürü
  function idareciSecenek(p) {
    var o = [];
    var t = function (x) { return String(x || '').trim(); };
    if (t(p.mudurYrd)) o.push(t(p.mudurYrd) + ' - Müdür Yardımcısı');
    if (t(p.mudur)) o.push(t(p.mudur) + ' - Okul Müdürü');
    return o.length ? o : ['.............................. - Müdür Yardımcısı'];
  }
  function idareciV(p) { return idareciSecenek(p)[0]; }

  S.push({
    id: 'zumre', mesleki: true, kat: 'Toplantılar', ad: 'Zümre Öğretmenler Toplantısı Tutanağı',
    acik: 'Sene başı, 2. dönem başı ve sene sonu zümre toplantıları için. Gündem döneme göre otomatik dolar.',
    alanlar: [
      { k: 'donem', l: 'Toplantı', tip: 'secim', se: function (p) { return kademeLise(p) ? ['Sene başı', '1. dönem (Kasım)', '2. dönem başı', '2. dönem (Nisan)', 'Sene sonu'] : ['Sene başı', '2. dönem başı', 'Sene sonu']; }, v: function (p) { var m = ayNo(); if (kademeLise(p) && m === 11) return '1. dönem (Kasım)'; if (kademeLise(p) && m === 4) return '2. dönem (Nisan)'; return m >= 7 && m <= 10 ? 'Sene başı' : (m >= 11 || m <= 3) ? '2. dönem başı' : 'Sene sonu'; } },
      { k: 'ders', l: 'Ders / zümre', tip: 'yazi', v: function (p) { if (kademeTur(p) === 'ilkokul' && /^sınıf/i.test(String(p.brans || '').trim())) return 'Sınıf öğretmenliği'; return p.brans && window.App && App.dersEslestir ? (App.bransDersi ? App.bransDersi(p) : App.dersEslestir(p.brans)) : (p.brans || ''); } },
      { k: 'sinifDuzeyi', l: 'Sınıf düzeyleri (ör. 5, 6, 7, 8. sınıflar)', tip: 'yazi', v: function (p) { if (kademeTur(p) === 'okuloncesi') { var y = []; siniflar(p).forEach(function (x) { var m = x.match(/(\d)\s*ya[şs]/i); if (m && y.indexOf(m[1]) < 0) y.push(m[1]); }); return y.length ? y.sort().join(', ') + ' yaş grupları' : '36-72 ay grupları'; } var g = []; siniflar(p).forEach(function (x) { var m = x.match(/\d+/); if (m && g.indexOf(m[0]) < 0) g.push(m[0]); }); g.sort(function (a, b) { return a - b; }); return g.length ? g.join(', ') + '. sınıflar' : ''; } },
      { k: 'tarih', l: 'Toplantı tarihi', tip: 'tarih', v: donemTarihi, bagli: ['donem'] },
      { k: 'saat', l: 'Saat', tip: 'saat', v: '14:00' },
      { k: 'yer', l: 'Toplantı yeri', tip: 'yazi', v: 'Öğretmenler Odası' },
      { k: 'idareci', l: 'Toplantıya katılan idareci (Yönerge md. 12: müdür veya görevlendirdiği müdür yardımcısı)', tip: 'secim', serbest: true, se: idareciSecenek, v: idareciV, hatirla: 'zumre_idareci' },
      { k: 'katilimcilar', l: 'Katılan öğretmenler (her satıra "Ad Soyad - Görev"; ilk satır zümre başkanı)', tip: 'metin', v: zumreListesi },
      { k: 'gundem', l: 'Gündem maddeleri ve görüşmeler', tip: 'maddeler', v: zumreGundem, bagli: ['donem', 'ders', 'katilimcilar', 'idareci'] },
      { k: 'kararlar', l: 'Alınan kararlar (her satıra bir)', tip: 'metin', v: zumreKararlar, bagli: ['donem'] }
    ],
    olustur: function (v, p) {
      var k = kisiler(v.katilimcilar), id = kisiler(v.idareci)[0];
      if (k[0]) k[0] = { ad: k[0].ad, unvan: 'Zümre Başkanı' };
      if (id && !/^\.+$/.test(id.ad)) k = k.concat([{ ad: id.ad, unvan: id.unvan || 'Müdür Yardımcısı' }]);
      return [
        // İlkokulda zümre sınıf düzeyine göre kurulur: "2. SINIF ÖĞRETMENLERİ ZÜMRE..." (Eğitim Kurulları ve Zümreleri Yönergesi md. 12)
        { t: 'baslik', m: ustBaslik(p, (kademeTur(p) === 'ilkokul' && (/^sınıf/i.test(v.ders || '') || (!String(v.ders || '').trim() && /^sınıf/i.test(String(p.brans || '').trim()))) ? (function () { var g = String(v.sinifDuzeyi || '').match(/\d+/g) || []; return (g.length === 1 ? g[0] + '. sınıf' : 'sınıf') + ' öğretmenleri '; })() : kademeKucuk(p) && /^(sınıf|okul öncesi)/i.test(v.ders || '') ? sinifUnvan(p).replace(/Öğretmeni$/, 'öğretmenliği') + ' ' : bos(v.ders, '') + ' dersi ') + (v.donem || '') + ' zümre öğretmenler toplantısı tutanağı') },
        { t: 'tablo', solBaslik: true, g: [30, 70], s: [
          ['Toplantı tarihi', tarih(v.tarih) + (v.saat ? ' - ' + v.saat : '')],
          ['Toplantı yeri', bos(v.yer)],
          ['Sınıf düzeyleri', bos(v.sinifDuzeyi)],
          ['Katılanlar', k.map(function (x) { return x.ad; }).join(', ')]
        ] },
        { t: 'bas2', m: 'GÜNDEM' },
        gundemListesi(v.gundem),
        { t: 'bas2', m: 'GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ' }
      ].concat(maddeBloklari(v.gundem)).concat([
        { t: 'bas2', m: 'ALINAN KARARLAR' },
        { t: 'liste', m: satirlar(v.kararlar) },
        { t: 'bosluk' },
        { t: 'imza', k: k, kolon: 3 },
        onay(p, v.tarih)
      ]);
    }
  });

  S.push({
    id: 'sok', kat: 'Toplantılar', ad: 'Şube Öğretmenler Kurulu (ŞÖK) Tutanağı', ktDegil: ['okuloncesi', 'ilkokul'],
    acik: 'Okul müdürü veya görevlendirdiği müdür yardımcısı başkanlığında şubede ders okutan öğretmenler ve rehber öğretmenle yapılır. Ortaokulda Ekim, Şubat ve Haziran; lisede Kasım ve Nisan aylarında toplanır (Eğitim Kurulları ve Zümreleri Yönergesi). İlkokulda bu kurul oluşturulmaz.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'donem', l: 'Toplantı', tip: 'secim', se: sokDonemleri, v: sokDonemV },
      { k: 'tarih', l: 'Toplantı tarihi', tip: 'tarih', v: donemTarihi, bagli: ['donem'] },
      { k: 'saat', l: 'Saat', tip: 'saat', v: '15:00' },
      { k: 'baskan', l: 'Kurul başkanı (okul müdürü veya görevlendirdiği müdür yardımcısı)', tip: 'secim', serbest: true, se: idareciSecenek, v: idareciV, hatirla: 'sok_baskan' },
      { k: 'yer', l: 'Toplantı yeri', tip: 'yazi', v: 'Öğretmenler Odası' },
      { k: 'katilimcilar', l: 'Şubeye giren öğretmenler (her satıra "Ad Soyad - Ders"; ilk satır sınıf rehber öğretmeni)', tip: 'metin', bagli: ['sinif'], hatirla: 'sok_katilimcilar',
        v: subeOgretmenleri },
      { k: 'gundem', l: 'Gündem maddeleri ve görüşmeler', tip: 'maddeler', v: sokGundem, bagli: ['sinif', 'donem', 'baskan'] },
      { k: 'kararlar', l: 'Alınan kararlar (her satıra bir)', tip: 'metin', v: sokKararlar, bagli: ['donem'] }
    ],
    olustur: function (v, p) {
      // Adı yazılmamış satırlar ("Türkçe Öğretmeni") yalnızca unvan olarak gelir, ad imza sırasında elle yazılır
      var k = satirlar(v.katilimcilar).map(function (l) { return /-/.test(l) ? kisiler(l)[0] : { ad: '', unvan: l }; }), bk = kisiler(v.baskan)[0];
      var imz = (bk ? [{ ad: bk.ad, unvan: 'Kurul Başkanı (' + (bk.unvan || 'Okul Müdürü') + ')' }] : []).concat(k);
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.sinif, '') + ' şubesi ' + String(v.donem || '').replace(/\s*\(.*\)/, '') + ' şube öğretmenler kurulu toplantı tutanağı') },
        { t: 'tablo', solBaslik: true, g: [30, 70], s: [
          ['Toplantı tarihi', tarih(v.tarih) + (v.saat ? ' - ' + v.saat : '')],
          ['Toplantı yeri', bos(v.yer)],
          ['Kurul başkanı', bk ? bk.ad + (bk.unvan ? ' (' + bk.unvan + ')' : '') : bos('')],
          ['Katılanlar', k.map(function (x) { return x.ad ? x.ad + ' (' + x.unvan + ')' : x.unvan; }).join(', ')]
        ] },
        { t: 'bas2', m: 'GÜNDEM' },
        gundemListesi(v.gundem),
        { t: 'bas2', m: 'GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ' }
      ].concat(maddeBloklari(v.gundem)).concat([
        { t: 'bas2', m: 'ALINAN KARARLAR' },
        { t: 'liste', m: satirlar(v.kararlar) },
        { t: 'bosluk' },
        // İmzalar sütunlu tabloda: adı yazılmamış satırın adı imza sırasında elle yazılır
        { t: 'bas2', m: 'KATILANLAR' },
        { t: 'tablo', bas: true, g: [8, 32, 38, 22], s: [['S.No', 'Adı Soyadı', 'Branşı / Görevi', 'İmza']].concat(imz.map(function (x, i) { return [String(i + 1), x.ad || '', x.unvan || '', '']; })) }
      ]);
    }
  });

  S.push({
    id: 'veli-toplanti', kat: 'Toplantılar', ad: 'Veli Toplantısı Tutanağı',
    acik: 'Dönem başı sınıf veli toplantısı. Gündem 1. ve 2. döneme göre dolar.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'donem', l: 'Toplantı', tip: 'secim', se: ['1. dönem', '2. dönem'], v: function () { var m = ayNo(); return m >= 8 || m <= 1 ? '1. dönem' : '2. dönem'; } },
      { k: 'tarih', l: 'Toplantı tarihi', tip: 'tarih', v: donemTarihi, bagli: ['donem'] },
      { k: 'saat', l: 'Saat', tip: 'saat', v: '15:00' },
      { k: 'yer', l: 'Toplantı yeri', tip: 'yazi', v: 'Sınıf' },
      { k: 'veliSayisi', l: 'Katılan veli sayısı', tip: 'sayi', v: '' },
      { k: 'temsilci', l: 'Sınıf veli temsilcisi (seçildiyse)', tip: 'yazi', v: '' },
      { k: 'gundem', l: 'Gündem maddeleri ve görüşmeler', tip: 'maddeler', v: veliGundem, bagli: ['donem'] },
      { k: 'kararlar', l: 'Alınan kararlar (her satıra bir)', tip: 'metin', bagli: ['donem'], v: function (p, v) {
        var kucuk = kademeTur(p) === 'okuloncesi';
        return (v.donem === '2. dönem' ? [
          kucuk ? 'Birinci dönemde desteklenmesi gereken gelişim alanları için evde yapılacak etkinlikler velilerle paylaşılacaktır.' : 'Birinci dönemde başarısı düşen öğrencilerin velileriyle birebir görüşme yapılacaktır.',
          'Devamsızlığı fazla olan öğrencilerin durumu velileriyle birlikte izlenecektir.',
          kucuk ? 'Evde her gün birlikte kitap okuma saatine devam edilecektir.' : 'Evde günlük düzenli ders çalışma ve kitap okuma saatine devam edilecektir.'] : [
          kucuk ? 'Çocukların okula düzenli devamı için veliler gerekli özeni gösterecektir.' : 'Veliler öğrencilerin devam durumunu e-Okul Veli Bilgilendirme Sistemi üzerinden düzenli takip edecektir.',
          kucuk ? 'Evde her gün birlikte kitap okuma saati belirlenecektir.' : 'Evde günlük düzenli ders çalışma ve kitap okuma saati belirlenecektir.',
          'Veli görüşmeleri önceden randevu alınarak yapılacaktır.']).join('\n');
      } }
    ],
    olustur: function (v, p) {
      var imza = [{ ad: bos(p.ogretmen, 'Ad Soyad'), unvan: sinifUnvan(p) }];
      if (v.temsilci) imza.push({ ad: v.temsilci, unvan: 'Sınıf Veli Temsilcisi' });
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.sinif, '') + ' sınıfı ' + (v.donem || '') + ' veli toplantısı tutanağı') },
        { t: 'tablo', solBaslik: true, g: [30, 70], s: [
          ['Toplantı tarihi', tarih(v.tarih) + (v.saat ? ' - ' + v.saat : '')],
          ['Toplantı yeri', bos(v.yer)],
          ['Katılan veli sayısı', bos(v.veliSayisi, '......')]
        ] },
        { t: 'bas2', m: 'GÜNDEM' },
        gundemListesi(v.gundem),
        { t: 'bas2', m: 'GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ' }
      ].concat(maddeBloklari(v.gundem)).concat([
        { t: 'bas2', m: 'ALINAN KARARLAR' },
        { t: 'liste', m: satirlar(v.kararlar) },
        { t: 'bosluk' },
        { t: 'imza', k: imza, kolon: 2 },
        onay(p, v.tarih)
      ]);
    }
  });

  S.push({
    id: 'veli-katilim', kat: 'Toplantılar', ad: 'Veli Toplantısı Katılım Listesi',
    acik: 'Öğrenci adlarını yapıştırırsan liste otomatik dolar; boş satır sayısını da seçebilirsin.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      // Katılım listesi tutanakla aynı toplantının belgesidir: aynı sınıfın kayıtlı tutanağı varsa onun tarihi, yoksa tutanağın önereceği tarih
      { k: 'tarih', l: 'Toplantı tarihi', tip: 'tarih', bagli: ['sinif'], v: function (p, v) {
        var B = window.App && App.belgeler ? App.belgeler() : [], t = B.filter(function (b) { return b.sablon === 'veli-toplanti' && b.degerler && (!v.sinif || b.degerler.sinif === v.sinif) && b.degerler.tarih; })[0];
        if (t) return t.degerler.tarih;
        var m = ayNo(); return donemTarihi(p, { donem: m >= 8 || m <= 1 ? '1. dönem' : '2. dönem' });
      } },
      { k: 'ogrenciler', l: 'Öğrenci adları (her satıra bir, isteğe bağlı)', tip: 'metin', bagli: ['sinif'], v: function (p, v) { return ogrenciSatirlari(v.sinif); } },
      { k: 'satir', l: 'Toplam satır sayısı', tip: 'sayi', v: '30' }
    ],
    olustur: function (v, p) {
      var ogr = satirlar(v.ogrenciler);
      var n = Math.max(ogr.length, parseInt(v.satir, 10) || 0);
      var rows = [['S.No', 'Öğrencinin Adı Soyadı', 'Velinin Adı Soyadı', 'Yakınlığı', 'İmza']];
      for (var i = 0; i < n; i++) rows.push([String(i + 1), ogr[i] || '', '', '', '']);
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.sinif, '') + ' sınıfı veli toplantısı katılım listesi') },
        { t: 'p', m: 'Toplantı tarihi: ' + tarih(v.tarih), h: 'l' },
        { t: 'tablo', bas: true, g: [8, 32, 30, 14, 16], s: rows },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, 'Ad Soyad'), unvan: sinifUnvan(p) }], kolon: 1 }
      ];
    }
  });

  // ===== GÖRÜŞME =====
  S.push({
    id: 'veli-gorusme', kat: 'Görüşme Formları', ad: 'Veli Görüşme Formu',
    acik: 'Randevulu, yüz yüze, telefonla veya çevrim içi yapılan veli görüşmelerinin kaydı.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'no', l: 'Okul no', tip: 'yazi', v: '' },
      { k: 'veli', l: 'Velinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'yakinlik', l: 'Yakınlığı', tip: 'secim', se: ['Annesi', 'Babası', 'Diğer'], v: 'Annesi' },
      { k: 'tarih', l: 'Görüşme tarihi', tip: 'tarih', v: bugun },
      { k: 'saat', l: 'Saat', tip: 'saat', v: '' },
      { k: 'sekil', l: 'Görüşme şekli', tip: 'secim', se: ['Yüz yüze (randevulu)', 'Yüz yüze', 'Telefon', 'Çevrim içi'], v: 'Yüz yüze (randevulu)' },
      { k: 'talep', l: 'Görüşmeyi talep eden', tip: 'secim', se: ['Öğretmen', 'Veli', 'Okul idaresi', 'Rehberlik servisi'], v: 'Öğretmen' },
      { k: 'konu', l: 'Görüşmenin konusu', tip: 'secim', se: ['Akademik başarı', 'Devamsızlık', 'Davranış', 'Sağlık', 'Sosyal ilişkiler', 'Diğer'], v: 'Akademik başarı' },
      { k: 'konusulanlar', l: 'Görüşmede konuşulanlar', tip: 'metin', v: '' },
      { k: 'kararlar', l: 'Alınan kararlar / öneriler', tip: 'metin', v: '' },
      { k: 'sonraki', l: 'Sonraki görüşme tarihi (varsa)', tip: 'tarih', v: '' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: ustBaslik(p, 'veli görüşme formu') },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [
          ['Öğrencinin adı soyadı', bos(v.ogrenci)], ['Sınıfı / No', bos(v.sinif, '....') + ' / ' + bos(v.no, '....')],
          ['Velinin adı soyadı', bos(v.veli)], ['Yakınlığı', bos(v.yakinlik)],
          ['Görüşme tarihi / saati', tarih(v.tarih) + (v.saat ? ' - ' + v.saat : '')], ['Görüşme şekli', bos(v.sekil)],
          ['Görüşmeyi talep eden', bos(v.talep)], ['Görüşmenin konusu', bos(v.konu)]
        ] },
        { t: 'bas2', m: 'GÖRÜŞMEDE KONUŞULANLAR' }, { t: 'p', m: bos(v.konusulanlar, '\n\n\n') },
        { t: 'bas2', m: 'ALINAN KARARLAR / ÖNERİLER' }, { t: 'p', m: bos(v.kararlar, '\n\n\n') },
        { t: 'p', m: 'Sonraki görüşme tarihi: ' + (v.sonraki ? tarih(v.sonraki) : '..../..../........'), h: 'l' },
        { t: 'bosluk' },
        { t: 'imza', k: [{ ad: bos(v.veli, ''), unvan: 'Veli' }, { ad: bos(p.ogretmen, ''), unvan: bos(p.brans, '') + ' Öğretmeni' }], kolon: 2 }
      ];
    }
  });

  S.push({
    id: 'ogrenci-gorusme', kat: 'Görüşme Formları', ad: 'Öğrenci Görüşme Formu',
    acik: 'Öğrenciyle yapılan bireysel görüşmenin kaydı. Gizlilik gereği yalnızca ilgili kişilerle paylaşın.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'no', l: 'Okul no', tip: 'yazi', v: '' },
      { k: 'tarih', l: 'Görüşme tarihi', tip: 'tarih', v: bugun },
      { k: 'saat', l: 'Saat', tip: 'saat', v: '' },
      { k: 'talep', l: 'Görüşmeyi talep eden', tip: 'secim', se: ['Öğretmen', 'Öğrenci', 'Veli', 'Okul idaresi'], v: 'Öğretmen' },
      { k: 'konu', l: 'Görüşmenin konusu', tip: 'secim', se: ['Akademik başarı', 'Devamsızlık', 'Davranış', 'Arkadaş ilişkileri', 'Aile', 'Kariyer / meslek', 'Diğer'], v: 'Akademik başarı' },
      { k: 'ifade', l: 'Öğrencinin ifadesi / anlattıkları', tip: 'metin', v: '' },
      { k: 'gozlem', l: 'Öğretmenin gözlem ve değerlendirmesi', tip: 'metin', v: '' },
      { k: 'sonuc', l: 'Sonuç ve yapılacaklar', tip: 'metin', v: '' },
      { k: 'yonlendirme', l: 'Rehberlik servisine yönlendirildi mi?', tip: 'secim', se: ['Hayır', 'Evet'], v: 'Hayır' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: ustBaslik(p, 'öğrenci görüşme formu') },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [
          ['Öğrencinin adı soyadı', bos(v.ogrenci)], ['Sınıfı / No', bos(v.sinif, '....') + ' / ' + bos(v.no, '....')],
          ['Görüşme tarihi / saati', tarih(v.tarih) + (v.saat ? ' - ' + v.saat : '')],
          ['Görüşmeyi talep eden', bos(v.talep)], ['Görüşmenin konusu', bos(v.konu)],
          ['Rehberlik servisine yönlendirme', bos(v.yonlendirme)]
        ] },
        { t: 'bas2', m: 'ÖĞRENCİNİN İFADESİ' }, { t: 'p', m: bos(v.ifade, '\n\n\n') },
        { t: 'bas2', m: 'ÖĞRETMENİN GÖZLEM VE DEĞERLENDİRMESİ' }, { t: 'p', m: bos(v.gozlem, '\n\n\n') },
        { t: 'bas2', m: 'SONUÇ VE YAPILACAKLAR' }, { t: 'p', m: bos(v.sonuc, '\n\n\n') },
        { t: 'bosluk' },
        { t: 'imza', k: [{ ad: bos(v.ogrenci, ''), unvan: 'Öğrenci' }, { ad: bos(p.ogretmen, ''), unvan: 'Öğretmen' }], kolon: 2 }
      ];
    }
  });

  S.push({
    id: 'ev-ziyareti', kat: 'Görüşme Formları', ad: 'Ev Ziyareti Formu',
    acik: 'Veli izni ve okul idaresinin bilgisiyle yapılan ev ziyaretlerinin kaydı.',
    alanlar: [
      { k: 'ogrenci', l: 'Öğrencinin adı soyadı', tip: 'yazi', v: '' },
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'veli', l: 'Görüşülen veli', tip: 'yazi', v: '' },
      { k: 'tarih', l: 'Ziyaret tarihi', tip: 'tarih', v: bugun },
      { k: 'ziyaretciler', l: 'Ziyarete katılanlar', tip: 'metin', v: function (p) { return bos(p.ogretmen, 'Ad Soyad') + ' - ' + sinifUnvan(p); } },
      { k: 'amac', l: 'Ziyaretin amacı', tip: 'metin', v: 'Öğrencinin aile ortamını tanımak, okul-aile iş birliğini güçlendirmek.' },
      { k: 'gozlem', l: 'Gözlemler', tip: 'metin', v: '' },
      { k: 'sonuc', l: 'Sonuç ve öneriler', tip: 'metin', v: '' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: ustBaslik(p, 'ev ziyareti formu') },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [
          ['Öğrencinin adı soyadı', bos(v.ogrenci)], ['Sınıfı', bos(v.sinif)], ['Görüşülen veli', bos(v.veli)],
          ['Ziyaret tarihi', tarih(v.tarih)]
        ] },
        { t: 'bas2', m: 'ZİYARETİN AMACI' }, { t: 'p', m: bos(v.amac) },
        { t: 'bas2', m: 'GÖZLEMLER' }, { t: 'p', m: bos(v.gozlem, '\n\n\n') },
        { t: 'bas2', m: 'SONUÇ VE ÖNERİLER' }, { t: 'p', m: bos(v.sonuc, '\n\n') },
        { t: 'imza', k: kisiler(v.ziyaretciler).concat([{ ad: bos(v.veli, ''), unvan: 'Veli' }]), kolon: 3 }
      ];
    }
  });

  // ===== REHBERLİK =====
  S.push({
    id: 'rehberlik-plan', kat: 'Sınıf Rehberliği', ad: 'Sınıf Rehberlik Yıllık Çalışma Planı',
    acik: 'Aylara göre örnek etkinliklerle dolar. Okulunuzun e-Rehberlik programına göre düzenleyin.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun },
      { k: 'aylar', l: 'Aylara göre etkinlikler (her satır bir etkinlik)', tip: 'maddeler', v: rehberlikPlani, bagli: ['sinif'], baslikEtiketi: 'Ay' },
      { k: 'okulRehber', l: 'Okul rehber öğretmeni', tip: 'yazi', v: '' }
    ],
    olustur: function (v, p) {
      var rows = [['Ay', 'Etkinlikler / Çalışmalar']];
      (v.aylar || []).forEach(function (m) { rows.push([m.b, satirlar(m.m).map(function (s) { return '- ' + s; }).join('\n')]); });
      var imza = [{ ad: bos(p.ogretmen, ''), unvan: 'Sınıf Rehber Öğretmeni' }];
      if (v.okulRehber) imza.push({ ad: v.okulRehber, unvan: 'Okul Rehber Öğretmeni' });
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.sinif, '') + ' sınıfı sınıf rehberlik yıllık çalışma planı') },
        { t: 'tablo', bas: true, g: [18, 82], s: rows },
        { t: 'imza', k: imza, kolon: 2 },
        onay(p, v.tarih)
      ];
    }
  });

  S.push({
    id: 'rehberlik-rapor', kat: 'Sınıf Rehberliği', ad: 'Sınıf Rehberlik Yıl Sonu Faaliyet Raporu',
    acik: 'Ders yılı sonunda okul rehberlik servisine teslim edilen rapor.',
    alanlar: [
      { k: 'sinif', l: 'Sınıf / şube', tip: 'sinif', v: function (p) { return p.rehberSinif || siniflar(p)[0] || ''; } },
      { k: 'tarih', l: 'Rapor tarihi', tip: 'tarih', v: yilSonuTarihi },
      { k: 'kiz', l: 'Kız öğrenci sayısı', tip: 'sayi', v: '' },
      { k: 'erkek', l: 'Erkek öğrenci sayısı', tip: 'sayi', v: '' },
      { k: 'etkinlik', l: 'Yapılan sınıf rehberlik etkinliği sayısı', tip: 'sayi', v: '' },
      { k: 'ogrGorusme', l: 'Bireysel öğrenci görüşmesi sayısı', tip: 'sayi', v: '' },
      { k: 'veliGorusme', l: 'Veli görüşmesi sayısı', tip: 'sayi', v: '' },
      { k: 'yonlendirme', l: 'Rehberlik servisine yönlendirilen öğrenci sayısı', tip: 'sayi', v: '' },
      { k: 'veliToplanti', l: 'Yapılan veli toplantısı sayısı', tip: 'sayi', v: '' },
      { k: 'calismalar', l: 'Yapılan çalışmalar', tip: 'metin', v: function (p, v) { return 'Yıllık sınıf rehberlik planındaki etkinlikler uygulandı. İşlenen başlıca konular: ' + rehberlikPlani(p, v).slice(1, 9).filter(function (x) { return x.b !== 'Ocak'; }).map(function (x) { return satirlar(x.m)[0].replace(/\s*\(.*?\)/g, ''); }).join('; ') + '.'; } },
      { k: 'sorunlar', l: 'Karşılaşılan sorunlar', tip: 'metin', v: '', ipucu: 'Yıl içinde karşılaştığın sorunları yaz; yoksa boş bırak.' },
      { k: 'oneriler', l: 'Öneriler', tip: 'metin', v: 'Gelecek yıl veli katılımını artırmak için veli toplantıları ve bireysel görüşmeler sıklaştırılmalı; okul rehberlik servisiyle iş birliği sürdürülmelidir.' }
    ],
    olustur: function (v, p) {
      var top = (parseInt(v.kiz, 10) || 0) + (parseInt(v.erkek, 10) || 0);
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.sinif, '') + ' sınıfı sınıf rehberlik yıl sonu faaliyet raporu') },
        { t: 'tablo', solBaslik: true, g: [60, 40], s: [
          ['Öğrenci sayısı (Kız / Erkek / Toplam)', bos(v.kiz, '..') + ' / ' + bos(v.erkek, '..') + ' / ' + (top || '..')],
          ['Yapılan sınıf rehberlik etkinliği', bos(v.etkinlik, '..')],
          ['Bireysel öğrenci görüşmesi', bos(v.ogrGorusme, '..')],
          ['Veli görüşmesi', bos(v.veliGorusme, '..')],
          ['Rehberlik servisine yönlendirilen öğrenci', bos(v.yonlendirme, '..')],
          ['Yapılan veli toplantısı', bos(v.veliToplanti, '..')]
        ] },
        { t: 'bas2', m: 'YAPILAN ÇALIŞMALAR' }, { t: 'liste', m: satirlar(v.calismalar) },
        { t: 'bas2', m: 'KARŞILAŞILAN SORUNLAR' }, { t: 'p', m: bos(v.sorunlar) },
        { t: 'bas2', m: 'ÖNERİLER' }, { t: 'p', m: bos(v.oneriler, '..............................') },
        { t: 'bosluk' },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Sınıf Rehber Öğretmeni' }], kolon: 1 }
      ];
    }
  });

  // ===== KULÜP =====
  function kulupOgrenciImzasiz(p) { var k = kademeTur(p); return k === 'okuloncesi' || k === 'ozel'; }
  // Anaokulu ve özel eğitimde öğrenci görevlisi sorulmaz (belgeye de yazılmaz)
  function kulupOgrenciGorevli() { return !kulupOgrenciImzasiz(window.App && App.okuT ? App.okuT('oe_profil', {}) : {}); }
  var kulupAlan = { k: 'kulup', l: 'Danışmanı olduğun kulüp', tip: 'secim', se: KULUPLER, serbest: true, hatirla: 'kulup', v: function (p) { return p.kulup || ''; } };
  S.push({
    id: 'kulup-plan', kat: 'Kulüp Evrakları', ad: 'Öğrenci Kulübü Sosyal Etkinlikler Yıllık Çalışma Planı',
    acik: 'Sosyal Etkinlikler Yönetmeliği EK-7/b biçiminde (Tarih, Amaç, Yapılacak Etkinlikler). Aylara göre dolu gelir. Plan 1-25 Eylül arasında hazırlanır.',
    alanlar: [
      kulupAlan,
      { k: 'tarih', l: 'Plan tarihi', tip: 'tarih', v: bugun },
      { k: 'aylar', l: 'Aylara göre çalışmalar', tip: 'maddeler', v: kulupPlani, bagli: ['kulup'], baslikEtiketi: 'Ay' },
      { k: 'danismanlar', l: 'Danışman öğretmenler (her satıra bir)', tip: 'metin', v: function (p) { return bos(p.ogretmen, 'Ad Soyad') + ' - Danışman Öğretmen'; } },
      { k: 'baskan', l: 'Öğrenci kulübü temsilcisi', tip: 'yazi', v: '', hatirla: 'kulup_baskan', goster: kulupOgrenciGorevli },
      { k: 'kurulBaskani', l: 'Sosyal etkinlikler kurulu başkanı (müdür veya görevlendirdiği müdür yardımcısı)', tip: 'yazi', v: function (p) { return String(p.mudurYrd || p.mudur || '').trim(); }, hatirla: 'sek_baskan' }
    ],
    olustur: function (v, p) {
      var amac = {}; kulupPlani(p, v).forEach(function (m) { amac[m.b] = m.a; });
      var rows = [['Tarih', 'Amaç', 'Yapılacak Etkinlikler']];
      (v.aylar || []).forEach(function (m) { rows.push([m.b, amac[m.b] || '', satirlar(m.m).map(function (s) { return '- ' + s; }).join('\n')]); });
      var imza = [{ ad: bos(v.kurulBaskani, '..............................'), unvan: 'Sosyal Etkinlikler Kurul Başkanı' }]
        .concat(kisiler(v.danismanlar, 'Danışman Öğretmen'))
        // Anaokulu ve özel eğitimde temsilcinin görevini danışman öğretmen yapar (Yönetmelik md. 17/2): öğrenci imzası yok
        .concat(kulupOgrenciImzasiz(p) ? [] : [{ ad: bos(v.baskan, '..............................'), unvan: 'Öğrenci Kulübü Temsilcisi' }]);
      return [
        { t: 'baslik', m: bos(p.okul, '..............................').toLocaleUpperCase('tr-TR') + ' MÜDÜRLÜĞÜ\nÖĞRENCİ KULÜBÜ SOSYAL ETKİNLİKLER YILLIK ÇALIŞMA PLANI' },
        { t: 'tablo', solBaslik: true, g: [35, 65], s: [['Öğrenci kulübünün / etkinliğin adı', bos(v.kulup)], ['Eğitim-öğretim yılı', bos(p.egitimYili, '2026-2027')]] },
        { t: 'tablo', bas: true, g: [14, 30, 56], s: rows },
        { t: 'imza', k: imza, kolon: 3 },
        olur(p, v.tarih)
      ];
    }
  });

  S.push({
    id: 'kulup-toplanti', kat: 'Kulüp Evrakları', ad: 'Kulüp Toplantı Tutanağı',
    acik: 'Kulübün ilk toplantısı (temsilci ve yönetim kurulu seçimi) veya dönem toplantıları için. Başkan dışındaki görevler isteğe bağlıdır; boş bırakılan görev tutanağa yazılmaz.',
    alanlar: [
      kulupAlan,
      { k: 'tur', l: 'Toplantı', tip: 'secim', se: ['İlk toplantı (temsilci ve yönetim kurulu seçimi)', '1. dönem sonu değerlendirme toplantısı', 'Yıl sonu değerlendirme toplantısı'], v: function () { var m = ayNo(); return m >= 8 && m <= 11 ? 'İlk toplantı (temsilci ve yönetim kurulu seçimi)' : (m === 12 || m <= 2) ? '1. dönem sonu değerlendirme toplantısı' : 'Yıl sonu değerlendirme toplantısı'; } },
      { k: 'tarih', l: 'Toplantı tarihi', tip: 'tarih', v: donemTarihi, bagli: ['tur'] },
      { k: 'uyeler', hatirla: 'kulup_ogrenciler', l: 'Toplantıya katılan öğrenciler (her satıra: No Ad Soyad Sınıf)', tip: 'metin', v: '' },
      { k: 'baskan', hatirla: 'kulup_baskan', l: 'Seçilen başkan', tip: 'yazi', v: '', goster: kulupOgrenciGorevli },
      { k: 'baskanYrd', hatirla: 'kulup_baskanYrd', l: 'Başkan yardımcısı (isteğe bağlı)', tip: 'yazi', v: '', goster: kulupOgrenciGorevli },
      { k: 'sekreter', hatirla: 'kulup_sekreter', l: 'Sekreter (isteğe bağlı)', tip: 'yazi', v: '', goster: kulupOgrenciGorevli },
      { k: 'sayman', hatirla: 'kulup_sayman', l: 'Sayman (isteğe bağlı)', tip: 'yazi', v: '', goster: kulupOgrenciGorevli },
      { k: 'gundem', l: 'Gündem ve görüşmeler', tip: 'maddeler', v: function (p, v) {
        var IKINCI = ['Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
        var k = v.kulup || 'Kulüp', th = thAd(p), ac = { b: 'Açılış ve yoklama', m: 'Toplantı danışman öğretmen tarafından açıldı, yoklama yapıldı.' }, son = { b: 'Dilek ve temenniler', m: 'Toplantı iyi dileklerle sona erdi.' };
        if (/dönem/i.test(v.tur || '')) return [ac,
          { b: 'Birinci dönem çalışmalarının değerlendirilmesi', m: k + ' tarafından birinci dönemde yapılan çalışmalar ve belirli gün ve haftalara katılım değerlendirildi.' + (kulupBaslica(v, ['Ekim', 'Kasım', 'Aralık']) ? ' Görüşülen çalışmalar: ' + kulupBaslica(v, ['Ekim', 'Kasım', 'Aralık']) + '.' : '') },
          { b: th.charAt(0).toUpperCase() + th.slice(1) + ' hazırlıkları', m: 'Üyelerin küçük gruplara ayrılması ve ikinci dönemde uygulanacak etkinlik/proje fikirleri görüşüldü.' },
          { b: 'İkinci dönem çalışma takvimi', m: 'İkinci dönemde yapılacak çalışmalar ve görev dağılımı belirlendi.' + (kulupBaslica(v, IKINCI) ? ' Planlanan çalışmalar: ' + kulupBaslica(v, IKINCI) + '.' : '') }, son];
        if (/yıl sonu/i.test(v.tur || '')) return [ac,
          { b: 'Yıl içinde yapılan çalışmaların değerlendirilmesi', m: k + ' tarafından yıl boyunca yapılan çalışmalar ve ' + th + ' etkinlikleri değerlendirildi.' + (kulupBaslica(v) ? ' Görüşülen çalışmalar: ' + kulupBaslica(v) + '.' : '') },
          { b: 'Yıl sonu etkinlik haftası', m: 'Kulüp çalışmalarının yıl sonu etkinlik haftasında sergilenmesi görüşüldü.' },
          { b: 'Gelecek yıl için öneriler', m: 'Üyelerin gelecek yıl kulüp çalışmalarına ilişkin önerileri alındı.' }, son];
        return [ac,
          { b: 'Kulübün amaç ve çalışma alanlarının tanıtılması', m: k + ' çalışmalarının amacı ve kapsamı üyelere açıklandı.' },
          { b: 'Öğrenci kulübü temsilcisi ve yönetim kurulu seçimi', m: 'Yapılan seçim sonucunda öğrenci kulübü temsilcisi ve yönetim kurulu belirlendi.' },
          { b: 'Yıllık çalışma planının görüşülmesi', m: 'Yıllık çalışma planı ve ' + th + ' görüşüldü.' + (kulupBaslica(v) ? ' Planlanan başlıca çalışmalar: ' + kulupBaslica(v) + '.' : '') }, son]; }, bagli: ['kulup', 'tur'] }
    ],
    olustur: function (v, p) {
      var uyeler = ogrenciAyristir(v.uyeler);
      var bl = [
        { t: 'baslik', m: ustBaslik(p, bos(v.kulup, 'kulüp') + ' ' + String(v.tur || 'toplantı').replace(/\s*\(.*\)/, '').replace(/ toplantı(sı)?$/i, '') + ' toplantı tutanağı') },
        { t: 'p', m: 'Toplantı tarihi: ' + tarih(v.tarih), h: 'l' },
        { t: 'bas2', m: 'GÜNDEM' }, gundemListesi(v.gundem),
        { t: 'bas2', m: 'GÖRÜŞMELER' }
      ].concat(maddeBloklari(v.gundem));
      var gor = [['Başkan (kulüp temsilcisi)', bos(v.baskan)]];
      [['Başkan yardımcısı', v.baskanYrd], ['Sekreter', v.sekreter], ['Sayman', v.sayman]].forEach(function (g) { if (String(g[1] || '').trim()) gor.push([g[0], String(g[1]).trim()]); });
      if (!kulupOgrenciImzasiz(p)) { bl.push({ t: 'bas2', m: 'YÖNETİM KURULU' }); bl.push({ t: 'tablo', solBaslik: true, g: [35, 65], s: gor }); }
      if (uyeler.length) {
        var rows = [['S.No', 'Adı Soyadı', 'Sınıfı', 'İmza']];
        uyeler.forEach(function (u, i) { rows.push([String(i + 1), u.ad, u.sinif, '']); });
        bl.push({ t: 'bas2', m: 'KATILAN ÜYELER' });
        bl.push({ t: 'tablo', bas: true, g: [10, 45, 20, 25], s: rows });
      }
      bl.push({ t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Danışman Öğretmen' }].concat(kulupOgrenciImzasiz(p) ? [] : [{ ad: bos(v.baskan, ''), unvan: 'Kulüp Başkanı' }]), kolon: kulupOgrenciImzasiz(p) ? 1 : 2 });
      return bl;
    }
  });

  S.push({
    id: 'kulup-rapor', kat: 'Kulüp Evrakları', ad: 'Kulüp Yıl Sonu Faaliyet Raporu',
    acik: 'Dönem ya da ders yılı sonunda kulübün yaptığı çalışmaların raporu. Çalışmalar seçtiğin kulübün yıllık planından, kaydettiğin aylık raporlar varsa onlardan gelir.',
    uyari: function (v) {
      if (v.donem === '1. dönem sonu') return bugun() < '2027-01-11' ? 'Birinci dönem henüz bitmedi. Yapılmayan çalışmaları listeden çıkar.' : null;
      return bugun() < '2027-05-31' ? 'Ders yılı henüz bitmedi. Rapor yıl sonunda verilir; rapor tarihi ders yılı sonuna ayarlandı, yapılmayan çalışmaları listeden çıkar.' : null;
    },
    alanlar: [
      kulupAlan,
      { k: 'donem', l: 'Rapor dönemi', tip: 'secim', se: ['Yıl sonu', '1. dönem sonu'], v: function () { var b = bugun(); return b >= '2026-12-01' && b <= '2027-02-15' ? '1. dönem sonu' : 'Yıl sonu'; } },
      { k: 'tarih', l: 'Rapor tarihi', tip: 'tarih', bagli: ['donem'], v: function (p, v) { return v.donem === '1. dönem sonu' ? donemIciTarih('2027-01-11', '2027-01-22') : yilSonuTarihi(); } },
      { k: 'uyeSayisi', l: 'Üye öğrenci sayısı', tip: 'sayi', v: function () { var h = (window.App && App.oku) ? App.oku('oe_hatira', {}) : {}; return h.kulup_ogrenciler ? String(satirlar(h.kulup_ogrenciler).length) : ''; } },
      { k: 'aylar', l: 'Aylara göre yapılan çalışmalar', tip: 'maddeler', baslikEtiketi: 'Ay', bagli: ['kulup', 'donem'], v: function (p, v) {
        var l = kulupYapilanlar(p, v); return v.donem === '1. dönem sonu' ? l.filter(function (x) { return ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak'].indexOf(x.b) >= 0; }) : l; } },
      { k: 'toplum', l: 'Toplum hizmeti çalışmaları', tip: 'metin', v: function (p) { return 'Üyeler küçük gruplara ayrıldı; ikinci dönemde ' + (/program/.test(thAd(p)) ? 'sosyal sorumluluk programı' : 'toplum hizmeti çalışmaları') + ' kapsamında belirlenen etkinlikler okulda ve çevresinde uygulandı, sonuçları okul panosunda paylaşıldı.'; } },
      { k: 'degerlendirme', l: 'Genel değerlendirme', tip: 'metin', bagli: ['kulup'], v: function (p, v) { var b = kulupBaslica(v); return 'Kulüp çalışmaları yıl boyunca yıllık plana uygun olarak yürütülmüştür.' + (b ? ' Yılın başlıca çalışmaları şunlardır: ' + b + '.' : '') + ' Üyelerin çalışmalara istekle katıldığı, sorumluluk alma ve birlikte çalışma becerilerinin geliştiği gözlenmiştir.'; } },
      { k: 'oneriler', l: 'Öneriler', tip: 'metin', v: 'Gelecek yıl kulüp çalışmalarında öğrenci katılımını artırmak için etkinlik sayısı artırılmalı, okul dışı öğrenme ortamlarından daha fazla yararlanılmalıdır.' }
    ],
    olustur: function (v, p) {
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.kulup, 'kulüp') + (v.donem === '1. dönem sonu' ? ' 1. dönem' : ' yıl sonu') + ' faaliyet raporu') },
        { t: 'tablo', solBaslik: true, g: [40, 60], s: [['Kulüp', bos(v.kulup)], ['Danışman öğretmen', bos(p.ogretmen)], ['Üye öğrenci sayısı', bos(v.uyeSayisi, '....')]] },
        { t: 'bas2', m: 'YAPILAN FAALİYETLER' },
        // Eski sürümde kaydedilen raporlarda faaliyetler düz listeydi
        v.aylar ? { t: 'tablo', bas: true, g: [16, 84], s: [['Ay', 'Yapılan Çalışmalar']].concat(v.aylar.map(function (m) { return [m.b || '', satirlar(m.m).map(function (s) { return '- ' + s; }).join('\n')]; })) } : { t: 'liste', m: satirlar(v.faaliyetler) },
        { t: 'bas2', m: U(thAd(p)) }, { t: 'p', m: bos(v.toplum) },
        { t: 'bas2', m: 'GENEL DEĞERLENDİRME' }, { t: 'p', m: bos(v.degerlendirme) },
        { t: 'bas2', m: 'ÖNERİLER' }, { t: 'p', m: bos(v.oneriler) },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Danışman Öğretmen' }], kolon: 1 },
        onay(p, v.tarih)
      ];
    }
  });

  // Kulüp aylık çalışma raporu
  var AYLAR_OKUL = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
  function buAy() {
    var a = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][new Date().getMonth()];
    return AYLAR_OKUL.indexOf(a) >= 0 ? a : 'Eylül';
  }
  function ayPlani(p, v, ay) {
    var m = kulupPlani(p, v).filter(function (x) { return x.b === ay; })[0];
    return m ? m.m : '';
  }
  S.push({
    id: 'kulup-aylik', kat: 'Kulüp Evrakları', ad: 'Kulüp Aylık Çalışma Raporu',
    acik: 'Yönetmelikte zorunlu bir aylık rapor yoktur; okulun ya da ilçenin isterse hazırla. Seçilen aya göre yıllık plandaki çalışmalar hazır gelir.',
    uyari: function (v) {
      var i = AYLAR_OKUL.indexOf(v.ay), ay = i < 0 ? null : (i + 8) % 12 + 1, yil = ay >= 9 ? 2026 : 2027, son = new Date(yil, ay, 0);
      return ay && new Date() < son ? v.ay + ' ayı henüz bitmedi. Rapor ay sonunda hazırlanır; yapılmayan çalışmaları listeden çıkar.' : null;
    },
    alanlar: [
      kulupAlan,
      { k: 'ay', l: 'Rapor ayı', tip: 'secim', se: AYLAR_OKUL, v: buAy },
      { k: 'tarih', l: 'Rapor tarihi', tip: 'tarih', bagli: ['ay'], v: function (p, v) { return ayRaporTarihi(v.ay || buAy()); } },
      { k: 'toplantiSayisi', l: 'Bu ay yapılan kulüp toplantısı / etkinlik sayısı', tip: 'sayi', v: '2' },
      { k: 'katilim', hatirla: 'kulup_katilim', l: 'Çalışmalara katılan öğrenci sayısı', tip: 'sayi', v: '' },
      { k: 'calismalar', l: 'Bu ay yapılan çalışmalar', tip: 'maddeler', baslikEtiketi: 'Çalışma', bagli: ['ay', 'kulup'], v: function (p, v) {
        return satirlar(ayPlani(p, v, v.ay || buAy())).map(function (s) { return { b: s, m: 'Planlandığı şekilde yapıldı.' }; });
      } },
      { k: 'toplum', l: 'Toplum hizmeti çalışmaları', tip: 'metin', bagli: ['ay'], v: function (p, v) {
        var th = thAd(p), i = AYLAR_OKUL.indexOf(v.ay || buAy());
        return i < 1 ? 'Yıl içinde yapılacak ' + th + ' görüşüldü.'
          : i < 3 ? 'Üyelere ' + th + ' hakkında bilgi verildi.'
            : i < 6 ? U(th.charAt(0)) + th.slice(1) + ' için gruplar oluşturuldu, etkinlik fikirleri belirlendi.'
              : i < 9 ? 'Planlanan ' + th + ' uygulandı.' : 'Yıl boyunca yapılan ' + th + ' değerlendirildi.';
      } },
      { k: 'aksayan', l: 'Yapılamayan / aksayan çalışmalar ve nedeni', tip: 'metin', v: 'Yoktur.' },
      { k: 'sonraki', l: 'Gelecek ay yapılacak çalışmalar', tip: 'metin', bagli: ['ay', 'kulup'], v: function (p, v) {
        var i = AYLAR_OKUL.indexOf(v.ay || buAy()); return i >= 0 && i < AYLAR_OKUL.length - 1 ? ayPlani(p, v, AYLAR_OKUL[i + 1]) : 'Kulübün yıl sonu faaliyet raporunun okul idaresine teslim edilmesi\nGelecek yılın kulüp çalışmaları için önerilerin iletilmesi';
      } },
      { k: 'baskan', hatirla: 'kulup_baskan', l: 'Kulüp başkanı (öğrenci)', tip: 'yazi', v: '', goster: kulupOgrenciGorevli }
    ],
    olustur: function (v, p) {
      var rows = [['S.No', 'Yapılan Çalışma', 'Açıklama / Sonuç']];
      (v.calismalar || []).forEach(function (m, i) { rows.push([String(i + 1), m.b || '', m.m || '']); });
      if (rows.length === 1) rows.push(['1', '', '']);
      var imza = (kulupOgrenciImzasiz(p) ? [] : [{ ad: bos(v.baskan, ''), unvan: 'Kulüp Başkanı' }]).concat([{ ad: bos(p.ogretmen, ''), unvan: 'Danışman Öğretmen' }]);
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.kulup, 'kulüp') + ' ' + U(v.ay || '') + ' ayı çalışma raporu') },
        { t: 'tablo', solBaslik: true, g: [40, 60], s: [['Kulüp', bos(v.kulup)], ['Rapor ayı', bos(v.ay)], ['Danışman öğretmen', bos(p.ogretmen)],
          ['Toplantı / etkinlik sayısı', bos(v.toplantiSayisi, '....')], ['Katılan öğrenci sayısı', bos(v.katilim, '....')]] },
        { t: 'bas2', m: 'BU AY YAPILAN ÇALIŞMALAR' },
        { t: 'tablo', bas: true, g: [8, 46, 46], s: rows },
        { t: 'bas2', m: 'TOPLUM HİZMETİ ÇALIŞMALARI' }, { t: 'p', m: bos(v.toplum, 'Bu ay toplum hizmeti çalışması yapılmamıştır.') },
        { t: 'bas2', m: 'YAPILAMAYAN / AKSAYAN ÇALIŞMALAR' }, { t: 'p', m: bos(v.aksayan) },
        { t: 'bas2', m: 'GELECEK AY YAPILACAK ÇALIŞMALAR' }, { t: 'liste', m: satirlar(v.sonraki) },
        { t: 'bosluk' },
        { t: 'imza', k: imza, kolon: imza.length },
        onay(p, v.tarih)
      ];
    }
  });

  // Kulüp öğrenci listesi ve yönetim kurulu
  var GOREVLER = [['baskan', 'Başkan'], ['baskanYrd', 'Başkan Yardımcısı'], ['sekreter', 'Sekreter (Yazman)'], ['sayman', 'Sayman'], ['uye', 'Yönetim Kurulu Üyesi']];
  function ogrenciAyristir(s) {
    return satirlar(s).map(function (l) {
      var p = l.split(/\s+[-–]\s+|\t|;/).map(function (x) { return x.trim(); }).filter(Boolean);
      var no = '', ad = '', sn = '';
      if (p.length >= 3) { no = p[0]; ad = p[1]; sn = p[2]; }
      else {
        var t = l.trim().split(/\s+/);
        if (/^\d+$/.test(t[0])) no = t.shift();
        if (t.length > 1 && /^\d{1,2}\s*[\/.-]?\s*[A-ZÇĞİÖŞÜa-zçğıöşü]$/.test(t[t.length - 1])) sn = t.pop();
        ad = t.join(' ').replace(/^[-–]\s*|\s*[-–]$/g, '');
      }
      return { no: no, ad: ad, sinif: sn };
    });
  }
  S.push({
    id: 'kulup-liste', kat: 'Kulüp Evrakları', ad: 'Kulüp Öğrenci Listesi ve Yönetim Kurulu',
    acik: 'Kulübe kayıtlı öğrenciler ve imza listesi. Yönetim kurulu (başkan, başkan yardımcısı, sekreter, sayman) isteğe bağlıdır; boş bırakılırsa liste yönetim kurulu bölümü olmadan çıkar. Öğrencileri her satıra “No Ad Soyad Sınıf” şeklinde yaz (ör. 245 Ayşe Kaya 6/A).',
    alanlar: [
      kulupAlan,
      { k: 'tarih', l: 'Liste tarihi', tip: 'tarih', v: bugun },
      { k: 'ogrenciler', hatirla: 'kulup_ogrenciler', l: 'Kulüp üyesi öğrenciler (her satıra: No Ad Soyad Sınıf)', tip: 'metin', v: '' },
      { k: 'baskan', hatirla: 'kulup_baskan', l: 'Kulüp başkanı', tip: 'yazi', v: '' },
      { k: 'baskanYrd', hatirla: 'kulup_baskanYrd', l: 'Başkan yardımcısı', tip: 'yazi', v: '' },
      { k: 'sekreter', hatirla: 'kulup_sekreter', l: 'Sekreter (yazman)', tip: 'yazi', v: '' },
      { k: 'sayman', hatirla: 'kulup_sayman', l: 'Sayman', tip: 'yazi', v: '' },
      { k: 'uye', hatirla: 'kulup_uye', l: 'Diğer yönetim kurulu üyeleri (virgülle)', tip: 'yazi', v: '' },
      { k: 'temsilci', hatirla: 'kulup_temsilci', l: 'Okul öğrenci temsilcileri kuruluna seçilen öğrenci (varsa)', tip: 'yazi', v: '' },
      { k: 'secimTarihi', hatirla: 'kulup_secimTarihi', l: 'Yönetim kurulu seçim tarihi', tip: 'tarih', v: '' },
      { k: 'gunSaat', hatirla: 'kulup_gunSaat', l: 'Kulüp çalışma günü / saati', tip: 'yazi', v: 'Her ayın son haftası, ders sonrası' }
    ],
    olustur: function (v, p) {
      var ogr = ogrenciAyristir(v.ogrenciler);
      var gorev = {};
      GOREVLER.forEach(function (g) {
        String(v[g[0]] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (ad) {
          gorev[ad.toLocaleLowerCase('tr-TR')] = g[1];
          var var_ = ogr.some(function (o) { return o.ad.toLocaleLowerCase('tr-TR') === ad.toLocaleLowerCase('tr-TR'); });
          if (!var_) ogr.push({ no: '', ad: ad, sinif: '' });
        });
      });
      // Yönetim kurulu üstte, diğer üyeler altta
      var sira = function (o) { var g = gorev[o.ad.toLocaleLowerCase('tr-TR')]; var i = GOREVLER.map(function (x) { return x[1]; }).indexOf(g); return i < 0 ? 99 : i; };
      ogr.sort(function (a, b) { return sira(a) - sira(b); });
      var rows = [['S.No', 'Okul No', 'Adı Soyadı', 'Sınıfı', 'Kulüpteki Görevi', 'İmza']];
      ogr.forEach(function (o, i) { rows.push([String(i + 1), o.no, o.ad, o.sinif, gorev[o.ad.toLocaleLowerCase('tr-TR')] || 'Üye', '']); });
      for (var b = ogr.length; b < Math.max(ogr.length, 10); b++) rows.push([String(b + 1), '', '', '', '', '']);
      var yk = [['Görev', 'Adı Soyadı']];
      GOREVLER.forEach(function (g) { if (String(v[g[0]] || '').trim()) yk.push([g[1], String(v[g[0]]).trim()]); });
      if (v.temsilci) yk.push(['Öğrenci temsilcileri kurulu', v.temsilci]);
      var ykVar = yk.length > 1;
      return [
        { t: 'baslik', m: ustBaslik(p, bos(v.kulup, 'kulüp') + ' öğrenci listesi') },
        { t: 'tablo', solBaslik: true, g: [40, 60], s: [['Kulüp', bos(v.kulup)], ['Danışman öğretmen', bos(p.ogretmen)], ['Üye sayısı', String(ogr.length || '....')],
          ['Çalışma günü / saati', bos(v.gunSaat)]].concat(ykVar && v.secimTarihi ? [['Seçim tarihi', tarih(v.secimTarihi)]] : []) }]
        .concat(ykVar ? [{ t: 'bas2', m: 'KULÜP YÖNETİM KURULU' }, { t: 'tablo', bas: true, solBaslik: true, g: [40, 60], s: yk }] : [])
        .concat([
        { t: 'bas2', m: 'KULÜP ÜYESİ ÖĞRENCİLER' },
        { t: 'tablo', bas: true, g: [7, 12, 33, 10, 20, 18], s: rows },
        { t: 'bosluk' },
        { t: 'imza', k: [{ ad: bos(p.ogretmen, ''), unvan: 'Danışman Öğretmen' }], kolon: 1 },
        onay(p, v.tarih)
      ]);
    }
  });

  // ===== DİLEKÇELER =====
  // Asistanın dilekçede sorduğu asıl bilgiler (en çok üç) ve hazır cevap önerileri
  var GUN_ONERI = ['Bugün', 'Yarın'];
  var DILEKCE_SOR = {
    'd-tayin': { hedef: [] },
    'd-mazeret': { baslangic: GUN_ONERI, gun: ['1', '2', '3'], neden: ['ailevi mazeretim', 'çocuğumun hastalığı', 'resmî bir işlemim'] },
    'd-saatlik': { gunu: GUN_ONERI, saatler: ['08:30-10:00', '10:00-12:00', '13:00-15:00'], neden: ['özel işlerim', 'sağlık kontrolüm', 'resmî bir işlemim'] },
    'd-nobet': { nobetGunu: GUN_ONERI, yeniGun: [], ogretmen: [] },
    'd-ders-degisim': { gunu: GUN_ONERI, dersler: [], ogretmen: [] },
    'd-rapor': { baslangic: GUN_ONERI, gun: ['1', '2', '3', '5'], kurum: ['Devlet hastanesi', 'Aile sağlığı merkezi'] },
    'd-evlilik': { evlilik: [] },
    'd-olum': { yakin: ['annem', 'babam', 'eşim', 'kardeşim', 'çocuğum', 'eşimin annesi', 'eşimin babası', 'eşimin kardeşi'], tarih2: GUN_ONERI },
    'd-babalik': { dogum: GUN_ONERI },
    'd-ucretsiz': { neden: ['Doğum sonrası çocuk bakımı', 'Yakınımın ağır hastalığı (refakat sonrası)', 'Kişisel nedenler (5 yıl hizmeti dolduran)', 'Diğer'], baslangic: [] },
    'd-adres': { yeniAdres: [] },
    'd-seminer': { etkinlik: [], baslangic: [], bitis: [] },
    'd-gezi': { yer: [], gunu: [], sayi: [] },
    'd-dogum': { beklenen: [] }, 'd-sut': { dogum: [], saatler: ['Günün ilk 3 saati', 'Günün son 3 saati'] }, 'd-yarim-gun': { dogum: [] }, 'd-yarim-zamanli': { durum: [], dogum: [], calisma: [] }, 'd-normal-calisma': { baslama: [] }, 'd-sozlesmeli-dogum-donus': { izinBitis: [] },
    'd-refakat': { baslangic: GUN_ONERI, sure: ['3 ay', '1 ay', '15 gün'] }, 'd-engelli-cocuk': { baslangic: GUN_ONERI, gun: ['1', '2', '3'] }, 'd-tatil-adres': { tatilAdres: [] },
    'd-aile-durumu': { olay: [] }, 'd-ders-programi': { istek: [], neden: [] }, 'd-lisansustu': { universite: [], gunler: [] }, 'd-alan-disi': { dersler: [] },
    'd-ogrenim': { okul: [], mezuniyet: [] }, 'd-ozel-okul': { kurum: [], saat: [] }, 'd-ekders-duzeltme': { aciklama: [] },
    'd-surekli-yolluk': { eski: [], baslama: [] }, 'd-gecici-yolluk': { yer: [], baslangic: [], bitis: [] }, 'd-ayliksiz-donus': { izinBas: [], donus: GUN_ONERI },
    'd-savunma': { yazi: [], konu: [], savunma: [] }, 'd-disiplin-itiraz': { teblig: [], gerekce: [] }
  };
  var DILEKCE_SORU = {
    baslangic: 'İzin hangi gün başlıyor?', gun: 'Kaç gün?', neden: 'İzin nedeni ne?', gunu: 'Hangi gün?', saatler: 'Hangi saatler arasında?', sure: 'Ne kadar süre?',
    'd-tayin.hedef': 'Hangi il ya da ilçeye gitmek istiyorsun?', 'd-mazeret.neden': 'Mazeretin ne?', 'd-rapor.baslangic': 'Rapor hangi gün başladı?', 'd-rapor.gun': 'Rapor kaç gün?', 'd-rapor.kurum': 'Raporu hangi sağlık kuruluşu verdi?',
    'd-nobet.nobetGunu': 'Şu anki nöbet günün hangi tarih?', 'd-nobet.yeniGun': 'Yeni nöbet günün hangi tarih?', 'd-nobet.ogretmen': 'Nöbeti değişeceğin öğretmen kim?',
    'd-ders-degisim.gunu': 'Değişiklik hangi gün?', 'd-ders-degisim.dersler': 'Hangi dersler değişecek (sınıf ve saat)?', 'd-ders-degisim.ogretmen': 'Dersleri değişeceğin öğretmen kim?',
    'd-evlilik.evlilik': 'Resmî nikâh tarihi ne?', 'd-ucretsiz.neden': 'Aylıksız izni hangi nedenle istiyorsun?', 'd-olum.yakin': 'Başın sağ olsun. Vefat eden yakının kim?', 'd-olum.tarih2': 'Vefat tarihi ne?', 'd-babalik.dogum': 'Doğum hangi tarihte oldu?',
    'd-adres.yeniAdres': 'Yeni adresin ne?', 'd-seminer.etkinlik': 'Seminer ya da kursun adı ne?', 'd-seminer.baslangic': 'Hangi gün başlıyor?', 'd-seminer.bitis': 'Hangi gün bitiyor?',
    'd-gezi.yer': 'Gezi nereye?', 'd-gezi.gunu': 'Gezi hangi tarihte?', 'd-gezi.sayi': 'Kaç öğrenci katılacak?',
    'd-dogum.beklenen': 'Beklenen doğum tarihi ne?', 'd-sut.dogum': 'Bebeğin doğum tarihi ne?', 'd-sut.saatler': 'Süt iznini hangi saatlerde kullanmak istiyorsun?', 'd-yarim-gun.dogum': 'Doğum tarihi ne?',
    'd-sozlesmeli-dogum-donus.izinBitis': 'Doğum iznin hangi tarihte bitti?', 'd-refakat.sure': 'Raporda kaç gün ya da ay yazıyor?', 'd-tatil-adres.tatilAdres': 'Tatilde hangi adreste olacaksın?',
    'd-yarim-zamanli.durum': 'Durumun hangisi?', 'd-yarim-zamanli.dogum': 'Çocuğun doğum tarihi ne? (Evlat edinmede teslim tarihi)', 'd-yarim-zamanli.calisma': 'Hangi gün ve saatlerde çalışmak istiyorsun?', 'd-normal-calisma.baslama': 'Yarım zamanlı çalışmaya hangi tarihte başladın?',
    'd-aile-durumu.olay': 'Değişiklik hangi tarihte oldu?', 'd-ders-programi.istek': 'Ders programında ne istiyorsun?', 'd-ders-programi.neden': 'Nedeni ne?',
    'd-lisansustu.universite': 'Hangi üniversite ve anabilim dalı?', 'd-lisansustu.gunler': 'Derslerin hangi gün ve saatlerde?', 'd-alan-disi.dersler': 'Hangi dersi okutmak istiyorsun?',
    'd-ogrenim.okul': 'Hangi üniversite ve bölüm?', 'd-ogrenim.mezuniyet': 'Mezuniyet tarihin ne?', 'd-ozel-okul.kurum': 'Özel okulun adı ne?', 'd-ozel-okul.saat': 'Haftada kaç saat?',
    'd-ekders-duzeltme.aciklama': 'Ek derste hata ne?', 'd-surekli-yolluk.eski': 'Önceki görev yerin neresiydi?', 'd-surekli-yolluk.baslama': 'Yeni okulunda hangi tarihte başladın?',
    'd-gecici-yolluk.yer': 'Görevlendirme nereye?', 'd-gecici-yolluk.baslangic': 'Görev hangi gün başladı?', 'd-gecici-yolluk.bitis': 'Görev hangi gün bitti?',
    'd-ayliksiz-donus.izinBas': 'Aylıksız izne hangi tarihte başladın?', 'd-ayliksiz-donus.donus': 'Hangi tarihte göreve başlamak istiyorsun?',
    'd-savunma.yazi': 'Savunma istem yazısının tarihi ve sayısı ne?', 'd-savunma.konu': 'Hakkındaki iddia ne?', 'd-savunma.savunma': 'Savunmanı yaz.',
    'd-disiplin-itiraz.teblig': 'Ceza sana hangi tarihte tebliğ edildi?', 'd-disiplin-itiraz.gerekce': 'İtiraz gerekçen ne?'
  };
  // o (isteğe bağlı): klasor (Dilekçeler sayfasındaki açılır başlık), alt (başlık içindeki ara başlık), ekler (hazır ekler), il, uyari, soz (asistanın tanıdığı sözler)
  function D(id, ad, acik, extra, govdeFn, o) {
    o = o || {};
    var sor = DILEKCE_SOR[id];
    if (sor) extra.forEach(function (a) { if (sor[a.k]) { a.sor = true; a.oneri = sor[a.k]; a.soru = DILEKCE_SORU[id + '.' + a.k] || DILEKCE_SORU[a.k]; } });
    var x = {
      id: id, kat: 'Dilekçeler', ad: ad, acik: acik, alanlar: dilekceAlanlari(extra, o.ekler), klasor: o.klasor || DILEKCE_KLASOR[id] || '', alt: o.alt || '',
      olustur: function (v, p) { return dilekce(p, v, govdeFn(v, p), v.ekler, o.il, o.makam ? o.makam(v, p) : null); }
    };
    if (o.uyari) x.uyari = o.uyari;
    if (o.soz) x.soz = o.soz;
    S.push(x);
  }
  // Dilekçeler sayfasındaki açılır başlıklar (d-serbest başlıksız, en altta)
  var DILEKCE_KLASOR = {
    'd-mazeret': 'İzinler', 'd-saatlik': 'İzinler', 'd-rapor': 'İzinler', 'd-evlilik': 'İzinler', 'd-olum': 'İzinler', 'd-ucretsiz': 'İzinler', 'd-refakat': 'İzinler', 'd-engelli-cocuk': 'İzinler', 'd-tatil-adres': 'İzinler',
    'd-babalik': 'Doğum ve Aile', 'd-dogum': 'Doğum ve Aile', 'd-sut': 'Doğum ve Aile', 'd-yarim-gun': 'Doğum ve Aile', 'd-yarim-zamanli': 'Doğum ve Aile', 'd-normal-calisma': 'Doğum ve Aile', 'd-sozlesmeli-dogum-donus': 'Doğum ve Aile', 'd-aile-durumu': 'Doğum ve Aile',
    'd-nobet': 'Nöbet ve Ders', 'd-nobet-muaf': 'Nöbet ve Ders', 'd-ders-degisim': 'Nöbet ve Ders', 'd-ders-programi': 'Nöbet ve Ders', 'd-lisansustu': 'Nöbet ve Ders', 'd-alan-disi': 'Nöbet ve Ders',
    'd-seminer': 'Okul İşleri', 'd-gezi': 'Okul İşleri',
    'd-gorev-yeri': 'Özlük, Belge ve Tayin', 'd-hizmet': 'Özlük, Belge ve Tayin', 'd-adres': 'Özlük, Belge ve Tayin', 'd-tayin': 'Özlük, Belge ve Tayin', 'd-ogrenim': 'Özlük, Belge ve Tayin', 'd-kademe': 'Özlük, Belge ve Tayin', 'd-kimlik-karti': 'Özlük, Belge ve Tayin', 'd-ozel-okul': 'Özlük, Belge ve Tayin',
    'd-ekders-duzeltme': 'Ücret ve Yolluk', 'd-surekli-yolluk': 'Ücret ve Yolluk', 'd-gecici-yolluk': 'Ücret ve Yolluk',
    'd-istifa': 'Ayrılma ve Dönüş', 'd-emeklilik': 'Ayrılma ve Dönüş', 'd-ayliksiz-donus': 'Ayrılma ve Dönüş',
    'd-savunma': 'Disiplin', 'd-disiplin-itiraz': 'Disiplin'
  };
  // Dilekçeler sayfasında başlıkların sırası
  window.DILEKCE_KLASOR_SIRA = ['İzinler', 'Doğum ve Aile', 'Nöbet ve Ders', 'Okul İşleri', 'Özlük, Belge ve Tayin', 'Ücret ve Yolluk', 'Ayrılma ve Dönüş', 'Disiplin', 'Askerlik'];
  var kimlik = function (p) { return 'Okulunuzda ' + bos(p.brans, '..........') + ' öğretmeni olarak görev yapmaktayım. '; };
  // Sözleşmeli öğretmende evlilik, ölüm ve babalık izninin dayanağı 657 md. 104 değil, Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar md. 9'dur (süreler aynı)
  var STATU_ALAN = { k: 'statu', l: 'Kadro durumu', tip: 'secim', se: ['Kadrolu', 'Sözleşmeli'], v: 'Kadrolu', hatirla: 'kadro_durumu' };
  // sorma: asistan sormaz (üç soru sınırı), formda seçilir; son seçim hatırlanır
  var statuAlani = function (sorma) { return Object.assign({}, STATU_ALAN, sorma ? { sorma: true } : {}); };
  var izinKimlik = function (v, p) { return v.statu === 'Sözleşmeli' ? 'Okulunuzda sözleşmeli ' + bos(p.brans, '..........') + ' öğretmeni olarak görev yapmaktayım. ' : kimlik(p); };
  var izinDayanak = function (v) { return v.statu === 'Sözleşmeli' ? 'Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar’ın 9. maddesi' : '657 sayılı Devlet Memurları Kanunu’nun 104. maddesi'; };
  // Aylıksız izin: süre ve fıkra nedene göre (657 md. 108)
  var AYLIKSIZ = [
    { ad: 'Doğum sonrası çocuk bakımı', f: 'B', sure: '24 ay', azami: 'en çok 24 ay', m: 'doğum sonrası çocuğumun bakımı' },
    { ad: 'Yakınımın ağır hastalığı (refakat sonrası)', f: 'A', sure: '18 ay', azami: 'en çok 18 ay', m: 'bakmakla yükümlü olduğum yakınımın ağır kaza veya hastalığı (refakat izninin bitiminden sonra)' },
    { ad: 'Kişisel nedenler (5 yıl hizmeti dolduran)', f: 'E', sure: '6 ay', azami: 'memuriyet süresince iki defada toplam en çok 1 yıl', m: 'kişisel nedenlerim (hizmet sürem 5 yılı doldurduğundan)' },
    { ad: 'Diğer', f: '', sure: '', azami: '', m: '' }
  ];
  var aylNeden = function (v) { return AYLIKSIZ.filter(function (x) { return x.ad === v.neden; })[0] || AYLIKSIZ[3]; };

  D('d-mazeret', 'Mazeret İzni Dilekçesi', 'Mazeret izni talebi (kadroluda 657 sayılı Kanun md. 104/C, sözleşmelide Sözleşmeli Personel Esasları md. 9). Mazeret izni müdürün takdirindedir.', [
    { k: 'baslangic', l: 'İzin başlangıcı', tip: 'tarih', v: bugun },
    { k: 'gun', l: 'Gün sayısı', tip: 'sayi', v: '1' },
    { k: 'neden', l: 'Mazeret', tip: 'metin', v: 'ailevi mazeretim' },
    statuAlani(true)
  ], function (v, p) { return izinKimlik(v, p) + bos(v.neden) + ' nedeniyle ' + (v.statu === 'Sözleşmeli' ? izinDayanak(v) : '657 sayılı Devlet Memurları Kanunu’nun 104. maddesinin (C) fıkrası') + ' gereğince ' + tarih(v.baslangic) + ' tarihinden itibaren ' + bos(v.gun, '...') + ' gün mazeret izni kullanmak istiyorum.'; },
  { uyari: function (v) { return (+v.gun || 0) > 10 ? (v.statu === 'Sözleşmeli' ? 'Sözleşmelide mazeret izni sözleşme döneminde toplam en çok 10 gündür ve müdürün takdirindedir.' : 'Mazeret izni yılda toplam en çok 10 gündür ve müdürün takdirindedir. Öğretmenlere ikinci 10 gün verilmez (MEB İzin Yönergesi md. 10).') : null; } });

  D('d-saatlik', 'Saatlik İzin Dilekçesi', 'Gün içinde birkaç saatlik izin talebi. Saatlik izin kanunda düzenlenmiş bir hak değildir, müdürün takdirindedir.', [
    { k: 'gunu', l: 'İzin günü', tip: 'tarih', v: bugun },
    { k: 'saatler', l: 'Saat aralığı (ör. 10:00-12:00)', tip: 'yazi', v: '' },
    { k: 'neden', l: 'Nedeni', tip: 'metin', v: 'özel işlerim' },
    { k: 'yerine', l: 'Derslerin telafisi (isteğe bağlı)', tip: 'yazi', v: '', ipucu: 'Okul idaresiyle konuştuysan telafi şeklini yaz; boş bırakabilirsin.' }
  ], function (v, p) { return kimlik(p) + bos(v.neden) + ' nedeniyle ' + tarih(v.gunu) + ' tarihinde ' + bos(v.saatler, '..........') + ' saatleri arasında izinli sayılmak istiyorum.' + (String(v.yerine || '').trim() ? ' ' + String(v.yerine).trim() : ''); });

  D('d-nobet', 'Nöbet Değişikliği Dilekçesi', 'Nöbet gününün başka bir öğretmenle değiştirilmesi talebi.', [
    { k: 'nobetGunu', l: 'Mevcut nöbet günüm', tip: 'tarih', v: bugun },
    { k: 'yeniGun', l: 'Yeni nöbet günüm', tip: 'tarih', v: '' },
    { k: 'ogretmen', l: 'Değişiklik yapılacak öğretmen', tip: 'yazi', v: '' },
    { k: 'neden', l: 'Nedeni', tip: 'metin', v: 'özel bir mazeretim' }
  ], function (v, p) { return kimlik(p) + tarih(v.nobetGunu) + ' tarihindeki nöbetimi ' + bos(v.neden) + ' nedeniyle tutamayacağım. Bu nöbetimin, kendisinin de onayı alınarak ' + bos(v.ogretmen) + ' ile değiştirilmesini, benim de ' + tarih(v.yeniGun) + ' tarihinde nöbet tutmamı istiyorum.'; });

  D('d-ders-degisim', 'Ders Saati Değişikliği Dilekçesi', 'Ders saatlerinin başka bir öğretmenle yer değiştirmesi.', [
    { k: 'gunu', l: 'Değişiklik günü', tip: 'tarih', v: bugun },
    { k: 'dersler', l: 'Değişecek dersler (sınıf ve saatler)', tip: 'metin', v: '' },
    { k: 'ogretmen', l: 'Değişiklik yapılacak öğretmen', tip: 'yazi', v: '' },
    { k: 'neden', l: 'Nedeni', tip: 'yazi', v: 'özel bir mazeretim' }
  ], function (v, p) { return kimlik(p) + bos(v.neden) + ' nedeniyle ' + tarih(v.gunu) + ' tarihindeki ' + bos(v.dersler) + ' derslerimin, ' + bos(v.ogretmen) + ' isimli öğretmenin dersleri ile karşılıklı olarak yer değiştirmesini istiyorum. Değişiklik için ilgili öğretmenin onayı alınmıştır.'; });

  D('d-rapor', 'Sağlık Raporu Bildirimi Dilekçesi', 'Hastalık izni (sağlık raporu) bildirimi. Rapor, düzenlendiği günü izleyen günün mesai bitimine kadar okula ulaştırılır.', [
    { k: 'baslangic', l: 'Rapor başlangıcı', tip: 'tarih', v: bugun },
    { k: 'gun', l: 'Gün sayısı', tip: 'sayi', v: '2' },
    { k: 'kurum', l: 'Raporu veren sağlık kuruluşu', tip: 'yazi', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.kurum) + ' tarafından ' + tarih(v.baslangic) + ' tarihinden itibaren ' + bos(v.gun, '...') + ' gün süreyle verilen sağlık raporum ekte sunulmuştur. Raporlu olduğum günlerde hastalık izinli sayılmamı istiyorum.'; },
  { uyari: function (v) { return (+v.gun || 0) > 10 ? 'Tek hekim bir defada en çok 10 gün rapor verebilir. Daha uzun rapor sağlık kurulundan alınır; raporunun türünü kontrol et.' : null; } });

  D('d-evlilik', 'Evlilik İzni Dilekçesi', 'Kendisinin ya da çocuğunun evlenmesinde 7 gün evlilik izni. İzin resmî nikâh tarihinden başlar.', [
    { k: 'kim', l: 'Evlenen', tip: 'secim', se: ['Kendim', 'Çocuğum'], v: 'Kendim' },
    { k: 'evlilik', l: 'Resmî nikâh tarihi', tip: 'tarih', v: '' },
    statuAlani()
  ], function (v, p) { return izinKimlik(v, p) + tarih(v.evlilik) + ' tarihinde ' + (v.kim === 'Çocuğum' ? 'çocuğumun resmî nikâhı kıyılacağından' : 'resmî nikâhım kıyılacağından') + ' ' + izinDayanak(v) + ' gereğince nikâh tarihinden itibaren 7 (yedi) gün evlilik izni kullanmak istiyorum.'; });

  D('d-olum', 'Ölüm İzni Dilekçesi', 'Eşinin, çocuğunun, annesinin, babasının, kardeşinin ya da eşinin annesi, babası veya kardeşinin ölümü hâlinde 7 gün izin.', [
    { k: 'yakin', l: 'Vefat eden yakını', tip: 'yazi', v: '' },
    { k: 'tarih2', l: 'Vefat tarihi', tip: 'tarih', v: bugun },
    statuAlani()
  ], function (v, p) { return izinKimlik(v, p) + tarih(v.tarih2) + ' tarihinde ' + bos(v.yakin) + ' vefat etmiştir. ' + izinDayanak(v) + ' gereğince 7 (yedi) gün ölüm izni kullanmak istiyorum.'; });

  D('d-babalik', 'Babalık İzni Dilekçesi', 'Eşinin doğum yapması hâlinde 10 gün babalık izni.', [
    { k: 'dogum', l: 'Doğum tarihi', tip: 'tarih', v: bugun },
    statuAlani()
  ], function (v, p) { return izinKimlik(v, p) + 'Eşim ' + tarih(v.dogum) + ' tarihinde doğum yapmıştır. ' + izinDayanak(v) + ' gereğince 10 (on) gün babalık izni kullanmak istiyorum.'; });

  D('d-ucretsiz', 'Aylıksız (Ücretsiz) İzin Dilekçesi', '657 sayılı Kanun 108. madde kapsamında aylıksız izin talebi. Süre nedene göre değişir: doğumda en çok 24 ay, refakat sonrası en çok 18 ay, 5 yılını dolduranlara toplam en çok 1 yıl.', [
    { k: 'neden', l: 'Nedeni', tip: 'secim', se: AYLIKSIZ.map(function (x) { return x.ad; }), v: AYLIKSIZ[0].ad },
    { k: 'aciklama', l: 'Nedeni yaz', tip: 'metin', v: '', bagli: ['neden'], goster: function (v) { return v.neden === 'Diğer'; } },
    { k: 'sure', l: 'Süre', tip: 'yazi', bagli: ['neden'], v: function (p, v) { return aylNeden(v).sure; }, ipucu: 'Doğumda en çok 24 ay, refakat sonrası en çok 18 ay, 5 yılını dolduranlara toplam en çok 1 yıl.' },
    { k: 'baslangic', l: 'İzin başlangıcı', tip: 'tarih', v: bugun }
  ], function (v, p) {
    var n = aylNeden(v), m = n.m || bos(v.aciklama);
    return kimlik(p) + m + ' nedeniyle 657 sayılı Devlet Memurları Kanunu’nun 108. ' + (n.f ? 'maddesinin (' + n.f + ') fıkrası' : 'maddesi') + ' gereğince ' + tarih(v.baslangic) + ' tarihinden itibaren ' + bos(v.sure) + ' süreyle aylıksız izin kullanmak istiyorum.';
  });

  D('d-gorev-yeri', 'Görev Yeri Belgesi Talep Dilekçesi', 'Resmî işlemlerde kullanılmak üzere görev yeri belgesi.', [
    { k: 'amac', l: 'Belgenin verileceği yer / amaç', tip: 'yazi', v: 'ilgili kuruma ibraz etmek' }
  ], function (v, p) { return kimlik(p) + bos(v.amac) + ' üzere tarafıma görev yeri belgesi verilmesini istiyorum.'; });

  D('d-hizmet', 'Hizmet Belgesi Talep Dilekçesi', 'Hizmet cetveli / hizmet belgesi talebi.', [
    { k: 'amac', l: 'Kullanım amacı', tip: 'yazi', v: 'ilgili kuruma ibraz etmek' }
  ], function (v, p) { return kimlik(p) + bos(v.amac) + ' üzere tarafıma hizmet belgesi verilmesini istiyorum.'; });

  D('d-adres', 'Adres Değişikliği Bildirim Dilekçesi', 'Yeni adres ve iletişim bilgilerinin bildirilmesi.', [
    { k: 'yeniAdres', l: 'Yeni adres', tip: 'metin', v: '' }
  ], function (v, p) { var eski = String(v.adres || p.adres || '').trim(); return kimlik(p) + 'Adresim değişmiştir.' + (eski && eski !== String(v.yeniAdres || '').trim() ? ' Eski adresim: ' + eski + '.' : '') + ' Yeni adresim: ' + bos(v.yeniAdres) + '. Kayıtlarımın güncellenmesini istiyorum.'; });

  var TAYIN_TUR = ['Aile birliği mazereti', 'Sağlık mazereti', 'Can güvenliği mazereti', 'Eşinin özür durumu', 'İl içi isteğe bağlı yer değiştirme', 'İller arası isteğe bağlı yer değiştirme'];
  D('d-tayin', 'Yer Değiştirme (Tayin) Dilekçesi', 'Millî Eğitim Bakanlığına Bağlı Öğretmenlerin Atama ve Yer Değiştirme Yönetmeliği kapsamında mazerete bağlı ya da isteğe bağlı yer değiştirme talebi. Yer değiştirme başvurusu elektronik ortamda (e-Personel) yapılır; bu dilekçe yalnızca belgeleri okula verirken kullanılır.', [
    { k: 'tur', l: 'Yer değiştirme türü', tip: 'secim', se: TAYIN_TUR, v: TAYIN_TUR[0] },
    { k: 'hedef', l: 'Gitmek istediğin il / ilçe', tip: 'yazi', v: '' },
    { k: 'aciklama', l: 'Kısa açıklama (ör. eşimin görev yeri)', tip: 'metin', v: '' }
  ], function (v, p) {
    var t = v.tur || TAYIN_TUR[0], maz = /mazeret|özür/i.test(t);
    return kimlik(p) + (v.aciklama ? bos(v.aciklama) + '. ' : '') + 'Millî Eğitim Bakanlığına Bağlı Öğretmenlerin Atama ve Yer Değiştirme Yönetmeliği hükümleri gereğince ' +
      (/^Eş/.test(t) ? 'eşimin özür durumuna bağlı olarak ' : maz ? t.toLocaleLowerCase('tr-TR').replace(/ mazereti$/, '') + ' mazeretime bağlı olarak ' : t.toLocaleLowerCase('tr-TR').replace(/ yer değiştirme$/, '') + ' olarak ') +
      bos(v.hedef, '..........') + ' iline/ilçesine yer değiştirmek istiyorum. ' + (maz ? 'Mazeretimi gösteren belgeler ekte sunulmuştur.' : '');
  });

  D('d-seminer', 'Seminer / Kurs Katılım İzni Dilekçesi', 'Hizmet içi eğitim, seminer, kurs veya bilimsel etkinliğe katılım izni.', [
    { k: 'etkinlik', l: 'Etkinliğin adı', tip: 'yazi', v: '' },
    { k: 'yer', l: 'Yeri', tip: 'yazi', v: '' },
    { k: 'baslangic', l: 'Başlangıç tarihi', tip: 'tarih', v: bugun },
    { k: 'bitis', l: 'Bitiş tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return kimlik(p) + tarih(v.baslangic) + ' - ' + tarih(v.bitis) + ' tarihleri arasında ' + bos(v.yer) + ' yerinde düzenlenecek olan "' + bos(v.etkinlik) + '" etkinliğine katılmak istiyorum. Bu süre içinde görevli/izinli sayılmamı istiyorum.'; });

  D('d-gezi', 'Öğrenci Gezisi İzin Dilekçesi', 'Öğrencilerle yapılacak gezi için okul müdürlüğüne izin talebi.', [
    { k: 'yer', l: 'Gezi yeri', tip: 'yazi', v: '' },
    { k: 'gunu', l: 'Gezi tarihi', tip: 'tarih', v: '' },
    { k: 'sinif', l: 'Katılacak sınıflar', tip: 'metin', sinifDugme: true, ipucu: 'Sınıfa dokun ya da her satıra bir sınıf yaz', v: function (p) { return p.rehberSinif || ''; } },
    { k: 'sayi', l: 'Öğrenci sayısı', tip: 'sayi', v: '' },
    { k: 'amac', l: 'Gezinin amacı', tip: 'metin', bagli: ['yer'], v: function (p, v) { return v.yer ? 'öğrencilerin ' + v.yer + ' hakkında yerinde gözlem yaparak öğrenmeleri ve sosyal-kültürel gelişimlerinin desteklenmesi' : ''; } }
  ], function (v, p) { return kimlik(p) + bos(v.amac) + ' amacıyla ' + tarih(v.gunu) + ' tarihinde ' + bos(sinifYazi(v.sinif)) + (/,/.test(sinifYazi(v.sinif)) ? ' sınıflarından ' : ' sınıfından ') + bos(v.sayi, '...') + ' öğrenci ile ' + bos(v.yer) + ' yerine Okul Dışı Eğitim ve Öğretim Faaliyetleri kapsamında gezi düzenlemek istiyorum. Gezi planı ve veli izin belgeleri ektedir.'; });

  // ===== YENİ DİLEKÇELER (analist raporu 27.12.2026; dayanağı doğrulanmayan süre ve sayılar metne yazılmaz) =====
  var KADROLU_SOZ = 'Kadrolu ve sözleşmeli öğretmen için.';
  var dogumIzniDayanak = function (v) { return v.statu === 'Sözleşmeli' ? izinDayanak(v) : '657 sayılı Devlet Memurları Kanunu’nun 104. maddesinin (A) fıkrası'; };
  D('d-dogum', 'Doğum (Analık) İzni Dilekçesi', 'Doğumdan önce 8, sonra 16 hafta, toplam 24 hafta analık izni (657 md. 104/A, 7578 sayılı Kanunla değişik; sözleşmelide Esaslar md. 9). Çoğul gebelikte doğum öncesine 2 hafta eklenir. ' + KADROLU_SOZ, [
    { k: 'beklenen', l: 'Beklenen doğum tarihi', tip: 'tarih', v: '' },
    { k: 'tur', l: 'İzin nasıl başlasın?', tip: 'secim', se: ['Doğumdan önce 8 hafta kala', 'Doktor raporuyla doğuma 2 hafta kalana kadar çalışmak istiyorum'], v: 'Doğumdan önce 8 hafta kala' },
    { k: 'cogul', l: 'Çoğul gebelik', tip: 'secim', se: ['Hayır', 'Evet'], v: 'Hayır', sorma: true },
    statuAlani()
  ], function (v, p) {
    var once = v.cogul === 'Evet' ? '10 (on)' : '8 (sekiz)', top = v.cogul === 'Evet' ? '26 (yirmi altı)' : '24 (yirmi dört)';
    return izinKimlik(v, p) + 'Beklenen doğum tarihim ' + tarih(v.beklenen) + ' olup ' + dogumIzniDayanak(v) + ' gereğince doğumdan önce ' + once + ', doğumdan sonra 16 (on altı) hafta olmak üzere toplam ' + top + ' hafta analık izni kullanmak istiyorum.' +
      (/rapor/i.test(v.tur || '') ? ' Ekteki doktor raporuna dayanarak doğumdan önceki 2 (iki) haftaya kadar görevime devam etmek ve çalıştığım sürenin doğum sonrası iznime eklenmesini istiyorum.' : '');
  }, { ekler: 'Gebelik raporu', soz: ['doğum izni', 'analık izni', 'hamilelik izni', 'doğum öncesi izin'] });

  D('d-sut', 'Süt İzni Dilekçesi', 'Analık izni bitince ilk 6 ay günde 3 saat, ikinci 6 ay günde 1,5 saat süt izni (657 md. 104/D; sözleşmelide Esaslar md. 9). Saatleri anne seçer. ' + KADROLU_SOZ, [
    { k: 'dogum', l: 'Bebeğin doğum tarihi', tip: 'tarih', v: '' },
    { k: 'saatler', l: 'Süt iznini kullanmak istediğin saatler', tip: 'yazi', v: '', ipucu: 'Ör. günün ilk üç saati ya da 13:00-16:00' },
    statuAlani()
  ], function (v, p) {
    return izinKimlik(v, p) + tarih(v.dogum) + ' tarihinde doğum yaptım. ' + (v.statu === 'Sözleşmeli' ? izinDayanak(v) : '657 sayılı Devlet Memurları Kanunu’nun 104. maddesinin (D) fıkrası') + ' gereğince analık iznimin bitiminden itibaren ilk 6 (altı) ayda günde 3 (üç) saat, ikinci 6 (altı) ayda günde 1,5 (bir buçuk) saat süt izni kullanmak istiyorum.' +
      (String(v.saatler || '').trim() ? ' Süt iznimi ' + String(v.saatler).trim().replace(/^(\S)(?=[a-zçğıöşü])/, function (c) { return c.toLocaleLowerCase('tr-TR'); }) + ' olarak kullanmak istiyorum.' : '');
  }, { ekler: 'Doğum belgesi', soz: ['süt izni', 'emzirme izni'], uyari: function () { return 'Doğum sonrası yarım gün çalışma (657 md. 104/F) kullanılırken süt izni verilmez.'; } });

  D('d-yarim-gun', 'Doğum Sonrası Yarım Gün Çalışma Dilekçesi (Kadrolu)', 'Analık izni bitince ilk doğumda 2, ikincide 4, sonrakilerde 6 ay günlük çalışma süresinin yarısı kadar çalışma (657 md. 104/F). Çoğul doğumda her çocuk için 1 ay eklenir, engelli doğumda 12 ay. Bu sürede süt izni verilmez.', [
    { k: 'dogum', l: 'Doğum tarihi', tip: 'tarih', v: '' },
    { k: 'sira', l: 'Kaçıncı doğum?', tip: 'secim', se: ['İlk doğum (2 ay)', 'İkinci doğum (4 ay)', 'Üçüncü ve sonraki doğum (6 ay)', 'Engelli doğum (12 ay)'], v: 'İlk doğum (2 ay)' },
    { k: 'cocuk', l: 'Çoğul doğumda çocuk sayısı (tek ise boş bırak)', tip: 'sayi', v: '' }
  ], function (v, p) {
    var ay = +((String(v.sira || '').match(/\((\d+) ay\)/) || [0, 2])[1]), n = +v.cocuk || 0;
    if (n > 1 && ay !== 12) ay += n - 1;
    return kimlik(p) + tarih(v.dogum) + ' tarihinde doğum yaptım. 657 sayılı Devlet Memurları Kanunu’nun 104. maddesinin (F) fıkrası gereğince analık iznimin bitiminden itibaren ' + ay + ' ay süreyle günlük çalışma süresinin yarısı kadar çalışmak istiyorum.';
  }, { ekler: 'Doğum belgesi', soz: ['yarım gün çalışma', 'doğum sonrası yarım gün'], uyari: function () { return 'Yarım gün çalışırken süt izni kullanılmaz. Çalışma saatlerini okul belirler.'; } });

  // Yarım zamanlı çalışma (657 Ek md. 43; Devlet Memurlarının Yarım Zamanlı Çalışma Hakkının Kullanımına İlişkin Yönetmelik, RG 18.07.2025/32959)
  var YZ_YON = 'Devlet Memurlarının Yarım Zamanlı Çalışma Hakkının Kullanımına İlişkin Yönetmelik';
  var YZ_GUN = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];
  D('d-yarim-zamanli', 'Yarım Zamanlı Çalışma Dilekçesi (Kadrolu)', 'Doğum ya da evlat edinme sonrası, çocuk ilkokula başlayana kadar haftalık çalışma süresinin yarısı kadar çalışma (657 Ek md. 43). Haftada en az 3 gün, günde 3 ile 8 saat arası; kurum en geç 1 ayda sonuçlandırır (Yönetmelik md. 8, 9).', [
    { k: 'durum', l: 'Durumun', tip: 'secim', se: ['Doğum yaptım', 'Eşim doğum yaptı', 'Çocuk evlat edindim'], v: 'Doğum yaptım' },
    { k: 'dogum', l: 'Çocuğun doğum tarihi (evlat edinmede teslim tarihi)', tip: 'tarih', v: '' },
    { k: 'calisma', l: 'Çalışmak istediğin gün ve saatler', tip: 'yazi', v: '', ipucu: 'Ör. Pazartesi, Salı, Çarşamba ve Perşembe 08.30-13.30. Haftalık çalışma sürenin yarısı kadar olmalı; en az 3 gün, günde 3-8 saat.' }
  ], function (v, p) {
    var o = { 'Doğum yaptım': 'doğum yaptım', 'Eşim doğum yaptı': 'eşim doğum yaptı', 'Çocuk evlat edindim': 'evlat edindiğim çocuk tarafıma teslim edildi' }[v.durum] || 'doğum yaptım';
    return kimlik(p) + tarih(v.dogum) + ' tarihinde ' + o + '. 657 sayılı Devlet Memurları Kanunu’nun Ek 43. maddesi ve ' + YZ_YON + ' gereğince, çocuğumun mecburi ilköğretim çağının başladığı tarihi takip eden ay başına kadar yarım zamanlı çalışmak istiyorum. Yönetmeliğin 7. maddesi gereğince haftalık çalışma gün ve saat tercihim: ' + bos(v.calisma, '..............................') + '.';
  }, { ekler: 'Doğum belgesi ya da nüfus kayıt örneği', soz: ['yarım zamanlı çalışma', 'yarı zamanlı çalışma', 'yarım zamanlı', 'yarı zamanlı'], uyari: function (v) {
    var u = ['Bu hak 657 sayılı Kanun’un 4/A maddesindeki kadrolu memurlar içindir; sözleşmeli ve ücretli öğretmen yararlanamaz (Yönetmelik md. 2). Aylık ve ödemelerin, başladığın tarihi izleyen ay başından itibaren yarı esas alınarak ödenir (md. 12). Gün ve saatleri, isteğini de dikkate alarak okul müdürün belirler (md. 8).'];
    var t = String(v.calisma || '').toLocaleLowerCase('tr-TR');
    if (t.trim()) {
      var kel = t.split(/[^a-zçğıöşü]+/), g = YZ_GUN.filter(function (x) { return kel.indexOf(x) >= 0; }).length;
      if (g && g < 3) u.push('Haftada en az 3 gün çalışılır (md. 9).');
      var m = t.match(/(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})/);
      if (m) { var sa = (+m[3] * 60 + +m[4] - +m[1] * 60 - +m[2]) / 60; if (sa > 0 && (sa < 3 || sa > 8)) u.push('Günde 3 saatten az, 8 saatten çok çalışılamaz (md. 9).'); }
    }
    if (v.dogum && v.dogum > bugun()) u.push('Çocuğun doğum tarihi ileri bir tarih görünüyor, kontrol et.');
    return u.join(' ');
  } });
  D('d-normal-calisma', 'Normal Çalışmaya Dönüş Dilekçesi', 'Yarım zamanlı çalışan memurun tam zamanlı çalışmaya dönme isteği. Dönüş, dilekçe tarihini izleyen ay başından geçerli olur (Yönetmelik md. 15).', [
    { k: 'baslama', l: 'Yarım zamanlı çalışmaya başladığın tarih', tip: 'tarih', v: '' }
  ], function (v, p) {
    return kimlik(p) + tarih(v.baslama) + ' tarihinden itibaren ' + YZ_YON + ' gereğince yarım zamanlı çalışmaktayım. Yönetmeliğin 15. maddesi gereğince normal zamanlı çalışmaya dönmek istiyorum.';
  }, { ekler: '', soz: ['normal çalışmaya dönüş', 'tam zamanlı çalışmaya dönüş', 'yarım zamanlıdan dönüş'], uyari: function () { return 'Dilekçe tarihini izleyen ay başından itibaren tam zamanlı çalışırsın (md. 15). Bu hak aynı çocuk için bir kez kullanılır; dönersen aynı çocuk için yeniden yarım zamanlı çalışamazsın (md. 6).'; } });

  D('d-sozlesmeli-dogum-donus', 'Doğum Sonrası Yeniden Göreve Başlama Dilekçesi (Sözleşmeli)', 'Doğum nedeniyle ayrılan sözleşmeli öğretmen, doğum izni bitiminden en geç 2 yıl içinde yazılı olarak ister; 30 gün içinde yeniden işe alınır (Sözleşmeli Personel Esasları Ek md. 1).', [
    { k: 'izinBitis', l: 'Doğum izninin bittiği tarih', tip: 'tarih', v: '' }
  ], function (v, p) { return 'Okulunuzda sözleşmeli ' + bos(p.brans, '..........') + ' öğretmeni olarak görev yapmakta iken doğum nedeniyle görevimden ayrıldım. Doğum iznim ' + tarih(v.izinBitis) + ' tarihinde sona ermiştir. Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar’ın Ek 1. maddesi gereğince yeniden göreve başlamak istiyorum.'; },
  { ekler: 'Doğum belgesi', soz: ['doğumdan dönüş sözleşmeli'], uyari: function (v) {
    if (!v.izinBitis) return null; var d = new Date(v.izinBitis + 'T00:00:00'); d.setFullYear(d.getFullYear() + 2); var son = isoT(d);
    return son < bugun() ? 'Dikkat: doğum izni bitiminden itibaren 2 yıllık başvuru süresi geçmiş görünüyor (' + tarih(son) + ').' : 'Son başvuru günü: ' + tarih(son) + '.';
  } });

  var REFAKAT_YAKIN = ['annemin', 'babamın', 'eşimin', 'çocuğumun', 'kardeşimin'];
  D('d-refakat', 'Refakat İzni Dilekçesi', 'Annesi, babası, eşi, çocuğu ya da kardeşinin ağır hastalığında sağlık kurulu raporuyla aylıklı refakat izni (657 md. 105; sözleşmelide Esaslar md. 9). Kadroluda 3 aya kadar, gerekirse 3 ay daha uzar; sözleşmelide 3 aya kadar.', [
    { k: 'yakin', l: 'Refakat edilecek yakın', tip: 'secim', se: REFAKAT_YAKIN, v: REFAKAT_YAKIN[0] },
    { k: 'baslangic', l: 'İzin başlangıcı', tip: 'tarih', v: bugun },
    { k: 'sure', l: 'Süre (raporda yazan)', tip: 'yazi', v: '3 ay' },
    statuAlani(true)
  ], function (v, p) { return izinKimlik(v, p) + 'Bakmakla yükümlü olduğum ' + bos(v.yakin) + ' ağır hastalığı nedeniyle sağlık kurulu raporu ile refakatim gerekmektedir. ' + (v.statu === 'Sözleşmeli' ? izinDayanak(v) : '657 sayılı Devlet Memurları Kanunu’nun 105. maddesi') + ' gereğince ' + tarih(v.baslangic) + ' tarihinden itibaren ' + bos(v.sure) + ' süreyle refakat izni kullanmak istiyorum.'; },
  { ekler: 'Sağlık kurulu raporu', soz: ['refakat izni', 'refakat'] });

  D('d-engelli-cocuk', 'Engelli ya da Süreğen Hasta Çocuk İçin İzin Dilekçesi', 'En az %70 engelli ya da süreğen hastalığı olan çocuğun hastalanmasında, ebeveynlerden yalnız birine yılda 10 güne kadar izin (657 md. 104/E; sözleşmelide Esaslar md. 9).', [
    { k: 'durum', l: 'Çocuğun durumu', tip: 'secim', se: ['En az %70 engelli', 'Süreğen hastalığı olan'], v: 'En az %70 engelli' },
    { k: 'baslangic', l: 'İzin başlangıcı', tip: 'tarih', v: bugun },
    { k: 'gun', l: 'Gün sayısı', tip: 'sayi', v: '1' },
    statuAlani(true)
  ], function (v, p) { return izinKimlik(v, p) + bos(v.durum).toLocaleLowerCase('tr-TR') + ' çocuğumun hastalanması nedeniyle ' + (v.statu === 'Sözleşmeli' ? izinDayanak(v) : '657 sayılı Devlet Memurları Kanunu’nun 104. maddesinin (E) fıkrası') + ' gereğince ' + tarih(v.baslangic) + ' tarihinden itibaren ' + bos(v.gun, '...') + ' gün izin kullanmak istiyorum. Bu izni eşimin kullanmadığını beyan ederim.'; },
  { ekler: 'Çocuğun sağlık kurulu raporu\nHastalandığını gösteren belge', soz: ['engelli çocuk izni', 'süreğen hastalık izni'], uyari: function (v) { return (+v.gun || 0) > 10 ? 'Bu izin yılda en çok 10 gündür.' : null; } });

  D('d-tatil-adres', 'Tatil Adresi Bildirim Dilekçesi', 'Yarıyıl ya da yaz tatilinde bulunulacak adresin okul müdürlüğüne bildirilmesi (MEB İzin Yönergesi).', [
    { k: 'donem', l: 'Tatil', tip: 'secim', se: ['Yarıyıl tatili', 'Yaz tatili'], v: function () { var m = new Date().getMonth(); return m >= 2 && m <= 7 ? 'Yaz tatili' : 'Yarıyıl tatili'; } },
    { k: 'tatilAdres', l: 'Tatilde bulunacağın adres', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.donem).toLocaleLowerCase('tr-TR') + ' süresince ' + bos(v.tatilAdres) + ' adresinde bulunacağımı, bu adres ve aşağıdaki telefon numaramdan bana ulaşılabileceğini bildiririm.'; },
  { soz: ['tatil adresi', 'yaz tatili adres'] });

  var AILE_DEGISIKLIK = ['Evlendim', 'Boşandım', 'Çocuğum dünyaya geldi', 'Eşim işe başladı', 'Eşim işten ayrıldı', 'Bakmakla yükümlü olduğum bir yakınım vefat etti'];
  D('d-aile-durumu', 'Aile Durumu Değişikliği Bildirim Dilekçesi', 'Evlenme, boşanma, doğum, ölüm ya da eşin işe girmesi veya işten ayrılmasının bildirilmesi. Aile yardımı bildirimi asıl olarak e-Devlet’ten yapılır; bu dilekçe üst yazıdır.', [
    { k: 'degisiklik', l: 'Değişiklik', tip: 'secim', se: AILE_DEGISIKLIK, v: AILE_DEGISIKLIK[0] },
    { k: 'olay', l: 'Değişikliğin tarihi', tip: 'tarih', v: '' }
  ], function (v, p) {
    var m = { 'Evlendim': 'evlendim', 'Boşandım': 'boşandım', 'Çocuğum dünyaya geldi': 'çocuğum dünyaya geldi', 'Eşim işe başladı': 'eşim işe başladı', 'Eşim işten ayrıldı': 'eşim işten ayrıldı', 'Bakmakla yükümlü olduğum bir yakınım vefat etti': 'bakmakla yükümlü olduğum yakınım vefat etti' }[v.degisiklik] || bos(v.degisiklik);
    return kimlik(p) + tarih(v.olay) + ' tarihinde ' + m + '. Aile durumumdaki bu değişikliğe ilişkin aile yardımı bildirimimi e-Devlet üzerinden güncelledim. Özlük kayıtlarımın ve aile yardımı ödeneğimin buna göre düzenlenmesini istiyorum.';
  }, { ekler: 'Aile Yardımı Bildirimi (e-Devlet çıktısı)', soz: ['aile yardımı', 'aile durumu bildirimi', 'evlendim bildirim'] });

  var NOBET_NEDEN = ['Hizmet yılım', 'Hamileliğim', 'Doğum sonrası dönem', 'Engelliliğim', 'Engelli çocuğum ya da yakınım', 'Diğer'];
  D('d-nobet-muaf', 'Nöbet Muafiyeti ya da Nöbet Günü Tercihi Dilekçesi', 'Hizmet yılı, hamilelik, doğum sonrası, engellilik gibi nedenlerle nöbetten muaf tutulma ya da nöbet günü tercihi. Süreler yönetmelikte yazar; dilekçe süre yazmaz.', [
    { k: 'istek', l: 'İsteğin', tip: 'secim', se: ['Nöbetten muaf tutulmak', 'Nöbet günümün belirlenmesi'], v: 'Nöbetten muaf tutulmak' },
    { k: 'neden', l: 'Nedeni', tip: 'secim', se: NOBET_NEDEN, v: NOBET_NEDEN[0] },
    { k: 'aciklama', l: 'Nedeni yaz', tip: 'metin', v: '', bagli: ['neden'], goster: function (v) { return v.neden === 'Diğer'; } },
    { k: 'gunTercih', l: 'Tercih ettiğin nöbet günü', tip: 'secim', se: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'], v: 'Pazartesi', bagli: ['istek'], goster: function (v) { return v.istek === 'Nöbet günümün belirlenmesi'; } }
  ], function (v, p) {
    var n = v.neden === 'Diğer' ? bos(v.aciklama) : { 'Hizmet yılım': 'hizmet yılımı doldurmuş olmam', 'Hamileliğim': 'hamileliğim', 'Doğum sonrası dönem': 'doğum sonrası dönemde olmam', 'Engelliliğim': 'engelliliğim', 'Engelli çocuğum ya da yakınım': 'bakımını üstlendiğim engelli çocuğum ya da yakınım' }[v.neden] || bos(v.neden);
    var yon = kademeLise(p) ? 'Ortaöğretim Kurumları Yönetmeliği' : 'Okul Öncesi Eğitim ve İlköğretim Kurumları Yönetmeliği';
    return kimlik(p) + n + ' nedeniyle ' + yon + '’nin nöbet görevine ilişkin hükümleri gereğince ' + (v.istek === 'Nöbet günümün belirlenmesi' ? 'nöbet günümün ' + bos(v.gunTercih) + ' olarak belirlenmesini' : 'nöbet görevinden muaf tutulmamı') + ' istiyorum.';
  }, { ekler: '', soz: ['nöbet muafiyeti', 'nöbetten muaf', 'nöbet tutmak istemiyorum', 'hamile nöbet'] });

  D('d-ders-programi', 'Ders Programı İsteği Dilekçesi', 'Haftalık ders programı hazırlanırken gün ya da saat isteğinin bildirilmesi. Programı okul yönetimi yapar; isteğin dikkate alınması takdire bağlıdır.', [
    { k: 'istek', l: 'İsteğin', tip: 'metin', v: '', ipucu: 'Ör. Cuma günü öğleden sonra dersim olmaması' },
    { k: 'neden', l: 'Nedeni', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.neden) + ' nedeniyle haftalık ders programım hazırlanırken ' + bos(v.istek) + ' hususunun dikkate alınmasını istiyorum.'; },
  { soz: ['ders programı isteği', 'ders programına itiraz', 'boş gün isteği'] });

  D('d-lisansustu', 'Lisansüstü Öğrenim İçin Ders Programı Kolaylığı Dilekçesi', 'Yüksek lisans ya da doktora yapan öğretmenin ders programının, görevi aksatmamak şartıyla öğrenim günlerine göre düzenlenmesi (MEB İzin Yönergesi). Sabit izin günü hakkı yoktur, takdire bağlıdır.', [
    { k: 'program', l: 'Program', tip: 'secim', se: ['Yüksek lisans', 'Doktora'], v: 'Yüksek lisans' },
    { k: 'universite', l: 'Üniversite ve anabilim dalı', tip: 'yazi', v: '' },
    { k: 'gunler', l: 'Derslerinin olduğu gün ve saatler', tip: 'yazi', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.universite) + ' ' + bos(v.program).toLocaleLowerCase('tr-TR') + ' programında öğrenimime devam etmekteyim. Derslerim ' + bos(v.gunler) + ' yapılmaktadır. Görevimi aksatmamak kaydıyla haftalık ders programımın bu günler dikkate alınarak düzenlenmesini istiyorum.'; },
  { ekler: 'Öğrenci belgesi\nDers çizelgesi', soz: ['yüksek lisans', 'doktora', 'lisansüstü'] });

  D('d-alan-disi', 'Alan Dışı Ders Okutma İsteği Dilekçesi', 'Program yapılırken alanı dışındaki bir dersi ek ders olarak okutma isteğinin bildirilmesi (Ders ve Ek Ders Saatlerine İlişkin Karar).', [
    { k: 'dersler', l: 'Okutmak istediğin ders(ler)', tip: 'yazi', v: '' },
    { k: 'aciklama', l: 'Açıklama (isteğe bağlı)', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + (String(v.aciklama || '').trim() ? String(v.aciklama).trim().replace(/[.\s]*$/, '. ') : '') + 'Millî Eğitim Bakanlığı Yönetici ve Öğretmenlerinin Ders ve Ek Ders Saatlerine İlişkin Karar hükümleri çerçevesinde ' + bos(v.dersler) + (/,| ve /.test(String(v.dersler || '')) ? ' derslerini' : ' dersini') + ' okutmaya istekliyim. Haftalık ders dağılımı yapılırken bu isteğimin dikkate alınmasını istiyorum.'; },
  { soz: ['alan dışı ders', 'alan dışı ek ders'] });

  D('d-ogrenim', 'Öğrenim Durumu Değişikliği ve İntibak Dilekçesi (Kadrolu)', 'Yüksek lisans, doktora ya da üst öğrenim bitirilince öğrenim bilgisinin işlenmesi ve intibak (657 md. 36).', [
    { k: 'tur', l: 'Tamamlanan öğrenim', tip: 'secim', se: ['Yüksek lisans', 'Doktora', 'Lisans (üst öğrenim)'], v: 'Yüksek lisans' },
    { k: 'okul', l: 'Üniversite ve bölüm', tip: 'yazi', v: '' },
    { k: 'mezuniyet', l: 'Mezuniyet tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return kimlik(p) + tarih(v.mezuniyet) + ' tarihinde ' + bos(v.okul) + ' ' + bos(v.tur).replace(/ \(.*\)$/, '').toLocaleLowerCase('tr-TR') + ' öğrenimimi tamamladım. Öğrenim durumumun özlük kayıtlarıma işlenmesini ve 657 sayılı Devlet Memurları Kanunu’nun 36. maddesi gereğince intibakımın yapılmasını istiyorum.'; },
  { ekler: 'Diploma ya da mezuniyet belgesi', soz: ['intibak', 'öğrenim bilgisi', 'yüksek lisans bitirdim', 'mezuniyet işlenmesi'] });

  D('d-kademe', '8 Yılda Bir Kademe İlerlemesi Dilekçesi (Kadrolu)', 'Kademe ilerlemesi kendiliğinden verilir (657 md. 64). Bu dilekçe yalnızca sisteme işlenmemişse kullanılır.', [
    { k: 'aciklama', l: 'Açıklama (isteğe bağlı)', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + (String(v.aciklama || '').trim() ? String(v.aciklama).trim().replace(/[.\s]*$/, '. ') : '') + '657 sayılı Devlet Memurları Kanunu’nun 64. maddesi gereğince hak ettiğim kademe ilerlemesinin özlük kayıtlarıma işlenmediğini öğrendim. Durumumun incelenerek kademe ilerlememin işlenmesini istiyorum.'; },
  { ekler: 'Hizmet belgesi', soz: ['8 yıl kademe', 'sekiz yıl kademe', 'kademe ilerlemesi'] });

  D('d-kimlik-karti', 'Personel Kimlik Kartı Dilekçesi', 'Personel kimlik kartının ilk kez verilmesi, yenilenmesi ya da kaybedilince yeniden verilmesi. İl ya da ilçe MEM’in matbu formu varsa onu kullan.', [
    { k: 'tur', l: 'İstek', tip: 'secim', se: ['İlk kez', 'Yenileme', 'Kayıp'], v: 'İlk kez' }
  ], function (v, p) { return kimlik(p) + (v.tur === 'Kayıp' ? 'Personel kimlik kartımı kaybettim. Yeniden personel kimlik kartı' : v.tur === 'Yenileme' ? 'Personel kimlik kartımın yenilenmesini ve tarafıma yeni kart' : 'Tarafıma personel kimlik kartı') + ' düzenlenmesini istiyorum.'; },
  { ekler: 'Vesikalık fotoğraf', soz: ['kimlik kartı', 'personel kimlik'], uyari: function (v) { return v.tur === 'Kayıp' ? 'Kayıpta kayıp beyanını ya da kayıp formunu da ekle.' : null; } });

  D('d-ozel-okul', 'Özel Okulda Ders Verme İzni Dilekçesi (Kadrolu)', 'Yalnız özel okulda (kursta değil) ders vermek için izin (5580 md. 8). Haftalık saat, aylık karşılığı ders saatinin yarısını geçemez. Yönetici, rehber öğretmen ve aday öğretmen alamaz.', [
    { k: 'kurum', l: 'Özel okulun adı', tip: 'yazi', v: '' },
    { k: 'ders', l: 'Okutacağın ders', tip: 'yazi', v: function (p) { return p.brans || ''; } },
    { k: 'saat', l: 'Haftalık ders saati', tip: 'sayi', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.kurum) + ' bünyesinde haftada ' + bos(v.saat, '...') + ' saat ' + bos(v.ders) + ' dersi okutmam için 5580 sayılı Özel Öğretim Kurumları Kanunu’nun 8. maddesi gereğince izin verilmesini istiyorum. Aylık karşılığı ders saatimi doldurduğumu ve asıl görevimin aksamayacağını beyan ederim.'; },
  { ekler: 'Özel okulun muvafakat yazısı (ders saatleri yazılı)', soz: ['özel okulda ders', 'özel okul izin'], uyari: function () { return 'Rehber öğretmen, yönetici ve aday öğretmen bu izni alamaz. Saat, aylık karşılığı ders saatinin yarısını geçemez.'; } });

  D('d-ekders-duzeltme', 'Ek Ders Ücreti Düzeltme Dilekçesi', 'Eksik ya da hatalı ödenen ek ders ücretinin düzeltilmesi talebi.', [
    { k: 'ay', l: 'Hangi ayın ek dersi?', tip: 'secim', se: ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos'], v: function () { return ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][(new Date().getMonth() + 11) % 12]; } },
    { k: 'aciklama', l: 'Hata ne?', tip: 'metin', v: '', ipucu: 'Ör. 4 saat nöbet ücreti ödenmedi' }
  ], function (v, p) { var ac = String(v.aciklama || '').trim(); return kimlik(p) + bos(v.ay) + ' ayına ait ek ders ücretimin hatalı hesaplandığını tespit ettim.' + (ac ? ' ' + ac.charAt(0).toLocaleUpperCase('tr-TR') + ac.slice(1).replace(/[.\s]*$/, '.') : '') + ' Ek ders çizelgemin incelenerek gerekli düzeltmenin yapılmasını istiyorum.'; },
  { ekler: 'Ek ders çizelgesi\nHaftalık ders programı', soz: ['ek ders eksik', 'ek ders hatalı', 'ek ders düzeltme', 'ek ders ücreti'] });

  D('d-surekli-yolluk', 'Sürekli Görev Yolluğu Dilekçesi', 'Atama ya da yer değiştirmede sürekli görev yolluğunun ödenmesi (6245 sayılı Harcırah Kanunu). İsteğe bağlı yer değiştirmede ödenip ödenmediğini okul idaresine sor.', [
    { k: 'eski', l: 'Önceki görev yeri', tip: 'yazi', v: '' },
    { k: 'baslama', l: 'Göreve başlama tarihi', tip: 'tarih', v: '' },
    { k: 'aile', l: 'Birlikte gelen aile fertleri (isteğe bağlı)', tip: 'metin', v: '' }
  ], function (v, p) { return bos(v.eski) + ' görev yerimden okulunuza atanarak ' + tarih(v.baslama) + ' tarihinde göreve başladım. ' + (String(v.aile || '').trim() ? 'Birlikte taşınan aile fertlerim: ' + String(v.aile).trim().replace(/\n+/g, ', ') + '. ' : '') + '6245 sayılı Harcırah Kanunu gereğince sürekli görev yolluğumun ödenmesini istiyorum.'; },
  { ekler: 'Atama onayı\nAyrılış ve göreve başlama yazıları\nAile durum belgesi', soz: ['sürekli görev yolluğu', 'harcırah', 'tayin yolluğu'] });

  D('d-gecici-yolluk', 'Geçici Görev Yolluğu Dilekçesi', 'Görevlendirme ile gidilen geçici görevin yolluğunun ödenmesi (6245 sayılı Harcırah Kanunu).', [
    { k: 'yer', l: 'Görevlendirildiğin yer', tip: 'yazi', v: '' },
    { k: 'baslangic', l: 'Görev başlangıcı', tip: 'tarih', v: '' },
    { k: 'bitis', l: 'Görev bitişi', tip: 'tarih', v: '' },
    { k: 'gorev', l: 'Görevin konusu', tip: 'yazi', v: '' }
  ], function (v, p) { return kimlik(p) + tarih(v.baslangic) + ' - ' + tarih(v.bitis) + ' tarihleri arasında, görev yeri ' + bos(v.yer) + ' olmak üzere, ' + bos(v.gorev) + ' amacıyla geçici görevle bulundum. 6245 sayılı Harcırah Kanunu gereğince geçici görev yolluğumun ödenmesini istiyorum.'; },
  { ekler: 'Görevlendirme onayı\nYol ve konaklama belgeleri', soz: ['geçici görev yolluğu', 'görev yolluğu', 'yolluk'] });

  D('d-istifa', 'Görevden Çekilme (İstifa) Dilekçesi', 'Kadroluda 657 md. 94 ve 97, sözleşmelide Sözleşmeli Personel Esasları. Geri dönüşü zor bir işlemdir; uyarıları oku.', [
    statuAlani(),
    { k: 'ayrilis', l: 'Ayrılmak istediğin tarih', tip: 'tarih', v: '', bagli: ['statu'], goster: function (v) { return v.statu === 'Sözleşmeli'; } }
  ], function (v, p) {
    if (v.statu === 'Sözleşmeli') return izinKimlik(v, p) + 'Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar hükümleri gereğince ' + tarih(v.ayrilis) + ' tarihinden geçerli olmak üzere sözleşmemi feshederek görevimden ayrılmak istiyorum.';
    return kimlik(p) + '657 sayılı Devlet Memurları Kanunu’nun 94. maddesi gereğince görevimden çekilmek istiyorum. Çekilme isteğim kabul edilinceye ya da yerime atanan kişi gelinceye kadar görevime devam edeceğimi arz ederim.';
  }, { soz: ['istifa', 'görevden çekilme', 'istifa etmek istiyorum'], uyari: function (v) {
    return v.statu === 'Sözleşmeli' ? 'Sözleşmeli öğretmen ayrılmak istediğini 1 ay önceden yazılı bildirir. Sözleşmesini fesheden 1 yıl geçmeden yeniden sözleşmeli pozisyona atanamaz. Vermeden önce iyice düşün.'
      : 'Kadrolu öğretmen kabul edilene ya da yerine biri gelene kadar en çok 1 ay göreve devam eder. Usule uygun çekilen 6 ay, uymayan 1 yıl, görevini devretmeden ayrılan 3 yıl yeniden memur olamaz (657 md. 97). Vermeden önce iyice düşün.';
  } });

  D('d-emeklilik', 'İsteğe Bağlı Emeklilik Dilekçesi (Kadrolu)', 'Öğretmenlerin emeklilik başvurusu Bakanlığın yıllık takvimine göre yapılır. Tarihleri ilçe millî eğitim müdürlüğünün duyurusundan kontrol et.', [
    { k: 'aciklama', l: 'Açıklama (isteğe bağlı)', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + 'Emeklilik için gerekli şartları taşıdığımdan isteğe bağlı olarak emekliye ayrılmak istiyorum. ' + (String(v.aciklama || '').trim() ? String(v.aciklama).trim().replace(/[.\s]*$/, '. ') : '') + 'Emeklilik işlemlerimin başlatılmasını istiyorum.'; },
  { ekler: 'Vesikalık fotoğraf\nDiploma fotokopisi\nMEBBİS ve HİTAP hizmet dökümü', soz: ['emeklilik', 'emekli olmak', 'emekliye ayrılma'], uyari: function () { return 'Askerlik yaptıysan Ekler’e terhis belgesini de yaz.'; } });

  D('d-ayliksiz-donus', 'Aylıksız İzinden Dönüş Dilekçesi (Kadrolu)', 'Aylıksız izni bitmeden ya da bitince göreve başlama isteği (657 md. 108).', [
    { k: 'izinBas', l: 'Aylıksız izne başladığın tarih', tip: 'tarih', v: '' },
    { k: 'donus', l: 'Göreve başlamak istediğin tarih', tip: 'tarih', v: bugun }
  ], function (v, p) { return 'Okulunuzda ' + bos(p.brans, '..........') + ' öğretmeni olarak görev yapmakta iken ' + tarih(v.izinBas) + ' tarihinden itibaren 657 sayılı Devlet Memurları Kanunu’nun 108. maddesi gereğince aylıksız izin kullanmaktayım. Aylıksız iznimi sona erdirerek ' + tarih(v.donus) + ' tarihinde göreve başlamak istiyorum.'; },
  { soz: ['ücretsiz izinden dönüş', 'aylıksız izin dönüş', 'izinden dönüş'] });

  D('d-savunma', 'Disiplin Savunması Dilekçesi', 'Savunma istem yazısına verilecek yazılı savunma (657 md. 130). Savunmanı yazıda verilen süre içinde teslim et; süresinde vermeyen savunma hakkından vazgeçmiş sayılır.', [
    { k: 'yazi', l: 'Savunma istem yazısının tarihi ve sayısı', tip: 'yazi', v: '' },
    { k: 'konu', l: 'Hakkındaki iddia (kısaca)', tip: 'yazi', v: '' },
    { k: 'savunma', l: 'Savunman', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.yazi) + ' yazınızla ' + bos(v.konu) + ' iddiasıyla ilgili savunmam istenmiştir. Bu konudaki savunmam aşağıdadır.\n' + bos(v.savunma) + '\nAçıkladığım nedenlerle hakkımda disiplin cezası verilmesine yer olmadığına karar verilmesini istiyorum.'; },
  { ekler: '', soz: ['savunma', 'disiplin savunması', 'savunma istendi'] });

  D('d-disiplin-itiraz', 'Disiplin Cezasına İtiraz Dilekçesi', 'Uyarma, kınama ve aylıktan kesme cezasına disiplin kuruluna, kademe ilerlemesinin durdurulmasına yüksek disiplin kuruluna itiraz (657 md. 135). Tebliğden sonra 7 gün içinde verilir.', [
    { k: 'kurul', l: 'İtirazın yapılacağı kurul', tip: 'secim', se: ['Disiplin Kurulu', 'Yüksek Disiplin Kurulu'], v: 'Disiplin Kurulu', sorma: true, ipucu: 'Ceza yazısında itiraz yeri yazar; ona göre seç.' },
    { k: 'ceza', l: 'Verilen ceza', tip: 'secim', se: ['Uyarma', 'Kınama', 'Aylıktan kesme', 'Kademe ilerlemesinin durdurulması'], v: 'Uyarma' },
    { k: 'teblig', l: 'Cezanın sana tebliğ edildiği tarih', tip: 'tarih', v: '' },
    { k: 'gerekce', l: 'İtiraz gerekçen', tip: 'metin', v: '' }
  ], function (v, p) { return bos(p.okul, '..........') + ' kadrosunda ' + bos(p.brans, '..........') + ' öğretmeni olarak görev yapmaktayım. ' + 'Hakkımda verilen ve ' + tarih(v.teblig) + ' tarihinde tarafıma tebliğ edilen ' + bos(v.ceza).toLocaleLowerCase('tr-TR') + ' cezasına 657 sayılı Devlet Memurları Kanunu’nun 135. maddesi gereğince itiraz ediyorum. İtiraz gerekçelerim şunlardır:\n' + bos(v.gerekce) + '\nAçıkladığım nedenlerle verilen cezanın kaldırılmasını istiyorum.'; },
  { ekler: 'Ceza tebliğ yazısı', makam: function (v) { return (v.kurul || 'Disiplin Kurulu') + ' Başkanlığına'; }, soz: ['disiplin itiraz', 'cezaya itiraz', 'kınama itiraz', 'uyarma itiraz'], uyari: function (v) {
    var u = [];
    if (v.ceza === 'Kademe ilerlemesinin durdurulması' && v.kurul !== 'Yüksek Disiplin Kurulu') u.push('Kademe ilerlemesinin durdurulmasına itiraz yüksek disiplin kuruluna yapılır.');
    if (v.ceza && v.ceza !== 'Kademe ilerlemesinin durdurulması' && v.kurul === 'Yüksek Disiplin Kurulu') u.push('Uyarma, kınama ve aylıktan kesme cezalarına itiraz disiplin kuruluna yapılır.');
    if (v.teblig) { var d = new Date(v.teblig + 'T00:00:00'); d.setDate(d.getDate() + 7); var son = isoT(d); u.push(son < bugun() ? 'Dikkat: 7 günlük itiraz süresi geçmiş görünüyor (son gün ' + tarih(son) + ').' : 'Son itiraz günü: ' + tarih(son) + '.'); }
    return u.join(' ') || null;
  } });

  // ===== ASKERLİK DİLEKÇELERİ (657 sayılı DMK md. 81-84 ve 108, 7179 sayılı Askeralma Kanunu md. 20 ve 53, Sözleşmeli Personel Esasları Ek md. 1) =====
  var brOg = function (p) { return bos(p.brans, '..........') + ' öğretmeni'; };
  var sozlesmeliKimlik = function (p) { return 'Okulunuzda sözleşmeli ' + brOg(p) + ' olarak görev yapmaktayım. '; };
  var AS = { klasor: 'Askerlik' }, AS1 = 'Askere gitmeden önce', AS2 = 'Askerden dönünce', AS3 = 'Askerlik süresinin sayılması';
  var ao = function (o) { return Object.assign({}, AS, o); };
  // Terhisten sonra başvuru süresi: gün (30) ya da ay (1); geçtiyse uyarır
  function terhisUyari(sureGun, ayMi) {
    return function (v) {
      if (!v.terhis) return '';
      var d = new Date(v.terhis + 'T00:00:00'); if (ayMi) d.setMonth(d.getMonth() + 1); else d.setDate(d.getDate() + sureGun);
      var son = isoT(d), gecti = son < bugun();
      return (gecti ? 'Dikkat: son başvuru günü geçti (' : 'Son başvuru günü: ') + tarih(son) + (gecti ? '). ' : '. ') + 'Terhisten sonra ' + (ayMi ? 'bir ay' : '30 gün') + ' içinde verilmeli.';
    };
  }
  D('d-asker-erteleme', 'Askerlik Erteleme Dilekçesi', 'Askerliğin 7179 sayılı Kanun 20. madde gereğince ertelenmesi için kurum teklifi talebi.', [
    { k: 'aday', l: 'Aday öğretmen misin?', soru: 'Aday öğretmen misin?', tip: 'secim', se: ['Hayır', 'Evet'], v: 'Hayır' },
    { k: 'bitis', l: 'Erteleme istenen tarih', tip: 'tarih', v: '' }
  ], function (v, p) { return kimlik(p) + (v.aday === 'Evet' ? 'Adaylık sürem devam etmektedir. ' : '') + 'Askerliğimin, 7179 sayılı Askeralma Kanunu’nun 20. maddesi ve Askeralma Yönetmeliği’nin ilgili hükümleri gereğince ' + tarih(v.bitis) + ' tarihine kadar ertelenmesi için gerekli teklifin yapılmasını istiyorum.'; },
  ao({ alt: AS1, ekler: 'Erteleme formu (Ek-A)\nAday öğretmensem Ek-4 formu\nAskerlik durum belgesi\nÖğrenim belgesi\nKimlik fotokopisi\nMEBBİS hizmet belgesi', soz: ['askerlik erteleme', 'askerlik tecil', 'askerliğimi ertele', 'tecil'] }));
  D('d-asker-izin', 'Askerlik Nedeniyle Aylıksız İzin Dilekçesi (Kadrolu)', 'Muvazzaf askerlik süresince 657 sayılı Kanun 108. madde gereğince aylıksız izin.', [
    { k: 'sevk', l: 'Sevk tarihi', tip: 'tarih', v: '' },
    { k: 'baslangic', l: 'İzin başlangıcı', tip: 'tarih', v: '' }
  ], function (v, p) { return kimlik(p) + tarih(v.sevk) + ' tarihinde muvazzaf askerlik hizmetimi yapmak üzere sevk edileceğim. 657 sayılı Devlet Memurları Kanunu’nun 108. maddesi gereğince, görev yerim saklı kalmak üzere ' + tarih(v.baslangic) + ' tarihinden itibaren askerlik sürem boyunca aylıksız izinli sayılmak istiyorum.'; },
  ao({ alt: AS1, ekler: 'Askerlik sevk belgesi', soz: ['askere gidiyorum', 'askerlik izni', 'askere gideceğim', 'askerlik aylıksız'] }));
  D('d-asker-bedelli', 'Bedelli Askerlik Nedeniyle Aylıksız İzin Dilekçesi (Kadrolu)', 'Bedelli askerlikte temel askerlik eğitimi süresince aylıksız izin. Bu sürede maaş ödenmez.', [
    { k: 'katilis', l: 'Birliğe katılış tarihi', tip: 'tarih', v: '' },
    { k: 'birlik', l: 'Birlik', tip: 'yazi', v: '' },
    { k: 'baslangic', l: 'İzin başlangıcı', tip: 'tarih', v: '' }
  ], function (v, p) { return kimlik(p) + 'Bedelli askerlik kapsamında temel askerlik eğitimimi yapmak üzere ' + tarih(v.katilis) + ' tarihinde ' + bos(v.birlik) + ' birliğine katılacağım. 657 sayılı Devlet Memurları Kanunu’nun 108. maddesi gereğince, görev yerim saklı kalmak üzere ' + tarih(v.baslangic) + ' tarihinden itibaren temel askerlik eğitimim süresince aylıksız izinli sayılmak istiyorum.'; },
  ao({ alt: AS1, ekler: 'Askerlik sevk belgesi', soz: ['bedelli', 'bedelli askerlik'] }));
  D('d-asker-sozlesmeli', 'Askerlik Nedeniyle Görevden Ayrılma Dilekçesi (Sözleşmeli)', 'Sözleşmeli öğretmenin askerlik nedeniyle ayrılışı ve pozisyonunun saklı tutulması.', [
    { k: 'sevk', l: 'Sevk tarihi', tip: 'tarih', v: '' },
    { k: 'ayrilis', l: 'Ayrılış tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return sozlesmeliKimlik(p) + tarih(v.sevk) + ' tarihinde askerlik hizmetimi yapmak üzere sevk edileceğim. ' + tarih(v.ayrilis) + ' tarihi itibarıyla görevimden ayrılışımın yapılmasını, Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar’ın Ek 1. maddesi gereğince pozisyonumun saklı tutulmasını istiyorum.'; },
  ao({ alt: AS1, ekler: 'Askerlik sevk belgesi', soz: ['sözleşmeli askerlik', 'sözleşmeli askere'] }));
  D('d-asker-atama', 'Askerdeyken Atananların Bildirim Dilekçesi', 'Askerdeyken öğretmenliğe atananların il millî eğitim müdürlüğüne bildirimi.', [
    { k: 'il', l: 'Atandığın il', tip: 'yazi', v: function (p) { return p.il || ''; } },
    { k: 'atama', l: 'Atama tarihi', tip: 'tarih', v: '' },
    { k: 'birlik', l: 'Askerlik yaptığın birlik', tip: 'yazi', v: '' },
    { k: 'terhis', l: 'Muhtemel terhis tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return tarih(v.atama) + ' tarihinde ilinize ' + brOg(p) + ' olarak atandım. Hâlen ' + bos(v.birlik) + ' birliğinde askerlik hizmetimi yapmaktayım. Muhtemel terhis tarihim ' + tarih(v.terhis) + '’dir. Göreve başlama işlemlerimin terhisimden sonra yapılmasını istiyorum.'; },
  ao({ alt: AS1, il: true, ekler: 'Askerde olduğumu ve muhtemel terhis tarihimi gösteren belge', soz: ['askerdeyken atandım'] }));
  D('d-asker-silahalti', 'Silahaltına Alınanların İzin Dilekçesi', 'Eğitim, tatbikat veya seferberlik için silahaltına alınan yedek personelin izinli sayılması.', [
    { k: 'cagri', l: 'Silahaltına çağrı tarihi', tip: 'tarih', v: '' },
    { k: 'amac', l: 'Çağrı amacı', soru: 'Silahaltına hangi amaçla çağrıldın?', tip: 'secim', se: ['eğitim', 'tatbikat', 'seferberlik'], v: 'eğitim' }
  ], function (v, p) { return kimlik(p) + 'Muvazzaf askerliğimi tamamladım. Yedek personel olarak ' + tarih(v.cagri) + ' tarihinde ' + bos(v.amac) + ' amacıyla silahaltına çağrıldım. 657 sayılı Devlet Memurları Kanunu’nun 81. maddesi ve 7179 sayılı Askeralma Kanunu’nun 53. maddesi gereğince silahaltında bulunduğum sürece izinli sayılmak istiyorum.'; },
  ao({ alt: AS1, ekler: 'Çağrı veya sevk belgesi', soz: ['silahaltı', 'yedek askerlik', 'tatbikat'] }));
  D('d-asker-donus', 'Askerlik Dönüşü Göreve Başlama Dilekçesi (Kadrolu)', 'Terhisten sonra 30 gün içinde verilir. Bedelli askerlik dönüşünde de kullanılır.', [
    { k: 'izin', l: 'İzne ayrılış tarihi', tip: 'tarih', v: '' },
    { k: 'terhis', l: 'Terhis tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return 'Okulunuzda ' + brOg(p) + ' olarak görev yapmakta iken ' + tarih(v.izin) + ' tarihinde muvazzaf askerlik nedeniyle aylıksız izne ayrıldım. ' + tarih(v.terhis) + ' tarihinde terhis oldum. 657 sayılı Devlet Memurları Kanunu’nun 83. maddesi gereğince görevime başlatılmak istiyorum.'; },
  ao({ alt: AS2, ekler: 'Terhis belgesi', uyari: terhisUyari(30), soz: ['askerden döndüm', 'terhis oldum', 'askerlik dönüşü'] }));
  D('d-asker-donus-sozlesmeli', 'Askerlik Dönüşü Yeniden Göreve Başlama Dilekçesi (Sözleşmeli)', 'Terhisten sonra en geç 30 gün içinde yazılı olarak verilir.', [
    { k: 'ayrilis', l: 'Görevden ayrılış tarihi', tip: 'tarih', v: '' },
    { k: 'terhis', l: 'Terhis tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return 'Okulunuzda sözleşmeli ' + brOg(p) + ' olarak görev yapmakta iken ' + tarih(v.ayrilis) + ' tarihinde askerlik nedeniyle görevimden ayrıldım. ' + tarih(v.terhis) + ' tarihinde terhis oldum. Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar’ın Ek 1. maddesi gereğince saklı tutulan pozisyonumda yeniden göreve başlatılmak istiyorum.'; },
  ao({ alt: AS2, ekler: 'Terhis belgesi', uyari: terhisUyari(30), soz: ['sözleşmeli askerden döndüm'] }));
  D('d-asker-atama-donus', 'Askerdeyken Atananların Göreve Başlama Dilekçesi', 'Terhisten sonraki bir ay içinde il millî eğitim müdürlüğüne verilir.', [
    { k: 'il', l: 'Atandığın il', tip: 'yazi', v: function (p) { return p.il || ''; } },
    { k: 'atama', l: 'Atama tarihi', tip: 'tarih', v: '' },
    { k: 'terhis', l: 'Terhis tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return tarih(v.atama) + ' tarihinde ilinize ' + brOg(p) + ' olarak atandım. Askerlik hizmetimi tamamlayarak ' + tarih(v.terhis) + ' tarihinde terhis oldum. Göreve başlatılmak istiyorum.'; },
  ao({ alt: AS2, il: true, ekler: 'Terhis belgesi\nAtama duyurusunda istenen diğer belgeler', uyari: terhisUyari(0, true) }));
  D('d-asker-silahalti-donus', 'Silahaltından Dönüş Dilekçesi', 'Eğitim, tatbikat veya seferberlik dönüşünde bekletmeden verilir (30 günlük süre yok).', [
    { k: 'cagri', l: 'Silahaltına alınma tarihi', tip: 'tarih', v: '' },
    { k: 'amac', l: 'Amaç', soru: 'Silahaltına hangi amaçla alındın?', tip: 'secim', se: ['eğitim', 'tatbikat', 'seferberlik'], v: 'eğitim' },
    { k: 'terhis', l: 'Terhis tarihi', tip: 'tarih', v: '' }
  ], function (v, p) { return kimlik(p) + tarih(v.cagri) + ' tarihinde ' + bos(v.amac) + ' amacıyla silahaltına alındım, ' + tarih(v.terhis) + ' tarihinde terhis edildim. 657 sayılı Devlet Memurları Kanunu’nun 82. maddesi gereğince görevime başlatılmak istiyorum.'; },
  ao({ alt: AS2, ekler: 'Terhis belgesi' }));
  D('d-asker-intibak', 'Askerlik Süresinin Derece ve Kademede Değerlendirilmesi Dilekçesi', 'Askerlikte geçen sürenin 657 sayılı Kanun 83 veya 84. madde gereğince derece ve kademe ilerlemesinde sayılması. Borçlanma gerekmez.', [
    { k: 'baslangic', l: 'Askerlik başlangıcı', tip: 'tarih', v: '' },
    { k: 'bitis', l: 'Askerlik bitişi', tip: 'tarih', v: '' },
    { k: 'ne', l: 'Askere ne zaman gittin?', soru: 'Askere ne zaman gittin?', tip: 'secim', se: ['Memurken (madde 83)', 'Memur olmadan önce (madde 84)'], v: 'Memur olmadan önce (madde 84)' }
  ], function (v, p) { return kimlik(p) + tarih(v.baslangic) + ' ile ' + tarih(v.bitis) + ' tarihleri arasında askerlik hizmetimi yaptım. Askerlikte geçen süremin 657 sayılı Devlet Memurları Kanunu’nun ' + (/83/.test(v.ne || '') ? '83' : '84') + '. maddesi gereğince derece ve kademe ilerlememde değerlendirilmesini istiyorum.'; },
  ao({ alt: AS3, ekler: 'Askerlik durum belgesi ya da terhis belgesi (sevk, kıtaya katılış ve terhis tarihleriyle)\nMEBBİS hizmet belgesi', soz: ['askerlik intibak', 'askerlik derece kademe', 'askerlik süresi'] }));
  D('d-asker-borclanma', 'Askerlik Borçlanması Dilekçesi', 'Askerlik süresinin borçlanılması için başvurunun SGK’ya iletilmesi. e-Devlet’ten de yapılabilir.', [
    { k: 'baslangic', l: 'Askerlik başlangıcı', tip: 'tarih', v: '' },
    { k: 'bitis', l: 'Askerlik bitişi', tip: 'tarih', v: '' },
    { k: 'sekil', l: 'Askerlik şekli', soru: 'Askerliği nasıl yaptın?', tip: 'secim', se: ['er', 'kısa dönem er', 'yedek subay', 'yedek astsubay'], v: 'er' }
  ], function (v, p) { return kimlik(p) + tarih(v.baslangic) + ' ile ' + tarih(v.bitis) + ' tarihleri arasında ' + bos(v.sekil) + ' olarak yaptığım askerlik hizmetimi borçlanmak istiyorum. Borçlanma başvurumun Sosyal Güvenlik Kurumuna iletilmesini istiyorum.'; },
  ao({ alt: AS3, ekler: 'Askerlik durum belgesi veya terhis belgesi', soz: ['askerlik borçlanması', 'askerlik borçlanma'] }));

  D('d-serbest', 'Serbest Dilekçe', 'Konusunu kendin yazdığın genel dilekçe.', [
    { k: 'govde', l: 'Dilekçe metni', tip: 'metin', v: '' }
  ], function (v, p) { return kimlik(p) + bos(v.govde); });

  // Satır satır yazılan sınıflar dilekçe cümlesinde virgülle ayrılır ("5A 25 kişi" → 5A)
  function sinifYazi(x) { return String(x || '').split(/[\n,;]+/).map(function (l) { return l.replace(/\s*[-–:]?\s*\d+\s*(kişi|öğrenci)\b.*$/i, '').trim(); }).filter(Boolean).join(', '); }
  S.forEach(sinifOnce);
  window.Sablonlar = {
    liste: S,
    bul: function (id) { for (var i = 0; i < S.length; i++) if (S[i].id === id) return S[i]; return null; },
    kategoriler: ['Toplantılar', 'Görüşme Formları', 'Sınıf Rehberliği', 'Kulüp Evrakları', 'Dilekçeler'],
    ekle: function (x) { sinifOnce(x); S.push(x); },
    yardimci: { ustSinifVar: ustSinifVar, IKINCI_DONEM: IKINCI_DONEM, zumreListesi: zumreListesi, sablonUygun: sablonUygun, kademeTur: kademeTur, meslekiGun: meslekiGun, sinifDuzelt: sinifDuzelt, sinifNorm: sinifNorm, kayitliSiniflar: kayitliSiniflar, kayitliSinif: kayitliSinif, ogrenciSatirlari: ogrenciSatirlari, tarih: tarih, bugun: bugun, kapaliGun: kapaliGun, okulGunu: okulGunu, donemIciTarih: donemIciTarih, ayRaporTarihi: ayRaporTarihi, ayBasiTarihi: ayBasiTarihi, yilSonuTarihi: yilSonuTarihi, satirlar: satirlar, siniflar: siniflar, KULUPLER: KULUPLER, bos: bos, U: U, ustBaslik: ustBaslik, onay: onay, maddeBloklari: maddeBloklari, gundemListesi: gundemListesi, kisiler: kisiler, kademeLise: kademeLise, kademeKucuk: kademeKucuk, sinifUnvan: sinifUnvan }
  };
})();
