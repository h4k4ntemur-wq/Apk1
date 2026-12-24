// Test robotunun öğretmenleri. Ad hep Ali Salih; okul, branş, sınıf, kulüp ve durum değişir.
// tarih: robotun uygulamayı açtığı gün (evrakların zamanına göre davranış da test edilsin diye farklı).
// ihtiyac.js bu bilgilerden her öğretmenin evrak listesini çıkarır.
const OKUL = (okul, ilce, mudur, mudurYrd) => ({ okul, il: 'Ankara', ilce, mudur, mudurYrd });
const ORTAK = { ad: 'Ali Salih', unvan: 'Öğretmeni', telefon: '0500 000 00 00', adres: 'Deneme Mah. Test Sok. No: 1 Ankara' };

module.exports = [
  { id: 'turkce-ortaokul', baslik: 'Türkçe öğretmeni, ortaokul (müfettiş geliyor)', tarih: '2026-12-15T10:00:00', kademe: 'Ortaokul', brans: 'Türkçe', dersler: [],
    ...OKUL('Şehit Ömer Halisdemir Ortaokulu', 'Keçiören', 'Hasan Yıldız', 'Zeynep Arslan'),
    siniflar: '5/A, 5/B, 6/A, 6/B, 7/A, 7/B, 8/A, 8/B', rehber: '7/A', kulup: 'SİBERAY Kulübü',
    gunler: [['öğretmenler günü programı', '24 Kasım Öğretmenler Günü'], ['12 mart istiklal marşı', 'İstiklâl Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü']], mufettis: true, bep: '6/A', dyk: '8. sınıf',
    zumre: 'Ali Salih - Türkçe Öğretmeni\nAyşe Demir - Türkçe Öğretmeni\nMurat Kaya - Türkçe Öğretmeni' },
  { id: 'matematik-ortaokul', baslik: 'Matematik öğretmeni, ortaokul (sene başı, rehber sınıfı yok)', tarih: '2026-09-08T10:00:00', kademe: 'Ortaokul', brans: 'Matematik', dersler: ['Matematik ve Bilim Uygulamaları'],
    ...OKUL('Cumhuriyet Ortaokulu', 'Çankaya', 'Selma Aydın', 'Kemal Öz'), siniflar: '7/A, 7/B, 8/A', rehber: '', kulup: 'Bilim, Fen ve Teknoloji Kulübü', dyk: '8. sınıf', gunler: [['tutum yatırım haftası', 'Tutum, Yatırım ve Türk Malları Haftası']],
    zumre: 'Ali Salih - Matematik Öğretmeni\nElif Şen - Matematik Öğretmeni' },
  { id: 'fen-ortaokul', baslik: 'Fen Bilimleri öğretmeni, iki okulda (görevlendirme)', tarih: '2026-10-20T10:00:00', kademe: 'Ortaokul', brans: 'Fen Bilimleri', dersler: [],
    ...OKUL('Mimar Sinan Ortaokulu', 'Mamak', 'Fatma Koç', 'Orhan Tekin'), okul2: OKUL('Gazi Ortaokulu', 'Altındağ', 'Yusuf Er', ''),
    siniflar: '5/A, 6/A, 7/A, 8/A', rehber: '6/A', kulup: 'Çevre Koruma Kulübü', gunler: [['afet günü', 'Afet Eğitimi Hazırlık Günü']], gezi: true, tubitak: true, zumre: '' },
  { id: 'sosyal-ortaokul', baslik: 'Sosyal Bilgiler öğretmeni (8. sınıfta İnkılap Tarihi)', tarih: '2026-10-27T10:00:00', kademe: 'Ortaokul', brans: 'Sosyal Bilgiler', dersler: ['T.C. İnkılap Tarihi ve Atatürkçülük'],
    ...OKUL('Atatürk Ortaokulu', 'Etimesgut', 'Hülya Can', 'Serkan Taş'), siniflar: '5/A, 6/A, 7/A, 8/A', rehber: '8/A', kulup: 'Gezi, Tanıtma ve Turizm Kulübü', gunler: [['cumhuriyet bayramı', '29 Ekim Cumhuriyet Bayramı'], ['10 kasım', 'Atatürk Haftası (10 Kasım Atatürk’ü Anma)']], zumre: '' },
  { id: 'ingilizce-ilk-orta', baslik: 'İngilizce öğretmeni, ilkokul kadrolu, ortaokula da giriyor', tarih: '2026-11-03T10:00:00', kademe: 'İlkokul', brans: 'İngilizce', dersler: [],
    ...OKUL('Yunus Emre İlkokulu', 'Sincan', 'Nuri Bal', ''), okul2: OKUL('Yunus Emre Ortaokulu', 'Sincan', 'Sevgi Uz', ''), siniflar: '2/A, 3/A, 4/A, 5/A, 6/A', rehber: '', kulup: 'Müzik Kulübü', gunler: [['çocuk hakları günü', 'Dünya Çocuk Hakları Günü']], zumre: '' },
  { id: 'din-ortaokul', baslik: 'Din Kültürü öğretmeni, ortaokul', tarih: '2027-02-09T10:00:00', kademe: 'Ortaokul', brans: 'Din Kültürü ve Ahlak Bilgisi', dersler: ['Peygamberimizin Hayatı', 'Kur’an-ı Kerim'],
    ...OKUL('Hacı Bayram Ortaokulu', 'Pursaklar', 'İsmail Çetin', 'Derya Kurt'), siniflar: '5/A, 6/A, 7/A, 8/A', rehber: '5/A', kulup: 'Değerler Eğitimi Kulübü', degerKurul: true, gunler: [['çanakkale zaferi', '18 Mart Şehitler Günü ve Çanakkale Zaferi']], zumre: '' },
  { id: 'beden-ortaokul', baslik: 'Beden Eğitimi öğretmeni, egzersiz veriyor', tarih: '2026-10-06T10:00:00', kademe: 'Ortaokul', brans: 'Beden Eğitimi ve Spor', dersler: [],
    ...OKUL('Fatih Ortaokulu', 'Polatlı', 'Cemil Avcı', ''), siniflar: '5/A, 6/A, 7/A, 8/A', rehber: '7/A', kulup: 'Spor Kulübü', egzersiz: true, gunler: [['19 mayıs', '19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramı']], zumre: '' },
  { id: 'sinif-1', baslik: 'Sınıf öğretmeni, 1. sınıf (okuma yazma)', tarih: '2026-09-15T10:00:00', kademe: 'İlkokul', brans: 'Sınıf', dersler: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun', 'Serbest Etkinlikler'],
    ...OKUL('Mevlana İlkokulu', 'Yenimahalle', 'Gülay Doğan', 'Tamer Sarı'), siniflar: '1/A', rehber: '1/A', kulup: '', gunler: [['ilköğretim haftası', 'İlköğretim Haftası']], okumaBayrami: true, zumre: 'Ali Salih - Sınıf Öğretmeni\nMerve Ak - Sınıf Öğretmeni' },
  { id: 'sinif-2', baslik: 'Sınıf öğretmeni, 2. sınıf', tarih: '2027-02-09T10:00:00', kademe: 'İlkokul', brans: 'Sınıf', dersler: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun', 'Serbest Etkinlikler'],
    ...OKUL('Mevlana İlkokulu', 'Yenimahalle', 'Gülay Doğan', 'Tamer Sarı'), siniflar: '2/B', rehber: '2/B', kulup: '', gunler: [['yerli malı haftası', 'Tutum, Yatırım ve Türk Malları Haftası']], zumre: '' },
  { id: 'sinif-3', baslik: 'Sınıf öğretmeni, 3. sınıf (İYEP ve kaynaştırma öğrencisi var)', tarih: '2026-11-04T10:00:00', kademe: 'İlkokul', brans: 'Sınıf', dersler: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun', 'Serbest Etkinlikler'],
    ...OKUL('Kazım Karabekir İlkokulu', 'Mamak', 'Veli Polat', 'Aslı Gök'), siniflar: '3/A', rehber: '3/A', kulup: 'Kütüphanecilik Kulübü', iyep: true, bep: '3/A', gunler: [['atatürk haftası', 'Atatürk Haftası (10 Kasım Atatürk’ü Anma)']], zumre: '' },
  { id: 'sinif-4', baslik: 'Sınıf öğretmeni, 4. sınıf (sene sonu)', tarih: '2027-06-14T10:00:00', kademe: 'İlkokul', brans: 'Sınıf', dersler: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İnsan Hakları, Vatandaşlık ve Demokrasi', 'Trafik Güvenliği', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Oyun'],
    ...OKUL('Kazım Karabekir İlkokulu', 'Mamak', 'Veli Polat', 'Aslı Gök'), siniflar: '4/A', rehber: '4/A', kulup: 'Çevre Koruma Kulübü', gunler: [['23 nisan', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı']], zumre: '' },
  { id: 'okul-oncesi', baslik: 'Okul öncesi öğretmeni', tarih: '2026-10-13T10:00:00', kademe: 'Okul Öncesi', brans: 'Okul Öncesi', dersler: [],
    ...OKUL('Papatya Anaokulu', 'Çankaya', 'Nermin Işık', ''), siniflar: '5 Yaş A', rehber: '5 Yaş A', kulup: '', gunler: [['29 ekim', '29 Ekim Cumhuriyet Bayramı']], zumre: '' },
  { id: 'edebiyat-lise', baslik: 'Türk Dili ve Edebiyatı öğretmeni, lise (Kasım)', tarih: '2026-11-24T10:00:00', kademe: 'Lise', brans: 'Türk Dili ve Edebiyatı', dersler: ['Seçmeli Türk Dili ve Edebiyatı'],
    ...OKUL('Ankara Anadolu Lisesi', 'Çankaya', 'Bülent Ateş', 'Pınar Yurt'), siniflar: '9/A, 10/A, 11/B, 12/C', rehber: '11/B', kulup: 'Kültür ve Edebiyat Kulübü', dyk: '12. sınıf', gunler: [['istiklal marşının kabulü', 'İstiklâl Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü']], zumre: '' },
  { id: 'matematik-lise', baslik: 'Matematik öğretmeni, lise (proje ve sınav ağırlıklı)', tarih: '2027-04-13T10:00:00', kademe: 'Lise', brans: 'Matematik', dersler: ['Seçmeli Matematik'],
    ...OKUL('Fen Lisesi', 'Etimesgut', 'Levent Uçar', 'Sibel Mert'), siniflar: '9/A, 10/A, 11/A, 12/A', rehber: '9/A', kulup: 'Satranç Kulübü', tubitak: true, dyk: '12. sınıf', gunler: [['bilim haftası', 'Bilim ve Teknoloji Haftası']], zumre: '' },
  { id: 'imam-hatip-ortaokulu', baslik: 'Arapça öğretmeni, imam hatip ortaokulu', tarih: '2026-10-13T10:00:00', kademe: 'İmam Hatip', brans: 'Arapça', dersler: ['Kur’an-ı Kerim'], iho: true,
    ...OKUL('Akşemsettin İmam Hatip Ortaokulu', 'Keçiören', 'Mahmut Tok', ''), siniflar: '5/A, 6/A, 7/A, 8/A', rehber: '6/A', kulup: 'Kültür ve Edebiyat Kulübü', gunler: [['mevlid-i nebi haftası', null]], zumre: '' },
  { id: 'meslek-lisesi', baslik: 'Bilişim Teknolojileri alan öğretmeni, meslek lisesi (koordinatörlük)', tarih: '2026-10-13T10:00:00', kademe: 'Meslek Lisesi', brans: 'Bilişim Teknolojileri', dersler: [],
    ...OKUL('Ostim Mesleki ve Teknik Anadolu Lisesi', 'Yenimahalle', 'Rıza Kılıç', 'Esra Güneş'), siniflar: '9/A, 10/B, 11/B, 12/B', rehber: '10/B', kulup: 'Bilişim ve İnternet Kulübü', koordinator: true, gunler: [['bilişim haftası', null]], zumre: '' },
  { id: 'pdr', baslik: 'Rehber öğretmen / psikolojik danışman, ortaokul', tarih: '2026-10-13T10:00:00', kademe: 'Ortaokul', brans: 'Rehberlik ve Psikolojik Danışma', dersler: [], pdr: true,
    ...OKUL('Barbaros Ortaokulu', 'Gölbaşı', 'Tuncay Ekin', 'Meral Su'), siniflar: '', rehber: '', kulup: '', gunler: [], zumre: '' },
  { id: 'ozel-egitim', baslik: 'Özel eğitim öğretmeni, özel eğitim sınıfı', tarih: '2026-10-13T10:00:00', kademe: 'Özel Eğitim', brans: 'Özel Eğitim', dersler: ['Türkçe', 'Matematik'], ozel: true,
    ...OKUL('Umut Özel Eğitim Uygulama Okulu', 'Altındağ', 'Canan Oral', ''), siniflar: '5/Ö', rehber: '5/Ö', kulup: '', bep: '5/Ö', gunler: [['engelliler günü', 'Dünya Engelliler Günü']], zumre: '' }
].map(p => ({ ...ORTAK, ...p }));
