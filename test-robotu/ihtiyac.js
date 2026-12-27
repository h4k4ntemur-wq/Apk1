// Bir öğretmen yıl içinde hangi evraka ihtiyaç duyar? Profilden çıkarılır.
// soz: öğretmenin asistana yazacağı cümle, s: karşılığı olan şablon ya da sayfa (yoksa null), cev: öğretmenin bildiği cevaplar, neden: dayanağı
const no = x => (String(x).match(/\d+/) || [''])[0];
const uniq = a => a.filter((x, i) => a.indexOf(x) === i);
// Dersin gerçekten okutulduğu düzeyler (öğretmenin girdiği sınıflarla kesiştirilir)
const DERS_DUZEY = { 'T.C. İnkılap Tarihi ve Atatürkçülük': [8, 12], 'Sosyal Bilgiler': [4, 5, 6, 7], 'Seçmeli Türk Dili ve Edebiyatı': [11, 12], 'Seçmeli Matematik': [11, 12], 'Seçmeli Fizik': [11, 12], 'Tarih': [9, 10, 11], 'Çağdaş Türk ve Dünya Tarihi': [12], 'Felsefe': [10, 11], 'Psikoloji': [11, 12], 'Sosyoloji': [11, 12], 'Mantık': [11, 12],
  'Teknoloji ve Tasarım': [7, 8], 'Bilişim Teknolojileri': [5, 6, 9, 10, 11, 12], 'Temel Dinî Bilgiler': [9], 'Hadis': [10], 'Fıkıh': [10], 'Siyer': [10], 'Tefsir': [11], 'Akaid': [11], 'Hitabet ve Mesleki Uygulama': [11] };

// Ortaokulda dersin MEB'deki adı branş adından farklı
const mebAdi = (d, n) => d === 'Bilişim Teknolojileri' && +n < 9 ? 'Bilişim Teknolojileri ve Yazılım' : d === 'Beden Eğitimi ve Spor' && n && +n < 5 ? 'Beden Eğitimi ve Oyun' : d;

// Şube (6/A) ya da düzey (6. sınıf) sorulabilen evraklar: ikisi de doğru cevap
const subeVeyaDuzey = n => new RegExp('(^|[^\\d.])' + n + '(\\. sınıf|\\s*[\\/-]?\\s*[A-ZÇĞİÖŞÜ](?![A-Za-zçğıöşü]))');

