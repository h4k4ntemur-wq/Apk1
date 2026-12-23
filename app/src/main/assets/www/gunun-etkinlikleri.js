/* Günün Etkinlikleri ekranı (#/etkinlik): ilkokul 1-4. sınıflarda, seçilen günün günlük planındaki konu ve
   öğrenme çıktısına göre seçilen derse uygun sınıf içi etkinlik önerir. İnternetsiz çalışır; etkinlik kalıpları aşağıdadır. */
(function () {
  'use strict';
  var Y = Sablonlar.yardimci, bos = Y.bos, tarih = Y.tarih, bugun = Y.bugun, satirlar = Y.satirlar;

  // İlkokul zorunlu dersleri (haftalık ders çizelgesi)
  var ZORUNLU = {
    1: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun'],
    2: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'İngilizce', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun'],
    3: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'İngilizce', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun'],
    4: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İnsan Hakları, Vatandaşlık ve Demokrasi', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'Trafik Güvenliği', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun']
  };
  var GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];

  // Etkinlik kalıpları: a: ad, s: süre (dk), m: malzeme, y: yapılış adımları, k: konuyla eşleşen anahtar kelimeler
  // Adımlarda {konu} ve {cikti} o günün planından gelen bilgiyle değiştirilir.
  var K = {
    'Türkçe': [
      { a: 'Resimli tahmin ve okuma', s: 15, m: 'Metnin görseli, tahta', k: /okuma|metin|anlam|tahmin|görsel/i, y: ['Metnin görselini göster, öğrencilerden metnin ne anlatacağını tahmin etmelerini iste.', 'Tahminleri tahtaya yaz.', 'Metni önce sen, sonra öğrenciler sesli okusun.', 'Tahminleri metinle karşılaştırarak konuşun.'] },
      { a: 'Kelime avı', s: 10, m: 'Kelime kartları, yapışkan not', k: /kelime|söz|anlam|sözcük|yazım/i, y: ['{konu} ile ilgili metinden 6-8 kelime seç ve kartlara yaz.', 'Kartları sınıfa sakla.', 'Öğrenciler kartları bulup kelimeyi cümle içinde kullansın.', 'Doğru kullanılan kelimeler "kelime duvarı"na asılsın.'] },
      { a: 'Hikâye zinciri', s: 15, m: 'Top ya da konuşma nesnesi', k: /konuşma|anlat|hikâye|sözlü|olay/i, y: ['Hikâyenin ilk cümlesini sen söyle.', 'Topu alan öğrenci hikâyeye bir cümle eklesin.', 'Hikâyede {konu} ile ilgili kelimelerin geçmesini teşvik et.', 'Sonunda hikâyeyi birlikte özetleyin.'] },
      { a: 'Sesli harf/hece oyunu', s: 10, m: 'Hece kartları', k: /ses|hece|harf|ilk okuma|okuma yazma/i, y: ['Hece kartlarını karıştırıp masalara dağıt.', 'Gruplar hecelerden anlamlı kelimeler oluştursun.', 'Oluşan kelimeleri sesli okusunlar.', 'En çok kelime oluşturan grup alkışlansın.'] },
      { a: 'Mini yazma atölyesi', s: 20, m: 'Defter, renkli kalem', k: /yazma|yaz|cümle|paragraf|metin oluştur/i, y: ['{konu} hakkında öğrencilere bir yönlendirici soru sor.', 'Her öğrenci 3-5 cümlelik kısa bir metin yazsın.', 'Eşler birbirinin metnini okuyup bir güzel yönünü söylesin.', 'Gönüllüler metnini sınıfa okusun.'] },
      { a: 'Dinle ve çiz', s: 15, m: 'Kâğıt, boya kalemi', k: /dinle|izle|dikkat/i, y: ['Kısa bir metni/dinleme metnini oku.', 'Öğrenciler dinlediklerinin en önemli sahnesini çizsin.', 'Resimlerini anlatarak metnin ana fikrini bulsunlar.'] }
    ],
    'Matematik': [
      { a: 'Somut materyalle modelleme', s: 20, m: 'Sayma pulları, onluk taban blokları ya da fasulye', k: /sayı|topla|çıkar|onluk|basamak|modelle|çarp|böl/i, y: ['{konu} ile ilgili bir problem durumu anlat.', 'Öğrenciler problemi sayma pullarıyla masada modellesin.', 'Modeli sayı cümlesiyle (işlemle) tahtaya yazsınlar.', 'Farklı çözüm yollarını karşılaştırın.'] },
      { a: 'Sınıf marketi', s: 20, m: 'Oyun parası, etiketli ürün kartları', k: /para|ölç|topla|çıkar|alışveriş|lira/i, y: ['Sınıfta küçük bir market kur, ürünlere fiyat etiketi koy.', 'Öğrenciler alıcı ve satıcı olsun.', 'Alışverişte toplam ve para üstünü hesaplasınlar.', 'Yaptıkları işlemleri defterlerine yazsınlar.'] },
      { a: 'Şekil avı', s: 15, m: 'Çalışma kâğıdı, kalem', k: /geometri|şekil|üçgen|kare|daire|cisim|simetri/i, y: ['Sınıfta ve okul bahçesinde {konu} ile ilgili şekilleri aratın.', 'Bulduklarını tabloya çizip adlandırsınlar.', 'Şekillerin kenar ve köşe sayılarını karşılaştırın.'] },
      { a: 'Sayı doğrusunda zıplama', s: 10, m: 'Yere çizilmiş ya da bantla yapılmış sayı doğrusu', k: /sayı|ritmik|sırala|karşılaştır|ileri|geri/i, y: ['Yere bir sayı doğrusu oluştur.', 'Öğrenci verilen sayıdan başlayarak ileri-geri zıplasın.', 'Sınıf, zıplamayı işlem olarak söylesin (ör. 12 + 3 = 15).'] },
      { a: 'Veri toplama: sınıf anketi', s: 20, m: 'Kareli kâğıt, renkli kalem', k: /veri|grafik|tablo|çetele|sıklık/i, y: ['Öğrencilerle bir anket sorusu belirleyin (ör. en sevilen meyve).', 'Cevapları çetele tablosuyla toplayın.', 'Verileri basit bir grafiğe dönüştürün.', 'Grafiği yorumlayan sorular sorun.'] },
      { a: 'Problem kurma kartları', s: 15, m: 'Boş kartlar', k: /problem|çöz|işlem/i, y: ['Her gruba bir işlem kartı ver (ör. 25 - 8).', 'Gruplar bu işleme uygun günlük hayattan bir problem yazsın.', 'Problemleri gruplar arasında değiştirip çözsünler.'] }
    ],
    'Hayat Bilgisi': [
      { a: 'Canlandırma (drama)', s: 15, m: 'Basit kostüm ya da kartlar', k: /aile|okul|arkadaş|kural|davran|sorumluluk|nezaket/i, y: ['{konu} ile ilgili kısa bir günlük yaşam durumu anlat.', 'Gönüllü öğrenciler durumu canlandırsın.', 'Sınıf, doğru davranışı ve nedenini tartışsın.'] },
      { a: 'Gözlem gezisi', s: 20, m: 'Gözlem formu, kalem', k: /çevre|doğa|bitki|hayvan|mevsim|okul|yakın çevre/i, y: ['Okul bahçesine ya da sınıf çevresine çıkın.', 'Öğrenciler {konu} ile ilgili gördüklerini gözlem formuna çizip yazsın.', 'Sınıfa dönünce gözlemleri paylaşın.'] },
      { a: 'Resimli kavram haritası', s: 15, m: 'Büyük kâğıt, dergi resimleri, yapıştırıcı', k: /.*/, y: ['Tahtanın ortasına "{konu}" yaz.', 'Öğrenciler konuyla ilgili bildiklerini resim ya da kelimeyle ekleyerek haritayı büyütsün.', 'Haritayı panoya asın, ders sonunda yeni öğrendiklerinizi ekleyin.'] },
      { a: 'Güvenlik ve sağlık kartları', s: 10, m: 'Doğru-yanlış kartları', k: /sağlık|güvenli|trafik|temizlik|beslen|afet/i, y: ['Kartlarda günlük hayattan davranışlar yazsın.', 'Öğrenciler kartın doğru mu yanlış mı olduğunu söylesin.', 'Yanlış davranışların doğrusunu birlikte bulun.'] }
    ],
    'Fen Bilimleri': [
      { a: 'Basit deney', s: 20, m: 'Deneye uygun basit malzemeler, gözlem kâğıdı', k: /madde|kuvvet|ışık|ses|hareket|deney|elektrik|ısı/i, y: ['{konu} ile ilgili öğrencilere bir merak sorusu sor.', 'Tahminlerini yazdır.', 'Basit deneyi gruplar halinde yapsınlar.', 'Sonucu tahminleriyle karşılaştırıp açıklasınlar.'] },
      { a: 'Gözlem defteri', s: 15, m: 'Gözlem defteri, büyüteç', k: /canlı|bitki|hayvan|gözlem|duyu|vücud|besin/i, y: ['Öğrencilere gözlemleyecekleri nesneyi/canlıyı ver.', 'Büyüteçle gözlemleyip çizsinler ve özelliklerini yazsınlar.', 'Gözlemleri sınıfça karşılaştırın.'] },
      { a: 'Sınıflandırma oyunu', s: 15, m: 'Resim kartları, iki kutu', k: /sınıfla|özellik|madde|canlı|cansız/i, y: ['Resim kartlarını gruplara dağıt.', 'Gruplar kartları {konu} ile ilgili ölçüte göre iki kutuya ayırsın.', 'Ayırma ölçütlerini sınıfa açıklasınlar.'] },
      { a: 'Model yapımı', s: 25, m: 'Oyun hamuru, karton, pipet', k: /yapı|model|dünya|güneş|ay|iskelet|organ/i, y: ['{konu} ile ilgili yapılacak modeli tanıt.', 'Gruplar malzemelerle modeli oluştursun.', 'Modelin bölümlerini adlandırarak sunsunlar.'] }
    ],
    'Sosyal Bilgiler': [
      { a: 'Zaman şeridi', s: 15, m: 'İp, mandal, kartlar', k: /zaman|geçmiş|tarih|kronoloji|değişim|aile/i, y: ['İpi sınıfa ger.', 'Öğrenciler {konu} ile ilgili olayları kartlara yazıp sırayla asar.', 'Şeritteki değişim ve süreklilikleri konuşun.'] },
      { a: 'Harita etkinliği', s: 15, m: 'Okul/yakın çevre krokisi, renkli kalem', k: /harita|yön|konum|çevre|kroki|yer/i, y: ['Okulun ya da mahallenin basit krokisini dağıt.', 'Öğrenciler {konu} ile ilgili yerleri krokide işaretlesin.', 'Yön bulma soruları sorun.'] },
      { a: 'Röportaj', s: 20, m: 'Soru kâğıdı', k: /meslek|aile|kültür|toplum|ekonomi|üretim/i, y: ['Öğrencilerle {konu} hakkında 3-4 soru hazırlayın.', 'Okuldaki bir çalışanla ya da sınıf arkadaşıyla röportaj yapsınlar.', 'Cevapları sınıfa sunsunlar.'] },
      { a: 'Kanıt avcısı', s: 15, m: 'Fotoğraf ve belge örnekleri', k: /.*/, y: ['Gruplara {konu} ile ilgili fotoğraf/belge ver.', 'Belgeden hangi bilgiyi çıkardıklarını yazsınlar.', 'Çıkarımlarını kanıtıyla birlikte açıklasınlar.'] }
    ],
    'İnsan Hakları, Vatandaşlık ve Demokrasi': [
      { a: 'Sınıf meclisi', s: 20, m: 'Oy pusulaları, kutu', k: /demokrasi|seçim|karar|katılım|oy/i, y: ['Sınıfla ilgili bir konu belirleyin.', 'Öğrenciler görüşlerini söylesin, öneriler oylansın.', 'Alınan kararı sınıf panosuna asın.'] },
      { a: 'Hak ve sorumluluk eşleştirme', s: 15, m: 'Eşleştirme kartları', k: /hak|sorumluluk|özgürlük|eşitlik/i, y: ['Kartlarda haklar ve sorumluluklar yazsın.', 'Öğrenciler her hakkı ilgili sorumlulukla eşleştirsin.', 'Eşleştirmeleri gerekçeleriyle açıklasınlar.'] },
      { a: 'Durum çalışması', s: 15, m: 'Kısa olay kartları', k: /.*/, y: ['{konu} ile ilgili kısa bir olay oku.', 'Gruplar olaydaki sorunu ve çözüm yolunu tartışsın.', 'Çözümlerini sınıfa sunsunlar.'] }
    ],
    'Din Kültürü ve Ahlak Bilgisi': [
      { a: 'Hikâyeden değere', s: 15, m: 'Kısa hikâye metni', k: /.*/, y: ['{konu} ile ilgili kısa bir hikâye oku.', 'Hikâyedeki güzel davranışları öğrencilerle bulun.', 'Bu davranışları günlük hayatta nasıl uygulayabileceklerini konuşun.'] },
      { a: 'Güzel davranış ağacı', s: 15, m: 'Ağaç çizimi, yaprak kartları', k: /.*/, y: ['Panoya bir ağaç çiz.', 'Öğrenciler {konu} ile ilgili bir güzel davranışı yaprağa yazıp ağaca yapıştırsın.', 'Ağacı ünite boyunca büyütün.'] }
    ],
    'Trafik Güvenliği': [
      { a: 'Sınıf içi trafik canlandırması', s: 20, m: 'Yaya geçidi şeridi, ışık kartları', k: /.*/, y: ['Sınıfta bantla yaya geçidi ve kaldırım oluştur.', 'Öğrenciler yaya, sürücü ve trafik polisi rollerini alsın.', '{konu} ile ilgili doğru davranışları canlandırsınlar.'] },
      { a: 'Trafik işaretleri hafıza oyunu', s: 15, m: 'Trafik işareti kartları', k: /işaret|levha|ışık/i, y: ['Kartları ters çevirip dağıt.', 'Öğrenciler eşleşen işaretleri bulup anlamını söylesin.', 'En çok eşleştiren grup kazanır.'] }
    ],
    'İngilizce': [
      { a: 'Flashcard game', s: 10, m: 'Resimli kelime kartları', k: /.*/, y: ['{konu} ile ilgili kelime kartlarını tanıt.', 'Kartı hızlıca göster, öğrenciler İngilizcesini söylesin.', '"What\'s missing?" oyunuyla kelimeleri pekiştir.'] },
      { a: 'Şarkı ve hareket (TPR)', s: 10, m: 'Şarkı kaydı, akıllı tahta', k: /.*/, y: ['{konu} ile ilgili kısa bir şarkı dinletin.', 'Öğrenciler sözlere uygun hareket yapsın.', 'Şarkıdaki kelimeleri birlikte tekrar edin.'] },
      { a: 'Mini diyalog', s: 15, m: 'Konuşma balonu kartları', k: /greet|hello|introduc|tanış|selam|ask|question/i, y: ['Örnek kısa diyalogu canlandır.', 'Eşler diyalogu kendi bilgileriyle tekrar etsin.', 'Gönüllü eşler sınıfa sunsun.'] }
    ],
    'Görsel Sanatlar': [
      { a: 'Serbest çalışma: tema resmi', s: 30, m: 'Resim kâğıdı, boya', k: /.*/, y: ['{konu} ile ilgili örnek görselleri inceleyin.', 'Öğrenciler kendi yorumlarıyla bir çalışma yapsın.', 'Çalışmaları sergileyip birbirlerinin eserleri hakkında konuşsunlar.'] },
      { a: 'Kolaj', s: 30, m: 'Eski dergi, makas, yapıştırıcı', k: /kolaj|doku|malzeme|biçim|renk/i, y: ['Dergilerden {konu} ile ilgili renk ve biçimler kestir.', 'Öğrenciler parçaları birleştirerek kolaj oluştursun.', 'Kullandıkları renk ve dokuları anlatsınlar.'] },
      { a: 'Doğadan baskı', s: 25, m: 'Yaprak, suluboya ya da parmak boya', k: /doğa|doku|baskı|desen|çizgi/i, y: ['Toplanan yaprakları boyayıp kâğıda bastırsınlar.', 'Oluşan desenleri inceleyin.', 'Çalışmaya başlık versinler.'] }
    ],
    'Müzik': [
      { a: 'Ritim çalışması', s: 10, m: 'El, kalem ya da basit ritim çalgıları', k: /ritim|vuruş|tempo|hareket/i, y: ['Basit bir ritmi alkışla göster.', 'Öğrenciler ritmi tekrar etsin.', 'Ritmi {konu} ile ilgili şarkıya eşlik ettirin.'] },
      { a: 'Şarkı öğrenme', s: 15, m: 'Şarkı sözleri, kayıt', k: /.*/, y: ['{konu} ile ilgili şarkıyı dinletin.', 'Sözleri bölüm bölüm birlikte söyleyin.', 'Şarkıyı hareketlerle tamamlayın.'] },
      { a: 'Ses avı', s: 10, m: 'Sınıftaki nesneler', k: /ses|dinle|tını|gürlük|incelik/i, y: ['Öğrenciler gözlerini kapatsın, sen farklı nesnelerle ses çıkar.', 'Sesin kaynağını ve özelliğini (ince-kalın, gür-hafif) tahmin etsinler.'] }
    ],
    'Beden Eğitimi ve Oyun': [
      { a: 'Isınma oyunu: heykel', s: 10, m: 'Müzik', k: /.*/, y: ['Müzik çalarken öğrenciler serbestçe hareket etsin.', 'Müzik durunca heykel gibi donsunlar.', 'Donma pozisyonlarını {konu} ile ilgili hareketlerden seçin.'] },
      { a: 'İstasyon çalışması', s: 25, m: 'Huniler, top, ip, minder', k: /koş|atla|denge|hareket|beceri|top/i, y: ['Bahçede 3-4 istasyon kur (ör. denge, atlama, top sürme).', 'Gruplar her istasyonda 4-5 dakika çalışsın.', 'Düdükle istasyon değiştirin, sonunda soğuma yapın.'] },
      { a: 'Takım oyunu', s: 20, m: 'Top, renkli yelek', k: /oyun|takım|iş birliği|kural/i, y: ['Oyunun kurallarını anlat ve gösterin.', 'Takımlar halinde oynayın.', 'Oyun sonunda kurallara uyma ve iş birliğini konuşun.'] }
    ]
  };
  var GENEL = [
    { a: 'Soru-cevap çarkı', s: 10, m: 'Kâğıttan çark ya da kura', k: /.*/, y: ['{konu} ile ilgili 6-8 soru hazırla.', 'Çark/kura ile seçilen öğrenci soruyu cevaplasın.', 'Doğru cevapları tahtaya özet olarak yazın.'] },
    { a: 'Çıkış kartı', s: 5, m: 'Küçük kâğıtlar', k: /.*/, y: ['Ders sonunda her öğrenci bugün öğrendiği bir şeyi ve merak ettiği bir soruyu yazsın.', 'Kartları kapıda topla, sonraki derse başlarken kullan.'] }
  ];

  function sinifNo(s) { var m = String(s || '').match(/\d+/); return m ? Math.min(4, Math.max(1, +m[0])) : 1; }
  function gunNo(t) { return (new Date((t || bugun()) + 'T00:00:00').getDay() + 6) % 7; }
  function yilGunu(t) { var d = new Date((t || bugun()) + 'T00:00:00'); return Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 86400000); }
  function duz(s) { return String(s || '').normalize('NFC').toLocaleLowerCase('tr-TR'); }

  // O günün derslerini ders programından bulur; programda ders adı yoksa sınıfın ana dersleri ve güne göre bir yan ders
  function gununDersleri(v) {
    var g = sinifNo(v.sinif), liste = ZORUNLU[g], gi = gunNo(v.gunu);
    var prog = window.App && App.oku ? App.oku('oe_program', null) : null, bulunan = [];
    if (prog && prog.hucre && gi < 5) {
      for (var s = 0; s < (prog.saat || 10); s++) {
        var h = duz(prog.hucre[gi + '-' + s]); if (!h) continue;
        liste.forEach(function (d) { var dd = duz(d); if ((h.indexOf(dd) >= 0 || dd.indexOf(h) === 0 && h.length >= 4) && bulunan.indexOf(d) < 0) bulunan.push(d); });
      }
    }
    if (bulunan.length) return bulunan;
    var ana = liste.slice(0, g === 4 ? 3 : 3), yan = liste.slice(3);
    return ana.concat(yan.length ? [yan[(gi + yilGunu(v.gunu)) % yan.length]] : []);
  }
  function planSatiri(ders, v) {
    if (!window.App || !App.haftaSatiri) return null;
    return App.haftaSatiri({ ders: ders, sinif: sinifNo(v.sinif) + '. sınıf', gunu: v.gunu });
  }
  // Kaydedilmiş günlük plan varsa (aynı gün, ders) konu ve çıktı oradan alınır
  function kayitliPlan(ders, v) {
    if (!window.App || !App.belgeler) return null;
    var b = App.belgeler().filter(function (b) { return b.sablon === 'gunluk-plan' && b.degerler.gunu === v.gunu && duz(b.degerler.ders) === duz(ders); })[0];
    return b ? b.degerler : null;
  }
  function konuCikti(ders, v) {
    var k = kayitliPlan(ders, v);
    if (k) return { konu: konuSec(k.konu) || konuSec(k.tema), cikti: satirlar(k.cikti)[0] || '', tema: konuSec(k.tema) };
    var r = planSatiri(ders, v);
    if (!r) return { konu: '', cikti: '', tema: '' };
    var c = satirlar(window.App && App.ciktiKisa ? App.ciktiKisa(r.icerik) : r.icerik)[0] || '';
    return { konu: konuSec(r.konu) || konuSec(r.tema), cikti: c, tema: konuSec(r.tema) };
  }
  // Plan satırındaki başlıkları ("3. ÜNİTE:", "Sub-themes:") atlar, BÜYÜK HARFLİ konuyu cümle düzenine çevirir
  function konuSec(metin) {
    var l = satirlar(metin).map(function (s) { return s.replace(/^\s*Sub-themes:\s*/i, '').replace(/^[A-ZÇĞİÖŞÜ]{1,4}\.\d+(\.\d+)*\.?\s*/, '').trim(); })
      .filter(function (s) { return s && !/:\s*$/.test(s) && !/^\d+\.?\s*(ÖĞRENME ALANI|ÜNİTE|TEMA)\b/i.test(s); });
    var k = l[0] || '';
    if (k && k === k.toLocaleUpperCase('tr-TR') && /[A-ZÇĞİÖŞÜ]{3}/.test(k)) k = k.charAt(0) + k.slice(1).toLocaleLowerCase('tr-TR');
    return k;
  }
  function kisalt(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/[\s,;:]+\S*$/, '') + '…' : s; }
  // Önce konuyla eşleşen ders etkinlikleri, sonra dersin diğer etkinlikleri, en son genel etkinlikler gelir.
  // Gün değiştikçe sıra döner; "Başka öner" listede ilerler.
  function sec(ders, metin, adet, gunKaydir, setNo) {
    var own = K[ders] || [], t = metin || '';
    var don = function (l) { var n = l.length; return n ? l.map(function (_, i) { return l[(i + gunKaydir) % n]; }) : l; };
    var esles = own.filter(function (x) { return x.k.source !== '.*' && x.k.test(t); });
    var liste = don(esles).concat(don(own.filter(function (x) { return esles.indexOf(x) < 0; }))).concat(GENEL);
    var bas = ((setNo || 0) * adet) % liste.length, out = [];
    for (var i = 0; i < Math.min(adet, liste.length); i++) out.push(liste[(bas + i) % liste.length]);
    return out;
  }
  // ---------------- Ekran: Defter Doldur gibi, belge üretmeden etkinlikleri doğrudan gösterir ----------------
  var App = window.App = window.App || {};
  App.ekranlar = App.ekranlar || {};
  var E = App.ekranlar;
  var DURUM = null;
  function esc(s) { return App.esc ? App.esc(s) : String(s || ''); }
  function hafta(t, n) {
    var d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() + n);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + (n < 0 ? -1 : 1));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function sinifSecenekleri() {
    var p = (App.profil && App.profil()) || {};
    var l = Y.siniflar(p).filter(function (x) { return /^\s*[1-4]\b/.test(x); });
    [1, 2, 3, 4].forEach(function (g) { if (!l.some(function (x) { return sinifNo(x) === g; })) l.push(g + '. sınıf'); });
    return l;
  }
  function etkinlikMetni(e, ders, kc) {
    var konu = kc.konu || kc.tema || 'bu haftanın konusu';
    var rep = function (s) { return s.replace(/\{konu\}/g, kisalt(konu, 70)).replace(/\{cikti\}/g, kisalt(kc.cikti, 90)); };
    return { ad: e.a, sure: e.s, malzeme: e.m, adim: e.y.map(rep) };
  }
  E.etkinlik = function () {
    App.ust('Günün Etkinlikleri', true);
    var ayar = App.oku('oe_etkinlik', {});
    if (!DURUM) {
      var sl = sinifSecenekleri(), p = (App.profil && App.profil()) || {};
      var sn = sl.indexOf(ayar.sinif) >= 0 ? ayar.sinif : (sl.indexOf(p.rehberSinif) >= 0 ? p.rehberSinif : sl[0]);
      var gun = bugun(), gd = new Date(gun + 'T00:00:00').getDay();
      if (gd === 0 || gd === 6) gun = hafta(gun, 1);
      DURUM = { sinif: sn, gunu: gun, ders: null, set: 0 };
    }
    var v = DURUM, g = sinifNo(v.sinif), liste = ZORUNLU[g];
    var bugunku = gununDersleri({ sinif: v.sinif, gunu: v.gunu });
    if (!v.ders || liste.indexOf(v.ders) < 0) v.ders = bugunku[0] || liste[0];
    var key = App.planAnahtar ? App.planAnahtar(v.ders, g + '. sınıf') : null;
    if (key && window.MEB_PLAN && !window.MEB_PLAN[key] && !v._yukleniyor) {
      v._yukleniyor = true;
      $('#icerik').innerHTML = '<p class="bos">Plan yükleniyor…</p>';
      return App.planYukle(key, function () { v._yukleniyor = false; E.etkinlik(); });
    }
    var kc = konuCikti(v.ders, { sinif: v.sinif, gunu: v.gunu });
    var et = sec(v.ders, kc.konu + ' ' + kc.cikti + ' ' + kc.tema, 3, yilGunu(v.gunu), v.set).map(function (e) { return etkinlikMetni(e, v.ders, kc); });
    var gi = gunNo(v.gunu), diger = liste.filter(function (d) { return bugunku.indexOf(d) < 0; });
    var opt = function (d) { return '<option' + (d === v.ders ? ' selected' : '') + '>' + esc(d) + '</option>'; };
    var konuMetin = (kc.konu ? 'Konu: ' + kc.konu : 'Konu: Bu ders için planda konu bulunamadı.') + (kc.cikti ? '\nÖğrenme çıktısı: ' + kc.cikti : '');
    var kartMetni = function (e) { return e.ad + ' (' + e.sure + ' dk)\nMalzeme: ' + e.malzeme + '\n' + e.adim.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n'); };
    $('#icerik').innerHTML =
      '<div class="yanyana etk-sec"><div class="alan"><label>Sınıf</label><select id="etkSinif">' + sinifSecenekleri().map(function (s) { return '<option' + (s === v.sinif ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="alan"><label>Ders</label><select id="etkDers">' + (bugunku.length && diger.length
        ? '<optgroup label="O günün dersleri">' + bugunku.map(opt).join('') + '</optgroup><optgroup label="Diğer dersler">' + diger.map(opt).join('') + '</optgroup>'
        : liste.map(opt).join('')) + '</select></div></div>' +
      '<div class="gezgin"><button class="kucuk" id="etkOnceki">&#8592; Önceki</button><b>' + tarih(v.gunu) + (gi < 5 ? ' · ' + GUNLER[gi] : '') + '</b><button class="kucuk" id="etkSonraki">Sonraki &#8594;</button></div>' +
      '<div class="defter etk-konu">' + esc(konuMetin) + '</div>' +
      et.map(function (e, i) {
        return '<div class="kart etk-kart"><div class="etk-bas"><b>' + esc(e.ad) + '</b><span>' + e.sure + ' dk</span></div>' +
          '<p class="etk-mal">Malzeme: ' + esc(e.malzeme) + '</p><ol>' + e.adim.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
          '<button class="kucuk" data-kopya="' + i + '">Kopyala</button></div>';
      }).join('') +
      '<div class="yanyana"><button class="ikincil" id="etkBaska">Başka etkinlikler öner</button><button class="birincil" id="etkHepsi">Hepsini kopyala</button></div>' +
      '<p class="ipucu">Konu ve öğrenme çıktısı, o gün için kaydettiğin günlük plandan; yoksa MEB çerçeve planından gelir. Dersler Ders Programım’a göre sıralanır.</p>';
    $('#etkSinif').onchange = function () { v.sinif = this.value; v.ders = null; v.set = 0; ayar.sinif = v.sinif; App.yaz('oe_etkinlik', ayar); E.etkinlik(); };
    $('#etkDers').onchange = function () { v.ders = this.value; v.set = 0; E.etkinlik(); };
    $('#etkOnceki').onclick = function () { v.gunu = hafta(v.gunu, -1); v.ders = null; v.set = 0; E.etkinlik(); };
    $('#etkSonraki').onclick = function () { v.gunu = hafta(v.gunu, 1); v.ders = null; v.set = 0; E.etkinlik(); };
    $('#etkBaska').onclick = function () { v.set++; E.etkinlik(); window.scrollTo(0, 0); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-kopya]'), function (b) { b.onclick = function () { App.kopyala(kartMetni(et[+b.getAttribute('data-kopya')])); }; });
    $('#etkHepsi').onclick = function () { App.kopyala(v.ders + ' - ' + tarih(v.gunu) + '\n' + konuMetin + '\n\n' + et.map(kartMetni).join('\n\n')); };
  };
  function $(s) { return document.querySelector(s); }

  window.GununEtkinlikleri = { gununDersleri: gununDersleri, konuCikti: konuCikti, sec: sec, ZORUNLU: ZORUNLU };
})();