module.exports = function ihtiyaclar(p) {
  const L = [], ek = (grup, x) => L.push({ grup, ...x });
  const siniflar = p.siniflar.split(',').map(s => s.trim()).filter(Boolean), duzey = uniq(siniflar.map(no)).filter(Boolean);
  const okulOncesi = p.kademe === 'Okul Öncesi', ilkokul = p.kademe === 'İlkokul', kucuk = okulOncesi || ilkokul;
  const lise = /Lise/.test(p.kademe) || (p.kademe === 'İmam Hatip' && !p.iho), sinifOgr = p.brans === 'Sınıf';
  const dersler = p.pdr || okulOncesi || p.ozel && !p.dersler.length ? [] : uniq((sinifOgr || p.ozel ? [] : [p.brans]).concat(p.dersler));
  const ogr = 'Deniz Yılmaz';

  // 1. Planlar: girdiği her dersin her sınıf düzeyi için ayrı yıllık plan gerekir
  dersler.forEach(d => duzey.filter(n => !((p.dersDuzey || {})[d] || DERS_DUZEY[d]) || ((p.dersDuzey || {})[d] || DERS_DUZEY[d]).includes(+n)).forEach(n =>
    ek('Planlar', { k: 'yillik:' + d + ':' + n, ad: d + ' ' + n + '. sınıf yıllık planı', soz: 'yıllık plan', s: 'yillik-plan', cev: { ders: mebAdi(d, n), sinif: n + '. sınıf' }, neden: 'Her ders ve sınıf düzeyi için ayrı plan', plan: true })));
  if (dersler.length) {
    ek('Planlar', { k: 'gunluk', ad: 'Günlük plan', soz: 'günlük plan', s: 'gunluk-plan', cev: { ders: mebAdi(dersler[0], duzey[0]), sinif: siniflar[0] }, neden: 'Derse planlı girilir, denetimde ilk istenen evraktır', plan: true });
    ek('Planlar', { k: 'defter', ad: 'Ders defteri kazanım metni', soz: 'defteri doldur', s: '#/defter', neden: 'Her derste e-Okul / sınıf defteri' });
    ek('Planlar', { k: 'maarif', ad: 'Aylık Maarif raporu', soz: 'maarif aylık rapor', s: 'aylik-rapor', cev: { ders: mebAdi(dersler[0], duzey[0]), sinif: subeVeyaDuzey(duzey[0]) }, neden: 'Bazı okul ve ilçeler ister', plan: true });
    ek('Planlar', { k: 'otp', ad: 'Okul temelli planlama', soz: 'okul temelli planlama', s: 'okul-temelli', cev: { ders: mebAdi(dersler[0], duzey[0]), sinif: duzey[0] + '. sınıf' }, neden: 'Genelge md. 16' });
  }
  if (okulOncesi) {
    ek('Planlar', { k: 'aylikOkulOncesi', ad: 'Okul öncesi aylık eğitim planı', soz: 'aylık eğitim planı', s: 'oo-aylik-plan', cev: {}, neden: 'Okul öncesinde yıllık plan yerine aylık plan yapılır' });
    ek('Planlar', { k: 'gunlukAkis', ad: 'Okul öncesi günlük eğitim akışı / etkinlik planı', soz: 'günlük eğitim akışı', s: 'oo-gunluk-plan', cev: {}, neden: 'Okul öncesi eğitim programı' });
    ek('Planlar', { k: 'beceri', ad: 'Beceri edinim raporu', soz: 'beceri edinim raporu', s: 'oo-beceri-raporu', cev: { ogrenci: ogr }, neden: 'Genelge md. 20' });
  }
  // 2. Kurullar
  if (!p.pdr) {
    ['Sene başı', '2. dönem başı', 'Sene sonu'].forEach(d => ek('Toplantılar', { k: 'zumre:' + d, ad: 'Zümre tutanağı (' + d + ')', soz: 'zümre tutanağı', s: 'zumre', cev: { donem: d }, neden: 'Eğitim Kurulları ve Zümreleri Yönergesi md. 12' }));
    if (lise) ['Kasım', 'Nisan'].forEach(a => ek('Toplantılar', { k: 'zumre:' + a, ad: a + ' ayı zümre tutanağı (lise)', soz: a + ' ayı zümre tutanağı', s: 'zumre', cev: { donem: new RegExp(a) }, neden: 'Yönerge md. 12: ortaöğretimde Kasım ve Nisan’da da yapılır' }));
  }
  if (!kucuk && !p.pdr && !p.ozel) (lise ? ['Kasım', 'Nisan'] : ['Ekim', 'Şubat', 'Haziran']).forEach(a => ek('Toplantılar', { k: 'sok:' + a, ad: 'ŞÖK tutanağı (' + a + ')', soz: 'şök tutanağı', s: 'sok', cev: { donem: new RegExp(a), sinif: p.rehber || siniflar[0] }, neden: 'Yönerge md. 10' }));
  // 3. Sınıf rehberliği
  if (p.rehber) {
    const c = { sinif: p.rehber };
    ['1. dönem', '2. dönem'].forEach(d => ek('Sınıf rehberliği', { k: 'veli:' + d, ad: 'Veli toplantısı tutanağı (' + d + ')', soz: 'veli toplantısı tutanağı', s: 'veli-toplanti', cev: { ...c, donem: d }, neden: 'Sınıf rehber öğretmenliği' }));
    ek('Sınıf rehberliği', { k: 'veliKatilim', ad: 'Veli toplantısı imza listesi', soz: 'veli imza listesi', s: 'veli-katilim', cev: c, neden: 'Tutanağın eki' });
    ek('Sınıf rehberliği', { k: 'rehPlan', ad: 'Sınıf rehberlik yıllık planı', soz: 'sınıf rehberlik planı', s: 'rehberlik-plan', cev: c, neden: 'Rehberlik dosyası' });
    ek('Sınıf rehberliği', { k: 'risk', ad: 'Sınıf risk haritası', soz: 'risk haritası', s: 'risk-haritasi', cev: c, neden: 'Rehberlik servisine verilir' });
    ek('Sınıf rehberliği', { k: 'ogrBilgi', ad: 'Öğrenci bilgi formu', soz: 'öğrenci bilgi formu', s: 'ogrenci-bilgi', cev: c, neden: 'Rehberlik dosyası' });
    ek('Sınıf rehberliği', { k: 'veliGor', ad: 'Veli görüşme formu', soz: 'veli görüşme formu', s: 'veli-gorusme', cev: { ...c, ogrenci: ogr }, neden: 'Görüşme kaydı' });
    ek('Sınıf rehberliği', { k: 'ogrGor', ad: 'Öğrenci görüşme formu', soz: 'öğrenci görüşme formu', s: 'ogrenci-gorusme', cev: { ...c, ogrenci: ogr }, neden: 'Görüşme kaydı' });
    ek('Sınıf rehberliği', { k: 'ev', ad: 'Ev ziyareti formu', soz: 'ev ziyareti', s: 'ev-ziyareti', cev: { ...c, ogrenci: ogr }, neden: 'Rehberlik çalışması' });
    ek('Sınıf rehberliği', { k: 'oturma', ad: 'Sınıf oturma planı', soz: 'sınıf oturma planı', s: 'oturma-plani', cev: c, neden: 'Sınıfta asılı durması istenir' });
    ek('Sınıf rehberliği', { k: 'degYil', ad: 'Değerler eğitimi yıllık planı', soz: 'değerler eğitimi yıllık plan', s: 'deger-yillik', cev: { ...c, kapsam: 'Sınıf planı' }, neden: 'Okul uygulaması' });
    ek('Sınıf rehberliği', { k: 'degAy', ad: 'Değerler eğitimi aylık raporu', soz: 'değerler aylık rapor', s: 'deger-aylik', cev: c, neden: 'Okul uygulaması' });
    ek('Sınıf rehberliği', { k: 'rehRapor', ad: 'Sınıf rehberlik yıl sonu raporu', soz: 'rehberlik yıl sonu raporu', s: 'rehberlik-rapor', cev: c, neden: 'Haziran’da rehberlik servisine' });
  }
  // 4. Kulüp
  if (p.kulup) {
    const c = { kulup: p.kulup };
    [['kulupListe', 'Kulüp öğrenci listesi', 'kulüp öğrenci listesi', 'kulup-liste'], ['kulupPlan', 'Kulüp yıllık çalışma planı', 'kulüp yıllık planı', 'kulup-plan'], ['kulupTop', 'Kulüp toplantı tutanağı', 'kulüp toplantı tutanağı', 'kulup-toplanti'],
     ['kulupAy', 'Kulüp aylık raporu', 'kulüp aylık rapor', 'kulup-aylik'], ['kulupRapor', 'Kulüp yıl sonu raporu', 'kulüp yıl sonu raporu', 'kulup-rapor']].forEach(x => ek('Kulüp', { k: x[0], ad: x[1] + ' (' + p.kulup + ')', soz: x[2], s: x[3], cev: c, neden: 'Sosyal Etkinlikler Yönetmeliği, danışman öğretmen' }));
    if (!kucuk) ek('Kulüp', { k: 'toplum', ad: 'Toplum hizmeti çizelgesi', soz: 'toplum hizmeti çizelgesi', s: 'toplum-hizmeti', cev: {}, neden: 'Sosyal Etkinlikler Yönetmeliği: öğrenci toplum hizmeti saatleri' });
  }
  // 5. Belirli gün görevleri
  (p.gunler || []).forEach(([soz, gun]) => {
    ek('Belirli günler', { k: 'gun:' + soz, ad: (gun || soz) + ' programı', soz, s: gun ? 'belirli-gun' : 'toren-programi', cev: { gun, tur: 'Kutlama / anma programı' }, neden: 'Okulda verilen görev' });
    if (gun) ek('Belirli günler', { k: 'gunR:' + soz, ad: gun + ' etkinlik raporu', soz: soz + ' raporu', s: 'belirli-gun', cev: { gun, tur: 'Etkinlik raporu (tutanak)' }, neden: 'Görev sonrası rapor' });
  });
  // 6. Ölçme (öğretmen derse giriyorsa)
  if (dersler.length && !okulOncesi) {
    // İlkokulda sınav yapılmaz: asistan sınav evrakı açmamalı, "Bunu bulamadım" demeli. Ortaokul sınıfına da giren ilkokul öğretmeninin sınav evrakına ihtiyacı sürer
    if (ilkokul && duzey.every(n => +n < 5)) {
      ek('Ölçme', { k: 'sinav', ad: 'Yazılı sınav analizi (ilkokulda kapalı)', soz: 'sınav analizi', s: null, kapali: ['p:#/sinav', 's:yazili-sinav'], neden: 'İlkokulda yazılı sınav yapılmaz' });
      ek('Ölçme', { k: 'yazili', ad: 'Yazılı sınav kâğıdı (ilkokulda kapalı)', soz: 'yazılı soruları cevap anahtarı', s: null, kapali: ['p:#/sinav', 's:yazili-sinav'], neden: 'İlkokulda yazılı sınav yapılmaz' });
    } else {
      ek('Ölçme', { k: 'sinav', ad: 'Yazılı sınav analizi', soz: 'sınav analizi', s: '#/sinav', neden: 'Zümre kararı' });
      const sd = ilkokul ? duzey.find(n => +n > 4) : duzey[0]; // ilkokul kadrolu öğretmenin sınavı ortaokul sınıfınadır
      ek('Ölçme', { k: 'yazili', ad: 'Yazılı sınav kâğıdı ve cevap anahtarı', soz: 'yazılı soruları cevap anahtarı', s: 'yazili-sinav', cev: { ders: mebAdi(dersler[0], sd), sinif: subeVeyaDuzey(sd) }, sinavsiz: ilkokul, plan: true, neden: 'Teftişte istenen sınav evrakı' });
    }
    ek('Ölçme', { k: 'olcek', ad: 'Süreç değerlendirme ölçeği', soz: 'dereceli puanlama anahtarı', s: 'surec-olcek', cev: { ders: mebAdi(dersler[0], duzey[0]), sinif: siniflar[0] }, neden: 'Performans ve proje görevleri' });
    ek('Ölçme', { k: 'performans', ad: 'Performans/proje takip çizelgesi', soz: 'performans notu', s: '#/gorev', neden: 'Konu, teslim tarihi ve not girişi' });
    ek('Ölçme', { k: 'gelisimRap', ad: 'Ünite sonu gelişim raporu', soz: 'ünite gelişim raporu', s: '#/gelisim', neden: 'Genelge md. 20: ünite sonunda e-Okul gelişim raporu' });
  }
  // 7. Özel durumlar
  if (p.bep) { const c = { sinif: p.bep, ogrenci: ogr, ders: mebAdi(dersler[0], duzey[0]) }; ek('Özel eğitim', { k: 'bep', ad: 'BEP planı', soz: 'bep planı', s: 'bep-plan', cev: c, neden: 'Kaynaştırma öğrencisi var' }); ek('Özel eğitim', { k: 'kaba', ad: 'Kaba değerlendirme formu', soz: 'kaba değerlendirme', s: 'kaba-degerlendirme', cev: c, neden: 'BEP öncesi' }); }
  if (p.dyk) ek('Kurs', { k: 'dyk', ad: 'DYK planı', soz: 'dyk planı', s: 'dyk-plan', cev: { ders: mebAdi(dersler[0], duzey[0]), sinif: p.dyk }, neden: 'Kurs veriyor', plan: true });
  if (p.iyep) ek('Kurs', { k: 'iyep', ad: 'İYEP ders planı', soz: 'iyep planı', s: 'iyep-ders-plan', cev: { ders: 'Türkçe', sinif: siniflar[0] }, neden: 'İYEP grubu var' });
  if (p.egzersiz) ek('Kurs', { k: 'egz', ad: 'Egzersiz çalışma planı', soz: 'egzersiz planı', s: 'egzersiz-plan', cev: { alan: 'Spor', brans: 'Futbol' }, neden: 'Ders dışı egzersiz veriyor' });
  if (p.gezi) { ek('Etkinlik', { k: 'gezi', ad: 'Gezi dilekçesi', soz: 'gezi dilekçesi', s: 'd-gezi', cev: {}, neden: 'Sınıf gezisi' }); ek('Etkinlik', { k: 'geziVeli', ad: 'Gezi veli izin belgesi', soz: 'gezi veli izin', s: 'gezi-izin', cev: {}, neden: 'Sınıf gezisi' }); ek('Etkinlik', { k: 'geziPlan', ad: 'Gezi planı', soz: 'gezi planı', s: 'gezi-plani', cev: {}, neden: 'Sosyal Etkinlikler Yönetmeliği gezi planı' }); }
  if (p.tubitak) ek('Etkinlik', { k: 'tubitak', ad: 'TÜBİTAK 4006 proje taslağı', soz: 'tübitak proje', s: 'proje-asistani', cev: {}, neden: 'Bilim fuarı' });
  if (p.degerKurul) ek('Etkinlik', { k: 'degKurul', ad: 'Değerler eğitimi kurul tutanağı', soz: 'değerler eğitimi kurul tutanağı', s: 'deger-kurul', cev: { tur: 'Toplantı tutanağı' }, neden: 'Okul temsilcisi' });
  if (p.okumaBayrami) ek('Etkinlik', { k: 'okuma', ad: 'Okuma bayramı programı', soz: 'okuma bayramı', s: 'toren-programi', cev: {}, neden: 'Genelge md. 27' });
  if (sinifOgr || okulOncesi) ek('Etkinlik', { k: 'gelisim', ad: 'Gelişim raporu / karne görüşü', soz: 'karne görüşü', s: okulOncesi ? 'oo-beceri-raporu' : 'karne-gorusu', cev: { ogrenci: ogr }, neden: 'Genelge md. 20' });
  if (p.koordinator) ek('Meslek', { k: 'koord', ad: 'Koordinatörlük / işletme ziyaret raporu', soz: 'koordinatör işletme raporu', s: 'koordinator-ziyaret', cev: {}, neden: 'İşletmede mesleki eğitim' });
  if (p.pdr) {
    ek('Rehberlik servisi', { k: 'okulReh', ad: 'Okul rehberlik ve psikolojik danışma programı', soz: 'okul rehberlik programı', s: 'okul-rehberlik-programi', cev: {}, neden: 'Rehber öğretmenin yıllık planı' });
    ek('Rehberlik servisi', { k: 'riba', ad: 'RİBA sonuç raporu', soz: 'riba', s: 'riba-rapor', cev: {}, neden: 'Rehberlik ihtiyaç analizi' });
    ek('Rehberlik servisi', { k: 'okulRisk', ad: 'Okul risk haritası', soz: 'okul risk haritası', s: 'okul-risk-haritasi', cev: {}, neden: 'Sınıf risk haritalarının birleşimi' });
    ek('Rehberlik servisi', { k: 'ogrGor', ad: 'Öğrenci görüşme formu', soz: 'öğrenci görüşme formu', s: 'ogrenci-gorusme', cev: { sinif: '7/A', ogrenci: ogr }, neden: 'Bireysel görüşme' });
  }
  (p.ekler || []).forEach(([grup, ad, soz, s, cev, neden], n) => ek(grup, { k: 'ek:' + n + ':' + (s || soz).replace('#/', ''), ad, soz, s, cev, neden }));
  // 8. Herkes
  ek('Genel', { k: 'program', ad: 'Ders programı', soz: 'ders programım', s: '#/program', neden: 'Öğretmen dosyası' });
  ek('Genel', { k: 'nobet', ad: 'Nöbet raporu / nöbet defteri yazısı', soz: 'nöbet raporu', s: 'nobet-raporu', cev: {}, neden: 'Her nöbet sonunda' });
  ek('Genel', { k: 'mazeret', ad: 'Mazeret izni dilekçesi', soz: 'mazeret izni', s: 'd-mazeret', cev: {}, neden: 'İzin' });
  if (p.mufettis) { ek('Müfettiş', { k: 'mufettis', ad: 'Müfettiş kontrol listesi', soz: 'müfettiş geliyor', s: 'mufettis', cev: {}, neden: 'Denetim' }); ek('Müfettiş', { k: 'dosya', ad: 'Öğretmen dosyası', soz: 'öğretmen dosyası', s: '#/dosya', neden: 'Denetim' }); }
  return L;
};
